import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const CAP2_PROPS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'saga', 'props', 'cap2')
import {
  FIRE,
  GRILL,
  CUTS,
  LINES,
  createAsado,
  step,
  tapFire,
  tapCut,
  tapLois,
  drainEvents,
  gradeFor,
  heatZone,
  brasaFactor,
  phaseRemaining,
  toFinishPayload,
} from '../dist/saga/cap2-reglas.mjs'
import { normalizeResult, CHAPTERS } from '../dist/saga/contrato.mjs'

const DT = 1 / 60

function advance(s, seconds, onTick) {
  const n = Math.round(seconds / DT)
  for (let i = 0; i < n && s.phase !== 'fin'; i++) {
    onTick?.(s)
    step(s, DT)
  }
  return s
}

function playPerfect(opts) {
  const s = createAsado(opts)
  advance(s, 120, (st) => {
    if (st.phase === 'fuego' && st.heat < 58 && st.t - st.lastFanAt >= 0.4) tapFire(st)
    if (st.phase === 'parrilla') {
      if (st.lois.active) tapLois(st)
      for (const c of st.cuts) if (c.state === 'parrilla' && c.p >= 0.9) tapCut(st, c.id)
    }
  })
  return s
}

function toGrill(opts) {
  const s = createAsado(opts)
  advance(s, FIRE.duration + GRILL.transition + 0.05, (st) => {
    if (st.phase === 'fuego' && st.heat < 58 && st.t - st.lastFanAt >= 0.4) tapFire(st)
  })
  return s
}

test('cap2 está registrado en el contrato con Lale como asador y el elenco del capítulo', () => {
  const meta = CHAPTERS.find((c) => c.id === 'cap2')
  assert.equal(meta.modulePath, './cap2-asado.mjs')
  assert.equal(meta.leadId, 'lale')
  assert.deepEqual([...meta.castIds].sort(), ['cepi', 'lale', 'lois', 'zelois'])
  assert.equal(CUTS.map((c) => c.id).join(','), 'chorizo,vacio,tira,provoleta')
  assert.equal(FIRE.duration + GRILL.duration, 45)
})

test('zonas de calor y punto de cocción tienen bordes exactos', () => {
  assert.equal(heatZone(5), 'apagado')
  assert.equal(heatZone(30), 'tibio')
  assert.equal(heatZone(45), 'verde')
  assert.equal(heatZone(75), 'verde')
  assert.equal(heatZone(76), 'fuerte')
  assert.equal(gradeFor(0.3), 'crudo')
  assert.equal(gradeFor(0.6), 'jugoso')
  assert.equal(gradeFor(0.82), 'perfecto')
  assert.equal(gradeFor(1.02), 'perfecto')
  assert.equal(gradeFor(1.1), 'pasado')
  assert.equal(gradeFor(1.3), 'quemado')
  assert.equal(brasaFactor(20), 0.85)
  assert.equal(brasaFactor(60), 1)
  assert.equal(brasaFactor(90), 1.15)
})

test('Cepi y Ze Lois dicen sus frases canónicas en la fase de brasas', () => {
  const s = createAsado()
  advance(s, 4)
  const says = drainEvents(s).filter((e) => e.type === 'say')
  assert.ok(says.some((e) => e.who === 'cepi' && e.text === 'Ya traje el carbón'))
  assert.ok(says.some((e) => e.who === 'zelois' && e.text === 'Fuego tranquilo, Lale'))
  assert.equal(LINES.zeloisFuego, 'Fuego tranquilo, Lale')
})

test('carbonSeco arranca con más calor y lo sostiene más estable', () => {
  const normal = createAsado({ carbonSeco: false })
  const seco = createAsado({ carbonSeco: true })
  assert.ok(seco.heat > normal.heat)
  assert.match(drainEvents(seco)[0].text, /carbón/)
  advance(normal, 3)
  advance(seco, 3)
  assert.ok(seco.heat > 15, `con carbón seco no debería apagarse en 3 s (heat=${seco.heat})`)
  assert.ok(normal.heat < seco.heat)
  // Un valor no booleano no activa el bonus
  assert.equal(createAsado({ carbonSeco: 'si' }).carbonSeco, false)
})

