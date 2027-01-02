import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { PartyContext } from '../src/party/context'
import { duels, record } from '../src/party/tour'
import { Vending } from '../src/vending/Vending'
import { defaults, pace, reach, Round, width, type Drop, type Kind } from '../src/vending/round'

const idle = new Set<string>()
const drop = (x:number, land:number, kind:Kind='soda'):Drop=>({x,land,kind,start:0,spin:0})

test('hands cross, stop at the edges and catch simultaneously even across a slow frame',()=>{
  const round = new Round()
  round.drops = [drop(423,.1),drop(857,.1,'gold'),drop(1144,.8,'ramune'),drop(136,.8,'poo')]
  const hits = round.advance(1,new Set(['KeyD','ArrowLeft']))
  expect(hits.map(h=>h.side)).toEqual([0,1,0,1])
  expect(round.scores).toEqual([30,25])
  expect(round.hands).toEqual([width-reach,reach])
  expect(round.winner).toBe(0)
  expect(round.advance(1,idle)).toEqual([])
})

test('nearest palm wins once, dead heats alternate and misses cost nothing',()=>{
  const r = new Round(defaults,0)
  r.hands = [600,680]
  r.drops = [drop(665,.1),drop(620,.2,'poo'),drop(640,.3,'gold'),drop(640,.4,'gold'),drop(900,.5)]
  expect(r.advance(.5,idle).map(h=>h.side)).toEqual([1,0,0,1])
  expect(r.scores).toEqual([25,60])
  expect(r.misses.length).toBe(1)
  expect(r.caught[0].poo).toBe(1)
})

test('the rush accelerates continuously, with more drops and sub-quarter-second final drinks',()=>{
  const r = new Round(defaults,42)
  for (let i=1; i<=100; i++) expect(pace(i/100)).toBeGreaterThan(pace((i-1)/100))
  expect(r.drops.filter(d=>d.land>40).length).toBeGreaterThan(8*r.drops.filter(d=>d.land<=5).length)
  const last = r.drops.filter(d=>d.kind!=='poo').at(-1)!
  expect(last.land).toBeGreaterThan(44.85)
  expect(last.land-last.start).toBeLessThan(.25)
  expect(r.drops.every(d=>d.start>0 && d.land<=45)).toBe(true)
  const slow = new Round({...defaults,speed:60,birds:0},42)
  expect(slow.drops.length).toBeLessThan(r.drops.length)
  expect(slow.drops.some(d=>d.kind==='poo')).toBe(false)
})

test('visible items and scores follow the same seeded schedule at different frame rates',()=>{
  const r = new Round(defaults,246)
  const fast = new Round(defaults,246)
  while (!r.done) {
    r.advance(.031,idle)
    expect(r.airborne).toEqual(r.drops.filter(d=>d.start<=r.time && d.land>r.time))
  }
  fast.advance(48,idle)
  expect(fast.scores).toEqual(r.scores)
  expect(fast.caught).toEqual(r.caught)
  expect(fast.time).toBe(45)
  expect(fast.advance(3,new Set(['KeyA']))).toEqual([])
  expect(fast.hands).toEqual([320,960])
})

test('solo setup shows both key pairs and party setup uses the assigned names and fixed settings',()=>{
  const ready = renderToStaticMarkup(<Vending/>)
  for (const label of ['Player 1','Player 2','>A<','>D<','>←<','>→<','Game settings']) expect(ready).toContain(label)
  const party = renderToStaticMarkup(<PartyContext.Provider value={{names:['Fox','Bear'],seed:5,turn:0,back(){},finish(){}}}>
    <Vending/>
  </PartyContext.Provider>)
  expect(party).toContain('Fox')
  expect(party).toContain('Bear')
  expect(party).not.toContain('Game settings')
  expect(duels).toContain('vending')
  const result = record({players:[{name:'Fox',avatar:''},{name:'Bear',avatar:''}],rounds:[[{pair:[0,1],game:'vending',seed:5}]],results:[]},[-5,0])
  expect(result.results[0].points).toEqual([0,2])
})
