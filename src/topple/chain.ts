export interface Point { x: number, z: number }
export const tiers = {
  Normal: {radius:0, strength:0, color:0x485c75, bands:0},
  Bronze: {radius:10, strength:1.4, color:0xe77b3d, bands:1},
  Silver: {radius:16, strength:1.72, color:0xddefff, bands:2},
  Gold: {radius:22, strength:2.05, color:0xffc01e, bands:3},
} as const
export type Tier = keyof typeof tiers
export interface Tower extends Point {
  height:number, width:number, outer:boolean, tier:Tier, landmark?:boolean
}
export interface Fall {
  index: number
  cause: 'push' | 'hit' | 'wave' | 'section'
  at: number
  end: number
  dir: Point
  tip: Point
  radius: number
  points: number
  split?: { at: number, parts: Flight[] }
}
interface Flight {
  origin: Point
  startY: number
  travel: Point
  turn: number
  lift: number
}
export interface Rattle { index: number, at: number, dir: Point, energy: number }
export const waveSpeed = 29
export const landmarkValue = 1000
export const sections = (tower:Tower) => tower.landmark ? 1 : tower.height>=16 ? 3 : 2

export function randomSource(seed: number) {
  let value = seed
  return () => {
    value = (Math.imul(value,1664525)+1013904223) >>> 0
    return value / 4294967296
  }
}

// Half-extents in blocks. Keep the origin at the centre of the island.
export const grid={east:4, north:3, step:11}
export const shore={x:grid.east*grid.step+7, z:grid.north*grid.step+7}
export const bridgeX=grid.step*1.5

export function district(seed: number): Tower[] {
  const random = randomSource(seed)
  const city: Tower[] = []
  const {east,north,step}=grid
  // The observation tower sits at least two rows in from every approach.
  const core=(half:number)=>Math.floor(random()*(2*half-3))-half+2
  const siteX=core(east), siteZ=core(north)
  for (let row=-north;row<=north;row++) for (let col=-east;col<=east;col++) {
    const landmark=col===siteX && row===siteZ
    city.push({
      x:col*step+(random()-.5)*2.6,
      z:row*step+(random()-.5)*2.6,
      outer:Math.abs(col)===east || Math.abs(row)===north,
      height:landmark ? 33 : Math.round(8+random()*14),
      width:landmark ? 5.4 : 3.8+random()*1.1,
      landmark, tier:landmark ? 'Gold' : 'Normal',
    })
  }
  // Reserve golds before parks. Prefer tall towers, with enough separation
  // that even diagonally neighbouring blocks cannot both be gold.
  const gold=[city.find(t=>t.landmark)!]
  const ranked=city.filter(t=>!t.landmark).map(t=>({t,weight:t.height+random()*13}))
    .sort((a,b)=>b.weight-a.weight).map(entry=>entry.t)
  const candidates=ranked.filter(t=>!t.outer)
  function placeGold(start:number):boolean {
    if (gold.length===5) return true
    for (let i=start;i<candidates.length;i++) {
      const t=candidates[i]
      if (gold.some(g=>Math.hypot(t.x-g.x,t.z-g.z)<=tiers.Gold.radius)) continue
      gold.push(t)
      if (placeGold(i+1)) return true
      gold.pop()
    }
    return false
  }
  if (!placeGold(0)) throw new Error('Not enough room for separated golds')
  for (const t of gold) t.tier='Gold'

  const parks=new Set<Tower>()
  const plots=candidates.filter(t=>t.tier!=='Gold')
  const parkCount=4+Math.floor(random()*3)
  while (parks.size<parkCount) parks.add(plots.splice(Math.floor(random()*plots.length),1)[0])
  ranked.filter(t=>!parks.has(t) && t.tier!=='Gold').forEach((t,i)=>{
    t.tier=i<9?'Silver':i<23?'Bronze':'Normal'
  })
  return city.filter(t=>!parks.has(t))
}

export function startingTower(city:Tower[]) {
  return city.findIndex(t=>Math.round(t.x/grid.step)===-grid.east && Math.round(t.z/grid.step)===1)
}

const rightAngle = Math.PI/2
const kick = { push:.25, hit:.57, wave:.37, section:.47 }
const unit = (x: number, z: number) => {
  const length = Math.hypot(x,z) || 1
  return { x:x/length, z:z/length }
}
const advance = (p:Point,dir:Point,distance:number) =>
  ({x:p.x+dir.x*distance,z:p.z+dir.z*distance})

