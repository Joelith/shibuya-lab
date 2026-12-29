import { capacity, opening, tolerance, type Run } from './run'

type Brush = CanvasRenderingContext2D
const ink = '#25192a', gold = '#ffcd61', paper = '#fff6d3'
const colors = ['#b85527','#ffc334','#048584','#d73934','#3f5bbb','#fed58a','#eb6048','#22536e','#fb9f22','#47aaa2']
const tau = Math.PI * 2
function box(c: Brush, x: number, y: number, w: number, h: number, r: number, fill: string, line = 0) {
  c.beginPath()
  c.roundRect(x,y,w,h,r)
  c.fillStyle = fill
  c.fill()
  if (line) {
    c.strokeStyle = ink
    c.lineWidth = line
    c.stroke()
  }
}
function oval(c: Brush, x: number, y: number, rx: number, ry: number, fill: string) {
  c.fillStyle = fill
  c.beginPath()
  c.ellipse(x,y,rx,ry,0,0,tau)
  c.fill()
}
function stroke(c: Brush, points: number[], color: string, width: number) {
  c.beginPath()
  c.moveTo(points[0],points[1])
  for (let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1])
  c.lineWidth = width
  c.strokeStyle = color
  c.stroke()
}
function label(c: Brush, value: string, x: number, y: number, size: number, color: string, border = 0) {
  c.font = '900 ' + size + 'px "Helvetica Neue", Arial, "Hiragino Sans", sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  if (border) {
    c.strokeStyle = ink
    c.lineWidth = border
    c.strokeText(value,x,y)
  }
  c.fillStyle = color
  c.fillText(value,x,y)
}

function gate(c: Brush, x: number, scale: number, horizon: number, floor: number, alpha: number) {
  c.save()
  c.globalAlpha *= alpha
  c.translate(640 + x * scale, horizon + (floor-horizon)*scale)
  c.scale(scale,scale*1.085)
  box(c,-opening-85,-7,2*opening+170,19,8,'#42112656')
  for (const side of [-1,1]) {
    const p = (opening+23)*side
    const shade = c.createLinearGradient(p-23,0,p+23,0)
    for (const [stop,color] of ['#831b17','#e53815','#ff6421','#e42e12','#8e171c'].entries()) shade.addColorStop(stop/4,color)
    box(c,p-23,-584,46,584,6,'#de371a',4)
    c.fillStyle = shade
    c.fill()
    box(c,p-23,-564,46,48,1,'#59152973')
    box(c,p-28,-86,56,83,5,'#23243a',3)
    box(c,p-28,-81,56,6,2,'#f4a33f')
    box(c,p-33,-25,66,28,4,'#232238',3)
    box(c,p-30,-22,60,5,2,'#495474')
    box(c,p-32,-581,64,17,4,ink)
    box(c,p-30,-580,60,5,1,gold)
    box(c,p-23,-505,46,12,0,'#841d16')
    const lantern = p + side*59
    stroke(c,[lantern,-540,lantern,-485],ink,4)
    box(c,lantern-13,-491,26,77,4,ink)
    box(c,lantern-25,-482,50,60,22,'#f54d22',3)
    box(c,lantern-17,-481,34,58,15,'#ffa637')
    for(let i=0;i<6;i++) box(c,lantern-22,-472+i*8,44,2,0,'#9e2a194c')
    label(c,'福',lantern,-451,23,ink)
  }
  box(c,-385,-540,770,31,3,'#d92b10',4)
  box(c,-384,-538,768,6,1,'#ff8733')
  box(c,-373,-589,746,23,3,'#c92210',4)
  for (const dy of [0,-10]) {
    c.beginPath()
    c.moveTo(-420,-626+dy)
    c.quadraticCurveTo(0,-572+dy,420,-626+dy)
    c.lineTo(405,-595+dy)
    c.quadraticCurveTo(0,-553+dy,-405,-595+dy)
    c.closePath()
    c.fillStyle = dy ? '#191d33' : '#f75716'
    c.fill()
    c.strokeStyle = ink
    c.lineWidth = 4
    c.stroke()
  }
  box(c,-24,-586,48,79,3,gold,4)
  box(c,-19,-581,38,69,1,'#172239')
  label(c,'京',0,-561,23,gold)
  label(c,'都',0,-532,23,gold)
  c.restore()
}

