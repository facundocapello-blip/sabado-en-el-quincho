import { fresh, step, act, intent, spots, KICK_HIT } from './reglas.mjs'
import { createAudio } from './audio.mjs'
import { createCastHelper } from './saga/elenco.mjs'
import { computeStars } from './saga/contrato.mjs'
import { createPausa } from './saga/pausa.mjs'

function formatSeconds(sec) {
  return sec.toFixed(1).replace('.', ',') + ' s'
}

// Cuánto se ve el remate en escena antes de la tarjeta (se puede saltear tocando).
const CELEBRATION = 1.75
const MISHAP = 1.15
const SKIPPABLE = 0.86

// Segundos para 3 y para 2 estrellas: por la tele hay más camino y un festejo que esperar.
const TIEMPOS = { atajo: [18, 30], tele: [26, 38] }

// Los avisos cuentan qué pasó con Lois; el camino lo elige quien juega.
export function avisoCap5(accion, state) {
  if (accion === 'pick') return '¿Qué está mirando Lois?'
  return state.antojo === 'pelota' ? '¡Lois salió tras la pelota!' : 'Ni la miró: Lois quiere la carne'
}
export function pistaCap5(state) {
  if (state.reason === 'kichi') return 'Si se inclina en el sillón, viene el gol. Dejalo saltar y después pasá.'
  if (state.antojo === 'carne') return 'Lois quería la carne y la pelota no la distrae. Pasá lejos de ella.'
  return state.kickTime < 0
    ? 'Lois quería jugar. Si pateás la pelota, corre para el otro lado.'
    : 'Lois corrió tras la pelota y quedó en tu camino. Fijate dónde está antes de patear.'
}

export function computeCap5Result(state, completedRoutes) {
  const bothDone = completedRoutes.has('atajo') && completedRoutes.has('tele')
  const [rapido, bien] = TIEMPOS[state.route] || TIEMPOS.atajo
  const score = bothDone ? 100 : state.elapsed <= rapido ? 90 : state.elapsed <= bien ? 70 : 45
  const stars = computeStars(score)
  const medal = bothDone
    ? 'Maestro de las dos rutas'
    : state.route === 'tele'
      ? 'Vuelta olímpica por la tele'
      : 'Tabla relámpago por el atajo'
  return {
    stars,
    medal,
    elapsed: Math.round(state.elapsed * 10) / 10,
    flags: {
      cap5Completado: true,
      rutaCap5: state.route || 'atajo',
      ambasRutas: bothDone,
    },
  }
}

