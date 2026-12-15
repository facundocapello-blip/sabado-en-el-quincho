import {
  CHAPTERS,
  POSTAL_MODULE_PATH,
  createSession,
  loadChapterModule,
  runChapterMount,
} from './contrato.mjs'
import { ELENCO, createCastHelper } from './elenco.mjs'
import { getBackdrop } from './fondos.mjs'
import { createAudio } from '../audio.mjs'

/**
 * Coordenadas porcentuales sobre el lienzo 16:9 de `mapa-overworld.webp`,
 * alineadas con cada diorama miniatura (y manteniendo libre la esquina inferior derecha).
 */
export const MAP_PINS = Object.freeze({
  cap1: Object.freeze({ x: 21, y: 34 }),
  cap2: Object.freeze({ x: 48, y: 29 }),
  cap3: Object.freeze({ x: 78, y: 33 }),
  cap4: Object.freeze({ x: 18, y: 71 }),
  cap5: Object.freeze({ x: 50, y: 67 }),
  cap6: Object.freeze({ x: 80, y: 64 }),
})

const SPOTLIGHT_QUOTES = Object.freeze([
  { id: 'zelois', text: '«¿Comiste, Luisa? ¿Comiste, Luisa?»' },
  { id: 'kichi', text: '«¡Mami! ¡No les des carne a las mellis que no pueden!»' },
  { id: 'lale', text: '«El fuego se hace con paciencia. ¡Aplauso para el asador!»' },
  { id: 'cepi', text: '«Tranquilos, yo paso a comprar el carbón y resuelvo todo.»' },
  { id: 'ema', text: '«¡Hay que compartir!» → *mira al techo y da un beso*' },
  { id: 'facu', text: '«¡Paso libre que sale la tabla del quincho!»' },
])

const PENDING_VIGNETTES = Object.freeze({
  cap1: {
    speaker: 'cepi',
    pose: 'talk',
    line: '«Tranquilos, yo paso a comprar carbón, hielo y pan. ¡En breve se habilita mi capítulo!»',
    tag: 'Paquete W4 · Escenario AAA listo',
  },
  cap2: {
    speaker: 'lale',
    pose: 'talk',
    line: '«Ya estoy prendiendo las brasas para los 4 cortes a punto. ¡Astra está armando la parrilla!»',
    tag: 'Paquete W3 · En producción',
  },
  cap3: {
    speaker: 'zelois',
    pose: 'talk',
    line: '«¿Comiste, Luisa? ¿Comiste, Luisa? Ya tenemos el mantel a cuadros listo para poner la mesa.»',
    tag: 'Paquete W4 · Escenario AAA listo',
  },
  cap4: {
    speaker: 'kichi',
    pose: 'action',
    line: '«¡Mami, no les des carne a las mellis! Opus está armando el quilombo de las sillitas y el beso al techo.»',
    tag: 'Paquete W2 · En producción',
  },
  cap6: {
    speaker: 'cepi',
    pose: 'celebrate',
    line: '«Después de comer liquidamos la bacha entre todos y sacamos la Postal Final del sábado.»',
    tag: 'Paquete W5 · Escenario AAA listo',
  },
})

/**
 * Función pura (testeable en Node) que arma el modelo visual de las 6 estaciones del Mapa.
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
 * Monta el shell AAA de «Sábado en el quincho · Operación Asado».
 */
