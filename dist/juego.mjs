import {fresh,step,act,intent,spots} from './reglas.mjs'
const $=id=>document.getElementById(id)
const canvas=$('mundo'), hud=$('hud'), modal=$('modal'), stick=$('pad'), button=$('action')
const state=fresh(), keys=new Set(), stickInput={x:0,y:0}
const verbs={pick:'Agarrar tabla',serve:'Apoyar tabla',kick:'Patear pelota',again:'Revancha'}
const portrait=matchMedia('(orientation: portrait)')
let pointer=null,press=null,paused=false,dialog='',toast='',until=0,ready=false,scene
if(navigator.maxTouchPoints||matchMedia('(pointer:coarse)').matches)hud.classList.add('touch')
function reset(){
  keys.clear();pointer=null;press=null
  stickInput.x=stickInput.y=0
  $('knob').style.transform=''
}
function notify(message,duration=3){
  toast=message;until=state.time+duration
}
function action(){
  if(!ready||portrait.matches||state.phase==='won'&&state.time-state.winTime<.68)return
  if(paused){pause();return}
  const any=act(state)
  if(any==='pick')notify(state.onWest?'Lois está en la tele. ¡Atajo libre!':'Pateá para despejar el atajo')
  if(any==='kick')notify(state.onWest?'¡Atajo libre!':'¡Pasá por la tele!')
  if(any==='again'){reset();until=0}
  if(!any)notify(state.phase==='walk'?'Acercate a la tabla':'Buscá el lugar marcado en la mesa',1.6)
  sync()
}
function pause(){
  if(!ready||['won','lost'].includes(state.phase))return
  paused=!paused;reset();sync()
}
$('pause').onclick=pause
$('accept').onclick=action
function lostFocus(){
  reset()
  if(ready&&!paused&&state.elapsed>0&&!portrait.matches)pause()
}
window.addEventListener('blur',lostFocus)
document.addEventListener('visibilitychange',()=>{if(document.hidden)lostFocus()})
window.addEventListener('resize',()=>{reset();scene?.resize()})
window.addEventListener('keydown',e=>{
  if(!ready||portrait.matches||e.metaKey||e.altKey||e.ctrlKey)return
  if(e.code==='Escape'){if(!e.repeat)pause();return}
  if(['KeyE','Space','Enter'].includes(e.code)){
    if(e.code!=='KeyE'&&e.target instanceof HTMLButtonElement)return
    e.preventDefault(); if(!e.repeat)action();return
  }
  if(!paused&&/^(Arrow(Left|Up|Right|Down)|Key[WASD])$/.test(e.code)){e.preventDefault();keys.add(e.code)}
})
window.addEventListener('keyup',e=>keys.delete(e.code))
stick.onpointerdown=e=>{
  if(pointer!==null)return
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
button.onpointerdown=e=>{if(press===null){press=e.pointerId;button.setPointerCapture(press)}}
button.onpointercancel=button.onlostpointercapture=e=>{if(e.pointerId===press)press=null}
button.onpointerup=e=>{
  if(press!==e.pointerId)return
  press=null
  if(button.contains(document.elementFromPoint(e.clientX,e.clientY)))action()
}
button.onclick=e=>{if(e.detail===0)action()}
function set(el,value){if(el.textContent!==value)el.textContent=value}
function sync(){
  const {phase,reason,route}=state
  const mode=phase==='won'&&state.time-state.winTime<.68?'':paused?'pause':phase==='won'||phase==='lost'?phase:''
  if(dialog!==mode){
    dialog=mode;modal.hidden=!mode;hud.hidden=!!mode;reset()
    if(mode){
      const [title,desc,label]=mode==='pause'?['Pausa','Llevá la tabla a la mesa. Si pateás la pelota, Lois cambia de lado.','Seguir']:
      mode==='won'?['¡A comer!',route==='atajo'?'Llegaste por el atajo. ¿Probás por la tele?':'¡Qué vuelta! La tabla llegó por la tele.','Revancha']:
      reason==='lois'?['¡Lois te alcanzó!',state.round%2?'Dejá la pelota quieta y tomá el atajo.':'Pateá la pelota junto a la parrilla o pasá por la tele.','Revancha']:
      ['¡Gol de Kichi!','Se levantó de golpe. Pasá por detrás o dejalo festejar.','Revancha']
      set(modal.querySelector('h2'),title);set(modal.querySelector('p'),desc);set($('accept'),label)
    }
  }
  if(phase==='won')hud.hidden=true
  if(mode||phase==='won')return
  const verb=intent(state)
  const msg=phase==='walk'?'Buscá la tabla en la parrilla':'Llevá la tabla a la mesa'
  set($('objective'),msg)
  set($('verb'),verbs[verb]||'Acción')
  if(button.ariaLabel!==$('verb').textContent||!button.hasAttribute('aria-disabled')){button.setAttribute('aria-label',$('verb').textContent);button.setAttribute('aria-disabled',String(!verb))}
  const point=phase==='walk'?spots.pick:spots.serve
  const pos=scene.project(point.x,1.42+.09*Math.sin(state.time*4),phase==='walk'?-4.05:.83)
  $('marker').style.left=pos.x+'px';$('marker').style.top=pos.y+'px'
  const info=state.time<until?toast:state.kichi.raise>.15?'¡Ojo con Kichi!':state.following?'¡Lois te sigue!':''
  $('notice').hidden=!info
  set($('notice'),info)
}
function update(dt){
  if(!ready||portrait.matches||paused)return
  const has=(a,b)=>Number(keys.has(a)||keys.has(b))
  const x=has('KeyD','ArrowRight')-has('KeyA','ArrowLeft')+stickInput.x
  const y=has('KeyS','ArrowDown')-has('KeyW','ArrowUp')+stickInput.y
  const {cos,sin}=scene
  if(Math.hypot(x,y)>.12)step(state,x*cos+y*sin,y*cos-x*sin,Math.min(dt,.1))
  else step(state,0,0,Math.min(dt,.1))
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
