import * as T from 'three'
import { bridgeX, grid, randomSource, sections, shore, tiers, type Tower } from './chain'

const glass = [
  ['#305684','#70c5f4','#d4eeff'],
  ['#22778b','#61e0db','#f5f5de'],
  ['#425278','#919ee5','#d7ddfa'],
  ['#365980','#8cbad7','#fff1cf'],
  ['#952f23','#ff6830','#fff7ab'],
]

// All sections of a tower share the same facade texture.
function facade(style: number) {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 768
  const ctx = canvas.getContext('2d')!
  const [base,sky,frame] = glass[style]
  const gradient = ctx.createLinearGradient(0,0,90,768)
  gradient.addColorStop(0,sky)
  gradient.addColorStop(1,base)
  ctx.fillStyle = gradient
  ctx.fillRect(0,0,256,768)
  const random = randomSource(442+style)
  const cols = [8,6,5,6,6][style]
  for(let y=0;y<768;y+=48) {
    for(let x=0;x<cols;x++) {
      ctx.fillStyle = random()<.13 ? '#fff4bcbd' : random()<.5 ? '#ffffff19' : '#14234622'
      ctx.fillRect(x*256/cols,y,256/cols,48)
    }
    ctx.fillStyle = base
    ctx.fillRect(0,y,256,6)
    ctx.fillStyle = frame
    ctx.fillRect(0,y,256,style===3 ? 15 : style===1 ? 3 : 6)
  }
  ctx.fillStyle = style===1 ? base : frame
  for(let i=0;i<=cols;i++) ctx.fillRect(i*256/cols-2,0,style===2 ? 9 : 4,768)
  ctx.fillStyle = '#ffffff28'
  ctx.beginPath()
  ctx.moveTo(0,220); ctx.lineTo(256,0); ctx.lineTo(256,90); ctx.lineTo(0,310)
  ctx.fill()
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshLambertMaterial({map})
}

