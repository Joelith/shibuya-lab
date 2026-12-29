import { useParty } from '../party/context'
import type { Side } from './race'
import { memo, useId } from 'react'
import { letters, linesAt, routes, stations, stops, track, type Line, type Station } from './network'

export const colors = ['#d42b42','#205cdb']
export function LineBadge({line}:{line:Line}) {
  return <b className="md-line" style={{backgroundColor:routes[line].color}}>{line}</b>
}

const portraits = new URL('./people.webp',import.meta.url).href

function Face({side}:{side:Side}) {
  const avatar = useParty()?.avatars?.[side]
  const clip = useId()
  const scale = 44/163
  return <>
    <circle r="22" fill={side===0?'#ffe5d7':'#d9f3ff'}/>
    {avatar ? <text textAnchor="middle" y="11" fontSize="32">{avatar}</text> :
      <g clipPath={`url(#${clip})`}>
        <defs><clipPath id={clip}><circle r="22"/></clipPath></defs>
        <image href={portraits} x={-22-(side===0?57:369)*scale} y="-22" width={640*scale} height={310*scale}/>
      </g>}
    <circle r="22" fill="none" stroke={colors[side]} strokeWidth="4"/>
    <circle r="25" fill="none" stroke="white" strokeWidth="2.5"/>
  </>
}

export function Portrait({side}:{side:Side}) {
  return <svg className="md-portrait" viewBox="-27 -27 54 54" aria-hidden="true"><Face side={side}/></svg>
}

const Schematic = memo(function Schematic() {
  return <>
    <defs>
      <pattern id="md-streets" width="47" height="47" patternUnits="userSpaceOnUse" patternTransform="rotate(-17)">
        <path d="M0 47V0H47" fill="none" stroke="#e7e6d9" strokeWidth="2"/>
      </pattern>
    </defs>
    <rect x="-80" y="-100" width="1000" height="900" fill="url(#md-streets)"/>
    <g fill="#d6ebd4" stroke="#cae5cd" strokeWidth="3">
      <path d="M447 276l31-21 31 24-6 48-36 5-25-23Z"/>
      <path d="M113 391l38 3 25 48-39 35-35-24z"/>
      <path d="M522 83l29-35 39 17-7 42-34 15z"/>
    </g>
    <g fill="#c8e9f4">
      <path d="M444 690l58-94 46-22 51 14 39-10 26-46 47-23 37 16-7 91 94-16v100Z"/>
      <path d="M742 -60l-62 99v87l62 58v114l-77 85v81l30 42-20 48 15 1 20-52-33-48v-66l78-86V179l-61-59V42l62-101Z"/>
    </g>
    <text x="550" y="613" fill="#5786a0" fontSize="13" letterSpacing="3" fontWeight="700">TOKYO BAY</text>
    {letters.map(line=><g key={line} fill="none" strokeLinejoin="round" strokeLinecap="round">
      <polyline points={track(line)} stroke="#fffef7" strokeWidth="15"/>
      <polyline points={track(line)} stroke={routes[line].color} strokeWidth="9"/>
    </g>)}
  </>
})

const StationLabels = memo(function StationLabels() {
  return <>
    {stops.map(stop=>{
      const [x,y,dx,dy] = stations[stop]
      const transfer = linesAt(stop).length>1
      return <g key={stop} transform={`translate(${x} ${y})`}>
        <circle r={transfer?10:6.5} fill="white" stroke="#182740" strokeWidth={transfer?3.8:2.7}/>
        <text x={dx} y={dy} textAnchor={stop==='Shinjuku-sanchome'?'end':dy && Math.abs(dy)>10?'middle':dx>0?'start':'end'}
          fontWeight={transfer?850:650} fontSize={stop.length>12?16:17.5}
          dominantBaseline="central" fill="#13213b" paintOrder="stroke" stroke="#fffef5" strokeWidth="5" strokeLinejoin="round">{stop}</text>
      </g>
    })}
  </>
})

function Goal({station}:{station:Station}) {
  const [x,y] = stations[station]
  return <g transform={`translate(${x} ${y})`}>
    <circle className="md-pulse" fill="none" stroke="#f7ad00" strokeWidth="5" r="19"/>
    <circle r="17" fill="#ffcf32" stroke="#17233b" strokeWidth="3"/>
    <path d="M0 -12L3.5 -4L12 -4L5 2L7.5 11L0 6L-7.5 11L-5 2L-12 -4L-3.5 -4Z" fill="#17233b"/>
  </g>
}

function markerPosition(station:Station,spread=0) {
  const [x,y,dx,dy] = stations[station]
  // Shift away from the station label. At a shared stop, pair the portraits
  // across the label axis so both faces stay visible.
  const vertical = Math.abs(dy)>10
  const cx = x+(vertical ? spread : -Math.sign(dx)*12)
  const cy = y+(vertical ? -Math.sign(dy)*10 : spread)
  return [cx,Math.min(597,Math.max(28,cy))]
}

function Marker({station,side,shared}:{station:Station,side:Side,shared:boolean}) {
  const [cx,cy] = markerPosition(station,shared ? (side===0 ? -23 : 23) : 0)
  return <g transform={`translate(${cx} ${cy})`}>
    <g className="md-marker"><Face side={side}/></g>
  </g>
}

function Trail({line,stop,end,side}:{line:Line,stop:Station,end:Station,side:Side}) {
  const points = track(line,stop,end,side===0 ? -8 : 8)
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <polyline points={points} stroke="white" strokeWidth="10"/>
    <polyline points={points} stroke={colors[side]} strokeWidth="7" strokeDasharray={side===0?'9 13':'1 15'}
      className={side===0?'md-dashes':'md-dots'}/>
  </g>
}

function Landing({stop,side,shared,occupied}:{stop:Station,side:Side,shared:boolean,occupied:boolean}) {
  const [x,y] = occupied ? markerPosition(stop) : stations[stop]
  return <circle cx={x} cy={y} r={occupied?29:19} fill="none" stroke={colors[side]} strokeWidth="4"
    pathLength="100" strokeDasharray={shared?'12.5 12.5':'8 4.5'} strokeDashoffset={shared && side ? 12.5 : 0}/>
}

type MapProps = { target:Station, a:Station, b:Station, lineA:Line, lineB:Line, landingA?:Station, landingB?:Station }
export const MetroMap = memo(function MetroMap({target,a,b,lineA,lineB,landingA,landingB}:MapProps) {
  return <div className="md-map">
    <div className="md-legend">{letters.map(line=><span key={line}><LineBadge line={line}/>{routes[line].name}</span>)}</div>
    <svg viewBox="0 0 830 625" role="img" aria-label={`Tokyo network. P1 at ${a}. P2 at ${b}. Destination ${target}.`}>
      <Schematic/>
      {landingA && <Trail line={lineA} side={0} stop={a} end={landingA}/>}
      {landingB && <Trail line={lineB} side={1} stop={b} end={landingB}/>}
      <StationLabels/>
      <Goal station={target}/>
      {landingA && <Landing stop={landingA} side={0} occupied={landingA===b} shared={landingA===landingB}/>}
      {landingB && <Landing stop={landingB} side={1} occupied={landingB===a} shared={landingA===landingB}/>}
      <Marker station={a} side={0} key={`a-${a}`} shared={a===b}/>
      <Marker station={b} side={1} key={`b-${b}`} shared={a===b}/>
    </svg>
    <div className="md-mapkey"><span><i/>Transfer</span><span><i className="md-ring"/>Landing</span><span>Local <b>1</b></span><span>Rapid <b>3</b></span><span>Shinkansen <b>5</b></span></div>
  </div>
})
