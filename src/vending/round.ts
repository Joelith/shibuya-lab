import { randomSequence } from '../layout'
import type { Pair, Side } from '../party/tour'

export const items = {
  soda: { name: 'Soda', points: 10, color: '#ff4551' },
  ramune: { name: 'Ramune', points: 20, color: '#47eaff' },
  gold: { name: 'Gold', points: 50, color: '#ffce26' },
  poo: { name: 'Bird poo', points: -25, color: '#c489ff' },
}
export type Kind = keyof typeof items
export const defaults = { duration: 45, birds: 18, speed: 100 }
export type Settings = typeof defaults
export type Drop = { kind: Kind; x: number; start: number; land: number; spin: number }
export type Hit = Drop & { side: Side }
export const sides = [0, 1] as const
export const keys = [['KeyA','KeyD'], ['ArrowLeft','ArrowRight']]
export const width = 1280, palmY = 595, reach = 72
export const pace = (progress: number) => 1 + progress + 6 * progress ** 6

// Schedule in landing order so the last rush keeps coming right up to the buzzer.
function shower({ duration, birds, speed }: Settings, seed: number) {
  const random = randomSequence(seed)
  const drops: Drop[] = []
  let land = 1.95 * 100 / speed
  while (land < duration) {
    const p = land / duration
    const rate = pace(p) * speed / 100
    const count = 1 + Number(random() < .18 + .72*p) + Number(random() < p**4)
    const columns = [0,1,2,3,4,5,6,7]
    for (let i=0; i<count; i++) {
      const col = columns.splice(Math.floor(random()*columns.length),1)[0]
      const x = 80 + (col + .12 + random()*.76)*140
      const roll = random()
      const kind = drops.length > 1 && random()*100 < birds ? 'poo' :
        roll < .1 ? 'gold' : roll < .39 ? 'ramune' : 'soda'
      const flight = (kind === 'poo' ? 1.28 : 1.9) / rate
      drops.push({kind, x, start:land-flight, land, spin:random()*2-1})
    }
    land += (.59 + random()*.2) / rate
  }
  return drops
}

export class Round {
  time = 0
  hands: Pair<number> = [320,960]
  scores: Pair<number> = [0,0]
  caught = sides.map(() => ({soda:0, ramune:0, gold:0, poo:0}))
  drops: Drop[]
  hits: Hit[] = []
  misses: Drop[] = []
  private tie: Side
  private next = 0

  constructor(readonly settings = defaults, seed = Math.floor(Math.random()*2**31)) {
    this.drops = shower(settings, seed)
    this.tie = seed % 2 as Side
  }

  get done() { return this.time >= this.settings.duration }
  get progress() { return this.time / this.settings.duration }
  get winner() {
    const [a,b] = this.scores
    return a === b ? null : a > b ? 0 : 1
  }

  // Sample both palms at each crossing, even when several drops land in one frame.
  advance(dt: number, held: ReadonlySet<string>) {
    const end = Math.min(this.settings.duration, this.time + dt)
    const move = (to: number) => {
      for (const side of sides) {
        const [left,right] = keys[side]
        const direction = Number(held.has(right)) - Number(held.has(left))
        this.hands[side] = Math.max(reach, Math.min(width-reach, this.hands[side] + direction*1030*(to-this.time)))
      }
      this.time = to
    }
    const hits: Hit[] = []
    while (this.next < this.drops.length && this.drops[this.next].land <= end) {
      const drop = this.drops[this.next++]
      move(drop.land)
      const [a,b] = this.hands.map(x => Math.abs(x-drop.x))
      if (Math.min(a,b) > reach) {
        this.misses.push(drop)
        continue
      }
      const side = a === b ? this.tie : a < b ? 0 : 1
      if (a === b) this.tie = side === 0 ? 1 : 0
      this.scores[side] += items[drop.kind].points
      this.caught[side][drop.kind]++
      hits.push({...drop, side})
    }
    move(end)
    this.hits = this.hits.concat(hits).filter(hit => end-hit.land < .55)
    this.misses = this.misses.filter(drop => end-drop.land < .18)
    return hits
  }

  get airborne() {
    // Shorter flights (especially droppings) may launch after a later arrival.
    const visible: Drop[] = []
    for (let i=this.next; i<this.drops.length; i++) {
      const drop = this.drops[i]
      if (drop.land - this.time > 1.9 * 100 / this.settings.speed) break
      if (drop.start <= this.time) visible.push(drop)
    }
    return visible
  }
}
