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
import { createFeel } from './feel.mjs'
import { ANIMA_CSS, crearAnimas } from './anima.mjs'

const FONT_LILITA = new URL('../vendor/lilita-one-latin-400-normal.woff2', import.meta.url).href
const FONT_NUNI = new URL('../vendor/nunito-latin-900-normal.woff2', import.meta.url).href
const BACKDROP_URL = getBackdrop('cap2') ? new URL('./fondos/cap2-parrilla.webp', import.meta.url).href : ''
const propUrl = (name) => new URL(`./props/cap2/${name}.webp`, import.meta.url).href
const asadorUrl = (name) => propUrl(`asador/${name}`)

const ICON_BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const ICON_SOUND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 9h4l5-4v14l-5-4h-4z" fill="currentColor"/><path d="M16 8.5a5 5 0 010 7M18.8 6a8.6 8.6 0 010 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
const ICON_MUTED = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 9h4l5-4v14l-5-4h-4z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>'

// Coordenadas normalizadas sobre el lienzo 16:9 exacto de cap2-parrilla.webp (0 px de solapamiento entre cortes)
const GRILL_SLOTS = Object.freeze([
  Object.freeze({ nx: 0.345, ny: 0.715, scale: 1.0, rot: -0.08 }),  // Chorizo
  Object.freeze({ nx: 0.448, ny: 0.692, scale: 1.08, rot: 0.04 }),  // Vacío
  Object.freeze({ nx: 0.552, ny: 0.715, scale: 1.08, rot: -0.04 }), // Tira de asado
  Object.freeze({ nx: 0.655, ny: 0.692, scale: 0.96, rot: 0.05 }),  // Provoleta
])

// Posiciones de servido sobre la tabla de madera real a la izquierda de cap2-parrilla.webp
const BOARD_SLOTS = Object.freeze([
  Object.freeze({ nx: 0.085, ny: 0.768, rot: -0.14 }),
  Object.freeze({ nx: 0.140, ny: 0.752, rot: 0.08 }),
  Object.freeze({ nx: 0.098, ny: 0.735, rot: -0.06 }),
  Object.freeze({ nx: 0.148, ny: 0.785, rot: 0.12 }),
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
.c2-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;pointer-events:none;image-rendering:pixelated}
${ASADOR_CSS}.c2-asador .anima canvas,.c2-lois .anima canvas,.c2-fan img{image-rendering:pixelated}.c2-vignette{position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(14,34,26,.54) 0%,rgba(14,34,26,0) 19%,rgba(18,12,8,0) 80%,rgba(18,10,6,.46) 100%)}
.c2-canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;image-rendering:pixelated}

