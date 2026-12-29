import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { defaults, grabDelay, menu, points, Round, type Dish } from '../src/sushi/round'
import { renderCue } from '../src/sushi/sound'
import { musicRate, sushiLoop } from '../src/sushi/music'
import { SushiArt } from '../src/sushi/Food'
import { Sushi } from '../src/sushi/Sushi'

function random(seed: number) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
}

test('both diners have five unique pictures and one shared request', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const game = new Round(defaults, random(seed))
    const [a,b] = game.tables.map(t => t.orders.map(o => o.food))
    expect(new Set(a).size).toBe(5)
    expect(new Set(b).size).toBe(5)
    expect(a.filter(food => b.includes(food))).toHaveLength(1)
    const foods = game.plates.filter(p => p.x > 0).map(p => p.food)
    expect(foods).toHaveLength(8)
    for (const table of [a,b]) expect(table.some(food => foods.includes(food))).toBe(true)
    expect(foods.some(food => ![...a,...b].includes(food as Dish))).toBe(true)
  }
})

test('one shared plate can only be scored once and only the fulfilled ticket changes', () => {
  const game = new Round()
  const [a,b] = game.tables
  const shared = a.orders.find(o => b.orders.some(p => p.food === o.food))!
  const original = [...a.orders]
  b.aim = a.aim
  a.aim.food = shared.food
  expect(game.input(0, 'grab')).toBe('match')
  expect(game.input(1, 'grab')).toBe('empty')
  expect(a.score).toBe(10)
  expect(a.served).toBe(1)
  expect(a.orders).toHaveLength(5)
  expect(a.orders.map(o => o.food)).not.toContain(shared.food)
  expect(a.orders.filter(o => original.includes(o))).toHaveLength(4)
  expect(b.score).toBe(0)
  expect(b.orders.map(o => o.food)).toContain(shared.food)
  expect(b.aim.food).toBeNull()
  game.advance(1.3)
  expect(b.aim.food).not.toBeNull()
})

test('wrong colour or wrong shape is penalised without replacing a ticket', () => {
  const game = new Round(defaults, () => 0)
  const t = game.tables[1]
  const before = [...t.orders]
  expect(before[0].food).toBe('red-nigiri')
  for (const food of ['pink-nigiri','red-prawn'] as const) {
    t.aim.food = food
    expect(game.input(1, 'grab')).toBe('wrong')
    expect(t.reaction?.kind).toBe('wrong')
    expect(t.orders).toEqual(before)
    game.advance(grabDelay)
  }
  expect(t.score).toBe(-16)
})

test('a golden plate travels in from the left and gives either player bonus points', () => {
  for (const side of [0, 1] as const) {
    const game = new Round()
    game.advance(9.2)
    const plate = game.plates.find(p => p.food === 'gold')!
    expect(plate.x).toBeGreaterThan(0)
    const t = game.tables[side]
    const before = [...t.orders]
    t.aim = plate
    expect(game.input(side, 'grab')).toBe('gold')
    expect(t.score).toBe(points.gold)
    expect(t.orders).toEqual(before)
    expect(game.winner).toBe(side)
  }
})

test('expired orders cost points once each, replacements get a full timeout', () => {
  const game = new Round({ ...defaults, patience: 10 })
  const t = game.tables[0]
  const first = t.orders[0].food
  game.advance(7.1)
  expect(t.reaction?.kind).toBe('late')
  expect(t.score).toBe(-3)
  expect(t.orders[0].food).not.toBe(first)
  expect(t.orders[0].expires).toBeCloseTo(17, 1)
  game.advance(3)
  expect(t.score).toBe(-15)
  expect(game.winner).toBeNull()
})

