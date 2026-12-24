/**
 * Cap. 6 · «¿Quién lava los platos?» — reglas puras y determinísticas.
 *
 * Sin DOM, sin timers y sin azar: el tiempo avanza con step(state, dt) y el
 * jugador actúa con scrub / burstScrub / rinse. La vista (cap6-platos.mjs)
 * dibuja el estado y consume drainEvents().
 *
 * La mugre de cada pieza es una grilla de gridSize × gridSize celdas (1 sucio,
 * 0 limpio) en coordenadas locales −1..1. La vista usa esa misma grilla como
 * máscara, así que lo que se ve borrado es exactamente lo que puntúa.
 *
 * Ciclo de una pieza: pila → bacha → espumado → enjuague → limpio.
 */
import { computeStars } from './contrato.mjs'

export const LAVADO = Object.freeze({
  duration: 40,
  gridSize: 24,
  bodyRadius: 0.94,
  spongeRadius: 0.36,
  spongePower: 0.85,
  strokeStep: 0.04,
  readyAt: 0.9,
  burstRadius: 0.46,
  burstPower: 0.95,
  burstCooldown: 0.2,
  rinseTime: 0.8,
  fullBonusLeft: 12,
  timeBonus: 25,
  apuradoPenalty: 3,
  apuradoMax: 4,
})

export const PIEZAS = Object.freeze([
  Object.freeze({ id: 'plato-chimi', prop: 'plato', name: 'Plato con chimichurri', toughness: 1, points: 13, boss: false }),
  Object.freeze({ id: 'plato-graso', prop: 'plato', name: 'Plato grasoso', toughness: 1.1, points: 13, boss: false }),
  Object.freeze({ id: 'fuente', prop: 'fuente', name: 'Fuente de ensalada', toughness: 1.1, points: 13, boss: false }),
  Object.freeze({ id: 'vaso', prop: 'vaso', name: 'Vaso con fernet', toughness: 0.95, points: 13, boss: false }),
  Object.freeze({ id: 'tabla', prop: 'tabla', name: '¡La tabla del asado!', toughness: 2, points: 23, boss: true }),
])

export const LINES = Object.freeze({
  cepiArranque: 'Dale que entre todos liquidamos la bacha en dos minutos.',
  cepiApurado: '¡Pará, que todavía tiene mugre!',
  cepiFin: '¡Todo resuelto, como siempre!',
  laleFuente: '¡Yo hice el asado, yo seco!',
  zeloisComiste: '¿Comiste, Luisa? ¿Comiste, Luisa?',
  facuTabla: '¡Llegó la tabla! Esa la traje yo.',
  laleTabla: '¡Quedó como nueva para el sábado que viene!',
  zeloisHora: '¡Dejá, Cepi, que se remoje!',
})

const CELLS = LAVADO.gridSize * LAVADO.gridSize
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const round1 = (v) => Math.round(v * 10) / 10
const cellCenter = (i) => ((i + 0.5) / LAVADO.gridSize) * 2 - 1

/** Celdas que pertenecen al cuerpo de la pieza: las únicas que puntúan. */
const BODY = Array.from({ length: CELLS }, (_, i) => {
  const x = cellCenter(i % LAVADO.gridSize)
  const y = cellCenter(Math.floor(i / LAVADO.gridSize))
  return Math.hypot(x, y) <= LAVADO.bodyRadius
})
const BODY_COUNT = BODY.filter(Boolean).length

function emit(s, ev) {
  s.events.push({ ...ev, t: round1(s.t) })
  return ev
}

function say(s, who, text) {
  return emit(s, { type: 'say', who, text })
}

export function createLavado() {
  const s = {
    phase: 'lavado',
    t: 0,
    idx: 0,
    apurados: 0,
    lastBurstAt: -9,
    saidHora: false,
    pieces: PIEZAS.map((p, i) => ({
      ...p,
      state: i === 0 ? 'bacha' : 'pila',
      grid: new Array(CELLS).fill(1),
      rev: 0,
      rinseT: 0,
    })),
    events: [],
    result: null,
  }
  emit(s, { type: 'piece-in', id: s.pieces[0].id, boss: false })
  say(s, 'cepi', LINES.cepiArranque)
  return s
}

