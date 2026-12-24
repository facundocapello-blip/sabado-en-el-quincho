/**
 * Cap. 7 · Los crayones de Martu. Reglas puras: figuras, trazos, parecido y resultado.
 * Adaptado de «Margot con crayones» (margoush-3d): se sigue la línea punteada y cuenta
 * cuánto de la línea se pintó y cuánto de lo pintado cayó sobre la línea.
 *
 * Coordenadas de la hoja: el dibujo cabe en [-1, 1] × [-1, 1].
 */
import { getChapterMeta } from './contrato.mjs'

export const DURATION = getChapterMeta('cap7').targetSeconds
export const TOLERANCE = 0.13 // qué tan cerca de la línea cuenta como «sobre la línea»
export const SHOW_TIME = 1.5 // festejo entre dibujos, con el reloj quieto
const MIN_STEP = 0.012

const arc = (cx, cy, rx, ry = rx, from = 0, to = 1, n = 32) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = (from + ((to - from) * i) / n) * Math.PI * 2 - Math.PI / 2
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]
  })

// Oreja caída: sale de arriba de la cabeza, da la vuelta y vuelve al costado
const OREJA = [[0.34, -0.44], [0.46, -0.56], [0.6, -0.6], [0.74, -0.55], [0.85, -0.42], [0.91, -0.24], [0.92, -0.04], [0.88, 0.14], [0.8, 0.26], [0.7, 0.28], [0.61, 0.2], [0.56, 0.08]]

/** De fácil a difícil. `pide` es quién lo pide en la mesa. */
export const DIBUJOS = Object.freeze([
  {
    id: 'pelota', nombre: 'la pelota', pide: 'kichi', frase: '¡Dibujame la pelota, Martu!',
    trazos: [arc(0, 0, 0.72)],
  },
  {
    id: 'sol', nombre: 'el sol', pide: 'mery', frase: '¿Me hacés un sol bien grande?',
    trazos: [
      arc(0, 0, 0.5),
      ...Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2
        return [[Math.cos(a) * 0.68, Math.sin(a) * 0.68], [Math.cos(a) * 0.96, Math.sin(a) * 0.96]]
      }),
    ],
  },
  {
    id: 'quincho', nombre: 'el quincho', pide: 'lale', frase: '¡Ahora el quincho, con la mesa y todo!',
    trazos: [
      [[-0.92, -0.08], [0, -0.82], [0.92, -0.08], [-0.92, -0.08]],
      [[-0.68, -0.08], [-0.68, 0.84]],
      [[0.68, -0.08], [0.68, 0.84]],
      [[-0.92, 0.84], [0.92, 0.84]],
      [[-0.3, 0.84], [-0.3, 0.4], [0.3, 0.4], [0.3, 0.84]],
    ],
  },
  {
    id: 'lois', nombre: 'a Lois', pide: 'facu', frase: '¡Y a Lois, que no se pierda la foto!',
    trazos: [
      arc(0, 0.08, 0.56, 0.66),
      OREJA.map(([x, y]) => [-x, y]),
      OREJA,
      [[-0.21, -0.2], [-0.21, -0.06]],
      [[0.21, -0.2], [0.21, -0.06]],
      arc(0, 0.2, 0.13, 0.09, 0, 1, 14),
      arc(0, 0.34, 0.24, 0.17, 0.75, 0.25, 14),
    ],
  },
].map(Object.freeze))

/** Parte un recorrido en puntos separados por `gap`, para que no importe la velocidad del dedo. */
export function sample(strokes, gap = 0.05) {
  const out = []
  for (const s of strokes) {
    for (let i = 0; i < s.length - 1; i++) {
      const [x0, y0] = s[i]
      const [x1, y1] = s[i + 1]
      const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / gap))
      for (let k = 0; k < n; k++) out.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n])
    }
    if (s.length) out.push(s[s.length - 1])
  }
  return out
}

const near = ([x, y], pts, tol) => pts.some(([a, b]) => (x - a) ** 2 + (y - b) ** 2 <= tol * tol)

export const starsFor = (similarity) => (similarity >= 0.8 ? 3 : similarity >= 0.55 ? 2 : similarity >= 0.3 ? 1 : 0)

/** cobertura: línea pintada · precisión: pintura sobre la línea · parecido: las dos juntas (0 a 1). */
export function scoreDrawing(index, strokes, tol = TOLERANCE) {
  const target = sample(DIBUJOS[index].trazos, 0.05)
  const drawn = sample(strokes, 0.04)
  if (!drawn.length) return { coverage: 0, precision: 0, similarity: 0, stars: 0 }
  const coverage = target.filter((p) => near(p, drawn, tol)).length / target.length
  const precision = drawn.filter((p) => near(p, target, tol * 1.35)).length / drawn.length
  const similarity = Math.max(0, Math.min(1, coverage * precision ** 1.6))
  return { coverage, precision, similarity, stars: starsFor(similarity) }
}

