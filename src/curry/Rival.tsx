import { memo } from 'react'
import { Bowl } from './Bowl'
import { kilo, type Player, type Side } from './race'

type Mood = 'idle' | 'chomp' | 'stuffed' | 'won' | 'lost'
const ink = '#21192a', skin = '#ffcf9d', shadow = '#e78c62', ivory = '#fff5db'
const signs = [1, -1]

// The contestants share a pose rig. All coordinates face right until the final mirror.
const Hair = memo(function Hair({ side }: { side: Side }) {
  return <>
    <path d="M179 71Q147 34 86 51Q112 54 122 76Q143 65 179 89Q138 76 109 115Q132 105 134 121L181 93Z" fill="var(--team)"/>
    <path d="M103 55Q138 56 159 70M121 107L148 94" fill="none" stroke="var(--shade)"/>
    <path fill="var(--hair)" d={side ?
      'M190 131Q150 114 163 81Q135 52 183 39Q181 16 222 20Q258-7 284 22Q330 11 339 43Q376 51 352 83L333 120L303 56H200Z' :
      'M187 129L158 94L171 92L144 63L173 65L154 27L201 42L191 12L226 27L266 3L261 21L312 7L298 31L348 23L335 45L370 45L338 89L332 127L298 56H201Z'}/>
    <path d="M167 75Q240 41 343 61L337 87Q239 70 174 103Z" fill="var(--team)"/>
    <path d="M176 77Q246 50 338 65" fill="none" stroke={ivory} strokeWidth="3"/>
    <path d="M189 92Q233 72 289 77L206 94Z" stroke="none" fill="var(--shade)"/>
    <path d={side ?
      'M186 121Q144 79 206 51Q187 76 205 90L195 86L196 124ZM192 58Q194 20 254 36Q222 43 235 85Q212 72 219 49ZM236 44Q299 11 317 57Q327 32 353 56L337 60Q354 75 335 104L323 75L319 90L296 58Q302 80 270 94Q292 54 258 49Z' :
      'M188 126L164 84L194 57L189 80L212 63L196 98L200 128ZM185 62L217 33L243 35L218 45L221 51ZM231 52L278 21L269 39L311 33L258 66L267 48ZM305 48L353 56L334 65L347 70L331 109L320 80L302 90L306 65L284 77Z'} fill="var(--hair)"/>
    <path d={side ? 'M163 58Q177 46 194 45L186 51L188 54ZM211 35Q225 17 244 24L228 28L230 31ZM271 31Q299 17 319 42L295 32L302 37Z' :
      'M172 42L200 46L188 49L196 53L183 59ZM206 28L220 32L212 34ZM245 25L265 11L248 30ZM277 30L302 17L293 30Z'} fill={side ? '#c47443' : '#546080'} stroke="none"/>
  </>
})

function Eyes({ mood }: { mood: Mood }) {
  const sad = mood === 'lost', smile = mood === 'won'
  return <>{signs.map(i => <g key={i} transform={'translate('+(267-i*34)+' 110) scale('+i+' 1)'}>
    <path d={sad ? 'M-20-11Q-5-11 16-23' : smile ? 'M-19-13Q-3-26 15-15' : 'M-23-22Q-11-22 17-10L19-6Q-13-14-23-22Z'}
      strokeWidth="4" fill={sad || smile ? 'none' : ink}/>
    {smile || mood === 'stuffed' ?
      <path d={smile ? 'M-18 5Q-5-12 15 2' : 'M-19-4L14 3L-17 7'} fill="none" strokeWidth="5"/> :
      <>
        <path d="M-20-4Q-11-13 14-3L16 7Q-9 19-20-4" stroke="none" fill="#fffcf0"/>
        <ellipse cx={i === 1 ? 5 : 0} cy="3" rx="8.5" ry="10" strokeWidth="2" fill="#68402d"/>
        <ellipse cx={i === 1 ? 5 : 0} cy="1" rx="4" ry="7" stroke="none"/>
        <circle cx={i === 1 ? 2 : 3} cy="-1" r="2.7" fill="white" stroke="none"/>
        <path d="M-21-5Q-11-13 15-3M-11 10L-5 12" strokeWidth="3.5" fill="none"/>
        {sad && <g fill="#83ddff" stroke="#386a99" strokeWidth="2">
          <path d="M-16 8Q-2 13 14 7Q6 18-5 17L-12 49Q-19 52-16 8Z"/>
          <path className="kgTear" d="M-14 35Q-31 61-18 61Q-9 61-14 35Z"/>
        </g>}
      </>}
  </g>)}</>
}

