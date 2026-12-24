/**
 * Cap. 4 · 13:00 · «¡Quilombo con las mellis!» — vista AAA.
 *
 * Escenario 16:9 bloqueado al pixel sobre `cap4-sillitas.webp`. Ema, Valen, las sillitas
 * y los objetos son sprites del DOM (`props/cap4/*.webp`); mientras un `.webp` no exista,
 * su `onerror` muestra una ficha estilo Nintendo en el mismo lugar.
 * El Canvas solo pinta luz, estelas, gotitas, corazones y partículas.
 *
 * Toda la lógica determinística vive en ./cap4-reglas.mjs.
 * Contrato: mountChapter({ container, audio, cast, context, onResult, onFinish, onExit }) → { destroy() }
 */
import {
  TWINS,
  RULES,
  HUMOR_LABEL,
  LINES,
  createMellis,
  step,
  tapTwin,
  tapShare,
  tapCarne,
  tapContext,
  drainEvents,
  remaining,
  urgency,
  humorZone,
  vasoArc,
  carnePath,
  toFinishPayload,
} from './cap4-reglas.mjs'
import { getBackdrop } from './fondos.mjs'
import { createPausa } from './pausa.mjs'
import { createFeel } from './feel.mjs'
import { prefersReducedMotion } from './contrato.mjs'
import { ANIMAS, ANIMA_CSS, crearAnimas } from './anima.mjs'

const FONT_LILITA = new URL('../vendor/lilita-one-latin-400-normal.woff2', import.meta.url).href
const FONT_NUNI = new URL('../vendor/nunito-latin-900-normal.woff2', import.meta.url).href
// getBackdrop devuelve la ruta relativa a dist/; se ancla al módulo para no depender de la página
const BACKDROP = getBackdrop('cap4')
const BACKDROP_URL = BACKDROP ? new URL(`../${BACKDROP}`, import.meta.url).href : ''
const propUrl = (name) => new URL(`./props/cap4/${name}.webp`, import.meta.url).href

// Manifest de props Pixar AAA + 6 poses animadas integradas en sillita por melli + 3 humores de Kichi
const PROPS = Object.freeze({
  sillita_madera: Object.freeze({ glyph: '', label: 'Sillita' }),
  cuchara_pure: Object.freeze({ glyph: '🥄', label: 'Puré' }),
  vaso_volando: Object.freeze({ glyph: '🥤', label: 'Vasito' }),
  tenedor_carne: Object.freeze({ glyph: '🍖', label: 'Carne' }),
  juguete_peluche: Object.freeze({ glyph: '🧸', label: 'Peluche' }),
})
const GESTOS = Object.freeze(['quieta', 'pide', 'boca', 'mastica', 'beso', 'aplaude', 'puchero', 'llora'])
const KICHI_MOOD_URL = Object.freeze({
  calmo: propUrl('kichi_calmo'),
  fruncido: propUrl('kichi_fruncido'),
  cabron: propUrl('kichi_cabron'),
})

// Coordenadas normalizadas sobre el lienzo 16:9 exacto de cap4-sillitas.webp
const SEAT = Object.freeze({ ema: 0.34, valen: 0.66 })
const CHAIR = Object.freeze({ top: 0.37, tray: 0.655, base: 0.905, width: 0.245 })
const HEAD_NY = 0.48
const MOUTH_NY = 0.535
const TRAY_CUP_OFFSET_NY = -0.045
const SHARE = Object.freeze({ nx: 0.5, ny: 0.255 })
const TOY_NY = 0.73
const LUISA = Object.freeze({ alto: 0.43, aspecto: 290 / 420, mano: Object.freeze({ x: 0.84, y: 0.5 }) }) // proporciones del dibujo

// Lamparitas reales de la guirnalda del fondo (px sobre 1280×720)
const BULBS = Object.freeze([
  [61, 76], [181, 113], [263, 115], [306, 109], [348, 98], [388, 82], [424, 80], [460, 97],
  [498, 107], [738, 111], [854, 81], [1019, 114], [1102, 111], [1218, 76], [482, 161], [397, 184],
])

const ICON_BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const ICON_SOUND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 9h4l5-4v14l-5-4h-4z" fill="currentColor"/><path d="M16 8.5a5 5 0 010 7M18.8 6a8.6 8.6 0 010 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
const ICON_MUTED = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 9h4l5-4v14l-5-4h-4z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>'

