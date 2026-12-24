const {open,shot}=require('./lib.cjs')
const ver=process.argv[2]
;(async()=>{await Promise.all([[1,2,3],[4,5,6]].map(async set=>{
 const {browser,page,errs}=await open({ver,live:true,w:932,h:430,dpr:1})
 await page.waitForSelector('[data-chapter=cap1]'); if(set[0]===1)await shot(page,ver+'-mapa')
 for(const n of set){
  await page.click(`[data-chapter=cap${n}]`); await page.waitForSelector('.cine-cuadro',{timeout:15000}).catch(()=>console.log('sin cine',n))
  const t0=Date.now(); for(let k=0;k<9;k++){await page.waitForTimeout(Math.max(0,k*1000+500-(Date.now()-t0)));await shot(page,`${ver}-cine${n}-${k}`)}
  await page.waitForTimeout(900);await shot(page,`${ver}-cine${n}-fin`)
  await page.keyboard.press('Enter'); await page.waitForTimeout(700); await shot(page,`${ver}-intro${n}`)
  if(n===5){await page.waitForSelector('#hud:not([hidden])',{timeout:30000});await page.waitForTimeout(400);await shot(page,`${ver}-intro5`);await page.click('#back-map')}
  else await page.keyboard.press('Escape')
  await page.waitForSelector('[data-chapter=cap1]')
 }
 console.log(ver,set.join(),'errores:',JSON.stringify(errs)); await browser.close()}))})().catch(e=>{console.error(e);process.exit(1)})
