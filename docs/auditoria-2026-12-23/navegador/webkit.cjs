const {open,shot}=require('./lib.cjs')
Promise.allSettled([[1,2,3],[4,6],[5]].map(async set=>{
 const {browser,page:p,errs}=await open({ver:'astra',engine:'webkit',dpr:1.5});const o={};const w=ms=>p.waitForTimeout(ms)
 await p.waitForSelector('[data-chapter=cap1]');if(set[0]===1)await shot(p,'wk-mapa')
 for(const c of set){await p.click(`[data-chapter=cap${c}]`);await w(2500);o['cine'+c]=!!await p.$('.cine-cuadro');if(o['cine'+c])await shot(p,'wk-cine'+c)
  for(let i=0;i<4&&await p.$('.cine-cuadro');i++){await p.keyboard.press('Enter');await w(500)}
  if(c!==5){await p.click('[data-act=start]');await w(3500);await shot(p,'wk-cap'+c);o['t'+c]=await p.evaluate(()=>+window.__g.t.toFixed(2));await p.keyboard.press('Escape')}
  else{await p.waitForSelector('#hud:not([hidden])',{timeout:40000});await w(2500);await shot(p,'wk-cap5');o.c5=await p.evaluate(()=>{const c=document.createElement('canvas');const g=c.getContext('webgl2');return{webgl2:!!g,rend:g&&(g.getExtension('WEBGL_debug_renderer_info')?g.getParameter(37446):'?')}})}
  await w(500)}
 console.log('webkit',set.join(),JSON.stringify(o),errs.length?errs.slice(0,5):'sin errores');await browser.close()})).then(r=>r.forEach(x=>x.reason&&console.log('FALLO',String(x.reason).slice(0,500))))
