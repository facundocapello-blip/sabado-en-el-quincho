// Facu, Lois y Kichi del Cap. 5 con los mismos dibujos que el resto de la saga.
// Cada uno es un cartón parado en el patio 3D: mira siempre a cámara, elige el dibujo según para
// dónde va (de costado, de frente o de espaldas) y avanza los cuadros con la distancia que recorre.
// Cumple la misma interfaz que los muñecos articulados (rig-elenco.mjs), que siguen en ?rig=b.
import { CUADROS5 } from './elenco5-datos.mjs'
import { KICK_HIT } from './reglas.mjs'

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const lerp = (a, b, t) => a + (b - a) * t
const smooth = (t) => {
  t = clamp(t)
  return t * t * (3 - 2 * t)
}
const RAD = Math.PI / 180
const CAMARA = 18 // grados que está girada la cámara del patio

/** 'a' muñecos viejos · 'b' muñecos articulados · 'c' dibujos (lo normal). */
export function modoElenco() {
  if (typeof window === 'undefined') return 'c'
  const q = window.__rig || new URLSearchParams(window.location.search).get('rig')
  return q === 'a' || q === 'b' ? q : 'c'
}

/** De qué lado se lo ve según su rumbo. `antes` evita que titile en las diagonales. */
export function vistaDe(rumbo, antes = null) {
  const s = Math.sin((rumbo - CAMARA) * RAD)
  const c = Math.cos((rumbo - CAMARA) * RAD)
  const deCostado = Math.abs(s) > (antes?.vista === 'lado' ? 0.4 : 0.6)
  return {
    vista: deCostado ? 'lado' : c > 0 ? 'frente' : 'espalda',
    mira: Math.abs(s) > 0.2 ? Math.sign(s) : antes?.mira || 1,
  }
}

// Unidades de patio que avanza en un ciclo completo de ocho cuadros
const ZANCADA = Object.freeze({ facu: 2.05, lleva: 1.95, 'lois-corre': 2.7, 'lois-camina': 1.5 })
const ANDA = Object.freeze({ lado: 'facu-anda', frente: 'facu-anda-frente', espalda: 'facu-anda-espalda' })
const LLEVA = Object.freeze({ lado: 'facu-camina', frente: 'facu-lleva-frente', espalda: 'facu-lleva-espalda' })
const CORRE = Object.freeze({ lado: 'lois-corre', frente: 'lois-corre-frente', espalda: 'lois-corre-espalda' })
// Cuadro con los dos pies casi juntos: sirve para quedarse parado mirando para ese lado
const PARADO = Object.freeze({ 'facu-anda': 2, 'facu-anda-frente': 5, 'facu-anda-espalda': 1, 'facu-lleva-frente': 5, 'facu-lleva-espalda': 1 })

const TOMA = 0.28 // segundos desde que agarra la tabla hasta que la tiene en las manos
const PATEA = [KICK_HIT * 0.33, KICK_HIT * 0.66, KICK_HIT, KICK_HIT + 0.06, KICK_HIT + 0.17, KICK_HIT + 0.27]
const CAE = [0.12, 0.26, 0.4, 0.62, 0.95, 1.7]
const cuadroEn = (cortes, t) => {
  const i = cortes.findIndex((c) => t < c)
  return i < 0 ? cortes.length : i
}
const enBucle = (cuadros, ms, t) => cuadros[Math.floor((t * 1000) / ms) % cuadros.length]

