// Robots de la auditoría del 23/12/2026: juegan los capítulos 1, 2, 3, 4 y 6 con las reglas reales, sin pantalla.
// Miden equilibrio y agujeros, no diversión humana.   node docs/auditoria-2026-12-23/robots.mjs [carpeta dist]
import {resolve} from 'node:path';import {pathToFileURL} from 'node:url'
const D=pathToFileURL(resolve(process.argv[2]||'dist')+'/').href
const c1=await import(D+'saga/cap1-reglas.mjs'),c2=await import(D+'saga/cap2-reglas.mjs'),c3=await import(D+'saga/cap3-reglas.mjs'),c4=await import(D+'saga/cap4-reglas.mjs'),c6=await import(D+'saga/cap6-reglas.mjs')
let sd=1;const rnd=()=>{sd=(sd+0x6d2b79f5)>>>0;let t=sd;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}
const gauss=(m,s)=>Math.max(.12,m+s*Math.sqrt(-2*Math.log(1-rnd()))*Math.cos(6.283*rnd()))
const N=400,dt=1/60
const tabla=(cap,nombre,f,n=N)=>{const st=[0,0,0];let ex={};for(let i=0;i<n;i++){const r=f(i);st[r.stars-1]++;for(const k in r)if(typeof r[k]==='number')ex[k]=(ex[k]||0)+r[k]}
 console.log(cap.padEnd(5),nombre.padEnd(46),'1★/2★/3★ %:',st.map(x=>Math.round(100*x/n)).join('/').padEnd(10),Object.entries(ex).map(([k,v])=>k+'='+(v/n).toFixed(2)).join(' '))}
// perfiles: reacción media, desvío, prob de no reaccionar
const PER={ideal:[.25,.03,0],medio:[.6,.18,.08],torpe:[1,.4,.28]}
// ---- Cap 1
function cap1({r,s,miss,modo},i){const g=c1.createCompras({seed:2026+(i%30)*17});let plan={}
 while(!g.result){const d=g.drops[g.next];if(d&&g.t>=d.start-.4&&!plan[d.id]){plan[d.id]={at:Math.max(d.start-.4,0)+gauss(r,s),skip:rnd()<miss,done:false}}
  const p=d&&plan[d.id]
  if(p&&!p.done&&!p.skip&&g.t>=p.at){p.done=true
   if(d.item==='mojado'){if(modo==='tocaTodo')c1.targetDrop(g,d.id);else if(modo!=='ignoraTrampas')c1.aim(g,g.x>.5?g.x-.25:g.x+.25)}
   else c1.targetDrop(g,d.id)}
  c1.step(g,dt)}
 return {stars:g.result.stars,atrapados:g.caught,trampas:g.traps,puntos:g.score}}
tabla('cap1','no tocar nada',i=>cap1({r:99,s:0,miss:1},i),30)
for(const k in PER)tabla('cap1','toca producto y esquiva · '+k,i=>cap1({r:PER[k][0],s:PER[k][1],miss:PER[k][2]},i))
tabla('cap1','toca sólo productos, no esquiva (medio)',i=>cap1({r:.6,s:.18,miss:.08,modo:'ignoraTrampas'},i))
tabla('cap1','toca todo lo que cae (medio)',i=>cap1({r:.6,s:.18,miss:.08,modo:'tocaTodo'},i))
// ---- Cap 2
function cap2({fan,r,s,miss,mash,seco=true,noLois,noFire},i){const g=c2.createAsado({carbonSeco:seco,seed:2026+i*31});let nf=.4,react={},nm=0
 while(g.phase!=='fin'){c2.step(g,dt)
  if(g.phase==='fuego'&&!noFire&&g.t>=nf){if(mash||g.heat<(fan.max??70)+gauss(0,1)*0)c2.tapFire(g);nf=g.t+(mash?.17:gauss(fan.cada,fan.sd))}
  if(g.phase==='parrilla'){
   if(mash){if(g.t>=nm){nm=g.t+.2;for(const c of g.cuts)c2.tapCut(g,c.id);if(!noLois)c2.tapLois(g)}continue}
   for(const c of g.cuts){const k=c.id+c.side;if(c.state==='parrilla'&&c.p>=.82&&!react[k])react[k]={at:g.t+gauss(r,s),skip:rnd()<miss}
    if(react[k]&&c.state==='parrilla'&&g.t>=react[k].at){if(react[k].skip){react[k].skip=false;react[k].at=g.t+1.2}else c2.tapCut(g,c.id)}}
   const L='l'+g.lois.next;if(g.lois.active&&!react[L])react[L]={at:g.t+gauss(r+.3,s),skip:rnd()<miss}
   if(g.lois.active&&!noLois&&!react[L].skip&&g.t>=react[L].at)c2.tapLois(g)}}
 const R=g.result;return{stars:R.stars,total:R.score.total,fuego:R.score.fire,parrilla:R.score.grill,robos:R.stats.loisSteals}}
