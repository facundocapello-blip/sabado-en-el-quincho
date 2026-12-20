// Hoja de poses para revisar el dibujo: avanza el motor a mano (no mide fluidez).
// Uso: node hoja.cjs salida.jpg cuadros cada "x0,y0,x1,y1" columnas "guion"
const { chromium } = require('playwright'), path = require('path'), fs = require('fs')
const [, , out, n = 24, cada = 4, caja = '380,130,800,600', col = 6, guion = "j.tirar('pure',...j.mellis.ema.boca,548,372)"] = process.argv
;(async () => {
  const b = await chromium.launch({ channel: 'msedge' })
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 600 } })
    p.on('pageerror', (e) => console.log('ERROR', e.message))
    p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log(m.type(), m.text()) })
    await p.goto(require('url').pathToFileURL(path.join(__dirname, '../publicar/index.html')).href + '?prueba&semilla=7')
    await p.waitForFunction(() => window.__juego)
    const d = await p.evaluate(({ n, cada, caja, col, guion }) => {
      const j = __juego, [x0, y0, x1, y1] = caja, w = x1 - x0, h = y1 - y0
      j.parar(); document.querySelector('#titulo').hidden = true
      for (let i = 0; i < 40; i++) j.paso(1 / 60)
      new Function('j', guion)(j)
      const c = document.createElement('canvas'); c.width = w * col; c.height = h * Math.ceil(n / col)
      const g = c.getContext('2d'); g.font = '16px sans-serif'
      for (let i = 0; i < n; i++) {
        for (let k = 0; k < cada; k++) j.paso(1 / 60)
        const X = i % col * w, Y = Math.floor(i / col) * h
        g.drawImage(document.querySelector('#lienzo'), x0, y0, w, h, X, Y, w, h)
        g.strokeText(i + ' ' + j.lois.estado, X + 6, Y + 18); g.fillStyle = '#fff'; g.fillText(i + ' ' + j.lois.estado, X + 6, Y + 18)
      }
      return c.toDataURL('image/jpeg', .9)
    }, { n: +n, cada: +cada, caja: caja.split(',').map(Number), col: +col, guion })
    fs.writeFileSync(out, Buffer.from(d.split(',')[1], 'base64'))
  } finally { await b.close() }
})()
