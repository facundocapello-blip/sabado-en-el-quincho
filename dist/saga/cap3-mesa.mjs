/** Cap. 3 · 12:30 · Poner la mesa. Todas las posiciones se leen de la guía W4. */
import { getChapterMeta } from './contrato.mjs'
import { ELENCO } from './elenco.mjs'
import { mountStage } from './cap1-compras.mjs'
import {
  TARGETS, SEATS, TOTAL, CONDIMENTS, ANSWER_WINDOW, KICHI_WARN, createMesa, step, missing, place, answer, consult,
  visible, stopKichi,
} from './cap3-reglas.mjs'

const ITEMS = {
  plato: ['plato_cubiertos', '◉', 'Plato', 'Plato + cubiertos'],
  vaso: ['vaso_mesa', '♢', 'Vaso', 'Vaso'],
  chimichurri: ['chimichurri', '❦', 'Chimi', 'Chimichurri'],
  mostaza: ['mostaza', '▲', 'Mostaza', 'Mostaza'],
  mayonesa: ['mayonesa', '○', 'Mayo', 'Mayonesa'],
  ensaladera: ['ensaladera', '☘', 'Ensal.', 'Ensaladera'],
  panera: ['panera', '≋', 'Pan', 'Panera'],
}
const CSS = `
@keyframes m3-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
@keyframes m3-ring{0%,100%{transform:translate(-50%,-50%) scale(.94);opacity:.7}50%{transform:translate(-50%,-50%) scale(1.06);opacity:1}}
@keyframes m3-ze-alert{0%,100%{transform:scale(1)}50%{transform:scale(1.035)}}
@keyframes m3-done-pop{0%{transform:scale(.3);opacity:0}55%{transform:scale(1.18);opacity:1}100%{transform:scale(1);opacity:.78}}
.w4 .tray{display:flex;align-items:stretch;gap:clamp(5px,.7vw,10px);position:absolute;left:var(--edge);bottom:max(8px,env(safe-area-inset-bottom));background:#2d180ff0;border:2px solid #ffe0a955;border-radius:20px;padding:6px;box-shadow:0 6px 18px #14090588;z-index:7}
.w4 button.dish{min-width:58px;min-height:54px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;width:clamp(72px,9.6vw,112px);height:clamp(64px,15.4vh,96px);padding:5px 4px 4px;border-radius:14px;border:2px solid #6b3c2566;background:#fff4d2;font-size:clamp(12px,1.95vh,14px);line-height:1.05;overflow:visible}
.w4 .dish .prop{flex:none;width:clamp(34px,7.4vh,56px);height:clamp(32px,7.2vh,52px);display:flex;align-items:center;justify-content:center;overflow:hidden}
.w4 .dish .prop img{max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain}
.w4 .dish > span:not(.prop){flex:none;white-space:nowrap;z-index:1;line-height:1.05}
.w4 .dish .medallion span{display:none}
.w4 .dish .medallion b{font-size:1.65em}
.w4 .dish[aria-pressed=true]{background:linear-gradient(#fff39c,#ffbf28);border-color:#fff;transform:translateY(-2px)}
.w4 .dish[aria-pressed=true]:before{content:"";position:absolute;left:calc(50% - 6px);top:-9px;border-bottom:8px solid #fff;border-left:6px solid transparent;border-right:6px solid transparent}
.w4 .dish:disabled{background:#215b48;color:#fff7df;border-color:#8ff2a266}
.w4 .dish:disabled .prop{opacity:.42}
.w4 .dish:disabled:after{content:"✓";position:absolute;top:6%;color:#fff;font:900 clamp(20px,4.8vh,34px)/1 sans-serif;paint-order:stroke fill;-webkit-text-stroke:4px #184e3c}
.w4 .dish kbd{position:absolute;top:3px;left:5px;font:900 max(12px,.76em) Nuni,sans-serif;opacity:.85}
.w4 button.slot{background:none;box-shadow:none!important;position:absolute;transform:translate(-50%,-50%);width:10.4%;aspect-ratio:1;min-height:44px;min-width:44px;overflow:visible;z-index:2}
.w4 button.slot.shared{width:9.6%}
.w4 button.slot:not(.done):before{content:"";position:absolute;left:50%;top:54%;width:84%;height:56%;border-radius:50%;transform:translate(-50%,-50%);border:2px dashed #fff4d277;background:radial-gradient(ellipse,#fff4d222,transparent 72%);pointer-events:none;transition:opacity .18s,border-color .18s,background .18s}
.w4 button.slot.eligible:not(.done):before{border:2.5px solid #ffe77dcc;background:radial-gradient(ellipse,#ffe46b44 0 46%,transparent 76%);box-shadow:0 0 12px #ffd44366;animation:m3-ring 1.35s ease-in-out infinite}
.w4 button.slot.shared.eligible:not(.done):before{border-color:#8effc3dd;background:radial-gradient(ellipse,#4ef29c3a 0 46%,transparent 76%)}
.w4 .request{position:absolute;z-index:4;display:grid;place-content:center;white-space:nowrap;background:#fff4d2f2;color:#49281f;border:2px solid #49281f;border-radius:14px;padding:.3em .5em;font-size:clamp(12px,2.15vh,16px);box-shadow:0 3px 0 #63301e80,0 6px 12px #33150944;opacity:.76;transform:scale(.92);transition:opacity .16s,transform .16s}
.w4 .request:before{content:"";position:absolute;width:7px;height:7px;left:calc(50% - 4px);bottom:-6px;background:inherit;border:solid #49281f;border-width:0 2px 2px 0;transform:rotate(45deg)}
.w4 .eligible .request{background:linear-gradient(#fff3ad,#ffd443);opacity:1;transform:scale(1);animation:m3-float 1.45s ease-in-out infinite;animation-delay:var(--bob,0s)}
.w4 .slot.shared .request{border-radius:30px;color:#fff;background:#1f5c48;border-color:#fff4d2}
.w4 .slot.shared.eligible .request{background:linear-gradient(#2fa377,#1b694c)}
.w4 .slot.shared .request:before{border-color:#fff4d2}
.w4 .set-piece{pointer-events:none;position:absolute;width:98%;height:98%;left:1%;top:1%;filter:drop-shadow(0 5px 4px #2a100877) drop-shadow(0 1px 1px #1e0a0455)}
.w4 .set-piece .medallion{font-size:clamp(12px,1.8vh,14px)}
.w4 .set-piece.vaso{width:44%;height:62%;top:-14%;left:68%;z-index:3;filter:drop-shadow(0 4px 3px #250f0870)}
.w4 .slot.front .set-piece.vaso{top:8%;left:74%}
.w4 .set-piece.vaso .medallion{height:80%;background:#c4ecff}
.w4 .set-piece.vaso .medallion span{display:none}
.w4 .set-piece.vaso .medallion b{font-size:1.35em;color:#284879}
.w4 .slot.done:after{display:none}
.w4 .source{position:absolute;left:var(--edge);top:calc(var(--top) + clamp(51px,8vh,60px));color:var(--cream);font-size:clamp(12px,2.15vh,17px);background:var(--deep);border:2px solid #ffe0a955;padding:.4em .72em;border-radius:14px;max-width:45vw;box-shadow:0 4px 12px #140b0655}
.w4 .source b{color:#ffdd79}
/* Martu asoma de la cintura para arriba: las piernas quedan atrás de la bandeja */
.w4 .martu{position:absolute;left:clamp(4px,.8vw,12px);bottom:100%;height:clamp(84px,25vh,176px);aspect-ratio:.6;pointer-events:none;clip-path:inset(-60% -90% 0 -90%)}
.w4 .martu .anima{height:142%;filter:drop-shadow(0 4px 5px #24100766)}
.w4 .ze-actor{position:absolute;left:87.5%;top:73.5%;height:36%;aspect-ratio:.6;transform:translate(-50%,-100%);z-index:3;background:none;border-radius:0;min-width:44px;min-height:44px;cursor:default;pointer-events:none}
.w4 .ze-actor.asking{pointer-events:auto;cursor:pointer}
.w4 .ze-actor:before{content:"";position:absolute;bottom:-2%;left:14%;width:72%;height:9%;border-radius:50%;background:radial-gradient(ellipse,#1f0d07cc 0 28%,#1f0d0766 58%,transparent 78%);transition:transform .16s,opacity .16s}
.w4 .ze-actor.happy:before{transform:scale(.76,.8);opacity:.65}
.w4 .ze-pose{position:absolute;inset:0;transform-origin:50% 98%;will-change:transform}
.w4 .ze-pose .anima{filter:drop-shadow(0 4px 4px #24100755)}
.w4 .lu-actor{position:absolute;left:95.6%;top:70.5%;height:33.5%;aspect-ratio:.4;transform:translate(-50%,-100%);z-index:2;pointer-events:none;filter:drop-shadow(0 4px 4px #24100755)}
.w4 .lu-actor:before{content:"";position:absolute;bottom:-2%;left:-4%;width:108%;height:8%;border-radius:50%;background:radial-gradient(ellipse,#1f0d07aa 0 28%,#1f0d0755 58%,transparent 78%)}
.w4 button.ze{position:absolute;top:calc(var(--top) + clamp(52px,8vh,60px));right:var(--right);border:3px solid #ffd443;border-radius:20px;padding:.38em .72em .52em .42em;overflow:hidden;display:flex;align-items:center;gap:.52em;text-align:left;max-width:clamp(184px,26vw,284px);background:#331b11f4;color:#fff4d2;filter:drop-shadow(0 6px 8px #1e0d0699);z-index:8;animation:m3-ze-alert 1.1s ease-in-out infinite}
.w4 .ze img{width:clamp(40px,8.5vh,62px);aspect-ratio:1;flex:none;background:#ffe2ac;object-fit:contain;border-radius:50%;border:2px solid var(--cream)}
.w4 .ze span{font:400 clamp(13px,2.5vh,19px)/1.06 Lilita,sans-serif;display:block}
.w4 .ze small{font:900 max(12px,.78em)/1.2 Nuni,sans-serif;display:block;color:#ffda74;margin-bottom:2px}
.w4 .ze .deadline{position:absolute;bottom:0;height:4px;left:0;width:100%;background:linear-gradient(90deg,#ff9a3c,#ffdc65);transform-origin:left}
.w4 .ze.responded{background:#165139;border-color:#a4f796;animation:none}
.w4 button.pedido{position:absolute;transform:translate(-50%,-50%);min-width:44px;min-height:44px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:2px 6px;border-radius:22px;border:2.5px solid #49281f;background:#fff4d2;color:#49281f;z-index:5;font:400 clamp(20px,5vh,30px)/1 Lilita,sans-serif;filter:drop-shadow(0 3px 0 #63301e80)}
.w4 button.pedido.abierto{border-radius:14px;background:linear-gradient(#fff3ad,#ffd443);font-size:clamp(12px,2.2vh,16px);cursor:default}
.w4 .pedido .que{display:flex;flex-direction:column;align-items:center;gap:1px}
.w4 .pedido .que .prop{display:block;flex:none;width:clamp(32px,9vh,58px);height:clamp(32px,9vh,58px);overflow:hidden}
.w4 .pedido .que .prop img{display:block;width:100%;height:100%;object-fit:contain}
.w4 .pedido .que .medallion span{display:none}
.w4 .set-piece.condimento{width:46%;height:60%;top:-16%;left:-12%;z-index:3}
.w4 .slot.front .set-piece.condimento{top:6%;left:-18%}
.w4 .set-piece.condimento .medallion span{display:none}
.w4 button.kichi-actor{position:absolute;height:35%;aspect-ratio:.42;transform:translate(-50%,-100%);background:none;border-radius:0;z-index:7;touch-action:none}
.w4 .kichi-actor:before{content:"";position:absolute;bottom:-2%;left:6%;width:88%;height:9%;border-radius:50%;background:radial-gradient(ellipse,#1f0d07cc 0 28%,#1f0d0766 58%,transparent 78%)}
.w4 .kichi-actor .anima{filter:drop-shadow(0 4px 4px #24100766)}
.w4 .kichi-say{position:absolute;transform:translate(-50%,-100%);width:max-content;max-width:min(250px,36%);text-align:center;padding:.34em .7em;border-radius:15px;border:2.5px solid #7c1e10;background:#ffe5dc;color:#8e2212;font:400 clamp(13px,2.5vh,19px)/1.1 Lilita,sans-serif;box-shadow:0 3px #854328,0 6px 12px #1a0b0555;z-index:8;pointer-events:none}
.w4 button.kichi-mark{position:absolute;transform:translate(-50%,-50%);width:13%;aspect-ratio:1;min-width:64px;min-height:64px;border-radius:50%;border:4px dashed #ff3b17;background:#ff3b1733;z-index:6;touch-action:none;animation:m3-ring .7s ease-in-out infinite}
.w4 .kichi-mark span{position:absolute;left:50%;top:100%;transform:translate(-50%,-55%);white-space:nowrap;padding:.22em .6em;border-radius:11px;background:#98170b;border:2px solid #fff4d2;color:#fff;font:400 clamp(13px,2.4vh,18px)/1 Lilita,sans-serif}
.w4 .kichi-mark i{position:absolute;left:12%;width:76%;top:4%;height:6px;border-radius:4px;background:#ffd443;transform-origin:left}
.w4 .ze-say{position:absolute;right:1.5%;top:28.5%;width:max-content;max-width:min(210px,27%);text-align:center;padding:.34em .65em;border-radius:15px;border:2.5px solid #49281f;background:#fff4d2;color:#49281f;font:400 clamp(13px,2.4vh,18px)/1.1 Lilita,sans-serif;box-shadow:0 3px #854328,0 6px 12px #1a0b0555;z-index:8;pointer-events:none}
@media(max-height:450px){.w4 .tray{padding:4px;border-radius:16px;bottom:6px}.w4 button.dish{height:58px;padding:4px 4px 3px;font-size:12px;gap:2px}.w4 .dish .prop{width:30px;height:30px}.w4 .ze-actor{height:38%;top:75%}.w4 .request{transform:none}}
@media(pointer:coarse){.w4 .dish kbd{display:none}}
@media(max-height:345px){.w4 .tray{bottom:3px}.w4 button.dish{height:54px}.w4 .dish kbd{display:none}.w4 .ze img{width:32px}.w4 button.ze{max-width:170px}.w4 .source{font-size:12px}}
@media(max-width:630px){.w4 .dish kbd{display:none}.w4 .request{padding:.26em .38em;font-size:12px}}
@media(max-width:505px){.w4 .tray{bottom:58px}.w4 button.dish{width:68px}.w4 .source{max-width:38vw}}
`

