import {useEffect,useEffectEvent,useRef,useState} from 'react'
import {ArrowRight, Bug, ChevronLeft, Clock, Gauge, Grid2X2, MoveHorizontal, Pause, RotateCcw, SlidersHorizontal, TimerReset, TrafficCone, Volume2, VolumeX, X, Zap} from 'lucide-react'
import {Parameter, type Field} from '../Parameter'
import {useParty,PartyFinish} from '../party/context'
import {Match, defaults, maxSpeed, immunitySeconds, courses, teams, type DrivingSettings, type Settings} from './race'
import {makeView} from './view'
import {motor} from './audio'
import './drift.css'

const debugFields=[
  ['driftDelay','Drift delay',0,1,.01,'s'],
  ['acceleration','Acceleration',.25,3,.05,'×'],
  ['speed','Top speed',60,maxSpeed,1,'km/h'],
] as const

const tuning:Field[]=[
  ['duration','Run length',Clock,15,90,5,'s','Each driver gets the same time on both courses.'],
  ['speed','Top speed',Gauge,90,maxSpeed,5,'km/h','Maximum straight-line speed.'],
  ['acceleration','Acceleration',Zap,.5,2,.25,'×','Reach top speed earlier or later.'],
  ['drift','Drift angle',RotateCcw,.5,1.5,.25,'×','Increase to swing the rear out further.'],
  ['grip','Rear grip',MoveHorizontal,.5,2,.25,'×','Low grip makes the truck slide longer.'],
  ['steering','Steering response',Gauge,.5,2,.25,'×','How quickly the truck turns into a drift.'],
  ['rollover','Rollover risk',RotateCcw,.5,2,.25,'×','How quickly a handbrake turn tips the truck.'],
  ['density','Obstacle density',TrafficCone,.5,1.5,.25,'×','Increase for shorter gaps between containers.'],
  ['recovery','Crash recovery',TimerReset,.6,2.4,.2,'s','Time before you can steer after crashing.'],
]
type Phase='lobby'|'racing'|'paused'|'handoff'|'finish'
const points=(n:number)=>Math.round(n).toLocaleString('en-US')
const signed=(n:number)=>(n>0?'+':'')+points(n)
const keys=['ArrowLeft','ArrowDown','ArrowRight','KeyA','KeyS','KeyD']

