import { afterEach, beforeAll, beforeEach, expect, test } from 'bun:test'
import RAPIER from '@dimforge/rapier3d-compat'
import { Round } from '../src/kaiju/match'
import { TICKS_PER_SECOND } from '../src/physics'
import { IMPACT } from '../src/stomp'

let round: Round
beforeAll(async () => { await RAPIER.init() })
beforeEach(() => { round = new Round() })
afterEach(() => round.dispose())

function advance(seconds: number): void {
  for (let tick = 0; tick < Math.round(seconds * TICKS_PER_SECOND); tick++) round.step()
}

test('the warning locks onto a noncentral position and the sole scores only once, even during a jump', () => {
  const { x, z } = round.runner
  round.cast(0, { x, z })
  round.cast(0, { x: 0, z: 0 })
  advance(.6)
  round.jump()
  advance(IMPACT - .6 - 1 / TICKS_PER_SECOND)
  expect(round.score).toBe(0)
  round.step()
  expect(round.down).toBeTrue()
  advance(1.5)
  expect(round.down).toBeFalse()
  expect(round.score).toBe(-25)
  expect(round.sim.stompAt).toEqual({ x, z })
})

test('a timed jump clears an off-centre wave and earns exactly one bonus', () => {
  const { x, z } = round.runner
  round.cast(0, { x: x + 11, z })
  advance(.8)
  round.jump()
  advance(1.3)
  expect(round.score).toBe(25)
  expect(round.down).toBeFalse()
})

test('clean goals increase the multiplier, a stomp resets it and never recycles the commuter', () => {
  const p = round.runner
  for (let i = 0; i < 5; i++) {
    p.body.setTranslation({ ...round.goal, y: 4 }, true)
    round.step()
    expect(round.crossings).toBe(i + 1)
  }
  expect(round.score).toBe(1000)
  expect(round.multiplier).toBe(2)
  round.cast(0, { x: p.x, z: p.z })
  advance(1)
  expect(round.score).toBe(975)
  expect(round.multiplier).toBe(1)
  expect(round.sim.people).toContain(p)
})

test('powers overlap, expire separately and cannot be refreshed during cooldown', () => {
  round.cast(1)
  advance(1)
  round.cast(1)
  round.cast(3)
  expect(round.sim.ice).toBeGreaterThan(0)
  expect(round.sim.world.gravity.y).toBeCloseTo(-1.62)
  advance(3)
  expect(round.sim.ice).toBe(0)
  expect(round.sim.world.gravity.y).toBeCloseTo(-1.62)
  advance(2)
  expect(round.sim.world.gravity.y).toBeCloseTo(-9.81)
  expect(round.cooldown[1]).toBe(6 * TICKS_PER_SECOND)
})

test('sprinting through the crowd reaches a flag and frenzy accelerates pending cooldowns until time runs out', () => {
  round.keys.add('ShiftLeft')
  round.keys.add('KeyW')
  round.keys.add('KeyD')
  advance(5)
  expect(round.crossings).toBe(1)
  expect(round.score).toBe(100)
  round.keys.clear()
  advance(44)
  round.cast(4)
  advance(1)
  expect(round.frenzy).toBeTrue()
  advance(4.5)
  expect(round.cooldown[4]).toBe(0)
  round.cast(0, { x: 0, z: 0 })
  advance(3)
  expect(round.cooldown[0]).toBe(0)
  advance(3)
  expect(round.remaining).toBe(0)
  expect(round.sim.stats.time).toBe(60)
  round.cast(5)
  expect(round.cooldown[5]).toBe(0)
}, 20000)
