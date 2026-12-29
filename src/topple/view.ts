import * as T from 'three'
import { buildCity } from './city'
import { bridgeX, pivotHeight, randomSource, sectionPose, shore, tiers, tilt, waveSpeed, type Chain, type Tower } from './chain'

const up = new T.Vector3(0,1,0)
const smooth = (x:number) => T.MathUtils.smoothstep(x,0,1)
const mix = T.MathUtils.lerp

export function createView(canvas: HTMLCanvasElement, city: Tower[]) {
  const renderer = new T.WebGLRenderer({canvas,antialias:true})
  renderer.shadowMap.enabled = true
  renderer.shadowMap.needsUpdate = true
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene()
  scene.background = new T.Color(0xbde2fa)
  scene.fog = new T.Fog(0xbde2fa,176,263)
  const camera = new T.OrthographicCamera(-50,50,40,-40,.5,350)
  scene.add(new T.HemisphereLight(0xf5fbff,0xc4d4ee,1.86))
  const sun = new T.DirectionalLight(0xffefd3,2.2)
  sun.position.set(-40,72,34)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-73,right:73,bottom:-72,top:72,near:1,far:195})
  sun.shadow.normalBias = .055
  sun.shadow.bias = -.00015
  scene.add(sun)
  const { towers, selected, materials } = buildCity(scene,city)
  const ray = new T.Raycaster()
  const bodies = towers.flatMap((tower,i)=>tower.parts.map(({body})=>{
    body.userData.tower=i
    return body
  }))
  const landmark=city.find(t=>t.landmark)!
  const badgePosition=new T.Vector3()
  const inverse=new T.Quaternion()
  const spin=new T.Quaternion()
  const breakColor=new T.Color(0xffaf42)
  let aspect = 1, yaw = .30, pitch = .99
  let dockFraction = 0
  const axis = new T.Vector3()
  const target = new T.Vector3()
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  function resize() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1
    aspect = w/h
    // Reserve space for the aiming controls, including the legend when visible.
    const dockHeight=h<=570 ? 70 : w<=650 ? 126 : 164
    dockFraction=Math.min(.35,dockHeight/h)
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
    renderer.setSize(w,h,false)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()

  function pick(x:number,z:number) {
    const rect=canvas.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2((x-rect.left)/rect.width*2-1,1-(z-rect.top)/rect.height*2),camera)
    const hit = ray.intersectObjects(bodies,false)[0]
    return hit ? Number(hit.object.userData.tower) : -1
  }
  function direction(dx:number,dy:number) {
    return Math.atan2(dy/Math.sin(pitch),dx)-yaw
  }
  const marker = new T.Group()
  scene.add(marker)
  const ink = new T.MeshBasicMaterial({color:0x172742,depthTest:false,depthWrite:false})
  const gold = new T.MeshBasicMaterial({color:0xffdf46,depthTest:false,depthWrite:false})
  const white = new T.MeshBasicMaterial({color:0xffffff,depthTest:false,depthWrite:false})
  function guide(geometry: T.BufferGeometry, material:T.Material, layer:number) {
    const mesh = new T.Mesh(geometry,material)
    mesh.renderOrder = layer
    marker.add(mesh)
    return mesh
  }
  const shaft = guide(new T.BoxGeometry(1,.36,.9),ink,2)
  const stripe = guide(new T.BoxGeometry(1,.4,.5),gold,3)
  const head = guide(new T.ConeGeometry(1.64,3,12),ink,4)
  const core = guide(new T.ConeGeometry(1.12,2.28,12),gold,5)
  head.rotation.z = core.rotation.z = -Math.PI/2
  const ring = guide(new T.RingGeometry(2.94,3.25,48),white,1)
  ring.rotation.x = -Math.PI/2
  const bullseye = new T.Group()
  for (const [outer,inner,material] of [[2.65,1.88,ink],[2.47,2.07,gold],[.93,0,ink],[.67,0,gold]] as const) {
    const disk = new T.Mesh(new T.RingGeometry(inner,outer,40),material)
    disk.rotation.x = -Math.PI/2
    disk.renderOrder = material===gold ? 7 : 6
    bullseye.add(disk)
  }
  scene.add(bullseye)
  const outline = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry()),new T.LineBasicMaterial({color:0xfff491}))
  scene.add(outline)

  const circles = city.map(t => {
    const wave = new T.Mesh(new T.RingGeometry(.966,1,80),new T.MeshBasicMaterial({
      color:tiers[t.tier].color,transparent:true,depthWrite:false,side:T.DoubleSide,
    }))
    wave.rotation.x = -Math.PI/2
    scene.add(wave)
    return wave
  })
  const count = 48
  const debris = new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),city.length*count)
  const dust = new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshLambertMaterial({
    color:0xffffff,transparent:true,opacity:.64,depthWrite:false,
  }),city.length*count)
  debris.frustumCulled = dust.frustumCulled = false
  debris.castShadow = true
  scene.add(debris,dust)
  const sprayColor = new T.Color(0x9ceaff), dustColor = new T.Color(0xffefd8)
  const fragment = new T.Object3D()
  const random = randomSource(422)
  const rubble=[0x617997,0xa8bace,0x94ceeb,0xfce4aa,0xf3f1e4].map(c=>new T.Color(c))
  const lattice=[0xff4827,0xffe9ce,0xcd3924,0x29456b,0xffb21c].map(c=>new T.Color(c))
  const pieces = Array.from({length:city.length*count},()=>{
    return {along:random(),side:random()*2-1,speed:random(),size:.28+random()*.68}
  })

  let wasPlaying=false
  function draw(index:number, angle:number, yawOffset:number, chain:Chain|undefined, time:number, firstHit?:number, badge?:HTMLElement|null) {
    const final = chain?.last
    const since = final ? time-final.end : -10
    const close = reduced ? 0 : smooth((since+.78)/.8) * (1-smooth((since-.47)/.83))
    const hero=chain?.landmark
    const focus=hero && !reduced ? smooth((time-hero.at+.23)/.9)*(1-smooth((time-hero.end-.12)/.64)) : 0
    const chosen = city[index]
    const portrait = aspect<.95
    yaw = yawOffset+(portrait ? 1.42 : .30)
    // Look down a little further while planning so gaps and roof colours stay readable.
    const approach=chain && !reduced ? smooth(time/.65) : 0
    pitch = mix(mix(portrait ? 1.06 : .99,portrait ? .98 : .81,approach),.74,close)
    const c=Math.abs(Math.cos(yaw)), s=Math.abs(Math.sin(yaw))
    const width = 2*(shore.x*c + shore.z*s)
    const height = 2*(shore.x*s + shore.z*c)*Math.sin(pitch) + 22*Math.cos(pitch)
    const planning=chain && reduced ? 0 : 1-approach
    const padding=planning*dockFraction
    const span = Math.max(width*1.09/aspect,height*1.21,height/(1-padding))
    const heroSpan=Math.max(56,64/aspect)
    const size = mix(mix(span,heroSpan,focus),final===hero ? heroSpan : Math.max(32,40/aspect),close)/2
    camera.left = -size*aspect
    camera.right = size*aspect
    const offset=size*padding*(portrait ? .4 : .68)
    camera.bottom = -size-offset
    camera.top = size-offset
    camera.updateProjectionMatrix()
    target.set(0,3,0)
    if (hero) {
      const t=city[hero.index], a=tilt(hero,time)
      target.lerp(new T.Vector3(mix(t.x,hero.tip.x,.5*Math.sin(a)),6+10*Math.cos(a),
        mix(t.z,hero.tip.z,.5*Math.sin(a))),focus)
    }
    if (final) {
      const t=city[final.index]
      const blend=hero && final!==hero ? close*(1-focus) : close
      target.lerp(new T.Vector3(mix(t.x,final.tip.x,.56),4,mix(t.z,final.tip.z,.56)),blend)
    }
    camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
      .multiplyScalar(145).add(target)
    camera.lookAt(target)
    marker.visible = outline.visible = !chain
    bullseye.visible = !chain && firstHit!==undefined
    if (!chain) {
      if (firstHit!==undefined) {
        const next = city[firstHit]
        bullseye.position.set(next.x,next.landmark ? 25.38 : next.height+.92,next.z)
      }
      if (badge) {
        camera.updateMatrixWorld()
        badgePosition.set(landmark.x,landmark.height+1.4,landmark.z).project(camera)
        badge.style.left=(badgePosition.x+1)*50+'%'
        badge.style.top=(1-badgePosition.y)*50+'%'
      }
      const length = 7.8
      marker.position.set(chosen.x,chosen.height+1,chosen.z)
      marker.rotation.y = -angle
      shaft.scale.x = stripe.scale.x = length-3.9
      shaft.position.x = stripe.position.x = length/2+.15
      head.position.x = length-1.5
      core.position.x = length-1.75
      ring.position.y = -chosen.height-.65
      ring.scale.setScalar(1+.047*Math.sin(time*4))
      outline.scale.set(chosen.width+.07,chosen.height+.04,chosen.width+.07)
      outline.position.set(chosen.x,chosen.height/2,chosen.z)
    }
    towers.forEach(({root,parts,original},i)=>{
      parts.forEach(({group,body},j)=>{
        body.material = index===i ? selected : original
        group.position.set(0,city[i].height*(j+.5)/parts.length,0)
        group.quaternion.identity()
        group.scale.setScalar(1)
      })
      root.visible = true
      root.position.y = 0
      root.rotation.set(0,0,0)
      root.scale.setScalar(1)
      circles[i].visible = false
    })
    debris.count = dust.count = 0
    if (chain) {
      let shake = 0
      for (const r of chain.rattles) {
        const dt = time-r.at
        if (dt<0 || dt>1.5) continue
        const rock = .19*r.energy*Math.sin(15*dt)*Math.exp(-2.6*dt)
        towers[r.index].root.rotateOnWorldAxis(axis.set(r.dir.z,0,-r.dir.x),rock)
      }
      for (const f of chain.falls) {
        if (time<f.at) break
        const {root,parts} = towers[f.index]
        const t = city[f.index]
        const a = tilt(f,time)
        const dt = time-f.end
        const flatten = smooth(dt/.28)
        root.quaternion.setFromAxisAngle(axis.set(f.dir.z,0,-f.dir.x),a)
        root.position.y = pivotHeight(t,f.dir,a)
        root.visible = dt<.28
        if (t.landmark) {
          root.scale.x=root.scale.z=1-flatten
          root.position.y *= 1-flatten
        }
        const split=f.split
        const length=t.height/parts.length
        for(let j=0;j<parts.length;j++) {
          const {group,body}=parts[j]
          if (f===final && since>-.73) body.material=selected
          group.scale.x=group.scale.z=1-flatten
          if (!split || time<split.at || j===0) continue
          const u=Math.min(1,(time-split.at)/(f.end-split.at))
          const p=sectionPose(t,f,split.parts[j-1],u)
          // Express each free flight in the base's local coordinate system.
          inverse.copy(root.quaternion).invert()
          group.position.set(p.x,p.y,p.z).sub(root.position).applyQuaternion(inverse)
          group.quaternion.setFromAxisAngle(axis.set(f.dir.z,0,-f.dir.x),p.angle)
            .premultiply(spin.setFromAxisAngle(up,p.turn)).premultiply(inverse)
          if (u<.65) {
            for(let k=0;k<5;k++) {
              const phase=k*2.4, r=t.width*(.45+u)
              fragment.position.set(p.x+Math.cos(phase)*r,p.y-length*.36+u*2,p.z+Math.sin(phase)*r)
              fragment.scale.setScalar((.65-u)*.94)
              fragment.updateMatrix()
              dust.setColorAt(dust.count,breakColor)
              dust.setMatrixAt(dust.count++,fragment.matrix)
            }
          }
        }
        if (dt<0) continue
        shake = Math.max(shake,(t.height/22)*Math.exp(-6*dt))
        if (f.radius && dt*waveSpeed<f.radius) {
          const wave = circles[f.index]
          wave.visible = true
          wave.position.set(f.tip.x,.52,f.tip.z)
          wave.scale.setScalar(dt*waveSpeed)
          wave.material.opacity = 1-(dt*waveSpeed/f.radius)**3
        }
        const landings=split?.parts.map(part=>sectionPose(t,f,part,1))
        for (let j=0;j<count;j++) {
          const {along,side,speed,size} = pieces[f.index*count+j]
          const progress = Math.min(1,dt*2)
          const across = side*(1.7+progress*speed*2.2)
          // Place rubble under the actual landing of each section.
          const n=split ? parts.length : 1
          const section=Math.floor(along*n)
          const landing=landings?.[section-1]
          const dir=landing?.dir ?? f.dir
          const offset=landing ? (along*n-section-.5)*length : along*t.height
          const x=(landing?.x ?? t.x)+dir.x*offset+dir.z*across
          const z=(landing?.z ?? t.z)+dir.z*offset-dir.x*across
          const water = (Math.abs(x)>shore.x || Math.abs(z)>shore.z) &&
            !(Math.abs(z)>shore.z && Math.abs(x-Math.sign(z)*bridgeX)<1.85)
          const sink = water ? 6*smooth(dt/.82) : 0
          const y=size*.46+(1-side*side)*.32+progress*(1-progress)*speed*17-sink
          fragment.position.set(x,y,z)
          fragment.rotation.set(progress*speed*8,side*4,progress*side*3)
          fragment.scale.set(size*1.6,size,size*1.3)
          fragment.updateMatrix()
          debris.setColorAt(debris.count,(t.landmark ? lattice : rubble)[j%5])
          debris.setMatrixAt(debris.count++,fragment.matrix)
          if (dt<.97 && j%2===0) {
            fragment.position.set(x+side*dt,water ? -2+Math.sin(dt*3.2)*speed*6 : 1+dt*speed*5,z+speed*dt)
            dust.setColorAt(dust.count,water ? sprayColor : dustColor)
            fragment.scale.setScalar((1+size*1.7)*(1-smooth((dt-.22)/.75)))
            fragment.updateMatrix()
            dust.setMatrixAt(dust.count++,fragment.matrix)
          }
        }
      }
      debris.instanceMatrix.needsUpdate = dust.instanceMatrix.needsUpdate = true
      if (debris.instanceColor) debris.instanceColor.needsUpdate = true
      if (dust.instanceColor) dust.instanceColor.needsUpdate = true
      if (!reduced) {
        camera.position.x += shake*.38*Math.sin(time*91)
        camera.position.y += shake*.32*Math.sin(time*72)
      }
    }
    // The sun and city are static while aiming. Avoid redrawing the larger
    // shadow map every time the selection ring pulses.
    renderer.shadowMap.autoUpdate=!!chain
    if (wasPlaying && !chain) renderer.shadowMap.needsUpdate=true
    wasPlaying=!!chain
    renderer.render(scene,camera)
  }

  function dispose() {
    observer.disconnect()
    const mats = new Set<T.Material>(materials.flat())
    const geometries = new Set<T.BufferGeometry>()
    scene.traverse(o=>{
      if (o instanceof T.InstancedMesh) o.dispose()
      if (o instanceof T.Mesh || o instanceof T.LineSegments) {
        geometries.add(o.geometry)
        for (const m of [o.material].flat()) mats.add(m)
      }
    })
    mats.forEach(m=>{
      if (m instanceof T.MeshLambertMaterial) m.map?.dispose()
      m.dispose()
    })
    geometries.forEach(g=>g.dispose())
    sun.shadow.dispose()
    renderer.dispose()
  }
  return {draw,pick,direction,dispose}
}
