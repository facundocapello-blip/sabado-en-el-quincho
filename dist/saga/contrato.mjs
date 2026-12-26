/**
 * Contrato común de capítulos y estado de sesión en memoria para
 * «Sábado en Garincito · Operación Asado».
 *
 * Restricciones globales:
 * - ESM nativo sin bundler ni dependencias externas.
 * - Sin cuentas ni persistencia obligatoria (estado 100% en memoria de sesión).
 * - Carga dinámica de capítulos (W1 importa W2..W5 sin colisiones de archivos).
 */

export const SAFE_HUD_MARGINS = Object.freeze({
  desktop: Object.freeze({ width: 1280, height: 720, bottomRightReserved: Object.freeze({ width: 165, height: 56 }) }),
  mobileLandscape: Object.freeze({ width: 844, height: 390, bottomRightReserved: Object.freeze({ width: 165, height: 56 }) }),
  minTouchTargetPx: 44,
})

export const CHAPTERS = Object.freeze([
  Object.freeze({
    id: 'cap1',
    number: 1,
    time: '10:30',
    title: '¡Falta el carbón!',
    subtitle: 'Cepi sale a rescatar las compras del sábado',
    modulePath: './cap1-compras.mjs',
    leadId: 'cepi',
    castIds: Object.freeze(['cepi', 'mami', 'lale']),
    targetSeconds: 40,
    mode: '2d',
  }),
  Object.freeze({
    id: 'cap2',
    number: 2,
    time: '11:45',
    title: 'Aplauso para el asador',
    subtitle: 'Lale domina el fuego y saca los cortes a punto',
    modulePath: './cap2-asado.mjs',
    leadId: 'lale',
    castIds: Object.freeze(['lale', 'zelois', 'cepi', 'lois']),
    targetSeconds: 45,
    mode: '2.5d',
  }),
  Object.freeze({
    id: 'cap3',
    number: 3,
    time: '12:30',
    title: 'Poner la mesa',
    subtitle: 'Platos, vasos y ensalada antes de que caiga todo',
    modulePath: './cap3-mesa.mjs',
    leadId: 'mami',
    castIds: Object.freeze(['mami', 'zelois', 'martu', 'mery']),
    targetSeconds: 40,
    mode: '2d',
  }),
  Object.freeze({
    id: 'cap4',
    number: 4,
    time: '13:00',
    title: '¡Quilombo con las mellis!',
    subtitle: 'Sillitas, cucharadas, Kichi cabrón y besos al techo',
    modulePath: './cap4-mellis.mjs',
    leadId: 'kichi',
    castIds: Object.freeze(['ema', 'valen', 'kichi', 'mami', 'mery']),
    targetSeconds: 40,
    mode: '2d',
  }),
  Object.freeze({
    id: 'cap5',
    number: 5,
    time: '13:30',
    title: '¡A la mesa!',
    subtitle: 'Facu lleva la tabla 3D esquivando a Lois y a Kichi',
    modulePath: '../juego.mjs',
    leadId: 'facu',
    castIds: Object.freeze(['facu', 'lois', 'kichi', 'zelois', 'mami']),
    targetSeconds: 45,
    mode: '3d',
  }),
  Object.freeze({
    id: 'cap6',
    number: 6,
    time: '15:30',
    title: '¿Quién lava los platos?',
    subtitle: 'Espuma, bacha y sobremesa en Garincito',
    modulePath: './cap6-platos.mjs',
    leadId: 'cepi',
    castIds: Object.freeze(['cepi', 'facu', 'lale', 'zelois', 'mami']),
    targetSeconds: 40,
    mode: '2d',
  }),
  Object.freeze({
    id: 'cap7',
    number: 7,
    time: '16:00',
    title: 'Los crayones de Martu',
    subtitle: 'Martu dibuja el sábado para la postal',
    modulePath: './cap7-dibujo.mjs',
    leadId: 'martu',
    castIds: Object.freeze(['martu', 'kichi', 'mery', 'lale', 'facu']),
    targetSeconds: 75,
    mode: '2d',
  }),
])

