// El mapa que se descubre, en Chrome real: hoja en blanco, avance, guardado, foto final y empezar de nuevo.
// node tests/descubrir.cjs   (CHROME=ruta del navegador; CAPTURAS=carpeta para guardar fotos)
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require(process.env.PLAYWRIGHT||'playwright')
const DIST=path.join(__dirname,'..',process.env.COPIA||'dist'),CAPTURAS=process.env.CAPTURAS
const TIPOS={'.mjs':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.woff2':'font/woff2','.mp3':'audio/mpeg'}
// Capítulos de mentira: acá se prueba el mapa, no los juegos
const FALSO=`export function mountChapter({container,onFinish,onExit}){container.innerHTML='<button id="ganar">Ganar</button><button id="salir">Salir</button>'
container.querySelector('#ganar').onclick=()=>onFinish({stars:2});container.querySelector('#salir').onclick=onExit;return {destroy(){container.replaceChildren()}}}
export const computeCap5Result=()=>({})`

async function abrir(browser,{ancho,alto,tactil=true,reducido=false}){
  const context=await browser.newContext({viewport:{width:ancho,height:alto},hasTouch:tactil,isMobile:tactil,deviceScaleFactor:tactil?2:1,reducedMotion:reducido?'reduce':'no-preference'})
  const page=await context.newPage();page.errores=[]
  page.on('pageerror',e=>page.errores.push(e.message))
  page.on('console',m=>{if(m.type()==='error')page.errores.push(m.text().slice(0,300))})
  await page.route('https://quincho.test/**',route=>{
    const ruta=new URL(route.request().url()).pathname,archivo=path.join(DIST,ruta==='/'?'index.html':ruta)
    if(/\/(cap\d-(compras|asado|mesa|mellis|platos|dibujo)|juego)\.mjs$/.test(ruta))return route.fulfill({contentType:'text/javascript',body:FALSO})
    if(!fs.existsSync(archivo))return route.fulfill({status:404,body:''})
    return route.fulfill({contentType:TIPOS[path.extname(archivo)]||'application/octet-stream',body:fs.readFileSync(archivo)})
  })
  return page
}
const cartel=page=>page.locator('.map-pin.is-recommended').getAttribute('data-chapter')
// Parte de la ilustración que ya está pintada, de 0 a 1
const pintado=page=>page.evaluate(()=>{const c=document.querySelector('.world-paper'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0,t=0;for(let i=3;i<d.length;i+=400){t++;if(d[i]<128)n++}return n/t})
// Lo que hay que tocar entra en la pantalla y no se pisa
const aLaVista=page=>page.evaluate(()=>{
  const caja=q=>[...document.querySelectorAll(q)].map(e=>[q,e.getBoundingClientRect()])
  const l=[...caja('.map-pin.is-recommended'),...caja('.is-recommended .stop-name'),...caja('#map-play-rec'),...caja('.map-meta'),...caja('.map-top .map-stat')],mal=[]
  l.forEach(([a,p],i)=>{
    if(p.left<0||p.top<0||p.right>innerWidth||p.bottom>innerHeight)mal.push('fuera '+a)
    if(p.height<24)mal.push('chico '+a)
    for(const [b,q] of l.slice(i+1))if(!(a.includes('recommended')&&b.includes('recommended'))&&p.left<q.right&&q.left<p.right&&p.top<q.bottom&&q.top<p.bottom)mal.push(a+' x '+b)
  })
  return mal
})

async function recorrer(browser,op){
  const page=await abrir(browser,op),espera=op.reducido?100:2800
  const cine=async()=>{for(let i=0;i<40&&!await page.locator('#ganar').count();i++){await page.keyboard.press('Enter');await page.waitForTimeout(120)}}
  const foto=async n=>CAPTURAS&&(fs.mkdirSync(CAPTURAS,{recursive:true}),await page.screenshot({path:path.join(CAPTURAS,`${op.ancho}-${n}.png`)}))
  await page.goto('https://quincho.test/')
  await page.locator('.portada.lista').waitFor()
  await page.locator('.world-paper').waitFor({state:'attached'})
  if(!op.reducido)assert.equal(await pintado(page),0,'detrás de la portada, la hoja está en blanco')
  await page.locator('.portada button').click()
  await page.locator('.portada').waitFor({state:'detached'})
  if(!op.reducido){await page.waitForTimeout(600);await foto('0-pintando')}
  await page.waitForTimeout(espera)
  let antes=0
  for(let n=1;n<=7;n++){
    assert.equal(await cartel(page),'cap'+n)
    assert.equal(await page.locator('[data-chapter]').count(),n,'sólo se ven los descubiertos')
    const va=await pintado(page);assert.ok(va>antes+.02,`cap${n} pinta algo más (${antes} a ${va})`);antes=va
    assert.deepEqual(await aLaVista(page),[],`cap${n} en ${op.ancho}x${op.alto}`)
    await foto(n)
    if(n===2){
      // Salir sin ganar no avanza, y volver a entrar a la página conserva lo jugado
      await page.locator('#map-play-rec').click();await cine();await page.locator('#salir').click()
      assert.equal(await cartel(page),'cap2')
      await page.reload();await page.locator('.portada button').click();await page.locator('.portada').waitFor({state:'detached'})
      assert.equal(await cartel(page),'cap2','el avance queda guardado')
      // Arrastrar mueve el mapa y no abre nada
      const mirar=()=>page.locator('.world-board').evaluate(e=>e.style.transform),a=await mirar()
      await page.mouse.move(op.ancho*.4,op.alto*.62);await page.mouse.down();await page.mouse.move(op.ancho*.8,op.alto*.62,{steps:5});await page.mouse.up()
      assert.notEqual(await mirar(),a,'se puede arrastrar')
      assert.ok(await page.locator('.saga-stage').isHidden())
      // «Ver todo» abre los siete y se vuelve
      await page.locator('#map-mode').click();assert.equal(await page.locator('[data-chapter]').count(),7)
      await page.locator('#map-mode').click();assert.equal(await page.locator('[data-chapter]').count(),2)
    }
    if(n%2)await page.locator('.map-pin.is-recommended').click();else await page.locator('#map-play-rec').click()
    await cine();await page.locator('#ganar').click()
    // Durante el viaje la cámara queda cerca: nunca se ve de golpe el mapa entero
    if(n<7)for(let i=0;i<4;i++){const z=await page.locator('.world-board').evaluate(e=>new DOMMatrix(getComputedStyle(e).transform).a);assert.ok(Math.abs(z-1.55)<.01,'acercamiento '+z);await page.waitForTimeout(40)}
    if(n===3&&!op.reducido){await page.waitForTimeout(900);await foto('3a4-en-viaje')}
    await page.waitForTimeout(espera)
  }
  assert.equal(await pintado(page),1,'al final está todo pintado')
  assert.match(await page.locator('#map-play-rec').textContent(),/foto/)
  await foto('8-final')
  await page.locator('#map-play-rec').click();await page.waitForTimeout(500)
  assert.ok(await page.locator('.saga-stage').isVisible(),'se abre la postal')
  await page.reload();await page.locator('.portada button').click();await page.locator('.portada').waitFor({state:'detached'})
  await page.locator('#map-restart').click();await page.waitForTimeout(300);await foto('9-de-nuevo')
  await page.locator('#restart-yes').click();await page.waitForTimeout(espera)
  assert.equal(await cartel(page),'cap1');assert.equal(await page.locator('[data-chapter]').count(),1)
  await page.reload();await page.locator('#map-play-rec').waitFor();assert.equal(await cartel(page),'cap1')
  assert.deepEqual(page.errores,[])
  console.log('OK',JSON.stringify(op))
}
;(async()=>{
  const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{channel:'chrome'})
  try{
    await Promise.all([{ancho:844,alto:390},{ancho:667,alto:375,reducido:true},{ancho:740,alto:300,reducido:true},{ancho:1280,alto:720,tactil:false,reducido:true}].map(op=>recorrer(browser,op)))
  }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
