import {
  bird,
  chill,
  disciplines,
  effect,
  effects,
  event,
  landing,
  power,
  sight,
  targets,
  tears,
  total,
  wind,
  type Game,
  type Point,
} from './game'
import { paintReaction, type Portraits } from './reactions'

type Brush = CanvasRenderingContext2D
const ink = '#151b2a',
  cream = '#fff3d6',
  red = '#da3924',
  gold = '#ffd04b',
  tau = Math.PI * 2
const wood = '#8d4123'
function rect(c: Brush, x: number, y: number, w: number, h: number, color: string, r = 0): void {
  c.fillStyle = color
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fill()
}
function circle(c: Brush, x: number, y: number, r: number, color: string, border = 0, line = ink): void {
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fillStyle = color
  c.fill()
  if (border) {
    c.strokeStyle = line
    c.lineWidth = border
    c.stroke()
  }
}
function label(c: Brush, text: string, x: number, y: number, size: number, color = cream, edge = 0): void {
  c.font = '900 ' + size + 'px "Helvetica Neue",Arial,sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  if (edge) {
    c.strokeStyle = ink
    c.lineWidth = edge
    c.strokeText(text, x, y)
  }
  c.fillStyle = color
  c.fillText(text, x, y)
}
function line(c: Brush, x: number, y: number, a: number, b: number, color: string, width: number): void {
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(a, b)
  c.lineWidth = width
  c.strokeStyle = color
  c.stroke()
}
function path(c: Brush, d: string, color: string, width = 0, edge = ink): void {
  const p = new Path2D(d)
  if (color) {
    c.fillStyle = color
    c.fill(p)
  }
  if (width) {
    c.lineWidth = width
    c.strokeStyle = edge
    c.stroke(p)
  }
}
function star(c: Brush, x: number, y: number, scale: number, angle: number): void {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(scale, scale)
  for (let i = 0; i < 4; i++) {
    path(c, 'M-22 -12 Q-1 -39 -9 -94 L26 -16 L0 0Z', '#424d63', 3)
    path(c, 'M-8 -88 L23 -17 L9 -13Z', '#d2e3ed')
    path(c, 'M-9 -84 L7 -16 L-10 -22Z', '#7a8ea1')
    c.rotate(Math.PI / 2)
  }
  circle(c, 0, 0, 19, '#394359', 3, '#96aec6')
  circle(c, 0, 0, 9, ink, 3, '#e4bd67')
  c.restore()
}
function arrow(c: Brush, x: number, y: number, length: number, angle: number, thickness = length / 300): void {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(length / 300, thickness)
  // Steel point and tapered shaft, seen from just behind the fletching.
  path(c, 'M24 -5 L294 -10 L294 10 L24 5Z', '#8d4226', 4)
  path(c, 'M26 -3 L294 -7 L294 0 L26 2Z', '#ffca64')
  path(c, 'M0 0 L57 -17 L45 0 L57 17Z', '#71879f', 4)
  path(c, 'M6 0 L52 -13 L42 -1Z', '#f9fffa')
  for (const dx of [60, 69, 172, 181]) line(c, dx, -6, dx, 6, ink, 5)
  for (const side of [-1, 1]) {
    c.save()
    c.scale(1, side)
    path(c, 'M182 5 L228 35 L293 39 L273 6Z', red, 3.5)
    path(c, 'M201 8 L233 30 L253 31 L224 8Z M241 8 L267 33 L281 34 L265 9Z', cream)
    c.restore()
  }
  path(c, 'M193 0 L267 -6 L296 0 L267 6Z', gold, 3)
  circle(c, 294, 0, 10, ink, 3, gold)
  c.restore()
}
function glove(c: Brush): void {
  path(c, 'M-74 254 L-48 77 Q-64 16 -27 1 L22 -12 Q64 15 55 72 L90 254Z', '#293346', 6)
  path(c, 'M-44 102 L47 84 L62 216 L-57 232Z', '#3f536a', 3)
  for (let i = 0; i < 4; i++) {
    const y = 120 + 26 * i
    line(c, -43, y, 52, y - 16, ink, 12)
    line(c, -43, y, 52, y - 16, '#a82c20', 7)
  }
  for (let i = 0; i < 4; i++) {
    const x = 6 - i * 4,
      y = -4 + i * 22
    rect(c, x - 37, y, 87 - i * 3, 27, ink, 13)
    rect(c, x - 34, y + 3, 81 - i * 3, 21, '#de8c5b', 10)
    rect(c, x - 25, y + 4, 44, 9, '#ffc390', 4)
  }
  path(c, 'M-50 52 Q-73 -5 -45 -23 L-10 -40 Q17 -44 10 -15 L-13 4 L-20 42Z', '#ffa676', 4)
  path(c, 'M-46 -18 L-12 -33 Q5 -37 4 -24 L-29 -6Z', '#ffcc9e')
}
// The first blade's outer point is (-9,-94). Tilt the disk about this point,
// then hide the final 15 units of steel inside the wood at the scored position.
const bite = 79
const bladeTurn = Math.atan2(9, 94) - Math.PI / 2
function embeddedStar(c: Brush, x: number, y: number, age: number): void {
  c.save()
  c.translate(x, y)
  c.rotate(0.48 + Math.sin(age * 88) * 0.12 * Math.exp(-age * 12))
  c.scale(0.42, 0.59)
  c.fillStyle = '#27173466'
  c.beginPath()
  c.ellipse(91, 19, 93, 18, 0.18, 0, tau)
  c.fill()
  path(c, 'M-12 -5 L-4 -3 L2 -16 L3 -4 L15 5 L2 4 L-9 17 L-5 3Z', ink)
  c.beginPath()
  c.rect(0, -110, 210, 220)
  c.clip()
  star(c, bite, 0, 1, bladeTurn)
  c.restore()
}

