/**
 * El mapa que se descubre: la casa arranca en blanco, como una maqueta sin pintar, y cada nivel le da color
 * a su rincón. Una capa (canvas) hace de pintura que falta; lo que se calcula sin navegador se prueba en Node.
 */

/** En porcentaje de la ilustración: dónde va el número, dónde se para Martu y cuánto se pinta alrededor. */
export const NODOS = Object.freeze({
  cap1: Object.freeze({ x: 41.4, y: 66.4, radio: 16, martu: [46.3, 63.5] }), // la entrada, con el carbón
  cap2: Object.freeze({ x: 74.8, y: 43, radio: 17, martu: [79.5, 48] }), // la parrilla
  cap3: Object.freeze({ x: 65.8, y: 41, radio: 15, martu: [61, 47] }), // la mesa larga
  cap4: Object.freeze({ x: 61.5, y: 54, radio: 17, martu: [50.8, 62] }), // la mesa blanca de las mellis
  cap5: Object.freeze({ x: 64.5, y: 68.5, radio: 18, martu: [74.5, 68] }), // el pasto, con la pelota
  cap6: Object.freeze({ x: 43, y: 48.5, radio: 21, martu: [47, 56] }), // la cocina
  cap7: Object.freeze({ x: 63.5, y: 88, radio: 90, martu: [59, 86] }), // la mesita donde dibuja Martu: queda todo pintado
})

const HOJA = { ancho: 1280, alto: 720 }
const DURA = 1300

/** Mancha de color de un capítulo entre 0 y 1, en píxeles de la hoja: centro y radio. */
export function mancha(id, t = 1) {
  const { x, y, radio } = NODOS[id]
  return { x: x * HOJA.ancho / 100, y: y * HOJA.alto / 100, r: radio * HOJA.ancho / 100 * t }
}

/** La ilustración sin pintar: se ve la forma, casi sin color. */
function sinPintar(dibujo) {
  const hoja = document.createElement('canvas')
  hoja.width = HOJA.ancho
  hoja.height = HOJA.alto
  const g = hoja.getContext('2d')
  const capa = (modo, relleno) => {
    g.globalCompositeOperation = modo
    g.fillStyle = relleno || '#000'
    if (relleno) g.fillRect(0, 0, HOJA.ancho, HOJA.alto)
    else g.drawImage(dibujo, 0, 0, HOJA.ancho, HOJA.alto)
  }
  capa('source-over')
  capa('saturation', '#888') // sin color
  capa('destination-in') // sólo donde hay casa
  capa('source-atop', '#fffcf6c2') // y clarita, como arcilla
  return hoja
}

function pintar(g, id, t = 1) {
  const { x, y, r } = mancha(id, t)
  if (!r) return
  const borde = g.createRadialGradient(x, y, 0, x, y, r)
  borde.addColorStop(0, '#000')
  borde.addColorStop(.72, '#000')
  borde.addColorStop(1, '#0000')
  g.globalCompositeOperation = 'destination-out'
  g.fillStyle = borde
  g.fillRect(x - r, y - r, r * 2, r * 2)
}

/**
 * Da vida a la capa ya dibujada por mapa.mjs.
 * - pintados: capítulos que ya estaban a la vista. - actual: el que toca (null con el sábado completo).
 * - nuevo: el actual se pinta ahora, viniendo desde `antes` (null si es el primero).
 */
export function montarDescubrir(capa, { pintados, actual, antes = null, nuevo = false, reducido = false }) {
  const hoja = capa.querySelector('.world-paper')
  const dibujo = capa.querySelector('.world-art')
  const martu = capa.querySelector('.world-martu')
  if (!dibujo?.decode) return { empezar() {}, destroy() {} }
  const g = hoja?.getContext?.('2d')
  const animar = nuevo && !reducido
  let cuadro = 0, vivo = true, arcilla = null
  const pararse = (id) => {
    if (!martu) return // con «Ver todo» no está
    const [x, y] = NODOS[id || 'cap7'].martu
    martu.style.left = x + '%'
    martu.style.top = y + '%'
  }

  if (g) {
    hoja.width = HOJA.ancho
    hoja.height = HOJA.alto
  }
  pararse(animar ? antes || actual : actual)
  if (animar) capa.classList.add('va-a-pintar')
  /** Todo lo ya pintado, más el nivel nuevo por la mitad (t de 0 a 1). */
  const cubrir = (t = animar ? 0 : 1) => {
    if (!actual) return g.clearRect(0, 0, HOJA.ancho, HOJA.alto) // sábado completo
    g.globalCompositeOperation = 'copy'
    g.drawImage(arcilla, 0, 0)
    for (const id of pintados) pintar(g, id)
    pintar(g, actual, t)
  }
  // Hasta que carga la ilustración no hay nada que tapar: se ven sólo los números
  const lista = dibujo.decode().then(() => {
    if (!vivo) return
    if (g) {
      arcilla = sinPintar(dibujo)
      cubrir()
    }
    capa.classList.add('hoja-lista')
  }, () => capa.classList.add('hoja-lista'))

  return {
    /** Martu va hasta el nivel nuevo y le da color. */
    empezar(alPintar) {
      if (!animar) return
      capa.classList.remove('va-a-pintar')
      void martu.offsetWidth // fija el punto de partida antes de animar
      capa.classList.add('viaja')
      pararse(actual)
      if (!actual || !g) return
      alPintar?.()
      lista.then(() => {
        let inicio = 0
        const paso = (ahora) => {
          if (!vivo) return
          inicio ||= ahora
          const t = Math.min(1, Math.max(0, (ahora - inicio - (antes ? 550 : 200)) / DURA))
          cubrir(1 - (1 - t) ** 3)
          if (t < 1) cuadro = requestAnimationFrame(paso)
        }
        cuadro = requestAnimationFrame(paso)
      })
    },
    destroy() {
      vivo = false
      cancelAnimationFrame(cuadro)
      capa.classList.remove('viaja', 'va-a-pintar', 'hoja-lista')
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
