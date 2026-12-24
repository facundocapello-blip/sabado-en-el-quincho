/**
 * Cap. 4 · «¡Quilombo con las mellis!» — reglas puras y determinísticas.
 *
 * Sin DOM, sin timers, sin Math.random: todo avanza con step(state, dt)
 * y las acciones del jugador (tapTwin / tapShare / tapCarne / tapContext).
 * La vista (cap4-mellis.mjs) solo dibuja el estado y consume drainEvents().
 *
 * 40 s de almuerzo con Ema y Valen en sus sillitas:
 *  - hambre → cucharada avioncito
 *  - vaso   → tambalea, vuela en arco y hay que atajarlo antes del piso
 *  - pelea  → «¡Hay que compartir!» y beso mirando al techo
 *  - carne  → Luisa acerca el tenedor; si llega, Kichi se pone cabrón
 *  - tocar cuando nadie pide nada: una vez se perdona; al insistir se tientan de risa
 */
import { computeStars } from './contrato.mjs'

export const TWINS = Object.freeze(['ema', 'valen'])

export const RULES = Object.freeze({
  duration: 40,
  lastSpawn: 37,
  hambreWindow: 4.2,
  vasoWobble: 0.7,
  vasoFlight: 1.75,
  peleaWindow: 4.6,
  carneApproach: 3.6,
  mesaListaWindow: 1.12,
  // Duración de las reacciones (la melli queda ocupada mientras tanto)
  comiendo: 0.95,
  atajado: 0.55,
  beso: 1.6,
  lloriqueo: 0.9,
  // Tocar de más: dos toques dentro de `insistir` segundos las tientan `risa` segundos
  insistir: 2.5,
  risa: 1.2,
})

export const CALMA = Object.freeze({
  start: 55,
  startMesaLista: 78,
  drain: 1.1,
  drainNeed: 2.6,
  mesaListaDrain: 0.7,
  felizPromedio: 55,
  felizMinimo: 35,
})

export const HUMOR = Object.freeze({
  start: 18,
  startMesaLista: 6,
  fruncido: 35,
  cabron: 70,
  relax: 0.35,
  carne: 38,
  pelea: 14,
  vaso: 10,
  hambre: 8,
  tentadas: 9,
  frenar: -7,
  beso: -12,
})

export const HUMOR_LABEL = Object.freeze({ calmo: 'Calmo', fruncido: 'Fruncido', cabron: '¡CABRÓN!' })

export const LINES = Object.freeze({
  meryArranque: '¡Ojo el vasito de agua!',
  meryBeso: '¡Respirá, Kichi! ¡Mirá el beso al techo!',
  meryAtajada: '¡Qué atajada!',
  mamiCarne: 'Tomá un pedacito chiquito de carne, mi amor...',
  mamiFrenada: '¡Ay Kichi, si es re tiernito!',
  kichiArranque: 'Quietas en la sillita, por favor',
  kichiCarne: '¡Mami, no les des carne que no pueden!',
  kichiFrenada: '¡Eso! Carne todavía no',
  kichiFruncido: '¡Quédense quietas en la sillita!',
  kichiCabron: '¡Así no se puede almorzar!',
  kichiBeso: 'Bueno... ese beso me pudo',
  valenPelea: '¡Ese es mío!',
})

// Guion del almuerzo. `who`: 0/1 se resuelven a melli con la semilla (a y b).
const GUION = Object.freeze([
  { at: 1.0, kind: 'hambre', who: 0 },
  { at: 3.4, kind: 'vaso', who: 1 },
  { at: 6.6, kind: 'pelea' },
  { at: 10.0, kind: 'carne', who: 0 },
  { at: 11.6, kind: 'hambre', who: 1 },
  { at: 14.2, kind: 'vaso', who: 0 },
  { at: 16.4, kind: 'carne', who: 1 },
  { at: 17.2, kind: 'hambre', who: 0 },
  { at: 20.2, kind: 'pelea' },
  { at: 23.4, kind: 'vaso', who: 1 },
  { at: 24.3, kind: 'vaso', who: 0 },
  { at: 26.8, kind: 'carne', who: 1 },
  { at: 27.4, kind: 'hambre', who: 0 },
  { at: 28.4, kind: 'hambre', who: 1 },
  { at: 31.0, kind: 'pelea' },
  { at: 33.6, kind: 'carne', who: 0 },
  { at: 34.2, kind: 'vaso', who: 1 },
  { at: 35.4, kind: 'hambre', who: 0 },
])

