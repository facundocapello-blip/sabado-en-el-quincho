// Utilería en un solo atlas de 1024×512: lo pintado se copia, lo simple se dibuja al abrir.
export const CELDA = {
  cuchara: [0, 0, 169, 192], vacia: [176, 0, 169, 192], vaso: [352, 0, 174, 208], tenedor: [534, 0, 188, 227], pure: [730, 0, 72, 68],
  carne: [810, 0, 96, 76], corazon: [730, 84, 64, 64], estrella: [802, 84, 64, 64], gota: [874, 84, 40, 40], miga: [922, 84, 40, 40], polvo: [874, 132, 64, 64],
  pizza: [0, 240, 232, 232], porcion: [240, 240, 96, 110],
}

export function utileria(img) {
  const c = document.createElement('canvas')
  c.width = 1024; c.height = 512
  const g = c.getContext('2d')
  for (const n of ['cuchara', 'vacia', 'vaso', 'tenedor', 'pure', 'carne']) g.drawImage(img[n], ...CELDA[n])
  const en = (n, f) => { const [x, y, w, h] = CELDA[n]; g.save(); g.translate(x + w / 2, y + h / 2); f(w, h); g.restore() }
  const disco = (x, y, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
  const radial = (x, y, r0, r1, a, b) => { const q = g.createRadialGradient(x, y, r0, 0, 0, r1); q.addColorStop(0, a); q.addColorStop(1, b); return q }
  en('corazon', () => {
    g.scale(2.5, 2.5); g.translate(-12, -12.5)
    const p = new Path2D('M12 21C3 14 2 9.5 2 7.5A5 5 0 0 1 12 6a5 5 0 0 1 10 1.5C22 9.5 21 14 12 21Z')
    g.fillStyle = '#f2557c'; g.strokeStyle = '#fff4d2'; g.lineWidth = 1.5; g.fill(p); g.stroke(p)
  })
  en('estrella', () => {
    g.beginPath()
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 12 : 26, a = i * Math.PI / 5 - Math.PI / 2; g.lineTo(r * Math.cos(a), r * Math.sin(a)) }
    g.closePath(); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = '#7a3a12'; g.stroke(); g.fillStyle = '#ffd443'; g.fill()
  })
  en('gota', () => disco(0, 0, 17, radial(-5, -6, 1, 17, '#f2fffb', '#8fd8c4')))
  en('miga', () => disco(0, 0, 17, radial(-5, -6, 1, 17, '#ffe08a', '#e9a02a')))
  en('polvo', (w) => { g.fillStyle = radial(0, 0, 2, w / 2, '#f2dcc0', '#f2dcc000'); g.fillRect(-w / 2, -w / 2, w, w) })
  const salame = (x, y, r) => { disco(x, y, r, '#b5341d'); disco(x - r * .12, y - r * .15, r * .8, '#d94b2c') }
  const hoja = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#3f8236'; g.beginPath(); g.ellipse(0, 0, 13, 6, 0, 0, 7); g.fill(); g.restore() }
  en('pizza', () => {
    disco(0, 0, 112, radial(-20, -24, 20, 112, '#f2b566', '#a65c24'))
    disco(0, 0, 95, '#c8432a')
    g.fillStyle = radial(-20, -24, 10, 92, '#ffe9a3', '#f7c548'); g.beginPath()
    for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.2832, r = 88 + 4 * Math.sin(a * 9); g.lineTo(r * Math.cos(a), r * Math.sin(a)) }
    g.fill()
    for (const [x, y, r] of [[-40, -38, 17], [24, -52, 16], [54, 0, 17], [18, 22, 17], [-52, 18, 16], [-18, 60, 17], [44, 52, 15]]) salame(x, y, r)
    hoja(-8, -14, .6); hoja(50, -34, -.7); hoja(-30, 36, 2); hoja(14, 64, .2)
    g.strokeStyle = '#9d5a2488'; g.lineWidth = 3
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4, x = 95 * Math.cos(a), y = 95 * Math.sin(a); g.beginPath(); g.moveTo(-x, -y); g.lineTo(x, y); g.stroke() }
  })
  en('porcion', () => {
    g.fillStyle = '#d98c3a'; g.beginPath(); g.moveTo(0, 50); g.lineTo(-42, -36); g.quadraticCurveTo(0, -62, 42, -36); g.closePath(); g.fill()
    g.fillStyle = '#f9cf58'; g.beginPath(); g.moveTo(0, 44); g.lineTo(-33, -28); g.quadraticCurveTo(0, -44, 33, -28); g.closePath(); g.fill()
    salame(-10, -18, 11); salame(12, -8, 10); hoja(0, 14, .5)
  })
  return c
}
