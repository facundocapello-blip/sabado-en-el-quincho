// Juega con toques reales y graba una versión. El mismo jugador en todas: deja vencer el segundo pedido y atiende el resto.
// Uso: node comparar.cjs archivo.html "" |a|b carpeta segundos   (sin segundos de grabación: solo revisa errores)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), url = require('url')
const [, , archivo, v, dir, seg = 24, graba = 'si'] = process.argv
;(async () => {
  const b = await chromium.launch({ channel: 'msedge' })
  try {
    const c = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true }), p = await c.newPage(), errores = [], red = []
    p.on('pageerror', (e) => errores.push(e.message)); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && errores.push(m.text()))
    p.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) red.push(r.url()) })
    await p.goto(url.pathToFileURL(path.resolve(archivo)).href + '?prueba&semilla=21' + (v ? '&v=' + v : '')); await p.waitForSelector('#jugar:not([disabled])')
    const out = path.join(dir, 'v-' + (v || 'publicada')); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true })
    const tiempos = [], escribe = [], cdp = await c.newCDPSession(p)
    cdp.on('Page.screencastFrame', (f) => { const i = tiempos.push(f.metadata.timestamp) - 1; escribe.push(fs.promises.writeFile(path.join(out, String(i).padStart(5, '0') + '.jpg'), Buffer.from(f.data, 'base64'))); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}) })
    await p.tap('#jugar')
    if (graba === 'si') await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 85, everyNthFrame: 1 })
    const cuenta = {}
    while (true) {
      const a = await p.waitForFunction((seg) => {
        const j = __juego, s = j.s; window.__n ??= { n: 0, visto: null }
        if (s.fin || s.t > seg) return { fin: true, t: s.t, perdio: s.fin, bocados: s.bocados, robos: s.robos, enojo: s.enojo, besos: j.s.puntos }
        const dar = (q) => j.aPantalla(j.mellis[q].centro[0], 380)
        if (s.especial?.tipo === 'pizza') return !s.especial.lista && s.especial.e > .9 ? { que: 'pizza', a: dar('ema'), b: dar('valen') } : null
        if (j.esp && !j.esp.lista && s.especial?.e > .75) return { que: s.especial.tipo, a: j.aPantalla(j.esp.x, j.esp.y) }
        for (const q of ['ema', 'valen']) { const m = s.mellis[q]
          if (m.fase !== 'pide') { if (m.cuenta) m.cuenta = 0; continue }
          if (!m.cuenta) m.cuenta = ++window.__n.n
          if (m.cuenta !== 2 && m.e / m.dur > .66) return { que: 'come', a: dar(q) } }
        return null
      }, +seg, { timeout: 60000 }).then((h) => h.jsonValue())
      if (a.fin) { console.log(v || 'publicada', JSON.stringify(a), JSON.stringify(cuenta)); break }
      cuenta[a.que] = (cuenta[a.que] || 0) + 1
      await p.touchscreen.tap(...a.a); if (a.b) await p.touchscreen.tap(...a.b)
    }
    if (graba === 'si') { await cdp.send('Page.stopScreencast'); await Promise.all(escribe); fs.writeFileSync(path.join(out, 'tiempos.json'), JSON.stringify({ tiempos })); console.log(' ', tiempos.length, 'cuadros,', (tiempos.length / (tiempos.at(-1) - tiempos[0])).toFixed(0), 'por segundo') }
    console.log('  errores', errores, 'red', red); process.exitCode = errores.length || red.length ? 1 : 0
  } finally { await b.close() }
})()
