import test from 'node:test'
import assert from 'node:assert/strict'
import { LAVADO, FACU, PIEZAS, createLavado, step, scrub, rinse, llamar, currentPiece, drainEvents } from '../dist/saga/cap6-reglas.mjs'

const DT = 1 / 60
const correr = (s, seg, cada) => {
  for (let i = 0; i < Math.round(seg / DT) && s.phase !== 'fin'; i++) { cada?.(s); step(s, DT) }
  return s
}
const hasta = (s, que, max = 40) => {
  for (let i = 0; i < max / DT && s.facu.estado !== que && s.phase !== 'fin'; i++) step(s, DT)
  assert.equal(s.facu.estado, que, `no llegó a «${que}»`)
  return s
}
const lavarUna = (s) => {
  for (let i = 0; i < 200 && currentPiece(s)?.state === 'bacha'; i++) { const y = -0.9 + (i % 7) * 0.3; scrub(s, -0.95, y, 0.95, y) }
  rinse(s)
  correr(s, LAVADO.rinseTime + 0.05)
}
/** Una semilla en la que la primera excusa es de verdad (o puro cuento). */
const conAmago = (amago) => {
  for (let seed = 1; seed < 200; seed++) { const s = hasta(createLavado({ seed }), 'excusa'); if (s.facu.amago === amago) return s }
  throw new Error('sin semilla')
}

test('cap6 Facu: seca de a una las piezas del escurridor, y la tabla no hace falta secarla', () => {
  const s = createLavado({ seed: 3 })
  assert.equal(s.facu.estado, 'seca')
  lavarUna(s)
  assert.equal(s.pieces[0].seca, false)
  correr(s, FACU.secar + 0.1)
  assert.equal(s.pieces[0].seca, true)
  assert.equal(drainEvents(s).filter((e) => e.type === 'seco').length, 1)
})

test('cap6 Facu: avisa con una excusa antes de rajarse, y se va caminando: hay tiempo de verlo', () => {
  const s = conAmago(false)
  assert.ok(FACU.excusa >= 0.8 && FACU.escapar >= 2, 'tiene que verse venir')
  const dicho = drainEvents(s).filter((e) => e.type === 'say' && e.who === 'facu')
  assert.equal(dicho.length, 1)
  correr(s, FACU.excusa + 0.05)
  assert.equal(s.facu.estado, 'escapa')
  correr(s, FACU.escapar + 0.05)
  assert.equal(s.facu.estado, 'afuera')
  assert.equal(s.facu.fugas, 1)
})

test('cap6 Facu: a veces es puro cuento, y se queda secando', () => {
  const s = conAmago(true)
  correr(s, FACU.excusa + 0.05)
  assert.equal(s.facu.estado, 'seca')
  assert.equal(s.facu.fugas, 0)
})

test('cap6 Facu: llamarlo mientras se escapa lo trae de vuelta a secar', () => {
  const s = conAmago(false)
  correr(s, FACU.excusa + 0.5)
  assert.equal(llamar(s).type, 'pillado')
  assert.equal(s.facu.estado, 'pillado')
  assert.equal(s.facu.retos, 0)
  correr(s, FACU.pillado + 0.05)
  assert.equal(s.facu.estado, 'seca')
  assert.equal(s.facu.fugas, 0)
})

test('cap6 Facu: retarlo cuando está secando lo ofende, frena el secado y no evita la fuga', () => {
  const s = createLavado({ seed: 3 })
  lavarUna(s)
  assert.equal(llamar(s).type, 'ofendido')
  assert.equal(s.facu.retos, 1)
  assert.equal(llamar(s), null, 'insistir no suma ni alarga')
  correr(s, FACU.ofendido - 0.2)
  assert.equal(s.pieces[0].seca, false)
  const e = conAmago(false)
  llamar(e)
  correr(e, FACU.ofendido + 0.1)
  assert.equal(e.facu.estado, 'escapa', 'la excusa era de verdad: se va igual')
})

test('cap6 Facu: afuera no seca nada; si lo llaman vuelve enseguida y si no, vuelve solo mucho después', () => {
  const llamado = conAmago(false)
  hasta(llamado, 'afuera')
  assert.equal(llamar(llamado).type, 'vuelve')
  correr(llamado, FACU.volver + 0.05)
  assert.equal(llamado.facu.estado, 'seca')
  const solo = conAmago(false)
  hasta(solo, 'afuera')
  correr(solo, FACU.afuera - 0.1)
  assert.equal(solo.facu.estado, 'afuera')
  hasta(solo, 'seca')
  assert.ok(FACU.afuera > FACU.volver * 4)
})

