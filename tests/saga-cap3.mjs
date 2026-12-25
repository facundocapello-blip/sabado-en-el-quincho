// Cap. 3: pedidos que hay que recordar, condimentos con semilla, errores con costo y Kichi.
// VER=1 node --test tests/saga-cap3.mjs  → muestra el reparto de estrellas de cada forma de jugar.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../dist/saga/cap3-reglas.mjs'

const DT = 1 / 60
const correr = (s, seg, cada) => {
  for (let i = 0; i < Math.round(seg / DT) && !s.result; i++) { cada?.(s); R.step(s, DT) }
  return s
}
const otro = (s, i) => R.CONDIMENTS.find(c => c !== s.orders[i])
const ponerCondimento = (s, i) => R.place(s, i, s.orders[i])

test('cap3: cuatro lugares piden plato, vaso y un condimento; con las dos fuentes son 14 piezas', () => {
  const s = R.createMesa({ seed: 5 })
  assert.equal(R.SEATS, 4)
  assert.equal(R.TOTAL, 14)
  assert.equal(R.CONDIMENTS.join(), 'chimichurri,mostaza,mayonesa')
  assert.equal(R.TARGETS.length, 6)
  for (let i = 0; i < R.SEATS; i++) {
    assert.ok(R.CONDIMENTS.includes(s.orders[i]))
    assert.deepEqual(R.missing(s, i), ['plato', 'vaso', s.orders[i]])
  }
  assert.deepEqual(R.missing(s, 4), ['ensaladera'])
  assert.deepEqual(R.missing(s, 5), ['panera'])
})

test('cap3: la semilla reparte los pedidos; la misma repite y dos partidas seguidas cambian', () => {
  const pedido = seed => R.createMesa({ seed }).orders.join()
  const vistos = new Set()
  for (let seed = 1; seed <= 60; seed++) {
    assert.equal(pedido(seed), pedido(seed))
    assert.ok(new Set(R.createMesa({ seed }).orders).size >= 2, 'no todos iguales')
    vistos.add(pedido(seed))
  }
  assert.ok(vistos.size >= 25, `pedidos distintos: ${vistos.size}`)
})

test('cap3: el pedido se ve unos 2 segundos, se guarda y volver a preguntar cuesta poco', () => {
  const s = R.createMesa({ seed: 5 })
  assert.ok(R.SHOW >= 2 && R.SHOW <= 3)
  for (let i = 0; i < R.SEATS; i++) assert.equal(R.visible(s, i), true)
  correr(s, R.SHOW + 0.1)
  for (let i = 0; i < R.SEATS; i++) assert.equal(R.visible(s, i), false)
  R.place(s, 0, 'plato')
  const antes = s.score
  assert.equal(R.consult(s, 0), true)
  assert.equal(R.visible(s, 0), true)
  assert.equal(R.visible(s, 1), false, 'solo repite el lugar preguntado')
  assert.equal(s.consults, 1)
  assert.ok(s.score < antes && s.score >= antes - 30, 'costo chico')
  assert.equal(R.consult(s, 0), false, 'si ya se ve, no cobra de nuevo')
  assert.equal(s.consults, 1)
  assert.equal(R.consult(s, 4), false, 'las fuentes no tienen pedido')
  correr(s, R.SHOW + 0.1)
  assert.equal(R.visible(s, 0), false)
})

test('cap3: equivocarse de condimento corta la racha, no pone nada y se cuenta', () => {
  const s = R.createMesa({ seed: 5 })
  R.place(s, 0, 'plato')
  R.place(s, 0, 'vaso')
  assert.ok(s.combo >= 2)
  const { pieces, score } = s
  assert.equal(R.place(s, 0, otro(s, 0)), null)
  assert.equal(s.errors, 1)
  assert.equal(s.combo, 0)
  assert.equal(s.pieces, pieces)
  assert.ok(s.score < score)
  assert.equal(R.place(s, 0), null, 'sin nada en la mano no se regala el condimento')
  assert.equal(R.place(s, 0, 'plato'), null, 'una pieza repetida no es un error de condimento')
  assert.equal(s.errors, 1)
  assert.equal(ponerCondimento(s, 0), s.orders[0])
  assert.equal(s.complete, 1)
})

