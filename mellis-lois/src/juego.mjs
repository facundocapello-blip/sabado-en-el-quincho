import { crearMotor, trs, mul } from './esqueleto.mjs'
import { Lois, PISO, CASA } from './lois.mjs'
import { Melli, SILLA } from './mellis.mjs'
import { utileria, CELDA } from './utileria.mjs'
import { createAudio } from './audio.mjs'
import { elegir } from './variantes.mjs'
import { LADOS, crear, avanzar, tocar, frenar, sacar, enZona, avance, multi } from './reglas.mjs'

const par = new URLSearchParams(location.search)
const LENTO = Math.min(1, Math.max(.05, Number(par.get('lento')) || 1))
const SEMILLA = par.has('semilla') ? Number(par.get('semilla')) : null
// ?v=a tranquila, ?v=b intermedia, ?v=base la 1.0.3; sin nada, B (o la que se haya fijado al armar).
const PEDIDA = par.get('v') ?? (typeof VARIANTE === 'undefined' ? '' : VARIANTE)
const V = elegir(PEDIDA), R = V.regla, TQ = V.toque
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
const $ = (q) => document.querySelector(q)
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const suave = (u) => { u = lim(u); return u * u * (3 - 2 * u) }
const mez = (a, b, u) => a + (b - a) * u
const RECORD = 'quincho.mellis-lois.record'
const leerRecord = () => { try { return Number(localStorage.getItem(RECORD)) || 0 } catch { return 0 } }
const guardarRecord = (n) => { try { localStorage.setItem(RECORD, String(n)) } catch { /* modo privado */ } }

const audio = createAudio()
const son = (n, ...a) => { try { audio[n]?.(...a) } catch { /* el sonido nunca frena el juego */ } }
const lienzo = $('#lienzo')

const cargar = (src) => new Promise((ok, mal) => {
  const i = new Image()
  i.onload = () => i.decode().then(() => ok(i), () => ok(i))
  i.onerror = () => mal(new Error('imagen')); i.src = src
})
const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
function abrirRig(d) {
  for (const r of Object.values(d.poses)) { r.v = new Int16Array(b64(r.v).buffer); r.i = new Uint16Array(b64(r.i).buffer); r.bi = b64(r.bi); r.bw = b64(r.bw) }
  return d
}

