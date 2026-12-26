// La misma pausa en los siete capítulos, jugada en Chrome real.
// node tests/pausa.cjs [escritorio|movil|reducido] [cap1 cap2 …]   (PLAYWRIGHT y CHROME: ver partida.cjs)
const fs=require('node:fs'),assert=require('node:assert/strict')
const {abrir}=require('./partida.cjs')

const RELOJ={cap1:'.timer',cap2:'.c2-clock',cap3:'.timer',cap4:'.c4-clock',cap6:'.c6-clock',cap7:'.timer'}
const modo=process.argv[2]||'escritorio',movil=modo==='movil'
const pedidos=process.argv.slice(3),capitulos=pedidos.length?pedidos:['cap1','cap2','cap3','cap4','cap5','cap6','cap7']

async function probar(page,cap){
  const dialogo=page.locator('.pausa')
  // Del capítulo 5 se mira el tiempo exacto de la partida, que cuenta para arriba
  const reloj=()=>cap==='cap5'?page.evaluate(()=>String(__s.elapsed)):page.locator(RELOJ[cap]).textContent()
  const boton=act=>page.locator(`[data-act=${act}]`)
  const segundos=async()=>Number((await reloj()).match(/[\d.]+/)[0])
  const sonido=estado=>page.waitForFunction(e=>window.__audios.length&&window.__audios.every(a=>a.state===e),estado,{timeout:3000})
  // Se sostiene la D hasta que un cuadro la vea: con un toque corto, una PC ocupada no arranca el reloj
  const primerPaso=async()=>{
    await page.keyboard.down('KeyD')
    await page.waitForFunction(()=>__s.elapsed>0,null,{timeout:10000})
    await page.keyboard.up('KeyD')
  }
  const quieto=async motivo=>{
    await dialogo.waitFor({state:'visible',timeout:2000}).catch(()=>assert.fail(motivo+': no apareció la pausa'))
    const antes=await reloj()
    await sonido('suspended').catch(()=>assert.fail(motivo+': el sonido no se cortó'))
    await page.waitForTimeout(1500)
    assert.equal(await reloj(),antes,motivo+': el reloj no se mueve')
  }
  const corre=async motivo=>{
    await dialogo.waitFor({state:'hidden',timeout:2000})
    const antes=await segundos()
    await page.waitForTimeout(1500)
    assert.ok(cap==='cap5'?await segundos()>antes:await segundos()<antes,motivo+': el reloj sigue')
    await sonido('running').catch(()=>assert.fail(motivo+': el sonido no volvió'))
  }

  await page.locator(`[data-chapter=${cap}]`).click()
  // La cinemática sale antes del capítulo
  await page.waitForSelector('.cine-saltear,[data-act=start],#hud:not([hidden])',{timeout:30000})
  if(await page.locator('.cine-saltear').count())await page.locator('.cine-saltear').click()
  if(cap==='cap5'){
    // Entra directo a jugar; el reloj arranca con el primer paso
    await page.waitForSelector('#hud:not([hidden])',{timeout:30000})
    await primerPaso()
  }else{
    assert.equal(await boton('pausa').isVisible(),false,'en la presentación no hay nada que pausar')
    await boton('start').click()
  }
  await page.waitForTimeout(1200)

  // Escape pausa y otro Escape sigue
  await page.keyboard.press('Escape')
  await quieto('Escape')
  await page.screenshot({path:`local/pausa-${modo}-${cap}.png`})
  assert.deepEqual(await dialogo.locator('button').allTextContents(),['Seguir','Empezar de nuevo','Mapa'])
  const v=page.viewportSize()
  const todo=await dialogo.boundingBox()
  assert.deepEqual([todo.x,todo.y,todo.width,todo.height],[0,0,v.width,v.height],'la pausa tapa toda la pantalla, sin corrimientos')
  for(const b of await dialogo.locator('button').all()){
    const c=await b.boundingBox()
    assert.ok(c.height>=44&&c.width>=44&&c.x>=0&&c.y>=0&&c.x+c.width<=v.width&&c.y+c.height<=v.height,'botón cómodo y dentro de la pantalla')
  }
  assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Seguir','el foco queda en «Seguir»')
  assert.equal(await page.evaluate(()=>document.querySelector('.saga-stage').getAnimations({subtree:true})
    .filter(a=>a.playState==='running'&&!a.effect.target.closest('.pausa')).length),0,'nada se mueve detrás de la pausa')
  for(let i=0;i<8;i++){
    await page.keyboard.press('Tab')
    assert.ok(await page.evaluate(()=>document.activeElement===document.body||!!document.activeElement.closest('.pausa')),'el teclado no llega al juego de atrás')
  }
  await page.keyboard.press('Escape')
  await corre('Escape otra vez')

  // El botón de la barra y «Seguir». Después, Espacio es del juego y no vuelve a pausar.
  const pausar=await boton('pausa').boundingBox()
  assert.ok(pausar.width>=44&&pausar.height>=44&&pausar.x+pausar.width<=v.width,'botón de pausa cómodo')
  await page.screenshot({path:`local/juego-${modo}-${cap}.png`})
  await boton('pausa').click()
  await quieto('Botón')
  await boton('seguir-pausa').click()
  await page.keyboard.press('Space')
  await corre('«Seguir»')

  // Perder el foco pausa, y volver a la pestaña no arranca solo ni devuelve el sonido
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
  await quieto('Perder el foco')
  const ocultar=si=>page.evaluate(h=>{
    Object.defineProperty(document,'hidden',{configurable:true,get:()=>h})
    document.dispatchEvent(new Event('visibilitychange'))
  },si)
  await page.keyboard.press('Escape')
  await dialogo.waitFor({state:'hidden'})
  await ocultar(true);await ocultar(false)
  await quieto('Cambiar de pestaña')

  // Empezar de nuevo
  const quedaba=await segundos()
  await boton('reiniciar').click()
  await dialogo.waitFor({state:'hidden'})
  if(cap==='cap5'){
    assert.deepEqual(await page.evaluate(()=>[__s.elapsed,__s.phase,__s.p.x]),[0,'walk',-4.85],'Facu vuelve a la salida')
    await primerPaso()
    await page.waitForTimeout(300)
  }else assert.ok(await segundos()>quedaba,'el reloj arranca de nuevo')
  await corre('«Empezar de nuevo»')

  // Mapa: no suma estrellas y el mapa vuelve con sonido
  await page.keyboard.press('Escape')
  await boton('mapa').click()
  await page.locator(`[data-chapter=${cap}]`).waitFor({state:'visible',timeout:2000})
  await sonido('running')
  assert.equal(await page.locator('.map-pin.is-done').count(),0)
  assert.doesNotMatch(await page.locator('.map-panel').innerText(),/★/)
}

;(async()=>{
  fs.mkdirSync('local',{recursive:true})
  const {browser,page,errores}=await abrir({ancho:movil?844:1280,alto:movil?390:720,tactil:movil,reducido:modo==='reducido'})
  let fallas=0
  try{
    // Guarda cada contexto de sonido real para poder mirarle el estado
    await page.addInitScript(()=>{
      window.__audios=[]
      window.AudioContext=class extends AudioContext{constructor(...a){super(...a);window.__audios.push(this)}}
    })
    for(const cap of capitulos){
      await page.goto('https://quincho.test/?mapa')
      await page.locator('[data-chapter=cap1]').waitFor()
      try{await probar(page,cap);console.log('OK',modo,cap)}
      catch(e){fallas++;console.log('FALLA',modo,cap,'·',e.message.split('\n')[0])}
    }
    // Sin placa de video, sacar la foto del 3D deja este aviso del navegador
    assert.deepEqual(errores.filter(e=>!e.includes('GPU stall due to ReadPixels')),[])
  }finally{await browser.close()}
  if(fallas)process.exitCode=1
})().catch(e=>{console.error(e.message);process.exitCode=1})
