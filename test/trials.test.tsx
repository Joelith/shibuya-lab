import { test, expect } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { Trials } from '../src/trials/Trials'
import { backing, cue, TrialsAudio } from '../src/trials/audio'
import {
  createGame,
  event,
  spin,
  step,
  rotation,
  points,
  reaction,
  reactionTime,
  reactionDelay,
  reactionEntrance,
  reactionFade,
  tears,
  takeAim,
  target,
  trigger,
  landing,
  sight,
  bird,
  total,
  power,
  type Game,
} from '../src/trials/game'

const none = new Set<string>()
function wait(g: Game, seconds: number, keys = none): void {
  for (let tick = 0; tick < Math.round(seconds * 120); tick++) step(g, 1 / 120, keys)
}
function start(g: Game): void {
  if (g.phase === 'wheel') {
    spin(g)
    wait(g, 2.2)
  }
  expect(g.phase).toBe('ready')
  takeAim(g)
}
function shoot(g: Game, hit: boolean): void {
  expect(g.phase).toBe('aim')
  const bow = event(g) === 1
  if (bow) {
    trigger(g, true)
    wait(g, 1.1)
  }
  const flight = bow ? 0.42 : event(g) === 0 ? 0.19 : 0.105
  const board = target(g, g.clock + flight)
  const end = landing(g)
  g.aim = hit ? { x: board.x + g.aim.x - end.x, y: board.y + g.aim.y - end.y } : { x: 45, y: 210 }
  trigger(g, !bow)
  expect(g.phase).toBe('flight')
  wait(g, reactionTime + flight + 0.05)
}
test('lobby offers three disciplines, group size, intensity and automatic fly-bys', () => {
  const html = renderToStaticMarkup(<Trials leave={() => {}} />)
  for (const word of [
    'Shuriken',
    'Kyūdō',
    'Pellet gun',
    'Wheel intensity',
    'fly-bys',
    'Start tournament',
    'aria-label="Background music" aria-pressed="true"',
    'aria-label="Mute audio"',
    'Player 2',
  ])
    expect(html).toContain(word)
})
test('one spin only, and the pointer agrees with the effect', () => {
  const g = createGame(['A', 'B'])
  wait(g, 30)
  expect(g.phase).toBe('wheel')
  spin(g)
  const effect = g.effect
  wait(g, 1)
  spin(g)
  expect(g.elapsed).toBeCloseTo(1)
  wait(g, 1.2)
  expect(g.phase).toBe('ready')
  spin(g)
  wait(g, 30)
  expect(g.effect).toBe(effect)
  expect((rotation(g) + 45 + effect * 90) % 360).toBe(0)
  expect(g.phase).toBe('ready')
  takeAim(g)
  spin(g)
  expect(g.phase).toBe('aim')
  expect(g.effect).toBe(effect)
})
test('each player gets three shots per turn, one spin per discipline, rotating starter', () => {
  for (const count of [2, 3, 4]) {
    const g = createGame(['Joel', 'Sebastian', 'Malachi', 'Steven'].slice(0, count), 0)
    const visits: number[] = []
    for (let round = 0; round < 3; round++) {
      for (let turn = 0; turn < count; turn++) {
        expect(g.phase).toBe('wheel')
        expect(g.round).toBe(round)
        const id = g.order[g.turn]
        expect(id).toBe((round + turn) % count)
        start(g)
        for (let i = 0; i < 3; i++) {
          expect(g.shot).toBe(i)
          visits.push(id)
          shoot(g, id === 0)
        }
      }
    }
    expect(g.phase).toBe('finished')
    expect(g.winners).toEqual([0])
    expect(total(g, 0)).toBe(900)
    for (let i = 0; i < count; i++) expect(visits.filter((id) => id === i)).toHaveLength(9)
  }
})
test('each zone counts once, including ring boundaries', () => {
  expect([0, 0.2, 0.4, 0.6, 0.8, 1, 1.01].map(points)).toEqual([100, 100, 75, 50, 25, 10, 0])
  const g = createGame(['A', 'B'], 0)
  start(g)
  g.aim = target(g)
  for (let i = 0; i < 8; i++) {
    trigger(g, true)
    trigger(g, false)
  }
  wait(g, 0.4)
  expect(g.phase).toBe('impact')
  expect(total(g, 0)).toBe(100)
  wait(g, reactionTime)
  expect(g.shot).toBe(1)
})
test('ten-second timeouts cost a shot but handoffs never time out', () => {
  const g = createGame(['A', 'B'])
  start(g)
  wait(g, 35)
  expect(g.phase).toBe('wheel')
  expect(g.turn).toBe(1)
  expect(total(g, 0)).toBe(0)
})
test('bow must be drawn, drifts with wind and drops less with a full draw', () => {
  const g = createGame(['A', 'B'], 0)
  g.round = 1
  start(g)
  g.shot = 1
  trigger(g, false)
  expect(g.phase).toBe('aim')
  trigger(g, true)
  const low = landing(g)
  wait(g, 1.1)
  expect(power(g)).toBe(1)
  const full = landing(g)
  expect(full.x).toBeGreaterThan(g.aim.x)
  expect(full.y).toBeLessThan(low.y)
  trigger(g, false)
  expect(g.result?.hit).toEqual(full)
})
test('pellets are scored where a moving prize is when the shot arrives', () => {
  const g = createGame(['A', 'B'], 0)
  g.round = 2
  start(g)
  const then = target(g, 0.105)
  g.aim = then
  trigger(g, true)
  expect(g.result?.board).toEqual(then)
  wait(g, 0.11)
  expect(total(g, 0)).toBe(100)
})
test('a shared fly-by slot, and aim and timing handicaps', () => {
  const g = createGame(['A', 'B'])
  start(g)
  g.shot = g.distraction[0]
  g.clock = 1
  expect(bird(g)).toBeGreaterThan(0)
  g.turn = 1
  expect(bird(g)).toBeGreaterThan(0)
  g.shot = 1
  g.effect = 0
  expect(sight(g)).not.toEqual(g.aim)
  expect(target(g).radius).toBeGreaterThan(110)
  g.effect = 1
  const fast = target(g)
  g.effect = 2
  expect(target(g).x).not.toEqual(fast.x)
  expect(createGame(['A', 'B'], 1, false).distraction).toEqual([-1, -1, -1])
})
test('Wasabi comes in waves, with no kick, Shift control or change to scoring', () => {
  const g = createGame(['A', 'B'], 1, false)
  start(g)
  g.effect = 3
  const { x, y } = target(g)
  g.aim = { x, y }
  expect(tears(g)).toBe(0)
  wait(g, 0.8, new Set(['ShiftLeft']))
  expect(tears(g)).toBeCloseTo(1)
  expect(sight(g)).toEqual(g.aim)
  wait(g, 0.8)
  expect(tears(g)).toBe(0)
  wait(g, 0.8)
  expect(tears(g)).toBeCloseTo(1)
  expect(sight(g)).toEqual(g.aim)
  trigger(g, true)
  expect(g.result?.points).toBe(100)
})
test('reactions have two full seconds between entrance and fade', () => {
  expect(reactionTime - reactionDelay - reactionEntrance - reactionFade).toBeCloseTo(2)
})
test('100-point hits bring out the right character and only outright misses get the crowd', () => {
  for (const [round, who] of ['sensei', 'archer', 'vendor', 'archer'].entries()) {
    const g = createGame(['A', 'B'], 0, false)
    g.round = round
    start(g)
    const bow = event(g) === 1
    if (bow) {
      trigger(g, true)
      wait(g, 1.1)
    }
    const centre = target(g, g.clock + (round === 2 ? 0.105 : 0))
    const hit = landing(g)
    g.aim = { x: centre.x + g.aim.x - hit.x, y: centre.y + g.aim.y - hit.y }
    trigger(g, !bow)
    expect(reaction(g)).toBeUndefined()
    wait(g, 0.6)
    expect(reaction(g)).toBe(who)
    expect(g.sounds.slice(-2)).toEqual([round === 2 ? 'prize' : 'hit', 'gold'])
    wait(g, 1.9)
    expect(reaction(g)).toBe(who)
    wait(g, 0.7)
    expect(reaction(g)).toBeUndefined()
  }
  for (const ratio of [0.21, 1, 1.01]) {
    const g = createGame(['A', 'B'], 0, false)
    start(g)
    const board = target(g)
    g.aim = { x: board.x + ratio * board.radius, y: board.y }
    trigger(g, true)
    wait(g, 0.4)
    expect(reaction(g)).toBe(ratio > 1 ? 'crowd' : undefined)
    expect(g.sounds.includes('wail')).toBe(ratio > 1)
    wait(g, 2.2)
    expect(g.phase).toBe(ratio > 1 ? 'impact' : 'aim')
    wait(g, 0.4)
    expect(g.phase).toBe('aim')
    expect(g.shot).toBe(1)
  }
  const g = createGame(['A', 'B'], 0, false)
  start(g)
  wait(g, 10.3)
  expect(g.result?.timeout).toBe(true)
  expect(reaction(g)).toBeUndefined()
  expect(g.sounds).not.toContain('wail')
})
test('only tied leaders shoot a single sudden-death arrow and distances break ties', () => {
  const g = createGame(['A', 'B', 'C'])
  g.round = 2
  g.turn = 2
  g.scores = [
    [100, 0, 0],
    [100, 0, 0],
    [0, 0, 0],
  ]
  start(g)
  g.shot = 2
  shoot(g, false)
  expect(g.order).toEqual([0, 1])
  expect(g.round).toBe(3)
  start(g)
  shoot(g, true)
  start(g)
  shoot(g, false)
  expect(g.phase).toBe('finished')
  expect(g.winners).toEqual([0])
  expect(total(g, 0)).toBe(100)
})
test('arrow draw, water, full power and release each sound once at the right time', () => {
  const g = createGame(['A', 'B'], 1, false)
  g.round = 1
  start(g)
  g.effect = 3
  g.sounds.length = 0
  trigger(g, true)
  trigger(g, true)
  wait(g, 0.8)
  expect(g.sounds).toEqual(['draw', 'water'])
  wait(g, 0.55)
  trigger(g, false)
  expect(g.sounds).toEqual(['draw', 'water', 'ready', 'bow'])
})
test('music and action cues are bounded and audible', () => {
  const clips = [
    backing(),
    ...(
      [
        'star',
        'draw',
        'ready',
        'water',
        'prize',
        'bow',
        'pop',
        'hit',
        'miss',
        'gold',
        'wail',
        'flutter',
        'tick',
        'ding',
      ] as const
    ).map((k) => cue(k, 44100)),
  ]
  for (const clip of clips) {
    const peak = clip.reduce((p, s) => Math.max(p, Math.abs(s)), 0)
    expect(peak).toBeGreaterThan(0.01)
    expect(peak).toBeLessThan(1)
  }
})

