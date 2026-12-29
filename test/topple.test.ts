import { expect, test } from 'bun:test'
import { impactBeats, reaction } from '../src/topple/planner'
import { district, grid, landmarkValue, playback, sectionPose, simulate, startingTower, tiers, tilt, waveSpeed, type Tower } from '../src/topple/chain'

import { musicRate, skylineLoop } from '../src/topple/music'

const tower = (x:number,z=0,height=12):Tower => ({x,z,height,width:4,tier:'Normal',outer:true})

test('a push scores nothing by itself and the tower accelerates to horizontal',()=>{
  const run=simulate([tower(0),tower(-8),tower(18)],0,0)
  expect(run.falls).toHaveLength(1)
  expect(run.score).toBe(0)
  expect(tilt(run.last,0)).toBe(0)
  expect(tilt(run.last,run.last.end/2)).toBeLessThan(Math.PI/4)
  expect(tilt(run.last,run.last.end)).toBeCloseTo(Math.PI/2)
})

test('the shaft hits a short roof later, and a glancing hit redirects the fall',()=>{
  const direct=simulate([tower(0),tower(10),tower(20)],0,0)
  expect(direct.falls.map(f=>f.index)).toEqual([0,1,2])
  expect(direct.score).toBe(240)
  const low=simulate([tower(0),tower(10,0,6)],0,0)
  expect(low.last.at).toBeGreaterThan(direct.falls[1].at)
  const glance=simulate([tower(0),tower(10,3)],0,0)
  expect(glance.last.dir.z).toBeGreaterThan(0)
  expect(simulate([tower(0),tower(10,5)],0,0).score).toBe(0)
})

test('a tall tower sends a delayed radial wave with limited reach and a score bonus',()=>{
  const scene=[{...tower(0,0,20),tier:'Silver' as const},tower(20,5),tower(20,-11),tower(20,-24)]
  const run=simulate(scene,0,0)
  expect(run.last.cause).toBe('wave')
  expect(run.last.at).toBeCloseTo(run.falls[0].end+5/waveSpeed)
  expect(run.last.dir.z).toBe(1)
  expect(run.score).toBe(170)
  expect(run.rattles.map(r=>r.index)).toEqual([2])
  expect(simulate([tower(0,0,15),tower(15,5)],0,0).rattles).toHaveLength(0)
})

test('overlapping shockwaves can topple a tower that only rattled on the first wave',()=>{
  const run=simulate(district(1),2,20*Math.PI/180)
  expect(run.falls.some(f=>f.cause==='wave' &&
    run.rattles.some(r=>r.index===f.index && r.at<f.at))).toBe(true)
  expect(simulate(district(1),2,20*Math.PI/180)).toEqual(run)
  expect(district(2)).not.toEqual(district(1))
})

test('the last impact can come from an earlier branch',()=>{
  const run=simulate(district(1),2,30*Math.PI/180)
  expect(run.last.end).toBeGreaterThan(run.falls.at(-1)!.end)
  expect(run.last.end).toBe(Math.max(...run.falls.map(f=>f.end)))
})

test('forks never score the same tower twice',()=>{
  for (let seed=1;seed<6;seed++) {
    const city=district(seed)
    for (let i=0;i<city.length;i++) {
      if (!city[i].outer) continue
      const {falls,score}=simulate(city,i,Math.PI*(i%8)/4)
      expect(new Set(falls.map(f=>f.index)).size).toBe(falls.length)
      expect(falls.every((f,j)=>f.end>f.at && (!j || f.at>=falls[j-1].at))).toBe(true)
      expect(score).toBe(falls.reduce((sum,f)=>sum+f.points,0))
    }
  }
})

test('a short tower breaks in two on contact and stays intact on a miss',()=>{
  const city=[tower(0),tower(10)]
  const [from,to]=simulate(city,0,0).falls
  expect(from.split?.parts).toHaveLength(1)
  expect(from.split?.at).toBe(to.at)
  expect(simulate(city,0,Math.PI).last.split).toBeUndefined()
})

test('a tall tower breaks into thirds and the two free sections diverge',()=>{
  const city=district(1)
  const start=9
  const run=simulate(city,start,0)
  const first=run.falls[0]
  const {at,parts}=first.split!
  expect(parts).toHaveLength(2)
  const [middle,top]=parts.map(part=>sectionPose(city[start],first,part,1))
  expect((middle.z-city[start].z)*(top.z-city[start].z)).toBeLessThan(0)
  expect(top.x).toBeCloseTo(first.tip.x)
  expect(top.z).toBeCloseTo(first.tip.z)
  expect(run.falls.some(f=>f.cause==='section' && f.at>at && f.at<first.end)).toBe(true)
  expect(run.falls.some(f=>f.cause==='section' && city[f.index].z<city[start].z-5)).toBe(true)
  expect(run.falls.some(f=>f.cause==='section' && city[f.index].z>city[start].z+5)).toBe(true)
})

test('every layout has one landmark, taller than all starters and ineligible for a push',()=>{
  for(let seed=1;seed<=50;seed++) {
    const city=district(seed)
    const sites=city.filter(t=>t.landmark)
    expect(sites).toHaveLength(1)
    expect(sites[0].height).toBeGreaterThan(Math.max(...city.filter(t=>!t.landmark).map(t=>t.height)))
    expect(()=>simulate(city,city.indexOf(sites[0]),0)).toThrow()
    expect(city[startingTower(city)].landmark).toBeFalsy()
  }
})

