/**
 * Portada «La mesa larga»: toda la familia alrededor de la mesa, en la galería de Garincito, con el título de lamparitas.
 * Tapa el mapa mientras carga; «Jugar» la levanta. Con `?mapa` en la dirección se entra directo al mapa.
 * El fondo, la mesa y los lugares salen de arte/garincito/portada.py y arte/portada.py: si cambia uno, van los tres.
 * Medidas en centésimas del alto de la escena: x (0 = centro), y del pie, alto y desfase del movimiento.
 */
const DETRAS = [
  ['kichi', -29.6, 9.5, 64.9, -1.6], ['facu', 55.1, 7.3, 59.7, -1.2], ['cepi', -61.9, 6.2, 60.2, 0],
  ['lale', -43.4, 5.2, 61.8, -1], ['mery', 36.1, 5.2, 59.0, -0.2], ['luisa', 15.6, 4.5, 59.2, -1.4],
  ['zelois', -18.5, 4.5, 61.3, -0.5], ['martu', 0.7, 18.3, 38.8, 0], ['lois', 26.9, 23.1, 19.4, -1],
]
const ADELANTE = [
  ['ema', -68.1, -5.3, 45.4, -0.6], ['valen', 68.1, -5.3, 45.6, -2],
]

const CSS = `
.portada{position:fixed;inset:0;z-index:60;overflow:hidden;container-type:size;background:#1d0f0c;transition:opacity .45s ease-in;user-select:none;-webkit-user-select:none}
.portada *{position:absolute}
.portada.se-va{opacity:0;pointer-events:none}
.portada .cuadro{inset:0;opacity:0;transition:opacity .5s ease-out}
.portada.lista .cuadro{opacity:1}
.portada .relleno{inset:-4%;width:108%;height:108%;object-fit:cover;filter:blur(18px) brightness(.55)}
.portada .fondo{left:0;bottom:0;width:calc(216.67*var(--u));height:calc(135*var(--u));max-width:none;translate:-50% 0}
.portada .escena{--u:min(1cqh,.5618cqw);left:50%;bottom:0;width:0;height:calc(100*var(--u))}
.portada .persona{left:calc(var(--x)*var(--u));bottom:calc(var(--y)*var(--u));height:calc(var(--h)*var(--u));width:auto;max-width:none;translate:-50% 0;transform-origin:50% 100%}
.portada .persona{animation:portadaVive 3.4s ease-in-out var(--d) infinite alternate}
.portada .martu{animation:portadaSalta 1.15s cubic-bezier(.3,.1,.5,1) infinite alternate}
.portada .mesa{left:calc(0.5*var(--u));bottom:calc(0.0*var(--u));height:calc(41.2*var(--u));width:auto;max-width:none;translate:-50% 0}
.portada h1{left:0;top:calc(1.6*var(--u));width:calc(50*var(--u));aspect-ratio:796/388;margin:0;translate:-50% 0}
.portada h1 img{inset:0;width:100%;height:auto}
.portada h1 .prendido{inset:auto;left:-7.54%;top:-15.46%;width:115.08%;max-width:none}
.portada.lista h1 .prendido{animation:portadaPrende 2.2s ease-out .4s both}
.portada button{left:0;bottom:max(calc(5*var(--u)),env(safe-area-inset-bottom));translate:-50% 0;display:flex;align-items:center;gap:.42em;min-height:max(44px,calc(11.5*var(--u)));padding:0 1.15em;border:0;border-radius:calc(2*var(--u));background:#17463a;color:#fff3d6;box-shadow:inset 0 0 0 calc(.45*var(--u)) #f0c065,0 calc(1.4*var(--u)) calc(2*var(--u)) #2a0505b0;font:400 max(18px,calc(6*var(--u)))/1 Lilita,sans-serif;white-space:nowrap;cursor:pointer}
.portada button svg{position:static;width:.8em;height:.8em}
.portada button:focus{outline:none}
.portada.con-teclado button:focus-visible{outline:3px solid #fff;outline-offset:4px}
.portada button:active{transform:translateY(3px)}
@keyframes portadaVive{to{transform:scale(1.006,1.018) rotate(.6deg)}}
@keyframes portadaSalta{from{transform:translateY(5%)}to{transform:translateY(-5%)}}
@keyframes portadaPrende{0%{clip-path:inset(0 100% 0 0)}70%{clip-path:inset(0);opacity:1}76%{opacity:.35}82%{opacity:1}88%{opacity:.6}100%{clip-path:inset(0);opacity:1}}
@container (min-aspect-ratio:2.18/1){.portada .fondo{mask-image:linear-gradient(90deg,#0000,#000 5% 95%,#0000)}}
@media(prefers-reduced-motion:reduce){.portada,.portada *{animation:none!important;transition:none!important}}
`

