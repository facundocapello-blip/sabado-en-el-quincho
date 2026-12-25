/** Poner la mesa · cada lugar pide un condimento, lo muestra un ratito y hay que acordarse. */
import { getChapterMeta } from './contrato.mjs'

export const DURATION = getChapterMeta('cap3').targetSeconds
export const ASK_EVERY = 9
export const ANSWER_WINDOW = 3.6
export const SHOW = 2.4 // cuánto se ve un pedido
export const KICHI_WARN = 2.2 // cuánto tarda Kichi en llegar: es el tiempo para frenarlo
export const CONDIMENTS = Object.freeze(['chimichurri', 'mostaza', 'mayonesa'])
const setting = Object.freeze(['plato', 'vaso'])
export const TARGETS = Object.freeze([
  { nx: .26, ny: .51, items: setting },
  { nx: .54, ny: .35, items: setting },
  { nx: .44, ny: .65, items: setting },
  { nx: .71, ny: .46, items: setting },
  { nx: .49, ny: .50, items: Object.freeze(['ensaladera']) },
  { nx: .37, ny: .57, items: Object.freeze(['panera']) },
].map(Object.freeze))
export const SEATS = TARGETS.filter(t => t.items === setting).length
// plato, vaso y condimento por lugar, más las dos fuentes
export const TOTAL = SEATS * 3 + (TARGETS.length - SEATS)

