// uso: node jugar.cjs <ver> <cap> [w h] ; juega con toques reales, captura y prueba revancha
const {open,shot}=require('./lib.cjs')
const [,,ver='astra',cap='cap1',W='932',H='430']=process.argv
const pre=`${ver}-j${cap.slice(3)}`+(W!=='932'?'-'+W:'')
const log=[]
;(async()=>{
 const {browser,page,errs}=await open({ver,w:+W,h:+H,dpr:1.5})
 const cdp=await page.context().newCDPSession(page)
 const G=f=>page.evaluate(f).catch(()=>null)
 const tap=async sel=>{const b=await page.evaluate(s=>{const n=typeof s==='string'?document.querySelector(s):null;if(!n||n.hidden||n.disabled)return null;const r=n.getBoundingClientRect();return r.width?[r.x+r.width/2,r.y+r.height/2]:null},sel);if(!b)return false;await page.touchscreen.tap(b[0],b[1]);return true}
 const T=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y])=>({x,y,id:1}))})
 const w=ms=>page.waitForTimeout(ms)
 await page.waitForSelector('[data-chapter=cap1]');await tap(`[data-chapter=${cap}]`)
 await w(900);for(let i=0;i<4&&await page.$('.cine-cuadro');i++){await page.keyboard.press('Enter');await w(500)}
 const act=a=>`[data-act="${a}"]`
 let nshot=0;const cada=async(ms,tag,st)=>{const now=Date.now();if(!st.last||now-st.last>=ms){st.last=now;await shot(page,`${pre}-${tag}-${String(nshot++).padStart(2,'0')}`)}}
 if(cap!=='cap5'){await page.waitForSelector(act('start'));await w(500);await shot(page,pre+'-0inicio');await tap(act('start'))}
 const jugar={
 async cap1(modo){const st={};let last=-1;for(;;){const s=await G(()=>{const g=window.__g;if(!g)return null;const d=g.drops[g.next];return{t:g.t,fin:!!g.result,r:g.result,id:g.next,item:d?.item,start:d?.start,x:g.x,tr:g.traps,c:g.caught}});if(!s)continue;if(s.fin)return s.r
   await cada(modo==='mal'?4000:2600,modo,st)
   if(modo!=='mal'&&s.id!==last&&s.t>s.start-.1){last=s.id;if(s.item==='mojado')await page.evaluate(()=>0).then(async()=>{const b=await (await page.$('.board')).boundingBox();await page.touchscreen.tap(b.x+b.width*(s.x>.5?s.x-.3:s.x+.3),b.y+b.height*.86)});else await tap(act('catch-'+s.item))}
   if(modo==='mal'&&s.id!==last&&s.item==='mojado'&&s.t>s.start){last=s.id;await tap(act('catch-mojado'))}
   await w(60)}},
 async cap2(modo){const st={};let nf=0;for(;;){const s=await G(()=>{const g=window.__g;return g&&{t:g.t,ph:g.phase,heat:g.heat,cuts:g.cuts.map(c=>[c.id,c.state,c.p]),l:g.lois.active,lp:g.lois.progress,r:g.result}});if(!s)continue;if(s.ph==='fin')return s.r
   await cada(2700,modo,st)
   if(modo==='mal'){if(s.ph==='fuego'&&s.t<8){await tap(act('fan'))}await w(90);continue}
   if(s.ph==='fuego'){if(s.heat<64&&s.t>nf){await tap(act('fan'));nf=s.t+.42}}
   else for(const[id,e,p]of s.cuts)if(e==='parrilla'&&p>.86)await tap(act('cut-'+id))
   if(s.l&&s.lp>.35){if(!st.lois){st.lois=1;await shot(page,pre+'-lois')}await tap(act('lois'))}
   await w(50)}},
 async cap3(modo){const st={};let k=0,nx=0;for(;;){const s=await G(()=>{const g=window.__g;return g&&{t:g.t,r:g.result,ask:g.asking,pl:g.placed.map(a=>a.slice()),pc:g.pieces}});if(!s)continue;if(s.r)return s.r
   await cada(2200,modo,st)
   if(modo==='mal'){if(s.t>k*3){k++;await tap(act('place-'+(k%6)));await tap(act('place-'+(k%6)))}await w(120);continue}
   if(s.ask){if(!st.a){st.a=1;await w(350);await shot(page,pre+'-pregunta')}await tap(act('ze'));await w(250);await shot(page,pre+'-respuesta')}
   if(s.t>nx){nx=s.t+.8;const all=[['plato','vaso'],['plato','vaso'],['plato','vaso'],['plato','vaso'],['plato','vaso'],['plato','vaso'],['ensaladera'],['panera']];for(const it of['plato','vaso','ensaladera','panera']){const i=all.findIndex((l,j)=>l.includes(it)&&!s.pl[j].includes(it));if(i>=0){await tap(act('tray-'+it));await w(60);await tap(act('place-'+i));break}}}
   await w(80)}},
 async cap4(modo){const st={},vis={};let nm=0;for(;;){const s=await G(()=>{const g=window.__g;return g&&{t:g.t,ph:g.phase,e:g.twins.ema.state,v:g.twins.valen.state,ea:g.twins.ema.age,va:g.twins.valen.age,c:g.carne.active,cp:g.carne.progress,p:g.pelea.active,pa:g.pelea.age,r:g.result,z:g.zone}});if(!s)continue;if(s.ph==='fin')return s.r
   await cada(2700,modo,st)
   if(modo==='mal'){if(s.c&&s.cp>.8&&!vis.c){vis.c=1;await shot(page,pre+'-carnellega')}if(s.z==='cabron'&&!vis.z){vis.z=1;await w(300);await shot(page,pre+'-cabron')}await w(120);continue}
   if(modo==='mash'){await tap(act('twin-ema'));await tap(act('twin-valen'));await tap(act('luisa'));await tap(act('share'));await w(350);continue}
   for(const[id,e,a]of[['ema',s.e,s.ea],['valen',s.v,s.va]]){if(['hambre','vuela'].includes(e)&&a>.45){if(!vis[e]){vis[e]=1;await shot(page,pre+'-'+e)}await tap(act((e==='vuela'?'vaso-':'twin-')+id))||await tap(act('twin-'+id));if(!vis['r'+e]){vis['r'+e]=1;await w(260);await shot(page,pre+'-'+e+'-ok')}}}
   if(s.c&&s.cp>.35){if(!vis.carne){vis.carne=1;await shot(page,pre+'-carne')}await tap(act('luisa'))||await tap(act('carne'))}
   if(s.p&&s.pa>.6){if(!vis.p){vis.p=1;await shot(page,pre+'-pelea')}await tap(act('share'));if(!vis.b){vis.b=1;await w(500);await shot(page,pre+'-beso')}}
   await w(50)}},
 async cap6(modo){const st={};let a=0,down=false;for(;;){const s=await G(()=>{const g=window.__g;return g&&{t:g.t,ph:g.phase,st:g.pieces[g.idx]?.state,id:g.pieces[g.idx]?.id,r:g.result}});if(!s)continue;if(s.ph==='fin'){if(down)await T('touchEnd',[]);return s.r}
   await cada(2300,modo,st)
   if(modo==='mal'){await tap(act('rinse'));await w(700);continue}
   const b=await (await page.$('.c6-board, .board')).boundingBox();const cx=b.x+b.width*.36,cy=b.y+b.height*.72
   if(s.st==='bacha'){if(!down){await T('touchStart',[[cx,cy]]);down=true}for(let i=0;i<5;i++){a+=.55;const r=b.width*(.025+.05*Math.abs(Math.sin(a*.17)));await T('touchMove',[[cx+r*Math.cos(a),cy+r*.8*Math.sin(a)]]);await w(16)}}
   else if(s.st==='espumado'){if(!down){await T('touchStart',[[cx,cy]]);down=true}for(let i=1;i<=8;i++){await T('touchMove',[[cx+b.width*.3*i/8,cy]]);await w(22);if(i===5&&!st.ar){st.ar=1;await shot(page,pre+'-arrastre')}}await T('touchEnd',[]);down=false}
   else{if(down){await T('touchEnd',[]);down=false}await w(120)}}}}
 const res=async(modo)=>{const r=await jugar[cap](modo);await w(1700);await shot(page,`${pre}-fin-${modo}`);log.push([modo,JSON.stringify(r).slice(0,420)]);return r}
 if(cap!=='cap5'){await res('bien');await tap(act('again'));await w(900);await res('mal');
  if(cap==='cap4'){await tap(act('again'));await w(900);await res('mash')}
  await tap(act('seguir'));await w(1200);await shot(page,pre+'-mapa-despues')
  log.push(['mapa',await page.evaluate(()=>document.querySelector('.saga-map')?.innerText.replace(/\s+/g,' ').slice(0,700))])}
 console.log(pre,'\n',log.map(l=>l.join(': ')).join('\n '),'\n errores:',JSON.stringify(errs));await browser.close()
})().catch(e=>{console.error(pre,e);process.exit(1)})
