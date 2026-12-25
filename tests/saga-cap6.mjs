import test from 'node:test'
import assert from 'node:assert/strict'
import { CHAPTERS, createSession, normalizeResult } from '../dist/saga/contrato.mjs'
import { ELENCO, createCastHelper } from '../dist/saga/elenco.mjs'
import {
  LAVADO,
  PIEZAS,
  LINES,
  createLavado,
  step,
  scrub,
  burstScrub,
  rinse,
  llamar,
  cleanRatio,
  currentPiece,
  timeRemaining,
  drainEvents,
  toFinishPayload,
} from '../dist/saga/cap6-reglas.mjs'

const DT = 1 / 60

function advance(s, seconds, onTick) {
  const n = Math.round(seconds / DT)
  for (let i = 0; i < n && s.phase !== 'fin'; i++) {
    onTick?.(s)
    step(s, DT)
  }
  return s
}

/** Zigzag de esponja sobre toda la pieza, como lo haría un dedo. */
function zigzag(s, passes = 1) {
  for (let p = 0; p < passes; p++) {
    let dir = 1
    for (let y = -0.9; y <= 0.91; y += 0.3) {
      scrub(s, -0.95 * dir, y, 0.95 * dir, y)
      dir = -dir
    }
  }
}

function washCurrent(s) {
  for (let i = 0; i < 12 && currentPiece(s)?.state === 'bacha'; i++) zigzag(s)
}

/** Partida entera de alguien que lava y no deja que Facu se raje. */
function playAll(s, pause = 2) {
  const vigilar = (st) => { if (st.facu.estado === 'escapa') llamar(st) }
  while (s.phase !== 'fin') {
    washCurrent(s)
    advance(s, pause, vigilar)
    rinse(s)
    advance(s, LAVADO.rinseTime + 0.05, vigilar)
  }
  return s
}

// ---------------------------------------------------------------------------
// Reglas puras (cap6-reglas.mjs)
// ---------------------------------------------------------------------------
test('cap6: cinco piezas en orden y la tabla del asado es el jefe final', () => {
  const meta = CHAPTERS.find((c) => c.id === 'cap6')
  assert.equal(meta.modulePath, './cap6-platos.mjs')
  assert.equal(LAVADO.duration, meta.targetSeconds)
  assert.deepEqual(PIEZAS.map((p) => p.id), ['plato-chimi', 'plato-graso', 'fuente', 'vaso', 'tabla'])
  assert.deepEqual(PIEZAS.map((p) => p.prop), ['plato', 'plato', 'fuente', 'vaso', 'tabla'])
  assert.deepEqual(PIEZAS.filter((p) => p.boss).map((p) => p.id), ['tabla'])
  assert.equal(PIEZAS.at(-1).name, '¡La tabla del asado!')
})

test('cap6: arranca con la primera pieza en la bacha, toda sucia, y Cepi da el pie canónico', () => {
  const s = createLavado()
  assert.equal(currentPiece(s).id, 'plato-chimi')
  assert.equal(currentPiece(s).state, 'bacha')
  assert.equal(cleanRatio(currentPiece(s)), 0)
  assert.deepEqual(s.pieces.slice(1).map((p) => p.state), ['pila', 'pila', 'pila', 'pila'])
  const says = drainEvents(s).filter((e) => e.type === 'say')
  assert.deepEqual(says.map((e) => [e.who, e.text]), [['cepi', ELENCO.cepi.lines.dishes[0]]])
  assert.deepEqual(drainEvents(s), [])
})

test('cap6: frotar borra solo donde pasa la esponja', () => {
  const s = createLavado()
  const p = currentPiece(s)
  scrub(s, -0.9, -0.6, 0.9, -0.6)
  const at = (x, y) => p.grid[Math.floor(((y + 1) / 2) * LAVADO.gridSize) * LAVADO.gridSize + Math.floor(((x + 1) / 2) * LAVADO.gridSize)]
  assert.ok(at(0, -0.6) < 1, 'bajo la esponja debe aflojar')
  assert.equal(at(0, 0.6), 1, 'lejos de la esponja sigue sucio')
  assert.ok(cleanRatio(p) > 0 && cleanRatio(p) < 0.5)
})

test('cap6: apoyar la esponja sin moverla no limpia, y frotar fuera de la pieza tampoco', () => {
  const s = createLavado()
  assert.equal(scrub(s, 0, 0, 0, 0), null)
  assert.equal(scrub(s, 3, 3, 4, 3), null)
  assert.equal(scrub(s, NaN, 0, 1, 0), null)
  assert.equal(cleanRatio(currentPiece(s)), 0)
})

test('cap6: el mismo recorrido limpia lo mismo en un trazo largo o en muchos cortitos', () => {
  const a = createLavado()
  const b = createLavado()
  scrub(a, -0.8, 0, 0.8, 0)
  for (let i = 0; i < 20; i++) scrub(b, -0.8 + i * 0.08, 0, -0.8 + (i + 1) * 0.08, 0)
  assert.ok(Math.abs(cleanRatio(currentPiece(a)) - cleanRatio(currentPiece(b))) < 0.01)
})

test('cap6: al llegar al umbral queda 100 % espumado, avisa una vez y ya no se frota más', () => {
  const s = createLavado()
  drainEvents(s)
  washCurrent(s)
  const p = currentPiece(s)
  assert.equal(p.state, 'espumado')
  assert.equal(cleanRatio(p), 1)
  assert.equal(drainEvents(s).filter((e) => e.type === 'ready' && e.id === 'plato-chimi').length, 1)
  assert.equal(scrub(s, -0.5, 0, 0.5, 0), null)
})

