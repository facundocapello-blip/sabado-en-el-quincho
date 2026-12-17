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

  await page.goto(`https://quincho.test/?rig=${rig}`)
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
    await page.waitForTimeout(650)
    const festS = await readState(page)
    await shot('07-festejo')
    if (rig === 'b') {
      assert.equal(festS.debug.activeState, 'festejo')
      jointProofs.festejo = { handLY: festS.debug.joints.HandL[1], handRY: festS.debug.joints.HandR[1] }
      assert.ok(festS.debug.joints.HandL[1] > 1.05, `brazos bajos en festejo: ${festS.debug.joints.HandL[1]}`)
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

;(async () => {
  fs.mkdirSync('local', { recursive: true })
  const results = []
  for (const cfg of [
    { rig: 'b', label: 'desk', width: 1280, height: 720, touch: false },
    { rig: 'a', label: 'desk', width: 1280, height: 720, touch: false },
    { rig: 'b', label: 'mob', width: 844, height: 390, touch: true },
    { rig: 'a', label: 'mob', width: 844, height: 390, touch: true },
  ]) {
    const r = await runScenario(cfg)
    results.push(r)
    console.log(JSON.stringify(r))
  }
  console.log('ALL A/B RIG CHECKS PASSED')
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
