import { useEffect, useRef, useState } from 'react'
import { ArrowRight, LayoutGrid, Pause, Play, RotateCcw, Trophy, UserRound } from 'lucide-react'
import { PartyFinish, useParty } from '../party/context'
import { Athlete } from './Athlete'
import { DifficultyControls } from './Controls'
import { Flyby, Meter } from './Distraction'
import { Reaction } from './Reaction'
import { arrows, decoyTarget, defaults } from './attempt'
import { bindings, ChickenMatch, choiceTime, labels, prizes, type Flipper, type Side } from './duel'
import { temples } from './temples'

const sides = [0,1] as const
const moves = ['Takeoff','Tuck','Extend']
const points = (n:number)=>n.toLocaleString('en-US')
const active = (m:ChickenMatch)=>m.phase==='countdown'||m.phase==='live'

function Lane({player:p,side,name,score,play,send}:{
  player:Flipper; side:Side; name:string; score:number; play:boolean; send:(i:number)=>void
}) {
  const a = p.attempt
  const live = play && p.state==='flipping' && !p.fall
  const timing = live && a.phase==='timing'
  const waiting = live && a.phase==='moving'
  const hit = a.hits[a.index]
  const obstacle = live && a.distraction
  const keys = labels[side]
  const choice = p.state==='choice'
  const prize = prizes[p.rotation]
  const move = p.rotation && a.index===0 ? 'Spin' : moves[a.index]
  const button = (i:number, text:string, enabled=true) =>
    <button key={i} aria-label={name+' '+text+' '+keys[i]} disabled={!enabled}
      onPointerDown={e=>{ if (e.button===0) send(i) }}
      onClick={e=>{if (e.detail===0) send(i)}}>
      <kbd>{keys[i]}</kbd>{text}
    </button>
  return <section className={'fc-lane fc-p'+side} aria-label={name}>
    <div className="fc-stage">
      <Athlete body={p.body} fall={p.fall} time={a.elapsed}/>
      {live && <Meter value={a.pointer} target={a.target}/>}
      {obstacle && (obstacle.kind==='decoy' ?
        <Meter value={1-obstacle.progress} target={decoyTarget(a.target)} decoy/> : <Flyby {...obstacle}/>)}
      {p.finished && <Reaction rank={p.fall ? null : p.flawless ? 'S' : 'A'}/>}
      <div className="fc-score">
        <strong>{name}</strong><Trophy/>{points(score)}
      </div>
      {play && <div className="fc-prompt">
        {p.fall ? <strong className="fc-fail">{a.hits[a.index]} · Wipeout!</strong> :
          p.finished ? <strong className="fc-win">{p.flawless?'Flawless!':'Landed!'} +{points(p.points)}</strong> :
          choice ? <strong>Land or risk it? · {Math.ceil(choiceTime-p.elapsed)}s</strong> :
          p.state==='landing' ? <strong>Landing…</strong> : <>
            <small>Flip {p.rotation+1} · {points(prize)} pts</small>
            {timing ? <strong>{move} <kbd>{keys[p.requested]}</kbd></strong> :
              <strong className={hit}>{hit}{a.index===0 && <> · Next <kbd>{keys[arrows.indexOf(a.tuck)]}</kbd></>}</strong>}
          </>}
      </div>}
    </div>
    <div className="fc-input">
      {choice ? <>
        {button(0,'Land +'+points(prize))}
        {button(3,'Risk '+points(prizes[p.rotation+1]))}
        <i style={{width:(1-p.elapsed/choiceTime)*100+'%'}}/>
      </> : p.finished ? <strong>{p.fall ? 'Crashed on flip '+(p.rotation+1)+' · 0 pts' : points(p.points)+' pts banked · '+(p.rotation+1)+(p.rotation?' flips':' flip')}</strong> :
        !play ? <strong>{name} · {keys[4]} + {side?'arrows':'WASD'}</strong> :
        p.fall ? <strong>Lost this attempt</strong> : p.state==='landing' ? <strong>Coming down…</strong> :
        waiting ? <strong>{a.index===2 ? 'Finishing the flip…' : 'Next · '+moves[a.index+1]}</strong> :
        <>
          <span>{a.index+1} / 3</span>
          {a.index===1 ? <div className="fc-tuck">{[0,1,2,3].map(i=>
            <div key={i} className={p.requested===i?'fc-request':''}>{button(i,'',timing)}</div>)}</div> :
            button(4,move,timing)}
        </>}
    </div>
  </section>
}

