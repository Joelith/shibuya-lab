import RAPIER from '@dimforge/rapier3d-compat'
import { Neighbours, planTrip, progress, type Motion, type Trip } from './behaviour'
import { escapeVelocity, EXIT, IMPACT, LIFT, RECOVERY, STOMP_END, underFoot, WAVE_DURATION, waveImpulse, waveRadius } from './stomp'
import { randomSequence } from './layout'
import { PAVEMENT, STEP, TICKS_PER_SECOND, rebound, signalAt, surfaceFor, walkingImpulse } from './physics'

export const defaults = { gravity: 9.81, friction: PAVEMENT, bounce: .1, speed: 1.55, population: 100 }
export type Settings = typeof defaults
export const initialStats = {
  time: 0, count: 0, crossed: 0, averageTime: 0, speed: 0, collisions: 0,
  peak: 0, energy: 0, airborne: 0, fps: 0, green: true, remaining: 20, stomping: false,
}
export type Stats = typeof initialStats

export interface Person extends Motion {
  body: RAPIER.RigidBody
  trip: Trip
  size: number
  style: number
  phase: number
  heading: number
  balance: number
  recoilUntil: number
  downUntil: number
}

export class Simulation {
  world = new RAPIER.World({ x: 0, y: -defaults.gravity, z: 0 })
  people: Person[] = []
  stats = { ...initialStats }
  private byCollider = new Map<number, Person>()
  private queue = new RAPIER.EventQueue(true)
  private ground: RAPIER.Collider
  private random = randomSequence(442)
  private neighbours = new Neighbours()
  private ticks = 0
  // Optional human control keeps the runner in the same contact solver as the crowd.
  commuter?: Person
  contact = false
  crossedWave = false
  stompAt = { x: 0, z: 0 }
  private stompStart = -Infinity
  private waveHits = new WeakSet<Person>()
  get stompTime() { return (this.ticks - this.stompStart) * STEP }

  private contacts = new Uint32Array(TICKS_PER_SECOND)
  private timed = 0
  private settings = { ...defaults }
  private surface = surfaceFor(PAVEMENT)
  get ice() { return this.surface.ice }