const level = (index: number) => index === 0 ? 0 : 30 + (index-1)*21.4
function suitcase(c: Brush, i: number, x: number, y: number, angle: number) {
  const w = i ? [107,92,113,98,103,116,96][i%7] : 125
  const h = i ? 22 : 39
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  if (i === capacity-1) box(c,-13,-h/2-6,26,9,4,'#743828',3)
  box(c,-w/2,-h/2,w,h,5,colors[i%colors.length],2.6)
  box(c,-w/2+3,-h/2+2,w-6,3,1,'#fff6af99')
  box(c,-w/2+1,h/2-6,w-2,5,2,'#280b2555')
  box(c,-w/2,-2,w,1,0,'#39182177')
  for (const s of [-1,1]) {
    const p = s * w*.31
    box(c,p-4,-h/2,8,h,1,i%4===2 ? '#fff2b3' : '#643430',1.3)
    box(c,p-4,-4,8,6,1,gold,1.1)
    for(const side of [-1,1]) box(c,s*(w/2-5)-3,side*(h/2-4)-2,6,4,1,'#ffca63')
  }
  box(c,-13,-5,26,10,4,ink)
  box(c,-10,-3,20,4,2,'#d68d42')
  if(i%3 === 0) {
    c.rotate(-.22)
    box(c,14,0,13,8,1,paper)
    oval(c,20,4,2.8,2.8,'#e43e2c')
  }
  c.restore()
}

// Each row has a standing pose followed by knee lift, contact and push-off.
// Mirror the other half of the stride and keep the grip fixed to the handle.
const gripHeight = 521
function team(c: Brush, g: Run, runners: HTMLImageElement, legs: HTMLImageElement, t: number, lobby: boolean) {
  const stride = t * (11 + g.progress*2)
  const step = Math.floor(stride*3/Math.PI)
  const bounce = lobby ? Math.sin(t*3)*1.4 : Math.cos(2*stride)*3.5
  const y = gripHeight - bounce
  c.save()
  c.translate(640 + g.x,0)
  oval(c,0,625,180,14,'#3514256b')
  for(const side of [-1,1]) {
    const hand = side*72
    const body = side*137
    const tilt = g.speed*.00014 + side*Math.min(1,g.tension)*.05
    const facing = lobby ? 1 : (step%6 < 3 ? side : -side)
    const pose = lobby ? 0 : 1 + step%3
    oval(c,body,626,50,9,'#391e3582')
    if (legs.naturalWidth) {
      const w = legs.naturalWidth/4, h = legs.naturalHeight/2
      c.save()
      c.translate(body, y - 12 + 65*side*tilt)
      c.rotate(g.speed*.00022)
      c.scale(facing,1)
      c.drawImage(legs,pose*w,side<0 ? 0 : h,w,h,-71,0,142,121)
      c.restore()
    }
    box(c,hand-13,y-10,26,21,5,gold,4)
    if(runners.naturalWidth) {
      const half = runners.naturalWidth/2
      c.save()
      c.translate(hand,y)
      c.rotate(tilt)
      c.drawImage(runners,side<0 ? 0 : half,0,half,runners.naturalHeight,side<0 ? -114 : -18,-123,132,132)
      c.restore()
    }
  }
  const lean = lobby ? .14*Math.sin(t*1.9) : g.lean
  for(let i=0;i<g.bags;i++) {
    const u = i/(capacity-1)
    const dx = lobby ? lean * 158*u**1.45 : g.offset(i)
    suitcase(c,i,dx + Math.sin(i*4.5)*2,y-level(i)+u*u*lean*lean*35,lean*.52*Math.sqrt(u))
  }
  c.restore()
}

function guide(c: Brush, g: Run) {
  const target = g.next
  if (!target) return
  const p = 640 + target.x
  const aligned = g.fits(target)
  const shade = aligned ? '#4fffc2' : '#ffde54'
  c.save()
  c.translate(p,0)
  box(c,-tolerance,617,tolerance*2,28,12,shade+'92')
  for(const side of [-1,1]) {
    const x = side*tolerance
    const bracket = [x-18*side,618,x,618,x,645,x-18*side,645]
    stroke(c,bracket,ink,10)
    stroke(c,bracket,shade,5)
  }
  const dir = target.x > g.x ? 1 : -1
  box(c,-68,647,136,35,16,'#14192ff2',2)
  if (aligned) stroke(c,[-49,664,-43,670,-33,658],shade,4)
  else stroke(c,[-41-dir*4,658,-41+dir*4,664,-41-dir*4,670],shade,4)
  label(c,(target.at-g.time).toFixed(1) + ' s',11,665,21,shade)
  box(c,-53,676,106*(1-(target.at-g.time)/target.interval),3,1,shade)
  c.restore()
}

