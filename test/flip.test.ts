import { expect, test } from 'bun:test'
import { Attempt, arrows, checks, decoyTarget, defaults, grade } from '../src/flip/attempt'
import { pose, Tumble } from '../src/flip/motion'

const classic = { ...defaults, randomTargets: false, fakeOuts: false }

test('the centre and both edges line up with the coloured meter', () => {
  expect([0, .249, .25, .39, .4, .5, .6, .61, .75, .751, 1].map(position => grade(position))).toEqual([
    'Miss', 'Miss', 'Good', 'Good', 'Perfect', 'Perfect', 'Perfect', 'Good', 'Good', 'Miss', 'Miss',
  ])
})

test('each input slows the flip in a different pose and the meter bounces back down', () => {
  const game = new Attempt(classic, () => .5)
  game.advance(60)
  expect(game.phase).toBe('ready')
  game.press(game.requiredKey)
  for (const check of checks) {
    expect(game.phase).toBe('timing')
    expect(game.check.name).toBe(check.name)
    expect(game.progress).toBeCloseTo(check.start)
    game.advance(check.sweep)
    expect(game.pointer).toBeCloseTo(1)
    game.advance(check.sweep / 2)
    expect(game.pointer).toBeCloseTo(.5)
    const before = game.progress
    expect(before).toBeLessThan(check.end)
    game.press(game.requiredKey)
    game.press(game.requiredKey)
    expect(game.phase).toBe('moving')
    game.advance(check.travel / 2)
    expect(game.progress).toBeGreaterThan(before)
    game.advance(check.travel / 2)
  }
  expect(game.phase).toBe('result')
  expect(game.progress).toBeCloseTo(1)
  expect(game.hits).toEqual(['Perfect', 'Perfect', 'Perfect'])
  expect(game.rank).toBe('S')
})

test('all eight safe combinations land, with rank determined by the number of green hits', () => {
  for (let mask = 0; mask < 8; mask++) {
    const game = new Attempt(classic, () => .5)
    game.press(game.requiredKey)
    let perfect = 0
    checks.forEach((check, i) => {
      const middle = Boolean(mask & 1 << i)
      if (middle) perfect++
      game.advance(check.sweep * (middle ? .5 : .3))
      game.press(game.requiredKey)
      game.advance(check.travel)
    })
    expect(game.phase).toBe('result')
    expect(game.rank).toBe('CBAS'[perfect])
  }
})

test('red or timeout at any stage releases the current pose, no further hits or rank', () => {
  for (const failed of [0, 1, 2]) {
    for (const when of [.1, .91, 2]) {
      const game = new Attempt(classic, () => .5)
      game.press(game.requiredKey)
      for (let i = 0; i < failed; i++) {
        game.advance(checks[i].sweep / 2)
        game.press(game.requiredKey)
        game.advance(checks[i].travel)
      }
      game.advance(game.check.sweep * when)
      const progress = game.progress
      game.press(game.requiredKey)
      expect(game.phase).toBe('tumbling')
      expect(game.hits[failed]).toBe(when === 2 ? 'Too late' : 'Miss')
      game.press(game.requiredKey)
      game.advance(2)
      expect(game.progress).toBe(progress)
      expect(game.hits).toHaveLength(failed + 1)
      expect(game.rank).toBeNull()
      expect(game.phase).toBe('result')
    }
  }
})

test('timing carries across animation boundaries at different frame rates', () => {
  for (const fps of [20, 60, 144]) {
    const game = new Attempt(classic, () => .5)
    game.press(game.requiredKey)
    game.advance(.6)
    game.press(game.requiredKey)
    for (let i = 0; i < fps; i++) game.advance(1 / fps)
    expect(game.index).toBe(1)
    expect(game.pointer).toBeCloseTo(.52 / checks[1].sweep)
    game.press(game.requiredKey)
    expect(game.hits[1]).toBe('Perfect')
  }
})