test('cap6: la tabla pide más esponja que un plato', () => {
  const strokes = (idx) => {
    const s = createLavado()
    s.pieces[0].state = 'pila'
    s.idx = idx
    s.pieces[idx].state = 'bacha'
    let n = 0
    while (currentPiece(s).state === 'bacha' && n < 400) {
      const y = -0.9 + (n % 7) * 0.3
      scrub(s, -0.95, y, 0.95, y)
      n++
    }
    return n
  }
  assert.ok(strokes(4) > strokes(0) * 1.3, `${strokes(4)} vs ${strokes(0)}`)
})

test('cap6: enjuagar antes de tiempo no avanza y cuenta como apurado', () => {
  const s = createLavado()
  drainEvents(s)
  assert.equal(rinse(s).type, 'early')
  assert.equal(currentPiece(s).state, 'bacha')
  assert.equal(s.apurados, 1)
})

test('cap6: enjuague → escurridor → entra la siguiente pieza', () => {
  const s = createLavado()
  washCurrent(s)
  drainEvents(s)
  assert.equal(rinse(s).type, 'rinse')
  assert.equal(currentPiece(s).state, 'enjuague')
  assert.equal(rinse(s), null, 'un segundo toque no duplica')
  advance(s, LAVADO.rinseTime + 0.05)
  assert.equal(s.pieces[0].state, 'limpio')
  assert.equal(currentPiece(s).id, 'plato-graso')
  assert.equal(currentPiece(s).state, 'bacha')
  const types = drainEvents(s).map((e) => e.type)
  assert.ok(types.includes('clean'))
  assert.ok(types.includes('piece-in'))
})

test('cap6: el teclado frota en ráfagas, con ritmo propio, y alcanza para lavar una pieza', () => {
  const s = createLavado()
  assert.equal(burstScrub(s).type, 'burst')
  assert.equal(burstScrub(s), null, 'mantener apretado no acelera')
  let n = 1
  while (currentPiece(s).state === 'bacha' && n < 60) {
    advance(s, LAVADO.burstCooldown + DT)
    if (burstScrub(s)) n++
  }
  assert.equal(currentPiece(s).state, 'espumado')
  assert.ok(n >= 6 && n <= 18, `ráfagas=${n}`)
})

test('cap6: jugar solo con teclado llega a lavar las cinco piezas dentro del tiempo', () => {
  const s = createLavado()
  advance(s, 60, (st) => {
    burstScrub(st)
    if (currentPiece(st)?.state === 'espumado') rinse(st)
  })
  assert.equal(s.result.flags.piezasLavadas, 5)
  assert.ok(s.result.elapsed < LAVADO.duration)
})

test('cap6: partida completa rápida da 3 estrellas, cocina impecable y tabla brillante', () => {
  const s = playAll(createLavado())
  const r = s.result
  assert.equal(r.stars, 3)
  assert.equal(r.medal, 'Cocina impecable')
  assert.deepEqual(r.flags, { cocinaImpecable: true, piezasLavadas: 5, tablaBrillante: true })
  const evs = drainEvents(s)
  assert.equal(evs.filter((e) => e.type === 'finish').length, 1)
  assert.equal(evs.filter((e) => e.type === 'clean' && e.boss).length, 1)
  assert.equal(currentPiece(s), null)
})

test('cap6: terminar sobre la hora vale menos que terminar volando', () => {
  const fast = playAll(createLavado(), 0.5).result
  const slow = playAll(createLavado(), 6.5).result
  assert.equal(slow.flags.piezasLavadas, 5)
  assert.ok(slow.score.total < fast.score.total)
  assert.equal(slow.stars, 2)
})

test('cap6: sin tocar nada se acaba el tiempo con 1 estrella y flags en cero', () => {
  const s = createLavado()
  advance(s, 120)
  assert.equal(s.phase, 'fin')
  assert.equal(timeRemaining(s), 0)
  assert.equal(s.result.stars, 1)
  assert.equal(s.result.elapsed, LAVADO.duration)
  assert.equal(s.result.medal, 'Platos en remojo')
  assert.deepEqual(s.result.flags, { cocinaImpecable: false, piezasLavadas: 0, tablaBrillante: false })
})

test('cap6: una pieza que ya está bajo el chorro cuando suena la hora cuenta como lavada', () => {
  const s = createLavado()
  washCurrent(s)
  advance(s, LAVADO.duration - 0.2)
  rinse(s)
  advance(s, 3)
  assert.equal(s.phase, 'fin')
  assert.equal(s.result.flags.piezasLavadas, 1)
})

test('cap6: llegar sin la tabla deja la medalla de la tabla en remojo', () => {
  const s = createLavado()
  for (let i = 0; i < 4; i++) {
    washCurrent(s)
    rinse(s)
    advance(s, LAVADO.rinseTime + 0.05)
  }
  advance(s, 60)
  assert.deepEqual(s.result.flags, { cocinaImpecable: false, piezasLavadas: 4, tablaBrillante: false })
  assert.equal(s.result.medal, 'La tabla quedó en remojo')
  assert.ok(s.result.stars < 3)
})

test('cap6: hablan Cepi, Facu, Lale y Ze Lois durante una partida', () => {
  const s = playAll(createLavado())
  const who = new Set(drainEvents(s).filter((e) => e.type === 'say').map((e) => e.who))
  assert.deepEqual([...who].sort(), ['cepi', 'facu', 'lale', 'zelois'])
  assert.equal(LINES.zeloisComiste, '¿Comiste, Luisa? ¿Comiste, Luisa?')
})

