/**
 * 16:30 · Postal Final de «Sábado en el quincho · Operación Asado».
 *
 * La postal que se ve es el mismo <canvas> de 1280×720 que se descarga: fondo
 * del atardecer, la familia en pose de foto, las siete medallas, los dibujos de Martu y dos frases del
 * sábado. Todo se compone en el navegador, así que funciona sin conexión.
 *
 * Contrato con mapa.mjs: mountPostal({ container, audio, cast, summary, onReplay, onBack }) → { destroy() }
 * buildPostalModel(summary, castIds) es pura y se prueba en Node.
 */
import { CHAPTERS, prefersReducedMotion } from './contrato.mjs'
import { ELENCO } from './elenco.mjs'
import { getBackdrop } from './fondos.mjs'
import { haptic } from './feel.mjs'
import { DIBUJOS, paintStrokes } from './cap7-reglas.mjs'

const FONT_LILITA = new URL('../vendor/lilita-one-latin-400-normal.woff2', import.meta.url).href
const FONT_NUNI = new URL('../vendor/nunito-latin-900-normal.woff2', import.meta.url).href
const BACKDROP_URL = new URL(`../${getBackdrop('postal')}`, import.meta.url).href

const PHOTO_W = 1280
const PHOTO_H = 720
const PRIVADO_H = 56

// Orden de foto familiar: los extremos de la fila de atrás son los que dicen las frases.
const FAMILY_ROWS = Object.freeze({
  atras: Object.freeze(['zelois', 'mami', 'lale', 'cepi', 'ema']),
  adelante: Object.freeze(['facu', 'kichi', 'mery', 'martu', 'lois', 'valen']),
})
const QUOTES = Object.freeze([
  Object.freeze({ who: 'Ze Lois', text: '«¿Comiste, Luisa?»' }),
  Object.freeze({ who: 'Las mellis', text: '«¡Hay que compartir!»' }),
])

/** Modelo puro de la postal a partir de session.summary() y los ids del elenco a mostrar. */
export function buildPostalModel(summary, castIds = []) {
  const played = new Map((summary?.chapters || []).filter((c) => c.completed && c.result).map((c) => [c.id, c.result]))
  const medals = CHAPTERS.map(({ id, number, time, title }) => {
    const result = played.get(id)
    return {
      id,
      number,
      time,
      title,
      completed: Boolean(result),
      stars: result ? result.stars : 0,
      medal: result ? result.medal : 'Falta jugar',
    }
  })
  const totalStars = medals.reduce((sum, m) => sum + m.stars, 0)
  const maxStars = CHAPTERS.length * 3
  let headline = `Vamos ${played.size} de ${CHAPTERS.length}`
  if (totalStars === maxStars) headline = '¡Sábado perfecto!'
  else if (played.size === CHAPTERS.length) headline = '¡Qué sábado, familia!'
  else if (played.size === 0) headline = 'El sábado recién arranca'

  const cast = Object.entries(FAMILY_ROWS).flatMap(([row, ids]) =>
    ids.filter((id) => castIds.includes(id)).map((id) => ({ id, name: ELENCO[id].shortName || ELENCO[id].name, row })),
  )
  return {
    headline,
    totalStars,
    maxStars,
    starsText: `${totalStars}/${maxStars}`,
    medals,
    cast,
    quotes: QUOTES.map((q) => ({ ...q })),
    dibujos: played.get('cap7')?.flags?.dibujosMartu || [],
    fileName: 'sabado-en-el-quincho-postal.png',
  }
}

// ---------------------------------------------------------------------------
// Composición en canvas (siempre en el espacio 1280×720 de la postal)
// ---------------------------------------------------------------------------
const TAU = Math.PI * 2
const INK = '#49281f'
const CREAM = '#fff4d2'
const GOLD = '#ffd443'
const MEDAL_TONES = Object.freeze({
  3: Object.freeze(['#fff0a3', '#f0ac1c']),
  2: Object.freeze(['#ffffff', '#b3bcc7']),
  1: Object.freeze(['#f7cfa2', '#bd7438']),
})