function generator(seed) {
  let n = seed >>> 0
  return () => {
    n = (n + 0x6d2b79f5) >>> 0
    let t = Math.imul(n ^ (n >>> 15), 1 | n)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function createMesa({ seed = 2026 } = {}) {
  const random = generator(seed)
  const pick = () => CONDIMENTS[Math.floor(random() * CONDIMENTS.length)]
  const orders = Array.from({ length: SEATS }, pick)
  // Que siempre haya algo que distinguir entre lugares
  if (new Set(orders).size < 2) orders[SEATS - 1] = CONDIMENTS[(CONDIMENTS.indexOf(orders[0]) + 1) % CONDIMENTS.length]
  return {
    t: 0, seed, random, orders, showUntil: orders.map(() => SHOW),
    placed: TARGETS.map(() => []), complete: 0, pieces: 0,
    score: 0, combo: 0, calm: 0, answers: 0, asked: 0, errors: 0, consults: 0,
    asking: false, askUntil: 0, nextAsk: ASK_EVERY,
    kichi: {
      phase: 'fuera', place: null, until: 0, visits: 0, taken: 0, stopped: 0, last: null,
      // una o dos pasadas; la primera, apenas haya uno o dos condimentos puestos
      plan: random() < .5 ? 1 : 2, after: random() < .5 ? 1 : 2, readyAt: null, again: 19 + random() * 7,
    },
    result: null,
  }
}

const condiment = (s, index) => index < SEATS ? s.orders[index] : null
const served = (s, index) => s.placed[index].includes(condiment(s, index))
const seats = Array.from({ length: SEATS }, (_, i) => i)

export function missing(s, index) {
  const target = TARGETS[index]
  if (!target) return []
  const wanted = index < SEATS ? [...target.items, condiment(s, index)] : target.items
  return wanted.filter(item => !s.placed[index].includes(item))
}

/** ¿El lugar está mostrando su pedido ahora? */
export function visible(s, index) {
  return index < SEATS && !served(s, index) && s.t < s.showUntil[index]
}

/** Volver a preguntar: lo muestra otra vez, con un costo chico. */
export function consult(s, index) {
  if (s.result || !(index >= 0 && index < SEATS) || served(s, index) || visible(s, index)) return false
  s.showUntil[index] = s.t + SHOW
  s.consults++
  s.score = Math.max(0, s.score - 20)
  return true
}

function ask(s) {
  s.asking = true
  s.asked++
  s.askUntil = Math.min(DURATION, s.t + ANSWER_WINDOW)
  s.nextAsk = s.t + ASK_EVERY
}

function finish(s) {
  const mesaLista = s.pieces === TOTAL
  const limpia = s.errors === 0 && s.consults <= 1 && s.kichi.taken === 0
  const stars = mesaLista && limpia && s.answers > 0 && s.answers * 2 >= s.asked ? 3 :
    (mesaLista || s.complete >= 3) && s.errors <= 2 ? 2 : 1
  s.asking = false
  s.kichi.phase = 'fuera'
  s.result = {
    stars, elapsed: Math.round(s.t * 10) / 10,
    medal: ['¡Guardame un lugar!', '¡A sentarse!', '¡Mesa de lujo!'][stars - 1],
    flags: { mesaLista, respuestasZeLois: s.answers, lugaresCompletos: s.complete },
  }
}

// La mesa completa cierra la ronda, pero no antes del remate de Ze Lois ni de la pasada de Kichi.
function close(s) {
  if (s.result || s.pieces < TOTAL || s.asking || s.kichi.phase === 'viene') return
  if (!s.asked) ask(s)
  else if (s.kichi.visits > 0) finish(s)
}

export function place(s, index, selected) {
  if (s.result) return null
  const wanted = missing(s, index)
  if (!wanted.length) return null
  // Sin nada en la mano solo se apoya lo obvio: el condimento nunca se regala.
  const item = selected ?? (wanted.length === 1 && !CONDIMENTS.includes(wanted[0]) ? wanted[0] : null)
  if (!wanted.includes(item)) {
    if (CONDIMENTS.includes(item) && wanted.includes(condiment(s, index))) {
      s.errors++
      s.combo = 0
      s.score = Math.max(0, s.score - 30)
    }
    return null
  }

  s.placed[index].push(item)
  s.pieces++
  if (index < SEATS && wanted.length === 1) s.complete++
  s.score += (CONDIMENTS.includes(item) ? 80 : 50) + Math.min(5, s.combo) * 5
  s.combo++
  close(s)
  return item
}

export function answer(s) {
  if (s.result || !s.asking || s.t >= s.askUntil) return false
  s.asking = false
  s.answers++
  s.calm = Math.min(100, s.calm + 25)
  s.combo++
  s.score += 100 + Math.min(5, s.combo) * 10
  close(s)
  return true
}

export function stopKichi(s) {
  const k = s.kichi
  if (s.result || k.phase !== 'viene') return false
  k.phase = 'fuera'
  k.last = 'frenado'
  k.stopped++
  s.score += 75
  close(s)
  return true
}

function takeAway(s) {
  const k = s.kichi, i = k.place
  k.phase = 'fuera'
  k.last = 'sacado'
  if (served(s, i)) {
    if (!missing(s, i).length) s.complete--
    s.placed[i] = s.placed[i].filter(item => item !== s.orders[i])
    s.pieces--
    k.taken++
    s.combo = 0
    s.showUntil[i] = s.t
  }
  close(s)
}

function sendKichi(s) {
  const k = s.kichi
  if (k.phase !== 'fuera' || s.asking || k.visits >= k.plan || s.t < SHOW) return
  const puestos = seats.filter(i => served(s, i))
  if (!puestos.length) return
  if (!k.visits) {
    if (k.readyAt === null && puestos.length >= k.after) k.readyAt = s.t + .8
    if (k.readyAt === null || s.t < k.readyAt) return
  } else if (s.t < k.again || s.pieces === TOTAL) return
  // Nunca encima de Ze Lois: solo sale si llega antes de la próxima pregunta.
  const vuelvePreguntar = !(s.pieces === TOTAL && s.asked)
  if (vuelvePreguntar && s.nextAsk - s.t < KICHI_WARN + .4) return
  if (s.t + KICHI_WARN > DURATION - .5) return
  k.phase = 'viene'
  k.visits++
  k.last = null
  k.place = puestos[Math.floor(s.random() * puestos.length)]
  k.until = s.t + KICHI_WARN
  k.again = Math.max(k.again, k.until + 6)
}

export function step(s, dt) {
  if (s.result || !Number.isFinite(dt) || dt <= 0) return
  const until = Math.min(DURATION, s.t + dt)
  while (!s.result && s.t < until) {
    const coming = s.kichi.phase === 'viene'
    const done = s.pieces === TOTAL && s.asked > 0
    let next = s.asking ? s.askUntil : coming || done ? Infinity : s.nextAsk
    if (coming) next = Math.min(next, s.kichi.until)
    const limit = Math.min(until, s.t + .05)
    s.t = limit + 1e-9 >= next ? next : limit

    if (s.asking) {
      if (s.t >= s.askUntil) {
        s.asking = false
        s.calm = Math.max(0, s.calm - 10)
        s.combo = 0
      }
    } else if (s.kichi.phase !== 'viene' && !done && s.t >= s.nextAsk) ask(s)
    if (s.kichi.phase === 'viene' && s.t >= s.kichi.until) takeAway(s)
    sendKichi(s)
    close(s)
    if (s.t >= DURATION - 1e-9 && !s.result) finish(s)
  }
}
