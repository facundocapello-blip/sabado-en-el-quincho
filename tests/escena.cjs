// Captura el Cap. 5 en Chrome real, entrando por el mapa.
// node tests/escena.cjs [ancho] [alto] [nombre]   (PLAYWRIGHT=ruta si no está instalado acá)
const {abrir,entrar}=require('./partida.cjs')
;(async()=>{
const [,,w=1280,h=720,nombre='escena']=process.argv
const {browser,page,errores}=await abrir({ancho:+w,alto:+h,tactil:+h<500})
try{
await entrar(page)
await page.waitForTimeout(1800)
require('node:fs').mkdirSync('local',{recursive:true})
await page.screenshot({path:'local/'+nombre+'.png'})
console.log('local/'+nombre+'.png','errores:',errores)
if(errores.length)process.exitCode=1
}finally{await browser.close()}
})()
