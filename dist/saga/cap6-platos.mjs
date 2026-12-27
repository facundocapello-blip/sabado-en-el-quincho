/**
 * Cap. 6 · 15:30 · «¿Quién lava los platos?» — vista AAA.
 *
 * Escenario 16:9 clavado al píxel sobre `cap6-bacha.webp`: se frota de verdad
 * en la espuma de la izquierda, se enjuaga bajo el chorro en la derecha y cada pieza
 * vuela limpia al escurridor. La mugre que se ve es la misma grilla que puntúa
 * en ./cap6-reglas.mjs, usada como máscara entre el sprite sucio y el limpio.
 *
 * La vajilla, las manos y la espuma viven en `props/cap6/bacha/*.webp` y salen de
 * la misma escena 3D que el fondo (arte/garincito/bacha_cosas.py): por eso cada
 * dibujo trae su lugar exacto en ./cap6-dibujos.mjs. Si una lámina no carga, su
 * pieza se muestra como ficha crema con borde chocolate.
 *
 * Contrato: mountChapter({ container, audio, cast, context, onResult, onFinish, onExit }) → { destroy() }
 */
import {
  LAVADO,
  LINES,
  PIEZAS,
  createLavado,
  step,
  scrub,
  burstScrub,
  rinse,
  cleanRatio,
  currentPiece,
  timeRemaining,
  drainEvents,
  toFinishPayload,
} from './cap6-reglas.mjs'
import { prefersReducedMotion } from './contrato.mjs'
import { DIBUJOS } from './cap6-dibujos.mjs'
import { getBackdrop } from './fondos.mjs'
import { VENTANA, cuadroGente } from './cap6-gente.mjs'
import { createPausa } from './pausa.mjs'

const FONT_LILITA = new URL('../vendor/lilita-one-latin-400-normal.woff2', import.meta.url).href
const FONT_NUNI = new URL('../vendor/nunito-latin-900-normal.woff2', import.meta.url).href
const BACKDROP_URL = new URL(`../${getBackdrop('cap6')}`, import.meta.url).href
const propUrl = (name) => new URL(`./props/cap6/bacha/${name}.webp`, import.meta.url).href

const ICON_BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const ICON_SOUND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 9h4l5-4v14l-5-4h-4z" fill="currentColor"/><path d="M16 8.5a5 5 0 010 7M18.8 6a8.6 8.6 0 010 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
const ICON_MUTED = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 9h4l5-4v14l-5-4h-4z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>'

// Anclas normalizadas sobre el lienzo 16:9 exacto de cap6-bacha.webp.
const LEFT = Object.freeze({ nx: 0.38, ny: 0.715 }) // donde se frota
const RIGHT = Object.freeze({ nx: 0.6125, ny: 0.735 }) // debajo del pico, sobre el canasto
const SPOUT = Object.freeze({ nx: 0.6125, ny: 0.447 }) // boca de la canilla
// En qué orden se tapan entre sí las piezas apoyadas, de atrás para adelante
const PILA = Object.freeze(['tabla', 'fuente', 'vaso', 'plato-graso', 'plato-chimi'])
const SECAS = Object.freeze(['tabla', 'plato-chimi', 'plato-graso', 'fuente', 'vaso'])

const PIEZA = Object.freeze({
  'plato-chimi': Object.freeze({ arte: 'plato_chimi', icon: '🍽️', label: 'Plato' }),
  'plato-graso': Object.freeze({ arte: 'plato_graso', icon: '🍽️', label: 'Plato' }),
  fuente: Object.freeze({ arte: 'fuente', icon: '🥗', label: 'Fuente' }),
  vaso: Object.freeze({ arte: 'vaso', icon: '🥃', label: 'Vaso' }),
  tabla: Object.freeze({ arte: 'tabla', icon: '🥩', label: 'Tabla' }),
})
const CARAS = Object.freeze(['sucio', 'limpio', 'espuma'])
const GENTE = Object.freeze(['lale', 'facu', 'zelois'])

