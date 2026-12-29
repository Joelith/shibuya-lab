import { PartyFinish, useParty } from '../party/context'
import { useEffect, useRef, useState, type ReactElement } from 'react'
import { Grid2X2, Music2, Pause, Play, RotateCcw, SlidersHorizontal, Volume2, VolumeX, X } from 'lucide-react'
import { Ambience, Troop } from './ambience'
import { createClips } from './clips'
import { SoundBank } from '../SoundBank'
import { clock } from '../Parameter'
import { advance, defaults, keys, press, start, type Match, type Mode } from './match'
import { paint } from './paint'
import './monkey.css'

const modes: Record<Mode, string> = {
  Versus: 'Race for points. Feed Big Dave together, then finish with double points.',
  'Co-op': 'Survive together. Hungry monkeys that leave raise the rage meter. Feed them to keep it below 100%.',
  Accuracy: 'Take your time. You each get 30 shots. Highest score wins. No attacks or Big Dave.',
}
const fields: [Exclude<keyof typeof defaults, 'distractions'>, string, number, number, number, string][] = [
  ['duration', 'Versus length', 30, 240, 15, 's'],
  ['count', 'Monkeys', 2, 8, 1, ''],
  ['movement', 'Movement speed', 0, 2, 0.1, '×'],
  ['window', 'Feeding window', 0.6, 2, 0.1, '×'],
  ['speed', 'Aim speed', 250, 1000, 10, ''],
  ['acceleration', 'Time to full speed', 20, 250, 10, 'ms'],
  ['flight', 'Fruit flight time', 50, 350, 25, 'ms'],
  ['interval', 'Time between shots', 100, 500, 25, 'ms'],
  ['aggression', 'Aggression', 0, 2, 0.1, '×'],
  ['bosses', 'Big Dave visits¹', 0, 3, 1, ''],
  ['combos', 'Combo limit', 1, 5, 1, '×'],
]
type Screen = 'lobby' | 'playing' | 'paused' | 'results' | 'settings'
function Guide(): ReactElement {
  const party = useParty()
  return (
    <div className="mk-guide">
      <div>
        <span>Aim</span>
        <span>Fire</span>
      </div>
      {[
        ['W A S D', 'Space'],
        ['← ↑ ↓ →', 'Enter'],
      ].map((row, i) => (
        <div key={i}>
          <b>{party?.names[i] ?? 'P'+(i+1)}</b>
          {row.map((k) => (
            <kbd key={k}>{k}</kbd>
          ))}
        </div>
      ))}
    </div>
  )
}
function sound(event: Match['sounds'][number]['cue'], rate: number): Float32Array {
  const [from, to, length] = {
    shoot: [320, 120, 0.08],
    hit: [650, 1250, 0.13],
    miss: [180, 60, 0.11],
    alarm: [420, 120, 0.38],
    reward: [500, 1820, 0.28],
  }[event]
  const samples = new Float32Array(Math.ceil(length * rate))
  let phase = 0
  for (let i = 0; i < samples.length; i++) {
    const part = i / samples.length
    phase += (2 * Math.PI * (from + (to - from) * part)) / rate
    samples[i] = Math.sin(phase) * 0.09 * (1 - part) ** 3
  }
  return samples
}
function Results({ game }: { game: Match }): ReactElement {
  const party = useParty()
  const [a, b] = game.players
  const title =
    game.mode === 'Co-op'
      ? 'Survived ' + clock(game.t)
      : a.score === b.score
        ? 'Draw!'
        : a.score > b.score
          ? (party?.names[0] ?? 'Player 1') + ' wins!'
          : (party?.names[1] ?? 'Player 2') + ' wins!'
  return (
    <>
      <h1>{title}</h1>
      <div className="mk-stats">
        {game.players.map((p, i) => (
          <div key={i}>
            <b>{party?.names[i] ?? 'Player '+(i+1)}</b>
            <strong>{p.score.toLocaleString()}</strong>
            {p.hits} {p.hits === 1 ? 'feed' : 'feeds'} · {p.shots} {p.shots === 1 ? 'shot' : 'shots'}
            <br />
            {p.best} best streak
          </div>
        ))}
      </div>
    </>
  )
}

