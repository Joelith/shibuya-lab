import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrowRight, ArrowRightLeft, Grid2X2, Pause, Play, RotateCcw, Star, Timer, TrainFront, Trophy, Volume2, VolumeX } from 'lucide-react'
import { PartyFinish, useParty } from '../party/context'
import { SoundBank } from '../SoundBank'
import { clock } from '../Parameter'
import { LineBadge, MetroMap, Portrait, colors } from './Map'
import { linesAt, routes, terminal } from './network'
import { actions, controls, duration, Race, services, travel, type Side } from './race'
import { render, type Cue } from './effects'
import './metro.css'

const keys = [['A','S','D'],['←','↓','→']]
type Mode = 'ready' | 'play' | 'pause' | 'over'
type Input = (side: Side,index: number)=>void
function Platform({side,race,name,act,live}:{side:Side,race:Race,name:string,act:Input,live:boolean}) {
  const p = race.players[side]
  const train = race.train(side)
  const options = linesAt(p.stop)
  const end = terminal(p.line,p.dir)
  const locked = terminal(p.line,p.dir===1?-1:1)===p.stop
  const service = p.trip?.service ?? train.service
  const arrival = p.trip?.end ?? train.landing.stop
  const count = p.trip?.count ?? train.landing.count
  const destination = arrival===race.target
  const tripTime = p.trip ? travel-(p.trip.at-race.time) : 0
  const fade = Math.min(1,tripTime/.29)
  const scored = race.last && race.time-race.last.at<1.25 && race.last.sides.includes(side)
  const unavailable = [options.length===1,locked,!train.open]
  return <section className="md-platform" style={{'--rider':colors[side]} as CSSProperties} aria-label={name}>
    <div className="md-station">
      <Portrait side={side}/><b>{name}</b><strong>{p.stop}</strong>
      <span><Trophy/>{p.score}</span>
    </div>
    <div className="md-direction">
      {options.map(l=><span key={l} className={p.line===l?'md-current':''}><LineBadge line={l}/>{p.line===l && routes[l].name}</span>)}
      <span className="md-bound"><ArrowRight/> Toward {end}</span>
    </div>
    <div className="md-scene" key={p.stop}>
      <div className={'md-train md-car'+service} style={{transform:`translateX(${p.trip?0:train.position*110}%) scaleX(${p.dir})`}}/>
      <div className={'md-rider md-side'+side} style={{transform:`translateX(${Math.min(1,tripTime*4)*72}%) scale(${1-.28*fade})`}}/>
      {scored && <strong key={race.last!.at} className="md-point">+1 · {race.last!.stop}</strong>}
      {p.trip && <div className="md-tunnel" style={{opacity:fade}}><TrainFront/> {arrival}</div>}
    </div>
    <div className={'md-departure'+(destination?' md-hit':'')}>
      <div>
        <small>{services[service].name} · {count} {count===1?'stop':'stops'}</small>
        <strong>{destination && <Star fill="currentColor"/>}{arrival}</strong>
      </div>
      <div>
        <b>{p.trip ? 'In transit' : train.state}</b>
        <small>{p.trip ? (p.trip.at-race.time).toFixed(1)+'s' : 'Next · '+services[train.next].name}</small>
      </div>
      <i style={{width:(p.trip?tripTime/travel:train.remaining)*100+'%'}}/>
    </div>
    <div className="md-buttons">
      {actions.map((action,i)=><button key={action} onClick={()=>act(side,i)}
        aria-label={`Player ${side+1} ${action}`} disabled={!live || !!p.trip || unavailable[i]}>
        <kbd>{keys[side][i]}</kbd>{action}
      </button>)}
    </div>
  </section>
}