const CSS = `
@font-face{font-family:Lilita;src:url(${FONT_LILITA})}
@font-face{font-family:Nuni;src:url(${FONT_NUNI});font-weight:900}
.c6{position:absolute;inset:0;overflow:hidden;overflow:clip;background:#3a2416;color:#fff4d2;font:900 clamp(14px,2.5vh,20px)/1.2 Nuni,sans-serif;-webkit-user-select:none;user-select:none;touch-action:manipulation;-webkit-tap-highlight-color:transparent;isolation:isolate}
.c6 *{box-sizing:border-box}
.c6 [hidden]{display:none!important}
.c6-ambient{position:absolute;inset:-24px;background:url(${BACKDROP_URL}) center/cover no-repeat;filter:blur(20px) brightness(.6) saturate(1.12);transform:scale(1.06)}
.c6-stage{position:absolute;inset:0;will-change:transform}
.c6-board{position:absolute;overflow:hidden;box-shadow:0 0 60px #1a0d06aa}
.c6-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;pointer-events:none}
.c6-vignette{position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(34,18,8,.42) 0%,rgba(34,18,8,0) 17%)}
.c6-canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}

.c6-hud{position:absolute;z-index:10;left:0;right:0;top:0;display:flex;align-items:center;gap:10px;padding:max(10px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) 0 max(12px,env(safe-area-inset-left));pointer-events:none}
.c6-hud>*{pointer-events:auto}
.c6-btn{font:400 1em/1 Lilita,sans-serif;color:#49281f;background:#fff4d2;border:0;border-radius:14px;min-width:48px;min-height:48px;padding:0 .95em;box-shadow:0 .2em #8d482a,0 .32em .45em #0007;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:.38em;transition:transform .09s,box-shadow .09s,filter .12s}
.c6-btn:hover{filter:brightness(1.04)}
.c6-btn:active{transform:translateY(.14em) scale(.97);box-shadow:0 .06em #8d482a,0 .12em .2em #0007}
.c6-btn:focus-visible{outline:3.5px solid #ffd443;outline-offset:3px}
.c6-zone:focus-visible{outline:3px dashed #ffd443aa;outline-offset:-3px}
.c6-btn--gold{background:linear-gradient(180deg,#ffe46b 0%,#ffc933 100%)}
.c6-icon{width:48px;height:48px;padding:0;flex:none;border-radius:50%}
.c6-icon svg{width:25px;height:25px}
.c6-title{flex:1;min-width:0;text-align:center;font:400 clamp(18px,4vh,30px)/1.15 Lilita,sans-serif;color:#fff4d2;-webkit-text-stroke:.13em #49281f;paint-order:stroke fill;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;filter:drop-shadow(0 .07em #0005)}
.c6-title small{color:#ffd443;font-size:max(12px,.64em);margin-right:.35em}
.c6-clock{flex:none;min-width:4.6em;height:42px;border-radius:99px;background:#2a1711e8;border:2.5px solid #ffd44388;color:#fff4d2;display:inline-flex;align-items:center;justify-content:center;padding:0 .85em;font-size:.88em;box-shadow:0 4px 10px #0006;font-variant-numeric:tabular-nums}
.c6-clock.is-low{background:#a62f1bf2;border-color:#ffe37c;animation:c6pulse .55s ease-in-out infinite alternate}

.c6-dicho{position:absolute;z-index:6;left:52%;top:16.5%;max-width:30%;padding:.5em .85em .55em;border-radius:16px;background:#fffaf0;color:#49281f;box-shadow:0 .22em 0 #49281f26,0 6px 16px #0004;pointer-events:none;text-wrap:balance;transform-origin:0 60%;animation:c6dicho .22s cubic-bezier(.3,1.3,.5,1)}
.c6-dicho::before{content:'';position:absolute;left:-.72em;top:52%;border:.42em solid transparent;border-right:.62em solid #fffaf0;border-left-width:.12em;transform:translateY(-50%)}
.c6-dicho.is-cepi{transform-origin:20% 100%}
.c6-dicho.is-cepi::before{left:1.5em;top:auto;bottom:-.62em;border:.46em solid transparent;border-top:.66em solid #fffaf0;border-bottom-width:0;transform:none}
.c6-dicho-quien{display:block;font:400 max(12px,.78em)/1.1 Lilita,sans-serif;color:#a2461f;letter-spacing:.02em;margin-bottom:.16em}
.c6-dicho-texto{display:block;font-size:max(12.5px,.86em);line-height:1.2}
@keyframes c6dicho{from{opacity:0;transform:scale(.86)}to{opacity:1;transform:none}}

.c6-zone{position:absolute;z-index:4;background:transparent!important;border:0;box-shadow:none!important;border-radius:26px;padding:0;cursor:pointer}
.c6-zone:active{transform:none}
.c6-scrub{touch-action:none;cursor:grab}
.c6-scrub:active{cursor:grabbing}
.c6-meter{position:absolute;z-index:5;display:flex;flex-direction:column;justify-content:flex-end;gap:5px;pointer-events:none;text-align:center}
.c6-meter-label{font:400 .92em/1.1 Lilita,sans-serif;color:#fff4d2;-webkit-text-stroke:.2em #49281f;paint-order:stroke fill;white-space:nowrap}
.c6-meter-bar{height:16px;border-radius:99px;border:3px solid #3f2017;background:#5b3a22;box-shadow:0 3px 8px #0007,inset 0 2px 3px #0006;overflow:hidden}
.c6-meter-fill{height:100%;width:0;border-radius:99px;background:linear-gradient(180deg,#bff1ff,#5fc4e8);transition:width .1s linear}
.c6-meter.is-ready .c6-meter-fill{background:linear-gradient(180deg,#ffe98a,#ffc933)}
.c6-pill{position:absolute;z-index:5;transform:translate(-50%,-50%);background:#26140ee8;border:2px solid #ffd44388;color:#ffd443;border-radius:99px;padding:.26em .8em;font:400 max(12px,.84em)/1.1 Lilita,sans-serif;pointer-events:none;box-shadow:0 4px 10px #0006;white-space:nowrap}
.c6-rack{position:static;transform:none;display:inline-flex;align-items:center;height:42px;flex:none;color:#fff4d2;background:var(--forest,#153d34);border-color:#ffdf7f;pointer-events:none}
.c6-rinse-tag{background:linear-gradient(180deg,#ffe46b,#ffc933);border-color:#49281f;color:#49281f;font-size:1.05em;animation:c6tag .5s ease-in-out infinite alternate}

.c6-pops{position:absolute;inset:0;z-index:9;pointer-events:none}
.c6-pop,.c6-banner{
  position:absolute;left:38%;top:49.5%;transform:translate(-50%,-50%);
  width:max-content;max-width:min(36vw,480px);text-align:center;text-wrap:balance;
  font:400 clamp(18px,4.2vh,34px)/1.05 Lilita,sans-serif;color:#ffe382;
  background:#321c13ed;border:2px solid #fff4d2;border-radius:16px;
  padding:.28em .63em;box-shadow:0 4px 0 #0004;
  animation:c6pop .93s ease-out forwards
}
.c6-pop--bad{color:#fff4d2;background:#993920}
.c6-pop--good{color:#fff4d2;background:#174c3c}
.c6-banner{font-size:clamp(21px,5vh,38px);background:#ffdf71;color:#49281f;border-color:#49281f;animation-duration:1.28s}

.c6-overlay{position:absolute;inset:0;z-index:12;display:grid;place-items:center;background:rgba(38,20,10,.7);backdrop-filter:blur(3px);padding:64px 14px}
.c6-card{background:#fff4d2;color:#49281f;border:4px solid #49281f;border-radius:24px;box-shadow:0 8px 0 #8d482a,0 18px 40px #0009;padding:clamp(14px,2.8vh,26px) clamp(16px,2.8vw,30px);width:min(660px,100%);max-height:100%;overflow:auto;display:grid;grid-template-columns:auto 1fr;gap:clamp(12px,2.2vw,24px);align-items:center;animation:c6in .3s cubic-bezier(.22,1.25,.36,1)}
.c6-card>img{height:clamp(92px,30vh,210px);width:auto;max-width:26vw;object-fit:contain;filter:drop-shadow(0 8px 12px #0003)}
.c6-card h2{font:400 clamp(22px,5vh,38px)/1.05 Lilita,sans-serif;margin:0 0 .18em;color:#803e26}
.c6-card p{margin:.24em 0;font-size:.9em}
.c6-card .c6-frase{color:#803e26;font-size:1em}
.c6-card ol{margin:.28em 0;padding-left:1.25em;font-size:.88em}
.c6-card li{margin:.16em 0}
.c6-kicker{font:400 max(12px,.78em) Lilita,sans-serif;color:#2f6f58;letter-spacing:.04em}
.c6-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:.65em}
.c6-actions .c6-btn{min-height:50px;font-size:1.05em}
.c6-stars{font:400 clamp(30px,7vh,54px)/1 Lilita,sans-serif;color:#d9c59a;letter-spacing:.06em}
.c6-stars span{display:inline-block}
.c6-stars .on{color:#ffd443;-webkit-text-stroke:.06em #49281f;animation:c6star .48s cubic-bezier(.34,1.56,.64,1) backwards}
.c6-chip{display:inline-block;background:#49281f;color:#fff4d2;border-radius:99px;padding:.16em .65em;margin:.22em .25em 0 0;font-size:max(12px,.78em)}
.c6-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}

@keyframes c6pop{
  0%{opacity:.5;transform:translate(-50%,-30%) scale(.93)}
  20%,78%{opacity:1;transform:translate(-50%,-50%) scale(1)}
  100%{opacity:0;transform:translate(-50%,-67%) scale(.98)}
}
@keyframes c6pulse{to{transform:scale(1.06)}}
@keyframes c6tag{from{transform:translate(-50%,-50%) scale(1)}to{transform:translate(-50%,-50%) scale(1.1)}}
@keyframes c6fade{0%{opacity:0}18%{opacity:1}78%{opacity:1}100%{opacity:0}}
@keyframes c6in{0%{opacity:0;transform:translateY(16px) scale(.94)}100%{opacity:1;transform:none}}
@keyframes c6star{0%{opacity:0;transform:scale(.2) rotate(-25deg)}70%{transform:scale(1.22)}100%{opacity:1;transform:none}}

@media (max-height:460px){
  .c6-hud{gap:7px;padding-top:max(6px,env(safe-area-inset-top))}
  .c6-clock{height:38px;font-size:max(12px,.82em)}
  .c6-dicho{padding:.4em .7em .45em;border-radius:12px}
  .c6-meter{gap:2px}
  .c6-meter-label{font-size:13px}
  .c6-meter-bar{height:12px;border-width:2px}
  .c6-pill{font-size:12px}
  .c6-rinse-tag{font-size:14px}
  .c6-overlay{padding:52px 12px 58px}
}
@media (prefers-reduced-motion:reduce){
  .c6 *{animation:none!important;transition:none!important}
}
.c6--rm .c6-pop,.c6--rm .c6-banner{animation-name:c6fade}
.c6--rm .c6-dicho,.c6--rm .c6-card,.c6--rm .c6-stars .on,.c6--rm .c6-clock.is-low,.c6--rm .c6-rinse-tag{animation:none}
.c6--rm .c6-btn,.c6--rm .c6-meter-fill{transition:none}
`

const TAU = Math.PI * 2
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const lerp = (a, b, t) => a + (b - a) * t
const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3)
const easeInOut = (t) => {
  const x = clamp(t, 0, 1)
  return x * x * (3 - 2 * x)
}

const NAMES = { cepi: 'Cepi', facu: 'Facu', lale: 'Lale', zelois: 'Ze Lois' }
// Lo que tarda la mano izquierda en cada viaje: nada vuela solo por la cocina
const FLY_TIME = 0.42 // deja la pieza limpia en el escurridor
const GRAB_TIME = 0.15 // va hasta la próxima sucia
const BRING_TIME = 0.34 // y la trae a la espuma
const SPLASH_EVERY = 0.105
const MANO = 0.86 // las manos, apenas más chicas que en la lámina: que no tapen la pieza