export function paint(c: Brush, g: Run, bg: HTMLImageElement, runners: HTMLImageElement, legs: HTMLImageElement,
  lobby: boolean, t: number) {
  c.save()
  c.setTransform(c.canvas.width/1280,0,0,c.canvas.height/720,0,0)
  c.lineJoin = c.lineCap = 'round'
  const age = g.event ? t-g.event.time : Infinity
  const quake = g.event?.kind === 'Earthquake'
  const shake = g.event?.lost ? Math.max(0,1-age/(quake ? .8 : .28))*(quake ? 15 : 6) : 0
  c.translate(Math.sin(t*83)*shake, Math.cos(t*64)*shake)
  if (bg.naturalWidth) c.drawImage(bg,-16,-16,1312,752)
  if(lobby) {
    c.translate(218,0)
    gate(c,0,.89,440,655,1)
  } else {
    const horizon = 450
    // Road markers pass the carriers at an increasing rate.
    const travel = (g.time * (1.55 + 1.1*g.progress)) % 1
    for(let i=0;i<8;i++) {
      const k = ((i+travel)/8)**2
      for(const s of [-1,1]) {
        const x = 640+s*856*k, y = horizon+270*k
        stroke(c,[x,y,x+s*36*k,y+12*k],'#fff6bcbd',6*k+.3)
      }
    }
    for(let i=g.index+1;i>=Math.max(0,g.index-1);i--) {
      const gateInfo = g.gates[i]
      if(!gateInfo) continue
      const d = gateInfo.at-g.time
      const u = d/gateInfo.interval
      if (u > 1.9 || d < -.38) continue
      const scale = d < 0 ? 1-d*1.6 : 1/(1+1.9*u)
      const fade = d < 0 ? 1+d/.38 : Math.min(1,1.9-u)
      gate(c,gateInfo.x,scale,horizon,632,fade)
    }
    if (!g.done) guide(c,g)
  }
  team(c,g,runners,legs,t,lobby)
  if (!lobby) {
    const mark = [630+g.x,635,640+g.x,646,650+g.x,635]
    stroke(c,mark,ink,9)
    stroke(c,mark,paper,4)
  }
  for(const f of g.flying) {
    const dt = t-f.born
    suitcase(c,f.index,640+f.x+dt*f.vx,gripHeight-level(f.index)+dt*(f.vy+615*dt),f.angle+dt*Math.sign(f.vx)*7)
  }
  if (g.event && age < 1 && !lobby) {
    const { kind, lost } = g.event
    c.save()
    c.translate(640 + g.x + (g.x > 0 ? -184 : 184),330-age*65)
    c.rotate(g.x>0 ? -.09 : .09)
    c.globalAlpha = Math.min(1,(1-age)*3)
    const pop = 1+Math.sin(Math.min(1,age*4)*Math.PI)*.19
    c.scale(pop,pop)
    label(c, lost ? kind + '!  −' + lost : 'Clear!',0,0,32,lost ? '#ffbd71' : '#89ffda',8)
    for(let i=0;i<13;i++) {
      const a = i*tau/13
      const r = 76+age*(i%4+1)*30
      c.save()
      c.translate(Math.cos(a)*r, Math.sin(a)*r*.68+age*age*96)
      c.rotate(t*5+i)
      box(c,-3,-5,6,10,1,[gold,paper,'#ff7151'][i%3])
      c.restore()
    }
    c.restore()
  }
  for(let i=0;i<40;i++) {
    const x = ((i*321.4+80*t)%1780)-430
    const y = (i*121.7+t*(41+i%5*9))%725
    c.save()
    c.translate(x + Math.sin(i+t*2)*38,y)
    c.rotate(i + t*3)
    oval(c,0,0,3+i%4,1+Math.abs(Math.sin(i+t))*2,i%2 ? '#ffb5ccdc' : '#ffe3ead9')
    c.restore()
  }
  c.restore()
}
