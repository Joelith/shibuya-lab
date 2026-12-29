import { SoundBank } from '../SoundBank'
import { STEP, TICKS_PER_SECOND } from '../physics'
import { View } from '../view'
import { Round, type Point } from './match'
import { effect } from './sound'

/** Match screens. A fresh countdown only starts on an explicit player action. */
export type Phase = 'intro' | 'ready' | 'play' | 'paused' | 'swap' | 'result'

/** Owns the fixed-step simulation and one shared camera across both rounds. */
export class Game {
  private readonly view: View
  private readonly audio = new SoundBank(effect)
  private frame = 0
  private previous = 0
  private accumulator = 0
  private countdown = 0
  private pointer?: { u: number, v: number }
  phase: Phase = 'intro'
  round = new Round(cue => { if (!this.muted) this.audio.play(0, cue) })
  scores: number[] = []
  muted = false

  constructor(private container: HTMLElement, private refresh: () => void) {
    this.view = new View(container, true)
    this.view.render(this.round.sim)
    this.frame = requestAnimationFrame(this.loop)
  }

  get count(): number { return Math.ceil(this.countdown / TICKS_PER_SECOND) }
  get aim(): Point | undefined {
    if (!this.pointer) return
    const { x, z } = this.view.ground(this.pointer.u, this.pointer.v)
    return { x: Math.max(-17, Math.min(17, x)), z: Math.max(-17, Math.min(17, z)) }
  }

  /** Project a point and a circular radius into the tilted arena overlay. */
  marker(point: Point, radius = 0, height = 0): { left: number, top: number, width: number, height: number } {
    const origin = this.view.project(point.x, point.z, height)
    return {
      ...origin,
      width: 2 * (this.view.project(point.x + radius, point.z, height).left - origin.left),
      height: 2 * (this.view.project(point.x, point.z + radius, height).top - origin.top),
    }
  }

  /** Store normalized pointer coordinates so scaling the canvas preserves aim. */
  target(event?: { clientX: number, clientY: number }): void {
    const rect = this.container.getBoundingClientRect()
    this.pointer = event ? { u: (event.clientX - rect.left) / rect.width, v: (event.clientY - rect.top) / rect.height } : undefined
  }

  /** Begin either leg or a fresh match, retaining only the first leg's score at swap. */
  start(): void {
    if (this.phase === 'paused') {
      this.phase = this.countdown ? 'ready' : 'play'
    } else {
      if (this.phase === 'result') this.scores = []
      if (this.phase !== 'intro') {
        this.round.dispose()
        this.round = new Round(cue => { if (!this.muted) this.audio.play(0, cue) })
      }
      this.phase = 'ready'
      this.countdown = 3 * TICKS_PER_SECOND
    }
    this.previous = performance.now()
    this.accumulator = 0
    this.audio.enable()
    if (!this.muted) this.audio.play(0, 'tick')
    this.refresh()
  }

  /** Discard held inputs when focus is lost. */
  pause(): void {
    if (this.phase !== 'play' && this.phase !== 'ready') return
    this.round.keys.clear()
    this.phase = 'paused'
    this.refresh()
  }

  /** Accept both top-row and numeric keypad powers, including while Shift is held. */
  key = (event: KeyboardEvent): void => {
    if (event.type === 'keyup') {
      this.round.keys.delete(event.code)
      return
    }
    if (event.metaKey || event.ctrlKey || event.altKey) return
    if (event.code === 'Escape' && !event.repeat) {
      if (this.phase === 'paused') this.start()
      else this.pause()
      return
    }
    if (this.phase !== 'play' && this.phase !== 'ready') return
    if (event.code === 'Space') event.preventDefault()
    if (event.repeat) return
    this.round.keys.add(event.code)
    if (this.phase !== 'play') return
    if (event.code === 'Space') this.round.jump()
    const digit = /^(?:Digit|Numpad)([1-5])$/.exec(event.code)
    if (digit) this.round.cast(Number(digit[1]))
  }

  private advance(): void {
    if (this.phase === 'ready') {
      if (--this.countdown === 0) this.phase = 'play'
      if (this.countdown % TICKS_PER_SECOND === 0 && !this.muted) {
        this.audio.play(0, 'tick', { pitch: this.countdown ? 1 : 1.6 })
      }
    } else if (this.phase === 'play') {
      this.round.step()
      if (!this.round.remaining) {
        this.scores.push(this.round.score)
        this.phase = this.scores.length === 1 ? 'swap' : 'result'
      }
    }
  }

  private loop = (now: number): void => {
    this.frame = requestAnimationFrame(this.loop)
    if (this.phase !== 'ready' && this.phase !== 'play') return
    this.accumulator += Math.min(.25, Math.max(0, (now - this.previous) / 1000))
    this.previous = now
    while (this.accumulator >= STEP) {
      this.advance()
      this.accumulator -= STEP
    }
    this.view.render(this.round.sim)
    this.refresh()
  }

  /** Release browser and physics resources on return to the game selector. */
  dispose(): void {
    cancelAnimationFrame(this.frame)
    this.audio.close()
    this.round.dispose()
    this.view.dispose()
  }
}
