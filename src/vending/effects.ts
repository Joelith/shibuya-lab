import type { Kind } from './round'

export type Cue = Kind | 'quake' | 'end'

// Low rattling cabinet, bright glass clinks and a downward splat.
export function render(cue: Cue, rate: number) {
  const length = {soda:.15, ramune:.22, gold:.4, poo:.29, quake:.9, end:.6}[cue]
  const samples = new Float32Array(Math.round(length*rate))
  let noise = 0
  for (let i=0; i<samples.length; i++) {
    const t = i/rate, u = t/length
    const sine = (hz:number) => Math.sin(Math.PI*2*hz*t)
    noise += (Math.random()*2-1-noise)*.15
    const freq = cue==='gold' ? 1310 : cue==='ramune' ? 960 : 680
    const signal = cue==='quake' ? (.16*noise+.055*sine(62+3*sine(4)))*(.6+.4*sine(13))
      : cue==='poo' ? .14*sine(320-145*u)+.18*noise
      : cue==='end' ? .09*sine(395)+.05*sine(386)
      : (.1*sine(freq)+.032*sine(freq*2.4)+.04*noise)*Math.exp(-3*u)
    samples[i] = signal*Math.min(1,t*350)*(1-u)
  }
  return samples
}
