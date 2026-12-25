/**
 * Cap. 6 · «¿Quién lava los platos?» — reglas puras y determinísticas.
 *
 * Sin DOM ni timers, y con el azar atado a una semilla: el tiempo avanza con
 * step(state, dt) y el jugador actúa con scrub / burstScrub / rinse / llamar.
 * La vista (cap6-platos.mjs) dibuja el estado y consume drainEvents().
 *
 * La mugre de cada pieza es una grilla de gridSize × gridSize celdas (1 sucio,
 * 0 limpio) en coordenadas locales −1..1. La vista usa esa misma grilla como
 * máscara, así que lo que se ve borrado es exactamente lo que puntúa.
 *
 * Ciclo de una pieza: pila → bacha → espumado → enjuague → limpio → seca.
 *
 * Cepi lava y Facu seca, si no se raja. Primero larga una excusa: a veces es puro
 * cuento y sigue secando; otras se va en puntas de pie y hay que llamarlo. Retarlo
 * cuando está secando lo ofende y frena el secado, así que hay que mirarlo.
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
  // El premio por tiempo empieza con 4 s de sobra y es completo con 17 s.
  bonusFrom: 4,
  fullBonusLeft: 17,
  timeBonus: 20,
  apuradoPenalty: 3,
  apuradoMax: 4,
})

/** Tiempos de Facu, en segundos. */
export const FACU = Object.freeze({
  primera: 5,
  cada: Object.freeze([3.6, 6.2]),
  excusa: 1,
  escapar: 2.4,
  cuento: 0.35,
  pillado: 0.9,
  ofendido: 1.6,
  afuera: 7.5,
  volver: 1,
  secar: 2.2,
  puntos: 5,
  retoPenalty: 3,
  retoMax: 4,
  fugaPenalty: 13,
  fugaMax: 3,
})

export const PIEZAS = Object.freeze([
  Object.freeze({ id: 'plato-chimi', prop: 'plato', name: 'Plato con chimichurri', toughness: 1, points: 10, boss: false }),
  Object.freeze({ id: 'plato-graso', prop: 'plato', name: 'Plato grasoso', toughness: 1.1, points: 10, boss: false }),
  Object.freeze({ id: 'fuente', prop: 'fuente', name: 'Fuente de ensalada', toughness: 1.1, points: 10, boss: false }),
  Object.freeze({ id: 'vaso', prop: 'vaso', name: 'Vaso con fernet', toughness: 0.95, points: 10, boss: false }),
  Object.freeze({ id: 'tabla', prop: 'tabla', name: '¡La tabla del asado!', toughness: 2, points: 20, boss: true }),
])

export const LINES = Object.freeze({
  cepiArranque: 'Dale que entre todos liquidamos la bacha en dos minutos.',
  cepiApurado: '¡Pará, que todavía tiene mugre!',
  cepiFin: '¡Todo resuelto, como siempre!',
  laleFuente: 'Yo cociné. Que seque Facu.',
  zeloisComiste: '¿Comiste, Luisa? ¿Comiste, Luisa?',
  facuTabla: '¡Llegó la tabla! Esa la traje yo.',
  laleTabla: '¡Quedó como nueva para el sábado que viene!',
  zeloisHora: '¡Dejá, Cepi, que se remoje!',
})