const hastaKichi = seed => {
  const s = R.createMesa({ seed })
  correr(s, R.SHOW)
  ponerCondimento(s, 0)
  ponerCondimento(s, 1)
  for (let i = 0; i < 30 / DT && s.kichi.phase !== 'viene' && !s.result; i++) {
    if (s.asking) R.answer(s)
    R.step(s, DT)
  }
  assert.equal(s.kichi.phase, 'viene', 'Kichi nunca pasó')
  return s
}

test('cap3 Kichi: avisa a qué lugar va con tiempo de sobra y se lo puede frenar', () => {
  const s = hastaKichi(5)
  assert.ok(R.KICHI_WARN >= 1.5)
  assert.ok([0, 1].includes(s.kichi.place), 'va a un lugar que ya tiene condimento')
  const lugar = s.kichi.place, piezas = s.pieces, puntos = s.score
  correr(s, 1.4)
  assert.equal(s.kichi.phase, 'viene', 'todavía no llegó')
  assert.equal(R.stopKichi(s), true)
  assert.equal(R.stopKichi(s), false)
  assert.equal(s.kichi.last, 'frenado')
  assert.equal(s.pieces, piezas)
  assert.ok(s.score > puntos)
  assert.ok(!R.missing(s, lugar).includes(s.orders[lugar]))
})

test('cap3 Kichi: si nadie lo frena se lleva el condimento y hay que reponerlo', () => {
  const s = hastaKichi(5)
  const lugar = s.kichi.place, piezas = s.pieces
  correr(s, R.KICHI_WARN + 0.1)
  assert.equal(s.kichi.last, 'sacado')
  assert.equal(s.kichi.taken, 1)
  assert.equal(s.pieces, piezas - 1)
  assert.deepEqual(R.missing(s, lugar).filter(k => R.CONDIMENTS.includes(k)), [s.orders[lugar]])
  assert.equal(R.visible(s, lugar), false, 'no vuelve a mostrar el pedido gratis')
  assert.equal(ponerCondimento(s, lugar), s.orders[lugar])
})

test('cap3 Kichi: pasa una o dos veces y nunca encima de la pregunta de Ze Lois', () => {
  const veces = new Set()
  for (let seed = 1; seed <= 80; seed++) {
    const s = R.createMesa({ seed })
    let n = 0
    for (let t = 0; !s.result && t < 41 / DT; t++) {
      if (s.asking && s.t > s.askUntil - R.ANSWER_WINDOW + 0.8) R.answer(s)
      assert.ok(!(s.asking && s.kichi.phase === 'viene'), `semilla ${seed}: se pisan a los ${s.t.toFixed(1)} s`)
      if (s.t >= R.SHOW && t % 80 === 0) {
        for (let k = 0; k < 6; k++) {
          const m = R.missing(s, k)
          if (m.length) { R.place(s, k, m.at(-1)); break }
        }
        n++
      }
      R.step(s, DT)
    }
    assert.ok(s.kichi.visits >= 1 && s.kichi.visits <= 2, `semilla ${seed}: ${s.kichi.visits} visitas`)
    veces.add(s.kichi.visits)
  }
  assert.deepEqual([...veces].sort(), [1, 2])
})

test('cap3: la mesa entera no termina antes de que pase Kichi, y entrega los datos de siempre', () => {
  const s = R.createMesa({ seed: 9 })
  correr(s, R.SHOW)
  for (let i = 0; i < 6; i++) for (const k of R.missing(s, i)) R.place(s, i, k)
  assert.equal(s.pieces, 14)
  if (s.asking) R.answer(s)
  assert.equal(s.result, null, 'falta que pase Kichi')
  correr(s, 20, st => { if (st.asking) R.answer(st); R.stopKichi(st) })
  assert.ok(s.result, 'termina apenas Kichi se va')
  assert.ok(s.result.elapsed < R.DURATION)
  assert.deepEqual(Object.keys(s.result.flags).sort(), ['lugaresCompletos', 'mesaLista', 'respuestasZeLois'])
  assert.equal(s.result.flags.mesaLista, true)
  assert.equal(s.result.flags.lugaresCompletos, 4)
  assert.equal(s.result.stars, 3)
})

