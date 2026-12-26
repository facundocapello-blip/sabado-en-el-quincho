import {
  CHAPTERS,
  POSTAL_MODULE_PATH,
  createSession,
  loadChapterModule,
  prefersReducedMotion,
  runChapterMount,
} from './contrato.mjs'
import { ELENCO, createCastHelper } from './elenco.mjs'
import { getBackdrop } from './fondos.mjs'
import { NODOS, crearGuardado, montarDescubrir } from './descubrir.mjs'
import { createAudio } from '../audio.mjs'
import { createCines } from './cines.mjs'

/** Dónde va el número de cada nivel, en porcentaje de `mapa-overworld.webp`. */
export const MAP_PINS = NODOS

const PENDING_VIGNETTES = Object.freeze({
  cap1: { speaker: 'cepi', pose: 'talk', line: '«Uy, el carbón. ¡Vuelvo en un ratito!»' },
  cap2: { speaker: 'lale', pose: 'talk', line: '«Todavía falta un poco de brasa. ¡No me apuren!»' },
  cap3: { speaker: 'zelois', pose: 'talk', line: '«¿Comiste, Luisa? ¿Comiste, Luisa?»' },
  cap4: { speaker: 'kichi', pose: 'action', line: '«¡Mami, no les des carne a las mellis!»' },
  cap6: { speaker: 'cepi', pose: 'celebrate', line: '«Si lavamos entre todos, llegamos para la foto.»' },
  cap7: { speaker: 'martu', pose: 'action', line: '«¡Esperen, que me falta dibujar a Lois!»' },
})

// La casa a la derecha, el nivel que toca a la izquierda y nada más.
const MAP_STYLE = `
.saga-map,.saga-stage{overflow:clip}
.saga-map{--mar:#cfe8ee;--tinta:#33231c;background:var(--mar);color:var(--tinta)}
.saga-map .world-board{overflow:visible;box-shadow:none;width:min(93vw,calc(93vh * 16 / 9));height:min(93vh,calc(93vw * 9 / 16))}
.saga-map .world-board::after{display:none}
.saga-map .world-art{opacity:0;object-fit:fill}
.saga-map .world-paper{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:0}
.saga-map.hoja-lista :is(.world-art,.world-paper){opacity:1}
.saga-map .map-pin{
  --lado:clamp(34px,4.6vw,58px);
  position:absolute;display:grid;place-items:center;box-sizing:border-box;
  width:var(--lado);height:var(--lado);min-width:0;min-height:0;padding:0;translate:-50% -50%;transform:none;
  border:3px solid #fff;border-radius:50%;background:#2f7f79;color:#fff;
  font:400 calc(var(--lado) * .54)/1 Lilita,sans-serif;box-shadow:0 3px 8px #33231c4d;touch-action:manipulation
}
.saga-map .map-pin::before{content:'';position:absolute;inset:-8px;border-radius:50%}
.saga-map .map-pin.is-recommended{--lado:clamp(42px,5vw,64px);z-index:6;background:var(--gold);color:var(--tinta)}
.saga-map .map-pin:disabled{background:#8fa7ab;opacity:1}
.saga-map .map-pin:is(:hover,:active){transform:none}
.saga-map .map-pin:not(:disabled):hover{scale:1.06}
.saga-map .map-pin:active{scale:.95}
.saga-map .world-martu{position:absolute;height:17%;width:auto;z-index:5;transform:translate(-50%,-100%);filter:drop-shadow(0 3px 3px #33231c40);pointer-events:none}
.saga-map button:focus-visible{outline:3px solid var(--tinta);outline-offset:3px}
.saga-map .map-top{left:auto;right:max(14px,var(--side));top:max(12px,env(safe-area-inset-top))}
.saga-map .map-meta{flex-wrap:nowrap;gap:8px}
.saga-map .map-meta button{background:#fff;color:var(--tinta);border:0;box-shadow:none;font-size:14px}
.saga-map .map-panel{
  position:absolute;z-index:7;left:max(24px,var(--side),env(safe-area-inset-left));top:50%;translate:0 -50%;
  width:min(26vw,350px);display:grid;justify-items:start;gap:clamp(6px,1.8vh,16px)
}
.saga-map .map-panel p{margin:0;font:900 clamp(15px,2.5vh,22px)/1.2 Nuni,sans-serif;color:#3f5a60}
.saga-map .map-panel h1{margin:0;font:400 clamp(27px,4.3vw,58px)/1.02 Lilita,sans-serif;color:var(--tinta);text-wrap:balance;text-shadow:none}
.saga-map .map-panel button{margin-top:clamp(4px,1.4vh,14px);font:400 clamp(20px,3.6vh,30px)/1 Lilita,sans-serif;min-height:clamp(52px,9vh,70px);padding:0 1.3em}
.saga-map .map-panel .saga-btn-primary{background:var(--gold);color:var(--tinta);border:0;box-shadow:0 4px 0 #c98a1e}
.saga-map .map-panel .saga-btn-secondary{margin-top:0;background:#fff;color:var(--tinta);border:0;box-shadow:none;font-size:clamp(16px,2.6vh,21px);min-height:44px}
.saga-map .map-panel svg{width:.9em;height:.9em;vertical-align:-.08em;margin-right:.35em}
.saga-dialog .saga-pill,.saga-dialog .saga-speaker,.saga-dialog .saga-note,.saga-dialog .saga-cast-strip figcaption{font-size:max(12px,.82em)}
@media (max-width:700px){
  .saga-map .map-meta{gap:6px}
  .saga-map .map-toggle{padding:0 10px}
}
@media (max-height:460px){
  .saga-dialog .saga-cast-strip{display:grid;grid-template-columns:repeat(6,1fr);margin:.4rem 0;gap:4px 2px}
  .saga-dialog .saga-cast-strip img{width:44px;height:44px}
}
.va-a-pintar .map-pin.is-recommended{opacity:0}
.viaja .world-martu{transition:left 1.2s cubic-bezier(.45,0,.3,1),top 1.2s cubic-bezier(.45,0,.3,1)}
.viaja .map-pin.is-recommended{animation:numeroLlega .4s cubic-bezier(.2,1,.3,1) 1.1s both}
@keyframes numeroLlega{from{opacity:0;scale:.6}to{opacity:1;scale:1}}
@media (prefers-reduced-motion:no-preference){
  .saga-stage:not([hidden]){animation:sagaOpen .22s ease-out both}
  @keyframes sagaOpen{from{opacity:.65}to{opacity:1}}
}
`

