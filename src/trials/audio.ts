import { SoundBank } from '../SoundBank'
import { reactionDelay, type Game } from './game'
type Cue = Game['sounds'][number]
const tau = Math.PI * 2
const flourish = [587.33, 739.99, 880, 1174.66]
/** Original short sounds, synthesised once per device sample rate. */
export function cue(name: Cue, rate: number): Float32Array {
  const spec: Record<Cue, number[]> = {
    tick: [1200, 490, 0.045],
    ding: [960, 945, 0.46],
    star: [2300, 360, 0.21],
    draw: [117, 460, 0.22],
    ready: [932, 1175, 0.24],
    water: [330, 1160, 0.23],
    prize: [760, 420, 0.37],
    bow: [275, 98, 0.32],
    pop: [570, 85, 0.14],
    hit: [167, 79, 0.19],
    gold: [1318, 1318, 1.48],
    miss: [210, 94, 0.26],
    wail: [355, 140, 1.42],
    flutter: [540, 210, 0.63],
  }
  const [from, to, length] = spec[name],
    samples = new Float32Array(Math.ceil(rate * length))
  let noise = 0,
    phase = 0
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate,
      u = t / length
    phase += (tau * (to + (from - to) * Math.exp(-6 * u))) / rate
    noise += (name === 'flutter' ? 0.17 : 0.48) * (Math.random() * 2 - 1 - noise)
    const wind = name === 'star' || name === 'flutter'
    const pulse = name === 'flutter' ? Math.sin(23 * t) ** 2 : name === 'star' ? 0.7 + 0.3 * Math.sin(175 * t) : 1
    let value = Math.sin(phase) * 0.68 + Math.sin(phase * 2.02) * 0.25 + noise * 0.3
    if (wind) value = (noise * 0.68 + 0.09 * Math.sin(phase)) * pulse
    if (name === 'ding' || name === 'ready')
      value = 0.48 * Math.sin(phase) + 0.24 * Math.sin(1.5 * phase) + 0.17 * Math.sin(3.025 * phase)
    if (name === 'pop' || name === 'hit') value += noise * Math.exp(-15 * u) * 1.3
    let env = wind ? Math.sin(Math.PI * u) ** 2 : Math.exp(-5 * u)
    if (name === 'star') value = 2.1 * value + 0.25 * Math.sin(phase) * pulse
    if (name === 'draw') {
      value = (0.5 * Math.sin(phase) + 0.6 * noise) * (0.6 + 0.4 * Math.sin(117 * t))
      env = Math.sin(Math.PI * u)
    }
    if (name === 'bow') {
      // Snapping string and an air rush that follows the arrow.
      value += 0.46 * Math.sin(tau * 436 * t + 4 * Math.sin(57 * t)) + 2.1 * noise * Math.sin(Math.PI * u)
    }
    if (name === 'water') {
      value = 0.34 * Math.sin(tau * (338 * t + 1650 * t * t)) + 0.16 * noise
      env = Math.sin(Math.PI * u) ** 2
    }
    if (name === 'prize') {
      // Porcelain ping followed by a lower knock as the prize topples.
      value = Math.sin(tau * 874 * t) * 0.58 + Math.sin(tau * 1361 * t) * 0.28 + noise * 0.36
      if (t > 0.13) value += 1.9 * Math.sin(tau * 212 * t) * Math.exp(-18 * (t - 0.13))
    }
    if (name === 'gold') {
      // The impact lands first. The flourish comes in with the portrait.
      env = 1
      value = 0
      const age = t - reactionDelay
      if (age >= 0) {
        value = Math.sin(tau * 83 * age + 7 * (1 - Math.exp(-74 * age))) * Math.exp(-10 * age)
        for (let j = 0; j < flourish.length; j++) {
          const v = age - j * 0.094
          if (v < 0) continue
          const p = tau * flourish[j] * v
          value +=
            (0.54 * Math.sin(p) + 0.18 * Math.sin(2.01 * p) + 0.09 * Math.sin(3.04 * p)) *
            Math.min(1, v * 180) *
            Math.exp(-6 * v)
        }
      }
    }
    // Three staggered, sliding cartoon voices follow the crowd onto the range.
    if (name === 'wail') {
      env = 1
      value = Math.sin(phase) * Math.exp(-22 * t)
      for (let j = 0; j < 3; j++) {
        const v = (t - reactionDelay - j * 0.068) / 0.99
        if (v < 0 || v > 1) continue
        const p = tau * (v * (360 + 65 * j) - 113 * v * v) + 1.7 * Math.sin((34 + j * 3) * v)
        value +=
          (Math.sin(p) + 0.45 * Math.sin(p * 2) + 0.2 * Math.sin(p * 3)) * Math.sin(Math.PI * v) ** 0.6 * 0.35
      }
    }
    samples[i] = (name === 'wail' ? 0.14 : 0.22) * value * env * Math.min(1, t * 550, (length - t) * 400)
  }
  return samples
}
/** A sparse koto-like figure over a soft festival drum. Wrap all tails through the loop. */
export function backing(): Float32Array {
  const rate = 24000,
    beat = 0.6,
    data = new Float32Array(rate * beat * 32)
  function pluck(at: number, midi: number, amount: number, drum = false): void {
    const offset = Math.round(rate * beat * at)
    const f = 440 * 2 ** ((midi - 69) / 12)
    for (let i = 0; i < rate * 1.2; i++) {
      const t = i / rate,
        p = tau * f * t
      const value = drum
        ? Math.sin(p + 9 * (1 - Math.exp(-80 * t))) * Math.exp(-18 * t)
        : (0.72 * Math.sin(p) + 0.27 * Math.sin(1.003 * p)) * Math.exp(-5 * t) +
          (0.35 * Math.sin(2.005 * p) + 0.24 * Math.sin(3.01 * p)) * Math.exp(-12 * t)
      data[(offset + i) % data.length] += amount * value * Math.min(1, t * 225, (1.2 - t) * 120)
    }
  }
  // Soft wooden rim taps and a short brushed shaker on the offbeats.
  function percussion(at: number, amount: number, rim: boolean): void {
    const start = Math.round(rate * beat * at)
    let previous = 0
    for (let i = 0; i < rate * 0.095; i++) {
      const t = i / rate
      const noise = Math.random() * 2 - 1
      const sample = rim ? Math.sin(tau * 698 * t) + 0.48 * Math.sin(tau * 1073 * t) : noise - previous
      previous = noise
      data[(start + i) % data.length] += amount * sample * Math.exp(-54 * t) * Math.min(1, t * 850)
    }
  }
  const phrases = [
    [62, 0, 69, 0, 0, 71, 74, 0],
    [0, 69, 0, 66, 64, 0, 0, 0],
    [59, 0, 64, 66, 0, 69, 0, 64],
    [0, 0, 62, 0, 0, 0, 0, 57],
    [62, 0, 69, 0, 0, 74, 76, 0],
    [78, 0, 0, 74, 71, 0, 69, 0],
    [0, 66, 0, 64, 0, 0, 59, 0],
    [62, 0, 0, 0, 0, 0, 0, 0],
  ]
  phrases.forEach((row, b) => {
    const root = [38, 35, 40, 33][b % 4]
    pluck(4 * b, root, 0.22)
    pluck(4 * b + 2.5, root + 7, 0.13)
    pluck(4 * b, 33, 0.18, true)
    pluck(4 * b + 1.5, 45, 0.073, true)
    pluck(4 * b + 2, 38, 0.12, true)
    percussion(4 * b + 1, 0.071, true)
    percussion(4 * b + 3, 0.086, true)
    for (let i = 0; i < 4; i++) percussion(4 * b + i + 0.5, i % 2 ? 0.036 : 0.024, false)
    if (b % 2) pluck(4 * b + 3.5, root + 19, 0.088)
    row.forEach((pitch, j) => {
      if (!pitch) return
      const at = b * 4 + j * 0.5
      pluck(at, pitch, 0.18)
      pluck(at + 0.75, pitch, 0.035)
    })
  })
  return data
}
/** Scoped to a single tournament screen, sharing the project's audio engine. */
export class TrialsAudio {
  private bank = new SoundBank(cue)
  private ctx?: AudioContext
  private gain?: GainNode
  private muted = false
  private music = true
  private loop?: Float32Array