function Face({ side, mood, size }: { side: Side; mood: Mood; size: number }) {
  const grin = mood === 'won'
  const puffy = mood === 'chomp' || mood === 'stuffed'
  const cheek = size * 30 + (puffy ? 12 : 0)
  return <g className={'kgFace ' + mood}>
    <path fill={skin} d={`M186 67L330 66L335 123Q${342+cheek} 155 301 ${181+cheek*.23}Q267 ${207+cheek*.28} 237 ${184+cheek*.23}Q${184-cheek} 161 190 133Q159 158 159 117Q159 99 184 109Z`}/>
    <path fill={shadow} stroke="none" d={`M185 108L221 89L210 134L199 126Q199 159 263 ${191+cheek*.31}Q${185-cheek} 167 192 131Q164 151 162 117Q164 102 185 113Z`}/>
    <path d="M173 122Q171 112 182 123L178 132" fill="none" stroke="#ab5241" strokeWidth="3"/>
    <Hair side={side}/>
    <g opacity={mood === 'stuffed' ? .9 : .3} fill="#fe562c" stroke="none">
      <ellipse cx={221-cheek*.35} cy="136" rx={16+cheek*.3} ry="10"/>
      <ellipse cx={313+cheek*.24} cy="135" rx={14+cheek*.19} ry="9"/>
    </g>
    <Eyes mood={mood}/>
    <path d="M268 118L276 134L268 137" fill={shadow} stroke="#8f4430" strokeWidth="2.8"/>
    {grin || mood === 'chomp' ? <>
      <path d={grin ? 'M239 146Q268 152 298 143Q277 202 239 146Z' : 'M250 162Q243 136 283 146Q305 171 266 176Q254 175 250 162Z'} fill="#812036"/>
      <path d="M258 165Q272 156 283 165Q274 179 258 165" fill="#ff8895" stroke="none"/>
      {grin && <path d="M246 150Q268 155 292 148L287 155Q271 161 251 155Z" fill={ivory} stroke="none"/>}
    </> : <path d={mood === 'lost' ? 'M248 161Q271 145 291 163' : 
      mood === 'stuffed' ? 'M247 157l8-4 9 5 9-5 9 4' : 'M245 150Q265 164 293 147'} fill="none" strokeWidth="4"/>}
    {(mood === 'stuffed') && <path d="M188 95Q159 130 178 131Q191 132 188 95Z" strokeWidth="2.5" fill="#a4eeff"/>}
  </g>
}
const Badge = memo(function Badge({ side }: { side: Side }) {
  const coat = side ? ivory : '#ffad16'
  return <g strokeWidth="3.5">
    {signs.map(i => <circle key={i} cx={i*20} cy="-17" r="10" fill={side ? ink : coat}/>)}
    <path d="M-28 0Q-24-27 0-25Q26-26 28 3Q32 24 0 25Q-32 22-28 0" fill={coat}/>
    {!side && <path d="M-7-23L0-8L7-23M-27 3L-14 8L-24 10M27 3L14 8L24 10"/>}
    {signs.map(i => <g key={i} transform={'scale('+i+' 1)'}>
      <ellipse cx="12" cy="-2" rx={side?8:4} ry={side?10:5} transform="rotate(25 12 -2)"/>
      <circle cx="11" cy="-4" r="2.2" fill="white" stroke="none"/>
    </g>)}
    <path d="M-4 7H4L0 10Z"/>
    <path d="M-8 13Q0 22 8 13" fill="none"/>
  </g>
})

function Fist({ x, y, angle }: { x: number; y: number; angle: number }) {
  return <g transform={'translate('+x+' '+y+') rotate('+angle+')'}>
    <path d="M-31 26L-32 12Q-46 6-36-12Q-42-39-21-36Q-15-48 0-39Q14-45 21-31Q36-28 33-12Q47 2 29 22L24 30Z" fill={skin}/>
    <path d="M-21-34L-18-14M0-38L1-15M21-28L19-12M30-8Q5-18-2-4Q-6 6 11 9" strokeWidth="4.5" fill="none"/>
    <path d="M-31 22Q-2 33 29 22L29 42Q0 51-31 42Z" fill="var(--team)"/>
    <path d="M-27 32Q0 41 26 32" stroke={ivory} strokeWidth="5" fill="none"/>
  </g>
}

