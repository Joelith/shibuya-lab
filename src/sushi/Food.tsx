import { memo, type ReactElement } from 'react'
import type { Food as Item } from './round'

const ink = '#251d32'
const shades = {
  red: ['#ec2044', '#a90732', '#ff9092'],
  pink: ['#ff86c0', '#cf4486', '#ffdcf1'],
  blue: ['#32baff', '#2962c1', '#bcfaff'],
  orange: ['#ff752d', '#d53b17', '#ffe4ad'],
  gold: ['#ffce15', '#e38204', '#ffffb3'],
}

function Rice() {
  return <g>
    <path d="M21 48Q16 51 18 59Q13 66 20 71Q19 77 29 78Q31 85 41 83Q46 89 55 84Q63 88 70 82Q80 84 84 78Q95 78 95 70Q103 64 98 56Q99 43 85 41Z" fill="#f9e0be"/>
    <path d="M22 50Q16 54 22 61Q18 70 29 69Q29 78 40 75Q44 82 55 78Q63 80 69 74Q79 76 83 69Q92 69 92 59V42Z" fill="#fffef0" stroke="none"/>
    <path d="M25 62l4 2m6 5 3-2m7 4 2 3m9-5 4 2m10-4 4-3m8-1 2-5m-24 20 5-1m22-10 2-3" fill="none" stroke="#dfbfaa" strokeWidth="3"/>
  </g>
}

function Art({ item }: { item: Item }): ReactElement {
  if (item === 'bomb') return <>
    <Rice/>
    <path d="M63 33Q60 2 91 14" fill="none" strokeWidth="7"/>
    <path d="M65 31Q61 4 91 14" fill="none" stroke="#ffbf50" strokeWidth="3"/>
    <path d="M92 6L98 -3L99 8L111 5L104 15L113 23L101 21L98 32L93 22L82 26L87 16L78 8Z" fill="#ff5428" strokeWidth="3"/>
    <circle className="ssFuse" cx="96" cy="14" r="6" fill="#fff588" stroke="none"/>
    <rect x="48" y="14" width="26" height="15" rx="4" fill="#767496"/>
    <path d="M18 57Q19 23 59 22Q100 21 104 56Q103 73 60 74Q18 73 18 57Z" fill="#211e35"/>
    <path d="M27 44Q37 24 67 28" stroke="#65657c" strokeWidth="6" fill="none"/>
    <path d="M37 44L50 51M84 44L71 51" stroke="#ff533c" strokeWidth="7"/>
    <path d="M48 63L54 57L61 63L68 57L74 63" stroke="white" fill="none" strokeWidth="4"/>
  </>
  const [colour, recipe] = item.split('-')
  const [base, deep, light] = shades[colour as keyof typeof shades]
  if (recipe === 'tamago') return <>
    <Rice/>
    <path d="M9 32L33 13Q36 10 43 11L107 19Q114 20 114 28V44L88 65L13 57Q7 56 7 50V38Z" fill={deep}/>
    <path d="M8 34L35 11L112 20L86 44L8 36Z" fill={light}/>
    <path d="M8 35L86 44V65L12 57Q7 56 7 49Z" fill={base}/>
    <path d="M14 48L80 55M93 50L108 37" fill="none" stroke={light} strokeWidth="3"/>
    <path d="M20 31L37 17L49 18" stroke="#fff" fill="none" strokeWidth="4"/>
    <path d="M36 38L63 13L84 15L58 42L58 85Q46 87 36 81Z" fill="#1d2539"/>
    <path d="M42 41L52 42V60L42 56ZM44 36L64 18L73 19L53 37Z" fill="#49596b" stroke="none"/>
  </>
  if (recipe === 'maki') return <>
    <path d="M19 34Q18 9 54 8Q77 5 89 19L106 44Q115 61 95 79Q63 101 39 78L22 56Q15 47 19 34Z" fill="#191f32"/>
    <path d="M21 29Q42 -2 79 19Q51 19 38 51L23 48Z" fill="#485065" stroke="none"/>
    <path d="M28 27l6 7m5-15 5 6m6-10 5 4" stroke="#88889b" fill="none" strokeWidth="4"/>
    <g transform="rotate(-19 70 55)">
      <ellipse cx="69" cy="54" rx="39" ry="33" fill="#35374a"/>
      <ellipse cx="69" cy="54" rx="34" ry="28" fill="#fff9e9" strokeWidth="2.5"/>
      <path d="M42 53l2-4m8 20 4 1m24 0 4-2m8-24 2 4M66 32l-4 2" stroke="#e6ccaf" strokeWidth="3"/>
      <path d="M47 53Q53 36 74 37Q95 39 90 57Q84 73 60 70Q44 68 47 53Z" fill={base} stroke={deep} strokeWidth="2"/>
      <path d="M52 57Q67 66 84 57Q81 67 64 67Q51 66 52 57" fill={deep} stroke="none"/>
      <path d="M56 48l7-4m6 0 4 1" stroke={light} strokeWidth="5"/>
      <path d="M80 54l11-7-3 14Z" fill="#96dc58" strokeWidth="2.5"/>
    </g>
  </>
  if (recipe === 'gunkan') return <>
    <path d="M14 39Q12 20 60 18Q104 17 106 37L102 68Q99 84 57 85Q17 84 17 67Z" fill="#1b2033"/>
    <ellipse cx="60" cy="38" rx="44" ry="18" fill="#fff5dc" strokeWidth="2"/>
    {[[37,30],[57,21],[77,24],[92,34],[68,35],[47,38],[27,39],[83,46],[58,48],[36,48]].map(([x,y]) =>
      <g key={x} transform={'translate(' + x + ' ' + y + ')'}>
        <circle r="12" fill={deep} strokeWidth="2.4"/><circle r="10" cy="-2" fill={base} stroke="none"/>
        <path d="M-6 -4l4-3" stroke="white" strokeWidth="4"/>
      </g>)}
    <path d="M14 42Q55 68 106 42L103 68Q97 84 57 85Q17 84 17 67Z" fill="#252b3a"/>
    <path d="M23 55l11 5 1 16-11-5Zm16 6 5 1v16l-5-1ZM90 59l10-5-2 14-8 6Z" fill="#4f5867" stroke="none"/>
    <path d="M51 63l25-1-8 4 16 2-33 2Z" fill="#151a2b" stroke="none"/>
  </>
  if (recipe === 'prawn') return <>
    <Rice/>
    <path d="M78 44Q95 30 97 8Q109 10 107 25Q113 21 118 24Q117 39 91 47Z" fill={base}/>
    <path d="M90 40L102 24M96 40l14-11" stroke={deep} strokeWidth="3"/>
    <path d="M7 66Q7 42 25 35Q32 24 47 25Q57 16 71 23Q82 19 98 35L91 47Q81 43 76 48Q73 57 61 56Q56 64 44 63Q39 72 27 70L15 73Z" fill={base}/>
    <path d="M12 65Q25 57 36 58Q52 58 68 46L86 38Q92 38 92 44Q82 40 75 46Q69 54 59 54Q52 63 43 60Q34 70 26 67L16 69Z" fill={deep} stroke="none"/>
    <path d="M24 39Q37 39 42 60M46 28Q61 33 60 53M68 25Q78 30 76 44" stroke="#fff2dc" strokeWidth="7" fill="none"/>
    <path d="M15 55l5-6m19-15 3-1m17-5h3" stroke="white" strokeWidth="4"/>
  </>
  return <>
    <Rice/>
    <path d="M7 55Q10 21 52 14Q93 6 111 39L115 53Q104 50 98 54Q73 68 43 64Q23 61 15 67Z" fill={deep}/>
    <path d="M10 54Q15 23 54 16Q91 10 109 41Q95 39 76 48Q55 56 33 53Q19 52 10 58Z" fill={base} stroke="none"/>
    <path d="M25 31Q36 36 39 53L37 62M45 21Q60 29 61 51L59 61M67 16Q83 23 86 43L88 56M94 23L107 42" stroke={light} strokeWidth="5" fill="none"/>
    <path d="M39 29Q49 22 62 22m9-1 5 1" fill="none" stroke="white" strokeWidth="4"/>
    {item === 'gold' && <path d="M57 6L64 26L84 32L64 39L57 60L49 39L30 32L49 25Z" fill="white" stroke="#ff9a00" strokeWidth="3"/>}
  </>
}