test('cap6: mismas entradas, mismo resultado; y el payload respeta el contrato', () => {
  const a = playAll(createLavado())
  const b = playAll(createLavado())
  assert.deepEqual(a.result, b.result)
  const payload = toFinishPayload(a.result)
  assert.deepEqual(Object.keys(payload).sort(), ['elapsed', 'flags', 'medal', 'stars'])
  assert.deepEqual(Object.keys(payload.flags).sort(), ['cocinaImpecable', 'piezasLavadas', 'tablaBrillante'])
  assert.deepEqual(normalizeResult(payload), payload)
})

// ---------------------------------------------------------------------------
// DOM falso mínimo para montar las vistas en Node (sin dependencias).
// ---------------------------------------------------------------------------
function makeFakeDom({ width = 1280, height = 720, reduceMotion = false } = {}) {
  const listeners = new Set()
  const rafs = new Map()
  const timers = new Map()
  const created = []
  const draws = []
  let seq = 0
  function addL(node, type, fn, opts = {}) {
    const rec = { node, type, fn, capture: Boolean(opts?.capture) }
    listeners.add(rec)
    opts?.signal?.addEventListener('abort', () => listeners.delete(rec))
  }
  function fire(node, type, ev = {}) {
    const event = { preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {}, button: 0, detail: 1, pointerId: 1, target: node, ...ev }
    for (const r of [...listeners]) if (r.node === node && r.type === type) r.fn(event)
  }
  function makeCtx() {
    return new Proxy({}, {
      get(t, k) {
        if (k in t) return t[k]
        if (k === 'createImageData') return (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) })
        if (String(k).startsWith('create')) return () => ({ addColorStop() {} })
        if (k === 'measureText') return (txt) => ({ width: String(txt).length * 10 })
        return (...args) => { draws.push([k, ...args]) }
      },
      set(t, k, v) { t[k] = v; return true },
    })
  }
  const win = {
    devicePixelRatio: 1,
    innerWidth: width,
    innerHeight: height,
    matchMedia: (q) => ({ matches: reduceMotion && /prefers-reduced-motion:\s*reduce/.test(q) }),
    getComputedStyle: () => ({ position: 'relative' }),
    requestAnimationFrame(cb) { seq++; rafs.set(seq, cb); return seq },
    cancelAnimationFrame(id) { rafs.delete(id) },
    setTimeout(cb) { seq++; timers.set(seq, cb); return seq },
    clearTimeout(id) { timers.delete(id) },
    addEventListener(type, fn, opts) { addL(win, type, fn, opts) },
  }
  class FakeNode {
    constructor(tag) {
      Object.assign(this, { tagName: String(tag).toUpperCase(), children: [], parent: null, attrs: {}, style: {}, hidden: false, disabled: false, _text: '', _cls: new Set(), ownerDocument: doc })
      created.push(this)
    }
    get className() { return [...this._cls].join(' ') }
    set className(v) { this._cls = new Set(String(v).split(/\s+/).filter(Boolean)) }
    get classList() {
      const s = this._cls
      return {
        add: (...c) => c.forEach((x) => s.add(x)),
        remove: (...c) => c.forEach((x) => s.delete(x)),
        contains: (c) => s.has(c),
        toggle: (c, f) => { const on = f === undefined ? !s.has(c) : Boolean(f); if (on) s.add(c); else s.delete(c); return on },
      }
    }
    get textContent() { return this._text + this.children.map((c) => c.textContent).join('') }
    set textContent(v) { this.children = []; this._text = String(v) }
    get innerHTML() { return this._text }
    set innerHTML(v) { this.children = []; this._text = String(v) }
    get src() { return this.attrs.src }
    set src(v) { this.attrs.src = String(v) }
    setAttribute(k, v) { this.attrs[k] = String(v) }
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null }
    append(...nodes) { for (const n of nodes) { n.parent?.removeChild(n); n.parent = this; this.children.push(n) } }
    removeChild(n) { this.children = this.children.filter((c) => c !== n); n.parent = null }
    remove() { this.parent?.removeChild(this) }
    replaceChildren(...nodes) { for (const c of this.children) c.parent = null; this.children = []; this.append(...nodes) }
    addEventListener(type, fn, opts) { addL(this, type, fn, opts) }
    getBoundingClientRect() { return { left: 0, top: 0, width, height } }
    focus() {}
    click() { created.clicks = [...(created.clicks || []), this]; fire(this, 'click') }
    getContext() { return (this._ctx ||= makeCtx()) }
    toBlob(cb, type) { cb({ size: 1234, type }) }
  }
  const doc = {
    hidden: false,
    defaultView: win,
    createElement: (t) => new FakeNode(t),
    addEventListener(type, fn, opts) { addL(doc, type, fn, opts) },
  }
  const container = new FakeNode('div')
  let time = 0
  function frames(seconds, stepMs = 16) {
    for (let i = 0; i < Math.ceil((seconds * 1000) / stepMs); i++) {
      time += stepMs
      const cbs = [...rafs.values()]
      rafs.clear()
      for (const cb of cbs) cb(time)
    }
  }
  function find(pred, node = container) {
    if (pred(node)) return node
    for (const c of node.children) {
      const f = find(pred, c)
      if (f) return f
    }
    return null
  }
  const byAct = (act) => find((n) => n.attrs['data-act'] === act)
  const byCls = (cls) => find((n) => n._cls.has(cls))
  return { doc, win, container, listeners, rafs, timers, created, draws, fire, frames, find, byAct, byCls, width, height }
}