function Jacket({ size }: { size: number }) {
  // Grow the lower silhouette without stretching the neck, collar or shoulders.
  const belly = 89 + 116 * size
  return <>
    <path d="M225 155L220 203L260 254L302 201L294 150Z" fill={shadow}/>
    <path d={`M221 182Q179 190 153 218L${180-size*80} 299C${258-belly*1.33} 335 ${258-belly*1.28} 474 ${258-belly*.64} 492Q258 519 ${258+belly*.64} 492C${258+belly*1.28} 474 ${258+belly*1.33} 335 ${338+size*80} 299L363 218Q343 191 298 182L259 229Z`} fill="var(--team)"/>
    <path d={`M205 209Q256 242 309 209Q${298+size*80} 283 ${275+belly*.69} 320Q${288+belly*.91} 409 ${260+belly*.61} 480Q259 512 ${257-belly*.61} 480Q${228-belly*.91} 410 ${241-belly*.69} 320Q${220-size*80} 283 205 209Z`} fill={ivory}/>
    <path d={`M${255-belly*.75} 416Q${240-belly*.27} 486 ${265+belly*.75} 416L${258+belly*.6} 478Q262 506 ${259-belly*.6} 478Z`} stroke="none" fill="#e4c4a2"/>
    <path d={`M${260-belly*.63} 335Q245 302 ${254+belly*.53} 328M286 466Q${245+belly*.58} 455 ${251+belly*.69} 434`} stroke="#d1a87f" strokeWidth="4" fill="none"/>
    {signs.map(i=><g key={i} transform={'translate(258 0) scale('+i+' 1)'}>
      <path d="M-37 175L-68 194L-37 306L-21 266L-41 213L-27 206Z" fill="var(--shade)" strokeWidth="3"/>
      <path d="M-47 189L-56 196L-32 282" stroke={ivory} fill="none" strokeWidth="5"/>
      <path d="M-71 201L-91 217L-60 260" stroke={ivory} fill="none" strokeWidth="6"/>
    </g>)}
  </>
}

// Tapered upper sleeve and bent forearm meet at the same elbow. A striped cuff
// follows the wrist so the sleeve stays attached as the spoon travels.
function Sleeve({ elbow, wrist, raised, badge }: {
  elbow: [number, number]; wrist: [number, number]; raised: boolean; badge?: Side
}) {
  const [x,y] = elbow
  const [wx,wy] = wrist
  const length = Math.hypot(wx-x,wy-y)
  const angle = Math.atan2(wy-y,wx-x)*180/Math.PI
  return <>
    <path d={`M321 202Q355 189 387 219L${x+31} ${y-22}Q${x+42} ${y+12} ${x} ${y+24}L${x-34} ${y+5}L316 267Q303 239 321 202Z`} fill="var(--team)"/>
    <path d={`M344 208Q377 211 ${x+18} ${y-23}L${x+4} ${y-18}Q384 236 344 208Z`} stroke="none" fill={ivory}/>
    <path d={`M319 256L${x-14} ${y-14}L${x-30} ${y+2}Z`} stroke="none" fill="var(--shade)"/>
    {badge !== undefined && <g transform={'translate('+(353+(x-353)*.34)+' '+(228+(y-228)*.34)+') scale(.85)'}><Badge side={badge}/></g>}
    <g transform={'translate('+x+' '+y+') rotate('+angle+')'}>
      <path d={`M0-32Q${length*.44}-40 ${length-17}-24L${length} -23V23L${length-21} 27Q${length*.54} 38 0 34C-41 38-51-24 0-32Z`} fill="var(--team)"/>
      <path d={`M-21 16Q15 26 ${length-24} 10L${length-25} 24Q-5 40-21 16`} fill="var(--shade)" stroke="none"/>
      <path d={`M-12-19L${length*.43}-22M${length-36}-25l9 11`} stroke={ivory} strokeWidth="5" fill="none"/>
      <rect x={length-22} y="-25" width="26" height="50" rx="6" fill="var(--shade)" strokeWidth="4"/>
      <path d={'M'+(length-9)+'-21v42'} stroke={ivory} strokeWidth="6"/>
      {raised && <g transform={'translate('+(length+21)+' 0) rotate(90) scale(.77)'}><Fist x={0} y={0} angle={0}/></g>}
    </g>
  </>
}