export function mountChapter({ container, audio: sharedAudio, cast: sharedCast, context = {}, onResult, onFinish, onExit } = {}) {
  const host = container || document.body
  const audio = sharedAudio || createAudio()
  const cast = sharedCast || createCastHelper()
  const ac = new AbortController()
  const { signal } = ac

  const wrap = document.createElement('div')
  wrap.className = 'cap5-root'
  wrap.innerHTML = `
<canvas id="mundo" aria-label="El quincho en 3D. Llevá la tabla de la parrilla a la mesa."></canvas>
<div class="cap5-luz" aria-hidden="true"></div>
<main id="hud" hidden>
  <h1>Sábado <span>en el quincho</span></h1>
  <div id="task" role="status"><img class="task-avatar" alt="Facu"><span id="objective"></span><span id="clock" aria-hidden="true"></span></div>
  <div id="top-controls">
    <button id="back-map" aria-label="Volver al Mapa del Sábado" title="Volver al Mapa"><svg viewBox="0 0 24 24"><path d="M15 5 8 12l7 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    <button id="mute" aria-label="Silenciar sonido" aria-pressed="false" title="Sonido (M)"><svg viewBox="0 0 24 24"><path d="M4 9.5h4.2L13.5 5v14l-5.3-4.5H4Z" fill="currentColor"/><path class="on" d="M16.6 8.4a5.3 5.3 0 0 1 0 7.2M19.1 5.9a8.8 8.8 0 0 1 0 12.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path class="off" d="M16.5 9.2 21.5 14.8M21.5 9.2 16.5 14.8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button>
  </div>
  <div id="marker"><svg viewBox="0 0 36 29"><path d="M5 5h26L18 22Z" fill="#ffdd51" stroke="#5c321f" stroke-linejoin="round" stroke-width="6"/><path d="M5 5h26L18 22Z" fill="#ffdd51" stroke="#fff4bd" stroke-linejoin="round" stroke-width="2.5"/></svg></div>
  <div id="antojo" role="img" hidden>
    <svg class="pelota" viewBox="0 0 40 40"><circle cx="20" cy="20" r="16.5" fill="#e0402c"/><path d="M4 16c5 6.4 27 6.4 32 0M6.8 28.5c5 5.4 21.4 5.4 26.4 0" fill="none" stroke="#fff4d2" stroke-width="4.6"/><ellipse cx="20" cy="9" rx="7.4" ry="4.2" fill="#f5b638"/><circle cx="20" cy="20" r="16.5" fill="none" stroke="#3a2118" stroke-width="3"/></svg>
    <svg class="carne" viewBox="0 0 40 40"><g fill="#fff" stroke="#3a2118" stroke-width="2.6"><circle cx="6.4" cy="28.6" r="4"/><circle cx="11.4" cy="33.6" r="4"/><circle cx="28.6" cy="6.4" r="4"/><circle cx="33.6" cy="11.4" r="4"/></g><path d="M9.5 30.5 30.5 9.5" stroke="#fff" stroke-width="5.5"/><ellipse cx="20" cy="20" rx="13.5" ry="10.5" transform="rotate(-45 20 20)" fill="#a3522a" stroke="#3a2118" stroke-width="3"/><path d="M12.8 20.5c.4-3.6 3-6.5 6.7-7.7" fill="none" stroke="#e9a06f" stroke-width="3" stroke-linecap="round"/></svg>
  </div>
  <div id="pad" aria-label="Palanca de movimiento"><div id="knob"></div></div>
  <div id="keys"><kbd>W</kbd><div><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></div><span>o flechas</span></div>
  <button id="action" aria-label="Acción"><kbd>E</kbd><span id="verb">Acción</span></button>
  <div id="notice" hidden></div>
</main>
<section id="modal" hidden>
  <div>
    <img id="modal-art" class="modal-art" alt="">
    <h2></h2>
    <p></p>
    <div id="modal-quote" class="modal-quote" hidden></div>
    <div id="stats" hidden></div>
    <div class="modal-actions">
      <button id="accept"></button>
      <button id="finish-chapter" hidden>Seguir el Sábado</button>
    </div>
  </div>
</section>
<div id="boot" role="status">Prendiendo el fuego…</div>`

  host.replaceChildren(wrap)

  const q = (sel) => wrap.querySelector(sel)
  const canvas = q('#mundo')
  const hud = q('#hud')
  const modal = q('#modal')
  const stick = q('#pad')
  const knob = q('#knob')
  const button = q('#action')
  const stats = q('#stats')
  const muteBtn = q('#mute')
  const backBtn = q('#back-map')
  const acceptBtn = q('#accept')
  const finishBtn = q('#finish-chapter')
  const modalArt = q('#modal-art')
  const modalQuote = q('#modal-quote')
  const boot = q('#boot')
  const taskAvatar = q('.task-avatar')
  taskAvatar.src = cast.portrait('facu')
  if (!onExit) backBtn.hidden = true

  const state = fresh(0, Math.floor(Math.random() * 2 ** 32))
  const keys = new Set()
  const stickInput = { x: 0, y: 0 }
  const completedRoutes = new Set()
  const verbs = { pick: 'Agarrar tabla', serve: 'Apoyar tabla', kick: 'Patear pelota', again: 'Revancha' }
  const portrait = matchMedia('(orientation: portrait)')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')

  let pointer = null
  let press = null
  let dialog = ''
  let toast = context.asadoAPunto ? '¡Lale sacó el asado a punto! Llevá la tabla.' : ''
  let until = toast ? 3.2 : 0
  let ready = false
  let destroyed = false
  let scene = null
  let lastVerb = ''
  let hitStop = 0
  let lastPointerAct = 0
  let serveSoundPlayed = false
  let lastStepMark = 0
  let skipOutro = false
  let esquivesSeen = 0
  let goodUntil = 0

  if (navigator.maxTouchPoints || matchMedia('(pointer:coarse)').matches) hud.classList.add('touch')

  function reset() {
    keys.clear()
    pointer = null
    press = null
    stickInput.x = stickInput.y = 0
    knob.style.transform = ''
  }
  function notify(message, duration = 3) {
    toast = message
    until = state.time + duration
  }
  function syncMute() {
    const muted = audio.isMuted()
    muteBtn.setAttribute('aria-pressed', String(muted))
    muteBtn.setAttribute('aria-label', muted ? 'Activar sonido' : 'Silenciar sonido')
  }
  function toggleMute() {
    audio.toggleMute()
    syncMute()
  }
  function renderStats() {
    stats.textContent = ''
    const res = computeCap5Result(state, completedRoutes)
    const starsText = '★'.repeat(res.stars) + '☆'.repeat(3 - res.stars)
    const items = [
      { text: starsText, cls: 'chip done' },
      { text: '⏱ ' + formatSeconds(state.elapsed), cls: 'chip' },
      { text: completedRoutes.has('atajo') ? 'Atajo ✓' : 'Atajo · pendiente', cls: 'chip ' + (completedRoutes.has('atajo') ? 'done' : 'todo') },
      { text: completedRoutes.has('tele') ? 'Tele ✓' : 'Tele · pendiente', cls: 'chip ' + (completedRoutes.has('tele') ? 'done' : 'todo') },
    ]
    for (const item of items) {
      const span = document.createElement('span')
      span.className = item.cls
      span.textContent = item.text
      stats.appendChild(span)
    }
    stats.hidden = false
  }
  // Segundos que faltan de remate; 0 = ya corresponde mostrar la tarjeta.
  function outro() {
    if (state.phase !== 'won' && state.phase !== 'lost') return 0
    const won = state.phase === 'won'
    const since = state.time - (won ? state.winTime : state.loseTime)
    if (skipOutro && since >= SKIPPABLE) return 0
    return Math.max(0, (won ? CELEBRATION : MISHAP) - since)
  }
  function action() {
    audio.unlock()
    if (!ready || destroyed || portrait.matches) return
    if (outro() > 0) {
      skipOutro = true
      return
    }
    if (pausa.activa) return
    const any = act(state)
    if (any === 'pick') {
      audio.pick()
      notify(avisoCap5(any, state))
    }
    if (any === 'kick') {
      notify(avisoCap5(any, state))
    }
    if (any === 'serve') {
      serveSoundPlayed = false
      if (state.route) completedRoutes.add(state.route)
      onResult?.(computeCap5Result(state, completedRoutes))
    }
    if (any === 'again') {
      audio.ui(true)
      limpiarRonda()
    }
    if (!any) {
      audio.ui(false)
      notify(state.phase === 'walk' ? 'Acercate a la tabla' : 'Buscá el lugar marcado en la mesa', 1.6)
    }
    sync()
  }
  function limpiarRonda() {
    reset()
    until = 0
    hitStop = 0
    serveSoundPlayed = false
    lastStepMark = 0
    skipOutro = false
    goodUntil = 0
    esquivesSeen = 0
  }
  function salir() {
    audio.ui(false)
    onExit?.()
  }
  function finishAndReturn() {
    if (destroyed) return
    if (state.phase === 'lost') {
      audio.ui(false)
      onExit?.()
      return
    }
    const res = computeCap5Result(state, completedRoutes)
    audio.fanfare?.(res.stars)
    if (onFinish) onFinish(res)
    else if (onExit) onExit()
  }

  muteBtn.addEventListener('click', toggleMute, { signal })
  backBtn.addEventListener('click', salir, { signal })
  acceptBtn.addEventListener('click', action, { signal })
  finishBtn.addEventListener('click', finishAndReturn, { signal })
  syncMute()

  window.addEventListener('pointerdown', () => audio.unlock(), { passive: true, signal })
  function lostFocus() {
    reset()
    audio.suspend()
  }
  window.addEventListener('blur', lostFocus, { signal })
  const volver = () => { if (!pausa.activa) audio.resume() }
  window.addEventListener('focus', volver, { signal })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) lostFocus()
    else volver()
  }, { signal })
  // Va después de los avisos de foco: si hay pausa, la última palabra sobre el sonido es suya
  const pausa = createPausa({
    root: wrap, audio, signal, claseBoton: '', retrato: cast.portrait('facu'),
    ayuda: 'Llevá la tabla a la mesa. El globito muestra qué quiere Lois: con la pelota se distrae, con la carne no.',
    enPartida: () => ready && !destroyed && !portrait.matches && (state.phase === 'walk' || state.phase === 'carry'),
    enTarjeta: () => dialog !== '',
    alCambiar: reset,
    reiniciar() {
      Object.assign(state, fresh(state.round, state.seed))
      limpiarRonda()
      sync()
    },
    salir,
  })
  pausa.boton.id = 'pause'
  pausa.boton.hidden = false
  q('#top-controls').append(pausa.boton)
  window.addEventListener('resize', () => {
    reset()
    scene?.resize()
  }, { signal })
  window.addEventListener('keydown', (e) => {
    audio.unlock()
    if (!ready || destroyed || portrait.matches || e.metaKey || e.altKey || e.ctrlKey) return
    if (e.code === 'KeyM') {
      if (!e.repeat) toggleMute()
      return
    }
    if (['KeyE', 'Space', 'Enter'].includes(e.code)) {
      if (e.code !== 'KeyE' && e.target instanceof HTMLButtonElement) return
      e.preventDefault()
      if (!e.repeat) action()
      return
    }
    if (!pausa.activa && /^(Arrow(Left|Up|Right|Down)|Key[WASD])$/.test(e.code)) {
      e.preventDefault()
      keys.add(e.code)
    }
  }, { signal })
  window.addEventListener('keyup', (e) => keys.delete(e.code), { signal })

  stick.addEventListener('pointerdown', (e) => {
    if (pointer !== null) return
    audio.unlock()
    e.preventDefault()
    pointer = e.pointerId
    stick.setPointerCapture(pointer)
    moveStick(e)
  }, { signal })
  function moveStick(e) {
    if (e.pointerId !== pointer) return
    const rect = stick.getBoundingClientRect()
    const r = rect.width * 0.32
    const x = e.clientX - rect.left - rect.width / 2
    const y = e.clientY - rect.top - rect.height / 2
    const n = Math.max(r, Math.hypot(x, y))
    stickInput.x = x / n
    stickInput.y = y / n
    knob.style.transform = 'translate(' + (x * r) / n + 'px,' + (y * r) / n + 'px)'
  }
  stick.addEventListener('pointermove', moveStick, { signal })
  const endStick = (e) => {
    if (pointer !== e.pointerId) return
    pointer = null
    stickInput.x = stickInput.y = 0
    knob.style.transform = ''
  }
  stick.addEventListener('pointerup', endStick, { signal })
  stick.addEventListener('pointercancel', endStick, { signal })
  stick.addEventListener('lostpointercapture', endStick, { signal })

  function withinActionMargin(x, y) {
    const rect = button.getBoundingClientRect()
    const pad = 24
    return x >= rect.left - pad && x <= rect.right + pad && y >= rect.top - pad && y <= rect.bottom + pad
  }
  button.addEventListener('pointerdown', (e) => {
    audio.unlock()
    if (press === null) {
      press = e.pointerId
      try {
        button.setPointerCapture(press)
      } catch {}
    }
  }, { signal })
  const cancelAct = (e) => {
    if (e.pointerId === press) press = null
  }
  button.addEventListener('pointercancel', cancelAct, { signal })
  button.addEventListener('lostpointercapture', cancelAct, { signal })
  button.addEventListener('pointerup', (e) => {
    if (press !== e.pointerId) return
    press = null
    if (withinActionMargin(e.clientX, e.clientY) || button.contains(document.elementFromPoint(e.clientX, e.clientY))) {
      lastPointerAct = performance.now()
      action()
    }
  }, { signal })
  button.addEventListener('click', () => {
    if (performance.now() - lastPointerAct < 350) return
    action()
  }, { signal })

  function set(el, value) {
    if (el.textContent !== value) el.textContent = value
  }
  function sync() {
    if (destroyed) return
    const { phase, reason, route } = state
    const ending = outro() > 0
    const mode = ending ? '' : phase === 'won' || phase === 'lost' ? phase : ''
    if (dialog !== mode) {
      dialog = mode
      modal.hidden = !mode
      hud.hidden = !!mode
      reset()
      if (mode) {
        const bothDone = completedRoutes.has('atajo') && completedRoutes.has('tele')
        const winDesc = bothDone
          ? route === 'atajo'
            ? '¡Llegaste por el atajo y ya completaste los dos caminos del quincho!'
            : '¡Llegaste por la tele y ya completaste los dos caminos del quincho!'
          : route === 'atajo'
            ? 'Llegaste por el atajo. ¿Probás por la tele o seguís el Sábado?'
            : '¡Qué vuelta! Llegaste por la tele. Te falta el atajo, cuando Lois lo deje.'
        const [title, desc, label, artSrc, artAlt, quote] =
          mode === 'won'
            ? ['¡A comer!', winDesc, 'Revancha', cast.pose('facu', 'celebrate'), 'Facu festejando', 'Ze Lois: «¿Comiste, Luisa? ¿Comiste, Luisa?»']
            : reason === 'lois'
              ? [
                  '¡Lois te alcanzó!',
                  pistaCap5(state),
                  'Revancha',
                  cast.pose('lois', state.antojo === 'carne' ? 'relame' : 'celebrate'),
                  'Lois',
                  '',
                ]
              : ['¡Gol de Kichi!', pistaCap5(state), 'Revancha', cast.pose('kichi', 'celebrate'), 'Kichi', '']

        modalArt.src = artSrc
        modalArt.alt = artAlt
        set(modal.querySelector('h2'), title)
        set(modal.querySelector('p'), desc)
        set(acceptBtn, label)
        modalQuote.hidden = !quote
        set(modalQuote, quote)
        // Al ganar, el segundo botón sigue el sábado; al perder, vuelve al mapa.
        const lost = mode === 'lost'
        set(finishBtn, lost ? 'Volver al mapa' : 'Seguir el Sábado')
        finishBtn.classList.toggle('btn-secondary', lost)
        finishBtn.hidden = !(lost ? onExit : mode === 'won' && onFinish)
        acceptBtn.classList.toggle('btn-secondary', mode === 'won' && Boolean(onFinish))
        if (mode === 'won') renderStats()
        else stats.hidden = true
      }
    }
    const over = phase === 'won' || phase === 'lost'
    if (over) hud.hidden = true
    if (mode || over) return
    hud.classList.toggle('jugando', state.elapsed > 0.6)
    set(q('#clock'), state.elapsed > 0 ? Math.floor(state.elapsed) + ' s' : '')
    const verb = intent(state)
    if (verb && !lastVerb) {
      button.classList.remove('pop')
      void button.offsetWidth
      button.classList.add('pop')
    }
    lastVerb = verb
    const msg = phase === 'walk' ? 'Buscá la tabla en la parrilla' : 'Llevá la tabla a la mesa'
    set(q('#objective'), msg)
    set(q('#verb'), verbs[verb] || 'Acción')
    if (button.ariaLabel !== q('#verb').textContent || !button.hasAttribute('aria-disabled')) {
      button.setAttribute('aria-label', q('#verb').textContent)
      button.setAttribute('aria-disabled', String(!verb))
    }
    const point = phase === 'walk' ? spots.pick : spots.serve
    const pos = scene.project(point.x, 1.42 + 0.09 * Math.sin(state.time * 4), phase === 'walk' ? -4.05 : 0.83)
    const marker = q('#marker')
    // Si el destino quedó fuera de cuadro, la flecha se queda en el borde y apunta hacia allá.
    const mx = Math.min(innerWidth - 44, Math.max(44, pos.x))
    const my = Math.min(innerHeight - 70, Math.max(innerHeight * 0.17 + 24, pos.y))
    const off = Math.hypot(pos.x - mx, pos.y - my) > 12
    marker.style.left = mx + 'px'
    marker.style.top = my + 'px'
    marker.style.rotate = off ? Math.atan2(pos.y - my, pos.x - mx) - Math.PI / 2 + 'rad' : ''
    // El globito de Lois: qué quiere, mientras todavía sirve saberlo.
    const antojo = q('#antojo')
    antojo.hidden = state.following || (state.antojo === 'pelota' && state.kickTime >= 0)
    if (!antojo.hidden) {
      const lois = scene.project(state.dog.x, 1.3, state.dog.z)
      antojo.style.left = lois.x + 'px'
      antojo.style.top = lois.y + 'px'
      if (antojo.dataset.quiere !== state.antojo) {
        antojo.dataset.quiere = state.antojo
        antojo.setAttribute('aria-label', 'Lois quiere la ' + state.antojo)
      }
    }
    const kichiWarn = state.kichiTriggered && state.cheer < 2.95
    const good = state.time < goodUntil
    const info = good
      ? toast
      : kichiWarn
      ? state.cheer < 0.45
        ? '¡Gol en la tele! ¡Ojo con Kichi!'
        : '¡Ojo con Kichi!'
      : state.following
        ? '¡Lois te sigue!'
        : state.time < until
          ? toast
          : ''
    const notice = q('#notice')
    notice.hidden = !info
    notice.classList.toggle('warn', !good && Boolean(kichiWarn || state.following))
    notice.classList.toggle('good', good)
    set(notice, info)
  }

  function update(dt) {
    if (!ready || destroyed || portrait.matches || pausa.activa) return
    const stepDt = Math.min(dt, 0.1)
    if (hitStop > 0) {
      hitStop = Math.max(0, hitStop - stepDt)
      scene.paint(state, stepDt)
      sync()
      return
    }
    const prevPhase = state.phase
    const prevKichi = state.kichiTriggered
    const prevFollow = state.following
    const prevKick = state.kickTime
    const has = (a, b) => Number(keys.has(a) || keys.has(b))
    const x = has('KeyD', 'ArrowRight') - has('KeyA', 'ArrowLeft') + stickInput.x
    const y = has('KeyS', 'ArrowDown') - has('KeyW', 'ArrowUp') + stickInput.y
    const { cos, sin } = scene
    if (Math.hypot(x, y) > 0.12) step(state, x * cos + y * sin, y * cos - x * sin, stepDt)
    else step(state, 0, 0, stepDt)
    if (prevKick < KICK_HIT && state.kickTime >= KICK_HIT) {
      audio.kick()
      if (!reduced.matches) hitStop = 0.05
    }
    if (state.esquives !== esquivesSeen) {
      if (state.esquives > esquivesSeen && state.phase === 'carry') {
        notify(state.esquive === 'lois' ? '¡Dejaste pagando a Lois!' : '¡Le zafaste a Kichi!', 1.5)
        goodUntil = until
        audio.ui(true)
        if (!reduced.matches) hitStop = 0.06
      }
      esquivesSeen = state.esquives
    }
    if (!prevKichi && state.kichiTriggered) audio.kichiGoal()
    if (!prevFollow && state.following) audio.loisBark()
    if (prevPhase === 'carry' && state.phase === 'lost') {
      audio.lose(state.reason)
      if (!reduced.matches) hitStop = 0.09
    }
    if (state.phase === 'won' && !serveSoundPlayed && state.time - state.winTime >= 0.44) {
      serveSoundPlayed = true
      audio.serveImpact()
    }
    if ((state.phase === 'walk' || state.phase === 'carry') && state.p.speed > 0.35) {
      const stride = Math.floor(state.p.walk * 2.2)
      if (stride > lastStepMark) {
        lastStepMark = stride
        audio.step(state.phase === 'carry')
      }
    }
    scene.paint(state, stepDt)
    sync()
  }

  ;(async () => {
    try {
      const gl = document.createElement('canvas').getContext('webgl2')
      const { stage } = await import(gl ? './escena.mjs' : './cpu.mjs')
      gl?.getExtension('WEBGL_lose_context')?.loseContext()
      if (destroyed) return
      const loaded = await stage(canvas, update)
      if (destroyed) {
        loaded?.destroy?.()
        return
      }
      scene = loaded
      ready = true
      scene.paint(state)
      boot.hidden = true
      hud.hidden = false
      sync()
    } catch (error) {
      if (destroyed) return
      console.error(error)
      boot.textContent = error.message.includes('WebGL') ? error.message : 'No cargó el quincho. Volvé a abrir el juego.'
    }
  })()

  return {
    destroy() {
      if (destroyed) return
      destroyed = true
      ready = false
      ac.abort()
      try {
        scene?.destroy?.()
      } catch {}
      scene = null
      host.replaceChildren()
    },
  }
}