/** Qué dibujo va: { clave, cuadro } fijo o { clave, zancada } si camina. `tabla`: la lleva dibujada en las manos. */
export function gestoFacu({ phase, speed = 0, pickT = 9, wt = 0, lt = 0, kickTime = -1, quieto = 0, t = 0 }, vista) {
  if (phase === 'won') {
    if (wt >= 0.44) return { clave: 'facu-festeja', cuadro: enBucle([0, 1, 2, 3, 4, 5, 6, 7], 95, wt - 0.44) }
    return wt < 0.14 ? { ...conTabla(vista), tabla: true } : { clave: ANDA[vista], cuadro: PARADO[ANDA[vista]] }
  }
  if (phase === 'lost') {
    const n = cuadroEn(CAE, lt)
    return { clave: 'facu-tropieza', cuadro: n < 6 ? n : enBucle([6, 7], 1100, lt - 1.7) }
  }
  if (phase === 'carry') {
    if (pickT < TOMA) return { clave: ANDA.espalda, cuadro: PARADO[ANDA.espalda] }
    if (kickTime >= 0 && kickTime < 0.46) return { clave: 'facu-pateatabla', cuadro: 1 + cuadroEn(PATEA, kickTime), tabla: true }
    if (speed > 0.12) return { clave: LLEVA[vista], zancada: ZANCADA.lleva, tabla: true }
    return { ...conTabla(vista), tabla: true }
  }
  if (speed > 0.12) return { clave: ANDA[vista], zancada: ZANCADA.facu }
  // Frena mirando para donde iba y enseguida se da vuelta a esperarte
  if (quieto < 0.16) return { clave: ANDA[vista], cuadro: PARADO[ANDA[vista]] }
  return { clave: 'facu-quieto', cuadro: enBucle([0, 0, 0, 0, 0, 1, 2, 3, 4, 4, 5, 5, 6, 6, 7, 0], 130, t) }
}
const conTabla = (vista) => (vista === 'lado' ? { clave: 'facu-pateatabla', cuadro: 0 } : { clave: LLEVA[vista], cuadro: PARADO[LLEVA[vista]] })

export function gestoLois({ phase, reason = '', speed = 0, stalk = 0, juega = 0, following = false, lt = 0, wt = 0, t = 0 }, vista) {
  const todos = [0, 1, 2, 3, 4, 5, 6, 7]
  if (phase === 'lost' && reason === 'lois') {
    return lt < 0.4 ? { clave: 'lois-corre', cuadro: lt < 0.3 ? 0 : 1 } : { clave: 'lois-come', cuadro: enBucle(todos, 190, lt - 0.4) }
  }
  if (phase === 'won' && wt > 0.44) return { clave: 'lois-juega', cuadro: enBucle(todos, 105, wt - 0.44) }
  if (following || speed > 2.2) return { clave: CORRE[vista], zancada: ZANCADA['lois-corre'] }
  if (speed > 0.22) return vista === 'lado' ? { clave: 'lois-camina', zancada: ZANCADA['lois-camina'] } : { clave: CORRE[vista], zancada: 1.8 }
  if (stalk > 0.05) return { clave: 'lois-acecha', cuadro: enBucle([6, 7, 6, 7, 0, 1, 2, 3, 4, 5], 170, t) }
  if (juega) return { clave: 'lois-juega', cuadro: enBucle(todos, 150, t) }
  return { clave: 'lois-relame', cuadro: enBucle([0, 0, 0, 0, 7, 7, 0, 1, 2, 3, 4, 5, 5, 6], 190, t) }
}

export function gestoKichi({ phase, kichiPhase = '', raise = 0, nearTv = false, wt = 0, t = 0 }) {
  const gol = [0, 1, 2, 3, 4, 5, 6, 5, 1]
  if (phase === 'won' && wt > 0.44) return { clave: 'kichi-gol', cuadro: enBucle(gol, 95, wt - 0.44) }
  if (kichiPhase === 'goal') return { clave: 'kichi-gol', cuadro: enBucle(gol, 88, t) }
  if (kichiPhase === 'return' && raise > 0.4) return { clave: 'kichi-enoja', cuadro: enBucle([2, 3, 4, 3], 170, t) }
  if (kichiPhase === 'tense' || nearTv) return { clave: 'kichi-espalda', cuadro: enBucle([3, 4, 5, 5, 4], 190, t) }
  return { clave: 'kichi-espalda', cuadro: enBucle([0, 0, 0, 1, 1, 0, 0, 2, 2, 0, 6, 0], 420, t) }
}

