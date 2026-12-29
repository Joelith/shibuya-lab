import { songs, type Song } from './songs'

export const kilo = 1000
export const defaults = { song: 'fever' as Song, bpm: songs.fever.bpm, boost: 80, window: 145, penalty: 1, bite: 20 }
export type Settings = typeof defaults
export type Side = 0 | 1
export type Lane = 0 | 1 | 2
export type Note = { beat: number; lane: Lane }
export const sides = [0, 1] as const
export const lanes = [0, 1, 2] as const
export const keys = [['A', 'S', 'D'], ['←', '↓', '→']]
export const bindings: Record<string, [Side, Lane]> = {
  KeyA: [0,0], KeyS: [0,1], KeyD: [0,2],
  ArrowLeft: [1,0], ArrowDown: [1,1], ArrowRight: [1,2],
}

export const countIn = 4
export const songBeats = songs.fever.bars.length * 4

export function makeChart(random = Math.random, song: Song = 'fever'): Note[] {
  const { bars, offbeat } = songs[song]
  const notes: Note[] = []
  let mapping: Lane[] = [0,1,2]
  bars.forEach((bar, index) => {
    if (index && index % 4 === 0) {
      mapping = [...lanes]
      for (let i = 2; i > 0; i--) {
        const j = Math.floor(random() * (i + 1))
        ;[mapping[i], mapping[j]] = [mapping[j], mapping[i]]
      }
    }
    for (let i = 0; i < bar.length; i++) {
      if (bar[i] !== '-') notes.push({ beat: index * 4 + Math.floor(i / 2) + (i % 2) * offbeat, lane: mapping[Number(bar[i])] })
    }
  })
  return notes
}

export type Result = 'Perfect' | 'Good' | 'Miss'
function diner() {
  return {
    left: kilo, next: 0, combo: 0, best: 0, perfect: 0, hits: 0,
    lastBite: -1, lastLane: -1, lastTime: -10, result: null as Result | null,
    recoverBeat: 0,
  }
}
export type Player = ReturnType<typeof diner>

type Bar = { beat: number; start: number; bpm: number; secondsPerBeat: number }

// Commit the next bar just before the earliest possible tap on its first note.
export const lookAhead = .75

export class Race {
  readonly players = [diner(), diner()] as const
  private readonly bars: Bar[]
  beat = -countIn
  end = songBeats
  winner: Side | 'draw' | null = null

  constructor(readonly settings: Settings = defaults, readonly notes = makeChart(Math.random, settings.song)) {
    const { bpm } = settings
    const secondsPerBeat = 60 / bpm
    this.bars = [{ beat: 0, start: countIn * secondsPerBeat, bpm, secondsPerBeat }]
  }

  // Bar zero also covers the count-in. Extrapolate past the last committed
  // bar until the next downbeat is close enough to schedule.
  barAt(beat: number) {
    return this.bars[Math.max(0, Math.floor(beat / 4))] ?? this.bars[this.bars.length - 1]
  }

  timeAt(beat: number) {
    const bar = this.barAt(beat)
    return bar.start + (beat - bar.beat) * bar.secondsPerBeat
  }

  private beatAt(time: number) {
    let index = this.bars.length - 1
    while (index && this.bars[index].start > time) index--
    const bar = this.bars[index]
    return bar.beat + (time - bar.start) / bar.secondsPerBeat
  }

  get time() { return this.timeAt(this.beat) }
  get bpm() { return this.barAt(this.beat).bpm }
  get secondsPerBeat() { return this.barAt(this.beat).secondsPerBeat }

  private tempoAt(beat: number) {
    const eaten = 1 - Math.min(this.players[0].left, this.players[1].left) / kilo
    // Give the last quarter a full-speed run, even if neither diner finishes.
    const progress = Math.min(1, Math.max(eaten, beat / songBeats) / .75)
    return this.settings.bpm + Math.round(this.settings.boost * progress)
  }

  // Project the remaining song using the known tempo ramp. Extra bites
  // can bring the end closer, but the countdown never goes backwards.
  get remaining() {
    const next = this.bars.length * 4
    let seconds = this.timeAt(next) - this.timeAt(Math.max(0,this.beat))
    for (let beat = next; beat < songBeats; beat += 4) seconds += 240 / this.tempoAt(beat)
    return seconds
  }

  private commitBar() {
    const beat = this.bars.length * 4
    const bpm = this.tempoAt(beat)
    this.bars.push({ beat, start: this.timeAt(beat), bpm, secondsPerBeat: 60 / bpm })
  }

  // Commit each crossed bar before converting clock time back to beats.
  // Queued bars never change, even on a late hit or a dropped frame.
  advanceTime(elapsed: number) {
    if (this.winner !== null || elapsed < this.time) return
    while (this.bars.length * 4 < songBeats && elapsed >= this.timeAt(this.bars.length * 4 - lookAhead)) {
      this.commitBar()
    }
    this.advance(this.beatAt(elapsed))
  }

  private deadline(note: Note) {
    return this.beatAt(this.timeAt(note.beat) + this.settings.window / 1000)
  }

  private miss(p: Player, beat: number) {
    p.combo = 0
    p.result = 'Miss'
    p.lastTime = this.timeAt(beat)
    p.recoverBeat = beat + this.settings.penalty
    // Forgive the beats during the cramp. Never charge a second miss for them.
    while (this.notes[p.next]?.beat < p.recoverBeat) p.next++
  }

  /** Absolute song position, also used for catch-up after a slow frame. */
  advance(beat: number) {
    if (this.winner !== null || beat < this.beat) return
    this.beat = Math.min(beat, this.end)
    while (this.bars.length * 4 < songBeats && this.beat >= this.bars.length * 4 - lookAhead) {
      this.commitBar()
    }
    for (const p of this.players) {
      while (p.left && this.notes[p.next] && this.deadline(this.notes[p.next]) < this.beat) {
        this.miss(p, this.deadline(this.notes[p.next]))
      }
    }
    if (this.beat >= this.end) {
      const [a,b] = this.players
      const lead = b.left - a.left || a.perfect - b.perfect
      this.winner = lead === 0 ? 'draw' : lead > 0 ? 0 : 1
    }
  }

  press(side: Side, lane: Lane) {
    const p = this.players[side]
    if (this.winner !== null || !p.left || (p.result === 'Miss' && this.beat < p.recoverBeat)) return
    if (this.time < this.timeAt(0) - this.settings.window / 1000) return
    const note = this.notes[p.next]
    if (!note || this.deadline(note) > this.end) return
    const error = Math.abs(this.timeAt(note.beat) - this.time) * 1000
    p.lastLane = lane
    if (note.lane !== lane || error > this.settings.window + 1e-7) {
      this.miss(p, this.beat)
      return
    }
    p.result = error <= this.settings.window * .42 ? 'Perfect' : 'Good'
    p.next++
    p.left = Math.max(0, p.left - this.settings.bite)
    p.hits++
    if (p.result === 'Perfect') p.perfect++
    p.best = Math.max(p.best, ++p.combo)
    p.lastBite = p.lastTime = this.time
    // Let both players finish on the same note, even if one taps a little earlier.
    if (!p.left) this.end = this.deadline(note)
  }
}
