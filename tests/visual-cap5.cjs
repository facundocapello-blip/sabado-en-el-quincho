// Cámara, shaders y VFX del Cap. 5: contrato en Node + partida en Chrome con GPU.
//   node tests/visual-cap5.cjs            todo
//   node tests/visual-cap5.cjs contrato   solo Node (sin navegador)
//   node tests/visual-cap5.cjs gpu [escritorio|movil|reducido|rig-a]   solo Chrome (PLAYWRIGHT=ruta si no está instalado acá)
// Mientras dist/escena.mjs no importe los módulos, se cablean al servirla (CABLEADO): es
// la misma receta que necesita la integración. Una vez integrada, se prueba tal cual está.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')

const DIST = process.env.CAP5_DIST || path.join(__dirname, '..', 'dist')
const LOCAL = path.join(__dirname, '..', 'local')
const mod = (n) => import(pathToFileURL(path.join(DIST, n)).href)

// ---------------------------------------------------------------- utilidades
const YAW = Math.PI / 10
const norm = ([x, y, z], k = 1) => {
  const n = Math.hypot(x, y, z)
  return { x: (x / n) * k, y: (y / n) * k, z: (z / n) * k }
}
const ARM = norm([Math.sin(YAW) * 20, 18.68, Math.cos(YAW) * 20], 22)
const RIGHT = { x: Math.cos(YAW), y: 0, z: -Math.sin(YAW) }
const UP = (() => {
  const b = norm([ARM.x, ARM.y, ARM.z])
  return { x: b.y * RIGHT.z - b.z * RIGHT.y, y: b.z * RIGHT.x - b.x * RIGHT.z, z: b.x * RIGHT.y - b.y * RIGHT.x }
})()
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z

function camaraFalsa() {
  const pos = { x: 0, y: 0, z: 0 }
  return {
    camera: { orthoHeight: 0 },
    pos,
    setLocalPosition(x, y, z) {
      pos.x = x
      pos.y = y
      pos.z = z
    },
  }
}
// Píxeles CSS de un punto del mundo, con la misma cámara ortográfica del juego.
function aPantalla(cam, w, h, x, y, z) {
  const r = { x: x - cam.pos.x, y: y - cam.pos.y, z: z - cam.pos.z }
  const o = cam.camera.orthoHeight
  return { x: (dot(r, RIGHT) / (o * (w / h)) + 1) * 0.5 * w, y: (1 - dot(r, UP) / o) * 0.5 * h }
}
function estado(cambios = {}) {
  const { p, dog, kichi, ball, ...resto } = cambios
  return {
    phase: 'carry', time: 0, winTime: 0, loseTime: 0, reason: '', following: false, dogStalk: 0,
    kickTime: -1, kichiTriggered: false, kichiPhase: 'sit', cheer: 0, esquives: 0,
    p: { x: 0, z: 2, yaw: 0, speed: 0, walk: 0, dashBoost: 0, ...p },
    dog: { x: 5.05, z: 1.65, yaw: 0, speed: 0, ...dog },
    kichi: { x: -6.7, z: -1.38, raise: 0, ...kichi },
    ball: { x: 4.76, y: 0.29, z: -2.55, ...ball },
    ...resto,
  }
}
function correr(api, s, seg, hz = 60, cada, ctx) {
  const n = Math.round(seg * hz)
  for (let i = 0; i < n; i++) {
    s.time += 1 / hz
    cada?.(1 / hz)
    api.update(s, 1 / hz, 1 / hz, ctx)
  }
}
const pruebas = []
const prueba = (nombre, fn) => pruebas.push([nombre, fn])

// ---------------------------------------------------------------- C1 · cámara
async function nuevaCamara(w = 844, h = 390, reduced = false) {
  const { createQuinchoCamera } = await mod('camara-quincho.mjs')
  const cam = camaraFalsa()
  const api = createQuinchoCamera({}, cam, ARM, RIGHT, UP)
  api.resize(w, h, reduced)
  return { cam, api }
}
const foco = (cam) => ({ x: cam.pos.x - ARM.x, z: cam.pos.z - ARM.z })

