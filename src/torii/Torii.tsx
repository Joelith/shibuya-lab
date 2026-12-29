import { PartyFinish, useParty } from '../party/context'
import { useEffect, useRef, useState } from 'react'
import { Activity, ArrowRight, Clock3, Gauge, Grid2X2, Luggage, Pause, Play, RotateCcw,
  SlidersHorizontal, Timer, Volume2, VolumeX, X } from 'lucide-react'
import { clock, Parameter } from '../Parameter'
import { SoundBank } from '../SoundBank'
import { effect, type Cue } from './effects'
import { capacity, controls, defaults, Run, type Direction, type Rules } from './run'
import { paint } from './paint'
import './torii.css'

const fields = [
  ['duration','Run length',Clock3,30,120,15,'s','Survive until time runs out. Each suitcase kept is worth one point.'],
  ['pace','Gate speed',Gauge,70,130,5,'%','Higher speeds shorten the time between gates. All courses accelerate.'],
  ['sway','Tower sway',Luggage,60,150,5,'%','Higher values amplify sway when braking, turning or steering out of sync.'],
  ['quake','Time to earthquake',Activity,.5,3,.1,'s','How long you can pull in opposite directions before losing three cases.'],
] as const

function Settings({ rules, apply }: { rules: Rules, apply: (next: Rules) => void }) {
  const [draft,setDraft] = useState(rules)
  const modal = useRef<HTMLDialogElement>(null)
  return <>
    <button className="tt-adjust" aria-label="Run settings" title="Run settings"
      onClick={() => { setDraft(rules); modal.current?.showModal() }}><SlidersHorizontal/></button>
    <dialog ref={modal} aria-label="Run settings" className="tt-dialog">
      <div className="row"><h2>Run settings</h2><button aria-label="Cancel" onClick={() => modal.current?.close()}><X/></button></div>
      <div className="settings">
        {fields.map(field => <Parameter key={field[0]} field={field} value={draft[field[0]]}
          change={v => setDraft({...draft,[field[0]]:v})}/>)}
        <div className="tt-actions">
          <button onClick={() => setDraft(defaults)}><RotateCcw/>Reset</button>
          <button className="tt-go" onClick={() => {modal.current?.close(); apply(draft)}}>Done</button>
        </div>
      </div>
    </dialog>
  </>
}

type Mode = 'ready' | 'running' | 'paused' | 'done'
function direction(held: Set<string>, side: number): Direction {
  const [left,right] = controls[side]
  return (Number(held.has(right))-Number(held.has(left))) as Direction
}

