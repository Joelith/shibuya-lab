import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { Torii } from '../src/torii/Torii'
import { boundary, capacity, defaults, Run, tolerance, type Direction } from '../src/torii/run'
import { effect } from '../src/torii/effects'

test('lobby explains both sets of controls and offers four tuning sliders', () => {
  const html = renderToStaticMarkup(<Torii leave={()=>{}}/>)
  expect(html.match(/type="range"/g)).toHaveLength(4)
  for (const control of ['A','D','←','→']) expect(html).toContain('<kbd>'+control+'</kbd>')
  expect(html).toContain('60 seconds')
  expect(html).toContain('earthquake')
})

test('the default course packs 30 increasingly fast gates into a minute', () => {
  const { gates } = new Run()
  expect(gates).toHaveLength(30)
  expect(gates[0].interval).toBeCloseTo(3.15)
  expect(gates.at(-1)!.interval).toBeLessThan(1.16)
  for (const pace of [70,100,130]) for (const duration of [30,60,120]) {
    const r = new Run({...defaults,pace,duration})
    let x = 0, previous = Infinity
    for (const gate of r.gates) {
      expect(gate.at).toBeLessThanOrEqual(duration)
      expect(gate.interval).toBeLessThan(previous)
      expect(Math.abs(gate.x)).toBeLessThan(boundary)
      expect(Math.abs(gate.x-x)).toBeGreaterThan(2*tolerance)
      expect(Math.abs(gate.x-x)).toBeLessThanOrEqual(gate.interval * 330)
      previous = gate.interval
      x = gate.x
    }
  }
})

test('coordinated bursts move quickly, a solo carrier can fine tune and braking lets the stack settle', () => {
  const pair = new Run(), solo = new Run()
  pair.advance(.4,1,1)
  solo.advance(.4,1,0)
  expect(pair.x).toBeGreaterThan(4*solo.x)
  expect(pair.lean).toBeLessThan(-.7)
  pair.advance(.55,0,0)
  expect(pair.lean).toBeGreaterThan(.3)
  pair.advance(1.3,0,0)
  expect(Math.abs(pair.lean)).toBeLessThan(.05)
  expect(pair.bags).toBe(capacity)
})

test('sprinting or sharply reversing a full tower spills luggage', () => {
  for (const side of [-1,1] as const) {
    const run = new Run()
    run.advance(.55,side,side)
    expect(run.bags).toBe(18)
    expect(run.event?.kind).toBe('Toppled')
    expect(run.flying).toHaveLength(2)
    const reverse = new Run()
    reverse.advance(.5,side,side)
    reverse.advance(.4,side===1?-1:1,side===1?-1:1)
    expect(reverse.spills).toBe(1)
  }
})

test('hitting the path boundary at speed spills cases, easing up to it is safe', () => {
  for (const fast of [true,false]) {
    const r = new Run()
    r.x = boundary - 140
    r.advance(2,1,fast?1:0)
    expect(r.x).toBe(boundary)
    expect(r.bags).toBe(fast ? 18 : 20)
  }
})

test('brief mismatches are recoverable, but sustained solo steering can topple the tower', () => {
  for (const side of [-1,1] as const) {
    const tap = new Run()
    tap.advance(.08,side,0)
    tap.advance(.26,side,side)
    tap.advance(2,0,0)
    expect(tap.outOfSync).toBe(0)
    expect(Math.abs(tap.balance)).toBeLessThan(.05)
    expect(tap.bags).toBe(capacity)

    const hold = new Run()
    hold.advance(.65,0,side)
    expect(hold.balance*side).toBeLessThan(-.75)
    hold.advance(1.2,0,side)
    expect(hold.spills).toBe(1)
    expect(hold.quakes).toBe(0)
  }
})

test('opposing players rock the stack even before a quake and can still recover', () => {
  const left = new Run(), right = new Run()
  left.advance(.6,-1,1)
  right.advance(.6,1,-1)
  expect(left.x).toBe(0)
  expect(left.balance).toBeGreaterThan(.7)
  expect(right.balance).toBeCloseTo(-left.balance)
  left.advance(2,0,0)
  expect(Math.abs(left.balance)).toBeLessThan(.05)
  expect(left.bags).toBe(capacity)
  expect(left.quakes).toBe(0)
})

test('opposed controls must persist, the earthquake respects the slider and costs three bags', () => {
  const r = new Run({...defaults,quake:.8})
  r.advance(.75,-1,1)
  r.advance(.1,0,0)
  expect(r.tension).toBe(0)
  r.advance(.7,1,-1)
  expect(r.quakes).toBe(0)
  r.advance(.1,1,-1)
  expect(r.x).toBe(0)
  expect(r.quakes).toBe(1)
  expect(r.event?.kind).toBe('Earthquake')
  expect(r.bags).toBe(17)
})

test('the player span and the protruding top of a leaning tower must both clear the gate', () => {
  const r = new Run()
  const gate = { x:0,at:1,interval:1 }
  r.x=tolerance
  expect(r.fits(gate)).toBeTrue()
  r.lean=.95
  expect(r.fits(gate)).toBeFalse()
  r.lean=-.95
  expect(r.fits(gate)).toBeTrue()
  r.x++
  expect(r.fits(gate)).toBeFalse()
})

test('a gate resolves once, with harsher penalties for bigger misses', () => {
  for (const [distance,cost] of [[0,0],[110,1],[175,2],[330,3]]) {
    const r = new Run(undefined,()=>.999)
    r.x = r.next!.x-distance
    r.advance(r.next!.at,0,0)
    expect(r.index).toBe(1)
    r.advance(.35,0,0)
    expect(r.bags).toBe(capacity-cost)
    expect(r.passed).toBe(cost ? 0 : 1)
    expect(r.missed).toBe(cost ? 1 : 0)
  }
})

test('short synchronised pushes can finish several complete courses with all bags', () => {
  for (const seed of [0,.35,.7,.999]) {
    const r = new Run(defaults,()=>seed)
    while (!r.done) {
      const dx = (r.next?.x ?? r.x) - r.x - r.speed*.13
      const safe = Math.abs(r.balance)<.66 || Math.sign(dx)===Math.sign(r.balance)
      const move = Math.abs(dx)>45 && safe ? Math.sign(dx) as Direction : 0
      r.advance(.08,move,move)
    }
    expect(r.time).toBe(60)
    expect(r.passed).toBe(r.gates.length)
    expect(r.bags).toBe(capacity)
    r.advance(10,-1,1)
    expect(r.bags).toBe(capacity)
  }
})

test('the last lost case ends the game immediately and the score cannot go negative', () => {
  const r = new Run()
  r.advance(30,1,-1)
  expect(r.bags).toBe(0)
  expect(r.done).toBeTrue()
  const end = r.time
  r.advance(5,1,1)
  expect(r.time).toBe(end)
  expect(end).toBeLessThan(10)
})

test('all audio cues have finite, audible peaks and short tails', () => {
  for (const cue of ['clear','thump','quake','warning','finish'] as const) {
    const data = effect(cue,48000)
    const peak = data.reduce((max,s)=>Math.max(max,Math.abs(s)),0)
    expect(peak).toBeGreaterThan(.03)
    expect(peak).toBeLessThan(.65)
    expect(Math.abs(data.at(-1)!)).toBeLessThan(.001)
  }
})
