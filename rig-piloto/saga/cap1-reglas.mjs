/** ¡Falta el carbón! Coordenadas normalizadas y tiempo de juego en segundos. */
import { getChapterMeta } from './contrato.mjs'

export const DURATION = getChapterMeta('cap1').targetSeconds
export const SIDEWALK = Object.freeze({ left: .10, right: .90, feet: .84, basket: .726 })
export const STALLS = Object.freeze([
  { nx: .24, ny: .56, name: 'Panadería y verdulería' },
  { nx: .50, ny: .52, name: 'Almacén' },
  { nx: .63, ny: .60, name: 'Heladera' },
  { nx: .84, ny: .58, name: 'Depósito de carbón' },
].map(Object.freeze))
export const LIST = Object.freeze(['carbon', 'pan', 'hielo', 'bebida', 'ensalada'])
const STALL_FOR = { carbon: 3, mojado: 3, pan: 0, hielo: 2, bebida: 2, ensalada: 0 }
const clampX = x => Math.max(SIDEWALK.left, Math.min(SIDEWALK.right, x))

// Siempre hay tres oportunidades por producto. Se alternan veredas y orígenes,
// y los últimos envíos se aceleran sin exigir un cruce imposible aun con teclado.
function schedule(seed) {
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const order = [
    'carbon', 'pan', 'mojado', 'hielo', 'ensalada', 'bebida',
    'mojado', 'pan', 'carbon', 'ensalada', 'mojado', 'bebida', 'hielo',
    'mojado', 'carbon', 'hielo', 'pan', 'mojado', 'ensalada', 'bebida', 'carbon',
  ]
  const drops = []
  for (const [id, item] of order.entries()) {
    const hazard = item === 'mojado'
    const prev = drops.at(-1)
    const stall = [5, 9, 16, 19].includes(id) ? 1 : STALL_FOR[item]
    // Las trampas caen donde aterrizó el producto anterior: hay que salir de ahí.
    const target = hazard ? prev.target : (id % 2 ? .14 : .61) + random() * .25
    const start = .45 + id * 2.16 - id * id * .015
    const end = start + 1.92 - id * .026
    drops.push({ id, item, stall, start, end, target, height: .21 + random() * .09 })
  }
  return drops
}

export function createCompras({ seed = 2026 } = {}) {
  return {
    t: 0, x: .5, goal: .5, drops: schedule(seed), next: 0, found: new Set(),
    caught: 0, traps: 0, combo: 0, bestCombo: 0, score: 0, result: null,
  }
}

export function flight(d, t) {
  const u = Math.max(0, Math.min(1, (t - d.start) / (d.end - d.start)))
  const from = STALLS[d.stall]
  return {
    u,
    x: from.nx + (d.target - from.nx) * u,
    y: from.ny + (SIDEWALK.basket - from.ny) * u - 4 * d.height * u * (1 - u),
  }
}

export function aim(s, x) {
  if (!s.result && Number.isFinite(x)) s.goal = clampX(x)
}

export function targetDrop(s, id) {
  const d = s.drops[id]
  if (s.result || !d || id !== s.next || s.t < d.start - .40) return false
  aim(s, d.target)
  return true
}

function resolve(s, d) {
  const bad = d.item === 'mojado'
  const hit = Math.abs(s.x - d.target) <= (bad ? .065 : .083)
  const before = s.score
  let type
  if (bad && hit) {
    s.traps++
    s.combo = 0
    s.score = Math.max(0, s.score - 50)
    type = 'trap'
  } else if (bad) {
    s.score += 25
    type = 'dodge'
  } else if (hit) {
    type = s.found.has(d.item) ? 'extra' : 'new'
    s.found.add(d.item)
    s.caught++
    s.combo++
    s.bestCombo = Math.max(s.bestCombo, s.combo)
    s.score += (type === 'new' ? 100 : 40) + 10 * Math.min(5, s.combo - 1)
  } else {
    s.combo = 0
    type = 'miss'
  }
  return { type, item: d.item, x: d.target, points: s.score - before }
}

function finish(s) {
  const carbonSeco = s.found.has('carbon')
  const listaCompleta = LIST.every(id => s.found.has(id))
  const stars = listaCompleta && s.caught >= 10 && s.traps <= 1 ? 3 :
    carbonSeco && s.found.size >= 3 ? 2 : 1
  return {
    stars, elapsed: DURATION,
    medal: ['¡Otra pasada!', 'Carbón para Lale', '¡Cepi resuelve todo!'][stars - 1],
    flags: { carbonSeco, listaCompleta, itemsAtrapados: s.caught },
  }
}

// Cortar por instante de caída evita perder colisiones en teléfonos lentos.
export function step(s, dt, direction = 0) {
  const events = []
  if (s.result || !Number.isFinite(dt) || dt <= 0) return events
  const until = Math.min(DURATION, s.t + dt)
  while (s.t < until) {
    const d = s.drops[s.next]
    const at = Math.min(until, d?.end ?? DURATION)
    const seconds = at - s.t
    if (direction) {
      s.x = clampX(s.x + Math.sign(direction) * seconds * .86)
      s.goal = s.x
    } else {
      const delta = s.goal - s.x
      s.x = Math.abs(delta) <= seconds * 1.32 ? s.goal : s.x + Math.sign(delta) * seconds * 1.32
    }
    s.t = at
    if (d && at >= d.end) {
      events.push(resolve(s, d))
      s.next++
    }
  }
  if (s.t >= DURATION - 1e-9) s.result = finish(s)
  return events
}
