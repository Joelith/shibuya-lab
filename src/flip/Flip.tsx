import { PartyFinish, useParty } from '../party/context'
import { useCallback, useEffect, useState, type ReactElement } from 'react'
import { ArrowRight, Check, ChevronLeft, ChevronRight, LayoutGrid, Pause, Play, RotateCcw, X } from 'lucide-react'
import { flipScore } from '../party/tour'
import { Athlete } from './Athlete'
import { Attempt, arrows, checks, decoyTarget, defaults, type Difficulty, type FlipKey } from './attempt'
import { ArrowCue, ArrowPad, DifficultyControls } from './Controls'
import { Flyby, Meter } from './Distraction'
import { Reaction } from './Reaction'
import { pose, Tumble } from './motion'

import { stops } from './temples'
import { Chicken } from './Chicken'
import './flip.css'
import './chicken.css'

export function Flip({ leave }: { leave?: () => void }): ReactElement {
  const party = useParty()
  // Finish any second turn already saved by an older Party Mode tour.
  const [solo,setSolo] = useState(party?.turn === 1)
  return solo ? <Solo leave={leave} versus={() => setSolo(false)}/> :
    <Chicken leave={leave} solo={() => setSolo(true)}/>
}

class Run {
  readonly attempt: Attempt
  fall?: Tumble
  previous = 0

  constructor(settings: Difficulty, seed?: number) {
    let state = seed ?? 0
    this.attempt = new Attempt(settings, seed === undefined ? Math.random : () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0
      return state / 4294967296
    })
  }

  frame() {
    const { phase, pointer, target, hits, elapsed, index, rank, progress, tuck, distraction } = this.attempt
    if (phase === 'tumbling' || (phase === 'result' && !rank)) {
      this.fall ??= new Tumble(progress, index)
      this.fall.advanceTo(elapsed)
    }
    return { phase, pointer, target, tuck, distraction, hits: [...hits], elapsed, index, rank, fall: this.fall, body: this.fall?.body ?? pose(progress) }
  }

  update(now: number) {
    this.attempt.advance(Math.max(0, now - this.previous) / 1000)
    this.previous = now
  }
}

