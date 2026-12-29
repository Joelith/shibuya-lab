export type Cue = 'change' | 'board' | 'score' | 'stop'
export function render(cue:Cue,rate:number) {
  const length = {change:.085,board:.52,score:.52,stop:.36}[cue]
  const samples = new Float32Array(Math.round(length*rate))
  let hiss = 0
  for (let i=0;i<samples.length;i++) {
    const t=i/rate,u=t/length
    const sine=(hz:number)=>Math.sin(Math.PI*2*t*hz)
    hiss += (Math.random()*2-1-hiss)*.12
    const signal = cue==='board' ? (hiss*.28 + .025*sine(90+100*u))*Math.sin(u*Math.PI)
      : cue==='change' ? .064*sine(660)
      : cue==='stop' ? .07*sine(410-90*u)
      : (.067*sine(988)+.042*sine(1481)) * Math.exp(-3*u)
    samples[i]=signal*Math.min(1,t*300)*(1-u)
  }
  return samples
}
