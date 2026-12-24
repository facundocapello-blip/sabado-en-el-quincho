// Cap. 7 en Chrome real, dibujando de verdad: mapa → cuatro dibujos → tarjeta → postal.
// node tests/crayones.cjs [escritorio|movil|chico]   (PLAYWRIGHT y CHROME: ver partida.cjs)
const fs=require('node:fs'),assert=require('node:assert/strict')
const {abrir}=require('./partida.cjs')
const modo=process.argv[2]||'escritorio',tactil=modo!=='escritorio'
const [ancho,alto]={escritorio:[1280,720],movil:[844,390],chico:[667,375]}[modo]

;(async()=>{
  fs.mkdirSync('local',{recursive:true})
  const {browser,page,errores}=await abrir({ancho,alto,tactil})
  const foto=n=>page.screenshot({path:`local/crayones-${modo}-${n}.png`})
  try{
    const cdp=await page.context().newCDPSession(page)
    // Dedo (o mouse) de verdad: pasa por la pantalla, no por las reglas
    const lapiz=tactil?{
      baja:(x,y)=>cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]}),
      mueve:(x,y)=>cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y}]}),
      sube:()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}),
    }:{
      baja:async(x,y)=>{await page.mouse.move(x,y);await page.mouse.down()},
      mueve:(x,y)=>page.mouse.move(x,y),
      sube:()=>page.mouse.up(),
    }
    const tocar=async sel=>tactil?page.locator(sel).tap():page.locator(sel).click()
    await page.locator('[data-chapter=cap7]').waitFor()
    await page.waitForTimeout(500)
    await foto('0-mapa')
    await tocar('[data-chapter=cap7]')
    await page.locator('.cine-saltear,[data-act=start]').first().waitFor()
    if(await page.locator('.cine-saltear').count())await page.locator('.cine-saltear').click()
    await page.locator('[data-act=start]').waitFor()
    await page.waitForTimeout(400)
    await foto('1-presentacion')
    await tocar('[data-act=start]')
    await page.waitForTimeout(500)

    // Nada se pisa ni se sale, y todo se puede tocar con el dedo
    const cajas=await page.evaluate(()=>Object.fromEntries(['.hoja','.soga','.globo','.martu','.parecido','.botones','.crayones','.bar'].map(s=>{
      const r=document.querySelector('.cap7 '+s).getBoundingClientRect();return [s,[r.left,r.top,r.right,r.bottom]]})))
    const lista=[...Object.entries(cajas),['privado',[ancho-185,alto-56,ancho,alto]]]
    lista.forEach(([a,A],i)=>{
      assert.ok(A[0]>=0&&A[1]>=0&&A[2]<=ancho+1&&A[3]<=alto+1,`${a} se sale: ${A}`)
      for(const [b,B] of lista.slice(0,i))assert.ok(A[0]>=B[2]-1||A[2]<=B[0]+1||A[1]>=B[3]-1||A[3]<=B[1]+1,`${a} pisa ${b}: ${A} / ${B}`)
    })
    for(const b of await page.locator('.cap7 .play button').all()){const c=await b.boundingBox();assert.ok(c.width>=44&&c.height>=44,'botón chico')}

    const {DIBUJOS}=await import('../dist/saga/cap7-reglas.mjs')
    const papel=await page.locator('.cap7 .papel canvas').boundingBox()
    const px=([x,y])=>[papel.x+papel.width/2+x*papel.width*.44,papel.y+papel.height/2+y*papel.height*.44]
    const colores=[0,2,3,5]
    for(const [i,d] of DIBUJOS.entries()){
      await tocar(`[data-act=color-${colores[i]}]`)
      if(i===1){ // un rayón y otra hoja
        await lapiz.baja(...px([-.9,-.9]));await lapiz.mueve(...px([.9,.9]));await lapiz.sube()
        await tocar('[data-act=otra-hoja]')
        await page.waitForFunction(()=>document.querySelector('.cap7 .parecido b').textContent==='0%'&&document.querySelector('.cap7 [data-act=listo]').disabled,null,{timeout:3000})
      }
      for(const [n,t] of d.trazos.entries()){
        if(i===2&&n===1){ // cambiar de crayón apenas se levanta el dedo
          await tocar('[data-act=color-4]')
          assert.equal(await page.locator('[data-act=color-4]').getAttribute('aria-pressed'),'true','el crayón no cambió')
        }
        await lapiz.baja(...px(t[0]))
        for(let k=1;k<t.length;k++)for(let m=1;m<=5;m++)await lapiz.mueve(...px([0,1].map(e=>t[k-1][e]+(t[k][e]-t[k-1][e])*m/5)))
        if(n===(i===0?0:1))await foto(`2-${d.id}`)
        await lapiz.sube()
      }
      await page.waitForFunction(k=>document.querySelectorAll('.cap7 .soga .lista').length===k,i+1,{timeout:3000})
      await page.waitForTimeout(450)
      if(i===1||i===3)await foto(`3-festejo-${d.id}`)
      if(i<3)await page.waitForFunction(k=>document.querySelectorAll('.cap7 .soga span')[k].className==='ahora',i+1,{timeout:4000})
    }
    await page.locator('[data-act=seguir]').waitFor({timeout:6000})
    await page.waitForTimeout(400)
    await foto('4-tarjeta')
    assert.equal(await page.locator('.cap7 .stars').innerText(),'★★★')
    const sobra=await page.evaluate(()=>{const c=document.querySelector('.cap7 .card');return c.scrollHeight-c.clientHeight})
    assert.ok(sobra<=1,'la tarjeta se corta: '+sobra)
    await tocar('[data-act=seguir]')
    assert.match(await page.locator('.map-meta').innerText(),/★ 3\/21/)
    await tocar('#map-postal')
    await page.waitForTimeout(1800)
    await foto('5-postal')
    assert.deepEqual(errores.filter(e=>!e.includes('GPU stall')),[])
    console.log('OK',modo)
  }catch(e){await foto('falla');throw e}finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
