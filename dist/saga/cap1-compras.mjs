/**
 * W4 · Cap. 1, 10:30. El marco compartido vive aquí para que el paquete
 * sea autocontenido: no modifica el mapa ni necesita un sexto archivo.
 */
import { getChapterMeta, prefersReducedMotion, SAFE_HUD_MARGINS } from './contrato.mjs'
import { getBackdrop } from './fondos.mjs'
import { createCastHelper } from './elenco.mjs'
import { createCompras, LIST, STALLS, SIDEWALK, aim, targetDrop, flight, step } from './cap1-reglas.mjs'

const font = name => new URL(`../vendor/${name}.woff2`, import.meta.url).href
const SHELL = `
@font-face{font-family:Lilita;src:url("${font('lilita-one-latin-400-normal')}")}
@font-face{font-family:Nuni;src:url("${font('nunito-latin-900-normal')}");font-weight:900}
.w4{position:absolute;inset:0;isolation:isolate;overflow:hidden;background:#153d34;color:#fff4d2;font:900 clamp(14px,2.65vh,20px)/1.2 Nuni,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;--edge:max(10px,env(safe-area-inset-left));--right:max(10px,env(safe-area-inset-right));--top:max(7px,env(safe-area-inset-top));--ink:#49281f;--cream:#fff4d2;--lemon:#ffd443;--deep:#29180fee;--green:#176043}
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
.w4 .heading small{color:var(--lemon);font-size:.7em}
.w4 .timer,.w4 .stat{height:clamp(33px,6vh,45px);display:flex;align-items:center;gap:.35em;background:var(--deep);padding:0 .75em;border-radius:99px;color:var(--cream);border:2px solid #ffdc9199;font-variant-numeric:tabular-nums;white-space:nowrap}
.w4 .timer{min-width:4em;justify-content:center}
.w4 .low{background:#a83319;color:white;border-color:#ffd443}
.w4 .stat{color:var(--lemon)}
.w4 .play{position:absolute;inset:0;z-index:5;pointer-events:none}
.w4 .play button{pointer-events:auto}
.w4 .prop,.w4 .prop img,.w4 .medallion{width:100%;height:100%;display:grid;place-items:center;object-fit:contain;pointer-events:none}
.w4 .prop{filter:drop-shadow(0 3px 3px #351b0e55)}
.w4 .medallion{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font:400 clamp(10px,1.9vh,16px)/1 Lilita,sans-serif;white-space:nowrap;background:radial-gradient(circle at 40% 25%,#fffdf3,#fff4d2 64%,#e9ba71);color:var(--ink);border:2px solid #49281f;border-radius:50%}
.w4 .medallion b{font:900 1.42em/1 'Segoe UI Symbol',sans-serif;color:var(--green)}
.w4 .overlay{position:absolute;inset:0;z-index:8;padding:calc(var(--top) + 52px) 12px max(60px,env(safe-area-inset-bottom));display:grid;place-items:center;grid-template-rows:minmax(0,1fr);background:#0b211bc9;backdrop-filter:blur(3px)}
.w4 .card{display:flex;align-items:center;gap:clamp(12px,3vw,28px);width:min(650px,100%);max-height:100%;overflow:auto;touch-action:pan-y;padding:clamp(12px,3vh,26px) clamp(14px,2vw,28px);border-radius:24px;border:4px solid var(--ink);box-shadow:0 6px #88452b,0 15px 34px #100a0770;color:var(--ink);background:var(--cream)}
.w4 .hero{width:clamp(80px,22vh,158px);height:clamp(80px,27vh,180px);object-fit:contain;flex:none;filter:drop-shadow(0 6px 4px #45210f33)}
.w4 .copy{flex:1;min-width:0;margin:auto 0}
.w4 .copy strong{color:#246043;font:400 .86em/1 Lilita,sans-serif}
.w4 .copy h2{margin:.14em 0;font:400 clamp(21px,5.1vh,38px)/1 Lilita,sans-serif;color:#803e26;text-wrap:balance}
.w4 .copy p{margin:.34em 0;font-size:.9em;line-height:1.3}
.w4 .stars{font:400 clamp(24px,5vh,36px)/1 Lilita,sans-serif;color:var(--lemon);-webkit-text-stroke:.055em var(--ink)}
.w4 .actions{display:flex;flex-wrap:wrap;gap:10px;margin:12px 0 3px}
.w4 .actions button{padding:0 1.1em;border-radius:15px;background:#edd4a2;filter:drop-shadow(0 3px #8d482a);min-height:clamp(44px,7vh,52px)}
.w4 .actions button:first-child{background:linear-gradient(#ffe985,#ffc32e)}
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
  const { container, audio, cast = createCastHelper(), onFinish, onExit } = params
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
  const style = el('style', '', SHELL + css)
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
  bar.append(back, title, score, timer, mute)
  const live = el('div', 'sr')
  live.setAttribute('aria-live', 'polite')
  const overlay = el('div', 'overlay')
  overlay.setAttribute('role', 'dialog')
  overlay.setAttribute('aria-label', meta.title)
  const card = el('div', 'card')
  const copy = el('div', 'copy')
  const hero = image(cast.portrait(meta.leadId))
  hero.className = 'hero'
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
  let width = 1, height = 1, pauseVisual = 0, ending = 0
  const particles = []
  const playing = () => mode === 'play' && !doc.hidden
  const animate = (n, frames, ms) => !reduce && n.animate?.(frames, { duration: ms, easing: 'ease-out' })
  const say = text => { live.textContent = text }
  function pop(text, x, y, bad = false) {
    say(text)
    const n = el('span', 'motion toast', text)
    if (bad) n.style.color = '#ffae91'
    position(n, Math.max(.15, Math.min(.85, x)), y)
    fx.append(n)
    const frames = reduce ? [{ opacity: 1 }, { opacity: 0 }] : [
      { opacity: 0, transform: 'translate(-50%,0) scale(.7)' },
      { opacity: 1, transform: 'translate(-50%,-80%) scale(1.09)', offset: .20 },
      { opacity: 1, offset: .70 },
      { opacity: 0, transform: 'translate(-50%,-180%)' },
    ]
    const a = n.animate?.(frames, { duration: 850 })
    if (a) a.onfinish = () => n.remove()
    else n.remove()
  }
  function spark(x, y, color = '#ffdb62') {
    if (reduce) return
    for (let i = 0; i < 10; i++) {
      const angle = i * Math.PI / 5
      particles.push({ x, y, vx: Math.cos(angle) * .083, vy: Math.sin(angle) * .13 - .10, color, age: 0 })
    }
  }
  function impact(x, y, bad = false) {
    if (reduce) return
    pauseVisual = .041
    spark(x, y, bad ? '#ff9268' : '#ffdb62')
    animate(board, [
      { transform: 'translate(0,0)' }, { transform: `translate(${bad ? -3 : -1}px,2px)` },
      { transform: 'translate(2px,-1px)' }, { transform: 'translate(0,0)' },
    ], 135)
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
  const scene = setup({ win, root, board, surface, hud, cast, el, image, button, on, prop,
    position, playing, reduce, sound, say, animate, pop, impact, spark })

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
    sound('ui', false)
    onExit?.()
  }
  function finish() {
    if (mode !== 'done') return
    mode = 'left'
    sound('ui', true)
    onFinish?.(game.result)
  }
  function showCard(result) {
    const end = !!result
    mode = end ? 'done' : 'intro'
    overlay.hidden = false
    hud.hidden = score.hidden = surface.hidden = true
    caption.textContent = end ? `${game.score} puntos  ·  ${result.elapsed.toLocaleString('es-AR')} s` :
      `CAPÍTULO ${meta.number}  ·  ${meta.time}  ·  ${meta.targetSeconds} s`
    headline.textContent = result?.medal || meta.title
    hero.src = end ? scene.endPortrait(game) : scene.portrait
    stars.hidden = !end
    if (end) {
      stars.textContent = '★'.repeat(result.stars) + '☆'.repeat(3 - result.stars)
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
  function start() {
    if (mode !== 'intro' && mode !== 'done') return
    sound('unlock')
    sound('ui')
    root.getAnimations?.({ subtree: true }).forEach(a => a.cancel())
    fx.replaceChildren()
    particles.length = 0
    pauseVisual = ending = 0
    live.textContent = ''
    overlay.hidden = true
    hud.hidden = score.hidden = surface.hidden = false
    mode = 'play'
    game = scene.start(2026 + round++ * 17)
    last = win.performance.now()
    root.focus()
    update(0)
    frameId = win.requestAnimationFrame(tick)
  }
  function update(dt) {
    scene.update(dt)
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
      ending = reduce ? .45 : .85
    }
  }
  function tick(ts) {
    if (mode !== 'play' && mode !== 'ending') return
    if (!doc.hidden) {
      const dt = last === null ? 0 : Math.max(0, (ts - last) / 1000)
      if (mode === 'ending') {
        ending -= dt
        drawFx(dt)
        if (ending <= 0) { showCard(game.result); return }
      } else if (pauseVisual > 0 && dt < pauseVisual) {
        // Breve fotograma de impacto, sin regalar tiempo de juego.
        frameId = win.requestAnimationFrame(tick)
        return
      } else {
        pauseVisual = 0
        update(dt)
      }
      last = ts
    }
    frameId = win.requestAnimationFrame(tick)
  }
  on(win, 'keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
    if (e.code === 'Escape') exit()
    else if (e.code === 'KeyM') toggleMute()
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
      scene.destroy?.()
      ac.abort()
      observer?.disconnect()
      win.cancelAnimationFrame(frameId)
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
@keyframes w4-callout{0%{opacity:0;transform:translate(-50%,6px) scale(.8)}18%{opacity:1;transform:translate(-50%,-4px) scale(1.05)}80%{opacity:1;transform:translate(-50%,-8px) scale(1)}100%{opacity:0;transform:translate(-50%,-18px) scale(.96)}}
.w4 .list{position:absolute;top:calc(var(--top) + clamp(50px,8vh,57px));left:var(--edge);margin:0;padding:5px 10px;display:flex;gap:clamp(7px,1.4vw,18px);list-style:none;color:var(--cream);background:var(--deep);border-radius:14px;border:2px solid #ffe0a978;font-size:clamp(11px,2.05vh,16px);box-shadow:0 4px 12px #140b0655}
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
.w4 .pose img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:50% 100%;filter:drop-shadow(0 3px 3px #23110844)}
.w4 .basket{position:absolute;left:29%;bottom:13%;width:52%;aspect-ratio:1}
.w4 .basket .medallion{font-size:clamp(9px,1.6vh,13px)}
.w4 .callout{position:absolute;left:50%;bottom:110%;padding:.24em .68em;border-radius:14px;background:var(--cream);color:var(--ink);border:2.5px solid var(--ink);box-shadow:0 3px #854328,0 6px 12px #1a0b0555;font:400 clamp(12px,2.2vh,17px)/1.05 Lilita,sans-serif;white-space:nowrap;pointer-events:none;z-index:7}
.w4 .callout.bad{background:#ffe5dc;color:#8e2212;border-color:#7c1e10}
.w4 .callout:after{content:"";position:absolute;left:50%;top:100%;transform:translateX(-50%);border:6px solid transparent;border-top-color:var(--ink)}
.w4 button.catch,.w4 button.stall{position:absolute;transform:translate(-50%,-50%);background:none;box-shadow:none!important;touch-action:none}
.w4 button.catch{width:clamp(54px,13.8vh,104px);aspect-ratio:1;z-index:5}
.w4 button.stall{width:clamp(48px,10.5vh,84px);aspect-ratio:1;z-index:1;border:none;opacity:0;transition:opacity .18s}
.w4 button.stall:hover,.w4 button.stall:focus-visible{opacity:.65;background:radial-gradient(circle,#ffe88a44 0 42%,transparent 72%)}
.w4 button.stall.active{opacity:1;background:radial-gradient(circle,#fff4ad66 0 22%,#ffcf4d30 50%,transparent 74%);filter:drop-shadow(0 0 12px #ffd44388)}
.w4 button.stall.active.bad{background:radial-gradient(circle,#ffb39977 0 22%,#eb4b2833 50%,transparent 74%);filter:drop-shadow(0 0 12px #ff542e88)}
.w4 button.stall.active:after{content:"";position:absolute;left:50%;top:50%;width:88%;height:88%;border-radius:50%;border:1.5px solid #fff3a688;animation:w4-stall-pulse .65s ease-out infinite}
.w4 button.stall.active.bad:after{border-color:#ff866899}
.w4 .catch.hazard .medallion{background:#fff2de;border-color:#a82717}
.w4 .catch.hazard b{color:#ad2919}
.w4 .catch.hazard:before{content:"¡Esquivá!";position:absolute;bottom:98%;padding:.2em .58em;border-radius:12px;background:linear-gradient(#c6301b,#8f1e0e);border:2px solid #fff4d2;color:white;font-size:clamp(12px,2.25vh,18px);box-shadow:0 3px 6px #23090566;white-space:nowrap}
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
.w4 .landing.bad.danger:before{content:"¡CORRETE!";font:400 clamp(12px,2.4vh,18px)/1 Lilita,sans-serif;color:#fff;background:#b52312;padding:.18em .5em;border-radius:10px;border:2px solid #fff4d2;-webkit-text-stroke:0;white-space:nowrap}
.w4 .trap-flash{position:absolute;inset:0;z-index:7;pointer-events:none;opacity:0;box-shadow:inset 0 0 60px 14px #d9301899}
.w4 .help{position:absolute;left:var(--edge);bottom:max(6px,env(safe-area-inset-bottom));max-width:calc(100% - var(--edge) - 172px);padding:.36em .74em;border-radius:16px;background:var(--deep);border:1.5px solid #ffe0a944;font-size:clamp(11px,2.2vh,18px)}
.w4 .help strong{color:#ffde73}
@media(max-width:610px){.w4 .list{gap:5px;padding:4px 7px}.w4 .help{font-size:10px}}
`
const PRODUCTS = {
  carbon: ['bolsa_carbon_seco', '✦', 'Seco', 'Carbón seco'],
  mojado: ['bolsa_carbon_mojado', '×', 'Mojado', 'Carbón mojado'],
  pan: ['pan_flauta', '≋', 'Pan', 'Pan flauta'],
  hielo: ['bolsa_hielo', '❄', 'Hielo', 'Hielo'],
  bebida: ['botella_fernet', '♧', 'Bebida', 'Bebida'],
  ensalada: ['bolsa_ensalada', '☘', 'Ensal.', 'Ensalada'],
}

