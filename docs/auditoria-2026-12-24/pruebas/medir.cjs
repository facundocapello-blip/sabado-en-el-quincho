// CARPETA=<carpeta exportada> node medir.cjs <godot|web> [chrome|webkit] : peso, espera hasta poder jugar (10 Mbps), cuadros y memoria
const {pw}=require('../../auditoria-2026-12-23/navegador/lib.cjs')
const http=require('http'),fs=require('fs'),path=require('path'),zlib=require('zlib'),{execSync}=require('child_process')
const [,,cual,motor='chrome']=process.argv,raiz=path.resolve(process.env.CARPETA)
const T={'.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.png':'image/png','.wasm':'application/wasm','.woff2':'font/woff2'}
const cache={};let bytes=0
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]),f=path.join(raiz,u.endsWith('/')?u+'index.html':u);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}
  const b=cache[f]??=zlib.gzipSync(fs.readFileSync(f),{level:6});bytes+=b.length;r.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream','Content-Encoding':'gzip','Content-Length':b.length,'Cache-Control':'no-store'});r.end(b)})
;(async()=>{await new Promise(k=>srv.listen(0,k));const url=`http://localhost:${srv.address().port}/`
  for(const d of [raiz])for(const f of fs.readdirSync(d))if(/wasm|pck/.test(f)){cache[path.join(d,f)]=zlib.gzipSync(fs.readFileSync(path.join(d,f)),{level:6})}
  const b=motor==='webkit'?await require('../../../../margoush-3d/node_modules/playwright-core').webkit.launch():await pw.chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist']})
  const c=await b.newContext({viewport:{width:932,height:430},hasTouch:true,isMobile:true,deviceScaleFactor:1.7}),p=await c.newPage(),err=[]
  p.on('pageerror',e=>err.push(e.message));p.on('console',m=>m.type()==='error'&&err.push(m.text().slice(0,200)))
  let cdp;if(motor==='chrome'){cdp=await c.newCDPSession(p);await cdp.send('Network.enable');await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:80,downloadThroughput:10e6/8,uploadThroughput:3e6/8});await cdp.send('Emulation.setCPUThrottlingRate',{rate:1})}
  const t0=Date.now();await p.goto(url,{waitUntil:'commit'})
  const o={cual,motor}
  if(cual==='godot')await p.waitForFunction(()=>window.__godot?.f>3,null,{timeout:120000})
  else{await p.waitForSelector('[data-chapter=cap5]',{timeout:60000});o.mapa_s=(Date.now()-t0)/1000;await p.click('[data-chapter=cap5]');for(let i=0;i<4&&await p.$('.cine-cuadro');i++){await p.keyboard.press('Enter');await p.waitForTimeout(200)};await p.waitForSelector('#hud:not([hidden])',{timeout:60000})}
  o.jugar_s=(Date.now()-t0)/1000;o.MB=+(bytes/1e6).toFixed(2)
  if(cual==='web'){await p.keyboard.down('ArrowRight')}
  const medir=()=>p.evaluate(()=>new Promise(k=>{const d=[],a=performance.now();let l=a;(function f(n){d.push(n-l);l=n;if(n-a<4000)requestAnimationFrame(f);else{d.shift();d.sort((x,y)=>x-y);k({fps:+(1000*d.length/(n-a)).toFixed(1),med:+d[d.length>>1].toFixed(1),p95:+d[Math.floor(d.length*.95)].toFixed(1),max:+d.at(-1).toFixed(0)})}})(a)}))
  await p.waitForTimeout(1500)
  if(cdp){await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});o.x4=await medir();await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});await p.waitForTimeout(500)}
  o.x1=await medir()
  if(cdp){const s=await b.newBrowserCDPSession(),{processInfo:q}=await s.send('SystemInfo.getProcessInfo'),ids=q.filter(x=>x.type==='renderer'||x.type==='GPU').map(x=>x.id)
    o.memMB=+execSync(`powershell -NoProfile -c "(Get-Process -Id ${ids.join(',')} | Measure-Object PrivateMemorySize64 -Sum).Sum/1MB"`).toString().trim().replace(',','.').split('.')[0]}
  await p.screenshot({path:`cap-${cual}-${motor}.jpg`,type:'jpeg',quality:88});o.err=err.slice(0,3);console.log(JSON.stringify(o));await b.close();srv.close()})().catch(e=>{console.log('FALLO',cual,String(e).slice(0,500));process.exit(1)})