// ───────── Tres formas de jugar ─────────
// azar: toca cualquier cosa. medio: se acuerda de 3 de cada 4 pedidos y reacciona lento.
// bueno: se acuerda de casi todos, pregunta si duda y está atento.
const JUGADOR = {
  azar: { tarda: 0.7 },
  medio: { tarda: 1.3, memoria: 0.75, pregunta: 0.5, contesta: 0.8, frena: 0.5, reaccion: 1.3 },
  bueno: { tarda: 0.85, memoria: 0.98, pregunta: 1, contesta: 1, frena: 0.96, reaccion: 0.6 },
}
const ITEMS = ['plato', 'vaso', ...R.CONDIMENTS]

function partida(seed, j) {
  let r = seed * 7919 + 13
  const azar = () => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return r / 4294967296 }
  const s = R.createMesa({ seed })
  const recuerda = s.orders.map(() => azar() < j.memoria)
  const descartados = s.orders.map(() => new Set())
  let mano = 0.8, enLaMano = null, ze = null, kichi = null, asked = 0, visits = 0
  while (!s.result) {
    if (j === JUGADOR.azar) {
      if (s.t >= mano) {
        mano = s.t + j.tarda * (0.6 + azar() * 0.8)
        const x = azar()
        if (x < 0.06) R.answer(s)
        else if (x < 0.12) R.stopKichi(s)
        else if (x < 0.22) R.consult(s, Math.floor(azar() * 4))
        else R.place(s, Math.floor(azar() * 6), ITEMS[Math.floor(azar() * ITEMS.length)])
      }
    } else {
      if (s.asked !== asked) { asked = s.asked; ze = azar() < j.contesta ? s.t + j.reaccion : null }
      if (s.kichi.visits !== visits) { visits = s.kichi.visits; kichi = azar() < j.frena ? s.t + j.reaccion : null }
      if (ze !== null && s.asking && s.t >= ze) { R.answer(s); ze = null; mano = Math.max(mano, s.t + 0.4) }
      if (kichi !== null && s.kichi.phase === 'viene' && s.t >= kichi) { R.stopKichi(s); kichi = null; mano = Math.max(mano, s.t + 0.4) }
      if (s.t >= mano && s.t >= R.SHOW * 0.5) {
        mano = s.t + j.tarda * (0.7 + azar() * 0.6)
        // primero los condimentos (se olvidan), después el resto
        const lugar = s.orders.findIndex((c, i) => R.missing(s, i).includes(c))
        if (lugar >= 0) {
          const sabe = R.visible(s, lugar) || recuerda[lugar]
          if (!sabe && azar() < j.pregunta) { R.consult(s, lugar); recuerda[lugar] = true }
          else {
            const opciones = R.CONDIMENTS.filter(c => !descartados[lugar].has(c))
            const item = sabe ? s.orders[lugar] : opciones[Math.floor(azar() * opciones.length)]
            if (item !== enLaMano) { enLaMano = item; mano = s.t + j.tarda * 0.5 }
            else if (R.place(s, lugar, item) === null) descartados[lugar].add(item)
            else recuerda[lugar] = azar() < 0.5 + j.memoria / 2
          }
        } else {
          for (let i = 0; i < 6; i++) {
            const m = R.missing(s, i)
            if (!m.length) continue
            if (i < 4 && m[0] !== enLaMano) { enLaMano = m[0]; mano = s.t + j.tarda * 0.5 }
            else R.place(s, i, m[0])
            break
          }
        }
      }
    }
    R.step(s, DT)
  }
  return s.result
}
const reparto = (j, N = 200) => {
  const c = [0, 0, 0]
  for (let seed = 1; seed <= N; seed++) c[partida(seed, j).stars - 1]++
  return c.map(v => Math.round((100 * v) / N))
}

test('cap3: las estrellas distinguen tocar al azar, jugar más o menos y jugar bien', () => {
  const azar = reparto(JUGADOR.azar), medio = reparto(JUGADOR.medio), bueno = reparto(JUGADOR.bueno)
  const que = JSON.stringify({ azar, medio, bueno })
  if (process.env.VER) console.log(que)
  assert.ok(azar[0] >= 60, que)
  assert.ok(medio[2] <= 40 && medio[0] <= 30, que)
  assert.ok(bueno[2] >= 85, que)
})
