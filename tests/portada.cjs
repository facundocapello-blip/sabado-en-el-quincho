// Portada en un navegador real: la familia completa, «Jugar» lleva al mapa con sonido, y ?mapa la saltea.
// CHROME=ruta node tests/portada.cjs   (PLAYWRIGHT=ruta si no está instalado acá)
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require(process.env.PLAYWRIGHT||'playwright')
const DIST=path.join(__dirname,'..','dist')
const TIPOS={'.mjs':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.woff2':'font/woff2','.mp4':'video/mp4'}
const FAMILIA=['cepi','ema','facu','kichi','lale','lois','luisa','martu','mery','valen','zelois']

async function abrir(browser,{ancho,alto,demora=0,reducido=false}){
  const page=await browser.newPage({viewport:{width:ancho,height:alto},hasTouch:true,reducedMotion:reducido?'reduce':'no-preference'})
  page.errores=[]
  page.on('pageerror',e=>page.errores.push(e.message))
  page.on('console',m=>{if(m.type()==='error')page.errores.push(m.text())})
  await page.addInitScript(()=>{window.__audios=[];window.AudioContext=class extends AudioContext{constructor(...a){super(...a);window.__audios.push(this)}}})
  await page.route('https://quincho.test/**',async route=>{
    const ruta=new URL(route.request().url()).pathname,archivo=path.join(DIST,ruta==='/'?'index.html':ruta)
    if(demora&&ruta==='/saga/mapa.mjs')await new Promise(r=>setTimeout(r,demora))
    if(!fs.existsSync(archivo))return route.fulfill({status:404,body:''})
    return route.fulfill({contentType:TIPOS[path.extname(archivo)]||'application/octet-stream',body:fs.readFileSync(archivo)})
  })
  return page
}

async function probar(browser,op){
  const page=await abrir(browser,op),{ancho,alto}=op
  await page.goto('https://quincho.test/')
  await page.locator('.portada.lista').waitFor()
  assert.deepEqual(await page.$$eval('.persona',l=>l.map(i=>i.classList[1]).sort()),FAMILIA,'están los once')
  assert.equal(await page.$$eval('.portada img',l=>l.filter(i=>!i.naturalWidth).length),0,'cargan todos los dibujos')
  // Las caras (el centro de cada figura) y el título entran en la pantalla
  const cajas=await page.$$eval('.persona,.portada h1',l=>l.map(i=>{const c=i.getBoundingClientRect();return [i.className,c.left+c.width*.3,c.right-c.width*.3,c.top]}))
  for(const [n,a,b,t] of cajas)assert.ok(a>=0&&b<=ancho&&t>=-1,`${n} queda dentro de ${ancho}x${alto}`)
  const b=await page.locator('.portada button').boundingBox()
  assert.ok(b.height>=44&&b.y+b.height<=alto,'botón cómodo y dentro de la pantalla')
  assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Jugar','con Enter alcanza')
  if(process.env.CAPTURAS){await page.waitForTimeout(3000);await page.screenshot({path:path.join(process.env.CAPTURAS,`portada-${ancho}.png`)})}
  if(op.tecla)await page.keyboard.press('Enter')
  else await page.locator('.portada button').tap()
  await page.locator('.portada').waitFor({state:'detached',timeout:op.demora?8000:2000})
  assert.ok(await page.locator('#map-play-rec').isVisible(),'queda el mapa')
  if(!op.demora)assert.ok(await page.waitForFunction(()=>__audios.some(a=>a.state==='running'),null,{timeout:3000}),'el sonido arranca')
  await page.locator('[data-chapter=cap1]').click()
  await page.locator('.saga-stage:not([hidden])').waitFor()
  assert.deepEqual(page.errores,[])
  await page.close()
  console.log('OK',JSON.stringify(op))
}

;(async()=>{
  const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{channel:'chrome'})
  try{
    const r=await Promise.allSettled([
      probar(browser,{ancho:1280,alto:720,tecla:true}),
      probar(browser,{ancho:844,alto:390}),
      probar(browser,{ancho:667,alto:375,reducido:true}),
      probar(browser,{ancho:1024,alto:768,demora:2500}),
      (async()=>{const p=await abrir(browser,{ancho:844,alto:390});await p.goto('https://quincho.test/?mapa');await p.locator('#map-play-rec').click({trial:true});assert.equal(await p.locator('.portada').count(),0);console.log('OK ?mapa')})(),
    ])
    for(const x of r)if(x.status==='rejected'){console.error('FALLA',x.reason.message.slice(0,600));process.exitCode=1}
  }finally{await browser.close()}
})()
