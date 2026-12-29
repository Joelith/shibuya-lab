import { PartyFinish, useParty } from '../party/context'
import { useEffect, useRef, useState, type ReactElement } from 'react'
import { Clock3, Footprints, Gauge, LayoutGrid, Pause, PawPrint, Play, Radar, RotateCcw, Timer, SlidersHorizontal } from 'lucide-react'
import { Parameter, clock } from '../Parameter'
import { defaults, hz, Match, type Rules } from './match'
import { ParkView } from './park'
import './nara.css'

const fields = [
  ['count', 'Deer', PawPrint, 1, 48, 1, '', 'Add or remove deer around the park.'],
  ['speed', 'Starting speed', Footprints, .5, 10, .1, 'm/s', 'Average deer chase speed just after eating. Hungry deer reach twice this speed.'],
  ['hungerTime', 'Time to top speed', Timer, 3, 30, 1, 's', 'How long each deer takes to double its speed without food. Only the deer that catches you slows down again.'],
  ['range', 'Scent range', Radar, 2, 34, .5, 'm', 'How close deer must be to smell the biscuit and start chasing.'],
  ['pace', 'Player speed', Gauge, 2, 12, .1, 'm/s', 'Running speed for both players.'],
  ['duration', 'Match length', Clock3, 10, 300, 5, 's', 'Time to play before the scores are compared.'],
] as const
const movement = new Set(['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'])
type Phase = 'setup' | 'playing' | 'paused' | 'finished'

function snapshot(match: Match) {
  return {
    remaining: Math.ceil(match.remaining),
    scores: [...match.scores],
    holder: match.holder,
    safe: match.protectedTicks > 0,
  }
}

function PlayerScore({ index, name, keys, score, active }: {
  index: number; name: string; keys: string; score: number; active: boolean
}): ReactElement {
  return <div className={'score player' + index + (active ? ' active' : '')}>
    <span>{name}<small>{keys}</small></span>
    <strong>{(score / hz).toFixed(1)}<small>s</small></strong>
    {active && <i className="biscuit" role="img" aria-label="Holding biscuit"/>}
  </div>
}

