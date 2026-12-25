// Cap. 1: orden con semilla, el pedido de cigarrillos, volver o quedarse y las estrellas.
// VER=1 node --test tests/saga-cap1.mjs  → muestra el reparto de estrellas de cada forma de jugar.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../dist/saga/cap1-reglas.mjs'
import { ELENCO } from '../dist/saga/elenco.mjs'

const DT = 1 / 60
const visible = (s, d) => d && d.start - s.t <= 0.4
const principal = s => (visible(s, s.drops[s.next]) ? s.drops[s.next] : null)
const paquete = s => (visible(s, s.puchos.drop) ? s.puchos.drop : null)
const lejos = x => (x > 0.5 ? x - 0.22 : x + 0.22)

/** Juega perfecto: agarra lo bueno y esquiva. `quiere` decide si va por los cigarrillos. */
function perfecto(s, { quiere = () => false, alCompletar, hasta } = {}) {
  const eventos = []
  while (!s.result) {
    const d = principal(s), p = paquete(s)
    if (p && quiere(s, p)) R.targetDrop(s, p.id)
    else if (d && d.item === 'mojado') { if (Math.abs(s.x - d.target) < 0.12) R.aim(s, lejos(d.target)) }
    else if (d) R.targetDrop(s, d.id)
    eventos.push(...R.step(s, DT))
    if (s.completa) alCompletar?.(s)
    if (hasta?.(s, eventos)) break
  }
  return eventos
}

test('cap1: la semilla cambia el orden; cada vuelta trae la lista entera', () => {
  const orden = seed => R.createCompras({ seed }).drops.map(d => d.item).join()
  const vistos = new Set()
  for (let seed = 1; seed <= 60; seed++) {
    assert.equal(orden(seed), orden(seed))
    assert.notEqual(orden(seed), orden(seed + 17), 'dos partidas seguidas')
    vistos.add(orden(seed))
    const goods = R.createCompras({ seed }).drops.filter(d => d.item !== 'mojado').map(d => d.item)
    assert.deepEqual(goods.slice(0, 5).sort(), [...R.LIST].sort())
    for (const item of R.LIST) assert.ok(goods.filter(i => i === item).length >= 3, item)
  }
  assert.ok(vistos.size >= 50, `órdenes distintos: ${vistos.size}`)
})

test('cap1: siempre se puede completar la lista, aun yendo siempre por los cigarrillos', () => {
  for (let seed = 1; seed <= 150; seed++) {
    for (const quiere of [() => false, () => true]) {
      const s = R.createCompras({ seed })
      perfecto(s, { quiere })
      assert.equal(s.result.flags.listaCompleta, true, `semilla ${seed}`)
    }
  }
})

test('cap1: a mitad de la compra suena el teléfono; lo pide un adulto', () => {
  assert.equal(R.PIDE, 'lale')
  assert.ok(ELENCO[R.PIDE])
  assert.ok(!['martu', 'ema', 'valen'].includes(R.PIDE))
  for (let seed = 1; seed <= 40; seed++) {
    const s = R.createCompras({ seed })
    const eventos = perfecto(s, { hasta: st => st.puchos.llamo })
    assert.ok(eventos.some(e => e.type === 'telefono'), `semilla ${seed}`)
    assert.ok(s.found.size >= 2 && s.found.size <= 3 && !s.completa, `en la mitad: ${s.found.size} a los ${s.t.toFixed(1)} s`)
  }
  const quieto = R.createCompras({ seed: 3 })
  R.step(quieto, 12)
  assert.equal(quieto.puchos.llamo, true, 'aunque no atrape nada, igual lo llaman')
})

