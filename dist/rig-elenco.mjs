// Módulo unificado del elenco 3D articulado (Facu, Lois y Kichi) para Cap. 5 («¡A la mesa!»).
// Reexporta a Facu desde rig-jugador.mjs y suma los controladores de AnimComponent + AnimStateGraph
// para Lois (cuadrúpedo, 6 clips) y Kichi (humanoide, 5 clips), preservando ?rig=a intacto.

export { useRigPilot, setupRigPlayer, RIG_CLIPS } from './rig-jugador.mjs'

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const lerp = (a, b, t) => a + (b - a) * t
const smooth = (t) => {
  t = clamp(t)
  return t * t * (3 - 2 * t)
}
const DEG = 180 / Math.PI
const shortAngle = (from, to) => from + (((to - from + 540) % 360) + 360) % 360 - 180

export const LOIS_CLIPS = [
  { name: 'idle', loop: true },
  { name: 'acechar', loop: true },
  { name: 'trotar', loop: true },
  { name: 'galopar', loop: true },
  { name: 'saltar_comer', loop: true },
  { name: 'festejo', loop: true },
]

export const KICHI_CLIPS = [
  { name: 'sentado', loop: true },
  { name: 'tension', loop: true },
  { name: 'pararse_gol', loop: true },
  { name: 'volver_sillon', loop: false },
  { name: 'festejo', loop: true },
]

const LOIS_BLEND = {
  idle: 0.14,
  acechar: 0.08,
  trotar: 0.10,
  galopar: 0.07,
  saltar_comer: 0.06,
  festejo: 0.10,
}

const KICHI_BLEND = {
  sentado: 0.16,
  tension: 0.10,
  pararse_gol: 0.06,
  volver_sillon: 0.12,
  festejo: 0.12,
}

function buildAnimRig(pc, root, containerResource, { entityName, clips, defaultState, jointNames, assetLabel }) {
  const wrap = new pc.Entity(entityName)
  root.addChild(wrap)

  const model = containerResource.instantiateRenderEntity({
    castShadows: true,
    receiveShadows: true,
  })
  wrap.addChild(model)

  const animAssets = containerResource.animations || []
  const byName = new Map(animAssets.map((a) => [a.resource?.name || a.name, a]))
  const missing = clips.filter((c) => !byName.has(c.name)).map((c) => c.name)
  if (missing.length) {
    throw new Error(
      `${assetLabel} sin clips requeridos (${missing.join(', ')}); disponibles: ${animAssets.map((a) => a.resource?.name || a.name).join(', ')}`
    )
  }

  const joints = {}
  for (const jn of jointNames) {
    const node = model.findByName(jn)
    if (node) joints[jn] = node
  }

  model.addComponent('anim', { activate: true })
  model.anim.loadStateGraph({
    layers: [
      {
        name: 'Base',
        states: [
          { name: 'START' },
          ...clips.map((c) => ({ name: c.name, speed: 1, loop: c.loop })),
        ],
        transitions: [{ from: 'START', to: defaultState }],
      },
    ],
    parameters: {},
  })

  for (const c of clips) {
    model.anim.assignAnimation(c.name, byName.get(c.name).resource)
  }

  const layer = model.anim.baseLayer
  layer.play(defaultState)

  return { wrap, model, layer, joints }
}

function sampleJoints(joints) {
  const out = {}
  for (const [k, node] of Object.entries(joints)) {
    const p = node.getPosition()
    out[k] = [+p.x.toFixed(4), +p.y.toFixed(4), +p.z.toFixed(4)]
  }
  return out
}

