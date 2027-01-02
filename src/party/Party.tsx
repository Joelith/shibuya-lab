import { useEffect, useRef, useState, type ReactElement } from 'react'
import { ArrowRight, Crown, Grid2X2, Play, Shuffle, Tickets, TrainFront, Trophy } from 'lucide-react'
import { PartyContext, type PartyMatch } from './context'
import { RailMap, station } from './RailMap'
import { animals, circuit, duels, fullTrip, record, roundOptions, schedule, shuffle, solo, standings, teamGames,
  type GameId, type Tour, type Player, type Match, type Result } from './tour'
import './party.css'

type Game = { id: GameId; title: string; image: string }
type Props = {
  games: readonly Game[]
  play: (game: GameId, back: () => void) => ReactElement
  leave: () => void
}
const rules: Record<GameId, string> = {
  shibuya: 'P1 runs first. P2 stomps. Swap roles after 60 seconds.',
  nara: 'P1 uses the arrows. P2 uses WASD. Keep the biscuit longest.',
  sushi: 'P1 moves with A/D and grabs with S. P2 uses ←/→ and grabs with ↑.',
  curry: 'P1 taps A/S/D. P2 taps ←/↓/→. Most curry eaten wins, then perfect hits.',
  monkey: 'P1 uses WASD and Space. P2 uses the arrows and Enter.',
  trials: 'Take turns with the mouse. Highest total wins, with a shoot-off for ties.',
  torii: 'P1 uses A/D and P2 uses ←/→. Deliver 1–9 bags for 1 point each or 10+ for 2 each.',
  flip: 'Flip Chicken · P1 uses Q and WASD. P2 uses Enter and arrows. Land or risk another rotation at each of five temples.',
  drift: 'Take turns. Hold ← or → for 0.2 seconds to drift. Release to bank. Chase the first driver’s ghost, then swap order for round two. Highest combined score wins.',
  metro: 'P1 uses A/S/D and P2 uses ←/↓/→ to switch lines, reverse and board. Reach the most destinations in 90 seconds.',
  vending: 'Move with A/D (P1) or ←/→ (P2). Catch drinks automatically, dodge bird poo and score the most points in 45 seconds.',
  topple: 'One push each from the edge. The observation tower is worth 1,000. Highest score wins.',
}

const key = 'japan-lab.party.v1'
function load(): Tour | null {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? 'null') as Tour | null
    if (data && Array.isArray(data.players) && data.players.length>=2 && data.players.length<=animals.length &&
      roundOptions(data.players.length).includes(data.rounds.length) &&
      data.rounds.every(row => row.length === Math.floor(data.players.length/2) &&
        row.every(m => rules[m.game] && m.pair.every(i => data.players[i]))) &&
      Array.isArray(data.results) && data.results.length <= data.rounds.flat().length) return data
  } catch { /* Storage can be blocked. */ }
  return null
}

function Setup({previous, start}: {previous: Tour | null; start: (tour: Tour) => void}) {
  const [n, setCount] = useState(previous?.players.length ?? 4)
  const [names, setNames] = useState(animals.map((_,i) => previous?.players[i]?.name ?? ''))
  const [avatars, setAvatars] = useState(() => shuffle(animals))
  const [rounds, setRounds] = useState(previous?.rounds.length ?? circuit(n))
  const [teams, setTeams] = useState(!previous || !teamGames(n,rounds) || previous.rounds.flat().some(m=>m.game==='torii'))
  const roster = names.slice(0,n).map((name,i) => ({name:name.trim() || 'Player '+(i+1),avatar:avatars[i]}))
  const duplicates = new Set(roster.map(p => p.name.toLowerCase())).size !== n
  const repeats = rounds/circuit(n)
  const coop = teamGames(n,rounds)
  const matches = rounds*Math.floor(n/2)
  const allGames = fullTrip(n)
  return <div className="pt-grid">
    <div className="pt-poster">
      <RailMap players={roster} count={rounds} round={-1} travelling={false}/>
      <div className="pt-sign"><small>新幹線　 /　 JAPAN LAB</small><h1>Party Express</h1>
        <p>Kagoshima <ArrowRight/> Sapporo</p>
      </div>
    </div>
    <form className="pt-card pt-setup" onSubmit={e => {
      e.preventDefault()
      if (!duplicates) start({players:roster,rounds:schedule(n,rounds,teams),results:[]})
    }}>
      <div className="pt-heading"><h2>All aboard!</h2><Tickets/></div>
      <div className="pt-fields">
        <label>Players<select value={n} onChange={e => {
          const count = Number(e.target.value)
          setCount(count)
          setRounds(count===2 ? 5 : circuit(count))
        }}>{animals.slice(1).map((_,i) => <option key={i}>{i+2}</option>)}</select></label>
        <label>Rounds<select value={rounds} onChange={e => setRounds(Number(e.target.value))}>
          {roundOptions(n).map(k => <option key={k} value={k}>{k} {k===1?'stop':'stops'}</option>)}
        </select></label>
      </div>
      <p>{matches} {matches===1?'match':'matches'} · {repeats*(n-1)} per player · Each pair meets {repeats}×
        {n%2===1 && <><br/>One player rests at each stop. Everyone rests {repeats}×.</>}</p>
      <div className="pt-heading"><strong>Passengers</strong>
        <button type="button" onClick={() => setAvatars(shuffle(animals))}><Shuffle/>Shuffle avatars</button>
      </div>
      <div className="pt-roster">{roster.map((p,i) => <label key={i}><span>{p.avatar}</span>
        <input value={names[i]} maxLength={12} placeholder={'Player '+(i+1)} aria-label={'Player '+(i+1)}
          onChange={e => setNames(names.map((v,j) => i===j ? e.target.value : v))}/>
      </label>)}</div>
      {duplicates && <p role="alert">Give each passenger a different name.</p>}
      {coop>0 && <label className="pt-check"><input type="checkbox" checked={teams} onChange={e => setTeams(e.target.checked)}/>
        Include Torii Tumble · {coop} co-op {coop===1?'match':'matches'} each</label>}
      {(rounds<allGames || !teams) && <button className="pt-all" type="button" onClick={() => {setRounds(allGames); setTeams(true)}}>
        Play all {duels.length+1} games · {allGames} stops <ArrowRight/>
      </button>}
      <p>Win 2 points or draw for 1. Most points wins the trip. Wins break ties, then the title is shared.</p>
      <button className="pt-go" disabled={duplicates}>Start party <ArrowRight/></button>
    </form>
  </div>
}

