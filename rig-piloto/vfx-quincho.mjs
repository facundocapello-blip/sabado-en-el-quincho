// Rim de atardecer y VFX del quincho. Un solo draw call, pool fijo, ninguna luz nueva.
//
//   const vfx=attachQuinchoVfx(pc,app,{camera,camRight,camUp,reduced})   reduced: matchMedia o booleano
//   vfx.applyStylizedRim(model,'#ffb45c',.95)   después de tint()/bake(); repetir = solo cambia color y fuerza
//   paint():   vfx.update(s,dt,{board:boardPos,reduced:reduced.matches})
//   eventos:   vfx.onEvent('pick'|'kick'|'serve'|'dodge'|'goal',{x,y,z})   posición opcional
//   destroy(): vfx.destroy() antes de app.destroy()
// Polvo, estela, acecho (s.dogStalk), envión (s.p.dashBoost) y gol salen solos de update().

const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
const rnd=(a,b)=>a+Math.random()*(b-a)

const GLOW=0,PUFF=1,RING=2,STAR=3,CELLS=4,CELL_PX=128
const MAX_P=88,MAX_Q=112,FLOATS=7 // pos3 + uv2 + aditivo + color empaquetado
const DUST=[1,.92,.8],STEAM=[1,.97,.92],EMBER=[1,.52,.16],SPARK=[1,.87,.45],
  AMBER=[1,.58,.12],GOLD=[1,.83,.3],MINT=[.6,1,.78],CELESTE=[.5,.82,1],WHITE=[1,1,1]
// Brasas de la parrilla: x, y, z, fase, tamaño.
const COALS=[4.52,.98,-3.56,0,.5, 4.8,.98,-3.5,1.7,.62, 5.08,.98,-3.55,3.1,.56, 5.36,.98,-3.5,4.4,.5, 4.94,1,-3.72,5.6,.7]
const TV=[-6.3,1.62,-4]

// ---------- Rim: se agrega al chunk emisivo que trae el motor instalado ----------
// La cámara es ortográfica y no gira: la dirección de vista es una constante. El resto del
// material (skinning, sombras, colores de vértice, tonemap) queda tal cual.
const RIM_HEAD='void getEmission()'
const RIM_GLSL=`
uniform vec3 rimColor;
uniform vec3 rimView;
uniform vec3 rimSun;
uniform float rimStrength;
void getEmission() {
	getBaseEmission();
	#ifdef LIT_NEEDS_NORMAL
		float rimEdge = smoothstep(0.34, 0.86, 1.0 - abs(dot(dVertexNormalW, rimView)));
		float rimSide = 0.3 + 1.1 * smoothstep(-0.2, 0.8, dot(dVertexNormalW, rimSun));
		dEmission += rimColor * (rimEdge * rimSide * rimStrength);
	#endif
}
`
// Entra desde donde viene el sol bajo de la escena, apenas más rasante.
const SUN=[-.72,.45,.53]

const VERT=`
attribute vec3 aPosition;
attribute vec3 aUv;
attribute vec4 aColor;
uniform mat4 matrix_viewProjection;
varying vec3 vUv;
varying vec4 vColor;
void main(void) {
	vUv = aUv;
	vColor = aColor;
	gl_Position = matrix_viewProjection * vec4(aPosition, 1.0);
}`
// Alfa premultiplicado: con z=1 suma luz, con z=0 tapa. Todo en la misma pasada.
const FRAG=`
#include "gammaPS"
uniform sampler2D uMap;
varying vec3 vUv;
varying vec4 vColor;
void main(void) {
	float a = texture2D(uMap, vUv.xy).r * vColor.a;
	gl_FragColor = vec4(gammaCorrectOutput(decodeGamma(vColor.rgb)) * a, a * (1.0 - vUv.z));
}`

