// «Que salga todo junto» · reglas puras (PRUEBA DESCARTABLE). Sin DOM, sin azar suelto.
(function (root) {
  const CORTES = {
    vacio: { nombre: 'Vacío', lado: 8, pts: 150 },
    asado: { nombre: 'Tira', lado: 6.5, pts: 130 },
    chori: { nombre: 'Chorizo', lado: 4.5, pts: 80 },
    morci: { nombre: 'Morcilla', lado: 3.6, pts: 70 },
    provo: { nombre: 'Provoleta', lado: 2.6, pts: 100 },
  }
  const R = { segundos: 60, lugares: 4, mano: 3, tabla: 6, caliente: 4, aplauso: [1, 1, 2, 4, 8, 16, 32], bien0: .65, punto0: .85, punto1: 1.22, pasado: 1.5, quema: 1.8 }

  function azar(seed) { // mulberry32
    return () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  }
  function nuevo(seed) {
    const s = { t: 0, puntos: 0, parrilla: Array(R.lugares).fill(null), tabla: [], mano: [], bolsa: [], rnd: azar(seed), fin: false, ev: [], id: 0, tandas: [], mejor: 0, quemados: 0 }
    while (s.mano.length < R.mano) s.mano.push(robar(s))
    return s
  }
  function robar(s) { // cada cinco cortes sale uno de cada uno
    if (!s.bolsa.length) { s.bolsa = Object.keys(CORTES); for (let i = s.bolsa.length - 1; i > 0; i--) { const j = Math.floor(s.rnd() * (i + 1)); [s.bolsa[i], s.bolsa[j]] = [s.bolsa[j], s.bolsa[i]] } }
    return s.bolsa.pop()
  }
  const coccion = c => c.lados[c.lado] / CORTES[c.k].lado
  const nota = v => v < R.bien0 ? .2 : v < R.punto0 ? .6 : v <= R.punto1 ? 1 : v <= R.pasado ? .6 : .25
  const calidad = c => (nota(c.lados[0] / CORTES[c.k].lado) + nota(c.lados[1] / CORTES[c.k].lado)) / 2

  function poner(s, i) {
    const lugar = s.parrilla.indexOf(null)
    if (s.fin || !s.mano[i] || lugar < 0) { if (!s.fin) s.ev.push({ e: 'lleno' }); return false }
    s.parrilla[lugar] = { id: ++s.id, k: s.mano[i], lado: 0, lados: [0, 0], toque: s.t, quemado: false }
    s.mano[i] = robar(s); s.ev.push({ e: 'poner', lugar, i }); return true
  }
  function tocar(s, lugar) {
    const c = s.parrilla[lugar]
    if (s.fin || !c || s.t - c.toque < .3) return false
    if (c.quemado) { s.parrilla[lugar] = null; s.ev.push({ e: 'tirar', lugar, c }); return true }
    const v = coccion(c); c.toque = s.t
    if (!c.lado) { c.lado = 1; s.ev.push({ e: 'vuelta', lugar, c, nota: nota(v) }); return true }
    if (s.tabla.length >= R.tabla) { s.ev.push({ e: 'tablaLlena' }); return false }
    s.parrilla[lugar] = null; c.salio = s.t; c.cal = calidad(c); s.tabla.push(c)
    s.ev.push({ e: 'sacar', lugar, c }); return true
  }
  const calor = (s, c) => Math.max(0, 1 - (s.t - c.salio) / R.caliente)
  const cuenta = (s, c) => calor(s, c) > 0 && c.cal >= .6 // solo suma al aplauso lo caliente y bien hecho
  function valor(s) {
    const n = s.tabla.filter(c => cuenta(s, c)).length, x = R.aplauso[n]
    const base = s.tabla.reduce((a, c) => a + CORTES[c.k].pts * c.cal * (calor(s, c) > 0 ? 1 : .5), 0)
    return { n, x, base: Math.round(base), total: Math.round(base) * x }
  }
  function servir(s) {
    if (s.fin || !s.tabla.length) return false
    const v = valor(s); s.puntos += v.total; s.mejor = Math.max(s.mejor, v.n); s.tandas.push(v)
    s.ev.push({ e: 'servir', ...v, cortes: s.tabla }); s.tabla = []; return true
  }
  function paso(s, dt) {
    if (s.fin) return
    s.t += dt
    s.parrilla.forEach((c, lugar) => {
      if (!c || c.quemado) return
      const a = coccion(c); c.lados[c.lado] += dt; const b = coccion(c)
      if (a < R.punto0 && b >= R.punto0) s.ev.push({ e: 'punto', lugar, c })
      if (a < R.punto1 && b >= R.punto1) s.ev.push({ e: 'apuro', lugar, c })
      if (b >= R.quema) { c.quemado = true; s.quemados++; s.ev.push({ e: 'quemar', lugar, c }) }
    })
    for (const c of s.tabla) if (!c.frio && calor(s, c) <= 0) { c.frio = true; s.ev.push({ e: 'frio', c }) }
    if (s.t >= R.segundos) { servir(s); s.fin = true; s.ev.push({ e: 'fin' }) }
  }
  const api = { CORTES, R, nuevo, poner, tocar, servir, paso, valor, calor, cuenta, coccion, calidad, nota, azar }
  if (typeof module !== 'undefined') module.exports = api; else root.Reglas = api
})(this)