tabla('cap2','no tocar nada',i=>cap2({noFire:true,noLois:true,fan:{cada:1,sd:0},r:99,s:0,miss:1},i),30)
tabla('cap2','ideal',i=>cap2({fan:{cada:.5,sd:.03,max:68},r:.25,s:.03,miss:0},i))
tabla('cap2','medio',i=>cap2({fan:{cada:.7,sd:.2,max:70},r:.6,s:.18,miss:.08},i))
tabla('cap2','torpe',i=>cap2({fan:{cada:1.1,sd:.5,max:85},r:1,s:.4,miss:.28},i))
tabla('cap2','medio, sin tocar a Lois',i=>cap2({fan:{cada:.7,sd:.2,max:70},r:.6,s:.18,miss:.08,noLois:true},i))
tabla('cap2','aporrear todo sin mirar',i=>cap2({mash:true},i))
tabla('cap2','medio con carbón mojado',i=>cap2({seco:false,fan:{cada:.7,sd:.2,max:70},r:.6,s:.18,miss:.08},i))
// ---- Cap 3
function cap3({cada,sd:s,resp},i){const g=c3.createMesa();let nx=1+gauss(cada,s),ra=null
 while(!g.result){c3.step(g,dt);if(g.result)break
  if(g.asking&&ra===null)ra=rnd()<resp?g.t+gauss(.9,.3):Infinity; if(!g.asking)ra=null
  if(g.asking&&g.t>=ra){c3.answer(g);ra=null;if(g.result)break}
  if(g.t>=nx){for(let k=0;k<8;k++){const m=c3.missing(g,k);if(m.length){c3.place(g,k,m[0]);break}}nx=g.t+gauss(cada,s)}}
 return{stars:g.result.stars,seg:g.result.elapsed,piezas:g.pieces,respuestas:g.answers,preguntas:g.asked}}
tabla('cap3','no tocar nada',i=>cap3({cada:999,sd:0,resp:0},i),10)
tabla('cap3','rápido (0,6 s por pieza) y responde',i=>cap3({cada:.6,sd:.1,resp:1},i))
tabla('cap3','medio (1,3 s) responde 80 %',i=>cap3({cada:1.3,sd:.4,resp:.8},i))
tabla('cap3','lento (2,6 s) responde 60 %',i=>cap3({cada:2.6,sd:.8,resp:.6},i))
tabla('cap3','medio, ignora a Ze Lois',i=>cap3({cada:1.3,sd:.4,resp:0},i))
// ---- Cap 4
function cap4({r,s,miss,mash,cadencia=.2,solo,lista=true},i){const g=c4.createMellis({mesaLista:lista,seed:2026+i*31});let nm=0,re={},id=0
 while(g.phase!=='fin'){c4.step(g,dt);if(g.phase==='fin')break
  if(mash){if(g.t>=nm){nm=g.t+cadencia;for(const f of [()=>c4.tapTwin(g,'ema'),()=>c4.tapTwin(g,'valen'),()=>c4.tapContext(g)])f()}continue}
  const activos=[];for(const t of c4.TWINS){const w=g.twins[t];if(['hambre','tambalea','vuela'].includes(w.state))activos.push([t+(w.state==='hambre'?'h':'v'),()=>c4.tapTwin(g,t)])}
  if(g.carne.active)activos.push(['carne',()=>c4.tapCarne(g)]);if(g.pelea.active)activos.push(['pelea',()=>c4.tapShare(g)])
  for(const k in re)if(!activos.some(a=>a[0]===k))delete re[k]
  for(const[k,f]of activos){if(solo&&!solo.includes(k.replace(/^(ema|valen)/,'')))continue;if(!re[k])re[k]={at:g.t+gauss(r,s),skip:rnd()<miss};if(!re[k].skip&&g.t>=re[k].at&&g.t>=id){f();id=g.t+.25;break}}}
 const R=g.result;return{stars:R.stars,total:R.score.total,atencion:R.score.atencion,humor:R.flags.humorKichi,combo:R.stats.bestCombo}}