/** Local one- or two-player match with pausable controls and cumulative possession scores. */
export function Nara({ leave }: { leave: () => void }): ReactElement {
  const container = useRef<HTMLDivElement>(null)
  const first = useRef<HTMLSpanElement>(null)
  const second = useRef<HTMLSpanElement>(null)
  const view = useRef<ParkView | null>(null)
  const [error, setError] = useState(false)
  const [match, setMatch] = useState(() => new Match(defaults, false))
  const [phase, setPhase] = useState<Phase>('setup')
  const [hud, setHud] = useState(() => snapshot(match))
  const party = useParty()
  const names = party?.names ?? ['Player 1', match.solo ? 'Computer' : 'Player 2']
  const playing = phase === 'playing'
  const setup = phase === 'setup'
  const result = hud.scores[0] === hud.scores[1] ? 'Draw!' : names[Number(hud.scores[1] > hud.scores[0])] + ' wins!'

  useEffect(() => {
    if (!container.current || !first.current || !second.current) return
    try {
      view.current = new ParkView(container.current, [first.current, second.current])
    } catch {
      setError(true)
    }
    return () => view.current?.dispose()
  }, [])

  useEffect(() => {
    const scene = view.current
    if (!scene) return
    scene.draw(match)
    if (!playing) return
    const keys = new Set<string>()
    let previous = performance.now(), fraction = 0, frame = 0
    function pause() {
      setHud(snapshot(match))
      setPhase('paused')
    }
    function down(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (event.code === 'Space' || event.code === 'Escape') {
        event.preventDefault()
        if (!event.repeat) pause()
      } else if (movement.has(event.code)) {
        event.preventDefault()
        keys.add(event.code)
      }
    }
    function up(event: KeyboardEvent) { keys.delete(event.code) }
    function render(now: number) {
      fraction += Math.max(0, now - previous) * hz / 1000
      previous = now
      const before = match.holder
      const last = Math.floor(match.ticks / 6)
      while (fraction >= 1 && match.remaining > 0) {
        match.step(keys)
        fraction--
      }
      scene?.draw(match)
      if (before !== match.holder || last !== Math.floor(match.ticks / 6)) setHud(snapshot(match))
      if (match.remaining <= 0) setPhase('finished')
      else frame = requestAnimationFrame(render)
    }
    frame = requestAnimationFrame(render)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', pause)
    document.addEventListener('visibilitychange', pause)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', pause)
      document.removeEventListener('visibilitychange', pause)
      cancelAnimationFrame(frame)
    }
  }, [match, playing])

  useEffect(() => {
    if (phase !== 'paused') return
    function resume(event: KeyboardEvent) {
      if (event.code !== 'Space' || event.target instanceof HTMLInputElement || event.target instanceof HTMLButtonElement) return
      event.preventDefault()
      if (!event.repeat) setPhase('playing')
    }
    window.addEventListener('keydown', resume)
    return () => window.removeEventListener('keydown', resume)
  }, [phase])

  function reset(solo = match.solo, next: Phase = 'setup') {
    const fresh = new Match(match.rules, solo)
    setMatch(fresh)
    setHud(snapshot(fresh))
    setPhase(next)
  }

  function configure(rules: Rules) {
    match.configure(rules)
    setHud(snapshot(match))
    view.current?.draw(match)
  }

  return <main className={'nara ' + phase}>
    <div className="matchBar">
      <button title="All simulations" aria-label="All simulations" onClick={leave}><LayoutGrid/></button>
      <h1>Nara Deer Chase <span lang="ja">奈良公園</span></h1>
      <div className="scores">
        <PlayerScore index={0} name={names[0]} keys="← ↑ ↓ →" score={hud.scores[0]} active={hud.holder === 0}/>
        <strong className="timer" aria-label="Time remaining">{clock(hud.remaining)}</strong>
        <PlayerScore index={1} name={names[1]} keys={match.solo ? 'CPU' : 'W A S D'} score={hud.scores[1]} active={hud.holder === 1}/>
      </div>
      {playing && <button className="pauseGame" onClick={() => { setHud(snapshot(match)); setPhase('paused') }} title="Pause and adjust settings (Space)">
        <Pause fill="currentColor"/> Pause <SlidersHorizontal/>
      </button>}
    </div>
    {error ? <p className="loading surface">Nara needs WebGL 2. Enable hardware acceleration and reload.</p> : <>
      <div className="lawn" ref={container}>
        {[first, second].map((ref, i) => <span key={i} ref={ref} aria-hidden="true"
          className={'marker player' + i + (hud.holder === i ? ' holding' : '') + (hud.safe ? ' safe' : '')}>
          {i === 1 && match.solo ? 'CPU' : 'P' + (i + 1)}
          {hud.holder === i && <i className="biscuit"/>}
        </span>)}
      </div>
      {!playing && phase !== 'finished' && <div className="matchPanel">
        <h2>{setup ? 'Set up your match' : 'Match paused'}</h2>
        {setup && <>
          <p>Hold the biscuit to score. Hungry deer get faster until they catch you. Then the biscuit goes to your rival. Block their path to win it back.</p>
          {!party && <div className="modes">
            <button aria-pressed={match.solo} onClick={() => reset(true)}>1 player</button>
            <button aria-pressed={!match.solo} onClick={() => reset(false)}>2 players</button>
          </div>}
          <div className="keys"><span>P1 · Arrow keys</span><span>{match.solo ? 'P2 · Computer' : 'P2 · WASD'}</span></div>
        </>}
        {!party && <div className="settings">
          {fields.map(f => (setup || f[0] !== 'duration') && <Parameter key={f[0]} field={f}
            value={match.rules[f[0]]} change={v => configure({ ...match.rules, [f[0]]: Number(v.toFixed(1)) })}/>)}
          <button className="defaults" onClick={() => configure(defaults)}><RotateCcw size={14}/>Reset sliders</button>
        </div>}
        <div className="matchActions">
          <button className="primary" onClick={() => setPhase('playing')}><Play fill="currentColor"/>{setup ? 'Start match' : 'Resume'}</button>
          {!setup && <button onClick={() => reset()}>New match</button>}
        </div>
      </div>}
      {phase === 'finished' && <div className="veil">
        <div className="surface result" role="dialog" aria-label="Match result">
          <div lang="ja">試合終了</div>
          <h2>{result}</h2>
          {names.map((name, i) => <p key={name}>{name}<b>{(hud.scores[i] / hz).toFixed(2)} s</b></p>)}
          {party ? <PartyFinish className="primary" scores={[hud.scores[0]/hz, hud.scores[1]/hz]}/> : <>
          <button className="primary" onClick={() => reset(match.solo, 'playing')}><RotateCcw/>Rematch</button>
          <button onClick={() => reset()}>Match settings</button>
          <button onClick={leave}>All simulations</button></>}
        </div>
      </div>}
    </>}
  </main>
}
