// Alternativa local para navegadores sin WebGL2. Sólo rasterizamos los cuerpos
// móviles. La composición ortográfica del quincho se mantiene al redimensionar.
const {cos:C,sin:S,PI}=Math
const yaw=PI/10,cos=C(yaw),sin=S(yaw)
const tilt=Math.atan2(19.3-.62,20),down=S(tilt),up=C(tilt)
const linear=Array.from({length:256},(_,i)=>((i/255+.055)/1.055)**2.4)
const gamma=Uint8ClampedArray.from({length:4096},(_,i)=>
  255*(i<7?12.92*i/2048:1.055*(i/2048)**(1/2.4)-.055))
// Paleta del elenco de la saga sobre los mismos GLB: Lois canela con pecho blanco
// y pañuelo rojo, Kichi de pelo oscuro con la celeste y blanca. null = no tocar.
export function tenir(id,part,r,g,b){
  const hi=Math.max(r,g,b),lo=Math.min(r,g,b)
  if(hi<.06)return null
  if(id==='kichi')return part==='Head'&&lo/hi>.6&&b/hi>.78?[.075*hi+.012,.042*hi+.007,.026*hi+.005]:null
  if(id!=='lois')return null
  const gr=g/hi,br=b/hi
  if(part==='Head'&&gr>.88&&br>.6&&br<.76)return [.7*hi,.4*hi,.23*hi]
  if(gr>.55&&gr<.76&&br<.4)return [.52*hi,.225*hi,.085*hi]
  if(gr>.2&&gr<.55&&br<.17&&hi>.2)return [.4*hi+.03,.155*hi+.012,.055*hi+.006]
  return null
}
const asset=path=>new URL(path,import.meta.url)
function repaint(id,part,c){
  for(let i=0;i<c.length;i+=3){const q=tenir(id,part,c[i],c[i+1],c[i+2]);if(q)c.set(q,i)}
  return c
}
function mesh(name,origin,v,n,c,t){
  return {name,origin,v,n,c,t,screen:new Float32Array(v.length*2)}
}
// Lector deliberadamente limitado a los GLB del taller, con articulaciones
// rígidas, una primitiva por nodo y colores lineales en los vértices.
async function load(id){
  const response=await fetch(asset('./modelos/'+id+'.glb'))
  if(!response.ok)throw Error('No cargó '+id)
  const bytes=await response.arrayBuffer()
  const size=new DataView(bytes).getUint32(12,true)
  const json=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,size)))
  function attr(i){
    const a=json.accessors[i],view=json.bufferViews[a.bufferView]
    const Constructor=a.componentType===5123?Uint16Array:Float32Array
    return new Constructor(bytes,28+size+(view.byteOffset||0)+(a.byteOffset||0),a.count*(a.type==='SCALAR'?1:3))
  }
  const parts=[]
  for(const node of json.nodes){
    if(node.name==='Grip')parts.grip=node.translation
    if(node.mesh===undefined)continue
    const p=json.meshes[node.mesh].primitives[0],a=p.attributes
    parts.push(mesh(node.name,node.translation,attr(a.POSITION),attr(a.NORMAL),repaint(id,node.name,attr(a.COLOR_0)),attr(p.indices)))
  }
  return parts
}
// Rasterizador ortográfico con sombreado suave. Cada muñeco tiene su propia
// superficie pequeña y reutilizable, con profundidad compartida entre sus nodos.
function surface(units,centerY,scale){
  const canvas=document.createElement('canvas')
  const px=Math.min(180,Math.ceil(scale*1.65))
  const size=Math.ceil(px*units)
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d')
  const data=ctx.createImageData(size,size),pixels=new Uint32Array(data.data.buffer)
  const depth=new Float32Array(size*size)
  let key
  function draw(model,heading,pose,held){
    pixels.fill(0);depth.fill(-Infinity)
    const sn=S(heading-yaw),cs=C(heading-yaw)
    for(let j=0;j<model.length+Number(Boolean(held));j++){
      const part=model[j]||held
      const {v,n,c,t,origin:[ox,oy,oz],screen:q}=part
      const rot=pose[part.name]
      const A=rot?C(rot[0]):1,B=rot?S(rot[0]):0
      const D=rot?C(rot[1]||0):1,E=rot?S(rot[1]||0):0
      const F=rot?C(rot[2]||0):1,G=rot?S(rot[2]||0):0
      // Y del nodo, Z y X del miembro, luego Y del personaje.
      const r00=F*D,r01=-G,r02=F*E
      const r10=A*G*D+B*E,r11=A*F,r12=A*G*E-B*D
      const r20=B*G*D-A*E,r21=B*F,r22=B*G*E+A*D
      const xx=cs*r00+sn*r20,xy=cs*r01+sn*r21,xz=cs*r02+sn*r22
      const zx=cs*r20-sn*r00,zy=cs*r21-sn*r01,zz=cs*r22-sn*r02
      const offX=cs*ox+sn*oz,offZ=cs*oz-sn*ox
      const lx=-.52*xx+.8*r10+.3*zx,ly=-.52*xy+.8*r11+.3*zy,lz=-.52*xz+.8*r12+.3*zz
      for(let i=0,k=0;i<v.length;i+=3,k+=6){
        const x=v[i],y=v[i+1],z=v[i+2]
        const X=x*xx+y*xy+z*xz+offX,Y=x*r10+y*r11+z*r12+oy,Z=x*zx+y*zy+z*zz+offZ
        q[k]=size*.5+X*px
        q[k+1]=size*.5+(down*Z-up*(Y-centerY))*px
        q[k+2]=Z*up+Y*down
        const light=Math.max(0,n[i]*lx+n[i+1]*ly+n[i+2]*lz)
        const strength=2048*(.49+.77*light)
        q[k+3]=gamma[c[i]*strength|0]
        q[k+4]=gamma[c[i+1]*strength*.97|0]
        q[k+5]=gamma[c[i+2]*strength*.935|0]
      }
      for(let i=0;i<t.length;i+=3){
        const a=t[i]*6,b=t[i+1]*6,e=t[i+2]*6
        const ax=q[a],ay=q[a+1],bx=q[b],by=q[b+1],cx=q[e],cy=q[e+1]
        const abx=bx-ax,aby=by-ay,acx=cx-ax,acy=cy-ay,det=abx*acy-aby*acx
        if(det>=-1e-6)continue
        const left=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),right=Math.min(size-1,Math.floor(Math.max(ax,bx,cx)))
        const top=Math.max(0,Math.ceil(Math.min(ay,by,cy))),bottom=Math.min(size-1,Math.floor(Math.max(ay,by,cy)))
        const du=acy/det,dv=-aby/det,uy=-acx/det,vy=abx/det
        for(let y=top;y<=bottom;y++){
          let u=(left-ax)*du+(y-ay)*uy,v=(left-ax)*dv+(y-ay)*vy,index=y*size+left
          for(let x=left;x<=right;x++,u+=du,v+=dv,index++){
            const w=1-u-v
            if(u<0||v<0||w<0)continue
            const z=q[a+2]*w+q[b+2]*u+q[e+2]*v
            if(z<=depth[index])continue
            depth[index]=z
            const red=q[a+3]*w+q[b+3]*u+q[e+3]*v
            const green=q[a+4]*w+q[b+4]*u+q[e+4]*v
            const blue=q[a+5]*w+q[b+5]*u+q[e+5]*v
            pixels[index]=0xff000000|(blue<<16)|(green<<8)|red
          }
        }
      }
    }
    ctx.putImageData(data,0,0)
  }
  return (target,scale,point,id,model,heading,pose,held)=>{
    if(id!==key){draw(model,heading,pose,held);key=id}
    const w=size*scale/px
    target.drawImage(canvas,point.x-w/2,point.y-w/2-up*centerY*scale,w,w)
  }
}
export async function stage(canvas,update){
  const ctx=canvas.getContext('2d',{alpha:false})
  const background=new Image()
  background.src=asset('./fondo.webp').href
  const [player,dog,kichi,tray,ball]=await Promise.all([load('jugador'),load('lois'),load('kichi'),load('tabla'),load('pelota'),background.decode()])
  const gripped={...tray[0],origin:player.grip}
  const backdrop=document.createElement('canvas')
  let width,height,scale,person,puppy,fan,wood,football
  function project(x,y,z){
    return {x:width/2+scale*(x*cos-z*sin),y:height/2+scale*((x*sin+z*cos)*down-(y-.62)*up)}
  }
  function resize(){
    width=innerWidth;height=innerHeight
    scale=Math.min(height/13.9,width/21.4)
    const dpr=Math.min(devicePixelRatio||1,1.7,2100/width)
    canvas.width=backdrop.width=Math.round(width*dpr)
    canvas.height=backdrop.height=Math.round(height*dpr)
    canvas.style.width=width+'px';canvas.style.height=height+'px'
    ctx.setTransform(dpr,0,0,dpr,0,0)
    const scene=backdrop.getContext('2d',{alpha:false})
    scene.setTransform(dpr,0,0,dpr,0,0)
    scene.fillStyle='#173833';scene.fillRect(0,0,width+1,height+1)
    scene.imageSmoothingQuality='high'
    scene.drawImage(background,width/2-17*scale,height/2-6.95*scale,34*scale,13.9*scale)
    const px=scale*dpr
    person=surface(2.67,.9,px);puppy=surface(2.1,.52,px)
    fan=surface(2.8,.98,px);wood=surface(1.8,.06,px);football=surface(.85,0,px)
  }
  function oval(point,w,h,color,line){
    ctx.beginPath();ctx.ellipse(point.x,point.y,scale*w,scale*h*down,0,0,2*PI)
    if(line){ctx.lineWidth=line;ctx.strokeStyle=color;ctx.stroke()}
    else{ctx.fillStyle=color;ctx.fill()}
  }
  function shadow(point,r){
    oval(point,r,r*.82,'#43190032')
    oval(point,r*.73,r*.63,'#35130727')
  }
  function paint(s){
    ctx.drawImage(backdrop,0,0,width,height)
    const {p,dog:d,kichi:k,phase,ball:b,time}=s
    const sorted=[]
    function add(x,y,z,fn){sorted.push({depth:x*sin+z*cos,point:project(x,y,z),fn})}
    const hand=phase==='carry'||phase==='lost',won=phase==='won'
    const step=p.speed>.05?S(p.walk*5.9):0
    const bounce=won? .11*Math.abs(S((time-s.winTime)*7)):Math.abs(step)*.034
    const ring=project(p.x,.01,p.z)
    shadow(ring,.49);shadow(project(d.x,.01,d.z),.445);shadow(project(b.x,.01,b.z),.273)
    if(k.raise>.08)shadow(project(k.x,.01,k.z),.52*k.raise)
    oval(ring,.55,.55,'#61391055',Math.max(2,scale*.084))
    oval(ring,.55,.55,'#fff398',Math.max(1.2,scale*.045))
    if(phase==='carry'){
      const target=project(-2,1.03,.83)
      oval(target,.68,.48,'#ffe14e7f')
      oval(target,.68,.48,'#ffed92',Math.max(1,scale*.046))
    }
    if(!hand)add(won?-2:6.28,won?1.03:.975,won? .83:-4.05,
      point=>wood(ctx,scale,point,1,tray,0,{}))
    add(p.x,bounce,p.z,point=>{
      const a=hand?-1.64:won?-2.4:.47*step
      const f=hand? .108:won? .48:0
      person(ctx,scale,point,[p.yaw,step,phase].join('/'),player,p.yaw,{
        ArmL:[a,0,f],ArmR:[hand||won?a:-a,0,-f],LegL:[-.5*step],LegR:[.5*step]
      },hand?gripped:null)
    })
    const trot=d.speed>.04?S(d.walk*8.4):0
    const wag=Math.round(10*S(time*(s.following?14:8)))*.054
    add(d.x,.028*Math.abs(trot),d.z,point=>{
      const a=.4*trot
      puppy(ctx,scale,point,[d.yaw,trot,wag].join('/'),dog,d.yaw,{
        Tail:[0,wag],Head:[.055*Math.abs(trot),-.17*wag],LegFL:[a],LegFR:[-a],LegBL:[-a],LegBR:[a]
      })
    })
    const f=k.raise
    add(k.x,.24*(1-f)+f*.086*Math.abs(S(s.cheer*9)),k.z,point=>{
      const arms=-1.1-1.51*f,legs=-1.30*(1-f)
      fan(ctx,scale,point,f,kichi,3.02-2.84*f,{
        LegL:[legs],LegR:[legs],ArmL:[arms,0,.51*f],ArmR:[arms,0,-.51*f],Head:[-.09*f]
      })
    })
    const roll=Math.max(0,Math.min(1.42,s.kickTime))*5.5
    add(b.x,b.y,b.z,point=>football(ctx,scale,point,roll,ball,.7,{Pelota:[roll,0,.68]}))
    sorted.sort((a,b)=>a.depth-b.depth)
    for(const actor of sorted)actor.fn(actor.point)
  }
  resize()
  let last=performance.now(),rafId=0,alive=true
  function frame(now){
    if(!alive)return
    const dt=Math.max(0,(now-last)/1000)
    last=now;update(dt)
    if(alive)rafId=requestAnimationFrame(frame)
  }
  rafId=requestAnimationFrame(frame)
  function destroy(){
    if(!alive)return
    alive=false
    cancelAnimationFrame(rafId)
  }
  return {paint,resize,project,cos,sin,destroy}
}

