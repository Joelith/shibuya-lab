import { useEffect, useState } from 'react'
import type { Player } from './tour'

const line: [string,string,number,number][] = [
  ['Kagoshima','鹿児島',87,494], ['Kumamoto','熊本',90,452], ['Fukuoka','福岡',83,420],
  ['Kitakyushu','北九州',111,405], ['Yamaguchi','山口',136,389], ['Hiroshima','広島',170,379],
  ['Okayama','岡山',220,365], ['Himeji','姫路',249,356], ['Kobe','神戸',267,362],
  ['Osaka','大阪',288,362], ['Kyoto','京都',302,341], ['Nagoya','名古屋',346,337],
  ['Hamamatsu','浜松',374,356], ['Shizuoka','静岡',403,341], ['Yokohama','横浜',447,321],
  ['Tokyo','東京',454,303], ['Utsunomiya','宇都宮',463,275], ['Fukushima','福島',471,238],
  ['Sendai','仙台',487,212], ['Morioka','盛岡',491,166], ['Aomori','青森',473,128],
  ['Hakodate','函館',467,93], ['Sapporo','札幌',519,63],
]
export function itinerary(count: number) {
  if (count===2) return [15,22]
  if (count===3) return [9,15,22]
  if (count===4) return [5,9,15,22]
  if (count===5) return [5,9,15,18,22]
  return Array.from({length:count}, (_,i) => Math.round((i+1)*(line.length-1)/count))
}
export function station(count: number, round: number) {
  return line[itinerary(count)[round]]
}

function Train({players}: {players: Player[]}) {
  const w = players.length*23
  return <g transform={'translate('+(-w/2-11)+' -58)'} className="pt-train">
    <path d={'M5 39 H'+(w+29)} stroke="#224263" strokeWidth="6" strokeLinecap="round"/>
    <path d={'M0 36 V10 Q0 4 6 4 H'+w+' q9 0 16 9 l22 15 q7 8 -3 8 Z'} fill="#fffef8" stroke="#193456" strokeWidth="2.5"/>
    <path d={'M'+(w+6)+' 9 l10 2 17 12 h-17 z'} fill="#244367"/>
    <path d={'M1 30 H'+(w+39)} stroke="#086ec4" strokeWidth="4"/>
    {players.map(({avatar},i) => <g key={i} transform={'translate('+(4+i*23)+' 7)'}>
      <rect width="21" height="20" rx="5" fill="#c0e8f4"/>
      <text x="10.5" y="16" fontSize="16" textAnchor="middle">{avatar}</text>
    </g>)}
  </g>
}