export const FACU_DICE = Object.freeze({
  excusas: Object.freeze([
    'Uh, me suena el teléfono...',
    'Voy al baño y vuelvo.',
    'Yo ya traje la tabla, eh.',
    'Me agarró un tirón acá.',
    'Voy a ver si Lois comió.',
    'Este repasador está mojado.',
  ]),
  pillado: Object.freeze(['¡Ya iba, ya iba!', '¿Quién, yo?', '¡Estaba buscando otro repasador!']),
  ofendido: Object.freeze(['¡Pará, que estoy secando!', '¡Encima que ayudo!']),
  vuelve: '¡Voy, voy!',
  solo: '¿Ya terminaron? Uh, qué lástima.',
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

function azar(s) {
  s.semilla = (Math.imul(s.semilla, 1664525) + 1013904223) >>> 0
  return s.semilla / 4294967296
}
/** Uno de la lista, sin repetir el último que se dijo. */
function elegir(s, lista, clave) {
  let i = Math.floor(azar(s) * lista.length)
  if (i === s.dicho[clave]) i = (i + 1) % lista.length
  s.dicho[clave] = i
  return lista[i]
}

/** Sin semilla, el orden de siempre. Con semilla se mezcla todo menos la tabla. */
export function createLavado({ seed = 0 } = {}) {
  const s = {
    phase: 'lavado',
    t: 0,
    idx: 0,
    semilla: (seed || 2026) >>> 0,
    dicho: {},
    facu: { estado: 'seca', t: 0, proxima: FACU.primera, amago: false, secando: 0, fugas: 0, retos: 0 },
    apurados: 0,
    lastBurstAt: -9,
    saidHora: false,
    pieces: PIEZAS.map((p, i) => ({
      ...p,
      state: i === 0 ? 'bacha' : 'pila',
      grid: new Array(CELLS).fill(1),
      rev: 0,
      rinseT: 0,
      seca: false,
    })),
    events: [],
    result: null,
  }
  for (let i = 0; i < 4; i++) azar(s)
  if (seed) {
    for (let i = s.pieces.length - 2; i > 0; i--) {
      const j = Math.floor(azar(s) * (i + 1))
      ;[s.pieces[i], s.pieces[j]] = [s.pieces[j], s.pieces[i]]
    }
    s.pieces.forEach((p, i) => { p.state = i === 0 ? 'bacha' : 'pila' })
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
  s.idx++
  if (p.boss) {
    say(s, 'lale', LINES.laleTabla)
    cerrar(s)
    return
  }
  if (timeRemaining(s) <= 0) return
  const next = s.pieces[s.idx]
  next.state = 'bacha'
  emit(s, { type: 'piece-in', id: next.id, boss: next.boss })
  if (next.id === 'fuente') say(s, 'lale', LINES.laleFuente)
  else if (next.id === 'vaso') say(s, 'zelois', LINES.zeloisComiste)
  else if (next.boss && s.facu.estado === 'seca') say(s, 'facu', LINES.facuTabla)
}

const porSecar = (s) => s.pieces.find((p) => p.state === 'limpio' && !p.boss && !p.seca) || null

/** Con todo lavado, la partida termina cuando Facu seca lo último. */
function cerrar(s) {
  if (s.phase !== 'fin' && !currentPiece(s) && !porSecar(s)) finish(s)
}

function pasar(s, estado) {
  s.facu.estado = estado
  s.facu.t = 0
  emit(s, { type: 'facu', estado })
}

/** Un reto a Facu. Sirve si se está yendo o ya se fue; si está secando, se ofende. */
export function llamar(s) {
  if (s.phase === 'fin') return null
  const f = s.facu
  if (f.estado === 'escapa') {
    pasar(s, 'pillado')
    say(s, 'facu', elegir(s, FACU_DICE.pillado, 'pillado'))
    return emit(s, { type: 'pillado' })
  }
  if (f.estado === 'afuera') {
    pasar(s, 'vuelve')
    say(s, 'facu', FACU_DICE.vuelve)
    return emit(s, { type: 'vuelve' })
  }
  if (f.estado !== 'seca' && f.estado !== 'excusa') return null
  // Si la excusa era de verdad, el reto antes de tiempo no la evita: se va igual.
  f.seIba = f.estado === 'excusa' && !f.amago
  f.retos++
  pasar(s, 'ofendido')
  say(s, 'facu', elegir(s, FACU_DICE.ofendido, 'ofendido'))
  return emit(s, { type: 'ofendido' })
}

function pasoFacu(s, d) {
  const f = s.facu
  f.t += d
  if (f.estado === 'seca' || f.estado === 'excusa') {
    const p = porSecar(s)
    if (p) {
      f.secando += d
      if (f.secando >= FACU.secar) {
        f.secando = 0
        p.seca = true
        emit(s, { type: 'seco', id: p.id })
        cerrar(s)
        if (s.phase === 'fin') return
      }
    }
  }
  const volverASecar = () => {
    f.proxima = FACU.cada[0] + azar(s) * (FACU.cada[1] - FACU.cada[0])
    pasar(s, 'seca')
  }
  if (f.estado === 'seca' && f.t >= f.proxima) {
    f.amago = azar(s) < FACU.cuento
    pasar(s, 'excusa')
    say(s, 'facu', elegir(s, FACU_DICE.excusas, 'excusas'))
  } else if (f.estado === 'excusa' && f.t >= FACU.excusa) {
    if (f.amago) volverASecar()
    else pasar(s, 'escapa')
  } else if (f.estado === 'escapa' && f.t >= FACU.escapar) {
    f.fugas++
    pasar(s, 'afuera')
  } else if (f.estado === 'afuera' && f.t >= FACU.afuera) {
    pasar(s, 'vuelve')
    say(s, 'facu', FACU_DICE.solo)
  } else if (f.estado === 'ofendido' && f.t >= FACU.ofendido) {
    if (f.seIba) pasar(s, 'escapa')
    else volverASecar()
  } else if ((f.estado === 'pillado' && f.t >= FACU.pillado) || (f.estado === 'vuelve' && f.t >= FACU.volver)) volverASecar()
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
  if (p?.state === 'enjuague') {
    p.rinseT += d
    if (p.rinseT >= LAVADO.rinseTime) finishPiece(s, p)
  }
  if (s.phase !== 'fin') pasoFacu(s, d)
  // Lo que ya está bajo el chorro cuando suena la hora se termina de enjuagar.
  if (s.phase !== 'fin' && timeRemaining(s) <= 0 && currentPiece(s)?.state !== 'enjuague') {
    if (currentPiece(s)) say(s, 'zelois', LINES.zeloisHora)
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
  const secas = s.pieces.filter((p) => p.seca).length
  const base = washed.reduce((sum, p) => sum + p.points, 0) + secas * FACU.puntos
  const speed = cocinaImpecable ? Math.round(clamp((timeRemaining(s) - LAVADO.bonusFrom) / (LAVADO.fullBonusLeft - LAVADO.bonusFrom), 0, 1) * LAVADO.timeBonus) : 0
  const penalty = Math.min(LAVADO.apuradoMax, s.apurados) * LAVADO.apuradoPenalty +
    Math.min(FACU.retoMax, s.facu.retos) * FACU.retoPenalty +
    Math.min(FACU.fugaMax, s.facu.fugas) * FACU.fugaPenalty
  const total = clamp(base + speed - penalty, 0, 100)
  const stars = computeStars(total, { two: 50, three: 88 })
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
    stats: { apurados: s.apurados, secas, fugas: s.facu.fugas, retos: s.facu.retos },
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
