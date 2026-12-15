import test from 'node:test'
import assert from 'node:assert/strict'
import {
  FIRE,
  GRILL,
  CUTS,
  LINES,
  createAsado,
  step,
  tapFire,
  tapCut,
  tapLois,
  drainEvents,
  gradeFor,
  heatZone,
  brasaFactor,
  phaseRemaining,
  toFinishPayload,
} from '../dist/saga/cap2-reglas.mjs'
import { normalizeResult, CHAPTERS } from '../dist/saga/contrato.mjs'

const DT = 1 / 60

function advance(s, seconds, onTick) {
  const n = Math.round(seconds / DT)
  for (let i = 0; i < n && s.phase !== 'fin'; i++) {
    onTick?.(s)
    step(s, DT)
  }
  return s
}

function playPerfect(opts) {
  const s = createAsado(opts)
  advance(s, 120, (st) => {
    if (st.phase === 'fuego' && st.heat < 58 && st.t - st.lastFanAt >= 0.4) tapFire(st)
    if (st.phase === 'parrilla') {
      if (st.lois.active) tapLois(st)
      for (const c of st.cuts) if (c.state === 'parrilla' && c.p >= 0.9) tapCut(st, c.id)
    }
  })
  return s
}

function toGrill(opts) {
  const s = createAsado(opts)
  advance(s, FIRE.duration + GRILL.transition + 0.05, (st) => {
    if (st.phase === 'fuego' && st.heat < 58 && st.t - st.lastFanAt >= 0.4) tapFire(st)
  })
  return s
}

test('cap2 está registrado en el contrato con Lale como asador y el elenco del capítulo', () => {
  const meta = CHAPTERS.find((c) => c.id === 'cap2')
  assert.equal(meta.modulePath, './cap2-asado.mjs')
  assert.equal(meta.leadId, 'lale')
  assert.deepEqual([...meta.castIds].sort(), ['cepi', 'lale', 'lois', 'zelois'])
  assert.equal(CUTS.map((c) => c.id).join(','), 'chorizo,vacio,tira,provoleta')
  assert.equal(FIRE.duration + GRILL.duration, 45)
})

test('zonas de calor y punto de cocción tienen bordes exactos', () => {
  assert.equal(heatZone(5), 'apagado')
  assert.equal(heatZone(30), 'tibio')
  assert.equal(heatZone(45), 'verde')
  assert.equal(heatZone(75), 'verde')
  assert.equal(heatZone(76), 'fuerte')
  assert.equal(gradeFor(0.3), 'crudo')
  assert.equal(gradeFor(0.6), 'jugoso')
  assert.equal(gradeFor(0.82), 'perfecto')
  assert.equal(gradeFor(1.02), 'perfecto')
  assert.equal(gradeFor(1.1), 'pasado')
  assert.equal(gradeFor(1.3), 'quemado')
  assert.equal(brasaFactor(20), 0.85)
  assert.equal(brasaFactor(60), 1)
  assert.equal(brasaFactor(90), 1.15)
})

test('Cepi y Ze Lois dicen sus frases canónicas en la fase de brasas', () => {
  const s = createAsado()
  advance(s, 4)
  const says = drainEvents(s).filter((e) => e.type === 'say')
  assert.ok(says.some((e) => e.who === 'cepi' && e.text === 'Ya traje el carbón'))
  assert.ok(says.some((e) => e.who === 'zelois' && e.text === 'Fuego tranquilo, Lale'))
  assert.equal(LINES.zeloisFuego, 'Fuego tranquilo, Lale')
})

test('carbonSeco arranca con más calor y lo sostiene más estable', () => {
  const normal = createAsado({ carbonSeco: false })
  const seco = createAsado({ carbonSeco: true })
  assert.ok(seco.heat > normal.heat)
  assert.match(drainEvents(seco)[0].text, /carbón/)
  advance(normal, 3)
  advance(seco, 3)
  assert.ok(seco.heat > 15, `con carbón seco no debería apagarse en 3 s (heat=${seco.heat})`)
  assert.ok(normal.heat < seco.heat)
  // Un valor no booleano no activa el bonus
  assert.equal(createAsado({ carbonSeco: 'si' }).carbonSeco, false)
})

