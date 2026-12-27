/**
 * Cap. 6 · La familia que se asoma por la ventana de la cocina.
 *
 * Cada personaje es una tira de cuadros iguales (arte/garincito/bacha_gente.py).
 * Una acción es una lista de [cuadro, segundos]; al terminarla se repite.
 */

/** Hoja abierta de la ventana, en fracciones del fondo. `ancho` y `baja` acomodan al personaje adentro. */
export const VENTANA = Object.freeze({ x: 0.2462, y: 0.1165, w: 0.241, h: 0.3345, ancho: 0.98, baja: 0.06 })

const GENTE = Object.freeze({
  lale: Object.freeze({
    cuadros: 7,
    habla: [[1, 0.26], [2, 0.09], [3, 0.12], [4, 0.09], [6, 0.2], [2, 0.08], [3, 0.12], [2, 0.08], [5, 0.3], [4, 0.09]],
    calla: [[0, 1]],
  }),
  facu: Object.freeze({
    cuadros: 8,
    habla: [[0, 0.3], [1, 0.12], [2, 0.09], [3, 0.12], [4, 0.24], [3, 0.09], [5, 0.12], [6, 0.34], [7, 0.4], [6, 0.26], [7, 0.4]],
    calla: [[0, 1]],
  }),
  zelois: Object.freeze({
    cuadros: 8,
    habla: [[0, 0.2], [1, 0.12], [2, 0.2], [3, 0.26], [4, 0.2], [3, 0.2], [5, 0.24], [3, 0.24], [4, 0.2], [2, 0.18], [6, 0.24]],
    calla: [[6, 0.2], [7, 0.2], [0, 9]],
  }),
})

/** Cuadro que le toca a `quien` a los `t` segundos de asomarse. */
export function cuadroGente(quien, t, hablando) {
  const g = GENTE[quien]
  const lista = hablando ? g.habla : g.calla
  let r = Math.max(0, t) % lista.reduce((s, [, d]) => s + d, 0)
  for (const [cuadro, d] of lista) {
    if (r < d) return { cuadro, cuadros: g.cuadros }
    r -= d
  }
  return { cuadro: lista[0][0], cuadros: g.cuadros }
}
