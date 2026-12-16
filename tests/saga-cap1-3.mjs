import test from 'node:test'
import assert from 'node:assert/strict'
import { createSession, getChapterMeta, loadChapterModule, normalizeResult } from '../dist/saga/contrato.mjs'
import { createAsado, FIRE, step as stepFire } from '../dist/saga/cap2-reglas.mjs'
import { getBackdrop } from '../dist/saga/fondos.mjs'

for (const id of ['cap1', 'cap3']) {
  test(`${id}: el cargador real del mapa encuentra mountChapter y el fondo`, async () => {
    const chapter = getChapterMeta(id)
    const loaded = await loadChapterModule(chapter.modulePath)
    assert.equal(loaded.ok, true, loaded.error?.message)
    assert.equal(chapter.targetSeconds, 40)
    assert.equal(getBackdrop(id), id === 'cap1' ? 'saga/fondos/cap1-almacen.webp' : 'saga/fondos/cap3-mesa.webp')
    assert.throws(() => loaded.module.mountChapter(), /container/)
  })
}

const shop = () => import('../dist/saga/cap1-reglas.mjs')
const table = () => import('../dist/saga/cap3-reglas.mjs')

test('Compras: cuatro orígenes, anticipación, arco y caída sobre la canasta', async () => {
  const { createCompras, STALLS, LIST, flight } = await shop()
  assert.deepEqual(STALLS.map(s => [s.nx, s.ny]), [[.24,.56],[.50,.52],[.63,.60],[.84,.58]])
  const { drops } = createCompras()
  assert.equal(new Set(drops.map(d => d.stall)).size, 4)
  assert.equal(LIST.length, 5)
  for (const d of drops) {
    const from = STALLS[d.stall]
    const a = flight(d, d.start), b = flight(d, d.end), mid = flight(d, (d.start + d.end) / 2)
    assert.equal(a.x, from.nx)
    assert.equal(a.y, from.ny)
    assert.ok(mid.y < Math.min(from.ny, b.y))
    assert.ok(Math.abs(b.x - d.target) < 1e-8 && b.x >= .10 && b.x <= .90)
    assert.ok(b.y > .60 && b.y < .84 && d.end <= 40)
  }
})

test('Compras: joystick, objetivos y paredes no teletransportan ni traban a Cepi', async () => {
  const { createCompras, step, aim, targetDrop } = await shop()
  const s = createCompras()
  assert.equal(targetDrop(s, -1), false)
  step(s, 1, -1)
  assert.equal(s.x, .1)
  step(s, .1, 1)
  assert.ok(s.x > .1)
  aim(s, 2)
  assert.ok(s.x < .9)
  step(s, 1)
  assert.equal(s.x, .9)
  step(s, .1, -1)
  assert.ok(s.x < .9)
  aim(s, -3)
  step(s, 1)
  assert.equal(s.x, .1)
})

test('Compras: la bolsa rota corta el combo, no suma ni quita el carbón seco', async () => {
  const { createCompras, step, aim } = await shop()
  const s = createCompras()
  for (const d of s.drops) {
    const prev = s.caught
    aim(s, d.target)
    step(s, d.end - s.t)
    if (d.item === 'mojado') {
      assert.ok(s.found.has('carbon'))
      assert.equal(s.caught, prev)
      assert.equal(s.combo, 0)
      assert.equal(s.traps, 1)
      return
    }
  }
  assert.fail('No hubo ninguna trampa')
})

test('Compras: 40 segundos incluso en pasos largos, no gana quien se queda quieto', async () => {
  const { createCompras, step } = await shop()
  for (let seed = 1; seed <= 30; seed++) {
    const s = createCompras({ seed })
    step(s, 39.99)
    assert.equal(s.result, null)
    step(s, 50)
    assert.equal(s.result.elapsed, 40)
    assert.equal(s.result.flags.listaCompleta, false)
    assert.deepEqual(s.result, normalizeResult(s.result))
    const before = structuredClone(s.result)
    step(s, 5, 1)
    assert.deepEqual(s.result, before)
  }
})

