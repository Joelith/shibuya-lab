import { reaction } from './planner'
import './planner.css'

const portraits=new URL('./planner.webp',import.meta.url).href
// The steam and water jets extend a little beyond the standard portrait width.
const frames={
  serious:[0,0,482], shocked:[508,0,488], furious:[1004,0,532],
  teary:[0,512,470], sobbing:[491,512,495], meltdown:[986,512,550],
}

function Steam() {
  return <>
    {[-1,1].map(side=><g key={side} transform={side<0?'translate(546 0) scale(-1 1)':undefined}>
      {[0,1,2].map(i=><g key={i} transform={'translate(470 '+(204+i*12)+')'}>
        <path className="tp-puff" style={{animationDelay:-.29*i+'s'}} fill="#fff" stroke="#8291bb" strokeWidth="4"
          d="M-45 0 Q-68 -35 -26 -45 Q-11 -86 28 -52 Q77 -55 60 -5 Q89 37 30 42 Q0 74 -24 41 Q-82 40 -45 0Z"/>
      </g>)}
    </g>)}
  </>
}

function Tears({flood}:{flood:boolean}) {
  const streams=flood ? [
    'M219 120 Q112 -46 52 167 Q40 190 28 242',
    'M332 120 Q453 -48 504 172 Q516 199 525 246',
  ] : [
    'M164 171 Q100 211 77 379',
    'M304 171 Q368 211 383 378',
  ]
  return <>
    {streams.map((path,i)=><g key={path}>
      <path className="tp-rush" d={path} strokeWidth="11" fill="none" stroke="#f2ffff" strokeLinecap="round"/>
      {[0,1,2,3].map(j=><g key={j} transform={'translate('+(i?(flood?505:385):(flood?54:77))+' '+(flood?185:290)+')'}>
        <g transform={'scale('+(i?1:-1)+' 1)'}>
          <path className="tp-spray" style={{animationDelay:-.17*j+'s'}} fill="#59dcff" stroke="#fff" strokeWidth="4"
            d="M0 0 Q8 14 23 21 A13 13 0 1 1 1 31 Q-4 20 0 0Z"/>
        </g>
      </g>)}
    </g>)}
  </>
}

function Portrait({mood}:{mood:keyof typeof frames}) {
  const [x,y,width]=frames[mood]
  return <div className="tp-pose">
    <div className="tp-rays"/>
    <svg viewBox={'0 0 '+width+' 512'} aria-hidden="true">
      {mood==='furious' && <Steam/>}
      <svg width={width} height="512" overflow="hidden">
        <image href={portraits} x={-x} y={-y} width="1536" height="1024"/>
      </svg>
      {mood==='furious' && <g className="tp-glare" fill="#ffdd51">
        {[218,321].map(cx=><path key={cx} transform={'translate('+cx+' 194)'}
          d="M0 -13 L5 -3 L60 0 L5 4 L0 14 L-5 4 L-60 0 L-5 -3Z"/>)}
      </g>}
      {mood==='teary' && <>
        <g className="tp-glint" fill="white">
          <circle cx="179" cy="194" r="10"/><circle cx="306" cy="185" r="10"/>
        </g>
        <path className="tp-teardrop" fill="#34caff" stroke="#fff" strokeWidth="4"
          d="M332 209 Q370 249 343 253 Q318 252 332 209Z"/>
      </>}
      {(mood==='sobbing' || mood==='meltdown') && <Tears flood={mood==='meltdown'}/>}
    </svg>
  </div>
}

export function CityPlanner({down,total}:{down:number,total:number}) {
  const mood=reaction(down,total)
  return <aside className="tp-planner" data-mood={mood} aria-label="City planner">
    <div className="tp-portrait">
      <Portrait key={mood} mood={mood}/>
    </div>
    <div className="tp-tally" role="meter" aria-label="Towers destroyed" aria-valuenow={down}
      aria-valuemin={0} aria-valuemax={total} aria-valuetext={down+' of '+total+' towers destroyed'}>
      <div className="tp-digits"><b key={down}>{down}</b><span>/ {total}</span></div>
      <div className="tp-tally-label">{down===total?'City cleared!':down?'Towers down':'City towers'}</div>
      <div className="tp-meter"><i style={{width:100*down/total+'%'}}/></div>
    </div>
  </aside>
}
