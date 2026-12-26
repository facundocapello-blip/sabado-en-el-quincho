/**
 * El camino del sábado: une los siete niveles por dentro de la casa, como en los mapas de Mario.
 * Todo en porcentaje de `mapa-overworld.webp` (16:9). Es puro y se prueba en Node.
 */

/** Dónde está cada nivel y de qué lado va su nombre. */
export const NODOS = Object.freeze({
  cap1: Object.freeze({ x: 10, y: 47, lado: 'abajo' }), // la entrada, con las bolsas de carbón
  cap2: Object.freeze({ x: 67, y: 50.5, lado: 'derecha' }), // la parrilla
  cap3: Object.freeze({ x: 53, y: 65, lado: 'derecha' }), // la mesa larga
  cap4: Object.freeze({ x: 36, y: 78, lado: 'derecha' }), // la mesa blanca de las mellis
  cap5: Object.freeze({ x: 66, y: 78, lado: 'derecha' }), // el pasto, al lado de la pileta
  cap6: Object.freeze({ x: 20.5, y: 66.5, lado: 'izquierda' }), // la cocina
  cap7: Object.freeze({ x: 13, y: 78, lado: 'derecha' }), // la mesita donde dibuja Martu
})

/** Lo que se camina para llegar a cada nivel desde el anterior, sin los extremos. Para ir al 3 se vuelve sobre el del 2. */
const PASOS = Object.freeze({
  cap2: [[11.5, 55], [15, 56.5], [20.5, 57], [26, 64.5], [30, 64.5], [33.5, 60], [40, 58], [46, 60], [53, 65], [63, 57]],
  cap4: [[49, 72], [44, 80]],
  cap5: [[39, 85], [45, 87], [51, 83], [58, 77]],
  cap6: [[61, 88], [50, 94], [38, 97.5], [28, 86], [24, 76]],
  cap7: [[17, 73.5]],
})

const ORDEN = Object.keys(NODOS)

/** Curva suave que pasa por todos los puntos, partida en puntos seguidos. */
function suavizar(p) {
  const salida = [p[0]]
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c
    for (let k = 1; k <= 10; k++) {
      const t = k / 10
      salida.push([0, 1].map((e) => .5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t
        + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3)))
    }
  }
  return salida
}

/** Puntos del tramo que llega a `id`; vacío para el primer nivel. */
export function tramo(id) {
  if (id === 'cap3') {
    const ida = tramo('cap2'), mesa = ida.findIndex(([x, y]) => Math.hypot(x - NODOS.cap3.x, y - NODOS.cap3.y) < .01)
    return ida.slice(mesa).reverse()
  }
  const antes = NODOS[ORDEN[ORDEN.indexOf(id) - 1]]
  return antes ? suavizar([[antes.x, antes.y], ...PASOS[id], [NODOS[id].x, NODOS[id].y]]) : []
}

/** SVG del camino que ya se conoce. `nuevo` es el tramo que aparece mientras Martu lo camina. */
export function dibujarCamino(ids, nuevo = null) {
  const d = (id) => 'M' + tramo(id).map(([x, y]) => `${x.toFixed(2)} ${(y * .5625).toFixed(2)}`).join('L')
  const tramos = ids.filter((id) => PASOS[id])
  const capa = (clase) => tramos.map((id) => `<path class="${clase}${id === nuevo ? ' es-nuevo' : ''}${clase === 'huella' ? '' : '" pathLength="100'}" d="${d(id)}"/>`).join('')
  return `<svg class="world-path" viewBox="0 0 100 56.25" aria-hidden="true">${capa('borde')}${capa('tierra')}${capa('huella')}</svg>`
}