test('avivar de más genera llamarada y quedarse quieto apaga las brasas', () => {
  const s = createAsado()
  s.heat = 95
  const ev = tapFire(s)
  assert.equal(ev.type, 'flare')
  assert.equal(s.flares, 1)
  assert.equal(s.heat, FIRE.flareResetHeat)

  const idle = createAsado()
  advance(idle, 6)
  assert.equal(idle.heat, 0)
  assert.equal(idle.apagones, 1)
  assert.ok(drainEvents(idle).some((e) => e.type === 'apagado'))
})

test('ritmo en zona verde suma combo; tocar muy rápido lo corta', () => {
  const s = createAsado({ carbonSeco: true })
  s.heat = 50
  tapFire(s)
  advance(s, 0.6)
  tapFire(s)
  assert.equal(s.combo, 1)
  advance(s, 0.6)
  s.heat = 50
  tapFire(s)
  assert.equal(s.combo, 2)
  s.heat = 40
  tapFire(s)
  assert.equal(s.combo, 0)
})

test('transición a la parrilla calcula la brasa y los cortes entran escalonados', () => {
  const s = toGrill()
  assert.equal(s.phase, 'parrilla')
  assert.equal(s.brasa, 1)
  const types = drainEvents(s).map((e) => e.type)
  assert.ok(types.includes('phase'))
  assert.equal(s.cuts.find((c) => c.id === 'chorizo').state, 'parrilla')
  assert.equal(s.cuts.find((c) => c.id === 'provoleta').state, 'espera')
  advance(s, 21.1)
  assert.equal(s.cuts.find((c) => c.id === 'provoleta').state, 'parrilla')
})

test('tocar un corte recién puesto no lo da vuelta (guarda anti doble toque)', () => {
  const s = toGrill()
  const ev = tapCut(s, 'chorizo')
  assert.equal(ev.type, 'early')
  assert.equal(s.cuts[0].side, 1)
  assert.equal(tapCut(s, 'provoleta'), null)
  assert.equal(tapCut(s, 'inexistente'), null)
})

test('dar vuelta y sacar a punto registra ambos lados como perfectos', () => {
  const s = toGrill()
  const c = s.cuts.find((x) => x.id === 'chorizo')
  c.p = 0.9
  assert.equal(tapCut(s, 'chorizo').type, 'flip')
  assert.equal(c.side, 2)
  c.p = 0.95
  const serve = tapCut(s, 'chorizo')
  assert.equal(serve.type, 'serve')
  assert.equal(serve.perfect, true)
  assert.equal(c.state, 'servido')
  assert.deepEqual(c.grades, ['perfecto', 'perfecto'])
})

test('un corte olvidado humea y después se quema solo', () => {
  const s = toGrill()
  advance(s, 9)
  const evs = drainEvents(s)
  assert.ok(evs.some((e) => e.type === 'smoking' && e.id === 'chorizo'))
  assert.ok(evs.some((e) => e.type === 'burn' && e.id === 'chorizo'))
  assert.equal(s.cuts[0].state, 'quemado')
  assert.deepEqual(s.cuts[0].grades, ['quemado', 'quemado'])
})

test('Lois aparece, se lo espanta tocándolo; si no, se roba un corte', () => {
  const a = toGrill()
  advance(a, GRILL.loisSchedule[0] + 0.05, (st) => {
    for (const c of st.cuts) if (c.state === 'parrilla' && c.p >= 0.9) tapCut(st, c.id)
  })
  assert.equal(a.lois.active, true)
  assert.equal(tapLois(a).type, 'lois-shoo')
  assert.equal(a.lois.shoos, 1)
  assert.equal(tapLois(a), null)

  const b = toGrill()
  advance(b, GRILL.loisSchedule[0] + GRILL.loisApproach + 0.1, (st) => {
    for (const c of st.cuts) if (c.state === 'parrilla' && c.p >= 0.9) tapCut(st, c.id)
  })
  assert.equal(b.lois.steals, 1)
  assert.ok(b.cuts.some((c) => c.state === 'robado'))
  assert.ok(drainEvents(b).some((e) => e.type === 'lois-steal'))
})

