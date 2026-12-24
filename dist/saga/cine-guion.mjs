/**
 * Las 6 mini-cinemáticas de «Operación Asado»: una antes de cada capítulo.
 * Guion aprobado en docs/GUION-CINEMATICAS.md.
 *
 * Todo es dato puro: evaluar(escena, t) devuelve el cuadro exacto para ese segundo,
 * sin depender del cuadro anterior. La vista está en ./cine.mjs.
 *
 * Coordenadas del lienzo 16:9: x 0..1, y 0..1 (pies del personaje), h = alto relativo.
 * Los personajes grandes tienen y > 1: el borde del cuadro los corta, como en un plano medio.
 *
 * Pista: lista de [segundo, valor, curva]. La curva es la de llegada a ese punto.
 */

const CURVAS = {
  lin: (p) => p,
  in: (p) => p * p * p,
  out: (p) => 1 - (1 - p) ** 3,
  io: (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2),
  rebote: (p) => 1 + 2.4 * (p - 1) ** 3 + 1.4 * (p - 1) ** 2,
  salto: (p) => (p < 1 ? 0 : 1),
}

function pista(v, t, base) {
  if (v === undefined) return base
  if (!Array.isArray(v)) return v
  let previo = v[0]
  for (const punto of v) {
    if (t < punto[0]) {
      const p = (t - previo[0]) / (punto[0] - previo[0])
      return p > 0 ? previo[1] + (punto[1] - previo[1]) * CURVAS[punto[2] || 'io'](p) : previo[1]
    }
    previo = punto
  }
  return previo[1]
}

/** Sprite vigente y desde cuándo. Un valor lista es un ciclo de cuadros. */
function cuadro(src, t) {
  if (!Array.isArray(src)) return [src, -9]
  let actual = src[0]
  for (const punto of src) if (t >= punto[0]) actual = punto
  const [desde, v] = actual
  if (Array.isArray(v)) return [v[Math.floor(Math.max(0, t - desde) / 0.085) % v.length], -9]
  return [v, desde || -9]
}

const CORRIDA = [1, 2, 3, 4].map((n) => `cap1/cepi_run${n}`)

// Ocho nubes tapan el cuadro entero entre 4,95 y 5,4 s y después se abren hacia los costados.
const HUMO = [
  [0.5, 0.95], [0.2, 0.9], [0.8, 0.9], [0.35, 0.6], [0.66, 0.6], [0.08, 0.4], [0.93, 0.4], [0.5, 0.25],
].map(([x, y], i) => ({
  id: `humo${i}`, tipo: 'humo', centro: true, quieto: true,
  x: [[4.35, 0.5], [4.95, x, 'out'], [5.4, x], [6.3, x + (x - 0.5) * 0.9, 'in']],
  y: [[4.35, 0.85], [4.95, y, 'out'], [5.4, y], [6.3, y - 0.3, 'in']],
  h: [[4.35, 0.15], [4.95, 1.3, 'out'], [6.3, 1.5]],
  o: [[4.34, 0], [4.45, 1], [5.4, 1], [6.2, 0]],
}))

// La pila de la bacha: [id, sprite, cuándo cae, dónde apoya, alto, inclinación]
const PILA = [
  ['plato1', 'cap6/plato_sucio', 5.85, 1.0, 0.2, 3],
  ['plato2', 'cap6/plato_sucio', 6.2, 0.93, 0.2, -4],
  ['plato3', 'cap6/plato_sucio', 6.5, 0.86, 0.2, 4],
  ['fuente', 'cap6/fuente_sucia', 6.8, 0.79, 0.24, -3],
  ['tabla', 'cap6/tabla_sucia', 7.15, 0.67, 0.26, 5],
].map(([id, src, t, y, h, r]) => ({
  id, src, quieto: true, x: 0.47, h,
  r: [[t, r * 4], [t + 0.3, r, 'out']],
  y: [[t, -0.1], [t + 0.3, y, 'in'], [t + 0.38, y - 0.02, 'out'], [t + 0.48, y, 'in']],
}))

