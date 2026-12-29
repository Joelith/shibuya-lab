import { expect, test } from 'bun:test'
import { advance, defaults, frenzy, multiplier, keys, press, start, type Match } from '../src/monkey/match'

function run(game: Match, seconds: number, ...codes: string[]): void {
  const down = new Set(codes)
  for (let n = 0; n < Math.round(seconds * 120); n++) advance(game, 1 / 120, down)
}

test('two players can fire and move independently on the same field', () => {
  const game = start('Versus')
  const [p, q] = game.players
  const a = p.x,
    b = q.x
  run(game, 0.1, 'Space', 'Enter', 'KeyD', 'ArrowLeft')
  expect(p.x).toBeGreaterThan(a)
  expect(q.x).toBeLessThan(b)
  expect([p.score, q.score, p.shots, q.shots]).toEqual([10, 10, 1, 1])
})

test('the first shot wins and the second player keeps a streak during grace', () => {
  const game = start('Versus')
  const [p, q] = game.players
  q.x = p.x
  q.y = p.y
  q.streak = 5
  press(game, 'Space')
  run(game, 0.15)
  press(game, 'Enter')
  expect([p.score, q.score, q.streak]).toEqual([10, 0, 5])
  run(game, 0.3)
  press(game, 'Enter')
  expect(q.streak).toBe(0)
})

test('only aim and fire are bound for each player', () => {
  expect(keys).toEqual([
    ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space'],
    ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter'],
  ])
})

test('repeated taps cannot bypass cooldown, including after a miss', () => {
  const g = start('Versus')
  const [p, q] = g.players
  p.x = 44
  press(g, 'Space')
  for (let i = 0; i < 29; i++) {
    advance(g, 1 / 120, new Set())
    press(g, 'Space')
  }
  press(g, 'Enter')
  expect([p.shots, p.hits, q.shots]).toEqual([1, 0, 1])
  advance(g, 1 / 120, new Set(['Space', 'Enter']))
  expect([p.shots, q.shots]).toEqual([2, 1])
})

test('sustained fire uses the configured interval without stopping', () => {
  for (const interval of [100, 250, 500]) {
    const g = start('Versus', { ...defaults, interval, distractions: false })
    run(g, 6, 'Space', 'Enter')
    for (const player of g.players) expect(player.shots).toBe(6000 / interval)
  }
})

test('combo thresholds and settings apply', () => {
  const g = start('Versus')
  const p = g.players[0]
  p.streak = 5
  press(g, 'Space')
  expect(p.score).toBe(20)
  expect([0, 3, 6, 10, 15].map((n) => multiplier(g, n))).toEqual([1, 1.5, 2, 3, 5])
  g.rules.combos = 1
  expect(multiplier(g, 20)).toBe(1)
})
test('Big Dave takes shared contributions and awards the top feeder', () => {
  const g = start('Versus', { ...defaults, distractions: false })
  run(g, 56)
  const b = g.boss
  if (!b) throw Error('missing boss')
  b.goal = 3
  for (const code of ['Space', 'Enter', 'Enter']) {
    run(g, 0.3)
    for (const p of g.players) {
      p.x = b.x
      p.y = b.y
    }
    press(g, code)
  }
  expect(b.happy).toBe(true)
  expect(b.counts).toEqual([1, 2])
  expect(g.players.map((p) => p.score)).toEqual([10, 120])
  run(g, 2)
  expect(g.boss).toBeUndefined()
})
test('distractions are optional even on failing Dave', () => {
  for (const distractions of [true, false]) {
    const g = start('Versus', { ...defaults, distractions })
    run(g, 70.2)
    for (const player of g.players) expect(Boolean(player.problem)).toBe(distractions)
  }
})
test('final frenzy preserves the cooldown and duel timer', () => {
  const g = start('Versus', { ...defaults, duration: 30, bosses: 0, distractions: false })
  run(g, 27)
  expect(frenzy(g)).toBe(true)
  run(g, 2.9, 'Space')
  expect(g.players[0].shots).toBe(12)
  run(g, 0.2)
  expect(g.end).toBe(true)
  expect(g.t).toBeCloseTo(30, 1)
})
test('accuracy mode allows exactly thirty shots each with no time limit', () => {
  const g = start('Accuracy')
  run(g, 95, 'Space')
  expect(g.end).toBe(false)
  expect(g.boss).toBeUndefined()
  expect(g.players[0].shots).toBe(30)
  run(g, 10, 'Enter')
  expect(g.end).toBe(true)
  expect(g.players.map((p) => p.shots)).toEqual([30, 30])
})
test('neglected visitors can end co-op through rage', () => {
  const g = start('Co-op')
  run(g, 35)
  expect(g.end).toBe(true)
  expect(g.rage).toBeGreaterThanOrEqual(100)
})

test('lobby shows both sets of keys and all three modes', async () => {
  const { renderToStaticMarkup } = await import('react-dom/server')
  const { Monkey } = await import('../src/monkey/Monkey')
  const lobby = renderToStaticMarkup(<Monkey leave={() => {}} />)
  expect(lobby).not.toMatch(/reload|power|gift|shift/i)
  for (const word of [
    'Start round',
    'Space',
    'Enter',
    'W A S D',
    '← ↑ ↓ →',
    'Versus',
    'Accuracy',
    'Co-op',
    'Settings',
  ]) {
    expect(lobby).toContain(word)
  }
})