/**
 * Función pura (testeable en Node) que arma el modelo visual de las 7 estaciones del Mapa.
 */
export function buildMapViewModel(session, availability = {}, freeMode = false) {
  const sum = session.summary()
  const cards = sum.chapters.map((ch) => {
    const modReady = Boolean(availability[ch.id])
    const unlocked = session.isUnlocked(ch.id, freeMode) || (modReady && !availability.cap1)
    const playable = modReady && unlocked
    const pin = MAP_PINS[ch.id] || { x: 50, y: 50 }
    return {
      ...ch,
      pin,
      backdrop: getBackdrop(ch.id),
      modReady,
      unlocked,
      playable,
      statusLabel: ch.completed
        ? '★'.repeat(ch.result.stars) + '☆'.repeat(3 - ch.result.stars)
        : playable
          ? '¡Jugar!'
          : modReady
            ? 'Bloqueado'
            : 'En taller',
    }
  })

  const recommended =
    cards.find((c) => c.playable && !c.completed) ||
    cards.find((c) => c.playable) ||
    cards[0]

  return {
    summary: sum,
    freeMode,
    cards,
    recommendedId: recommended?.id || 'cap5',
    postalReady: Boolean(availability.postal) && (sum.allCompleted || freeMode),
  }
}

export async function probeAvailableModules(importer = (p) => import(p)) {
  const availability = {}
  const cache = new Map()
  await Promise.all(
    CHAPTERS.map(async (ch) => {
      const loaded = await loadChapterModule(ch.modulePath, importer)
      availability[ch.id] = loaded.ok
      if (loaded.ok) cache.set(ch.id, loaded.module)
    }),
  )
  try {
    const postalMod = await importer(POSTAL_MODULE_PATH)
    availability.postal = typeof postalMod?.mountPostal === 'function'
    if (availability.postal) cache.set('postal', postalMod)
  } catch {
    availability.postal = false
  }
  return { availability, cache }
}

