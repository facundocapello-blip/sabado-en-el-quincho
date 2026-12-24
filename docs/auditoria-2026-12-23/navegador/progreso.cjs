// Acelera el reloj con las reglas reales (step) sólo para llegar rápido al resultado; los botones se tocan de verdad.
const {open,shot}=require('./lib.cjs')
const mapa=p=>p.evaluate(()=>document.querySelector('.saga-map').innerText.replace(/\s+/g,' ').match(/★ \d+\/18 \d\/6 listos/)?.[0])
;(async()=>{await Promise.allSettled([
(async()=>{const {browser,page:p,errs}=await open({ver:'astra',dpr:1.5});const w=ms=>p.waitForTimeout(ms);const M=await p.evaluate(async()=>{window.__R=await import('/reglas.mjs')});await p.click('[data-chapter=cap5]');await w(900);for(let i=0;i<4&&await p.$('.cine-cuadro');i++){await p.keyboard.press('Enter');await w(500)}
 await p.waitForSelector('#hud:not([hidden])',{timeout:30000});await w(700)
 // ganar: estado real llevado a carry junto a la mesa con el reloj en 15 s
 const poner=(x,z)=>p.evaluate(([x,z])=>{const s=window.__g;s.phase='carry';s.elapsed=15;s.p.x=x;s.p.z=z;s.route='atajo';s.kickTime=3},[x,z]);await poner(-2,1.9);await w(300);await p.click('#action');await w(3000);await shot(p,'prog5-gana')
 const b1=await p.evaluate(()=>[...document.querySelectorAll('#modal button')].filter(b=>!b.hidden).map(b=>b.innerText));await p.click('#accept');await w(700)
 await p.evaluate(()=>{const s=window.__g;s.phase='carry';s.elapsed=9;s.kickTime=-1;s.p.x=s.dog.x+.5;s.p.z=s.dog.z;s.following=true});await w(3200);await shot(p,'prog5-pierde')
 const b2=await p.evaluate(()=>[...document.querySelectorAll('#modal button')].filter(b=>!b.hidden).map(b=>b.innerText));await p.keyboard.press('Escape');await w(400);const esc=await p.evaluate(()=>!document.querySelector('#modal').hidden);await p.click('#accept');await w(700);await p.click('#back-map');await w(800)
 console.log('cap5',JSON.stringify({traGanar:b1,traPerderRevancha:b2,escCierraTarjeta:!esc,mapa:await mapa(p)}),errs);await browser.close()})(),
...[].map(async c=>{const {browser,page:p,errs}=await open({ver:'astra',dpr:1});const w=ms=>p.waitForTimeout(ms);await p.click(`[data-chapter=cap${c}]`);await w(900);for(let i=0;i<4&&await p.$('.cine-cuadro');i++){await p.keyboard.press('Enter');await w(500)}
 await p.click('[data-act=start]');await w(500);await p.evaluate(async c=>{const R=await import(`/saga/cap${c}-reglas.mjs`);const g=window.__g;for(let i=0;i<900&&!g.result;i++)R.step(g,.05)},c);await p.waitForSelector('[data-act=seguir]',{timeout:15000});await w(900);await p.click('[data-act=back]');await w(700);console.log('cap'+c,'termina y sale con ←:',await mapa(p),errs);await browser.close()})]).then(r=>r.forEach(x=>x.reason&&console.log('FALLO',String(x.reason).slice(0,300))))})()
