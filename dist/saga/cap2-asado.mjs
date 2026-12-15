/**
 * Cap. 2 · 11:45 · «Aplauso para el asador» — vista 2.5D frontal.
 *
 * Canvas 2D (parrilla, brasas, cortes, partículas) + DOM liviano (HUD,
 * sprites Pixar, globitos, botones táctiles accesibles). ESM nativo, sin
 * dependencias. Toda la lógica vive en ./cap2-reglas.mjs.
 *
 * Contrato: mountChapter({ container, audio, cast, context, onFinish, onExit }) → { destroy() }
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

const BACKDROP_URL = getBackdrop('cap2') ? new URL('./fondos/cap2-parrilla.webp', import.meta.url).href : ''

const FONT_LILITA = new URL('../vendor/lilita-one-latin-400-normal.woff2', import.meta.url).href
const FONT_NUNI = new URL('../vendor/nunito-latin-900-normal.woff2', import.meta.url).href

const ICON_BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const ICON_SOUND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 9h4l5-4v14l-5-4h-4z" fill="currentColor"/><path d="M16 8.5a5 5 0 010 7M18.8 6a8.6 8.6 0 010 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
const ICON_MUTED = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 9h4l5-4v14l-5-4h-4z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>'
const ICON_FAN = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 38L9 13a19 19 0 0130 0z" fill="#ffd443" stroke="#49281f" stroke-width="3" stroke-linejoin="round"/><path d="M24 38L17 14M24 38V12M24 38l7-24" stroke="#c98a1c" stroke-width="2"/><path d="M24 37v8" stroke="#49281f" stroke-width="4" stroke-linecap="round"/></svg>'

const CSS = `
@font-face{font-family:Lilita;src:url(${FONT_LILITA})}
@font-face{font-family:Nuni;src:url(${FONT_NUNI});font-weight:900}
.c2{position:absolute;inset:0;overflow:hidden;background:#153d34;color:#fff4d2;font:900 clamp(14px,2.6vh,21px)/1.2 Nuni,sans-serif;-webkit-user-select:none;user-select:none;touch-action:manipulation;-webkit-tap-highlight-color:transparent;isolation:isolate}
.c2 *{box-sizing:border-box}
.c2 [hidden]{display:none!important}
.c2-stage{position:absolute;inset:0;will-change:transform}
.c2-wall{position:absolute;inset:0;background:${BACKDROP_URL ? `linear-gradient(180deg,rgba(16,42,34,.45) 0%,rgba(22,16,12,.14) 42%,rgba(24,14,10,.55) 100%),url(${BACKDROP_URL}) center 28%/cover no-repeat,#153d34` : 'radial-gradient(70% 60% at 50% 40%,#ffb34a2e,transparent 70%),repeating-linear-gradient(90deg,#0f3029 0 3px,transparent 3px 92px),linear-gradient(#1d4c41,#153d34 55%,#10322b)'}}
.c2-canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.c2-sprite{position:absolute;pointer-events:none;width:auto;filter:drop-shadow(0 .3rem .25rem #0008);transform-origin:50% 100%}
.c2-side{position:absolute;pointer-events:none;transform-origin:50% 100%}
.c2-side img{display:block;height:100%;width:auto;filter:drop-shadow(0 .3rem .25rem #0008)}
.c2-bubble{position:absolute;z-index:4;width:max-content;max-width:min(250px,34vw);background:#fff4d2;color:#49281f;border:3px solid #49281f;border-radius:16px;padding:.35em .7em .45em;font:900 .84em/1.15 Nuni,sans-serif;box-shadow:0 4px #0006;opacity:0;transform:scale(.55);transition:opacity .14s,transform .24s cubic-bezier(.34,1.56,.64,1);pointer-events:none}
.c2-bubble b{display:block;font:400 .82em/1.1 Lilita,sans-serif;color:#803e26;letter-spacing:.02em}
.c2-bubble.is-on{opacity:1;transform:scale(1)}
.c2-hud{position:absolute;z-index:6;left:0;right:0;top:0;display:flex;align-items:center;gap:10px;padding:max(10px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) 0 max(12px,env(safe-area-inset-left));pointer-events:none}
.c2-hud>*{pointer-events:auto}
.c2-btn{font:400 1em/1 Lilita,sans-serif;color:#49281f;background:#fff4d2;border:0;border-radius:14px;min-width:48px;min-height:48px;padding:0 .9em;box-shadow:0 .2em #9c5734,0 .32em .4em #0007;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:.35em;transition:transform .08s,box-shadow .08s}
.c2-btn:active{transform:translateY(.14em);box-shadow:0 .06em #9c5734,0 .12em .2em #0007}
.c2-btn:focus-visible,.c2-cut:focus-visible,.c2-lois:focus-visible,.c2-firezone:focus-visible{outline:3px solid #ffd443;outline-offset:3px}
.c2-btn--gold{background:#ffd443}
.c2-icon{width:48px;height:48px;padding:0;flex:none}
.c2-icon svg{width:26px;height:26px}
.c2-title{flex:1;min-width:0;text-align:center;font:400 clamp(18px,4.2vh,32px)/1 Lilita,sans-serif;color:#fff4d2;-webkit-text-stroke:.13em #49281f;paint-order:stroke fill;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;filter:drop-shadow(0 .07em #612d1d)}
.c2-title small{color:#ffd443;font-size:.62em;margin-right:.35em}
.c2-clock{flex:none;min-width:5.6em;height:40px;border-radius:20px;background:#49281f;color:#fff4d2;display:grid;place-items:center;padding:0 .8em;font-size:.9em;box-shadow:0 3px #0006;font-variant-numeric:tabular-nums}
.c2-clock.is-low{background:#b8432a}
.c2-meter{position:absolute;z-index:3;left:50%;transform:translateX(-50%);width:min(460px,56vw);height:24px;border-radius:12px;border:3px solid #49281f;box-shadow:0 3px #0006;background:linear-gradient(90deg,#3a2620 0 15%,#8a5a3a 15% 45%,#3fae5b 45% 75%,#e2552e 75%)}
.c2-meter::before{content:'';position:absolute;top:-3px;bottom:-3px;left:45%;width:30%;border:3px solid #fff4d2;border-radius:6px;opacity:.85}
.c2-needle{position:absolute;top:-10px;bottom:-10px;width:10px;margin-left:-5px;border-radius:5px;background:#fff4d2;border:3px solid #49281f;left:0}
.c2-meter-label{position:absolute;left:50%;bottom:calc(100% + 10px);transform:translateX(-50%);white-space:nowrap;font-size:.85em;text-shadow:0 2px #000a}
.c2-firezone{position:absolute;z-index:2;background:transparent;border:0;border-radius:24px;cursor:pointer;padding:0}
.c2-fan{position:absolute;z-index:3;border-radius:50%;padding:0;flex-direction:column;gap:0;font-size:clamp(14px,2.7vh,20px)}
.c2-fan svg{width:52%;height:auto}
.c2-cut{position:absolute;z-index:3;background:transparent;border:0;border-radius:18px;cursor:pointer;padding:0;min-width:56px;min-height:56px}
.c2-cut[disabled]{cursor:default}
.c2-lois{position:absolute;z-index:4;background:transparent;border:0;padding:0;cursor:pointer;min-width:64px;min-height:64px}
.c2-lois img{display:block;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 .3rem .2rem #0009)}
.c2-lois .c2-tag{position:absolute;left:50%;bottom:100%;transform:translateX(-50%);white-space:nowrap;background:#b8432a;color:#fff4d2;border:2px solid #49281f;border-radius:10px;padding:.15em .5em;font:400 .8em Lilita,sans-serif}
.c2-pops{position:absolute;inset:0;z-index:5;pointer-events:none}
.c2-pop{position:absolute;transform:translate(-50%,-50%);font:400 clamp(17px,3.6vh,28px)/1 Lilita,sans-serif;color:#ffd443;-webkit-text-stroke:.13em #49281f;paint-order:stroke fill;white-space:nowrap;animation:c2pop .95s ease-out forwards}
.c2-pop--bad{color:#ff8a6a}
.c2-pop--good{color:#bff07a}
.c2-pop--big{font-size:clamp(24px,5.4vh,42px)}
.c2-banner{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%);font:400 clamp(30px,9vh,70px)/1 Lilita,sans-serif;color:#ffd443;-webkit-text-stroke:.12em #49281f;paint-order:stroke fill;white-space:nowrap;animation:c2banner 1.3s ease-out forwards;filter:drop-shadow(0 .06em #612d1d)}
@keyframes c2pop{0%{opacity:0;transform:translate(-50%,-30%) scale(.4)}16%{opacity:1;transform:translate(-50%,-70%) scale(1.18)}32%{transform:translate(-50%,-80%) scale(1)}100%{opacity:0;transform:translate(-50%,-190%) scale(1)}}
@keyframes c2banner{0%{opacity:0;transform:translate(-50%,-50%) scale(.3) rotate(-8deg)}18%{opacity:1;transform:translate(-50%,-50%) scale(1.12) rotate(-4deg)}30%{transform:translate(-50%,-50%) scale(1) rotate(-4deg)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-62%) scale(1) rotate(-4deg)}}
@keyframes c2fade{0%{opacity:0}15%{opacity:1}75%{opacity:1}100%{opacity:0}}
@keyframes c2in{0%{opacity:0;transform:translateY(18px) scale(.94)}100%{opacity:1;transform:none}}
@keyframes c2star{0%{opacity:0;transform:scale(.2) rotate(-30deg)}70%{transform:scale(1.25)}100%{opacity:1;transform:none}}
.c2-overlay{position:absolute;inset:0;z-index:8;display:grid;place-items:center;background:#0b231dcc;padding:72px 14px 64px}
.c2-overlay[hidden]{display:none}
.c2-card{background:#fff4d2;color:#49281f;border:4px solid #49281f;border-radius:22px;box-shadow:0 8px #0007;padding:clamp(12px,3vh,26px) clamp(16px,3vw,32px);width:min(640px,100%);max-height:100%;overflow:auto;display:grid;grid-template-columns:auto 1fr;gap:clamp(10px,2.4vw,24px);align-items:center;animation:c2in .34s cubic-bezier(.34,1.56,.64,1)}
.c2-card>img{height:clamp(96px,30vh,210px);width:auto}
.c2-card h2{font:400 clamp(22px,5.4vh,40px)/1 Lilita,sans-serif;margin:0 0 .15em;color:#803e26}
.c2-card p{margin:.25em 0;font-size:.92em}
.c2-card ol{margin:.25em 0;padding-left:1.25em;font-size:.92em}
.c2-card li{margin:.15em 0}
.c2-kicker{font:400 .8em Lilita,sans-serif;color:#3f7f68;letter-spacing:.04em}
.c2-badge{display:inline-block;background:#3f7f68;color:#fff4d2;border-radius:99px;padding:.15em .65em;font-size:.8em;margin-top:.2em}
.c2-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:.55em}
.c2-actions .c2-btn{min-height:52px;font-size:1.08em}
.c2-stars{font:400 clamp(30px,7.5vh,56px)/1 Lilita,sans-serif;color:#d9c59a;letter-spacing:.05em}
.c2-stars span{display:inline-block}
.c2-stars .on{color:#ffd443;-webkit-text-stroke:.06em #49281f;animation:c2star .5s cubic-bezier(.34,1.56,.64,1) backwards}
.c2-chip{display:inline-block;background:#49281f;color:#fff4d2;border-radius:99px;padding:.12em .6em;margin:.2em .25em 0 0;font-size:.78em}
.c2-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@media (max-height:480px){.c2-hud{gap:8px;padding-top:max(6px,env(safe-area-inset-top))}.c2-clock{height:36px}.c2-overlay{padding-top:60px}.c2-card{grid-template-columns:auto 1fr}}
.c2--rm .c2-pop,.c2--rm .c2-banner{animation-name:c2fade}
.c2--rm .c2-card,.c2--rm .c2-stars .on{animation:none}
.c2--rm .c2-bubble{transition:opacity .14s;transform:none}
@media (prefers-reduced-motion:reduce){.c2-pop,.c2-banner{animation-name:c2fade}.c2-card,.c2-stars .on{animation:none}.c2-bubble{transition:opacity .14s;transform:none}.c2-btn{transition:none}}
`

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const lerp = (a, b, t) => a + (b - a) * t
const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3)

function rgb(hex) {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
function makeStops(list) {
  return list.map(([p, c]) => [p, rgb(c)])
}
const MEAT = makeStops([[0, '#d9636b'], [0.6, '#b5523b'], [0.92, '#8f4a26'], [1.15, '#5c2f1a'], [1.3, '#231511']])
const CHEESE = makeStops([[0, '#f6dc8a'], [0.6, '#f0b84a'], [0.92, '#d98a2a'], [1.15, '#7a4514'], [1.3, '#2a1a10']])
function colorAt(stops, p) {
  if (p <= stops[0][0]) return `rgb(${stops[0][1].join(',')})`
  for (let i = 1; i < stops.length; i++) {
    if (p <= stops[i][0]) {
      const [p0, c0] = stops[i - 1]
      const [p1, c1] = stops[i]
      const t = (p - p0) / (p1 - p0)
      return `rgb(${Math.round(lerp(c0[0], c1[0], t))},${Math.round(lerp(c0[1], c1[1], t))},${Math.round(lerp(c0[2], c1[2], t))})`
    }
  }
  return `rgb(${stops[stops.length - 1][1].join(',')})`
}
const GRADE_P = { crudo: 0.3, jugoso: 0.7, perfecto: 0.92, pasado: 1.15, quemado: 1.3, robado: 0.5 }
const BAR_ZONES = [[0, 0.6, '#b0705a'], [0.6, 0.82, '#7fb069'], [0.82, 1.02, '#ffd443'], [1.02, 1.3, '#e2552e']]
const NAMES = { zelois: 'Ze Lois', cepi: 'Cepi', lale: 'Lale', lois: 'Lois' }

export function mountChapter({ container, audio, cast, context = {}, onFinish, onExit } = {}) {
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
      /* el audio nunca debe romper el capítulo */
    }
  }
  const pose = (id, p = 'idle') => cast?.pose?.(id, p) || ''
  const portrait = (id) => cast?.portrait?.(id) || pose(id)

  // ---------- DOM ----------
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
  function sprite(cls, src, alt = '') {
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

  const root = el('div', `c2${reduce ? ' c2--rm' : ''}`, { role: 'region', 'aria-label': 'Capítulo 2: Aplauso para el asador' })
  const style = el('style', '', { text: CSS })
  const stage = el('div', 'c2-stage')
  const wall = el('div', 'c2-wall')
  const laleImg = sprite('c2-sprite c2-lale', pose('lale', 'idle'), 'Lale, el asador')
  const canvas = el('canvas', 'c2-canvas', { 'aria-hidden': 'true' })
  const ctx = canvas.getContext('2d')

  function sideChar(id, cls) {
    const wrap = el('div', `c2-side ${cls}`)
    const img = sprite('', pose(id, 'idle'), NAMES[id])
    wrap.append(img)
    return { wrap, img, id }
  }
  const zelois = sideChar('zelois', 'c2-zelois')
  const cepi = sideChar('cepi', 'c2-cepi')

  const bubbles = {}
  for (const id of ['zelois', 'cepi', 'lale', 'lois']) {
    const b = el('div', 'c2-bubble', { 'aria-hidden': 'true' })
    bubbles[id] = { node: b, until: 0 }
  }

  const fireZone = el('button', 'c2-firezone', { type: 'button', 'aria-label': 'Abanicar las brasas', 'data-act': 'firezone' })
  const fanBtn = el('button', 'c2-btn c2-btn--gold c2-fan', { type: 'button', 'data-act': 'fan', 'aria-label': 'Abanicar las brasas', html: `${ICON_FAN}<span>Abanicá</span>` })
  const meter = el('div', 'c2-meter', { 'aria-hidden': 'true' })
  const needle = el('div', 'c2-needle')
  const meterLabel = el('div', 'c2-meter-label', { text: '¡Abanicá para prender!' })
  meter.append(needle, meterLabel)

  const cutBtns = new Map()
  for (const c of CUTS) {
    const b = el('button', 'c2-cut', { type: 'button', 'data-act': `cut-${c.id}`, 'aria-label': `${c.name}: todavía no está en la parrilla` })
    b.disabled = true
    b.hidden = true
    cutBtns.set(c.id, b)
  }

  const loisBtn = el('button', 'c2-lois', { type: 'button', 'data-act': 'lois', 'aria-label': 'Lois se acerca a la parrilla: tocalo para distraerlo' })
  const loisImg = sprite('', pose('lois', 'action'), '')
  const loisTag = el('span', 'c2-tag', { text: '¡Tocalo!', 'aria-hidden': 'true' })
  loisBtn.append(loisImg, loisTag)
  loisBtn.hidden = true

  const pops = el('div', 'c2-pops', { 'aria-hidden': 'true' })

  const hud = el('div', 'c2-hud')
  const backBtn = el('button', 'c2-btn c2-icon', { type: 'button', 'data-act': 'back', 'aria-label': 'Volver al mapa del sábado', html: ICON_BACK })
  const title = el('div', 'c2-title', { html: '<small>11:45</small>Aplauso para el asador' })
  const clock = el('div', 'c2-clock', { 'aria-hidden': 'true', text: 'Listo' })
  const muteBtn = el('button', 'c2-btn c2-icon', { type: 'button', 'data-act': 'mute' })
  hud.append(backBtn, title, clock, muteBtn)

  const overlay = el('div', 'c2-overlay')
  const live = el('div', 'c2-sr', { 'aria-live': 'polite' })

  stage.append(wall, laleImg, canvas, zelois.wrap, cepi.wrap, fireZone, ...cutBtns.values(), fanBtn, meter, loisBtn,
    bubbles.zelois.node, bubbles.cepi.node, bubbles.lale.node, bubbles.lois.node, pops)
  root.append(style, stage, hud, overlay, live)
  if (win.getComputedStyle && win.getComputedStyle(container)?.position === 'static') root.style.position = 'fixed'
  container.append(root)

  // Precarga de poses para que los cambios no parpadeen
  if (typeof win.Image === 'function') {
    for (const [id, list] of [['lale', ['idle', 'talk', 'action', 'celebrate']], ['zelois', ['talk', 'celebrate']], ['cepi', ['talk']], ['lois', ['talk', 'celebrate']]]) {
      for (const p of list) {
        const im = new win.Image()
        im.src = pose(id, p)
      }
    }
  }

  // ---------- estado de vista ----------
  let game = null
  let seed = 2026
  let mode = 'intro' // intro | play | ending | done
  let now = 0
  let lastTs = null
  let raf = 0
  let paused = false
  let destroyed = false
  let reported = false
  let lastResult = null
  let endAt = 0
  let hitstop = 0
  let shakeAt = -9
  let shakeAmp = 0
  let dispHeat = 0
  let nextSizzle = 0
  let W = 1280
  let H = 720
  let dpr = 1
  let L = null
  const particles = []
  const popList = []
  const vcuts = new Map()
  const laleAnim = { pose: 'idle', until: 0, kickAt: -9 }
  const sideAnim = { zelois: { pose: 'idle', until: 0, hopAt: -9 }, cepi: { pose: 'idle', until: 0, hopAt: -9 } }
  const loisView = { exitAt: -9, exitFrom: 0, lastX: -200, side: 'left', visible: false, steal: false }
  let seedRng = 99
  const rand = () => {
    seedRng = (seedRng * 1664525 + 1013904223) >>> 0
    return seedRng / 4294967296
  }
  const embers = Array.from({ length: 46 }, () => ({ x: rand(), y: rand(), r: 0.5 + rand(), ph: rand() * 6.28 }))

  function setImg(img, src) {
    if (src && img.getAttribute('src') !== src) img.src = src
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

  // ---------- layout ----------
  function layout() {
    const r = container.getBoundingClientRect?.() || {}
    W = Math.max(320, Math.round(r.width || win.innerWidth || 1280))
    H = Math.max(260, Math.round(r.height || win.innerHeight || 720))
    dpr = Math.min(2, win.devicePixelRatio || 1)
    canvas.width = Math.round(W * dpr)
    canvas.height = Math.round(H * dpr)
    const compact = H < 480
    const hudH = compact ? 56 : 70
    const gw = Math.min(W * 0.6, H * 1.35, 760)
    const gx = (W - gw) / 2
    const gh = Math.min(H * 0.22, gw * 0.27)
    const gy = Math.max(hudH + H * 0.3, H * 0.5)
    const bs = clamp(gw * 0.19, 56, 128)
    const bh = Math.max(56, Math.min(bs, gh * 0.98))
    const slots = CUTS.map((c, i) => ({ x: gx + gw * (0.17 + i * 0.22), y: gy + gh * 0.54 }))
    const lh = Math.max(110, Math.min(gy + gh * 0.35 - hudH - 2, H * 0.5, 340))
    const sh = Math.round(Math.min(H * 0.37, 240))
    const zx = Math.max(8, gx - sh * 0.9)
    const cx = Math.min(W - sh * 0.82 - 8, gx + gw - sh * 0.08)
    const ls = Math.round(clamp(H * 0.28, 72, 170))
    const front = gy + gh
    const fan = Math.round(clamp(H * 0.21, 76, 116))
    L = { W, H, compact, hudH, gw, gx, gh, gy, bs, bh, slots, lh, sh, zx, cx, ls, front, fan }

    Object.assign(laleImg.style, { height: `${lh}px`, left: '50%', top: `${gy + gh * 0.35 - lh}px` })
    Object.assign(zelois.wrap.style, { height: `${sh}px`, left: `${zx}px`, bottom: '10px' })
    Object.assign(cepi.wrap.style, { height: `${sh}px`, left: `${cx}px`, bottom: '64px' })
    Object.assign(bubbles.zelois.node.style, { left: `${zx + sh * 0.5}px`, bottom: `${10 + sh * 0.9}px`, right: 'auto', top: 'auto', transformOrigin: '0% 100%' })
    Object.assign(bubbles.cepi.node.style, { right: `${Math.max(8, W - (cx + sh * 0.45))}px`, bottom: `${64 + sh * 0.9}px`, left: 'auto', top: 'auto', transformOrigin: '100% 100%' })
    Object.assign(bubbles.lale.node.style, { left: `${W / 2 + lh * 0.22}px`, bottom: `${H - (gy - lh * 0.5)}px`, right: 'auto', top: 'auto', transformOrigin: '0% 100%' })
    Object.assign(meter.style, { top: `${Math.max(hudH + 30, gy - gh * 0.14 - 40)}px` })
    Object.assign(fireZone.style, { left: `${gx}px`, top: `${gy - gh * 0.15}px`, width: `${gw}px`, height: `${gh * 1.15}px` })
    Object.assign(fanBtn.style, { width: `${fan}px`, height: `${fan}px`, left: `${W / 2 - fan / 2}px`, top: `${clamp(front + (H - front - fan) / 2, front + 4, H - fan - 10)}px` })
    for (const c of CUTS) {
      const s = slots[c.slot]
      Object.assign(cutBtns.get(c.id).style, { left: `${s.x - bs / 2}px`, top: `${s.y - bh / 2}px`, width: `${bs}px`, height: `${bh}px` })
    }
    Object.assign(loisBtn.style, { width: `${ls}px`, height: `${ls}px`, bottom: '60px' })
  }
  layout()
  let ro = null
  if (typeof win.ResizeObserver === 'function') {
    ro = new win.ResizeObserver(() => layout())
    ro.observe(container)
  } else {
    win.addEventListener?.('resize', layout, { signal })
  }

  // ---------- feedback ----------
  function pop(text, x, y, kind = '') {
    const n = el('div', `c2-pop${kind ? ` c2-pop--${kind}` : ''}`, { text })
    n.style.left = `${x}px`
    n.style.top = `${y}px`
    pops.append(n)
    popList.push({ node: n, until: now + 1 })
  }
  function banner(text) {
    const n = el('div', 'c2-banner', { text })
    pops.append(n)
    popList.push({ node: n, until: now + 1.35 })
  }
  function shake(amp) {
    if (reduce) return
    shakeAt = now
    shakeAmp = amp
  }
  function spawn(kind, x, y, n) {
    const count = reduce ? Math.ceil(n * 0.3) : n
    for (let i = 0; i < count && particles.length < 220; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * (kind === 'spark' ? 1.6 : kind === 'star' ? 3.2 : 0.7)
      const sp = kind === 'spark' ? 120 + Math.random() * 220 : kind === 'star' ? 90 + Math.random() * 150 : 18 + Math.random() * 30
      const life = kind === 'spark' ? 0.4 + Math.random() * 0.5 : kind === 'star' ? 0.6 + Math.random() * 0.4 : 1 + Math.random() * 0.9
      particles.push({ kind, x: x + (Math.random() - 0.5) * 18, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life, max: life, r: kind === 'smoke' ? 6 + Math.random() * 8 : kind === 'steam' ? 4 + Math.random() * 5 : 2 + Math.random() * 2.5 })
    }
  }
  function say(who, text) {
    const b = bubbles[who]
    if (!b) return
    b.node.innerHTML = ''
    const name = el('b', '', { text: NAMES[who] })
    b.node.append(name, doc.createTextNode ? doc.createTextNode(`«${text}»`) : `«${text}»`)
    b.node.classList.add('is-on')
    b.until = now + 2.2 + text.length * 0.035
    announce(`${NAMES[who]}: ${text}`)
    if (sideAnim[who]) {
      sideAnim[who].pose = 'talk'
      sideAnim[who].until = b.until
      sideAnim[who].hopAt = now
    }
    if (who === 'lale') laleTo('talk', 1.2)
  }
  function laleTo(p, dur, kick = true) {
    laleAnim.pose = p
    laleAnim.until = now + dur
    if (kick) laleAnim.kickAt = now
  }
  function slotXY(id) {
    const c = CUTS.find((x) => x.id === id)
    return L.slots[c.slot]
  }
  function vcut(id) {
    if (!vcuts.has(id)) vcuts.set(id, { appearAt: -9, flipAt: -9, nudgeAt: -9, topP: 0, leave: null })
    return vcuts.get(id)
  }
  function cutLabel(c) {
    if (c.state !== 'parrilla') return `${c.name}: fuera de la parrilla`
    return c.side === 1 ? `${c.name}: tocá para darlo vuelta` : `${c.name}: tocá para sacarlo de la parrilla`
  }

  function handleEvents(evs) {
    for (const e of evs) {
      switch (e.type) {
        case 'say':
          say(e.who, e.text)
          break
        case 'fan': {
          laleTo('action', 0.28)
          spawn('spark', W / 2, L.gy + L.gh * 0.4, 8)
          sfx('ui', e.zone === 'verde')
          if (e.combo >= 2) pop(`¡Ritmo x${e.combo}!`, W / 2, L.hudH + 74, 'good')
          break
        }
        case 'flare':
          laleTo('talk', 0.8)
          spawn('spark', W / 2, L.gy + L.gh * 0.3, 30)
          shake(9)
          sfx('sizzle', 1.2)
          pop('¡Llamarada!', W / 2, L.gy - 10, 'bad')
          break
        case 'apagado':
          sfx('ui', false)
          pop('¡Se apaga! Abanicá', W / 2, L.gy - 10, 'bad')
          break
        case 'phase':
          if (e.phase === 'transicion') {
            banner('¡A la parrilla!')
            sfx('ui', true)
            fireZone.hidden = true
            fanBtn.hidden = true
            meter.hidden = true
            const txt = e.brasa === 1 ? 'Brasa pareja' : e.brasa < 1 ? 'Brasa floja' : 'Brasa fuerte'
            pop(txt, W / 2, L.gy + L.gh + 30, e.brasa === 1 ? 'good' : 'bad')
          }
          break
        case 'cut-in': {
          const v = vcut(e.id)
          v.appearAt = now
          v.leave = null
          v.topP = 0
          const b = cutBtns.get(e.id)
          b.hidden = false
          b.disabled = false
          b.setAttribute('aria-label', cutLabel(game.cuts.find((c) => c.id === e.id)))
          sfx('sizzle', 0.9)
          break
        }
        case 'ready': {
          const p = slotXY(e.id)
          pop('¡Ya!', p.x + L.bs * 0.35, p.y - L.bh * 0.2, 'good')
          sfx('sizzle', 0.8)
          break
        }
        case 'smoking':
          sfx('sizzle', 1)
          break
        case 'early': {
          vcut(e.id).nudgeAt = now
          const p = slotXY(e.id)
          pop('Esperá…', p.x, p.y - L.bh * 0.7, 'bad')
          sfx('ui', false)
          break
        }
        case 'flip': {
          const v = vcut(e.id)
          v.flipAt = now
          v.topP = GRADE_P[e.grade]
          const p = slotXY(e.id)
          pop(GRADE_LABEL[e.grade], p.x, p.y - L.bh * 0.75, e.grade === 'perfecto' ? '' : e.grade === 'jugoso' ? 'good' : 'bad')
          laleTo('action', 0.3)
          sfx('sizzle', 1.1)
          const c = game.cuts.find((x) => x.id === e.id)
          cutBtns.get(e.id).setAttribute('aria-label', cutLabel(c))
          spawn('steam', p.x, p.y, 6)
          break
        }
        case 'serve': {
          const v = vcut(e.id)
          v.leave = { kind: 'serve', at: now }
          const b = cutBtns.get(e.id)
          b.disabled = true
          const p = slotXY(e.id)
          if (e.perfect) {
            pop('¡Perfecto!', p.x, p.y - L.bh * 0.8, 'big')
            spawn('star', p.x, p.y, 16)
            hitstop = 0.07
            laleTo('celebrate', 0.9)
            sfx('pick')
          } else {
            pop(GRADE_LABEL[e.grade], p.x, p.y - L.bh * 0.75, e.grade === 'jugoso' || e.grade === 'perfecto' ? 'good' : 'bad')
            sfx('ui', true)
          }
          announce(`${CUTS.find((c) => c.id === e.id).name} servido: ${GRADE_LABEL[e.grade]}`)
          break
        }
        case 'burn': {
          const v = vcut(e.id)
          v.leave = { kind: 'burn', at: now }
          cutBtns.get(e.id).disabled = true
          const p = slotXY(e.id)
          spawn('smoke', p.x, p.y, 18)
          pop('¡Al carbón!', p.x, p.y - L.bh * 0.75, 'bad')
          laleTo('talk', 0.9)
          sfx('ui', false)
          break
        }
        case 'lois-in':
          loisView.side = e.side
          loisView.visible = true
          loisView.exitAt = -9
          loisView.steal = false
          loisBtn.hidden = false
          setImg(loisImg, pose('lois', 'action'))
          sfx('loisBark')
          announce('¡Lois se acerca a la parrilla! Tocalo para distraerlo.')
          break
        case 'lois-shoo':
          loisView.exitAt = now
          loisView.exitFrom = loisView.lastX
          setImg(loisImg, pose('lois', 'celebrate'))
          pop('¡Andá a buscar la pelota!', loisView.exitFrom + L.ls / 2, H - 60 - L.ls - 10, 'good')
          sfx('ui', true)
          break
        case 'lois-steal': {
          const v = vcut(e.id)
          v.leave = { kind: 'steal', at: now, toX: loisX(1) + L.ls / 2, toY: H - 60 - L.ls * 0.5 }
          cutBtns.get(e.id).disabled = true
          loisView.exitAt = now + 0.3
          loisView.exitFrom = loisX(1)
          loisView.steal = true
          shake(6)
          sfx('loisBark')
          pop('¡Se lo llevó Lois!', loisX(1) + L.ls / 2, H - 60 - L.ls - 10, 'bad')
          break
        }
        case 'lois-leave':
          loisView.exitAt = now
          loisView.exitFrom = loisView.lastX
          break
        case 'finish':
          mode = 'ending'
          endAt = now
          lastResult = e.result
          banner('¡Listo el asado!')
          for (const b of cutBtns.values()) b.disabled = true
          break
        default:
          break
      }
    }
  }

  function loisX(progress) {
    const { gx, gw, ls } = L
    const t = easeOut(progress)
    return loisView.side === 'left' ? lerp(-ls, gx - ls * 0.35, t) : lerp(W, gx + gw - ls * 0.65, t)
  }

  // ---------- acciones ----------
  function fan() {
    if (mode !== 'play' || !game || game.phase !== 'fuego') return
    tapFire(game)
    handleEvents(drainEvents(game))
  }
  function pressCut(id) {
    if (mode !== 'play' || !game) return
    tapCut(game, id)
    handleEvents(drainEvents(game))
  }
  function pressLois() {
    if (mode !== 'play' || !game) return
    tapLois(game)
    handleEvents(drainEvents(game))
  }
  onPress(fanBtn, fan)
  onPress(fireZone, fan)
  for (const c of CUTS) onPress(cutBtns.get(c.id), () => pressCut(c.id))
  onPress(loisBtn, pressLois)
  backBtn.addEventListener('click', () => {
    sfx('ui', false)
    onExit?.()
  }, { signal })
  muteBtn.addEventListener('click', () => {
    try { audio?.toggleMute?.() } catch { /* sin audio */ }
    syncMute()
  }, { signal })
  doc.addEventListener('keydown', (e) => {
    if (mode !== 'play' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
    const k = String(e.key || '').toLowerCase()
    const onButton = String(e.target?.tagName || '').toUpperCase() === 'BUTTON'
    if (k === 'f' || k === 'a' || (k === ' ' && !onButton)) {
      e.preventDefault?.()
      fan()
    } else if (k >= '1' && k <= '4') {
      pressCut(CUTS[Number(k) - 1].id)
    } else if (k === 'l') {
      pressLois()
    }
  }, { signal })
  doc.addEventListener('visibilitychange', () => {
    paused = Boolean(doc.hidden)
    lastTs = null
  }, { signal })

  // ---------- overlays ----------
  function showIntro() {
    overlay.innerHTML = ''
    const card = el('div', 'c2-card', { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'c2-intro-h' })
    const body = el('div')
    body.append(
      el('div', 'c2-kicker', { text: 'CAPÍTULO 2 · 11:45' }),
      el('h2', '', { id: 'c2-intro-h', text: 'Aplauso para el asador' }),
      el('p', '', { text: 'Lale es el asador oficial del sábado. ¡Ayudalo!' }),
    )
    const ol = el('ol')
    ol.append(
      el('li', '', { text: 'Abanicá las brasas con ritmo y dejá la aguja en la zona verde.' }),
      el('li', '', { text: 'Tocá cada corte para darlo vuelta y otra vez para sacarlo justo a punto.' }),
      el('li', '', { text: 'Si Lois se acerca a la parrilla, ¡tocalo para distraerlo!' }),
    )
    body.append(ol)
    if (carbonSeco) body.append(el('span', 'c2-badge', { text: 'Bonus: Cepi trajo carbón seco · brasa estable' }))
    const actions = el('div', 'c2-actions')
    const start = el('button', 'c2-btn c2-btn--gold', { type: 'button', 'data-act': 'start', text: '¡A prender el fuego!' })
    start.addEventListener('click', () => {
      sfx('unlock')
      sfx('ui', true)
      startGame()
    }, { signal })
    actions.append(start)
    body.append(actions)
    card.append(sprite('', portrait('lale'), 'Lale'), body)
    overlay.append(card)
    overlay.hidden = false
    start.focus?.({ preventScroll: true })
  }

  function showEnd(result) {
    overlay.innerHTML = ''
    const r = result
    const card = el('div', 'c2-card', { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'c2-end-h' })
    const body = el('div')
    const stars = el('div', 'c2-stars', { 'aria-label': `${r.stars} de 3 estrellas`, role: 'img' })
    for (let i = 0; i < 3; i++) {
      const s = el('span', i < r.stars ? 'on' : '', { text: '★', 'aria-hidden': 'true' })
      s.style.animationDelay = `${0.15 + i * 0.18}s`
      stars.append(s)
    }
    const line = r.stars >= 2 ? '«¡Aplauso para el asador!» — Ze Lois' : '«El asado no se apura: la próxima sale mejor.» — Lale'
    body.append(el('div', 'c2-kicker', { text: 'CAPÍTULO 2 · ASADO SERVIDO' }), stars, el('h2', '', { id: 'c2-end-h', text: r.medal }), el('p', '', { text: line }))
    const chips = el('div')
    chips.append(
      el('span', 'c2-chip', { text: `Cortes perfectos ${r.flags.cortesPerfectos}/4` }),
      el('span', 'c2-chip', { text: `Brasas ${r.score.fire}%` }),
      el('span', 'c2-chip', { text: `Lois espantado ×${r.stats.loisShoos}` }),
    )
    if (r.stats.loisSteals) chips.append(el('span', 'c2-chip', { text: `Robos de Lois ×${r.stats.loisSteals}` }))
    if (r.flags.asadoAPunto) chips.append(el('span', 'c2-chip', { text: 'Asado a punto ✓' }))
    body.append(chips)
    const actions = el('div', 'c2-actions')
    const again = el('button', 'c2-btn', { type: 'button', 'data-act': 'again', text: 'Otra vuelta' })
    const next = el('button', 'c2-btn c2-btn--gold', { type: 'button', 'data-act': 'seguir', text: '¡Seguir!' })
    again.addEventListener('click', () => {
      sfx('ui', true)
      startGame()
    }, { signal })
    next.addEventListener('click', () => {
      sfx('ui', true)
      report()
    }, { signal })
    actions.append(again, next)
    body.append(actions)
    card.append(sprite('', pose('lale', 'celebrate'), 'Lale festejando'), body)
    overlay.append(card)
    overlay.hidden = false
    next.focus?.({ preventScroll: true })
    announce(`${r.medal}. ${r.stars} de 3 estrellas.`)
  }

  function report() {
    if (reported || !lastResult) return
    reported = true
    onFinish?.(toFinishPayload(lastResult))
  }

  function startGame() {
    seed += 1
    game = createAsado({ carbonSeco, seed })
    mode = 'play'
    endAt = 0
    hitstop = 0
    lastResult = null
    dispHeat = game.heat
    particles.length = 0
    vcuts.clear()
    for (const b of cutBtns.values()) {
      b.hidden = true
      b.disabled = true
    }
    loisBtn.hidden = true
    loisView.visible = false
    fireZone.hidden = false
    fanBtn.hidden = false
    meter.hidden = false
    overlay.hidden = true
    overlay.innerHTML = ''
    banner('¡A prender el fuego!')
    handleEvents(drainEvents(game))
    fanBtn.focus?.({ preventScroll: true })
  }

  // ---------- dibujo ----------
  function rr(x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2)
    ctx.beginPath()
    ctx.moveTo(x + rad, y)
    ctx.arcTo(x + w, y, x + w, y + h, rad)
    ctx.arcTo(x + w, y + h, x, y + h, rad)
    ctx.arcTo(x, y + h, x, y, rad)
    ctx.arcTo(x, y, x + w, y, rad)
    ctx.closePath()
  }
  function ell(x, y, rx, ry) {
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  }

  function drawFloorAndGrill(heatN) {
    const { gx, gy, gw, gh, front } = L
    // piso/mesada del quincho con degradado cálido que deja respirar el escenario AAA
    const fy = gy + gh * 0.55
    const fg = ctx.createLinearGradient(0, fy, 0, H)
    fg.addColorStop(0, BACKDROP_URL ? 'rgba(68,34,22,.56)' : '#5a3123')
    fg.addColorStop(1, BACKDROP_URL ? 'rgba(38,18,12,.86)' : '#3a1f16')
    ctx.fillStyle = fg
    ctx.fillRect(0, fy, W, H - fy)
    ctx.strokeStyle = 'rgba(0,0,0,.18)'
    ctx.lineWidth = 2
    for (let i = 1; i < 5; i++) {
      const y = fy + (H - fy) * (i / 5) ** 1.3
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(W, y)
      ctx.stroke()
    }
    // sombra de la parrilla
    ctx.fillStyle = 'rgba(0,0,0,.28)'
    ell(W / 2, H - 4, gw * 0.6, 16)
    ctx.fill()

    const inset = gw * 0.06
    const backY = gy - gh * 0.14
    // interior del brasero
    ctx.fillStyle = '#1b0f0b'
    ctx.beginPath()
    ctx.moveTo(gx + inset, backY)
    ctx.lineTo(gx + gw - inset, backY)
    ctx.lineTo(gx + gw, front)
    ctx.lineTo(gx, front)
    ctx.closePath()
    ctx.fill()
    // resplandor de brasas
    const glow = ctx.createRadialGradient(W / 2, front, 4, W / 2, front, gw * 0.62)
    glow.addColorStop(0, `rgba(255,150,50,${0.18 + 0.6 * heatN})`)
    glow.addColorStop(1, 'rgba(255,90,30,0)')
    ctx.fillStyle = glow
    ctx.fill()
    // brasas
    for (const e of embers) {
      const ex = lerp(gx + inset * (1 - e.y), gx + gw - inset * (1 - e.y), e.x)
      const ey = lerp(backY + gh * 0.4, front - 4, e.y)
      const flick = reduce ? 0.85 : 0.7 + 0.3 * Math.sin(now * 3.2 + e.ph)
      const k = clamp(heatN * 1.45 * flick, 0, 1)
      ctx.fillStyle = k > 0.15 ? `rgb(${Math.round(lerp(70, 255, k))},${Math.round(lerp(30, 170, k * k))},${Math.round(lerp(20, 60, k))})` : '#2a1a14'
      ell(ex, ey, (5 + e.r * 5) * (gw / 700), (3 + e.r * 3) * (gw / 700))
      ctx.fill()
    }
    // llamitas
    if (heatN > 0.55 && game?.phase === 'fuego') {
      const n = 7
      for (let i = 0; i < n; i++) {
        const fx = gx + gw * (0.2 + (i / (n - 1)) * 0.6)
        const fh = gh * (heatN - 0.5) * 1.6 * (reduce ? 0.8 : 0.75 + 0.35 * Math.sin(now * 9 + i * 1.7))
        const fw = gw * 0.035
        ctx.fillStyle = heatN > 0.8 ? 'rgba(255,110,40,.85)' : 'rgba(255,190,70,.75)'
        ctx.beginPath()
        ctx.moveTo(fx - fw, front - gh * 0.25)
        ctx.quadraticCurveTo(fx - fw * 0.4, front - gh * 0.25 - fh * 0.6, fx, front - gh * 0.25 - fh)
        ctx.quadraticCurveTo(fx + fw * 0.4, front - gh * 0.25 - fh * 0.6, fx + fw, front - gh * 0.25)
        ctx.closePath()
        ctx.fill()
      }
    }
    // parrilla (barras en perspectiva)
    const bars = 13
    for (let i = 0; i < bars; i++) {
      const t = i / (bars - 1)
      const xt = lerp(gx + inset, gx + gw - inset, t)
      const xb = lerp(gx, gx + gw, t)
      ctx.strokeStyle = '#2a2a2a'
      ctx.lineWidth = Math.max(3, gw * 0.007)
      ctx.beginPath()
      ctx.moveTo(xt, backY)
      ctx.lineTo(xb, front)
      ctx.stroke()
      ctx.strokeStyle = 'rgba(200,200,200,.25)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(xt - 1, backY)
      ctx.lineTo(xb - 1, front)
      ctx.stroke()
    }
    ctx.fillStyle = '#2f2f2f'
    rr(gx + inset - 6, backY - 6, gw - inset * 2 + 12, 9, 4)
    ctx.fill()
  }

  function drawFront() {
    const { gx, gw, front } = L
    const x0 = gx - gw * 0.03
    const w0 = gw * 1.06
    ctx.fillStyle = '#8c3f28'
    ctx.fillRect(x0, front, w0, H - front)
    const bh = clamp(H * 0.045, 14, 28)
    const bw = bh * 2.6
    ctx.strokeStyle = '#5d2a1c'
    ctx.lineWidth = 3
    for (let row = 0, y = front + 12; y < H; row++, y += bh) {
      ctx.beginPath()
      ctx.moveTo(x0, y)
      ctx.lineTo(x0 + w0, y)
      ctx.stroke()
      for (let x = x0 + (row % 2 ? bw / 2 : 0); x < x0 + w0; x += bw) {
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x, Math.min(H, y + bh))
        ctx.stroke()
      }
    }
    // labio metálico
    ctx.fillStyle = '#242424'
    rr(x0 - 4, front - 4, w0 + 8, 16, 5)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,.18)'
    ctx.fillRect(x0, front - 2, w0, 3)
  }

  function drawCutShape(id, s, top, rim, marks) {
    const th = s * 0.07
    ctx.lineWidth = Math.max(2, s * 0.025)
    ctx.strokeStyle = 'rgba(40,20,14,.6)'
    if (id === 'provoleta') {
      ctx.fillStyle = '#1f1f1f'
      ell(0, th * 0.7, s * 0.44, s * 0.3)
      ctx.fill()
      ctx.fillStyle = '#3a3a3a'
      ell(0, 0, s * 0.44, s * 0.3)
      ctx.fill()
      ctx.fillRect(s * 0.4, -s * 0.04, s * 0.2, s * 0.08)
      ctx.fillStyle = rim
      ell(0, th * 0.25, s * 0.34, s * 0.23)
      ctx.fill()
      ctx.fillStyle = top
      ell(0, -th * 0.45, s * 0.34, s * 0.23)
      ctx.fill()
      ctx.stroke()
      if (marks) {
        ctx.fillStyle = '#4f7a2a'
        for (const [dx, dy] of [[-0.12, -0.05], [0.08, -0.1], [0.14, 0.04], [-0.04, 0.06], [0.0, -0.14]]) {
          ell(dx * s, dy * s, s * 0.018, s * 0.012)
          ctx.fill()
        }
      }
      ctx.fillStyle = 'rgba(255,255,255,.22)'
      ell(-s * 0.1, -s * 0.12, s * 0.12, s * 0.04)
      ctx.fill()
      return
    }
    const dims = { chorizo: [0.96, 0.3, 0.15], vacio: [1, 0.5, 0.16], tira: [0.96, 0.36, 0.06] }[id]
    const w = s * dims[0]
    const h = s * dims[1]
    const r = s * dims[2]
    ctx.fillStyle = rim
    rr(-w / 2, -h / 2 + th, w, h, r)
    ctx.fill()
    ctx.fillStyle = top
    rr(-w / 2, -h / 2, w, h, r)
    ctx.fill()
    ctx.stroke()
    ctx.save()
    rr(-w / 2, -h / 2, w, h, r)
    ctx.clip()
    if (id === 'vacio') {
      ctx.fillStyle = 'rgba(244,224,196,.8)'
      ctx.fillRect(-w / 2, -h / 2, w, h * 0.22)
    }
    if (id === 'chorizo') {
      ctx.strokeStyle = 'rgba(40,20,14,.5)'
      ctx.beginPath()
      ctx.moveTo(0, -h / 2)
      ctx.lineTo(0, h / 2)
      ctx.stroke()
    }
    if (marks) {
      ctx.strokeStyle = 'rgba(28,12,8,.55)'
      ctx.lineWidth = s * 0.04
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath()
        ctx.moveTo(k * w * 0.2 - h * 0.4, h / 2)
        ctx.lineTo(k * w * 0.2 + h * 0.4, -h / 2)
        ctx.stroke()
      }
    }
    ctx.fillStyle = 'rgba(255,255,255,.17)'
    rr(-w / 2 + w * 0.08, -h / 2 + h * 0.14, w * 0.5, h * 0.16, h * 0.08)
    ctx.fill()
    ctx.restore()
    if (id === 'tira') {
      for (const k of [-0.3, 0, 0.3]) {
        ctx.fillStyle = '#f1e4cf'
        ell(k * w, 0, h * 0.2, h * 0.2)
        ctx.fill()
        ctx.stroke()
      }
    }
  }

  function drawBars(c, cx, topY, w) {
    const h = clamp(w * 0.085, 7, 12)
    const gap = 3
    for (let side = 1; side <= 2; side++) {
      const y = topY + (side - 1) * (h + gap)
      const p = side < c.side ? GRADE_P[c.grades[0]] : side === c.side ? c.p : 0
      const x0 = cx - w / 2
      ctx.fillStyle = '#2a1712'
      rr(x0 - 2, y - 2, w + 4, h + 4, (h + 4) / 2)
      ctx.fill()
      for (const [a, b, col] of BAR_ZONES) {
        const xa = x0 + (a / 1.3) * w
        const xb = x0 + (b / 1.3) * w
        ctx.globalAlpha = 0.3
        ctx.fillStyle = col
        ctx.fillRect(xa, y, xb - xa, h)
        const fillTo = Math.min(b, p)
        if (fillTo > a) {
          ctx.globalAlpha = 1
          ctx.fillRect(xa, y, x0 + (fillTo / 1.3) * w - xa, h)
        }
      }
      ctx.globalAlpha = 1
      if (side === c.side) {
        ctx.strokeStyle = '#fff4d2'
        ctx.lineWidth = 2
        rr(x0 - 2, y - 2, w + 4, h + 4, (h + 4) / 2)
        ctx.stroke()
        const mx = x0 + (clamp(p, 0, 1.3) / 1.3) * w
        ctx.fillStyle = '#fff4d2'
        ctx.fillRect(mx - 2, y - 3, 4, h + 6)
      }
    }
    return topY - 6
  }

  function drawLabel(text, x, y, color, scale = 1) {
    const size = clamp(L.bs * 0.22, 14, 24) * scale
    ctx.font = `${size}px Lilita, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'bottom'
    ctx.lineJoin = 'round'
    ctx.lineWidth = size * 0.26
    ctx.strokeStyle = '#49281f'
    ctx.strokeText(text, x, y)
    ctx.fillStyle = color
    ctx.fillText(text, x, y)
  }

  function drawCuts() {
    if (!game) return
    const size = L.bs * 0.9
    for (const c of game.cuts) {
      const v = vcuts.get(c.id)
      if (!v) continue
      const slot = L.slots[c.slot]
      let x = slot.x
      let y = slot.y
      let alpha = 1
      let sx = 1
      let sy = 1
      const ap = now - v.appearAt
      if (ap < 0.35) {
        const t = ap / 0.35
        y -= (1 - easeOut(t)) * size * (reduce ? 0 : 0.9)
        alpha = reduce ? t : 1
      } else if (ap < 0.55 && !reduce) {
        const t = (ap - 0.35) / 0.2
        sy = 1 - 0.18 * Math.sin(Math.PI * t)
        sx = 1 + 0.1 * Math.sin(Math.PI * t)
      }
      let topCol
      let marks = false
      const stops = c.id === 'provoleta' ? CHEESE : MEAT
      const ft = now - v.flipAt
      const flipping = ft < 0.4
      if (c.side === 2 && !(flipping && ft < 0.2)) {
        topCol = colorAt(stops, v.topP)
        marks = true
      } else {
        topCol = colorAt(stops, (c.side === 1 ? c.p : v.topP) * 0.15)
      }
      if (flipping) {
        if (reduce) {
          alpha = Math.min(alpha, 0.4 + ft * 1.5)
        } else {
          y -= Math.sin((Math.PI * ft) / 0.4) * size * 0.4
          sy *= Math.max(0.1, Math.abs(Math.cos((Math.PI * ft) / 0.4)))
        }
      }
      const nd = now - v.nudgeAt
      if (nd < 0.3 && !reduce) x += Math.sin(nd * 50) * 5 * (1 - nd / 0.3)

      const lv = v.leave
      if (lv) {
        const t = now - lv.at
        if (lv.kind === 'serve') {
          if (t > 0.5) continue
          y -= easeOut(t / 0.5) * size * (reduce ? 0.2 : 1.1)
          alpha = 1 - t / 0.5
        } else if (lv.kind === 'burn') {
          if (t > 0.9) continue
          alpha = 1 - t / 0.9
          topCol = colorAt(stops, 1.3)
        } else if (lv.kind === 'steal') {
          if (t > 0.45) continue
          const k = easeOut(t / 0.35)
          x = lerp(slot.x, lv.toX, k)
          y = lerp(slot.y, lv.toY, k) - Math.sin(Math.PI * clamp(t / 0.35, 0, 1)) * size * 0.6
          alpha = t > 0.35 ? 1 - (t - 0.35) / 0.1 : 1
        }
      }
      const rimCol = colorAt(stops, c.state === 'parrilla' ? c.p : v.topP)
      const p = c.p
      const inWindow = c.state === 'parrilla' && !lv && p >= 0.82 && p <= 1.02
      const burning = c.state === 'parrilla' && !lv && p > 1.02
      const targeted = game.lois.active && game.lois.target === c.id
      ctx.save()
      ctx.globalAlpha = clamp(alpha, 0, 1)
      ctx.translate(x, y)
      if (inWindow || burning || targeted) {
        const pulse = reduce ? 0.7 : 0.55 + 0.45 * Math.sin(now * 10)
        ctx.shadowColor = burning || targeted ? `rgba(255,80,40,${pulse})` : `rgba(255,212,67,${pulse})`
        ctx.shadowBlur = 22
      }
      ctx.scale(sx, sy)
      drawCutShape(c.id, size, topCol, rimCol, marks)
      ctx.restore()

      if (c.state === 'parrilla' && !lv) {
        const bw = Math.max(48, L.bs * 0.86)
        const topY = slot.y - L.bh * 0.5 - 22
        const labelY = drawBars(c, slot.x, topY, bw)
        const bounce = reduce ? 1 : 1 + 0.08 * Math.sin(now * 12)
        if (targeted) drawLabel('¡Ojo, Lois!', slot.x, labelY, '#ff8a6a')
        else if (inWindow) drawLabel(c.side === 1 ? '¡Vuelta!' : '¡Sacalo!', slot.x, labelY, '#ffd443', bounce)
        else if (burning) drawLabel('¡Se quema!', slot.x, labelY, '#ff8a6a', bounce)
        // humo / vapor según punto
        if (!reduce || Math.random() < 0.3) {
          if (p > 1.02 && Math.random() < 0.35) spawn('smoke', slot.x, slot.y - 6, 1)
          else if (p > 0.55 && Math.random() < 0.08) spawn('steam', slot.x, slot.y - 6, 1)
        }
      }
    }
  }

  function drawParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const q = particles[i]
      q.life -= dt
      if (q.life <= 0) {
        particles.splice(i, 1)
        continue
      }
      q.x += q.vx * dt
      q.y += q.vy * dt
      if (q.kind === 'spark' || q.kind === 'star') q.vy += 260 * dt
      else q.r += dt * 10
      const k = q.life / q.max
      if (q.kind === 'spark') ctx.fillStyle = `rgba(255,${Math.round(150 + 80 * k)},60,${k})`
      else if (q.kind === 'star') ctx.fillStyle = `rgba(255,212,67,${k})`
      else if (q.kind === 'smoke') ctx.fillStyle = `rgba(110,100,96,${0.3 * k})`
      else ctx.fillStyle = `rgba(235,230,220,${0.32 * k})`
      ell(q.x, q.y, q.r, q.r)
      ctx.fill()
    }
  }

  function render(dt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, W, H)
    const target = game ? (game.phase === 'fuego' ? game.heat : 40 + 25 * game.brasa) : carbonSeco ? 42 : 18
    dispHeat += (target - dispHeat) * Math.min(1, dt * 12)
    drawFloorAndGrill(clamp(dispHeat / 100, 0, 1))
    drawCuts()
    drawFront()
    drawParticles(dt)
  }

  function updateDom(dt) {
    // HUD
    if (game && mode === 'play') {
      const rem = phaseRemaining(game)
      const label = game.phase === 'fuego' ? 'Brasas' : game.phase === 'parrilla' ? 'Parrilla' : '¡Va!'
      clock.textContent = `${label} ${Math.ceil(rem)} s`
      clock.classList.toggle('is-low', game.phase !== 'transicion' && rem <= 5)
    } else if (mode === 'intro') clock.textContent = 'Listo'
    else clock.textContent = '¡Servido!'
    // medidor de calor
    if (game && game.phase === 'fuego') {
      needle.style.left = `${clamp(dispHeat, 0, 100)}%`
      const z = heatZone(game.heat)
      meterLabel.textContent =
        z === 'apagado' ? '¡Se apaga! Abanicá' : z === 'tibio' ? 'Más aire…' : z === 'verde' ? (game.combo >= 2 ? `¡Zona verde! Ritmo x${game.combo}` : '¡Zona verde! Mantenela') : '¡Mucho fuego! Pará un toque'
    }
    // Lale
    if (laleAnim.until && now > laleAnim.until) {
      laleAnim.pose = 'idle'
      laleAnim.until = 0
    }
    setImg(laleImg, pose('lale', mode === 'ending' || mode === 'done' ? 'celebrate' : laleAnim.pose))
    let ly = reduce ? 0 : Math.sin(now * 2.2) * 3
    let lsx = 1
    let lsy = 1
    const k = now - laleAnim.kickAt
    if (!reduce && k < 0.32) {
      lsy = k < 0.1 ? 1 - 0.07 * Math.sin((Math.PI * k) / 0.1) : 1 + 0.05 * Math.sin((Math.PI * (k - 0.1)) / 0.22)
      lsx = 1 + (1 - lsy) * 0.6
    }
    laleImg.style.transform = `translateX(-50%) translateY(${ly.toFixed(1)}px) scale(${lsx.toFixed(3)},${lsy.toFixed(3)})`
    // costados
    for (const id of ['zelois', 'cepi']) {
      const a = sideAnim[id]
      const node = id === 'zelois' ? zelois : cepi
      if (a.until && now > a.until) {
        a.pose = 'idle'
        a.until = 0
      }
      setImg(node.img, pose(id, mode === 'ending' || mode === 'done' ? 'celebrate' : a.pose))
      const h = now - a.hopAt
      const hop = !reduce && h < 0.35 ? -Math.sin((Math.PI * h) / 0.35) * 12 : 0
      node.wrap.style.transform = `translateY(${hop.toFixed(1)}px)`
    }
    // globitos
    for (const id of Object.keys(bubbles)) {
      const b = bubbles[id]
      if (b.until && now > b.until) {
        b.node.classList.remove('is-on')
        b.until = 0
      }
    }
    // Lois
    if (loisView.visible) {
      let x
      if (loisView.exitAt > -9 && now >= loisView.exitAt) {
        const t = (now - loisView.exitAt) / 0.6
        const out = loisView.side === 'left' ? -L.ls - 20 : W + 20
        x = lerp(loisView.exitFrom, out, easeOut(t))
        if (t >= 1) {
          loisView.visible = false
          loisBtn.hidden = true
        }
      } else if (loisView.exitAt > -9) {
        x = loisView.exitFrom
      } else {
        x = loisX(game?.lois.progress || 0)
      }
      loisView.lastX = x
      const hop = reduce ? 0 : -Math.abs(Math.sin(now * 11)) * 7
      loisBtn.style.left = `${x}px`
      loisBtn.style.transform = `translateY(${hop.toFixed(1)}px)`
      loisTag.hidden = loisView.exitAt > -9
      const b = bubbles.lois.node
      b.style.bottom = `${60 + L.ls + 30}px`
      b.style.top = 'auto'
      if (loisView.side === 'right') {
        b.style.left = 'auto'
        b.style.right = `${clamp(W - (x + L.ls * 0.75), 8, W - 120)}px`
        b.style.transformOrigin = '100% 100%'
      } else {
        b.style.right = 'auto'
        b.style.left = `${clamp(x + L.ls * 0.3, 8, W - 120)}px`
        b.style.transformOrigin = '0% 100%'
      }
    }
    // pops
    for (let i = popList.length - 1; i >= 0; i--) {
      if (now > popList[i].until) {
        popList[i].node.remove()
        popList.splice(i, 1)
      }
    }
    // sacudida
    const st = now - shakeAt
    if (st < 0.3) {
      const a = shakeAmp * (1 - st / 0.3)
      stage.style.transform = `translate(${((Math.random() - 0.5) * 2 * a).toFixed(1)}px,${((Math.random() - 0.5) * 2 * a).toFixed(1)}px)`
    } else if (stage.style.transform) {
      stage.style.transform = ''
    }
  }

  function frame(ts) {
    if (destroyed) return
    raf = win.requestAnimationFrame(frame)
    if (lastTs == null) lastTs = ts
    let dt = clamp((ts - lastTs) / 1000, 0, 0.05)
    lastTs = ts
    if (paused) dt = 0
    now += dt
    if (mode === 'play' && game) {
      if (hitstop > 0) hitstop -= dt
      else step(game, dt)
      handleEvents(drainEvents(game))
      if (now >= nextSizzle && game.cuts.some((c) => c.state === 'parrilla')) {
        const maxP = Math.max(...game.cuts.filter((c) => c.state === 'parrilla').map((c) => c.p))
        sfx('sizzle', 0.4 + Math.min(0.5, maxP * 0.4))
        nextSizzle = now + 1.5
      }
    } else if (mode === 'ending' && now - endAt > 1.1) {
      mode = 'done'
      sfx('fanfare', lastResult.stars)
      showEnd(lastResult)
    }
    render(dt)
    updateDom(dt)
  }

  showIntro()
  raf = win.requestAnimationFrame(frame)

  return {
    destroy() {
      if (destroyed) return
      destroyed = true
      ac.abort()
      if (raf) win.cancelAnimationFrame?.(raf)
      raf = 0
      ro?.disconnect?.()
      particles.length = 0
      popList.length = 0
      root.remove()
    },
  }
}
