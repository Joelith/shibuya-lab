import { PartyFinish, useParty } from '../party/context'
import { useEffect, useReducer, useRef, useState, type ReactElement } from 'react'
import RAPIER from '@dimforge/rapier3d-compat'
import {
  ArrowRight, ChevronsRight, Flag, LayoutGrid, Moon, Pause, PawPrint, PersonStanding,
  Snowflake, Volleyball, Volume2, VolumeX, Waves,
} from 'lucide-react'
import { TICKS_PER_SECOND } from '../physics'
import { IMPACT } from '../stomp'
import { Game } from './game'
import { powers } from './match'
import './kaiju.css'

const icons = [PawPrint, Snowflake, Volleyball, Moon, ChevronsRight, Waves]

function Briefing({ game }: { game: Game }): ReactElement {
  const party = useParty()
  const [a, b] = game.scores
  const result = game.phase === 'result'
  const swap = game.phase === 'swap'
  const paused = game.phase === 'paused'
  const player = !result && game.scores.length ? 2 : 1
  const headline = result ? (a === b ? 'Draw!' : (party?.names[a > b ? 0 : 1] ?? 'Player ' + (a > b ? 1 : 2)) + ' wins!') :
    swap ? 'Swap sides' : paused ? 'Paused' : <>Kaiju <em>Crossing</em></>
  return <div className="kc-lobby">
    <div className="kc-card">
      <div className="kc-location"><i/> Shibuya · Tokyo <span lang="ja">渋谷</span></div>
      <h1>{headline}</h1>
      <div className="kc-sub">{result ? 'Final commuter scores' : swap ? 'Player 1 scored ' + a + ' points. Player 2, beat that score!' :
        'Two 60-second rounds. Swap roles. Highest commuter score wins.'}</div>
      {result ? <div className="kc-roles">
        {game.scores.map((score, i) => <div key={i}><strong>{party?.names[i] ?? 'Player ' + (i+1)}</strong><b>{score} pts</b></div>)}
      </div> : <>
        <div className="kc-roles">
          <div>
            <strong><PersonStanding/> {party?.names[player-1] ?? 'P'+player} · Commuter</strong>
            <p>Run to the yellow flag. Dodge the foot and jump over its shockwave.</p>
            <div><kbd>WASD</kbd> Move　<kbd>Shift</kbd> Sprint　<kbd>Space</kbd> Jump</div>
          </div>
          <div>
            <strong><PawPrint/> {party?.names[2-player] ?? 'P'+(3-player)} · Kaiju</strong>
            <p>Click ahead of the runner to stomp. Stack powers to throw them off course.</p>
            <div><kbd>Mouse</kbd> Aim &amp; stomp　<kbd>1–5</kbd> Powers</div>
          </div>
        </div>
        <div className="kc-rules">
          <span><b>+100</b> crossing</span><span><b>+50</b> no collisions</span>
          <span><b>+25</b> wave jump</span><span><b>−25</b> stomp resets streak</span>
        </div>
        <div className="kc-hint">Build up to 2× points for crossings. Kaiju powers recharge twice as fast in the last 10 seconds.</div>
      </>}
      {party && result ? <PartyFinish className="kc-start" scores={[a,b]}/> : <button className="kc-start" onClick={() => game.start()}>
        {paused ? 'Resume' : result ? 'Rematch' : swap ? 'Start round 2' : 'Start round 1'} <ArrowRight/>
      </button>}
    </div>
  </div>
}

function Markers({ game }: { game: Game }): ReactElement {
  const { round, aim } = game
  const { runner, sim } = round
  const warning = sim.stompTime < IMPACT
  const ring = game.marker(runner, 1.18)
  const tagOffset = Math.max(ring.height, ring.top - game.marker(runner, 0, Math.min(6.5, runner.y + 1.5)).top + 5)
  const tagBelow = ring.top < tagOffset + 32
  return <div className="kc-markers" aria-hidden="true">
    <div className="kc-goal" style={game.marker(round.goal, 2.75)}><span><Flag fill="currentColor"/> GO</span></div>
    {warning && <div className="kc-danger" style={game.marker(sim.stompAt, 7.7)}>
      <i style={{ transform: 'scale(' + (1 - sim.stompTime / IMPACT) + ')' }}/>
    </div>}
    {aim && game.phase === 'play' && !warning && <div className={'kc-aim' + (round.cooldown[0] ? ' spent' : '')}
      style={game.marker(aim, 7.7)}/>}
    <div className="kc-player" style={ring}>
      <span className={tagBelow ? 'below' : ''} style={tagBelow ? undefined : { bottom: 'calc(50% + ' + tagOffset + 'px)' }}>
        {round.down ? 'DOWN' : 'P' + (game.scores.length + 1)}
      </span>
    </div>
    {game.count > 0 && <div className="kc-count">{game.count}</div>}
    {round.message && <div className="kc-feed">{round.message}</div>}
  </div>
}