export const POSTAL_MODULE_PATH = './postal.mjs'

export function getChapterMeta(chapterId) {
  return CHAPTERS.find((c) => c.id === chapterId) || null
}

/**
 * Normaliza y valida el resultado que un capítulo entrega a onResult(...) y onFinish(...).
 */
export function normalizeResult(raw = {}) {
  const numStars = Number(raw.stars)
  const stars = Number.isFinite(numStars) ? Math.min(3, Math.max(1, Math.round(numStars))) : 1
  const numElapsed = Number(raw.elapsed)
  const elapsed = Number.isFinite(numElapsed) && numElapsed >= 0 ? Math.round(numElapsed * 10) / 10 : 0
  const medal = typeof raw.medal === 'string' && raw.medal.trim() ? raw.medal.trim() : 'Asado en marcha'
  const flags = raw.flags && typeof raw.flags === 'object' && !Array.isArray(raw.flags) ? { ...raw.flags } : {}
  return { stars, medal, elapsed, flags }
}

/**
 * Helper puro para convertir puntaje (0..100 o ratio 0..1) en 1|2|3 estrellas.
 */
export function computeStars(score, thresholds = { two: 60, three: 85 }) {
  const v = Number(score)
  if (!Number.isFinite(v)) return 1
  if (v >= thresholds.three) return 3
  if (v >= thresholds.two) return 2
  return 1
}

/**
 * Verifica que un módulo cargado respete el contrato obligatorio mountChapter.
 */
export function assertChapterModule(mod, label = 'chapter') {
  if (!mod || typeof mod.mountChapter !== 'function') {
    throw new TypeError(`El módulo "${label}" debe exportar mountChapter({ container, audio, cast, context, onResult, onFinish, onExit })`)
  }
  return mod
}

/**
 * Monta un capítulo garantizando resultados normalizados y un handle { destroy() } idempotente.
 * - onResult: una vez por ronda, apenas termina. Es lo que guarda las estrellas.
 * - onFinish: «¡Seguir!». Solo navega; si el capítulo no avisó antes con onResult, primero guarda.
 */
export function runChapterMount(mod, params) {
  assertChapterModule(mod, params?.chapterId || 'chapter')
  let destroyed = false
  let finished = false
  let reported = false
  const safeOnResult = (rawResult) => {
    if (destroyed || finished) return
    reported = true
    params.onResult?.(normalizeResult(rawResult))
  }
  const safeOnFinish = (rawResult) => {
    if (destroyed || finished) return
    if (!reported) safeOnResult(rawResult)
    finished = true
    params.onFinish?.(normalizeResult(rawResult))
  }
  const safeOnExit = () => {
    if (destroyed) return
    params.onExit?.()
  }
  const handle = mod.mountChapter({
    container: params.container,
    audio: params.audio,
    cast: params.cast,
    context: { ...(params.context || {}) },
    onResult: safeOnResult,
    onFinish: safeOnFinish,
    onExit: safeOnExit,
  })
  return {
    destroy() {
      if (destroyed) return
      destroyed = true
      if (handle && typeof handle.destroy === 'function') {
        handle.destroy()
      }
      if (params.container && typeof params.container.replaceChildren === 'function') {
        params.container.replaceChildren()
      }
    },
  }
}

/**
 * Cargador dinámico tolerante a capítulos aún no implementados en ramas paralelas.
 * Devuelve { ok: true, module } o { ok: false, pending: true, error }.
 */
export async function loadChapterModule(modulePath, importer = (p) => import(p)) {
  try {
    const mod = await importer(modulePath)
    if (typeof mod?.mountChapter !== 'function') {
      return { ok: false, pending: true, error: new Error(`Sin mountChapter en ${modulePath}`) }
    }
    return { ok: true, pending: false, module: mod }
  } catch (error) {
    return { ok: false, pending: true, error }
  }
}