test('movement follows a plate, wraps, and leaves the other diner independent', () => {
  const game = new Round({ ...defaults, speed: 2 })
  const [a,b] = game.tables
  const first = a.aim, other = b.aim
  expect(game.input(0, 'left')).toBe('move')
  expect(a.aim.x).toBe(first.x - 1)
  game.input(0, 'right')
  expect(a.aim).toBe(first)
  game.advance(.5)
  expect(a.aim).toBe(first)
  expect(a.aim.x).toBeCloseTo(2.5 + 1.65)
  expect(b.aim).toBe(other)
  game.advance(2)
  expect(a.aim.x).toBeLessThan(8)
  game.input(0, 'right')
  expect(a.aim.x).toBeLessThan(1.2)
})

test('slowest belt gives even the largest tables a chance to grab each opening order', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const game = new Round({ ...defaults, orders: 6, speed: .6, count: 5, patience: 10 }, random(seed))
    const wanted = game.tables.flatMap(t => t.orders)
    const seen = new Set()
    for (let i = 0; i < 100; i++) {
      for (const p of game.plates) if (p.x >= .2 && p.x <= 4.8) seen.add(p.food)
      for (const o of wanted) if (!seen.has(o.food)) expect(o.expires).toBeGreaterThan(game.time)
      game.advance(.1)
    }
    expect(wanted.every(o => seen.has(o.food))).toBe(true)
  }
})

test('extreme slider settings and rapid alternating grabs keep both menus and the belt valid', () => {
  for (const count of [5, 12]) {
    const rand = random(905)
    const game = new Round({ ...defaults, speed: 2.4, count, orders: 6, patience: 10, duration: 180 }, rand)
    for (let i=0; i<900; i++) {
      game.advance(.2)
      for (const side of [0,1] as const) {
        game.input(side, rand() < .5 ? 'left' : 'right')
        if (rand() < .65) game.input(side, 'grab')
      }
      if (i % 20 === 0) {
        expect(game.plates.every(p => p.food === null || p.food === 'gold' || p.food === 'bomb' || menu.includes(p.food))).toBe(true)
        for (const t of game.tables) {
          expect(new Set(t.orders.map(o => o.food)).size).toBe(6)
          expect(t.aim.x).toBeGreaterThanOrEqual(.2)
          expect(t.aim.x).toBeLessThanOrEqual(count - .2)
        }
      }
    }
  }
})

test('time stops at the selected deadline, with ties and no post-game inputs', () => {
  const game = new Round({ ...defaults, duration: 15 })
  game.advance(99)
  expect(game.finished).toBe(true)
  expect(game.time).toBe(15)
  expect(game.winner).toBeNull()
  const before = JSON.stringify(game.tables)
  expect(game.input(0, 'right')).toBeUndefined()
  expect(game.input(1, 'grab')).toBeUndefined()
  game.advance(10)
  expect(JSON.stringify(game.tables)).toBe(before)
})

test('setup renders picture orders on opposite sides of one belt, controls and five sliders', () => {
  const html = renderToStaticMarkup(<Sushi leave={() => {}}/>)
  expect(html.match(/class="ssTicket"/g)).toHaveLength(10)
  expect(html.match(/class="ssBelt"/g)).toHaveLength(1)
  expect(html.indexOf('ssCounter ssP0')).toBeLessThan(html.indexOf('ssBelt'))
  expect(html.indexOf('ssBelt')).toBeLessThan(html.indexOf('ssCounter ssP1'))
  expect(html.match(/type="range"/g)).toHaveLength(5)
  expect(html).toContain('Start round')
  expect(html).toContain('Mute sound effects')
  expect(html).toContain('Background music')
  expect(html).toContain('2s wait')
  expect(html).toContain('Bomb')
  expect(html).toContain('Player 2 grab')
})

