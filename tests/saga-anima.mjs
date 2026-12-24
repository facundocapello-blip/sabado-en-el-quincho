import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { ANIMAS, ANIMA_CSS, crearAnimas } from '../dist/saga/anima.mjs'

const DIR = path.resolve('dist/saga/animas')

// Navegador mínimo: las imágenes cargan cuando la prueba lo pide y el canvas anota qué recorte dibuja.
function navegador({ canvas = true } = {}) {
  const imagenes = []
  class Nodo {
    constructor(tag) {
      this.tagName = tag.toUpperCase(); this.children = []; this.attrs = {}; this.style = {}; this.dibujos = []; this.hidden = false
      if (tag === 'canvas' && canvas) this.getContext = () => ({ clearRect: () => { this.dibujos = [] }, drawImage: (img, sx, sy) => this.dibujos.push([img.src, sx, sy]), set globalAlpha(v) {} })
      if (tag === 'img') imagenes.push(this)
    }
    setAttribute(k, v) { this.attrs[k] = String(v) }
    append(...n) { this.children.push(...n) }
    remove() { this.quitado = true }
  }
  const doc = { createElement: (t) => new Nodo(t) }
  const cargar = (clave) => { for (const i of imagenes) if (i.src?.endsWith(`/${clave}.webp`)) i.onload?.() }
  return { doc, cargar, imagenes }
}
const lienzo = (actor) => actor.node.children.find((n) => n.tagName === 'CANVAS')
const quieto = (actor) => actor.node.children.find((n) => n.tagName === 'IMG')
const recorte = (clave, i) => [ANIMAS[clave].w * (i % 4), ANIMAS[clave].h * Math.floor(i / 4)]

test('cada animación del juego tiene su hoja, con el tamaño anotado y un peso razonable', () => {
  assert.ok(Object.keys(ANIMAS).length >= 20)
  for (const [k, a] of Object.entries(ANIMAS)) {
    assert.equal(a.ms.length, a.n, `tiempos de ${k}`)
    assert.ok(a.ms.every((m) => m >= 40) && a.foto < a.n && a.cx > 0 && a.cx < 1 && a.alto > 100, k)
    if (a.hoja) {
      const h = ANIMAS[a.hoja]
      assert.deepEqual([a.w, a.h, a.alto, a.cx, a.orden.length], [h.w, h.h, h.alto, h.cx, a.n], k)
      assert.ok(a.orden.every((i) => i < h.n), k)
      continue
    }
    const b = fs.readFileSync(path.join(DIR, `${k}.webp`))
    assert.equal(b.subarray(8, 16).toString('ascii'), 'WEBPVP8X', `${k} no es WebP con transparencia`)
    assert.ok(b.length < 230 * 1024, `${k} pesa ${(b.length / 1024).toFixed(0)} KB`)
    const cuadros = a.orden ? Math.max(...a.orden) + 1 : a.n
    assert.equal(1 + b.readUIntLE(24, 3), a.w * Math.min(4, cuadros), `ancho de ${k}`)
    assert.equal(1 + b.readUIntLE(27, 3), a.h * Math.ceil(cuadros / 4), `alto de ${k}`)
  }
  const sueltas = fs.readdirSync(DIR).filter((f) => !ANIMAS[f.replace('.webp', '')])
  assert.deepEqual(sueltas, [], 'hojas que nadie usa')
})

test('muestra el dibujo quieto hasta que la animación está cargada y después lo reemplaza', () => {
  const { doc, cargar } = navegador()
  const set = crearAnimas({ doc, base: '/x' })
  const a = set.actor({ clave: 'cepi-corre', estatico: '/cepi.webp' })
  set.tick(.05)
  assert.equal(quieto(a).hidden, false)
  assert.equal(lienzo(a).hidden, true)
  cargar('cepi-corre')
  set.tick(.01)
  assert.equal(quieto(a).hidden, true)
  assert.equal(lienzo(a).hidden, false)
  assert.deepEqual(lienzo(a).dibujos[0].slice(1), [0, 0])
})

