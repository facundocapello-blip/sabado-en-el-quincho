/** Cinemáticas: en video si se puede; si no, dibujadas con el guion de ./cine-guion.mjs. */
import { prefersReducedMotion } from './contrato.mjs'
import { ELENCO } from './elenco.mjs'
import { getBackdrop } from './fondos.mjs'
import { NOMBRES, armarMarco, crear } from './cine-marco.mjs'
import { VIDEOS, mountCineVideo } from './cine-video.mjs'
import { ESCENAS, evaluar, rutaSprite, sonidosEntre, sprites } from './cine-guion.mjs'

const ESPERA_IMAGENES = 1500

export function mountCine(opciones) {
  const titulo = ESCENAS[opciones.chapterId].titulo
  if (!VIDEOS[opciones.chapterId] || prefersReducedMotion()) return mountDibujada(opciones)
  let actual = mountCineVideo({ ...opciones, titulo, onFail: () => { actual = mountDibujada(opciones) } })
  return { destroy: () => actual.destroy() }
}

function mountDibujada({ container, chapterId, audio, cast, onDone }) {
  const escena = ESCENAS[chapterId]
  const reduce = prefersReducedMotion()
  const fondo = getBackdrop(escena.fondo)
  let raf = 0
  const { root, marco, leido, signal, destroy, terminar } = armarMarco({
    container, titulo: escena.titulo, fondo: escena.fondo, audio, onDone, alSoltar: () => cancelAnimationFrame(raf),
  })
  const mundo = crear('div', 'cine-mundo', marco)
  const telon = crear('img', 'cine-fondo', mundo)
  telon.alt = ''
  telon.src = fondo
  if (escena.zoom) telon.style.transform = `scale(${escena.zoom})`

  // Cada pose es su propia imagen: cambiar de pose no vuelve a decodificar ni parpadea.
  const vistas = escena.actores.map((a) => {
    const sombra = a.sombra ? crear('div', 'cine-actor centro cine-sombra', mundo) : null
    const clase = `cine-actor${a.centro ? ' centro' : ''}`
    const nodos = new Map()
    if (a.tipo) {
      const n = crear('div', `${clase} cine-${a.tipo}`, mundo)
      if (a.texto) n.textContent = a.texto
      nodos.set(undefined, n)
    } else {
      for (const s of sprites({ actores: [a] })) {
        const img = crear('img', clase, mundo)
        img.alt = ''
        img.draggable = false
        img.onerror = () => { img.style.visibility = 'hidden' }
        img.src = rutaSprite(s, cast)
        nodos.set(s, img)
      }
    }
    return { a, nodos, sombra }
  })

  const globo = crear('div', 'cine-globo', marco)
  globo.hidden = true
  globo.setAttribute('aria-hidden', 'true')
  const quien = crear('b', '', globo)
  const dicho = crear('span', '', globo)

  let W = 0
  let H = 0
  let t = 0
  let sonado = -1
  let antes = 0
  let linea = null
  const vertical = window.matchMedia('(orientation: portrait)')
  const medir = () => {
    W = marco.clientWidth
    H = marco.clientHeight
  }

  function pintarGlobo(nueva) {
    linea = nueva
    globo.hidden = !linea
    globo.classList.remove('nuevo')
    if (!linea) return
    const nombre = NOMBRES[linea.quien] || ELENCO[linea.quien].name
    quien.textContent = nombre
    // Que «¿Y el pan?» no se parta entre dos renglones.
    dicho.textContent = linea.texto.replace(/¿Y (el) /g, '¿Y\u00a0$1\u00a0')
    leido.textContent = `${nombre}: ${linea.texto}`
    globo.classList.toggle('off', Boolean(linea.off))
    globo.style.left = `${linea.x * 100}%`
    // linea.y marca la punta del globo: crece hacia arriba y no tapa la cara.
    globo.style.top = `${Math.max(8, linea.y * H - globo.offsetHeight)}px`
    globo.classList.add('nuevo')
  }

  function pintar() {
    const f = evaluar(escena, t, reduce)
    mundo.style.transform = f.sacudida ? `translate(${f.sacudida * H * 0.006}px,${f.sacudida * H * 0.01}px)` : ''
    f.actores.forEach((e, i) => {
      const { a, nodos, sombra } = vistas[i]
      const alto = e.h * H
      for (const [src, n] of nodos) {
        const visible = src === e.src && e.o > 0.005
        n.style.display = visible ? '' : 'none'
        if (!visible) continue
        if (a.tipo === 'cartel') n.style.fontSize = `${alto * 0.75}px`
        n.style.height = `${alto}px`
        n.style.opacity = e.o
        n.style.transform =
          `translate(${e.x * W}px,${e.y * H}px) translate(-50%,${a.centro ? -50 : -100}%) ` +
          `rotate(${e.r}deg) scale(${e.flip ? -e.sx : e.sx},${e.sy})`
      }
      if (sombra) {
        sombra.style.height = `${alto * 0.13}px`
        sombra.style.transform = `translate(${e.x * W}px,${(e.y - 0.015) * H}px) translate(-50%,-50%)`
      }
    })
    if (f.linea !== linea) pintarGlobo(f.linea)
  }

  function tic(ahora) {
    if (signal.aborted) return
    raf = requestAnimationFrame(tic)
    const dt = Math.min(0.25, Math.max(0, (ahora - antes) / 1000))
    antes = ahora
    if (document.hidden || vertical.matches) return
    t += dt
    for (const n of sonidosEntre(escena, sonado, t)) audio[n]?.()
    sonado = t
    if (t >= escena.dur) terminar()
    else pintar()
  }

  window.addEventListener('resize', () => {
    medir()
    linea = null
    pintar()
  }, { signal })

  container.replaceChildren(root)
  medir()
  pintar()
  root.focus({ preventScroll: true })
  const listas = [...root.querySelectorAll('img')].map((i) => i.decode().catch(() => {}))
  Promise.race([Promise.all(listas), new Promise((r) => setTimeout(r, ESPERA_IMAGENES))]).then(() => {
    if (signal.aborted) return
    antes = performance.now()
    raf = requestAnimationFrame(tic)
  })
  return { destroy }
}