// Follow every bend of the line, even on an express trip with just a few stops.
export function RailMap({players,count,round,travelling}: {
  players: Player[]; count: number; round: number; travelling: boolean
}) {
  const stops = itinerary(count)
  const end = stops[round] ?? 0
  const start = stops[round-1] ?? 0
  const [progress, move] = useState(0)
  useEffect(() => {
    if (!travelling) return
    const then = performance.now()
    let id = 0
    function frame(now: number) {
      const t = Math.min(1,(now-then)/1700)
      move(t*t*(3-2*t))
      if (t<1) id = requestAnimationFrame(frame)
    }
    id = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(id)
  }, [travelling,round])
  const position = travelling ? start+(end-start)*progress : end
  const here = Math.floor(position), next = Math.min(here+1,line.length-1)
  const x = line[here][2]+(line[next][2]-line[here][2])*(position-here)
  const y = line[here][3]+(line[next][3]-line[here][3])*(position-here)
  const track = line.map(s => s[2]+','+s[3])
  const location = line[end][0]
  const trainX = Math.min(520,Math.max(25+players.length*12,x))
  const trainY = Math.max(66,y)
  return <svg className="pt-map" viewBox="0 0 660 552" role="img" aria-label={'Japan rail route from Kagoshima to Sapporo. '+(travelling?'Next stop ':'At ')+location}>
    <defs>
      <pattern id="pt-sea" width="44" height="28" patternUnits="userSpaceOnUse">
        <path d="M8 10 q7 6 14 0 q7 6 14 0" fill="none" stroke="#fff" strokeWidth="2.5" opacity=".35"/>
      </pattern>
      <path id="pt-land" d="M60 434l-12-12 14-8 9 5 7-14 16 6 18-15 10 16-6 16 21 11-16 11-7 33-17 24-7-14-9 19-12-9 6-22-11-10 17-17-8-14-14 15-13-8 11-9-14-4 5-10Z
        M160 418l14-17 20 1 15-17 18 6 12-10 17 10-8 22-14 11-8-13-20 6-13 23-13-8 5-14-12 12-10-3Z
        M116 390l12-19 12 3 25-21 25-10 3-10 14 5 34-5 14-11 19 5 9-12 18 8 17-16-1-12 11-19 19-5-9 18 13 7 14-17 18 2 25-24 15-7 19-25 17-10 4-22-6-13 11-17-4-22 14-24 11 6 7-18 18 5-5 14-9-1 4 13 16-6 11 21 7 23-14 23-11 2 5 10-15 12-3 30-2 22 15 22-19 5-8 24-17 10 5-26-15 9-10 17-10-7-8 16-10 1-3-13-12 13-28 3-18-5-2-14-14 12 6 11-17 8-12 24-13 6-23-18 9-17-14 7-12-9-23 4-9 10-25-4-20 13-21-2-18 19-14-8-17 4Z
        M447 80l14-16 23 6 13-13-6-20 13-8 2-23 23 8 29 23 20 3 22-7-3 13 20 12-15 10-29 2-13 16-4 15-25-13-22-11-17 6-2 17-20 3-13 10-9-9 13-10-10-5Z
        M262 378l8-9 4 9-10 9Z M394 233l8-14 7 2-7 16Z M34 412l6-12 5 4-7 12Z"/>
      <g id="pt-hill">
        <path d="M-15 6L-2-13Q0-16 2-13L15 6Z" fill="#438d75"/>
        <path d="M-7-5L0-15 7-5 3-6 0-3-4-6Z" fill="#fffcde"/>
      </g>
      <path id="pt-cloud" d="M0 0q-8-12 10-14 4-20 23-10 19-25 35 1 23-2 21 14 20 0 18 9Z"/>
    </defs>
    <rect width="660" height="552" fill="#a0deea"/>
    <rect width="660" height="552" fill="url(#pt-sea)"/>
    <circle cx="108" cy="108" r="63" fill="#fa6549"/>
    <g fill="#fffef3"><use href="#pt-cloud" x="22" y="159"/><use href="#pt-cloud" x="132" y="120"/>
      <use href="#pt-cloud" x="308" y="58"/><use href="#pt-cloud" x="539" y="305"/><use href="#pt-cloud" x="351" y="475"/></g>
    <g strokeLinejoin="round">
      <use href="#pt-land" stroke="#5bb6ca" strokeWidth="17" y="6"/>
      <use href="#pt-land" stroke="#fdf8d6" strokeWidth="10"/>
      <use href="#pt-land" fill="#94cd88" stroke="#68ae80" strokeWidth="2"/>
    </g>
    {[[101,474],[192,356],[226,349],[212,402],[309,379],[335,311],[388,302],[415,283],[472,188],[485,156],[539,51],[555,62]].map(([a,b]) =>
      <use key={a} href="#pt-hill" x={a} y={b}/>)}
    <g transform="translate(406 322) scale(1.55)"><use href="#pt-hill"/></g>
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <polyline points={track.join(' ')} stroke="#fffcde" strokeWidth="10"/>
      <polyline points={track.join(' ')} stroke="#365471" strokeWidth="5" strokeDasharray="5 7"/>
      <polyline points={[...track.slice(0,here+1), x+','+y].join(' ')} stroke="#e0442d" strokeWidth="6"/>
    </g>
    {[0,...stops].map(i => <circle key={i} cx={line[i][2]} cy={line[i][3]} r="6" stroke="#fff" strokeWidth="3" fill={i<=position?'#d93621':'#193456'}/>)}
    <g fontSize="15" fontWeight="800" paintOrder="stroke" stroke="#f8f6de" strokeWidth="4" fill="#193456">
      {(travelling || location!=='Fukuoka') && <text x="132" y="438">Fukuoka</text>}{(travelling || location!=='Osaka') && <text x="230" y="313">Osaka</text>}
      {(travelling || location!=='Tokyo') && <text x="510" y="316">Tokyo</text>}{(travelling || location!=='Sendai') && <text x="525" y="221">Sendai</text>}{(travelling || location!=='Sapporo') && <text x="524" y="124">Sapporo</text>}
    </g>
    <path d={'M'+x+' '+y+' L'+trainX+' '+(trainY-21)} stroke="#18324c" strokeWidth="3"/>
    <circle cx={x} cy={y} r="10" fill="#e43d29" stroke="white" strokeWidth="4"/>
    <g transform={'translate('+trainX+' '+trainY+')'}><Train players={players}/></g>
    {!travelling && <g transform={'translate('+Math.max(80,x)+' '+(y+32)+')'}>
      <rect x="-70" y="-17" height="34" width="140" rx="17" fill="#182238"/>
      <text textAnchor="middle" y="6" fill="white" fontSize="18" fontWeight="bold">{location}</text>
    </g>}
  </svg>
}