function roundRect(g, x, y, w, h, r) {
  g.beginPath()
  g.moveTo(x + r, y)
  g.arcTo(x + w, y, x + w, y + h, r)
  g.arcTo(x + w, y + h, x, y + h, r)
  g.arcTo(x, y + h, x, y, r)
  g.arcTo(x, y, x + w, y, r)
  g.closePath()
}

/** Escribe ajustando el cuerpo entre `size` y `min`; si aun así no entra, corta con puntos suspensivos. */
function fitText(g, text, x, y, maxWidth, size, min, family = 'Lilita') {
  const font = (px) => `${family === 'Lilita' ? 400 : 900} ${px}px ${family},sans-serif`
  let px = size
  g.font = font(px)
  while (px > min && g.measureText(text).width > maxWidth) g.font = font(--px)
  let out = text
  while (out.length > 1 && g.measureText(out).width > maxWidth) out = `${out.slice(0, -2).trimEnd()}…`
  g.fillText(out, x, y)
}

function outlined(g, text, x, y, stroke, fill) {
  g.lineJoin = 'round'
  g.lineWidth = stroke
  g.strokeStyle = INK
  g.strokeText(text, x, y)
  g.fillStyle = fill
  g.fillText(text, x, y)
  return g.measureText(text).width
}

function drawBackdrop(g, art) {
  g.fillStyle = '#c9703d'
  g.fillRect(0, 0, PHOTO_W, PHOTO_H)
  if (art.backdrop.status === 'ready') g.drawImage(art.backdrop.img, 0, 0, PHOTO_W, PHOTO_H)
  for (const [y0, y1, a0, a1] of [[0, 210, 0.46, 0], [430, PHOTO_H, 0, 0.3]]) {
    const shade = g.createLinearGradient(0, y0, 0, y1)
    shade.addColorStop(0, `rgba(58,22,10,${a0})`)
    shade.addColorStop(1, `rgba(58,22,10,${a1})`)
    g.fillStyle = shade
    g.fillRect(0, y0, PHOTO_W, y1 - y0)
  }
}

function drawFrame(g) {
  g.strokeStyle = CREAM
  g.lineWidth = 36
  g.strokeRect(0, 0, PHOTO_W, PHOTO_H)
  g.strokeStyle = INK
  g.lineWidth = 3
  g.strokeRect(19, 19, PHOTO_W - 38, PHOTO_H - 38)
}

function drawTitle(g, model) {
  g.textAlign = 'left'
  g.textBaseline = 'alphabetic'
  g.font = '400 68px Lilita,sans-serif'
  const w = outlined(g, 'Sábado ', 50, 100, 13, CREAM)
  outlined(g, 'en el quincho', 50 + w, 100, 13, GOLD)

  g.font = '400 31px Lilita,sans-serif'
  const pill = g.measureText(model.headline).width + 44
  g.fillStyle = INK
  roundRect(g, 48, 122, pill, 48, 24)
  g.fill()
  g.fillStyle = GOLD
  g.fillText(model.headline, 70, 157)
}

