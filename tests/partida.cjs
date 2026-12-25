// Partida completa del Cap. 5 en Chrome real: mapa → derrota → mapa → atajo → tarjeta → revancha → mapa.
// node tests/partida.cjs [escritorio|movil|reducido|cpu]   (PLAYWRIGHT=ruta si no está instalado acá; CHROME=ruta del navegador si no es Chrome)
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const DIST=path.join(__dirname,'..','dist')
const TIPOS={'.mjs':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.glb':'model/gltf-binary','.woff2':'font/woff2','.mp4':'video/mp4','.m4a':'audio/mp4'}

async function abrir({ancho=1280,alto=720,tactil=false,cpu=false,reducido=false,sinVideo=false}={}){
  const {chromium}=require(process.env.PLAYWRIGHT||'playwright')
  const browser=await chromium.launch({...(process.env.CHROME?{executablePath:process.env.CHROME}:{channel:'chrome'}),args:['--enable-gpu','--ignore-gpu-blocklist']})
  const page=await browser.newPage({viewport:{width:ancho,height:alto},hasTouch:tactil,isMobile:tactil,
    deviceScaleFactor:tactil?2:1,reducedMotion:reducido?'reduce':'no-preference'})
  const errores=[]
  page.on('pageerror',e=>errores.push(e.message))
  page.on('console',m=>{if(['warning','error'].includes(m.type()))errores.push(m.text().slice(0,400))})
  page.on('requestfailed',r=>errores.push('red '+r.url()))
  await page.route('https://quincho.test/**',route=>{
    const ruta=new URL(route.request().url()).pathname,archivo=path.join(DIST,ruta==='/'?'index.html':ruta)
    if(!fs.existsSync(archivo)){errores.push('404 '+ruta);return route.fulfill({status:404,body:''})}
    let body=fs.readFileSync(archivo)
    if(sinVideo&&ruta==='/saga/cine-video-datos.mjs')body='export const VIDEOS = {}' // las cinemáticas dibujadas siguen siendo el respaldo
    if(ruta==='/juego.mjs'){
      body=body.toString().replace(/const state = fresh\(.*\)/,'const state = window.__s = fresh()') // semilla fija: Lois al este, con ganas de jugar
      if(cpu)body=body.replace("document.createElement('canvas').getContext('webgl2')",'null')
    }
    return route.fulfill({contentType:TIPOS[path.extname(archivo)]||'application/octet-stream',body})
  })
  await page.goto('https://quincho.test/?mapa')
  return {browser,page,errores}
}
async function entrar(page){
  await page.locator('[data-chapter=cap5]').click()
  await page.waitForSelector('.cine-saltear,#hud:not([hidden])',{timeout:30000}) // la cinemática sale solo la primera vez
  if(await page.locator('.cine-saltear').count())await page.locator('.cine-saltear').click()
  await page.waitForSelector('#hud:not([hidden])',{timeout:30000})
}
module.exports={abrir,entrar}

const leer=page=>page.evaluate(()=>({x:__s.p.x,z:__s.p.z,phase:__s.phase,route:__s.route,elapsed:__s.elapsed}))
// Teclado: sostiene la diagonal más cercana. Táctil: arrastra la palanca de verdad.
async function control(page,tactil){
  const C=Math.cos(Math.PI/10),S=Math.sin(Math.PI/10)
  if(tactil){
    const cdp=await page.context().newCDPSession(page)
    const caja=await page.locator('#pad').boundingBox(),cx=caja.x+caja.width/2,cy=caja.y+caja.height/2
    let abajo=false
    return {
      async mover(dx,dz){
        const x=dx*C-dz*S,y=dx*S+dz*C,n=Math.hypot(x,y)||1
        const touchPoints=[{x:cx+x/n*45,y:cy+y/n*45}]
        if(!abajo)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy}]})
        abajo=true;await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints})
      },
      async soltar(){if(abajo)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});abajo=false},
      accion:()=>page.locator('#action').tap(),
    }
  }
  const actuales=new Set()
  const teclas=async nuevas=>{
    for(const k of [...actuales])if(!nuevas.includes(k)){await page.keyboard.up(k);actuales.delete(k)}
    for(const k of nuevas)if(!actuales.has(k)){await page.keyboard.down(k);actuales.add(k)}
  }
  return {
    async mover(dx,dz){
      const a=Math.round(Math.atan2(dx*S+dz*C,dx*C-dz*S)/(Math.PI/4))*Math.PI/4,k=[]
      if(Math.cos(a)>.3)k.push('d')
      if(Math.cos(a)<-.3)k.push('a')
      if(Math.sin(a)>.3)k.push('s')
      if(Math.sin(a)<-.3)k.push('w')
      await teclas(k)
    },
    soltar:()=>teclas([]),accion:()=>page.keyboard.press('e'),
  }
}
async function ir(page,mando,x,z,solapes){
  for(let i=0;i<500;i++){
    const s=await leer(page)
    if(!['walk','carry'].includes(s.phase)||Math.hypot(x-s.x,z-s.z)<.2)break
    await mando.mover(x-s.x,z-s.z)
    if(i%8===0)for(const par of await page.evaluate(hudSolapado))solapes.add(par)
    await page.waitForTimeout(25)
  }
  await mando.soltar()
}
// Corre en la página: el HUD no se pisa entre sí, no se sale ni invade la barra «Privado».
function hudSolapado(){
  const cajas=['#task','#top-controls','#pad','#keys','#action','#notice'].map(id=>[id,document.querySelector(id)])
    .filter(([,e])=>e&&!e.hidden&&getComputedStyle(e).display!=='none').map(([id,e])=>[id,e.getBoundingClientRect()])
  cajas.push(['privado',{left:innerWidth-185,right:innerWidth-20,top:innerHeight-56,bottom:innerHeight-20}])
  const mal=[]
  cajas.forEach(([a,p],i)=>{
    if(p.left<0||p.top<0||p.right>innerWidth||p.bottom>innerHeight)mal.push('fuera '+a)
    for(const [b,q] of cajas.slice(i+1))if(p.left<q.right&&q.left<p.right&&p.top<q.bottom&&q.top<p.bottom)mal.push(a+' x '+b)
  })
  return mal
}

