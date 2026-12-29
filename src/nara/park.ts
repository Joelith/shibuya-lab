import * as THREE from 'three'
import { randomSequence } from '../layout'
import { park, type Match } from './match'

const cream = '#fff5d6', ink = '#271d28', red = '#e24621'
const sides = [-1, 1]
const coats = ['#cb7435', '#b96131', '#d58642', '#a95125']
const colours = ['#ff3048', '#1474ff']

// Group parts by geometry, keeping the number of draw calls independent of herd size.
class Shapes {
  private base = new THREE.Object3D()
  private part = new THREE.Object3D()
  private matrix = new THREE.Matrix4()
  private paint = new THREE.Color()
  private boxes: THREE.InstancedMesh
  private rounds: THREE.InstancedMesh

  constructor(scene: THREE.Scene, capacity: number) {
    const material = new THREE.MeshLambertMaterial()
    this.boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(), material, capacity)
    this.rounds = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.5), material, capacity)
    for (const mesh of [this.boxes, this.rounds]) {
      mesh.castShadow = mesh.receiveShadow = true
      mesh.frustumCulled = false
      scene.add(mesh)
    }
    this.clear()
  }

  clear() {
    this.boxes.count = this.rounds.count = 0
  }

  place(x: number, z: number, angle = 0, scale = 1) {
    this.base.position.set(x, 0, z)
    this.base.rotation.y = angle
    this.base.scale.setScalar(scale)
    this.base.updateMatrix()
  }

  add(x: number, y: number, z: number, w: number, h: number, depth: number, color: string,
    pitch = 0, roll = 0, round = false) {
    const mesh = round ? this.rounds : this.boxes
    this.part.position.set(x, y, z)
    this.part.scale.set(w, h, depth)
    this.part.rotation.set(pitch, 0, roll)
    this.part.updateMatrix()
    mesh.setMatrixAt(mesh.count, this.matrix.multiplyMatrices(this.base.matrix, this.part.matrix))
    mesh.setColorAt(mesh.count++, this.paint.set(color))
  }

  finish() {
    for (const mesh of [this.boxes, this.rounds]) {
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }
}

function gate(b: Shapes) {
  b.place(0, -11.6)
  for (const side of sides) {
    b.add(side * 2.15, 2.45, 0, .49, 4.9, .49, red, 0, side * .04)
    b.add(side * 2.24, .48, 0, .62, .96, .62, ink)
    b.add(side * 2.24, .1, 0, .9, .2, .9, '#7d7772')
    b.add(side * 3.25, 5.08, 0, 1.2, .36, .77, ink, 0, side * .14)
    b.add(side * 3.25, 4.81, 0, 1.1, .2, .54, red, 0, side * .14)
    b.add(side, 3.32, 0, 2.03, .08, .1, '#e4a352', 0, side * .14)
    for (const n of [.45, 1.27]) b.add(side * n, 3.03 + n * .14, 0, .13, .37, .1, cream, 0, .22)
  }
  b.add(0, 3.8, 0, 6.4, .32, .34, red)
  b.add(0, 4.65, 0, 5.6, .55, .55, red)
  b.add(0, 5, 0, 5.6, .36, .77, ink)
  b.add(0, 4.2, .24, .68, .99, .14, '#eda431')
  b.add(0, 4.2, .34, .55, .85, .1, ink)
}

