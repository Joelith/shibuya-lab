import type { Run } from './race'

// A small synth follows the race clock. All sources share the same mute
// and suspend with the game, including the looping tyre and engine sounds.
export function motor() {
  const ctx=new AudioContext()
  const mix=ctx.createGain()
  mix.gain.value=.48
  mix.connect(ctx.destination)
  function voice(type:OscillatorType| 'noise') {
    const gain=ctx.createGain()
    gain.gain.value=0
    gain.connect(mix)
    if(type==='noise'){
      const src=ctx.createBufferSource()
      const data=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
      const samples=data.getChannelData(0)
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
      src.buffer=data;src.loop=true;src.connect(gain);src.start()
    } else {
      const osc=ctx.createOscillator()
      osc.type=type;osc.connect(gain);osc.start()
      return {gain:gain.gain,freq:osc.frequency}
    }
    return {gain:gain.gain}
  }
  const engine=voice('sawtooth'),tyres=voice('noise'),squeal=voice('sine')
  function note(freq:number,end:number,vol:number,duration:number,type:OscillatorType='triangle') {
    const osc=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime
    osc.type=type;osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(end,t+duration)
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+duration)
    osc.connect(g);g.connect(mix);osc.start();osc.stop(t+duration)
  }
  let beat=0,next=0,last:Run['event'],count=0
  return {
    mute(on:boolean){mix.gain.setTargetAtTime(on?0:.48,ctx.currentTime,.02)},
    pause(){void ctx.suspend()},
    play(){void ctx.resume()},
    close(){void ctx.close()},
    tick(r:Run,remaining:number) {
      const t=ctx.currentTime
      if(remaining>0){
        if(count!==Math.ceil(remaining)){
          count=Math.ceil(remaining);note(494,494,.16,.23)
          next=beat=0
        }
        return
      }
      if(count){note(988,988,.16,.6);count=0}
      const skid=r.drift/90
      engine.freq!.setTargetAtTime(35+(r.speed*3.6%42)*1.2+r.speed+skid*30,t,.05)
      engine.gain.setTargetAtTime(.044,t,.04)
      tyres.gain.setTargetAtTime(r.recovery ? .12 : skid*.065,t,.04)
      squeal.freq!.setTargetAtTime(790+skid*239+Math.sin(r.time*22)*40,t,.05)
      squeal.gain.setTargetAtTime(skid*.036,t,.04)
      if(r.event && r.event!==last) {
        last=r.event
        if(last.label==='Crash'||last.label==='Rollover')note(202,26,.36,.5,'sawtooth')
        else if(last.label==='Banked')note(622,1244,.13,.24)
        else note(395,592,.08,.16)
      }
      if(r.time>=next){
        const root=[55,82.41,65.41,73.42][Math.floor(beat/8)%4]
        const pitch=root*[1,2,1,1.5,1,1.5,2,1][beat%8]
        note(pitch,pitch,.19,.23)
        if(beat%2===0)note(160,36,.38,.14,'sine')
        if(beat%4===2)note(210,107,.09,.14,'square')
        if(beat%2 || r.fever){
          const high=root*[6,8,9,12,8,6,9,8][beat%8]
          note(high,high,.086,.19)
        }
        next=Math.max(next,r.time-.04)+30/(r.fever?174:138)
        beat++
      }
    },
  }
}
