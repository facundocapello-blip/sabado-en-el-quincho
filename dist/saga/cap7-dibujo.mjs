/** Cap. 7 · 16:00 · Los crayones de Martu. Se dibuja con el dedo sobre la línea punteada. */
import { getChapterMeta } from './contrato.mjs'
import { ELENCO } from './elenco.mjs'
import { mountStage } from './cap1-compras.mjs'
import {
  DIBUJOS, createDibujo, step, beginStroke, moveStroke, endStroke, clearSheet, deliver, paintStrokes,
} from './cap7-reglas.mjs'

const COLORES = [
  ['#e53935', 'Rojo'], ['#1e88e5', 'Azul'], ['#fbc02d', 'Amarillo'],
  ['#fb7a1e', 'Naranja'], ['#3a9b41', 'Verde'], ['#7b4a2b', 'Marrón'],
]
const FESTEJO = ['¡Mirá qué lindo me salió!', '¡Este es para mamá!', '¡Le puse la mesa y todo!', '¡Es igualito a Lois!']
const CASI = ['¡Uy, rodó para cualquier lado!', '¡Es un sol despeinado!', '¡Le falta un techito!', '¡Lois se movió!']
const CALIFICA = ['UY…', 'MMM…', '¡BIEN!', '¡PERFECTO!']
const SALTO = 8 // cuadros de la tira
const PAPEL = 0.44 // radio del dibujo respecto del lado de la hoja
const TRAZO = 0.095 // grosor del crayón respecto del radio
const prop = (name) => new URL(`./props/cap7/${name}.webp`, import.meta.url).href

