import type { ReactElement } from 'react'
import { green, yellow, type Distraction } from './attempt'
import { TouristHead } from './Reaction'

function fan() {
  return <>
    <path d="M-85 -2 A98 98 0 0 1 85 -2 L0 47Z" fill="#ffedbf" strokeWidth="4"/>
    {Array.from({ length: 12 }, (_, i) => <g key={i} transform={'translate(0 47) rotate(' + (-55 + i * 10) + ')'}>
      <path d="M0 0 L-8.6 -98 H8.6Z" stroke="none" fill={i % 2 ? '#e13528' : '#ff6443'}/>
      <path d="M-5.4 -62 L5.4 -62 L4 -44 L-4 -44Z" stroke="none" fill={i % 2 ? '#ffca52' : '#ffe299'}/>
      <path d="M-3 -34 L3 -34 L0 0Z" stroke="none" fill="#fff3d1"/>
      <path d="M0 3 L-3 -34" fill="none" strokeWidth="2.5"/>
    </g>)}
    <path d="M-85 -2 L6 51 M85 -2 L-6 51" strokeWidth="6" strokeLinecap="round"/>
    <circle cy="47" r="5" fill="#ffd95c" strokeWidth="2"/>
    <path d="M0 52 Q-5 64 6 68 L0 79 L15 74 L6 68" strokeWidth="3" fill="#ea3222"/>
  </>
}

function bird(t: number) {
  const wing = Math.sin(t * Math.PI * 6)
  return <>
    <path d={'M9 -2 Q12 ' + (-70 * wing) + ' -43 ' + (-62 * wing) + ' L-18 6Z'} fill="#30364a"/>
    <path d="M-48 -8 L-83 -30 L-78 -6 L-84 6 L-40 10 Q-12 38 33 19 L61 8 L74 -4 L54 -12 Q50 -38 24 -29 L10 -10Z" fill="#665343"/>
    <path d="M-43 5 Q11 9 35 -13 L55 -5 Q32 36 -15 22Z" fill="#ffe9bc" stroke="none"/>
    <path d="M46 -16 L79 -8 L51 -1Z" fill="#ffb523"/>
    <circle cx="36" cy="-15" r="6" fill="#fff"/>
    <circle cx="38" cy="-15" r="2.5" fill="#141d32"/>
    <g transform={'rotate(' + (wing * 53) + ' -4 2)'}>
      <path d="M9 2 Q-15 -27 -73 -13 L-54 -3 L-66 -1 L-40 7 L-50 11 Q-9 31 9 2Z" fill="#ab7050"/>
      <path d="M-40 -6 Q-22 5 -12 1 M-30 8 L-16 11" stroke="#ffdb99" fill="none" strokeWidth="4"/>
    </g>
  </>
}

/** Use the same artwork for the real meter and the bird's swinging decoy. */
export function Meter({ value, target, decoy = false }: {
  value: number; target: number; decoy?: boolean
}): ReactElement {
  const band = (radius: number) => ({ bottom: (target - radius) * 100 + '%', height: radius * 200 + '%' })
  const offset = 1 - 2 * value
  const swing = decoy ? {
    transform: `translate(${offset ** 5 * 100}vw, -50%) rotate(${Math.sin(offset * 6) * 5}deg)`,
  } : undefined
  return <span className={decoy ? 'flipMeter decoyMeter' : 'flipMeter'} style={swing} aria-hidden="true">
    {decoy && <svg viewBox="-100 -80 200 160" stroke="#192136" strokeWidth="3" strokeLinejoin="round">
      <path d="M-26 80 L0 18 L26 80" fill="none" strokeWidth="4"/>
      {bird(1 - value)}
    </svg>}
    <span className="band goodBand" style={band(yellow)}/>
    <span className="band perfectBand" style={band(green)}/>
    <span className="flipCentre" style={{ bottom: target * 100 + '%' }}/>
    <span className="needle" style={{ bottom: value * 100 + '%' }}/>
  </span>
}

function Selfie({ progress }: { progress: number }): ReactElement {
  const offset = 2 * progress - 1
  const flash = Math.max(0, 1 - Math.abs(offset) * 9)
  return <svg className="selfie" aria-hidden="true" viewBox="-100 0 380 245"
    stroke="#201b35" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"
    style={{ transform: `translate(${offset * 15}%, ${offset ** 4 * 125}%) rotate(${offset * 9}deg)` }}>
    <path d="M35 251Q42 153 108 152Q182 150 196 251Z" fill="#16b8ac"/>
    <path d="M75 165L110 196L146 165M110 196V250" fill="#fff7dc"/>
    <g transform="rotate(8 110 110)"><TouristHead look="hat"/></g>
    <g transform="rotate(12 214 130)">
      <path d="M159 205L202 141L236 160L192 246" fill="#16b8ac"/>
      <path d="M207 151Q188 135 200 122L191 89Q194 75 204 87L216 115L226 81Q238 70 240 85L230 121Q249 129 228 158Z" fill="#ffddbb"/>
      <path d="M203 125L217 131L210 142M232 127L221 138" fill="none"/>
    </g>
    <path d="M67 195L-7 143L-28 177L47 233" fill="#16b8ac"/>
    <path d="M-2 145Q-38 110 -48 139Q-63 155 -24 172Z" fill="#ffddbb"/>
    <g transform="rotate(-12 -38 92)">
      <rect x="-73" y="39" width="68" height="121" rx="11" fill="#ec4e64"/>
      <rect x="-65" y="47" width="32" height="30" rx="7" fill="#ff99a0"/>
      <circle cx="-56" cy="57" r="6" fill="#455570"/>
      <circle cx="-42" cy="67" r="6" fill="#455570"/>
      <path d="M-47 109Q-54 99 -44 98L-39 102Q-27 92 -26 105L-39 119Z" fill="#fff7dc" stroke="none"/>
      <path d="M-10 117Q-27 108 -27 121L-12 132Q-27 132 -24 142L-7 150Q2 149 1 130Z" fill="#ffddbb"/>
      <path className="phoneFlash" opacity={flash} fill="white" stroke="none"
        d="M-42 12L-36 49L-8 30L-26 58L12 67L-28 74L-10 102L-36 83L-42 124L-50 84L-83 102L-61 74L-99 67L-61 59L-82 30L-48 53Z"/>
    </g>
  </svg>
}

/** Sweep through the foreground, filling even a portrait screen at closest approach. */
export function Flyby({ kind, progress }: Distraction): ReactElement {
  if (kind === 'selfie') return <Selfie progress={progress}/>
  const flying = kind === 'bird'
  const offset = 2 * progress - 1
  // Ease into a short close-up, then accelerate offscreen before the return pass.
  const travel = 250 * offset ** 5 + 42 * offset
  const near = Math.max(0, 1 - (offset / .54) ** 2) ** 2
  const x = flying ? travel : -travel * .32
  const y = flying ? -travel * .13 : travel
  const zoom = .62 + (flying ? 6 : 3.2) * near
  const tilt = offset * (flying ? -10 : 105)
  // Aim the camera at solid artwork, avoiding the gaps around the wings and handle.
  const focus = flying ? 'translate(-12 -4)' : 'translate(0 12)'
  return <svg className="flyby" viewBox="-90 -55 180 110" preserveAspectRatio="xMidYMid slice"
    stroke="#192136" strokeWidth="3" aria-hidden="true" strokeLinejoin="round">
    <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${zoom}) ${focus}`}>
      {flying ? bird(progress) : fan()}
    </g>
  </svg>
}
