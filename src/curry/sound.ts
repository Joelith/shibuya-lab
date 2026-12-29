import { songs, type Song } from './songs'
import { lookAhead, makeChart, songBeats, type Note, type Race, type Side } from './race'

const tau = Math.PI * 2
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)
const chords = [
  [41,57,60,64,67], [43,59,62,65,69], [40,55,59,62,67], [45,55,60,64,71],
  [38,53,57,60,64], [43,53,59,62,69], [36,55,59,64,69], [45,55,61,64,69],
]

// Bass walk, piano voicing and vibraphone answers. The tune stays the same
// when the controller lanes are shuffled on a rematch.
const swing = [
  [[38,42,45,47], [54,57,61,64], [78,81,76,73]],
  [[40,43,47,46], [55,59,62,66], [76,79,74,71]],
  [[45,44,43,42], [55,59,61,66], [73,76,83,81]],
  [[38,42,45,44], [54,57,59,64], [78,76,74,71]],
  [[43,47,50,49], [54,57,59,62], [71,74,78,81]],
  [[42,45,44,43], [52,57,61,64], [80,81,76,73]],
  [[40,43,47,46], [55,59,62,66], [74,78,79,83]],
  [[45,40,43,37], [55,58,61,64], [81,79,76,73]],
]
const flutes = [
  [74,81,79,77,74], [72,74,77,79,81],
  [70,77,79,81,84], [81,79,77,74,72],
  [74,77,81,86,84], [84,81,79,76,72],
  [79,82,81,77,74], [81,79,76,74,69],
]

/** Each bar is a separate sample-accurate slice. The lead and chart share the
 * same note events, even when the lanes shuffle or the player changes tempo. */