export function mountChapter({ container, audio, cast, onResult, onFinish, onExit } = {}) {
  if (!container) throw new TypeError('cap6-platos: falta container')
  const doc = container.ownerDocument
  const win = doc.defaultView
  const ac = new AbortController()
  const { signal } = ac
  const reduce = prefersReducedMotion()

  const sfx = (name, ...args) => {
    try {
      audio?.[name]?.(...args)
    } catch {
      /* el audio nunca rompe la partida */
    }
  }

  // ---------- Helpers DOM ----------
  function el(tag, cls = '', attrs = {}) {
    const n = doc.createElement(tag)
    if (cls) n.className = cls
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'text') n.textContent = v
      else if (k === 'html') n.innerHTML = v
      else n.setAttribute(k, v)
    }
    return n
  }
  function makeImg(src, alt = '', cls = '') {
    const img = el('img', cls, { alt, draggable: 'false' })
    img.addEventListener('error', () => { img.style.visibility = 'hidden' }, { signal })
    img.src = src
    return img
  }
  function makeCanvas(w, h) {
    const c = el('canvas')
    c.width = Math.max(1, Math.round(w))
    c.height = Math.max(1, Math.round(h))
    return c
  }

  // ---------- Props Pixar con ficha de reemplazo ----------
  const sprites = new Map() // nombre → { img, status: 'loading' | 'ready' | 'missing' }
  const layers = new Map() // id de pieza → capas ya compuestas para el tamaño actual
  function loadProp(name) {
    const entry = { img: el('img', '', { alt: '' }), status: 'loading' }
    const settle = (status) => () => {
      entry.status = status
      layers.clear()
    }
    entry.img.addEventListener('load', settle('ready'), { signal })
    entry.img.addEventListener('error', settle('missing'), { signal })
    entry.img.src = propUrl(name)
    sprites.set(name, entry)
  }
  for (const { arte } of Object.values(PIEZA)) for (const cara of [...CARAS, 'pila', 'seco']) loadProp(`${arte}_${cara}`)
  for (const name of ['mano_agarra', 'mano_esponja', 'espuma_borde', ...GENTE.map((id) => `gente_${id}`)]) loadProp(name)
  const spriteReady = (name) => sprites.get(name).status === 'ready'
  const pieceReady = (id) => CARAS.every((cara) => spriteReady(`${PIEZA[id].arte}_${cara}`))

  // ---------- Construcción DOM ----------
  const root = el('div', `c6${reduce ? ' c6--rm' : ''}`, { role: 'region', 'aria-label': 'Capítulo 6: ¿Quién lava?' })
  const stage = el('div', 'c6-stage')
  const board = el('div', 'c6-board')
  const canvas = el('canvas', 'c6-canvas', { 'aria-hidden': 'true' })
  const ctx = canvas.getContext('2d')

  const dicho = el('div', 'c6-dicho', { 'aria-hidden': 'true' })
  const dichoQuien = el('span', 'c6-dicho-quien')
  const dichoTexto = el('span', 'c6-dicho-texto')
  dicho.append(dichoQuien, dichoTexto)
  dicho.hidden = true

  const scrubZone = el('button', 'c6-zone c6-scrub', { type: 'button', 'data-act': 'scrub', 'aria-label': 'Frotar con la esponja: arrastrá, o apretá Espacio' })
  const rinseZone = el('button', 'c6-zone', { type: 'button', 'data-act': 'rinse', 'aria-label': 'Enjuagar bajo la canilla: tocá, o apretá Enter' })

  const meter = el('div', 'c6-meter', { 'data-act': 'meter', role: 'progressbar', 'aria-label': 'Limpieza de la pieza', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0' })
  const meterLabel = el('div', 'c6-meter-label')
  const meterBar = el('div', 'c6-meter-bar')
  const meterFill = el('div', 'c6-meter-fill')
  meterBar.append(meterFill)
  meter.append(meterLabel, meterBar)

  const pileTag = el('div', 'c6-pill', { 'aria-hidden': 'true' })
  const rackTag = el('div', 'c6-pill c6-rack', { 'aria-hidden': 'true' })
  const rinseTag = el('div', 'c6-pill c6-rinse-tag', { 'aria-hidden': 'true', text: 'Tocá para enjuagar' })
  const pops = el('div', 'c6-pops', { 'aria-hidden': 'true' })

  const hud = el('div', 'c6-hud')
  const backBtn = el('button', 'c6-btn c6-icon', { type: 'button', 'data-act': 'back', 'aria-label': 'Volver al mapa del sábado', html: ICON_BACK })
  const clock = el('div', 'c6-clock', { 'aria-hidden': 'true' })
  const muteBtn = el('button', 'c6-btn c6-icon', { type: 'button', 'data-act': 'mute' })
  const title = el('div', 'c6-title', { html: '<small>15:30</small>¿Quién lava?' })

  const overlay = el('div', 'c6-overlay')
  const live = el('div', 'c6-sr', { 'aria-live': 'polite' })

  board.append(makeImg(BACKDROP_URL, '', 'c6-bg'), el('div', 'c6-vignette'), canvas, scrubZone, rinseZone, meter, pileTag, rinseTag, dicho, pops)
  stage.append(board)
  root.append(el('style', '', { text: CSS }), el('div', 'c6-ambient', { 'aria-hidden': 'true' }), stage, hud, overlay, live)
  const pausa = createPausa({
    root, audio, signal, claseBoton: 'c6-btn c6-icon', retrato: cast.portrait('cepi'),
    ayuda: 'Frotá toda la pieza hasta que haga espuma y enjuagala abajo de la canilla.',
    enPartida: () => mode === 'play',
    enTarjeta: () => mode === 'intro' || mode === 'done',
    alCambiar() {
      lastTs = null
      resetPointer()
    },
    reiniciar: startPlay,
    salir: exit,
  })
  hud.append(backBtn, title, rackTag, clock, pausa.boton, muteBtn)
  container.append(root)

  // ---------- Estado de la vista ----------
  let game = null
  let mode = 'intro' // intro → play → ending → done
  let now = 0
  let lastTs = null
  let raf = 0
  let paused = false
  let destroyed = false
  let reported = false
  let endAt = 0
  let hitstop = 0
  let trauma = 0
  let nextSplash = 0
  let L = null
  let dpr = 1
  const views = new Map() // id → marcas de tiempo de cada pieza
  const particles = []
  const popList = []
  const pointer = { id: null, x: 0, y: 0, lx: 0, ly: 0, travel: 0, inside: false }
  const sponge = { x: 0, y: 0, burstAt: -9, bx: 0, by: 0 }
  const hand = { x: 0, y: 0 } // la izquierda, la que sostiene la pieza
  const visita = { who: '', at: -9, until: 0 } // quién está asomado a la ventana
  let dichoHasta = 0

  // Azar solo cosmético, con semilla propia para que las capturas sean repetibles
  let rngS = 1337
  const rand = () => {
    rngS = (rngS * 1664525 + 1013904223) >>> 0
    return rngS / 4294967296
  }

  function syncMute() {
    const m = Boolean(audio?.isMuted?.())
    muteBtn.innerHTML = m ? ICON_MUTED : ICON_SOUND
    muteBtn.setAttribute('aria-label', m ? 'Activar sonido' : 'Silenciar sonido')
    muteBtn.setAttribute('aria-pressed', String(m))
  }
  syncMute()

  // ---------- Layout clavado al 16:9 ----------
  function place(node, x, y, w, h) {
    Object.assign(node.style, { left: `${Math.round(x)}px`, top: `${Math.round(y)}px` })
    if (w) Object.assign(node.style, { width: `${Math.round(w)}px`, height: `${Math.round(h)}px` })
  }
  const P = (a) => ({ x: a.nx * L.bw, y: a.ny * L.bh })
  const spongeRest = () => ({ x: L.bw * 0.5, y: L.bh * 0.83 })
  const handRest = () => ({ x: L.bw * 0.27, y: L.bh * 1.02 })
  function layout() {
    resetPointer()
    const r = container.getBoundingClientRect()
    const W = Math.max(320, Math.round(r.width || win.innerWidth))
    const H = Math.max(260, Math.round(r.height || win.innerHeight))
    dpr = Math.min(2, win.devicePixelRatio || 1)
    const bw = Math.round(Math.min(W, (H * 16) / 9))
    const bh = Math.round(Math.min(H, (W * 9) / 16))
    L = { bw, bh, boxW: bw * 0.163, boxH: bh * 0.29 }
    place(board, (W - bw) / 2, (H - bh) / 2, bw, bh)
    canvas.width = Math.round(bw * dpr)
    canvas.height = Math.round(bh * dpr)
    layers.clear()

    place(scrubZone, bw * 0.255, bh * 0.555, bw * 0.24, bh * 0.34)
    place(rinseZone, bw * 0.505, bh * 0.58, bw * 0.24, bh * 0.41)
    place(meter, bw * 0.667, bh * 0.89, bw * 0.2, bh * 0.085)
    place(pileTag, bw * 0.1, bh * 0.94)
    place(rinseTag, bw * 0.615, bh * 0.69)
    Object.assign(sponge, spongeRest())
    Object.assign(hand, handRest())
  }
  layout()

  let ro = null
  if (typeof win.ResizeObserver === 'function') {
    ro = new win.ResizeObserver(layout)
    ro.observe(container)
  } else {
    win.addEventListener('resize', layout, { signal })
  }
  // Las fichas se componen una sola vez: si la tipografía llega después, se rehacen.
  doc.fonts?.load?.('20px Lilita').then(() => layers.clear(), () => {})

  // ---------- Capas de cada pieza ----------
  function drawFicha(g, size, icon, label) {
    const c = size / 2
    g.save()
    g.translate(c, c)
    g.fillStyle = '#49281f'
    g.beginPath()
    g.arc(0, 0, c * 0.98, 0, TAU)
    g.fill()
    const face = g.createRadialGradient(-c * 0.3, -c * 0.4, c * 0.1, 0, 0, c)
    face.addColorStop(0, '#fffdf2')
    face.addColorStop(1, '#fff4d2')
    g.fillStyle = face
    g.beginPath()
    g.arc(0, 0, c * 0.88, 0, TAU)
    g.fill()
    g.strokeStyle = '#e9c98a'
    g.lineWidth = c * 0.035
    g.beginPath()
    g.arc(0, 0, c * 0.8, 0, TAU)
    g.stroke()
    g.restore()
    drawFichaFace(g, size, icon, label)
  }
  function drawFichaFace(g, size, icon, label, alpha = 1) {
    g.save()
    g.translate(size / 2, size / 2)
    g.globalAlpha = alpha
    g.fillStyle = '#49281f'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = `${Math.round(size * (label ? 0.38 : 0.5))}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`
    g.fillText(icon, 0, label ? -size * 0.07 : size * 0.03)
    if (label) {
      g.font = `400 ${Math.round(size * 0.15)}px Lilita,sans-serif`
      g.fillText(label, 0, size * 0.25)
    }
    g.restore()
  }

  /** Mancha blanda: un degradé radial de opacidad `a` en el centro. */
  function softDot(g, x, y, r, rgb, a, mid = 0.62) {
    const f = g.createRadialGradient(x, y, 0, x, y, r)
    f.addColorStop(0, `rgba(${rgb},${a})`)
    f.addColorStop(mid, `rgba(${rgb},${a * 0.8})`)
    f.addColorStop(1, `rgba(${rgb},0)`)
    g.fillStyle = f
    g.fillRect(x - r, y - r, r * 2, r * 2)
  }

  /** Las tres caras de la pieza que se lava, en lienzos del mismo tamaño, más el lienzo donde se combinan. */
  function pieceLayers(piece) {
    if (layers.has(piece.id)) return layers.get(piece.id)
    const { arte, icon, label } = PIEZA[piece.id]
    const ready = pieceReady(piece.id)
    // Recuadro que abarca a las tres, en píxeles y relativo al ancla
    let x0 = -L.boxH / 2, y0 = -L.boxH / 2, x1 = L.boxH / 2, y1 = L.boxH / 2
    if (ready) {
      const m = CARAS.map((cara) => DIBUJOS[`${arte}_${cara}`])
      x0 = Math.min(...m.map((d) => d[0])) * L.bw
      y0 = Math.min(...m.map((d) => d[1])) * L.bh
      x1 = Math.max(...m.map((d) => d[0] + d[2])) * L.bw
      y1 = Math.max(...m.map((d) => d[1] + d[3])) * L.bh
    }
    const w = x1 - x0
    const h = y1 - y0
    const face = (cara) => {
      const c = makeCanvas(w * dpr, h * dpr)
      const g = c.getContext('2d')
      if (!ready) {
        drawFicha(g, c.width, icon, label)
        if (cara !== 'limpio') {
          g.globalCompositeOperation = 'source-atop'
          g.fillStyle = cara === 'sucio' ? 'rgba(104,66,28,.4)' : 'rgba(226,244,250,.6)'
          g.fillRect(0, 0, c.width, c.height)
        }
        return c
      }
      const d = DIBUJOS[`${arte}_${cara}`]
      g.imageSmoothingQuality = 'high'
      g.drawImage(sprites.get(`${arte}_${cara}`).img, (d[0] * L.bw - x0) * dpr, (d[1] * L.bh - y0) * dpr, d[2] * L.bw * dpr, d[3] * L.bh * dpr)
      return c
    }
    const set = {
      w,
      h,
      ox: (x0 + x1) / 2,
      oy: (y0 + y1) / 2,
      rev: -1,
      clean: face('limpio'),
      dirty: face('sucio'),
      foam: face('espuma'),
      mix: makeCanvas(w * dpr, h * dpr),
      wet: makeCanvas(w * dpr, h * dpr),
      mask: makeCanvas(LAVADO.gridSize, LAVADO.gridSize),
    }
    layers.set(piece.id, set)
    return set
  }

  /** Aplica la grilla de mugre como máscara: sucio donde queda mugre, espuma donde ya se frotó. */
  function composeMix(piece, set) {
    if (set.rev === piece.rev) return
    set.rev = piece.rev
    const n = LAVADO.gridSize
    const mg = set.mask.getContext('2d')
    const image = mg.createImageData(n, n)
    for (let i = 0; i < piece.grid.length; i++) image.data[i * 4 + 3] = Math.round(Math.pow(piece.grid[i], 0.8) * 255)
    mg.putImageData(image, 0, 0)
    const g = set.mix.getContext('2d')
    const { width: w, height: h } = set.mix
    g.globalCompositeOperation = 'source-over'
    g.clearRect(0, 0, w, h)
    g.drawImage(set.dirty, 0, 0)
    g.globalCompositeOperation = 'destination-in'
    g.imageSmoothingQuality = 'high'
    g.drawImage(set.mask, 0, 0, w, h)
  }

  // Burbuja iridiscente prerenderizada: centro transparente, aro arcoíris y brillo
  const bubbles = [0, 110, 220].map((hue) => {
    const c = makeCanvas(96, 96)
    const g = c.getContext('2d')
    const rim = g.createRadialGradient(48, 48, 24, 48, 48, 46)
    rim.addColorStop(0, 'rgba(255,255,255,.04)')
    rim.addColorStop(0.55, `hsla(${190 + hue * 0.3},90%,82%,.16)`)
    rim.addColorStop(0.78, `hsla(${300 + hue},85%,76%,.36)`)
    rim.addColorStop(0.9, `hsla(${170 + hue},90%,74%,.5)`)
    rim.addColorStop(0.97, 'rgba(255,255,255,.75)')
    rim.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = rim
    g.beginPath()
    g.arc(48, 48, 46, 0, TAU)
    g.fill()
    softDot(g, 33, 30, 10, '255,255,255', 0.95, 0.4)
    softDot(g, 63, 67, 6, '255,255,255', 0.5, 0.4)
    return c
  })

  // ---------- Feel ----------
  function addTrauma(amount) {
    if (!reduce) trauma = clamp(trauma + amount, 0, 1)
  }
  function hitStop(sec) {
    if (!reduce && hitstop <= 0) hitstop = sec
  }
  function floatText(cls, text, life) {
    // Una sola línea de respuesta, fuera de la zona que toca el jugador.
    for (const p of popList.splice(0)) p.node.remove()
    const n = el('div', cls, { text })
    pops.append(n)
    popList.push({ node: n, until: now + life })
    return n
  }
  function pop(text, kind = '') {
    floatText(`c6-pop${kind ? ` c6-pop--${kind}` : ''}`, text, .96)
  }
  const banner = (text) => floatText('c6-banner', text, 1.32)

  function spawn(kind, x, y, count, spread = 24) {
    if (reduce) return
    const n = count
    const unit = L.bh / 720
    for (let i = 0; i < n && particles.length < 82; i++) {
      const a = -Math.PI / 2 + (rand() - 0.5) * (kind === 'star' ? TAU : 1.8)
      const speed = { bubble: 24 + rand() * 60, drop: 90 + rand() * 170, star: 80 + rand() * 190 }[kind] * unit
      const life = { bubble: 0.8 + rand() * 1.2, drop: 0.3 + rand() * 0.3, star: 0.5 + rand() * 0.45 }[kind]
      particles.push({
        kind,
        x: x + (rand() - 0.5) * spread,
        y: y + (rand() - 0.5) * spread * 0.6,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        life,
        max: life,
        r: { bubble: 4 + rand() * 9, drop: 2 + rand() * 3, star: 5 + rand() * 7 }[kind] * unit,
        spin: rand() * TAU,
        skin: Math.floor(rand() * 3),
      })
    }
  }

  function say(who, text) {
    live.textContent = `${NAMES[who]}: ${text}`
    // Si alguien se acaba de asomar, Cepi no le pisa la frase; si ya hablaba hace rato, el otro cierra la boca
    if (who === 'cepi' && visita.who && now < visita.until) {
      if (now - visita.at < 1) return
      visita.until = now
    }
    dichoQuien.textContent = NAMES[who]
    dichoTexto.textContent = text
    dicho.classList.toggle('is-cepi', who === 'cepi')
    dichoHasta = now + 2.4 + text.length * 0.032
    dicho.hidden = true
    void dicho.offsetWidth // vuelve a entrar aunque ya hubiera un globo
    dicho.hidden = false
    // Cepi es quien lava: sus manos ya están en la escena. Los demás se asoman a la ventana.
    if (who !== 'cepi') Object.assign(visita, { who, at: now, until: dichoHasta })
  }
  function hush() {
    dichoHasta = 0
    dicho.hidden = true
  }

  // ---------- Eventos de las reglas ----------
  function view(id) {
    if (!views.has(id)) views.set(id, { inAt: -9, rinseAt: -9, rinseFrom: null, cleanAt: -9, hand: null, lleva: '', touchAt: -9, landed: false, nudgeAt: -9, touched: false, dragX: 0 })
    return views.get(id)
  }
  /** Segundos de viaje de la mano para esta pieza; si el jugador ya la está frotando, se apura. */
  const viaje = (v) => now - v.inAt + (v.touched ? (now - v.touchAt) * 7 : 0)
  const ida = (v) => (v.lleva ? FLY_TIME : 0) + GRAB_TIME
  /** Cuánto falta para que una pieza limpia llegue al escurridor: 0 recién enjuagada, 1 apoyada. */
  function llegada(piece) {
    if (reduce) return 1
    const active = currentPiece(game)
    const a = active && view(active.id)
    return clamp((a?.lleva === piece.id ? viaje(a) : now - view(piece.id).cleanAt) / FLY_TIME, 0, 1)
  }
  function scrubSound(removed) {
    if (now < nextSplash) return
    nextSplash = now + SPLASH_EVERY
    if (typeof audio?.scrub === 'function') sfx('scrub', .55 + removed * .04)
    else sfx('splash', false)
  }
  function flush() {
    const left = P(LEFT)
    const right = P(RIGHT)
    for (const e of drainEvents(game)) {
      const v = e.id ? view(e.id) : null
      switch (e.type) {
        case 'say':
          say(e.who, e.text)
          break
        case 'piece-in':
          v.inAt = now
          v.hand = { x: hand.x, y: hand.y }
          v.lleva = game.pieces[game.pieces.findIndex((p) => p.id === e.id) - 1]?.id || ''
          if (e.boss) {
            banner('¡La tabla del asado!')
            addTrauma(0.3)
            sfx('kick')
          } else sfx('pick')
          break
        case 'scrub':
        case 'burst': {
          if (!v.touched) Object.assign(v, { touched: true, touchAt: now })
          const set = pieceLayers(game.pieces.find((p) => p.id === e.id))
          const x = left.x + set.ox + (clamp(e.x, -1, 1) * set.w) / 2
          const y = left.y + set.oy + (clamp(e.y, -1, 1) * set.h) / 2
          if (e.type === 'burst') Object.assign(sponge, { burstAt: now, bx: x, by: y })
          if (rand() < e.removed * .13) spawn('bubble', x, y, e.type === 'burst' ? 4 : 1, L.bw * 0.07)
          scrubSound(e.removed)
          break
        }
        case 'ready':
          pop('¡Espumado!', 'good')
          live.textContent = 'Pieza espumada: ahora al chorro, a la derecha'
          spawn('bubble', left.x, left.y, 9, L.boxW * 0.8)
          addTrauma(0.1)
          sfx('ui', true)
          break
        case 'early':
          v.nudgeAt = now
          pop('Falta esponja', 'bad')
          sfx('ui', false)
          break
        case 'rinse':
          v.rinseAt = now
          v.rinseFrom = { x: left.x + v.dragX, y: left.y }
          sfx(typeof audio?.rinse === 'function' ? 'rinse' : 'splash', true)
          resetPointer()
          break
        case 'clean':
          v.cleanAt = now
          hitStop(e.boss ? 0.05 : 0.04)
          addTrauma(e.boss ? 0.42 : 0.2)
          spawn('drop', right.x, right.y, e.boss ? 18 : 10, L.boxW * 0.8)
          pop(e.boss ? '¡Brilla la tabla!' : '¡Impecable!', 'good')
          if (e.boss) sfx('fanfare', 3)
          break
        case 'finish':
          onResult?.(toFinishPayload(e.result))
          mode = 'ending'
          endAt = now
          resetPointer()
          if (e.result.flags.cocinaImpecable) banner('¡Cocina impecable!')
          else {
            banner('¡Se fue la hora!')
            sfx('lose')
          }
          break
      }
    }
  }

  // ---------- Intro y cierre ----------
  function showCard(imgSrc, nodes) {
    const card = el('div', 'c6-card', { role: 'dialog', 'aria-modal': 'true' })
    const body = el('div')
    body.append(...nodes)
    card.append(makeImg(imgSrc, 'Cepi'), body)
    overlay.replaceChildren(card)
    overlay.hidden = false
  }
  function button(act, text, gold, fn) {
    const b = el('button', `c6-btn${gold ? ' c6-btn--gold' : ''}`, { type: 'button', 'data-act': act, text })
    b.addEventListener('click', fn, { signal })
    return b
  }
  function actionRow(...buttons) {
    const row = el('div', 'c6-actions')
    row.append(...buttons)
    return row
  }

  function showIntro() {
    const list = el('ol')
    const touch = Boolean(win.matchMedia?.('(pointer: coarse)').matches)
    list.append(
      el('li', '', { text: touch ? 'Frotá la pieza con el dedo.' : 'Frotá con el mouse o apretá Espacio.' }),
      el('li', '', { text: touch ? 'Con espuma, arrastrala a la canilla o tocá el canasto.' : 'Cuando haga espuma, arrastrala a la canilla o apretá Enter.' }),
      el('li', '', { text: 'Cinco piezas en 40 segundos. ¡Guardá fuerza para la tabla!' }),
    )
    const start = button('start', '¡A la bacha!', true, startPlay)
    showCard(propUrl('cepi_lava'), [
      el('div', 'c6-kicker', { text: 'CAPÍTULO 6 · 15:30 · SOBREMESA' }),
      el('h2', '', { text: '¿Quién lava?' }),
      el('p', '', { text: 'Todos miran para otro lado. Cepi ya agarró la esponja: ¡dale una mano!' }),
      list,
      actionRow(start),
    ])
    start.focus({ preventScroll: true })
  }

  function showSummary(res) {
    mode = 'done'
    const { piezasLavadas, tablaBrillante, cocinaImpecable } = res.flags
    const stars = el('div', 'c6-stars', { role: 'img', 'aria-label': `${res.stars} de 3 estrellas` })
    for (let i = 1; i <= 3; i++) {
      const sp = el('span', i <= res.stars ? 'on' : '', { text: '★' })
      sp.style.animationDelay = `${(i - 1) * 0.14}s`
      stars.append(sp)
    }
    const facts = [`${piezasLavadas}/${PIEZAS.length} piezas`, tablaBrillante ? 'Tabla brillante' : 'Tabla en remojo', `${res.elapsed.toFixed(1).replace('.', ',')} s`]
    if (res.stats.apurados) facts.push(`Enjuagues apurados: ${res.stats.apurados}`)
    const chips = el('div')
    chips.append(...facts.map((text) => el('span', 'c6-chip', { text })))
    const note = res.stars === 3
      ? 'La cocina quedó mejor que antes del asado. Ya pueden sacar la postal.'
      : cocinaImpecable
        ? 'Todo limpio. Si terminás con más tiempo en el reloj, son 3 estrellas.'
        : 'Lo que falta queda en remojo. Frotá toda la pieza, no solo el medio.'
    const seguir = button('seguir', '¡Seguir!', true, () => {
      if (reported) return
      reported = true
      sfx('ui', true)
      onFinish?.(toFinishPayload(res))
    })
    showCard(propUrl(res.stars >= 2 ? 'cepi_festeja' : 'cepi_lava'), [
      el('div', 'c6-kicker', { text: cocinaImpecable ? '¡BACHA VACÍA!' : 'SE TERMINÓ EL TIEMPO' }),
      el('h2', '', { text: res.medal }),
      stars,
      ...(cocinaImpecable ? [el('p', 'c6-frase', { text: `«${LINES.cepiFin}»` })] : []),
      el('p', '', { text: note }),
      chips,
      actionRow(seguir, button('again', 'Otra vuelta', false, startPlay)),
    ])
    seguir.focus({ preventScroll: true })
  }

  // Al reentrar en la bacha el foco no debe desplazar el HUD hacia el margen
  // del fondo difuminado, que sobresale del viewport.
  function startPlay() {
    if (reported) return
    sfx('unlock')
    sfx('ui', true)
    game = createLavado()
    mode = 'play'
    hitstop = 0
    trauma = 0
    particles.length = 0
    layers.clear()
    views.clear()
    resetPointer()
    nextSplash = 0
    for (const p of popList.splice(0)) p.node.remove()
    hush()
    Object.assign(visita, { who: '', at: -9, until: 0 })
    Object.assign(sponge, spongeRest(), { burstAt: -9 })
    Object.assign(hand, handRest())
    overlay.hidden = true
    overlay.replaceChildren()
    flush()
    syncDom()
    scrubZone.focus({ preventScroll: true })
  }

  // ---------- Acciones del jugador ----------
  const playing = () => mode === 'play' && !paused && !pausa.activa
  function doBurst() {
    if (!playing()) return
    burstScrub(game)
    flush()
  }
  function doRinse() {
    if (!playing()) return
    rinse(game)
    flush()
  }

  function resetPointer() {
    const id = pointer.id
    pointer.id = null
    pointer.inside = false
    const piece = game && currentPiece(game)
    if (piece?.state === 'espumado') view(piece.id).dragX = 0
    if (id !== null && scrubZone.hasPointerCapture?.(id)) scrubZone.releasePointerCapture(id)
  }

  function track(e) {
    const r = board.getBoundingClientRect()
    pointer.x = e.clientX - r.left
    pointer.y = e.clientY - r.top
    pointer.inside = true
  }
  scrubZone.addEventListener('pointerdown', (e) => {
    if (!playing() || e.button > 0 || pointer.id !== null || currentPiece(game)?.state === 'enjuague') return
    e.preventDefault()
    track(e)
    Object.assign(pointer, { id: e.pointerId, lx: pointer.x, ly: pointer.y, travel: 0 })
    scrubZone.setPointerCapture?.(e.pointerId)
  }, { signal })
  scrubZone.addEventListener('pointermove', (e) => {
    if (!playing() || (pointer.id !== null && e.pointerId !== pointer.id)) return
    track(e)
    if (pointer.id === null) return
    const piece = currentPiece(game)
    if (!piece || piece.state === 'enjuague') return
    const set = pieceLayers(piece)
    const p = P(LEFT)
    const c = { x: p.x + set.ox, y: p.y + set.oy }
    const local = (x, y) => [((x - c.x) * 2) / set.w, ((y - c.y) * 2) / set.h]
    scrub(game, ...local(pointer.lx, pointer.ly), ...local(pointer.x, pointer.y))
    pointer.travel += Math.hypot(pointer.x - pointer.lx, pointer.y - pointer.ly)
    if (piece.state === 'espumado') {
      // La pieza espumada acompaña al dedo hasta el chorro
      const v = view(piece.id)
      v.dragX = clamp(v.dragX + pointer.x - pointer.lx, 0, (RIGHT.nx - LEFT.nx) * L.bw)
      if (pointer.x > L.bw * .53 && pointer.x < L.bw * .78 &&
          pointer.y > L.bh * .53 && pointer.y < L.bh * .99) rinse(game)
    }
    pointer.lx = pointer.x
    pointer.ly = pointer.y
    flush()
  }, { signal })
  scrubZone.addEventListener('pointerup', (e) => {
    if (e.pointerId !== pointer.id) return
    if (playing() && currentPiece(game)?.state === 'bacha' && pointer.travel < 6) pop('¡Arrastrá la esponja!')
    resetPointer()
  }, { signal })
  for (const name of ['pointercancel', 'lostpointercapture']) {
    scrubZone.addEventListener(name, (e) => {
      if (e.pointerId === pointer.id) resetPointer()
    }, { signal })
  }
  win.addEventListener('blur', resetPointer, { signal })
  scrubZone.addEventListener('pointerleave', () => { if (pointer.id === null) pointer.inside = false }, { signal })
  // detail 0 = activación desde lector de pantalla, sin puntero
  scrubZone.addEventListener('click', (e) => { if (!e.detail) doBurst() }, { signal })
  rinseZone.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return
    e.preventDefault()
    doRinse()
  }, { signal })
  rinseZone.addEventListener('click', (e) => { if (!e.detail) doRinse() }, { signal })

  function exit() {
    sfx('ui', false)
    onExit?.()
  }
  function toggleMute() {
    audio?.toggleMute?.()
    syncMute()
  }
  backBtn.addEventListener('click', exit, { signal })
  muteBtn.addEventListener('click', toggleMute, { signal })

  win.addEventListener('keydown', (e) => {
    if (e.metaKey || e.altKey || e.ctrlKey) return
    if (e.code === 'KeyM' && !e.repeat) return toggleMute()
    const onButton = e.target?.closest?.('button')
    if (!playing() || (onButton && onButton !== scrubZone && onButton !== rinseZone)) return
    if (e.code === 'Space') {
      e.preventDefault()
      doBurst()
    } else if (e.code === 'Enter' || e.code === 'NumpadEnter') {
      e.preventDefault()
      if (!e.repeat) doRinse()
    }
  }, { signal })
  doc.addEventListener('visibilitychange', () => {
    paused = Boolean(doc.hidden)
    lastTs = null
    resetPointer()
  }, { signal })

  // ---------- Sincronización DOM ----------
  const setText = (node, value) => {
    if (node.textContent !== value) node.textContent = value
  }
  function syncDom() {
    const piece = mode === 'play' ? currentPiece(game) : null
    const ready = piece?.state === 'espumado'
    pausa.boton.hidden = mode !== 'play'
    scrubZone.hidden = rinseZone.hidden = !piece
    meter.hidden = !piece || piece.state === 'enjuague'
    rinseTag.hidden = !ready
    pileTag.hidden = !piece
    rackTag.hidden = !game || mode === 'done'
    if (piece) {
      const pct = Math.floor(cleanRatio(piece) * 100)
      meterFill.style.width = `${Math.min(100, pct / LAVADO.readyAt)}%`
      meter.setAttribute('aria-valuenow', String(pct))
      meter.classList.toggle('is-ready', ready)
      setText(meterLabel, ready ? '¡Lista!' : piece.name)
    }
    if (game) {
      const pending = game.pieces.filter((p) => p.state === 'pila').length
      const done = game.pieces.filter((p) => p.state === 'limpio').length
      setText(pileTag, pending ? `En espera: ${pending}` : '¡La última!')
      setText(rackTag, `Escurridor ${done}/${PIEZAS.length}`)
      const rem = Math.ceil(timeRemaining(game))
      setText(clock, `${rem} s`)
      clock.classList.toggle('is-low', mode === 'play' && rem <= 8)
    } else clock.textContent = `${LAVADO.duration} s`

    if (dichoHasta && now >= dichoHasta) hush()

    if (trauma > 0 && !reduce) {
      const mag = trauma * trauma * 10
      stage.style.transform = `translate3d(${(Math.sin(now * 44) * mag).toFixed(1)}px,${(Math.cos(now * 57) * mag * 0.75).toFixed(1)}px,0)`
    } else if (stage.style.transform) stage.style.transform = ''
  }

  // ---------- Dibujo ----------
  /** Dibuja una lámina suelta en el lugar que ocupa en la escena; `at` corre su ancla a otro punto. */
  function drawProp(name, at = null, k = 1) {
    if (!spriteReady(name)) return
    const [x, y, w, h] = DIBUJOS[name]
    const o = at || { x: 0, y: 0 }
    ctx.drawImage(sprites.get(name).img, o.x + x * L.bw * k, o.y + y * L.bh * k, w * L.bw * k, h * L.bh * k)
  }
  /** Centro en pantalla de una pieza apoyada (en la pila o en el escurridor). */
  function spot(id, donde) {
    const [x, y, w, h] = DIBUJOS[`${PIEZA[id].arte}_${donde}`]
    return { x: (x + w / 2) * L.bw, y: (y + h / 2) * L.bh }
  }
  function drawAt(layer, set, x, y, sx, sy, rot, alpha = 1) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(sx, sy)
    ctx.globalAlpha = alpha
    ctx.drawImage(layer, set.ox - set.w / 2, set.oy - set.h / 2, set.w, set.h)
    ctx.restore()
  }
  /** Destello de cuatro puntas, luz aditiva. */
  function sparkle(x, y, long, short, rot, style) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = style
    ctx.beginPath()
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? short : long
      ctx.lineTo(Math.cos((i * Math.PI) / 4) * r, Math.sin((i * Math.PI) / 4) * r)
    }
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }

  /** Se asoman desde el jardín: entran caminando por el costado y el marco de la ventana los tapa. */
  function drawVisita() {
    if (!visita.who || now > visita.until + 1.6) return
    const name = `gente_${visita.who}`
    if (!spriteReady(name)) return
    const age = now - visita.at
    const ida = reduce ? 1 : easeOut(age / 0.45)
    const vuelta = reduce ? 0 : easeInOut((now - visita.until - 0.9) / 0.6)
    const camina = Math.max(1 - ida, vuelta)
    const { img } = sprites.get(name)
    const { cuadro, cuadros } = cuadroGente(visita.who, age, now < visita.until)
    const fw = img.naturalWidth / cuadros
    const v = { x: VENTANA.x * L.bw, y: VENTANA.y * L.bh, w: VENTANA.w * L.bw, h: VENTANA.h * L.bh }
    const k = (v.w * VENTANA.ancho) / fw
    const paso = camina > 0 && camina < 1 ? Math.abs(Math.sin(age * 13)) * v.h * 0.03 : 0
    const respira = reduce ? 0 : Math.sin(now * 2.1) * v.h * 0.004
    ctx.save()
    ctx.beginPath()
    ctx.rect(v.x, v.y, v.w, v.h)
    ctx.clip()
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, cuadro * fw, 0, fw, img.naturalHeight, v.x + (v.w - fw * k) / 2 - camina * v.w * 0.95, v.y + v.h - img.naturalHeight * k + VENTANA.baja * v.h - paso + respira, fw * k, img.naturalHeight * k)
    // La sombra del dintel, como en el resto de la ventana
    const sh = ctx.createLinearGradient(0, v.y, 0, v.y + v.h * 0.22)
    sh.addColorStop(0, 'rgba(24,32,18,.34)')
    sh.addColorStop(1, 'rgba(24,32,18,0)')
    ctx.fillStyle = sh
    ctx.fillRect(v.x, v.y, v.w, v.h * 0.22)
    ctx.restore()
  }

  function drawPile() {
    const active = currentPiece(game)
    for (const id of PILA) {
      const piece = game.pieces.find((p) => p.id === id)
      const v = view(id)
      // La que toca sigue apoyada hasta que la mano la agarra
      const esperando = piece.state === 'pila' || (piece === active && piece.state === 'bacha' && !reduce && viaje(v) < ida(v))
      if (!esperando) continue
      if (spriteReady(`${PIEZA[id].arte}_pila`)) drawProp(`${PIEZA[id].arte}_pila`)
      else {
        const set = pieceLayers(piece)
        const a = spot(id, 'pila')
        drawAt(set.dirty, set, a.x, a.y, 0.5, 0.5, 0)
      }
    }
  }

  function drawRack() {
    for (const id of SECAS) {
      const piece = game.pieces.find((p) => p.id === id)
      if (piece.state !== 'limpio') continue
      const v = view(id)
      if (llegada(piece) < 1) continue
      if (!v.landed) {
        v.landed = true
        v.landAt = now
        const to = spot(id, 'seco')
        spawn('star', to.x, to.y, piece.boss ? 12 : 4, 30)
        sfx(typeof audio?.shine === 'function' ? 'shine' : 'pick')
      }
      // Rebote cortito al caer en el escurridor
      const age = now - v.landAt
      const salto = reduce || age > 0.24 ? 0 : -Math.sin((age / 0.24) * Math.PI) * L.bh * 0.012
      if (spriteReady(`${PIEZA[id].arte}_seco`)) drawProp(`${PIEZA[id].arte}_seco`, { x: 0, y: salto })
      else {
        const set = pieceLayers(piece)
        const a = spot(id, 'seco')
        drawAt(set.clean, set, a.x, a.y, 0.5, 0.5, 0)
      }
    }
  }

  /** La mano lleva la pieza limpia de la canilla al escurridor. Devuelve si todavía la tiene. */
  function drawCarry() {
    const piece = game.pieces.find((p) => p.state === 'limpio' && llegada(p) < 1)
    if (!piece) return false
    const set = pieceLayers(piece)
    const from = P(RIGHT)
    const to = spot(piece.id, 'seco')
    const k = easeInOut(llegada(piece))
    const sc = lerp(1, 0.74, k)
    const x = lerp(from.x, to.x - set.ox * 0.74, k)
    const y = lerp(from.y, to.y - set.oy * 0.74, k) - Math.sin(k * Math.PI) * L.bh * 0.07
    drawAt(set.clean, set, x, y, sc, sc, Math.sin(k * Math.PI) * 0.08)
    moveHand(gripOf(x, y, set, sc))
    return true
  }

  /** Agua de la canilla: casi transparente, con los bordes que toman el gris del acero. */
  function drawStream(power, bottom) {
    const a = P(SPOUT)
    const unit = L.bw / 1280
    const w = 7.5 * unit * power
    const flow = reduce ? 0 : now
    ctx.save()
    const g = ctx.createLinearGradient(a.x - w, 0, a.x + w, 0)
    g.addColorStop(0, 'rgba(128,154,166,.72)')
    g.addColorStop(0.24, 'rgba(228,242,248,.6)')
    g.addColorStop(0.5, 'rgba(255,255,255,.86)')
    g.addColorStop(0.72, 'rgba(206,226,235,.5)')
    g.addColorStop(1, 'rgba(120,148,162,.7)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(a.x - w, a.y)
    const n = 9
    for (let i = 1; i <= n; i++) ctx.lineTo(a.x - w * (1 - 0.2 * (i / n)) + Math.sin(flow * 40 - i * 1.7) * 0.7 * unit, lerp(a.y, bottom, i / n))
    for (let i = n; i >= 0; i--) ctx.lineTo(a.x + w * (1 - 0.2 * (i / n)) + Math.sin(flow * 37 - i * 2.1) * 0.7 * unit, lerp(a.y, bottom, i / n))
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }

  /** Enjuague: la espuma se va de arriba hacia abajo y el agua corre por la cara de la pieza. */
  function composeWet(set, wash) {
    const { width: w, height: h } = set.wet
    const g = set.wet.getContext('2d')
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.globalCompositeOperation = 'source-over'
    g.clearRect(0, 0, w, h)
    g.drawImage(set.foam, 0, 0)
    const y = lerp(-0.25, 1.05, wash) * h
    const wipe = g.createLinearGradient(0, y, 0, y + h * 0.25)
    wipe.addColorStop(0, 'rgba(0,0,0,1)')
    wipe.addColorStop(1, 'rgba(0,0,0,0)')
    g.globalCompositeOperation = 'destination-out'
    g.fillStyle = wipe
    g.fillRect(0, 0, w, h)
    // Lo enjuagado queda abajo, y encima los hilos de agua, sólo sobre la pieza
    g.globalCompositeOperation = 'destination-over'
    g.drawImage(set.clean, 0, 0)
    g.globalCompositeOperation = 'source-atop'
    g.lineCap = 'round'
    const flow = reduce ? 0 : now
    const mid = w / 2 - set.ox * dpr // el chorro cae en el ancla, no en el medio del recuadro
    for (let i = 0; i < 9; i++) {
      const t = i / 4 - 1 + Math.sin(i * 5.3) * 0.11
      const spread = t * w * 0.34
      g.strokeStyle = i % 2 ? 'rgba(255,255,255,.42)' : 'rgba(150,178,192,.2)'
      g.lineWidth = Math.max(1, w * (0.007 + ((i * 5) % 4) * 0.007))
      g.beginPath()
      g.moveTo(mid + t * w * 0.03, 0)
      g.bezierCurveTo(mid + spread * 0.7, h * 0.12, mid + spread + Math.sin(flow * 9 + i) * w * 0.012, h * 0.4, mid + spread * 1.05 + Math.sin(flow * 11 + i * 2) * w * 0.02, h * clamp(wash * 3 - Math.abs(t) * 0.2, 0, 1.05))
      g.stroke()
    }
  }

  function drawRinsing(piece, v, set) {
    const right = P(RIGHT)
    const u = clamp((now - v.rinseAt) / LAVADO.rinseTime, 0, 1)
    const move = reduce ? 1 : easeInOut(u / 0.28)
    const x = lerp(v.rinseFrom.x, right.x, move)
    const y = lerp(v.rinseFrom.y, right.y, move) - Math.sin(move * Math.PI) * L.bh * 0.05
    const wash = clamp((u - 0.24) / 0.66, 0, 1)
    const top = y + set.oy - set.h / 2
    const power = clamp((u - 0.12) * 12, 0, 1)
    if (power > 0) drawStream(power, wash > 0 ? top + set.h * 0.05 : L.bh * 0.76)
    composeWet(set, wash)
    const sway = reduce || wash <= 0 ? 0 : Math.sin(now * 9) * 0.02
    drawAt(set.wet, set, x, y, 1, 1, sway)
    if (wash > 0) {
      // El golpe del agua en el borde de la pieza
      for (let i = 0; i < 5; i++) softDot(ctx, right.x + Math.sin(now * 31 + i * 2.3) * L.bw * 0.009, top + set.h * 0.04 + Math.cos(now * 27 + i) * 2, L.bw * 0.0075, '250,253,255', 0.5, 0.15)
      if (rand() < 0.8) spawn('drop', right.x, top + set.h * 0.05, 1, set.w * 0.12)
      if (rand() < 0.5) spawn('drop', x, y + set.oy + set.h * 0.46, 1, set.w * 0.5)
    }
    moveHand(gripOf(x, y, set))
  }

  /** Dónde agarra la mano izquierda: el borde izquierdo de la pieza, un poco abajo del medio. */
  const gripOf = (x, y, set, k = 1) => ({ x: x + (set.ox - set.w / 2) * k + L.bw * 0.016, y: y + (set.oy + set.h * 0.13) * k })
  function moveHand(to) {
    hand.x = to.x
    hand.y = to.y
  }
  function drawHand() {
    drawProp('mano_agarra', hand, MANO)
  }

  function drawActive() {
    const piece = currentPiece(game)
    if (!piece || piece.state === 'pila') {
      // Terminó: las manos se van por abajo
      const k = reduce ? 1 : 0.12
      if (!drawCarry()) moveHand({ x: hand.x, y: lerp(hand.y, L.bh * 1.25, k) })
      sponge.y = lerp(sponge.y, L.bh * 1.3, k)
      drawProp('espuma_borde', suds())
      drawHand()
      drawProp('mano_esponja', sponge, MANO)
      return
    }
    const v = view(piece.id)
    const set = pieceLayers(piece)
    if (piece.state === 'enjuague') {
      drawRinsing(piece, v, set)
      drawProp('espuma_borde', suds())
      drawHand()
      drawSponge(v, set, false, true)
      return
    }
    composeMix(piece, set)

    // La mano va hasta la pila, agarra la pieza y la trae a la espuma
    const left = P(LEFT)
    const from = spot(piece.id, 'pila')
    const age = viaje(v)
    const sale = ida(v)
    const inU = reduce ? 1 : clamp((age - sale) / BRING_TIME, 0, 1)
    const k = easeInOut(inU)
    const landing = (age - sale - BRING_TIME) / 0.24
    const sink = !reduce && !v.touched && landing > 0 && landing < 1 ? Math.sin(landing * Math.PI) * L.bh * 0.014 : 0
    const ready = piece.state === 'espumado'
    // Mientras se frota, la pieza cede apenas con la esponja
    const push = pointer.id !== null && !ready && !reduce ? clamp((pointer.x - left.x) / L.bw, -0.1, 0.1) : 0
    const nudge = now - v.nudgeAt < 0.3 && !reduce ? Math.sin((now - v.nudgeAt) * 60) * 0.05 : 0
    const x = lerp(from.x, left.x, k) + v.dragX
    const y = lerp(from.y, left.y, k) - Math.sin(inU * Math.PI) * L.bh * 0.1 + sink - Math.min(1, v.dragX / (L.bw * 0.08)) * L.bh * 0.02
    const sc = lerp(0.8, 1, k)
    const rot = nudge + push * 0.35 + lerp(-0.12, 0, k)
    const grip = gripOf(x, y, set, sc)
    if (!reduce && age < sale) {
      const a = easeInOut(1 - (sale - age) / GRAB_TIME)
      const suelta = drawCarry()
      if (suelta) v.hand = { x: hand.x, y: hand.y }
      const desde = v.hand || handRest()
      if (!suelta) moveHand({ x: lerp(desde.x, grip.x, a), y: lerp(desde.y, grip.y, a) })
    } else {
      for (const layer of [set.foam, set.mix]) drawAt(layer, set, x, y, sc, sc, rot)
      moveHand(grip)
    }
    drawProp('espuma_borde', suds())
    drawHand()
    drawSponge(v, set, ready, false)
  }

  /** La espuma de adelante sube y baja apenas, como agua que se mueve. */
  const suds = () => ({ x: L.bw * 0.38, y: L.bh * (0.858 + (reduce ? 0 : Math.sin(now * 1.7) * 0.0022)) })

  /** La mano derecha con la esponja: sigue al dedo, y si no hay nada que frotar espera al costado. */
  function drawSponge(v, set, ready, rinsing) {
    let target = spongeRest()
    const burst = now - sponge.burstAt
    if (ready || rinsing) {
      // Se corre y deja libre el camino a la canilla
      target = { x: L.bw * 0.4, y: L.bh * 0.93 }
    } else if (burst < 0.24) {
      const w = reduce ? 0 : Math.sin(burst * 70) * set.w * 0.12
      target = { x: sponge.bx + w, y: sponge.by + w * 0.35 }
    } else if (pointer.id !== null || pointer.inside) {
      target = {
        x: clamp(pointer.x, .263 * L.bw, .492 * L.bw),
        y: clamp(pointer.y, .575 * L.bh, .86 * L.bh),
      }
    } else if (!v.touched && viaje(v) > ida(v) + BRING_TIME && !reduce) {
      // Invitación: la mano muestra el gesto hasta que el jugador frota
      const left = P(LEFT)
      target = { x: left.x + L.bw * 0.02 + Math.sin(now * 3.4) * set.w * 0.26, y: left.y + Math.sin(now * 1.7) * set.h * 0.16 }
    }
    const follow = pointer.id !== null && !ready && !rinsing || reduce ? 0.8 : 0.24
    sponge.x += (target.x - sponge.x) * follow
    sponge.y += (target.y - sponge.y) * follow
    if (spriteReady('mano_esponja')) {
      drawProp('mano_esponja', { x: sponge.x, y: sponge.y + L.bh * 0.022 }, MANO)
      return
    }
    const size = L.bw * 0.08
    ctx.save()
    ctx.translate(sponge.x - size / 2, sponge.y - size / 2)
    drawFicha(ctx, size, '🧽', '')
    ctx.restore()
  }

  function drawParticles() {
    for (const p of particles) {
      const k = clamp(p.life / p.max, 0, 1)
      if (p.kind === 'star') {
        sparkle(p.x, p.y, p.r * 1.5, p.r * 0.32, p.spin + p.life * 5, `rgba(255,214,84,${k})`)
      } else if (p.kind === 'bubble') {
        // Crece al nacer y revienta con un último estirón
        const r = p.r * (k > 0.85 ? (1 - k) / 0.15 : k < 0.08 ? 1.25 : 1)
        ctx.globalAlpha = k < 0.08 ? k / 0.08 : 1
        ctx.drawImage(bubbles[p.skin], p.x - r, p.y - r, r * 2, r * 2)
        ctx.globalAlpha = 1
      } else {
        ctx.fillStyle = `rgba(236,246,250,${k * 0.8})`
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, TAU)
        ctx.fill()
      }
    }
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, L.bw, L.bh)
    if (game) {
      drawVisita()
      drawPile()
      drawRack()
      drawActive()
    }
    drawParticles()
  }

  // ---------- Loop ----------
  function tick(ts) {
    raf = win.requestAnimationFrame(tick)
    const dt = lastTs === null ? 0.016 : clamp((ts - lastTs) / 1000, 0, 0.05)
    lastTs = ts
    if (paused || pausa.activa || mode === 'intro' || mode === 'done') return
    now += dt
    trauma = Math.max(0, trauma - dt * 2.4)
    for (let i = popList.length - 1; i >= 0; i--) {
      if (now >= popList[i].until) popList.splice(i, 1)[0].node.remove()
    }
    // El hit-stop frena el juego, no las partículas ni la cámara
    const slow = hitstop > 0 ? 0.08 : 1
    hitstop = Math.max(0, hitstop - dt)
    if (mode === 'play') {
      step(game, dt * slow)
      flush()
    } else if (mode === 'ending' && now - endAt >= 1.6) showSummary(game.result)
    // Burbujas que suben solas de la bacha para que la escena respire
    if (!reduce && rand() < dt * 0.9) spawn('bubble', L.bw * LEFT.nx, L.bh * 0.8, 1, L.bw * 0.16)

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]
      p.life -= dt
      if (p.life <= 0) {
        particles.splice(i, 1)
        continue
      }
      if (p.kind === 'bubble') {
        p.vx += Math.sin(now * 3 + p.spin) * 30 * dt
        p.vy *= 1 - 0.6 * dt
      } else p.vy += (p.kind === 'drop' ? 620 : 240) * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
    }
    syncDom()
    draw()
  }

  showIntro()
  syncDom()
  draw()
  raf = win.requestAnimationFrame(tick)

  return {
    destroy() {
      if (destroyed) return
      destroyed = true
      resetPointer()
      ac.abort()
      ro?.disconnect()
      win.cancelAnimationFrame(raf)
      layers.clear()
      root.remove()
    },
  }
}
