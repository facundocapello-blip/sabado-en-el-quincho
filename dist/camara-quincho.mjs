// Cámara del quincho: cerca para leer gestos en el celu, sin perder la mesa ni el peligro.
//
//   const camara=createQuinchoCamera(pc,camera,arm,camRight,camUp)
//   resize(): camara.resize(innerWidth,innerHeight,reduced.matches)   (después de resizeCanvas)
//   paint():  camara.update(s,dt,rdt,{drop})   dt = tiempo de juego, rdt = tiempo real (hit-stop)
//   restart(): camara.reset()
// Levantar, patear y servir ya traen su micro-golpe; pulse() es para lo demás (por ejemplo, perder).
import {shakeScale} from './saga/feel.mjs'
import {KICK_HIT} from './reglas.mjs'

const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
const lerp=(a,b,t)=>a+(b-a)*t
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)}
const secs=v=>v>0?Math.min(v,.05):0

const LOOK_Y=.62
// Alto visible (mitad): el piso vale para el celu ancho; en 16:9 manda cubrir el patio a lo ancho.
const PLAY_MIN=4.65,PLAY_TALL=9.7,WIDE_MIN=6.95,WIDE_TALL=10.7
// Patio proyectado en el plano de cámara, con el pasto que se tolera alrededor.
const EDGE_U=9.95+1.65,EDGE_LOW=-5.6-.9,EDGE_HIGH=6.8+.4
const AHEAD_WALK=.22,AHEAD_CARRY=.34,AHEAD_MAX=.95,DEADZONE=.34
const FOLLOW=3.2,FOLLOW_END=4,LEAD_RATE=5,THREAT_RATE=7

// Lineal en el centro, se frena al acercarse al borde y nunca lo pasa.
function soft(v,lo,hi){
  if(hi<=lo)return (lo+hi)/2
  const mid=(lo+hi)/2,half=(hi-lo)/2,n=(v-mid)/half,a=Math.abs(n)
  return a<=.6?v:mid+Math.sign(n)*half*(.6+.4*(1-Math.exp(-(a-.6)/.4)))
}