function makeAudioSpy() {
  const calls = []
  let muted = false
  const spy = { calls, count: (name) => calls.filter((c) => c[0] === name).length, isMuted: () => muted }
  for (const name of ['unlock', 'ui', 'pick', 'kick', 'splash', 'kiss', 'fanfare', 'lose', 'serveImpact', 'camera', 'shine', 'scrub', 'rinse']) spy[name] = (...args) => calls.push([name, ...args])
  spy.toggleMute = () => { muted = !muted; calls.push(['toggleMute']); return muted }
  return spy
}

/** prefersReducedMotion() del contrato mira el window global: se lo prestamos mientras dura la prueba. */
function useWindow(t, win) {
  const prev = globalThis.window
  globalThis.window = win
  t.after(() => { if (prev === undefined) delete globalThis.window; else globalThis.window = prev })
}

const px = (v) => parseFloat(String(v || '0'))
const PRIVADO = { width: 165, height: 56 }

// ---------------------------------------------------------------------------
// Vista de Cap. 6 (cap6-platos.mjs)
// ---------------------------------------------------------------------------
const CAP6_PROPS = ['plato_sucio', 'plato_limpio', 'fuente_sucia', 'fuente_limpia', 'tabla_sucia', 'tabla_limpia', 'vaso_sucio', 'vaso_limpio', 'esponja_espuma']

