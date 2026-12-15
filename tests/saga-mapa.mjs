import test from 'node:test'
import assert from 'node:assert/strict'
import { createSession } from '../dist/saga/contrato.mjs'
import { buildMapViewModel, pickSpotlightQuote, probeAvailableModules } from '../dist/saga/mapa.mjs'
import { computeCap5Result } from '../dist/juego.mjs'

test('buildMapViewModel marca Cap. 5 jugable cuando es el único módulo presente', () => {
  const s = createSession()
  const vm = buildMapViewModel(s, { cap5: true }, true)
  assert.equal(vm.cards.length, 6)
  assert.equal(vm.recommendedId, 'cap5')
  const cap5 = vm.cards.find((c) => c.id === 'cap5')
  const cap4 = vm.cards.find((c) => c.id === 'cap4')
  assert.equal(cap5.playable, true)
  assert.equal(cap5.statusLabel, '¡Jugar ahora!')
  assert.equal(cap4.playable, false)
  assert.match(cap4.statusLabel, /En taller/)
})

test('buildMapViewModel actualiza estrellas y medalla al terminar Cap. 5', () => {
  const s = createSession()
  s.recordFinish('cap5', { stars: 3, medal: 'Tabla relámpago por el atajo', elapsed: 14.2 })
  const vm = buildMapViewModel(s, { cap1: true, cap5: true }, false)
  const cap5 = vm.cards.find((c) => c.id === 'cap5')
  assert.equal(cap5.completed, true)
  assert.equal(cap5.statusLabel, '★★★')
  assert.equal(vm.recommendedId, 'cap1')
})

test('pickSpotlightQuote rota frases del canon familiar sin salirse de rango', () => {
  const q0 = pickSpotlightQuote(0)
  const q6 = pickSpotlightQuote(6)
  assert.equal(q0.id, 'zelois')
  assert.match(q0.text, /Comiste, Luisa/)
  assert.equal(q6.id, q0.id)
})

test('probeAvailableModules detecta módulos listos y tolera ausentes sin lanzar errores', async () => {
  const fakeImporter = async (p) => {
    if (p === '../juego.mjs') return { mountChapter: () => ({ destroy() {} }) }
    throw new Error('MODULE_NOT_FOUND')
  }
  const { availability, cache } = await probeAvailableModules(fakeImporter)
  assert.equal(availability.cap5, true)
  assert.equal(availability.cap1, false)
  assert.equal(availability.postal, false)
  assert.equal(cache.has('cap5'), true)
})

test('computeCap5Result calcula estrellas, medalla y flags de sesión', () => {
  const fastAtajo = computeCap5Result({ elapsed: 15.4, route: 'atajo' }, new Set(['atajo']))
  assert.equal(fastAtajo.stars, 3)
  assert.equal(fastAtajo.flags.rutaCap5, 'atajo')
  assert.equal(fastAtajo.flags.ambasRutas, false)

  const slowBoth = computeCap5Result({ elapsed: 42.1, route: 'tele' }, new Set(['atajo', 'tele']))
  assert.equal(slowBoth.stars, 3)
  assert.equal(slowBoth.flags.ambasRutas, true)
  assert.match(slowBoth.medal, /dos rutas/i)
})
