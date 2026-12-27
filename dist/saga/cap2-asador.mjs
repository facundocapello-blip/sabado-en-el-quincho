/**
 * Cap. 2 · El asador en su parrilla.
 *
 * Solo mira y actúa: lee los eventos de cap2-reglas.mjs y elige un dibujo.
 * No recibe toques ni cambia nada de la partida.
 */
export const POSES = Object.freeze({
  idle: ['idle', '2-mirando_a'],
  mira: ['2-mirando_a', '2-mirando_b'],
  vuelta: ['3-dando-vuelta_a', '3-dando-vuelta_b'],
  prueba: ['4-probando_a', '4-probando_b'],
  panico: ['5-panico_a', '5-panico_a'],
  quemado: ['6-quemado_a', '6-quemado_b'],
  llama: ['7-llamando-a-la-mesa_a', '7-llamando-a-la-mesa_b'],
  aplauso: ['8-aplauso_a', '8-aplauso_b'],
})

const POR_EVENTO = Object.freeze({
  flare: 'panico',
  'cut-in': 'mira',
  flip: 'vuelta',
  smoking: 'panico',
  burn: 'quemado',
  'lois-shoo': 'aplauso',
  'lois-steal': 'panico',
})

/** Qué hace el asador ante un evento de las reglas ('' si sigue en lo suyo). */
export function reaccion(e) {
  if (e.type === 'serve') return e.perfect ? 'aplauso' : 'prueba'
  if (e.type === 'finish') return e.result.stars >= 2 ? 'llama' : 'quemado'
  return POR_EVENTO[e.type] || ''
}

export const ASADOR_CSS = `
.c2-asador{position:absolute;right:3%;top:20%;width:26%;height:49.3%;clip-path:inset(-25% -25% 0 -25%);pointer-events:none}
.c2-asador-cuerpo{position:absolute;inset:0;transform-origin:50% 100%;filter:drop-shadow(-.5em .3em .7em #2a100680);animation:c2respira 3.8s ease-in-out infinite}
.c2-asador img{position:absolute;bottom:-2%;left:50%;height:100%;transform:translateX(-50%) scaleX(-1);filter:sepia(.16) saturate(1.12) brightness(.97);opacity:0}
/* cambio seco, como en la animación cuadro a cuadro: fundir dos poses muestra dos Lales */
.c2-asador img.ve{opacity:1;z-index:1}
.c2-asador.salta .c2-asador-cuerpo{animation:c2salta .34s cubic-bezier(.34,1.56,.64,1)}
@keyframes c2respira{0%,100%{transform:none}30%{transform:scale(1.006,.988) rotate(-.5deg)}65%{transform:scale(.998,1.005) rotate(.6deg)}}
@keyframes c2salta{0%{transform:scale(1.09,.88)}45%{transform:scale(.96,1.05)}100%{transform:scale(1)}}
.c2--rm .c2-asador .c2-asador-cuerpo{animation:none}
`

/** `el` y `makeImg` son los del capítulo; `url` recibe el nombre del dibujo. */
export function createAsador({ el, makeImg, url }) {
  const node = el('div', 'c2-asador', { 'aria-hidden': 'true' })
  const cuerpo = el('div', 'c2-asador-cuerpo')
  const imgs = {}
  for (const n of new Set(Object.values(POSES).flat())) {
    const img = makeImg(url(n), '')
    // Decodificado de antes: al cambiar de pose no puede parpadear
    img.setAttribute('decoding', 'sync')
    img.decode?.().catch(() => {})
    imgs[n] = img
    cuerpo.append(img)
  }
  node.append(cuerpo)

  let pose = ''
  let desde = 0
  let hasta = 0
  let cuadro = ''

  return {
    node,
    reset() {
      pose = ''
      node.classList.remove('salta')
    },
    react(e, now) {
      const p = reaccion(e)
      if (!p) return
      pose = p
      desde = now
      hasta = e.type === 'finish' ? Infinity : now + (p === 'vuelta' ? 0.75 : 1.2)
      node.classList.remove('salta')
      void node.offsetWidth // reinicia el saltito
      node.classList.add('salta')
    },
    update(now, loisCerca) {
      if (pose && now > hasta) {
        pose = ''
        desde = now
        node.classList.remove('salta')
      }
      const par = POSES[pose || (loisCerca ? 'mira' : 'idle')]
      const n = Math.floor((now - desde) / (pose === 'vuelta' ? 0.16 : pose ? 0.38 : 3.4))
      const sig = par[pose === 'vuelta' ? Math.min(1, n) : n % 2]
      if (sig === cuadro) return
      imgs[cuadro]?.classList.remove('ve')
      imgs[sig].classList.add('ve')
      cuadro = sig
    },
  }
}
