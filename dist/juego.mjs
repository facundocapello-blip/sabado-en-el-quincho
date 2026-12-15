import {fresh,step,act,intent,spots} from './reglas.mjs'
import {createAudio} from './audio.mjs'
const $=id=>document.getElementById(id)
const canvas=$('mundo'), hud=$('hud'), modal=$('modal'), stick=$('pad'), button=$('action'), stats=$('stats'), muteBtn=$('mute')
const state=fresh(), keys=new Set(), stickInput={x:0,y:0}, completedRoutes=new Set()
const audio=createAudio()
const verbs={pick:'Agarrar tabla',serve:'Apoyar tabla',kick:'Patear pelota',again:'Revancha'}
const portrait=matchMedia('(orientation: portrait)')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let pointer=null,press=null,paused=false,dialog='',toast='',until=0,ready=false,scene
let lastVerb='',hitStop=0,lastPointerAct=0,serveSoundPlayed=false,lastStepMark=0
if(navigator.maxTouchPoints||matchMedia('(pointer:coarse)').matches)hud.classList.add('touch')
function reset(){
  keys.clear();pointer=null;press=null
  stickInput.x=stickInput.y=0
  $('knob').style.transform=''
}
function notify(message,duration=3){
  toast=message;until=state.time+duration
}
function syncMute(){
  const muted=audio.isMuted()
  muteBtn.setAttribute('aria-pressed',String(muted))
  muteBtn.setAttribute('aria-label',muted?'Activar sonido':'Silenciar sonido')
}
function toggleMute(){
  audio.toggleMute()
  syncMute()
}
function formatSeconds(sec){
  return sec.toFixed(1).replace('.',',')+' s'
}
function renderStats(){
  stats.textContent=''
  const items=[
    {text:'⏱ '+formatSeconds(state.elapsed),cls:'chip'},
    {text:completedRoutes.has('atajo')?'Atajo ✓':'Atajo · pendiente',cls:'chip '+(completedRoutes.has('atajo')?'done':'todo')},
    {text:completedRoutes.has('tele')?'Tele ✓':'Tele · pendiente',cls:'chip '+(completedRoutes.has('tele')?'done':'todo')}
  ]
  for(const item of items){
    const span=document.createElement('span')
    span.className=item.cls
    span.textContent=item.text
    stats.appendChild(span)
  }
  stats.hidden=false
}
function action(){
  audio.unlock()
  if(!ready||portrait.matches||state.phase==='won'&&state.time-state.winTime<.86)return
  if(paused){pause();return}
  const any=act(state)
  if(any==='pick'){
    audio.pick()
    notify(state.onWest?'Lois está en la tele. ¡Atajo libre!':'Pateá para despejar el atajo')
  }
  if(any==='kick'){
    audio.kick()
    if(!reduced.matches)hitStop=.045
    notify(state.onWest?'¡Atajo libre!':'¡Pasá por la tele!')
  }
  if(any==='serve'){
    serveSoundPlayed=false
    if(state.route)completedRoutes.add(state.route)
  }
  if(any==='again'){
    audio.ui(true)
    reset();until=0;hitStop=0;serveSoundPlayed=false;lastStepMark=0
  }
  if(!any){
    audio.ui(false)
    notify(state.phase==='walk'?'Acercate a la tabla':'Buscá el lugar marcado en la mesa',1.6)
  }
  sync()
}
function pause(){
  audio.unlock()
  if(!ready||['won','lost'].includes(state.phase))return
  paused=!paused;reset();audio.ui(!paused);sync()
}
$('pause').onclick=pause
muteBtn.onclick=toggleMute
$('accept').onclick=action
syncMute()
window.addEventListener('pointerdown',()=>audio.unlock(),{passive:true})
function lostFocus(){
  reset()
  audio.suspend()
  if(ready&&!paused&&state.elapsed>0&&!portrait.matches)pause()
}
window.addEventListener('blur',lostFocus)
window.addEventListener('focus',()=>audio.resume())
document.addEventListener('visibilitychange',()=>{if(document.hidden)lostFocus();else audio.resume()})
window.addEventListener('resize',()=>{reset();scene?.resize()})
window.addEventListener('keydown',e=>{
  audio.unlock()
  if(!ready||portrait.matches||e.metaKey||e.altKey||e.ctrlKey)return
  if(e.code==='Escape'){if(!e.repeat)pause();return}
  if(e.code==='KeyM'){if(!e.repeat)toggleMute();return}
  if(['KeyE','Space','Enter'].includes(e.code)){
    if(e.code!=='KeyE'&&e.target instanceof HTMLButtonElement)return
    e.preventDefault(); if(!e.repeat)action();return
  }
  if(!paused&&/^(Arrow(Left|Up|Right|Down)|Key[WASD])$/.test(e.code)){e.preventDefault();keys.add(e.code)}
})
window.addEventListener('keyup',e=>keys.delete(e.code))
stick.onpointerdown=e=>{
  if(pointer!==null)return
  audio.unlock()
  e.preventDefault();pointer=e.pointerId;stick.setPointerCapture(pointer);stick.onpointermove(e)
}
stick.onpointermove=e=>{
  if(e.pointerId!==pointer)return
  const rect=stick.getBoundingClientRect(),r=rect.width*.32
  const x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2
  const n=Math.max(r,Math.hypot(x,y))
  stickInput.x=x/n;stickInput.y=y/n
  $('knob').style.transform='translate('+x*r/n+'px,'+y*r/n+'px)'
}
stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{
  if(pointer!==e.pointerId)return
  pointer=null;stickInput.x=stickInput.y=0;$('knob').style.transform=''
}
function withinActionMargin(x,y){
  const rect=button.getBoundingClientRect(),pad=24
  return x>=rect.left-pad&&x<=rect.right+pad&&y>=rect.top-pad&&y<=rect.bottom+pad
}
button.onpointerdown=e=>{
  audio.unlock()
  if(press===null){
    press=e.pointerId
    try{button.setPointerCapture(press)}catch{}
  }
}
button.onpointercancel=button.onlostpointercapture=e=>{if(e.pointerId===press)press=null}
button.onpointerup=e=>{
  if(press!==e.pointerId)return
  press=null
  if(withinActionMargin(e.clientX,e.clientY)||button.contains(document.elementFromPoint(e.clientX,e.clientY))){
    lastPointerAct=performance.now()
    action()
  }
}
button.onclick=()=>{
  if(performance.now()-lastPointerAct<350)return
  action()
}
function set(el,value){if(el.textContent!==value)el.textContent=value}
function sync(){
  const {phase,reason,route}=state
  const mode=phase==='won'&&state.time-state.winTime<.86?'':paused?'pause':phase==='won'||phase==='lost'?phase:''
  if(dialog!==mode){
    dialog=mode;modal.hidden=!mode;hud.hidden=!!mode;reset()
    if(mode){
      const bothDone=completedRoutes.has('atajo')&&completedRoutes.has('tele')
      const winDesc=bothDone
        ?(route==='atajo'?'¡Llegaste por el atajo y ya completaste los dos caminos del quincho!':'¡Llegaste por la tele y ya completaste los dos caminos del quincho!')
        :(route==='atajo'?'Llegaste por el atajo. ¿Probás por la tele?':'¡Qué vuelta! La tabla llegó por la tele.')
      const [title,desc,label]=mode==='pause'?['Pausa','Llevá la tabla a la mesa. Si pateás la pelota, Lois cambia de lado.','Seguir']:
      mode==='won'?['¡A comer!',winDesc,'Revancha']:
      reason==='lois'?['¡Lois te alcanzó!',state.round%2?'Dejá la pelota quieta y tomá el atajo.':'Pateá la pelota junto a la parrilla o pasá por la tele.','Revancha']:
      ['¡Gol de Kichi!','Se levantó de golpe. Pasá por detrás o dejalo festejar.','Revancha']
      set(modal.querySelector('h2'),title);set(modal.querySelector('p'),desc);set($('accept'),label)
      if(mode==='won')renderStats()
      else stats.hidden=true
    }
  }
  if(phase==='won')hud.hidden=true
  if(mode||phase==='won')return
  const verb=intent(state)
  if(verb&&!lastVerb){
    button.classList.remove('pop')
    void button.offsetWidth
    button.classList.add('pop')
  }
  lastVerb=verb
  const msg=phase==='walk'?'Buscá la tabla en la parrilla':'Llevá la tabla a la mesa'
  set($('objective'),msg)
  set($('verb'),verbs[verb]||'Acción')
  if(button.ariaLabel!==$('verb').textContent||!button.hasAttribute('aria-disabled')){button.setAttribute('aria-label',$('verb').textContent);button.setAttribute('aria-disabled',String(!verb))}
  const point=phase==='walk'?spots.pick:spots.serve
  const pos=scene.project(point.x,1.42+.09*Math.sin(state.time*4),phase==='walk'?-4.05:.83)
  $('marker').style.left=pos.x+'px';$('marker').style.top=pos.y+'px'
  const kichiWarn=state.kichiTriggered&&state.cheer<2.95
  const info=kichiWarn?(state.cheer<.45?'¡Gol en la tele! ¡Ojo con Kichi!':'¡Ojo con Kichi!'):state.time<until?toast:state.following?'¡Lois te sigue!':''
  const notice=$('notice')
  notice.hidden=!info
  notice.classList.toggle('warn',Boolean(kichiWarn||state.following))
  set(notice,info)
}
function update(dt){
  if(!ready||portrait.matches||paused)return
  const stepDt=Math.min(dt,.1)
  if(hitStop>0){
    hitStop=Math.max(0,hitStop-stepDt)
    scene.paint(state);sync();return
  }
  const prevPhase=state.phase,prevKichi=state.kichiTriggered,prevFollow=state.following
  const has=(a,b)=>Number(keys.has(a)||keys.has(b))
  const x=has('KeyD','ArrowRight')-has('KeyA','ArrowLeft')+stickInput.x
  const y=has('KeyS','ArrowDown')-has('KeyW','ArrowUp')+stickInput.y
  const {cos,sin}=scene
  if(Math.hypot(x,y)>.12)step(state,x*cos+y*sin,y*cos-x*sin,stepDt)
  else step(state,0,0,stepDt)
  if(!prevKichi&&state.kichiTriggered)audio.kichiGoal()
  if(!prevFollow&&state.following)audio.loisBark()
  if(prevPhase==='carry'&&state.phase==='lost'){
    audio.lose(state.reason)
    if(!reduced.matches)hitStop=.055
  }
  if(state.phase==='won'&&!serveSoundPlayed&&state.time-state.winTime>=.44){
    serveSoundPlayed=true
    audio.serveImpact()
  }
  if((state.phase==='walk'||state.phase==='carry')&&state.p.speed>.35){
    const stride=Math.floor(state.p.walk*2.2)
    if(stride>lastStepMark){
      lastStepMark=stride
      audio.step(state.phase==='carry')
    }
  }
  scene.paint(state);sync()
}
try{
  const gl=document.createElement('canvas').getContext('webgl2')
  const {stage}=await import(gl?'./escena.mjs':'./cpu.mjs')
  gl?.getExtension('WEBGL_lose_context')?.loseContext()
  scene=await stage(canvas,update);ready=true
  scene.paint(state);$('boot').hidden=true;hud.hidden=false;sync()
}catch(error){
  console.error(error);$('boot').textContent=error.message.includes('WebGL')?error.message:'No cargó el quincho. Volvé a abrir el juego.'
}
