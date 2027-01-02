import { memo } from 'react'
import type { Side } from '../party/tour'
import { items, palmY, sides, type Drop, type Hit, type Round } from './round'

const ink = '#190f33'
const team = ['#f83346','#1979ff']
const star = 'M0 -16 L4 -5 16 -5 7 3 10 15 0 8 -10 15 -7 3 -16 -5 -4 -5Z'
const outline = { stroke:ink, strokeWidth:3.5, strokeLinejoin:'round' } as const

// Shared vector sprites keep the scoring key and falling items identical.
export const Sprites = memo(function Sprites() {
  return <svg width="0" height="0" style={{position:'absolute'}} aria-hidden="true">
    <defs>
      <linearGradient id="vq-gloss">
        <stop stopColor="#150530" stopOpacity=".32"/>
        <stop offset=".22" stopColor="white" stopOpacity=".56"/>
        <stop offset=".38" stopColor="white" stopOpacity="0"/>
        <stop offset=".85" stopColor="#320532" stopOpacity=".32"/>
        <stop offset="1" stopColor="white" stopOpacity=".24"/>
      </linearGradient>
      {(['soda','gold'] as const).map(kind => <g key={kind} id={'vq-'+kind}>
        <path d="M-18 -30H18L22 -22V24L17 31H-17L-22 24V-22Z" stroke="white" strokeWidth="9"/>
        <path d="M-18 -30H18L22 -22V24L17 31H-17L-22 24V-22Z" fill={kind==='gold'?'#ffb500':'#ff1530'} {...outline}/>
        <path d="M-20 -22Q0 -18 20 -22V22Q0 26 -20 22Z" fill="url(#vq-gloss)"/>
        <path fill="#e3edff" stroke={ink} strokeWidth="2.5" d="M-18 -32Q0 -36 18 -32Q23 -30 18 -27Q0 -24 -18 -27Q-23 -30 -18 -32M-18 27Q0 30 18 27V31Q0 35 -18 31Z"/>
        {kind==='gold'?<path d={star} fill="white" stroke="#ee8011" strokeWidth="1.8"/>:
          <path fill="white" d="M-20 5C-9 -10 7 3 20 -16V-4C6 11 -7 0 -20 17Z"/>}
        <circle cx="-11" cy="-15" r="3" fill="white"/>
        <circle cx="14" cy="16" r="2" fill="white"/>
      </g>)}
      <g id="vq-ramune">
        <path d="M-9 -34H9L11 -18Q24 -5 15 5L18 31Q18 39 0 39Q-18 39 -18 31L-15 5Q-24 -5 -11 -18Z" fill="#22dfff" stroke="white" strokeWidth="9"/>
        <path d="M-9 -34H9L11 -18Q24 -5 15 5L18 31Q18 39 0 39Q-18 39 -18 31L-15 5Q-24 -5 -11 -18Z" fill="url(#vq-gloss)" {...outline}/>
        <rect x="-13" y="-39" width="26" height="12" rx="4" fill="#2186ff" {...outline}/>
        <circle cy="-3" r="9" fill="#097bdf" stroke="white" strokeWidth="2.5"/>
        <circle cx="-3" cy="-6" r="3" fill="white"/>
        <path d="M-15 11L15 8L16 23L-16 29Z" fill="#0d56e7"/>
        <path d="M-15 24L15 12" stroke="white" strokeWidth="5"/>
      </g>
      <g id="vq-poo">
        <circle r="33" fill="#542262" stroke="#f1a0ff" strokeWidth="4"/>
        <path d="M-21 9Q-26 0 -14 -6Q-17 -15 -7 -16Q3 -16 -1 -27Q14 -24 13 -11Q24 -7 20 5Q35 24 8 23H-12Q-35 23 -21 9" fill="#aa573e" {...outline}/>
        <path d="M-14 -6Q-17 -15 -7 -16Q3 -16 -1 -27Q14 -24 13 -11Q8 -11 -2 -6Q-16 3 -14 -6" fill="#fff8dc"/>
        <path d="M-14 1L-5 5M14 1L5 5" stroke={ink} strokeWidth="5" strokeLinecap="round"/>
        <path d="M-8 11H8Q0 22 -8 11" fill="white" stroke={ink} strokeWidth="2"/>
      </g>
      <g id="vq-pigeon" {...outline}>
        <path d="M-39 -5L-16 -1Q8 4 5 -12C4 -34 38 -29 29 -3Q23 27 -8 13L-39 1Z" fill="#9999c2"/>
        <path d="M-4 2Q-10 -19 -40 -23Q-31 -1 -12 5" fill="#ceceeb"/>
        <path d="M30 -13L44 -9L29 -5Z" fill="#ffba32"/>
        <circle cx="19" cy="-15" r="3"/>
      </g>
    </defs>
  </svg>
})

