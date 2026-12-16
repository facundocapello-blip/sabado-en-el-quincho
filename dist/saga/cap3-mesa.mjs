/** Cap. 3 · 12:30 · Poner la mesa. Todas las posiciones se leen de la guía W4. */
import { getChapterMeta } from './contrato.mjs'
import { ELENCO } from './elenco.mjs'
import { mountStage } from './cap1-compras.mjs'
import { TARGETS, ANSWER_WINDOW, createMesa, step, missing, place, answer } from './cap3-reglas.mjs'

const ITEMS = {
  plato: ['plato_cubiertos', '◉', 'Plato', 'Plato + cubiertos'],
  vaso: ['vaso_mesa', '♢', 'Vaso', 'Vaso'],
  ensaladera: ['ensaladera', '☘', 'Ensal.', 'Ensaladera'],
  panera: ['panera', '≋', 'Pan', 'Panera'],
}
const CSS = `
.w4 .tray{display:flex;align-items:stretch;gap:clamp(5px,.7vw,10px);position:absolute;left:var(--edge);bottom:max(8px,env(safe-area-inset-bottom));background:#311c13ed;border-radius:20px;padding:6px;box-shadow:0 5px 15px #160b0880}
.w4 button.dish{min-width:54px;min-height:54px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;width:clamp(74px,11.3vw,122px);height:clamp(59px,14.8vh,96px);border-radius:14px;border:2px solid transparent;background:#fff4d2;font-size:clamp(11px,2.05vh,15px);line-height:1.03}
.w4 .dish .prop{width:clamp(33px,8.5vh,63px);height:clamp(33px,8.5vh,63px)}
.w4 .dish .medallion span{display:none}
.w4 .dish .medallion b{font-size:1.65em}
.w4 .dish[aria-pressed=true]{background:linear-gradient(#fff08b,#ffbf28);border-color:white}
.w4 .dish[aria-pressed=true]:before{content:"";position:absolute;left:calc(50% - 6px);top:-9px;border-bottom:8px solid white;border-left:6px solid transparent;border-right:6px solid transparent}
.w4 .dish:disabled{background:#23614d;color:#fff7df}
.w4 .dish:disabled .prop{opacity:.45}
.w4 .dish:disabled:after{content:"✓";position:absolute;top:8%;color:white;font:900 clamp(21px,5vh,35px)/1 sans-serif;paint-order:stroke fill;-webkit-text-stroke:4px #195441}
.w4 .dish kbd{position:absolute;top:3px;left:5px;font:900 .78em Nuni,sans-serif}
.w4 button.slot{background:none;box-shadow:none!important;position:absolute;transform:translate(-50%,-50%);width:7%;aspect-ratio:1;min-height:44px;min-width:44px;overflow:visible}
.w4 button.slot.shared{width:6.4%}
.w4 .request{position:absolute;z-index:3;display:grid;place-content:center;white-space:nowrap;background:#fff4d2;color:#49281f;border:2px solid #49281f;border-radius:14px;padding:.38em .46em;font-size:clamp(12px,2.35vh,18px);box-shadow:0 3px 0 #63301e80,0 6px 12px #33150955}
.w4 .request:before{content:"";position:absolute;width:7px;height:7px;left:calc(50% - 4px);bottom:-6px;background:inherit;border:solid #49281f;border-width:0 2px 2px 0;transform:rotate(45deg)}
.w4 .eligible .request{background:linear-gradient(#fff0a7,#ffd443)}
.w4 .slot.shared .request{border-radius:30px;color:white;background:#235d4a;border-color:#fff4d2}
.w4 .slot.shared .request:before{border-color:#fff4d2}
.w4 .slot.partial .request{bottom:66%;font-size:clamp(11px,2.1vh,16px);padding:.21em .45em}
.w4 .set-piece{pointer-events:none;position:absolute;width:94%;height:94%;left:3%;top:3%;filter:drop-shadow(0 3px 2px #2f110b75)}
.w4 .set-piece .medallion{font-size:clamp(9px,1.8vh,14px)}
.w4 .set-piece.vaso{width:49%;height:68%;top:-8%;left:70%;z-index:2}
.w4 .set-piece.vaso .medallion{height:80%;background:#c4ecff}
.w4 .set-piece.vaso .medallion span{display:none}
.w4 .set-piece.vaso .medallion b{font-size:1.35em;color:#284879}
.w4 .slot.done:after{position:absolute;bottom:-3%;left:0;content:"✓";display:grid;place-items:center;width:clamp(15px,3.2vh,22px);aspect-ratio:1;color:white;background:#19644b;border-radius:50%;border:2px solid #fff4d2;font:900 clamp(10px,1.8vh,14px)/1 sans-serif}
.w4 .source{position:absolute;left:var(--edge);top:calc(var(--top) + clamp(51px,8vh,60px));color:var(--cream);font-size:clamp(11px,2.2vh,18px);background:var(--deep);border:2px solid #ffe0a955;padding:.43em .72em;border-radius:14px;max-width:45vw}
.w4 .source b{color:#ffdd79}
.w4 button.ze{position:absolute;top:calc(var(--top) + clamp(53px,8vh,62px));right:var(--right);border:3px solid #ffd443;border-radius:22px;padding:.37em .68em .48em .38em;overflow:hidden;display:flex;align-items:center;gap:.52em;text-align:left;max-width:clamp(176px,25vw,273px);background:#331b11f2;color:#fff4d2;filter:drop-shadow(0 4px 3px #29140b88)}
.w4 .ze img{width:clamp(42px,9vh,68px);aspect-ratio:1;flex:none;background:#ffe2ac;object-fit:contain;border-radius:50%;border:2px solid var(--cream)}
.w4 .ze span{font:400 clamp(13px,2.65vh,20px)/1.04 Lilita,sans-serif;display:block}
.w4 .ze small{font:900 .78em/1.2 Nuni,sans-serif;display:block;color:#ffda74;margin-bottom:3px}
.w4 .ze .deadline{position:absolute;bottom:0;height:4px;left:0;width:100%;background:#ffdc65;transform-origin:left}
.w4 .ze.responded{background:#165139;border-color:#a4f796}
@media(max-height:450px){.w4 .tray{padding:4px;border-radius:17px}.w4 button.dish{height:55px}.w4 .dish .prop{width:30px;height:30px}}
@media(max-height:345px){.w4 .tray{bottom:3px}.w4 button.dish{height:54px}.w4 .dish kbd{display:none}.w4 .ze img{width:32px}.w4 button.ze{max-width:166px}.w4 .source{font-size:11px}}
@media(max-width:630px){.w4 .dish kbd{display:none}.w4 .request{padding:.32em .36em;font-size:11px}}
@media(max-width:505px){.w4 .tray{bottom:58px}.w4 button.dish{width:65px}.w4 .source{max-width:38vw}}
`

