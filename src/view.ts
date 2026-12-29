import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { Monster } from './monster'
import { RECOVERY } from './stomp'
import { Skids } from './skids'
import { buildCity } from './city'
import type { Person, Simulation } from './simulation'

const palette = (colors: string[]) => colors.map(c => new THREE.Color(c))
const shirts = palette(['#ff5845','#2197ef','#fabb17','#fdf5d5','#29b79e','#ff79ab','#754ccc','#355081','#ec3549','#8aca44'])
const trousers = palette(['#25314b','#46587c','#755756','#2b4664'])
const hair = palette(['#262032','#462e2c','#332735','#161728','#91482c','#e59846'])
const skin = palette(['#ffc491','#d28b60','#fab781','#ffe0ae','#a66340'])
const runnerColor = new THREE.Color('#00fffd')
const dark = new THREE.Color('#242538')

// One draw call for the entire articulated crowd. Local +Z is the direction of travel.
class Crowd {
  private mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial(), 13000)
  private part = new THREE.Object3D()
  private base = new THREE.Object3D()
  private matrix = new THREE.Matrix4()
  constructor(scene: THREE.Scene) {
    this.mesh.castShadow = true
    this.mesh.receiveShadow = true
    this.mesh.frustumCulled = false
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    scene.add(this.mesh)
  }
  draw(people: Person[], ice: number, time: number, runner?: Person) {
    let n = 0
    const add = (x: number, y: number, z: number, w: number, h: number, depth: number, color: THREE.Color, swing = 0, spread = 0) => {
      this.part.position.set(x, y, z)
      this.part.rotation.set(swing, 0, spread)
      this.part.scale.set(w, h, depth)
      this.part.updateMatrix()
      this.mesh.setMatrixAt(n, this.matrix.multiplyMatrices(this.base.matrix, this.part.matrix))
      this.mesh.setColorAt(n++, color)
    }
    for (const p of people) {
      const id = p.style, shirt = p === runner ? runnerColor : shirts[id % shirts.length], pants = trousers[(id >> 4) % trousers.length]
      const face = skin[(id >> 5) % skin.length], head = hair[(id >> 7) % hair.length]
      const air = p.y > .88 * p.size + .1
      const remaining = p.downUntil - time
      const fall = THREE.MathUtils.smoothstep(Math.min((RECOVERY - remaining) / .22, remaining / .55), 0, 1)
      const recoil = Math.min(1, Math.max(0, (p.recoilUntil - time) * 3))
      const stride = air || remaining > 0 ? 0 : Math.min(1, Math.hypot(p.vx, p.vz) * .74) * (1 - recoil)
      // On ice, coast with staggered feet and outstretched arms for balance.
      const glide = ice * Math.min(1, stride * 2.8)
      const lean = glide * p.balance
      const swing = Math.sin(p.phase) * stride * .57 * (1 - glide) + .42 * glide
      // Compress high arcs in the fixed camera so launches near the far kerb stay on screen.
      const altitude = p.y - .88 * p.size
      const displayY = runner && altitude > 2 ? 2 + 2 * Math.tanh((altitude - 2) / 2) : altitude
      this.base.position.set(p.x, displayY + .04 + .045 * Math.abs(swing) + .31 * p.size * fall, p.z)
      this.base.scale.setScalar(p.size)
      // Turn sideways and lean from the ankles while the body keeps coasting.
      // The feet stay anchored to the simulated position.
      this.base.rotation.set(Math.PI / 2 * fall - .22 * glide - .48 * recoil, p.heading + .72 * lean, -.4 * lean, 'YXZ')
      this.base.updateMatrix()
      add(0, .93, 0, .51, .63, .36, shirt)
      add(0, 1.46, .015, .52, .48, .48, face)
      add(0, 1.68, -.025, .58, .21, .56, head)
      add(0, 1.48, -.205, .54, id % 4 ? .32 : .6, .15, head)
      if (id % 3 === 0) add(0, .95, -.235, .41, .49, .2, pants)
      for (const s of [-1, 1]) {
        const leg = swing * s, arm = air ? 2.2 : -leg - 1.6 * recoil
        add(.129 * s, .37, -.28 * Math.sin(leg), .21, .55, .22, pants, leg)
        add(.129 * s, .095 + .53 * (1 - Math.cos(leg)), .045 - .54 * Math.sin(leg), .22, .17, .32, dark, leg)
        const spread = s * fall * 1.25 + (1.72 * s + .4 * p.balance) * glide
        const reach = Math.sin(spread), down = Math.cos(spread)
        add(.325 * s + .21 * reach, 1.15 - .21 * down * Math.cos(arm), -.21 * down * Math.sin(arm), .16, .45, .23, shirt, arm, spread)
        add(.325 * s + .47 * reach, 1.15 - .47 * down * Math.cos(arm), -.47 * down * Math.sin(arm), .15, .17, .18, face, arm, spread)
      }
    }
    this.mesh.count = n
    this.mesh.instanceMatrix.needsUpdate = true
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true
  }
}