test('the flip rises, goes upside down and lands with shoes on the ground', () => {
  const start = pose(0), top = pose(.53), end = pose(1)
  expect(top.head.y).toBeGreaterThan(top.hip.y)
  expect(top.hip.y).toBeLessThan(start.hip.y - 140)
  expect(end.head.y).toBeLessThan(end.hip.y)
  expect(Math.max(end.foot.y, end.rearFoot.y)).toBeCloseTo(-12)
  expect(end.hip.x).toBeLessThan(start.hip.x)
})

test('missed flips stay jointed and land on the floor regardless of rendering frequency', () => {
  checks.forEach((check, index) => {
    for (const progress of [check.start, check.end]) {
      const fall = new Tumble(progress, index)
      expect(fall.body).toEqual(pose(progress))
      for (let i = 1; i <= 54; i++) fall.advanceTo(i / 30)
      const single = new Tumble(progress, index)
      single.advanceTo(1.8)
      expect(fall.body).toEqual(single.body)
      expect(fall.impact).toBeDefined()
      const { hip, shoulder, head } = fall.body
      expect(Math.hypot(hip.x - shoulder.x, hip.y - shoulder.y)).toBeCloseTo(59, 0)
      expect(head.y).toBeGreaterThan(-85)
      for (const point of Object.values(fall.body)) {
        expect(Number.isFinite(point.x)).toBeTrue()
        expect(point.y).toBeLessThan(0)
      }
    }
  })
})

test('only the requested arrow passes the tuck, including when Space is perfectly timed', () => {
  for (const [i, expected] of arrows.entries()) {
    for (const key of [...arrows, 'Space'] as const) {
      const game = new Attempt(classic, () => (i + .5) / 4)
      game.press('Space')
      game.advance(.6)
      game.press('Space')
      expect(game.tuck).toBe(expected)
      game.advance(checks[0].travel + checks[1].sweep / 2)
      expect(game.requiredKey).toBe(expected)
      game.press(key)
      if (key === expected) {
        expect(game.phase).toBe('moving')
        game.advance(checks[1].travel + checks[2].sweep / 2)
        expect(game.requiredKey).toBe('Space')
        game.press('Space')
        game.advance(1)
        expect(game.rank).toBe('S')
      } else {
        expect(game.hits[1]).toBe('Wrong key')
        expect(game.phase).toBe('tumbling')
        expect(game.rank).toBeNull()
      }
    }
  }
})

test('bar duration and gap have independent controls and game speed scales both', () => {
  const game = new Attempt({ ...classic, speed: 1.5, barTime: 2, between: .5 }, () => 0)
  game.press('Space')
  game.advance(.8)
  expect(game.pointer).toBeCloseTo(.5)
  game.press('Space')
  game.advance(.15)
  expect(game.phase).toBe('moving')
  game.advance(.01 + .68)
  expect(game.phase).toBe('timing')
  expect(game.pointer).toBeCloseTo(.5)
  expect(game.requiredKey).toBe('ArrowLeft')
})

test('gravity changes flight and fall duration without changing the timing windows', () => {
  for (const gravity of [.5, 1, 2]) {
    const game = new Attempt({ ...classic, gravity }, () => .25)
    game.press('Space')
    game.advance(.6)
    expect(game.pointer).toBeCloseTo(.5)
    game.press('Space')
    game.advance(checks[0].travel / Math.sqrt(gravity) + .51)
    expect(game.index).toBe(1)
    expect(game.pointer).toBeCloseTo(.5)
    game.press('Space')
    game.advance(1.79 / Math.sqrt(gravity))
    expect(game.phase).toBe('tumbling')
    game.advance(.02 / Math.sqrt(gravity))
    expect(game.phase).toBe('result')
  }
})

test('distractions cross distinct upward passes and never cover a return pass', () => {
  for (const distractions of [0, 1, 2, 3]) {
    const game = new Attempt({ ...classic, distractions }, () => 0)
    const seen = []
    game.press('Space')
    for (const check of checks) {
      game.advance(check.sweep * .45)
      if (game.distraction) {
        expect(game.distraction.progress).toBeCloseTo(.5)
        seen.push(game.distraction.kind)
      }
      game.advance(check.sweep * .55)
      expect(game.distraction).toBeUndefined()
      game.advance(check.sweep * .5)
      expect(game.distraction).toBeUndefined()
      game.press(game.requiredKey)
      game.advance(check.travel)
    }
    expect(seen).toEqual(['bird', 'fan', 'bird'].slice(0, distractions))
    expect(game.rank).toBe('S')
  }
})