prueba('cámara: contrato exacto { resize, update, pulse, shake, reset }', async () => {
  const { createQuinchoCamera } = await mod('camara-quincho.mjs')
  assert.equal(createQuinchoCamera.length, 5)
  const { api } = await nuevaCamara()
  assert.deepEqual(Object.keys(api).sort(), ['pulse', 'reset', 'resize', 'shake', 'update'])
  for (const k in api) assert.equal(typeof api[k], 'function')
})
prueba('cámara: 4,65 en 844×390, cubre el ancho en 16:9 y amplia con movimiento reducido', async () => {
  for (const [w, h, red, orto] of [[844, 390, false, 4.65], [1280, 720, false, 9.7 * 0.5625], [844, 390, true, 6.95]]) {
    const { cam, api } = await nuevaCamara(w, h, red)
    correr(api, estado(), 4)
    assert.ok(Math.abs(cam.camera.orthoHeight - orto) < 0.01, `${w}×${h} reducido=${red}: ${cam.camera.orthoHeight}`)
  }
})
prueba('cámara: el seguimiento no depende de los fps', async () => {
  const fin = []
  for (const hz of [30, 60, 144]) {
    const { cam, api } = await nuevaCamara()
    const s = estado({ p: { x: -4, z: 2.7, yaw: Math.PI / 2, speed: 3.45 } })
    correr(api, s, 1.5, hz, (dt) => (s.p.x += 3.45 * dt))
    fin.push(foco(cam).x)
  }
  assert.ok(Math.max(...fin) - Math.min(...fin) < 0.06, fin.join(' / '))
})
prueba('cámara: se adelanta hacia donde corre Facu', async () => {
  const x = []
  for (const speed of [0, 3.45]) {
    const { cam, api } = await nuevaCamara()
    correr(api, estado({ phase: 'walk', p: { x: 0, z: 0, yaw: Math.PI / 2, speed } }), 2)
    x.push(foco(cam).x)
  }
  assert.ok(x[1] - x[0] > 0.3 && x[1] - x[0] < 1.3, x.join(' / '))
})
prueba('cámara: la zona muerta ignora temblores del rumbo pero acepta un giro real', async () => {
  const { cam, api } = await nuevaCamara()
  const s = estado({ phase: 'walk', p: { x: 0, z: 0, yaw: Math.PI / 2, speed: 2.35 } })
  correr(api, s, 3)
  const a = foco(cam)
  let max = 0, i = 0
  correr(api, s, 1, 60, () => {
    s.p.yaw = Math.PI / 2 + (i++ % 2 ? 0.12 : -0.12)
    const b = foco(cam)
    max = Math.max(max, Math.hypot(b.x - a.x, b.z - a.z))
  })
  assert.ok(max < 0.005, 'tiembla ' + max)
  s.p.yaw = -Math.PI / 2
  correr(api, s, 2)
  assert.ok(a.x - foco(cam).x > 0.5, 'no acompañó el giro')
})
prueba('cámara: nunca pasea más allá del borde del quincho', async () => {
  for (const [w, h] of [[844, 390], [1280, 720]]) {
    for (const [x, z] of [[8.2, 4.5], [-8.2, 4.5], [8.2, -4.5], [-8.2, -4.5]]) {
      const { cam, api } = await nuevaCamara(w, h)
      correr(api, estado({ p: { x, z, yaw: Math.atan2(x, z), speed: 3.45 } }), 4)
      // Los bordes del patio quedan a menos de 2 m (en el plano de cámara) del borde de la vista.
      const izq = aPantalla(cam, w, h, -8.79, 0, 5.05).x, der = aPantalla(cam, w, h, 8.79, 0, -5.24).x
      const metro = h / (2 * cam.camera.orthoHeight)
      assert.ok(izq / metro < 2 && (w - der) / metro < 2, `${w}×${h} en ${x},${z}: vacío ${izq / metro} / ${(w - der) / metro}`)
      const f = aPantalla(cam, w, h, x, 0.9, z)
      assert.ok(f.x > 40 && f.x < w - 40 && f.y > 40 && f.y < h - 40, `Facu fuera de cuadro ${JSON.stringify(f)}`)
    }
  }
})
// Dónde está cada amenaza en el instante de avisar (posiciones reales de reglas.mjs).
const AMENAZAS = [
  ['Lois al este', { following: true, p: { x: 5, z: -0.7, yaw: 0, speed: 2.35 } }, [5.05, 1.65], 1.85],
  ['Lois acechando al este', { dogStalk: 0.4, p: { x: 5, z: -0.7, yaw: 0, speed: 2.35 } }, [5.05, 1.65], 1.85],
  ['Lois al oeste', { following: true, dog: { x: -1.9, z: -2.65 }, p: { x: 1.2, z: -1.5, yaw: -1.57, speed: 2.35 } }, [-1.9, -2.65], 1.85],
  ['Kichi sentado', { kichiTriggered: true, cheer: 0.1, p: { x: -2.8, z: -1.4, yaw: -1.57, speed: 2.35 } }, [-6.7, -1.38], 2.3],
  ['Kichi parado', { kichiTriggered: true, cheer: 1.2, kichi: { x: -5.28, z: -2.48, raise: 1 }, p: { x: -3.2, z: -1.4, yaw: -1.57, speed: 2.35 } }, [-5.28, -2.48], 2.75],
]
prueba('cámara: el aviso y los pies de la amenaza se ven, fuera del HUD', async () => {
  for (const [w, h] of [[844, 390], [1280, 720]]) {
    for (const [nombre, cambios, [x, z], alto] of AMENAZAS) {
      const { cam, api } = await nuevaCamara(w, h)
      const s = estado({ ...cambios, following: false, dogStalk: 0, kichiTriggered: false })
      correr(api, s, 3)
      // 0,2 s después de empezar el aviso: el jugador todavía está a tiempo de reaccionar.
      Object.assign(s, { following: !!cambios.following, dogStalk: cambios.dogStalk || 0, kichiTriggered: !!cambios.kichiTriggered })
      correr(api, s, 0.2)
      const arriba = aPantalla(cam, w, h, x, alto, z), pies = aPantalla(cam, w, h, x, 0, z)
      const boton = { x: w - 110 - w * 0.02, y: h - 185 }
      for (const q of [arriba, pies]) {
        assert.ok(q.x > 50 && q.x < w - 50 && q.y > h * 0.135 && q.y < h - 62, `${w}×${h} ${nombre}: ${JSON.stringify(q)}`)
        assert.ok(!(q.x > boton.x && q.y > boton.y), `${w}×${h} ${nombre} tapado por #action`)
      }
    }
  }
})
prueba('cámara: se inclina levemente hacia la amenaza activa', async () => {
  const medir = async (cambios) => {
    const { cam, api } = await nuevaCamara()
    correr(api, estado({ p: { x: -2.8, z: -1.4 }, ...cambios }), 1.2)
    return foco(cam).x
  }
  const d = (await medir({})) - (await medir({ kichiTriggered: true, cheer: 1 }))
  assert.ok(d > 0.08 && d < 1.2, 'sesgo ' + d)
  const tarde = (await medir({})) - (await medir({ kichiTriggered: true, cheer: 9 }))
  assert.ok(Math.abs(tarde) < 0.01, 'sigue sesgada cuando Kichi ya volvió')
})
prueba('cámara: pulso y temblor se sienten, se apagan, y siguen vivos durante el hit-stop', async () => {
  const { cam, api } = await nuevaCamara()
  const s = estado()
  correr(api, s, 4)
  const base = cam.camera.orthoHeight, p0 = { ...cam.pos }
  api.pulse(0.022)
  api.shake(0.6)
  api.update(s, 0, 1 / 60)
  assert.ok(cam.camera.orthoHeight < base - 0.05, 'sin pulso')
  let corrido = 0
  for (let i = 0; i < 5; i++) {
    api.update(s, 0, 1 / 60)
    corrido = Math.max(corrido, Math.hypot(cam.pos.x - p0.x, cam.pos.y - p0.y, cam.pos.z - p0.z))
  }
  assert.ok(corrido > 0.004 && corrido < 0.4, 'temblor ' + corrido)
  correr(api, s, 1.2)
  assert.ok(Math.abs(cam.camera.orthoHeight - base) < 1e-3)
  assert.ok(Math.hypot(cam.pos.x - p0.x, cam.pos.y - p0.y, cam.pos.z - p0.z) < 1e-3)
})
prueba('cámara: micro-golpe propio al levantar, patear y servir, una vez cada uno', async () => {
  const { cam, api } = await nuevaCamara()
  const s = estado({ phase: 'walk' })
  correr(api, s, 4)
  const golpe = (cambiar) => {
    const antes = cam.camera.orthoHeight
    cambiar()
    correr(api, s, 1 / 60)
    return antes - cam.camera.orthoHeight
  }
  assert.ok(golpe(() => (s.phase = 'carry')) > 0.02, 'levantar')
  correr(api, s, 1)
  assert.ok(Math.abs(golpe(() => {})) < 1e-4, 'se repite solo')
  assert.ok(golpe(() => (s.kickTime = 0.1)) > 0.04, 'patear')
  correr(api, s, 1)
  s.phase = 'won'
  s.winTime = s.time - 0.5
  assert.ok(golpe(() => {}) > 0.04, 'servir')
})
prueba('cámara: con movimiento reducido queda quieta', async () => {
  const { cam, api } = await nuevaCamara(844, 390, true)
  const s = estado({ following: true, p: { x: -6, z: 3, yaw: 1, speed: 3.4 } })
  correr(api, s, 0.1)
  const p0 = { ...cam.pos }, o = cam.camera.orthoHeight
  api.pulse(0.04)
  api.shake(1)
  correr(api, s, 1, 60, (dt) => (s.p.x += 3.4 * dt))
  s.phase = 'won'
  s.winTime = s.time
  correr(api, s, 1)
  assert.deepEqual(cam.pos, p0)
  assert.equal(cam.camera.orthoHeight, o)
})
prueba('cámara: la revancha corta directo, sin latigazo ni temblor heredado', async () => {
  const { cam, api } = await nuevaCamara()
  const s = estado({ p: { x: 6, z: -3 } })
  correr(api, s, 3)
  api.shake(1)
  const limpia = await nuevaCamara()
  const inicio = () => estado({ phase: 'walk', p: { x: -4.85, z: 2.7 } })
  correr(limpia.api, inicio(), 4)
  api.reset()
  api.update(inicio(), 1 / 60, 1 / 60)
  const a = foco(cam), b = foco(limpia.cam)
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 0.02, JSON.stringify([a, b]))
  assert.ok(Math.abs(cam.camera.orthoHeight - limpia.cam.camera.orthoHeight) < 0.02, 'repite el zoom de entrada')
})
prueba('cámara: tolera estado viejo, dt raro y ctx ausente', async () => {
  const { cam, api } = await nuevaCamara()
  const s = estado()
  delete s.dogStalk
  delete s.kichiPhase
  for (const dt of [0, -1, NaN, 5, undefined]) api.update(s, dt, dt)
  s.phase = 'lost'
  s.reason = 'lois'
  correr(api, s, 0.5)
  for (const v of [cam.pos.x, cam.pos.y, cam.pos.z, cam.camera.orthoHeight]) assert.ok(Number.isFinite(v))
})

