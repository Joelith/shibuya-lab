import { PartyFinish, useParty } from '../party/context'
import { useEffect, useReducer, useRef, useState, type CSSProperties, type ReactElement } from 'react'
import {
  ArrowLeft, ArrowRight, ArrowUp, Bomb, Check, ChevronRight, Clock3, Gauge, Hourglass, LayoutGrid, ListOrdered,
  Music2, Pause, Play, RotateCcw, SlidersHorizontal, Sparkles, Timer, Utensils, Volume2, VolumeX, X,
} from 'lucide-react'
import { Parameter, clock } from '../Parameter'
import { defaults, grabDelay, points, Round, type Action, type Settings, type Side, type Table } from './round'
import { SushiSound } from './sound'
import { Diner } from './Diner'
import { Saucer, SushiArt } from './Food'
import './sushi.css'

const sides = [0, 1] as const
const keys: Record<string, [Side, Action]> = {
  KeyA: [0, 'left'], KeyD: [0, 'right'], KeyS: [0, 'grab'],
  ArrowLeft: [1, 'left'], ArrowRight: [1, 'right'], ArrowUp: [1, 'grab'],
}
const reactions = {
  match: ['うまい！', 'Delicious!'], wrong: ['えっ?!', 'Wrong dish!'],
  gold: ['すごい！', 'Golden!'], bomb: ['ドカーン！', 'Boom!'], late: ['まだ？', 'Too late!'],
}
const fields = [
  ['speed', 'Belt speed', Gauge, .6, 2.4, .1, '×', 'How fast the plates move from left to right.'],
  ['count', 'Plates on belt', Utensils, 5, 12, 1, '', 'More plates give you more choices at once.'],
  ['duration', 'Round length', Clock3, 15, 180, 5, 's', 'Highest score when the clock runs out wins.'],
  ['orders', 'Orders per table', ListOrdered, 3, 6, 1, '', 'Each served or expired order is replaced.'],
  ['patience', 'Order timeout', Hourglass, 10, 40, 1, 's', 'Each new order gets this long. Opening orders have staggered deadlines.'],
] as const

