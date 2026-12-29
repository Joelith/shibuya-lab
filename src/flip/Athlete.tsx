import type { ReactElement } from 'react'
import type { Point, Skeleton, Tumble } from './motion'

const ink = '#141d32', gold = 'var(--jacket, #ffbf20)', skin = '#ffbd83', red = 'var(--scarf, #f43b29)'
const angle = (a: Point, b: Point) => Math.atan2(a.x - b.x, b.y - a.y) * 180 / Math.PI
const at = (p: Point, rotation = 0) => 'translate(' + p.x + ' ' + p.y + ') rotate(' + rotation + ')'

function leg(hip: Point, knee: Point, foot: Point, rear: boolean) {
  const cloth = rear ? '#1d2943' : '#2e4160'
  const tilt = angle(knee, foot)
  return <g>
    <g transform={at(hip, angle(hip, knee))}>
      <path d="M-15 0 Q-16 -16 1 -15 Q18 -14 15 8 L12 48 Q1 59 -12 49Z" fill={cloth}/>
      <path d="M-6 6 L-7 42" stroke={gold} strokeWidth="3"/>
    </g>
    <g transform={at(knee, tilt)}>
      <path d="M-12 -2 Q-8 -12 10 -5 Q15 12 9 40 L-8 40Z" fill={cloth}/>
      <path d="M-6 3 L-4 32" stroke={gold} strokeWidth="3"/>
      <path d="M-8 36 H9 V45 H-8Z" fill="#fff6df"/>
    </g>
    <g transform={at(foot, foot.y > -26 ? 0 : tilt)}>
      <path d="M-10 -5 L2 -3 L8 -8 Q15 1 23 2 Q29 4 25 11 H-11Z" fill={rear ? '#bd2b2a' : red}/>
      <path d="M-10 6 H26 V11 H-10Z" fill="#fffcdf" strokeWidth="2"/>
      <path d="M9 -3 L5 1 M14 0 L11 3" stroke="#fff" strokeWidth="2"/>
    </g>
  </g>
}

function arm(shoulder: Point, elbow: Point, hand: Point, rear: boolean) {
  const jacket = rear ? 'var(--fold, #de7613)' : gold
  const line = 'M' + shoulder.x + ' ' + shoulder.y + ' L' + elbow.x + ' ' + elbow.y + ' L' + hand.x + ' ' + hand.y
  return <g>
    <path d={line} fill="none" strokeWidth="24"/>
    <path d={line} stroke={jacket} fill="none" strokeWidth="18"/>
    <path d={line} fill="none" strokeWidth="4"/>
    <g transform={at(hand, angle(elbow, hand))}>
      <rect x="-10" y="-12" width="20" height="9" rx="3" fill={ink}/>
      <path d="M-8 -2 Q-15 6 -5 10 Q10 13 9 4 L8 -1Z" fill={skin}/>
    </g>
  </g>
}

function face(fell: boolean) {
  return <g>
    <path fill={red} d="M-18 -6 Q-38 -13 -53 0 L-42 1 L-47 8 L-19 0 L-40 16 Q-29 18 -17 6Z"/>
    <path fill={skin} d="M-18 -13 Q12 -34 23 -9 L24 2 L29 8 L24 10 Q24 27 8 26 Q-10 25 -17 10Z"/>
    <path fill={ink} d="M-17 17 L-26 10 L-23 6 L-33 3 L-27 -3 L-36 -15 L-23 -13 L-31 -28 L-13 -22 L-14 -36 L1 -29 L14 -35 L12 -27 L24 -29 L22 -23 L33 -14 L21 -10 L12 -13 L5 -2 L1 -8 L-9 8Z"/>
    <path fill="#41516d" stroke="none" d="M-20 -17 L-12 -15 L-10 -23 L-6 -19 L8 -24 L5 -18 L-8 -12Z"/>
    <path fill={red} d="M-26 -10 Q-1 -19 23 -13 L24 -6 Q1 -9 -25 -1Z"/>
    <circle cx="12" cy="-10" r="3" fill="#fff3de" stroke="none"/>
    <path d="M-7 3 Q-19 -5 -17 6 Q-16 13 -8 12" fill={skin}/>
    {fell ? <>
      <path d="M10 0 L17 6 L10 9" fill="none"/>
      <ellipse cx="14" cy="18" rx="4" ry="3" fill={ink}/>
    </> : <>
      <path d="M10 -1 L19 1"/>
      <ellipse cx="16" cy="6" rx="2.3" ry="4" fill={ink} stroke="none"/>
      <path d="M12 16 Q16 19 21 15" fill="none" strokeWidth="2.3"/>
    </>}
    <path d="M3 10 L8 11" stroke="#ef8562" strokeWidth="3"/>
  </g>
}

