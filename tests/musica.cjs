// Música por juego: cada pantalla toca su tema, el bucle no se corta y obedece pausa y silencio.
// Uso: node tests/musica.cjs   (PLAYWRIGHT y CHROME: ver partida.cjs)
const assert=require('node:assert/strict')
const {abrir}=require('./partida.cjs')
;(async()=>{
  const {browser,page,errores}=await abrir()
  const pedidos=[]
  page.on('request',q=>{const m=/musica\/(\w+)\.mp3/.exec(q.url());if(m)pedidos.push(m[1])})
  await page.addInitScript(()=>{
    window.__temas=[]
    const Real=window.AudioContext
    window.AudioContext=class extends Real{
      constructor(...a){super(...a);window.__ctx=this}
      createBufferSource(){
        const s=super.createBufferSource(),start=s.start.bind(s),stop=s.stop.bind(s)
        s.start=(...a)=>{if(s.loop)window.__temas.push({s,dur:s.loopEnd-s.loopStart,total:s.buffer.duration,vivo:true});return start(...a)}
        s.stop=(...a)=>{const t=window.__temas.find(x=>x.s===s);if(t)t.vivo=false;return stop(...a)}
        return s
      }
    }
  })
  const vivos=()=>page.evaluate(()=>window.__temas.filter(t=>t.vivo).map(t=>+t.dur.toFixed(2)))
  const espera=async dur=>{
    await page.waitForFunction(d=>{const v=window.__temas.filter(t=>t.vivo);return v.length===1&&Math.abs(v[0].dur-d)<.02},dur,{timeout:20000})
      .catch(async()=>{throw new Error(`esperaba un tema de ${dur}s; suenan ${JSON.stringify(await vivos())}; pedidos ${pedidos}; errores ${errores}`)})
  }
  await page.goto('https://quincho.test/')
  await page.waitForSelector('[data-chapter="cap1"]')
  await page.waitForTimeout(500)
  assert.deepEqual(pedidos,[],'no descarga música antes del primer gesto')
  await page.click('.portada button')
  await espera(56.95);console.log('portada: con «Jugar» arranca el tema del mapa')
  await page.waitForFunction(()=>!document.querySelector('.portada'))
  if(!await page.locator('[data-chapter="cap7"]').count())await page.click('#map-mode') // con el mapa que se descubre: «Ver todo»
  const DUR={cap1:46.67,cap2:51.43,cap3:45.00,cap4:44.80,cap5:43.64,cap6:49.66,cap7:46.45}
  if(!await page.locator('[data-chapter="cap7"]').count())await page.click('#map-mode') // con el mapa que se descubre: «Ver todo»
  for(const [id,dur] of Object.entries(DUR)){
    await page.click(`[data-chapter="${id}"]`)
    await page.waitForFunction(()=>!document.querySelector('.saga-stage').hidden)
    // La cinemática trae su música: mientras tanto calla la del juego
    await page.waitForFunction(()=>document.querySelector('.cine video')?.currentTime>0,null,{timeout:20000})
    assert.deepEqual(await vivos(),[],id+': la música del juego pisa la cinemática')
    await page.locator('.cine-saltear').click()
    await espera(dur)
    assert.equal(pedidos.at(-1),id)
    if(id==='cap5'){ // el 3D entra directo a jugar
      await page.waitForSelector('#hud:not([hidden])',{timeout:30000})
      await page.click('#back-map')
    }else await page.keyboard.press('Escape')
    await page.waitForFunction(()=>document.querySelector('.saga-stage').hidden)
    await espera(56.95);console.log(`${id}: suena su tema y al salir vuelve el del mapa`)
  }
  // El archivo alcanza para el bucle más el contexto de los dos lados
  assert.ok(await page.evaluate(()=>window.__temas.every(t=>t.total>=t.dur+.45)))
  // Silencio: no arranca ni descarga nada nuevo; al volver el sonido aparece el tema que toca
  await page.click('#map-mute')
  const n=pedidos.length
  await page.click('[data-chapter="cap3"]');await page.waitForTimeout(700)
  assert.equal(pedidos.length,n,'en silencio no descarga')
  await page.click('.saga-stage [aria-label="Activar sonido"]')
  await espera(45.00);console.log('silencio: no descarga, y al activar el sonido suena el tema del juego')
  assert.deepEqual(errores.filter(e=>!e.includes('GPU stall')),[])
  await browser.close()
  console.log('OK')
})().catch(e=>{console.error(e);process.exit(1)})
