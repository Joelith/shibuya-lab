import { expect, test } from 'bun:test'
import { defaults, hz, Match, park } from '../src/nara/match'

function advance(match: Match, ticks: number, ...codes: string[]) {
  const keys = new Set(codes)
  for (let i = 0; i < ticks; i++) match.step(keys)
}

test('arrow keys and WASD work simultaneously and diagonal speed is capped', () => {
  const game = new Match(defaults, false, 37)
  advance(game, hz, 'ArrowRight', 'ArrowUp', 'KeyA')
  const [a, b] = game.players
  expect(a.x).toBeCloseTo(-6 + defaults.pace * Math.SQRT1_2)
  expect(a.z).toBeCloseTo(-defaults.pace * Math.SQRT1_2)
  expect(b.x).toBeCloseTo(6 - defaults.pace)
  expect(b.z).toBe(0)
  advance(game, hz * 5, 'ArrowLeft', 'ArrowDown', 'KeyW', 'KeyD')
  expect(a).toMatchObject({ x: -park.x, z: park.z })
  expect(b).toMatchObject({ x: park.x, z: -park.z })
})

test('deer wander outside scent range, then follow the holder and ignore contact with the opponent', () => {
  const game = new Match({ ...defaults, count: 1, range: 2 }, false, 17)
  const deer = game.deer[0]
  Object.assign(deer, { x: 6, z: 0 })
  advance(game, 1)
  expect(deer.alert).toBeFalse()
  expect(deer.stride).toBeGreaterThan(0)
  expect(game.holder).toBe(0)
  game.configure({ ...game.rules, range: 34 })
  advance(game, hz)
  expect(deer.alert).toBeTrue()
  expect(deer.x).toBeLessThan(3)
  advance(game, 3 * hz)
  expect(game.holder).toBe(1)
  expect(deer.angle).toBeCloseTo(Math.PI / 2, 1)
})

test('multiple hits give one handoff, protect the receiver and add subsequent possession to the original score', () => {
  const game = new Match({ ...defaults, count: 3, speed: .5 }, false, 123)
  advance(game, hz)
  for (const d of game.deer) Object.assign(d, { x: -6, z: 0 })
  advance(game, 1)
  expect(game.holder).toBe(1)
  expect(game.scores).toEqual([hz + 1, 0])
  const grace = game.protectedTicks
  expect(grace).toBeGreaterThan(0)
  for (const d of game.deer) Object.assign(d, { x: 6.2, z: 0 })
  advance(game, grace)
  expect(game.holder).toBe(1)
  expect(game.deer[0].x).toBeGreaterThan(6.2)
  advance(game, 1)
  expect(game.holder).toBe(0)
  advance(game, hz)
  expect(game.scores).toEqual([2 * hz + 1, grace + 1])
})

test('changing the herd and speed preserves a running game and keeps the chosen duration', () => {
  const game = new Match(defaults, false, 31)
  game.configure({ ...defaults, count: 48, duration: 15 })
  expect(game.deer).toHaveLength(48)
  for (const d of game.deer) {
    for (const p of game.players) expect(Math.hypot(d.x - p.x, d.z - p.z)).toBeGreaterThanOrEqual(3.5)
  }
  advance(game, hz)
  const scores = [...game.scores]
  const first = game.deer[0]
  game.configure({ ...defaults, count: 1, speed: 10 })
  expect(game.deer).toEqual([first])
  expect(game.scores).toEqual(scores)
  expect(game.rules.speed).toBe(10)
  expect(game.remaining).toBe(14)
  advance(game, 14 * hz)
  expect(game.remaining).toBe(0)
  expect(game.scores[0] + game.scores[1]).toBe(15 * hz)
})

test('solo opponent moves autonomously and the full 45 seconds are awarded exactly once', () => {
  const game = new Match(defaults, true, 43)
  advance(game, hz)
  expect(game.players[1].x).not.toBe(6)
  advance(game, 44 * hz - 1)
  expect(game.remaining).toBeCloseTo(1 / hz)
  advance(game, 1)
  expect(game.remaining).toBe(0)
  expect(Math.min(...game.scores)).toBeGreaterThan(0)
  expect(game.scores[0] + game.scores[1]).toBe(45 * hz)
  const final = JSON.stringify(game)
  advance(game, hz, 'ArrowUp')
  expect(JSON.stringify(game)).toBe(final)
})