test('sound effects are short, fade to silence and reserve the longest flourish for gold', () => {
  for (const rate of [44100, 48000]) {
    const pop = renderCue('empty', rate)
    const move = renderCue('move', rate)
    expect(move.length).toBeLessThan(rate * .06)
    expect(pop.length).toBeLessThan(rate * .1)
    for (const cue of ['move', 'empty', 'match', 'wrong', 'bomb', 'gold'] as const) {
      const samples = renderCue(cue, rate)
      const peak = samples.reduce((max, sample) => Math.max(max, Math.abs(sample)), 0)
      expect(peak).toBeGreaterThan(.02)
      expect(peak).toBeLessThan(.25)
      expect(samples.at(-1)).toBe(0)
      if (cue === 'move' || cue === 'empty') continue
      expect(samples.slice(0, rate * .05)).toEqual(pop.slice(0, rate * .05))
      expect(samples.slice(rate * .1).some(sample => Math.abs(sample) > .01)).toBe(true)
      expect(samples.length > rate * .4).toBe(cue === 'gold')
      expect(samples.length).toBeLessThan(rate * .65)
    }
  }
})

test('a wrong grab leaves the plate for the rival and blocks even rapid grabs on other plates for two seconds', () => {
  const game = new Round(defaults, random(24))
  const [a,b] = game.tables
  const plate = a.aim
  const rivalOrder = b.orders.find(order => !a.orders.some(o => o.food === order.food))
  if (!rivalOrder) throw Error('Missing rival order')
  plate.food = rivalOrder.food
  b.aim = plate
  expect(game.input(0, 'grab')).toBe('wrong')
  expect(plate.food).toBe(rivalOrder.food)
  expect(game.input(1, 'grab')).toBe('match')
  expect(game.input(0, 'right')).toBe('move')
  a.aim.food = 'gold'
  for (let i = 0; i < 100; i++) expect(game.input(0, 'grab')).toBeUndefined()
  expect(a.aim.food).toBe('gold')
  game.advance(1.99)
  expect(game.input(0, 'grab')).toBeUndefined()
  expect(a.score).toBe(-8)
  game.advance(.01)
  a.aim.food = a.orders[0].food
  expect(game.input(0, 'grab')).toBe('match')
  expect(a.score).toBe(2)
})

test('a bomb on the belt costs either player 30 once without replacing any orders', () => {
  for (const side of [0,1] as const) {
    const game = new Round(defaults, random(97))
    game.advance(5.3)
    const bomb = game.plates.find(p => p.food === 'bomb')
    if (!bomb) throw Error('Bomb did not arrive')
    expect(bomb.x).toBeGreaterThan(.2)
    const table = game.tables[side]
    const orders = [...table.orders]
    game.tables[0].aim = game.tables[1].aim = bomb
    expect(game.input(side, 'grab')).toBe('bomb')
    expect(game.input(side ? 0 : 1, 'grab')).toBe('empty')
    expect(table.score).toBe(-30)
    expect(table.served).toBe(0)
    expect(table.orders).toEqual(orders)
    expect(table.reaction?.kind).toBe('bomb')
    expect(game.winner).toBe(side ? 0 : 1)
  }
})

test('all four tamago variants are playable and the bomb has its own art', () => {
  const dishes = menu.filter(food => food.endsWith('-tamago'))
  expect(dishes).toHaveLength(4)
  for (const food of dishes) {
    const game = new Round()
    const diner = game.tables[0]
    diner.aim.food = diner.orders[0].food = food
    expect(game.input(0, 'grab')).toBe('match')
    expect(renderToStaticMarkup(<SushiArt item={food}/>)).toContain(food.replace('-', ' '))
  }
  expect(renderToStaticMarkup(<SushiArt item="bomb"/>)).toContain('Bomb sushi')
})

test('backing track spans 16 bars, has headroom and joins without a click', () => {
  const loop = sushiLoop()
  expect(loop.length).toBe(musicRate * 30)
  const peak = loop.reduce((level, sample) => Math.max(level, Math.abs(sample)), 0)
  expect(peak).toBeGreaterThan(.1)
  expect(peak).toBeLessThan(.95)
  expect(Math.abs(loop[0] - loop[loop.length - 1])).toBeLessThan(.01)
})
