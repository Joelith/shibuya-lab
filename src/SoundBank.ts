/** One audio context per game, opened only from a player gesture. */
export class SoundBank<Cue extends string> {
  constructor(private readonly render: (cue: Cue, rate: number) => Float32Array) {}

  private context?: AudioContext
  private readonly buffers = new Map<Cue, AudioBuffer>()
  private readonly recent = [new Map<Cue, number>(), new Map<Cue, number>()]
  private readonly outputs: StereoPannerNode[] = []

  /** Unlock playback and share this game's context with optional ambience. */
  enable(): AudioContext | undefined {
    if (typeof AudioContext === 'undefined') return
    try {
      const ctx = this.context ??= new AudioContext({ latencyHint: 'interactive' })
      if (!this.outputs.length) {
        for (const pan of [-.2, .2]) {
          const output = ctx.createStereoPanner()
          output.pan.value = pan
          output.connect(ctx.destination)
          this.outputs.push(output)
        }
      }
      if (ctx.state !== 'running') void ctx.resume().catch(() => {})
      return ctx
    } catch {
      // Audio may be unavailable in an embedded browser. Play stays independent.
      this.close()
    }
  }

  play(side: 0 | 1, cue: Cue, { gap = 0, pitch = 1, gain = 1, delay = 0 } = {}) {
    const ctx = this.context
    if (!ctx || ctx.state !== 'running') return
    if (gap) {
      const recent = this.recent[side]
      if (ctx.currentTime - (recent.get(cue) ?? -Infinity) < gap) return
      recent.set(cue, ctx.currentTime)
    }
    let buffer = this.buffers.get(cue)
    if (!buffer) {
      const data = this.render(cue, ctx.sampleRate)
      buffer = ctx.createBuffer(1, data.length, ctx.sampleRate)
      buffer.getChannelData(0).set(data)
      this.buffers.set(cue, buffer)
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = pitch
    const volume = ctx.createGain()
    volume.gain.value = gain
    source.connect(volume).connect(this.outputs[side])
    source.start(ctx.currentTime + delay)
  }

  close() {
    const ctx = this.context
    if (!ctx) return
    this.context = undefined
    this.outputs.length = 0
    this.buffers.clear()
    for (const recent of this.recent) recent.clear()
    void ctx.close().catch(() => {})
  }
}