const lugar = (x, y, h, d = 0) => `style="--x:${x};--y:${y};--h:${h};--d:${d}s"`
const persona = ([id, ...p]) => `<img class="persona ${id}" src="saga/portada/${id}.webp" alt="" ${lugar(...p)}>`

export function portadaHTML() {
  return `<div class="cuadro">
    <img class="relleno" src="saga/portada/fondo.webp" alt="">
    <div class="escena">
      <img class="fondo" src="saga/portada/fondo.webp" alt="">
      <h1><img src="saga/portada/titulo-off.webp" alt="Sábado en Garincito"><img class="prendido" src="saga/portada/titulo-on.webp" alt=""></h1>
      ${DETRAS.map(persona).join('')}
      <img class="mesa" src="saga/portada/mesa.webp" alt="">
      ${ADELANTE.map(persona).join('')}
    </div>
  </div>
  <div class="escena"><button type="button"><svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M4 1.5 18 10 4 18.500Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg><span style="position:static">Jugar</span></button></div>`
}

/** Espera a que el mapa esté dibujado; si tarda demasiado, sigue igual. */
function mapaListo(app, limite = 15000) {
  return new Promise((listo) => {
    const mirar = () => app.querySelector('#map-play-rec') && fin()
    const ojo = new MutationObserver(mirar)
    const reloj = setTimeout(fin, limite)
    function fin() { ojo.disconnect(); clearTimeout(reloj); listo() }
    ojo.observe(app, { childList: true, subtree: true })
    mirar()
  })
}

export function mostrarPortada(app) {
  const capa = document.createElement('section')
  capa.className = 'portada'
  capa.setAttribute('aria-label', 'Portada')
  capa.innerHTML = `<style>${CSS}</style>${portadaHTML()}`
  app.inert = true
  document.body.append(capa)
  const boton = capa.querySelector('button')
  // El foco arranca en «Jugar» para que alcance con Enter; el borde blanco sólo sale si alguien usa Tab
  boton.focus({ preventScroll: true })
  capa.addEventListener('keydown', (e) => e.key === 'Tab' && capa.classList.add('con-teclado'))

  // La escena aparece entera, no figura por figura
  const dibujos = [...capa.querySelectorAll('img')].map((img) => img.decode().catch(() => {}))
  Promise.race([Promise.all(dibujos), new Promise((r) => setTimeout(r, 5000))]).then(() => capa.classList.add('lista'))

  boton.addEventListener('click', async () => {
    // El sonido del mapa sólo puede arrancar dentro de este toque
    app.querySelector('.saga-shell')?.dispatchEvent(new Event('touchend'))
    boton.disabled = true
    boton.querySelector('span').textContent = 'Abriendo…'
    await mapaListo(app)
    app.inert = false
    capa.classList.add('se-va')
    app.querySelector('#map-play-rec')?.focus({ preventScroll: true })
    setTimeout(() => capa.remove(), 500)
  }, { once: true })
  return capa
}

if (typeof document !== 'undefined' && document.getElementById('app') && !new URLSearchParams(location.search).has('mapa')) {
  mostrarPortada(document.getElementById('app'))
}
