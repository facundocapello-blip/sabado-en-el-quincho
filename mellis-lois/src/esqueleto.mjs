/**
 * Esqueleto 2D con malla sobre WebGL1.
 * Cada pose pintada es una malla; cada vértice sigue hasta a 4 huesos.
 * Las matrices son afines 2×3 en orden [a,b,c,d,e,f]: x'=a·x+c·y+e, y'=b·x+d·y+f.
 */
export const mul = (m, n) => [
  m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]]
export const ap = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]
export const inv = (m) => {
  const d = m[0] * m[3] - m[1] * m[2]
  return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d]
}
export const ID = [1, 0, 0, 1, 0, 0]
/** Escala (sx, sy), gira r y apoya el punto (px,py) del dibujo en (x,y). */
export function trs(x, y, r = 0, sx = 1, sy = sx, px = 0, py = 0) {
  const c = Math.cos(r), s = Math.sin(r)
  const a = c * sx, b = s * sx, cc = -s * sy, d = c * sy
  return [a, b, cc, d, x - a * px - cc * py, y - b * px - d * py]
}

const MAX = 16

/** Esqueleto de una pose: acumula transformaciones por hueso y resuelve la jerarquía. */
export class Esqueleto {
  constructor(rig) {
    this.rig = rig
    this.h = rig.huesos
    this.i = Object.fromEntries(rig.huesos.map((h, i) => [h.n, i]))
    this.l = rig.huesos.map(() => ({ r: 0, x: 0, y: 0, k: 1 }))
    this.m = rig.huesos.map(() => ID)
    this.datos = new Float32Array(MAX * 8)
    for (let i = 0; i < MAX; i++) this.datos.set([1, 0, 0, 0, 0, 1, 0, 0], i * 8)
    this.ang = rig.huesos.map((h) => Math.atan2(h.q[1] - h.p[1], h.q[0] - h.p[0]))
    this.lar = rig.huesos.map((h) => Math.hypot(h.q[0] - h.p[0], h.q[1] - h.p[1]))
  }
  tiene(n) { return n in this.i }
  cero() { for (const l of this.l) { l.r = l.x = l.y = 0; l.k = 1 } return this }
  /** Suma rotación (rad), desplazamiento (px) y estiramiento a lo largo del hueso. */
  mas(n, r = 0, x = 0, y = 0, k = 1) {
    const l = this.l[this.i[n]]
    if (l) { l.r += r; l.x += x; l.y += y; l.k *= k }
    return this
  }
  #uno(i) {
    const { p, padre } = this.h[i], { r, x, y, k } = this.l[i]
    let m = trs(p[0] + x, p[1] + y, r, 1, 1, p[0], p[1])
    if (k !== 1) { // estirar en la dirección del hueso, sin engordarlo ni girarlo
      const a = this.ang[i], c = Math.cos(a), s = Math.sin(a), j = 1 / Math.sqrt(k)
      const e = [c * c * k + s * s * j, c * s * (k - j), c * s * (k - j), s * s * k + c * c * j, 0, 0]
      e[4] = p[0] - e[0] * p[0] - e[2] * p[1]
      e[5] = p[1] - e[1] * p[0] - e[3] * p[1]
      m = mul(m, e)
    }
    this.m[i] = padre < 0 ? m : mul(this.m[padre], m)
  }
  resolver() { for (let i = 0; i < this.h.length; i++) this.#uno(i); return this }
  /** Pata de dos huesos: lleva la punta a (tx,ty), en el espacio de la pose. */
  pata(a, b, tx, ty, dobla = 0) {
    const i = this.i[a], j = this.i[b]
    if (i === undefined) return
    const hi = this.h[i], la = this.l[i], lb = this.l[j]
    const [x, y] = ap(inv(hi.padre < 0 ? ID : this.m[hi.padre]), tx, ty)
    const L1 = this.lar[i], L2 = this.lar[j]
    const dx = x - hi.p[0], dy = y - hi.p[1]
    let d = Math.hypot(dx, dy)
    const tope = (L1 + L2) * .999
    const k = Math.min(1.14, Math.max(1, d / tope))
    d = Math.max(Math.abs(L1 - L2) * 1.05 + 1, Math.min(tope, d / k))
    // Hacia el lado que ya dobla la pata en el dibujo.
    const lado = dobla || (Math.sin(this.ang[j] - this.ang[i]) >= 0 ? 1 : -1)
    const A = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))))
    const B = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2))))
    const t1 = Math.atan2(dy, dx) - lado * A
    const t2 = t1 + lado * (Math.PI - B)
    const corto = (v) => Math.atan2(Math.sin(v), Math.cos(v))
    la.r = corto(t1 - this.ang[i]); la.k = k
    lb.r = corto(t2 - t1 - (this.ang[j] - this.ang[i])); lb.k = k
    this.#uno(i); this.#uno(j)
  }
  punta(n) { const i = this.i[n]; return ap(this.m[i], ...this.h[i].q) }
  punto(n, x, y) { return ap(this.m[this.i[n]], x, y) }
  subir() {
    this.m.forEach((m, i) => {
      const o = i * 8, d = this.datos
      d[o] = m[0]; d[o + 1] = m[2]; d[o + 2] = m[4]
      d[o + 4] = m[1]; d[o + 5] = m[3]; d[o + 6] = m[5]
    })
    return this.datos
  }
}

