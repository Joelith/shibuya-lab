/** Local match formats. */
export type Mode = 'Versus' | 'Co-op' | 'Accuracy'
/** Number of attempts per player in the untimed accuracy challenge. */
export const accuracyShots = 30
/** Round parameters, with time in seconds and positions in stage pixels. */
export const defaults = {
  duration: 90,
  count: 6,
  movement: 1,
  window: 1,
  speed: 620,
  acceleration: 100,
  flight: 150,
  interval: 250,
  aggression: 1,
  bosses: 1,
  combos: 5,
  distractions: true,
}
type Rules = typeof defaults
/** Keyboard bindings, in left, right, up, down, shoot order. */
export const keys = [
  ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space'],
  ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter'],
]
interface Point {
  x: number
  y: number
}
interface Target extends Point {
  radius: number
  points: number
}
interface Player extends Point {
  vx: number
  vy: number
  score: number
  hits: number
  shots: number
  streak: number
  best: number
  ready: number
  problem?: 'Wobble' | 'Heavy' | 'Splat' | 'Clinger' | 'Reversed'
  clear: number
  shakes: number
  safe: number
}
type Kind = 'regular' | 'baby' | 'ninja' | 'grumpy' | 'gold' | 'sleepy' | 'greedy' | 'trickster'
/** A visitor occupies one platform slot until fed or timed out. */
export interface Visitor extends Point {
  slot: number
  kind: Kind
  born: number
  life: number
  size: number
  side: number
  meal: number
  fed: number
  angry: number
  targets: Target[]
}
interface Shot extends Point {
  from: Point
  player: number
  start: number
  hit: boolean
}
interface Popup extends Point {
  at: number
  label: string
  player: number
}
interface Dave extends Point {
  start: number
  end: number
  counts: number[]
  goal: number
  happy: boolean
}
/** Simulation state shared with the renderer. */
export interface Match {
  rules: Rules
  mode: Mode
  t: number
  players: Player[]
  troop: Visitor[]
  shots: Shot[]
  popups: Popup[]
  rage: number
  end: boolean
  nextAttack: number
  bossIndex: number
  boss?: Dave
  grace: (Target & { until: number; player: number })[]
  sounds: { cue: 'shoot' | 'hit' | 'reward' | 'alarm' | 'miss'; side: number }[]
}
const clamp = (n: number, min: number, max: number): number => Math.max(min, Math.min(n, max))
const pick = <T>(a: T[]): T => a[Math.floor(Math.random() * a.length)]
const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y)
const slots = [1, 2, 5, 6, 0, 7, 3, 4]
/** Platform coordinates also used by the painter. */
export function perch(slot: number): Point {
  return { x: 225 + 330 * (slot % 4), y: slot < 4 ? 267 : 526 }
}
/** Create an independent game. Accuracy mode always has thirty shots per player. */
export function start(mode: Mode, rules: Rules = defaults): Match {
  const game: Match = {
    mode,
    rules: { ...rules },
    t: 0,
    rage: 0,
    end: false,
    nextAttack: 7,
    players: [1, 2].map((i) => ({
      ...perch(i),
      vx: 0,
      vy: 0,
      score: 0,
      shots: 0,
      hits: 0,
      streak: 0,
      best: 0,
      ready: 0,
      clear: 0,
      safe: 0,
      shakes: 0,
    })),
    troop: [],
    shots: [],
    popups: [],
    grace: [],
    bossIndex: 0,
    sounds: [],
  }
  fill(game)
  game.players.forEach((p, i) => {
    const target = game.troop.find((m) => m.slot === i + 1)?.targets[0]
    if (target) {
      p.x = target.x
      p.y = target.y
    }
  })
  return game
}
/** Last stretch of a timed duel. */
export function frenzy(g: Match): boolean {
  return g.mode === 'Versus' && g.t >= (g.rules.duration * 8) / 9
}
/** Progress increases indefinitely by wave in survival, with a difficulty ceiling. */
export function progress(g: Match): number {
  return g.mode === 'Accuracy' ? 0.35 : Math.min(1, g.t / (g.mode === 'Co-op' ? 90 : g.rules.duration))
}
function fill(g: Match): void {
  const n = Math.min(8, g.rules.count + (frenzy(g) ? 2 : 0))
  while (g.troop.length < n) {
    const free = slots.filter((i) => !g.troop.some((m) => m.slot === i))
    const slot = g.t ? pick(free) : free[0]
    const pool: Kind[] = ['regular', 'regular', 'greedy', 'sleepy', 'grumpy', 'trickster']
    if (progress(g) > 0.2) pool.push('baby', 'ninja')
    const kind = !g.t
      ? slot === 5
        ? 'sleepy'
        : slot === 6
          ? 'greedy'
          : 'regular'
      : Math.random() < 0.06
        ? 'gold'
        : pick(pool)
    const m: Visitor = {
      ...perch(slot),
      slot,
      kind,
      born: g.t || -Math.min(0.45 + slot * 0.28, g.rules.window * 1.5),
      life: (kind === 'gold' ? 2.8 : 5.7 + Math.random() * 1.5) * g.rules.window * (1 - 0.28 * progress(g)),
      side: !g.t ? (slot % 2 ? -1 : 1) : Math.random() < 0.5 ? 1 : -1,
      size: 1,
      meal: 0,
      fed: -10,
      angry: -10,
      targets: [],
    }
    g.troop.push(m)
    pose(g, m)
  }
}
function pose(g: Match, m: Visitor): void {
  const age = g.t - m.born
  const { kind, slot } = m
  const moving = kind === 'ninja' || kind === 'baby'
  const phase = (g.t * (1 + progress(g) * 0.65) * g.rules.movement + slot) * (moving ? 2.5 : 1)
  m.size = kind === 'baby' ? 0.72 : kind === 'ninja' ? 0.86 : kind === 'greedy' ? 1 + m.meal * 0.05 : 1
  const base = perch(slot)
  m.x = base.x + Math.sin(phase) * (moving ? 65 : 19)
  m.y = base.y + 110 * (1 - m.size) + Math.cos(phase * 2) * (moving ? 24 : 4)
  m.targets = []
  if (age < 0.3 || age > m.life || g.t - m.fed < 0.4 || g.t - m.angry < 0.3) return
  const beat = (age - 0.3) / g.rules.window
  const mouth =
    kind === 'greedy' || kind === 'gold' || moving || (kind === 'sleepy' ? beat % 2.4 > 1.2 : beat % 3.1 > 1.85)
  const points = kind === 'gold' ? 100 : kind === 'baby' ? 50 : moving ? 35 : 25
  if (mouth) m.targets.push({ x: m.x, y: m.y, radius: 36 * m.size, points })
  else if (kind !== 'sleepy' && (kind !== 'trickster' || beat % 0.98 < 0.67)) {
    const both = slot % 3 === 0
    for (const side of both ? [-1, 1] : [m.side])
      m.targets.push({
        x: m.x + side * 102 * m.size,
        y: m.y + 27 * m.size,
        radius: 34 * m.size,
        points: both ? 20 : 10,
      })
  }
}
/** Combo applies to the shot that reaches the threshold. */
export function multiplier(g: Match, streak: number): number {
  return Math.min(g.rules.combos, streak >= 15 ? 5 : streak >= 10 ? 3 : streak >= 6 ? 2 : streak >= 3 ? 1.5 : 1)
}
function popup(g: Match, p: Point, label: string, player = -1, delay = 0): void {
  g.popups.push({ x: p.x, y: p.y, at: g.t + delay, label, player })
}
function disturb(g: Match, i: number, force = false): void {
  const p = g.players[i]
  if (!g.rules.distractions || !g.rules.aggression || g.mode === 'Accuracy' || (!force && g.t < p.safe)) return
  p.problem = pick(['Wobble', 'Heavy', 'Splat', 'Clinger', 'Reversed'] as const)
  p.clear = g.t + 2.7
  p.safe = p.clear + 4
  p.shakes = 3
  g.sounds.push({ cue: 'alarm', side: i })
}
function score(g: Match, i: number, point: Point, base: number): void {
  const p = g.players[i]
  p.streak++
  p.hits++
  p.best = Math.max(p.best, p.streak)
  const value = Math.round(base * multiplier(g, p.streak) * (frenzy(g) ? 2 : 1))
  p.score += value
  popup(g, point, '+' + value, i, g.rules.flight / 1000)
  g.rage = Math.max(0, g.rage - 3)
  g.sounds.push({ cue: 'hit', side: i })
}
/** A shot is judged at trigger time so the fruit always lands on the indicated point. */
function fire(g: Match, i: number): void {
  const p = g.players[i]
  if (p.problem === 'Clinger') {
    if (--p.shakes <= 0) p.problem = undefined
    return
  }
  const boss = g.boss
  if (boss && (boss.happy || g.t - boss.start <= 0.6)) return
  if (g.mode === 'Accuracy' && p.shots >= accuracyShots) return
  // Taps and held triggers share a deadline. Allow for rounding at frame boundaries.
  if (p.ready - g.t > 1e-9) return
  p.ready = g.t + g.rules.interval / 1000
  p.shots++
  const shot = { from: muzzle(i, p), x: p.x, y: p.y, player: i, start: g.t, hit: false }
  g.shots.push(shot)

  if (boss && distance(shot, boss) <= 78) {
    shot.hit = true
    score(g, i, boss, 10)
    boss.counts[i]++
    if (boss.counts[0] + boss.counts[1] >= boss.goal) {
      boss.happy = true
      boss.end = Math.min(boss.end, g.t + 1.4)
      const best = Math.max(...boss.counts)
      g.players.forEach((player, index) => {
        if (boss.counts[index] === best) {
          player.score += 100
          popup(g, { x: index ? 1040 : 400, y: 380 }, 'DAVE +100', index)
        }
      })
      g.sounds.push({ cue: 'reward', side: i })
    }
  } else if (!boss) {
    const nearest = g.troop
      .flatMap((m) => m.targets.map((target) => ({ m, target, d: distance(shot, target) })))
      .filter((a) => a.d <= a.target.radius)
      .sort((a, b) => a.d - b.d)[0]
    if (nearest) {
      const { m, target } = nearest
      score(g, i, target, target.points)
      shot.hit = true
      m.fed = g.t
      m.meal++
      for (const t of m.targets) g.grace.push({ ...t, until: g.t + 0.2, player: i })
      m.targets = []
      if (m.kind !== 'greedy' || m.meal >= 4) m.life = g.t - m.born
      else m.life = Math.max(m.life, g.t - m.born + 1.2)
    }
  }
  const saved = !boss && g.grace.some((t) => t.player !== i && distance(shot, t) <= t.radius)
  if (!shot.hit && !saved) {
    p.streak = 0
    const body = g.troop.find((m) => distance(m, p) < 85 * m.size && g.t - m.fed > 0.5)
    if (body && !boss) {
      body.angry = g.t
      body.targets = []
      if (body.kind === 'grumpy' || Math.random() < 0.18 * g.rules.aggression) disturb(g, i)
    }
    g.sounds.push({ cue: 'miss', side: i })
  } else g.sounds.push({ cue: 'shoot', side: i })
}
/** Process a distinct key press, including taps shorter than one frame. */
export function press(g: Match, code: string): void {
  if (g.end) return
  const i = keys.findIndex((row) => row[4] === code)
  if (i >= 0) fire(g, i)
}

