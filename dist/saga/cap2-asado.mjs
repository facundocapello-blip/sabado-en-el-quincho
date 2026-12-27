/**
 * Cap. 2 · 11:45 · «Aplauso para el asador» — Vertical Slice AAA.
 *
 * Escenario 16:9 bloqueado al pixel sobre `cap2-parrilla.webp` (0 parrilla de Paint),
 * 4 cortes Pixar 3D en crudo/dorado apilándose sobre la tabla de madera real,
 * abanico criollo + pinzas de asador + Lois asomándose (`props/cap2/*.webp`),
 * brasas aditivas vivas, animaciones Disney (12 principios) + Game Feel por trauma
 * y tarjetas de reacción del elenco estilo Overcooked / Mario Party.
 *
 * Toda la lógica determinística vive en ./cap2-reglas.mjs.
 * Contrato: mountChapter({ container, audio, cast, context, onResult, onFinish, onExit }) → { destroy() }
 */
import {
  FIRE,
  CUTS,
  GRADE_LABEL,
  createAsado,
  step,
  tapFire,
  tapCut,
  tapLois,
  drainEvents,
  heatZone,
  phaseRemaining,
  toFinishPayload,
} from './cap2-reglas.mjs'
import { getBackdrop } from './fondos.mjs'
import { createPausa } from './pausa.mjs'
import { ASADOR_CSS, createAsador } from './cap2-asador.mjs'

const FONT_LILITA = new URL('../vendor/lilita-one-latin-400-normal.woff2', import.meta.url).href
const FONT_NUNI = new URL('../vendor/nunito-latin-900-normal.woff2', import.meta.url).href
const BACKDROP_URL = getBackdrop('cap2') ? new URL('./fondos/cap2-parrilla.webp', import.meta.url).href : ''
const propUrl = (name) => new URL(`./props/cap2/${name}.webp`, import.meta.url).href
const asadorUrl = (name) => propUrl(`asador/${name}`)

const ICON_BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const ICON_SOUND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 9h4l5-4v14l-5-4h-4z" fill="currentColor"/><path d="M16 8.5a5 5 0 010 7M18.8 6a8.6 8.6 0 010 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
const ICON_MUTED = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 9h4l5-4v14l-5-4h-4z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>'

// Coordenadas normalizadas sobre el lienzo 16:9 exacto de cap2-parrilla.webp.
// Los cortes se dibujaron en 3D parados en estos lugares (LUGARES en arte/garincito/cortes.py): si se mueven, se vuelven a dibujar.
const GRILL_SLOTS = Object.freeze([
  Object.freeze({ nx: 0.352, ny: 0.752, scale: 1, rot: 0 }), // Chorizo
  Object.freeze({ nx: 0.448, ny: 0.678, scale: 1, rot: 0 }), // Vacío
  Object.freeze({ nx: 0.546, ny: 0.752, scale: 1, rot: 0 }), // Tira de asado
  Object.freeze({ nx: 0.638, ny: 0.678, scale: 1, rot: 0 }), // Provoleta
])

// Posiciones de servido sobre la tabla de madera real a la izquierda de cap2-parrilla.webp
const BOARD_SLOTS = Object.freeze([
  Object.freeze({ nx: 0.072, ny: 0.730, rot: -0.04 }),
  Object.freeze({ nx: 0.150, ny: 0.727, rot: 0.03 }),
  Object.freeze({ nx: 0.054, ny: 0.778, rot: 0.03 }),
  Object.freeze({ nx: 0.137, ny: 0.776, rot: -0.03 }),
])