test('Compras: apuntar a productos y esquivar permite 3 estrellas y activa Cap. 2 real', async () => {
  const { createCompras, step, aim, targetDrop } = await shop()
  for (const seed of [1, 3, 17, 2026, 9999999]) {
    const s = createCompras({ seed })
    for (const d of s.drops) {
      step(s, Math.max(0, d.start - s.t))
      if (d.item === 'mojado') aim(s, d.target > .5 ? .2 : .8)
      else assert.equal(targetDrop(s, d.id), true)
      step(s, d.end - s.t)
    }
    step(s, 40)
    assert.equal(s.result.stars, 3)
    assert.equal(s.traps, 0)
    assert.deepEqual(s.result.flags, {
      carbonSeco: true, listaCompleta: true, itemsAtrapados: s.drops.filter(d => d.item !== 'mojado').length,
    })
    const session = createSession()
    session.recordFinish('cap1', s.result)
    const fuego = createAsado(session.getContext()), base = createAsado()
    assert.equal(fuego.heat, FIRE.startHeatCarbonSeco)
    assert.equal(base.heat, FIRE.startHeat)
    for (let i = 0; i < 180; i++) { stepFire(fuego, 1 / 60); stepFire(base, 1 / 60) }
    assert.ok(fuego.heat > base.heat)
  }
})

test('Mesa: coordenadas del arte, 6 cubiertos completos y dos fuentes distintas', async () => {
  const { createMesa, TARGETS, place, missing } = await table()
  const s = createMesa()
  assert.deepEqual(TARGETS.map(t => [t.nx,t.ny]), [
    [.26,.51],[.40,.43],[.54,.35],[.44,.65],[.58,.55],[.71,.46],[.49,.50],[.37,.57],
  ])
  for (let i = 0; i < 6; i++) {
    assert.equal(place(s, i, 'plato'), 'plato')
    assert.deepEqual(missing(s, i), ['vaso'])
    assert.equal(place(s, i), 'vaso')
    assert.equal(place(s, i), null)
  }
  assert.equal(s.complete, 6)
  assert.equal(s.result, null)
  assert.equal(place(s, 6), 'ensaladera')
  assert.equal(place(s, 7), 'panera')
})

test('Mesa: errores, duplicados y zona inexistente nunca crean piezas ni puntos', async () => {
  const { createMesa, place } = await table()
  const s = createMesa()
  assert.equal(place(s, 0), null)
  assert.equal(place(s, 0, 'panera'), null)
  assert.equal(place(s, -1, 'plato'), null)
  assert.equal(place(s, 5, 'vaso'), 'vaso')
  const score = s.score
  assert.equal(place(s, 5, 'vaso'), null)
  assert.equal(place(s, 7, 'ensaladera'), null)
  assert.equal(s.complete, 0)
  assert.equal(s.score, score)
})

test('Mesa: Ze Lois cada 9 s, una sola respuesta suma calma, combo y puntos', async () => {
  const { createMesa, step, answer } = await table()
  const s = createMesa()
  assert.equal(answer(s), false)
  for (const t of [9, 18, 27, 36]) {
    step(s, t - s.t - .01)
    assert.equal(s.asking, false)
    step(s, .01)
    assert.equal(s.asking, true)
    const { score, calm, combo } = s
    assert.equal(answer(s), true)
    assert.ok(s.score > score && s.calm > calm && s.combo > combo)
    assert.equal(answer(s), false)
  }
  step(s, 60)
  assert.deepEqual(s.result.flags, { mesaLista: false, lugaresCompletos: 0, respuestasZeLois: 4 })
  assert.equal(s.result.elapsed, 40)
  assert.deepEqual(s.result, normalizeResult(s.result))
})

test('Mesa: una consulta vencida no puntúa y la siguiente sigue siendo contestable', async () => {
  const { createMesa, step, answer, place } = await table()
  const s = createMesa()
  step(s, 14)
  assert.equal(answer(s), false)
  step(s, 4)
  assert.equal(answer(s), true)
  place(s, 2, 'vaso')
  place(s, 2)
  step(s, 22)
  assert.deepEqual(s.result.flags, { mesaLista: false, lugaresCompletos: 1, respuestasZeLois: 1 })
  assert.equal(place(s, 0, 'plato'), null)
  assert.equal(answer(s), false)
})

