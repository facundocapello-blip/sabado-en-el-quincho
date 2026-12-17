/**
 * Las 6 transiciones de «Sábado en el quincho · Operación Asado» (49 s totales).
 * Guion en docs/GUION-CINEMATICAS.md. El botón «¡Jugar!» aparece sobre el remate, sin taparlo.
 *
 * Todo es dato puro: evaluar(escena, t, fijo) devuelve el cuadro exacto para ese segundo,
 * sin depender del cuadro anterior. La vista está en ./cine.mjs.
 *
 * Coordenadas del lienzo 16:9: x 0..1, y 0..1 (pies del actor; centro si centro: true), h = alto relativo.
 * Pista: lista de [segundo, valor, curva]. La curva es la de llegada a ese punto.
 */
import { getBackdrop } from './fondos.mjs'

const CURVAS = {
  lin: (p) => p,
  in: (p) => p * p * p,
  out: (p) => 1 - (1 - p) ** 3,
  io: (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2),
  rebote: (p) => 1 + 2.35 * (p - 1) ** 3 + 1.35 * (p - 1) ** 2,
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

/** Sprite vigente y desde cuándo. */
function cuadro(src, t) {
  if (!Array.isArray(src)) return [src, -9]
  let actual = src[0]
  for (const punto of src) if (t >= punto[0]) actual = punto
  const [desde, v] = actual
  if (Array.isArray(v)) return [v[Math.floor(Math.max(0, t - desde) / 0.085) % v.length], -9]
  return [v, desde || -9]
}

// Escena 1: los 5 ítems de Compras caen uno atrás de otro sobre la canasta vacía.
// Cada impacto hace que la canasta baje un escalón, como si la lista ya pesara.
const ITEMS_COMPRAS = [
  ['item1', 'cap1/bolsa_carbon_seco', 5.85, -0.055, -0.15, 0.16, -7],
  ['item2', 'cap1/pan_flauta', 6.22, 0.055, -0.16, 0.16, 12],
  ['item3', 'cap1/bolsa_hielo', 6.59, -0.015, -0.21, 0.15, -4],
  ['item4', 'cap1/botella_fernet', 6.96, 0.04, -0.25, 0.17, 7],
  ['item5', 'cap1/bolsa_ensalada', 7.33, -0.045, -0.26, 0.15, -10],
].map(([id, src, t, dx, dy, h, r]) => ({
  id, src, sobre: 'canasta', quieto: true, h, dx,
  dy: [[t, dy - 0.36], [t + 0.24, dy, 'rebote']],
  r: [[t, r * 2.2], [t + 0.24, r, 'out']],
  o: [[t - 0.01, 0], [t + 0.04, 1, 'lin']],
}))

// Escena 6: pila de platos sucios + fuente + tabla engrasada.
// Aparece con el corte a la bacha (4.55 s) tapando a Cepi y a los 5.25 s se desliza hacia la bacha.
const PILA_BACHA = [
  ['plato1', 'cap6/plato_sucio', 0.99, 0.21, 3],
  ['plato2', 'cap6/plato_sucio', 0.91, 0.21, -4],
  ['plato3', 'cap6/plato_sucio', 0.83, 0.21, 4],
  ['fuente', 'cap6/fuente_sucia', 0.74, 0.24, -3],
  ['tabla6', 'cap6/tabla_sucia', 0.61, 0.25, 5],
].map(([id, src, y, h, r], i) => ({
  id, src, quieto: true, y, h,
  // Desfase diminuto de arriba hacia abajo (follow-through) cuando la pila patina hacia la bacha.
  x: [[4.55, 0.50], [5.22 + i * 0.025, 0.50], [6.08 + i * 0.03, 0.81, 'io']],
  r: [[4.55, r], [5.22 + i * 0.025, r], [5.62, r - 6], [6.12 + i * 0.03, r, 'out']],
  o: [[4.54, 0], [4.55, 1, 'salto']],
}))

// Escena 5: recorrido de la tabla estrella (Lale la mueve a un lado y al otro)
// y pista paralela con leve retraso para el hocico de Lois debajo de la mesa.
const TABLA_VAIVEN = [
  [0, 0.56], [5.25, 0.56], [5.95, 0.34, 'io'], [6.75, 0.72, 'io'], [7.45, 0.40, 'io'], [7.95, 0.62, 'io'],
]
const LOIS_HILO = [
  [0, 0.52], [5.31, 0.52], [6.02, 0.34, 'io'], [6.82, 0.72, 'io'], [7.52, 0.40, 'io'], [8.0, 0.62, 'io'],
]

export const ESCENAS = Object.freeze({
  // 1. Intro → ¡Falta el carbón! · 9 s
  cap1: {
    titulo: '¡Falta el carbón!',
    fondo: 'cap2',
    dur: 9,
    jugarEn: 7.75,
    jugarPos: { x: 0.5, y: 0.16 },
    cuadros: [0.5, 2.8, 5.1, 6.9, 8.2],
    temblores: [6.08, 6.45, 6.82, 7.19, 7.56],
    actores: [
      { id: 'frio', tipo: 'frio', quieto: true, x: 0.5, y: 0.96, h: 0.23 },
      {
        id: 'lale', quien: 'lale', h: 0.88, y: 1.15, x: 0.21,
        src: [[0, 'lale/action'], [1.05, 'lale/talk']],
        r: [[0, 6], [0.55, -3, 'out'], [1.05, 0]],
      },
      {
        id: 'cepi', quien: 'cepi', h: 0.88,
        src: [[0, 'cepi/talk'], [4.25, 'cepi/celebrate'], [5.45, 'cepi/idle']],
        x: [[2.1, 1.2], [2.55, 0.80, 'rebote']],
        // Al llenarse la canasta, Cepi acusa el peso imaginario.
        y: [[0, 1.15], [5.9, 1.15], [6.4, 1.17], [7.0, 1.19], [7.6, 1.22, 'out']],
        r: [[4.25, 0], [5.45, 0], [6.5, -3], [7.6, -7, 'out']],
      },
      {
        id: 'canasta', src: 'cap1/canasta_cepi', quieto: true, x: 0.53, h: 0.27,
        o: [[2.2, 0], [2.55, 1, 'out']],
        // Baja un escalón con cada uno de los 5 ítems de Compras.
        y: [
          [2.55, 0.80],
          [5.95, 0.80], [6.14, 0.835, 'out'],
          [6.32, 0.835], [6.51, 0.87, 'out'],
          [6.69, 0.87], [6.88, 0.905, 'out'],
          [7.06, 0.905], [7.25, 0.94, 'out'],
          [7.43, 0.94], [7.64, 0.985, 'out'],
        ],
        aplaste: [6.08, 6.45, 6.82, 7.19, 7.56],
      },
      ...ITEMS_COMPRAS,
    ],
    lineas: [
      { quien: 'lale', de: 0.35, a: 2.15, x: 0.27, y: 0.24, texto: 'Che, ¿y el carbón?' },
      { quien: 'cepi', de: 2.55, a: 4.75, x: 0.69, y: 0.24, texto: 'Yo paso a comprar el carbón y resuelvo todo.' },
      { quien: 'mami', off: true, de: 4.95, a: 6.15, x: 0.2, y: 0.30, texto: '¡Ya que vas…!' },
    ],
    sonidos: [
      [0.2, 'ui'], [2.35, 'step'], [4.95, 'ui'],
      [6.06, 'pick'], [6.43, 'pick'], [6.80, 'pick'], [7.17, 'pick'], [7.54, 'pick'],
    ],
  },

  // 2. Cap. 1 → Aplauso para el asador · 7 s
  cap2: {
    titulo: 'Aplauso para el asador',
    fondo: 'cap2',
    dur: 7,
    jugarEn: 6.0,
    jugarPos: { x: 0.5, y: 0.16 },
    cuadros: [0.5, 2.0, 3.8, 5.4, 6.3],
    temblores: [5.32, 5.82],
    actores: [
      { id: 'frio', tipo: 'frio', quieto: true, x: 0.5, y: 0.96, h: 0.23 },
      {
        id: 'cepi', quien: 'cepi', h: 0.88, y: 1.15,
        src: [[0, 'cepi/action'], [0.75, 'cepi/talk']],
        x: [[0, -0.22], [0.42, 0.20, 'rebote']],
      },
      {
        id: 'canasta', src: 'cap1/canasta_cepi', quieto: true, y: 1.01, h: 0.28,
        x: [[0, -0.06], [0.42, 0.35, 'rebote']], r: [[0, -12], [0.48, 5], [0.72, 0]],
      },
      {
        id: 'carbon', src: 'cap1/bolsa_carbon_seco', quieto: true, sobre: 'canasta', dx: 0.01, dy: -0.17, h: 0.24,
      },
      {
        id: 'lale', quien: 'lale', h: 0.88, y: 1.15, x: 0.81,
        src: [[0, 'lale/action'], [1.7, 'lale/talk'], [3.35, 'lale/idle']],
        flip: 1,
      },
      {
        // La pala de Lale da dos golpecitos secos contra los hierros de la parrilla fría: clanc, clanc.
        id: 'pala', tipo: 'pala', quieto: true, x: 0.65, y: 0.55, h: 0.36,
        r: [
          [0, 32], [4.95, 32],
          [5.18, 56, 'out'], [5.32, 10, 'in'], [5.44, 22, 'out'],
          [5.66, 48, 'out'], [5.82, 10, 'in'], [5.95, 16, 'out'],
        ],
      },
      {
        id: 'clanc1', tipo: 'onoma', texto: 'Clanc', centro: true, quieto: true, x: 0.47, y: 0.62, r: -9,
        h: [[5.30, 0.04], [5.44, 0.13, 'rebote']],
        o: [[5.29, 0], [5.32, 1, 'salto'], [5.80, 1], [6.25, 0.85]],
      },
      {
        id: 'clanc2', tipo: 'onoma', texto: 'clanc.', centro: true, quieto: true, x: 0.56, y: 0.54, r: 7,
        h: [[5.80, 0.04], [5.95, 0.13, 'rebote']],
        o: [[5.79, 0], [5.82, 1, 'salto']],
      },
    ],
    lineas: [
      { quien: 'cepi', de: 0.35, a: 1.55, x: 0.24, y: 0.24, texto: '¡Llegó el carbón!' },
      { quien: 'lale', de: 1.75, a: 3.25, x: 0.72, y: 0.24, texto: '¡Aplauso para el asador!' },
      { quien: 'cepi', de: 3.45, a: 4.95, x: 0.28, y: 0.24, texto: '¿Prendemos el fuego primero?' },
    ],
    sonidos: [[0.32, 'serveImpact'], [1.75, 'ui'], [5.32, 'clanc'], [5.82, 'clanc']],
  },

  // 3. Cap. 2 → Poner la mesa · 9 s
  cap3: {
    titulo: 'Poner la mesa',
    fondo: 'cap3',
    dur: 9,
    jugarEn: 7.75,
    jugarPos: { x: 0.5, y: 0.16 },
    cuadros: [0.5, 2.7, 4.8, 7.0, 8.3],
    actores: [
      {
        id: 'lale', quien: 'lale', src: 'lale/action', h: 0.86, y: 1.15,
        // Lale acompaña la tabla: entra con ganas, amaga a apoyar y retrocede despacito.
        x: [[0, 0.13], [5.85, 0.13], [6.55, 0.25, 'out'], [7.35, 0.25], [8.75, 0.11, 'io']],
        r: [[5.85, 0], [6.55, 4], [7.0, 8], [7.35, 4], [8.75, -4, 'io']],
      },
      {
        id: 'tabla', src: 'cap6/tabla_limpia', quieto: true, h: 0.24,
        x: [[0, 0.30], [5.85, 0.30], [6.55, 0.51, 'out'], [7.35, 0.51], [8.75, 0.29, 'io']],
        y: [[0, 0.78], [5.85, 0.78], [6.55, 0.68, 'out'], [6.98, 0.79, 'in'], [7.18, 0.76, 'out'], [7.42, 0.76], [8.75, 0.76, 'io']],
        r: [[6.55, 0], [6.88, -5, 'io'], [7.18, 6, 'io'], [7.45, 2], [8.75, -3, 'io']],
      },
      { id: 'vacio', src: 'cap2/vacio_cooked', quieto: true, sobre: 'tabla', dx: -0.035, dy: -0.10, h: 0.12 },
      { id: 'tira', src: 'cap2/tira_cooked', quieto: true, sobre: 'tabla', dx: 0.032, dy: -0.11, h: 0.12 },
      { id: 'chorizo', src: 'cap2/chorizo_cooked', quieto: true, sobre: 'tabla', dx: 0.005, dy: -0.045, h: 0.10 },
      {
        id: 'zelois', quien: 'zelois', src: 'zelois/talk', h: 0.88, y: 1.15, x: 0.83, flip: 1,
        r: [[0, 0], [6.9, 0], [7.4, -4, 'out'], [8.5, -4]],
      },
    ],
    lineas: [
      { quien: 'zelois', de: 0.35, a: 2.2, x: 0.71, y: 0.24, texto: '¡La mesa, che, que ya salió!' },
      { quien: 'zelois', de: 2.4, a: 4.3, x: 0.71, y: 0.24, texto: '¿Comiste, Luisa? ¿Comiste, Luisa?' },
      { quien: 'mami', off: true, de: 4.5, a: 6.2, x: 0.2, y: 0.30, texto: '¿En la mano querés que coma?' },
    ],
    sonidos: [[0.2, 'sizzle'], [2.4, 'ui'], [4.5, 'ui'], [6.5, 'step'], [7.55, 'step'], [8.15, 'step']],
  },

  // 4. Cap. 3 → ¡Quilombo con las mellis! · 9 s
  cap4: {
    titulo: '¡Quilombo con las mellis!',
    fondo: 'cap4',
    dur: 9,
    jugarEn: 7.55,
    jugarPos: { x: 0.5, y: 0.16 },
    cuadros: [0.5, 1.8, 4.6, 7.0, 8.2],
    temblores: [1.35, 6.7],
    actores: [
      {
        id: 'ema', quien: 'ema', sombra: true, h: 0.60, y: 0.96,
        src: [[0, 'ema/idle'], [2.1, 'ema/action']],
        x: [[0, 0.17], [2.1, 0.21, 'out'], [6.6, 0.19, 'io'], [7.2, 0.18, 'io']],
        r: [[0, 0], [2.1, -5], [6.6, -12, 'out'], [7.2, -13]],
        vibra: { desde: 6.65, ampX: 0.004, ampR: 1.8, freq: 26 },
      },
      {
        id: 'valen', quien: 'valen', sombra: true, h: 0.60, y: 0.96,
        src: [[0, 'valen/idle'], [2.1, 'valen/action']],
        x: [[0, 0.50], [2.1, 0.46, 'out'], [6.6, 0.48, 'io'], [7.2, 0.49, 'io']],
        r: [[0, 0], [2.1, 5], [6.6, 12, 'out'], [7.2, 13]],
        vibra: { desde: 6.65, ampX: -0.004, ampR: -1.8, freq: 26 },
      },
      {
        // El plato tiembla en tensión entre las dos mellis; ninguna afloja.
        id: 'plato', src: 'cap3/plato_cubiertos', centro: true, quieto: true, h: 0.20,
        x: [[0, 0.335], [6.6, 0.335]],
        y: [[0, 0.72], [2.1, 0.66, 'rebote'], [6.6, 0.64, 'out']],
        r: [[0, 0], [2.1, -6], [3.5, 6], [5.0, -7], [6.6, 0]],
        vibra: { desde: 6.6, ampX: 0.012, ampR: 7, freq: 38 },
      },
      {
        id: 'tenedor', src: 'cap4/tenedor_carne', quieto: true, h: 0.32, y: 0.60,
        x: [[4.05, -0.14], [4.55, 0.07, 'out'], [6.5, 0.07], [6.9, -0.16, 'in']],
        r: [[4.05, 16], [4.55, 26]],
      },
      {
        id: 'kichi', quien: 'kichi', h: 0.86, y: 1.15, x: 0.86, flip: 1,
        src: [[0, 'kichi/idle'], [1.15, 'kichi/talk']],
        r: [[0, 0], [1.15, -5, 'out'], [4.0, -3], [6.7, -7, 'out']],
      },
    ],
    lineas: [
      { quien: 'kichi', de: 1.15, a: 3.95, x: 0.66, y: 0.24, texto: '¡Mami! ¡No les des carne a las mellis que no pueden!' },
      { quien: 'mami', off: true, de: 4.2, a: 6.55, x: 0.2, y: 0.30, texto: '¡Dejalas, Kichi, si es un pedacito re tiernito!' },
    ],
    sonidos: [[0.3, 'pick'], [1.2, 'kick'], [2.15, 'step'], [4.2, 'ui'], [6.65, 'serveImpact'], [7.4, 'step']],
  },

  // 5. Cap. 4 → ¡A la mesa! (3D) · 8 s
  cap5: {
    titulo: '¡A la mesa!',
    fondo: 'quincho3d',
    dur: 8,
    jugarEn: 6.75,
    jugarPos: { x: 0.28, y: 0.14 },
    cuadros: [0.5, 1.6, 2.6, 4.4, 6.0, 7.2],
    actores: [
      {
        id: 'ema', quien: 'mellis', h: 0.56, y: 0.88, x: 0.12,
        src: [[0, 'ema/talk'], [1.35, 'cap4/ema_kiss']],
        o: [[0, 1], [3.6, 1], [4.1, 0.88]],
      },
      {
        id: 'valen', quien: 'mellis', h: 0.56, y: 0.88, x: 0.27,
        src: [[0, 'valen/talk'], [1.35, 'cap4/valen_kiss']],
        o: [[0, 1], [3.6, 1], [4.1, 0.88]],
      },
      {
        id: 'beso1', tipo: 'corazon', texto: '♥', centro: true, quieto: true, x: 0.14, h: 0.08,
        y: [[1.4, 0.40], [2.4, 0.24, 'out']],
        o: [[1.39, 0], [1.55, 1], [2.2, 1], [2.6, 0]],
      },
      {
        id: 'beso2', tipo: 'corazon', texto: '♥', centro: true, quieto: true, x: 0.28, h: 0.08,
        y: [[1.5, 0.40], [2.5, 0.24, 'out']],
        o: [[1.49, 0], [1.65, 1], [2.3, 1], [2.7, 0]],
      },
      {
        id: 'lale', quien: 'lale', h: 0.72, y: 0.96,
        src: [[0, 'lale/action'], [1.85, 'lale/talk']],
        x: [[0, 0.56], [5.25, 0.56], [5.95, 0.46, 'io'], [6.75, 0.65, 'io'], [7.45, 0.48, 'io'], [7.95, 0.59, 'io']],
      },
      {
        id: 'facu', quien: 'facu', src: 'facu/talk', h: 0.74, y: 0.96, x: 0.86, flip: 1,
      },
      {
        // Debajo de la mesa, el hocico y los ojos de Lois siguen la tabla como atados con un hilo.
        id: 'lois', quien: 'lois', h: 0.34,
        src: [[0, 'lois/idle'], [4.45, 'lois/action'], [5.2, 'cap2/lois_peek']],
        x: LOIS_HILO,
        y: [[0, 1.08], [4.45, 1.06, 'out'], [5.2, 1.03, 'rebote']],
        r: [[5.25, 0], [5.95, -8, 'io'], [6.75, 8, 'io'], [7.45, -7, 'io'], [7.95, 7, 'io']],
        osc: { desde: 7.95, ampX: 0.14, ampR: 7, freq: 2.3, fase: -0.14 },
      },
      {
        // Faldón de mesa con caída suave: queda justo arriba de la frente de Lois, sin taparle los ojos.
        id: 'mantel', tipo: 'mantelBorde', quieto: true, x: 0.56, y: 0.71, h: 0.085,
      },
      {
        // Tabla estrella que Lale mueve a un lado y al otro sobre la mesa.
        id: 'tabla', src: 'cap6/tabla_limpia', quieto: true, h: 0.21, y: 0.66,
        x: TABLA_VAIVEN,
        r: [[5.25, 0], [5.95, -5, 'io'], [6.75, 5, 'io'], [7.45, -4, 'io'], [7.95, 4, 'io']],
        osc: { desde: 7.95, ampX: 0.14, ampR: 4, freq: 2.3, fase: 0 },
      },
      { id: 'vacio', src: 'cap2/vacio_cooked', quieto: true, sobre: 'tabla', dx: -0.030, dy: -0.085, h: 0.105 },
      { id: 'tira', src: 'cap2/tira_cooked', quieto: true, sobre: 'tabla', dx: 0.028, dy: -0.095, h: 0.105 },
      { id: 'chorizo', src: 'cap2/chorizo_cooked', quieto: true, sobre: 'tabla', dx: 0.004, dy: -0.038, h: 0.085 },
      {
        id: 'relamida', tipo: 'onoma', texto: '¡Slurp!', centro: true, quieto: true, x: 0.58, y: 0.84, r: -6,
        h: [[5.18, 0.03], [5.32, 0.10, 'rebote']],
        o: [[5.17, 0], [5.20, 1, 'salto'], [5.85, 1], [6.15, 0]],
      },
    ],
    lineas: [
      { quien: 'mellis', de: 0.25, a: 1.7, x: 0.24, y: 0.28, texto: '¡Hay que compartir!' },
      { quien: 'lale', de: 1.9, a: 3.75, x: 0.56, y: 0.24, texto: '¿Quién me da una mano con la tabla?' },
      { quien: 'facu', de: 3.95, a: 5.15, x: 0.76, y: 0.24, texto: 'Vos no, Lois.' },
    ],
    sonidos: [[0.25, 'ui'], [1.4, 'kiss'], [2.0, 'sizzle'], [3.95, 'ui'], [5.2, 'lick'], [6.7, 'step']],
  },

  // 6. Cap. 5 → ¿Quién lava los platos? · 7 s
  cap6: {
    titulo: '¿Quién lava los platos?',
    fondo: 'postal',
    fondoCorte: { en: 4.55, fondo: 'cap6' },
    dur: 7,
    jugarEn: 5.95,
    jugarPos: { x: 0.26, y: 0.20 },
    cuadros: [0.5, 2.0, 3.5, 4.85, 6.2],
    actores: [
      {
        id: 'facu', quien: 'facu', h: 0.86, y: 1.15, x: 0.20,
        src: [[0, 'facu/celebrate'], [0.45, 'facu/talk']],
        o: [[0, 1], [4.54, 1], [4.55, 0, 'salto']],
      },
      {
        id: 'lale', quien: 'lale', src: 'lale/talk', h: 0.86, y: 1.15, x: 0.50,
        o: [[0, 1], [4.54, 1], [4.55, 0, 'salto']],
      },
      {
        // En el corte a la bacha, Cepi queda escondido detrás de la pila y luego solo en cuadro.
        id: 'cepi', quien: 'cepi', h: 0.86,
        src: [[0, 'cepi/talk'], [4.55, 'cepi/idle']],
        x: [[0, 0.80], [4.54, 0.80], [4.55, 0.50, 'salto']],
        y: [[0, 1.15], [4.54, 1.15], [4.55, 1.24, 'salto'], [5.45, 1.24], [6.05, 1.15, 'out']],
        r: [[4.55, -5], [5.45, -5], [6.05, 0, 'out']],
      },
      ...PILA_BACHA,
    ],
    lineas: [
      { quien: 'facu', de: 0.3, a: 1.6, x: 0.25, y: 0.24, texto: '¿Quién lava los platos?' },
      { quien: 'lale', de: 1.75, a: 3.1, x: 0.50, y: 0.24, texto: 'Cepi, ¿vos no resolvías todo?' },
      { quien: 'cepi', de: 3.25, a: 4.5, x: 0.74, y: 0.24, texto: '¡El carbón, Lale! ¡El carbón!' },
    ],
    sonidos: [[0.15, 'fanfare'], [1.75, 'ui'], [3.25, 'ui'], [4.55, 'serveImpact'], [5.25, 'rinse'], [6.05, 'splash']],
  },
})

/** El cuadro completo en el segundo t. Con fijo=true salta de un cuadro quieto al siguiente. */
export function evaluar(escena, t, fijo = false) {
  const tLinea = Math.min(t, escena.dur)
  const linea = escena.lineas.find((l) => tLinea >= l.de && tLinea < l.a) || null
  const tEval = fijo
    ? (escena.cuadros.filter((c) => c <= tLinea).at(-1) ?? escena.cuadros[0])
    : Math.min(t, escena.dur)
  const fondo = escena.fondoCorte && tEval >= escena.fondoCorte.en ? escena.fondoCorte.fondo : escena.fondo
  const porId = new Map()
  const actores = escena.actores.map((a, i) => {
    const [src, desde] = cuadro(a.src, tEval)
    const base = porId.get(a.sobre)
    const dx = base ? pista(a.dx, tEval, 0) : 0
    const dy = base ? pista(a.dy, tEval, 0) : 0
    const e = {
      id: a.id, src, flip: pista(a.flip, tEval, 0) > 0.5,
      x: base ? base.x + dx : pista(a.x, tEval, 0.5),
      y: base ? base.y + dy : pista(a.y, tEval, 1),
      h: pista(a.h, tEval, 0.5), r: pista(a.r, tEval, 0), o: pista(a.o, tEval, 1), sx: 1, sy: 1,
    }
    if (!fijo) {
      if (a.vibra && t >= a.vibra.desde) {
        const s = Math.sin((t - a.vibra.desde) * a.vibra.freq)
        e.x += a.vibra.ampX * s
        e.r += a.vibra.ampR * s
      }
      if (a.osc && t >= a.osc.desde) {
        const s = Math.sin((t - a.osc.desde) * a.osc.freq + (a.osc.fase || 0))
        e.x += a.osc.ampX * s
        e.r += a.osc.ampR * s
      }
      if (a.aplaste) {
        for (const g of a.aplaste) {
          const d = t - g
          if (d >= 0 && d < 0.32) {
            const p = Math.exp(-d * 11) * Math.cos(d * 28)
            e.sy -= 0.14 * p
            e.sx += 0.11 * p
          }
        }
      }
      if (!a.quieto) {
        const aire = 0.011 * Math.sin(t * 3.1 + i * 1.7)
        const d = tEval - desde
        const golpe = d >= 0 && d < 0.6 ? Math.exp(-d * 9) * Math.cos(d * 24) : 0
        const habla = linea && linea.quien === a.quien ? Math.abs(Math.sin(t * 10)) : 0
        e.sy += aire - 0.08 * golpe + 0.018 * habla
        e.sx += -aire * 0.7 + 0.055 * golpe - 0.008 * habla
        e.r += habla * 1.3 * Math.sin(t * 5)
      }
    }
    porId.set(a.id, e)
    return e
  })
  let temblor = 0
  if (!fijo) for (const g of escena.temblores || []) if (t >= g && t < g + 0.30) temblor = (1 - (t - g) / 0.30) ** 2
  return {
    actores,
    linea,
    fondo,
    jugar: t >= escena.jugarEn,
    sacudida: temblor * Math.sin(t * 78),
  }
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

/** Resuelve el fondo de la escena, incluido el quincho 3D (`fondo.webp`). */
export function rutaFondo(id) {
  return id === 'quincho3d' ? 'fondo.webp' : getBackdrop(id)
}