export function mountChapter(params = {}) {
  return mountStage(params, getChapterMeta('cap1'), SHOP_CSS, setupShop)
}

function setupShop({ win, board, surface, hud, cast, el, image, button, on, prop,
  position, playing, reduce, sound, say, animate, pop, impact, spark }) {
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
  const hint = el('div', 'help')
  const streak = el('strong', '')
  const tip = el('span', '')
  hint.append(streak, tip)
  hud.append(list, hint)
  const walk = el('div', 'walkway')
  const landing = el('div', 'landing')
  const hero = el('div', 'actor')
  const poses = el('div', 'pose')
  const trapFlash = el('div', 'trap-flash')
  const cepiFrames = ['idle', 'run1', 'run2', 'run3', 'run4', 'catch', 'cheer', 'dodge']
  const sprites = {}
  let animReady = false
  const basket = el('div', 'basket')
  basket.append(prop(['canasta_cepi', '⌑', 'Cesta']))
  for (const f of cepiFrames) {
    const src = new URL(`./props/cap1/cepi_${f}.webp`, import.meta.url).href
    const img = image(src, 'Cepi')
    img.hidden = f !== 'idle'
    img.onload = () => {
      img.onload = img.onerror = null
      if (f === 'idle') {
        animReady = true
        basket.hidden = true
      }
    }
    img.onerror = () => {
      const fb = f === 'idle' ? 'idle' : f === 'catch' || f === 'cheer' ? 'talk' : 'action'
      img.onload = img.onerror = null
      img.src = cast.pose('cepi', fb)
    }
    sprites[f] = img
    poses.append(img)
  }
  hero.append(poses, basket)
  const stands = STALLS.map(({ nx, ny, name }, index) => {
    const b = button(`stall-${index}`, 'stall', name, () => visit(index))
    position(b, nx, ny)
    return b
  })
  const goods = Object.entries(PRODUCTS).map(([key, info]) => {
    const b = button(`catch-${key}`, 'catch' + (key === 'mojado' ? ' hazard' : ''), info[3], () => {
      if (!playing() || current?.item !== key) return
      if (key === 'mojado') dodgeCurrent()
      else follow()
    })
    b.hidden = true
    b.append(prop(info))
    return b
  })
  const byId = new Map(Object.keys(PRODUCTS).map((k, i) => [k, goods[i]]))
  surface.append(...stands, walk, landing, hero, ...goods, trapFlash)

  let game, current, flying, drag = null, direction = 1, pose = 'idle', actionPose = null, actionUntil = 0, runClock = 0
  let stepDustAt = 0, listDoneCelebrated = false, activeCallout = null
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
  function resetInput() {
    keys.clear()
    if (drag !== null && walk.hasPointerCapture?.(drag)) walk.releasePointerCapture(drag)
    drag = null
    if (game) aim(game, game.x)
  }
  function follow() {
    if (!current) return
    keys.clear()
    if (targetDrop(game, current.id)) sound('ui')
  }
  function dodgeCurrent() {
    if (!current) return
    keys.clear()
    const safe = current.target > .5
      ? Math.max(SIDEWALK.left, current.target - .24)
      : Math.min(SIDEWALK.right, current.target + .24)
    aim(game, safe)
    sound('ui', false)
  }
  function callout(text, bad = false) {
    if (activeCallout) activeCallout.remove()
    const node = el('div', bad ? 'callout bad' : 'callout', text)
    hero.append(node)
    activeCallout = node
    if (reduce) {
      node.style.opacity = '1'
      return
    }
    const a = node.animate?.([
      { opacity: 0, transform: 'translate(-50%, 6px) scale(.82)' },
      { opacity: 1, transform: 'translate(-50%, -4px) scale(1.04)', offset: .18 },
      { opacity: 1, transform: 'translate(-50%, -7px) scale(1)', offset: .78 },
      { opacity: 0, transform: 'translate(-50%, -16px) scale(.95)' },
    ], { duration: 1150, easing: 'ease-out' })
    if (a) a.onfinish = () => { if (activeCallout === node) activeCallout = null; node.remove() }
    else node.remove()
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
  function visit(i) {
    if (!playing()) return
    if (current?.stall === i) {
      if (current.item === 'mojado') dodgeCurrent()
      else follow()
    } else { keys.clear(); aim(game, STALLS[i].nx) }
  }
  function point(e) {
    const rect = board.getBoundingClientRect()
    aim(game, (e.clientX - rect.left) / rect.width)
  }
  on(walk, 'pointerdown', e => {
    if (!playing() || e.button > 0 || drag !== null) return
    keys.clear()
    drag = e.pointerId
    walk.setPointerCapture(drag)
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
      if (current?.item === 'mojado') dodgeCurrent()
      else follow()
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
    streak.textContent = game.combo >= 2 ? `Racha ×${game.combo} · ` : ''
    tip.textContent = game.found.size === 5 ? '¡Lista completa! Sumá extras.' :
      game.found.has('carbon') ? '¡Carbón seco para Lale!' : 'Tocá el producto o arrastrá en la vereda.'
  }
  function start(seed) {
    resetInput()
    game = createCompras({ seed })
    current = flying = null
    direction = 1
    actionPose = null
    actionUntil = 0
    runClock = 0
    stepDustAt = 0
    listDoneCelebrated = false
    dust.length = 0
    if (activeCallout) { activeCallout.remove(); activeCallout = null }
    landing.hidden = true
    landing.classList.remove('aligned', 'bad', 'danger')
    hero.classList.remove('airborne')
    for (const b of goods) b.hidden = true
    for (const st of stands) st.classList.remove('active', 'bad')
    updateList()
    return game
  }
  function feedback(event) {
    const { type, points, x } = event
    const good = type === 'new' || type === 'extra'
    if (good) {
      actionPose = game.combo >= 3 || type === 'new' ? 'cheer' : 'catch'
      actionUntil = game.t + .46
      sound('pick')
      let hasCallout = false
      if (type === 'new' && event.item === 'carbon') { callout('¡Carbón seco para Lale!'); hasCallout = true }
      else if (game.found.size === 5 && !listDoneCelebrated) {
        listDoneCelebrated = true
        callout('¡Lista completa, che!')
        hasCallout = true
        spark(game.x - .05, .56, '#8ff279')
        spark(game.x + .05, .56, '#ffd443')
      } else if (game.combo === 3 || game.combo === 6) {
        callout(`¡Racha ×${game.combo}!`)
        hasCallout = true
      }
      pop(`${PRODUCTS[event.item][2]} +${points}`, x, hasCallout ? .67 : .58)
      impact(x, SIDEWALK.basket)
      emitDust(game.x, direction, 4, '#ffe599')
      if (!animReady) animate(basket, [{ transform: 'scale(1.18,.80)' }, { transform: 'scale(.93,1.08)' }, { transform: 'none' }], 290)
      else animate(poses, [
        { transform: `translateY(0px) scaleX(${direction}) scale(1.12,.88)` },
        { transform: `translateY(-14px) scaleX(${direction}) scale(.94,1.08)`, offset: .38 },
        { transform: `translateY(2px) scaleX(${direction}) scale(1.05,.95)`, offset: .78 },
        { transform: `translateY(0px) scaleX(${direction}) scale(1,1)` },
      ], 340)
    } else if (type === 'trap') {
      actionPose = 'dodge'
      actionUntil = game.t + .52
      sound('splash', false)
      impact(x, SIDEWALK.basket, true)
      emitDust(game.x, -direction, 7, '#6b5344')
      callout('¡Uhh, se mojó todo!', true)
      animate(trapFlash, [{ opacity: .9 }, { opacity: 0 }], 320)
      animate(poses, [
        { transform: `translateX(0px) scaleX(${direction})` },
        { transform: `translateX(${-direction * 10}px) scaleX(${direction}) rotate(${-direction * 6}deg)`, offset: .3 },
        { transform: `translateX(0px) scaleX(${direction})` },
      ], 320)
      pop(points ? '¡Mojado! −50' : '¡Mojado!', x, .67, true)
    } else if (type === 'dodge') {
      actionPose = 'dodge'
      actionUntil = game.t + .36
      sound('ui', true)
      emitDust(x, 0, 5, '#5b4b43')
      pop('¡Esquivada! +25', x, .66)
    } else {
      pop('¡Se escapó!', x, .65, true)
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
      direction = Math.sign(dx)
      // Atar el ciclo de pasos a la distancia real para que los pies nunca patinen.
      runClock += Math.abs(dx) * 14.5 + Math.min(dt, 0.05) * 2.5
      sound('step', false)
      if (game.t - stepDustAt >= .13) {
        stepDustAt = game.t
        emitDust(game.x, direction, 2)
      }
    } else if (current && game.t >= actionUntil) {
      // Cuando espera quieto, Cepi orienta el cuerpo hacia donde cae el producto.
      const look = current.target - game.x
      if (Math.abs(look) > .045) direction = Math.sign(look)
    }
    position(hero, game.x, SIDEWALK.feet)
    const runFrames = ['run1', 'run2', 'run3', 'run4']
    const inAction = game.t < actionUntil && actionPose
    const nextPose = inAction
      ? actionPose
      : moving
        ? runFrames[Math.floor(runClock) % runFrames.length]
        : 'idle'
    if (nextPose !== pose) {
      sprites[pose].hidden = true
      sprites[nextPose].hidden = false
      pose = nextPose
    }
    hero.classList.toggle('airborne', inAction && (actionPose === 'catch' || actionPose === 'cheer'))
    if (!reduce) {
      if (moving) {
        const stride = Math.sin(runClock * Math.PI * 0.5)
        const bob = -Math.abs(stride) * 4.5
        const lean = direction * (3.2 + stride * 2.2)
        poses.style.transform = `translateY(${bob.toFixed(1)}px) scaleX(${direction}) rotate(${lean.toFixed(2)}deg)`
      } else if (!inAction) {
        // Respiración orgánica Disney con conservación de volumen.
        const breath = Math.sin(game.t * 3.4)
        const sx = (1 + breath * .018) * direction
        const sy = 1 - breath * .022
        const sway = Math.sin(game.t * 1.7) * 1.1
        poses.style.transform = `scale(${sx.toFixed(4)},${sy.toFixed(4)}) rotate(${sway.toFixed(2)}deg)`
      } else {
        poses.style.transform = `scaleX(${direction})`
      }
    } else {
      poses.style.transform = `scaleX(${direction})`
    }
    if (!animReady) basket.style.left = direction === 1 ? '29%' : '10%'

    const upcoming = game.drops[game.next]
    const d = upcoming && upcoming.start - game.t <= .40 ? upcoming : null
    if (d !== current) {
      if (flying) flying.hidden = true
      if (current) stands[current.stall].classList.remove('active', 'bad')
      current = d
      landing.hidden = !d
      flying = null
      if (d) {
        const isBad = d.item === 'mojado'
        flying = byId.get(d.item)
        flying.hidden = false
        stands[d.stall].classList.add('active')
        if (isBad) stands[d.stall].classList.add('bad')
        landing.classList.toggle('bad', isBad)
        landing.classList.remove('aligned', 'danger')
        landing.style.left = `${100 * d.target}%`
        say(isBad ? '¡Esquivá el carbón mojado!' : PRODUCTS[d.item][3])
        const from = STALLS[d.stall]
        spark(from.nx, from.ny, isBad ? '#ff6a45' : '#ffdb62')
      }
    }
    if (!d) return
    const isBad = d.item === 'mojado'
    const dist = Math.abs(game.x - d.target)
    landing.classList.toggle('aligned', !isBad && dist <= .083)
    landing.classList.toggle('danger', isBad && dist <= .065)
    const { x, y, u } = flight(d, game.t)
    position(flying, reduce ? d.target : x, reduce ? .49 : y)
    if (!reduce) {
      const windup = Math.min(1, Math.max(0, (d.start - game.t) / .40))
      const squash = .20 * Math.sin(Math.PI * windup)
      const tilt = Math.sin(u * Math.PI) * (d.id % 2 ? 17 : -17)
      const scalePop = windup > 0 ? .84 + .16 * (1 - windup) : 1 + .06 * Math.sin(u * Math.PI)
      flying.firstChild.style.transform = `rotate(${tilt.toFixed(1)}deg) scale(${(scalePop * (1 + squash)).toFixed(3)},${(scalePop * (1 - squash)).toFixed(3)})`
    }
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
    for (const img of Object.values(sprites)) img.onload = img.onerror = null
    dust.length = 0
    if (activeCallout) { activeCallout.remove(); activeCallout = null }
  }
  return {
    start, update, key, resetInput, destroy, trail, backdropFx,
    portrait: cast.portrait('cepi'),
    endPortrait: s => cast.pose('cepi', s.result.stars > 1 ? 'celebrate' : 'talk'),
    instructions: [
      'Guiá a Cepi hasta la flecha. Tocá el producto o arrastrá por la vereda. Esquivá la bolsa con la ×.',
      'El carbón seco mejora las brasas de Lale. En compu usá ← → o A / D.',
    ],
    cta: '¡A comprar!',
    stat: s => `${s.found.size}/5 · ${s.score} pts`,
    summary: s => [
      `Lista: ${s.found.size}/5 · Atrapados: ${s.caught} · Bolsas mojadas: ${s.traps}`,
      s.found.has('carbon') ? '¡Lale arranca con más fuego gracias al carbón seco!' : 'Sin carbón seco, Lale va a tener que abanicar más.',
    ],
  }
}