function Board({tour}: {tour: Tour}) {
  return <div className="pt-card pt-board">
    <div className="pt-heading"><h2>Leaderboard</h2><Trophy/></div>
    <div className="pt-row"><span>#</span><span>Passenger</span><span>Played</span><span>Wins</span><span>Pts</span></div>
    {standings(tour).map(p => <div key={p.id} className={'pt-row'+(p.rank===1 && p.points>0?' pt-lead':'')}>
      <span>{p.rank}</span><b><span>{p.avatar}</span>{p.name}</b><span>{p.played}</span><span>{p.wins}</span><strong>{p.points}</strong>
    </div>)}
  </div>
}

function Ticket({match, game, players, result, current, first, launch}: {
  match: Match; game: Game; players: Player[]; result?: Result; current: boolean; first?: number; launch: () => void
}) {
  const [a,b] = match.pair.map(i => players[i])
  const coop = game.id === 'torii'
  const unit = game.id==='nara'?'s':game.id==='curry'?'g':''
  const format = (v:number) => (game.id==='nara'?v.toFixed(2):v)+unit
  return <div className={'pt-ticket'+(current?' pt-now':'')}>
    <div className="pt-pair"><img src={game.image} alt=""/>
      <div><small>{game.title} · {coop?'Co-op':solo(game.id,first)?'Score chase':(game.id==='trials'||game.id==='drift')?'Pass & play':'Versus'}</small>
        <strong>{a.avatar} {a.name} <i>{coop?'+':'vs'}</i> {b.avatar} {b.name}</strong></div>
    </div>
    {result && <div className="pt-outcome">{coop ? result.scores[0]+' bags' : result.scores.map(format).join(' – ')}
      <b>{result.points[0]===result.points[1] ? 'Both +'+result.points[0] : (result.points[0] ? a.name : b.name)+' +2'}</b>
    </div>}
    {current && <>
      <p>{game.id==='flip' && first!==undefined ? 'Finish the saved attempt with Space, arrow, Space.' : rules[game.id].replace(/P[12]/g, side => side==='P1' ? a.name : b.name)}</p>
      <button className="pt-go" onClick={launch}><Play fill="currentColor"/>
        {solo(game.id,first) ? first===undefined ? a.name+' goes first' : b.name+' to beat '+first : 'Play match'}
      </button>
    </>}
  </div>
}

