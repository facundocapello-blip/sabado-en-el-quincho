import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createFeel, FEEL_TIERS, MAX_HIT_STOP, getFeelSettings, setFeelSettings, resetFeelSettings,
  onFeelSettings, haptic, squash, installPressFeel,
} from '../dist/saga/feel.mjs'

function fakeNode() {
  const anims = []
  const node = {
    style: {}, children: [], anims, setAttribute() {},
    append(c) { this.children.push(c); c.parentNode = this },
    remove() { this.removed = true },
    getAnimations: () => anims.filter((a) => !a.cancelled),
    animate(frames, opts) {
      const a = { frames, opts, cancelled: false, cancel() { this.cancelled = true; this.oncancel?.() }, finish() { this.onfinish?.() } }
      anims.push(a)
      return a
    },
  }
  return node
}
function fakeWin({ vibrate } = {}) {
  let t = 0
  return {
    tick(ms) { t += ms },
    performance: { now: () => t },
    navigator: vibrate ? { vibrate } : {},
    document: { createElement: () => fakeNode() },
  }
}
const run = (feel, seconds, dt = 1 / 60) => {
  let scale = 1
  for (let t = 0; t < seconds - 1e-9; t += dt) scale = feel.update(dt)
  return scale
}

test.afterEach(() => resetFeelSettings())

test('tiers proporcionales: small < medium < large y la pausa nunca supera 0,15 s', () => {
  const { small, medium, large } = FEEL_TIERS
  assert.ok(small.trauma < medium.trauma && medium.trauma < large.trauma)
  assert.ok(small.stop <= medium.stop && medium.stop < large.stop)
  assert.ok(small.particles < medium.particles && medium.particles < large.particles)
  assert.equal(small.stop, 0, 'los toques chicos no frenan el juego')
  assert.ok(large.stop <= MAX_HIT_STOP)
})

test('dos golpes a 30 ms: el tiempo vuelve a 1,0 justo después de la pausa más larga', () => {
  const feel = createFeel({ win: fakeWin(), shakeTarget: fakeNode() })
  assert.equal(feel.hitStop(0.05), true)
  assert.ok(feel.update(0.03) < 1)
  assert.equal(feel.hitStop(0.12), true, 'el golpe más largo extiende la pausa')
  assert.equal(feel.hitStop(0.04), false, 'uno más corto no la reinicia')
  assert.ok(feel.timeScale() < 1)
  run(feel, 0.12)
  assert.equal(feel.timeScale(), 1)
  assert.equal(feel.stopLeft, 0)
  assert.equal(feel.hitStop(9), true)
  assert.ok(feel.stopLeft <= MAX_HIT_STOP + 1e-9, 'pausa recortada a 0,15 s')
})

test('advance: la pausa de impacto no regala ni roba tiempo de partida', () => {
  const feel = createFeel({ win: fakeWin(), shakeTarget: fakeNode() })
  let game = 0, real = 0
  const dt = 1 / 60
  for (let i = 0; i < 120; i++) {
    if (i === 10 || i === 11 || i === 40) feel.feedback(i === 40 ? 'large' : 'medium')
    game += feel.advance(dt)
    real += dt
  }
  assert.ok(Math.abs(game - real) < 1e-9, `reloj ${game} vs real ${real}`)
  feel.hitStop(0.1)
  assert.ok(feel.advance(dt) < dt * 0.1, 'durante la pausa el juego casi no avanza')
  for (let i = 0; i < 6; i++) feel.advance(dt)
  assert.ok(feel.advance(dt) > dt, 'al salir devuelve el tiempo')
  assert.ok(feel.advance(dt) <= dt * 1.5 + 1e-9, 'sin saltos de más de 50 %')
})

test('el trauma llega a 0 en 1/decay segundos y la capa vuelve exactamente a reposo', () => {
  const target = fakeNode()
  const feel = createFeel({ win: fakeWin(), shakeTarget: target, decay: 1.6 })
  feel.addTrauma(0.6)
  feel.addTrauma(0.6)
  assert.equal(feel.trauma, 1, 'los golpes suman y se recortan a 1')
  feel.update(1 / 60)
  assert.notEqual(target.style.translate, undefined)
  assert.match(target.style.translate, /px/)
  run(feel, 1 / 1.6 + 0.02)
  assert.equal(feel.trauma, 0)
  assert.equal(target.style.translate, '')
  assert.equal(target.style.rotate, '')
  assert.equal(target.style.scale, '')
})

test('el temblor decae en tiempo real aunque el juego esté en pausa de impacto', () => {
  const feel = createFeel({ win: fakeWin(), shakeTarget: fakeNode() })
  feel.feedback('large')
  const before = feel.trauma
  assert.ok(feel.update(0.05) < 1, 'el juego va lento')
  assert.ok(feel.trauma < before, 'pero el temblor sigue bajando')
})