/** Two people play on the same keyboard. Leaving discards the current match. */
export function Monkey({ leave }: { leave: () => void }): ReactElement {
  const party = useParty()
  const canvas = useRef<HTMLCanvasElement>(null)
  const match = useRef<Match | null>(null)
  const [audio] = useState(() => new SoundBank(sound))
  const troop = useRef(new Troop())
  const context = useRef<AudioContext | undefined>(undefined)
  const clips = useRef<ReturnType<typeof createClips> | undefined>(undefined)
  const [screen, setScreen] = useState<Screen>('lobby')
  const [mode, setMode] = useState<Mode>('Versus')
  const [rules, setRules] = useState(defaults)
  const [muted, setMuted] = useState(false)
  const [music, setMusic] = useState(true)
  const [bg] = useState(() => (typeof Image === 'undefined' ? null : new Image()))
  useEffect(() => {
    if (bg) bg.src = new URL('./kyoto.webp', import.meta.url).href
  }, [bg])
  function begin(): void {
    context.current = audio.enable()
    troop.current = new Troop()
    match.current = start(mode, rules)
    setScreen('playing')
  }
  useEffect(() => () => audio.close(), [audio])
  useEffect(() => {
    const g = match.current
    const c = canvas.current?.getContext('2d')
    if (screen !== 'playing' || !g || !c || !bg) return
    const ambience = !muted && context.current ? new Ambience(context.current) : undefined
    if (ambience && context.current) clips.current ??= createClips(context.current)
    const ready = clips.current
    if (music && ready) ambience?.loop(ready.music, g.t)
    const down = new Set<string>()
    let frame = 0,
      last = performance.now()
    function pause(): void {
      down.clear()
      setScreen('paused')
    }
    const keyDown = (e: KeyboardEvent): void => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (!e.repeat) pause()
        return
      }
      if (!keys.some((row) => row.includes(e.code)) || e.metaKey || e.altKey || e.ctrlKey) return
      e.preventDefault()
      if (!e.repeat) {
        down.add(e.code)
        press(g, e.code)
      }
    }
    const keyUp = (e: KeyboardEvent): void => {
      down.delete(e.code)
    }
    const update = (now: number): void => {
      let remaining = Math.min(0.1, (now - last) / 1000)
      last = now
      while (remaining > 0) {
        const dt = Math.min(1 / 120, remaining)
        advance(g, dt, down)
        remaining -= dt
      }
      const events = g.sounds.splice(0)
      for (const fx of events)
        if (!muted)
          audio.play(fx.side === 0 ? 0 : 1, fx.cue, {
            gap: 0.04,
            delay: fx.cue === 'hit' ? g.rules.flight / 1000 : 0,
          })
      if (ambience && ready && !g.end) {
        const hit = events.find((fx) => fx.cue === 'hit')
        const call = troop.current.call(g.t, Boolean(hit), Boolean(g.boss))
        const clip = call && ready[call]
        if (clip)
          ambience.play(clip, hit?.side ?? Math.round(Math.random()), hit ? g.rules.flight / 1000 + 0.09 : 0)
      }
      paint(c, g, bg)
      if (g.end) setScreen('results')
      else frame = requestAnimationFrame(update)
    }
    frame = requestAnimationFrame(update)
    window.addEventListener('keydown', keyDown)
    window.addEventListener('keyup', keyUp)
    window.addEventListener('blur', pause)
    return () => {
      ambience?.stop()
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
      window.removeEventListener('blur', pause)
    }
  }, [screen, bg, muted, music, audio])
  useEffect(() => {
    const key = (e: KeyboardEvent): void => {
      if (e.code !== 'Escape' || e.repeat) return
      if (screen === 'paused') setScreen('playing')
      if (screen === 'settings') setScreen('lobby')
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [screen])
  const lobby = screen === 'lobby'
  const paused = screen === 'paused'
  return (
    <main className="mk">
      <div className="mk-stage">
        <canvas width="1440" height="810" ref={canvas} aria-label="Monkey Mayhem shared feeding gallery" />
        {screen === 'playing' && (
          <button
            className="mk-pause"
            aria-label="Pause game"
            title="Pause (Esc)"
            onClick={() => setScreen('paused')}
          >
            <Pause />
          </button>
        )}
      </div>
      {screen !== 'playing' && (
        <div className={'mk-overlay ' + (lobby ? 'mk-intro' : '')}>
          <div className="mk-tools">
            <button onClick={leave} aria-label="Japan Lab menu" title="Japan Lab menu">
              <Grid2X2 />
            </button>
            <button onClick={() => setMuted(!muted)} aria-label={muted ? 'Enable sound' : 'Mute sound'}>
              {muted ? <VolumeX /> : <Volume2 />}
            </button>
            <button
              aria-label="Background music"
              aria-pressed={music}
              title={music ? 'Mute music' : 'Enable music'}
              onClick={() => setMusic(!music)}
            >
              <Music2 />
            </button>
          </div>
          {screen === 'settings' ? (
            <section className="mk-panel mk-settings">
              <div className="mk-bar">
                <h1>Round settings</h1>
                <button onClick={() => setScreen('lobby')} aria-label="Close settings">
                  <X />
                </button>
              </div>
              <label className="mk-check">
                <input
                  type="checkbox"
                  checked={rules.distractions}
                  onChange={(e) => setRules({ ...rules, distractions: e.target.checked })}
                />
                Monkey distractions
              </label>
              <div className="mk-sliders">
                {fields.map(([k, title, min, max, step, unit]) => (
                  <label key={k}>
                    {title}
                    <b>{rules[k] === 0 ? 'Off' : rules[k] + unit}</b>
                    <input
                      type="range"
                      min={min}
                      max={max}
                      step={step}
                      aria-label={title}
                      value={rules[k]}
                      onChange={(e) => setRules({ ...rules, [k]: e.target.valueAsNumber })}
                    />
                  </label>
                ))}
              </div>
              <p>¹ Visits per duel. In co-op this changes how often Dave returns.</p>
              <div className="mk-actions">
                <button className="mk-go" onClick={() => setScreen('lobby')}>
                  Done
                </button>
                <button onClick={() => setRules(defaults)}>
                  <RotateCcw /> Defaults
                </button>
              </div>
            </section>
          ) : (
            <section className={'mk-panel ' + (lobby ? 'mk-hero' : '')}>
              {lobby && (
                <div className="mk-art">
                  <span lang="ja">嵐山</span>
                </div>
              )}
              <div className="mk-body">
                <div className="mk-place">KYOTO &nbsp; / &nbsp; ARASHIYAMA &nbsp; · &nbsp; 2 PLAYERS</div>
                {lobby ? (
                  <>
                    <h1>
                      Monkey <em>Mayhem!</em>
                    </h1>
                    <div className="mk-modes">
                      {(party ? ['Versus'] as const : Object.keys(modes) as Mode[]).map((m) => (
                        <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>
                          {m}
                        </button>
                      ))}
                    </div>
                    <p>
                      {mode === 'Versus' && !rules.bosses
                        ? 'Race for points. Finish with double points.'
                        : modes[mode]}
                    </p>
                  </>
                ) : paused ? (
                  <h1>Paused</h1>
                ) : (
                  match.current && <Results game={match.current} />
                )}
                {(lobby || paused) && (
                  <>
                    <Guide />
                    <p className="mk-hint">
                      Aim at gold rings. Tap or hold fire. Each shot has a {rules.interval} ms cooldown.
                    </p>
                  </>
                )}
                <div className="mk-actions">
                  {party && screen === 'results' && match.current ?
                    <PartyFinish className="mk-go" scores={[match.current.players[0].score, match.current.players[1].score]}/> : <>
                  <button className="mk-go" onClick={paused ? () => setScreen('playing') : begin}>
                    <Play fill="currentColor" />
                    {lobby ? 'Start round' : paused ? 'Resume' : 'Rematch'}
                  </button>
                  {lobby ? !party && (
                    <button onClick={() => setScreen('settings')}>
                      <SlidersHorizontal /> Settings
                    </button>
                  ) : (
                    <button onClick={() => setScreen('lobby')}>{paused ? 'End round' : 'Setup'}</button>
                  )}</>}
                </div>
              </div>
            </section>
          )}
        </div>
      )}
    </main>
  )
}