// ---------------------------------------------------------------- C2 · VFX
async function nuevoVfx(extra = {}) {
  const pc = await mod('vendor/playcanvas.min.mjs')
  const { attachQuinchoVfx } = await mod('vfx-quincho.mjs')
  // Motor de verdad, sin pantalla: mismas entidades, mallas y búferes que en el juego.
  const lienzo = { id: 'nulo', width: 844, height: 390, addEventListener() {}, removeEventListener() {}, getBoundingClientRect: () => ({ width: 844, height: 390 }) }
  const opciones = new pc.AppOptions()
  opciones.graphicsDevice = new pc.NullGraphicsDevice(lienzo, {})
  opciones.componentSystems = [pc.RenderComponentSystem]
  opciones.resourceHandlers = []
  const app = new pc.AppBase(lienzo)
  app.init(opciones)
  const vfx = attachQuinchoVfx(pc, app, { camRight: RIGHT, camUp: UP, reduced: false, ...extra })
  const nodo = app.root.children[0]
  const malla = nodo.render.meshInstances[0].mesh
  const f32 = new Float32Array(malla.vertexBuffer.lock())
  const paso = malla.vertexBuffer.format.size / 4
  const quads = () => {
    const l = []
    for (let i = 0; i < malla.primitive[0].count / 6; i++) {
      let x = 0, y = 0, z = 0
      for (let k = 0; k < 4; k++) {
        const o = (i * 4 + k) * paso
        x += f32[o] / 4
        y += f32[o + 1] / 4
        z += f32[o + 2] / 4
      }
      const o = i * 4 * paso
      l.push({ x, y, z, lado: Math.hypot(f32[o] - f32[o + paso], f32[o + 1] - f32[o + paso + 1], f32[o + 2] - f32[o + paso + 2]), plano: Math.abs(f32[o + 1] - f32[o + 2 * paso + 1]) < 1e-6 })
    }
    return l
  }
  return { pc, app, vfx, quads, nodo, malla }
}
const cerca = (l, x, z, r = 1) => l.filter((q) => Math.hypot(q.x - x, q.z - z) < r)
function correrVfx(vfx, s, seg, hooks, cada) {
  for (let i = 0; i < Math.round(seg * 60); i++) {
    s.time += 1 / 60
    cada?.(1 / 60)
    vfx.update(s, 1 / 60, hooks)
  }
}