/** Single-player timing game. Each temple is replayable without leaving the tour. */
function Solo({ leave, versus }: { leave?: () => void; versus: () => void }): ReactElement {
  const party = useParty()
  const [stop, setStop] = useState(party ? party.seed % stops.length : 0)
  const [bests, setBests] = useState<string[]>([])
  const [paused, setPaused] = useState(false)
  const [settings, setSettings] = useState(defaults)
  const [game, setGame] = useState(() => new Run(defaults, party?.seed))
  const [frame, setFrame] = useState(() => game.frame())
  const { phase, index, rank, hits, pointer, target, body, fall, elapsed, tuck, distraction } = frame
  const ready = phase === 'ready', done = phase === 'result'
  const active = !ready && !done
  const temple = stops[stop]
  const hit = hits[index]
  const preview = phase === 'moving' && index === 0
  const showArrows = preview || (phase === 'timing' && index === 1)

  const startOver = useCallback((destination: number) => {
    const fresh = new Run(settings)
    setGame(fresh)
    setFrame(fresh.frame())
    setPaused(false)
    setStop((destination + stops.length) % stops.length)
  }, [settings])

  const press = useCallback((key: FlipKey = 'Space') => {
    const run = game
    if (paused) {
      setPaused(false)
      return
    }
    if (run.attempt.phase === 'result') {
      if (!party) startOver(stop)
      return
    }
    if (run.attempt.phase !== 'ready' && run.attempt.phase !== 'timing') return
    run.update(performance.now())
    run.attempt.press(key)
    setFrame(run.frame())
  }, [game, paused, startOver, stop, party])

  useEffect(() => {
    if (!active || paused) return
    const run = game
    run.previous = performance.now()
    let id = 0
    function tick() {
      run.update(performance.now())
      setFrame(run.frame())
      if (run.attempt.phase !== 'result') id = requestAnimationFrame(tick)
    }
    const pause = () => setPaused(true)
    id = requestAnimationFrame(tick)
    window.addEventListener('blur', pause)
    document.addEventListener('visibilitychange', pause)
    return () => {
      cancelAnimationFrame(id)
      window.removeEventListener('blur', pause)
      document.removeEventListener('visibilitychange', pause)
    }
  }, [active, game, paused])

  useEffect(() => {
    if (!done || !rank) return
    setBests(old => {
      const next = [...old]
      if ('CBAS'.indexOf(rank) > 'CBAS'.indexOf(old[stop])) next[stop] = rank
      return next
    })
  }, [done, rank, stop])

  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.metaKey || event.altKey || event.ctrlKey) return
      if (event.target instanceof Element && event.target.closest('dialog')) return
      const arrow = arrows.find(code => code === event.code)
      if (event.code === 'Space' || (active && !paused && arrow)) {
        event.preventDefault()
        if (!event.repeat) press(arrow ?? 'Space')
      }
      if (event.code === 'Escape' && active && !event.repeat) setPaused(p => !p)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [active, paused, press])

  const label = ready ? 'Start flip' : phase === 'timing' ? checks[index].name : hit
  return <main className={paused ? 'flip resting' : 'flip'}>
    <div className="flipBar">
      {leave && <button className="flipIcon" title="All simulations" aria-label="All simulations" onClick={leave}><LayoutGrid/></button>}
      <h1>Temple Flip Out<small>{party ? party.names[party.turn] + ' · Turn ' + (party.turn+1) + ' / 2' : 'Sebastian’s temple tour'}</small></h1>
      <div className="tour">
        <button aria-label="Previous temple" disabled={active || !!party} onClick={() => startOver(stop - 1)}><ChevronLeft/></button>
        <div><small>{stop + 1} / {stops.length} · {temple.city}</small>{temple.name} <span lang="ja">{temple.kanji}</span></div>
        <button aria-label="Next temple" disabled={active || !!party} onClick={() => startOver(stop + 1)}><ChevronRight/></button>
      </div>
      {active ? <button className="flipIcon" title={paused ? 'Resume' : 'Pause (Esc)'} aria-label={paused ? 'Resume' : 'Pause'}
        onClick={() => setPaused(!paused)}>{paused ? <Play/> : <Pause/>}</button>
        : !party && <>
          <button className="fc-switch" onClick={versus}>2P · Flip Chicken</button>
          <div className="flipBest">Best <b>{bests[stop] ?? '–'}</b></div>
          <DifficultyControls settings={settings} change={next => {
            setSettings(next)
            if (ready) {
              const fresh = new Run(next)
              setGame(fresh)
              setFrame(fresh.frame())
            }
          }}/>
        </>}
    </div>

    <div className="flipField" style={{ backgroundImage: 'url(' + temple.image + ')' }}>
      <div className={'season season' + stop} aria-hidden="true">
        {Array.from({ length: 16 }, (_, i) => <i key={i} style={{
          left: (i * 37 % 106) + '%', animationDelay: -(i * 2.73) + 's', animationDuration: (7 + i % 6) + 's',
        }}/>)}
      </div>
      <Athlete body={body} fall={fall} time={elapsed}/>
      <div className="flipSteps">
        {checks.map((check, i) => {
          const result = hits[i]
          const good = result === 'Perfect' || result === 'Good'
          return <div key={check.name} className={result ? good ? result : 'Miss' : index === i && !done ? 'current' : ''}>
            <span>{result ? good ? <Check/> : <X/> : i + 1}</span>
            {check.name}
            {result && <small>{result}</small>}
          </div>
        })}
      </div>
      {!done && !paused && <Meter value={pointer} target={target}/>}
      {distraction?.kind === 'decoy' && !paused && <Meter value={1 - distraction.progress}
        target={decoyTarget(target)} decoy/>}
      {showArrows && !paused && <ArrowCue direction={tuck} preview={preview}/>}
      {done && <Reaction rank={rank}/>}
      {done && <div className="flipResult" role="status">
        {rank && <b>{rank}</b>}
        <div><small>{rank ? 'Flip rank' : checks[index].name + ' · ' + hit}</small>
          {rank === 'S' ? 'Flawless flip!' : rank ? 'Landed!' : ['False start!', 'Tuck trouble!', 'Wipeout!'][index]}
        </div>
      </div>}
      {!done && !paused && !showArrows && <button className="flipTap" aria-label={label}
        onPointerDown={e => { if (e.isPrimary && e.button === 0) press() }}
        onClick={e => { if (e.detail === 0) press() }}/>}
      {paused && <div className="flipPause">
        <h2>Paused</h2>
        <button className="flipGo" onClick={() => press()}><Play/>Resume</button>
        {!party && <button onClick={() => startOver(stop)}><RotateCcw/>Restart</button>}
      </div>}
    </div>

    <div className="flipDeck">
      {done && party ? <>
        <strong>{party.names[party.turn]} · {flipScore(hits)} pts</strong>
        <PartyFinish className="flipGo" scores={[flipScore(hits),0]}/>
      </> : done ? <>
        <button className={rank ? 'flipAlt' : 'flipGo'} onClick={() => startOver(stop)}><RotateCcw/>Try again</button>
        <button className={rank ? 'flipGo' : 'flipAlt'} onClick={() => startOver(stop + 1)}>
          {stops[(stop + 1) % stops.length].city}<ArrowRight/>
        </button>
      </> : paused ? <span>Press Space to resume</span> : showArrows ? <>
        <div className="flipHint">{preview ? 'Next move' : 'Press or tap'} · {tuck.slice(5)} arrow
          <small>{preview ? 'Wait for the bar' : 'Aim for green'}</small>
        </div>
        <ArrowPad direction={tuck} preview={preview} press={press}/>
      </> : <>
        <div className="flipHint">{ready ? 'Space, arrow, Space. Tap or use the keys.' :
          phase === 'timing' ? 'Tap or press Space in the green zone' : fall ? 'Better luck next flip!' : rank ? 'Here comes the landing…' : 'Get ready…'}
          <small><i/> Perfect <i/> Good <i/> Out</small>
        </div>
        <button className={'flipGo ' + (fall ? 'Miss' : hit ?? '')} disabled={phase !== 'timing' && !ready}
          onPointerDown={e => { if (e.isPrimary && e.button === 0) press() }}
          onClick={e => { if (e.detail === 0) press() }}>
          {ready && <Play fill="currentColor"/>}{label}
        </button>
      </>}
    </div>
    {!paused && distraction && distraction.kind !== 'decoy' && <Flyby {...distraction}/>}
  </main>
}