function Falling({drop,time}:{drop:Drop,time:number}) {
  const {kind, x, start, land, spin} = drop
  const t = (time-start)/(land-start)
  const bad = kind==='poo'
  // Drinks arc out of the lit shelves, then drop vertically over their shadow.
  const dx = bad ? 0 : (640+spin*130-x)*Math.max(0,1-t/.62)**2
  const y = bad ? 25+(palmY-25)*t**1.6 : 68+(palmY-68)*((t-.36)/.64)**2
  const color = items[kind].color
  return <g>
    {bad && t<.54 && <use href="#vq-pigeon" transform={`translate(${x+spin*t*200} ${32-t*42}) scale(${spin<0?-1:1} 1)`} opacity={1-t/.54}/>}
    {!bad && t<.14 && <path d={star} transform={`translate(${640+spin*130} 235) scale(${1+22*t})`} fill="#fff6ac" opacity={1-t/.14}/>}
    {t<1 && <ellipse cx={x} cy={palmY+20} rx={15+17*t} ry={6} fill={ink} stroke={color} strokeWidth="4" opacity={.4+.55*t}/>}
    <g transform={`translate(${x+dx} ${y})`}>
      {t>.61 && <path d="M-17 -19L-12 -97L-5 -29L4 -112L8 -24L19 -84L16 -15" fill={color} opacity=".55"/>}
      {kind==='gold' && <g fill="#ffec68">
        <path d={star} transform={`rotate(${time*120}) scale(3)`} opacity=".65"/>
        <path d={star} transform="translate(31 -29) scale(.7)"/>
        <path d={star} transform="translate(-34 21) scale(.5)"/>
      </g>}
      <use href={'#vq-'+kind} transform={`scale(${bad?1:Math.min(1.12,.42+t*2.7)}) rotate(${bad?spin*16:spin*360*t})`}/>
    </g>
  </g>
}

function Glove({round,side}:{round:Round,side:Side}) {
  const hit = round.hits.filter(h=>h.side===side).at(-1)
  const impact = hit ? Math.max(0,1-(round.time-hit.land)*5) : 0
  const color = team[side]
  const dirty = hit?.kind==='poo' && round.time-hit.land<.45
  const overlap = Math.max(0,1-Math.abs(round.hands[0]-round.hands[1])/140)
  return <g transform={`translate(${round.hands[side]} ${palmY+impact*14})`}>
    <g transform={`scale(${side===0?1:-1} 1)`} stroke={ink} strokeWidth="5" strokeLinejoin="round"
      opacity={side===1?1-.32*overlap:1}>
      <path d="M-58 54L22 65L-4 160H-131Z" fill={color}/>
      <path d="M-46 74L-92 151" stroke="white" strokeWidth="12"/>
      <path d="M-21 81L-50 153" stroke="#25114e" opacity=".34" strokeWidth="15"/>
      <g transform={`translate(0 ${impact*10}) scale(1 ${1-impact*.2})`}>
        <path d="M-54 51Q-78 15 -72 -14C-70 -31 -53 -29 -50 -9L-47 -4L-49 -31C-49 -50 -29 -52 -25 -33L-23 -12L-19 -42C-16 -61 5 -57 5 -39L4 -11L13 -33C22 -52 42 -41 36 -21L26 10Q46 -15 63 -8C80 3 61 15 53 24Q37 56 11 66Z" fill="#fffaf2"/>
        <path d="M-65 -7Q-61 38 -34 42Q-28 32 -3 31Q-16 39 -16 47Q33 56 54 11L65 1Q60 10 49 22Q34 55 8 61L-49 52Q-72 23 -65 -7" fill="#d2c6ea" stroke="none"/>
        <path d="M27 10Q6 12 1 33M-44 8Q-33 4 -24 12" stroke="#776290" strokeWidth="3" fill="none" strokeLinecap="round"/>
        {dirty && <use href="#vq-poo" transform="translate(-9 8) scale(.82)" stroke="none"/>}
      </g>
      <rect x="-55" y="51" width="90" height="33" rx="12" fill={color} transform="rotate(12)"/>
    </g>
    <text x={side===0?-24:24} y="73" textAnchor="middle" fontSize="24" fontWeight="1000" fill="white">P{side+1}</text>
  </g>
}

function Burst({hit,time,stack}:{hit:Hit,time:number,stack:number}) {
  const t = (time-hit.land)/.55
  const points = items[hit.kind].points
  return <g transform={`translate(${hit.x} ${palmY-72-t*92-stack*40})`} opacity={Math.min(1,3-3*t)}>
    <path d={star} fill={items[hit.kind].color} transform={`rotate(${t*90}) scale(${4-t*3})`}/>
    <text fill="white" paintOrder="stroke" fontWeight="1000" strokeWidth="10" strokeLinejoin="round"
      stroke={team[hit.side]} textAnchor="middle" fontSize="42" y="12">{points>0?'+':''}{points}</text>
  </g>
}

export function Street({round}:{round:Round}) {
  const time = round.time
  const shake = (1+round.progress*5) * (.18+.82*Math.max(0,1-time%3))
  return <div className="vq-street">
    <div className="vq-backdrop" style={{transform:`translate(${shake*Math.sin(time*67)}px, ${shake*.6*Math.sin(time*45)}px)`}}/>
    <svg viewBox="0 0 1280 720" preserveAspectRatio="none" aria-hidden="true">
      {[...round.misses,...round.airborne].map(d=><Falling key={d.land+'-'+d.x} drop={d} time={time}/>)}
      {sides.map(side=><Glove key={side} round={round} side={side}/>)}
      {round.hits.map((h,i)=><Burst key={h.land+'-'+h.x} hit={h} time={time}
        stack={round.hits.slice(i+1).filter(next=>Math.abs(h.x-next.x)<90).length}/>)}
    </svg>
  </div>
}
