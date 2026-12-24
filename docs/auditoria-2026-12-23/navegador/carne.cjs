// Juega la parrilla con toques y cuenta, cuadro a cuadro, si cada corte dado vuelta se dibuja.
// Uso: node carne.cjs '[["saga","chrome",false,true]]'  → versión, navegador, movimiento reducido, en vivo
const {open,shot}=require('./lib.cjs')
async function una([ver,engine,reduced,live]){const id=(live?'vivo-':'')+ver+'-'+engine+(reduced?'-reducido':'');const {browser,ctx,page:p,errs}=await open({ver,engine,reduced,live:live?'hook':false,dpr:1})
 await ctx.addInitScript(()=>{const d=CanvasRenderingContext2D.prototype.drawImage;let vistos=new Set();window.__r={};CanvasRenderingContext2D.prototype.drawImage=function(i,...a){if(i.src)vistos.add(i.src.split('/').pop().split('_')[0]);return d.call(this,i,...a)}
  const f=()=>{const g=window.__g;if(g?.phase==='parrilla'&&vistos.size)for(const c of g.cuts)if(c.state==='parrilla'&&c.side===2){const r=__r[c.id]??={cuadros:0,sinDibujar:0};r.cuadros++;if(!vistos.has(c.id))r.sinDibujar++}vistos=new Set();requestAnimationFrame(f)};requestAnimationFrame(f)})
 await p.reload();await p.waitForSelector('[data-chapter=cap2]');await p.click('[data-chapter=cap2]');await p.waitForTimeout(700);for(let i=0;i<4&&await p.$('.cine-cuadro');i++){await p.keyboard.press('Enter');await p.waitForTimeout(400)}
 await p.click('[data-act=start]');const t0=Date.now();let foto=0;const cuadros=[]
 while(Date.now()-t0<75000){const s=await p.evaluate(()=>{const g=window.__g;return g&&{f:g.phase,h:g.heat,l:g.lois?.active,t:g.t,c:g.cuts.map(c=>({id:c.id,st:c.state,p:c.p,side:c.side,fa:c.flippedAt})),r:!!g.result}});if(!s)break;if(s.r)break
  if(await p.evaluate(()=>Object.keys(__r).length===__g.cuts.length&&Object.values(__r).every(r=>r.cuadros>=90)))break // ya se vieron todos los cortes dados vuelta
  if(s.f==='fuego'){if(s.h<58)await p.tap('[data-act=fan]',{timeout:1500}).catch(()=>{});await p.waitForTimeout(330);continue}
  if(s.l)await p.tap('[data-act=lois]',{timeout:1500}).catch(()=>{})
  for(const c of s.c)if(c.st==='parrilla'&&c.p>=.88&&!(c.id==='chorizo'&&c.side===2&&s.t-c.fa<3.6))await p.tap(`[data-act=cut-${c.id}]`,{timeout:1500}).catch(()=>{})
  const ch=s.c.find(c=>c.id==='chorizo');if(ch?.side===2&&ch.st==='parrilla')for(const m of [.2,1.2,3.5])if(s.t-ch.fa>=m&&!cuadros.includes(m)){cuadros.push(m);await shot(p,`fix-${id}-${m}`)}
  await p.waitForTimeout(60)}
 await p.waitForTimeout(700);await shot(p,`fix-${id}-fin`)
 console.log(id,JSON.stringify(await p.evaluate(()=>({cortes:__r,estrellas:__g.result?.stars}))),'fotos',cuadros.join(),errs.length?errs.slice(0,3):'sin errores');await browser.close()}
Promise.allSettled(JSON.parse(process.argv[2]).map(una)).then(r=>r.forEach(x=>x.reason&&console.log('FALLO',String(x.reason).slice(0,250))))
