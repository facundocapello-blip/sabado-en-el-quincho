/** Reproductor de las mini-cinemáticas. El guion y el movimiento están en ./cine-guion.mjs. */
import { prefersReducedMotion } from './contrato.mjs'
import { ELENCO } from './elenco.mjs'
import { ESCENAS, evaluar, rutaFondo, rutaSprite, sonidosEntre, sprites } from './cine-guion.mjs'

const PALA_SVG = `<svg viewBox="0 0 110 260" aria-hidden="true">
  <defs>
    <linearGradient id="palaMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#8b959e"/>
      <stop offset="48%" stop-color="#4c545c"/>
      <stop offset="100%" stop-color="#272c31"/>
    </linearGradient>
    <linearGradient id="palaMadera" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#a86535"/>
      <stop offset="55%" stop-color="#7c4420"/>
      <stop offset="100%" stop-color="#5a2e13"/>
    </linearGradient>
  </defs>
  <rect x="47" y="8" width="16" height="118" rx="7" fill="url(#palaMadera)" stroke="#351b0e" stroke-width="4"/>
  <rect x="48" y="102" width="14" height="34" rx="4" fill="#5e6770" stroke="#272c31" stroke-width="3.5"/>
  <circle cx="55" cy="112" r="2.6" fill="#d9e0e6"/>
  <circle cx="55" cy="126" r="2.6" fill="#d9e0e6"/>
  <path d="M26 134 L84 134 L94 236 Q95 250 80 250 L30 250 Q15 250 16 236 Z" fill="url(#palaMetal)" stroke="#23282d" stroke-width="4.5" stroke-linejoin="round"/>
  <path d="M34 146 L42 238" stroke="#b9c4ce" stroke-width="4" stroke-linecap="round" opacity=".45"/>
</svg>`

