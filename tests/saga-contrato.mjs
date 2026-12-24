import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  CHAPTERS,
  SAFE_HUD_MARGINS,
  createSession,
  normalizeResult,
  computeStars,
  assertChapterModule,
  runChapterMount,
  loadChapterModule,
} from '../dist/saga/contrato.mjs'
import { ELENCO, ELENCO_IDS, createCastHelper } from '../dist/saga/elenco.mjs'
import { createAudio } from '../dist/audio.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DIST_DIR = path.resolve(__dirname, '..', 'dist')

test('catálogo de capítulos está completo, ordenado y referenciado en el elenco', () => {
  assert.equal(CHAPTERS.length, 6)
  const ids = new Set()
  CHAPTERS.forEach((ch, idx) => {
    assert.equal(ch.number, idx + 1)
    assert.ok(!ids.has(ch.id), `id duplicado: ${ch.id}`)
    ids.add(ch.id)
    assert.ok(ELENCO[ch.leadId], `leadId inexistente: ${ch.leadId}`)
    for (const cid of ch.castIds) {
      assert.ok(ELENCO[cid], `castId inexistente: ${cid}`)
    }
  })
  assert.equal(SAFE_HUD_MARGINS.minTouchTargetPx, 44)
  assert.equal(SAFE_HUD_MARGINS.desktop.bottomRightReserved.height, 56)
})

test('estado de sesión en memoria desbloquea capítulos y acumula contexto y estrellas', () => {
  const s = createSession()
  assert.equal(s.isUnlocked('cap1'), true)
  assert.equal(s.isUnlocked('cap2'), false)
  assert.equal(s.isUnlocked('cap4', true), true)

  s.recordFinish('cap1', { stars: 2, medal: 'Carbón seco', elapsed: 31.44, flags: { carbonSeco: true } })
  assert.equal(s.isCompleted('cap1'), true)
  assert.equal(s.isUnlocked('cap2'), true)
  assert.equal(s.getCurrentId(), 'cap2')
  assert.equal(s.totalStars(), 2)
  assert.deepEqual(s.getContext(), { carbonSeco: true })

  // Rejugar con mejor puntaje actualiza estrellas y conserva el mejor tiempo
  s.recordFinish('cap1', { stars: 3, medal: 'Cepi resuelve todo', elapsed: 28.2, flags: { hieloExtra: true } })
  assert.equal(s.totalStars(), 3)
  assert.equal(s.getResult('cap1').elapsed, 28.2)
  assert.equal(s.getResult('cap1').plays, 2)
  assert.deepEqual(s.getContext(), { carbonSeco: true, hieloExtra: true })

  s.reset()
  assert.equal(s.totalStars(), 0)
  assert.equal(s.isCompleted('cap1'), false)
  assert.equal(s.getCurrentId(), 'cap1')
})

test('una revancha peor no baja las estrellas ni quita el bonus ganado', () => {
  const s = createSession()
  s.recordFinish('cap1', { stars: 3, medal: '¡Cepi resuelve todo!', elapsed: 40, flags: { carbonSeco: true, listaCompleta: true } })
  s.recordFinish('cap1', { stars: 1, medal: '¡Otra pasada!', elapsed: 40, flags: { carbonSeco: false, listaCompleta: false } })
  const best = s.getResult('cap1')
  assert.equal(best.stars, 3)
  assert.equal(best.medal, '¡Cepi resuelve todo!')
  assert.equal(best.plays, 2)
  assert.deepEqual(best.flags, { carbonSeco: true, listaCompleta: true })
  assert.deepEqual(s.getContext(), { carbonSeco: true, listaCompleta: true })
})

test('normalizeResult y computeStars acotan valores inválidos', () => {
  assert.deepEqual(normalizeResult({ stars: 9, elapsed: -5, medal: '', flags: null }), {
    stars: 3,
    medal: 'Asado en marcha',
    elapsed: 0,
    flags: {},
  })
  assert.equal(computeStars(40), 1)
  assert.equal(computeStars(65), 2)
  assert.equal(computeStars(92), 3)
})

test('runChapterMount valida contrato, normaliza onFinish una sola vez y limpia en destroy()', () => {
  assert.throws(() => assertChapterModule({}, 'roto'), TypeError)

  let destroyedCalls = 0
  let cleared = false
  const finished = []
  let triggerFinish
  const fakeMod = {
    mountChapter({ onFinish }) {
      triggerFinish = onFinish
      return {
        destroy() {
          destroyedCalls++
        },
      }
    },
  }
  const fakeContainer = {
    replaceChildren() {
      cleared = true
    },
  }

  const handle = runChapterMount(fakeMod, {
    chapterId: 'cap4',
    container: fakeContainer,
    audio: createAudio(),
    cast: createCastHelper(),
    context: { carbonSeco: true },
    onFinish: (res) => finished.push(res),
    onExit: () => {},
  })

  triggerFinish({ stars: 3, medal: 'Beso al techo', elapsed: 37.89 })
  triggerFinish({ stars: 1, medal: 'duplicado ignorado', elapsed: 99 })
  assert.equal(finished.length, 1)
  assert.equal(finished[0].stars, 3)
  assert.equal(finished[0].elapsed, 37.9)

  handle.destroy()
  handle.destroy()
  assert.equal(destroyedCalls, 1)
  assert.equal(cleared, true)
})