test('avivar de más genera llamarada y quedarse quieto apaga las brasas', () => {
  const s = createAsado()
  s.heat = 95
  const ev = tapFire(s)
  assert.equal(ev.type, 'flare')
  assert.equal(s.flares, 1)
  assert.equal(s.heat, FIRE.flareResetHeat)

  const idle = createAsado()
  advance(idle, 6)
  assert.equal(idle.heat, 0)
  assert.equal(idle.apagones, 1)
  assert.ok(drainEvents(idle).some((e) => e.type === 'apagado'))
})

test('ritmo en zona verde suma combo; tocar muy rápido lo corta', () => {
  const s = createAsado({ carbonSeco: true })
  s.heat = 50
  tapFire(s)
  advance(s, 0.6)
  tapFire(s)
  assert.equal(s.combo, 1)
  advance(s, 0.6)
  s.heat = 50
  tapFire(s)
  assert.equal(s.combo, 2)
  s.heat = 40
  tapFire(s)
  assert.equal(s.combo, 0)
})

test('transición a la parrilla calcula la brasa y los cortes entran escalonados', () => {
  const s = toGrill()
  assert.equal(s.phase, 'parrilla')
  assert.equal(s.brasa, 1)
  const types = drainEvents(s).map((e) => e.type)
  assert.ok(types.includes('phase'))
  assert.equal(s.cuts.find((c) => c.id === 'chorizo').state, 'parrilla')
  assert.equal(s.cuts.find((c) => c.id === 'provoleta').state, 'espera')
  advance(s, 21.1)
  assert.equal(s.cuts.find((c) => c.id === 'provoleta').state, 'parrilla')
})

test('tocar un corte recién puesto no lo da vuelta (guarda anti doble toque)', () => {
  const s = toGrill()
  const ev = tapCut(s, 'chorizo')
  assert.equal(ev.type, 'early')
  assert.equal(s.cuts[0].side, 1)
  assert.equal(tapCut(s, 'provoleta'), null)
  assert.equal(tapCut(s, 'inexistente'), null)
})

test('dar vuelta y sacar a punto registra ambos lados como perfectos', () => {
  const s = toGrill()
  const c = s.cuts.find((x) => x.id === 'chorizo')
  c.p = 0.9
  assert.equal(tapCut(s, 'chorizo').type, 'flip')
  assert.equal(c.side, 2)
  c.p = 0.95
  const serve = tapCut(s, 'chorizo')
  assert.equal(serve.type, 'serve')
  assert.equal(serve.perfect, true)
  assert.equal(c.state, 'servido')
  assert.deepEqual(c.grades, ['perfecto', 'perfecto'])
})

test('dar vuelta un corte avisa la cocción de la cara que queda a la vista', () => {
  const s = toGrill()
  const c = s.cuts.find((x) => x.id === 'chorizo')
  c.p = 0.9
  assert.equal(tapCut(s, 'chorizo').p, 0.9)
  assert.equal(c.p, GRILL.flipStart, 'la cara de abajo arranca de nuevo')
})

test('un corte olvidado humea y después se quema solo', () => {
  const s = toGrill()
  advance(s, 9)
  const evs = drainEvents(s)
  assert.ok(evs.some((e) => e.type === 'smoking' && e.id === 'chorizo'))
  assert.ok(evs.some((e) => e.type === 'burn' && e.id === 'chorizo'))
  assert.equal(s.cuts[0].state, 'quemado')
  assert.deepEqual(s.cuts[0].grades, ['quemado', 'quemado'])
})

test('Lois aparece, se lo espanta tocándolo; si no, se roba un corte', () => {
  const a = toGrill()
  advance(a, GRILL.loisSchedule[0] + 0.05, (st) => {
    for (const c of st.cuts) if (c.state === 'parrilla' && c.p >= 0.9) tapCut(st, c.id)
  })
  assert.equal(a.lois.active, true)
  assert.equal(tapLois(a).type, 'lois-shoo')
  assert.equal(a.lois.shoos, 1)
  assert.equal(tapLois(a), null)

  const b = toGrill()
  advance(b, GRILL.loisSchedule[0] + GRILL.loisApproach + 0.1, (st) => {
    for (const c of st.cuts) if (c.state === 'parrilla' && c.p >= 0.9) tapCut(st, c.id)
  })
  assert.equal(b.lois.steals, 1)
  assert.ok(b.cuts.some((c) => c.state === 'robado'))
  assert.ok(drainEvents(b).some((e) => e.type === 'lois-steal'))
})

