/**
 * Los tres ritmos del juego. `base` es la 1.0.3 publicada, sin cambios; A y B son las candidatas
 * que Facundo elige jugando (?v=a, ?v=b). Tiempos en segundos.
 * regla: cuándo pasan las cosas · melli: cómo actúan · lois: sus tiempos · toque: cuánto se responde.
 */
export const BASE = Object.freeze({
  zona: .58,            // desde acá el toque es justo
  vuela: .26, come: .55, enoja: .85,
  dosManos: .4, dosManosMouse: .7,
  vaso: 1.75, tenedor: 2.3, pizza: 3.4, comparte: 2.2, besos: 1.15,
  falla: 17, fallaTemprano: 17, alivio: 2.5, alivioBeso: 14,
  sube: 65,             // cuanto más grande, más tarda en ponerse difícil
  primero: [.45, 1.35], descanso: [.22, .85, .55], hambre: [2, .95],
  estreno: 1,           // cuánto más espera el primer pedido de la partida, para entender el juego
  apuro: 1.6,           // si nadie pide, el próximo pedido se adelanta
  especial: 4.2, entre: [2.6, 2.6, .4],
  solo: 0, respiro: 0,  // hasta cuándo pide una sola por vez, y la pausa antes del pedido siguiente
  limpio: false,        // los sucesos esperan a que nadie esté pidiendo
  castiga: true,        // tocar antes de tiempo le regala la comida a Lois
  conserva: 0,          // qué parte de la racha queda después de un error
})
const con = (o) => Object.freeze({ ...BASE, ...o })
export const VARIANTES = Object.freeze({
  base: { nombre: '', regla: BASE, melli: null, lois: null, toque: null },
  a: {
    nombre: 'A · tranquila',
    regla: con({
      zona: .4, vuela: .45, come: 1.25, enoja: 1.7, dosManos: .9, dosManosMouse: 1.3,
      vaso: 3.4, tenedor: 4, pizza: 6, comparte: 2.6, besos: 2,
      falla: 8, fallaTemprano: 0, alivio: 5, alivioBeso: 25, sube: 140,
      primero: [1.6, 2.4], descanso: [.9, 1.2, .3], hambre: [3.9, .9], estreno: 1.5, apuro: 0,
      especial: 18, entre: [7, 3, .25], solo: 35, respiro: .55, limpio: true, castiga: false, conserva: .5,
    }),
    melli: { v: 1, golpe: .4 },
    lois: { alerta: .45, anticipa: .36, salto: .6, aterriza: .32, mastica: 1.35, disfruta: 1.5, come: 1.1, trote: 215, paseo: 7 },
    toque: { sacude: 0, frena: 0, chispas: .6 },
  },
  b: {
    nombre: 'B · intermedia',
    regla: con({
      zona: .5, vuela: .38, come: 1, enoja: 1.4, dosManos: .6, dosManosMouse: 1,
      vaso: 2.6, tenedor: 3.1, pizza: 4.6, comparte: 2.4, besos: 1.6,
      falla: 12, fallaTemprano: 6, alivio: 3.5, alivioBeso: 18, sube: 95,
      primero: [1.6, 2.6], descanso: [.7, 1, .4], hambre: [3.2, 1.1], estreno: 1.5, apuro: .5,
      especial: 13, entre: [5, 3, .35], solo: 16, respiro: .45, conserva: .25,
    }),
    melli: { v: 1.3, golpe: .6 },
    lois: { alerta: .3, anticipa: .27, salto: .56, aterriza: .26, mastica: 1, disfruta: .9, come: .85, trote: 260, paseo: 5.5 },
    toque: { sacude: .5, frena: .6, chispas: .8 },
  },
})
export const elegir = (v) => VARIANTES[String(v ?? '').toLowerCase()] ?? VARIANTES.base
