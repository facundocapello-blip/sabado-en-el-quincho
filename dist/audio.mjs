export function createAudio(){
  const AudioCtx=typeof window!=='undefined'&&(window.AudioContext||window.webkitAudioContext)
  let ctx=null,master=null,noiseBuf=null,muted=false
  const last=new Map()
  function ensure(){
    if(!AudioCtx)return null
    if(!ctx){
      ctx=new AudioCtx()
      master=ctx.createGain()
      master.gain.value=muted?0:.85
      master.connect(ctx.destination)
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{})
    return ctx
  }
  function unlock(){ensure()}
  function ready(tag,cooldown=.05){
    if(muted)return null
    const c=ensure()
    if(!c||c.state!=='running')return null
    const now=c.currentTime
    if(now-(last.get(tag)||-1)<cooldown)return null
    last.set(tag,now)
    return {c,t:now}
  }
  function getNoise(c){
    if(noiseBuf&&noiseBuf.sampleRate===c.sampleRate)return noiseBuf
    const len=Math.floor(c.sampleRate*.25)
    const buf=c.createBuffer(1,len,c.sampleRate)
    const data=buf.getChannelData(0)
    for(let i=0;i<len;i++)data[i]=Math.random()*2-1
    noiseBuf=buf
    return buf
  }
  function tone(c,t,freq,endFreq,dur,type='triangle',vol=.18,attack=.006){
    const osc=c.createOscillator(),g=c.createGain()
    osc.type=type
    osc.frequency.setValueAtTime(freq,t)
    if(endFreq&&endFreq!==freq)osc.frequency.exponentialRampToValueAtTime(Math.max(20,endFreq),t+dur)
    g.gain.setValueAtTime(.0001,t)
    g.gain.linearRampToValueAtTime(vol,t+attack)
    g.gain.exponentialRampToValueAtTime(.0001,t+dur)
    osc.connect(g);g.connect(master)
    osc.start(t);osc.stop(t+dur+.02)
  }
  function noise(c,t,freq,q,dur,vol=.16){
    const src=c.createBufferSource()
    src.buffer=getNoise(c)
    const filter=c.createBiquadFilter()
    filter.type='bandpass';filter.frequency.setValueAtTime(freq,t);filter.Q.setValueAtTime(q,t)
    const g=c.createGain()
    g.gain.setValueAtTime(.0001,t)
    g.gain.linearRampToValueAtTime(vol,t+.004)
    g.gain.exponentialRampToValueAtTime(.0001,t+dur)
    src.connect(filter);filter.connect(g);g.connect(master)
    src.start(t);src.stop(t+dur+.02)
  }
  function pick(){
    const r=ready('pick',.1);if(!r)return
    noise(r.c,r.t,1400,2.2,.04,.12)
    tone(r.c,r.t,523.25,523.25,.13,'triangle',.16)
    tone(r.c,r.t+.075,783.99,783.99,.18,'triangle',.18)
  }
  function kick(){
    const r=ready('kick',.12);if(!r)return
    tone(r.c,r.t,165,46,.15,'sine',.3,.004)
    noise(r.c,r.t,880,1.4,.055,.18)
  }
  function serveImpact(){
    const r=ready('serve',.2);if(!r)return
    tone(r.c,r.t,195,72,.13,'sine',.28,.003)
    noise(r.c,r.t,1550,2.4,.04,.16)
    const notes=[523.25,659.25,783.99,1046.5]
    notes.forEach((f,i)=>tone(r.c,r.t+.05+i*.08,f,f,.26,'triangle',.15,.008))
  }
  function kichiGoal(){
    const r=ready('kichi',.5);if(!r)return
    for(const [off,dur] of [[0,.09],[.12,.19]]){
      const t0=r.t+off
      const osc=r.c.createOscillator(),lfo=r.c.createOscillator(),lfoG=r.c.createGain(),g=r.c.createGain()
      osc.type='sine';osc.frequency.setValueAtTime(2420,t0);osc.frequency.linearRampToValueAtTime(2580,t0+dur)
      lfo.frequency.setValueAtTime(29,t0);lfoG.gain.setValueAtTime(75,t0)
      lfo.connect(lfoG);lfoG.connect(osc.frequency)
      g.gain.setValueAtTime(.0001,t0);g.gain.linearRampToValueAtTime(.11,t0+.012);g.gain.exponentialRampToValueAtTime(.0001,t0+dur)
      osc.connect(g);g.connect(master)
      osc.start(t0);lfo.start(t0);osc.stop(t0+dur+.02);lfo.stop(t0+dur+.02)
    }
  }
  function loisBark(){
    const r=ready('lois',.45);if(!r)return
    for(const off of [0,.105]){
      const t0=r.t+off
      tone(r.c,t0,520,790,.045,'triangle',.12,.004)
      tone(r.c,t0+.04,760,410,.065,'triangle',.11,.004)
    }
  }
  function lose(reason){
    const r=ready('lose',.25);if(!r)return
    if(reason==='lois')loisBark()
    tone(r.c,r.t,392,349.23,.14,'triangle',.16)
    tone(r.c,r.t+.12,329.63,246.94,.22,'triangle',.17)
  }
  function step(carrying){
    const r=ready('step',carrying?.27:.21);if(!r)return
    const jitter=.93+Math.random()*.14
    tone(r.c,r.t,(carrying?195:245)*jitter,(carrying?110:140)*jitter,.04,'sine',.032,.003)
  }
  function ui(high=true){
    const r=ready('ui',.07);if(!r)return
    tone(r.c,r.t,high?520:330,high?620:280,.055,'triangle',.09,.004)
  }
  function sizzle(intensity=1){
    const r=ready('sizzle',.14);if(!r)return
    const v=Math.min(1.2,Math.max(.35,Number(intensity)||1))
    noise(r.c,r.t,3200,1.1,.18,.11*v)
    noise(r.c,r.t+.04,5400,1.8,.16,.07*v)
  }
  function splash(bright=true){
    const r=ready('splash',.12);if(!r)return
    noise(r.c,r.t,bright?1950:1200,1.4,.11,.13)
    tone(r.c,r.t,bright?420:290,bright?760:480,.07,'sine',.11,.005)
    tone(r.c,r.t+.055,bright?640:410,bright?980:620,.08,'sine',.09,.005)
  }
  function kiss(){
    const r=ready('kiss',.18);if(!r)return
    tone(r.c,r.t,360,1180,.055,'sine',.14,.003)
    noise(r.c,r.t+.038,2600,3.2,.035,.09)
    tone(r.c,r.t+.07,659.25,987.77,.11,'triangle',.1,.006)
  }
  function fanfare(stars=3){
    const r=ready('fanfare',.35);if(!r)return
    const n=Math.min(3,Math.max(1,Math.round(Number(stars)||1)))
    const chord=n===3?[523.25,659.25,783.99,1046.5]:n===2?[523.25,659.25,783.99]:[440,523.25]
    chord.forEach((f,i)=>tone(r.c,r.t+i*.075,f,f,.28,'triangle',.14,.008))
  }
  function setMuted(next){
    muted=Boolean(next)
    if(master&&ctx)master.gain.setTargetAtTime(muted?0:.85,ctx.currentTime,.02)
    return muted
  }
  function toggleMute(){
    ensure()
    const next=setMuted(!muted)
    if(!next)ui(true)
    return next
  }
  function suspend(){if(ctx&&ctx.state==='running')ctx.suspend().catch(()=>{})}
  function resume(){if(ctx&&ctx.state==='suspended'&&!muted)ctx.resume().catch(()=>{})}
  return {unlock,pick,kick,serveImpact,kichiGoal,loisBark,lose,step,ui,sizzle,splash,kiss,fanfare,setMuted,toggleMute,isMuted:()=>muted,suspend,resume}
}