prueba('vfx: contrato exacto { applyStylizedRim, update, onEvent, destroy }', async () => {
  const { attachQuinchoVfx } = await mod('vfx-quincho.mjs')
  assert.equal(attachQuinchoVfx.length, 3)
  const { vfx } = await nuevoVfx()
  assert.deepEqual(Object.keys(vfx).sort(), ['applyStylizedRim', 'destroy', 'onEvent', 'update'])
})
prueba('vfx: un solo draw call y ninguna luz nueva', async () => {
  const { app, nodo } = await nuevoVfx()
  assert.equal(app.root.children.length, 1)
  assert.equal(nodo.render.meshInstances.length, 1)
  assert.ok(!/addComponent\(\s*['"]light/.test(fs.readFileSync(path.join(DIST, 'vfx-quincho.mjs'), 'utf8')))
})
prueba('vfx: polvo hacia atrás al arrancar y hacia adelante al frenar', async () => {
  const { vfx, quads } = await nuevoVfx()
  const s = estado({ phase: 'walk', p: { x: 0, z: 3, yaw: Math.PI / 2 } })
  correrVfx(vfx, s, 0.5)
  assert.equal(cerca(quads(), 0, 3).length, 0)
  s.p.speed = 3.45
  correrVfx(vfx, s, 0.15)
  const salida = cerca(quads(), 0, 3)
  assert.ok(salida.length >= 2 && salida.every((q) => q.x < 0), JSON.stringify(salida))
  correrVfx(vfx, s, 1.5)
  assert.equal(cerca(quads(), 0, 3).length, 0, 'velocidad constante no levanta polvo de arranque')
  s.p.speed = 0
  correrVfx(vfx, s, 0.15)
  const frenada = cerca(quads(), 0, 3)
  assert.ok(frenada.length >= 1 && frenada.every((q) => q.x > 0), JSON.stringify(frenada))
})
prueba('vfx: girar de golpe corriendo también levanta polvo', async () => {
  const { vfx, quads } = await nuevoVfx()
  const s = estado({ phase: 'walk', p: { x: 0, z: 3, yaw: 0, speed: 3.45 } })
  correrVfx(vfx, s, 1.5)
  s.p.yaw = Math.PI / 2
  correrVfx(vfx, s, 0.1)
  assert.ok(cerca(quads(), 0, 3).length >= 1)
})
prueba('vfx: la estela sigue a la tabla solo en movimiento', async () => {
  const { vfx, quads } = await nuevoVfx()
  const board = { x: 0, y: 1, z: 3 }
  const s = estado({ p: { x: 0, z: 3, yaw: Math.PI / 2 } })
  correrVfx(vfx, s, 1, { board })
  const quieta = quads().filter((q) => q.y > 0.8 && q.z > 2).length
  s.p.speed = 2.35
  correrVfx(vfx, s, 1, { board }, (dt) => {
    s.p.x += 2.35 * dt
    board.x += 2.35 * dt
  })
  const estela = quads().filter((q) => q.y > 0.8 && q.z > 2)
  assert.equal(quieta, 0)
  assert.ok(estela.length >= 3, 'estela ' + estela.length)
  assert.ok(estela.every((q) => q.x < board.x + 0.3))
})
prueba('vfx: el anillo de acecho se cierra sobre Lois y desaparece al terminar', async () => {
  const { vfx, quads } = await nuevoVfx()
  const s = estado({ p: { x: 5, z: -0.7 } })
  const anillo = () => Math.max(0, ...cerca(quads(), 5.05, 1.65, 0.3).filter((q) => q.plano && q.y < 0.1).map((q) => q.lado))
  correrVfx(vfx, s, 0.2)
  assert.equal(anillo(), 0)
  s.dogStalk = 0.15
  correrVfx(vfx, s, 0.05)
  const ancho = anillo()
  s.dogStalk = 0.9
  correrVfx(vfx, s, 0.05)
  const angosto = anillo()
  assert.ok(ancho > angosto && angosto > 1, `${ancho} → ${angosto}`)
  s.dogStalk = 0
  s.following = true
  correrVfx(vfx, s, 1)
  assert.equal(anillo(), 0)
  s.following = false
  s.phase = 'won'
  s.dogStalk = 0.5
  correrVfx(vfx, s, 0.1)
  assert.equal(anillo(), 0, 'acecho fuera de la partida')
})
prueba('vfx: el envión por esquive justo deja chispas solo mientras dura', async () => {
  const { vfx, quads } = await nuevoVfx()
  const s = estado({ p: { x: 0, z: 3, yaw: Math.PI / 2, speed: 2.35 } })
  correrVfx(vfx, s, 2)
  const antes = cerca(quads(), 0, 3).length
  s.p.dashBoost = 0.5
  correrVfx(vfx, s, 0.3)
  assert.ok(cerca(quads(), 0, 3).length > antes)
  s.p.dashBoost = 0
  correrVfx(vfx, s, 1)
  assert.equal(cerca(quads(), 0, 3).length, antes)
})
prueba('vfx: el gol de Kichi destella una vez, aunque también llegue por onEvent', async () => {
  const { vfx, quads } = await nuevoVfx()
  const s = estado()
  correrVfx(vfx, s, 0.3)
  const base = quads().length
  s.kichiTriggered = true
  s.kichiPhase = 'goal'
  correrVfx(vfx, s, 0.05)
  const uno = quads().length
  assert.ok(uno > base + 3)
  assert.equal(vfx.onEvent('goal'), true)
  correrVfx(vfx, s, 0.02)
  assert.ok(quads().length <= uno + 1, 'duplicado')
  correrVfx(vfx, s, 3)
  assert.ok(quads().length <= base + 4)
})
prueba('vfx: eventos conocidos responden, los desconocidos se ignoran', async () => {
  const { vfx, quads } = await nuevoVfx()
  const s = estado()
  correrVfx(vfx, s, 0.1)
  for (const tipo of ['pick', 'kick', 'serve', 'dodge', 'goal']) {
    assert.equal(vfx.onEvent(tipo, { x: 1, y: 0.2, z: 3 }), true, tipo)
    assert.equal(vfx.onEvent(tipo), true, tipo + ' sin payload')
  }
  const n = quads().length
  correrVfx(vfx, s, 0.05)
  assert.ok(quads().length > n)
  assert.equal(vfx.onEvent('cualquiera', {}), false)
})
prueba('vfx: el pool tiene techo aunque se dispare todo junto', async () => {
  const { vfx, malla, app } = await nuevoVfx()
  const s = estado()
  const tope = malla.vertexBuffer.numVertices / 4
  for (let i = 0; i < 400; i++) {
    for (const t of ['pick', 'kick', 'serve', 'dodge', 'goal']) vfx.onEvent(t, { x: 0, y: 0, z: 0 })
    correrVfx(vfx, s, 1 / 60)
    assert.ok(malla.primitive[0].count / 6 <= tope)
  }
  assert.ok(tope <= 128, 'tope ' + tope)
  assert.equal(app.root.children.length, 1)
})
prueba('vfx: movimiento reducido = sin partículas, con los avisos fijos', async () => {
  const { vfx, quads } = await nuevoVfx({ reduced: true })
  const s = estado({ dogStalk: 0.3, p: { speed: 3.4 } })
  correrVfx(vfx, s, 0.2, { board: { x: 0, y: 1, z: 2 } })
  const a = cerca(quads(), 5.05, 1.65, 0.3).filter((q) => q.plano)
  assert.ok(a.length >= 1, 'se perdió el aviso')
  const n = quads().length
  s.dogStalk = 0.9
  for (const t of ['pick', 'kick', 'serve', 'dodge']) vfx.onEvent(t, { x: 0, y: 0, z: 3 })
  correrVfx(vfx, s, 0.2)
  const b = cerca(quads(), 5.05, 1.65, 0.3).filter((q) => q.plano)
  assert.equal(quads().length, n)
  assert.equal(a[0].lado, b[0].lado, 'el anillo no debe moverse')
})
prueba('vfx: la revancha limpia todo', async () => {
  const { vfx, quads } = await nuevoVfx()
  const s = estado()
  correrVfx(vfx, s, 1)
  vfx.onEvent('kick', { x: 0, z: 3 })
  s.time = 0
  s.phase = 'walk'
  correrVfx(vfx, s, 1 / 60)
  assert.equal(cerca(quads(), 0, 3).length, 0)
})
prueba('rim: solo toca materiales compatibles, no ensucia los compartidos y se puede repetir', async () => {
  const { vfx, pc } = await nuevoVfx()
  const std = new pc.StandardMaterial(), plano = new pc.StandardMaterial(), otro = new pc.Material()
  plano.useLighting = false
  const mis = [std, std, plano, otro, null].map((material) => ({ material }))
  const modelo = { findComponents: () => [{ meshInstances: mis }] }
  // En Node el dispositivo no es WebGL2: debe degradar sin tocar nada.
  assert.equal(vfx.applyStylizedRim(modelo, '#ffb45c', 1), 0)
  assert.equal(mis[0].material, std)
  for (const m of [null, undefined, {}]) assert.equal(vfx.applyStylizedRim(m, 'zzz', NaN), 0)
})
prueba('vfx: destroy es idempotente y update posterior no explota', async () => {
  const { vfx, app } = await nuevoVfx()
  correrVfx(vfx, estado(), 0.1)
  vfx.destroy()
  vfx.destroy()
  assert.equal(app.root.children.length, 0)
  vfx.update(estado(), 1 / 60)
  assert.equal(vfx.onEvent('kick'), false)
})
async function asignaciones() {
  const { vfx, quads } = await nuevoVfx()
  const { api } = await nuevaCamara()
  const s = estado({ dogStalk: 0.5, kichiTriggered: true, cheer: 1.1, p: { speed: 2.35, yaw: 1 } })
  const hooks = { board: { x: 0.1, y: 1.1, z: 2.1 }, reduced: false }, ctx = { drop: { x: 0.5, z: 0.5 } }
  // modo 1: pool lleno y vivo, sin nacimientos · 2: partida (nacen partículas)
  const vuelta = (n, modo) => {
    const dt = modo === 2 ? 0.0166 : 1e-7
    for (let i = 0; i < n; i++) {
      s.time += dt
      if (modo === 2) {
        s.p.x = Math.sin(s.time) * 3
        hooks.board.x = s.p.x
        s.p.speed = i % 90 < 45 ? 2.35 : 0.01
      }
      vfx.update(s, dt, hooks)
      api.update(s, dt, dt, ctx)
    }
  }
  // Muestreo de V8: solo cuenta lo asignado dentro de los dos módulos (y lo que ellos llaman).
  const { Session } = require('node:inspector')
  const medir = (modo) => {
    vuelta(20000, modo)
    if (modo === 1) for (let i = 0; i < 20; i++) vfx.onEvent('dodge', { x: 0, z: 0 })
    const sesion = new Session()
    let bytes = 0
    sesion.connect()
    sesion.post('HeapProfiler.startSampling', { samplingInterval: 128, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true })
    vuelta(20000, modo)
    sesion.post('HeapProfiler.stopSampling', (_, { profile }) => {
      const sumar = (n, dentro) => {
        dentro ||= /(vfx|camara)-quincho/.test(n.callFrame.url)
        if (dentro) bytes += n.selfSize
        for (const c of n.children) sumar(c, dentro)
      }
      sumar(profile.head, false)
    })
    sesion.disconnect()
    return bytes / 20000
  }
  const partida = medir(2)
  s.p.speed = 2.35
  const lleno = medir(1), vivas = quads().length
  console.log(`   asignado por cuadro: ${lleno.toFixed(1)} B con ${vivas} sprites vivos; ${partida.toFixed(1)} B en partida (números al nacer partículas)`)
  assert.ok(vivas > 80, 'pool vacío: ' + vivas)
  assert.ok(lleno < 2, lleno + ' B por cuadro sin nacimientos')
  assert.ok(partida > 0 && partida < 160, partida + ' B por cuadro en partida')
}
// En un proceso limpio: las pruebas anteriores le cambian al JIT qué números mete en caja.
prueba('cámara y vfx: sin asignaciones por cuadro', async () => {
  const r = require('node:child_process').spawnSync(process.execPath, [__filename, 'asignaciones'], { encoding: 'utf8' })
  process.stdout.write(r.stdout)
  assert.equal(r.status, 0, r.stderr.split('\n').find((l) => l.includes('Error')) || r.stderr.slice(0, 300))
})

// ---------------------------------------------------------------- Chrome con GPU
const CABLEADO = [
  ["import {useRigPilot,setupRigPlayer} from './rig-jugador.mjs'", "$&\nimport {createQuinchoCamera} from './camara-quincho.mjs'\nimport {attachQuinchoVfx} from './vfx-quincho.mjs'"],
  ['const camRight=camera.right.clone(),camUp=camera.up.clone()', '$&\n  const camara=createQuinchoCamera(pc,camera,arm,camRight,camUp)'],
  ['    frame(0,0)\n', '    camara.resize(innerWidth,innerHeight,reduced.matches)\n'],
  ['  grill.setPosition(5.62,0,-4.22)\n', "  const vfx=attachQuinchoVfx(pc,app,{camera,camRight,camUp,reduced})\n  const RIM=[[rig?rig.model:player,'#ffb45c',.95],[dog,'#ffb45c',.9],[kichi,'#ffc27a',.8],[board,'#ffa94a',.7]]\n  for(const [m,c,k] of RIM)vfx.applyStylizedRim(m,c,k)\n  window.__cap5={pc,app,vfx,camera,RIM}\n$&"],
  ['const shake=n=>{if(!reduced.matches)trauma=Math.min(1,trauma+n)}', 'const shake=n=>camara.shake(n)'],
  ['    if(rig)rig.reset()\n', '$&    camara.reset()\n'],
  ['kicked=true;shake(.4);cam.punch=.022', "kicked=true;shake(.4);vfx.onEvent('kick',b)"],
  ['dropped=false;shake(.62);cam.punch=.03', 'dropped=false;shake(.62);camara.pulse(.03)'],
  ['landed=true;shake(.5);cam.punch=.02', "landed=true;shake(.5);vfx.onEvent('serve',boardPos)"],
  ['      pickT=0;vis.sq.v-=2.4\n', "$&      vfx.onEvent('pick',support)\n"],
  ['      shake(.34);vis.sq.v+=2.2\n', "$&      vfx.onEvent('dodge',p)\n"],
  ['    frame(Math.sin(cam.shakeT*1.7)*mag,Math.sin(cam.shakeT*2.3)*mag)', '    camara.update(s,dt,rdt,{drop})\n    vfx.update(s,dt,{board:boardPos,reduced:reduced.matches})'],
  ['    try{app.destroy()}catch{}', '    vfx.destroy()\n$&'],
]
function cablear(texto) {
  if (texto.includes('./vfx-quincho.mjs')) return texto
  texto = texto.replace(/\r\n/g, '\n')
  for (const [de, a] of CABLEADO) {
    assert.equal(texto.split(de).length, 2, 'escena.mjs cambió y el cableado no encuentra: ' + de)
    texto = texto.replace(de, () => a.replace('$&', () => de))
  }
  return texto
}
const TIPOS = { '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2' }

async function abrir({ ancho, alto, tactil = false, reducido = false, rig = 'b' }) {
  const { chromium } = require(process.env.PLAYWRIGHT || 'playwright')
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] })
  const page = await browser.newPage({ viewport: { width: ancho, height: alto }, hasTouch: tactil, isMobile: tactil, deviceScaleFactor: tactil ? 2 : 1, reducedMotion: reducido ? 'reduce' : 'no-preference' })
  const errores = []
  page.on('pageerror', (e) => errores.push(e.message))
  page.on('console', (m) => {
    if (['warning', 'error'].includes(m.type())) errores.push(m.text().slice(0, 600))
  })
  page.on('requestfailed', (r) => errores.push('red ' + r.url()))
  await page.route('https://quincho.test/**', (route) => {
    const ruta = new URL(route.request().url()).pathname
    const archivo = path.join(DIST, ruta === '/' ? 'index.html' : ruta)
    if (!fs.existsSync(archivo)) {
      errores.push('404 ' + ruta)
      return route.fulfill({ status: 404, body: '' })
    }
    let body = fs.readFileSync(archivo)
    if (ruta === '/juego.mjs') {
      const t = body.toString()
      assert.ok(t.includes('const state = fresh()'))
      body = t.replace('const state = fresh()', 'const state = window.__s = fresh()')
    }
    if (ruta === '/escena.mjs') body = cablear(body.toString())
    return route.fulfill({ contentType: TIPOS[path.extname(archivo)] || 'application/octet-stream', body })
  })
  await page.goto('https://quincho.test/?mapa&rig=' + rig)
  await page.locator('[data-chapter=cap5]').click()
  await page.waitForSelector('#hud:not([hidden])', { timeout: 30000 })
  await page.evaluate(() => {
    window.__ft = []
    window.__hud = new Set()
    let previo = performance.now(), n = 0
    const caja = (id) => {
      const e = document.querySelector(id)
      return e && !e.hidden && e.getClientRects().length ? e.getBoundingClientRect() : null
    }
    // Pulso de #action incluido: se suma lo que sobresale el ::after en su punto más grande.
    function revisar() {
      const l = ['#task', '#top-controls', '#pad', '#keys', '#action', '#notice'].map((id) => [id, caja(id)]).filter((x) => x[1])
      l.push(['reservada', { left: innerWidth - 185, right: innerWidth, top: innerHeight - 56, bottom: innerHeight }])
      const e = document.querySelector('#action')
      if (caja('#action')) l.push(['pulso', { left: e.offsetLeft - 13, right: e.offsetLeft + e.offsetWidth + 13, top: e.offsetTop - 13, bottom: e.offsetTop + e.offsetHeight + 13 }])
      l.forEach(([a, p], i) => {
        if (a !== 'reservada' && (p.left < 0 || p.top < 0 || p.right > innerWidth || p.bottom > innerHeight)) __hud.add('fuera ' + a)
        for (const [b, q] of l.slice(i + 1)) {
          if (a === '#action' && b === 'pulso') continue
          if (p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom) __hud.add(a + ' x ' + b)
        }
      })
    }
    requestAnimationFrame(function tick(t) {
      __ft.push(t - previo)
      previo = t
      if (++n % 12 === 0) revisar()
      requestAnimationFrame(tick)
    })
  })
  return { browser, page, errores }
}
const leer = (page) => page.evaluate(() => ({ x: __s.p.x, z: __s.p.z, phase: __s.phase }))
async function ir(page, x, z) {
  const C = Math.cos(YAW), S = Math.sin(YAW)
  let actuales = []
  const teclas = async (nuevas) => {
    for (const k of actuales) if (!nuevas.includes(k)) await page.keyboard.up(k)
    for (const k of nuevas) if (!actuales.includes(k)) await page.keyboard.down(k)
    actuales = nuevas
  }
  for (let i = 0; i < 400; i++) {
    const s = await leer(page)
    const dx = x - s.x, dz = z - s.z
    if (!['walk', 'carry'].includes(s.phase) || Math.hypot(dx, dz) < 0.25) break
    const a = (Math.round(Math.atan2(dx * S + dz * C, dx * C - dz * S) / (Math.PI / 4)) * Math.PI) / 4
    const k = []
    if (Math.cos(a) > 0.3) k.push('d')
    if (Math.cos(a) < -0.3) k.push('a')
    if (Math.sin(a) > 0.3) k.push('s')
    if (Math.sin(a) < -0.3) k.push('w')
    await teclas(k)
    await page.waitForTimeout(20)
  }
  await teclas([])
}
// Apaga y prende el rim con el juego en pausa y cuenta los píxeles que cambian de verdad.
const medirRim = (page) =>
  page.evaluate(async () => {
    const { app, vfx, RIM } = __cap5
    const gl = app.graphicsDevice.gl
    const previoError = gl.getError()
    const foto = () =>
      new Promise((ok) => {
        let n = 0
        const ver = () => {
          if (++n < 4) return
          app.off('frameend', ver)
          const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, d = new Uint8Array(w * h * 4)
          const previo = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null)
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d)
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER, previo)
          ok(d)
        }
        app.on('frameend', ver)
      })
    app.timeScale = 0 // el esqueleto sigue animándose en pausa: se congela para comparar
    const materiales = RIM.map(([m, c]) => vfx.applyStylizedRim(m, c, 0))
    const sin = await foto(), control = await foto()
    for (const [m, c, k] of RIM) vfx.applyStylizedRim(m, c, k)
    const con = await foto()
    app.timeScale = 1
    let cambio = 0, ruido = 0, r = 0, b = 0, negros = 0
    for (let i = 0; i < sin.length; i += 4) {
      if (Math.abs(control[i] - sin[i]) > 3) ruido++
      if (con[i] - sin[i] > 3) {
        cambio++
        r += con[i] - sin[i]
        b += con[i + 2] - sin[i + 2]
      }
      if (con[i] + con[i + 1] + con[i + 2] < 6) negros++
    }
    return { materiales, cambio, ruido, rojo: r / cambio, azul: b / cambio, negros, total: sin.length / 4, glError: previoError || gl.getError() }
  })