function Grip({ reach, loaded }: { reach: number; loaded: boolean }) {
  return <>
    <g transform={'rotate('+(reach*25-30)+')'}>
      <path d="M-116-6Q-103-19-68-6L39-13Q53-6 40 0L-65 6Q-100 33-116-6Z" fill="#b6c8dd" strokeWidth="4"/>
      <path d="M-109-2Q-101-13-77-6L-69 2Q-89 9-109-2" fill="white" stroke="none"/>
      {loaded && <path d="M-114-6Q-119-25-102-23Q-90-42-75-20Q-58-20-65-6Q-89 5-114-6Z" fill="#ffb633" strokeWidth="4"/>}
    </g>
    <path d="M18 26Q-3 25-16 17L-26 9Q-36-1-27-10Q-31-23-20-25Q-15-33-4-27Q5-31 15-20Q29-17 30-4L34 10L24 26Z" fill={skin} strokeWidth="4"/>
    <path d="M-23 8Q-1 11 14 4Q3 14 24 21Q4 28-23 8" fill={shadow} stroke="none"/>
    <path d="M-20-24l9 12M-4-26L4-14M-26-9Q-11-13-3-4L-9 3L-19 1" strokeWidth="3" fill="none"/>
  </>
}

export function Rival({ side, player, time, outcome, cramp, beat }: {
  side: Side; player: Player; time: number; outcome?: 'won' | 'lost'; cramp: boolean; beat: number
}) {
  const bite = time - player.lastBite
  const eating = !outcome && !cramp && bite < .31
  const reach = eating ? Math.sin(Math.PI * bite / .31) : 0
  const won = outcome === 'won', lost = outcome === 'lost'
  const size = won ? 1 : lost ? 0 : (1-player.left/kilo)*.89
  const mood: Mood = outcome ?? (cramp ? 'stuffed' : eating ? 'chomp' : 'idle')
  const handX = cramp ? 313 : 403 - reach * 46
  const handY = cramp ? 338 : 268 - reach * 115
  const elbow: [number,number] = won ? [439,228] : lost ? [389,325] : [422 + size*39,331-50*reach]
  const bounce = outcome || cramp ? 0 : Math.cos(beat * Math.PI * 2) * 5
  const wrist: [number,number] = won ? [471,111] : lost ? [377,411] : [handX+16,handY+15]
  return <svg className="kgRival" viewBox="0 0 520 520" aria-hidden="true"
    fill={ink} stroke={ink} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
    <g transform={side ? 'translate(520 0) scale(-1 1)' : undefined}>
      <g transform={'translate(0 '+bounce+')'}>
      <g className={'kgPerson ' + mood}>
        <Jacket size={size}/>
        <g transform="translate(516 0) scale(-1 1)">
          <Sleeve elbow={outcome ? elbow : [399+size*74,332]} wrist={outcome ? wrist : [364+size*53,401]} raised={!!outcome} badge={side}/>
          {!outcome && <Fist x={350+size*53} y={409} angle={-130}/>}
        </g>
        <g transform={'translate(258 138) rotate('+(cramp ? 16 : eating ? 5*reach : lost ? 8 : 0)+') translate(-258 -138)'}>
          <Face side={side} mood={mood} size={size}/>
        </g>
        <Sleeve elbow={elbow} wrist={wrist} raised={!!outcome}/>
        {!outcome && <g transform={'translate('+handX+' '+handY+')'}>
          {cramp ? <Fist x={0} y={0} angle={-52}/> : <Grip reach={reach} loaded={!eating || bite < .14}/>}
        </g>}
        {eating && <g key={player.left} className="kgCrumbs" fill="#fff5cf" strokeWidth="2.5">
          {Array.from({length:6},(_,i) => <ellipse key={i} cx={285+i*13} cy={160+(i*29)%49} rx="7" ry="4"/>)}
        </g>}
      </g>
      </g>
      <Bowl left={player.left}/>
      {cramp && <g className="kgPain" strokeWidth="6" fill="#ffe366">
        <path d="M383 51L411 11L408 49L448 24L420 78L391 91L403 62Z"/>
        <path d="M103 106L56 87L79 121L35 121L92 157L85 133L116 139Z"/>
      </g>}
    </g>
  </svg>
}
