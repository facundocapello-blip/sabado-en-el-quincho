// Comprueba que el audio arranca con el primer toque y que sale señal. También mide la carga.
const { abrir } = require('./partida.cjs')
;(async () => {
  const { b, p, errores } = await abrir('despues', { antesDeCargar: (p) => p.addInitScript(() => {
    const con = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (d, ...r) {
      if (d === this.context.destination && !window.__an) { window.__cx = this.context; window.__an = this.context.createAnalyser(); con.call(this, window.__an); this.context.suspend() /* como un teléfono: callado hasta el primer toque */ }
      return con.call(this, d, ...r)
    }
  }) })
  try {
    await p.waitForSelector('#jugar:not([disabled])')
    console.log('listo para jugar a los', await p.evaluate(() => Math.round(performance.now())), 'ms; audio antes de tocar:', await p.evaluate(() => __cx?.state))
    await p.tap('#jugar')
    const pico = await p.evaluate(async () => { const a = new Float32Array(2048); let m = 0; const t = performance.now(); while (performance.now() - t < 5000) { __an.getFloatTimeDomainData(a); for (const v of a) m = Math.max(m, Math.abs(v)); await new Promise(requestAnimationFrame) } return m })
    console.log('después de tocar:', await p.evaluate(() => __cx.state), 'pico', pico.toFixed(3), errores)
    process.exitCode = pico > .01 && !errores.length ? 0 : 1
  } finally { await b.close() }
})()