test('the landmark pays once and the finale slows down independently',()=>{
  const run=simulate(district(1),0,0)
  const special=run.landmark!
  expect(special.points).toBe(landmarkValue)
  expect(special.cause).toBe('section')
  expect(playback(run,special.at-.01).rate).toBe(1)
  expect(playback(run,special.at+.01).rate).toBeLessThan(1)
  expect(playback(run,special.end).special).toBe(true)
  expect(playback(run,special.end+.5).rate).toBe(1)
  expect(playback(run,run.last.end).rate).toBe(.25)
  const both=simulate([tower(0),{...tower(10,0,33),landmark:true}],0,0)
  expect(both.score).toBe(1000)
  expect(both.landmark).toBe(both.last)
  expect(playback(both,both.last.end)).toEqual({rate:.25,special:true})
})

test('a reachable shot can clear all remaining buildings in a city with parks',()=>{
  const city=district(413193)
  const run=simulate(city,0,Math.PI/2)
  expect(new Set(run.falls.map(f=>f.index)).size).toBe(city.length)
  expect(run.score).toBe(10560)
})

test('parks leave 28 edge starters and no interior tower can be pushed',()=>{
  for(const seed of [1,2,41,972,42719,393141,891242]) {
    const city=district(seed)
    expect(63-city.length).toBeGreaterThanOrEqual(4)
    expect(63-city.length).toBeLessThanOrEqual(6)
    expect(city.filter(t=>t.outer)).toHaveLength(28)
    expect(city[startingTower(city)].outer).toBe(true)
    expect(new Set(city.map(t=>t.tier)).size).toBe(4)
    city.forEach((t,i)=>{
      expect(t.outer).toBe(Math.round(Math.abs(t.x)/grid.step)===4 || Math.round(Math.abs(t.z)/grid.step)===3)
      if (!t.outer) expect(()=>simulate(city,i,0)).toThrow()
    })
    expect(district(seed)).toEqual(city)
  }
})

test('gold roofs and the landmark stay inside the perimeter and separated, including diagonals',()=>{
  for (let i=0;i<500;i++) {
    const city=district(i*7919%1_000_000)
    const gold=city.filter(t=>t.tier==='Gold')
    expect(gold).toHaveLength(5)
    expect(gold.some(t=>t.landmark)).toBe(true)
    for (const [j,t] of gold.entries()) {
      expect(t.outer).toBe(false)
      for (const other of gold.slice(0,j)) {
        const cols=Math.abs(Math.round(t.x/grid.step)-Math.round(other.x/grid.step))
        const rows=Math.abs(Math.round(t.z/grid.step)-Math.round(other.z/grid.step))
        expect(Math.max(cols,rows)).toBeGreaterThan(1)
        expect(Math.hypot(t.x-other.x,t.z-other.z)).toBeGreaterThan(tiers.Gold.radius)
      }
    }
  }
})

test('roof tiers set increasing radii independent of height',()=>{
  const hits=(Object.keys(tiers) as Tower['tier'][]).map(tier=>{
    // Probe separately so a strong wave cannot start a cascade between targets.
    const runs=[8,14,20].map(z=>simulate([{...tower(0,0,20),tier},tower(20,z)],0,0))
    return [runs[0].falls[0].radius,runs.filter(r=>r.rattles.length || r.last.cause==='wave').length]
  })
  expect(hits).toEqual([[0,0],[10,1],[16,2],[22,3]])
})

test('the original sixteen-bar backing track loops without clipping',()=>{
  const data=skylineLoop()
  expect(data).toHaveLength(musicRate*32)
  const peak=data.reduce((max,v)=>Math.max(max,Math.abs(v)),0)
  expect(peak).toBeGreaterThan(.1)
  expect(peak).toBeLessThan(1)
  expect(Math.abs(data[0]-data[data.length-1])).toBeLessThan(.04)
})

test('the city planner counts landings and separates simultaneous crashes',()=>{
  const beats=impactBeats([{end:1.55},{end:1.1},{end:1.1},{end:1.34}])
  expect(beats).toEqual([1.1,1.165,1.34,1.55])
  const burst=impactBeats(Array.from({length:10},()=>({end:1})))
  expect(burst.at(-1)).toBeLessThanOrEqual(1.32)
})

test('the city planner reserves the biggest reaction for clearing every tower',()=>{
  for (const total of [57,58,59]) {
    expect(reaction(0,total)).toBe('serious')
    expect(reaction(1,total)).toBe('shocked')
    expect(reaction(15,total)).toBe('furious')
    expect(reaction(34,total)).toBe('teary')
    expect(reaction(total-1,total)).toBe('sobbing')
    expect(reaction(total,total)).toBe('meltdown')
  }
  const shot=simulate(district(413193),0,Math.PI/2)
  const beats=impactBeats(shot.falls)
  expect(beats.at(-1)).toBeGreaterThanOrEqual(shot.last.end)
  expect(beats.at(-1)).toBeLessThan(shot.last.end+1.36)
})