export function setupRigLois(pc, root, containerResource) {
  const { wrap, model, layer, joints } = buildAnimRig(pc, root, containerResource, {
    entityName: 'LoisRigWrap',
    clips: LOIS_CLIPS,
    defaultState: 'idle',
    jointNames: ['Pelvis', 'Chest', 'Head', 'EarL', 'EarR', 'PawFL', 'PawFR', 'PawBL', 'PawBR', 'Tail1', 'Tail2'],
    assetLabel: 'lois-rig.glb',
  })

  let currentState = 'idle'
  const qa = new pc.Quat()
  const qb = new pc.Quat()

  function transitionTo(nextState) {
    if (nextState === currentState) return
    layer.transition(nextState, LOIS_BLEND[nextState] ?? 0.1)
    currentState = nextState
  }

  function reset() {
    currentState = 'idle'
    // Vaciar antes de volver al reposo: con un cambio a medias, el siguiente gesto congelaba la escena.
    layer.reset()
    layer.play('idle')
    model.anim.speed = 1
  }

  function update({
    phase = 'walk',
    speed = 0,
    yawDeg = 0,
    stalk = 0,
    juega = 0,
    following = false,
    dogX = 0,
    dogZ = 0,
    lt = 0,
    wt = 0,
    reason = '',
    dropX = dogX,
    dropZ = dogZ,
    rollDeg = 0,
    reduced = false,
  } = {}) {
    let nextState = 'idle'
    let x = dogX
    let z = dogZ
    let y = 0
    let heading = yawDeg

    if (phase === 'lost' && reason === 'lois') {
      nextState = 'saltar_comer'
      const u = smooth(lt / 0.4)
      const dx = dropX - dogX
      const dz = dropZ - dogZ
      const n = Math.hypot(dx, dz) || 1
      const reach = Math.max(0, n - 0.72)
      x = dogX + (dx / n) * reach * u
      z = dogZ + (dz / n) * reach * u
      heading = lerp(yawDeg, shortAngle(yawDeg, Math.atan2(dx, dz) * DEG), smooth(lt / 0.22))
      y = reduced ? 0 : Math.sin(clamp(lt / 0.4) * Math.PI) * 0.28
    } else if (phase === 'won' && wt > 0.44) {
      nextState = 'festejo'
    } else if (following || speed > 2.2) {
      nextState = 'galopar'
    } else if (speed > 0.22) {
      nextState = 'trotar'
    } else if (stalk > 0.05) {
      nextState = 'acechar'
    } else if (juega) {
      nextState = 'festejo' // salta frente a la pelota: quiere jugar
    }

    transitionTo(nextState)

    let playSpeed = 1
    if (currentState === 'galopar') {
      playSpeed = clamp(speed / 1.85, 0.75, 2.2)
    } else if (currentState === 'trotar') {
      playSpeed = clamp(speed / 1.15, 0.65, 2.0)
    } else if (reduced && (currentState === 'idle' || currentState === 'festejo')) {
      playSpeed = 0.5
    }
    model.anim.speed = Number.isFinite(playSpeed) ? playSpeed : 1

    const bank = (currentState === 'galopar' || currentState === 'trotar') && !reduced ? clamp(rollDeg * 0.55, -10, 10) : 0
    wrap.setPosition(x, y, z)
    qa.setFromEulerAngles(0, heading, 0)
    qb.setFromEulerAngles(0, 0, bank)
    wrap.setLocalRotation(qa.mul(qb))
  }

  function inspect() {
    return {
      rig: 'b',
      state: currentState,
      activeState: layer.activeState,
      activeStateTime: Number.isFinite(layer.activeStateCurrentTime) ? +layer.activeStateCurrentTime.toFixed(4) : null,
      activeStateProgress: Number.isFinite(layer.activeStateProgress) ? +layer.activeStateProgress.toFixed(4) : null,
      speed: Number.isFinite(model.anim.speed) ? +model.anim.speed.toFixed(3) : null,
      joints: sampleJoints(joints),
    }
  }

  return { entity: wrap, model, update, reset, inspect }
}

export function setupRigKichi(pc, root, containerResource) {
  const { wrap, model, layer, joints } = buildAnimRig(pc, root, containerResource, {
    entityName: 'KichiRigWrap',
    clips: KICHI_CLIPS,
    defaultState: 'sentado',
    jointNames: ['Pelvis', 'Chest', 'Head', 'HandL', 'HandR', 'FootL', 'FootR'],
    assetLabel: 'kichi-rig.glb',
  })

  let currentState = 'sentado'
  let wasReturn = false
  const qa = new pc.Quat()

  function transitionTo(nextState, forceRestart = false) {
    if (nextState === currentState && !forceRestart) return
    const blend = forceRestart ? 0.06 : (KICHI_BLEND[nextState] ?? 0.12)
    layer.transition(nextState, blend)
    currentState = nextState
  }

  function reset() {
    currentState = 'sentado'
    wasReturn = false
    layer.reset()
    layer.play('sentado')
    model.anim.speed = 1
  }

  function update({
    phase = 'walk',
    kichiPhase = '',
    kX = -6.7,
    kZ = -1.38,
    raise = 0,
    ct = 0,
    wt = 0,
    nearTv = false,
    reduced = false,
  } = {}) {
    let nextState = 'sentado'
    let forceRestart = false

    if (phase === 'won' && wt > 0.44) {
      nextState = 'festejo'
    } else if (kichiPhase === 'goal' || (!kichiPhase && raise > 0.45 && ct < 2.55)) {
      nextState = 'pararse_gol'
    } else if (kichiPhase === 'return' || (!kichiPhase && ct >= 2.55 && ct < 3.25)) {
      nextState = 'volver_sillon'
      if (!wasReturn) forceRestart = true
    } else if (kichiPhase === 'tense' || nearTv || (!kichiPhase && ct > 0 && ct <= 0.36)) {
      nextState = 'tension'
    }

    transitionTo(nextState, forceRestart)
    wasReturn = nextState === 'volver_sillon'

    model.anim.speed = reduced && (currentState === 'sentado' || currentState === 'festejo') ? 0.5 : 1

    const heading = 145 - 121 * clamp(raise)
    // En sentado/tension/festejo el clip ya incluye altura del sillón; en pararse_gol apoya en y=0.
    wrap.setPosition(kX, 0, kZ)
    qa.setFromEulerAngles(0, heading, 0)
    wrap.setLocalRotation(qa)
  }

  function inspect() {
    return {
      rig: 'b',
      state: currentState,
      activeState: layer.activeState,
      activeStateTime: Number.isFinite(layer.activeStateCurrentTime) ? +layer.activeStateCurrentTime.toFixed(4) : null,
      activeStateProgress: Number.isFinite(layer.activeStateProgress) ? +layer.activeStateProgress.toFixed(4) : null,
      speed: Number.isFinite(model.anim.speed) ? +model.anim.speed.toFixed(3) : null,
      joints: sampleJoints(joints),
    }
  }

  return { entity: wrap, model, update, reset, inspect }
}