export function createDibujo() {
  return {
    t: 0, index: 0, phase: 'dibujo', hold: 0,
    strokes: [], drawing: false, live: { coverage: 0, precision: 0, similarity: 0, stars: 0 },
    entregas: [], score: 0, result: null,
  }
}

const evaluate = (s) => { s.live = scoreDrawing(s.index, s.strokes.map((k) => k.pts)) }
const clamp = (v) => Math.max(-1.25, Math.min(1.25, v))

export function beginStroke(s, x, y, color) {
  if (s.result || s.phase !== 'dibujo') return false
  s.strokes.push({ color, pts: [[clamp(x), clamp(y)]] })
  s.drawing = true
  return true
}

/** Suma un punto al trazo abierto; devuelve false si el dedo casi no se movió. */
export function moveStroke(s, x, y) {
  if (!s.drawing) return false
  const { pts } = s.strokes[s.strokes.length - 1]
  const [px, py] = pts[pts.length - 1]
  if (Math.hypot(clamp(x) - px, clamp(y) - py) < MIN_STEP) return false
  pts.push([clamp(x), clamp(y)])
  return true
}

/** Levantar el crayón. Con la figura completa se entrega sola: devuelve true. */
export function endStroke(s) {
  if (!s.drawing) return false
  s.drawing = false
  evaluate(s)
  return s.live.coverage >= 0.97 && s.live.precision > 0.8 ? deliver(s) : false
}

/** Una hoja nueva: borra el dibujo en curso; el reloj sigue. */
export function clearSheet(s) {
  if (s.result || s.phase !== 'dibujo' || !s.strokes.length) return false
  s.strokes = []
  s.drawing = false
  evaluate(s)
  return true
}

export function deliver(s) {
  if (s.result || s.phase !== 'dibujo' || !s.strokes.length) return false
  s.drawing = false
  evaluate(s)
  s.score += Math.round(s.live.similarity * 400)
  s.entregas.push({ id: DIBUJOS[s.index].id, similarity: s.live.similarity, stars: s.live.stars, strokes: s.strokes })
  s.phase = 'muestra'
  s.hold = SHOW_TIME
  return true
}

/** Trazos livianos para llevar a la postal: menos puntos y dos decimales. */
export function packStrokes(strokes) {
  return strokes.map(({ color, pts }) => {
    const kept = [pts[0]]
    pts.forEach((p, i) => {
      const last = kept[kept.length - 1]
      if (i === pts.length - 1 || Math.hypot(p[0] - last[0], p[1] - last[1]) >= 0.04) kept.push(p)
    })
    return { color, pts: kept.map(([x, y]) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100]) }
  })
}

function finish(s) {
  const average = s.entregas.reduce((sum, e) => sum + e.similarity, 0) / DIBUJOS.length
  const stars = Math.max(1, starsFor(average))
  s.phase = 'fin'
  s.result = {
    stars,
    elapsed: Math.round(s.t * 10) / 10,
    medal: ['¡Garabatos con onda!', '¡Qué lindos dibujos!', '¡Martu, una artista!'][stars - 1],
    flags: {
      dibujosEntregados: s.entregas.length,
      dibujosMartu: s.entregas.map((e) => ({ id: e.id, trazos: packStrokes(e.strokes) })),
    },
  }
}

export function step(s, dt) {
  if (s.result || !Number.isFinite(dt) || dt <= 0) return
  if (s.phase === 'muestra') {
    s.hold -= dt
    if (s.hold > 1e-9) return
    if (s.entregas.length === DIBUJOS.length || s.t >= DURATION - 1e-9) {
      finish(s)
      return
    }
    s.index++
    s.strokes = []
    s.phase = 'dibujo'
    evaluate(s)
    return
  }
  s.t = Math.min(DURATION, s.t + dt)
  // Se acabó el tiempo: lo que haya en la hoja también vale
  if (s.t >= DURATION - 1e-9 && !deliver(s)) finish(s)
}

/** Dibuja trazos simples en cualquier lienzo, centrados en (cx, cy) con radio k. */
export function paintStrokes(g, strokes, cx, cy, k, width = 0.1) {
  g.save()
  g.lineCap = g.lineJoin = 'round'
  g.lineWidth = Math.max(1.5, k * width)
  for (const { color, pts } of strokes) {
    g.strokeStyle = color
    g.beginPath()
    pts.forEach(([x, y], i) => (i ? g.lineTo(cx + x * k, cy + y * k) : g.moveTo(cx + x * k, cy + y * k)))
    if (pts.length === 1) g.lineTo(cx + pts[0][0] * k + 0.1, cy + pts[0][1] * k)
    g.stroke()
  }
  g.restore()
}
