/**
 * Cap. 6 · 15:30 · «¿Quién lava los platos?» — vista AAA.
 *
 * Escenario 16:9 clavado al píxel sobre `cap6-bacha.webp`: se frota de verdad
 * en la bacha izquierda, se enjuaga bajo el chorro en la derecha y cada pieza
 * vuela limpia al escurridor. La mugre que se ve es la misma grilla que puntúa
 * en ./cap6-reglas.mjs, usada como máscara entre el sprite sucio y el limpio.
 *
 * Los props viven en `props/cap6/*.webp`. Mientras una lámina no esté en disco,
 * su pieza se muestra como ficha crema con borde chocolate; al agregarla
 * aparece sola, sin tocar este archivo.
 *
 * Contrato: mountChapter({ container, audio, cast, context, onResult, onFinish, onExit }) → { destroy() }
 */
import {
  LAVADO,
  PIEZAS,
  FACU,
  createLavado,
  step,
  scrub,
  burstScrub,
  rinse,
  llamar,
  cleanRatio,
  currentPiece,
  timeRemaining,
  drainEvents,
  toFinishPayload,
} from './cap6-reglas.mjs'
import { prefersReducedMotion } from './contrato.mjs'
import { getBackdrop } from './fondos.mjs'
import { createPausa } from './pausa.mjs'
import { createFeel } from './feel.mjs'
import { ANIMA_CSS, crearAnimas } from './anima.mjs'

const FONT_LILITA = new URL('../vendor/lilita-one-latin-400-normal.woff2', import.meta.url).href
const FONT_NUNI = new URL('../vendor/nunito-latin-900-normal.woff2', import.meta.url).href
const BACKDROP_URL = new URL(`../${getBackdrop('cap6')}`, import.meta.url).href
const propUrl = (name) => new URL(`./props/cap6/${name}.webp`, import.meta.url).href

const ICON_BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const ICON_SOUND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 9h4l5-4v14l-5-4h-4z" fill="currentColor"/><path d="M16 8.5a5 5 0 010 7M18.8 6a8.6 8.6 0 010 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
const ICON_MUTED = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 9h4l5-4v14l-5-4h-4z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>'

// Anclas normalizadas sobre el lienzo 16:9 exacto de cap6-bacha.webp. Las bachas
// están centradas en ny 0.74; la pieza es más alta que la bacha, así que su centro
// sube un poco para que la base quede hundida en la espuma y no sobre la mesada.
const LEFT = Object.freeze({ nx: 0.38, ny: 0.715 })
const RIGHT = Object.freeze({ nx: 0.62, ny: 0.715 })
// El ancla pactada de la canilla es (0.49, 0.53); la boca del pico, de donde
// sale el agua en la lámina, está apenas a la izquierda.
const SPOUT = Object.freeze({ nx: 0.461, ny: 0.537 })
const PILE = Object.freeze([
  Object.freeze({ nx: 0.205, ny: 0.8, rot: 0.1 }),
  Object.freeze({ nx: 0.115, ny: 0.83, rot: -0.12 }),
  Object.freeze({ nx: 0.17, ny: 0.7, rot: -0.06 }),
  Object.freeze({ nx: 0.075, ny: 0.71, rot: 0.08 }),
])
const RACK = Object.freeze([
  Object.freeze({ nx: 0.757, ny: 0.6, rot: -0.08 }),
  Object.freeze({ nx: 0.818, ny: 0.585, rot: 0.05 }),
  Object.freeze({ nx: 0.768, ny: 0.7, rot: 0.06 }),
  Object.freeze({ nx: 0.825, ny: 0.69, rot: -0.05 }),
  Object.freeze({ nx: 0.785, ny: 0.8, rot: -0.03 }),
])
// Facu, parado del lado de acá de la mesada: lo que mide y dónde seca. Se escapa hacia la derecha.
const FACU_CAJA = Object.freeze({ nx: 0.91, top: 0.36, alto: 0.72 })
const FACU_GESTO = Object.freeze({
  seca: 'facu-seca', excusa: 'facu-seca', escapa: 'facu-escapa', pillado: 'facu-pillado',
  ofendido: 'facu-pillado', afuera: 'facu-escapa', vuelve: 'facu-escapa',
})

const PROPS = Object.freeze({
  plato: Object.freeze({ dirty: 'plato_sucio', clean: 'plato_limpio', icon: '🍽️', label: 'Plato' }),
  fuente: Object.freeze({ dirty: 'fuente_sucia', clean: 'fuente_limpia', icon: '🥗', label: 'Fuente' }),
  vaso: Object.freeze({ dirty: 'vaso_sucio', clean: 'vaso_limpio', icon: '🥃', label: 'Vaso' }),
  tabla: Object.freeze({ dirty: 'tabla_sucia', clean: 'tabla_limpia', icon: '🥩', label: 'Tabla' }),
})
const SPONGE = 'esponja_espuma'

// Manchas blandas sobre la pieza sucia. `always` distingue a los dos platos, que comparten lámina.
const STAINS = Object.freeze({
  'plato-chimi': Object.freeze({ colors: ['74,112,38', '122,146,52', '150,48,28'], count: 26, size: 0.085, always: true }),
  'plato-graso': Object.freeze({ colors: ['206,138,44', '168,96,30'], count: 11, size: 0.2, always: true }),
  fuente: Object.freeze({ colors: ['104,138,52', '190,70,40', '176,188,96'], count: 18, size: 0.12, always: false }),
  vaso: Object.freeze({ colors: ['58,28,18', '96,52,30'], count: 12, size: 0.17, always: false }),
  tabla: Object.freeze({ colors: ['112,30,18', '146,66,28', '64,30,16'], count: 22, size: 0.14, always: false }),
})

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
.c6-vignette{position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(34,18,8,.56) 0%,rgba(34,18,8,0) 21%,rgba(28,14,6,0) 82%,rgba(28,14,6,.4) 100%)}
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

