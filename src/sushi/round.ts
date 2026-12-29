/** Each picture is one recipe and one colour. Gold and bombs are belt-only specials. */
export const recipes = ['nigiri', 'maki', 'gunkan', 'prawn', 'tamago'] as const
export const colours = ['red', 'pink', 'blue', 'orange'] as const
export type Dish = `${typeof colours[number]}-${typeof recipes[number]}`
export type Food = Dish | 'gold' | 'bomb'
export const menu: Dish[] = recipes.flatMap(recipe => colours.map(colour => `${colour}-${recipe}` as Dish))
export const defaults = { speed: 1, count: 8, duration: 60, patience: 18, orders: 5 }
export type Settings = typeof defaults
export const points = { match: 10, wrong: -8, late: -3, gold: 30, bomb: -30 }
export const grabDelay = 2
export type Result = keyof typeof points
export type Side = 0 | 1
export type Action = 'left' | 'right' | 'grab'
export type InputResult = 'move' | 'empty' | Exclude<Result, 'late'>
export interface Order {
  food: Dish
  expires: number
  // Prioritise requests that haven't been offered recently.
  offered: number
}
export interface Plate {
  x: number // measured in plate widths
  food: Food | null
  refill: number
}
export interface Table {
  score: number
  served: number
  grabAfter: number
  orders: Order[]
  aim: Plate
  reaction?: { kind: Result; time: number; id: number; food: Food; x: number }
}

/** Pure two-player game. The view owns pausing and the wall clock. */
export class Round {
  time = 0
  readonly tables: [Table, Table]
  readonly plates: Plate[]
  private nextGold = 8
  private nextBomb = 4
  private serial = 0
  private turn: Side = 0
  private sinceFake = 0

  constructor(readonly settings: Settings = defaults, private random = Math.random) {
    const { count, orders, patience } = settings
    // One extra slot travels past the edges, so a new plate slides in continuously.
    this.plates = Array.from({ length: count + 1 }, (_, i) => ({ x: i - .5, food: null, refill: 0 }))
    const pool = [...menu]
    const common = this.take(pool)
    const makeTable = (side: Side): Table => {
      const items = [common, ...Array.from({ length: orders - 1 }, () => this.take(pool))]
      return {
        score: 0, served: 0, grabAfter: 0, aim: this.plates[Math.ceil(count * (side ? .72 : .28))],
        orders: Array.from({ length: orders }, (_, i) => ({
          food: this.take(items), expires: patience * (.7 + .3 * i / (orders - 1)), offered: -1,
        })),
      }
    }
    this.tables = [makeTable(0), makeTable(1)]
    this.turn = this.random() < .5 ? 0 : 1
    for (const p of this.plates.slice(1)) this.fill(p)
    this.fill(this.plates[0])
  }

  get remaining() { return Math.max(0, this.settings.duration - this.time) }
  get finished() { return this.remaining === 0 }
  get winner(): Side | null {
    const [a, b] = this.tables
    return a.score === b.score ? null : a.score > b.score ? 0 : 1
  }

  private take<T>(items: T[]): T {
    return items.splice(Math.floor(this.random() * items.length), 1)[0]
  }

  private fill(plate: Plate) {
    plate.food = null
    if (plate.x < 0 && this.time >= this.nextGold) {
      plate.food = 'gold'
      this.nextGold = this.time + 10 + 4 * this.random()
      return
    }
    const present = new Set(this.plates.map(p => p.food))
    const wanted = this.tables.flatMap(t => t.orders)
    const fakes = menu.filter(food => !present.has(food) && !wanted.some(o => o.food === food))
    const missing = (side: Side) => this.tables[side].orders.filter(o => !present.has(o.food))
      .sort((a, b) => a.offered - b.offered || a.expires - b.expires)[0]
    const next = missing(this.turn)
    const other = missing(this.turn === 0 ? 1 : 0)
    const request = other?.offered === -1 && next?.offered !== -1 ? other : next ?? other
    // On slow, crowded rounds, offer unseen orders before adding more lookalikes.
    const urgent = request?.offered === -1 && request.expires - this.time < 11
    // Keep scarce slots for unseen orders on short, slow belts.
    if (plate.x < 0 && !urgent && this.time >= this.nextBomb && !present.has('bomb')) {
      plate.food = 'bomb'
      this.nextBomb = this.time + 8 + 3 * this.random()
      return
    }
    if (!request || (!urgent && this.sinceFake >= 3 && fakes.length)) {
      plate.food = this.take(fakes.length ? fakes : menu.filter(food => !present.has(food)))
      this.sinceFake = 0
    } else {
      plate.food = request.food
      this.turn = this.turn === 0 ? 1 : 0
      this.sinceFake++
    }
    for (const order of wanted) if (order.food === plate.food) order.offered = this.time
  }

  private replace(table: Table, i: number) {
    const choices = menu.filter(d => !table.orders.some(o => o.food === d))
    const food = this.take(choices)
    table.orders[i] = {
      food, expires: this.time + this.settings.patience,
      offered: this.plates.some(p => p.food === food) ? this.time : -1,
    }
  }

  private react(t: Table, kind: Result, food: Food) {
    t.score += points[kind]
    t.reaction = { kind, food, x: t.aim.x, time: this.time, id: ++this.serial }
  }

  /** Report only what this action did, never a stale reaction or an expired ticket. */
  input(side: Side, action: Action): InputResult | undefined {
    if (this.finished) return
    const t = this.tables[side]
    if (action !== 'grab') {
      const options = this.plates.filter(p => this.visible(p)).sort((a, b) => a.x - b.x)
      const step = action === 'left' ? -1 : 1
      t.aim = options[(options.indexOf(t.aim) + step + options.length) % options.length]
      return 'move'
    }
    if (this.time < t.grabAfter) return
    const plate = t.aim
    const food = plate.food
    if (!food) return 'empty' // first grab owns this plate, including simultaneous key presses
    const index = t.orders.findIndex(o => o.food === food)
    const result = food === 'gold' || food === 'bomb' ? food : index < 0 ? 'wrong' : 'match'
    // A missed pinch can't cycle the belt or steal an opponent's order.
    if (result === 'wrong') t.grabAfter = this.time + grabDelay
    else {
      plate.food = null
      plate.refill = this.time + 1.25
    }
    this.react(t, result, food)
    if (result === 'match') {
      t.served++
      this.replace(t, index)
    }
    return result
  }

  private visible(p: Plate) {
    return p.x >= .2 && p.x <= this.settings.count - .2
  }

  advance(seconds: number) {
    const end = Math.min(this.settings.duration, this.time + seconds)
    // Bound travel per step even after a dropped frame.
    while (this.time < end) {
      const dt = Math.min(end - this.time, 1 / 30)
      this.time += dt
      for (const t of this.tables) {
        t.orders.forEach((o, i) => {
          if (o.expires <= this.time) {
            this.react(t, 'late', o.food)
            this.replace(t, i)
          }
        })
      }
      for (const p of this.plates) {
        p.x += dt * 1.65 * this.settings.speed
        if (p.x >= this.settings.count + .5) {
          p.x -= this.plates.length
          this.fill(p)
        } else if (!p.food && p.refill <= this.time) this.fill(p)
      }
      for (const t of this.tables) {
        if (!this.visible(t.aim)) t.aim = this.plates.reduce((best, p) =>
          this.visible(p) && (!this.visible(best) || p.x > best.x) ? p : best)
      }
    }
  }
}