test('los cuadros avanzan con el reloj del juego: sin tick (pausa) no se mueve, y el ciclo vuelve a empezar', () => {
  const { doc, cargar } = navegador()
  const set = crearAnimas({ doc, base: '/x' })
  const a = set.actor({ clave: 'cepi-corre' })
  cargar('cepi-corre')
  set.tick(0)
  const paso = ANIMAS['cepi-corre'].ms[0] / 1000
  const vistos = []
  for (let i = 0; i < 9; i++) { vistos.push(a.cuadro); set.tick(paso) }
  assert.deepEqual(vistos, [0, 1, 2, 3, 4, 5, 6, 7, 0])
  assert.equal(a.cuadro, 1)
  a.ritmo = 0
  set.tick(5)
  assert.equal(a.cuadro, 1, 'con ritmo 0 queda clavado')
  a.ritmo = 2
  set.tick(paso)
  assert.equal(a.cuadro, 3, 'al doble de ritmo pasa dos cuadros')
  assert.deepEqual(lienzo(a).dibujos[0].slice(1), recorte('cepi-corre', 3))
})

test('un gesto de una sola vez termina y sigue con lo que le pidieron; si no, se queda en el final', () => {
  const { doc, cargar } = navegador()
  const set = crearAnimas({ doc, base: '/x' })
  const a = set.actor({ clave: 'martu-quieto' })
  set.precargar(['martu-salta'])
  cargar('martu-quieto'); cargar('martu-salta')
  const dura = ANIMAS['martu-salta'].ms.reduce((x, y) => x + y) / 1000
  a.poner('martu-salta', { luego: 'martu-quieto' })
  set.tick(0)
  assert.equal(a.clave, 'martu-salta')
  set.tick(dura - .01)
  assert.equal(a.clave, 'martu-salta')
  set.tick(.05)
  assert.equal(a.clave, 'martu-quieto')
  a.poner('martu-salta')
  set.tick(0); set.tick(dura * 3)
  assert.equal(a.clave, 'martu-salta')
  assert.equal(a.cuadro, 7)
  a.poner('martu-salta')
  set.tick(.01)
  assert.equal(a.cuadro, 7, 'pedir lo mismo no la reinicia')
  a.poner('martu-salta', { reinicia: true })
  set.tick(.01)
  assert.equal(a.cuadro, 0)
})

test('si la próxima animación no llegó, sigue la anterior: el personaje nunca desaparece', () => {
  const { doc, cargar } = navegador()
  const set = crearAnimas({ doc, base: '/x' })
  const a = set.actor({ clave: 'ema-quieta', estatico: '/ema.webp' })
  cargar('ema-quieta')
  set.tick(.01)
  a.poner('ema-llora')
  set.tick(.01)
  assert.equal(a.clave, 'ema-llora')
  assert.equal(a.node.attrs['data-anima'], 'ema-llora')
  assert.match(lienzo(a).dibujos[0][0], /ema-quieta/)
  cargar('ema-llora')
  set.tick(.01)
  assert.match(lienzo(a).dibujos[0][0], /ema-llora/)
  assert.equal(a.cuadro, 0, 'arranca desde el principio aunque haya tardado en cargar')
})

test('nunca se ven dos cuadros a la vez: al cambiar la mirada no quedan ojos dobles', () => {
  for (const clave of Object.keys(ANIMAS)) {
    const { doc, cargar } = navegador()
    const set = crearAnimas({ doc, base: '/x' })
    const a = set.actor({ clave })
    cargar(ANIMAS[clave].hoja || clave)
    for (let t = 0; t < 5; t += 1 / 60) { set.tick(1 / 60); assert.equal(lienzo(a).dibujos.length, 1, `${clave} a los ${t.toFixed(2)} s`) }
  }
})

