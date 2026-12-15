const {chromium}=require('playwright')
;(async()=>{
const chrome=(await import('../local/node_modules/@sparticuz/chromium/build/esm/index.js')).default
const browser=await chromium.launch({executablePath:await chrome.executablePath(),args:[...chrome.args,'--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
try{
const page=await browser.newPage({viewport:{width:+process.argv[2]||1060,height:+process.argv[3]||600},hasTouch:!!process.argv[2]})
page.on('pageerror',e=>console.log('ERROR',e.message,e.stack?.slice(0,500)))
page.on('console',e=>{if(e.type()!=='debug')console.log(e.type(),e.text().slice(0,600))})
await page.route('https://quincho.test/**',route=>{
const path=new URL(route.request().url()).pathname
return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)})
})
await page.goto('https://quincho.test/')
await page.waitForSelector('#hud',{timeout:12000})
await page.waitForTimeout(500)
console.log(await page.locator('body').innerText())
await page.screenshot({path:'local/'+(process.argv[4]||'scene')+'.png'})
}finally{await browser.close()}
})()