test('cap1: el paquete sale del almacén y cae lejos de algo que falta: hay que elegir', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const s = R.createCompras({ seed })
    perfecto(s, { hasta: st => st.puchos.llamo })
    const p = s.puchos.drop
    assert.ok(p, `semilla ${seed}: no salió el paquete`)
    assert.equal(p.item, 'puchos')
    assert.equal(p.stall, 1, 'del almacén')
    assert.ok(p.start - s.t >= 0.8, 'da tiempo a escuchar el pedido')
    const rival = s.drops.find(d => d.end === p.end)
    assert.ok(rival && R.LIST.includes(rival.item) && !s.found.has(rival.item), 'compite con algo que falta')
    assert.ok(Math.abs(rival.target - p.target) >= 0.4, 'no se pueden agarrar los dos')
    assert.ok(s.drops.some(d => d.item === rival.item && d.end > p.end), 'lo que se pierde vuelve a pasar')
  }
})

test('cap1: agarrar los cigarrillos queda anotado y no cuenta como producto', () => {
  const s = R.createCompras({ seed: 5 })
  const eventos = perfecto(s, { quiere: () => true, hasta: (st, ev) => ev.some(e => e.type === 'puchos') })
  assert.ok(eventos.some(e => e.type === 'puchos'))
  assert.equal(s.puchos.atrapados, true)
  const caught = s.caught
  perfecto(s)
  assert.equal(s.result.flags.puchos, true)
  assert.ok(caught < s.result.flags.itemsAtrapados + 1)
  assert.deepEqual(Object.keys(s.result.flags).sort(), ['carbonSeco', 'itemsAtrapados', 'listaCompleta', 'puchos'])
  assert.equal(s.result.flags.itemsAtrapados, s.caught)
})

test('cap1: con la lista completa se puede volver ya, con premio por el tiempo que sobra', () => {
  const s = R.createCompras({ seed: 5 })
  assert.equal(R.volver(s), false, 'sin la lista no hay vuelta')
  let eventos = perfecto(s, { hasta: st => st.completa })
  assert.ok(eventos.some(e => e.type === 'completa'))
  const antes = s.score, sobra = R.DURATION - s.t
  assert.equal(R.volver(s), true)
  assert.equal(R.volver(s), false)
  assert.ok(sobra > 15, `un buen comprador vuelve temprano: sobran ${sobra.toFixed(1)} s`)
  assert.equal(s.bonus, Math.round(sobra * R.TIME_BONUS))
  assert.equal(s.score, antes + s.bonus)
  assert.ok(Math.abs(s.result.elapsed - s.t) <= 0.1)
  assert.equal(s.result.flags.listaCompleta, true)
})

test('cap1: quedarse pesa más (Cepi más lento), moja más y vuelve a ofrecer cigarrillos', () => {
  const liviano = R.createCompras({ seed: 5 })
  R.aim(liviano, 0.9)
  R.step(liviano, 0.3)
  const s = R.createCompras({ seed: 5 })
  perfecto(s, { hasta: st => st.completa })
  R.quedarse(s)
  assert.equal(s.seQueda, true)
  const x = s.x = 0.3
  s.goal = 0.9
  R.step(s, 0.3)
  assert.ok(s.x - x < (liviano.x - 0.5) * 0.85, 'más lento')
  const resto = s.drops.slice(s.next + 1)
  const mojadas = resto.filter(d => d.item === 'mojado').length / resto.length
  assert.ok(mojadas >= 0.4, `más mojadas: ${mojadas.toFixed(2)}`)
  assert.ok(s.puchos.drop || s.puchos.cola.length, 'vuelve a salir el paquete')
  perfecto(s)
  assert.equal(s.result.elapsed, R.DURATION)
})

test('cap1: nunca pasan más de 8 segundos sin algo que decidir, ni queda nada sin caer a tiempo', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const s = R.createCompras({ seed })
    let ultimo = 0, peor = 0
    while (!s.result) {
      const d = principal(s), p = paquete(s)
      if (d || p) ultimo = s.t
      peor = Math.max(peor, s.t - ultimo)
      if (d && d.item === 'mojado') { if (Math.abs(s.x - d.target) < 0.12) R.aim(s, lejos(d.target)) }
      else if (d) R.targetDrop(s, d.id)
      R.step(s, DT)
    }
    assert.ok(peor <= 8, `semilla ${seed}: ${peor.toFixed(1)} s sin nada`)
    assert.ok(s.drops.every(d => d.end <= R.DURATION), `semilla ${seed}: cae fuera de hora`)
  }
})

