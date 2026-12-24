import * as pc from './vendor/playcanvas.min.mjs'
import {furniture,blocked,KICK_HIT} from './reglas.mjs'
import {tenir} from './cpu.mjs'
import {setupRigPlayer,setupRigLois,setupRigKichi} from './rig-elenco.mjs'
import {modoElenco,createElencoDibujado} from './elenco-dibujado.mjs'
import {createQuinchoCamera} from './camara-quincho.mjs'
import {attachQuinchoVfx} from './vfx-quincho.mjs'

const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
const lerp=(a,b,t)=>a+(b-a)*t
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)}
const DEG=180/Math.PI
const shortAngle=(from,to)=>from+((to-from+540)%360+360)%360-180
// Resorte amortiguado: da peso (retraso, pasada y asentamiento) sin tocar la simulación.
function spring(o,target,stiff,damp,dt){
  for(let i=0;i<2;i++){
    o.v+=((target-o.x)*stiff-o.v*damp)*dt/2
    o.x+=o.v*dt/2
  }
  return o.x
}

// Muchos sprites, un solo draw call: partículas, brillos, humo y papelitos.
const CELLS={glow:0,paper:1,puff:2,star:3,alert:4}
function atlas(device){
  const c=document.createElement('canvas');c.width=640;c.height=128
  const g=c.getContext('2d')
  const radial=(i,stops)=>{
    const r=g.createRadialGradient(i*128+64,64,0,i*128+64,64,62)
    for(const [o,a] of stops)r.addColorStop(o,'rgba(255,255,255,'+a+')')
    g.fillStyle=r;g.fillRect(i*128,0,128,128)
  }
  radial(0,[[0,1],[.16,.72],[.45,.2],[1,0]])
  g.fillStyle='#fff';g.fillRect(128+26,26,76,76)
  radial(2,[[0,.75],[.5,.5],[.8,.16],[1,0]])
  g.beginPath()
  for(let i=0;i<8;i++){
    const r=i%2?13:58,a=i*Math.PI/4
    g.lineTo(384+64+Math.cos(a)*r,64+Math.sin(a)*r)
  }
  g.fill()
  g.translate(512+64,64)
  g.fillStyle='#4d170b';g.beginPath();g.arc(0,0,60,0,7);g.fill()
  g.fillStyle='#ffd443';g.beginPath();g.arc(0,0,50,0,7);g.fill()
  g.fillStyle='#4d170b';g.beginPath();g.moveTo(-12,-36);g.lineTo(12,-36);g.lineTo(7,10);g.lineTo(-7,10);g.fill()
  g.beginPath();g.arc(0,26,9,0,7);g.fill()
  const t=new pc.Texture(device,{width:640,height:128,format:pc.PIXELFORMAT_SRGBA8,mipmaps:true,
    addressU:pc.ADDRESS_CLAMP_TO_EDGE,addressV:pc.ADDRESS_CLAMP_TO_EDGE})
  t.setSource(c)
  return t
}
function spriteBatch(app,map,max,blend,right,up){
  const dev=app.graphicsDevice
  const fmt=new pc.VertexFormat(dev,[
    {semantic:pc.SEMANTIC_POSITION,components:3,type:pc.TYPE_FLOAT32},
    {semantic:pc.SEMANTIC_TEXCOORD0,components:2,type:pc.TYPE_FLOAT32},
    {semantic:pc.SEMANTIC_COLOR,components:4,type:pc.TYPE_UINT8,normalize:true},
  ])
  const vb=new pc.VertexBuffer(dev,fmt,max*4,{usage:pc.BUFFER_DYNAMIC})
  const idx=new Uint16Array(max*6)
  for(let i=0;i<max;i++){const o=i*6,k=i*4;idx[o]=k;idx[o+1]=k+1;idx[o+2]=k+2;idx[o+3]=k;idx[o+4]=k+2;idx[o+5]=k+3}
  const mesh=new pc.Mesh(dev)
  mesh.vertexBuffer=vb
  mesh.indexBuffer[0]=new pc.IndexBuffer(dev,pc.INDEXFORMAT_UINT16,idx.length,pc.BUFFER_STATIC,idx.buffer)
  const draw=mesh.primitive[0]={type:pc.PRIMITIVE_TRIANGLES,base:0,baseVertex:0,count:0,indexed:true}
  mesh.aabb=new pc.BoundingBox(new pc.Vec3(0,2,0),new pc.Vec3(40,20,40))
  const m=new pc.StandardMaterial()
  m.useLighting=false;m.useTonemap=false;m.diffuse.set(0,0,0);m.emissive.set(1,1,1)
  m.emissiveMap=map;m.emissiveVertexColor=true
  m.opacityMap=map;m.opacityMapChannel='a';m.opacityVertexColor=true;m.opacityVertexColorChannel='a'
  m.blendType=blend;m.depthWrite=false;m.cull=pc.CULLFACE_NONE;m.update()
  const buf=vb.lock(),f32=new Float32Array(buf),u8=new Uint8Array(buf)
  let n=0
  function quad(cell,x,y,z,size,r,g,b,a,rot=0,flat=1){
    if(n>=max||a<=.004||size<=0)return
    const c=Math.cos(rot)*size*.5,s=Math.sin(rot)*size*.5,u=cell/5
    const cr=r*r*255,cg=g*g*255,cb=b*b*255,ca=Math.min(255,a*255)
    for(let i=0;i<4;i++){
      const ex=i===0||i===3?-1:1,ey=(i<2?-1:1)*flat
      const h=ex*c-ey*s,v=ex*s+ey*c
      const o=(n*4+i)*6,k=o*4+20
      f32[o]=x+right.x*h+up.x*v
      f32[o+1]=y+right.y*h+up.y*v
      f32[o+2]=z+right.z*h+up.z*v
      f32[o+3]=u+(ex>0?.198:.002);f32[o+4]=i<2?1:0
      u8[k]=cr;u8[k+1]=cg;u8[k+2]=cb;u8[k+3]=ca
    }
    n++
  }
  function flush(){
    draw.count=n*6
    n=0
    vb.unlock()
  }
  flush()
  const e=new pc.Entity();app.root.addChild(e)
  e.addComponent('render',{meshInstances:[new pc.MeshInstance(mesh,m)],castShadows:false,receiveShadows:false})
  return {quad,flush}
}

