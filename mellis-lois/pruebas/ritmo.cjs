// Cuántos cuadros por segundo da el navegador en una página vacía, según cómo se abra.
const { chromium } = require('playwright')
const casos = {
  'headless': {},
  'headless sin ahorro': { args: ['--disable-features=BatterySaverModeAvailable,BatterySaverModeRenderTuning,msEfficiencyMode,msEdgeEfficiencyMode'] },
}
;(async () => {
  for (const [n, o] of Object.entries(casos)) {
    try {
      const b = await chromium.launch({ channel: 'msedge', ...o }), p = await b.newPage()
      const r = await p.evaluate(() => new Promise((ok) => { const d = []; let u = performance.now(); const f = () => { const t = performance.now(); d.push(t - u); u = t; d.length < 120 ? requestAnimationFrame(f) : ok(d.sort((a, b) => a - b)[60]) }; requestAnimationFrame(f) }))
      console.log(n, 'p50 vacío', r.toFixed(1), 'ms'); await b.close()
    } catch (e) { console.log(n, e.message.split('\n')[0]) }
  }
})()
