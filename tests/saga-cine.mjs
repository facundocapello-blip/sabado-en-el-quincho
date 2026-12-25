import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createAudio } from '../dist/audio.mjs'
import { CHAPTERS } from '../dist/saga/contrato.mjs'
import { createCastHelper, ELENCO } from '../dist/saga/elenco.mjs'
import { getBackdrop } from '../dist/saga/fondos.mjs'
import { ESCENAS, evaluar, rutaSprite, sprites, sonidosEntre } from '../dist/saga/cine-guion.mjs'
import { VIDEOS, alcanzar, lineaEn, rutaVideo, rutaVoz } from '../dist/saga/cine-video.mjs'

const dist = new URL('../dist/', import.meta.url)
const existe = (ruta) => fs.existsSync(new URL(ruta, dist))
const todas = Object.entries(ESCENAS)

test('hay una cinemática para cada capítulo y cumple el formato pedido', () => {
  // La escena del cap. 7 está pendiente: mientras tanto el mapa entra directo
  assert.deepEqual(Object.keys(ESCENAS), CHAPTERS.map((c) => c.id).filter((id) => id !== 'cap7'))
  for (const [id, e] of todas) {
    assert.ok(e.dur >= 6 && e.dur <= 9, `${id} dura ${e.dur}`)
    assert.ok(e.lineas.length >= 2 && e.lineas.length <= 3, id)
    for (const l of e.lineas) {
      assert.ok(l.texto.split(/\s+/).length <= 12, l.texto)
      assert.ok(ELENCO[l.quien] || l.quien === 'mellis', l.quien)
    }
  }
})

