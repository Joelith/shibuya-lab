import type { Pair, Side } from '../party/tour'

export const maxSpeed=250
export const immunitySeconds=3
export const defaults = {
  speed: maxSpeed, acceleration: 1.5, driftDelay: .2, drift: 1, grip: 1, steering: 1, rollover: 1,
  density: 1, recovery: 1.2, duration: 60,
}
export type Settings = typeof defaults
export const order = [0,1,1,0] as const
export const teams = ['Tiger Express','Panda Logistics']
export const courses = ['South Quay','Crane Alley']
// Both the collision boundary and the painted rails follow distance along
// the quay. A slower driver reaches the same pinch points a little later.
export function roadEdge(z:number) {
  const section=z%270
  const taper=clamp(Math.min(section-62,204-section)/44,0,1)
  return 11-3.4*taper*taper*(3-2*taper)
}
export type DrivingSettings=Pick<Settings,'speed'|'acceleration'|'driftDelay'>
export const step = 1/120
export type Input = { steer:number; brake:boolean }
export type Hazard = {
  kind:'gate'|'lift'|'forklift'|'truck'|'oil'|'ramp'
  z:number; x:number; width:number; phase:number
}
export type Frame = {
  x:number; z:number; angle:number; tilt:number; height:number; spin:number
  score:number; combo:number; speed:number; drift:number; rolling:boolean
}
export type Award = 'Drift'|'Sideways'|'Two wheels'|'Switchback'|'Scrape'|'Close shave'|'Threaded!'|'Banked'|'Crash'|'Rollover'|'Oil slick'|'Air time'
export const clamp = (x:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,x))

// Both drivers see the same gates at the same distances. Moving equipment
// follows the race clock, so a crash can change the timing of the next gap.
export function speedAt(s:Settings,t:number) {
  const fraction = clamp(t/s.duration,0,1)
  return s.speed/3.6 * (.44+.56*Math.min(1,Math.pow(fraction,.84/s.acceleration)*1.1))
}
export function course(seed:number,round:number,s:Settings,extend=false):Hazard[] {
  let state=(seed+round*98687)>>>0
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
  const list:Hazard[]=[]
  let z=0, time=0, next=2.9, gate=0, sign=random()<.5?-1:1
  // Live tuning can outrun the original course. Continue the same seeded
  // sequence past its normal finish without moving any placed obstacle.
  const end=extend?s.duration*maxSpeed/3.6+180:0
  while (time<s.duration || z<end) {
    z+=speedAt(s,time)*.05
    time+=.05
    if (time<next) continue
    const f=Math.min(1,time/s.duration)
    const limit=Math.min(roadEdge(z-2.2),roadEdge(z+2.2))
    const tight=gate===0 || random()<.45+.25*f
    // Start with four precision gates. Bring back the wider gaps gradually
    // without changing obstacle timing or the second half of a standard run.
    const normalWidth=tight?6.4-.85*f:Math.min(8.9-1.6*f,limit*1.05)
    const openingWidth=tight?5.1:5.6
    const width=openingWidth+(normalWidth-openingWidth)*clamp((gate-3)/6,0,1)
    const x=sign*Math.min(limit-width/2-.65,3.25+random()*1.65)
    const kind=gate===2 || (gate>2 && random()<.3)?'lift':'gate'
    list.push({kind,z,x,width,phase:random()*6.28})
    const spacing=(3.05-f*1.16+random()*.32)/s.density
    next+=spacing
    // Introduce oil and moving traffic on every course, including short runs.
    // Leave room to weave between a crossing vehicle and the following gate.
    if (gate<2 || (spacing>1.55 && random()<.8)) {
      const pick=random()
      const moving=pick<.7?'forklift':'truck'
      const kind=gate===0?'oil':gate===1?moving:
        pick<.28?'oil':pick<.5 || spacing<2.25?'ramp':moving
      const w=kind==='truck'?3.6:kind==='ramp'?4.5:3.2
      const offset=gate===0?sign*(.5+random()):random()*8-4
      list.push({kind,z:z+speedAt(s,time)*spacing*.5,x:offset,width:w,phase:random()*6.28})
    }
    gate++
    if (random()<.85) sign*=-1
  }
  return list
}

export function location(h:Hazard,t:number) {
  const travel=roadEdge(h.z)-h.width/2
  const x=h.kind==='forklift'?Math.sin(h.phase+t*1.1)*Math.min(7.2,travel):
    h.kind==='truck'?Math.sin(h.phase+t*.63)*Math.min(6,travel):h.x
  const y=h.kind==='lift'?Math.max(0,Math.sin(t*1.55+h.phase))*5:0
  return {x,y}
}

function frame(v:Frame):Frame {
  const {x,z,angle,tilt,height,spin,score,combo,speed,drift,rolling}=v
  return {x,z,angle,tilt,height,spin,score,combo,speed,drift,rolling}
}

