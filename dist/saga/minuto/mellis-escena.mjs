/**
 * El sábado en un minuto · «Las mellis» — vista.
 *
 * Un toque en cualquier parte suelta la cuchara-avioncito. Esta vista solo
 * dibuja el estado de mellis-reglas.mjs y reacciona a sus eventos; no decide
 * nada. Las posiciones son porcentajes del lienzo 16:9 del fondo.
 */
import { REGLAS, crearMellis, avanzar, tocar, sacarEventos, posCuchara, enZona, nivelPanza } from './mellis-reglas.mjs'
import { createFeel } from '../feel.mjs'
import { getBackdrop } from '../fondos.mjs'
import { prefersReducedMotion } from '../contrato.mjs'

const url = (ruta) => new URL(ruta, import.meta.url).href
const FONDO = url(`../../${getBackdrop('cap4')}`)
const prop = (ruta) => url(`../props/${ruta}.webp`)

const MELLIS = Object.freeze(['ema', 'valen'])
const CUADROS = Object.freeze({
  ema: Object.freeze(['idle', 'blink', 'hungry', 'fussy', 'kiss', 'happy']),
  valen: Object.freeze(['idle', 'blink', 'hungry', 'fussy', 'kiss', 'happy', 'senala_ema', 'yo']),
})
const cuadroUrl = (id, c) => prop(c === 'senala_ema' || c === 'yo' ? `minuto/${id}_${c}` : `cap4/${id}_${c}`)

// Geometría en % del lienzo (x sobre el ancho, y sobre el alto).
const SILLA = Object.freeze({ ema: 31.5, valen: 68.5 })
const BOCA = Object.freeze({ ema: Object.freeze([30.7, 51.5]), valen: Object.freeze([67.9, 51.5]) })
const HOCICO = Object.freeze([50, 65])
const VUELO = Object.freeze({ y: 25, ancho: 18.5 })
const ATERRIZA = 0.18
// Nariz dentro del dibujo (% del cuadro) según la pose; las otras dos manchas salen de ahí.
const NARIZ = Object.freeze({ kiss: Object.freeze([45, 17.5]), hungry: Object.freeze([45.5, 23.6]) })
const NARIZ_BASE = Object.freeze([47.5, 24])
const MANCHAS = Object.freeze([[0, 0, 1], [13, 5.5, 0.8], [-8, -9, 0.85]])

const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const suave = (u) => { const x = lim(u); return x * x * (3 - 2 * x) }
const rebote = (u) => { const x = lim(u) - 1; return 1 + 2.7 * x ** 3 + 1.7 * x ** 2 }

