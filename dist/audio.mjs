/** Duración exacta del bucle, en segundos. Los graba arte/musica/rock.py en ./musica/. */
const TEMAS = {
  mapa: 56.949153, cap1: 46.666667, cap2: 51.428571, cap3: 45.0, cap4: 44.8, cap5: 43.636364, cap6: 49.655172, cap7: 46.451613,
}
const TEMA_DE = { map: 'mapa', postal: 'mapa' }
const PAD = .25 // contexto grabado antes y después del bucle: cubre el relleno del mp3
const VOLUMEN = .5

/** Banco compartido: efectos por síntesis y un tema por juego. Nada suena ni se descarga antes del primer gesto. */
export function createAudio() {
  const host = typeof window === 'undefined' ? null : window
  const AudioCtx = host?.AudioContext || host?.webkitAudioContext
  const last = new Map()
  const voices = new Set()
  const jitter = (amount = .025) => 1 + (2 * Math.random() - 1) * amount
  let ctx, master, noiseBuf, timer
  let muted = false, paused = false, disposed = false, scene = '', bar = 0
  const cargas = new Map()
  let musica = null, sinMusica = false

  function clearVoices() {
    clearTimeout(timer)
    timer = null
    last.clear()
    if (!ctx) return
    const t = ctx.currentTime
    for (const voice of voices) {
      const { source, gain } = voice
      // Cortar también las notas que todavía no empezaron: no deben volver al desmutear.
      gain.gain.cancelScheduledValues(t)
      gain.gain.setTargetAtTime(0, t, .003)
      try { source.stop(t + .018) } catch { /* la voz ya terminó */ }
    }
  }

  function cargarTema(nombre) {
    if (!cargas.has(nombre)) {
      // Un tema abierto ocupa ~18 MB: en memoria quedan sólo el del mapa y el que suena.
      for (const otro of cargas.keys()) if (otro !== 'mapa') cargas.delete(otro)
      const carga = host.fetch(new URL(`./musica/${nombre}.mp3`, import.meta.url))
        .then((r) => {
          if (!r.ok) throw new Error(`musica/${nombre}: ${r.status}`)
          return r.arrayBuffer()
        })
        // Con callbacks: Safari viejo no devuelve promesa.
        .then((datos) => new Promise((ok, mal) => ctx.decodeAudioData(datos, ok, mal)))
      carga.catch(() => cargas.delete(nombre))
      cargas.set(nombre, carga)
    }
    return cargas.get(nombre)
  }

  function updateMusica() {
    const nombre = TEMA_DE[scene] || (Object.hasOwn(TEMAS, scene) ? scene : null)
    if (musica && musica.nombre !== nombre) {
      const { source, gain } = musica
      musica = null
      const t = ctx.currentTime
      gain.gain.cancelScheduledValues(t)
      gain.gain.setTargetAtTime(0, t, .12)
      source.onended = () => { source.disconnect(); gain.disconnect() }
      source.stop(t + .7)
    }
    if (!nombre || musica || !host?.fetch) return
    const puede = () => !muted && !paused && !disposed && ctx?.state === 'running'
    if (!puede()) return
    cargarTema(nombre).then((buffer) => {
      // Mientras cargaba pudo cambiar la escena, la pausa o el silencio.
      const actual = TEMA_DE[scene] || scene
      if (musica || actual !== nombre || !puede()) return
      sinMusica = false
      const source = ctx.createBufferSource()
      const gain = ctx.createGain()
      const t = ctx.currentTime
      source.buffer = buffer
      source.loop = true
      source.loopStart = PAD
      source.loopEnd = PAD + TEMAS[nombre]
      gain.gain.setValueAtTime(0, t)
      gain.gain.setTargetAtTime(VOLUMEN, t, .15)
      source.connect(gain)
      gain.connect(master)
      source.start(t, PAD)
      musica = { nombre, source, gain }
    }).catch(() => { sinMusica = true })
  }

  /** La música baja un momento para dejar oír el festejo, el error o el ladrido. */
  function agachar(dur) {
    if (!musica) return
    const { gain } = musica.gain
    const t = ctx.currentTime
    gain.cancelScheduledValues(t)
    gain.setTargetAtTime(VOLUMEN * .35, t, .04)
    gain.setTargetAtTime(VOLUMEN, t + dur, .3)
  }

  function updateAmbience() {
    updateMusica()
    clearTimeout(timer)
    timer = null
    if (!scene || muted || paused || disposed || ctx?.state !== 'running') return
    timer = setTimeout(playBar, 1400)
  }

  function unlock() {
    if (!AudioCtx || disposed || muted || paused) return
    try {
      if (!ctx || ctx.state === 'closed') {
        ctx = new AudioCtx({ latencyHint: 'interactive' })
        master = ctx.createGain()
        master.gain.value = .8
        master.connect(ctx.destination)
        ctx.onstatechange = () => {
          // Un resume que termina tarde no puede ganarle a la pausa.
          if (paused && ctx.state === 'running') ctx.suspend().catch(() => {})
          else updateAmbience()
        }
        // iOS: iniciar una fuente muda DENTRO del gesto, no después de un await.
        const prime = ctx.createBufferSource()
        prime.buffer = ctx.createBuffer(1, 1, ctx.sampleRate)
        prime.connect(master)
        prime.onended = () => prime.disconnect()
        prime.start()
        prime.stop(ctx.currentTime + .001)
        updateAmbience()
      }
      // Incluye "interrupted" en WebKit. Un rechazo permite reintentar con otro gesto.
      if (ctx.state !== 'running') ctx.resume().catch(() => {})
    } catch {
      // Sin dispositivo / sin permiso de audio: el juego sigue disponible.
      if (!master) ctx = null
    }
  }

  function ready(tag, cooldown = .05) {
    if (muted || paused || disposed || ctx?.state !== 'running') return null
    const t = ctx.currentTime
    if (t - (last.get(tag) ?? -Infinity) < cooldown) return null
    last.set(tag, t)
    return { c: ctx, t }
  }

  function schedule(source, endNode, t, dur, vol, attack, offset = 0) {
    // Prioridad a los gestos nuevos frente a colas antiguas.
    if (voices.size >= 28) {
      const oldest = voices.values().next().value
      try { oldest.source.stop() } catch { /* finalizada */ }
      oldest.cleanup()
    }
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(.0001, t)
    gain.gain.linearRampToValueAtTime(vol, t + attack)
    gain.gain.exponentialRampToValueAtTime(.0001, t + dur)
    endNode.connect(gain)
    gain.connect(master)
    const voice = { source, gain, cleanup() {
      if (!voices.delete(voice)) return
      source.disconnect()
      if (endNode !== source) endNode.disconnect()
      gain.disconnect()
    } }
    voices.add(voice)
    source.onended = voice.cleanup
    if (source === endNode) source.start(t)
    else source.start(t, offset)
    source.stop(t + dur + .01)
  }

  function tone(c, t, freq, endFreq, dur, type = 'triangle', vol = .18, attack = .006) {
    const osc = c.createOscillator()
    const shift = jitter(type === 'triangle' ? .007 : .018)
    osc.type = type
    osc.frequency.setValueAtTime(freq * shift, t)
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq * shift), t + dur)
    schedule(osc, osc, t, dur, vol, attack)
  }

  function noise(c, t, freq, q, dur, vol = .16, attack = .004) {
    if (!noiseBuf) {
      noiseBuf = c.createBuffer(1, Math.ceil(c.sampleRate * 1.6), c.sampleRate)
      const data = noiseBuf.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    }
    const src = c.createBufferSource()
    src.buffer = noiseBuf
    const filter = c.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(freq * jitter(.11), t)
    filter.Q.setValueAtTime(q, t)
    src.connect(filter)
    schedule(src, filter, t, dur, vol * jitter(.09), attack, Math.random() * .45)
  }

  function playBar() {
    const r = ready('quincho', 2)
    if (!r || !scene) return
    // Rumor del patio. La guitarra suelta queda de respaldo si el tema no cargó.
    const { c, t } = r
    const chords = [[196, 293.66, 392, 493.88], [164.81, 246.94, 329.63, 392],
      [130.81, 196, 329.63, 392], [146.83, 220, 293.66, 369.99]]
    noise(c, t, 550, .72, 1, .021, .26)
    if (sinMusica && TEMA_DE[scene]) {
      const chord = chords[bar++ % chords.length]
      chord.forEach((f, i) => {
        const at = t + [0, .24, .48, .84][i]
        tone(c, at, f, f, 1.55, 'sine', .032, .016)
        tone(c, at, f * 2, f * 2, .48, 'triangle', .008)
      })
    }
    timer = setTimeout(playBar, 5400 + Math.random() * 800)
  }

  function ambience(next = '') {
    if (next === scene) return
    scene = next
    updateAmbience()
  }

  function pick() {
    const r = ready('pick', .1)
    if (!r) return
    tone(r.c, r.t, 258, 192, .078, 'sine', .08)
    noise(r.c, r.t, 1400, 2.2, .04, .12)
    tone(r.c, r.t, 523.25, 523.25, .13, 'triangle', .16)
    tone(r.c, r.t+.075, 783.99, 783.99, .18, 'triangle', .18)
  }
  function kick() {
    const r = ready('kick', .12)
    if (!r) return
    tone(r.c, r.t, 165, 46, .15, 'sine', .3, .004)
    tone(r.c, r.t, 285, 108, .075, 'triangle', .072)
    noise(r.c, r.t, 880, 1.4, .055, .18)
  }
  function serveImpact() {
    const r = ready('serve', .2)
    if (!r) return
    tone(r.c, r.t, 195, 72, .13, 'sine', .28, .003)
    noise(r.c, r.t, 1550, 2.4, .04, .16)
    const notes=[523.25, 659.25, 783.99, 1046.5]
    notes.forEach((f, i)=>tone(r.c, r.t+.05+i*.08, f, f, .26, 'triangle', .15, .008))
  }
  function kichiGoal() {
    const r = ready('kichi', .5)
    if (!r) return
    for(const [off, dur] of [[0, .09], [.12, .19]]) {
      const t0=r.t+off
      tone(r.c, t0, 1600, 1830, dur, 'sine', .075, .012)
      noise(r.c, t0, 1900, 3, dur, .074)
      tone(r.c, t0, 805, 906, dur, 'sine', .044)
    }
  }
  function loisBark() {
    const r = ready('lois', .45)
    if (!r) return
    agachar(.25)
    for(const off of [0, .105]) {
      const t0=r.t+off
      noise(r.c, t0, 540, 1.5, .086, .11)
      tone(r.c, t0, 520, 790, .045, 'triangle', .12, .004)
      tone(r.c, t0+.04, 760, 410, .065, 'triangle', .11, .004)
    }
  }
  function lose(reason) {
    const r = ready('lose', .25)
    if (!r) return
    agachar(.5)
    if(reason==='lois')loisBark()
    tone(r.c, r.t, 392, 349.23, .14, 'triangle', .16)
    tone(r.c, r.t+.12, 329.63, 246.94, .22, 'triangle', .17)
  }
  function step(carrying) {
    const r = ready('step', carrying ? .27 : .21)
    if (!r) return
    const stride=jitter(.07)
    noise(r.c, r.t, 435, 1, .064, .046)
    tone(r.c, r.t, (carrying?195:245)*stride, (carrying?110:140)*stride, .04, 'sine', .032, .003)
  }
  function ui(high=true) {
    const r = ready('ui', .07)
    if (!r) return
    tone(r.c, r.t, high?520:330, high?620:280, .055, 'triangle', .09, .004)
  }
  function sizzle(intensity=1) {
    const r = ready('sizzle', .14)
    if (!r) return
    const v=Math.min(1.2, Math.max(.35, Number(intensity)||1))
    noise(r.c, r.t, 950, .9, .2, .06*v)
    noise(r.c, r.t, 3200, 1.1, .18, .11*v)
    noise(r.c, r.t+.04, 5400, 1.8, .16, .07*v)
  }
  function splash(bright=true) {
    const r = ready('splash', .12)
    if (!r) return
    noise(r.c, r.t, bright?1950:1200, 1.4, .11, .13)
    tone(r.c, r.t, bright?420:290, bright?760:480, .07, 'sine', .11, .005)
    tone(r.c, r.t+.055, bright?640:410, bright?980:620, .08, 'sine', .09, .005)
  }
  function kiss() {
    const r = ready('kiss', .18)
    if (!r) return
    tone(r.c, r.t, 360, 1180, .055, 'sine', .14, .003)
    noise(r.c, r.t+.038, 2600, 3.2, .035, .09)
    tone(r.c, r.t+.07, 659.25, 987.77, .11, 'triangle', .1, .006)
  }
  function fanfare(stars=3) {
    const r = ready('fanfare', .35)
    if (!r) return
    agachar(.8)
    const n=Math.min(3, Math.max(1, Math.round(Number(stars)||1)))
    const chord=n===3?[523.25, 659.25, 783.99, 1046.5]:n===2?[523.25, 659.25, 783.99]:[440, 523.25]
    chord.forEach((f, i)=>tone(r.c, r.t+i*.075, f, f, .28, 'triangle', .14, .008))
  }

  function scrub(strength = 1) {
    const r = ready('scrub', .095)
    if (!r) return
    const { c, t } = r
    const v = Math.max(.45, Math.min(1, Number(strength) || .8))
    noise(c, t, 690, .92, .144, .21 * v, .015)
    noise(c, t + .016, 1950, 1.7, .112, .088 * v, .028)
    tone(c, t + .035, 380, 710, .063, 'sine', .041 * v)
  }

  function rinse() {
    const r = ready('rinse', .44)
    if (!r) return
    const { c, t } = r
    noise(c, t, 500, .71, .47, .23, .032)
    noise(c, t + .055, 1720, .95, .59, .17, .094)
    for (const dt of [.08, .184, .318]) {
      const f = 300 * jitter(.24)
      tone(c, t + dt, f, f * 2, .104, 'sine', .09)
    }
  }

  function shine() {
    const r = ready('shine', .19)
    if (!r) return
    const { c, t } = r
    tone(c, t, 514, 370, .093, 'triangle', .065)
    tone(c, t, 784, 784, .34, 'sine', .11)
    tone(c, t + .071, 1174.66, 1174.66, .46, 'sine', .087)
  }

  function mapClick() {
    const r = ready('map', .08)
    if (!r) return
    const { c, t } = r
    tone(c, t, 330, 188, .085, 'triangle', .135, .003)
    tone(c, t + .024, 659, 520, .105, 'sine', .08)
    noise(c, t, 1200, .95, .053, .1)
  }

  function camera() {
    const r = ready('camera', .42)
    if (!r) return
    const { c, t } = r
    for (const dt of [0, .091]) {
      tone(c, t + dt, dt ? 230 : 370, 95, .087, 'triangle', .14, .003)
      noise(c, t + dt, dt ? 1230 : 2600, .7, .076, .26)
    }
    noise(c, t + .146, 720, 1.3, .213, .084, .03)
  }

  function clanc() {
    const r = ready('clanc', .16)
    if (!r) return
    const { c, t } = r
    // Hierro frío de parrilla golpeado por la pala: parciales metálicos inarmónicos + chasquido.
    tone(c, t, 690, 670, .24, 'triangle', .15, .002)
    tone(c, t, 1180, 1150, .19, 'sine', .11, .002)
    tone(c, t, 1840, 1790, .14, 'sine', .07, .002)
    noise(c, t, 3100, 2.8, .032, .18, .001)
  }

  function lick() {
    const r = ready('lick', .24)
    if (!r) return
    const { c, t } = r
    // Relamida breve de Lois: barrido ascendente suave + golpecito final.
    tone(c, t, 235, 620, .155, 'sine', .13, .012)
    noise(c, t + .015, 920, 2.4, .13, .1, .015)
    tone(c, t + .155, 510, 310, .055, 'triangle', .09, .004)
  }

  function setMuted(next) {
    muted = Boolean(next)
    if (muted) clearVoices()
    if (master) master.gain.setTargetAtTime(muted ? 0 : .8, ctx.currentTime, .008)
    if (!muted) updateAmbience()
    return muted
  }

  function toggleMute() {
    const next = setMuted(!muted)
    if (!next) {
      unlock()
      ui(true)
    }
    return next
  }

  function suspend() {
    paused = true
    clearVoices()
    if (ctx?.state === 'running') ctx.suspend().catch(() => {})
  }

  function resume() {
    paused = false
    if (ctx) unlock()
    updateAmbience()
  }

  function destroy() {
    disposed = true
    clearVoices()
    for (const voice of voices) voice.cleanup()
    if (ctx) {
      ctx.onstatechange = null
      master?.disconnect()
      ctx.close().catch(() => {})
      ctx = master = noiseBuf = musica = null
      cargas.clear()
    }
  }

  return {
    unlock, pick, kick, serveImpact, kichiGoal, loisBark, lose, step, ui, sizzle,
    splash, kiss, fanfare, setMuted, toggleMute, isMuted: () => muted, suspend, resume,
    scrub, rinse, shine, mapClick, camera, clanc, lick, ambience, destroy,
  }
}
