/**
 * Personajes dibujados cuadro por cuadro.
 *
 *   const animas = crearAnimas({ doc, base, reducido })
 *   const cepi = animas.actor({ clave: 'cepi-espera', estatico: cast.pose('cepi') })
 *   caja.append(cepi.node)            // la caja mide lo que mide el personaje parado
 *   cepi.poner('cepi-corre')          // cambia de gesto
 *   animas.tick(dt)                   // con el reloj del juego: en pausa nadie se mueve
 *
 * Todas las hojas de un personaje están a la misma escala y apoyan en el mismo piso, así que
 * cambiar de gesto nunca lo agranda ni lo hace flotar. Hasta que carga la primera hoja se ve
 * `estatico`; si la siguiente todavía no llegó, sigue la que estaba.
 */
import { ANIMAS } from './animas-datos.mjs'

export { ANIMAS }

// La página estira todo <canvas> a pantalla completa: acá se anula (doble clase, `inset` entero) o el dibujo queda colgado de arriba.
export const ANIMA_CSS = `
.anima{position:absolute;inset:0;display:block;pointer-events:none}
.anima>img{position:absolute;bottom:0;left:50%;width:auto;height:100%;max-width:none;transform:translateX(-50%)}
.anima.anima>canvas{position:absolute;inset:auto auto 0 50%;width:auto;max-width:none;display:block;z-index:auto}
.anima[hidden],.anima.anima>[hidden]{display:none}
`

const COLUMNAS = 4
const largo = (a) => a.ms.reduce((x, y) => x + y, 0)

export function crearAnimas({ doc = globalThis.document, base = '', reducido = false } = {}) {
  const hojas = new Map()
  const actores = new Set()
  let vivo = true

  // `hoja` y `orden` permiten sacar otro gesto de una hoja que ya está cargada.
  function hoja(clave) {
    if (!ANIMAS[clave]) return null
    const archivo = ANIMAS[clave].hoja || clave
    let h = hojas.get(archivo)
    if (h) return h
    const img = doc.createElement('img')
    h = { img, lista: false }
    hojas.set(archivo, h)
    const lista = () => { h.lista = vivo }
    // Decodificada antes de mostrarse: el primer cuadro no puede trabar la partida.
    img.onload = () => { img.onload = null; if (img.decode) img.decode().then(lista, lista); else lista() }
    img.onerror = () => { img.onload = img.onerror = null }
    img.decoding = 'async'
    img.src = `${base}/${archivo}.webp`
    return h
  }

  function actor({ clave, estatico = '', alt = '', clase = '', desfase = 0 }) {
    const node = doc.createElement('span')
    node.className = `anima${clase ? ` ${clase}` : ''}`
    const canvas = doc.createElement('canvas')
    canvas.hidden = true
    let foto = null
    if (estatico) {
      foto = doc.createElement('img')
      foto.alt = alt
      foto.draggable = false
      foto.src = estatico
      node.append(foto)
    }
    node.append(canvas)
    const ctx = canvas.getContext?.('2d') || null

    let pedida = ''
    let luego = ''
    let reinicia = false
    let puesta = ''
    let t = 0
    let cuadro = 0
    let dibujado = ''

    function poner(k, { luego: despues = '', reinicia: otra = false } = {}) {
      luego = despues
      if (k === pedida && !otra) return
      if (!ANIMAS[k]) return
      pedida = k
      reinicia = true
      hoja(k)
      if (despues) hoja(despues)
      node.setAttribute('data-anima', k)
    }

    function dibujar(a, i, sig, mezcla) {
      const firma = `${puesta}/${i}/${mezcla}`
      if (firma === dibujado) return
      const { img } = hoja(puesta)
      ctx.clearRect(0, 0, a.w, a.h)
      const pinta = (c) => {
        const n = a.orden ? a.orden[c] : c
        ctx.drawImage(img, a.w * (n % COLUMNAS), a.h * Math.floor(n / COLUMNAS), a.w, a.h, 0, 0, a.w, a.h)
      }
      ctx.globalAlpha = 1
      pinta(i)
      if (mezcla) { ctx.globalAlpha = mezcla; pinta(sig); ctx.globalAlpha = 1 }
      dibujado = firma
    }

    function tick(dt) {
      if (!ctx) return
      if ((reinicia || puesta !== pedida) && hoja(pedida)?.lista) {
        const primera = !puesta
        if (puesta !== pedida) {
          const a = ANIMAS[pedida]
          puesta = pedida
          canvas.width = a.w
          canvas.height = a.h
          canvas.style.height = `${(100 * a.h / a.alto).toFixed(2)}%`
          canvas.style.transform = `translateX(-${(100 * a.cx).toFixed(1)}%)`
          dibujado = ''
        }
        reinicia = false
        t = primera ? desfase * 1000 : 0
        dt = 0
        if (primera) { canvas.hidden = false; if (foto) foto.hidden = true }
      }
      if (!puesta) return
      const a = ANIMAS[puesta]
      const total = largo(a)
      t += dt * 1000 * api.ritmo
      if (luego && puesta === pedida && t >= total) { poner(luego, { reinicia: true }); return tick(0) }
      if (a.modo === 'una') t = Math.min(t, total - 1)
      else t = ((t % total) + total) % total
      if (reducido && !a.marcha) { cuadro = a.foto; return dibujar(a, cuadro, cuadro, 0) }
      let i = 0
      let r = t + 1e-6
      while (i < a.n - 1 && r >= a.ms[i]) r -= a.ms[i++]
      cuadro = i
      // En reposo, el cambio de cuadro se funde un instante para que respire en vez de saltar.
      const falta = a.ms[i] - r
      // Un parpadeo no se funde: se verían los ojos abiertos y cerrados a la vez.
      const f = a.fundido && Math.min(a.ms[i], a.ms[(i + 1) % a.n]) >= 200 ? a.fundido : 0
      const mezcla = f && falta < f ? Math.floor(5 * (1 - falta / f)) / 5 : 0
      dibujar(a, i, (i + 1) % a.n, mezcla)
    }

    const api = {
      node,
      poner,
      tick,
      soltar() { actores.delete(api) },
      ritmo: 1,
      get clave() { return pedida },
      get cuadro() { return cuadro },
    }
    poner(clave)
    actores.add(api)
    return api
  }

  return {
    actor,
    precargar(claves) { for (const k of claves) hoja(k) },
    tick(dt) { if (vivo) for (const a of actores) a.tick(dt) },
    destruir() {
      vivo = false
      for (const { img } of hojas.values()) img.onload = img.onerror = null
      hojas.clear()
      actores.clear()
    },
  }
}
