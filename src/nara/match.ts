import { randomSequence } from '../layout'

/** Playable half-extents in metres. Positive z points down the screen. */
export const park = { x: 14, z: 9 }
export const hz = 60
export const defaults = { count: 14, speed: 3.6, hungerTime: 12, duration: 45, pace: 6, range: 12 }
/** Editable match parameters, measured in metres and seconds. */
export type Rules = typeof defaults

interface Point { x: number; z: number }
interface Walker extends Point { angle: number; stride: number }
interface Deer extends Walker { heading: number; turn: number; pace: number; alert: boolean; lastFedTick: number }

const clamp = (n: number, limit: number) => Math.max(-limit, Math.min(limit, n))
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
const runner = (x: number): Walker => ({ x, z: 0, stride: 0, angle: 0 })
const hitRadius = 1.02
const runnerGap = 1.3
const immunity = Math.round(.85 * hz)

function walk(body: Walker, dx: number, dz: number, speed: number, obstacle?: Point) {
  const length = Math.hypot(dx, dz)
  if (!length || !speed) return
  const step = speed / hz / length
  let x = clamp(body.x + dx * step, park.x)
  let z = clamp(body.z + dz * step, park.z)
  if (obstacle && Math.hypot(x - obstacle.x, z - obstacle.z) < runnerGap) {
    // Stop the inward part of the step but keep sideways movement along the block.
    const gap = distance(body, obstacle)
    const nx = (body.x - obstacle.x) / gap
    const nz = (body.z - obstacle.z) / gap
    const correction = runnerGap - (x - obstacle.x) * nx - (z - obstacle.z) * nz
    x += correction * nx
    z += correction * nz
    if (Math.abs(x) > park.x || Math.abs(z) > park.z) return
  }
  body.stride += Math.hypot(x - body.x, z - body.z) * 4
  body.angle = Math.atan2(dx, dz)
  body.x = x
  body.z = z
}

function direction(keys: Set<string>, [left, right, up, down]: string[]): Point {
  return {
    x: Number(keys.has(right)) - Number(keys.has(left)),
    z: Number(keys.has(down)) - Number(keys.has(up)),
  }
}

/** One match. Scores are integer ticks so every instant belongs to exactly one runner. */
export class Match {
  readonly players = [runner(-6), runner(6)]
  readonly deer: Deer[] = []
  readonly scores = [0, 0]
  holder = 0
  ticks = 0
  protectedTicks = 0
  private readonly random: () => number
  private cpuDirection = { x: 0, z: 0 }

  /** Start with two runners and a seeded herd, outside the runners' starting zones. */
  constructor(public rules: Rules, readonly solo: boolean, seed = Date.now()) {
    this.random = randomSequence(seed)
    this.configure(rules)
  }

  /** Keep existing positions and scores when changing the herd or speeds. */
  configure(rules: Rules): void {
    this.rules = { ...rules, duration: this.ticks ? this.rules.duration : rules.duration }
    this.deer.length = Math.min(this.deer.length, rules.count)
    while (this.deer.length < rules.count) {
      const x = (this.random() * 2 - 1) * park.x
      const z = (this.random() * 2 - 1) * park.z
      if (this.players.some(p => distance(p, { x, z }) < 3.5)) continue
      if (this.deer.some(d => distance(d, { x, z }) < 1.5)) continue
      const angle = this.random() * Math.PI * 2
      this.deer.push({ x, z, angle, heading: angle, stride: 0, turn: 0,
        pace: .85 + this.random() * .3, alert: false, lastFedTick: this.ticks })
    }
  }

  get remaining(): number { return this.rules.duration - this.ticks / hz }

