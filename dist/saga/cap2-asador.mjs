/**
 * Cap. 2 · El asador al lado de su parrilla, parado en el piso y de cuerpo entero.
 *
 * Solo mira y actúa: lee los eventos de cap2-reglas.mjs y elige un dibujo.
 * No recibe toques ni cambia nada de la partida. Las piernas son un dibujo
 * aparte, quieto en el piso; arriba cambia el torso (arte/garincito/lale.py).
 *
 * Cada acción es una lista de [cuadro, segundos]. `fin` dice qué hace al
 * terminar: 'sigue' repite, 'queda' se clava en el último cuadro.
 */
export const ACCIONES = Object.freeze({
  mira: { fin: 'sigue', cuadros: [[0, 2.2], [1, 0.06], [2, 0.09], [1, 0.06], [0, 1.5], [3, 1.1], [4, 0.5], [3, 0.6], [1, 0.06], [2, 0.09], [1, 0.06]] },
  atento: { usa: 'mira', fin: 'sigue', cuadros: [[3, 0.9], [4, 0.35]] },
  espera: { usa: 'apantalla', fin: 'sigue', cuadros: [[0, 1]] },
  apantalla: { fin: 'queda', cuadros: [[0, 0.03], [1, 0.045], [2, 0.045], [3, 0.09], [2, 0.05], [4, 0.06], [5, 0.12]] },
  vuelta: { fin: 'queda', cuadros: [[0, 0.12], [1, 0.12], [2, 0.12], [3, 0.2], [2, 0.12], [0, 0.2]] },
  prueba: { fin: 'queda', cuadros: [[0, 0.18], [1, 0.22], [2, 0.3], [3, 0.35], [4, 0.4]] },
  panico: { fin: 'sigue', cuadros: [[0, 0.1], [1, 0.16], [3, 0.12], [2, 0.16], [3, 0.12]] },
  quemado: { fin: 'queda', cuadros: [[0, 0.3], [1, 0.45], [2, 0.6]] },
  llama: { fin: 'sigue', cuadros: [[0, 0.4], [1, 0.4], [0, 0.3], [2, 0.26], [3, 0.26], [2, 0.26], [3, 0.26]] },
  aplaude: { fin: 'sigue', cuadros: [[0, 0.09], [1, 0.05], [2, 0.09], [1, 0.05], [0, 0.09], [1, 0.05], [3, 0.09], [1, 0.05]] },
  echa: { fin: 'queda', cuadros: [[0, 0.2], [1, 0.4], [2, 0.6]] },
})

/** Todos los dibujos que usa el asador, sin repetir. */
export const DIBUJOS = Object.freeze([
  'piernas',
  ...new Set(Object.entries(ACCIONES).flatMap(([id, a]) => a.cuadros.map(([n]) => `${a.usa || id}_${n}`))),
])

const POR_EVENTO = Object.freeze({
  fan: 'apantalla',
  flare: 'panico',
  flip: 'vuelta',
  smoking: 'panico',
  burn: 'quemado',
  'lois-shoo': 'echa',
  'lois-steal': 'panico',
})

/** Qué hace el asador ante un evento de las reglas ('' si sigue en lo suyo). */
export function reaccion(e) {
  if (e.type === 'serve') return e.perfect ? 'aplaude' : 'prueba'
  if (e.type === 'finish') return e.result.stars >= 2 ? 'llama' : 'quemado'
  return POR_EVENTO[e.type] || ''
}

/** Cuadro de una acción a los `t` segundos de empezada. */
export function cuadroEn(accion, t) {
  const a = ACCIONES[accion]
  const total = a.cuadros.reduce((s, [, d]) => s + d, 0)
  let r = a.fin === 'sigue' ? t % total : Math.min(t, total)
  let n = a.cuadros[a.cuadros.length - 1][0]
  for (const [c, d] of a.cuadros) {
    if (r < d) {
      n = c
      break
    }
    r -= d
  }
  return `${a.usa || accion}_${n}`
}

