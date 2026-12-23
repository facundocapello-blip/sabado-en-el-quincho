// Juega una partida real con toques en pantalla (celular y escritorio) y saca capturas.  node jugarla.cjs <carpeta>
const { chromium } = require('playwright'), path = require('path'), out = process.argv[2]
;(async () => {
  const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] })
  const una = async (n, vp, movil) => {
    const c = await b.newContext({ viewport: vp, hasTouch: movil, isMobile: movil, deviceScaleFactor: movil ? 2 : 1 }), p = await c.newPage(), err = []
    p.on('pageerror', e => err.push(e.message)); p.on('console', m => m.type() === 'error' && err.push(m.text()))
    await p.goto('file:///' + path.resolve(__dirname, '../publicar/index.html').replace(/\\/g, '/')); await p.waitForTimeout(400)
    const foto = k => p.screenshot({ path: `${out}/${n}-${k}.png` }); await foto('0')
    await p.fill('#quien', 'Bot'); await (movil ? p.tap('#jugar') : p.click('#jugar'))
    const toque = async (x, y) => { const r = await p.evaluate(() => { const r = document.querySelector('#c').getBoundingClientRect(); return [r.left, r.top, r.width, r.height, __p.W] }); const X = r[0] + x / r[4] * r[2], Y = r[1] + y / 720 * r[3]; return movil ? p.touchscreen.tap(X, Y) : p.mouse.click(X, Y) }
    let F = 0, k = 1, prox = 0, sirvio = false; const t0 = Date.now()
    while (Date.now() - t0 < 80000) {
      const q = await p.evaluate(() => { const s = __p.s, L = k => Reglas.CORTES[k].lado; return { m: __p.modo, t: s.t, par: s.parrilla.map(c => c && { q: c.quemado, v: Reglas.coccion(c), f: Math.max(0, L(c.k) - c.lados[c.lado]) + (c.lado ? 0 : L(c.k)) }), mano: s.mano.map(k => L(k) * 2), tab: s.tabla.map(c => 4 - (s.t - c.salio)), x: [0, 1, 2, 3].map(__p.lugarX), LY: __p.LY, c: [0, 1, 2].map(__p.carta), b: __p.boton(), v: Reglas.valor(s).n, ev: s.tandas.length } })
      if (q.m !== 'juego') break
      if (q.t > prox) { prox = q.t + 4.2; await foto(k++) }
      const i = q.par.findIndex(c => c && (c.q || c.v > .98)); if (i >= 0) { await toque(q.x[i], q.LY); await p.waitForTimeout(60); continue }
      if (q.tab.length) { const vida = Math.min(...q.tab); if (!q.par.some(c => c && c.f + .6 < vida)) { if (q.v >= 3 && !sirvio) { await foto('antes'); } await toque(q.b.x + 120, q.b.y + 90); if (q.v >= 3 && !sirvio) { sirvio = true; await p.waitForTimeout(260); await foto('aplauso') } continue } }
      const n = q.par.filter(Boolean).length
      if (n < 4) { const o = q.mano.map((d, j) => ({ d: d + .4, j })).sort((a, b) => b.d - a.d); let e = !n || F < q.t ? (F = q.t + o[0].d, o[0]) : o.find(o => Math.abs(o.d - (F - q.t)) < .8); if (e && q.t + e.d < 60) { await toque(q.c[e.j].x + 70, q.c[e.j].y + 90); await p.waitForTimeout(60); continue } }
      await p.waitForTimeout(25)
    }
    await p.waitForSelector('#final:not([hidden])', { timeout: 5000 }); await foto('final')
    const r = await p.evaluate(() => ({ p: __p.s.puntos, n: __p.s.mejor, tandas: __p.s.tandas.map(t => t.n).join(), q: __p.s.quemados, tabla: document.querySelector('#tabla').innerText, det: document.querySelector('#detalle').textContent }))
    await (movil ? p.tap('#otra') : p.click('#otra')); await p.waitForTimeout(300); const rev = await p.evaluate(() => [__p.modo, __p.s.puntos, __p.s.t < 1])
    await p.keyboard.press('Escape'); const pa = await p.evaluate(() => __p.modo); const t1 = await p.evaluate(() => __p.s.t); await p.waitForTimeout(400); const quieta = t1 === await p.evaluate(() => __p.s.t); await foto('pausa')
    await p.click('#seguir'); await p.keyboard.press('q'); await p.waitForTimeout(100); const tecla = await p.evaluate(() => __p.modo + ' ' + __p.s.parrilla.filter(Boolean).length)
    const cuadros = await p.evaluate(() => new Promise(r => { const a = []; let u = performance.now(); const f = t => { a.push(t - u); u = t; a.length < 180 ? requestAnimationFrame(f) : (a.sort((x, y) => x - y), r([a[90].toFixed(1), a[174].toFixed(1)])) }; requestAnimationFrame(f) }))
    console.log(n, JSON.stringify({ ...r, rev, pa, quieta, tecla, cuadros, err })); await c.close()
  }
  const r = await Promise.allSettled([una('cel', { width: 844, height: 390 }, true), una('pc', { width: 1280, height: 720 }, false)])
  r.forEach(x => x.reason && console.log('FALLO', String(x.reason).slice(0, 400))); await b.close()
})()