export function Drift({leave}:{leave?:()=>void}){
  const party=useParty()
  const names=party?.names ?? ['Player 1','Player 2']
  const [match,setMatch]=useState(()=>new Match(defaults,party?.seed))
  const [phase,setPhase]=useState<Phase>('lobby')
  const [tune,setTune]=useState(false)
  const [debug,setDebug]=useState(false)
  const [muted,setMuted]=useState(false)
  const [,refresh]=useState(0)
  const remaining=useRef(3)
  const held=useRef(new Set<string>())
  const audio=useRef<ReturnType<typeof motor>|null>(null)
  const screen=useRef<HTMLCanvasElement>(null)
  const draw=useRef<ReturnType<typeof makeView>|null>(null)
  const {driver,run,ghost,round,settings,scores,results}=match
  const racing=phase==='racing',finished=phase==='finish',lobby=phase==='lobby'
  const canDebug=!party && !tune && !finished
  const driftHelp=settings.driftDelay===0?'Steer to drift immediately.':'Hold a turn for '+settings.driftDelay+' seconds to drift.'
  const winner=scores[0]===scores[1]?null:scores[0]>scores[1]?0:1
  const event=run.event && run.time-run.event.at<.8 ? run.event : null
  const delta=ghost ? run.score-ghost.score : 0

  function start(restart=false){
    if(finished){
      if(!party){setMatch(new Match(settings));setPhase('lobby')}
      return
    }
    if(tune || (racing && !restart))return
    if(restart){
      if(!canDebug)return
      match.retry()
      audio.current?.close()
      audio.current=null
      refresh(n=>n+1)
    }
    held.current.clear()
    if(restart || phase!=='paused') remaining.current=3
    if(window.AudioContext) {
      audio.current ??= motor()
      audio.current.mute(muted)
      audio.current.play()
    }
    setPhase('racing')
  }
  function pause(){
    if(racing){
      held.current.clear()
      audio.current?.pause()
      setPhase('paused')
    }
  }
  useEffect(()=>{
    draw.current=makeView(screen.current!)
    return ()=>{audio.current?.close();audio.current=null}
  },[])
  const key=useEffectEvent((e:KeyboardEvent)=>{
      if(e.code==='Escape' && e.type==='keydown' && !e.repeat){
        if(tune)setTune(false)
        else if(phase==='paused')start()
        else pause()
        return
      }
      if(e.type==='keyup')held.current.delete(e.code)
      if(tune || e.target instanceof HTMLInputElement)return
      if(e.code==='Space' && !racing && !(e.target instanceof HTMLButtonElement)){
        e.preventDefault()
        if(e.type==='keydown' && !e.repeat)start()
      }
      if(!racing || !keys.includes(e.code))return
      e.preventDefault()
      if(e.type==='keydown')held.current.add(e.code)
  })
  const stop=useEffectEvent(pause)
  useEffect(()=>{
    function hidden(){if(document.hidden)stop()}
    window.addEventListener('keydown',key);window.addEventListener('keyup',key)
    window.addEventListener('blur',stop);document.addEventListener('visibilitychange',hidden)
    return ()=>{
      window.removeEventListener('keydown',key);window.removeEventListener('keyup',key)
      window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',hidden)
    }
  },[])
  useEffect(()=>{
    if(!racing)return
    let previous=performance.now(),id=0
    function loop(now:number){
      let dt=Math.min(.25,Math.max(0,(now-previous)/1000))
      previous=now
      if(remaining.current>0){
        const elapsed=Math.min(dt,remaining.current)
        remaining.current-=elapsed;dt-=elapsed
      }
      const down=(i:number)=>held.current.has(keys[i])||held.current.has(keys[i+3])
      run.advance(dt,{steer:Number(down(2))-Number(down(0)),brake:down(1)})
      audio.current?.tick(run,remaining.current)
      draw.current?.(match)
      if(run.done){
        audio.current?.close();audio.current=null
        match.finish()
        setPhase(match.done?'finish':'handoff')
        return
      }
      refresh(n=>n+1)
      id=requestAnimationFrame(loop)
    }
    id=requestAnimationFrame(loop)
    return ()=>cancelAnimationFrame(id)
  },[match,run,racing])
  const change=(s:Settings)=>setMatch(new Match(s,match.seed))
  function adjust(values:DrivingSettings) {
    if(!canDebug)return
    if(lobby)change({...settings,driftDelay:values.driftDelay,acceleration:values.acceleration,speed:values.speed})
    else {
      match.tuneLive(values)
      refresh(n=>n+1)
    }
  }
  const tools=<div className="pd-bar">
    {canDebug && <button className="pd-debug-toggle" aria-expanded={debug} onClick={e=>{
      setDebug(!debug);e.currentTarget.blur()
    }}><Bug/>Debug</button>}
    {leave && <button onClick={leave} aria-label={party?'Back to train':'Japan Lab'}><Grid2X2/></button>}
    <button aria-label={muted?'Enable sound':'Mute sound'} onClick={e=>{
      audio.current?.mute(!muted);setMuted(!muted);e.currentTarget.blur()
    }}>{muted?<VolumeX/>:<Volume2/>}</button>
    {racing && <button aria-label="Pause" onClick={pause}><Pause/></button>}
  </div>
  const go=<button className="pd-go" onClick={()=>start()}>{finished?'Rematch':phase==='paused'?'Resume':'Start run'} <ArrowRight/></button>
  return <main className={'pd '+(driver?'pd-panda':'')}>
    <div className={'pd-track'+(run.fever?' pd-fever':'')} hidden={!racing && phase!=='paused'} inert={!racing}>
      <canvas ref={screen} width={1280} height={720} aria-label="Osaka Port drift course"/>
      <div className="pd-hud pd-score"><small>{names[driver]} · Banked</small><b>{points(run.score)}</b></div>
      <div className="pd-hud pd-time"><small>{run.fever?'Fever ×2':'R'+(round+1)+' / 2'}</small><b>{Math.ceil(settings.duration-run.time)}s</b></div>
      <div className="pd-hud pd-speed"><b>{Math.round(run.speed*3.6)}</b><small>km/h</small></div>
      {ghost && <div className="pd-hud pd-ghost">
        <small>{names[1-driver]} · Ghost</small><b>{points(ghost.score)}</b>
        <span>{delta===0?'Level':points(Math.abs(delta))+' pts '+(delta>0?'ahead':'behind')}</span>
      </div>}
      {remaining.current>0?<div className="pd-count"><strong>{Math.ceil(remaining.current)}</strong>{names[driver]} · {ghost?'Chase the ghost':'Set the pace'}</div>:
        <div className="pd-action">
          {run.immunity>0 && <div className="pd-shield">
            Immune · {Math.ceil(run.immunity*10)/10}s <small>Scoring paused</small>
            <span style={{width:run.immunity/immunitySeconds*100+'%'}}/>
          </div>}
          {run.combo>0 && <div>{run.drift>14?run.style:run.linking?'Linking':'Banking'} <strong>+{points(run.combo)} ×{run.multiplier}</strong></div>}
          {event && <div className={run.recovery?'pd-hit':'pd-pop'} key={event.at}>{event.label} {event.value!==0 && signed(event.value)}</div>}
        </div>}
      {run.charge>0 && <div className={'pd-charge'+(run.charge===1?' pd-ready':'')}>
        <small>{run.charge===1?'Drift':run.linking?'Hold to link':'Hold to drift'}</small>
        <div><span style={{width:run.charge*100+'%'}}/></div>
      </div>}
      <div className="pd-input">{['←','↓','→'].map((v,i)=><button key={v} aria-label={['Left','Handbrake','Right'][i]}
        className={held.current.has(keys[i])||held.current.has(keys[i+3])?'pd-down':''}
        onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);held.current.add(keys[i])}}
        onLostPointerCapture={()=>held.current.delete(keys[i])}>{v}</button>)}</div>
    </div>
    {tools}
    {canDebug && debug && <section className="pd-debug" aria-label="Live driving settings">
      <div className="pd-debug-title"><small>Live tuning</small>
        <button onClick={()=>adjust(defaults)}><RotateCcw size={13}/>Reset</button>
      </div>
      {debugFields.map(([key,label,min,max,step,unit])=>{
        const value=settings[key]
        return <div key={key}>
          <label htmlFor={'pd-'+key}>{label}<b>{value.toFixed(key==='speed'?0:2)} {unit}</b></label>
          <input id={'pd-'+key} type="range" aria-label={label} min={min} max={max} step={step} value={value}
            style={{background:'linear-gradient(90deg,var(--cyan) '+(value-min)/(max-min)*100+'%,#414968 0)'}}
            onPointerUp={e=>e.currentTarget.blur()}
            onChange={e=>adjust({...settings,[key]:e.currentTarget.valueAsNumber})}/>
        </div>
      })}
      {(racing||phase==='paused') && <button className="pd-retry" onClick={()=>start(true)}><RotateCcw size={14}/>Retry run</button>}
    </section>}
    {lobby && <div className="pd-lobby" inert={tune}>
      <div className="pd-intro">
        <div className="pd-eyebrow">大阪港　/　Osaka Port</div>
        <h1>Pangers<br/><em>Drift</em></h1>
        <div className="pd-format">2 players　 /　 2 rounds　 /　 {settings.duration}s per run</div>
        <p>Chase your rival’s ghost, then swap the order. Highest two-run total wins.</p>
        <div className="pd-keys"><kbd>←</kbd><kbd>→</kbd> Steer <kbd>↓</kbd> Handbrake</div>
        <p>{driftHelp} Hold the opposite turn to chain slides. Release to bank.</p>
        <div className="pd-start">{go}<button className="pd-tune" onClick={()=>setTune(true)}><SlidersHorizontal/> Tuning</button></div>
        <div className="pd-first">{names[0]} starts · {teams[0]}</div>
      </div>
    </div>}
    {tune && <div className="pd-shade"><section className="pd-card pd-settings">
      <button className="pd-x" onClick={()=>setTune(false)} aria-label="Close tuning"><X/></button>
      <h2>Truck tuning</h2>
      <p>Same setup for both drivers across all four runs.</p>
      <div className="pd-fields">{tuning.map(field=>{
        const k=field[0] as keyof Settings
        return <Parameter key={k} field={field} value={settings[k]} change={v=>change({...settings,[k]:Number(v.toFixed(2))})}/>
      })}</div>
      <div className="pd-start"><button className="pd-go" onClick={()=>setTune(false)}><ChevronLeft/>Done</button>
      <button className="pd-tune" onClick={()=>change(defaults)}>Reset defaults</button></div>
    </section></div>}
    {phase==='paused' && <div className="pd-shade"><section className="pd-card"><div className="pd-eyebrow">{courses[round]}</div><h2>Paused</h2>
      <p>{driftHelp} Add ↓ for a sharper slide. Let go to bank your points.</p>{go}</section></div>}
    {(phase==='handoff'||finished) && <div className="pd-shade"><section className="pd-card">
      <div className="pd-eyebrow">{finished?'大阪港　/　Final standings':'Round '+(round+1)+' of 2 · '+courses[round]}</div>
      <h2>{finished?winner===null?'Dead heat!':names[winner]+' wins!':names[driver]+(match.turn===2?' goes again':' to drive')}</h2>
      {!finished && <p>{teams[driver]} · {ghost?'Chase '+names[1-driver]+'’s ghost.':'New course. Set the ghost for '+names[0]+'.'}</p>}
      <table><thead><tr><th>Driver</th><th>R1</th><th>R2</th><th>Total</th></tr></thead>
        <tbody>{names.map((n,i)=><tr key={i}><th>{n}</th>{[i,3-i].map(j=><td key={j}>{j<results.length?points(results[j]):'—'}</td>)}<td>{points(scores[i])}</td></tr>)}</tbody>
      </table>
      {finished && party?<PartyFinish className="pd-go" scores={scores}/>:go}
    </section></div>}
  </main>
}
