import { expect, test } from 'bun:test'
import { planTrip, progress, Neighbours } from '../src/behaviour'
import { randomSequence, routes } from '../src/layout'

test('new walkers approach each crossing from both sides on the footpath', () => {
  const random = randomSequence(42)
  const directions = new Set<string>()
  for (let i = 0; i < 100; i++) {
    const t = planTrip(random, false)
    const p = { x: t.startX, z: t.startZ, y: 1, vx: 0, vz: 0 }
    expect(progress(t, p)).toBeLessThan(-t.half)
    expect(Math.abs(p.x)).toBeGreaterThan(10)
    expect(Math.abs(p.z)).toBeGreaterThan(10)
    directions.add([t.x * t.dx, t.z * t.dz, t.dx, t.dz, Math.round(t.z / 10), Math.round(t.x / 10)].slice(2).join(','))
  }
  expect(routes.length).toBe(5)
  expect(directions.size).toBeGreaterThanOrEqual(10)
})

test('wait at red, enter on green and finish even after red returns', () => {
  const crowd = new Neighbours()
  const t = planTrip(() => .44, false)
  const p = { x: t.x - (t.half + .8) * t.dx, z: t.z - (t.half + .8) * t.dz, y: 1, vx: 0, vz: 0 }
  const velocity = (green: boolean) => {
    const v = crowd.desiredVelocity(t, p, 1.5, green, 10)
    return Math.hypot(v.x, v.z)
  }
  expect(velocity(false)).toBeCloseTo(0)
  expect(velocity(true)).toBeGreaterThan(1)
  expect(velocity(false)).toBeGreaterThan(1)
})

test('a nearby walker ahead changes the intended direction', () => {
  const t = planTrip(() => .44, true)
  const p = { x: t.x, z: t.z, y: 1, vx: 0, vz: 0 }
  const crowd = new Neighbours()
  crowd.add({ ...p, x: p.x + t.dx, z: p.z + t.dz })
  const v = crowd.desiredVelocity(t, p, 1.5, true, 0)
  expect(Math.abs(v.x * t.dz - v.z * t.dx)).toBeGreaterThan(.1)
})
