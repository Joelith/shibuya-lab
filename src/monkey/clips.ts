import type { Call } from './ambience'

// Render once at a fixed rate. Web Audio resamples the buffers for the output device.
const rate = 24000
const tau = Math.PI * 2
type Voice = 'pluck' | 'wood' | 'bass' | 'drum' | 'shaker'

function note(voice: Voice, midi: number): Float32Array {
  const length = { pluck: 1.12, wood: 0.62, bass: 0.52, drum: 0.2, shaker: 0.085 }[voice]
  const sample = new Float32Array(Math.round(rate * length))
  const hz = 440 * 2 ** ((midi - 69) / 12)
  let noise = 0
  for (let i = 0; i < sample.length; i++) {
    const t = i / rate
    const phase = tau * hz * t
    const edge = Math.min(1, t / 0.003, (sample.length - 1 - i) / (rate * 0.018))
    let value: number
    if (voice === 'pluck') {
      // A sharp pick softens into two slightly detuned strings.
      const p = phase + 0.44 * (1 - Math.exp(-45 * t))
      value =
        Math.exp(-4.8 * t) * (0.69 * Math.sin(p) + 0.31 * Math.sin(p * 1.0025)) +
        Math.exp(-11 * t) * (0.46 * Math.sin(p * 2.002) + 0.27 * Math.sin(p * 3.01)) +
        Math.exp(-39 * t) * 0.27 * Math.sin(p * 5.02)
    } else if (voice === 'wood') {
      value = Math.exp(-8 * t) * Math.sin(phase) + 0.31 * Math.exp(-32 * t) * Math.sin(phase * 4.04)
    } else if (voice === 'bass') {
      value = Math.exp(-6 * t) * (Math.sin(phase) + 0.32 * Math.sin(2 * phase) + 0.12 * Math.sin(3 * phase))
    } else if (voice === 'drum') {
      value = Math.sin(tau * 88 * t + 12 * (1 - Math.exp(-58 * t))) * Math.exp(-23 * t)
    } else {
      const next = Math.random() * 2 - 1
      value = (next - noise) * Math.exp(-44 * t)
      noise = next
    }
    sample[i] = edge * value
  }
  return sample
}

// Original sixteen-bar tune. Each row uses eighth notes, with zero marking a rest.
const tune = [
  [69, 0, 74, 76, 0, 78, 76, 0],
  [71, 0, 0, 69, 66, 0, 0, 0],
  [67, 0, 71, 0, 74, 0, 0, 71],
  [0, 69, 0, 64, 0, 0, 66, 67],
  [69, 0, 74, 76, 0, 81, 0, 78],
  [0, 76, 74, 0, 71, 0, 0, 0],
  [67, 0, 0, 71, 69, 0, 66, 0],
  [64, 0, 0, 0, 0, 0, 69, 71],
  [74, 0, 0, 78, 0, 76, 0, 74],
  [0, 71, 0, 0, 69, 0, 66, 0],
  [67, 0, 71, 0, 0, 74, 76, 0],
  [0, 0, 74, 71, 0, 0, 0, 0],
  [78, 0, 76, 0, 74, 71, 0, 69],
  [0, 0, 71, 74, 0, 0, 76, 0],
  [0, 69, 0, 71, 0, 76, 74, 0],
  [69, 0, 0, 0, 0, 64, 66, 0],
]

function music(): Float32Array {
  const beat = 60 / 108
  const track = new Float32Array(Math.round(rate * tune.length * 4 * beat))
  const cache = new Map<string, Float32Array>()
  function add(at: number, voice: Voice, midi: number, level: number): void {
    const key = voice + midi
    const data = cache.get(key) ?? note(voice, midi)
    cache.set(key, data)
    const start = Math.round(rate * beat * at)
    // Wrap ringing notes into the first bar so the loop has no artificial gap.
    for (let i = 0; i < data.length; i++) track[(start + i) % track.length] += data[i] * level
  }
  const chords = [
    [38, 57, 66],
    [35, 54, 62],
    [31, 55, 59],
    [33, 57, 64],
  ]
  tune.forEach((row, bar) => {
    const [root, low, high] = chords[bar % 4]
    const at = bar * 4
    const bridge = bar >= 8 && bar < 12
    add(at, 'bass', root, 0.25)
    add(at + 2, 'bass', root + 7, 0.17)
    add(at + 0.55, 'wood', low, 0.11)
    add(at + 1.55, 'wood', high, 0.1)
    add(at + 3.05, 'wood', low + 12, 0.09)
    if (!bridge) {
      add(at, 'drum', 0, 0.14)
      add(at + 2.55, 'drum', 0, 0.09)
      add(at + 1, 'wood', 79, 0.046)
      add(at + 3, 'wood', 81, 0.05)
    }
    for (let i = 0; i < 4; i++) add(at + i + 0.55, 'shaker', 0, i % 2 ? 0.04 : 0.029)
    row.forEach((pitch, index) => {
      if (!pitch) return
      const time = at + index * 0.5 + (index % 2 ? 0.05 : 0)
      const voice = bridge ? 'wood' : 'pluck'
      add(time, voice, pitch, (index % 2 ? 0.15 : 0.19) * (pitch >= 76 ? 0.85 : 1))
      add(time + 0.75, voice, pitch, 0.022)
    })
  })
  return track
}

