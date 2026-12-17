// Las seis transiciones en Chrome real: globos sin solapes, ¡Jugar! sobre el remate y entrada al capítulo.
// node tests/cine.cjs [escritorio|movil|reducido]   (PLAYWRIGHT=ruta si no está instalado acá)
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {abrir}=require('./partida.cjs')

// Corre en la página: el globo entra en el cuadro y no toca Saltear ni ¡Jugar!.
function uiMal(){
  const c=document.querySelector('.cine-cuadro').getBoundingClientRect()
  const g=document.querySelector('.cine-globo')
  const s=document.querySelector('.cine-saltear')
  const j=document.querySelector('.cine-jugar')
  const pisa=(a,b)=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom
  if(g&&!g.hidden){
    const a=g.getBoundingClientRect()
    if(a.left<c.left||a.right>c.right||a.top<c.top||a.bottom>c.bottom)return 'globo fuera de cuadro: '+g.textContent
    if(s&&!s.hidden&&pisa(a,s.getBoundingClientRect()))return 'globo pisa Saltear: '+g.textContent
    if(j&&!j.hidden&&pisa(a,j.getBoundingClientRect()))return 'globo pisa ¡Jugar!: '+g.textContent
  }
  if(j&&!j.hidden){
    const a=j.getBoundingClientRect()
    if(a.left<c.left||a.right>c.right||a.top<c.top||a.bottom>c.bottom)return '¡Jugar! fuera de cuadro'
    // Margen reservado «Privado» inferior derecho (165x56 px)
    const priv={left:window.innerWidth-165,right:window.innerWidth,top:window.innerHeight-56,bottom:window.innerHeight}
    if(pisa(a,priv))return '¡Jugar! invade zona Privado'
  }
  return ''
}

;(async()=>{
  const modo=process.argv[2]||'escritorio',tactil=modo==='movil'
  const {ESCENAS}=await import(pathToFileURL(path.join(__dirname,'../dist/saga/cine-guion.mjs')))
  const {browser,page,errores}=await abrir({ancho:tactil?844:1280,alto:tactil?390:720,tactil,reducido:modo==='reducido'})
  fs.mkdirSync('local',{recursive:true})
  const mal=new Set()
  try{
    for(const [id,e] of Object.entries(ESCENAS)){
      await page.locator(`[data-chapter=${id}]`).click()
      await page.waitForSelector('.cine')
      const t0=Date.now()
      let i=0
      await page.evaluate(()=>{
        const s=document.querySelector('.cine-globo span'),ver=()=>{if(s.textContent)window.__globos.add(s.textContent.replaceAll('\u00a0',' '))}
        window.__globos=new Set();ver();new MutationObserver(ver).observe(s,{childList:true})
      })
      while(true){
        const t=(Date.now()-t0)/1000
        assert.ok(t<e.dur+10,id+' no muestra ¡Jugar!')
        if(i<e.cuadros.length&&t>e.cuadros[i]+.15)await page.screenshot({path:`local/cine-astra-${modo}-${id}-${i++}.png`})
        const r=await page.evaluate(uiMal).catch(()=>'')
        if(r)mal.add(id+' '+r)
        const jugarVisible=await page.locator('.cine-jugar:not([hidden])').count()
        if(jugarVisible&&t>=e.dur+.2){
          await page.screenshot({path:`local/cine-astra-${modo}-${id}-remate.png`})
          break
        }
        await page.waitForTimeout(40)
      }
      assert.deepEqual(await page.evaluate(()=>[...window.__globos]),e.lineas.map(l=>l.texto),id)
      // Clic en ¡Jugar! sobre el remate abre el capítulo.
      await page.locator('.cine-jugar').click()
      assert.equal(await page.locator('.cine').count(),0,id+' no cerró al tocar ¡Jugar!')
      assert.ok(await page.locator('.saga-stage > *').count(),id+' no abrió el capítulo')
      // La segunda vez entra directo sin repetir la cinemática.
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
