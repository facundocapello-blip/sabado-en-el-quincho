import test from 'node:test'
import assert from 'node:assert/strict'
import { calentar } from '../dist/saga/calentar.mjs'

function caja() {
  const clases = new Set(), oyentes = new Map()
  return {
    clases, oyentes,
    ownerDocument: { head: { append() {} }, getElementById: () => null, createElement: () => ({}) },
    classList: { add: (c) => clases.add(c), remove: (c) => clases.delete(c) },
    addEventListener: (t, f) => oyentes.set(t, f),
    removeEventListener: (t) => oyentes.delete(t),
  }
}

test('calentar: prepara el nivel durante la tarjeta y se corta solo o al tocar', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const sola = caja()
  calentar(sola)
  assert.equal(sola.clases.size, 0, 'primero aparece la tarjeta')
  t.mock.timers.tick(400)
  assert.ok(sola.clases.has('calienta'))
  t.mock.timers.tick(1000)
  assert.equal(sola.clases.size + sola.oyentes.size, 0)

  const tocada = caja()
  calentar(tocada)
  t.mock.timers.tick(400)
  tocada.oyentes.get('click')()
  assert.equal(tocada.clases.size + tocada.oyentes.size, 0)

  const apurada = caja()
  calentar(apurada)()
  t.mock.timers.tick(2000)
  assert.equal(apurada.clases.size, 0, 'si se sale antes, no queda nada pendiente')
})

test('calentar: sin página no hace nada', () => assert.doesNotThrow(() => calentar(null)()))