export class Run implements Frame {
  x=0; z=0; angle=0; tilt=0; height=0; spin=0; speed=0; drift=0
  score=0; combo=0; multiplier=1; time=0; recovery=0; oil=0; crashes=0
  event?:{label:Award; value:number; at:number}
  readonly tape:Frame[]=[frame(this)]
  private ticks=0
  private shieldTicks=0
  private pending=0
  private vx=0
  private yaw=0
  private turnTicks=0
  private direction=0
  private lastSide=0
  private held=0
  private straight=0
  private streak=0
  private jump=0
  private roll=false
  private spinDir=1
  private risk=0
  private next=0
  private wall=0
  private danger=0
  constructor(readonly settings:Settings,readonly obstacles:Hazard[]) {}
  get immunity(){ return this.shieldTicks*step }
  get done(){ return this.time>=this.settings.duration }
  get fever(){ return this.time>=this.settings.duration-Math.min(10,this.settings.duration/4) }
  get style():Award { return Math.abs(this.tilt)>.29?'Two wheels':this.drift>48?'Sideways':'Drift' }
  get charge(){
    if (!this.turnTicks) return 0
    return this.settings.driftDelay===0?1:Math.min(1,this.turnTicks*step/this.settings.driftDelay)
  }
  get linking(){return this.lastSide && this.direction===-this.lastSide && this.charge<1}
  get upcoming(){ return this.obstacles[this.next] as Hazard|undefined }

  advance(dt:number,input:Input) {
    this.pending+=dt
    while (!this.done && this.pending+1e-9>=step) {
      this.pending-=step
      this.time=++this.ticks*step
      const protectedTick=this.shieldTicks>0
      this.drive(input)
      if (protectedTick) this.shieldTicks--
      if (this.done) this.bank()
      this.tape.push(frame(this))
    }
  }

  private award(label:Award,base:number) {
    const value=base*this.multiplier*(this.fever?2:1)
    this.combo+=value
    this.event={label,value,at:this.time}
  }
  private reset() {
    this.combo=this.held=this.streak=this.straight=this.lastSide=0
    this.multiplier=1
  }
  private bank() {
    if (this.combo>0) {
      const value=Math.round(this.combo)
      this.score+=value
      this.event={label:'Banked',value,at:this.time}
    }
    this.reset()
  }
  private crash(roll:boolean) {
    const lost=Math.round(this.combo)
    this.spinDir=Math.sign(this.angle || this.x || 1)
    this.roll=roll
    this.crashes++
    this.recovery=this.settings.recovery
    this.event={label:roll?'Rollover':'Crash',value:-lost,at:this.time}
    this.reset()
    this.turnTicks=this.direction=0
    this.wall=this.vx=this.yaw=this.drift=this.risk=this.oil=this.jump=this.danger=0
  }

  private scoreDrift(steer:number) {
    const sliding=this.drift>14
    if (sliding) {
      if (steer!==this.lastSide) {
        if (this.held>=.2) this.award('Switchback',500)
        this.held=0
        this.lastSide=steer
      }
      this.held+=step
      this.straight=0
      this.streak+=step
      this.multiplier=Math.min(10,1+Math.floor(this.streak/1.25))
      const rate=this.style==='Two wheels'?400:this.style==='Sideways'?250:100
      this.combo+=step*rate*this.multiplier*(this.fever?2:1)
    } else {
      this.straight+=step
      // Keep a combo at risk during one committed reversal. Tapping back
      // and forth cannot extend this window or earn points.
      const reversing=this.lastSide && steer===-this.lastSide
      if (this.straight>(reversing?this.settings.driftDelay+.3:.32)) this.bank()
    }
  }

