// An abridged Tokyo network. Each segment between named nodes is one game stop.
// Label offsets are in the same coordinates as the schematic.
export const stations = {
  Ogikubo: [53,275,0,28],
  Shinjuku: [141,275,0,27],
  'Shinjuku-sanchome': [231,275,-23,-28],
  Yotsuya: [329,275,0,-27],
  'Akasaka-mitsuke': [411,357,21,-30],
  Ginza: [534,480,0,30],
  Tokyo: [534,369,19,0],
  Otemachi: [534,224,-12,28],
  Ochanomizu: [437,127,0,-26],
  Korakuen: [329,127,0,-25],
  Ikebukuro: [231,45,-27,0],
  Nakano: [52,166,0,-25],
  Waseda: [137,166,0,-25],
  Iidabashi: [316,166,0,25],
  Kudanshita: [406,224,0,-25],
  Nihombashi: [621,311,26,-6],
  Kayabacho: [700,390,21,0],
  Kiba: [766,481,-18,0],
  Urayasu: [766,569,-20,0],
  Shibuya: [231,525,0,27],
  Omotesando: [324,432,20,0],
  'Aoyama-itchome': [324,376,-14,-21],
  Shimbashi: [421,560,0,27],
  Kanda: [621,218,19,0],
  Ueno: [621,96,-23,0],
  Asakusa: [758,96,0,27],
  'Kita-senju': [621,38,20,0],
  Akihabara: [700,175,0,-26],
  Tsukiji: [633,553,0,28],
  Hibiya: [477,480,0,-28],
  Roppongi: [342,516,0,28],
  Ebisu: [159,577,0,-26],
  'Naka-meguro': [69,577,0,-26],
  Zoshigaya: [231,105,-17,0],
  'Higashi-shinjuku': [231,205,-17,0],
  'Kita-sando': [231,364,-17,0],
  'Meiji-jingumae': [231,450,-17,0],
} as const

export type Station = keyof typeof stations
export const stops = Object.keys(stations) as Station[]
export const letters = ['M','G','T','H','F'] as const
export type Line = typeof letters[number]
type Route = {
  name: string
  color: string
  stops: Station[]
  // Intermediate bends on the segment AFTER the specified station.
  bends?: Partial<Record<Station, number[][]>>
}
export const routes: Record<Line, Route> = {
  M: {
    name: 'Marunouchi', color: '#e63b42',
    stops: ['Ogikubo','Shinjuku','Shinjuku-sanchome','Yotsuya','Akasaka-mitsuke','Ginza','Tokyo','Otemachi','Ochanomizu','Korakuen','Ikebukuro'],
    bends: { Korakuen:[[313,127]] },
  },
  G: {
    name: 'Ginza', color: '#f59805',
    stops: ['Shibuya','Omotesando','Aoyama-itchome','Akasaka-mitsuke','Shimbashi','Ginza','Nihombashi','Kanda','Ueno','Asakusa'],
    bends: {'Aoyama-itchome':[[392,376]],'Akasaka-mitsuke':[[411,550]],Shimbashi:[[454,560]],Ginza:[[621,393]]},
  },
  T: {
    name: 'Tozai', color: '#019cce',
    stops: ['Nakano','Waseda','Iidabashi','Kudanshita','Otemachi','Nihombashi','Kayabacho','Kiba','Urayasu'],
    bends: {Iidabashi:[[348,166]], Kayabacho:[[766,456]]},
  },
  H: {
    name: 'Hibiya', color: '#63768d',
    stops: ['Naka-meguro','Ebisu','Roppongi','Hibiya','Ginza','Tsukiji','Kayabacho','Akihabara','Ueno','Kita-senju'],
    bends: {Ebisu:[[250,577],[311,516]],Roppongi:[[441,516]],Ginza:[[607,553]],Tsukiji:[[700,486]]},
  },
  F: {
    name: 'Fukutoshin', color: '#9352b6',
    stops: ['Ikebukuro','Zoshigaya','Higashi-shinjuku','Shinjuku-sanchome','Kita-sando','Meiji-jingumae','Shibuya'],
  },
}
export function linesAt(stop: Station) {
  return letters.filter(line=>routes[line].stops.includes(stop))
}
export type Direction = 1 | -1
export function terminal(line: Line, dir: Direction) {
  const list = routes[line].stops
  return list[dir===1 ? list.length-1 : 0]
}
export function directionAt(stop: Station, line: Line, dir: Direction): Direction {
  return terminal(line,dir) === stop ? (dir===1 ? -1 : 1) : dir
}
export function ride(stop: Station, line: Line, dir: Direction, count: number) {
  const list = routes[line].stops
  const at = list.indexOf(stop)
  const index = Math.max(0,Math.min(list.length-1,at+dir*count))
  return { stop:list[index], count:Math.abs(index-at) }
}

function distances(start: Station) {
  const hops = new Map<Station,number>([[start,0]])
  for (const [station,d] of hops) {
    for (const line of linesAt(station)) {
      for (const dir of [-1,1] as const) {
        const next = ride(station,line,dir,1).stop
        if (!hops.has(next)) hops.set(next,d+1)
      }
    }
  }
  return hops
}
const table = new Map(stops.map(start=>[start, distances(start)]))
export const distance = (a: Station,b: Station) => table.get(a)!.get(b)!

// Keep the two players on opposite sides of the track, even travelling in
// opposite directions. Offset each corner along the bisector of its normals.
export function track(line:Line, from?:Station, to?:Station, offset=0) {
  const {stops,bends} = routes[line]
  const start = from ? stops.indexOf(from) : 0
  const end = to ? stops.indexOf(to) : stops.length-1
  const points = stops.slice(Math.min(start,end), Math.max(start,end)+1).flatMap((stop,i,list) =>
    [stations[stop].slice(0,2), ...(i===list.length-1 ? [] : bends?.[stop] ?? [])])
  const normals = points.slice(1).map(([x,y],i)=>{
    const dx = x-points[i][0], dy = y-points[i][1]
    const length = Math.hypot(dx,dy)
    return [-dy/length,dx/length]
  })
  const path = points.map(([x,y],i)=>{
    const a = normals[i-1] ?? normals[i], b = normals[i] ?? a
    if (!offset || !a) return [x,y]
    const scale = offset/(1+a[0]*b[0]+a[1]*b[1])
    return [x+(a[0]+b[0])*scale,y+(a[1]+b[1])*scale]
  })
  return (start>end ? path.reverse() : path).map(p=>p.join(',')).join(' ')
}
