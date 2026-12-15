import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createSession, CHAPTERS } from '../dist/saga/contrato.mjs'
import { MAP_PINS, buildMapViewModel, pickSpotlightQuote, probeAvailableModules } from '../dist/saga/mapa.mjs'
import { FONDOS, getBackdrop } from '../dist/saga/fondos.mjs'
import { computeCap5Result } from '../dist/juego.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DIST_DIR = path.resolve(__dirname, '..', 'dist')

test('buildMapViewModel marca Cap. 5 jugable con pin y fondo asociados', () => {
  const s = createSession()
  const vm = buildMapViewModel(s, { cap5: true }, true)
  assert.equal(vm.cards.length, 6)
  assert.equal(vm.recommendedId, 'cap5')
  const cap5 = vm.cards.find((c) => c.id === 'cap5')
  const cap4 = vm.cards.find((c) => c.id === 'cap4')
  assert.equal(cap5.playable, true)
  assert.equal(cap5.statusLabel, '¡Jugar!')
  assert.equal(cap4.playable, false)
  assert.equal(cap4.statusLabel, 'En taller')
  assert.equal(cap4.backdrop, 'saga/fondos/cap4-sillitas.webp')
})

test('MAP_PINS cubre los 6 capítulos dentro del área segura del overworld', () => {
  for (const ch of CHAPTERS) {
    const pin = MAP_PINS[ch.id]
    assert.ok(pin, `Falta pin para ${ch.id}`)
    assert.ok(pin.x >= 10 && pin.x <= 88, `pin.x fuera de margen en ${ch.id}: ${pin.x}`)
    assert.ok(pin.y >= 18 && pin.y <= 78, `pin.y fuera de margen en ${ch.id}: ${pin.y}`)
  }
})

test('todos los 7 fondos AAA existen en dist/saga/fondos y son WebP válidos', () => {
  assert.equal(getBackdrop('mapa'), 'saga/fondos/mapa-overworld.webp')
  assert.equal(getBackdrop('cap6'), 'saga/fondos/cap6-bacha.webp')
  assert.equal(getBackdrop('postal'), 'saga/fondos/postal-atardecer.webp')
  assert.equal(Object.keys(FONDOS).length, 7)
  for (const entry of Object.values(FONDOS)) {
    assert.equal(entry.ready, true, `Fondo aún marcado no listo: ${entry.id}`)
    const full = path.join(DIST_DIR, entry.path)
    assert.ok(fs.existsSync(full), `Falta fondo AAA: ${entry.path}`)
    const buf = fs.readFileSync(full)
    assert.ok(buf.length > 20_000, `Fondo sospechosamente chico: ${entry.path}`)
    assert.equal(buf.subarray(0, 4).toString('ascii'), 'RIFF')
    assert.equal(buf.subarray(8, 12).toString('ascii'), 'WEBP')
  }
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