export function drainEvents(s) {
  const out = s.events
  s.events = []
  return out
}

export function currentPiece(s) {
  return s.phase === 'fin' ? null : s.pieces[s.idx] || null
}

export function timeRemaining(s) {
  return Math.max(0, LAVADO.duration - s.t)
}

export function cleanRatio(piece) {
  let dirt = 0
  for (let i = 0; i < CELLS; i++) if (BODY[i]) dirt += piece.grid[i]
  return 1 - dirt / BODY_COUNT
}

/** Resta mugre alrededor de (x, y); devuelve cuánta sacó del cuerpo de la pieza. */
function eraseAt(piece, x, y, radius, amount) {
  let removed = 0
  const n = LAVADO.gridSize
  const first = (v) => clamp(Math.floor(((v - radius + 1) / 2) * n), 0, n)
  const last = (v) => clamp(Math.ceil(((v + radius + 1) / 2) * n), 0, n)
  for (let row = first(y); row < last(y); row++) {
    for (let col = first(x); col < last(x); col++) {
      const i = row * n + col
      if (piece.grid[i] <= 0) continue
      const dx = cellCenter(col) - x
      const dy = cellCenter(row) - y
      const d2 = (dx * dx + dy * dy) / (radius * radius)
      if (d2 >= 1) continue
      const next = Math.max(0, piece.grid[i] - amount * (1 - d2 * 0.6))
      if (BODY[i]) removed += piece.grid[i] - next
      piece.grid[i] = next
    }
  }
  return removed
}

function settle(s, piece) {
  piece.rev++
  if (cleanRatio(piece) < LAVADO.readyAt) return
  piece.grid.fill(0)
  piece.state = 'espumado'
  emit(s, { type: 'ready', id: piece.id, boss: piece.boss })
}

/** Trazo de esponja en coordenadas locales de la pieza. Solo limpia si hay movimiento. */
export function scrub(s, x0, y0, x1, y1) {
  const p = currentPiece(s)
  if (!p || p.state !== 'bacha') return null
  // Un puntero capturado puede salir muy lejos de la bacha. Muestrear
  // sólo la parte que toca la pieza, sin convertir el borde en suciedad gratis.
  if (![x0, x1, y0, y1].every(Number.isFinite)) return null
  const dx = x1 - x0, dy = y1 - y0
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return null
  const limit = 1 + LAVADO.spongeRadius
  let enter = 0, exit = 1
  for (const [from, delta] of [[x0, dx], [y0, dy]]) {
    if (!delta) {
      if (Math.abs(from) > limit) return null
      continue
    }
    const a = (-limit - from) / delta
    const b = (limit - from) / delta
    enter = Math.max(enter, Math.min(a, b))
    exit = Math.min(exit, Math.max(a, b))
    if (exit <= enter) return null
  }
  x1 = clamp(x0 + dx * exit, -limit, limit)
  y1 = clamp(y0 + dy * exit, -limit, limit)
  x0 = clamp(x0 + dx * enter, -limit, limit)
  y0 = clamp(y0 + dy * enter, -limit, limit)
  const len = Math.hypot(x1 - x0, y1 - y0)
  if (len <= 0) return null
  const n = Math.max(1, Math.ceil(len / LAVADO.strokeStep))
  const amount = ((len / n) * LAVADO.spongePower) / p.toughness
  let removed = 0
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n
    removed += eraseAt(p, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, LAVADO.spongeRadius, amount)
  }
  if (removed <= 0) return null
  const ev = emit(s, { type: 'scrub', id: p.id, x: x1, y: y1, removed })
  settle(s, p)
  return ev
}

