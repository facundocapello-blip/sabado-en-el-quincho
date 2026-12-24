// Los personajes dibujados del Cap. 5: de qué lado se los ve, qué gesto hacen y que cada dibujo exista.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { CUADROS5 } from '../dist/elenco5-datos.mjs'
import { gestoFacu, gestoKichi, gestoLois, modoElenco, vistaDe } from '../dist/elenco-dibujado.mjs'
import { KICK_HIT } from '../dist/reglas.mjs'

test('cap5: por defecto van los dibujos', () => {
  assert.equal(modoElenco(), 'c')
})

test('cap5: cada uno se ve de costado, de frente o de espaldas según para dónde va', () => {
  assert.deepEqual(vistaDe(18 + 90), { vista: 'lado', mira: 1 })
  assert.deepEqual(vistaDe(18 - 90), { vista: 'lado', mira: -1 })
  assert.equal(vistaDe(18).vista, 'frente')
  assert.equal(vistaDe(18 + 180).vista, 'espalda')
  assert.equal(vistaDe(18 + 45).vista, 'lado', 'en diagonal, de costado')
})

test('cap5: en el límite entre dos lados no titila', () => {
  let v = vistaDe(18 + 90)
  const vistas = new Set()
  for (let i = 0; i < 40; i++) {
    v = vistaDe(18 + 30 + (i % 2 ? 3 : -3), v)
    vistas.add(v.vista)
  }
  assert.equal(vistas.size, 1)
  assert.equal(vistaDe(18, { vista: 'lado', mira: -1 }).mira, -1, 'de frente se acuerda de para dónde miraba')
})

test('cap5: Facu solo tiene la tabla dibujada cuando la lleva en las manos', () => {
  for (const vista of ['lado', 'frente', 'espalda']) {
    assert.ok(!gestoFacu({ phase: 'walk', speed: 3 }, vista).tabla)
    assert.ok(!gestoFacu({ phase: 'carry', pickT: 0.1 }, vista).tabla, 'todavía la está agarrando')
    assert.ok(gestoFacu({ phase: 'carry', pickT: 1, speed: 2 }, vista).tabla)
    assert.ok(gestoFacu({ phase: 'carry', pickT: 1, speed: 0 }, vista).tabla)
    assert.ok(!gestoFacu({ phase: 'won', wt: 0.3 }, vista).tabla, 'ya la está apoyando')
    assert.ok(!gestoFacu({ phase: 'lost', lt: 0.1 }, vista).tabla, 'se le cayó')
  }
})

test('cap5: la pierna estirada coincide con el golpe a la pelota', () => {
  const cuadro = (kickTime) => gestoFacu({ phase: 'carry', pickT: 5, kickTime }, 'lado').cuadro
  assert.ok(cuadro(KICK_HIT - 0.01) <= 3, 'antes del golpe todavía viene la pierna')
  assert.equal(cuadro(KICK_HIT + 0.01), 4)
  assert.equal(cuadro(KICK_HIT + 0.1), 5)
  let antes = 0
  for (let t = 0; t < 0.46; t += 0.01) {
    assert.ok(cuadro(t) >= antes && cuadro(t) <= 7)
    antes = cuadro(t)
  }
})

test('cap5: Lois acecha, corre, juega, se come la tabla y festeja', () => {
  const g = (e, v = 'lado') => gestoLois(e, v).clave
  assert.equal(g({ phase: 'walk' }), 'lois-relame')
  assert.equal(g({ phase: 'carry', stalk: 1 }), 'lois-acecha')
  assert.equal(g({ phase: 'carry', juega: 1 }), 'lois-juega')
  assert.equal(g({ phase: 'carry', speed: 1 }), 'lois-camina')
  assert.equal(g({ phase: 'carry', following: true, speed: 3 }), 'lois-corre')
  assert.equal(g({ phase: 'carry', following: true, speed: 3 }, 'espalda'), 'lois-corre-espalda')
  assert.equal(g({ phase: 'lost', reason: 'lois', lt: 1 }), 'lois-come')
  assert.equal(g({ phase: 'won', wt: 1 }), 'lois-juega')
})

test('cap5: Kichi mira el partido de espaldas, grita el gol y vuelve protestando', () => {
  assert.equal(gestoKichi({ phase: 'walk', kichiPhase: 'sit' }).clave, 'kichi-espalda')
  assert.equal(gestoKichi({ phase: 'carry', kichiPhase: 'goal', raise: 1 }).clave, 'kichi-gol')
  assert.equal(gestoKichi({ phase: 'carry', kichiPhase: 'return', raise: 0.9 }).clave, 'kichi-enoja')
  assert.equal(gestoKichi({ phase: 'carry', kichiPhase: 'return', raise: 0.2 }).clave, 'kichi-espalda')
  assert.equal(gestoKichi({ phase: 'won', wt: 1 }).clave, 'kichi-gol')
})

test('cap5: todo gesto usa un dibujo que existe, con cuadros del 0 al 7', () => {
  const usados = new Set()
  const ver = (g) => {
    usados.add(g.clave)
    assert.ok(CUADROS5[g.clave], `falta ${g.clave}`)
    assert.ok(g.zancada > 0 || (Number.isInteger(g.cuadro) && g.cuadro >= 0 && g.cuadro < 8), `${g.clave}: ${g.cuadro}`)
  }
  for (let t = 0; t < 6; t += 0.05) {
    for (const vista of ['lado', 'frente', 'espalda']) {
      for (const speed of [0, 1, 3]) {
        ver(gestoFacu({ phase: 'walk', speed, quieto: t, t }, vista))
        ver(gestoFacu({ phase: 'carry', speed, pickT: t, kickTime: t < 3 ? -1 : t - 3, t }, vista))
        for (const e of [{}, { stalk: 1 }, { juega: 1 }]) ver(gestoLois({ phase: 'carry', speed, t, ...e }, vista))
      }
      ver(gestoFacu({ phase: 'won', wt: t }, vista))
      ver(gestoFacu({ phase: 'lost', lt: t }, vista))
      ver(gestoLois({ phase: 'won', wt: t, t }, vista))
      ver(gestoLois({ phase: 'lost', reason: 'lois', lt: t }, vista))
    }
    for (const kichiPhase of ['sit', 'tense', 'goal', 'return']) ver(gestoKichi({ phase: 'carry', kichiPhase, raise: 1, t }))
    ver(gestoKichi({ phase: 'won', wt: t, t }))
  }
  assert.deepEqual([...usados].sort(), Object.keys(CUADROS5).sort(), 'no se descarga nada que no se use')
  for (const k of usados) {
    const b = fs.readFileSync(new URL(`../dist/elenco5/${k}.webp`, import.meta.url))
    assert.equal(b.toString('latin1', 0, 4) + b.toString('latin1', 8, 12), 'RIFFWEBP', k)
    assert.ok(b.length < 140 * 1024, `${k} pesa ${b.length}`)
  }
})
