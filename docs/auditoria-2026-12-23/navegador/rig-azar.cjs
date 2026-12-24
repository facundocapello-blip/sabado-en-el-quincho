// Capítulo 5 articulado: partidas al azar sobre los tres esqueletos, sin dibujar. Tiene que dar "fallas":{}.   node rig-azar.cjs <rig|carpeta dist> [segundos]
const {open}=require('./lib.cjs')
const [,,ver,seg='20']=process.argv
;(async()=>{const {browser,page:p,errs}=await open({ver,w:320,h:200,dpr:1})
 const r=await p.evaluate(async seg=>{const b=document.baseURI,u=x=>new URL(x,b).href
  const pc=await import(u('vendor/playcanvas.min.mjs')),R=await import(u('reglas.mjs')),J=await import(u('rig-jugador.mjs')),E=await import(u('rig-elenco.mjs'))
  const cv=document.createElement('canvas'),app=new pc.Application(cv);const carga=n=>new Promise((ok,no)=>app.assets.loadFromUrl(u('modelos/'+n),'container',(e,a)=>e?no(e):ok(a.resource)))
  const root=new pc.Entity();app.root.addChild(root);const nom=await Promise.all(['jugador-rig.glb','lois-rig.glb','kichi-rig.glb'].map(async n=>[n,(await fetch(u('modelos/'+n))).status]))
  if(nom.some(x=>x[1]!==200))return {nom}
  const j=J.setupRigPlayer(pc,root,await carga('jugador-rig.glb')),l=E.setupRigLois(pc,root,await carga('lois-rig.glb')),k=E.setupRigKichi(pc,root,await carga('kichi-rig.glb'))
  app.systems.fire('animationUpdate',0);app.systems.fire('animationUpdate',.05);app.systems.fire('animationUpdate',.05)
  let n=1;const az=()=>{n=(n*48271)%2147483647;return n/2147483647};const fallas={},T0=performance.now();let partidas=0,cuadros=0
  const pila=[]
  while(performance.now()-T0<seg*1000){partidas++;const s=R.fresh(partidas%2,1+(partidas%30));{const nn=['jugador','lois','kichi'];let roto=0;[j,l,k].forEach((x,i)=>{try{x.reset()}catch(e){roto=1;const q='reinicio de '+nn[i];(fallas[q]??={n:0,cuadro:[],ej:pila.slice(-6)}).n++}});if(roto){for(const x of [j,l,k]){const c=x.model.anim.baseLayer;c.reset();c.play()}app.systems.fire('animationUpdate',.05);app.systems.fire('animationUpdate',.05)}}pila.length=0;pila.push('reset')
   let pickT=9,prev='walk',dx=0,dz=0,prevT=0;s.p.x=5.6;s.p.z=-1.8
   for(let c=0;c<220;c++){cuadros++
    if(az()<.25){const a=az()*6.283,q=az()<.3?0:1;dx=Math.cos(a)*q;dz=Math.sin(a)*q}
    const dt=az()<.03?0:.004+az()*az()*.096
    if(az()<.08){const a=R.act(s);if(a==='again')break}
    if(az()<.01)s.p.x=-2,s.p.z=1.9
    R.step(s,dx,dz,dt);if(prev!=='carry'&&s.phase==='carry')pickT=0;pickT+=dt;prev=s.phase
    const wt=s.time-s.winTime,lt=s.time-s.loseTime,quien=[]
    try{quien[0]='jugador';j.update({phase:s.phase,speed:s.p.speed,yawDeg:0,pickT,wt,kickTime:s.kickTime,support:{x:6,z:-4},pX:s.p.x,pZ:s.p.z,rollDeg:0,reduced:false})
     quien[0]='lois';const quieta=!s.following&&s.dog.speed<.2,juega=quieta&&s.antojo==='pelota'&&s.kickTime<0?1:0;l.update({phase:s.phase,speed:s.dog.speed,yawDeg:0,stalk:Math.max(s.dogStalk||0,quieta&&!juega?1:0),juega,following:s.following,dogX:s.dog.x,dogZ:s.dog.z,lt,wt,reason:s.reason})
     quien[0]='kichi';k.update({phase:s.phase,kichiPhase:s.kichiPhase,kX:0,kZ:0,raise:s.kichi.raise,ct:s.cheer,wt,nearTv:false,reduced:false})
     pila.push(s.phase+' '+[j,l,k].map(x=>x.inspect().state).join('/')+' dt='+dt.toFixed(3))
     quien[0]='motor';app.systems.fire('animationUpdate',dt)
    }catch(e){const q=quien[0]+': '+e.message;(fallas[q]??={n:0,cuadro:[],ej:pila.slice(-6)}).n++;fallas[q].cuadro.push(c);break}
   }}
  for(const q in fallas)fallas[q].cuadro=fallas[q].cuadro.slice(0,12)
  return {partidas,cuadros,fallas}},+seg)
 console.log(ver.split('/').slice(-2)[0],JSON.stringify(r,null,1));await browser.close()})().catch(e=>{console.log('FALLO',String(e).slice(0,500));process.exit(1)})
