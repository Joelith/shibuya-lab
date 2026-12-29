import * as THREE from 'three'
import { ROAD, routes, STRIPE_WIDTH, randomSequence } from './layout'
import { signMaterial } from './signs'

export function buildCity(scene: THREE.Scene) {
  const random = randomSequence(109)
  const shape = new THREE.Object3D()
  const boxes = new THREE.BoxGeometry()
  const leaves = new THREE.DodecahedronGeometry(.5)
  const batches = new Map<THREE.BufferGeometry, { matrix: THREE.Matrix4, color: string }[]>()
  const paints = new Map<number, THREE.MeshBasicMaterial>()
  const plane = new THREE.PlaneGeometry()
  const red = new THREE.MeshBasicMaterial(), green = new THREE.MeshBasicMaterial()
  const ink = '#29364b', white = '#fff9ea', yellow = '#ffc43b'
  const sides = [-1, 1]

  function box(x: number, y: number, z: number, w: number, h: number, d: number, color: string, angle = 0, geo: THREE.BufferGeometry = boxes) {
    shape.position.set(x, y, z)
    shape.scale.set(w, h, d)
    shape.rotation.y = angle
    shape.updateMatrix()
    if (!batches.has(geo)) batches.set(geo, [])
    batches.get(geo)!.push({ matrix: shape.matrix.clone(), color })
  }

  box(0, -.36, 0, 160, .72, 160, '#51596b')
  for (const r of routes) {
    const n = r.dx * r.dz === 0 ? 13 : 19
    const spacing = (r.half * 2 - .45) / n
    for (let i = 0; i < n; i++) {
      const t = (i - (n - 1) / 2) * spacing
      box(r.x + r.dx * t, .012, r.z + r.dz * t, spacing * .58, .024, STRIPE_WIDTH, white, -Math.atan2(r.dz, r.dx))
    }
  }

  // Lanes, stop lines, painted arrows and taxis on each approach.
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2
    const sin = Math.sin(angle), cos = Math.cos(angle)
    const local = (x: number, y: number, z: number, w: number, h: number, d: number, color: string, yaw = 0) =>
      box(x * cos + z * sin, y, z * cos - x * sin, w, h, d, color, angle + yaw)
    local(4.85, .02, 17.7, 9.45, .04, .48, white)
    local(0, .02, 47, .18, .04, 59, yellow)
    for (const side of sides) {
      local(9.55 * side, .02, 48, .13, .04, 62, white)
      for (let j = 20; j < 76; j += 5) local(4.8 * side, .02, j, .14, .04, 2.7, white)
      const x = side * 2.35
      local(x, .02, 25, .24, .04, 3.5, white)
      for (const s of sides) local(x + s * .45, .02, 25 - side * 1.15, .25, .04, 1.5, white, s * side * .67)
    }
    for (let j = 0; j < 6; j++) {
      const x = j % 2 ? 7.15 : 2.4
      const z = 21.5 + Math.floor(j / 2) * 7 + random() * 2
      const paint = [yellow, '#f46a52', white, '#29af96', '#394e72', '#63bceb'][(i + j) % 6]
      local(x, .71, z, 2.08, .82, 4.5, paint)
      local(x, 1.36, z + .22, 1.86, .67, 2.55, '#324760')
      local(x, 1.74, z + .22, 1.96, .15, 2.62, paint)
      if (j % 2 === 0) local(x, 1.95, z + .2, .75, .3, .32, white)
      for (const s of sides) {
        local(x + s * .7, .8, z - 2.25, .48, .24, .09, '#fff5b6')
        local(x + s * .7, .8, z + 2.25, .48, .24, .09, '#ff3745')
        for (const end of sides) local(x + s, .38, z + end * 1.43, .23, .68, .74, '#243044')
      }
    }
  }

  function tree(x: number, z: number) {
    box(x, .28, z, 2.55, .45, 2.55, '#9b9393')
    box(x, .54, z, 2.33, .16, 2.33, '#73a956')
    box(x, 1.53, z, .48, 2.8, .48, '#815046')
    box(x, 3.55, z, 3.5, 3.6, 3.65, '#409658', random(), leaves)
    box(x - .8, 4.27, z + .62, 2.7, 2.86, 2.77, '#8ecb52', random(), leaves)
    box(x + .73, 4.83, z, 2.89, 3.25, 2.91, '#68b84c', random(), leaves)
  }

  function signal(x: number, z: number, angle: number) {
    box(x, 1.83, z, .17, 3.6, .17, ink)
    box(x, .35, z, .38, .7, .38, '#535963')
    box(x, 3.32, z, .89, 1.67, .42, '#182339', angle)
    box(x, 4.19, z, 1, .14, .72, ink, angle)
    for (const [index, material] of [green, red].entries()) {
      const lamp = new THREE.Mesh(new THREE.CircleGeometry(.29, 12), material)
      lamp.position.set(x + .22 * Math.sin(angle), 2.94 + index * .76, z + .22 * Math.cos(angle))
      lamp.rotation.y = angle
      scene.add(lamp)
    }
  }

  function tower(x: number, z: number, width: number, depth: number, height: number, id: number) {
    const wall = ['#f4dbc5', '#c7d6ef', '#ead5be', '#8b9fbc', '#faece1', '#eb9483'][id % 6]
    box(x, height / 2, z, width, height, depth, wall)
    box(x, height, z, width + .35, .4, depth + .35, '#edf0e8')
    box(x, height + .25, z, width - .9, .22, depth - .9, '#95a1ae')
    box(x + 1, height + .82, z, 3, 1.35, 3.5, '#d4d7d8')
    for (const s of sides) box(x + 1 + s * .71, height + 1.52, z, 1.1, .1, 2.75, '#677a8c')
    for (const alongX of [true, false]) {
      const yaw = alongX ? (z > 0 ? Math.PI : 0) : -Math.sign(x) * Math.PI / 2
      const sin = Math.sin(yaw), cos = Math.cos(yaw)
      const half = (alongX ? depth : width) / 2
      const span = alongX ? width : depth
      const face = (u: number, y: number, out: number, w: number, h: number, d: number, col: string) =>
        box(x + cos * u + sin * (half + out), y, z - sin * u + cos * (half + out), w, h, d, col, yaw)
      const ad = (y: number, width: number, h: number, banner: boolean) => {
        const code = (id + (alongX ? 0 : 2)) % 6 + (banner ? 6 : 0)
        if (!paints.has(code)) paints.set(code, signMaterial(code % 6, banner))
        face(0, y, .26, width + .28, h + .28, .46, ink)
        const screen = new THREE.Mesh(plane, paints.get(code))
        screen.scale.set(width, h, 1)
        screen.position.set(x + sin * (half + .51), y, z + cos * (half + .51))
        screen.rotation.y = yaw
        scene.add(screen)
      }
      face(0, 1.58, .03, span - .5, 3, .15, '#254259')
      for (let u = -span / 2 + 1; u < span / 2; u += 2) {
        face(u, 1.55, .15, .13, 2.9, .13, '#e7eded')
        face(u + .75, 2.49, .12, 1.32, .55, .08, '#ffe1a1')
      }
      ad(3.85, span - .4, 1.55, true)
      face(0, 2.98, .52, span, .2, 1.2, white)
      for (let y = 6; y < height - .9; y += 3) {
        face(0, y, .07, span - .63, 1.93, .15, '#466281')
        for (let u = -span / 2 + 1.45; u < span / 2 - .9; u += 2.2)
          face(u, y + .14, .16, 1.97, 1.55, .06, random() < .15 ? '#ffe6b5' : '#82afca')
        face(0, y - 1.1, .14, span, .23, .48, white)
      }
      if (height > 10) ad(8.85, Math.min(span - 1.15, 11), 7.2, false)
    }
  }

  let id = 0
  for (const sx of sides) for (const sz of sides) {
    const x = (v: number) => sx * v, z = (v: number) => sz * v
    box(x(45), .025, z(45), 70, .05, 70, '#d9cfc1')
    for (let j = 11; j < 60; j += 2) {
      box(x(j), .076, z(ROAD + .16), 1.95, .11, .32, '#eee8d9')
      box(x(ROAD + .16), .076, z(j), .32, .11, 1.95, '#eee8d9')
      box(x(j + 1), .051, z(31), .038, .012, 42, '#b8afa9')
      box(x(31), .051, z(j + 1), 42, .012, .038, '#b8afa9')
    }
    box(x(11), .07, z(35), .41, .04, 48, yellow)
    box(x(35), .07, z(11), 48, .04, .41, yellow)
    signal(x(10.58), z(16.45), -sx * Math.PI / 2)
    signal(x(16.45), z(10.58), sz > 0 ? Math.PI : 0)
    for (let j = 18; j < 48; j += 2) {
      box(x(j), .56, z(10.4), .14, 1, .14, ink)
      box(x(10.4), .56, z(j), .14, 1, .14, ink)
    }
    for (const y of [.56, 1]) {
      box(x(32), y, z(10.4), 28, .1, .11, ink)
      box(x(10.4), y, z(32), .11, .1, 28, ink)
    }
    tree(x(18.8), z(18.8))
    for (const offset of [26, 36, 46]) {
      tree(x(18.2), z(offset))
      tree(x(offset), z(18.2))
    }
    const low = sx > 0 && sz > 0
    tower(x(27), z(27), 13, 13, low ? 5 : 18, id++)
    for (let j = 0; j < 3; j++) {
      tower(x(39 + j * 10), z(25.6), 9.8, 12, low ? 8 : 13 + random() * 19, id++)
      tower(x(25.6), z(39 + j * 10), 12, 9.8, low ? 8 : 13 + random() * 19, id++)
      tower(x(41), z(40 + j * 12), 14, 11.8, low ? 10 : 25 + random() * 16, id++)
    }
  }

  const matte = new THREE.MeshLambertMaterial({ flatShading: true })
  for (const [geometry, items] of batches) {
    const mesh = new THREE.InstancedMesh(geometry, matte, items.length)
    items.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, new THREE.Color(color))
    })
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
  }
  return (walk: boolean) => {
    green.color.set(walk ? '#36ff9a' : '#11433d')
    red.color.set(walk ? '#572737' : '#ff3044')
  }
}