export function renderBar(bar: number, notes: Note[], seconds: number, rate: number, song: Song = 'fever') {
  const data = new Float32Array(Math.round(rate * seconds * 4))
  function voice(beat: number, length: number, level: number, wave: (t: number, u: number) => number) {
    const start = Math.round(beat * seconds * rate)
    const n = Math.min(Math.round(length * rate), data.length - start)
    for (let i = 0; i < n; i++) {
      const t = i / rate
      const fade = Math.min(1, t * 500, (n - 1 - i) / (.009 * rate))
      data[start+i] += level * wave(t, i / n) * fade
    }
  }
  function bell(at: number, midi: number, level: number, length: number) {
    const speed = tau * hz(midi)
    voice(at, length, level, (t,u) =>
      Math.sin(speed * t + 1.5 * Math.exp(-30*t) * Math.sin(2.01*speed*t)) * Math.exp(-4*u))
  }
  if (bar < 0) {
    for (let i = 0; i < 4; i++) bell(i, i === 0 ? 86 : 81, .14, .135)
    return data
  }
  const hits = notes.filter(n => n.beat >= bar*4 && n.beat < bar*4+4)
  if (song === 'swing') {
    const [walk, piano, melody] = swing[bar % swing.length]
    const skip = songs.swing.offbeat
    walk.forEach((midi,i) => {
      const speed = tau * hz(midi)
      voice(i, seconds*.95, .12, (t,u) =>
        (Math.sin(speed*t) + .48*Math.sin(speed*2*t) + .22*Math.sin(speed*3*t)) * Math.exp(-3*u))
      // Brush on two and four, with a quiet swung pickup into the next beat.
      if (i % 2) voice(i, seconds*.45, .052, (_,u) => (Math.random()*2-1) * (1-u)**2)
      for (const at of i % 2 ? [i,i+skip] : [i]) {
        let prev = 0
        voice(at, .14, .042, (_,u) => {
          const next = Math.random()-.5
          const high = next-prev
          prev = next
          return high * Math.exp(-4*u)
        })
      }
    })
    for (const at of (bar % 2 ? [0,1+skip,3] : [skip,2,2+skip])) {
      for (const midi of piano) bell(at,midi,.032,seconds*.75)
    }
    hits.forEach((note,i) => {
      const speed = tau * hz(melody[i])
      voice(note.beat-bar*4, seconds*1.35, .14, (t,u) => {
        const ring = Math.sin(speed*t) + .21*Math.sin(speed*3.98*t)*Math.exp(-23*t)
        return ring * (.86 + .14*Math.sin(tau*5*t)) * Math.exp(-3.8*u)
      })
    })
    return data
  }

  if (song === 'taiko') {
    function drum(at: number, pitch: number, level: number) {
      voice(at, seconds*1.4, level, (t,u) => {
        const phase = tau*(pitch*t + .75*(1-Math.exp(-38*t)))
        const shell = Math.sin(phase) + .46*Math.sin(1.57*phase) + .2*Math.sin(2.24*phase)
        return shell*Math.exp(-5*u) + .5*(Math.random()*2-1)*Math.exp(-130*t)
      })
    }
    drum(0,75,.19)
    drum(2,75,.17)
    for (const at of (bar % 2 ? [.5,1.5,2.5,3,3.5] : [1,1.5,2.75,3.5])) {
      drum(at,at % 1 ? 137 : 103,.11)
    }
    for (const at of [1,3]) {
      bell(at,92,.055,.055)
      bell(at,98,.043,.045)
    }
    const root = [38,36,34,33,38,36,31,33][bar % 8]
    for (const at of [0,1.5,2,3]) bell(at,root+(at % 1 ? 19 : 12),.092,seconds*.74)
    hits.forEach((note,i) => {
      const speed = tau * hz(flutes[bar % flutes.length][i])
      const gap = (hits[i+1]?.beat ?? (bar+1)*4) - note.beat
      voice(note.beat-bar*4, seconds*Math.min(1,gap)*.91, .101, (t,u) => {
        const phase = speed*(t - .0013*(1-Math.exp(-75*t))) + .18*Math.sin(tau*6*t)
        const pipe = Math.sin(phase) + .21*Math.sin(2*phase) + .08*(Math.random()*2-1)
        return pipe * Math.min(1, t*65) * (1-u**3)
      })
    })
    return data
  }

  const [root, ...chord] = chords[bar % chords.length]
  for (let i = 0; i < 4; i++) {
    // Four-on-the-floor kick with a snappy backbeat and open offbeat hats.
    voice(i, .22, .18, (t,u) => Math.sin(tau*(54*t + 3*(1-Math.exp(-39*t)))) * Math.exp(-5*u))
    if (i % 2) {
      voice(i, .135, .105, (_,u) => (Math.random()*2-1) * Math.exp(-4*u))
      bell(i, 55, .088, .11)
    }
    for (const h of [0,.5]) {
      let last = 0
      voice(i+h, h ? .095 : .047, h ? .04 : .023, (_,u) => {
        const next = Math.random()-.5
        const sample = next-last
        last = next
        return sample * Math.exp(-4*u)
      })
    }
  }
  for (const [at,offset] of [[0,0],[.75,12],[1.5,7],[2,0],[2.75,12],[3.5,7]]) {
    const speed = tau * hz(root + offset)
    voice(at, .6*seconds, .103, (t,u) =>
      (Math.sin(speed*t) + .36*Math.sin(speed*2*t)) * (1-u)**1.6)
  }
  for (const at of (bar % 2 ? [0,1.5,2.5,3.5] : [.5,1.5,2.75])) {
    for (const pitch of chord) bell(at,pitch,.041,seconds*.84)
  }
  for (const note of hits) {
    const at = note.beat - bar * 4
    const pitch = chord[note.lane + (bar % 4 === 3 ? 1 : 0)] + 12
    bell(at,pitch,.132,seconds*.92)
    bell(at,pitch+12,.025,seconds*.36)
  }
  return data
}

export function renderEffect(miss: boolean, rate: number) {
  const data = new Float32Array(Math.ceil(rate * (miss ? .38 : .13)))
  let phase = 0, noise = 0
  for (let i = 0; i < data.length; i++) {
    const t = i / rate, u = i / data.length
    phase += tau * (miss ? 108 + 343*Math.exp(-12*t) + 52*Math.sin(56*t) : 370 - u*240) / rate
    noise += .22 * (Math.random()*2 - 1 - noise)
    const timbre = miss ? Math.sin(phase) + .4*Math.sin(2*phase) : .46*Math.sin(phase) + 2.4*noise
    data[i] = .132 * timbre * (1-u)**2 * Math.min(1, t*500)
  }
  return data
}

