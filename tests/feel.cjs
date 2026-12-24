// Game feel en Chrome real: ajustes de efectos, presión de botones y temblor vivo en los capítulos.
// node tests/feel.cjs [escritorio|movil|reducido]   (PLAYWRIGHT=ruta si no está instalado acá)
const fs=require('node:fs'),assert=require('node:assert/strict')
const {abrir}=require('./partida.cjs')

// Muestra el temblor de un nodo durante ms: valores distintos y no nulos = vivo, no congelado.
const muestrear=(page,sel,ms)=>page.evaluate(async([sel,ms])=>{
  const n=document.querySelector(sel),vals=[],t0=performance.now()
  while(performance.now()-t0<ms){vals.push(n?.style.translate||'');await new Promise(r=>requestAnimationFrame(r))}
  const vivos=vals.filter(Boolean)
  const max=Math.max(0,...vivos.map(v=>Math.max(...v.split(' ').map(x=>Math.abs(parseFloat(x))))))
  return {cuadros:vals.length,vivos:vivos.length,distintos:new Set(vivos).size,max,ultimo:vals.at(-1)}
},[sel,ms])
const reposo=(page,sel)=>page.waitForFunction(s=>{const n=document.querySelector(s);return n&&!n.style.translate&&!n.style.rotate},sel,{timeout:4000})
function cajasSolapadas(page,sels){
  return page.evaluate(sels=>{
    const r=sels.map(s=>[s,document.querySelector(s)?.getBoundingClientRect()]).filter(([,b])=>b&&b.width)
    const mal=[]
    r.forEach(([a,p],i)=>{
      if(p.left<0||p.top<0||p.right>innerWidth||p.bottom>innerHeight)mal.push('fuera '+a)
      for(const [b,q] of r.slice(i+1))if(p.left<q.right-1&&q.left<p.right-1&&p.top<q.bottom-1&&q.top<p.bottom-1)mal.push(a+' x '+b)
    })
    return mal
  },sels)
}

;(async()=>{
const modo=process.argv[2]||'escritorio',tactil=modo==='movil',reducido=modo==='reducido'
const {browser,page,errores}=await abrir({ancho:tactil?844:1280,alto:tactil?390:720,tactil,reducido})
fs.mkdirSync('local',{recursive:true})
const foto=n=>page.screenshot({path:`local/feel-${modo}-${n}.png`})
const tocar=sel=>tactil?page.locator(sel).first().tap():page.locator(sel).first().click()
try{
  await page.waitForSelector('#map-feel')
  assert.deepEqual(await cajasSolapadas(page,['.map-stat','#map-mode','#map-feel','#map-mute']),[],'cabecera del mapa')

  // Presión: el botón se hunde con `scale` y vuelve exacto a reposo.
  const pin=page.locator('#map-postal'),caja=await pin.boundingBox()
  await page.mouse.move(caja.x+caja.width/2,caja.y+caja.height/2);await page.mouse.down()
  const hundido=await page.evaluate(()=>getComputedStyle(document.querySelector('#map-postal')).scale)
  await page.mouse.move(5,5);await page.mouse.up();await page.waitForTimeout(400)
  const suelto=await page.evaluate(()=>[getComputedStyle(document.querySelector('#map-postal')).scale,document.querySelector('#map-postal').getAnimations().length])
  if(!reducido)assert.notEqual(hundido,'none','el botón se hunde al apoyar')
  assert.deepEqual(suelto,['none',0],'el botón vuelve a reposo')

  // Ajustes de efectos: cada opción se prueba en vivo y el temblor vuelve a cero.
  await tocar('#map-feel')
  await page.waitForSelector('.feel-modal')
  assert.deepEqual(await cajasSolapadas(page,['.feel-modal']),[],'el diálogo entra en pantalla')
  await foto('ajustes')
  if(reducido){
    assert.equal(await page.locator('.feel-opt[data-group=shake]:not(:disabled)').count(),0,'sin temblor con movimiento reducido')
  }else{
    await tocar('.feel-opt[data-group=shake][data-value="1"]')
    const fuerte=await muestrear(page,'.feel-modal',420)
    assert.ok(fuerte.distintos>=3&&fuerte.max>3,'demo de temblor fuerte viva: '+JSON.stringify(fuerte))
    await reposo(page,'.feel-modal')
    await tocar('.feel-opt[data-group=shake][data-value="0"]')
    const nada=await muestrear(page,'.feel-modal',200)
    assert.equal(nada.vivos,0,'«Nada» no mueve la tarjeta')
    await tocar('.feel-opt[data-group=shake][data-value="1"]')
    await reposo(page,'.feel-modal')
  }
  await tocar('.feel-opt[data-group=flash][data-value=soft]')
  await tocar('.feel-opt[data-group=flash][data-value=full]')
  await tocar('#feel-close')
  await page.waitForSelector('.saga-dialog',{state:'hidden'})
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'map-feel','el foco vuelve al botón')

  // Cap. 2: avivar el fuego hasta la llamarada tiene que sacudir la escena (y volver a reposo).
  await tocar('[data-chapter=cap2]')
  await page.waitForSelector('.c2')
  await tocar('.c2 [data-act=start]')
  let maxC2=0,distintos=0
  for(let i=0;i<14;i++){
    await tocar(':is(.c2-fan,.c2-firezone):visible')
    const m=await muestrear(page,'.c2-stage',110);maxC2=Math.max(maxC2,m.max);distintos+=m.distintos
  }
  await foto('cap2')
  if(reducido)assert.equal(maxC2,0,'sin temblor con movimiento reducido')
  // El abanico es acción repetida: tier chico (casi imperceptible a propósito). Se pide que responda.
  else assert.ok(maxC2>0&&distintos>0,`Cap. 2 responde con temblor (max ${maxC2.toFixed(2)} px)`)
  await reposo(page,'.c2-stage')
  await page.keyboard.press('Escape')
  await page.waitForSelector('[data-chapter=cap2]')

  // Cap. 1: los productos que se escapan dan un toque chico; nada queda corrido.
  await tocar('[data-chapter=cap1]')
  await tocar('.w4 [data-act=start]')
  const c1=await muestrear(page,'.w4 .board',7000)
  await foto('cap1')
  if(!reducido)assert.ok(c1.vivos>0,'Cap. 1 responde a los eventos: '+JSON.stringify(c1))
  await reposo(page,'.w4 .board')
  await page.keyboard.press('Escape')
  await page.waitForSelector('[data-chapter=cap1]')

  // Cap. 3, 4 y 6: arrancan, corren unos segundos con la capa común y vuelven al mapa sin errores.
  for(const cap of ['cap3','cap4','cap6']){
    await tocar(`[data-chapter=${cap}]`)
    await tocar('[data-act=start]')
    await page.waitForTimeout(3500)
    await foto(cap)
    await page.keyboard.press('Escape')
    await page.waitForSelector(`[data-chapter=${cap}]`,{timeout:8000})
  }

  assert.deepEqual(errores,[])
  console.log('OK',modo,'feel vivo, ajustes y presión sin errores')
}finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
