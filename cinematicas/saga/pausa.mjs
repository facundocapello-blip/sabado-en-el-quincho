/**
 * La misma pausa para los capítulos 2D: botón, tarjeta, Escape, foco y sonido.
 * El capítulo conserva su reloj: mientras `activa` es true no avanza la partida.
 */
const ICONO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6v12M16 6v12" fill="none" stroke="currentColor" stroke-width="4.6" stroke-linecap="round"/></svg>'

const CSS = `
.pausa{position:absolute;inset:0;z-index:20;display:grid;place-items:center;padding:14px max(14px,env(safe-area-inset-right)) 14px max(14px,env(safe-area-inset-left));background:#10231cd1;backdrop-filter:blur(3px);font:900 clamp(14px,2.5vh,20px)/1.25 Nuni,sans-serif}
.pausa[hidden]{display:none}
.pausa-tarjeta{display:flex;align-items:center;gap:clamp(12px,2.6vw,28px);width:min(680px,100%);max-height:100%;overflow:auto;padding:clamp(14px,3vh,28px) clamp(16px,2.8vw,30px);border:4px solid #49281f;border-radius:24px;box-shadow:0 8px 0 #8d482a,0 18px 40px #0009;background:#fff4d2;color:#49281f}
.pausa-tarjeta img{flex:none;width:clamp(76px,22vh,150px);height:clamp(76px,22vh,150px);object-fit:contain}
.pausa-tarjeta>div{flex:1;min-width:0}
.pausa-tarjeta h2{margin:0;font:400 clamp(26px,6vh,42px)/1 Lilita,sans-serif;color:#803e26}
.pausa-tarjeta p{margin:.4em 0 0}
.pausa-acciones{display:flex;flex-wrap:wrap;gap:12px 10px;margin:clamp(12px,2.6vh,20px) 0 6px}
.pausa .pausa-acciones button{display:inline-flex;align-items:center;justify-content:center;width:auto;min-width:48px;min-height:50px;padding:0 1.05em;border:0;border-radius:14px;box-shadow:0 .2em #8d482a!important;background:#edd4a2;color:#49281f;font:400 1.05em/1 Lilita,sans-serif;white-space:nowrap;cursor:pointer}
.pausa .pausa-acciones button:first-child{background:linear-gradient(#ffe46b,#ffc933)}
.pausa .pausa-acciones button:focus-visible{outline:3.5px solid #1b694c;outline-offset:3px}
`

/**
 * @param root        raíz del capítulo; la tarjeta la cubre entera
 * @param claseBoton  clases del botón de la barra, para que combine con los del capítulo
 * @param enPartida   () => bool: solo se pausa jugando
 * @param alCambiar   al pausar y al seguir: soltar controles y olvidar el último cuadro
 * @param salir       vuelve al mapa; Escape también sale si `enTarjeta()` (presentación o resultado)
 */
export function createPausa({ root, audio, signal, claseBoton, retrato, ayuda, enPartida, enTarjeta, alCambiar, reiniciar, salir }) {
  const doc = root.ownerDocument
  const win = doc.defaultView
  let activa = false
  let detras = [] // lo que se apagó al pausar
  let quietas = [] // animaciones detenidas a mitad de camino
  let foco = null

  const sonido = (name, ...args) => {
    try { audio?.[name]?.(...args) } catch { /* el audio nunca rompe la partida */ }
  }
  function crear(tag, cls, text = '') {
    const n = doc.createElement(tag)
    n.className = cls
    if (text) n.textContent = text
    return n
  }
  function crearBoton(act, cls, text, fn) {
    const b = crear('button', cls, text)
    b.type = 'button'
    b.setAttribute('data-act', act)
    b.addEventListener('click', fn, { signal })
    return b
  }

  const boton = crearBoton('pausa', claseBoton, '', pausar)
  boton.innerHTML = ICONO
  boton.setAttribute('aria-label', 'Pausa')
  boton.setAttribute('title', 'Pausa (Esc)')
  boton.hidden = true

  const capa = crear('div', 'pausa')
  capa.setAttribute('role', 'dialog')
  capa.setAttribute('aria-modal', 'true')
  capa.setAttribute('aria-label', 'Pausa')
  capa.hidden = true
  const tarjeta = crear('div', 'pausa-tarjeta')
  const cara = crear('img', '')
  cara.alt = ''
  cara.src = retrato
  const texto = crear('div', '')
  const acciones = crear('div', 'pausa-acciones')
  const seguirBtn = crearBoton('seguir-pausa', '', 'Seguir', seguir)
  acciones.append(
    seguirBtn,
    crearBoton('reiniciar', '', 'Empezar de nuevo', () => { if (cerrar()) reiniciar() }),
    crearBoton('mapa', '', 'Mapa', () => { if (cerrar()) salir() }),
  )
  texto.append(crear('h2', '', 'Pausa'), crear('p', '', ayuda), acciones)
  tarjeta.append(cara, texto)
  capa.append(crear('style', '', CSS), tarjeta)
  root.append(capa)

  function pausar() {
    if (activa || !enPartida()) return
    activa = true
    alCambiar()
    sonido('suspend')
    quietas = (root.getAnimations?.({ subtree: true }) || []).filter((a) => a.playState === 'running')
    for (const a of quietas) a.pause()
    foco = doc.activeElement
    detras = [...root.children].filter((n) => n !== capa && !n.inert)
    for (const n of detras) n.inert = true
    capa.hidden = false
    seguirBtn.focus({ preventScroll: true })
  }
  function cerrar() {
    if (!activa) return false
    activa = false
    capa.hidden = true
    for (const n of detras) n.inert = false
    // Las que se cancelaron mientras tanto no reviven
    for (const a of quietas) if (a.playState === 'paused') a.play()
    detras = []
    quietas = []
    alCambiar()
    sonido('resume')
    return true
  }
  function seguir() {
    if (!cerrar()) return
    sonido('ui', true)
    // Si el foco vuelve al botón de pausa, el próximo Espacio pausaría de nuevo
    if (foco && foco !== boton && root.contains?.(foco)) foco.focus({ preventScroll: true })
    else doc.activeElement?.blur?.()
  }

  win.addEventListener?.('keydown', (e) => {
    if (e.code !== 'Escape' || e.repeat || e.metaKey || e.altKey || e.ctrlKey) return
    if (activa) seguir()
    else if (enPartida()) pausar()
    else if (enTarjeta()) salir()
  }, { signal })
  win.addEventListener?.('blur', pausar, { signal })
  // El mapa devuelve el sonido al volver a la pestaña; en pausa sigue cortado
  const seguirCallado = () => { if (activa) sonido('suspend') }
  win.addEventListener?.('pageshow', seguirCallado, { signal })
  doc.addEventListener?.('visibilitychange', () => {
    if (doc.hidden) pausar()
    else seguirCallado()
  }, { signal })

  return { boton, get activa() { return activa } }
}
