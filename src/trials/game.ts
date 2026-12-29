/** Each round is played by the whole group before the next one begins. */
export const disciplines = [
  {
    name: 'Shuriken',
    place: 'Iga dojo',
    jp: '手裏剣',
    tip: 'Throw just ahead of moving targets. The star takes a moment to arrive.',
  },
  {
    name: 'Kyūdō',
    place: 'Mount Fuji',
    jp: '弓道',
    tip: 'Hold down the mouse button, Space or a finger on the screen to draw. Aim the gold dot, then release to shoot.',
  },
  {
    name: 'Pellet gun',
    place: 'Festival stall',
    jp: '射的',
    tip: 'Pop the moving prizes off the shelf. Lead them a little as the pellet travels.',
  },
] as const
/** Wheel wedges are ordered clockwise starting at twelve o’clock. */
export const effects = [
  {
    name: 'Sake',
    icon: '🍶',
    colour: '#355bac',
    tip: 'Your aim sways and your vision doubles. The scoring rings grow to help.',
  },
  {
    name: 'Sugar rush',
    icon: '🍬',
    colour: '#c83d54',
    tip: 'Shaky hands and faster targets. You draw and shoot faster too.',
  },
  {
    name: 'Brain freeze',
    icon: '🍦',
    colour: '#137e95',
    tip: 'Aim and targets slow down. Watch for a sudden shiver.',
  },
  {
    name: 'Wasabi',
    icon: '🌶️',
    colour: '#357140',
    tip: 'Your eyes water every 1.6 seconds. Shoot through the tears or wait for your view to clear.',
  },
] as const
/** Aim, target and impact positions use the same 1440 × 810 coordinates. */
export interface Point {
  x: number
  y: number
}
interface Board extends Point {
  radius: number
}
interface Shot {
  hit: Point
  aim: Point
  flight: number
  board: Board
  distance: number
  points: number
  timeout: boolean
}
type Phase = 'wheel' | 'spin' | 'ready' | 'aim' | 'flight' | 'impact' | 'finished'
/** Match state. Round three (zero based) is a one-arrow decider for tied leaders only. */
export interface Game {
  names: string[]
  scores: number[][]
  order: number[]
  turn: number
  round: number
  shot: number
  phase: Phase
  elapsed: number
  clock: number
  time: number
  effect: number
  intensity: number
  distraction: number[]
  aim: Point
  pointer?: Point
  draw: number
  result?: Shot
  distances: number[]
  winners: number[]
  sounds: (
    | 'star'
    | 'draw'
    | 'ready'
    | 'bow'
    | 'pop'
    | 'prize'
    | 'water'
    | 'hit'
    | 'miss'
    | 'gold'
    | 'wail'
    | 'flutter'
    | 'tick'
    | 'ding'
  )[]
}
const range = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x))
const spinTime = 2.1
/** Start a tournament with one randomly chosen distraction slot per discipline, shared by all players. */
export function createGame(names: string[], intensity = 1, distractions = true): Game {
  return {
    names: names.map((name, i) => name.trim() || 'Player ' + (i + 1)),
    scores: names.map(() => [0, 0, 0]),
    order: names.map((_, i) => i),
    turn: 0,
    round: 0,
    shot: 0,
    phase: 'wheel',
    elapsed: 0,
    clock: 0,
    time: 0,
    effect: -1,
    intensity,
    distraction: disciplines.map(() => (distractions ? Math.floor(Math.random() * 3) : -1)),
    aim: { x: 720, y: 525 },
    draw: -1,
    distances: names.map(() => Infinity),
    winners: [],
    sounds: [],
  }
}
/** Score before the tie-break. */
export function total(g: Game, i: number): number {
  return g.scores[i].reduce((a, b) => a + b, 0)
}
/** Fetch the current discipline including the final arrow. */
export function event(g: Game): number {
  return g.round === 3 ? 1 : g.round
}
/** Start exactly one spin for the current turn. */
export function spin(g: Game): void {
  if (g.phase !== 'wheel') return
  g.effect = Math.floor(Math.random() * 4)
  g.phase = 'spin'
  g.elapsed = 0
}
/** Land the chosen wedge directly beneath the fixed pointer. */
export function rotation(g: Game): number {
  if (g.phase === 'wheel') return 0
  const end = 1800 - 45 - g.effect * 90
  return g.phase === 'spin' ? end * (1 - (1 - range(g.elapsed / spinTime, 0, 1)) ** 3) : end
}
/** Start the first shot only after the player acknowledges their wheel result. */
export function takeAim(g: Game): void {
  if (g.phase !== 'ready' && g.phase !== 'impact') return
  g.phase = 'aim'
  g.clock = 0
  g.elapsed = 0
  g.result = undefined
  g.draw = -1
  g.pointer = undefined
  g.aim = { x: 720, y: 545 }
}
/** All four handicaps apply in sudden death. */
export function effect(g: Game, id: number): number {
  return g.round === 3 || g.effect === id ? g.intensity : 0
}
/** Wasabi briefly clouds vision without moving the reticle or changing the shot. */
export function tears(g: Game): number {
  const phase = (g.clock + 0.09 * g.shot) % 1.6
  // Fast onset, a short crest and a clear gap before the next wave.
  const level = range(Math.min(phase - 0.25, 1.39 - phase) / 0.43, 0, 1)
  return effect(g, 3) * level * level * (3 - 2 * level)
}
/** Schedule a single fly-by, always at the same point in each player's turn. */
export function bird(g: Game): number {
  return g.distraction[g.round] === g.shot ? (g.clock - 0.62) / 1.5 : -1
}
/** The target's position at a given time, used both to draw and to judge the impact. */
export function target(g: Game, time = g.clock): Board {
  const speed = (1 + 0.6 * effect(g, 1)) / (1 + 0.45 * effect(g, 2))
  const t = time * speed
  const scale = 1 + effect(g, 0) * 0.12
  if (g.round === 3) return { x: 720, y: 402, radius: 54 * scale }
  if (g.round === 1)
    return { x: [540, 950, 695][g.shot], y: [432, 408, 390][g.shot], radius: [115, 86, 64][g.shot] * scale }
  if (g.round === 0) {
    const x = [560, 720 + 305 * Math.sin(t * 1.47 + 1), 720 + 375 * Math.sin(t * 1.83 - 1.2)][g.shot]
    const y = [374, 367, 375 + Math.sin(3.66 * t) * 63][g.shot]
    return { x, y, radius: [125, 110, 100][g.shot] * scale }
  }
  const x = 720 + 390 * Math.sin(t * (1.14 + g.shot * 0.47) + g.shot * 2 + 0.65)
  return { x, y: [445, 334, 470][g.shot], radius: [96, 87, 79][g.shot] * scale }
}
/** Draw strength and wind are fixed at the instant of release. */
export function power(g: Game): number {
  return range((g.draw * (1 + effect(g, 1) * 0.5)) / 1.05, 0, 1)
}
/** Equal wind for each player on each archery shot. */
export function wind(g: Game): number {
  return g.round === 3 ? -46 : [0, 31, -52][g.shot]
}
/** The visible reticle includes all motion penalties. */
export function sight(g: Game): Point {
  const t = g.clock
  const sake = effect(g, 0),
    sugar = effect(g, 1),
    ice = effect(g, 2)
  const shiver = ice * Math.max(0, Math.sin(t * 3.2 - 1.3)) ** 5
  const strain = event(g) === 1 ? range((g.draw - 1.45) * 16, 0, 36) : 0
  const twitch = 10 * sugar + 32 * shiver + strain
  const x = g.aim.x + sake * (43 * Math.sin(2.7 * t) + 19 * Math.sin(t * 5.2)) + twitch * Math.sin(t * 41)
  const y = g.aim.y + sake * 31 * Math.cos(t * 3.3) + twitch * Math.cos(t * 52)
  return { x: range(x, 8, 1432), y: range(y, 8, 802) }
}
/** Estimate the point of impact with the current draw. */
export function landing(g: Game, aim = sight(g)): Point {
  if (event(g) !== 1) return aim
  const force = power(g)
  const depth = g.round === 3 ? 1.45 : 0.65 + g.shot * 0.27
  return { x: aim.x + wind(g) * (1.65 - force * 0.65), y: aim.y + depth * (29 + 330 * (1 - force) ** 2) }
}
/** Award a single ring, including its outer line. */
export function points(ratio: number): number {
  return ratio <= 0.2 ? 100 : ratio <= 0.4 ? 75 : ratio <= 0.6 ? 50 : ratio <= 0.8 ? 25 : ratio <= 1 ? 10 : 0
}
function fire(g: Game, timeout = false): void {
  const weapon = event(g)
  const flight = timeout ? 0 : [0.19, 0.42 + 0.28 * (1 - power(g)), 0.105][weapon] / (1 + effect(g, 1) * 0.35)
  const aim = sight(g)
  const hit = landing(g, aim)
  const board = target(g, g.clock + flight)
  const distance = timeout ? Infinity : Math.hypot(board.x - hit.x, board.y - hit.y)
  g.result = { aim, hit, flight, board, distance, points: points(distance / board.radius), timeout }
  g.phase = 'flight'
  g.elapsed = 0
  if (!timeout) g.sounds.push((['star', 'bow', 'pop'] as const)[weapon])
}
/** Click or press Space. Repeated presses during a flight cannot use another shot. */
export function trigger(g: Game, pressed: boolean): void {
  if (g.phase !== 'aim') return
  if (event(g) !== 1) {
    if (pressed) fire(g)
  } else if (pressed && g.draw < 0) {
    g.draw = 0
    g.sounds.push('draw')
  } else if (!pressed && g.draw >= 0) fire(g)
}
/** Let the projectile land before the celebration or the spectators take over. */
export const reactionDelay = 0.28
export const reactionEntrance = 0.255
export const reactionFade = 0.14
export const reactionTime = reactionDelay + reactionEntrance + 2 + reactionFade
export function reaction(g: Game): 'sensei' | 'archer' | 'vendor' | 'crowd' | undefined {
  if (g.phase !== 'impact' || !g.result || g.result.timeout) return
  if (g.result.points === 0) return 'crowd'
  if (g.result.points === 100) return (['sensei', 'archer', 'vendor'] as const)[event(g)]
}
function impact(g: Game, shot: Shot): void {
  const id = g.order[g.turn]
  if (g.round === 3) g.distances[id] = shot.distance
  else g.scores[id][g.round] += shot.points
  if (shot.points) {
    g.sounds.push(event(g) === 2 ? 'prize' : 'hit')
    if (shot.points === 100) g.sounds.push('gold')
  } else g.sounds.push(shot.timeout ? 'miss' : 'wail')
  g.phase = 'impact'
  g.elapsed = 0
}
function advanceTurn(g: Game): void {
  if (++g.shot < (g.round === 3 ? 1 : 3)) {
    takeAim(g)
    return
  }
  g.shot = 0
  g.result = undefined
  if (++g.turn === g.order.length) {
    g.turn = 0
    if (g.round === 3) {
      const best = Math.min(...g.order.map((i) => g.distances[i]))
      g.winners = g.order.filter((i) => g.distances[i] === best)
    } else if (++g.round === 3) {
      const best = Math.max(...g.order.map((i) => total(g, i)))
      g.order = g.order.filter((i) => total(g, i) === best)
      if (g.order.length === 1) g.winners = [...g.order]
    } else {
      g.order.push(...g.order.splice(0, 1))
    }
  }
  g.elapsed = 0
  g.effect = -1
  g.phase = g.winners.length ? 'finished' : g.round === 3 ? 'ready' : 'wheel'
}
function move(g: Game, dt: number, held: Set<string>): void {
  const key = (a: string, b: string) => Number(held.has(a) || held.has(b))
  const x = key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft')
  const y = key('KeyS', 'ArrowDown') - key('KeyW', 'ArrowUp')
  if (x || y) g.pointer = undefined
  const precision = held.has('ShiftLeft') || held.has('ShiftRight')
  const speed = (1 + 0.35 * effect(g, 1)) / (1 + 0.65 * effect(g, 2))
  const frozen = effect(g, 2) > 0 && Math.sin(g.clock * 3.2 - 1.3) > 0.975
  if (g.pointer && !frozen) {
    const fraction = 1 - Math.exp(-dt * (effect(g, 2) ? 9 : 60) * speed)
    g.aim.x += (g.pointer.x - g.aim.x) * fraction
    g.aim.y += (g.pointer.y - g.aim.y) * fraction
  } else if (!frozen) {
    const step = ((precision ? 165 : 555) * dt * speed) / Math.max(1, Math.hypot(x, y))
    g.aim.x = range(g.aim.x + x * step, 20, 1420)
    g.aim.y = range(g.aim.y + y * step, 95, 680)
  }
  if (g.draw >= 0) {
    const drawing = power(g) < 1
    g.draw += dt
    if (drawing && power(g) === 1) g.sounds.push('ready')
  }
}
/** Advance only the active phase. Handoffs wait indefinitely for the next player. */
export function step(g: Game, dt: number, held: Set<string>): void {
  const before = rotation(g)
  g.elapsed += dt
  if (g.phase === 'spin') {
    if (Math.floor(rotation(g) / 45) !== Math.floor(before / 45)) g.sounds.push('tick')
    if (g.elapsed >= spinTime) {
      g.phase = 'ready'
      g.sounds.push('ding')
    }
  } else if (g.phase === 'aim') {
    const b = bird(g)
    const wet = tears(g)
    g.clock += dt
    if (wet < 0.22 && tears(g) >= 0.22) g.sounds.push('water')
    if (b < 0 && bird(g) >= 0) g.sounds.push('flutter')
    move(g, dt, held)
    if (g.clock >= 10) fire(g, true)
  } else if (g.phase === 'flight' && g.result) {
    if (g.elapsed >= g.result.flight) impact(g, g.result)
  } else if (g.phase === 'impact' && g.elapsed >= (reaction(g) ? reactionTime : 0.92)) advanceTurn(g)
}
