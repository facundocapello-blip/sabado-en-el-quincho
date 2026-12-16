import test from 'node:test'
import assert from 'node:assert/strict'
import { CHAPTERS, createSession, normalizeResult } from '../dist/saga/contrato.mjs'
import { ELENCO, createCastHelper } from '../dist/saga/elenco.mjs'
import {
  LAVADO,
  PIEZAS,
  LINES,
  createLavado,
  step,
  scrub,
  burstScrub,
  rinse,
  cleanRatio,
  currentPiece,
  timeRemaining,
  drainEvents,
  toFinishPayload,
} from '../dist/saga/cap6-reglas.mjs'

const DT = 1 / 60

function advance(s, seconds, onTick) {
  const n = Math.round(seconds / DT)
  for (let i = 0; i < n && s.phase !== 'fin'; i++) {
    onTick?.(s)
    step(s, DT)
  }
  return s
}

/** Zigzag de esponja sobre toda la pieza, como lo haría un dedo. */
function zigzag(s, passes = 1) {
  for (let p = 0; p < passes; p++) {
    let dir = 1
    for (let y = -0.9; y <= 0.91; y += 0.3) {
      scrub(s, -0.95 * dir, y, 0.95 * dir, y)
      dir = -dir
    }
  }
}

function washCurrent(s) {
  for (let i = 0; i < 12 && currentPiece(s)?.state === 'bacha'; i++) zigzag(s)
}

function playAll(s, pause = 2) {
  while (s.phase !== 'fin') {
    washCurrent(s)
    advance(s, pause)
    rinse(s)
    advance(s, LAVADO.rinseTime + 0.05)
  }
  return s
}

// ---------------------------------------------------------------------------
// Reglas puras (cap6-reglas.mjs)
// ---------------------------------------------------------------------------
test('cap6: cinco piezas en orden y la tabla del asado es el jefe final', () => {
  const meta = CHAPTERS.find((c) => c.id === 'cap6')
  assert.equal(meta.modulePath, './cap6-platos.mjs')
  assert.equal(LAVADO.duration, meta.targetSeconds)
  assert.deepEqual(PIEZAS.map((p) => p.id), ['plato-chimi', 'plato-graso', 'fuente', 'vaso', 'tabla'])
  assert.deepEqual(PIEZAS.map((p) => p.prop), ['plato', 'plato', 'fuente', 'vaso', 'tabla'])
  assert.deepEqual(PIEZAS.filter((p) => p.boss).map((p) => p.id), ['tabla'])
  assert.equal(PIEZAS.at(-1).name, '¡La tabla del asado!')
})

test('cap6: arranca con la primera pieza en la bacha, toda sucia, y Cepi da el pie canónico', () => {
  const s = createLavado()
  assert.equal(currentPiece(s).id, 'plato-chimi')
  assert.equal(currentPiece(s).state, 'bacha')
  assert.equal(cleanRatio(currentPiece(s)), 0)
  assert.deepEqual(s.pieces.slice(1).map((p) => p.state), ['pila', 'pila', 'pila', 'pila'])
  const says = drainEvents(s).filter((e) => e.type === 'say')
  assert.deepEqual(says.map((e) => [e.who, e.text]), [['cepi', ELENCO.cepi.lines.dishes[0]]])
  assert.deepEqual(drainEvents(s), [])
})

test('cap6: frotar borra solo donde pasa la esponja', () => {
  const s = createLavado()
  const p = currentPiece(s)
  scrub(s, -0.9, -0.6, 0.9, -0.6)
  const at = (x, y) => p.grid[Math.floor(((y + 1) / 2) * LAVADO.gridSize) * LAVADO.gridSize + Math.floor(((x + 1) / 2) * LAVADO.gridSize)]
  assert.ok(at(0, -0.6) < 1, 'bajo la esponja debe aflojar')
  assert.equal(at(0, 0.6), 1, 'lejos de la esponja sigue sucio')
  assert.ok(cleanRatio(p) > 0 && cleanRatio(p) < 0.5)
})

