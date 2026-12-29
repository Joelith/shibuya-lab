import { describe, expect, test } from 'bun:test'
import { circuit, duels, flipScore, fullTrip, record, roundOptions, schedule, standings, teamGames, type GameId, type Tour } from '../src/party/tour'
import { itinerary } from '../src/party/RailMap'

describe('Party Express', () => {
  for (let n=2; n<=8; n++) test(n+' players at every available trip length', () => {
    for (const count of roundOptions(n)) for (const teams of [true,false]) {
      const stops = itinerary(count)
      expect(new Set(stops).size).toBe(count)
      const rounds = schedule(n,count,teams)
      const repeats = count/circuit(n)
      const pairs = new Map<string,number>()
      const byPlayer = Array.from({length:n},() => ({first:0,second:0,team:0}))
      for (const row of rounds) {
        expect(row.length).toBe(Math.floor(n/2))
        expect(new Set(row.flatMap(m=>m.pair)).size).toBe(row.length*2)
        for (const m of row) {
          const [a,b] = m.pair
          const key = [a,b].sort().join('-')
          pairs.set(key,(pairs.get(key)??0)+1)
          byPlayer[a].first++
          byPlayer[b].second++
          if (m.game==='torii') {
            byPlayer[a].team++
            byPlayer[b].team++
          }
        }
      }
      expect(pairs.size).toBe(n*(n-1)/2)
      for (const num of pairs.values()) expect(num).toBe(repeats)
      for (const p of byPlayer) {
        expect(p.team).toBe(teams ? teamGames(n,count) : 0)
        expect(Math.abs(p.first-p.second)).toBeLessThanOrEqual(1)
        expect(p.first+p.second-p.team).toBeGreaterThan(0)
      }
    }
  })
  test('the full trip includes every game for every party size', () => {
    for (let n=2; n<=8; n++) {
      const games = schedule(n,fullTrip(n),true).flat().map(m=>m.game)
      expect(new Set(games)).toEqual(new Set([...duels,'torii']))
    }
  })
  test('each duel comes up before a repeat on a two-player trip', () => {
    const games = schedule(2,duels.length+1,true).flat().map(m=>m.game)
    expect(new Set(games)).toEqual(new Set([...duels,'torii']))
    expect(() => schedule(5,6,true)).toThrow()
  })

  const trip = (...games: GameId[]): Tour => ({
    players:['A','B'].map(name=>({name,avatar:name})),
    rounds:games.map(game=>[{game,pair:[0,1],seed:42}]), results:[]
  })
  test('turn handovers survive saving, including zero scores', () => {
    for (const half of [record(trip('topple'),[0,0]), {...trip('flip'),first:0}]) {
      expect(half.results.length).toBe(0)
      const full = record(JSON.parse(JSON.stringify(half)),[11,0])
      expect(full.results).toEqual([{scores:[0,11],points:[0,2]}])
      expect(standings(full)[0].name).toBe('B')
      expect(record(full,[50,0])).toBe(full)
    }
    expect(record(trip('flip'),[100,250]).results).toEqual([{scores:[100,250],points:[0,2]}])
    expect(flipScore(['Perfect','Good','Miss'])).toBe(21)
    expect(flipScore(['Good','Good','Good'])).toBeGreaterThan(flipScore(['Perfect','Perfect']))
  })
  test('shared points, draws and in-game tiebreaks', () => {
    let t = trip('torii','torii','torii','sushi','trials','curry')
    for (const n of [0,4,12]) t = record(t,[n,n])
    t = record(t,[-30,-30])
    expect(standings(t).map(r=>[r.rank,r.points,r.wins])).toEqual([[1,4,0],[1,4,0]])
    t = record(t,[20,20],1)
    expect(standings(t)[0].id).toBe(1)
    t = record(t,[1000,1000],0)
    expect(standings(t).map(r=>[r.rank,r.points,r.wins])).toEqual([[1,6,1],[1,6,1]])
  })
})
