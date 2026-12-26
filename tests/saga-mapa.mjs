import test from 'node:test'
import assert from 'node:assert/strict'
import { createAudio } from '../dist/audio.mjs'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createSession, CHAPTERS } from '../dist/saga/contrato.mjs'
import { MAP_PINS, bootSaga, buildMapViewModel, pickSpotlightQuote, probeAvailableModules } from '../dist/saga/mapa.mjs'
import { ZONAS, encuadre, garabato } from '../dist/saga/descubrir.mjs'
import { dibujarCamino, tramo } from '../dist/saga/camino.mjs'
import { FONDOS, getBackdrop } from '../dist/saga/fondos.mjs'
import { computeCap5Result } from '../dist/juego.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DIST_DIR = path.resolve(__dirname, '..', 'dist')

test('buildMapViewModel marca Cap. 5 jugable con pin y fondo asociados', () => {
  const s = createSession()
  const vm = buildMapViewModel(s, { cap5: true }, true)
  assert.equal(vm.cards.length, 7)
  assert.equal(vm.recommendedId, 'cap5')
  const cap5 = vm.cards.find((c) => c.id === 'cap5')
  const cap4 = vm.cards.find((c) => c.id === 'cap4')
  assert.equal(cap5.playable, true)
  assert.equal(cap5.statusLabel, '¡Jugar!')
  assert.equal(cap4.playable, false)
  assert.equal(cap4.statusLabel, 'En taller')
  assert.equal(cap4.backdrop, 'saga/fondos/cap4-sillitas.webp')
})

test('MAP_PINS cubre los 7 capítulos dentro del área segura del overworld', () => {
  for (const ch of CHAPTERS) {
    const pin = MAP_PINS[ch.id]
    assert.ok(pin, `Falta pin para ${ch.id}`)
    assert.ok(pin.x >= 10 && pin.x <= 88, `pin.x fuera de margen en ${ch.id}: ${pin.x}`)
    assert.ok(pin.y >= 18 && pin.y <= 78, `pin.y fuera de margen en ${ch.id}: ${pin.y}`)
  }
})

