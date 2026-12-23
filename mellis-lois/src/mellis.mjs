import { Esqueleto, trs, ap } from './esqueleto.mjs'
import { Resorte, tabla } from './lois.mjs'
import { avance } from './reglas.mjs'

const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const suave = (u) => { u = lim(u); return u * u * (3 - 2 * u) }
export const SILLA = Object.freeze({ ema: 396, valen: 884 })
export const BASE = 648
const E = 1.09
// Un pedido: se junta, estira los brazos hacia la comida, espera quieta y afloja. [fase, cuánto]
const PEDIDO = [[0, 0], [.1, -.22], [.3, 1], [.52, .88], [.74, 0], [1, 0]]
const BESO = [[0, 0], [.14, -.3], [.38, 1], [.74, .94], [1, 0]]
/** Qué hace cuando no pasa nada: mira algo un rato y vuelve a quedarse quieta. */
const OCIO = {
  ema: ['quieta', 'lois', 'quieta', 'hermana', 'ladea'],
  valen: ['quieta', 'hermana', 'yo', 'quieta', 'lois'],
}

/** Una melli: la silla no se mueve nunca; torso y cabeza actúan. */
export class Melli {
  constructor(motor, datos, atlas, quien, regla, calma) {
    this.R = regla; this.C = calma
    this.motor = motor; this.atlas = atlas; this.quien = quien
    this.lado = quien === 'ema' ? 1 : -1 // hacia el centro de la mesa
    this.esq = {}; this.mallas = {}
    for (const [n, r] of Object.entries(datos.poses)) if (n.startsWith(quien + '_')) {
      const g = n.slice(quien.length + 1)
      this.esq[g] = new Esqueleto(r); this.mallas[g] = motor.malla(r)
    }
    this.reiniciar()
  }
  reiniciar() {
    this.t = this.quien === 'ema' ? 0 : 1.7
    this.gesto = 'idle'; this.antes = null; this.mezcla = 1; this.mirar = null
    this.gx = new Resorte(); this.gy = new Resorte(); this.alto = new Resorte(1); this.inc = new Resorte(); this.tor = new Resorte()
    this.parp = 1.1
    this.pedida = 'idle'; this.prep = 0; this.no = 0; this.comparte = false
    this.ocio = { n: 0, hasta: this.quien === 'ema' ? 1.3 : 3.1, que: 'quieta' }
  }
  golpe(v) { this.alto.v += v * (this.C?.golpe ?? 1) }
  /** Tocaron antes de tiempo: dice que no con la cabeza y sigue en lo suyo. */
  negar() { if (this.no <= 0) this.no = 1.1 }
  #cambiar(g) {
    if (g === this.gesto || !this.esq[g]) return
    const leve = g === 'blink' || this.gesto === 'blink'
    this.antes = this.gesto; this.gesto = g; this.mezcla = 0
    if (!leve) this.alto.v -= 1.5
  }
  /** Antes de cambiar de gesto se junta un instante; la cara cambia en el punto más bajo. */
  #preparar(g, dt) {
    if (!this.esq[g]) g = 'idle'
    if (g !== this.pedida) {
      this.pedida = g
      if (g === 'blink' || this.gesto === 'blink') { this.prep = 0; this.#poner(g) } else this.prep = .11 / this.C.v
    }
    if (this.prep > 0 && (this.prep -= dt) <= 0) { this.#poner(g); this.alto.v += .55 }
  }
  #poner(g) { this.gesto = g; this.antes = null; this.mezcla = 1 }
  #actuar(dt, m, fin) {
    const v = this.C.v, yo = this.quien === 'ema'
    this.t += dt
    const t = this.t, e = m.e, a = avance(m), l = this.lado, o = this.ocio
    this.parp -= dt
    if (this.parp < -.13) this.parp = 2.6 + (t * 3.3) % 3
    this.no = Math.max(0, this.no - dt)
    // Una mirada por vez, con descanso en el medio. Cada una lleva su propia cuenta.
    if (t > o.hasta) { o.n++; o.que = OCIO[this.quien][o.n % 5]; o.hasta = t + (1.7 + (o.n * (yo ? .61 : .83)) % 1.5) / v }
    let g = 'idle', inc = 0, tor = 0, alto = 1, bota = 0, mx = 0, my = 0
    const libre = m.fase === 'juega' && !fin
    if (this.mirar) { mx = lim((this.mirar.x - SILLA[this.quien]) / 260, -1, 1); my = lim((this.mirar.y - 350) / 220, -1, 1) }
    else if (libre || m.fase === 'enoja') {
      if (o.que === 'hermana') mx = l * .9
      if (o.que === 'lois') { mx = l * .6; my = .75 }
    }
    if (fin) { g = 'fussy'; inc = -l * .03 }
    else if (libre) {
      if (this.parp < 0) g = 'blink'
      else if (!yo && !this.mirar && m.dur - e > .3) g = o.que === 'hermana' ? 'senala_ema' : o.que === 'yo' ? 'yo' : 'idle'
      if (o.que === 'ladea') inc = .075
      if (this.no > 0) { inc = .1 * Math.sin((1.1 - this.no) * 8.5) * suave(this.no / .5); my = .1 }
    } else if (m.fase === 'pide' || m.fase === 'espera') {
      if (a > .86) { g = 'fussy'; inc = -l * .045; alto = .985 } // puchero, quieta: avisa que se cansa
      else if (this.comparte) { g = yo ? 'idle' : 'senala_ema'; mx = l * .9; inc = l * .04 }
      else {
        g = 'hungry'
        const ciclo = (yo ? 1.75 : 2.1) / v, desde = m.fase === 'espera' && !yo ? e + ciclo * .5 : e
        const [p] = tabla(PEDIDO, (desde % ciclo) / ciclo), f = .65 + .45 * a
        inc = l * .06 * p * f; tor = l * .03 * p * f; alto = 1 + .035 * p * f; bota = 4 * Math.max(0, p) * f
      }
    } else if (m.fase === 'vuela') {
      // Cierra la boca justo cuando llega la cuchara: nunca queda la cuchara vacía sobre la boca abierta.
      g = this.R.vuela - e < .13 / v ? 'happy' : 'hungry'
      const u = suave(e / this.R.vuela); inc = l * .085 * u; tor = l * .035 * u
    }
    else if (m.fase === 'come') {
      // Saborea: tres bocados lentos y después se queda contenta, ladeando la cabeza.
      g = 'happy'
      const u = e / m.dur, k = suave(e / .15) * suave((.72 - u) / .15)
      bota = 2.6 * k * Math.max(0, Math.sin(e * 12.5 * Math.sqrt(v)))
      inc = l * .05 * (1 - suave(u * 2.2)) - l * .07 * suave((u - .45) / .3)
    } else if (m.fase === 'enoja') {
      // Un «no» lento que se va apagando, y queda haciendo puchero.
      g = 'fussy'
      const k = Math.exp(-e * 1.5 * v)
      inc = .12 * Math.sin(e * 7.5 * v) * k - l * .04 * (1 - k); tor = .028 * Math.sin(e * 7.5 * v - .7) * k; alto = .98
      if (e < .5 / v) mx = -l * .3
    } else if (m.fase === 'besa') { g = 'kiss'; const [p] = tabla(BESO, lim(e / this.R.besos)); inc = l * .16 * p; tor = l * .06 * p; mx = my = 0 }
    this.#preparar(g, dt)
    if (this.prep > 0) alto = .945
    // El torso arranca y la cabeza llega después.
    this.gx.paso(dt, mx, 6 * Math.sqrt(v), .95); this.gy.paso(dt, my, 6 * Math.sqrt(v), .95)
    this.tor.paso(dt, tor, 13 * Math.sqrt(v), .85); this.inc.paso(dt, inc + .06 * this.gx.x, 10 * Math.sqrt(v), .8)
    this.alto.paso(dt, alto, 15 * Math.sqrt(v), .55)
    this.bota = bota
    this.#posar(this.gesto)
  }
  avanzar(dt, m, fin) {
    if (this.C) { this.#actuar(dt, m, fin); return }
    this.t += dt
    this.mezcla = Math.min(1, this.mezcla + dt / .075)
    const t = this.t, e = m.e
    this.parp -= dt
    if (this.parp < -.12) this.parp = 1.7 + (t * 3.3) % 2.4
    const parpadea = this.parp < 0
    let g = 'idle', inc = .02 * Math.sin(t * 1.7), tor = .012 * Math.sin(t * 1.3), bota = 0
    const a = avance(m)
    if (fin) g = 'fussy'
    else if (m.fase === 'juega') {
      g = parpadea ? 'blink' : 'idle'
      if (this.quien === 'valen' && m.dur > .55 && e > .12 && e < m.dur - .1) g = t % 6 < 3 ? 'senala_ema' : 'yo'
    } else if (m.fase === 'pide' || m.fase === 'espera') {
      g = a > .9 ? 'fussy' : 'hungry'
      const ap = m.fase === 'espera' ? .5 : a
      bota = Math.abs(Math.sin(t * (7 + 6 * ap))) * (2 + 4 * ap)
      inc = .05 * Math.sin(t * (7 + 6 * ap)); tor = .02 * Math.sin(t * (7 + 6 * ap) - .6)
      if (a > .9) inc += .05 * Math.sin(t * 43)
    } else if (m.fase === 'vuela') { g = 'hungry'; inc = this.lado * .1 * suave(e / this.R.vuela); tor = this.lado * .035 }
    else if (m.fase === 'come') { g = 'happy'; bota = 3.5 * Math.abs(Math.sin(e * 17)); inc = .05 * Math.sin(e * 17) }
    else if (m.fase === 'enoja') { g = 'fussy'; const q = 1 - e / m.dur; inc = .13 * Math.sin(e * 24) * q; tor = .03 * Math.sin(e * 24 - .7) * q }
    else if (m.fase === 'besa') { g = 'kiss'; const u = Math.sin(Math.PI * lim(e / this.R.besos)); inc = this.lado * .17 * u; tor = this.lado * .06 * u }
    this.#cambiar(g)
    let mx = 0, my = 0
    if (this.mirar && g !== 'kiss') { mx = lim((this.mirar.x - SILLA[this.quien]) / 260, -1, 1); my = lim((this.mirar.y - 350) / 220, -1, 1) }
    this.gx.paso(dt, mx, 12, .8); this.gy.paso(dt, my, 12, .8)
    this.inc.paso(dt, inc + .05 * this.gx.x, 22, .6); this.tor.paso(dt, tor, 22, .7)
    this.alto.paso(dt, 1, 24, .36)
    this.bota = bota
    this.#posar(this.gesto); if (this.antes) this.#posar(this.antes)
  }
  #posar(g) {
    const q = this.esq[g].cero(), r = Math.sin(this.t * (!this.C ? 2.6 : this.quien === 'ema' ? 1.9 : 1.6))
    q.mas('torso', this.tor.x, 0, 0, 1 + .012 * r + (this.alto.x - 1) * .5)
    q.mas('head', this.inc.x, 3 * this.gx.x, 2.5 * this.gy.x - this.bota - .8 * r, 1 + (this.alto.x - 1) * .8)
    q.resolver()
  }
  #vista(g) { const r = this.esq[g].rig; return trs(SILLA[this.quien], BASE, 0, E, E, r.suelo[0], r.suelo[1]) }
  get boca() { const e = this.esq[this.gesto]; return ap(this.#vista(this.gesto), ...e.punto('head', ...e.rig.cara.boca)) }
  get centro() { return [SILLA[this.quien] - this.lado * 7, 340] }
  sombra() {
    this.motor.mancha(SILLA[this.quien], BASE - 12, 330, 92, [.13, .05, .02], .55)
  }
  #una(g, alfa) {
    this.motor.piel({ esq: this.esq[g], malla: this.mallas[g], atlas: this.atlas, m: this.#vista(g), alfa, giro: this.C ? [this.gx.x * 6.5, this.gy.x * 4.5] : [this.gx.x * 4, this.gy.x * 3] })
  }
  dibujar() {
    // Corte limpio cuando el rebote la achica: nunca se ven dos caras.
    this.#una(this.antes && this.mezcla < .5 ? this.antes : this.gesto, 1)
  }
}
