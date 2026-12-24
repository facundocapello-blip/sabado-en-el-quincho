// E5: con un equipo lento el sábado no se juega en cámara lenta.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as cap2 from '../dist/saga/cap2-reglas.mjs'
import * as cap4 from '../dist/saga/cap4-reglas.mjs'
import * as cap6 from '../dist/saga/cap6-reglas.mjs'

const CAPS = { cap2: [cap2, cap2.createAsado], cap4: [cap4, cap4.createMellis], cap6: [cap6, cap6.createLavado] }
for (const [id, [R, crear]] of Object.entries(CAPS)) {
  test(`${id}: 40 s de juego duran 40 s reales aunque cada cuadro tarde 250 ms`, () => {
    const s = crear()
    let real = 0
    while (s.phase !== 'fin' && real < 300) { R.step(s, 0.25); real += 0.25 }
    assert.ok(Math.abs(real - s.t) <= 0.3, `${id}: ${s.t.toFixed(1)} s de juego en ${real} s reales`)
  })
  test(`${id}: un cuadro largo da lo mismo que varios cortos, y volver de una suspensión no se come la partida`, () => {
    const largo = crear(), corto = crear()
    for (let i = 0; i < 16; i++) R.step(largo, 0.25)
    for (let i = 0; i < 80; i++) R.step(corto, 0.05)
    assert.ok(Math.abs(largo.t - corto.t) < 1e-6)
    assert.equal(largo.phase, corto.phase)
    const s = crear()
    R.step(s, 30)
    assert.ok(s.t <= 0.5 + 1e-9, `saltó ${s.t} s`)
    for (const malo of [NaN, -1, undefined]) R.step(s, malo)
    assert.ok(s.t <= 0.5 + 1e-9)
  })
}
