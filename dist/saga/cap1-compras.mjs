/**
 * W4 · Cap. 1, 10:30. El marco compartido vive aquí para que el paquete
 * sea autocontenido: no modifica el mapa ni necesita un sexto archivo.
 */
import { getChapterMeta, prefersReducedMotion, SAFE_HUD_MARGINS } from './contrato.mjs'
import { getBackdrop } from './fondos.mjs'
import { createCastHelper } from './elenco.mjs'
import { createPausa } from './pausa.mjs'
import { createFeel } from './feel.mjs'
import { ANIMAS, ANIMA_CSS, crearAnimas } from './anima.mjs'
import { ELENCO } from './elenco.mjs'
import {
  createCompras, LIST, STALLS, SIDEWALK, DURATION, PIDE, TIME_BONUS, aim, targetDrop, flight, step, volver, quedarse,
} from './cap1-reglas.mjs'

const font = name => new URL(`../vendor/${name}.woff2`, import.meta.url).href
const SHELL = `
@font-face{font-family:Lilita;src:url("${font('lilita-one-latin-400-normal')}")}
@font-face{font-family:Nuni;src:url("${font('nunito-latin-900-normal')}");font-weight:900}
.w4{position:absolute;inset:0;isolation:isolate;overflow:hidden;overflow:clip;background:#153d34;color:#fff4d2;font:900 clamp(14px,2.65vh,20px)/1.2 Nuni,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;--edge:max(10px,env(safe-area-inset-left));--right:max(10px,env(safe-area-inset-right));--top:max(7px,env(safe-area-inset-top));--ink:#49281f;--cream:#fff4d2;--lemon:#ffd443;--deep:#29180fee;--green:#176043}
.w4 *{box-sizing:border-box}
.w4 [hidden]{display:none!important}
.w4 button{position:relative;min-width:44px;min-height:44px;padding:0;border:none;box-shadow:none!important;display:grid;place-items:center;border-radius:50%;color:var(--ink);background:var(--cream);font:400 1em/1 Lilita,sans-serif;cursor:pointer;touch-action:manipulation;transition:filter .1s}
.w4 button:active{transform:none;filter:brightness(.91)}
.w4 button:focus-visible{outline:solid 3px #84ffff;outline-offset:3px}
.w4 button:disabled{opacity:1;cursor:default}
.w4 img{display:block;pointer-events:none;-webkit-user-drag:none}
.w4 .ambient,.w4 .board,.w4 .shade,.w4 canvas,.w4 .surface,.w4 .fx{position:absolute;inset:0;pointer-events:none}
.w4 .ambient{inset:-30px;filter:blur(19px) brightness(.48);background:center/cover no-repeat}
.w4 .board{pointer-events:auto;isolation:isolate;overflow:hidden;aspect-ratio:16/9;margin:auto;box-shadow:0 0 55px #170d0b99;background:center/100% 100% no-repeat}
.w4 .shade{background:linear-gradient(#1d160bb0,transparent 25%,transparent 77%,#301e0b61)}
.w4 .surface{pointer-events:auto}
.w4 canvas{width:100%;height:100%;z-index:4}
.w4 .fx{z-index:6}
.w4 .motion{position:absolute;transform:translate(-50%,-50%);pointer-events:none}
.w4 .toast{z-index:8;font:400 clamp(16px,3.4vh,27px)/1 Lilita,sans-serif;color:#ffffa0;white-space:nowrap;paint-order:stroke fill;-webkit-text-stroke:.2em #351c12;filter:drop-shadow(0 2px 2px #0008)}
.w4 .bar{position:absolute;top:var(--top);left:var(--edge);right:var(--right);display:flex;align-items:center;gap:clamp(5px,1vw,14px);z-index:9;pointer-events:none}
.w4 .bar button{pointer-events:auto;flex:none;width:clamp(44px,7vh,50px);aspect-ratio:1;filter:drop-shadow(0 3px #783c24)}
.w4 .bar svg{width:54%;height:54%}
.w4 .heading{flex:1;text-align:center;min-width:0;white-space:nowrap;font:400 clamp(17px,4.5vh,34px)/1 Lilita,sans-serif;-webkit-text-stroke:.14em var(--ink);paint-order:stroke fill;text-shadow:0 3px #49281f}
.w4 .heading small{color:var(--lemon);font-size:max(12px,.7em)}
.w4 .timer,.w4 .stat{height:clamp(33px,6vh,45px);display:flex;align-items:center;gap:.35em;background:var(--deep);padding:0 .75em;border-radius:99px;color:var(--cream);border:2px solid #ffdc9199;font-variant-numeric:tabular-nums;white-space:nowrap}
.w4 .timer{min-width:4em;justify-content:center}
.w4 .low{background:#a83319;color:white;border-color:#ffd443}
.w4 .stat{color:var(--lemon)}
.w4 .play{position:absolute;inset:0;z-index:5;pointer-events:none}
.w4 .play button{pointer-events:auto}
.w4 .prop,.w4 .prop img,.w4 .medallion{width:100%;height:100%;display:grid;place-items:center;object-fit:contain;pointer-events:none}
.w4 .prop{filter:drop-shadow(0 3px 3px #351b0e55)}
.w4 .medallion{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font:400 clamp(12px,1.9vh,16px)/1 Lilita,sans-serif;white-space:nowrap;background:radial-gradient(circle at 40% 25%,#fffdf3,#fff4d2 64%,#e9ba71);color:var(--ink);border:2px solid #49281f;border-radius:50%}
.w4 .medallion b{font:900 1.42em/1 'Segoe UI Symbol',sans-serif;color:var(--green)}
.w4 .overlay{position:absolute;inset:0;z-index:8;padding:calc(var(--top) + 52px) 12px max(60px,env(safe-area-inset-bottom));display:grid;place-items:center;grid-template-rows:minmax(0,1fr);background:#0b211bc9;backdrop-filter:blur(3px)}
.w4 .card{display:flex;align-items:center;gap:clamp(12px,3vw,28px);width:min(650px,100%);max-height:100%;overflow:auto;touch-action:pan-y;padding:clamp(12px,3vh,26px) clamp(14px,2vw,28px);border-radius:24px;border:4px solid var(--ink);box-shadow:0 6px #88452b,0 15px 34px #100a0770;color:var(--ink);background:var(--cream)}
.w4 .hero{position:relative;width:clamp(84px,24vh,170px);height:clamp(112px,37vh,250px);flex:none;filter:drop-shadow(0 6px 4px #45210f33)}
.w4 .copy{flex:1;min-width:0;margin:auto 0}
.w4 .copy strong{color:#246043;font:400 .86em/1 Lilita,sans-serif}
.w4 .copy h2{margin:.14em 0;font:400 clamp(21px,5.1vh,38px)/1 Lilita,sans-serif;color:#803e26;text-wrap:balance}
.w4 .copy p{margin:.34em 0;font-size:.9em;line-height:1.3}
.w4 .stars{font:400 clamp(24px,5vh,36px)/1 Lilita,sans-serif;color:var(--lemon);-webkit-text-stroke:.055em var(--ink)}
.w4 .actions{display:flex;flex-wrap:wrap;gap:10px;margin:12px 0 3px}
.w4 .actions button{padding:0 1.1em;border-radius:15px;background:#edd4a2;filter:drop-shadow(0 3px #8d482a);min-height:clamp(44px,7vh,52px)}
.w4 .actions [data-act=start],.w4 .actions [data-act=seguir]{background:linear-gradient(#ffe985,#ffc32e)}
.w4 .sr{position:absolute;overflow:hidden;clip-path:inset(50%);width:1px;height:1px;white-space:nowrap}
@media(max-width:670px){.w4 .heading small{display:none}.w4 .bar{gap:5px}.w4 .stat{font-size:.9em}}
@media(max-height:349px){.w4 .card{padding:9px 14px}.w4 .copy p{font-size:12px}.w4 .actions{margin-top:6px}}
@media(max-width:510px){.w4 .hero,.w4 .heading{display:none}.w4 .stat{margin-right:auto}}
@media(prefers-reduced-motion:reduce){.w4 *{animation:none!important;transition:none!important}}
`

const icons = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  sound: '<path d="M3 9h4l5-4v14l-5-4H3z M16 8a6 6 0 010 8 M19 5a10 10 0 010 14"/>',
  muted: '<path d="M3 9h4l5-4v14l-5-4H3z M16 9l5 6 M21 9l-5 6"/>',
}
const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none">${icons[name]}</svg>`