export function createQuinchoCamera(pc,camera,arm,camRight,camUp){
  const lens=camera.camera
  const det=camRight.x*camUp.z-camRight.z*camUp.x
  const c={x:0,z:0,zoom:-.35,push:0,punch:0,trauma:0,shakeT:0,
    wide:WIDE_MIN,play:PLAY_MIN,aspect:16/9,time:0,
    goalX:0,goalZ:0,leadX:0,leadZ:0,threat:0,threatX:0,threatZ:0}
  let still=false,snap=true,kicked=false,served=false,phase=''

  function ortho(){
    return lerp(c.wide,c.play,still?0:smooth(c.zoom))*(1-.24*smooth(c.push)-c.punch)
  }
  function place(){
    const o=ortho(),mag=still?0:c.trauma*c.trauma*.048*o*shakeScale()
    const sx=Math.sin(c.shakeT*1.7)*mag,sy=Math.sin(c.shakeT*2.3)*mag
    lens.orthoHeight=o
    camera.setLocalPosition(c.x+arm.x+camRight.x*sx+camUp.x*sy,
      LOOK_Y+arm.y+camRight.y*sx+camUp.y*sy,c.z+arm.z+camRight.z*sx+camUp.z*sy)
  }
  function resize(w,h,reduced){
    const tall=h/w
    still=!!reduced
    c.aspect=w/h
    c.wide=Math.max(WIDE_MIN,WIDE_TALL*tall)
    c.play=still?c.wide:Math.max(PLAY_MIN,PLAY_TALL*tall)
    if(still){c.x=c.z=c.push=c.punch=c.trauma=0}
    place()
  }
  function pulse(amount){if(!still&&amount>0)c.punch=Math.min(.05,Math.max(c.punch,amount))}
  function shake(trauma){if(!still&&trauma>0)c.trauma=Math.min(1,c.trauma+trauma)}
  function reset(){
    c.push=c.punch=c.trauma=c.threat=0
    c.goalX=c.goalZ=c.leadX=c.leadZ=0
    kicked=served=false;phase='';snap=true
  }

  function update(s,gameDt,realDt,ctx){
    if(s.time<c.time)reset()
    c.time=s.time
    const dt=secs(gameDt),rdt=realDt===undefined?dt:secs(realDt),p=s.p,carrying=s.phase==='carry'
    const won=s.phase==='won'?s.time-s.winTime:0,lost=s.phase==='lost'?s.time-s.loseTime:0

    // ----- golpes propios, una vez por jugada -----
    if(phase==='walk'&&carrying)pulse(.012)
    if(!kicked&&s.kickTime>=KICK_HIT){kicked=true;pulse(.022)}
    if(!served&&won>.4){served=true;pulse(.02)}
    phase=s.phase

    if(!still&&(dt>0||snap)){
      if(dt>0)c.zoom=Math.min(1,c.zoom+dt*.95)
      const end=won>.3||lost>.06
      c.push=clamp(c.push+(end?dt*1.7:-dt*2.6))

      // ----- anticipo: solo cambia de idea si el rumbo se movió en serio -----
      const reach=Math.min(AHEAD_MAX,p.speed*(carrying?AHEAD_CARRY:AHEAD_WALK))
      const lx=Math.sin(p.yaw)*reach,lz=Math.cos(p.yaw)*reach
      const ox=lx-c.goalX,oz=lz-c.goalZ,dead=DEADZONE*Math.max(reach,.3)
      if(ox*ox+oz*oz>dead*dead){c.goalX=lx;c.goalZ=lz}
      const lead=1-Math.exp(-LEAD_RATE*dt)
      c.leadX+=(c.goalX-c.leadX)*lead;c.leadZ+=(c.goalZ-c.leadZ)*lead

      // ----- amenaza activa: Kichi festejando o Lois por salir / persiguiendo -----
      const kichi=carrying&&s.kichiTriggered&&s.cheer<2.95,lois=carrying&&(s.following||s.dogStalk>0)
      if(kichi||lois){
        const t=kichi?s.kichi:s.dog
        c.threatX=clamp((t.x-p.x)*.2,-1.1,1.1);c.threatZ=clamp((t.z-p.z)*.3,-1,1)
      }
      c.threat+=((kichi||lois?1:0)-c.threat)*(1-Math.exp(-THREAT_RATE*dt))

      let tx=p.x*.4+c.leadX+c.threatX*c.threat,tz=p.z*.42+c.leadZ*.7+c.threatZ*c.threat
      if(s.phase==='won'){tx=lerp(p.x,-2,.5)*.95;tz=.75}
      if(s.phase==='lost'){
        const drop=ctx&&ctx.drop?ctx.drop:p
        tx=lerp(p.x,drop.x,.5)*.78;tz=lerp(p.z,drop.z,.5)*.7
      }

      // ----- se recorta la vista (no el centro) contra el patio -----
      const o=ortho(),maxU=Math.max(.6,EDGE_U-o*c.aspect)
      const u=soft(camRight.x*tx+camRight.z*tz,-maxU,maxU)
      const v=soft(camUp.x*tx+camUp.z*tz,Math.min(-.3,EDGE_LOW+o),Math.max(.3,EDGE_HIGH-o))
      tx=(u*camUp.z-v*camRight.z)/det;tz=(v*camRight.x-u*camUp.x)/det

      const k=snap?1:1-Math.exp(-(end?FOLLOW_END:FOLLOW)*dt)
      c.x+=(tx-c.x)*k;c.z+=(tz-c.z)*k
      snap=false
    }
    c.punch=Math.max(0,c.punch-rdt*.12)
    c.trauma=Math.max(0,c.trauma-rdt*2.3)
    c.shakeT+=rdt*30
    place()
  }
  return {resize,update,pulse,shake,reset}
}