const resumen = (ft) => {
  const l = ft.filter((v) => v > 0).sort((a, b) => a - b)
  return { n: l.length, p50: +l[Math.floor(l.length * 0.5)].toFixed(1), p95: +l[Math.floor(l.length * 0.95)].toFixed(1), max: +l[l.length - 1].toFixed(1) }
}
const cortar = (page) => page.evaluate(() => __ft.splice(0))

async function partidaGpu({ nombre, ...opciones }) {
  const { browser, page, errores } = await abrir(opciones)
  const foto = (n) => page.screenshot({ path: path.join(LOCAL, `visual-${nombre}-${n}.png`) })
  const ft = []
  const { ancho: w, alto: h } = opciones
  // Las capturas frenan el navegador: se descartan los cuadros de alrededor.
  const capturar = async (n) => {
    ft.push(...(await cortar(page)))
    await foto(n)
    await page.waitForTimeout(260)
    await cortar(page)
  }
  try {
    const gpu = await page.evaluate(() => {
      const gl = __cap5.app.graphicsDevice.gl, e = gl.getExtension('WEBGL_debug_renderer_info')
      return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
    })
    assert.ok(!/swiftshader|llvmpipe|software/i.test(gpu), 'sin GPU real: ' + gpu)
    await page.waitForTimeout(1700)
    await cortar(page)
    // Tramo limpio de fluidez sin capturas ni IPC (con Pista B el recorrido dura ~2.5x menos).
    await page.keyboard.down('d')
    await page.waitForTimeout(1200)
    await page.keyboard.up('d')
    await page.keyboard.down('a')
    await page.waitForTimeout(1200)
    await page.keyboard.up('a')
    await ir(page, 6.1, 2.7)
    await ir(page, 6.1, -2.45)
    await capturar('1-parrilla')
    assert.equal(await page.locator('#action').getAttribute('aria-disabled'), 'false')
    const pulso = await page.evaluate(() => {
      const c = getComputedStyle(document.querySelector('#action'), '::after')
      return { content: c.content, anim: c.animationName, opacity: c.opacity }
    })
    assert.notEqual(pulso.content, 'none', 'sin anillo en #action')
    assert.equal(pulso.anim === 'none', !!opciones.reducido, 'pulso ' + JSON.stringify(pulso))
    await page.keyboard.press('e')
    await page.waitForTimeout(600)
    // Acecho: se fuerza el dato del contrato para verlo también con las reglas actuales.
    const aviso = await page.evaluate(async () => {
      Object.assign(__s.p, { x: 5, z: -1.1 })
      Object.assign(__s.dog, { x: 5.05, z: 1.65, speed: 0 })
      const t0 = performance.now()
      await new Promise((ok) =>
        requestAnimationFrame(function sube(t) {
          const u = (t - t0) / 280
          __s.dogStalk = Math.min(0.75, Math.max(0.01, u))
          u < 0.75 ? requestAnimationFrame(sube) : ok()
        }))
      const { pc, camera } = __cap5
      const p = (y) => {
        const v = camera.camera.worldToScreen(new pc.Vec3(__s.dog.x, y, __s.dog.z))
        return [v.x, v.y]
      }
      return { arriba: p(1.85), pies: p(0), orto: camera.camera.orthoHeight }
    })
    await capturar('2-acecho')
    for (const [x, y] of [aviso.arriba, aviso.pies]) assert.ok(x > 40 && x < w - 40 && y > 40 && y < h - 56, 'Lois fuera de cuadro ' + JSON.stringify(aviso))
    await page.evaluate(() => {
      // Con Pista B integrada, dogStalk > 0 puede disparar persecución durante la captura; restaurar para probar la patada.
      Object.assign(__s, { phase: 'carry', reason: '', dogStalk: 0, following: false, onWest: false, kickTime: -1 })
      Object.assign(__s.dog, { x: 5.05, z: 1.65, speed: 0 })
      Object.assign(__s.p, { x: 4.65, z: -2.2, vx: 0, vz: 0, speed: 0 })
    })
    await page.waitForTimeout(120)
    await page.keyboard.press('e')
    await page.waitForTimeout(190)
    await capturar('3-patada')
    await page.waitForTimeout(700)
    // Lois lejos, para llegar a la tele y ver el gol completo.
    await page.evaluate(() => {
      Object.assign(__s, { onWest: false, kickTime: 3, following: false })
      Object.assign(__s.dog, { x: 5.05, z: 1.65 })
      Object.assign(__s.p, { x: -1.9, z: -2.1 })
    })
    const aLaTele = ir(page, -3.1, -2.1)
    await page.waitForFunction(() => __s.kichiTriggered && __s.cheer > 0.1, null, { timeout: 4000 })
    await capturar('4-gol')
    await aLaTele
    await page.evaluate(() => {
      if (__s.phase !== 'carry') Object.assign(__s, { phase: 'carry' })
      Object.assign(__s.p, { x: 3.2, z: 2.35 })
      Object.assign(__s, { following: false, cheer: 4 })
    })
    const viaje = ir(page, -2, 2.35)
    await page.waitForTimeout(900)
    await capturar('5-estela')
    await viaje
    await page.keyboard.press('e')
    await page.waitForTimeout(700)
    await capturar('6-servir')
    ft.push(...(await cortar(page)))
    await page.waitForSelector('#modal:not([hidden])', { timeout: 5000 })
    await page.locator('#accept').click()
    await page.waitForTimeout(500)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(150)
    const rim = await medirRim(page)
    const hud = await page.evaluate(() => [...__hud])
    const cuadros = resumen(ft)
    console.log(JSON.stringify({ caso: nombre, gpu: gpu.slice(0, 70), cuadros, orto: +aviso.orto.toFixed(2), rim: { pixeles: rim.cambio, rojo: +(+rim.rojo).toFixed(1), azul: +(+rim.azul).toFixed(1) } }))
    assert.deepEqual(rim.materiales.map((n) => n > 0), [true, true, true, true], JSON.stringify(rim))
    assert.equal(rim.ruido, 0, 'la escena en pausa no está quieta')
    assert.ok(rim.cambio > 150, 'el rim no se ve: ' + JSON.stringify(rim))
    assert.ok(rim.rojo > rim.azul * 1.5, 'el rim no es cálido: ' + JSON.stringify(rim))
    assert.equal(rim.glError, 0)
    assert.deepEqual(errores, [])
    assert.deepEqual(hud, [])
    assert.ok(cuadros.n > 200 && cuadros.p95 <= 20, 'p95 ' + JSON.stringify(cuadros))
    await page.keyboard.press('Escape')
    await page.locator('#back-map').click()
    await page.waitForSelector('[data-chapter=cap5]')
    await page.waitForTimeout(300)
    assert.deepEqual(errores, [])
  } finally {
    await browser.close()
  }
}