  /** Start on the tournament button and retry on later gestures if the browser suspended audio. */
  resume(): void {
    if (this.muted) return
    const ctx = this.bank.enable()
    if (!ctx || ctx === this.ctx) return
    this.ctx = ctx
    const pcm = (this.loop ??= backing())
    const track = ctx.createBuffer(1, pcm.length, 24000)
    track.getChannelData(0).set(pcm)
    const source = ctx.createBufferSource()
    source.buffer = track
    source.loop = true
    this.gain = ctx.createGain()
    this.gain.gain.value = 0
    this.setMusic(this.music)
    source.connect(this.gain).connect(ctx.destination)
    source.start()
  }
  /** Fade the music independently while shot feedback remains active. */
  setMusic(on: boolean): void {
    this.music = on
    if (this.gain && this.ctx) this.gain.gain.setTargetAtTime(on ? 0.355 : 0, this.ctx.currentTime, 0.04)
  }
  /** Freeze music and in-progress effects together. */
  pause(): void {
    if (this.ctx) void this.ctx.suspend().catch(() => {})
  }
  mute(value: boolean): void {
    this.muted = value
    if (value) this.close()
  }
  /** Emit a single feedback cue. */
  play(name: Cue): void {
    if (!this.muted) this.bank.play(0, name, { gap: 0.03 })
  }
  /** Release audio on exit. */
  close(): void {
    this.bank.close()
    this.ctx = undefined
    this.gain = undefined
  }
}