test('en reposo, pasan de mirar a un lado al otro con un parpadeo en el medio', () => {
  for (const k of ['valen-quieta', 'ema-quieta', 'kichi-quieto', 'mery-quieto', 'luisa-quieto', 'zelois-quieto', 'martu-quieto', 'cepi-espera']) {
    const { orden } = ANIMAS[k]
    const i = orden.indexOf(5)
    assert.deepEqual(orden.slice(i, i + 4), [5, 2, 3, 6], k)
  }
})

test('un gesto puede salir de la hoja de otro sin bajar nada más', () => {
  const { doc, cargar, imagenes } = navegador()
  const set = crearAnimas({ doc, base: '/x' })
  const a = set.actor({ clave: 'ema-llora' })
  cargar('ema-llora')
  a.poner('ema-puchero')
  set.tick(0); set.tick(ANIMAS['ema-puchero'].ms[0] / 1000)
  assert.equal(imagenes.length, 1)
  assert.deepEqual(lienzo(a).dibujos[0].slice(1), recorte('ema-llora', ANIMAS['ema-puchero'].orden[1]))
})

test('con «menos movimiento» muestra una sola foto del gesto', () => {
  const { doc, cargar } = navegador()
  const set = crearAnimas({ doc, base: '/x', reducido: true })
  const a = set.actor({ clave: 'ema-llora' })
  cargar('ema-llora')
  for (let i = 0; i < 20; i++) { set.tick(.1); assert.equal(a.cuadro, ANIMAS['ema-llora'].foto) }
})

test('un gesto con «luego» también termina con «menos movimiento»', () => {
  const { doc, cargar } = navegador()
  const set = crearAnimas({ doc, base: '/x', reducido: true })
  const a = set.actor({ clave: 'martu-quieto' })
  set.precargar(['martu-salta'])
  cargar('martu-quieto'); cargar('martu-salta')
  a.poner('martu-salta', { luego: 'martu-quieto' })
  set.tick(0); set.tick(5)
  assert.equal(a.clave, 'martu-quieto')
})

test('sin canvas o con una hoja que falla, queda el dibujo quieto y no se rompe nada', () => {
  const sin = navegador({ canvas: false })
  const set = crearAnimas({ doc: sin.doc, base: '/x' })
  const a = set.actor({ clave: 'ema-quieta', estatico: '/ema.webp', alt: 'Ema' })
  sin.cargar('ema-quieta')
  set.tick(.5)
  assert.equal(quieto(a).hidden, false)
  assert.equal(quieto(a).alt, 'Ema')
  const { doc, imagenes } = navegador()
  const otro = crearAnimas({ doc, base: '/x' })
  const b = otro.actor({ clave: 'ema-quieta', estatico: '/ema.webp' })
  imagenes.find((i) => /ema-quieta/.test(i.src)).onerror()
  otro.tick(.5)
  assert.equal(quieto(b).hidden, false)
  assert.doesNotThrow(() => { b.poner('no-existe'); otro.tick(.1); otro.destruir(); otro.tick(.1) })
})

test('todas las animaciones de un personaje comparten altura y piso: no crece ni flota al cambiar', () => {
  const { doc, cargar } = navegador()
  const set = crearAnimas({ doc, base: '/x' })
  const a = set.actor({ clave: 'cepi-corre' })
  cargar('cepi-corre'); set.tick(.01)
  const c = lienzo(a), m = ANIMAS['cepi-corre']
  assert.equal(c.width, m.w)
  assert.equal(c.style.height, `${(100 * m.h / m.alto).toFixed(2)}%`)
  assert.match(c.style.transform, /translateX\(-[\d.]+%\)/)
})

test('los dibujos apoyan en el piso aunque la página estire todos los canvas', () => {
  // estilo.css pone «canvas{inset:0;height:100%}» y el cap. 1 «.w4 canvas{…}»: con top en 0 el personaje queda colgado de arriba.
  const regla = ANIMA_CSS.match(/\.anima\.anima>canvas\{([^}]*)\}/)?.[1] || ''
  assert.match(regla, /inset:auto auto 0 50%/)
  assert.match(regla, /width:auto/)
  assert.match(regla, /z-index:auto/)
})
