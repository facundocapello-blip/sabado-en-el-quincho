// Arma publicar/index.html: un solo archivo, sin pedidos a la red.
// Uso: npm install && npm run armar
// npm run variantes: además deja local/Las-mellis-A.html y -B.html para jugarlas con doble clic (no se publican).
const fs = require('fs'), path = require('path'), es = require('esbuild')
const S = path.join(__dirname, 'src'), V = path.join(__dirname, 'fuentes/letras')
const b = (t) => Buffer.from(t.buffer).toString('base64')
function rig(n) {
  const d = JSON.parse(fs.readFileSync(`${S}/${n}-rig.json`))
  for (const r of Object.values(d.poses)) {
    // Los pesos de cada vértice suman exactamente 255.
    const w = Uint8Array.from(r.bw, (x) => Math.round(x * 255))
    for (let i = 0; i < w.length; i += 4) {
      let k = i
      for (let j = i + 1; j < i + 4; j++) if (w[j] > w[k]) k = j
      w[k] += 255 - (w[i] + w[i + 1] + w[i + 2] + w[i + 3])
    }
    Object.assign(r, { v: b(Int16Array.from(r.v)), bi: b(Uint8Array.from(r.bi)), bw: b(w), i: b(Uint16Array.from(r.i)) })
  }
  return d
}
const uri = (f, m) => `data:${m};base64,` + fs.readFileSync(f).toString('base64')
const img = Object.fromEntries(fs.readdirSync(S + '/webp').map((f) => [f.slice(0, -5), uri(`${S}/webp/${f}`, 'image/webp')]))
const js = es.buildSync({ entryPoints: [S + '/juego.mjs'], bundle: true, write: false, minify: true, charset: 'utf8', format: 'iife', target: 'es2022' }).outputFiles[0].text
const todo = `const A=${JSON.stringify({ img, lois: rig('lois'), mellis: rig('mellis') })};${js}`.replaceAll('</script', '<\\/script')
const VERSION = require('./package.json').version
const html = fs.readFileSync(S + '/pagina.html', 'utf8')
  .replace('%LILITA%', () => uri(V + '/lilita-one-latin-400-normal.woff2', 'font/woff2'))
  .replace('%NUNITO%', () => uri(V + '/nunito-latin-900-normal.woff2', 'font/woff2'))
  .replace('%VERSION%', () => VERSION)
  .replace('%JS%', () => todo)
fs.writeFileSync(path.join(__dirname, 'publicar/index.html'), html)
if (process.argv.includes('variantes')) {
  fs.mkdirSync(path.join(__dirname, 'local'), { recursive: true })
  for (const v of ['a', 'b']) fs.writeFileSync(path.join(__dirname, `local/Las-mellis-${v.toUpperCase()}.html`), html.replace('<script>const A=', () => `<script>const VARIANTE='${v}',A=`))
}
console.log('publicar/index.html', VERSION, (html.length / 1e6).toFixed(2), 'MB')