// Each syllable has a pitch contour and moves from a rounded vowel to a brighter one.
type Syllable = [start: number, length: number, from: number, peak: number, to: number, openness: number]
const calls: Record<Call, Syllable[]> = {
  coo: [
    [0, 0.47, 410, 760, 490, 0.2],
    [0.53, 0.16, 460, 530, 350, 0.12],
  ],
  hoot: [
    [0, 0.18, 325, 570, 390, 0.14],
    [0.22, 0.23, 390, 690, 415, 0.26],
    [0.54, 0.15, 330, 435, 278, 0.18],
  ],
  chatter: [
    [0, 0.12, 415, 620, 280, 0.8],
    [0.135, 0.1, 460, 730, 370, 0.96],
    [0.26, 0.11, 420, 650, 325, 0.9],
    [0.42, 0.18, 350, 565, 240, 0.64],
  ],
  dave: [
    [0, 0.22, 152, 283, 164, 0.25],
    [0.255, 0.2, 176, 345, 202, 0.3],
    [0.52, 0.38, 176, 308, 110, 0.9],
  ],
}

function monkey(call: Call): Float32Array {
  const syllables = calls[call]
  const length = Math.max(...syllables.map(([start, duration]) => start + duration))
  const data = new Float32Array(Math.ceil(rate * length))
  for (const [start, duration, from, peak, to, openness] of syllables) {
    let phase = 0,
      air = 0,
      drift = 0
    const count = Math.round(duration * rate)
    const offset = Math.round(start * rate)
    for (let i = 0; i < count; i++) {
      const t = i / rate,
        u = i / count
      const arc = Math.sin(Math.PI * u)
      // Irregular airflow and a fast rise give the calls a breathy onset.
      const contour = u ** 0.73
      const pitch = from + (to - from) * contour + (peak - (from + to) / 2) * Math.sin(Math.PI * contour)
      air += 0.44 * (Math.random() * 2 - 1 - air)
      drift += 0.018 * (air - drift)
      phase += ((tau * pitch) / rate) * (1 + 0.022 * Math.sin(tau * 26 * t) + drift * 0.47 + air * 0.095)
      const vowel = openness * arc
      const roughness = call === 'dave' ? 0.32 : 0.09
      const pulse = (phase / tau) % 1
      // A pair of short resonances after each glottal pulse distinguish "oo" from "ah".
      const period = pulse / pitch
      const scale = call === 'dave' ? 0.8 : 1.12
      const low = Math.sin(tau * scale * (480 + 550 * vowel) * period)
      const high = Math.sin(tau * scale * (1050 + 580 * vowel) * period)
      const resonance = (low + high * (0.32 + vowel * 0.45)) * Math.exp(-period * 930) * (1 - pulse)
      const voice = resonance + 0.56 * Math.sin(phase) + 0.14 * Math.sin(2 * phase)
      const breath = air * (0.38 + vowel * 0.47 + 1.8 * Math.exp(-18 * u))
      const envelope = Math.min(1, u * 11, (1 - u) * 5) * (0.48 + arc * 0.52)
      const rasp = roughness * Math.sin(phase * 0.5) + 0.18 * Math.sin(tau * 32 * t)
      data[offset + i] = Math.tanh(0.4 * envelope * ((1 + rasp) * voice + breath))
    }
  }
  return data
}

/** Build original instrument and monkey samples locally for reuse across rounds. */
export function createClips(context: BaseAudioContext): Record<Call | 'music', AudioBuffer> {
  function buffer(samples: Float32Array): AudioBuffer {
    const clip = context.createBuffer(1, samples.length, rate)
    clip.getChannelData(0).set(samples)
    return clip
  }
  return {
    music: buffer(music()),
    coo: buffer(monkey('coo')),
    hoot: buffer(monkey('hoot')),
    chatter: buffer(monkey('chatter')),
    dave: buffer(monkey('dave')),
  }
}