export function tilt(fall: Fall, time: number) {
  const u = Math.max(0,Math.min(1,(time-fall.at)/(fall.end-fall.at)))
  const k = kick[fall.cause]
  return rightAngle * (k*u + (1-k)*u*u)
}

export function pivotHeight(tower:Tower, dir:Point, angle:number) {
  return tower.width*.5*(Math.abs(dir.x)+Math.abs(dir.z))*Math.sin(angle)
}

function contact(from: Tower, to: Tower, dir: Point, cause: Fall['cause']) {
  const dx = to.x-from.x, dz = to.z-from.z
  const along = dx*dir.x + dz*dir.z
  const side = dx*dir.z - dz*dir.x
  const radius = (from.width+to.width)/2
  if (along<=0 || Math.abs(side)>=radius) return
  const gap = Math.max(0,along-Math.sqrt(radius*radius-side*side))
  if (gap>=from.height) return
  const angle = Math.max(Math.asin(gap/from.height), Math.atan2(gap,to.height))
  const k = kick[cause]
  const fraction = (Math.sqrt(k*k + 4*(1-k)*angle/rightAngle)-k)/(2*(1-k))
  return {
    fraction,
    dir: unit(dir.x + .68*dir.z*side/radius, dir.z - .68*dir.x*side/radius),
  }
}

// Leave the base on its hinge. The upper stories carry forward momentum,
// with the roof glancing away from the struck face and the middle recoiling.
function fracture(tower:Tower, fall:Fall, at:number, struck:Tower) {
  const dir=fall.dir, h=tower.height, angle=tilt(fall,at)
  const side=(struck.x-tower.x)*dir.z-(struck.z-tower.z)*dir.x
  const length=h/sections(tower)
  const parts: Flight[]=[]
  for (let i=1;i<sections(tower);i++) {
    const centre=(i+.5)*length
    const roof=i===sections(tower)-1
    const sign=(side>=0 ? -1 : 1)*(roof ? 1 : -1)
    const lateral=sign*h*(roof ? .56 : .48)*(.78+.22*Math.cos(angle))*Math.min(1,(fall.end-at)/.42)
    const forward=centre*(1.07-Math.sin(angle))
    const travel={x:dir.x*forward+dir.z*lateral,z:dir.z*forward-dir.x*lateral}
    parts.push({
      origin:advance(tower,dir,centre*Math.sin(angle)),
      startY:pivotHeight(tower,dir,angle)+centre*Math.cos(angle),
      travel, turn:sign*(roof ? 1.17 : .86), lift:roof ? 1.6 : .65,
    })
  }
  fall.split={at,parts}
  const top=parts[parts.length-1]
  fall.tip=advance(top.origin,top.travel,1)
}

// Shared by the renderer and the collision pass. At u=0 the separated
// floors exactly match the intact building. At u=1 they lie on their sides.
export function sectionPose(tower:Tower, fall:Fall, part:Flight, u:number) {
  const start=tilt(fall,fall.split!.at)
  const angle=start+(rightAngle-start)*u
  const turn=part.turn*u
  const {x,z}=fall.dir
  const dir={x:x*Math.cos(turn)+z*Math.sin(turn), z:z*Math.cos(turn)-x*Math.sin(turn)}
  const y=part.startY*(1-u*u)+pivotHeight(tower,dir,angle)*u*u+part.lift*4*u*(1-u)
  return {...advance(part.origin,part.travel,u),y,angle,turn,dir}
}