test('Mesa: una mesa perfecta entrega el contexto para las mellis', async () => {
  const { createMesa, step, answer, place } = await table()
  const s = createMesa(), session = createSession()
  for (let i = 0; i < 6; i++) {
    step(s, 3)
    if (s.asking) answer(s)
    place(s, i, 'vaso')
    place(s, i, 'plato')
  }
  place(s, 6)
  place(s, 7)
  step(s, 40)
  assert.deepEqual(s.result.flags, { mesaLista: true, lugaresCompletos: 6, respuestasZeLois: 2 })
  assert.equal(s.result.stars, 3)
  session.recordFinish('cap3', s.result)
  assert.equal(session.getContext().mesaLista, true)
  assert.equal(session.getCurrentId(), 'cap4')
})

// DOM mínimo, sin dependencias ni reloj real. Se prueba el montaje de cada
// capítulo, además de las simulaciones puras: un render tardío o doble toque
// no deben acreditar la ronda dos veces ni dejar listeners en el mapa.
function fixture() {
  const win = new EventTarget()
  const doc = new EventTarget()
  const actions = new Map(), frames = new Map(), imgs = []
  let now = 0, next = 0
  doc.defaultView = win
  win.performance = { now: () => now }
  win.requestAnimationFrame = fn => { frames.set(++next, fn); return next }
  win.cancelAnimationFrame = id => frames.delete(id)
  class Node extends EventTarget {
    constructor(tag) {
      super()
      this.ownerDocument = doc
      this.style = {}
      this.classList = { add() {}, remove() {}, toggle() {} }
      this.children = []
      this.tagName = tag.toUpperCase()
      if (tag === 'img') imgs.push(this)
    }
    setAttribute(k, v) { if (k === 'data-act') actions.set(v, this) }
    getBoundingClientRect() { return { width: 1280, height: 720 } }
    getContext() { return null }
    append(...kids) { for (const k of kids) { this.children.push(k); k.parent = this } }
    get firstChild() { return this.children[0] }
    replaceChildren() { this.children = [] }
    remove() { this.parent.children = this.parent.children.filter(k => k !== this) }
    focus() {}
  }
  doc.createElement = tag => new Node(tag)
  function frame(dt) {
    now += dt
    const callbacks = [...frames.values()]
    frames.clear()
    for (const cb of callbacks) cb(now)
  }
  const click = name => actions.get(name).dispatchEvent(new Event('click'))
  return { container: new Node('main'), actions, frame, frames, click, imgs, win }
}

for (const id of ['cap1', 'cap3']) {
  test(`${id}: revancha y ¡Seguir! manual único; destroy limpia incluso si el arte no llegó`, async () => {
    const chapter = await loadChapterModule(getChapterMeta(id).modulePath)
    const { container, frame, click, actions, frames, imgs, win } = fixture()
    const results = []
    const ui = chapter.module.mountChapter({ container, onFinish: r => results.push(r) })
    const props = imgs.filter(img => img.src.includes('/props/'))
    assert.equal(props.length, id === 'cap1' ? 15 : 4)
    assert.ok(props.every(img => img.src.endsWith('.webp') && typeof img.onerror === 'function'))
    for (let round = 0; round < 2; round++) {
      click(round ? 'again' : 'start')
      assert.equal(frames.size, 1)
      frame(40040)
      frame(1100)
      assert.equal(actions.get('seguir').hidden, false)
      assert.equal(frames.size, 0)
      assert.equal(results.length, 0)
    }
    click('seguir')
    click('seguir')
    assert.equal(results.length, 1)
    assert.equal(results[0].elapsed, 40)
    ui.destroy()
    ui.destroy()
    assert.equal(container.children.length, 0)
    assert.ok(props.every(img => img.onerror === null && img.onload === null))

    let exits = 0
    const other = chapter.module.mountChapter({ container, onExit: () => { exits++ } })
    click('start')
    frame(1000)
    other.destroy()
    win.dispatchEvent(Object.assign(new Event('keydown'), { code: 'Escape' }))
    click('back')
    assert.equal(exits, 0)
    assert.equal(frames.size, 0)
    assert.equal(container.children.length, 0)
  })
}
