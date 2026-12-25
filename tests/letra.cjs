// V3 en Chrome real: letra de 12 px o más, un solo botón amarillo por tarjeta, sin ayudas de teclado en táctil y tarjetas sin cortes.
// node tests/letra.cjs [844x390 932x430]   (PLAYWRIGHT=ruta si no está instalado acá; CAPTURAS=carpeta para guardar pantallas; CHROME=ruta del navegador; CAPITULOS=cap3,cap7 para algunos)
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const DIST=path.join(__dirname,'..','dist')
const TIPOS={'.mjs':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.glb':'model/gltf-binary','.woff2':'font/woff2'}
// expone el estado del capítulo para terminar la ronda con el reloj acelerado; no cambia reglas
const HOOK={'/saga/cap1-compras.mjs':'game = scene.start(','/saga/cap2-asado.mjs':'game = createAsado(','/saga/cap4-mellis.mjs':'game = createMellis(','/saga/cap6-platos.mjs':'game = createLavado('}
const TARJETAS='.w4 .card,.c2-card,.c4-card,.c6-card,.saga-card-modal'
const TECLADO=/\b(Espacio|Teclado|teclas?|Enter|En compu)\b|←|→|A \/ D/i
const CAPTURAS=process.env.CAPTURAS
// momentos con carteles propios: se llega con las reglas y se mide ahí
const MOMENTOS={
  cap1:[{nombre:'telefono',hasta:'g.puchos.llamo&&g.puchos.drop&&g.t>g.puchos.drop.start+.5',gana:true},{nombre:'eleccion',hasta:'g.completa',gana:true}],
  cap2:[{nombre:'lois',hasta:"g.phase==='parrilla'&&g.lois.active"}],
  cap3:[{nombre:'pregunta',hasta:'g.asking'},{nombre:'kichi',hasta:"g.kichi.phase==='viene'",gana:true}],
  cap4:[{nombre:'luisa',hasta:'g.carne.active'},{nombre:'pelea',hasta:'g.pelea.active'}],
  cap6:[{nombre:'espuma',hasta:"R.currentPiece(g)?.state==='espumado'",gana:true}],
}
const CAPITULOS=process.env.CAPITULOS?.split(',')||['cap1','cap2','cap3','cap4','cap6','cap7']
const fallas=new Set(),errores=[]

// Se ejecuta en la página: anota el tamaño de todo texto visible (también ::before y ::after).
const medidor=patron=>{
  const vistos=window.__letra=new Map(),teclas=window.__teclas=new Set(),TECLADO=new RegExp(patron,'i')
  const visible=el=>{
    if(!el.checkVisibility({opacityProperty:true,visibilityProperty:true}))return false
    const r=el.getBoundingClientRect()
    if(r.width<2||r.height<2||r.right<=0||r.bottom<=0||r.left>=innerWidth||r.top>=innerHeight)return false
    for(let n=el;n;n=n.parentElement)if((n.clientWidth===1||n.clientHeight===1)&&getComputedStyle(n).overflow==='hidden')return false
    return true
  }
  // una transformación fija que achica (tarjeta «en silencio») también achica la letra; las animaciones de entrada no cuentan
  const escala=el=>{
    let s=1
    for(let n=el;n;n=n.parentElement){
      if(n.getAnimations().some(a=>a.playState==='running'&&a.effect.getTiming().iterations!==Infinity))return 1
      // ni las que mueve el juego cuadro a cuadro (van en style) ni el achique mientras se aprieta
      const t=n.style.transform||n.matches(':active')?'none':getComputedStyle(n).transform
      if(t!=='none'){const m=new DOMMatrix(t);s*=Math.min(1,Math.hypot(m.a,m.b))}
    }
    return s
  }
  window.__medir=()=>{
    for(const el of document.body.querySelectorAll('*')){
      if(el.closest('style,script,svg'))continue
      const propio=[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.nodeValue.trim()).join(' ').trim()
      for(const pseudo of [null,'::before','::after']){
        const css=getComputedStyle(el,pseudo)
        const texto=pseudo?(/^"(.+)"$/.exec(css.content)?.[1]||'').trim():propio
        if(!texto||!visible(el))continue
        if(TECLADO.test(texto))teclas.add(texto.slice(0,60))
        const px=parseFloat(css.fontSize)*escala(el)
        if(px<11.95){
          const nombre=(el.getAttribute('class')||el.tagName.toLowerCase())+(pseudo||'')+' en '+(el.parentElement.getAttribute('class')||el.parentElement.tagName.toLowerCase())
          const previo=vistos.get(nombre)
          if(!previo||px<previo.px)vistos.set(nombre,{px:+px.toFixed(2),texto:texto.slice(0,40)})
        }
      }
    }
  }
  setInterval(window.__medir,120)
}

async function abrir(browser,{ancho,alto,tactil=true,ausentes=[]}){
  const context=await browser.newContext({viewport:{width:ancho,height:alto},hasTouch:tactil,isMobile:tactil,deviceScaleFactor:1})
  const page=await context.newPage()
  page.on('pageerror',e=>errores.push(e.message))
  page.on('console',m=>{if(m.type()==='error'&&!ausentes.length)errores.push(m.text().slice(0,300))})
  await page.route('https://quincho.test/**',route=>{
    const ruta=new URL(route.request().url()).pathname,archivo=path.join(DIST,ruta==='/'?'index.html':ruta)
    if(ausentes.includes(ruta)||!fs.existsSync(archivo))return route.fulfill({status:404,body:''})
    let body=fs.readFileSync(archivo)
    if(HOOK[ruta]){
      const texto=body.toString()
      assert.ok(texto.includes(HOOK[ruta]),'hook ausente en '+ruta)
      body=texto.replace(HOOK[ruta],'window.__g = '+HOOK[ruta])
    }
    return route.fulfill({contentType:TIPOS[path.extname(archivo)]||'application/octet-stream',body})
  })
  await page.goto('https://quincho.test/?mapa')
  await page.waitForSelector('#map-play-rec')
  await page.evaluate(medidor,TECLADO.source)
  return {context,page}
}

const foto=async(page,nombre)=>{if(CAPTURAS){fs.mkdirSync(CAPTURAS,{recursive:true});await page.screenshot({path:path.join(CAPTURAS,nombre+'.png')})}}
const pausa=(page,ms)=>page.waitForTimeout(ms)
// en las copias con cinemáticas hay viñetas antes de la presentación
const saltarCine=async page=>{await pausa(page,500);for(let i=0;i<8&&await page.$('.cine-cuadro');i++){await page.keyboard.press('Enter');await pausa(page,350)}}

// letra chica juntada desde la última revisión
async function letra(page,donde){
  const chicos=await page.evaluate(()=>{window.__medir();const v=[...window.__letra];window.__letra.clear();return v})
  for(const [nombre,{px,texto}] of chicos)fallas.add(`${donde}: ${px} px · ${nombre} · «${texto}»`)
}

async function tarjeta(page,donde,tactil){
  await pausa(page,450)
  await letra(page,donde)
  const t=await page.evaluate(selector=>{
    const card=[...document.querySelectorAll(selector)].find(n=>n.checkVisibility())
    if(!card)return null
    const amarillo=b=>{const s=getComputedStyle(b);return [...(s.backgroundImage+' '+s.backgroundColor).matchAll(/rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/g)].some(([,r,g,v,a])=>a!=='0'&&+r>230&&+g>180&&+v<150)}
    const botones=[...card.querySelectorAll('button')].filter(b=>b.checkVisibility())
    return {
      botones:botones.map(b=>({nombre:b.dataset.act||b.id,amarillo:amarillo(b)})),
      texto:card.innerText,
      sobra:Math.max(card.scrollHeight-card.clientHeight,card.scrollWidth-card.clientWidth),
      afuera:Math.round(Math.max(-card.getBoundingClientRect().top,card.getBoundingClientRect().bottom-innerHeight)),
    }
  },TARJETAS)
  if(!t)return void fallas.add(`${donde}: no hay tarjeta`)
  const principales=['start','seguir','vig-close','postal-close','gate-close']
  const amarillos=t.botones.filter(b=>b.amarillo).map(b=>b.nombre)
  if(amarillos.length!==1||!principales.includes(amarillos[0]))fallas.add(`${donde}: botones amarillos [${amarillos}] de [${t.botones.map(b=>b.nombre)}]`)
  if(t.sobra>1)fallas.add(`${donde}: la tarjeta se corta (sobran ${t.sobra} px)`)
  if(t.afuera>1)fallas.add(`${donde}: la tarjeta se sale de la pantalla (${t.afuera} px)`)
  if(tactil&&TECLADO.test(t.texto))fallas.add(`${donde}: ayuda de teclado en táctil · «${t.texto.match(TECLADO)[0]}»`)
}

// termina la ronda con las reglas reales y el reloj acelerado
const terminar=([cap,gana,hasta])=>window.__terminar(cap,gana,hasta)
const ROBOT=()=>{window.__terminar=async(c,gana,hasta)=>{
  const parar=hasta&&new Function('g','R','return '+hasta)
  const R=await import(new URL(`saga/${c}-reglas.mjs`,document.baseURI)),g=window.__g,dt=1/60
  const fin=()=>g.result||g.phase==='fin';let n=0,nx=0,a=0,x0=0,y0=0;const done={}
  while(!fin()&&n++<20000){
    if(parar&&parar(g,R))return true
    if(gana){
      if(c==='cap1'){const d=g.drops[g.next];if(d&&!done[d.id]&&g.t>=d.start-.1){done[d.id]=1;d.item==='mojado'?R.aim(g,g.x>.5?g.x-.25:g.x+.25):R.targetDrop(g,d.id)}}
      if(c==='cap2'){if(g.phase==='fuego'){if(g.t>=nx&&g.heat<68){R.tapFire(g);nx=g.t+.5}}else for(const k of g.cuts)if(k.state==='parrilla'&&k.p>.95)R.tapCut(g,k.id);if(g.lois.active)R.tapLois(g)}
      if(c==='cap3'){if(g.asking)R.answer(g);if(!g.result&&g.t>=nx){nx=g.t+.6;for(let k=0;k<8;k++){const m=R.missing(g,k);if(m.length){R.place(g,k,m[0]);break}}}}
      if(c==='cap4'){for(const t of R.TWINS)if((g.twins[t].state==='hambre'||g.twins[t].state==='vuela')&&g.twins[t].age>.3)R.tapTwin(g,t);if(g.carne.active)R.tapCarne(g);if(g.pelea.active)R.tapShare(g)}
      if(c==='cap7'&&g.phase==='dibujo'){for(const t of R.DIBUJOS[g.index].trazos){R.beginStroke(g,...t[0],'#e53935');for(const q of t)R.moveStroke(g,...q);R.endStroke(g)}}
      if(c==='cap6'){const p=R.currentPiece(g);if(p?.state==='bacha'){a+=8*dt/.5;const r=.35+.4*Math.abs(Math.sin(a*.13)),x=r*Math.cos(a),y=r*Math.sin(a);R.scrub(g,x0,y0,x,y);x0=x;y0=y}else if(p?.state==='espumado')R.rinse(g)}
    }
    if(!fin())R.step(g,dt)
  }
}}

async function capitulo(page,cap,tamano,tactil){
  const donde=fase=>`${tamano} ${cap} ${fase}`
  await letra(page,`${tamano} mapa`)
  await page.locator(`[data-chapter=${cap}]`).tap()
  await saltarCine(page)
  await page.waitForSelector('[data-act=start]')
  await tarjeta(page,donde('presentación'),tactil)
  await foto(page,`${tamano}-${cap}-1-presentacion`)
  await page.locator('[data-act=start]').tap()
  // partida de verdad con teclas al azar, para que aparezcan carteles y avisos
  const teclas=['Space','Digit1','Digit2','Digit3','Digit4','Enter','ArrowLeft','ArrowRight','Space']
  for(let i=0;i<30;i++){
    await page.keyboard.press(teclas[i%teclas.length]);await pausa(page,250)
    if(i===9)await foto(page,`${tamano}-${cap}-2-partida`)
    if(i===24)await foto(page,`${tamano}-${cap}-3-partida`)
  }
  await letra(page,donde('partida'))
  const escritas=await page.evaluate(()=>[...window.__teclas])
  if(tactil){
    const ayudas=await page.evaluate(()=>[...document.querySelectorAll('kbd,.c4-key,.c4-hint-key')].filter(n=>n.checkVisibility()).map(n=>n.textContent))
    if(ayudas.length)fallas.add(`${donde('partida')}: teclas a la vista [${ayudas}]`)
    for(const t of escritas)fallas.add(`${donde('partida')}: ayuda de teclado en táctil · «${t}»`)
  }
  // cada momento arranca una ronda limpia
  for(const {nombre,hasta,gana=false} of MOMENTOS[cap]||[]){
    await page.locator('[data-act=back]').tap();await page.waitForSelector('#map-play-rec')
    await page.locator(`[data-chapter=${cap}]`).tap()
    await saltarCine(page)
    await page.locator('[data-act=start]').dispatchEvent('click') // tap() a veces corre la pantalla para «hacerlo visible» y sale torcida la captura
    if(!await page.evaluate(terminar,[cap,gana,hasta]))fallas.add(`${donde(nombre)}: no se llegó al momento`)
    await pausa(page,450)
    await letra(page,donde(nombre))
    await foto(page,`${tamano}-${cap}-3-${nombre}`)
  }
  for(const gana of [false,true]){
    await page.evaluate(terminar,[cap,gana])
    await page.waitForSelector('[data-act=seguir]',{timeout:20000})
    await tarjeta(page,donde(gana?'final ganando':'final sin jugar'),tactil)
    await foto(page,`${tamano}-${cap}-4-final-${gana?'gana':'pierde'}`)
    if(!gana){await page.locator('[data-act=again]').tap();await pausa(page,300)}
  }
  await page.locator('[data-act=seguir]').tap()
  await page.waitForSelector('#map-play-rec')
}

async function principal(){
  const {chromium}=require(process.env.PLAYWRIGHT||'playwright')
  const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{channel:'chrome'})
  const tamanos=process.argv.length>2?process.argv.slice(2):['844x390','932x430']
  try{
    for(const tamano of tamanos){
      const [ancho,alto]=tamano.split('x').map(Number)
      const {context,page}=await abrir(browser,{ancho,alto})
      await page.evaluate(ROBOT)
      await pausa(page,500)
      await letra(page,`${tamano} mapa`)
      await foto(page,`${tamano}-mapa-1-libre`)
      for(const cap of CAPITULOS)await capitulo(page,cap,tamano,true)
      await page.locator('#map-mode').tap()
      await pausa(page,500)
      await letra(page,`${tamano} mapa en campaña`)
      await foto(page,`${tamano}-mapa-2-campana`)
      await page.locator('#map-postal').tap()
      await tarjeta(page,`${tamano} mapa postal en campaña`,true)
      await foto(page,`${tamano}-mapa-2-postal-cerrada`)
      await context.close()
      // las dos tarjetas del mapa solo salen si falta un módulo
      for(const [ausente,boton,nombre] of [['/saga/cap1-compras.mjs','[data-chapter=cap1]','en breve'],['/saga/postal.mjs','#map-postal','postal sin foto']]){
        const mapa=await abrir(browser,{ancho,alto,ausentes:[ausente]})
        await mapa.page.locator(boton).tap()
        await tarjeta(mapa.page,`${tamano} mapa ${nombre}`,true)
        await foto(mapa.page,`${tamano}-mapa-3-${nombre.replaceAll(' ','-')}`)
        await mapa.context.close()
      }
    }
    // en escritorio la ayuda de teclado se sigue mostrando
    const {context,page}=await abrir(browser,{ancho:1280,alto:720,tactil:false})
    for(const cap of ['cap1','cap2','cap3','cap4','cap7'].filter(c=>CAPITULOS.includes(c))){
      await page.locator(`[data-chapter=${cap}]`).click()
      await saltarCine(page)
      await page.waitForSelector('[data-act=start]')
      const texto=await page.evaluate(s=>[...document.querySelectorAll(s)].find(n=>n.checkVisibility()).innerText,TARJETAS)
      if(!TECLADO.test(texto))fallas.add(`escritorio ${cap}: se perdió la ayuda de teclado`)
      await page.keyboard.press('Escape')
      await page.waitForSelector('#map-play-rec')
    }
    await context.close()
  }finally{await browser.close()}
  for(const f of fallas)console.log(f)
  if(errores.length)console.log('consola:',errores.slice(0,8))
  console.log(`${fallas.size||errores.length?'FALLA':'OK'} letra · ${fallas.size} problemas`)
  process.exitCode=fallas.size||errores.length?1:0
}
principal().catch(e=>{console.error(e);for(const f of fallas)console.log(f);process.exit(1)})