const VS_PIEL = `
attribute vec2 a_p;attribute vec4 a_i;attribute vec4 a_w;
uniform vec4 u_b[${MAX * 2}];uniform vec3 u_vx;uniform vec3 u_vy;
uniform vec4 u_tex;uniform vec4 u_nariz;uniform vec4 u_boca;
varying vec2 v_p;
vec2 h(float i,vec3 p){int k=int(i+.5)*2;return vec2(dot(u_b[k].xyz,p),dot(u_b[k+1].xyz,p));}
void main(){
 vec2 q=a_p;
 vec2 n=(a_p-u_nariz.xy)/u_tex.w;
 q+=u_nariz.zw*exp(-dot(n,n));
 vec2 j=(a_p-u_boca.xy-vec2(0.,14.))/vec2(u_tex.w*.62,u_tex.w*.42);
 q+=u_boca.zw*exp(-dot(j,j));
 vec3 p=vec3(q,1.);
 vec2 r=h(a_i.x,p)*a_w.x+h(a_i.y,p)*a_w.y+h(a_i.z,p)*a_w.z+h(a_i.w,p)*a_w.w;
 vec3 s=vec3(r,1.);
 v_p=a_p;
 gl_Position=vec4(dot(u_vx,s),dot(u_vy,s),0.,1.);
}`
const FS_PIEL = `
precision mediump float;
varying highp vec2 v_p;uniform sampler2D u_s;uniform highp vec4 u_tex;uniform highp vec2 u_atlas;
uniform highp vec4 u_ojos;uniform highp vec2 u_parp;uniform vec4 u_color;
void main(){
 highp vec2 p=v_p;
 // Párpado: el ojo se cierra en una línea y la piel de arriba y abajo lo tapa.
 highp float linea=0.;
 if(u_parp.x>.001){
  highp vec2 d=v_p-u_ojos.xy,e=v_p-u_ojos.zw;
  if(abs(e.x)<abs(d.x))d=e;
  highp float R=u_parp.y,x=d.x/(R*.95),w=max(0.,1.-x*x);w=sqrt(w)*u_parp.x;
  highp float c=d.y-R*.12*(1.-x*x*2.);
  p.y+=clamp(c/1.6,-1.,1.)*R*.66*w*max(0.,1.-abs(c)/(R*1.5));
  linea=smoothstep(2.1,.6,abs(c))*smoothstep(.55,.95,w);
 }
 gl_FragColor=texture2D(u_s,(p+u_tex.xy)/u_atlas,-.45);
 gl_FragColor.rgb*=1.-.72*linea;
 gl_FragColor.rgb=mix(gl_FragColor.rgb,u_color.rgb*gl_FragColor.a,u_color.a);
 gl_FragColor*=u_tex.z;
}`
// Cuadros sueltos: imagen, sombra/brillo radial y anillo de hambre.
const VS_CUAD = `
attribute vec2 a_p;uniform vec3 u_vx;uniform vec3 u_vy;uniform vec4 u_uv;varying vec2 v_u;varying vec2 v_q;
void main(){v_q=a_p*2.-1.;v_u=u_uv.xy+u_uv.zw*a_p;vec3 s=vec3(a_p,1.);gl_Position=vec4(dot(u_vx,s),dot(u_vy,s),0.,1.);}`
const FS_CUAD = `
precision highp float;
varying vec2 v_u;varying vec2 v_q;uniform sampler2D u_s;uniform vec4 u_c;uniform vec4 u_m;
void main(){
 if(u_m.x<.5){gl_FragColor=texture2D(u_s,v_u,-.4)*u_c.a;gl_FragColor.rgb*=u_c.rgb;return;}
 float r=length(v_q);
 if(u_m.x<1.5){float a=smoothstep(1.,0.,r);a*=a*(3.-2.*a)*u_c.a;gl_FragColor=vec4(u_c.rgb*a,a);return;}
 // Anillo: u_m.y avance, u_m.z comienzo de la zona justa, u_m.w grosor de un píxel
 float px=u_m.w,w=.085;
 float ang=fract(atan(v_q.x,-v_q.y)/6.2831853+1.);
 float banda=smoothstep(w+px,w-px,abs(r-.88));
 float fondo=smoothstep(w+.035+px,w+.035-px,abs(r-.88));
 float lleno=step(ang,u_m.y);
 float zona=step(u_m.z,ang);
 vec3 pista=mix(vec3(.42,.23,.16),vec3(.98,.74,.16)*.72,zona);
 vec3 c=mix(pista,u_c.rgb,lleno);
 c=mix(vec3(.2,.1,.07),c,banda);
 float a=fondo*u_c.a;
 gl_FragColor=vec4(c*a,a);
}`

