/** Each check spans one slow-motion section of the flip. Durations are seconds. */
export const checks = [
  { name: 'Takeoff', start: 0, end: .12, sweep: 1.2, travel: .48 },
  { name: 'Tuck', start: .34, end: .43, sweep: 1.02, travel: .64 },
  { name: 'Landing', start: .72, end: .81, sweep: .86, travel: .58 },
] as const

/** Multipliers relative to the original flip, plus the number of distracted checks. */
export const defaults = { barTime: 1, between: 1, speed: 1, gravity: 1, distractions: 1, randomTargets: true, fakeOuts: true }
/** Settings are fixed for a single attempt. */
export type Difficulty = typeof defaults
/** Keyboard codes shared by the prompts, touch controls and input handler. */
export const arrows = ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'] as const
/** The second move requires a direction instead of Space. */
export type Direction = typeof arrows[number]
/** Valid quick-time inputs. */
export type FlipKey = Direction | 'Space'

/** Distance from centre to each edge, as a fraction of the entire meter. */
export const green = .10
export const yellow = .25
type Hit = 'Perfect' | 'Good' | 'Miss' | 'Too late' | 'Wrong key'
type Phase = 'ready' | 'timing' | 'moving' | 'tumbling' | 'result'

/** Grade the exact pointer position, including the edges of the safe bands. */
export function grade(position: number, target = .5): Hit {
  const offset = Math.abs(position - target) - Number.EPSILON
  return offset <= green ? 'Perfect' : offset <= yellow ? 'Good' : 'Miss'
}

/** The decoy needle travels downward, reaching green on the opposite half of the sweep. */
export function decoyTarget(realTarget: number): number {
  return realTarget >= .5 ? .72 : .28
}

/** An illustrated obstruction crossing the screen once, on the upward pass. */
export interface Distraction {
  kind: 'bird' | 'fan' | 'decoy' | 'selfie'
  progress: number
}

/** A single three-input attempt. Time only advances when the game is visible. */
export class Attempt {
  phase: Phase = 'ready'
  index = 0
  elapsed = 0
  progress = 0
  pointer = 0
  readonly hits: Hit[] = []
  readonly tuck: Direction
  private readonly targets: number[]
  private from = 0
  private pass = 0
  private readonly crossings = new Map<number, { kind: Distraction['kind']; centre: number }>()

  /** Draw the tuck and a distinct set of obstructed stages once, never on rerender. */
  constructor(readonly settings: Difficulty = defaults, random: () => number = Math.random) {
    this.tuck = arrows[Math.floor(random() * arrows.length)]
    // Shuffle low, middle and high positions, with a little variation within each.
    // The widest band extends 25% either side, so even the extremes fit the meter.
    const zones = [.28, .455, .63]
    const draw = <T>(pool: T[]) => pool.splice(Math.floor(random() * pool.length), 1)[0]
    this.targets = checks.map(() => settings.randomTargets ? draw(zones) + random() * .09 : .5)

    const available = checks.map((_, i) => i)
    const kinds: Distraction['kind'][] = ['bird', 'fan']
    if (settings.fakeOuts) kinds.push('decoy', 'selfie')
    for (let i = 0; i < settings.distractions && available.length; i++) {
      const stage = draw(available)
      if (!kinds.length) kinds.push('bird', 'fan')
      const kind = draw(kinds)
      const centre = this.targets[stage] + (random() - .5) * .1
      this.crossings.set(stage, { kind, centre })
    }
  }

  get target(): number { return this.targets[this.index] }
  get check(): typeof checks[number] { return checks[this.index] }
  get requiredKey(): FlipKey { return this.index === 1 ? this.tuck : 'Space' }
  get sweep(): number { return this.check.sweep * this.settings.barTime }
  get travel(): number { return this.check.travel * (this.index < 2 ? this.settings.between : 1) }

  get distraction(): Distraction | undefined {
    const crossing = this.crossings.get(this.index)
    if (!crossing || (this.phase !== 'timing' && this.phase !== 'moving')) return
    // Let the object finish flying off after a successful early press.
    const pass = this.pass + (this.phase === 'moving' ? this.elapsed / this.travel : 0)
    // The fake meter needs a whole sweep to be convincing. Other interruptions
    // peak near the real target and always clear before the downward pass.
    const duration = Math.min(.86, 2 * crossing.centre, 2 * (1 - crossing.centre))
    const progress = crossing.kind === 'decoy' ? pass : .5 + (pass - crossing.centre) / duration
    if (pass < 1 && progress >= 0 && progress < 1) return { kind: crossing.kind, progress }
  }

  get rank(): string | null {
    if (this.hits.length !== checks.length || this.hits.some(h => h !== 'Perfect' && h !== 'Good')) return null
    return ['C', 'B', 'A', 'S'][this.hits.filter(h => h === 'Perfect').length]
  }

  /** Ignore extra inputs between checks. Wrong keys and red hits release the ragdoll. */
  press(key: FlipKey): void {
    if (this.phase === 'ready' && key === 'Space') {
      this.phase = 'timing'
    } else if (this.phase === 'timing') {
      const hit = key === this.requiredKey ? grade(this.pointer, this.target) : 'Wrong key'
      this.from = this.progress
      this.hits.push(hit)
      this.phase = hit === 'Perfect' || hit === 'Good' ? 'moving' : 'tumbling'
      this.elapsed = 0
    }
  }

  /** Advance by wall-clock seconds. Convert leftover time back to wall time at phase boundaries. */
  advance(seconds: number): void {
    if (this.phase === 'ready' || this.phase === 'result') return
    // For a fixed jump height, flight time is proportional to 1 / sqrt(gravity).
    // Keep gravity off the slow-motion prompts so the timing control stays independent.
    const rate = this.settings.speed * (this.phase === 'timing' ? 1 : Math.sqrt(this.settings.gravity))
    this.elapsed += seconds * rate
    if (this.phase === 'timing') {
      this.pass = Math.min(2, this.elapsed / this.sweep)
      this.pointer = 1 - Math.abs(this.pass - 1)
      this.progress = this.check.start + (this.check.end - this.check.start) * this.pass / 2
      if (this.pass === 2) {
        const remainder = (this.elapsed - 2 * this.sweep) / rate
        this.hits.push('Too late')
        this.phase = 'tumbling'
        this.elapsed = 0
        this.advance(remainder)
      }
    } else if (this.phase === 'moving') {
      const next = checks[this.index + 1]
      const fraction = Math.min(1, this.elapsed / this.travel)
      this.progress = this.from + ((next?.start ?? 1) - this.from) * fraction
      if (fraction >= 1) {
        const remainder = (this.elapsed - this.travel) / rate
        this.elapsed = 0
        if (!next) this.phase = 'result'
        else {
          this.phase = 'timing'
          this.index++
          this.advance(remainder)
        }
      }
    } else if (this.elapsed >= 1.8) this.phase = 'result'
  }
}
