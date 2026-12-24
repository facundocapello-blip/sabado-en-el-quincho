const fs=require('fs'),path=require('path')
// P = carpeta que contiene los worktrees (Sabado-*). Playwright sale del worktree mellis-lois; el de WebKit, de margoush-3d.
const P=path.resolve(__dirname,'../../../..').replaceAll('\\','/')+'/'
const pw=require(P+'Sabado-mellis-lois/mellis-lois/node_modules/playwright')
const pwk=()=>require(P+'margoush-3d/node_modules/playwright-core')
const BASE='https://facundocapello-blip.github.io/sabado-en-el-quincho/'
const TIPOS={'.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.png':'image/png','.glb':'model/gltf-binary','.woff2':'font/woff2'}
// también acepta una carpeta dist cualquiera, relativa a P: open({ver:'Sabado-x/dist'})
const DIRS={fix:'Sabado-fix-carne/dist',saga:'Sabado-asador/dist',opus:'Sabado-w7-cinematicas/dist',astra:'Sabado-cine-astra/dist',rig:'Sabado-rig-piloto/dist',feel:'Sabado-feel/dist',minuto:'Sabado-minuto/dist'}
const LIVE={saga:'dist/',opus:'cinematicas/',astra:'cine-astra/',rig:'rig-piloto/',mellis:'mellis-lois/',asado:'asado/'}
// instrumentación de solo lectura: expone el estado, no cambia reglas
const HOOK=[['/saga/cap1-compras.mjs','game = scene.start(','window.__g = game = scene.start('],['/saga/cap2-asado.mjs','game = createAsado(','window.__g = game = createAsado('],['/saga/cap4-mellis.mjs','game = createMellis(','window.__g = game = createMellis('],['/saga/cap6-platos.mjs','game = createLavado(','window.__g = game = createLavado('],['/juego.mjs','const state = fresh()','const state = window.__g = fresh()']]
async function open({ver='astra',live=false,w=932,h=430,touch=true,dpr=2,engine='chrome',reduced=false,page:pathq='',headless=true,parche=[]}={}){
  const browser=engine==='webkit'?await pwk().webkit.launch({headless}):await pw.chromium.launch({channel:'chrome',headless,args:['--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=user-gesture-required']})
  const ctx=await browser.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,deviceScaleFactor:dpr,reducedMotion:reduced?'reduce':'no-preference'})
  const page=await ctx.newPage(),errs=[],net=[]
  page.on('pageerror',e=>errs.push('pageerror '+e.message)); page.on('console',m=>{if(['warning','error'].includes(m.type()))errs.push(m.type()+' '+m.text().slice(0,300))})
  page.on('response',r=>{net.push([r.status(),r.url()]);if(r.status()>=400)errs.push(r.status()+' '+r.url())}); page.on('requestfailed',r=>errs.push('fail '+r.url()+' '+(r.failure()||{}).errorText))
  if(live){
    // en vivo se usa lo publicado; solo se expone el estado del capítulo en la respuesta, sin tocar las reglas
    for(const [m,x,c] of live==='hook'?HOOK:[]) await page.route(u=>u.href.startsWith(BASE)&&u.pathname.endsWith(m),async route=>{const r=await route.fetch();const t=await r.text();if(!t.includes(x))errs.push('hook ausente '+m);route.fulfill({response:r,body:t.replaceAll(x,c)})})
    await page.goto(BASE+LIVE[ver]+pathq,{waitUntil:'load'})
  }
  else{
    await page.route('https://quincho.test/**',route=>{const u=new URL(route.request().url());const p=decodeURIComponent(u.pathname);const f=path.join(P+(DIRS[ver]||ver),p.endsWith('/')?p+'index.html':p)
      if(!fs.existsSync(f))return route.fulfill({status:404,body:''}); let b=fs.readFileSync(f)
      for(const [m,a,c] of [...HOOK,...parche])if(p===m){const s=b.toString();if(!s.includes(a))errs.push('hook ausente '+m);b=s.replaceAll(a,c)}
      route.fulfill({contentType:TIPOS[path.extname(f)]||'application/octet-stream',body:b})})
    await page.goto('https://quincho.test/'+pathq,{waitUntil:'load'})
  }
  return {browser,ctx,page,errs,net}
}
// las capturas van a la carpeta temporal: no ensucian el repo
const CAP=path.join(require('os').tmpdir(),'quincho-cap');fs.mkdirSync(CAP,{recursive:true})
const shot=(page,n)=>page.screenshot({path:path.join(CAP,n+'.jpg'),type:'jpeg',quality:82})
module.exports={open,shot,pw,P,BASE,LIVE}
