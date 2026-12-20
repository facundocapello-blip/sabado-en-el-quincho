import { Esqueleto, trs, ap } from './esqueleto.mjs'
import { Resorte } from './lois.mjs'
import { avance, R } from './reglas.mjs'

const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const suave = (u) => { u = lim(u); return u * u * (3 - 2 * u) }
export const SILLA = Object.freeze({ ema: 396, valen: 884 })
export const BASE = 648
const E = 1.09

/** Una melli: la silla no se mueve nunca; torso y cabeza actúan. */
export class Melli {
  constructor(motor, datos, atlas, quien) {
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
  }
  golpe(v) { this.alto.v += v }
  #cambiar(g) {
    if (g === this.gesto || !this.esq[g]) return
    const leve = g === 'blink' || this.gesto === 'blink'
    this.antes = this.gesto; this.gesto = g; this.mezcla = 0
    if (!leve) this.alto.v -= 1.5
  }
  avanzar(dt, m, fin) {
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
    } else if (m.fase === 'vuela') { g = 'hungry'; inc = this.lado * .1 * suave(e / R.vuela); tor = this.lado * .035 }
    else if (m.fase === 'come') { g = 'happy'; bota = 3.5 * Math.abs(Math.sin(e * 17)); inc = .05 * Math.sin(e * 17) }
    else if (m.fase === 'enoja') { g = 'fussy'; const q = 1 - e / m.dur; inc = .13 * Math.sin(e * 24) * q; tor = .03 * Math.sin(e * 24 - .7) * q }
    else if (m.fase === 'besa') { g = 'kiss'; const u = Math.sin(Math.PI * lim(e / R.besos)); inc = this.lado * .17 * u; tor = this.lado * .06 * u }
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
    const q = this.esq[g].cero(), r = Math.sin(this.t * 2.6)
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
    this.motor.piel({ esq: this.esq[g], malla: this.mallas[g], atlas: this.atlas, m: this.#vista(g), alfa, giro: [this.gx.x * 4, this.gy.x * 3] })
  }
  dibujar() {
    // Corte limpio cuando el rebote la achica: nunca se ven dos caras.
    this.#una(this.antes && this.mezcla < .5 ? this.antes : this.gesto, 1)
  }
}
