// Conexión aislada del piloto de actor articulado (Blender 5.2 + PlayCanvas AnimComponent).
// Se compara lado a lado contra la animación procedural anterior usando ?rig=a (original) vs default/?rig=b (rig).

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const lerp = (a, b, t) => a + (b - a) * t
const smooth = (t) => {
  t = clamp(t)
  return t * t * (3 - 2 * t)
}
const DEG = 180 / Math.PI
const shortAngle = (from, to) => from + (((to - from + 540) % 360) + 360) % 360 - 180

export const RIG_CLIPS = [
  { name: 'idle', loop: true },
  { name: 'caminar', loop: true },
  { name: 'levantar', loop: false },
  { name: 'llevar_idle', loop: true },
  { name: 'llevar', loop: true },
  { name: 'patear', loop: false },
  { name: 'apoyar', loop: false },
  { name: 'festejo', loop: true },
  { name: 'tropiezo', loop: false },
]

// Velocidad de zancada horneada en cada clip de marcha (m/s a velocidad 1.0) calibrada a Facu v2 (3.45 / 2.35 m/s).
const WALK_CLIP_SPEED = 1.98
const CARRY_CLIP_SPEED = 1.45

const BLEND_TIME = {
  idle: 0.14,
  caminar: 0.12,
  levantar: 0.06,
  llevar_idle: 0.14,
  llevar: 0.12,
  patear: 0.05,
  apoyar: 0.07,
  festejo: 0.12,
  tropiezo: 0.06,
}

export function useRigPilot() {
  if (typeof window === 'undefined') return true
  if (window.__rig === 'a') return false
  if (window.__rig === 'b') return true
  const q = new URLSearchParams(window.location.search).get('rig')
  return q !== 'a'
}

