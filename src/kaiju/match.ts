import RAPIER from '@dimforge/rapier3d-compat'
import { defaults, Simulation, type Person } from '../simulation'
import { STEP, TICKS_PER_SECOND } from '../physics'
import { IMPACT } from '../stomp'

/** Ability order matches the Kaiju's toolbar. Durations and recharge times are in seconds. */
export const powers = [
  { name: 'Stomp', key: 'Click', cooldown: 6, duration: IMPACT, detail: 'Aim at the street and click to drop the foot' },
  { name: 'Ice Age', key: '1', cooldown: 12, duration: 4, detail: 'Turn the road to ice' },
  { name: 'Pinball', key: '2', cooldown: 12, duration: 4, detail: 'Make collisions launch people' },
  { name: 'Moon Gravity', key: '3', cooldown: 15, duration: 5, detail: 'Reduce gravity and lift the crowd' },
  { name: 'Rush Hour', key: '4', cooldown: 10, duration: 5, detail: 'Double pedestrian speed' },
  { name: 'Earthquake', key: '5', cooldown: 15, duration: .6, detail: 'Launch everyone into the air' },
] as const

const duration = 60
const frenzy = 10
const limit = 16.8
const corner = 12.8
const goals = [
  [1, -1], [-1, -1], [-1, 1], [1, 1], [1, -1], [-1, 1], [-1, -1], [1, -1], [1, 1], [-1, 1],
].map(([x, z]) => ({ x: x * corner, z: z * corner }))
const settings = { ...defaults, population: 136, speed: 2.25 }
const clamp = (n: number): number => Math.max(-limit, Math.min(limit, n))

/** Ground position in metres. */
export interface Point { x: number, z: number }
/** Sound effects requested by the game on a simulation tick. */
export type Cue = 'jump' | 'warning' | 'impact' | 'power' | 'score' | 'siren' | 'end' | 'tick'

/** One 60-second leg, with the same starting crowd and destinations for both commuters. */
export class Round {
  readonly sim = new Simulation(settings)
  readonly runner: Person
  readonly keys = new Set<string>()
  readonly cooldown = powers.map(() => 0)
  readonly active = powers.map(() => 0)
  private ticks = 0
  private jumping = false
  private jumpReady = 0
  private clean = true
  private streak = 0
  private winded = false
  private feedUntil = 0
  private notice = ''
  stamina = 1
  score = 0
  crossings = 0

  constructor(private sound: (cue: Cue) => void = () => {}) {
    const p = this.runner = this.sim.commuter = this.sim.people[0]
    p.x = -corner
    p.z = corner
    p.size = 1.18
    p.y = .88 * p.size
    p.body.collider(0).setShape(new RAPIER.Capsule(.55 * p.size, .33 * p.size))
    p.body.collider(0).setMass(90)
    p.body.setTranslation({ x: p.x, y: p.y, z: p.z }, true)
    p.heading = Math.PI * .75
  }

  get remaining(): number { return duration - this.ticks / TICKS_PER_SECOND }
  get frenzy(): boolean { return this.remaining <= frenzy }
  get goal(): Point { return goals[this.crossings % goals.length] }
  get multiplier(): number { return 1 + Math.min(4, this.streak) * .25 }
  get message(): string { return this.sim.stats.time < this.feedUntil ? this.notice : '' }
  get down(): boolean { return this.runner.downUntil > this.sim.stats.time }

  /** Freeze the footprint at click time. Timed modifiers can overlap independently. */
  cast(index: number, point?: Point): void {
    if (!this.remaining || !powers[index] || this.cooldown[index] || (!index && !point)) return
    this.cooldown[index] = powers[index].cooldown * TICKS_PER_SECOND
    this.active[index] = Math.round(powers[index].duration * TICKS_PER_SECOND)
    if (index === 0 && point) {
      this.sim.stomp(point.x, point.z)
      this.sound('warning')
    } else {
      this.configure()
      if (index === 5) this.sim.jump()
      if (index === 3) {
        for (const p of this.sim.people) {
          if (p.y < .88 * p.size + .08 && p.downUntil <= this.sim.stats.time) {
            p.body.applyImpulse({ x: 0, y: p.body.mass() * 2.3, z: 0 }, true)
          }
        }
      }
      this.sound('power')
    }
  }

