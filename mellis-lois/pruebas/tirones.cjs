// Busca la causa de los tirones: juega de verdad con la traza de Edge prendida y muestra qué corría durante cada cuadro largo.
// Uso: node tirones.cjs [corridas] [umbral ms] [segundos]
const { abrir, jugarNueva } = require('./partida.cjs')
const [, , N = 3, UMBRAL = 70, SEG = 26] = process.argv
;(async () => {
  for (let k = 0; k < +N; k++) {
    const { b, p, errores } = await abrir('despues')
    try {
      await p.waitForFunction(() => window.__juego); await p.waitForTimeout(1200)
      await b.startTracing(p, { categories: ['-*', 'toplevel', 'devtools.timeline', 'disabled-by-default-devtools.timeline', 'blink.user_timing', 'v8', 'gpu', 'viz', 'audio', 'blink', 'webaudio', '__metadata'] })
      await p.evaluate((U) => {
        let u = performance.now()
        const f = () => { const t = performance.now(); if (t - u > U) performance.measure(`TIRON t=${__juego.s.t.toFixed(2)} lois=${__juego.lois.estado}`, { start: u, end: t }); u = t; requestAnimationFrame(f) }
        requestAnimationFrame(f)
      }, +UMBRAL)
      await jugarNueva(p, { seg: +SEG })
      const ev = JSON.parse((await b.stopTracing()).toString()).traceEvents
      const nom = {}, pro = {}
      for (const e of ev) if (e.ph === 'M') { if (e.name === 'thread_name') nom[e.pid + '/' + e.tid] = e.args.name; if (e.name === 'process_name') pro[e.pid] = e.args.name }
      const t0 = ev.reduce((m, e) => e.ts > 0 && e.ph !== 'M' ? Math.min(m, e.ts) : m, Infinity)
      const tir = ev.filter((e) => e.ph === 'b' && e.name.startsWith('TIRON'))
      console.log(`== corrida ${k + 1}: ${tir.length} tirones`, errores)
      for (const t of tir) {
        const fin = ev.find((e) => e.ph === 'e' && e.name === t.name && e.ts >= t.ts), a = t.ts, z = fin ? fin.ts : a + 3e5
        console.log(`-- ${t.name} ${((z - a) / 1000).toFixed(0)} ms, en traza ${((a - t0) / 1e6).toFixed(2)} s`)
        ev.filter((e) => e.ph === 'X' && e.dur > 12000 && e.ts < z && e.ts + e.dur > a).sort((x, y) => y.dur - x.dur).slice(0, 14)
          .forEach((e) => console.log(`   ${(e.dur / 1000).toFixed(0).padStart(5)} ms  +${((e.ts - a) / 1000).toFixed(0)}  ${pro[e.pid]}/${nom[e.pid + '/' + e.tid]}  ${e.name}  ${JSON.stringify(e.args).slice(0, 150)}`))
      }
    } finally { await b.close() }
  }
})()