/** Estampilla con el total de estrellas y el matasellos del quincho. */
function drawStamp(g, model) {
  const w = 176
  const h = 156
  g.save()
  g.translate(1132, 122)
  g.rotate(0.07)
  g.shadowColor = 'rgba(40,14,6,.5)'
  g.shadowBlur = 14
  g.shadowOffsetY = 5
  g.fillStyle = CREAM
  g.beginPath()
  // Borde dentado: medialunas hacia adentro en los cuatro lados
  const teeth = (x0, y0, x1, y1, n) => {
    const dx = (x1 - x0) / n
    const dy = (y1 - y0) / n
    const a = Math.atan2(dy, dx)
    for (let i = 0; i < n; i++) g.arc(x0 + dx * (i + 0.5), y0 + dy * (i + 0.5), 5, a + Math.PI, a, true)
  }
  g.moveTo(-w / 2, -h / 2)
  teeth(-w / 2, -h / 2, w / 2, -h / 2, 11)
  teeth(w / 2, -h / 2, w / 2, h / 2, 10)
  teeth(w / 2, h / 2, -w / 2, h / 2, 11)
  teeth(-w / 2, h / 2, -w / 2, -h / 2, 10)
  g.closePath()
  g.fill()
  g.shadowColor = 'transparent'
  g.strokeStyle = '#c9703d'
  g.lineWidth = 3
  g.strokeRect(-w / 2 + 14, -h / 2 + 14, w - 28, h - 28)

  g.textAlign = 'center'
  g.font = '400 56px Lilita,sans-serif'
  outlined(g, '★', 0, -10, 7, GOLD)
  g.fillStyle = INK
  g.font = '400 44px Lilita,sans-serif'
  g.fillText(model.starsText, 0, 33)
  g.font = '900 18px Nuni,sans-serif'
  g.fillText('ESTRELLAS', 0, 55)

  g.strokeStyle = 'rgba(73,40,31,.5)'
  g.lineWidth = 3
  for (let i = 0; i < 4; i++) {
    g.beginPath()
    for (let x = 0; x <= 96; x += 4) g.lineTo(-w / 2 - 70 + x, -34 + i * 15 + Math.sin(x / 9) * 4)
    g.stroke()
  }
  g.restore()
}

function drawPerson(g, person, x, y, r, entry) {
  g.save()
  g.shadowColor = 'rgba(40,14,6,.55)'
  g.shadowBlur = 12
  g.shadowOffsetY = 5
  g.fillStyle = INK
  g.beginPath()
  g.arc(x, y, r + 3, 0, TAU)
  g.fill()
  g.restore()
  g.fillStyle = CREAM
  g.beginPath()
  g.arc(x, y, r, 0, TAU)
  g.fill()

  g.save()
  const inner = r - 4
  g.beginPath()
  g.arc(x, y, inner, 0, TAU)
  g.clip()
  const face = g.createRadialGradient(x - r * 0.3, y - r * 0.4, 4, x, y, r)
  face.addColorStop(0, '#fffaf0')
  face.addColorStop(1, '#f1d296')
  g.fillStyle = face
  g.fillRect(x - r, y - r, r * 2, r * 2)
  if (entry.status === 'missing') {
    g.globalAlpha = 0.28
    g.fillStyle = ELENCO[person.id].color
    g.fillRect(x - r, y - r, r * 2, r * 2)
    g.globalAlpha = 1
    g.fillStyle = INK
    g.textAlign = 'center'
    g.font = '400 46px Lilita,sans-serif'
    g.fillText(person.name.slice(0, 2).toUpperCase(), x, y + 13)
  }
  g.restore()

  // El círculo es el soporte, nunca una máscara de la cara o las orejas.
  if (entry.status === 'ready') {
    const im = entry.img
    const scale = (inner * 1.85) / Math.max(im.naturalWidth, im.naturalHeight)
    const w = im.naturalWidth * scale
    const h = im.naturalHeight * scale
    g.imageSmoothingQuality = 'high'
    g.drawImage(im, x - w / 2, y - h / 2 - 3, w, h)
  }

  g.font = '400 21px Lilita,sans-serif'
  const w = g.measureText(person.name).width + 22
  g.fillStyle = INK
  roundRect(g, x - w / 2, y + r - 6, w, 27, 13)
  g.fill()
  g.fillStyle = CREAM
  g.textAlign = 'center'
  g.fillText(person.name, x, y + r + 14)
}

/** Espacio fijo de impresión. Cada retrato reserva también su rótulo inferior. */
export function postalLayout(model) {
  const faces = []
  for (const [row, y] of [['atras', 236], ['adelante', 372]]) {
    const people = model.cast.filter((p) => p.row === row)
    people.forEach((person, i) => faces.push({
      person, x: PHOTO_W / 2 + (i - (people.length - 1) / 2) * 126, y, r: 54,
    }))
  }
  return {
    faces,
    quotes: [{ x: 40, y: 236, w: 192, right: true }, { x: 1048, y: 236, w: 192, right: false }],
    medals: model.medals.map((_, i) => ({
      x: 40 + (i % 4) * 303, y: 466 + Math.floor(i / 4) * 110, w: 291, h: 98,
    })),
    // El octavo lugar es de Martu: sus cuatro hojas, colgadas al lado de las medallas
    dibujos: { x: 949, y: 576, w: 291, h: 98 },
  }
}

