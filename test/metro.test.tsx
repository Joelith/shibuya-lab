import { MetroMap } from '../src/metro/Map'
import { PartyContext } from '../src/party/context'
import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { Metro } from '../src/metro/Metro'
import { letters, routes, track, directionAt, distance, linesAt, stops, ride, type Station } from '../src/metro/network'
import { Race, chooseTarget, interval, platform, services, travel, type Rider } from '../src/metro/race'

const fixed = () => 0
const ginza = ():Rider => ({stop:'Ginza',line:'G',dir:1,score:0})
const waiting = (stop: Station): Rider => ({stop,line:linesAt(stop)[0],dir:1,score:0})

test('the map is connected and all starting pairs have a distant target',()=>{
  for (const a of stops) for (const b of stops) {
    expect(Number.isFinite(distance(a,b))).toBe(true)
    const target = chooseTarget([waiting(a),waiting(b)],fixed)
    expect(Math.min(distance(target,a),distance(target,b))).toBeGreaterThanOrEqual(4)
  }
  const race = new Race(fixed)
  expect(distance(race.players[0].stop,race.players[1].stop)).toBeGreaterThanOrEqual(3)
})

test('services travel 1, 3 or 5 stops in either direction without wrapping',()=>{
  expect(services.map(s=>s.count)).toEqual([1,3,5])
  for (const line of letters) {
    const list = routes[line].stops
    for (const [i,origin] of list.entries()) for (const dir of [-1,1] as const) {
      if (dir!==directionAt(origin,line,dir)) continue
      for (const {count} of services) {
        const n = Math.min(count,dir===1 ? list.length-1-i : i)
        expect(ride(origin,line,dir,count)).toEqual({count:n,stop:list[i+n*dir]})
      }
    }
  }
})

test('switching platforms returns to the same running timetable',()=>{
  const race = new Race(fixed)
  race.players = [ginza(),ginza()]
  expect(race.train(0)).toEqual(race.train(1))
  for (const line of ['H','M','G']) {
    expect(race.act(0,'Line')).toBe(true)
    expect(race.players[0].line).toBe(line)
    race.advance(.6)
  }
  expect(race.train(0)).toEqual(race.train(1))
  expect(race.act(1,'Reverse')).toBe(true)
  expect(race.players[1].dir).toBe(-1)
  expect(race.train(1)).not.toEqual(race.train(0))
})

test('only stationary trains accept passengers and each service takes the same time',()=>{
  const race = new Race(fixed)
  race.players[0] = waiting('Ogikubo')
  expect(race.act(0,'Board')).toBe(false)
  expect(race.act(0,'Line')).toBe(false)
  expect(race.act(0,'Reverse')).toBe(false)
  const seen = new Set<number>()
  for (let slot=0;slot<3;slot++) {
    race.players[0] = waiting('Ogikubo')
    race.advance(slot*interval+1-race.time)
    const train = race.train(0)
    seen.add(train.service)
    expect(race.act(0,'Board')).toBe(true)
    expect(race.act(0,'Board')).toBe(false)
    expect(race.act(0,'Reverse')).toBe(false)
    race.advance(travel-.01)
    expect(race.players[0].stop).toBe('Ogikubo')
    race.advance(.02)
    expect(race.players[0].stop).toBe(train.landing.stop)
    race.advance(.3)
    race.players[0] = waiting('Ogikubo')
    expect(race.train(0).state).toBe('Departing')
    expect(race.act(0,'Board')).toBe(false)
  }
  expect(seen.size).toBe(3)
})

test('a late boarding retains the advertised stop count while the next train arrives',()=>{
  const race = new Race(fixed)
  race.players[0] = waiting('Ogikubo')
  race.advance(2.3)
  const boarded = race.train(0)
  expect(race.act(0,'Board')).toBe(true)
  race.advance(1.2)
  expect(platform(race.players[0],race.time,race.seed).service).toBe(boarded.next)
  expect(race.players[0].trip?.count).toBe(boarded.landing.count)
})

test('overshooting gives no point and a terminus automatically reverses direction',()=>{
  const race = new Race(fixed)
  race.players[0] = ginza()
  race.target = 'Kanda'
  race.advance(1)
  for (let i=0;i<2 && race.train(0).service!==2;i++) race.advance(interval)
  expect(race.act(0,'Board')).toBe(true)
  race.advance(travel)
  expect(race.players[0]).toMatchObject({stop:'Asakusa',dir:-1,score:0})
  expect(race.target).toBe('Kanda')
})

function finish(a:number,b:number) {
  const race = new Race(fixed)
  race.target = 'Kanda'
  race.players = [a,b].map(at=>({...ginza(),stop:'Nihombashi',trip:{at,end:'Kanda',service:0,count:1}})) as [Rider,Rider]
  return race
}

test('first arrival wins even in a delayed frame, exact ties share the point',()=>{
  for(const [a,b,expected] of [[2,3,[1,0]],[3,2,[0,1]],[2,2,[1,1]]] as const) {
    const race = finish(a,b)
    race.advance(4)
    expect(race.scores).toEqual(expected)
    expect(race.last?.at).toBe(2)
    expect(distance('Kanda',race.target)).toBeGreaterThanOrEqual(4)
    if (a!==b) expect(distance('Nihombashi',race.target)).toBeGreaterThanOrEqual(4)
  }
})

test('the buzzer includes arrivals at 90 seconds, freezes later rides and rejects inputs',()=>{
  const race = finish(90,90.01)
  race.advance(91)
  expect(race.done).toBe(true)
  expect(race.time).toBe(90)
  expect(race.scores).toEqual([1,0])
  expect(race.act(0,'Reverse')).toBe(false)
  race.advance(2)
  expect(race.players[1].stop).toBe('Nihombashi')
})

test('lobby renders the shared map and both sets of controls',()=>{
  const html = renderToStaticMarkup(<Metro/>)
  expect(html).toContain('Start race')
  expect(html).toContain('Tokyo network')
  for (const name of ['Player 1 Board','Player 2 Board','A','S','D','←','↓','→']) expect(html).toContain(name)
})

test('route previews follow bends in either direction and stop at the landing station',()=>{
  expect(track('G','Shimbashi','Nihombashi')).toBe('421,560 454,560 534,480 621,393 621,311')
  expect(track('G','Nihombashi','Shimbashi')).toBe('621,311 621,393 534,480 454,560 421,560')
  for(const line of letters) {
    const list = routes[line].stops
    const a = list[0], b = list[list.length-1]
    const red = track(line,a,b,-8)
    expect(red.split(' ').reverse().join(' ')).toBe(track(line,b,a,-8))
    expect(red).not.toEqual(track(line,b,a,8))
    expect(red).not.toContain('NaN')
  }
})

test('both players have distinct portraits and trails at the same station',()=>{
  const map = <MetroMap a="Ginza" b="Ginza" lineA="G" lineB="G" landingA="Shibuya" landingB="Shibuya" target="Ueno"/>
  const html = renderToStaticMarkup(map)
  expect(html.match(/class="md-marker"/g)).toHaveLength(2)
  expect(html.match(/<image /g)).toHaveLength(2)
  expect(html).toContain('md-dashes')
  expect(html).toContain('md-dots')
  const party = renderToStaticMarkup(<PartyContext.Provider value={{names:['A','B'],avatars:['🐯','🐼'],turn:0,seed:1,finish:()=>{},back:()=>{}}}>{map}</PartyContext.Provider>)
  expect(party).toContain('🐯')
  expect(party).toContain('🐼')
  expect(party).not.toContain('<image ')
})
