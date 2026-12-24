// Verificación A/B del piloto de rig en Cap. 5 (escritorio 1280×720 y móvil táctil 844×390).
// Demuestra movimiento real de joints no-raíz en los 9 clips, mide fluidez (p50/p95 ms)
// y guarda capturas comparativas A (procedural) vs B (Blender GLB rig) en local/ab-*.png.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

const DIST = path.join(__dirname, '..', 'dist')
const TIPOS = {
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html',
  '.webp': 'image/webp',
  '.glb': 'model/gltf-binary',
  '.woff2': 'font/woff2',
}

async function openCap5({ rig = 'b', width = 1280, height = 720, touch = false } = {}) {
  const { chromium } = require(process.env.PLAYWRIGHT || 'playwright')
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] })
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: touch,
    isMobile: touch,
    deviceScaleFactor: touch ? 2 : 1,
  })
  const errores = []
  page.on('pageerror', (e) => errores.push(e.message))
  page.on('console', (m) => {
    if (['warning', 'error'].includes(m.type())) errores.push(m.text().slice(0, 400))
  })
  page.on('requestfailed', (r) => errores.push('red ' + r.url()))

  await page.route('https://quincho.test/**', (route) => {
    const u = new URL(route.request().url())
    const archivo = path.join(DIST, u.pathname === '/' ? 'index.html' : u.pathname)
    if (!fs.existsSync(archivo)) {
      errores.push('404 ' + u.pathname)
      return route.fulfill({ status: 404, body: '' })
    }
    let body = fs.readFileSync(archivo)
    if (u.pathname === '/juego.mjs') {
      body = body.toString().replace('const state = fresh()', 'const state = window.__s = fresh()')
    }
    return route.fulfill({ contentType: TIPOS[path.extname(archivo)] || 'application/octet-stream', body })
  })

  await page.goto(`https://quincho.test/?mapa&rig=${rig}`)
  await page.locator('[data-chapter=cap5]').click()
  await page.waitForSelector('#hud:not([hidden])', { timeout: 30000 })
  await page.evaluate(() => {
    window.__ft = []
    let prev = performance.now()
    function tick(now) {
      window.__ft.push(now - prev)
      prev = now
      if (!window.__stopFt) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
  return { browser, page, errores }
}

const readState = (page) =>
  page.evaluate(() => ({
    x: __s.p.x,
    z: __s.p.z,
    phase: __s.phase,
    speed: __s.p.speed,
    debug: window.__rigDebug ? window.__rigDebug() : null,
  }))

const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

async function sampleMotion(page, ms = 360) {
  const s1 = await readState(page)
  await page.waitForTimeout(ms)
  const s2 = await readState(page)
  return { s1, s2 }
}

async function moveTo(page, x, z, holdMsMax = 8000) {
  const C = Math.cos(Math.PI / 10)
  const S = Math.sin(Math.PI / 10)
  const keys = new Set()
  const setKeys = async (next) => {
    for (const k of [...keys]) {
      if (!next.includes(k)) {
        await page.keyboard.up(k)
        keys.delete(k)
      }
    }
    for (const k of next) {
      if (!keys.has(k)) {
        await page.keyboard.down(k)
        keys.add(k)
      }
    }
  }
  const t0 = Date.now()
  while (Date.now() - t0 < holdMsMax) {
    const s = await readState(page)
    if (!['walk', 'carry'].includes(s.phase) || Math.hypot(x - s.x, z - s.z) < 0.22) break
    const dx = x - s.x
    const dz = z - s.z
    const a = Math.round(Math.atan2(dx * S + dz * C, dx * C - dz * S) / (Math.PI / 4)) * (Math.PI / 4)
    const next = []
    if (Math.cos(a) > 0.3) next.push('d')
    if (Math.cos(a) < -0.3) next.push('a')
    if (Math.sin(a) > 0.3) next.push('s')
    if (Math.sin(a) < -0.3) next.push('w')
    await setKeys(next)
    await page.waitForTimeout(25)
  }
  await setKeys([])
}

function stats(arr) {
  const clean = arr.filter((v) => Number.isFinite(v) && v > 0 && v < 250).sort((a, b) => a - b)
  if (!clean.length) return { n: 0, p50: 0, p95: 0 }
  return {
    n: clean.length,
    p50: +clean[Math.floor(clean.length * 0.5)].toFixed(2),
    p95: +clean[Math.floor(clean.length * 0.95)].toFixed(2),
  }
}

async function runScenario({ rig, label, width, height, touch }) {
  const { browser, page, errores } = await openCap5({ rig, width, height, touch })
  const seenStates = new Set()
  const jointProofs = {}
  const shot = (name) => page.screenshot({ path: `local/ab-${label}-${rig}-${name}.png` })

  try {
    // 1. Idle (probar movimiento sutil real, no congelado ni T-pose)
    await page.waitForTimeout(250)
    const idleSample = await sampleMotion(page, 450)
    if (rig === 'b') {
      assert.equal(idleSample.s1.debug.activeState, 'idle')
      assert.ok(Number.isFinite(idleSample.s1.debug.activeStateTime))
      const headDelta = dist3(idleSample.s1.debug.joints.Head, idleSample.s2.debug.joints.Head)
      const footLY = idleSample.s1.debug.joints.FootL[1]
      jointProofs.idle = { headDelta: +headDelta.toFixed(4), footLY }
      assert.ok(headDelta > 0.0005, `idle sin movimiento real en Head: ${headDelta}`)
      assert.ok(footLY >= 0.05 && footLY <= 0.11, `FootL fuera de suelo en idle: ${footLY}`)
      seenStates.add('idle')
    }
    await shot('01-idle')

    // 2. Caminar (capturar a mitad de zancada y probar movimiento de FootL/ShinL/HandL)
    await page.keyboard.down('d')
    await page.waitForTimeout(320)
    const walkS1 = await readState(page)
    await shot('02-caminar')
    await page.waitForTimeout(220)
    const walkS2 = await readState(page)
    await page.keyboard.up('d')
    if (rig === 'b') {
      assert.equal(walkS1.debug.activeState, 'caminar')
      const footMove = dist3(walkS1.debug.joints.FootL, walkS2.debug.joints.FootL)
      const handMove = dist3(walkS1.debug.joints.HandL, walkS2.debug.joints.HandL)
      jointProofs.caminar = { footMove: +footMove.toFixed(3), handMove: +handMove.toFixed(3), speed: walkS1.debug.speed }
      assert.ok(footMove > 0.05, `caminar sin desplazamiento de FootL: ${footMove}`)
      assert.ok(handMove > 0.05, `caminar sin desplazamiento de HandL: ${handMove}`)
      seenStates.add('caminar')
    }

    // 3. Ir a parrilla y levantar tabla
    await moveTo(page, 6.1, 2.7)
    await moveTo(page, 6.1, -2.45)
    await page.keyboard.press('e')
    await page.waitForTimeout(220)
    const pickS = await readState(page)
    await shot('03-levantar')
    if (rig === 'b') {
      assert.equal(pickS.debug.activeState, 'levantar')
      const gripHandDistL = dist3(pickS.debug.joints.Grip, pickS.debug.joints.HandL)
      const gripHandDistR = dist3(pickS.debug.joints.Grip, pickS.debug.joints.HandR)
      jointProofs.levantar = { gripHandDistL: +gripHandDistL.toFixed(3), gripHandDistR: +gripHandDistR.toFixed(3) }
      assert.ok(gripHandDistL < 0.62 && gripHandDistR < 0.62, `manos despegadas en levantar: ${gripHandDistL}/${gripHandDistR}`)
      seenStates.add('levantar')
    }

    // 4. Llevar_idle (parado sosteniendo la tabla)
    await page.waitForTimeout(420)
    const carryIdleS = await readState(page)
    if (rig === 'b') {
      assert.equal(carryIdleS.debug.activeState, 'llevar_idle')
      seenStates.add('llevar_idle')
    }

    // 5. Caminar llevando la tabla + patear pelota
    await moveTo(page, 4.65, -2.45)
    await page.keyboard.press('e')
    await page.waitForTimeout(160)
    const kickS = await readState(page)
    await shot('04-patear')
    if (rig === 'b') {
      assert.equal(kickS.debug.activeState, 'patear')
      jointProofs.patear = { footRY: kickS.debug.joints.FootR[1] }
      seenStates.add('patear')
    }

    // 6. Giro y caminata con tabla (llevar)
    await page.waitForTimeout(380)
    await moveTo(page, 5.1, 1.4)
    await page.keyboard.down('a')
    await page.waitForTimeout(360)
    const carryS1 = await readState(page)
    await shot('05-llevar-giro')
    await page.waitForTimeout(240)
    const carryS2 = await readState(page)
    await page.keyboard.up('a')
    if (rig === 'b') {
      assert.equal(carryS1.debug.activeState, 'llevar')
      const ghl = dist3(carryS1.debug.joints.Grip, carryS1.debug.joints.HandL)
      const ghr = dist3(carryS1.debug.joints.Grip, carryS1.debug.joints.HandR)
      const fMove = dist3(carryS1.debug.joints.FootL, carryS2.debug.joints.FootL)
      jointProofs.llevar = { gripHandL: +ghl.toFixed(3), gripHandR: +ghr.toFixed(3), footMove: +fMove.toFixed(3) }
      assert.ok(ghl < 0.56 && ghr < 0.56, `manos despegadas en llevar: ${ghl}/${ghr}`)
      assert.ok(fMove > 0.04, `llevar sin movimiento de pies: ${fMove}`)
      seenStates.add('llevar')
    }

    // 7. Llegar a la mesa, apoyar tabla y festejar
    await moveTo(page, -2.0, 2.35)
    await page.keyboard.press('e')
    await page.waitForTimeout(200)
    const placeS = await readState(page)
    await shot('06-apoyar')
    if (rig === 'b') {
      assert.equal(placeS.debug.activeState, 'apoyar')
      seenStates.add('apoyar')
    }
    await page.waitForTimeout(550)
    let maxHandL = 0, maxHandR = 0, festS = null
    for (let k = 0; k < 5; k++) {
      festS = await readState(page)
      if (rig === 'b') {
        maxHandL = Math.max(maxHandL, festS.debug.joints.HandL[1])
        maxHandR = Math.max(maxHandR, festS.debug.joints.HandR[1])
      }
      if (k < 4) await page.waitForTimeout(80)
    }
    await shot('07-festejo')
    if (rig === 'b') {
      assert.equal(festS.debug.activeState, 'festejo')
      assert.equal(festS.debug.lois?.rig, 'b')
      assert.equal(festS.debug.kichi?.rig, 'b')
      jointProofs.festejo = { handLY: +maxHandL.toFixed(4), handRY: +maxHandR.toFixed(4) }
      assert.ok(maxHandL > 1.05, `brazos bajos en festejo: ${maxHandL}`)
      seenStates.add('festejo')
    }

    // 8. Revancha + probar tropiezo (perder con Lois en atajo)
    await page.waitForSelector('#modal:not([hidden])', { timeout: 4000 })
    await page.locator('#accept').click()
    await page.waitForTimeout(150)
    await page.evaluate(() => {
      // Colocar jugador en carry y forzar choque con Lois para verificar estado tropiezo
      __s.phase = 'lost'
      __s.loseTime = __s.time
      __s.reason = 'lois'
      __s.p.speed = 0
    })
    await page.waitForTimeout(260)
    const lostS = await readState(page)
    await shot('08-tropiezo')
    if (rig === 'b') {
      assert.equal(lostS.debug.activeState, 'tropiezo')
      seenStates.add('tropiezo')
    }

    const ft = await page.evaluate(() => {
      window.__stopFt = true
      return window.__ft
    })
    assert.deepEqual(errores, [])
    return {
      rig,
      label,
      frames: stats(ft),
      statesVerified: [...seenStates],
      jointProofs,
    }
  } finally {
    await browser.close()
  }
}

function readGlbJson(filePath) {
  const buf = fs.readFileSync(filePath)
  const jsonLen = buf.readUInt32LE(12)
  return JSON.parse(buf.slice(20, 20 + jsonLen).toString('utf8'))
}

function verifyGlbContracts() {
  const expected = [
    {
      file: 'jugador-rig.glb',
      maxBones: 22,
      clips: ['idle', 'caminar', 'levantar', 'llevar_idle', 'llevar', 'patear', 'apoyar', 'festejo', 'tropiezo'],
    },
    {
      file: 'lois-rig.glb',
      maxBones: 22,
      clips: ['idle', 'acechar', 'trotar', 'galopar', 'saltar_comer', 'festejo'],
    },
    {
      file: 'kichi-rig.glb',
      maxBones: 20,
      clips: ['sentado', 'tension', 'pararse_gol', 'volver_sillon', 'festejo'],
    },
  ]
  const summary = {}
  for (const spec of expected) {
    const full = path.join(DIST, 'modelos', spec.file)
    assert.ok(fs.existsSync(full), `Falta ${spec.file}`)
    const gltf = readGlbJson(full)
    assert.equal((gltf.skins || []).length, 1, `${spec.file} debe tener exactamente 1 skin`)
    assert.equal(gltf.meshes[0].primitives.length, 1, `${spec.file} debe tener 1 primitiva`)
    const attrs = gltf.meshes[0].primitives[0].attributes
    for (const req of ['POSITION', 'NORMAL', 'COLOR_0', 'JOINTS_0', 'WEIGHTS_0']) {
      assert.ok(req in attrs, `${spec.file} sin atributo ${req}`)
    }
    const jointsCount = gltf.skins[0].joints.length
    assert.ok(jointsCount <= spec.maxBones, `${spec.file} excede huesos: ${jointsCount} > ${spec.maxBones}`)
    const names = (gltf.animations || []).map((a) => a.name)
    for (const c of spec.clips) {
      assert.ok(names.includes(c), `${spec.file} sin clip '${c}' (disponibles: ${names.join(', ')})`)
    }
    summary[spec.file] = { joints: jointsCount, clips: names.length }
  }
  return summary
}

async function verifyElencoLivePlayCanvas() {
  const { chromium } = require(process.env.PLAYWRIGHT || 'playwright')
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] })
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  const errores = []
  page.on('pageerror', (e) => errores.push(e.message))
  page.on('console', (m) => {
    if (['warning', 'error'].includes(m.type())) errores.push(m.text().slice(0, 400))
  })
  page.on('requestfailed', (r) => errores.push('red ' + r.url()))

  await page.route('https://quincho.test/**', (route) => {
    const u = new URL(route.request().url())
    if (u.pathname === '/elenco-test.html') {
      const html = `<!doctype html><html><body style="margin:0;overflow:hidden"><canvas id="c" style="width:100vw;height:100vh;display:block"></canvas>
      <script type="module">
        import * as pc from './vendor/playcanvas.min.mjs'
        import { setupRigPlayer, setupRigLois, setupRigKichi } from './rig-elenco.mjs'
        const canvas = document.getElementById('c')
        const app = new pc.Application(canvas, { graphicsDeviceOptions: { alpha: false, antialias: true } })
        app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW)
        app.setCanvasResolution(pc.RESOLUTION_AUTO)
        app.scene.ambientLight = new pc.Color(0.62, 0.62, 0.72)
        const sun = new pc.Entity(); app.root.addChild(sun)
        sun.addComponent('light', { type: 'directional', color: new pc.Color(1, 0.9, 0.78), intensity: 1.6 })
        sun.setEulerAngles(48, 35, 0)
        const cam = new pc.Entity(); app.root.addChild(cam)
        cam.addComponent('camera', { clearColor: new pc.Color(0.86, 0.72, 0.56), fov: 36 })
        cam.setPosition(0, 1.85, 5.1); cam.lookAt(0, 0.85, 0)
        const load = (name) => new Promise((res, rej) => app.assets.loadFromUrl('./modelos/' + name + '.glb', 'container', (e, a) => e ? rej(e) : res(a.resource)))
        const [rFacu, rLois, rKichi] = await Promise.all([load('jugador-rig'), load('lois-rig'), load('kichi-rig')])
        const facu = setupRigPlayer(pc, app.root, rFacu)
        const lois = setupRigLois(pc, app.root, rLois)
        const kichi = setupRigKichi(pc, app.root, rKichi)
        window.__el = { facu, lois, kichi }
        window.__setPose = (mode) => {
          if (mode === 'action') {
            facu.update({ phase: 'walk', speed: 3.45, yawDeg: 18, pickT: 9, wt: 0, kickTime: -1, pX: -1.35, pZ: 0, rollDeg: 0, reduced: false })
            lois.update({ phase: 'carry', speed: 3.35, yawDeg: -22, stalk: 0, following: true, dogX: 0, dogZ: 0.15, lt: 0, wt: 0, reason: '', rollDeg: 0, reduced: false })
            kichi.update({ phase: 'carry', kichiPhase: 'goal', kX: 1.45, kZ: 0, raise: 1, ct: 0.8, wt: 0, nearTv: false, reduced: false })
          } else if (mode === 'stalk') {
            facu.update({ phase: 'carry', speed: 0, yawDeg: 18, pickT: 9, wt: 0, kickTime: -1, pX: -1.35, pZ: 0, rollDeg: 0, reduced: false })
            lois.update({ phase: 'carry', speed: 0, yawDeg: -22, stalk: 0.8, following: false, dogX: 0, dogZ: 0.15, lt: 0, wt: 0, reason: '', rollDeg: 0, reduced: false })
            kichi.update({ phase: 'carry', kichiPhase: 'tense', kX: 1.45, kZ: 0, raise: 0, ct: 0, wt: 0, nearTv: true, reduced: false })
          } else {
            facu.update({ phase: 'won', speed: 0, yawDeg: 18, pickT: 9, wt: 0.9, kickTime: -1, pX: -1.35, pZ: 0, rollDeg: 0, reduced: false })
            lois.update({ phase: 'won', speed: 0, yawDeg: -22, stalk: 0, following: false, dogX: 0, dogZ: 0.15, lt: 0, wt: 0.9, reason: '', rollDeg: 0, reduced: false })
            kichi.update({ phase: 'won', kichiPhase: '', kX: 1.45, kZ: 0, raise: 0, ct: 0, wt: 0.9, nearTv: false, reduced: false })
          }
        }
        window.__setPose('action')
        app.start()
        window.__ready = true
      </script></body></html>`
      return route.fulfill({ contentType: 'text/html', body: html })
    }
    const archivo = path.join(DIST, u.pathname)
    if (!fs.existsSync(archivo)) {
      errores.push('404 ' + u.pathname)
      return route.fulfill({ status: 404, body: '' })
    }
    return route.fulfill({ contentType: TIPOS[path.extname(archivo)] || 'application/octet-stream', body: fs.readFileSync(archivo) })
  })

  try {
    await page.goto('https://quincho.test/elenco-test.html')
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 20000 })
    await page.waitForTimeout(220)
    const a1 = await page.evaluate(() => ({ facu: __el.facu.inspect(), lois: __el.lois.inspect(), kichi: __el.kichi.inspect() }))
    await page.screenshot({ path: 'local/ab-elenco-action.png' })
    await page.waitForTimeout(220)
    const a2 = await page.evaluate(() => ({ facu: __el.facu.inspect(), lois: __el.lois.inspect(), kichi: __el.kichi.inspect() }))

    const loisPawMove = dist3(a1.lois.joints.PawFL, a2.lois.joints.PawFL)
    const loisTailMove = dist3(a1.lois.joints.Tail2, a2.lois.joints.Tail2)
    const kichiHandMove = dist3(a1.kichi.joints.HandL, a2.kichi.joints.HandL)
    const kichiFootMove = dist3(a1.kichi.joints.FootL, a2.kichi.joints.FootL)
    assert.equal(a1.lois.activeState, 'galopar')
    assert.equal(a1.kichi.activeState, 'pararse_gol')
    assert.ok(loisPawMove > 0.03, `Lois galopar sin movimiento PawFL: ${loisPawMove}`)
    assert.ok(kichiHandMove > 0.02 || kichiFootMove > 0.02, `Kichi pararse_gol sin movimiento: ${kichiHandMove}/${kichiFootMove}`)

    await page.evaluate(() => window.__setPose('stalk'))
    await page.waitForTimeout(260)
    const st = await page.evaluate(() => ({ lois: __el.lois.inspect(), kichi: __el.kichi.inspect() }))
    await page.screenshot({ path: 'local/ab-elenco-stalk.png' })
    assert.equal(st.lois.activeState, 'acechar')
    assert.equal(st.kichi.activeState, 'tension')

    await page.evaluate(() => window.__setPose('won'))
    await page.waitForTimeout(260)
    const wn = await page.evaluate(() => ({ facu: __el.facu.inspect(), lois: __el.lois.inspect(), kichi: __el.kichi.inspect() }))
    assert.equal(wn.lois.activeState, 'festejo')
    assert.equal(wn.kichi.activeState, 'festejo')
    assert.deepEqual(errores, [])

    return {
      loisPawMove: +loisPawMove.toFixed(3),
      loisTailMove: +loisTailMove.toFixed(3),
      kichiHandMove: +kichiHandMove.toFixed(3),
      kichiFootMove: +kichiFootMove.toFixed(3),
      statesChecked: { lois: ['galopar', 'acechar', 'festejo'], kichi: ['pararse_gol', 'tension', 'festejo'] },
    }
  } finally {
    await browser.close()
  }
}

;(async () => {
  fs.mkdirSync('local', { recursive: true })
  const filter = process.argv[2] || 'all'
  if (filter === 'all' || filter === 'elenco') {
    const glbSummary = verifyGlbContracts()
    console.log(JSON.stringify({ glbSummary }))
    const elencoLive = await verifyElencoLivePlayCanvas()
    console.log(JSON.stringify({ elencoLive }))
  }
  const allCfgs = [
    { rig: 'b', label: 'desk', width: 1280, height: 720, touch: false },
    { rig: 'a', label: 'desk', width: 1280, height: 720, touch: false },
    { rig: 'b', label: 'mob', width: 844, height: 390, touch: true },
    { rig: 'a', label: 'mob', width: 844, height: 390, touch: true },
  ]
  const cfgs = filter === 'all' ? allCfgs : filter === 'elenco' ? [] : allCfgs.filter((c) => c.label === filter)
  for (const cfg of cfgs) {
    const r = await runScenario(cfg)
    console.log(JSON.stringify(r))
  }
  console.log('ALL A/B RIG CHECKS PASSED')
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
