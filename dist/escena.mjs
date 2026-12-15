import * as pc from './vendor/playcanvas.min.mjs'
import {furniture,spots} from './reglas.mjs'
export async function stage(canvas,update){
  const app=new pc.Application(canvas,{graphicsDeviceOptions:{alpha:false,antialias:true}})
  app.graphicsDevice.maxPixelRatio=Math.min(window.devicePixelRatio,1.7)
  const root=app.root
  function group(x,y,z,parent=root){
    const a=new pc.Entity();parent.addChild(a);a.setLocalPosition(x,y,z);return a
  }
  const yaw=18*Math.PI/180,cos=Math.cos(yaw),sin=Math.sin(yaw)
  const camera=group(sin*20,19.3,cos*20)
  camera.addComponent('camera',{projection:pc.PROJECTION_ORTHOGRAPHIC,clearColor:new pc.Color(.09,.22,.2),nearClip:.1,farClip:75})
  camera.lookAt(0,.62,0)
  function resize(){
    app.resizeCanvas(innerWidth,innerHeight)
    camera.camera.orthoHeight=Math.max(6.95,10.7*innerHeight/innerWidth)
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
  function patch(x,z,w,d,m=shadow,y=.012){
    const e=group(x,y,z);e.setLocalScale(w,1,d)
    e.addComponent('render',{type:'plane',material:m,castShadows:false,receiveShadows:false})
    return e
  }
  const ps=patch(0,0,1.49,1.1),ds=patch(0,0,1.49,1.45),ks=patch(0,0,1.92,1.55),bs=patch(0,0,.83,.72)
  const ring=patch(0,0,1.47,1.47,halo,.021)
  for(const [x,z,w,d] of furniture)patch(x,z,w*3.2,d*3.65)
  const gold=texture(c=>{
    c.strokeStyle='#fff269';c.setLineDash([10,5]);c.lineWidth=8;c.strokeRect(6,6,116,116)
  })
  const goal=patch(-2,.78,1.38,.91,gold,1.007)
  const match=group(-6.25,1.61,-4.115)
  const white=new pc.StandardMaterial()
  white.emissive.set(.9,.9,.9);white.update()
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
  function paint(s){
    const {p,dog:d,kichi:k,ball:b,phase,time:t}=s
    const a=Math.sin(p.walk*6.9)*Math.min(1,p.speed*2)*26
    const lift=.039*Math.sin(Math.abs(a)*Math.PI/54)
    const carry=phase==='carry'||phase==='lost'
    player.setPosition(p.x,lift,p.z)
    rot(player,0,p.yaw*deg,0)
    rot(piv.LegL,a);rot(piv.LegR,-a)
    rot(piv.ArmL,carry?-75:-a*.83);rot(piv.ArmR,carry?-75:a*.83)
    rot(piv.Head,-6+Math.sin(2.7*t)*1.9,Math.sin(t*1.55)*3,a*.073)
    dog.setPosition(d.x,0,d.z)
    rot(dog,0,d.yaw*deg,0)
    const paw=21*Math.sin(d.walk*9)*Math.min(1,d.speed)
    rot(pup.LegFL,paw);rot(pup.LegBR,paw);rot(pup.LegFR,-paw);rot(pup.LegBL,-paw)
    rot(pup.Tail,0,38*Math.sin(t*(d.speed>.1?16:8)),0)
    rot(pup.Head,-7+4*Math.sin(t*4),7*Math.sin(t*2),paw*.21)
    const rise=k.raise
    kichi.setPosition(k.x,.24*(1-rise)+rise*.085*Math.abs(Math.sin(10*t)),k.z)
    rot(kichi,0,145-121*rise,0)
    rot(fan.LegL,-75*(1-rise));rot(fan.LegR,-75*(1-rise))
    rot(fan.ArmL,-67-75*rise,0,-28*rise)
    rot(fan.ArmR,-67-75*rise,0,28*rise)
    rot(fan.Head,-6-rise*10,Math.sin(t*2)*6)
    match.setPosition(-6.35+.83*Math.sin(t*1.28),1.62+.26*Math.cos(3*t),-4.115)
    ball.setPosition(b.x,b.y,b.z);rot(ball,0,0,(4.76-b.x)*175)
    if(phase==='walk')board.setPosition(grill.findByName('Apoyo').getPosition())
    else if(phase==='won')board.setPosition(-2,1.034,.78)
    else board.setPosition(piv.Grip.getPosition())
    rot(board,0,carry?p.yaw*deg:0,0)
    goal.enabled=phase==='carry'
    ps.setPosition(p.x,.015,p.z);ring.setPosition(p.x,.024,p.z)
    ds.setPosition(d.x,.015,d.z);ks.setPosition(k.x,.015,k.z);bs.setPosition(b.x,.014,b.z)
  }
  app.on('update',update);app.start()
  return {paint,resize,project,cos,sin}
}
