import { clamp, roadEdge, location, type Frame, type Hazard, type Match, type Run } from './race'

type Point = [number,number]
type Vertex = [number,number,number]
const ink='#0b1029', gold='#ffcd51', blue='#55faff', hot='#ff337d'
const colors=['#be304a','#175ab2','#cc5126','#433391','#077a90']
const horizon=256, focal=780, distance=11.8
const sin=Math.sin,cos=Math.cos
const load=(url:string)=>{const img=new Image(); img.src=url; return img}

// Project the port and articulated truck meshes onto a 1280 × 720 drawing plane.
// The two canvases let a complete truck fade as one layer during a chase.
export function makeView(canvas:HTMLCanvasElement) {
  const bay=load(new URL('./bay.webp',import.meta.url).href)
  const decals=[load(new URL('./tiger.webp',import.meta.url).href),load(new URL('./panda.webp',import.meta.url).href)]
  const scene=canvas.getContext('2d')!
  const layer=document.createElement('canvas')
  layer.width=1280; layer.height=720
  const truckLayer=layer.getContext('2d')!
  let c=scene, camera=0
  function project(x:number,y:number,d:number):Point {
    const scale=focal/Math.max(.2,d)
    return [640+(x-camera)*scale,horizon+(4.7-y)*scale]
  }
  function path(pts:Point[]) {
    c.beginPath()
    c.moveTo(...pts[0])
    for(let i=1;i<pts.length;i++) c.lineTo(...pts[i])
  }
  function poly(points:Point[],fill:string,stroke='',width=1) {
    path(points); c.closePath(); c.fillStyle=fill;c.fill()
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  function line(a:Point,b:Point,color:string,width=1) {
    path([a,b]);c.strokeStyle=color;c.lineWidth=width;c.stroke()
  }
  function oval([x,y]:Point,w:number,h:number,color:string) {
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()
  }
  function light([x,y]:Point,r:number,color:string) {
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
  }
  function text(label:string,[x,y]:Point,s:number,color:string) {
    c.font='italic 1000 '+s+'px system-ui'; c.fillStyle=color;c.textAlign='center';c.fillText(label,x,y)
  }
  function road(run:Run) {
    const surface=c.createLinearGradient(0,horizon,0,720)
    surface.addColorStop(0,'#5f406c');surface.addColorStop(.25,'#303266');surface.addColorStop(1,'#11142c')
    c.fillStyle=surface;c.fillRect(0,0,1280,720)
    if(bay.naturalWidth){
      const w=bay.naturalWidth,h=bay.naturalHeight
      // Extra width comes from the far skyline, preserving the moon's aspect ratio.
      const left=-30-camera*2, cut=387*w*.3/h
      c.drawImage(bay,0,0,w*.3,h,left,-4,cut,387)
      c.drawImage(bay,w*.3,0,w*.7,h,left+cut-1,-4,1341-cut,387)
    }
    const edgeAt=(depth:number)=>roadEdge(run.z+depth-distance)
    const depths=Array.from({length:46},(_,i)=>4+i*4)
    const rim=(side:number)=>depths.map(d=>project(side*(edgeAt(d)+1),0,d))
    const outline=[...rim(-1),...rim(1).reverse()]
    poly(outline,'#161a3c')
    // Keep a narrow strip of the bay visible beyond each quay wall.
    c.save()
    path(outline)
    c.clip()
    c.fillStyle=surface;c.fillRect(0,276,1280,444)
    for(const side of [-1,1]) {
      const color=side<0?hot:blue
      for(let i=0;i<3;i++){
        const [x,y]=project(side*(8-i),0,12+i*12)
        light([x,y],260,color+'50')
        for(let n=0;n<66;n++){
          const u=(n*17.82+run.z*2)%330
          const pos=x+sin(n*157)*80+(u-165)*side*1.38
          c.fillStyle=color+'29';c.fillRect(pos,y+u-165,30+15*sin(n),1+n%3)
        }
      }
      for(let z=13-run.z%10;z<160;z+=10) {
        const a=side*edgeAt(z)/2,b=side*edgeAt(z+4.8)/2
        poly([project(a,0,z),project(a+.13,0,z),project(b+.13,0,z+4.8),project(b,0,z+4.8)],'#e6eeff86')
      }
      for(const offset of [-.25,.15]){
        const border=(x:number)=>depths.map(d=>project(side*(edgeAt(d)+x),0,d))
        poly([...border(offset),...border(offset+.13).reverse()],offset>0?color:gold)
      }
      for(let z=7-run.z%5;z<160;z+=5)
        line(project((edgeAt(z)+.1)*side,0,z),project((edgeAt(z+1)+1)*side,0,z+1),gold,focal*.48/z)
    }
    for(let z=18-run.z%12;z<120;z+=12)line(project(-12,0,z),project(12,0,z),'#02072170',13/z)
    c.restore()
    for(const side of [-1,1]){
      let last:Point|undefined
      for(let i=run.tape.length-1;i>=0 && i>run.tape.length-100;i-=3){
        const f=run.tape[i],d=distance+f.z-run.z
        if(d<5)break
        const a=f.angle*Math.PI/180
        const p=project(f.x+side*.87*cos(a)-sin(a),0,d-cos(a)-side*.87*sin(a))
        if(last && f.drift>14 && f.height<.1)line(last,p,'#09091cbd',190/d)
        last=p
      }
    }
  }

  // Axis-aligned harbour geometry, drawn back to front.
  function box(x:number,y:number,d:number,w:number,h:number,l:number,paint:string,shade=ink) {
    const a=x-w/2,b=x+w/2
    const face=(v:number)=>[project(v,y,d),project(v,y+h,d),project(v,y+h,d+l),project(v,y,d+l)]
    if(a>camera)poly(face(a),shade)
    if(b<camera)poly(face(b),shade)
    if(y+h<4.7)poly([project(a,y+h,d),project(b,y+h,d),project(b,y+h,d+l),project(a,y+h,d+l)],'#8787bb')
    poly([project(a,y,d),project(b,y,d),project(b,y+h,d),project(a,y+h,d)],paint,ink,1)
  }
  function container(x:number,y:number,d:number,w:number,paint:string,arrow=0) {
    box(x,y,d,w,3.3,4.4,paint,'#1d264f')
    const s=focal/d
    const [left,top]=project(x-w/2,y+3.3,d)
    const width=w*s
    if(left>1280 || left+width<0)return
    c.fillStyle='#17072e55'
    for(let i=.17;i<w-.12;i+=.38)c.fillRect(left+i*s,top+s*.14,s*.19,3*s)
    c.fillStyle='#ffc5dc88';c.fillRect(left,top,width,.09*s)
    c.fillStyle=ink;c.fillRect(left,top+2.88*s,width,.35*s)
    for(let i=.1;i<w-.35;i+=.7)line([left+i*s,top+3.19*s],[left+(i+.26)*s,top+2.92*s],gold,s*.19)
    if(arrow) {
      const n=Math.min(3,Math.floor(w/1.35))
      for(let i=0;i<n;i++){
        const cx=x+arrow*(w/2-1-i*1.25)
        const pts:Point[]=[[-.68,2.55],[.04,2.55],[.83,1.6],[.04,.65],[-.68,.65],[.07,1.6]]
        poly(pts.map(([a,b])=>project(cx+a*arrow,y+b,d)), '#fff08a',ink,.055*s)
      }
      const p=project(x+arrow*(w/2-.1),y+1.66,d)
      light(p,s*1.6,'#fff67b83');line([p[0],top],[p[0],top+3.24*s],'#fff7a2',s*.17)
      light(project(x+arrow*(w/2-.1),0,d),s*1.6,'#ffba4155')
    } else if(w>4)text('大阪港',project(x,y+1.23,d),s*.9,'#ffe6d599')
  }
  function scenery(d:number,index:number,fever:boolean) {
    const s=focal/d
    for(const side of [-1,1]){
      const col=side<0?hot:blue
      const rail=(z:number,h:number)=>project(side*(roadEdge(index*16+z)+.4),h,d+z)
      for(let j=0;j<16;j+=4) {
        const p=rail(j,.48)
        line(p,rail(j+4,.48),col,focal*.12/(d+j))
        line(p,rail(j,0),ink,focal*.14/(d+j))
      }
      if(fever && side===1){
        box(25,0,d,18,9,16,'#343865','#1a234d')
        for(let j=0;j<4;j++)box(16.2,6,d+j*4,.5,.7,1.1,gold,gold)
        box(25,1.5,d,18,.65,16,'#ad374b','#ae274f')
        box(25,8.7,d,18,.35,16,'#b3bee4','#a2aedc')
        if(index%7===0){
          box(23,9,d,11,7,13,'#b4b8ca','#8b91b3')
          box(23,14,d,12,1.45,14,'#111633','#293354')
          for(let j=0;j<6;j++)box(17,14.2,d+j*2,.3,.91,1.4,blue,blue)
          box(22,16,d,1,6,1,ink)
          box(22,20,d,6,.3,.3,ink)
          light(project(22,22,d),s,hot)
        }else{
          for(let j=0;j<2;j++)container(22,9+j*3.3,d,9,colors[(j+index)%5])
        }
        continue
      }
      if(index%3!==0) {
        const x=side*17
        for(let k=0;k<=index%4;k++)container(x,k*3.3,d,9,colors[(index+k+(side+1))%5])
      } else {
        for(const dx of [0,5]){
          box((13+dx)*side,0,d,.77,15,1,'#c6425f')
          line(project((13+dx)*side,0,d),project((18-dx)*side,14,d),'#ed4b62',s*.3)
        }
        box(12*side,14,d,18,1.1,1,'#db395d')
        line(project(4*side,15,d),project(15*side,20,d),ink,s*.1)
        line(project(15*side,20,d),project(17*side,14,d),ink,s*.22)
        light(project(15*side,20,d),s,'#ff344c')
      }
      const p=project(side*11.8,6,d)
      line(project(side*11.8,0,d),p,ink,s*.14)
      light(p,1.7*s,col);oval(p,.33*s,.1*s,'#ffffff')
    }
  }

  function obstacle(h:Hazard,d:number,t:number) {
    const {x,y}=location(h,t),w=h.width,s=focal/d
    if(h.kind==='gate'||h.kind==='lift') {
      const edge=roadEdge(h.z)
      for(const sign of [-1,1]){
        const boundary=x+sign*w/2, len=edge+.65-sign*boundary
        const cx=boundary+sign*len/2
        if(h.kind==='lift'){
          for(const v of [-1,1])line(project(cx+v*len*.4,y+3,d),project(cx+v*len*.4,16,d),ink,s*.07)
          line(project(boundary,0,d),project(sign*edge,0,d),hot,s*.18)
        }
        container(cx,y,d,len,sign<0?'#d44332':'#255ac4',-sign)
      }
    }else if(h.kind==='ramp'){
      poly([project(x-w/2,0,d),project(x+w/2,0,d),project(x+w/2,1,d+5),project(x-w/2,1,d+5)],'#0078aa',blue,s*.12)
      for(let j=1;j<=4;j++)for(const side of [-1,1])
        line(project(x+side*1.8,j*.2,d+j),project(x,j*.2,d+j+.9),blue,s*.14)
    }else if(h.kind==='oil'){
      oval(project(x,.03,d),s*w*.58,s*.43,'#08081b')
      for(let j=0;j<4;j++)oval(project(x+sin(j)*.7,.04,d+j*.25),s*.6,s*.07,j%2?hot:'#8559ff')
      text('OIL',project(x,.24,d),s*.47,'#fff')
    }else{
      const fork=h.kind==='forklift'
      for(const v of [-1,1])box(x+v,0,d,.74,.92,2,ink)
      box(x,.6,d,w,1.4,2.5,'#e68d25')
      box(x,2,d+.24,2.5,1.2,2,'#75bae3')
      if(fork)for(const v of [-1,1]) box(x+v*.9,.15,d-.1,.2,3.55,1,ink)
      else box(x,3.2,d+.24,w,.65,5,'#ed5428')
      text('危険',project(x,.96,d),s*.68,ink)
      light(project(x,3.75,d),s*1.4,'#ff5522');oval(project(x,3.75,d),s*.24,s*.19,gold)
    }
  }

  function truck(f:Frame,driver:number,d:number) {
    const yaw=f.angle*Math.PI/180+(f.rolling?0:f.spin)
    const tilt=f.tilt+(f.rolling?f.spin:0)
    const scale=focal/d, color=driver?'#1153e2':'#df1b39',mid=driver?'#09349c':'#9b102b', trim=driver?blue:gold
    const base=f.height+Math.abs(sin(f.tilt))*.94
    function rotate([x,y,z]:Vertex):Vertex {
      const a=x*cos(tilt)-(y-1.2)*sin(tilt)
      return [f.x+a*cos(yaw)+z*sin(yaw),base+1.2+x*sin(tilt)+(y-1.2)*cos(tilt),d+z*cos(yaw)-a*sin(yaw)]
    }
    const faces:{depth:number;pts:Point[];fill:string}[]=[]
    function face(vertices:Vertex[],fill:string){
      const world=vertices.map(rotate)
      const pts=world.map(v=>project(...v))
      const [a,b,c]=pts
      if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])<=0)return
      faces.push({depth:world.reduce((sum,v)=>sum+v[2],0)/vertices.length,pts,fill})
    }
    function block(x:number,y:number,z:number,w:number,h:number,l:number,paint:string,side=paint,top=paint) {
      const a=x-w/2,b=x+w/2,u=y+h,v=z+l
      face([[a,u,z],[b,u,z],[b,y,z],[a,y,z]],paint)
      face([[b,u,v],[a,u,v],[a,y,v],[b,y,v]],paint)
      face([[a,u,v],[a,u,z],[a,y,z],[a,y,v]],side)
      face([[b,u,z],[b,u,v],[b,y,v],[b,y,z]],side)
      face([[a,u,v],[b,u,v],[b,u,z],[a,u,z]],top)
      face([[a,y,z],[b,y,z],[b,y,v],[a,y,v]],ink)
    }
    function wheel(x:number,z:number) {
      const point=(j:number,offset:number,r=.46):Vertex=>[x+offset,.46+r*cos(j*Math.PI/8),z+r*sin(j*Math.PI/8)]
      for(let j=0;j<16;j++){
        face([point(j,-.2),point(j,.2),point(j+1,.2),point(j+1,-.2)],j%2?'#45475b':'#111326')
      }
      for(const dir of [-1,1]){
        const pts=Array.from({length:16},(_,i)=>point(i*dir,.2*dir))
        face(pts,ink)
        face(pts.map((_,i)=>point(i*dir,.218*dir,.28)),trim)
        face(pts.map((_,i)=>point(i*dir,.24*dir,.17)),'#475175')
      }
    }
    block(0,.43,-1.84,2,.42,3.6,mid,color)
    block(0,.85,-1.81,2.12,2.05,2.08,'decal','decal',color)
    block(0,.8,.29,1.9,.86,1.64,color,mid,trim)
    block(0,1.66,.32,1.84,.89,1.42,'#253462','#1a315c')
    block(0,2.54,.28,1.99,.15,1.58,color,color,trim)
    block(0,.455,-1.97,2.18,.095,.26,'#96b4d9')
    block(0,.67,1.8,1.8,.24,.26,mid)
    wheel(0,1.45)
    for(const dir of [-1,1]){
      wheel(dir*.98,-1.54)
      block(dir*.99,.52,-1.94,.15,2.39,.09,trim)
      block(dir*.74,.53,-1.95,.45,.24,.14,'#ff4155')
      block(dir*.82,.57,-1.98,.15,.15,.1,'#fff6cf')
      block(dir*.92,1.6,.4,.1,1,.11,color)
      block(dir*.92,1.6,1.6,.1,1,.11,color)
      block(dir*.97,1.39,.5,.08,.12,1.3,trim)
      block(dir*1.09,1.82,1.44,.2,.38,.2,trim)
    }
    faces.sort((a,b)=>b.depth-a.depth)
    const image=decals[driver]
    for(const {pts,fill} of faces) {
      if(fill!=='decal'||!image.naturalWidth) {
        poly(pts,fill==='decal'?mid:fill,ink,Math.max(.5,scale*.018));continue
      }
      // Subdivide the foreshortened cargo panels into narrow affine strips.
      const [a,b,e,g]=pts
      const N=12
      for(let j=0;j<N;j++){
        const t=j/N,xx=a[0]+(b[0]-a[0])*t,yy=a[1]+(b[1]-a[1])*t
        c.save()
        c.transform((b[0]-a[0])/N,(b[1]-a[1])/N,g[0]+(e[0]-g[0])*t-xx,g[1]+(e[1]-g[1])*t-yy,xx,yy)
        c.drawImage(image,t*image.width,0,image.width/N,image.height,0,0,1.06,1.01)
        c.restore()
      }
    }
    if(cos(yaw)>.25){
      const p=project(...rotate([0,.655,-2]))
      const w=scale*.78*cos(yaw)
      c.save();c.translate(...p);c.rotate(-tilt)
      c.fillStyle=gold;c.fillRect(-w/2,-scale*.127,w,scale*.26)
      text(driver?'大阪 02':'大阪 01',[0,scale*.065],scale*.16,ink);c.restore()
      for(const sign of [-1,1])light(project(...rotate([sign*.78,.65,-2])),scale*.6,'#ff274194')
    }
  }

  function effects(run:Run,d:number) {
    if(run.drift<16 && !run.recovery)return
    const sparks=run.recovery || run.event?.label==='Scrape' && run.time-run.event.at<.4
    for(let i=0;i<32;i++){
      const u=(i/32+run.time*1.72)%1
      const dir=i%2?1:-1
      const x=run.x+dir*(.9+u*1.92)+sin(i*17)*.38
      const p=project(x,.25+u*(1+sin(i)),d-1-u*4)
      oval(p,8+46*u,7+39*u,'rgba(193,222,255,'+(.55*(1-u))+')')
      if(sparks || Math.abs(run.tilt)>.29)line(p,[p[0]+dir*(9+u*47),p[1]-sin(i)*24],i%3?gold:'#fff',3*(1-u))
    }
  }
  return (match:Match)=>{
    const r=match.run,ghost=match.ghost
    camera=r.x*.78
    c=scene;c.lineJoin='round'
    road(r)
    const objects:{d:number;paint:()=>void}[]=[]
    for(let i=Math.floor(r.z/16);i*16<r.z+175;i++){
      const d=i*16-r.z+distance
      if(d>1)objects.push({d,paint:()=>scenery(d,i,r.fever)})
    }
    for(const h of r.obstacles) {
      const d=h.z-r.z+distance-2.2
      if(d>3 && d<180)objects.push({d,paint:()=>{
        // Keep the driver visible when passing through a container.
        if((r.immunity || r.recovery) && d<distance+4)c.globalAlpha=.3
        obstacle(h,d,r.time)
        c.globalAlpha=1
      }})
    }
    if(ghost){
      const d=distance+ghost.z-r.z
      if(d>6 && d<165)objects.push({d:d-.01,paint:()=>{
        c=truckLayer;c.clearRect(0,0,1280,720);truck(ghost,1-match.driver,d)
        c.globalCompositeOperation='source-atop';c.fillStyle='#54eeff9c';c.fillRect(0,0,1280,720)
        c.globalCompositeOperation='source-over';c=scene
        c.globalAlpha=Math.abs(d-distance)<1 && Math.abs(ghost.x-r.x)<1.6?.26:.58;c.drawImage(layer,0,0);c.globalAlpha=1
        const tag=project(ghost.x,3.55+ghost.height,d)
        const size=clamp(focal*.3/d,13,22)
        c.fillStyle='#03172cd9';c.fillRect(tag[0]-size*2.7,tag[1]-size,size*5.4,size*1.32)
        text('GHOST ▾',tag,size,blue)
      }})
    }
    objects.push({d:distance,paint:()=>{
      const p=project(r.x,0,distance)
      oval(p,133,41,'#040718be');light(p,128,(match.driver?blue:hot)+'75')
      truck(r,match.driver,distance)
      effects(r,distance)
    }})
    objects.sort((a,b)=>b.d-a.d).forEach(o=>o.paint())
    if(ghost) {
      // A separate chase camera keeps the replay visible even when behind.
      c.save()
      c.translate(1156,551);c.scale(.3,.3);c.translate(-640,-475)
      camera=ghost.x
      truck(ghost,1-match.driver,distance)
      c.restore()
    }
  }
}
