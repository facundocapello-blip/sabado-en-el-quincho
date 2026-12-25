/**
 * Cinemáticas en video. El video va mudo y la voz suena por el banco del juego: así respeta «Silenciar»
 * y ningún celular la bloquea por no haber tocado la pantalla justo antes.
 */
import { ELENCO } from './elenco.mjs'
import { NOMBRES, armarMarco, crear } from './cine-marco.mjs'
import { VIDEOS } from './cine-video-datos.mjs'

export { VIDEOS }
export const rutaVideo = (id) => `./saga/cine-video/${id}.mp4`
export const rutaVoz = (id) => `./saga/cine-video/${id}.m4a`
export const lineaEn = (v, t) => v.lineas.find((l) => t >= l.de && t < l.a) || null
/** Manda la voz: si la imagen quedó atrás en un celular lento, se apura. Saltar la congela mientras se acomoda: solo si quedó muy lejos. Devuelve la velocidad del video, o 'saltar'. */
export const alcanzar = (atraso) => (atraso > 1.6 ? 'saltar' : atraso > 0.5 ? 2 : atraso > 0.08 ? 1.25 : 1)

const ESPERA = 7000
const TRABADO = 6000
const pedidos = new Map()

/** Baja la escena antes de que haga falta. Se llama dos veces sin problema. */
export function precargarCine(id) {
  if (!VIDEOS[id]) return null
  if (!pedidos.has(id)) {
    const bajar = async (ruta) => {
      const r = await fetch(ruta)
      if (!r.ok) throw new Error(`${ruta}: ${r.status}`)
      return r
    }
    const p = Promise.all([
      bajar(rutaVideo(id)).then((r) => r.blob()),
      // Sin la voz la escena se entiende igual: están los textos.
      bajar(rutaVoz(id)).then((r) => r.arrayBuffer()).catch(() => null),
    ])
    p.catch(() => pedidos.delete(id))
    pedidos.set(id, p)
  }
  return pedidos.get(id)
}

export function mountCineVideo({ container, chapterId, titulo, audio, onDone, onFail }) {
  const v = VIDEOS[chapterId]
  let raf = 0
  let reloj = 0
  let url = ''
  let pista = null
  let linea = null
  let ultimo = -1
  let quietoDesde = 0
  let salto = -Infinity
  const { root, marco, leido, signal, destroy, terminar } = armarMarco({
    container, titulo, fondo: v.fondo, audio, onDone, alSoltar() {
      cancelAnimationFrame(raf)
      clearTimeout(reloj)
      pista?.cortar()
      video.pause()
      video.removeAttribute('src')
      URL.revokeObjectURL(url)
      pedidos.delete(chapterId)
    },
  })
  const video = crear('video', 'cine-video', marco)
  video.muted = true
  video.playsInline = true
  video.disablePictureInPicture = true
  video.setAttribute('aria-hidden', 'true')
  const letra = crear('div', 'cine-letra', marco)
  letra.hidden = true
  letra.setAttribute('aria-hidden', 'true')
  const quien = crear('b', '', letra)
  const dicho = crear('span', '', letra)
  const vertical = window.matchMedia('(orientation: portrait)')

  function fallar() {
    if (signal.aborted) return
    destroy()
    onFail()
  }

  function pintarLinea(nueva) {
    if (nueva === linea) return
    linea = nueva
    letra.hidden = !linea
    if (!linea) return
    quien.textContent = NOMBRES[linea.quien] || ELENCO[linea.quien].name
    dicho.textContent = linea.texto
    leido.textContent = `${quien.textContent}: ${linea.texto}`
  }

  function tic(ahora) {
    if (signal.aborted) return
    raf = requestAnimationFrame(tic)
    if (document.hidden || vertical.matches) {
      video.pause()
      pista?.cortar()
      quietoDesde = ahora
      return
    }
    if (video.ended) return terminar()
    if (video.paused) video.play().catch((e) => { if (e.name !== 'AbortError') fallar() })
    const t = video.currentTime
    if (t !== ultimo) quietoDesde = ahora
    else if (ahora - quietoDesde > TRABADO) return t > 0 ? terminar() : fallar()
    ultimo = t
    if (!t) return
    video.classList.add('va')
    const voz = pista?.seguir(t) ?? null
    const paso = voz === null ? 1 : alcanzar(voz - t)
    if (paso !== 'saltar') { if (video.playbackRate !== paso) video.playbackRate = paso }
    else if (!video.seeking && ahora - salto > 3000) {
      salto = ahora
      video.currentTime = Math.min(voz + 0.1, v.dur - 0.1)
    }
    pintarLinea(lineaEn(v, voz ?? t))
  }

  container.replaceChildren(root)
  root.focus({ preventScroll: true })
  reloj = setTimeout(fallar, ESPERA)
  video.addEventListener('error', fallar, { signal })
  precargarCine(chapterId).then(async ([pelicula, voz]) => {
    if (signal.aborted) return
    if (voz) pista = await audio.pista(voz.slice(0)).catch(() => null)
    if (signal.aborted) return
    clearTimeout(reloj)
    url = URL.createObjectURL(pelicula)
    video.src = url
    quietoDesde = performance.now()
    raf = requestAnimationFrame(tic)
  }).catch(fallar)
  return { destroy }
}