// ───────── Cuatro formas de jugar ─────────
// azar: manda a Cepi a cualquier lado. aporreador: toca todo lo que aparece, mojado incluido.
// medio: tarda en reaccionar y se distrae. bueno: atrapa, esquiva y sabe qué quiere.
function partida(seed, j) {
  let r = seed * 7919 + 13
  const azar = () => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return r / 4294967296 }
  const s = R.createCompras({ seed })
  let mano = 0.5, visto = null, plan = null, completo = null
  while (!s.result) {
    const d = principal(s), p = paquete(s)
    if (s.completa && completo === null) completo = s.t
    if (j.tipo === 'azar') {
      if (s.t >= mano) {
        mano = s.t + 0.4 + azar() * 0.5
        const x = azar()
        if (x < 0.06) R.volver(s)
        else if (x < 0.1) R.quedarse(s)
        else R.aim(s, 0.1 + azar() * 0.8)
      }
    } else {
      const llave = `${d?.id}/${p?.id}`
      if (llave !== visto) {
        visto = llave
        const vaPorPaquete = p && (!d || azar() < j.puchos(s))
        const objetivo = vaPorPaquete ? p : d
        plan = objetivo && { id: objetivo.id, cuando: s.t + j.tarda * (0.6 + azar() * 0.8), bien: azar() < (objetivo.item === 'mojado' ? j.esquiva : j.atento), objetivo }
      }
      if (plan && s.t >= plan.cuando) {
        const o = plan.objetivo
        if (o.item === 'mojado') {
          if (j.tipo === 'aporreador') R.targetDrop(s, o.id)
          else if (plan.bien && Math.abs(s.x - o.target) < 0.12) R.aim(s, lejos(o.target))
        } else if (plan.bien) R.targetDrop(s, o.id)
        plan = null
      }
      if (completo !== null && s.t >= completo + j.tarda + 0.3) {
        completo = Infinity
        if (j.vuelve(s, azar)) R.volver(s)
        else R.quedarse(s)
      }
    }
    if (!s.result) R.step(s, DT)
  }
  return s.result
}
const APORREADOR = { tipo: 'aporreador', tarda: 0.3, atento: 1, esquiva: 1, puchos: () => 0.5, vuelve: (_, azar) => azar() < 0.5 }
const MEDIO = { tipo: 'medio', tarda: 0.6, atento: 0.78, esquiva: 0.75, puchos: () => 0.5, vuelve: (_, azar) => azar() < 0.5 }
// Dos buenos: el apurado se va con la lista; el completo se queda hasta tener los cigarrillos.
const APURADO = { tipo: 'bueno', tarda: 0.22, atento: 0.98, esquiva: 0.98, puchos: s => (s.completa ? 1 : 0), vuelve: s => s.t < 20 || s.puchos.atrapados }
const COMPLETO = { tipo: 'bueno', tarda: 0.22, atento: 0.98, esquiva: 0.98, puchos: s => (s.completa ? 1 : 0), vuelve: s => s.puchos.atrapados }
const reparto = (j, N = 200) => {
  const c = [0, 0, 0]
  for (let seed = 1; seed <= N; seed++) c[partida(seed, j).stars - 1]++
  return c.map(v => Math.round((100 * v) / N))
}

test('cap1: las estrellas distinguen tocar al azar, jugar más o menos y jugar bien', () => {
  const azar = reparto({ tipo: 'azar' }), aporreador = reparto(APORREADOR), medio = reparto(MEDIO)
  const apurado = reparto(APURADO), completo = reparto(COMPLETO)
  const que = JSON.stringify({ azar, aporreador, medio, apurado, completo })
  if (process.env.VER) console.log(que)
  assert.ok(azar[0] >= 60 && aporreador[0] >= 60, que)
  assert.ok(medio[2] <= 40 && medio[0] <= 40, que)
  assert.ok(apurado[2] >= 85 && completo[2] >= 85, que)
})
