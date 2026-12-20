// Uso: node medir.cjs [corridas] [antes|despues]  (sin argumentos: una corrida de las dos)
// Fluidez real: deltas de performance.now() en cada requestAnimationFrame, jugando de verdad y sin grabar.
const { abrir, jugarNueva, jugarVieja } = require('./partida.cjs'), fs = require('fs'), path = require('path')
const pct = (a, q) => a[Math.min(a.length - 1, Math.floor(a.length * q))]
;(async () => {
  const N = +(process.argv[2] || 1), cuales = process.argv[3] ? [process.argv[3]] : ['antes', 'despues']
  const sal = path.join(__dirname, 'medicion.json'), todo = process.argv[3] && fs.existsSync(sal) ? JSON.parse(fs.readFileSync(sal)) : {}
  for (const carga of [1, 4]) for (const cual of cuales) for (let k = 1; k <= N; k++) {
    const { b, c, p, errores, red } = await abrir(cual)
    try {
      const cdp = await c.newCDPSession(p)
      if (carga > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: carga })
      await p.waitForTimeout(1200)
      await p.evaluate(() => { window.__d = []; let u = performance.now(); const f = () => { const t = performance.now(); __d.push(t - u); u = t; requestAnimationFrame(f) }; requestAnimationFrame(f) })
      const gpu = await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl'), e = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER) })
      const desde = await p.evaluate(() => __d.length)
      if (cual === 'antes') await jugarVieja(p, { hasta: 8 }); else await jugarNueva(p, { seg: 26 })
      const crudo = await p.evaluate((n) => __d.slice(n), desde)
      // El primer toque abre el audio y cambia de pantalla: se informa aparte del resto de la partida.
      const largos = []
      let t = 0, maxJuego = 0
      for (const x of crudo) { if (t > 1500) { maxJuego = Math.max(maxJuego, x); if (x > 70) largos.push(`${x.toFixed(0)}@${(t / 1000).toFixed(1)}s`) } t += x }
      const d = [...crudo].sort((x, y) => x - y)
      const r = { cuadros: d.length, seg: +(d.reduce((x, y) => x + y, 0) / 1000).toFixed(1), p50: pct(d, .5), p95: pct(d, .95), p99: pct(d, .99), max: d.at(-1), maxJuego: +maxJuego.toFixed(1), largos, mas20: d.filter((x) => x > 20).length, mas33: d.filter((x) => x > 33.4).length, errores, red: red.length, gpu }
      for (const k of ['p50', 'p95', 'p99', 'max']) r[k] = +r[k].toFixed(1)
      todo[`${cual} cpu÷${carga}` + (N > 1 ? ` #${k}` : '')] = r; console.log(cual, 'cpu÷' + carga, JSON.stringify(r))
    } finally { await b.close() }
  }
  fs.writeFileSync(sal, JSON.stringify(todo, null, 1))
})()