export function buildCity(scene: T.Scene, city: Tower[]) {
  const cube = new T.BoxGeometry()
  const leaf = new T.DodecahedronGeometry(.5)
  const random = randomSource(712)
  const concrete = new T.MeshLambertMaterial({color:0xfff8eb})
  const materials = glass.map((_,i) => {
    const face = facade(i)
    return [face,face,concrete,concrete,face,face]
  })
  const solids = new Map<number,T.MeshLambertMaterial>()
  function box(parent: T.Object3D, color: number, x:number, y:number, z:number, w:number, h:number, d:number) {
    if (!solids.has(color)) solids.set(color,new T.MeshLambertMaterial({color}))
    const part = new T.Mesh(cube,solids.get(color))
    part.position.set(x,y,z)
    part.scale.set(w,h,d)
    part.castShadow = part.receiveShadow = true
    parent.add(part)
    return part
  }
  // Batch the streets, islands, trees and boats into a handful of draws.
  const blocks: T.Matrix4[] = [], colors: number[] = [], trees: T.Matrix4[] = [], greens: number[] = []
  function block(color:number, x:number, y:number, z:number, w:number, h:number, d:number, tree=false) {
    const matrix = new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z)
    ;(tree?trees:blocks).push(matrix)
    ;(tree?greens:colors).push(color)
  }
  const sea = box(scene,0x43b8d1,0,-2.65,0,700,1,700)
  sea.castShadow = false
  for(let i=0;i<1700;i++) {
    const x=random()*202-101, z=random()*172-86
    if (Math.abs(x)>shore.x || Math.abs(z)>shore.z)
      block(random()>.4?0x80e2e0:0x2da8cd,x,-2.13,z,.6+random()*3,.015,.06+random()*.11)
  }
  block(0x66788c,0,-1.4,0,2*shore.x,2.2,2*shore.z)
  block(0x5a687d,0,-.25,0,2*shore.x-.2,.3,2*shore.z-.2)
  const lane=grid.step/2
  for(let i=-grid.east;i<=grid.east;i++) for(let j=-grid.north;j<=grid.north;j++) {
    const x=i*grid.step, z=j*grid.step
    block(0xf4e9d6,x,-.08,z,7.55,.16,7.55)
    const park=!city.some(t=>Math.abs(t.x-x)<3 && Math.abs(t.z-z)<3)
    block(park ? 0x82ca60 : 0xd8d9cf,x,.005,z,6.9,.01,6.9)
    if (park) {
      block(0xffdfaa,x,.04,z,6.5,.05,.65)
      block(0xffdfaa,x,.04,z,.65,.05,6.5)
      block(0xf9fbec,x,.13,z,2.2,.23,2.2)
      block(0x28cde3,x,.26,z,1.95,.06,1.95)
      block(0xacffff,x,.54,z,.24,.67,.24)
      for(const dx of [-1.8,1.8]) for(const dz of [-1.8,1.8]) {
        block(0x735135,x+dx,.8,z+dz,.24,1.6,.24)
        block(dx===dz ? 0xff9ca8 : 0x35ae68,x+dx,2,z+dz,2.1,2.25,2.1,true)
      }
    }
    for(const side of [-1,1]) {
      for(let k=-2;k<=2;k++) {
        block(0xfbf5da,x+k*1.35,-.09,z+lane*side,.77,.02,.075)
        block(0xfbf5da,x+lane*side,-.09,z+k*1.35,.075,.02,.77)
      }
      for(let k=-4;k<=4;k++) {
        block(0xf8f3ec,x+3.3*side,-.078,z+lane+k*.32,.74,.02,.14)
        block(0xf8f3ec,x+lane+k*.32,-.078,z+3.3*side,.14,.02,.74)
      }
      block(0x86b74c,x+side*3.14,.07,z,1,.14,6.5)
      for(let k=-1;k<=1;k++) {
        const tx=x+3.18*side, tz=z+2.85*k
        block(0x725042,tx,.5,tz,.16,1,.16)
        block(random()<.16?0xffabae:random()<.5?0x66bc58:0x379a70,tx,1.25,tz,1.1,1.25+random()*.72,1.15,true)
      }
      const car = [0xff7941,0xffc038,0xfdf4e7,0x4aa4ea][Math.floor(random()*4)]
      const cx=x+random()*4-2, cz=z+side*(lane-.78)
      block(car,cx,.1,cz,1.06,.33,.49)
      block(0x35577a,cx+.06,.335,cz,.63,.2,.44)
      block(car,cx+.06,.46,cz,.53,.068,.44)
    }
  }
  // Roads cross the bay to the surrounding city.
  for(const side of [-1,1]) {
    const x=side*bridgeX, mid=side*(shore.z+18)
    block(0x677a8d,x,-.32,mid,3.7,.46,37)
    for(let i=shore.z+1;i<shore.z+36;i+=2) block(0xffffdc,x,-.08,side*i,.075,.02,1.15)
    for(const rail of [-1,1]) {
      block(0xfff7df,x+rail*1.76,.16,mid,.2,.5,37)
      for(let i=shore.z+4;i<shore.z+36;i+=7) block(0xdadddc,x+rail*1.47,-1.25,side*i,.55,2.5,.9)
    }
    for(let k=0;k<3;k++) {
      const bx=side*(shore.x+5+random()*12), bz=side*(k*32-34)
      block(0xd5533c,bx,-1.86,bz,4.6,.66,1.44)
      block(0xfffaf0,bx,-1.37,bz,4.4,.47,1.35)
      block(0x376990,bx+.6,-.94,bz,1.7,.43,1.19)
      block(0xfffaf0,bx+.6,-.63,bz,1.82,.2,1.24)
    }
    block(0x93acb6,side*(shore.x+63),-1,0,70,2,240)
    block(0x93acb6,0,-1,side*(shore.z+64),2*(shore.x+28),2,64)
    for(let i=-13;i<=13;i++) for(let j=0;j<4;j++) {
      const h=2+random()*(j*7+7)
      block(0x98aec9,side*(shore.x+33+j*8),h/2,i*8,6,h,6)
      block(0xb4c2d3,i*8,h/2,side*(shore.z+37+j*8),6,h,6)
    }
  }

  function batch(geo:T.BufferGeometry, matrices:T.Matrix4[], palette:number[]) {
    const mesh = new T.InstancedMesh(geo,new T.MeshLambertMaterial(),matrices.length)
    matrices.forEach((m,i) => {mesh.setMatrixAt(i,m); mesh.setColorAt(i,new T.Color(palette[i]))})
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
  }
  batch(cube,blocks,colors)
  batch(leaf,trees,greens)
  function observationTower(root:T.Group) {
    const red=0xff391a, cream=0xfff7e4, navy=0x233f60
    const beam=(a:T.Vector3,b:T.Vector3,color:number,size:number)=>{
      const mid=a.clone().lerp(b,.5)
      const strut=box(root,color,mid.x,mid.y,mid.z,size,a.distanceTo(b),size)
      strut.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize())
    }
    const levels=[[0,3.25],[4,2.28],[8,1.68],[12,1.33],[16,1.09],[20,.88],[24,.61],[27,.39]]
    const corners=[[1,1],[-1,1],[-1,-1],[1,-1]]
    const point=(i:number,j:number)=>{
      const [y,w]=levels[i], [x,z]=corners[j%4]
      return new T.Vector3(x*w,y,z*w)
    }
    for (let i=0;i<levels.length-1;i++) {
      const color=i===2 || i===5 ? cream : red
      for(let j=0;j<4;j++) {
        beam(point(i,j),point(i+1,j),color,i<4 ? .53 : .36)
        beam(point(i,j),point(i+1,j+1),color,.21)
        beam(point(i,j+1),point(i+1,j),color,.21)
        beam(point(i+1,j),point(i+1,j+1),red,.29)
      }
    }
    const disk=(y:number,top:number,bottom:number,height:number,color:number)=>{
      const mesh=new T.Mesh(new T.CylinderGeometry(top,bottom,height,16),new T.MeshLambertMaterial({color}))
      mesh.position.y=y
      mesh.castShadow=mesh.receiveShadow=true
      root.add(mesh)
    }
    for(const [y,r] of [[16,3.85],[24,2.6]]) {
      disk(y-1.12,r,r*.55,.84,red)
      disk(y-.65,r,r,.33,cream)
      disk(y,r*.97,r*.97,1.06,navy)
      for(let j=0;j<16;j++) {
        const a=j*Math.PI/8
        box(root,0xffdf86,Math.cos(a)*r*.96,y,Math.sin(a)*r*.96,.16,1.13,.16)
      }
      disk(y+.65,r*1.04,r*1.04,.34,0xffbd23)
      disk(y+1,r*.68,r,.43,cream)
    }
    for(let j=0;j<6;j++) disk(27.5+j,.37-j*.04,.46-j*.04,1,j%2 ? red : cream)
    disk(33,.31,.31,.46,0xffd52e)
  }

  // Slice the UVs, too, so the intact windows line up across the break.
  const slices=new Map<string,T.BoxGeometry>()
  function slice(j:number,n:number) {
    const key=j+'/'+n
    if (!slices.has(key)) {
      const geometry=cube.clone()
      const uv=geometry.getAttribute('uv')
      for (let i=0;i<uv.count;i++) uv.setY(i,(uv.getY(i)+j)/n)
      slices.set(key,geometry)
    }
    return slices.get(key)!
  }
  const towers=city.map((tower,i)=>{
    const {x,z,height:h,width:w}=tower
    const root=new T.Group()
    root.position.set(x,0,z)
    scene.add(root)
    const original=materials[Math.floor(random()*4)]
    const n=sections(tower), length=h/n
    const parts=Array.from({length:n},(_,j)=>{
      const group=new T.Group()
      const body=new T.Mesh(slice(j,n),original)
      body.castShadow=body.receiveShadow=true
      body.scale.set(w,length,w)
      if (tower.landmark) {
        // Invisible hitbox for aiming at the open lattice.
        body.visible=false
        observationTower(root)
      } else {
        group.position.y=(j+.5)*length
        group.add(body)
        root.add(group)
      }
      return {group,body}
    })
    if (tower.landmark) {
      parts[0].body.position.y=h/2
      root.add(parts[0].body)
    } else {
      const roof=parts[n-1].group, y=length/2
      const {color,bands}=tiers[tower.tier]
      box(roof,color,0,y,0,w+.2,.48,w+.2)
      box(roof,0x364e6a,0,y+.25,0,w-.42,.06,w-.42)
      box(roof,color,0,y+.29,0,w-.65,.05,w-.65)
      box(roof,0xdde6e9,-w*.18,y+.54,-w*.14,w*.4,.68,w*.42)
      for(const dz of [-.16,.13]) box(roof,0xb8c5ca,w*.23,y+.44,w*dz,.78,.39,.83)
      for(let band=0;band<bands;band++) {
        box(roof,color,0,y-.7-band*.51,0,w+.10,.3,w+.10)
      }
      if (h>=16) {
        box(roof,0xfffbdd,-.7,y+1.62,-.48,.13,1.68,.13)
        box(roof,0xff3e28,-.7,y+2.54,-.48,.27,.36,.27)
      } else if (i%3===0) box(roof,0xfff2d3,0,-y,0,w+.12,.42,w+.12)
    }
    return {root,parts,original}
  })
  return { towers, selected:materials[4], materials }
}