/**
 * Estado de sesión en memoria de la campaña «Operación Asado».
 * Sin cuentas ni localStorage obligatorio: `guardado` ({ leer, guardar }) es opcional.
 */
export function createSession(guardado = null) {
  const results = new Map()
  const flags = {}
  let currentId = CHAPTERS[0].id

  function recordFinish(chapterId, rawResult) {
    const meta = getChapterMeta(chapterId)
    if (!meta) throw new RangeError(`Capítulo desconocido: ${chapterId}`)
    const clean = normalizeResult(rawResult)
    const prev = results.get(chapterId)
    // Una revancha peor no pisa lo ganado: ni estrellas, ni medalla, ni bonus para el capítulo siguiente.
    const improves = !prev || clean.stars >= prev.stars
    const best = prev
      ? {
          stars: Math.max(prev.stars, clean.stars),
          medal: improves ? clean.medal : prev.medal,
          elapsed: prev.elapsed > 0 && clean.elapsed > 0 ? Math.min(prev.elapsed, clean.elapsed) : clean.elapsed || prev.elapsed,
          flags: improves ? { ...prev.flags, ...clean.flags } : prev.flags,
          plays: prev.plays + 1,
        }
      : { ...clean, plays: 1 }
    results.set(chapterId, best)
    Object.assign(flags, best.flags)
    guardar()

    const idx = CHAPTERS.findIndex((c) => c.id === chapterId)
    if (idx >= 0 && idx + 1 < CHAPTERS.length) {
      currentId = CHAPTERS[idx + 1].id
    }
    return best
  }

  function getResult(chapterId) {
    const r = results.get(chapterId)
    return r ? { ...r, flags: { ...r.flags } } : null
  }

  function isCompleted(chapterId) {
    return results.has(chapterId)
  }

  function isUnlocked(chapterId, freeMode = false) {
    if (freeMode) return Boolean(getChapterMeta(chapterId))
    const idx = CHAPTERS.findIndex((c) => c.id === chapterId)
    if (idx < 0) return false
    if (idx === 0) return true
    return results.has(CHAPTERS[idx - 1].id)
  }

  function totalStars() {
    let sum = 0
    for (const r of results.values()) sum += r.stars
    return sum
  }

  function summary() {
    const completedCount = results.size
    return {
      currentId,
      completedCount,
      totalChapters: CHAPTERS.length,
      allCompleted: completedCount === CHAPTERS.length,
      totalStars: totalStars(),
      maxStars: CHAPTERS.length * 3,
      context: { ...flags },
      chapters: CHAPTERS.map((ch) => ({
        ...ch,
        completed: results.has(ch.id),
        result: getResult(ch.id),
      })),
    }
  }

  function reset() {
    results.clear()
    for (const k of Object.keys(flags)) delete flags[k]
    currentId = CHAPTERS[0].id
    guardar()
  }

  function guardar() {
    guardado?.guardar(Object.fromEntries(results))
  }

  // Lo guardado se revisa igual que un resultado nuevo: puede estar viejo o roto
  const previo = guardado?.leer()
  if (previo && typeof previo === 'object') {
    for (const ch of CHAPTERS) {
      const r = previo[ch.id]
      if (!r || typeof r !== 'object') continue
      results.set(ch.id, { ...normalizeResult(r), plays: Number(r.plays) || 1 })
      Object.assign(flags, results.get(ch.id).flags)
      currentId = CHAPTERS[Math.min(CHAPTERS.indexOf(ch) + 1, CHAPTERS.length - 1)].id
    }
  }

  return {
    chapters: CHAPTERS,
    recordFinish,
    getResult,
    isCompleted,
    isUnlocked,
    getContext: () => ({ ...flags }),
    getCurrentId: () => currentId,
    totalStars,
    summary,
    reset,
  }
}

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
}
