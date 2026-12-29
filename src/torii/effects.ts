export type Cue = 'clear' | 'thump' | 'quake' | 'warning' | 'finish'

export function effect(cue: Cue, rate: number) {
  const length = { clear:.34, thump:.3, quake:.76, warning:.12, finish:.7 }[cue]
  const data = new Float32Array(Math.round(length * rate))
  let low = 0
  for(let i=0;i<data.length;i++) {
    const t = i/rate, u = t/length
    const wave = (cycles: number) => Math.sin(2*Math.PI*cycles)
    const noise = Math.random()*2-1
    low += (noise-low)*.06
    const sound = cue === 'quake' ? (low*2.6+.21*wave(47*t))*(.7+.3*wave(12*t))
      : cue === 'thump' ? (.6*wave(142*t-158*t*t)+noise*.36)*Math.exp(-6*u)
      : cue === 'warning' ? wave(t*352)*.34
      : (.41*wave(880*t)+.13*wave(1770*t)+.2*wave((cue==='clear'?1320:1100)*t))*Math.exp(-3*u)
    data[i] = sound * .19 * Math.min(1, t*260) * (1-u)
  }
  return data
}