const CSS = `
@font-face{font-family:MmLilita;src:url(${url('../../vendor/lilita-one-latin-400-normal.woff2')});font-display:swap}
.mm,.mm *{box-sizing:border-box;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
.mm{position:absolute;inset:0;overflow:hidden;background:#2b1710;color:#fff4d2;font:400 20px/1.1 MmLilita,system-ui,sans-serif;touch-action:none;outline:0;cursor:pointer}
.mm-afuera{position:absolute;inset:-30px;background:center/cover;filter:blur(18px) brightness(.5)}
.mm-lienzo{position:absolute;left:50%;top:50%;width:min(100%,calc(var(--alto,100vh)*16/9));aspect-ratio:16/9;transform:translate(-50%,-50%)}
.mm-tabla{position:absolute;inset:0;transform:scale(1.12);transform-origin:50% 56%}
.mm-fondo{position:absolute;inset:0;width:100%;height:100%;display:block}
.mm img{pointer-events:none;-webkit-user-drag:none}
.mm-sombra{position:absolute;border-radius:50%;background:radial-gradient(closest-side,rgba(28,11,4,.7),rgba(34,14,6,.36) 55%,rgba(34,14,6,0));transform:translate(-50%,-50%)}
.mm-silla{position:absolute;top:37%;height:53.5%;aspect-ratio:.68;transform:translateX(-50%)}
.mm-cuerpo{position:absolute;inset:0;transform-origin:50% 94%;will-change:transform}
.mm-cuerpo>img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:50% 100%;opacity:0;filter:drop-shadow(0 8px 9px rgba(32,14,6,.35))}
.mm-cuerpo>img.on,.mm-lois img.on{opacity:1}
.mm-mancha{position:absolute;width:13.5%;transform:translate(-50%,-50%);transform-origin:50% 50%;display:none}
.mm-mancha.on{display:block}
.mm-mancha img{width:100%;display:block;filter:drop-shadow(0 2px 2px #5a2a0a88)}
.mm-aro{position:absolute;top:${VUELO.y}%;width:13.5%;aspect-ratio:1;border-radius:50%;border:max(3px,.45vw) dashed #fff4d2;background:rgba(255,244,210,.13);box-shadow:0 0 0 2px #49281f66;opacity:0}
.mm-aro.lleno{border-style:solid;border-color:#ffd443;background:rgba(255,212,67,.42);box-shadow:0 0 0 2px #49281f99,0 0 22px 4px #ffd44377}
.mm-cuchara{position:absolute;width:8.2%;aspect-ratio:.88;will-change:transform}
.mm-cuchara img,.mm-suelto img{width:100%;height:100%;object-fit:contain;display:block;filter:drop-shadow(0 5px 5px #2a120866)}
.mm-suelto{position:absolute;width:5%;aspect-ratio:1.1;pointer-events:none;transform:translate(-50%,-50%)}
.mm-beso{position:absolute;width:4.4%;aspect-ratio:1;pointer-events:none}
.mm-beso svg{width:100%;height:100%;display:block;filter:drop-shadow(0 2px 2px #5a102088)}
.mm-lois{position:absolute;left:50%;top:55%;height:37%;aspect-ratio:1.0476;transform:translateX(-50%)}
.mm-lois>div{position:absolute;inset:0;transform-origin:50% 96%;will-change:transform}
.mm-lois img{position:absolute;inset:0;width:100%;height:100%;opacity:0;filter:drop-shadow(0 6px 7px rgba(32,14,6,.35))}
.mm-onda{position:absolute;width:64px;height:64px;margin:-32px 0 0 -32px;border:4px solid #fff4d2;border-radius:50%;pointer-events:none}
.mm-dedo{position:absolute;left:50%;top:60%;width:11%;opacity:0;pointer-events:none;z-index:6}
.mm-dedo svg{width:100%;display:block;filter:drop-shadow(0 5px 6px #0009)}
.mm button,.mm a{font:inherit;color:#49281f;background:linear-gradient(#ffe07a,#f5b32b);border:3px solid #49281f;border-radius:18px;min-height:52px;padding:10px 24px;box-shadow:0 5px 0 #8d482a;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;gap:10px;cursor:pointer;touch-action:manipulation}
.mm button:active,.mm a:active{transform:translateY(3px);box-shadow:0 2px 0 #8d482a}
.mm button:focus-visible,.mm a:focus-visible{outline:4px solid #fff;outline-offset:3px}
.mm .mm-sec{background:linear-gradient(#fff9e6,#f1dcae)}
.mm .mm-pausa{position:absolute;z-index:8;right:max(12px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top));width:48px;height:48px;min-height:0;padding:0;border-radius:50%}
.mm-pausa svg{width:22px;height:22px}
.mm-tapa{position:absolute;inset:0;z-index:10;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:rgba(43,23,16,.66);cursor:default;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
.mm-tapa h1{margin:0;font-weight:400;font-size:clamp(34px,12vh,84px);line-height:.95;text-align:center;text-shadow:0 4px 0 #49281f,0 8px 20px #0008}
.mm-tapa h1 small{display:block;font-size:.42em;color:#ffd443;margin-bottom:.25em}
.mm-fila{display:flex;flex-wrap:wrap;gap:14px;justify-content:center}
.mm-tapa .mm-grande{font-size:clamp(24px,7vh,38px);padding:12px 42px}
.mm-tapa--fin{background:none;justify-content:flex-start;padding-top:max(5vh,env(safe-area-inset-top));pointer-events:none}
.mm-tapa--fin>*{pointer-events:auto}
.mm [hidden]{display:none!important}
.mm-girar{position:absolute;inset:0;z-index:20;display:none;flex-direction:column;align-items:center;justify-content:center;gap:20px;background:#16382f;font-size:30px;cursor:default}
.mm-girar svg{width:84px;color:#ffd443}
@media(orientation:portrait){.mm-girar{display:flex}}
`
const CORAZON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C3 14 2 9.500 2 7.500A5 5 0 0 1 12 6a5 5 0 0 1 10 1.500C22 9.500 21 14 12 21Z" fill="#f2557c" stroke="#fff4d2" stroke-width="1.600"/></svg>'
const DEDO = '<svg viewBox="0 0 64 76" aria-hidden="true"><path d="M22 41V11a6 6 0 0 1 12 0v20l17 4c5 1.200 8 5 7.500 10L56 61c-.8 7-5.500 11-12.500 11H33c-5 0-8.500-2-11-6L9 47c-2-3.200-1-6.500 1.500-8s5.500-.8 7.500 1.500Z" fill="#fff4d2" stroke="#49281f" stroke-width="4" stroke-linejoin="round"/></svg>'
const GIRAR = '<svg viewBox="0 0 68 68" aria-hidden="true"><rect x="9" y="20" width="50" height="29" rx="5" fill="none" stroke="currentColor" stroke-width="4"/><path d="M15 8q21-9 37 4l-1-8m0 8h-8M53 60q-21 9-37-4l1 8m0-8h8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>'
const PAUSA = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 2h4v16H4zM12 2h4v16h-4z" fill="currentColor"/></svg>'