const CSS = `
.cine{position:absolute;inset:0;overflow:hidden;background:#1d1511;cursor:pointer;touch-action:manipulation;user-select:none;-webkit-user-select:none;outline:0}
.cine-aire{position:absolute;inset:-30px;background:center/cover;filter:blur(18px) brightness(.6)}
.cine-cuadro{position:absolute;left:50%;top:50%;width:min(100vw,177.778vh);height:min(100vh,56.25vw);transform:translate(-50%,-50%);overflow:hidden;container-type:size}
.cine-mundo,.cine-fondo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.cine-actor{position:absolute;left:0;top:0;width:auto;max-width:none;transform-origin:50% 100%;will-change:transform;pointer-events:none}
.cine-actor.centro{transform-origin:50% 50%}
img.cine-actor{filter:drop-shadow(0 5px 7px #2b140a66)}
.cine-sombra{aspect-ratio:3.4;background:radial-gradient(closest-side,#2b140a85,#2b140a00)}
.cine-frio{aspect-ratio:6.2;background:radial-gradient(closest-side,#17120ff4 55%,#17120f00)}
.cine-pala{aspect-ratio:.42;transform-origin:50% 14%;filter:drop-shadow(0 5px 6px #1d151188)}
.cine-pala svg{width:100%;height:100%;display:block}
.cine-mantelBorde{aspect-ratio:8.8;border-radius:12px 12px 6px 6px;border:2.5px solid #49281f;border-top-width:4px;border-top-color:#7d4420;background:linear-gradient(180deg,#ffffff33 0,#00000000 32%,#29110a33 100%),repeating-conic-gradient(#d83f31 0 90deg,#fff4e4 0 180deg) 0 0/18px 18px;box-shadow:0 14px 18px -2px #1d1511aa}
.cine-onoma{display:grid;place-items:center;white-space:nowrap;color:#fff4d2;font-family:Lilita,sans-serif;line-height:1;paint-order:stroke fill;-webkit-text-stroke:.16em #49281f;filter:drop-shadow(0 3px 2px #1d151177)}
.cine-corazon{display:grid;place-items:center;color:#ff6c96;font-family:Lilita,sans-serif;line-height:1;paint-order:stroke fill;-webkit-text-stroke:.14em #fff4d2;filter:drop-shadow(0 2px 4px #49281f66)}
.cine-globo{position:absolute;transform:translate(-50%,0);width:max-content;max-width:44cqw;background:#fff4d2;color:#49281f;border:3px solid #49281f;border-radius:16px;padding:.4em .75em .5em;font:400 clamp(16px,2.9cqw,34px)/1.12 Lilita,sans-serif;text-align:center;text-wrap:balance;box-shadow:0 4px 0 #49281f55;pointer-events:none;z-index:4}
.cine-globo[hidden]{display:none}
.cine-globo b{display:block;font:900 max(12px,.5em)/1.3 Nuni,sans-serif;color:#9a4a22}
.cine-globo::after{content:"";position:absolute;left:50%;bottom:-13px;width:20px;height:20px;background:inherit;border:solid #49281f;border-width:0 3px 3px 0;transform:translateX(-50%) rotate(45deg)}
.cine-globo.off{transform:none;left:26px!important}
.cine-globo.off::after{left:-13px;bottom:auto;top:50%;border-width:0 0 3px 3px;transform:translateY(-50%) rotate(45deg)}
.cine-jugar{position:absolute;transform:translate(-50%,-50%);min-height:48px;min-width:136px;padding:.25em 1.25em;border:3px solid #49281f;border-radius:16px;background:linear-gradient(#ffe985,#ffc32e);color:#49281f;font:400 clamp(20px,3.1cqw,32px)/1 Lilita,sans-serif;cursor:pointer;box-shadow:0 4px 0 #7a3e22,0 10px 24px #1d151166;z-index:6;white-space:nowrap}
.cine-jugar[hidden]{display:none}
.cine-jugar:hover{filter:brightness(1.04)}
.cine-jugar:active{transform:translate(-50%,-47%)}
.cine-jugar:focus-visible{outline:3px solid #fff;outline-offset:3px}
.cine-saltear{position:absolute;right:max(12px,env(safe-area-inset-right));top:max(10px,env(safe-area-inset-top));min-height:44px;padding:0 1em;border:2px solid #49281f;border-radius:12px;background:#fff4d2;color:#49281f;font:400 17px/1 Lilita,sans-serif;cursor:pointer;box-shadow:none!important;z-index:7}
.cine-saltear:focus-visible{outline:3px solid #fff;outline-offset:3px}
.cine-leido{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
@media (prefers-reduced-motion:no-preference){
  .cine-globo.nuevo{animation:cineGlobo .2s cubic-bezier(.2,1.5,.5,1)}
  .cine-jugar.visible{animation:cineJugar .28s cubic-bezier(.2,1.55,.45,1)}
  @keyframes cineGlobo{from{scale:.6;opacity:0}}
  @keyframes cineJugar{from{scale:.68;opacity:0}}
}
`
const NOMBRES = { mami: 'Luisa', mellis: 'Ema y Valen' }
const ESPERA_IMAGENES = 1500