test('partida perfecta: 3 estrellas, 4 cortes perfectos, asado a punto y ≤ 45 s', () => {
  const s = playPerfect()
  assert.equal(s.phase, 'fin')
  const r = s.result
  assert.equal(r.stars, 3)
  assert.equal(r.medal, 'Aplauso para el asador')
  assert.equal(r.flags.asadoAPunto, true)
  assert.equal(r.flags.cortesPerfectos, 4)
  assert.equal(r.stats.loisSteals, 0)
  assert.equal(r.stats.loisShoos, 3)
  assert.ok(r.elapsed >= 42 && r.elapsed <= 45, `elapsed=${r.elapsed}`)
  assert.ok(drainEvents(s).some((e) => e.type === 'say' && e.text === LINES.zeloisAplauso))
})

test('con brasas flojas hay tiempo para los ocho lados y una sola señal por lado', () => {
  const s = createAsado()
  advance(s, 48, (st) => {
    if (st.lois.active) tapLois(st)
    for (const c of st.cuts) if (c.state === 'parrilla' && c.p >= 0.9) tapCut(st, c.id)
  })
  assert.equal(s.brasa, 0.85)
  assert.equal(s.result.flags.cortesPerfectos, 4)
  const events = drainEvents(s)
  for (const { id } of CUTS) {
    assert.equal(events.filter(e => e.type === 'ready' && e.id === id).length, 2)
  }
  assert.equal(events.filter(e => e.type === 'finish').length, 1)
})

test('partida sin tocar nada: 1 estrella y flags en falso', () => {
  const s = createAsado()
  advance(s, 120)
  const r = s.result
  assert.equal(s.phase, 'fin')
  assert.equal(r.stars, 1)
  assert.equal(r.flags.asadoAPunto, false)
  assert.equal(r.flags.cortesPerfectos, 0)
  assert.equal(r.score.fire, 0)
  assert.ok(['Lois comió primero', 'Al carbón, Lale'].includes(r.medal))
})

test('se termina al cumplir el tiempo de parrilla aunque queden cortes', () => {
  const s = toGrill()
  for (const c of s.cuts) c.sideTime = 999
  advance(s, GRILL.duration + 1, (st) => {
    if (st.lois.active) tapLois(st)
  })
  assert.equal(s.phase, 'fin')
  assert.ok(s.cuts.every((c) => c.state === 'sinServir'))
  assert.equal(phaseRemaining(s), 0)
})

test('mismas entradas y semilla producen exactamente el mismo resultado', () => {
  function scripted() {
    const s = createAsado({ seed: 7, carbonSeco: true })
    let k = 0
    advance(s, 120, (st) => {
      k++
      if (st.phase === 'fuego' && k % 37 === 0) tapFire(st)
      if (st.phase === 'parrilla' && k % 23 === 0) {
        const c = st.cuts.find((x) => x.state === 'parrilla' && x.p > 0.5)
        if (c) tapCut(st, c.id)
      }
      if (st.lois.active && st.lois.progress > 0.7) tapLois(st)
    })
    return s.result
  }
  assert.deepEqual(scripted(), scripted())
})

test('el payload de onFinish respeta el contrato y sobrevive a normalizeResult', () => {
  const s = playPerfect({ carbonSeco: true })
  const payload = toFinishPayload(s.result)
  assert.deepEqual(Object.keys(payload).sort(), ['elapsed', 'flags', 'medal', 'stars'])
  assert.deepEqual(Object.keys(payload.flags).sort(), ['asadoAPunto', 'cortesPerfectos'])
  assert.ok([1, 2, 3].includes(payload.stars))
  assert.equal(typeof payload.flags.asadoAPunto, 'boolean')
  assert.deepEqual(normalizeResult(payload), payload)
})
