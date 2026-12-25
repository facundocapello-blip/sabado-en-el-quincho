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
/** Quién llama pidiendo cigarrillos: siempre un adulto del elenco. */
export const PIDE = 'lale'
export const HEAVY = .7 // con la canasta llena, Cepi corre a este ritmo
export const TIME_BONUS = 10 // puntos por cada segundo que sobra si vuelve ya
export const FIRST_ROUND = 17 // completar antes de este segundo es haberlo hecho de una pasada
const ALMACEN = 1
const STALL_FOR = { carbon: 3, mojado: 3, pan: 0, hielo: 2, bebida: ALMACEN, ensalada: 0, puchos: ALMACEN }
const clampX = x => Math.max(SIDEWALK.left, Math.min(SIDEWALK.right, x))

function generator(seed) {
  let n = seed >>> 0
  return () => {
    n = (n + 0x6d2b79f5) >>> 0
    let t = Math.imul(n ^ (n >>> 15), 1 | n)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffled(random, list) {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

// Un envío: sale de su puesto y aterriza en la vereda. Las bolsas mojadas caen donde
// acaba de aterrizar lo anterior: hay que salir de ahí.
function drop(random, id, item, start, seconds, prev) {
  const target = item === 'mojado' ? prev.target : (id % 2 ? .14 : .61) + random() * .25
  return { id, item, stall: STALL_FOR[item], start, end: start + seconds, target, height: .21 + random() * .09 }
}

// Tres vueltas a la lista, cada una en otro orden: siempre hay tres oportunidades por
// producto. La primera trae más bolsas mojadas para que no alcance con tocar todo.
function schedule(random) {
  const order = []
  for (const bags of [[2, 4, 6], [2, 5], [2, 5]]) {
    const items = shuffled(random, LIST)
    for (const at of bags) items.splice(at, 0, 'mojado')
    order.push(...items)
  }
  const drops = []
  for (const [id, item] of order.entries()) {
    const start = .45 + id * 2.02 - id * id * .013
    drops.push(drop(random, id, item, start, 1.86 - id * .022, drops.at(-1)))
  }
  return drops
}

export function createCompras({ seed = 2026 } = {}) {
  const random = generator(seed)
  return {
    t: 0, x: .5, goal: .5, random, drops: schedule(random), next: 0, found: new Set(),
    caught: 0, traps: 0, combo: 0, bestCombo: 0, score: 0, bonus: 0,
    puchos: { llamo: false, atrapados: false, drop: null, cola: [] },
    completa: false, completaEn: 0, seQueda: false, volvio: false, result: null,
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
  const d = [s.drops[s.next], s.puchos.drop].find(one => one?.id === id)
  if (s.result || !d || s.t < d.start - .40) return false
  aim(s, d.target)
  return true
}

// El paquete cae a la vez que un producto y en la otra punta: hay que elegir.
function pack(rival, id) {
  return {
    id, item: 'puchos', stall: ALMACEN, start: rival.start, end: rival.end,
    target: rival.target < .5 ? .86 : .14, height: .27,
  }
}

function call(s, events) {
  s.puchos.llamo = true
  events.push({ type: 'telefono' })
  // El primer producto que falta y que vuelve a pasar más tarde: perderlo no es para siempre.
  const rival = s.drops.find((d, i) => i >= s.next && d.start - s.t >= 1 && LIST.includes(d.item) &&
    !s.found.has(d.item) && s.drops.some((later, j) => j > i && later.item === d.item))
  if (rival) s.puchos.drop = pack(rival, 200)
}

// Lista completa: lo que queda de la mañana trae extras, el doble de bolsas mojadas y,
// si todavía no los agarró, dos oportunidades más de llevar los cigarrillos.
function extras(s) {
  // lo que ya se está viendo venir no cambia en el aire
  const keep = s.next + (s.drops[s.next] && s.drops[s.next].start - s.t <= .4 ? 1 : 0)
  const drops = s.drops.slice(0, keep)
  const goods = []
  let start = Math.max(drops.at(-1)?.end ?? 0, s.t) + .45
  for (let k = 0; start + 1.55 <= DURATION - .2; k++, start += 1.7) {
    const item = k % 2 ? 'mojado' : LIST[Math.floor(s.random() * LIST.length)]
    const d = drop(s.random, 100 + k, item, start, 1.55, drops.at(-1) ?? { target: s.x })
    drops.push(d)
    if (item !== 'mojado') goods.push(d)
  }
  s.drops = drops
  const inAir = s.puchos.drop && s.puchos.drop.start - s.t <= .4
  if (!inAir) s.puchos.drop = null
  if (!s.puchos.atrapados) {
    s.puchos.cola = [goods[1], goods[4]].filter(Boolean).map((d, i) => pack(d, 201 + i))
    s.puchos.drop ??= s.puchos.cola.shift() ?? null
  }
}

function resolve(s, d, events) {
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
  events.push({ type, item: d.item, x: d.target, points: s.score - before })
}

function resolvePack(s, events) {
  const p = s.puchos.drop
  const hit = Math.abs(s.x - p.target) <= .083
  if (hit) {
    s.puchos.atrapados = true
    s.puchos.cola = []
    s.score += 150
  }
  s.puchos.drop = s.puchos.cola.shift() ?? null
  events.push({ type: hit ? 'puchos' : 'puchos-miss', item: 'puchos', x: p.target, points: hit ? 150 : 0 })
}

function finish(s) {
  const carbonSeco = s.found.has('carbon')
  const listaCompleta = LIST.every(id => s.found.has(id))
  const elapsed = Math.round(s.t * 10) / 10
  // Para las tres hace falta la lista sin mojarse ni una vez y algo más: los cigarrillos,
  // o haberla completado de una pasada y volver.
  const stars = listaCompleta && s.traps === 0 && (s.puchos.atrapados || (s.volvio && s.completaEn <= FIRST_ROUND)) ? 3 :
    (listaCompleta || (carbonSeco && s.found.size >= 4)) && s.traps <= 2 ? 2 : 1
  return {
    stars, elapsed,
    medal: ['¡Otra pasada!', 'Carbón para Lale', '¡Cepi resuelve todo!'][stars - 1],
    flags: { carbonSeco, listaCompleta, itemsAtrapados: s.caught, puchos: s.puchos.atrapados },
  }
}

/** Volver a casa con la lista completa: suma el tiempo que sobra y termina. */
export function volver(s) {
  if (s.result || !s.completa) return false
  s.volvio = true
  s.bonus = Math.round((DURATION - s.t) * TIME_BONUS)
  s.score += s.bonus
  s.result = finish(s)
  return true
}

export function quedarse(s) {
  if (s.result || !s.completa || s.seQueda) return false
  s.seQueda = true
  return true
}

// Cortar por instante de caída evita perder colisiones en teléfonos lentos.
export function step(s, dt, direction = 0) {
  const events = []
  if (s.result || !Number.isFinite(dt) || dt <= 0) return events
  const until = Math.min(DURATION, s.t + dt)
  while (s.t < until) {
    const d = s.drops[s.next], p = s.puchos.drop
    const phone = s.puchos.llamo || s.t >= 10 ? DURATION : 10
    const at = Math.min(until, d?.end ?? DURATION, p?.end ?? DURATION, phone)
    const seconds = Math.max(0, at - s.t)
    const weight = s.completa ? HEAVY : 1
    if (direction) {
      s.x = clampX(s.x + Math.sign(direction) * seconds * .86 * weight)
      s.goal = s.x
    } else {
      const delta = s.goal - s.x, reach = seconds * 1.32 * weight
      s.x = Math.abs(delta) <= reach ? s.goal : s.x + Math.sign(delta) * reach
    }
    s.t = at
    if (p && at >= p.end) resolvePack(s, events)
    if (d && at >= d.end) {
      resolve(s, d, events)
      s.next++
      if (!s.completa && LIST.every(id => s.found.has(id))) {
        s.completa = true
        s.completaEn = s.t
        events.push({ type: 'completa' })
        extras(s)
      }
    }
    if (!s.puchos.llamo && !s.completa && (s.found.size >= 2 || s.t >= 10)) call(s, events)
  }
  if (s.t >= DURATION - 1e-9 && !s.result) s.result = finish(s)
  return events
}