test('cap6 Facu: con todo lavado, la partida espera a que termine de secar', () => {
  const s = createLavado({ seed: 3 })
  for (let i = 0; i < 5; i++) lavarUna(s)
  assert.ok(s.pieces.every((p) => p.state === 'limpio'))
  assert.equal(s.phase, 'lavado')
  assert.equal(currentPiece(s), null)
  correr(s, 40, (st) => { if (st.facu.estado === 'escapa' || st.facu.estado === 'afuera') llamar(st) })
  assert.equal(s.phase, 'fin')
  assert.equal(s.result.stats.secas, 4)
  assert.ok(s.result.elapsed < LAVADO.duration)
})

test('cap6 Facu: la semilla cambia el orden de las piezas y las excusas; la tabla siempre va última', () => {
  const orden = (seed) => createLavado({ seed }).pieces.map((p) => p.id)
  const vistos = new Set()
  for (let seed = 1; seed <= 40; seed++) {
    const o = orden(seed)
    assert.equal(o.at(-1), 'tabla')
    assert.deepEqual([...o].sort(), PIEZAS.map((p) => p.id).sort())
    vistos.add(o.join())
    assert.deepEqual(o, orden(seed))
  }
  assert.ok(vistos.size >= 10, `órdenes=${vistos.size}`)
})

// Tres formas de jugar. Llamar a Facu cuesta: la mano deja la esponja un rato.
const JUGADOR = {
  torpe: { trazo: 0.4, borra: 0.55, apura: 0.35, mira: 0.25, tarda: 2, alPedo: 0.05, enjuaga: 1.3 },
  medio: { trazo: 0.27, borra: 0.8, apura: 0.1, mira: 0.7, tarda: 1.3, alPedo: 0.015, enjuaga: 0.8 },
  bueno: { trazo: 0.19, borra: 0.95, apura: 0, mira: 1, tarda: 0.5, alPedo: 0, enjuaga: 0.35 },
}
function partida(seed, j) {
  let r = seed * 7919 + 13
  const azar = () => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return r / 4294967296 }
  const s = createLavado({ seed })
  let mano = 0.6, n = 0, antes = 'seca', ve = null
  while (s.phase !== 'fin') {
    const f = s.facu.estado
    if (f !== antes) { if (f === 'escapa' || f === 'afuera') ve = azar() < j.mira ? s.t + j.tarda * (0.6 + azar() * 0.8) : null; antes = f }
    if (s.t >= mano) {
      const p = currentPiece(s)
      if (ve !== null && s.t >= ve && (f === 'escapa' || f === 'afuera')) { llamar(s); ve = null; mano = s.t + 0.55 }
      else if (azar() < j.alPedo) { llamar(s); mano = s.t + 0.55 }
      else if (p?.state === 'espumado') { rinse(s); mano = s.t + j.enjuaga + LAVADO.rinseTime }
      else if (p?.state === 'bacha') {
        if (azar() < j.apura * 0.12) rinse(s)
        const y = -0.9 + (n++ % 7) * 0.3
        if (azar() < j.borra) scrub(s, -0.95, y, 0.95, y)
        mano = s.t + j.trazo
      }
    }
    step(s, DT)
  }
  return s.result
}
const reparto = (j, N = 80) => {
  const c = [0, 0, 0]
  for (let seed = 1; seed <= N; seed++) c[partida(seed, j).stars - 1]++
  return c.map((v) => Math.round((100 * v) / N))
}

test('cap6 Facu: las estrellas distinguen jugar mal, más o menos y bien', () => {
  const torpe = reparto(JUGADOR.torpe), medio = reparto(JUGADOR.medio), bueno = reparto(JUGADOR.bueno)
  const que = JSON.stringify({ torpe, medio, bueno })
  if (process.env.VER) console.log(que)
  assert.ok(torpe[0] >= 60, que)
  assert.ok(medio[2] <= 40 && medio[0] <= 25, que)
  assert.ok(bueno[2] >= 90, que)
})

test('cap6 Facu: lavar rápido sin mirarlo nunca no alcanza para 3 estrellas', () => {
  const ciego = reparto({ ...JUGADOR.bueno, mira: 0 })
  assert.ok(ciego[2] <= 20, JSON.stringify(ciego))
})