/** Tickets and plates use the exact same drawing and palette. */
export const SushiArt = memo(function SushiArt({ item }: { item: Item }): ReactElement {
  return <svg className="ssFood" viewBox="0 0 122 96" role="img" aria-label={item === 'gold' ? 'Golden sushi' : item === 'bomb' ? 'Bomb sushi' : item.replace('-', ' ')}
    stroke={ink} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round"><Art item={item}/></svg>
})

export const Saucer = memo(function Saucer({ gold }: { gold: boolean }) {
  return <svg className="ssDish" viewBox="0 0 150 90" aria-hidden="true">
    <ellipse cx="75" cy="52" rx="71" ry="36" fill={gold ? '#ed9004' : '#abcadb'} stroke="#181d33" strokeWidth="4"/>
    <ellipse cx="75" cy="43" rx="72" ry="38" fill={gold ? '#fff584' : '#fffdf5'} stroke="#181d33" strokeWidth="4"/>
    <ellipse cx="75" cy="43" rx="64" ry="32" fill="none" stroke={gold ? '#ea8e0c' : '#385185'} strokeWidth="4"/>
    <ellipse cx="75" cy="44" rx="54" ry="25" fill={gold ? '#ffc024' : '#e7eff9'} stroke={gold ? '#c67916' : '#6786aa'} strokeWidth="1.6"/>
    <ellipse cx="75" cy="48" rx="44" ry="18" fill="#422336" opacity=".2"/>
  </svg>
})