/** Atajo de teclado: la esponja va sola a la zona más sucia y pega una refregada. */
export function burstScrub(s) {
  const p = currentPiece(s)
  if (!p || p.state !== 'bacha' || s.t - s.lastBurstAt < LAVADO.burstCooldown) return null
  s.lastBurstAt = s.t
  let best = null
  for (let gy = -0.6; gy <= 0.61; gy += 0.2) {
    for (let gx = -0.6; gx <= 0.61; gx += 0.2) {
      let dirt = 0
      for (let i = 0; i < CELLS; i++) {
        if (!BODY[i]) continue
        const d = Math.hypot(cellCenter(i % LAVADO.gridSize) - gx, cellCenter(Math.floor(i / LAVADO.gridSize)) - gy)
        if (d < LAVADO.burstRadius) dirt += p.grid[i]
      }
      if (!best || dirt > best.dirt + 1e-9) best = { x: round1(gx), y: round1(gy), dirt }
    }
  }
  const removed = eraseAt(p, best.x, best.y, LAVADO.burstRadius, LAVADO.burstPower / p.toughness)
  const ev = emit(s, { type: 'burst', id: p.id, x: best.x, y: best.y, removed })
  settle(s, p)
  return ev
}

export function rinse(s) {
  const p = currentPiece(s)
  if (!p) return null
  if (p.state === 'bacha') {
    s.apurados++
    const ev = emit(s, { type: 'early', id: p.id })
    say(s, 'cepi', LINES.cepiApurado)
    return ev
  }
  if (p.state !== 'espumado') return null
  p.state = 'enjuague'
  p.rinseT = 0
  return emit(s, { type: 'rinse', id: p.id, boss: p.boss })
}

function finishPiece(s, p) {
  p.state = 'limpio'
  emit(s, { type: 'clean', id: p.id, boss: p.boss, slot: s.idx })
  if (p.boss) {
    say(s, 'lale', LINES.laleTabla)
    finish(s)
    return
  }
  s.idx++
  if (timeRemaining(s) <= 0) return
  const next = s.pieces[s.idx]
  next.state = 'bacha'
  emit(s, { type: 'piece-in', id: next.id, boss: next.boss })
  if (next.id === 'fuente') say(s, 'lale', LINES.laleFuente)
  else if (next.id === 'vaso') say(s, 'zelois', LINES.zeloisComiste)
  else if (next.boss) say(s, 'facu', LINES.facuTabla)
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
  const p = currentPiece(s)
  if (p.state === 'enjuague') {
    p.rinseT += d
    if (p.rinseT >= LAVADO.rinseTime) finishPiece(s, p)
  }
  // Lo que ya está bajo el chorro cuando suena la hora se termina de enjuagar.
  if (s.phase !== 'fin' && timeRemaining(s) <= 0 && currentPiece(s).state !== 'enjuague') {
    say(s, 'zelois', LINES.zeloisHora)
    finish(s)
  }
}

function finish(s) {
  s.result = computeResult(s)
  s.phase = 'fin'
  if (s.result.flags.cocinaImpecable) say(s, 'cepi', LINES.cepiFin)
  emit(s, { type: 'finish', result: s.result })
}

export function computeResult(s) {
  const washed = s.pieces.filter((p) => p.state === 'limpio')
  const cocinaImpecable = washed.length === s.pieces.length
  const tablaBrillante = washed.some((p) => p.boss)
  const base = washed.reduce((sum, p) => sum + p.points, 0)
  const speed = cocinaImpecable ? Math.round(clamp(timeRemaining(s) / LAVADO.fullBonusLeft, 0, 1) * LAVADO.timeBonus) : 0
  const penalty = Math.min(LAVADO.apuradoMax, s.apurados) * LAVADO.apuradoPenalty
  const total = clamp(base + speed - penalty, 0, 100)
  const stars = computeStars(total, { two: 50, three: 85 })
  let medal = 'Platos en remojo'
  if (stars === 3) medal = 'Cocina impecable'
  else if (cocinaImpecable) medal = 'Bacha liquidada'
  else if (washed.length === s.pieces.length - 1) medal = 'La tabla quedó en remojo'
  return {
    stars,
    medal,
    elapsed: round1(Math.min(s.t, LAVADO.duration)),
    flags: { cocinaImpecable, piezasLavadas: washed.length, tablaBrillante },
    score: { total, base, speed, penalty },
    stats: { apurados: s.apurados },
  }
}

/** Resultado listo para onFinish(...) del contrato (sin campos extra). */
export function toFinishPayload(result) {
  const { cocinaImpecable, piezasLavadas, tablaBrillante } = result.flags
  return {
    stars: result.stars,
    medal: result.medal,
    elapsed: result.elapsed,
    flags: { cocinaImpecable, piezasLavadas, tablaBrillante },
  }
}
