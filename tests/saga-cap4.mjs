import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {
  TWINS,
  RULES,
  HUMOR,
  CALMA,
  LINES,
  VASO_FLOOR_NY,
  createMellis,
  step,
  tapTwin,
  tapShare,
  tapCarne,
  tapContext,
  drainEvents,
  remaining,
  urgency,
  humorZone,
  vasoArc,
  carnePath,
  toFinishPayload,
} from '../dist/saga/cap4-reglas.mjs'
import { mountChapter } from '../dist/saga/cap4-mellis.mjs'
import { createCastHelper } from '../dist/saga/elenco.mjs'
import { CHAPTERS, SAFE_HUD_MARGINS, normalizeResult, loadChapterModule, runChapterMount } from '../dist/saga/contrato.mjs'

const DT = 1 / 60

function advance(s, seconds, onTick) {
  const n = Math.round(seconds / DT)
  for (let i = 0; i < n && s.phase !== 'fin'; i++) {
    step(s, DT)
    onTick?.(s)
  }
  return s
}

function until(s, cond, onTick, max = 45) {
  for (let i = 0; i < max / DT && s.phase !== 'fin' && !cond(s); i++) {
    step(s, DT)
    if (!cond(s)) onTick?.(s)
  }
  assert.ok(cond(s), 'la situación esperada nunca ocurrió')
  return s
}

/** Resuelve todo apenas aparece (el vaso, a mitad de vuelo). */
function solve(s) {
  for (const id of TWINS) {
    const st = s.twins[id].state
    if (st === 'hambre' || (st === 'vuela' && urgency(s, id) > 0.3)) tapTwin(s, id)
  }
  if (s.pelea.active) tapShare(s)
  if (s.carne.active && s.carne.progress > 0.1) tapCarne(s)
}

const has = (evs, type) => evs.some((e) => e.type === type)

// ---------------------------------------------------------------------------
// Reglas puras
// ---------------------------------------------------------------------------
test('cap4 está en el contrato con Kichi al frente y dura 40 s', () => {
  const meta = CHAPTERS.find((c) => c.id === 'cap4')
  assert.equal(meta.modulePath, './cap4-mellis.mjs')
  assert.equal(meta.leadId, 'kichi')
  assert.equal(meta.targetSeconds, RULES.duration)
  assert.deepEqual([...TWINS], ['ema', 'valen'])
})

