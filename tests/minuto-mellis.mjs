// Reglas de la escena de las mellis del modo corto. node --test tests/minuto-mellis.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  REGLAS, crearMellis, avanzar, tocar, sacarEventos, posCuchara, enZona, nivelPanza,
} from '../dist/saga/minuto/mellis-reglas.mjs'

const DT = 1 / 60
const hasta = (s, cond, max = 60) => {
  for (let t = 0; t < max; t += DT) {
    if (cond(s)) return s
    avanzar(s, DT)
  }
  throw new Error(`no llegó: fase ${s.fase}`)
}
const jugar = (s, decide) => {
  const eventos = []
  for (let t = 0; t < 90 && s.fase !== 'fin'; t += DT) {
    if (decide?.(s)) tocar(s)
    avanzar(s, DT)
    eventos.push(...sacarEventos(s))
  }
  assert.equal(s.fase, 'fin')
  return eventos
}
const nueva = (seed = 7) => crearMellis({ seed, muestra: false })

test('seis bocados, para las dos, nunca tres seguidos para la misma', () => {
  for (let seed = 0; seed < 300; seed++) {
    const { orden } = nueva(seed)
    assert.equal(orden.length, 6)
    assert.equal(new Set(orden).size, 2)
    for (let i = 2; i < 6; i++) assert.ok(!(orden[i] === orden[i - 1] && orden[i] === orden[i - 2]), orden.join())
  }
})

test('misma semilla, misma partida; otra semilla cambia el orden', () => {
  assert.deepEqual(jugar(nueva(3), enZona), jugar(nueva(3), enZona))
  assert.ok(new Set(Array.from({ length: 20 }, (_, i) => nueva(i).orden.join())).size > 5)
})

test('la zona empieza exactamente en el último 25 % del recorrido', () => {
  const s = hasta(nueva(), (x) => x.fase === 'bocado')
  const lado = s.quien === 'ema' ? -1 : 1
  const poner = (pos) => { s.giro = Math.acos(-pos) / (2 * Math.PI) }
  poner(lado * 0.751); assert.equal(enZona(s), true)
  poner(lado * 0.749); assert.equal(enZona(s), false)
  poner(-lado); assert.equal(enZona(s), false)
  assert.ok(Math.abs(posCuchara(s) + lado) < 1e-6)
})

test('acierto: un solo resultado aunque toquen dos dedos', () => {
  const s = hasta(nueva(), (x) => x.fase === 'bocado' && enZona(x))
  assert.equal(tocar(s), 'acierto')
  assert.equal(tocar(s), null)
  assert.equal(s.errores, 0)
  assert.equal(s.fase, 'reaccion')
})

test('tocar mal: puré en la más cercana y un error', () => {
  const s = hasta(nueva(), (x) => x.fase === 'bocado' && Math.abs(posCuchara(x)) > 0.3 && !enZona(x))
  const cerca = posCuchara(s) < 0 ? 'ema' : 'valen'
  sacarEventos(s)
  assert.equal(tocar(s), 'error')
  assert.equal(tocar(s), null)
  assert.equal(s.errores, 1)
  assert.equal(s.manchas[cerca], 1)
  assert.deepEqual(sacarEventos(s), [{ tipo: 'pure', quien: cerca }])
})

test('no tocar en 2,2 s: fastidio, un error y sin mancha', () => {
  const s = hasta(nueva(), (x) => x.fase === 'bocado')
  const { quien } = s
  sacarEventos(s)
  hasta(s, (x) => x.fase === 'reaccion', REGLAS.espera + 0.1)
  assert.deepEqual(sacarEventos(s), [{ tipo: 'fastidio', quien }])
  assert.equal(s.errores, 1)
  assert.deepEqual(s.manchas, { ema: 0, valen: 0 })
})

test('siempre hay una pasada ganable antes de que se acabe la espera', () => {
  for (let seed = 0; seed < 100; seed++) {
    const s = nueva(seed)
    const vistos = new Set()
    while (s.fase !== 'avisoCompartir') {
      if (s.fase === 'bocado' && enZona(s)) { vistos.add(s.indice); tocar(s) }
      avanzar(s, DT)
    }
    assert.equal(vistos.size, 6)
  }
})

test('tocar mientras avisan, mastican o muestran no castiga ni adelanta', () => {
  const s = crearMellis({ seed: 7 })
  assert.equal(s.fase, 'muestra')
  assert.equal(tocar(s), null)
  hasta(s, (x) => x.fase === 'aviso'); assert.equal(tocar(s), null)
  hasta(s, (x) => x.fase === 'bocado' && enZona(x)); tocar(s)
  const { edad } = s
  assert.equal(tocar(s), null)
  assert.deepEqual([s.fase, s.edad, s.errores], ['reaccion', edad, 0])
})