test('los globos no se pisan, dan tiempo a leer y entran en la escena', () => {
  for (const [id, e] of todas) {
    let fin = 0
    for (const l of e.lineas) {
      assert.ok(l.de >= fin, `${id}: se pisan los globos`)
      assert.ok(l.a <= e.dur, id)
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

test('todos los fondos, sprites y sonidos existen', () => {
  const cast = createCastHelper(), audio = createAudio()
  for (const [id, e] of todas) {
    assert.ok(existe(getBackdrop(e.fondo)), id)
    const lista = sprites(e)
    assert.ok(lista.length > 2, id)
    for (const s of lista) assert.ok(existe(rutaSprite(s, cast)), `${id}: ${s}`)
    for (const [t, nombre] of e.sonidos) {
      assert.ok(t >= 0 && t < e.dur, `${id}: ${nombre}`)
      assert.equal(typeof audio[nombre], 'function', nombre)
    }
  }
})

test('la escena depende solo del tiempo y siempre da números válidos', () => {
  for (const [id, e] of todas) {
    const medio = evaluar(e, e.dur / 2)
    for (let t = 0; t <= e.dur; t += 1 / 30) {
      for (const a of evaluar(e, t).actores)
        for (const k of ['x', 'y', 'h', 'r', 'sx', 'sy', 'o']) assert.ok(Number.isFinite(a[k]), `${id}/${a.id}.${k} en ${t}`)
    }
    assert.deepEqual(evaluar(e, e.dur / 2), medio)
  }
})

test('con movimiento reducido solo cambia en los cuadros fijos', () => {
  for (const [id, e] of todas) {
    assert.ok(e.cuadros[0] < 1 && e.cuadros.at(-1) < e.dur, id)
    const [a, b] = e.cuadros
    // Quien habla ya está en cuadro: no puede quedar un globo sin dueño.
    for (const l of e.lineas.filter((l) => !l.off)) {
      const dueños = e.actores.filter((x) => x.quien === l.quien).map((x) => x.id)
      const humo = evaluar(e, l.de + 0.3, true).actores.filter((x) => x.id.startsWith('humo') && x.o > 0)
      assert.equal(humo.length, 0, l.texto)
      for (const x of evaluar(e, l.de + 0.3, true).actores.filter((x) => dueños.includes(x.id)))
        assert.ok(x.o === 1 && x.x > 0.05 && x.x < 0.95, `${id}: ${x.id} no está en «${l.texto}»`)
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

test('los seis capítulos con escena tienen su video', () => {
  assert.deepEqual(Object.keys(ESCENAS).filter((id) => !VIDEOS[id]), [])
})

test('cada cinemática en video es liviana, con la voz aparte y los textos del guion', () => {
  assert.ok(Object.keys(VIDEOS).length && Object.keys(VIDEOS).every((id) => ESCENAS[id]))
  const guion = fs.readFileSync(new URL('../docs/GUION-CINEMATICAS.md', import.meta.url), 'utf8')
  for (const [id, v] of Object.entries(VIDEOS)) {
    const peso = (ruta) => fs.statSync(new URL(ruta, dist)).size
    assert.ok(peso(rutaVideo(id)) < 2.6e6, `${id}: el video pesa ${peso(rutaVideo(id))}`)
    assert.ok(peso(rutaVoz(id)) < 2.6e5, `${id}: la voz pesa ${peso(rutaVoz(id))}`)
    assert.ok(v.dur >= 6 && v.dur <= 13, `${id} dura ${v.dur}`)
    let fin = 0
    for (const l of v.lineas) {
      assert.ok(l.de >= fin && l.a > l.de && l.a <= v.dur, `${id}: «${l.texto}» de ${l.de} a ${l.a}`)
      assert.ok(ELENCO[l.quien], l.quien)
      assert.ok(guion.includes(l.texto), l.texto)
      assert.equal(lineaEn(v, (l.de + l.a) / 2), l)
      fin = l.a
    }
    assert.equal(lineaEn(v, v.dur + 1), null)
  }
})

test('si el video se atrasa, la voz sigue de corrido y es la imagen la que la alcanza', async () => {
  const arranques = []
  let ctx = null
  const nodo = () => ({ connect() {}, disconnect() {}, gain: { value: 1, cancelScheduledValues() {}, setTargetAtTime() {} } })
  class Contexto {
    constructor() { ctx = this; this.currentTime = 0; this.sampleRate = 44100; this.state = 'running'; this.destination = {} }
    createGain() { return nodo() }
    createBuffer() { return {} }
    createBufferSource() {
      return { ...nodo(), start(...a) { if (this.buffer?.duration) { arranques.push(a[1]); this.sonando = true; ctx.voz = this } }, stop() { this.sonando = false } }
    }
  }
  class Fuera { async decodeAudioData() { return { duration: 10 } } }
  const antes = globalThis.window
  globalThis.window = { AudioContext: Contexto, OfflineAudioContext: Fuera }
  try {
    const audio = createAudio()
    audio.unlock()
    const pista = await audio.pista(new ArrayBuffer(8))
    assert.equal(pista.seguir(0.1), 0.1)
    // El video va al 75 %: a los 8 s de voz recién mostró 6.
    for (let t = 0; t <= 8; t += 0.1) { ctx.currentTime = t; assert.ok(Math.abs(pista.seguir(0.1 + t * 0.75) - t - 0.1) < 1e-9) }
    assert.deepEqual(arranques, [0.1])
    // Terminó la voz y al video le falta un segundo: no se repite el final.
    ctx.currentTime = 9.95
    ctx.voz.onended()
    assert.equal(pista.seguir(9), null)
    assert.equal(arranques.length, 1)
  } finally { globalThis.window = antes }
  assert.deepEqual([0, 0.05].map(alcanzar), [1, 1])
  assert.ok(alcanzar(0.3) > 1 && alcanzar(0.3) <= 1.3)
  assert.ok(alcanzar(1.4) > alcanzar(0.3) && alcanzar(1.4) <= 2)
  assert.equal(alcanzar(3), 'saltar')
  // Si la voz quedó atrás (volvió de una pausa), el video no frena.
  assert.equal(alcanzar(-0.5), 1)
})

test('después de silenciar, la voz vuelve por donde va el video', async () => {
  const arranques = []
  let ctx = null
  const nodo = () => ({ connect() {}, disconnect() {}, gain: { value: 1, cancelScheduledValues() {}, setTargetAtTime() {} } })
  class Contexto {
    constructor() { ctx = this; this.currentTime = 0; this.sampleRate = 44100; this.state = 'running'; this.destination = {} }
    createGain() { return nodo() }
    createBuffer() { return {} }
    createBufferSource() { return { ...nodo(), start(...a) { if (this.buffer?.duration) { arranques.push(a[1]); ctx.voz = this } }, stop() {} } }
  }
  class Fuera { async decodeAudioData() { return { duration: 10 } } }
  const antes = globalThis.window
  globalThis.window = { AudioContext: Contexto, OfflineAudioContext: Fuera }
  try {
    const audio = createAudio()
    audio.unlock()
    const pista = await audio.pista(new ArrayBuffer(8))
    pista.seguir(0)
    ctx.currentTime = 2
    ctx.voz.onended() // la cortó «Silenciar» a los 2 s
    assert.equal(pista.seguir(3), 3)
    assert.deepEqual(arranques, [0, 3])
  } finally { globalThis.window = antes }
})
