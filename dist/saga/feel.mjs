/**
 * Game feel compartido de «Sábado en el quincho · Operación Asado».
 *
 * Una sola capa de respuesta (temblor, pausa de impacto, destello, vibración,
 * squash) para que toda la saga quede proporcional. Nada de acá decide la
 * simulación: el temblor mueve una capa visual con las propiedades CSS
 * independientes `translate`/`rotate`/`scale` (se suman al `transform` que ya
 * use cada capítulo) y la pausa de impacto sólo devuelve un factor de tiempo.
 *
 * Ajustes de accesibilidad en memoria de sesión (sin persistencia):
 *   shake   0..1   fuerza del temblor de pantalla
 *   flash   'full' | 'soft'   'soft' cambia destellos por un tinte suave
 *   haptics true | false      vibración en celulares Android
 */

export const FEEL_TIERS = Object.freeze({
  // Pasos, toques, aciertos chicos: casi nada, que no tape lo importante.
  small: Object.freeze({ trauma: 0.14, stop: 0, particles: 4, haptic: 'small', squash: 0.12, flash: 0, zoom: 0 }),
  // Acierto normal, error, agarre: se siente, no marea.
  medium: Object.freeze({ trauma: 0.38, stop: 0.05, particles: 10, haptic: 'medium', squash: 0.2, flash: 0.16, zoom: 0.012 }),
  // Remates, jefes, desastres y finales: el golpe que se recuerda.
  large: Object.freeze({ trauma: 0.78, stop: 0.12, particles: 28, haptic: 'large', squash: 0.28, flash: 0.32, zoom: 0.03 }),
})

export const MAX_HIT_STOP = 0.15
export const FLASHES_PER_SECOND = 3

const HAPTIC = Object.freeze({ tick: 5, small: 8, medium: 16, large: [26, 34, 42] })
const DEFAULTS = Object.freeze({ shake: 1, flash: 'full', haptics: true })

const settings = { ...DEFAULTS }
const listeners = new Set()

export function getFeelSettings() {
  return { ...settings }
}

export function setFeelSettings(patch = {}) {
  if (patch.shake !== undefined) {
    const v = Number(patch.shake)
    settings.shake = Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : DEFAULTS.shake
  }
  if (patch.flash !== undefined) settings.flash = patch.flash === 'soft' ? 'soft' : 'full'
  if (patch.haptics !== undefined) settings.haptics = !!patch.haptics
  const snapshot = getFeelSettings()
  for (const fn of listeners) {
    try { fn(snapshot) } catch { /* un oyente roto no frena al resto */ }
  }
  return snapshot
}

export function resetFeelSettings() {
  return setFeelSettings(DEFAULTS)
}

