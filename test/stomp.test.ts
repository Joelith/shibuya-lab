import { beforeAll, expect, test } from 'bun:test'
import RAPIER from '@dimforge/rapier3d-compat'
import { defaults, Simulation } from '../src/simulation'
import { IMPACT, STOMP_END, underFoot } from '../src/stomp'
import { TICKS_PER_SECOND } from '../src/physics'

beforeAll(async () => { await RAPIER.init() })

function advance(sim: Simulation, seconds: number) {
  for (let i = 0; i < Math.round(seconds * TICKS_PER_SECOND); i++) sim.step()
}

test('the sole includes the heel and three toes but misses the gaps', () => {
  expect(underFoot(0, -7)).toBeTrue()
  for (const x of [-4, 0, 4]) expect(underFoot(x, 6)).toBeTrue()
  expect(underFoot(2.2, 6)).toBeFalse()
  expect(underFoot(6, -6)).toBeFalse()
})

test('stomping interrupts walkers under the sole only, then releases them', () => {
  const sim = new Simulation({ ...defaults, population: 2, friction: 0 })
  try {
    const [hit, missed] = sim.people
    for (const p of sim.people) {
      p.body.setTranslation({ x: p === hit ? 0 : 8, y: .88 * p.size, z: 0 }, true)
    }
    sim.stomp()
    advance(sim, IMPACT - 1 / TICKS_PER_SECOND)
    expect(hit.downUntil).toBe(0)
    sim.stomp() // A second press must not restart the descent.
    sim.step()
    expect(hit.downUntil).toBeGreaterThan(sim.stats.time)
    expect(missed.downUntil).toBe(0)
    sim.jump()
    advance(sim, .2)
    expect(sim.stats.airborne).toBe(1)
    expect(hit.y).toBeLessThan(1)
    advance(sim, STOMP_END - IMPACT - .2)
    expect(sim.stats.stomping).toBeFalse()
    expect(sim.people).toContain(hit)
    sim.jump()
    advance(sim, .2)
    expect(hit.y).toBeGreaterThan(1.5)
    sim.stomp()
    expect(sim.stompTime).toBe(0)
  } finally { sim.dispose() }
})

test('the default crowd scatters and resumes crossing after the foot withdraws', () => {
  const sim = new Simulation()
  try {
    sim.stomp()
    advance(sim, 1.4)
    const running = sim.people.filter(p => p.vx * p.x + p.vz * p.z > 0 && Math.hypot(p.vx, p.vz) > 3)
    expect(running.length).toBeGreaterThan(60)
    expect(sim.people.some(p => p.downUntil > sim.stats.time)).toBeTrue()
    advance(sim, 10)
    expect(sim.people.every(p => p.downUntil <= sim.stats.time)).toBeTrue()
    expect(sim.stats.crossed).toBeGreaterThan(0)
    expect(sim.people.length).toBe(defaults.population)
  } finally { sim.dispose() }
})

test('the moving ring launches closer walkers earlier, higher and farther', () => {
  // Remove foot traction so only the shockwave can change horizontal speed.
  const sim = new Simulation({ ...defaults, population: 4, friction: 0, speed: 0, bounce: 0 })
  try {
    const starts = [[8, 0], [0, -14], [-20, 0], [0, 24]]
    const walkers = sim.people.map((p, i) => {
      const [x, z] = starts[i]
      p.body.setTranslation({ x, y: .88 * p.size, z }, true)
      return { p, x, z, launch: 0, peak: 0, range: 0 }
    })
    sim.stomp()
    for (let tick = 0; tick < 3.5 * TICKS_PER_SECOND; tick++) {
      sim.step()
      for (const w of walkers) {
        const { p, x, z } = w
        if (!w.launch && p.body.linvel().y > .1) {
          w.launch = sim.stompTime
          expect(p.vx * x + p.vz * z).toBeGreaterThan(0)
          expect(p.vx * z - p.vz * x).toBeCloseTo(0, 3)
        }
        const height = p.y - .88 * p.size
        w.peak = Math.max(w.peak, height)
        if (!w.range && w.peak > .05 && height < .01) w.range = Math.hypot(p.x - x, p.z - z)
      }
    }
    const [near, mid, far, outside] = walkers
    expect(near.launch).toBeGreaterThan(IMPACT)
    expect(near.launch).toBeLessThan(mid.launch)
    expect(mid.launch).toBeLessThan(far.launch)
    expect(near.peak).toBeGreaterThan(mid.peak)
    expect(mid.peak).toBeGreaterThan(far.peak)
    expect(near.range).toBeGreaterThan(mid.range)
    expect(mid.range).toBeGreaterThan(far.range)
    expect(far.range).toBeGreaterThan(0)
    expect(outside.launch).toBe(0)
    expect(outside.p.z).toBeCloseTo(outside.z)
  } finally { sim.dispose() }
})

test('a walker who jumps over the ring is safe on landing', () => {
  const sim = new Simulation({ ...defaults, population: 1, friction: 0, bounce: 0 })
  try {
    const p = sim.people[0]
    p.body.setTranslation({ x: 8, y: .88 * p.size, z: 0 }, true)
    sim.jump()
    sim.stomp()
    advance(sim, 1.1)
    expect(sim.stats.airborne).toBe(1)
    advance(sim, .5)
    expect(sim.stats.airborne).toBe(0)
    expect(p.vx).toBeCloseTo(0)
    expect(p.x).toBeCloseTo(8)
  } finally { sim.dispose() }
})