function garden(scene: THREE.Scene) {
  const b = new Shapes(scene, 2500)
  const random = randomSequence(4711)
  b.add(0, -.2, 0, 170, .38, 170, '#99b659')
  b.add(0, -.1, 0, 30, .2, 20, '#bbce6a')
  for (let i = 0; i < 17; i++) {
    b.add(0, .01, -16 + i * 2, 3.4 + random() * .25, .02, 1.96, '#d8c788')
  }
  for (let i = 0; i < 680; i++) {
    const x = random() * 42 - 21, z = random() * 28 - 14
    b.place(x, z, random() * Math.PI)
    const leaf = Math.abs(x) > 11 || Math.abs(z) > 7
    b.add(0, .034, 0, .09 + random() * .16, .02, .1, leaf ? (i % 2 ? '#f08a37' : '#ffdd62') : '#e0df83')
    if (i % 4 === 0 && Math.abs(x) > 2) {
      for (const s of sides) b.add(.05 * s, .071, 0, .05, .15, .06, '#8bae43', 0, -s * .45)
    }
  }
  for (const side of sides) {
    for (const end of [true, false]) {
      const length = end ? 15 : 10
      b.place(end ? 0 : 15.2 * side, end ? 10.35 * side : 0, end ? 0 : Math.PI / 2)
      for (let i = -length; i <= length; i += 1) {
        if (end && Math.abs(i) < 2) continue
        b.add(i, .34, 0, 1.01, .13, .15, '#935338')
        if (i % 2 === 0) {
          b.add(i, .38, 0, .22, .76, .22, '#683d34')
          b.add(i, .78, 0, .27, .09, .27, '#372e35')
        }
      }
    }
    for (const x of [3.8, 10.2]) {
      b.place(side * x, -10.9)
      b.add(0, .68, 0, .32, 1.36, .32, '#89877a')
      b.add(0, .17, 0, .86, .34, .86, '#6e7169')
      b.add(0, 1.29, 0, .91, .19, .91, '#666761')
      b.add(0, 1.64, 0, .62, .59, .62, '#ffdc73')
      b.add(0, 2, 0, 1.18, .18, 1.18, '#56575b')
      b.add(0, 2.18, 0, .73, .26, .73, '#818075')
      b.add(0, 2.49, 0, .3, .42, .3, '#595461', 0, 0, true)
    }
    for (let i = 0; i < 34; i++) {
      const x = i < 9 ? side * (5.6 + i * 3.5) : side * (18.5 + random() * 3)
      const z = i < 9 ? -14.5 : i * 1.8 - 30
      const shade = ['#ef652b', '#ffad2b', '#c63b24', '#587b49'][i % 4]
      b.place(x, z, random() * 6, .82 + random() * .35)
      b.add(0, 2, 0, .56, 4, .59, '#633629')
      b.add(0, 4, 0, 5.7, 4.9, 5, shade, 0, .25, true)
      for (const s of sides) {
        b.add(s * 1.4, 3.5, 0, 3.6, 3, 4.2, shade, 0, -.4 * s, true)
      }
    }
    for (let i = 0; i < 80; i++) {
      const x = i < 20 ? 3.3 + random() * 14 : 16.5 + random() * 2.5
      const z = i < 20 ? -12 : random() * 26 - 12
      b.place(side * x, z, random() * 4)
      b.add(0, .57, 0, 2.6, 1.9, 2.5, i % 2 ? '#72973a' : '#486f38', 0, .4, true)
    }
  }
  gate(b)
  b.finish()
}

function drawDeer(b: Shapes, herd: Match['deer']) {
  herd.forEach(({ x, z, angle, stride, alert }, i) => {
    b.place(x, z, angle, .95 + i % 3 * .05)
    const coat = coats[i % coats.length]
    const swing = Math.sin(stride) * (alert ? .6 : .24)
    const lift = .09 * Math.abs(swing)
    b.add(0, .81 + lift, 0, .64, .71, 1.27, coat, 0, 0, true)
    b.add(0, .88, -.55, .31, .37, .38, cream, -.4, 0, true)
    b.add(0, 1.11 + lift, .41, .39, .75, .41, coat, .31)
    b.add(0, 1.46 + lift, .63, .61, .61, .72, coat, 0, 0, true)
    b.add(0, 1.38 + lift, .95, .36, .26, .29, cream)
    b.add(0, 1.46 + lift, 1.09, .21, .16, .13, ink)
    for (const s of sides) {
      for (const end of sides) {
        const leg = s * end * swing
        b.add(s * .17, .39, end * .32 - .27 * Math.sin(leg), .13, .66, .14, '#703924', leg)
        b.add(s * .17, .12, end * .32 - .53 * Math.sin(leg), .15, .18, .17, ink, leg)
        b.add(s * .18, 1.04 + lift, end * .22, .128, .108, .128, cream, 0, 0, true)
      }
      b.add(s * .235, 1.49 + lift, .79, .095, .134, .1, ink)
      b.add(s * .32, 1.65 + lift, .58, .19, .39, .18, coat, -.6, -.9 * s, true)
      if (i % 3 !== 1) {
        b.add(s * .19, 1.84 + lift, .47, .076, .6, .076, '#51302b', -.56, -.29 * s)
        b.add(s * .28, 1.97 + lift, .48, .07, .32, .07, '#51302b', .61, -.42 * s)
      }
    }
  })
}

