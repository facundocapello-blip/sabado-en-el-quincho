import * as pc from './vendor/playcanvas.min.mjs'
import {furniture} from './reglas.mjs'
export async function stage(canvas,update){
  const app=new pc.Application(canvas,{graphicsDeviceOptions:{alpha:false,antialias:true}})
  app.graphicsDevice.maxPixelRatio=Math.min(window.devicePixelRatio,1.7)
  const root=app.root
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
  const lerp=(a,b,t)=>a+(b-a)*t
  function group(x,y,z,parent=root){
    const a=new pc.Entity();parent.addChild(a);a.setLocalPosition(x,y,z);return a
  }
  const yaw=18*Math.PI/180,cos=Math.cos(yaw),sin=Math.sin(yaw)
  const baseCam=[sin*20,19.3,cos*20]
  const camera=group(baseCam[0],baseCam[1],baseCam[2])
  camera.addComponent('camera',{projection:pc.PROJECTION_ORTHOGRAPHIC,clearColor:new pc.Color(.09,.22,.2),nearClip:.1,farClip:75})
  camera.lookAt(0,.62,0)
  let baseOrtho=6.95,zoomBlend=0
  function resize(){
    app.resizeCanvas(innerWidth,innerHeight)
    baseOrtho=Math.max(6.95,10.7*innerHeight/innerWidth)
    camera.camera.orthoHeight=baseOrtho*(1-.18*zoomBlend)
  }
  app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);app.setCanvasResolution(pc.RESOLUTION_AUTO)
  resize()
  const project=(x,y,z)=>camera.camera.worldToScreen(new pc.Vec3(x,y,z))
  const sun=group(0,10,0)
  sun.addComponent('light',{type:'directional',intensity:1.22,color:new pc.Color(1,.92,.795),
    castShadows:true,shadowResolution:1024,shadowDistance:55,shadowBias:.24,normalOffsetBias:.033,
    shadowIntensity:.5,shadowType:pc.SHADOW_PCF3_32F})
  sun.setEulerAngles(-55,139,0)
  app.scene.ambientLight=new pc.Color(.74,.72,.79)
  app.scene.exposure=1
  function glb(name){
    return new Promise((resolve,reject)=>app.assets.loadFromUrl('./modelos/'+name+'.glb','container',(err,a)=>{
      if(err)return reject(new Error('No se pudo cargar '+name+': '+err))
      const entity=a.resource.instantiateRenderEntity()
      root.addChild(entity);resolve(entity)
    }))
  }
  const [patio,grill,player,dog,kichi,board,ball]=await Promise.all(
    ['patio','parrilla','jugador','lois','kichi','tabla','pelota','jardin'].map(glb))
  grill.setPosition(5.62,0,-4.22)
  const rot=(node,x=0,y=0,z=0)=>node.setLocalEulerAngles(x,y,z)
  const joints=(model,names)=>Object.fromEntries(names.split(' ').map(k=>[k,model.findByName(k)]))
  const human='ArmL ArmR Head LegL LegR',piv=joints(player,human+' Grip'),fan=joints(kichi,human),
    pup=joints(dog,'LegFL LegBR LegFR LegBL Head Tail')
  function texture(shade){
    const c=document.createElement('canvas');c.width=c.height=128
    const ctx=c.getContext('2d')
    shade(ctx)
    const t=new pc.Texture(app.graphicsDevice,{width:128,height:128,format:pc.PIXELFORMAT_R8_G8_B8_A8,mipmaps:true})
    t.setSource(c)
    const m=new pc.StandardMaterial()
    m.useLighting=false;m.diffuse.set(0,0,0);m.emissive.set(1,1,1);m.emissiveMap=t;m.opacityMap=t;m.opacityMapChannel='a'
    m.blendType=pc.BLEND_NORMAL;m.depthWrite=false;m.update()
    return m
  }
  const shadow=texture(c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'rgba(63,24,12,.67)');g.addColorStop(.6,'rgba(63,24,12,.29)');g.addColorStop(1,'rgba(63,24,12,0)')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  const halo=texture(c=>{
    for(const [w,col] of [[12,'#1c5848'],[7,'#93ffcb']]){
      c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.arc(64,64,54,0,Math.PI*2);c.stroke()
    }
  })
  const alertTex=texture(c=>{
    const g=c.createRadialGradient(64,64,12,64,64,60)
    g.addColorStop(0,'rgba(255,212,67,0)');g.addColorStop(.68,'rgba(255,148,58,.42)');g.addColorStop(.86,'rgba(255,232,120,.92)');g.addColorStop(1,'rgba(255,148,58,0)')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  const tvFlashTex=texture(c=>{
    const g=c.createRadialGradient(64,64,4,64,64,64)
    g.addColorStop(0,'rgba(255,253,225,.95)');g.addColorStop(.45,'rgba(255,224,96,.68)');g.addColorStop(1,'rgba(255,196,64,0)')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  function patch(x,z,w,d,m=shadow,y=.012){
    const e=group(x,y,z);e.setLocalScale(w,1,d)
    e.addComponent('render',{type:'plane',material:m,castShadows:false,receiveShadows:false})
    return e
  }
  const ps=patch(0,0,1.49,1.1),ds=patch(0,0,1.49,1.45),ks=patch(0,0,1.92,1.55),bs=patch(0,0,.83,.72)
  const ring=patch(0,0,1.47,1.47,halo,.021)
  const kichiRing=patch(-6.7,-1.38,1.95,1.95,alertTex,.026)
  kichiRing.enabled=false
  for(const [x,z,w,d] of furniture)patch(x,z,w*3.2,d*3.65)
  const gold=texture(c=>{
    c.strokeStyle='#fff269';c.setLineDash([10,5]);c.lineWidth=8;c.strokeRect(6,6,116,116)
  })
  const goal=patch(-2,.78,1.38,.91,gold,1.007)
  const tvFlash=patch(-6.35,-4.12,2.05,1.05,tvFlashTex,1.62)
  tvFlash.setLocalEulerAngles(90,0,0)
  tvFlash.enabled=false
  const match=group(-6.25,1.61,-4.115)
  const white=new pc.StandardMaterial()
  white.useLighting=false;white.diffuse.set(0,0,0);white.emissive.set(.95,.95,.95);white.update()
  match.addComponent('render',{type:'sphere',material:white,castShadows:false})
  match.setLocalScale(.108,.108,.108)
  const deg=180/Math.PI
  const warm=texture(c=>{
    const grad=c.createRadialGradient(64,64,0,64,64,64)
    grad.addColorStop(0,'#fffef0');grad.addColorStop(.22,'#fff8bb')
    grad.addColorStop(.28,'#ffc3489e');grad.addColorStop(1,'#ffad2600')
    c.fillStyle=grad;c.fillRect(0,0,128,128)
  })
  for(let i=1;i<32;i+=2){
    const x=-8.54+i*.53375,y=2.54-.56*Math.abs(Math.sin((x+8.54)*Math.PI/8.54))
    const light=patch(x+.029,-4.657,.71,.71,warm,y+.075)
    light.setRotation(camera.getRotation())
    light.rotateLocal(90,0,0)
  }
  function flatMat(r,g,b){
    const m=new pc.StandardMaterial()
    m.useLighting=false;m.diffuse.set(0,0,0);m.emissive.set(r,g,b);m.update()
    return m
  }
  const sparkMats=[flatMat(1,.92,.45),flatMat(1,.97,.82),flatMat(.96,.78,.48)]
  const particles=Array.from({length:16},(_,i)=>{
    const e=group(0,-10,0)
    e.addComponent('render',{type:'sphere',material:sparkMats[i%sparkMats.length],castShadows:false,receiveShadows:false})
    e.enabled=false
    return {e,x:0,y:0,z:0,vx:0,vy:0,vz:0,age:0,life:0,size:.08}
  })
  let nextParticle=0
  function emit(x,y,z,count,speed,up,life,size=.085){
    if(reduced.matches)return
    for(let i=0;i<count;i++){
      const p=particles[nextParticle++%particles.length]
      const ang=(i/count)*Math.PI*2+(Math.random()-.5)*.5
      const sp=speed*(.65+Math.random()*.55)
      p.x=x;p.y=y;p.z=z
      p.vx=Math.cos(ang)*sp;p.vy=up*(.75+Math.random()*.5);p.vz=Math.sin(ang)*sp
      p.age=0;p.life=life*(.8+Math.random()*.35);p.size=size*(.8+Math.random()*.45)
      p.e.enabled=true
    }
  }
  let prevTime=0,prevPhase='walk',prevKick=-1,prevKichi=false
  let trauma=0,pickFx=0,serveLanded=false
  const serveFrom={x:0,y:1,z:0,yaw:0}
  function addTrauma(amount){if(!reduced.matches)trauma=Math.min(1,trauma+amount)}
  function shortAngle(from,to){
    let diff=(to-from+540)%360-180
    return from+diff
  }
  function paint(s){
    const {p,dog:d,kichi:k,ball:b,phase,time:t}=s
    const dt=t<prevTime?0:clamp(t-prevTime,0,.05)
    if(t<prevTime){
      trauma=0;pickFx=0;serveLanded=false;prevKick=-1;prevKichi=false;prevPhase=phase
      for(const pt of particles){pt.life=0;pt.e.enabled=false}
    }
    prevTime=t
    if(prevPhase==='walk'&&phase==='carry'){
      pickFx=.32;addTrauma(.18)
      const gp=piv.Grip.getPosition()
      emit(gp.x,gp.y+.15,gp.z,5,1.2,1.6,.34,.075)
    }
    if(prevKick<0&&s.kickTime>=0){
      addTrauma(.38)
      emit(b.x,.26,b.z,6,1.8,1.5,.38,.08)
    }
    if(!prevKichi&&s.kichiTriggered){
      addTrauma(.22)
      emit(-6.35,2.05,-4.05,5,1.5,1.6,.42,.08)
    }
    if(prevPhase!=='won'&&phase==='won'){
      serveLanded=false
      const gp=board.getPosition()
      serveFrom.x=gp.x;serveFrom.y=gp.y;serveFrom.z=gp.z;serveFrom.yaw=p.yaw*deg
    }
    if(prevPhase!=='lost'&&phase==='lost')addTrauma(.46)
    prevPhase=phase;prevKick=s.kickTime;prevKichi=s.kichiTriggered
    if(pickFx>0)pickFx=Math.max(0,pickFx-dt)
    const a=Math.sin(p.walk*6.9)*Math.min(1,p.speed*2)*26
    const lift=.039*Math.sin(Math.abs(a)*Math.PI/54)
    const carry=phase==='carry'||phase==='lost'
    const wt=phase==='won'?Math.max(0,t-s.winTime):0
    let playerLift=lift,armL=carry?-75:-a*.83,armR=carry?-75:a*.83,armOut=0
    let headX=-6+Math.sin(2.7*t)*1.9,headY=Math.sin(t*1.55)*3,headZ=a*.073
    if(phase==='won'){
      if(wt<.12){
        const u=Math.sin(wt/.12*Math.PI)
        playerLift=-.042*u;armL=-75+13*u;armR=-75+13*u
      }else if(wt<.44){
        const u=clamp((wt-.12)/.32)
        armL=lerp(-75,-96,Math.sin(u*Math.PI));armR=armL
      }else{
        const it=wt-.44
        playerLift=Math.abs(Math.sin(it*9.5))*(reduced.matches?.05:.14)
        armL=-138;armR=-138;armOut=24
        headX=-12+Math.sin(it*9.5)*4;headY=Math.sin(it*5.5)*8;headZ=0
      }
    }
    player.setPosition(p.x,playerLift,p.z)
    rot(player,0,p.yaw*deg,0)
    rot(piv.LegL,phase==='won'?0:a);rot(piv.LegR,phase==='won'?0:-a)
    rot(piv.ArmL,armL,0,-armOut);rot(piv.ArmR,armR,0,armOut)
    rot(piv.Head,headX,headY,headZ)
    const dogHop=phase==='won'&&wt>.44?Math.abs(Math.sin((wt-.44)*11))*(reduced.matches?.02:.08):0
    dog.setPosition(d.x,dogHop,d.z)
    rot(dog,0,d.yaw*deg,0)
    const paw=21*Math.sin(d.walk*9)*Math.min(1,d.speed)
    rot(pup.LegFL,paw);rot(pup.LegBR,paw);rot(pup.LegFR,-paw);rot(pup.LegBL,-paw)
    rot(pup.Tail,0,38*Math.sin(t*(phase==='won'?22:d.speed>.1?16:8)),0)
    rot(pup.Head,-7+4*Math.sin(t*4),7*Math.sin(t*2),paw*.21)
    const rise=k.raise
    const kWin=phase==='won'&&wt>.44?clamp((wt-.44)/.25)*.38:0
    kichi.setPosition(k.x,.24*(1-rise)+rise*.085*Math.abs(Math.sin(10*t)),k.z)
    rot(kichi,0,145-121*rise,0)
    rot(fan.LegL,-75*(1-rise));rot(fan.LegR,-75*(1-rise))
    rot(fan.ArmL,-67-75*Math.max(rise,kWin),0,-28*Math.max(rise,kWin))
    rot(fan.ArmR,-67-75*Math.max(rise,kWin),0,28*Math.max(rise,kWin))
    rot(fan.Head,-6-Math.max(rise,kWin)*10,Math.sin(t*2)*6)
    const goalTelegraph=s.kichiTriggered&&s.cheer<.85
    const nearTv=phase==='carry'&&!s.kichiTriggered&&p.x<-1.6&&p.z<-1.3
    const matchSpeed=goalTelegraph?4.2:nearTv?2.2:1.28
    match.setPosition(-6.35+.83*Math.sin(t*matchSpeed),1.62+.26*Math.cos(3*t),-4.115)
    if(goalTelegraph){
      const flash=.5+.5*Math.sin(s.cheer*34)
      tvFlash.enabled=true
      tvFlash.setLocalScale(1.85+.32*flash,1,.95+.22*flash)
      white.emissive.set(1,.92,.32);white.update()
      const ms=.145+.055*flash
      match.setLocalScale(ms,ms,ms)
    }else{
      if(tvFlash.enabled){
        tvFlash.enabled=false
        white.emissive.set(.95,.95,.95);white.update()
        match.setLocalScale(.108,.108,.108)
      }
    }
    const showAlert=s.kichiTriggered&&s.cheer<2.95&&phase==='carry'
    kichiRing.enabled=showAlert
    if(showAlert){
      const pulse=1.82+.34*Math.abs(Math.sin(s.cheer*11))
      kichiRing.setPosition(k.x,.026,k.z)
      kichiRing.setLocalScale(pulse,1,pulse)
    }
    ball.setPosition(b.x,b.y,b.z);rot(ball,0,0,(4.76-b.x)*175)
    if(s.kickTime>=0&&s.kickTime<.22&&!reduced.matches){
      const kq=1-s.kickTime/.22
      ball.setLocalScale(1+.22*kq,1-.18*kq,1-.1*kq)
    }else if(s.kickTime>=.22&&s.kickTime<1.35&&b.y<.34&&!reduced.matches){
      const bq=clamp((.34-b.y)/.05)
      ball.setLocalScale(1+.12*bq,1-.14*bq,1+.12*bq)
    }else ball.setLocalScale(1,1,1)
    if(phase==='walk'){
      board.setPosition(grill.findByName('Apoyo').getPosition())
      board.setLocalScale(1,1,1)
      rot(board,0,0,0)
    }else if(phase==='won'){
      if(wt<.12){
        const gp=piv.Grip.getPosition()
        board.setPosition(gp)
        serveFrom.x=gp.x;serveFrom.y=gp.y;serveFrom.z=gp.z;serveFrom.yaw=p.yaw*deg
        board.setLocalScale(1,1,1)
        rot(board,0,p.yaw*deg,0)
      }else if(wt<.44){
        const u=clamp((wt-.12)/.32)
        const e=1-(1-u)*(1-u)
        const arc=Math.sin(u*Math.PI)
        board.setPosition(lerp(serveFrom.x,-2,e),lerp(serveFrom.y,1.034,u)+arc*.52,lerp(serveFrom.z,.78,e))
        const targetYaw=shortAngle(serveFrom.yaw,0)
        rot(board,arc*14,lerp(serveFrom.yaw,targetYaw,e),0)
        const st=reduced.matches?0:arc*.08
        board.setLocalScale(1-st*.5,1+st,1-st*.5)
      }else{
        if(!serveLanded){
          serveLanded=true
          addTrauma(.42)
          emit(-2,1.08,.78,10,1.9,2.1,.56,.09)
        }
        const it=wt-.44
        const sq=reduced.matches?0:Math.exp(-it*14)*Math.cos(it*34)*.16
        board.setPosition(-2,1.034,.78)
        board.setLocalScale(1+sq,1-sq*1.15,1+sq)
        rot(board,0,0,0)
      }
    }else{
      board.setPosition(piv.Grip.getPosition())
      if(pickFx>0&&!reduced.matches){
        const u=1-pickFx/.32
        const sq=Math.sin(u*Math.PI*2)*(1-u)*.11
        board.setLocalScale(1+sq,1-sq,1+sq)
      }else board.setLocalScale(1,1,1)
      rot(board,0,p.yaw*deg,0)
    }
    goal.enabled=phase==='carry'
    if(goal.enabled){
      const gp=reduced.matches?1:1+.045*Math.sin(t*5.4)
      goal.setLocalScale(1.38*gp,1,.91*gp)
    }
    for(const pt of particles){
      if(!pt.e.enabled)continue
      pt.age+=dt
      if(pt.age>=pt.life){pt.e.enabled=false;continue}
      pt.vy-=6.2*dt
      pt.x+=pt.vx*dt;pt.y=Math.max(.05,pt.y+pt.vy*dt);pt.z+=pt.vz*dt
      const s0=pt.size*(1-pt.age/pt.life)
      pt.e.setPosition(pt.x,pt.y,pt.z)
      pt.e.setLocalScale(s0,s0,s0)
    }
    const targetZoom=phase==='won'&&wt>.34&&!reduced.matches?clamp((wt-.34)/.52):0
    zoomBlend=lerp(zoomBlend,targetZoom,dt>0?Math.min(1,dt*6):1)
    const smoothZoom=zoomBlend*zoomBlend*(3-2*zoomBlend)
    camera.camera.orthoHeight=baseOrtho*(1-.18*smoothZoom)
    const lookX=lerp(0,(p.x-2)*.24,smoothZoom)
    const lookY=lerp(.62,.92,smoothZoom)
    const lookZ=lerp(0,(p.z+.78)*.24,smoothZoom)
    if(trauma>0&&!reduced.matches){
      trauma=Math.max(0,trauma-dt*3.4)
      const mag=trauma*trauma*.2
      const ox=Math.sin(t*67)*mag,oy=Math.cos(t*53)*mag
      camera.setLocalPosition(baseCam[0]+ox*cos,baseCam[1]+oy,baseCam[2]-ox*sin)
      camera.lookAt(lookX+ox*cos*.4,lookY+oy*.4,lookZ-ox*sin*.4)
    }else{
      camera.setLocalPosition(baseCam[0],baseCam[1],baseCam[2])
      camera.lookAt(lookX,lookY,lookZ)
    }
    ps.setPosition(p.x,.015,p.z);ring.setPosition(p.x,.024,p.z)
    ds.setPosition(d.x,.015,d.z);ks.setPosition(k.x,.015,k.z);bs.setPosition(b.x,.014,b.z)
  }
  let destroyed=false
  function destroy(){
    if(destroyed)return
    destroyed=true
    app.off('update',update)
    try{app.destroy()}catch{}
  }
  app.on('update',update);app.start()
  return {paint,resize,project,cos,sin,destroy}
}
