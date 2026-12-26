import { calentar } from './calentar.mjs'
import {
  CHAPTERS,
  POSTAL_MODULE_PATH,
  createSession,
  loadChapterModule,
  runChapterMount,
  prefersReducedMotion,
} from './contrato.mjs'
import { createFeel, getFeelSettings, setFeelSettings, installPressFeel } from './feel.mjs'
import { ELENCO, createCastHelper } from './elenco.mjs'
import { getBackdrop } from './fondos.mjs'
import { mountCine } from './cine.mjs'
import { ESCENAS } from './cine-guion.mjs'
import { precargarCine } from './cine-video.mjs'
import { createAudio } from '../audio.mjs'

/**
 * Coordenadas porcentuales sobre el lienzo 16:9 de `mapa-overworld.webp`,
 * alineadas con cada diorama miniatura (y manteniendo libre la esquina inferior derecha).
 */
export const MAP_PINS = Object.freeze({
  cap1: Object.freeze({ x: 19, y: 40 }),
  cap2: Object.freeze({ x: 48.5, y: 35 }),
  cap3: Object.freeze({ x: 78, y: 40 }),
  cap4: Object.freeze({ x: 19, y: 75 }),
  cap5: Object.freeze({ x: 50, y: 75 }),
  cap6: Object.freeze({ x: 81, y: 75 }),
  cap7: Object.freeze({ x: 67, y: 57.5 }),
})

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
.saga-map .map-toggle[aria-pressed=true]{background:#fff4d2}
.saga-map .map-toggle[aria-pressed=false]{background:var(--forest);color:var(--paper)}
.saga-map .map-pin{
  --seal:clamp(32px,5cqw,60px);--label:clamp(13px,1.54cqw,22px);
  width:max-content;max-width:29cqw;min-height:44px;flex-direction:row;gap:0;isolation:isolate;
  padding:0;line-height:1;box-shadow:none!important;touch-action:manipulation;
  filter:drop-shadow(0 3px 0 #0009) drop-shadow(0 4px 3px #0004)
}
.saga-map .stop-index{
  display:grid;place-items:center;flex:none;z-index:1;
  width:var(--seal);height:var(--seal);margin-right:calc(var(--seal) * -.23);
  border-radius:50%;border:3px solid var(--ink);background:var(--forest);color:var(--paper);
  box-shadow:inset 0 0 0 2px var(--paper);font:400 calc(var(--seal) * .55)/1 Lilita,sans-serif
}
.saga-map .stop-name{
  display:grid;gap:2px;align-content:center;text-align:left;
  border:2px solid var(--ink);border-radius:7px 14px 14px 7px;background:var(--paper);
  min-height:calc(var(--seal) * .85);padding:.31em .62em .34em calc(var(--seal) * .37);
  font:400 var(--label)/1.02 Lilita,sans-serif;text-wrap:balance
}
.saga-map .stop-name small{font:900 max(12px,.68em)/1 Nuni,sans-serif;color:#784225}
.saga-map .is-recommended .stop-index{background:var(--gold);color:var(--ink)}
.saga-map .is-recommended .stop-name{background:var(--gold)}
.saga-map .is-recommended .stop-name small{color:#552f1e}
.saga-map .is-done .stop-name small{color:var(--forest)}
.saga-map .world-martu{position:absolute;left:64%;bottom:47%;height:15.5%;width:auto;transform:translateX(-50%);filter:drop-shadow(0 3px 2px #1b2b0f88);pointer-events:none}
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
  .saga-map .map-pin{--label:clamp(12px,1.85cqw,13px);--seal:30px;max-width:33cqw}
  .saga-map .map-footer{justify-content:flex-start}
  .saga-map .map-cta-group button{font-size:14px}
}
@media (prefers-reduced-motion:no-preference){
  .saga-map:not([hidden]) .world-pins{animation:arriveSigns .32s cubic-bezier(.18,.85,.3,1) both}
  .saga-stage:not([hidden]){animation:sagaOpen .22s ease-out both}
  @keyframes arriveSigns{from{transform:translateY(-9px)}to{transform:none}}
  @keyframes sagaOpen{from{opacity:.65}to{opacity:1}}
}
@media (prefers-reduced-motion:reduce){
  .saga-map .map-pin:is(:hover,:active){transform:translate(-50%,-50%)}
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
  const session = createSession()
  const audio = createAudio()
  const cast = createCastHelper()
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

  let freeMode = true
  let quoteIndex = 0
  let activeHandle = null
  let activeChapterId = null
  // Cada cinemática se ve una vez por sábado, la primera vez que se entra al capítulo.
  const cinesVistas = new Set()

  const { availability, cache } = await probeAvailableModules(importer)
  const listeners = new AbortController()
  const { signal } = listeners
  // Todos los botones de la saga (mapa y capítulos) se hunden y rebotan al tocarlos.
  const reduceMotion = prefersReducedMotion()
  const uninstallPress = installPressFeel(shell, { win: window, reduce: reduceMotion })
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

  // Ajustes de efectos (en memoria de sesión): temblor, destellos y vibración.
  // Cada opción se muestra en vivo sobre la tarjeta al elegirla.
  function showFeelSettings() {
    audio.unlock()
    audio.mapClick()
    const canVibrate = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'
    const current = getFeelSettings()
    const value = (group) => String(current[group])
    const opt = (group, val, label) =>
      `<button type="button" class="feel-opt" data-group="${group}" data-value="${val}" aria-pressed="${String(value(group) === val)}"${group === 'shake' && reduceMotion ? ' disabled' : ''}>${label}</button>`
    dialogLayer.innerHTML = `
      <div class="saga-card-modal feel-modal" role="dialog" aria-modal="true" aria-labelledby="feel-title">
        <h2 id="feel-title">Efectos</h2>
        <p class="saga-note">${reduceMotion ? 'Tu equipo pide menos movimiento: el temblor queda apagado.' : 'Valen para todo el sábado. Probá cada uno al tocarlo.'}</p>
        <div class="feel-row" role="group" aria-labelledby="feel-shake"><span id="feel-shake">Temblor</span><div>${opt('shake', '1', 'Fuerte')}${opt('shake', '0.5', 'Suave')}${opt('shake', '0', 'Nada')}</div></div>
        <div class="feel-row" role="group" aria-labelledby="feel-flash"><span id="feel-flash">Destellos</span><div>${opt('flash', 'full', 'Normales')}${opt('flash', 'soft', 'Suaves')}</div></div>
        ${canVibrate ? `<div class="feel-row" role="group" aria-labelledby="feel-buzz"><span id="feel-buzz">Vibración</span><div>${opt('haptics', 'true', 'Sí')}${opt('haptics', 'false', 'No')}</div></div>` : ''}
        <div class="saga-modal-actions"><button class="saga-btn-primary" id="feel-close">¡Listo!</button></div>
      </div>`
    dialogLayer.hidden = false
    const card = dialogLayer.querySelector('.feel-modal')
    const demo = createFeel({ win: window, shakeTarget: card, flashHost: card, reduce: reduceMotion })
    let demoFrame = 0
    let demoLast = 0
    const demoTick = (ts) => {
      demo.update(demoLast ? (ts - demoLast) / 1000 : 0.016)
      demoLast = ts
      demoFrame = demo.trauma > 0 && !dialogLayer.hidden ? requestAnimationFrame(demoTick) : 0
      if (!demoFrame) demo.reset()
    }
    for (const b of dialogLayer.querySelectorAll('.feel-opt')) {
      b.onclick = () => {
        const { group } = b.dataset
        const raw = b.dataset.value
        const next = setFeelSettings({ [group]: group === 'shake' ? Number(raw) : group === 'haptics' ? raw === 'true' : raw })
        current[group] = next[group]
        for (const other of dialogLayer.querySelectorAll(`.feel-opt[data-group="${group}"]`)) {
          other.setAttribute('aria-pressed', String(other === b))
        }
        audio.ui(true)
        if (group === 'shake') demo.addTrauma(0.75)
        else if (group === 'flash') demo.flash(0.3)
        else if (next.haptics) demo.haptic('medium')
        if (!demoFrame) { demoLast = 0; demoFrame = requestAnimationFrame(demoTick) }
      }
    }
    const close = () => {
      cancelAnimationFrame(demoFrame)
      demo.destroy()
      audio.ui(false)
      closeDialog()
      mapLayer.querySelector('#map-feel')?.focus({ preventScroll: true })
    }
    dialogLayer.querySelector('#feel-close').onclick = close
    dialogLayer.querySelector('.feel-opt[aria-pressed="true"]:not(:disabled)')?.focus({ preventScroll: true })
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

  /** E7: en Campaña la foto se saca con el sábado completo. */
  function showPostalGate(missing) {
    const postalBg = getBackdrop('postal')
    dialogLayer.innerHTML = `
      <div class="saga-card-modal ${postalBg ? 'has-stage-preview' : ''}" role="dialog" aria-modal="true">
        ${
          postalBg
            ? `<div class="saga-preview-banner" style="background-image:url('${postalBg}')">
                <span class="saga-pill">16:30 · Postal Final del Sábado</span>
              </div>`
            : `<span class="saga-pill">16:30 · Postal Final del Sábado</span>`
        }
        <h2>La foto espera</h2>
        <p>${missing === 1 ? 'Te falta 1 capítulo' : `Te faltan ${missing} capítulos`} para sacar la postal del sábado.</p>
        <div class="saga-modal-actions">
          <button class="saga-btn-primary" id="gate-close">¡Entendido!</button>
        </div>
      </div>`
    dialogLayer.hidden = false
    dialogLayer.querySelector('#gate-close').onclick = () => {
      audio.ui(false)
      closeDialog()
    }
  }

  function exitActiveStage() {
    dejarDeCalentar?.()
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
    mapLayer.querySelector(selector)?.focus({ preventScroll: true })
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

    // Un capítulo todavía sin escena entra directo
    if (!ESCENAS[chapterId] || cinesVistas.has(chapterId)) {
      openChapter(chapterId, mod)
      return
    }
    // La escena tiene voces: la música espera a que termine.
    audio.ambience('cine')
    cinesVistas.add(chapterId)
    activeHandle = mountCine({
      container: stageLayer,
      chapterId,
      audio,
      cast,
      onDone: () => openChapter(chapterId, mod),
    })
  }

  let dejarDeCalentar = null
  function openChapter(chapterId, mod) {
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
    if (chapterId !== 'cap5') dejarDeCalentar = calentar(stageLayer) // el 3D entra directo a jugar
  }

  function launchPostal() {
    audio.unlock()
    audio.mapClick()
    if (activeHandle) return
    const { completedCount, totalChapters } = session.summary()
    if (!freeMode && completedCount < totalChapters) {
      showPostalGate(totalChapters - completedCount)
      return
    }
    const postalMod = cache.get('postal')
    if (postalMod && typeof postalMod.mountPostal === 'function') {
      closeDialog()
      if (activeHandle) activeHandle.destroy()
      activeChapterId = 'postal'
      audio.ambience('postal')
      mapLayer.hidden = true
      stageLayer.hidden = false
      const handle = postalMod.mountPostal({
        container: stageLayer,
        audio,
        cast,
        summary: session.summary(),
        onReplay() {
          session.reset()
          cinesVistas.clear()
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

  // La escena del capítulo que sigue se baja mientras se mira el mapa.
  let precarga = 0
  function precargarSiguiente(id) {
    clearTimeout(precarga)
    if (!id || cinesVistas.has(id) || prefersReducedMotion()) return
    precarga = setTimeout(() => { if (!activeHandle) precargarCine(id)?.catch(() => {}) }, 1200)
  }

  function renderMap() {
    const vm = buildMapViewModel(session, availability, freeMode)
    precargarSiguiente(vm.recommendedId)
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
                  class="map-pin ${stateCls}${suggested ? ' is-recommended' : ''}"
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
          <button id="map-mode" class="map-toggle" type="button" aria-pressed="${String(freeMode)}" title="Cambiar entre campaña y modo libre">
            ${freeMode ? 'Modo libre' : 'Campaña'}
          </button>
          <button id="map-feel" class="map-icon-btn" type="button" aria-label="Efectos: temblor, destellos y vibración" title="Efectos">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.3"/><circle cx="9" cy="17" r="2.3"/></svg>
          </button>
          <button id="map-mute" class="map-icon-btn" type="button" aria-label="${muted ? 'Activar sonido' : 'Silenciar sonido'}" aria-pressed="${String(muted)}" title="Sonido (M)">
            <svg viewBox="0 0 24 24"><path d="M4 9.5h4.2L13.5 5v14l-5.3-4.5H4Z" fill="currentColor"/><path class="on" d="M16.6 8.4a5.3 5.3 0 0 1 0 7.2M19.1 5.9a8.8 8.8 0 0 1 0 12.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path class="off" d="M16.5 9.2 21.5 14.8M21.5 9.2 16.5 14.8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>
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
    mapLayer.querySelector('#map-mode').onclick = () => {
      audio.unlock()
      audio.mapClick()
      freeMode = !freeMode
      renderMap()
    }
    mapLayer.querySelector('#map-feel').onclick = showFeelSettings
    mapLayer.querySelector('#map-mute').onclick = () => {
      audio.toggleMute()
      syncMute()
    }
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
      uninstallPress()
      activeHandle?.destroy()
      audio.destroy()
      shell.remove()
    },
  }
}

if (typeof document !== 'undefined' && document.getElementById('app')) {
  bootSaga()
}
