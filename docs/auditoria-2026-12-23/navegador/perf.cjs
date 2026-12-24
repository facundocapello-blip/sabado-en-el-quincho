// uso: node perf.cjs <chrome|webkit> <throttle> <caps>
const {open}=require('./lib.cjs')
const [,,engine,th,caps,ver='astra']=process.argv
;(async()=>{const {browser,page:p,errs}=await open({ver,engine,dpr:engine==='webkit'?2:3});const w=ms=>p.waitForTimeout(ms)
 let cdp;if(engine==='chrome'){cdp=await p.context().newCDPSession(p);await cdp.send('Performance.enable')}
 if(engine==='chrome')console.log('gpu',await p.evaluate(()=>{const g=document.createElement('canvas').getContext('webgl2');return g?.getParameter(g.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL||7937)}))
 await p.waitForSelector('[data-chapter=cap1]')
 for(const c of caps.split(',').map(Number)){await p.click(`[data-chapter=cap${c}]`);await w(700);for(let i=0;i<4&&await p.$('.cine-cuadro');i++){await p.keyboard.press('Enter');await w(400)}
  if(c!==5)await p.click('[data-act=start]');else await p.waitForSelector('#hud:not([hidden])',{timeout:40000});await w(1200)
  if(cdp&&+th>1)await cdp.send('Emulation.setCPUThrottlingRate',{rate:+th})
  const r=await p.evaluate(()=>new Promise(ok=>{const g=window.__g,t0=performance.now(),g0=g.t??g.time,d=[];let l=t0;(function f(n){d.push(n-l);l=n;if(n-t0<4000)requestAnimationFrame(f);else{d.shift();d.sort((a,b)=>a-b);ok({fps:+(1000*d.length/(n-t0)).toFixed(1),med:+d[d.length>>1].toFixed(1),p95:+d[Math.floor(d.length*.95)].toFixed(1),max:+d.at(-1).toFixed(0),relojJuego:+(((g.t??g.time)-g0)/((n-t0)/1000)).toFixed(2)})}})(t0)}))
  if(cdp){await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});const m=Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));r.heapMB=+(m.JSHeapUsedSize/1e6).toFixed(1);r.nodos=m.Nodes}
  console.log(`${ver} ${engine} x${th} cap${c}`,JSON.stringify(r));if(c===5)await p.click('#back-map');else await p.keyboard.press('Escape');await w(400)}
 if(errs.length)console.log(errs.slice(0,3));await browser.close()})().catch(e=>console.log('FALLO',String(e).slice(0,400)))