/** Globo de diálogo en un costado, con la punta hacia la familia. */
function drawQuote(g, quote, x, y, w, pointsRight) {
  const h = 110
  const tipX = pointsRight ? x + w : x
  const dir = pointsRight ? 1 : -1
  g.save()
  g.shadowColor = 'rgba(40,14,6,.45)'
  g.shadowBlur = 10
  g.shadowOffsetY = 4
  g.fillStyle = CREAM
  roundRect(g, x, y, w, h, 24)
  g.fill()
  g.shadowColor = 'transparent'
  g.beginPath()
  g.moveTo(tipX - dir * 4, y + 34)
  g.lineTo(tipX + dir * 24, y + 56)
  g.lineTo(tipX - dir * 4, y + 66)
  g.closePath()
  g.fill()
  g.textAlign = 'center'
  g.fillStyle = '#803e26'
  // Dos renglones cortos: se lee también con la postal achicada en el celular
  const words = quote.text.split(' ')
  const cut = Math.ceil(words.length / 2)
  fitText(g, words.slice(0, cut).join(' '), x + w / 2, y + 39, w - 26, 34, 24)
  fitText(g, words.slice(cut).join(' '), x + w / 2, y + 72, w - 26, 34, 24)
  g.fillStyle = '#2f6f58'
  fitText(g, quote.who, x + w / 2, y + 97, w - 26, 21, 18)
  g.restore()
}

function drawMedal(g, m, x, y, w, h) {
  g.globalAlpha = m.completed ? 1 : 0.8
  g.fillStyle = m.completed ? CREAM : '#e6d3ae'
  roundRect(g, x, y, w, h, 20)
  g.fill()
  g.globalAlpha = 1
  g.strokeStyle = INK
  g.lineWidth = 3
  g.stroke()

  const cx = x + 40
  const cy = y + h / 2
  const r = 28
  if (m.completed) {
    const [light, dark] = MEDAL_TONES[m.stars]
    const tone = g.createRadialGradient(cx - 12, cy - 14, 2, cx, cy, r)
    tone.addColorStop(0, light)
    tone.addColorStop(1, dark)
    g.fillStyle = tone
  } else g.fillStyle = '#cdb88f'
  g.beginPath()
  g.arc(cx, cy, r, 0, TAU)
  g.fill()
  g.lineWidth = 4
  if (!m.completed) g.setLineDash([7, 6])
  g.stroke()
  g.setLineDash([])
  g.textAlign = 'center'
  g.fillStyle = INK
  g.font = '400 33px Lilita,sans-serif'
  g.fillText(String(m.number), cx, cy + 11)

  const tx = x + 78
  const tw = w - 78 - 14
  g.textAlign = 'left'
  g.fillStyle = m.completed ? '#803e26' : '#6b5238'
  fitText(g, m.completed ? m.medal : m.title, tx, y + 41, tw, 27, 18)
  if (m.completed) {
    g.font = '400 29px Lilita,sans-serif'
    for (let i = 0; i < 3; i++) outlined(g, '★', tx + i * 31, y + 78, 4, i < m.stars ? GOLD : '#cdb88f')
  } else {
    g.font = '900 21px Nuni,sans-serif'
    g.fillText(m.medal, tx, y + 76)
  }
  g.textAlign = 'right'
  g.fillStyle = '#6b4630'
  g.font = '900 21px Nuni,sans-serif'
  g.fillText(m.time, x + w - 16, y + 76)
}

function drawDibujos(g, dibujos, { x, y, w, h }) {
  const lado = h - 22
  const paso = (w - lado) / (DIBUJOS.length - 1)
  DIBUJOS.forEach((d, i) => {
    const hecho = dibujos.find((e) => e.id === d.id)
    g.save()
    g.translate(x + lado / 2 + i * paso, y + h / 2)
    g.rotate(i % 2 ? 0.06 : -0.06)
    g.fillStyle = hecho ? '#fffdf6' : '#e6d3ae'
    g.strokeStyle = INK
    g.lineWidth = 2.5
    if (!hecho) { g.globalAlpha = 0.8; g.setLineDash([7, 6]) }
    g.fillRect(-lado / 2, -lado / 2, lado, lado)
    g.strokeRect(-lado / 2, -lado / 2, lado, lado)
    if (hecho) paintStrokes(g, hecho.trazos, 0, 0, lado * 0.42, 0.13)
    g.restore()
  })
}