function drawRunner(b: Shapes, player: Match['players'][number], index: number) {
  const { x, z, angle, stride } = player
  b.place(x, z, angle, 1.12)
  const shirt = colours[index], skin = '#ffc48c'
  const swing = Math.sin(stride) * .63
  const y = .12 * Math.abs(swing)
  b.add(0, .93 + y, 0, .72, .73, .57, shirt)
  b.add(0, 1.54 + y, 0, .71, .64, .67, skin)
  b.add(0, 1.64 + y, -.24, .74, .56, .32, ink)
  b.add(0, 1.91 + y, 0, .86, .36, .81, shirt)
  b.add(0, 1.78 + y, .42, .83, .09, .39, shirt)
  b.add(0, 2.09 + y, 0, .21, .09, .2, cream)
  for (const s of sides) {
    const leg = s * swing
    b.add(s * .17, 1.51 + y, .34, .076, .13, .05, ink)
    b.add(s * .17, .43, -.26 * Math.sin(leg), .28, .6, .28, '#233556', leg)
    b.add(s * .17, .14 + y, .05 - .5 * Math.sin(leg), .29, .19, .45, cream, leg)
    b.add(s * .45, 1 + y, .14 * Math.sin(leg), .21, .46, .26, shirt, -leg)
    b.add(s * .45, .74 + y, .38 * Math.sin(leg), .21, .23, .24, skin, -leg)
  }
}

/** Fixed, screen-aligned camera frames the whole playable lawn at any aspect ratio. */
export class ParkView {
  private scene = new THREE.Scene()
  private camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 160)
  private renderer = new THREE.WebGLRenderer({ antialias: true })
  private herd = new Shapes(this.scene, 2000)
  private lastMatch?: Match
  private observer = new ResizeObserver(() => {
    this.resize()
    if (this.lastMatch) this.draw(this.lastMatch)
  })
  private rings = colours.map(color => new THREE.Mesh(
    new THREE.RingGeometry(.8, .98, 40), new THREE.MeshBasicMaterial({ color })
  ))
  private projected = new THREE.Vector3()

  /** Mount the renderer and keep the player markers aligned with the camera. */
  constructor(private container: HTMLElement, private markers: HTMLElement[]) {
    const sun = new THREE.DirectionalLight('#fff1d8', 2.15)
    sun.position.set(-16, 26, 9)
    sun.castShadow = true
    Object.assign(sun.shadow.camera, { left: -23, right: 23, top: 23, bottom: -23, near: .1, far: 75 })
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.normalBias = .025
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.scene.add(sun, new THREE.HemisphereLight('#fff8e8', '#ead8ff', 1.92))
    this.scene.background = new THREE.Color('#99b659')
    garden(this.scene)
    for (const ring of this.rings) {
      ring.rotation.x = -Math.PI / 2
      this.scene.add(ring)
    }
    this.camera.position.set(0, 47, 36)
    this.camera.lookAt(0, 0, 0)
    this.camera.updateMatrixWorld()
    this.renderer.domElement.setAttribute('aria-label', 'Nara Park deer chase')
    container.appendChild(this.renderer.domElement)
    this.resize()
    this.observer.observe(container)
  }

  private resize() {
    const { clientWidth: width, clientHeight: height } = this.container
    const scale = Math.max((park.x * 2 + 5) / Math.max(width, 1), (park.z * 2 + 4) / Math.max(height, 1))
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    this.renderer.setSize(width, height)
    this.camera.left = -width * scale / 2
    this.camera.right = width * scale / 2
    this.camera.top = height * scale / 2 + 1.8
    this.camera.bottom = -height * scale / 2 + 1.8
    this.camera.updateProjectionMatrix()
  }

  /** Render a single snapshot without advancing the game clock. */
  draw(match: Match): void {
    this.lastMatch = match
    this.herd.clear()
    drawDeer(this.herd, match.deer)
    match.players.forEach((player, i) => {
      drawRunner(this.herd, player, i)
      const ring = this.rings[i]
      ring.position.set(player.x, .065, player.z)
      ring.scale.setScalar(match.holder === i && match.protectedTicks ? 1.25 : 1)
      const pos = this.projected.set(player.x, 2.68, player.z).project(this.camera)
      const marker = this.markers[i]
      marker.style.left = (pos.x + 1) * 50 + '%'
      marker.style.top = (1 - pos.y) * 50 + '%'
    })
    this.herd.finish()
    this.renderer.render(this.scene, this.camera)
  }

  /** Release GPU buffers and the canvas on return to the selector. */
  dispose(): void {
    this.observer.disconnect()
    this.scene.traverse(obj => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose()
        obj.material.dispose()
        if (obj instanceof THREE.InstancedMesh) obj.dispose()
      }
      if (obj instanceof THREE.DirectionalLight) obj.shadow.dispose()
    })
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
