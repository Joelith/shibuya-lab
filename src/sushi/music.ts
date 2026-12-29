import { randomSequence } from '../layout'

/** A 16-bar, lightly swung sushi-bar loop at 128 BPM. */
export const musicRate = 24000
const beat = 60 / 128
const tau = 2 * Math.PI

/** Render once, folding note releases over the loop boundary for seamless playback. */
export function sushiLoop(): Float32Array {
  const samples = new Float32Array(64 * beat * musicRate)
  const random = randomSequence(381)
  function note(at: number, midi: number, volume: number, voice: 'bell' | 'keys' | 'bass'): void {
    const start = Math.round(at * beat * musicRate)
    const frequency = 440 * 2 ** ((midi - 69) / 12)
    const length = voice === 'bell' ? .52 : voice === 'bass' ? .37 : .26
    for (let i = 0; i < length * musicRate; i++) {
      const t = i / musicRate
      const p = tau * frequency * t
      const edge = Math.min(1, t * 250, (length - t) * 55)
      const tone = voice === 'bell'
        ? Math.sin(p + .56 * Math.sin(3 * p) * Math.exp(-19 * t)) + .12 * Math.sin(4.02 * p)
        : voice === 'bass' ? Math.sin(p) + .38 * Math.sin(2 * p) + .14 * Math.sin(3 * p)
        : Math.sin(p) + .24 * Math.sin(2.005 * p)
      samples[(start + i) % samples.length] += volume * edge * tone * Math.exp(-3 * t / length)
    }
  }
  function drum(at: number, type: 'kick' | 'snap' | 'brush', gain: number): void {
    const start = Math.round(at * beat * musicRate)
    let last = 0
    for (let i = 0; i < .18 * musicRate; i++) {
      const t = i / musicRate
      const noise = random() * 2 - 1
      const tone = type === 'kick' ? Math.sin(tau * 68 * t + 8 * (1 - Math.exp(-48 * t))) :
        type === 'snap' ? .55 * noise + .45 * Math.sin(tau * 355 * t) : noise - last
      last = noise
      samples[(start + i) % samples.length] += gain * tone * Math.min(1, t * 630, (.18 - t) * 100) *
        Math.exp(-(type === 'kick' ? 21 : 54) * t)
    }
  }
  // Root and syncopated piano voicing. The second half varies the responses.
  const changes = [
    [41,57,60,64], [43,59,62,65], [40,55,59,62], [45,60,64,67],
    [38,53,57,60], [43,57,59,65], [36,55,59,64], [36,55,58,64],
  ]
  const phrases = [
    [0,76,79,0,81,0,0,76], [74,0,0,71,0,74,0,0],
    [0,71,74,0,76,79,0,0], [81,0,76,0,0,72,76,0],
    [77,0,0,76,74,0,69,0], [0,71,0,74,0,77,76,74],
    [72,0,0,0,0,67,69,0], [70,0,0,72,0,0,0,0],
    [0,76,79,0,81,0,84,0], [83,0,0,79,0,74,0,0],
    [0,79,0,76,0,74,71,0], [72,0,0,76,81,0,0,0],
    [0,77,0,74,69,0,72,0], [71,74,0,0,79,0,77,0],
    [76,0,0,74,0,72,0,0], [0,0,67,0,70,0,72,0],
  ]
  phrases.forEach((phrase, bar) => {
    const at = bar * 4
    const [root, ...chord] = changes[bar % changes.length]
    note(at, root, .19, 'bass')
    note(at + 1.55, root + 7, .105, 'bass')
    note(at + 2, root + 12, .12, 'bass')
    if (bar % 2) note(at + 3.55, root + 7, .085, 'bass')
    for (const pitch of chord) {
      note(at + .55, pitch, .047, 'keys')
      note(at + 2.55, pitch, .039, 'keys')
    }
    drum(at, 'kick', .21)
    drum(at + 2, 'kick', .165)
    drum(at + 1, 'snap', .092)
    drum(at + 3, 'snap', .093)
    for (let i = 0; i < 4; i++) drum(at + i + .55, 'brush', i % 2 ? .027 : .042)
    phrase.forEach((pitch, i) => {
      if (pitch) note(at + i / 2 + (i % 2 ? .05 : 0), pitch, .105, 'bell')
    })
  })
  return samples
}
