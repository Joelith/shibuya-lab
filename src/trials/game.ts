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
    tip: 'Seeing double? Only one centre scores. Aim between them for a safer hit or pick a side for the bullseye.',
  },
  {
    name: 'Sugar rush',
    icon: '🍬',
    colour: '#c83d54',
    tip: 'Your sight jitters and moving targets race past. Lead your shot and time the wobble.',
  },
  {
    name: 'Brain freeze',
    icon: '🍦',
    colour: '#137e95',
    tip: 'Targets keep moving at full speed. Your aim lags, locks up and shivers. Watch the blue ring fill before each freeze.',
  },
  {
    name: 'Wasabi',
    icon: '🌶️',
    colour: '#357140',
    tip: 'Tears pull your aim and briefly turn the whole screen dark blue. Time your shot between waves.',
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
  hitDecoy: boolean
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
  realSide: 0 | 1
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
    realSide: 0,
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
  // Pick once per shot. Neither the animation nor the release can reroll it.
  g.realSide = effect(g, 0) && Math.random() < 0.5 ? 1 : 0
  g.draw = -1
  g.pointer = undefined
  g.aim = { x: 720, y: 545 }
}
/** All four handicaps apply in sudden death. */
export function effect(g: Game, id: number): number {
  return g.round === 3 || g.effect === id ? g.intensity : 0
}
/** The warning ring, input lock and shiver follow one cycle, shared by all players. */
export function chill(g: Game) {
  const ice = effect(g, 2)
  const phase = (g.clock + g.shot * 0.13) % 1.65
  const onset = 0.74
  const thaw = onset + 0.44 * ice
  const locked = ice > 0 && phase >= onset && phase < thaw
  const warning = ice && phase < onset ? range(1 - (onset - phase) / 0.32, 0, 1) : 0
  const shiver = ice * range(Math.min((phase - onset + 0.12) / 0.12, (thaw + 0.22 - phase) / 0.22), 0, 1)
  return { locked, warning, shiver }
}
function tearWave(g: Game): number {
  const phase = (g.clock + 0.06 * g.shot) % 1.6
  const level = range(Math.min(phase - 0.08, 1.44 - phase) / 0.4, 0, 1)
  return level * level * (3 - 2 * level)
}
export function tears(g: Game): number {
  return effect(g, 3) * tearWave(g)
}
/** Even at low intensity the crest is fully opaque. Keep the water cue before it. */
export function wasabiBlindness(g: Game): number {
  if (g.phase !== 'aim' || !effect(g, 3)) return 0
  return Math.max(0, 2 * tearWave(g) - 1)
}
/** Schedule a single fly-by, always at the same point in each player's turn. */
export function bird(g: Game): number {
  return g.distraction[g.round] === g.shot ? (g.clock - 0.62) / 1.5 : -1
}
function baseTarget(g: Game, time: number): Board {
  const speed = 1 + 0.8 * effect(g, 1)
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
/** Draw in left-to-right order regardless of which twin scores. */
export function targets(g: Game, time = g.clock): [Board] | [Board, Board] {
  const base = baseTarget(g, time)
  const sake = effect(g, 0)
  if (!sake) return [base]
  const { radius } = base
  const t = time * (1.3 + 0.7 * sake) + g.shot * 2
  const gun = event(g) === 2
  // The centres drift 0.50–0.74 radii apart. Both gold rings stay visible,
  // and the false centre falls in the real board's 25- or 50-point ring.
  const centre = gun ? 720 + (base.x - 720) * 0.8 : base.x + 37 * sake * Math.sin(t)
  const spread = radius * (0.31 + 0.06 * Math.cos(1.4 * t))
  const y = base.y + (gun ? 0 : 20 * sake * Math.sin(1.3 * t))
  return [
    { x: centre - spread, y, radius },
    { x: centre + spread, y, radius },
  ]
}
/** Use the same trajectories for the drawn targets and the scoring board. */
export function target(g: Game, time = g.clock): Board {
  const boards = targets(g, time)
  return boards[g.realSide] ?? boards[0]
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
    wet = tears(g)
  const { shiver } = chill(g)
  const strain = event(g) === 1 ? range((g.draw - 1.45) * 16, 0, 36) : 0
  const twitch = 16 * sugar + 45 * shiver + strain
  const pull = t * Math.PI / 1.6 + g.shot * Math.PI
  const x = g.aim.x + sake * (43 * Math.sin(2.7 * t) + 19 * Math.sin(t * 5.2)) +
    twitch * Math.sin(t * (41 + 6 * sugar)) + wet * 59 * Math.sin(pull)
  const y = g.aim.y + sake * 31 * Math.cos(t * 3.3) + twitch * Math.cos(t * (52 + 7 * sugar)) +
    wet * (39 + 14 * Math.sin(t * 9))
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
  const boards = targets(g, g.clock + flight)
  const board = boards[g.realSide] ?? boards[0]
  const decoy = boards[1 - g.realSide]
  const distance = timeout ? Infinity : Math.hypot(board.x - hit.x, board.y - hit.y)
  const hitDecoy = !timeout && distance > board.radius && boards.length === 2 &&
    Math.hypot(decoy.x - hit.x, decoy.y - hit.y) <= decoy.radius
  g.result = { aim, hit, flight, board, distance, points: points(distance / board.radius), hitDecoy, timeout }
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
  const ice = effect(g, 2)
  const speed = (1 + 0.35 * effect(g, 1)) / (1 + 0.85 * ice)
  const { locked } = chill(g)
  if (g.pointer && !locked) {
    const fraction = 1 - Math.exp(-dt * (ice ? 7 : 60) * speed)
    g.aim.x += (g.pointer.x - g.aim.x) * fraction
    g.aim.y += (g.pointer.y - g.aim.y) * fraction
  } else if (!locked) {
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
