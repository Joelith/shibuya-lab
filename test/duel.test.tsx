import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { Flip } from '../src/flip/Flip'
import { defaults } from '../src/flip/attempt'
import { ChickenMatch, Flipper, bindings, prizes, choiceTime } from '../src/flip/duel'
import { temples } from '../src/flip/temples'
import { PartyContext } from '../src/party/context'

function rotate(p:Flipper) {
  const a=p.attempt
  for (let i=0;i<3;i++) {
    expect(a.phase).toBe('timing')
    const {speed,gravity}=a.settings
    p.advance((a.sweep*a.target-a.elapsed)/speed)
    p.input(p.requested)
    expect(a.hits[i]).toBe('Perfect')
    p.advance(a.travel/(speed*Math.sqrt(gravity))+.0001)
  }
}

test('both players start together with matched prompts and distinct keys',()=>{
  const game=new ChickenMatch(defaults,12)
  const [a,b]=game.players
  expect(new Set(bindings.flat()).size).toBe(10)
  game.start()
  game.advance(.9)
  game.input(0,4)
  expect(a.attempt.phase).toBe('timing')
  expect(a.attempt.elapsed).toBe(0)
  game.advance(1.1)
  expect(a.attempt.elapsed).toBeCloseTo(.2)
  expect(a.attempt.target).toBe(b.attempt.target)
  expect(a.attempt.tuck).toBe(b.attempt.tuck)
  expect(a.attempt.distraction).toEqual(b.attempt.distraction)
  game.input(0,0)
  expect(a.fall).toBeDefined()
  expect(b.fall).toBeUndefined()
  game.advance(.1)
  expect(b.attempt.elapsed).toBeCloseTo(.3)
})

test('each extra flip stays airborne and accelerates, with automatic landing at five',()=>{
  for (const settings of [defaults,{...defaults,gravity:2,barTime:.5,speed:1.5}]) {
    const p=new Flipper(settings,25)
    for (let i=0;i<5;i++) {
      rotate(p)
      expect(p.points).toBe(0)
      expect(p.body.foot.y).toBeLessThan(-120)
      if (i===4) break
      expect(p.state).toBe('choice')
      const last=p.body
      const speed=p.attempt.settings.speed
      p.input(3)
      expect(p.attempt.settings.speed).toBeGreaterThan(speed)
      for(const k of ['foot','head','hand','hip'] as const) {
        expect(p.body[k].x).toBeCloseTo(last[k].x)
        expect(p.body[k].y).toBeCloseTo(last[k].y)
      }
    }
    expect(p.state).toBe('landing')
    p.advance(1)
    expect(p.state).toBe('landed')
    expect(p.points).toBe(1500)
    expect(p.flawless).toBe(true)
    expect(Math.max(p.body.foot.y,p.body.rearFoot.y)).toBeCloseTo(-12)
  }
})

test('waiting lands safely, a failed double loses just this jump',()=>{
  const game=new ChickenMatch(defaults,5)
  game.start()
  game.advance(1.8)
  const [a,b]=game.players
  rotate(a)
  rotate(b)
  game.advance(choiceTime-.05)
  expect(a.state).toBe('choice')
  game.input(1,3)
  game.advance(.1)
  expect(a.state).toBe('landing')
  expect(b.rotation).toBe(1)
  const body=b.body
  game.input(1,0)
  expect(b.fall?.body).toEqual(body)
  game.advance(1)
  expect(b.fall?.impact).toBeDefined()
  game.advance(2)
  expect(game.scores).toEqual([100,0])
  expect(game.phase).toBe('summary')
  game.start()
  game.advance(12)
  expect(game.scores).toEqual([100,0])
  expect(game.results).toEqual([[100,0],[0,0]])
})

test('all five temples score exactly once and the final totals freeze',()=>{
  const game=new ChickenMatch()
  expect(new Set(temples.map(t=>t.image)).size).toBe(5)
  for (let i=0;i<temples.length;i++) {
    game.start()
    game.advance(1.8)
    const [a,b]=game.players
    rotate(a)
    game.input(0,0)
    for (let j=0;j<=i;j++) {
      if (j) game.input(1,3)
      rotate(b)
    }
    if (i<4) game.input(1,0)
    game.advance(2)
    expect(game.results[i]).toEqual([100,prizes[i]])
  }
  expect(game.phase).toBe('over')
  game.start()
  game.advance(100)
  expect(game.scores).toEqual([500,3250])
  expect(game.results).toHaveLength(5)
})

test('the lobby offers solo mode, party matches use the roster and resume old second turns',()=>{
  const html=renderToStaticMarkup(<Flip/>)
  expect(html).toContain('Single player')
  expect(html).toContain('Start duel')
  expect(html).toContain('aria-label="Player 1"')
  expect(html).toContain('aria-label="Player 2"')
  const party=(turn:0|1)=>renderToStaticMarkup(<PartyContext.Provider value={{
    names:['Tiger','Panda'],turn,seed:1,finish:()=>{},back:()=>{},
  }}><Flip/></PartyContext.Provider>)
  const duel=party(0)
  expect(duel).toContain('aria-label="Tiger"')
  expect(duel).toContain('aria-label="Panda"')
  expect(duel).not.toContain('Single player')
  expect(party(1)).toContain('Start flip')
  expect(party(1)).toContain('Panda')
})
