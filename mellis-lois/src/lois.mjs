import { Esqueleto, trs, mul, ap } from './esqueleto.mjs'

/**
 * Lois: cuatro poses pintadas, cada una con su esqueleto, y una máquina de estados.
 * El estado manda la pose y la trayectoria; orejas, cola y cabeza llegan tarde por resortes.
 * Unidades: mundo de 1280×720. dir = +1 mira a la derecha.
 */
export const PISO = 672
export const CASA = 640
const K = .68
const POSE = {
  sentada: { e: 1, mira: 0 },
  agachada: { e: .9, mira: 1 },
  trote: { e: 1.03, mira: -1 },
  salto: { e: 1.12, mira: -1 },
}
export const T = Object.freeze({ alerta: .08, anticipa: .165, salto: .52, aterriza: .2, mastica: .55 })
/** Lo que dura el paso de una pose pintada a otra. */
const MEZCLA = .1
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const suave = (u) => { u = lim(u); return u * u * (3 - 2 * u) }
const mez = (a, b, u) => a + (b - a) * u

/** Resorte amortiguado con pasos fijos: igual a 30, 60 o 120 Hz. */
export class Resorte {
  constructor(x = 0) { this.x = x; this.v = 0 }
  paso(dt, meta, w, z) {
    const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n
    for (let i = 0; i < n; i++) { this.v += (w * w * (meta - this.x) - 2 * z * w * this.v) * h; this.x += this.v * h }
    return this.x
  }
}
/** Interpola una tabla [[u, ...valores], ...] con entrada y salida suaves. */
function tabla(t, u) {
  let i = 0
  while (i < t.length - 2 && u > t[i + 1][0]) i++
  const a = t[i], b = t[i + 1], k = suave((u - a[0]) / (b[0] - a[0]))
  return a.slice(1).map((v, j) => mez(v, b[j + 1], k))
}
// Puntas de las patas durante el salto: desplazamiento [x, y] respecto del dibujo (mira a la izquierda).
const SALTO_DEL = [[0, 12, -16], [.28, -6, -22], [.5, -12, -8], [.8, -14, 26], [1, -6, 34]]
const SALTO_TRA = [[0, 20, 8], [.2, 26, 14], [.5, 12, -12], [.78, 16, -8], [1, 8, 0]]

export class Lois {
  constructor(motor, datos, atlas, avisar = () => {}) {
    this.motor = motor; this.atlas = atlas; this.avisar = avisar
    this.esq = {}; this.mallas = {}
    for (const [n, r] of Object.entries(datos.poses)) { this.esq[n] = new Esqueleto(r); this.mallas[n] = motor.malla(r) }
    this.reiniciar()
  }
  reiniciar() {
    Object.assign(this, {
      x: CASA, alt: 0, dir: 1, vx: 0, t: 0, te: 0, estado: 'reposo', pose: 'sentada', antes: null, mezcla: 1,
      fase: 0, colaF: 0, rot: 0, mirar: null, interes: 0, alegria: 0, salto: null, piso: [], excita: 0,
      parp: 0, proxParp: 1.6, proxGesto: 2.4, gesto: null, ultAlt: 0, vy: 0, duerme: 0,
    })
    this.gx = new Resorte(); this.gy = new Resorte(); this.sq = new Resorte(1)
    this.oL = new Resorte(); this.oR = new Resorte(); this.cola = new Resorte(); this.cab = new Resorte(); this.ladeo = new Resorte()
  }
  get enAire() { return this.estado === 'salto' }
  get libre() { return ['reposo', 'trote', 'festeja', 'mimo', 'susto', 'mastica', 'come'].includes(this.estado) }