// ---------------------------------------------------------------- dibujo en el patio
const VERT = `
attribute vec3 aPosition;
uniform mat4 matrix_viewProjection;
uniform vec3 uPie;
uniform vec3 uAncho;
uniform vec3 uAlto;
uniform vec4 uCelda;
varying vec2 vUv;
void main(void) {
	vUv = uCelda.xy + vec2(aPosition.x, 1.0 - aPosition.y) * uCelda.zw;
	gl_Position = matrix_viewProjection * vec4(uPie + uAncho * aPosition.x + uAlto * aPosition.y, 1.0);
}`
// La hoja viene con alfa premultiplicado y en el mismo espacio de color que la pantalla: sale tal cual se dibujó.
const FRAG = `
uniform sampler2D uHoja;
uniform vec4 uTinte;
varying vec2 vUv;
void main(void) {
	vec4 c = texture2D(uHoja, vUv);
	if (c.a < 0.03) discard;
	gl_FragColor = vec4(c.rgb * uTinte.rgb, c.a) * uTinte.a;
}`

// Alto en unidades de patio del personaje de pie (lo que en la hoja mide `alto`)
const TALLA = Object.freeze({ facu: 2.62, lois: 1.36, kichi: 2.55 })
const TINTE = [1, 0.975, 0.93, 1]
const TINTE_SOMBRA = [0, 0, 0, 0.24]
const SOL = [0.5, -0.62] // hacia dónde cae la sombra, por unidad de alto

