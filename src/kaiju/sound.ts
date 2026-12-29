import { randomSequence } from '../layout'
import type { Cue } from './match'

/** Short arcade effects. A falling noise burst gives the footprint its thud. */
export function effect(cue: Cue, rate: number): Float32Array {
  const [duration, start, end] = {
    jump: [.18, 230, 810], warning: [.78, 680, 160], impact: [.72, 125, 28],
    power: [.33, 90, 650], score: [.34, 550, 1120], siren: [.8, 375, 790],
    end: [.65, 440, 100], tick: [.15, 620, 620],
  }[cue]
  const data = new Float32Array(Math.ceil(duration * rate))
  const random = randomSequence(125)
  let phase = 0, rumble = 0
  for (let i = 0; i < data.length; i++) {
    const t = i / data.length
    const sweep = cue === 'siren' ? Math.sin(Math.PI * t) : cue === 'score' ? Number(t > .28) : t
    phase += Math.PI * 2 * (start + (end - start) * sweep) / rate
    rumble = .88 * rumble + .12 * (random() * 2 - 1)
    const tone = cue === 'impact' ? Math.sin(phase) * .48 + rumble * 2 : Math.sin(phase) * .14
    data[i] = tone * Math.min(1, i / (.005 * rate)) * (1 - t) ** (cue === 'impact' ? 3 : .7)
  }
  return data
}
