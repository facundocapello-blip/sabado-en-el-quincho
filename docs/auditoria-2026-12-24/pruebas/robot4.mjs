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

// jugador que lee y responde, pero además toca de más cada tanto
function nervioso({r,s,miss,cada},i){const g=c4.createMellis({mesaLista:true,seed:2026+i*31});let re={},id=0,ex=gauss(cada,cada/3)
 while(g.phase!=='fin'){c4.step(g,dt);if(g.phase==='fin')break
  if(g.t>=ex){ex=g.t+gauss(cada,cada/3);c4.tapTwin(g,rnd()<.5?'ema':'valen')}
  const a=[];for(const t of c4.TWINS){const w=g.twins[t];if(['hambre','tambalea','vuela'].includes(w.state))a.push([t+w.state[0],()=>c4.tapTwin(g,t)])}
  if(g.carne.active)a.push(['carne',()=>c4.tapCarne(g)]);if(g.pelea.active)a.push(['pelea',()=>c4.tapShare(g)])
  for(const k in re)if(!a.some(x=>x[0]===k))delete re[k]
  for(const[k,f]of a){if(!re[k])re[k]={at:g.t+gauss(r,s),skip:rnd()<miss};if(!re[k].skip&&g.t>=re[k].at&&g.t>=id){f();id=g.t+.25;break}}}
 const R=g.result;return{stars:R.stars,total:R.score.total,atencion:R.score.atencion,humor:R.flags.humorKichi}}
for(const cada of [6,3,1.5])tabla('cap4','medio que toca de más cada '+cada+' s',i=>nervioso({r:.8,s:.18,miss:.08,cada},i))
