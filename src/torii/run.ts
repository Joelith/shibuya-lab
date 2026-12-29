export const defaults = { duration: 60, pace: 100, sway: 100, quake: 1.2 }
export type Rules = typeof defaults
export type Direction = -1 | 0 | 1
export const controls = [['KeyA', 'KeyD'], ['ArrowLeft', 'ArrowRight']]
export const capacity = 20
export const boundary = 385
export const opening = 265
export const tolerance = opening - 174
export const caseHalf = 60
export type Cause = 'Gate hit' | 'Toppled' | 'Earthquake'
type Event = { kind: Cause | 'Clear', time: number, lost: number }
export type Flying = { index: number, x: number, vx: number, vy: number, angle: number, born: number }
export type Gate = { x: number, at: number, interval: number }
const sign = (n: number) => n < 0 ? -1 : 1
export const clamp = (n: number, limit = 1) => Math.max(-limit, Math.min(limit, n))

// Use a common world plane in stage pixels for the collision and the landing guide.
export class Run {
  x = 0
  speed = 0
  lean = 0
  spin = 0
  tension = 0
  outOfSync = 0
  time = 0
  bags = capacity
  passed = 0
  missed = 0
  quakes = 0
  spills = 0
  flying: Flying[] = []
  event?: Event
  gates: Gate[] = []
  index = 0

  constructor(readonly rules: Rules = defaults, random = Math.random) {
    let x = 0, at = 0
    while (at < rules.duration) {
      const interval = (3.15 - 2.05 * at / rules.duration) * 100 / rules.pace
      at += interval
      if (at > rules.duration) break
      // Leave time to brake even at the fastest setting.
      const distance = Math.min(540, interval * 330)
      const choices = [-330,-220,-110,0,110,220,330].filter(p =>
        Math.abs(p-x) >= 210 && Math.abs(p-x) <= distance)
      x = choices[Math.floor(random() * choices.length)]
      this.gates.push({ x, at, interval })
    }
  }

  get next(): Gate | undefined { return this.gates[this.index] }
  get remaining() { return this.rules.duration - this.time }
  get done() { return this.remaining <= 0 || this.bags === 0 }
  get progress() { return this.time / this.rules.duration }
  get limit() { return 1 + (capacity - this.bags) * .012 }
  get balance() { return this.lean / this.limit }

  // The upper cases travel farther than the lower ones as the stack bends.
  offset(index: number) {
    return this.lean * 158 * (index / (capacity - 1)) ** 1.45
  }

  fits(gate: Gate) {
    const dx = this.x - gate.x
    return Math.abs(dx) <= tolerance &&
      Math.abs(dx + this.offset(this.bags - 1)) + caseHalf <= opening
  }

  private lose(kind: Cause, amount: number, direction: number) {
    const lost = Math.min(amount, this.bags)
    for (let i = 0; i < lost; i++) {
      const index = this.bags - 1 - i
      this.flying.push({
        index, x: this.x + this.offset(index), vx: direction * (210 + 94*i),
        vy: -170 - i*72, angle: this.balance * .4, born: this.time,
      })
    }
    this.bags -= lost
    this.event = { time: this.time, kind, lost }
    this.lean *= .28
    this.spin = -direction * .7
    this.speed *= .5
  }

  private step(dt: number, a: Direction, b: Direction) {
    this.time = Math.min(this.rules.duration, this.time + dt)
    const opposed = a * b < 0
    this.outOfSync = a === b ? 0 : this.outOfSync + dt
    this.tension = opposed ? this.tension + dt : 0
    if (this.tension >= this.rules.quake - 1e-9) {
      this.lose('Earthquake', 3, this.quakes % 2 ? -1 : 1)
      this.quakes++
      this.tension = 0
      if (!this.bags) return
    }
    // Shared acceleration. One carrier can adjust the line, two can sprint.
    const target = a === b ? a * 640 : (a+b) * 108
    const before = this.speed
    const reversing = target * before < 0
    const response = reversing ? 7.2 : target ? 4.7 : 8
    this.speed += (target - before) * (1 - Math.exp(-dt * response))
    this.x += this.speed * dt
    const crash = Math.abs(this.x) > boundary && Math.abs(this.speed) > 425
    if (Math.abs(this.x) > boundary) {
      this.x = clamp(this.x, boundary)
      this.speed = 0
    }
    // Damped inverted stack. Acceleration tilts it back, braking throws it
    // forward. Sustained high speed builds drag even if acceleration is small.
    const force = this.rules.sway / 100 * (1 + .135*this.progress)
    this.spin -= (this.speed - before) * (reversing ? .011 : .0086) * force
    const drag = (this.speed / 640) ** 3 * 1.37 * force
    // Give partners a moment to match each other. Uneven steps rock the
    // load back and forth, even when their pulls cancel all sideways motion.
    const strain = Math.max(0, Math.min(1, (this.outOfSync - .08) / (opposed ? .18 : .35)))
    const rock = Math.sin((this.outOfSync - .17) * 5.8)
    const pull = opposed ? a * (.45 + .355*rock) : (a+b) * (.42 + .44*rock)
    // Bracing against each other dampens the rebound so a correction can
    // save the stack before the earthquake timer expires.
    const damping = opposed ? 3.95 + 1.45*strain : 3.95
    this.spin -= ((this.lean + drag + strain*pull*force) * 33 + this.spin*damping) * dt
    this.lean += this.spin * dt
    if (crash || Math.abs(this.balance) >= 1) {
      this.lose('Toppled', 2, sign(crash ? this.x : this.lean))
      this.spills++
    }

    if (!this.bags) return
    const gate = this.next
    if (gate && this.time >= gate.at - 1e-9) {
      if (this.fits(gate)) {
        this.passed++
        this.event = { kind: 'Clear', time: this.time, lost: 0 }
      } else {
        const distance = Math.abs(this.x - gate.x)
        this.lose('Gate hit', distance > 240 ? 3 : distance > 140 ? 2 : 1, sign(this.x-gate.x))
        this.missed++
      }
      this.index++
    }
    while (this.flying.length && this.time - this.flying[0].born > 1.65) this.flying.shift()
  }

  advance(seconds: number, a: Direction, b: Direction) {
    while (seconds > 1e-9 && !this.done) {
      const dt = Math.min(1/120, seconds, this.remaining)
      this.step(dt, a, b)
      seconds -= dt
    }
    if (this.remaining < 1e-8) this.time = this.rules.duration
  }
}