test('todos los 8 fondos AAA existen en dist/saga/fondos y son WebP válidos', () => {
  assert.equal(getBackdrop('mapa'), 'saga/fondos/mapa-overworld.webp')
  assert.equal(getBackdrop('cap6'), 'saga/fondos/cap6-bacha.webp')
  assert.equal(getBackdrop('postal'), 'saga/fondos/postal-atardecer.webp')
  assert.equal(Object.keys(FONDOS).length, 8)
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
  const q6 = pickSpotlightQuote(7)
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

test('cap5: la vuelta por la tele es más larga y también llega a 3 estrellas', () => {
  const tele = (elapsed) => computeCap5Result({ elapsed, route: 'tele' }, new Set(['tele'])).stars
  assert.deepEqual([tele(22), tele(26), tele(27), tele(39)], [3, 3, 2, 1])
  const atajo = (elapsed) => computeCap5Result({ elapsed, route: 'atajo' }, new Set(['atajo'])).stars
  assert.deepEqual([atajo(18), atajo(22), atajo(31)], [3, 2, 1])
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

test('audio: conserva la API de los siete capítulos, incluso sin Web Audio', () => {
  const audio = createAudio()
  const legacy = 'unlock pick kick serveImpact kichiGoal loisBark lose step ui sizzle splash kiss fanfare setMuted toggleMute isMuted suspend resume'
  for (const key of (legacy + ' scrub rinse shine mapClick camera ambience destroy').split(' ')) {
    assert.equal(typeof audio[key], 'function', key)
    assert.doesNotThrow(() => audio[key]())
  }
})

test('audio: gesto WebKit, cooldown en t=0, corte real al mutear, interrupción y teardown', () => {
  const original = globalThis.window
  const created = []
  const param = () => ({
    setValueAtTime() {}, setTargetAtTime() {}, linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {}, cancelScheduledValues() {},
  })
  const unit = () => ({
    connect() {}, disconnect() { this.disconnected = true },
    gain: param(), frequency: param(), Q: param(), playbackRate: param(),
    start() { created.push(this) }, stop(t) { this.stopAt = t },
  })
  let ctx
  class FakeContext {
    constructor() {
      ctx = this
      this.state = 'suspended'
      this.currentTime = 0
      this.sampleRate = 8000
    }
    createGain = unit
    createBufferSource = unit
    createOscillator = unit
    createBiquadFilter = unit
    createBuffer(_, n) { return { getChannelData: () => new Float32Array(n) } }
    resume() { this.state = 'running'; return Promise.resolve() }
    suspend() { this.state = 'suspended'; return Promise.resolve() }
    close() { this.state = 'closed'; return Promise.resolve() }
  }
  globalThis.window = { webkitAudioContext: FakeContext }
  try {
    const audio = createAudio()
    assert.equal(ctx, undefined)
    audio.unlock()
    assert.equal(ctx.state, 'running')
    const start = created.length
    audio.scrub()
    const one = created.length
    assert.ok(one > start)
    for (let i = 0; i < 200; i++) audio.scrub()
    assert.equal(created.length, one)
    ctx.currentTime = .35
    audio.scrub()
    assert.ok(created.length > one)
    const count = created.length
    assert.equal(audio.toggleMute(), true)
    audio.mapClick(); audio.camera(); audio.shine(); audio.rinse()
    assert.equal(created.length, count)
    assert.ok(created.every(n => n.disconnected || n.stopAt <= ctx.currentTime + .04))
    assert.equal(audio.toggleMute(), false)
    ctx.state = 'interrupted'
    audio.unlock()
    assert.equal(ctx.state, 'running')
    for (const key of ['mapClick', 'camera', 'rinse', 'shine']) {
      const before = created.length
      audio[key]()
      assert.ok(created.length > before, key)
    }
    audio.suspend()
    assert.equal(ctx.state, 'suspended')
    audio.resume()
    assert.equal(ctx.state, 'running')
    // Volver a la pestaña con el juego en pausa: el sonido se corta aunque todavía esté volviendo
    audio.suspend()
    ctx.state = 'running' // el navegador termina de volver recién ahora
    ctx.onstatechange()
    assert.equal(ctx.state, 'suspended')
    audio.destroy()
    assert.equal(ctx.state, 'closed')
    const end = created.length
    audio.unlock(); audio.ui()
    assert.equal(created.length, end)
  } finally {
    if (original === undefined) delete globalThis.window
    else globalThis.window = original
  }
})

test('mapa: los siete carteles del camino no se pisan ni invaden las barras de arriba y abajo', () => {
  // En porcentaje: el nodo y su nombre (dos renglones), en el peor caso, el celular
  const cajas = Object.values(MAP_PINS).flatMap(({ x, y, lado }) => {
    const nombre = lado === 'abajo' ? [x - 8, y + 4, x + 8, y + 14] : lado === 'derecha' ? [x + 2.3, y - 5, x + 18, y + 5] : [x - 18, y - 5, x - 2.3, y + 5]
    return [[x - 2.2, y - 4, x + 2.2, y + 4], nombre].map((caja) => ({ x, caja }))
  })
  cajas.forEach(({ x, caja: a }, i) => {
    assert.ok(a[0] >= 0 && a[2] <= 100 && a[1] >= 15 && a[3] <= 85, JSON.stringify(a))
    for (const { x: otro, caja: b } of cajas.slice(0, i)) {
      if (x !== otro) assert.ok(a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1], `${a} pisa ${b}`)
    }
  })
})

test('el camino va del nivel 1 al 7 sin cortes ni salirse del dibujo', () => {
  assert.deepEqual(tramo('cap1'), [])
  CHAPTERS.slice(1).forEach(({ id }, i) => {
    const puntos = tramo(id), desde = MAP_PINS[CHAPTERS[i].id], hasta = MAP_PINS[id]
    assert.deepEqual(puntos[0], [desde.x, desde.y])
    assert.ok(Math.hypot(puntos.at(-1)[0] - hasta.x, puntos.at(-1)[1] - hasta.y) < .01)
    for (const [x, y] of puntos) assert.ok(x > 1 && x < 99 && y > 1 && y < 99, id)
  })
  assert.equal(dibujarCamino(['cap1', 'cap2']).match(/<path/g).length, 3)
})

// DOM mínimo para arrancar el mapa en Node: guarda el HTML y entrega un nodo por selector.
function fakeElement() {
  const found = new Map()
  let html = ''
  return {
    hidden: false,
    classList: { toggle() {}, add() {}, remove() {} },
    get innerHTML() { return html },
    set innerHTML(value) { html = value; found.clear() },
    append() {}, remove() {}, setAttribute() {}, addEventListener() {}, focus() {},
    replaceChildren() { html = ''; found.clear() },
    contains: () => false,
    querySelector(selector) {
      if (!found.has(selector)) found.set(selector, fakeElement())
      return found.get(selector)
    },
    querySelectorAll: () => [],
  }
}

test('E7: la campaña arranca con un solo capítulo y la postal se abre recién con los siete; con «Ver todo», siempre', async () => {
  const original = { window: globalThis.window, document: globalThis.document }
  const created = []
  let opened = 0
  globalThis.window = { addEventListener() {} }
  globalThis.document = {
    createElement() { const node = fakeElement(); created.push(node); return node },
    addEventListener() {},
    getElementById: () => null,
  }
  try {
    const app = await bootSaga({
      root: fakeElement(),
      importer: async (path) => {
        if (path.endsWith('postal.mjs')) return { mountPostal: () => { opened++; return { destroy() {} } } }
        throw new Error('sin capítulos en esta prueba')
      },
    })
    const layer = (name) => created.find((node) => node.className === name)
    const map = layer('saga-map'), stage = layer('saga-stage')
    const click = (node, selector) => node.querySelector(selector).onclick()
    const finish = (id) => app.session.recordFinish(id, { stars: 1, medal: 'Prueba' })

    const pins = () => [...map.innerHTML.matchAll(/data-chapter="(cap\d)"/g)].map((m) => m[1])
    assert.deepEqual(pins(), ['cap1'], 'de entrada sólo se ve el primero')
    click(map, '#map-mode')
    assert.equal(pins().length, 7)
    click(map, '#map-postal')
    assert.equal(opened, 1, '«Ver todo» abre la postal como siempre')
    app.exitActiveStage()
    click(map, '#map-mode')

    for (const id of ['cap1', 'cap2', 'cap3', 'cap4', 'cap5', 'cap6']) finish(id)
    app.renderMap()
    assert.equal(pins().length, 7)
    assert.doesNotMatch(map.innerHTML, /Sacar la foto/)
    finish('cap7')
    app.renderMap()
    assert.match(map.innerHTML, /Sacar la foto/)
    click(map, '#map-play-rec')
    assert.equal(opened, 2, 'con los siete completos se abre')
    assert.equal(stage.hidden, false)
    app.destroy()
  } finally {
    for (const [key, value] of Object.entries(original)) {
      if (value === undefined) delete globalThis[key]
      else globalThis[key] = value
    }
  }
})

test('el mapa se descubre sin mostrar fuera del dibujo, y cada garabato cae en su zona', () => {
  const tabla = { ancho: 693, alto: 390 }
  for (const [x, y] of [[0, 0], [1, 1], [.5, .5], [.22, .3]]) {
    const c = encuadre({ ancho: 844, alto: 390, tabla, zoom: 1.55, x, y })
    assert.ok(Math.abs(c.x) <= (693 * 1.55 - 844) / 2 && Math.abs(c.y) <= (390 * 1.55 - 390) / 2)
  }
  assert.deepEqual(encuadre({ ancho: 844, alto: 390, tabla, zoom: 1, x: .1, y: .9 }), { x: 0, y: 0 })
  for (const { id } of CHAPTERS) {
    const z = ZONAS[id], puntos = garabato(id)
    assert.ok(puntos.length > 8)
    for (const [x] of puntos) assert.ok(Math.abs(x / 1.28 - z.x) <= z.rx * 1.1, id)
  }
})

test('el avance guardado vuelve entero, y si está roto se empieza de cero', () => {
  let caja = null
  const guardado = { leer: () => caja && JSON.parse(caja), guardar: (d) => { caja = JSON.stringify(d) } }
  const s = createSession(guardado)
  s.recordFinish('cap1', { stars: 3, medal: 'Compras', elapsed: 20, flags: { carbonSeco: true } })
  const otra = createSession(guardado)
  assert.deepEqual(otra.summary(), s.summary())
  assert.equal(otra.isUnlocked('cap2'), true)
  otra.reset()
  assert.equal(createSession(guardado).summary().completedCount, 0)
  for (const roto of ['"hola"', '[1]', '{"cap1":4,"cap9":{"stars":3}}']) {
    caja = roto
    assert.equal(createSession(guardado).summary().completedCount, 0)
  }
})