test('onResult guarda cada ronda al terminar; «¡Seguir!» solo navega y no la cuenta de nuevo', () => {
  const mount = () => {
    const session = createSession()
    const log = []
    let api
    const handle = runChapterMount({ mountChapter(params) { api = params; return { destroy() {} } } }, {
      chapterId: 'cap1',
      onResult: (r) => { log.push('guarda ' + r.stars); session.recordFinish('cap1', r) },
      onFinish: () => log.push('mapa'),
      onExit: () => log.push('sale'),
    })
    return { session, log, api, handle }
  }

  // Ganar 3★, pedir revancha, perder y salir sin tocar «¡Seguir!»
  const a = mount()
  a.api.onResult({ stars: 3, elapsed: 30 })
  assert.equal(a.session.totalStars(), 3, 'las estrellas quedan apenas termina la ronda')
  a.api.onResult({ stars: 1, elapsed: 40 })
  a.api.onExit()
  assert.deepEqual(a.log, ['guarda 3', 'guarda 1', 'sale'])
  assert.equal(a.session.totalStars(), 3)
  assert.equal(a.session.getResult('cap1').plays, 2)
  a.handle.destroy()
  a.api.onResult({ stars: 2 })
  assert.equal(a.log.length, 3, 'un capítulo desmontado ya no guarda')

  // Terminar y tocar «¡Seguir!» cuenta una sola partida
  const b = mount()
  b.api.onResult({ stars: 2, elapsed: 30 })
  b.api.onFinish({ stars: 2, elapsed: 30 })
  b.api.onFinish({ stars: 2, elapsed: 30 })
  assert.deepEqual(b.log, ['guarda 2', 'mapa'])
  assert.equal(b.session.getResult('cap1').plays, 1)

  // Un capítulo que todavía no avisa con onResult no pierde su resultado
  const c = mount()
  c.api.onFinish({ stars: 9, elapsed: 30 })
  assert.deepEqual(c.log, ['guarda 3', 'mapa'])
})

test('loadChapterModule devuelve fallback pendiente si el módulo aún no existe', async () => {
  const missing = await loadChapterModule('./cap-no-existe.mjs', async () => {
    throw new Error('404')
  })
  assert.equal(missing.ok, false)
  assert.equal(missing.pending, true)

  const ok = await loadChapterModule('./cap-ok.mjs', async () => ({
    mountChapter: () => ({ destroy() {} }),
  }))
  assert.equal(ok.ok, true)
  assert.equal(ok.pending, false)
})

test('elenco familiar tiene los 11 personajes dibujados, canon real y fallback seguro', () => {
  assert.equal(ELENCO_IDS.length, 11)
  const cast = createCastHelper()
  assert.equal(cast.listReady().length, 11, 'todos tienen su dibujo')
  assert.deepEqual(cast.listPending(), [])

  // Canon familiar verificado
  assert.match(ELENCO.zelois.lines.signature, /Comiste, Luisa/)
  assert.match(ELENCO.kichi.lines.signature, /carne/i)
  assert.equal(ELENCO.ema.shareCue.prompt, '¡Hay que compartir!')
  assert.equal(ELENCO.valen.shareCue.prompt, '¡Hay que compartir!')

  for (const id of ['mami', 'mery', 'martu']) assert.match(cast.portrait(id), new RegExp(`personajes/${id}/retrato\\.webp$`))
  assert.match(cast.pose('mami', 'action'), /mami\/oferta\.webp$/)
  assert.match(cast.pose('lois', 'relame'), /lois\/relame\.webp$/)

  // Fallback SVG para IDs desconocidos
  assert.ok(cast.portrait('desconocido').startsWith('data:image/svg+xml'))
  assert.ok(cast.pose('desconocido', 'celebrate').startsWith('data:image/svg+xml'))
})

test('todos los sprites .webp de los 11 personajes existen, son WebP válidos y pesan < 80 KB', () => {
  const cast = createCastHelper()
  for (const id of cast.listReady()) {
    const c = ELENCO[id]
    for (const rel of new Set([c.sprites.retrato, c.sprites.pose1, c.sprites.pose2, c.sprites.pose3, c.sprites.pose4, ...Object.values(c.sprites.poses)])) {
      const full = path.join(DIST_DIR, rel)
      assert.ok(fs.existsSync(full), `Falta sprite: ${rel}`)
      const buf = fs.readFileSync(full)
      assert.ok(buf.length > 500, `Sprite demasiado chico: ${rel}`)
      assert.ok(buf.length < 80 * 1024, `Sprite supera 80 KB (${(buf.length / 1024).toFixed(1)} KB): ${rel}`)
      assert.equal(buf.subarray(0, 4).toString('ascii'), 'RIFF', `No es RIFF: ${rel}`)
      assert.equal(buf.subarray(8, 12).toString('ascii'), 'WEBP', `No es WEBP: ${rel}`)
    }
  }
})

test('audio.mjs funciona en Node sin errores y expone cues V1.1 + 4 cues nuevos de saga', () => {
  const audio = createAudio()
  const expected = [
    'unlock', 'pick', 'kick', 'serveImpact', 'kichiGoal', 'loisBark', 'lose', 'step', 'ui',
    'sizzle', 'splash', 'kiss', 'fanfare',
    'setMuted', 'toggleMute', 'isMuted', 'suspend', 'resume',
  ]
  for (const fn of expected) {
    assert.equal(typeof audio[fn], 'function', `Falta método audio.${fn}`)
  }
  assert.doesNotThrow(() => {
    audio.sizzle(0.8)
    audio.splash(true)
    audio.kiss()
    audio.fanfare(3)
    audio.setMuted(true)
    assert.equal(audio.isMuted(), true)
  })
})