test('cap6: apoyar la esponja sin moverla no limpia, y frotar fuera de la pieza tampoco', () => {
  const s = createLavado()
  assert.equal(scrub(s, 0, 0, 0, 0), null)
  assert.equal(scrub(s, 3, 3, 4, 3), null)
  assert.equal(scrub(s, NaN, 0, 1, 0), null)
  assert.equal(cleanRatio(currentPiece(s)), 0)
})

test('cap6: el mismo recorrido limpia lo mismo en un trazo largo o en muchos cortitos', () => {
  const a = createLavado()
  const b = createLavado()
  scrub(a, -0.8, 0, 0.8, 0)
  for (let i = 0; i < 20; i++) scrub(b, -0.8 + i * 0.08, 0, -0.8 + (i + 1) * 0.08, 0)
  assert.ok(Math.abs(cleanRatio(currentPiece(a)) - cleanRatio(currentPiece(b))) < 0.01)
})

test('cap6: al llegar al umbral queda 100 % espumado, avisa una vez y ya no se frota más', () => {
  const s = createLavado()
  drainEvents(s)
  washCurrent(s)
  const p = currentPiece(s)
  assert.equal(p.state, 'espumado')
  assert.equal(cleanRatio(p), 1)
  assert.equal(drainEvents(s).filter((e) => e.type === 'ready' && e.id === 'plato-chimi').length, 1)
  assert.equal(scrub(s, -0.5, 0, 0.5, 0), null)
})

test('cap6: la tabla pide más esponja que un plato', () => {
  const strokes = (idx) => {
    const s = createLavado()
    s.pieces[0].state = 'pila'
    s.idx = idx
    s.pieces[idx].state = 'bacha'
    let n = 0
    while (currentPiece(s).state === 'bacha' && n < 400) {
      const y = -0.9 + (n % 7) * 0.3
      scrub(s, -0.95, y, 0.95, y)
      n++
    }
    return n
  }
  assert.ok(strokes(4) > strokes(0) * 1.3, `${strokes(4)} vs ${strokes(0)}`)
})

test('cap6: enjuagar antes de tiempo no avanza y cuenta como apurado', () => {
  const s = createLavado()
  drainEvents(s)
  assert.equal(rinse(s).type, 'early')
  assert.equal(currentPiece(s).state, 'bacha')
  assert.equal(s.apurados, 1)
})

test('cap6: enjuague → escurridor → entra la siguiente pieza', () => {
  const s = createLavado()
  washCurrent(s)
  drainEvents(s)
  assert.equal(rinse(s).type, 'rinse')
  assert.equal(currentPiece(s).state, 'enjuague')
  assert.equal(rinse(s), null, 'un segundo toque no duplica')
  advance(s, LAVADO.rinseTime + 0.05)
  assert.equal(s.pieces[0].state, 'limpio')
  assert.equal(currentPiece(s).id, 'plato-graso')
  assert.equal(currentPiece(s).state, 'bacha')
  const types = drainEvents(s).map((e) => e.type)
  assert.ok(types.includes('clean'))
  assert.ok(types.includes('piece-in'))
})

test('cap6: el teclado frota en ráfagas, con ritmo propio, y alcanza para lavar una pieza', () => {
  const s = createLavado()
  assert.equal(burstScrub(s).type, 'burst')
  assert.equal(burstScrub(s), null, 'mantener apretado no acelera')
  let n = 1
  while (currentPiece(s).state === 'bacha' && n < 60) {
    advance(s, LAVADO.burstCooldown + DT)
    if (burstScrub(s)) n++
  }
  assert.equal(currentPiece(s).state, 'espumado')
  assert.ok(n >= 6 && n <= 18, `ráfagas=${n}`)
})

