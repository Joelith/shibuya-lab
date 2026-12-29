import type { Fall } from './chain'

// Count impacts in landing order, even when later branches fall faster.
// Give simultaneous landings separate beats, with a short cap on the backlog.
export function impactBeats(falls: readonly Pick<Fall,'end'>[]) {
  const beats=falls.map(f=>f.end).sort((a,b)=>a-b)
  for (let i=1;i<beats.length;i++) {
    beats[i]=Math.min(beats[i]+.32,Math.max(beats[i],beats[i-1]+.065))
  }
  return beats
}

export function reaction(down:number,total:number) {
  if (!down) return 'serious'
  if (down===total) return 'meltdown'
  const ratio=down/total
  if (ratio>=.8) return 'sobbing'
  if (ratio>=.56) return 'teary'
  if (ratio>=.24) return 'furious'
  return 'shocked'
}