function SettingsButton({ settings, apply }: { settings: Settings; apply: (s: Settings) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [draft, setDraft] = useState(settings)
  return <>
    <button className="ssAdjust" aria-label="Round settings" onClick={() => {
      setDraft(settings)
      dialog.current?.showModal()
    }}><SlidersHorizontal/><span>Settings</span></button>
    <dialog ref={dialog} aria-labelledby="ssDialogTitle" className="ssDialog">
      <div className="row"><h2 id="ssDialogTitle"><SlidersHorizontal/>Round settings</h2>
        <button aria-label="Cancel" onClick={() => dialog.current?.close()}><X/></button></div>
      <div className="settings">
        {fields.map(field => <Parameter key={field[0]} field={field} value={draft[field[0]]}
          change={v => setDraft({ ...draft, [field[0]]: Number(v.toFixed(1)) })}/>)}
        <div className="ssActions">
          <button onClick={() => setDraft(defaults)}><RotateCcw/>Reset</button>
          <button className="ssPrimary" onClick={() => { dialog.current?.close(); apply(draft) }}>Done<Check/></button>
        </div>
      </div>
    </dialog>
  </>
}

function Score({ table, side, now }: { table: Table; side: Side; now: number }) {
  const party = useParty()
  const hit = table.reaction
  const show = hit && now - hit.time < 1.15
  const good = show && points[hit.kind] > 0
  return <div className="ssScore">
    <div className="ssPortrait"><Diner side={side}/></div>
    <div className="ssPoints"><b>{party?.names[side] ?? 'Player '+(side+1)}</b><strong>{table.score}</strong><small>PTS</small></div>
    {show && <div key={hit.id} className={'ssPop ' + (good ? 'ssJoy' : 'ssSad')} role="status">
      <div className="ssRays"/>
      <Diner side={side} mood={hit.kind}/>
      <div className="ssBubble"><b lang="ja">{reactions[hit.kind][0]}</b>
        <span>{reactions[hit.kind][1]}</span>
        <strong>{good && '+'}{points[hit.kind]}</strong>
      </div>
      {Array.from({ length: 10 }, (_, i) => <i key={i} style={{
        transform: 'rotate(' + i * 36 + 'deg) translateY(-3.3em)', animationDelay: i * 18 + 'ms',
      }}>{good ? (i % 2 ? '♥' : '✦') : '●'}</i>)}
    </div>}
  </div>
}

type Input = (side: Side, action: Action, down: boolean) => void

function KeyPad({ side, input, enabled, wait }: { side: Side; input: Input; enabled: boolean; wait: number }) {
  const locked = wait > 0
  const key = (action: Action, symbol: string | ReactElement) => <button disabled={!enabled || (locked && action === 'grab')}
    aria-label={'Player ' + (side + 1) + ' ' + action}
    onPointerDown={e => {
      if (e.button !== 0) return
      e.currentTarget.setPointerCapture(e.pointerId)
      input(side, action, true)
    }}
    onLostPointerCapture={() => input(side, action, false)}
    onClick={e => { if (e.detail === 0) { input(side, action, true); input(side, action, false) } }}>
    {symbol}</button>
  return <div className="ssPad">
    <div>{key('left', side ? <ArrowLeft/> : 'A')}{key('right', side ? <ArrowRight/> : 'D')}<span>Move</span></div>
    <div className={locked ? 'ssLocked' : ''}>
      {key('grab', locked ? (Math.ceil(wait * 10) / 10).toFixed(1) + 's' : side ? <ArrowUp/> : 'S')}
      <span>{locked ? 'Wait' : 'Grab'}</span>
    </div>
  </div>
}

function Counter({ game, side, input, enabled }: { game: Round; side: Side; input: Input; enabled: boolean }) {
  const table = game.tables[side]
  return <section className={'ssCounter ssP' + side} aria-label={'Player ' + (side + 1)}>
    <Score table={table} side={side} now={game.time}/>
    <div className="ssTickets" aria-label="Orders">
      {table.orders.map(order => {
        const left = order.expires - game.time
        return <div key={order.food} className={'ssTicket' + (left <= 4 ? ' ssRush' : '')}>
          <SushiArt item={order.food}/>
          <div className="ssPatience">
            <div><i style={{ transform: 'scaleX(' + left / game.settings.patience + ')' }}/></div>
            <b>{Math.ceil(left)}s</b>
          </div>
        </div>
      })}
    </div>
    <KeyPad side={side} input={input} enabled={enabled} wait={table.grabAfter - game.time}/>
  </section>
}

function Belt({ game }: { game: Round }) {
  const x = (value: number) => 100 * value / game.settings.count + '%'
  const shift = (game.plates[0].x + .5) % 1
  return <div className="ssBelt" aria-label="Shared conveyor">
    <div className="ssTreads" style={{ transform: 'translateX(' + x(shift / 1.25) + ')' }}/>
    {game.plates.map((p, i) => {
      const gold = p.food === 'gold', bomb = p.food === 'bomb'
      return <div key={i} className={'ssPlate' + (gold ? ' ssGold' : bomb ? ' ssBomb' : '')} style={{ left: x(p.x) }}>
        <Saucer gold={gold}/>
        {p.food && <SushiArt key={p.food} item={p.food}/>}
        {gold && <span>✦</span>}
      </div>
    })}
    {sides.map(side => {
      const t = game.tables[side], hit = t.reaction
      const locked = t.grabAfter > game.time
      const burst = hit?.kind === 'bomb' && game.time - hit.time < .55
      const grab = hit && (hit.kind === 'match' || hit.kind === 'gold') && game.time - hit.time < .46
      return <div key={side} className={'ssP' + side}>
        <div className={locked ? 'ssAim ssWait' : 'ssAim'} style={{ left: x(t.aim.x) }}>
          <div className="ssSticks" key={hit?.id}><i/><i/></div>
          <b>P{side+1}{locked && ' · WAIT'}</b>
        </div>
        {burst && <div key={hit.id} className="ssBoom" style={{ left: x(hit.x) }}>BOOM!</div>}
        {grab && <div key={hit.id} className="ssLift" style={{ left: x(hit.x) }}><SushiArt item={hit.food}/></div>}
      </div>
    })}
  </div>
}

type Phase = 'ready' | 'playing' | 'paused' | 'finished'

/** One shared keyboard, or independent on-screen controls for both diners. */
export function Sushi({ leave }: { leave: () => void }): ReactElement {
  const party = useParty()
  const [game, setGame] = useState(() => new Round())
  const [phase, setPhase] = useState<Phase>('ready')
  const playing = phase === 'playing', paused = phase === 'paused', done = phase === 'finished'
  const [sound] = useState(() => new SushiSound())
  const [music, setMusic] = useState(true)
  const [muted, setMuted] = useState(false)
  useEffect(() => () => sound.close(), [sound])
  const [, render] = useReducer(n => n + 1, 0)
  const held = useRef(new Map<Side, { action: Action; repeat: number }>())
  function setup(settings: Settings) {
    sound.close()
    setGame(new Round(settings))
    setPhase('ready')
  }
  function toggleSound() {
    if (muted && playing) sound.enable(game.time)
    else sound.close()
    setMuted(!muted)
  }
  function toggle() {
    if (done && party) return
    if (playing) sound.pause()
    else if (!muted) sound.enable(done ? 0 : game.time)
    if (done) setGame(new Round(game.settings))
    setPhase(playing ? 'paused' : 'playing')
  }
  function input(side: Side, action: Action, down: boolean) {
    if (!down) {
      if (held.current.get(side)?.action === action) held.current.delete(side)
    } else if (playing) {
      sound.play(side, game.input(side, action))
      if (action !== 'grab') held.current.set(side, { action, repeat: game.time + .26 })
      render()
    }
  }

  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.altKey || event.metaKey || event.ctrlKey || document.querySelector('.ssDialog[open]')) return
      const code = event.code
      const binding = keys[code]
      if (binding && playing) {
        event.preventDefault()
        if (!event.repeat) input(...binding, event.type === 'keydown')
      } else if (event.type === 'keydown' && (code === 'Space' || (code === 'Escape' && (playing || paused)))) {
        event.preventDefault()
        if (!event.repeat) toggle()
      }
    }
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', key)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', key)
    }
  }, [game, phase, muted, sound])

  useEffect(() => {
    if (!playing) return
    let previous = performance.now(), id = 0
    function tick(now: number) {
      game.advance((now - previous) / 1000)
      previous = now
      for (const [side, movement] of held.current) {
        if (game.time >= movement.repeat) {
          sound.play(side, game.input(side, movement.action), true)
          movement.repeat = game.time + .12
        }
      }
      render()
      if (game.finished) { sound.close(); setPhase('finished') }
      else id = requestAnimationFrame(tick)
    }
    function pause() { sound.pause(); if (!game.finished) setPhase('paused') }
    id = requestAnimationFrame(tick)
    window.addEventListener('blur', pause)
    document.addEventListener('visibilitychange', pause)
    return () => {
      cancelAnimationFrame(id)
      held.current.clear()
      window.removeEventListener('blur', pause)
      document.removeEventListener('visibilitychange', pause)
    }
  }, [game, playing, sound])

  return <main className={'ssGame ' + phase} style={{ '--slot': 100 / game.settings.count + 'vw' } as CSSProperties}>
    <div className="ssTop">
      <button title="All simulations" aria-label="All simulations" onClick={leave}><LayoutGrid/></button>
      <h1>Sushi Showdown <span lang="ja">回転寿司</span></h1>
      <div className={'ssTime' + (game.remaining <= 10 ? ' ssUrgent' : '')}>
        <Timer/>{clock(Math.ceil(game.remaining))}
      </div>
      <button className="ssMusic" aria-label="Background music" aria-pressed={music}
        title={music ? 'Mute music' : 'Enable music'} onClick={() => { sound.setMusic(!music); setMusic(!music) }}>
        <Music2/>
      </button>
      <button className="ssAudio" title={muted ? 'Unmute sound effects and music' : 'Mute sound effects and music'}
        aria-label={muted ? 'Unmute sound effects and music' : 'Mute sound effects and music'} onClick={toggleSound}>
        {muted ? <VolumeX/> : <Volume2/>}
      </button>
      {playing || paused ? <button onClick={toggle} aria-label={paused ? 'Resume' : 'Pause'}>{paused ? <Play/> : <Pause/>}</button>
        : !party && <SettingsButton settings={game.settings} apply={setup}/>}
    </div>
    <Counter game={game} side={0} input={input} enabled={playing}/>
    <Belt game={game}/>
    <Counter game={game} side={1} input={input} enabled={playing}/>
    <div className="ssFoot">
      <div className="ssRules">
        <span><Check/>Match <b>+{points.match}</b></span>
        <span><X/>Wrong <b>{points.wrong} · {grabDelay}s wait</b></span>
        <span><Hourglass/>Late <b>{points.late}</b></span>
        <span className="ssBombRule"><Bomb/>Bomb <b>{points.bomb}</b></span>
        <span><Sparkles/>Gold <b>+{points.gold}</b></span>
      </div>
      {phase === 'ready' && <button className="ssPrimary" onClick={toggle}><Play fill="currentColor"/>Start round <kbd>Space</kbd></button>}
      {playing && <strong>Match shape &amp; colour <ChevronRight/> <span lang="ja">いただきます！</span></strong>}
    </div>
    {(paused || done) && <div className="ssCurtain">
      <div className="ssResult" role="dialog" aria-label={done ? 'Round results' : 'Paused'}>
        <b lang="ja">{paused ? '一時停止' : game.winner === null ? '引き分け' : '勝負あり！'}</b>
        <h2>{paused ? 'Round paused' : game.winner === null ? 'It’s a draw!' : (party?.names[game.winner] ?? 'Player ' + (game.winner+1)) + ' wins!'}</h2>
        <div className="ssStandings">{sides.map(side => <div key={side} className={'ssP' + side}>
          <Diner side={side} mood={paused || game.winner === null ? undefined : game.winner === side ? 'match' : 'late'}/>
          <b>{party?.names[side] ?? 'Player '+(side+1)}</b><strong>{game.tables[side].score} pts</strong>
          <small>{game.tables[side].served} {game.tables[side].served === 1 ? 'order' : 'orders'} served</small>
        </div>)}</div>
        <div className="ssActions">
          {party && done ? <PartyFinish className="ssPrimary" scores={[game.tables[0].score, game.tables[1].score]}/> : <>
          <button onClick={() => setup(game.settings)}><RotateCcw/>Back to setup</button>
          <button className="ssPrimary" onClick={toggle}><Play/>{paused ? 'Resume' : 'Rematch'}</button></>}
        </div>
      </div>
    </div>}
  </main>
}
