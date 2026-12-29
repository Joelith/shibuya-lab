import type { ReactElement } from 'react'
import './reaction.css'

const ink = '#201b35', skin = '#ffddbb', cream = '#fff7dc', pink = '#ff5375'
const shirts = { cap: '#ff5b3e', bow: '#ff739b', hat: '#16b8ac', glasses: '#fdae22', tears: '#788aff' }
type Look = keyof typeof shirts
const sides = [-1, 1]

function hair(look: Look, colour: string) {
  const beret = look === 'cap', sunhat = look === 'hat'
  return <>
    <path d="M37 107Q15 37 80 23Q135 3 170 43Q194 65 182 111L163 120L165 73Q157 87 152 78L138 59L142 79Q116 76 105 57Q109 74 111 79L87 74L82 56Q78 77 54 82L55 119Z" fill={colour}/>
    <path d="M49 62 Q65 36 99 41 L83 47 L86 51 Q66 51 49 62M129 38 Q159 40 169 58L148 49L149 53Z" fill="#fff5ea" stroke="none" opacity=".26"/>
    {beret && <g transform="rotate(-9 110 58)">
      <path d="M42 65Q40 5 107 8Q170 4 178 59Z" fill="#e7403d"/>
      <path d="M90 59Q85 14 113 9Q154 13 151 65Z" fill={cream}/>
      <circle cx="119" cy="36" r="13" fill={pink} strokeWidth="2"/>
      <path d="M48 57 Q148 44 200 62Q205 78 142 70L43 67Z" fill="#ef4d40"/>
    </g>}
    {sunhat && <g transform="rotate(8 110 58)">
      <path d="M45 66 L62 18 Q115 4 156 18L175 67Z" fill="#ffce71"/>
      <path d="M51 46H167L173 63H47Z" fill="#20bba7"/>
      <path d="M9 68 Q39 53 110 57 Q189 53 211 68 Q201 85 110 74 Q22 84 9 68Z" fill="#ffe094"/>
    </g>}
    {(look === 'bow' || look === 'tears') && <g transform="translate(164 43) rotate(26)">
      <path d="M0 0 Q32 -35 32 1Q32 33 0 6Q-31 33 -32 1 Q-32 -32 0 0" fill={pink}/>
      <circle r="10" fill="#ff9aab"/>
      <path d="M-25 -6L-16 -2 M15 5L24 9" stroke={cream} strokeWidth="4"/>
    </g>}
  </>
}

function eye(look: Look) {
  if (look === 'bow' || look === 'hat') return <path d="M-16 2 Q0 -24 16 2" fill="none" strokeWidth="7"/>
  const sad = look === 'tears'
  return <>
    <ellipse rx={sad ? 23 : 15} ry={sad ? 24 : 17} fill={ink}/>
    <ellipse cy="7" rx={sad ? 18 : 11} ry={sad ? 14 : 9} fill={sad ? '#5178d4' : '#9f583d'} stroke="none"/>
    <circle cx="-5" cy="-8" r={sad ? 9 : 5} fill="white" stroke="none"/>
    <circle cx="9" cy="2" r="4" fill="white" stroke="none"/>
    {sad ? <>
      <path d="M-20 14 Q-13 6 -4 12 Q14 5 22 15 L16 47 Q13 57 9 48 L6 26 L-5 27 L-7 49 Q-11 65 -14 48Z"
        fill="#73dfff" stroke="#3189d3" strokeWidth="2"/>
      <path d="M-14 16 L-8 15 M5 14L11 14 M-11 28V37" stroke="white" strokeWidth="3"/>
      <path className="tearDrop" d="M-9 41 Q-23 62 -9 62 Q4 62 -9 41Z" fill="#93eeff" stroke="#3189d3" strokeWidth="2"/>
    </> : <path d="M0 -10L3 -2L11 1L3 4L0 12L-3 4L-11 1L-3 -2Z" fill="#ffdb51" stroke="none"/>}
  </>
}