if(require.main===module)(async()=>{
const modo=process.argv[2]||'escritorio',tactil=modo==='movil'||modo==='cpu'
const {browser,page,errores}=await abrir({ancho:tactil?844:1280,alto:tactil?390:720,tactil,cpu:modo==='cpu',reducido:modo==='reducido'})
fs.mkdirSync('local',{recursive:true})
const foto=n=>page.screenshot({path:'local/'+modo+'-'+n+'.png'}),solapes=new Set()
const verbo=async re=>assert.match(await page.locator('#verb').textContent(),re)
try{
  // Perder: sin patear, Lois corta el atajo. La tarjeta ofrece revancha y salida, y el mapa abre en un toque.
  await entrar(page)
  let mando=await control(page,tactil)
  const a=(x,z)=>ir(page,mando,x,z,solapes)
  await a(6.1,2.7);await a(6.1,-2.45);await mando.accion()
  await a(5.9,2.3);await a(0,2.4)
  assert.equal((await leer(page)).phase,'lost','sin patear, Lois alcanza a Facu')
  await page.waitForSelector('#modal:not([hidden])',{timeout:4000})
  await foto('derrota')
  assert.deepEqual(await page.locator('#modal button:visible').allTextContents(),['Revancha','Volver al mapa'])
  for(const boton of await page.locator('#modal button:visible').all()){
    const c=await boton.boundingBox(),v=page.viewportSize()
    assert.ok(c.height>=44&&c.x>=0&&c.y>=0&&c.x+c.width<=v.width&&c.y+c.height<=v.height,'botón cómodo y dentro de la pantalla')
  }
  await page.locator('#finish-chapter').click()
  assert.match(await page.locator('.map-meta').innerText(),/★ 0\/21\s+0\/7 listos/,'perder no suma ni cuenta como capítulo listo')

  await entrar(page)
  mando=await control(page,tactil)
  await a(6.1,2.7);await a(6.1,-2.45);await verbo(/Agarrar/);await foto('parrilla')
  await mando.accion();await a(4.65,-2.45);await verbo(/Patear/)
  await mando.accion();await page.waitForTimeout(500);await foto('patada')
  await a(5.1,2.35);await a(-2,2.35);await verbo(/Apoyar/);await foto('mesa')
  await mando.accion();await page.waitForTimeout(900)
  assert.equal(await page.locator('#modal').isVisible(),false,'el festejo se ve antes de la tarjeta')
  await foto('festejo')
  await page.waitForSelector('#modal:not([hidden])',{timeout:4000})
  assert.match(await page.locator('#modal h2').textContent(),/A comer/)
  assert.deepEqual(await page.locator('#modal button:visible').allTextContents(),['Revancha','Seguir el Sábado'])
  await foto('tarjeta')
  await page.locator('#accept').click()
  assert.equal((await leer(page)).phase,'walk')
  assert.match(await page.locator('#objective').textContent(),/Buscá/)
  await page.locator('#back-map').click()
  await page.waitForSelector('[data-chapter=cap5]')
  assert.equal(await page.locator('#mundo').count(),0)
  const marcador=await page.locator('.map-meta').innerText()
  assert.match(marcador,/★ [123]\/21/,'las estrellas quedan aunque se salga sin «¡Seguir!»')
  assert.match(marcador,/1\/7 listos/)
  assert.deepEqual([...solapes],[]);assert.deepEqual(errores,[])
  console.log('OK',modo,'sin solapes ni errores')
}finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
