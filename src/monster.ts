import * as THREE from 'three'
import { ball, EXIT, heel, IMPACT, LIFT, toes, WAVE_DURATION, waveRadius } from './stomp'
import { randomSequence } from './layout'

// Build the whole leg as one faceted mesh. Each row is a horizontal section
// [height, centre Z, X radius, Z radius, colour up to the next section].
type Section = [number, number, number, number, string]
function monsterLeg() {
  const positions: number[] = [], colors: number[] = []
  const green = '#268669', jade = '#39aa79', light = '#79cd75', dark = '#155451'
  const sole = '#184343', gold = '#f4a836', ivory = '#fff2c5'
  function loft(x: number, rows: Section[], sides = 12) {
    const point = ([y, z, rx, rz]: Section, i: number) => {
      const a = (i + .5) * Math.PI * 2 / sides
      return [x + rx * Math.sin(a), y, z + rz * Math.cos(a)]
    }
    for (let j = 1; j < rows.length; j++) {
      const lower = rows[j - 1], upper = rows[j]
      const c = new THREE.Color(lower[4])
      for (let i = 0; i < sides; i++) {
        const a = point(lower, i), b = point(lower, i + 1)
        const d = point(upper, i), e = point(upper, i + 1)
        positions.push(...a, ...b, ...d, ...b, ...e, ...d)
        for (let k = 0; k < 6; k++) colors.push(c.r, c.g, c.b)
      }
    }
  }

  for (const pad of [heel, ball, ...toes]) {
    const { x, z, rx, rz } = pad
    const h = toes.includes(pad) ? 2.7 : 4.7
    loft(x, [
      [0, z, 0, 0, sole], [0, z, rx * .88, rz * .88, sole],
      [.55, z, rx, rz, dark], [1, z, rx, rz, green],
      [h * .76, z - .2, rx * .9, rz * .93, jade],
      [h, z - .65, rx * .56, rz * .56, jade], [h + .1, z - .7, 0, 0, jade],
    ])
  }
  for (const { x, z } of toes) {
    // Curved talons and the raised scales over each knuckle.
    loft(x, [
      [.09, z + 4.5, 0, 0, '#dda965'], [.8, z + 3.35, 1, 1.35, ivory],
      [1.65, z + 2.32, 1.4, 1.44, ivory], [2.26, z + 1.7, .84, .72, ivory],
      [2.3, z + 1.5, 0, 0, ivory],
    ], 8)
    loft(x, [[2.14, z, 1.68, 1.42, green], [2.84, z, 1.22, 1.07, light],
      [3.08, z - .28, .65, .62, light], [3.1, z - .3, 0, 0, light]], 8)
  }
  loft(0, [
    [1, -2.3, 5, 4.75, green], [4.6, -2.6, 4.5, 4.55, jade],
    [6, -2.8, 3.97, 4, dark], [6.4, -2.8, 4, 4, green],
    [8.4, -3, 4.15, 4.25, green], [14, -4.2, 5.65, 5.6, jade],
    [20, -6, 6.3, 6.5, green], [46, -12, 7, 7, green],
  ])
  for (let i = 0; i < 6; i++) {
    const y = 4 + i * 2.6
    loft(0, [[y, 1.15, 1.5, .9, dark], [y + .6, 1.26, 2.15, 1, light],
      [y + 2.25, .88, 2.35, 1.05, jade], [y + 2.55, .4, 1.2, .4, jade]], 8)
    for (const sign of [-1, 1]) {
      const x = sign * (3.8 + i * .38)
      const z = -3.2 - i * .5
      loft(x, [[y + .7, z, 1.52, 1.7, dark], [y + 2, z, 1.84, 1.94, green],
        [y + 3.2, z, 1.14, 1.5, light], [y + 3.45, z, 0, 0, light]], 7)
      if (i % 2 === 0) {
        loft(x, [[y + 1.9, z - .6, 1.64, 1.6, gold], [y + 3.5, z - 1.9, 1.14, 1.2, '#ffdc73'],
          [y + 5.9, z - 4.6, 0, 0, gold]], 7)
      }
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  const leg = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }))
  leg.castShadow = leg.receiveShadow = true
  return leg
}

export class Monster {
  private root = new THREE.Group()
  private leg = monsterLeg()
  private shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 36),
    new THREE.MeshBasicMaterial({ color: '#11152d', transparent: true, depthWrite: false }))
  private wave = new THREE.Mesh(new THREE.RingGeometry(.965, 1, 48),
    new THREE.MeshBasicMaterial({ color: '#fff1be', transparent: true, depthWrite: false }))
  private dust = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1),
    new THREE.MeshLambertMaterial({ color: '#e1cfad', flatShading: true }), 36)
  private puff = new THREE.Object3D()

  constructor(scene: THREE.Scene) {
    this.shadow.rotation.x = this.wave.rotation.x = -Math.PI / 2
    this.shadow.position.y = .045
    this.wave.position.y = .075
    this.dust.frustumCulled = false
    scene.add(this.root)
    this.root.add(this.leg, this.shadow, this.wave, this.dust)
  }

  draw(time: number, origin = { x: 0, z: 0 }): void {
    this.root.position.set(origin.x, 0, origin.z)
    this.leg.visible = this.shadow.visible = time < EXIT
    this.wave.visible = this.dust.visible = time >= IMPACT && time < IMPACT + WAVE_DURATION
    if (!this.leg.visible) return

    const height = time < IMPACT ? 1 - (time / IMPACT) ** 2
      : time < LIFT ? 0 : ((time - LIFT) / (EXIT - LIFT)) ** 1.55
    const squash = Math.max(0, 1 - Math.abs(time - IMPACT - .08) / .08)
    this.leg.position.y = height * 52
    this.leg.scale.y = 1 - .085 * squash
    this.leg.rotation.x = -.16 * height
    this.shadow.scale.set(7 - height, 9 - height, 1)
    this.shadow.material.opacity = .48 * (1 - height * .8)
    if (!this.wave.visible) return

    const t = (time - IMPACT) / WAVE_DURATION
    this.wave.scale.setScalar(waveRadius(time))
    this.wave.material.opacity = .86 * (1 - t ** 2)
    const random = randomSequence(51)
    for (let i = 0; i < this.dust.count; i++) {
      const angle = (i + random() * .65) * 2 * Math.PI / this.dust.count
      const r = 5.6 + t * (4 + random() * 5)
      const size = (.5 + random() * .8) * Math.sin(Math.PI * t)
      this.puff.position.set(Math.sin(angle) * r, size * (.6 + random()), Math.cos(angle) * (r + 1.5))
      this.puff.scale.set(size * 1.5, size, size)
      this.puff.rotation.set(t * 4, angle, i)
      this.puff.updateMatrix()
      this.dust.setMatrixAt(i, this.puff.matrix)
    }
    this.dust.instanceMatrix.needsUpdate = true
  }
}
