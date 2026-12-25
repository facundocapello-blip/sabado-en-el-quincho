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
  for (let i = s.next; i < s.drops.length; i = s.next) {
    const d = s.drops[i]
    const prev = s.caught, found = [...s.found]
    aim(s, d.target)
    step(s, d.end - s.t)
    if (d.item === 'mojado') {
      assert.deepEqual([...s.found], found)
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
  const { createCompras, step, aim, targetDrop, volver } = await shop()
  for (const seed of [1, 3, 17, 2026, 9999999]) {
    const s = createCompras({ seed })
    while (!s.completa) {
      const d = s.drops[s.next]
      step(s, Math.max(0, d.start - s.t))
      if (d.item === 'mojado') aim(s, d.target > .5 ? .2 : .8)
      else assert.equal(targetDrop(s, d.id), true)
      step(s, d.end - s.t)
    }
    assert.equal(volver(s), true)
    assert.equal(s.result.stars, 3)
    assert.equal(s.traps, 0)
    assert.deepEqual(s.result.flags, {
      carbonSeco: true, listaCompleta: true, itemsAtrapados: 5, puchos: false,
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

test('Mesa: coordenadas del arte, 4 lugares completos y dos fuentes distintas', async () => {
  const { createMesa, TARGETS, place, missing } = await table()
  const s = createMesa()
  assert.deepEqual(TARGETS.map(t => [t.nx,t.ny]), [
    [.26,.51],[.54,.35],[.44,.65],[.71,.46],[.49,.50],[.37,.57],
  ])
  for (let i = 0; i < 4; i++) {
    assert.equal(place(s, i, 'plato'), 'plato')
    assert.deepEqual(missing(s, i), ['vaso', s.orders[i]])
    assert.equal(place(s, i, 'vaso'), 'vaso')
    assert.equal(place(s, i), null)
    assert.equal(place(s, i, s.orders[i]), s.orders[i])
    assert.equal(place(s, i, s.orders[i]), null)
  }
  assert.equal(s.complete, 4)
  assert.equal(s.result, null)
  assert.equal(place(s, 4), 'ensaladera')
  assert.equal(place(s, 5), 'panera')
})

test('Mesa: errores, duplicados y zona inexistente nunca crean piezas ni puntos', async () => {
  const { createMesa, place } = await table()
  const s = createMesa()
  assert.equal(place(s, 0), null)
  assert.equal(place(s, 0, 'panera'), null)
  assert.equal(place(s, -1, 'plato'), null)
  assert.equal(place(s, 3, 'vaso'), 'vaso')
  const score = s.score
  assert.equal(place(s, 3, 'vaso'), null)
  assert.equal(place(s, 5, 'ensaladera'), null)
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
  const { createMesa, step, answer, place, stopKichi } = await table()
  const s = createMesa()
  step(s, 14)
  assert.equal(answer(s), false)
  step(s, 4)
  assert.equal(answer(s), true)
  place(s, 2, 'vaso')
  place(s, 2, 'plato')
  place(s, 2, s.orders[2])
  for (let i = 0; i < 440; i++) { step(s, .05); stopKichi(s) } // sin contestarle más a Ze Lois
  assert.deepEqual(s.result.flags, { mesaLista: false, lugaresCompletos: 1, respuestasZeLois: 1 })
  assert.equal(place(s, 0, 'plato'), null)
  assert.equal(answer(s), false)
})

test('Mesa: una mesa perfecta entrega el contexto para las mellis', async () => {
  const { createMesa, step, answer, place, stopKichi } = await table()
  const s = createMesa(), session = createSession()
  const avanzar = seg => {
    for (let i = 0; i < seg * 20 && !s.result; i++) { step(s, .05); if (s.asking) answer(s); stopKichi(s) }
  }
  for (let i = 0; i < 4; i++) {
    avanzar(3)
    place(s, i, 'vaso')
    place(s, i, 'plato')
    place(s, i, s.orders[i])
  }
  place(s, 4)
  place(s, 5)
  avanzar(40)
  assert.equal(s.result.flags.mesaLista, true)
  assert.equal(s.result.flags.lugaresCompletos, 4)
  assert.ok(s.result.flags.respuestasZeLois >= 1)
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
    const results = [], saved = []
    const ui = chapter.module.mountChapter({ container, onResult: r => saved.push(r), onFinish: r => results.push(r) })
    const props = imgs.filter(img => img.src.includes('/props/'))
    assert.equal(props.length, id === 'cap1' ? 9 : 7)
    assert.ok(props.every(img => img.src.endsWith('.webp') && typeof img.onerror === 'function'))
    for (let round = 0; round < 2; round++) {
      click(round ? 'again' : 'start')
      assert.equal(frames.size, 1)
      frame(40040)
      assert.equal(saved.length, round + 1, 'cada ronda se guarda una vez, sin esperar «¡Seguir!»')
      frame(1100)
      assert.equal(actions.get('seguir').hidden, false)
      assert.equal(frames.size, 1, 'en la tarjeta solo queda andando el dibujo')
      assert.equal(results.length, 0)
    }
    click('seguir')
    click('seguir')
    assert.equal(results.length, 1)
    assert.equal(results[0].elapsed, 40)
    assert.equal(saved.length, 2, '«¡Seguir!» no vuelve a guardar')
    assert.deepEqual(saved[1], results[0])
    ui.destroy()
    ui.destroy()
    assert.equal(frames.size, 0)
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

import fs from 'node:fs'
import path from 'node:path'

function richFixture({ reduce = false } = {}) {
  const win = new EventTarget()
  const doc = new EventTarget()
  const actions = new Map(), frames = new Map(), byClass = new Map(), timers = new Map()
  let now = 0, nextFrame = 0, nextTimer = 0
  doc.defaultView = win
  win.performance = { now: () => now }
  win.matchMedia = () => ({ matches: reduce })
  win.requestAnimationFrame = fn => { frames.set(++nextFrame, fn); return nextFrame }
  win.cancelAnimationFrame = id => frames.delete(id)
  win.setTimeout = (fn, ms) => { const id = ++nextTimer; timers.set(id, { fn, at: now + ms }); return id }
  win.clearTimeout = id => timers.delete(id)
  class Node extends EventTarget {
    constructor(tag) {
      super()
      this.ownerDocument = doc
      this.style = { setProperty(k, v) { this[k] = v } }
      this._cls = new Set()
      this.classList = {
        add: (...c) => c.forEach(x => this._cls.add(x)),
        remove: (...c) => c.forEach(x => this._cls.delete(x)),
        toggle: (x, f) => { const on = f === undefined ? !this._cls.has(x) : Boolean(f); if (on) this._cls.add(x); else this._cls.delete(x); return on },
        contains: x => this._cls.has(x),
      }
      this.children = []
      this.tagName = tag.toUpperCase()
      this.hidden = false
    }
    set className(v) {
      this._cls = new Set(String(v || '').split(/\s+/).filter(Boolean))
      for (const c of this._cls) {
        if (!byClass.has(c)) byClass.set(c, [])
        byClass.get(c).push(this)
      }
    }
    get className() { return [...this._cls].join(' ') }
    setAttribute(k, v) { (this.attrs ||= {})[k] = String(v); if (k === 'data-act') actions.set(v, this) }
    getBoundingClientRect() { return { left: 0, top: 0, right: 1280, bottom: 720, width: 1280, height: 720 } }
    getContext() { return null }
    append(...kids) { for (const k of kids) { this.children.push(k); k.parent = this } }
    get firstChild() { return this.children[0] }
    replaceChildren(...kids) { this.children = []; this.append(...kids) }
    remove() { if (this.parent) this.parent.children = this.parent.children.filter(k => k !== this) }
    focus() {}
  }
  doc.createElement = tag => new Node(tag)
  function advance(ms, stepMs = 20) {
    let rem = ms
    while (rem > 0) {
      const dt = Math.min(stepMs, rem)
      now += dt
      rem -= dt
      for (const [id, t] of [...timers]) {
        if (now >= t.at) { timers.delete(id); t.fn() }
      }
      const cbs = [...frames.values()]
      frames.clear()
      for (const cb of cbs) cb(now)
    }
  }
  const click = name => actions.get(name).dispatchEvent(new Event('click'))
  return { container: new Node('main'), actions, byClass, advance, click, win }
}

// Las pruebas de pantalla necesitan una mañana que empiece con carbón, pan y bolsa mojada.
async function seedCarbonPan() {
  const { createCompras } = await shop()
  return Array.from({ length: 500 }, (_, i) => i).find(n =>
    createCompras({ seed: n }).drops.slice(0, 3).map(d => d.item).join() === 'carbon,pan,mojado')
}

test('Compras regresión P1.1/P1.2/P1.3/P2.1: sin patinaje, ¡CORRETE! en primer plano, toast fuera de rostro y mojado sin auto-esquiva', async () => {
  const chapter = await loadChapterModule(getChapterMeta('cap1').modulePath)
  const { container, actions, byClass, advance, click, win } = richFixture({ reduce: false })
  const ui = chapter.module.mountChapter({ container, seed: await seedCarbonPan() })
  click('start')

  // 1) Atrapar el primer carbón seco y salir corriendo de inmediato hacia el pan (P1.1)
  advance(500)
  click('catch-carbon')
  advance(1900) // carbón aterriza en ~2.37s -> festejo + toast + globo
  const toasts = byClass.get('toast') || []
  assert.ok(toasts.length >= 1, 'Debe aparecer toast de puntaje')
  // P1.3: todo toast nace en la banda superior segura (top <= 45%, encima de la gorra)
  for (const t of toasts) {
    const topPct = parseFloat(t.style.top)
    assert.ok(topPct <= 45, `Toast demasiado bajo (${topPct}%), podría cruzar la cara`)
  }
  click('catch-pan')
  advance(180)
  const gesto = () => byClass.get('pose')[0].children[0].attrs['data-anima']
  assert.equal(gesto(), 'cepi-corre', 'Cepi no debe patinar congelado al correr')

  // 2) Esperar a que caiga el pan y llegue el primer carbón mojado -> verificar ¡CORRETE! y P2.1
  advance(2300) // pan aterriza ~4.49s, mojado aparece encima de Cepi
  const danger = byClass.get('danger-badge')[0]
  assert.equal(danger.hidden, false, 'El aviso ¡CORRETE! debe estar visible cuando Cepi está en peligro')
  assert.match(danger.textContent, /¡CORRETE!/)
  assert.notEqual(gesto(), 'cepi-corre', 'parado no sigue corriendo')

  // P2.1: tocar catch-mojado o apretar Espacio NO esquiva automáticamente (Cepi se queda en el blanco y recibe trampa)
  click('catch-mojado')
  win.dispatchEvent(Object.assign(new Event('keydown'), { code: 'Space', preventDefault() {} }))
  advance(2100)
  const stat = byClass.get('stat')[0].textContent
  assert.match(stat, /2\/5/, 'Debe seguir con 2/5 después del impacto')
  const badCallouts = (byClass.get('callout') || []).filter(c => c.classList.contains('bad'))
  assert.ok(badCallouts.length >= 1, 'Tocar carbón mojado no debe auto-esquivar: debe activar el impacto de trampa')
  ui.destroy()
})

test('Mesa: Ze Lois pregunta, aplaude y brinda; Martu entra caminando y salta con cada lugar listo', async () => {
  const chapter = await loadChapterModule(getChapterMeta('cap3').modulePath)
  const { container, byClass, advance, click } = richFixture({ reduce: false })
  const ui = chapter.module.mountChapter({ container, seed: 5 })
  const { createMesa, CONDIMENTS } = await table()
  const { orders } = createMesa({ seed: 5 })
  const gesto = (cls) => byClass.get(cls)[0].children[0].attrs['data-anima']
  assert.equal(gesto('hero'), 'zelois-quieto', 'la tarjeta de inicio también se mueve')
  click('start')
  advance(200)
  assert.equal(gesto('ze-pose'), 'zelois-quieto')
  assert.equal(gesto('martu'), 'martu-camina', 'Martu llega con un plato')
  advance(1600)
  assert.equal(gesto('martu'), 'martu-quieto')
  const servir = i => {
    for (const what of ['plato', 'vaso', orders[i]]) { click(`tray-${what}`); click(`place-${i}`) }
  }
  // Un condimento equivocado no se apoya y Ze Lois lo comenta
  click('tray-' + CONDIMENTS.find(c => c !== orders[0])); click('place-0')
  advance(60)
  const comentario = byClass.get('ze-say')[0]
  assert.equal(comentario.hidden, false)
  assert.ok(comentario.textContent.length > 5)
  servir(0)
  advance(60)
  assert.equal(gesto('martu'), 'martu-salta')
  assert.equal(gesto('ze-pose'), 'zelois-aplaude')
  let pregunto = false
  for (let i = 0; i < 400 && !pregunto; i++) { advance(50); pregunto = gesto('ze-pose') === 'zelois-habla' }
  assert.ok(pregunto, 'nunca preguntó si Luisa comió')
  assert.equal(gesto('lu-actor'), 'luisa-roba', 'mientras él pregunta, ella come a escondidas')
  click('ze')
  advance(60)
  assert.equal(gesto('lu-actor'), 'luisa-rie')
  assert.equal(gesto('ze-pose'), 'zelois-aplaude')
  for (const i of [1, 2, 3]) servir(i)
  click('place-4'); click('place-5')
  // Kichi todavía tiene que pasar: se lo frena y la mesa queda completa
  let frenado = false
  for (let i = 0; i < 400 && !frenado; i++) {
    advance(50)
    if (!byClass.get('kichi-actor')[0].hidden && !byClass.get('kichi-mark')[0].hidden) {
      assert.equal(gesto('kichi-actor'), 'kichi-asco', 'mientras se queja pone cara de asco')
      click('kichi')
      frenado = true
    }
    else if (!byClass.get('ze')[0].hidden && !byClass.get('ze')[0].disabled) click('ze')
  }
  assert.ok(frenado, 'Kichi nunca pasó')
  advance(60)
  assert.equal(gesto('ze-pose'), 'zelois-brinda', 'con la mesa completa, brinda')
  assert.equal(gesto('lu-actor'), 'luisa-beso')
  advance(9000)
  assert.equal(gesto('hero'), 'zelois-aplaude', 'y aplaude en la tarjeta final')
  ui.destroy()
})

test('Compras regresión P2.2/P2.3: ciclo run1..run4 alternado y globo finito en movimiento reducido', async () => {
  // P2.2: verificar que los 4 cuadros de corrida existen, son WebP válidos y run1 !== run3
  const dir = path.resolve('dist/saga/props/cap1')
  const bufs = [1, 2, 3, 4].map(i => fs.readFileSync(path.join(dir, `cepi_run${i}.webp`)))
  for (const b of bufs) assert.equal(b.subarray(0, 4).toString('ascii'), 'RIFF')
  assert.equal(bufs[0].equals(bufs[2]), false, 'cepi_run1 y cepi_run3 no pueden ser idénticos')

  // P2.3: en prefers-reduced-motion: reduce, el globo se oculta automáticamente y no queda permanente
  const chapter = await loadChapterModule(getChapterMeta('cap1').modulePath)
  const { container, byClass, advance, click } = richFixture({ reduce: true })
  const ui = chapter.module.mountChapter({ container, seed: await seedCarbonPan() })
  click('start')
  advance(500)
  click('catch-carbon')
  advance(1900)
  const fx = byClass.get('fx')[0]
  assert.ok(fx.children.some(c => c.classList.contains('callout')), 'El globo debe aparecer en reduced-motion')
  advance(1600)
  assert.equal(fx.children.some(c => c.classList.contains('callout')), false, 'El globo no debe quedar permanente en reduced-motion')
  ui.destroy()
})

test('Compras: suena el teléfono, se ofrece volver o quedarse y los dos botones andan', async () => {
  const chapter = await loadChapterModule(getChapterMeta('cap1').modulePath)
  const { container, actions, byClass, advance, click, win } = richFixture({ reduce: false })
  const tecla = code => win.dispatchEvent(Object.assign(new Event('keydown'), { code, preventDefault() {} }))
  const seed = await seedCarbonPan()
  const { createCompras, LIST, PIDE } = await shop()
  assert.equal(PIDE, 'lale')
  const saved = []
  const ui = chapter.module.mountChapter({ container, seed, onResult: r => saved.push(r) })
  click('start')
  const phone = byClass.get('phone')[0], choice = byClass.get('choice')[0]
  const faltan = new Set(LIST)
  let t = 0, sono = false
  for (const d of createCompras({ seed }).drops) {
    if (!faltan.has(d.item)) continue
    advance((d.start - t) * 1000)
    t = d.start
    click(`catch-${d.item}`)
    faltan.delete(d.item)
    advance((d.end - t) * 1000 + 250)
    t = d.end + .25
    sono ||= !phone.hidden
    if (!faltan.size) break
  }
  assert.ok(sono, 'nunca sonó el teléfono')
  assert.equal(choice.hidden, false, 'con la lista completa se elige')
  assert.match(actions.get('volver').textContent, /Volver ya.*\+\d+/)
  tecla('KeyQ')
  assert.equal(actions.get('quedarme').hidden, true)
  tecla('KeyV')
  advance(1500)
  assert.equal(saved.length, 1)
  assert.equal(saved[0].flags.listaCompleta, true)
  assert.ok(saved[0].elapsed < 40)
  ui.destroy()
})

test('Mesa: con teclado se elige, se pone, se vuelve a preguntar y se frena a Kichi', async () => {
  const chapter = await loadChapterModule(getChapterMeta('cap3').modulePath)
  const { container, actions, byClass, advance, click, win } = richFixture({ reduce: false })
  const tecla = code => win.dispatchEvent(Object.assign(new Event('keydown'), { code, preventDefault() {} }))
  const ui = chapter.module.mountChapter({ container, seed: 5 })
  click('start')
  advance(3000)
  const pedido = actions.get('pedido-0')
  assert.equal(pedido.children[1].hidden, true, 'el pedido ya se guardó')
  tecla('KeyQ')
  assert.equal(pedido.children[1].hidden, false, 'Q lo repite')
  tecla('Digit5')
  assert.equal(actions.get('tray-mayonesa').attrs['aria-pressed'], 'true')
  const { createMesa, CONDIMENTS } = await table()
  const { orders } = createMesa({ seed: 5 })
  tecla(`Digit${3 + CONDIMENTS.indexOf(orders[0])}`)
  tecla('Enter')
  assert.equal(pedido.hidden, true, 'Enter pone el condimento en el lugar enfocado')
  tecla('ArrowRight')
  tecla(`Digit${3 + CONDIMENTS.indexOf(orders[1])}`)
  tecla('Enter')
  assert.equal(actions.get('pedido-1').hidden, true, 'las flechas cambian de lugar')
  const kichi = byClass.get('kichi-actor')[0]
  for (let i = 0; i < 300 && kichi.hidden; i++) {
    advance(50)
    if (!byClass.get('ze')[0].hidden && !byClass.get('ze')[0].disabled) tecla('Space')
  }
  if (kichi.hidden) { ui.destroy(); assert.fail('Kichi nunca pasó') }
  tecla('Space')
  advance(100)
  assert.equal(byClass.get('kichi-mark')[0].hidden, true, 'Espacio lo frena')
  assert.match(byClass.get('kichi-say')[0].textContent, /Bueno/)
  ui.destroy()
})
