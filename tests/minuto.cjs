// Escena de las mellis del modo corto en Chrome real.
// node tests/minuto.cjs [escritorio|movil|safari|reducido]   (PLAYWRIGHT=ruta si no está instalado acá)
const fs=require('node:fs'),assert=require('node:assert/strict')
const {abrir}=require('./partida.cjs')
const MODOS={escritorio:[1280,720],movil:[844,390],safari:[844,330],reducido:[1280,720]}

;(async()=>{
const modo=process.argv[2]||'escritorio',[ancho,alto]=MODOS[modo],tactil=modo==='movil'||modo==='safari'
const {browser,page,errores}=await abrir({ancho,alto,tactil,reducido:modo==='reducido'})
fs.mkdirSync('local',{recursive:true})
const foto=n=>page.screenshot({path:`local/minuto-${modo}-${n}.png`})
const tocar=sel=>tactil?page.locator(sel).tap():page.locator(sel).click()
const estado=()=>page.evaluate(()=>{const s=__minuto.estado();return {fase:s.fase,edad:s.edad,indice:s.indice,errores:s.errores,t:s.t,manchas:{...s.manchas}}})
const fase=(f,ms=15000)=>page.waitForFunction(f=>__minuto.estado()?.fase===f,f,{timeout:ms})
// Juega mirando, con toques de puntero de verdad sobre la escena, hasta la fase pedida.
const jugar=(hasta='fin')=>page.evaluate(hasta=>new Promise((ok,mal)=>{
  const t0=performance.now(),raiz=document.querySelector('.mm')
  const paso=()=>{
    const s=__minuto.estado()
    if(s.fase===hasta)return ok()
    if(performance.now()-t0>45000)return mal(new Error('no terminó: '+s.fase))
    const pos=-Math.cos(s.giro*2*Math.PI),lado=s.quien==='ema'?-1:1
    if((s.fase==='bocado'&&pos*lado>.85)||(s.fase==='compartir'&&Math.abs(pos)<.2))
      raiz.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,clientX:innerWidth/2,clientY:innerHeight/2}))
    requestAnimationFrame(paso)
  };paso()
}),hasta)
try{
  await page.goto('https://quincho.test/minuto/index.html?prueba&semilla=7')
  await page.waitForSelector('.mm [data-act=jugar]:not([disabled])')
  errores.length=0
  await foto('0-inicio')

  // 1. Partida mirando: muestra, aviso, boca abierta, acierto y beso, sin un solo error.
  await tocar('[data-act=jugar]')
  assert.equal((await estado()).fase,'muestra')
  await page.waitForFunction(()=>__minuto.estado().edad>.8);await foto('1-muestra')
  await fase('aviso');await page.waitForTimeout(200);await foto('2-aviso')
  await fase('bocado');await page.waitForTimeout(120);await foto('3-boca')
  // Nada importante queda afuera ni tapado por la pausa.
  const cajas=await page.evaluate(()=>{
    const c=s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}
    return {cuchara:c('.mm-cuchara'),ema:c('.mm-silla--ema'),valen:c('.mm-silla--valen'),lois:c('.mm-lois'),aro:c('.mm-aro'),pausa:c('[data-act=pausa]'),w:innerWidth,h:innerHeight}
  })
  for(const n of ['cuchara','ema','valen','lois','aro','pausa']){
    const [x0,y0,x1,y1]=cajas[n]
    assert.ok(x0>=0&&y0>=0&&x1<=cajas.w+1&&y1<=cajas.h+1,`${n} afuera: ${cajas[n]}`)
    if(n!=='pausa'){const p=cajas.pausa;assert.ok(x1<=p[0]||x0>=p[2]||y1<=p[1]||y0>=p[3],`${n} tapa la pausa`)}
  }
  const p=cajas.pausa;assert.ok(p[2]-p[0]>=44&&p[3]-p[1]>=44,'pausa de 44 px')
  await jugar('compartir');await foto('4-compartir')
  await jugar('remate');await page.waitForTimeout(800);await foto('5-beso')
  await fase('fin')
  assert.equal((await estado()).errores,0,'jugada mirando, sin errores')
  await page.waitForSelector('[data-act=otra]');await page.waitForTimeout(450);await foto('6-fin-bien')
  const nodos=await page.evaluate(()=>document.querySelectorAll('*').length)

  // 2. Toque real en el medio de la pantalla y dos dedos juntos: un solo resultado.
  await tocar('[data-act=otra]')
  assert.equal((await estado()).fase,'aviso','la revancha arranca sin muestra')
  await fase('bocado')
  await page.waitForFunction(()=>{const s=__minuto.estado();return Math.abs(Math.cos(s.giro*2*Math.PI))<.35})
  if(tactil){
    const cdp=await page.context().newCDPSession(page)
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:ancho*.3,y:alto*.5,id:1},{x:ancho*.6,y:alto*.6,id:2}]})
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }else await page.mouse.click(ancho/2,alto/2)
  let s=await estado();assert.deepEqual([s.fase,s.errores],['reaccion',1],'un toque mal, un error')
  await page.waitForTimeout(380);await foto('7-pure')

  // 3. La pausa congela el bocado exacto; tocar pausa no cuenta como jugada.
  await fase('bocado');await tocar('[data-act=pausa]')
  const antes=await estado();await page.waitForSelector('[data-act=seguir]');await foto('8-pausa')
  await page.waitForTimeout(350);assert.deepEqual(await estado(),antes,'en pausa no pasa el tiempo')
  assert.equal(antes.errores,1)
  await tocar('[data-act=seguir]')
  assert.equal((await estado()).errores,1,'seguir no cuenta como jugada')
  // Girar el teléfono o irse de la app también frena.
  await page.setViewportSize({width:390,height:844})
  await page.waitForSelector('[data-act=seguir]',{state:'attached'});await page.waitForTimeout(120)
  const girado=await estado();await page.waitForTimeout(250);assert.deepEqual(await estado(),girado,'vertical: congelado')
  assert.ok(await page.locator('.mm-girar').isVisible(),'aviso de girar')
  await page.setViewportSize({width:ancho,height:alto});await tocar('[data-act=seguir]')

  // 4. Sin tocar más: termina igual y Lois queda redondo.
  await fase('fin',40000);s=await estado()
  assert.equal(s.errores,7);await page.waitForTimeout(700);await foto('9-fin-mal')
  assert.ok(await page.locator('.mm-lois img[data-panza="3"].on').count(),'panza al máximo')

  // 5. Revanchas y desmontar: sin restos.
  for(let i=0;i<5;i++){await tocar('[data-act=otra]');await fase('aviso');await page.evaluate(()=>__minuto.saltar());await page.waitForSelector('[data-act=otra]')}
  // Terminado el vuelo de los corazones, la página queda como después de la primera partida.
  await page.waitForFunction(()=>!document.querySelector('.mm-beso,.mm-suelto,.mm-onda'),null,{timeout:5000})
  assert.ok(await page.evaluate(()=>document.querySelectorAll('*').length)<=nodos,'sin nodos acumulados')
  if(!tactil){
    await tocar('[data-act=otra]');await fase('bocado');await page.keyboard.press('Space')
    assert.equal((await estado()).fase,'reaccion','Espacio juega')
    await page.keyboard.press('Escape');await page.waitForSelector('[data-act=seguir]')
  }
  await page.evaluate(()=>__minuto.destroy())
  assert.equal(await page.locator('.mm').count(),0)
  assert.deepEqual(errores,[],'consola limpia')
  console.log('OK',modo)
}catch(e){await foto('error').catch(()=>{});console.error('FALLA',modo,e.message,errores);process.exitCode=1}
finally{await browser.close()}
})()
