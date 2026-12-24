import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createAudio } from '../dist/audio.mjs'
import { CHAPTERS } from '../dist/saga/contrato.mjs'
import { createCastHelper, ELENCO } from '../dist/saga/elenco.mjs'
import { ESCENAS, evaluar, rutaFondo, rutaSprite, sprites, sonidosEntre } from '../dist/saga/cine-guion.mjs'

const dist = new URL('../dist/', import.meta.url)
const existe = (ruta) => Boolean(ruta) && fs.existsSync(new URL(ruta, dist))
const todas = Object.entries(ESCENAS)

test('hay una cinemática para cada capítulo y suman 49 segundos exactos', () => {
  // La escena del cap. 7 está pendiente: mientras tanto el mapa entra directo
  assert.deepEqual(Object.keys(ESCENAS), CHAPTERS.map((c) => c.id).filter((id) => id !== 'cap7'))
  const total = todas.reduce((acc, [, e]) => acc + e.dur, 0)
  assert.equal(total, 49)
  for (const [id, e] of todas) {
    assert.ok(e.dur >= 7 && e.dur <= 9, `${id} dura ${e.dur}`)
    assert.ok(e.jugarEn > 0 && e.jugarEn < e.dur, `${id} jugarEn`)
    assert.ok(e.lineas.length >= 2 && e.lineas.length <= 3, id)
    for (const l of e.lineas) {
      assert.ok(l.texto.split(/\s+/).length <= 12, l.texto)
      assert.ok(ELENCO[l.quien] || l.quien === 'mellis', l.quien)
    }
  }
})

test('los globos no se pisan, dan tiempo a leer y terminan antes del botón ¡Jugar!', () => {
  for (const [id, e] of todas) {
    let fin = 0
    for (const l of e.lineas) {
      assert.ok(l.de >= fin, `${id}: se pisan los globos`)
      assert.ok(l.a <= e.jugarEn, `${id}: un globo pisa ¡Jugar!`)
      const ritmo = l.texto.split(/\s+/).length / (l.a - l.de)
      assert.ok(ritmo <= 4.6, `${id}: ${ritmo.toFixed(1)} palabras/s en «${l.texto}»`)
      fin = l.a
    }
  }
})

test('los diálogos son los del guion aprobado', () => {
  const guion = fs.readFileSync(new URL('../docs/GUION-CINEMATICAS.md', import.meta.url), 'utf8')
  for (const [, e] of todas) for (const l of e.lineas) assert.ok(guion.includes(l.texto), l.texto)
})

test('todos los fondos, cortes, sprites y sonidos existen', () => {
  const cast = createCastHelper(), audio = createAudio()
  for (const [id, e] of todas) {
    assert.ok(existe(rutaFondo(e.fondo)), id)
    if (e.fondoCorte) assert.ok(existe(rutaFondo(e.fondoCorte.fondo)), `${id} fondoCorte`)
    const lista = sprites(e)
    assert.ok(lista.length > 2, id)
    for (const s of lista) assert.ok(existe(rutaSprite(s, cast)), `${id}: ${s}`)
    for (const [t, nombre] of e.sonidos) {
      assert.ok(t >= 0 && t < e.dur, `${id}: ${nombre}`)
      assert.equal(typeof audio[nombre], 'function', nombre)
    }
  }
})

test('la escena depende solo del tiempo, da números válidos y muestra ¡Jugar! sobre el remate', () => {
  for (const [id, e] of todas) {
    const medio = evaluar(e, e.dur / 2)
    assert.equal(evaluar(e, e.jugarEn - 0.1).jugar, false, `${id} jugar antes de tiempo`)
    assert.equal(evaluar(e, e.jugarEn).jugar, true, `${id} jugar en el remate`)
    assert.equal(evaluar(e, e.dur + 2).jugar, true, `${id} jugar en pausa final`)
    for (let t = 0; t <= e.dur + 2; t += 1 / 30) {
      for (const a of evaluar(e, t).actores)
        for (const k of ['x', 'y', 'h', 'r', 'sx', 'sy', 'o']) assert.ok(Number.isFinite(a[k]), `${id}/${a.id}.${k} en ${t}`)
    }
    assert.deepEqual(evaluar(e, e.dur / 2), medio)
  }
})

test('escena 6 cambia de fondo de sobremesa a la bacha en el corte', () => {
  assert.equal(evaluar(ESCENAS.cap6, 2).fondo, 'postal')
  assert.equal(evaluar(ESCENAS.cap6, 5).fondo, 'cap6')
})

test('con movimiento reducido solo cambia en los cuadros fijos', () => {
  for (const [id, e] of todas) {
    assert.ok(e.cuadros[0] < 1 && e.cuadros.at(-1) < e.dur, id)
    const [a, b] = e.cuadros
    for (const l of e.lineas.filter((l) => !l.off)) {
      const dueños = e.actores.filter((x) => x.quien === l.quien).map((x) => x.id)
      for (const x of evaluar(e, l.de + 0.3, true).actores.filter((x) => dueños.includes(x.id)))
        assert.ok(x.o > 0.5 && x.x > 0.05 && x.x < 0.95, `${id}: ${x.id} no está en «${l.texto}»`)
    }
    assert.deepEqual(evaluar(e, a, true).actores, evaluar(e, b - 0.01, true).actores, id)
  }
})

test('cada sonido suena una sola vez aunque bajen los cuadros', () => {
  for (const [, e] of todas) {
    let n = 0
    for (let t = -1; t < e.dur; t += 0.37) n += sonidosEntre(e, t, t + 0.37).length
    assert.equal(n, e.sonidos.length)
  }
})