export function mountChapter(params = {}) {
  return mountStage(params, getChapterMeta('cap3'), CSS, setupTable)
}

function setupTable({ surface, hud, cast, el, image, button, on, prop, position,
  playing, reduce, sound, say, animate, pop, impact }) {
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

  const items = Object.keys(ITEMS)
  const dishes = items.map((key, i) => {
    const data = ITEMS[key]
    const b = button(`tray-${key}`, 'dish', data[3], () => select(key))
    b.append(prop(data), el('span', '', key === 'plato' ? 'Plato + cub.' : data[3]), el('kbd', '', String(i + 1)))
    tray.append(b)
    return b
  })
  const slots = TARGETS.map(({ nx, ny, items }, i) => {
    const name = i < 6 ? `Lugar ${i + 1}` : ITEMS[items[0]][3]
    const b = button(`place-${i}`, 'slot' + (i >= 6 ? ' shared' : ''), name, () => serve(i))
    position(b, nx, ny)
    const symbols = {}
    for (const key of items) {
      const piece = el('span', `set-piece ${key}`)
      piece.append(prop(ITEMS[key]))
      piece.hidden = true
      b.append(piece)
      symbols[key] = piece
    }
    const request = el('span', 'request')
    b.append(request)
    surface.append(b)
    return { b, name, request, symbols }
  })

  let game, selected, wasAsking, replyUntil, cursor
  function start() {
    game = createMesa()
    selected = 'plato'
    cursor = 0
    replyUntil = 0
    wasAsking = false
    ze.hidden = true
    for (const { symbols } of slots) for (const n of Object.values(symbols)) n.hidden = true
    sync()
    return game
  }
  function sync() {
    const wanted = slots.map((_, i) => missing(game, i))
    for (const [i, b] of dishes.entries()) b.disabled = !wanted.some(list => list.includes(items[i]))
    if (dishes[items.indexOf(selected)]?.disabled) selected = items.find((_, i) => !dishes[i].disabled)
    dishes.forEach((b, i) => b.setAttribute('aria-pressed', String(selected === items[i])))
    slots.forEach(({ b, name, request }, i) => {
      const list = wanted[i]
      b.disabled = !list.length
      b.classList.toggle('done', b.disabled)
      b.classList.toggle('eligible', list.includes(selected))
      b.classList.toggle('partial', list.length === 1 && i < 6)
      request.hidden = b.disabled
      const needed = list.includes(selected) ? selected : list[0]
      const desc = { plato: 'Plato', vaso: 'Vaso', panera: 'Pan', ensaladera: 'Ensalada' }
      request.textContent = desc[needed] || ''
      b.setAttribute('aria-label', b.disabled ? `${name} listo` :
        `${name}: ${list.map(k => ITEMS[k][3]).join(' y ')}`)
    })
    progress.textContent = `${game.complete}/6 lugares · ${game.pieces}/14 piezas`
    detail.textContent = game.answers > 0 ? ` · Calma +${game.calm}` : ''
  }
  function select(key) {
    if (!playing() || game.result || dishes[items.indexOf(key)].disabled) return
    selected = key
    sound('ui')
    sync()
    say(`${ITEMS[key][3]}: elegí un lugar`)
  }

  // La pieza real anima su propio trayecto. El destino ya está anclado al
  // mantel y sigue ahí si gira la pantalla durante el vuelo.
  function fly(index, key) {
    const piece = slots[index].symbols[key]
    piece.hidden = false
    const { nx, ny } = TARGETS[index]
    if (reduce) return
    const origin = dishes[items.indexOf(key)].getBoundingClientRect()
    const dest = piece.getBoundingClientRect()
    const dx = (origin.left + origin.width / 2) - (dest.left + dest.width / 2)
    const dy = (origin.top + origin.height / 2) - (dest.top + dest.height / 2)
    const peak = Math.min(150, Math.max(36, Math.abs(dy) * .46))
    const frames = [{ transform: `translate(${dx}px,${dy}px) scale(.76,.59)`, offset: 0 }]
    for (let j = 0; j <= 12; j++) {
      const t = j / 12
      const y = dy * (1 - t) - 4 * t * (1 - t) * peak
      frames.push({
        transform: `translate(${dx * (1-t)}px,${y}px) rotate(${-12 * Math.sin(t * Math.PI)}deg) scale(${.86 + .14*t})`,
        offset: .08 + .70 * t,
      })
    }
    frames.push({ transform: 'scale(1.16,.83)', offset: .84 }, { transform: 'scale(.96,1.06)', offset: .93 }, { transform: 'none', offset: 1 })
    piece.style.zIndex = '5'
    const a = piece.animate?.(frames, { duration: 440, easing: 'linear' })
    if (!a) return
    a.oncancel = () => { piece.style.zIndex = '' }
    a.onfinish = () => {
      piece.style.zIndex = ''
      if (piece.isConnected && !piece.hidden) impact(nx, ny)
    }
  }

  function serve(i) {
    if (!playing() || game.result) return
    const needs = missing(game, i)
    if (!needs.length) return
    const key = place(game, i, needs.length === 1 ? undefined : selected)
    if (!key) {
      pop('¡Elegí plato o vaso!', TARGETS[i].nx, TARGETS[i].ny, true)
      sound('ui', false)
      return
    }
    cursor = i
    fly(i, key)
    sound(key === 'vaso' ? 'splash' : 'pick')
    sync()
    if (game.pieces === 14) sound('serveImpact')
    update(0)
  }
  function respond() {
    if (!playing() || !answer(game)) return
    replyUntil = game.t + 1.6
    ze.disabled = true
    ze.classList.add('responded')
    line.textContent = reply
    who.textContent = `Calma +25 · Combo ×${game.combo}`
    countdown.hidden = true
    sound('kiss')
    say(reply)
    impact(.85, .26)
    wasAsking = false
    sync()
  }
  function update(dt) {
    step(game, dt)
    if (game.asking) {
      if (!wasAsking) {
        wasAsking = true
        ze.hidden = ze.disabled = countdown.hidden = false
        ze.classList.remove('responded')
        who.textContent = 'Ze Lois · Respondé'
        line.textContent = question
        say(`Ze Lois: ${question}`)
        sound('ui', false)
        animate(ze, [{ transform: 'translateX(5px) rotate(2deg)' },
          { transform: 'translateX(-3px) rotate(-1deg)' }, { transform: 'none' }], 320)
      }
      countdown.style.transform = `scaleX(${Math.min(1, (game.askUntil - game.t) / ANSWER_WINDOW)})`
    } else {
      if (wasAsking) { wasAsking = false; sync() }
      ze.hidden = game.t >= replyUntil
    }
  }
  function key(e) {
    if (/^Digit[1-4]$/.test(e.code)) {
      select(items[Number(e.code.at(-1)) - 1])
    } else if (e.code === 'Space' && game.asking) {
      e.preventDefault()
      respond()
    } else if (/^Arrow(Left|Right|Up|Down)$/.test(e.code)) {
      e.preventDefault()
      const stepBy = e.code === 'ArrowLeft' || e.code === 'ArrowUp' ? -1 : 1
      for (let j = 0; j < slots.length; j++) {
        cursor = (cursor + stepBy + slots.length) % slots.length
        if (!slots[cursor].b.disabled) { slots[cursor].b.focus(); break }
      }
    } else if ((e.code === 'Space' || e.code === 'Enter') && e.target?.tagName !== 'BUTTON') {
      e.preventDefault()
      const next = slots.findIndex((_, i) => missing(game, i).includes(selected))
      if (next >= 0) serve(next)
    }
  }
  for (const [i, { b }] of slots.entries()) on(b, 'focus', () => { cursor = i })
  return {
    start, update, key, portrait: cast.portrait('zelois'),
    endPortrait: s => cast.pose('zelois', s.result.flags.mesaLista ? 'celebrate' : 'talk'),
    instructions: [
      'Elegí de la bandeja y tocá un lugar. Si le falta una sola cosa, tocá el globo directamente.',
      'Cuando Ze Lois pregunte por Luisa, tocá su tarjeta. Teclado: 1–4, flechas y Enter. Espacio para responder.',
    ],
    cta: '¡A la mesa!',
    stat: s => `${s.score} pts · ×${s.combo}`,
    summary: s => [
      `${s.complete}/6 lugares · ${s.pieces}/14 piezas · Ze Lois: ${s.answers}/${s.asked}`,
      s.result.flags.mesaLista ? 'Mesa lista. ¡Las mellis arrancan más tranquilas!' : 'Acordate de los seis vasos y las dos fuentes del centro.',
    ],
  }
}
