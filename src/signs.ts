import * as THREE from 'three'

const campaigns = [
  ['#f34a49', 'ネコ', 'NEKO MARKET', '#ffdb4a'],
  ['#2263d9', '宇宙', 'ORBIT   /   TOKYO', '#60e7ed'],
  ['#ffab20', 'ラーメン', 'RAMEN CLUB', '#f44243'],
  ['#ef458c', 'ポップ', 'POP!  109', '#ffe463'],
  ['#008f88', '渋谷', 'SHIBUYA STATION', '#aff47d'],
  ['#5634ab', '音楽', 'SOUND CITY', '#ff72ad'],
]

// Original artwork drawn once at startup. Billboard lettering uses local system fonts.
export function signMaterial(id: number, banner = false) {
  const [color, title, sub, accent] = campaigns[id % campaigns.length]
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = banner ? 128 : 512
  const c = canvas.getContext('2d')!
  c.fillStyle = color
  c.fillRect(0, 0, 768, canvas.height)
  const circle = (x: number, y: number, r: number, fill: string) => {
    c.fillStyle = fill
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }
  const text = (label: string, x: number, y: number, size: number, width: number, fill = '#fffdf2') => {
    c.fillStyle = fill
    c.font = '1000 ' + size + 'px "Hiragino Sans", "Arial Black", sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(label, x, y, width)
  }
  if (banner) {
    c.fillStyle = accent
    c.fillRect(0, 110, 768, 18)
    text(title + '   ' + sub, 384, 60, 71, 690)
  } else {
    circle(579, 305, 248, accent)
    for (let i = 0; i < 5; i++) text('✦', [80,322,394,686,355][i], [76,69,394,48,165][i], 55, 70)
    c.save()
    c.translate(557, 254)
    c.rotate(-.17)
    const ink = '#26243c'
    if (id % 3 === 0) {
      c.fillStyle = '#fff9df'
      c.beginPath()
      c.moveTo(-145, -25); c.lineTo(-123, -160); c.lineTo(-23, -83)
      c.lineTo(25, -83); c.lineTo(126, -160); c.lineTo(143, 0); c.fill()
      c.beginPath(); c.ellipse(0, 24, 153, 127, 0, 0, Math.PI * 2); c.fill()
      for (const side of [-1, 1]) {
        circle(61 * side, 5, 15, ink)
        circle(98 * side, 40, 17, '#ff9993')
      }
      text('ω', 0, 51, 74, 78, ink)
    } else if (id % 3 === 1) {
      circle(0, 0, 125, '#fffce0')
      c.lineWidth = 23
      c.strokeStyle = '#ff645e'
      c.beginPath(); c.ellipse(0, 0, 187, 42, -.24, 0, 2 * Math.PI); c.stroke()
      circle(-29, -59, 28, '#ffda6f')
      circle(137, -135, 25, '#fff')
    } else {
      text('≋', 0, -84, 176, 200, '#fff')
      c.fillStyle = '#fff'
      c.beginPath(); c.arc(0, 0, 147, 0, Math.PI); c.fill()
      c.fillRect(-60, 140, 120, 15)
      c.fillStyle = color
      c.fillRect(-132, 28, 264, 16)
    }
    c.restore()
    text(title, 183, 237, 143, 327)
    text(sub, 183, 336, 35, 300)
  }
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return new THREE.MeshBasicMaterial({ map })
}
