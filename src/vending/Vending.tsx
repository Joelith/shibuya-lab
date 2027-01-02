import { useEffect, useRef, useState } from 'react'
import { Bird, Gauge, Grid2X2, Pause, Play, RotateCcw, SlidersHorizontal, Timer, Volume2, VolumeX } from 'lucide-react'
import { Parameter, clock, type Field } from '../Parameter'
import { PartyFinish, useParty } from '../party/context'
import { SoundBank } from '../SoundBank'
import { Sprites, Street } from './Art'
import { render, type Cue } from './effects'
import { defaults, items, keys, pace, Round, sides, type Kind } from './round'
import './vending.css'

const fields = [
  ['duration','Round length',Timer,15,90,5,'s','The last few seconds are always the fastest.'],
  ['birds','Bird poo',Bird,0,35,1,'%','Chance of a bird dropping instead of a drink.'],
  ['speed','Game speed',Gauge,60,140,5,'%','Changes both the drop frequency and the time you have to react.'],
] as const satisfies readonly Field[]
const kinds = Object.keys(items) as Kind[]
const labels = [['A','D'],['←','→']]
type Mode = 'ready' | 'play' | 'pause' | 'over'

export function Vending({leave}:{leave?:()=>void}) {
  const party = useParty()
  const names = party?.names ?? ['Player 1','Player 2']
  const [mode,setMode] = useState<Mode>('ready')
  const [settings,setSettings] = useState(defaults)
  const [tuning,tune] = useState(false)
  const [round,setRound] = useState(()=>new Round())
  const [bank] = useState(()=>new SoundBank<Cue>(render))
  const [muted,mute] = useState(false)
  const [,refresh] = useState(0)
  const held = useRef(new Set<string>()).current
  const live = mode==='play', ready = mode==='ready', over = mode==='over'
  const remaining = settings.duration-round.time
  const rate = pace(round.progress)*settings.speed/100

  function toggle() {
    if (live) {
      setMode('pause')
      return
    }
    if (over && party) return
    if (ready || over) {
      setRound(new Round(settings,party?.seed))
      tune(false)
    }
    if (!muted) {
      bank.enable()
      bank.play(0,'quake')
    }
    setMode('play')
  }

  useEffect(()=>()=>bank.close(),[bank])
  useEffect(()=>{
    let last = performance.now(), frame = 0
    function tick(now:number) {
      const before = round.time
      const hits = round.advance(Math.max(0,now-last)/1000,held)
      last = now
      if (!muted) {
        for (const hit of hits) bank.play(hit.side,hit.kind,{gap:.05,pitch:hit.side ? 1.13 : 1})
        if (Math.floor(round.time/3)>Math.floor(before/3)) bank.play(0,'quake',{gain:.7})
      }
      if (round.done) {
        if (!muted) bank.play(0,'end')
        setMode('over')
      } else {
        refresh(n=>n+1)
        frame = requestAnimationFrame(tick)
      }
    }
    if (live) frame = requestAnimationFrame(tick)
    function key(e:KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return
      if (e.code==='Space' || (e.code==='Escape' && (live || mode==='pause'))) {
        e.preventDefault()
        if (e.type==='keydown' && !e.repeat) toggle()
      } else if (live && keys.some(pair=>pair.includes(e.code))) {
        e.preventDefault()
        if (e.type==='keydown') held.add(e.code)
        else held.delete(e.code)
      }
    }
    const pause = ()=>{if (live && !round.done) setMode('pause')}
    window.addEventListener('blur',pause)
    document.addEventListener('visibilitychange',pause)
    window.addEventListener('keydown',key)
    window.addEventListener('keyup',key)
    return ()=>{
      cancelAnimationFrame(frame)
      held.clear()
      window.removeEventListener('blur',pause)
      document.removeEventListener('visibilitychange',pause)
      window.removeEventListener('keydown',key)
      window.removeEventListener('keyup',key)
    }
  },[mode,round,settings,muted,party,bank,held])

  return <main className={'vq-game vq-'+mode}>
    <Sprites/>
    <div className="vq-bar">
      {leave && <button aria-label="All simulations" onClick={leave}><Grid2X2/></button>}
      {live ? <>
        {sides.map(side=><div key={side} className={'vq-player vq-team'+side}>
          <b>{names[side]}</b>
          <div className="vq-keys">{keys[side].map((code,i)=><button key={code} aria-label={names[side]+(i?' right':' left')}
            className={held.has(code)?'vq-held':''}
            onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId); held.add(code)}}
            onLostPointerCapture={()=>held.delete(code)}>{labels[side][i]}</button>)}</div>
          <strong>{round.scores[side]}</strong>
        </div>)}
        <div className={'vq-time'+(remaining<=6?' vq-rush':'')}>
          <strong>{clock(Math.ceil(remaining))}</strong>
          <span>{remaining<=6?'PANIC!':rate.toFixed(1)+'× SPEED'}</span>
        </div>
        <button aria-label="Pause" onClick={toggle}><Pause/></button>
      </> : <b>YOKOHAMA　横浜</b>}
      <button aria-label={muted?'Unmute':'Mute'} onClick={()=>{if (muted) bank.enable(); else bank.close(); mute(!muted)}}>
        {muted?<VolumeX/>:<Volume2/>}
      </button>
    </div>
    <Street round={round}/>
    {!live && <div className="vq-overlay">
      <section className="vq-card">
        <div className="vq-kicker">{over?'FINAL SCORE':mode==='pause'?'TIME OUT':'2P VERSUS'} <i/> {settings.duration} SEC</div>
        <h1>{over ? round.winner===null?'Draw!':names[round.winner]+' wins!' :
          ready ? <>Vending <em>Quake</em></> : 'Paused'}</h1>
        {!over && <p>Slide under falling drinks to catch them. Closest palm wins. Dodge the bird poo as the quake speeds up!</p>}
        <div className="vq-guide">
          {kinds.map(kind=><div key={kind}>
            <svg viewBox="-46 -46 92 92" aria-hidden="true"><use href={'#vq-'+kind} transform="rotate(12)"/></svg>
            <span>{items[kind].name}</span>
            <strong style={{color:kind==='soda'?'#ff8089':items[kind].color}}>{kind!=='poo'&&'+'}{items[kind].points}</strong>
          </div>)}
        </div>
        <div className="vq-roster">
          {sides.map(side=><div key={side} className={'vq-team'+side}>
            <b>{names[side]}</b>
            {over ? <><span>{round.caught[side].soda+round.caught[side].ramune+round.caught[side].gold} drinks · {round.caught[side].poo} splats</span>
              <strong>{round.scores[side]}</strong></> :
              <>{labels[side].map(key=><kbd key={key}>{key}</kbd>)}</>}
          </div>)}
        </div>
        {ready && !party && tuning && <div className="vq-settings">
          {fields.map(field=><Parameter key={field[0]} field={field} value={settings[field[0]]}
            change={v=>setSettings({...settings,[field[0]]:v})}/>)}
          <button onClick={()=>setSettings(defaults)}><RotateCcw/>Defaults</button>
        </div>}
        <div className="vq-actions">
          {over && party ? <PartyFinish scores={round.scores} className="vq-start"/> :
            <button className="vq-start" onClick={toggle}><Play fill="currentColor"/>{ready?'Start quake':over?'Play again':'Resume'} <kbd>Space</kbd></button>}
          {ready && !party && <button aria-label="Game settings" aria-expanded={tuning} onClick={()=>tune(!tuning)}><SlidersHorizontal/></button>}
          {over && !party && <button aria-label="Back to setup" onClick={()=>setMode('ready')}><RotateCcw/></button>}
        </div>
      </section>
    </div>}
  </main>
}