/* HUD superior HD-2D (madera, hierro y brasa) */
.c2-hud{position:absolute;z-index:10;left:0;right:0;top:0;display:flex;align-items:center;gap:10px;padding:max(10px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) 0 max(12px,env(safe-area-inset-left));pointer-events:none}
.c2-hud>*{pointer-events:auto}
.c2-btn{font:400 1em/1 Lilita,sans-serif;color:#3b2016;background:#f7e8c4;border:2.5px solid #3b2016;border-radius:8px;min-width:48px;min-height:48px;padding:0 .95em;box-shadow:0 3px 0 #7b3e22,0 6px 12px rgba(0,0,0,.45);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:.38em;transition:transform .09s,box-shadow .09s,filter .12s}
.c2-btn:hover{filter:brightness(1.05)}
.c2-btn:active{transform:translateY(2px);box-shadow:0 1px 0 #7b3e22,0 2px 5px rgba(0,0,0,.45)}
.c2-btn:focus-visible,.c2-cut:focus-visible,.c2-lois:focus-visible,.c2-firezone:focus-visible{outline:3px solid #ffd443;outline-offset:2px}
.c2-btn--gold{background:linear-gradient(180deg,#ffe066 0%,#f0b429 100%)}
.c2-icon{width:48px;height:48px;padding:0;flex:none;border-radius:8px}
.c2-icon svg{width:24px;height:24px}
.c2-title{flex:0 1 auto;margin:0 auto;min-width:0;text-align:center;font:400 clamp(17px,3.6vh,26px)/1.1 Lilita,sans-serif;color:#fff4d2;background:rgba(32,17,11,.88);border:2.5px solid #d4963a;border-radius:8px;padding:.22em .75em;box-shadow:0 3px 0 #2b140d,0 6px 14px rgba(0,0,0,.45);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.c2-title small{color:#ffd443;font-size:max(12px,.72em);margin-right:.4em}
.c2-clock{flex:none;min-width:5.9em;height:42px;border-radius:8px;background:rgba(32,17,11,.92);border:2.5px solid #d4963a;color:#fff4d2;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:0 .85em;font-size:.88em;box-shadow:0 3px 0 #2b140d,0 5px 12px rgba(0,0,0,.45);font-variant-numeric:tabular-nums}
.c2-clock.is-low{background:#8c1d12;border-color:#ffe37c;animation:c2pulse .55s ease-in-out infinite alternate}

/* Tarjetas de reacción HD-2D (ancladas dentro del escenario 16:9; Lale ya actúa en vivo en la parrilla) */
.c2-cast-card{position:absolute;z-index:6;display:flex;align-items:center;gap:8px;padding:4px 10px 4px 4px;border-radius:8px;background:rgba(32,17,11,.90);border:2.5px solid #b87e34;box-shadow:0 3px 0 #2b140d,0 6px 14px rgba(0,0,0,.45);pointer-events:none;transition:transform .2s cubic-bezier(.16,1,.3,1),opacity .2s,border-color .2s;max-width:min(265px,36%)}
.c2-cast-card.is-right{flex-direction:row-reverse;padding:4px 4px 4px 10px;text-align:right}
.c2-cast-card.is-quiet{opacity:.84}
.c2-cast-card.is-speaking{opacity:1;border-color:#ffd443;transform:translateY(-2px)}
.c2-cast-card.is-alert{border-color:#ff724c;background:rgba(110,24,14,.94)}
.c2-avatar{width:clamp(38px,6.4vh,50px);height:clamp(38px,6.4vh,50px);border-radius:6px;background:#f5dfb0;border:2px solid #d4963a;overflow:hidden;flex:none;display:grid;place-items:center}
.c2-avatar img{width:94%;height:94%;object-fit:contain;display:block;image-rendering:pixelated}
.c2-cast-copy{min-width:0;line-height:1.15}
.c2-cast-name{display:block;font:400 max(12px,.76em)/1 Lilita,sans-serif;color:#ffd443;letter-spacing:.02em}
.c2-cast-line{display:block;font-size:max(12px,.76em);color:#fff4d2;white-space:normal;overflow-wrap:break-word}
.c2-lale-dock{display:none!important}
.c2-zelois{left:12px;bottom:12px}
.c2-cepi{right:12px;bottom:64px}

/* Medidor de brasas centrado dentro de la boca oscura de la parrilla */
.c2-meter-wrap{position:absolute;z-index:5;left:49%;transform:translateX(-50%);width:min(420px,28%);text-align:center;pointer-events:none}
.c2-meter-label{display:inline-block;background:rgba(32,17,11,.94);border:2px solid #d4963a;color:#fff4d2;border-radius:6px;padding:.22em .75em;font:400 .86em/1.1 Lilita,sans-serif;margin-bottom:6px;box-shadow:0 3px 0 #2b140d;white-space:nowrap}
.c2-meter{position:relative;height:20px;border-radius:4px;border:3px solid #2b140d;box-shadow:0 3px 0 #1b0b06,0 5px 12px rgba(0,0,0,.55);background:linear-gradient(90deg,#3d2620 0 15%,#9b5c34 15% 45%,#3eb85d 45% 75%,#d93818 75%)}
.c2-meter::before{content:'';position:absolute;top:-3px;bottom:-3px;left:45%;width:30%;border:2.5px solid #fff8dc;border-radius:3px}
.c2-needle{position:absolute;top:-6px;bottom:-6px;width:10px;margin-left:-5px;border-radius:3px;background:#fff7da;border:2.5px solid #2b140d;box-shadow:0 2px 4px rgba(0,0,0,.6);left:0}

/* Zonas interactivas ancladas al pixel sobre la parrilla real */
.c2-firezone{position:absolute;z-index:3;background:transparent;border:0;box-shadow:none!important;border-radius:8px;cursor:pointer;padding:0}
.c2-fan{position:absolute;z-index:7;border-radius:8px;padding:6px 16px 6px 8px;display:inline-flex;align-items:center;gap:8px;min-height:58px;font:400 clamp(15px,2.8vh,21px)/1 Lilita,sans-serif}
.c2-fan img{width:clamp(36px,6.8vh,50px);height:clamp(36px,6.8vh,50px);object-fit:contain;display:block;transition:transform .12s;image-rendering:pixelated}
.c2-fan.is-swing img{transform:rotate(-24deg) scale(1.08)}

.c2-cut{position:absolute;z-index:4;background:transparent;border:2px solid transparent;box-shadow:none!important;border-radius:8px;cursor:pointer;padding:0;min-width:56px;min-height:56px;transition:border-color .12s,background-color .12s}
@media (hover:hover){.c2-cut:not([disabled]):hover{border-color:rgba(255,212,67,.75);background:rgba(255,212,67,.08)}}
.c2-cut[disabled]{cursor:default}

/* Lois asomándose desde la mesada (temperatura cálida igualada a Lale + etiqueta WCAG AA+) */
.c2-lois{position:absolute;z-index:8;background:transparent;border:0;box-shadow:none!important;padding:0;cursor:pointer;min-width:72px;min-height:72px;transform-origin:50% 100%}
.c2-lois:active{transform:none}
.c2-lois:disabled{pointer-events:none}
.c2-lois .anima{filter:sepia(.14) saturate(1.08) drop-shadow(0 6px 8px rgba(0,0,0,.55))}
.c2-lois .c2-tag{position:absolute;left:50%;top:-18px;transform:translateX(-50%);white-space:nowrap;background:linear-gradient(180deg,#9e1f12,#74140a);color:#fff8e2;border:2px solid #fff4d2;border-radius:6px;padding:.18em .65em;font:400 max(12px,.8em)/1 Lilita,sans-serif;box-shadow:0 3px 0 #2b140d,0 5px 10px rgba(0,0,0,.5);animation:c2pulse .45s ease-in-out infinite alternate}
.c2-lois-bar{position:absolute;left:50%;top:9px;transform:translateX(-50%);width:64px;height:6px;background:#2b140d;border:1.5px solid #fff4d2;border-radius:2px;overflow:hidden;pointer-events:none}
.c2-lois-bar>i{display:block;height:100%;width:100%;background:#ffd443;transform-origin:left center}
.c2-lois-say{position:absolute;left:50%;bottom:calc(100% + 22px);transform:translateX(-50%);white-space:nowrap;background:#f7e8c4;color:#3b2016;border:2px solid #3b2016;border-radius:6px;padding:.22em .58em;font:900 max(12px,.74em)/1.1 Nuni,sans-serif;box-shadow:0 3px 0 #3b2016;pointer-events:none}

/* Popups flotantes y banners */
.c2-pops{position:absolute;inset:0;z-index:9;pointer-events:none}
.c2-pop{position:absolute;transform:translate(-50%,-50%);font:400 clamp(17px,3.6vh,28px)/1 Lilita,sans-serif;color:#ffd443;-webkit-text-stroke:.14em #2b140d;paint-order:stroke fill;white-space:nowrap;animation:c2pop .95s cubic-bezier(.16,1,.3,1) forwards;filter:drop-shadow(0 3px 0 #2b140d)}
.c2-pop--bad{color:#ff8668}
.c2-pop--good{color:#b4ff8a}
.c2-pop--big{font-size:clamp(24px,5vh,40px)}
.c2-banner{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);font:400 clamp(30px,8.5vh,66px)/1 Lilita,sans-serif;color:#ffd443;-webkit-text-stroke:.13em #2b140d;paint-order:stroke fill;white-space:nowrap;animation:c2banner 1.25s cubic-bezier(.16,1,.3,1) forwards;filter:drop-shadow(0 5px 0 #3b1c12) drop-shadow(0 12px 24px rgba(0,0,0,.6))}

/* Indicador sobre la tabla de madera real a la izquierda */
.c2-board-badge{position:absolute;z-index:5;background:rgba(32,17,11,.92);border:2px solid #d4963a;color:#ffd443;border-radius:6px;padding:.18em .65em;font:400 max(12px,.76em)/1 Lilita,sans-serif;pointer-events:none;transform:translate(-50%,-50%);box-shadow:0 3px 0 #2b140d;white-space:nowrap}

/* Overlays de intro y cierre HD-2D */
.c2-overlay{position:absolute;inset:0;z-index:12;display:grid;place-items:center;background:rgba(14,24,18,.78);padding:58px 14px 58px}
.c2-overlay[hidden]{display:none}
.c2-card{background:#f7e8c4;color:#3b2016;border:3.5px solid #3b2016;border-radius:12px;box-shadow:0 6px 0 #7b3e22,0 18px 40px rgba(0,0,0,.65);padding:clamp(14px,2.4vh,24px) clamp(16px,2.6vw,28px);width:min(640px,100%);max-height:100%;overflow:auto;display:grid;grid-template-columns:auto 1fr;gap:clamp(12px,2vw,22px);align-items:center;animation:c2in .28s cubic-bezier(.16,1,.3,1)}
.c2-card>img{height:clamp(88px,25vh,178px);width:auto;image-rendering:pixelated;filter:drop-shadow(0 5px 0 rgba(59,32,22,.35))}
.c2-card h2{font:400 clamp(22px,4.8vh,36px)/1 Lilita,sans-serif;margin:0 0 .22em;color:#7b341c}
.c2-card p{margin:.2em 0;font-size:.9em}
.c2-card ol{margin:.28em 0;padding-left:1.2em;font-size:.88em}
.c2-card li{margin:.14em 0}
.c2-badge{display:inline-block;background:#265d48;color:#fff4d2;border:2px solid #183d2f;border-radius:6px;padding:.18em .65em;font-size:max(12px,.78em);margin-top:.25em}
.c2-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:.6em}
.c2-actions .c2-btn{min-height:48px;font-size:1.02em}
.c2-stars{font:400 clamp(28px,6.5vh,50px)/1 Lilita,sans-serif;color:#cbb589;letter-spacing:.06em}
.c2-stars span{display:inline-block}
.c2-stars .on{color:#ffd443;-webkit-text-stroke:.06em #3b2016;animation:c2star .42s cubic-bezier(.16,1,.3,1) backwards}
.c2-chip{display:inline-block;background:#3b2016;color:#fff4d2;border-radius:6px;padding:.18em .6em;margin:.2em .22em 0 0;font-size:max(12px,.76em)}
.c2-chip--ok{background:#255f3b;color:#f3ffe9}
.c2-chip--warn{background:#8c2a16;color:#fff4d2}
.c2-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}

@keyframes c2pop{0%{opacity:0;transform:translate(-50%,-25%) scale(.75)}20%{opacity:1;transform:translate(-50%,-72%) scale(1.06)}36%{transform:translate(-50%,-82%) scale(1)}100%{opacity:0;transform:translate(-50%,-185%) scale(.96)}}
@keyframes c2banner{0%{opacity:0;transform:translate(-50%,-50%) scale(.7) rotate(-4deg)}22%{opacity:1;transform:translate(-50%,-50%) scale(1.04) rotate(-2deg)}38%{transform:translate(-50%,-50%) scale(1) rotate(-2deg)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-62%) scale(1) rotate(-2deg)}}
@keyframes c2pulse{0%{transform:scale(1)}100%{transform:scale(1.05)}}
@keyframes c2fade{0%{opacity:0}18%{opacity:1}78%{opacity:1}100%{opacity:0}}
@keyframes c2in{0%{opacity:0;transform:translateY(14px) scale(.96)}100%{opacity:1;transform:none}}
@keyframes c2star{0%{opacity:0;transform:scale(.4) rotate(-14deg)}100%{opacity:1;transform:none}}

@media (max-height:460px){
  .c2-hud{gap:7px;padding-top:max(6px,env(safe-area-inset-top))}
  .c2-clock{height:38px;font-size:max(12px,.82em)}
  .c2-cast-card{padding:3px 8px 3px 3px;gap:6px;max-width:min(210px,34%)}
  .c2-cast-card.is-right{padding:3px 3px 3px 8px}
  .c2-avatar{width:34px;height:34px}
  .c2-cast-name,.c2-cast-line{font-size:12px}
  .c2-meter-label{font-size:12px;padding:.16em .6em;margin-bottom:4px}
  .c2-meter{height:16px}
  .c2-fan{min-height:46px;padding:4px 12px 4px 6px}
  .c2-fan img{width:32px;height:32px}
  .c2-overlay{padding:48px 12px 52px}
  .c2-card{padding:12px 16px;gap:12px}
  .c2-card>img{height:clamp(74px,24vh,120px)}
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
const MESADA = 0.815 // borde de la mesada en el fondo, en fracción del alto
const LOIS_CORTE = 0.97 // dónde termina el cuerpo en «asoma»: de ahí para abajo solo cuelgan las patas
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
  // Retratos HD-2D pixel-art unificados para el elenco del capítulo
  const portrait = (id) => (
    id === 'lale' ? asadorUrl('retrato')
      : id === 'zelois' ? asadorUrl('zelois-retrato')
      : id === 'cepi' ? asadorUrl('cepi-retrato')
      : cast?.portrait?.(id) || pose(id)
  )

  // ---------- Precarga de props Pixar 3D ----------
  const propImgs = {}
  const propNames = [
    'chorizo_raw', 'chorizo_cooked',
    'vacio_raw', 'vacio_cooked',
    'tira_raw', 'tira_cooked',
    'provoleta_raw', 'provoleta_cooked',
    'abanico', 'pinzas',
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
  const root = el('div', `c2${reduce ? ' c2--rm' : ''}`, { role: 'region', 'aria-label': 'Capítulo 2: Aplauso para el asador' })
  const animas = crearAnimas({ doc, base: new URL('./animas', import.meta.url).href, reducido: reduce })
  const style = el('style', '', { text: ANIMA_CSS + CSS })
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
  const lois = Object.fromEntries(['asoma', 'corre', 'roba'].map((n) => [n, animas.actor({ clave: `lois-${n}`, estatico: pose('lois', n), alt: n === 'asoma' ? 'Lois asomándose' : '' })]))
  const loisDibujos = Object.fromEntries(Object.entries(lois).map(([n, a]) => [n, a.node]))
  loisDibujos.corre.hidden = loisDibujos.roba.hidden = true
  const isTouch = Boolean(win.matchMedia?.('(pointer: coarse)').matches)
  const loisTag = el('span', 'c2-tag', { text: isTouch ? '¡Tocalo!' : '¡Tocalo! [Espacio]', 'aria-hidden': 'true' })
  const loisBar = el('span', 'c2-lois-bar', { 'aria-hidden': 'true' })
  const loisBarFill = el('i')
  loisBar.append(loisBarFill)
  const loisSay = el('span', 'c2-lois-say', { text: '¡Guau! (huele a vacío)', 'aria-hidden': 'true' })
  // Retrato de referencia oculto/sutil de Lois del elenco para precarga y contrato de elenco
  const loisRef = makeImg(portrait('lois'), '', 'c2-sr')
  loisBtn.append(...Object.values(loisDibujos), loisTag, loisBar, loisSay, loisRef)
  loisBtn.hidden = true

  const pops = el('div', 'c2-pops', { 'aria-hidden': 'true' })

  // HUD superior
  const hud = el('div', 'c2-hud')
  const backBtn = el('button', 'c2-btn c2-icon', { type: 'button', 'data-act': 'back', 'aria-label': 'Volver al mapa del sábado', html: ICON_BACK })
  const title = el('div', 'c2-title', { html: '<small>11:45</small>Aplauso para el asador' })
  const clock = el('div', 'c2-clock', { 'aria-hidden': 'true', text: 'Listo' })
  const muteBtn = el('button', 'c2-btn c2-icon', { type: 'button', 'data-act': 'mute' })

  const overlay = el('div', 'c2-overlay')
  const live = el('div', 'c2-sr', { 'aria-live': 'polite' })

  const asador = createAsador({ el, animas, estatico: asadorUrl('idle') })

  board.append(bgImg, asador.node, vignette, canvas, fireZone, ...cutBtns.values(), meterWrap, boardBadge, fanBtn, loisBtn, cards.zelois.card, cards.cepi.card, pops)
  stage.append(board, cards.lale.card)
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
  // Temblor sobre la escena completa, destello sobre el cuadro 16:9.
  const feel = createFeel({ win, shakeTarget: stage, flashHost: board, reduce })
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
  const emberPoints = Array.from({ length: 38 }, () => ({
    nx: 0.31 + rand() * 0.38,
    ny: 0.822 + rand() * 0.075,
    r: 0.6 + rand() * 1.1,
    ph: rand() * 6.28,
  }))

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
    const cutSize = clamp(bw * 0.118, 66, 154)
    const hitW = Math.max(56, Math.min(Math.round(cutSize * 0.88), Math.floor(bw * 0.098)))
    const hitH = Math.max(56, Math.round(cutSize * 0.84))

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

    // Etiqueta anclada al frente de la tabla de madera izquierda (nunca flota sobre macetas ni choca con Lois)
    Object.assign(boardBadge.style, {
      left: `${Math.round(bw * 0.112)}px`,
      top: `${Math.round(bh * 0.855)}px`,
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
  // Capa común (saga/feel.mjs): respeta los ajustes de temblor, destellos y vibración.
  function addTrauma(amount) {
    feel.addTrauma(amount)
    feel.haptic(amount >= 0.4 ? 'medium' : 'small')
  }
  function triggerHitStop(sec) {
    feel.hitStop(sec)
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
    const n = reduce ? Math.max(1, Math.ceil(count * 0.25)) : count
    for (let i = 0; i < n && particles.length < 240; i++) {
      const spread = kind === 'spark' ? 1.5 : kind === 'star' ? 3.14 : 0.65
      const a = -Math.PI / 2 + (rand() - 0.5) * spread
      const sp = kind === 'spark' ? 110 + rand() * 220 : kind === 'star' ? 90 + rand() * 170 : kind === 'steam' ? 22 + rand() * 28 : 18 + rand() * 32
      const life = kind === 'spark' ? 0.38 + rand() * 0.45 : kind === 'star' ? 0.55 + rand() * 0.35 : 0.9 + rand() * 0.85
      particles.push({
        kind,
        x: x + (rand() - 0.5) * 26,
        y: y + (rand() - 0.5) * 10,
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
    const estado = c.p > 1.04 ? '¡se quema, sacalo ya!' : c.p >= 0.82 ? 'listo en punto dorado' : `cocinando lado ${c.side} de 2`
    return c.side === 1 ? `${c.name} (${estado}): tocá para darlo vuelta` : `${c.name} (${estado}): tocá para servirlo en la tabla`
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
          // Toque repetido: lo vende el abanico que se aplasta, no la cámara.
          feel.squash(fanBtn, e.zone === 'verde' ? 0.16 : 0.1, 220)
          sfx('ui', e.zone === 'verde')
          if (e.combo >= 2) pop(`¡Ritmo x${e.combo}!`, L.bw * 0.5, L.bh * 0.50, 'good')
          break
        }
        case 'flare': {
          // Llamarada: golpe medio con destello cálido.
          feel.feedback('medium', { trauma: 0.45, flash: 0.16, color: '#ffc27a' })
          spawn('spark', L.bw * 0.5, L.bh * 0.82, 24)
          spawn('smoke', L.bw * 0.5, L.bh * 0.72, 10)
          pop('¡Llamarada!', L.bw * 0.5, L.bh * 0.50, 'bad')
          announce('¡Llamarada! Frená un toque el abanico.')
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
          announce(`${c.name} listo para ${c.side === 1 ? 'dar vuelta' : 'servir'}.`)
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
          tongFx = { x: p.x, y: p.y, at: now, kind: 'flip' }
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
          tongFx = { x: p.x, y: p.y, at: now, kind: 'serve' }
          boardBadge.textContent = `Tabla · ${servedCount}/4`
          if (e.perfect) {
            // El corte a punto es el acierto estrella del capítulo.
            feel.feedback('medium', { trauma: 0.42, stop: 0.07, flash: 0.12 })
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
          announce(`¡Ojo, ${c.name} se está pasando!`)
          break
        }
        case 'burn': {
          const c = game.cuts.find((x) => x.id === e.id)
          const p = L.slots[c.slot]
          vcut(e.id).leave = { kind: 'burn', at: now, fromX: p.x, fromY: p.y }
          feel.feedback('large', { trauma: 0.55, stop: 0.08, flash: 0.14, color: '#ff9a6b' })
          spawn('smoke', p.x, p.y - 10, 18)
          pop('¡Al carbón!', p.x, p.y - L.cutSize * 0.48, 'bad c2-pop--big')
          sfx('lose')
          break
        }
        case 'lois-in': {
          loisView.side = e.side
          loisView.steal = false
          loisView.exitAt = -9
          announce('¡Asomó Lois! Tocalo o apretá Espacio antes de que robe un corte.')
          sfx('loisBark')
          break
        }
        case 'lois-shoo': {
          loisView.exitAt = now
          loisView.exitFromX = loisView.lastX
          loisView.steal = false
          triggerHitStop(0.04)
          addTrauma(0.18)
          const lw = parseFloat(loisBtn.style.width) || 120
          spawn('star', loisView.lastX + lw * 0.45, L.bh * 0.72, 10)
          pop('¡Buen perro!', loisView.lastX + lw * 0.48, L.bh * 0.64, 'good')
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
          // Robo de Lois: pausa marcada para que se lea quién se llevó qué.
          feel.feedback('large', { trauma: 0.55, stop: 0.09, flash: 0.14, color: '#ffb199' })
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
          feel.feedback(good ? 'large' : 'medium', { stop: 0, flash: good ? 0.2 : false })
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
      el('h2', '', { text: 'Aplauso para el asador' }),
      el('p', '', { text: 'Sacá los 4 cortes a punto sobre la tabla.' }),
    )
    const list = el('ol')
    const touch = Boolean(win.matchMedia?.('(pointer: coarse)').matches)
    list.append(
      el('li', '', { text: `Abanicá las brasas a zona verde${touch ? '' : ' (Espacio)'}.` }),
      el('li', '', { text: `Tocá cada corte en dorado${touch ? '' : ' (teclas 1–4)'}.` }),
      el('li', '', { text: `Si asoma Lois, ¡tocalo rápido${touch ? '' : ' (Espacio)'}!` }),
    )
    body.append(list)
    if (carbonSeco) {
      body.append(el('div', 'c2-badge', { text: 'Bonus Cap. 1: carbón seco activo' }))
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
      el('span', 'c2-chip', { text: `${res.flags.cortesPerfectos}/4 a punto` }),
      el('span', 'c2-chip', { text: `Fuego ${res.score.fire}/100` }),
      el('span', 'c2-chip', { text: res.stats.loisSteals ? `Lois robó ${res.stats.loisSteals}` : `Lois distraído ×${res.stats.loisShoos}` }),
      el('span', 'c2-chip', { text: `${res.elapsed.toFixed(1).replace('.', ',')} s` }),
    )
    if (game?.cuts?.length) {
      const perCut = el('div')
      for (const c of game.cuts) {
        const ok = c.state === 'servido' && c.grades?.[0] === 'perfecto' && c.grades?.[1] === 'perfecto'
        const lbl = c.state === 'robado' ? `${c.name}: robado` : c.state === 'quemado' ? `${c.name}: quemado` : ok ? `${c.name}: a punto` : `${c.name}: ${GRADE_LABEL[c.grades?.[1] || c.grades?.[0]] || 'servido'}`
        perCut.append(el('span', `c2-chip ${ok ? 'c2-chip--ok' : 'c2-chip--warn'}`, { text: lbl }))
      }
      chips.append(perCut)
    }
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
    feel.reset()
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
    loisBar.hidden = !loisOn
    loisSay.hidden = !loisOn
    // Ocultar suavemente la tarjeta lateral del lado por donde aparece Lois para evitar cualquier superposición
    cards.cepi.card.style.opacity = loisOn && game.lois.side === 'right' ? '0' : ''
    cards.zelois.card.style.opacity = loisOn && game.lois.side === 'left' ? '0' : ''
    if (loisOn) {
      const t = clamp(game.lois.progress, 0, 1)
      loisBarFill.style.transform = `scaleX(${(1 - t).toFixed(3)})`
      loisBarFill.style.background = t > 0.65 ? '#ff5232' : '#ffd443'
      const lw = parseFloat(loisBtn.style.width) || 120
      const izq = game.lois.side === 'left'
      const targetX = izq
        ? L.bw * 0.165 - lw * 0.25
        : Math.min(L.bw * 0.80 - lw * 0.75, L.W - L.bx - 165 - lw - 10)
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
      loisDibujos.asoma.style.transform = `translateY(${riseY.toFixed(1)}%) scale(${izq ? 1 : -1},${respira.toFixed(3)})`
      if (game.lois.side === 'left') {
        loisSay.style.left = '4px'
        loisSay.style.right = 'auto'
        loisSay.style.transform = 'none'
      } else {
        loisSay.style.left = 'auto'
        loisSay.style.right = '4px'
        loisSay.style.transform = 'none'
      }
    } else if (loisExiting) {
      const u = clamp((now - loisView.exitAt) / LOIS_SALE, 0, 1)
      const izq = loisView.side === 'left'
      const lw = parseFloat(loisBtn.style.width) || 120
      const salto = reduce ? 0 : Math.abs(Math.sin(u * Math.PI * 2)) * lw * 0.22
      loisBtn.style.left = `${Math.round(lerp(loisView.exitFromX, izq ? -lw * 1.9 : L.bw + lw * 0.9, u * u * (1.6 - 0.6 * u)))}px`
      loisBtn.style.transform = `translate3d(0,${Math.round(-salto)}px,0)`
      // Los dos dibujos miran a la derecha
      loisDibujos.corre.style.transform = loisDibujos.roba.style.transform = `scaleX(${izq ? -1 : 1})`
    }
    const loisDibujo = loisOn ? 'asoma' : loisView.steal ? 'roba' : 'corre'
    for (const [name, img] of Object.entries(loisDibujos)) img.hidden = name !== loisDibujo

  }

  // ---------- Dibujo Canvas AAA (solo efectos de fuego, cortes Pixar, tabla, pinzas y partículas) ----------
  function drawImgCentered(img, x, y, w, h, alpha = 1) {
    if (!img || !img.complete || !img.naturalWidth) return false
    const prev = ctx.globalAlpha
    const prevSmooth = ctx.imageSmoothingEnabled
    ctx.imageSmoothingEnabled = false
    ctx.globalAlpha = prev * alpha
    ctx.drawImage(img, x - w / 2, y - h / 2, w, h)
    ctx.globalAlpha = prev
    ctx.imageSmoothingEnabled = prevSmooth
    return true
  }

  function drawLiveEmbers(heatN) {
    const { bw, bh } = L
    const px = Math.max(3, Math.round(bw / 320))
    const snap = (v) => Math.round(v / px) * px
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'

    // Resplandor ambiental cálido acotado al lecho de brasas
    const pulse = reduce ? 0.92 : 0.86 + 0.14 * Math.sin(now * 5.2)
    const glowA = (0.12 + 0.45 * heatN) * pulse
    const g = ctx.createRadialGradient(bw * 0.5, bh * 0.86, bw * 0.03, bw * 0.5, bh * 0.84, bw * 0.26)
    g.addColorStop(0, `rgba(255,180,68,${glowA})`)
    g.addColorStop(0.5, `rgba(255,95,28,${glowA * 0.5})`)
    g.addColorStop(1, 'rgba(255,50,10,0)')
    ctx.fillStyle = g
    ctx.fillRect(bw * 0.22, bh * 0.58, bw * 0.56, bh * 0.36)

    // Puntos incandescentes pixelados (bloques cuantizados)
    for (const e of emberPoints) {
      const flick = reduce ? 0.85 : 0.58 + 0.42 * Math.sin(now * 4.5 + e.ph)
      const k = clamp(heatN * 1.35 * flick, 0, 1)
      if (k < 0.2) continue
      const ex = snap(bw * e.nx)
      const ey = snap(bh * e.ny)
      const sz = px * (k > 0.72 ? 2 : 1)
      ctx.fillStyle = `rgba(255,115,32,${(k * 0.65).toFixed(2)})`
      ctx.fillRect(ex - px, ey - px, sz + px * 2, sz + px * 2)
      ctx.fillStyle = `rgba(255,232,140,${(k * 0.85).toFixed(2)})`
      ctx.fillRect(ex, ey, sz, sz)
    }

    // Llamas pixel-art escalonadas (columnas de bloques) en Fase 1
    if (game?.phase === 'fuego' && heatN > 0.46) {
      const fCount = 7
      for (let i = 0; i < fCount; i++) {
        const fx = snap(bw * (0.34 + (i / (fCount - 1)) * 0.32))
        const base = snap(bh * 0.84)
        const maxSteps = Math.max(2, Math.round((3 + (heatN - 0.45) * 14) * (reduce ? 0.8 : 0.72 + 0.35 * Math.sin(now * 9.5 + i * 2.1))))
        for (let s = 0; s < maxSteps; s++) {
          const frac = s / maxSteps
          const cols = Math.max(1, Math.round((1 - frac) * 4))
          const sway = reduce ? 0 : Math.round(Math.sin(now * 8 + i * 1.7 + s * 0.6)) * px
          ctx.fillStyle = frac < 0.35 ? 'rgba(235,72,24,.78)' : frac < 0.72 ? 'rgba(255,168,42,.72)' : 'rgba(255,236,138,.62)'
          ctx.fillRect(fx - Math.floor(cols / 2) * px + sway, base - (s + 1) * px * 2, cols * px, px * 2)
        }
      }
    }
    ctx.restore()
  }

  function drawWind() {
    const { bw, bh } = L
    const px = Math.max(3, Math.round(bw / 320))
    const snap = (v) => Math.round(v / px) * px
    // Ráfagas pixeladas de aire al abanicar
    for (let i = windGusts.length - 1; i >= 0; i--) {
      const g = windGusts[i]
      const u = (now - g.at) / g.dur
      if (u >= 1) {
        windGusts.splice(i, 1)
        continue
      }
      ctx.save()
      ctx.fillStyle = `rgba(255,246,216,${((1 - u) * 0.65).toFixed(2)})`
      for (let k = -1; k <= 1; k++) {
        const y0 = snap(bh * (0.80 + k * 0.028))
        const x0 = snap(bw * (0.37 + u * 0.14))
        const len = snap(bw * (0.07 + u * 0.05))
        ctx.fillRect(x0, y0, len, px)
        ctx.fillRect(x0 + len + px * 2, y0 + k * px, px * 2, px)
      }
      ctx.restore()
    }
  }

  function drawCutSprite(id, cookP, w, h) {
    const rawIm = propImgs[`${id}_raw`]
    const cookIm = propImgs[`${id}_cooked`]
    const cookedRatio = clamp((cookP - 0.18) / 0.76, 0, 1)
    const burnRatio = clamp((cookP - 1.02) / 0.28, 0, 1)

    // Si los sprites Pixar están cargados, cross-fade real crudo -> dorado a punto
    if (rawIm?.complete && rawIm.naturalWidth && cookIm?.complete && cookIm.naturalWidth) {
      if (cookedRatio < 0.99) drawImgCentered(rawIm, 0, 0, w, h, 1)
      if (cookedRatio > 0.01) drawImgCentered(cookIm, 0, 0, w, h, cookedRatio)
      if (burnRatio > 0.01) {
        // Oscurecimiento cálido progresivo si se pasa de punto
        ctx.save()
        ctx.fillStyle = `rgba(20,10,6,${burnRatio * 0.58})`
        ctx.beginPath()
        ctx.ellipse(0, 0, w * 0.38, h * 0.30, -0.25, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }
      return
    }
    // Fallback mínimo solo en tests headless sin imágenes
    ctx.fillStyle = cookedRatio > 0.5 ? '#8f4a26' : '#d9636b'
    ctx.beginPath()
    ctx.ellipse(0, 0, w * 0.36, h * 0.26, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  function drawCutMeter(c, cx, cy, sz) {
    const ready = c.p >= 0.82 && c.p <= 1.04
    const danger = c.p > 1.04
    const barW = Math.round(sz * 0.68)
    const barH = Math.max(8, Math.round(sz * 0.075))
    const dotS = Math.max(5, Math.round(barH * 0.72))
    const x0 = Math.round(cx - barW / 2)
    const y0 = Math.round(cy - sz * 0.54)

    // Marco rectangular HD-2D de hierro + 2 indicadores reales de lado (1/2 vs 2/2) + barra de punto
    ctx.save()
    const padL = dotS * 2 + 10
    ctx.fillStyle = 'rgba(26,13,9,.92)'
    ctx.strokeStyle = danger ? '#ff5d3b' : ready ? '#ffd443' : '#c89b52'
    ctx.lineWidth = ready || danger ? 2.5 : 1.5
    ctx.fillRect(x0 - padL, y0 - 4, barW + padL + 5, barH + 8)
    ctx.strokeRect(x0 - padL, y0 - 4, barW + padL + 5, barH + 8)

    // 2 cuadraditos de lado (lado 1 = 1 lleno + 1 vacío; lado 2 = 2 llenos)
    for (let d = 0; d < 2; d++) {
      const dx = x0 - padL + 4 + d * (dotS + 2)
      const dy = y0 + Math.floor((barH - dotS) / 2)
      const filled = d === 0 || c.side >= 2
      ctx.fillStyle = filled ? '#ffd443' : 'rgba(255,244,210,.22)'
      ctx.fillRect(dx, dy, dotS, dotS)
    }

    // Zona dorada objetivo (0.82..1.02 sobre 1.3)
    const zStart = x0 + Math.round((0.82 / 1.3) * barW)
    const zW = Math.max(4, Math.round(((1.02 - 0.82) / 1.3) * barW))
    ctx.fillStyle = 'rgba(255,212,67,.38)'
    ctx.fillRect(zStart, y0, zW, barH)

    // Progreso actual
    const fillW = Math.round(clamp(c.p / 1.3, 0, 1) * barW)
    ctx.fillStyle = danger ? '#e53822' : ready ? '#ffd443' : c.p >= 0.6 ? '#7ad972' : '#e08b63'
    ctx.fillRect(x0, y0, fillW, barH)

    // Tecla 1-4 discreta en escritorio (pointer: fine)
    if (!isTouch) {
      const kw = 14
      const kx = x0 + barW + 8
      const ky = y0 - 3
      ctx.fillStyle = 'rgba(26,13,9,.88)'
      ctx.fillRect(kx, ky, kw, barH + 6)
      ctx.strokeStyle = '#c89b52'
      ctx.lineWidth = 1
      ctx.strokeRect(kx, ky, kw, barH + 6)
      ctx.font = `900 ${Math.max(10, Math.round(barH))}px Nuni,sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#fff4d2'
      ctx.fillText(String(c.slot + 1), kx + kw / 2, ky + (barH + 6) / 2)
      ctx.textBaseline = 'alphabetic'
    }

    // Placa de alto contraste para ¡VUELTA! / ¡A LA TABLA! / ¡SACALO!
    if (ready || danger) {
      const pulse = reduce ? 1 : 1 + 0.06 * Math.sin(now * 14)
      const fz = Math.max(12, Math.round(sz * 0.13))
      const txt = danger ? '¡SACALO!' : c.side === 1 ? '¡VUELTA!' : '¡A LA TABLA!'
      ctx.translate(cx, y0 - 14)
      ctx.scale(pulse, pulse)
      ctx.font = `400 ${fz}px Lilita,sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const tw = Math.ceil(ctx.measureText(txt).width) + 14
      const th = fz + 8
      ctx.fillStyle = danger ? '#9e1f12' : '#2b140d'
      ctx.fillRect(-tw / 2, -th / 2, tw, th)
      ctx.strokeStyle = danger ? '#fff4d2' : '#ffd443'
      ctx.lineWidth = 2
      ctx.strokeRect(-tw / 2, -th / 2, tw, th)
      ctx.fillStyle = danger ? '#fff8e2' : '#ffd443'
      ctx.fillText(txt, 0, 1)
    }
    ctx.restore()
  }

  function drawServedBoard() {
    if (!servedBoard.length) return
    const sz = L.cutSize * 0.64
    for (const item of servedBoard) {
      const dest = L.boardSlots[item.slotIdx % L.boardSlots.length]
      const age = now - item.landedAt
      const settle = age < 0.28 && !reduce ? Math.sin((age / 0.28) * Math.PI) * 0.14 : 0
      ctx.save()
      ctx.translate(dest.x, dest.y)
      // Sombra real sobre la tabla de madera
      ctx.fillStyle = 'rgba(30,14,6,.42)'
      ctx.beginPath()
      ctx.ellipse(0, sz * 0.18, sz * 0.42, sz * 0.18, dest.rot, 0, Math.PI * 2)
      ctx.fill()
      ctx.rotate(dest.rot)
      ctx.scale(1 + settle, 1 - settle)
      drawCutSprite(item.id, 0.94, sz, sz * 0.88)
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
          const sc = lerp(1.05, 0.64, e)
          ctx.translate(x, y)
          ctx.rotate(lerp(s.rot, v.leave.rot + 0.35, e))
          ctx.scale(sc, sc)
          drawCutSprite(c.id, 0.94, sz, sz * 0.88)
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
      let visualP = c.side === 1 ? c.p : Math.max(v.topP, c.p * 0.92)
      if (fAge < 0.38 && !reduce) {
        const u = fAge / 0.38
        dy -= Math.sin(u * Math.PI) * sz * 0.62
        const flipCos = Math.cos(u * Math.PI)
        sy *= Math.max(0.18, Math.abs(flipCos))
        sx *= 1 + Math.sin(u * Math.PI) * 0.14
        rot += Math.sin(u * Math.PI) * 0.25
        if (u < 0.5) visualP = v.topP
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
      ctx.fillStyle = `rgba(12,6,4,${0.54 * liftFactor})`
      ctx.beginPath()
      ctx.ellipse(0, sz * 0.18, sz * 0.40 * liftFactor, sz * 0.16 * liftFactor, s.rot, 0, Math.PI * 2)
      ctx.fill()

      // Halo dorado de telégrafo cuando entra en «¡A punto!»
      if ((ready || danger) && !reduce) {
        const glowP = 0.55 + 0.45 * Math.sin(now * (danger ? 16 : 9))
        ctx.save()
        ctx.globalCompositeOperation = 'lighter'
        const rg = ctx.createRadialGradient(0, dy, sz * 0.1, 0, dy, sz * 0.62)
        rg.addColorStop(0, danger ? `rgba(255,70,40,${0.48 * glowP})` : `rgba(255,222,85,${0.48 * glowP})`)
        rg.addColorStop(1, 'rgba(255,180,40,0)')
        ctx.fillStyle = rg
        ctx.beginPath()
        ctx.arc(0, dy, sz * 0.62, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      ctx.translate(0, dy)
      ctx.rotate(rot)
      drawCutSprite(c.id, visualP, w, h)
      ctx.restore()

      drawCutMeter(c, s.x, s.y + dy * 0.3, sz)
    }
  }

  function drawTongsFx() {
    if (!tongFx || reduce) return
    const age = now - tongFx.at
    if (age > 0.34) {
      tongFx = null
      return
    }
    const u = age / 0.34
    const im = propImgs.pinzas
    const sz = L.cutSize * 1.15
    const pinch = Math.sin(u * Math.PI)
    const x = tongFx.x + (1 - pinch) * 34
    const y = tongFx.y - 26 - pinch * 18
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(-0.45 + pinch * 0.25)
    ctx.globalAlpha = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3
    drawImgCentered(im, 0, 0, sz * 0.78, sz)
    ctx.restore()
  }

  function drawParticles() {
    const px = Math.max(3, Math.round(L.bw / 320))
    const snap = (v) => Math.round(v / px) * px
    for (const p of particles) {
      const k = clamp(p.life / p.max, 0, 1)
      const sx = snap(p.x)
      const sy = snap(p.y)
      ctx.save()
      if (p.kind === 'spark') {
        ctx.globalCompositeOperation = 'lighter'
        ctx.fillStyle = `rgba(255,${Math.round(lerp(110, 240, k))},85,${k.toFixed(2)})`
        const sz = px * (k > 0.55 ? 2 : 1)
        ctx.fillRect(sx, sy, sz, sz)
      } else if (p.kind === 'star') {
        // Destello pixel-art en cruz (+)
        ctx.fillStyle = `rgba(255,224,92,${k.toFixed(2)})`
        const arm = px * (k > 0.45 ? 2 : 1)
        ctx.fillRect(sx - arm, sy, arm * 2 + px, px)
        ctx.fillRect(sx, sy - arm, px, arm * 2 + px)
        ctx.fillStyle = `rgba(255,252,224,${k.toFixed(2)})`
        ctx.fillRect(sx, sy, px, px)
      } else if (p.kind === 'steam') {
        ctx.fillStyle = `rgba(255,246,232,${(k * 0.34).toFixed(2)})`
        const sz = snap(p.r * (1.8 - k * 0.6)) + px
        ctx.fillRect(sx - Math.floor(sz / 2), sy - Math.floor(sz / 2), sz, sz)
      } else {
        ctx.fillStyle = `rgba(38,26,20,${(k * 0.46).toFixed(2)})`
        const sz = snap(p.r * (2.0 - k * 0.7)) + px
        ctx.fillRect(sx - Math.floor(sz / 2), sy - Math.floor(sz / 2), sz, sz)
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
    drawWind()
    drawTongsFx()
    drawParticles()

    ctx.restore()
  }

  // ---------- Loop principal ----------
  function tick(ts) {
    if (destroyed) return
    raf = win.requestAnimationFrame(tick)
    const rawDt = lastTs === null ? 0.016 : clamp((ts - lastTs) / 1000, 0, 0.5)
    lastTs = ts
    if (paused || pausa.activa) return

    now += rawDt
    asador.update(now, mode === 'play' && Boolean(game?.lois.active))

    // Popups DOM vencidos
    for (let i = popList.length - 1; i >= 0; i--) {
      if (now >= popList[i].until) {
        popList[i].node.remove()
        popList.splice(i, 1)
      }
    }

    // Pausa de impacto: el juego va lento y después recupera ese tiempo;
    // temblor y partículas siguen en tiempo real.
    const dt = feel.advance(rawDt)
    animas.tick(dt)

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
          } else if (c.p > 0.35 && rand() < rawDt * 4.2) {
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
      animas.destruir()
      feel.destroy()
      ac.abort()
      ro?.disconnect?.()
      if (raf) win.cancelAnimationFrame?.(raf)
      raf = 0
      root.remove()
    },
  }
}