test('las reglas no tocan DOM, reloj ni azar del sistema', () => {
  const src = fs.readFileSync(new URL('../dist/saga/cap4-reglas.mjs', import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')
  assert.doesNotMatch(src, /\b(window|document|performance|setTimeout|setInterval)\b|Math\.random|Date\./)
})

test('jugar perfecto da 3 estrellas, mellis felices y Kichi calmo con cualquier semilla', () => {
  for (let seed = 1; seed <= 25; seed++) {
    const s = advance(createMellis({ seed }), 41, solve)
    assert.equal(s.phase, 'fin')
    assert.equal(s.result.stars, 3, `seed ${seed}`)
    assert.equal(s.result.medal, 'Beso al techo')
    assert.equal(s.result.flags.mellisFelices, true)
    assert.equal(s.result.flags.besosAlTecho, 3)
    assert.equal(s.result.flags.carneInterceptada, s.result.stats.carneTotal)
    assert.ok(s.result.stats.carneTotal >= 3)
    assert.equal(humorZone(s.result.flags.humorKichi), 'calmo')
    assert.equal(s.result.elapsed, 40)
  }
})

test('no hacer nada da 1 estrella, mellis tristes y Kichi en modo ¡CABRÓN!', () => {
  const s = advance(createMellis(), 41)
  assert.equal(s.result.stars, 1)
  assert.equal(s.result.flags.mellisFelices, false)
  assert.equal(s.result.flags.besosAlTecho, 0)
  assert.equal(s.result.flags.carneInterceptada, 0)
  assert.ok(s.result.flags.humorKichi >= HUMOR.cabron)
  assert.equal(s.result.medal, 'Kichi, el más cabrón')
})

test('mesaLista arranca con más calma, menos enojo y ventanas más largas; solo vale true', () => {
  const normal = createMellis({ seed: 3 })
  const lista = createMellis({ seed: 3, mesaLista: true })
  for (const id of TWINS) assert.ok(lista.twins[id].calma > normal.twins[id].calma)
  assert.ok(lista.humor < normal.humor)
  const hungry = (s) => TWINS.find((id) => s.twins[id].state === 'hambre')
  until(normal, hungry)
  until(lista, hungry)
  assert.ok(lista.twins[hungry(lista)].dur > normal.twins[hungry(normal)].dur)
  assert.equal(createMellis({ mesaLista: 'si' }).mesaLista, false)
})

test('hambre: la cucharada a tiempo es perfecta, tarde es buena y sin ella llora', () => {
  const hungry = (s) => TWINS.find((id) => s.twins[id].state === 'hambre')
  const a = until(createMellis(), hungry)
  const id = hungry(a)
  const before = a.twins[id].calma
  assert.equal(tapTwin(a, id).grade, 'perfecto')
  assert.equal(a.twins[id].state, 'comiendo')
  assert.ok(a.twins[id].calma > before)
  assert.equal(tapTwin(a, id), null, 'mientras come no se puede repetir')

  const b = until(createMellis(), hungry)
  advance(b, RULES.hambreWindow * 0.7)
  assert.equal(tapTwin(b, id).grade, 'bien')

  const c = until(createMellis(), hungry)
  drainEvents(c)
  const humor = c.humor
  advance(c, RULES.hambreWindow + 0.05)
  assert.equal(c.twins[id].state, 'lloriquea')
  assert.ok(has(drainEvents(c), 'hambre-miss'))
  assert.ok(c.humor > humor)
})

test('vaso: tambalea, vuela en arco, se ataja en el aire o cae al piso', () => {
  const flying = (s) => TWINS.find((id) => s.twins[id].state === 'vuela')
  const wobble = (s) => TWINS.find((id) => s.twins[id].state === 'tambalea')
  const s = until(createMellis(), wobble, solve)
  const id = wobble(s)
  until(s, flying)
  advance(s, RULES.vasoFlight * 0.5)
  assert.equal(tapTwin(s, id).grade, 'perfecto')
  assert.equal(s.twins[id].state, 'atajado')

  const early = until(createMellis(), wobble, solve)
  assert.equal(tapTwin(early, wobble(early)).grade, 'bien', 'agarrarlo antes de que salga vale, pero no es perfecto')

  const miss = until(createMellis(), flying, (st) => st.t < 3 && solve(st))
  const humor = miss.humor
  drainEvents(miss)
  advance(miss, RULES.vasoFlight + 0.05)
  assert.ok(has(drainEvents(miss), 'vaso-miss'))
  assert.ok(miss.humor > humor)
  assert.deepEqual(miss.grades.vaso, ['perdido'])
})

test('el arco del vaso es una parábola: sube desde la bandeja y termina en la baldosa', () => {
  for (const id of TWINS) {
    const a = vasoArc(id, 0)
    const top = vasoArc(id, 0.42)
    const b = vasoArc(id, 1)
    assert.equal(a.nx, id === 'ema' ? 0.34 : 0.66)
    assert.ok(top.ny < a.ny - 0.2, 'no sube')
    assert.ok(Math.abs(b.ny - VASO_FLOOR_NY) < 1e-9)
    // aceleración vertical constante y hacia abajo
    const acc = (p) => vasoArc(id, p + 0.1).ny - 2 * vasoArc(id, p).ny + vasoArc(id, p - 0.1).ny
    assert.ok(Math.abs(acc(0.3) - acc(0.7)) < 1e-9)
    assert.ok(acc(0.5) > 0)
  }
})

test('pelea: ocupa a las dos y «¡Hay que compartir!» calma a Kichi con un beso al techo', () => {
  const s = until(createMellis(), (st) => st.pelea.active, solve)
  for (const id of TWINS) assert.equal(s.twins[id].state, 'pelea')
  assert.equal(tapTwin(s, 'ema'), null, 'la pelea se resuelve compartiendo, no tocando a una')
  s.humor = 50
  drainEvents(s)
  const ev = tapShare(s)
  assert.equal(ev.type, 'beso')
  assert.equal(s.besos, 1)
  assert.equal(s.humor, 50 + HUMOR.beso)
  for (const id of TWINS) assert.equal(s.twins[id].state, 'beso')
  assert.ok(drainEvents(s).some((e) => e.type === 'say' && e.who === 'mery'))
  assert.equal(tapShare(s), null, 'un solo beso por pelea')
  advance(s, RULES.beso + 0.1)
  for (const id of TWINS) assert.notEqual(s.twins[id].state, 'beso')

  const miss = until(createMellis(), (st) => st.pelea.active, solve)
  advance(miss, RULES.peleaWindow + 0.05)
  assert.deepEqual(miss.grades.pelea, ['perdido'])
  assert.equal(miss.besos, 0)
})

test('carne: si el tenedor llega, Kichi estalla con su frase; si se frena, se afloja', () => {
  const miss = until(createMellis(), (s) => s.carne.active, solve)
  const before = miss.humor
  drainEvents(miss)
  advance(miss, RULES.carneApproach + 0.05, (s) => TWINS.forEach((id) => s.twins[id].state === 'hambre' && tapTwin(s, id)))
  const evs = drainEvents(miss)
  assert.ok(has(evs, 'carne-miss'))
  assert.ok(miss.humor >= before + HUMOR.carne - 2)
  assert.notEqual(humorZone(miss.humor), 'calmo')
  const kichi = evs.filter((e) => e.type === 'say' && e.who === 'kichi').at(-1)
  assert.equal(kichi.text, '¡Mami, no les des carne que no pueden!')
  assert.equal(LINES.kichiCarne, kichi.text)
  // la carne es, por lejos, lo que más enoja
  for (const k of ['pelea', 'vaso', 'hambre']) assert.ok(HUMOR.carne > 2 * HUMOR[k])

  const ok = until(createMellis(), (s) => s.carne.active, solve)
  ok.humor = 40
  assert.equal(tapCarne(ok).grade, 'perfecto')
  assert.equal(ok.humor, 40 + HUMOR.frenar)
  assert.equal(tapCarne(ok), null)
})

test('el tenedor sale del lado de Luisa y termina junto a la bandeja elegida', () => {
  for (const id of TWINS) {
    const a = carnePath(id, 0)
    const b = carnePath(id, 1)
    assert.ok(a.nx < 0.22 && Math.abs(a.ny - 0.6) < 0.05)
    assert.ok(Math.abs(b.nx - (id === 'ema' ? 0.34 : 0.66)) < 0.08)
  }
})

test('Espacio frena primero la carne y después pide compartir', () => {
  const s = until(createMellis(), (st) => st.pelea.active, solve)
  Object.assign(s.carne, { active: true, age: 0, dur: 3, progress: 0, twin: 'ema' })
  assert.equal(tapContext(s).type, 'carne-ok')
  assert.equal(tapContext(s).type, 'beso')
  assert.equal(tapContext(s), null)
})

test('aporrear a una melli tranquila corta la racha y no suma nada', () => {
  const s = createMellis()
  s.combo = 5
  assert.equal(tapTwin(s, 'ema').type, 'de-mas')
  assert.equal(s.combo, 0)
  assert.equal(tapTwin(s, 'lois'), null)
  assert.equal(Object.values(s.grades).flat().length, 0)
})

test('un toque de más se perdona; insistir las tienta y cuenta como un pedido perdido', () => {
  const s = createMellis()
  const humor = s.humor
  assert.equal(tapTwin(s, 'ema').type, 'de-mas')
  assert.equal(s.humor, humor, 'el primero no enoja a Kichi')
  assert.equal(tapTwin(s, 'valen').type, 'tentadas')
  assert.ok(s.humor > humor)
  assert.deepEqual(s.grades.tentadas, ['perdido'])
  assert.equal(tapTwin(s, 'ema'), null, 'mientras se ríen no hacen caso')
  assert.equal(s.grades.tentadas.length, 1, 'tocar mientras se ríen no suma otro castigo')

  // Se les pasa solo: después vuelven a responder
  advance(s, 1.3)
  until(s, (st) => TWINS.some((id) => st.twins[id].state === 'hambre'))
  const id = TWINS.find((k) => s.twins[k].state === 'hambre')
  assert.equal(tapTwin(s, id).type, 'cucharada')

  // Dos toques de más separados no son insistir
  const lento = createMellis()
  tapTwin(lento, 'ema')
  lento.t += 3
  assert.equal(tapTwin(lento, 'ema').type, 'de-mas')
})

test('mientras se ríen se puede frenar a Luisa, y una pelea corta la risa', () => {
  const s = createMellis()
  tapTwin(s, 'ema')
  tapTwin(s, 'ema')
  Object.assign(s.carne, { active: true, age: 0, dur: 3, progress: 0, twin: 'ema' })
  assert.equal(tapCarne(s).type, 'carne-ok')

  const p = createMellis()
  tapTwin(p, 'ema')
  tapTwin(p, 'ema')
  p.queue = [{ kind: 'pelea', at: 0, twin: null }]
  step(p, DT)
  assert.equal(p.pelea.active, true)
  assert.equal(tapShare(p).type, 'beso')
})

test('aporrear los botones da 1 estrella a cualquier ritmo', () => {
  // Toca lo que la pantalla deja tocar: las mellis siempre, y lo demás cuando aparece
  for (const cada of [0.1, 0.2, 0.35, 0.5, 0.8, 1.2]) {
    for (let seed = 1; seed <= 12; seed++) {
      let sig = 0
      const s = advance(createMellis({ mesaLista: seed % 2 === 0, seed }), 41, (st) => {
        if (st.t < sig) return
        sig = st.t + cada
        for (const id of TWINS) tapTwin(st, id)
        tapContext(st)
      })
      assert.equal(s.result.stars, 1, `cada ${cada} s, semilla ${seed}: ${s.result.score.total} puntos`)
    }
  }
})

test('responder bien con un toque de más cada tanto sigue dando 3 estrellas', () => {
  for (let seed = 1; seed <= 20; seed++) {
    let sig = 2
    const s = advance(createMellis({ seed }), 41, (st) => {
      solve(st)
      if (st.t < sig) return
      sig = st.t + 4
      tapTwin(st, seed % 2 ? 'ema' : 'valen')
    })
    assert.equal(s.result.stars, 3, `semilla ${seed}: ${s.result.score.total} puntos`)
  }
})

test('una melli nunca tiene dos pedidos a la vez y la pelea exige a las dos libres', () => {
  const CLOSE = new Set(['cucharada', 'hambre-miss', 'vaso-ok', 'vaso-miss'])
  for (let seed = 1; seed <= 20; seed++) {
    const s = createMellis({ seed })
    const open = { ema: null, valen: null }
    advance(s, 41, (st) => {
      if (seed % 2) solve(st)
      for (const e of drainEvents(st)) {
        if (e.type === 'hambre-in' || e.type === 'vaso-in') {
          assert.equal(open[e.twin], null, `pedido pisado (seed ${seed})`)
          open[e.twin] = e.type
        } else if (CLOSE.has(e.type)) open[e.twin] = null
        else if (e.type === 'pelea-in') assert.deepEqual(open, { ema: null, valen: null })
      }
    })
  }
})

test('valores siempre acotados, tiempo exacto y final congelado', () => {
  const s = createMellis({ seed: 11 })
  advance(s, 41, (st) => {
    assert.ok(st.humor >= 0 && st.humor <= 100)
    for (const id of TWINS) assert.ok(st.twins[id].calma >= 0 && st.twins[id].calma <= 100)
  })
  assert.equal(remaining(s), 0)
  const snap = JSON.stringify(s)
  step(s, 1)
  tapTwin(s, 'ema')
  tapShare(s)
  tapCarne(s)
  assert.equal(JSON.stringify(s), snap)
  const t = createMellis()
  step(t, 99)
  assert.ok(t.t <= 0.5 + 1e-9, 'un salto de pestaña no se come la partida')
  const antes = t.t
  step(t, NaN)
  assert.equal(t.t, antes)
})

test('mismas entradas y semilla producen exactamente el mismo resultado', () => {
  const play = () => {
    let k = 0
    return advance(createMellis({ seed: 7 }), 41, (s) => {
      if (++k % 41 === 0) solve(s)
    }).result
  }
  assert.deepEqual(play(), play())
})

test('el payload trae solo las cuatro banderas pactadas y sobrevive a normalizeResult', () => {
  const s = advance(createMellis({ mesaLista: true }), 41, solve)
  const payload = toFinishPayload(s.result)
  assert.deepEqual(Object.keys(payload).sort(), ['elapsed', 'flags', 'medal', 'stars'])
  assert.deepEqual(Object.keys(payload.flags).sort(), ['besosAlTecho', 'carneInterceptada', 'humorKichi', 'mellisFelices'])
  assert.equal(typeof payload.flags.mellisFelices, 'boolean')
  for (const k of ['besosAlTecho', 'carneInterceptada', 'humorKichi']) assert.ok(Number.isInteger(payload.flags[k]), k)
  assert.deepEqual(normalizeResult(payload), payload)
  assert.ok(CALMA.startMesaLista > CALMA.start)
})

// ---------------------------------------------------------------------------
// Vista con un DOM simulado mínimo
// ---------------------------------------------------------------------------
function makeFakeDom({ width = 1280, height = 720, reduceMotion = false } = {}) {
  const listeners = new Set()
  const rafs = new Map()
  let rafSeq = 0
  function addL(node, type, fn, opts = {}) {
    const rec = { node, type, fn, once: Boolean(opts?.once) }
    listeners.add(rec)
    opts?.signal?.addEventListener('abort', () => listeners.delete(rec))
  }
  function fire(node, type, ev = {}) {
    const e = { prevented: false, preventDefault() { e.prevented = true }, button: 0, detail: 1, target: node, ...ev }
    for (const r of [...listeners]) {
      if (r.node !== node || r.type !== type) continue
      if (r.once) listeners.delete(r)
      r.fn(e)
    }
    return e
  }
  // El contexto 2D falso rechaza NaN y radios negativos (en un navegador real romperían el cuadro)
  const ctx = new Proxy({}, {
    get(t, k) {
      if (k in t) return t[k]
      if (String(k).startsWith('create')) return () => ({ addColorStop: (_, c) => assert.doesNotMatch(c, /NaN|undefined/) })
      return (...args) => {
        for (const a of args) if (typeof a === 'number') assert.ok(Number.isFinite(a), `${String(k)} recibió ${a}`)
        if (k === 'arc' || k === 'ellipse') assert.ok(args[2] >= 0, 'radio negativo')
      }
    },
    set(t, k, v) {
      t[k] = v
      return true
    },
  })
  const win = {
    devicePixelRatio: 1,
    innerWidth: width,
    innerHeight: height,
    matchMedia: (q) => ({ matches: reduceMotion && /prefers-reduced-motion:\s*reduce/.test(q) }),
    getComputedStyle: () => ({ position: 'relative' }),
    requestAnimationFrame(cb) {
      rafs.set(++rafSeq, cb)
      return rafSeq
    },
    cancelAnimationFrame: (id) => rafs.delete(id),
    addEventListener: (type, fn, opts) => addL(win, type, fn, opts),
  }
  class FakeNode {
    constructor(tag) {
      this.tagName = String(tag).toUpperCase()
      this.children = []
      this.parent = null
      this.attrs = {}
      this.style = {}
      this.hidden = false
      this.disabled = false
      this._text = ''
      this._cls = new Set()
      this.ownerDocument = doc
    }
    get className() { return [...this._cls].join(' ') }
    set className(v) { this._cls = new Set(String(v).split(/\s+/).filter(Boolean)) }
    get classList() {
      const s = this._cls
      return {
        add: (...c) => c.forEach((x) => s.add(x)),
        remove: (...c) => c.forEach((x) => s.delete(x)),
        toggle: (c, f) => (f ?? !s.has(c) ? s.add(c) : s.delete(c)),
        contains: (c) => s.has(c),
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
    append(...nodes) {
      for (const n of nodes) {
        n.parent?.removeChild(n)
        n.parent = this
        this.children.push(n)
      }
    }
    removeChild(n) { this.children = this.children.filter((c) => c !== n); n.parent = null }
    remove() { this.parent?.removeChild(this) }
    replaceChildren() { for (const c of this.children) c.parent = null; this.children = [] }
    addEventListener(type, fn, opts) { addL(this, type, fn, opts) }
    getBoundingClientRect() { return { left: 0, top: 0, width, height } }
    focus() { doc.focused = this }
    getContext() { return ctx }
  }
  const doc = {
    hidden: false,
    focused: null,
    defaultView: win,
    createElement: (t) => new FakeNode(t),
    addEventListener: (type, fn, opts) => addL(doc, type, fn, opts),
  }
  const container = new FakeNode('div')
  let time = 0
  function frame() {
    time += 1000 / 60
    const cbs = [...rafs.values()]
    rafs.clear()
    for (const cb of cbs) cb(time)
  }
  const frames = (seconds) => { for (let i = 0; i < Math.ceil(seconds * 60); i++) frame() }
  function all(pred, node = container, out = []) {
    if (pred(node)) out.push(node)
    for (const c of node.children) all(pred, c, out)
    return out
  }
  const byAct = (act) => all((n) => n.attrs['data-act'] === act)[0] || null
  const byCls = (cls) => all((n) => n._cls.has(cls))[0] || null
  const isOn = (act) => { const n = byAct(act); return Boolean(n && !n.hidden && !n.disabled) }
  const key = (code, extra = {}) => fire(win, 'keydown', { code, target: container, ...extra })
  return { doc, win, container, listeners, rafs, fire, frame, frames, all, byAct, byCls, isOn, key }
}

function makeAudioSpy() {
  const calls = []
  let muted = false
  const spy = { calls, count: (name) => calls.filter((c) => c[0] === name).length }
  for (const n of ['unlock', 'ui', 'pick', 'kick', 'kiss', 'splash', 'lose', 'fanfare']) spy[n] = (...a) => calls.push([n, ...a])
  spy.toggleMute = () => {
    muted = !muted
    calls.push(['toggleMute'])
    return muted
  }
  spy.isMuted = () => muted
  return spy
}

function mountFake(context = {}, domOpts = {}) {
  const dom = makeFakeDom(domOpts)
  const audio = makeAudioSpy()
  const finished = []
  const saved = []
  let exits = 0
  const handle = mountChapter({
    container: dom.container,
    audio,
    cast: createCastHelper(),
    context,
    onResult: (r) => saved.push(r),
    onFinish: (r) => finished.push(r),
    onExit: () => { exits++ },
  })
  return { dom, audio, finished, saved, handle, exits: () => exits }
}

function framesUntil(dom, cond, each, max = 60) {
  for (let i = 0; i < max * 60 && !cond(); i++) {
    dom.frame()
    if (!cond()) each?.()
  }
  assert.ok(cond(), 'la vista nunca llegó a la situación esperada')
}

const label = (dom, id) => dom.byAct(`twin-${id}`).attrs['aria-label']

/** Jugador ideal usando solo los botones (toque) o solo el teclado. */
function player(dom, keyboard) {
  return () => {
    TWINS.forEach((id, i) => {
      const flying = dom.isOn(`vaso-${id}`)
      if (!/hambre/.test(label(dom, id)) && !flying) return
      if (keyboard) dom.key(`Digit${i + 1}`)
      else dom.fire(dom.byAct(flying ? `vaso-${id}` : `twin-${id}`), 'pointerdown')
    })
    for (const [visible, target] of [['share', 'share'], ['luisa', 'carne']]) {
      if (!dom.isOn(visible)) continue
      if (keyboard) dom.key('Space')
      else dom.fire(dom.byAct(target), 'pointerdown')
    }
  }
}

test('vista: intro, elenco, fondo AAA, volver/silenciar y destroy() sin restos', () => {
  const { dom, audio, handle, exits } = mountFake({ mesaLista: true })
  const srcs = dom.all((n) => n.tagName === 'IMG').map((n) => n.src)
  assert.ok(srcs.some((u) => /\/saga\/fondos\/cap4-sillitas\.webp$/.test(u)), 'falta el fondo')
  for (const id of ['ema', 'valen']) assert.ok(srcs.some((u) => u.includes(`personajes/${id}/`) || u.includes(`props/cap4/${id}_`)), `falta ${id}`)
  assert.ok(srcs.some((u) => u.includes('props/cap4/kichi_calmo.webp') || u.includes('personajes/kichi/')), 'falta kichi')
  assert.match(dom.container.textContent, /mesa lista/i)
  assert.equal(dom.doc.focused, dom.byAct('start'))
  dom.fire(dom.byAct('back'), 'click')
  dom.key('Escape')
  assert.equal(exits(), 2)
  dom.fire(dom.byAct('mute'), 'click')
  assert.equal(dom.byAct('mute').attrs['aria-pressed'], 'true')
  dom.key('KeyM')
  assert.equal(dom.byAct('mute').attrs['aria-pressed'], 'false')
  assert.equal(audio.count('toggleMute'), 2)
  dom.frames(0.5)
  handle.destroy()
  assert.equal(dom.listeners.size, 0, 'quedaron listeners')
  assert.equal(dom.rafs.size, 0, 'quedó un requestAnimationFrame')
  assert.equal(dom.container.children.length, 0, 'quedó DOM')
  assert.doesNotThrow(() => handle.destroy())
})

test('vista: usa las rutas AAA animadas de sillita, props y Kichi, con fallback en onerror', () => {
  const { dom, handle } = mountFake()
  for (const name of ['cuchara_pure', 'vaso_volando', 'tenedor_carne', 'juguete_peluche']) {
    const imgs = dom.all((n) => n.tagName === 'IMG' && new RegExp(`/dist/saga/props/cap4/${name}\\.webp$`).test(n.src))
    const fichas = dom.all((n) => n.attrs['data-ficha'] === name)
    assert.ok(imgs.length >= 1, `no carga ${name}.webp`)
    assert.ok(fichas.length >= 1 && fichas.every((f) => f.hidden), `${name}: la ficha no debe verse antes del error`)
    for (const im of imgs) dom.fire(im, 'error')
    assert.ok(fichas.every((f) => !f.hidden) && imgs.every((i) => i.hidden), `${name}: falta la ficha tras onerror`)
  }
  for (const id of ['ema', 'valen']) {
    const rig = dom.all((n) => n._cls?.has('anima') && String(n.attrs['data-anima']).startsWith(id) && n.parent._cls.has('c4-girl-rig'))
    assert.equal(rig.length, 1, `falta ${id} en su sillita`)
  }
  const idleChairs = dom.all((n) => n.tagName === 'IMG' && (n.attrs['data-prop'] === 'ema_idle' || n.attrs['data-prop'] === 'valen_idle'))
  const chairFichas = dom.all((n) => n.attrs['data-ficha'] === 'sillita_madera')
  assert.ok(chairFichas.every((f) => f.hidden))
  for (const im of idleChairs) dom.fire(im, 'error')
  assert.ok(chairFichas.every((f) => !f.hidden))
  handle.destroy()

  // Verificar en disco los 19 sprites Pixar AAA de Cap. 4 (mellis 6x2 + Kichi 3 + 4 props de accion)
  const expectedFiles = [
    'cuchara_pure', 'vaso_volando', 'tenedor_carne', 'juguete_peluche',
    'kichi_calmo', 'kichi_fruncido', 'kichi_cabron',
    'ema_idle', 'ema_blink', 'ema_hungry', 'ema_fussy', 'ema_kiss', 'ema_happy',
    'valen_idle', 'valen_blink', 'valen_hungry', 'valen_fussy', 'valen_kiss', 'valen_happy',
  ]
  for (const name of expectedFiles) {
    const fileUrl = new URL(`../dist/saga/props/cap4/${name}.webp`, import.meta.url)
    const buf = fs.readFileSync(fileUrl)
    assert.equal(buf.subarray(0, 4).toString('ascii'), 'RIFF', `${name}.webp no es RIFF/WebP`)
    assert.ok(buf.length < 40 * 1024, `${name}.webp supera 40 KB (${buf.length})`)
  }
})

test('vista: cada melli hace el gesto que le toca: pide, come, tira el beso, llora y aplaude', () => {
  const { dom, handle } = mountFake()
  const gesto = (id) => dom.all((n) => n.parent?._cls.has('c4-girl-rig') && String(n.attrs['data-anima']).startsWith(id))[0].attrs['data-anima']
  dom.fire(dom.byAct('start'), 'click')
  const act = player(dom, false)
  const vistos = { ema: new Set(), valen: new Set() }
  for (let i = 0; i < 1200; i++) {
    for (const id of TWINS) {
      if (/hambre/.test(label(dom, id))) assert.equal(gesto(id), `${id}-pide`)
      if (/beso mirando/.test(label(dom, id))) assert.equal(gesto(id), `${id}-beso`)
      vistos[id].add(gesto(id).split('-')[1])
    }
    if (i % 6 === 0) act()
    dom.frames(0.04)
  }
  for (const id of TWINS) for (const g of ['quieta', 'pide', 'boca', 'mastica', 'beso', 'llora', 'aplaude']) assert.ok(vistos[id].has(g), `${id} nunca hizo «${g}»: ${[...vistos[id]]}`)
  handle.destroy()
})

test('vista: el Canvas no dibuja sprites, muebles ni cajas', () => {
  const src = fs.readFileSync(new URL('../dist/saga/cap4-mellis.mjs', import.meta.url), 'utf8')
  assert.doesNotMatch(src, /\.drawImage\(|\.roundRect\(|ctx\.rect\(|strokeRect/)
  assert.match(src, /getBackdrop\('cap4'\)/)
})

test('vista: partida táctil completa; onFinish espera «¡Seguir!» y llega una sola vez', () => {
  const { dom, audio, finished, handle } = mountFake()
  dom.fire(dom.byAct('start'), 'click')
  framesUntil(dom, () => dom.byAct('seguir'), player(dom, false))
  dom.frames(3)
  assert.equal(finished.length, 0, 'no debe reportar antes de «¡Seguir!»')
  assert.equal(audio.count('kiss'), 3, 'un beso sonoro por cada «¡Hay que compartir!»')
  assert.equal(audio.count('fanfare'), 1)
  assert.equal(dom.doc.focused, dom.byAct('seguir'))
  dom.fire(dom.byAct('seguir'), 'click')
  dom.fire(dom.byAct('seguir'), 'click')
  assert.equal(finished.length, 1)
  assert.equal(finished[0].stars, 3)
  assert.equal(finished[0].flags.besosAlTecho, 3)
  assert.equal(finished[0].flags.mellisFelices, true)
  assert.deepEqual(normalizeResult(finished[0]), finished[0])
  handle.destroy()
})

test('vista: se puede ganar solo con teclado (1, 2 y Espacio)', () => {
  const { dom, finished, handle } = mountFake()
  dom.fire(dom.byAct('start'), 'click')
  framesUntil(dom, () => dom.byAct('seguir'), player(dom, true))
  dom.fire(dom.byAct('seguir'), 'click')
  assert.equal(finished[0].stars, 3)
  assert.ok(finished[0].flags.carneInterceptada >= 3)
  handle.destroy()
})

test('vista: Espacio es la acción central aunque el foco haya quedado en una melli', () => {
  const { dom, handle } = mountFake()
  dom.fire(dom.byAct('start'), 'click')
  framesUntil(dom, () => dom.isOn('share'), player(dom, false))
  const e = dom.key('Space', { target: dom.byAct('twin-ema') })
  assert.equal(e.prevented, true, 'sin preventDefault el navegador haría click en la melli')
  dom.frame()
  assert.equal(dom.isOn('share'), false)
  assert.match(label(dom, 'ema'), /beso mirando al techo/)
  // en los botones del HUD conserva su comportamiento nativo
  assert.equal(dom.key('Space', { target: dom.byAct('mute') }).prevented, false)
  handle.destroy()
})

test('vista: el click de mouse tras pointerdown no duplica; el de teclado o lector sí actúa', () => {
  const { dom, audio, handle } = mountFake()
  dom.fire(dom.byAct('start'), 'click')
  framesUntil(dom, () => TWINS.some((id) => /hambre/.test(label(dom, id))))
  const id = TWINS.find((t) => /hambre/.test(label(dom, t)))
  const n = audio.count('ui')
  dom.fire(dom.byAct(`twin-${id}`), 'click', { detail: 0 })
  assert.equal(audio.count('ui'), n + 1)
  dom.fire(dom.byAct(`twin-${id}`), 'click', { detail: 1 })
  assert.equal(audio.count('ui'), n + 1)
  handle.destroy()
})

test('vista: sin ayuda, la carne pone a Kichi ¡CABRÓN! con su grito en la tarjeta', () => {
  const { dom, handle } = mountFake()
  dom.fire(dom.byAct('start'), 'click')
  const card = dom.byCls('c4-kichi')
  framesUntil(dom, () => card.textContent.includes('¡Mami, no les des carne que no pueden!'))
  assert.ok(card._cls.has('is-alert'))
  framesUntil(dom, () => card.attrs['data-zone'] === 'cabron')
  assert.match(card.textContent, /Humor de Kichi.*¡CABRÓN!/)
  handle.destroy()
})

test('vista: al insistir se tientan, un cartel avisa que esperes y después se va', () => {
  const { dom, handle } = mountFake()
  dom.fire(dom.byAct('start'), 'click')
  const cartel = dom.byCls('c4-risa')
  assert.ok(cartel, 'falta el cartel')
  dom.frames(0.1)
  assert.equal(cartel.hidden, true)
  dom.fire(dom.byAct('twin-ema'), 'pointerdown')
  dom.frame()
  assert.equal(cartel.hidden, true, 'un toque suelto no lo muestra')
  dom.fire(dom.byAct('twin-ema'), 'pointerdown')
  dom.frame()
  assert.equal(cartel.hidden, false)
  assert.match(cartel.textContent, /tentaron.*Esperá/i)
  assert.match(label(dom, 'ema'), /se ríe/)
  dom.frames(1.4)
  assert.equal(cartel.hidden, true)
  assert.doesNotMatch(label(dom, 'ema'), /se ríe/)
  handle.destroy()
})

test('vista: aporrear todo lo que se ve da 1 estrella y la tarjeta explica por qué', () => {
  const { dom, saved, handle } = mountFake({ mesaLista: true })
  assert.match(dom.container.textContent, /solo cuando pidan/i, 'la presentación avisa la regla')
  dom.fire(dom.byAct('start'), 'click')
  let n = 0
  framesUntil(dom, () => dom.byAct('seguir'), () => {
    if (n++ % 12) return
    for (const act of ['twin-ema', 'twin-valen', 'vaso-ema', 'vaso-valen', 'share', 'luisa', 'carne']) {
      if (dom.isOn(act)) dom.fire(dom.byAct(act), 'pointerdown')
    }
  })
  assert.equal(saved[0].stars, 1)
  assert.match(dom.byCls('c4-card').textContent, /solo cuando pidan/i)
  handle.destroy()
})

test('vista: ocultar la pestaña congela la partida', () => {
  const { dom, handle } = mountFake()
  dom.fire(dom.byAct('start'), 'click')
  dom.frames(1)
  dom.doc.hidden = true
  dom.fire(dom.doc, 'visibilitychange')
  const t = dom.byCls('c4-clock').textContent
  dom.frames(5)
  assert.equal(dom.byCls('c4-clock').textContent, t)
  dom.doc.hidden = false
  dom.fire(dom.doc, 'visibilitychange')
  dom.frames(3)
  assert.equal(dom.byCls('c4-clock').textContent, t, 'al volver espera en pausa')
  dom.key('Escape')
  dom.frames(3)
  assert.notEqual(dom.byCls('c4-clock').textContent, t)
  handle.destroy()
})

const px = (v) => parseFloat(String(v || '0'))
for (const size of [SAFE_HUD_MARGINS.desktop, SAFE_HUD_MARGINS.mobileLandscape]) {
  test(`vista: en ${size.width}×${size.height} los toques miden ≥ 44 px y nada pisa la esquina «Privado»`, () => {
    const { dom, handle } = mountFake({}, { width: size.width, height: size.height })
    dom.fire(dom.byAct('start'), 'click')
    const board = dom.byCls('c4-board').style
    assert.ok(Math.abs(px(board.width) / px(board.height) - 16 / 9) < 0.01, 'el lienzo no es 16:9')
    const seen = new Set()
    const res = size.bottomRightReserved
    const min = SAFE_HUD_MARGINS.minTouchTargetPx
    // Sin resolver nada, todos los objetos recorren su camino completo
    framesUntil(dom, () => dom.byAct('seguir'), () => {
      for (const act of ['twin-ema', 'twin-valen', 'vaso-ema', 'vaso-valen', 'share', 'luisa', 'carne']) {
        if (!dom.isOn(act)) continue
        seen.add(act)
        const s = dom.byAct(act).style
        assert.ok(px(s.width) >= min && px(s.height) >= min, `${act} chico`)
        const right = px(board.left) + px(s.left) + px(s.width)
        const bottom = px(board.top) + px(s.top) + px(s.height)
        assert.ok(right <= size.width - res.width || bottom <= size.height - res.height, `${act} pisa «Privado»`)
      }
    })
    assert.equal(seen.size, 7, `faltó ver algún objeto: ${[...seen]}`)
    handle.destroy()
  })
}

test('vista: prefers-reduced-motion apaga el shake; sin esa preferencia hay micro-shake', () => {
  const shook = (reduceMotion) => {
    const { dom, handle } = mountFake({}, { reduceMotion })
    assert.equal(dom.container.children[0].classList.contains('c4--rm'), reduceMotion)
    dom.fire(dom.byAct('start'), 'click')
    let any = false
    framesUntil(dom, () => dom.byAct('seguir'), () => {
      // El temblor común (saga/feel.mjs) usa las propiedades independientes translate/rotate.
      const st = dom.byCls('c4-stage').style
      any ||= Boolean(st.translate || st.rotate)
    })
    handle.destroy()
    return any
  }
  assert.equal(shook(true), false)
  assert.equal(shook(false), true)
})

test('vista: CSS accesible y sin la sombra terracota heredada en los botones de escena', () => {
  const { dom, handle } = mountFake()
  const css = dom.all((n) => n.tagName === 'STYLE')[0].textContent
  assert.match(css, /\.c4-hit\{[^}]*box-shadow:none!important/)
  assert.match(css, /\.c4-share\{[^}]*box-shadow:none!important/)
  assert.match(css, /prefers-reduced-motion:\s*reduce/)
  assert.match(css, /focus-visible/)
  assert.equal(dom.all((n) => n.attrs['aria-live'] === 'polite').length, 1)
  for (const b of dom.all((n) => n.tagName === 'BUTTON')) assert.ok(b.attrs['aria-label'] || b.textContent, 'botón sin nombre')
  handle.destroy()
})

test('vista: «Otra vuelta» reinicia contadores; guarda cada ronda y «¡Seguir!» entrega la última', () => {
  const { dom, finished, saved, handle } = mountFake()
  dom.fire(dom.byAct('start'), 'click')
  framesUntil(dom, () => dom.byAct('again'))
  assert.deepEqual(saved.map((r) => r.stars), [1], 'la primera ronda ya quedó guardada')
  dom.fire(dom.byAct('again'), 'click')
  assert.match(dom.byCls('c4-tally').textContent, /techo0.*frenada0/)
  framesUntil(dom, () => !dom.byCls('c4-overlay').hidden, player(dom, false))
  dom.fire(dom.byAct('seguir'), 'click')
  assert.equal(finished.length, 1)
  assert.equal(finished[0].stars, 3)
  assert.deepEqual(saved.map((r) => r.stars), [1, 3], 'una vez por ronda, sin repetir en «¡Seguir!»')
  handle.destroy()
})

test('vista: Kichi se enoja con cada macana y Mery ataja y calma; ninguno recibe toques', () => {
  const { dom, handle } = mountFake()
  const gesto = (id) => dom.all((n) => n.parent?._cls.has('c4-grande') && String(n.attrs['data-anima']).startsWith(id))[0].attrs['data-anima']
  assert.equal(gesto('kichi'), 'kichi-quieto')
  assert.equal(gesto('mery'), 'mery-quieto')
  dom.fire(dom.byAct('start'), 'click')
  framesUntil(dom, () => gesto('kichi') === 'kichi-enoja', () => {})
  assert.equal(gesto('kichi'), 'kichi-enoja')
  handle.destroy()

  const otra = mountFake()
  const juega = player(otra.dom, false)
  const vistos = new Set()
  otra.dom.fire(otra.dom.byAct('start'), 'click')
  framesUntil(otra.dom, () => otra.dom.byAct('seguir'), () => {
    juega()
    vistos.add(otra.dom.all((n) => n.parent?._cls.has('c4-grande') && String(n.attrs['data-anima']).startsWith('mery'))[0].attrs['data-anima'])
  })
  assert.deepEqual([...vistos].sort(), ['mery-ataja', 'mery-calma', 'mery-quieto'])
  assert.match(otra.dom.all((n) => n.tagName === 'STYLE')[0].textContent, /\.c4-grande\{[^}]*pointer-events:none/)
  otra.handle.destroy()
})

test('vista: Luisa se asoma con el tenedor y, cuando la carne sale, le queda la mano vacía', () => {
  for (const size of [SAFE_HUD_MARGINS.desktop, SAFE_HUD_MARGINS.mobileLandscape]) {
    const { dom, handle } = mountFake({}, { width: size.width, height: size.height })
    assert.match(dom.all((n) => n.tagName === 'IMG' && /mery/.test(n.src) && n.parent?._cls.has('c4-avatar'))[0]?.src || '', /personajes\/mery\/retrato\.webp$/)
    dom.fire(dom.byAct('start'), 'click')
    const luisa = dom.byAct('luisa')
    const dibujo = () => dom.all((n) => n.tagName === 'IMG' && !n.hidden && n.parent?._cls.has('c4-luisa-face')).map((n) => n.src.match(/mami\/([^/]+)\.webp/)?.[1])
    framesUntil(dom, () => dom.isOn('luisa'), () => {})
    dom.frames(0.05)
    assert.deepEqual(dibujo(), ['oferta'], 'entra con la carne en la mano')
    assert.equal(dom.byAct('carne').style.opacity, '0', 'todavía no se ve el otro tenedor')
    assert.ok(dom.isOn('carne'), 'pero ya se la puede frenar')
    dom.frames(0.6)
    assert.deepEqual(dibujo(), ['mano'])
    assert.notEqual(dom.byAct('carne').style.opacity, '0')
    const board = dom.byCls('c4-board').style
    assert.ok(px(luisa.style.height) >= px(board.height) * 0.36, 'se tiene que ver bien')
    assert.ok(px(luisa.style.left) + px(luisa.style.width) <= px(dom.byAct('twin-ema').style.left), 'no tapa a Ema')
    assert.ok(px(luisa.style.top) + px(luisa.style.height) <= px(board.height))
    handle.destroy()
  }
})

test('el cargador del mapa reconoce el capítulo y runChapterMount lo monta y limpia', async () => {
  const loaded = await loadChapterModule('./cap4-mellis.mjs', () => import('../dist/saga/cap4-mellis.mjs'))
  assert.equal(loaded.ok, true)
  const dom = makeFakeDom()
  const h = runChapterMount(loaded.module, { chapterId: 'cap4', container: dom.container, audio: makeAudioSpy(), cast: createCastHelper(), context: {} })
  assert.equal(dom.container.children.length, 1)
  h.destroy()
  assert.equal(dom.container.children.length, 0)
  assert.equal(dom.listeners.size, 0)
  assert.throws(() => mountChapter({}), /falta container/)
})

test('regresión AAA: compartir arriba de sillitas, globo de Luisa sin pisar a Ema, popups sobre cabezas y Kichi sin marginRight', () => {
  for (const size of [SAFE_HUD_MARGINS.desktop, SAFE_HUD_MARGINS.mobileLandscape]) {
    const { dom, handle } = mountFake({}, { width: size.width, height: size.height })
    dom.fire(dom.byAct('start'), 'click')
    const board = dom.byCls('c4-board').style
    const emaSeat = dom.byCls('c4-seat--ema').style
    const share = dom.byAct('share').style
    const luisaSay = dom.byCls('c4-luisa-say').style
    // 1) Botón «¡Hay que compartir!» completamente por encima de las sillitas (0 solape)
    assert.ok(px(share.top) + px(share.height) <= px(emaSeat.top), `share pisa sillita en ${size.width}×${size.height}`)
    // 2) Globo de Luisa acotado estrictamente a la izquierda de Ema
    assert.ok(px(luisaSay.left) >= 6, `luisaSay pegado al borde en ${size.width}×${size.height}`)
    assert.ok(px(luisaSay.left) + px(luisaSay.maxWidth) <= px(emaSeat.left), `luisaSay pisa a Ema en ${size.width}×${size.height}`)
    // 3) Popups de mellis sobre la cabeza y acotados dentro del tablero
    let sawTwinPop = false
    framesUntil(dom, () => dom.byCls('c4-kichi').attrs['data-zone'] === 'cabron', () => {
      for (const pop of dom.all((n) => n._cls.has('c4-pop'))) {
        const top = px(pop.style.top)
        const left = px(pop.style.left)
        assert.ok(left > 0 && left < px(board.width), `popup fuera horizontal: ${pop.textContent}`)
        assert.ok(top > 0 && top < px(board.height), `popup fuera vertical: ${pop.textContent}`)
        if (/Ojo el vaso|Buaaa|Le dio carne/.test(pop.textContent)) {
          sawTwinPop = true
          assert.ok(top < px(emaSeat.top), `popup sobre rostro (${pop.textContent} top=${top} >= seatTop=${emaSeat.top})`)
        }
      }
    })
    assert.equal(sawTwinPop, true)
    // 4) Kichi en modo ¡CABRÓN! nunca muta marginRight (evita layout thrash)
    assert.equal(dom.byCls('c4-kichi').style.marginRight || '', '')
    handle.destroy()
  }
})
