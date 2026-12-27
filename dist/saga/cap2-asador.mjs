/**
 * Cap. 2 · El asador en su parrilla.
 *
 * Solo mira y actúa: lee los eventos de cap2-reglas.mjs y elige un gesto de anima.mjs.
 * No recibe toques ni cambia nada de la partida.
 */
export const GESTOS = Object.freeze({
  mira: 'lalem-mira',
  apantalla: 'lalem-apantalla',
  vuelta: 'lalem-vuelta',
  prueba: 'lalem-prueba',
  panico: 'lalem-panico',
  quemado: 'lalem-quemado',
  llama: 'lalem-llama',
  aplauso: 'lalem-aplaude',
  echa: 'lalem-echa',
})

const POR_EVENTO = Object.freeze({
  fan: 'apantalla',
  flare: 'panico',
  flip: 'vuelta',
  smoking: 'panico',
  burn: 'quemado',
  'lois-shoo': 'aplauso',
  'lois-steal': 'panico',
})

// Segundos que dura cada gesto antes de volver a mirar el fuego
const DURA = Object.freeze({ apantalla: 0.8, vuelta: 0.78, prueba: 1.9, quemado: 1.7 })

/** Qué hace el asador ante un evento de las reglas ('' si sigue en lo suyo). */
export function reaccion(e) {
  if (e.type === 'serve') return e.perfect ? 'aplauso' : 'prueba'
  if (e.type === 'finish') return e.result.stars >= 2 ? 'llama' : 'quemado'
  return POR_EVENTO[e.type] || ''
}

export const ASADOR_CSS = `
.c2-asador{position:absolute;right:3%;top:21.4%;width:26%;height:49.3%;clip-path:inset(-30% -40% 0 -40%);pointer-events:none}
.c2-asador-cuerpo{position:absolute;inset:0;transform-origin:50% 100%}
.c2-asador .anima{bottom:-2%;top:2%;transform:scaleX(-1);filter:sepia(.16) saturate(1.12) brightness(.97)}
.c2-asador.salta .c2-asador-cuerpo{animation:c2salta .34s cubic-bezier(.34,1.56,.64,1)}
@keyframes c2salta{0%{transform:scale(1.05,.94)}45%{transform:scale(.98,1.025)}100%{transform:scale(1)}}
.c2--rm .c2-asador .c2-asador-cuerpo{animation:none}
`

/** `el` y `animas` son los del capítulo; `estatico` es el dibujo que se ve mientras cargan los gestos. */
export function createAsador({ el, animas, estatico }) {
  const node = el('div', 'c2-asador', { 'aria-hidden': 'true' })
  const cuerpo = el('div', 'c2-asador-cuerpo')
  const lale = animas.actor({ clave: GESTOS.mira, estatico })
  animas.precargar(Object.values(GESTOS))
  cuerpo.append(lale.node)
  node.append(cuerpo)

  let pose = ''
  let hasta = 0

  return {
    node,
    reset() {
      pose = ''
      node.classList.remove('salta')
    },
    react(e, now) {
      const p = reaccion(e)
      if (!p) return
      // Seguir abanicando alarga el mismo gesto; todo lo demás arranca de cero
      const sigue = p === 'apantalla' && pose === p
      pose = p
      hasta = e.type === 'finish' ? Infinity : now + (DURA[p] || 1.3)
      if (sigue) return
      lale.poner(GESTOS[p], { reinicia: true })
      node.classList.remove('salta')
      if (p === 'apantalla' || p === 'vuelta') return
      void node.offsetWidth // reinicia el saltito
      node.classList.add('salta')
    },
    update(now, loisCerca) {
      if (pose && now > hasta) {
        pose = ''
        node.classList.remove('salta')
      }
      lale.poner(GESTOS[pose || (loisCerca ? 'echa' : 'mira')])
    },
  }
}