export function Metro({leave}:{leave?:()=>void}) {
  const party = useParty()
  const [race,setRace] = useState(()=>new Race())
  const [mode,setMode] = useState<Mode>('ready')
  const [bank] = useState(()=>new SoundBank<Cue>(render))
  const [muted,mute] = useState(false)
  const [,refresh] = useState(0)
  const last = useRef(0)
  const live = mode==='play', ready = mode==='ready', over = mode==='over'
  const names = party?.names ?? ['P1','P2']
  const [a,b] = race.players
  const winner = a.score===b.score ? null : a.score>b.score ? 0 : 1
  function landing(side:Side) {
    if (ready || over) return
    const p = race.players[side]
    if (p.trip) return p.trip.end
    const train = race.train(side)
    if (train.state!=='Departing') return train.landing.stop
  }
  function toggle() {
    if (live) {
      advance()
      if (!race.done) setMode('pause')
      return
    }
    if (over && party) return
    if (!muted) bank.enable()
    if (over) setRace(new Race())
    last.current = performance.now()
    setMode('play')
  }
  function advance() {
    if (!live || race.done) return
    const now = performance.now()
    const previous = race.last
    race.advance((now-last.current)/1000)
    last.current = now
    if (previous!==race.last && !muted) race.last?.sides.forEach(side=>bank.play(side,'score'))
    if (race.done) {
      setMode('over')
      if (!muted) bank.play(0,'stop')
    }
    refresh(n=>n+1)
  }
  function act(side:Side,index:number) {
    if (!live) return
    advance()
    if (race.act(side,actions[index]) && !muted) bank.play(side,index===2?'board':'change',{gap:.06})
  }
  useEffect(()=>()=>bank.close(),[bank])
  useEffect(()=>{
    let frame = 0
    function tick() {
      advance()
      if (!race.done) frame = requestAnimationFrame(tick)
    }
    if (live) frame = requestAnimationFrame(tick)
    function key(e:KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.code==='Space' || (e.code==='Escape' && (live || mode==='pause'))) {
        e.preventDefault()
        if (!e.repeat) toggle()
        return
      }
      if (live) for (const side of [0,1] as const) {
        const action = controls[side].indexOf(e.code)
        if (action>=0) {
          e.preventDefault()
          if (!e.repeat) act(side,action)
        }
      }
    }
    const pause = ()=>{if (live && !race.done) toggle()}
    window.addEventListener('keydown',key)
    window.addEventListener('blur',pause)
    document.addEventListener('visibilitychange',pause)
    return ()=>{
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown',key)
      window.removeEventListener('blur',pause)
      document.removeEventListener('visibilitychange',pause)
    }
  },[mode,race,muted,bank])

  return <main className="md-game">
    <div className="md-top">
      {leave && <button aria-label="All simulations" onClick={leave}><Grid2X2/></button>}
      <h1><TrainFront/>Tokyo Metro Dash</h1>
      <div className="md-target" key={race.target}><Star fill="currentColor"/><small>Race to</small><b>{race.target}</b></div>
      <div className="md-clock"><Timer/>{clock(Math.ceil(duration-race.time))}</div>
      <button aria-label={muted?'Unmute':'Mute'} onClick={()=>{if(muted)bank.enable();else bank.close();mute(!muted)}}>
        {muted?<VolumeX/>:<Volume2/>}
      </button>
      {live && <button aria-label="Pause race" onClick={toggle}><Pause/></button>}
    </div>
    <div className="md-board">
      <MetroMap target={race.target} a={a.stop} b={b.stop} lineA={a.line} lineB={b.line} landingA={landing(0)} landingB={landing(1)}/>
      <div className="md-platforms">
        {([0,1] as const).map(side=><Platform key={side} {...{side,race,act,live}} name={names[side]}/>)}
        {!live && <div className="md-curtain">
          <section className="md-intro">
            <div className="md-kicker"><TrainFront/> TOKYO · 東京 <i/> 2P VERSUS</div>
            <h2>{ready?'Tokyo Metro Dash':over?winner===null?'It’s a draw!':names[winner]+' wins!':'Race paused'}</h2>
            {over ? <div className="md-tally">{[a,b].map((p,i)=><div key={i} style={{background:colors[i]}}>{names[i]}<strong>{p.score}</strong></div>)}</div> : <>
              <p>Beat your rival to the <strong>★ station</strong> for a point. Then chase the next star. Score the most points in 90 seconds to win.</p>
              <div className="md-guide">
                <b/><b><Portrait side={0}/>{names[0]}</b><b><Portrait side={1}/>{names[1]}</b>
                {['Switch line','Reverse','Board train'].map((title,i)=><div key={title}>
                  <span>{i===0 ? <ArrowRightLeft/> : i===1 ? <RotateCcw/> : <TrainFront/>}{title}</span>
                  <kbd>{keys[0][i]}</kbd><kbd>{keys[1][i]}</kbd>
                </div>)}
              </div>
              <p>Change lines at the large circles. Follow your red dashes or blue dots to the landing ring. Every ride takes {travel}s, even if it skips stops.</p>
            </>}
            {over && party ? <PartyFinish scores={race.scores} className="md-start"/> :
              <button className="md-start" onClick={toggle}><Play fill="currentColor"/>{ready?'Start race':over?'Race again':'Resume'}<kbd>Space</kbd></button>}
            {over && !party && <button className="md-reset" onClick={()=>{setRace(new Race());setMode('ready')}}><RotateCcw/>Back to setup</button>}
          </section>
        </div>}
      </div>
    </div>
  </main>
}