;(async () => {
  const modo = process.argv[2] || 'todo'
  if (modo === 'asignaciones') return asignaciones()
  fs.mkdirSync(LOCAL, { recursive: true })
  let fallas = 0
  const correrUna = async (nombre, fn) => {
    try {
      await fn()
      console.log('ok  ' + nombre)
    } catch (e) {
      fallas++
      console.log('MAL ' + nombre + '\n    ' + String(e.message).slice(0, 700).replace(/\n/g, '\n    '))
    }
  }
  if (modo !== 'gpu') for (const [n, f] of pruebas) await correrUna(n, f)
  if (modo !== 'contrato') {
    for (const c of [
      { nombre: 'escritorio', ancho: 1280, alto: 720 },
      { nombre: 'movil', ancho: 844, alto: 390, tactil: true },
      { nombre: 'reducido', ancho: 844, alto: 390, tactil: true, reducido: true },
      { nombre: 'rig-a', ancho: 844, alto: 390, tactil: true, rig: 'a' },
    ].filter((c) => !process.argv[3] || c.nombre === process.argv[3])) await correrUna('Chrome GPU ' + c.nombre, () => partidaGpu(c))
  }
  console.log(fallas ? fallas + ' FALLAS' : 'TODO OK')
  process.exitCode = fallas ? 1 : 0
})()
