import { test, expect } from 'bun:test'
import { rebound, signalAt, STEP, surfaceFor, walkingImpulse } from '../src/physics'

function pushFromRest(x: number, z: number, mass: number, gravity: number, friction: number) {
  return walkingImpulse({ vx: 0, vz: 0 }, { x, z }, mass, gravity, surfaceFor(friction))
}

test('lights switch on tick boundaries without showing a zero countdown', () => {
  for (const start of [0, 1800, 1800 * 1_000_000]) {
    expect(signalAt(start)).toEqual({ green: true, remaining: 20 })
    expect(signalAt(start + 1199)).toEqual({ green: true, remaining: 1 })
    expect(signalAt(start + 1200)).toEqual({ green: false, remaining: 10 })
    expect(signalAt(start + 1799)).toEqual({ green: false, remaining: 1 })
  }
})

test('grip limits total force in a diagonal sprint', () => {
  const { x, y, z } = pushFromRest(-18, 24, 70, 9.81, .8)
  expect(y).toBe(0)
  expect(x / z).toBeCloseTo(-.75)
  expect(Math.hypot(x, z) / STEP).toBeCloseTo(70 * 9.81 * .8)
})

test('ice, weightlessness and upward gravity provide no traction', () => {
  for (const [gravity, friction] of [[9.81, 0], [0, .8], [-9.81, .8]]) {
    const impulse = pushFromRest(2, -4, 60, gravity, friction)
    expect(Math.hypot(impulse.x, impulse.z)).toBe(0)
  }
})

test('near the target, the motor scales with mass and stops pushing at the target', () => {
  const light = pushFromRest(.25, 0, 40, 9.81, .8)
  const heavy = pushFromRest(.25, 0, 80, 9.81, .8)
  expect(heavy.x).toBeCloseTo(2 * light.x)
  expect(heavy.x / (80 * STEP)).toBeCloseTo(1)
  expect(pushFromRest(0, 0, 80, 9.81, .8)).toEqual({ x: 0, y: 0, z: 0 })
})

test('a sideways drift takes longer to correct on ice', () => {
  const drift = { vx: 1, vz: .1 }
  const target = { x: 1, z: 0 }
  const ice = walkingImpulse(drift, target, 70, 9.81, surfaceFor(.1))
  const road = walkingImpulse(drift, target, 70, 9.81, surfaceFor(.8))
  expect(ice.z).toBeLessThan(0)
  expect(Math.abs(ice.z)).toBeLessThan(Math.abs(road.z) / 5)
})

test('skating alternates sideways pushes within the grip limit, only on slippery ground', () => {
  const velocity = { vx: 1.5, vz: 0 }
  const target = { x: 1.5, z: 0 }
  const push = (friction: number, balance: number) =>
    walkingImpulse(velocity, target, 70, 9.81, surfaceFor(friction), balance)
  expect(push(.1, 1).z).toBeGreaterThan(0)
  expect(push(.1, 1).z).toBeCloseTo(-push(.1, -1).z)
  expect(push(.1, 1).z).toBeLessThanOrEqual(70 * 9.81 * .1 * STEP + 1e-8)
  expect(push(0, 1).z).toBe(0)
  expect(push(.8, 1).z).toBe(0)
  const braking = walkingImpulse(velocity, { x: 0, z: 0 }, 70, 9.81, surfaceFor(.1), 1)
  expect(braking.z).toBe(0)
})

test('resting, separating and glancing contacts cannot trigger big boosts', () => {
  for (const closing of [-3, 0, .2]) expect(rebound(1, closing, 60, 80)).toBeNull()
  expect(rebound(.25, 4, 60, 80)).toBeNull()
  expect(rebound(.7, 4, 60, 80)?.jumpSpeed).toBe(0)
  expect(rebound(1, .4, 60, 80)?.jumpSpeed).toBe(0)
  expect(rebound(1, 60, 60, 80)?.jumpSpeed).toBe(6)
})
