/**
 * Las cinemáticas que dibuja Martu: un video corto antes de cada capítulo.
 * Nunca traban la partida: si el video falta, no arranca o se corta, se entra directo al capítulo.
 * Duran de 16 a 21 s y se graban fuera del repo; acá va la versión liviana (960×540).
 */
const TITULOS = Object.freeze({
  cap1: 'Falta el carbón',
  cap2: 'Aplauso para el asador',
  cap3: 'Poner la mesa',
  cap4: 'Quilombo con las mellis',
  cap5: '¡A la mesa!',
  cap6: '¿Quién lava los platos?',
  cap7: 'Los crayones de Martu',
})
/** Sin avanzar este tiempo (ms), no se espera más al video. */
const PACIENCIA = 7000

const CSS = `
.cine{position:absolute;inset:0;z-index:5;overflow:hidden;background:#fffdf4;outline:0;touch-action:manipulation;user-select:none;-webkit-user-select:none}
.cine video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none}
.cine-aviso{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:max-content;max-width:80vw;color:#803e26;text-align:center;font:400 clamp(20px,5vh,34px)/1.15 Lilita,sans-serif;animation:cineAviso .3s .6s both}
.cine button{border:2px solid #49281f;border-radius:14px;background:#fff4d2;color:#49281f;font-family:Lilita,sans-serif;line-height:1;cursor:pointer;touch-action:manipulation}
.cine button:focus-visible{outline:3px solid #1b694c;outline-offset:3px}
.cine .cine-saltear{position:absolute;right:max(12px,env(safe-area-inset-right));top:max(10px,env(safe-area-inset-top));min-height:46px;padding:0 1.05em;font-size:18px;box-shadow:0 3px 0 #49281f55!important}
.cine .cine-ver{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);min-height:64px;padding:0 1.3em;background:#ffc933;font-size:clamp(22px,5vh,34px);box-shadow:0 4px 0 #8d482a!important}
.cine [hidden]{display:none!important}
@keyframes cineAviso{from{opacity:0}to{opacity:1}}
`

export const rutaCine = (chapterId) => new URL(`./cines/${chapterId}.mp4`, import.meta.url).href

/** Cada cinemática se ve una vez por sábado: la revancha y las vueltas entran directo. */
export function createCines() {
  const vistas = new Set()
  return {
    /** Muestra la del capítulo y llama a `seguir` al terminar. Devuelve null si no hay nada que mostrar. */
    antes(opciones) {
      if (!Object.hasOwn(TITULOS, opciones.chapterId) || vistas.has(opciones.chapterId)) return null
      vistas.add(opciones.chapterId)
      return mountCine(opciones)
    },
    olvidar: () => vistas.clear(),
  }
}

function mountCine({ container, chapterId, audio, seguir }) {
  const crear = (tag, clase, texto = '') => {
    const n = document.createElement(tag)
    n.className = clase
    n.textContent = texto
    return n
  }
  const root = crear('div', 'cine')
  root.tabIndex = -1
  root.setAttribute('role', 'region')
  root.setAttribute('aria-label', `Cinemática: ${TITULOS[chapterId]}`)
  const video = crear('video', '')
  video.setAttribute('playsinline', '')
  video.disablePictureInPicture = true
  video.disableRemotePlayback = true
  video.preload = 'auto'
  video.muted = audio.isMuted()
  const aviso = crear('div', 'cine-aviso', 'Martu está buscando los crayones…')
  const ver = crear('button', 'cine-ver', 'Tocá para ver')
  ver.type = 'button'
  ver.hidden = true
  const saltear = crear('button', 'cine-saltear', 'Saltear')
  saltear.type = 'button'
  root.append(crear('style', '', CSS), video, aviso, ver, saltear)

  const vertical = window.matchMedia('(orientation: portrait)')
  const controles = new AbortController()
  const { signal } = controles
  let vivo = true
  let avanzo = performance.now()

  // Con la pantalla parada el juego pide girar el celu: el video espera.
  const espera = () => document.hidden || vertical.matches || !ver.hidden

  function destroy() {
    if (!vivo) return
    vivo = false
    clearInterval(guardia)
    controles.abort()
    // Vaciarlo corta la descarga: en el celu no compite con la del capítulo.
    video.pause()
    video.removeAttribute('src')
    video.load()
    root.remove()
  }
  function terminar() {
    if (!vivo) return
    destroy()
    seguir()
  }
  function correr() {
    if (!vivo) return
    avanzo = performance.now()
    if (espera()) return void video.pause()
    video.play()?.catch((e) => {
      if (!vivo) return
      // El navegador exige otro toque para el sonido
      if (e.name === 'NotAllowedError') {
        ver.hidden = false
        aviso.hidden = true
      } else if (e.name !== 'AbortError') terminar()
    })
  }
  const guardia = setInterval(() => {
    if (espera()) avanzo = performance.now()
    else if (performance.now() - avanzo > PACIENCIA) terminar()
  }, 500)

  video.addEventListener('timeupdate', () => {
    avanzo = performance.now()
    if (video.currentTime > 0) aviso.hidden = true
  }, { signal })
  video.addEventListener('ended', terminar, { signal })
  video.addEventListener('error', terminar, { signal })
  saltear.addEventListener('click', () => {
    audio.ui(true)
    terminar()
  }, { signal })
  ver.addEventListener('click', () => {
    ver.hidden = true
    correr()
  }, { signal })
  document.addEventListener('visibilitychange', correr, { signal })
  vertical.addEventListener?.('change', correr, { signal })
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.altKey || e.ctrlKey) return
    if (e.code === 'KeyM' && !e.repeat) {
      audio.toggleMute()
      video.muted = audio.isMuted()
    }
    const enBoton = e.target === ver && e.code !== 'Escape'
    if (enBoton || !['Escape', 'Space', 'Enter'].includes(e.code)) return
    // Que la misma tecla no apriete también el «¡Jugar!» que aparece después.
    e.preventDefault()
    e.stopImmediatePropagation()
    if (!e.repeat) terminar()
  }, { signal, capture: true })

  // El video trae su propia música: la del juego vuelve al entrar al capítulo.
  audio.ambience('')
  container.replaceChildren(root)
  root.focus({ preventScroll: true })
  video.src = rutaCine(chapterId)
  correr()
  return { destroy }
}