export function Torii({ leave }: {leave: () => void}) {
  const party = useParty()
  const canvas = useRef<HTMLCanvasElement>(null)
  const [g,setGame] = useState(() => new Run())
  const [mode,setMode] = useState<Mode>('ready')
  const [muted,setMuted] = useState(false)
  const [bank] = useState(() => new SoundBank<Cue>(effect))
  const [held] = useState(() => new Set<string>())
  const [taps] = useState(() => new Map<number,string>())
  const [assets] = useState(() => {
    if (typeof Image === 'undefined') return
    const bg = new Image(), team = new Image(), legs = new Image()
    bg.src = new URL('./kyoto.webp',import.meta.url).href
    team.src = new URL('./carriers.webp',import.meta.url).href
    legs.src = new URL('./strides.webp',import.meta.url).href
    return {bg,team,legs}
  })
  const [,redraw] = useState(0)
  const ready = mode==='ready', running = mode==='running'
  const pressed = () => new Set([...held,...taps.values()])
  function switchMode(next: Mode) {
    held.clear()
    taps.clear()
    setMode(next)
  }
  function launch() {
    if (!muted) bank.enable()
    if (mode!=='paused') setGame(new Run(g.rules))
    switchMode('running')
  }

  useEffect(() => () => bank.close(),[bank])
  useEffect(() => {
    const c = canvas.current?.getContext('2d')
    if (!c || !assets) return
    const {bg,team,legs} = assets
    let last = performance.now(), id = 0, elapsed = 0
    function frame(now: number) {
      const dt = (now-last)/1000
      last = now
      elapsed += dt
      if (running && !g.done) {
        const down = pressed()
        const previous = g.event, tension = g.tension
        g.advance(dt,direction(down,0),direction(down,1))
        if (!muted) {
          if (g.event && g.event !== previous) {
            const cue = g.event.kind === 'Earthquake' ? 'quake' : g.event.lost ? 'thump' : 'clear'
            bank.play(g.x>0 ? 1 : 0,cue)
          }
          if (!tension && g.tension) bank.play(0,'warning',{gap:.32})
          if (g.done && g.bags) bank.play(1,'finish')
        }
        if (g.done) switchMode('done')
        redraw(n=>n+1)
      }
      paint(c!,g,bg,team,legs,ready,ready ? now/1000 : g.time+(mode==='done' ? elapsed : 0))
      if (running || ready || elapsed<1.7) id = requestAnimationFrame(frame)
    }
    id = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(id)
  },[g,assets,mode,muted])

  useEffect(() => {
    function down(e: KeyboardEvent) {
      if (mode==='done' && party) return
      if (document.querySelector('.tt-dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return
      if ((e.code==='Escape' && (running || mode==='paused')) || e.code==='Space') {
        e.preventDefault()
        if (!e.repeat) running ? switchMode('paused') : launch()
      } else if (running && controls.some(pair=>pair.includes(e.code))) {
        e.preventDefault()
        held.add(e.code)
      }
    }
    const up = (e: KeyboardEvent) => held.delete(e.code)
    const pause = () => { if (running && !g.done) switchMode('paused') }
    window.addEventListener('keydown',down)
    window.addEventListener('keyup',up)
    window.addEventListener('blur',pause)
    document.addEventListener('visibilitychange',pause)
    return () => {
      window.removeEventListener('keydown',down)
      window.removeEventListener('keyup',up)
      window.removeEventListener('blur',pause)
      document.removeEventListener('visibilitychange',pause)
    }
  },[mode,g,muted])

  const inputs = pressed()
  const danger = Math.abs(g.balance) > .62
  const uneven = g.outOfSync > .25
  const lost = g.event?.lost && g.time - g.event.time < .35
  return <main className="tt-game">
    <div className="tt-stage">
      <canvas ref={canvas} width="1920" height="1080" aria-label="Two carriers balancing a tower of suitcases on a Kyoto shrine path"/>
      <div className="tt-top">
        <button aria-label="All simulations" title="All simulations" onClick={leave}><Grid2X2/></button>
        {!ready && <>
          <div className={'tt-score'+(lost ? ' tt-hit' : '')}><Luggage/> {g.bags} <small>/ {capacity}</small></div>
          <div className={'tt-balance'+(danger || uneven ? ' tt-alert' : '')}>
            <strong>{g.tension > .08 ? 'Pull together!' : uneven ? 'Steer together!' : danger ? 'Slow down!' : 'Balance'}</strong>
            <div><b style={{left:50+g.balance*48+'%'}}/></div>
            {g.tension > 0 && <div className="tt-quake"><span style={{width:g.tension/g.rules.quake*100+'%'}}/></div>}
          </div>
          <div className="tt-clock"><Timer/>{clock(Math.ceil(g.remaining))}</div>
          {running && <button aria-label="Pause run" onClick={()=>switchMode('paused')}><Pause/></button>}
        </>}
        <button className="tt-sound" aria-label={muted ? 'Unmute' : 'Mute'}
          onClick={() => { if (muted) bank.enable(); else bank.close(); setMuted(!muted) }}>
          {muted ? <VolumeX/> : <Volume2/>}
        </button>
      </div>
      {ready && <section className="tt-ticket">
        <div className="tt-route"><span lang="ja">京都</span> KYOTO <i/> 2P CO-OP</div>
        <h1>Torii <em>Tumble</em></h1>
        <p>Carry 20 suitcases through the gates. Every bag you keep for {g.rules.duration} seconds scores a point.</p>
        <div className="tt-keys">
          <span>{party?.names[0] ?? 'Player 1'} <kbd>A</kbd><kbd>D</kbd></span>
          <span>{party?.names[1] ?? 'Player 2'} <kbd>←</kbd><kbd>→</kbd></span>
        </div>
        <p>Steer together in short bursts toward the yellow zone. Moving alone rocks the tower.</p>
        <div className="tt-caution"><Activity/>Pull apart for {g.rules.quake}s and an earthquake knocks off 3 bags!</div>
        <div className="tt-actions">
          <button className="tt-go" onClick={launch}>Start run <kbd>Space</kbd><ArrowRight/></button>
          {!party && <Settings rules={g.rules} apply={rules=>setGame(new Run(rules))}/>}
        </div>
      </section>}
      {running && controls.map((pair,side)=><div className={'tt-pads tt-p'+side} key={side}>
        <b>P{side+1}</b>
        {pair.map((code,i)=><button key={code} aria-label={'Player '+(side+1)+(i?' right':' left')}
          aria-pressed={inputs.has(code)}
          onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);taps.set(e.pointerId,code)}}
          onLostPointerCapture={e=>taps.delete(e.pointerId)}
          onContextMenu={e=>e.preventDefault()}>{side ? (i?'→':'←') : (i?'D':'A')}</button>)}
      </div>)}
      {!ready && !running && <div className="tt-shade">
        <section className="tt-ticket" aria-live="polite">
          <div className="tt-route"><span lang="ja">京都</span> TORII TUMBLE <i/> CO-OP</div>
          {mode==='done' ? <>
            <h2>{!g.bags ? 'Bags down!' : g.bags===capacity ? 'Perfect delivery!' : 'Delivery complete!'}</h2>
            <div className="tt-result"><Luggage/>{g.bags} / {capacity} <small>team score</small></div>
            <p>{g.passed} of {g.index} gates cleared · {g.spills} topples · {g.quakes} quakes</p>
          </> : <><h2>Run paused</h2><p>A / D and ← / → to steer. Keep the white pointer in the marked zone until the gate arrives.</p></>}
          <div className="tt-actions">
            {party && mode==='done' ? <PartyFinish className="tt-go" scores={[g.bags,g.bags]}/> : <>
            <button className="tt-go" onClick={launch}><Play/>{mode==='done' ? 'Run again' : 'Resume'}</button>
            <button className="tt-adjust" onClick={()=>{setGame(new Run(g.rules));switchMode('ready')}}><RotateCcw/>Setup</button></>}
          </div>
        </section>
      </div>}
    </div>
  </main>
}
