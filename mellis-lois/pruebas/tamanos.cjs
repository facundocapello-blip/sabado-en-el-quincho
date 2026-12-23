// Uso: node tamanos.cjs [carpeta] [a|b]
// Teclado, mouse, caricia a Lois, pausa al girar y encuadre en varios tamaños.
const { chromium } = require('playwright'), { ARCHIVO } = require('./partida.cjs'), assert = require('assert/strict')
;(async () => {
  const out = process.argv[2] || require('os').tmpdir(), b = await chromium.launch({ channel: 'msedge' })
  try {
    const U = require('url').pathToFileURL(ARCHIVO.despues).href + '?prueba&semilla=21' + (process.argv[3] ? '&v=' + process.argv[3] : '')
    for (const [w, h] of [[1366, 768], [667, 375], [1024, 768], [932, 430]]) {
      const p = await b.newPage({ viewport: { width: w, height: h } }), err = []
      p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => m.type() === 'error' && err.push(m.text()))
      await p.goto(U); await p.waitForFunction(() => window.__juego); await p.click('#jugar')
      await p.waitForFunction(() => __juego.s.mellis.ema.fase === 'pide' && __juego.s.mellis.ema.e / __juego.s.mellis.ema.dur > .65)
      await p.keyboard.press('ArrowLeft')
      assert.equal(await p.evaluate(() => __juego.s.estrellas), 1, 'teclado')
      await p.waitForFunction(() => __juego.s.mellis.valen.fase === 'pide')
      const [x, y] = await p.evaluate(() => __juego.aPantalla(__juego.mellis.valen.centro[0], 380)); await p.mouse.click(x, y)
      assert.equal(await p.evaluate(() => __juego.s.bocados), 2, 'mouse')
      const [lx, ly] = await p.evaluate(() => __juego.aPantalla(640, 560)); await p.mouse.click(lx, ly)
      assert.equal(await p.evaluate(() => __juego.lois.estado), 'mimo', 'caricia')
      await p.waitForTimeout(250); await p.screenshot({ path: `${out}/t-${w}.png` })
      await p.keyboard.press('Escape'); assert(await p.isVisible('#pausa')); const t = await p.evaluate(() => __juego.s.t)
      await p.waitForTimeout(200); assert.equal(await p.evaluate(() => __juego.s.t), t, 'pausa'); await p.keyboard.press('Escape'); assert(!await p.isVisible('#pausa'))
      console.log(w + '×' + h, 'OK', err); await p.close()
    }
    const p = await b.newPage({ viewport: { width: 390, height: 844 } }); await p.goto(U); await p.waitForFunction(() => window.__juego)
    assert(await p.isVisible('#girar')); console.log('vertical: pide girar OK')
  } finally { await b.close() }
})()