function effects(body: Skeleton, fall: Tumble, time: number) {
  if (!fall.impact) return null
  const { x, time: impactTime } = fall.impact
  const age = time - impactTime
  return <g>
    {age < .48 && <g opacity={1 - age / .48} fill="#fff7df">
      {Array.from({ length: 9 }, (_, i) => <circle key={i} r={6 + age * 19}
        cx={x + (i - 4) * (8 + age * 50)} cy={-5 - Math.sin(i * 7) ** 2 * age * 98}/>)}
    </g>}
    {[0, 2.1, 4.2].map(offset => {
      const a = time * 7 + offset
      return <path key={offset} fill={gold} stroke={ink} strokeWidth="2"
        transform={at({ x: body.head.x + Math.cos(a) * 40, y: body.head.y - 46 + Math.sin(a) * 10 }, a * 62)}
        d="M0 -13 L4 -4 L13 -3 L6 3 L8 12 L0 7 L-8 12 L-6 3 L-13 -3 L-4 -4Z"/>
    })}
  </g>
}

/** Draw the same jointed character during the controlled flip and the slapstick fall. */
export function Athlete({ body: b, fall, time }: { body: Skeleton; fall?: Tumble; time: number }): ReactElement {
  const height = Math.max(0, -b.hip.y - 105)
  // Follow an unusually long skid so the entire fall stays in the portrait frame.
  const left = Math.min(-270, ...Object.values(b).map(point => point.x - 150))
  return <svg className="acrobat" viewBox={left + ' -420 540 460'} preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    <ellipse cx={b.hip.x} cy="0" rx={(fall ? 106 : 64) - height * .12} ry="9" fill="#221839" opacity={.32 - height * .0008}/>
    <g stroke={ink} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" className="flipInk">
      {arm(b.shoulder, b.rearElbow, b.rearHand, true)}
      {leg(b.hip, b.rearKnee, b.rearFoot, true)}
      <g transform={at(b.hip, angle(b.shoulder, b.hip))}>
        <path d="M-18 -1 Q-24 -35 -18 -61 Q-16 -78 12 -70 L20 -42 L16 1Z" fill={gold}/>
        <path d="M-17 -60 Q-26 -71 -22 -80 Q-7 -73 3 -74 L8 -62Z" fill="var(--fold, #ee8614)"/>
        <path d="M-17 -53 L-9 -18 L4 -9 L-18 -7Z" fill="var(--fold, #e77916)" stroke="none"/>
        <path d="M15 -51 L12 -12 M-4 -20 L-11 -13" fill="none" strokeWidth="2.6"/>
        <path d="M-19 -7 L17 -7 L17 2 H-18Z" fill={ink}/>
      </g>
      {leg(b.hip, b.knee, b.foot, false)}
      <g transform={at(b.head, angle(b.head, b.shoulder))}>{face(Boolean(fall))}</g>
      {arm(b.shoulder, b.elbow, b.hand, false)}
    </g>
    {fall && effects(b, fall, time)}
  </svg>
}
