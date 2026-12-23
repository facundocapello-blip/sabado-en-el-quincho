// Jugador distraído: quema, deja enfriar, sirve de a uno y gira el celular.  node descuidos.cjs <carpeta>
const { chromium } = require('playwright'), path = require('path'), assert = require('assert'), out = process.argv[2]
;(async () => {
  const b = await chromium.launch({ channel: 'msedge', headless: true }), p = await (await b.newContext({ viewport: { width: 667, height: 375 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })).newPage(), err = []
  p.on('pageerror', e => err.push(e.message)); await p.goto('file:///' + path.resolve(__dirname, '../publicar/index.html').replace(/\\/g, '/')); await p.waitForTimeout(300)
  const foto = k => p.screenshot({ path: `${out}/d-${k}.png` }), ver = (f, a) => p.waitForFunction(f, a, { timeout: 30000 })
  await foto('inicio'); await p.tap('#jugar')
  await p.keyboard.press('q'); await p.keyboard.press('w'); await p.keyboard.press('e'); await p.keyboard.press('q'); await p.waitForTimeout(400); await p.keyboard.press('w'); await foto('llena')
  assert.equal(await p.evaluate(() => __p.s.parrilla.filter(Boolean).length), 4)
  await p.keyboard.press(' '); assert.equal(await p.evaluate(() => __p.s.tandas.length), 0, 'sin tabla no sirve')
  await ver(() => __p.s.quemados >= 2); await foto('quemado')
  const q = await p.evaluate(() => __p.s.parrilla.findIndex(c => c.quemado)); await p.keyboard.press(String(q + 1)); assert.equal(await p.evaluate(i => __p.s.parrilla[i], q), null)
  await p.keyboard.press('q'); await p.waitForTimeout(450); await p.keyboard.press(String(q + 1)); await p.waitForTimeout(450); await p.keyboard.press(String(q + 1))
  assert.equal(await p.evaluate(() => __p.s.tabla.length), 1); await ver(() => __p.s.tabla[0].frio); await foto('frio'); await p.keyboard.press(' ')
  const t = await p.evaluate(() => __p.s.tandas[0]); assert.ok(t.n === 0 && t.x === 1 && t.total < 30, JSON.stringify(t)); await p.waitForTimeout(300); await foto('servido-frio')
  await p.setViewportSize({ width: 375, height: 667 }); await p.waitForTimeout(200); await foto('vertical'); assert.equal(await p.evaluate(() => __p.modo), 'pausa')
  await p.setViewportSize({ width: 667, height: 375 }); await p.click('#seguir'); assert.equal(await p.evaluate(() => __p.modo), 'juego')
  assert.deepEqual(err, []); console.log('descuidos OK', JSON.stringify(t)); await b.close()
})().catch(e => { console.log('FALLO', String(e).slice(0, 500)); process.exit(1) })