/** Project a dart-like arrow along the sight line. Its tail is nearer the
 * viewer, so it travels further than the tip during the pull-back. */
function aimedArrow(c: Brush, g: Game, aim: Point): void {
  const pull = power(g)
  const offset = 126 + 18 * pull
  const front = offset / (0.95 - 0.23 * pull)
  const back = offset / (0.58 - 0.23 * pull)
  // Keep the feathers out of the footer while aiming low.
  const angle = Math.min(0.86, Math.asin(Math.max(0.1, Math.min(1, (683 - aim.y) / 412))))
  const x = aim.x + front * Math.cos(angle)
  const y = aim.y + front * Math.sin(angle)
  const shot = g.result
  const t = shot ? g.elapsed / shot.flight : 0
  // A quick spring forward, then the remaining arc carries the tip to the
  // exact simulated hit. The last pose matches the embedded arrow.
  const progress = (2.5 * t) / (1 + 1.5 * t)
  const mix = (a: number, b: number): number => a + (b - a) * progress
  const length = back - front
  arrow(
    c,
    shot ? mix(x, shot.hit.x) : x,
    shot ? mix(y, shot.hit.y) - 180 * t * (1 - t) : y,
    shot ? mix(length, 1.28 * shot.board.radius) : length,
    mix(angle, 0.66),
    mix(0.59 + pull * 0.88, shot ? (1.28 * shot.board.radius) / 300 : 0),
  )
}
function weapon(c: Brush, g: Game, aim: Point): void {
  const shot = g.result
  if (shot?.timeout) return
  const motion = shot ? Math.min(1, g.elapsed / shot.flight) : 0
  const shift = (aim.x - 720) * 0.2
  c.save()
  if (event(g) === 0) {
    c.translate(1135 + shift - motion * 156, 652 + (aim.y - 395) * 0.17 - motion * 80)
    c.rotate(-0.47 - motion * 0.8)
    if (!shot) star(c, 0, -78, 1.42, bladeTurn + 0.95)
    glove(c)
  } else if (event(g) === 1) {
    aimedArrow(c, g, aim)
  } else {
    c.translate(913 + shift, 655 + (aim.y - 420) * 0.14 + motion * 22)
    c.rotate(-0.18 - motion * 0.12)
    c.save()
    c.translate(-94, 37)
    c.rotate(-0.4)
    glove(c)
    c.restore()
    path(c, 'M-173 -18 L-133 -44 L171 19 L295 180 L80 209 L-161 59Z', '#a4441f', 6)
    path(c, 'M-161 11 L110 65 L199 136 L83 172 L-158 44Z', '#d98039', 3)
    path(c, 'M-199 -96 L-153 -110 L141 10 L236 107 L66 132 L-202 -58Z', '#374251', 6)
    path(c, 'M-193 -92 L-154 -104 L151 25 L91 46Z', '#8597a0', 2)
    path(c, 'M-193 -89 L106 45 L62 45 L-194 -74Z', '#dbe5df')
    path(c, 'M-205 -107 L-156 -124 L-123 -103 L-185 -79 L-204 -87Z', '#ff6b26', 4)
    path(c, 'M-110 -68 L-96 -75 L-73 -44 L-88 -41Z', gold)
    rect(c, 38, 11, 71, 45, ink, 8)
    circle(c, 74, 23, 7, gold)
    c.translate(133, 112)
    c.rotate(-0.6)
    glove(c)
  }
  c.restore()
}
function prize(c: Brush, index: number): void {
  const hue = [red, '#1a7588', '#e89421'][index]
  path(
    c,
    'M-111 104 Q-154 23 -106 -63 Q-104 -165 0 -168 Q99 -165 106 -63 Q154 23 111 104 Q0 123 -111 104Z',
    hue,
    5,
  )
  path(c, 'M-86 -85 Q-98 -154 0 -154 Q95 -154 86 -85Z', cream, 4)
  for (const s of [-1, 1]) {
    circle(c, s * 34, -119, 16, '#fff', 4)
    circle(c, s * 34, -119, 7, ink)
    line(c, s * 13, -132, s * 55, -144, ink, 8)
    line(c, s * 40, -88, s * 68, -94, ink, 6)
    for (let j = 0; j < 3; j++) line(c, s * 102, j * 22, s * 123, j * 22 - 10, gold, 7)
  }
}
function shelf(c: Brush, b: Point & { radius: number }): void {
  const scale = b.radius / 100
  c.save()
  c.translate(b.x, b.y)
  c.scale(scale, scale)
  for (const side of [-1, 1]) {
    c.save()
    c.translate(((side === -1 ? 150 : 1290) - b.x) / scale, 110)
    c.scale(1 / scale, 1 / scale)
    for (let k = 0; k < 3; k++) {
      const x = k === 2 ? -23 : -51 + k * 55,
        y = k === 2 ? -102 : -50
      rect(c, x, y, 50, 50, ink, 5)
      rect(c, x + 2, y + 2, 46, 46, [red, '#23898a', '#f39027'][k], 4)
      rect(c, x + 21, y, 8, 50, gold)
      rect(c, x, y + 9, 50, 8, gold)
      for (const s of [-1, 1]) circle(c, x + 25 + s * 6, y - 6, 6, 'transparent', 4, gold)
    }
    c.restore()
  }
  const length = 1540 / scale
  rect(c, -length, 113, length * 2, 36, '#382121', 3)
  rect(c, -length, 113, length * 2, 11, '#e2a459')
  rect(c, -length, 128, length * 2, 9, wood)
  c.restore()
}
function board(c: Brush, g: Game, b: Point & { radius: number }): void {
  const gun = event(g) === 2,
    scale = b.radius / 100
  c.save()
  c.translate(b.x, b.y)
  c.scale(scale, scale)
  if (gun) {
    if (g.phase === 'impact' && g.result?.points) {
      const tilt = Math.min(1, g.elapsed * 4)
      c.translate(0, 113)
      c.scale(1, 1 - 0.95 * tilt)
      c.translate(0, -113)
    }
    prize(c, g.shot)
  } else {
    for (const s of [-1, 1]) {
      line(c, s * 32, 60, s * 91, 195, ink, 21)
      line(c, s * 32, 60, s * 91, 195, wood, 15)
      line(c, s * 32 - 3, 60, s * 91 - 3, 195, '#e39244', 5)
    }
    line(c, -70, 153, 70, 153, wood, 13)
    circle(c, 0, 6, 114, '#3b201d', 4)
    circle(c, 0, 0, 112, '#bf753b', 4)
    circle(c, 0, 0, 106, '#edb968', 2)
  }
  for (const [i, hue] of ['#fff9e7', '#20283a', '#2ba3c4', '#e1382c', gold].entries()) {
    circle(c, 0, 0, 100 - i * 20, hue, 1.8)
    circle(c, 0, 0, 90 - i * 20, 'transparent', 1, '#141d2b5e')
  }
  circle(c, 0, 0, 3, ink)
  if (g.phase === 'impact' && g.result?.points) {
    const { x, y } = g.result.hit
    const dx = (x - b.x) / scale,
      dy = (y - b.y) / scale
    if (gun) circle(c, dx, dy, 5, ink, 2, cream)
    else if (g.round === 0) embeddedStar(c, dx, dy, g.elapsed)
    else arrow(c, dx, dy, 128, 0.66)
  }
  c.restore()
}
function landscape(c: Brush, g: Game, bg: HTMLImageElement): void {
  if (bg.naturalWidth) c.drawImage(bg, 0, 0, 1440, 810)
  else rect(c, 0, 0, 1440, 810, ink)
  if (event(g) < 2) {
    for (let i = 0; i < 26; i++) {
      c.save()
      c.translate(
        ((i * 331 + g.time * 65) % 1500) - 30,
        ((i * 97 + g.time * 49 + Math.sin(i + g.time) * 14) % 865) - 25,
      )
      c.rotate(g.time + i)
      path(c, 'M0 8 Q-12 3 -5 -7 L0 -4 L4 -8 Q11 2 0 8', event(g) ? '#ffccd9' : '#ff7629')
      c.restore()
    }
  }
  const boards = g.phase === 'impact' && g.result
    ? [g.result.board]
    : targets(g, g.clock + (g.phase === 'flight' ? g.elapsed : 0))
  if (event(g) === 2) shelf(c, boards[0])
  if (boards.length === 2) {
    // In the overlap show the nearer centre's rings. Neither opaque face
    // can cover the other bullseye or give away which one scores.
    const split = (boards[0].x + boards[1].x) / 2
    for (const [side, b] of boards.entries()) {
      c.save()
      c.beginPath()
      c.rect(side === 0 ? 0 : split, 0, side === 0 ? split : 1440 - split, 810)
      c.clip()
      board(c, g, b)
      c.restore()
    }
  } else board(c, g, boards[0])
  const fly = bird(g)
  if (fly >= 0 && fly <= 1) {
    c.save()
    c.translate(-100 + 1640 * fly, 394 - 41 * Math.sin(fly * 7))
    c.rotate(-0.12)
    path(c, 'M-118 -20 L-23 -9 Q13 8 31 -17 Q43 -44 67 -17 L94 -11 L68 -3 Q30 58 -44 14 L-118 10Z', '#f6f0d7', 3)
    circle(c, 52, -13, 4, ink)
    c.scale(1, Math.cos(fly * 43))
    path(c, 'M-45 9 L-105 -79 L-83 -67 L-87 -102 L-60 -79 L-54 -116 Q-15 -85 16 3Z', '#ece1bc', 4)
    c.restore()
  }
}
function optics(c: Brush, g: Game): void {
  if (effect(g, 2)) {
    const frost = c.createRadialGradient(720, 405, 220, 720, 405, 765)
    frost.addColorStop(0, '#cafaff00')
    frost.addColorStop(1, '#a6edffb3')
    c.fillStyle = frost
    c.fillRect(0, 0, 1440, 810)
    for (let i = 0; i < 18; i++) {
      c.save()
      c.translate(i % 2 ? 1390 - i * 4 : 36 + i * 4, 115 + i * 32)
      const radius = 7 + (i % 4) * 3
      for (let j = 0; j < 6; j++) {
        line(c, 0, 0, radius, 0, '#ffffffbe', 1.6)
        line(c, radius * 0.55, 0, radius * 0.82, 3, '#ffffffbe', 1.5)
        line(c, radius * 0.55, 0, radius * 0.82, -3, '#ffffffbe', 1.5)
        c.rotate(Math.PI / 3)
      }
      c.restore()
    }
  }
  const wet = tears(g)
  if (wet > 0) {
    c.save()
    c.globalAlpha = Math.min(1, wet)
    const mist = c.createRadialGradient(720, 405, 55, 720, 405, 730)
    mist.addColorStop(0, '#bde8ff51')
    mist.addColorStop(0.55, '#85deff85')
    mist.addColorStop(1, '#113959ad')
    c.fillStyle = mist
    c.fillRect(0, 0, 1440, 810)
    for (let i = 0; i < 18; i++) {
      c.save()
      c.translate(42 + i * 80, ((g.clock * 289 + 197 * i) % 900) - 40)
      const size = 0.75 + (i % 4) * 0.34
      c.scale(size, size)
      path(c, 'M0 -30 Q23 12 0 14 Q-19 11 0 -30', '#90e0ff7d', 2, '#efffffbd')
      circle(c, -4, 3, 3, '#ffffffc0')
      c.restore()
    }
    c.restore()
  }
}
function crosshair(c: Brush, g: Game, a: Point): void {
  if (event(g) === 1 && g.draw >= 0) {
    const p = landing(g, a)
    c.save()
    c.setLineDash([4, 8])
    line(c, a.x, a.y, p.x, p.y, ink, 4)
    line(c, a.x, a.y, p.x, p.y, cream, 2)
    c.restore()
    circle(c, p.x, p.y, 6, gold, 3)
    circle(c, p.x, p.y, 10, 'transparent', 1.5, cream)
  }
  c.save()
  c.translate(a.x, a.y)
  const { locked, warning } = chill(g)
  if (locked || warning > 0) {
    circle(c, 0, 0, 39, locked ? '#6adfff45' : 'transparent', 8, ink)
    c.beginPath()
    c.arc(0, 0, 39, -tau / 4, tau * ((locked ? 1 : warning) - 0.25))
    c.strokeStyle = '#7bedff'
    c.lineWidth = 5
    c.stroke()
  }
  for (const k of [0, 1]) {
    const hue = k ? cream : ink
    circle(c, 0, 0, 20, 'transparent', k ? 2 : 6, hue)
    for (let j = 0; j < 4; j++) {
      line(c, 0, -9, 0, -31, hue, k ? 3 : 7)
      c.rotate(Math.PI / 2)
    }
  }
  circle(c, 0, 0, 3, red, 1, cream)
  c.restore()
}
function flight(c: Brush, g: Game): void {
  const shot = g.result
  if (!shot || shot.timeout) return
  const t = g.elapsed / shot.flight
  const mix = (from: number, to: number): number => from + (to - from) * t
  if (event(g) === 1) {
    aimedArrow(c, g, shot.aim)
  } else if (event(g) === 0) {
    const tilt = t ** 4
    const size = shot.board.radius / 100
    const x = 1099 + (shot.aim.x - 720) * 0.2
    const y = 582 + (shot.aim.y - 395) * 0.17
    c.save()
    c.translate(mix(x, shot.hit.x), mix(y, shot.hit.y) - 105 * t * (1 - t))
    c.rotate(0.48)
    c.scale(mix(1.42, 0.42 * size), mix(1.42, 0.59 * size))
    star(c, bite * tilt, 0, 1, bladeTurn + (t - 1) * tau * 2)
    c.restore()
  } else circle(c, mix(1044, shot.hit.x), mix(571, shot.hit.y) - 101 * t * (1 - t), 9 - 5 * t, '#ffdb81', 3, ink)
}
function hud(c: Brush, g: Game): void {
  const id = g.order[g.turn]
  const title = disciplines[event(g)]
  const tie = g.round === 3
  const fx = effects[g.effect]
  const time = Math.max(0, 10 - g.clock)
  rect(c, 20, 18, 387, 79, ink, 14)
  label(c, g.names[id], 132, 47, 26)
  label(c, tie ? 'SUDDEN DEATH' : 'PLAYER ' + (id + 1), 132, 76, 15, gold)
  label(c, String(total(g, id)), 310, 59, 42, gold)
  rect(c, 498, 18, 444, 79, ink, 14)
  label(c, title.name + '   /   ' + title.place, 720, 45, 24)
  label(
    c,
    tie ? 'Closest arrow wins' : 'Round ' + (g.round + 1) + ' of 3     •     Shot ' + (g.shot + 1) + ' of 3',
    720,
    75,
    17,
    gold,
  )
  rect(c, 1030, 18, 303, 79, ink, 14)
  label(c, tie ? 'All effects' : fx.name, 1140, 45, 22)
  label(c, tie ? 'FINAL ARROW' : 'WHEEL EFFECT', 1140, 74, 14, gold)
  label(c, time.toFixed(1), 1282, 58, 29, time <= 3 ? '#ff7362' : cream)
  rect(c, 23, 720, 1394, 70, ink, 16)
  const shot = g.result
  if (shot) {
    label(
      c,
      shot.timeout
        ? 'Time’s up!'
        : g.phase === 'flight'
          ? 'In flight…'
          : tie
            ? shot.distance.toFixed(1) + ' px from centre'
            : shot.hitDecoy
              ? 'Wrong target!  0 points'
              : shot.points
                ? '+' + shot.points + ' points'
                : 'Miss',
      720,
      757,
      28,
      gold,
    )
    return
  }
  if (event(g) === 1) {
    const w = wind(g)
    label(
      c,
      (tie ? 65 : [20, 35, 50][g.shot]) +
        ' m    •    ' +
        (w ? (w > 0 ? 'Wind → ' : 'Wind ← ') + Math.round(Math.abs(w) / 8) + ' m/s' : 'Calm'),
      204,
      756,
      21,
    )
    label(
      c,
      g.draw < 0
        ? 'Hold down mouse, touch or Space'
        : g.draw > 1.45
          ? 'Arm shaking! Release now'
          : power(g) === 1
            ? 'Full draw! Release to shoot'
            : 'Keep holding to draw…',
      555,
      756,
      21,
      gold,
    )
    rect(c, 772, 746, 238, 18, '#566079', 8)
    if (power(g) > 0) rect(c, 772, 746, 238 * power(g), 18, g.draw > 1.45 ? red : gold, 8)
  } else {
    label(c, event(g) === 0 ? 'Click or Space to throw' : 'Click or Space to fire', 235, 756, 22)
    for (const [i, hue] of [cream, '#475373', '#2ba3c4', red, gold].entries()) {
      circle(c, 468 + 113 * i, 756, 10, hue, 1, cream)
      label(c, String([10, 25, 50, 75, 100][i]), 510 + 113 * i, 756, 20)
    }
  }
  const { locked, warning } = chill(g)
  const hint = locked ? 'Frozen! Aim locked' : warning > 0 ? 'Freezing…' :
    tears(g) > 0.08 ? 'Tears pulling your aim!' : event(g) === 1 ? 'Gold dot = landing point' : 'Shift   •   Fine aim'
  label(c, hint, 1210, 756, 20, locked || warning ? '#7bedff' : gold)
}
/** Draw the shared range with real projectile positions and a zoom on perfect hits. */
export function paint(c: Brush, g: Game, bg: HTMLImageElement, portraits: Portraits = {}): void {
  c.lineCap = c.lineJoin = 'round'
  const shot = g.result
  const close = g.phase === 'impact' && shot?.points === 100
  const follow = g.phase === 'flight' && shot && event(g) === 1 && shot.points === 100 && !effect(g, 0)
  const a = shot?.aim ?? sight(g)
  c.save()
  if (close || follow) {
    const zoom =
      1 +
      (follow
        ? 0.5 * (g.elapsed / shot.flight) ** 2
        : (event(g) === 1 ? 0.5 : 0) + 0.49 * Math.min(1, g.elapsed * 4))
    c.translate(shot.hit.x, shot.hit.y)
    c.scale(zoom, zoom)
    c.translate(-shot.hit.x, -shot.hit.y)
  }
  landscape(c, g, bg)
  if (follow) flight(c, g)
  c.restore()
  if (g.phase === 'aim' || (g.phase === 'flight' && event(g) !== 1)) weapon(c, g, a)
  if (g.phase === 'aim') {
    optics(c, g)
    crosshair(c, g, a)
  }
  if (g.phase === 'flight' && !follow) flight(c, g)
  if (g.phase === 'impact' && shot) {
    if (close) {
      for (let i = 0; i < 36; i++) {
        const angle = i * 2.4,
          r = 64 + g.elapsed * 289 + (i % 4) * 21
        circle(c, shot.hit.x + r * Math.cos(angle), shot.hit.y + r * Math.sin(angle), (i % 4) + 2, gold)
      }
    }
    if (!paintReaction(c, g, portraits))
      label(
        c,
        shot.timeout ? 'TIME!' : close ? 'BULLSEYE!' : shot.points ? '+' + shot.points : 'MISS',
        720,
        172,
        close ? 59 : 48,
        close ? gold : cream,
        10,
      )
  }
  hud(c, g)
}
