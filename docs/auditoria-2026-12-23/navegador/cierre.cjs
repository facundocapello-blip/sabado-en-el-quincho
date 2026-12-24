// De a un capítulo por vez (la PC tiene poca RAM libre). a) terminar y salir con la flecha; b) entrar y salir 5 veces y medir fugas.
const {open}=require('./lib.cjs')
const mapa=p=>p.evaluate(()=>document.querySelector('.saga-map').innerText.replace(/\s+/g,' ').match(/★ \d+\/18 \d\/6 listos/)?.[0])
;(async()=>{const {browser,ctx,page:p,errs}=await open({ver:'astra',dpr:1});const w=ms=>p.waitForTimeout(ms)
 const cdp=await ctx.newCDPSession(p);await cdp.send('Performance.enable')
 const met=async()=>{await cdp.send('HeapProfiler.collectGarbage');const m=Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));return {nodos:m.Nodes,oyentes:m.JSEventListeners,heapMB:+(m.JSHeapUsedSize/1e6).toFixed(1)}}
 const entrar=async c=>{await p.click(`[data-chapter=cap${c}]`);await w(500);for(let i=0;i<5&&await p.$('.cine-cuadro');i++){await p.keyboard.press('Enter');await w(350)}await p.waitForSelector('[data-act=start]',{timeout:9000})}
 for(const c of process.argv[2].split(',').map(Number)){try{
  await entrar(c);await p.click('[data-act=start]');await w(300)
  await p.evaluate(async c=>{const R=await import(`/saga/cap${c}-reglas.mjs`);const g=window.__g;for(let i=0;i<900&&!g.result;i++)R.step(g,.05)},c)
  const hay=await p.waitForSelector('[data-act=seguir]',{timeout:9000}).then(()=>1,()=>0);await w(500)
  await p.keyboard.press('Escape');await w(600);console.log('cap'+c,'resultado visible:',!!hay,'| sale con Esc →',await mapa(p))
  const a=await met();for(let i=0;i<5;i++){await entrar(c);await p.click('[data-act=start]');await w(250);await p.keyboard.press('Escape');await w(350)}const b=await met()
  console.log('   fugas x5',JSON.stringify(a),'→',JSON.stringify(b))}catch(e){console.log('cap'+c,'FALLO',String(e).slice(0,140));break}}
 console.log(errs);await browser.close()})()
