/**
 * Cap. 2 · «Aplauso para el asador» — reglas puras y determinísticas.
 *
 * Sin DOM, sin timers, sin Math.random: todo avanza con step(state, dt)
 * y las acciones del jugador (tapFire / tapCut / tapLois). La vista
 * (cap2-asado.mjs) solo dibuja el estado y consume drainEvents().
 *
 * Fase 1 «Brasas» (~10 s): avivar el fuego y mantenerlo en zona verde.
 * Fase 2 «Parrilla» (~35 s): 4 cortes, dar vuelta y sacar a punto.
 * Lois merodea la parrilla; Ze Lois y Cepi comentan desde los costados.
 */
import { computeStars } from './contrato.mjs'

export const FIRE = Object.freeze({
  duration: 10,
  greenMin: 45,
  greenMax: 75,
  flare: 100,
  hotWarn: 86,
  startHeat: 18,
  startHeatCarbonSeco: 42,
  fanBoost: 11,
  decayBase: 6,
  decayPerHeat: 0.08,
  carbonSecoDecay: 0.6,
  flareResetHeat: 62,
  rhythmMin: 0.38,
  rhythmMax: 1.1,
  greenFullRatio: 0.8,
})

export const GRILL = Object.freeze({
  duration: 35,
  transition: 1.2,
  earlyGuard: 0.25,
  flipStart: 0.08,
  crudoMax: 0.6,
  jugosoMax: 0.82,
  perfectoMax: 1.02,
  burn: 1.3,
  loisSchedule: Object.freeze([9, 18, 26]),
  loisApproach: 3.4,
})

export const CUTS = Object.freeze([
  Object.freeze({ id: 'chorizo', name: 'Chorizo', sideTime: 6.5, enterAt: 0, slot: 0 }),
  Object.freeze({ id: 'vacio', name: 'Vacío', sideTime: 9, enterAt: 0.5, slot: 1 }),
  Object.freeze({ id: 'tira', name: 'Tira de asado', sideTime: 12.5, enterAt: 6, slot: 2 }),
  Object.freeze({ id: 'provoleta', name: 'Provoleta', sideTime: 6.5, enterAt: 21, slot: 3 }),
])

export const GRADE_POINTS = Object.freeze({ perfecto: 50, jugoso: 32, pasado: 18, crudo: 6, quemado: 0, robado: 0 })

export const GRADE_LABEL = Object.freeze({
  perfecto: '¡A punto!',
  jugoso: 'Jugoso',
  pasado: 'Pasadito',
  crudo: 'Crudo',
  quemado: '¡Al carbón!',
  robado: '¡Se lo llevó Lois!',
})

export const LINES = Object.freeze({
  cepiCarbon: 'Ya traje el carbón',
  cepiCarbonSeco: 'Ya traje el carbón… ¡y seco!',
  zeloisFuego: 'Fuego tranquilo, Lale',
  zeloisAroma: '¡Ese olor ya llegó a la esquina!',
  laleParrilla: '¡Adentro los cortes!',
  lalePunto: '¡Sale a punto!',
  laleLois: '¡Lois, andá a buscar la pelota!',
  loisBark: '¡Guau! (huele a vacío)',
  zeloisQuemado: '¡Lale, se quema!',
  zeloisAplauso: '¡Aplauso para el asador!',
})

const TERMINAL = new Set(['servido', 'quemado', 'robado', 'sinServir'])
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const round1 = (v) => Math.round(v * 10) / 10

