import { expect, test } from 'bun:test'
import { Ambience, Troop } from '../src/monkey/ambience'

test('rapid hits share one reaction interval and calls vary', () => {
  const troop = new Troop()
  expect(troop.call(0, true, false)).toBeUndefined()
  const first = troop.call(3, true, false)
  expect(['chatter', 'hoot']).toContain(first)
  for (let n = 0; n < 500; n++) expect(troop.call(3 + n / 100, true, false)).toBeUndefined()
  expect(troop.call(11, true, false)).not.toBe(first)
})

test('quiet rounds have intermittent calls and Dave has a distinct voice', () => {
  const troop = new Troop()
  expect(troop.call(3, false, false)).toBeUndefined()
  expect(['coo', 'hoot']).toContain(troop.call(6, false, false))
  expect(troop.call(7, true, true)).toBeUndefined()
  expect(troop.call(15, true, true)).toBe('dave')
})

test('loop resumes at the round clock and pausing stops both layers', () => {
  const starts: number[][] = []
  const stops: number[] = []
  const connect = (output: unknown) => output
  const context = {
    currentTime: 11,
    createGain: () => ({
      connect,
      gain: { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} },
    }),
    createStereoPanner: () => ({ connect, pan: { value: 0 } }),
    createBufferSource: () => ({
      connect,
      playbackRate: { value: 1 },
      start: (...args: number[]) => starts.push(args),
      stop: (at: number) => stops.push(at),
    }),
  }
  const ambience = new Ambience(context as unknown as AudioContext)
  const buffer = { duration: 30 } as AudioBuffer
  ambience.loop(buffer, 39)
  ambience.play(buffer, 0, 0.25)
  expect(starts).toEqual([[0, 9], [11.25]])
  ambience.stop()
  expect(stops).toEqual([11.05, 11.05])
})

test('local synthesis creates a continuous loop and four short, audible calls', async () => {
  const { createClips } = await import('../src/monkey/clips')
  const context = {
    createBuffer(channels: number, frames: number, rate: number) {
      expect(channels).toBe(1)
      const pcm = new Float32Array(frames)
      return { duration: frames / rate, getChannelData: () => pcm }
    },
  }
  const clips = createClips(context as unknown as BaseAudioContext)
  expect(Object.keys(clips).sort()).toEqual(['chatter', 'coo', 'dave', 'hoot', 'music'])
  for (const [name, buffer] of Object.entries(clips)) {
    const pcm = buffer.getChannelData(0)
    let peak = 0
    let energy = 0
    for (const sample of pcm) {
      peak = Math.max(peak, Math.abs(sample))
      energy += sample * sample
    }
    expect(peak).toBeLessThan(1)
    expect(Math.sqrt(energy / pcm.length)).toBeGreaterThan(0.01)
    expect(Math.abs(pcm[0] - pcm[pcm.length - 1])).toBeLessThan(0.005)
    if (name === 'music') expect(buffer.duration).toBeCloseTo((16 * 4 * 60) / 108, 3)
    else expect(buffer.duration).toBeLessThan(1)
  }
})

test('lobby offers music separately from the master sound switch', async () => {
  const { createElement } = await import('react')
  const { renderToStaticMarkup } = await import('react-dom/server')
  const { Monkey } = await import('../src/monkey/Monkey')
  const lobby = renderToStaticMarkup(createElement(Monkey, { leave: () => {} }))
  expect(lobby).toContain('aria-label="Background music" aria-pressed="true"')
  expect(lobby).toContain('aria-label="Mute sound"')
})
