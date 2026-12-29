import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { Curry } from '../src/curry/Curry'
import { bindings, countIn, defaults, keys, kilo, makeChart, Race, sides, songBeats } from '../src/curry/race'
import { songIds, songs } from '../src/curry/songs'
import { renderBar, renderEffect } from '../src/curry/sound'

test('two sets of three keys and touch pads replace the old meters and actions', () => {
  const html = renderToStaticMarkup(<Curry leave={() => {}}/>)
  expect(html.match(/class="kgBowl"/g)).toHaveLength(2)
  expect(html.match(/class="kgPad/g)).toHaveLength(6)
  expect(html.match(/type="range"/g)).toHaveLength(5)
  expect(html).toContain('Tempo increase')
  expect(html).not.toContain('Fullness')
  expect(html).toContain('Mute')
  expect(html).toContain('Choose song, Curry Fever')
  for (const id of songIds) expect(html).toContain('Preview ' + songs[id].title)
  for (const side of sides) for (const key of keys[side]) {
    expect(html).toContain('Player ' + (side+1) + ' ' + key)
  }
  expect(Object.keys(bindings)).toEqual(['KeyA','KeyS','KeyD','ArrowLeft','ArrowDown','ArrowRight'])
})

test('shared chart starts simply, then varies without moving the beat or losing playable notes', () => {
  const a = makeChart(() => .2), b = makeChart(() => .8)
  expect(a.slice(0,3)).toEqual([{beat:0,lane:0},{beat:1,lane:1},{beat:2,lane:2}])
  expect(a).not.toEqual(b)
  expect(a.map(n => n.beat)).toEqual(b.map(n => n.beat))
  expect(a.length * 15).toBeGreaterThanOrEqual(kilo)
  expect(a.every((n,i) => n.beat < songBeats && (!i || n.beat - a[i-1].beat >= .5))).toBeTrue()
})

test('no bites in the count-in, one bite per matching note and independent combos', () => {
  const race = new Race()
  const [a,b] = race.players
  race.press(0,0)
  expect(a.result).toBeNull()
  race.advance(0)
  race.press(0,0)
  expect(a.result).toBe('Perfect')
  race.advance(.22)
  race.press(1,0)
  expect(b.result).toBe('Good')
  race.advance(1)
  race.press(0,1)
  race.press(1,0)
  expect(b.result).toBe('Miss')
  expect(b.combo).toBe(0)
  expect(b.best).toBe(1)
  expect(a.combo).toBe(2)
  expect(a.left).toBe(960)
  expect(b.left).toBe(980)
})

test('late notes cause one cramp and skip notes during recovery without freezing the opponent', () => {
  const race = new Race()
  const [a,b] = race.players
  race.advance(0)
  race.press(1,0)
  race.advance(.31)
  expect(a.result).toBe('Miss')
  const until = a.recoverBeat
  race.advance(1)
  race.press(0,1)
  race.press(1,1)
  expect(a.left).toBe(kilo)
  expect(a.recoverBeat).toBe(until)
  expect(b.left).toBe(960)
  race.advance(2)
  race.press(0,2)
  expect(a.left).toBe(980)
  expect(a.combo).toBe(1)
})

test('mashing after a hit cannot eat the next note early', () => {
  const race = new Race()
  race.advance(0)
  race.press(0,0)
  for (let i=0;i<30;i++) race.press(0,1)
  expect(race.players[0].left).toBe(980)
  expect(race.players[0].result).toBe('Miss')
})

test('timing windows stay in milliseconds at different tempos', () => {
  for (const bpm of [80,120,160]) {
    const race = new Race({...defaults,bpm,window:100,penalty:2})
    race.advance(-.09 / race.secondsPerBeat)
    race.press(0,0)
    race.advance(.11 / race.secondsPerBeat)
    expect(race.players[0].result).toBe('Good')
    expect(race.players[1].result).toBe('Miss')
    expect(race.players[1].recoverBeat).toBeCloseTo(2 + .1 / race.secondsPerBeat)
  }
})

test('each track has a distinct tempo and rhythm with karaoke for every phrase', () => {
  expect(new Set(songIds.map(id => songs[id].bpm)).size).toBe(3)
  const rhythms = new Set<string>()
  for (const id of songIds) {
    const { bars, lyrics } = songs[id]
    expect(bars).toHaveLength(songBeats / 4)
    for (const bar of bars) expect(bar).toMatch(/^[012-]{8}$/)
    expect(lyrics).toHaveLength(songBeats / 16)
    for (const [,words] of lyrics) expect(words.split(' ')).toHaveLength(8)
    const beats = makeChart(Math.random,id).map(n => n.beat)
    rhythms.add(beats.join(','))
    expect(beats.every((beat,i) => !i || beat - beats[i-1] >= .3999)).toBeTrue()
  }
  expect(rhythms.size).toBe(3)
})

for (const song of songIds) test(songs[song].title + ' can be finished at every spoon size', () => {
  for (const bite of [15,20,25,30,35,40]) {
    const race = new Race({...defaults,song,bpm:songs[song].bpm,bite})
    for (const note of race.notes) {
      race.advance(note.beat)
      race.press(1,note.lane)
    }
    race.advance(songBeats)
    expect(race.winner).toBe(1)
    expect(race.players[1].left).toBe(0)
    expect(race.players[1].perfect).toBe(Math.ceil(kilo/bite))
    const time = race.time
    race.press(0,1)
    race.advance(200)
    expect(race.time).toBe(time)
    expect(race.players[0].left).toBe(kilo)
  }
})

test('players finishing on one note get its whole window and ties use Perfect hits', () => {
  for (const early of [0,.2]) {
    const race = new Race()
    for (const note of race.notes.slice(0,50)) {
      race.advance(note.beat - early)
      race.press(1,note.lane)
      race.advance(note.beat)
      race.press(0,note.lane)
    }
    expect(race.winner).toBeNull()
    race.advance(race.end)
    expect(race.winner).toBe(early ? 0 : 'draw')
  }
})

test('song end uses remaining grams and supports a draw after missed frames', () => {
  const idle = new Race()
  idle.advance(songBeats+1)
  expect(idle.winner).toBe('draw')
  expect(idle.time).toBeLessThan((songBeats+countIn)*.5)
  const race = new Race()
  race.advance(0)
  race.press(0,0)
  race.advance(songBeats)
  expect(race.winner).toBe(0)
})

test('music and cues render at the device rate with finite peaks and clean edges', () => {
  const notes = makeChart()
  for (const rate of [44100,48000]) {
    for (const bpm of [80,120,160,200,250]) {
      for (const bar of [-1,0,8,19]) {
        const data = renderBar(bar,notes,60/bpm,rate)
        expect(data.length).toBe(Math.round(rate * 240 / bpm))
        const peak = data.reduce((max,x)=>Math.max(max,Math.abs(x)),0)
        expect(peak).toBeGreaterThan(.05)
        expect(peak).toBeLessThan(.85)
        expect(Math.abs(data[0])).toBe(0)
        expect(Math.abs(data.at(-1)!)).toBe(0)
      }
    }
    expect(renderEffect(true,rate).length).toBeGreaterThan(renderEffect(false,rate).length)
  }
})

for (const song of songIds) test(songs[song].title + ' renders every bar through its tempo ramp', () => {
  const bpm = songs[song].bpm
  const race = new Race({...defaults,song,bpm})
  for (let bar = 0; bar < songBeats/4; bar++) {
    race.advance(bar*4)
    const rate = bar % 2 ? 44100 : 48000
    const data = renderBar(bar,race.notes,race.secondsPerBeat,rate,song)
    expect(data.length).toBe(Math.round(rate * 240 / race.bpm))
    const peak = data.reduce((max,x) => Math.max(max,Math.abs(x)),0)
    expect(peak).toBeGreaterThan(.05)
    expect(peak).toBeLessThan(.85)
  }
  expect(race.bpm).toBe(bpm + defaults.boost)
  expect(new Race(race.settings).bpm).toBe(bpm)
})

test('both lanes follow the leader, building toward the finish on bar boundaries', () => {
  for (const side of sides) {
    const race = new Race({...defaults, bite:40})
    const idle = new Race(race.settings)
    expect(race.bpm).toBe(120)
    let bpm = race.bpm
    for (const note of race.notes.slice(0,25)) {
      race.advance(note.beat)
      expect(race.bpm).toBeGreaterThanOrEqual(bpm)
      bpm = race.bpm
      race.press(side,note.lane)
      expect(race.bpm).toBe(bpm)
      idle.advance(note.beat)
      if (note.beat >= 4) expect(race.bpm).toBeGreaterThan(idle.bpm)
    }
    expect(race.bpm).toBe(200)
    expect(race.secondsPerBeat).toBeCloseTo(60/200)
    expect(new Race(race.settings).bpm).toBe(120)
  }
})

test('zero increase restores steady tempo, including the count-in and timer', () => {
  const race = new Race({...defaults, boost:0})
  expect(race.remaining).toBe(40)
  race.advanceTime(4)
  expect(race.beat).toBe(4)
  race.advanceTime(42)
  expect(race.beat).toBe(songBeats)
  expect(race.bpm).toBe(120)
  expect(race.time).toBe(42)
  expect(race.remaining).toBe(0)
})

test('audio time, notes and countdown stay aligned through a whole accelerating song', () => {
  const race = new Race()
  const length = race.remaining
  const count = countIn * race.secondsPerBeat
  for (let elapsed = 0; elapsed < length + count; elapsed += .037) {
    race.advanceTime(elapsed)
    expect(race.time).toBeCloseTo(elapsed,7)
    expect(race.remaining).toBeCloseTo(length - Math.max(0,elapsed-count),7)
  }
  const jump = new Race()
  jump.advanceTime(race.time)
  expect(jump.beat).toBeCloseTo(race.beat)
  expect(jump.bpm).toBe(200)
  expect(jump.remaining).toBeCloseTo(race.remaining)
})

test('a queued downbeat stays fixed and taps either side use elapsed milliseconds', () => {
  const race = new Race({...defaults, window:100, bite:40})
  for (const note of race.notes.slice(0,3)) {
    race.advance(note.beat)
    for (const side of sides) race.press(side,note.lane)
  }
  race.advanceTime(3.7)
  const at = race.timeAt(4)
  expect(at).toBe(4)
  expect(race.bpm).toBe(120)
  race.advanceTime(at-.099)
  race.press(1,2)
  expect(race.players[1].result).toBe('Good')
  race.advanceTime(at+.099)
  race.press(0,2)
  expect(race.players[0].result).toBe('Good')
  expect(race.bpm).toBe(133)
  expect(race.timeAt(4)).toBe(at)
  expect(race.timeAt(5)).toBeCloseTo(at+60/133)
})

test('the default sprint lasts at least ten bites and includes fast alternating pairs', () => {
  const race = new Race()
  const sprint = []
  expect(race.bpm).toBe(120)
  for (const note of race.notes) {
    race.advance(note.beat)
    if (race.bpm === 200) sprint.push(note)
    race.press(0,note.lane)
    if (!race.players[0].left) break
  }
  expect(race.players[0].hits).toBe(50)
  expect(sprint.length).toBeGreaterThanOrEqual(10)
  const pairs = sprint.filter((note,i) => i > 0 && note.beat - sprint[i-1].beat === .5)
  expect(pairs.length).toBeGreaterThanOrEqual(3)
  for (const note of pairs) {
    expect(race.timeAt(note.beat) - race.timeAt(note.beat - .5)).toBeCloseTo(.15)
    expect(note.lane).not.toBe(sprint[sprint.indexOf(note)-1].lane)
  }
})