  // A human-like reaction interval keeps the CPU from dodging on every single tick.
  private planCPU(input: Point): Point {
    const cpu = this.players[1]
    if (this.ticks % 21 !== 0 && this.protectedTicks !== immunity) return this.cpuDirection
    if (this.holder === 0) {
      // Shorten the prediction at close range so the CPU holds its ground on contact.
      const runner = this.players[0]
      const prediction = Math.min(this.rules.pace * .45, distance(cpu, runner) / 2)
      const lead = prediction / Math.max(1, Math.hypot(input.x, input.z))
      this.cpuDirection = {
        x: clamp(runner.x + input.x * lead, park.x) - cpu.x,
        z: clamp(runner.z + input.z * lead, park.z) - cpu.z,
      }
    } else {
      let best = -Infinity
      for (let i = 0; i < 12; i++) {
        const angle = i * Math.PI / 6
        const x = Math.sin(angle), z = Math.cos(angle)
        const next = { x: cpu.x + x * 3, z: cpu.z + z * 3 }
        const edge = Math.min(park.x - Math.abs(next.x), park.z - Math.abs(next.z))
        const halfway = { x: cpu.x + x * 1.5, z: cpu.z + z * 1.5 }
        const clearance = Math.min(...this.deer.map(d =>
          Math.min(distance(d, next), distance(d, halfway) + .65)))
        const blocked = distance(this.players[0], halfway) < runnerGap
        const value = clearance + Math.min(1, edge) * 1.8 + this.random() * 1.6 - (blocked ? 4 : 0)
        if (value > best) {
          best = value
          this.cpuDirection = { x, z }
        }
      }
    }
    return this.cpuDirection
  }

  private movePlayers(keys: Set<string>) {
    const arrows = direction(keys, ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'])
    const inputs = [arrows, this.solo ? this.planCPU(arrows) : direction(keys, ['KeyA', 'KeyD', 'KeyW', 'KeyS'])]
    // The blocker gets first choice of open ground. Neither runner can shove the other.
    for (const index of [1 - this.holder, this.holder]) {
      const pace = this.rules.pace * (this.solo && index === 1 ? .8 : 1)
      walk(this.players[index], inputs[index].x, inputs[index].z, pace, this.players[1 - index])
    }
  }

  private moveDeer(d: Deer, target: Walker) {
    const gap = distance(d, target)
    d.alert = gap < this.rules.range
    if (--d.turn <= 0 || Math.abs(d.x) >= park.x || Math.abs(d.z) >= park.z) {
      d.turn = hz * (1 + this.random() * 2)
      d.heading = Math.atan2(-d.x, -d.z) + (this.random() - .5) * Math.PI * 1.4
    }
    let dx = Math.sin(d.heading), dz = Math.cos(d.heading)
    // A handoff startles nearby deer. Give the new holder room to move,
    // even when the other runner has led the entire herd to their feet.
    const scatter = this.protectedTicks > 0 && gap < 4
    if (scatter) {
      dx = d.x - target.x || .01
      dz = d.z - target.z
    } else if (d.alert) {
      dx = (target.x - d.x) / Math.max(.01, gap)
      dz = (target.z - d.z) / Math.max(.01, gap)
    }
    // Separate nearby deer so the whole herd doesn't collapse into a single point.
    for (const other of this.deer) {
      const x = d.x - other.x, z = d.z - other.z
      const squared = x * x + z * z
      if (!squared || squared > 2.56) continue
      const push = 1.6 / Math.sqrt(squared) - 1
      dx += x * push
      dz += z * push
    }
    // Hunger builds even while wandering. Only simulation ticks count, so pausing
    // or changing the herd size never ages the existing deer.
    const hunger = Math.min(1, (this.ticks - d.lastFedTick) / (hz * this.rules.hungerTime))
    const speed = this.rules.speed * d.pace * (1 + hunger)
    walk(d, dx, dz, speed * (d.alert || scatter ? 1 : .32))
    return distance(d, target)
  }

  /** Advance both players and the herd together, awarding at most one handoff per tick. */
  step(keys: Set<string>): void {
    if (this.remaining <= 0) return
    this.movePlayers(keys)

    const target = this.players[this.holder]
    // If several deer reach the holder together, only the closest gets the biscuit.
    let fed: Deer | undefined
    let closest = hitRadius
    for (const deer of this.deer) {
      const gap = this.moveDeer(deer, target)
      if (gap <= closest) {
        closest = gap
        fed = deer
      }
    }
    this.ticks++
    this.scores[this.holder]++
    if (this.protectedTicks > 0) this.protectedTicks--
    else if (fed && this.remaining > 0) {
      fed.lastFedTick = this.ticks
      this.holder = 1 - this.holder
      this.protectedTicks = immunity
    }
  }
}