// Sweep the centreline of each flying section against nearby uprights.
// Sampling includes height, so a piece can sail over a shorter roof.
function sectionHit(tower:Tower, fall:Fall, part:Flight, target:Tower) {
  const half=tower.height/sections(tower)/2
  const radius=(tower.width+target.width)*.5
  if (Math.hypot(target.x-part.origin.x,target.z-part.origin.z)>
      Math.hypot(part.travel.x,part.travel.z)+half+radius) return
  for (let step=1;step<=24;step++) {
    const u=step/24
    const p=sectionPose(tower,fall,part,u)
    const dx=target.x-p.x, dz=target.z-p.z
    const along=dx*p.dir.x+dz*p.dir.z
    const across=dx*p.dir.z-dz*p.dir.x
    if (Math.abs(across)>=radius) continue
    const gap=Math.sqrt(radius*radius-across*across)
    const low=Math.max(-half,(along-gap)/Math.sin(p.angle))
    const high=Math.min(half,(along+gap)/Math.sin(p.angle))
    if (low>high || p.y+low*Math.cos(p.angle)>target.height+radius*.35) continue
    return {
      at:fall.split!.at+(fall.end-fall.split!.at)*u,
      dir:unit(part.travel.x+dx*.6,part.travel.z+dz*.6),
    }
  }
}

interface Impulse extends Rattle { cause: Fall['cause'], source?:Fall }

// Resolve in event order. When a hit splits a tower, cancel the original
// shaft's remaining contacts and replace them with the flying sections.
export function simulate(city: Tower[], start: number, angle: number) {
  if (!city[start]?.outer || city[start].landmark) throw new Error('Choose a perimeter tower to start')
  const queue: Impulse[] = [{index:start, at:0, cause:'push', energy:1, dir:{x:Math.cos(angle), z:Math.sin(angle)}}]
  const fallen = new Set<number>()
  const falls: Fall[] = [], rattles: Rattle[] = []
  const motion = city.map(() => ({at:0, energy:0}))
  function sendWave(f:Fall) {
    if (!f.radius) return
    const tower=city[f.index]
    city.forEach((target,index)=>{
      if (fallen.has(index)) return
      const dx=target.x-f.tip.x, dz=target.z-f.tip.z
      const distance=Math.hypot(dx,dz)
      if (distance>=f.radius) return
      queue.push({index, at:f.end+distance/waveSpeed, cause:'wave', dir:unit(dx,dz),
        energy:(1-distance/f.radius)*tiers[tower.tier].strength,source:f})
    })
  }
  while (queue.length) {
    queue.sort((a,b) => b.at-a.at)
    const event = queue.pop()!
    const { index, at, cause, dir, source } = event
    if (fallen.has(index)) continue
    const tower = city[index]
    const sway = motion[index]
    sway.energy *= Math.exp(-(at-sway.at)*1.5)
    sway.at = at
    if (cause==='wave') {
      sway.energy += event.energy
      if (sway.energy < 1) {
        rattles.push(event)
        continue
      }
    }
    fallen.add(index)
    if (cause==='hit' && source && !city[source.index].landmark) {
      const from=city[source.index]
      fracture(from,source,at,tower)
      for (let j=queue.length-1;j>=0;j--) if (queue[j].source===source) queue.splice(j,1)
      for (const part of source.split!.parts) {
        city.forEach((other,i)=>{
          if (fallen.has(i)) return
          const hit=sectionHit(from,source,part,other)
          if (hit) queue.push({index:i,cause:'section',energy:1,...hit})
        })
      }
      sendWave(source)
    }
    const duration = .4 + .205*Math.sqrt(tower.height) - Math.min(.18,sway.energy*.12)
    const end = at+duration
    const tip = advance(tower,dir,tower.height)
    const radius = tiers[tower.tier].radius
    const points = tower.landmark ? landmarkValue : cause==='push' ? 0 : tower.height*10 + (cause==='wave'?50:0)
    const f:Fall={index, at, end, dir, tip, radius, cause, points}
    falls.push(f)
    city.forEach((target,i) => {
      if (fallen.has(i)) return
      const hit = contact(tower,target,dir,cause)
      if (hit) queue.push({index:i, cause:'hit', at:at+duration*hit.fraction, dir:hit.dir, energy:1,source:f})
    })
    sendWave(f)
  }
  const last = falls.reduce((a,b) => a.end>b.end ? a : b)
  const landmark = falls.find(f=>city[f.index].landmark)
  return { falls, rattles, last, landmark, score:falls.reduce((total,f)=>total+f.points,0) }
}
export type Chain = ReturnType<typeof simulate>

export function playback(chain:Chain, time:number) {
  const {last,landmark}=chain
  const finale=time>=last.end-.65 && time<last.end+.20
  const special=landmark && time>=landmark.at && time<landmark.end+.19
  return {rate:finale ? .25 : special ? .45 : 1, special:!!special}
}
