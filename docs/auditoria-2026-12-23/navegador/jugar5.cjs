const {open,shot}=require('./lib.cjs')
const [,,ver='astra',q='',W='932',H='430']=process.argv
const pre=`${ver}${q.replace(/\W/g,'')}-j5`+(W!=='932'?'-'+W:'')
;(async()=>{
 const {browser,page,errs}=await open({ver,page:q,w:+W,h:+H,dpr:1.5});const log=[]
 const cdp=await page.context().newCDPSession(page);const w=ms=>page.waitForTimeout(ms)
 const tap=async sel=>{const b=await page.evaluate(s=>{const n=document.querySelector(s);if(!n||n.hidden)return null;const r=n.getBoundingClientRect();return r.width?[r.x+r.width/2,r.y+r.height/2]:null},sel);if(b)await page.touchscreen.tap(...b);return !!b}
 if(await page.waitForSelector('[data-chapter=cap5]',{timeout:8000}).catch(()=>0)){await tap('[data-chapter=cap5]');await w(900);for(let i=0;i<4&&await page.$('.cine-cuadro');i++){await page.keyboard.press('Enter');await w(500)}}
 await page.waitForSelector('#hud:not([hidden])',{timeout:40000});await w(900);await shot(page,pre+'-inicio')
 const est=()=>page.evaluate(()=>{const s=window.__g;return{x:s.p.x,z:s.p.z,f:s.phase,dx:s.dog.x,dz:s.dog.z,fo:s.following,k:s.kichiTriggered,ch:s.cheer,el:s.elapsed,r:s.reason,ro:s.route,kt:s.kickTime}})
 const pad=await page.evaluate(()=>{const r=document.querySelector('#pad').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2,r:r.width*.32}})
 let on=false;const T=(t,p)=>cdp.send('Input.dispatchTouchEvent',{type:t,touchPoints:p})
 const mover=async(X,Z)=>{const a=18*Math.PI/180,c=Math.cos(a),s=Math.sin(a),l=Math.hypot(X,Z)||1;X/=l;Z/=l;const pt={x:pad.x+(X*c-Z*s)*pad.r,y:pad.y+(X*s+Z*c)*pad.r,id:1};if(!on){await T('touchStart',[{x:pad.x,y:pad.y,id:1}]);on=true}await T('touchMove',[pt])}
 const soltar=async()=>{if(on){await T('touchEnd',[]);on=false}}
 const visto={};let n=0,ult=0
 const ir=async(p,tag,fin)=>{const t0=Date.now();for(;;){const s=await est();if(s.f==='lost'||s.f==='won')return s;if(fin&&fin(s))return s;if(Math.hypot(p.x-s.x,p.z-s.z)<.28||Date.now()-t0>12000)return s
   await mover(p.x-s.x,p.z-s.z)
   if(s.fo&&!visto[tag+'l']){visto[tag+'l']=1;await shot(page,`${pre}-${tag}-lois`)}
   if(s.k&&s.ch>.8&&!visto[tag+'k']){visto[tag+'k']=1;await shot(page,`${pre}-${tag}-kichi`)}
   if(Date.now()-ult>2300){ult=Date.now();await shot(page,`${pre}-${tag}-${String(n++).padStart(2,'0')}`)}
   await w(30)}}
 const intento=async(tag,{kick,vuelta})=>{
  for(const p of [{x:5.0,z:2.3},{x:6.35,z:.2},{x:6.28,z:-3.1}])await ir(p,tag)
  await soltar();await tap('#action');await w(250);await shot(page,`${pre}-${tag}-agarra`)
  if(kick){await ir({x:5.4,z:-2.75},tag);await soltar();await tap('#action');await w(180);await shot(page,`${pre}-${tag}-patea`)}
  for(const p of vuelta){const s=await ir(p,tag,s=>s.f==='carry'&&s.z>1.25&&Math.hypot(s.x+2,s.z-1.16)<1.6);if(s.f!=='carry')break}
  await soltar();let s=await est();if(s.f==='carry')await tap('#action');for(const k of [250,700,1500]){await w(k);await shot(page,`${pre}-${tag}-fin${k}`)}
  s=await est();log.push(`${tag}: ${s.f} motivo=${s.r||'-'} ruta=${s.ro||'-'} t=${s.el.toFixed(1)} botones=${await page.evaluate(()=>[...document.querySelectorAll('#modal button')].filter(b=>!b.hidden).map(b=>b.innerText).join('|'))} hudVisible=${await page.evaluate(()=>{const b=document.querySelector('#back-map').getBoundingClientRect();const e=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return !!e?.closest('#back-map')})}`)}
 const E=[{x:6.3,z:-1},{x:5.9,z:2.3},{x:0,z:2.4},{x:-2,z:1.9}],O=[{x:4.4,z:-2.3},{x:-3.5,z:-2.1},{x:-4.8,z:-1.2},{x:-4.9,z:1.8},{x:-2.2,z:1.95}]
 await intento('pierde',{vuelta:E});await tap('#accept');await w(600)
 await intento('gana',{kick:true,vuelta:E});await tap('#accept');await w(600)
 await intento('tele',{vuelta:O})
 await tap('#pause');await w(400);await shot(page,pre+'-pausa')
 console.log(pre,'\n',log.join('\n '),'\n errores',JSON.stringify(errs));await browser.close()
})().catch(e=>{console.error(pre,e);process.exit(1)})