async function iniciar() {
  const motor = crearMotor(lienzo)
  if (!motor) { $('#titulo p').textContent = 'Este navegador no tiene WebGL.'; return }
  const img = Object.fromEntries(await Promise.all(Object.keys(A.img).map(async (n) => [n, await cargar(A.img[n])])))
  const texFondo = motor.textura(img.fondo, false)
  const texLois = motor.textura(img.lois, true), texMellis = motor.textura(img.mellis, true), texUti = motor.textura(utileria(img), true)

  // ---------- Estado de la vista ----------
  let s = crear({ seed: 1, regla: R })
  let jugando = false, pausado = false, terminado = false
  let congela = 0, trauma = 0, tSac = 0, reloj = 0
  let comidas = [], vuelos = [], esp = null
  const chispas = Array.from({ length: 90 }, () => ({ vida: 0 }))
  let iChispa = 0
  const lois = new Lois(motor, abrirRig(A.lois), texLois, alLois, V.lois)
  const rigM = abrirRig(A.mellis)
  const mellis = { ema: new Melli(motor, rigM, texMellis, 'ema', R, V.melli), valen: new Melli(motor, rigM, texMellis, 'valen', R, V.melli) }

  // ---------- Cámara ----------
  const SALE = TQ ? .32 : .19 // lo que tarda la cuchara en irse
  let W = 0, H = 0, esc = 1, dpr = 1, camX = 640, camY = 396
  function medir() {
    const r = lienzo.getBoundingClientRect()
    dpr = Math.min(2, devicePixelRatio || 1)
    W = Math.max(1, r.width); H = Math.max(1, r.height)
    // Llena la pantalla; en pantallas angostas recorta los costados, nunca a las mellis.
    esc = Math.max(W / 1280, Math.min(H / 600, W / 860))
    const w = Math.round(W * dpr), h = Math.round(H * dpr)
    if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h }
    const medio = H / esc / 2
    camY = medio >= 360 ? 360 : 704 - medio
  }
  new ResizeObserver(medir).observe(lienzo); medir()
  const aPantalla = (x, y) => [(x - camX) * esc + W / 2, (y - camY) * esc + H / 2]
  const aMundo = (x, y) => [(x - W / 2) / esc + camX, (y - H / 2) / esc + camY]

  // ---------- Efectos ----------
  function chispa(celda, x, y, n, o = {}) {
    if (reduce) n = Math.ceil(n / 3); else if (TQ) n = Math.ceil(n * TQ.chispas)
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - .5) * (o.abre ?? 2.4), v = (o.v ?? 300) * (.5 + Math.random() * .7)
      Object.assign(chispas[iChispa = (iChispa + 1) % chispas.length], {
        celda, x: x + (Math.random() - .5) * (o.ancho ?? 10), y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: o.g ?? 900,
        r: Math.random() * 6, vr: (Math.random() - .5) * (o.gira ?? 9), s: (o.s ?? 22) * (.7 + Math.random() * .6),
        vida: o.vida ?? .6, total: o.vida ?? .6, crece: o.crece ?? 0, roce: o.roce ?? 0,
      })
    }
  }
  const sacudir = (n) => { if (!reduce) trauma = Math.min(1, trauma + n * (TQ?.sacude ?? 1)) }
  const frenazo = (n) => { if (!reduce) congela = Math.max(congela, n * (TQ?.frena ?? 1)) }
  const carteles = Array.from({ length: 6 }, () => { const n = document.createElement('div'); n.className = 'cartel'; $('#capa').append(n); return n })
  let iCartel = 0
  function cartel(texto, x, y, clase = '', dura = 950) {
    const n = carteles[iCartel = (iCartel + 1) % carteles.length], [px, py] = aPantalla(x, y)
    n.getAnimations().forEach((a) => a.cancel())
    n.textContent = texto; n.className = 'cartel ' + clase
    const b = `translate(${lim(px, 70, W - 70)}px,${Math.max(66, py)}px) translate(-50%,-50%)`
    n.animate([
      { transform: b + ' translateY(0px) scale(.4)', opacity: 0 },
      { transform: b + ' translateY(-6px) scale(1.18)', opacity: 1, offset: clase === 'grande' ? .07 : .16 },
      { transform: b + ' translateY(-10px) scale(1)', opacity: 1, offset: clase === 'grande' ? .13 : .3 },
      { transform: b + ' translateY(-18px) scale(1)', opacity: 1, offset: clase === 'grande' ? .93 : .75 },
      { transform: b + ' translateY(-32px) scale(1)', opacity: 0 },
    ], { duration: dura / LENTO, easing: clase === 'grande' ? 'linear' : 'ease-out', fill: 'both' })
  }
  const aviso = $('#aviso')
  let avisoHasta = 0
  function avisar(t, seg = 1.6, clase = '') { aviso.textContent = t; aviso.className = 'ver ' + clase; avisoHasta = reloj + seg }

  // ---------- HUD: solo se toca cuando cambia ----------
  const visto = {}
  const pone = (k, v, f) => { if (visto[k] !== v) { visto[k] = v; f(v) } }
  function hud() {
    pone('p', s.puntos, (v) => { $('#puntos').textContent = v.toLocaleString('es-AR') })
    pone('c', s.combo, (v) => {
      const n = $('#racha'); n.hidden = v < 2
      n.textContent = `★ ${v} seguidas` + (multi(s) > 1 ? ` · ×${multi(s)}` : '')
      if (v >= 2) n.animate([{ transform: 'scale(1.22)' }, { transform: 'scale(1)' }], { duration: 220 / LENTO, easing: 'cubic-bezier(.3,1.6,.5,1)' })
    })
    const n = s.enojo >= 67 ? 2 : s.enojo >= 34 ? 1 : 0
    pone('e', Math.round(s.enojo), (v) => { $('#enojo i').style.transform = `scaleX(${v / 100})`; $('#enojo').dataset.n = n })
    pone('k', n, () => { $('#kichi').src = A.img['kichi' + n] })
    if (avisoHasta && reloj > avisoHasta) { avisoHasta = 0; aviso.className = '' }
  }

  // ---------- Lois ----------
  const polvo = (x, n, v, o) => chispa('polvo', x, PISO - 4, n, { abre: 3.1, v, g: -45, s: 44, vida: .42, crece: 1.3, ancho: 90, ...o })
  function alLois(e, x, y) {
    if (e === 'despega') { polvo(x, 5, 120); son('ui', false) }
    if (e === 'aterriza') { polvo(x, 9, TQ ? 130 : 190); son('kick'); sacudir(.28) }
    if (e === 'paso') { son('step', false); polvo(x, 1, 40, { s: 24, vida: .3 }) }
    if (e === 'atrapa') {
      const c = comidas.find((q) => q.lois)
      if (!c) return
      comidas.splice(comidas.indexOf(c), 1)
      chispa(c.tipo === 'carne' ? 'polvo' : 'miga', x, y, 8, { v: 260, abre: 5, s: 17, vida: .5 })
      frenazo(.055); sacudir(.12)
      son('loisBark')
      cartel(c.premio ? '¡Para Lois!' : '¡Ñam!', x, y - 74, c.premio ? 'bien' : 'lois', TQ ? 1300 : 950)
    }
    if (e === 'trago') son('ui', true)
  }
  function tirar(tipo, x, y, hx, hy, premio = false) {
    const t = lois.robar(hx, hy)
    if (t != null && TQ) {
      // El puré queda al borde de la bandeja mientras Lois lo mira y se prepara; lo demás va por arriba.
      const pure = tipo === 'pure'
      comidas.push({ tipo, x0: x, y0: y, x1: hx, y1: hy, t: 0, dur: t, sale: pure ? Math.max(0, t - .5) : 0, arco: pure ? 62 : 150, lois: true, premio, g: Math.random() * 6 })
      return
    }
    if (t != null) { comidas.push({ tipo, x0: x, y0: y, x1: hx, y1: hy, t: 0, dur: t, arco: 70, lois: true, premio, g: Math.random() * 6 }); return }
    // Lois está en el aire: cae al piso y la va a buscar después.
    const px = CASA + Math.sign(hx - CASA) * 95 + (Math.random() - .5) * 30
    const c = { tipo, x0: x, y0: y, x1: px, y1: PISO - 8, t: 0, dur: .62, arco: 120, piso: true, g: Math.random() * 6 }
    comidas.push(c)
    lois.comerPiso(px, () => { comidas = comidas.filter((q) => q !== c); chispa('miga', px, PISO - 12, 5, { v: 160, s: 14, vida: .4 }); son('pick') })
  }

  // ---------- Eventos de las reglas ----------
  // Con las variantes nuevas la comida se cae de la bandeja, no de la cara.
  const bandeja = (q) => TQ ? [SILLA[q] + mellis[q].lado * 78, 424] : mellis[q].boca
  let yaPidio = false, yaComio = false
  function atender() {
    for (const e of sacar(s)) {
      const m = e.quien && mellis[e.quien], l = m?.lado
      switch (e.tipo) {
        case 'pide':
          son('ui', false); m.golpe(1.2)
          if (!yaPidio) { yaPidio = true; TQ ? avisar('Tocá a la que pide', 9) : avisar('Tocá a la que pide. ¡En dorado vale ★!', 3.2) }
          break
        case 'cuchara':
          vuelos.push({ q: e.quien, t: 0, puntos: e.puntos })
          if (TQ) { // el premio llega cuando la cuchara llega a la boca
            son('ui', true)
            if (!yaComio) { yaComio = true; avisar('¡En dorado vale ★!', 2.6) }
            break
          }
          cartel((e.justo ? '★ ' : '') + '+' + e.puntos, m.centro[0], 226, e.justo ? 'bien' : '')
          if (e.justo) { chispa('estrella', m.centro[0], 300, 5, { v: 330, s: 26 }); son('pick') } else son('ui', true)
          if (e.justo && s.combo % 5 === 0) { lois.festejar(); avisar(`¡Racha de ${s.combo}!`, 1.2, 'bien'); son('fanfare', 2) }
          break
        case 'come':
          if (TQ) {
            const v = vuelos.find((q) => q.q === e.quien)
            if (v) cartel((e.justo ? '★ ' : '') + '+' + v.puntos, m.centro[0], 226, e.justo ? 'bien' : '', 1300)
            m.golpe(2.4)
            if (e.justo) { chispa('estrella', m.centro[0], 262, 5, { v: 270, s: 24, g: 520, vida: .7 }); son('pick') }
            if (e.justo && s.combo > 0 && s.combo % 5 === 0) { lois.festejar(); avisar(`¡Racha de ${s.combo}!`, 1.8, 'bien'); son('fanfare', 2) }
            else if (s.bocados % 2 === 0) lois.pedir()
            break
          }
          m.golpe(-2.6); chispa('miga', ...m.boca, 3, { v: 170, s: 11, vida: .4 }); break
        case 'todavia': m.negar(); cartel('¡Todavía no!', m.centro[0], 226, '', 1100); son('ui', false); break
        case 'roba':
          if (TQ) { // la reacción es la de Lois: ni sacudida ni bocina, el cartel aparece cuando la atrapa
            if (m) { m.golpe(2); tirar('pure', ...bandeja(e.quien), CASA - l * 92, 372); son('splash', false) } else { tirar('porcion', CASA, 300, CASA + (lois.x < CASA ? 24 : -24), 365); son('splash', false) }
            if (e.motivo === '¡Todavía no!') cartel(e.motivo, m.centro[0], 226, '', 1100)
            break
          }
          if (m) { m.golpe(3); tirar('pure', ...m.boca, CASA - l * 92, 372); son('splash') } else tirar('porcion', CASA, 300, CASA + (lois.x < CASA ? 24 : -24), 365)
          cartel(e.motivo, m ? m.centro[0] : CASA, 226, 'mal')
          sacudir(.22); son('lose')
          break
        case 'falla':
          cartel(e.motivo, m.centro[0], 226, 'mal'); sacudir(.4); if (!TQ || esp?.tipo !== 'vaso') son('lose')
          if (esp?.tipo === 'vaso') { chispa('gota', esp.x, PISO - 26, 16, { v: 420, s: 19 }); son('splash', false); lois.asustar() }
          break
        case 'especial':
          if (e.que === 'comparte') { avisoHasta = reloj; cartel('¡HAY QUE COMPARTIR!', 640, 270, 'grande', R.comparte * 1000); son('ui', true); break }
          esp = { tipo: e.que, quien: e.quien, x: 640, y: 300, r: 0, u: 0, v: 0 }
          son('ui', true)
          avisar({ vaso: '¡Atajá el vaso!', tenedor: '¡Frená el tenedor!', pizza: matchMedia('(pointer:coarse)').matches ? '¡Pizza! Tocá a las dos juntas' : '¡Pizza! Tocá a las dos: ← y →' }[e.que], 1.8, 'ojo')
          break
        case 'frenado':
          avisoHasta = reloj; cartel('+' + e.puntos, esp.x, esp.y - 70, 'bien'); son('serveImpact'); frenazo(.05); sacudir(.18)
          chispa('estrella', esp.x, esp.y, 6, { v: 320, abre: 6, s: 22 })
          // La carne frenada es el premio de Lois.
          if (e.que === 'tenedor') tirar('carne', esp.x, esp.y, CASA - l * 70, 372, true)
          break
        case 'mitad': mellis[e.quien].golpe(2); son('ui', true); break
        case 'beso':
          son('fanfare', 3); avisoHasta = reloj; cartel('¡Besos! +' + e.puntos, 640, 250, 'bien'); sacudir(.2)
          lois.festejar()
          break
        case 'fin': terminar(); break
      }
    }
  }

  // ---------- Mundo ----------
  function mundo(dt) {
    reloj += dt
    for (const c of comidas) c.t = Math.min(c.dur, c.t + dt)
    for (const v of vuelos) v.t += dt
    vuelos = vuelos.filter((v) => v.t < R.vuela + SALE + .05)
    for (const p of chispas) if (p.vida > 0) {
      const f = Math.exp(-p.roce * dt)
      p.vida -= dt; p.vy += p.g * dt; p.vx *= f; p.vy *= f
      p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt
    }
    moverEspecial()
    // Miradas: lo más urgente primero.
    const com = comidas.find((c) => !c.piso || c.t < c.dur), cu = vuelos.at(-1)
    const foco = com ? posComida(com) : esp ? [esp.x, esp.y] : cu ? posCuchara(cu) : null
    let pide = null
    for (const q of LADOS) if (s.mellis[q].fase === 'pide' && (!pide || avance(s.mellis[q]) > avance(s.mellis[pide]))) pide = q
    lois.mirar = foco ? { x: foco[0], y: foco[1] } : pide ? { x: mellis[pide].centro[0], y: 380 } : null
    lois.interes = com || esp || (TQ && cu && cu.t < R.vuela) ? 1 : pide ? .35 + .5 * avance(s.mellis[pide]) : .15
    for (const q of LADOS) {
      const mia = vuelos.find((v) => v.q === q)
      const o = mia ? posCuchara(mia) : foco || (lois.estado !== 'reposo' ? [lois.x, PISO - 150 - lois.alt] : null)
      mellis[q].mirar = o ? { x: o[0], y: o[1] } : null
      mellis[q].comparte = s.especial?.tipo === 'comparte'
      mellis[q].avanzar(dt, s.mellis[q], terminado)
    }
    lois.avanzar(dt)
  }
  function posComida(c) {
    const e = c.sale ?? 0, u = lim((c.t - e) / (c.dur - e))
    return [mez(c.x0, c.x1, u), mez(c.y0, c.y1, c.piso ? u * u : u) - c.arco * Math.sin(Math.PI * u)]
  }
  function posCuchara(v) {
    const m = mellis[v.q], l = m.lado
    let [bx, by] = m.boca
    if (TQ) { bx += l * 13; by += 5 } // entra por el costado: no tapa la cara
    const u = lim(v.t / R.vuela), k = Math.min(1, u * u * (2.2 - 1.2 * u)), w = suave((v.t - R.vuela - .05) / SALE)
    return [bx + l * (250 * (1 - k) + 190 * w), by - 190 * (1 - k) ** 1.6 + 34 * Math.sin(Math.PI * k) + 30 * w - 90 * w * w]
  }
  function moverEspecial() {
    const e = s.especial
    if (!e) { esp = null; return }
    if (!esp) return
    const l = e.quien ? mellis[e.quien].lado : 0, cx = e.quien ? SILLA[e.quien] : 640
    const u = e.lista && e.tipo !== 'pizza' ? e.alFrenar : lim(e.e / e.dur), v = e.lista ? lim(e.e / e.dur) : 0
    esp.u = u; esp.lista = e.lista; esp.v = v
    if (e.tipo === 'vaso') {
      // Sale de la bandeja, sube girando y cae cerca del centro.
      esp.x = cx + l * (96 + 74 * u)
      esp.y = 440 - 200 * Math.sin(Math.PI * Math.min(1, u * .94)) + 210 * u ** 3
      esp.r = l * u * 8.2
    } else if (e.tipo === 'tenedor') {
      esp.x = cx - l * (330 - 196 * suave(u * 1.25)); esp.y = 372 - 30 * Math.sin(Math.PI * u) + 5 * Math.sin(e.e * 11)
      esp.r = .06 * Math.sin(e.e * 9)
      if (e.lista) { esp.x -= l * 260 * suave(v); esp.r -= l * .7 * v }
    } else {
      const k = 1 - (1 - lim(e.e / .45)) ** 3
      esp.y = e.lista ? 300 : mez(-120, 300, k) + 8 * Math.sin(e.e * 5)
      esp.r = e.e * .5
      // Cuando las dos ya mordieron su porción, los besos salen de la boca hacia arriba.
      if (e.lista && v >= .42 && !esp.besos) {
        esp.besos = true; son('kiss')
        for (const q of LADOS) chispa('corazon', ...mellis[q].boca, 8, { v: 470, abre: .55, ancho: 60, g: -160, s: 38, vida: 1.3, gira: 1.5, roce: 1.5 })
      }
    }
  }

  // ---------- Dibujo ----------
  const uv = ([x, y, w, h]) => [x / 1024, y / 512, w / 1024, h / 512]
  function sello(n, x, y, alto, r = 0, sx = 1, alfa = 1, ax = .5, ay = .5) {
    const c = CELDA[n], k = alto / c[3], w = c[2] * k
    motor.imagen(texUti, mul(trs(x, y, r, sx, 1), [w, 0, 0, alto, -w * ax, -alto * ay]), uv(c), alfa)
  }
  function cuchara(v) {
    const l = mellis[v.q].lado, [x, y] = posCuchara(v)
    // El ancla es el puré; el mango queda hacia el centro de la mesa.
    sello(v.t < R.vuela ? 'cuchara' : 'vacia', x, y, 100, l * (.35 - .5 * lim(v.t / R.vuela)), l, 1 - suave((v.t - R.vuela - SALE * .63) / (SALE * .63)), .27, .76)
  }
  function unaComida(c) {
    const [x, y] = posComida(c), quieta = c.piso && c.t >= c.dur
    sello(c.tipo, x, y, c.tipo === 'porcion' ? 78 : c.tipo === 'carne' ? 58 : 46, quieta ? 0 : TQ ? Math.max(0, c.t - (c.sale ?? 0)) * 5 : c.g + c.t * 9)
  }
  const rojo = [.95, .25, .16], dorado = [1, .83, .26], crema = [1, .96, .84]
  function anillos(px) {
    for (const q of LADOS) {
      const m = s.mellis[q], c = mellis[q].centro
      if (m.fase === 'pide') {
        const a = avance(m), z = enZona(m)
        const r = 94 * (z ? 1 + .045 * Math.sin(reloj * (TQ ? 8 : 22)) : 1) * mez(.7, 1, suave(m.e / .12))
        motor.anillo(...c, r, a, R.zona, a > .88 ? rojo : z ? dorado : crema, lim(m.e / .1), px)
      } else if (s.especial?.tipo === 'pizza' && !s.especial.lista) {
        const ya = s.toques[q] !== undefined && s.t - s.toques[q] < R.dosManos
        motor.anillo(...c, 94 * (1 + .05 * Math.sin(reloj * (TQ ? 6 : 12))), 1 - s.especial.e / s.especial.dur, 2, ya ? [.45, .9, .5] : [.97, .5, .62], 1, px)
      }
    }
  }
  function especial(px) {
    const { x, y, u, v, r, tipo, lista } = esp
    if (tipo === 'pizza') {
      motor.mancha(x, y + 6, 230, 230, [.15, .06, .02], .35 * (1 - v))
      if (!lista) sello('pizza', x, y, 150, r)
      else if (v < .5) for (const q of LADOS) {
        const k = suave(v * 2.4), b = mellis[q].boca
        sello('porcion', mez(640, b[0], k), mez(300, b[1], k) - 60 * Math.sin(Math.PI * k), 74 * (1 - .5 * k), k * 5, 1, 1 - suave((k - .85) / .15))
      }
      return
    }
    if (!lista) motor.anillo(x, y, 70, 1 - u, 2, u > .7 ? rojo : dorado, .95, px * 1.3)
    if (tipo === 'vaso') {
      if (!lista) motor.mancha(x, PISO - 8, 60 + 60 * u, 22, [.12, .05, .02], .2 + .4 * u)
      sello('vaso', x, y - 40 * Math.sin(Math.PI * v), 112 * (1 + .25 * Math.sin(Math.PI * lim(v * 2))), r + v * 6, 1, 1 - suave((v - .5) / .5))
    } else {
      // El mango viene de afuera de la mesa; la carne apunta a la boca.
      const l = mellis[esp.quien].lado
      sello('tenedor', x, y, 150, l * .5 + r, l, 1 - suave((v - .6) / .4), .66, .24)
    }
  }
  function dibujar() {
    const t2 = trauma * trauma, tx = 15 * t2 * Math.sin(tSac * 51), ty = 11 * t2 * Math.sin(tSac * 69)
    const kx = 2 * esc / W, ky = -2 * esc / H, px = 1.2 / (94 * esc * dpr)
    motor.cuadro(lienzo.width, lienzo.height, [kx, 0, 0, ky, -(camX + tx) * kx, -(camY + ty) * ky])
    // El fondo es apenas más grande que la pantalla para que la sacudida no muestre el borde.
    motor.imagen(texFondo, [1312, 0, 0, 738, -16, -6])
    for (const q of LADOS) mellis[q].sombra()
    for (const q of LADOS) mellis[q].dibujar()
    if (jugando) anillos(px)
    lois.sombra()
    for (const c of comidas) if (c.piso) unaComida(c)
    lois.dibujar()
    if (esp) especial(px)
    for (const c of comidas) if (!c.piso) unaComida(c)
    for (const v of vuelos) cuchara(v)
    for (const p of chispas) if (p.vida > 0) {
      const a = p.vida / p.total
      sello(p.celda, p.x, p.y, p.s * (1 + p.crece * (1 - a)), p.r, 1, p.celda === 'polvo' ? .55 * a : lim(a * 2.2))
    }
  }

  // ---------- Partida ----------
  const modo = (m) => { document.body.dataset.modo = m; for (const n of ['titulo', 'pausa', 'final']) $('#' + n).hidden = n !== m }
  function empezar() {
    son('unlock'); son('ui', true); son('ambience', 'game')
    s = crear({ seed: SEMILLA ?? Math.floor(Math.random() * 2 ** 32), regla: R })
    comidas = []; vuelos = []; esp = null; congela = trauma = 0
    for (const p of chispas) p.vida = 0
    lois.reiniciar(); for (const q of LADOS) mellis[q].reiniciar()
    jugando = true; pausado = terminado = false
    modo('juega')
    if (vertical.matches) pausar()
  }
  function terminar() {
    jugando = false; terminado = true
    const antes = leerRecord(), nuevo = s.puntos > antes
    if (nuevo) guardarRecord(s.puntos)
    $('#kichifin').src = A.img.kichi2
    $('#final h1').textContent = nuevo ? '¡Récord!' : '¡Se armó!'
    $('#final .total').textContent = s.puntos.toLocaleString('es-AR')
    $('#final .detalle').innerHTML = `<b>${s.bocados}</b> bocados · <b>${s.estrellas}</b> ★ justos · racha de <b>${s.mejorCombo}</b><br>Lois se comió <b>${s.robos}</b>` + (nuevo ? '' : ` · récord ${antes.toLocaleString('es-AR')}`)
    son(nuevo ? 'fanfare' : 'lose', 3)
    setTimeout(() => { if (terminado) { modo('final'); $('#otra').focus({ preventScroll: true }) } }, 1100)
  }
  function pausar() {
    if (!jugando || pausado) return
    pausado = true; modo('pausa'); son('ambience', ''); rotular(); $('#seguir').focus({ preventScroll: true })
  }
  function seguir() {
    if (!pausado || vertical.matches) return
    pausado = false; modo('juega'); son('unlock'); son('ambience', 'game')
  }
  const rotular = () => { $('#sonido').textContent = audio.isMuted?.() ? 'Sonido: no' : 'Sonido: sí' }
  const silencio = () => { son('toggleMute'); rotular() }

  // ---------- Entrada ----------
  function onda(x, y) {
    const n = $('#onda')
    n.getAnimations().forEach((a) => a.cancel())
    n.animate([{ transform: `translate(${x}px,${y}px) scale(.3)`, opacity: .9 }, { transform: `translate(${x}px,${y}px) scale(1.2)`, opacity: 0 }], { duration: 260 / LENTO, easing: 'ease-out' })
  }
  lienzo.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || !jugando || pausado) return
    e.preventDefault()
    son('unlock')
    const r = lienzo.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, [x, y] = aMundo(px, py)
    onda(px, py)
    const q = LADOS.find((n) => Math.abs(x - SILLA[n]) < 165 && y > 190)
    const enLois = Math.abs(x - lois.x) < 90 && y > 420
    if (esp && esp.tipo !== 'pizza' && !esp.lista && Math.hypot(x - esp.x, y - esp.y) < Math.max(92, 46 / esc)) frenar(s)
    else if (q && !(enLois && Math.abs(x - SILLA[q]) > 130)) tocar(s, q, { mouse: e.pointerType === 'mouse' })
    else if (enLois) {
      lois.mimar()
      if (lois.estado === 'mimo') { chispa('corazon', lois.x, 440, 3, { v: 170, g: -90, s: 26, vida: .9, gira: 2, roce: 1.4 }); son('loisBark') }
    }
    atender()
  })
  addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return
    if (e.code === 'Escape' || e.code === 'KeyP') { pausado ? seguir() : pausar(); return }
    if (e.code === 'KeyM') { silencio(); return }
    if (!jugando || pausado) return
    const q = { ArrowLeft: 'ema', KeyA: 'ema', Digit1: 'ema', ArrowRight: 'valen', KeyD: 'valen', Digit2: 'valen' }[e.code]
    if (q) tocar(s, q)
    else if (['Space', 'ArrowUp', 'Enter'].includes(e.code)) frenar(s)
    else return
    e.preventDefault(); atender()
  })
  const vertical = matchMedia('(orientation:portrait) and (max-width:700px)')
  vertical.addEventListener('change', () => { if (vertical.matches) pausar() })
  document.addEventListener('visibilitychange', () => { if (document.hidden) pausar() })
  for (const [id, f] of [['jugar', empezar], ['otra', empezar], ['seguir', seguir], ['de-nuevo', empezar], ['bpausa', pausar], ['sonido', silencio]]) $('#' + id).addEventListener('click', f)
  addEventListener('contextmenu', (e) => e.preventDefault())
  lienzo.addEventListener('webglcontextlost', () => location.reload())

  // ---------- Bucle ----------
  // En la portada Lois se luce sola.
  let proxPaseo = 1.4, nPaseo = 0
  function paseo() {
    if (reloj < proxPaseo) return
    proxPaseo = reloj + (V.lois?.paseo ?? 3.4)
    const q = LADOS[nPaseo++ % 2]
    tirar('pure', ...bandeja(q), CASA - mellis[q].lado * 92, 372); mellis[q].golpe(2.5)
  }
  function paso(real) {
    // El freno del impacto corta el tiempo del juego, no el de la cámara.
    let dt = real
    if (congela > 0) { congela -= real; dt = real * .08 }
    trauma = Math.max(0, trauma - real * 1.9); tSac += real
    if (jugando) { avanzar(s, dt); atender() } else if (!terminado) paseo()
    mundo(dt)
    dibujar(); hud()
  }
  let ultimo = 0
  function cuadro(t) {
    requestAnimationFrame(cuadro)
    const real = Math.min(.05, ultimo ? (t - ultimo) / 1000 : 0) * LENTO
    ultimo = t
    if (!pausado) paso(real)
  }
  // Ensayo durante "Cargando…": la primera vez que aparece cada cartel la placa de video prepara
  // cómo dibujarlo y frena 85 a 290 ms. Se muestran todos acá, detrás del telón.
  async function ensayo() {
    const b = document.body
    b.dataset.modo = 'juega'
    s.combo = 2; hud()
    const tanda = async (f) => {
      f()
      const an = document.getAnimations()
      for (const a of an) a.playbackRate = 3 * LENTO
      await Promise.race([Promise.allSettled(an.map((a) => a.finished)), new Promise((ok) => setTimeout(ok, 1500))])
      await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))
    }
    await tanda(() => { avisar('¡Atajá el vaso!', 9, 'ojo'); onda(W * .3, H * .5); cartel('★ +100', 396, 226, 'bien') })
    await tanda(() => { cartel('¡Todavía no!', 396, 226, 'mal'); cartel('¡Ñam!', 560, 298, 'lois'); cartel('+50', 884, 226); s.combo = 3; hud() })
    if (TQ) await tanda(() => { avisar('Tocá a la que pide', 9); cartel('¡Para Lois!', 560, 298, 'bien') })
    await tanda(() => { cartel('¡HAY QUE COMPARTIR!', 640, 270, 'grande') })
    await tanda(() => { avisoHasta = 0; aviso.className = ''; s.enojo = 40; s.puntos = 1250; hud() })
    await tanda(() => { s.enojo = 80; hud(); cartel('¡Todavía no!', 396, 226, 'mal'); cartel('★ +100', 420, 236, 'bien') })
    s.combo = s.enojo = s.puntos = 0; hud()
    $('#telon').remove(); b.dataset.modo = 'titulo'
  }
  if (PEDIDA && V.nombre) $('#version').textContent += ' · ' + V.nombre
  son('preparar')
  await ensayo()
  $('#record').textContent = leerRecord() ? 'Récord: ' + leerRecord().toLocaleString('es-AR') : ''
  $('#jugar').disabled = false; $('#jugar').textContent = '¡A la mesa!'
  hud()
  // Solo para las pruebas: mirar el estado y avanzar a mano con el motor en pausa.
  if (par.has('prueba')) window.__juego = { tocar(q) { tocar(s, q); atender() }, frenar() { frenar(s); atender() }, get s() { return s }, get esp() { return esp }, get comidas() { return comidas }, lois, mellis, aPantalla, empezar, tirar, paso, parar() { pausado = true; proxPaseo = 1e9 } }
  paso(1 / 60); document.body.classList.add('listo')
  requestAnimationFrame(cuadro)
}
iniciar().catch((e) => { console.error(e); $('#titulo p').textContent = 'No se pudo abrir el juego: ' + e.message })
