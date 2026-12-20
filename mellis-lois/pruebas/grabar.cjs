// Graba la partida real con el screencast de Edge (cuadros con su hora). Uso: node grabar.cjs antes|despues normal|lento carpeta
// Lento: en las dos versiones el reloj de la página corre a un cuarto; se siguen dibujando todos los cuadros.
const { abrir, jugarNueva, jugarVieja } = require('./partida.cjs'), fs = require('fs'), path = require('path')
const [, , cual, modo, dir] = process.argv, L = modo === 'lento' ? .25 : 1
;(async () => {
  const out = path.join(dir, `${cual}-${modo}`); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true })
  const marcas = []
  const { b, c, p, errores } = await abrir(cual, {
    escala: 1, w: 1266, h: 585, // misma proporción que 844×390, con más definición
    antesDeCargar: async (p, c) => {
      if (L === 1) return
      await p.addInitScript((L) => {
        const pn = performance.now.bind(performance), raf = requestAnimationFrame.bind(window), st = setTimeout.bind(window)
        performance.now = () => pn() * L
        window.requestAnimationFrame = (f) => raf((t) => f(t * L))
        window.setTimeout = (f, ms, ...a) => st(f, (ms || 0) / L, ...a)
        const an = Element.prototype.animate
        Element.prototype.animate = function (...a) { const x = an.apply(this, a); x.playbackRate = L; return x }
      }, L)
    },
  })
  try {
    const cdp = await c.newCDPSession(p)
    if (L !== 1) { await cdp.send('Animation.enable'); await cdp.send('Animation.setPlaybackRate', { playbackRate: L }) }
    await (cual === 'antes' ? p.waitForSelector('[data-act=jugar]:not([disabled])') : p.waitForFunction(() => window.__juego))
    await p.waitForTimeout(700)
    let n = 0; const tiempos = [], escribe = []
    cdp.on('Page.screencastFrame', (f) => {
      const i = n++
      tiempos.push(f.metadata.timestamp)
      escribe.push(fs.promises.writeFile(path.join(out, String(i).padStart(5, '0') + '.jpg'), Buffer.from(f.data, 'base64')))
      cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {})
    })
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, everyNthFrame: 1 })
    const nota = (que) => marcas.push({ que, t: Date.now() / 1000 })
    nota('inicio')
    if (cual === 'antes') await jugarVieja(p, { hasta: modo === 'lento' ? 1 : 7 })
    else await jugarNueva(p, { seg: modo === 'lento' ? 5 : 20, fallas: modo === 'lento' ? [1] : [3, 12], alPaso: (a) => nota(a.que) })
    nota('fin'); await p.waitForTimeout(modo === 'lento' ? (cual === 'antes' ? 23000 : 100) : 1200)
    await cdp.send('Page.stopScreencast'); await Promise.all(escribe)
    fs.writeFileSync(path.join(out, 'tiempos.json'), JSON.stringify({ tiempos, marcas }))
    console.log(cual, modo, n, 'cuadros', (tiempos.at(-1) - tiempos[0]).toFixed(1), 's', marcas.map((m) => m.que + '@' + (m.t - tiempos[0]).toFixed(1)).join(' '), errores)
  } finally { await b.close() }
})()