const ZE = Object.freeze({ idle: 'zelois-quieto', talk: 'zelois-habla', celebrate: 'zelois-aplaude', brinda: 'zelois-brinda' })
const LUISA = Object.freeze({ idle: 'luisa-quieto', come: 'luisa-roba', rie: 'luisa-rie', beso: 'luisa-beso' })
const LLEGA = 1.3 // segundos que tarda Martu en llegar
// Dónde queda el «?» de cada lugar, sin tapar a los vecinos
const PEDIDO = Object.freeze([[.245, .375], [.54, .215], [.545, .69], [.725, .325]])
// Por dónde entra Kichi (pies) y hasta dónde llega para cada lugar
const RUTAS = Object.freeze([
  [[.05, .80], [.165, .68]], [[.82, .48], [.635, .47]], [[.74, .93], [.56, .84]], [[.96, .44], [.80, .54]],
])
const COMENTARIOS = Object.freeze([
  '¡Eso no pidió, che!', '¿{x}? ¡Ni loco!', 'Anotá, nene, anotá…', 'Ni Luisa se confunde tanto.',
  '¡Pero si te lo dijo recién!',
])
// Para que dos partidas seguidas nunca pidan lo mismo, aun entrando de nuevo desde el mapa
let pedidoAnterior = ''