test('el aviso dura 0,5 s y dice a quién le toca', () => {
  const s = nueva()
  hasta(s, (x) => x.fase === 'aviso'); sacarEventos(s)
  const { quien } = s
  for (let i = 0; i < 48; i++) avanzar(s, 0.01)
  assert.equal(s.fase, 'aviso')
  for (let i = 0; i < 4; i++) avanzar(s, 0.01)
  assert.equal(s.fase, 'bocado')
  assert.deepEqual(sacarEventos(s), [{ tipo: 'abre', quien }])
})

test('la cuchara acelera 8 % solo cuando come Ema, con tope y sin saltos', () => {
  const s = nueva(1)
  let antes = s.periodo
  while (s.fase !== 'avisoCompartir') {
    const p = posCuchara(s)
    if (s.fase === 'bocado' && enZona(s)) {
      const { quien } = s
      tocar(s)
      const esperado = quien === 'ema' ? Math.max(REGLAS.periodoMin, antes * 0.92) : antes
      assert.ok(Math.abs(s.periodo - esperado) < 1e-9)
      antes = s.periodo
    }
    avanzar(s, DT)
    assert.ok(Math.abs(posCuchara(s) - p) < 0.1)
  }
  assert.ok(antes >= 1.3)
})

test('compartir en el centro: beso limpio', () => {
  const s = nueva()
  const ev = jugar(s, (x) => (x.fase === 'compartir' ? Math.abs(posCuchara(x)) < 0.1 : enZona(x)))
  assert.equal(s.errores, 0)
  assert.deepEqual(ev.filter((e) => e.tipo === 'beso'), [{ tipo: 'beso', limpio: true }])
  assert.equal(nivelPanza(s.errores), 0)
})

test('compartir mal o no tocar: comparten igual, con puré en las dos y un error', () => {
  for (const decide of [(x) => x.fase === 'compartir' && Math.abs(posCuchara(x)) > 0.6, () => false]) {
    const s = nueva()
    const ev = jugar(s, (x) => (x.fase === 'compartir' ? decide(x) : enZona(x)))
    assert.equal(s.errores, 1)
    assert.deepEqual(s.manchas, { ema: 1, valen: 1 })
    assert.deepEqual(ev.filter((e) => e.tipo === 'beso'), [{ tipo: 'beso', limpio: false }])
  }
})

test('sin tocar nunca: termina igual, con 7 errores y la panza al máximo', () => {
  const s = nueva()
  const ev = jugar(s)
  assert.equal(s.errores, 7)
  assert.equal(nivelPanza(s.errores), 3)
  assert.equal(ev.filter((e) => e.tipo === 'fin').length, 1)
})

test('panza: 0 · 1–2 · 3–4 · 5 o más', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 7].map(nivelPanza), [0, 1, 1, 2, 2, 3, 3])
})

test('un cuadro larguísimo o inválido no saltea bocados', () => {
  const s = hasta(nueva(), (x) => x.fase === 'bocado')
  avanzar(s, 30)
  assert.equal(s.indice, 0)
  assert.equal(s.errores, 0)
  for (const dt of [NaN, -1, 0, undefined]) avanzar(s, dt)
  assert.ok(Number.isFinite(s.edad) && Number.isFinite(posCuchara(s)))
})

test('tocar sin mirar rinde peor que jugar mirando', () => {
  const N = 200
  const media = (decide) => {
    let total = 0
    for (let seed = 0; seed < N; seed++) { const s = nueva(seed); jugar(s, decide(seed)); total += s.errores }
    return total / N
  }
  const mirando = media(() => (x) => (x.fase === 'compartir' ? Math.abs(posCuchara(x)) < 0.3 : enZona(x)))
  const martillando = media(() => () => true)
  const ritmoFijo = media((seed) => { let n = seed % 24; return () => ++n % 24 === 0 })
  assert.equal(mirando, 0)
  assert.ok(martillando >= 3, `martillando ${martillando}`)
  assert.ok(ritmoFijo >= 2, `ritmo fijo ${ritmoFijo}`)
})

test('jugada mirando, la escena dura entre 10 y 24 s', () => {
  for (let seed = 0; seed < 50; seed++) {
    const s = nueva(seed)
    jugar(s, (x) => (x.fase === 'compartir' ? Math.abs(posCuchara(x)) < 0.3 : enZona(x)))
    assert.ok(s.t > 10 && s.t < 24, `${s.t}`)
  }
})