async function mountCap6(t, domOpts) {
  const { mountChapter } = await import('../dist/saga/cap6-platos.mjs')
  const dom = makeFakeDom(domOpts)
  useWindow(t, dom.win)
  const audio = makeAudioSpy()
  const finished = []
  const saved = []
  const exits = []
  const handle = mountChapter({
    container: dom.container,
    audio,
    cast: createCastHelper(),
    context: {},
    onResult: (r) => saved.push(r),
    onFinish: (r) => finished.push(r),
    onExit: () => exits.push(1),
  })
  const props = () => dom.created.filter((n) => n.tagName === 'IMG' && /props\/cap6\//.test(n.attrs.src || ''))
  const key = (code, ev = {}) => dom.fire(dom.win, 'keydown', { code, ...ev })
  const at = (nx, ny) => ({ clientX: nx * dom.width, clientY: ny * dom.height })
  const clean = () => Number(dom.byAct('meter').attrs['aria-valuenow'])
  /** Arrastra la esponja en zigzag sobre la bacha izquierda. */
  function drag(passes = 1) {
    const zone = dom.byAct('scrub')
    dom.fire(zone, 'pointerdown', at(0.3, 0.6))
    for (let p = 0; p < passes; p++) {
      for (let i = 0; i <= 7; i++) dom.fire(zone, 'pointermove', at(i % 2 ? 0.47 : 0.29, 0.6 + i * 0.04))
      for (let i = 7; i >= 0; i--) dom.fire(zone, 'pointermove', at(i % 2 ? 0.29 : 0.47, 0.6 + i * 0.04))
    }
    dom.fire(zone, 'pointerup', at(0.3, 0.6))
  }
  return { dom, audio, finished, saved, exits, handle, props, key, at, clean, drag }
}

function assertClean({ dom, handle }) {
  handle.destroy()
  assert.equal(dom.listeners.size, 0, 'quedaron listeners colgados')
  assert.equal(dom.rafs.size, 0, 'quedó un requestAnimationFrame pendiente')
  assert.equal(dom.timers.size, 0, 'quedó un timer pendiente')
  assert.equal(dom.container.children.length, 0, 'quedó DOM en el container')
  assert.doesNotThrow(() => handle.destroy())
}

test('cap6 vista: usa el fondo AAA, presenta a Cepi, Facu, Lale y Ze Lois y destroy() no deja nada', async (t) => {
  const g = await mountCap6(t)
  assert.ok(g.dom.find((n) => /fondos\/cap6-bacha\.webp$/.test(n.attrs.src || '')), 'falta el fondo')
  for (const id of ['cepi', 'facu', 'lale', 'zelois']) {
    assert.ok(g.dom.find((n) => n.tagName === 'IMG' && n.attrs.src?.includes(`personajes/${id}/`)), `falta ${id}`)
  }
  assert.ok(g.dom.find((n) => n.attrs['data-anima'] === 'cepi-lava'), 'Cepi lava en la tarjeta de inicio')
  g.dom.fire(g.dom.byAct('start'), 'click')
  g.drag()
  g.dom.frames(1)
  assertClean(g)
})

test('cap6 vista: pide exactamente las nueve rutas pactadas con Dirección de Arte', async (t) => {
  const g = await mountCap6(t)
  const names = g.props().map((n) => n.attrs.src.match(/props\/cap6\/(\w+)\.webp$/)[1])
  assert.deepEqual(names.sort(), [...CAP6_PROPS].sort())
  g.handle.destroy()
})

test('cap6 vista: si falta el .webp muestra la ficha con etiqueta; si está, dibuja el sprite sin ficha', async (t) => {
  const texts = (dom) => dom.draws.filter((d) => d[0] === 'fillText').map((d) => d[1])
  const missing = await mountCap6(t)
  for (const im of missing.props()) missing.dom.fire(im, 'error')
  missing.dom.fire(missing.dom.byAct('start'), 'click')
  missing.dom.frames(0.2)
  for (const label of ['Plato', 'Fuente', 'Vaso', 'Tabla']) assert.ok(texts(missing.dom).includes(label), `falta ficha ${label}`)
  missing.handle.destroy()

  const ready = await mountCap6(t)
  for (const im of ready.props()) {
    Object.assign(im, { complete: true, naturalWidth: 300, naturalHeight: 240 })
    ready.dom.fire(im, 'load')
  }
  ready.dom.draws.length = 0
  ready.dom.fire(ready.dom.byAct('start'), 'click')
  ready.dom.frames(0.6) // la esponja aparece cuando la pieza ya cayó en la bacha
  const drawn = new Set(ready.dom.draws.filter((d) => d[0] === 'drawImage').map((d) => d[1]?.attrs?.src?.match(/cap6\/(\w+)/)?.[1]).filter(Boolean))
  for (const name of ['plato_sucio', 'plato_limpio', 'esponja_espuma']) assert.ok(drawn.has(name), `no se dibujó ${name}`)
  for (const label of ['Plato', 'Fuente', 'Vaso', 'Tabla']) assert.ok(!texts(ready.dom).includes(label), `sobra ficha ${label}`)
  ready.handle.destroy()
})

test('cap6 vista: solo limpia arrastrando con el dedo apoyado, y suena el agua', async (t) => {
  const g = await mountCap6(t)
  g.dom.fire(g.dom.byAct('start'), 'click')
  g.dom.frames(0.6)
  const zone = g.dom.byAct('scrub')
  g.dom.fire(zone, 'pointermove', g.at(0.3, 0.7))
  g.dom.fire(zone, 'pointermove', g.at(0.45, 0.7))
  g.dom.frames(0.1)
  assert.equal(g.clean(), 0, 'pasar el mouse sin apretar no limpia')
  g.drag()
  g.dom.frames(0.1)
  assert.ok(g.clean() > 20, `limpio=${g.clean()}`)
  assert.ok(g.audio.count('scrub') >= 1)
  g.handle.destroy()
})

test('cap6 vista: al quedar espumado, tocar la bacha derecha o arrastrar hasta ahí enjuaga', async (t) => {
  for (const how of ['tocar', 'arrastrar']) {
    const g = await mountCap6(t)
    g.dom.fire(g.dom.byAct('start'), 'click')
    g.dom.frames(0.6)
    g.drag(5)
    g.dom.frames(0.1)
    assert.equal(g.clean(), 100)
    if (how === 'tocar') g.dom.fire(g.dom.byAct('rinse'), 'pointerdown')
    else {
      g.dom.fire(g.dom.byAct('scrub'), 'pointerdown', g.at(0.38, 0.74))
      g.dom.fire(g.dom.byAct('scrub'), 'pointermove', g.at(0.62, 0.74))
    }
    g.dom.frames(LAVADO.rinseTime + 0.3)
    assert.match(g.dom.byCls('c6-rack').textContent, /1\/5/, how)
    assert.equal(g.audio.count('rinse'), 1)
    g.dom.frames(.65)
    assert.equal(g.audio.count('shine'), 1)
    g.handle.destroy()
  }
})

test('cap6 vista: partida entera con teclado; onFinish espera a «¡Seguir!» y se llama una sola vez', async (t) => {
  const g = await mountCap6(t)
  g.dom.fire(g.dom.byAct('start'), 'click')
  for (let i = 0; i < 400 && !g.dom.byAct('seguir'); i++) {
    g.key('Space')
    g.key(g.clean() === 100 ? 'Enter' : 'F13')
    g.dom.frames(0.1)
  }
  const seguir = g.dom.byAct('seguir')
  assert.ok(seguir, 'falta el botón ¡Seguir!')
  assert.equal(g.dom.byAct('again').textContent, 'Otra vuelta', 'mismo nombre que en los demás capítulos')
  assert.equal(g.audio.count('fanfare'), 1)
  g.dom.frames(3)
  assert.equal(g.finished.length, 0, 'no debe terminar solo')
  g.dom.fire(seguir, 'click')
  g.dom.fire(seguir, 'click')
  assert.equal(g.finished.length, 1)
  assert.deepEqual(g.finished[0].flags, { cocinaImpecable: true, piezasLavadas: 5, tablaBrillante: true })
  assert.deepEqual(normalizeResult(g.finished[0]), g.finished[0])
  assertClean(g)
})

test('cap6 vista: el resultado se guarda al terminar cada tanda, aunque se salga sin «¡Seguir!»', async (t) => {
  const g = await mountCap6(t)
  const tanda = () => { for (let i = 0; i < 60 && !g.dom.byAct('seguir'); i++) g.dom.frames(1) }
  g.dom.fire(g.dom.byAct('start'), 'click')
  tanda()
  assert.equal(g.saved.length, 1, 'la primera tanda ya quedó guardada')
  assert.deepEqual(normalizeResult(g.saved[0]), g.saved[0])
  g.dom.fire(g.dom.byAct('again'), 'click')
  g.dom.frames(50)
  assert.equal(g.saved.length, 2)
  g.key('Escape')
  assert.equal(g.exits.length, 1)
  assert.equal(g.saved.length, 2)
  assert.equal(g.finished.length, 0)
  assertClean(g)
})

test('cap6 vista: a Facu se lo llama tocándolo o con la F, y el cartel aparece solo si se escapa', async (t) => {
  for (const como of ['toque', 'tecla']) {
    const g = await mountCap6(t)
    g.dom.fire(g.dom.byAct('start'), 'click')
    g.dom.frames(0.2)
    const cartel = g.dom.byCls('c6-facu-tag')
    const gesto = () => g.dom.find((n) => /^facu-/.test(n.attrs['data-anima'] || '')).attrs['data-anima']
    assert.equal(cartel.hidden, true)
    assert.equal(gesto(), 'facu-seca')
    for (let i = 0; i < 300 && cartel.hidden; i++) g.dom.frames(0.1)
    assert.equal(cartel.hidden, false, 'en algún momento se raja')
    assert.equal(gesto(), 'facu-escapa')
    if (como === 'toque') g.dom.fire(g.dom.byAct('facu'), 'pointerdown')
    else g.key('KeyF')
    g.dom.frames(0.1)
    assert.equal(cartel.hidden, true, como)
    assert.equal(gesto(), 'facu-pillado')
    g.dom.frames(1.2)
    assert.equal(gesto(), 'facu-seca')
    assertClean(g)
  }
})

test('cap6 vista: Esc vuelve al mapa y M silencia', async (t) => {
  const g = await mountCap6(t)
  g.key('KeyM')
  assert.equal(g.audio.count('toggleMute'), 1)
  assert.equal(g.dom.byAct('mute').attrs['aria-pressed'], 'true')
  g.key('Escape')
  g.dom.fire(g.dom.byAct('back'), 'click')
  assert.equal(g.exits.length, 2)
  g.handle.destroy()
})

for (const [width, height] of [[1280, 720], [844, 390]]) {
  test(`cap6 vista: en ${width}×${height} las zonas son táctiles y nadie pisa la esquina Privado`, async (t) => {
    const g = await mountCap6(t, { width, height })
    g.dom.fire(g.dom.byAct('start'), 'click')
    g.dom.frames(0.1)
    const board = g.dom.byCls('c6-board').style
    for (const act of ['scrub', 'rinse', 'meter', 'facu']) {
      const s = g.dom.byAct(act).style
      const right = px(board.left) + px(s.left) + px(s.width)
      const bottom = px(board.top) + px(s.top) + px(s.height)
      if (act !== 'meter') assert.ok(px(s.width) >= 44 && px(s.height) >= 44, `${act} chico`)
      assert.ok(right <= width - PRIVADO.width || bottom <= height - PRIVADO.height, `${act} pisa Privado`)
      assert.ok(bottom <= height, `${act} se sale por abajo`)
    }
    g.handle.destroy()
  })
}

test('cap6 vista: con movimiento reducido no sacude la cámara', async (t) => {
  const g = await mountCap6(t, { reduceMotion: true })
  assert.ok(g.dom.container.children[0].classList.contains('c6--rm'))
  g.dom.fire(g.dom.byAct('start'), 'click')
  for (let i = 0; i < 60; i++) {
    g.key('Space')
    g.key('Enter')
    g.dom.frames(0.1)
    assert.ok(!g.dom.byCls('c6-stage').style.transform)
  }
  g.handle.destroy()
})

// ---------------------------------------------------------------------------
// Postal Final (postal.mjs)
// ---------------------------------------------------------------------------
const loadPostal = () => import('../dist/saga/postal.mjs')

function fullSession() {
  const session = createSession()
  const medals = ['Compras impecables', 'Aplauso para el asador', 'Mesa de domingo', 'Beso al techo', 'Tabla intacta', 'Cocina impecable', '¡Martu, una artista!']
  CHAPTERS.forEach((ch, i) => session.recordFinish(ch.id, { stars: (i % 3) + 1, medal: medals[i], elapsed: 30, flags: {} }))
  return session
}

test('postal: el modelo de un sábado completo trae estrellas, siete medallas y las citas canónicas', async () => {
  const { buildPostalModel } = await loadPostal()
  const m = buildPostalModel(fullSession().summary(), createCastHelper().listReady())
  assert.equal(m.starsText, '13/21')
  assert.equal(m.medals.length, 7)
  assert.deepEqual(m.medals.map((x) => x.number), [1, 2, 3, 4, 5, 6, 7])
  assert.deepEqual(m.medals[1], { id: 'cap2', number: 2, time: '11:45', title: 'Aplauso para el asador', completed: true, stars: 2, medal: 'Aplauso para el asador' })
  assert.deepEqual(m.quotes.map((q) => q.text), ['«¿Comiste, Luisa?»', '«¡Hay que compartir!»'])
  assert.equal(m.quotes[0].who, 'Ze Lois')
  assert.equal(m.fileName, 'sabado-en-el-quincho-postal.png')
  assert.equal(m.headline, '¡Qué sábado, familia!')
})

test('postal: sacada antes de tiempo muestra los capítulos que faltan sin inventar medallas', async () => {
  const { buildPostalModel } = await loadPostal()
  const session = createSession()
  session.recordFinish('cap6', { stars: 3, medal: 'Cocina impecable' })
  const m = buildPostalModel(session.summary(), ['cepi'])
  assert.equal(m.starsText, '3/21')
  assert.equal(m.headline, 'Vamos 1 de 7')
  assert.deepEqual(m.medals.filter((x) => x.completed).map((x) => x.id), ['cap6'])
  assert.deepEqual(m.medals[0], { id: 'cap1', number: 1, time: '10:30', title: '¡Falta el carbón!', completed: false, stars: 0, medal: 'Falta jugar' })
})

test('postal: las 21 estrellas tienen su propio titular y una sesión vacía no rompe', async () => {
  const { buildPostalModel } = await loadPostal()
  const s = createSession()
  for (const ch of CHAPTERS) s.recordFinish(ch.id, { stars: 3, medal: 'x' })
  assert.equal(buildPostalModel(s.summary(), []).headline, '¡Sábado perfecto!')
  for (const empty of [undefined, null, {}, createSession().summary()]) {
    const m = buildPostalModel(empty)
    assert.equal(m.starsText, '0/21')
    assert.equal(m.medals.length, 7)
    assert.equal(m.headline, 'El sábado recién arranca')
    assert.deepEqual(m.cast, [])
  }
})

test('postal: la familia sale en orden de foto, sin repetidos ni desconocidos, y no modifica la sesión', async () => {
  const { buildPostalModel } = await loadPostal()
  const summary = fullSession().summary()
  const before = JSON.stringify(summary)
  const m = buildPostalModel(summary, ['valen', 'zelois', 'nadie', 'facu', 'zelois', 'mami'])
  assert.deepEqual(m.cast.map((c) => [c.id, c.name, c.row]), [
    ['zelois', 'Ze Lois', 'atras'],
    ['mami', 'Luisa', 'atras'],
    ['facu', 'Facu', 'adelante'],
    ['valen', 'Valen', 'adelante'],
  ])
  const all = buildPostalModel(summary, Object.keys(ELENCO)).cast
  assert.equal(all.length, 11, 'todo el elenco tiene lugar en la foto')
  assert.equal(JSON.stringify(summary), before)
})

async function mountPostalFake(t, { summary = fullSession().summary(), ...domOpts } = {}) {
  const { mountPostal } = await loadPostal()
  const dom = makeFakeDom(domOpts)
  useWindow(t, dom.win)
  const prev = { create: URL.createObjectURL, revoke: URL.revokeObjectURL }
  const urls = { open: new Set() }
  URL.createObjectURL = (blob) => { const u = `blob:test/${urls.open.size}`; urls.open.add(u); urls.blob = blob; return u }
  URL.revokeObjectURL = (u) => urls.open.delete(u)
  t.after(() => { URL.createObjectURL = prev.create; URL.revokeObjectURL = prev.revoke })
  const audio = makeAudioSpy()
  const calls = []
  const handle = mountPostal({
    container: dom.container,
    audio,
    cast: createCastHelper(),
    summary,
    onReplay: () => calls.push('replay'),
    onBack: () => calls.push('back'),
  })
  const images = () => dom.created.filter((n) => n.tagName === 'IMG')
  const settleImages = (type = 'load') => {
    for (const im of images()) {
      if (type === 'load') Object.assign(im, { naturalWidth: 256, naturalHeight: 256 })
      dom.fire(im, type)
    }
  }
  const flushAsync = () => new Promise((r) => setImmediate(r))
  const texts = () => dom.draws.filter((d) => d[0] === 'fillText').map((d) => d[1])
  return { dom, audio, calls, handle, urls, images, settleImages, flushAsync, texts }
}

test('postal vista: compone en un canvas real de 1280×720 con fondo, retratos, medallas y citas', async (t) => {
  const g = await mountPostalFake(t)
  const photo = g.dom.byCls('pf-photo')
  assert.equal(photo.tagName, 'CANVAS')
  assert.deepEqual([photo.width, photo.height], [1280, 720])
  const srcs = g.images().map((n) => n.attrs.src)
  assert.ok(srcs.some((s) => /postal-atardecer\.webp/.test(s)))
  for (const id of createCastHelper().listReady()) assert.ok(srcs.some((s) => s.includes(`personajes/${id}/retrato`)), `falta ${id}`)
  g.settleImages()
  await g.flushAsync()
  assert.equal(g.audio.count('camera'), 1)
  assert.ok(g.dom.byCls('pf-card').classList.contains('is-developed'))
  const all = g.texts().join(' ') // las citas van en dos renglones
  for (const txt of ['13/21', '¿Comiste, Luisa?', '¡Hay que compartir!', 'Compras impecables', 'Cocina impecable', 'Ze Lois']) assert.ok(all.includes(txt), `la postal no dice ${txt}`)
  assert.match(photo.attrs['aria-label'], /13 de 21 estrellas/)
  assertClean(g)
})

test('postal vista: descarga el PNG con el nombre pactado y libera la URL', async (t) => {
  const g = await mountPostalFake(t)
  g.dom.fire(g.dom.byAct('download'), 'click')
  await g.flushAsync()
  assert.equal(g.dom.created.clicks, undefined, 'espera a tener todos los retratos')
  g.settleImages()
  await g.flushAsync()
  const link = g.dom.created.clicks[0]
  assert.equal(link.download, 'sabado-en-el-quincho-postal.png')
  assert.match(link.href, /^blob:/)
  assert.equal(g.urls.blob.type, 'image/png')
  assert.equal(g.dom.byCls('pf-status').textContent, 'Postal guardada en tus descargas')
  assertClean(g)
  assert.equal(g.urls.open.size, 0, 'quedó una URL de blob sin liberar')
})

test('postal vista: si un retrato no carga, la postal sale igual con su inicial', async (t) => {
  const g = await mountPostalFake(t)
  g.settleImages('error')
  await g.flushAsync()
  assert.ok(g.texts().includes('ZE'))
  g.dom.fire(g.dom.byAct('download'), 'click')
  await g.flushAsync()
  assert.equal(g.dom.created.clicks.length, 1)
  g.handle.destroy()
})

test('postal vista: si el navegador no puede exportar, avisa y deja reintentar', async (t) => {
  const g = await mountPostalFake(t)
  g.settleImages()
  g.dom.byCls('pf-photo').toBlob = (cb) => cb(null)
  g.dom.fire(g.dom.byAct('download'), 'click')
  await g.flushAsync()
  assert.equal(g.dom.created.clicks, undefined)
  assert.match(g.dom.byCls('pf-status').textContent, /Probá de nuevo/)
  assert.equal(g.dom.byAct('download').disabled, false)
  g.handle.destroy()
})

test('postal vista: volver, jugar otro sábado y Esc llaman al mapa', async (t) => {
  const g = await mountPostalFake(t)
  g.dom.fire(g.dom.byAct('back'), 'click')
  g.dom.fire(g.dom.byAct('replay'), 'click')
  g.dom.fire(g.dom.win, 'keydown', { code: 'Escape' })
  assert.deepEqual(g.calls, ['back', 'replay', 'back'])
  g.handle.destroy()
})

test('postal vista: M silencia una sola vez aunque el mapa también escuche esa tecla', async (t) => {
  // mapa.mjs no marca capítulo activo en la Postal, así que su propio atajo de M sigue vivo.
  const g = await mountPostalFake(t)
  let stopped = 0
  const own = [...g.dom.listeners].filter((l) => l.node === g.dom.win && l.type === 'keydown')
  assert.ok(own.every((l) => l.capture), 'tiene que llegar antes que el atajo del mapa')
  g.dom.fire(g.dom.win, 'keydown', { code: 'KeyM', stopImmediatePropagation: () => { stopped++ } })
  assert.equal(g.audio.count('toggleMute'), 1)
  assert.equal(stopped, 1)
  g.handle.destroy()
})

for (const [width, height] of [[1280, 720], [844, 390]]) {
  test(`postal vista: en ${width}×${height} la foto mantiene 16:9 y los botones esquivan Privado`, async (t) => {
    const g = await mountPostalFake(t, { width, height })
    const card = g.dom.byCls('pf-card').style
    const side = g.dom.byCls('pf-side').style
    assert.ok(Math.abs(px(card.width) / px(card.height) - 16 / 9) < 0.02)
    assert.ok(px(card.left) >= 0 && px(card.top) >= 0 && px(card.top) + px(card.height) <= height)
    assert.ok(px(side.left) >= px(card.left) + px(card.width), 'los botones pisan la foto')
    assert.ok(px(side.left) + px(side.width) <= width)
    assert.ok(px(side.top) + px(side.height) <= height - PRIVADO.height, 'los botones pisan Privado')
    g.handle.destroy()
  })
}

test('postal: los once retratos con rótulos quedan fuera de las frases, las puntas y las siete medallas', async () => {
  const { buildPostalModel, postalLayout } = await loadPostal()
  const model = buildPostalModel(fullSession().summary(), Object.keys(ELENCO))
  const { faces, quotes, medals, dibujos } = postalLayout(model)
  const rects = [
    ...faces.map(({ x, y, r }) => [x - r - 3, y - r - 3, x + r + 3, y + r + 21]),
    ...quotes.map(({ x, y, w, right }) => [x - (right ? 0 : 24), y, x + w + (right ? 24 : 0), y + 110]),
    ...medals.map(({ x, y, w, h }) => [x - 2, y - 2, x + w + 2, y + h + 2]),
    [dibujos.x - 2, dibujos.y - 2, dibujos.x + dibujos.w + 2, dibujos.y + dibujos.h + 2],
    [40, 40, 662, 170], [980, 32, 1236, 211],
  ]
  assert.equal(rects.length, 11 + 2 + 7 + 1 + 2)
  rects.forEach(([l, t, r, b], i) => {
    assert.ok(l > 20 && r < 1260 && t > 20 && b < 700, 'fuera de marco: ' + i)
    rects.slice(0, i).forEach(([x0, y0, x1, y1], j) => {
      assert.ok(l > x1 || r < x0 || t > y1 || b < y0, 'cruce: ' + i + ' con ' + j)
    })
  })
})

test('cap6: un dedo capturado no frota desde fuera ni recorre la pantalla infinita', async () => {
  const { createLavado, scrub, cleanRatio, currentPiece } = await import('../dist/saga/cap6-reglas.mjs')
  const state = createLavado()
  assert.equal(scrub(state, NaN, 0, 0, 0), null)
  assert.equal(scrub(state, -1e6, 1.7, 1e6, 1.7), null)
  assert.equal(cleanRatio(currentPiece(state)), 0)
  assert.ok(scrub(state, -1e6, 0, 1e6, 0))
  const ratio = cleanRatio(currentPiece(state))
  assert.ok(ratio > .1 && ratio < .6)
})

test('cap6: al perder la captura, cancelar o sacar el foco no queda frotando ni enjuaga en el aire', async (t) => {
  for (const how of ['pointercancel', 'lostpointercapture', 'blur']) {
    const g = await mountCap6(t)
    g.dom.fire(g.dom.byAct('start'), 'click')
    g.dom.frames(.6)
    const zone = g.dom.byAct('scrub')
    g.dom.fire(zone, 'pointerdown', g.at(.3, .7))
    g.dom.fire(how === 'blur' ? g.dom.win : zone, how)
    if (how === 'blur') g.key('Escape') // perder el foco pausa; Escape sigue
    g.dom.fire(zone, 'pointermove', g.at(.46, .7))
    g.dom.frames(.1)
    assert.equal(g.clean(), 0, how)
    g.drag(5)
    g.dom.fire(zone, 'pointerdown', g.at(.38, .74))
    g.dom.fire(zone, 'pointermove', g.at(.62, .14))
    g.dom.frames(.1)
    assert.equal(g.audio.count('rinse'), 0, how)
    g.dom.fire(zone, 'pointerup')
    g.dom.fire(g.dom.byAct('rinse'), 'pointerdown')
    g.dom.frames(1.5)
    assert.equal(g.audio.count('rinse'), 1, how)
    assert.equal(g.audio.count('shine'), 1, how)
    g.handle.destroy()
  }
})