const CSS = `
@font-face{font-family:Lilita;src:url(${FONT_LILITA})}
@font-face{font-family:Nuni;src:url(${FONT_NUNI});font-weight:900}
.c2{position:absolute;inset:0;overflow:hidden;overflow:clip;background:#132f27;color:#fff4d2;font:900 clamp(14px,2.5vh,20px)/1.2 Nuni,sans-serif;-webkit-user-select:none;user-select:none;touch-action:manipulation;-webkit-tap-highlight-color:transparent;isolation:isolate}
.c2 *{box-sizing:border-box}
.c2 [hidden]{display:none!important}
.c2-ambient{position:absolute;inset:-24px;background:${BACKDROP_URL ? `url(${BACKDROP_URL}) center/cover no-repeat` : '#153d34'};filter:blur(20px) brightness(.58) saturate(1.15);transform:scale(1.06)}
.c2-stage{position:absolute;inset:0;will-change:transform}
.c2-board{position:absolute;overflow:hidden;box-shadow:0 0 60px #061410aa}
.c2-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;pointer-events:none}
${ASADOR_CSS}.c2-vignette{position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(14,34,26,.54) 0%,rgba(14,34,26,0) 19%,rgba(18,12,8,0) 80%,rgba(18,10,6,.46) 100%)}
.c2-canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2}

/* HUD superior limpio */
.c2-hud{position:absolute;z-index:10;left:0;right:0;top:0;display:flex;align-items:center;gap:10px;padding:max(10px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) 0 max(12px,env(safe-area-inset-left));pointer-events:none}
.c2-hud>*{pointer-events:auto}
.c2-btn{font:400 1em/1 Lilita,sans-serif;color:#49281f;background:#fff4d2;border:0;border-radius:14px;min-width:48px;min-height:48px;padding:0 .95em;box-shadow:0 .2em #8d482a,0 .32em .45em #0007;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:.38em;transition:transform .09s,box-shadow .09s,filter .12s}
.c2-btn:hover{filter:brightness(1.04)}
.c2-btn:active{transform:translateY(.14em) scale(.97);box-shadow:0 .06em #8d482a,0 .12em .2em #0007}
.c2-btn:focus-visible,.c2-cut:focus-visible,.c2-lois:focus-visible,.c2-firezone:focus-visible{outline:3.5px solid #ffd443;outline-offset:3px}
.c2-btn--gold{background:linear-gradient(180deg,#ffe46b 0%,#ffc933 100%)}
.c2-icon{width:48px;height:48px;padding:0;flex:none;border-radius:50%}
.c2-icon svg{width:25px;height:25px}
.c2-title{flex:1;min-width:0;text-align:center;font:400 clamp(18px,4vh,30px)/1 Lilita,sans-serif;color:#fff4d2;-webkit-text-stroke:.13em #49281f;paint-order:stroke fill;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;filter:drop-shadow(0 .07em #5b2817)}
.c2-title small{color:#ffd443;font-size:max(12px,.64em);margin-right:.35em}
.c2-clock{flex:none;min-width:5.9em;height:42px;border-radius:99px;background:#2a1711e8;border:2.5px solid #ffd44388;color:#fff4d2;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:0 .85em;font-size:.88em;box-shadow:0 4px 10px #0006;font-variant-numeric:tabular-nums}
.c2-clock.is-low{background:#a62f1bf2;border-color:#ffe37c;animation:c2pulse .55s ease-in-out infinite alternate}

/* Tarjetas de reacción del elenco estilo Overcooked / Mario Party (0 stickers flotando sobre la parrilla) */
.c2-cast-card{position:absolute;z-index:6;display:flex;align-items:center;gap:8px;padding:4px 11px 4px 4px;border-radius:99px;background:rgba(32,19,14,.84);border:2.5px solid #ffd44388;box-shadow:0 6px 16px rgba(0,0,0,.45);pointer-events:none;transition:transform .24s cubic-bezier(.22,1.3,.36,1),opacity .2s,border-color .2s;max-width:min(280px,34vw)}
.c2-cast-card.is-right{flex-direction:row-reverse;padding:4px 4px 4px 11px;text-align:right}
.c2-cast-card.is-quiet{opacity:.82;transform:scale(.92)}
.c2-cast-card.is-speaking{opacity:1;border-color:#ffd443;transform:scale(1.03)}
.c2-cast-card.is-alert{border-color:#ff724c;background:rgba(122,30,16,.92)}
.c2-avatar{width:clamp(40px,6.8vh,54px);height:clamp(40px,6.8vh,54px);border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff 0%,#f5dfb0 100%);border:2.5px solid #fff4d2;overflow:hidden;flex:none;display:grid;place-items:center;box-shadow:0 3px 8px #0006}
.c2-avatar img{width:92%;height:92%;object-fit:contain;display:block}
.c2-cast-copy{min-width:0;line-height:1.15}
.c2-cast-name{display:block;font:400 max(12px,.76em)/1 Lilita,sans-serif;color:#ffd443;letter-spacing:.02em}
.c2-cast-line{display:block;font-size:max(12px,.76em);color:#fff4d2;white-space:normal;overflow-wrap:break-word}
.c2-lale-dock{left:max(12px,env(safe-area-inset-left));top:66px}
.c2-zelois{left:max(12px,env(safe-area-inset-left));bottom:16px}
.c2-cepi{right:max(12px,env(safe-area-inset-right));bottom:64px}

/* Medidor de brasas en el fondo sombreado de la parrilla */
.c2-meter-wrap{position:absolute;z-index:5;left:50%;transform:translateX(-50%);width:min(420px,50vw);text-align:center;pointer-events:none}
.c2-meter-label{display:inline-block;background:#26140ee8;border:2px solid #ffd44388;color:#fff4d2;border-radius:99px;padding:.22em .85em;font:400 .88em/1.1 Lilita,sans-serif;margin-bottom:7px;box-shadow:0 4px 10px #0006;white-space:nowrap}
.c2-meter{position:relative;height:22px;border-radius:99px;border:3px solid #3f2017;box-shadow:0 4px 12px #0008,inset 0 2px 4px #0007;background:linear-gradient(90deg,#3d2620 0 15%,#9b5c34 15% 45%,#3eb85d 45% 75%,#eb4f28 75%)}
.c2-meter::before{content:'';position:absolute;top:-3px;bottom:-3px;left:45%;width:30%;border:3px solid #fff8dc;border-radius:99px;box-shadow:0 0 12px #7cff9c88}
.c2-needle{position:absolute;top:-7px;bottom:-7px;width:12px;margin-left:-6px;border-radius:6px;background:#fff7da;border:3px solid #49281f;box-shadow:0 2px 6px #0009;left:0}

/* Zonas interactivas ancladas al pixel sobre la parrilla real (sin sombra heredada del CSS global) */
.c2-firezone{position:absolute;z-index:3;background:transparent;border:0;box-shadow:none!important;border-radius:20px;cursor:pointer;padding:0}
.c2-fan{position:absolute;z-index:7;border-radius:99px;padding:6px 18px 6px 8px;display:inline-flex;align-items:center;gap:8px;min-height:58px;font:400 clamp(15px,2.8vh,21px)/1 Lilita,sans-serif;box-shadow:0 5px 0 #8d482a,0 10px 22px #0008}
.c2-fan img{width:clamp(38px,7vh,52px);height:clamp(38px,7vh,52px);object-fit:contain;display:block;filter:drop-shadow(0 2px 3px #0005);transition:transform .12s}
.c2-fan.is-swing img{transform:rotate(-26deg) scale(1.1)}

.c2-cut{position:absolute;z-index:4;background:transparent;border:0;box-shadow:none!important;border-radius:20px;cursor:pointer;padding:0;min-width:56px;min-height:56px}
.c2-cut[disabled]{cursor:default}

/* Lois asomándose desde el borde inferior de la parrilla/mesada */
.c2-lois{position:absolute;z-index:8;background:transparent;border:0;box-shadow:none!important;padding:0;cursor:pointer;min-width:72px;min-height:72px;transform-origin:50% 100%}
.c2-lois:active{transform:none}
.c2-lois:disabled{pointer-events:none}
.c2-lois img{position:absolute;bottom:0;left:50%;height:100%;width:auto;max-width:none;filter:drop-shadow(0 6px 8px rgba(0,0,0,.5))}
.c2-lois .c2-tag{position:absolute;left:50%;top:-14px;transform:translateX(-50%);white-space:nowrap;background:linear-gradient(180deg,#ff6a3d,#c93118);color:#fff4d2;border:2.5px solid #fff4d2;border-radius:99px;padding:.18em .65em;font:400 max(12px,.8em)/1 Lilita,sans-serif;box-shadow:0 4px 10px #0007;animation:c2pulse .45s ease-in-out infinite alternate}
.c2-lois-say{position:absolute;left:50%;bottom:calc(100% + 14px);transform:translateX(-50%);white-space:nowrap;background:#fff4d2;color:#49281f;border:2.5px solid #49281f;border-radius:14px;padding:.24em .6em;font:900 max(12px,.74em)/1.1 Nuni,sans-serif;box-shadow:0 4px 10px #0006;pointer-events:none}

/* Popups flotantes y banners */
.c2-pops{position:absolute;inset:0;z-index:9;pointer-events:none}
.c2-pop{position:absolute;transform:translate(-50%,-50%);font:400 clamp(17px,3.6vh,28px)/1 Lilita,sans-serif;color:#ffd443;-webkit-text-stroke:.13em #49281f;paint-order:stroke fill;white-space:nowrap;animation:c2pop .95s cubic-bezier(.16,1,.3,1) forwards;filter:drop-shadow(0 3px 4px #0007)}
.c2-pop--bad{color:#ff8668}
.c2-pop--good{color:#a8f77e}
.c2-pop--big{font-size:clamp(24px,5vh,40px)}
.c2-banner{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);font:400 clamp(30px,8.5vh,66px)/1 Lilita,sans-serif;color:#ffd443;-webkit-text-stroke:.12em #49281f;paint-order:stroke fill;white-space:nowrap;animation:c2banner 1.25s cubic-bezier(.2,1.2,.35,1) forwards;filter:drop-shadow(0 .08em #5b2817) drop-shadow(0 12px 24px #0008)}

/* Indicador de tabla servida a la izquierda */
.c2-board-badge{position:absolute;z-index:5;background:#26140ee0;border:2px solid #ffd44388;color:#ffd443;border-radius:99px;padding:.2em .7em;font:400 max(12px,.76em)/1 Lilita,sans-serif;pointer-events:none;transform:translate(-50%,-50%);box-shadow:0 4px 10px #0006;white-space:nowrap}

/* Overlays de intro y cierre */
.c2-overlay{position:absolute;inset:0;z-index:12;display:grid;place-items:center;background:rgba(12,28,22,.74);backdrop-filter:blur(3px);padding:64px 14px 64px}
.c2-overlay[hidden]{display:none}
.c2-card{background:#fff4d2;color:#49281f;border:4px solid #49281f;border-radius:24px;box-shadow:0 8px 0 #8d482a,0 18px 40px #0009;padding:clamp(14px,2.8vh,26px) clamp(16px,2.8vw,30px);width:min(660px,100%);max-height:100%;overflow:auto;display:grid;grid-template-columns:auto 1fr;gap:clamp(12px,2.2vw,24px);align-items:center;animation:c2in .3s cubic-bezier(.22,1.25,.36,1)}
.c2-card>img{height:clamp(92px,27vh,190px);width:auto;filter:drop-shadow(0 8px 12px #49281f44)}
.c2-card h2{font:400 clamp(22px,5vh,38px)/1 Lilita,sans-serif;margin:0 0 .18em;color:#803e26}
.c2-card p{margin:.24em 0;font-size:.9em}
.c2-card ol{margin:.28em 0;padding-left:1.25em;font-size:.88em}
.c2-card li{margin:.16em 0}
.c2-kicker{font:400 max(12px,.78em) Lilita,sans-serif;color:#2f6f58;letter-spacing:.04em}
.c2-badge{display:inline-block;background:#2f6f58;color:#fff4d2;border-radius:99px;padding:.18em .7em;font-size:max(12px,.78em);margin-top:.25em}
.c2-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:.65em}
.c2-actions .c2-btn{min-height:50px;font-size:1.05em}
.c2-stars{font:400 clamp(30px,7vh,54px)/1 Lilita,sans-serif;color:#d9c59a;letter-spacing:.06em}
.c2-stars span{display:inline-block}
.c2-stars .on{color:#ffd443;-webkit-text-stroke:.06em #49281f;animation:c2star .48s cubic-bezier(.34,1.56,.64,1) backwards}
.c2-chip{display:inline-block;background:#49281f;color:#fff4d2;border-radius:99px;padding:.16em .65em;margin:.22em .25em 0 0;font-size:max(12px,.78em)}
.c2-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}

@keyframes c2pop{0%{opacity:0;transform:translate(-50%,-25%) scale(.45)}18%{opacity:1;transform:translate(-50%,-68%) scale(1.14)}34%{transform:translate(-50%,-82%) scale(1)}100%{opacity:0;transform:translate(-50%,-185%) scale(.96)}}
@keyframes c2banner{0%{opacity:0;transform:translate(-50%,-50%) scale(.35) rotate(-6deg)}20%{opacity:1;transform:translate(-50%,-50%) scale(1.1) rotate(-3deg)}35%{transform:translate(-50%,-50%) scale(1) rotate(-3deg)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-62%) scale(1) rotate(-3deg)}}
@keyframes c2pulse{0%{transform:scale(1)}100%{transform:scale(1.06)}}
@keyframes c2fade{0%{opacity:0}18%{opacity:1}78%{opacity:1}100%{opacity:0}}
@keyframes c2in{0%{opacity:0;transform:translateY(16px) scale(.94)}100%{opacity:1;transform:none}}
@keyframes c2star{0%{opacity:0;transform:scale(.2) rotate(-25deg)}70%{transform:scale(1.22)}100%{opacity:1;transform:none}}

@media (max-height:460px){
  .c2-hud{gap:7px;padding-top:max(6px,env(safe-area-inset-top))}
  .c2-clock{height:38px;font-size:max(12px,.82em)}
  .c2-lale-dock{top:56px}
  .c2-cast-card{padding:3px 9px 3px 3px;gap:6px;max-width:min(220px,31vw)}
  .c2-cast-card.is-right{padding:3px 3px 3px 9px}
  .c2-avatar{width:34px;height:34px}
  .c2-cast-name,.c2-cast-line{font-size:12px}
  .c2-meter-label{font-size:12px;padding:.16em .7em;margin-bottom:4px}
  .c2-meter{height:16px}
  .c2-fan{min-height:46px;padding:4px 12px 4px 6px}
  .c2-fan img{width:32px;height:32px}
  .c2-overlay{padding:52px 12px 58px}
  .c2-cast-card.is-quiet{transform:none}
}
.c2--rm .c2-pop,.c2--rm .c2-banner{animation-name:c2fade}
.c2--rm .c2-card,.c2--rm .c2-stars .on,.c2--rm .c2-clock.is-low,.c2--rm .c2-lois .c2-tag{animation:none}
.c2--rm .c2-cast-card,.c2--rm .c2-btn{transition:none}
@media (prefers-reduced-motion:reduce){
  .c2-pop,.c2-banner{animation-name:c2fade}
  .c2-card,.c2-stars .on,.c2-clock.is-low,.c2-lois .c2-tag{animation:none}
  .c2-cast-card,.c2-btn{transition:none}
}
`

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const lerp = (a, b, t) => a + (b - a) * t
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3)
const easeOutBack = (t) => {
  const c1 = 1.70158
  const c3 = c1 + 1
  const x = clamp(t, 0, 1) - 1
  return 1 + c3 * x * x * x + c1 * x * x
}

const NAMES = { zelois: 'Ze Lois', cepi: 'Cepi', lale: 'Lale', lois: 'Lois' }
const MESADA = 0.828 // borde de la mesada en el fondo, en fracción del alto
const LOIS_CORTE = 0.833 // dónde termina el cuerpo en «asoma»: de ahí para abajo solo cuelgan las patas
const LOIS_SALE = 0.7 // segundos que tarda en irse

