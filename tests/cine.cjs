// Las seis cinemáticas en Chrome real: se ven enteras, no pisan textos y abren su capítulo.
// node tests/cine.cjs [escritorio|movil|reducido]   (PLAYWRIGHT=ruta si no está instalado acá)
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {abrir}=require('./partida.cjs')

// Corre en la página: el globo entra en el cuadro y no toca el botón «Saltear».
function globoMal(){
  const g=document.querySelector('.cine-globo')
  if(!g||g.hidden)return ''
  const a=g.getBoundingClientRect(),c=document.querySelector('.cine-cuadro').getBoundingClientRect(),b=document.querySelector('.cine-saltear').getBoundingClientRect()
  if(a.left<c.left||a.right>c.right||a.top<c.top||a.bottom>c.bottom)return 'fuera de cuadro: '+g.textContent
  if(a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom)return 'pisa Saltear: '+g.textContent
  return ''
}

;(async()=>{
  const modo=process.argv[2]||'escritorio',tactil=modo==='movil'
  const {ESCENAS}=await import(pathToFileURL(path.join(__dirname,'../dist/saga/cine-guion.mjs')))
  const {browser,page,errores}=await abrir({sinVideo:true,ancho:tactil?844:1280,alto:tactil?390:720,tactil,reducido:modo==='reducido'})
  fs.mkdirSync('local',{recursive:true})
  const mal=new Set()
  try{
    for(const [id,e] of Object.entries(ESCENAS)){
      await page.locator(`[data-chapter=${id}]`).click()
      await page.waitForSelector('.cine')
      const t0=Date.now()
      let i=0
      // Se anotan en la página: muestrear desde acá pierde globos de 1 s si la PC está cargada.
      await page.evaluate(()=>{
        const s=document.querySelector('.cine-globo span'),ver=()=>{if(s.textContent)window.__globos.add(s.textContent.replaceAll('\u00a0',' '))}
        window.__globos=new Set();ver();new MutationObserver(ver).observe(s,{childList:true})
      })
      while(await page.locator('.cine').count()){
        const t=(Date.now()-t0)/1000
        assert.ok(t<e.dur+12,id+' no termina')
        if(i<e.cuadros.length&&t>e.cuadros[i]+.15)await page.screenshot({path:`local/cine-${modo}-${id}-${i++}.png`})
        const r=await page.evaluate(globoMal).catch(()=>'')
        if(r)mal.add(id+' '+r)
        await page.waitForTimeout(40)
      }
      assert.deepEqual(await page.evaluate(()=>[...window.__globos]),e.lineas.map(l=>l.texto),id)
      assert.ok(await page.locator('.saga-stage > *').count(),id+' no abrió el capítulo')
      // La segunda vez entra directo; para eso se vuelve al mapa.
      await page.waitForTimeout(400)
      await page.locator('[aria-label^="Volver al"]').first().dispatchEvent('click')
      await page.waitForSelector('.saga-map:not([hidden])')
      await page.locator(`[data-chapter=${id}]`).click()
      assert.equal(await page.locator('.cine').count(),0,id+' se repite')
      await page.waitForTimeout(400)
      await page.locator('[aria-label^="Volver al"]').first().dispatchEvent('click')
      await page.waitForSelector('.saga-map:not([hidden])')
      console.log('ok',id)
    }
    assert.deepEqual([...mal],[]);assert.deepEqual(errores,[])
    // Saltear con teclado no aprieta el botón que aparece después.
    await page.reload();await page.locator('[data-chapter=cap2]').click();await page.waitForSelector('.cine')
    await page.keyboard.press('Enter')
    assert.equal(await page.locator('.cine').count(),0)
    assert.equal(await page.locator('[data-act=start]').isVisible(),true,'Enter salteó también la tarjeta')
    console.log('OK',modo)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