tabla('cap4','no tocar nada',i=>cap4({r:99,s:0,miss:1},i))
for(const k in PER)tabla('cap4','lee y responde · '+k,i=>cap4({r:PER[k][0]+.2,s:PER[k][1],miss:PER[k][2]},i))
tabla('cap4','aporrear los 3 botones cada 0,2 s',i=>cap4({mash:true},i))
tabla('cap4','aporrear cada 0,5 s',i=>cap4({mash:true,cadencia:.5},i))
tabla('cap4','aporrear cada 0,5 s, mesa sin poner',i=>cap4({mash:true,cadencia:.5,lista:false},i))
tabla('cap4','sólo frena carne y pelea (medio)',i=>cap4({r:.8,s:.18,miss:.08,solo:['carne','pelea']},i))
tabla('cap4','medio, mesa sin poner',i=>cap4({r:.8,s:.18,miss:.08,lista:false},i))
// ---- Cap 6
function cap6({modo,vel=5,pausa=.4,early=0,tecla=.2},i){const g=c6.createLavado();let ang=0,nx=0,x0=0,y0=0,wait=null
 while(g.phase!=='fin'){c6.step(g,dt);if(g.phase==='fin')break;const p=c6.currentPiece(g)
  if(p.state==='bacha'){wait=null;if(modo==='espacio'){if(g.t>=nx){nx=g.t+tecla;c6.burstScrub(g)}}
   else{ang+=vel*dt/.5;const rr=modo==='quieto'?.15:.35+.4*Math.abs(Math.sin(ang*.13));const x=rr*Math.cos(ang),y=rr*Math.sin(ang);c6.scrub(g,x0,y0,x,y);x0=x;y0=y
    if(early&&rnd()<early*dt)c6.rinse(g)}}
  else if(p.state==='espumado'){wait??=g.t+gauss(pausa,.1);if(g.t>=wait)c6.rinse(g)}}
 const R=g.result;return{stars:R.stars,total:R.score.total,seg:R.elapsed,lavadas:R.flags.piezasLavadas}}
tabla('cap6','no tocar nada',i=>{const g=c6.createLavado();while(g.phase!=='fin')c6.step(g,dt);return{stars:g.result.stars,total:g.result.score.total}},3)
for(const[n,o]of[['frota rápido (8 u/s)',{vel:8,pausa:.3}],['frota medio (5 u/s)',{vel:5,pausa:.6}],['frota lento (3 u/s)',{vel:3,pausa:1}],['frota muy lento (2 u/s)',{vel:2,pausa:1.3}],['frota sólo el centro (5 u/s)',{modo:'quieto',vel:5}],['medio + enjuaga apurado',{vel:5,pausa:.6,early:.5}],['aporrear Espacio (5/s)',{modo:'espacio',pausa:.2}],['Espacio tranquilo (2,5/s)',{modo:'espacio',pausa:.5,tecla:.4}]])tabla('cap6',n,i=>cap6(o,i),40)