const CSS = `
@font-face{font-family:Lilita;src:url(${FONT_LILITA})}
@font-face{font-family:Nuni;src:url(${FONT_NUNI});font-weight:900}
.c4{position:absolute;inset:0;overflow:hidden;overflow:clip;background:#3a2015;color:#fff4d2;font:900 clamp(14px,2.5vh,20px)/1.2 Nuni,sans-serif;-webkit-user-select:none;user-select:none;touch-action:manipulation;-webkit-tap-highlight-color:transparent;isolation:isolate}
.c4 *{box-sizing:border-box}
.c4 [hidden]{display:none!important}
.c4-ambient{position:absolute;inset:-24px;background:${BACKDROP_URL ? `url(${BACKDROP_URL}) center/cover no-repeat` : '#5a3322'};filter:blur(20px) brightness(.55) saturate(1.1);transform:scale(1.06)}
.c4-stage{position:absolute;inset:0;will-change:transform}
.c4-board{position:absolute;overflow:hidden;box-shadow:0 0 60px #140a06aa}
.c4-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;pointer-events:none}
.c4-vignette{position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(30,16,8,.5) 0%,rgba(30,16,8,0) 20%,rgba(18,12,8,0) 78%,rgba(18,10,6,.42) 100%)}
.c4-canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:5}

/* HUD superior */
.c4-hud{position:absolute;z-index:11;left:0;right:0;top:0;display:flex;align-items:center;gap:10px;padding:max(10px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) 0 max(12px,env(safe-area-inset-left));pointer-events:none}
.c4-hud>*{pointer-events:auto}
.c4-btn{font:400 1em/1 Lilita,sans-serif;color:#49281f;background:#fff4d2;border:0;border-radius:14px;min-width:48px;min-height:48px;padding:0 .95em;box-shadow:0 .2em #8d482a,0 .32em .45em #0007;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:.38em;transition:transform .09s,box-shadow .09s,filter .12s}
.c4-btn:hover{filter:brightness(1.04)}
.c4-btn:active{transform:translateY(.14em) scale(.97);box-shadow:0 .06em #8d482a,0 .12em .2em #0007}
.c4-btn:focus-visible,.c4-hit:focus-visible{outline:3.5px solid #ffd443;outline-offset:3px}
.c4-btn--gold{background:linear-gradient(180deg,#ffe46b 0%,#ffc933 100%)}
.c4-icon{width:48px;height:48px;padding:0;flex:none;border-radius:50%}
.c4-icon svg{width:25px;height:25px}
.c4-title{flex:1;min-width:0;text-align:center;font:400 clamp(18px,4vh,30px)/1.15 Lilita,sans-serif;color:#fff4d2;-webkit-text-stroke:.13em #49281f;paint-order:stroke fill;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;filter:drop-shadow(0 .07em #5b2817)}
.c4-title small{color:#ffd443;font-size:max(12px,.64em);margin-right:.35em}
.c4-clock{flex:none;min-width:4.4em;height:42px;border-radius:99px;background:#2a1711e8;border:2.5px solid #ffd44388;display:inline-flex;align-items:center;justify-content:center;padding:0 .85em;font-size:.95em;box-shadow:0 4px 10px #0006;font-variant-numeric:tabular-nums}
.c4-clock.is-low{background:#a62f1bf2;border-color:#ffe37c;animation:c4pulse .55s ease-in-out infinite alternate}

/* Contadores arriba-izquierda */
.c4-tally{position:absolute;z-index:6;left:max(12px,env(safe-area-inset-left));top:68px;display:flex;flex-direction:column;align-items:flex-start;gap:6px;pointer-events:none}
.c4-count{background:#2a1711e0;border:2px solid #ffd44388;border-radius:99px;padding:.24em .75em;font:400 max(12px,.8em)/1.1 Lilita,sans-serif;box-shadow:0 4px 10px #0005;white-space:nowrap}
.c4-count b{color:#ffd443;font-weight:400;margin-left:.3em}

/* Tarjetas-reacción del elenco */
.c4-cast-card{position:absolute;z-index:7;display:flex;align-items:center;gap:8px;padding:4px 11px 4px 4px;border-radius:30px;background:rgba(32,19,14,.86);border:2.5px solid #ffd44388;box-shadow:0 6px 16px rgba(0,0,0,.45);pointer-events:none;transition:transform .24s cubic-bezier(.22,1.3,.36,1),opacity .2s,border-color .2s,background .2s}
.c4-cast-card.is-quiet{opacity:.88;transform:translate3d(var(--jx,0px),0,0) scale(.94)}
.c4-cast-card.is-speaking{opacity:1;border-color:#ffd443;transform:translate3d(var(--jx,0px),0,0) scale(1.03)}
.c4-cast-card.is-alert{border-color:#ff724c;background:rgba(132,28,14,.95);transform:translate3d(var(--jx,0px),0,0) scale(1.08)}
.c4-avatar{width:clamp(40px,7.2vh,58px);height:clamp(40px,7.2vh,58px);border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff 0%,#f5dfb0 100%);border:2.5px solid #fff4d2;overflow:hidden;flex:none;display:grid;place-items:center;box-shadow:0 3px 8px #0006}
.c4-avatar img{width:94%;height:94%;object-fit:contain;display:block}
.c4-kichi .c4-avatar img{width:100%;height:100%;object-fit:cover;object-position:50% 15%;transform:scale(1.12);transform-origin:50% 22%}
.c4-kichi.is-mood-pop .c4-avatar{animation:c4moodpop .34s cubic-bezier(.22,1.4,.36,1)}
.c4-cast-copy{min-width:0;line-height:1.15}
.c4-cast-name{display:block;font:400 max(12px,.78em)/1 Lilita,sans-serif;color:#ffd443;letter-spacing:.02em}
.c4-cast-line{display:block;font-size:max(12px,.76em);white-space:normal;overflow-wrap:break-word}
.c4-mery{left:max(12px,env(safe-area-inset-left));bottom:16px;max-width:min(242px,22.5vw);transform-origin:0 100%}
.c4-kichi{right:max(12px,env(safe-area-inset-right));top:68px;width:min(312px,33vw);border-radius:24px;transform-origin:100% 0;padding:6px 12px 6px 6px;will-change:transform}
.c4-kichi .c4-cast-copy{flex:1}
.c4-kichi .c4-avatar{transition:box-shadow .2s,border-color .2s}
.c4-kichi[data-zone=fruncido] .c4-avatar{border-color:#ffb020;box-shadow:0 0 0 3px #ffb02066}
.c4-kichi[data-zone=cabron]{border-color:#ff724c}
.c4-kichi[data-zone=cabron] .c4-avatar{border-color:#ff4b2b;background:radial-gradient(circle at 35% 30%,#ffd2b8,#ff7a52);box-shadow:0 0 0 4px #ff4b2b66,0 0 18px #ff4b2baa}
.c4-mood-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin:1px 0 3px}
.c4-mood-state{font:400 max(12px,.78em)/1 Lilita,sans-serif;color:#9af07a}
.c4-kichi[data-zone=fruncido] .c4-mood-state{color:#ffc84a}
.c4-kichi[data-zone=cabron] .c4-mood-state{color:#ff9a7c}
.c4-mood{position:relative;height:12px;border-radius:99px;border:2px solid #fff4d2;background:linear-gradient(90deg,#4cc15e 0 35%,#f5b32b 35% 70%,#e5432a 70%);margin-bottom:4px}
.c4-mood i{position:absolute;top:-5px;bottom:-5px;width:9px;margin-left:-4.5px;border-radius:5px;background:#fff7da;border:2.5px solid #49281f;box-shadow:0 2px 5px #0009}

/* Mellis: personaje y sillita de una sola pieza, dibujados cuadro por cuadro (anima.mjs) */
.c4-seat{position:absolute;z-index:2;pointer-events:none}
.c4-grande{position:absolute;z-index:1;pointer-events:none;transform:scaleX(-1);filter:drop-shadow(0 5px 6px #24100766)}
.c4-grande::before{content:'';position:absolute;left:-12%;right:-12%;bottom:-2.5%;height:8%;border-radius:50%;background:radial-gradient(closest-side,rgba(28,11,4,.7),rgba(34,14,6,.4) 55%,rgba(34,14,6,0))}
.c4-shadow{position:absolute;z-index:0;border-radius:50%;background:radial-gradient(closest-side,rgba(28,11,4,.72),rgba(34,14,6,.44) 50%,rgba(34,14,6,.16) 76%,rgba(34,14,6,0));filter:blur(2px);pointer-events:none}
.c4-girl-rig{position:absolute;inset:0;transform-origin:50% 94%;will-change:transform}
.c4-girl-rig .anima{filter:drop-shadow(0 9px 11px rgba(32,14,6,.36))}
.c4-chair-ficha{position:absolute;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.1em;border-radius:28%;background:linear-gradient(180deg,#fff9e4,#fff4d2 55%,#f1d9a0);border:5px solid #49281f;box-shadow:inset 0 0 0 4px #ffd443,0 7px 0 #8d482a,0 14px 18px #2a120866;color:#49281f;font:400 clamp(12px,2.2vh,16px)/1 Lilita,sans-serif}
.c4-chair-ficha b{font:400 4.2em/.95 Lilita,sans-serif;color:#c9496d}
.c4-seat--valen .c4-chair-ficha b{color:#8a5bb0}

.c4-plate{position:absolute;z-index:4;transform:translate(-50%,-50%);display:flex;align-items:center;gap:7px;padding:3px 10px 3px 4px;border-radius:99px;background:#2a1711ee;border:2px solid #ffd44399;font:400 clamp(12px,2.3vh,17px)/1 Lilita,sans-serif;white-space:nowrap;pointer-events:none;box-shadow:0 4px 10px #0006}
.c4-calma{width:clamp(44px,6vw,78px);height:9px;border-radius:99px;background:#0006;border:1.5px solid #fff4d2aa;overflow:hidden}
.c4-calma i{display:block;height:100%;border-radius:99px;background:#7ad972}
.c4-key{display:inline-grid;place-items:center;min-width:1.55em;height:1.55em;padding:0 .35em;border-radius:.45em;background:#fff4d2;color:#49281f;font:400 .86em/1 Lilita,sans-serif;box-shadow:0 .14em #b98b52}

/* Sprites de objetos y su ficha de reemplazo */
.c4-prop{position:relative;display:block;width:100%;height:100%;will-change:transform}
.c4-prop img{width:100%;height:100%;object-fit:contain;display:block;filter:drop-shadow(0 5px 5px #2a120866)}
.c4-ficha{position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 36% 28%,#fffdf2,#fff4d2 60%,#f0d596);border:4px solid #49281f;box-shadow:inset 0 0 0 3px #ffd443,0 5px 0 #8d482a,0 9px 14px #0006;color:#49281f;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1}
.c4-ficha b{font-weight:400;font-size:clamp(22px,5vh,38px);line-height:1.05}
.c4-ficha span{font:400 clamp(12px,1.75vh,13px)/1 Lilita,sans-serif}

/* Zonas táctiles (sin la sombra terracota global de los botones) */
.c4-hit{position:absolute;background:transparent;border:0;box-shadow:none!important;padding:0;cursor:pointer;border-radius:24px;color:inherit;transition:none}
.c4-hit:active{transform:none}
.c4-hit[disabled]{cursor:default}
.c4-twin{z-index:6}
.c4-vaso,.c4-fork{z-index:8;border-radius:50%}
.c4-vaso[disabled],.c4-fork[disabled]{pointer-events:none}
.c4-need{position:absolute;border-radius:50%;padding:6px;box-shadow:0 6px 14px #0007;transform-origin:50% 100%}
.c4-need::after{content:'';position:absolute;bottom:-7px;width:18px;height:18px;border-radius:4px;background:#fff4d2;transform:rotate(45deg);z-index:-1}
.c4-need--ema::after{left:14%}
.c4-need--valen::after{right:14%}
.c4-need-in{display:block;width:100%;height:100%;border-radius:50%;background:#fff9e6;overflow:hidden;padding:3px}
.c4-need .c4-ficha{border:0;background:none;box-shadow:none}
.c4-toy{position:absolute;z-index:5;pointer-events:none}
.c4-share{position:absolute;z-index:9;flex-direction:column;gap:.12em;padding:.24em .48em .62em;border-radius:20px;font-size:clamp(14px,2.7vh,21px);line-height:1.04;text-align:center;box-shadow:none!important;border:4px solid #49281f;transition:none}
.c4-share .c4-key{font-size:max(12px,.52em)}
.c4-share-ring{position:absolute;left:10px;right:10px;bottom:6px;height:6px;border-radius:99px;background:#49281f33;overflow:hidden}
.c4-share-ring i{display:block;height:100%;background:#c93118;border-radius:99px}

/* Luisa asomándose por la izquierda */
.c4-luisa{z-index:6;border-radius:24px}
.c4-luisa-face{position:absolute;inset:0;display:block;transform-origin:20% 100%}
.c4-luisa-face img{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;display:block;filter:drop-shadow(0 6px 10px rgba(0,0,0,.45))}
.c4-luisa .c4-tag{bottom:16%;left:46%}
.c4-tag{position:absolute;left:50%;bottom:-12px;transform:translateX(-50%);white-space:nowrap;background:linear-gradient(180deg,#ff6a3d,#c93118);color:#fff4d2;border:2.5px solid #fff4d2;border-radius:99px;padding:.2em .62em;font:400 clamp(12px,2.2vh,17px)/1 Lilita,sans-serif;box-shadow:0 4px 10px #0007;display:inline-flex;align-items:center;gap:.32em}
.c4-luisa-say{position:absolute;z-index:8;background:#fff8e2;color:#49281f;border:2.5px solid #49281f;border-radius:14px;padding:.28em .56em;font:900 clamp(12px,1.85vh,14px)/1.16 Nuni,sans-serif;box-shadow:0 5px 12px #0006;pointer-events:none;text-align:left;overflow-wrap:break-word;transition:opacity .16s ease}
.c4-luisa-say::after{content:'';position:absolute;left:22px;bottom:-8px;width:11px;height:11px;background:#fff8e2;border-right:2.5px solid #49281f;border-bottom:2.5px solid #49281f;transform:rotate(45deg);z-index:-1}

/* Popups y banners */
.c4-pops{position:absolute;inset:0;z-index:10;pointer-events:none}
.c4-risa{position:absolute;left:50%;top:24%;transform:translate(-50%,-50%);padding:.34em .9em;border-radius:99px;background:#fff4d2;border:3px solid #49281f;color:#803e26;font:400 clamp(15px,3vh,23px)/1.1 Lilita,sans-serif;text-align:center;white-space:nowrap;pointer-events:none}
.c4-risa[hidden]{display:none}
.c4-need.is-espera{opacity:.45}
.c4-pop{position:absolute;transform:translate(-50%,-50%);font:400 clamp(17px,3.6vh,28px)/1 Lilita,sans-serif;color:#ffd443;-webkit-text-stroke:.13em #49281f;paint-order:stroke fill;white-space:nowrap;animation:c4pop .95s cubic-bezier(.16,1,.3,1) forwards;filter:drop-shadow(0 3px 4px #0007)}
.c4-pop--bad{color:#ff8668}
.c4-pop--good{color:#a8f77e}
.c4-pop--big{font-size:clamp(24px,5vh,40px)}
.c4-banner{position:absolute;left:50%;top:32%;transform:translate(-50%,-50%);font:400 clamp(30px,8.5vh,62px)/1 Lilita,sans-serif;color:#ffd443;-webkit-text-stroke:.12em #49281f;paint-order:stroke fill;white-space:nowrap;animation:c4banner 1.25s cubic-bezier(.2,1.2,.35,1) forwards;filter:drop-shadow(0 .08em #5b2817) drop-shadow(0 12px 24px #0008)}

/* Intro y cierre */
.c4-overlay{position:absolute;inset:0;z-index:12;display:grid;place-items:center;background:rgba(36,18,10,.72);backdrop-filter:blur(3px);padding:64px 14px 64px}
.c4-card{background:#fff4d2;color:#49281f;border:4px solid #49281f;border-radius:24px;box-shadow:0 8px 0 #8d482a,0 18px 40px #0009;padding:clamp(12px,2.8vh,26px) clamp(16px,2.8vw,30px);width:min(700px,100%);max-height:100%;overflow:auto;display:grid;grid-template-columns:auto 1fr;gap:clamp(12px,2.2vw,24px);align-items:center;animation:c4in .3s cubic-bezier(.22,1.25,.36,1)}
.c4-duo{display:flex;flex-direction:column;gap:6px}
.c4-duo span{position:relative;height:clamp(84px,22vh,156px);aspect-ratio:.64;display:block;filter:drop-shadow(0 8px 10px #49281f44)}
.c4-card h2{font:400 clamp(21px,4.8vh,36px)/1 Lilita,sans-serif;margin:.1em 0 .2em;color:#803e26}
.c4-card p{margin:.24em 0;font-size:.9em}
.c4-card ul{margin:.28em 0;padding-left:1.15em;font-size:.86em}
.c4-card li{margin:.18em 0}
.c4-kicker{font:400 max(12px,.78em) Lilita,sans-serif;color:#2f6f58;letter-spacing:.04em}
.c4-badge{display:inline-block;background:#2f6f58;color:#fff4d2;border-radius:99px;padding:.18em .7em;font-size:max(12px,.78em);margin-top:.25em}
.c4-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:.65em}
.c4-actions .c4-btn{min-height:50px;font-size:1.05em}
.c4-stars{font:400 clamp(30px,7vh,54px)/1 Lilita,sans-serif;color:#d9c59a;letter-spacing:.06em}
.c4-stars span{display:inline-block}
.c4-stars .on{color:#ffd443;-webkit-text-stroke:.06em #49281f;animation:c4star .48s cubic-bezier(.34,1.56,.64,1) backwards}
.c4-chip{display:inline-block;background:#49281f;color:#fff4d2;border-radius:99px;padding:.16em .65em;margin:.22em .25em 0 0;font-size:max(12px,.78em)}
.c4-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}

@keyframes c4pop{0%{opacity:0;transform:translate(-50%,-25%) scale(.45)}18%{opacity:1;transform:translate(-50%,-68%) scale(1.14)}34%{transform:translate(-50%,-82%) scale(1)}100%{opacity:0;transform:translate(-50%,-185%) scale(.96)}}
@keyframes c4banner{0%{opacity:0;transform:translate(-50%,-50%) scale(.35) rotate(-6deg)}20%{opacity:1;transform:translate(-50%,-50%) scale(1.1) rotate(-3deg)}35%{transform:translate(-50%,-50%) scale(1) rotate(-3deg)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-62%) scale(1) rotate(-3deg)}}
@keyframes c4pulse{0%{transform:scale(1)}100%{transform:scale(1.06)}}
@keyframes c4fade{0%{opacity:0}18%{opacity:1}78%{opacity:1}100%{opacity:0}}
@keyframes c4in{0%{opacity:0;transform:translateY(16px) scale(.94)}100%{opacity:1;transform:none}}
@keyframes c4star{0%{opacity:0;transform:scale(.2) rotate(-25deg)}70%{transform:scale(1.22)}100%{opacity:1;transform:none}}
@keyframes c4moodpop{0%{transform:scale(.82)}55%{transform:scale(1.16)}100%{transform:scale(1)}}

@media (pointer:coarse){.c4-key,.c4-hint-key{display:none}.c4-plate{padding-left:10px}}
@media (max-height:460px){
  .c4-hud{gap:7px;padding-top:max(6px,env(safe-area-inset-top))}
  .c4-clock{height:38px;font-size:.86em}
  .c4-tally{top:60px;gap:4px}
  .c4-count{font-size:12px}
  .c4-cast-card{padding:3px 9px 3px 3px;gap:6px}
  .c4-mery{bottom:10px;max-width:min(205px,24vw)}
  .c4-kichi{top:58px;width:min(232px,30vw);padding:4px 10px 4px 4px;border-radius:20px}
  .c4-avatar{width:36px;height:36px}
  .c4-cast-name,.c4-cast-line,.c4-mood-state{font-size:12px}
  .c4-mood{height:9px;margin-bottom:3px}
  .c4-ficha{border-width:3px;box-shadow:inset 0 0 0 2px #ffd443,0 3px 0 #8d482a,0 6px 10px #0006}
  .c4-chair-ficha{border-width:3.5px;box-shadow:inset 0 0 0 3px #ffd443,0 4px 0 #8d482a,0 8px 12px #2a120866}
  .c4-need{padding:4px}
  .c4-share{border-width:3px;border-radius:16px;font-size:clamp(12.5px,3.2vh,16px);padding:.2em .42em .62em}
  .c4-share-ring{bottom:5px;height:5px}
  .c4-share .c4-key{display:none}
  .c4-luisa-say{padding:.22em .46em;font-size:12px;border-width:2px;border-radius:11px}
  .c4-overlay{padding:54px 12px 58px}
  .c4-card{width:min(600px,calc(100% - 100px));padding:10px 18px}
  .c4-card p,.c4-card ul{font-size:12.5px}
  .c4-actions{margin-top:.4em}
  .c4-actions .c4-btn{min-height:46px}
  .c4-cast-card.is-quiet{transform:translate3d(var(--jx,0px),0,0)}
}
.c4--rm .c4-pop,.c4--rm .c4-banner{animation-name:c4fade}
.c4--rm .c4-card,.c4--rm .c4-stars .on,.c4--rm .c4-clock.is-low,.c4--rm .c4-kichi.is-mood-pop .c4-avatar{animation:none}
.c4--rm .c4-cast-card,.c4--rm .c4-btn{transition:none}
@media (prefers-reduced-motion:reduce){
  .c4-pop,.c4-banner{animation-name:c4fade}
  .c4-card,.c4-stars .on,.c4-clock.is-low,.c4-kichi.is-mood-pop .c4-avatar{animation:none}
  .c4-cast-card,.c4-btn{transition:none}
}
`

