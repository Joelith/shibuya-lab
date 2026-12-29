/** The whole troop shares a cooldown, even when both players fire together. */
export type Call = 'coo' | 'chatter' | 'hoot' | 'dave'

/** Schedule reactions against match time, so pausing cannot queue up a burst of calls. */
export class Troop {
  private next = 2.5
  private last?: Call

  /** Prefer a feeding reaction. During quiet stretches a monkey calls on its own. */
  call(time: number, fed: boolean, boss: boolean): Call | undefined {
    if (time < this.next || (!fed && time < this.next + 3)) return
    const choices: Call[] = boss ? ['dave'] : fed ? ['chatter', 'hoot'] : ['coo', 'hoot']
    const options = choices.filter((cue) => cue !== this.last)
    const pool = options.length ? options : choices
    this.last = pool[Math.floor(Math.random() * pool.length)]
    this.next = time + 5 + Math.random() * 3
    return this.last
  }
}

/** Manage the music and animal voices on the game's existing Web Audio context. */
export class Ambience {
  private readonly voices = new Set<AudioBufferSourceNode>()
  private readonly output: GainNode

  constructor(private readonly context: AudioContext) {
    this.output = context.createGain()
    this.output.connect(context.destination)
    this.output.gain.setValueAtTime(0, context.currentTime)
    this.output.gain.linearRampToValueAtTime(1, context.currentTime + 0.12)
  }

  /** Resume the backing track at the same point after a pause. */
  loop(buffer: AudioBuffer, elapsed: number): void {
    const source = this.source(buffer)
    source.loop = true
    const backing = this.context.createGain()
    backing.gain.value = 0.1
    source.connect(backing).connect(this.output)
    source.start(0, elapsed % buffer.duration)
  }

  /** Place the reaction on the feeding player's side with subtle variation. */
  play(buffer: AudioBuffer, side: number, delay: number): void {
    const source = this.source(buffer)
    const pan = this.context.createStereoPanner()
    pan.pan.value = side ? 0.28 : -0.28
    source.playbackRate.value = 0.95 + Math.random() * 0.1
    const voice = this.context.createGain()
    voice.gain.value = 0.13
    source.connect(pan).connect(voice).connect(this.output)
    source.start(this.context.currentTime + delay)
  }

  private source(buffer: AudioBuffer): AudioBufferSourceNode {
    const source = this.context.createBufferSource()
    source.buffer = buffer
    this.voices.add(source)
    source.onended = () => this.voices.delete(source)
    return source
  }

  /** Fade out active sounds and cancel any reaction still waiting for a hit. */
  stop(): void {
    const now = this.context.currentTime
    this.output.gain.cancelScheduledValues(now)
    this.output.gain.setValueAtTime(this.output.gain.value, now)
    this.output.gain.linearRampToValueAtTime(0, now + 0.05)
    for (const source of this.voices) source.stop(now + 0.05)
    this.voices.clear()
  }
}