// La caja es el lienzo cuadrado de los dibujos, espejado: la cadera cae en (55 %, 78,3 %)
export const ASADOR_CSS = `
.c2-asador{position:absolute;left:60.8%;top:24.3%;width:36.45%;height:64.8%;z-index:2;pointer-events:none;transition:transform .26s cubic-bezier(.3,.9,.4,1)}
.c2-asador.paso{transform:translateX(-5%)}
.c2-asador.lado{transform:translateX(-11%)}
.c2-asador-cuerpo{position:absolute;inset:0;transform:scaleX(-1);filter:sepia(.14) saturate(1.1) brightness(.96) drop-shadow(.55em .25em .6em #2a100670)}
.c2-asador-torso{position:absolute;inset:0;transform-origin:45% 78.3%;animation:c2respira 3.6s ease-in-out infinite}
.c2-asador img{position:absolute;left:0;top:0;width:100%;height:auto;opacity:0}
/* cambio seco, como en la animación cuadro a cuadro: fundir dos poses muestra dos Lales */
.c2-asador img.ve,.c2-asador img.c2-asador-piernas{opacity:1}
.c2-asador img.c2-asador-piernas{top:74%}
.c2-asador.salta .c2-asador-torso{animation:c2salta .3s cubic-bezier(.34,1.4,.64,1)}
@keyframes c2respira{0%,100%{transform:none}45%{transform:scale(1.004,1.009) rotate(.35deg)}}
@keyframes c2salta{0%{transform:scale(1.02,.965)}50%{transform:scale(.995,1.015)}100%{transform:none}}
.c2--rm .c2-asador{transition:none}
.c2--rm .c2-asador .c2-asador-torso{animation:none}
`

/** `el` y `makeImg` son los del capítulo; `url` recibe el nombre del dibujo. */
export function createAsador({ el, makeImg, url }) {
  const node = el('div', 'c2-asador', { 'aria-hidden': 'true' })
  const cuerpo = el('div', 'c2-asador-cuerpo')
  const torso = el('div', 'c2-asador-torso')
  const imgs = {}
  for (const n of DIBUJOS) {
    const img = makeImg(url(n), '')
    // Decodificado de antes: al cambiar de pose no puede parpadear
    img.setAttribute('decoding', 'sync')
    img.decode?.().catch(() => {})
    imgs[n] = img
    if (n !== 'piernas') torso.append(img)
  }
  imgs.piernas.classList.add('c2-asador-piernas')
  cuerpo.append(imgs.piernas, torso)
  node.append(cuerpo)

  let accion = ''
  let desde = 0
  let hasta = 0
  let cuadro = ''
  let calma = ''
  let calmaDesde = 0

  return {
    node,
    reset() {
      accion = ''
      node.classList.remove('salta')
    },
    react(e, now) {
      const a = reaccion(e)
      if (!a) return
      accion = a
      desde = now
      const dura = ACCIONES[a].cuadros.reduce((s, [, d]) => s + d, 0)
      hasta = e.type === 'finish' ? Infinity : now + (ACCIONES[a].fin === 'sigue' ? 1.25 : dura)
      if (a === 'apantalla') return
      node.classList.remove('salta')
      void node.offsetWidth // reinicia el saltito
      node.classList.add('salta')
    },
    /** `lois`: de qué lado está ('' si no está). `fuego`: todavía se abanica. */
    update(now, { lois = '', fuego = false } = {}) {
      if (accion && now > hasta) {
        accion = ''
        node.classList.remove('salta')
      }
      const quieto = fuego ? 'espera' : lois ? 'atento' : 'mira'
      if (quieto !== calma || accion) {
        calma = quieto
        calmaDesde = now
      }
      node.classList.toggle('paso', accion === 'vuelta')
      node.classList.toggle('lado', lois === 'right')
      const sig = accion ? cuadroEn(accion, now - desde) : cuadroEn(quieto, now - calmaDesde)
      if (sig === cuadro) return
      imgs[cuadro]?.classList.remove('ve')
      imgs[sig].classList.add('ve')
      cuadro = sig
    },
  }
}