.c6-cast-card{position:absolute;z-index:6;display:flex;align-items:center;gap:8px;padding:4px 11px 4px 4px;border-radius:99px;background:rgba(32,19,14,.84);border:2.5px solid #ffd44388;box-shadow:0 6px 16px rgba(0,0,0,.45);pointer-events:none;transform-origin:0 50%;transition:transform .24s cubic-bezier(.22,1.3,.36,1),opacity .2s,border-color .2s;max-width:min(290px,30vw)}
.c6-cast-card.is-right{flex-direction:row-reverse;padding:4px 4px 4px 11px;text-align:right;transform-origin:100% 50%}
.c6-cast-card.is-quiet{display:none}
.c6-cast-card.is-speaking{opacity:1;border-color:#ffd443;animation:c6speak .21s ease-out;z-index:7}
@keyframes c6speak{from{opacity:.4;transform:translateY(-5px)}to{opacity:1;transform:none}}
.c6-cast-card.is-alert{border-color:#ff724c;background:rgba(122,30,16,.92)}
.c6-avatar{width:clamp(40px,6.8vh,54px);height:clamp(40px,6.8vh,54px);border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff 0%,#f5dfb0 100%);border:2.5px solid #fff4d2;overflow:hidden;flex:none;display:grid;place-items:center;box-shadow:0 3px 8px #0006}
.c6-avatar img{width:92%;height:92%;object-fit:contain;display:block}
.c6-cast-copy{min-width:0;line-height:1.15}
.c6-cast-name{display:block;font:400 max(12px,.76em)/1 Lilita,sans-serif;color:#ffd443;letter-spacing:.02em}
.c6-cast-line{display:block;font-size:max(12px,.76em);overflow-wrap:break-word}
.c6-cepi,.c6-lale{left:max(12px,env(safe-area-inset-left))}
.c6-facu,.c6-zelois{right:max(12px,env(safe-area-inset-right))}
.c6-cast-card{top:72px}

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

.c6-facu-actor{position:absolute;z-index:6;pointer-events:none;will-change:transform;filter:drop-shadow(0 6px 7px #2a100866)}
.c6-facu-actor.is-back .anima{transform:scaleX(-1)}
.c6-facu-zone{z-index:8}
.c6-facu-tag{z-index:9;background:linear-gradient(180deg,#ffe46b,#ffc933);border-color:#49281f;color:#49281f;white-space:nowrap;animation:c6tag .32s ease-in-out infinite alternate}

.c6-pops{position:absolute;inset:0;z-index:9;pointer-events:none}
.c6-pop,.c6-banner{
  position:absolute;left:50%;top:31%;transform:translate(-50%,-50%);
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
.c6-hero{position:relative;height:clamp(116px,40vh,270px);width:clamp(84px,24vh,170px);filter:drop-shadow(0 8px 12px #0003)}
.c6-card h2{font:400 clamp(22px,5vh,38px)/1.05 Lilita,sans-serif;margin:0 0 .18em;color:#803e26}
.c6-card p{margin:.24em 0;font-size:.9em}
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
  .c6-cast-card{top:63px}
  .c6-cast-card{padding:2px 9px 2px 2px;gap:6px;max-width:min(236px,29vw)}
  .c6-cast-card.is-right{padding:2px 2px 2px 9px}
  .c6-avatar{width:34px;height:34px}
  .c6-cast-name,.c6-cast-line{font-size:12px}
  .c6-meter{gap:2px}
  .c6-meter-label{font-size:13px}
  .c6-meter-bar{height:12px;border-width:2px}
  .c6-pill{font-size:12px}
  .c6-rinse-tag,.c6-facu-tag{font-size:14px}
  .c6-overlay{padding:52px 12px 58px}
}
@media (prefers-reduced-motion:reduce){
  .c6 *{animation:none!important;transition:none!important}
}
.c6--rm .c6-pop,.c6--rm .c6-banner{animation-name:c6fade}
.c6--rm .c6-card,.c6--rm .c6-stars .on,.c6--rm .c6-clock.is-low,.c6--rm .c6-rinse-tag,.c6--rm .c6-facu-tag{animation:none}
.c6--rm .c6-cast-card,.c6--rm .c6-btn,.c6--rm .c6-meter-fill{transition:none}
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
const ENTER_TIME = 0.42
const FLY_TIME = 0.6
const SPLASH_EVERY = 0.105
const SMALL = 0.44 // escala de las piezas apoyadas en la mesada

export function mountChapter({ container, audio, cast, onResult, onFinish, onExit, seed } = {}) {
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
  for (const p of Object.values(PROPS)) {
    loadProp(p.dirty)
    loadProp(p.clean)
  }
  loadProp(SPONGE)
  const spriteReady = (name) => sprites.get(name).status === 'ready'
  const pairReady = (prop) => spriteReady(PROPS[prop].dirty) && spriteReady(PROPS[prop].clean)

  // ---------- Construcción DOM ----------
  const root = el('div', `c6${reduce ? ' c6--rm' : ''}`, { role: 'region', 'aria-label': 'Capítulo 6: ¿Quién lava los platos?' })
  const stage = el('div', 'c6-stage')
  const board = el('div', 'c6-board')
  const canvas = el('canvas', 'c6-canvas', { 'aria-hidden': 'true' })
  const ctx = canvas.getContext('2d')

  function makeCastCard(id, right, defaultLine) {
    const card = el('div', `c6-cast-card c6-${id}${right ? ' is-right' : ''} is-quiet`, { 'aria-hidden': 'true' })
    const av = el('div', 'c6-avatar')
    av.append(makeImg(cast.portrait(id)))
    const copy = el('div', 'c6-cast-copy')
    const lineEl = el('span', 'c6-cast-line', { text: defaultLine })
    copy.append(el('span', 'c6-cast-name', { text: NAMES[id] }), lineEl)
    card.append(av, copy)
    return { card, lineEl, defaultLine, until: 0 }
  }
  const cards = {
    cepi: makeCastCard('cepi', false, 'Manos a la bacha'),
    lale: makeCastCard('lale', false, 'Repasador en mano'),
    facu: makeCastCard('facu', true, 'Trayendo los platos'),
    zelois: makeCastCard('zelois', true, 'De sobremesa'),
  }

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
  const facuZone = el('button', 'c6-zone c6-facu-zone', { type: 'button', 'data-act': 'facu', 'aria-label': 'Llamar a Facu: tocalo, o apretá F' })
  const facuTag = el('div', 'c6-pill c6-facu-tag', { 'aria-hidden': 'true' })
  const facuBox = el('div', 'c6-facu-actor', { 'aria-hidden': 'true' })

  const hud = el('div', 'c6-hud')
  const backBtn = el('button', 'c6-btn c6-icon', { type: 'button', 'data-act': 'back', 'aria-label': 'Volver al mapa del sábado', html: ICON_BACK })
  const clock = el('div', 'c6-clock', { 'aria-hidden': 'true' })
  const muteBtn = el('button', 'c6-btn c6-icon', { type: 'button', 'data-act': 'mute' })
  const title = el('div', 'c6-title', { html: '<small>15:30</small>¿Quién lava los platos?' })

  const overlay = el('div', 'c6-overlay')
  const live = el('div', 'c6-sr', { 'aria-live': 'polite' })

  board.append(makeImg(BACKDROP_URL, '', 'c6-bg'), el('div', 'c6-vignette'), canvas, scrubZone, rinseZone, meter, pileTag, rinseTag, facuBox, facuZone, facuTag, pops)
  stage.append(board, ...Object.values(cards).map((c) => c.card))
  root.append(el('style', '', { text: ANIMA_CSS + CSS }), el('div', 'c6-ambient', { 'aria-hidden': 'true' }), stage, hud, overlay, live)
  const pausa = createPausa({
    root, audio, signal, claseBoton: 'c6-btn c6-icon', retrato: cast.portrait('cepi'),
    ayuda: 'Frotá la pieza hasta que haga espuma y enjuagala en la otra bacha. Si Facu se escapa, tocalo.',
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
  // Temblor sobre la escena completa, destello sobre el cuadro 16:9.
  const feel = createFeel({ win, shakeTarget: stage, flashHost: board, reduce })
  let nextSplash = 0
  let facuDonde = 0
  let vioEscapar = false
  let L = null
  let dpr = 1
  const views = new Map() // id → marcas de tiempo de cada pieza
  const particles = []
  const popList = []
  const pointer = { id: null, x: 0, y: 0, lx: 0, ly: 0, travel: 0, inside: false }
  const sponge = { x: 0, y: 0, burstAt: -9, bx: 0, by: 0 }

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
  const spongeRest = () => ({ x: L.bw * 0.465, y: L.bh * 0.66 })
  function layout() {
    resetPointer()
    const r = container.getBoundingClientRect()
    const W = Math.max(320, Math.round(r.width || win.innerWidth))
    const H = Math.max(260, Math.round(r.height || win.innerHeight))
    dpr = Math.min(2, win.devicePixelRatio || 1)
    const bw = Math.round(Math.min(W, (H * 16) / 9))
    const bh = Math.round(Math.min(H, (W * 9) / 16))
    L = { bw, bh, boxW: bw * 0.22, boxH: bh * 0.29 }
    place(board, (W - bw) / 2, (H - bh) / 2, bw, bh)
    canvas.width = Math.round(bw * dpr)
    canvas.height = Math.round(bh * dpr)
    layers.clear()

    place(scrubZone, bw * 0.255, bh * 0.555, bw * 0.24, bh * 0.34)
    // El cartel «Tocá para enjuagar» también tiene que responder al dedo.
    place(rinseZone, bw * 0.505, bh * 0.58, bw * 0.24, bh * 0.41)
    place(meter, bw * 0.26, bh * 0.9, bw * 0.24, bh * 0.085)
    place(pileTag, bw * 0.14, bh * 0.94)
    place(rinseTag, bw * 0.62, bh * 0.935)
    const alto = bh * FACU_CAJA.alto
    place(facuBox, bw * FACU_CAJA.nx - alto * 0.19, bh * FACU_CAJA.top, alto * 0.38, alto)
    place(facuZone, bw * 0.85, bh * 0.34, bw * 0.145, bh * 0.5)
    place(facuTag, bw * 0.895, bh * 0.335)
    Object.assign(sponge, spongeRest())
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

  /** Ensucia solo los píxeles ya dibujados (source-atop), repartido sobre el cuerpo de la pieza. */
  function drawStains(g, w, h, stain, film) {
    g.save()
    g.globalCompositeOperation = 'source-atop'
    if (film) {
      g.fillStyle = 'rgba(104,66,28,.3)'
      g.fillRect(0, 0, w, h)
    }
    for (let i = 0; i < stain.count; i++) {
      // Espiral áurea: reparte las manchas parejo y siempre igual
      const a = i * 2.39996
      const d = Math.sqrt((i + 0.5) / stain.count) * 0.4
      const r = Math.min(w, h) * stain.size * (0.65 + ((i * 37) % 10) * 0.075)
      softDot(g, w * (0.5 + Math.cos(a) * d), h * (0.5 + Math.sin(a) * d), r, stain.colors[i % stain.colors.length], 0.85)
    }
    g.restore()
  }

  function drawFoam(g, w, h) {
    g.save()
    g.globalCompositeOperation = 'source-atop'
    g.fillStyle = 'rgba(151,222,244,.34)'
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 60; i++) {
      const x = rand() * w, y = rand() * h
      const r = Math.min(w, h) * (.028 + rand() * .078)
      softDot(g, x, y, r, '239,251,255', .72)
      if (i % 2) g.drawImage(bubbles[i % 3], x - r, y - r, r * 2, r * 2)
    }
    g.restore()
  }

  /** Capas limpia / sucia / espuma más el lienzo donde se combinan con la máscara de mugre. */
  function pieceLayers(piece) {
    if (layers.has(piece.id)) return layers.get(piece.id)
    const art = PROPS[piece.prop]
    const ready = pairReady(piece.prop)
    let w = Math.min(L.boxW, L.boxH)
    let h = w
    // Ambos WebP del plato de 224 px llegan cortados por la derecha.
    // Completar los 15 px del borde con el labio opuesto, sin estirar el dibujo.
    const trim = (im) => piece.prop === 'plato' && im.naturalWidth === 224 ? 15 : 0
    if (ready) {
      const im = sprites.get(art.dirty).img
      const sourceW = im.naturalWidth + trim(im)
      const k = Math.min(L.boxW / sourceW, L.boxH / im.naturalHeight)
      w = sourceW * k
      h = im.naturalHeight * k
    }
    const pw = w * dpr
    const ph = h * dpr
    const make = (paint) => {
      const c = makeCanvas(pw, ph)
      paint(c.getContext('2d'))
      return c
    }
    const base = (g, name) => {
      if (!ready) return drawFicha(g, pw, art.icon, art.label)
      const im = sprites.get(name).img
      const missing = trim(im)
      const scale = pw / (im.naturalWidth + missing)
      if (missing) {
        g.save()
        g.translate(pw, 0)
        g.scale(-1, 1)
        g.drawImage(im, 0, 0, missing + 2, im.naturalHeight, 0, 0, (missing + 2) * scale, ph)
        g.restore()
      }
      g.drawImage(im, 0, 0, im.naturalWidth * scale, ph)
    }
    const stain = STAINS[piece.id]
    const set = {
      w,
      h,
      rev: -1,
      clean: make((g) => base(g, art.clean)),
      dirty: make((g) => {
        base(g, art.dirty)
        if (!ready || stain.always) drawStains(g, pw, ph, stain, !ready)
        // En la ficha el ícono y el nombre se leen a través de la mugre
        if (!ready) drawFichaFace(g, pw, art.icon, art.label, 0.62)
      }),
      foam: make((g) => {
        base(g, art.clean)
        drawFoam(g, pw, ph)
      }),
      mix: makeCanvas(pw, ph),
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
  // Capa común (saga/feel.mjs): respeta los ajustes de temblor, destellos y vibración.
  function addTrauma(amount) {
    feel.addTrauma(amount)
    feel.haptic(amount >= 0.4 ? 'medium' : 'small')
  }
  function hitStop(sec) {
    feel.hitStop(sec)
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
        r: { bubble: 6 + rand() * 17, drop: 2 + rand() * 3, star: 5 + rand() * 7 }[kind] * unit,
        spin: rand() * TAU,
        skin: Math.floor(rand() * 3),
      })
    }
  }

  function say(who, text) {
    live.textContent = `${NAMES[who]}: ${text}`
    // Sólo un interlocutor por lado, incluso al encadenar piezas rápido.
    const sameSide = ['cepi', 'lale'].includes(who) ? ['cepi', 'lale'] : ['facu', 'zelois']
    for (const id of sameSide) if (id !== who) hush(cards[id])
    const c = cards[who]
    c.lineEl.textContent = `«${text}»`
    c.until = now + 2.4 + text.length * 0.032
    c.card.classList.remove('is-quiet')
    c.card.classList.add('is-speaking')
    c.card.classList.toggle('is-alert', /mugre/.test(text))
  }
  function hush(c) {
    c.until = 0
    c.lineEl.textContent = c.defaultLine
    c.card.classList.remove('is-speaking', 'is-alert')
    c.card.classList.add('is-quiet')
  }

  // ---------- Eventos de las reglas ----------
  function view(id) {
    if (!views.has(id)) views.set(id, { inAt: -9, rinseAt: -9, rinseFrom: null, cleanAt: -9, landed: false, nudgeAt: -9, touched: false, dragX: 0 })
    return views.get(id)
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
          if (e.boss) {
            banner('¡La tabla del asado!')
            addTrauma(0.3)
            sfx('kick')
          } else sfx('pick')
          break
        case 'scrub':
        case 'burst': {
          v.touched = true
          const set = pieceLayers(game.pieces.find((p) => p.id === e.id))
          const x = left.x + (clamp(e.x, -1, 1) * set.w) / 2
          const y = left.y + (clamp(e.y, -1, 1) * set.h) / 2
          if (e.type === 'burst') Object.assign(sponge, { burstAt: now, bx: x, by: y })
          if (rand() < e.removed * .13) spawn('bubble', x, y, e.type === 'burst' ? 4 : 1, L.bw * 0.07)
          scrubSound(e.removed)
          break
        }
        case 'ready':
          pop('¡Espumado!', 'good')
          live.textContent = 'Pieza espumada: ahora al chorro, en la bacha derecha'
          spawn('bubble', left.x, left.y, 16, L.boxW * 0.8)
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
          // Pieza limpia: acierto medio; la tabla del asado es el remate grande.
          feel.feedback(e.boss ? 'large' : 'medium', e.boss ? { stop: 0.1, flash: 0.22 } : { trauma: 0.28, stop: 0.045 })
          spawn('star', right.x, right.y, e.boss ? 34 : 14, L.boxW * 0.6)
          pop(e.boss ? '¡Brilla la tabla!' : '¡Impecable!', 'good')
          if (e.boss) sfx('fanfare', 3)
          break
        case 'facu':
          if (e.estado === 'excusa' || e.estado === 'escapa') sfx(e.estado === 'escapa' ? 'whistle' : 'ui', false)
          break
        case 'pillado':
          vioEscapar = true
          pop('¡Te vi, Facu!', 'good')
          feel.feedback('small', { haptic: true })
          sfx('pick')
          break
        case 'ofendido':
          pop('¡Si estaba secando!', 'bad')
          sfx('ui', false)
          break
        case 'seco': {
          const i = game.pieces.findIndex((p) => p.id === e.id)
          const a = P(RACK[i])
          spawn('star', a.x, a.y, 8, 26)
          sfx(typeof audio?.shine === 'function' ? 'shine' : 'pick')
          break
        }
        case 'finish':
          onResult?.(toFinishPayload(e.result))
          mode = 'ending'
          endAt = now
          resetPointer()
          feel.feedback(e.result.flags.cocinaImpecable ? 'large' : 'medium', { stop: 0, flash: e.result.flags.cocinaImpecable ? 0.2 : false })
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
  const animas = crearAnimas({ doc, base: new URL('./animas', import.meta.url).href, reducido: reduce })
  let cepi = null
  const facu = animas.actor({ clave: 'facu-seca', estatico: cast.pose('facu'), alt: '' })
  animas.precargar(['facu-escapa', 'facu-pillado'])
  facuBox.append(facu.node)
  /** Facu en escena: seca, larga la excusa, se va en puntas de pie y vuelve por donde se fue. */
  function drawFacu() {
    const enJuego = Boolean(game) && (mode === 'play' || mode === 'ending')
    const f = game?.facu
    facuBox.hidden = !enJuego || f.estado === 'afuera'
    facuZone.hidden = mode !== 'play'
    const sale = L.bw * 0.21
    const u = enJuego ? clamp(f.t / (f.estado === 'escapa' ? FACU.escapar : FACU.volver), 0, 1) : 0
    if (!enJuego) return void (facuTag.hidden = true)
    facu.poner(FACU_GESTO[f.estado])
    if (f.estado === 'escapa') facuDonde = sale * u ** 1.8 // arranca despacito: hay tiempo de verlo
    else if (f.estado === 'vuelve') facuDonde = sale * (1 - easeOut(u))
    else if (f.estado === 'afuera') facuDonde = sale
    else facuDonde += (0 - facuDonde) * 0.18
    facuBox.classList.toggle('is-back', f.estado === 'vuelve')
    facuBox.style.transform = `translateX(${facuDonde.toFixed(1)}px)`
    facuTag.hidden = mode !== 'play' || (f.estado !== 'escapa' && f.estado !== 'afuera')
    if (!facuTag.hidden) setText(facuTag, f.estado === 'afuera' ? '¡Facu, vení!' : vioEscapar ? '¡Se raja!' : '¡Se raja! Tocalo')
  }
  function showCard([clave, estatico], nodes) {
    cepi?.soltar()
    cepi = animas.actor({ clave, estatico, alt: 'Cepi' })
    const hero = el('div', 'c6-hero')
    hero.append(cepi.node)
    const card = el('div', 'c6-card', { role: 'dialog', 'aria-modal': 'true' })
    const body = el('div')
    body.append(...nodes)
    card.append(hero, body)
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
      el('li', '', { text: touch ? 'Con espuma, arrastrala a la derecha o tocá la otra bacha.' : 'Cuando haga espuma, enjuagá a la derecha o con Enter.' }),
      el('li', '', { text: touch ? 'Facu seca. Si se escapa, ¡tocalo! Si está secando, dejalo.' : 'Facu seca. Si se escapa, tocalo o apretá F. Si está secando, dejalo.' }),
    )
    const start = button('start', '¡A la bacha!', true, startPlay)
    showCard(['cepi-lava', cast.pose('cepi', 'action')], [
      el('div', 'c6-kicker', { text: 'CAPÍTULO 6 · 15:30 · SOBREMESA' }),
      el('h2', '', { text: '¿Quién lava los platos?' }),
      el('p', '', { text: 'Cepi lava, Facu seca... si no se raja. Cinco piezas en 40 segundos.' }),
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
    const { fugas, secas } = res.stats
    const facts = [`${piezasLavadas}/${PIEZAS.length} lavadas`, `${secas}/${PIEZAS.length - 1} secas`, tablaBrillante ? 'Tabla brillante' : 'Tabla en remojo', `${res.elapsed.toFixed(1).replace('.', ',')} s`]
    if (fugas) facts.push(fugas === 1 ? 'Facu se rajó una vez' : `Facu se rajó ${fugas} veces`)
    if (res.stats.apurados) facts.push(`Enjuagues apurados: ${res.stats.apurados}`)
    const chips = el('div')
    chips.append(...facts.map((text) => el('span', 'c6-chip', { text })))
    const note = res.stars === 3
      ? 'La cocina quedó mejor que antes del asado. Ya pueden sacar la postal.'
      : cocinaImpecable
        ? fugas ? 'Todo limpio, pero Facu se te escapó. Miralo cuando pone excusas.' : 'Todo limpio. Un poco más rápido y son 3 estrellas.'
        : 'Lo que falta queda en remojo. Frotá toda la pieza, no solo el medio.'
    const seguir = button('seguir', '¡Seguir!', true, () => {
      if (reported) return
      reported = true
      sfx('ui', true)
      onFinish?.(toFinishPayload(res))
    })
    showCard(res.stars >= 2 ? ['cepi-festeja', cast.pose('cepi', 'celebrate')] : ['cepi-lava', cast.pose('cepi', 'action')], [
      el('div', 'c6-kicker', { text: cocinaImpecable ? '¡BACHA VACÍA!' : 'SE TERMINÓ EL TIEMPO' }),
      el('h2', '', { text: res.medal }),
      stars,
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
    game = createLavado({ seed: seed ?? 1 + Math.floor(Math.random() * 1e9) })
    facuDonde = 0
    facu.poner('facu-seca')
    mode = 'play'
    feel.reset()
    particles.length = 0
    layers.clear()
    views.clear()
    resetPointer()
    nextSplash = 0
    for (const p of popList.splice(0)) p.node.remove()
    Object.values(cards).forEach(hush)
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

  function doFacu() {
    if (!playing()) return
    llamar(game)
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
    const c = P(LEFT)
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

  facuZone.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return
    e.preventDefault()
    doFacu()
  }, { signal })
  facuZone.addEventListener('click', (e) => { if (!e.detail) doFacu() }, { signal })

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
    if (!playing() || (onButton && ![scrubZone, rinseZone, facuZone].includes(onButton))) return
    if (e.code === 'KeyF') {
      e.preventDefault()
      if (!e.repeat) doFacu()
    } else if (e.code === 'Space') {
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
      if (mode === 'play' && !piece) setText(live, 'Todo lavado: falta que Facu termine de secar')
      const mojadas = game.pieces.filter((p) => p.state === 'limpio' && !p.boss && !p.seca).length
      setText(rackTag, mode === 'play' && !piece && mojadas ? `Falta secar: ${mojadas}` : `Escurridor ${done}/${PIEZAS.length}`)
      const rem = Math.ceil(timeRemaining(game))
      setText(clock, `${rem} s`)
      clock.classList.toggle('is-low', mode === 'play' && rem <= 8)
    } else clock.textContent = `${LAVADO.duration} s`

    for (const c of Object.values(cards)) if (c.until && now >= c.until) hush(c)

  }

  // ---------- Dibujo ----------
  function shadow(x, y, w, h, alpha) {
    ctx.fillStyle = `rgba(52,26,10,${alpha})`
    ctx.beginPath()
    ctx.ellipse(x, y, w, h, 0, 0, TAU)
    ctx.fill()
  }
  function drawAt(layer, set, x, y, sx, sy, rot, alpha = 1) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(sx, sy)
    ctx.globalAlpha = alpha
    ctx.drawImage(layer, -set.w / 2, -set.h / 2, set.w, set.h)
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

  function drawPile() {
    const pending = game.pieces.filter((p) => p.state === 'pila')
    for (let i = pending.length - 1; i >= 0; i--) {
      const set = pieceLayers(pending[i])
      const a = P(PILE[i])
      shadow(a.x, a.y + set.h * SMALL * 0.46, set.w * SMALL * 0.46, set.h * SMALL * 0.13, 0.4)
      drawAt(set.dirty, set, a.x, a.y, SMALL, SMALL, PILE[i].rot)
    }
  }

  function drawRack() {
    game.pieces.forEach((piece, i) => {
      if (piece.state !== 'limpio') return
      const v = view(piece.id)
      const set = pieceLayers(piece)
      const to = P(RACK[i])
      const rackScale = i < 3 ? .36 : .4
      const u = reduce ? 1 : clamp((now - v.cleanAt) / FLY_TIME, 0, 1)
      if (u < 1) {
        // Anticipación (se agacha), arco parabólico y estela dorada
        const from = P(RIGHT)
        const dip = u < 0.16 ? Math.sin((u / 0.16) * Math.PI) * 0.12 : 0
        const k = easeInOut((u - 0.12) / 0.88)
        const x = lerp(from.x, to.x, k)
        const y = lerp(from.y, to.y, k) - Math.sin(k * Math.PI) * L.bh * 0.24
        const sc = lerp(1, rackScale, k)
        if (rand() < 0.55) spawn('star', x, y, 1, 10)
        drawAt(set.clean, set, x, y, sc * (1 + dip), sc * (1 - dip), lerp(0, RACK[i].rot, k) - Math.sin(k * Math.PI) * .14)
        return
      }
      if (!v.landed) {
        v.landed = true
        spawn('star', to.x, to.y, piece.boss ? 18 : 7, 30)
        sfx(typeof audio?.shine === 'function' ? 'shine' : 'pick')
      }
      const age = now - v.cleanAt - FLY_TIME
      const squash = age < 0.26 && !reduce ? Math.sin((age / 0.26) * Math.PI) * 0.16 : 0
      const h = set.h * rackScale
      shadow(to.x, to.y + h * 0.47, set.w * rackScale * 0.46, h * 0.12, 0.36)
      drawAt(set.clean, set, to.x, to.y + h * squash * 0.5, rackScale * (1 + squash), rackScale * (1 - squash), RACK[i].rot)
      const phase = (now * 0.5 + i * 0.37) % 1
      const glint = reduce ? 0.6 : Math.sin(clamp(phase / 0.35, 0, 1) * Math.PI)
      if (glint > 0.02) sparkle(to.x + set.w * 0.12, to.y - set.h * 0.13, set.w * 0.11 * glint, set.w * 0.016, phase * 0.8, `rgba(255,240,180,${0.9 * glint})`)
    })
  }

  /** Colchón de espuma delante de la pieza: la asienta dentro de la bacha. */
  function drawSuds(cx, cy, w) {
    for (let i = 0; i < 15; i++) {
      const t = i / 14 - 0.5
      const r = L.bw * (0.017 + ((i * 7) % 5) * 0.0032)
      const x = cx + t * w
      const y = cy + Math.cos(t * Math.PI) * L.bh * 0.012 + Math.sin(i * 2.4 + (reduce ? 0 : now * 1.4)) * 1.6
      softDot(ctx, x, y, r, '248,252,255', 0.92)
      if (i % 4 === 1) ctx.drawImage(bubbles[i % 3], x - r * 0.8, y - r * 1.5, r * 1.6, r * 1.6)
    }
  }

  function drawStream(power, hit) {
    const a = P(SPOUT)
    const unit = L.bw / 1280
    ctx.save()
    ctx.lineCap = 'round'
    const strand = (off, width, style) => {
      ctx.strokeStyle = style
      ctx.lineWidth = Math.max(0.5, width * unit * power)
      ctx.beginPath()
      ctx.moveTo(a.x + off * 0.4 * unit, a.y)
      ctx.bezierCurveTo(a.x + (10 + off) * unit, a.y + 58 * unit, hit.x - 64 * unit, hit.y - 66 * unit, hit.x + off * 1.6 * unit, hit.y)
      ctx.stroke()
    }
    const flow = reduce ? 0 : Math.sin(now * 38) * 1.5
    strand(0, 25, 'rgba(19,99,143,.63)')
    strand(0, 20, 'rgba(96,202,240,.88)')
    strand(0, 14, 'rgba(214,242,255,.72)')
    strand(-3 + flow, 4, 'rgba(255,255,255,.95)')
    strand(4 - flow, 2.5, 'rgba(255,255,255,.8)')
    ctx.restore()
  }

  function drawRinsing(piece, v, set) {
    const right = P(RIGHT)
    const u = clamp((now - v.rinseAt) / LAVADO.rinseTime, 0, 1)
    const move = reduce ? 1 : easeOut(u / 0.34)
    const x = lerp(v.rinseFrom.x, right.x, move)
    const y = lerp(v.rinseFrom.y, right.y, move) - Math.sin(move * Math.PI) * L.bh * 0.09
    const wash = clamp((u - .2) / .68, 0, 1)
    const wobble = reduce || wash <= 0 ? 0 : Math.sin(now * 46) * 0.012
    drawAt(set.clean, set, x, y, 1, 1, wobble)
    drawAt(set.foam, set, x, y, 1, 1, wobble, 1 - wash)
    if (wash > 0) {
      const hit = { x, y: y - set.h * .2 }
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      softDot(ctx, x, y, set.w * 0.8, '255,210,90', 0.28 * wash, 0.3)
      ctx.restore()
      drawStream(clamp(wash * 6, 0, 1) * clamp((1 - u) * 12, 0, 1), hit)
      if (rand() < 0.7) spawn('drop', hit.x, hit.y, 2, set.w * 0.3)
      if (rand() < 0.2) spawn('star', x, y, 1, set.w * 0.7)
    }
    drawSuds(right.x, right.y + set.h * 0.42, set.w * 0.8)
  }

  function drawActive() {
    const piece = currentPiece(game)
    if (!piece || piece.state === 'pila') return
    const v = view(piece.id)
    const set = pieceLayers(piece)
    composeMix(piece, set)
    if (piece.state === 'enjuague') {
      drawRinsing(piece, v, set)
      return
    }

    // Entra en arco desde la pila, con squash al caer en la bacha
    const left = P(LEFT)
    const from = P(PILE[0])
    const age = now - v.inAt
    const inU = reduce || v.touched ? 1 : clamp(age / ENTER_TIME, 0, 1)
    const k = easeInOut(inU)
    const landing = (age - ENTER_TIME) / 0.24
    const squash = !reduce && landing > 0 && landing < 1 ? Math.sin(landing * Math.PI) * 0.12 : 0
    const x = lerp(from.x, left.x, k) + v.dragX
    const y = lerp(from.y, left.y, k) - Math.sin(inU * Math.PI) * L.bh * 0.2
    const ready = piece.state === 'espumado'
    const sc = lerp(SMALL, 1, k) * (ready && !reduce ? 1 + Math.sin(now * 8) * 0.018 : 1)
    const nudge = now - v.nudgeAt < 0.3 && !reduce ? Math.sin((now - v.nudgeAt) * 60) * 0.06 : 0
    for (const layer of [set.foam, set.mix]) drawAt(layer, set, x, y, sc * (1 + squash), sc * (1 - squash), nudge)
    if (inU < 1) return
    drawSuds(left.x, left.y + set.h * 0.42, set.w * 0.8)
    if (ready) drawTarget(P(RIGHT))
    drawSponge(v, set, ready)
  }

  /** Anillos de telégrafo en la bacha derecha cuando la pieza ya se puede enjuagar. */
  function drawTarget(c) {
    ctx.save()
    ctx.strokeStyle = '#ffd443'
    ctx.lineWidth = L.bw * 0.005
    for (let i = 0; i < 2; i++) {
      const u = reduce ? 0.4 + i * 0.3 : (now * 0.9 + i * 0.5) % 1
      ctx.globalAlpha = (1 - u) * 0.9
      ctx.beginPath()
      ctx.ellipse(c.x, c.y, L.bw * (0.03 + u * 0.075), L.bh * (0.035 + u * 0.085), 0, 0, TAU)
      ctx.stroke()
    }
    ctx.restore()
  }

  function drawSponge(v, set, ready) {
    const size = L.bw * (pointer.id !== null ? .077 : .092)
    let target = spongeRest()
    let rot = -0.16
    const burst = now - sponge.burstAt
    if (ready) {
      target = { x: L.bw * .454, y: L.bh * .632 }
    } else if (burst < 0.24) {
      const w = reduce ? 0 : Math.sin(burst * 70) * set.w * 0.12
      target = { x: sponge.bx + w, y: sponge.by + w * 0.35 }
    } else if (pointer.id !== null || pointer.inside) {
      target = {
        x: clamp(pointer.x, .263 * L.bw, .492 * L.bw),
        y: clamp(pointer.y, .575 * L.bh, .835 * L.bh),
      }
    } else if (!v.touched && !ready && !reduce) {
      // Invitación: la esponja muestra el gesto hasta que el jugador frota
      const left = P(LEFT)
      target = { x: left.x + Math.sin(now * 3.4) * set.w * 0.3, y: left.y + Math.sin(now * 1.7) * set.h * 0.16 }
    }
    const follow = pointer.id !== null || reduce ? 1 : .36
    const dx = target.x - sponge.x
    sponge.x += dx * follow
    sponge.y += (target.y - sponge.y) * follow
    if (!reduce) rot += clamp(dx / L.bw, -0.1, 0.1) * 2.3
    ctx.save()
    ctx.translate(sponge.x, sponge.y)
    shadow(size * 0.04, size * 0.34, size * 0.42, size * 0.14, 0.32)
    ctx.rotate(rot)
    if (spriteReady(SPONGE)) {
      const { img } = sprites.get(SPONGE)
      const k = size / Math.max(img.naturalWidth, img.naturalHeight)
      ctx.drawImage(img, (-img.naturalWidth * k) / 2, (-img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k)
    } else {
      ctx.translate(-size * 0.42, -size * 0.42)
      drawFicha(ctx, size * 0.84, '🧽', '')
    }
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
        ctx.fillStyle = `rgba(222,245,255,${k * 0.9})`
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
      drawPile()
      drawRack()
      drawActive()
    }
    drawParticles()
  }

  // ---------- Loop ----------
  function tick(ts) {
    raf = win.requestAnimationFrame(tick)
    const dt = lastTs === null ? 0.016 : clamp((ts - lastTs) / 1000, 0, 0.5)
    lastTs = ts
    if (mode === 'intro' || mode === 'done') return animas.tick(paused ? 0 : dt)
    if (paused || pausa.activa) return
    now += dt
    for (let i = popList.length - 1; i >= 0; i--) {
      if (now >= popList[i].until) popList.splice(i, 1)[0].node.remove()
    }
    // La pausa de impacto frena el juego (y después devuelve el tiempo),
    // no las partículas ni el temblor.
    const gameDt = feel.advance(dt)
    if (mode === 'play') {
      step(game, gameDt)
      flush()
    } else if (mode === 'ending' && now - endAt >= 1.6) showSummary(game.result)
    // Burbujas que suben solas de la bacha para que la escena respire
    if (!reduce && rand() < dt * 1.6) spawn('bubble', L.bw * (rand() < 0.5 ? LEFT.nx : RIGHT.nx), L.bh * 0.76, 1, L.bw * 0.16)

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
    drawFacu()
    animas.tick(gameDt)
    draw()
  }

  showIntro()
  drawFacu()
  syncDom()
  draw()
  raf = win.requestAnimationFrame(tick)

  return {
    destroy() {
      if (destroyed) return
      destroyed = true
      feel.destroy()
      animas.destruir()
      resetPointer()
      ac.abort()
      ro?.disconnect()
      win.cancelAnimationFrame(raf)
      layers.clear()
      root.remove()
    },
  }
}