const TAU = Math.PI * 2
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const lerp = (a, b, t) => a + (b - a) * t
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3)
const easeInOut = (t) => {
  const x = clamp(t, 0, 1)
  return x * x * (3 - 2 * x)
}
const easeOutBack = (t) => {
  const c1 = 1.70158
  const c3 = c1 + 1
  const x = clamp(t, 0, 1) - 1
  return 1 + c3 * x * x * x + c1 * x * x
}

const NAMES = { ema: 'Ema', valen: 'Valen', kichi: 'Kichi', mami: 'Luisa', mery: 'Mery' }
const KICHI_IDLE = { calmo: 'Por ahora, tranquilo', fruncido: 'Mmm... los estoy mirando', cabron: '¡No me hablen!' }

// Tiempos internos de las reacciones (s desde el toque, dentro de RULES.comiendo / RULES.beso)
const SPOON_FLIGHT = 0.52
const KISS_AT = 0.5
// El cuadro del beso cae en KISS_AT y el aplauso termina con el gesto de las reglas
const BESO_RITMO = ANIMAS['ema-beso'].ms.slice(0, 4).reduce((x, y) => x + y, 0) / 1000 / KISS_AT

export function mountChapter({ container, audio, cast, context = {}, onResult, onFinish, onExit } = {}) {
  if (!container) throw new TypeError('cap4-mellis: falta container')
  const doc = container.ownerDocument || globalThis.document
  const win = doc.defaultView || globalThis
  const ac = new AbortController()
  const { signal } = ac
  const reduce = prefersReducedMotion() || Boolean(win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)
  const mesaLista = context?.mesaLista === true

  const sfx = (name, ...args) => {
    try {
      audio?.[name]?.(...args)
    } catch {
      /* el audio nunca rompe la partida */
    }
  }
  const pose = (id, p = 'idle') => cast?.pose?.(id, p) || ''
  const portrait = (id) => cast?.portrait?.(id) || pose(id)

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
    img.addEventListener('error', () => { img.style.visibility = 'hidden' }, { signal })
    img.src = src
    return img
  }
  /** Sprite pactado; la ficha Nintendo aparece únicamente si el .webp falla. */
  function makeProp(name) {
    const wrap = el('span', 'c4-prop', { 'data-prop': name, 'aria-hidden': 'true' })
    const img = el('img', '', { alt: '', draggable: 'false', decoding: 'async' })
    const ficha = el('span', 'c4-ficha', { 'data-ficha': name })
    ficha.append(el('b', '', { text: PROPS[name].glyph }), el('span', '', { text: PROPS[name].label }))
    ficha.hidden = true
    img.addEventListener('error', () => {
      img.hidden = true
      ficha.hidden = false
    }, { signal })
    img.src = propUrl(name)
    wrap.append(img, ficha)
    return wrap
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
  function place(node, x, y, w, h) {
    const st = node.style
    st.left = `${Math.round(x)}px`
    st.top = `${Math.round(y)}px`
    st.width = `${Math.round(w)}px`
    st.height = `${Math.round(h)}px`
  }

  // ---------- Construcción DOM ----------
  const root = el('div', `c4${reduce ? ' c4--rm' : ''}`, { role: 'region', 'aria-label': 'Capítulo 4: ¡Quilombo con las mellis!' })
  const animas = crearAnimas({ doc, base: new URL('./animas', import.meta.url).href, reducido: reduce })
  const style = el('style', '', { text: ANIMA_CSS + CSS })
  const ambient = el('div', 'c4-ambient', { 'aria-hidden': 'true' })
  const stage = el('div', 'c4-stage')
  const board = el('div', 'c4-board')
  const bgImg = makeImg(BACKDROP_URL, '', 'c4-bg')
  const vignette = el('div', 'c4-vignette', { 'aria-hidden': 'true' })
  const canvas = el('canvas', 'c4-canvas', { 'aria-hidden': 'true' })
  const ctx = canvas.getContext('2d')
  board.append(bgImg, vignette, canvas)

  // Kichi y Mery, parados atrás de las sillitas: solo miran y reaccionan, no reciben toques.
  function makeGrande(id, claves, desfase) {
    const caja = el('div', 'c4-grande', { 'aria-hidden': 'true' })
    const actriz = animas.actor({ clave: `${id}-quieto`, estatico: pose(id), desfase })
    animas.precargar(claves)
    caja.append(actriz.node)
    board.append(caja)
    return { caja, actriz, pose: '', hasta: 0 }
  }
  const grandes = {
    mery: makeGrande('mery', ['mery-ataja', 'mery-calma'], 1.7),
    kichi: makeGrande('kichi', ['kichi-enoja'], 0.9),
  }

  // Una melli en su sillita + botón táctil + globito + vaso
  function makeTwinView(id, key) {
    const shadow = el('div', 'c4-shadow', { 'aria-hidden': 'true' })
    const seat = el('div', `c4-seat c4-seat--${id}`, { 'aria-hidden': 'true' })
    const rig = el('div', 'c4-girl-rig')
    const ficha = el('div', 'c4-chair-ficha', { 'data-ficha': 'sillita_madera' })
    ficha.append(el('b', '', { text: NAMES[id][0] }), el('span', '', { text: PROPS.sillita_madera.label }))
    ficha.hidden = true

    const actriz = animas.actor({ clave: `${id}-quieta`, estatico: propUrl(`${id}_idle`), desfase: id === 'ema' ? 0 : 2.4 })
    const foto = actriz.node.children[0]
    foto.setAttribute('data-prop', `${id}_idle`)
    foto.addEventListener('error', () => {
      foto.hidden = true
      ficha.hidden = false
    }, { signal })
    animas.precargar(GESTOS.map((g) => `${id}-${g}`))
    rig.append(actriz.node)
    seat.append(rig, ficha)

    const plate = el('div', 'c4-plate', { 'aria-hidden': 'true' })
    const calma = el('span', 'c4-calma')
    const calmaFill = el('i')
    calma.append(calmaFill)
    plate.append(el('span', 'c4-key', { text: key }), el('span', '', { text: NAMES[id] }), calma)

    const hit = el('button', 'c4-hit c4-twin', { type: 'button', 'data-act': `twin-${id}`, 'aria-label': NAMES[id] })
    const need = el('span', `c4-need c4-need--${id}`, { 'aria-hidden': 'true' })
    const needIn = el('span', 'c4-need-in')
    needIn.append(makeProp('cuchara_pure'))
    need.append(needIn)
    need.hidden = true
    hit.append(need)

    const spoon = el('div', 'c4-toy', { 'aria-hidden': 'true' })
    const spoonProp = makeProp('cuchara_pure')
    spoon.append(spoonProp)
    spoon.hidden = true

    const vaso = el('button', 'c4-hit c4-vaso', { type: 'button', 'data-act': `vaso-${id}`, 'aria-label': `Atajar el vaso de ${NAMES[id]}` })
    const vasoProp = makeProp('vaso_volando')
    vaso.append(vasoProp)
    vaso.hidden = true

    board.append(shadow, seat, plate, hit, spoon, vaso)
    return {
      id, shadow, seat, rig, actriz, ficha, plate, calmaFill, hit, need, spoon, spoonProp, vaso, vasoProp,
      ph: id === 'ema' ? 0 : 2.4, dir: id === 'ema' ? 1 : -1,
      needAt: -9, landed: false, kissed: false, grade: 'bien', from: null, spillAt: -9, label: '',
    }
  }
  const twins = { ema: makeTwinView('ema', '1'), valen: makeTwinView('valen', '2') }

  const toy = el('div', 'c4-toy', { 'aria-hidden': 'true' })
  const toyProp = makeProp('juguete_peluche')
  toy.append(toyProp)
  toy.hidden = true

  const shareBtn = el('button', 'c4-btn c4-btn--gold c4-share', { type: 'button', 'data-act': 'share', 'aria-label': '¡Hay que compartir!' })
  const shareRing = el('span', 'c4-share-ring', { 'aria-hidden': 'true' })
  const shareFill = el('i')
  shareRing.append(shareFill)
  shareBtn.append(el('span', '', { text: '¡Hay que compartir!' }), el('span', 'c4-key', { text: 'Espacio', 'aria-hidden': 'true' }), shareRing)
  shareBtn.hidden = true

  // Luisa (Mami) entra por la izquierda con el tenedor
  const luisaBtn = el('button', 'c4-hit c4-luisa', { type: 'button', 'data-act': 'luisa', 'aria-label': 'Frenar a Luisa: está por darles carne' })
  const luisaFace = el('span', 'c4-luisa-face')
  // Al salir la carne le queda la mano vacía: el tenedor que vuela es otro botón
  const luisaDibujos = { oferta: makeImg(pose('mami', 'oferta'), ''), mano: makeImg(pose('mami', 'mano'), '') }
  luisaDibujos.mano.hidden = true
  luisaFace.append(...Object.values(luisaDibujos))
  const luisaTag = el('span', 'c4-tag', { 'aria-hidden': 'true' })
  luisaTag.append(el('span', '', { text: '¡Frenala!' }), el('span', 'c4-key', { text: 'Espacio' }))
  luisaBtn.append(luisaFace, luisaTag)
  luisaBtn.hidden = true
  const luisaSay = el('span', 'c4-luisa-say', { 'aria-hidden': 'true' })
  luisaSay.hidden = true
  const forkBtn = el('button', 'c4-hit c4-fork', { type: 'button', 'data-act': 'carne', 'aria-label': 'Apartar el tenedor con carne' })
  const forkProp = makeProp('tenedor_carne')
  forkBtn.append(forkProp)
  forkBtn.hidden = true

  const pops = el('div', 'c4-pops', { 'aria-hidden': 'true' })
  const risaMsg = el('div', 'c4-risa', { text: '¡Se tentaron! Esperá un segundo' })
  risaMsg.hidden = true

  board.append(toy, luisaBtn, luisaSay, forkBtn, shareBtn, risaMsg, pops)

  function makeCastCard(id, cls, defaultLine) {
    const card = el('div', `c4-cast-card ${cls} is-quiet`, { 'aria-hidden': 'true' })
    const av = el('div', 'c4-avatar')
    const avImg = makeImg(id === 'kichi' ? KICHI_MOOD_URL.calmo : portrait(id), NAMES[id])
    if (id === 'kichi') {
      avImg.addEventListener('error', () => {
        avImg.style.visibility = ''
        if (avImg.src !== portrait('kichi')) avImg.src = portrait('kichi')
      }, { signal })
    }
    av.append(avImg)
    const copy = el('div', 'c4-cast-copy')
    const nameEl = el('span', 'c4-cast-name', { text: NAMES[id] })
    const lineEl = el('span', 'c4-cast-line', { text: defaultLine })
    copy.append(nameEl, lineEl)
    card.append(av, copy)
    return { card, avImg, copy, nameEl, lineEl, defaultLine, until: 0 }
  }
  const cards = {
    kichi: makeCastCard('kichi', 'c4-kichi', KICHI_IDLE.calmo),
    mery: makeCastCard('mery', 'c4-mery', 'Mirando los vasitos'),
  }
  // Medidor «Humor de Kichi» dentro de su tarjeta (arriba-derecha)
  const moodHead = el('div', 'c4-mood-head')
  cards.kichi.nameEl.textContent = 'Humor de Kichi'
  const moodState = el('span', 'c4-mood-state', { text: HUMOR_LABEL.calmo })
  moodHead.append(cards.kichi.nameEl, moodState)
  const mood = el('div', 'c4-mood')
  const moodNeedle = el('i')
  mood.append(moodNeedle)
  cards.kichi.copy.append(moodHead, mood, cards.kichi.lineEl)
  cards.kichi.card.setAttribute('data-zone', 'calmo')

  const tally = el('div', 'c4-tally', { 'aria-hidden': 'true' })
  const mkCount = (label) => {
    const row = el('div', 'c4-count', { text: label })
    const b = el('b', '', { text: '0' })
    row.append(b)
    tally.append(row)
    return b
  }
  const countBesos = mkCount('Besos al techo')
  const countCarne = mkCount('Carne frenada')

  // HUD superior
  const hud = el('div', 'c4-hud')
  const backBtn = el('button', 'c4-btn c4-icon', { type: 'button', 'data-act': 'back', 'aria-label': 'Volver al mapa del sábado', html: ICON_BACK })
  const title = el('div', 'c4-title', { html: '<small>13:00</small>¡Quilombo con las mellis!' })
  const clock = el('div', 'c4-clock', { 'aria-hidden': 'true', text: `${RULES.duration} s` })
  const muteBtn = el('button', 'c4-btn c4-icon', { type: 'button', 'data-act': 'mute' })

  const overlay = el('div', 'c4-overlay')
  const live = el('div', 'c4-sr', { 'aria-live': 'polite' })

  stage.append(board, tally, cards.kichi.card, cards.mery.card)
  root.append(style, ambient, stage, hud, overlay, live)
  const pausa = createPausa({
    root, audio, signal, claseBoton: 'c4-btn c4-icon', retrato: portrait('kichi'),
    ayuda: 'Tocá a cada melli solo cuando pida algo. Si se pelean, a compartir. Si Luisa trae carne, frenala.',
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

  // ---------- Estado de vista ----------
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
  let dispHumor = 0
  let fiesta = 0 // brillo extra de la guirnalda después de un beso
  let L = null
  let dpr = 1
  let carneFrenada = 0

  const luisa = { exitAt: -9, kind: '', twin: 'ema', p: 0 }
  const particles = []
  const rings = []
  const popList = []

  let rngS = 4242
  const rand = () => {
    rngS = (rngS * 1664525 + 1013904223) >>> 0
    return rngS / 4294967296
  }
  const motes = Array.from({ length: 22 }, () => ({ nx: 0.5 + rand() * 0.46, ny: 0.3 + rand() * 0.5, r: 0.6 + rand(), ph: rand() * TAU, v: 0.3 + rand() * 0.6 }))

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
    const W = Math.max(320, Math.round(r.width || win.innerWidth || 1280))
    const H = Math.max(260, Math.round(r.height || win.innerHeight || 720))
    dpr = Math.min(2, win.devicePixelRatio || 1)
    const bw = Math.round(Math.min(W, H * (16 / 9)))
    const bh = Math.round(Math.min(H, W * (9 / 16)))
    const bx = Math.round((W - bw) / 2)
    const by = Math.round((H - bh) / 2)
    place(board, bx, by, bw, bh)
    canvas.width = Math.round(bw * dpr)
    canvas.height = Math.round(bh * dpr)

    const prop = Math.max(58, bh * 0.145)
    // Asomada en el borde izquierdo, con el corte de abajo escondido detrás de la tarjeta de Mery
    const luisaH = Math.round(Math.max(118, bh * LUISA.alto))
    const meryTop = H - (bh < 450 ? 10 : 16) - (cards.mery.card.offsetHeight || 46) - by
    const luisaL = { h: luisaH, w: Math.round(luisaH * LUISA.aspecto), top: Math.round(Math.min(bh, meryTop + 12) - luisaH) }
    L = { W, H, bw, bh, bx, by, prop, hitProp: Math.max(68, prop * 1.15), luisa: luisaL }

    for (const id of TWINS) {
      const v = twins[id]
      const cx = bw * SEAT[id]
      const cw = bw * CHAIR.width
      const ch = bh * (CHAIR.base - CHAIR.top)
      place(v.seat, cx - cw / 2, bh * CHAIR.top, cw, ch)
      const fw = bw * 0.145
      const fTop = bh * (CHAIR.tray - 0.03 - CHAIR.top)
      place(v.ficha, (cw - fw) / 2, fTop, fw, ch - fTop - 6)
      place(v.shadow, cx - bw * 0.112, bh * (CHAIR.base - 0.04), bw * 0.224, bh * 0.086)
      v.plate.style.left = `${Math.round(cx)}px`
      v.plate.style.top = `${Math.round(bh * 0.948)}px`
      const hw = Math.max(110, bw * 0.21)
      const hTop = bh * 0.36
      place(v.hit, cx - hw / 2, hTop, hw, bh * 0.965 - hTop)
      // Globito del lado de adentro para no pisar a Luisa ni a Kichi
      const ns = clamp(bh * 0.15, 60, 108)
      place(v.need, hw / 2 + v.dir * bw * 0.092 - ns / 2, bh * 0.39 - hTop - ns / 2, ns, ns)
    }
    for (const [id, nx, piso] of [['kichi', 0.803, 0.852], ['mery', 0.9, 0.895]]) {
      const alto = bh * (id === 'kichi' ? 0.5 : 0.475)
      place(grandes[id].caja, bw * nx - alto * 0.15, bh * piso - alto, alto * 0.3, alto)
    }
    const sw = clamp(bw * 0.175, 134, 210)
    const sh = clamp(bh * 0.14, 58, 94)
    place(shareBtn, bw * SHARE.nx - sw / 2, bh * SHARE.ny - sh / 2, sw, sh)
    const emaLeft = Math.round(bw * (SEAT.ema - CHAIR.width / 2))
    const sayLeft = Math.max(6, Math.round(bw * 0.01))
    const sayMaxW = Math.max(116, Math.min(Math.round(bw * 0.205), emaLeft - sayLeft - 8))
    luisaSay.style.left = `${sayLeft}px`
    luisaSay.style.bottom = `${bh - luisaL.top + 8}px`
    luisaSay.style.maxWidth = `${sayMaxW}px`
  }
  layout()

  let ro = null
  if (typeof win.ResizeObserver === 'function') {
    ro = new win.ResizeObserver(() => layout())
    ro.observe(container)
  } else {
    win.addEventListener?.('resize', layout, { signal })
  }

  // ---------- Game feel ----------
  // Capa común (saga/feel.mjs): respeta los ajustes de temblor, destellos y vibración.
  function addTrauma(amount) {
    feel.addTrauma(amount)
    feel.haptic(amount >= 0.4 ? 'medium' : 'small')
  }
  function triggerHitStop(sec) {
    feel.hitStop(sec)
  }
  function pop(text, nx, ny, kind = '') {
    const n = el('div', `c4-pop${kind.split(' ').filter(Boolean).map((k) => ` c4-pop--${k}`).join('')}`, { text })
    const padX = Math.min(Math.round(L.bw * 0.13), 108)
    const minY = Math.max(Math.round(L.bh * 0.16), L.bh < 460 ? 74 : 92)
    const maxY = Math.round(L.bh - 66)
    let px = clamp(Math.round(L.bw * nx), padX, L.bw - padX)
    let py = clamp(Math.round(L.bh * ny), minY, maxY)
    // Evitar la tarjeta de Kichi (arriba-derecha) y los contadores (arriba-izquierda)
    const kichiBandY = L.bh < 460 ? Math.round(L.bh * 0.35) : Math.round(L.bh * 0.25)
    if (py < kichiBandY && px > L.bw * 0.62) px = Math.min(px, Math.round(L.bw * 0.61))
    if (py < kichiBandY && px < L.bw * 0.24) px = Math.max(px, Math.round(L.bw * 0.25))
    // Escalonar popups cercanos para que nunca se apilen encima
    const stepY = L.bh < 460 ? 22 : 30
    for (const prev of popList) {
      if (prev.x !== undefined && Math.abs(prev.x - px) < 110 && Math.abs(prev.y - py) < stepY) {
        py = clamp(py - stepY, minY, maxY)
      }
    }
    n.style.left = `${px}px`
    n.style.top = `${py}px`
    pops.append(n)
    popList.push({ node: n, until: now + 0.96, x: px, y: py })
  }
  const twinPopY = () => (L.bh < 460 ? 0.305 : 0.285)
  const twinPopX = (id) => (id === 'valen' && L.bh < 460 ? 0.615 : SEAT[id])
  function visualVasoPos(id, u) {
    const p = vasoArc(id, u)
    return { nx: p.nx, ny: p.ny + TRAY_CUP_OFFSET_NY * (1 - clamp(u, 0, 1)) }
  }
  function banner(text) {
    const n = el('div', 'c4-banner', { text })
    pops.append(n)
    popList.push({ node: n, until: now + 1.28 })
  }
  function ring(nx, ny, color, r = 0.09) {
    rings.push({ nx, ny, color, r, at: now })
  }
  function spawn(kind, nx, ny, count) {
    const n = reduce ? Math.max(1, Math.ceil(count * 0.25)) : count
    const u = L.bh / 720
    for (let i = 0; i < n && particles.length < 220; i++) {
      const spread = kind === 'heart' ? 0.9 : kind === 'drop' ? 2.1 : kind === 'tear' ? 2.6 : TAU
      const a = -Math.PI / 2 + (rand() - 0.5) * spread
      const sp = { heart: 95 + rand() * 130, drop: 130 + rand() * 190, tear: 90 + rand() * 70, star: 110 + rand() * 180, pure: 60 + rand() * 120 }[kind] * u
      const life = kind === 'heart' ? 1.1 + rand() * 0.9 : 0.45 + rand() * 0.4
      particles.push({
        kind,
        x: L.bw * nx + (rand() - 0.5) * 30 * u,
        y: L.bh * ny + (rand() - 0.5) * 14 * u,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life,
        max: life,
        ph: rand() * TAU,
        r: (kind === 'heart' ? 8 + rand() * 9 : kind === 'star' ? 5 + rand() * 4 : 3 + rand() * 3.5) * u,
      })
    }
  }

  function say(who, text, alert = false) {
    announce(`${NAMES[who] || who}: ${text}`)
    if (who === 'mami') {
      luisaSay.textContent = `«${text}»`
      return
    }
    const c = cards[who]
    if (!c) return
    c.lineEl.textContent = `«${text}»`
    c.until = now + (alert ? 3.2 : 2) + text.length * 0.025
    c.card.classList.remove('is-quiet')
    c.card.classList.add('is-speaking')
    c.card.classList.toggle('is-alert', alert)
  }

  // ---------- Eventos de cap4-reglas.mjs ----------
  // Un gesto entero de Kichi o de Mery; después vuelven a mirar.
  const GRANDE = Object.freeze({
    'hambre-miss': 'enoja', 'pelea-miss': 'enoja', 'carne-in': 'enoja', 'carne-miss': 'enoja', 'vaso-miss': 'enoja',
    'vaso-ok': 'ataja', beso: 'calma', 'de-mas': 'calma', tentadas: 'calma',
  })
  function gestoGrande(tipo) {
    const g = GRANDE[tipo]
    if (!g) return
    const id = g === 'enoja' ? 'kichi' : 'mery'
    const v = grandes[id]
    if (v.pose === g && now < v.hasta) return
    v.pose = g
    v.hasta = now + ANIMAS[`${id}-${g}`].ms.reduce((a, b) => a + b, 0) / 1000
    v.actriz.poner(`${id}-${g}`, { reinicia: true })
  }
  function moverGrandes() {
    for (const [id, v] of Object.entries(grandes)) if (v.pose && now >= v.hasta) {
      v.pose = ''
      v.actriz.poner(id === 'kichi' && game && humorZone(game.humor) === 'cabron' ? 'kichi-enoja' : `${id}-quieto`)
    }
  }

  function handleEvents(evs) {
    for (const e of evs) {
      gestoGrande(e.type)
      const v = e.twin ? twins[e.twin] : null
      const nx = e.twin ? SEAT[e.twin] : 0.5
      switch (e.type) {
        case 'say':
          say(e.who, e.text, e.text === LINES.kichiCarne)
          break
        case 'hambre-in':
          v.needAt = now
          announce(`${NAMES[e.twin]} tiene hambre`)
          sfx('ui', true)
          break
        case 'cucharada':
          v.landed = false
          v.grade = e.grade
          sfx('ui', true)
          break
        case 'hambre-miss':
          spawn('tear', nx, HEAD_NY, 12)
          pop('¡Buaaa!', twinPopX(e.twin), twinPopY(), 'bad')
          addTrauma(0.2)
          sfx('lose')
          break
        case 'vaso-in':
          v.needAt = now
          pop('¡Ojo el vaso!', twinPopX(e.twin), twinPopY())
          announce(`Se tambalea el vaso de ${NAMES[e.twin]}`)
          sfx('ui', false)
          break
        case 'vaso-vuela': {
          const vp0 = visualVasoPos(e.twin, 0)
          spawn('drop', vp0.nx, vp0.ny, 10)
          ring(vp0.nx, vp0.ny, '255,244,210')
          sfx('splash', true)
          break
        }
        case 'vaso-ok': {
          const p = visualVasoPos(e.twin, e.p)
          v.from = p
          const top = e.grade === 'perfecto'
          // Atajada perfecta: medio con destello; normal: toque chico.
          feel.feedback(top ? 'medium' : 'small', { stop: top ? 0.06 : 0.035, flash: top ? 0.12 : false })
          spawn('star', p.nx, p.ny, top ? 14 : 7)
          spawn('drop', p.nx, p.ny, 5)
          ring(p.nx, p.ny, '255,222,82', 0.11)
          pop(top ? '¡Atajadón!' : '¡Lo agarraste!', p.nx, Math.min(twinPopY(), p.ny - 0.06), top ? 'good big' : 'good')
          sfx('pick')
          break
        }
        case 'vaso-miss': {
          const p = vasoArc(e.twin, 1)
          v.spillAt = now
          spawn('drop', p.nx, p.ny, 24)
          ring(p.nx, p.ny + 0.02, '190,232,255', 0.12)
          feel.feedback('medium', { trauma: 0.48, stop: 0.06, flash: 0.12, color: '#bfe8ff' })
          pop('¡Splash!', p.nx, p.ny - 0.1, 'bad big')
          sfx('splash', false)
          sfx('kick')
          break
        }
        case 'pelea-in':
          pop(LINES.valenPelea, 0.5, 0.19)
          announce('Se pelean por el peluche. ¡Hay que compartir!')
          addTrauma(0.16)
          sfx('ui', false)
          break
        case 'beso':
          for (const id of TWINS) {
            twins[id].kissed = false
            twins[id].grade = e.grade
          }
          ring(SHARE.nx, SHARE.ny, '255,222,82', 0.16)
          countBesos.textContent = String(e.besos)
          sfx('ui', true)
          break
        case 'pelea-miss':
          for (const id of TWINS) spawn('tear', SEAT[id], HEAD_NY, 12)
          pop('¡Se armó!', 0.5, 0.25, 'bad big')
          feel.feedback('medium', { trauma: 0.45, stop: 0.05 })
          sfx('lose')
          break
        case 'carne-in':
          Object.assign(luisa, { exitAt: -9, kind: '', twin: e.twin, p: 0 })
          announce(`Luisa le acerca carne a ${NAMES[e.twin]}`)
          sfx('ui', false)
          break
        case 'carne-ok': {
          const p = carnePath(e.twin, e.p)
          Object.assign(luisa, { exitAt: now, kind: 'ok', twin: e.twin, p: e.p })
          countCarne.textContent = String(++carneFrenada)
          feel.feedback('medium', { trauma: e.grade === 'perfecto' ? 0.4 : 0.3, stop: 0.06, flash: e.grade === 'perfecto' ? 0.12 : false })
          spawn('star', p.nx, p.ny, 12)
          ring(p.nx, p.ny, '255,222,82', 0.12)
          pop(e.grade === 'perfecto' ? '¡Epa, Luisa!' : '¡Por un pelito!', clamp(p.nx, 0.22, 0.72), Math.min(0.78, p.ny + 0.1), 'good big')
          sfx('kick')
          break
        }
        case 'carne-miss':
          Object.assign(luisa, { exitAt: now, kind: 'miss', twin: e.twin, p: 1 })
          // El peor error del capítulo: golpe grande con tinte rojizo.
          feel.feedback('large', { trauma: 0.65, stop: 0.09, flash: 0.14, color: '#ffb199' })
          pop('¡Le dio carne!', twinPopX(e.twin), twinPopY(), 'bad big')
          sfx('lose')
          break
        case 'humor':
          if (e.up) addTrauma(e.zone === 'cabron' ? 0.4 : 0.15)
          break
        case 'combo':
          pop(`¡Racha x${e.combo}!`, 0.5, 0.2, 'good')
          break
        case 'de-mas':
          pop('¡Ji, ji!', twinPopX(e.twin), twinPopY())
          sfx('ui', false)
          break
        case 'tentadas':
          for (const id of TWINS) pop('¡Ji, ji, ji!', twinPopX(id), twinPopY())
          announce(risaMsg.textContent)
          sfx('ui', false)
          break
        case 'finish': {
          lastResult = e.result
          onResult?.(toFinishPayload(e.result))
          mode = 'ending'
          endAt = now
          const good = e.result.stars >= 2
          banner(good ? '¡Beso al techo!' : '¡Qué quilombo!')
          feel.feedback(good ? 'large' : 'medium', { stop: 0, flash: good ? 0.2 : false })
          if (good) {
            fiesta = 1
            for (const id of TWINS) {
              spawn('star', SEAT[id], 0.45, 14)
              spawn('heart', SEAT[id], 0.45, 8)
            }
          }
          sfx('fanfare', e.result.stars)
          break
        }
      }
    }
  }

  // Impactos que llegan después del toque: la cucharada en la boca y el beso al techo
  function delayedImpacts() {
    if (!game) return
    for (const id of TWINS) {
      const tw = game.twins[id]
      const v = twins[id]
      if (tw.state === 'comiendo' && !v.landed && tw.age >= SPOON_FLIGHT) {
        v.landed = true
        const top = v.grade === 'perfecto'
        triggerHitStop(0.04)
        addTrauma(0.14)
        spawn('pure', SEAT[id], MOUTH_NY, 8)
        if (top) spawn('star', SEAT[id], MOUTH_NY, 8)
        pop(top ? '¡Ñam, ñam!' : '¡Ñam!', twinPopX(id), twinPopY(), top ? 'good big' : 'good')
        sfx('pick')
      }
      if (tw.state === 'beso' && !v.kissed && tw.age >= KISS_AT) {
        v.kissed = true
        fiesta = 1
        spawn('heart', SEAT[id], 0.365, v.grade === 'perfecto' ? 14 : 9)
        pop('¡Mua!', twinPopX(id), twinPopY() - 0.02, 'good big')
        if (id === 'ema') {
          triggerHitStop(0.04)
          sfx('kiss')
        }
      }
    }
  }

  // ---------- Pantallas Intro y Cierre ----------
  let enTarjeta = []
  function duo(gesto) {
    for (const a of enTarjeta) a.soltar()
    enTarjeta = []
    const box = el('div', 'c4-duo')
    for (const id of TWINS) {
      const lugar = el('span', '')
      const a = animas.actor({ clave: `${id}-${gesto}`, estatico: propUrl(`${id}_idle`), alt: NAMES[id], desfase: id === 'ema' ? 0 : 0.35 })
      enTarjeta.push(a)
      lugar.append(a.node)
      box.append(lugar)
    }
    return box
  }
  function showIntro() {
    mode = 'intro'
    overlay.hidden = false
    overlay.innerHTML = ''
    const card = el('div', 'c4-card')
    const body = el('div')
    body.append(
      el('div', 'c4-kicker', { text: 'CAPÍTULO 4 · 13:00 · 40 SEGUNDOS' }),
      el('h2', '', { text: '¡Quilombo con las mellis!' }),
    )
    const list = el('ul')
    list.append(
      el('li', '', { html: 'Tocá a Ema o a Valen <span class="c4-hint-key">(teclas 1 y 2)</span> para darles la cucharada avioncito y atajar el vasito en el aire.' }),
      el('li', '', { text: 'Tocalas solo cuando pidan algo: si insistís, se tientan de risa y no te hacen caso.' }),
      el('li', '', { html: 'Si se pelean por el peluche: «¡Hay que compartir!» <span class="c4-hint-key">(Espacio)</span> y tiran un beso al techo.' }),
      el('li', '', { text: 'Si Luisa asoma con carne, ¡frenala! Kichi es el más cabrón de todos.' }),
    )
    body.append(list)
    if (mesaLista) body.append(el('div', 'c4-badge', { text: 'Bonus Cap. 3: mesa lista, arrancan más tranquilas' }))
    const actions = el('div', 'c4-actions')
    const startBtn = el('button', 'c4-btn c4-btn--gold', { type: 'button', 'data-act': 'start', text: '¡A la sillita!' })
    startBtn.addEventListener('click', startPlay, { signal })
    actions.append(startBtn)
    body.append(actions)
    card.append(duo('quieta'), body)
    overlay.append(card)
    startBtn.focus?.()
  }

  function showSummary(res) {
    mode = 'done'
    overlay.hidden = false
    overlay.innerHTML = ''
    const card = el('div', 'c4-card')
    const body = el('div')
    const starsEl = el('div', 'c4-stars', { role: 'img', 'aria-label': `${res.stars} de 3 estrellas` })
    for (let i = 1; i <= 3; i++) {
      const sp = el('span', i <= res.stars ? 'on' : '', { text: '★' })
      sp.style.animationDelay = `${(i - 1) * 0.14}s`
      starsEl.append(sp)
    }
    const chips = el('div')
    const f = res.flags
    for (const text of [
      `Besos al techo ${f.besosAlTecho}/${res.stats.peleas}`,
      `Carne frenada ${f.carneInterceptada}/${res.stats.carneTotal}`,
      `Vasitos ${res.stats.vasos}/${res.stats.vasosTotal}`,
      `Cucharadas ${res.stats.cucharadas}/${res.stats.cucharadasTotal}`,
      `Kichi: ${HUMOR_LABEL[humorZone(f.humorKichi)]}`,
    ]) chips.append(el('span', 'c4-chip', { text }))
    const note = res.stars === 3
      ? 'Ema y Valen felices en la sillita. Hasta Kichi se aflojó con ese beso.'
      : res.stars === 2
        ? '¡Almuerzo salvado! Mirá quién pide primero y salen las 3 estrellas.'
        : res.stats.tentadas >= 3
          ? 'Se tentaron de tanto tocarlas. Tocalas solo cuando pidan algo.'
          : 'Se picó el almuerzo: frená primero la carne de Luisa y después atajá los vasitos.'
    const actions = el('div', 'c4-actions')
    const seguirBtn = el('button', 'c4-btn c4-btn--gold', { type: 'button', 'data-act': 'seguir', text: '¡Seguir!' })
    const againBtn = el('button', 'c4-btn', { type: 'button', 'data-act': 'again', text: 'Otra vuelta' })
    seguirBtn.addEventListener('click', () => {
      if (reported) return
      reported = true
      sfx('ui', true)
      onFinish?.(toFinishPayload(res))
    }, { signal })
    againBtn.addEventListener('click', () => {
      if (!reported) startPlay()
    }, { signal })
    actions.append(seguirBtn, againBtn)
    body.append(
      el('div', 'c4-kicker', { text: f.mellisFelices ? '¡MELLIS FELICES!' : 'ALMUERZO TERMINADO' }),
      el('h2', '', { text: res.medal }),
      starsEl,
      el('p', '', { text: note }),
      chips,
      actions,
    )
    card.append(duo(res.stars >= 2 ? 'aplaude' : 'puchero'), body)
    overlay.append(card)
    announce(`${res.medal}. ${res.stars} de 3 estrellas.`)
    seguirBtn.focus?.()
  }

  function startPlay() {
    sfx('unlock')
    sfx('ui', true)
    seed += 17
    game = createMellis({ mesaLista, seed })
    dispHumor = game.humor
    mode = 'play'
    lastResult = null
    feel.reset()
    fiesta = 0
    carneFrenada = 0
    countBesos.textContent = '0'
    countCarne.textContent = '0'
    Object.assign(luisa, { exitAt: -9, kind: '' })
    particles.length = 0
    rings.length = 0
    for (const id of TWINS) Object.assign(twins[id], { spillAt: -9, from: null, landed: false, kissed: false })
    for (const p of popList) p.node.remove()
    popList.length = 0
    overlay.hidden = true
    handleEvents(drainEvents(game))
    syncDom()
  }

  // ---------- Acciones del jugador ----------
  function act(fn) {
    if (mode !== 'play' || !game) return
    sfx('unlock')
    fn()
    handleEvents(drainEvents(game))
  }
  for (const id of TWINS) {
    onPress(twins[id].hit, () => act(() => tapTwin(game, id)))
    onPress(twins[id].vaso, () => act(() => tapTwin(game, id)))
  }
  onPress(shareBtn, () => act(() => tapShare(game)))
  onPress(luisaBtn, () => act(() => tapCarne(game)))
  onPress(forkBtn, () => act(() => tapCarne(game)))

  function toggleMute() {
    audio?.toggleMute?.()
    syncMute()
  }
  function salir() {
    sfx('ui', false)
    onExit?.()
  }
  backBtn.addEventListener('click', salir, { signal })
  muteBtn.addEventListener('click', toggleMute, { signal })

  win.addEventListener?.('keydown', (e) => {
    if (destroyed || e.repeat || e.metaKey || e.altKey || e.ctrlKey) return
    if (e.code === 'KeyM') {
      toggleMute()
      return
    }
    if (mode !== 'play' || !game || pausa.activa) return
    if (e.code === 'Space') {
      // Volver/silenciar conservan su Espacio nativo; en la escena siempre es la acción central
      if (e.target === backBtn || e.target === muteBtn || e.target === pausa.boton) return
      e.preventDefault?.()
      if (game.carne.active || game.pelea.active) act(() => tapContext(game))
      return
    }
    if (e.code === 'Digit1' || e.code === 'Numpad1') act(() => tapTwin(game, 'ema'))
    else if (e.code === 'Digit2' || e.code === 'Numpad2') act(() => tapTwin(game, 'valen'))
  }, { signal })

  doc.addEventListener?.('visibilitychange', () => {
    paused = Boolean(doc.hidden)
    lastTs = null
  }, { signal })

  // ---------- Actuación de las mellis: el dibujo hace el gesto y el cuerpo entero lo acompaña apenas ----------
  const riendo = () => mode === 'play' && game?.risa > 0
  function actTwin(id) {
    const tw = game?.twins[id]
    const v = twins[id]
    const st = mode === 'ending' || mode === 'done' ? 'fin' : tw?.state || 'quieta'
    const calma = tw ? tw.calma : 60
    const age = tw ? tw.age : 0
    const t = now + v.ph
    const m = reduce ? 0 : 1
    const a = { pose: 'quieta', ritmo: 1, x: 0, y: 0, rot: 0, sx: 1, sy: 1 }
    if (riendo() && (st === 'quieta' || st === 'hambre')) {
      // Tentadas: carcajada con todo el cuerpo, cada una a su ritmo
      const ja = Math.abs(Math.sin(t * 11))
      a.pose = 'aplaude'
      a.ritmo = id === 'ema' ? 1.25 : 1.1
      a.y = -m * ja * 0.008
      a.sy = 1 + m * (ja - 0.5) * 0.035
      a.sx = 2 - a.sy
      a.rot = m * Math.sin(t * 7) * 1.6
    } else if (st === 'quieta') {
      const k = 0.4 + (1 - calma / 100) * 1.15
      a.pose = calma < 38 ? 'puchero' : 'quieta'
      a.rot = m * Math.sin(t * 1.8) * 0.6 * k
    } else if (st === 'hambre') {
      const u = urgency(game, id)
      a.pose = 'pide'
      a.ritmo = lerp(0.85, 1.5, u)
      a.y = -m * Math.abs(Math.sin(t * lerp(4.8, 8.2, u))) * lerp(0.003, 0.011, u)
    } else if (st === 'tambalea') {
      a.pose = 'puchero'
      a.rot = -v.dir * lerp(0, 3, easeInOut(age / RULES.vasoWobble))
    } else if (st === 'vuela') {
      a.pose = 'pide'
      a.ritmo = 1.4
      a.rot = v.dir * 1.6
    } else if (st === 'atajado') {
      a.pose = 'aplaude'
      a.ritmo = 1.3
      a.y = -0.012 * easeOutBack(age / 0.24)
    } else if (st === 'pelea') {
      const tug = Math.sin(now * 6.4) * v.dir
      a.pose = 'llora'
      a.x = m * tug * 0.006 + v.dir * 0.005
      a.rot = v.dir * 1.6 + m * tug * 2.4
    } else if (st === 'comiendo') {
      if (age < SPOON_FLIGHT) {
        // Abre la boca y se inclina a recibir el avioncito
        const k = easeInOut(age / SPOON_FLIGHT)
        a.pose = 'boca'
        a.rot = v.dir * 3 * k
        a.sy = 1 + 0.025 * k * m
      } else {
        const u = clamp((age - SPOON_FLIGHT) / (RULES.comiendo - SPOON_FLIGHT), 0, 1)
        const impact = Math.max(0, 1 - u / 0.22)
        a.pose = 'mastica'
        a.sy = 1 - 0.05 * impact * (m || 0.35)
        a.sx = 2 - a.sy
      }
    } else if (st === 'beso') {
      // Mira al techo, tira el beso justo cuando suena y termina aplaudiendo; Valen, un pelito después
      a.pose = 'beso'
      a.ritmo = BESO_RITMO * (id === 'valen' && !reduce ? 0.94 : 1)
      const mua = age > KISS_AT ? Math.max(0, 1 - (age - KISS_AT) / 0.32) : 0
      a.sy = 1 + 0.035 * mua * m
      a.sx = 1 + 0.02 * mua * m
    } else if (st === 'lloriquea') {
      const k = 1 - clamp(age / RULES.lloriqueo, 0, 1)
      a.pose = 'llora'
      a.rot = m * Math.sin(now * 28) * 1.6 * k
    } else if (st === 'fin') {
      const good = lastResult?.stars >= 2
      a.pose = good ? 'aplaude' : 'puchero'
      if (good) a.y = -m * Math.abs(Math.sin(t * 4.6)) * 0.009
    }
    return a
  }

  // Avioncito: rulo hacia la boca; u<0 no existe, u=1 llega a la boca
  function spoonPath(id, u) {
    const v = twins[id]
    const e = easeInOut(u)
    const back = u < 0.18 ? Math.sin((u / 0.18) * Math.PI) * 0.018 : 0
    const loop = Math.sin(u * Math.PI) * 0.055
    const ang = u * TAU * 1.15
    return {
      nx: lerp(0.5, SEAT[id] + v.dir * 0.012, e) + v.dir * (back + Math.sin(ang) * loop * 0.7),
      ny: lerp(0.9, MOUTH_NY, e) + back - (1 - Math.cos(ang)) * loop * 0.8,
    }
  }

  function twinLabel(id) {
    const n = NAMES[id]
    const key = id === 'ema' ? '1' : '2'
    switch (game?.twins[id].state) {
      case 'hambre': return `${n} tiene hambre: dale la cucharada avioncito (tecla ${key})`
      case 'tambalea':
      case 'vuela': return `¡Atajá el vaso de ${n}! (tecla ${key})`
      case 'pelea': return `${n} se pelea por el peluche`
      case 'beso': return `${n} tira un beso mirando al techo`
      default: return riendo() ? `${n} se ríe: esperá un segundo` : `${n} en su sillita`
    }
  }

  // ---------- Sincronización DOM ----------
  function syncTwin(id) {
    const v = twins[id]
    const tw = game?.twins[id]
    const playing = mode === 'play'
    const a = actTwin(id)
    v.actriz.ritmo = a.ritmo || 1
    v.actriz.poner(`${id}-${a.pose}`)
    v.rig.style.transform = `translate3d(${(a.x * L.bw).toFixed(1)}px,${(a.y * L.bh).toFixed(1)}px,0) rotate(${a.rot.toFixed(2)}deg) scale(${a.sx.toFixed(3)},${a.sy.toFixed(3)})`

    const calma = tw ? tw.calma : mesaLista ? 78 : 55
    v.calmaFill.style.width = `${calma.toFixed(0)}%`
    v.calmaFill.style.background = calma >= 55 ? '#7ad972' : calma >= 35 ? '#ffc84a' : '#ff724c'
    v.hit.disabled = !playing
    const label = twinLabel(id)
    if (label !== v.label) {
      v.label = label
      v.hit.setAttribute('aria-label', label)
    }

    // Globito de hambre con anillo de tiempo
    const hungry = playing && tw?.state === 'hambre'
    v.need.hidden = !hungry
    v.need.classList.toggle('is-espera', riendo())
    if (hungry) {
      const u = urgency(game, id)
      const inn = easeOutBack((now - v.needAt) / 0.26)
      const beat = reduce ? 0 : Math.sin(now * lerp(6, 15, u)) * lerp(0.025, 0.07, u)
      const color = u < 0.5 ? '#4cc15e' : u < 0.78 ? '#f5b32b' : '#e5432a'
      v.need.style.background = `conic-gradient(${color} ${((1 - u) * 360).toFixed(0)}deg,#49281f 0)`
      v.need.style.transform = `scale(${Math.max(0.01, inn + beat).toFixed(3)})`
    }

    // Cucharada avioncito (orientada según tangente real de vuelo)
    const flying = tw?.state === 'comiendo' && tw.age < SPOON_FLIGHT
    v.spoon.hidden = !flying
    if (flying) {
      const u = tw.age / SPOON_FLIGHT
      const p = spoonPath(id, u)
      const q = spoonPath(id, Math.min(1, u + 0.035))
      const dx = (q.nx - p.nx) * L.bw
      const dy = (q.ny - p.ny) * L.bh
      const heading = Math.hypot(dx, dy) > 0.5 ? (Math.atan2(dy, dx) * 180) / Math.PI + 55 : 0
      const bank = clamp(heading * 0.42, -40, 40)
      const sz = L.prop * lerp(1.25, 0.85, u)
      place(v.spoon, p.nx * L.bw - sz / 2, p.ny * L.bh - sz / 2, sz, sz)
      v.spoonProp.style.transform = `rotate(${bank.toFixed(1)}deg) scale(${(1 - 0.06 * Math.sin(u * Math.PI)).toFixed(3)},${(1 + 0.1 * Math.sin(u * Math.PI)).toFixed(3)})`
    }

    // Vaso: apoya arriba de la bandeja (tambalea) → vuela (arco) → atajado (vuelve) o splash
    let vp = null
    let rot = 0
    let sx = 1
    let sy = 1
    const live4 = playing && (tw.state === 'tambalea' || tw.state === 'vuela')
    if (playing && tw.state === 'tambalea') {
      const u = tw.age / RULES.vasoWobble
      vp = visualVasoPos(id, 0)
      rot = -v.dir * 16 * easeInOut(u) + (reduce ? 0 : Math.sin(now * 34) * 7 * u)
      sy = 1 - 0.14 * easeInOut(u)
      sx = 2 - sy
      const inn = easeOutBack(tw.age / 0.2)
      sx *= inn
      sy *= inn
    } else if (playing && tw.state === 'vuela') {
      const u = urgency(game, id)
      vp = visualVasoPos(id, u)
      rot = reduce ? 0 : v.dir * (-16 + u * 400)
      const speed = Math.abs(u - 0.41) * 1.7
      sy = 1 + clamp(speed, 0, 1) * 0.16
      sx = 1 - clamp(speed, 0, 1) * 0.1
    } else if (tw?.state === 'atajado' && v.from) {
      const u = clamp(tw.age / RULES.atajado, 0, 1)
      const e = easeInOut(u)
      const home = visualVasoPos(id, 0)
      vp = { nx: lerp(v.from.nx, home.nx, e), ny: lerp(v.from.ny, home.ny, e) - Math.sin(u * Math.PI) * 0.06 }
      const snap = Math.max(0, 1 - u / 0.3)
      sx = (1 + 0.3 * snap) * (u > 0.8 ? (1 - u) / 0.2 : 1)
      sy = (1 - 0.22 * snap) * (u > 0.8 ? (1 - u) / 0.2 : 1)
    } else if (now - v.spillAt < 0.5) {
      const u = (now - v.spillAt) / 0.5
      vp = vasoArc(id, 1)
      rot = v.dir * 84
      const k = 1 - easeOutCubic(u / 0.5)
      sx = (1 - 0.35 * k) * (u > 0.7 ? (1 - u) / 0.3 : 1)
      sy = (1 + 0.3 * k) * (u > 0.7 ? (1 - u) / 0.3 : 1)
    }
    v.vaso.hidden = !vp
    v.vaso.disabled = !live4
    if (vp) {
      const hs = L.hitProp
      place(v.vaso, vp.nx * L.bw - hs / 2, vp.ny * L.bh - hs / 2, hs, hs)
      v.vasoProp.style.transform = `rotate(${rot.toFixed(1)}deg) scale(${(sx * 0.87).toFixed(3)},${(sy * 0.87).toFixed(3)})`
    }
  }

  function syncLuisa() {
    const c = game?.carne
    const on = mode === 'play' && Boolean(c?.active)
    const out = now - luisa.exitAt
    const exiting = !on && out < 0.75
    luisaBtn.hidden = !(on || exiting)
    forkBtn.hidden = !(on || exiting)
    luisaBtn.disabled = !on
    forkBtn.disabled = !on
    luisaTag.hidden = !on
    const showSay = on || (exiting && luisa.kind === 'ok' && out < 0.28)
    luisaSay.hidden = !showSay
    if (!on && !exiting) return
    const { w, h, top } = L.luisa
    const mano = { nx: (w * LUISA.mano.x) / L.bw, ny: (top + h * LUISA.mano.y) / L.bh }
    // 0: la carne sigue en su mano · 1: ya va por el aire
    const suelta = on ? clamp((c.age - 0.32) / 0.3, 0, 1) : 1
    luisaDibujos.oferta.hidden = suelta > 0
    luisaDibujos.mano.hidden = suelta === 0
    // Entra sigilosa (se asoma, frena, avanza) y sale de golpe sin dejar restos en el borde
    const inn = on ? easeOutBack(c.age / 0.5) : 1 - easeInOut((out - 0.25) / 0.45)
    const sneak = on && !reduce ? Math.sin(now * 5) * 0.005 : 0
    place(luisaBtn, Math.min(0, lerp(-w, 0, inn)) + Math.min(0, sneak * L.bw), top, w, h)
    luisaBtn.style.opacity = exiting ? `${clamp(1 - (out - 0.35) / 0.35, 0, 1).toFixed(2)}` : ''
    luisaSay.style.opacity = on ? `${clamp(c.age / 0.22, 0, 1).toFixed(2)}` : `${clamp(1 - out / 0.28, 0, 1).toFixed(2)}`
    luisaFace.style.transform = `rotate(${(on && !reduce ? 1 + Math.sin(now * 5) * 1.6 : luisa.kind === 'ok' ? -7 : 3).toFixed(1)}deg)`

    const hs = L.hitProp
    let p
    let rot = 0
    let k = 1
    if (on) {
      const u = c.progress
      p = carnePath(c.twin, u)
      const q = carnePath(c.twin, Math.min(1, u + 0.04))
      // Amaga hacia atrás antes de salir
      p.nx -= Math.sin(clamp(c.age / 0.5, 0, 1) * Math.PI) * 0.028
      const dirAng = (Math.atan2((q.ny - p.ny) * L.bh, (q.nx - p.nx) * L.bw) * 180) / Math.PI + 52
      rot = clamp(dirAng * 0.65, -36, 52) + (reduce ? 0 : Math.sin(now * 7) * 5)
      p = { nx: lerp(mano.nx, p.nx, easeOutCubic(suelta)), ny: lerp(mano.ny, p.ny, easeOutCubic(suelta)) }
    } else if (luisa.kind === 'ok') {
      // Rebota en arco de vuelta a Luisa
      const a = carnePath(luisa.twin, luisa.p)
      const u = clamp(out / 0.5, 0, 1)
      p = { nx: lerp(a.nx, mano.nx, easeOutCubic(u)), ny: lerp(a.ny, mano.ny, u) + Math.sin(u * Math.PI) * 0.07 }
      rot = reduce ? 0 : -420 * easeOutCubic(u)
      k = 1 - easeInOut((u - 0.6) / 0.4)
    } else {
      // Llegó: un mordisco hacia la boca
      const a = carnePath(luisa.twin, 1)
      const u = clamp(out / 0.35, 0, 1)
      p = { nx: lerp(a.nx, SEAT[luisa.twin], u), ny: lerp(a.ny, MOUTH_NY, easeOutCubic(u)) }
      k = 1 - easeInOut((out - 0.3) / 0.15)
    }
    place(forkBtn, p.nx * L.bw - hs / 2, p.ny * L.bh - hs / 2, hs, hs)
    forkBtn.style.opacity = suelta > 0 ? '1' : '0'
    forkProp.style.transform = `rotate(${rot.toFixed(1)}deg) scale(${Math.max(0, k * 0.9).toFixed(3)})`
  }

  function syncDom() {
    const playing = mode === 'play' && Boolean(game)
    pausa.boton.hidden = !playing
    for (const id of TWINS) syncTwin(id)
    syncLuisa()

    risaMsg.hidden = !riendo()
    const fight = playing && game.pelea.active
    toy.hidden = !fight
    shareBtn.hidden = !fight
    if (fight) {
      const u = clamp(game.pelea.age / game.pelea.dur, 0, 1)
      const inn = easeOutBack(game.pelea.age / 0.28)
      const tug = reduce ? 0 : Math.sin(now * 6.4)
      const sz = L.prop * 1.25
      place(toy, (0.5 + tug * 0.028) * L.bw - sz / 2, TOY_NY * L.bh - sz / 2, sz, sz)
      toyProp.style.transform = `rotate(${(tug * 13).toFixed(1)}deg) scale(${(inn * (1 + Math.abs(tug) * 0.1)).toFixed(3)},${(inn * (1 - Math.abs(tug) * 0.07)).toFixed(3)})`
      const beat = reduce ? 0 : Math.sin(now * lerp(7, 14, u)) * 0.03
      shareBtn.style.transform = `scale(${(inn + beat).toFixed(3)})`
      shareFill.style.width = `${((1 - u) * 100).toFixed(0)}%`
    }

    if (playing) {
      const rem = Math.ceil(remaining(game))
      clock.textContent = `${rem} s`
      clock.classList.toggle('is-low', rem <= 8)
    } else {
      clock.classList.remove('is-low')
      if (mode === 'intro') clock.textContent = `${RULES.duration} s`
    }

    // Humor de Kichi (con 3 expresiones Pixar reales: calmo, fruncido, ¡CABRÓN!)
    const zone = humorZone(game ? game.humor : 0)
    const kc = cards.kichi
    if (kc.card.getAttribute('data-zone') !== zone) {
      kc.card.setAttribute('data-zone', zone)
      moodState.textContent = HUMOR_LABEL[zone]
      kc.defaultLine = KICHI_IDLE[zone]
      if (kc.avImg && KICHI_MOOD_URL[zone]) kc.avImg.src = KICHI_MOOD_URL[zone]
      if (!kc.until) kc.lineEl.textContent = kc.defaultLine
      kc.moodPopUntil = now + 0.36
      kc.card.classList.add('is-mood-pop')
    }
    if (kc.moodPopUntil && now >= kc.moodPopUntil) {
      kc.moodPopUntil = 0
      kc.card.classList.remove('is-mood-pop')
    }
    moodNeedle.style.left = `${clamp(dispHumor, 2, 98).toFixed(1)}%`
    if (zone === 'cabron' && playing && !reduce) {
      kc.card.style.setProperty?.('--jx', `${(Math.sin(now * 38) * 2.5).toFixed(1)}px`)
    } else {
      kc.card.style.setProperty?.('--jx', '0px')
    }

    for (const c of Object.values(cards)) {
      if (c.until > 0 && now >= c.until) {
        c.until = 0
        c.lineEl.textContent = c.defaultLine
        c.card.classList.remove('is-speaking', 'is-alert')
        c.card.classList.add('is-quiet')
      }
    }

  }

  // ---------- Canvas: solo luz, estelas y partículas ----------
  function glow(x, y, r, rgb, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, `rgba(${rgb},${a})`)
    g.addColorStop(1, `rgba(${rgb},0)`)
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }

  function drawAmbientLight() {
    const { bw, bh } = L
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    // Guirnalda real del fondo: titila y explota de brillo con cada beso
    BULBS.forEach(([x, y], i) => {
      const tw = reduce ? 0.8 : 0.72 + 0.28 * Math.sin(now * 2.2 + i * 1.7)
      glow((x / 1280) * bw, (y / 720) * bh, bh * (0.028 + 0.05 * fiesta), '255,206,112', 0.3 * tw + 0.5 * fiesta)
    })
    // Polvillo en el sol que entra por el arco
    for (const m of motes) {
      const x = (m.nx + (reduce ? 0 : Math.sin(now * 0.23 * m.v + m.ph) * 0.02)) * bw
      const y = (((m.ny - now * 0.008 * m.v * (reduce ? 0 : 1)) % 0.55) + 0.55) % 0.55
      const a = 0.16 + 0.2 * Math.sin(now * m.v + m.ph)
      if (a > 0.02) glow(x, (0.28 + y) * bh, m.r * bh * 0.007, '255,240,196', a)
    }
    // Haz de luz del techo mientras tiran el beso
    if (game) {
      for (const id of TWINS) {
        const tw = game.twins[id]
        if (tw.state !== 'beso') continue
        const k = Math.sin(clamp(tw.age / RULES.beso, 0, 1) * Math.PI)
        const x = SEAT[id] * bw
        const g = ctx.createLinearGradient(0, bh * 0.1, 0, bh * 0.64)
        g.addColorStop(0, `rgba(255,226,140,${0.42 * k})`)
        g.addColorStop(1, 'rgba(255,190,150,0)')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.moveTo(x - bw * 0.022, bh * 0.1)
        ctx.lineTo(x + bw * 0.022, bh * 0.1)
        ctx.lineTo(x + bw * 0.095, bh * 0.64)
        ctx.lineTo(x - bw * 0.095, bh * 0.64)
        ctx.closePath()
        ctx.fill()
        glow(x, bh * HEAD_NY, bh * 0.19, '255,150,170', 0.3 * k)
      }
    }
    ctx.restore()
  }

  function drawTelegraphs() {
    if (!game || mode !== 'play') return
    const { bw, bh } = L
    const u0 = bh / 720
    for (const id of TWINS) {
      const tw = game.twins[id]
      if (tw.state === 'comiendo' && tw.age < SPOON_FLIGHT) {
        // Estela punteada del avioncito
        const u = tw.age / SPOON_FLIGHT
        for (let i = 1; i <= 12; i++) {
          const q = u - i * 0.045
          if (q < 0) break
          const p = spoonPath(id, q)
          ctx.fillStyle = `rgba(255,250,228,${0.85 * (1 - i / 13)})`
          ctx.beginPath()
          ctx.arc(p.nx * bw, p.ny * bh, (6.5 - i * 0.4) * u0, 0, TAU)
          ctx.fill()
        }
      }
      if (tw.state === 'vuela') {
        const u = urgency(game, id)
        // Estela del vaso + halo dorado en la ventana de ¡Atajadón! + anillo donde va a caer
        ctx.lineCap = 'round'
        for (let i = 0; i < 9; i++) {
          const a = u - i * 0.022
          if (a <= 0.01) break
          const p = visualVasoPos(id, a)
          const q = visualVasoPos(id, Math.max(0, a - 0.022))
          ctx.strokeStyle = `rgba(206,238,255,${0.5 * (1 - i / 9)})`
          ctx.lineWidth = (17 - i * 1.6) * u0
          ctx.beginPath()
          ctx.moveTo(p.nx * bw, p.ny * bh)
          ctx.lineTo(q.nx * bw, q.ny * bh)
          ctx.stroke()
        }
        if (u >= 0.18 && u <= 0.86) {
          const cur = visualVasoPos(id, u)
          const pulse = reduce ? 0 : Math.sin(now * 16) * 4 * u0
          ctx.strokeStyle = 'rgba(255,222,82,.85)'
          ctx.lineWidth = 3.5 * u0
          ctx.beginPath()
          ctx.arc(cur.nx * bw, cur.ny * bh, Math.max(4, L.prop * 0.56 + pulse), 0, TAU)
          ctx.stroke()
        }
        const f = vasoArc(id, 1)
        const r = lerp(0.075, 0.024, u) * bw
        ctx.strokeStyle = u > 0.62 ? 'rgba(255,92,56,.95)' : 'rgba(255,222,82,.9)'
        ctx.lineWidth = 4.5 * u0
        ctx.beginPath()
        ctx.ellipse(f.nx * bw, (f.ny + 0.035) * bh, r, r * 0.36, 0, 0, TAU)
        ctx.stroke()
      }
    }
    // Recorrido que le falta al tenedor + halo de alerta táctil sobre el tenedor
    if (game.carne.active) {
      const c = game.carne
      const fp = carnePath(c.twin, c.progress)
      const pulse = reduce ? 0 : Math.sin(now * 14) * 5 * u0
      ctx.strokeStyle = 'rgba(255,98,58,.88)'
      ctx.lineWidth = 3.5 * u0
      ctx.beginPath()
      ctx.arc(fp.nx * bw, fp.ny * bh, Math.max(4, L.prop * 0.52 + pulse), 0, TAU)
      ctx.stroke()
      for (let i = 0; i <= 16; i++) {
        const q = i / 16
        if (q < c.progress + 0.05) continue
        const p = carnePath(c.twin, q)
        const a = 0.45 + 0.4 * Math.sin(now * 9 - i * 0.8)
        ctx.fillStyle = `rgba(255,96,60,${clamp(a, 0.2, 0.85)})`
        ctx.beginPath()
        ctx.arc(p.nx * bw, p.ny * bh, 5.2 * u0, 0, TAU)
        ctx.fill()
      }
    }
    // Líneas de tironeo pegadas al peluche (sin invadir las sillitas)
    if (game.pelea.active && !reduce) {
      const tug = Math.sin(now * 6.4)
      ctx.strokeStyle = 'rgba(255,244,210,.85)'
      ctx.lineWidth = 3.5 * u0
      ctx.lineCap = 'round'
      for (const d of [-1, 1]) {
        const k = Math.max(0, tug * d)
        if (k < 0.25) continue
        for (let i = -1; i <= 1; i++) {
          const x = (0.5 + tug * 0.028 + d * 0.048) * bw
          const y = (TOY_NY + i * 0.026) * bh
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.lineTo(x + d * bw * 0.016 * k, y + i * 3 * u0)
          ctx.stroke()
        }
      }
    }
  }

  function heartPath(r) {
    ctx.beginPath()
    ctx.moveTo(0, r * 0.95)
    ctx.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.75, -r * 1.15, 0, -r * 0.35)
    ctx.bezierCurveTo(r * 0.75, -r * 1.15, r * 1.5, -r * 0.1, 0, r * 0.95)
    ctx.closePath()
  }

  function drawParticles() {
    for (let i = rings.length - 1; i >= 0; i--) {
      const q = rings[i]
      const u = (now - q.at) / 0.38
      if (u >= 1) {
        rings.splice(i, 1)
        continue
      }
      ctx.strokeStyle = `rgba(${q.color},${(1 - u) * 0.9})`
      ctx.lineWidth = Math.max(1, 7 * (1 - u))
      ctx.beginPath()
      ctx.arc(q.nx * L.bw, q.ny * L.bh, easeOutCubic(u) * q.r * L.bw, 0, TAU)
      ctx.stroke()
    }
    for (const p of particles) {
      const k = clamp(p.life / p.max, 0, 1)
      ctx.save()
      ctx.translate(p.x, p.y)
      if (p.kind === 'heart') {
        ctx.rotate(Math.sin(now * 3 + p.ph) * 0.3)
        const s = easeOutBack((1 - k) / 0.2)
        ctx.scale(s, s)
        ctx.globalAlpha = Math.min(1, k * 2.2)
        ctx.fillStyle = '#ff6f91'
        ctx.strokeStyle = '#fff4d2'
        ctx.lineWidth = Math.max(1.5, p.r * 0.2)
        heartPath(p.r)
        ctx.fill()
        ctx.stroke()
      } else if (p.kind === 'star') {
        ctx.rotate(p.life * 6 + p.ph)
        ctx.globalAlpha = k
        ctx.fillStyle = '#ffde52'
        ctx.beginPath()
        for (let i = 0; i < 10; i++) {
          const rad = i % 2 ? p.r * 0.46 : p.r
          const a = (i * Math.PI) / 5
          ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rad, Math.sin(a) * rad)
        }
        ctx.closePath()
        ctx.fill()
      } else {
        // Gotita / puré: se estira en la dirección en que viaja
        ctx.rotate(Math.atan2(p.vy, p.vx))
        const st = clamp(Math.hypot(p.vx, p.vy) / (260 * (L.bh / 720)), 0, 0.8)
        ctx.globalAlpha = Math.min(1, k * 1.6)
        ctx.fillStyle = p.kind === 'pure' ? '#ffc766' : '#bfe9ff'
        ctx.beginPath()
        ctx.ellipse(0, 0, p.r * (1 + st), p.r * (1 - st * 0.4), 0, 0, TAU)
        ctx.fill()
      }
      ctx.restore()
    }
  }

  function draw() {
    if (!ctx || !L) return
    ctx.save()
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, L.bw, L.bh)
    drawAmbientLight()
    drawTelegraphs()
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
    // Trauma y brillo decaen en tiempo real, también durante el hit-stop
    fiesta = Math.max(0, fiesta - rawDt * 0.8)

    for (let i = popList.length - 1; i >= 0; i--) {
      if (now >= popList[i].until) {
        popList[i].node.remove()
        popList.splice(i, 1)
      }
    }

    // Pausa de impacto que devuelve el tiempo (saga/feel.mjs)
    const dt = feel.advance(rawDt)

    if (mode === 'play' && game) {
      step(game, dt)
      handleEvents(drainEvents(game))
      delayedImpacts()
      dispHumor = lerp(dispHumor, game.humor, clamp(rawDt * 8, 0, 1))
      for (const id of TWINS) {
        if (game.twins[id].state === 'vuela' && rand() < rawDt * 26) {
          const p = visualVasoPos(id, urgency(game, id))
          spawn('drop', p.nx, p.ny, 1)
        }
      }
    } else if (mode === 'ending' && lastResult && now - endAt >= 1.3) {
      showSummary(lastResult)
    }

    const u = L.bh / 720
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]
      p.life -= rawDt
      if (p.life <= 0) {
        particles.splice(i, 1)
        continue
      }
      p.x += p.vx * rawDt
      p.y += p.vy * rawDt
      if (p.kind === 'heart') {
        // Suben flotando hasta la guirnalda
        p.vx = p.vx * (1 - rawDt * 1.5) + Math.sin(now * 4 + p.ph) * 46 * u * rawDt
        p.vy -= 34 * u * rawDt
      } else {
        p.vy += (p.kind === 'star' ? 260 : 620) * u * rawDt
      }
    }

    syncDom()
    moverGrandes()
    animas.tick(dt)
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