  #a(estado, pose) {
    this.estado = estado; this.te = 0
    if (pose && pose !== this.pose) { this.antes = this.pose; this.dirAntes = this.dirPrevia ?? this.dir; this.mezcla = 0; this.pose = pose }
    this.dirPrevia = undefined
  }
  /** Salta a atrapar algo en (x,y). Devuelve cuánto tarda en llegar, o null si no puede. */
  robar(x, y) {
    if (!this.libre) return null
    const sentada = this.pose === 'sentada'
    const dir = Math.abs(x - this.x) < 4 ? this.dir : Math.sign(x - this.x)
    this.salto = { x, y, dir }
    this.gesto = null
    if (sentada) this.#a('alerta'); else this.#anticipar()
    return (sentada ? T.alerta : 0) + T.anticipa + T.salto * .5
  }
  #anticipar() {
    this.dirPrevia = this.dir
    this.dir = this.salto.dir
    this.vx = 0
    this.#a('anticipa', 'agachada')
    this.sq.x = 1; this.sq.v = -3
  }
  /** Algo quedó en el piso: irá caminando cuando pueda. */
  comerPiso(x, cb) { this.piso.push({ x, cb }) }
  festejar() { if (this.estado === 'reposo') { this.dirPrevia = this.dir; this.dir *= -1; this.#a('festeja', 'agachada') } }
  mimar() { if (this.estado === 'reposo') { this.#a('mimo'); this.sq.v -= 2.2 } }
  asustar() { if (this.estado === 'reposo') { this.#a('susto'); this.sq.v += 2.6; this.oL.v -= 9; this.oR.v -= 9 } }

  #irse() {
    const meta = this.piso.length ? this.piso[0].x : CASA
    if (Math.abs(meta - this.x) < 12) { this.piso.length ? this.#a('come', 'agachada') : this.#sentar(); return }
    const dir = Math.sign(meta - this.x)
    this.dirPrevia = this.dir; this.dir = dir; this.vx = 0; this.fase = .1
    this.#a('trote', 'trote')
  }
  #sentar() {
    this.vx = 0
    this.#a('reposo', 'sentada'); this.sq.v = -2.8
    this.proxGesto = this.t + 1.2
  }

  avanzar(dt) {
    this.t += dt; this.te += dt
    this.mezcla = Math.min(1, this.mezcla + dt / MEZCLA)
    const te = this.te
    let sq = 1, wsq = 24, zsq = .42
    switch (this.estado) {
      case 'reposo':
        if (this.piso.length && te > .12) this.#irse()
        break
      case 'alerta':
        sq = 1.05
        if (te >= T.alerta) this.#anticipar()
        break
      case 'anticipa':
        sq = .8; wsq = 30; zsq = .8
        if (te >= T.anticipa) {
          const s = this.salto, S = K * POSE.salto.e, c = this.esq.salto.rig
          // Punto en que la boca llega justo a la comida, en lo más alto.
          const bx = (c.cara.boca[0] - c.suelo[0]) * S, by = (c.cara.boca[1] - c.suelo[1]) * S
          s.x0 = this.x; s.xa = s.x + s.dir * bx
          // Nunca salta para atrás ni más de lo que da el cuerpo.
          s.xa = s.x0 + s.dir * lim((s.xa - s.x0) * s.dir, 0, 190)
          s.h = lim(PISO + by - s.y, 46, 190)
          s.listo = false
          this.#a('salto', 'salto'); this.sq.x = 1; this.sq.v = 3.5
          this.avisar('despega', this.x)
        }
        break
      case 'salto': {
        const s = this.salto, u = lim(te / T.salto)
        // Sube rápido, flota arriba y cae con peso.
        const v = Math.abs(2 * u - 1)
        this.alt = s.h * (1 - Math.pow(v, u < .5 ? 2.25 : 2))
        this.x = mez(s.x0, s.xa, u * 2 > 1 ? 1 + (u * 2 - 1) * .7 : u * 2)
        this.rot = tabla([[0, .16], [.3, .1], [.55, -.04], [1, -.3]], u)[0]
        sq = 1 + .05 * v
        if (!s.listo && u >= .5) { s.listo = true; this.cab.v += 5; this.avisar('atrapa', s.x, s.y) }
        if (u >= 1) {
          this.alt = 0; this.rot = 0
          this.#a('aterriza', 'agachada'); this.sq.x = 1; this.sq.v = -7
          this.avisar('aterriza', this.x)
        }
        break
      }
      case 'aterriza': if (te >= T.aterriza) this.#a('mastica'); break
      case 'mastica':
        if (te >= T.mastica) { this.avisar('trago', this.x); this.#irse() }
        break
      case 'come':
        if (te >= .6) { this.piso.shift()?.cb?.(); this.avisar('trago', this.x); this.#irse() }
        break
      case 'trote': {
        const meta = this.piso.length ? this.piso[0].x - this.dir * 34 : CASA
        const d = (meta - this.x) * this.dir
        const tope = Math.min(330, Math.sqrt(Math.max(0, 2 * 1500 * d)) + 24)
        this.vx += lim(tope - this.vx, -2600 * dt, 1500 * dt)
        this.x += this.vx * this.dir * dt
        const antes = Math.floor(this.fase * 2)
        this.fase += dt * mez(2.2, 3.5, lim(this.vx / 330))
        if (Math.floor(this.fase * 2) !== antes) this.avisar('paso', this.x)
        if (d < 5) { if (this.piso.length) this.#a('come', 'agachada'); else this.#sentar() }
        break
      }
      case 'festeja': if (te > .95) this.#irse(); break
      case 'mimo': if (te > 1) this.#a('reposo'); break
      case 'susto': if (te > .7) this.#a('reposo'); break
    }
    this.sq.paso(dt, sq, wsq, zsq)

    // ---- Lo secundario llega después ----
    const vy = dt > 0 ? (this.ultAlt - this.alt) / dt : 0 // hacia abajo positivo
    this.ultAlt = this.alt
    this.vy = vy
    const come = this.estado === 'mastica' || this.estado === 'come'
    const meta = come || this.estado === 'festeja' || this.estado === 'mimo' ? 1 : this.estado === 'trote' ? .6 : this.interes
    this.excita += (meta - this.excita) * (1 - Math.exp(-dt * 5))
    let mx = 0, my = 0
    const o = this.enAire || this.estado === 'alerta' || this.estado === 'anticipa' ? this.salto : this.mirar
    if (o && !come) { mx = lim((o.x - this.x) / 230, -1, 1); my = lim((o.y - 470) / 190, -1, 1) }
    if (this.estado === 'mimo') my = -.8
    if (this.estado === 'susto') { mx = Math.sin(te * 26) * (1 - te / .7); my = .4 }
    this.gx.paso(dt, mx, 13, .75); this.gy.paso(dt, my, 13, .75)
    const alerta = this.estado === 'alerta' || this.estado === 'anticipa' ? 1 : this.excita * .55
    const bajas = this.estado === 'mimo' ? -.5 : this.estado === 'susto' ? -.55 : 0
    const viento = lim(vy / 1000, -.75, .85) - (this.estado === 'trote' ? .12 : 0)
    this.oL.paso(dt, alerta * .22 + viento + bajas, 21, .34)
    this.oR.paso(dt, alerta * .2 + viento + bajas, 18, .34)
    this.cola.paso(dt, lim(vy / 900, -.5, .6), 15, .4)
    this.cab.paso(dt, lim(vy / 2600, -.16, .2), 20, .5)
    this.colaF += dt * 6.283 * mez(.9, 4.1, this.excita)

    // Parpadeo y gestos sueltos para que nunca quede congelada.
    if (this.t > this.proxParp) { this.parp += dt / .15; if (this.parp >= 1) { this.parp = 0; this.proxParp = this.t + 1.6 + ((this.t * 7.13) % 1) * 2.8 } }
    if (this.estado === 'reposo' && this.t > this.proxGesto) {
      const g = ['ladea', 'oreja', 'apoyo', 'patita'][Math.floor((this.t * 3.77) % 4)]
      this.gesto = { g, t: 0, s: (this.t * 11) % 1 < .5 ? -1 : 1 }
      this.proxGesto = this.t + 1.9 + ((this.t * 5.31) % 1) * 2
      if (g === 'oreja') (this.gesto.s > 0 ? this.oL : this.oR).v += 8
    }
    if (this.gesto && ((this.gesto.t += dt) > 1.15 || this.estado !== 'reposo')) this.gesto = null
    this.ladeo.paso(dt, this.gesto?.g === 'ladea' ? this.gesto.s * .16 : 0, 12, .6)
    this.#posar()
  }

  #posar() {
    const e = this.esq[this.pose].cero(), espejo = POSE[this.pose].mira * this.dir < 0 ? -1 : 1
    const r = e.rig, t = this.t, te = this.te
    const gx = this.gx.x * espejo, gy = this.gy.x
    const resp = Math.sin(t * 3.1), punta = (n) => r.huesos[e.i[n]].q
    const come = this.estado === 'mastica' || this.estado === 'come'
    const mast = come ? Math.sin(te * 25) : 0
    let boca = come ? [0, 7 * Math.max(0, mast)] : [0, 0]
    // Orejas, cola y cabeza, iguales en todas las poses.
    e.mas('earL', this.oL.x * 1.1).mas('earR', -this.oR.x * 1.1)
    const amp = mez(.1, .3, this.excita)
    const lado = this.pose === 'sentada' || this.pose === 'agachada' ? 1 : -1
    e.mas('tail0', amp * Math.sin(this.colaF) + this.cola.x * .5 * lado)
    e.mas('tail1', amp * 1.25 * Math.sin(this.colaF - 1) + this.cola.x * .7 * lado)
    e.mas('head', this.ladeo.x * espejo + .03 * mast, 0, 0)

    if (this.pose === 'sentada') {
      const peso = this.gesto?.g === 'apoyo' ? this.gesto.s * Math.sin(Math.PI * lim(this.gesto.t / 1.15)) : 0
      const pre = this.estado === 'alerta' ? suave(te / T.alerta) : 0
      const hacia = pre * (this.salto?.dir || 0)
      e.mas('spine', .035 * gx + .028 * Math.sin(t * 1.13) * .5 + .05 * peso + .08 * hacia, 5 * peso, 0, 1 + .012 * resp + .03 * pre)
      e.mas('neck', .07 * gx + .05 * hacia, 0, -1.5 * resp - 5 * pre, 1 + .03 * pre)
      e.mas('head', .08 * gx + this.cab.x, 2 * gx, 4 * gy - 3 * pre)
      e.resolver()
      // Las manos quedan clavadas mientras el pecho se mueve; con comida cerca, zapatea.
      const zap = suave((this.excita - .45) / .4), f = t * 15
      for (const [n, s] of [['fl', 1], ['fr', -1]]) {
        const q = punta(n + '1')
        let up = zap * 9 * Math.max(0, Math.sin(f) * s)
        if (this.gesto?.g === 'patita' && this.gesto.s === s) up += 46 * Math.sin(Math.PI * lim(this.gesto.t / 1.1)) ** 2
        e.pata(n + '0', n + '1', q[0] + s * up * .12, q[1] - up)
      }
    } else if (this.pose === 'agachada') {
      const c = this.estado === 'anticipa' ? suave(te / .1) : 0
      const juego = this.estado === 'festeja' || come ? 1 : 0
      const men = c * Math.sin(te * 62) * 3 + juego * Math.sin(te * 17) * 7
      const piso = this.estado === 'come' ? suave(te / .13) * suave((.64 - te) / .14) : 0
      e.mas('root', .004 * men, men - 10 * c, 6 * c, 1)
      e.mas('spine', -.004 * men + .035 * c + .06 * piso, 0, 0, 1 - .03 * c + .01 * resp)
      e.mas('neck', .04 * gx + .1 * piso - .06 * c, 0, 0)
      e.mas('head', .06 * gx + this.cab.x + .16 * piso - .07 * c, 2 * gx, 4 * gy + 3 * mast)
      e.resolver()
      for (const n of ['fl', 'fr', 'bl']) e.pata(n + '0', n + '1', ...punta(n + '1'))
    } else if (this.pose === 'trote') {
      const v = lim(this.vx / 330), f = this.fase
      const cad = mez(2.2, 3.5, v), S = Math.min(37, this.vx / (K * POSE.trote.e) / (4 * cad))
      const sube = Math.cos(f * 4 * Math.PI)
      e.mas('root', .018 * Math.sin(f * 2 * Math.PI) + .02 * v, 0, 10 - 5 * v * sube)
      e.mas('spine', -.02 * Math.sin(f * 2 * Math.PI + .6), 0, 0)
      e.mas('neck', -.05 * v + .03 * gx + .025 * Math.sin(f * 4 * Math.PI - .9) * v, 0, 0)
      e.mas('head', .035 * Math.sin(f * 4 * Math.PI - 1.7) * v + .04 * gx, 0, 3 * gy)
      boca = [0, 3 * v * (1 + Math.sin(f * 4 * Math.PI))]
      e.resolver()
      // Trote: pares en diagonal. La pata apoyada retrocede a la velocidad del cuerpo.
      for (const [n, cx, y, p] of [['bl', 196, 372, .5], ['br', 270, 358, 0], ['fl', 60, 386, 0], ['fr', 116, 395, .5]]) {
        const u = (((f + p) % 1) + 1) % 1
        const apoyo = u < .5, w = apoyo ? u * 2 : (u - .5) * 2
        const x = cx + S * (apoyo ? 2 * w - 1 : 1 - 2 * suave(w))
        e.pata(n + '0', n + '1', x, y - (apoyo ? 0 : 30 * v * Math.sin(Math.PI * w)))
      }
    } else {
      const u = lim(te / T.salto)
      e.mas('root', 0, 0, 0)
      e.mas('spine', tabla([[0, .06], [.5, -.05], [1, .05]], u)[0], 0, 0, tabla([[0, 1.05], [.5, .98], [1, 1.02]], u)[0])
      const est = Math.exp(-(((u - .46) / .12) ** 2)) // estira el cuello para morder
      e.mas('neck', .06 * est, -6 * est, -5 * est, 1 + .05 * est)
      e.mas('head', this.cab.x + .1 * est, -4 * est, -3 * est)
      boca = [0, u < .5 ? 9 * est : 0]
      e.resolver()
      const [dx, dy] = tabla(SALTO_DEL, u), [dx2, dy2] = tabla(SALTO_DEL, u - .05)
      const [tx, ty] = tabla(SALTO_TRA, u), [tx2, ty2] = tabla(SALTO_TRA, u - .04)
      const P = (n, x, y) => { const q = punta(n + '1'); e.pata(n + '0', n + '1', q[0] + x, q[1] + y) }
      P('fl', dx, dy); P('fr', dx2, dy2 - 4); P('bl', tx, ty); P('br', tx2, ty2)
    }
    const cerrar = this.parp ? Math.sin(Math.PI * lim(this.parp)) : 0
    this.cara = {
      giro: [gx * 8, gy * 6], boca,
      parpadeo: Math.max(cerrar, this.estado === 'mimo' ? suave(te / .12) * suave((1 - te) / .15) : 0, this.estado === 'mastica' ? .5 * suave(te / .1) * suave((T.mastica - te) / .1) : 0),
    }
  }

  /** Dónde queda la cara de una pose respecto del apoyo, en el mundo. */
  #cara(pose, dir) {
    const p = POSE[pose], r = this.esq[pose].rig, S = K * p.e
    const espejo = p.mira && p.mira * dir < 0 ? -1 : 1
    let q = this.esq[pose].punto('head', ...r.cara.nariz)
    if (this.rot && pose === 'salto') q = ap(trs(r.suelo[0], r.suelo[1] - 130, this.rot, 1, 1, r.suelo[0], r.suelo[1] - 130), ...q)
    const [x, y] = q
    return { S, espejo, x: (x - r.suelo[0]) * S * espejo, y: (r.suelo[1] - y) * S }
  }
  #vista(pose, vieja = false) {
    const yo = this.#cara(pose, vieja ? this.dirAntes : this.dir)
    let alto = this.sq.x, corre = 0
    if (this.antes && this.mezcla < 1) {
      // Las dos poses se deforman hasta que la cara coincide: las patas quedan en el piso
      // y la cabeza viaja de una a otra sin verse doble.
      const a = this.#cara(this.antes, this.dirAntes), b = this.#cara(this.pose, this.dir), u = suave(this.mezcla)
      alto *= mez(a.y, b.y, u) / yo.y
      corre = (mez(a.x, b.x, u) - yo.x) / (yo.y * alto)
    }
    const ancho = 1 / Math.sqrt(lim(this.sq.x, .4, 2))
    const [px, py] = this.esq[pose].rig.suelo
    const fuera = mul([1, 0, -corre, 1, this.x, PISO - this.alt], trs(0, 0, 0, yo.S * ancho * yo.espejo, yo.S * alto, px, py))
    return this.rot && pose === 'salto' ? mul(fuera, trs(px, py - 130, this.rot, 1, 1, px, py - 130)) : fuera
  }
  /** Punto de la boca en el mundo. */
  get boca() { const e = this.esq[this.pose]; return ap(this.#vista(this.pose), ...e.punto('head', ...e.rig.cara.boca)) }
  sombra() {
    const a = lim(this.alt / 190), ancho = { sentada: 200, agachada: 265, trote: 235, salto: 190 }
    const w = mez(this.antes ? ancho[this.antes] : 0, ancho[this.pose], this.antes ? this.mezcla : 1) * (1 - .38 * a)
    const corre = this.pose === 'agachada' ? -8 * this.dir : this.pose === 'sentada' ? 0 : -14 * this.dir
    this.motor.mancha(this.x + corre, PISO - 5, w * 1.18, 50 * (1 - .3 * a), [.13, .05, .02], .62 * (1 - .55 * a))
    if (a < .2) this.motor.mancha(this.x + corre, PISO - 3, w * .86, 22, [.1, .035, .015], .6 * (1 - 5 * a))
  }
  #una(pose, alfa, vieja = false) {
    const c = this.cara
    this.motor.piel({ esq: this.esq[pose], malla: this.mallas[pose], atlas: this.atlas, m: this.#vista(pose, vieja), alfa, giro: c.giro, boca: vieja ? [0, 0] : c.boca, parpadeo: c.parpadeo })
  }
  dibujar() {
    if (!this.cara) this.#posar()
    if (this.antes && this.mezcla < 1) {
      // Corte limpio en la mitad del viaje, con las caras ya alineadas: nunca se ven dos Lois.
      if (this.mezcla < .5) this.#una(this.antes, 1, true); else this.#una(this.pose, 1)
    } else { this.antes = null; this.#una(this.pose, 1) }
  }
}