export function mountCine({ container, chapterId, audio, cast, onDone }) {
  const escena = ESCENAS[chapterId]
  const reduce = prefersReducedMotion()
  const fondoBase = rutaFondo(escena.fondo)
  const fondoCorteUrl = escena.fondoCorte ? rutaFondo(escena.fondoCorte.fondo) : null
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
  const aire = crear('div', 'cine-aire', root)
  aire.style.backgroundImage = `url('${fondoBase}')`
  const marco = crear('div', 'cine-cuadro', root)
  const mundo = crear('div', 'cine-mundo', marco)
  const telon = crear('img', 'cine-fondo', mundo)
  telon.alt = ''
  telon.src = fondoBase
  const telonCorte = fondoCorteUrl ? crear('img', 'cine-fondo', mundo) : null
  if (telonCorte) {
    telonCorte.alt = ''
    telonCorte.src = fondoCorteUrl
    telonCorte.style.display = 'none'
  }
  if (escena.zoom) telon.style.transform = `scale(${escena.zoom})`

  // Cada pose es su propia imagen: cambiar de pose no vuelve a decodificar ni parpadea.
  const vistas = escena.actores.map((a) => {
    const sombra = a.sombra ? crear('div', 'cine-actor centro cine-sombra', mundo) : null
    const clase = `cine-actor${a.centro ? ' centro' : ''}`
    const nodos = new Map()
    if (a.tipo) {
      const n = crear('div', `${clase} cine-${a.tipo}`, mundo)
      if (a.tipo === 'pala') n.innerHTML = PALA_SVG
      else if (a.texto) n.textContent = a.texto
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

  // El botón ¡Jugar! aparece sobre el remate, en la zona despejada de cada escena.
  const jugarBtn = crear('button', 'cine-jugar', marco)
  jugarBtn.type = 'button'
  jugarBtn.textContent = '¡Jugar!'
  jugarBtn.hidden = true
  jugarBtn.style.left = `${escena.jugarPos.x * 100}%`
  jugarBtn.style.top = `${escena.jugarPos.y * 100}%`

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
  let fondoActual = escena.fondo
  let jugarVisible = false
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
    dicho.textContent = linea.texto.replace(/¿Y (el) /g, '¿Y\u00a0$1\u00a0')
    leido.textContent = `${nombre}: ${linea.texto}`
    globo.classList.toggle('off', Boolean(linea.off))
    globo.style.left = `${linea.x * 100}%`
    globo.style.top = `${Math.max(8, linea.y * H - globo.offsetHeight)}px`
    globo.classList.add('nuevo')
  }

  function pintar() {
    const f = evaluar(escena, t, reduce)
    if (f.fondo !== fondoActual) {
      fondoActual = f.fondo
      const esCorte = Boolean(escena.fondoCorte && f.fondo === escena.fondoCorte.fondo)
      if (telonCorte) {
        telon.style.display = esCorte ? 'none' : ''
        telonCorte.style.display = esCorte ? '' : 'none'
      }
      aire.style.backgroundImage = `url('${esCorte ? fondoCorteUrl : fondoBase}')`
    }
    mundo.style.transform = f.sacudida ? `translate(${f.sacudida * H * 0.006}px,${f.sacudida * H * 0.01}px)` : ''
    f.actores.forEach((e, i) => {
      const { a, nodos, sombra } = vistas[i]
      const alto = e.h * H
      for (const [src, n] of nodos) {
        const visible = src === e.src && e.o > 0.005
        n.style.display = visible ? '' : 'none'
        if (!visible) continue
        if (a.tipo === 'onoma' || a.tipo === 'corazon') n.style.fontSize = `${alto * 0.85}px`
        n.style.height = `${alto}px`
        n.style.opacity = e.o
        const oy = a.tipo === 'pala' ? -14 : a.centro ? -50 : -100
        n.style.transform =
          `translate(${e.x * W}px,${e.y * H}px) translate(-50%,${oy}%) ` +
          `rotate(${e.r}deg) scale(${e.flip ? -e.sx : e.sx},${e.sy})`
      }
      if (sombra) {
        sombra.style.height = `${alto * 0.13}px`
        sombra.style.transform = `translate(${e.x * W}px,${(e.y - 0.015) * H}px) translate(-50%,-50%)`
      }
    })
    if (f.linea !== linea) pintarGlobo(f.linea)
    if (f.jugar && !jugarVisible) {
      jugarVisible = true
      jugarBtn.hidden = false
      jugarBtn.classList.add('visible')
      saltear.hidden = true
    }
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
    if (sonado < escena.dur) {
      const hasta = Math.min(t, escena.dur)
      for (const n of sonidosEntre(escena, sonado, hasta)) audio[n]?.()
      sonado = hasta
    }
    pintar()
  }

  saltear.addEventListener('click', (e) => {
    e.stopPropagation()
    audio.unlock?.()
    audio.ui(true)
    terminar()
  }, { signal })
  jugarBtn.addEventListener('click', (e) => {
    e.stopPropagation()
    audio.unlock?.()
    audio.ui(true)
    terminar()
  }, { signal })
  root.addEventListener('click', () => {
    audio.unlock?.()
    if (jugarVisible) {
      audio.ui(true)
      terminar()
    }
  }, { signal })
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.altKey || e.ctrlKey) return
    if (e.code === 'KeyM' && !e.repeat) audio.toggleMute()
    if (!['Escape', 'Space', 'Enter'].includes(e.code)) return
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
