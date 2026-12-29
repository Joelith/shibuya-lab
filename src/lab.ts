import { STEP } from './physics'
import { Simulation, type Settings, type Stats } from './simulation'
import { View } from './view'

export class Lab {
  private view: View
  private sim = new Simulation()
  private frame = 0
  private previous = performance.now()
  private accumulator = 0
  private reported = this.previous
  private frames = 0
  private fps = 0
  paused = false
  rate = 1

  constructor(container: HTMLElement, private report: (stats: Stats) => void) {
    this.view = new View(container)
    this.frame = requestAnimationFrame(this.loop)
  }

  private publish() {
    this.report({ ...this.sim.stats, fps: this.fps })
  }

  private loop = (now: number) => {
    const elapsed = Math.min((now - this.previous) / 1000, .1)
    this.previous = now
    if (!this.paused) {
      // Cap catch-up work after tab suspension or a very slow frame.
      this.accumulator = Math.min(.25, this.accumulator + elapsed * this.rate)
      while (this.accumulator >= STEP) {
        this.sim.step()
        this.accumulator -= STEP
      }
    }
    this.view.render(this.sim)
    this.frames++
    if (now - this.reported > 400) {
      this.fps = Math.round(1000 * this.frames / (now - this.reported))
      this.frames = 0
      this.reported = now
      this.publish()
    }
    this.frame = requestAnimationFrame(this.loop)
  }

  configure(settings: Settings) { this.sim.configure(settings); this.publish() }
  resize(open: boolean) { this.view.resize(open) }
  home() { this.view.reset() }
  stomp() { this.sim.stomp(); this.publish() }
  jump() { this.sim.jump() }
  pause(value: boolean) { this.paused = value; this.publish() }
  step() { this.paused = true; this.sim.step(); this.publish() }
  reset(settings: Settings) {
    this.sim.dispose()
    this.sim = new Simulation(settings)
    this.accumulator = 0
    this.publish()
  }
  dispose() {
    cancelAnimationFrame(this.frame)
    this.sim.dispose()
    this.view.dispose()
  }
}