test('fuerza de temblor 0 % no mueve la capa; movimiento reducido tampoco ni pausa', () => {
  setFeelSettings({ shake: 0 })
  const t1 = fakeNode()
  const a = createFeel({ win: fakeWin(), shakeTarget: t1 })
  a.feedback('large')
  a.update(1 / 60)
  assert.equal(t1.style.translate, undefined)
  resetFeelSettings()
  const t2 = fakeNode()
  const b = createFeel({ win: fakeWin(), shakeTarget: t2, reduce: true })
  b.feedback('large')
  assert.equal(b.update(1 / 60), 1, 'sin pausa de impacto con movimiento reducido')
  assert.equal(t2.style.translate, undefined)
})

test('destellos: como mucho 3 por segundo; el resto y el modo suave son tinte', () => {
  const host = fakeNode()
  const feel = createFeel({ win: fakeWin(), shakeTarget: fakeNode(), flashHost: host })
  const kinds = []
  for (let i = 0; i < 6; i++) { kinds.push(feel.flash(0.3)); feel.update(0.05) }
  assert.deepEqual(kinds, ['flash', 'flash', 'flash', 'tint', 'tint', 'tint'])
  run(feel, 1.1)
  assert.equal(feel.flash(0.3), 'flash', 'pasado el segundo vuelve a destellar')
  setFeelSettings({ flash: 'soft' })
  assert.equal(feel.flash(0.3), 'tint')
  assert.equal(host.children.length, 1, 'una sola capa de destello reutilizada')
})

test('vibración: respeta el ajuste y no apila zumbidos', () => {
  const calls = []
  const win = fakeWin({ vibrate: (p) => { calls.push(p); return true } })
  assert.equal(haptic('medium', win), true)
  assert.equal(haptic('small', win), false, 'muy pegado al anterior')
  win.tick(80)
  assert.equal(haptic('small', win), true)
  setFeelSettings({ haptics: false })
  win.tick(80)
  assert.equal(haptic('large', win), false)
  assert.equal(calls.length, 2)
  assert.equal(haptic('small', fakeWin()), false, 'sin API de vibración no rompe')
  const cold = fakeWin({ vibrate: () => { throw new Error('no debería llamarse') } })
  cold.navigator.userActivation = { hasBeenActive: false }
  cold.tick(500)
  assert.equal(haptic('large', cold), false, 'antes del primer gesto no se pide vibración')
})

test('squash termina exactamente en 1 1 y cancela el anterior en el mismo nodo', () => {
  const n = fakeNode()
  const a = squash(n, 0.2)
  const b = squash(n, 0.3)
  assert.equal(a.cancelled, true)
  assert.equal(b.frames.at(-1).scale, '1 1')
  assert.equal(b.opts.fill, undefined, 'sin relleno: vuelve al reposo')
  assert.equal(squash(n, 0.2, 280, true), null, 'movimiento reducido: sin squash')
})

test('ajustes en memoria: se recortan, avisan y se restauran', () => {
  const seen = []
  const off = onFeelSettings((s) => seen.push(s.shake))
  setFeelSettings({ shake: 5 })
  assert.equal(getFeelSettings().shake, 1)
  setFeelSettings({ shake: 0.5, flash: 'raro', haptics: 0 })
  assert.deepEqual(getFeelSettings(), { shake: 0.5, flash: 'full', haptics: false })
  off()
  setFeelSettings({ shake: 0 })
  assert.deepEqual(seen, [1, 0.5])
})

test('destroy es idempotente y deja de responder', () => {
  const target = fakeNode()
  const host = fakeNode()
  const feel = createFeel({ win: fakeWin(), shakeTarget: target, flashHost: host })
  feel.feedback('large', { flash: true })
  feel.destroy()
  feel.destroy()
  assert.equal(feel.update(1 / 60), 1)
  assert.equal(feel.addTrauma(1), 0)
  assert.equal(target.style.translate, '')
})

test('installPressFeel ignora botones deshabilitados y se puede desinstalar', () => {
  const handlers = {}
  const root = { addEventListener: (n, fn) => { handlers[n] = fn } }
  const btn = fakeNode()
  btn.dataset = {}
  btn.getAttribute = () => null
  btn.closest = () => btn
  const off = installPressFeel(root, { win: { addEventListener() {} } })
  handlers.pointerdown({ button: 0, target: btn })
  assert.equal(btn.anims.length, 1)
  assert.equal(btn.anims[0].frames.at(-1).scale, '.93')
  btn.disabled = true
  handlers.pointerdown({ button: 0, target: btn })
  assert.equal(btn.anims.length, 1)
  off()
})