export function mountChapter({ container, audio, cast, context = {}, onResult, onFinish, onExit } = {}) {
  if (!container) throw new TypeError('cap2-asado: falta container')
  const doc = container.ownerDocument || globalThis.document
  const win = doc.defaultView || globalThis
  const ac = new AbortController()
  const { signal } = ac
  const reduce = Boolean(win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)
  const carbonSeco = context?.carbonSeco === true

  const sfx = (name, ...args) => {
    try {
      audio?.[name]?.(...args)
    } catch {
      /* el audio nunca rompe la partida */
    }
  }
  const pose = (id, p = 'idle') => cast?.pose?.(id, p) || ''
  // El asador tiene una sola cara en todo el capítulo: la del que está en la parrilla
  const portrait = (id) => (id === 'lale' ? asadorUrl('retrato') : cast?.portrait?.(id) || pose(id))

  // ---------- Precarga de props Pixar 3D ----------
  const propImgs = {}
  const propNames = [
    // 0 crudo · 1 dorándose · 2 a punto · 3 quemado: siempre la misma pieza
    ...['chorizo', 'vacio', 'tira', 'provoleta'].flatMap((id) => [0, 1, 2, 3, 'tabla'].map((n) => `${id}_${n}`)),
    'abanico', 'pinzas', 'brasas',
  ]
  if (typeof win.Image === 'function') {
    for (const name of propNames) {
      const im = new win.Image()
      im.decoding = 'async'
      im.src = propUrl(name)
      propImgs[name] = im
    }
    for (const id of ['zelois', 'cepi']) {
      for (const p of ['idle', 'talk', 'celebrate']) {
        const im = new win.Image()
        im.src = pose(id, p)
      }
    }
    new win.Image().src = pose('lois', 'relame')
  }

  // ---------- Helpers DOM ----------
  function el(tag, cls, attrs) {
    const n = doc.createElement(tag)
    if (cls) n.className = cls
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (k === 'text') n.textContent = v
        else if (k === 'html') n.innerHTML = v
        else n.setAttribute(k, v)
      }
    }
    return n
  }
  function makeImg(src, alt = '', cls = '') {
    const img = el('img', cls, { alt, draggable: 'false', decoding: 'async' })
    img.src = src
    img.addEventListener('error', () => { img.style.visibility = 'hidden' }, { signal })
    return img
  }
  function onPress(node, fn) {
    node.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return
      e.preventDefault?.()
      fn(e)
    }, { signal })
    node.addEventListener('click', (e) => {
      if (!e.detail) fn(e)
    }, { signal })
  }

  // ---------- Construcción DOM ----------
  const root = el('div', `c2${reduce ? ' c2--rm' : ''}`, { role: 'region', 'aria-label': 'Capítulo 2: Asado' })
  const style = el('style', '', { text: CSS })
  const ambient = el('div', 'c2-ambient', { 'aria-hidden': 'true' })
  const stage = el('div', 'c2-stage')
  const board = el('div', 'c2-board')
  const bgImg = makeImg(BACKDROP_URL, '', 'c2-bg')
  if (!BACKDROP_URL) bgImg.hidden = true
  const vignette = el('div', 'c2-vignette', { 'aria-hidden': 'true' })
  const canvas = el('canvas', 'c2-canvas', { 'aria-hidden': 'true' })
  const ctx = canvas.getContext('2d')

  // Tarjetas de reacción del elenco (Lale, Ze Lois, Cepi)
  function makeCastCard(id, extraCls, right = false, defaultLine = '') {
    const card = el('div', `c2-cast-card ${extraCls}${right ? ' is-right' : ''} is-quiet`, { 'aria-hidden': 'true' })
    const av = el('div', 'c2-avatar')
    const img = makeImg(portrait(id), NAMES[id])
    av.append(img)
    const copy = el('div', 'c2-cast-copy')
    const nameEl = el('span', 'c2-cast-name', { text: NAMES[id] })
    const lineEl = el('span', 'c2-cast-line', { text: defaultLine })
    copy.append(nameEl, lineEl)
    card.append(av, copy)
    return { card, img, lineEl, defaultLine, until: 0, alert: false }
  }

  const cards = {
    lale: makeCastCard('lale', 'c2-lale-dock', false, 'El Asador'),
    zelois: makeCastCard('zelois', 'c2-zelois', false, 'Controlando el fuego'),
    cepi: makeCastCard('cepi', 'c2-cepi', true, carbonSeco ? 'Carbón seco listo' : 'Trayendo todo'),
  }

  // Medidor de brasas
  const meterWrap = el('div', 'c2-meter-wrap', { 'aria-hidden': 'true' })
  const meterLabel = el('div', 'c2-meter-label', { text: '¡Abanicá las brasas a zona verde!' })
  const meter = el('div', 'c2-meter')
  const needle = el('div', 'c2-needle')
  meter.append(needle)
  meterWrap.append(meterLabel, meter)

  // Botón de abanico criollo con sprite Pixar real + hitbox sobre brasas
  const fireZone = el('button', 'c2-firezone', { type: 'button', 'aria-label': 'Abanicar las brasas', 'data-act': 'firezone' })
  const fanBtn = el('button', 'c2-btn c2-btn--gold c2-fan', { type: 'button', 'data-act': 'fan', 'aria-label': 'Abanicar las brasas' })
  const fanBtnImg = makeImg(propUrl('abanico'), '')
  const fanBtnTxt = el('span', '', { text: 'Abanicá' })
  fanBtn.append(fanBtnImg, fanBtnTxt)

  // Hitboxes accesibles anclados a cada corte sobre la parrilla real
  const cutBtns = new Map()
  for (const c of CUTS) {
    const b = el('button', 'c2-cut', { type: 'button', 'data-act': `cut-${c.id}`, 'aria-label': `${c.name}: todavía no está en la parrilla` })
    b.disabled = true
    b.hidden = true
    cutBtns.set(c.id, b)
  }

  // Etiqueta sobre la tabla real a la izquierda
  const boardBadge = el('div', 'c2-board-badge', { text: 'Tabla · 0/4', 'aria-hidden': 'true' })
  boardBadge.hidden = true

  // Lois se asoma con las patas en la mesada; si lo espantan sale corriendo y si roba se escapa con el botín
  const loisBtn = el('button', 'c2-lois', { type: 'button', 'data-act': 'lois', 'aria-label': 'Lois se acerca a la parrilla: tocalo para distraerlo' })
  const loisDibujos = { asoma: makeImg(pose('lois', 'asoma'), 'Lois asomándose'), corre: makeImg(pose('lois', 'corre'), ''), roba: makeImg(pose('lois', 'roba'), '') }
  loisDibujos.corre.hidden = loisDibujos.roba.hidden = true
  const loisTag = el('span', 'c2-tag', { text: '¡Tocalo!', 'aria-hidden': 'true' })
  const loisSay = el('span', 'c2-lois-say', { text: '¡Guau! (huele a vacío)', 'aria-hidden': 'true' })
  // Retrato de referencia oculto/sutil de Lois del elenco para precarga y contrato de elenco
  const loisRef = makeImg(portrait('lois'), '', 'c2-sr')
  loisBtn.append(...Object.values(loisDibujos), loisTag, loisSay, loisRef)
  loisBtn.hidden = true

  const pops = el('div', 'c2-pops', { 'aria-hidden': 'true' })

  // HUD superior
  const hud = el('div', 'c2-hud')
  const backBtn = el('button', 'c2-btn c2-icon', { type: 'button', 'data-act': 'back', 'aria-label': 'Volver al mapa del sábado', html: ICON_BACK })
  const title = el('div', 'c2-title', { html: '<small>11:45</small>Asado' })
  const clock = el('div', 'c2-clock', { 'aria-hidden': 'true', text: 'Listo' })
  const muteBtn = el('button', 'c2-btn c2-icon', { type: 'button', 'data-act': 'mute' })

  const overlay = el('div', 'c2-overlay')
  const live = el('div', 'c2-sr', { 'aria-live': 'polite' })

  const asador = createAsador({ el, makeImg, url: asadorUrl })

  board.append(bgImg, asador.node, vignette, canvas, fireZone, ...cutBtns.values(), meterWrap, boardBadge, fanBtn, loisBtn, pops)
  stage.append(board, cards.lale.card, cards.zelois.card, cards.cepi.card)
  root.append(style, ambient, stage, hud, overlay, live)
  const pausa = createPausa({
    root, audio, signal, claseBoton: 'c2-btn c2-icon', retrato: portrait('lale'),
    ayuda: 'Mantené la aguja en verde y tocá cada corte cuando brille en dorado. Si asoma Lois, tocalo.',
    enPartida: () => mode === 'play',
    enTarjeta: () => mode === 'intro' || mode === 'done',
    alCambiar() {
      lastTs = null
    },
    reiniciar: startPlay,
    salir,
  })
  hud.append(backBtn, title, clock, pausa.boton, muteBtn)
  if (win.getComputedStyle && win.getComputedStyle(container)?.position === 'static') root.style.position = 'fixed'
  container.append(root)

  // ---------- Estado de vista y animaciones ----------
  let game = null
  let seed = 2026
  let mode = 'intro'
  let now = 0
  let lastTs = null
  let raf = 0
  let paused = false
  let destroyed = false
  let reported = false
  let lastResult = null
  let endAt = 0
  let hitstop = 0
  let trauma = 0
  let dispHeat = 0
  let nextSizzle = 0
  let fanSwingAt = -9
  let tongFx = null // { x, y, at, kind: 'flip'|'serve' }
  let servedCount = 0
  let W = 1280
  let H = 720
  let dpr = 1
  let L = null

  const particles = []
  const windGusts = []
  const popList = []
  const vcuts = new Map()
  const servedBoard = [] // [{ id, slotIdx, landedAt, burnTint }]
  const loisView = { exitAt: -9, exitFromX: 0, lastX: 0, side: 'left', steal: false }

  let rngS = 1337
  const rand = () => {
    rngS = (rngS * 1664525 + 1013904223) >>> 0
    return rngS / 4294967296
  }

  function announce(text) {
    live.textContent = text
  }
  function syncMute() {
    const m = Boolean(audio?.isMuted?.())
    muteBtn.innerHTML = m ? ICON_MUTED : ICON_SOUND
    muteBtn.setAttribute('aria-label', m ? 'Activar sonido' : 'Silenciar sonido')
    muteBtn.setAttribute('aria-pressed', m ? 'true' : 'false')
  }
  syncMute()

  // ---------- Layout pixel-locked 16:9 ----------
  function layout() {
    const r = container.getBoundingClientRect?.() || {}
    W = Math.max(320, Math.round(r.width || win.innerWidth || 1280))
    H = Math.max(260, Math.round(r.height || win.innerHeight || 720))
    dpr = Math.min(2, win.devicePixelRatio || 1)

    // Lienzo 16:9 centrado sobre el fondo ambiental (cero distorsión de la parrilla real)
    const bw = Math.round(Math.min(W, H * (16 / 9)))
    const bh = Math.round(Math.min(H, W * (9 / 16)))
    const bx = Math.round((W - bw) / 2)
    const by = Math.round((H - bh) / 2)

    Object.assign(board.style, { left: `${bx}px`, top: `${by}px`, width: `${bw}px`, height: `${bh}px` })
    canvas.width = Math.round(bw * dpr)
    canvas.height = Math.round(bh * dpr)

    const gx = bw * 0.285
    const gy = bh * 0.625
    const gw = bw * 0.43
    const gh = bh * 0.20
    const cutSize = Math.max(66, bw * 0.118)
    const hitW = Math.max(58, Math.round(cutSize * 0.94))
    const hitH = Math.max(56, Math.round(cutSize * 0.86))

    const slots = GRILL_SLOTS.map((s) => ({
      x: bw * s.nx,
      y: bh * s.ny,
      scale: s.scale,
      rot: s.rot,
    }))
    const boardSlots = BOARD_SLOTS.map((s) => ({
      x: bw * s.nx,
      y: bh * s.ny,
      rot: s.rot,
    }))

    L = { W, H, bw, bh, bx, by, gx, gy, gw, gh, cutSize, hitW, hitH, slots, boardSlots }

    // Posicionar medidor en el hueco sombreado de la parrilla (máximo contraste)
    meterWrap.style.top = `${Math.round(bh * 0.44)}px`

    // Hitbox directo sobre las brasas y parrilla en Fase 1
    Object.assign(fireZone.style, {
      left: `${Math.round(bw * 0.27)}px`,
      top: `${Math.round(bh * 0.62)}px`,
      width: `${Math.round(bw * 0.46)}px`,
      height: `${Math.round(bh * 0.30)}px`,
    })

    // Botón de abanico criollo centrado abajo (jamás invade esquina Privado 165×56 px)
    const fanW = Math.min(182, Math.max(132, Math.round(bw * 0.17)))
    const fanH = bh < 440 ? 48 : 60
    const fanLeft = Math.min(Math.round(bw * 0.5 - fanW / 2), Math.max(12, W - bx - 165 - fanW - 12))
    const fanTop = Math.min(bh - fanH - 10, Math.round(bh * 0.84))
    Object.assign(fanBtn.style, {
      left: `${fanLeft}px`,
      top: `${fanTop}px`,
      width: `${fanW}px`,
      height: `${fanH}px`,
    })

    // Etiqueta sobre la tabla de madera izquierda (arriba de la tabla, nunca toca la tarjeta de Ze Lois)
    Object.assign(boardBadge.style, {
      left: `${Math.round(bw * 0.105)}px`,
      top: `${Math.round(bh * 0.618)}px`,
    })

    // Hitboxes de los 4 cortes anclados exactamente a los hierros reales
    for (const c of CUTS) {
      const s = slots[c.slot]
      const btn = cutBtns.get(c.id)
      const left = clamp(Math.round(s.x - hitW / 2), 6, bw - hitW - 6)
      const top = clamp(Math.round(s.y - hitH / 2), 6, bh - hitH - 6)
      Object.assign(btn.style, {
        left: `${left}px`,
        top: `${top}px`,
        width: `${hitW}px`,
        height: `${hitH}px`,
      })
    }

    // Tarjeta de Cepi siempre por encima de 56 px en esquina inferior derecha
    cards.cepi.card.style.bottom = `${Math.max(64, bh < 440 ? 62 : 68)}px`

    // Lois asomándose: el corte del dibujo cae en el borde de la mesada y las patas cuelgan (bottom >= 60 px para despejar «Privado»)
    const loisSize = Math.round(clamp(bh * 0.36, 104, 250))
    Object.assign(loisBtn.style, {
      width: `${Math.round(loisSize * 0.77)}px`,
      height: `${loisSize}px`,
      bottom: `${Math.max(60, Math.round(bh * (1 - MESADA) - loisSize * (1 - LOIS_CORTE)))}px`,
    })
  }
  layout()

  let ro = null
  if (typeof win.ResizeObserver === 'function') {
    ro = new win.ResizeObserver(() => layout())
    ro.observe(container)
  } else {
    win.addEventListener?.('resize', layout, { signal })
  }

  // ---------- Game Feel & Feedback ----------
  function addTrauma(amount) {
    if (!reduce) trauma = clamp(trauma + amount, 0, 1)
  }
  function triggerHitStop(sec) {
    if (!reduce && hitstop <= 0) hitstop = sec
  }
  function pop(text, x, y, kind = '') {
    const n = el('div', `c2-pop${kind ? ` c2-pop--${kind}` : ''}`, { text })
    n.style.left = `${Math.round(x)}px`
    n.style.top = `${Math.round(y)}px`
    pops.append(n)
    popList.push({ node: n, until: now + 0.96 })
  }
  function banner(text) {
    const n = el('div', 'c2-banner', { text })
    pops.append(n)
    popList.push({ node: n, until: now + 1.28 })
  }
  function spawn(kind, x, y, count) {
    // El humo y las estrellas rinden con poco: muchos juntos hacen mancha
    const pide = kind === 'steam' ? count * 0.5 : kind === 'star' ? count * 0.42 : count
    const n = Math.max(1, Math.ceil(reduce ? count * 0.25 : pide))
    for (let i = 0; i < n && particles.length < 240; i++) {
      const spread = kind === 'spark' ? 1.5 : kind === 'star' ? 3.14 : 0.65
      const a = -Math.PI / 2 + (rand() - 0.5) * spread
      const sp = kind === 'spark' ? 110 + rand() * 220 : kind === 'star' ? 90 + rand() * 170 : kind === 'steam' ? 22 + rand() * 28 : 18 + rand() * 32
      const life = kind === 'spark' ? 0.38 + rand() * 0.45 : kind === 'star' ? 0.55 + rand() * 0.35 : 1.1 + rand() * 1.1
      particles.push({
        kind,
        x: x + (kind === 'star' ? Math.cos(a) * L.cutSize * 0.45 : (rand() - 0.5) * (kind === 'spark' ? 26 : L.cutSize * 0.7)),
        y: y + (kind === 'star' ? Math.sin(a) * L.cutSize * 0.3 : (rand() - 0.5) * 10),
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life,
        max: life,
        r: kind === 'smoke' ? 8 + rand() * 11 : kind === 'steam' ? 5 + rand() * 7 : 2.2 + rand() * 2.6,
      })
    }
  }
  function spawnGust() {
    if (reduce) return
    windGusts.push({ at: now, dur: 0.36 })
  }

  function say(who, text, alert = false) {
    announce(`${NAMES[who] || who}: ${text}`)
    if (who === 'lois') {
      loisSay.textContent = `«${text}»`
      return
    }
    const c = cards[who]
    if (!c) return
    c.lineEl.textContent = `«${text}»`
    c.until = now + 2.4 + text.length * 0.032
    c.alert = alert
    c.card.classList.remove('is-quiet')
    c.card.classList.add('is-speaking')
    c.card.classList.toggle('is-alert', alert)
  }

  function vcut(id) {
    if (!vcuts.has(id)) {
      vcuts.set(id, { appearAt: -9, flipAt: -9, nudgeAt: -9, topP: 0, readyAt: -9, leave: null })
    }
    return vcuts.get(id)
  }

  function cutLabel(c) {
    if (c.state !== 'parrilla') return `${c.name}: fuera de la parrilla`
    return c.side === 1 ? `${c.name}: tocá para darlo vuelta` : `${c.name}: tocá para servirlo en la tabla`
  }

  // ---------- Manejo de eventos de cap2-reglas.mjs ----------
  function handleEvents(evs) {
    for (const e of evs) {
      asador.react(e, now)
      switch (e.type) {
        case 'say':
          say(e.who, e.text, /quema/i.test(e.text))
          break
        case 'fan': {
          fanSwingAt = now
          spawnGust()
          spawn('spark', L.bw * 0.5, L.bh * 0.84, e.zone === 'verde' ? 12 : 7)
          addTrauma(e.zone === 'verde' ? 0.14 : 0.08)
          sfx('ui', e.zone === 'verde')
          if (e.combo >= 2) pop(`¡Ritmo x${e.combo}!`, L.bw * 0.5, L.bh * 0.39, 'good')
          break
        }
        case 'flare': {
          addTrauma(0.45)
          triggerHitStop(0.045)
          spawn('spark', L.bw * 0.5, L.bh * 0.82, 24)
          spawn('smoke', L.bw * 0.5, L.bh * 0.72, 10)
          pop('¡Llamarada!', L.bw * 0.5, L.bh * 0.42, 'bad')
          sfx('sizzle', 1.2)
          break
        }
        case 'apagado':
          pop('¡Se apaga!', L.bw * 0.5, L.bh * 0.42, 'bad')
          break
        case 'phase': {
          if (e.phase === 'transicion') {
            addTrauma(0.24)
            spawn('spark', L.bw * 0.5, L.bh * 0.83, 18)
            banner(e.brasa === 1 ? '¡Brasas ideales!' : e.brasa > 1 ? '¡Fuego fuerte!' : '¡A la parrilla!')
            sfx('sizzle', 1.0)
          } else if (e.phase === 'parrilla') {
            boardBadge.hidden = false
            sfx('sizzle', 0.9)
          }
          break
        }
        case 'cut-in': {
          const v = vcut(e.id)
          v.appearAt = now
          v.topP = 0
          v.readyAt = -9
          const c = game.cuts.find((x) => x.id === e.id)
          const p = L.slots[c.slot]
          spawn('steam', p.x, p.y, 8)
          spawn('spark', p.x, p.y + 18, 5)
          sfx('sizzle', 0.85)
          break
        }
        case 'ready': {
          const c = game.cuts.find((x) => x.id === e.id)
          const p = L.slots[c.slot]
          vcut(e.id).readyAt = now
          spawn('steam', p.x, p.y - 10, 6)
          spawn('star', p.x, p.y - L.cutSize * 0.35, 5)
          sfx('ui', true)
          break
        }
        case 'early': {
          const c = game.cuts.find((x) => x.id === e.id)
          const p = L.slots[c.slot]
          vcut(e.id).nudgeAt = now
          pop('Dejalo un toque', p.x, p.y - L.cutSize * 0.44)
          sfx('ui', false)
          break
        }
        case 'flip': {
          const c = game.cuts.find((x) => x.id === e.id)
          const p = L.slots[c.slot]
          const v = vcut(e.id)
          v.flipAt = now
          v.topP = e.p
          v.readyAt = -9
          tongFx = { x: p.x, y: p.y, at: now, kind: 'flip', id: e.id }
          if (e.grade === 'perfecto') {
            triggerHitStop(0.045)
            addTrauma(0.28)
            spawn('star', p.x, p.y - 14, 10)
            spawn('spark', p.x, p.y + 10, 12)
          } else {
            addTrauma(0.14)
            spawn('spark', p.x, p.y + 8, 6)
          }
          pop(e.grade === 'perfecto' ? '¡Vuelta 10/10!' : GRADE_LABEL[e.grade], p.x, p.y - L.cutSize * 0.46, e.grade === 'perfecto' ? 'good' : '')
          sfx('sizzle', 1.05)
          sfx('pick')
          break
        }
        case 'serve': {
          const c = game.cuts.find((x) => x.id === e.id)
          const p = L.slots[c.slot]
          const targetIdx = servedCount++
          const dest = L.boardSlots[targetIdx % L.boardSlots.length]
          vcut(e.id).leave = {
            kind: 'serve',
            at: now,
            fromX: p.x,
            fromY: p.y,
            toX: dest.x,
            toY: dest.y,
            rot: dest.rot,
            slotIdx: targetIdx,
            perfect: e.perfect,
          }
          tongFx = { x: p.x, y: p.y, at: now, kind: 'serve', id: e.id }
          boardBadge.textContent = `Tabla · ${servedCount}/4`
          if (e.perfect) {
            triggerHitStop(0.055)
            addTrauma(0.36)
            spawn('star', p.x, p.y - 14, 16)
            pop('¡A PUNTO!', p.x, p.y - L.cutSize * 0.48, 'good c2-pop--big')
          } else {
            addTrauma(0.16)
            spawn('steam', p.x, p.y, 7)
            pop(GRADE_LABEL[e.grade], p.x, p.y - L.cutSize * 0.45)
          }
          sfx('pick')
          break
        }
        case 'smoking': {
          const c = game.cuts.find((x) => x.id === e.id)
          const p = L.slots[c.slot]
          pop('¡Ojo que se pasa!', p.x, p.y - L.cutSize * 0.5, 'bad')
          break
        }
        case 'burn': {
          const c = game.cuts.find((x) => x.id === e.id)
          const p = L.slots[c.slot]
          vcut(e.id).leave = { kind: 'burn', at: now, fromX: p.x, fromY: p.y }
          addTrauma(0.42)
          triggerHitStop(0.05)
          spawn('smoke', p.x, p.y - 10, 18)
          pop('¡Al carbón!', p.x, p.y - L.cutSize * 0.48, 'bad c2-pop--big')
          sfx('lose')
          break
        }
        case 'lois-in': {
          loisView.side = e.side
          loisView.steal = false
          loisView.exitAt = -9
          sfx('loisBark')
          break
        }
        case 'lois-shoo': {
          loisView.exitAt = now
          loisView.exitFromX = loisView.lastX
          loisView.steal = false
          triggerHitStop(0.04)
          addTrauma(0.18)
          spawn('star', loisView.lastX + 50, L.bh - 110, 10)
          pop('¡Buen perro!', loisView.lastX + 55, L.bh - 150, 'good')
          sfx('loisBark')
          sfx('ui', true)
          break
        }
        case 'lois-steal': {
          loisView.exitAt = now
          loisView.exitFromX = loisView.lastX
          loisView.steal = true
          const c = game.cuts.find((x) => x.id === e.id)
          const p = L.slots[c.slot]
          vcut(e.id).leave = { kind: 'steal', at: now, fromX: p.x, fromY: p.y, side: loisView.side }
          addTrauma(0.42)
          pop('¡Se lo llevó Lois!', p.x, p.y - L.cutSize * 0.48, 'bad c2-pop--big')
          sfx('loisBark')
          break
        }
        case 'finish': {
          lastResult = e.result
          onResult?.(toFinishPayload(e.result))
          mode = 'ending'
          endAt = now
          const good = e.result.stars >= 2
          banner(good ? '¡Aplauso para el asador!' : '¡A la mesa igual!')
          if (good) {
            spawn('star', L.bw * 0.35, L.bh * 0.4, 16)
            spawn('star', L.bw * 0.65, L.bh * 0.4, 16)
          }
          sfx('fanfare', e.result.stars)
          break
        }
      }
    }
  }

  // ---------- Pantallas Intro y Cierre ----------
  function showIntro() {
    mode = 'intro'
    overlay.hidden = false
    overlay.innerHTML = ''
    const card = el('div', 'c2-card')
    const img = makeImg(portrait('lale'), 'Lale, el asador')
    const body = el('div')
    body.append(
      el('div', 'c2-kicker', { text: 'CAPÍTULO 2 · 11:45 · PARRILLA EN VIVO' }),
      el('h2', '', { text: 'Asado' }),
      el('p', '', { text: 'Lale prende la parrilla de Garincito. ¡Ayudalo a sacar los 4 cortes a punto sobre la tabla!' }),
    )
    const list = el('ol')
    const touch = Boolean(win.matchMedia?.('(pointer: coarse)').matches)
    list.append(
      el('li', '', { text: `Abanicá las brasas con ritmo${touch ? '' : ' (o Espacio)'} para dejar la aguja en la zona verde.` }),
      el('li', '', { text: `Tocá cada corte${touch ? '' : ' (o teclas 1–4)'} cuando brille en dorado para darlo vuelta y llevarlo a la tabla.` }),
      el('li', '', { text: 'Si Lois asoma el hocico, ¡tocalo antes de que se robe un corte!' }),
    )
    body.append(list)
    if (carbonSeco) {
      body.append(el('div', 'c2-badge', { text: 'Bonus Cap. 1: carbón seco de Cepi activo' }))
    }
    const actions = el('div', 'c2-actions')
    const startBtn = el('button', 'c2-btn c2-btn--gold', { type: 'button', 'data-act': 'start', text: '¡A prender el fuego!' })
    startBtn.addEventListener('click', startPlay, { signal })
    actions.append(startBtn)
    body.append(actions)
    card.append(img, body)
    overlay.append(card)
    startBtn.focus?.()
  }

  function showSummary(res) {
    mode = 'done'
    overlay.hidden = false
    overlay.innerHTML = ''
    const card = el('div', 'c2-card')
    const img = res.medal === 'Lois comió primero'
      ? makeImg(pose('lois', 'relame'), 'Lois relamiéndose')
      : makeImg(asadorUrl(res.stars >= 2 ? '7-llamando-a-la-mesa_a' : '6-quemado_a'), 'Lale')
    const body = el('div')
    const starsEl = el('div', 'c2-stars', { 'aria-label': `${res.stars} de 3 estrellas` })
    for (let i = 1; i <= 3; i++) {
      const sp = el('span', i <= res.stars ? 'on' : '', { text: '★' })
      sp.style.animationDelay = `${(i - 1) * 0.14}s`
      starsEl.append(sp)
    }
    const chips = el('div')
    chips.append(
      el('span', 'c2-chip', { text: `${res.flags.cortesPerfectos}/4 cortes a punto` }),
      el('span', 'c2-chip', { text: `Fuego ${res.score.fire}/100` }),
      el('span', 'c2-chip', { text: res.stats.loisSteals ? `Lois robó ${res.stats.loisSteals}` : `Lois distraído ×${res.stats.loisShoos}` }),
      el('span', 'c2-chip', { text: `${res.elapsed.toFixed(1).replace('.', ',')} s` }),
    )
    const note = res.stars === 3
      ? 'Ze Lois aplaude de pie y la tabla quedó repleta y humeante.'
      : res.stars === 2
        ? '¡Muy buen asado! Un poquito más de ojo con el punto y sale 3 estrellas.'
        : 'La próxima sale redondo: cuidá las brasas y no pierdas de vista a Lois.'

    const actions = el('div', 'c2-actions')
    const seguirBtn = el('button', 'c2-btn c2-btn--gold', { type: 'button', 'data-act': 'seguir', text: '¡Seguir!' })
    const againBtn = el('button', 'c2-btn', { type: 'button', 'data-act': 'again', text: 'Otra vuelta' })
    seguirBtn.addEventListener('click', () => {
      if (reported) return
      reported = true
      sfx('ui', true)
      onFinish?.(toFinishPayload(res))
    }, { signal })
    againBtn.addEventListener('click', () => {
      sfx('ui', true)
      startPlay()
    }, { signal })
    actions.append(seguirBtn, againBtn)

    body.append(
      el('div', 'c2-kicker', { text: res.flags.asadoAPunto ? '¡ASADO A PUNTO!' : 'PARRILLA TERMINADA' }),
      el('h2', '', { text: res.medal }),
      starsEl,
      el('p', '', { text: note }),
      chips,
      actions,
    )
    card.append(img, body)
    overlay.append(card)
    seguirBtn.focus?.()
  }

  function startPlay() {
    sfx('unlock')
    sfx('ui', true)
    seed += 17
    game = createAsado({ carbonSeco, seed })
    asador.reset()
    dispHeat = game.heat
    mode = 'play'
    lastResult = null
    hitstop = 0
    trauma = 0
    servedCount = 0
    tongFx = null
    particles.length = 0
    windGusts.length = 0
    servedBoard.length = 0
    vcuts.clear()
    for (const p of popList) p.node.remove()
    popList.length = 0
    overlay.hidden = true
    boardBadge.hidden = true
    boardBadge.textContent = 'Tabla · 0/4'
    for (const c of Object.values(cards)) {
      c.until = 0
      c.alert = false
      c.lineEl.textContent = c.defaultLine
      c.card.classList.add('is-quiet')
      c.card.classList.remove('is-speaking', 'is-alert')
    }
    handleEvents(drainEvents(game))
    syncDom()
  }

  // ---------- Acciones del jugador ----------
  function doFan() {
    if (mode !== 'play' || !game || game.phase !== 'fuego') return
    sfx('unlock')
    tapFire(game)
    handleEvents(drainEvents(game))
  }
  function doCut(id) {
    if (mode !== 'play' || !game || game.phase !== 'parrilla') return
    sfx('unlock')
    tapCut(game, id)
    handleEvents(drainEvents(game))
  }
  function doLois() {
    if (mode !== 'play' || !game || !game.lois.active) return
    sfx('unlock')
    tapLois(game)
    handleEvents(drainEvents(game))
  }

  onPress(fanBtn, doFan)
  onPress(fireZone, doFan)
  for (const [id, b] of cutBtns) onPress(b, () => doCut(id))
  onPress(loisBtn, doLois)

  function salir() {
    sfx('ui', false)
    onExit?.()
  }
  backBtn.addEventListener('click', salir, { signal })
  muteBtn.addEventListener('click', () => {
    audio?.toggleMute?.()
    syncMute()
  }, { signal })

  win.addEventListener?.('keydown', (e) => {
    if (destroyed || e.metaKey || e.altKey || e.ctrlKey) return
    if (e.code === 'KeyM' && !e.repeat) {
      audio?.toggleMute?.()
      syncMute()
      return
    }
    if (mode !== 'play' || !game || pausa.activa) return
    if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) {
      if (e.target instanceof (win.HTMLButtonElement || Function)) return
      e.preventDefault?.()
      if (game.phase === 'fuego') doFan()
      else if (game.lois.active) doLois()
      return
    }
    const digit = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 }[e.code]
    if (digit !== undefined && !e.repeat && game.phase === 'parrilla') {
      const cut = CUTS[digit]
      if (cut) doCut(cut.id)
    }
  }, { signal })

  doc.addEventListener?.('visibilitychange', () => {
    paused = Boolean(doc.hidden)
    lastTs = null
  }, { signal })

  // ---------- Sincronización DOM ----------
  function syncDom() {
    const fuego = mode === 'play' && game?.phase === 'fuego'
    const parrilla = mode === 'play' && game?.phase === 'parrilla'
    pausa.boton.hidden = mode !== 'play'
    fireZone.hidden = !fuego
    fanBtn.hidden = !fuego
    meterWrap.hidden = !fuego
    fanBtn.classList.toggle('is-swing', now - fanSwingAt < 0.16)

    if (fuego) {
      const z = heatZone(game.heat)
      meterLabel.textContent = z === 'verde'
        ? '¡Zona verde! Seguí ese ritmo'
        : z === 'fuerte'
          ? '¡Frená un toque que arde!'
          : z === 'tibio'
            ? '¡Un poco más de aire!'
            : '¡Abanicá las brasas!'
      needle.style.left = `${clamp(dispHeat, 0, 100)}%`
    }

    if (game && mode === 'play') {
      const rem = Math.ceil(phaseRemaining(game))
      clock.textContent = game.phase === 'fuego' ? `Brasas ${rem}s` : game.phase === 'parrilla' ? `Parrilla ${rem}s` : '¡Listo!'
      clock.classList.toggle('is-low', rem <= 5 && rem > 0)
    } else if (mode === 'intro') {
      clock.textContent = 'Listo'
      clock.classList.remove('is-low')
    }

    for (const c of CUTS) {
      const b = cutBtns.get(c.id)
      const st = game?.cuts.find((x) => x.id === c.id)
      const on = parrilla && st?.state === 'parrilla'
      b.hidden = !on
      b.disabled = !on
      if (on) {
        const lbl = cutLabel(st)
        if (b.getAttribute('aria-label') !== lbl) b.setAttribute('aria-label', lbl)
      }
    }

    // Tarjetas de reacción: vuelven a modo discreto cuando expira su frase
    for (const c of Object.values(cards)) {
      if (c.until > 0 && now >= c.until) {
        c.until = 0
        c.alert = false
        c.lineEl.textContent = c.defaultLine
        c.card.classList.remove('is-speaking', 'is-alert')
        c.card.classList.add('is-quiet')
      }
    }

    // Lois asomándose desde el borde inferior de la parrilla/mesada (solo espeja la imagen, nunca el texto)
    const loisOn = Boolean(game?.lois.active)
    const loisExiting = now - loisView.exitAt < LOIS_SALE
    loisBtn.hidden = !(loisOn || loisExiting)
    loisBtn.disabled = !loisOn
    loisTag.hidden = !loisOn
    loisSay.hidden = !loisOn
    // Ocultar suavemente la tarjeta lateral del lado por donde aparece Lois para evitar cualquier superposición
    cards.cepi.card.style.opacity = loisOn && game.lois.side === 'right' ? '0' : ''
    cards.zelois.card.style.opacity = loisOn && game.lois.side === 'left' ? '0' : ''
    if (loisOn) {
      const t = clamp(game.lois.progress, 0, 1)
      const lw = parseFloat(loisBtn.style.width) || 120
      const izq = game.lois.side === 'left'
      const targetX = izq
        ? L.bw * 0.158 - lw * 0.5
        : L.bw * 0.862 - lw * 0.5
      // Sube de atrás de la mesada: primero los ojos, y al final apoya las patas
      const sube = clamp(t * 3.2, 0, 1)
      const x = targetX + (izq ? -1 : 1) * lw * 0.3 * (1 - easeOutCubic(sube))
      const riseY = 78 * (1 - easeOutCubic(sube))
      const respira = reduce ? 1 : 1 + Math.sin(now * 7) * 0.018
      loisView.lastX = x
      loisBtn.style.left = `${Math.round(x)}px`
      loisBtn.style.transform = ''
      loisDibujos.asoma.style.clipPath = sube < 1 ? `inset(-20% -20% ${(100 * (1 - LOIS_CORTE) + riseY).toFixed(1)}% -20%)` : ''
      loisDibujos.asoma.style.transformOrigin = `50% ${LOIS_CORTE * 100}%`
      loisDibujos.asoma.style.transform = `translate(-50%,${riseY.toFixed(1)}%) scale(${izq ? 1 : -1},${respira.toFixed(3)})`
      if (game.lois.side === 'left') {
        loisSay.style.left = '4px'
        loisSay.style.right = 'auto'
        loisSay.style.transform = 'none'
      } else {
        loisSay.style.left = 'auto'
        loisSay.style.right = `${Math.round(lw * 1.1)}px` // a un costado, para no taparle la cara a Lale
        loisSay.style.transform = 'none'
      }
    } else if (loisExiting) {
      const u = clamp((now - loisView.exitAt) / LOIS_SALE, 0, 1)
      const izq = loisView.side === 'left'
      const lw = parseFloat(loisBtn.style.width) || 120
      const salto = reduce ? 0 : Math.abs(Math.sin(u * Math.PI * 2)) * lw * 0.22
      loisBtn.style.left = `${Math.round(lerp(loisView.exitFromX, izq ? -lw * 1.9 : L.bw + lw * 0.9, u * u * (1.6 - 0.6 * u)))}px`
      loisBtn.style.transform = `translate3d(0,${Math.round(-salto)}px,0)`
      // «corre» mira a la izquierda y «roba» a la derecha
      loisDibujos.corre.style.transform = `translateX(-50%) scale(${izq ? 0.86 : -0.86},.86)`
      loisDibujos.roba.style.transform = `translateX(-50%) scale(${izq ? -0.95 : 0.95},.95)`
    }
    const loisDibujo = loisOn ? 'asoma' : loisView.steal ? 'roba' : 'corre'
    for (const [name, img] of Object.entries(loisDibujos)) img.hidden = name !== loisDibujo

    // Trauma screen shake suave sobre `.c2-stage` (solo visual, sin mover hitboxes lógicos)
    if (trauma > 0 && !reduce) {
      const mag = trauma * trauma * 10
      const ox = Math.sin(now * 44) * mag
      const oy = Math.cos(now * 57) * mag * 0.75
      stage.style.transform = `translate3d(${ox.toFixed(1)}px,${oy.toFixed(1)}px,0)`
    } else if (stage.style.transform) {
      stage.style.transform = ''
    }
  }

  // ---------- Dibujo Canvas AAA (solo efectos de fuego, cortes Pixar, tabla, pinzas y partículas) ----------
  function drawImgCentered(img, x, y, w, h, alpha = 1) {
    if (!img || !img.complete || !img.naturalWidth) return false
    const prev = ctx.globalAlpha
    ctx.globalAlpha = prev * alpha
    ctx.drawImage(img, x - w / 2, y - h / 2, w, h)
    ctx.globalAlpha = prev
    return true
  }

  function drawLiveEmbers(heatN) {
    const { bw, bh } = L
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'

    // Resplandor que sube de las brasas y se apaga antes de llegar a los bordes
    const pulse = reduce ? 0.92 : 0.9 + 0.1 * Math.sin(now * 3.1) * Math.sin(now * 1.7 + 1)
    const glowA = (0.05 + 0.3 * heatN) * pulse
    ctx.save()
    ctx.translate(bw * 0.5, bh * 0.83)
    ctx.scale(1, 0.38)
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, bw * 0.3)
    g.addColorStop(0, `rgba(255,120,36,${glowA})`)
    g.addColorStop(0.5, `rgba(255,84,22,${glowA * 0.42})`)
    g.addColorStop(1, 'rgba(255,60,15,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(0, 0, bw * 0.3, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()

    // Se avivan las mismas brasas del fondo (`brasas.webp`), por franjas que respiran cada una a su tiempo
    const im = propImgs.brasas
    if (im?.complete && im.naturalWidth) {
      const n = 12
      const [x0, y0, w, h] = [bw * 0.26, bh * 0.62, bw * 0.48, bh * 0.3]
      for (let i = 0; i < n; i++) {
        const late = reduce ? 0.85 : 0.72 + 0.28 * Math.sin(now * (1.9 + (i % 4) * 0.37) + i * 2.1)
        const a = clamp(heatN * 1.25 * late, 0, 1)
        // cada franja pisa a la vecina, así no se nota el corte
        for (const [corre, fuerza] of [[0, 0.5], [0.5, 0.5]]) {
          const sx = ((i + corre) / n) * im.naturalWidth
          const sw = Math.min(im.naturalWidth / n, im.naturalWidth - sx)
          if (sw < 1) continue
          ctx.globalAlpha = a * fuerza
          ctx.drawImage(im, sx, 0, sw, im.naturalHeight, x0 + (sx / im.naturalWidth) * w, y0, (sw / im.naturalWidth) * w, h)
        }
      }
      ctx.globalAlpha = 1
    }

    // Llamas: lenguas hechas de gotas de luz que suben, se afinan y se deshacen
    if (game?.phase === 'fuego' && heatN > 0.48) {
      // el fuego queda detrás del hierro de adelante
      ctx.beginPath()
      ctx.rect(0, 0, bw, bh * 0.791)
      ctx.rect(0, bh * 0.829, bw, bh)
      ctx.clip()
      const alto = bh * (0.1 + (heatN - 0.48) * 0.26)
      for (let i = 0; i < 11; i++) {
        const fx = bw * (0.33 + (i / 10) * 0.34 + 0.012 * Math.sin(i * 5.3))
        const base = bh * (0.8 + 0.035 * Math.sin(i * 2.7))
        const vivo = reduce ? 0.8 : 0.62 + 0.38 * Math.sin(now * (3.3 + (i % 3)) + i * 1.9)
        for (let k = 0; k < 7; k++) {
          const u = reduce ? k / 7 : (k / 7 + now * 1.15 + i * 0.37) % 1
          const r = bw * 0.019 * (1 - u * 0.75)
          const x = fx + Math.sin(now * 6 + i * 1.7 - u * 4) * bw * 0.007 * u
          const y = base - alto * vivo * u
          const a = Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.12)) * 0.62 * vivo
          const fg = ctx.createRadialGradient(x, y, 0, x, y, r)
          fg.addColorStop(0, `rgba(255,${Math.round(lerp(196, 96, u))},${Math.round(lerp(92, 24, u))},${a})`)
          fg.addColorStop(1, 'rgba(255,70,10,0)')
          ctx.fillStyle = fg
          ctx.beginPath()
          ctx.ellipse(x, y, r, r * 1.5, 0, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }
    ctx.restore()
  }

  function drawWindAndFan() {
    const { bw, bh } = L
    // Ráfagas curvas de aire al abanicar
    for (let i = windGusts.length - 1; i >= 0; i--) {
      const g = windGusts[i]
      const u = (now - g.at) / g.dur
      if (u >= 1) {
        windGusts.splice(i, 1)
        continue
      }
      ctx.save()
      ctx.lineWidth = Math.max(1.5, bw * 0.0024)
      ctx.lineCap = 'round'
      for (let k = -1; k <= 1; k++) {
        const y0 = bh * (0.80 + k * 0.028)
        const x0 = bw * (0.37 + u * 0.14)
        const len = bw * (0.08 + u * 0.06)
        const aire = ctx.createLinearGradient(x0, 0, x0 + len, 0)
        aire.addColorStop(0, 'rgba(255,248,220,0)')
        aire.addColorStop(0.55, `rgba(255,248,220,${(1 - u) * 0.24})`)
        aire.addColorStop(1, 'rgba(255,248,220,0)')
        ctx.strokeStyle = aire
        ctx.beginPath()
        ctx.moveTo(x0, y0)
        ctx.quadraticCurveTo(x0 + len * 0.5, y0 - 12 * (1 - u), x0 + len, y0 + k * 5)
        ctx.stroke()
      }
      ctx.restore()
    }

    // Abanico Pixar animado inclinándose sobre el frente de las brasas al pulsar
    const swingT = now - fanSwingAt
    if (game?.phase === 'fuego' && swingT >= 0 && swingT < 0.34) {
      const u = swingT / 0.34
      // Anticipación corta (0..0.22) -> golpe rápido (0.22..0.55) -> recuperación (0.55..1)
      let ang = 0.25
      let scale = 1
      if (u < 0.22) {
        const k = u / 0.22
        ang = lerp(0.25, 0.72, k)
        scale = lerp(1, 0.94, k)
      } else if (u < 0.55) {
        const k = (u - 0.22) / 0.33
        ang = lerp(0.72, -0.58, easeOutCubic(k))
        scale = lerp(0.94, 1.12, Math.sin(k * Math.PI))
      } else {
        const k = (u - 0.55) / 0.45
        ang = lerp(-0.58, 0.25, easeOutCubic(k))
      }
      const im = propImgs.abanico
      const sz = bw * 0.17
      ctx.save()
      ctx.translate(bw * 0.65, bh * 0.87)
      ctx.rotate(ang)
      ctx.scale(scale, scale)
      drawImgCentered(im, -sz * 0.18, -sz * 0.34, sz * 0.66, sz)
      ctx.restore()
    }
  }

  const TABLA = 0.7 // tamaño de los cortes sobre la tabla

  // La pieza se cocina de a poco: funde los cuatro dibujos, que son la misma carne en la misma pose
  const PUNTOS = [0, 0.55, 0.92, 1.3]
  function drawCutSprite(id, cookP, w, h) {
    let n = 0
    while (n < 2 && cookP >= PUNTOS[n + 1]) n++
    const base = propImgs[`${id}_${n}`]
    const y = -h * 0.06 // el dibujo está centrado un poco más arriba de donde apoya
    if (base?.complete && base.naturalWidth) {
      drawImgCentered(base, 0, y, w, h)
      const k = clamp((cookP - PUNTOS[n]) / (PUNTOS[n + 1] - PUNTOS[n]), 0, 1)
      if (k > 0.01) drawImgCentered(propImgs[`${id}_${n + 1}`], 0, y, w, h, k)
      return
    }
    // Sin imágenes (pruebas o red caída) queda una forma simple
    ctx.fillStyle = cookP > 0.6 ? '#8f4a26' : '#d9636b'
    ctx.beginPath()
    ctx.ellipse(0, 0, w * 0.36, h * 0.26, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  function drawCutMeter(c, cx, cy, sz) {
    const ready = c.p >= 0.82 && c.p <= 1.04
    const danger = c.p > 1.04
    const barW = sz * 0.72
    const barH = Math.max(7, sz * 0.075)
    const x0 = cx - barW / 2
    const y0 = cy - sz * 0.54

    // Píldora limpia con 2 puntos de lado + barra de punto
    ctx.save()
    ctx.fillStyle = 'rgba(28,15,10,.88)'
    ctx.strokeStyle = danger ? '#ff5d3b' : ready ? '#ffd443' : 'rgba(255,244,210,.55)'
    ctx.lineWidth = ready || danger ? 2.5 : 1.5
    ctx.beginPath()
    if (ctx.roundRect) ctx.roundRect(x0 - 5, y0 - 5, barW + 10, barH + 10, (barH + 10) / 2)
    else ctx.rect(x0 - 5, y0 - 5, barW + 10, barH + 10)
    ctx.fill()
    ctx.stroke()

    ctx.save()
    ctx.beginPath()
    if (ctx.roundRect) ctx.roundRect(x0, y0, barW, barH, barH / 2)
    else ctx.rect(x0, y0, barW, barH)
    ctx.clip()

    // Zona dorada objetivo (0.82..1.02 sobre 1.3)
    const zStart = x0 + (0.82 / 1.3) * barW
    const zW = ((1.02 - 0.82) / 1.3) * barW
    ctx.fillStyle = 'rgba(255,212,67,.35)'
    ctx.fillRect(zStart, y0, zW, barH)

    // Progreso actual
    const fillW = clamp(c.p / 1.3, 0, 1) * barW
    ctx.fillStyle = danger ? '#ff5232' : ready ? '#ffd443' : c.p >= 0.6 ? '#7ad972' : '#e08b63'
    ctx.fillRect(x0, y0, fillW, barH)
    ctx.restore()

    // Indicador de lado (1/2 o 2/2) + etiqueta corta al entrar en ventana perfecta
    if (ready || danger) {
      const pulse = reduce ? 1 : 1 + 0.08 * Math.sin(now * 14)
      ctx.translate(cx, y0 - 12)
      ctx.scale(pulse, pulse)
      ctx.font = `400 ${Math.max(12, Math.round(sz * 0.135))}px Lilita,sans-serif`
      ctx.textAlign = 'center'
      ctx.lineWidth = 4
      ctx.strokeStyle = '#49281f'
      const txt = danger ? '¡SACALO!' : c.side === 1 ? '¡VUELTA!' : '¡A LA TABLA!'
      ctx.strokeText(txt, 0, 0)
      ctx.fillStyle = danger ? '#ff8b6b' : '#ffd443'
      ctx.fillText(txt, 0, 0)
    }
    ctx.restore()
  }

  // Sombra de apoyo: oscura donde toca y sin borde
  function drawSoftShadow(x, y, rx, ry, color, fuerza) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(1, ry / rx)
    const g = ctx.createRadialGradient(0, 0, rx * 0.35, 0, 0, rx)
    g.addColorStop(0, `${color},${fuerza})`)
    g.addColorStop(1, `${color},0)`)
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(0, 0, rx, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  // Lejos de las brasas el corte ya no tiene luz de abajo
  function drawOnBoard(id, sz, alpha) {
    if (!drawImgCentered(propImgs[`${id}_tabla`], 0, -sz * 0.88 * 0.06, sz, sz * 0.88, alpha)) drawCutSprite(id, 0.94, sz, sz * 0.88)
  }
  const PIE = { chorizo: 0.05, vacio: 0.07, tira: 0.07, provoleta: 0.07 } // dónde apoya cada corte, en fracción de su tamaño

  function drawServedBoard() {
    if (!servedBoard.length) return
    const sz = L.cutSize * TABLA
    for (const item of servedBoard) {
      const dest = L.boardSlots[item.slotIdx % L.boardSlots.length]
      const age = now - item.landedAt
      const settle = age < 0.28 && !reduce ? Math.sin((age / 0.28) * Math.PI) * 0.14 : 0
      ctx.save()
      ctx.translate(dest.x, dest.y)
      const pie = PIE[item.id] * sz
      drawSoftShadow(-sz * 0.03, pie, sz * 0.5, sz * 0.12, 'rgba(48,20,6', 0.55)
      drawSoftShadow(0, pie + sz * 0.035, sz * 0.36, sz * 0.035, 'rgba(30,12,4', 0.7)
      ctx.rotate(dest.rot)
      ctx.scale(1 + settle, 1 - settle)
      drawOnBoard(item.id, sz, 1)
      ctx.restore()
    }
  }

  function drawActiveCuts() {
    if (!game) return
    const sz = L.cutSize
    for (const c of game.cuts) {
      const s = L.slots[c.slot]
      const v = vcut(c.id)

      // Animación de salida (volando en arco Disney hacia la tabla de madera real!)
      if (v.leave) {
        const dur = v.leave.kind === 'serve' ? 0.56 : 0.42
        const u = clamp((now - v.leave.at) / dur, 0, 1)
        if (u >= 1) {
          if (v.leave.kind === 'serve' && !v.leave.landed) {
            v.leave.landed = true
            servedBoard.push({ id: c.id, slotIdx: v.leave.slotIdx, landedAt: now })
            spawn('steam', v.leave.toX, v.leave.toY - 8, 6)
            if (v.leave.perfect) spawn('star', v.leave.toX, v.leave.toY - 12, 8)
          }
          continue
        }
        ctx.save()
        if (v.leave.kind === 'serve') {
          const e = easeOutCubic(u)
          const x = lerp(v.leave.fromX, v.leave.toX, e)
          const arcH = Math.sin(u * Math.PI) * L.bh * 0.22
          const y = lerp(v.leave.fromY, v.leave.toY, e) - arcH
          const sc = lerp(1, TABLA, e)
          ctx.translate(x, y)
          ctx.rotate(lerp(s.rot, v.leave.rot, e) + Math.sin(u * Math.PI) * -0.16)
          v.leave.x = x
          v.leave.y = y
          ctx.scale(sc, sc)
          drawCutSprite(c.id, 0.94, sz, sz * 0.88)
          drawOnBoard(c.id, sz, clamp(u * 3, 0, 1))
        } else if (v.leave.kind === 'steal') {
          const dir = v.leave.side === 'left' ? -1 : 1
          ctx.translate(v.leave.fromX + dir * u * L.bw * 0.28, v.leave.fromY + u * 60 - Math.sin(u * Math.PI) * 40)
          ctx.rotate(dir * u * 1.4)
          ctx.globalAlpha = 1 - u
          drawCutSprite(c.id, c.p, sz, sz * 0.88)
        } else {
          ctx.translate(v.leave.fromX, v.leave.fromY - u * 18)
          ctx.globalAlpha = 1 - u
          drawCutSprite(c.id, 1.3, sz, sz * 0.88)
        }
        ctx.restore()
        continue
      }

      if (c.state !== 'parrilla') continue

      // Animaciones Disney: caída con squash/stretch, volteo en arco, toque temprano
      let sx = s.scale
      let sy = s.scale
      let dy = 0
      let rot = s.rot
      const aAge = now - v.appearAt
      if (aAge < 0.34 && !reduce) {
        const u = aAge / 0.34
        dy -= (1 - easeOutCubic(u)) * 55
        if (u > 0.65) {
          const b = Math.sin(((u - 0.65) / 0.35) * Math.PI)
          sx *= 1 + 0.16 * b
          sy *= 1 - 0.14 * b
        }
      }
      const fAge = now - v.flipAt
      // De un lado se ve la cara de arriba, que apenas cambia; al darlo vuelta aparece la dorada
      const arribaP = c.p <= 1 ? c.p * 0.58 : 0.58 + (c.p - 1) * 2.4
      let visualP = c.side === 1 ? arribaP : Math.max(v.topP, c.p * 0.92)
      if (fAge < 0.38 && !reduce) {
        const u = fAge / 0.38
        dy -= Math.sin(u * Math.PI) * sz * 0.62
        const flipCos = Math.cos(u * Math.PI)
        sy *= Math.max(0.18, Math.abs(flipCos))
        sx *= 1 + Math.sin(u * Math.PI) * 0.14
        rot += Math.sin(u * Math.PI) * 0.25
        if (u < 0.5) visualP = v.topP * 0.58
      }
      const nAge = now - v.nudgeAt
      if (nAge < 0.22 && !reduce) {
        rot += Math.sin((nAge / 0.22) * Math.PI * 3) * 0.14
      }

      const ready = c.p >= 0.82 && c.p <= 1.04
      const danger = c.p > 1.04
      const w = sz * sx
      const h = sz * 0.88 * sy

      ctx.save()
      ctx.translate(s.x, s.y)

      // Sombra de contacto realista sobre los hierros de la parrilla
      const liftFactor = clamp(1 + dy / (sz * 0.9), 0.45, 1)
      drawSoftShadow(0, sz * 0.09, sz * 0.52 * liftFactor, sz * 0.17 * liftFactor, 'rgba(10,4,2', 0.85 * liftFactor)

      // Halo dorado de telégrafo cuando entra en «¡A punto!»
      if ((ready || danger) && !reduce) {
        const glowP = 0.55 + 0.45 * Math.sin(now * (danger ? 16 : 9))
        ctx.save()
        ctx.globalCompositeOperation = 'lighter'
        // el resplandor sube de las brasas, por debajo del corte
        ctx.translate(0, sz * 0.1)
        ctx.scale(1, 0.42)
        const rg = ctx.createRadialGradient(0, 0, sz * 0.1, 0, 0, sz * 0.72)
        rg.addColorStop(0, danger ? `rgba(255,70,30,${0.8 * glowP})` : `rgba(255,190,70,${0.7 * glowP})`)
        rg.addColorStop(1, 'rgba(255,180,40,0)')
        ctx.fillStyle = rg
        ctx.beginPath()
        ctx.arc(0, 0, sz * 0.72, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      ctx.translate(0, dy)
      ctx.rotate(rot)
      drawCutSprite(c.id, visualP, w, h)
      ctx.restore()

      v.lift = dy
    }
  }

  // Los avisos van arriba de todo: el humo no los tapa
  function drawMeters() {
    for (const c of game?.cuts || []) {
      if (c.state !== 'parrilla' || vcut(c.id).leave) continue
      const s = L.slots[c.slot]
      drawCutMeter(c, s.x, s.y + (vcut(c.id).lift || 0) * 0.3, L.cutSize)
    }
  }

  // La pinza entra desde el lado de Lale, agarra el corte y lo acompaña: en la vuelta o hasta la tabla
  function drawTongsFx() {
    if (!tongFx || reduce) return
    const sirve = tongFx.kind === 'serve'
    const dur = sirve ? 0.74 : 0.52
    const u = (now - tongFx.at) / dur
    if (u >= 1) {
      tongFx = null
      return
    }
    const im = propImgs.pinzas
    const sz = L.cutSize * 1.15
    const v = vcut(tongFx.id)
    const agarra = easeOutCubic(clamp(u / 0.16, 0, 1))
    const suelta = clamp((u - 0.76) / 0.24, 0, 1)
    const lejos = 1 - agarra + suelta * suelta
    const x = (sirve ? v.leave?.x ?? tongFx.x : tongFx.x) + L.cutSize * (0.1 + lejos * 0.9)
    const y = (sirve ? v.leave?.y ?? tongFx.y : tongFx.y + (v.lift || 0)) - L.cutSize * (0.04 + lejos * 0.7)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(lejos * 0.2)
    ctx.scale(lerp(0.84, 1, lejos), 1) // se cierra al agarrar
    ctx.globalAlpha = clamp(Math.min(u / 0.08, (1 - u) / 0.14), 0, 1)
    drawImgCentered(im, sz * 0.3, -sz * 0.4, sz * 0.84, sz) // la punta queda en el origen
    ctx.restore()
  }

  // Humo: nace chico, se abre y se deshace, sin borde
  function drawPuff(p, k, color, fuerza) {
    const r = p.r * (L.bw / 900) * (1.6 + (1 - k) * 4.2)
    ctx.translate(p.x + Math.sin(p.life * 2.6 + p.max * 9) * r * 0.25, p.y)
    ctx.scale(0.8, 1.45)
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
    const a = Math.sin(Math.PI * Math.min(1, k * 1.05)) * fuerza
    g.addColorStop(0, `rgba(${color},${a})`)
    g.addColorStop(0.45, `rgba(${color},${a * 0.55})`)
    g.addColorStop(1, `rgba(${color},0)`)
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.fill()
  }

  function drawParticles() {
    for (const p of particles) {
      const k = clamp(p.life / p.max, 0, 1)
      ctx.save()
      if (p.kind === 'spark') {
        ctx.globalCompositeOperation = 'lighter'
        // chispa: un trazo de luz fino, en la dirección en que vuela
        const r = p.r * (0.4 + 0.4 * k)
        ctx.translate(p.x, p.y)
        ctx.rotate(Math.atan2(p.vy, p.vx))
        ctx.scale(1 + Math.min(2.2, Math.hypot(p.vx, p.vy) / 110), 1)
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.7)
        g.addColorStop(0, `rgba(255,240,190,${k})`)
        g.addColorStop(0.35, `rgba(255,${Math.round(lerp(110, 200, k))},60,${k * 0.8})`)
        g.addColorStop(1, 'rgba(255,80,20,0)')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(0, 0, r * 1.7, 0, Math.PI * 2)
        ctx.fill()
      } else if (p.kind === 'star') {
        ctx.translate(p.x, p.y)
        const r = p.r * 2.6 * Math.min(1, (1 - k) * 6 + 0.3)
        const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.2)
        halo.addColorStop(0, `rgba(255,214,110,${k * 0.5})`)
        halo.addColorStop(1, 'rgba(255,190,60,0)')
        ctx.fillStyle = halo
        ctx.fillRect(-r * 2.2, -r * 2.2, r * 4.4, r * 4.4)
        ctx.rotate(p.life * 3)
        const brillo = ctx.createLinearGradient(-r * 0.6, -r, r * 0.6, r)
        brillo.addColorStop(0, `rgba(255,248,205,${k})`)
        brillo.addColorStop(0.5, `rgba(255,212,80,${k})`)
        brillo.addColorStop(1, `rgba(224,142,30,${k})`)
        ctx.fillStyle = brillo
        ctx.lineJoin = 'round'
        ctx.beginPath()
        for (let i = 0; i < 10; i++) {
          const rad = i % 2 ? r * 0.45 : r
          const a = (i * Math.PI) / 5
          ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rad, Math.sin(a) * rad)
        }
        ctx.closePath()
        ctx.fill()
      } else if (p.kind === 'steam') {
        drawPuff(p, k, '255,244,230', 0.1)
      } else {
        drawPuff(p, k, '52,42,38', 0.28)
      }
      ctx.restore()
    }
  }

  function draw() {
    if (!ctx || !L) return
    ctx.save()
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, L.bw, L.bh)

    const heatN = clamp((game ? dispHeat : 52) / 100, 0, 1)
    drawLiveEmbers(heatN)
    drawServedBoard()
    drawActiveCuts()
    drawWindAndFan()
    drawTongsFx()
    drawParticles()
    drawMeters()

    ctx.restore()
  }

  // ---------- Loop principal ----------
  function tick(ts) {
    if (destroyed) return
    raf = win.requestAnimationFrame(tick)
    const rawDt = lastTs === null ? 0.016 : clamp((ts - lastTs) / 1000, 0, 0.05)
    lastTs = ts
    if (paused || pausa.activa) return

    now += rawDt
    asador.update(now, mode === 'play' && Boolean(game?.lois.active))
    if (trauma > 0) trauma = Math.max(0, trauma - rawDt * 2.4)

    // Popups DOM vencidos
    for (let i = popList.length - 1; i >= 0; i--) {
      if (now >= popList[i].until) {
        popList[i].node.remove()
        popList.splice(i, 1)
      }
    }

    // Hit-stop escala el gameplay pero deja decaer el trauma y animar partículas suavemente
    let dt = rawDt
    if (hitstop > 0) {
      hitstop = Math.max(0, hitstop - rawDt)
      dt = rawDt * 0.08
    }

    if (mode === 'play' && game) {
      step(game, dt)
      handleEvents(drainEvents(game))
      dispHeat = lerp(dispHeat, game.heat, clamp(rawDt * 12, 0, 1))

      // Emisión ambiental sutil (chispas en brasas vivas + vapor/humo sobre cortes)
      if (game.phase === 'fuego' && game.heat > 50 && rand() < rawDt * 6) {
        spawn('spark', L.bw * (0.35 + rand() * 0.3), L.bh * 0.85, 1)
      }
      if (game.phase === 'parrilla') {
        let sizzling = false
        for (const c of game.cuts) {
          if (c.state !== 'parrilla') continue
          sizzling = true
          const s = L.slots[c.slot]
          if (c.smoking && rand() < rawDt * 11) {
            spawn('smoke', s.x, s.y - 10, 1)
          } else if (c.p > 0.12 && rand() < rawDt * (2.5 + 3 * Math.min(1, c.p))) {
            spawn('steam', s.x, s.y - 8, 1)
          }
        }
        if (sizzling && now >= nextSizzle) {
          nextSizzle = now + 2.4
          sfx('sizzle', 0.42)
        }
      }
    } else if (mode === 'ending' && lastResult && now - endAt >= 1.15) {
      showSummary(lastResult)
    }

    // Actualizar partículas
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]
      p.life -= rawDt
      if (p.life <= 0) {
        particles.splice(i, 1)
        continue
      }
      p.x += p.vx * rawDt
      p.y += p.vy * rawDt
      if (p.kind === 'spark' || p.kind === 'star') p.vy += 240 * rawDt
      else p.vx += Math.sin(now * 3 + i) * 8 * rawDt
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
      ac.abort()
      ro?.disconnect?.()
      if (raf) win.cancelAnimationFrame?.(raf)
      raf = 0
      root.remove()
    },
  }
}
