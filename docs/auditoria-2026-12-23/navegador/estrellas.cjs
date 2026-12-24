// E2: las estrellas quedan al terminar cada ronda, sin tocar «¡Seguir!».   node estrellas.cjs <versión|carpeta dist> [chrome|webkit] [vivo]   (CAPS=cap5 juega solo ese; WebKit de escritorio va a 3-9 cuadros por segundo y se le espera más)
// Un robot juega con las reglas reales y el reloj acelerado; los botones se tocan de verdad. El cap. 5 se acomoda junto a la mesa.
// Por capítulo: (A) gana, revancha, pierde y sale con ← sin «¡Seguir!»  (B) gana y toca «¡Seguir!»  (C) termina y sale con ← antes de la tarjeta (desde la pausa E4, Escape no sale en ese momento)
// (en el 5 el festejo no ofrece salida: gana, revancha y ←).
const {open}=require('./lib.cjs')
const [,,ver='saga',engine='chrome',vivo]=process.argv
const robot=async([c,gana])=>{const base=document.baseURI,R=await import(new URL(`saga/${c}-reglas.mjs`,base)),g=window.__g,dt=1/60
 const fin=()=>g.result||g.phase==='fin';let n=0,nx=0,a=0,x0=0,y0=0;const done={}
 while(!fin()&&n++<20000){
  if(gana){
   if(c==='cap1'){const d=g.drops[g.next];if(d&&!done[d.id]&&g.t>=d.start-.1){done[d.id]=1;d.item==='mojado'?R.aim(g,g.x>.5?g.x-.25:g.x+.25):R.targetDrop(g,d.id)}}
   if(c==='cap2'){if(g.phase==='fuego'){if(g.t>=nx&&g.heat<68){R.tapFire(g);nx=g.t+.5}}else for(const k of g.cuts)if(k.state==='parrilla'&&k.p>.95)R.tapCut(g,k.id);if(g.lois.active)R.tapLois(g)}
   if(c==='cap3'){if(g.asking)R.answer(g);if(!g.result&&g.t>=nx){nx=g.t+.6;for(let k=0;k<8;k++){const m=R.missing(g,k);if(m.length){R.place(g,k,m[0]);break}}}}
   if(c==='cap4'){for(const t of R.TWINS)if((g.twins[t].state==='hambre'||g.twins[t].state==='vuela')&&g.twins[t].age>.3)R.tapTwin(g,t);if(g.carne.active)R.tapCarne(g);if(g.pelea.active)R.tapShare(g)}
   if(c==='cap6'){const p=R.currentPiece(g);if(p?.state==='bacha'){a+=8*dt/.5;const r=.35+.4*Math.abs(Math.sin(a*.13)),x=r*Math.cos(a),y=r*Math.sin(a);R.scrub(g,x0,y0,x,y);x0=x;y0=y}else if(p?.state==='espumado')R.rinse(g)}
  }
  if(!fin())R.step(g,dt)}
 return g.result?.stars}