function atlas(pc,device){
  const n=CELL_PX,w=n*CELLS,px=new Uint8Array(w*n)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=(x+.5)/n*2-1,v=(y+.5)/n*2-1,r=Math.hypot(u,v),fall=clamp((1-r)/.12)
    const a=Math.atan2(v,u),lump=r*(1+.1*Math.sin(a*3+.6)+.06*Math.sin(a*5))
    const band=Math.exp(-(((r-.84)/.06)**2)),ray=Math.max(0,1-Math.abs(u*v)*55)*clamp(1-r)**1.4
    const out=[clamp(1-r)**2.2,clamp((1-lump)*1.5)**1.25,(band+.2*clamp(r/.84)**3*(r<.84?1:0))*fall,ray+clamp(1-r*3.2)]
    for(let c=0;c<CELLS;c++)px[y*w+c*n+x]=clamp(out[c])*255
  }
  return new pc.Texture(device,{name:'vfx-quincho',width:w,height:n,format:pc.PIXELFORMAT_R8,mipmaps:true,
    addressU:pc.ADDRESS_CLAMP_TO_EDGE,addressV:pc.ADDRESS_CLAMP_TO_EDGE,levels:[px]})
}

export function attachQuinchoVfx(pc,app,ctx){
  const {camera,camRight,camUp,reduced}=ctx,device=app.graphicsDevice
  const right=[camRight.x,camRight.y,camRight.z],up=[camUp.x,camUp.y,camUp.z]
  const view=[right[1]*up[2]-right[2]*up[1],right[2]*up[0]-right[0]*up[2],right[0]*up[1]-right[1]*up[0]]
  const calm=hooks=>hooks&&hooks.reduced!==undefined?!!hooks.reduced:!!(reduced&&(reduced===true||reduced.matches))

  // ---------- Malla única escrita en el lugar ----------
  const format=new pc.VertexFormat(device,[
    {semantic:pc.SEMANTIC_POSITION,components:3,type:pc.TYPE_FLOAT32},
    {semantic:pc.SEMANTIC_TEXCOORD0,components:3,type:pc.TYPE_FLOAT32},
    {semantic:pc.SEMANTIC_COLOR,components:4,type:pc.TYPE_UINT8,normalize:true}])
  const vb=new pc.VertexBuffer(device,format,MAX_Q*4,{usage:pc.BUFFER_DYNAMIC})
  const idx=new Uint16Array(MAX_Q*6)
  for(let i=0;i<MAX_Q;i++){
    const o=i*6,k=i*4
    idx[o]=k;idx[o+1]=k+1;idx[o+2]=k+2;idx[o+3]=k;idx[o+4]=k+2;idx[o+5]=k+3
  }
  const mesh=new pc.Mesh(device)
  mesh.vertexBuffer=vb
  mesh.indexBuffer[0]=new pc.IndexBuffer(device,pc.INDEXFORMAT_UINT16,idx.length,pc.BUFFER_STATIC,idx.buffer)
  const draw=mesh.primitive[0]={type:pc.PRIMITIVE_TRIANGLES,base:0,baseVertex:0,count:0,indexed:true}
  mesh.aabb=new pc.BoundingBox(new pc.Vec3(0,2,0),new pc.Vec3(40,20,40))
  const map=atlas(pc,device)
  const material=new pc.ShaderMaterial({uniqueName:'vfx-quincho',vertexGLSL:VERT,fragmentGLSL:FRAG,
    attributes:{aPosition:pc.SEMANTIC_POSITION,aUv:pc.SEMANTIC_TEXCOORD0,aColor:pc.SEMANTIC_COLOR}})
  material.setParameter('uMap',map)
  material.blendType=pc.BLEND_PREMULTIPLIED;material.depthWrite=false;material.cull=pc.CULLFACE_NONE
  material.update()
  const entity=new pc.Entity('VfxQuincho')
  app.root.addChild(entity)
  entity.addComponent('render',{meshInstances:[new pc.MeshInstance(mesh,material)],castShadows:false,receiveShadows:false})
  const pos=new Float32Array(vb.lock()),bytes=new Uint8Array(vb.lock())
  let quads=0

  // Los decimales viajan por Q: pasarlos como argumentos crea números en caja en cada cuadro.
  // flat: apoyado en el piso; si no, mira a cámara.
  const Q=new Float64Array(6)
  function quad(cell,add,color,flat){
    const x=Q[0],y=Q[1],z=Q[2],size=Q[3],alpha=Q[4],rot=Q[5]
    if(quads>=MAX_Q||!(alpha>.004)||!(size>0))return
    const c=Math.cos(rot)*size*.5,s=Math.sin(rot)*size*.5,u=cell/CELLS
    const r=color[0]*255,g=color[1]*255,b=color[2]*255,a=Math.min(255,alpha*255)
    for(let i=0;i<4;i++){
      const ex=i===0||i===3?-1:1,ey=i<2?-1:1,h=ex*c-ey*s,v=ex*s+ey*c
      const o=(quads*4+i)*FLOATS,k=o*4+24
      if(flat){pos[o]=x+h;pos[o+1]=y;pos[o+2]=z-v}
      else{
        pos[o]=x+right[0]*h+up[0]*v;pos[o+1]=y+right[1]*h+up[1]*v;pos[o+2]=z+right[2]*h+up[2]*v
      }
      pos[o+3]=u+(ex>0?.248:.002);pos[o+4]=ey<0?.99:.01;pos[o+5]=add
      bytes[k]=r;bytes[k+1]=g;bytes[k+2]=b;bytes[k+3]=a
    }
    quads++
  }

  // ---------- Partículas: campos planos, sin objetos por disparo ----------
  const N=15,P=new Float64Array(MAX_P*N),tone=new Array(MAX_P).fill(WHITE)
  const AGE=0,LIFE=1,X=2,Y=3,Z=4,VX=5,VY=6,VZ=7,SIZE=8,GROW=9,ALPHA=10,DRAG=11,CELL=12,ADD=13,ROT=14
  let next=0
  function spawn(cell,add,color,x,y,z,vx,vy,vz,life,size,grow,alpha,drag){
    const o=next*N
    tone[next]=color;next=(next+1)%MAX_P
    P[o+AGE]=0;P[o+LIFE]=life;P[o+X]=x;P[o+Y]=y;P[o+Z]=z;P[o+VX]=vx;P[o+VY]=vy;P[o+VZ]=vz
    P[o+SIZE]=size;P[o+GROW]=grow;P[o+ALPHA]=alpha;P[o+DRAG]=drag;P[o+CELL]=cell;P[o+ADD]=add
    P[o+ROT]=cell===PUFF?rnd(0,6.28):0
  }
  // Onda apoyada en el piso o en la mesa.
  const wave=(color,x,y,z,life,size,grow,alpha)=>spawn(RING,1,color,x,y,z,0,0,0,life,size,grow,alpha,0)
  function burst(color,x,y,z,n,speed,rise,life,size){
    for(let i=0;i<n;i++){
      const a=(i+Math.random()*.6)/n*6.283,v=speed*rnd(.65,1.15)
      spawn(STAR,1,color,x,y,z,Math.cos(a)*v,rise*rnd(.7,1.2),Math.sin(a)*v,life*rnd(.8,1.2),size*rnd(.75,1.2),.3,1,2.2)
    }
  }
  // Polvo con dirección: (dx,dz) es hacia dónde sale.
  function kickDust(x,z,dx,dz,n,force){
    for(let i=0;i<n;i++){
      const off=rnd(.18,.36),side=rnd(-.35,.35),v=force*rnd(.6,1.1)
      spawn(PUFF,0,DUST,x+dx*off-dz*side*.4,.12,z+dz*off+dx*side*.4,
        dx*v-dz*side,rnd(.2,.55),dz*v+dx*side,rnd(.4,.6),rnd(.34,.48),2.1,.85,3.2)
    }
  }

  // ---------- Estado visual ----------
  const S={time:-1,speed:0,hx:0,hz:1,coolRun:0,coolTurn:0,trail:0,dash:0,ember:0,flare:0,
    flash:0,sinceGoal:99,stalk:0,stalkA:0,bx:0,by:0,bz:0,px:0,pz:0,kx:-6.7,kz:-1.38,ballX:4.76,ballZ:-2.55}
  let alive=true,quiet=calm(null),goal=false,held=false

  function clear(){
    for(let i=0;i<MAX_P;i++)P[i*N+LIFE]=0
    S.speed=S.coolRun=S.coolTurn=S.trail=S.dash=S.flare=S.flash=S.stalk=S.stalkA=0
    S.sinceGoal=99;goal=held=false
  }
  function celebrate(x,z){
    if(S.sinceGoal<1)return
    S.sinceGoal=0;S.flash=1
    if(quiet)return
    wave(CELESTE,x,.036,z,.62,1.1,4.2,.95)
    wave(WHITE,x,.037,z,.48,.7,4.2,.8)
    burst(CELESTE,x,1.7,z,5,2.1,2.2,.7,.34)
    burst(WHITE,x,1.7,z,4,1.5,2.8,.6,.28)
  }

  function onEvent(type,at){
    if(!alive)return false
    const has=!!at&&Number.isFinite(at.x)&&Number.isFinite(at.z)
    switch(type){
      case 'pick':{
        S.flare=1
        if(quiet)return true
        burst(EMBER,4.95,1.1,-3.55,6,.7,2.4,.7,.2)
        return true
      }
      case 'kick':{
        if(quiet)return true
        const x=has?at.x:S.ballX,z=has?at.z:S.ballZ,n=Math.hypot(x-S.px,z-S.pz)||1
        wave(SPARK,x,.036,z,.32,.5,3.6,.9)
        kickDust(x,z,(S.px-x)/n,(S.pz-z)/n,3,1.4)
        return true
      }
      case 'serve':{
        if(quiet)return true
        const x=has?at.x:-2,z=has?at.z:.78
        wave(GOLD,x,1.06,z,.6,1,3.1,1)
        burst(GOLD,x,1.2,z,6,1.9,1.6,.6,.34)
        return true
      }
      case 'dodge':{
        if(quiet)return true
        const x=has?at.x:S.px,z=has?at.z:S.pz
        wave(MINT,x,.036,z,.45,.7,3.2,.95)
        burst(MINT,x,.8,z,5,2.2,1.4,.45,.28)
        return true
      }
      case 'goal':celebrate(has?at.x:S.kx,has?at.z:S.kz);return true
    }
    return false
  }

  function update(s,gameDt,hooks){
    if(!alive)return
    if(s.time<S.time)clear()
    S.time=s.time
    quiet=calm(hooks)
    const dt=gameDt>0?Math.min(gameDt,.05):0,p=s.p,d=s.dog,k=s.kichi,t=s.time
    const playing=s.phase==='walk'||s.phase==='carry',carrying=s.phase==='carry'
    const dx=Math.sin(p.yaw),dz=Math.cos(p.yaw),live=dt>0&&!quiet
    S.px=p.x;S.pz=p.z;S.kx=k.x;S.kz=k.z;S.ballX=s.ball.x;S.ballZ=s.ball.z
    S.coolRun-=dt;S.coolTurn-=dt;S.sinceGoal+=dt

    // ----- Arrancar, frenar y girar -----
    const gap=p.speed-S.speed
    if(live&&playing&&S.coolRun<=0&&Math.abs(gap)>.8){
      S.coolRun=.3
      const way=gap>0?-1:1
      kickDust(p.x,p.z,dx*way,dz*way,carrying?2:4,gap>0?1.1:.8)
    }
    S.speed+=(p.speed-S.speed)*(1-Math.exp(-dt/.2))
    if(p.speed>1.2&&S.hx*dx+S.hz*dz<.62&&S.coolTurn<=0){
      if(live&&playing)kickDust(p.x,p.z,S.hx,S.hz,carrying?1:3,.9)
      S.hx=dx;S.hz=dz;S.coolTurn=.28
    }
    const turn=1-Math.exp(-dt/.22)
    S.hx+=(dx-S.hx)*turn;S.hz+=(dz-S.hz)*turn

    // ----- Estela de la tabla: por distancia recorrida, igual a cualquier fps -----
    const board=hooks&&hooks.board
    const bx=board?board.x:p.x+dx*.45,by=board?board.y:1,bz=board?board.z:p.z+dz*.45
    if(carrying&&held&&live){
      const mx=bx-S.bx,mz=bz-S.bz
      S.trail+=Math.min(.4,Math.sqrt(mx*mx+mz*mz))
      if(S.trail>.26){
        S.trail=0
        spawn(PUFF,0,STEAM,bx-dx*.2+rnd(-.12,.12),by+.16,bz-dz*.2+rnd(-.12,.12),
          -dx*.25,rnd(.3,.5),-dz*.25,rnd(.75,1.05),rnd(.26,.36),2.4,.75,.8)
        if(Math.random()<.45)spawn(GLOW,1,EMBER,bx-dx*.25,by+.1,bz-dz*.25,-dx*.2,rnd(.5,.8),-dz*.2,.6,.16,.4,.9,.6)
      }
    }
    held=carrying;S.bx=bx;S.by=by;S.bz=bz
    if(live&&playing&&p.dashBoost>0){
      S.dash+=p.speed*dt
      if(S.dash>.28){S.dash=0;spawn(STAR,1,MINT,p.x-dx*.3,rnd(.2,.9),p.z-dz*.3,-dx*.8,.3,-dz*.8,.34,.26,.3,.9,2)}
    }

    // ----- Gol -----
    const scored=carrying&&(s.kichiTriggered||s.kichiPhase==='goal')
    if(scored&&!goal)celebrate(k.x,k.z)
    goal=scored
    S.flash=Math.max(0,S.flash-dt*1.9)

    // ----- Brasas -----
    S.flare=Math.max(0,S.flare-dt*1.1)
    S.ember+=live?dt*(3.5+S.flare*14):0
    if(S.ember>1){
      S.ember%=1
      spawn(GLOW,1,EMBER,4.94+rnd(-.45,.45),1.05,-3.55+rnd(-.12,.12),rnd(-.15,.2),rnd(.8,1.5),rnd(0,.3),rnd(.7,1.2),rnd(.1,.16),.4,1,.4)
    }

    // ----- Dibujo -----
    quads=0
    // Lois por salir: el anillo se le cierra encima. Se apaga rápido si te alejaste.
    const stalking=carrying&&!s.following&&s.dogStalk>0
    if(stalking){S.stalk=clamp(s.dogStalk);S.stalkA=Math.min(1,S.stalkA+dt*12)}
    else{
      if(S.stalk>.8&&s.following&&carrying&&!quiet)wave(AMBER,d.x,.036,d.z,.3,1.5,2.2,1)
      S.stalk=0;S.stalkA=carrying?Math.max(0,S.stalkA-dt*9):0
    }
    if(S.stalkA>0){
      const f=quiet?.5:S.stalk,a=S.stalkA
      Q[0]=d.x;Q[2]=d.z;Q[5]=0
      Q[1]=.033;Q[3]=1.75;Q[4]=a*.85;quad(RING,0,AMBER,1)
      Q[1]=.034;Q[3]=2.5;Q[4]=a*(.3+.45*f);quad(GLOW,1,AMBER,1)
      Q[1]=.035;Q[3]=3.3-1.6*f;Q[4]=a*(.65+.35*f);quad(RING,1,GOLD,1)
    }
    for(let i=0;i<COALS.length;i+=5){
      const ph=COALS[i+3],beat=quiet?.75:.72+.2*Math.sin(t*3.1+ph)+.1*Math.sin(t*9.7+ph*2.3)
      Q[0]=COALS[i];Q[1]=COALS[i+1];Q[2]=COALS[i+2];Q[5]=0
      Q[3]=COALS[i+4]*(1+.35*S.flare);Q[4]=(.5+.4*S.flare)*beat;quad(GLOW,1,EMBER,0)
    }
    if(S.flash>0){
      const a=S.flash*S.flash*(quiet?.35:.6)
      Q[0]=TV[0];Q[1]=TV[1];Q[2]=TV[2];Q[3]=5;Q[4]=a;Q[5]=0;quad(GLOW,1,CELESTE,0)
      Q[0]=k.x;Q[1]=.04;Q[2]=k.z;Q[3]=4.4;Q[4]=a*.9;quad(GLOW,1,CELESTE,1)
    }
    for(let i=0;i<MAX_P;i++){
      const o=i*N,life=P[o+LIFE]
      if(!(life>0))continue
      const age=P[o+AGE]+=dt
      if(age>=life||quiet){P[o+LIFE]=0;continue}
      const f=Math.exp(-P[o+DRAG]*dt),u=age/life,cell=P[o+CELL]
      P[o+VX]*=f;P[o+VY]*=f;P[o+VZ]*=f
      P[o+X]+=P[o+VX]*dt;P[o+Y]+=P[o+VY]*dt;P[o+Z]+=P[o+VZ]*dt
      const open=cell===RING?1-(1-u)*(1-u):u
      const fade=cell===PUFF?Math.min(1,u*8)*(1-u):1-u*u
      Q[0]=P[o+X];Q[1]=P[o+Y];Q[2]=P[o+Z];Q[5]=P[o+ROT]
      Q[3]=P[o+SIZE]*(1+(P[o+GROW]-1)*open);Q[4]=P[o+ALPHA]*fade
      quad(cell,P[o+ADD],tone[i],cell===RING?1:0)
    }
    draw.count=quads*6
    vb.unlock()
  }

  // ---------- Rim ----------
  const rims=new Map() // material original → copia con rim
  const owners=[]      // [meshInstance, original, copia]
  const stock=device.isWebGL2&&String(pc.version).startsWith('2.24.')
    ?pc.ShaderChunks.get(device,pc.SHADERLANGUAGE_GLSL).get('emissivePS')||'':''
  const chunk=stock.split(RIM_HEAD).length===2?stock.replace(RIM_HEAD,'void getBaseEmission()')+RIM_GLSL:''
  function withRim(original){
    let copy=rims.get(original)
    if(!copy){
      copy=original.clone()
      copy.shaderChunksVersion='2.24'
      copy.getShaderChunks(pc.SHADERLANGUAGE_GLSL).set('emissivePS',chunk)
      copy.setParameter('rimView',view);copy.setParameter('rimSun',SUN)
      rims.set(original,copy)
    }
    return copy
  }
  // Devuelve cuántas mallas quedaron con rim (0 = nada compatible; el modelo se ve como siempre).
  function applyStylizedRim(model,colorHex,strength=1){
    if(!alive||!chunk||!model||!model.findComponents)return 0
    const hex=typeof colorHex==='number'?colorHex:parseInt(String(colorHex).replace('#',''),16)
    const rgb=Number.isFinite(hex)?hex:0xffb45c
    const color=new pc.Color((rgb>>16&255)/255,(rgb>>8&255)/255,(rgb&255)/255).linear()
    const power=Number.isFinite(strength)?clamp(strength,0,2):1
    let done=0
    for(const render of model.findComponents('render'))for(const mi of render.meshInstances){
      const m=mi.material,mine=owners.some(o=>o[2]===m)
      if(!mine&&!(m instanceof pc.StandardMaterial&&m.useLighting&&!m.emissiveMap))continue
      try{
        const copy=mine?m:withRim(m)
        copy.setParameter('rimColor',[color.r,color.g,color.b]);copy.setParameter('rimStrength',power)
        if(!mine){copy.update();mi.material=copy;owners.push([mi,m,copy])}
        done++
      }catch(e){/* material raro: se queda con el original */}
    }
    return done
  }

  function destroy(){
    if(!alive)return
    alive=false
    for(const [mi,original,copy] of owners)if(mi.material===copy)try{mi.material=original}catch{}
    for(const copy of rims.values())copy.destroy()
    owners.length=0;rims.clear()
    entity.destroy()
    material.destroy();map.destroy()
  }
  return {applyStylizedRim,update,onEvent,destroy}
}