export function setupRigPlayer(pc, root, containerResource) {
  const wrap = new pc.Entity('JugadorRigWrap')
  root.addChild(wrap)

  const model = containerResource.instantiateRenderEntity({
    castShadows: true,
    receiveShadows: true,
  })
  wrap.addChild(model)

  const animAssets = containerResource.animations || []
  const byName = new Map(animAssets.map((a) => [a.resource?.name || a.name, a]))
  const missing = RIG_CLIPS.filter((c) => !byName.has(c.name)).map((c) => c.name)
  if (missing.length) {
    throw new Error(
      `jugador-rig.glb sin clips requeridos (${missing.join(', ')}); disponibles: ${animAssets.map((a) => a.resource?.name || a.name).join(', ')}`
    )
  }

  const grip = model.findByName('Grip')
  if (!grip) throw new Error('jugador-rig.glb sin hueso Grip para la tabla')

  const joints = {}
  for (const jn of ['Pelvis', 'Chest', 'Head', 'HandL', 'HandR', 'ShinL', 'ShinR', 'FootL', 'FootR', 'Grip']) {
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
          ...RIG_CLIPS.map((c) => ({ name: c.name, speed: 1, loop: c.loop })),
        ],
        transitions: [{ from: 'START', to: 'idle' }],
      },
    ],
    parameters: {},
  })

  for (const c of RIG_CLIPS) {
    model.anim.assignAnimation(c.name, byName.get(c.name).resource)
  }

  const layer = model.anim.baseLayer
  layer.play('idle')

  let currentState = 'idle'
  let prevPhase = 'walk'
  let wasKicking = false
  let prevWon = false
  const qa = new pc.Quat()
  const qb = new pc.Quat()

  function transitionTo(nextState, forceRestart = false) {
    if (nextState === currentState && !forceRestart) return
    const blend = forceRestart ? 0.04 : (BLEND_TIME[nextState] ?? 0.1)
    layer.transition(nextState, blend)
    currentState = nextState
  }

  function reset() {
    prevPhase = 'walk'
    wasKicking = false
    prevWon = false
    currentState = 'idle'
    // Vaciar antes de volver al reposo: con un cambio a medias, el siguiente gesto congelaba la escena.
    layer.reset()
    layer.play('idle')
    model.anim.speed = 1
  }

  function update({ phase, speed, yawDeg, pickT, wt, kickTime, support, pX, pZ, rollDeg, reduced }) {
    const carrying = phase === 'carry'
    const kicking = kickTime >= 0 && kickTime < 0.46 && (carrying || phase === 'lost')

    // Selección determinista del clip según fase y movimiento real
    let nextState = 'idle'
    let forceRestart = false

    if (phase === 'won') {
      nextState = wt < 0.44 ? 'apoyar' : 'festejo'
      if (!prevWon && nextState === 'apoyar') forceRestart = true
    } else if (phase === 'lost') {
      nextState = 'tropiezo'
      if (prevPhase !== 'lost') forceRestart = true
    } else if (kicking) {
      nextState = 'patear'
      if (!wasKicking) forceRestart = true
    } else if (carrying && pickT < 0.48) {
      nextState = 'levantar'
      if (prevPhase !== 'carry') forceRestart = true
    } else if (carrying) {
      nextState = speed > 0.12 ? 'llevar' : 'llevar_idle'
    } else {
      nextState = speed > 0.12 ? 'caminar' : 'idle'
    }

    transitionTo(nextState, forceRestart)
    prevPhase = phase
    wasKicking = kicking
    prevWon = phase === 'won'

    // Velocidad de reproducción sincronizada con el desplazamiento real para evitar patinaje de pies
    let playSpeed = 1
    if (currentState === 'caminar') {
      playSpeed = clamp(speed / WALK_CLIP_SPEED, 0.65, 1.95)
    } else if (currentState === 'llevar') {
      playSpeed = clamp(speed / CARRY_CLIP_SPEED, 0.65, 1.85)
    } else if (reduced && (currentState === 'idle' || currentState === 'llevar_idle' || currentState === 'festejo')) {
      playSpeed = 0.5
    }
    model.anim.speed = Number.isFinite(playSpeed) ? playSpeed : 1

    // Orientación: al agarrar mira la parrilla, al apoyar mira la mesa, al festejar gira hacia cámara
    let heading = yawDeg
    if (carrying && pickT < 0.48 && support) {
      const aim = Math.atan2(support.x - pX, support.z - pZ) * DEG
      heading = lerp(aim, shortAngle(aim, heading), smooth((pickT - 0.24) / 0.24))
    } else if (phase === 'won') {
      const tableAim = Math.atan2(-2 - pX, 0.78 - pZ) * DEG
      if (wt < 0.44) {
        heading = lerp(yawDeg, shortAngle(yawDeg, tableAim), smooth(wt / 0.16))
      } else {
        const it = wt - 0.44
        const cheerAim = shortAngle(tableAim, 18)
        heading = lerp(tableAim, cheerAim, smooth(it / 0.3))
      }
    }

    // Nunca escalar huesos con skin; el movimiento vertical vive en los clips para mantener pies plantados.
    wrap.setPosition(pX, 0, pZ)
    const bank = (currentState === 'caminar' || currentState === 'llevar') && !reduced ? clamp(rollDeg * 0.65, -9, 9) : 0
    qa.setFromEulerAngles(0, heading, 0)
    qb.setFromEulerAngles(0, 0, bank)
    wrap.setLocalRotation(qa.mul(qb))
  }

  function inspect() {
    const sample = {}
    for (const [k, node] of Object.entries(joints)) {
      const p = node.getPosition()
      sample[k] = [+p.x.toFixed(4), +p.y.toFixed(4), +p.z.toFixed(4)]
    }
    return {
      rig: 'b',
      state: currentState,
      activeState: layer.activeState,
      activeStateTime: Number.isFinite(layer.activeStateCurrentTime) ? +layer.activeStateCurrentTime.toFixed(4) : null,
      activeStateProgress: Number.isFinite(layer.activeStateProgress) ? +layer.activeStateProgress.toFixed(4) : null,
      speed: Number.isFinite(model.anim.speed) ? +model.anim.speed.toFixed(3) : null,
      joints: sample,
    }
  }

  return { entity: wrap, model, grip, update, reset, inspect }
}
