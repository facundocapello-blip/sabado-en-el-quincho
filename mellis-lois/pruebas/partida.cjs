// Partida real en Edge con toques reales; nunca reemplaza requestAnimationFrame.
// Se usa para probar, medir y grabar las dos versiones de la misma manera.
const { chromium } = require('playwright'), path = require('path'), url = require('url')
const L = path.join(__dirname, '..')
exports.ARCHIVO = { antes: path.join(L, 'fuentes/version-anterior.html'), despues: path.join(L, 'publicar/index.html') }
exports.abrir = async (cual, { escala = 2, query = '', antesDeCargar, args = [], w = 844, h = 390 } = {}) => {
  const b = await chromium.launch({ channel: 'msedge', args })
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: escala, isMobile: true, hasTouch: true })
  const p = await c.newPage(), errores = [], red = []
  p.on('pageerror', (e) => errores.push(e.message))
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errores.push(m.text()) })
  p.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) red.push(r.url()) })
  if (antesDeCargar) await antesDeCargar(p, c)
  await p.goto(url.pathToFileURL(exports.ARCHIVO[cual]).href + (cual === 'antes' ? '?prueba' : '?prueba&semilla=21' + query))
  return { b, c, p, errores, red }
}
/** Juega la versión nueva. fallas: en qué pedido se equivoca a propósito. */
exports.jugarNueva = async (p, { seg, fallas = [3, 9, 17], alPaso, lento = 1 }) => {
  await p.waitForFunction(() => window.__juego)
  await p.tap('#jugar')
  let n = 0
  while (true) {
    const falla = fallas.includes(n)
    const a = await p.waitForFunction(({ falla, seg }) => {
      const j = window.__juego, s = j.s
      const sano = [j.lois, j.mellis.ema, j.mellis.valen].every((v) => Object.values(v.esq).every((e) => e.datos.every(Number.isFinite)) && v.boca.every(Number.isFinite))
      if (!sano) throw new Error('matriz inválida en t=' + s.t)
      if (s.fin || s.t > seg) return { fin: true, t: s.t }
      const dar = (q) => j.aPantalla(j.mellis[q].centro[0], 380)
      if (s.especial?.tipo === 'pizza') return !s.especial.lista && s.especial.e > .9 ? { que: 'pizza', a: dar('ema'), b: dar('valen') } : null
      if (j.esp && !j.esp.lista && s.especial.e > .75) return { que: s.especial.tipo, a: j.aPantalla(j.esp.x, j.esp.y) }
      for (const q of ['ema', 'valen']) {
        const m = s.mellis[q]
        if (falla ? m.fase === 'juega' && m.e > .2 : m.fase === 'pide' && m.e / m.dur > .66) return { que: falla ? 'falla' : 'come', a: dar(q) }
      }
      return null
    }, { falla, seg }, { timeout: 60000 }).then((h) => h.jsonValue())
    if (a.fin) return a
    await p.touchscreen.tap(...a.a)
    if (a.b) await p.touchscreen.tap(...a.b)
    n++
    if (alPaso) await alPaso(a, n)
  }
}
/** Juega la versión anterior con los mismos tipos de acierto y error. */
exports.jugarVieja = async (p, { hasta = 7, fallas = [0, 5] } = {}) => {
  const { width: w, height: h } = p.viewportSize()
  await p.tap('[data-act=jugar]')
  for (let i = 0; i < hasta; i++) {
    await p.waitForFunction((i) => { const s = __minuto.estado(); return s.indice === i && ['bocado', 'reto', 'compartir'].includes(s.fase) }, i, { timeout: 60000 })
    const s = await p.evaluate(() => __minuto.estado())
    if (s.fase === 'bocado') {
      await p.waitForSelector('.turno.ya:not([hidden])', { timeout: 60000 })
      await p.touchscreen.tap((s.quien === 'ema') !== fallas.includes(i) ? .296 * w : .699 * w, .505 * h)
    } else {
      const r = await p.locator(s.fase === 'compartir' ? '.pedido' : '.desafio').boundingBox()
      await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2)
    }
  }
}
