import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { Drift } from '../src/drift/Drift'
import { Match, Run, course, defaults, maxSpeed, speedAt, location, roadEdge, step, type Frame } from '../src/drift/race'
import { PartyContext } from '../src/party/context'
import { duels, record, standings, type Tour } from '../src/party/tour'

const right={steer:1,brake:false}, left={steer:-1,brake:false}, coast={steer:0,brake:false}
const {driftDelay}=defaults
const short={...defaults,duration:15}

test('quick alternating taps steer but earn no drift points, even on oil with the handbrake',()=>{
  const r=new Run(defaults,[])
  r.oil=4
  for(let i=0;i<16;i++){
    r.advance(driftDelay-step,{steer:i%2?1:-1,brake:true})
    expect(r.drift).toBe(0)
    expect(r.combo).toBe(0)
    expect(r.multiplier).toBe(1)
  }
  expect(r.score).toBe(0)
  expect(r.crashes).toBe(0)
  expect(r.x).not.toBe(0)
})
test('releasing or switching before the threshold resets the drift meter',()=>{
  const r=new Run(defaults,[])
  r.advance(driftDelay-step,right)
  expect(r.charge).toBeLessThan(1)
  expect(r.drift).toBe(0)
  r.advance(step,coast)
  expect(r.charge).toBe(0)
  r.advance(.15,right)
  r.advance(.15,left)
  expect(r.charge).toBeCloseTo(.15/driftDelay)
  expect(r.combo).toBe(0)
})
test('holding a turn starts a deep slide, another full hold links it and release banks it',()=>{
  const r=new Run(defaults,[])
  r.advance(driftDelay,right)
  expect(r.charge).toBe(1)
  r.advance(.4,right)
  expect(r.drift).toBeGreaterThan(55)
  expect(r.score).toBe(0)
  const pending=r.combo
  r.advance(driftDelay-step,left)
  expect(r.combo).toBe(pending)
  expect(r.drift).toBe(0)
  expect(r.linking).toBe(true)
  r.advance(step,left)
  expect(r.charge).toBe(1)
  r.advance(.5,left)
  expect(r.event?.label).toBe('Switchback')
  expect(r.combo).toBeGreaterThan(500)
  r.advance(.7,coast)
  const bank=r.score
  expect(bank).toBeGreaterThan(500)
  expect(r.combo).toBe(0)
  r.advance(2.45,right)
  expect(r.crashes).toBe(1)
  expect(r.event?.value).toBeLessThan(0)
  expect(r.score).toBe(bank)
  expect(r.combo).toBe(0)
})
test('handbrake lifts a wheel, straightening banks, and the timer banks any final slide',()=>{
  const r=new Run(short,[])
  r.advance(.8,{...left,brake:true})
  expect(r.style).toBe('Two wheels')
  r.advance(12.8,coast)
  expect(r.fever).toBe(true)
  const bank=r.score
  r.advance(1.5,right)
  expect(r.time).toBe(15)
  expect(r.score).toBeGreaterThan(bank)
  expect(r.combo).toBe(0)
})
test('both courses open with a tight gate, oil, moving traffic and a lift inside ten seconds',()=>{
  for(const round of [0,1])for(let seed=1;seed<=50;seed++){
    const track=course(seed,round,defaults)
    const r=new Run(defaults,[])
    r.advance(10,coast)
    const opening=track.filter(h=>h.kind==='gate'||h.kind==='lift').slice(0,4)
    expect(opening).toHaveLength(4)
    for(const h of opening){
      expect(h.width).toBeGreaterThanOrEqual(5)
      expect(h.width).toBeLessThanOrEqual(5.6)
      expect(Math.abs(h.x)).toBeGreaterThan(h.width/2)
    }
    expect(track[1].kind).toBe('oil')
    expect(['forklift','truck']).toContain(track[3].kind)
    expect(track[4].kind).toBe('lift')
    expect(track[4].z).toBeLessThan(r.z)
    for(const h of track){
      const {x}=location(h,h.z*.05)
      expect(Math.abs(x)+h.width/2).toBeLessThanOrEqual(roadEdge(h.z)+1e-6)
    }
  }
})
test('the narrowing road can cause a crash at a position safe on the wider quay',()=>{
  const r=new Run(defaults,[])
  r.x=8
  r.advance(.3,coast)
  expect(r.crashes).toBe(0)
  r.z=110
  r.advance(.3,coast)
  expect(r.crashes).toBe(1)
  expect(roadEdge(110)).toBeLessThan(roadEdge(0))
  expect(roadEdge(210)).toBe(roadEdge(0))
  const slide=new Run(defaults,[])
  slide.z=110
  slide.advance(.7,left)
  expect(slide.crashes).toBe(0)
  expect(slide.drift).toBeGreaterThan(55)
})
test('a raised container clears the truck, a closed gap causes one crash',()=>{
  const gate={kind:'gate' as const,x:6,z:12,width:6,phase:0}
  const run=new Run(defaults,[gate])
  run.advance(1,coast)
  expect(run.crashes).toBe(1)
  const raised=new Run(defaults,[{...gate,kind:'lift',phase:.5}])
  raised.advance(1,coast)
  expect(raised.crashes).toBe(0)
})
test('same seed and elapsed time give identical motion across different refresh rates',()=>{
  const a=new Run(defaults,course(55,0,defaults))
  const b=new Run(defaults,course(55,0,defaults))
  for(let i=0;i<60;i++){
    const input=[coast,right,left][i%3]
    for(let j=0;j<30;j++)a.advance(1/30,input)
    for(let j=0;j<144;j++)b.advance(1/144,input)
  }
  expect(a.tape.length).toBe(1+60/step)
  expect(b.tape).toEqual(a.tape)
})
test('two shared courses, two distinct ghosts including rolls, four runs and one result',()=>{
  const m=new Match(short,321)
  const first=m.run.obstacles
  let tape:Frame[]=[],track=first
  const points:number[]=[]
  m.finish()
  expect(m.turn).toBe(0)
  for(let i=0;i<4;i++){
    expect(m.driver).toBe([0,1,1,0][i])
    expect(m.round).toBe(Math.floor(i/2))
    if(i===2){
      track=m.run.obstacles
      expect(track).not.toEqual(first)
    }
    expect(m.run.obstacles).toBe(track)
    m.run.advance(.25+i*.08,right)
    m.run.advance(.8,coast)
    m.run.advance(1.9,left)
    if(i%2){
      expect(m.ghost).toEqual(tape[m.run.tape.length-1])
      expect(m.ghost?.rolling).toBe(true)
    }else{
      expect(m.ghost).toBeUndefined()
      tape=m.run.tape
    }
    m.run.advance(15,coast)
    points.push(m.run.score)
    m.finish()
    expect(m.done).toBe(i===3)
  }
  m.finish()
  expect(m.results).toEqual(points)
  expect(m.scores).toEqual([points[0]+points[3],points[1]+points[2]])
})
test('Party Mode uses the passenger names and maps the combined totals to the right seats',()=>{
  expect(duels).toContain('drift')
  const trip:Tour={players:['Aki','Ren'].map(name=>({name,avatar:'🐯'})),rounds:[[{game:'drift',pair:[1,0],seed:11}]],results:[]}
  const html=renderToStaticMarkup(<PartyContext.Provider value={{names:['Ren','Aki'],turn:0,seed:11,finish:()=>{},back:()=>{}}}><Drift/></PartyContext.Provider>)
  expect(renderToStaticMarkup(<Drift/>)).toContain('Debug')
  expect(html).not.toContain('Debug')
  expect(html).not.toContain('Live tuning')
  expect(html).toContain('Ren')
  expect(html).not.toContain('Player 1')
  const end=record(trip,[501,500])
  expect(end.results).toEqual([{scores:[501,500],points:[2,0]}])
  expect(standings(end)[0].name).toBe('Ren')
  expect(record(trip,[0,0]).results[0].points).toEqual([1,1])
})

