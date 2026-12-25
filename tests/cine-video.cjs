// Las cinemáticas en video, en Chrome real: se ven, se leen, se oyen, se silencian y se saltean. Si el video no llega, sale la dibujada.
// node tests/cine-video.cjs [cap…]   (PLAYWRIGHT=ruta si no está instalado acá)
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {abrir}=require('./partida.cjs')

const entrar=async(page,id)=>{await page.locator(`[data-chapter=${id}]`).click();await page.waitForSelector('.cine')}
// Cuenta las voces que arrancan de verdad: las que usan una pista larga.
const escuchar=page=>page.addInitScript(()=>{
  window.__voces=[]
  const f=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...a){if(this.buffer?.duration>5)__voces.push(a[1]||0);return f.apply(this,a)}
})

async function entera(page,errores,id,v){
  await page.reload();await entrar(page,id)
  await page.waitForFunction(()=>document.querySelector('.cine-video')?.currentTime>0,null,{timeout:15000})
  await page.evaluate(()=>{
    const s=document.querySelector('.cine-letra span'),ver=()=>{if(s.textContent)__letras.add(s.textContent)}
    window.__letras=new Set();ver();new MutationObserver(ver).observe(s,{childList:true})
  })
  fs.mkdirSync('local',{recursive:true})
  await page.waitForFunction(t=>document.querySelector('.cine-video')?.currentTime>t,(v.lineas[0].de+v.lineas[0].a)/2)
  await page.screenshot({path:`local/cine-video-${id}.png`})
  const mal=await page.evaluate(()=>{
    const c=s=>document.querySelector(s).getBoundingClientRect(),l=c('.cine-letra'),b=c('.cine-saltear')
    return l.bottom>innerHeight||l.left<0||l.right>innerWidth||(l.left<b.right&&b.left<l.right&&l.top<b.bottom&&b.top<l.bottom)
  })
  assert.equal(mal,false,id+': el texto se sale o pisa «Saltear»')
  await page.waitForSelector('.cine',{state:'detached',timeout:(v.dur+8)*1000})
  assert.deepEqual(await page.evaluate(()=>[...__letras]),v.lineas.map(l=>l.texto),id)
  assert.equal(await page.evaluate(()=>__voces.length),1,id+': la voz arranca una sola vez')
  assert.ok(await page.locator('.saga-stage > *').count(),id+' no abrió el capítulo')
  assert.deepEqual(errores,[]);console.log('ok',id)
}

;(async()=>{
  const {VIDEOS}=await import(pathToFileURL(path.join(__dirname,'../dist/saga/cine-video.mjs')))
  const ids=process.argv.slice(2),{browser,page,errores}=await abrir({ancho:844,alto:390,tactil:true})
  try{
    await escuchar(page)
    for(const id of ids.length?ids:Object.keys(VIDEOS))await entera(page,errores,id,VIDEOS[id])
    // Silencio: corta la voz; al volver sigue por donde va el video.
    await page.reload();await entrar(page,'cap1')
    await page.waitForFunction(()=>__voces.length===1);await page.keyboard.press('m')
    await page.waitForTimeout(600);assert.equal(await page.evaluate(()=>__voces.length),1,'sonó en silencio')
    await page.keyboard.press('m');await page.waitForFunction(()=>__voces.length===2)
    const [t,desde]=await page.evaluate(()=>[document.querySelector('.cine-video').currentTime,__voces[1]])
    assert.ok(desde>.5&&Math.abs(t-desde)<.4,`voz en ${desde}, video en ${t}`)
    // Saltear corta todo y no deja la voz sonando.
    await page.locator('.cine-saltear').tap();assert.equal(await page.locator('.cine').count(),0)
    assert.deepEqual(errores,[]);console.log('ok silencio y saltear')
    // Sin video: la dibujada.
    await page.route('**/*.mp4',r=>r.fulfill({status:404,body:''}))
    await page.reload();await entrar(page,'cap1')
    await page.waitForSelector('.cine-globo',{state:'attached',timeout:15000});assert.equal(await page.locator('.cine-video').count(),0)
    console.log('ok sin video sale la dibujada')
    // Con movimiento reducido, también la dibujada.
    await page.emulateMedia({reducedMotion:'reduce'});await page.reload();await entrar(page,'cap2')
    assert.equal(await page.locator('.cine-video').count(),0);console.log('OK')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
