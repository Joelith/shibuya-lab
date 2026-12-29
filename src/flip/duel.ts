import { Attempt, arrows, defaults, type Difficulty, type FlipKey } from './attempt'
import { pose, Tumble } from './motion'
import { temples } from './temples'

export const prizes = [100,250,500,900,1500] as const
export const choiceTime = 3
export const bindings = [
  ['KeyA','KeyW','KeyS','KeyD','KeyQ'],
  [...arrows,'Enter'],
] as const
export const labels = [['A','W','S','D','Q'],['←','↑','↓','→','Enter']]
export type Side = 0 | 1
type Pair<T> = [T,T]
type State = 'flipping' | 'choice' | 'landing' | 'landed' | 'crashed'

function sequence(seed:number) {
  return () => {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0
    return seed/4294967296
  }
}

// Each side draws the same sequence independently, even if the opponent stops early.
export class Flipper {
  state: State = 'flipping'
  rotation = 0
  elapsed = 0
  attempt: Attempt
  fall?: Tumble
  flawless = true
  private random: () => number

  constructor(private settings:Difficulty, seed:number) {
    this.random = sequence(seed)
    this.attempt = this.spin()
  }

  private spin() {
    const speed = this.settings.speed * (1 + .18*this.rotation + .04*this.rotation**2)
    const attempt = new Attempt({...this.settings,speed},this.random)
    attempt.press('Space')
    return attempt
  }

  get finished() { return this.state==='landed' || this.state==='crashed' }
  get points() { return this.state==='landed' ? prizes[this.rotation] : 0 }
  get requested() { return this.attempt.requiredKey==='Space' ? 4 : arrows.indexOf(this.attempt.tuck) }

  // The first rotation rises to the apex. Further turns stay in the air.
  // Only committing to a landing releases the athlete into the descent.
  get motion() {
    if (this.state==='landed') return { progress:1, arc:1 }
    if (this.state==='landing') {
      const descent = Math.min(1,this.elapsed/.46)
      return { progress:.85+.05*descent+.1*Math.max(0,(this.elapsed-.46)/.26), arc:.5+.5*descent }
    }
    const t = this.attempt.progress
    const progress = Math.min(.85,t)
    const arc = this.rotation===0 ? Math.max(0,(progress-.2)/.65)*.5 : .5
    return { progress, arc }
  }

  get body() {
    const {progress,arc} = this.motion
    return this.fall?.body ?? pose(progress,arc,this.rotation>0)
  }

  input(index:number) {
    if (this.state==='choice') {
      if (index===0) this.land()
      if (index===3) {
        this.rotation++
        this.state='flipping'
        this.elapsed=0
        this.attempt=this.spin()
      }
    } else if (this.state==='flipping' && this.attempt.phase==='timing') {
      const key:FlipKey = arrows[index] ?? 'Space'
      this.attempt.press(key)
      this.advance(0)
    }
  }

  private land() {
    this.state='landing'
    this.elapsed=0
  }

  advance(seconds:number) {
    if (this.finished) return
    if (this.state==='choice') {
      this.elapsed+=seconds
      if (this.elapsed<choiceTime) return
      seconds=this.elapsed-choiceTime
      this.land()
    }
    if (this.state==='landing') {
      this.elapsed+=seconds*this.settings.speed*Math.sqrt(this.settings.gravity)
      if (this.elapsed>=.72) this.state='landed'
      return
    }
    const a=this.attempt
    a.advance(seconds)
    if (a.phase==='tumbling' || (a.phase==='result' && !a.rank)) {
      const {progress,arc}=this.motion
      this.fall??=new Tumble(progress,a.index,arc,this.rotation>0)
      this.fall.advanceTo(a.elapsed)
      if (a.phase==='result') this.state='crashed'
    } else if (a.phase==='result') {
      this.flawless &&= a.rank==='S'
      if (this.rotation===prizes.length-1) this.land()
      else this.state='choice'
    }
  }
}

export class ChickenMatch {
  round=0
  players:Pair<Flipper>
  scores:Pair<number>=[0,0]
  results:Pair<number>[]=[]
  phase:'ready'|'countdown'|'live'|'summary'|'over'='ready'
  countdown=0

  constructor(private settings=defaults, private seed=Math.floor(Math.random()*0x100000000)) {
    this.players=this.pair()
  }

  private pair():Pair<Flipper> {
    const seed=this.seed+this.round*7919
    return [new Flipper(this.settings,seed),new Flipper(this.settings,seed)]
  }

  start() {
    if (this.phase==='summary') {
      this.round++
      this.players=this.pair()
    } else if (this.phase!=='ready') return
    this.phase='countdown'
    this.countdown=1.8
  }

  input(side:Side,index:number) {
    if (this.phase==='live') this.players[side].input(index)
  }

  advance(seconds:number) {
    if (this.phase==='countdown') {
      this.countdown-=seconds
      if (this.countdown>0) return
      seconds=-this.countdown
      this.phase='live'
    }
    if (this.phase!=='live') return
    const [a,b]=this.players
    a.advance(seconds)
    b.advance(seconds)
    if (a.finished && b.finished) {
      this.results.push([a.points,b.points])
      this.scores[0]+=a.points
      this.scores[1]+=b.points
      this.phase=this.round===temples.length-1 ? 'over' : 'summary'
    }
  }
}