function rngNext(s) {
  // mulberry32 sobre s.seed (determinístico y serializable)
  s.seed = (s.seed + 0x6d2b79f5) >>> 0
  let t = s.seed
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

function emit(s, ev) {
  s.events.push({ ...ev, t: round1(s.t) })
  return ev
}

function say(s, who, text) {
  return emit(s, { type: 'say', who, text })
}

export function heatZone(heat) {
  if (heat < 15) return 'apagado'
  if (heat < FIRE.greenMin) return 'tibio'
  if (heat <= FIRE.greenMax) return 'verde'
  return 'fuerte'
}

export function gradeFor(p) {
  if (p < GRILL.crudoMax) return 'crudo'
  if (p < GRILL.jugosoMax) return 'jugoso'
  if (p <= GRILL.perfectoMax) return 'perfecto'
  if (p < GRILL.burn) return 'pasado'
  return 'quemado'
}

export function brasaFactor(heat) {
  if (heat < FIRE.greenMin) return 0.85
  if (heat > FIRE.greenMax) return 1.15
  return 1
}

export function createAsado({ carbonSeco = false, seed = 2026 } = {}) {
  const seco = carbonSeco === true
  const s = {
    carbonSeco: seco,
    seed: seed >>> 0,
    phase: 'fuego',
    t: 0,
    phaseT: 0,
    heat: seco ? FIRE.startHeatCarbonSeco : FIRE.startHeat,
    greenTime: 0,
    flares: 0,
    apagones: 0,
    wasOut: false,
    lastFanAt: -9,
    lastWarnAt: -9,
    combo: 0,
    bestCombo: 0,
    fans: 0,
    brasa: 1,
    cuts: CUTS.map((c) => ({ ...c, state: 'espera', side: 1, p: 0, grades: [], smoking: false, flippedAt: -9 })),
    lois: { next: 0, active: false, progress: 0, side: 'left', target: null, shoos: 0, steals: 0 },
    events: [],
    result: null,
  }
  say(s, 'cepi', seco ? LINES.cepiCarbonSeco : LINES.cepiCarbon)
  return s
}

export function drainEvents(s) {
  const out = s.events
  s.events = []
  return out
}

export function phaseRemaining(s) {
  if (s.phase === 'fuego') return Math.max(0, FIRE.duration - s.phaseT)
  if (s.phase === 'transicion') return Math.max(0, GRILL.transition - s.phaseT)
  if (s.phase === 'parrilla') return Math.max(0, GRILL.duration - s.phaseT)
  return 0
}

function fillGrades(cut, grade) {
  while (cut.grades.length < 2) cut.grades.push(grade)
}

function stepFire(s, dt) {
  const decay = (FIRE.decayBase + s.heat * FIRE.decayPerHeat) * (s.carbonSeco ? FIRE.carbonSecoDecay : 1)
  s.heat = Math.max(0, s.heat - decay * dt)
  if (heatZone(s.heat) === 'verde') s.greenTime += dt
  if (s.heat <= 0 && !s.wasOut) {
    s.wasOut = true
    s.apagones++
    s.combo = 0
    emit(s, { type: 'apagado' })
  } else if (s.heat > 10) {
    s.wasOut = false
  }
  if (s.phaseT >= 3 && s.lastWarnAt < 0) {
    s.lastWarnAt = s.t
    say(s, 'zelois', LINES.zeloisFuego)
  }
  if (s.phaseT >= FIRE.duration) {
    s.brasa = brasaFactor(s.heat)
    s.phase = 'transicion'
    s.phaseT = 0
    emit(s, { type: 'phase', phase: 'transicion', brasa: s.brasa })
  }
}

function pickLoisTarget(s) {
  let best = null
  for (const c of s.cuts) {
    if (c.state !== 'parrilla') continue
    if (!best || c.p + (c.side - 1) > best.p + (best.side - 1)) best = c
  }
  return best
}

function stepGrill(s, dt) {
  for (const c of s.cuts) {
    const entering = c.state === 'espera' && s.phaseT >= c.enterAt
    if (entering) {
      c.state = 'parrilla'
      emit(s, { type: 'cut-in', id: c.id })
    }
    if (c.state !== 'parrilla') continue
    const cookingTime = entering ? s.phaseT - c.enterAt : dt
    const previous = c.p
    c.p += (cookingTime * s.brasa) / c.sideTime
    if (previous < GRILL.jugosoMax && c.p >= GRILL.jugosoMax) {
      emit(s, { type: 'ready', id: c.id })
    }
    if (!c.smoking && c.p > GRILL.perfectoMax) {
      c.smoking = true
      emit(s, { type: 'smoking', id: c.id })
    }
    if (c.p >= GRILL.burn) {
      c.state = 'quemado'
      fillGrades(c, 'quemado')
      emit(s, { type: 'burn', id: c.id })
      say(s, 'zelois', LINES.zeloisQuemado)
    }
  }

  const L = s.lois
  const sched = GRILL.loisSchedule
  if (!L.active && L.next < sched.length && s.phaseT >= sched[L.next]) {
    L.next++
    const target = pickLoisTarget(s)
    if (target) {
      L.active = true
      L.progress = 0
      L.side = rngNext(s) < 0.5 ? 'left' : 'right'
      L.target = target.id
      emit(s, { type: 'lois-in', side: L.side, target: target.id })
      say(s, 'lois', LINES.loisBark)
    }
  }
  if (L.active) {
    L.progress += dt / GRILL.loisApproach
    if (L.progress >= 1) {
      L.active = false
      L.progress = 0
      let cut = s.cuts.find((c) => c.id === L.target && c.state === 'parrilla') || pickLoisTarget(s)
      if (cut) {
        cut.state = 'robado'
        fillGrades(cut, 'robado')
        L.steals++
        emit(s, { type: 'lois-steal', id: cut.id })
      } else {
        emit(s, { type: 'lois-leave' })
      }
      L.target = null
    }
  }

  const allDone = s.cuts.every((c) => TERMINAL.has(c.state))
  if (allDone || s.phaseT >= GRILL.duration) finish(s)
}

function finish(s) {
  for (const c of s.cuts) {
    if (!TERMINAL.has(c.state)) {
      c.state = 'sinServir'
      fillGrades(c, 'crudo')
    }
  }
  if (s.lois.active) {
    s.lois.active = false
    emit(s, { type: 'lois-leave' })
  }
  s.phase = 'fin'
  s.result = computeResult(s)
  if (s.result.stars >= 2) say(s, 'zelois', LINES.zeloisAplauso)
  emit(s, { type: 'finish', result: s.result })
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
  s.phaseT += d
  if (s.phase === 'fuego') stepFire(s, d)
  else if (s.phase === 'transicion') {
    if (s.phaseT >= GRILL.transition) {
      s.phase = 'parrilla'
      s.phaseT = 0
      emit(s, { type: 'phase', phase: 'parrilla' })
      say(s, 'lale', LINES.laleParrilla)
      stepGrill(s, 0)
    }
  } else if (s.phase === 'parrilla') stepGrill(s, d)
}

export function tapFire(s) {
  if (s.phase !== 'fuego') return null
  const interval = s.t - s.lastFanAt
  s.lastFanAt = s.t
  s.fans++
  s.heat += FIRE.fanBoost
  if (s.heat >= FIRE.flare) {
    s.flares++
    s.combo = 0
    s.heat = FIRE.flareResetHeat
    emit(s, { type: 'flare' })
    if (s.t - s.lastWarnAt > 2) {
      s.lastWarnAt = s.t
      say(s, 'zelois', LINES.zeloisFuego)
    }
    return { type: 'flare' }
  }
  const zone = heatZone(s.heat)
  if (zone === 'verde' && interval >= FIRE.rhythmMin && interval <= FIRE.rhythmMax) s.combo++
  else if (zone !== 'verde' || interval < FIRE.rhythmMin) s.combo = 0
  s.bestCombo = Math.max(s.bestCombo, s.combo)
  if (zone === 'fuerte' && s.heat >= FIRE.hotWarn && s.t - s.lastWarnAt > 2.5) {
    s.lastWarnAt = s.t
    say(s, 'zelois', LINES.zeloisFuego)
  }
  return emit(s, { type: 'fan', heat: round1(s.heat), zone, combo: s.combo })
}

export function tapCut(s, id) {
  if (s.phase !== 'parrilla') return null
  const c = s.cuts.find((x) => x.id === id)
  if (!c || c.state !== 'parrilla') return null
  if (c.p < GRILL.earlyGuard) return emit(s, { type: 'early', id })
  const grade = gradeFor(c.p)
  c.grades.push(grade)
  c.smoking = false
  if (c.side === 1) {
    const p = c.p // cocción de la cara que queda arriba: la vista la necesita para dibujar el corte
    c.side = 2
    c.p = GRILL.flipStart
    c.flippedAt = s.t
    return emit(s, { type: 'flip', id, grade, p })
  }
  c.state = 'servido'
  const perfect = c.grades.every((g) => g === 'perfecto')
  const ev = emit(s, { type: 'serve', id, grade, perfect })
  if (perfect) say(s, 'lale', LINES.lalePunto)
  if (s.cuts.every((x) => TERMINAL.has(x.state))) finish(s)
  return ev
}

export function tapLois(s) {
  if (s.phase !== 'parrilla' || !s.lois.active) return null
  s.lois.active = false
  s.lois.progress = 0
  s.lois.target = null
  s.lois.shoos++
  const ev = emit(s, { type: 'lois-shoo' })
  say(s, 'lale', LINES.laleLois)
  return ev
}

export function computeResult(s) {
  const greenRatio = clamp(s.greenTime / (FIRE.duration * FIRE.greenFullRatio), 0, 1)
  const fireScore = clamp(Math.round(greenRatio * 100) - s.flares * 12 - s.apagones * 10, 0, 100)
  let pts = 0
  for (const c of s.cuts) for (const g of c.grades.slice(0, 2)) pts += GRADE_POINTS[g] || 0
  const grillScore = clamp(Math.round((pts / (CUTS.length * 100)) * 100) + s.lois.shoos * 4, 0, 100)
  const total = Math.round(fireScore * 0.3 + grillScore * 0.7)
  const stars = computeStars(total, { two: 55, three: 80 })
  const cortesPerfectos = s.cuts.filter((c) => c.grades.length === 2 && c.grades.every((g) => g === 'perfecto')).length
  const asadoAPunto = s.cuts.every((c) => c.state === 'servido' && c.grades.every((g) => g === 'perfecto' || g === 'jugoso'))
  const quemados = s.cuts.filter((c) => c.state === 'quemado').length
  let medal = 'Asado en marcha'
  if (stars === 3 && cortesPerfectos >= 3) medal = 'Aplauso para el asador'
  else if (asadoAPunto) medal = 'Asado a punto'
  else if (s.lois.steals > 0) medal = 'Lois comió primero'
  else if (quemados > 0) medal = 'Al carbón, Lale'
  return {
    stars,
    medal,
    elapsed: round1(s.t),
    flags: { asadoAPunto, cortesPerfectos },
    score: { total, fire: fireScore, grill: grillScore },
    stats: {
      flares: s.flares,
      apagones: s.apagones,
      bestCombo: s.bestCombo,
      loisShoos: s.lois.shoos,
      loisSteals: s.lois.steals,
      quemados,
      grades: Object.fromEntries(s.cuts.map((c) => [c.id, c.grades.slice(0, 2)])),
    },
  }
}

/** Resultado listo para onFinish(...) del contrato (sin campos extra). */
export function toFinishPayload(result) {
  return {
    stars: result.stars,
    medal: result.medal,
    elapsed: result.elapsed,
    flags: { asadoAPunto: Boolean(result.flags.asadoAPunto), cortesPerfectos: result.flags.cortesPerfectos | 0 },
  }
}
