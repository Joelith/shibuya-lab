import { memo } from 'react'
import type { Result, Side } from './round'

const ink = '#1c1830'

function Eye({ sad, happy, sign }: { sad: boolean; happy: boolean; sign: number }) {
  if (happy) return <path d="M0-22L7-8L23-6L11 5L14 21L0 13L-14 21L-11 5L-23-6L-7-8Z" fill="#ffdb35" strokeWidth="4"/>
  if (!sad) return <>
    <path d="M-14-20Q-4-27 9-23" stroke="#55343b" strokeWidth="3.4" fill="none"/>
    <path d="M-16 2C-16-15 12-18 16 1Q15 14 2 14Q-12 14-16 2Z" fill="#fffaf1" stroke="none"/>
    <g transform={'translate(1 1) scale(' + sign + ' 1)'} stroke="none">
      <ellipse rx="10" ry="12" fill="#462937"/>
      <ellipse cy="4" rx="8" ry="7" fill="#ac6032"/>
      <ellipse cy="-1" rx="5.5" ry="8" fill={ink}/>
      <path d="M-4 8Q0 11 4 8" stroke="#ffcb70" strokeWidth="2" fill="none"/>
      <circle cx="-4" cy="-5" r="3.7" fill="white"/>
      <circle cx="4" cy="3" r="1.7" fill="white"/>
    </g>
    <path d="M-17 1C-15-15 10-17 16-2" strokeWidth="4.3" fill="none"/>
    <path d="M-11 11Q-7 14-3 14" stroke="#a26855" strokeWidth="1.8" fill="none"/>
  </>
  return <>
    <ellipse rx="17" ry="21" fill="#fff"/>
    <ellipse rx="13" ry="19" fill={ink}/>
    <path d="M-11 4Q-3 10 11 4Q9 19 0 17Q-11 17-11 4" fill="#66cafa" stroke="none"/>
    <circle cx="-5" cy="-8" r="8" fill="white" stroke="none"/>
    <circle cx="6" cy="4" r="3" fill="white" stroke="none"/>
    <path d="M-21-17Q1-30 17-13" strokeWidth="5" fill="none"/>
    <path d="M-20-24Q-7-23 9-34" fill="none" strokeWidth="4"/>
    <g fill="#74e0ff" stroke="#277bad" strokeWidth="2">
      <path d="M-17 12Q-10 9-4 12Q8 8 14 14Q5 19 0 38Q-1 50-9 46Q-15 44-12 34Z"/>
      <path d="M-9 18l2 13" stroke="#fff" strokeWidth="4"/>
      <path className="ssTear" d="M-14 29Q-33 49-20 52Q-10 55-14 29Z"/>
    </g>
  </>
}

/** The two Osaka rivals. Facial expressions and particles follow each table's last result. */
export const Diner = memo(function Diner({ side, mood }: { side: Side; mood?: Result }) {
  const colour = side ? '#10c7c8' : '#ff423d'
  const hair = side ? '#382639' : '#292846'
  const happy = mood === 'match' || mood === 'gold', sad = mood === 'wrong' || mood === 'late' || mood === 'bomb'
  return <svg className="ssDiner" viewBox="0 0 210 200" aria-hidden="true" fill={ink}
    stroke={ink} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
    {!side && <path d="M79 41Q38-13 8 45Q27 28 29 44Q-1 67 8 105L20 87Q16 113 43 130L42 73Z" fill={hair}/>}
    <path d="M55 64Q23 76 2 59L13 43L4 36Q40 47 52 40M55 55Q21 48 12 17Q56 17 64 48Z" fill={colour}/>
    <path d="M40 188Q42 160 95 155L134 155Q185 167 183 196L153 213H55Z" fill={colour}/>
    <path d="M76 157L115 191L144 158L136 148H86Z" fill="#fff4db"/>
    <path d="M52 112Q23 91 27 61L35 72Q16 38 67 21L55 11Q101 2 120 18Q139 1 174 13L156 24Q196 25 198 70L186 62Q207 95 175 136L62 142Z" fill={hair}/>
    <path d="M53 95Q31 89 33 112Q33 127 53 131C65 176 160 183 175 128Q194 124 193 105Q193 89 177 97L163 67L65 69Z" fill="#ffca96"/>
    <path d="M58 95Q58 143 110 162Q179 155 174 96L157 71H65Z" fill="#ffe1b9" stroke="none"/>
    <path d="M44 64Q84 44 178 63L181 87Q103 71 44 90Z" fill={colour}/>
    <circle cx="114" cy="68" r="10" stroke="none" fill="#fff6d7"/>
    <path d="M38 98L31 77Q39 22 95 26Q73 44 82 70L72 63L65 90L56 82L50 119ZM85 27Q132 11 162 35Q191 46 180 113L164 78L159 84Q143 61 140 44L134 62L109 35L92 54Z" fill={hair}/>
    <path d="M38 60Q55 32 78 34L65 42L68 45L51 49L51 54ZM131 28Q159 25 175 56L158 43L156 46Z" fill="#fff" opacity=".28" stroke="none"/>
    {!side && <path d="M59 96Q55 143 34 153Q43 155 51 150L45 164Q77 148 59 96M173 96Q171 143 200 157Q179 159 173 148L179 163Q153 151 173 96Z" fill={hair}/>}
    <ellipse cx="71" cy="133" rx="14" ry="7" fill="#ff9a81" stroke="none"/>
    <ellipse cx="155" cy="133" rx="14" ry="7" fill="#ff9a81" stroke="none"/>
    {[1,-1].map(sign => <g key={sign} transform={'translate(' + (113 - sign * 30) + ' 111) scale(' + sign + ' 1)'}>
      <Eye sign={sign} sad={sad} happy={happy}/>
    </g>)}
    <path d={happy ? 'M92 133H134Q113 185 92 133Z' : sad ? 'M93 152Q113 112 133 152Z' : 'M101 137Q113 148 125 137'}
      fill={mood ? '#c73251' : 'none'}/>
    {happy && <path d="M103 147Q112 139 123 147Q114 162 103 147" stroke="none" fill="#ff9cb0"/>}
    {[1,-1].map(sign => <g key={sign} transform={'translate(' + (112 - sign * (happy ? 69 : 46)) + ' ' + (happy ? 146 : 184) + ') scale(' + sign + ' 1)'}>
      <path d="M-17 3Q-20-8-11-9Q-9-18 0-14Q10-17 13-6Q25 6 11 16L-8 17Z" fill="#ffcb98"/>
      <path d="M-9-8L-5 0M1-10L4-3" strokeWidth="3"/>
    </g>)}
  </svg>
})
