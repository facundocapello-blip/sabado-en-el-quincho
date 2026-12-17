import test from 'node:test'
import assert from 'node:assert/strict'
import * as reglas from '../dist/reglas.mjs'
import * as juego from '../dist/juego.mjs'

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

test('palanca radial sin deriva, con precisión al medio y tope en diagonal', () => {
  const {shapeStickInput} = juego
  for (const [x,y] of [[0,0], [.14,0], [-.09,.1]]) {
    assert.deepEqual(shapeStickInput(x,y), {x:0, y:0})
  }
  const mid = shapeStickInput(-.55, 0)
  const t = (.55 - .14) / .86
  assert.ok(-mid.x > .35 && -mid.x < .5)
  assert.ok(Math.abs(mid.x + .65*t + .35*t*t) < 1e-12)
  assert.ok(shapeStickInput(.11,.11).y > 0)
  for (const [x,y] of [[0,1],[-3,4],[1,1]]) {
    const stick = shapeStickInput(x,y)
    assert.ok(Math.abs(Math.hypot(stick.x,stick.y) - 1) < 1e-12)
    assert.ok(Math.abs(stick.x*y - stick.y*x) < 1e-12)
  }
})

test('un toque temprano agarra, patea o sirve al entrar en rango, una sola vez', () => {
  assert.equal(juego.ACTION_BUFFER_SEC, .16)
  const walk = fresh()
  Object.assign(walk.p, {x:6.28,z:-1.51})
  for (const [s,x,z,action] of [
    [walk,0,-1,'pick'],
    [carrying(6.78,-2.55),-1,0,'kick'],
    [carrying(-.92,2.6),-1,0,'serve'],
  ]) {
    const buffer = juego.createActionBuffer(s)
    assert.equal(buffer.press(), '')
    assert.equal(buffer.advance(x,z,.08), '')
    assert.equal(buffer.advance(x,z,.05), action)
    assert.equal(buffer.advance(x,z,.02), '')
    assert.equal(s.phase, action === 'serve' ? 'won' : 'carry')
    if (action === 'pick') assert.equal(s.kickTime, -1)
  }
})

test('el límite de 160 ms se aplica incluso si un cuadro cruza el vencimiento', () => {
  for (const delay of [.16, .161]) {
    const s = carrying(spots.ball.x + 1.88 + delay*SPEEDS.carry - 1e-6, spots.ball.z)
    s.p.vx = -SPEEDS.carry
    const buffer = juego.createActionBuffer(s)
    assert.equal(buffer.press(), '')
    assert.equal(buffer.advance(-1,0,.1), '')
    assert.equal(buffer.advance(-1,0,.1), delay === .16 ? 'kick' : 'miss')
    assert.equal(buffer.advance(-1,0,.1), '')
    assert.equal(s.kickTime >= 0, delay === .16)
  }
})

test('pausa o derrota descartan el toque pendiente y en rango se actúa al instante', () => {
  const s = carrying(6.78,-2.55)
  const buffer = juego.createActionBuffer(s)
  buffer.press()
  buffer.clear()
  assert.equal(buffer.advance(-1,0,.15), '')
  assert.equal(buffer.press(), 'kick')
  assert.equal(s.kickTime, 0)
  buffer.press()
  s.phase = 'lost'
  assert.equal(buffer.advance(0,0,.02), '')
  assert.equal(s.phase, 'lost')
  assert.equal(buffer.press(), 'again')
  assert.equal(s.phase, 'walk')
})