export async function stage(canvas,update){
  const app=new pc.Application(canvas,{graphicsDeviceOptions:{alpha:false,antialias:true}})
  app.graphicsDevice.maxPixelRatio=Math.min(window.devicePixelRatio,1.7)
  const root=app.root
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  function group(x,y,z,parent=root){
    const a=new pc.Entity();parent.addChild(a);a.setLocalPosition(x,y,z);return a
  }

  // ---------- Cámara: misma diagonal de siempre, ahora acompaña ----------
  const yaw=18*Math.PI/180,cos=Math.cos(yaw),sin=Math.sin(yaw)
  const look=new pc.Vec3(0,.62,0)
  const arm=new pc.Vec3(sin*20,18.68,cos*20).normalize().mulScalar(22)
  const camera=group(look.x+arm.x,look.y+arm.y,look.z+arm.z)
  camera.addComponent('camera',{projection:pc.PROJECTION_ORTHOGRAPHIC,clearColor:new pc.Color(.16,.2,.1),
    nearClip:4,farClip:46,toneMapping:pc.TONEMAP_NEUTRAL})
  camera.lookAt(look)
  const camRight=camera.right.clone(),camUp=camera.up.clone()
  const camara=createQuinchoCamera(pc,camera,arm,camRight,camUp)
  function resize(){
    app.resizeCanvas(innerWidth,innerHeight)
    camara.resize(innerWidth,innerHeight,reduced.matches)
  }
  app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);app.setCanvasResolution(pc.RESOLUTION_AUTO)
  resize()
  const tmp=new pc.Vec3(),screen=new pc.Vec3()
  const project=(x,y,z)=>camera.camera.worldToScreen(tmp.set(x,y,z),screen)

  // ---------- Luz: sol bajo de atardecer + cielo frío + rebote de las baldosas ----------
  // Una sola luz dinámica con sombra. Rebote, cielo, brasas y guirnalda van horneados
  // en los vértices al cargar: mismo clima, sin pagar luces extra por píxel.
  const sunDir=new pc.Vec3(.74,-.8,-.5).normalize(),SUN=[1.95,1.68,1.29],SKY=[.53,.53,.67]
  const sun=group(0,10,0)
  sun.addComponent('light',{type:'directional',color:new pc.Color(1,.86,.66),intensity:1.95,
    castShadows:true,shadowResolution:1024,shadowDistance:38,shadowBias:.22,normalOffsetBias:.05,
    shadowIntensity:.86,shadowType:pc.SHADOW_PCF3_32F})
  sun.setRotation(new pc.Quat().setFromDirections(new pc.Vec3(0,-1,0),sunDir))
  app.scene.ambientLight=new pc.Color(...SKY)
  app.scene.exposure=1
  app.scene.clusteredLightingEnabled=false
  const glows=[[4.95,1.15,-3.3,2,1.05,.3,4],[-6.35,1.5,-3.2,.4,.72,.8,3.2],
    [-5.6,2.05,-4.05,1.1,.75,.33,4.2],[-1.6,2.05,-4.05,1.1,.75,.33,4.2],[2.4,2.05,-4.05,1.1,.75,.33,4.2],[7.2,2.05,-4.05,1.1,.75,.33,3.6]]
  function bake(model,id,place){
    each(model,(mi,part)=>{
      const vb=mi.mesh.vertexBuffer,it=new pc.VertexIterator(vb)
      const c=it.element[pc.SEMANTIC_COLOR],v=it.element[pc.SEMANTIC_POSITION],n=it.element[pc.SEMANTIC_NORMAL]
      for(let i=0;i<vb.numVertices;i++,it.next()){
        const q=tenir(id,part,c.get(0),c.get(1),c.get(2))||[c.get(0),c.get(1),c.get(2)]
        const nx=n.get(0),ny=n.get(1),nz=n.get(2),lit=.75*Math.max(0,-(nx*sunDir.x+ny*sunDir.y+nz*sunDir.z))
        const under=Math.max(0,-ny)*.22,add=[under,under*.66,under*.45]
        if(place){
          const cool=.5*Math.max(0,.68*nx+.55*ny-.49*nz)
          add[0]+=cool*.5;add[1]+=cool*.62;add[2]+=cool
          for(const [x,y,z,r,g,b,range] of glows){
            const dx=x-v.get(0)-place[0],dy=y-v.get(1),dz=z-v.get(2)-place[1],d=Math.hypot(dx,dy,dz)
            if(d>=range)continue
            const k=Math.max(0,(nx*dx+ny*dy+nz*dz)/(d||1))*(1-d/range)
            add[0]+=r*k;add[1]+=g*k;add[2]+=b*k
          }
        }
        for(let k=0;k<3;k++)q[k]*=Math.min(3,1+add[k]/(SKY[k]+SUN[k]*lit))
        c.set(q[0],q[1],q[2],1)
      }
      it.end()
    })
  }

  function glbRes(name){
    return new Promise((resolve,reject)=>app.assets.loadFromUrl('./modelos/'+name+'.glb','container',(err,a)=>{
      if(err)return reject(new Error('No se pudo cargar '+name+': '+err))
      resolve(a.resource)
    }))
  }
  function glb(name){
    return glbRes(name).then(res=>{
      const entity=res.instantiateRenderEntity()
      root.addChild(entity);return entity
    })
  }
  // Los personajes: dibujos de la saga (lo normal), muñecos articulados (?rig=b) o los primeros (?rig=a)
  const modo=modoElenco(),rigMode=modo==='b'
  const muneco=(rigName,name)=>modo==='c'?null:rigMode?glbRes(rigName):glb(name)
  const [patio,grill,playerLoaded,dogLoaded,kichiLoaded,board,ball,garden,dibujos]=await Promise.all([
    glb('patio'),glb('parrilla'),muneco('jugador-rig','jugador'),muneco('lois-rig','lois'),muneco('kichi-rig','kichi'),
    glb('tabla'),glb('pelota'),glb('jardin'),modo==='c'?createElencoDibujado(pc,app,{camRight,camUp}):null
  ])
  const rig=dibujos?dibujos.facu:rigMode?setupRigPlayer(pc,root,playerLoaded):null
  const rigLois=dibujos?dibujos.lois:rigMode?setupRigLois(pc,root,dogLoaded):null
  const rigKichi=dibujos?dibujos.kichi:rigMode?setupRigKichi(pc,root,kichiLoaded):null
  const player=rig?rig.entity:playerLoaded
  const dog=rigLois?rigLois.entity:dogLoaded
  const kichi=rigKichi?rigKichi.entity:kichiLoaded
  const each=(model,fn)=>{for(const r of model.findComponents('render'))for(const mi of r.meshInstances)fn(mi,r.entity.name)}
  function tint(model,r,g,b,gloss){
    each(model,mi=>{const m=mi.material
      m.diffuse.set(r,g,b);m.useMetalness=false;m.gloss=gloss||0
      const k=gloss?.16:0;m.specular.set(k,k,k);m.update()})
  }
  tint(garden,.95,.86,.7)
  tint(patio,.9,.95,1.08)
  tint(board,1,.94,.88,.52)
  for(const m of [grill,rig?rig.model:player,rigLois?rigLois.model:dog,rigKichi?rigKichi.model:kichi,ball])if(m)tint(m,1,1,1)
  // En modo rig (?rig=b) la paleta de saga y el AO vienen horneados en Blender (COLOR_0 UINT16); nunca correr bake().
  bake(patio,'patio',[0,0]);bake(garden,'jardin',[0,0]);bake(grill,'parrilla',[5.62,-4.22])
  if(modo==='a'){
    for(const [model,id] of [[player,'jugador'],[dog,'lois'],[kichi,'kichi']])bake(model,id)
  }
  const vfx=attachQuinchoVfx(pc,app,{camera,camRight,camUp,reduced})
  const RIM=[
    [rig?rig.model:player,'#ffb45c',.95],
    [rigLois?rigLois.model:dog,'#ffb45c',.9],
    [rigKichi?rigKichi.model:kichi,'#ffc27a',.8],
    [board,'#ffa94a',.7],
  ]
  for(const [m,c,k] of RIM)vfx.applyStylizedRim(m,c,k)
  if(typeof window!=='undefined'){
    window.__cap5={pc,app,vfx,camera,RIM}
    window.__rigDebug=rig
      ?()=>{const facu=rig.inspect(),lois=rigLois.inspect(),kichiInfo=rigKichi.inspect();return {...facu,facu,lois,kichi:kichiInfo}}
      :()=>{const p=piv.Grip.getPosition();const grip=[+p.x.toFixed(4),+p.y.toFixed(4),+p.z.toFixed(4)];return {rig:'a',state:'procedural',joints:{Grip:grip},facu:{rig:'a',state:'procedural',joints:{Grip:grip}},lois:{rig:'a',state:'procedural'},kichi:{rig:'a',state:'procedural'}}}
  }
  grill.setPosition(5.62,0,-4.22)
  const support=grill.findByName('Apoyo').getPosition().clone()
  const rot=(node,x=0,y=0,z=0)=>node.setLocalEulerAngles(x,y,z)
  const qa=new pc.Quat(),qb=new pc.Quat()
  // Giro propio primero (cabeceo y balanceo) y rumbo después: se inclina hacia donde va.
  function orient(node,heading,pitch=0,roll=0){
    qa.setFromEulerAngles(0,heading,0);qb.setFromEulerAngles(pitch,0,roll)
    node.setLocalRotation(qa.mul(qb))
  }
  function squash(node,s){
    const y=1+clamp(s,-.2,.2),w=1/Math.sqrt(y)
    node.setLocalScale(w,y,w)
  }
  const joints=(model,names)=>Object.fromEntries(names.split(' ').map(k=>[k,model.findByName(k)]))
  const human='ArmL ArmR Head LegL LegR',piv=rig?{Grip:rig.grip}:joints(player,human+' Grip'),
    fan=rigKichi?null:joints(kichi,human),
    pup=rigLois?null:joints(dog,'LegFL LegBR LegFR LegBL Head Tail')

  // ---------- Calcos de piso ----------
  function texture(shade){
    const c=document.createElement('canvas');c.width=c.height=128
    shade(c.getContext('2d'))
    const t=new pc.Texture(app.graphicsDevice,{width:128,height:128,format:pc.PIXELFORMAT_R8_G8_B8_A8,mipmaps:true})
    t.setSource(c)
    const m=new pc.StandardMaterial()
    m.useLighting=false;m.diffuse.set(0,0,0);m.emissive.set(1,1,1);m.emissiveMap=t;m.opacityMap=t;m.opacityMapChannel='a'
    m.blendType=pc.BLEND_NORMAL;m.depthWrite=false;m.update()
    return m
  }
  const shadow=texture(c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'rgba(58,20,22,.7)');g.addColorStop(.55,'rgba(58,20,22,.3)');g.addColorStop(1,'rgba(58,20,22,0)')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  const halo=texture(c=>{
    for(const [w,col] of [[12,'#1c5848'],[7,'#93ffcb']]){
      c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.arc(64,64,54,0,Math.PI*2);c.stroke()
    }
  })
  const alertTex=texture(c=>{
    const g=c.createRadialGradient(64,64,12,64,64,60)
    g.addColorStop(0,'rgba(255,90,40,.12)');g.addColorStop(.68,'rgba(255,110,48,.42)');g.addColorStop(.87,'rgba(255,236,130,.97)');g.addColorStop(1,'rgba(255,148,58,0)')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  const gold=texture(c=>{
    c.strokeStyle='#fff269';c.setLineDash([10,5]);c.lineWidth=8;c.strokeRect(6,6,116,116)
  })
  function patch(x,z,w,d,m=shadow,y=.012){
    const e=group(x,y,z);e.setLocalScale(w,1,d)
    e.addComponent('render',{type:'plane',material:m,castShadows:false,receiveShadows:false})
    if(dibujos)e.render.meshInstances[0].drawBucket=240 // el piso, antes que los personajes dibujados
    return e
  }
  const ps=patch(0,0,1.3,1),ds=patch(0,0,1.3,1.25),ks=patch(0,0,1.7,1.4),bs=patch(0,0,.83,.72)
  const ring=patch(0,0,1.47,1.47,halo,.021)
  const kichiRing=patch(-6.7,-1.38,1.95,1.95,alertTex,.026),dogRing=patch(0,0,1.9,1.9,alertTex,.027)
  for(const [x,z,w,d] of furniture)patch(x,z,w*2.9,d*3.2)
  const goal=patch(-2,.78,1.38,.91,gold,1.012)
  const match=group(-6.25,1.61,-4.115)
  const white=new pc.StandardMaterial()
  white.useLighting=false;white.diffuse.set(0,0,0);white.emissive.set(1,.98,.9);white.update()
  match.addComponent('render',{type:'sphere',material:white,castShadows:false})

  // ---------- Partículas (pool fijo, sin asignaciones por cuadro) ----------
  const map=atlas(app.graphicsDevice)
  const soft=spriteBatch(app,map,150,pc.BLEND_NORMAL,camRight,camUp)
  const light=spriteBatch(app,map,170,pc.BLEND_ADDITIVEALPHA,camRight,camUp)
  const pool=Array.from({length:190},()=>({life:0,age:0}))
  let next=0
  const rnd=(a,b)=>a+Math.random()*(b-a)
  function spawn(cell,add,x,y,z,vx,vy,vz,life,size,grow,color,alpha=1,grav=0,drag=0,spin=0){
    if(reduced.matches)return
    const p=pool[next++%pool.length]
    p.cell=cell;p.add=add;p.x=x;p.y=y;p.z=z;p.vx=vx;p.vy=vy;p.vz=vz;p.age=0;p.life=life
    p.size=size;p.grow=grow;p.color=color;p.alpha=alpha;p.grav=grav;p.drag=drag
    p.rot=rnd(0,6);p.spin=spin*rnd(-1,1)
  }
  const EMBER=[1,.5,.14],SPARK=[1,.86,.4],SMOKE=[.86,.8,.78],DUST=[.93,.72,.52]
  const FIESTA=[[1,.83,.26],[.93,.35,.22],[.35,.8,.66],[1,.96,.84]],CELESTE=[[.45,.78,1],[1,1,1]]
  const MEAT=[[.5,.2,.1],[.42,.14,.08],[.5,.75,.25],[.95,.75,.35]]
  function burst(cell,add,x,y,z,count,speed,up,life,size,colors,grav=7,drag=1.2,spin=9){
    for(let i=0;i<count;i++){
      const a=(i+Math.random()*.7)/count*Math.PI*2,sp=speed*rnd(.55,1.15)
      spawn(cell,add,x,y,z,Math.cos(a)*sp,up*rnd(.7,1.25),Math.sin(a)*sp,life*rnd(.8,1.2),size*rnd(.75,1.25),.35,
        colors[i%colors.length],1,grav,drag,spin)
    }
  }
  const dust=(x,z,n,sp=.7,s=.3)=>{
    for(let i=0;i<n;i++){
      const a=Math.random()*6.28
      spawn(CELLS.puff,false,x,.09,z,Math.cos(a)*sp,rnd(.15,.5),Math.sin(a)*sp,rnd(.3,.5),s*rnd(.7,1.1),1.8,DUST,.5,0,3,1)
    }
  }
  const motes=Array.from({length:26},(_,i)=>{
    const h=k=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v)}
    return [h(1)*20-10,.5+h(2)*2.6,h(3)*12-6,h(4)*6.28,.4+h(5)*.7]
  })
  const rate={ember:0,smoke:0,steam:0,paper:0}
  const every=(key,perSecond,dt)=>{
    rate[key]+=perSecond*dt
    if(rate[key]<1)return false
    rate[key]=rate[key]%1
    return true
  }

  // ---------- Estado visual (nunca altera las reglas) ----------
  const S=()=>({x:0,v:0})
  const vis={lean:S(),roll:S(),sq:S(),trayP:S(),trayR:S(),dogSq:S(),dogRoll:S(),dogPitch:S(),dogHead:S(),fanSq:S(),fanLean:S()}
  let prevTime=0,prev={},prevYaw=0,prevDogYaw=0,mirada=0,prevSpeed=0,prevStep=0
  let pickT=9,dogAlert=9,fanAlert=9,kicked=false,landed=false,dropped=false,fest=0,flash=0
  const from={x:0,y:1,z:0,yaw:0},drop={x:0,z:0},boardPos=new pc.Vec3()
  const shake=n=>camara.shake(n)
  function restart(s){
    for(const k in vis)vis[k].x=vis[k].v=0
    for(const p of pool)p.life=0
    fest=flash=0;pickT=dogAlert=fanAlert=9;kicked=s.kickTime>=KICK_HIT;landed=dropped=false
    prevYaw=s.p.yaw;prevDogYaw=mirada=s.dog.yaw;prevSpeed=prevStep=0
    prev={phase:s.phase,kichi:s.kichiTriggered,following:s.following,stalk:(s.dogStalk||0)>0,esquives:s.esquives}
    if(rig)rig.reset()
    if(rigLois)rigLois.reset()
    if(rigKichi)rigKichi.reset()
    camara.reset()
  }
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
  const motion=()=>reduced.matches?.35:1

  function paint(s,real){
    const {p,dog:d,kichi:k,ball:b,phase,time:t}=s
    if(t<prevTime||prev.phase===undefined)restart(s)
    const dt=clamp(t-prevTime,0,.05),live=dt>0
    const rdt=real===undefined?dt:Math.min(real,.05)
    prevTime=t
    const M=motion(),wt=phase==='won'?Math.max(0,t-s.winTime):0,lt=phase==='lost'?Math.max(0,t-s.loseTime):0

    // ----- eventos -----
    if(prev.phase==='walk'&&phase==='carry'){
      pickT=0;vis.sq.v-=2.4
      vfx.onEvent('pick',support)
    }
    if(!kicked&&s.kickTime>=KICK_HIT){
      kicked=true;shake(.4);vfx.onEvent('kick',b)
      burst(CELLS.star,true,b.x,.35,b.z,7,2.3,1.6,.34,.3,[SPARK],3,2,6)
      dust(b.x,b.z,5,1.5,.42)
    }
    const stalking=(s.dogStalk||0)>0
    if(!prev.kichi&&s.kichiTriggered){fanAlert=0;flash=1;shake(.2);vis.fanSq.v-=2.6;vfx.onEvent('goal',k)}
    if((!prev.stalk&&stalking)||(!prev.following&&s.following)){dogAlert=0;vis.dogSq.v-=3;dust(d.x,d.z,3,.8)}
    if(s.esquives>prev.esquives){
      shake(.34);vis.sq.v+=2.2
      vfx.onEvent('dodge',p)
      burst(CELLS.star,true,p.x,1.1,p.z,9,2.2,1.8,.5,.34,[SPARK,[.6,1,.8]],2.5,1.6,6)
    }
    if(prev.phase!=='won'&&phase==='won'){
      landed=false;from.x=boardPos.x;from.y=boardPos.y;from.z=boardPos.z;from.yaw=p.yaw*DEG;vis.sq.v-=1.8
    }
    if(prev.phase!=='lost'&&phase==='lost'){
      dropped=false;shake(.62);camara.pulse(.03)
      const foe=s.reason==='lois'?d:k
      from.x=boardPos.x;from.y=boardPos.y;from.z=boardPos.z;from.yaw=p.yaw*DEG
      const a0=s.reason==='lois'?Math.atan2(d.z-p.z,d.x-p.x)+.9:Math.atan2(p.z-foe.z,p.x-foe.x)
      for(let i=0;i<9;i++){
        const a=a0+(i%2?1:-1)*Math.ceil(i/2)*.7
        drop.x=p.x+Math.cos(a)*1.15;drop.z=p.z+Math.sin(a)*1.15
        if(!blocked(drop.x,drop.z,.5))break
      }
      burst(CELLS.star,true,(p.x+foe.x)/2,1,(p.z+foe.z)/2,8,2.4,1.8,.36,.36,[SPARK],3,2,6)
      vis.sq.v-=2.8
    }
    prev.phase=phase;prev.kichi=s.kichiTriggered;prev.following=s.following;prev.stalk=stalking;prev.esquives=s.esquives
    pickT+=dt;dogAlert+=dt;fanAlert+=dt;flash=Math.max(0,flash-dt*1.4)
    fest=phase==='won'&&wt>.44?Math.min(1,fest+dt*4):Math.max(0,fest-dt*2)

    // ----- Facu -----
    const run=Math.min(1,p.speed*2),pace=clamp(p.speed/2.32)
    const carrying=phase==='carry',cyc=p.walk*6.9
    if(live){
      const accel=p.speed-prevSpeed
      if(accel>.8){vis.sq.v-=1.1;if(!carrying)dust(p.x,p.z,2,.5,.24)}
      if(accel<-.8){vis.lean.v+=70;vis.sq.v-=.9}
      vis.trayP.v-=accel*95;prevSpeed=p.speed
      const turn=wrap(p.yaw-prevYaw)/dt;prevYaw=p.yaw
      spring(vis.lean,carrying?-2.5*run:13*pace,170,17,dt)
      spring(vis.roll,clamp(-turn*(carrying?1.1:1.7),-13,13),150,17,dt)
      spring(vis.trayP,0,130,9,dt);spring(vis.trayR,clamp(turn*1.7,-12,12),120,9,dt)
      spring(vis.sq,0,330,17,dt)
      const foot=Math.floor(cyc/Math.PI+.5)
      if(foot!==prevStep){
        prevStep=foot
        if(p.speed>.5){vis.sq.v-=carrying?.32:.5;if(!carrying)dust(p.x,p.z,1,.25,.22)}
      }
    }
    let lift=0
    if(rig){
      rig.update({phase,speed:p.speed,yawDeg:p.yaw*DEG,pickT,wt,kickTime:s.kickTime,support,pX:p.x,pZ:p.z,rollDeg:vis.roll.x*M,reduced:reduced.matches,lt,dt,t})
      lift=phase==='won'&&wt>.44?Math.max(0,Math.sin(((wt-.44)*1.2)%1*Math.PI)*.16*M):0
    }else{
      const swing=Math.sin(cyc)*run*32
      lift=.039*Math.sin(Math.abs(swing)*Math.PI/64)+.035*pace*Math.abs(Math.cos(cyc))*M
      let legL=swing,legR=-swing,armL=-swing*.95,armR=swing*.95,armOut=3+4*pace
      let pitch=vis.lean.x*M,roll=vis.roll.x*M,heading=p.yaw*DEG
      let headX=-6+Math.sin(2.7*t)*1.9-vis.lean.x*.55*M,headY=Math.sin(t*1.55)*3*(1-run),headZ=-vis.roll.x*.5*M
      if(carrying){armL=armR=-75;armOut=0;headX-=2}
      if(carrying&&pickT<.4){
        // Se agacha, estira los brazos y recién ahí recibe el peso.
        const u=pickT/.4,reach=Math.sin(clamp(u/.6)*Math.PI)
        armL=armR=lerp(-30,-75,smooth(u/.35))-24*reach;pitch+=13*reach*M
        const aim=Math.atan2(support.x-p.x,support.z-p.z)*DEG
        heading=lerp(aim,shortAngle(aim,heading),smooth((u-.55)/.45))
      }
      const kt=s.kickTime
      if(kt>=0&&kt<.46&&(carrying||phase==='lost')){
        const wind=smooth(kt/KICK_HIT),hit=smooth((kt-KICK_HIT)/.06),back=smooth((kt-.2)/.26)
        legR=lerp(lerp(legR,42,wind)-112*hit,-swing,back)
        pitch+=(9*wind-19*hit)*(1-back)*M
      }
      if(phase==='won'){
        legL=legR=0
        if(wt<.14){armL=armR=-75+16*Math.sin(wt/.14*Math.PI);pitch-=5*Math.sin(wt/.14*Math.PI)*M}
        else if(wt<.44){
          const u=(wt-.14)/.3
          armL=armR=lerp(-75,-60,u)-34*Math.sin(u*Math.PI);pitch+=17*Math.sin(u*Math.PI)*M
        }else{
          // Salto con anticipación, aire y aplaste en cada apoyo.
          const it=wt-.44,j=(it*1.9)%1,air=clamp((j-.18)/.64),up=4*air*(1-air)
          lift=up*.34*M
          if(live)vis.sq.x=lerp(vis.sq.x,j<.18?-.13*Math.sin(j/.18*Math.PI):j>.82?-.12*Math.sin((j-.82)/.18*Math.PI):.07*up,.6)*M
          armL=armR=lerp(-120,-168,up);armOut=22+10*up
          legL=-16*up;legR=20*up
          heading=shortAngle(p.yaw*DEG,18+22*Math.sin(it*4.2))
          headX=-14+6*up;headY=Math.sin(it*5.5)*9;headZ=Math.sin(it*6)*5
          heading=lerp(p.yaw*DEG,heading,smooth(it/.3));pitch=-4*up
        }
      }
      if(phase==='lost'){
        const hit=Math.sin(clamp(lt/.42)*Math.PI),sad=smooth((lt-.4)/.35)
        legL=26*hit;legR=-22*hit;lift=.1*hit*M
        pitch=(-21*hit+5*sad)*M;roll=8*hit*M
        armL=lerp(-75,-150,hit)*(1-sad)-14*sad;armR=lerp(-75,-135,hit)*(1-sad)-14*sad;armOut=26*hit+5
        headX=-18*hit+20*sad;headY=10*Math.sin(lt*9)*sad
      }
      player.setPosition(p.x,lift,p.z)
      orient(player,heading,pitch,roll)
      squash(player,(vis.sq.x+(1-run)*.011*Math.sin(t*2.7))*M)
      rot(piv.LegL,legL);rot(piv.LegR,legR)
      rot(piv.ArmL,armL,0,-armOut);rot(piv.ArmR,armR,0,armOut)
      rot(piv.Head,headX,headY,headZ)
    }
    const kt=s.kickTime

    // ----- Lois: mira, acecha, sale disparada -----
    const gap=Math.hypot(p.x-d.x,p.z-d.z),dash=clamp((d.speed-1.2)/1.2)
    // Quieta, el cuerpo cuenta qué quiere: juega frente a la pelota o se agazapa siguiendo la tabla.
    const quieta=(carrying||phase==='walk')&&!s.following&&d.speed<.2
    const juega=quieta&&s.antojo==='pelota'&&s.kickTime<0?1:0
    const stalk=Math.max(s.dogStalk||0,quieta&&!juega&&(carrying&&gap<4.6||s.antojo==='carne')?1:0)
    if(live){
      const turn=wrap(d.yaw-prevDogYaw)/dt;prevDogYaw=d.yaw
      spring(vis.dogRoll,clamp(-turn*1.8,-14,14),150,16,dt)
      spring(vis.dogPitch,stalk*9+dash*4,120,15,dt)
      spring(vis.dogSq,0,300,15,dt)
      const foco=juega?b:p,rumbo=quieta?Math.atan2(foco.x-d.x,foco.z-d.z):d.yaw
      mirada+=wrap(rumbo-mirada)*Math.min(1,dt*(quieta?4:18))
      const aim=d.speed<1?clamp(wrap(Math.atan2(foco.x-d.x,foco.z-d.z)-mirada)*DEG,-72,72):0
      spring(vis.dogHead,aim,90,15,dt)
    }
    let dogX=d.x,dogZ=d.z
    if(rigLois){
      rigLois.update({phase,speed:d.speed,yawDeg:mirada*DEG,stalk,juega,following:s.following,dogX:d.x,dogZ:d.z,lt,wt,reason:s.reason,dropX:drop.x,dropZ:drop.z,rollDeg:vis.dogRoll.x*M,reduced:reduced.matches,dt,t})
      const dp=rigLois.entity.getPosition();dogX=dp.x;dogZ=dp.z
    }else{
      const gait=d.walk*(dash>.4?6.2:9),amp=Math.min(1,d.speed)
      const trot=21*Math.sin(gait)*amp
      let hop=Math.abs(Math.sin(gait))*.03*amp+dash*.07*Math.max(0,Math.sin(gait))
      let dogPitch=vis.dogPitch.x+dash*8*Math.cos(gait),wag=t*(s.following||juega?19:stalk?3:8),dogHeadX=-7+4*Math.sin(t*4)-stalk*9
      let dogYaw=mirada*DEG,dogHeadY=vis.dogHead.x
      // Invita a jugar: rebota sobre las patas de adelante.
      if(juega){const u=Math.abs(Math.sin(t*5.2));hop=u*.12;dogPitch=12-16*u}
      if(phase==='won'&&wt>.44){hop=Math.abs(Math.sin((wt-.44)*9))*.2;dogPitch=-10*Math.cos((wt-.44)*9);wag=t*24;dogHeadX=-18}
      if(phase==='lost'&&s.reason==='lois'){
        // Salta a la tabla y se queda comiendo.
        const u=smooth(lt/.4),dx=drop.x-d.x,dz=drop.z-d.z,n=Math.hypot(dx,dz)||1,reach=Math.max(0,n-.72)
        dogX=d.x+dx/n*reach*u;dogZ=d.z+dz/n*reach*u
        dogYaw=lerp(d.yaw*DEG,shortAngle(d.yaw*DEG,Math.atan2(dx,dz)*DEG),smooth(lt/.22))
        hop=Math.sin(clamp(lt/.4)*Math.PI)*.4;dogPitch=-20*Math.cos(clamp(lt/.4)*Math.PI)*(1-smooth((lt-.4)/.15))
        dogHeadY=0;wag=t*26;dogHeadX=lt>.45?24+9*Math.sin(lt*21):-10
      }
      dog.setPosition(dogX,hop*M,dogZ)
      orient(dog,dogYaw,dogPitch*M,vis.dogRoll.x*M)
      squash(dog,(vis.dogSq.x+.012*Math.sin(t*5))*M)
      if(dash>.4){
        const a=40*Math.sin(gait)*amp,c=40*Math.sin(gait+2.3)*amp
        rot(pup.LegFL,a);rot(pup.LegFR,a*.8);rot(pup.LegBL,c);rot(pup.LegBR,c*.8)
      }else{
        rot(pup.LegFL,trot-stalk*16);rot(pup.LegBR,trot);rot(pup.LegFR,-trot-stalk*16);rot(pup.LegBL,-trot)
      }
      rot(pup.Tail,stalk*-18,(s.following||stalk||phase==='won'?46:30)*Math.sin(wag),0)
      rot(pup.Head,dogHeadX,dogHeadY,trot*.15+(d.speed<.1&&!stalk?7*Math.sin(t*.9):0))
    }

    // ----- Kichi: hincha de sillón, se tensa, salta y vuelve -----
    const rise=k.raise,ct=s.cheer,nearTv=carrying&&!s.kichiTriggered&&p.x<.4&&p.z<-1
    const goalNow=phase==='won'&&wt>.44?clamp((wt-.44)/.2):0
    if(live){
      spring(vis.fanLean,nearTv?15:s.kichiTriggered&&ct<.3?19:3,110,14,dt)
      spring(vis.fanSq,0,300,14,dt)
    }
    if(rigKichi){
      rigKichi.update({phase,kichiPhase:s.kichiPhase||'',kX:k.x,kZ:k.z,raise:rise,ct,wt,nearTv,reduced:reduced.matches,dt,t})
    }else{
      const jump=rise>.9?Math.abs(Math.sin(ct*6.2)):0
      if(live&&jump&&jump<.22)vis.fanSq.v-=26*dt
      const cheerArm=Math.max(rise,goalNow)
      kichi.setPosition(k.x,.24*(1-rise)+rise*jump*.27*M+Math.sin(rise*Math.PI)*.16*M,k.z)
      orient(kichi,145-121*rise+rise*13*Math.sin(ct*6.2),(vis.fanLean.x*(1-rise)+(1-rise)*2*Math.sin(t*(nearTv?7:2.1))-rise*5)*M,rise*6*Math.sin(ct*6.2)*M)
      squash(kichi,(vis.fanSq.x+.011*Math.sin(t*2.2))*M)
      rot(fan.LegL,-75*(1-rise)-(1-rise)*(nearTv?7*Math.sin(t*15):0)-rise*15*jump);rot(fan.LegR,-75*(1-rise)+rise*17*jump)
      rot(fan.ArmL,-67-86*cheerArm+cheerArm*13*Math.sin(t*12),0,-28*cheerArm)
      rot(fan.ArmR,-67-86*cheerArm-cheerArm*13*Math.sin(t*12),0,28*cheerArm)
      rot(fan.Head,-6-cheerArm*12+(nearTv?-5:0),Math.sin(t*2)*6*(nearTv?.3:1),rise*8*Math.sin(ct*6.2))
    }
    if(live&&s.kichiTriggered&&ct>.3&&ct<1.5&&every('paper',30,dt)){
      spawn(CELLS.paper,false,k.x+rnd(-.5,.5),1.9,k.z+rnd(-.4,.4),rnd(-1.5,1.5),rnd(2,3.6),rnd(-1,1.3),rnd(1,1.6),rnd(.16,.24),1,CELESTE[next%2],1,4.6,1.6,9)
    }

    // ----- Tele -----
    const goalTelegraph=s.kichiTriggered&&ct<.85
    match.setPosition(-6.35+.83*Math.sin(t*(goalTelegraph?4.2:nearTv?2.4:1.28)),1.62+.26*Math.cos(3*t),-4.115)
    const ms=.108+.06*flash;match.setLocalScale(ms,ms,ms)
    kichiRing.enabled=carrying&&s.kichiTriggered&&ct<2.95
    if(kichiRing.enabled){
      const pulse=1.95+.16*Math.abs(Math.sin(ct*9))
      kichiRing.setPosition(k.x,.026,k.z);kichiRing.setLocalScale(pulse,1,pulse)
    }
    dogRing.enabled=carrying&&s.following
    if(dogRing.enabled){
      const pulse=(1.82+.16*Math.abs(Math.sin(t*9)))*smooth(dogAlert/.16)
      dogRing.setPosition(d.x,.027,d.z);dogRing.setLocalScale(pulse,1,pulse)
    }

    // ----- Pelota -----
    ball.setPosition(b.x,b.y,b.z);rot(ball,0,0,(4.76-b.x)*175)
    let bsq=0
    if(kt>=KICK_HIT&&kt<KICK_HIT+.2)bsq=-.24*(1-(kt-KICK_HIT)/.2)
    else if(kt>.3&&kt<1.42&&b.y<.4)bsq=-.16*(.4-b.y)/.11
    squash(ball,bsq*M)

    // ----- Tabla -----
    if(phase==='walk'){
      boardPos.copy(support);board.setPosition(support);board.setLocalScale(1,1,1);rot(board)
    }else if(phase==='won'){
      const settleAt=rig?.38:.44
      if(wt<.14){
        boardPos.copy(piv.Grip.getPosition());board.setPosition(boardPos)
        from.x=boardPos.x;from.y=boardPos.y;from.z=boardPos.z
        board.setLocalScale(1,1,1);orient(board,from.yaw)
      }else if(wt<settleAt){
        const u=(wt-.14)/(settleAt-.14),e=rig?smooth(u):1-(1-u)*(1-u),arc=Math.sin(u*Math.PI)
        boardPos.set(lerp(from.x,-2,e),lerp(from.y,1.034,rig?e:u*u)+arc*(rig?.10:.46),lerp(from.z,.78,e))
        board.setPosition(boardPos);squash(board,arc*(rig?.03:.07)*M)
        orient(board,lerp(from.yaw,shortAngle(from.yaw,0),e),(rig?-4:-11)*arc*M)
      }else{
        const it=wt-settleAt
        if(!landed){
          landed=true;shake(.5);vfx.onEvent('serve',boardPos)
          burst(CELLS.star,true,-2,1.25,.78,12,2.6,2.2,.6,.4,[SPARK,[1,.97,.85]],3,1.5,6)
          burst(CELLS.paper,false,-2,1.3,.78,46,2.7,4.8,1.8,.24,FIESTA,5.4,1.1,10)
          for(let i=0;i<5;i++)spawn(CELLS.puff,false,-2+rnd(-.4,.4),1.15,.78+rnd(-.2,.2),rnd(-.5,.5),rnd(.5,1),rnd(-.3,.3),1.1,.4,2,[1,.96,.9],.45,0,1)
        }
        boardPos.set(-2,1.034,.78);board.setPosition(boardPos)
        squash(board,-Math.exp(-it*11)*Math.cos(it*32)*(rig?.08:.19)*M);rot(board)
      }
    }else if(phase==='lost'){
      const u=clamp(lt/.5),arc=Math.sin(u*Math.PI)
      boardPos.set(lerp(from.x,drop.x,u),lerp(from.y,.07,u*u)+arc*.75,lerp(from.z,drop.z,u))
      board.setPosition(boardPos);board.setLocalScale(1,1,1)
      orient(board,from.yaw+u*200,u*360+(u<1?0:4),u<1?0:3)
      if(u>=1&&!dropped){
        dropped=true;shake(.36);dust(drop.x,drop.z,7,1.4,.45)
        burst(CELLS.paper,false,drop.x,.2,drop.z,12,1.9,2.6,.8,.15,MEAT,8,1,8)
      }
    }else{
      const g=piv.Grip.getPosition(),u=smooth((pickT-.1)/(rig?.18:.24))
      boardPos.set(lerp(support.x,g.x,u),lerp(support.y,g.y,u)+Math.sin(u*Math.PI)*(rig?.10:.3),lerp(support.z,g.z,u))
      board.setPosition(boardPos)
      const tiltScale=rig?.4:1
      orient(board,lerp(0,shortAngle(0,p.yaw*DEG),u),clamp(vis.trayP.x*tiltScale,-15,15)*M,clamp(vis.trayR.x*tiltScale,-13,13)*M)
      if(pickT-dt<.34&&pickT>=.34){
        vis.sq.v-=1.9;vis.trayP.v+=90;shake(.16)
        burst(CELLS.star,true,g.x,g.y+.2,g.z,6,1.5,1.4,.36,.26,[SPARK],3,2,6)
      }
      squash(board,pickT<.7&&pickT>.34?-.16*Math.exp(-(pickT-.34)*13)*Math.cos((pickT-.34)*36)*M:0)
    }
    // Cuando la lleva en las manos, la tabla ya viene en el dibujo
    if(dibujos)board.enabled=!dibujos.facu.tablaDibujada
    goal.enabled=carrying
    if(carrying){
      const g=1+.05*Math.sin(t*5.4)*M
      goal.setLocalScale(1.38*g,1,.91*g)
    }

    // ----- Fuego, humo y brillos -----
    const flick=.82+.11*Math.sin(t*11.3)+.08*Math.sin(t*17.9+1)+.05*Math.sin(t*29)
    if(live){
      if(every('ember',7,dt))spawn(CELLS.glow,true,5.02+rnd(-.5,.5),rnd(.95,1.2),-3.5,rnd(-.2,.25),rnd(.7,1.5),rnd(0,.35),rnd(.8,1.5),rnd(.1,.17),.4,EMBER,1,-.3,.4)
      if(every('smoke',3.4,dt))spawn(CELLS.puff,false,4.98+rnd(-.12,.12),2.85,-4.2,rnd(.15,.4),rnd(.5,.8),rnd(-.1,.05),rnd(2.2,3),rnd(.42,.56),2.9,SMOKE,.62,0,.15,.5)
      if((phase==='walk'||carrying||phase==='won')&&every('steam',4.5,dt))
        spawn(CELLS.puff,false,boardPos.x+rnd(-.3,.3),boardPos.y+.2,boardPos.z+rnd(-.12,.12),rnd(-.06,.12),rnd(.35,.6),0,rnd(.8,1.2),rnd(.14,.2),2.4,[1,.95,.88],.5,0,.3,.6)
      if(fest&&wt<2.4&&every('paper',16,dt))
        spawn(CELLS.paper,false,-2+rnd(-2.6,2.6),4.2,.8+rnd(-1.4,1.4),rnd(-.4,.4),-.6,rnd(-.2,.2),rnd(1.6,2.3),rnd(.18,.26),1,FIESTA[next%4],1,1.2,1.3,8)
    }
    light.quad(CELLS.glow,4.96,1.05,-3.6,2.3+.25*flick,1,.34,.07,.3*flick)
    light.quad(CELLS.glow,4.96,.7,-2.9,4.2,1,.36,.08,.13*flick)
    light.quad(CELLS.glow,-6.3,1.62,-4,3.4+flash,lerp(.4,1,flash),.85,lerp(.95,.45,flash),.13+(nearTv?.07*(1+Math.sin(t*9)):0)+.5*flash)
    if(flash>0)light.quad(CELLS.glow,-6.2,.9,-2.4,6,1,.85,.4,.42*flash)
    for(let i=1;i<32;i+=2){
      const x=-8.54+i*.53375,y=2.54-.56*Math.abs(Math.sin((x+8.54)*Math.PI/8.54))
      const tw=.9+.1*Math.sin(t*1.7+i)*M+fest*.25
      light.quad(CELLS.glow,x+.029,y+.075,-4.6,1.25*tw,1,.66,.24,.5)
      light.quad(CELLS.glow,x+.029,y+.075,-4.58,.34,1,.95,.75,1)
    }
    if(carrying)light.quad(CELLS.glow,-2,1.25,.85,2.1+.2*Math.sin(t*5.4)*M,1,.85,.3,.34)
    if(!reduced.matches)for(const [mx,my,mz,ph,sp] of motes)
      light.quad(CELLS.glow,mx+Math.sin(t*.23*sp+ph)*1.4,my+Math.sin(t*.5*sp+ph*2)*.45,mz+Math.cos(t*.19*sp+ph)*1.1,.15,1,.82,.42,.28+.3*Math.sin(t*1.5*sp+ph))
    for(const q of pool){
      if(q.age>=q.life)continue
      q.age+=dt
      if(q.age>=q.life){q.life=0;continue}
      const f=Math.exp(-q.drag*dt)
      q.vx*=f;q.vz*=f;q.vy=q.vy*f-q.grav*dt
      q.x+=q.vx*dt;q.z+=q.vz*dt;q.y+=q.vy*dt;q.rot+=q.spin*dt
      if(q.y<.05){q.y=.05;q.vy*=-.25;q.vx*=.6;q.vz*=.6;q.spin*=.5}
      const u=q.age/q.life,paper=q.cell===CELLS.paper
      const fade=paper?clamp((1-u)*4):q.grow>1?Math.min(1,u*7)*(1-u):1-u*u
      ;(q.add?light:soft).quad(q.cell,q.x,q.y,q.z,q.size*lerp(1,q.grow,paper?0:u),q.color[0],q.color[1],q.color[2],q.alpha*fade,q.rot,paper?.25+.75*Math.abs(Math.cos(q.age*9+q.rot)):1)
    }
    // Avisos «!» sobre quien está por complicarte.
    const pop=(a,x,y,z)=>{
      if(a>1.15||!carrying)return
      const u=clamp(a/.2),size=.62*(u<1?1+2.7*(u-1)**3+1.7*(u-1)**2:1-smooth((a-.95)/.2))
      soft.quad(CELLS.alert,x,y+.05*Math.sin(a*14)*M,z,size,1,1,1,1)
    }
    pop(dogAlert,d.x,1.55,d.z);pop(fanAlert,k.x,2.45,k.z)
    soft.flush();light.flush()

    // ----- Cámara y VFX: encuadre legible, anticipo, remate, temblor y partículas -----
    camara.update(s,dt,rdt,{drop})
    vfx.update(s,dt,{board:boardPos,reduced:reduced.matches})

    ps.setPosition(p.x,.015,p.z);ring.setPosition(p.x,.024,p.z)
    const air=1-clamp(lift*1.1,0,.4);ps.setLocalScale(1.3*air,1,air)
    ds.setPosition(dogX,.016,dogZ);ks.setPosition(k.x,.017,k.z);bs.setPosition(b.x,.014,b.z)
    if(warm>0){warm--;warmUp()}
  }
  // Compila los materiales de avisos durante la carga, no en medio de la corrida.
  let warm=3
  function warmUp(){
    for(const e of [kichiRing,dogRing,goal]){e.enabled=true;e.setLocalScale(.001,1,.001)}
  }

  // ---------- Calidad adaptativa: primero resolución, después sombra ----------
  let slow=0,frames=0,level=0
  function watch(dt){
    if(document.hidden||dt>.25||level>1)return
    frames++
    if(dt>.037)slow++ // un navegador limitado a 30 Hz (ahorro de energía) no cuenta como lento
    if(frames<150)return
    if(slow>frames*.5){
      level++
      if(level===1){app.graphicsDevice.maxPixelRatio=Math.min(window.devicePixelRatio,1);resize()}
      else sun.light.shadowResolution=512
    }
    frames=slow=0
  }

  let destroyed=false
  function destroy(){
    if(destroyed)return
    destroyed=true
    app.off('update',update);app.off('update',watch)
    vfx.destroy()
    try{app.destroy()}catch{}
  }
  app.on('update',update);app.on('update',watch);app.start()
  return {paint,resize,project,cos,sin,destroy}
}