export function onFeelSettings(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

/** Fuerza efectiva del temblor: 0 con movimiento reducido. */
export function shakeScale(reduce = false) {
  return reduce ? 0 : settings.shake
}

let lastBuzz = -Infinity
/** Vibración corta respetando el ajuste. Devuelve true si se pidió al dispositivo. */
export function haptic(kind = 'small', win = globalThis) {
  if (!settings.haptics) return false
  const nav = win?.navigator
  if (typeof nav?.vibrate !== 'function') return false
  // Chrome bloquea (y lo anota en consola) toda vibración antes del primer toque.
  if (nav.userActivation && !nav.userActivation.hasBeenActive) return false
  const t = (win.performance?.now?.() ?? Date.now())
  // Dos impactos casi juntos se sienten como uno: no apilar zumbidos.
  if (t - lastBuzz < 55 && kind !== 'large') return false
  lastBuzz = t
  try { return nav.vibrate(HAPTIC[kind] ?? HAPTIC.small) !== false } catch { return false }
}

const squashAnims = new WeakMap()
/**
 * Squash & stretch con rebote sobre la propiedad `scale` (no pisa `transform`).
 * Siempre termina exactamente en reposo: la animación no deja relleno.
 */
export function squash(node, amount = 0.2, ms = 280, reduce = false) {
  if (!node || reduce || typeof node.animate !== 'function' || amount <= 0) return null
  squashAnims.get(node)?.cancel()
  const a = amount
  const anim = node.animate([
    { scale: `${(1 + a).toFixed(3)} ${(1 - a).toFixed(3)}` },
    { scale: `${(1 - a * 0.45).toFixed(3)} ${(1 + a * 0.45).toFixed(3)}`, offset: 0.38 },
    { scale: `${(1 + a * 0.12).toFixed(3)} ${(1 - a * 0.12).toFixed(3)}`, offset: 0.7 },
    { scale: '1 1' },
  ], { duration: ms, easing: 'cubic-bezier(.2,.75,.3,1)' })
  squashAnims.set(node, anim)
  const clear = () => { if (squashAnims.get(node) === anim) squashAnims.delete(node) }
  anim.onfinish = anim.oncancel = clear
  return anim
}

/**
 * Capa de feel por capítulo.
 *  - shakeTarget: nodo visual que tiembla (nunca la lógica).
 *  - flashHost: contenedor donde se monta el destello (por defecto shakeTarget.parentNode).
 *  - update(rawDt) se llama una vez por cuadro con tiempo REAL y devuelve el
 *    factor de tiempo del juego (1, o lento durante la pausa de impacto).
 */
export function createFeel({
  win = globalThis,
  shakeTarget = null,
  flashHost = null,
  reduce = false,
  maxOffset = [16, 11],
  maxRoll = 0.7,
  decay = 1.6,
} = {}) {
  let trauma = 0
  // Fase al azar: el primer cuadro de un temblor nunca cae en cero.
  let phase = Math.random() * 100
  let stopLeft = 0
  let stopSlow = 1
  let zoom = 0
  let clock = 0
  let dirty = false
  let debt = 0
  let flashNode = null
  let destroyed = false
  const flashTimes = []
  const doc = win?.document

  function addTrauma(amount) {
    if (destroyed || !(amount > 0)) return trauma
    trauma = Math.min(1, trauma + amount)
    return trauma
  }

  /** Pausa de impacto. Un golpe más largo extiende la actual; uno más corto no la reinicia. */
  function hitStop(sec, slow = 0.06) {
    if (destroyed || reduce || !(sec > 0)) return false
    const d = Math.min(MAX_HIT_STOP, sec)
    if (stopLeft >= d) return false
    stopLeft = d
    stopSlow = Math.max(0, Math.min(1, slow))
    return true
  }

  function punchZoom(amount) {
    if (destroyed || reduce || !(amount > 0)) return
    zoom = Math.min(0.05, Math.max(zoom, amount) * shakeScale(false) || 0)
  }

  function timeScale() {
    return stopLeft > 0 ? stopSlow : 1
  }

  function writeShake(dt) {
    const target = shakeTarget
    if (!target?.style) return
    const s = trauma * trauma * shakeScale(reduce)
    if (s > 0.0004 || zoom > 0.0004) {
      phase += dt * 30
      // Senos a frecuencias no relacionadas: suave, nunca estática por cuadro.
      const x = maxOffset[0] * s * Math.sin(phase * 1.7)
      const y = maxOffset[1] * s * Math.sin(phase * 2.3 + 1.3)
      const r = maxRoll * s * Math.sin(phase * 1.1 + 0.4)
      target.style.translate = `${x.toFixed(2)}px ${y.toFixed(2)}px`
      target.style.rotate = `${r.toFixed(3)}deg`
      target.style.scale = zoom > 0.0004 ? (1 + zoom).toFixed(4) : ''
      dirty = true
    } else if (dirty) {
      target.style.translate = target.style.rotate = target.style.scale = ''
      dirty = false
    }
  }

  function update(rawDt = 0.016) {
    if (destroyed) return 1
    const dt = Math.min(0.1, Math.max(0, rawDt))
    clock += dt
    // Todo decae en tiempo real, también durante la pausa de impacto.
    const scale = timeScale()
    stopLeft = Math.max(0, stopLeft - dt)
    if (stopLeft === 0) stopSlow = 1
    trauma = Math.max(0, trauma - decay * dt)
    zoom = Math.max(0, zoom - dt * 0.22)
    if (zoom < 0.0004) zoom = 0
    writeShake(dt)
    return scale
  }

  /**
   * Delta de juego para este cuadro: lento durante la pausa de impacto y, al
   * terminar, devuelve ese tiempo de a poco (hasta +50 %). El reloj de la
   * partida suma exactamente el tiempo real y no hay salto de un cuadro.
   */
  function advance(rawDt = 0.016) {
    // Sin recortar: el capítulo decide cómo tratar un cuadro largo.
    const dt = Math.max(0, rawDt)
    const scale = update(dt)
    if (scale < 1) {
      debt += dt * (1 - scale)
      return dt * scale
    }
    if (debt > 0) {
      const pay = Math.min(debt, dt * 0.5)
      debt -= pay
      return dt + pay
    }
    return dt
  }

  function ensureFlash() {
    if (flashNode || !doc) return flashNode
    const host = flashHost || shakeTarget?.parentNode
    if (!host) return null
    flashNode = doc.createElement('div')
    flashNode.setAttribute('aria-hidden', 'true')
    flashNode.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:60;opacity:0;mix-blend-mode:screen;border-radius:inherit'
    host.append(flashNode)
    return flashNode
  }

  /**
   * Destello blanco cálido. WCAG 2.3.1: como mucho tres por segundo; los demás,
   * y todos en modo «suave» o movimiento reducido, pasan a un tinte de borde.
   */
  function flash(strength = 0.25, color = '#fff3cf') {
    if (destroyed || !(strength > 0)) return 'none'
    while (flashTimes.length && clock - flashTimes[0] > 1) flashTimes.shift()
    const soft = reduce || settings.flash === 'soft' || flashTimes.length >= FLASHES_PER_SECOND
    const node = ensureFlash()
    if (!node) return soft ? 'tint' : 'flash'
    if (!soft) flashTimes.push(clock)
    node.getAnimations?.().forEach((a) => a.cancel())
    if (soft) {
      node.style.background = `radial-gradient(ellipse at center, transparent 58%, ${color} 100%)`
      node.style.mixBlendMode = 'normal'
      node.animate?.([{ opacity: Math.min(0.22, strength * 0.6) }, { opacity: 0 }], { duration: 420, easing: 'ease-out' })
      return 'tint'
    }
    node.style.background = color
    node.style.mixBlendMode = 'screen'
    node.animate?.([{ opacity: Math.min(0.5, strength) }, { opacity: 0 }], { duration: 170, easing: 'cubic-bezier(.1,.7,.3,1)' })
    return 'flash'
  }

  /**
   * Un solo disparo por evento, proporcional al tier.
   * opts: { node, flash: bool|number, color, haptic: bool, stop: number, trauma: number }
   */
  function feedback(tier = 'small', opts = {}) {
    const spec = FEEL_TIERS[tier] || FEEL_TIERS.small
    if (destroyed) return spec
    addTrauma(opts.trauma ?? spec.trauma)
    const stop = opts.stop ?? spec.stop
    if (stop > 0) hitStop(stop)
    if (opts.haptic !== false) haptic(spec.haptic, win)
    if (opts.node) squash(opts.node, opts.squash ?? spec.squash, tier === 'large' ? 360 : 280, reduce)
    const wantFlash = opts.flash === undefined ? tier === 'large' : opts.flash
    if (wantFlash) flash(typeof wantFlash === 'number' ? wantFlash : spec.flash || 0.18, opts.color)
    if (tier === 'large') punchZoom(spec.zoom)
    return spec
  }

  function reset() {
    trauma = 0
    debt = 0
    stopLeft = 0
    stopSlow = 1
    zoom = 0
    if (shakeTarget?.style) shakeTarget.style.translate = shakeTarget.style.rotate = shakeTarget.style.scale = ''
    dirty = false
    flashNode?.getAnimations?.().forEach((a) => a.cancel())
  }

  function destroy() {
    if (destroyed) return
    reset()
    destroyed = true
    flashNode?.remove()
    flashNode = null
  }

  return {
    addTrauma, hitStop, flash, feedback, update, advance, reset, destroy, timeScale,
    squash: (node, amount, ms) => squash(node, amount, ms, reduce),
    haptic: (kind) => haptic(kind, win),
    get trauma() { return trauma },
    get stopLeft() { return stopLeft },
    get zoom() { return zoom },
  }
}

const pressAnims = new WeakMap()
/**
 * Respuesta táctil de todos los botones de la saga: hunde al apoyar, rebota al
 * soltar y da un toquecito de vibración. Va sobre `scale`, así que convive con
 * los `transform` de posición. `data-feel="off"` lo desactiva en un botón.
 */
export function installPressFeel(root, { win = globalThis, reduce = false } = {}) {
  if (!root?.addEventListener) return () => {}
  const ac = new AbortController()
  const opts = { signal: ac.signal, capture: true, passive: true }
  let held = null
  const pick = (target) => {
    const b = target?.closest?.('button,[role="button"]')
    if (!b || b.disabled || b.getAttribute('aria-disabled') === 'true' || b.dataset?.feel === 'off') return null
    return typeof b.animate === 'function' ? b : null
  }
  function press(b) {
    pressAnims.get(b)?.cancel()
    const anim = b.animate([{ scale: '1' }, { scale: '.93' }], { duration: reduce ? 1 : 70, easing: 'ease-out', fill: 'forwards' })
    pressAnims.set(b, anim)
    held = b
    haptic('tick', win)
  }
  function release(b) {
    if (!b) return
    pressAnims.get(b)?.cancel()
    if (reduce) { pressAnims.delete(b); return }
    const anim = b.animate([
      { scale: '.93' }, { scale: '1.045', offset: 0.45 }, { scale: '.99', offset: 0.75 }, { scale: '1' },
    ], { duration: 230, easing: 'cubic-bezier(.3,.7,.4,1)' })
    pressAnims.set(b, anim)
    anim.onfinish = anim.oncancel = () => { if (pressAnims.get(b) === anim) pressAnims.delete(b) }
  }
  root.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return
    const b = pick(e.target)
    if (b) press(b)
  }, opts)
  const up = () => { const b = held; held = null; release(b) }
  // Cualquier fin de gesto suelta el botón: con emulación táctil o un scroll,
  // algunos navegadores no mandan pointerup al mismo objetivo.
  for (const name of ['pointerup', 'pointercancel', 'touchend', 'touchcancel', 'mouseup', 'blur']) win.addEventListener?.(name, up, opts)
  root.addEventListener('click', up, opts)
  root.addEventListener('keydown', (e) => {
    if (e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return
    const b = pick(e.target)
    if (b) { press(b); release(b); held = null }
  }, opts)
  return () => {
    ac.abort()
    if (held) release(held)
    held = null
  }
}
