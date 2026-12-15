const {chromium}=require('playwright')
const fs=require('node:fs')
const assert=require('node:assert/strict')
;(async()=>{
const chrome=(await import('../local/node_modules/@sparticuz/chromium/build/esm/index.js')).default
const browser=await chromium.launch({executablePath:await chrome.executablePath(),args:[...chrome.args,'--use-gl=angle','--use-angle=swiftshader']})
try{
const mode=process.argv[2]||'review',cpu=mode==='cpu',bg=mode==='decor',video=mode==='video'
const page=await browser.newPage({viewport:bg?{width:2448,height:1000}:cpu?{width:844,height:390}:{width:960,height:540},hasTouch:cpu})
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
page.on('console',e=>{if(['warning','error'].includes(e.type())&&errors.length<3){errors.push(e.text());console.log(e.type(),e.text().slice(0,500))}})
await page.route('https://quincho.test/**',route=>{
const path=new URL(route.request().url()).pathname,filename='dist'+(path==='/'?'/index.html':path)
if(bg&&path==='/escena.mjs'){
  const src=fs.readFileSync(filename,'utf8').replace('function paint(s){','function paint(s){for(const entity of [player,dog,kichi,ball,board,ring,ps,ds,ks,bs])entity.enabled=false;')
  return route.fulfill({contentType:'application/javascript',body:src})
}
if(cpu&&path==='/juego.mjs')return route.fulfill({contentType:'application/javascript',body:fs.readFileSync(filename,'utf8').replace("document.createElement('canvas').getContext('webgl2')","null")})
return route.fulfill({path:filename})
})
await page.clock.install({time:new Date('2026-12-05T12:00:00Z')})
await page.clock.pauseAt(new Date('2026-12-05T12:00:02Z'))
await page.goto('https://quincho.test/')
await page.waitForSelector('#hud',{timeout:15000})
await page.clock.runFor(80)
if(bg){
  await page.addStyleTag({content:'#hud{visibility:hidden}'})
  await page.screenshot({path:'local/fondo.png'})
  assert.deepEqual(errors,[])
  return
}
let frame=0
const key=page.keyboard
const hold=async(k,ms,label)=>{
  if(k==='e')await key.press(k)
  else if(k)await key.down(k)
  for(let t=0;t<ms;t+=50){
    await page.clock.fastForward(50)
    if(video)await page.screenshot({path:'local/frames/'+String(frame++).padStart(4,'0')+'.jpg',type:'jpeg',quality:92})
  }
  if(k&&k!=='e')await key.up(k)
  const hud=await page.locator('body').innerText()
  console.log(label,hud.split('\n').slice(2).join(' '),frame)
  if(!video)await page.screenshot({path:'local/'+mode+'-'+label+'.png'})
  return hud
}
await hold('',950,'inicio')
await hold('d',2200,'ida')
await hold('d',3000,'giro')
assert.match(await hold('w',1900,'parrilla'),/Agarrar/)
await hold('',450,'reposo')
assert.match(await hold('e',650,'agarre'),/Patear/)
await hold('e',700,'pelota')
await hold('s',1100,'cruce')
await hold('s',2000,'atajo')
await hold('a',3000,'regreso')
await hold('a',2600,'doblar')
assert.match(await hold('w',2200,'mesa'),/Apoyar/)
assert.match(await hold('e',1850,'final'),/A comer/)
assert.match(await hold('e',450,'revancha'),/Buscá/)
assert.deepEqual(errors,[])
}finally{await browser.close()}
})()
