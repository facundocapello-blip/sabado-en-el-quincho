const { abrir, jugarNueva } = require('./partida.cjs'), fs = require('fs')
;(async () => {
  const out = process.argv[2] || require('os').tmpdir(), { b, p, errores, red } = await abrir('despues')
  try {
    await p.waitForFunction(() => window.__juego); await p.waitForTimeout(900)
    await p.screenshot({ path: out + '/c-titulo.png' })
    const vistos = {}
    const r = await jugarNueva(p, { seg: 26, alPaso: async (a) => { if ((vistos[a.que] = (vistos[a.que] || 0) + 1) > 2) return; await p.waitForTimeout(a.que === 'falla' ? 430 : 170); await p.screenshot({ path: `${out}/c-${a.que}${vistos[a.que]}.png` }) } })
    console.log(r, await p.evaluate(() => { const { puntos, combo, robos, enojo, bocados, estrellas } = __juego.s; return { puntos, combo, robos, enojo, bocados, estrellas } }), vistos)
    await p.waitForFunction(() => __juego.s.fin, null, { timeout: 60000 }); await p.waitForTimeout(1500)
    await p.screenshot({ path: out + '/c-final.png' })
    await p.tap('#otra'); await p.waitForTimeout(700); await p.tap('#bpausa'); await p.waitForTimeout(250)
    await p.screenshot({ path: out + '/c-pausa.png' })
    console.log('errores', errores, 'red', red)
  } finally { await b.close() }
})()
