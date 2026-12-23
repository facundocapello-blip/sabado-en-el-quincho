/**
 * Reglas puras del almuerzo continuo. Sin DOM ni relojes: todo sale de avanzar(dt).
 * Las dos mellis tienen hambre por su cuenta y los sucesos se enciman con ellas.
 */
import { BASE } from './variantes.mjs'
export const R = BASE
export const LADOS = Object.freeze(['ema', 'valen'])
const otra = (q) => (q === 'ema' ? 'valen' : 'ema')

export function crear({ seed = 1, regla = BASE } = {}) {
  const s = {
    r: regla,
    t: 0, seed: seed >>> 0, puntos: 0, combo: 0, mejorCombo: 0, estrellas: 0, bocados: 0, robos: 0, enojo: 0,
    fin: false, especial: null, proximo: regla.especial, ultimo: 0, pedidos: 0, ultima: null, presentado: false, mazo: [], toques: {}, eventos: [],
    mellis: { ema: nueva('juega', regla.primero[0], regla.zona), valen: nueva('juega', regla.primero[1], regla.zona) },
  }
  return s
}
const nueva = (fase, dur, zona) => ({ fase, e: 0, dur, zona, justo: false })
const emitir = (s, tipo, d = {}) => s.eventos.push({ tipo, ...d })
export const sacar = (s) => s.eventos.splice(0)
export function azar(s) { // mulberry32
  let t = (s.seed = (s.seed + 0x6D2B79F5) >>> 0)
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
/** Sube rápido al principio y se aplana: 0 al sentarse, ~0.63 al minuto y pico. */
export const nivel = (s) => 1 - Math.exp(-s.t / s.r.sube)
export const multi = (s) => Math.min(5, 1 + Math.floor(s.combo / 5))
export const avance = (m) => (m.fase === 'pide' ? Math.min(1, m.e / m.dur) : 0)
export const enZona = (m) => m.fase === 'pide' && avance(m) >= m.zona

function fase(s, q, f, dur) { Object.assign(s.mellis[q], { fase: f, e: 0, dur }) }
const descanso = (s, [a, b, c] = s.r.descanso) => (a + b * azar(s)) * (1 - c * nivel(s))
const hambre = (s) => (s.r.hambre[0] - s.r.hambre[1] * nivel(s)) * (.88 + .24 * azar(s))

function sumar(s, base) { const n = base * multi(s); s.puntos += n; return n }
function racha(s) { s.combo++; s.mejorCombo = Math.max(s.mejorCombo, s.combo) }
function fallar(s, motivo, quien, roba, cuanto = s.r.falla) {
  if (s.combo > 2) emitir(s, 'cortaRacha', { combo: s.combo })
  s.combo = Math.floor(s.combo * s.r.conserva)
  s.enojo = Math.min(100, s.enojo + cuanto)
  if (roba) s.robos++
  emitir(s, roba ? 'roba' : 'falla', { motivo, quien })
  if (s.enojo >= 100) { s.fin = true; emitir(s, 'fin') }
}

/** Toque sobre una melli. `mouse`: con un solo puntero se da más margen para la pizza. */
export function tocar(s, q, { mouse = false } = {}) {
  if (s.fin) return
  const esp = s.especial
  if (esp?.tipo === 'comparte') return // todavía no llegó la pizza
  if (esp?.tipo === 'pizza') {
    if (esp.lista) return
    s.toques[q] = s.t
    const o = s.toques[otra(q)]
    if (o !== undefined && s.t - o <= (mouse ? s.r.dosManosMouse : s.r.dosManos)) {
      esp.lista = true; esp.e = 0; esp.dur = s.r.besos
      racha(s)
      s.enojo = Math.max(0, s.enojo - s.r.alivioBeso)
      emitir(s, 'beso', { puntos: sumar(s, 300) })
      for (const l of LADOS) fase(s, l, 'besa', s.r.besos)
    } else emitir(s, 'mitad', { quien: q })
    return
  }
  const m = s.mellis[q]
  if (m.fase === 'pide') {
    m.justo = enZona(m)
    s.bocados++
    let puntos
    if (m.justo) {
      racha(s); s.estrellas++
      s.enojo = Math.max(0, s.enojo - s.r.alivio)
      puntos = sumar(s, 100)
    } else puntos = sumar(s, 40)
    emitir(s, 'cuchara', { quien: q, justo: m.justo, puntos })
    fase(s, q, 'vuela', s.r.vuela)
  } else if (m.fase === 'juega' && m.e > .16) {
    if (!s.r.castiga) { emitir(s, 'todavia', { quien: q }); return }
    // Todavía no tenía hambre: manotazo a la cuchara y fiesta para Lois.
    fallar(s, '¡Todavía no!', q, true, s.r.fallaTemprano)
    if (!s.fin) fase(s, q, 'enoja', s.r.enoja * .8)
  }
}
/** Toque sobre el vaso o el tenedor. */
export function frenar(s) {
  const esp = s.especial
  if (s.fin || !esp || esp.lista || ['pizza', 'comparte'].includes(esp.tipo)) return false
  esp.lista = true; esp.alFrenar = esp.e / esp.dur; esp.e = 0; esp.dur = .45
  racha(s)
  emitir(s, 'frenado', { que: esp.tipo, quien: esp.quien, puntos: sumar(s, 120) })
  return true
}

function sacarCarta(s) {
  if (!s.mazo.length) {
    s.mazo = ['vaso', 'tenedor', 'pizza', azar(s) < .5 ? 'vaso' : 'tenedor']
    for (let i = 3; i > 0; i--) { const j = Math.floor(azar(s) * (i + 1)); [s.mazo[i], s.mazo[j]] = [s.mazo[j], s.mazo[i]] }
    // La primera vez se presentan de a uno y la pizza va primero, para que nadie se la pierda.
    if (!s.presentado) { s.presentado = true; s.mazo = ['tenedor', 'vaso', 'pizza'] }
  }
  return s.mazo.pop()
}

/** Al principio pide una sola por vez, con aire para ver cómo reaccionó la anterior. */
function puede(s, q) {
  if (s.espera) return false // la pizza necesita a las dos libres
  if (s.r.limpio && s.especial) return false
  if (s.t >= s.r.solo) return true
  const o = s.mellis[otra(q)]
  if (s.ultima === q && o.fase === 'juega' && o.e >= o.dur) return false // le toca a la hermana
  return ['juega', 'espera'].includes(o.fase) && s.t - s.ultimo >= s.r.respiro
}

export function avanzar(s, dt) {
  if (s.fin || !(dt > 0)) return
  dt = Math.min(.1, dt)
  s.t += dt
  const pizza = ['pizza', 'comparte'].includes(s.especial?.tipo)
  // Si nadie pide nada, el próximo pedido se apura: no hay ratos muertos.
  const quieto = !s.especial && LADOS.every((q) => s.mellis[q].fase !== 'pide')
  for (const q of LADOS) {
    const m = s.mellis[q]
    if (quieto && m.fase === 'juega') m.e += dt * s.r.apuro
    if (pizza && (m.fase === 'juega' || m.fase === 'pide')) { fase(s, q, 'espera', 99); continue }
    m.e += dt
    if (m.e < m.dur) continue
    if (m.fase === 'juega') {
      if (!puede(s, q)) { m.e = m.dur; continue }
      fase(s, q, 'pide', hambre(s) * (s.pedidos++ ? 1 : s.r.estreno)); s.ultima = q; emitir(s, 'pide', { quien: q })
    } else if (m.fase === 'pide') {
      fallar(s, '¡Se cansó!', q, true)
      if (s.fin) return
      fase(s, q, 'enoja', s.r.enoja)
    } else if (m.fase === 'vuela') {
      fase(s, q, 'come', s.r.come); emitir(s, 'come', { quien: q, justo: m.justo })
    } else if (!pizza || m.fase !== 'besa') { fase(s, q, 'juega', descanso(s)); s.ultimo = s.t }
  }
  const esp = s.especial
  if (esp) {
    esp.e += dt
    if (esp.tipo === 'comparte') {
      if (esp.e >= esp.dur) {
        s.toques = {}
        s.especial = { tipo: 'pizza', quien: null, e: 0, dur: s.r.pizza * (1 - .22 * nivel(s)), lista: false }
        emitir(s, 'especial', { que: 'pizza', quien: null })
      }
    } else if (esp.e >= esp.dur) {
      const [a, b, c] = s.r.entre
      s.especial = null; s.ultimo = s.t
      s.proximo = s.t + (a + b * azar(s)) * (1 - c * nivel(s))
      if (esp.tipo === 'pizza') for (const q of LADOS) if (['espera', 'besa'].includes(s.mellis[q].fase)) fase(s, q, 'juega', .25 + descanso(s))
      if (!esp.lista) {
        if (esp.tipo === 'pizza') fallar(s, '¡Voló la pizza!', null, true)
        else fallar(s, esp.tipo === 'vaso' ? '¡Al piso!' : '¡Carne no!', esp.quien, false)
        if (!s.fin && esp.tipo === 'tenedor') fase(s, esp.quien, 'enoja', s.r.enoja)
      }
    }
  } else if (s.t >= s.proximo) {
    s.espera ||= sacarCarta(s)
    const libres = LADOS.every((q) => ['juega', 'espera'].includes(s.mellis[q].fase))
    if (libres || (s.espera !== 'pizza' && !s.r.limpio)) {
      // Antes de la pizza se avisa que hay que compartir.
      const tipo = s.espera === 'pizza' ? 'comparte' : s.espera
      s.espera = null
      s.toques = {}
      const quien = tipo === 'comparte' ? null : LADOS[Math.floor(azar(s) * 2)]
      s.especial = { tipo, quien, e: 0, dur: tipo === 'comparte' ? s.r.comparte : s.r[tipo] * (1 - .22 * nivel(s)), lista: false }
      emitir(s, 'especial', { que: tipo, quien })
    }
    // Vaso y tenedor no frenan el hambre: solo la pizza hace esperar.
    else if (s.espera !== 'pizza' && !s.r.limpio) s.espera = null
  }
}
