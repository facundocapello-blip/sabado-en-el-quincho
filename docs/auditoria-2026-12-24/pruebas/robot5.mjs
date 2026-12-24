// Robots del capítulo 5 sobre las reglas reales: ciegos, perfecto, medio, atento y torpe.   node robot5.mjs <reglas.mjs> [partidas]
import {pathToFileURL} from 'node:url';import {resolve} from 'node:path'
const R=await import(pathToFileURL(resolve(process.argv[2])).href),N=+(process.argv[3]||300),V=R.SPEEDS?.carry||1.38
const azar=a=>()=>{a=(a+0x6d2b79f5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}
const ATAJO=[[5.2,-2],[5.15,0],[4.9,2.2],[-1.6,1.9]],TELE1=[[3.5,-2.6],[-2.3,-2.6],[-3.15,-2.6]],TELE2=[[-4.9,-2.2],[-5.1,.5],[-4.4,1.9],[-2.2,1.9]]
export function jugar(seed,ronda,plan,rnd=()=>.5,ruido=0){
 const s=R.fresh(ronda,seed);let cola=[[-4.85,3.2],[5.3,2.6],[6.2,-2.2],[6.28,-3]],espera=0,hechos=0,ruta='',pateo=false,esperoK=false
 const p=plan(s,rnd);let desvio=0
 for(let k=0;k<60*90&&s.phase!=='won'&&s.phase!=='lost';k++){
  if(espera>0){espera--;R.step(s,0,0,1/60);continue}
  if(s.phase==='walk'&&R.intent(s)==='pick'){espera=p.piensa*60|0;R.act(s);cola=p.patea?[[4.7,-2.5]]:[];ruta=p.ruta;if(!p.patea)cola=ruta==='atajo'?[...ATAJO]:[...TELE1];continue}
  if(s.phase==='carry'){
   if(R.intent(s)==='serve'){R.act(s);continue}
   if(p.patea&&!pateo&&R.intent(s)==='kick'){R.act(s);pateo=true;espera=p.mira*60|0
    if(p.corrige&&s.antojo==='carne')ruta=s.onWest?'atajo':'tele'
    cola=ruta==='atajo'?[...ATAJO]:[...TELE1];continue}
   if(!cola.length&&ruta==='tele'&&!esperoK){esperoK=true;espera=p.aguantaKichi*60|0;cola=[...TELE2];continue}}
  while(cola.length&&Math.hypot(cola[0][0]-s.p.x,cola[0][1]-s.p.z)<.3)cola.shift()
  if(!cola.length){if(ruta==='tele'&&!esperoK)continue;R.step(s,0,0,1/60);continue}
  if(k%20===0)desvio=(rnd()-.5)*ruido
  const a=Math.atan2(cola[0][1]-s.p.z,cola[0][0]-s.p.x)+desvio;R.step(s,Math.cos(a),Math.sin(a),1/60)}
 return {gana:s.phase==='won',ruta:s.route,motivo:s.reason,t:s.elapsed,carta:(s.seed===undefined?'':'')+(R.fresh(ronda,seed).onWest?'O':'E')+'-'+(s.antojo||'')}}
const ciego=(patea,ruta)=>()=>({patea,ruta,piensa:.2,mira:.4,aguantaKichi:3})
const leer=(s,lado,ant)=>({patea:!lado&&ant==='pelota',ruta:lado||ant==='pelota'?'atajo':'tele'})
const ideal=s=>({...leer(s,s.onWest,s.antojo||'pelota'),piensa:.3,mira:.4,aguantaKichi:3})
const medio=(e1,e2,kichi)=>(s,r)=>{const lado=r()<e1?!s.onWest:s.onWest,an=s.antojo||'pelota',ant=r()<e2?(an==='pelota'?'carne':'pelota'):an;return {...leer(s,lado,ant),corrige:r()<.8,piensa:.5+r()*1.2,mira:.6+r()*.8,aguantaKichi:r()<kichi?2.9+r()*1.2:r()*1.5}}
const fila=(n,plan,ruido=0)=>{const o={g:0,a:0,t:0,ts:[],tt:[],por:{}};for(let i=0;i<N;i++){const rnd=azar(i*7919+3),x=jugar(1000+i*37,i%5,plan,rnd,ruido);o.por[x.carta]??=[0,0];o.por[x.carta][1]++;if(x.gana){o.g++;o.por[x.carta][0]++;x.ruta==='tele'?(o.t++,o.tt.push(x.t)):(o.a++,o.ts.push(x.t))}}
 const m=a=>a.length?a.sort((x,y)=>x-y)[a.length>>1].toFixed(1)+' (máx '+a.at(-1).toFixed(1)+')':'-'
 console.log(n.padEnd(26),'gana',(100*o.g/N).toFixed(0).padStart(3)+'%','| de lo ganado: atajo',(100*o.a/(o.g||1)).toFixed(0).padStart(3)+'% tele',(100*o.t/(o.g||1)).toFixed(0).padStart(3)+'%','| s atajo',m(o.ts),'tele',m(o.tt),'|',Object.entries(o.por).sort().map(([c,[g,n]])=>c+' '+Math.round(100*g/n)).join(' '))}
fila('ciego: no patea, atajo',ciego(false,'atajo'));fila('ciego: patea, atajo',ciego(true,'atajo'));fila('ciego: no patea, tele',ciego(false,'tele'));fila('ciego: patea, tele',ciego(true,'tele'))
fila('lee perfecto',ideal);fila('medio',medio(.08,.25,.75),.35);fila('atento',medio(.03,.1,.9),.25);fila('torpe',medio(.2,.4,.5),.6)