export class View {
  private scene = new THREE.Scene()
  private camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 400)
  private renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  private controls: OrbitControls
  private monster = new Monster(this.scene)
  private crowd = new Crowd(this.scene)
  private skids = new Skids(this.scene, 1000)
  private signal = buildCity(this.scene)
  private observer = new ResizeObserver(() => this.resize())
  private panel = true

  constructor(private container: HTMLElement, private arena = false) {
    const { renderer, scene } = this
    scene.background = new THREE.Color('#b9dff2')
    scene.fog = new THREE.Fog('#cfebfc', 122, 180)
    scene.add(new THREE.HemisphereLight('#fff8ed', '#d0d6ff', 1.92))
    const sun = new THREE.DirectionalLight('#fff2d8', 2.12)
    sun.position.set(-25, 49, 19)
    sun.castShadow = true
    Object.assign(sun.shadow.camera, { left: -37, right: 37, top: 37, bottom: -37, near: 1, far: 145 })
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.bias = -.00024
    sun.shadow.normalBias = .032
    scene.add(sun)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.domElement.setAttribute('aria-label', '3D Shibuya scramble crossing')
    container.appendChild(renderer.domElement)
    this.controls = new OrbitControls(this.camera, renderer.domElement)
    this.controls.enabled = !arena
    this.panel = !arena
    this.controls.enableDamping = true
    this.controls.maxPolarAngle = Math.PI / 2 - .06
    this.controls.minZoom = .45
    this.controls.maxZoom = 9
    this.controls.screenSpacePanning = false
    this.reset()
    this.observer.observe(container)
  }

  reset() {
    if (this.arena) this.camera.position.set(0, 90, 42)
    else this.camera.position.set(37, 59, 70)
    this.controls.target.set(0, this.arena ? 0 : 1, 0)
    this.camera.zoom = 1
    this.controls.update()
    this.resize()
  }

  resize(panel = this.panel) {
    this.panel = panel
    const width = this.container.clientWidth, height = this.container.clientHeight
    const inset = panel && width >= 860 ? 285 : 0
    const scale = this.arena ? Math.max(36 / Math.max(1, height), 41 / Math.max(1, width)) : Math.max(48 / height, 53 / Math.max(1, width - inset))
    const offset = width < 650 && panel ? -height * .1 : 0
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.arena ? 1.5 : 2))
    this.renderer.setSize(width, height)
    this.camera.left = (-width + inset) * scale / 2
    this.camera.right = (width + inset) * scale / 2
    this.camera.top = (height / 2 + offset) * scale
    this.camera.bottom = (-height / 2 + offset) * scale
    this.camera.updateProjectionMatrix()
  }

  /** Convert a pointer on the fixed arena camera to pavement coordinates. */
  ground(u: number, v: number): { x: number, z: number } {
    const ray = new THREE.Raycaster()
    ray.setFromCamera(new THREE.Vector2(2 * u - 1, 1 - 2 * v), this.camera)
    const point = ray.ray.at(-ray.ray.origin.y / ray.ray.direction.y, new THREE.Vector3())
    return { x: point.x, z: point.z }
  }

  /** Project a world-space marker into the arena overlay, in CSS pixels. */
  project(x: number, z: number, y = 0): { left: number, top: number } {
    const p = new THREE.Vector3(x, y, z).project(this.camera)
    return { left: (1 + p.x) * this.container.clientWidth / 2, top: (1 - p.y) * this.container.clientHeight / 2 }
  }

  render(simulation: Simulation) {
    this.controls.update()
    this.signal(simulation.stats.green)
    this.monster.draw(simulation.stompTime, simulation.stompAt)
    this.skids.draw(simulation.people, simulation.ice, simulation.stats.time)
    this.crowd.draw(simulation.people, simulation.ice, simulation.stats.time, simulation.commuter)
    this.renderer.render(this.scene, this.camera)
  }

  dispose() {
    this.observer.disconnect()
    this.controls.dispose()
    this.scene.traverse(object => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose()
        object.material.map?.dispose()
        object.material.dispose()
        if (object instanceof THREE.InstancedMesh) object.dispose()
      }
      if (object instanceof THREE.DirectionalLight) object.shadow.dispose()
    })
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
