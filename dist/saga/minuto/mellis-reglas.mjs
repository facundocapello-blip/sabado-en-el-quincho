/**
 * El sábado en un minuto · «Las mellis» — reglas puras y determinísticas.
 *
 * Sin DOM, sin timers y sin Math.random: el tiempo entra por avanzar(s, dt), la
 * única acción es tocar(s) y la vista consume sacarEventos(s).
 *
 * La cuchara-avioncito va y viene entre Ema (−1) y Valen (1). Cada bocado se
 * resuelve una sola vez: acierto, puré en la nariz o fastidio por esperar.
 */
export const REGLAS = Object.freeze({
  bocados: 6,
  periodo: 1.6,
  acelera: 0.92,
  periodoMin: 1.3,
  periodoCompartir: 2.2,
  zona: 0.75,
  centro: 0.45,
  muestra: 1.9,
  muestraToque: 0.9,
  aviso: 0.5,
  espera: 2.2,
  reaccion: 0.9,
  avisoCompartir: 0.7,
  compartir: 3.5,
  remate: 2,
  dtMax: 0.1,
  panza: Object.freeze([1, 3, 5]),
})

const otra = (id) => (id === 'ema' ? 'valen' : 'ema')

function azar(seed) {
  let a = (Number(seed) || 0) >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function sortear(seed) {
  const r = azar(seed)
  const orden = []
  while (orden.length < REGLAS.bocados) {
    const n = orden.length
    const repetida = n > 1 && orden[n - 1] === orden[n - 2]
    orden.push(repetida ? otra(orden[n - 1]) : r() < 0.5 ? 'ema' : 'valen')
  }
  return Object.freeze(orden)
}

const emitir = (s, tipo, extra) => s.eventos.push({ tipo, ...extra })

function pasar(s, fase, sobra = 0) {
  s.fase = fase
  s.edad = sobra
}

function avisar(s, sobra) {
  s.quien = s.orden[s.indice]
  pasar(s, 'aviso', sobra)
  emitir(s, 'aviso', { quien: s.quien })
}

export function crearMellis({ seed = 2026, muestra = true } = {}) {
  const s = {
    t: 0, fase: '', edad: 0, orden: sortear(seed), indice: 0, quien: null,
    periodo: REGLAS.periodo,
    // Con muestra, la cuchara llega sobre Ema justo cuando toca el dedo dibujado.
    giro: muestra ? 1 - REGLAS.muestraToque / REGLAS.periodo : 0.25,
    errores: 0, manchas: { ema: 0, valen: 0 }, limpio: false, eventos: [],
  }
  if (muestra) {
    pasar(s, 'muestra')
    emitir(s, 'muestra')
  } else avisar(s, 0)
  return s
}

/** −1 sobre Ema, 1 sobre Valen. */
export const posCuchara = (s) => -Math.cos(s.giro * 2 * Math.PI)

/** ¿La cuchara está ahora sobre la boca que le toca? */
export function enZona(s) {
  if (s.fase !== 'bocado') return false
  return posCuchara(s) * (s.quien === 'ema' ? -1 : 1) >= REGLAS.zona
}

export const nivelPanza = (errores) => REGLAS.panza.filter((n) => errores >= n).length

function cerrarCompartir(s, limpio) {
  s.limpio = limpio
  if (!limpio) {
    s.errores++
    for (const quien of ['ema', 'valen']) {
      s.manchas[quien]++
      emitir(s, 'pure', { quien })
    }
  }
  pasar(s, 'remate')
  emitir(s, 'beso', { limpio })
}

export function tocar(s) {
  if (s.fase === 'compartir') {
    const limpio = Math.abs(posCuchara(s)) <= REGLAS.centro
    cerrarCompartir(s, limpio)
    return limpio ? 'acierto' : 'error'
  }
  if (s.fase !== 'bocado') return null
  const bien = enZona(s)
  if (bien) {
    if (s.quien === 'ema') s.periodo = Math.max(REGLAS.periodoMin, s.periodo * REGLAS.acelera)
    emitir(s, 'acierto', { quien: s.quien })
  } else {
    const quien = posCuchara(s) < 0 ? 'ema' : 'valen'
    s.errores++
    s.manchas[quien]++
    emitir(s, 'pure', { quien })
  }
  pasar(s, 'reaccion')
  return bien ? 'acierto' : 'error'
}

export function avanzar(s, dtCrudo) {
  if (!(dtCrudo > 0) || s.fase === 'fin') return
  const dt = Math.min(REGLAS.dtMax, dtCrudo)
  s.t += dt
  s.edad += dt
  s.giro = (s.giro + dt / s.periodo) % 1
  const limite = REGLAS[s.fase === 'bocado' ? 'espera' : s.fase]

  if (s.fase === 'muestra' && s.edad >= REGLAS.muestraToque && s.edad - dt < REGLAS.muestraToque) emitir(s, 'muestraToque')
  if (s.edad < limite) return
  const sobra = s.edad - limite

  if (s.fase === 'muestra') avisar(s, sobra)
  else if (s.fase === 'aviso') {
    pasar(s, 'bocado', sobra)
    emitir(s, 'abre', { quien: s.quien })
  } else if (s.fase === 'bocado') {
    s.errores++
    emitir(s, 'fastidio', { quien: s.quien })
    pasar(s, 'reaccion', sobra)
  } else if (s.fase === 'reaccion') {
    s.indice++
    if (s.indice < REGLAS.bocados) avisar(s, sobra)
    else {
      s.quien = null
      s.periodo = REGLAS.periodoCompartir
      pasar(s, 'avisoCompartir', sobra)
      emitir(s, 'avisoCompartir')
    }
  } else if (s.fase === 'avisoCompartir') {
    pasar(s, 'compartir', sobra)
    emitir(s, 'compartir')
  } else if (s.fase === 'compartir') cerrarCompartir(s, false)
  else if (s.fase === 'remate') {
    pasar(s, 'fin')
    emitir(s, 'fin')
  }
}

export function sacarEventos(s) {
  return s.eventos.splice(0)
}
