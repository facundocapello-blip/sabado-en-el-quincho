// cuenta fuentes de audio reales que arrancan por capítulo, y qué pasa con pestaña oculta / silencio
const {open}=require('./lib.cjs')
const caps=process.argv[2].split(',').map(Number)
;(async()=>{const {browser,ctx,page:p,errs}=await open({ver:'astra',dpr:1});const w=ms=>p.waitForTimeout(ms)
 await ctx.addInitScript(()=>{window.__a={osc:0,buf:0,ctx:[]};const A=window.AudioContext;window.AudioContext=class extends A{constructor(o){super(o);window.__a.ctx.push(this)}};for(const[k,C]of[['osc',OscillatorNode],['buf',AudioBufferSourceNode]]){const s=C.prototype.start;C.prototype.start=function(...x){window.__a[k]++;return s.apply(this,x)}}})
 await p.reload();await p.waitForSelector('[data-chapter=cap1]');const a=()=>p.evaluate(()=>({osc:__a.osc,buf:__a.buf,n:__a.ctx.length,st:__a.ctx[0]?.state}))
 const antes=await a();for(const c of caps){await p.touchscreen.tap(10,300);await p.click(`[data-chapter=cap${c}]`);await w(800);const cineA=await a();for(let i=0;i<4&&await p.$('.cine-cuadro');i++){await p.keyboard.press('Enter');await w(500)}
  if(c!==5)await p.click('[data-act=start]');else await p.waitForSelector('#hud:not([hidden])',{timeout:30000});await w(400);const i0=await a();await w(9000);const i1=await a()
  const quieto={osc:i1.osc-i0.osc,buf:i1.buf-i0.buf}
  await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))});await w(300);const t1=await p.evaluate(()=>__g.t??__g.time);await w(1200);const t2=await p.evaluate(()=>__g.t??__g.time);const oc=await a()
  await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:false,configurable:true});document.dispatchEvent(new Event('visibilitychange'))});await w(700);const t3=await p.evaluate(()=>__g.t??__g.time);const vu=await a()
  console.log('cap'+c,JSON.stringify({antesDelToque:antes.n,sonidos9sSinTocar:quieto,oculta:{reloj:+(t2-t1).toFixed(2),audio:oc.st},vuelve:{reloj:+(t3-t2).toFixed(2),audio:vu.st},contextos:vu.n}))
  if(c===5)await p.click('#back-map').catch(()=>{});else await p.keyboard.press('Escape');await w(500);if(!await p.evaluate(()=>!!document.querySelector('[data-chapter=cap1]')?.offsetParent)){await p.reload();await w(800)}}
 console.log(errs);await browser.close()})().catch(e=>console.log('FALLO',String(e).slice(0,300)))