function drawPostcard(g, model, art) {
  g.save()
  g.clearRect(0, 0, PHOTO_W, PHOTO_H)
  g.textBaseline = 'alphabetic'
  drawBackdrop(g, art)
  drawFrame(g)
  drawTitle(g, model)
  drawStamp(g, model)
  const layout = postalLayout(model)
  for (const { person, x, y, r } of layout.faces) {
    drawPerson(g, person, x, y, r, art.portraits.get(person.id))
  }
  layout.quotes.forEach(({ x, y, w, right }, i) => drawQuote(g, model.quotes[i], x, y, w, right))
  layout.medals.forEach(({ x, y, w, h }, i) => drawMedal(g, model.medals[i], x, y, w, h))
  drawDibujos(g, model.dibujos, layout.dibujos)
  g.restore()
}

// ---------------------------------------------------------------------------
// Pantalla
// ---------------------------------------------------------------------------
const ICON_SOUND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 9h4l5-4v14l-5-4h-4z" fill="currentColor"/><path d="M16 8.5a5 5 0 010 7M18.8 6a8.6 8.6 0 010 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
const ICON_MUTED = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 9h4l5-4v14l-5-4h-4z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>'

const CSS = `
@font-face{font-family:Lilita;src:url(${FONT_LILITA})}
@font-face{font-family:Nuni;src:url(${FONT_NUNI});font-weight:900}
.pf{position:absolute;inset:0;overflow:hidden;overflow:clip;background:#5a2a18;color:#fff4d2;font:900 clamp(14px,2.4vh,18px)/1.25 Nuni,sans-serif;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;isolation:isolate}
.pf *{box-sizing:border-box}
.pf-ambient{position:absolute;inset:-24px;background:url(${BACKDROP_URL}) center/cover no-repeat;filter:blur(18px) brightness(.62) saturate(1.15);transform:scale(1.06)}
.pf-card{position:absolute;border-radius:10px;overflow:hidden;box-shadow:0 6px 0 #8d482a,0 22px 46px #1d0a04cc;opacity:0}
.pf-card.is-developed{opacity:1}
.pf-card.is-developed::after{content:"";position:absolute;inset:0;pointer-events:none;background:#fff4d2;opacity:0}
@media(prefers-reduced-motion:no-preference){
  .pf:not(.pf--rm) .pf-card.is-developed{animation:pfdrop .55s cubic-bezier(.18,.95,.35,1) backwards}
  .pf:not(.pf--rm) .pf-card.is-developed::after{animation:pfexpose .58s ease-out both}
  @keyframes pfexpose{0%{opacity:.12}14%{opacity:.76}100%{opacity:0}}
}
@media(prefers-reduced-motion:reduce){.pf-btn{transition:none}}
.pf-photo{position:static;display:block;width:100%;height:100%}
.pf-fx{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.pf-side{position:absolute;display:flex;flex-direction:column;justify-content:center;gap:12px}
.pf-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
.pf-kicker{font:400 1.25em/1.05 Lilita,sans-serif;color:#fff4d2;-webkit-text-stroke:.16em #49281f;paint-order:stroke fill}
.pf-kicker small{display:block;color:#ffd443;font-size:.8em}
.pf-btn{font:400 1.08em/1.12 Lilita,sans-serif;color:#49281f;background:#fff4d2;border:0;border-radius:14px;min-height:54px;padding:.4em .8em;box-shadow:0 .2em #8d482a,0 .32em .45em #0007;cursor:pointer;transition:transform .09s,box-shadow .09s,filter .12s}
.pf-btn:hover{filter:brightness(1.04)}
.pf-btn:active{transform:translateY(.14em) scale(.98);box-shadow:0 .06em #8d482a,0 .12em .2em #0007}
.pf-btn:focus-visible{outline:3.5px solid #ffd443;outline-offset:3px}
.pf-btn[disabled]{filter:saturate(.5) brightness(.9);cursor:progress}
.pf-btn--gold{background:linear-gradient(180deg,#ffe46b 0%,#ffc933 100%);min-height:60px}
.pf-icon{width:48px;height:48px;min-height:48px;padding:0;flex:none;border-radius:50%;display:grid;place-items:center}
.pf-icon svg{width:25px;height:25px}
.pf-status{min-height:2.5em;text-align:center;text-shadow:0 1px 4px #000a}
.pf-status.is-bad{color:#ffc9b5}
@keyframes pfdrop{0%{opacity:.6;transform:translateY(-12px) rotate(-1.2deg) scale(.98)}100%{opacity:1;transform:none}}
@media (max-height:460px){
  .pf-side{gap:9px}
  .pf-btn{min-height:48px}
  .pf-btn--gold{min-height:52px}
}
.pf--rm .pf-card{animation:none}
.pf--rm .pf-btn{transition:none}
`