/** Muzzle position follows the same limited swivel as the illustrated cannon. */
export function muzzle(i: number, p: Point): Point & { angle: number } {
  const base = i ? 1360 : 80
  const angle = clamp(Math.atan2(p.x - base, 818 - p.y) * 0.55, -0.63, 0.63)
  return { angle, x: base + Math.sin(angle) * 183, y: 818 - Math.cos(angle) * 183 }
}

function move(g: Match, dt: number, down: Set<string>, p: Player, i: number): void {
  if (p.clear <= g.t) p.problem = undefined
  const [left, right, up, bottom] = keys[i]
  const dx = Number(down.has(right)) - Number(down.has(left))
  const dy = Number(down.has(bottom)) - Number(down.has(up))
  const speed =
    (g.rules.speed * (p.problem === 'Reversed' ? -1 : p.problem === 'Heavy' ? 0.48 : 1)) /
    Math.max(1, Math.hypot(dx, dy))
  const step = (g.rules.speed * dt * 1000) / g.rules.acceleration
  p.vx += clamp(dx * speed - p.vx, -step, step)
  p.vy += clamp(dy * speed - p.vy, -step, step)
  const wobble = p.problem === 'Wobble' ? 290 : 0
  p.x = clamp(p.x + (p.vx + wobble * Math.sin(g.t * 10)) * dt, 28, 1412)
  p.y = clamp(p.y + (p.vy + wobble * Math.cos(g.t * 10)) * dt, 105, 670)
}
function eventTime(g: Match): number {
  if (g.mode === 'Accuracy' || !g.rules.bosses) return Infinity
  if (g.mode === 'Co-op') return (55 * (1 + g.bossIndex)) / g.rules.bosses
  if (g.bossIndex >= g.rules.bosses) return Infinity
  return (g.rules.duration * (g.bossIndex + 55 / 90)) / g.rules.bosses
}
/** Countdown used by the warning banner. */
export function warning(g: Match): boolean {
  return !g.boss && eventTime(g) - g.t < 2
}
function visitors(g: Match, dt: number): void {
  if (g.t >= eventTime(g) && !g.boss) {
    const length = Math.min(15, (g.mode === 'Co-op' ? 90 : g.rules.duration) / g.rules.bosses / 6)
    g.boss = {
      x: -50,
      y: 405,
      start: g.t,
      end: g.t + length,
      goal: Math.max(2, Math.floor(length * 1.6)),
      counts: [0, 0],
      happy: false,
    }
    g.bossIndex++
    g.sounds.push({ cue: 'alarm', side: 0 }, { cue: 'alarm', side: 1 })
  }
  const boss = g.boss
  if (boss) {
    for (const m of g.troop) {
      m.born += dt
      m.fed += dt
      m.angry += dt
    }
    const age = g.t - boss.start
    boss.x = clamp(age / 0.6, 0, 1) * (720 + Math.sin(age * 0.72) * 350)
    boss.y = 397 + Math.sin(age * 2.9) * 20
    if (g.t >= boss.end) {
      if (!boss.happy) {
        disturb(g, 0, true)
        disturb(g, 1, true)
        if (g.mode === 'Co-op') g.rage += 25
        popup(g, { x: 720, y: 362 }, 'DAVE IS FURIOUS!')
      }
      g.boss = undefined
    }
    return
  }
  g.troop = g.troop.filter((m) => {
    pose(g, m)
    if (g.t - m.born < m.life + 0.62) return true
    if (g.mode === 'Co-op' && !m.meal) g.rage += 8 + Math.floor(g.t / 30)
    return false
  })
  fill(g)
  if (g.mode === 'Accuracy') return
  if (g.t >= g.nextAttack && progress(g) > 0.4 && g.rules.aggression) {
    disturb(g, Math.random() < 0.5 ? 0 : 1)
    g.nextAttack = g.t + (6 + Math.random() * 4) / g.rules.aggression
  }
}
/** Step active play, with paused time excluded by the caller. */
export function advance(g: Match, dt: number, down: Set<string>): void {
  if (g.end) return
  g.t += dt
  g.popups = g.popups.filter((f) => g.t - f.at < 0.85)
  g.shots = g.shots.filter((s) => g.t - s.start < g.rules.flight / 1000 + 0.22)
  g.grace = g.grace.filter((t) => t.until > g.t)
  visitors(g, dt)
  g.players.forEach((p, i) => move(g, dt, down, p, i))
  // Break ties without always giving the blue cannon first claim on a target.
  const firing = g.players.map((p, i) => down.has(keys[i][4]) && p.problem !== 'Clinger')
  const first = firing[0] && firing[1] && Math.random() < 0.5 ? 1 : 0
  if (firing[first]) fire(g, first)
  if (firing[1 - first]) fire(g, 1 - first)
  if (g.mode === 'Versus') g.end = g.t >= g.rules.duration
  if (g.mode === 'Co-op') g.end = g.rage >= 100
  if (g.mode === 'Accuracy') g.end = g.players.every((p) => p.shots >= accuracyShots) && !g.shots.length
}