;const mal=[]
;(async()=>{
 const HOOK=[['/saga/mapa.mjs','const session = createSession()','const session = window.__ses = createSession()']]
 const {browser,page:p,errs}=await open({ver,engine,dpr:1,live:vivo?'hook':false,parche:HOOK})
 p.setDefaultTimeout(9000);const w=ms=>p.waitForTimeout(ms),act=a=>`[data-act="${a}"]`,t0=Date.now()
 const ok=(q,v,e)=>{if(JSON.stringify(v)!==JSON.stringify(e))mal.push(`${q}: dio ${JSON.stringify(v)}, se esperaba ${JSON.stringify(e)}`)}
 // en vivo no se expone la sesión: alcanza con lo que muestra el mapa
 const ses=c=>p.evaluate(c=>{const r=window.__ses?.getResult(c);return window.__ses?[r?.stars||0,r?.plays||0]:null},c)
 const mapa=async()=>{await p.waitForSelector('.map-meta',{timeout:8000});return (await p.locator('.map-meta').innerText()).replace(/\s+/g,' ').match(/★ \d+\/18 \d\/6/)?.[0]}
 const entrar=async c=>{await p.locator(`[data-chapter=${c}]`).tap();await w(500);for(let i=0;i<8&&await p.$('.cine-cuadro');i++){await p.keyboard.press('Enter');await w(350)}
  if(c==='cap5'){await p.waitForSelector('#hud:not([hidden])',{timeout:40000});await w(300)}else{await p.locator(act('start')).tap();await w(120)}}
 let total=0,listos=0
 for(const c of (process.env.CAPS||'cap1,cap2,cap3,cap4,cap5,cap6').split(',')){
  const cinco=c==='cap5',volver=()=>p.locator(cinco?'#back-map':act('back')).tap(),otra=()=>p.locator(cinco?'#accept':act('again')).tap()
  const tarjeta=()=>p.waitForSelector(cinco?'#modal:not([hidden])':act('seguir'),{timeout:engine==='webkit'?40000:12000}).then(()=>w(150))
  const jugar=async gana=>{if(!cinco)return p.evaluate(robot,[c,gana])
   if(gana){await p.evaluate(()=>{const s=window.__g;Object.assign(s,{phase:'carry',elapsed:15,route:'atajo',kickTime:3});s.p.x=-2;s.p.z=1.9});await w(200);await p.locator('#action').tap();return 3}
   await p.evaluate(()=>{const s=window.__g;Object.assign(s,{phase:'carry',elapsed:9,kickTime:-1,following:true});s.p.x=s.dog.x+.5;s.p.z=s.dog.z});return 0}
  await entrar(c);ok(c+' robot gana',await jugar(true),3);await tarjeta();await otra();await w(250)
  const peor=await jugar(false);if(!cinco)ok(c+' robot quieto',peor,1);await tarjeta()
  // en 2, 4 y 6 la tarjeta tapa el botón de volver: en el celular se sale pidiendo otra vuelta y tocando ←. En el 5 (E3) la derrota ofrece «Volver al mapa»
  if(!['cap1','cap3','cap5'].includes(c)){await otra();await w(250)}
  if(cinco)await p.locator('#finish-chapter',{hasText:'Volver al mapa'}).tap();else await volver();total+=3;listos++
  ok(c+' A mapa',await mapa(),`★ ${total}/18 ${listos}/6`);const a=await ses(c);if(a)ok(c+' A partidas',a,[3,cinco?1:2])
  await entrar(c);await jugar(true);await tarjeta();await p.locator(cinco?'#finish-chapter':act('seguir')).tap()
  ok(c+' B mapa',await mapa(),`★ ${total}/18 ${listos}/6`);const b=await ses(c);if(b)ok(c+' B partidas',b,[3,cinco?2:3])
  await entrar(c);await jugar(cinco);await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await w(200);if(cinco){await tarjeta();await otra();await w(250);await volver()}else await volver()
  ok(c+' C mapa',await mapa(),`★ ${total}/18 ${listos}/6`);const d=await ses(c);if(d)ok(c+' C partidas',d,[3,cinco?3:4])
 }
 const bonus=!process.env.CAPS&&await p.evaluate(()=>window.__ses?.getContext());if(bonus)ok('bonus',[bonus.carbonSeco,bonus.asadoAPunto,bonus.mesaLista,bonus.mellisFelices],[true,true,true,true])
 console.log(`${mal.length||errs.length?'FALLA':'OK'} ${ver} ${engine}${vivo?' en vivo':''} · mapa final ${await mapa()} · ${((Date.now()-t0)/1000).toFixed(0)} s`);for(const m of mal)console.log('  '+m);if(errs.length)console.log('  consola:',errs.slice(0,8))
 await browser.close();process.exitCode=mal.length||errs.length?1:0
})().catch(e=>{console.error('FALLA',ver,engine,String(e).slice(0,300),mal);process.exit(1)})