/** Shared character artwork for the spectators and the selfie interruption. */
export function TouristHead({ look }: { look: Look }): ReactElement {
  const sad = look === 'tears'
  const colour = look === 'bow' ? '#733637' : sad ? '#473061' : '#312744'
  return <g className="fanHead">
    {(sad || look === 'bow') && sides.map(s => <path key={s} transform={s < 0 ? 'translate(220) scale(-1 1)' : ''}
      d="M161 68 Q210 53 206 104 Q196 134 215 138 Q191 168 160 144Z" fill={colour}/>)}
    <ellipse cx="110" cy="97" rx="77" ry="73" fill={colour}/>
    <path d="M43 85Q54 36 111 39Q172 40 177 84 L177 120 Q174 164 110 168 Q46 164 43 120Z" fill={skin}/>
    {sides.map(s => <g key={s}>
      <ellipse cx={110 + 68*s} cy="116" rx="12" ry="14" fill={skin}/>
      <ellipse cx={110 + 45*s} cy="127" rx="16" ry="9" fill="#ff9293" stroke="none"/>
      <g transform={'translate(' + (110 + s*33) + ' 103)'}>
        <path d={sad ? 'M-16 -22Q0 -19 13 -30' : 'M-12 -16 Q0 -23 11 -17'}
          transform={s === 1 ? 'scale(-1 1)' : ''} fill="none"/>
        {eye(look)}
      </g>
    </g>)}
    {look === 'glasses' && <g fill="none" strokeWidth="5">
      <circle cx="77" cy="104" r="24"/><circle cx="143" cy="104" r="24"/><path d="M101 100Q110 96 119 100"/>
    </g>}
    <path d={sad ? 'M88 151Q110 109 132 151Z' : 'M87 126Q110 132 133 126 Q129 155 110 155Q92 154 87 126Z'} fill="#7e3047"/>
    <path d={sad ? 'M96 148Q110 138 124 148Z' : 'M98 146 Q110 136 122 146Q110 158 98 146Z'} fill="#ff8491" stroke="none"/>
    {hair(look, colour)}
  </g>
}

function camera() {
  return <g transform="translate(110 180)">
    <path d="M-32 0 L-20 -36 H17 L27 -13 H52 V31 H-52V-13H-32Z" fill="#564e6c"/>
    <rect x="-52" y="-20" width="104" height="47" rx="7" fill="#38364c"/>
    <rect x="-14" y="-32" width="26" height="9" rx="2" fill={cream} strokeWidth="2"/>
    <circle cy="5" r="24" fill="#90879f"/>
    <circle cy="5" r="17" fill="#2e5779"/>
    <circle cx="-5" cy="0" r="6" fill="#adf6ff" stroke="none"/>
    <circle cx="36" cy="-10" r="4" fill="#ff604b" stroke="none"/>
    {sides.map(s => <rect key={s} x={s*47 - 12} y="-7" width="24" height="31" rx="10" fill={skin}/>)}
    <g transform="translate(0 -28)">
      <g className="snapLight" stroke="none">
        <circle r="49" fill="#ffec95" opacity=".65"/>
        <path d="M0 -129L11 -25L72 -68L25 -10L136 0L23 12L61 70L8 23L0 107L-11 25L-73 61L-25 9L-128 0L-24 -10L-66 -68L-9 -26Z" fill="white"/>
        <circle r="30" fill="white"/>
      </g>
    </g>
  </g>
}

function tourist(look: Look) {
  const photographer = look === 'cap' || look === 'glasses'
  const sad = look === 'tears'
  return <svg viewBox="0 0 220 220" stroke={ink} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
    <path d="M44 230 Q49 155 110 153 Q172 155 176 230Z" fill={shirts[look]}/>
    <path d="M80 165L110 197L140 165M110 197V225" fill={cream}/>
    {!photographer && !sad && sides.map(s => <g key={s} transform={s === 1 ? 'translate(220) scale(-1 1)' : ''}>
      <g className="fanArm">
        <path d="M63 216 Q18 182 8 135L39 126L78 184" fill={shirts[look]}/>
        <path d="M11 136 Q-3 129 -1 111 Q1 98 16 101 Q34 99 35 115L39 126Z" fill={skin}/>
      </g>
    </g>)}
    <TouristHead look={look}/>
    {photographer && camera()}
    {sad && sides.map(s => <g key={s} transform={s === 1 ? 'translate(220) scale(-1 1)' : ''}>
      <path d="M26 229L37 171L70 171L72 229" fill="#788aff"/>
      <path d="M43 176Q24 134 43 131Q50 125 56 140L68 165L64 177Z" fill={skin}/>
    </g>)}
  </svg>
}

/** Only a flawless landing or a crash gets a reaction. The result card stays in front. */
export function Reaction({ rank }: { rank: string | null }): ReactElement | null {
  if (rank === null) return <div className="flipReaction lament" aria-hidden="true">
    <div className="fanSprite tears">
      <span lang="ja">うえ〜ん！</span>
      {tourist('tears')}
    </div>
  </div>
  if (rank !== 'S') return null
  return <div className="flipReaction parade" aria-hidden="true">
    <div className="sunLines"/>
    <div className="celebrate">
      {Array.from({ length: 54 }, (_, i) => <i key={i} style={{
        left: (i * 31 % 100) + '%', animationDelay: (i % 11) / 11 + 's',
      }}/>)}
    </div>
    {(['bow', 'hat', 'cap', 'glasses'] as const).map(look =>
      <div className={'fanSprite ' + look} key={look}>
        {look === 'bow' && <span lang="ja">すごいっ！</span>}
        {look === 'hat' && <span lang="ja">わああ〜！</span>}
        {tourist(look)}
      </div>
    )}
  </div>
}