test('live adjustments affect the current run without changing other matches or moving obstacles',()=>{
  const m=new Match(defaults,711)
  const original=[...m.run.obstacles]
  const r=m.run
  r.advance(.15,left)
  expect(r.charge).toBeCloseTo(.75)
  m.tuneLive({driftDelay:.1,acceleration:2,speed:maxSpeed})
  expect(m.run).toBe(r)
  expect(r.time).toBeCloseTo(.15)
  expect(r.charge).toBe(1)
  r.advance(.12,left)
  expect(r.drift).toBeGreaterThan(14)
  expect(r.speed).toBeCloseTo(speedAt({...defaults,acceleration:2,speed:maxSpeed},r.time))
  expect(r.speed).toBeGreaterThan(speedAt({...defaults,speed:maxSpeed},r.time))
  expect(r.obstacles.slice(0,original.length)).toEqual(original)
  expect(r.obstacles.at(-1)!.z).toBeGreaterThan(maxSpeed/3.6*defaults.duration)
  const other=new Match()
  expect(other.settings.driftDelay).toBe(.2)
  expect(other.settings.acceleration).toBe(1.5)
  expect(other.settings.speed).toBe(250)
  m.tuneLive(defaults)
  expect(m.settings).toEqual(defaults)
  expect(r.charge).toBe(1)
})

