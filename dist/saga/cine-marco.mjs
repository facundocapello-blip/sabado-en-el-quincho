/** Lo que comparten las cinemáticas dibujadas y las de video: cuadro 16:9, «Saltear», teclado y final. */
import { getBackdrop } from './fondos.mjs'

const CSS = `
.cine{position:absolute;inset:0;overflow:hidden;background:#1d1511;cursor:pointer;touch-action:manipulation;user-select:none;-webkit-user-select:none;outline:0}
.cine-aire{position:absolute;inset:-30px;background:center/cover;filter:blur(18px) brightness(.6)}
.cine-cuadro{position:absolute;left:50%;top:50%;width:min(100vw,177.778vh);height:min(100vh,56.25vw);transform:translate(-50%,-50%);overflow:hidden;container-type:size}
.cine-mundo,.cine-fondo{position:absolute;inset:0;width:100%;height:100%}
.cine-actor{position:absolute;left:0;top:0;width:auto;max-width:none;transform-origin:50% 100%;will-change:transform;pointer-events:none}
.cine-actor.centro{transform-origin:50% 50%}
img.cine-actor{filter:drop-shadow(0 5px 7px #2b140a66)}
.cine-sombra{aspect-ratio:3.4;background:radial-gradient(closest-side,#2b140a85,#2b140a00)}
.cine-frio{aspect-ratio:6.2;background:radial-gradient(closest-side,#17120ff2 55%,#17120f00)}
.cine-humo{aspect-ratio:1;border-radius:50%;background:radial-gradient(closest-side,#efe6d9 45%,#e6dccfdd 68%,#e6dccf00)}
.cine-cartel{display:grid;place-items:center;white-space:nowrap;color:#fff4d2;background:#b3261e;border:.07em solid #fff4d2;border-radius:.22em;padding:0 .3em;box-shadow:0 .08em 0 #49281f;font-family:Lilita,sans-serif;line-height:1}
.cine-globo{position:absolute;transform:translate(-50%,0);width:max-content;max-width:40cqw;background:#fff4d2;color:#49281f;border:3px solid #49281f;border-radius:16px;padding:.4em .75em .5em;font:400 clamp(16px,3cqw,36px)/1.12 Lilita,sans-serif;text-align:center;text-wrap:balance;box-shadow:0 4px 0 #49281f55;pointer-events:none}
.cine-globo[hidden]{display:none}
.cine-globo b{display:block;font:900 max(12px,.5em)/1.3 Nuni,sans-serif;color:#9a4a22}
.cine-globo::after{content:"";position:absolute;left:50%;bottom:-13px;width:20px;height:20px;background:inherit;border:solid #49281f;border-width:0 3px 3px 0;transform:translateX(-50%) rotate(45deg)}
.cine-globo.off{transform:none;left:26px!important}
.cine-globo.off::after{left:-13px;bottom:auto;top:50%;border-width:0 0 3px 3px;transform:translateY(-50%) rotate(45deg)}
.cine-video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .15s}
.cine-video.va{opacity:1}
.cine-letra{position:absolute;left:50%;bottom:4%;transform:translateX(-50%);width:max-content;max-width:84cqw;background:#fff4d2;color:#49281f;border:3px solid #49281f;border-radius:16px;padding:.3em .8em .42em;font:400 clamp(16px,3cqw,34px)/1.12 Lilita,sans-serif;text-align:center;text-wrap:balance;pointer-events:none}
.cine-letra[hidden]{display:none}
.cine-letra b{margin-right:.5em;font:900 max(12px,.62em)/1.3 Nuni,sans-serif;color:#9a4a22}
.cine-saltear{position:absolute;right:max(12px,env(safe-area-inset-right));top:max(10px,env(safe-area-inset-top));min-height:44px;padding:0 1em;border:2px solid #49281f;border-radius:12px;background:#fff4d2;color:#49281f;font:400 17px/1 Lilita,sans-serif;cursor:pointer;box-shadow:none!important}
.cine-saltear:focus-visible{outline:3px solid #fff;outline-offset:3px}
.cine-leido{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
@media (prefers-reduced-motion:no-preference){
  .cine-globo.nuevo{animation:cineGlobo .2s cubic-bezier(.2,1.5,.5,1)}
  @keyframes cineGlobo{from{scale:.6;opacity:0}}
}
`

export const NOMBRES = { mami: 'Luisa', mellis: 'Ema y Valen' }

export const crear = (tag, clase, padre) => {
  const n = document.createElement(tag)
  n.className = clase
  padre?.append(n)
  return n
}

/** `alSoltar` corre una sola vez, al terminar, saltear o destruir. */
export function armarMarco({ container, titulo, fondo, audio, onDone, alSoltar }) {
  const root = crear('div', 'cine')
  root.tabIndex = -1
  root.setAttribute('role', 'region')
  root.setAttribute('aria-label', `Escena: ${titulo}`)
  crear('style', '', root).textContent = CSS
  crear('div', 'cine-aire', root).style.backgroundImage = `url('${getBackdrop(fondo)}')`
  const marco = crear('div', 'cine-cuadro', root)
  const leido = crear('div', 'cine-leido', root)
  leido.setAttribute('aria-live', 'polite')
  const saltear = crear('button', 'cine-saltear', root)
  saltear.type = 'button'
  saltear.textContent = 'Saltear'
  const controles = new AbortController()
  const { signal } = controles

  function destroy() {
    if (signal.aborted) return
    controles.abort()
    alSoltar?.()
    root.remove()
  }
  function terminar() {
    if (signal.aborted) return
    destroy()
    onDone?.()
  }

  root.addEventListener('click', () => {
    audio.ui(true)
    terminar()
  }, { signal })
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.altKey || e.ctrlKey) return
    if (e.code === 'KeyM' && !e.repeat) audio.toggleMute()
    if (!['Escape', 'Space', 'Enter'].includes(e.code)) return
    // Que la misma tecla no apriete también el «¡Jugar!» que aparece después.
    e.preventDefault()
    e.stopImmediatePropagation()
    if (!e.repeat) terminar()
  }, { signal, capture: true })
  return { root, marco, leido, signal, destroy, terminar }
}