test('cap6: jugar solo con teclado llega a lavar las cinco piezas dentro del tiempo', () => {
  const s = createLavado()
  advance(s, 60, (st) => {
    burstScrub(st)
    if (currentPiece(st)?.state === 'espumado') rinse(st)
  })
  assert.equal(s.result.flags.piezasLavadas, 5)
  assert.ok(s.result.elapsed < LAVADO.duration)
})

test('cap6: partida completa rápida da 3 estrellas, cocina impecable y tabla brillante', () => {
  const s = playAll(createLavado())
  const r = s.result
  assert.equal(r.stars, 3)
  assert.equal(r.medal, 'Cocina impecable')
  assert.deepEqual(r.flags, { cocinaImpecable: true, piezasLavadas: 5, tablaBrillante: true })
  const evs = drainEvents(s)
  assert.equal(evs.filter((e) => e.type === 'finish').length, 1)
  assert.equal(evs.filter((e) => e.type === 'clean' && e.boss).length, 1)
  assert.equal(currentPiece(s), null)
})

test('cap6: terminar sobre la hora vale menos que terminar volando', () => {
  const fast = playAll(createLavado(), 0.5).result
  const slow = playAll(createLavado(), 6.5).result
  assert.equal(slow.flags.piezasLavadas, 5)
  assert.ok(slow.score.total < fast.score.total)
  assert.equal(slow.stars, 2)
})

test('cap6: sin tocar nada se acaba el tiempo con 1 estrella y flags en cero', () => {
  const s = createLavado()
  advance(s, 120)
  assert.equal(s.phase, 'fin')
  assert.equal(timeRemaining(s), 0)
  assert.equal(s.result.stars, 1)
  assert.equal(s.result.elapsed, LAVADO.duration)
  assert.equal(s.result.medal, 'Platos en remojo')
  assert.deepEqual(s.result.flags, { cocinaImpecable: false, piezasLavadas: 0, tablaBrillante: false })
})

test('cap6: una pieza que ya está bajo el chorro cuando suena la hora cuenta como lavada', () => {
  const s = createLavado()
  washCurrent(s)
  advance(s, LAVADO.duration - 0.2)
  rinse(s)
  advance(s, 3)
  assert.equal(s.phase, 'fin')
  assert.equal(s.result.flags.piezasLavadas, 1)
})

test('cap6: llegar sin la tabla deja la medalla de la tabla en remojo', () => {
  const s = createLavado()
  for (let i = 0; i < 4; i++) {
    washCurrent(s)
    rinse(s)
    advance(s, LAVADO.rinseTime + 0.05)
  }
  advance(s, 60)
  assert.deepEqual(s.result.flags, { cocinaImpecable: false, piezasLavadas: 4, tablaBrillante: false })
  assert.equal(s.result.medal, 'La tabla quedó en remojo')
  assert.ok(s.result.stars < 3)
})

test('cap6: hablan Cepi, Facu, Lale y Ze Lois durante una partida', () => {
  const s = playAll(createLavado())
  const who = new Set(drainEvents(s).filter((e) => e.type === 'say').map((e) => e.who))
  assert.deepEqual([...who].sort(), ['cepi', 'facu', 'lale', 'zelois'])
  assert.equal(LINES.zeloisComiste, '¿Comiste, Luisa? ¿Comiste, Luisa?')
})

test('cap6: mismas entradas, mismo resultado; y el payload respeta el contrato', () => {
  const a = playAll(createLavado())
  const b = playAll(createLavado())
  assert.deepEqual(a.result, b.result)
  const payload = toFinishPayload(a.result)
  assert.deepEqual(Object.keys(payload).sort(), ['elapsed', 'flags', 'medal', 'stars'])
  assert.deepEqual(Object.keys(payload.flags).sort(), ['cocinaImpecable', 'piezasLavadas', 'tablaBrillante'])
  assert.deepEqual(normalizeResult(payload), payload)
})
