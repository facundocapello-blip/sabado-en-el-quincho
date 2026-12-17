/** Reproductor de las mini-cinemáticas. El guion y el movimiento están en ./cine-guion.mjs. */
import { prefersReducedMotion } from './contrato.mjs'
import { ELENCO } from './elenco.mjs'
import { getBackdrop } from './fondos.mjs'
import { ESCENAS, evaluar, rutaSprite, sonidosEntre, sprites } from './cine-guion.mjs'

const CSS = `
.cine{position:absolute;inset:0;overflow:hidden;background:#1d1511;cursor:pointer;touch-action:manipulation;user-select:none;-webkit-user-select:none;outline:0}
.cine-aire{position:absolute;inset:-30px;background:center/cover;filter:blur(18px) brightness(.6)}
.cine-cuadro{position:absolute;left:50%;top:50%;width:min(100vw,177.778vh);height:min(100vh,56.25vw);transform:translate(-50%,-50%);overflow:hidden;container-type:size}
.cine-mundo,.cine-fondo{position:absolute;inset:0;width:100%;height:100%}
.cine-actor{position:absolute;left:0;top:0;width:auto;max-width:none;transform-origin:50% 100%;will-change:transform;pointer-events:none}
.cine-actor.centro{transform-origin:50% 50%}
img.cine-actor{filter:drop-shadow(0 5px 7px #2b140a66)}
.cine-sombra{aspect-ratio:3.4;background:radial-gradient(closest-side,#2b140a85,#2b140a00)}
.cine-frio{aspect-ratio:6.2;background:radial-gradient(closest-side,#17120ff2 55%,#17120f00)}
.cine-humo{aspect-ratio:1;border-radius:50%;background:radial-gradient(closest-side,#efe6d9 45%,#e6dccfdd 68%,#e6dccf00)}
.cine-cartel{display:grid;place-items:center;white-space:nowrap;color:#fff4d2;background:#b3261e;border:.07em solid #fff4d2;border-radius:.22em;padding:0 .3em;box-shadow:0 .08em 0 #49281f;font-family:Lilita,sans-serif;line-height:1}
.cine-globo{position:absolute;transform:translate(-50%,0);width:max-content;max-width:40cqw;background:#fff4d2;color:#49281f;border:3px solid #49281f;border-radius:16px;padding:.4em .75em .5em;font:400 clamp(16px,3cqw,36px)/1.12 Lilita,sans-serif;text-align:center;text-wrap:balance;box-shadow:0 4px 0 #49281f55;pointer-events:none}
.cine-globo[hidden]{display:none}
.cine-globo b{display:block;font:900 max(12px,.5em)/1.3 Nuni,sans-serif;color:#9a4a22}
.cine-globo::after{content:"";position:absolute;left:50%;bottom:-13px;width:20px;height:20px;background:inherit;border:solid #49281f;border-width:0 3px 3px 0;transform:translateX(-50%) rotate(45deg)}
.cine-globo.off{transform:none;left:26px!important}
.cine-globo.off::after{left:-13px;bottom:auto;top:50%;border-width:0 0 3px 3px;transform:translateY(-50%) rotate(45deg)}
.cine-saltear{position:absolute;right:max(12px,env(safe-area-inset-right));top:max(10px,env(safe-area-inset-top));min-height:44px;padding:0 1em;border:2px solid #49281f;border-radius:12px;background:#fff4d2;color:#49281f;font:400 17px/1 Lilita,sans-serif;cursor:pointer;box-shadow:none!important}
.cine-saltear:focus-visible{outline:3px solid #fff;outline-offset:3px}
.cine-leido{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
@media (prefers-reduced-motion:no-preference){
  .cine-globo.nuevo{animation:cineGlobo .2s cubic-bezier(.2,1.5,.5,1)}
  @keyframes cineGlobo{from{scale:.6;opacity:0}}
}
`
const NOMBRES = { mami: 'Luisa', mellis: 'Ema y Valen' }
const ESPERA_IMAGENES = 1500

export function mountCine({ container, chapterId, audio, cast, onDone }) {
  const escena = ESCENAS[chapterId]
  const reduce = prefersReducedMotion()
  const fondo = getBackdrop(escena.fondo)
  const crear = (tag, clase, padre) => {
    const n = document.createElement(tag)
    n.className = clase
    padre?.append(n)
    return n
  }

  const root = crear('div', 'cine')
  root.tabIndex = -1
  root.setAttribute('role', 'region')
  root.setAttribute('aria-label', `Escena: ${escena.titulo}`)
  crear('style', '', root).textContent = CSS
  crear('div', 'cine-aire', root).style.backgroundImage = `url('${fondo}')`
  const marco = crear('div', 'cine-cuadro', root)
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
  const leido = crear('div', 'cine-leido', root)
  leido.setAttribute('aria-live', 'polite')
  const saltear = crear('button', 'cine-saltear', root)
  saltear.type = 'button'
  saltear.textContent = 'Saltear'

  let W = 0
  let H = 0
  let t = 0
  let sonado = -1
  let antes = 0
  let raf = 0
  let linea = null
  let vivo = true
  const controles = new AbortController()
  const { signal } = controles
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

  function destroy() {
    if (!vivo) return
    vivo = false
    cancelAnimationFrame(raf)
    controles.abort()
    root.remove()
  }

  function terminar() {
    if (!vivo) return
    destroy()
    onDone?.()
  }

  function tic(ahora) {
    if (!vivo) return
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

  root.addEventListener('click', () => {
    audio.ui(true)
    terminar()
  }, { signal })
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.altKey || e.ctrlKey) return
    if (e.code === 'KeyM' && !e.repeat) audio.toggleMute()
    if (!['Escape', 'Space', 'Enter'].includes(e.code)) return
    // Que la misma tecla no apriete también el «¡Jugar!» que aparece después.
    e.preventDefault()
    e.stopImmediatePropagation()
    if (!e.repeat) terminar()
  }, { signal, capture: true })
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
    if (!vivo) return
    antes = performance.now()
    raf = requestAnimationFrame(tic)
  })
  return { destroy }
}
