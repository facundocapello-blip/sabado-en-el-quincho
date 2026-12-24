/**
 * Portada «La mesa larga»: toda la familia en la mesa, de noche, con el título de lamparitas.
 * Tapa el mapa mientras carga; «Jugar» la levanta. Con `?mapa` en la dirección se entra directo al mapa.
 * Medidas en centésimas del alto de la escena: x (0 = centro), y del pie y alto.
 */
const DETRAS = [
  ['cepi', -77, 3, 66], ['lale', -59, 3, 68, -1], ['kichi', -41, 14, 54, -2], ['zelois', -21, 4, 66, -0.5],
  ['luisa', 24, 4, 65, -1.4], ['mery', 41.5, 4, 64, -0.2], ['facu', 76, 4, 66, -1.8], ['martu', 2, 24, 42], ['lois', 58, 32, 30, -1],
]
const ADELANTE = [['ema', -72, -7, 47], ['valen', 73, -7, 47, -1]]
const COMIDA = [
  ['cap3/panera', -39, 25.5, 17], ['cap3/vaso_mesa', -25, 27, 12], ['cap3/ensaladera', -10, 25, 17], ['cap2/provoleta_cooked', 12, 25, 12.5],
  ['cap1/frasco_chimichurri', 1.5, 28, 10], ['cap1/botella_fernet', 25, 27, 19], ['cap2/vacio_cooked', 43, 24.5, 14], ['cap3/vaso_mesa', 57, 27, 12],
]

const CSS = `
.portada{position:fixed;inset:0;z-index:60;overflow:hidden;container-type:size;background:#1d0f0c;transition:opacity .45s ease-in;user-select:none;-webkit-user-select:none}
.portada *{position:absolute}
.portada.se-va{opacity:0;pointer-events:none}
.portada .cuadro{inset:0;opacity:0;transition:opacity .5s ease-out}
.portada.lista .cuadro{opacity:1}
.portada .fondo{width:100%;height:100%;object-fit:cover;object-position:50% 70%}
.portada .escena{--u:min(1cqh,.5618cqw);left:50%;bottom:0;width:0;height:calc(100*var(--u))}
.portada :is(.persona,.comida){left:calc(var(--x)*var(--u));bottom:calc(var(--y)*var(--u));height:calc(var(--h)*var(--u));width:auto;max-width:none;translate:-50% 0;transform-origin:50% 100%}
.portada .persona{animation:portadaVive 3.4s ease-in-out var(--d) infinite alternate}
.portada .martu{animation:portadaSalta 1.15s cubic-bezier(.3,.1,.5,1) infinite alternate}
.portada .valen{scale:-1 1}
.portada .comida{filter:brightness(.92) sepia(.12) drop-shadow(0 calc(.5*var(--u)) calc(.5*var(--u)) #3a0c0899)}
.portada .mesa{left:0;bottom:0;height:calc(40*var(--u));width:max(100cqw,calc(216.7*var(--u)));max-width:none;translate:-50% 0}
.portada h1{left:0;top:calc(2*var(--u));width:calc(53*var(--u));aspect-ratio:846/410;margin:0;translate:-50% 0}
.portada h1 img{inset:0;width:100%;height:auto}
.portada h1 .prendido{inset:auto;left:-7.09%;top:-14.63%;width:114.18%;max-width:none}
.portada.lista h1 .prendido{animation:portadaPrende 2.2s ease-out .4s both}
.portada button{left:0;bottom:max(calc(5*var(--u)),env(safe-area-inset-bottom));translate:-50% 0;display:flex;align-items:center;gap:.42em;min-height:max(44px,calc(11.5*var(--u)));padding:0 1.15em;border:0;border-radius:calc(2*var(--u));background:#17463a;color:#fff3d6;box-shadow:inset 0 0 0 calc(.45*var(--u)) #f0c065,0 calc(1.4*var(--u)) calc(2*var(--u)) #2a0505b0;font:400 max(18px,calc(6*var(--u)))/1 Lilita,sans-serif;white-space:nowrap;cursor:pointer}
.portada button svg{position:static;width:.8em;height:.8em}
.portada.con-teclado button:focus-visible{outline:3px solid #fff;outline-offset:4px}
.portada button:active{transform:translateY(3px)}
@keyframes portadaVive{to{transform:scale(1.006,1.018) rotate(.6deg)}}
@keyframes portadaSalta{from{transform:translateY(5%)}to{transform:translateY(-5%)}}
@keyframes portadaPrende{0%{clip-path:inset(0 100% 0 0)}70%{clip-path:inset(0);opacity:1}76%{opacity:.35}82%{opacity:1}88%{opacity:.6}100%{clip-path:inset(0);opacity:1}}
@media(prefers-reduced-motion:reduce){.portada,.portada *{animation:none!important;transition:none!important}}
`

const lugar = (x, y, h, d = 0) => `style="--x:${x};--y:${y};--h:${h};--d:${d}s"`
const persona = ([id, ...p]) => `<img class="persona ${id}" src="saga/portada/${id}.webp" alt="" ${lugar(...p)}>`

export function portadaHTML() {
  return `<div class="cuadro">
    <img class="fondo" src="saga/portada/fondo.webp" alt="">
    <div class="escena">
      <h1><img src="saga/portada/titulo-off.webp" alt="Sábado en el quincho"><img class="prendido" src="saga/portada/titulo-on.webp" alt=""></h1>
      ${DETRAS.map(persona).join('')}
      <img class="mesa" src="saga/portada/mesa.webp" alt="">
      ${COMIDA.map(([ruta, ...p]) => `<img class="comida" src="saga/props/${ruta}.webp" alt="" ${lugar(...p)}>`).join('')}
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
