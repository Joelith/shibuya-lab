export const duels = ['shibuya', 'nara', 'sushi', 'curry', 'monkey', 'trials', 'flip', 'topple', 'metro', 'vending', 'drift'] as const
export type GameId = typeof duels[number] | 'torii'
export type Side = 0 | 1
export type Pair<T> = [T, T]
export type Player = { name: string; avatar: string }
export type Match = { pair: Pair<number>; game: GameId; seed: number }
export type Result = { scores: Pair<number>; points: Pair<number> }
export type Tour = {
  players: Player[]
  rounds: Match[][]
  results: Result[]
  first?: number
}

export const animals = ['🦊', '🐼', '🐯', '🐵', '🐸', '🐰', '🐨', '🐶']
export const circuit = (n: number) => n % 2 ? n : n - 1
export const solo = (game: GameId, first?:number) => game === 'topple' || (game === 'flip' && first !== undefined)
export const maxRounds = 21
export const roundOptions = (n: number) => Array.from({ length: Math.floor(maxRounds / circuit(n)) }, (_, i) => (i+1)*circuit(n))

export function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items]
  for (let i = copy.length-1; i > 0; i--) {
    const j = Math.floor(Math.random()*(i+1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

// A co-op allocation must cover everyone equally and leave room for duels.
// Even groups share a stop. Odd groups use the edges of a ring, two per person.
export function teamGames(n: number, rounds: number) {
  const games = rounds / circuit(n) * (n-1)
  const group = n % 2 ? 2 : 1
  return games < group*3 ? 0 : group * Math.ceil(games / (group * (duels.length + 1)))
}

export function fullTrip(n: number) {
  return roundOptions(n).find(k => {
    const team = teamGames(n,k)
    return team > 0 && k*Math.floor(n/2) - n*team/2 >= duels.length
  })!
}

export function schedule(n: number, rounds: number, teams: boolean): Match[][] {
  if (n < 2 || n > animals.length || !roundOptions(n).includes(rounds)) throw Error('Incomplete circuit')
  const size = circuit(n)
  const order = shuffle(Array.from({length:n}, (_,i) => i))
  const ring = n % 2 ? [...order, -1] : [...order]
  const stops: Match[][] = []
  const usage = new Map<GameId, number>()
  const history = new Map<string, Set<GameId>>()
  const teamCount = teams ? teamGames(n, rounds) : 0
  const groups = teamCount / (n % 2 ? 2 : 1)
  const teamStops = Array.from({length:groups}, (_,i) => Math.floor((i+.5)*rounds/groups))

  for (let r = 0; r < rounds; r++) {
    const matches: Match[] = []
    const pass = Math.floor(r / size)
    for (let i = 0; i < ring.length/2; i++) {
      const a = ring[i], b = ring[ring.length-1-i]
      if (a < 0 || b < 0) continue
      // Orient the complete graph cyclically. Reverse seats on return trips.
      const gap = (order.indexOf(b)-order.indexOf(a)+n)%n
      const lead = gap < n/2 || (gap === n/2 && order.indexOf(a) < n/2)
      const pair: Pair<number> = lead !== Boolean(pass%2) ? [a,b] : [b,a]
      const team = n%2 ? teamStops.some(t => Math.floor(t/size) === pass) && Math.min(gap,n-gap) === 1
        : teamStops.includes(r)
      let game: GameId = 'torii'
      if (!team) {
        const key = [a,b].sort().join('-')
        const played = history.get(key) ?? new Set<GameId>()
        if (played.size === duels.length) played.clear()
        const choices = shuffle(duels).filter(g => !played.has(g))
        game = choices.sort((x,y) => (usage.get(x) ?? 0) - (usage.get(y) ?? 0))[0]
        played.add(game)
        history.set(key, played)
        usage.set(game, (usage.get(game) ?? 0)+1)
      }
      matches.push({pair, game, seed: Math.floor(Math.random()*2147483647)})
    }
    stops.push(shuffle(matches))
    ring.splice(1, 0, ring.pop()!)
  }
  return stops
}

export function flipScore(hits: string[]) {
  return hits.reduce((sum, hit) => sum + (hit === 'Perfect' ? 11 : hit === 'Good' ? 10 : 0), 0)
}

export function record(tour: Tour, scores: Pair<number>, winner?: number | null): Tour {
  const match = tour.rounds.flat()[tour.results.length]
  if (!match) return tour
  if (solo(match.game,tour.first)) {
    if (tour.first === undefined) return {...tour, first: scores[0]}
    scores = [tour.first, scores[0]]
  }
  const [a,b] = scores
  const side = winner === undefined ? (a === b ? null : a > b ? 0 : 1) : winner
  const team = a >= 10 ? 2 : a > 0 ? 1 : 0
  const points: Pair<number> = match.game === 'torii' ? [team,team] :
    side === null ? [1,1] : side === 0 ? [2,0] : [0,2]
  return {...tour, first: undefined, results: [...tour.results, {scores, points}]}
}

export function standings(tour: Tour) {
  const rows = tour.players.map((player,id) => ({...player, id, played:0, wins:0, points:0, rank:0}))
  const games = tour.rounds.flat()
  tour.results.forEach(({points},i) => games[i].pair.forEach((id,side) => {
    rows[id].played++
    rows[id].points += points[side]
    if (points[side] > points[1-side]) rows[id].wins++
  }))
  rows.sort((a,b) => b.points-a.points || b.wins-a.wins)
  rows.forEach((row,i) => {
    const prev = rows[i-1]
    row.rank = prev && prev.points === row.points && prev.wins === row.wins ? prev.rank : i+1
  })
  return rows
}