export function crearMotor(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false })
  if (!gl) return null
  const programa = (vs, fs, atributos) => {
    const p = gl.createProgram()
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const o = gl.createShader(t)
      gl.shaderSource(o, s); gl.compileShader(o)
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o))
      gl.attachShader(p, o)
    }
    atributos.forEach((a, i) => gl.bindAttribLocation(p, i, a))
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p))
    const u = {}
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const n = gl.getActiveUniform(p, i).name
      u[n.replace('[0]', '')] = gl.getUniformLocation(p, n)
    }
    return { p, u }
  }
  const piel = programa(VS_PIEL, FS_PIEL, ['a_p', 'a_i', 'a_w'])
  const cuad = programa(VS_CUAD, FS_CUAD, ['a_p'])
  const bufCuad = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, bufCuad)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  let prog = null, malla = null, tex = null
  let cam = ID // mundo → recorte

  function usar(p) {
    if (prog === p) return
    prog = p; malla = null
    gl.useProgram(p.p)
    gl.enableVertexAttribArray(0)
    for (const i of [1, 2]) p === piel ? gl.enableVertexAttribArray(i) : gl.disableVertexAttribArray(i)
    if (p === cuad) { gl.bindBuffer(gl.ARRAY_BUFFER, bufCuad); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0) }
  }
  const atar = (t) => { if (tex !== t) { tex = t; gl.bindTexture(gl.TEXTURE_2D, t.t) } }
  const vista = (u, m) => {
    const v = mul(cam, m)
    gl.uniform3f(u.u_vx, v[0], v[2], v[4]); gl.uniform3f(u.u_vy, v[1], v[3], v[5])
  }
  return {
    gl,
    textura(img, mip) {
      const t = { t: gl.createTexture(), w: img.width, h: img.height }
      tex = t
      gl.bindTexture(gl.TEXTURE_2D, t.t)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
      for (const e of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, e, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
      if (mip) gl.generateMipmap(gl.TEXTURE_2D)
      return t
    },
    malla(rig) {
      const n = rig.v.length / 2, b = new ArrayBuffer(n * 12), v = new DataView(b)
      for (let i = 0; i < n; i++) {
        v.setInt16(i * 12, rig.v[i * 2], true); v.setInt16(i * 12 + 2, rig.v[i * 2 + 1], true)
        for (let k = 0; k < 4; k++) { v.setUint8(i * 12 + 4 + k, rig.bi[i * 4 + k]); v.setUint8(i * 12 + 8 + k, rig.bw[i * 4 + k]) }
      }
      const vb = gl.createBuffer(), ib = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, b, gl.STATIC_DRAW)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, rig.i, gl.STATIC_DRAW)
      prog = null
      return { vb, ib, n: rig.i.length }
    },
    cuadro(w, h, camara) { cam = camara; prog = malla = tex = null; gl.viewport(0, 0, w, h) },
    /** o: {esq, malla, atlas, m, giro:[dx,dy], boca:[dx,dy], parpadeo, alfa, tinte} */
    piel(o) {
      usar(piel); atar(o.atlas)
      const { u } = piel, rig = o.esq.rig, c = rig.cara
      if (malla !== o.malla) {
        malla = o.malla
        gl.bindBuffer(gl.ARRAY_BUFFER, malla.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, malla.ib)
        gl.vertexAttribPointer(0, 2, gl.SHORT, false, 12, 0)
        gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, false, 12, 4)
        gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 12, 8)
      }
      gl.uniform4fv(u.u_b, o.esq.subir())
      vista(u, o.m)
      gl.uniform4f(u.u_tex, rig.ax, rig.ay, o.alfa ?? 1, c.r)
      gl.uniform2f(u.u_atlas, o.atlas.w, o.atlas.h)
      const g = o.giro || [0, 0], b = o.boca || [0, 0], t = o.tinte || [0, 0, 0, 0]
      gl.uniform4f(u.u_nariz, c.nariz[0], c.nariz[1], g[0], g[1])
      gl.uniform4f(u.u_boca, c.boca[0], c.boca[1], b[0], b[1])
      const e = c.ojos.length ? c.ojos : [[0, 0], [0, 0]]
      gl.uniform4f(u.u_ojos, e[0][0], e[0][1], e[1][0], e[1][1])
      gl.uniform2f(u.u_parp, c.ojos.length ? o.parpadeo || 0 : 0, 17)
      gl.uniform4f(u.u_color, ...t)
      gl.drawElements(gl.TRIANGLES, malla.n, gl.UNSIGNED_SHORT, 0)
    },
    /** Cuadro con imagen. m lleva el cuadrado 0..1 al mundo. */
    imagen(t, m, uv = [0, 0, 1, 1], alfa = 1, color = [1, 1, 1]) {
      usar(cuad); atar(t); vista(cuad.u, m)
      gl.uniform4f(cuad.u.u_uv, ...uv); gl.uniform4f(cuad.u.u_c, ...color, alfa); gl.uniform4f(cuad.u.u_m, 0, 0, 0, 0)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    },
    mancha(x, y, w, h, color, alfa) {
      usar(cuad); vista(cuad.u, [w, 0, 0, h, x - w / 2, y - h / 2])
      gl.uniform4f(cuad.u.u_c, ...color, alfa); gl.uniform4f(cuad.u.u_m, 1, 0, 0, 0)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    },
    anillo(x, y, r, avance, zona, color, alfa, px) {
      usar(cuad); vista(cuad.u, [2 * r, 0, 0, 2 * r, x - r, y - r])
      gl.uniform4f(cuad.u.u_c, ...color, alfa); gl.uniform4f(cuad.u.u_m, 2, avance, zona, px)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    },
  }
}
