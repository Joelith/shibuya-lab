import { reaction, reactionDelay, reactionEntrance, reactionFade, reactionTime, type Game } from './game'

export const portraitUrls = {
  sensei: new URL('./sensei.webp', import.meta.url).href,
  archer: new URL('./archer.webp', import.meta.url).href,
  vendor: new URL('./vendor.webp', import.meta.url).href,
  crowd: new URL('./crowd.webp', import.meta.url).href,
}
type Cast = keyof typeof portraitUrls
export type Portraits = Partial<Record<Cast, HTMLImageElement>>
type Brush = CanvasRenderingContext2D
const colours = {
  sensei: ['#ffbe26', '#e54b10', '#5d0921'],
  archer: ['#9cfff0', '#089eaa', '#25115e'],
  vendor: ['#ffe761', '#e62974', '#490c68'],
  crowd: ['#aeeaff', '#2866d1', '#180844'],
}
const ink = '#130d26'
const tau = Math.PI * 2
const clamp = (x: number): number => Math.min(1, Math.max(0, x))

/** Sweeping beams travel behind the actors. Narrow streaks move independently of the light. */
function spotlight(c: Brush, who: Cast, t: number): void {
  const [light, mid, dark] = colours[who]
  c.save()
  c.translate(who === 'crowd' ? 720 : 407, 395)
  const glow = c.createRadialGradient(0, 0, 110, 0, 0, 1050)
  glow.addColorStop(0, '#fff')
  glow.addColorStop(0.26, light)
  glow.addColorStop(0.56, mid)
  glow.addColorStop(1, dark)
  c.fillStyle = glow
  c.fillRect(-750, -420, 1840, 850)
  c.rotate(t * 0.36)
  for (let i = 0; i < 38; i++) {
    c.rotate(tau / 38)
    const w = 18 + ((i * 37) % 90)
    c.fillStyle = i % 2 ? '#ffffff73' : '#fffcdd39'
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(1300, -w)
    c.lineTo(1300, w)
    c.fill()
    const d = 180 + ((t * 870 + i * 73) % 630)
    c.fillStyle = '#ffffffba'
    c.beginPath()
    c.moveTo(d, 0)
    c.lineTo(d + 320, 5)
    c.lineTo(d + 380, -4)
    c.fill()
  }
  c.restore()
}

function title(
  c: Brush,
  text: string,
  x: number,
  y: number,
  size: number,
  width: number,
  colour: string,
  angle: number,
): void {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.transform(1, 0, -0.12, 1, 0, 0)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = '900 ' + size + 'px Impact, "Arial Black", sans-serif'
  c.strokeStyle = ink
  c.lineWidth = 22
  c.strokeText(text, 0, 9, width)
  c.strokeStyle = '#fffbe4'
  c.lineWidth = 19
  c.strokeText(text, 0, 0, width)
  c.strokeStyle = ink
  c.lineWidth = 12
  c.strokeText(text, 0, 0, width)
  const grad = c.createLinearGradient(0, -size * 0.42, 0, size * 0.35)
  grad.addColorStop(0, '#fffeea')
  grad.addColorStop(0.53, colour)
  grad.addColorStop(1, colour)
  c.fillStyle = grad
  c.fillText(text, 0, 0, width)
  c.restore()
}

function sparks(c: Brush, who: Cast, t: number): void {
  // A burst of steel stars, a shower of blossom, or metallic festival confetti.
  for (let i = 0; i < 68; i++) {
    const u = t - (i % 9) * 0.031
    if (u < 0) continue
    const a = i * 2.4
    const r = 175 + u * (315 + ((i * 47) % 620))
    const x = 496 + Math.cos(a) * r,
      y = 357 + Math.sin(a) * r + u * u * 375
    if (x < -40 || y > 830 || y < -40 || (x < 650 && y < 505 && x > 150)) continue
    c.save()
    c.translate(x, y)
    c.rotate(a + u * (i % 2 ? 6 : -8))
    if (who === 'vendor') {
      c.fillStyle = ['#ffdf38', '#57fffa', '#ff83b4', '#fff'][i % 4]
      c.fillRect(-6, -14, 12 * Math.sin(17 * u + i), 28)
    } else if (who === 'archer' && i % 3) {
      c.beginPath()
      c.moveTo(0, 16)
      c.quadraticCurveTo(-22, -5, -4, -16)
      c.lineTo(0, -10)
      c.lineTo(5, -15)
      c.quadraticCurveTo(20, 0, 0, 16)
      c.fillStyle = i % 2 ? '#ffaac9' : '#ffeff4'
      c.fill()
    } else {
      const s = 9 + (i % 5) * 4
      c.beginPath()
      for (let j = 0; j < 8; j++) {
        const radius = j % 2 ? s * 0.28 : s
        c.lineTo(Math.cos((j * tau) / 8) * radius, Math.sin((j * tau) / 8) * radius)
      }
      c.closePath()
      c.fillStyle = i % 2 ? '#fff' : '#fff691'
      c.fill()
      if (i % 3 === 0) {
        c.strokeStyle = ink
        c.lineWidth = 2
        c.stroke()
      }
    }
    c.restore()
  }
}

function sobs(c: Brush, t: number): void {
  // Each pair of eyes sprays droplets on two separate ballistic arcs.
  for (const [x, y] of [
    [172, 389],
    [422, 431],
    [720, 326],
    [1018, 472],
    [1282, 402],
  ]) {
    for (let i = 0; i < 14; i++) {
      const side = i % 2 ? 1 : -1
      const u = (t + i * 0.091) % 0.64
      const speed = 330 + (i % 5) * 43
      const sx = x + side * (47 + u * speed)
      const sy = y - u * (355 + (i % 4) * 65) + u * u * 1350
      c.beginPath()
      c.ellipse(sx, sy, 6, 13, Math.atan2(-side * speed, 2700 * u - (355 + (i % 4) * 65)), 0, tau)
      c.fillStyle = '#68e6ff'
      c.fill()
      c.strokeStyle = 'white'
      c.lineWidth = 2
      c.stroke()
    }
  }
}

/** The first fraction of the impact stays unobstructed so the exact strike is visible. */
export function paintReaction(c: Brush, g: Game, portraits: Portraits): boolean {
  const who = reaction(g)
  if (!who) return false
  const image = portraits[who]
  if (!image?.naturalWidth) return false
  const t = g.elapsed - reactionDelay
  if (t < 0) return true
  const rise = 1 - (1 - clamp(t / reactionEntrance)) ** 3
  c.save()
  c.globalAlpha = clamp(t / 0.09) * clamp((reactionTime - g.elapsed) / reactionFade)
  spotlight(c, who, t)
  if (who === 'crowd') {
    c.save()
    c.translate(0, (1 - rise) * 590)
    c.drawImage(image, 0, 190, 1440, 576)
    sobs(c, t)
    c.restore()
    title(c, 'NOOOO!', 720, 189, 148, 810, '#65dbff', -0.045 + Math.sin(t * 33) * 0.018)
  } else {
    c.drawImage(image, -28 - (1 - rise) * 830, 97, 810, 810)
    sparks(c, who, t * 0.62)
    const slogan = { sensei: 'NINJA MASTER!', archer: 'PERFECT FORM!', vendor: 'JACKPOT!' }[who]
    const drag = 680 * (1 - clamp((t - 0.075) / (reactionEntrance - 0.075))) ** 3
    title(c, 'BULLSEYE!', 1080 + drag, 348, 155, 657, colours[who][0], -0.104)
    title(c, slogan, 1080 + drag, 500, 74, 566, '#fffbe4', -0.104)
  }
  c.restore()
  return true
}
