import { musicRate, sushiLoop } from './music'
import { SoundBank } from '../SoundBank'
import type { InputResult, Side } from './round'

/** Render the short sounds once at the device's sample rate. Pitch bends settle
 * exponentially, and a short attack and release avoid clicks at the boundaries. */
export function renderCue(cue: InputResult, rate: number): Float32Array {
  const lengths = { move: .052, empty: .085, wrong: .39, match: .39, gold: .64, bomb: .38 }
  const samples = new Float32Array(Math.ceil(rate * lengths[cue]))
  function ping(at: number, hz: number, length: number, gain: number, bend = 0) {
    const start = Math.round(at * rate)
    const attack = Math.min(.005, length * .04)
    let phase = 0
    for (let i = 0; i < length * rate && start + i < samples.length; i++) {
      const t = i / rate
      const envelope = Math.min(t / attack, 1, (length - t) / .006) * Math.exp(-5 * t / length)
      samples[start + i] += gain * envelope * Math.sin(phase)
      phase += 2 * Math.PI * (hz + bend * Math.exp(-6 * t / length)) / rate
    }
  }
  // A little vowel-like squeak, with a pitch scoop and a quick release.
  function chirp(at: number, from: number, to: number, length: number, gain: number): void {
    let phase = 0
    const start = Math.round(at * rate)
    for (let i = 0; i < length * rate; i++) {
      const u = i / (length * rate)
      phase += 2 * Math.PI / rate * (from + (to - from) * u + 24 * Math.sin(4 * Math.PI * u))
      const voice = Math.sin(phase) + .31 * Math.sin(phase * 2) + .16 * Math.sin(phase * 3)
      samples[start + i] += voice * gain * Math.sin(Math.PI * u) ** 1.35
    }
  }
  if (cue === 'move') {
    // Short, inharmonic resonances give the tick a hollow bamboo sound.
    ping(0, 690, .047, .047, 55)
    ping(0, 1660, .028, .044, 90)
    ping(.002, 2440, .021, .023)
    // A few milliseconds of grain at contact, softened above the wood resonances.
    let noise = 0
    for (let i = 0; i < .012 * rate; i++) {
      noise = .62 * noise + .38 * (Math.random() * 2 - 1)
      samples[i] += .108 * noise * Math.exp(-450 * i / rate)
    }
  } else {
    // Every pinch has a little pop. Only a plate with food earns a follow-up.
    ping(0, 670, .079, .106, -425)
    ping(0, 1330, .041, .028, -550)
    if (cue === 'wrong') {
      chirp(.05, 710, 490, .106, .08)
      chirp(.142, 545, 212, .215, .092)
      ping(.17, 203, .21, .05, 125)
    } else if (cue === 'bomb') {
      // Cartoon poof with a rubbery falling whistle, kept softer than a real blast.
      ping(.052, 74, .31, .15, 172)
      chirp(.075, 985, 165, .28, .062)
      for (let i = 0; i < .17 * rate; i++) {
        samples[Math.round(.052 * rate) + i] += (Math.random() - .5) * .09 * Math.exp(-23 * i / rate)
      }
    } else if (cue === 'match' || cue === 'gold') {
      const gold = cue === 'gold'
      chirp(.052, 430, 675, .085, .072)
      chirp(.128, 660, gold ? 1060 : 888, .125, .067)
      const pitches = gold ? [784, 988, 1175, 1568, 1976] : [880, 1320]
      pitches.forEach((hz, i) => {
        const at = .108 + i * .066
        const length = gold ? .26 : .205
        ping(at, hz, length, .073 - i * .006, -hz * .07)
        ping(at, hz * 2.01, length * .55, .013)
        if (gold) ping(at + .025, hz * 1.5, length * .8, .023)
      })
    }
  }
  return samples
}

export class SushiSound {
  private readonly bank = new SoundBank(renderCue)

  private pcm?: Float32Array
  private context?: AudioContext
  private gain?: GainNode
  private music = true

  /** Start on a player gesture. Rejoining a running round keeps the same beat. */
  enable(elapsed: number): void {
    const ctx = this.bank.enable()
    if (!ctx || ctx === this.context) return
    this.context = ctx
    const pcm = this.pcm ??= sushiLoop()
    const buffer = ctx.createBuffer(1, pcm.length, musicRate)
    buffer.getChannelData(0).set(pcm)
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    this.gain = ctx.createGain()
    this.gain.gain.value = 0
    this.setMusic(this.music)
    source.connect(this.gain).connect(ctx.destination)
    source.start(0, elapsed % buffer.duration)
  }

  /** Fade only the backing track, leaving actions audible. */
  setMusic(on: boolean): void {
    this.music = on
    if (this.context && this.gain) this.gain.gain.setTargetAtTime(on ? .29 : 0, this.context.currentTime, .045)
  }

  /** Suspend playback without losing the current bar. */
  pause(): void { void this.context?.suspend().catch(() => {}) }

  /** Release the active loop and all one-shot effects on mute, exit or round end. */
  close(): void {
    this.bank.close()
    this.context = undefined
    this.gain = undefined
  }

  /** Keep rapid moves quiet and give the two diners slightly different voices. */
  play(side: Side, cue: InputResult | undefined, repeat = false): void {
    if (!cue) return
    this.bank.play(side, cue, {
      gap: cue === 'move' ? .065 : cue === 'empty' ? .18 : cue === 'match' ? .095 : 0,
      pitch: cue === 'gold' ? 1 : (side ? .925 : 1.015) + Math.random() * .055,
      gain: repeat ? .32 : cue === 'empty' ? .4 : cue === 'move' ? .7 : 1,
    })
  }
}
