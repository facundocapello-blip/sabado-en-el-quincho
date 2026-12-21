import test from 'node:test'
import assert from 'node:assert/strict'
import { crear, avanzar, tocar, frenar, sacar, enZona, avance, R, LADOS } from './reglas.mjs'

function jugar(seed, bot, tope = 400, dt = 1 / 60) {
  const s = crear({ seed }), ev = []
  let vacio = 0, peor = 0, dobles = 0, aviso = 0
  while (!s.fin && s.t < tope) {
    bot(s)
    avanzar(s, dt)
    ev.push(...sacar(s))
    const pide = LADOS.filter((q) => s.mellis[q].fase === 'pide').length
    const algo = pide || s.especial
    if (s.especial?.tipo === 'comparte') aviso += dt // pausa a propósito: no cuenta como juego
    vacio = algo ? 0 : vacio + dt
    peor = Math.max(peor, vacio)
    if (pide === 2 || (pide && s.especial)) dobles += dt
  }
  return { s, ev, peor, dobles: dobles / (s.t - aviso) }
}
const experto = (s) => {
  for (const q of LADOS) if (enZona(s.mellis[q]) && avance(s.mellis[q]) > .7) tocar(s, q)
  if (s.especial && s.especial.e > .6) s.especial.tipo === 'pizza' ? LADOS.forEach((q) => tocar(s, q)) : frenar(s)
}
test('el experto no pierde y siempre hay algo que hacer', () => {
  for (let seed = 1; seed < 40; seed++) {
    const { s, peor, dobles } = jugar(seed, experto, 180)
    assert(!s.fin, 'seed ' + seed); assert.equal(s.robos, 0); assert.equal(s.enojo, 0)
    assert(peor < 1.3, `tiempo muerto ${peor.toFixed(2)} s`)
    assert(dobles > .2, `superposición ${dobles}`)
  }
})
test('sin tocar se termina rápido', () => {
  const { s } = jugar(3, () => {})
  assert(s.fin); assert(s.t < 25 && s.t > 8, String(s.t)); assert.equal(s.puntos, 0)
})
test('aporrear la pantalla pierde', () => {
  const { s } = jugar(5, (s) => { if (Math.round(s.t * 60) % 12 === 0) { tocar(s, 'ema'); tocar(s, 'valen') } })
  assert(s.fin && s.t < 60, String(s.t))
})
test('tocar antes de la zona da de comer pero no suma racha', () => {
  const s = crear({ seed: 1 })
  while (s.mellis.ema.fase !== 'pide') avanzar(s, .02)
  avanzar(s, .05); sacar(s); tocar(s, 'ema')
  const e = sacar(s)[0]
  assert.equal(e.tipo, 'cuchara'); assert.equal(e.justo, false); assert.equal(s.combo, 0)
})
test('pizza: las dos en menos de 400 ms; con mouse 700', () => {
  for (const [espera, mouse, gana] of [[.3, false, true], [.5, false, false], [.6, true, true], [.8, true, false]]) {
    const s = crear({ seed: 2 })
    while (s.especial?.tipo !== 'pizza') { experto(s); if (s.especial?.tipo === 'pizza') break; avanzar(s, 1 / 60) }
    s.toques = {}; s.especial.lista = false; s.especial.e = 0; sacar(s)
    tocar(s, 'ema', { mouse })
    for (let t = 0; t < espera - 1e-6; t += .01) avanzar(s, .01)
    tocar(s, 'valen', { mouse })
    assert.equal(sacar(s).some((e) => e.tipo === 'beso'), gana, `${espera} ${mouse}`)
  }
})
test('misma semilla, misma partida a cualquier refresco parecido', () => {
  const a = jugar(9, experto, 60), b = jugar(9, experto, 60)
  assert.deepEqual(a.ev, b.ev)
})
test('los tres sucesos aparecen y ninguna melli queda trabada', () => {
  const { ev, s } = jugar(11, experto, 120)
  for (const que of ['vaso', 'tenedor', 'pizza']) assert(ev.some((e) => e.tipo === 'especial' && e.que === que), que)
  assert(s.bocados > 60, String(s.bocados))
})
test('el aviso de compartir llega en los primeros 8 segundos', () => {
  for (let seed = 1; seed < 200; seed++) {
    const s = crear({ seed })
    while (s.especial?.tipo !== 'comparte' && !s.fin) avanzar(s, 1 / 60)
    assert(!s.fin && s.t < 8, `seed ${seed}: ${s.t}`)
  }
})
test('antes de la pizza se avisa que hay que compartir, y tocar en el aviso no castiga', () => {
  const s = crear({ seed: 11 }), ev = []
  while (s.especial?.tipo !== 'comparte' && s.t < 120) { experto(s); avanzar(s, 1 / 60) }
  assert.equal(s.especial.tipo, 'comparte')
  const { puntos, enojo } = s, desde = s.t
  sacar(s)
  while (s.especial.tipo === 'comparte') { tocar(s, 'ema'); tocar(s, 'valen'); assert.equal(frenar(s), false); avanzar(s, 1 / 60); ev.push(...sacar(s)) }
  assert(s.t - desde > R.comparte - .05)
  assert.deepEqual(ev, [{ tipo: 'especial', que: 'pizza', quien: null }])
  assert.equal(s.puntos, puntos); assert.equal(s.enojo, enojo)
})