test('a runner circling the park can be caught repeatedly by the default herd', () => {
  const game = new Match(defaults, false, 2)
  let handoffs = 0
  for (let i = 0; i < hz * defaults.duration; i++) {
    const before = game.holder
    advance(game, 1, ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'][Math.floor(i / 180) % 4])
    if (before !== game.holder) handoffs++
  }
  expect(handoffs).toBeGreaterThan(8)
})

test('the blocker stops the holder without stealing the biscuit and the holder can sidestep', () => {
  const game = new Match({ ...defaults, count: 1, speed: .5 }, false, 1)
  Object.assign(game.deer[0], { x: -13, z: 8 })
  const [holder, blocker] = game.players
  advance(game, 3 * hz, 'ArrowRight')
  expect(blocker.x).toBe(6)
  expect(holder.x).toBeCloseTo(4.7)
  expect(game.holder).toBe(0)
  expect(game.scores).toEqual([3 * hz, 0])
  advance(game, hz, 'ArrowRight', 'ArrowUp')
  expect(holder.x).toBeGreaterThan(blocker.x)
  expect(holder.z).toBeLessThan(-2)
})

test('a deer tag reverses blocking roles and both players can move away', () => {
  const game = new Match({ ...defaults, count: 1, speed: .5 }, false, 3)
  Object.assign(game.deer[0], { x: -6, z: 0 })
  advance(game, 1)
  expect(game.holder).toBe(1)
  advance(game, 3 * hz, 'KeyA')
  expect(game.players[0].x).toBe(-6)
  expect(game.players[1].x).toBeCloseTo(-4.7)
  advance(game, hz, 'ArrowLeft', 'KeyD')
  expect(game.players[0].x).toBeCloseTo(-12)
  expect(game.players[1].x).toBeCloseTo(1.3)
})

test('solo opponent steps into the path of a moving holder', () => {
  const game = new Match({ ...defaults, count: 1, speed: .5 }, true, 14)
  Object.assign(game.deer[0], { x: -13, z: 8 })
  advance(game, 2 * hz, 'ArrowRight')
  const [holder, cpu] = game.players
  expect(cpu.x).toBeLessThan(2)
  expect(cpu.x - holder.x).toBeCloseTo(1.3)
  expect(game.holder).toBe(0)
})

test('an unfed deer accelerates past a full-speed runner on an uninterrupted loop', () => {
  function chase(hungerTime: number) {
    const game = new Match({ ...defaults, count: 1, range: 34, hungerTime }, false, 12)
    Object.assign(game.players[0], { x: -10, z: -7 })
    Object.assign(game.deer[0], { x: -14, z: -7, pace: 1 })
    // 20 by 14 metres at 6 m/s. The second player stays inside the loop.
    while (game.holder === 0 && game.remaining > 0) {
      const step = game.ticks % 680
      advance(game, 1, step < 200 ? 'ArrowRight' : step < 340 ? 'ArrowDown' : step < 540 ? 'ArrowLeft' : 'ArrowUp')
    }
    expect(game.holder).toBe(1)
    return game.ticks / hz
  }
  const caughtAt = chase(defaults.hungerTime)
  expect(caughtAt).toBeGreaterThan(6)
  expect(caughtAt).toBeLessThan(15)
  expect(chase(30)).toBeGreaterThan(caughtAt)
})

test('hunger builds while wandering, doubles chase speed at the cap and resets only for the deer that eats', () => {
  const game = new Match({ ...defaults, count: 2, speed: .5, range: 2, hungerTime: 3 }, false, 22)
  const [first, second] = game.deer
  Object.assign(first, { x: -12, z: 0, pace: 1 })
  Object.assign(second, { x: 12, z: 0, pace: 1 })
  advance(game, hz * 5)
  expect(first.alert).toBeFalse()
  game.configure({ ...game.rules, range: 34 })
  function speeds() {
    const before = game.deer.map(d => ({ x: d.x, z: d.z }))
    advance(game, 1)
    return game.deer.map((d, i) => Math.hypot(d.x - before[i].x, d.z - before[i].z) * hz)
  }
  const hungry = speeds()
  expect(hungry[0]).toBeCloseTo(1)
  expect(hungry[1]).toBeCloseTo(1)
  Object.assign(first, { x: -6.1, z: 0 })
  Object.assign(second, { x: -5.2, z: 0 })
  advance(game, 1)
  expect(game.holder).toBe(1)
  const afterTag = speeds()
  expect(afterTag[0]).toBeCloseTo(.5)
  expect(afterTag[1]).toBeCloseTo(1)
  advance(game, 1.5 * hz - 1)
  const halfway = speeds()
  expect(halfway[0]).toBeCloseTo(.75)
  expect(halfway[1]).toBeCloseTo(1)
})

test('new deer start fed without resetting hunger for existing deer', () => {
  const game = new Match({ ...defaults, count: 1, speed: .5, range: 2 }, false, 7)
  advance(game, hz * 2)
  game.configure({ ...game.rules, count: 3 })
  expect(game.deer.map(d => d.lastFedTick)).toEqual([0, 2 * hz, 2 * hz])
})