function Toolbar({ game }: { game: Game }): ReactElement {
  const { round } = game
  return <div className="kc-toolbar">
    <div className="kc-controls">
      <strong>P{game.scores.length + 1} · Commuter</strong>
      <span>WASD move　 Space jump　 Shift sprint</span>
      <div><i style={{ width: round.stamina * 100 + '%' }}/></div>
    </div>
    <div className="kc-powers">
      <strong>P{2 - game.scores.length}<br/>Kaiju</strong>
      {powers.map(({ name, key, detail, duration }, i) => {
        const Icon = icons[i]
        const wait = Math.ceil(round.cooldown[i] / TICKS_PER_SECOND / (round.frenzy ? 2 : 1))
        const active = round.active[i] > 0
        const content = <><span><Icon/> {wait ? wait + 's' : key}</span>{name}
          {active && <i style={{ width: 100 * round.active[i] / (duration * TICKS_PER_SECOND) + '%' }}/>}</>
        const style = active ? 'active' : wait ? 'spent' : ''
        return i === 0 ? <div key={name} className={style} title={detail}>{content}</div> :
          <button key={name} className={style} title={detail} disabled={!!wait || game.phase !== 'play'}
            onClick={() => round.cast(i)}>{content}</button>
      })}
    </div>
  </div>
}

/** Local two-player Versus game. Keep the WebGL world mounted during handover. */
export function Kaiju({ leave }: { leave: () => void }): ReactElement {
  const arena = useRef<HTMLDivElement>(null)
  const [game, setGame] = useState<Game>()
  const [error, setError] = useState(false)
  const [, refresh] = useReducer((v: number) => v + 1, 0)
  useEffect(() => {
    let current: Game | undefined
    let disposed = false
    const pause = (): void => current?.pause()
    RAPIER.init().then(() => {
      if (disposed || !arena.current) return
      current = new Game(arena.current, refresh)
      setGame(current)
      window.addEventListener('keydown', current.key)
      window.addEventListener('keyup', current.key)
      window.addEventListener('blur', pause)
      document.addEventListener('visibilitychange', pause)
    }).catch(() => { if (!disposed) setError(true) })
    return () => {
      disposed = true
      if (!current) return
      window.removeEventListener('keydown', current.key)
      window.removeEventListener('keyup', current.key)
      window.removeEventListener('blur', pause)
      document.removeEventListener('visibilitychange', pause)
      current.dispose()
    }
  }, [])
  const playing = game && (game.phase === 'play' || game.phase === 'ready')
  const round = game?.round
  return <main className={'kc' + (playing && round?.frenzy ? ' frenzy' : '')}>
    <div className="kc-top">
      <button aria-label="All games" title="All games" onClick={leave}><LayoutGrid/></button>
      {playing && round ? <>
        <div className="kc-score"><strong>P{game.scores.length + 1}　{round.score} pts</strong> <span>{round.multiplier}×</span></div>
        <div className="kc-time"><span>{round.frenzy ? 'Kaiju frenzy' : 'Round ' + (game.scores.length + 1) + ' / 2'}</span>
          <b>{Math.ceil(round.remaining)}s</b></div>
        <div className="kc-target">{game.scores.length ? 'To beat　' + game.scores[0] : round.crossings + ' crossed'}</div>
        <button aria-label="Pause" title="Pause (Esc)" onClick={() => game.pause()}><Pause/></button>
      </> : <strong>Kaiju Crossing　/　Versus</strong>}
      {game && <button aria-label={game.muted ? 'Unmute' : 'Mute'} onClick={() => { game.muted = !game.muted; refresh() }}>
        {game.muted ? <VolumeX/> : <Volume2/>}
      </button>}
    </div>
    <div className="kc-arena" onPointerMove={e => game?.target(e)} onPointerLeave={() => game?.target()}
      onPointerDown={e => {
        if (game?.phase !== 'play' || e.button !== 0) return
        game.target(e)
        game.round.cast(0, game.aim)
      }}>
      <div className="kc-world" ref={arena}/>
      {playing && <Markers game={game}/>}
    </div>
    {playing ? <Toolbar game={game}/> : game ? <Briefing game={game}/> :
      <div className="kc-lobby">{error ? 'Could not load the 3D crossing. Check that WebGL is enabled.' : 'Building Shibuya…'}</div>}
  </main>
}