test('zero delay and retries preserve the selected driver, ghost and completed scores',()=>{
  const m=new Match(short,5)
  m.run.advance(.8,left)
  m.run.advance(15,coast)
  m.finish()
  const track=m.run.obstacles, scores=[...m.scores], ghost=m.ghost
  m.tuneLive({driftDelay:0,speed:170,acceleration:1.5})
  expect(m.run.charge).toBe(0)
  m.run.advance(step,right)
  expect(m.run.charge).toBe(1)
  m.run.advance(2,coast)
  expect(m.run.charge).toBe(0)
  m.retry()
  expect(m.driver).toBe(1)
  expect(m.ghost).toBe(ghost)
  expect(m.scores).toEqual(scores)
  expect(m.run.obstacles).toBe(track)
  expect(m.run.settings.driftDelay).toBe(0)
  expect(m.run.time).toBe(0)
  expect(m.run.score).toBe(0)
})

test('three seconds of steering after a crash let a drift start without points or combo progress',()=>{
  const gate={kind:'gate' as const,x:6,z:2,width:6,phase:0}
  const r=new Run(defaults,[gate])
  r.score=425
  r.advance(step,coast)
  expect(r.crashes).toBe(1)
  expect(r.immunity).toBe(0)
  r.advance(defaults.recovery,coast)
  expect(r.recovery).toBe(0)
  expect(r.immunity).toBe(3)
  // Cross several hazards, including a ramp that would normally give points.
  r.obstacles.push({...gate,z:r.z+7}, {...gate,kind:'ramp',x:0,z:r.z+17},
    {...gate,kind:'oil',x:0,z:r.z+27})
  r.advance(1,coast)
  expect(r.oil).toBe(0)
  expect(r.height).toBe(0)
  expect(r.upcoming).toBeUndefined()
  r.advance(.65,right)
  expect(r.x).toBeGreaterThan(1)
  expect(r.drift).toBeGreaterThan(55)
  r.advance(1.35-step,left)
  expect(r.immunity).toBeCloseTo(step)
  expect(r.drift).toBeGreaterThan(55)
  // An obstacle entered during immunity cannot hit the driver on expiry.
  r.obstacles.push({...gate,z:r.z+2})
  r.advance(step,left)
  expect(r.immunity).toBe(0)
  expect(r.crashes).toBe(1)
  expect(r.score).toBe(425)
  expect(r.combo).toBe(0)
  expect(r.multiplier).toBe(1)
  r.advance(step,left)
  expect(r.combo).toBeCloseTo(250*step)
  expect(r.crashes).toBe(1)
  r.obstacles.push({...gate,z:r.z+2})
  r.advance(step,left)
  expect(r.crashes).toBe(2)
  expect(r.score).toBe(425)
})
test('wall hits and handbrake rollovers cannot restart recovery or build up during immunity',()=>{
  const r=new Run({...defaults,recovery:.6},[])
  r.advance(2,right)
  expect(r.crashes).toBe(1)
  r.advance(r.recovery,coast)
  expect(r.immunity).toBe(3)
  r.advance(3,{...right,brake:true})
  expect(r.crashes).toBe(1)
  expect(r.combo).toBe(0)
  expect(r.score).toBe(0)
  expect(r.immunity).toBe(0)
  r.advance(.1,right)
  expect(r.crashes).toBe(1)
  r.advance(1,right)
  expect(r.crashes).toBe(2)
})
test('fever and the finish cannot bank a protected slide',()=>{
  const r=new Run(short,[])
  r.advance(13,coast)
  expect(r.fever).toBe(true)
  expect(r.speed*3.6).toBeCloseTo(250,0)
  r.obstacles.push({kind:'gate',x:6,z:r.z+1,width:6,phase:0})
  r.advance(3,right)
  expect(r.done).toBe(true)
  expect(r.immunity).toBeGreaterThan(0)
  expect(r.drift).toBeGreaterThan(55)
  expect(r.score).toBe(0)
  expect(r.combo).toBe(0)
})