/**
 * Monta el shell AAA de «Sábado en Garincito · Operación Asado».
 */
export async function bootSaga({ root = document.getElementById('app'), importer } = {}) {
  const session = createSession(crearGuardado())
  const audio = createAudio()
  const cast = createCastHelper()
  const cines = createCines()
  const mapBg = getBackdrop('mapa')

  const shell = document.createElement('div')
  shell.className = 'saga-shell'
  const mapLayer = document.createElement('section')
  mapLayer.className = 'saga-map'
  mapLayer.setAttribute('aria-label', 'Mapa del Sábado · Operación Asado')
  const stageLayer = document.createElement('section')
  stageLayer.className = 'saga-stage'
  stageLayer.hidden = true
  const dialogLayer = document.createElement('section')
  dialogLayer.className = 'saga-dialog'
  dialogLayer.hidden = true

  const style = document.createElement('style')
  style.textContent = MAP_STYLE
  shell.append(style, mapLayer, stageLayer, dialogLayer)
  root.replaceChildren(shell)

  // El sábado se descubre de a un capítulo; con `?mapa` (o «Ver todo») está todo abierto.
  let freeMode = typeof location !== 'undefined' && new URLSearchParams(location.search).has('mapa')
  let paisaje = null
  let ultimoVisto = null // capítulo donde quedó Martu, para salir de ahí al siguiente
  let activeHandle = null
  let activeChapterId = null

  const { availability, cache } = await probeAvailableModules(importer)
  const listeners = new AbortController()
  const { signal } = listeners
  // Safari sólo concede audio interactivo dentro de un gesto. Reintentar también
  // tras una llamada o al recuperar la pestaña; nunca crear audio en el arranque.
  for (const event of ['pointerdown', 'touchend', 'keydown']) {
    shell.addEventListener(event, audio.unlock, { signal, capture: true, passive: true })
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) audio.suspend()
    else audio.resume()
  }, { signal })
  window.addEventListener('pagehide', audio.suspend, { signal })
  window.addEventListener('pageshow', audio.resume, { signal })
  audio.ambience('map')

  function closeDialog() {
    dialogLayer.hidden = true
    dialogLayer.replaceChildren()
  }

  function showVignette(ch) {
    const v = PENDING_VIGNETTES[ch.id] || {
      speaker: ch.leadId,
      pose: 'talk',
      line: ELENCO[ch.leadId]?.lines?.signature || ch.subtitle,
    }
    const person = ELENCO[v.speaker] || ELENCO[ch.leadId]
    const sceneBg = getBackdrop(ch.id)
    dialogLayer.innerHTML = `
      <div class="saga-card-modal ${sceneBg ? 'has-stage-preview' : ''}" role="dialog" aria-modal="true">
        ${
          sceneBg
            ? `<div class="saga-preview-banner" style="background-image:url('${sceneBg}')">
                <span class="saga-pill">${ch.time} · Cap. ${ch.number} · En breve</span>
              </div>`
            : `<span class="saga-pill">${ch.time} · Cap. ${ch.number} · En breve</span>`
        }
        <div class="saga-vignette-row">
          <img class="saga-vignette-pose" src="${cast.pose(v.speaker, v.pose)}" alt="${person?.name || ''}">
          <div class="saga-vignette-body">
            <h2>${ch.title}</h2>
            <p class="saga-speaker">${person?.name || ''} · <span>${person?.role || ''}</span></p>
            <blockquote class="saga-bubble">${v.line}</blockquote>
          </div>
        </div>
        <div class="saga-modal-actions">
          <button class="saga-btn-primary" id="vig-close">¡Entendido!</button>
        </div>
      </div>`
    dialogLayer.hidden = false
    dialogLayer.querySelector('#vig-close').onclick = () => {
      audio.ui(false)
      closeDialog()
    }
  }

  function showPostalFallback() {
    const sum = session.summary()
    const readyCast = cast.listReady()
    const postalBg = getBackdrop('postal')
    dialogLayer.innerHTML = `
      <div class="saga-card-modal saga-postal-preview ${postalBg ? 'has-stage-preview' : ''}" role="dialog" aria-modal="true">
        ${
          postalBg
            ? `<div class="saga-preview-banner" style="background-image:url('${postalBg}')">
                <span class="saga-pill">16:30 · Postal Final del Sábado</span>
              </div>`
            : `<span class="saga-pill">16:30 · Postal Final del Sábado</span>`
        }
        <h2>Operación Asado</h2>
        <p>Llevás <strong>${sum.completedCount}/${sum.totalChapters}</strong> capítulos y <strong>★ ${sum.totalStars}/${sum.maxStars}</strong> estrellas en esta sesión.</p>
        <div class="saga-cast-strip">
          ${readyCast
            .map(
              (id) =>
                `<figure><img src="${cast.portrait(id)}" alt="${ELENCO[id].name}"><figcaption>${ELENCO[id].shortName || ELENCO[id].name}</figcaption></figure>`,
            )
            .join('')}
        </div>
        <p class="saga-note">La foto no cargó. Volvé al mapa y probá de nuevo.</p>
        <div class="saga-modal-actions">
          <button class="saga-btn-primary" id="postal-close">Volver al Mapa</button>
        </div>
      </div>`
    dialogLayer.hidden = false
    dialogLayer.querySelector('#postal-close').onclick = () => {
      audio.ui(false)
      closeDialog()
    }
  }

  function showRestart() {
    dialogLayer.innerHTML = `
      <div class="saga-card-modal" role="dialog" aria-modal="true" aria-label="Empezar de nuevo">
        <h2>¿Empezar de nuevo?</h2>
        <p>Se borran las estrellas y la casa vuelve a quedar sin pintar.</p>
        <div class="saga-modal-actions">
          <button class="saga-btn-secondary" id="restart-yes">Empezar de nuevo</button>
          <button class="saga-btn-primary" id="restart-no">Seguir jugando</button>
        </div>
      </div>`
    dialogLayer.hidden = false
    dialogLayer.querySelector('#restart-no').onclick = () => {
      audio.ui(false)
      closeDialog()
    }
    dialogLayer.querySelector('#restart-yes').onclick = () => {
      audio.mapClick()
      closeDialog()
      startOver()
      freeMode = false
      renderMap()
    }
  }

  function startOver() {
    session.reset()
    cines.olvidar()
    ultimoVisto = null
  }

  function exitActiveStage() {
    if (activeHandle) {
      activeHandle.destroy()
      activeHandle = null
    }
    const previous = activeChapterId
    activeChapterId = null
    audio.ambience('map')
    stageLayer.hidden = true
    mapLayer.hidden = false
    renderMap()
    const selector = previous === 'postal' ? '#map-postal' : `[data-chapter="${previous}"]`
    // En campaña el foco va a lo que sigue, así la cámara no vuelve atrás
    mapLayer.querySelector(freeMode ? selector : '#map-play-rec')?.focus({ preventScroll: true })
  }

  async function launchChapter(chapterId) {
    audio.unlock()
    const meta = CHAPTERS.find((c) => c.id === chapterId)
    if (!meta || activeHandle) return
    const vm = buildMapViewModel(session, availability, freeMode)
    if (availability[chapterId] && !vm.cards.find((ch) => ch.id === chapterId)?.playable) return
    if (!availability[chapterId]) {
      audio.mapClick()
      showVignette(meta)
      return
    }
    let mod = cache.get(chapterId)
    if (!mod) {
      const loaded = await loadChapterModule(meta.modulePath)
      if (!loaded.ok) {
        availability[chapterId] = false
        showVignette(meta)
        return
      }
      mod = loaded.module
      cache.set(chapterId, mod)
    }

    audio.mapClick()
    closeDialog()
    if (activeHandle) activeHandle.destroy()
    activeChapterId = chapterId
    mapLayer.hidden = true
    stageLayer.hidden = false

    const jugar = () => {
      audio.ambience(chapterId)
      activeHandle = runChapterMount(mod, {
        chapterId,
        container: stageLayer,
        audio,
        cast,
        context: session.getContext(),
        onResult(result) {
          session.recordFinish(chapterId, result)
        },
        onFinish() {
          exitActiveStage()
        },
        onExit() {
          exitActiveStage()
        },
      })
    }
    activeHandle = cines.antes({ chapterId, container: stageLayer, audio, seguir: jugar })
    if (!activeHandle) jugar()
  }

  function launchPostal() {
    audio.unlock()
    audio.mapClick()
    if (activeHandle) return
    if (!freeMode && !session.summary().allCompleted) return
    const postalMod = cache.get('postal')
    if (postalMod && typeof postalMod.mountPostal === 'function') {
      closeDialog()
      if (activeHandle) activeHandle.destroy()
      activeChapterId = 'postal'
      cines.olvidar() // la foto cierra el sábado: el próximo se cuenta de nuevo
      audio.ambience('postal')
      mapLayer.hidden = true
      stageLayer.hidden = false
      const handle = postalMod.mountPostal({
        container: stageLayer,
        audio,
        cast,
        summary: session.summary(),
        onReplay() {
          startOver()
          exitActiveStage()
        },
        onBack() {
          exitActiveStage()
        },
      })
      activeHandle = {
        destroy() {
          handle?.destroy?.()
          stageLayer.replaceChildren()
        },
      }
      return
    }
    showPostalFallback()
  }

  const SONIDO = '<svg viewBox="0 0 24 24"><path d="M4 9.5h4.2L13.5 5v14l-5.3-4.5H4Z" fill="currentColor"/><path class="on" d="M16.6 8.4a5.3 5.3 0 0 1 0 7.2M19.1 5.9a8.8 8.8 0 0 1 0 12.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path class="off" d="M16.5 9.2 21.5 14.8M21.5 9.2 16.5 14.8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>'

  function renderMap() {
    paisaje?.destroy()
    const { cards, summary, recommendedId } = buildMapViewModel(session, availability, freeMode)
    const done = cards.filter((c) => c.completed)
    // De a uno: lo jugado y lo que toca. Con «Ver todo», los siete.
    const current = freeMode ? cards.find((c) => c.id === recommendedId) : cards.find((c) => !c.completed)
    const visible = freeMode ? cards : cards.filter((c) => c.completed || c === current)
    const muted = audio.isMuted()

    // Sólo hay función cuando aparece algo nuevo: al empezar de cero o al terminar un capítulo.
    const where = current?.id || 'final'
    const isNew = !freeMode && (ultimoVisto ? ultimoVisto !== where : !done.length)
    const before = ultimoVisto === 'final' ? null : ultimoVisto

    mapLayer.innerHTML = `
      <div class="world-stage">
        <div class="world-board">
          ${mapBg ? `<img class="world-art" src="${mapBg}" alt="" draggable="false">` : ''}
          ${freeMode ? '' : '<canvas class="world-paper" aria-hidden="true"></canvas>'}
          ${freeMode ? '' : `<img class="world-martu" src="${cast.pose('martu', 'dibuja')}" alt="" draggable="false">`}
          <div class="world-pins" role="group" aria-label="Niveles">
            ${visible.map((ch) => `
              <button type="button" class="map-pin ${ch.completed ? 'is-done' : ch.playable ? 'is-ready' : 'is-pending'}${ch === current ? ' is-recommended' : ''}"
                data-chapter="${ch.id}" style="left:${ch.pin.x}%;top:${ch.pin.y}%" ${ch.modReady && !ch.playable ? 'disabled' : ''}
                aria-label="Nivel ${ch.number}: ${ch.title}${ch.completed ? `, ${ch.result.stars} de 3 estrellas` : ''}">${ch.number}</button>`).join('')}
          </div>
        </div>
      </div>

      <header class="map-top">
        <div class="map-meta">
          ${done.length && freeMode ? '<button id="map-restart" class="map-toggle" type="button">Reiniciar</button>' : ''}
          <button id="map-mode" class="map-toggle" type="button">${freeMode ? 'De a uno' : 'Ver todo'}</button>
          <button id="map-mute" class="map-icon-btn" type="button" aria-label="${muted ? 'Activar sonido' : 'Silenciar sonido'}" aria-pressed="${String(muted)}" title="Sonido (M)">${SONIDO}</button>
        </div>
      </header>

      <div class="map-panel">
        ${current
          ? `<p>Nivel ${current.number}${done.length ? ` · <span aria-label="${summary.totalStars} estrellas">★ ${summary.totalStars}</span>` : ''}</p>
        <h1>${current.title}</h1>
        <button type="button" id="map-play-rec" class="saga-btn-primary"><svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M5 2 18 10 5 18Z"/></svg>Jugar</button>`
          : `<p><span aria-label="${summary.totalStars} de ${summary.maxStars} estrellas">★ ${summary.totalStars} de ${summary.maxStars}</span></p>
        <h1>¡Sábado completo!</h1>
        <button type="button" id="map-play-rec" class="saga-btn-primary">Sacar la foto</button>`}
        ${freeMode ? '<button type="button" id="map-postal" class="saga-btn-secondary">Ver la postal</button>' : ''}
      </div>`

    bindMapButtons()
    mapLayer.querySelector('#map-play-rec').onclick = () => (current ? launchChapter(current.id) : launchPostal())
    const postal = mapLayer.querySelector('#map-postal')
    if (postal) postal.onclick = () => launchPostal()
    const restart = mapLayer.querySelector('#map-restart')
    if (restart) restart.onclick = showRestart

    paisaje = montarDescubrir(mapLayer, {
      pintados: visible.filter((c) => c !== current).map((c) => c.id),
      actual: current?.id || null,
      antes: before,
      nuevo: isNew,
      reducido: prefersReducedMotion(),
    })
    if (freeMode) return
    ultimoVisto = where
    const scene = paisaje
    const start = () => scene === paisaje && scene.empezar(() => audio.shine())
    // Detrás de la portada nadie lo ve: se espera a que la levanten
    if (!root.inert) start()
    else {
      const watch = new MutationObserver(() => {
        if (root.inert) return
        watch.disconnect()
        start()
      })
      watch.observe(root, { attributes: true, attributeFilter: ['inert'] })
      signal.addEventListener('abort', () => watch.disconnect())
    }
  }

  function bindMapButtons() {
    mapLayer.querySelector('#map-mode').onclick = () => {
      audio.unlock()
      audio.mapClick()
      freeMode = !freeMode
      renderMap()
      mapLayer.querySelector('#map-mode')?.focus({ preventScroll: true })
    }
    mapLayer.querySelector('#map-mute').onclick = () => {
      audio.toggleMute()
      syncMute()
    }
    for (const pin of mapLayer.querySelectorAll('[data-chapter]')) {
      pin.onclick = () => launchChapter(pin.dataset.chapter)
    }
  }
  function syncMute() {
    const mute = mapLayer.querySelector('#map-mute')
    mute.setAttribute('aria-label', audio.isMuted() ? 'Activar sonido' : 'Silenciar sonido')
    mute.setAttribute('aria-pressed', String(audio.isMuted()))
  }

  window.addEventListener('keydown', (e) => {
    if (activeChapterId || e.metaKey || e.altKey || e.ctrlKey) return
    if (e.code === 'KeyM' && !e.repeat) {
      audio.toggleMute()
      syncMute()
    }
    if (e.code === 'Escape' && !dialogLayer.hidden) {
      audio.ui(false)
      closeDialog()
    }
  }, { signal })

  renderMap()
  return {
    session, launchChapter, exitActiveStage, renderMap,
    destroy() {
      listeners.abort()
      paisaje?.destroy()
      activeHandle?.destroy()
      audio.destroy()
      shell.remove()
    },
  }
}

if (typeof document !== 'undefined' && document.getElementById('app')) {
  bootSaga()
}
