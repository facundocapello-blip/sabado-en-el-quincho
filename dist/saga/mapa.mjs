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
import { crearGuardado, montarDescubrir } from './descubrir.mjs'
import { NODOS, dibujarCamino } from './camino.mjs'
import { createAudio } from '../audio.mjs'
import { createCines } from './cines.mjs'

/** Los carteles se paran sobre los nodos del camino que recorre la casa. */
export const MAP_PINS = NODOS

const SPOTLIGHT_QUOTES = Object.freeze([
  { id: 'zelois', text: '«¿Comiste, Luisa? ¿Comiste, Luisa?»' },
  { id: 'kichi', text: '«¡Mami! ¡No les des carne a las mellis que no pueden!»' },
  { id: 'lale', text: '«El fuego se hace con paciencia. ¡Aplauso para el asador!»' },
  { id: 'cepi', text: '«Tranquilos, yo paso a comprar el carbón y resuelvo todo.»' },
  { id: 'ema', text: '«¡Hay que compartir! ¿Y mi beso?»' },
  { id: 'martu', text: '«¡Yo dibujo a todos para la foto!»' },
  { id: 'facu', text: '«¡Paso libre que sale la tabla de Garincito!»' },
])

const PENDING_VIGNETTES = Object.freeze({
  cap1: { speaker: 'cepi', pose: 'talk', line: '«Uy, el carbón. ¡Vuelvo en un ratito!»' },
  cap2: { speaker: 'lale', pose: 'talk', line: '«Todavía falta un poco de brasa. ¡No me apuren!»' },
  cap3: { speaker: 'zelois', pose: 'talk', line: '«¿Comiste, Luisa? ¿Comiste, Luisa?»' },
  cap4: { speaker: 'kichi', pose: 'action', line: '«¡Mami, no les des carne a las mellis!»' },
  cap6: { speaker: 'cepi', pose: 'celebrate', line: '«Si lavamos entre todos, llegamos para la foto.»' },
  cap7: { speaker: 'martu', pose: 'action', line: '«¡Esperen, que me falta dibujar a Lois!»' },
})