test('partida perfecta: 3 estrellas, 4 cortes perfectos, asado a punto y ≤ 45 s', () => {
  const s = playPerfect()
  assert.equal(s.phase, 'fin')
  const r = s.result
  assert.equal(r.stars, 3)
  assert.equal(r.medal, 'Aplauso para el asador')
  assert.equal(r.flags.asadoAPunto, true)
  assert.equal(r.flags.cortesPerfectos, 4)
  assert.equal(r.stats.loisSteals, 0)
  assert.equal(r.stats.loisShoos, 3)
  assert.ok(r.elapsed >= 42 && r.elapsed <= 45, `elapsed=${r.elapsed}`)
  assert.ok(drainEvents(s).some((e) => e.type === 'say' && e.text === LINES.zeloisAplauso))
})

test('con brasas flojas hay tiempo para los ocho lados y una sola señal por lado', () => {
  const s = createAsado()
  advance(s, 48, (st) => {
    if (st.lois.active) tapLois(st)
    for (const c of st.cuts) if (c.state === 'parrilla' && c.p >= 0.9) tapCut(st, c.id)
  })
  assert.equal(s.brasa, 0.85)
  assert.equal(s.result.flags.cortesPerfectos, 4)
  const events = drainEvents(s)
  for (const { id } of CUTS) {
    assert.equal(events.filter(e => e.type === 'ready' && e.id === id).length, 2)
  }
  assert.equal(events.filter(e => e.type === 'finish').length, 1)
})

test('partida sin tocar nada: 1 estrella y flags en falso', () => {
  const s = createAsado()
  advance(s, 120)
  const r = s.result
  assert.equal(s.phase, 'fin')
  assert.equal(r.stars, 1)
  assert.equal(r.flags.asadoAPunto, false)
  assert.equal(r.flags.cortesPerfectos, 0)
  assert.equal(r.score.fire, 0)
  assert.ok(['Lois comió primero', 'Al carbón, Lale'].includes(r.medal))
})

test('se termina al cumplir el tiempo de parrilla aunque queden cortes', () => {
  const s = toGrill()
  for (const c of s.cuts) c.sideTime = 999
  advance(s, GRILL.duration + 1, (st) => {
    if (st.lois.active) tapLois(st)
  })
  assert.equal(s.phase, 'fin')
  assert.ok(s.cuts.every((c) => c.state === 'sinServir'))
  assert.equal(phaseRemaining(s), 0)
})

test('mismas entradas y semilla producen exactamente el mismo resultado', () => {
  function scripted() {
    const s = createAsado({ seed: 7, carbonSeco: true })
    let k = 0
    advance(s, 120, (st) => {
      k++
      if (st.phase === 'fuego' && k % 37 === 0) tapFire(st)
      if (st.phase === 'parrilla' && k % 23 === 0) {
        const c = st.cuts.find((x) => x.state === 'parrilla' && x.p > 0.5)
        if (c) tapCut(st, c.id)
      }
      if (st.lois.active && st.lois.progress > 0.7) tapLois(st)
    })
    return s.result
  }
  assert.deepEqual(scripted(), scripted())
})

test('el payload de onFinish respeta el contrato y sobrevive a normalizeResult', () => {
  const s = playPerfect({ carbonSeco: true })
  const payload = toFinishPayload(s.result)
  assert.deepEqual(Object.keys(payload).sort(), ['elapsed', 'flags', 'medal', 'stars'])
  assert.deepEqual(Object.keys(payload.flags).sort(), ['asadoAPunto', 'cortesPerfectos'])
  assert.ok([1, 2, 3].includes(payload.stars))
  assert.equal(typeof payload.flags.asadoAPunto, 'boolean')
  assert.deepEqual(normalizeResult(payload), payload)
})

