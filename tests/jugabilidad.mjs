import test from 'node:test'
import assert from 'node:assert/strict'
import * as reglas from '../dist/reglas.mjs'

const {fresh, step, act, spots, SPEEDS} = reglas
function carrying(x, z) {
  const s = fresh()
  Object.assign(s.p, spots.pick)
  assert.equal(act(s), 'pick')
  Object.assign(s.p, {x, z})
  return s
}

test('velocidades compartidas con los rigs de Facu y Lois', () => {
  assert.deepEqual(SPEEDS, {walk: 3.45, carry: 2.35, dogChase: 3.35, dogPatrol: 5.4, dogYield: 3.4})
  assert.ok(Object.isFrozen(SPEEDS))
  assert.ok(SPEEDS.walk >= 3.2 && SPEEDS.walk <= 3.7)
  assert.ok(SPEEDS.carry >= 2.2 && SPEEDS.carry <= 2.6)
})

test('acelera en 160 ms, dobla al instante y frena en menos de 12 cm', () => {
  for (const s of [fresh(), carrying(5.5, -2.5)]) {
    const speed = SPEEDS[s.phase]
    step(s, -1, 0, 1/60)
    assert.ok(s.p.speed > 0 && s.p.speed < speed * .9)
    step(s, -1, 0, .16 - 1/60)
    assert.ok(s.p.speed > speed * .9 && s.p.speed <= speed)
    const x = s.p.x
    step(s, 0, 1, 1/60)
    assert.equal(s.p.x, x)
    assert.ok(s.p.speed > speed * .9)
    const z = s.p.z
    step(s, 0, 0, .35)
    assert.ok(s.p.z - z > 0 && s.p.z - z <= .12)
    assert.equal(s.p.speed, 0)
  }
})

test('a 30 y 144 Hz recorre lo mismo y no atraviesa la mesa', () => {
  const positions = [30, 144].map(hz => {
    const s = fresh()
    for (let i = 0; i < hz; i++) step(s, 1, 0, 1/hz)
    const x = s.p.x
    for (let i = 0; i < hz; i++) step(s, 0, -1, 1/hz)
    assert.ok(s.p.z >= 1.61 && s.p.z < 1.68)
    return x
  })
  assert.ok(Math.abs(positions[0] - positions[1]) < .001)
})

test('Lois acecha 280 ms antes de perseguir y no atrapa durante el aviso', () => {
  const s = carrying(5.05, -.65)
  assert.equal(s.dogStalk, 0)
  for (let i = 1; i <= 28; i++) {
    step(s, 0, 0, .01)
    assert.ok(Math.abs(s.dogStalk - i/28) < 1e-8)
    assert.equal(s.dog.speed, 0)
  }
  step(s, 0, 0, .01)
  assert.ok(s.following)
  assert.ok(Math.abs(s.dog.speed - SPEEDS.dogChase) < 1e-8)
  const near = carrying(spots.east.x, spots.east.z)
  step(near, 0, 0, .28)
  assert.equal(near.phase, 'carry')
  step(near, 0, 0, .02)
  assert.equal(near.reason, 'lois')
})

test('esquivar con la pelota da +18% por 550 ms una sola vez', () => {
  const s = carrying(5.05, -.7)
  assert.equal(s.p.dashBoost, 0)
  step(s, 0, 0, .32)
  assert.equal(act(s), 'kick')
  assert.equal(s.dogStalk, 0)
  assert.equal(s.p.dashBoost, .55)
  step(s, 0, -1, .54)
  assert.ok(s.p.dashBoost > 0)
  assert.ok(Math.abs(s.p.speed / SPEEDS.carry - 1.18) < .001)
  step(s, 0, -1, .01)
  assert.equal(s.p.dashBoost, 0)
  step(s, 0, -1, .01)
  assert.ok(Math.abs(s.p.speed - SPEEDS.carry) < .01)
  assert.equal(s.esquives, 1)
})

test('Kichi anticipa, festeja y vuelve al sillón sin repetir el gol', () => {
  const s = carrying(1, -2.6)
  const phases = [s.kichiPhase]
  for (let i = 0; i < 420; i++) {
    step(s, s.p.x > -3.1 ? -1 : 0, 0, 1/60)
    if (s.kichiPhase !== phases.at(-1)) phases.push(s.kichiPhase)
  }
  assert.deepEqual(phases, ['sit', 'tense', 'goal', 'return', 'sit'])
  assert.deepEqual(s.kichi, {...spots.seat, raise: 0})
})
