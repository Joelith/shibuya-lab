import { clock } from '../Parameter'
import { accuracyShots, frenzy, multiplier, muzzle, perch, warning, type Match, type Visitor } from './match'

type Brush = CanvasRenderingContext2D
const ink = '#301b23',
  navy = '#121c35',
  cream = '#fff5da',
  gold = '#ffd342'
const teams = ['#37dfff', '#ff568d']
const tau = 2 * Math.PI
function shape(c: Brush, fill: string, edge: string, width: number): void {
  c.fillStyle = fill
  c.fill()
  if (width) {
    c.strokeStyle = edge
    c.lineWidth = width
    c.stroke()
  }
}
function oval(
  c: Brush,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  border = 0,
  edge = ink,
  angle = 0,
): void {
  c.beginPath()
  c.ellipse(x, y, w, h, angle, 0, tau)
  shape(c, color, edge, border)
}
function path(c: Brush, d: string, color: string, width = 0, edge = ink): void {
  const p = new Path2D(d)
  if (color) {
    c.fillStyle = color
    c.fill(p)
  }
  if (width) {
    c.strokeStyle = edge
    c.lineWidth = width
    c.stroke(p)
  }
}
function box(
  c: Brush,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  color: string,
  border = 0,
  edge = ink,
): void {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  shape(c, color, edge, border)
}
function label(
  c: Brush,
  s: string,
  x: number,
  y: number,
  size: number,
  color = cream,
  width = 0,
  edge = navy,
): void {
  c.font = '900 ' + size + 'px "Arial Black", "Helvetica Neue", sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  if (width) {
    c.strokeStyle = edge
    c.lineWidth = width
    c.strokeText(s, x, y)
  }
  c.fillStyle = color
  c.fillText(s, x, y)
}
function palm(c: Brush, side: number): void {
  c.save()
  c.translate(side * 102, 27)
  c.scale(side, 1)
  c.rotate(0.32)
  path(
    c,
    'M-17 17 Q-24 11 -28 -3 Q-29 -13 -20 -9 L-14 -2 L-21 -21 Q-22 -30 -14 -27 L-7 -13 L-9 -31 Q-5 -39 1 -32 L4 -14 L8 -30 Q15 -35 17 -26 L14 -10 L20 -19 Q30 -21 27 -10 L20 12 Q15 29 -6 26Z',
    '#ff9873',
    3.5,
  )
  oval(c, 1, 8, 13, 10, '#d46958')
  path(c, 'M-10 4 Q0 -3 11 3', '', 2, '#a44944')
  c.restore()
}
function face(c: Brush, m: Visitor, t: number, open: boolean, chewing: boolean, upset: boolean): void {
  const special = m.kind === 'gold'
  const hair = special ? '#ffba10' : m.kind === 'ninja' ? '#65585d' : m.kind === 'grumpy' ? '#885244' : '#b86731'
  const fringe = special ? '#fff586' : '#ffd899'
  const sleeping = m.kind === 'sleepy' && !open && !chewing
  for (const side of [-1, 1]) {
    oval(c, side * 72, -38, 21, 24, hair, 4)
    oval(c, side * 74, -38, 12, 15, '#ff927a', 2.5)
  }
  path(
    c,
    'M-70 -46 Q-70 -88 -28 -97 L-39 -107 L-14 -103 L-18 -116 L4 -105 Q21 -119 33 -114 L24 -102 Q64 -96 72 -47 L83 -49 L76 -34 L88 -27 L79 -19 L84 -8 L70 -7 Q60 27 22 32 L0 42 L-23 34 Q-65 24 -72 -4 L-86 -10 L-78 -20 L-89 -26 L-75 -35 L-82 -49Z',
    hair,
    4,
  )
  path(
    c,
    'M-65 -59 Q-57 -86 -21 -90 L-21 -97 L-1 -91 L18 -102 L15 -92 Q45 -95 61 -66 Q29 -87 2 -71 Q-27 -87 -65 -59',
    '#ffbf65',
  )
  path(
    c,
    'M0 -51 Q-22 -89 -63 -63 L-55 -61 L-75 -50 L-65 -49 L-80 -35 L-65 -36 L-76 -19 L-63 -21 L-70 -8 L-57 -9 Q-47 26 -9 27 L0 34 L13 28 Q52 20 59 -8 L71 -7 L64 -21 L78 -19 L68 -35 L81 -34 L66 -49 L76 -48 L54 -60 L66 -64 Q35 -88 0 -51',
    fringe,
    2.4,
    '#633029',
  )
  path(c, 'M0 -55 C-43 -97 -77 -40 -44 -17 Q-43 21 0 25 Q43 21 44 -17 C77 -40 43 -97 0 -55', '#f36b61', 3)
  oval(c, 0, -2, 39, 25, chewing ? '#ffb183' : '#ff9879')
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side, 1)
    oval(c, 41, -20, 12, 6, '#ed5152')
    if (sleeping || chewing || Math.sin(3 * t + m.slot) > 0.994) {
      path(c, chewing ? 'M10 -33 Q23 -51 37 -35' : 'M10 -41 Q21 -30 36 -40', '', 4)
    } else {
      oval(c, 23, -39, 16, 17, '#fff9df', 3)
      oval(c, 20, -38, 11, 14, '#8c451c', 2)
      oval(c, 19, -39, 8, 10, ink)
      oval(c, 16, -45, 4, 4, 'white')
      oval(c, 23, -33, 2.5, 2.5, '#ffc84f')
    }
    path(c, upset || m.kind === 'grumpy' ? 'M4 -47 L41 -63' : 'M11 -59 Q22 -70 36 -60', '', 5)
    oval(c, 5, -18, 3.5, 2.5, '#823b32', 0, ink, -0.48)
    c.restore()
  }
  if (open) {
    oval(c, 0, 1, 25, 18, '#530f28', 3)
    oval(c, 0, 9, 15, 7, '#ff6774')
    path(c, 'M-17 -10 Q0 -20 17 -10 Q0 -4 -17 -10', cream)
  } else {
    path(c, upset ? 'M-14 8 Q0 -4 14 8' : chewing ? 'M-8 4 Q0 9 8 4' : 'M-17 1 Q0 16 17 1', '', 3.5)
    if (chewing) for (const s of [-1, 1]) oval(c, s * 29, 0, 13 + Math.sin(t * 29) * 2, 12, '#ffbd91')
  }
  if (special) path(c, 'M-30 -95 L-39 -128 L-14 -116 L0 -139 L14 -116 L39 -128 L30 -95Z', gold, 4)
  if (m.kind === 'ninja' || m.slot === 9) {
    path(c, 'M-58 -83 Q0 -105 58 -83 L63 -66 Q0 -84 -63 -66Z', m.slot === 9 ? cream : navy, 3)
    oval(c, 0, -84, 8, 8, '#e33a29')
  }
  if (sleeping) label(c, 'Z z', 62, -97, 24, cream, 5)
  if (upset) label(c, '怒', 65, -80, 38, '#ff3037', 6, cream)
}
function monkey(c: Brush, m: Visitor, t: number): void {
  const age = t - m.born
  const chew = t - m.fed < 0.58
  const angry = t - m.angry < 0.54
  const open = m.targets.some((a) => a.x === m.x)
  c.save()
  c.translate(m.x, m.y)
  const scale = m.size * Math.min(1, Math.max(0.01, age / 0.3), Math.max(0.01, 1 - (age - m.life - 0.32) / 0.3))
  c.scale(scale, scale)
  const fur = m.kind === 'gold' ? '#ffb513' : m.kind === 'ninja' ? '#5d5060' : '#aa572c'
  oval(c, 0, 118, 92, 12, '#3c172857')

  for (const s of [-1, 1]) {
    oval(c, 56 * s, 80, 34, 34, fur, 4)
    oval(c, 59 * s, 104, 28, 16, '#ed8962', 4)
    for (let i = -1; i < 2; i++) oval(c, 59 * s + i * 11, 96, 5, 7, '#ffc198', 1.5)
  }
  const belly = m.kind === 'greedy' ? m.meal * 6 : 0
  oval(c, 0, 56, 58 + belly, 59, fur, 4)
  oval(c, 0, 65, 41 + belly, 42, '#ffd59c', 2)
  path(c, 'M-28 69 Q0 100 28 69 Q25 104 0 107 Q-22 102 -28 69', '#e9a767')
  for (const s of [-1, 1]) {
    const raised = m.targets.some((a) => (a.x - m.x) * s > 0)
    c.save()
    c.scale(s, 1)
    const arm = raised ? 'M47 40 Q74 86 98 40' : chew ? 'M48 42 Q86 81 31 19' : 'M47 38 Q72 42 43 87'
    path(c, arm, '', 33)
    path(c, arm, '', 25, fur)
    if (!raised) oval(c, chew ? 32 : 43, chew ? 17 : 87, 17, 14, '#ff9d76', 3)
    c.restore()
    if (raised) palm(c, s)
  }
  c.save()
  c.rotate(angry ? 0.12 * Math.sin(t * 42) : chew ? 0.08 * Math.sin(t * 27) : 0.04 * Math.sin(t * 2 + m.slot))
  face(c, m, t, open, chew, angry)
  c.restore()
  c.restore()
  if (m.slot === 9) return
  for (const a of m.targets) ring(c, a.x, a.y, a.radius, a.points, t)
}
function ring(c: Brush, x: number, y: number, r: number, points: number, t: number): void {
  const hue = points >= 35 ? '#fff388' : '#fff'
  oval(c, x, y, r, r, '#fff2', 7, '#552016a8')
  oval(c, x, y, r, r, 'transparent', 4, gold)
  c.save()
  c.setLineDash([8, 12])
  c.lineDashOffset = t * -25
  oval(c, x, y, r + 6, r + 6, 'transparent', 2, hue)
  c.restore()
  box(c, x - 22, y + r - 7, 44, 23, 9, navy, 2, gold)
  label(c, String(points), x, y + r + 5, 17, hue)
}
function stage(c: Brush, g: Match, bg: HTMLImageElement): void {
  c.fillStyle = '#89d6ed'
  c.fillRect(0, 0, 1440, 810)
  if (bg.naturalWidth) c.drawImage(bg, 0, 0, 1440, 810)
  if (!g.boss)
    for (const m of g.troop) {
      if (m.kind !== 'ninja') continue
      c.save()
      c.translate(m.x, m.y)
      path(c, 'M-94 -600 L-64 73 Q0 139 64 73 L94 -600', '', 8, '#79512f')
      c.restore()
    }
  for (let i = 0; i < 8; i++) {
    const { x, y } = perch(i)
    for (const s of [-1, 1]) {
      const pole = x + s * 102
      box(c, pole - 10, y + 139, 20, 72, 4, '#744025', 3)
      box(c, pole - 8, y + 149, 5, 58, 2, '#b2713c')
      for (let j = 0; j < 3; j++) box(c, pole - 14, y + 149 + j * 7, 28, 7, 3, '#ffcf71', 1.5)
    }
    box(c, x - 139, y + 114, 278, 35, 10, '#864321', 4)
    box(c, x - 139, y + 110, 278, 19, 8, '#e79c48', 3)
    box(c, x - 135, y + 113, 270, 5, 2, '#ffdf88')
    for (let j = 0; j < 4; j++) box(c, x - 120 + j * 62, y + 134 + (j % 2) * 6, 45, 3, 2, '#53221d')
  }
  for (const x of [15, 1425]) {
    box(c, x - 16, 0, 32, 810, 0, '#733922', 4)
    box(c, x - 12, 0, 9, 810, 0, '#ce7841')
    for (let j = 0; j < 810; j += 61) {
      c.beginPath()
      c.moveTo(x, j)
      c.lineTo(x === 15 ? 70 : 1370, j + 32)
      c.lineTo(x, j + 61)
      c.strokeStyle = '#1a2239a8'
      c.lineWidth = 5
      c.stroke()
    }
  }
  for (let j = 0; j < 12; j++) {
    c.save()
    c.translate((j * 277 + g.t * 47) % 1500, (j * 181 + g.t * 39) % 810)
    c.rotate(g.t + j)
    path(c, 'M0 7 L-9 2 L-5 0 L-9 -6 L-3 -4 L0 -12 L3 -4 L9 -6 L5 0 L9 2Z', j % 2 ? '#f26425' : '#e7301d')
    c.restore()
  }
}
function events(c: Brush, g: Match): void {
  const b = g.boss
  if (b) {
    c.fillStyle = '#1c173260'
    c.fillRect(0, 0, 1440, 810)
    monkey(
      c,
      {
        ...b,
        slot: 9,
        kind: 'greedy',
        life: 100,
        born: -1,
        meal: 3,
        side: 1,
        size: 2.85,
        angry: -2,
        fed: b.happy ? g.t : -2,
        targets: b.happy ? [] : [{ ...b, radius: 78, points: 10 }],
      },
      g.t,
    )
    if (!b.happy && g.t - b.start > 0.6) ring(c, b.x, b.y, 78, 10, g.t)
    box(c, 449, 106, 542, 55, 19, navy, 3, gold)
    label(
      c,
      b.happy
        ? 'BIG DAVE IS FULL!'
        : 'BIG DAVE   ' + (b.counts[0] + b.counts[1]) + ' / ' + b.goal + '     ' + Math.ceil(b.end - g.t) + 's',
      720,
      135,
      25,
      gold,
    )
    label(c, String(b.counts[0]), 488, 135, 28, teams[0])
    label(c, String(b.counts[1]), 952, 135, 28, teams[1])
  } else if (warning(g)) {
    label(c, '⚠   BIG DAVE APPROACHES   ⚠', 720, 404, 42, gold, 11)
  }
}
function cannon(c: Brush, g: Match, i: number): void {
  const p = g.players[i],
    color = teams[i]
  const x = i ? 1360 : 80
  c.save()
  c.translate(x, 818)
  c.rotate(muzzle(i, p).angle)
  c.scale(1, 1.12)
  c.translate(0, Math.max(0, 0.14 - (g.t - (g.shots.filter((s) => s.player === i).at(-1)?.start ?? -1))) * 100)
  box(c, -41, -159, 82, 153, 12, navy, 5, ink)
  box(c, -34, -146, 68, 82, 11, color)
  box(c, -23, -142, 11, 78, 5, '#ffffffa8')
  box(c, -49, -167, 98, 30, 8, navy, 4, ink)
  box(c, -43, -162, 86, 11, 4, color)
  oval(c, 0, -52, 50, 43, navy, 5, ink)
  oval(c, 0, -52, 36, 31, color, 4, ink)
  path(c, 'M0 -71 L5 -58 L20 -58 L8 -48 L12 -33 L0 -42 L-12 -33 L-8 -48 L-20 -58 L-5 -58Z', navy)
  c.restore()
  const cx = i ? 1108 : 332
  const done = g.mode === 'Accuracy' && p.shots >= accuracyShots
  const remaining = Math.max(0, p.ready - g.t)
  const fill = 1 - (remaining * 1000) / g.rules.interval
  box(c, cx - 155, 712, 310, 72, 18, navy, 3, color)
  label(c, i ? 'Enter' : 'Space', cx - 88, 737, 21, color)
  const status =
    g.mode === 'Accuracy'
      ? p.shots + ' / ' + accuracyShots + ' shots'
      : p.hits + (p.hits === 1 ? ' feed' : ' feeds')
  label(c, status, cx + 62, 737, 19, cream)
  box(c, cx - 128, 758, 256, 9, 5, '#384967')
  if (!done && fill > 0) box(c, cx - 128, 758, 256 * fill, 9, 5, color)
  if (p.problem) {
    if (p.problem === 'Clinger') {
      monkey(
        c,
        {
          slot: 9,
          x,
          y: 664,
          kind: 'baby',
          size: 0.67,
          born: -1,
          life: 1e6,
          meal: 0,
          side: 1,
          angry: -2,
          fed: -2,
          targets: [],
        },
        g.t,
      )
    }
    const notice =
      p.problem === 'Clinger' ? 'Tap fire ×' + p.shakes : p.problem + '  ' + Math.ceil(p.clear - g.t) + 's'
    label(c, notice, cx, 678, 23, gold, 7)
  }
}
function reticle(c: Brush, g: Match, i: number): void {
  const p = g.players[i],
    color = teams[i]
  c.save()
  c.translate(p.x, p.y)
  if (p.problem === 'Splat') {
    for (let j = 0; j < 12; j++) oval(c, Math.cos(j * 2.4) * 46, Math.sin(j * 2.4) * 42 + 12, 16, 21, '#683518ad')
  }
  const r = i ? 25 : 21
  if (p.streak >= 3) {
    c.save()
    c.setLineDash([10, 10])
    c.lineDashOffset = -g.t * 60
    oval(c, 0, 0, 39, 39, 'transparent', 4, gold)
    c.restore()
  }
  for (const k of [0, 1]) {
    const stroke = k ? color : navy
    oval(c, 0, 0, r, r, 'transparent', k ? 4 : 9, stroke)
    for (let j = 0; j < 4; j++) {
      path(c, 'M0 -13 L0 -35', '', k ? 4 : 9, stroke)
      c.rotate(Math.PI / 2)
    }
  }
  oval(c, 0, 0, 4, 4, cream, 2, navy)
  label(c, 'P' + (i + 1), i ? 37 : -37, -31, 17, color, 5)
  c.restore()
}
function fruit(c: Brush, g: Match): void {
  for (const shot of g.shots) {
    const a = ((g.t - shot.start) * 1000) / g.rules.flight
    const { x: x0, y: y0 } = shot.from
    const color = teams[shot.player]
    if (a < 1) {
      c.save()
      const trail = Math.max(0, a - 0.23)
      const x = x0 + (shot.x - x0) * a,
        y = y0 + (shot.y - y0) * a - 335 * a * (1 - a)
      c.beginPath()
      c.moveTo(x0 + (shot.x - x0) * trail, y0 + (shot.y - y0) * trail - 335 * trail * (1 - trail))
      c.lineTo(x, y)
      c.strokeStyle = color
      c.lineWidth = 9
      c.stroke()
      c.translate(x, y)
      c.rotate(a * 6)
      oval(c, 0, 0, 21, 21, color, 2, cream)
      oval(c, 0, 0, 16, 15, '#ff3832', 2)
      oval(c, -6, -4, 4, 6, cream)
      oval(c, 5, -15, 9, 5, '#93dc55', 2, ink, -0.45)
      c.restore()
    } else {
      const age = (g.t - shot.start - g.rules.flight / 1000) / 0.22
      for (let j = 0; j < 10; j++) {
        const r = age * (shot.hit ? 74 : 30)
        oval(
          c,
          shot.x + r * Math.sin((j * tau) / 10),
          shot.y + r * Math.cos((j * tau) / 10),
          Math.max(0.1, 6 - age * 6),
          4,
          j % 2 ? color : gold,
        )
      }
    }
  }
  for (const pop of g.popups) {
    const age = g.t - pop.at
    if (age < 0) continue
    c.globalAlpha = Math.min(1, (0.85 - age) * 3)
    label(c, pop.label, pop.x, pop.y - 42 - age * 80, 34, teams[pop.player] ?? gold, 8)
    c.globalAlpha = 1
  }
}
/** Paint a 1440 × 810 shared playfield, including both HUDs. */
export function paint(c: Brush, g: Match, bg: HTMLImageElement): void {
  c.lineJoin = c.lineCap = 'round'
  stage(c, g, bg)
  if (!g.boss) for (const m of g.troop) monkey(c, m, g.t)
  events(c, g)
  for (const i of [0, 1]) {
    cannon(c, g, i)
    const p = g.players[i],
      x = i ? 1077 : 363,
      color = teams[i]
    box(c, x - 238, 18, 476, 72, 17, navy, 4, color)
    box(c, x - 222, 31, 68, 46, 11, color)
    label(c, 'P' + (i + 1), x - 188, 55, 28, navy)
    label(c, String(p.score).padStart(5, '0'), x - 49, 56, 42, cream)
    label(c, p.streak + ' HIT   ×' + multiplier(g, p.streak), x + 133, 55, 21, p.streak >= 3 ? gold : color)
  }
  box(c, 617, 12, 206, 85, 21, navy, 4, gold)
  const coop = g.mode === 'Co-op'
  const title = coop
    ? 'RAGE  ' + Math.min(100, g.rage) + '%'
    : g.mode === 'Accuracy'
      ? 'ACCURACY'
      : frenzy(g)
        ? 'FINAL FRENZY'
        : 'VERSUS'
  label(c, title, 720, 35, 18, gold)
  label(
    c,
    g.mode === 'Accuracy'
      ? accuracyShots + ' shots'
      : clock(coop ? g.t : Math.ceil(Math.max(0, g.rules.duration - g.t))),
    720,
    70,
    34,
  )
  box(c, 536, 722, 368, 54, 20, navy)
  label(
    c,
    g.boss
      ? 'Feed Dave together!'
      : frenzy(g)
        ? 'Double points!'
        : coop
          ? 'Wave ' + (1 + Math.floor(g.t / 30)) + '   •   Keep rage below 100%'
          : 'Aim for the gold rings',
    720,
    750,
    19,
    gold,
  )
  fruit(c, g)
  for (const i of [0, 1]) reticle(c, g, i)
}