test('music can be silenced independently and a resume never doubles the loop', () => {
  const original = globalThis.AudioContext
  const starts: boolean[] = []
  const levels: number[] = []
  const connect = (node: unknown) => node
  let suspended = false
  class FakeContext {
    state = 'running'
    sampleRate = 24000
    currentTime = 0
    createStereoPanner() {
      return { pan: { value: 0 }, connect }
    }
    createGain() {
      return { connect, gain: { value: 1, setTargetAtTime: (v: number) => levels.push(v) } }
    }
    createBuffer(_: number, size: number) {
      return { getChannelData: () => new Float32Array(size) }
    }
    createBufferSource() {
      return {
        loop: false,
        playbackRate: { value: 1 },
        connect,
        start() {
          starts.push(this.loop)
        },
      }
    }
    async suspend() {
      suspended = true
      this.state = 'suspended'
    }
    async resume() {
      suspended = false
      this.state = 'running'
    }
    async close() {
      this.state = 'closed'
    }
  }
  try {
    globalThis.AudioContext = FakeContext as unknown as typeof AudioContext
    const sound = new TrialsAudio()
    sound.resume()
    sound.setMusic(false)
    sound.play('star')
    expect(levels[0]).toBeGreaterThan(0)
    expect(levels.at(-1)).toBe(0)
    expect(starts).toEqual([true, false])
    sound.pause()
    expect(suspended).toBe(true)
    sound.resume()
    sound.setMusic(true)
    expect(suspended).toBe(false)
    expect(levels.at(-1)).toBeGreaterThan(0)
    sound.mute(true)
    sound.play('bow')
    expect(starts).toEqual([true, false])
    sound.mute(false)
    sound.resume()
    sound.play('pop')
    expect(starts).toEqual([true, false, true, false])
    sound.close()
  } finally {
    if (original) globalThis.AudioContext = original
    else Reflect.deleteProperty(globalThis, 'AudioContext')
  }
})
