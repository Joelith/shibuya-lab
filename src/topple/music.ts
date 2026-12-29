import { randomSource } from './chain'

export const musicRate=24000

// Original 120 BPM arcade groove. Wrap note tails across the sixteen-bar loop.
export function skylineLoop() {
  const pcm=new Float32Array(32*musicRate)
  const random=randomSource(929)
  const tau=2*Math.PI
  function note(beat:number,midi:number,voice:'pluck'|'keys'|'bass',gain:number) {
    const start=Math.round(beat*musicRate/2)
    const hz=440*2**((midi-69)/12)
    const length=voice==='keys' ? .61 : voice==='bass' ? .31 : .46
    for(let i=0;i<length*musicRate;i++) {
      const t=i/musicRate,p=tau*hz*t
      const tone=voice==='bass' ? Math.sin(p)+.3*Math.sin(2*p)+.18*Math.sin(3*p) :
        voice==='keys' ? Math.sin(p)*.6+Math.sin(p*1.004)*.4+.23*Math.sin(2*p) :
        Math.sin(p+.83*Math.sin(2*p)*Math.exp(-12*t))+.18*Math.sin(p*3.01)
      const env=Math.min(1,t*210,(length-t)*42)*Math.exp(-3.5*t/length)
      pcm[(start+i)%pcm.length]+=tone*gain*env
    }
  }
  function drum(beat:number,kind:'kick'|'clap'|'hat',gain:number) {
    const start=Math.round(beat*musicRate/2)
    let last=0
    for(let i=0;i<.22*musicRate;i++) {
      const t=i/musicRate, noise=random()*2-1
      const tone=kind==='kick' ? Math.sin(tau*54*t+11*(1-Math.exp(-44*t))) :
        kind==='hat' ? noise-last : noise*.72+Math.sin(tau*192*t)*.28
      last=noise
      pcm[(start+i)%pcm.length]+=tone*gain*Math.min(1,t*750,(.22-t)*60)*
        Math.exp(-t*(kind==='hat'?69:kind==='kick'?19:32))
    }
  }
  const changes=[
    [38,53,57,60,64],[34,53,57,62,65],[41,53,57,60,67],[36,52,55,62,64],
    [38,53,57,60,65],[43,53,58,62,69],[34,53,57,62,65],[33,52,55,61,64],
  ]
  const phrases=[
    [74,0,0,69,72,0,77,76],[0,74,0,0,69,0,65,0],
    [0,69,72,0,0,79,0,77],[76,0,72,0,0,0,0,67],
    [69,0,74,77,0,76,0,72],[0,70,0,74,0,0,79,0],
    [77,0,0,74,0,69,70,0],[0,69,0,64,0,0,0,0],
  ]
  for(let bar=0;bar<16;bar++) {
    const at=bar*4, [bass,...keys]=changes[bar%8]
    for(const off of [0,1.5,2.75,3.5]) note(at+off,bass+(off===2.75?12:0),'bass',.16)
    for(const off of [.5,2,3.25]) for(const pitch of keys) note(at+off,pitch,'keys',.04)
    for(const off of [0,1.75,2.5]) drum(at+off,'kick',.20)
    for(const off of [1,3]) drum(at+off,'clap',.12)
    for(let i=0;i<8;i++) drum(at+i*.5,'hat',i%2 ? .033 : .015)
    phrases[bar%8].forEach((pitch,i)=>{
      if (!pitch) return
      const lead=pitch+(bar>=8 && i<3 ? 12 : 0)
      note(at+i*.5,lead,'pluck',.094)
      note(at+i*.5+.75,lead,'pluck',.022)
    })
  }
  return pcm
}

export class SkylineMusic {
  private gain?:GainNode
  private context?:AudioContext
  private pcm?:Float32Array

  prepare() { return this.pcm ??= skylineLoop() }

  play(context:AudioContext|undefined) {
    if (!context || this.context===context) return
    this.context=context
    const samples=this.prepare()
    const buffer=context.createBuffer(1,samples.length,musicRate)
    buffer.getChannelData(0).set(samples)
    const source=context.createBufferSource()
    source.buffer=buffer
    source.loop=true
    this.gain=context.createGain()
    this.gain.gain.value=0
    source.connect(this.gain).connect(context.destination)
    source.start()
  }
  volume(value:number) {
    if (this.context && this.gain) this.gain.gain.setTargetAtTime(value,this.context.currentTime,.065)
  }
  pause() {
    if (this.context?.state==='running') void this.context.suspend().catch(()=>{})
  }
}
