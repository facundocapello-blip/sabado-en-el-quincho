/**
 * El mapa que se descubre: arranca como una hoja en blanco y Martu lo va pintando, un capítulo por vez.
 * Una hoja (canvas) tapa la ilustración y cada garabato la borra; una cámara sigue al capítulo que toca.
 * Lo que se calcula sin navegador (zonas, garabatos, encuadre) es puro y se prueba en Node.
 */

import { NODOS, tramo } from './camino.mjs'

/** En milésimas de la ilustración: centro y radios de lo que se pinta, y dónde se para Martu. */
export const ZONAS = Object.freeze({
  cap1: { x: 190, y: 300, rx: 228, ry: 320, martu: [45, 520] },
  cap2: { x: 605, y: 290, rx: 215, ry: 270, martu: [615, 535] },
  cap3: { x: 510, y: 490, rx: 195, ry: 200, martu: [475, 690] },
  cap4: { x: 375, y: 720, rx: 180, ry: 210, martu: [305, 830] },
  cap5: { x: 690, y: 790, rx: 220, ry: 230, martu: [605, 800] },
  cap6: { x: 225, y: 610, rx: 170, ry: 200, martu: [255, 710] },
  // Lo último es la hoja entera: con los crayones de Martu queda todo pintado
  cap7: { x: 500, y: 500, rx: 800, ry: 800, martu: [75, 810] },
})

const HOJA = { ancho: 1280, alto: 720 }
const TRAZO = 58
const ACERCA = 1.55
const DURA = 1500

/** Azar fijo: el garabato sale igual cada vez. */
function azar(semilla) {
  let s = semilla
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

/** Zigzag de crayón que cubre la zona, en píxeles de la hoja. */
export function garabato(id) {
  const z = ZONAS[id]
  const r = azar(id.charCodeAt(3) * 977)
  const cx = z.x * HOJA.ancho / 1000, cy = z.y * HOJA.alto / 1000
  const rx = z.rx * HOJA.ancho / 1000, ry = z.ry * HOJA.alto / 1000
  const puntos = []
  let lado = 1
  for (let y = -ry; y <= ry; y += TRAZO * .36) {
    const medio = rx * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2)) ** .55
    puntos.push([cx + lado * medio * (.9 + r() * .16), cy + y - lado * medio * .1 + (r() - .5) * 8])
    lado = -lado
  }
  return puntos
}

/** Corrimiento de la cámara para centrar un punto (0 a 1) sin mostrar nunca fuera de la ilustración. */
export function encuadre({ ancho, alto, tabla, zoom, x, y }) {
  const tope = (v, max) => Math.min(Math.max(v, -max), max) || 0
  return {
    x: tope((.5 - x) * tabla.ancho * zoom, Math.max(0, (tabla.ancho * zoom - ancho) / 2 - 1)),
    y: tope((.5 - y) * tabla.alto * zoom, Math.max(0, (tabla.alto * zoom - alto) / 2 - 1)),
  }
}

function hojaEnBlanco(g) {
  g.globalCompositeOperation = 'source-over'
  g.fillStyle = '#f5ead0'
  g.fillRect(0, 0, HOJA.ancho, HOJA.alto)
  const r = azar(4242)
  for (let i = 0; i < 5200; i++) {
    g.fillStyle = r() > .5 ? '#fffaf0a0' : '#d9c39a55'
    g.fillRect(r() * HOJA.ancho, r() * HOJA.alto, 1 + r() * 3, 1 + r() * 1.5)
  }
}

/** Borra la hoja siguiendo el garabato entre dos momentos (0 a 1). */
function pasarCrayon(g, puntos, desde, hasta) {
  const n = puntos.length - 1
  const en = (t) => {
    const i = Math.min(n - 1, Math.floor(t * n)), f = t * n - i
    return [0, 1].map((k) => puntos[i][k] + (puntos[i + 1][k] - puntos[i][k]) * f)
  }
  g.globalCompositeOperation = 'destination-out'
  g.lineWidth = TRAZO
  g.lineCap = g.lineJoin = 'round'
  g.beginPath()
  g.moveTo(...en(desde))
  for (let i = Math.floor(desde * n) + 1; i < hasta * n; i++) g.lineTo(...puntos[i])
  g.lineTo(...en(hasta))
  g.stroke()
}

/**
 * Da vida a la capa ya dibujada por mapa.mjs.
 * - pintados: capítulos que ya estaban a la vista. - actual: el que toca (null con el sábado completo).
 * - nuevo: el actual se pinta ahora, viniendo desde `antes` (null si es el primero).
 */