// La única superficie común a W4: controles del mapa, reloj, carga de arte,
// feedback y cierre. Ningún efecto decide la colisión ni el resultado.
export function mountStage(params, meta, css, setup) {
  const { container, audio, cast = createCastHelper(), onResult, onFinish, onExit } = params
  if (!container) throw new TypeError(`${meta.id}: falta container`)
  const doc = container.ownerDocument
  const win = doc.defaultView
  const ac = new AbortController()
  const reduce = prefersReducedMotion() || !!win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
  const on = (node, name, fn) => node.addEventListener(name, fn, { signal: ac.signal })
  const sound = (name, ...args) => {
    try { return audio?.[name]?.(...args) } catch { /* Un contexto suspendido no impide jugar. */ }
  }
  function el(tag, cls, text = '') {
    const n = doc.createElement(tag)
    n.className = cls
    if (text) n.textContent = text
    return n
  }
  function button(action, cls, label, fn) {
    const b = el('button', cls)
    b.type = 'button'
    b.setAttribute('data-act', action)
    b.setAttribute('aria-label', label)
    if (fn) on(b, 'click', fn)
    return b
  }
  function image(src, alt = '') {
    const img = el('img', '')
    img.alt = alt
    img.draggable = false
    img.src = src
    return img
  }
  function position(node, x, y) {
    node.style.left = `${100 * x}%`
    node.style.top = `${100 * y}%`
  }

  // Una sola solicitud por prop aunque haya seis lugares o varias revanchas.
  // No sustituir un archivo lento: sólo onerror autoriza la ficha temporal.
  const resources = new Map()
  function prop([file, glyph, label]) {
    const slot = el('span', 'prop')
    slot.setAttribute('aria-hidden', 'true')
    if (!resources.has(file)) {
      const img = el('img', '')
      const waiters = []
      const resource = { waiters, template: null }
      resources.set(file, resource)
      function fill(template) {
        img.onload = img.onerror = null
        if (ac.signal.aborted) return
        resource.template = template
        for (const target of waiters) target.append(template.cloneNode(true))
        waiters.length = 0
      }
      img.alt = ''
      img.draggable = false
      img.onload = () => fill(img)
      img.onerror = () => {
        const fallback = el('span', 'medallion')
        fallback.append(el('b', '', glyph), el('span', '', label))
        fill(fallback)
      }
      ac.signal.addEventListener('abort', () => {
        img.onload = img.onerror = null
        waiters.length = 0
      }, { once: true })
      img.src = new URL(`./props/${meta.id}/${file}.webp`, import.meta.url).href
    }
    const { template, waiters } = resources.get(file)
    if (template) slot.append(template.cloneNode(true))
    else waiters.push(slot)
    return slot
  }

  const root = el('section', `w4 ${meta.id}${reduce ? ' reduced' : ''}`)
  root.setAttribute('aria-label', meta.title)
  root.tabIndex = -1
  const style = el('style', '', SHELL + ANIMA_CSS + css)
  const ambient = el('div', 'ambient')
  const board = el('div', 'board')
  const bg = new URL(getBackdrop(meta.id), new URL('../', import.meta.url)).href
  ambient.style.backgroundImage = board.style.backgroundImage = `url("${bg}")`
  const surface = el('div', 'surface')
  const fx = el('div', 'fx')
  const canvas = el('canvas', '')
  canvas.setAttribute('aria-hidden', 'true')
  const ctx = canvas.getContext('2d')
  board.append(el('div', 'shade'), surface, canvas, fx)
  const hud = el('div', 'play')
  const bar = el('div', 'bar')
  const back = button('back', 'nav', 'Volver al mapa del sábado', exit)
  back.innerHTML = icon('back')
  const title = el('div', 'heading')
  title.append(el('small', '', meta.time + '  ·  '), el('span', '', meta.title))
  const score = el('div', 'stat')
  const timer = el('div', 'timer', `${meta.targetSeconds} s`)
  timer.setAttribute('role', 'timer')
  const mute = button('mute', 'nav', 'Silenciar sonido', toggleMute)
  const live = el('div', 'sr')
  live.setAttribute('aria-live', 'polite')
  const overlay = el('div', 'overlay')
  overlay.setAttribute('role', 'dialog')
  overlay.setAttribute('aria-label', meta.title)
  const card = el('div', 'card')
  const copy = el('div', 'copy')
  const hero = el('div', 'hero')
  const caption = el('strong', '')
  const headline = el('h2', '')
  const stars = el('div', 'stars')
  const note = el('p', '')
  const detail = el('p', '')
  const actions = el('div', 'actions')
  const startButton = button('start', '', '¡Jugar!', start)
  const next = button('seguir', '', '¡Seguir!', finish)
  const again = button('again', '', 'Otra vuelta', start)
  next.textContent = '¡Seguir!'
  again.textContent = 'Otra vuelta'
  actions.append(startButton, next, again)
  copy.append(caption, headline, stars, note, detail, actions)
  card.append(hero, copy)
  overlay.append(card)
  root.append(style, ambient, board, hud, bar, overlay, live)
  if (win.getComputedStyle?.(container).position === 'static') root.style.position = 'fixed'
  container.append(root)

  let mode = 'intro', frameId = 0, round = 0, last = 0, game
  // Cada partida sale distinta; las pruebas la fijan con params.seed.
  const base = Number.isFinite(params.seed) ? params.seed : Math.floor(Math.random() * 4294967296)
  let width = 1, height = 1, ending = 0
  const particles = []
  // Temblor y pausa de impacto sobre el cuadro 16:9; nunca sobre la lógica.
  const feel = createFeel({ win, shakeTarget: board, flashHost: board, reduce })
  const starTimers = new Set()
  const playing = () => mode === 'play' && !doc.hidden && !pausa.activa
  const animate = (n, frames, ms) => !reduce && n.animate?.(frames, { duration: ms, easing: 'ease-out' })
  const say = text => { live.textContent = text }
  function pop(text, x, y, bad = false, opts = {}) {
    say(text)
    const n = el('span', opts.className ? `motion toast ${opts.className}` : 'motion toast', text)
    if (bad) n.style.color = '#ffae91'
    const [minX, maxX] = opts.clampX || [.15, .85]
    position(n, Math.max(minX, Math.min(maxX, x)), y)
    fx.append(n)
    const duration = opts.duration || (reduce ? 900 : 850)
    let frames
    if (reduce) {
      frames = [
        { opacity: 1, transform: 'translate(-50%,-50%)' },
        { opacity: 1, transform: 'translate(-50%,-50%)', offset: .72 },
        { opacity: 0, transform: 'translate(-50%,-50%)' },
      ]
    } else if (typeof opts.travelPx === 'number') {
      const dy = Math.round(opts.travelPx)
      frames = [
        { opacity: 0, transform: 'translate(-50%,-42%) scale(.76)' },
        { opacity: 1, transform: `translate(-50%,calc(-50% - ${Math.round(dy * .32)}px)) scale(1.07)`, offset: .20 },
        { opacity: 1, transform: `translate(-50%,calc(-50% - ${Math.round(dy * .74)}px)) scale(1)`, offset: .72 },
        { opacity: 0, transform: `translate(-50%,calc(-50% - ${dy}px)) scale(.97)` },
      ]
    } else {
      frames = [
        { opacity: 0, transform: 'translate(-50%,0) scale(.7)' },
        { opacity: 1, transform: 'translate(-50%,-80%) scale(1.09)', offset: .20 },
        { opacity: 1, offset: .70 },
        { opacity: 0, transform: 'translate(-50%,-180%)' },
      ]
    }
    const done = () => { n.remove(); opts.onDone?.() }
    const a = n.animate?.(frames, { duration, fill: 'forwards' })
    if (a) a.onfinish = a.oncancel = done
    else done()
    return n
  }
  function spark(x, y, color = '#ffdb62', count = 10) {
    if (reduce) return
    const n = Math.max(3, Math.min(32, count | 0))
    const big = n > 14
    for (let i = 0; i < n; i++) {
      // Reparto áureo con velocidad variable: ráfaga orgánica, no un anillo perfecto.
      const angle = i * 2.39996 + Math.random() * .4
      const speed = (big ? 1.35 : 1) * (.7 + Math.random() * .6)
      particles.push({ x, y, vx: Math.cos(angle) * .083 * speed, vy: Math.sin(angle) * .13 * speed - .10, color, age: 0,
        life: .38 + Math.random() * (big ? .34 : .16), size: 1.8 + Math.random() * (big ? 2.6 : 1.6) })
    }
  }
  // Un solo disparo proporcional por evento: chico (toques), medio (aciertos, errores), grande (remates).
  function impact(x, y, bad = false, tier = bad ? 'medium' : 'small', node = null) {
    const spec = feel.feedback(tier, {
      node,
      flash: tier === 'large' ? true : bad ? .14 : false,
      color: bad ? '#ffb199' : '#fff3cf',
    })
    spark(x, y, bad ? '#ff9268' : '#ffdb62', Math.max(8, spec.particles))
    return spec
  }
  function drawFx(dt) {
    if (!ctx || reduce) return
    ctx.clearRect(0, 0, width, height)
    scene.backdropFx?.(ctx, width, height, dt)
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    scene.trail?.(ctx, width, height)
    for (let i = particles.length - 1; i >= 0; --i) {
      const p = particles[i]
      p.age += dt
      const life = p.life || .46
      if (p.age > life) { particles.splice(i, 1); continue }
      const k = 1 - p.age / life
      ctx.globalAlpha = k * (p.alpha ?? 1)
      ctx.fillStyle = p.color
      ctx.beginPath()
      ctx.arc((p.x + p.vx * p.age) * width, (p.y + (p.vy + (p.g ?? .29) * p.age) * p.age) * height, (p.size || 2.6) * (0.55 + 0.45 * k), 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  function layout() {
    const rect = container.getBoundingClientRect()
    width = Math.min(rect.width, rect.height * 16 / 9)
    height = width * 9 / 16
    board.style.width = `${width}px`
    board.style.height = `${height}px`
    // La reserva corresponde a la pantalla, no a los bordes del fondo 16:9.
    const safe = SAFE_HUD_MARGINS.mobileLandscape.bottomRightReserved
    board.style.setProperty?.('--private-x', `${Math.max(0, safe.width - (rect.width - width) / 2)}px`)
    board.style.setProperty?.('--private-y', `${Math.max(0, safe.height - (rect.height - height) / 2)}px`)
    const dpr = Math.min(2, win.devicePixelRatio || 1)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  layout()
  const observer = win.ResizeObserver && new win.ResizeObserver(layout)
  observer?.observe(container)
  on(win, 'resize', layout)
  const animas = crearAnimas({ doc, base: new URL('./animas', import.meta.url).href, reducido: reduce })
  const scene = setup({ win, root, board, surface, fx, hud, cast, animas, el, image, button, on, prop,
    position, playing, reduce, sound, say, animate, pop, impact, spark, feel })
  const pausa = createPausa({
    root, audio, signal: ac.signal, claseBoton: 'nav', retrato: scene.portrait, ayuda: scene.ayuda,
    enPartida: () => mode === 'play',
    enTarjeta: () => mode === 'intro' || mode === 'done',
    alCambiar() {
      last = null
      scene.resetInput?.()
    },
    reiniciar() {
      win.cancelAnimationFrame(frameId)
      mode = 'intro'
      start()
    },
    salir: exit,
  })
  bar.append(back, title, score, timer, pausa.boton, mute)

  function syncMute() {
    const muted = !!sound('isMuted')
    mute.innerHTML = icon(muted ? 'muted' : 'sound')
    mute.setAttribute('aria-label', muted ? 'Activar sonido' : 'Silenciar sonido')
    mute.setAttribute('aria-pressed', String(muted))
  }
  function toggleMute() { sound('toggleMute'); syncMute() }
  function exit() {
    if (mode === 'left' || mode === 'destroyed') return
    mode = 'left'
    win.cancelAnimationFrame(frameId)
    scene.resetInput?.()
    scene.clearTransient?.()
    sound('ui', false)
    onExit?.()
  }
  function finish() {
    if (mode !== 'done') return
    mode = 'left'
    scene.clearTransient?.()
    sound('ui', true)
    onFinish?.(game.result)
  }
  function showCard(result) {
    const end = !!result
    mode = end ? 'done' : 'intro'
    scene.clearTransient?.()
    overlay.hidden = false
    hud.hidden = score.hidden = surface.hidden = true
    caption.textContent = end ? `${game.score} puntos  ·  ${result.elapsed.toLocaleString('es-AR')} s` :
      `CAPÍTULO ${meta.number}  ·  ${meta.time}  ·  ${meta.targetSeconds} s`
    headline.textContent = result?.medal || meta.title
    ponerProtagonista(end)
    stars.hidden = !end
    if (end) {
      revealStars(result.stars)
      stars.setAttribute('aria-label', `${result.stars} de 3 estrellas`)
      sound('fanfare', result.stars)
      timer.textContent = '¡Listo!'
      timer.classList.remove('low')
    }
    const [line, more] = end ? scene.summary(game) : scene.instructions
    note.textContent = line
    detail.textContent = more
    next.hidden = again.hidden = !end
    startButton.hidden = end
    startButton.textContent = scene.cta
    startButton.setAttribute('aria-label', scene.cta)
    animate(card, [{ transform: 'translateY(7px)', opacity: .8 }, { transform: 'none', opacity: 1 }], 180)
    ;(end ? next : startButton).focus()
  }
  // El protagonista de la tarjeta también se mueve: espera al empezar y festeja (o no) al final.
  let protagonista = null
  let antes = null
  function ponerProtagonista(end) {
    const [clave, estatico] = end ? scene.cierre(game) : scene.apertura
    protagonista?.soltar()
    protagonista = animas.actor({ clave, estatico })
    hero.replaceChildren(protagonista.node)
    if (reduce) return
    win.cancelAnimationFrame(frameId)
    antes = null
    frameId = win.requestAnimationFrame(moverTarjeta)
  }
  function moverTarjeta(ts) {
    if (mode !== 'intro' && mode !== 'done') return
    if (!doc.hidden) protagonista.tick(antes === null ? 0 : Math.max(0, Math.min(.1, (ts - antes) / 1000)))
    antes = ts
    frameId = win.requestAnimationFrame(moverTarjeta)
  }
  // Las estrellas entran de a una, con rebote y un tic que sube de tono.
  function revealStars(count) {
    for (const id of starTimers) win.clearTimeout(id)
    starTimers.clear()
    stars.replaceChildren(...[0, 1, 2].map(i => el('span', i < count ? 'on' : 'off', i < count ? '★' : '☆')))
    if (reduce) return
    ;[...stars.children].forEach((star, i) => {
      star.style.display = 'inline-block'
      const lit = i < count
      star.animate?.([
        { opacity: 0, transform: 'scale(.2) rotate(-35deg)' },
        { opacity: 1, transform: `scale(${lit ? 1.45 : 1.05}) rotate(8deg)`, offset: .55 },
        { opacity: 1, transform: 'scale(.92) rotate(-3deg)', offset: .8 },
        { opacity: 1, transform: 'none' },
      ], { duration: lit ? 420 : 300, delay: 260 + i * 210, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' })
      if (!lit) return
      const id = win.setTimeout(() => {
        starTimers.delete(id)
        if (mode !== 'done') return
        sound('ui', true)
        feel.haptic(i === count - 1 && count === 3 ? 'medium' : 'small')
      }, 260 + i * 210 + 180)
      starTimers.add(id)
    })
  }
  function start() {
    if (mode !== 'intro' && mode !== 'done') return
    sound('unlock')
    sound('ui')
    root.getAnimations?.({ subtree: true }).forEach(a => a.cancel())
    fx.replaceChildren()
    particles.length = 0
    ending = 0
    feel.reset()
    live.textContent = ''
    overlay.hidden = true
    win.cancelAnimationFrame(frameId)
    protagonista?.soltar()
    hud.hidden = score.hidden = surface.hidden = pausa.boton.hidden = false
    mode = 'play'
    game = scene.start((base + round++ * 17) >>> 0)
    last = win.performance.now()
    root.focus()
    update(0)
    frameId = win.requestAnimationFrame(tick)
  }
  function update(dt) {
    scene.update(dt)
    animas.tick(dt)
    const seconds = Math.max(0, Math.ceil(meta.targetSeconds - game.t))
    const display = `${seconds} s`
    if (timer.textContent !== display) timer.textContent = display
    timer.classList.toggle('low', seconds <= 5)
    const text = scene.stat(game)
    if (score.textContent !== text) score.textContent = text
    drawFx(dt)
    if (game.result) {
      scene.resetInput?.()
      mode = 'ending'
      pausa.boton.hidden = true
      onResult?.(game.result)
      ending = reduce ? .45 : .85
    }
  }
  function tick(ts) {
    if (mode !== 'play' && mode !== 'ending') return
    if (!doc.hidden && !pausa.activa) {
      const dt = last === null ? 0 : Math.max(0, (ts - last) / 1000)
      if (mode === 'ending') {
        ending -= dt
        feel.update(dt)
        animas.tick(dt)
        drawFx(dt)
        if (ending <= 0) { feel.reset(); showCard(game.result); return }
      } else {
        // La pausa de impacto frena el juego y después devuelve ese tiempo:
        // el reloj de la partida queda exacto y no hay salto de un cuadro.
        update(feel.advance(dt))
      }
      last = ts
    }
    frameId = win.requestAnimationFrame(tick)
  }
  on(win, 'keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
    if (e.code === 'KeyM') toggleMute()
    else if (playing()) scene.key?.(e)
  })
  on(win, 'blur', () => scene.resetInput?.())
  on(doc, 'visibilitychange', () => { last = null; scene.resetInput?.() })
  syncMute()
  showCard()
  return {
    destroy() {
      if (mode === 'destroyed') return
      mode = 'destroyed'
      scene.resetInput?.()
      scene.clearTransient?.()
      scene.destroy?.()
      animas.destruir()
      ac.abort()
      observer?.disconnect()
      win.cancelAnimationFrame(frameId)
      for (const id of starTimers) win.clearTimeout(id)
      starTimers.clear()
      feel.destroy()
      root.getAnimations?.({ subtree: true }).forEach(a => a.cancel())
      resources.clear()
      root.remove()
    },
  }
}

const SHOP_CSS = `
@keyframes w4-bob{0%,100%{transform:translate(-50%,0)}50%{transform:translate(-50%,-5px)}}
@keyframes w4-ring{0%{transform:translate(-50%,-50%) scale(.88);opacity:.9}70%{transform:translate(-50%,-50%) scale(1.22);opacity:.15}100%{transform:translate(-50%,-50%) scale(1.28);opacity:0}}
@keyframes w4-stall-pulse{0%{transform:translate(-50%,-50%) scale(.72);opacity:.95}100%{transform:translate(-50%,-50%) scale(1.45);opacity:0}}
@keyframes w4-pop-got{0%{transform:scale(1)}40%{transform:scale(1.18)}100%{transform:scale(1)}}
@keyframes w4-danger-pulse{0%,100%{transform:translate(-50%,-50%) scale(1)}50%{transform:translate(-50%,-50%) scale(1.07)}}
.w4 .list{position:absolute;top:calc(var(--top) + clamp(50px,8vh,57px));left:var(--edge);margin:0;padding:5px 10px;display:flex;gap:clamp(7px,1.4vw,18px);list-style:none;color:var(--cream);background:var(--deep);border-radius:14px;border:2px solid #ffe0a978;font-size:clamp(12px,2.05vh,16px);box-shadow:0 4px 12px #140b0655}
.w4 .list li{display:flex;align-items:center;gap:.28em;white-space:nowrap;transition:color .2s}
.w4 .list i{font:900 1.13em/1 sans-serif;display:grid;place-items:center;border-radius:50%;width:1.24em;height:1.24em;color:#fff4d2;background:#654336;border:1px solid #fff4d277;transition:background .2s,color .2s,transform .2s}
.w4 .list li:first-child{color:#ffe484}
.w4 .list .got{color:#b6efb0}
.w4 .list .got i{background:#8ff279;color:#153d24;border-color:#d8ffbe}
.w4 .list .got.fresh{animation:w4-pop-got .42s cubic-bezier(.22,1.4,.36,1)}
.w4 .walkway{position:absolute;left:0;right:0;top:63%;bottom:0;cursor:ew-resize;touch-action:none;--x:calc(100% - var(--private-x));--y:calc(100% - var(--private-y));clip-path:polygon(0 0,100% 0,100% var(--y),var(--x) var(--y),var(--x) 100%,0 100%)}
.w4 .actor{position:absolute;height:33.5%;aspect-ratio:.92;transform:translate(-50%,-100%);pointer-events:none;z-index:3}
.w4 .actor:before{content:"";position:absolute;bottom:-2%;height:9.5%;width:56%;left:22%;border-radius:50%;background:radial-gradient(ellipse,#1f0d07cc 0 28%,#1f0d0766 58%,transparent 78%);transition:transform .14s ease-out,opacity .14s ease-out}
.w4 .actor.airborne:before{transform:scale(.72,.78);opacity:.62}
.w4 .pose{position:absolute;inset:0;transform-origin:50% 98%;will-change:transform}
.w4 .pose .anima{filter:drop-shadow(0 3px 3px #23110844)}
.w4 .basket{position:absolute;left:29%;bottom:13%;width:52%;aspect-ratio:1}
.w4 .basket .medallion{font-size:clamp(12px,1.6vh,13px)}
.w4 .callout{position:absolute;transform:translate(-50%,-50%);padding:.26em .72em;border-radius:14px;background:var(--cream);color:var(--ink);border:2.5px solid var(--ink);box-shadow:0 3px #854328,0 6px 12px #1a0b0555;font:400 clamp(12px,2.2vh,17px)/1.05 Lilita,sans-serif;white-space:nowrap;pointer-events:none;z-index:7;--tail-x:50%}
.w4 .callout.bad{background:#ffe5dc;color:#8e2212;border-color:#7c1e10}
.w4 .callout:after{content:"";position:absolute;left:var(--tail-x);top:100%;transform:translateX(-50%);border:6px solid transparent;border-top-color:var(--ink)}
.w4 .callout.bad:after{border-top-color:#7c1e10}
.w4 .callout.no-tail:after{display:none}
.w4 button.catch,.w4 button.stall{position:absolute;transform:translate(-50%,-50%);background:none;box-shadow:none!important;touch-action:none}
.w4 button.catch{width:clamp(82px,20vh,144px);height:clamp(90px,22.5vh,160px);border-radius:26%;z-index:5;transform-origin:50% 50%;overflow:visible}
.w4 button.catch .prop{position:absolute;inset:7%;width:auto;height:auto;display:block;min-width:0;min-height:0}
.w4 button.catch .prop img{width:100%;height:100%;max-width:100%;max-height:100%;object-fit:contain;display:block}
.w4 button.stall{width:clamp(48px,10.5vh,84px);aspect-ratio:1;z-index:1;border:none;opacity:0;transition:opacity .18s}
.w4 button.stall:hover,.w4 button.stall:focus-visible{opacity:.65;background:radial-gradient(circle,#ffe88a44 0 42%,transparent 72%)}
.w4 button.stall.active{opacity:1;background:radial-gradient(circle,#fff4ad66 0 22%,#ffcf4d30 50%,transparent 74%);filter:drop-shadow(0 0 12px #ffd44388)}
.w4 button.stall.active.bad{background:radial-gradient(circle,#ffb39977 0 22%,#eb4b2833 50%,transparent 74%);filter:drop-shadow(0 0 12px #ff542e88)}
.w4 button.stall.active:after{content:"";position:absolute;left:50%;top:50%;width:88%;height:88%;border-radius:50%;border:1.5px solid #fff3a688;animation:w4-stall-pulse .65s ease-out infinite}
.w4 button.stall.active.bad:after{border-color:#ff866899}
.w4 .catch.hazard .medallion{background:#fff2de;border-color:#a82717}
.w4 .catch.hazard b{color:#ad2919}
.w4 .hazard-tag{position:absolute;transform:translate(-50%,-100%);padding:.2em .58em;border-radius:12px;background:linear-gradient(#c6301b,#8f1e0e);border:2px solid #fff4d2;color:white;font:400 clamp(12px,2.25vh,18px)/1 Lilita,sans-serif;box-shadow:0 3px 6px #23090566;white-space:nowrap;pointer-events:none;z-index:6}
.w4 .danger-badge{position:absolute;transform:translate(-50%,-50%);padding:.26em .72em;border-radius:13px;background:linear-gradient(#d42918,#98170b);border:2.5px solid #fff4d2;color:#fff;font:400 clamp(13px,2.55vh,20px)/1 Lilita,sans-serif;letter-spacing:.02em;box-shadow:0 3px #590c06,0 6px 14px #1d050280;white-space:nowrap;pointer-events:none;z-index:8}
@media(prefers-reduced-motion:no-preference){.w4 .danger-badge{animation:w4-danger-pulse .55s ease-in-out infinite}}
.w4 .landing{position:absolute;top:84%;width:15%;height:5%;z-index:2;pointer-events:none;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(ellipse,#ffe46b66 0 42%,#ffc93340 68%,transparent 82%);border:2.5px solid #fff4a6cc;box-shadow:0 0 14px #ffd44366,inset 0 0 8px #fff5b066;transition:border-color .12s,background .12s,box-shadow .12s}
.w4 .landing:after{content:"";position:absolute;left:50%;top:50%;width:100%;height:100%;border-radius:50%;border:2px solid #fff3a4aa;animation:w4-ring .85s ease-out infinite}
.w4 .landing.aligned{background:radial-gradient(ellipse,#68f5a677 0 46%,#24c97344 72%,transparent 86%);border-color:#c6ffdf;box-shadow:0 0 18px #42eb8faa,inset 0 0 10px #b9ffda88}
.w4 .landing.aligned:after{border-color:#8cffbecc}
.w4 .landing.bad{background:radial-gradient(ellipse,#ff5a366e 0 46%,#c2251044 74%,transparent 88%);border-color:#ffd0c2;box-shadow:0 0 16px #f1442688}
.w4 .landing.bad:after{border-color:#ff8468cc}
.w4 .landing.bad.danger{background:radial-gradient(ellipse,#ff3b17aa 0 54%,#a8140877 78%,transparent 92%);border-color:#fff;box-shadow:0 0 24px #ff3b17dd}
.w4 .landing:before{content:"▼";position:absolute;bottom:118%;left:50%;transform:translateX(-50%);font:900 clamp(14px,3.1vh,24px)/1 sans-serif;color:#ffe978;-webkit-text-stroke:.16em #45251d;paint-order:stroke fill;filter:drop-shadow(0 2px 2px #1f0d0666);animation:w4-bob .55s ease-in-out infinite}
.w4 .landing.aligned:before{content:"✓";color:#8effbd}
.w4 .landing.bad:before{content:"✕";color:#ffdad0}
.w4 .landing.bad.danger:before{content:""}
.w4 .trap-flash{position:absolute;inset:0;z-index:7;pointer-events:none;opacity:0;box-shadow:inset 0 0 60px 14px #d9301899}
.w4 .help{position:absolute;left:var(--edge);bottom:max(6px,env(safe-area-inset-bottom));max-width:calc(100% - var(--edge) - 172px);padding:.36em .74em;border-radius:16px;background:var(--deep);border:1.5px solid #ffe0a944;font-size:clamp(12px,2.2vh,18px)}
.w4 .help strong{color:#ffde73}
@media(max-width:610px){.w4 .list{gap:5px;padding:4px 7px}.w4 .help{font-size:12px}}
.w4 .list li.extra{color:#ffbfa3}
.w4 .list li.extra.got{color:#b6efb0}
.w4 .phone,.w4 .choice{position:absolute;top:calc(var(--top) + clamp(50px,8vh,57px));right:var(--right);z-index:8}
.w4 .phone{display:flex;align-items:center;gap:.55em;max-width:min(290px,36vw);padding:3px 12px 3px 4px;border-radius:20px;border:3px solid var(--lemon);background:#331b11f7;color:var(--cream);box-shadow:0 6px 14px #1e0d0699}
.w4 .phone img{width:clamp(38px,10vh,54px);aspect-ratio:1;flex:none;border-radius:50%;border:2px solid var(--cream);background:#ffe2ac;object-fit:contain}
.w4 .phone small{display:block;color:#ffda74;font:900 max(12px,.72em)/1.2 Nuni,sans-serif}
.w4 .phone span{display:block;font:400 clamp(13px,3.4vh,19px)/1.1 Lilita,sans-serif}
.w4 .choice{display:flex;gap:8px}
.w4 .choice button{border-radius:16px;padding:0 .85em;min-height:46px;font:400 clamp(14px,3.6vh,20px)/1 Lilita,sans-serif;white-space:nowrap;border:2.5px solid var(--ink);filter:drop-shadow(0 3px #8d482a)}
.w4 .choice .go{background:linear-gradient(#ffe985,#ffc32e)}
`
const PRODUCTS = {
  carbon: ['bolsa_carbon_seco', '✦', 'Seco', 'Carbón seco'],
  mojado: ['bolsa_carbon_mojado', '×', 'Mojado', 'Carbón mojado'],
  pan: ['pan_flauta', '≋', 'Pan', 'Pan flauta'],
  hielo: ['bolsa_hielo', '❄', 'Hielo', 'Hielo'],
  bebida: ['botella_fernet', '♧', 'Bebida', 'Bebida'],
  ensalada: ['bolsa_ensalada', '☘', 'Ensal.', 'Ensalada'],
  puchos: ['puchos', '▮', 'Puchos', 'Cigarrillos'],
}

export function mountChapter(params = {}) {
  return mountStage(params, getChapterMeta('cap1'), SHOP_CSS, setupShop)
}

const CEPI = Object.freeze({ idle: 'cepi-espera', run: 'cepi-corre', catch: 'cepi-ataja', cheer: 'cepi-bien', dodge: 'cepi-agacha' })
// Ancho de vereda que avanza en un ciclo de corrida (dos pasos): así las zapatillas no patinan.
const ZANCADA = .27
const CICLO = ANIMAS[CEPI.run].ms.reduce((x, y) => x + y, 0) / 1000

function setupShop({ win, root, board, surface, fx, hud, cast, animas, el, image, button, on, prop,
  position, playing, reduce, sound, say, animate, pop, impact, spark, feel }) {
  const list = el('ul', 'list')
  list.setAttribute('aria-label', 'Lista de compras del sábado')
  const checks = new Map()
  for (const item of LIST) {
    const li = el('li', '')
    const check = el('i', '', '·')
    li.append(check, el('span', '', PRODUCTS[item][3]))
    checks.set(item, { li, check })
    list.append(li)
  }
  const extraItem = el('li', 'extra')
  const extraCheck = el('i', '', '·')
  extraItem.append(extraCheck, el('span', '', PRODUCTS.puchos[2]))
  list.append(extraItem)
  const hint = el('div', 'help')
  const streak = el('strong', '')
  const tip = el('span', '')
  hint.append(streak, tip)
  // Suena el teléfono a mitad de la compra
  const quien = ELENCO[PIDE].shortName || ELENCO[PIDE].name
  const phone = el('div', 'phone')
  const phoneText = el('div', '')
  phoneText.append(el('small', '', `☎ ${quien} te llama`), el('span', '', '«¡Cepi, traeme cigarrillos!»'))
  phone.append(image(cast.portrait(PIDE)), phoneText)
  // Con la lista completa: volver ya o quedarse
  const choice = el('div', 'choice')
  const goButton = button('volver', 'go', 'Volver ya a casa', goHome)
  const stayButton = button('quedarme', 'stay', 'Me quedo por los cigarrillos y los extras', stayOn)
  stayButton.textContent = 'Me quedo'
  choice.append(goButton, stayButton)
  phone.hidden = choice.hidden = true
  hud.append(list, hint, phone, choice)
  const walk = el('div', 'walkway')
  const landing = el('div', 'landing')
  const packLanding = el('div', 'landing')
  const hero = el('div', 'actor')
  const poses = el('div', 'pose')
  const hazardTag = el('div', 'hazard-tag', '¡Esquivá!')
  hazardTag.setAttribute('aria-hidden', 'true')
  hazardTag.hidden = true
  const dangerBadge = el('div', 'danger-badge', '¡CORRETE!')
  dangerBadge.setAttribute('aria-hidden', 'true')
  dangerBadge.hidden = true
  const trapFlash = el('div', 'trap-flash')
  let animReady = false
  const basket = el('div', 'basket')
  basket.append(prop(['canasta_cepi', '⌑', 'Cesta']))
  // Todos los dibujos traen la canasta en la mano; la suelta solo aparece si no cargó ninguno.
  const cepi = animas.actor({ clave: CEPI.idle, estatico: new URL('./props/cap1/cepi_espera.webp', import.meta.url).href, alt: 'Cepi' })
  animas.precargar(Object.values(CEPI))
  const foto = cepi.node.children[0]
  foto.onload = () => {
    foto.onload = foto.onerror = null
    animReady = true
    basket.hidden = true
  }
  foto.onerror = () => {
    foto.onload = foto.onerror = null
    foto.src = cast.pose('cepi')
  }
  poses.append(cepi.node)
  hero.append(poses, basket)
  const stands = STALLS.map(({ nx, ny, name }, index) => {
    const b = button(`stall-${index}`, 'stall', name, () => visit(index))
    position(b, nx, ny)
    return b
  })
  let lastProductPointerAt = -1e9
  function followPack() {
    if (!playing() || !pack) return
    keys.clear()
    if (targetDrop(game, pack.id)) sound('ui', true)
  }
  const onScreen = key => (key === 'puchos' ? Boolean(pack) : current?.item === key)
  function tapProduct(key) {
    if (key === 'puchos') { followPack(); return }
    if (!playing() || current?.item !== key) return
    // Decisión consciente (P2.1): tocar cualquier producto guía a Cepi hacia él.
    // Esquivar el carbón mojado exige moverse por la vereda o ir a otro puesto.
    follow(key === 'mojado')
  }
  const goods = Object.entries(PRODUCTS).map(([key, info]) => {
    const b = button(`catch-${key}`, 'catch' + (key === 'mojado' ? ' hazard' : ''), info[3], () => {
      if (win.performance.now() - lastProductPointerAt < 380) return
      tapProduct(key)
    })
    on(b, 'pointerdown', e => {
      if (!playing() || e.button > 0 || !onScreen(key)) return
      e.preventDefault()
      lastProductPointerAt = win.performance.now()
      tapProduct(key)
    })
    b.hidden = true
    b.append(prop(info))
    return b
  })
  const byId = new Map(Object.keys(PRODUCTS).map((k, i) => [k, goods[i]]))
  surface.append(...stands, walk, landing, packLanding, hero, ...goods, hazardTag, trapFlash, dangerBadge)

  let pack = null, phoneUntil = 0, rang = false, offered = false
  let game, current, flying, drag = null, direction = 1, pose = 'idle'
  let actionPose = null, actionStart = 0, actionUntil = 0, actionOriginX = .5
  let poseAnim = null, runCarryUntil = 0
  let stepDustAt = 0, listDoneCelebrated = false
  let activeCallout = null, calloutTimer = 0, dangerRect = null
  const activeToasts = []
  const dust = []
  const motes = Array.from({ length: 14 }, (_, i) => ({
    x: ((i * 73 + 17) % 100) / 100,
    y: .12 + ((i * 41 + 9) % 58) / 100,
    r: 1.4 + (i % 3) * .85,
    s: .006 + (i % 4) * .003,
    p: i * 1.37,
  }))
  const keys = new Set()
  const arrows = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
  function rectsOverlap(a, b, pad = .008) {
    return a.l - pad < b.r && a.r + pad > b.l && a.t - pad < b.b && a.b + pad > b.t
  }
  function overlapArea(a, b, pad = .008) {
    const ox = Math.min(a.r + pad, b.r) - Math.max(a.l - pad, b.l)
    const oy = Math.min(a.b + pad, b.b) - Math.max(a.t - pad, b.t)
    return ox > 0 && oy > 0 ? ox * oy : 0
  }
  function boardSize() {
    const r = board.getBoundingClientRect?.()
    return r && r.width > 0 && r.height > 0 ? { w: r.width, h: r.height } : { w: 1280, h: 720 }
  }
  function cepiBox() {
    const x = game?.x ?? .5
    const wide = pose === 'catch' || actionPose === 'catch'
    const hw = wide ? .102 : .092
    const top = wide ? .470 : .492
    return { l: x - hw, r: x + hw, t: top, b: SIDEWALK.feet + .006 }
  }
  function cepiFaceBox() {
    const x = game?.x ?? .5
    return { l: x - .088, r: x + .088, t: .485, b: .715 }
  }
  function dropBoxAt(d, t) {
    if (!d) return null
    const pos = reduce ? { x: d.target, y: .49 } : flight(d, Math.max(d.start, Math.min(d.end, t)))
    const { w, h } = boardSize()
    const hw = Math.max(.062, Math.min(.095, (Math.max(82, Math.min(144, h * .20)) / w) * .56))
    const hh = Math.max(.105, Math.min(.145, (Math.max(90, Math.min(160, h * .225)) / h) * .56))
    const extraTop = d.item === 'mojado' ? .075 : .01
    return { l: pos.x - hw, r: pos.x + hw, t: pos.y - hh - extraTop, b: pos.y + hh }
  }
  function activeProductBoxes() {
    if (!game) return []
    const boxes = pack ? [dropBoxAt(pack, game.t)] : []
    if (!current) return boxes.filter(Boolean)
    boxes.push(dropBoxAt(current, game.t))
    if (!reduce && game.t < current.end) {
      boxes.push(dropBoxAt(current, Math.min(current.end, game.t + .22)))
    }
    return boxes.filter(Boolean)
  }
  function hudBoxes() {
    return [
      { l: 0, r: .56, t: 0, b: .215 }, // barra superior + lista de compras
      { l: .56, r: 1, t: 0, b: .145 }, // puntaje + reloj + mute
      { l: 0, r: .64, t: .865, b: 1 }, // barra de ayuda inferior
      { l: .74, r: 1, t: .845, b: 1 }, // reserva inferior derecha «Privado»
      ...(phone.hidden && choice.hidden ? [] : [{ l: .6, r: 1, t: .13, b: .31 }]), // teléfono o elección
    ]
  }
  function scorePlacement(rect, { avoidFace = true, includeCallout = true, includeDanger = true, includeToasts = true } = {}) {
    let cost = 0
    if (rect.l < .02 || rect.r > .98 || rect.t < .02 || rect.b > .98) cost += 50
    for (const hb of hudBoxes()) cost += overlapArea(rect, hb, .006) * 40
    if (avoidFace) {
      cost += overlapArea(rect, cepiFaceBox(), .014) * 320
      cost += overlapArea(rect, cepiBox(), .010) * 140
    } else {
      cost += overlapArea(rect, cepiBox(), .010) * 140
    }
    for (const pb of activeProductBoxes()) cost += overlapArea(rect, pb, .016) * 110
    if (includeDanger && dangerRect) cost += overlapArea(rect, dangerRect, .012) * 120
    if (includeCallout && activeCallout?.rect) cost += overlapArea(rect, activeCallout.rect, .012) * 80
    if (includeToasts) {
      for (const t of activeToasts) {
        if (t.until > (game?.t ?? 0)) cost += overlapArea(rect, t.rect, .010) * 55
      }
    }
    return cost
  }

  function clearAction() {
    actionPose = null
    actionUntil = 0
    if (poseAnim) {
      poseAnim.cancel()
      poseAnim = null
    }
  }
  function startAction(kind, duration, frames = null, ms = 0) {
    clearAction()
    actionPose = kind
    actionStart = game.t
    actionUntil = game.t + duration
    actionOriginX = game.x
    setPose(kind, true)
    if (frames && ms > 0 && !reduce) {
      const a = animate(poses, frames, ms)
      if (a) {
        poseAnim = a
        a.onfinish = a.oncancel = () => { if (poseAnim === a) poseAnim = null }
      }
    }
  }
  function clearCallout() {
    if (calloutTimer) { win.clearTimeout?.(calloutTimer); calloutTimer = 0 }
    if (activeCallout) {
      activeCallout.anim?.cancel?.()
      activeCallout.node.remove()
      activeCallout = null
    }
  }
  function clearTransient() {
    clearCallout()
    clearAction()
    dangerBadge.hidden = true
    hazardTag.hidden = true
    dangerRect = null
    activeToasts.length = 0
  }
  function resetInput() {
    keys.clear()
    if (drag !== null) {
      try { if (walk.hasPointerCapture?.(drag)) walk.releasePointerCapture(drag) } catch { /* noop */ }
    }
    drag = null
    if (game) aim(game, game.x)
  }
  function follow(isHazard = false) {
    if (!current) return
    keys.clear()
    if (targetDrop(game, current.id)) sound('ui', !isHazard)
  }

  function measureCallout(node, text) {
    const { w: bw, h: bh } = boardSize()
    const nr = node.getBoundingClientRect?.()
    if (nr && nr.width > 12 && nr.height > 8) {
      return { w: clamp(nr.width / bw, .12, .44), h: clamp(nr.height / bh, .055, .13) }
    }
    return { w: clamp(text.length * .0135 + .04, .14, .40), h: .078 }
  }
  function positionCallout() {
    if (!activeCallout || !game) return
    const { node, w, h, bad } = activeCallout
    const marginX = w / 2 + .022
    const cx = clamp(game.x, marginX, 1 - marginX)
    const prodX = current ? (reduce ? current.target : flight(current, game.t).x) : (game.x > .5 ? .2 : .8)
    const awayDir = prodX >= game.x ? -1 : 1
    const candidates = [
      { x: cx, y: .420, tail: true },
      { x: clamp(game.x + awayDir * (.12 + w / 2), marginX, 1 - marginX), y: .555, tail: false },
      { x: clamp(game.x - awayDir * (.12 + w / 2), marginX, 1 - marginX), y: .555, tail: false },
      { x: clamp(prodX > .5 ? .24 : .76, marginX, 1 - marginX), y: .305, tail: false },
    ]
    let best = null, bestCost = Infinity
    for (const c of candidates) {
      const rect = { l: c.x - w / 2, r: c.x + w / 2, t: c.y - h / 2, b: c.y + h / 2 }
      const cost = scorePlacement(rect, { avoidFace: true, includeCallout: false, includeDanger: true, includeToasts: true })
      if (cost < bestCost) { bestCost = cost; best = { ...c, rect } }
    }
    // Si un producto entrante o peligro invade todos los lugares disponibles para un globo secundario, ceder prioridad.
    const hitsProduct = best && activeProductBoxes().some(pb => rectsOverlap(best.rect, pb, .01))
    const hitsToast = best && activeToasts.some(t => t.until > game.t && rectsOverlap(best.rect, t.rect, .008))
    const inDanger = !dangerBadge.hidden
    if (!bad && (inDanger || (hitsProduct && current?.item === 'mojado') || (hitsProduct && hitsToast))) {
      clearCallout()
      return
    }
    if (!best) return
    position(node, best.x, best.y)
    node.classList.toggle('no-tail', !best.tail)
    if (best.tail) {
      const rel = clamp(((game.x - best.rect.l) / Math.max(.01, w)) * 100, 16, 84)
      node.style.setProperty?.('--tail-x', `${rel.toFixed(1)}%`)
    }
    activeCallout.rect = best.rect
  }
  function callout(text, bad = false) {
    clearCallout()
    if (!bad && !dangerBadge.hidden) return
    const node = el('div', bad ? 'callout bad' : 'callout', text)
    fx.append(node)
    const { w, h } = measureCallout(node, text)
    const durationMs = reduce ? 1300 : 1150
    activeCallout = { node, bad, w, h, rect: null, anim: null, expiresAt: game.t + durationMs / 1000 }
    positionCallout()
    if (!activeCallout) return
    if (reduce) {
      node.style.opacity = '1'
      calloutTimer = win.setTimeout?.(() => {
        if (activeCallout?.node === node) clearCallout()
      }, durationMs) || 0
      return
    }
    const a = node.animate?.([
      { opacity: 0, transform: 'translate(-50%,-42%) scale(.84)' },
      { opacity: 1, transform: 'translate(-50%,-50%) scale(1.04)', offset: .18 },
      { opacity: 1, transform: 'translate(-50%,-52%) scale(1)', offset: .78 },
      { opacity: 0, transform: 'translate(-50%,-62%) scale(.96)' },
    ], { duration: durationMs, easing: 'ease-out', fill: 'forwards' })
    if (a) {
      activeCallout.anim = a
      a.onfinish = a.oncancel = () => { if (activeCallout?.node === node) clearCallout() }
    } else {
      calloutTimer = win.setTimeout?.(() => {
        if (activeCallout?.node === node) clearCallout()
      }, durationMs) || 0
    }
  }

  function smartPop(text, anchorX, bad = false) {
    const now = game?.t ?? 0
    for (let i = activeToasts.length - 1; i >= 0; --i) {
      if (activeToasts[i].until <= now) activeToasts.splice(i, 1)
    }
    const { h: bh } = boardSize()
    const w = clamp(text.length * .0148 + .03, .115, .26)
    const h = .056
    const travelNorm = reduce ? 0 : .068
    const marginX = w / 2 + .025
    const xHero = game?.x ?? .5
    const prodX = current ? (reduce ? current.target : flight(current, now).x) : (xHero > .5 ? .2 : .8)
    const openSide = (xHero > .56 ? -1 : xHero < .44 ? 1 : (prodX >= xHero ? -1 : 1))
    // Banda segura estrictamente POR ENCIMA de la gorra de Cepi (b <= .460 < .485),
    // garantizando 0 cruce sobre rostro/cabeza incluso si Cepi sale corriendo de inmediato.
    const candidates = []
    if (Math.abs(anchorX - xHero) > .20) {
      candidates.push({ x: clamp(anchorX, marginX, 1 - marginX), y: .425 })
      candidates.push({ x: clamp(anchorX, marginX, 1 - marginX), y: .320 })
    }
    candidates.push({ x: clamp(xHero, marginX, 1 - marginX), y: .428 })
    candidates.push({ x: clamp(xHero + openSide * (.135 + w / 2), marginX, 1 - marginX), y: .424 })
    candidates.push({ x: clamp(xHero - openSide * (.135 + w / 2), marginX, 1 - marginX), y: .424 })
    candidates.push({ x: clamp(xHero, marginX, 1 - marginX), y: .312 })
    candidates.push({ x: clamp(xHero + openSide * (.135 + w / 2), marginX, 1 - marginX), y: .312 })
    candidates.push({ x: clamp(xHero - openSide * (.135 + w / 2), marginX, 1 - marginX), y: .312 })

    let best = candidates[0], bestCost = Infinity, bestRect = null
    for (const c of candidates) {
      const swept = { l: c.x - w / 2, r: c.x + w / 2, t: c.y - h / 2 - travelNorm, b: c.y + h / 2 }
      const cost = scorePlacement(swept, { avoidFace: true, includeCallout: true, includeDanger: true, includeToasts: true })
      if (cost < bestCost) { bestCost = cost; best = c; bestRect = swept }
    }
    const record = { rect: bestRect, until: now + .88 }
    activeToasts.push(record)
    pop(text, best.x, best.y, bad, {
      clampX: [marginX, 1 - marginX],
      travelPx: Math.round(travelNorm * bh),
      onDone: () => {
        const idx = activeToasts.indexOf(record)
        if (idx >= 0) activeToasts.splice(idx, 1)
      },
    })
  }

  function updateDangerBadge(d) {
    const inDanger = Boolean(d && d.item === 'mojado' && Math.abs(game.x - d.target) <= .065)
    dangerBadge.hidden = !inDanger
    if (!inDanger) {
      dangerRect = null
      return
    }
    if (activeCallout && !activeCallout.bad) clearCallout()
    const escapeDir = d.target > .5 ? -1 : 1
    const label = escapeDir > 0 ? '¡CORRETE! ▶' : '◀ ¡CORRETE!'
    if (dangerBadge.textContent !== label) dangerBadge.textContent = label
    const w = .175, h = .072
    const marginX = w / 2 + .025
    const candidates = [
      { x: clamp(game.x + escapeDir * .185, marginX, 1 - marginX), y: .74 },
      { x: clamp(game.x + escapeDir * .185, marginX, 1 - marginX), y: .58 },
      { x: clamp(game.x, marginX, 1 - marginX), y: .432 },
      { x: clamp(game.x - escapeDir * .185, marginX, 1 - marginX), y: .74 },
    ]
    let best = candidates[0], bestCost = Infinity, bestRect = null
    for (const c of candidates) {
      const rect = { l: c.x - w / 2, r: c.x + w / 2, t: c.y - h / 2, b: c.y + h / 2 }
      const cost = scorePlacement(rect, { avoidFace: true, includeCallout: false, includeDanger: false, includeToasts: false })
      if (cost < bestCost) { bestCost = cost; best = c; bestRect = rect }
    }
    position(dangerBadge, best.x, best.y)
    dangerRect = bestRect
  }

  function emitDust(x, dir, count = 3, color = '#f4dfba') {
    if (reduce) return
    for (let i = 0; i < count; i++) {
      dust.push({
        x: x - dir * (.018 + i * .005),
        y: SIDEWALK.feet - .008 - i * .004,
        vx: -dir * (.025 + Math.random() * .035),
        vy: -.018 - Math.random() * .025,
        r: 3.5 + Math.random() * 4.5,
        age: 0,
        life: .34 + Math.random() * .16,
        color,
      })
    }
  }
  function ring() {
    rang = true
    updateList()
    if (game.completa) return
    phone.hidden = false
    phoneUntil = game.t + 4
    sound('ui', true)
    feel.haptic('medium')
    say(`${quien} llama: ¡Cepi, traeme cigarrillos!`)
    animate(phone, [{ transform: 'rotate(4deg) scale(.8)' }, { transform: 'rotate(-4deg) scale(1.08)' },
      { transform: 'rotate(3deg)' }, { transform: 'none' }], 420)
  }
  function offer() {
    offered = true
    phone.hidden = true
    choice.hidden = false
    say('¡Lista completa! Podés volver ya o quedarte.')
    animate(choice, [{ transform: 'scale(.6)' }, { transform: 'scale(1.08)' }, { transform: 'none' }], 320)
  }
  function goHome() {
    if (!playing() || !volver(game)) return
    sound('pick')
    feel.feedback('large', { flash: .2 })
    smartPop(`¡A casa! +${game.bonus}`, game.x)
    choice.hidden = true
  }
  function stayOn() {
    if (!playing() || !quedarse(game)) return
    sound('ui', true)
    stayButton.hidden = true
    root.focus()
    say('Te quedás: vas más pesado y hay más bolsas mojadas.')
  }
  function visit(i) {
    if (!playing()) return
    if (pack?.stall === i && current?.stall !== i) {
      followPack()
    } else if (current?.stall === i && current.item !== 'mojado') {
      follow(false)
    } else {
      keys.clear()
      aim(game, STALLS[i].nx)
      sound('ui', current?.stall !== i)
    }
  }
  function point(e) {
    const rect = board.getBoundingClientRect()
    aim(game, (e.clientX - rect.left) / rect.width)
  }
  on(walk, 'pointerdown', e => {
    if (!playing() || e.button > 0 || drag !== null) return
    keys.clear()
    drag = e.pointerId
    try { walk.setPointerCapture?.(drag) } catch { /* puntero sintético */ }
    point(e)
  })
  on(walk, 'pointermove', e => { if (playing() && e.pointerId === drag) point(e) })
  on(walk, 'pointerup', e => { if (drag === e.pointerId) { point(e); drag = null } })
  for (const type of ['pointercancel', 'lostpointercapture']) {
    on(walk, type, e => { if (drag === e.pointerId) resetInput() })
  }
  on(win, 'keyup', e => { keys.delete(e.code) })
  function key(e) {
    if (arrows[e.code]) {
      e.preventDefault()
      keys.add(e.code)
      aim(game, game.x)
    } else if (/^Digit[1-4]$/.test(e.code)) {
      visit(Number(e.code.at(-1)) - 1)
    } else if (e.code === 'Space' && e.target?.tagName !== 'BUTTON') {
      e.preventDefault()
      follow(current?.item === 'mojado')
    } else if (e.code === 'KeyC') {
      followPack()
    } else if (e.code === 'KeyV') {
      goHome()
    } else if (e.code === 'KeyQ') {
      stayOn()
    }
  }
  function updateTip() {
    streak.textContent = game.combo >= 2 ? `Racha ×${game.combo} · ` : ''
    if (current?.item === 'mojado') {
      const inDanger = Math.abs(game.x - current.target) <= .065
      tip.textContent = inDanger
        ? '¡Correte por la vereda! No toques el carbón mojado.'
        : '¡Bien! Mantenete lejos del carbón mojado.'
    } else if (game.completa) {
      tip.textContent = game.puchos.atrapados ? 'Ya tenés los puchos: sumá extras o volvé.' :
        game.seQueda ? 'Vas pesado. Cazá los puchos y los extras.' : '¡Lista completa! Volvé ya, o quedate y vas más pesado.'
    } else if (pack) {
      tip.textContent = '¿Los puchos o lo de la lista? ¡Elegí!'
    } else {
      tip.textContent = game.found.has('carbon') ? '¡Carbón seco para Lale!' : 'Tocá productos buenos o arrastrá en la vereda.'
    }
  }
  function updateList(newlyFound = null) {
    for (const [id, { li, check }] of checks) {
      const found = game.found.has(id)
      li.classList.toggle('got', found)
      li.classList.remove('fresh')
      if (found && id === newlyFound) {
        void li.offsetWidth
        li.classList.add('fresh')
      }
      check.textContent = found ? '✓' : '·'
    }
    extraItem.hidden = !game.puchos.llamo
    extraItem.classList.toggle('got', game.puchos.atrapados)
    extraCheck.textContent = game.puchos.atrapados ? '✓' : '·'
    updateTip()
  }
  function setPose(next, reinicia = false) {
    pose = next
    cepi.ritmo = 1
    cepi.poner(CEPI[next], { reinicia })
  }
  function start(seed) {
    resetInput()
    clearTransient()
    game = createCompras({ seed })
    current = flying = null
    direction = 1
    runCarryUntil = 0
    stepDustAt = 0
    listDoneCelebrated = false
    dust.length = 0
    landing.hidden = packLanding.hidden = true
    pack = null
    phoneUntil = 0
    rang = offered = false
    phone.hidden = choice.hidden = true
    stayButton.hidden = false
    landing.classList.remove('aligned', 'bad', 'danger')
    hero.classList.remove('airborne')
    poses.style.transform = 'scaleX(1)'
    setPose('idle')
    for (const b of goods) {
      b.hidden = true
      b.style.transform = 'translate(-50%,-50%)'
    }
    for (const st of stands) st.classList.remove('active', 'bad')
    updateList()
    return game
  }
  function feedback(event) {
    const { type, points, x } = event
    const good = type === 'new' || type === 'extra'
    // El teléfono y la elección salen del estado de la partida (ver update)
    if (type === 'telefono' || type === 'completa') return
    if (type === 'puchos') {
      startAction('cheer', .5)
      sound('pick')
      impact(x, SIDEWALK.basket, false, 'medium', basket)
      smartPop(`¡Puchos! +${points}`, x)
    } else if (type === 'puchos-miss') {
      smartPop('¡Chau, puchos!', x, true)
      feel.feedback('small')
    } else if (good) {
      const nextAct = game.combo >= 3 || type === 'new' ? 'cheer' : 'catch'
      const hopFrames = animReady ? [
        { transform: `scaleX(${direction}) scale(1.07,.93)` },
        { transform: `scaleX(${direction}) scale(.97,1.05)`, offset: .36 },
        { transform: `scaleX(${direction}) scale(1.03,.97)`, offset: .78 },
        { transform: `scaleX(${direction})` },
      ] : null
      startAction(nextAct, nextAct === 'cheer' ? .58 : .5, hopFrames, 310)
      sound('pick')
      // Producto nuevo de la lista pesa más que un extra; completar la lista es el remate.
      let tier = type === 'new' ? 'medium' : 'small'
      if (type === 'new' && event.item === 'carbon') callout('¡Carbón seco para Lale!')
      else if (game.found.size === 5 && !listDoneCelebrated) {
        listDoneCelebrated = true
        tier = 'large'
        callout('¡Lista completa, che!')
        spark(game.x - .05, .52, '#8ff279', 18)
        spark(game.x + .05, .52, '#ffd443', 18)
        sound('fanfare', 2)
      } else if (game.combo === 3 || game.combo === 6) {
        tier = 'medium'
        callout(`¡Racha ×${game.combo}!`)
      }
      smartPop(`${PRODUCTS[event.item][2]} +${points}`, x)
      impact(x, SIDEWALK.basket, false, tier, basket)
      emitDust(game.x, direction, 4, '#ffe599')
      if (!animReady) animate(basket, [{ transform: 'scale(1.18,.80)' }, { transform: 'scale(.93,1.08)' }, { transform: 'none' }], 290)
    } else if (type === 'trap') {
      const recoilFrames = [
        { transform: `translateX(0px) scaleX(${direction})` },
        { transform: `translateX(${-direction * 10}px) scaleX(${direction}) rotate(${-direction * 6}deg)`, offset: .3 },
        { transform: `translateX(0px) scaleX(${direction})` },
      ]
      startAction('dodge', .5, recoilFrames, 290)
      sound('splash', false)
      impact(x, SIDEWALK.basket, true)
      emitDust(game.x, -direction, 7, '#6b5344')
      callout('¡Uhh, se mojó todo!', true)
      animate(trapFlash, [{ opacity: .9 }, { opacity: 0 }], 320)
      smartPop(points ? '¡Mojado! −50' : '¡Mojado!', x, true)
    } else if (type === 'dodge') {
      startAction('dodge', .48)
      sound('ui', true)
      feel.feedback('small', { haptic: false })
      emitDust(x, 0, 5, '#5b4b43')
      smartPop('¡Esquivada! +25', x)
    } else {
      smartPop('¡Se escapó!', x, true)
      feel.feedback('small')
    }
    updateList(type === 'new' ? event.item : null)
  }
  function update(dt) {
    const left = keys.has('ArrowLeft') || keys.has('KeyA')
    const right = keys.has('ArrowRight') || keys.has('KeyD')
    const before = game.x
    for (const event of step(game, dt, Number(right) - Number(left))) feedback(event)
    const dx = game.x - before
    const moving = Math.abs(dx) > .00001
    if (moving) {
      const newDir = Math.sign(dx)
      if (newDir !== direction) {
        direction = newDir
        emitDust(game.x, direction, 2)
        if (poseAnim) { poseAnim.cancel(); poseAnim = null }
      }
      // P1.1: nunca patinar con pies quietos; interrumpir festejo/esquiva al arrancar a correr.
      if (actionPose) {
        const elapsed = game.t - actionStart
        const moved = Math.abs(game.x - actionOriginX)
        const maxBeat = actionPose === 'dodge' ? .05 : .065
        const maxSlide = .012
        if (elapsed >= maxBeat || moved >= maxSlide) {
          const wasGood = actionPose === 'catch' || actionPose === 'cheer'
          clearAction()
          if (wasGood) {
            runCarryUntil = game.t + .15
            emitDust(game.x, direction, 3, '#ffe599')
          }
        }
      }
      sound('step', false)
      if (game.t - stepDustAt >= .13) {
        stepDustAt = game.t
        emitDust(game.x, direction, 2)
      }
    } else if (current && game.t >= actionUntil) {
      const look = current.target - game.x
      if (Math.abs(look) > .045) direction = Math.sign(look)
    }
    if (actionPose && game.t >= actionUntil) clearAction()

    position(hero, game.x, SIDEWALK.feet)
    const inAction = Boolean(actionPose && game.t < actionUntil)
    const nextPose = inAction ? actionPose : moving ? 'run' : 'idle'
    if (nextPose !== pose) setPose(nextPose)
    // El ciclo de pasos va atado a la distancia real recorrida.
    if (pose === 'run' && dt > 0) cepi.ritmo = Math.abs(dx) / ZANCADA * CICLO / dt
    const enAire = game.t - actionStart
    hero.classList.toggle('airborne', inAction && actionPose === 'cheer' && enAire > .1 && enAire < .4)
    if (!poseAnim) {
      const envion = moving && !inAction && !reduce && game.t < runCarryUntil ? direction * 3 : 0
      poses.style.transform = `scaleX(${direction})${envion ? ` rotate(${envion}deg)` : ''}`
    }
    if (!animReady) basket.style.left = direction === 1 ? '29%' : '10%'

    if (game.puchos.llamo && !rang) ring()
    if (game.completa && !offered && !game.result) offer()
    updatePack()
    if (!phone.hidden && game.t >= phoneUntil) phone.hidden = true
    if (!choice.hidden) {
      const label = `¡Volver ya! +${Math.round((DURATION - game.t) * TIME_BONUS)}`
      if (goButton.textContent !== label) goButton.textContent = label
    }

    const upcoming = game.drops[game.next]
    const d = upcoming && upcoming.start - game.t <= .40 ? upcoming : null
    if (d !== current) {
      if (flying) {
        flying.hidden = true
        flying.style.transform = 'translate(-50%,-50%)'
      }
      if (current) stands[current.stall].classList.remove('active', 'bad')
      current = d
      landing.hidden = !d
      hazardTag.hidden = !d || d.item !== 'mojado'
      flying = null
      if (d) {
        const isBad = d.item === 'mojado'
        flying = byId.get(d.item)
        flying.hidden = false
        stands[d.stall].classList.add('active')
        if (isBad) {
          stands[d.stall].classList.add('bad')
          sound('ui', false)
        }
        landing.classList.toggle('bad', isBad)
        landing.classList.remove('aligned', 'danger')
        landing.style.left = `${100 * d.target}%`
        say(isBad ? '¡Esquivá el carbón mojado!' : PRODUCTS[d.item][3])
        const from = STALLS[d.stall]
        spark(from.nx, from.ny, isBad ? '#ff6a45' : '#ffdb62')
      }
    }

    if (d) {
      const isBad = d.item === 'mojado'
      const dist = Math.abs(game.x - d.target)
      landing.classList.toggle('aligned', !isBad && dist <= .083)
      landing.classList.toggle('danger', isBad && dist <= .065)
      const { x, y, u } = flight(d, game.t)
      const px = reduce ? d.target : x
      const py = reduce ? .49 : y
      position(flying, px, py)
      if (!reduce) {
        const windup = Math.min(1, Math.max(0, (d.start - game.t) / .40))
        const squash = .16 * Math.sin(Math.PI * windup)
        const tilt = Math.sin(u * Math.PI) * (d.id % 2 ? 15 : -15)
        const scalePop = windup > 0 ? .88 + .12 * (1 - windup) : 1 + .05 * Math.sin(u * Math.PI)
        const sx = (scalePop * (1 + squash)).toFixed(3)
        const sy = (scalePop * (1 - squash)).toFixed(3)
        // P1.5: aplicar rotación y escala directo al botón interactivo para sincronizar 1:1 hitbox y sprite.
        flying.style.transform = `translate(-50%,-50%) rotate(${tilt.toFixed(1)}deg) scale(${sx},${sy})`
      } else {
        flying.style.transform = 'translate(-50%,-50%)'
      }
      if (isBad) {
        const { h: bh } = boardSize()
        // con el teléfono o los botones arriba a la derecha, el cartel baja para no quedar tapado
        const techo = phone.hidden && choice.hidden ? .225 : .34
        const tagY = Math.max(techo, py - (Math.max(90, Math.min(160, bh * .225)) / bh) * .52)
        position(hazardTag, clamp(px, .10, .90), tagY)
      }
    }
    updateDangerBadge(d)
    updateTip()
    if (activeCallout) {
      if (game.t >= activeCallout.expiresAt) clearCallout()
      else positionCallout()
    }
  }
  // El paquete de cigarrillos vuela a la vez que un producto, con su propia marca.
  function updatePack() {
    const next = game.puchos.drop
    const p = next && next.start - game.t <= .40 ? next : null
    const box = byId.get('puchos')
    if (p !== pack) {
      pack = p
      packLanding.hidden = box.hidden = !p
      if (p) {
        packLanding.style.left = `${100 * p.target}%`
        say('¡Cigarrillos!')
        spark(STALLS[p.stall].nx, STALLS[p.stall].ny, '#ff9d7a')
      }
    }
    if (current?.stall !== 1) stands[1].classList.toggle('active', Boolean(p))
    if (!p) return
    const { x, y, u } = flight(p, game.t)
    position(box, reduce ? p.target : x, reduce ? .49 : y)
    box.style.transform = reduce ? 'translate(-50%,-50%)' : `translate(-50%,-50%) rotate(${(Math.sin(u * Math.PI) * -18).toFixed(1)}deg)`
    packLanding.classList.toggle('aligned', Math.abs(game.x - p.target) <= .083)
  }
  function backdropFx(ctx, w, h, dt) {
    // 1) Motas doradas suaves de mañana de sábado (10:30)
    const t = game?.t || 0
    ctx.save()
    for (const m of motes) {
      const mx = ((m.x + t * m.s) % 1) * w
      const my = (m.y + Math.sin(t * .9 + m.p) * .018) * h
      ctx.globalAlpha = .16 + .12 * Math.sin(t * 1.4 + m.p)
      ctx.fillStyle = '#fff3c4'
      ctx.beginPath()
      ctx.arc(mx, my, m.r, 0, Math.PI * 2)
      ctx.fill()
    }
    // 2) Sombra dinámica suave del producto proyectada sobre los adoquines
    if (current && game && game.t >= current.start) {
      const { x, u } = flight(current, game.t)
      const sx = x * w
      const sy = SIDEWALK.feet * h
      const rx = w * (.028 + .046 * u)
      const ry = h * (.011 + .018 * u)
      ctx.save()
      ctx.translate(sx, sy)
      ctx.scale(1, ry / Math.max(1, rx))
      const grad = ctx.createRadialGradient(0, 0, rx * .1, 0, 0, rx)
      const rgb = current.item === 'mojado' ? '44,18,13' : '34,17,8'
      grad.addColorStop(0, `rgba(${rgb},${(.18 + .42 * u).toFixed(2)})`)
      grad.addColorStop(.58, `rgba(${rgb},${(.08 + .18 * u).toFixed(2)})`)
      grad.addColorStop(1, `rgba(${rgb},0)`)
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.arc(0, 0, rx, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
    // 3) Polvo de pasos y salpicaduras en la vereda
    for (let i = dust.length - 1; i >= 0; --i) {
      const p = dust[i]
      p.age += dt
      if (p.age >= p.life) { dust.splice(i, 1); continue }
      const k = 1 - p.age / p.life
      ctx.globalAlpha = k * .52
      ctx.fillStyle = p.color
      ctx.beginPath()
      ctx.arc((p.x + p.vx * p.age) * w, (p.y + p.vy * p.age) * h, p.r * (1.25 - .4 * k), 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }
  function trail(ctx, w, h) {
    if (!current || game.t < current.start) return
    const isBad = current.item === 'mojado'
    ctx.lineCap = 'round'
    for (let i = 7; i >= 1; --i) {
      const a = flight(current, game.t - i * .028)
      const b = flight(current, game.t - (i - 1) * .028)
      const frac = (8 - i) / 7
      ctx.strokeStyle = isBad
        ? `rgba(255, 88, 44, ${(frac * .65).toFixed(2)})`
        : `rgba(255, 232, 118, ${(frac * .72).toFixed(2)})`
      ctx.lineWidth = Math.max(1.5, h * .012 * frac)
      ctx.beginPath()
      ctx.moveTo(a.x * w, a.y * h)
      ctx.lineTo(b.x * w, b.y * h)
      ctx.stroke()
    }
  }
  function destroy() {
    clearTransient()
    foto.onload = foto.onerror = null
    dust.length = 0
  }
  return {
    start, update, key, resetInput, clearTransient, destroy, trail, backdropFx,
    portrait: cast.portrait('cepi'),
    apertura: [CEPI.idle, cast.pose('cepi')],
    cierre: s => s.result.stars > 1 ? ['cepi-festeja', cast.pose('cepi', 'celebrate')] : [CEPI.idle, cast.pose('cepi', 'talk')],
    instructions: [
      'Juntá la lista tocando cada cosa o arrastrando por la vereda. ¡A la bolsa mojada, ni te acerques!',
      'Con todo comprado podés volver ya (premio) o quedarte. El carbón seco mejora las brasas.' +
        (Boolean(win.matchMedia?.('(pointer: coarse)').matches) ? '' : ' Teclado: ← → o A / D, Espacio, C (puchos) y V (volver).'),
    ],
    ayuda: 'Juntá la lista y esquivá el carbón mojado. Con todo comprado, volvé ya o quedate.',
    cta: '¡A comprar!',
    stat: s => `${s.found.size}/5 · ${s.score} pts`,
    summary: s => [
      `Lista: ${s.found.size}/5 · Bolsas mojadas: ${s.traps}${s.volvio ? ` · Premio por volver: +${s.bonus}` : ''}`,
      (s.found.has('carbon') ? '¡Carbón seco, más fuego! ' : 'Sin carbón seco, a abanicar. ') +
        (s.puchos.atrapados ? `Volvió con los cigarrillos: ${quien}, chocho.` : `Volvió sin los cigarrillos: ${quien} protesta.`),
    ],
  }
}
