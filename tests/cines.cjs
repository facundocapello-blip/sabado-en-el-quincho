// Las cinemáticas de Martu en Chrome real: se ven, se saltean, terminan en su capítulo y nunca traban el juego.
// node tests/cines.cjs [escritorio|movil]   (PLAYWRIGHT y CHROME: ver partida.cjs; CAPTURAS=carpeta para guardar fotos)
const assert=require('node:assert/strict'),path=require('node:path')
const {abrir}=require('./partida.cjs')
const movil=process.argv[2]==='movil',opciones=movil?{ancho:844,alto:390,tactil:true}:{}
const CAPS=['cap1','cap2','cap3','cap4','cap5','cap6','cap7']

const tocar=(page,sel)=>movil?page.locator(sel).tap():page.locator(sel).click()
const andando=page=>page.waitForFunction(()=>document.querySelector('.cine video')?.currentTime>.3,null,{timeout:20000})
// El 3D tarda más en armarse que los demás
const enCapitulo=page=>page.waitForSelector('.saga-stage [data-act=start],#hud:not([hidden])',{timeout:40000})

async function entera(id){
  const {browser,page,errores}=await abrir(opciones)
  try{
    await tocar(page,`[data-chapter=${id}]`)
    await andando(page)
    await page.waitForTimeout(3500)
    if(process.env.CAPTURAS)await page.screenshot({path:path.join(process.env.CAPTURAS,`cine-${movil?'movil':'escritorio'}-${id}.png`)})
    const v=await page.evaluate(()=>{const v=document.querySelector('.cine video'),b=document.querySelector('.cine-saltear').getBoundingClientRect()
      return {ancho:v.videoWidth,alto:v.videoHeight,dur:v.duration,muda:v.muted,aviso:document.querySelector('.cine-aviso').checkVisibility(),
        boton:[b.width,b.height],dentro:b.left>=0&&b.top>=0&&b.right<=innerWidth&&b.bottom<=innerHeight,encima:document.elementFromPoint(b.x+b.width/2,b.y+b.height/2).className}})
    assert.deepEqual([v.ancho,v.alto,v.muda,v.aviso,v.dentro,v.encima],[960,540,false,false,true,'cine-saltear'],id)
    assert.ok(v.dur>14&&v.dur<20,`${id} dura ${v.dur}`)
    assert.ok(v.boton.every(n=>n>=44),`${id}: botón chico ${v.boton}`)
    // Termina sola, sin tocar nada, y abre su capítulo
    await page.waitForFunction(()=>!document.querySelector('.cine'),null,{timeout:40000})
    await enCapitulo(page)
    // La segunda vez entra directo
    if(id==='cap5')await tocar(page,'#back-map');else await page.keyboard.press('Escape')
    await page.waitForSelector('.saga-map:not([hidden])')
    await tocar(page,`[data-chapter=${id}]`)
    assert.equal(await page.locator('.cine').count(),0,id+' se repite')
    await enCapitulo(page)
    assert.deepEqual(errores.filter(e=>!e.includes('GPU stall')),[],id)
    console.log('ok',id,`${v.dur.toFixed(1)} s`)
  }finally{await browser.close()}
}

async function bordes(){
  const {browser,page,errores}=await abrir(opciones)
  const alMapa=async()=>{await page.goto('https://quincho.test/?mapa');await page.waitForSelector('[data-chapter=cap2]')}
  try{
    // Saltear con el botón o con el teclado no aprieta el «¡Jugar!» que aparece después
    await tocar(page,'[data-chapter=cap2]');await andando(page);await tocar(page,'.cine-saltear')
    await page.waitForTimeout(500);assert.ok(await page.locator('[data-act=start]').isVisible(),'botón')
    for(const tecla of ['Enter','Space','Escape']){
      await alMapa();await tocar(page,'[data-chapter=cap2]');await page.waitForSelector('.cine');await page.keyboard.press(tecla)
      await page.waitForTimeout(300)
      assert.equal(await page.locator('.cine').count(),0,tecla);assert.ok(await page.locator('[data-act=start]').isVisible(),tecla+' salteó también la tarjeta')
    }
    // Con el juego en silencio, la cinemática también; la M la prende
    await alMapa();await tocar(page,'#map-mute');await tocar(page,'[data-chapter=cap2]');await andando(page)
    assert.equal(await page.$eval('.cine video',v=>v.muted),true);await page.keyboard.press('m')
    assert.equal(await page.$eval('.cine video',v=>v.muted),false)
    // Con el celu parado espera; al girarlo sigue
    await alMapa();await tocar(page,'[data-chapter=cap2]');await andando(page)
    const de=page.viewportSize();await page.setViewportSize({width:de.height,height:de.width})
    await page.waitForFunction(()=>document.querySelector('.cine video').paused)
    await page.waitForTimeout(8000);assert.equal(await page.locator('.cine').count(),1,'parado, no se saltea sola')
    await page.setViewportSize(de);await page.waitForFunction(()=>!document.querySelector('.cine video').paused)
    // Si el navegador pide otro toque, hay un botón para dárselo
    await alMapa()
    await page.evaluate(()=>{const real=HTMLMediaElement.prototype.play;let n=0
      HTMLMediaElement.prototype.play=function(){return n++?real.call(this):Promise.reject(new DOMException('','NotAllowedError'))}})
    await tocar(page,'[data-chapter=cap2]');await tocar(page,'.cine-ver');await andando(page)
    assert.equal(await page.locator('.cine-ver').isVisible(),false)
    assert.deepEqual(errores,[])
    // Sin el video, o con internet trabada, entra igual al capítulo
    await page.route('**/cap3.mp4',r=>r.fulfill({status:404,body:''}))
    await page.route('**/cap4.mp4',()=>{})
    await alMapa();await tocar(page,'[data-chapter=cap3]');await enCapitulo(page)
    await alMapa();const t=Date.now();await tocar(page,'[data-chapter=cap4]');await page.waitForSelector('.cine')
    await page.waitForTimeout(1500);if(process.env.CAPTURAS)await page.screenshot({path:path.join(process.env.CAPTURAS,`cine-${movil?'movil':'escritorio'}-espera.png`)})
    await enCapitulo(page);assert.ok(Date.now()-t<10000,'esperó de más')
    console.log('ok saltear, silencio, giro, otro toque, sin video e internet trabada')
  }finally{await browser.close()}
}

;(async()=>{
  const r=await Promise.allSettled([bordes(),...CAPS.map(entera)])
  for(const x of r)if(x.status==='rejected'){console.error('FALLA',x.reason.stack.slice(0,900));process.exitCode=1}
})()
