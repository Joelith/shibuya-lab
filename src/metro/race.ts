import { directionAt, distance, letters, linesAt, ride, stops, type Direction, type Line, type Station } from './network'

export const services = [
  {name:'Local', count:1},
  {name:'Rapid', count:3},
  {name:'Shinkansen', count:5},
] as const
export const controls = [['KeyA','KeyS','KeyD'],['ArrowLeft','ArrowDown','ArrowRight']]
export const actions = ['Line','Reverse','Board'] as const
export const duration = 90, travel = 1.4
const approach = .58, dwell = 2, depart = .44
export const interval = approach+dwell+depart
export type Side = 0 | 1
export type Rider = {
  stop: Station
  line: Line
  dir: Direction
  score: number
  trip?: { at: number, end: Station, service: number, count: number }
}
type Random = () => number
const pick = <T,>(items: T[], random: Random) => items[Math.floor(random()*items.length)]
function rider(stop: Station, random: Random): Rider {
  const line = pick(linesAt(stop), random)
  return { stop,line,dir:directionAt(stop,line,random()<.5 ? -1 : 1),score:0 }
}

// Prefer balanced races and avoid giving either player a point by simply staying
// on a train they boarded before the new destination was announced.
export function chooseTarget(players: Rider[], random: Random, recent: Station[] = []) {
  const endpoints = players.flatMap(p=>p.trip ? [p.stop,p.trip.end] : [p.stop])
  const [a,b] = players.map(p=>p.trip?.end ?? p.stop)
  const far = stops.filter(s=>endpoints.every(stop=>distance(stop,s)>=4))
  const choices = far.length ? far : stops.filter(s=>Math.min(distance(s,a),distance(s,b))>=4)
  const fresh = choices.filter(s=>!recent.includes(s))
  const pool = fresh.length ? fresh : choices
  const fair = pool.filter(s=>Math.abs(distance(a,s)-distance(b,s))<=2)
  return pick(fair.length ? fair : pool,random)
}

// A timetable belongs to a platform, not a rider. It keeps advancing when
// nobody is watching. All three services visit once per cycle.
export function platform(p: Rider, time: number, seed: number) {
  const id = (stops.indexOf(p.stop)*letters.length+letters.indexOf(p.line))*2 + Number(p.dir===1)
  const offset = (seed + id*137) % 997
  const t = time + offset/997*1.35
  const slot = Math.floor(t/interval)
  const phase = t-slot*interval
  const order = (offset%2) ? 1 : 2
  const service = (offset + slot*order)%3
  const next = (service+order)%3
  const open = phase>=approach && phase<approach+dwell
  const position = phase<approach ? -((1-phase/approach)**2) :
    open ? 0 : ((phase-approach-dwell)/depart)**2
  const landing = ride(p.stop,p.line,p.dir,services[service].count)
  return {
    service, next, open, position:position*p.dir, landing,
    state:open ? 'Board now' : phase<approach ? 'Arriving' : 'Departing',
    remaining:open ? (approach+dwell-phase)/dwell : 0,
  }
}

export class Race {
  time = 0
  players: [Rider,Rider]
  target: Station
  readonly seed: number
  last?: { stop: Station, sides: Side[], at: number }
  private recent: Station[] = []
  constructor(private readonly random: Random = Math.random) {
    this.seed = Math.floor(random()*997)
    const a = pick(stops,random)
    const b = pick(stops.filter(s=>distance(s,a)>=3),random)
    this.players = [rider(a,random),rider(b,random)]
    this.target = chooseTarget(this.players,random)
  }
  get done() { return this.time>=duration }
  get scores(): [number,number] { return [this.players[0].score,this.players[1].score] }
  train(side: Side) { return platform(this.players[side],this.time,this.seed) }

  act(side: Side, action: typeof actions[number]) {
    const p = this.players[side]
    if (p.trip || this.done) return false
    if (action==='Line') {
      const options = linesAt(p.stop)
      if (options.length<2) return false
      p.line = options[(options.indexOf(p.line)+1)%options.length]
      p.dir = directionAt(p.stop,p.line,p.dir)
    } else if (action==='Reverse') {
      const reverse = p.dir===1 ? -1 : 1
      if (directionAt(p.stop,p.line,reverse)!==reverse) return false
      p.dir = reverse
    } else {
      const train = this.train(side)
      if (!train.open) return false
      p.trip = { at:this.time+travel,end:train.landing.stop,service:train.service,count:train.landing.count }
    }
    return true
  }

  // Resolve landings by timestamp, even if two arrivals share a slow frame.
  advance(dt: number) {
    if (this.done || dt<=0) return
    this.time = Math.min(duration,this.time+dt)
    while (true) {
      const at = Math.min(...this.players.map(p=>p.trip?.at ?? Infinity))
      if (at>this.time) return
      const sides: Side[] = []
      for(const side of [0,1] as const) {
        const p = this.players[side]
        if (p.trip?.at!==at) continue
        p.stop = p.trip.end
        p.trip = undefined
        p.dir = directionAt(p.stop,p.line,p.dir)
        if(p.stop===this.target) {
          p.score++
          sides.push(side)
        }
      }
      if (sides.length) {
        this.last = { at,stop:this.target,sides }
        this.recent = [this.target,...this.recent.slice(0,2)]
        this.target = chooseTarget(this.players,this.random,this.recent)
      }
    }
  }
}
