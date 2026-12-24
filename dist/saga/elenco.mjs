/**
 * Catálogo oficial del elenco familiar (11 personajes) de
 * «Sábado en el quincho · Operación Asado».
 *
 * - Los 11 tienen dibujos transparentes (.webp). Mery, por ahora, solo retrato.
 * - Un id desconocido recibe un avatar SVG con su inicial.
 * - Cero fotos reales en el repositorio.
 */

function makeFallbackSvg(initials, accent, bg) {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">` +
    `<circle cx="128" cy="128" r="118" fill="${bg}" stroke="#49281f" stroke-width="12"/>` +
    `<circle cx="128" cy="102" r="46" fill="${accent}" opacity="0.22"/>` +
    `<text x="128" y="150" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="900" font-size="86" fill="#49281f">${initials}</text>` +
    `</svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

function pixarSprites(id, poseMap = { idle: 'pose1', talk: 'pose2', action: 'pose3', celebrate: 'pose4' }, extras = []) {
  const base = `saga/personajes/${id}`
  return Object.freeze({
    ready: true,
    retrato: `${base}/retrato.webp`,
    pose1: `${base}/pose1.webp`,
    pose2: `${base}/pose2.webp`,
    pose3: `${base}/pose3.webp`,
    pose4: `${base}/pose4.webp`,
    poses: Object.freeze({
      idle: `${base}/${poseMap.idle}.webp`,
      talk: `${base}/${poseMap.talk}.webp`,
      action: `${base}/${poseMap.action}.webp`,
      celebrate: `${base}/${poseMap.celebrate}.webp`,
      ...Object.fromEntries(extras.map((name) => [name, `${base}/${name}.webp`])),
    }),
  })
}

/** Personajes con menos dibujos: cada gesto dice qué archivo usa; el que falta usa el retrato. */
function dibujos(id, { talk = 'retrato', action = 'retrato', celebrate = 'retrato' } = {}, extras = []) {
  const url = (name) => `saga/personajes/${id}/${name}.webp`
  const poses = Object.freeze({ idle: url('retrato'), talk: url(talk), action: url(action), celebrate: url(celebrate), ...Object.fromEntries(extras.map((name) => [name, url(name)])) })
  return Object.freeze({
    ready: true,
    retrato: poses.idle,
    pose1: poses.idle,
    pose2: poses.talk,
    pose3: poses.action,
    pose4: poses.celebrate,
    poses,
  })
}

export const ELENCO = Object.freeze({
  zelois: Object.freeze({
    id: 'zelois',
    name: 'Ze Lois',
    role: 'Papá · Maestro de la mesa',
    color: '#d97742',
    badge: '¿Comiste, Luisa?',
    traits: Object.freeze(['atento', 'charlatán', 'vigila que Luisa coma']),
    lines: Object.freeze({
      signature: '¿Comiste, Luisa? ¿Comiste, Luisa?',
      table: Object.freeze([
        '¿Comiste, Luisa? ¿Comiste, Luisa?',
        '¡Servite vos también, Luisa!',
        '¡A la mesa que se enfría el asado!',
      ]),
      grill: Object.freeze([
        'Fuego tranquilo, Lale, sin apuro.',
        '¡Ese olor ya llegó hasta la esquina!',
      ]),
      celebrate: '¡Aplauso para el asador! ¿Comiste, Luisa?',
    }),
    sprites: pixarSprites('zelois'),
  }),

  mami: Object.freeze({
    id: 'mami',
    name: 'Mami (Luisa)',
    shortName: 'Luisa',
    role: 'Mamá · Alma del quincho',
    color: '#e57a93',
    badge: 'Un pedacito tiernito',
    traits: Object.freeze(['cariñosa', 'cómplice de las mellis', 'organiza la mesa']),
    lines: Object.freeze({
      signature: '¡Dejalas, Kichi, si es un pedacito re tiernito!',
      mellis: Object.freeze([
        'Tomá un pedacito chiquito de carne, mi amor...',
        '¡Ay Kichi, no seas exagerado, mirá cómo le gusta!',
      ]),
      table: Object.freeze([
        'Sí, Ze Lois, ya comí... ¡pasá la ensalada!',
        '¡Nadie se sienta sin servilletas!',
      ]),
      celebrate: '¡Qué lindo verlos a todos juntos en la mesa!',
    }),
    sprites: dibujos('mami', { action: 'oferta' }, ['oferta', 'mano']),
  }),

  facu: Object.freeze({
    id: 'facu',
    name: 'Facu',
    role: 'Hermano · Corredor de la tabla',
    color: '#2e3138',
    badge: 'Tabla en mano',
    traits: Object.freeze(['rápido', 'esquiva a Lois', 'conecta el quincho']),
    lines: Object.freeze({
      signature: '¡Paso libre que sale la tabla!',
      serve: Object.freeze([
        '¡Abran cancha que quema la tabla!',
        '¡Lois, quieto ahí, esa pelota es tuya!',
      ]),
      celebrate: '¡A comer! ¡Tabla intacta en la mesa!',
    }),
    sprites: pixarSprites('facu'),
  }),

  lale: Object.freeze({
    id: 'lale',
    name: 'Lale',
    role: 'Hermano · El Asador',
    color: '#6b94b8',
    badge: 'Señor de las brasas',
    traits: Object.freeze(['asador oficial', 'controla las brasas', 'punto justo']),
    lines: Object.freeze({
      signature: 'El asado no se apura: fuego parejo y paciencia.',
      grill: Object.freeze([
        '¡Falta brasa en esa punta, Cepi!',
        '¡Sale el vacío a punto!',
        '¡No me pinchen el chorizo!',
      ]),
      celebrate: '¡Aplauso para el asador!',
    }),
    sprites: pixarSprites('lale'),
  }),

  cepi: Object.freeze({
    id: 'cepi',
    name: 'Cepi',
    role: 'Hermano · Compras y logística total',
    color: '#3f7f68',
    badge: 'Se encarga de todo',
    traits: Object.freeze(['siempre hace las compras', 'resuelve todo', 'no se olvida el carbón']),
    lines: Object.freeze({
      signature: 'Tranquilos, yo paso a comprar y resuelvo todo.',
      shopping: Object.freeze([
        'Carbón, hielo, pan y bebida... ¡no me olvido nada!',
        '¡Si no iba yo, comíamos pan solo!',
      ]),
      dishes: Object.freeze([
        'Dale que entre todos liquidamos la bacha en dos minutos.',
      ]),
      celebrate: '¡Todo comprado y resuelto como siempre!',
    }),
    sprites: pixarSprites('cepi'),
  }),

  kichi: Object.freeze({
    id: 'kichi',
    name: 'Kichi',
    role: 'Hermano · El más cabrón (y papá de las mellis)',
    color: '#2b4368',
    badge: '¡No les des carne!',
    traits: Object.freeze(['el más cabrón de todos', 'llega con las mellis', 'se enoja por todo', 'grita los goles']),
    lines: Object.freeze({
      signature: '¡Mami! ¡No les des carne a las mellis que no pueden!',
      mellis: Object.freeze([
        '¡Recién llegamos y ya les están dando carne!',
        '¡No pueden comer carne todavía, Luisa!',
        '¡Quédense quietas en la sillita, por favor!',
      ]),
      tv: Object.freeze([
        '¡GOOOL! ¡Mirá ese golazo!',
        '¡Cuidado con la tabla, Facu!',
      ]),
      celebrate: 'Bueno, está bien... ¡salió espectacular el asado!',
    }),
    sprites: pixarSprites('kichi'),
  }),

  mery: Object.freeze({
    id: 'mery',
    name: 'Mery',
    role: 'Familia de Kichi · Calma en la tormenta',
    color: '#9c6bb3',
    badge: 'Respirá, Kichi',
    traits: Object.freeze(['serena', 'ataja vasos a tiempo', 'calma a Kichi']),
    lines: Object.freeze({
      signature: '¡Respirá, Kichi! ¡Mirá el beso al techo que tiraron!',
      mellis: Object.freeze([
        '¡Hay que compartir, chicas!',
        '¡Ojo el vasito de agua!',
      ]),
      celebrate: '¡Sobrevivimos al almuerzo con las mellis!',
    }),
    sprites: dibujos('mery'),
  }),

  martu: Object.freeze({
    id: 'martu',
    name: 'Martu',
    role: 'Hija de Kichi (4 años) · Ayudante estrella',
    color: '#f0a830',
    badge: '4 años · Ayudante',
    traits: Object.freeze(['curiosa', 'dibuja todo con crayones', 'ayuda con la mesa', 'cuida a las mellis']),
    lines: Object.freeze({
      signature: '¡Yo ayudo a poner la mesa y cuido a las mellis!',
      table: Object.freeze([
        '¡Los vasos van acá!',
        '¡Mirá a Lois esperando abajo!',
      ]),
      celebrate: '¡Ganamos todos juntos!',
    }),
    sprites: dibujos('martu', { action: 'dibuja' }, ['dibuja']),
  }),

  ema: Object.freeze({
    id: 'ema',
    name: 'Ema',
    role: 'Melli (2 años) · Terremoto en la sillita',
    color: '#df7b96',
    badge: '¡Beso al techo!',
    traits: Object.freeze(['imposible de tener quieta en la sillita', 'aplaude feliz', 'beso mirando al techo']),
    shareCue: Object.freeze({
      prompt: '¡Hay que compartir!',
      reaction: 'Levanta la cabeza mirando al techo y da un beso',
      bubble: '¡Mua! (mirando al techo)',
    }),
    lines: Object.freeze({
      signature: '¡Beso al techo! *mua*',
      mellis: Object.freeze([
        '¡Upa! ¡No quiero sillita!',
        '¡Aplaudo! ¡Aplaudo!',
        '¡Mua! *mira al techo y da un beso*',
      ]),
      celebrate: '¡Bravo! *aplaude con las dos manitos*',
    }),
    sprites: pixarSprites('ema', { idle: 'pose1', talk: 'pose3', action: 'pose4', celebrate: 'pose2' }),
  }),

  valen: Object.freeze({
    id: 'valen',
    name: 'Valen',
    role: 'Melli (2 años) · Dúo dinámico en la sillita',
    color: '#cf6c88',
    badge: '¡Hay que compartir!',
    traits: Object.freeze(['imposible de tener quieta en la sillita', 'señala todo', 'beso mirando al techo']),
    shareCue: Object.freeze({
      prompt: '¡Hay que compartir!',
      reaction: 'Levanta la cabeza mirando al techo y da un beso',
      bubble: '¡Mua! (mirando al techo)',
    }),
    lines: Object.freeze({
      signature: '¡Mío! ... ¡Mua! *mira al techo*',
      mellis: Object.freeze([
        '¡Ese es mío!',
        '¡Quiero bajar de la sillita!',
        '¡Mua! *mira al techo y da un beso*',
      ]),
      celebrate: '¡Yeeey! *brazos arriba*',
    }),
    sprites: pixarSprites('valen'),
  }),

  lois: Object.freeze({
    id: 'lois',
    name: 'Lois',
    role: 'El perro · Radar de asado y pelota',
    color: '#b87643',
    badge: '¡Guau!',
    traits: Object.freeze(['persigue la pelota', 'vigila la parrilla', 'siempre contento']),
    lines: Object.freeze({
      signature: '¡Guau! (¿Sobró un huesito?)',
      bark: Object.freeze([
        '¡Guau! ¡Pelota!',
        '¡Guau! (Huelo vacío a diez metros)',
      ]),
      celebrate: '¡Guau, guau! *salta de alegría*',
    }),
    sprites: pixarSprites('lois', undefined, ['asoma', 'corre', 'roba', 'relame']),
  }),
})

export const ELENCO_IDS = Object.freeze(Object.keys(ELENCO))

export function createCastHelper(baseUrl = '') {
  const prefix = baseUrl ? baseUrl.replace(/\/+$/, '') + '/' : ''
  function resolve(path) {
    if (!path || path.startsWith('data:') || path.startsWith('http') || path.startsWith('/')) return path
    return `${prefix}${path}`
  }
  function get(id) {
    return ELENCO[id] || null
  }
  function portrait(id) {
    const c = ELENCO[id]
    return c ? resolve(c.sprites.retrato) : makeFallbackSvg('?', '#803e26', '#fff4d2')
  }
  function pose(id, poseName = 'idle') {
    const c = ELENCO[id]
    if (!c) return makeFallbackSvg('?', '#803e26', '#fff4d2')
    const raw = c.sprites.poses[poseName] || c.sprites[poseName] || c.sprites.pose1
    return resolve(raw)
  }
  function listReady() {
    return ELENCO_IDS.filter((id) => ELENCO[id].sprites.ready)
  }
  function listPending() {
    return ELENCO_IDS.filter((id) => !ELENCO[id].sprites.ready)
  }
  return Object.freeze({
    all: ELENCO,
    ids: ELENCO_IDS,
    get,
    portrait,
    pose,
    listReady,
    listPending,
  })
}