test('full-screen obstructions overlap green but still allow all three perfect hits', () => {
  for (const seed of [0, .999]) {
    const game = new Attempt({ ...classic, distractions: 3 }, () => seed)
    game.press('Space')
    for (const check of checks) {
      game.advance(check.sweep / 2)
      expect(game.distraction?.progress).toBeGreaterThan(.43)
      expect(game.distraction?.progress).toBeLessThan(.57)
      game.press(game.requiredKey)
      game.advance(check.travel)
    }
    expect(game.rank).toBe('S')
    expect(game.distraction).toBeUndefined()
  }
})

test('each flip shuffles three different heights, fixed across both passes of each move', () => {
  const orders = new Set<string>()
  for (const seed of [0, .24, .5, .999]) {
    const game = new Attempt(defaults, () => seed)
    const heights: number[] = []
    game.press('Space')
    for (const check of checks) {
      const target = game.target
      heights.push(target)
      expect(target).toBeGreaterThan(.25)
      expect(target).toBeLessThan(.75)
      expect(grade(target - .1, target)).toBe('Perfect')
      expect(grade(target + .1, target)).toBe('Perfect')
      expect(grade(target + .25, target)).toBe('Good')
      expect(grade(target - .251, target)).toBe('Miss')
      game.advance(check.sweep)
      expect(game.target).toBe(target)
      game.advance(check.sweep * (1 - target))
      expect(game.pointer).toBeCloseTo(target)
      game.press(game.requiredKey)
      game.advance(check.travel)
    }
    expect(game.rank).toBe('S')
    const order = heights.map(v => v < .4 ? 'L' : v > .6 ? 'H' : 'M')
    expect(new Set(order).size).toBe(3)
    orders.add(order.join(''))
  }
  expect(orders.size).toBeGreaterThan(1)
})

test('repeating the old centre timing cannot score an S when targets are shuffled', () => {
  const game = new Attempt(defaults, () => .57)
  game.press('Space')
  for (const check of checks) {
    game.advance(check.sweep / 2)
    game.press(game.requiredKey)
    game.advance(check.travel)
  }
  expect(game.rank).toBe('B')
})

test('both new distractions can occur, never consume inputs and clear by the downward pass', () => {
  const seen = new Set<string>()
  for (const seed of [0, .5, .99]) {
    const game = new Attempt({ ...defaults, distractions: 3 }, () => seed)
    game.press('Space')
    for (const check of checks) {
      const target = game.target
      game.advance(check.sweep * target)
      expect(game.distraction).toBeDefined()
      if (game.distraction) seen.add(game.distraction.kind)
      game.advance(check.sweep * (1.05 - target))
      expect(game.distraction).toBeUndefined()
      game.advance(check.sweep * (.95 - target))
      game.press(game.requiredKey)
      game.advance(check.travel)
    }
    expect(game.rank).toBe('S')
  }
  expect([...seen].sort()).toEqual(['bird', 'decoy', 'fan', 'selfie'])
})

test('hitting the centre of the bird’s bar cannot score a Perfect on the real meter', () => {
  for (const seed of [.5, .6, .7]) {
    const game = new Attempt({ ...defaults, distractions: 3 }, () => seed)
    game.press('Space')
    while (game.distraction?.kind !== 'decoy' && game.index < checks.length - 1) {
      game.advance(game.sweep * game.target)
      game.press(game.requiredKey)
      game.advance(game.travel)
    }
    const fake = decoyTarget(game.target)
    game.advance(game.sweep * (1 - fake))
    expect(game.distraction?.kind).toBe('decoy')
    expect(1 - game.distraction!.progress).toBeCloseTo(fake)
    game.press(game.requiredKey)
    expect(game.hits[game.index]).not.toBe('Perfect')
  }
})
