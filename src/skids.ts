import * as THREE from 'three'
import type { Person } from './simulation'

// Retain about two seconds of ground contact for each skater. Sampling uses
// simulation time, so pausing and changing playback speed also affect trails.
const samples = 19
const interval = .12
const maxLength = 4.5
const verticesPerSample = 4

type Point = { x: number, z: number, time: number }
class Track {
  private points: Point[] = []
  private next = 0

  sample(x: number, z: number, time: number) {
    const last = this.at(0)
    if (last && time - last.time < interval) return
    this.points[this.next] = { x, z, time }
    this.next = (this.next + 1) % samples
  }

  at(age: number): Point | undefined {
    if (age >= this.points.length) return
    return this.points[(this.next - 1 - age + samples) % samples]
  }
}

// Two tapered turquoise skate marks, batched into one draw call for the crowd.
export class Skids {
  private active = false
  private tracks = new WeakMap<Person, Track>()
  private positions: THREE.BufferAttribute
  private colors: THREE.BufferAttribute
  private mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>

  constructor(scene: THREE.Scene, capacity: number) {
    const geometry = new THREE.BufferGeometry()
    const count = (samples + 1) * verticesPerSample * capacity
    this.positions = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage)
    this.colors = new THREE.BufferAttribute(new Float32Array(count * 4), 4).setUsage(THREE.DynamicDrawUsage)
    geometry.setAttribute('position', this.positions)
    geometry.setAttribute('color', this.colors)
    geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(capacity * samples * 12), 1).setUsage(THREE.DynamicDrawUsage))
    this.mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
      vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    }))
    this.mesh.material.forceSinglePass = true
    this.mesh.frustumCulled = false
    this.mesh.visible = false
    scene.add(this.mesh)
  }

  draw(people: Person[], ice: number, time: number) {
    const mesh = this.mesh
    if (ice <= 0) {
      if (this.active) this.tracks = new WeakMap()
      this.active = false
      mesh.visible = false
      return
    }
    this.active = true
    const indices = mesh.geometry.index!
    let vertex = 0, index = 0
    const drawPair = (x: number, z: number, nx: number, nz: number, size: number, fade: number) => {
      const half = (.043 + .078 * fade) * size
      const opacity = Math.sqrt(fade) * ice
      for (let j = 0; j < 4; j++) {
        const offset = (j < 2 ? -.21 : .21) * size + (j % 2 ? half : -half)
        this.positions.setXYZ(vertex, x + nx * offset, .086, z + nz * offset)
        this.colors.setXYZW(vertex++, 0, .28 + .34 * fade, 1, opacity)
      }
    }
    for (const p of people) {
      if (p.y > .88 * p.size + .1) {
        this.tracks.delete(p)
        continue
      }
      let track = this.tracks.get(p)
      if (!track) {
        track = new Track()
        this.tracks.set(p, track)
      }
      track.sample(p.x, p.z, time)
      let x = p.x, z = p.z, length = 0, lastTime = time
      let started = false
      for (let i = 0; i < samples; i++) {
        const point = track.at(i)
        if (!point) break
        const dx = point.x - x, dz = point.z - z
        const distance = Math.hypot(dx, dz)
        if (distance < .012) { lastTime = point.time; continue }
        const nx = -dz / distance, nz = dx / distance
        if (!started) {
          drawPair(x, z, nx, nz, p.size, Math.max(0, 1 - (time - lastTime) / (samples * interval)))
          started = true
        }
        const fraction = Math.min(1, (maxLength - length) / distance)
        length += distance * fraction
        const age = time - point.time
        x += dx * fraction
        z += dz * fraction
        const fade = Math.max(0, 1 - Math.max(age / (samples * interval), length / maxLength))
        const a = vertex - 4
        drawPair(x, z, nx, nz, p.size, fade)
        for (let k = a; k <= a + 2; k += 2) {
          indices.array[index++] = k
          indices.array[index++] = k + 1
          indices.array[index++] = k + 4
          indices.array[index++] = k + 1
          indices.array[index++] = k + 5
          indices.array[index++] = k + 4
        }
        if (fade <= 0 || fraction < 1) break
      }
    }
    mesh.visible = index > 0
    mesh.geometry.setDrawRange(0, index)
    for (const buffer of [this.positions, this.colors, indices]) {
      buffer.clearUpdateRanges()
      buffer.addUpdateRange(0, buffer === indices ? index : vertex * buffer.itemSize)
      buffer.needsUpdate = true
    }
  }
}