export function mountChapter(params = {}) {
  const fija = Number.isFinite(params.seed)
  return mountStage(params, getChapterMeta('cap3'), CSS, stage => setupTable(stage, fija))
}

function setupTable({ win, surface, hud, cast, el, image, button, on, prop, position,
  playing, reduce, animas, sound, say, animate, pop, impact, spark, feel }, semillaFija) {
  const tray = el('div', 'tray')
  tray.setAttribute('role', 'group')
  tray.setAttribute('aria-label', 'Bandeja')
  const source = el('div', 'source')
  const progress = el('b', '')
  const detail = el('span', '')
  source.append(progress, detail)
  const question = ELENCO.zelois.lines.signature
  const reply = '¡Sí, papá, ya comió!'
  const ze = button('ze', 'ze', `Ze Lois: ${question} Respondé`, respond)
  const face = image(cast.portrait('zelois'))
  const copy = el('span', '')
  const who = el('small', '', 'Ze Lois · Respondé')
  const line = el('span', '', question)
  const countdown = el('i', 'deadline')
  copy.append(who, line)
  ze.append(face, copy, countdown)
  ze.hidden = true
  hud.append(source, tray, ze)

  // Martu ayuda asomada atrás de la bandeja y festeja cada lugar listo
  const martu = el('span', 'martu')
  const martuActriz = animas.actor({ clave: 'martu-quieto', estatico: cast.pose('martu') })
  animas.precargar(['martu-camina', 'martu-salta', ...Object.values(ZE)])
  martu.append(martuActriz.node)
  martu.setAttribute('aria-hidden', 'true')
  tray.append(martu)

  // Ze Lois vivo en escena junto a la cabecera derecha de la mesa (usa cast.pose, no /props/)
  const zeActor = button('ze-actor', 'ze-actor', 'Ze Lois junto a la mesa', respond)
  zeActor.tabIndex = -1
  const zePoseBox = el('div', 'ze-pose')
  const zeActorDibujo = animas.actor({ clave: ZE.idle, estatico: cast.pose('zelois'), alt: 'Ze Lois', desfase: .6 })
  zePoseBox.append(zeActorDibujo.node)
  zeActor.append(zePoseBox)
  surface.append(zeActor)

  // Luisa, atrás de Ze Lois: mientras él pregunta si comió, ella se manda un pedacito a escondidas.
  const luActor = el('div', 'lu-actor')
  const luisa = animas.actor({ clave: LUISA.idle, estatico: cast.pose('mami'), desfase: 1.1 })
  animas.precargar(Object.values(LUISA))
  luActor.setAttribute('aria-hidden', 'true')
  luActor.append(luisa.node)
  surface.append(luActor)

  // Kichi viene a llevarse un condimento: se marca el lugar y se lo frena tocándolo
  animas.precargar(['kichi-quieto', 'kichi-enoja'])
  const kichi = button('kichi', 'kichi-actor', 'Frenar a Kichi', frenar)
  const kichiDibujo = animas.actor({ clave: 'kichi-quieto', estatico: cast.pose('kichi') })
  kichi.append(kichiDibujo.node)
  const kichiSay = el('div', 'kichi-say')
  const mark = button('kichi-mark', 'kichi-mark', 'Frenar a Kichi', frenar)
  const markTime = el('i', '')
  mark.append(markTime, el('span', '', '¡Frenalo!'))
  const zeSay = el('div', 'ze-say')
  for (const n of [kichi, kichiSay, mark]) n.hidden = true
  zeSay.hidden = true
  for (const n of [kichi, mark]) on(n, 'pointerdown', e => { e.preventDefault(); frenar() })

  const items = ['plato', 'vaso', ...CONDIMENTS]
  const dishes = items.map((key, i) => {
    const data = ITEMS[key]
    const b = button(`tray-${key}`, 'dish', data[3], () => select(key))
    b.append(prop(data), el('span', '', key === 'plato' ? 'Plato + cub.' : data[3]), el('kbd', '', String(i + 1)))
    tray.append(b)
    return b
  })
  const slots = TARGETS.map((target, i) => {
    const seat = i < SEATS
    const name = seat ? `Lugar ${i + 1}` : ITEMS[target.items[0]][3]
    const cls = 'slot' + (!seat ? ' shared' : i >= 2 ? ' front' : '')
    const b = button(`place-${i}`, cls, name, () => serve(i))
    position(b, target.nx, target.ny)
    b.style.setProperty?.('--bob', `${(i * 0.19).toFixed(2)}s`)
    const symbols = {}
    for (const key of seat ? [...target.items, ...CONDIMENTS] : target.items) {
      const piece = el('span', `set-piece ${CONDIMENTS.includes(key) ? `condimento ${key}` : key}`)
      piece.append(prop(ITEMS[key]))
      piece.hidden = true
      b.append(piece)
      symbols[key] = piece
    }
    surface.append(b)
    if (!seat) {
      const request = el('span', 'request', i === SEATS ? 'Ensalada' : 'Pan')
      b.append(request)
      return { b, name, request, symbols }
    }
    const ask = button(`pedido-${i}`, 'pedido', `${name}: volver a preguntar`, () => preguntar(i))
    position(ask, ...PEDIDO[i])
    const mark = el('span', 'duda', '?')
    const what = el('span', 'que')
    ask.append(mark, what)
    surface.append(ask)
    return { b, name, ask, mark, what, symbols }
  })
  surface.append(mark, kichi, kichiSay, zeSay)

  // Efectos vivos en canvas: guirnaldas cálidas, motas de sol, ondas en el mantel y corazones
  const ripples = []
  const hearts = []
  const lights = [
    { x: .14, y: .16, p: .2 }, { x: .24, y: .12, p: 1.4 }, { x: .35, y: .09, p: 2.7 },
    { x: .62, y: .12, p: .9 }, { x: .74, y: .18, p: 2.1 }, { x: .86, y: .22, p: 3.4 },
  ]
  const motes = Array.from({ length: 10 }, (_, i) => ({
    x: .12 + ((i * 67 + 11) % 76) / 100,
    y: .14 + ((i * 39 + 7) % 52) / 100,
    r: 1.3 + (i % 3) * .75,
    s: .005 + (i % 4) * .0025,
    p: i * 1.15,
  }))

  let game, selected, wasAsking, replyUntil, cursor
  let visita = 0, kichiAfuera = 0, comentarioHasta = 0
  let zePose = 'idle', zeActionPose = null, zeActionUntil = 0

  function setZePose(next) {
    if (next === zePose) return
    zeActorDibujo.poner(ZE[next])
    zePose = next
  }
  // Martu entra con un plato en la mano y se queda atrás de la bandeja.
  function moverMartu() {
    const u = reduce ? 1 : Math.min(1, game.t / LLEGA)
    martu.style.transform = u < 1 ? `translateX(${(-130 * (1 - u)).toFixed(1)}%)` : ''
    if (u < 1) martuActriz.poner('martu-camina')
    else if (martuActriz.clave === 'martu-camina') martuActriz.poner('martu-quieto')
  }
  function addRipple(x, y, color = '#ffe580') {
    if (reduce) return
    ripples.push({ x, y, color, age: 0, life: .48 })
  }
  function emitHearts(x, y, count = 5) {
    if (reduce) return
    for (let i = 0; i < count; i++) {
      hearts.push({
        x: x + (i - (count - 1) / 2) * .022,
        y: y - (i % 2) * .02,
        vx: (i - (count - 1) / 2) * .018,
        vy: -.09 - Math.random() * .05,
        age: 0,
        life: .95 + Math.random() * .25,
        color: i % 2 ? '#ff6f61' : '#ffd443',
      })
    }
  }

  function start(seed) {
    game = createMesa({ seed })
    while (!semillaFija && game.orders.join() === pedidoAnterior) game = createMesa({ seed: ++seed })
    pedidoAnterior = game.orders.join()
    visita = kichiAfuera = comentarioHasta = 0
    for (const n of [kichi, kichiSay, mark, zeSay]) n.hidden = true
    slots.forEach(({ what }, i) => {
      if (!what) return
      const data = ITEMS[game.orders[i]]
      what.replaceChildren(prop(data), el('span', '', data[3]))
    })
    selected = 'plato'
    cursor = 0
    replyUntil = 0
    wasAsking = false
    zeActionPose = null
    zeActionUntil = 0
    ripples.length = 0
    hearts.length = 0
    ze.hidden = true
    zeActor.classList.remove('asking', 'happy')
    setZePose('idle')
    for (const { symbols } of slots) for (const n of Object.values(symbols)) n.hidden = true
    say('Mirá qué condimento pide cada lugar y acordate.')
    sync()
    return game
  }
  function sync() {
    const wanted = slots.map((_, i) => missing(game, i))
    // Los condimentos quedan todos disponibles hasta el final: apagar uno contaría quién no lo pidió.
    const faltaCondimento = wanted.some(list => list.some(k => CONDIMENTS.includes(k)))
    for (const [i, b] of dishes.entries()) {
      b.disabled = CONDIMENTS.includes(items[i]) ? !faltaCondimento : !wanted.some(list => list.includes(items[i]))
    }
    if (selected && dishes[items.indexOf(selected)].disabled) {
      selected = ['plato', 'vaso'].find(k => !dishes[items.indexOf(k)].disabled) ?? null
    }
    dishes.forEach((b, i) => b.setAttribute('aria-pressed', String(selected === items[i])))
    slots.forEach(({ b, name, request, symbols }, i) => {
      const list = wanted[i]
      const eligible = CONDIMENTS.includes(selected) ? list.some(k => CONDIMENTS.includes(k)) :
        list.includes(selected) || (i >= SEATS && list.length > 0)
      b.disabled = !list.length
      b.classList.toggle('done', b.disabled)
      b.classList.toggle('eligible', eligible)
      for (const [key, piece] of Object.entries(symbols)) piece.hidden = !game.placed[i].includes(key)
      if (request) request.hidden = b.disabled
      b.setAttribute('aria-label', b.disabled ? `${name} listo` :
        `${name}: falta ${list.map(k => CONDIMENTS.includes(k) ? 'el condimento' : ITEMS[k][3]).join(', ')}`)
    })
    pedidos()
    progress.textContent = `${game.complete}/${SEATS} lugares · ${game.pieces}/${TOTAL} piezas`
  }
  // El «?» de cada lugar: abierto muestra el condimento; cerrado, permite volver a preguntar.
  function pedidos() {
    slots.forEach(({ ask, mark, what, name }, i) => {
      if (!ask) return
      const abierto = visible(game, i)
      const puesto = !missing(game, i).includes(game.orders[i])
      ask.hidden = puesto
      mark.hidden = abierto
      what.hidden = !abierto
      ask.classList.toggle('abierto', abierto)
      ask.setAttribute('aria-label', abierto ? `${name} pide ${ITEMS[game.orders[i]][3]}` : `${name}: volver a preguntar`)
    })
    detail.textContent = slots.some((_, i) => visible(game, i)) && !game.pieces ? ' · ¡Acordate quién pide qué!' : ''
  }
  function select(key) {
    if (!playing() || game.result || dishes[items.indexOf(key)].disabled) return
    selected = key
    sound('ui')
    const btn = dishes[items.indexOf(key)]
    animate(btn, [{ transform: 'translateY(-2px) scale(.94)' }, { transform: 'translateY(-2px) scale(1.04)' }, { transform: 'translateY(-2px)' }], 170)
    sync()
    say(`${ITEMS[key][3]}: elegí un lugar`)
  }
  function preguntar(i) {
    if (!playing() || !consult(game, i)) return
    sound('ui')
    say(`${slots[i].name} pide ${ITEMS[game.orders[i]][3]}`)
    animate(slots[i].ask, [{ transform: 'translate(-50%,-50%) scale(.7)' }, { transform: 'translate(-50%,-50%) scale(1.12)' }, { transform: 'translate(-50%,-50%)' }], 240)
    sync()
  }
  function frenar() {
    if (!playing() || !stopKichi(game)) return
    const [x, y] = RUTAS[game.kichi.place][1]
    sound('pick')
    impact(x, y - .2, false, 'medium', kichi)
    pop('¡Frenado! +75', x, Math.max(.24, y - .4))
    update(0)
  }
  function comentar(item) {
    zeSay.textContent = COMENTARIOS[(game.errors - 1) % COMENTARIOS.length].replace('{x}', ITEMS[item][3])
    zeSay.hidden = false
    comentarioHasta = game.t + 2.2
    say(`Ze Lois: ${zeSay.textContent}`)
    animate(zePoseBox, [{ transform: 'rotate(-5deg)' }, { transform: 'rotate(4deg)' }, { transform: 'none' }], 320)
  }
  // Kichi se ve venir: camina hasta el lugar marcado mientras se vacía la barrita.
  function moverKichi() {
    const k = game.kichi
    if (k.phase === 'viene') {
      const [desde, hasta] = RUTAS[k.place]
      if (visita !== k.visits) {
        visita = k.visits
        kichiAfuera = 0
        kichi.hidden = kichiSay.hidden = mark.hidden = false
        kichiDibujo.poner('kichi-enoja')
        kichiSay.textContent = '¡Qué feos estos condimentos!'
        position(mark, TARGETS[k.place].nx, TARGETS[k.place].ny)
        say(`Kichi: ¡Qué feos estos condimentos! Va al lugar ${k.place + 1}.`)
        sound('ui', false)
        feel.haptic('medium')
      }
      const u = Math.min(1, Math.max(0, 1 - (k.until - game.t) / KICHI_WARN))
      const x = desde[0] + (hasta[0] - desde[0]) * u, y = desde[1] + (hasta[1] - desde[1]) * u
      position(kichi, reduce ? hasta[0] : x, reduce ? hasta[1] : y)
      position(kichiSay, Math.max(.17, Math.min(.83, reduce ? hasta[0] : x)), Math.max(.3, (reduce ? hasta[1] : y) - .36))
      markTime.style.transform = `scaleX(${(1 - u).toFixed(3)})`
    } else if (visita && !kichiAfuera && !kichi.hidden) {
      kichiAfuera = game.t + 1.1
      mark.hidden = true
      kichiDibujo.poner('kichi-quieto')
      const sacado = k.last === 'sacado'
      kichiSay.textContent = sacado ? '¡Este me lo llevo!' : '¡Bueno, bueno…!'
      if (sacado) {
        sound('splash', false)
        impact(TARGETS[k.place].nx, TARGETS[k.place].ny, true)
        pop('¡Reponelo!', TARGETS[k.place].nx, Math.max(.22, TARGETS[k.place].ny - .07), true)
      }
      sync()
    } else if (kichiAfuera && game.t >= kichiAfuera) {
      kichi.hidden = kichiSay.hidden = true
      kichiAfuera = 0
    }
  }

  // La pieza real anima su propio trayecto. El destino ya está anclado al
  // mantel y sigue ahí si gira la pantalla durante el vuelo.
  function fly(index, key, completedPlace) {
    const piece = slots[index].symbols[key]
    piece.hidden = false
    const { nx, ny } = TARGETS[index]
    if (reduce) return
    // Las fuentes no están en la bandeja: entran desde abajo
    const origin = (dishes[items.indexOf(key)] ?? tray).getBoundingClientRect()
    const dest = piece.getBoundingClientRect()
    const dx = (origin.left + origin.width / 2) - (dest.left + dest.width / 2)
    const dy = (origin.top + origin.height / 2) - (dest.top + dest.height / 2)
    const peak = Math.min(150, Math.max(36, Math.abs(dy) * .46))
    const frames = [{ transform: `translate(${dx}px,${dy}px) scale(.74,.60)`, offset: 0 }]
    for (let j = 0; j <= 12; j++) {
      const t = j / 12
      const y = dy * (1 - t) - 4 * t * (1 - t) * peak
      frames.push({
        transform: `translate(${dx * (1-t)}px,${y}px) rotate(${-12 * Math.sin(t * Math.PI)}deg) scale(${.86 + .14*t})`,
        offset: .08 + .70 * t,
      })
    }
    frames.push({ transform: 'scale(1.18,.82)', offset: .84 }, { transform: 'scale(.95,1.06)', offset: .93 }, { transform: 'none', offset: 1 })
    piece.style.zIndex = '5'
    const a = piece.animate?.(frames, { duration: 420, easing: 'linear' })
    if (!a) return
    a.oncancel = () => { piece.style.zIndex = '' }
    a.onfinish = () => {
      piece.style.zIndex = ''
      if (piece.isConnected && !piece.hidden) {
        // Pieza suelta: toque chico. Lugar completo: acierto medio con squash de la pieza.
        impact(nx, ny, false, completedPlace ? 'medium' : 'small')
        addRipple(nx, ny, completedPlace ? '#8ff2a2' : '#ffe580')
        if (completedPlace) spark(nx, ny, '#8ff2a2')
      }
    }
  }

  function serve(i) {
    if (!playing() || game.result) return
    const needs = missing(game, i)
    if (!needs.length) return
    const condimento = needs.some(k => CONDIMENTS.includes(k))
    const item = needs.includes(selected) || (condimento && CONDIMENTS.includes(selected)) ? selected : undefined
    const prevComplete = game.complete
    const prevScore = game.score
    const prevErrors = game.errors
    const { nx, ny } = TARGETS[i]
    const key = place(game, i, item)
    if (!key) {
      const mal = game.errors > prevErrors
      pop(mal ? '¡Ese no era!' : needs.length === 1 && condimento ? '¿Qué era? Tocá «?»' : 'Elegí otra cosa', nx,
        Math.max(.22, ny - .08), true)
      sound(mal ? 'splash' : 'ui', false)
      feel.feedback(mal ? 'medium' : 'small')
      if (mal) comentar(item)
      sync()
      return
    }
    const completedPlace = game.complete > prevComplete || i >= SEATS
    const gained = game.score - prevScore
    cursor = i
    // Con el condimento puesto la mano queda vacía: así un doble toque no cuenta como error.
    if (CONDIMENTS.includes(key)) selected = null
    sync()
    fly(i, key, completedPlace)
    sound(key === 'vaso' ? 'splash' : 'pick')
    if (completedPlace) {
      martuActriz.poner('martu-salta', { luego: 'martu-quieto', reinicia: true })
      pop(i >= SEATS ? `¡${ITEMS[key][2]}! +${gained}` : `¡Lugar listo! +${gained}`, nx, Math.max(.22, ny - .07))
      if (!game.asking) {
        zeActionPose = game.pieces === TOTAL ? 'brinda' : 'celebrate'
        zeActionUntil = game.t + (game.pieces === TOTAL ? 9 : 1.1)
      }
    } else {
      pop(`+${gained}`, nx, Math.max(.22, ny - .06))
    }
    if (game.pieces === TOTAL) {
      sound('serveImpact')
      feel.feedback('large', { flash: .22 })
      spark(.5, .5, '#8ff2a2', 28)
      emitHearts(.875, .44, 6)
    }
    update(0)
  }
  function respond() {
    if (!playing() || !answer(game)) return
    replyUntil = game.t + 1.65
    ze.disabled = true
    ze.classList.add('responded')
    zeActor.classList.remove('asking')
    zeActor.classList.add('happy')
    zeActionPose = 'celebrate'
    zeActionUntil = game.t + 1.55
    line.textContent = reply
    face.src = cast.portrait('mami')
    who.textContent = `Calma +25 · Combo ×${game.combo}`
    countdown.hidden = true
    sound('kiss')
    say(reply)
    impact(.86, .42, false, 'medium', zePoseBox)
    emitHearts(.875, .42, 6)
    animate(zePoseBox, [
      { transform: 'scale(1.06,.94)' },
      { transform: 'translateY(-9px) scale(.97,1.05)', offset: .36 },
      { transform: 'scale(1.03,.97)', offset: .76 },
      { transform: 'none' },
    ], 420)
    wasAsking = false
    sync()
  }
  function update(dt) {
    step(game, dt)
    pedidos()
    moverKichi()
    if (zeSay.hidden === false && game.t >= comentarioHasta) zeSay.hidden = true
    if (game.asking) {
      if (!wasAsking) {
        wasAsking = true
        zeSay.hidden = true
        ze.hidden = ze.disabled = countdown.hidden = false
        ze.classList.remove('responded')
        zeActor.classList.add('asking')
        zeActor.classList.remove('happy')
        who.textContent = 'Ze Lois · Respondé'
        face.src = cast.portrait('zelois')
        line.textContent = question
        say(`Ze Lois: ${question}`)
        sound('ui', false)
        feel.haptic('small')
        animate(ze, [{ transform: 'translateX(5px) rotate(2deg)' },
          { transform: 'translateX(-3px) rotate(-1deg)' }, { transform: 'none' }], 320)
        animate(zePoseBox, [
          { transform: 'none' },
          { transform: 'translateY(-7px) rotate(-2deg)', offset: .45 },
          { transform: 'none' },
        ], 300)
      }
      countdown.style.transform = `scaleX(${Math.min(1, (game.askUntil - game.t) / ANSWER_WINDOW)})`
    } else {
      if (wasAsking) {
        // Ze se quedó sin respuesta: aviso chico, que se note sin castigar.
        wasAsking = false
        zeActor.classList.remove('asking')
        sound('ui', false)
        feel.feedback('small')
        sync()
      }
      ze.hidden = game.t >= replyUntil
      if (game.t >= zeActionUntil) zeActor.classList.remove('happy')
    }

    luisa.poner(game.asking ? LUISA.come : game.pieces === TOTAL ? LUISA.beso : game.t < replyUntil ? LUISA.rie : LUISA.idle)
    setZePose(game.asking ? 'talk' : game.t < zeActionUntil && zeActionPose ? zeActionPose : 'idle')
    moverMartu()
  }
  function backdropFx(ctx, w, h, dt) {
    const t = game?.t || 0
    ctx.save()
    // 1) Brillo cálido vivo en las guirnaldas del quincho
    for (const l of lights) {
      const pulse = .22 + .18 * Math.sin(t * 2.4 + l.p)
      const rad = Math.max(14, w * .024)
      const g = ctx.createRadialGradient(l.x * w, l.y * h, 1, l.x * w, l.y * h, rad)
      g.addColorStop(0, `rgba(255, 232, 150, ${pulse.toFixed(2)})`)
      g.addColorStop(1, 'rgba(255, 210, 100, 0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(l.x * w, l.y * h, rad, 0, Math.PI * 2)
      ctx.fill()
    }
    // 2) Motas de sol del mediodía sobre el quincho
    for (const m of motes) {
      const mx = ((m.x + t * m.s) % 1) * w
      const my = (m.y + Math.sin(t * .8 + m.p) * .016) * h
      ctx.globalAlpha = .14 + .1 * Math.sin(t * 1.3 + m.p)
      ctx.fillStyle = '#fff5cc'
      ctx.beginPath()
      ctx.arc(mx, my, m.r, 0, Math.PI * 2)
      ctx.fill()
    }
    // 3) Ondas cálidas al apoyar platos, vasos o fuentes sobre el mantel
    for (let i = ripples.length - 1; i >= 0; --i) {
      const r = ripples[i]
      r.age += dt
      if (r.age >= r.life) { ripples.splice(i, 1); continue }
      const p = r.age / r.life
      ctx.globalAlpha = (1 - p) * .72
      ctx.strokeStyle = r.color
      ctx.lineWidth = Math.max(1.5, 3.2 * (1 - p))
      ctx.beginPath()
      ctx.ellipse(r.x * w, r.y * h, w * (.022 + .045 * p), h * (.016 + .032 * p), 0, 0, Math.PI * 2)
      ctx.stroke()
    }
    // 4) Corazoncitos al responderle a Ze Lois
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (let i = hearts.length - 1; i >= 0; --i) {
      const p = hearts[i]
      p.age += dt
      if (p.age >= p.life) { hearts.splice(i, 1); continue }
      const k = 1 - p.age / p.life
      const x = (p.x + p.vx * p.age + Math.sin(p.age * 7) * .006) * w
      const y = (p.y + p.vy * p.age) * h
      ctx.globalAlpha = Math.min(1, k * 1.4)
      ctx.fillStyle = p.color
      ctx.font = `900 ${Math.round(Math.max(13, h * .034) * (.85 + .3 * (1 - k)))}px sans-serif`
      ctx.fillText('♥', x, y)
    }
    ctx.restore()
  }
  function key(e) {
    const libre = e.target?.tagName !== 'BUTTON'
    if (/^Digit[1-5]$/.test(e.code)) {
      select(items[Number(e.code.at(-1)) - 1])
    } else if (e.code === 'Space' && (game.asking || game.kichi.phase === 'viene')) {
      e.preventDefault()
      if (game.asking) respond()
      else frenar()
    } else if (e.code === 'KeyQ') {
      preguntar(cursor)
    } else if (/^Arrow(Left|Right|Up|Down)$/.test(e.code)) {
      e.preventDefault()
      const stepBy = e.code === 'ArrowLeft' || e.code === 'ArrowUp' ? -1 : 1
      for (let j = 0; j < slots.length; j++) {
        cursor = (cursor + stepBy + slots.length) % slots.length
        if (!slots[cursor].b.disabled) { slots[cursor].b.focus(); break }
      }
    } else if ((e.code === 'Space' || e.code === 'Enter') && libre) {
      e.preventDefault()
      if (!slots[cursor].b.disabled) serve(cursor)
    }
  }
  function destroy() {
    ripples.length = 0
    hearts.length = 0
  }
  for (const [i, { b }] of slots.entries()) on(b, 'focus', () => { cursor = i })
  return {
    start, update, key, destroy, backdropFx, portrait: cast.portrait('zelois'),
    apertura: [ZE.idle, cast.pose('zelois')],
    cierre: s => s.result.flags.mesaLista ? [ZE.celebrate, cast.pose('zelois', 'celebrate')] : [ZE.talk, cast.pose('zelois', 'talk')],
    instructions: [
      'Cada lugar pide un condimento y enseguida lo guarda: ¡acordate! Poné plato, vaso y condimento. «?» te lo repite.',
      'Si viene Kichi, tocalo. Si Ze Lois pregunta por Luisa, contestale.' + (Boolean(win.matchMedia?.('(pointer: coarse)').matches) ? '' : ' Teclado: 1–5, flechas, Enter, Q y Espacio.'),
    ],
    ayuda: 'Elegí en la bandeja y tocá el lugar. «?» repite el pedido. A Kichi frenalo tocándolo.',
    cta: '¡A la mesa!',
    stat: s => `${s.score} pts · ×${s.combo}`,
    summary: s => [
      `${s.complete}/${SEATS} lugares · Ze Lois: ${s.answers}/${s.asked} · Cambiados: ${s.errors} · Kichi se llevó: ${s.kichi.taken}`,
      !s.result.flags.mesaLista ? 'Faltaron cosas. Mirá bien los pedidos del principio.' :
        s.errors || s.kichi.taken ? 'Mesa lista. ¡Las mellis arrancan más tranquilas!' :
          '¡Ni un condimento cambiado! Las mellis arrancan más tranquilas.',
    ],
  }
}
