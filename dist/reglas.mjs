export const spots = {
  start:{x:-4.85,z:2.7}, grill:{x:5.62,z:-4.22}, pick:{x:6.28,z:-3.36},
  serve:{x:-2,z:1.16}, tv:{x:-6.35,z:-4.36}, seat:{x:-6.7,z:-1.38},
  ball:{x:4.76,z:-2.55}, east:{x:5.05,z:1.65}, west:{x:-1.9,z:-2.65}
}
const {start,pick,serve,ball,seat,east,west}=spots
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
export const furniture=[
  [0,0,4.08,1.22], [5.62,-4.22,1.3,.65],[-6.35,-4.36,1.36,.42],
  [-6.7,-1.38,.69,.61],[-7.83,3.95,.68,.62],[7.73,3.9,.66,.75],
  [-8,-3.94,.52,.62],[7.76,-4,.59,.67]
]
// El pie llega a la pelota un instante después de apretar: anticipación visible.
export const KICK_HIT=.09
export const SPEEDS=Object.freeze({walk:3.45,carry:2.35,dogChase:3.35,dogPatrol:5.4,dogYield:3.4})
const STALK_SEC=.28
const BALL_FLIGHT=1.42
export function blocked(x,z,r=.39){
  return Math.abs(x)>8.6-r||Math.abs(z)>4.92-r||furniture.some(([cx,cz,w,d])=>
    Math.max(0,Math.abs(cx-x)-w)**2 + Math.max(0,Math.abs(cz-z)-d)**2 < r*r)
}
// Cada ronda Lois espera de un lado y quiere una cosa: si es la pelota, la patada
// se la lleva al otro lado; si es la carne, ni la mira. De cada cinco rondas, dos
// cuida el paso corto pensando en la carne y en las otras hay una de cada una.
// La semilla elige por dónde se empieza y el orden; nunca salen dos iguales seguidas.
const CUIDA=['este','carne'],OTRAS=[['este','pelota'],['oeste','pelota'],['oeste','carne']]
export function disposicion(round,seed){
  const lugar=(round+seed)%5,orden=Math.floor(seed/5)%6
  const [lado,antojo]=lugar===0||lugar===2?CUIDA
    :OTRAS[(orden+Math.max(0,lugar-2)*(orden<3?1:2))%3]
  return {lado,antojo}
}
// La semilla 13 arranca con las dos rondas de siempre: Lois al este y después al oeste, con ganas de jugar.
export function fresh(round=0,seed=13){
  const {lado,antojo}=disposicion(round,seed),onWest=lado==='oeste'
  return {phase:'walk',round,seed,antojo,p:{...start,yaw:0,walk:0,speed:0,vx:0,vz:0,dashBoost:0},reason:'',route:'',
    dog:{...onWest?west:east,yaw:onWest?1.45:0,walk:0,speed:0},onWest,following:false,dogStalk:0,
    ball:{...ball,y:.29},kickTime:-1,ballWest:false,kichiTriggered:false,kichiPhase:'sit',cheer:0,kichi:{...seat,raise:0},
    elapsed:0,time:0,winTime:0,loseTime:0,
    esquives:0,esquive:'',roceLois:Infinity,roceKichi:Infinity}
}
export function intent(s){
  if(s.phase==='won'||s.phase==='lost')return 'again'
  if(s.phase==='walk')return dist(s.p,pick)<1.67?'pick':''
  if(dist(s.p,serve)<1.72&&s.p.z>1.2)return 'serve'
  if(s.kickTime<0&&dist(s.p,ball)<1.88)return 'kick'
  return ''
}
export function act(s){
  const action=intent(s)
  if(action==='again') Object.assign(s,fresh(s.round+Number(s.phase==='won'),s.seed))
  if(action==='pick'){s.phase='carry';s.p.yaw=0}
  if(action==='kick'){
    s.kickTime=0;s.p.yaw=Math.atan2(ball.x-s.p.x,ball.z-s.p.z);s.ballWest=!s.onWest
    if(s.antojo==='pelota'){
      if(s.following)zafar(s,'lois')
      s.onWest=s.ballWest;s.following=false;s.dogStalk=0
    }
  }
  if(action==='serve'){s.phase='won'; s.p.yaw=Math.PI;s.winTime=s.time;s.p.speed=0}
  return action
}
function advance(a,dx,dz,speed,dt,r){
  const oldX=a.x,oldZ=a.z
  if(!blocked(a.x+dx*speed*dt,a.z,r))a.x+=dx*speed*dt
  if(!blocked(a.x,a.z+dz*speed*dt,r))a.z+=dz*speed*dt
  dx=a.x-oldX;dz=a.z-oldZ
  a.speed=Math.hypot(dx,dz)/dt
  if(a.speed>.01){
    const angle=Math.atan2(dx,dz)-a.yaw
    a.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,dt*15)
    a.walk+=a.speed*dt
  }
}
function movePlayer(p,x,z,speed,dt){
  // Suavizar la rapidez, pero orientar la marcha en el mismo paso del giro.
  const input=Math.hypot(x,z),v=Math.hypot(p.vx,p.vz)
  const dx=input ? x/input : p.vx/(v||1)
  const dz=input ? z/input : p.vz/(v||1)
  const target=speed*Math.min(1,input)
  const tau=target>v ? .055 : .03
  // Integral de la rampa exponencial para recorrer lo mismo a distintos FPS.
  const next=target+(v-target)*Math.exp(-dt/tau)
  const mean=target+(v-next)*tau/dt
  const oldX=p.x,oldZ=p.z
  const boost=1+.18*Math.min(1,p.dashBoost/dt)
  advance(p,dx,dz,mean*boost,dt,.39)
  p.vx=p.x===oldX||next<.001?0:dx*next
  p.vz=p.z===oldZ||next<.001?0:dz*next
  p.dashBoost=p.dashBoost>dt+1e-9 ? p.dashBoost-dt : 0
}
function approach(d,target,speed,dt){
  const n=Math.max(speed*dt,dist(d,target))
  advance(d,(target.x-d.x)/n,(target.z-d.z)/n,speed,dt,.29)
}
function zafar(s,quien){
  s.esquives++;s.esquive=quien;s.p.dashBoost=.55
  s.roceLois=s.roceKichi=Infinity
}
function lose(s,reason){s.phase='lost';s.loseTime=s.time;s.reason=reason;s.p.speed=0;s.dog.speed=0}
function updateLois(s,dt){
  const d=s.dog,p=s.p,b=s.ball
  if(s.kickTime>=0){
    s.kickTime+=dt
    const f=clamp((s.kickTime-KICK_HIT)/(BALL_FLIGHT-KICK_HIT)),end=s.ballWest?west:east
    b.x=ball.x+(end.x-ball.x)*f;b.z=ball.z+(end.z-ball.z)*f
    b.y=.29+Math.abs(Math.sin(f*Math.PI*3))*(1-f)*.87
  }
  // Mientras corre tras la pelota no mira a nadie; si quería la carne, no se distrae.
  if(s.antojo==='carne'||s.kickTime<0||s.kickTime>BALL_FLIGHT){
    const enter=s.onWest?p.z< -1.35&&p.x<1.25:p.z>-.78&&p.x>3.65
    const exit=s.onWest?p.z>-.1||p.x>3.3:p.z< -1.65||p.x<1.95
    if(exit){s.following=false;s.dogStalk=0}
    else if(!s.following&&(enter||s.dogStalk>0)){
      if(s.dogStalk<1){
        const progress=s.dogStalk+dt/STALK_SEC
        s.dogStalk=progress>=1-1e-9 ? 1 : progress
        d.speed=0
        return
      }
      s.dogStalk=0
      s.following=true
    }
  }
  // Esquive justo: Lois te tuvo cerca y la dejaste atrás sin perder la tabla.
  if(s.following)s.roceLois=Math.min(s.roceLois,dist(p,d))
  else{if(s.roceLois<1.6)zafar(s,'lois');s.roceLois=Infinity}
  const t=s.following?p:s.onWest?west:east
  // Reach the outside corner first so Lois cannot cut through the tabletop.
  const corner={x:4.85,z:-2.55}
  const turn=(d.z> -1.57&&t.x<4.4&&t.z<0)||(d.x<4.42&&t.z> -1.5&&d.z<0)
  approach(d,turn?corner:t,s.following?SPEEDS.dogChase:SPEEDS.dogPatrol,dt)
  if(s.following&&dist(p,d)<.88)lose(s,'lois')
}
function updateKichi(s,dt){
  const k=s.kichi
  if(!s.kichiTriggered&&s.p.x< -2.75&&s.p.z< -1.3)s.kichiTriggered=true
  if(!s.kichiTriggered){
    s.kichiPhase=s.p.x<.4&&s.p.z< -1?'tense':'sit'
    return
  }
  s.cheer+=dt
  const t=s.cheer
  const retreat=1.85, seated=retreat+.75
  s.kichiPhase=t<retreat?'goal':t<seated?'return':'sit'
  k.raise=clamp(t*2.8)*clamp((seated-t)*2.9)
  const f=clamp((t-.32)*1.8)*clamp((retreat+.6-t)/.6)
  k.x=seat.x+1.42*f;k.z=seat.z-1.1*f
  if(f>.25){
    s.roceKichi=Math.min(s.roceKichi,dist(k,s.p))
    if(s.roceKichi<.92)lose(s,'kichi')
  }else if(t>1&&s.roceKichi<Infinity){
    if(s.roceKichi<1.4)zafar(s,'kichi')
    s.roceKichi=Infinity
  }
}
export function step(s,x,z,dt){
  if(!(dt>0))return
  if(dt>1/50){const n=Math.ceil(dt*60);for(let i=0;i<n;i++)step(s,x,z,dt/n);return}
  s.time+=dt
  if(s.phase==='won'||s.phase==='lost')return
  const carrying=s.phase==='carry'
  if(x||z||s.elapsed)s.elapsed+=dt
  movePlayer(s.p,x,z,carrying?SPEEDS.carry:SPEEDS.walk,dt)
  if(!carrying){
    const d=s.dog,p=s.p,n=dist(d,p)
    if(n<1.08){
      const a=Math.atan2(d.z-p.z,d.x-p.x)
      for(const delta of [0,.52,-.52,1,-1,1.45,-1.45]){
        const dx=Math.cos(a+delta),dz=Math.sin(a+delta)
        if(!blocked(d.x+.16*dx,d.z+.16*dz,.33)){
          advance(d,dx,dz,SPEEDS.dogYield,dt,.33);break
        }
      }
    }else if(n>1.72)approach(d,s.onWest?west:east,SPEEDS.dogPatrol,dt)
    else d.speed=0
    return
  }
  if(s.p.z>.1&&!s.route)s.route=s.p.x>0?'atajo':'tele'
  if(s.p.z<-.5)s.route=''
  updateLois(s,dt)
  if(s.phase==='carry')updateKichi(s,dt)
}
