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
  sun.addComponent('light',{type:'directional',intensity:1.55,color:new pc.Color(1,.94,.84)})
  sun.setEulerAngles(47,-32,180)
  app.scene.ambientLight=new pc.Color(.73,.73,.76)
  function shape(type,x,y,z,w,h,d,color,parent=root){
    const e=group(x,y,z,parent);e.setLocalScale(w,h,d)
    const m=new pc.StandardMaterial();m.diffuse.fromString(color);m.update()
    e.addComponent('render',{type,material:m})
    return e
  }
  shape('box',0,-.15,0,17.2,.3,9.84,'#a6abad')
  furniture.forEach(([x,z,w,d],i)=>{const h=[.95,2,1.7,.7][i]||.5;shape('box',x,h/2,z,w*2,h,d*2,'#676575')})
  const player=shape('capsule',0,0,0,.85,.86,.85,'#17b9a5')
  const dog=shape('box',0,0,0,.85,.7,1.12,'#cc6d23')
  const kichi=shape('capsule',0,0,0,.95,.96,.95,'#3f79db')
  const ball=shape('sphere',0,0,0,.6,.6,.6,'#f03226')
  const board=shape('box',0,0,0,1.15,.13,.65,'#feb62f')
  const goal=shape('box',-2,.984,.8,1.38,.04,.8,'#ffe654')
  function paint(s){
    const {p,dog:d,kichi:k,ball:b,phase}=s
    player.setPosition(p.x,.86,p.z);dog.setPosition(d.x,.35,d.z)
    kichi.setPosition(k.x,.86+.24*k.raise,k.z)
    ball.setPosition(b.x,b.y,b.z)
    if(phase==='walk')board.setPosition(6.28,2.1,-4.05)
    else if(phase==='won')board.setPosition(-2,1.07,.8)
    else board.setPosition(p.x+.56*Math.sin(p.yaw),.96,p.z+.56*Math.cos(p.yaw))
    board.setEulerAngles(0,phase==='carry'?p.yaw*180/Math.PI:0,0)
    goal.enabled=phase==='carry'
  }
  app.on('update',update);app.start()
  return {paint,resize,project,cos,sin}
}
