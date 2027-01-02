import { PartyFinish, useParty } from '../party/context'
import { useEffect, useReducer, useRef, useState, type PointerEvent, type ReactElement } from 'react'
import { ArrowRight, Grid2X2, Music, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import {
  chill,
  createGame,
  disciplines,
  effect,
  effects,
  event,
  rotation,
  spin,
  step,
  takeAim,
  total,
  trigger,
  wasabiBlindness,
  type Game,
} from './game'
import { portraitUrls } from './reactions'
import { paint } from './paint'
import { TrialsAudio } from './audio'
import './trials.css'

const photos = [
  new URL('./dojo.webp', import.meta.url).href,
  new URL('./fuji.webp', import.meta.url).href,
  new URL('./stall.webp', import.meta.url).href,
]
function loadPhoto(url: string): HTMLImageElement {
  const image = new Image()
  image.src = url
  return image
}
const controls = [
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ShiftLeft',
  'ShiftRight',
  'Space',
]
function active(game: Game): boolean {
  return game.phase === 'aim' || game.phase === 'flight' || game.phase === 'impact'
}
function scores(g: Game): ReactElement {
  const ranks = g.names
    .map((_, i) => i)
    .sort((a, b) => total(g, b) - total(g, a) || g.distances[a] - g.distances[b])
  return (
    <table className="st-scores">
      <thead>
        <tr>
          <th>Player</th>
          <th>Star</th>
          <th>Bow</th>
          <th>Gun</th>
          <th>Total</th>
        </tr>
      </thead>
      <tbody>
        {ranks.map((i) => (
          <tr
            key={i}
            className={g.winners.includes(i) || (!g.winners.length && i === g.order[g.turn]) ? 'st-current' : ''}
          >
            <th>{g.names[i]}</th>
            {g.scores[i].map((value, j) => (
              <td key={j}>{j > g.round ? '–' : value}</td>
            ))}
            <td>{total(g, i)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** A local pass-and-play tournament with no network or external media dependencies. */
export function Trials({ leave }: { leave: () => void }): ReactElement {
  const party = useParty()
  const [names, setNames] = useState(party?.names ?? ['', '', '', ''])
  const [count, setCount] = useState(2)
  const [strength, setStrength] = useState(1)
  const [birds, setBirds] = useState(true)
  const [music, setMusic] = useState(true)
  const [muted, setMuted] = useState(false)
  const [paused, setPaused] = useState(false)
  const [audio] = useState(() => new TrialsAudio())
  const [game, setGame] = useState<Game | null>(null)
  const [art] = useState(() => (typeof Image === 'undefined' ? [] : photos.map(loadPhoto)))
  const [portraits] = useState(() =>
    typeof Image === 'undefined'
      ? {}
      : {
          sensei: loadPhoto(portraitUrls.sensei),
          archer: loadPhoto(portraitUrls.archer),
          vendor: loadPhoto(portraitUrls.vendor),
          crowd: loadPhoto(portraitUrls.crowd),
        },
  )
  const canvas = useRef<HTMLCanvasElement>(null)
  const blackout = useRef<HTMLDivElement>(null)
  const wheel = useRef<HTMLDivElement>(null)
  const [, refresh] = useReducer((v: number) => v + 1, 0)
  const held = useRef(new Set<string>())
  const firing = useRef<number | null>(null)
  function begin(): void {
    audio.resume()
    firing.current = null
    setGame(createGame(names.slice(0, count), strength, birds))
    setPaused(false)
  }
  function setup(): void {
    audio.close()
    setGame(null)
    setPaused(false)
  }
  function proceed(): void {
    if (!game || paused) return
    audio.resume()
    if (game.phase === 'wheel') spin(game)
    else if (game.phase === 'ready') takeAim(game)
    refresh()
  }
  function resume(): void {
    audio.resume()
    setPaused(false)
  }
  function pause(): void {
    if (!game || game.phase === 'finished') return
    held.current.clear()
    firing.current = null
    if (game.phase === 'aim') game.draw = -1
    audio.pause()
    setPaused(true)
  }
  useEffect(() => () => audio.close(), [audio])
  useEffect(() => {
    if (!game || paused) return
    const ctx = canvas.current?.getContext('2d')
    let frame = 0,
      last = performance.now()
    const keys = held.current
    const keyDown = (e: KeyboardEvent): void => {
      if (e.metaKey || e.ctrlKey || e.altKey || game.phase === 'finished') return
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (!e.repeat) pause()
        return
      }
      if (!controls.includes(e.code)) return
      if (e.target instanceof HTMLButtonElement && e.code === 'Space' && !active(game)) return
      e.preventDefault()
      if (e.repeat) return
      keys.add(e.code)
      if (e.code === 'Space') {
        if (game.phase === 'wheel' || game.phase === 'ready') proceed()
        else if (firing.current === null) trigger(game, true)
      }
    }
    const keyUp = (e: KeyboardEvent): void => {
      keys.delete(e.code)
      if (e.code === 'Space' && firing.current === null) trigger(game, false)
    }
    const update = (now: number): void => {
      const phase = game.phase
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      if (active(game) || phase === 'spin') {
        game.time += dt
        step(game, dt, keys)
        if (wheel.current) wheel.current.style.transform = 'rotate(' + rotation(game) + 'deg)'
        if (ctx && active(game)) paint(ctx, game, art[event(game)], portraits)
        if (blackout.current) blackout.current.style.opacity = String(wasabiBlindness(game))
        for (const cue of game.sounds.splice(0)) audio.play(cue)
        if (phase !== game.phase) {
          if (game.phase === 'finished') audio.close()
          refresh()
        }
      }
      if (game.phase !== 'finished') frame = requestAnimationFrame(update)
    }
    frame = requestAnimationFrame(update)
    window.addEventListener('keydown', keyDown)
    window.addEventListener('keyup', keyUp)
    window.addEventListener('blur', pause)
    return () => {
      cancelAnimationFrame(frame)
      keys.clear()
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
      window.removeEventListener('blur', pause)
    }
  }, [game, paused, art, portraits, audio])
  useEffect(() => {
    if (!paused) return
    const key = (e: KeyboardEvent): void => {
      if (!e.repeat && e.code === 'Escape') resume()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [paused, audio])
  function aim(e: PointerEvent<HTMLCanvasElement>, instant = false): void {
    if (!game || game.phase !== 'aim' || paused || !e.isPrimary) return
    const bounds = e.currentTarget.getBoundingClientRect()
    const pos = {
      x: ((e.clientX - bounds.left) * 1440) / bounds.width,
      y: ((e.clientY - bounds.top) * 810) / bounds.height,
    }
    // Touch has no hover to pre-aim, but a tap cannot bypass an active freeze.
    if (instant && (!effect(game, 2) || (e.pointerType === 'touch' && !chill(game).locked)))
      game.aim = { ...pos }
    game.pointer = pos
  }
  const playing = game && active(game)
  const tie = game?.round === 3 && !game.winners.length
  const finished = game?.phase === 'finished'
  const ready = game?.phase === 'ready'
  const next = game?.names[game.order[game.turn]]
  const discipline = disciplines[game ? event(game) : 0]
  const fx = game && game.effect >= 0 ? effects[game.effect] : null
  return (
    <main className="st" style={{ backgroundImage: 'url(' + photos[game ? event(game) : 0] + ')' }}>
      <div className="st-stage" style={{ visibility: playing ? 'visible' : 'hidden' }}>
        <canvas
          width="1440"
          height="810"
          ref={canvas}
          aria-label="Samurai Trials target range"
          onPointerMove={(e) => aim(e)}
          onPointerDown={(e) => {
            if (
              !game ||
              paused ||
              game.phase !== 'aim' ||
              !e.isPrimary ||
              e.button !== 0 ||
              held.current.has('Space')
            )
              return
            e.currentTarget.setPointerCapture(e.pointerId)
            firing.current = e.pointerId
            aim(e, true)
            trigger(game, true)
          }}
          onPointerUp={(e) => {
            if (!game || firing.current !== e.pointerId) return
            firing.current = null
            trigger(game, false)
          }}
          onPointerCancel={() => {
            firing.current = null
            if (game) game.draw = -1
          }}
        />
        {playing && !paused && (
          <button className="st-pause" title="Pause (Esc)" aria-label="Pause" onClick={pause}>
            <Pause />
          </button>
        )}
      </div>
      {playing && !paused && effect(game, 3) > 0 && (
        <div ref={blackout} className="st-blackout" aria-hidden="true" />
      )}
      {(!playing || paused) && (
        <div className="st-shade">
          <div className="st-tools">
            <button aria-label="Japan Lab menu" title="Japan Lab menu" onClick={leave}>
              <Grid2X2 />
            </button>
            <button
              title={muted ? 'Enable audio' : 'Mute audio'}
              aria-label={muted ? 'Enable audio' : 'Mute audio'}
              onClick={() => {
                audio.mute(!muted)
                setMuted(!muted)
                if (muted && game && !paused && !finished) audio.resume()
              }}
            >
              {muted ? <VolumeX /> : <Volume2 />}
            </button>
            <button
              className="st-music"
              aria-label="Background music"
              aria-pressed={music}
              title={music ? 'Mute music' : 'Enable music'}
              onClick={() => {
                audio.setMusic(!music)
                setMusic(!music)
              }}
            >
              <Music /> {music ? 'Music on' : 'Music off'}
            </button>
          </div>
          {!game ? (
            <section className="st-card st-setup">
              <div className="st-art">
                <span lang="ja">武士の試練</span>
              </div>
              <div className="st-content">
                <div className="st-kicker">Japan Lab &nbsp; / &nbsp; Pass &amp; play</div>
                <h1>
                  Samurai <em>Trials</em>
                </h1>
                <p>One spin and three shots per turn. Pass the controls after each turn. Highest total wins.</p>
                <div className="st-places">
                  {disciplines.map((d, i) => (
                    <div key={d.jp} style={{ backgroundImage: 'url(' + photos[i] + ')' }}>
                      <b>{d.name}</b>
                    </div>
                  ))}
                </div>
                {party ? <p>{names.join(' vs ')}</p> : <>
                <div className="st-line">
                  <strong>Players</strong>
                  <div className="st-count">
                    {[2, 3, 4].map((n) => (
                      <button key={n} aria-pressed={count === n} onClick={() => setCount(n)}>
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="st-names">
                  {names.slice(0, count).map((name, i) => (
                    <input
                      key={i}
                      maxLength={12}
                      value={name}
                      aria-label={'Player ' + (i + 1)}
                      placeholder={'Player ' + (i + 1)}
                      onChange={(e) => setNames(names.map((value, j) => (j === i ? e.target.value : value)))}
                    />
                  ))}
                </div>
                <label className="st-line">
                  Wheel intensity{' '}
                  <input
                    aria-label="Wheel intensity"
                    type="range"
                    min={0.5}
                    max={1.5}
                    step={0.25}
                    value={strength}
                    onChange={(e) => setStrength(e.target.valueAsNumber)}
                  />
                  {strength * 100}%
                </label>
                <label className="st-check">
                  <input type="checkbox" checked={birds} onChange={(e) => setBirds(e.target.checked)} /> Occasional
                  fly-bys for everyone
                </label></>}
                <button className="st-go" onClick={begin}>
                  Start tournament <ArrowRight />
                </button>
              </div>
            </section>
          ) : paused ? (
            <section className="st-card st-content">
              <div className="st-kicker">
                {discipline.name} · {next}
              </div>
              <h2>Paused</h2>
              {scores(game)}
              <p>{discipline.tip}</p>
              <p>
                Mouse, arrows or WASD to aim. {event(game) !== 1 && 'Click or Space to shoot. '}Hold Shift for fine
                keyboard aim.
              </p>
              <button className="st-go" onClick={resume}>
                <Play /> Resume
              </button>
              <button className="st-link" onClick={setup}>
                End tournament
              </button>
            </section>
          ) : finished ? (
            <section className="st-card st-content">
              <div className="st-kicker">Tournament results · 決勝</div>
              <h2>{game.winners.length === 1 ? game.names[game.winners[0]] + ' wins!' : 'Shared victory!'}</h2>
              {scores(game)}
              {game.order.length > 1 && (
                <p>
                  Sudden death ·{' '}
                  {game.order
                    .map(
                      (id) =>
                        game.names[id] +
                        ' ' +
                        (Number.isFinite(game.distances[id]) ? game.distances[id].toFixed(1) + ' px' : 'timeout'),
                    )
                    .join(' / ')}
                </p>
              )}
              {party ? <PartyFinish className="st-go" scores={[total(game,0),total(game,1)]}
                winner={game.winners.length === 1 ? game.winners[0] : null}/> : <>
              <button className="st-go" onClick={begin}>
                <RotateCcw /> Rematch
              </button>
              <button className="st-link" onClick={setup}>
                Change players
              </button></>}
            </section>
          ) : (
            <section className={'st-card st-round' + (tie ? ' st-tie' : '')}>
              {!tie && (
                <div className="st-wheel-area">
                  <div
                    className="st-disc"
                    ref={wheel}
                    style={{
                      transform: 'rotate(' + rotation(game) + 'deg)',
                      background:
                        'conic-gradient(' +
                        effects.map((v, i) => v.colour + ' ' + 90 * i + 'deg ' + (i + 1) * 90 + 'deg').join(',') +
                        ')',
                    }}
                  >
                    {effects.map((v, i) => (
                      <div key={v.name} style={{ transform: 'rotate(' + (45 + i * 90) + 'deg)' }}>
                        <span>{v.icon}</span>
                        {v.name}
                      </div>
                    ))}
                  </div>
                  <div className="st-pin" />
                  <div className="st-seal">運</div>
                </div>
              )}
              <div className="st-content" aria-live="polite">
                <div className="st-kicker">
                  {tie ? 'Sudden death' : 'Round ' + (game.round + 1) + ' / 3'} &nbsp; · &nbsp; {discipline.name}{' '}
                  &nbsp; {discipline.jp}
                </div>
                <h2>{next}</h2>
                <p>{discipline.tip}</p>
                {ready ? (
                  <div className="st-effect" style={{ borderColor: fx?.colour }}>
                    <strong>{tie ? 'All four effects' : fx?.icon + ' ' + fx?.name}</strong>
                    <p>{tie ? 'One arrow each. Closest to the centre wins.' : fx?.tip}</p>
                  </div>
                ) : (
                  scores(game)
                )}
                <p className="st-small">
                  Aim with mouse or arrow keys.{' '}
                  {event(game) === 1
                    ? 'Hold for a full draw, then release before your arm shakes.'
                    : 'Click or press Space.'}{' '}
                  10 seconds per shot.
                </p>
                <button className="st-go" disabled={game.phase === 'spin'} onClick={proceed}>
                  {ready ? 'Take aim' : game.phase === 'spin' ? 'Spinning…' : 'Spin the wheel'}
                  <ArrowRight />
                </button>
              </div>
            </section>
          )}
        </div>
      )}
    </main>
  )
}