export function montarMellis({ container, audio = null, seed, muestra = true, onSalir = null } = {}) {
  if (!container) throw new TypeError('mellis: falta container')
  const doc = container.ownerDocument
  const win = doc.defaultView
  const ac = new AbortController()
  const { signal } = ac
  const reduce = prefersReducedMotion()
  const vida = reduce ? 0 : 1
  const vertical = win.matchMedia('(orientation: portrait)')
  const son = (nombre, ...args) => { try { audio?.[nombre]?.(...args) } catch { /* el sonido nunca frena el juego */ } }

  function el(tag, cls = '', html = '', attrs = {}) {
    const n = doc.createElement(tag)
    if (cls) n.className = cls
    if (html) n.innerHTML = html
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v)
    return n
  }
  let cargas = []
  function imagen(src, attrs = {}) {
    const i = el('img', '', '', { alt: '', draggable: 'false', ...attrs })
    i.src = src
    // Se juega igual si una imagen falla; decode evita el salto la primera vez que se ve.
    cargas?.push(i.decode().catch(() => {}))
    return i
  }
  function boton(act, texto, cls, fn, attrs) {
    const b = el('button', cls, texto, { type: 'button', 'data-act': act, ...attrs })
    b.addEventListener('click', fn, { signal })
    return b
  }

  // ---------- Escena ----------
  const raiz = el('div', 'mm', '', { role: 'application', tabindex: '-1', 'aria-label': 'Las mellis. Tocá cuando la cuchara esté sobre la boca abierta.' })
  const afuera = el('div', 'mm-afuera')
  afuera.style.backgroundImage = `url(${FONDO})`
  const lienzo = el('div', 'mm-lienzo')
  const tabla = el('div', 'mm-tabla')
  const fondo = imagen(FONDO)
  fondo.className = 'mm-fondo'
  tabla.append(fondo)

  function sombra(x, y, w, h) {
    const n = el('div', 'mm-sombra')
    Object.assign(n.style, { left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` })
    tabla.append(n)
  }
  const vistas = {}
  for (const id of MELLIS) {
    sombra(SILLA[id], 89, 21, 9)
    const silla = el('div', `mm-silla mm-silla--${id}`)
    silla.style.left = `${SILLA[id]}%`
    const cuerpo = el('div', 'mm-cuerpo')
    const cuadros = {}
    for (const c of CUADROS[id]) cuerpo.append(cuadros[c] = imagen(cuadroUrl(id, c)))
    const manchas = MANCHAS.map(() => {
      const m = el('div', 'mm-mancha')
      m.append(imagen(prop('minuto/pure_mancha')))
      cuerpo.append(m)
      return m
    })
    silla.append(cuerpo)
    tabla.append(silla)
    vistas[id] = { cuerpo, cuadros, manchas, pose: '', desfase: id === 'ema' ? 0 : 2.4, lado: id === 'ema' ? 1 : -1, visibles: 0 }
  }
  sombra(50, 91, 19, 7)
  const lois = el('div', 'mm-lois')
  const loisCuerpo = el('div')
  const panzas = [0, 1, 2, 3].map((n) => imagen(prop(`minuto/lois_panza${n}`), { 'data-panza': n }))
  loisCuerpo.append(...panzas)
  lois.append(loisCuerpo)
  const aro = el('div', 'mm-aro')
  const cucharas = [0, 1].map(() => {
    const c = el('div', 'mm-cuchara')
    c.append(imagen(prop('cap4/cuchara_pure')))
    return c
  })
  const dedo = el('div', 'mm-dedo', DEDO)
  tabla.append(lois, aro, ...cucharas, dedo)
  lienzo.append(tabla)

  const bPausa = boton('pausa', PAUSA, 'mm-pausa mm-sec', () => pausar(), { 'aria-label': 'Pausa' })
  bPausa.hidden = true
  const bJugar = boton('jugar', 'Jugar', 'mm-grande', () => empezar(muestra), { disabled: '' })
  const tapaInicio = el('div', 'mm-tapa', '<h1><small>El sábado en un minuto</small>Las mellis</h1>')
  tapaInicio.append(bJugar)
  const bSonido = boton('sonido', '', 'mm-sec', () => { son('toggleMute'); rotularSonido() })
  const tapaPausa = el('div', 'mm-tapa', '<h1>Pausa</h1>')
  const filaPausa = el('div', 'mm-fila')
  filaPausa.append(boton('seguir', 'Seguir', '', () => seguir()), bSonido, salida())
  tapaPausa.append(filaPausa)
  tapaPausa.hidden = true
  const tapaFin = el('div', 'mm-tapa mm-tapa--fin')
  const filaFin = el('div', 'mm-fila')
  filaFin.append(boton('otra', 'Otra vez', 'mm-grande', () => empezar(false)), salida())
  tapaFin.append(filaFin)
  tapaFin.hidden = true
  raiz.append(el('style', '', CSS), afuera, lienzo, bPausa, tapaInicio, tapaPausa, tapaFin, el('div', 'mm-girar', `${GIRAR}Girá el celu para jugar`))
  container.append(raiz)

  function salida() {
    if (onSalir) return boton('mapa', 'Mapa', 'mm-sec', onSalir)
    return el('a', 'mm-sec', 'Mapa', { href: url('../../index.html'), 'data-act': 'mapa' })
  }
  function rotularSonido() {
    bSonido.textContent = audio?.isMuted?.() ? 'Sonido: no' : 'Sonido: sí'
  }
  rotularSonido()

  const feel = createFeel({ win, shakeTarget: tabla, flashHost: lienzo, reduce, maxOffset: [10, 7] })
  const medir = () => raiz.style.setProperty('--alto', `${raiz.clientHeight}px`)
  const obs = new win.ResizeObserver(medir)
  obs.observe(raiz)
  medir()

  // ---------- Partida ----------
  let s = crearMellis({ seed, muestra })
  let jugando = false
  let pausado = false
  let reloj = 0
  let ultimo = 0
  let cuadro = 0
  let reaccion = null // { tipo, quien, desde: [x, y], en, giro }
  let tragos = []
  let panza = 0
  let muerto = false
  const sueltos = new Set()

  function empezar(conMuestra) {
    son('unlock')
    limpiar()
    s = crearMellis({ seed: seed ?? Math.floor(win.Math.random() * 2 ** 32), muestra: conMuestra })
    jugando = true
    pausado = false
    tapaInicio.hidden = tapaPausa.hidden = tapaFin.hidden = true
    bPausa.hidden = false
    raiz.focus({ preventScroll: true })
    son('ui', true)
    if (vertical.matches) pausar()
  }
  function limpiar() {
    for (const a of sueltos) a.cancel()
    sueltos.clear()
    tragos = []
    reaccion = null
    panza = 0
    feel.reset()
    for (const id of MELLIS) {
      vistas[id].visibles = 0
      vistas[id].manchas.forEach((m) => m.classList.remove('on'))
    }
  }
  function pausar() {
    if (!jugando || pausado) return
    pausado = true
    for (const a of sueltos) a.pause()
    rotularSonido()
    tapaPausa.hidden = false
    bPausa.hidden = true
    tapaPausa.querySelector('[data-act=seguir]').focus({ preventScroll: true })
  }
  function seguir() {
    if (!pausado || vertical.matches) return
    pausado = false
    for (const a of sueltos) a.play()
    son('unlock')
    tapaPausa.hidden = true
    bPausa.hidden = false
    ultimo = 0
    raiz.focus({ preventScroll: true })
  }
  function jugada(x, y) {
    if (!jugando || pausado || vertical.matches) return
    if (x !== undefined) onda(x, y)
    tocar(s)
    atender()
  }

  /** Animación suelta que se borra sola y que la pausa puede frenar. */
  function animar(nodo, pasos, opciones, alFinal) {
    const a = nodo.animate(pasos, opciones)
    sueltos.add(a)
    a.onfinish = () => { sueltos.delete(a); nodo.remove(); alFinal?.() }
    a.oncancel = () => { sueltos.delete(a); nodo.remove() }
  }
  function onda(x, y) {
    const n = el('div', 'mm-onda')
    const r = raiz.getBoundingClientRect()
    n.style.left = `${x - r.left}px`
    n.style.top = `${y - r.top}px`
    raiz.append(n)
    animar(n, [{ transform: 'scale(.35)', opacity: 0.9 }, { transform: 'scale(1.15)', opacity: 0 }], { duration: 260, easing: 'ease-out' })
  }
  /** Lo que se cae va derecho a Lois. */
  function caer([x, y], demora = 0) {
    const n = el('div', 'mm-suelto')
    n.append(imagen(prop('minuto/pure_mancha')))
    tabla.append(n)
    const w = tabla.clientWidth, h = tabla.clientHeight
    const punto = (u) => {
      const px = x + (HOCICO[0] - x) * u
      const py = y + (HOCICO[1] - y) * u - Math.sin(Math.PI * u) * 13
      return { transform: `translate(${(px * w / 100).toFixed(1)}px,${(py * h / 100).toFixed(1)}px) translate(-50%,-50%) rotate(${u * 200}deg) scale(${u > 0.92 ? 0.5 : 1})` }
    }
    n.style.transform = punto(0).transform
    const pasos = Array.from({ length: 11 }, (_, i) => punto(i / 10))
    animar(n, pasos, { duration: 430, delay: demora, fill: 'backwards', easing: 'cubic-bezier(.35,.1,.75,.9)' }, tragar)
  }
  function tragar() {
    if (muerto) return
    const nueva = nivelPanza(s.errores)
    tragos.push({ en: reloj, fuerte: nueva > panza })
    if (nueva > panza) son('loisBark')
    panza = nueva
  }
  function corazones() {
    for (const id of MELLIS) for (let i = 0; i < 4; i++) {
      const n = el('div', 'mm-beso', CORAZON)
      n.style.left = `${BOCA[id][0] - 2.2 + (i % 2 ? 7.5 : -7.5)}%`
      n.style.top = `${BOCA[id][1] - 7}%`
      tabla.append(n)
      const dx = (i - 1.5) * 45, alto = reduce ? -30 : -150 - i * 28
      animar(n, [
        { transform: 'translate(0,0) scale(.2)', opacity: 0 },
        { transform: `translate(${dx * 0.4}%,${alto * 0.35}%) scale(1.1)`, opacity: 1, offset: 0.25 },
        { transform: `translate(${dx}%,${alto}%) scale(.9)`, opacity: 0 },
      ], { duration: 1150, delay: 620 + i * 110, fill: 'backwards', easing: 'ease-out' })
    }
  }

  function atender() {
    for (const e of sacarEventos(s)) {
      const desde = lugarCuchara()
      if (e.tipo === 'aviso') { reaccion = null; son('ui', false) }
      else if (e.tipo === 'abre') son('ui', true)
      else if (e.tipo === 'avisoCompartir') { reaccion = null; son('mapClick') }
      else if (e.tipo === 'muestraToque') {
        reaccion = { tipo: 'acierto', quien: 'ema', desde, en: reloj }
        son('pick')
      } else if (e.tipo === 'acierto') {
        reaccion = { tipo: 'acierto', quien: e.quien, desde, en: reloj }
        son('pick')
        feel.feedback('small')
      } else if (e.tipo === 'pure') {
        if (s.fase !== 'remate') reaccion = { tipo: 'pure', quien: e.quien, desde, en: reloj }
        son('splash', false)
        feel.feedback('medium', { flash: false })
        // En el remate son dos manchas y un solo error: un solo bocado para Lois.
        if (s.fase !== 'remate' || e.quien === 'ema') caer([BOCA[e.quien][0], BOCA[e.quien][1] + 4], 230)
      } else if (e.tipo === 'fastidio') {
        reaccion = { tipo: 'fastidio', quien: e.quien, desde, en: reloj }
        son('lose')
        feel.feedback('small')
        caer([desde[0], desde[1] + 8])
      } else if (e.tipo === 'beso') {
        reaccion = { tipo: 'compartir', quien: null, desde, en: reloj }
        son('kiss')
        feel.feedback(e.limpio ? 'large' : 'medium', { flash: false })
        corazones()
      } else if (e.tipo === 'fin') terminar()
    }
  }
  function terminar() {
    jugando = false
    son('fanfare', s.errores === 0 ? 3 : s.errores < 5 ? 2 : 1)
    bPausa.hidden = true
    tapaFin.hidden = false
  }

  // ---------- Dibujo ----------
  const lugarCuchara = () => [50 + posCuchara(s) * VUELO.ancho, VUELO.y]

  function actuar(id) {
    const v = vistas[id]
    const t = reloj + v.desfase
    const a = { pose: t % 3.2 > 3.05 ? 'blink' : 'idle', y: 0, rot: vida * Math.sin(t * 1.8) * 1.1, sy: 1 + vida * Math.sin(t * 2.6) * 0.01 }
    const hambre = (ritmo) => {
      const h = Math.abs(Math.sin(t * ritmo))
      Object.assign(a, { pose: 'hungry', y: -vida * h * 1.8, sy: 1 + vida * (h - 0.35) * 0.06, rot: vida * Math.sin(t * 4.2) * 2 })
    }
    const contenta = (u, fuerza = 1) => {
      const h = Math.abs(Math.sin(u * 13))
      Object.assign(a, { pose: 'happy', y: -vida * h * 1.7 * fuerza, sy: 1 + vida * (h - 0.4) * 0.07 * fuerza, rot: 0 })
    }
    const senalar = () => {
      if (id !== 'valen' || !s.quien) return false
      a.pose = s.quien === 'ema' ? 'senala_ema' : 'yo'
      const u = s.fase === 'aviso' ? s.edad : 1
      a.rot = s.quien === 'ema' ? -5 * rebote(u / 0.22) + vida * Math.sin(reloj * 9) * 1.2 : 0
      a.y = s.quien === 'valen' ? -vida * Math.abs(Math.sin(u * 12)) * 1.6 : 0
      return true
    }
    const edad = reaccion ? reloj - reaccion.en : 0

    if (s.fase === 'muestra') {
      if (id === 'ema') reaccion && edad > ATERRIZA ? contenta(edad) : hambre(6)
    } else if (s.fase === 'aviso') senalar()
    else if (s.fase === 'bocado') {
      if (s.quien === id) hambre(5 + 4 * (s.edad / REGLAS.espera))
      else senalar()
    } else if (s.fase === 'reaccion' && reaccion?.quien === id) {
      if (reaccion.tipo === 'fastidio') {
        const k = Math.exp(-edad * 3)
        Object.assign(a, { pose: 'fussy', rot: vida * Math.sin(edad * 30) * 4 * k, sy: 1 - 0.05 * k, y: 0 })
      } else if (edad < ATERRIZA) hambre(6)
      // Ema festeja aplaudiendo; el puré en la nariz les da risa a las dos.
      else contenta(edad, id === 'ema' || reaccion.tipo === 'pure' ? 1.5 : 0.8)
    } else if (s.fase === 'avisoCompartir' || s.fase === 'compartir') hambre(6)
    else if (s.fase === 'remate') {
      if (edad < ATERRIZA) hambre(6)
      else if (edad < 0.5 || edad > 1.75) contenta(edad)
      else {
        const u = edad - 0.5 - (id === 'valen' ? 0.06 : 0)
        Object.assign(a, { pose: 'kiss', rot: v.lado * -3 * rebote(u / 0.25), y: -vida * 2 * rebote(u / 0.25), sy: 1 + vida * 0.06 * Math.exp(-(((u - 0.25) / 0.12) ** 2)) })
      }
    } else if (s.fase === 'fin') contenta(t * 0.45, 0.8)
    return a
  }

  function dibujarMelli(id) {
    const v = vistas[id]
    const a = actuar(id)
    if (a.pose !== v.pose) {
      v.cuadros[v.pose]?.classList.remove('on')
      v.cuadros[a.pose].classList.add('on')
      v.pose = a.pose
    }
    v.cuerpo.style.transform = `translateY(${a.y.toFixed(2)}%) rotate(${a.rot.toFixed(2)}deg) scale(${(2 - a.sy).toFixed(3)},${a.sy.toFixed(3)})`
    // La mancha aparece cuando la cuchara llega, no cuando sale.
    const llego = !reaccion || reloj - reaccion.en >= ATERRIZA
    if (llego) v.visibles = Math.min(MANCHAS.length, s.manchas[id])
    const [nx, ny] = NARIZ[a.pose] || NARIZ_BASE
    v.manchas.forEach((m, i) => {
      m.classList.toggle('on', i < v.visibles)
      if (i >= v.visibles) return
      m.style.left = `${nx + MANCHAS[i][0]}%`
      m.style.top = `${ny + MANCHAS[i][1]}%`
      m.style.scale = String(MANCHAS[i][2])
    })
  }

  function poner(c, x, y, rot, escala, op = 1) {
    c.style.left = `${x}%`
    c.style.top = `${y}%`
    c.style.opacity = op
    c.style.transform = `translate(-50%,-50%) rotate(${rot.toFixed(1)}deg) scale(${escala.toFixed(3)})`
  }
  function dibujarCucharas() {
    const [a, b] = cucharas
    const edad = reaccion ? reloj - reaccion.en : 0
    if (reaccion && s.fase !== 'aviso') {
      const destinos = reaccion.tipo === 'compartir' ? MELLIS : [reaccion.quien]
      cucharas.forEach((c, i) => {
        const id = destinos[i]
        if (!id) return poner(c, 50, VUELO.y, -45, 1, 0)
        if (reaccion.tipo === 'fastidio') return poner(c, ...reaccion.desde, -45 + vida * Math.sin(edad * 34) * 12 * Math.exp(-edad * 5), 1 - suave((edad - 0.35) / 0.25), 1)
        const u = suave(edad / ATERRIZA)
        const [mx, my] = BOCA[id]
        const x = reaccion.desde[0] + (mx - reaccion.desde[0]) * u
        const y = reaccion.desde[1] + (my - 8 - reaccion.desde[1]) * u
        poner(c, x, y, -45, 1 - suave((edad - 0.3) / 0.16))
      })
      return
    }
    poner(b, 50, VUELO.y, -45, 1, 0)
    const [x, y] = lugarCuchara()
    const envion = Math.sin(s.giro * 2 * Math.PI)
    const entra = s.fase === 'aviso' || s.fase === 'avisoCompartir' ? rebote(s.edad / 0.25) : 1
    poner(a, x, y - Math.abs(envion) * 2.5 * vida, -45 + envion * 20, Math.max(0, entra), jugando ? 1 : 0)
  }
  function dibujarAro() {
    const abierta = jugando && (s.fase === 'bocado' || s.fase === 'compartir' || (s.fase === 'muestra' && !reaccion))
    aro.style.opacity = abierta ? 1 : 0
    if (!abierta) return
    const juntas = s.fase === 'compartir'
    const lado = s.fase === 'muestra' || s.quien === 'ema' ? -1 : 1
    const pos = posCuchara(s)
    const dentro = juntas ? Math.abs(pos) <= REGLAS.centro : s.fase === 'muestra' ? pos * lado >= REGLAS.zona : enZona(s)
    aro.classList.toggle('lleno', dentro)
    aro.style.left = `${50 + (juntas ? 0 : lado * VUELO.ancho * 0.94)}%`
    const apuro = s.fase === 'bocado' ? lim((s.edad - 1.4) / 0.8) : 0
    const late = 1 + vida * (0.03 + 0.05 * apuro) * Math.sin(reloj * (6 + apuro * 10))
    aro.style.transform = `translate(-50%,-50%) scale(${(late * (dentro ? 1.08 : 1)).toFixed(3)})`
  }
  function dibujarLois() {
    panzas.forEach((p, i) => p.classList.toggle('on', i === panza))
    let sy = 1 + vida * Math.sin(reloj * 2.2) * 0.012
    let y = 0
    tragos = tragos.filter((g) => reloj - g.en < 0.8)
    for (const g of tragos) {
      const u = reloj - g.en
      sy += (vida || 0.4) * (g.fuerte ? 0.17 : 0.09) * Math.exp(-u * 6) * Math.cos(u * 24)
      if (g.fuerte) y -= vida * 4 * Math.max(0, Math.sin(lim(u / 0.35) * Math.PI))
    }
    loisCuerpo.style.transform = `translateY(${y.toFixed(2)}%) scale(${(2 - sy).toFixed(3)},${sy.toFixed(3)})`
  }
  function dibujarDedo() {
    const u = s.edad
    const visible = jugando && s.fase === 'muestra'
    dedo.style.opacity = visible ? suave(u / 0.25) * (1 - suave((u - 1.35) / 0.3)) : 0
    if (!visible) return
    const baja = Math.exp(-(((u - REGLAS.muestraToque) / 0.11) ** 2))
    dedo.style.transform = `translate(-40%,${(12 - baja * 14).toFixed(1)}%) scale(${(1 - baja * 0.12).toFixed(3)})`
  }
  function dibujar() {
    MELLIS.forEach(dibujarMelli)
    dibujarCucharas()
    dibujarAro()
    dibujarLois()
    dibujarDedo()
  }

  function bucle(ts) {
    if (muerto) return
    cuadro = win.requestAnimationFrame(bucle)
    const dt = ultimo ? Math.min(0.1, (ts - ultimo) / 1000) : 0
    ultimo = ts
    if (pausado || vertical.matches) return
    const paso = feel.advance(dt)
    reloj += paso
    if (jugando) {
      avanzar(s, paso)
      atender()
    }
    dibujar()
  }

  // ---------- Entrada ----------
  raiz.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || e.target.closest('button,a,.mm-tapa')) return
    e.preventDefault()
    jugada(e.clientX, e.clientY)
  }, { signal })
  // iOS habilita el sonido al levantar el dedo; también lo recupera tras una llamada.
  raiz.addEventListener('pointerup', () => { if (jugando && !pausado) son('unlock') }, { signal })
  for (const tipo of ['contextmenu', 'dblclick', 'gesturestart', 'selectstart']) raiz.addEventListener(tipo, (e) => e.preventDefault(), { signal })
  doc.addEventListener('keydown', (e) => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
    if (e.key === 'Escape') return pausado ? seguir() : pausar()
    if (e.key.toLowerCase() === 'm') { son('toggleMute'); return rotularSonido() }
    if ((e.key === ' ' || e.key === 'Enter') && !e.target.closest?.('button,a')) {
      e.preventDefault()
      if (!tapaInicio.hidden) { if (!bJugar.disabled) empezar(muestra) } else jugada()
    }
  }, { signal })
  doc.addEventListener('visibilitychange', () => {
    if (doc.hidden) { pausar(); son('suspend') } else son('resume')
  }, { signal })
  vertical.addEventListener('change', () => { if (vertical.matches) pausar() }, { signal })

  Promise.race([Promise.all(cargas), new Promise((ok) => { win.setTimeout(ok, 6000) })]).then(() => {
    cargas = null
    if (muerto) return
    bJugar.disabled = false
  })
  cuadro = win.requestAnimationFrame(bucle)

  return {
    estado: () => s,
    /** Solo para pruebas: cierra la partida en curso sin esperar. */
    saltar() {
      while (jugando) { avanzar(s, 0.05); atender() }
    },
    destroy() {
      if (muerto) return
      muerto = true
      ac.abort()
      win.cancelAnimationFrame(cuadro)
      obs.disconnect()
      for (const a of [...sueltos]) a.cancel()
      feel.destroy()
      raiz.remove()
    },
  }
}