// ---------------------------------------------------------------------------
// Vista (cap2-asado.mjs) con un DOM falso mínimo: montaje, controles,
// partida completa hasta onFinish y limpieza total en destroy().
// ---------------------------------------------------------------------------
import { mountChapter } from '../dist/saga/cap2-asado.mjs'
import { createCastHelper } from '../dist/saga/elenco.mjs'
import { GESTOS, reaccion } from '../dist/saga/cap2-asador.mjs'

function makeFakeDom({ width = 1280, height = 720, reduceMotion = false, imagenes = false } = {}) {
  const listeners = new Set()
  const rafs = new Map()
  const cancelled = []
  let rafSeq = 0
  function addL(node, type, fn, opts = {}) {
    const rec = { node, type, fn }
    listeners.add(rec)
    opts?.signal?.addEventListener('abort', () => listeners.delete(rec))
  }
  function fire(node, type, ev = {}) {
    for (const r of [...listeners]) {
      if (r.node === node && r.type === type) r.fn({ preventDefault() {}, button: 0, detail: 1, target: node, ...ev })
    }
  }
  const ctx = new Proxy({}, {
    get(t, k) {
      if (k in t) return t[k]
      if (String(k).startsWith('create')) return () => ({ addColorStop() {} })
      if (k === 'measureText') return () => ({ width: 10 })
      return () => {}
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
      rafSeq++
      rafs.set(rafSeq, cb)
      return rafSeq
    },
    cancelAnimationFrame(id) {
      cancelled.push(id)
      rafs.delete(id)
    },
    addEventListener(type, fn, opts) {
      addL(win, type, fn, opts)
    },
  }
  // Imágenes ya cargadas: la vista dibuja los sprites en lugar del óvalo de reemplazo.
  if (imagenes) win.Image = class { complete = true; naturalWidth = 400; naturalHeight = 400 }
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
        toggle: (c, f) => {
          const on = f === undefined ? !s.has(c) : Boolean(f)
          if (on) s.add(c)
          else s.delete(c)
          return on
        },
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
        if (typeof n === 'string') { this._text += n; continue }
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
    focus() {}
    getContext() { return ctx }
  }
  const doc = {
    hidden: false,
    defaultView: win,
    createElement: (t) => new FakeNode(t),
    createTextNode: (t) => { const n = new FakeNode('#text'); n._text = String(t); return n },
    addEventListener(type, fn, opts) { addL(doc, type, fn, opts) },
  }
  const container = new FakeNode('div')
  let time = 0
  function frames(seconds, stepMs = 16) {
    const n = Math.ceil((seconds * 1000) / stepMs)
    for (let i = 0; i < n; i++) {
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
  const byAct = (act) => find((n) => n.attrs?.['data-act'] === act)
  return { doc, win, container, listeners, rafs, cancelled, fire, frames, find, byAct }
}

function makeAudioSpy() {
  const calls = []
  let muted = false
  const rec = (name) => (...args) => calls.push([name, ...args])
  return {
    calls,
    count: (name) => calls.filter((c) => c[0] === name).length,
    unlock: rec('unlock'), sizzle: rec('sizzle'), pick: rec('pick'), loisBark: rec('loisBark'),
    ui: rec('ui'), fanfare: rec('fanfare'),
    toggleMute() { muted = !muted; calls.push(['toggleMute', muted]); return muted },
    isMuted: () => muted,
  }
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

test('vista: monta HUD con volver y silencio, intro con Lale y destroy() deja todo limpio', () => {
  const { dom, audio, handle, exits } = mountFake({ carbonSeco: true })
  assert.equal(dom.container.children.length, 1)
  const lale = dom.find((n) => n.tagName === 'IMG' && /^Lale/.test(n.attrs.alt || ''))
  assert.match(lale?.attrs.src || '', /props\/cap2\/asador\/retrato\.webp/, 'falta la cara de Lale')
  assert.equal(dom.find((n) => /personajes\/lale\//.test(n.attrs.src || '')), null, 'el capítulo muestra una sola cara de Lale')
  assert.ok(dom.find((n) => n.tagName === 'IMG' && /props\/cap2\/asador\/zelois-retrato\.webp/.test(n.attrs.src || '')), 'falta retrato HD-2D de zelois')
  assert.ok(dom.find((n) => n.tagName === 'IMG' && /props\/cap2\/asador\/cepi-retrato\.webp/.test(n.attrs.src || '')), 'falta retrato HD-2D de cepi')
  assert.ok(dom.find((n) => n.tagName === 'IMG' && /personajes\/lois\//.test(n.attrs.src || '')), 'falta sprite de lois')
  assert.match(dom.container.textContent, /carbón seco/i)
  assert.ok(dom.byAct('start'), 'falta botón de inicio')

  const back = dom.byAct('back')
  assert.match(back.attrs['aria-label'], /Volver/)
  dom.fire(back, 'click', { detail: 0 })
  assert.equal(exits(), 1)

  const mute = dom.byAct('mute')
  assert.equal(mute.attrs['aria-pressed'], 'false')
  dom.fire(mute, 'click')
  assert.equal(audio.count('toggleMute'), 1)
  assert.equal(mute.attrs['aria-pressed'], 'true')

  assert.ok(dom.listeners.size > 0)
  assert.equal(dom.rafs.size, 1)
  dom.frames(0.5)
  handle.destroy()
  assert.equal(dom.listeners.size, 0, 'quedaron listeners colgados')
  assert.equal(dom.rafs.size, 0, 'quedó un requestAnimationFrame pendiente')
  assert.ok(dom.cancelled.length >= 1)
  assert.equal(dom.container.children.length, 0, 'quedó DOM en el container')
  assert.doesNotThrow(() => handle.destroy())
})

test('vista: abanicar y tocar cortes usa los cues de audio; los cortes son botones accesibles', () => {
  const { dom, audio, handle } = mountFake()
  dom.fire(dom.byAct('start'), 'click')
  assert.equal(audio.count('unlock'), 1)
  const uiBefore = audio.count('ui')
  dom.fire(dom.byAct('fan'), 'pointerdown')
  dom.fire(dom.byAct('firezone'), 'pointerdown')
  assert.equal(audio.count('ui'), uiBefore + 2)
  // un click de mouse posterior al pointerdown no duplica el abanicado
  dom.fire(dom.byAct('fan'), 'click', { detail: 1 })
  assert.equal(audio.count('ui'), uiBefore + 2)

  dom.frames(FIRE.duration + GRILL.transition + 0.4)
  const chorizo = dom.byAct('cut-chorizo')
  assert.equal(chorizo.hidden, false)
  assert.equal(chorizo.disabled, false)
  assert.match(chorizo.attrs['aria-label'], /Chorizo/)
  assert.ok(audio.count('sizzle') >= 1)
  const uiNow = audio.count('ui')
  dom.fire(chorizo, 'pointerdown')
  assert.equal(audio.count('ui'), uiNow + 1, 'tocar temprano debe dar feedback')
  handle.destroy()
  assert.equal(dom.listeners.size, 0)
})

test('vista: el corte se sigue viendo después de darlo vuelta', () => {
  const { dom, audio, handle } = mountFake({}, { imagenes: true })
  const dibujados = []
  const ctx = dom.find((n) => n.tagName === 'CANVAS').getContext('2d')
  ctx.drawImage = (img) => dibujados.push(String(img.src))
  const seVe = () => {
    dibujados.length = 0
    dom.frames(0.1)
    return dibujados.some((src) => src.includes('chorizo_'))
  }
  dom.fire(dom.byAct('start'), 'click')
  dom.frames(FIRE.duration + GRILL.transition + 1)
  assert.equal(seVe(), true, 'antes de darlo vuelta')

  const pickAntes = audio.count('pick')
  for (let i = 0; i < 100 && audio.count('pick') === pickAntes; i++) {
    dom.frames(0.1)
    dom.fire(dom.byAct('cut-chorizo'), 'pointerdown')
  }
  assert.equal(audio.count('pick'), pickAntes + 1, 'el corte tiene que darse vuelta')
  assert.equal(seVe(), true, 'durante el giro')
  dom.frames(1)
  assert.equal(seVe(), true, 'un segundo después de darlo vuelta')
  handle.destroy()
})

// Gesto que está haciendo el asador.
function poseAsador(dom) {
  const asador = dom.find((n) => n._cls?.has('c2-asador'))
  assert.ok(asador, 'falta el asador en su parrilla')
  const dibujo = dom.find((n) => n._cls?.has('anima'), asador)
  return Object.keys(GESTOS).find((g) => GESTOS[g] === dibujo.attrs['data-anima'])
}

test('vista: el asador está atrás de la mesada y no molesta al jugar', () => {
  const { dom, handle } = mountFake()
  const asador = dom.find((n) => n._cls?.has('c2-asador'))
  assert.ok(asador, 'falta el asador en su parrilla')
  assert.equal(asador.attrs['aria-hidden'], 'true')
  const orden = asador.parent.children
  assert.ok(orden.indexOf(asador) < orden.findIndex((n) => n.tagName === 'CANVAS'), 'va detrás de la carne y las brasas')
  assert.match(dom.find((n) => n.tagName === 'STYLE').textContent, /\.c2-asador\{[^}]*pointer-events:none/)
  dom.fire(dom.byAct('start'), 'click')
  dom.frames(1)
  assert.equal(poseAsador(dom), 'mira')
  handle.destroy()
})

test('vista: el asador da vuelta la carne cuando la da vuelta el jugador', () => {
  const { dom, audio, handle } = mountFake()
  dom.fire(dom.byAct('start'), 'click')
  dom.frames(FIRE.duration + GRILL.transition + 1)
  const antes = audio.count('pick')
  for (let i = 0; i < 100 && audio.count('pick') === antes; i++) {
    dom.frames(0.1)
    dom.fire(dom.byAct('cut-chorizo'), 'pointerdown')
  }
  dom.frames(0.05)
  assert.equal(poseAsador(dom), 'vuelta')
  dom.frames(1.5)
  assert.notEqual(poseAsador(dom), 'vuelta', 'después vuelve a mirar')
  handle.destroy()
})

test('vista: el asador abanica cuando abanica el jugador y echa a Lois cuando se asoma', () => {
  const { dom, handle } = mountFake()
  dom.fire(dom.byAct('start'), 'click')
  dom.frames(0.6)
  dom.fire(dom.byAct('fan'), 'pointerdown')
  dom.frames(0.05)
  assert.equal(poseAsador(dom), 'apantalla')
  dom.frames(2)
  assert.equal(poseAsador(dom), 'mira')
  const vistas = new Set()
  for (let i = 0; i < 600 && !vistas.has('echa'); i++) { dom.frames(0.1); if (!dom.byAct('lois').hidden) vistas.add(poseAsador(dom)) }
  assert.ok(vistas.has('echa'), 'no echó a Lois')
  handle.destroy()
})

test('vista: el asador se asusta, se lamenta y empieza tranquilo en «Otra vuelta»', () => {
  const { dom, handle } = mountFake()
  dom.fire(dom.byAct('start'), 'click')
  const vistas = new Set()
  while (!dom.byAct('again')) {
    dom.frames(0.1)
    vistas.add(poseAsador(dom))
  }
  assert.ok(vistas.has('panico'), 'no se asustó aunque Lois robó')
  assert.ok(vistas.has('quemado'), 'no se lamentó aunque se quemó un corte')
  dom.fire(dom.byAct('again'), 'click')
  dom.frames(0.5)
  assert.equal(poseAsador(dom), 'mira')
  handle.destroy()
})

test('el asador festeja lo que sale a punto y llama a la mesa si ganó', () => {
  assert.equal(reaccion({ type: 'serve', perfect: true }), 'aplauso')
  assert.equal(reaccion({ type: 'serve', perfect: false }), 'prueba')
  assert.equal(reaccion({ type: 'lois-steal' }), 'panico')
  assert.equal(reaccion({ type: 'finish', result: { stars: 3 } }), 'llama')
  assert.equal(reaccion({ type: 'finish', result: { stars: 1 } }), 'quemado')
  assert.equal(reaccion({ type: 'say' }), '')
})

test('vista: con cuadros de 250 ms el reloj corre a la velocidad real', () => {
  const { dom, handle } = mountFake()
  dom.fire(dom.byAct('start'), 'click')
  dom.frames(4, 250)
  const quedan = Number(dom.find((n) => n._cls?.has('c2-clock')).textContent.match(/\d+/)[0])
  assert.ok(Math.abs(FIRE.duration - 4 - quedan) <= 1, `pasaron 4 s y quedan ${quedan} de ${FIRE.duration}`)
  handle.destroy()
})

test('vista: Lois se asoma, sale corriendo si lo espantan y se escapa con el botín si roba', () => {
  const visto = (dom) => {
    const btn = dom.byAct('lois')
    if (btn.hidden) return ''
    const dibujos = btn.children.filter((n) => n._cls?.has('anima') && !n.hidden)
    assert.equal(dibujos.length, 1, 'tiene que verse un solo dibujo de Lois')
    return dibujos[0].attrs['data-anima'].replace('lois-', '')
  }
  for (const [espantar, salida] of [[true, 'corre'], [false, 'roba']]) {
    const { dom, handle } = mountFake()
    dom.fire(dom.byAct('start'), 'click')
    for (let i = 0; i < 600 && !visto(dom); i++) dom.frames(0.1)
    assert.equal(visto(dom), 'asoma')
    if (espantar) dom.fire(dom.byAct('lois'), 'pointerdown')
    for (let i = 0; i < 200 && visto(dom) === 'asoma'; i++) dom.frames(0.05)
    assert.equal(visto(dom), salida)
    dom.frames(1)
    assert.equal(visto(dom), '', 'después se va')
    handle.destroy()
  }
})

test('vista: si Lois comió primero, la tarjeta final lo muestra relamiéndose', () => {
  const { dom, handle } = mountFake()
  dom.fire(dom.byAct('start'), 'click')
  while (!dom.byAct('again')) dom.frames(0.1)
  const tarjeta = dom.find((n) => n._cls?.has('c2-card'))
  assert.match(tarjeta.textContent, /Lois comió primero/)
  assert.match(dom.find((n) => n.tagName === 'IMG', tarjeta).attrs.src, /lois\/relame\.webp/)
  handle.destroy()
})

test('el dibujo de arranque y el retrato del asador existen y son livianos', () => {
  for (const n of ['idle', 'retrato']) {
    const b = fs.readFileSync(path.join(CAP2_PROPS_DIR, 'asador', `${n}.webp`))
    assert.equal(b.toString('latin1', 0, 4) + b.toString('latin1', 8, 12), 'RIFFWEBP', n)
    assert.ok(b.length < 40 * 1024, `${n} pesa ${b.length}`)
  }
})

test('vista: una partida completa termina, festeja y onFinish recibe el payload del contrato una sola vez', () => {
  const { dom, audio, finished, handle } = mountFake()
  dom.fire(dom.byAct('start'), 'click')
  dom.frames(60)
  assert.ok(audio.count('loisBark') >= 1, 'Lois debería haber ladrado')
  assert.equal(audio.count('fanfare'), 1)
  const seguir = dom.byAct('seguir')
  assert.ok(seguir, 'falta el botón ¡Seguir! del cierre')
  assert.equal(finished.length, 0, 'onFinish espera al festejo')
  dom.fire(seguir, 'click')
  dom.fire(seguir, 'click')
  assert.equal(finished.length, 1)
  const r = finished[0]
  assert.deepEqual(Object.keys(r).sort(), ['elapsed', 'flags', 'medal', 'stars'])
  assert.ok([1, 2, 3].includes(r.stars))
  assert.equal(typeof r.medal, 'string')
  assert.ok(r.elapsed > 0)
  assert.equal(r.flags.asadoAPunto, false)
  assert.equal(typeof r.flags.cortesPerfectos, 'number')
  assert.deepEqual(normalizeResult(r), r)

  // «Otra vuelta» reinicia sin volver a reportar
  dom.fire(dom.byAct('again'), 'click')
  dom.frames(1)
  assert.equal(finished.length, 1)
  handle.destroy()
  assert.equal(dom.listeners.size, 0)
  assert.equal(dom.container.children.length, 0)
})

test('vista: el resultado se guarda al terminar cada ronda, aunque se salga sin «¡Seguir!»', () => {
  const { dom, finished, saved, handle, exits } = mountFake()
  dom.fire(dom.byAct('start'), 'click')
  dom.frames(60)
  assert.equal(saved.length, 1, 'la primera ronda ya quedó guardada')
  assert.deepEqual(normalizeResult(saved[0]), saved[0])
  dom.fire(dom.byAct('again'), 'click')
  dom.frames(1)
  assert.equal(saved.length, 1, 'pedir otra vuelta no guarda nada nuevo')
  dom.frames(60)
  assert.equal(saved.length, 2)
  dom.fire(dom.byAct('back'), 'click')
  assert.equal(exits(), 1)
  assert.equal(saved.length, 2)
  assert.equal(finished.length, 0)
  handle.destroy()
})

test('vista: respeta prefers-reduced-motion, reserva la esquina «Privado» y sirve en 844×390', () => {
  const { dom, handle } = mountFake({}, { width: 844, height: 390, reduceMotion: true })
  const root = dom.container.children[0]
  assert.ok(root.classList.contains('c2--rm'), 'falta la clase de movimiento reducido')
  const css = dom.find((n) => n.tagName === 'STYLE').textContent
  assert.match(css, /prefers-reduced-motion:\s*reduce/)
  assert.match(css, /\.c2-icon\{width:48px;height:48px/)

  dom.fire(dom.byAct('start'), 'click')
  dom.frames(FIRE.duration + GRILL.transition + 0.4)
  const px = (v) => parseFloat(String(v || '0'))
  // Cepi y Lois (lo único que vive del lado derecho abajo) quedan por encima de los 56 px reservados
  assert.ok(px(dom.find((n) => n._cls?.has('c2-cepi')).style.bottom) >= 56)
  assert.ok(px(dom.byAct('lois').style.bottom) >= 56)
  // el medidor se mide sobre la escena, no sobre la pantalla: en celular, la pantalla de Lale (desde el 64 % del ancho) no lo tapa
  const medidor = css.match(/\.c2-meter-wrap\{[^}]*left:([\d.]+)%[^}]*width:min\(420px,([\d.]+)%\)/)
  assert.ok(medidor && +medidor[1] + medidor[2] / 2 <= 63, 'Lale tapa el medidor de brasas')
  // botones táctiles de los cortes y del abanico >= 44 px
  for (const c of CUTS) {
    const b = dom.byAct(`cut-${c.id}`)
    assert.ok(px(b.style.width) >= 44 && px(b.style.height) >= 44, `${c.id} chico`)
    assert.ok(px(b.style.left) + px(b.style.width) <= 844 - 165 || px(b.style.top) + px(b.style.height) <= 390 - 56, `${c.id} pisa la esquina reservada`)
  }
  const fan = dom.byAct('fan')
  assert.ok(px(fan.style.width) >= 44)
  assert.ok(px(fan.style.left) + px(fan.style.width) <= 844 - 165, 'el abanico pisa la esquina reservada')
  handle.destroy()
  assert.equal(dom.listeners.size, 0)
})

test('los 11 props Pixar AAA de Cap. 2 existen en dist/saga/props/cap2 y son WebP válidos (< 40 KB)', () => {
  const names = [
    'chorizo_raw', 'chorizo_cooked',
    'vacio_raw', 'vacio_cooked',
    'tira_raw', 'tira_cooked',
    'provoleta_raw', 'provoleta_cooked',
    'abanico', 'pinzas', 'lois_peek',
  ]
  for (const name of names) {
    const full = path.join(CAP2_PROPS_DIR, `${name}.webp`)
    assert.ok(fs.existsSync(full), `Falta prop AAA: ${name}.webp`)
    const buf = fs.readFileSync(full)
    assert.ok(buf.length > 400 && buf.length < 40 * 1024, `Peso fuera de rango en ${name}.webp: ${buf.length}`)
    assert.equal(buf.subarray(0, 4).toString('ascii'), 'RIFF')
    assert.equal(buf.subarray(8, 12).toString('ascii'), 'WEBP')
  }
})