export async function createElencoDibujado(pc, app, { camRight, camUp }) {
  const device = app.graphicsDevice
  const hojas = Object.fromEntries(
    await Promise.all(
      Object.keys(CUADROS5).map(async (clave) => {
        const img = new Image()
        img.src = new URL(`./elenco5/${clave}.webp`, import.meta.url).href
        await img.decode()
        const hoja = new pc.Texture(device, {
          name: clave, width: img.naturalWidth, height: img.naturalHeight, format: pc.PIXELFORMAT_RGBA8, mipmaps: true,
          premultiplyAlpha: true, flipY: false, addressU: pc.ADDRESS_CLAMP_TO_EDGE, addressV: pc.ADDRESS_CLAMP_TO_EDGE,
        })
        hoja.setSource(img)
        hoja.upload()
        return [clave, hoja]
      })
    )
  )

  const malla = new pc.Mesh(device)
  malla.setPositions([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0])
  malla.setIndices([0, 1, 2, 0, 2, 3])
  malla.update()

  function material(nombre, escribeProfundidad) {
    const m = new pc.ShaderMaterial({ uniqueName: nombre, vertexGLSL: VERT, fragmentGLSL: FRAG, attributes: { aPosition: pc.SEMANTIC_POSITION } })
    m.blendType = pc.BLEND_PREMULTIPLIED
    m.depthWrite = escribeProfundidad
    m.cull = pc.CULLFACE_NONE
    m.update()
    return m
  }
  const cuerpoMat = material('elenco-dibujado', true)
  const sombraMat = material('elenco-dibujado-sombra', false)

  function carton(nombre) {
    const entity = new pc.Entity(nombre)
    app.root.addChild(entity)
    // Primero las sombras, después los personajes y al final las partículas
    const piezas = [[cuerpoMat, 200, TINTE], [sombraMat, 220, TINTE_SOMBRA]].map(([m, orden, tinte]) => {
      const mi = new pc.MeshInstance(malla, m, entity)
      mi.cull = false
      mi.drawBucket = orden
      mi.setParameter('uTinte', tinte)
      return mi
    })
    entity.addComponent('render', { meshInstances: piezas, castShadows: false, receiveShadows: false })
    const talla = TALLA[nombre]
    const pie = new Float32Array(3), ancho = new Float32Array(3), alto = new Float32Array(3), celda = new Float32Array(4)
    const pieS = new Float32Array(3), altoS = new Float32Array(3)
    let giro = 1

    return {
      entity,
      /** Lugar en el patio de un punto del dibujo: `dx` hacia donde mira y `dy` hacia arriba, en altos de personaje. */
      punto: (dx, dy) => [entity.getPosition().x + camRight.x * dx * talla * camUp.y * Math.sign(giro), entity.getPosition().y + dy * talla, entity.getPosition().z + camRight.z * dx * talla * camUp.y * Math.sign(giro)],
      reset(mira = 1) { giro = mira },
      poner({ clave, cuadro, x, y = 0, z, mira = 1, ladeo = 0, estira = 0, dt = 0, reduced = false }) {
        const c = CUADROS5[clave]
        // Se da vuelta como una hoja de papel
        giro = reduced ? mira : giro + (mira - giro) * Math.min(1, dt * 20)
        const vuelta = Math.abs(giro) < 0.18 ? 0.18 * (Math.sign(giro) || 1) : giro
        const k = talla / c.alto // unidades de patio por punto de la hoja, en vertical
        const w = c.w * k * camUp.y * vuelta * (1 - estira * 0.5) // parado se ve acortado por la cámara; de ancho, no
        const h = c.h * k * (1 + estira)
        const s = Math.sin(ladeo * RAD), co = Math.cos(ladeo * RAD)
        ancho[0] = camRight.x * w * co; ancho[1] = -w * s / camUp.y; ancho[2] = camRight.z * w * co
        alto[0] = camRight.x * h * camUp.y * s; alto[1] = h * co; alto[2] = camRight.z * h * camUp.y * s
        const abajo = c.pie / c.h
        for (let i = 0; i < 3; i++) pie[i] = (i === 0 ? x : i === 1 ? y : z) - ancho[i] * c.cx - alto[i] * abajo
        celda[0] = (cuadro % 4) / 4; celda[1] = Math.floor(cuadro / 4) / 2; celda[2] = 0.25; celda[3] = 0.5
        altoS[0] = SOL[0] * h; altoS[1] = 0; altoS[2] = SOL[1] * h
        for (let i = 0; i < 3; i++) pieS[i] = (i === 0 ? x : i === 1 ? 0.018 : z) - (i === 1 ? 0 : ancho[i] * c.cx) - altoS[i] * abajo
        entity.setPosition(x, y, z)
        for (const [mi, p, v] of [[piezas[0], pie, alto], [piezas[1], pieS, altoS]]) {
          mi.setParameter('uHoja', hojas[clave])
          mi.setParameter('uPie', p)
          mi.setParameter('uAncho', ancho)
          mi.setParameter('uAlto', v)
          mi.setParameter('uCelda', celda)
        }
      },
    }
  }

  /** Lleva la cuenta de la distancia: el mismo paso sigue aunque cambie de costado a frente. */
  function andar() {
    let ciclo = 0
    return {
      cuadro(g, speed, dt) {
        if (!g.zancada) return g.cuadro
        ciclo = (ciclo + (speed * dt) / g.zancada) % 1
        return Math.floor(ciclo * 8) % 8
      },
      reset() { ciclo = 0 },
    }
  }

  function facu() {
    const c = carton('facu'), pasos = andar()
    let v = { vista: 'frente', mira: 1 }, quieto = 1, ultimo = null, tabla = false
    const grip = { getPosition: () => {
      const [x, y, z] = v.vista === 'lado' ? c.punto(0.36, 0.55) : c.punto(0, 0.53)
      return new pc.Vec3(x, y, z)
    } }
    return {
      entity: c.entity, model: null, grip,
      get tablaDibujada() { return tabla },
      reset() {
        v = { vista: 'frente', mira: 1 }
        quieto = 1
        tabla = false
        pasos.reset()
        c.reset()
      },
      update(e) {
        const { phase, speed, yawDeg, wt = 0, kickTime = -1, pX, pZ, rollDeg = 0, reduced = false, dt = 0, t = 0 } = e
        const aLaMesa = Math.atan2(-2 - pX, 0.78 - pZ) / RAD
        quieto = speed > 0.12 ? 0 : quieto + dt
        if (phase !== 'lost' && !(phase === 'won' && wt >= 0.44)) v = vistaDe(phase === 'won' ? aLaMesa : yawDeg, v)
        const g = gestoFacu({ ...e, kickTime, quieto, t: reduced ? 0 : t }, v.vista)
        const cuadro = pasos.cuadro(g, speed, dt)
        tabla = !!g.tabla
        const camina = !!g.zancada
        c.poner({ clave: g.clave, cuadro, x: pX, z: pZ, mira: v.mira, dt, reduced,
          ladeo: camina && !reduced ? clamp(rollDeg * 0.35, -5, 5) : 0,
          estira: camina || reduced || phase === 'lost' ? 0 : 0.008 * Math.sin(t * 2.7) })
        ultimo = { ...g, cuadro, vista: v.vista, mira: v.mira }
      },
      inspect: () => ({ rig: 'c', state: ultimo?.clave || '', ...ultimo, joints: { Grip: grip.getPosition().toArray?.() || [] } }),
    }
  }

  function lois() {
    const c = carton('lois'), pasos = andar()
    let v = { vista: 'lado', mira: -1 }, ultimo = null
    return {
      entity: c.entity, model: null,
      reset() {
        v = { vista: 'lado', mira: -1 }
        pasos.reset()
        c.reset(-1)
      },
      update(e) {
        const { phase, speed, yawDeg, dogX, dogZ, lt = 0, reason = '', dropX = dogX, dropZ = dogZ, rollDeg = 0, reduced = false, dt = 0, t = 0 } = e
        let x = dogX, y = 0, z = dogZ, rumbo = yawDeg
        if (phase === 'lost' && reason === 'lois') {
          // Salta a la tabla y se queda comiendo
          const u = smooth(lt / 0.4), dx = dropX - dogX, dz = dropZ - dogZ, n = Math.hypot(dx, dz) || 1, llega = Math.max(0, n - 0.72)
          x = dogX + (dx / n) * llega * u
          z = dogZ + (dz / n) * llega * u
          y = reduced ? 0 : Math.sin(clamp(lt / 0.4) * Math.PI) * 0.35
          rumbo = Math.atan2(dx, dz) / RAD
        }
        v = vistaDe(rumbo, v)
        const g = gestoLois({ ...e, t: reduced ? 0 : t }, v.vista)
        const cuadro = pasos.cuadro(g, speed, dt)
        c.poner({ clave: g.clave, cuadro, x, y, z, mira: v.mira, dt, reduced, ladeo: g.zancada && !reduced ? clamp(rollDeg * 0.3, -5, 5) : 0 })
        ultimo = { ...g, cuadro, vista: v.vista, mira: v.mira }
      },
      inspect: () => ({ rig: 'c', state: ultimo?.clave || '', ...ultimo }),
    }
  }

  function kichi() {
    const c = carton('kichi')
    let ultimo = null
    return {
      entity: c.entity, model: null,
      reset() { c.reset() },
      update(e) {
        const { kX, kZ, raise = 0, reduced = false, dt = 0, t = 0 } = e
        const g = gestoKichi({ ...e, t: reduced ? 0 : t })
        const sentado = g.clave === 'kichi-espalda'
        const salto = reduced ? 0 : Math.sin(clamp(raise) * Math.PI) * 0.16
        c.poner({ clave: g.clave, cuadro: g.cuadro, x: kX, y: sentado ? lerp(ASIENTO, 0, raise) : salto, z: kZ, dt, reduced, estira: sentado && !reduced ? 0.008 * Math.sin(t * 2.2) : 0 })
        ultimo = g
      },
      inspect: () => ({ rig: 'c', state: ultimo?.clave || '', ...ultimo }),
    }
  }

  return { facu: facu(), lois: lois(), kichi: kichi() }
}
const ASIENTO = 0.6 // altura del almohadón del sillón