// HUD local: la ilustración queda libre, con señales junto al camino, debajo de cada diorama.
const MAP_STYLE = `
.saga-map,.saga-stage{overflow:clip}
.saga-map .world-board{container-type:size}
.saga-map .world-board::after{background:linear-gradient(180deg,#11291f91,transparent 22% 72%,#10291dd9)}
.saga-map .map-top,.saga-map .map-footer{flex-wrap:nowrap;left:max(12px,var(--side))}
.saga-map .map-top{right:max(12px,var(--side));top:max(8px,env(safe-area-inset-top))}
.saga-map .map-brand{gap:4px;flex-direction:column;align-items:start}
.saga-map .map-title{font-size:clamp(23px,5.9vh,50px);letter-spacing:-.018em}
.saga-map .map-sub{border:0;box-shadow:none;background:#173a30ed;font-size:clamp(12px,2vh,16px);padding:.2em .62em}
.saga-map .map-meta,.saga-map .map-cta-group{flex-wrap:nowrap;flex:none}
.saga-map .map-stat{font-size:clamp(12px,2vh,16px);padding:.33em .68em;white-space:nowrap}
.saga-map .map-toggle{font-size:clamp(12px,1.65vh,14.5px)}
.saga-map .map-pin{
  --seal:clamp(30px,4.6cqw,58px);--label:clamp(12px,1.45cqw,19px);
  display:block;width:var(--seal);height:var(--seal);min-width:0;min-height:0;max-width:none;isolation:isolate;
  padding:0;line-height:1;box-shadow:none!important;touch-action:manipulation;
  filter:drop-shadow(0 3px 0 #0007) drop-shadow(0 4px 3px #0004)
}
.saga-map .map-pin::before{content:'';position:absolute;inset:-8px;border-radius:50%}
.saga-map .stop-index{
  position:absolute;inset:0;z-index:1;display:grid;place-items:center;box-sizing:border-box;
  border-radius:50%;border:3px solid var(--ink);background:var(--forest);color:var(--paper);
  box-shadow:inset 0 0 0 2px var(--paper);font:400 calc(var(--seal) * .58)/1 Lilita,sans-serif
}
.saga-map .stop-name{
  position:absolute;left:50%;top:50%;width:max-content;max-width:var(--ancho,8.8em);
  display:grid;gap:2px;align-content:center;text-align:center;
  border:2px solid var(--ink);border-radius:10px;background:var(--paper);padding:.28em .55em .34em;
  font:400 var(--label)/1.02 Lilita,sans-serif;text-wrap:balance
}
.saga-map .es-abajo .stop-name{translate:-50% calc(var(--seal) * .44)}
.saga-map .es-derecha .stop-name{translate:calc(var(--seal) * .36) -50%;padding-left:.85em;text-align:left}
.saga-map .es-izquierda .stop-name{left:auto;right:50%;translate:calc(var(--seal) * -.36) -50%;padding-right:.85em;text-align:right}
.saga-map .stop-name small{font:900 max(12px,.68em)/1 Nuni,sans-serif;color:#784225}
.saga-map .world-path{position:absolute;inset:0;width:100%;height:100%;z-index:2;pointer-events:none;fill:none;stroke-linecap:round;stroke-linejoin:round}
.world-path .borde{stroke:#5b3520;stroke-width:2.5;opacity:.85}
.world-path .tierra{stroke:#ffe7ab;stroke-width:1.75}
.world-path .huella{stroke:#c98b3c;stroke-width:.62;stroke-dasharray:.01 1.75}
.saga-map .is-recommended .stop-index{background:var(--gold);color:var(--ink)}
.saga-map .is-recommended .stop-name{background:var(--gold)}
.saga-map .is-recommended .stop-name small{color:#552f1e}
.saga-map .is-done .stop-name small{color:var(--forest)}
.saga-map .world-martu{position:absolute;left:91%;bottom:46%;height:15.5%;width:auto;transform:translateX(-50%);filter:drop-shadow(0 3px 2px #1b2b0f88);pointer-events:none}
.saga-map .is-pending .stop-index{background:#644536}
.saga-map .is-pending .stop-name{background:#ebddbf}
.saga-map .world-pins .map-pin{transform:translate(-50%,-50%)}
.saga-map .map-pin:not(:disabled):hover .stop-name{background:#ffe483}
.saga-map .map-pin:active{transform:translate(-50%,-48%) scale(.97)}
.saga-map button:focus-visible{outline:3px solid white;outline-offset:5px}
.saga-dialog .saga-pill,.saga-dialog .saga-speaker,.saga-dialog .saga-note,.saga-dialog .saga-cast-strip figcaption{font-size:max(12px,.82em)}
.saga-map .map-footer{bottom:max(10px,env(safe-area-inset-bottom));right:max(178px,var(--side));gap:14px}
.saga-map .map-quote{max-width:min(47vw,510px);font-size:clamp(12px,1.95vh,16px);line-height:1.16}
.saga-map .map-cta-group button{font:400 clamp(16px,2.95vh,24px)/1 Lilita,sans-serif;min-height:clamp(44px,7.8vh,60px);padding:0 1em}
.saga-map .map-cta-group button:disabled{opacity:.78;cursor:default}
.saga-map .map-cta-group .saga-btn-primary{border:2px solid #51291e}
.saga-map .map-cta-group .saga-btn-secondary{color:var(--forest)}
.saga-map .map-cta-group svg{width:1em;height:1em;vertical-align:-.12em;margin-right:.25em}
@media (max-height:460px){
  .saga-map .map-top{top:5px}
  .saga-map .map-footer{bottom:max(7px,env(safe-area-inset-bottom))}
  .saga-map .map-quote{font-size:12px;gap:6px}
  .saga-map .map-cta-group button{padding:0 .84em}
  .saga-dialog .saga-cast-strip{display:grid;grid-template-columns:repeat(6,1fr);margin:.4rem 0;gap:4px 2px}
  .saga-dialog .saga-cast-strip img{width:44px;height:44px}
}
@media (max-width:730px),(max-height:350px){
  .saga-map .map-stat:nth-child(2){display:none}
  .saga-map .map-quote{min-width:44px;justify-content:center;padding:2px}
  .saga-map .map-quote div{position:absolute;width:1px;height:1px;overflow:hidden}
  .saga-map .map-pin{--label:12px;--seal:28px}
  .saga-map:not(.es-campana) .stop-name{padding:.2em .4em .25em}
  .saga-map:not(.es-campana) .es-derecha .stop-name{padding-left:.7em}
  .saga-map:not(.es-campana) .stop-name small{display:none}
  .saga-map .map-footer{justify-content:flex-start}
  .saga-map .map-cta-group button{font-size:14px}
}
/* Campaña: la hoja que Martu va pintando, un solo cartel grande y la cámara cerca */
.es-campana .map-pin.tapado{opacity:0;pointer-events:none}
.es-campana .world-board{box-shadow:none}
.es-campana .world-stage{background:#f5ead0;touch-action:none;cursor:grab}
.es-campana .world-board::after,.es-campana .world-fireflies{display:none}
.es-campana .world-paper{position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none}
.es-campana .world-martu{bottom:auto;height:19%;z-index:3;transform:translate(-50%,-100%)}
.es-campana .world-pins .map-pin{translate:-50% -50%;scale:var(--chico);transform:none}
.es-campana .map-pin:active{transform:scale(.96)}
.es-campana .map-pin.is-recommended{z-index:6;--seal:clamp(44px,6.4cqw,76px);--label:clamp(16px,2cqw,26px);--ancho:44cqw}
.es-campana .is-recommended.es-izquierda .stop-name{width:8.6em}
.es-campana .map-pin.is-done{--seal:34px;--label:13px;--ancho:none}
.es-campana .map-pin.is-done small{color:#8a5a00;font-size:14px;letter-spacing:.04em}
.es-campana .proximo{position:absolute;translate:-50% -50%;scale:var(--chico);width:58px;height:58px;display:grid;place-items:center;border:4px dashed #b99a68;border-radius:50%;background:#f5ead0;color:#94713d;font:400 36px/1 Lilita,sans-serif;rotate:-6deg;pointer-events:none}
.es-campana .map-top{justify-content:space-between}
.es-campana .map-footer{left:0;right:0;justify-content:center;pointer-events:none}
.es-campana .map-cta-group{pointer-events:auto}
.es-campana .map-cta-group button{font-size:clamp(20px,3.6vh,30px);min-height:clamp(52px,9vh,70px);padding:0 1.3em}
.es-campana .map-stat{font-size:clamp(16px,2.6vh,21px)}
.va-a-pintar .map-pin.is-recommended,.va-a-pintar .proximo{opacity:0}
.viaja .world-board{transition:transform 1.5s cubic-bezier(.45,0,.2,1)}
.viaja .world-martu{animation:martuPinta .24s ease-in-out 8 alternate}
.va-a-pintar .es-nuevo{opacity:0}
.viaja .borde.es-nuevo,.viaja .tierra.es-nuevo{stroke-dasharray:100;animation:abreCamino 1.8s cubic-bezier(.45,0,.3,1) both}
.viaja .huella.es-nuevo{animation:asomaProximo .4s ease-out 1.8s both}
.viaja .map-pin.is-recommended{animation:cartelLlega .42s cubic-bezier(.2,1.3,.4,1) 1.5s both}
.viaja .proximo{animation:asomaProximo .5s ease-out 2s both}
@keyframes abreCamino{from{stroke-dashoffset:100}to{stroke-dashoffset:0}}
@keyframes martuPinta{from{margin-top:0}to{margin-top:-1.6%}}
@keyframes cartelLlega{from{opacity:0;transform:translateY(14px) scale(.7)}to{opacity:1;transform:none}}
@keyframes asomaProximo{from{opacity:0}to{opacity:1}}
@media (prefers-reduced-motion:no-preference){
  .saga-map:not([hidden]) .world-pins{animation:arriveSigns .32s cubic-bezier(.18,.85,.3,1) both}
  .saga-stage:not([hidden]){animation:sagaOpen .22s ease-out both}
  @keyframes arriveSigns{from{transform:translateY(-9px)}to{transform:none}}
  @keyframes sagaOpen{from{opacity:.65}to{opacity:1}}
}
@media (prefers-reduced-motion:reduce){
  .saga-map:not(.es-campana) .map-pin:is(:hover,:active){transform:translate(-50%,-50%)}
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

export function pickSpotlightQuote(index = 0) {
  const i = Math.abs(Math.floor(index)) % SPOTLIGHT_QUOTES.length
  return SPOTLIGHT_QUOTES[i]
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
  let quoteIndex = 0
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
        <p>Se borran las estrellas y el mapa vuelve a la hoja en blanco.</p>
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
    paisaje = null
    mapLayer.classList.toggle('es-campana', !freeMode)
    if (freeMode) renderFreeMap()
    else renderCampaign()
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

  function renderCampaign() {
    const { cards, summary } = buildMapViewModel(session, availability, false)
    const pending = cards.filter((c) => !c.completed)
    const [current, next] = pending
    const done = cards.filter((c) => c.completed)
    const muted = audio.isMuted()
    // Sólo hay función cuando aparece algo nuevo: al empezar de cero o al terminar un capítulo.
    const where = current?.id || 'final'
    const isNew = ultimoVisto ? ultimoVisto !== where : !done.length
    const place = ({ pin }) => `style="left:${pin.x}%;top:${pin.y}%"`

    mapLayer.innerHTML = `
      <div class="world-stage">
        <div class="world-board">
          ${mapBg ? `<img class="world-art" src="${mapBg}" alt="" draggable="false">` : ''}
          <canvas class="world-paper" aria-hidden="true"></canvas>
          ${dibujarCamino(cards.filter((c) => c.completed || c === current).map((c) => c.id), isNew ? current?.id : null)}
          <img class="world-martu" src="${cast.pose('martu', 'dibuja')}" alt="" draggable="false">
          <div class="world-pins" role="group" aria-label="Capítulos del sábado">
            ${done.map((ch) => `
              <button type="button" class="map-pin is-done es-${ch.pin.lado}" data-chapter="${ch.id}" ${place(ch)}
                aria-label="Volver a jugar el capítulo ${ch.number}: ${ch.title}, ${ch.result.stars} de 3 estrellas">
                <span class="stop-index" aria-hidden="true">${ch.number}</span>
                <span class="stop-name" aria-hidden="true"><small>${ch.statusLabel}</small></span>
              </button>`).join('')}
            ${next ? `<span class="proximo" aria-hidden="true" style="left:${next.pin.x}%;top:${next.pin.y}%">?</span>` : ''}
            ${current ? `
              <button type="button" class="map-pin is-ready is-recommended es-${current.pin.lado}" data-chapter="${current.id}" ${place(current)}
                aria-label="Capítulo ${current.number}: ${current.title} (${current.time})">
                <span class="stop-index" aria-hidden="true">${current.number}</span>
                <span class="stop-name"><small>${current.time}</small>${current.title}</span>
              </button>` : ''}
          </div>
        </div>
      </div>

      <header class="map-top">
        <span class="map-stat" aria-label="${summary.totalStars} de ${summary.maxStars} estrellas">★ ${summary.totalStars}</span>
        <div class="map-meta">
          ${done.length ? '<button id="map-restart" class="map-toggle" type="button">Reiniciar</button>' : ''}
          <button id="map-mode" class="map-toggle" type="button">Ver todo</button>
          <button id="map-mute" class="map-icon-btn" type="button" aria-label="${muted ? 'Activar sonido' : 'Silenciar sonido'}" aria-pressed="${String(muted)}" title="Sonido (M)">${SONIDO}</button>
        </div>
      </header>

      <footer class="map-footer">
        <div class="map-cta-group">
          <button type="button" id="map-play-rec" class="saga-btn-primary">
            ${current
              ? `<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M5 2 18 10 5 18Z"/></svg>${done.length ? 'Seguir' : 'Empezar'}`
              : 'Sacar la foto de la familia'}
          </button>
        </div>
      </footer>`

    bindMapButtons()
    mapLayer.querySelector('#map-play-rec').onclick = () => (current ? launchChapter(current.id) : launchPostal())
    const restart = mapLayer.querySelector('#map-restart')
    if (restart) restart.onclick = showRestart

    const before = ultimoVisto === 'final' ? null : ultimoVisto
    paisaje = montarDescubrir(mapLayer, {
      pintados: cards.filter((c) => c.completed || (c === current && !isNew)).map((c) => c.id),
      actual: current?.id || null,
      antes: before,
      nuevo: isNew,
      reducido: prefersReducedMotion(),
    })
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

  function renderFreeMap() {
    const vm = buildMapViewModel(session, availability, true)
    const quote = pickSpotlightQuote(quoteIndex)
    const quotePerson = ELENCO[quote.id]
    const rec = vm.cards.find((c) => c.id === vm.recommendedId) || vm.cards[4]
    const muted = audio.isMuted()
    const bgStyle = mapBg ? `style="background-image:url('${mapBg}')"` : ''

    const focusId = mapLayer.contains(document.activeElement) ? document.activeElement.id : ''
    mapLayer.innerHTML = `
      <div class="world-ambient" ${bgStyle} aria-hidden="true"></div>
      <div class="world-stage">
        <div class="world-board">
          ${mapBg ? `<img class="world-art" src="${mapBg}" alt="Mapa ilustrado de Garincito">` : ''}
          ${dibujarCamino(vm.cards.map((c) => c.id))}
          <div class="world-fireflies" aria-hidden="true">
            <span></span><span></span><span></span><span></span><span></span>
          </div>
          <img class="world-martu" src="${cast.pose('martu', 'dibuja')}" alt="">
          <div class="world-pins" role="group" aria-label="Capítulos del sábado">
            ${vm.cards
              .map((ch) => {
                const suggested = ch.id === rec.id && ch.playable && !ch.completed
                const hint = ch.completed ? ch.statusLabel : !ch.modReady ? 'En breve' : !ch.playable ? 'Bloqueado' : ch.time
                const stateCls = ch.completed ? 'is-done' : ch.playable ? 'is-ready' : 'is-pending'
                return `
                <button
                  type="button"
                  class="map-pin es-${ch.pin.lado} ${stateCls}${suggested ? ' is-recommended' : ''}"
                  ${ch.modReady && !ch.playable ? 'disabled' : ''}
                  data-chapter="${ch.id}"
                  style="left:${ch.pin.x}%;top:${ch.pin.y}%"
                  aria-label="Capítulo ${ch.number}: ${ch.title} (${ch.time}) — ${ch.statusLabel}"
                >
                  <span class="stop-index" aria-hidden="true">${ch.number}</span>
                  <span class="stop-name"><small>${hint}</small>${ch.title}</span>
                </button>`
              })
              .join('')}
          </div>
        </div>
      </div>

      <header class="map-top">
        <div class="map-brand">
          <div class="map-title">Sábado <span>en Garincito</span></div>
          <div class="map-sub">Operación Asado</div>
        </div>
        <div class="map-meta">
          <span class="map-stat" aria-label="${vm.summary.totalStars} de ${vm.summary.maxStars} estrellas">★ ${vm.summary.totalStars}/${vm.summary.maxStars}</span>
          <span class="map-stat">${vm.summary.completedCount}/${vm.summary.totalChapters} listos</span>
          <button id="map-mode" class="map-toggle" type="button">De a uno</button>
          <button id="map-mute" class="map-icon-btn" type="button" aria-label="${muted ? 'Activar sonido' : 'Silenciar sonido'}" aria-pressed="${String(muted)}" title="Sonido (M)">
            ${SONIDO}
          </button>
        </div>
      </header>

      <footer class="map-footer">
        <button type="button" id="map-quote-btn" class="map-quote" title="Otra frase de la familia">
          <img src="${cast.portrait(quote.id)}" alt="${quotePerson?.name || ''}">
          <div><strong>${quotePerson?.name || ''}:</strong> <span>${quote.text}</span></div>
        </button>
        <div class="map-cta-group">
          <button type="button" id="map-play-rec" class="saga-btn-primary">
            <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M5 2 18 10 5 18Z"/></svg>${vm.summary.allCompleted ? 'Rejugar' : vm.summary.completedCount ? 'Seguir' : 'Empezar'} · Cap. ${rec.number}
          </button>
          <button type="button" id="map-postal" class="saga-btn-secondary">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 7h5l2-3h6l2 3h5v13H2z"/><circle cx="12" cy="13" r="4"/></svg>Postal
          </button>
        </div>
      </footer>`

    if (focusId) mapLayer.querySelector('#' + focusId)?.focus({ preventScroll: true })
    bindMapButtons()
    mapLayer.querySelector('#map-quote-btn').onclick = () => {
      audio.unlock()
      audio.mapClick()
      quoteIndex = (quoteIndex + 1) % SPOTLIGHT_QUOTES.length
      const next = pickSpotlightQuote(quoteIndex)
      const btn = mapLayer.querySelector('#map-quote-btn')
      const img = btn.querySelector('img')
      img.src = cast.portrait(next.id)
      img.alt = ELENCO[next.id].name
      btn.querySelector('strong').textContent = img.alt + ':'
      btn.querySelector('span').textContent = next.text
    }
    mapLayer.querySelector('#map-play-rec').onclick = () => launchChapter(rec.id)
    mapLayer.querySelector('#map-postal').onclick = () => launchPostal()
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
