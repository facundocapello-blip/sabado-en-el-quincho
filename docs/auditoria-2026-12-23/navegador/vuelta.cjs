const {open,shot}=require('./lib.cjs')
;(async()=>{const r=await Promise.allSettled([['astra','chrome',0],['astra','chrome',1],['astra','webkit',0]].map(async([ver,engine,px])=>{const reduced=false,parche=px?[['/saga/cap2-asado.mjs','v.topP = e.p','v.topP = e.p ?? c.p']]:[],id=ver+'-'+engine+(px?'-hipotesis':'')
 const {browser,page,errs}=await open({ver,engine,reduced,parche,dpr:1})
 await page.waitForSelector('[data-chapter=cap2]');await page.click('[data-chapter=cap2]');await page.waitForTimeout(900)
 for(let i=0;i<4&&await page.$('.cine-cuadro');i++){await page.keyboard.press('Enter');await page.waitForTimeout(500)}
 await page.click('[data-act=start]')
 await page.waitForFunction(()=>window.__g?.phase==='parrilla'&&window.__g.cuts[0].p>.86,null,{timeout:40000,polling:50})
 await shot(page,'vuelta-'+id+'-antes')
 const b=await (await page.$('[data-act=cut-chorizo]')).boundingBox();await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)
 const o=[];let prev=0;for(const t of [180,1200,3500]){await page.waitForTimeout(t-prev);prev=t;await shot(page,`vuelta-${id}-${t}`);o.push(await page.evaluate(()=>{const c=window.__g.cuts[0];return [c.side,c.state,+c.p.toFixed(2)]}))}
 console.log(id,JSON.stringify(o),errs.length?errs.slice(0,3):'sin errores');await browser.close()}));for(const x of r)if(x.reason)console.log('FALLO',String(x.reason).slice(0,300))})()