export function montarDescubrir(capa, { pintados, actual, antes = null, nuevo = false, reducido = false }) {
  const marco = capa.querySelector('.world-stage')
  const tabla = capa.querySelector('.world-board')
  const hoja = capa.querySelector('.world-paper')
  const martu = capa.querySelector('.world-martu')
  const g = hoja?.getContext?.('2d')
  if (!g) return { empezar() {}, destroy() {} }

  const oir = new AbortController()
  const { signal } = oir
  const zoom = actual ? ACERCA : 1
  let camara = { x: .5, y: .5 }
  let cuadro = 0

  function mirar(x, y) {
    const medida = { ancho: marco.clientWidth, alto: marco.clientHeight, tabla: { ancho: tabla.offsetWidth, alto: tabla.offsetHeight }, zoom }
    if (!medida.tabla.ancho) return
    const c = encuadre({ ...medida, x, y })
    // Se guarda lo que de verdad quedó en el centro, para que arrastrar no acumule recorrido fuera del borde
    camara = { x: .5 - c.x / (medida.tabla.ancho * zoom), y: .5 - c.y / (medida.tabla.alto * zoom) }
    tabla.style.transform = `translate(${c.x}px,${c.y}px) scale(${zoom})`
    // Un cartel ya jugado que queda debajo de los botones se esconde: si no, se pisan
    for (const pin of tabla.querySelectorAll('.is-done')) {
      const alto = medida.alto / 2 + c.y + (parseFloat(pin.style.top) / 100 - .5) * medida.tabla.alto * zoom
      pin.classList.toggle('tapado', Boolean(actual) && (alto < 80 || alto > medida.alto - 84))
    }
  }
  const foco = (id) => {
    if (!id) return [.5, .5]
    return [NODOS[id].x / 100 + .06, NODOS[id].y / 100 - .06]
  }
  const pararse = (id) => {
    const [x, y] = ZONAS[id || 'cap7'].martu
    martu.style.left = x / 10 + '%'
    martu.style.top = y / 10 + '%'
  }

  hoja.width = HOJA.ancho
  hoja.height = HOJA.alto
  tabla.style.setProperty('--chico', 1 / zoom)
  hojaEnBlanco(g)
  for (const id of pintados) pasarCrayon(g, garabato(id), 0, 1)
  const animar = nuevo && !reducido
  const partida = animar ? antes || actual : actual
  mirar(...foco(partida))
  pararse(partida)
  if (nuevo && !animar && actual) pasarCrayon(g, garabato(actual), 0, 1)
  if (animar) capa.classList.add('va-a-pintar')

  // Arrastrar para volver a mirar lo ya pintado. Un toque corto sigue siendo un toque.
  let agarre = null, arrastro = false
  marco.addEventListener('pointerdown', (e) => {
    arrastro = false
    agarre = { id: e.pointerId, x: e.clientX, y: e.clientY, camara }
  }, { signal })
  marco.addEventListener('pointermove', (e) => {
    if (agarre?.id !== e.pointerId) return
    const dx = e.clientX - agarre.x, dy = e.clientY - agarre.y
    if (!arrastro && Math.hypot(dx, dy) < 9) return
    if (!arrastro) marco.setPointerCapture?.(e.pointerId)
    arrastro = true
    capa.classList.remove('viaja')
    mirar(agarre.camara.x - dx / (tabla.offsetWidth * zoom), agarre.camara.y - dy / (tabla.offsetHeight * zoom))
  }, { signal })
  for (const fin of ['pointerup', 'pointercancel']) marco.addEventListener(fin, () => { agarre = null }, { signal })
  marco.addEventListener('click', (e) => {
    if (!arrastro) return
    arrastro = false
    e.stopPropagation()
    e.preventDefault()
  }, { signal, capture: true })
  /** Martu va caminando por el camino; de lejos o sin tramo, derecho. */
  const caminar = (desde, hasta) => {
    const puntos = desde ? tramo(hasta) : []
    const [a, b] = [ZONAS[desde || hasta].martu, ZONAS[hasta || 'cap7'].martu]
    if (!puntos.length || !martu.animate) return
    const corre = [0, 1].map((e) => [a[e] / 10 - puntos[0][e], b[e] / 10 - puntos.at(-1)[e]])
    let largo = 0
    const avance = puntos.map((p, i) => (largo += i ? Math.hypot(p[0] - puntos[i - 1][0], (p[1] - puntos[i - 1][1]) * .5625) : 0))
    martu.animate(puntos.map((p, i) => {
      const t = avance[i] / largo
      const [x, y] = [0, 1].map((e) => p[e] + corre[e][0] + (corre[e][1] - corre[e][0]) * t)
      return { left: x + '%', top: y + '%', offset: t }
    }), { duration: 1800, easing: 'cubic-bezier(.45,0,.3,1)' })
  }
  // Con Tab, la cámara va hasta el cartel elegido
  tabla.addEventListener('focusin', (e) => {
    if (agarre) return // con el dedo no: si el mapa se corre a mitad del toque, el toque se pierde
    const pin = e.target.closest?.('[data-chapter]')
    if (pin?.matches(':focus-visible')) mirar(...foco(pin.dataset.chapter))
  }, { signal })
  window.addEventListener('resize', () => mirar(camara.x, camara.y), { signal })

  return {
    /** Martu camina hasta el capítulo nuevo y lo pinta. */
    empezar(alPintar) {
      if (!animar) return
      capa.classList.remove('va-a-pintar')
      void tabla.offsetWidth // fija el punto de partida antes de animar; si no, el viaje sale del mapa entero
      capa.classList.add('viaja')
      mirar(...foco(actual))
      pararse(actual)
      if (!actual) return
      caminar(antes, actual)
      alPintar?.()
      const puntos = garabato(actual)
      const espera = antes ? 550 : 250
      let inicio = 0, hecho = 0
      const paso = (ahora) => {
        inicio ||= ahora
        const t = Math.min(1, Math.max(0, (ahora - inicio - espera) / DURA))
        if (t > hecho) pasarCrayon(g, puntos, hecho, t)
        hecho = t
        if (t < 1) cuadro = requestAnimationFrame(paso)
      }
      cuadro = requestAnimationFrame(paso)
    },
    destroy() {
      cancelAnimationFrame(cuadro)
      oir.abort()
      capa.classList.remove('viaja', 'va-a-pintar')
    },
  }
}

/** Avance guardado en este teléfono. Cada copia publicada guarda el suyo; si no se puede, se juega igual. */
export function crearGuardado() {
  try {
    const caja = window.localStorage
    const clave = 'garincito:' + location.pathname.replace(/[^/]*$/, '')
    return {
      leer() { try { return JSON.parse(caja.getItem(clave)) } catch { return null } },
      guardar(datos) { try { caja.setItem(clave, JSON.stringify(datos)) } catch { /* sin lugar o en privado */ } },
    }
  } catch { return null }
}