export async function bootSaga({ root = document.getElementById('app') } = {}) {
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

  shell.append(mapLayer, stageLayer, dialogLayer)
  root.replaceChildren(shell)

  let freeMode = true
  let quoteIndex = 0
  let activeHandle = null
  let activeChapterId = null

  const { availability, cache } = await probeAvailableModules()

  function closeDialog() {
    dialogLayer.hidden = true
    dialogLayer.replaceChildren()
  }

  function showVignette(ch) {
    const v = PENDING_VIGNETTES[ch.id] || {
      speaker: ch.leadId,
      pose: 'talk',
      line: ELENCO[ch.leadId]?.lines?.signature || ch.subtitle,
      tag: 'En taller',
    }
    const person = ELENCO[v.speaker] || ELENCO[ch.leadId]
    const sceneBg = getBackdrop(ch.id)
    dialogLayer.innerHTML = `
      <div class="saga-card-modal ${sceneBg ? 'has-stage-preview' : ''}" role="dialog" aria-modal="true">
        ${
          sceneBg
            ? `<div class="saga-preview-banner" style="background-image:url('${sceneBg}')">
                <span class="saga-pill">${ch.time} · Cap. ${ch.number} · ${v.tag}</span>
              </div>`
            : `<span class="saga-pill">${ch.time} · Cap. ${ch.number} · ${v.tag}</span>`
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
                `<figure><img src="${cast.portrait(id)}" alt="${ELENCO[id].name}"><figcaption>${ELENCO[id].name}</figcaption></figure>`,
            )
            .join('')}
        </div>
        <p class="saga-note">Cuando se integre W5, acá se genera la postal descargable con todas las medallas del sábado.</p>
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

  function exitActiveStage() {
    if (activeHandle) {
      activeHandle.destroy()
      activeHandle = null
    }
    activeChapterId = null
    stageLayer.hidden = true
    mapLayer.hidden = false
    renderMap()
  }

  async function launchChapter(chapterId) {
    audio.unlock()
    const meta = CHAPTERS.find((c) => c.id === chapterId)
    if (!meta) return
    if (!availability[chapterId]) {
      audio.ui(true)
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

    audio.ui(true)
    closeDialog()
    if (activeHandle) activeHandle.destroy()
    activeChapterId = chapterId
    mapLayer.hidden = true
    stageLayer.hidden = false

    activeHandle = runChapterMount(mod, {
      chapterId,
      container: stageLayer,
      audio,
      cast,
      context: session.getContext(),
      onFinish(result) {
        session.recordFinish(chapterId, result)
        exitActiveStage()
      },
      onExit() {
        exitActiveStage()
      },
    })
  }

  function launchPostal() {
    audio.unlock()
    audio.ui(true)
    const postalMod = cache.get('postal')
    if (postalMod && typeof postalMod.mountPostal === 'function') {
      closeDialog()
      if (activeHandle) activeHandle.destroy()
      mapLayer.hidden = true
      stageLayer.hidden = false
      const handle = postalMod.mountPostal({
        container: stageLayer,
        audio,
        cast,
        summary: session.summary(),
        onReplay() {
          session.reset()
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

  function renderMap() {
    const vm = buildMapViewModel(session, availability, freeMode)
    const quote = pickSpotlightQuote(quoteIndex)
    const quotePerson = ELENCO[quote.id]
    const rec = vm.cards.find((c) => c.id === vm.recommendedId) || vm.cards[4]
    const muted = audio.isMuted()
    const bgStyle = mapBg ? `style="background-image:url('${mapBg}')"` : ''

    mapLayer.innerHTML = `
      <div class="world-ambient" ${bgStyle} aria-hidden="true"></div>
      <div class="world-stage">
        <div class="world-board">
          ${mapBg ? `<img class="world-art" src="${mapBg}" alt="Mapa ilustrado del quincho">` : ''}
          <div class="world-fireflies" aria-hidden="true">
            <span></span><span></span><span></span><span></span><span></span>
          </div>
          <div class="world-pins" role="list">
            ${vm.cards
              .map((ch) => {
                const lead = ELENCO[ch.leadId]
                const stateCls = ch.completed ? 'is-done' : ch.playable ? 'is-ready' : 'is-pending'
                return `
                <button
                  type="button"
                  role="listitem"
                  class="map-pin ${stateCls}"
                  data-chapter="${ch.id}"
                  style="left:${ch.pin.x}%;top:${ch.pin.y}%;--accent:${lead?.color || '#d97742'}"
                  aria-label="Capítulo ${ch.number}: ${ch.title} (${ch.time}) — ${ch.statusLabel}"
                >
                  <span class="pin-ring" aria-hidden="true"></span>
                  <span class="pin-medallion">
                    <img src="${cast.portrait(ch.leadId)}" alt="${lead?.name || ''}">
                    <span class="pin-mode">${ch.mode.toUpperCase()}</span>
                  </span>
                  <span class="pin-label">
                    <span class="pin-time">${ch.time} · Cap. ${ch.number}</span>
                    <strong>${ch.title}</strong>
                    <span class="pin-status">${ch.statusLabel}</span>
                  </span>
                </button>`
              })
              .join('')}
          </div>
        </div>
      </div>

      <header class="map-top">
        <div class="map-brand">
          <div class="map-title">Sábado <span>en el quincho</span></div>
          <div class="map-sub">Operación Asado · 10:30 → 16:30</div>
        </div>
        <div class="map-meta">
          <span class="map-stat" aria-label="Estrellas acumuladas">★ ${vm.summary.totalStars}/${vm.summary.maxStars}</span>
          <span class="map-stat">${vm.summary.completedCount}/${vm.summary.totalChapters} listos</span>
          <button id="map-mode" class="map-toggle" type="button" aria-pressed="${String(freeMode)}" title="Cambiar entre campaña y modo libre">
            ${freeMode ? 'Modo libre' : 'Campaña'}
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
            ▶ Jugar Cap. ${rec.number} · ${rec.title}
          </button>
          <button type="button" id="map-postal" class="saga-btn-secondary">
            16:30 · Postal
          </button>
        </div>
      </footer>`

    mapLayer.querySelector('#map-mode').onclick = () => {
      audio.unlock()
      audio.ui(true)
      freeMode = !freeMode
      renderMap()
    }
    mapLayer.querySelector('#map-mute').onclick = () => {
      audio.toggleMute()
      renderMap()
    }
    mapLayer.querySelector('#map-quote-btn').onclick = () => {
      audio.unlock()
      audio.ui(true)
      quoteIndex = (quoteIndex + 1) % SPOTLIGHT_QUOTES.length
      renderMap()
    }
    mapLayer.querySelector('#map-play-rec').onclick = () => launchChapter(rec.id)
    mapLayer.querySelector('#map-postal').onclick = () => launchPostal()

    for (const pin of mapLayer.querySelectorAll('[data-chapter]')) {
      pin.onclick = () => launchChapter(pin.dataset.chapter)
    }
  }

  window.addEventListener('keydown', (e) => {
    if (activeChapterId || e.metaKey || e.altKey || e.ctrlKey) return
    if (e.code === 'KeyM' && !e.repeat) {
      audio.toggleMute()
      renderMap()
    }
    if (e.code === 'Escape' && !dialogLayer.hidden) {
      audio.ui(false)
      closeDialog()
    }
  })

  renderMap()
  return { session, launchChapter, exitActiveStage, renderMap }
}

if (typeof document !== 'undefined' && document.getElementById('app')) {
  bootSaga()
}