// El tironeo: ida y vuelta cada 0,8 s, compartido por las mellis y la panera.
const TIRONEO = [0, 0.7, 1.5, 2.3, 3.1, 3.9, 4.7, 5.5, 6.3]
const tirar = (a, b) => TIRONEO.map((t, i) => [t, i % 2 ? a : b])

export const ESCENAS = Object.freeze({
  // Intro → Cap. 1
  cap1: {
    titulo: '¡Falta todo!', fondo: 'cap2', dur: 9, cuadros: [0.4, 2.2, 4.3, 6.9, 8.2],
    actores: [
      { id: 'frio', tipo: 'frio', quieto: true, x: 0.5, y: 0.93, h: 0.17 },
      {
        id: 'lale', quien: 'lale', h: 0.9, y: 1.16, x: 0.27,
        src: [[0, 'lale/celebrate'], [2.1, 'lale/idle']],
        r: [[2.1, 0], [2.4, 4], [6.2, 4], [6.6, 0]],
      },
      {
        id: 'canasta', src: 'cap1/canasta_cepi', quieto: true, x: 0.53, y: 1.0, h: 0.27,
        o: [[0, 1], [8.05, 0, 'salto']], r: [[6.3, 0], [6.4, -7], [6.6, 4], [6.8, 0]],
      },
      {
        id: 'cepi', quien: 'cepi', h: 0.9, y: 1.16,
        src: [[0, 'cepi/talk'], [6.35, 'cepi/idle'], [8.05, CORRIDA]],
        // Sale, medio segundo de nada, vuelve marcha atrás y ahora sí se va con la canasta.
        x: [
          [3.8, 1.2], [4.3, 0.77, 'rebote'], [6.35, 0.77], [6.5, 0.74, 'out'], [6.85, 1.3, 'in'],
          [7.45, 1.3], [7.95, 0.68, 'out'], [8.15, 0.66], [8.75, 1.35, 'in'],
        ],
        r: [[6.35, 0], [6.5, -6], [6.85, 13], [7.45, 13], [7.95, 7], [8.15, -4], [8.4, 5]],
      },
    ],
    lineas: [
      { quien: 'lale', de: 0.3, a: 2, x: 0.3, y: 0.22, texto: '¡Hoy sale el asado del año!' },
      { quien: 'lale', de: 2.2, a: 4.2, x: 0.3, y: 0.22, texto: '¿Y el carbón? ¿Y el pan? ¡Falta todo!' },
      { quien: 'cepi', de: 4.3, a: 6.4, x: 0.7, y: 0.22, texto: 'Yo paso a comprar el carbón y resuelvo todo.' },
    ],
    sonidos: [[0.1, 'ui'], [4.05, 'step'], [6.5, 'kick'], [7.6, 'step'], [7.85, 'step'], [8.05, 'pick'], [8.3, 'step']],
  },

  // Cap. 1 → Cap. 2
  cap2: {
    titulo: '¿Ya está?', fondo: 'cap2', dur: 8, cuadros: [0.4, 2.1, 4.95, 6.2],
    actores: [
      { id: 'frio', tipo: 'frio', quieto: true, x: 0.5, y: 0.93, h: 0.17, o: [[0, 1], [5.1, 0, 'salto']] },
      {
        id: 'zelois', quien: 'zelois', src: 'zelois/idle', h: 0.86, y: 1.16, x: 0.47,
        o: [[0, 0], [5.1, 1, 'salto']], r: [[6.1, 0], [6.35, 5, 'out']],
      },
      {
        id: 'plato', src: 'cap3/plato_cubiertos', quieto: true, y: 0.86, h: 0.21,
        x: [[6.1, 0.565], [6.35, 0.585, 'out']], o: [[0, 0], [5.1, 1, 'salto']],
      },
      {
        id: 'cepi', quien: 'cepi', src: [[0, 'cepi/celebrate'], [5.1, 'cepi/idle']], h: 0.9, y: 1.16,
        x: [[0, -0.2], [0.4, 0.17, 'rebote']],
      },
      { id: 'bolsa', src: 'cap1/bolsa_carbon_seco', quieto: true, sobre: 'cepi', dx: 0.145, dy: -0.25, h: 0.3 },
      { id: 'pan', src: 'cap1/pan_flauta', quieto: true, sobre: 'cepi', dx: 0.195, dy: -0.25, h: 0.28 },
      {
        id: 'canasta', src: 'cap1/canasta_cepi', quieto: true, y: 1.01, h: 0.3,
        x: [[0, -0.05], [0.4, 0.33, 'rebote']], r: [[0, -14], [0.45, 7], [0.7, 0]],
      },
      {
        id: 'lale', quien: 'lale', h: 0.9, y: 1.16, x: 0.83,
        src: [[0, 'lale/idle'], [2, 'lale/action']], flip: [[0, 1], [2, 0, 'salto']],
      },
      {
        id: 'abanico', src: 'cap2/abanico', quieto: true, x: 0.71, y: 0.86, h: 0.38, o: [[0, 0], [2, 1, 'salto'], [5.1, 0, 'salto']],
        // Anticipa hacia atrás y pega un solo abanicazo.
        r: [[2, -20], [4, -20], [4.28, 22, 'out'], [4.42, -62, 'in'], [4.8, -20]],
      },
      ...HUMO,
    ],
    lineas: [
      { quien: 'cepi', de: 0.4, a: 1.9, x: 0.22, y: 0.22, texto: '¿Alguien pidió carbón?' },
      { quien: 'lale', de: 2.1, a: 4.1, x: 0.68, y: 0.22, texto: 'Esto lleva paciencia. Acá nadie me apura.' },
      { quien: 'zelois', de: 6.2, a: 7.6, x: 0.5, y: 0.25, texto: '¿Ya está?' },
    ],
    sonidos: [[0.3, 'serveImpact'], [4.4, 'kick'], [4.5, 'sizzle'], [5.2, 'sizzle'], [6.2, 'pick']],
  },

  // Cap. 2 → Cap. 3
  cap3: {
    titulo: '¿Dónde querés que coma?', fondo: 'cap3', dur: 8.8, cuadros: [0.3, 2.4, 4.3, 6.9, 8.1], temblores: [7.45],
    actores: [
      {
        id: 'vaso', src: 'cap3/vaso_mesa', quieto: true,
        // Patina por el eje largo de la mesa, hacia cámara, y se cae por la punta.
        x: [[6.2, 0.68], [7.15, 0.27, 'lin'], [7.45, 0.2, 'lin']],
        y: [[6.2, 0.4], [7.15, 0.75, 'lin'], [7.45, 1.35, 'in']],
        h: [[6.2, 0.1], [7.15, 0.19, 'lin']],
        r: [[6.2, 0], [6.5, 9], [6.8, -9], [7.1, 6], [7.45, -80, 'in']],
        o: [[6.15, 0], [6.25, 1]],
      },
      {
        id: 'lale', quien: 'lale', src: [[0, 'lale/celebrate'], [4.3, 'lale/idle']], h: 0.9, y: 1.16,
        x: [[4.6, 0.2], [5.2, -0.25, 'in']], r: [[4.6, 0], [5.1, -9]],
      },
      {
        id: 'zelois', quien: 'zelois', x: 0.8,
        src: [[0, 'zelois/idle'], [2.3, 'zelois/talk'], [7.7, 'zelois/idle']],
        flip: [[0, 1], [2.3, 0, 'salto'], [7.7, 1, 'salto']],
        h: [[7.6, 0.9], [7.95, 1.02, 'rebote']], y: [[7.6, 1.16], [7.95, 1.24, 'rebote']],
      },
    ],
    lineas: [
      { quien: 'lale', de: 0.3, a: 2.2, x: 0.26, y: 0.22, texto: '¡Salió a punto! ¡Aplauso para el asador!' },
      { quien: 'zelois', de: 2.4, a: 3.9, x: 0.66, y: 0.22, texto: '¿Comiste, Luisa? ¿Comiste, Luisa?' },
      { quien: 'mami', off: true, de: 4, a: 6.2, x: 0.2, y: 0.3, texto: '¿Dónde querés que coma, Ze Lois? ¡No hay platos!' },
    ],
    sonidos: [[0.1, 'fanfare'], [4, 'ui'], [6.3, 'shine'], [7.45, 'serveImpact'], [7.5, 'splash'], [7.75, 'pick']],
  },

  // Cap. 3 → Cap. 4
  cap4: {
    titulo: 'Qué tranquilas', fondo: 'cap4', dur: 8.8, cuadros: [0.3, 3, 5, 7.9], temblores: [5.1, 7.35],
    actores: [
      {
        id: 'ema', quien: 'ema', sombra: true, h: 0.6, y: 0.95,
        src: [[0, 'cap4/ema_fussy'], [6.7, 'cap4/ema_happy']],
        x: [...tirar(0.19, 0.23), [6.7, 0.17, 'out']], r: [...tirar(-8, 3), [6.7, -13, 'out'], [7.1, 0]],
      },
      {
        id: 'valen', quien: 'valen', sombra: true, h: 0.6, y: 0.95,
        src: [[0, 'cap4/valen_fussy'], [6.7, 'cap4/valen_happy']],
        x: [...tirar(0.49, 0.53), [6.7, 0.54, 'out']], r: [...tirar(-3, 8), [6.7, 13, 'out'], [7.1, 0]],
      },
      {
        id: 'kichi', quien: 'kichi', x: 0.8, src: [[0, 'kichi/idle'], [5, 'cap4/kichi_cabron']],
        h: [[0, 0.95], [5, 0.82, 'salto']],
        y: [[0, 1.2], [5, 1.04, 'salto'], [7.3, 1.04], [7.4, 1.1, 'out'], [7.7, 1.04, 'rebote']],
      },
      {
        // Las dos la sueltan a la vez: sube, gira y le cae de sombrero a Kichi.
        id: 'panera', src: 'cap3/panera', centro: true, quieto: true, h: 0.19,
        x: [...tirar(0.335, 0.4), [6.6, 0.38], [7.35, 0.795, 'lin']],
        y: [[6.6, 0.64], [6.98, 0.08, 'out'], [7.35, 0.25, 'in'], [7.42, 0.28, 'out'], [7.7, 0.22, 'rebote']],
        r: [...tirar(-10, 10), [6.6, 10], [7.35, 180, 'lin']],
      },
      {
        id: 'tenedor', src: 'cap4/tenedor_carne', quieto: true, h: 0.34, y: 0.62,
        x: [[2.5, -0.12], [3.2, 0.06, 'out'], [5, 0.08], [5.35, -0.15, 'in']], r: [[2.5, 15], [3.2, 25]],
      },
      {
        id: 'cartel', tipo: 'cartel', texto: '¡CABRÓN!', centro: true, quieto: true, x: 0.5, y: 0.2, r: -5,
        h: [[7.6, 0.02], [7.85, 0.2, 'rebote']], o: [[7.59, 0], [7.6, 1, 'salto']],
      },
    ],
    lineas: [
      { quien: 'kichi', de: 0.3, a: 2.4, x: 0.66, y: 0.2, texto: 'Mesa puesta y las mellis tranquilas. Un milagro.' },
      { quien: 'mami', off: true, de: 2.6, a: 4.8, x: 0.2, y: 0.28, texto: '¡Dejalas, Kichi, si es un pedacito re tiernito!' },
      { quien: 'kichi', de: 5, a: 6.5, x: 0.66, y: 0.2, texto: '¡Mami! ¡Que no pueden!' },
    ],
    sonidos: [
      [0.7, 'step'], [2.3, 'step'], [2.6, 'ui'], [3.9, 'step'], [5.05, 'kick'],
      [6.65, 'pick'], [7.35, 'serveImpact'], [7.7, 'kichiGoal'],
    ],
  },

  // Cap. 4 → Cap. 5
  cap5: {
    titulo: 'Hay que compartir', fondo: 'cap3', zoom: 1.35, dur: 8.9, cuadros: [0.3, 2.8, 4.3, 5.9, 7.1, 8.3],
    actores: [
      { id: 'lale', quien: 'lale', src: 'lale/talk', h: 0.9, y: 1.16, x: [[2.5, 0.2], [3.1, -0.25, 'in']], r: [[2.5, 0], [3, -9]] },
      {
        id: 'ema', quien: 'mellis', h: 0.74, y: 1.13, x: [[3.3, -0.25], [3.9, 0.12, 'out']],
        src: [[0, 'cap4/ema_idle'], [4.3, 'cap4/ema_happy'], [5.6, 'cap4/ema_kiss'], [7, 'cap4/ema_idle']],
      },
      {
        id: 'valen', quien: 'mellis', h: 0.74, y: 1.13, x: [[3.4, -0.25], [4, 0.335, 'out']],
        src: [[0, 'cap4/valen_idle'], [4.3, 'cap4/valen_happy'], [5.6, 'cap4/valen_kiss'], [7, 'cap4/valen_idle']],
      },
      {
        id: 'facu', quien: 'facu', src: 'facu/celebrate', h: 0.9, x: 0.6,
        y: [[6.5, 1.2], [6.7, 1.12, 'rebote'], [7.4, 1.12], [7.6, 1.1, 'rebote']],
      },
      {
        id: 'tabla', src: 'cap6/tabla_limpia', quieto: true, h: 0.28, x: 0.6,
        y: [[2.5, 0.93], [2.75, 0.88, 'rebote'], [6.5, 0.88], [6.7, 0.8, 'rebote'], [7.4, 0.8], [7.6, 0.37, 'rebote']],
      },
      { id: 'vacio', src: 'cap2/vacio_cooked', quieto: true, sobre: 'tabla', dx: -0.035, dy: -0.11, h: 0.12 },
      { id: 'tira', src: 'cap2/tira_cooked', quieto: true, sobre: 'tabla', dx: 0.03, dy: -0.12, h: 0.12 },
      { id: 'chorizo', src: 'cap2/chorizo_cooked', quieto: true, sobre: 'tabla', dx: 0.005, dy: -0.05, h: 0.1 },
      {
        // Sube un escalón por cada vez que Facu levanta la tabla.
        id: 'lois', quien: 'lois', src: 'cap2/lois_peek', h: 0.66, x: 0.85,
        y: [[5.5, 1.75], [6.1, 1.42, 'rebote'], [7, 1.42], [7.2, 1.25, 'rebote'], [7.9, 1.25], [8.15, 1.07, 'rebote']],
        r: [[6.1, 0], [7.2, -4], [8.15, -8]],
      },
    ],
    lineas: [
      { quien: 'lale', de: 0.3, a: 2.4, x: 0.27, y: 0.22, texto: '¡Sale la tabla estrella! Facu, es toda tuya.' },
      { quien: 'facu', de: 2.6, a: 4.1, x: 0.6, y: 0.22, texto: '¡Paso libre, que quema!' },
      { quien: 'mellis', de: 4.3, a: 5.5, x: 0.24, y: 0.3, texto: '¡Hay que compartir!' },
    ],
    sonidos: [
      [0.1, 'sizzle'], [2.7, 'pick'], [4.2, 'ui'], [5.7, 'kiss'],
      [6.6, 'step'], [7.1, 'step'], [7.5, 'step'], [8.1, 'loisBark'],
    ],
  },

  // Cap. 5 → Cap. 6
  cap6: {
    titulo: 'Yo cociné', fondo: 'cap6', dur: 8.9, cuadros: [0.3, 2.4, 3.8, 6, 8.3], temblores: [6.15, 6.5, 6.8, 7.1, 7.45],
    actores: [
      { id: 'lale', quien: 'lale', src: 'lale/idle', h: 0.86, y: 1.16, x: [[3.35, 0.13], [3.75, -0.25, 'in']], r: [[3.2, 0], [3.35, 4], [3.7, -12]] },
      { id: 'facu', quien: 'facu', src: 'facu/action', h: 0.86, y: 1.16, x: [[4.95, 0.36], [5.4, -0.25, 'in']], r: [[4.8, 0], [4.95, 4], [5.3, -12]] },
      {
        id: 'zelois', quien: 'zelois', h: 0.86, y: 1.16,
        src: [[0, 'zelois/celebrate'], [2.4, 'zelois/idle']], flip: [[0, 0], [5.2, 1, 'salto']],
        x: [[5.35, 0.6], [6, -0.25, 'in']], r: [[5.2, 0], [5.35, 4], [5.8, -12]],
      },
      { id: 'cepi', quien: 'cepi', src: 'cepi/celebrate', h: 0.86, y: 1.16, x: 0.82 },
      ...PILA,
      {
        id: 'esponja', src: 'cap6/esponja_espuma', quieto: true, h: 0.14,
        x: [[7.55, 0.5], [8.05, 0.815, 'lin']],
        y: [[7.54, -0.2], [7.55, 0.4, 'salto'], [7.8, 0.12, 'out'], [8.05, 0.4, 'in'], [8.15, 0.38], [8.25, 0.4]],
        r: [[7.55, -160], [8.05, -6, 'lin']],
      },
    ],
    lineas: [
      { quien: 'zelois', de: 0.3, a: 2.2, x: 0.56, y: 0.22, texto: '¡Qué asado! ¿Y quién lava los platos?' },
      { quien: 'lale', de: 2.4, a: 3.4, x: 0.2, y: 0.24, texto: 'Yo cociné.' },
      { quien: 'facu', de: 3.6, a: 5, x: 0.36, y: 0.24, texto: 'Yo llevé la tabla.' },
    ],
    sonidos: [
      [0.1, 'fanfare'], [3.4, 'step'], [5, 'step'], [5.5, 'step'], [6.15, 'serveImpact'], [6.5, 'serveImpact'],
      [6.8, 'serveImpact'], [7.1, 'serveImpact'], [7.45, 'serveImpact'], [8.05, 'splash'],
    ],
  },
})