export default function Party({games, play, leave}: Props) {
  const page = useRef<HTMLElement>(null)
  const [tour, setTour] = useState(load)
  const [setup, setSetup] = useState(!tour)
  const [round, go] = useState(() => tour ? Math.min(tour.rounds.length-1,Math.floor(tour.results.length/tour.rounds[0].length)) : 0)
  const [travelling, travel] = useState(false)
  const [active, setActive] = useState<(PartyMatch & {game:GameId}) | null>(null)
  const [saved, setSaved] = useState(true)
  const [confirm, ask] = useState(false)
  useEffect(() => {
    page.current?.scrollTo(0,0)
  },[setup,round])
  function clearParty() {
    try { localStorage.removeItem(key) } catch { setSaved(false) }
    setTour(null)
    setSetup(true)
    ask(false)
    travel(false)
  }
  useEffect(() => {
    if (!travelling) return
    const timer = window.setTimeout(() => travel(false), 1850)
    return () => clearTimeout(timer)
  },[travelling])
  function save(value: Tour) {
    setTour(value)
    try { localStorage.setItem(key,JSON.stringify(value)); setSaved(true) } catch { setSaved(false) }
  }
  function depart(next: number) {
    ask(false)
    go(next)
    travel(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  }
  function start(value: Tour) {
    save(value)
    setSetup(false)
    depart(0)
  }
  function launch(m: Match) {
    if (!tour) return
    ask(false)
    const [a,b] = m.pair
    let finished = false
    setActive({
      avatars:[tour.players[a].avatar,tour.players[b].avatar],
      game:m.game, names:[tour.players[a].name,tour.players[b].name], seed:m.seed, turn:tour.first===undefined ? 0 : 1,
      back: () => setActive(null),
      finish(scores,winner) {
        if (finished) return
        finished = true
        save(record(tour,scores,winner))
      }
    })
  }
  function trip(t: Tour) {
    const {players, rounds, results} = t
    const count = rounds.length
    const matches = rounds[round]
    const offset = round*matches.length
    const done = results.length === offset+matches.length
    const final = done && round===count-1
    const rest = players.find((_,i) => matches.every(m => !m.pair.includes(i)))
    const [city,jp] = station(count,round)
    const leaders = standings(t).filter(p => p.rank===1)
    return <div className="pt-grid">
      <div className="pt-left">
        <div className="pt-route">
          <div className="pt-station"><TrainFront/><b>{travelling?'Next stop · ':''}{city}</b><span lang="ja">{jp}</span><small>Stop {round+1} / {count}</small></div>
          <RailMap key={round} players={players} count={count} round={round} travelling={travelling}/>
        </div>
        {travelling && <button className="pt-skip" onClick={() => travel(false)}>Skip ride <ArrowRight/></button>}
      </div>
      <div className="pt-right">
        {final && <div className="pt-award">
          <Crown fill="#ffce50"/><small>{leaders.length===1?'Party champion':'Joint champions'} · 優勝</small>
          <h1>{leaders.map(p => p.avatar+' '+p.name).join(' & ')}</h1>
          <strong>{leaders[0].points} {leaders[0].points===1?'point':'points'} · {leaders[0].wins} {leaders[0].wins===1?'win':'wins'}</strong>
        </div>}
        {final && <Board tour={t}/>}
        {!travelling && <div className="pt-card pt-games">
          <div className="pt-heading"><h2>{final?'Final stop':done?'Stop complete':'Match line-up'}</h2>
            {rest && <small>{rest.avatar} {rest.name} rests</small>}
          </div>
          {matches.map((m,i) => <Ticket key={i} match={m} game={games.find(g => g.id===m.game)!}
            players={players} result={results[offset+i]} first={t.first} current={results.length===offset+i} launch={() => launch(m)}/>)}
          {done && !final && <button className="pt-go" onClick={() => depart(round+1)}>Next stop · {station(count,round+1)[0]} <ArrowRight/></button>}
        </div>}
        {!final && <Board tour={t}/>}
        {final && <>
          <button className="pt-go" onClick={() => {ask(false); setSetup(true)}}>Play again <ArrowRight/></button>
          {count>1 && <details className="pt-card"><summary>Earlier stops</summary>
            {rounds.slice(0,-1).map((row,r) => <div key={r}><h3>{station(count,r)[0]}</h3>
              {row.map((m,i) => <Ticket key={i} match={m} game={games.find(g => g.id===m.game)!}
                players={players} result={results[r*row.length+i]} current={false} launch={() => {}}/>)}
            </div>)}
          </details>}
        </>}
      </div>
    </div>
  }
  if (active && tour) return <PartyContext.Provider value={active}>
    {play(active.game,active.back)}
  </PartyContext.Provider>
  return <main className="menu pt" ref={page}>
    <div className="mast">
      <button onClick={leave}><Grid2X2/>Japan Lab</button>
      <div className="pt-brand"><TrainFront/> Party Mode</div>
      {tour ? <button onClick={() => {
        if (setup) setSetup(false)
        else ask(!confirm)
      }}>{setup?'Resume party':confirm?'Cancel':'New party'}</button> : <span/>}
    </div>
    {!saved && <p role="alert">Browser storage is unavailable. Stay in Party Mode to keep your scores.</p>}
    {confirm && <div className="pt-confirm">End this trip and clear the saved scores?
      <button onClick={() => {ask(false); setSetup(true)}}>Keep names for a new trip <ArrowRight/></button>
      <button onClick={clearParty}>Clear party</button>
    </div>}
    {setup || !tour ? <Setup previous={tour} start={start}/> : trip(tour)}
  </main>
}