const CSS = `
.w4.cap7{--arriba:calc(var(--top) + clamp(50px,8.4vh,64px));--ancho:200px}
.cap7 .hoja{position:absolute;left:50%;top:var(--arriba-hoja,58px);width:var(--lado-hoja,300px);aspect-ratio:1;transform:translateX(-50%);z-index:2}
.cap7 .atril{position:absolute;left:-3.5%;right:-3.5%;bottom:-3.4%;height:5.2%;border-radius:6px;background:linear-gradient(#b9763f,#7d4522);box-shadow:0 4px 0 #4f2812,0 9px 16px #1c0b0399;z-index:1}
.cap7 .papel{position:absolute;inset:0;overflow:hidden;cursor:none;touch-action:none;border-radius:8px;background:repeating-linear-gradient(0deg,#a2824414 0 2px,transparent 2px 6px),#fffaf0;border:clamp(4px,.9vh,7px) solid #fff;box-shadow:0 10px 26px #1c0b03a8,inset 0 0 40px #c8aa6e33}
.cap7 .papel canvas{z-index:auto}
.cap7 .cinta{position:absolute;left:50%;top:-2.2%;width:24%;height:5%;transform:translateX(-50%) rotate(2deg);background:#ffd98ad9;border-radius:3px;box-shadow:0 1px 2px #0003;z-index:3;pointer-events:none}
.cap7 .punta{position:absolute;left:0;top:0;width:clamp(22px,5vh,34px);aspect-ratio:26/104;pointer-events:none;z-index:4;filter:drop-shadow(3px 4px 3px #2d160a55)}
.cap7 .punta svg{display:block;width:100%;height:100%;transform:rotate(-28deg);transform-origin:50% 0;color:var(--tinta)}
.cap7 .columna{position:absolute;top:var(--arriba);width:var(--ancho);display:flex;flex-direction:column}
.cap7 .izq{left:var(--edge);bottom:max(6px,env(safe-area-inset-bottom));align-items:center}
.cap7 .der{right:var(--right);bottom:max(62px,env(safe-area-inset-bottom));align-items:center;gap:clamp(6px,1.8vh,16px)}
.cap7 .soga{display:flex;gap:clamp(4px,.6vw,9px);padding-top:7px;border-top:3px solid #f1d9a4;border-radius:50% 50% 0 0/6px 6px 0 0}
.cap7 .soga span{position:relative;width:clamp(38px,8.6vh,66px);aspect-ratio:1;border-radius:4px;background:#fffaf055;border:2px dashed #fff4d299}
.cap7 .soga span:before{content:"";position:absolute;left:calc(50% - 3px);top:-11px;width:6px;height:14px;border-radius:2px;background:#c98a4b;box-shadow:0 1px 1px #0005;z-index:1}
.cap7 .soga .lista{background:#fffaf0;border:2px solid #fff;box-shadow:0 3px 6px #1c0b0388}
.cap7 .soga .lista:nth-child(odd){transform:rotate(-3deg)}
.cap7 .soga .lista:nth-child(even){transform:rotate(3deg)}
.cap7 .soga .ahora{border-color:var(--lemon);background:#ffe9a366}
.cap7 .globo{position:relative;display:flex;align-items:center;gap:.5em;width:100%;max-width:310px;margin-top:clamp(7px,2vh,18px);padding:.42em .7em .48em .45em;border:3px solid var(--ink);border-radius:18px;background:var(--cream);color:var(--ink);box-shadow:0 4px #854328;font:400 clamp(14px,2.7vh,20px)/1.08 Lilita,sans-serif;text-align:left}
.cap7 .globo small{display:block;margin-bottom:2px;font:900 max(12px,.72em)/1.1 Nuni,sans-serif;color:#246043}
.cap7 .globo img{flex:none;width:clamp(34px,7.6vh,54px);aspect-ratio:1;object-fit:contain;border-radius:50%;background:#ffe2ac;border:2px solid var(--ink)}
.cap7 .globo.martu-habla:after{content:"";position:absolute;left:46%;top:100%;border:9px solid transparent;border-top-color:var(--ink);border-bottom:0}
.cap7 .martu{position:relative;flex:1;min-height:0;aspect-ratio:263/416;margin-top:clamp(4px,1.4vh,12px);max-width:100%;pointer-events:none}
.cap7 .martu:before{content:"";position:absolute;left:18%;bottom:-1.5%;width:60%;height:6%;border-radius:50%;background:radial-gradient(ellipse,#1f0d07bb 0 28%,#1f0d0755 58%,transparent 78%)}
.cap7 .cuerpo{position:absolute;inset:0;transform-origin:48% 99%;will-change:transform}
.cap7 .cuerpo>*{position:absolute;inset:0;width:100%;height:100%}
.cap7 .salto{background:url("${prop('martu_salta')}") 0 0/800% 100% no-repeat}
.cap7 .cuerpo .en-mano{left:60.5%;top:34%;width:9.9%;height:25%;transform-origin:50% 60%;transform:rotate(24deg);color:var(--tinta)}
.cap7 .en-mano svg{display:block;width:100%;height:100%}
.cap7 .parecido{display:flex;align-items:center;justify-content:center;gap:.5em;padding:.22em .8em;border:2px solid #ffdc9199;border-radius:99px;background:var(--deep);font-variant-numeric:tabular-nums}
.cap7 .parecido b{min-width:2.5em;text-align:right;font:400 clamp(20px,4.6vh,32px)/1.1 Lilita,sans-serif;color:var(--lemon)}
.cap7 .parecido span{font:400 clamp(17px,3.4vh,24px)/1 Lilita,sans-serif;letter-spacing:.04em;color:var(--lemon)}
.cap7 .crayones{display:grid;grid-template-columns:repeat(3,minmax(44px,clamp(46px,8.4vh,66px)));gap:clamp(4px,1.2vh,12px) clamp(4px,.7vw,12px);margin-top:auto;padding:clamp(5px,1.2vh,10px);border-radius:18px;background:#2d180fe0;border:2px solid #ffe0a955}
.cap7 .crayones button{height:clamp(56px,14vh,104px);border-radius:12px;background:#fff4d247;color:var(--tono)}
.cap7 .crayones svg{height:92%;pointer-events:none}
.cap7 .crayones button[aria-pressed=true]{background:var(--cream);outline:3px solid var(--lemon);outline-offset:0}
.cap7 .crayones button[aria-pressed=true] svg{transform:translateY(-6%) scale(1.06)}
.cap7 .crayones button:focus-visible{outline:3px solid #84ffff}
.cap7 .botones{display:flex;gap:8px;justify-content:center}
.cap7 .botones button{border-radius:16px;min-height:clamp(46px,8vh,58px);padding:0 .9em;filter:drop-shadow(0 4px #8d482a);font-size:clamp(16px,2.9vh,22px);white-space:nowrap}
.cap7 .botones .listo{background:linear-gradient(#ffe985,#ffc32e)}
.cap7 .botones button:disabled{filter:drop-shadow(0 4px #8d482a) saturate(.35);opacity:.72}
.cap7 .card{width:min(760px,100%)}
.cap7 .hero.galeria{width:clamp(170px,50vh,350px);height:auto;aspect-ratio:7/5}
@media(max-width:740px){.cap7 .soga{gap:3px}.cap7 .soga span{width:32px}.cap7 .globo{font-size:14px;border-radius:14px}.cap7 .globo img{display:none}.cap7 .botones{flex-direction:column}.cap7 .crayones{grid-template-columns:repeat(3,44px);gap:3px;padding:4px}.cap7 .der{gap:5px}.cap7 .botones{gap:7px}.cap7 .botones button{min-height:44px;font-size:15px}.cap7 .crayones button{height:46px}}
@media(max-height:350px){.cap7 .crayones button{height:46px}.cap7 .parecido{display:none}}
`

