import { PartyFinish, useParty } from '../party/context'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeftRight, ChevronLeft, ChevronRight, ChevronsRight, Dices, Grid2X2, Music, Pause, Play,
  RotateCcw, Trophy, Volume2, VolumeX, Waves } from 'lucide-react'
import { SoundBank } from '../SoundBank'
import { district, landmarkValue, playback, simulate, startingTower, tiers } from './chain'
import { SkylineMusic } from './music'
import { CityPlanner } from './CityPlanner'
import { impactBeats } from './planner'
import { createView } from './view'
import './topple.css'

function sound(cue:'crack'|'crash',rate:number) {
  const hit = cue==='crack'
  const data = new Float32Array(Math.round(rate*(hit ? .32 : 1.2)))
  let bass=0
  for (let i=0;i<data.length;i++) {
    const t=i/rate, u=i/data.length
    const noise = Math.random()*2-1
    bass += (noise-bass)*(hit ? .17 : .035)
    const rumble = bass*2+Math.sin(2*Math.PI*(hit?142:61)*t/(1+t))*.33
    data[i] = (.32*rumble+.12*noise*Math.exp(-13*u))*Math.exp(-4*u)*Math.min(1,t*300)*(1-u)
  }
  return data
}

const degree = Math.PI/180
const storage = 'japan-lab.topple.best'
function highScore() {
  try { return Number(localStorage.getItem(storage)) || 0 } catch { return 0 }
}
type Mode = 'aim'|'play'|'paused'|'done'
export function Topple({leave}:{leave?:()=>void}) {
  const party = useParty()
  const canvas = useRef<HTMLCanvasElement>(null)
  const badge = useRef<HTMLButtonElement>(null)
  const view = useRef<ReturnType<typeof createView>>(undefined)
  const [bank] = useState(()=>new SoundBank(sound))
  const [muted,mute] = useState(false)
  const [music] = useState(()=>new SkylineMusic())
  const [musicOn,setMusic] = useState(true)
  const [seed,setSeed] = useState(()=>party?.seed ?? Math.floor(Math.random()*1_000_000))
  const city = useMemo(()=>district(seed),[seed])
  const [picked,select] = useState<number>()
  const index=picked ?? startingTower(city)
  const [angle,aim] = useState(0)
  const [yaw,rotate] = useState(0)
  const [mode,setMode] = useState<Mode>('aim')
  const shot = useMemo(()=>simulate(city,index,angle),[city,index,angle])
  const chain = mode==='aim' ? undefined : shot
  const beats=useMemo(()=>chain ? impactBeats(chain.falls) : [],[chain])
  const [down,setDown]=useState(0)
  const firstHit = shot.falls[1]?.cause==='hit' ? shot.falls[1].index : undefined
  const [best,setBest] = useState(highScore)
  const [error,setError] = useState(false)
  const [count,setCount] = useState(0)
  const [slow,setSlow] = useState('')
  const time = useRef(0)
  const drag = useRef<{x:number,y:number,id:number}|undefined>(undefined)
  const aiming = mode==='aim', playing = mode==='play', paused = mode==='paused'
  const falls = chain?.falls.slice(0,count) ?? []
  const score = falls.reduce((sum,f)=>sum+f.points,0)
  const latest = falls.at(-1)
  const waves = falls.filter(f=>f.cause==='wave').length

  const fragments = falls.filter(f=>f.cause==='section').length
  const landmarkDown = falls.some(f=>city[f.index].landmark)
  const chosen=city[index]
  const musicLevel=slow ? .12 : playing ? .24 : .32
  function unlock() {
    if (muted || paused) return
    music.play(bank.enable())
    music.volume(musicOn ? musicLevel : 0)
  }
  function targetLandmark() {
    unlock()
    const tower=city.find(t=>t.landmark)!
    aim(Math.atan2(tower.z-city[index].z,tower.x-city[index].x))
  }

  function start() {
    unlock()
    drag.current=undefined
    time.current=0
    setCount(1)
    setSlow('')
    setMode('play')
  }
  function reset(shuffle=false) {
    drag.current=undefined
    if (shuffle) {
      const next=(seed+1+Math.floor(Math.random()*999999))%1_000_000
      setSeed(next)
      select(undefined)
      aim(0)
      rotate(0)
    }
    setDown(0)
    setCount(0)
    setSlow('')
    setMode('aim')
  }

  useEffect(()=>{
    try { view.current=createView(canvas.current!,city) }
    catch { setError(true) }
    return ()=>{view.current?.dispose();view.current=undefined}
  },[city])
  useEffect(()=>{
    const prepare=window.setTimeout(()=>music.prepare(),100)
    return ()=>{window.clearTimeout(prepare);bank.close()}
  },[bank,music])
  useEffect(()=>{
    music.volume(musicOn && !muted && !paused ? musicLevel : 0)
    if (paused) music.pause()
  },[music,musicOn,muted,paused,musicLevel])
  useEffect(()=>{
    const pause=()=>{if(playing) setMode('paused'); music.pause()}
    function key(e:KeyboardEvent) {
      if (mode==='done' && party) return
      if (e.metaKey || e.altKey || e.ctrlKey) return
      if (e.code==='Space' && e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible')) return
      if (e.code==='Space' || e.code==='Escape') {
        e.preventDefault()
        if (e.repeat) return
        if (paused && !muted) music.play(bank.enable())
        if (playing || paused) setMode(playing?'paused':'play')
        else if (!aiming) reset()
        else if (e.code==='Space') start()
      } else if (aiming && (e.code==='ArrowLeft' || e.code==='ArrowRight')) {
        e.preventDefault()
        unlock()
        aim(a=>a+(e.code==='ArrowLeft'?-1:1)*(e.shiftKey?1:5)*degree)
      }
    }
    window.addEventListener('keydown',key)
    window.addEventListener('blur',pause)
    return ()=>{window.removeEventListener('keydown',key);window.removeEventListener('blur',pause)}
  })

  useEffect(()=>{
    const stage=view.current
    if (!stage) return
    let frame=0, then=performance.now(), lastDraw=-Infinity
    function tick(now:number) {
      frame=requestAnimationFrame(tick)
      if (!playing && now-lastDraw<(chain?250:50)) return
      lastDraw=now
      const dt=Math.max(0,Math.min(.08,(now-then)/1000))
      then=now
      if (playing && chain) {
        const previous = time.current
        const {rate,special}=playback(chain,previous)
        time.current += dt*rate
        const t=time.current
        setSlow(special ? 'Observation tower' : rate<1 ? 'Final impact　•　¼ speed' : '')
        let started=0
        for (const f of chain.falls) {
          if (f.at>t) break
          started++
          if (muted) continue
          const side = city[f.index].x<0 ? 0 : 1
          if (f.at>previous || (previous===0 && f.at===0))
            bank.play(side,'crack',{gap:.06,pitch:rate<1 ? .57 : 1,gain:.69})
          if (f.end>previous && f.end<=t)
            bank.play(side,'crash',f===chain.last || f===chain.landmark
              ? {pitch:.51,gain:1.2} : {gap:.12,pitch:f.radius ? .73 : 1})
        }
        setCount(started)
        let landed=0
        while (landed<beats.length && t>=beats[landed]) landed++
        setDown(landed)
        if (t>=chain.last.end+1.36) {
          setMode('done')
          const record=Math.max(best,highScore(),chain.score)
          setBest(record)
          try { localStorage.setItem(storage,String(record)) } catch { /* private browsing */ }
        }
      }
      stage!.draw(index,angle,yaw,chain,chain?time.current:now/1000,firstHit,badge.current)
    }
    frame=requestAnimationFrame(tick)
    return ()=>cancelAnimationFrame(frame)
  },[playing,city,chain,beats,index,angle,yaw,bank,muted,firstHit,best])

  function resume() {
    if (!muted) music.play(bank.enable())
    setMode('play')
  }
  return <main className="topple" data-mode={mode}>
    <canvas ref={canvas} aria-label="Tokyo Bay. Select an outer tower and drag to aim."
      style={{cursor:aiming?'crosshair':'default'}}
      onPointerDown={e=>{
        if (!aiming || e.button!==0 || drag.current || !view.current) return
        unlock()
        e.currentTarget.setPointerCapture(e.pointerId)
        const tower=view.current.pick(e.clientX,e.clientY)
        drag.current={id:e.pointerId,x:e.clientX,y:e.clientY}
        const hit=city[tower]
        if (hit?.outer) select(tower)
        else if (hit) aim(Math.atan2(hit.z-chosen.z,hit.x-chosen.x))
      }}
      onPointerMove={e=>{
        const p=drag.current
        if (!aiming || !p || p.id!==e.pointerId || !view.current) return
        const dx=e.clientX-p.x,dy=e.clientY-p.y
        if (Math.hypot(dx,dy)>6) aim(view.current.direction(dx,dy))
      }}
      onLostPointerCapture={()=>{drag.current=undefined}}/>
    {aiming && !error && <button className="tp-prize" ref={badge} onClick={targetLandmark}
      aria-label="Aim at the observation tower" title="Aim at the observation tower">
      <Trophy size={14}/>{landmarkValue.toLocaleString()} pts
    </button>}
    <div className="tp-top">
      <div className="tp-brand">
        {leave && <button title="All games" aria-label="All games" onClick={leave}><Grid2X2/></button>}
        <div><h1>Sky <em>Scrapper</em></h1><small>{party ? party.names[party.turn] + ' · Turn ' + (party.turn+1) + ' / 2' : 'Tokyo Bay　/　東京湾'}</small></div>
      </div>
      <div className="tp-stats">
        <div><small>Score</small><b>{score.toLocaleString()}</b></div>
        <div><small><Trophy size={12}/> Best</small><b>{best.toLocaleString()}</b></div>
        {(playing || paused) && <button title={paused?'Resume':'Pause'} aria-label={paused?'Resume':'Pause'}
          onClick={()=>paused?resume():setMode('paused')}>{paused?<Play/>:<Pause/>}</button>}
        <button aria-label="Background music" aria-pressed={musicOn}
          title={musicOn?'Mute music':'Enable music'} onClick={()=>{
            if (!musicOn && !muted && !paused) music.play(bank.enable())
            setMusic(!musicOn)
          }}><Music/></button>
        <button title={muted?'Unmute':'Mute'} aria-label={muted?'Unmute':'Mute'}
          onClick={()=>{if(muted && !paused) music.play(bank.enable()); else bank.close(); mute(!muted)}}>{muted?<VolumeX/>:<Volume2/>}</button>
      </div>
    </div>
    {error ? <div className="tp-modal"><div>Sky Scrapper needs WebGL 2. Enable hardware acceleration and reopen the game.</div></div> :
    aiming ? <div className="tp-dock" onPointerDown={unlock}>
      <div className="tp-guide"><b>Pick an outer tower.</b> Drag to aim.  {firstHit===undefined?'No direct hit':city[firstHit].landmark?'Tower · 1,000 pts':'First hit · '+city[firstHit].height*10+' m'}</div>
      <div className="tp-bar">
        {!party && <button onClick={()=>reset(true)} title="New city"><Dices/>New city</button>}
        <button onClick={()=>rotate(y=>y+Math.PI/2)} title="Rotate view"><ArrowLeftRight/>View</button>
        <div className="tp-angle">
          <button aria-label="Aim left" onClick={()=>aim(a=>a-5*degree)}><ChevronLeft/></button>
          <div><small>{chosen.height*10} m</small><b>{(Math.round(angle/degree)%360+360)%360}°</b></div>
          <button aria-label="Aim right" onClick={()=>aim(a=>a+5*degree)}><ChevronRight/></button>
        </div>
        <button className="tp-go" onClick={start}>Push <ChevronsRight/></button>
      </div>
      <div className="tp-note" aria-label="Shockwave radius by roof colour">
        <Waves size={16}/>
        {Object.entries(tiers).map(([name,tier])=><span key={name} className={chosen.tier===name?'tp-current':''}>
          <i style={{background:'#'+tier.color.toString(16)}}/>{name} {tier.radius ? tier.radius*10+'m' : '0'}
        </span>)}
      </div>
    </div> : playing ? <div className="tp-feed" hidden={down===city.length && !slow}>
      <small>{slow || 'Chain reaction'}</small>
      {slow==='Observation tower' ? <strong className="tp-bonus">+{landmarkValue.toLocaleString()} pts</strong> :
        latest && latest.points>0 && <strong key={count}>
          {latest.cause==='wave'?'Shockwave ':latest.cause==='section'?'Flying section ':''}+{latest.points}</strong>}
    </div> : <div className="tp-modal"><div>
      <small>Tokyo Bay　/　District {seed}</small>
      <h1>{paused?'Paused':count===1?'Missed the row!':count===city.length?'City cleared!':count+' towers down!'}</h1>
      <p>{count===1 && !paused?'Aim along a row to keep the chain going.':
        (count-1-waves-fragments)+' direct　·　'+fragments+' by section　·　'+waves+' by wave'}</p>
      {landmarkDown && <div className="tp-earned"><Trophy size={16}/> Observation tower +{landmarkValue.toLocaleString()}</div>}
      {!paused && <strong>{score.toLocaleString()} pts</strong>}
      {party && !paused ? <PartyFinish className="tp-go" scores={[score,0]}/> :
      <button className="tp-go" onClick={()=>paused?resume():reset()}>{paused?<Play/>:<RotateCcw/>}{paused?'Resume':'Try again'}</button>}
      {!party && <button onClick={()=>reset(!paused)}>{paused?'Restart':'New city'}</button>}
    </div></div>}
    {!error && <CityPlanner down={down} total={city.length}/>}
  </main>
}