  constructor(settings = defaults) {
    this.world.timestep = STEP
    this.ground = this.world.createCollider(
      RAPIER.ColliderDesc.cuboid(80, .5, 80).setTranslation(0, -.5, 0)
        .setFriction(0).setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min)
    )
    this.configure(settings, true)
  }

  configure(settings: Settings, initial = false) {
    this.settings = { ...settings }
    this.world.gravity = { x: 0, y: -settings.gravity, z: 0 }
    this.surface = surfaceFor(settings.friction)
    this.ground.setFriction(this.surface.slidingFriction)
    this.ground.setRestitution(settings.bounce)
    for (const p of this.people) {
      p.body.collider(0).setRestitution(settings.bounce)
      p.body.wakeUp()
    }
    while (this.people.length > settings.population) this.retire(this.people.pop()!)
    while (this.people.length < settings.population) this.spawn(initial && this.people.length < 95)
    this.stats.count = this.people.length
  }

  private spawn(initial: boolean) {
    const random = this.random
    let trip = planTrip(random, initial && random() < .82)
    for (let attempt = 0; attempt < 24; attempt++) {
      if (!this.people.some(p => (p.x - trip.startX) ** 2 + (p.z - trip.startZ) ** 2 < .86 && p.y < 2)) break
      trip = planTrip(random, initial && random() < .82)
      // Spill the largest queues further along the footpath.
      if (attempt > 5 && !trip.committed && (trip.dx === 0 || trip.dz === 0)) {
        const extra = random() * 23
        trip.startX -= trip.dx * extra
        trip.startZ -= trip.dz * extra
      }
    }
    const size = .88 + random() * .24
    const x = trip.startX, y = .88 * size, z = trip.startZ
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(x, y, z).lockRotations().setCcdEnabled(true))
    const collider = this.world.createCollider(RAPIER.ColliderDesc.capsule(.55 * size, .33 * size)
      .setMass(70 * size ** 3).setFriction(.15).setRestitution(this.settings.bounce)
      .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS), body)
    const person = { x, y, z, vx: 0, vz: 0, trip, body, size, style: Math.floor(random() * 10000),
      heading: Math.atan2(trip.dx, trip.dz), balance: 0, recoilUntil: 0, downUntil: 0, phase: random() * 6.28 }
    this.people.push(person)
    this.byCollider.set(collider.handle, person)
  }

  private retire(p: Person) {
    this.byCollider.delete(p.body.collider(0).handle)
    this.world.removeRigidBody(p.body)
  }

  private onImpact(first: number, second: number) {
    const a = this.byCollider.get(first), b = this.byCollider.get(second)
    const now = this.stats.time
    if (!a || !b || a.downUntil > now || b.downUntil > now || a.recoilUntil > now || b.recoilUntil > now) return
    // Use the last tick's approach velocities, before Rapier separated the pair.
    // Only ground contacts get the bonus, so midair collisions can't chain jumps.
    if (a.y > .88 * a.size + .06 || b.y > .88 * b.size + .06) return
    const dx = b.x - a.x, dz = b.z - a.z
    const distance = Math.hypot(dx, dz)
    if (distance < .001) return
    const nx = dx / distance, nz = dz / distance
    const closing = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz
    const ma = a.body.mass(), mb = b.body.mass()
    const kick = rebound(this.settings.bounce, closing, ma, mb)
    if (!kick) return
    const x = nx * kick.impulse, z = nz * kick.impulse
    a.body.applyImpulse({ x: -x, y: ma * kick.jumpSpeed, z: -z }, true)
    b.body.applyImpulse({ x, y: mb * kick.jumpSpeed, z }, true)
    // Give them time to recoil before steering takes over again.
    a.recoilUntil = b.recoilUntil = now + kick.recovery
  }

  /** Lock the impact point until this stomp and its wave are finished. */
  stomp(x = 0, z = 0): void {
    if (this.stats.stomping && (!this.commuter || this.stompTime < EXIT)) return
    this.stompAt = { x, z }
    this.stompStart = this.ticks
    this.waveHits = new WeakSet()
    this.stats.stomping = true
  }

  // Give each grounded person the same change in vertical speed, regardless of mass.
  jump() {
    for (const p of this.people) if (p.downUntil <= this.stats.time && p.y < p.size * .88 + .065) {
      p.body.applyImpulse({ x: 0, y: 6 * p.body.mass(), z: 0 }, true)
    }
  }

  step() {
    this.contact = this.crossedWave = false
    const s = this.stats, cfg = this.settings
    s.time = ++this.ticks * STEP
    Object.assign(s, signalAt(this.ticks))
    const stomp = this.stompTime
    s.stomping = stomp < STOMP_END
    this.neighbours.clear()
    for (const p of this.people) this.neighbours.add(p)
    for (const p of this.people) {
      if (p === this.commuter || p.downUntil > s.time) continue
      const fleeing = stomp >= .18 + (p.style % 20) * .01 && stomp < LIFT + .5 + p.trip.pace * .4
      const target = fleeing
        ? escapeVelocity(p, p.trip, Math.max(5.6, cfg.speed) * p.trip.pace, this.stompAt)
        : this.neighbours.desiredVelocity(p.trip, p, cfg.speed, s.green, s.time)
      if (p.recoilUntil > s.time || p.y > .88 * p.size + .04 || cfg.gravity <= 0) continue
      // Different skaters lose their balance at different times.
      p.balance = this.ice ? Math.sin(s.time * 2.4 * p.trip.pace + p.style) : 0
      const impulse = walkingImpulse(p, target, p.body.mass(), cfg.gravity, this.surface, p.balance)
      p.body.applyImpulse(impulse, true)
    }
    this.world.step(this.queue)
    const slot = this.ticks % TICKS_PER_SECOND
    s.collisions -= this.contacts[slot]
    this.contacts[slot] = 0
    this.queue.drainCollisionEvents((a, b, started) => {
      if (started && a !== this.ground.handle && b !== this.ground.handle) {
        if (this.commuter && (this.byCollider.get(a) === this.commuter || this.byCollider.get(b) === this.commuter)) {
          this.contact = true
        }
        this.contacts[slot]++
        s.collisions++
        if (cfg.bounce > .25) this.onImpact(a, b)
      }
    })
    const { x: sx, z: sz } = this.stompAt
    const wave = stomp >= IMPACT && stomp <= IMPACT + WAVE_DURATION
    const radius = wave ? waveRadius(stomp) : 0
    const previousRadius = wave ? waveRadius(stomp - STEP) : 0
    s.speed = s.airborne = s.energy = 0
    for (let i = this.people.length - 1; i >= 0; i--) {
      const p = this.people[i]
      const pos = p.body.translation()
      // Stop once on contact, including anyone sliding in while the foot is down.
      if (wave && p.downUntil <= s.time) {
        const dx = pos.x - sx, dz = pos.z - sz
        const grounded = pos.y < .88 * p.size + .15
        // Jumping clears the wave, but the descending sole still catches a runner.
        if (stomp < LIFT && (grounded || p === this.commuter) && underFoot(dx, dz)) {
          p.downUntil = s.time + (p === this.commuter ? 1.4 : RECOVERY)
          p.recoilUntil = 0
          p.balance = 0
          if (!grounded) p.body.setTranslation({ x: pos.x, y: .88 * p.size, z: pos.z }, true)
          p.body.setLinvel({ x: 0, y: 0, z: 0 }, true)
        } else if (!this.waveHits.has(p) && Math.hypot(p.x - sx, p.z - sz) >= previousRadius &&
                   Math.hypot(dx, dz) <= radius) {
          this.waveHits.add(p)
          if (grounded) {
            const impulse = waveImpulse(dx, dz, p.body.mass())
            p.body.applyImpulse(impulse, true)
            p.recoilUntil = s.time + .08 * impulse.y / p.body.mass()
          } else if (p === this.commuter) this.crossedWave = true
        }
      }
      const v = p.body.linvel()
      p.x = pos.x
      p.y = pos.y
      p.z = pos.z
      p.vx = v.x
      p.vz = v.z
      const horizontal = Math.hypot(v.x, v.z)
      const speed = Math.hypot(horizontal, v.y)
      s.speed += speed
      s.peak = Math.max(s.peak, speed)
      s.energy += .5 * p.body.mass() * speed ** 2
      const flying = pos.y > .88 * p.size + .1
      if (flying) s.airborne++
      if (p.downUntil <= s.time && horizontal > .15 && !flying && p.recoilUntil <= s.time) {
        p.phase += Math.min(horizontal, 4) * STEP * 5.6
        p.heading = Math.atan2(v.x, v.z)
      }
      // Let fleeing walkers reach the pavement before recycling them.
      if (p === this.commuter) continue
      const arrived = stomp >= EXIT && p.trip.committed && progress(p.trip, p) > p.trip.half + 2 && !flying
      if (arrived) {
        s.crossed++
        if (p.trip.entered !== null) s.averageTime += (s.time - p.trip.entered - s.averageTime) / ++this.timed
      }
      if (arrived || pos.y > 60 || Math.abs(pos.x) > 68 || Math.abs(pos.z) > 68) {
        this.retire(p)
        this.people.splice(i, 1)
      }
    }
    s.speed /= s.count
    while (this.people.length < cfg.population) this.spawn(false)
  }

  dispose() { this.queue.free(); this.world.free() }
}
