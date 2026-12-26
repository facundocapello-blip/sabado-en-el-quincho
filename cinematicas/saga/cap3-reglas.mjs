/** Poner la mesa · la vajilla queda en el lugar de destino desde el toque válido. */
import { getChapterMeta } from './contrato.mjs'

export const DURATION = getChapterMeta('cap3').targetSeconds
export const ASK_EVERY = 9
export const ANSWER_WINDOW = 3.6
const setting = Object.freeze(['plato', 'vaso'])
// Lugares sobre el fondo cap3-mesa.webp (los calcula arte/garincito/mesa.py); size los achica hacia el fondo
export const TARGETS = Object.freeze([
  { nx: .426, ny: .464, size: .8, items: setting },
  { nx: .391, ny: .569, size: .95, items: setting },
  { nx: .342, ny: .719, size: 1.15, items: setting },
  { nx: .574, ny: .464, size: .8, items: setting },
  { nx: .609, ny: .569, size: .95, items: setting },
  { nx: .658, ny: .719, size: 1.15, items: setting },
  { nx: .5, ny: .569, size: .95, items: Object.freeze(['ensaladera']) },
  { nx: .5, ny: .719, size: 1.15, items: Object.freeze(['panera']) },
].map(Object.freeze))

export function createMesa() {
  return {
    t: 0, placed: TARGETS.map(() => []), complete: 0, pieces: 0,
    score: 0, combo: 0, calm: 0, answers: 0, asked: 0,
    asking: false, askUntil: 0, nextAsk: ASK_EVERY, result: null,
  }
}

export function missing(s, index) {
  return TARGETS[index]?.items.filter(item => !s.placed[index].includes(item)) ?? []
}

function ask(s) {
  s.asking = true
  s.asked++
  s.askUntil = Math.min(DURATION, s.t + ANSWER_WINDOW)
  s.nextAsk = s.t + ASK_EVERY
}

function finish(s) {
  const mesaLista = s.pieces === 14
  const stars = mesaLista && s.answers > 0 && s.answers * 2 >= s.asked ? 3 :
    mesaLista || s.complete >= 4 ? 2 : 1
  s.asking = false
  s.result = {
    stars, elapsed: Math.round(s.t * 10) / 10,
    medal: ['¡Guardame un lugar!', '¡A sentarse!', '¡Mesa de lujo!'][stars - 1],
    flags: { mesaLista, respuestasZeLois: s.answers, lugaresCompletos: s.complete },
  }
}

export function place(s, index, selected) {
  if (s.result) return null
  const wanted = missing(s, index)
  const item = selected ?? (wanted.length === 1 ? wanted[0] : null)
  if (!wanted.includes(item)) return null

  s.placed[index].push(item)
  s.pieces++
  if (index < 6 && wanted.length === 1) s.complete++
  s.score += 50 + Math.min(5, s.combo) * 5
  s.combo++
  // Si la mesa se arma en menos de 9 s, adelantar el remate de Ze Lois.
  // No obligar a mirar la mesa ya lista hasta que se agote el reloj.
  if (s.pieces === 14) {
    if (!s.asked) ask(s)
    else if (!s.asking) finish(s)
  }
  return item
}

export function answer(s) {
  if (s.result || !s.asking || s.t >= s.askUntil) return false
  s.asking = false
  s.answers++
  s.calm = Math.min(100, s.calm + 25)
  s.combo++
  s.score += 100 + Math.min(5, s.combo) * 10
  if (s.pieces === 14) finish(s)
  return true
}

export function step(s, dt) {
  if (s.result || !Number.isFinite(dt) || dt <= 0) return
  const until = Math.min(DURATION, s.t + dt)
  while (!s.result && s.t < until) {
    const next = s.asking ? s.askUntil : s.nextAsk
    s.t = until + 1e-9 >= next ? next : until
    if (s.t >= next) {
      if (s.asking) {
        s.asking = false
        s.calm = Math.max(0, s.calm - 10)
        s.combo = 0
        if (s.pieces === 14) finish(s)
      } else ask(s)
    }
    if (s.t >= DURATION - 1e-9) finish(s)
  }
}