  private configure(): void {
    const [, ice, bounce, moon, rush] = this.active
    this.sim.configure({
      ...settings, friction: ice ? .12 : settings.friction, bounce: bounce ? 1 : settings.bounce,
      gravity: moon ? 1.62 : settings.gravity, speed: rush ? 2 * settings.speed : settings.speed,
    })
  }

  /** Only a deliberate jump can earn a shockwave bonus. */
  jump(): void {
    const p = this.runner
    if (!this.remaining || this.down || this.jumpReady > this.ticks || p.y > .88 * p.size + .06 ||
      p.body.linvel().y > .5 || p.recoilUntil > this.sim.stats.time) return
    p.body.applyImpulse({ x: 0, y: 5.2 * p.body.mass(), z: 0 }, true)
    this.jumping = true
    this.jumpReady = this.ticks + Math.round(1.65 * TICKS_PER_SECOND)
    this.sound('jump')
  }

  private move(): void {
    const p = this.runner
    const held = (code: string): number => Number(this.keys.has(code))
    const dx = held('KeyD') - held('KeyA'), dz = held('KeyS') - held('KeyW')
    const length = Math.hypot(dx, dz)
    const sprint = !!length && !this.down && !this.winded && (held('ShiftLeft') || held('ShiftRight'))
    this.stamina = Math.max(0, Math.min(1, this.stamina + STEP * (sprint ? -.42 : .28)))
    if (!this.stamina) this.winded = true
    if (this.stamina > .36) this.winded = false
    if (this.down || p.recoilUntil > this.sim.stats.time) return

    const speed = (sprint ? 10.5 : 6.5) / (length || 1)
    const airborne = p.y > .88 * p.size + .06
    const v = p.body.linvel()
    // Keep some steering in the air. On ice, a sprint needs room to brake.
    const grip = airborne ? .035 : this.active[1] ? .018 : .23
    p.balance = this.active[1] ? Math.sin(this.sim.stats.time * 6) : 0
    p.body.setLinvel({ x: v.x + (dx * speed - v.x) * grip, y: v.y, z: v.z + (dz * speed - v.z) * grip }, true)
  }

  private award(points: number, label: string): void {
    this.score += points
    this.notice = label + '  ' + (points > 0 ? '+' : '') + points
    this.feedUntil = this.sim.stats.time + 1.4
    if (points > 0) this.sound('score')
  }

  private resolve(wasDown: boolean): void {
    const p = this.runner
    if (Math.abs(p.x) > limit || Math.abs(p.z) > limit) {
      p.x = clamp(p.x)
      p.z = clamp(p.z)
      p.body.setTranslation({ x: p.x, y: p.y, z: p.z }, true)
    }
    if (this.sim.contact) this.clean = false
    if (this.down && !wasDown) {
      this.clean = false
      this.streak = 0
      this.award(-25, 'Stomped!')
    }
    if (this.sim.crossedWave && this.jumping) this.award(25, 'Wave jump')
    if (this.down || p.y <= .88 * p.size + .06) this.jumping = false
    if (this.down || Math.hypot(this.goal.x - p.x, this.goal.z - p.z) > 2.75) return
    this.award(100 * this.multiplier + (this.clean ? 50 : 0), this.clean ? 'Clean crossing' : 'Crossing')
    this.crossings++
    this.streak++
    this.clean = true
  }

  /** Advance one fixed tick, including any cooldown already in progress at frenzy time. */
  step(): void {
    if (!this.remaining) return
    const wasDown = this.down, rate = this.frenzy ? 2 : 1
    this.move()
    this.sim.step()
    this.ticks++
    this.resolve(wasDown)
    for (let i = 0; i < powers.length; i++) {
      this.cooldown[i] = Math.max(0, this.cooldown[i] - rate)
      if (this.active[i] && --this.active[i] === 0) {
        if (!i) this.sound('impact')
        else this.configure()
      }
    }
    if (!this.remaining) this.sound('end')
    else if (this.frenzy && this.ticks % TICKS_PER_SECOND === 0) this.sound('siren')
  }

  /** Release the Rapier world at a role swap or exit. */
  dispose(): void { this.sim.dispose() }
}
