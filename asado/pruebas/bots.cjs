// Jugadores simulados: ¿planificar rinde más que tocar por tocar?   node bots.cjs [barrido]
const G = require('../src/reglas.js'), { R, CORTES } = G
// modo: 'uno' (sirve cada corte), 'azar' (llena la parrilla y sirve con criterio), 'plan' (sincroniza tandas)
function jugar(seed, { modo, error }) {
  const s = G.nuevo(seed), r = G.azar(seed * 7 + 1), desvio = new Map(), dt = 1 / 30
  let libre = 0, F = 0
  const meta = c => { const k = c.id * 2 + c.lado; if (!desvio.has(k)) desvio.set(k, (r() + r() - 1) * error); return CORTES[c.k].lado * 1.02 + desvio.get(k) }
  const falta = c => Math.max(0, CORTES[c.k].lado - c.lados[c.lado]) + (c.lado ? 0 : CORTES[c.k].lado)
  while (!s.fin) {
    G.paso(s, dt); if (s.fin || s.t < libre) continue
    const hecho = () => { libre = s.t + .35 }
    const i = s.parrilla.findIndex(c => c && (c.quemado || c.lados[c.lado] >= meta(c)))
    if (i >= 0 && G.tocar(s, i)) { hecho(); continue }
    const fuego = s.parrilla.filter(c => c && !c.quemado)
    if (s.tabla.length) {
      const vida = Math.min(...s.tabla.filter(c => G.cuenta(s, c)).map(c => R.caliente - (s.t - c.salio)))
      const viene = fuego.some(c => falta(c) + .5 < vida)
      if (modo === 'uno' || !viene || s.t > R.segundos - .6) { G.servir(s); hecho(); continue }
    }
    if (!s.parrilla.includes(null)) continue
    const op = s.mano.map((k, n) => ({ n, d: CORTES[k].lado * 2 + .4 })).filter(o => s.t + o.d < R.segundos - .3).sort((a, b) => b.d - a.d)
    if (!op.length) continue
    let o
    if (modo !== 'plan') o = op[Math.floor(r() * op.length)]
    else {
      if (!fuego.length || F < s.t) { o = op[0]; F = s.t + o.d }
      else {
        const resta = F - s.t
        o = op.find(o => Math.abs(o.d - resta) < .8)
        if (!o && fuego.length >= 3) { o = op.find(o => o.d > resta + R.caliente); }
      }
    }
    if (o) { G.poner(s, o.n); hecho() }
  }
  return s
}
const N = 300
function prom(o) { const a = []; let q = 0, x = 0, n = 0; for (let i = 1; i <= N; i++) { const s = jugar(i, o); a.push(s.puntos); q += s.quemados; for (const t of s.tandas) { x += t.n; n++ } } a.sort((p, q) => p - q); return { medio: a[N >> 1], p10: a[N / 10], p90: a[N * .9], quemados: +(q / N).toFixed(2), xMedio: +(x / n).toFixed(1), tandas: +(n / N).toFixed(1) } }
function tabla(errs = [['preciso', .3], ['normal', 1.2], ['torpe', 2.6]]) { const f = {}; for (const [n, error] of errs) for (const modo of ['uno', 'azar', 'plan']) f[`${n} · ${modo}`] = prom({ modo, error }); return f }
if (process.argv[2] === 'barrido') {
  for (const [m, ap] of Object.entries({ lineal: [1, 1, 2, 3, 4, 5, 6], medio: [1, 1, 2, 4, 6, 8, 10], doble: [1, 1, 2, 4, 8, 12, 16] })) for (const caliente of [2.5, 3, 3.5, 4]) { R.aplauso = ap; R.caliente = caliente
    for (const e of [.3, 1.2, 2.6]) { const t = Object.values(tabla([['n', e]])); console.log(m, caliente, 'error', e, ...['uno', 'azar', 'plan'].map((k, i) => `| ${k} ${t[i].medio} (${t[i].p10}-${t[i].p90}) x${t[i].xMedio} q${t[i].quemados}`), '| plan/azar', (t[2].medio / t[1].medio).toFixed(2)) } }
} else console.table(tabla())
module.exports = { jugar }