export function Chicken({leave,solo}:{leave?:()=>void;solo:()=>void}) {
  const party=useParty()
  const names=party?.names ?? ['Sebastian','Malachi']
  const [settings,change]=useState(defaults)
  const [match,setMatch]=useState(()=>new ChickenMatch(settings,party?.seed))
  const [paused,setPaused]=useState(false)
  const [,refresh]=useState(0)
  const previous=useRef(0)
  const temple=temples[match.round]
  const [a,b]=match.scores
  const ready=match.phase==='ready', summary=match.phase==='summary', over=match.phase==='over'
  const running=active(match) && !paused

  function advance() {
    const now=performance.now()
    match.advance(Math.max(0,now-previous.current)/1000)
    previous.current=now
    refresh(n=>n+1)
  }
  function send(side:Side,i:number) {
    if (!running) return
    advance()
    match.input(side,i)
  }
  function go() {
    if (paused) setPaused(false)
    else if (over && !party) setMatch(new ChickenMatch(settings))
    else if (ready || summary) {
      match.start()
      refresh(n=>n+1)
    }
  }
  useEffect(()=>{
    let id=0
    function tick() {
      advance()
      if (active(match)) id=requestAnimationFrame(tick)
    }
    if (running) {
      previous.current=performance.now()
      id=requestAnimationFrame(tick)
    }
    function key(e:KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target instanceof Element && e.target.closest('dialog'))) return
      if (e.code==='Escape' && active(match)) {
        if (!e.repeat) setPaused(p=>!p)
      } else if (e.code==='Space') {
        e.preventDefault()
        if (!e.repeat && (!active(match) || paused)) go()
      } else if (running) {
        for (const side of sides) {
          const i=bindings[side].findIndex(k=>k===e.code)
          if (i<0) continue
          e.preventDefault()
          if (!e.repeat) send(side,i)
        }
      }
    }
    function pause() { if (active(match)) setPaused(true) }
    window.addEventListener('keydown',key)
    window.addEventListener('blur',pause)
    document.addEventListener('visibilitychange',pause)
    return ()=>{
      cancelAnimationFrame(id)
      window.removeEventListener('keydown',key)
      window.removeEventListener('blur',pause)
      document.removeEventListener('visibilitychange',pause)
    }
  },[running,paused,match,settings,party,ready,summary,over])

  return <main className={'flip fc'+(paused?' resting':'')}>
    <div className="flipBar">
      {leave && <button className="flipIcon" onClick={leave} aria-label="All simulations"><LayoutGrid/></button>}
      <h1>Flip Chicken<small>Temple Flip Out · Versus</small></h1>
      <div className="tour"><div><small>{match.round+1} / {temples.length} · {temple.city}</small>{temple.name} <span lang="ja">{temple.kanji}</span></div></div>
      {(ready || over) && !party && <button className="fc-switch" onClick={solo}><UserRound/>Single player</button>}
      {ready && !party && <DifficultyControls settings={settings} change={s=>{
        change(s)
        setMatch(new ChickenMatch(s))
      }}/>}
      {active(match) && <button className="flipIcon" aria-label={paused?'Resume match':'Pause match'} onClick={()=>setPaused(!paused)}>
        {paused?<Play/>:<Pause/>}</button>}
    </div>
    <div className={'flipField fc-field'+(ready?' fc-ready':'')} style={{backgroundImage:'url('+temple.image+')'}}>
      {sides.map(side=><Lane key={side} side={side} name={names[side]} player={match.players[side]}
        score={match.scores[side]+(match.phase==='live'?match.players[side].points:0)}
        play={!ready && match.phase!=='countdown'} send={i=>send(side,i)}/>)}
      {match.phase==='countdown' && !paused && <b className="fc-count" key={Math.ceil(match.countdown/.6)}>{Math.ceil(match.countdown/.6)}</b>}
      {(ready || over) && <div className={'fc-card'+(over?' fc-final':'')}>
        <small>{ready?'一か八か　 /　 2 players':'五番勝負　 /　 Final standings'}</small>
        <h2>{ready?'Flip Chicken':a===b?'It’s a draw!':names[a>b?0:1]+' wins!'}</h2>
        {ready ? <>
          <p>Five temples. One jump each. Time all three presses in green or yellow to complete a flip.</p>
          <div className="fc-keys">{sides.map(side=><div key={side}>
            <b>{names[side]}</b><kbd>{labels[side][4]}</kbd><span>{side?'Arrow':'WASD'}</span><kbd>{labels[side][4]}</kbd>
          </div>)}</div>
          <p><b>Land</b> to bank points or <b>risk</b> a faster flip. A crash costs this jump. After 3s you land automatically.</p>
          <div className="fc-ladder">{prizes.map((prize,i)=><span key={i}><small>×{i+1}</small>{points(prize)}</span>)}</div>
        </> : <table>
          <thead><tr><th>Temple</th><th>{names[0]}</th><th>{names[1]}</th></tr></thead>
          <tbody>{match.results.map((r,i)=><tr key={i}><td>{temples[i].name}</td>{r.map((n,j)=><td key={j}>{points(n)}</td>)}</tr>)}</tbody>
          <tfoot><tr><th>Total</th><th>{points(a)}</th><th>{points(b)}</th></tr></tfoot>
        </table>}
        {over && party ? <PartyFinish className="flipGo" scores={match.scores}/> :
          <button className="flipGo" onClick={go}>{ready?<Play fill="currentColor"/>:<RotateCcw/>}{ready?'Start duel':'Play again'}<kbd>Space</kbd></button>}
      </div>}
      {paused && <div className="flipPause"><h2>Paused</h2>
        <button className="flipGo" onClick={go}><Play/>Resume</button>
        {!party && <button onClick={()=>{setMatch(new ChickenMatch(settings));setPaused(false)}}><RotateCcw/>Restart match</button>}
      </div>}
    </div>
    <div className="fc-footer">
      {summary ? <button className="flipGo" onClick={go}>Next · {temples[match.round+1].city}<ArrowRight/><kbd>Space</kbd></button> :
        ready ? <span>Highest total wins. Flip five lands automatically.</span> :
        over ? <span>Tour complete · 5 / 5</span> :
        <div className="fc-ladder">{prizes.map((n,i)=><span key={i}><small>×{i+1}</small>{points(n)}</span>)}</div>}
    </div>
  </main>
}