/** El cuadro completo en el segundo t. Con fijo=true salta de un cuadro quieto al siguiente. */
export function evaluar(escena, t, fijo = false) {
  const linea = escena.lineas.find((l) => t >= l.de && t < l.a) || null
  if (fijo) t = escena.cuadros.filter((c) => c <= t).at(-1) ?? escena.cuadros[0]
  const porId = new Map()
  const actores = escena.actores.map((a, i) => {
    const [src, desde] = cuadro(a.src, t)
    const base = porId.get(a.sobre)
    const e = {
      id: a.id, src, flip: pista(a.flip, t, 0) > 0.5,
      x: base ? base.x + a.dx : pista(a.x, t, 0.5),
      y: base ? base.y + a.dy : pista(a.y, t, 1),
      h: pista(a.h, t, 0.5), r: pista(a.r, t, 0), o: pista(a.o, t, 1), sx: 1, sy: 1,
    }
    if (!fijo && !a.quieto) {
      const aire = 0.011 * Math.sin(t * 3.1 + i * 1.7)
      // Al cambiar de pose se aplasta y se recupera; al hablar, acompaña con el cuerpo.
      const d = t - desde
      const golpe = d < 0.6 ? Math.exp(-d * 9) * Math.cos(d * 24) : 0
      const habla = linea && linea.quien === a.quien ? Math.abs(Math.sin(t * 10)) : 0
      e.sy += aire - 0.08 * golpe + 0.018 * habla
      e.sx += -aire * 0.7 + 0.055 * golpe - 0.008 * habla
      e.r += habla * 1.3 * Math.sin(t * 5)
    }
    porId.set(a.id, e)
    return e
  })
  let temblor = 0
  if (!fijo) for (const g of escena.temblores || []) if (t >= g && t < g + 0.35) temblor = (1 - (t - g) / 0.35) ** 2
  return { actores, linea, sacudida: temblor * Math.sin(t * 75) }
}

/** Sonidos que hay que disparar al pasar del segundo a al b (a excluido, b incluido). */
export const sonidosEntre = (escena, a, b) => escena.sonidos.filter(([t]) => t > a && t <= b).map(([, n]) => n)

export function sprites(escena) {
  const lista = escena.actores.flatMap((a) => (Array.isArray(a.src) ? a.src.flatMap((p) => p[1]) : a.src || []))
  return [...new Set(lista)]
}

/** 'cepi/talk' es una pose del elenco; 'cap1/canasta_cepi' es un prop. */
export function rutaSprite(s, cast) {
  const [grupo, nombre] = s.split('/')
  return /^cap\d$/.test(grupo) ? `saga/props/${s}.webp` : cast.pose(grupo, nombre)
}