const GRADE_POINTS = Object.freeze({ perfecto: 100, bien: 75, perdido: 0 })

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const round1 = (v) => Math.round(v * 10) / 10

function rngNext(s) {
  // mulberry32 sobre s.seed (determinístico y serializable)
  s.seed = (s.seed + 0x6d2b79f5) >>> 0
  let t = s.seed
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

function emit(s, ev) {
  s.events.push({ ...ev, t: round1(s.t) })
  return ev
}

function say(s, who, text) {
  return emit(s, { type: 'say', who, text })
}

export function humorZone(h) {
  if (h >= HUMOR.cabron) return 'cabron'
  if (h >= HUMOR.fruncido) return 'fruncido'
  return 'calmo'
}

// ---------- Geometría normalizada (0..1 del lienzo 16:9) ----------
const VASO_ARC = Object.freeze({
  ema: Object.freeze({ x0: 0.34, x1: 0.485 }),
  valen: Object.freeze({ x0: 0.66, x1: 0.8 }),
})
export const VASO_FLOOR_NY = 0.91

/** Parábola real del vaso: sale de la bandeja (p=0) y toca la baldosa (p=1). */
export function vasoArc(twin, p) {
  const a = VASO_ARC[twin] || VASO_ARC.ema
  const u = clamp(Number(p) || 0, 0, 1)
  return {
    nx: a.x0 + (a.x1 - a.x0) * u,
    ny: 0.63 + (VASO_FLOOR_NY - 0.63) * u - 4 * 0.4 * u * (1 - u),
  }
}

/** Recorrido del tenedor: directo a Ema, o por abajo «a escondidas» hasta Valen. */
export function carnePath(twin, p) {
  const u = clamp(Number(p) || 0, 0, 1)
  const a = { x: 0.2, y: 0.6 }
  const b = twin === 'valen' ? { x: 0.6, y: 0.64 } : { x: 0.295, y: 0.63 }
  const c = twin === 'valen' ? { x: 0.43, y: 0.85 } : { x: 0.24, y: 0.69 }
  const k = 1 - u
  return {
    nx: k * k * a.x + 2 * k * u * c.x + u * u * b.x,
    ny: k * k * a.y + 2 * k * u * c.y + u * u * b.y,
  }
}

// ---------- Estado ----------
function makeTwin(id, calma) {
  return { id, calma, state: 'quieta', age: 0, dur: 0 }
}

export function createMellis({ mesaLista = false, seed = 2026 } = {}) {
  const lista = mesaLista === true
  const s = {
    mesaLista: lista,
    seed: seed >>> 0,
    phase: 'juego',
    t: 0,
    twins: {
      ema: makeTwin('ema', lista ? CALMA.startMesaLista : CALMA.start),
      valen: makeTwin('valen', lista ? CALMA.startMesaLista : CALMA.start),
    },
    pelea: { active: false, age: 0, dur: 0 },
    carne: { active: false, age: 0, dur: 0, progress: 0, twin: null },
    humor: lista ? HUMOR.startMesaLista : HUMOR.start,
    humorMax: 0,
    zone: 'calmo',
    combo: 0,
    bestCombo: 0,
    grades: { hambre: [], vaso: [], pelea: [], carne: [], tentadas: [] },
    risa: 0,
    deMasAt: -Infinity,
    besos: 0,
    queue: [],
    events: [],
    result: null,
  }
  s.humorMax = s.humor
  s.zone = humorZone(s.humor)
  const flip = rngNext(s) < 0.5 ? 0 : 1
  s.queue = GUION.map((g, i) => ({
    kind: g.kind,
    at: round1(g.at + (i === 0 ? 0 : (rngNext(s) - 0.5) * 0.6)),
    twin: g.who === undefined ? null : TWINS[(g.who + flip) % 2],
  }))
  say(s, 'mery', LINES.meryArranque)
  say(s, 'kichi', LINES.kichiArranque)
  return s
}

export function drainEvents(s) {
  const out = s.events
  s.events = []
  return out
}

export function remaining(s) {
  return s.phase === 'fin' ? 0 : Math.max(0, RULES.duration - s.t)
}

/** Urgencia 0..1 de lo que le pasa a una melli (1 = se pierde ya). */
export function urgency(s, id) {
  const tw = s.twins[id]
  return tw && tw.dur > 0 ? clamp(tw.age / tw.dur, 0, 1) : 0
}

function setTwin(tw, state, dur = 0) {
  tw.state = state
  tw.age = 0
  tw.dur = dur
}

function addCalma(tw, v) {
  tw.calma = clamp(tw.calma + v, 0, 100)
}

function addHumor(s, v) {
  s.humor = clamp(s.humor + v, 0, 100)
  s.humorMax = Math.max(s.humorMax, s.humor)
  const z = humorZone(s.humor)
  if (z === s.zone) return
  const rank = { calmo: 0, fruncido: 1, cabron: 2 }
  const up = rank[z] > rank[s.zone]
  s.zone = z
  emit(s, { type: 'humor', zone: z, up })
  if (up) say(s, 'kichi', z === 'cabron' ? LINES.kichiCabron : LINES.kichiFruncido)
}

function score(s, kind, grade) {
  s.grades[kind].push(grade)
  if (grade === 'perdido') s.combo = 0
  else {
    s.combo++
    s.bestCombo = Math.max(s.bestCombo, s.combo)
    if (s.combo >= 3 && s.combo % 3 === 0) emit(s, { type: 'combo', combo: s.combo })
  }
}

// ---------- Director: reparte el guion sin pisar a una melli ocupada ----------
function runQueue(s) {
  const k = s.mesaLista ? RULES.mesaListaWindow : 1
  const blocked = new Set()
  if (s.pelea.active) TWINS.forEach((id) => blocked.add(id))
  const rest = []
  for (const q of s.queue) {
    if (q.at > s.t) {
      rest.push(q)
      continue
    }
    if (s.t > RULES.lastSpawn) continue
    if (q.kind === 'carne') {
      if (s.carne.active) {
        rest.push(q)
        continue
      }
      Object.assign(s.carne, { active: true, age: 0, dur: RULES.carneApproach * k, progress: 0, twin: q.twin })
      emit(s, { type: 'carne-in', twin: q.twin })
      say(s, 'mami', LINES.mamiCarne)
      continue
    }
    if (q.kind === 'pelea') {
      const free = TWINS.every((id) => !blocked.has(id) && s.twins[id].state === 'quieta')
      if (!free) {
        // La pelea pendiente retiene a las dos: nada nuevo se le cuela antes
        TWINS.forEach((id) => blocked.add(id))
        rest.push(q)
        continue
      }
      TWINS.forEach((id) => {
        setTwin(s.twins[id], 'pelea')
        blocked.add(id)
      })
      Object.assign(s.pelea, { active: true, age: 0, dur: RULES.peleaWindow * k })
      s.risa = 0
      emit(s, { type: 'pelea-in' })
      continue
    }
    const tw = s.twins[q.twin]
    if (blocked.has(q.twin) || tw.state !== 'quieta') {
      blocked.add(q.twin)
      rest.push(q)
      continue
    }
    blocked.add(q.twin)
    if (q.kind === 'hambre') {
      setTwin(tw, 'hambre', RULES.hambreWindow * k)
      emit(s, { type: 'hambre-in', twin: q.twin })
    } else {
      setTwin(tw, 'tambalea', RULES.vasoWobble)
      emit(s, { type: 'vaso-in', twin: q.twin })
    }
  }
  s.queue = rest
}

function stepTwin(s, tw, dt) {
  const needy = tw.state === 'hambre' || tw.state === 'pelea'
  addCalma(tw, -(needy ? CALMA.drainNeed : CALMA.drain) * (s.mesaLista ? CALMA.mesaListaDrain : 1) * dt)
  if (tw.state === 'quieta') return
  tw.age += dt
  if (tw.dur <= 0 || tw.age < tw.dur) return
  const extra = tw.age - tw.dur
  if (tw.state === 'hambre') {
    score(s, 'hambre', 'perdido')
    addCalma(tw, -14)
    setTwin(tw, 'lloriquea', RULES.lloriqueo)
    emit(s, { type: 'hambre-miss', twin: tw.id })
    addHumor(s, HUMOR.hambre)
  } else if (tw.state === 'tambalea') {
    setTwin(tw, 'vuela', RULES.vasoFlight * (s.mesaLista ? RULES.mesaListaWindow : 1))
    tw.age = extra
    emit(s, { type: 'vaso-vuela', twin: tw.id })
  } else if (tw.state === 'vuela') {
    score(s, 'vaso', 'perdido')
    addCalma(tw, -8)
    setTwin(tw, 'lloriquea', RULES.lloriqueo)
    emit(s, { type: 'vaso-miss', twin: tw.id })
    addHumor(s, HUMOR.vaso)
  } else {
    setTwin(tw, 'quieta')
  }
}

/**
 * Avanza `dt` segundos. Un cuadro largo (equipo lento) se reparte en pasos de hasta 0,05 s
 * en lugar de recortarse, así el reloj del juego no se atrasa. Tope de 0,5 s: volver de una
 * suspensión no se come la partida.
 */
export function step(s, dt) {
  let falta = clamp(Number(dt) || 0, 0, 0.5)
  do {
    const d = Math.min(falta, 0.05)
    paso(s, d)
    falta -= d
  } while (falta > 1e-9 && s.phase !== 'fin')
  return s
}

function paso(s, d) {
  if (s.phase === 'fin') return
  s.t += d
  s.risa = Math.max(0, s.risa - d)

  for (const id of TWINS) stepTwin(s, s.twins[id], d)

  if (s.pelea.active) {
    s.pelea.age += d
    if (s.pelea.age >= s.pelea.dur) {
      s.pelea.active = false
      score(s, 'pelea', 'perdido')
      for (const id of TWINS) {
        addCalma(s.twins[id], -16)
        setTwin(s.twins[id], 'lloriquea', RULES.lloriqueo)
      }
      emit(s, { type: 'pelea-miss' })
      addHumor(s, HUMOR.pelea)
    }
  }

  if (s.carne.active) {
    s.carne.age += d
    s.carne.progress = clamp(s.carne.age / s.carne.dur, 0, 1)
    if (s.carne.progress >= 1) {
      const twin = s.carne.twin
      s.carne.active = false
      score(s, 'carne', 'perdido')
      emit(s, { type: 'carne-miss', twin })
      addHumor(s, HUMOR.carne)
      say(s, 'kichi', LINES.kichiCarne)
    }
  } else if (s.humor > 0) {
    addHumor(s, -HUMOR.relax * d)
  }

  runQueue(s)
  if (s.t >= RULES.duration - 1e-9) finish(s)
}

// ---------- Acciones ----------
/** Nadie pidió nada: el primer toque se perdona; insistir las tienta y cuenta como un pedido perdido. */
function deMas(s, id) {
  const insiste = s.t - s.deMasAt <= RULES.insistir
  s.combo = 0
  s.deMasAt = s.t
  if (!insiste) return emit(s, { type: 'de-mas', twin: id })
  s.risa = RULES.risa
  s.deMasAt += RULES.risa
  score(s, 'tentadas', 'perdido')
  addHumor(s, HUMOR.tentadas)
  return emit(s, { type: 'tentadas', twin: id })
}

/** Toque sobre una melli (o su vaso en el aire): resuelve lo que necesite. */
export function tapTwin(s, id) {
  if (s.phase === 'fin') return null
  const tw = s.twins[id]
  if (!tw || s.risa > 0) return null
  if (tw.state === 'hambre') {
    const grade = urgency(s, id) <= 0.5 ? 'perfecto' : 'bien'
    addCalma(tw, grade === 'perfecto' ? 20 : 14)
    setTwin(tw, 'comiendo', RULES.comiendo)
    const ev = emit(s, { type: 'cucharada', twin: id, grade })
    score(s, 'hambre', grade)
    return ev
  }
  if (tw.state === 'tambalea' || tw.state === 'vuela') {
    const air = tw.state === 'vuela'
    const p = air ? urgency(s, id) : 0
    const grade = air && p >= 0.2 && p <= 0.85 ? 'perfecto' : 'bien'
    addCalma(tw, grade === 'perfecto' ? 14 : 10)
    setTwin(tw, 'atajado', RULES.atajado)
    const ev = emit(s, { type: 'vaso-ok', twin: id, grade, p })
    score(s, 'vaso', grade)
    if (grade === 'perfecto') say(s, 'mery', LINES.meryAtajada)
    return ev
  }
  return tw.state === 'quieta' ? deMas(s, id) : null
}

/** «¡Hay que compartir!»: las dos miran al techo y tiran un beso. */
export function tapShare(s) {
  if (s.phase === 'fin' || !s.pelea.active) return null
  const grade = s.pelea.age / s.pelea.dur <= 0.5 ? 'perfecto' : 'bien'
  s.pelea.active = false
  s.besos++
  for (const id of TWINS) {
    addCalma(s.twins[id], grade === 'perfecto' ? 24 : 18)
    setTwin(s.twins[id], 'beso', RULES.beso)
  }
  const ev = emit(s, { type: 'beso', grade, besos: s.besos })
  score(s, 'pelea', grade)
  addHumor(s, HUMOR.beso)
  say(s, 'mery', LINES.meryBeso)
  say(s, 'kichi', LINES.kichiBeso)
  return ev
}

/** Frenar el tenedor de Luisa antes de que llegue a la bandeja. */
export function tapCarne(s) {
  if (s.phase === 'fin' || !s.carne.active) return null
  const grade = s.carne.progress <= 0.6 ? 'perfecto' : 'bien'
  const { twin, progress } = s.carne
  s.carne.active = false
  const ev = emit(s, { type: 'carne-ok', twin, grade, p: progress })
  score(s, 'carne', grade)
  addHumor(s, HUMOR.frenar)
  say(s, 'mami', LINES.mamiFrenada)
  say(s, 'kichi', LINES.kichiFrenada)
  return ev
}

/** Espacio: primero la carne (lo más grave), después «¡Hay que compartir!». */
export function tapContext(s) {
  return tapCarne(s) || tapShare(s)
}

// ---------- Cierre ----------
function finish(s) {
  s.phase = 'fin'
  s.pelea.active = false
  s.carne.active = false
  for (const id of TWINS) setTwin(s.twins[id], 'quieta')
  s.result = computeResult(s)
  emit(s, { type: 'finish', result: s.result })
}

const saved = (list) => list.filter((g) => g !== 'perdido').length

export function computeResult(s) {
  const all = Object.values(s.grades).flat()
  const atencion = all.length ? Math.round(all.reduce((a, g) => a + GRADE_POINTS[g], 0) / all.length) : 0
  const calmas = TWINS.map((id) => s.twins[id].calma)
  const calma = Math.round((calmas[0] + calmas[1]) / 2)
  const humorKichi = Math.round(s.humor)
  const total = Math.round(atencion * 0.65 + calma * 0.1 + (100 - humorKichi) * 0.25)
  const carneInterceptada = saved(s.grades.carne)
  const carnePerdida = s.grades.carne.length - carneInterceptada
  const mellisFelices = calma >= CALMA.felizPromedio && Math.min(...calmas) >= CALMA.felizMinimo
  let stars = computeStars(total, { two: 58, three: 85 })
  // Con Kichi en modo ¡CABRÓN! no hay tres estrellas
  if (humorZone(s.humor) === 'cabron') stars = Math.min(stars, 2)
  let medal = 'Almuerzo movidito'
  if (stars === 3) medal = 'Beso al techo'
  else if (humorZone(s.humor) === 'cabron') medal = 'Kichi, el más cabrón'
  else if (stars === 2) medal = carneInterceptada > 0 && carnePerdida === 0 ? 'Guardián de la sillita' : 'Quilombo controlado'
  return {
    stars,
    medal,
    elapsed: round1(s.t),
    flags: { mellisFelices, besosAlTecho: s.besos, carneInterceptada, humorKichi },
    score: { total, atencion, calma },
    stats: {
      bestCombo: s.bestCombo,
      humorMax: Math.round(s.humorMax),
      carneTotal: s.grades.carne.length,
      vasos: saved(s.grades.vaso),
      vasosTotal: s.grades.vaso.length,
      cucharadas: saved(s.grades.hambre),
      cucharadasTotal: s.grades.hambre.length,
      peleas: s.grades.pelea.length,
      tentadas: s.grades.tentadas.length,
    },
  }
}

/** Resultado listo para onFinish(...) del contrato (sin campos extra). */
export function toFinishPayload(result) {
  const f = result.flags
  return {
    stars: result.stars,
    medal: result.medal,
    elapsed: result.elapsed,
    flags: {
      mellisFelices: Boolean(f.mellisFelices),
      besosAlTecho: f.besosAlTecho | 0,
      carneInterceptada: f.carneInterceptada | 0,
      humorKichi: f.humorKichi | 0,
    },
  }
}
