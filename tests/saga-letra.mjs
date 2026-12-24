// V3: ningún tamaño de letra declarado en la saga puede dar menos de 12 px.
// La medición real (getComputedStyle, botones y teclado) está en tests/letra.cjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const MODULOS = ['cap1-compras', 'cap2-asado', 'cap3-mesa', 'cap4-mellis', 'cap6-platos', 'cap7-dibujo', 'mapa']

// La letra base de los capítulos es de 14 px: en `em`, menos de .86 ya baja de 12.
function esChica(valor) {
  const piso = /(?:clamp|max)\(\s*([\d.]+)px/.exec(valor)
  if (piso) return Number(piso[1]) < 12
  if (/calc\(|var\(/.test(valor)) return false
  const [, numero, unidad] = /([\d.]+)(px|em)/.exec(valor) || []
  return unidad === 'px' ? numero < 12 : unidad === 'em' && numero < 0.86
}

for (const modulo of MODULOS) {
  test(`${modulo}: ningún tamaño de letra del CSS baja de 12 px`, () => {
    const fuente = fs.readFileSync(new URL(`../dist/saga/${modulo}.mjs`, import.meta.url), 'utf8')
    const chicas = [...fuente.matchAll(/(?:font-size|font|--label):([^;}'"`]+)/g)].filter(([, valor]) => esChica(valor))
    assert.deepEqual(chicas.map(([declaracion]) => declaracion), [])
  })
}