/** Use the audio clock for input, scrolling and playback. Keep it ticking on
 * mute. On pause, discard queued bars and resume within the current bar. */
export class CurrySound {
  private ctx?: AudioContext
  private master?: GainNode
  private session?: GainNode
  private effects: AudioBuffer[] = []
  private origin = 0
  private nextBar = -1
  private now() { return this.ctx?.currentTime ?? performance.now()/1000 }

  private buffer(data: Float32Array) {
    const ctx = this.ctx!
    const buffer = ctx.createBuffer(1, data.length, ctx.sampleRate)
    buffer.getChannelData(0).set(data)
    return buffer
  }

  private open(muted: boolean) {
    this.stop()
    if (typeof AudioContext !== 'undefined') {
      try {
        const ctx = this.ctx ??= new AudioContext({ latencyHint: 'interactive' })
        if (!this.master) {
          this.master = ctx.createGain()
          this.master.connect(ctx.destination)
          this.effects = [false,true].map(miss => this.buffer(renderEffect(miss,ctx.sampleRate)))
        }
        this.mute(muted)
        this.session = ctx.createGain()
        this.session.connect(this.master)
        if (ctx.state !== 'running') void ctx.resume().catch(() => this.fallback())
      } catch { this.close() }
    }
  }

  preview(song: Song, bpm: number, onEnd: () => void) {
    this.open(false)
    const ctx = this.ctx
    if (!ctx || !this.session) {
      onEnd()
      return
    }
    const seconds = 60 / bpm
    const notes = makeChart(Math.random, song)
    const start = ctx.currentTime + .06
    for (let bar = 0; bar < 2; bar++) {
      const source = ctx.createBufferSource()
      source.buffer = this.buffer(renderBar(bar,notes,seconds,ctx.sampleRate,song))
      source.connect(this.session)
      const preview = this.session
      if (bar === 1) source.onended = () => {
        if (this.session === preview) onEnd()
      }
      source.start(start + bar * 4 * seconds)
    }
  }

  start(race: Race, muted: boolean) {
    this.open(muted)
    this.nextBar = Math.floor(race.beat / 4)
    this.origin = this.now() + .055 - race.time
    this.schedule(race)
  }

  private fallback() {
    const elapsed = this.now() - this.origin
    this.close()
    this.origin = this.now() - elapsed
  }

  private schedule(race: Race) {
    const ctx = this.ctx
    if (!ctx || !this.session) return
    while (this.nextBar * 4 < songBeats) {
      const beat = this.nextBar * 4
      if (beat > race.beat + lookAhead) break
      const { secondsPerBeat } = race.barAt(beat)
      const at = this.origin + race.timeAt(beat)
      const bar = this.nextBar++
      if (at + 4 * secondsPerBeat <= ctx.currentTime) continue
      const source = ctx.createBufferSource()
      source.buffer = this.buffer(renderBar(bar,race.notes,secondsPerBeat,ctx.sampleRate,race.settings.song))
      source.connect(this.session)
      source.start(Math.max(at,ctx.currentTime),Math.max(0,ctx.currentTime-at))
    }
  }

  tick(race: Race) {
    race.advanceTime(this.now() - this.origin)
    this.schedule(race)
  }

  effect(side: Side, miss: boolean) {
    const ctx = this.ctx
    if (!ctx || !this.session) return
    const source = ctx.createBufferSource()
    source.buffer = this.effects[miss ? 1 : 0]
    source.playbackRate.value = side ? .94 : 1.06
    const pan = ctx.createStereoPanner()
    pan.pan.value = side ? .36 : -.36
    source.connect(pan).connect(this.session)
    source.start()
  }

  mute(muted: boolean) {
    if (this.master) this.master.gain.value = muted ? 0 : .78
  }

  stop() {
    this.session?.disconnect()
    this.session = undefined
  }

  close() {
    this.stop()
    void this.ctx?.close().catch(() => {})
    this.ctx = this.master = undefined
    this.effects = []
  }
}
