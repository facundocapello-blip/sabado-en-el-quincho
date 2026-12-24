import test from 'node:test'
import assert from 'node:assert/strict'
import { createSession, normalizeResult } from '../dist/saga/contrato.mjs'
import { buildPostalModel } from '../dist/saga/postal.mjs'
import {
  DIBUJOS, DURATION, SHOW_TIME, createDibujo, step, beginStroke, moveStroke, endStroke,
  clearSheet, deliver, packStrokes, scoreDrawing,
} from '../dist/saga/cap7-reglas.mjs'

// Sigue la línea punteada con un pulso `temblor`; con `hasta` deja la figura por la mitad.
function dibujar(s, temblor = 0, hasta = Infinity) {
  const { index } = s
  DIBUJOS[index].trazos.slice(0, hasta).forEach((pts, n) => {
    if (s.index !== index || s.phase !== 'dibujo') return
    beginStroke(s, ...pts[0], '#e53935')
    pts.slice(1).forEach(([x, y], i) => moveStroke(s, x + temblor * Math.sin(i * 2 + n), y + temblor * Math.cos(i * 3)))
    endStroke(s)
  })
}
const correr = (s, segundos) => { for (let i = 0; i < segundos * 60; i++) step(s, 1 / 60) }

test('cap7: las cuatro figuras entran en la hoja y calcarlas da 3 estrellas', () => {
  assert.deepEqual(DIBUJOS.map((d) => d.id), ['pelota', 'sol', 'quincho', 'lois'])
  DIBUJOS.forEach((d, i) => {
    for (const p of d.trazos.flat()) assert.ok(Math.abs(p[0]) <= 1 && Math.abs(p[1]) <= 1, d.id)
    const r = scoreDrawing(i, d.trazos)
    assert.equal(r.stars, 3)
    assert.ok(r.similarity > 0.99, d.id)
  })
})

test('cap7: ni la hoja vacía, ni un garabato, ni pintar todo valen como dibujo', () => {
  assert.equal(scoreDrawing(0, []).similarity, 0)
  const garabato = Array.from({ length: 60 }, (_, i) => [Math.sin(i * 7) * 0.9, Math.cos(i * 11) * 0.9])
  const tapado = Array.from({ length: 41 }, (_, i) => [[-1, -1 + i * 0.05], [1, -1 + i * 0.05]])
  DIBUJOS.forEach((d, i) => {
    assert.ok(scoreDrawing(i, [garabato]).stars < 3, d.id)
    assert.ok(scoreDrawing(i, tapado).stars < 3, d.id)
  })
})

test('cap7: completar la figura la entrega sola, con el reloj quieto durante el festejo', () => {
  const s = createDibujo()
  correr(s, 2)
  dibujar(s)
  assert.equal(s.phase, 'muestra')
  assert.equal(s.entregas.length, 1)
  const reloj = s.t
  assert.equal(beginStroke(s, 0, 0, '#000'), false, 'en el festejo no se dibuja')
  correr(s, SHOW_TIME + 0.05)
  assert.equal(s.phase, 'dibujo')
  assert.equal(s.index, 1)
  assert.deepEqual(s.strokes, [])
  assert.ok(s.t - reloj < 0.1)
})

test('cap7: pulso de nene de cuatro años también llega a buen puntaje', () => {
  const s = createDibujo()
  while (!s.result) {
    if (s.phase === 'dibujo') { dibujar(s, 0.07); deliver(s) }
    step(s, 0.1)
  }
  assert.ok(s.result.stars >= 2)
})

test('cap7: partida perfecta da 3 estrellas y lleva los cuatro dibujos a la postal', () => {
  const s = createDibujo()
  while (!s.result) { if (s.phase === 'dibujo') dibujar(s); step(s, 0.1) }
  assert.equal(s.result.stars, 3)
  assert.equal(s.score, 1600)
  const session = createSession()
  session.recordFinish('cap7', normalizeResult(s.result))
  const { dibujos } = buildPostalModel(session.summary())
  assert.deepEqual(dibujos.map((d) => d.id), ['pelota', 'sol', 'quincho', 'lois'])
  assert.ok(JSON.stringify(dibujos).length < 12_000)
  assert.deepEqual(buildPostalModel(createSession().summary()).dibujos, [])
})

test('cap7: sin dibujar nada termina a tiempo, con 1 estrella', () => {
  const s = createDibujo()
  assert.equal(deliver(s), false)
  assert.equal(clearSheet(s), false)
  correr(s, DURATION + 1)
  assert.equal(s.result.stars, 1)
  assert.equal(s.result.elapsed, DURATION)
  assert.equal(s.result.flags.dibujosEntregados, 0)
})

test('cap7: cuando se acaba el tiempo vale lo que haya en la hoja, aun con el dedo apoyado', () => {
  const s = createDibujo()
  dibujar(s, 0, 1) // la pelota es un solo trazo: se entrega
  correr(s, SHOW_TIME + 0.1)
  beginStroke(s, 0, -0.5, '#e53935')
  DIBUJOS[1].trazos[0].forEach((p) => moveStroke(s, ...p))
  correr(s, DURATION)
  correr(s, SHOW_TIME + 0.1)
  assert.equal(s.entregas.length, 2)
  assert.ok(s.entregas[1].similarity > 0.3)
  assert.ok(s.result)
})

test('cap7: otra hoja borra el dibujo sin devolver tiempo; los trazos guardados son livianos', () => {
  const s = createDibujo()
  correr(s, 3)
  beginStroke(s, 0.9, 0.9, '#1e88e5')
  for (let i = 0; i < 400; i++) moveStroke(s, 0.9 - i * 0.004, 0.9)
  const [liviano] = packStrokes(s.strokes)
  assert.ok(liviano.pts.length < 60)
  assert.deepEqual(liviano.pts.at(-1), [s.strokes[0].pts.at(-1)[0], 0.9].map((v) => Math.round(v * 100) / 100))
  assert.equal(clearSheet(s), true)
  assert.equal(s.live.similarity, 0)
  assert.ok(s.t > 2.9)
})
