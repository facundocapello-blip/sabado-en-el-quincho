// capítulo 5: patear o no × volver por atajo o por la tele, en las dos rondas, con las reglas reales
import {pathToFileURL} from 'node:url';import {resolve} from 'node:path'
const r=await import(pathToFileURL(resolve(process.argv[2],'reglas.mjs')).href)
const ida=[[-4.85,3.2],[5.3,2.6],[6.2,-2.2],[6.28,-3]]
const vuelta={atajo:[[5.2,-2],[5.15,0],[4.9,2.2],[-1.6,1.9]],tele:[[3.5,-2.6],[-2,-2.6],[-4.9,-2],[-5.1,0.5],[-4.4,1.9],[-2.2,1.9]]}
function jugar(ronda,patea,ruta,desvio){const s=r.fresh(ronda);let cam=ida,i=0,espera=0;const go=(p)=>{const dx=p[0]-s.p.x,dz=p[1]-s.p.z,n=Math.hypot(dx,dz);return n<.3?null:[dx/n,dz/n]}
 for(let k=0;k<60*60&&s.phase!=='won'&&s.phase!=='lost';k++){let d=null;while(i<cam.length&&!(d=go(cam[i])))i++
  if(s.phase==='walk'&&r.intent(s)==='pick'){r.act(s);cam=patea?[[5.6,-2.6],...vuelta[ruta]]:vuelta[ruta];i=0}
  else if(s.phase==='carry'){const a=r.intent(s);if(a==='serve'||(a==='kick'&&patea)){r.act(s);if(a==='kick')espera=desvio*60}}
  if(espera>0){espera--;d=null}
  r.step(s,d?d[0]:0,d?d[1]:0,1/60)}
 return (s.phase==='won'?'gana':s.phase==='lost'?'pierde('+s.reason+')':'traba')+' '+s.elapsed.toFixed(0)+'s'}
for(const ronda of [0,1])for(const patea of [false,true])for(const ruta of ['atajo','tele'])console.log('ronda',ronda+1,patea?'patea   ':'no patea',ruta.padEnd(6),jugar(ronda,patea,ruta,0),'| espera 1,5 s:',jugar(ronda,patea,ruta,1.5))
