// ¿qué traba el arranque? perfil de CPU y tareas largas del primer segundo y medio
const {open}=require('../../auditoria-2026-12-23/navegador/lib.cjs')
;(async()=>{for(const c of process.argv[3].split(',')){const {browser,page:p}=await open({ver:process.argv[2],dpr:3});const cdp=await p.context().newCDPSession(p)
 await p.waitForSelector('[data-chapter=cap1]');await p.click(`[data-chapter=${c}]`);await p.waitForTimeout(700);for(let i=0;i<4&&await p.$('.cine-cuadro');i++){await p.keyboard.press('Enter');await p.waitForTimeout(400)}
 await p.waitForTimeout(1200)
 await browser.startTracing(p,{categories:['devtools.timeline','disabled-by-default-devtools.timeline','gpu','viz','toplevel']});await p.click('[data-act=start]');await p.waitForTimeout(1800);const ev=JSON.parse((await browser.stopTracing()).toString()).traceEvents;const sum={};for(const e of ev)if(e.ph==='X'&&e.dur>8000&&!/RunTask|Task$|ThreadController|ThreadPool|Scheduler/.test(e.name)){const k=e.name;(sum[k]??=[0,0,0]);sum[k][0]++;sum[k][1]+=e.dur/1000;sum[k][2]=Math.max(sum[k][2],e.dur/1000)}
 console.log(c,Object.entries(sum).sort((a,b)=>b[1][1]-a[1][1]).slice(0,9).map(([k,v])=>`${k} ×${v[0]} total ${v[1].toFixed(0)} max ${v[2].toFixed(0)} ms`).join(' | '));await browser.close()}})()