  private drive({steer,brake}:Input) {
    const s=this.settings
    this.speed=speedAt(s,this.time)
    if (this.recovery>0) {
      this.recovery=this.recovery<=step+1e-9?0:this.recovery-step
      if (!this.recovery) this.shieldTicks=immunitySeconds/step
      const f=this.recovery/s.recovery
      this.speed*=1-.54*f
      this.x*=Math.exp(-step*2.7/s.recovery)
      this.angle*=.94
      this.tilt*=.92
      this.spin=this.spinDir*2*Math.PI*(f?1-f:0)
      this.height=Math.sin(Math.PI*f)*(this.roll?1.65:.48)
    } else {
      // A tap steers immediately. Oil and the handbrake only amplify a
      // committed slide. Every direction change needs its own uninterrupted hold.
      if (steer!==this.direction) this.turnTicks=0
      this.direction=steer
      if (steer) this.turnTicks++
      const engaged=this.charge===1
      const oil=this.oil>0
      this.oil=Math.max(0,this.oil-step)
      const target=steer*(engaged?clamp((brake?82:63)*s.drift*(oil?1.35:1),30,86):10)
      const spring=10.8*s.steering
      const damping=(steer?.71:1)*spring*2
      this.yaw+=((target-this.angle)*spring*spring-this.yaw*damping)*step
      this.angle=clamp(this.angle+this.yaw*step,-89,89)
      const grip=s.grip*(oil?.42:1)
      const lateral=(engaged?(brake?9.1:7.6):5.6)*steer*(.96+.12*this.time/s.duration)
      this.vx+=(lateral-this.vx)*(1-Math.exp(-step*grip*(engaged?6:8)))
      this.x+=this.vx*step
      this.drift=engaged?Math.abs(this.angle):0
      this.tilt+=(this.angle*.0045-this.tilt)*step*8
      this.risk=!this.immunity && brake && this.drift>69 && steer ? this.risk+step*s.rollover : Math.max(0,this.risk-step*2)
      this.jump=Math.max(0,this.jump-step)
      this.height=2.15*Math.sin(Math.PI*this.jump/.85)
      // Steering, drift charge and tilt work normally while shielded. Only
      // unprotected ticks count towards points, chains or rollover risk.
      if (!this.immunity) this.scoreDrift(steer)
      const wallX=roadEdge(this.z)-1
      if (Math.abs(this.x)>=wallX) {
        this.x=Math.sign(this.x)*wallX
        this.vx=0
        if (!this.immunity) this.wall+=step
      } else this.wall=0
      if (this.wall>.17 || this.risk>1.37) {
        this.crash(this.risk>1.37 || this.drift>55)
        this.wall=0
      }
    }
    this.z+=this.speed*step
    // Test the full depth of the obstacle. Resolve each pass only once.
    const h=this.upcoming
    if (!h || h.z-this.z>2.2) return
    // Skip the entire obstacle, even if protection expires halfway through it.
    if (this.recovery || this.immunity) {
      this.next++
      return
    }
    const {x,y}=location(h,this.time)
    const gate=h.kind==='gate'||h.kind==='lift'
    const gap=(gate?1:-1)*(h.width/2-Math.abs(this.x-x))-1
    if (y<2.35+this.height) {
      if (h.kind==='oil'||h.kind==='ramp') {
        if (Math.abs(this.x-x)<h.width/2 && this.height<.1) {
          if (h.kind==='oil') { this.oil=1.35; this.event={label:'Oil slick',value:0,at:this.time} }
          else { this.jump=.85; this.award('Air time',300) }
          this.next++
          return
        }
      } else if (gap<-.28) {
        this.crash(this.drift>55)
        this.next++
        return
      } else if (this.drift>14) {
        this.danger=Math.max(this.danger,gap<0?3:gap<.85?2:gate && h.width<7?1:0)
      }
    }
    if (this.z>h.z+2.2) {
      if (this.danger) {
        if (this.danger===3) this.award('Scrape',200)
        else if (this.danger===2) this.award('Close shave',300)
        else this.award('Threaded!',500)
      }
      this.danger=0
      this.next++
    }
  }
  get rolling(){return this.roll && this.recovery>0}
}

// One shared course per pair of runs. A ghost is sampled at the same
// simulation tick as its challenger, regardless of screen refresh rate.
export class Match {
  readonly scores:Pair<number>=[0,0]
  readonly results:number[]=[]
  private replay?:Frame[]
  run:Run
  readonly settings:Settings
  private extended=false
  constructor(settings:Settings=defaults,readonly seed=Math.floor(Math.random()*2147483647)) {
    this.settings={...settings}
    this.run=new Run(this.settings,course(seed,0,this.settings))
  }
  tuneLive({speed,acceleration,driftDelay}:DrivingSettings) {
    if(this.done)return
    if(!this.extended && (speed!==this.settings.speed || acceleration!==this.settings.acceleration)){
      const track=this.run.obstacles
      const longer=course(this.seed,this.round,this.settings,true)
      track.push(...longer.slice(track.length))
      this.extended=true
    }
    Object.assign(this.settings,{speed,acceleration,driftDelay})
  }
  retry() {
    if(!this.done)this.run=new Run(this.settings,this.run.obstacles)
  }
  get done(){return this.results.length===order.length}
  get turn(){return Math.min(this.results.length,order.length-1)}
  get round(){return Math.floor(this.turn/2)}
  get driver():Side{return order[this.turn]}
  get ghost(){return this.replay?.[this.run.tape.length-1]}
  finish() {
    if (!this.run.done || this.done) return
    const run=this.run
    this.scores[this.driver]+=run.score
    this.results.push(run.score)
    if (this.done) return
    this.replay=this.turn%2 ? run.tape : undefined
    if(!this.replay)this.extended=false
    this.run=new Run(this.settings,this.replay?run.obstacles:course(this.seed,this.round,this.settings))
  }
}