export function mountPostal({ container, audio, cast, summary, onReplay, onBack } = {}) {
  if (!container) throw new TypeError('postal: falta container')
  const doc = container.ownerDocument
  const win = doc.defaultView
  const ac = new AbortController()
  const { signal } = ac
  const reduce = prefersReducedMotion()
  // Los 8 Pixar listos más los pendientes, que salen con su inicial: en la foto está toda la familia.
  const ready = cast.listReady()
  const model = buildPostalModel(summary, [...ready, ...cast.listPending()])
  let destroyed = false

  const sfx = (name, ...args) => {
    try {
      audio?.[name]?.(...args)
    } catch {
      /* el audio nunca rompe la postal */
    }
  }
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

  // ---------- Imágenes ----------
  function loadImage(src) {
    const entry = { img: el('img', '', { alt: '' }), status: 'loading' }
    entry.done = new Promise((resolve) => {
      const settle = (status) => () => {
        entry.status = status
        resolve()
      }
      entry.img.addEventListener('load', settle('ready'), { signal })
      entry.img.addEventListener('error', settle('missing'), { signal })
    })
    entry.img.src = src
    return entry
  }
  const art = {
    backdrop: loadImage(BACKDROP_URL),
    portraits: new Map(model.cast.map(({ id }) => [id, ready.includes(id) ? loadImage(cast.portrait(id)) : { status: 'missing' }])),
  }

  // ---------- DOM ----------
  const doneCount = model.medals.filter((m) => m.completed).length
  const root = el('div', `pf${reduce ? ' pf--rm' : ''}`, { role: 'region', 'aria-label': 'Postal Final del sábado' })
  const card = el('div', 'pf-card')
  const photo = el('canvas', 'pf-photo', {
    role: 'img',
    'aria-label': `Postal de Sábado en el quincho. ${model.headline}. ${model.totalStars} de ${model.maxStars} estrellas, ${doneCount} de ${model.medals.length} medallas: ${model.medals
      .map((m) => `capítulo ${m.number}, ${m.medal}`)
      .join('; ')}. ${model.quotes.map((q) => `${q.who}: ${q.text}`).join(' ')}`,
  })
  photo.width = PHOTO_W
  photo.height = PHOTO_H
  const pen = photo.getContext('2d')
  card.append(photo)

  function button(act, text, cls, fn) {
    const b = el('button', `pf-btn ${cls}`, { type: 'button', 'data-act': act, text })
    b.addEventListener('click', fn, { signal })
    return b
  }
  const side = el('div', 'pf-side')
  const top = el('div', 'pf-top')
  const muteBtn = button('mute', '', 'pf-icon', toggleMute)
  top.append(el('div', 'pf-kicker', { html: '<small>16:30</small>Postal Final' }), muteBtn)
  const downloadBtn = button('download', 'Descargar Postal (.png)', 'pf-btn--gold', download)
  const status = el('div', 'pf-status', { role: 'status' })
  side.append(
    top,
    downloadBtn,
    button('back', 'Volver al Mapa', '', back),
    button('replay', 'Jugar otro sábado', '', () => {
      sfx('ui', true)
      onReplay?.()
    }),
    status,
  )
  const fx = el('canvas', 'pf-fx', { 'aria-hidden': 'true' })
  const fxPen = fx.getContext('2d')
  root.append(el('style', '', { text: CSS }), el('div', 'pf-ambient', { 'aria-hidden': 'true' }), fx, card, side)
  container.append(root)

  // ---------- Layout: foto 16:9 a la izquierda, botones a la derecha y sobre «Privado» ----------
  let W = 0
  let H = 0
  function layout() {
    const r = container.getBoundingClientRect()
    W = Math.max(320, Math.round(r.width || win.innerWidth))
    H = Math.max(260, Math.round(r.height || win.innerHeight))
    const gap = H < 460 ? 12 : 24
    const sideW = W < 1000 ? 186 : 226
    const cardW = Math.round(Math.min(W - sideW - gap * 3, ((H - gap * 2) * 16) / 9))
    const cardH = Math.round((cardW * 9) / 16)
    const left = Math.round((W - cardW - gap - sideW) / 2)
    const cardTop = Math.round((H - cardH) / 2)
    const box = (node, x, y, w, h) => Object.assign(node.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` })
    box(card, left, cardTop, cardW, cardH)
    const sideTop = Math.min(cardTop, gap * 2)
    box(side, left + cardW + gap, sideTop, sideW, H - PRIVADO_H - 8 - sideTop)
    const dpr = Math.min(2, win.devicePixelRatio || 1)
    fx.width = Math.round(W * dpr)
    fx.height = Math.round(H * dpr)
    fxPen.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  layout()
  let ro = null
  if (typeof win.ResizeObserver === 'function') {
    ro = new win.ResizeObserver(layout)
    ro.observe(container)
  } else win.addEventListener('resize', layout, { signal })

  // ---------- Composición ----------
  const fonts = ['400 40px Lilita', '900 20px Nuni'].map((f) => doc.fonts?.load?.(f).catch(() => {}))
  const composed = Promise.all([art.backdrop.done, ...[...art.portraits.values()].map((p) => p.done), ...fonts]).then(() => {
    if (destroyed) return
    drawPostcard(pen, model, art)
    card.classList.add('is-developed')
    sfx('camera')
    haptic('medium')
    if (!reduce && model.totalStars > 0) burst()
  })

  // ---------- Descarga ----------
  const openUrls = new Map() // url → timer que la libera
  function release(url) {
    win.clearTimeout(openUrls.get(url))
    openUrls.delete(url)
    URL.revokeObjectURL(url)
  }
  function setStatus(text, bad = false) {
    status.textContent = text
    status.classList.toggle('is-bad', bad)
  }
  async function download() {
    if (downloadBtn.disabled) return
    sfx('unlock')
    sfx('ui', true)
    downloadBtn.disabled = true
    setStatus('Armando la postal…')
    try {
      await composed
      if (destroyed) return
      const blob = await new Promise((resolve) => photo.toBlob(resolve, 'image/png'))
      if (destroyed) return
      if (!blob) throw new Error('El navegador no generó el PNG')
      const url = URL.createObjectURL(blob)
      openUrls.set(url, win.setTimeout(() => release(url), 10000))
      const link = el('a')
      link.href = url
      link.download = model.fileName
      root.append(link)
      link.click()
      link.remove()
      setStatus('Postal guardada en tus descargas')
      sfx('shine')
    } catch {
      if (!destroyed) setStatus('No se pudo guardar la postal. Probá de nuevo.', true)
    } finally {
      downloadBtn.disabled = false
    }
  }

  // ---------- Botones y teclado ----------
  function back() {
    sfx('ui', false)
    onBack?.()
  }
  function syncMute() {
    const m = Boolean(audio?.isMuted?.())
    muteBtn.innerHTML = m ? ICON_MUTED : ICON_SOUND
    muteBtn.setAttribute('aria-label', m ? 'Activar sonido' : 'Silenciar sonido')
    muteBtn.setAttribute('aria-pressed', String(m))
  }
  function toggleMute() {
    audio?.toggleMute?.()
    syncMute()
  }
  syncMute()
  // Consumir el atajo una sola vez, incluso si se usa sin el mapa.
  win.addEventListener('keydown', (e) => {
    if (e.metaKey || e.altKey || e.ctrlKey || e.repeat) return
    if (e.code !== 'KeyM' && e.code !== 'Escape') return
    e.stopImmediatePropagation()
    if (e.code === 'KeyM') toggleMute()
    else back()
  }, { signal, capture: true })

  // ---------- Luciérnagas y festejo ----------
  let raf = 0
  let lastTs = null
  let now = 0
  const rand = Math.random
  const flies = Array.from({ length: 22 }, () => ({ x: rand(), y: rand(), ph: rand() * TAU, sp: 0.4 + rand() * 0.8, r: 1.6 + rand() * 2 }))
  const confetti = []
  function burst() {
    const colors = [GOLD, '#ff8f5c', '#a8f77e', '#8fd8ff', CREAM]
    const n = 24 + model.totalStars * 4
    for (let i = 0; i < n; i++) {
      const fromLeft = i % 2 === 0
      const a = -Math.PI / 2 + (fromLeft ? 1 : -1) * (0.2 + rand() * 0.6)
      const v = H * (0.9 + rand() * 0.75)
      confetti.push({ x: fromLeft ? 0 : W, y: H * 0.85, vx: Math.cos(a) * v, vy: Math.sin(a) * v, spin: rand() * TAU, vs: (rand() - 0.5) * 14, size: 5 + rand() * 6, color: colors[i % colors.length], life: 2.2 + rand() })
    }
  }
  function tick(ts) {
    raf = win.requestAnimationFrame(tick)
    const dt = lastTs === null ? 0.016 : Math.min(0.05, (ts - lastTs) / 1000)
    lastTs = ts
    now += dt
    fxPen.clearRect(0, 0, W, H)
    fxPen.globalCompositeOperation = 'lighter'
    for (const f of flies) {
      const x = ((f.x + now * 0.006 * f.sp) % 1) * W + Math.sin(now * f.sp + f.ph) * 18
      const y = f.y * H + Math.cos(now * f.sp * 0.8 + f.ph) * 22
      const a = 0.3 + 0.45 * Math.sin(now * 2 * f.sp + f.ph)
      if (a <= 0) continue
      const glow = fxPen.createRadialGradient(x, y, 0, x, y, f.r * 5)
      glow.addColorStop(0, `rgba(255,232,140,${a})`)
      glow.addColorStop(1, 'rgba(255,190,70,0)')
      fxPen.fillStyle = glow
      fxPen.fillRect(x - f.r * 5, y - f.r * 5, f.r * 10, f.r * 10)
    }
    fxPen.globalCompositeOperation = 'source-over'
    for (let i = confetti.length - 1; i >= 0; i--) {
      const c = confetti[i]
      c.life -= dt
      if (c.life <= 0) {
        confetti.splice(i, 1)
        continue
      }
      c.vy += H * 1.15 * dt
      c.vx *= 1 - 0.9 * dt
      c.x += c.vx * dt
      c.y += c.vy * dt
      c.spin += c.vs * dt
      fxPen.save()
      fxPen.translate(c.x, c.y)
      fxPen.rotate(c.spin)
      fxPen.globalAlpha = Math.min(1, c.life * 2)
      fxPen.fillStyle = c.color
      fxPen.fillRect(-c.size / 2, (-c.size / 2) * Math.cos(c.spin * 1.7), c.size, c.size * Math.cos(c.spin * 1.7))
      fxPen.restore()
    }
  }
  if (!reduce) raf = win.requestAnimationFrame(tick)
  downloadBtn.focus({ preventScroll: true })

  return {
    destroy() {
      if (destroyed) return
      destroyed = true
      ac.abort()
      ro?.disconnect()
      win.cancelAnimationFrame(raf)
      for (const url of [...openUrls.keys()]) release(url)
      root.remove()
    },
  }
}
