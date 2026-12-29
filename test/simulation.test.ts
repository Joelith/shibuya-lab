import { beforeAll, expect, test } from 'bun:test'
import RAPIER from '@dimforge/rapier3d-compat'
import { defaults, Simulation } from '../src/simulation'

beforeAll(async () => { await RAPIER.init() })
function advance(sim: Simulation, ticks: number) {
  for (let i = 0; i < ticks; i++) sim.step()
}

test('the crossing runs through both signals and replaces departures', () => {
  const sim = new Simulation()
  advance(sim, 1200)
  expect(sim.stats.crossed).toBeGreaterThan(25)
  expect(sim.stats.green).toBeFalse()
  advance(sim, 600)
  expect(sim.people.length).toBe(100)
  expect(sim.stats.green).toBeTrue()
  expect(sim.stats.averageTime).toBeGreaterThan(0)
  sim.configure({ ...defaults, population: 50 })
  expect(sim.people.length).toBe(50)
  sim.dispose()
}, 20000)

test('ice prevents a start, and removing friction preserves momentum', () => {
  const settings = { ...defaults, population: 1 }
  const sim = new Simulation({ ...settings, friction: 0 })
  advance(sim, 60)
  expect(sim.stats.speed).toBeLessThan(.1)
  sim.configure(settings)
  advance(sim, 60)
  const v = sim.stats.speed
  expect(v).toBeGreaterThan(.8)
  sim.configure({ ...settings, friction: 0, speed: 0 })
  advance(sim, 30)
  expect(sim.stats.speed).toBeCloseTo(v, 1)
  sim.dispose()
})

test('gravity and restitution affect airtime and rebound', () => {
  function height(gravity: number, bounce: number) {
    const sim = new Simulation({ ...defaults, gravity, bounce, speed: 0, population: 1 })
    advance(sim, 5)
    sim.jump()
    advance(sim, 96)
    const y = sim.people[0].y
    sim.dispose()
    return y
  }
  expect(height(9.81, 0)).toBeLessThan(1.1)
  expect(height(9.81, 1)).toBeGreaterThan(1.7)
  expect(height(1.62, 0)).toBeGreaterThan(6)
  expect(height(-9.81, 0)).toBeGreaterThan(10)
})

test('the same walker glides on ice and brakes quickly on sticky ground', () => {
  function travelAfterBraking(friction: number) {
    const settings = { ...defaults, population: 1 }
    const sim = new Simulation(settings)
    try {
      // Let the partial trip finish, then brake on the next, unobstructed trip.
      advance(sim, 300)
      const walker = sim.people[0]
      const { x, z } = walker
      expect(sim.stats.speed).toBeGreaterThan(1)
      sim.configure({ ...settings, friction, speed: 0 })
      advance(sim, 180)
      expect(sim.people[0]).toBe(walker)
      return Math.hypot(walker.x - x, walker.z - z)
    } finally { sim.dispose() }
  }
  const pavement = travelAfterBraking(.8)
  expect(travelAfterBraking(.1)).toBeGreaterThan(5 * pavement)
  expect(travelAfterBraking(2)).toBeLessThan(.5 * pavement)
})

test('sticky ground reduces cruising speed, and grip returns when the slider resets', () => {
  const settings = { ...defaults, population: 1 }
  const sim = new Simulation(settings)
  try {
    advance(sim, 300)
    const normal = sim.stats.speed
    sim.configure({ ...settings, friction: 2 })
    advance(sim, 60)
    expect(sim.stats.speed).toBeLessThan(normal * .4)
    sim.configure(settings)
    advance(sim, 60)
    expect(sim.stats.speed).toBeGreaterThan(normal * .9)
  } finally { sim.dispose() }
})

// Launch two walkers towards each other in isolation. The walker motor is off
// and the ground is frictionless, so horizontal momentum should be conserved.
function headOn(bounce: number) {
  const sim = new Simulation({ ...defaults, population: 2, bounce, speed: 0, friction: 0 })
  try {
    const [left, right] = sim.people
    for (const [i, person] of sim.people.entries()) {
      const direction = i === 0 ? 1 : -1
      person.body.setTranslation({ x: -direction, y: .88 * person.size, z: 0 }, true)
      person.body.applyImpulse({ x: direction * person.body.mass() * 1.5, y: 0, z: 0 }, true)
    }
    const initial = (left.body.mass() - right.body.mass()) * 1.5
    for (let i = 0; i < 45 && !sim.stats.collisions; i++) sim.step()
    expect(sim.stats.collisions).toBe(1)
    const momentum = left.body.mass() * left.vx + right.body.mass() * right.vx
    const separation = right.vx - left.vx
    expect(momentum).toBeCloseTo(initial, 2)
    expect(left.vx).toBeLessThan(0)
    expect(right.vx).toBeGreaterThan(0)
    if (left.body.mass() < right.body.mass()) expect(-left.vx).toBeGreaterThan(right.vx)
    else expect(right.vx).toBeGreaterThan(-left.vx)
    advance(sim, 18)
    return { separation, airborne: sim.stats.airborne, gap: right.x - left.x }
  } finally { sim.dispose() }
}

test('higher bounciness knocks both walkers back, then lifts them on hard hits', () => {
  const ordinary = headOn(.25), spring = headOn(.65), launch = headOn(1)
  expect(spring.separation).toBeGreaterThan(ordinary.separation * 2)
  expect(spring.gap).toBeGreaterThan(ordinary.gap + 1)
  expect(spring.airborne).toBe(0)
  expect(launch.separation).toBeGreaterThan(spring.separation)
  expect(launch.airborne).toBe(2)
})