const CRAYON = `<svg viewBox="0 0 26 104" aria-hidden="true"><path d="M13 0l9 22H4z" fill="currentColor"/><path d="M13 0l9 22H4z" fill="#0002"/><rect y="20" width="26" height="84" rx="4" fill="currentColor"/><path d="M0 32h26v5H0zM0 90h26v5H0z" fill="#0007"/><path d="M4 21h4v82H4z" fill="#fff6"/></svg>`

export function mountChapter(params = {}) {
  return mountStage(params, getChapterMeta('cap7'), CSS, setupDrawing)
}

function setupDrawing({ win, root, surface, hud, cast, el, image, button, on, playing, reduce, sound, say, animate, pop, spark }) {
  const doc = root.ownerDocument

  // ---- La hoja
  const hoja = el('div', 'hoja')
  const papel = el('div', 'papel')
  papel.setAttribute('role', 'img')
  const lienzo = el('canvas', '')
  const ctx = lienzo.getContext('2d')
  const tinta = doc.createElement('canvas') // lo ya pintado: cada movimiento agrega solo su pedacito
  const ink = tinta.getContext('2d')
  papel.append(lienzo)
  const punta = el('div', 'punta')
  punta.innerHTML = CRAYON
  punta.hidden = true
  hoja.append(el('div', 'atril'), papel, el('div', 'cinta'), punta)
  surface.append(hoja)

  // ---- Martu, el pedido y la soga con los dibujos listos
  const izq = el('div', 'columna izq')
  const soga = el('div', 'soga')
  soga.setAttribute('aria-hidden', 'true')
  const broches = DIBUJOS.map(() => {
    const slot = el('span', '')
    const c = el('canvas', '')
    c.width = c.height = 132
    slot.append(c)
    soga.append(slot)
    return { slot, g: c.getContext('2d') }
  })
  const globo = el('div', 'globo')
  const cara = image(cast.portrait('kichi'))
  const quien = el('small', '')
  const frase = el('span', '')
  const texto = el('div', '')
  texto.append(quien, frase)
  globo.append(cara, texto)
  const martu = el('div', 'martu')
  const cuerpo = el('div', 'cuerpo')
  const pose = el('div', '')
  const enMano = el('span', 'en-mano')
  enMano.innerHTML = CRAYON
  const quieta = image(prop('martu_dibuja'))
  const mano = image(prop('martu_mano'))
  const salto = el('div', 'salto')
  salto.hidden = true
  for (const n of [quieta, mano]) n.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'
  enMano.style.position = 'absolute'
  pose.className = 'pose-dibuja'
  pose.append(quieta, enMano, mano)
  cuerpo.append(pose, salto)
  martu.append(cuerpo)
  izq.append(soga, globo, martu)

  // ---- Parecido, crayones y botones
  const der = el('div', 'columna der')
  const parecido = el('div', 'parecido')
  const porciento = el('b', '')
  const estrellas = el('span', '')
  parecido.append(porciento, estrellas)
  const botones = el('div', 'botones')
  const otra = button('otra-hoja', 'otra', 'Borrar y empezar este dibujo en otra hoja', limpiar)
  otra.textContent = 'Otra hoja'
  const listo = button('listo', 'listo', 'Listo, entregar el dibujo', entregar)
  listo.textContent = '¡Listo!'
  botones.append(otra, listo)
  const caja = el('div', 'crayones')
  caja.setAttribute('role', 'group')
  caja.setAttribute('aria-label', 'Crayones')
  const crayones = COLORES.map(([color, nombre], i) => {
    const b = button(`color-${i}`, '', nombre, () => elegir(i))
    b.style.setProperty('--tono', color)
    b.innerHTML = CRAYON
    caja.append(b)
    return b
  })
  der.append(parecido, botones, caja)
  hud.append(izq, der)
  // Recién levantado el dedo de la hoja, el celular se come el click de un toque rápido:
  // los botones atienden también el toque. Repetir la acción no cambia nada.
  crayones.forEach((b, i) => on(b, 'pointerdown', () => elegir(i)))
  on(otra, 'pointerup', limpiar)
  on(listo, 'pointerup', entregar)

  let game, color = 0, dedo = null, lado = 1, dpr = 1, ultimaCuenta = 0, saltoT = 0, galeria = null
  const patrones = new Map()

  /** Cera: la tinta deja poros por donde se ve el papel. Alfa 0 o 1, así repasar no la oscurece. */
  function cera(hex) {
    if (!patrones.has(hex)) {
      const tile = doc.createElement('canvas')
      tile.width = tile.height = 96
      const g = tile.getContext('2d')
      const data = g.createImageData(96, 96)
      const [r, gg, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
      for (let i = 0; i < 96 * 96; i++) {
        const luz = 0.9 + Math.random() * 0.2
        data.data.set([r * luz, gg * luz, b * luz, Math.random() < 0.13 ? 0 : 255], i * 4)
      }
      g.putImageData(data, 0, 0)
      patrones.set(hex, ink.createPattern(tile, 'repeat'))
    }
    return patrones.get(hex)
  }
  const aPx = ([x, y]) => [lado / 2 + x * lado * PAPEL, lado / 2 + y * lado * PAPEL]
  function trazar(stroke, desde = 0) {
    const pts = stroke.pts.slice(Math.max(0, desde - 1)).map(aPx)
    ink.strokeStyle = cera(stroke.color)
    ink.lineCap = ink.lineJoin = 'round'
    ink.lineWidth = lado * PAPEL * TRAZO
    ink.beginPath()
    pts.forEach(([x, y], i) => (i ? ink.lineTo(x, y) : ink.moveTo(x, y)))
    if (pts.length === 1) ink.lineTo(pts[0][0] + 0.1, pts[0][1])
    ink.stroke()
  }
  function componer() {
    ctx.clearRect(0, 0, lado, lado)
    if (game && game.phase === 'dibujo') {
      ctx.save()
      ctx.setLineDash([lado * 0.012, lado * 0.036])
      ctx.lineCap = 'round'
      ctx.lineWidth = lado * 0.018
      ctx.strokeStyle = '#7a5a3288'
      for (const pts of DIBUJOS[game.index].trazos) {
        ctx.beginPath()
        pts.map(aPx).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
        ctx.stroke()
      }
      ctx.restore()
    }
    ctx.drawImage(tinta, 0, 0, lado, lado)
  }
  function repintar() {
    ink.clearRect(0, 0, lado, lado)
    for (const s of game?.strokes || []) trazar(s)
    componer()
  }
  function medir() {
    const r = root.getBoundingClientRect()
    if (!r.width || !r.height) return
    // El HUD usa la pantalla; la hoja vive en el tablero 16:9, que puede ser más bajo o más angosto
    const tablero = surface.getBoundingClientRect()
    const arriba = Math.max(hud.querySelector('.columna').offsetTop, 50) + 4
    const libre = Math.min(r.height - arriba - Math.max(18, r.height * 0.035), tablero.bottom - r.top - arriba - 14)
    const hojaLado = Math.floor(Math.max(150, Math.min(libre, r.width - 2 * 178)))
    root.style.setProperty('--lado-hoja', `${hojaLado}px`)
    root.style.setProperty('--arriba-hoja', `${Math.round(arriba - (tablero.top - r.top))}px`)
    root.style.setProperty('--ancho', `${Math.floor(Math.min(330, (r.width - hojaLado) / 2 - 26))}px`)
    const nuevo = papel.clientWidth
    if (!nuevo) return
    lado = nuevo
    dpr = Math.min(2, win.devicePixelRatio || 1)
    for (const [c, g] of [[lienzo, ctx], [tinta, ink]]) {
      c.width = c.height = Math.round(lado * dpr)
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    repintar()
  }
  const observer = win.ResizeObserver && new win.ResizeObserver(medir)
  observer?.observe(root)

  // ---- Dedo, lápiz o mouse
  const enHoja = (e) => {
    const r = papel.getBoundingClientRect()
    const borde = (r.width - lado) / 2
    return [e.clientX - r.left - borde, e.clientY - r.top - borde]
  }
  const aHoja = (px) => px.map((v) => (v - lado / 2) / (lado * PAPEL))
  function moverPunta(e) {
    const r = hoja.getBoundingClientRect()
    punta.hidden = false
    punta.style.transform = `translate(${e.clientX - r.left}px,${e.clientY - r.top}px) translateX(-50%)`
  }
  on(papel, 'pointerdown', (e) => {
    if (dedo !== null || !playing() || e.button > 0) return
    const [x, y] = aHoja(enHoja(e))
    if (!beginStroke(game, x, y, COLORES[color][0])) return
    e.preventDefault()
    dedo = e.pointerId
    papel.setPointerCapture?.(e.pointerId)
    moverPunta(e)
    trazar(game.strokes[game.strokes.length - 1])
    componer()
    sync()
  })
  on(papel, 'pointermove', (e) => {
    if (dedo === null) {
      if (e.pointerType === 'mouse' && playing()) moverPunta(e)
      return
    }
    if (e.pointerId !== dedo || !playing()) return
    moverPunta(e)
    const stroke = game.strokes[game.strokes.length - 1]
    const antes = stroke.pts.length
    // Con el dedo rápido el navegador junta varios puntos en un solo aviso
    const pasos = e.getCoalescedEvents?.() || []
    for (const p of pasos.length ? pasos : [e]) moveStroke(game, ...aHoja(enHoja(p)))
    if (stroke.pts.length === antes) return
    trazar(stroke, antes)
    componer()
    sound('scrub', 0.45)
  })
  function soltar() {
    if (dedo === null) return
    dedo = null
    punta.hidden = true
    if (endStroke(game)) festejar()
    sync()
  }
  const levantar = (e) => { if (e.pointerId === dedo) soltar() }
  on(papel, 'pointerup', levantar)
  on(papel, 'pointercancel', levantar)
  on(papel, 'lostpointercapture', levantar)
  on(papel, 'pointerleave', () => { if (dedo === null) punta.hidden = true })

  function elegir(i) {
    if (!playing() || i === color) return
    color = i
    sound('ui')
    say(`Crayón ${COLORES[i][1].toLowerCase()}`)
    sync()
  }
  function limpiar() {
    if (!playing() || !clearSheet(game)) return
    soltar()
    sound('ui', false)
    repintar()
    sync()
  }
  function entregar() {
    if (!playing()) return
    dedo = null
    if (deliver(game)) festejar()
    sync()
  }
  function hablar(id, line) {
    const deMartu = id === 'martu'
    cara.src = cast.portrait(id)
    cara.hidden = deMartu
    quien.textContent = ELENCO[id].shortName || ELENCO[id].name
    frase.textContent = line
    globo.classList.toggle('martu-habla', deMartu)
    animate(globo, [{ transform: 'scale(.92)' }, { transform: 'scale(1.04)' }, { transform: 'none' }], 240)
    say(`${quien.textContent}: ${line}`)
  }
  function festejar() {
    const i = game.entregas.length - 1
    const { stars, strokes } = game.entregas[i]
    const bien = stars >= 2
    punta.hidden = true
    saltoT = 0
    pop(CALIFICA[stars], 0.5, 0.5, !bien)
    hablar('martu', (bien ? FESTEJO : CASI)[i])
    if (bien) {
      sound('shine')
      for (const x of [0.4, 0.5, 0.6]) spark(x, 0.4, COLORES[Math.round(x * 10) - 4][0])
    } else sound('kiss')
    paintStrokes(broches[i].g, strokes, 66, 66, 56, 0.13)
    animate(broches[i].slot, [{ transform: 'scale(.3)' }, { transform: 'scale(1.25)' }, { transform: 'none' }], 420)
    componer()
  }
  function pedir() {
    const d = DIBUJOS[game.index]
    papel.setAttribute('aria-label', `Hoja para dibujar ${d.nombre} con el dedo o el mouse`)
    hablar(d.pide, d.frase)
    repintar()
    sync()
    animate(hoja, [{ transform: 'translateX(-50%) translateY(-14px) rotate(-2deg)' }, { transform: 'translateX(-50%)' }], 240)
  }
  function sync() {
    root.style.setProperty('--tinta', COLORES[color][0])
    crayones.forEach((b, i) => b.setAttribute('aria-pressed', String(i === color)))
    const vacia = !game.strokes.length || game.phase !== 'dibujo'
    listo.disabled = otra.disabled = vacia
    porciento.textContent = `${Math.round(game.live.similarity * 100)}%`
    estrellas.textContent = '★'.repeat(game.live.stars) + '☆'.repeat(3 - game.live.stars)
    parecido.setAttribute('aria-label', `Se parece ${porciento.textContent}`)
    broches.forEach(({ slot }, i) => {
      slot.className = i < game.entregas.length ? 'lista' : i === game.index ? 'ahora' : ''
    })
  }

  function start() {
    game = createDibujo()
    dedo = null
    galeria = null
    color = 0
    ultimaCuenta = 0
    punta.hidden = true
    for (const { g } of broches) g.clearRect(0, 0, 132, 132)
    medir()
    pedir()
    return game
  }
  function update(dt) {
    const antes = game.phase
    const habia = game.entregas.length
    step(game, dt)
    if (game.entregas.length > habia) { // se acabó el tiempo con el crayón en la mano
      dedo = null
      festejar()
      sync()
    } else if (antes === 'muestra' && game.phase === 'dibujo') pedir()

    const saltando = game.phase !== 'dibujo'
    salto.hidden = !saltando
    pose.hidden = saltando
    if (saltando) {
      saltoT += dt
      const cuadro = reduce ? 4 : Math.floor(saltoT / 0.105) % SALTO
      salto.style.backgroundPosition = `${(cuadro / (SALTO - 1)) * 100}% 0`
      cuerpo.style.transform = ''
    } else if (!reduce) {
      // Dibuja con todo el cuerpo; si no, respira
      const pinta = dedo !== null
      const vaiven = Math.sin(game.t * (pinta ? 11 : 2.6))
      cuerpo.style.transform = `rotate(${(vaiven * (pinta ? 1.8 : 0.7)).toFixed(2)}deg) scale(1,${(1 + vaiven * 0.008).toFixed(4)})`
      enMano.style.transform = `rotate(${(24 + vaiven * (pinta ? 9 : 1.5)).toFixed(1)}deg)`
    }
  }

  /** Tarjeta final: Martu y sus cuatro dibujos en una sola imagen. */
  function collage(s) {
    if (galeria) return galeria
    const c = doc.createElement('canvas')
    c.width = 560
    c.height = 400
    const g = c.getContext('2d')
    DIBUJOS.forEach((_, i) => {
      g.save()
      g.translate(276 + (i % 2) * 182, 104 + Math.floor(i / 2) * 188)
      g.rotate([-0.05, 0.04, 0.035, -0.045][i])
      g.shadowColor = '#49281f66'
      g.shadowBlur = 10
      g.shadowOffsetY = 4
      g.fillStyle = s.entregas[i] ? '#fffdf6' : '#ead9b4'
      g.fillRect(-84, -84, 168, 168)
      g.shadowColor = 'transparent'
      if (s.entregas[i]) paintStrokes(g, s.entregas[i].strokes, 0, 0, 72, 0.12)
      g.restore()
    })
    if (quieta.naturalWidth) g.drawImage(quieta, 40, 0, 205, 416, -4, 14, 188, 382)
    galeria = c.toDataURL('image/png')
    return galeria
  }
  function key(e) {
    const n = /^(?:Digit|Numpad)([1-6])$/.exec(e.code)
    if (n) elegir(Number(n[1]) - 1)
    else if (e.code === 'Backspace') limpiar()
    else if (e.code === 'Enter' && e.target?.tagName !== 'BUTTON') entregar()
  }
  const tactil = Boolean(win.matchMedia?.('(pointer: coarse)').matches)
  const hero = () => root.querySelector('.hero')
  return {
    start, update, key,
    resetInput: soltar,
    clearTransient() { hero()?.classList.toggle('galeria', Boolean(game?.result)) },
    destroy() { observer?.disconnect() },
    portrait: cast.pose('martu', 'dibuja'),
    apertura: ['martu-quieto', cast.pose('martu', 'dibuja')],
    cierre: (s) => ['', collage(s)],
    instructions: [
      `Seguí la línea punteada con ${tactil ? 'el dedo' : 'el mouse'}, sin salirte. Son cuatro dibujos.`,
      'Podés cambiar de crayón cuando quieras. Si no te gusta, pedí otra hoja.' + (tactil ? '' : ' Teclado: 1–6 cambia el crayón y Enter entrega.'),
    ],
    ayuda: 'Seguí la línea punteada sin salirte y tocá «¡Listo!» para entregar el dibujo.',
    cta: '¡A dibujar!',
    stat: (s) => `${Math.min(s.entregas.length + (s.phase === 'dibujo' ? 1 : 0), DIBUJOS.length)}/${DIBUJOS.length} · ${s.score} pts`,
    summary: (s) => [
      s.entregas.map((e) => `${DIBUJOS.find((d) => d.id === e.id).nombre.replace(/^(la|el|a) /, '').replace(/^./, (c) => c.toUpperCase())} ${Math.round(e.similarity * 100)}%`).join(' · ') || 'La hoja quedó en blanco.',
      s.entregas.length ? '¡Los dibujos de Martu salen en la postal!' : 'Apoyá el crayón en la hoja y seguí la línea punteada.',
    ],
  }
}
