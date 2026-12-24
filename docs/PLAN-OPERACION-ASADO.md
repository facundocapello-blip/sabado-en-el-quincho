# PLAN · Sábado en el quincho: Operación Asado

> **Uso multi-IA (Antigravity, Opus, Gemini, Astra, Codex):** leer `AGENTS.md`, `ESTADO.md` y este plan antes de tomar un paquete (`W0`..`W6`). Respetar estrictamente los límites de archivos por paquete para permitir trabajo paralelo sin conflictos.

## 1. Visión y arquitectura
- **Concepto:** campaña progresiva de 6 capítulos cortos (~40–45 s c/u) sobre un sábado de asado familiar (10:30 → 16:30), más modo libre para rejugar cualquier capítulo y **Postal Final del Sábado**.
- **Híbrido 2D/2.5D + 3D:**
  - Capítulos 1, 2, 3, 4 y 6 + Mapa + Postal Final: Canvas 2D/DOM liviano (ESM puro, sin bundler obligatorio) con **sprites recortados `.webp` en estilo Pixar 3D** del elenco familiar.
  - Capítulo 5 («¡A la mesa!»): el juego 3D en **PlayCanvas** ya construido (`dist/juego.mjs`, `dist/escena.mjs`, `dist/reglas.mjs`, `dist/cpu.mjs`), enriquecido con viñeta/retrato Pixar y zoom suave en el festejo.
- **Elenco real (11 personajes) y canon familiar:**
  - **Ze Lois** (papá): en la mesa le pregunta todo el tiempo a Mami *«¿Comiste, Luisa? ¿Comiste, Luisa?»*.
  - **Mami (Luisa)** (mamá): cuida a todos en el quincho y les da de probar carne a las mellis (lo que hace explotar a Kichi).
  - **Facu** (hermano): protagonista de Cap. 5 llevando la tabla del asado.
  - **Lale** (hermano): el asador del sábado (protagonista/guía de Cap. 2 «Aplauso para el asador»).
  - **Cepi** (hermano): el que siempre hace las compras y se encarga de casi todo (protagonista de Cap. 1 «¡Falta el carbón!» y sostén logístico del sábado).
  - **Kichi** (hermano): el más cabrón de todos; llega con las mellis y ya empieza a enojarse por todo porque Luisa les da carne y no pueden comer carne (además de festejar goles en la tele en Cap. 5).
  - **Mery** (pareja de Kichi) y **Martu** (4 años): completan la familia de Kichi en la mesa y el quincho.
  - **Ema y Valen** (las mellis, 2 años): muy difíciles de tener quietas en la sillita (Cap. 4 «¡Quilombo con las mellis!»); cuando pasa algo y les decís *«¡Hay que compartir!»*, levantan la cabeza mirando al techo y te dan un beso.
  - **Lois** (el perro): siempre atento a robar comida o correr la pelota.
  - *Privacidad:* ninguna foto real entra al repositorio; solo ilustraciones/sprites `.webp` y miniaturas 3D estilizadas.

## 2. Estructura de archivos objetivo (`dist/`)
- `dist/saga/contrato.mjs` — firma compartida `mountChapter(...)`, estado de sesión en memoria (sin cuentas ni persistencia) y helpers comunes.
- `dist/saga/elenco.mjs` — catálogo de los 11 personajes, apodos, frases y rutas a `dist/saga/personajes/<id>/*.webp` (con fallback seguro para los 3 pendientes hasta sumarlos).
- `dist/saga/mapa.mjs` — Mapa del Sábado (10:30 → 16:30), viñetas cortas entre etapas y selector libre.
- `dist/saga/cap1-compras.mjs` + `cap1-reglas.mjs` — 10:30 · ¡Falta el carbón!
- `dist/saga/cap2-asado.mjs` + `cap2-reglas.mjs` — 11:45 · Aplauso para el asador.
- `dist/saga/cap3-mesa.mjs` + `cap3-reglas.mjs` — 12:30 · Poner la mesa.
- `dist/saga/cap4-mellis.mjs` + `cap4-reglas.mjs` — 13:00 · ¡Quilombo con las mellis! (Ema y Valen).
- Cap. 5 — 13:30 · ¡A la mesa! (PlayCanvas 3D existente).
- `dist/saga/cap6-platos.mjs` + `cap6-reglas.mjs` — 15:30 · ¿Quién lava los platos?
- `dist/saga/postal.mjs` — 16:30 · Postal Final del Sábado (retratos y medallas).

## 3. Interfaz obligatoria de capítulos (`dist/saga/contrato.mjs`)
```js
export function mountChapter({ container, audio, cast, context, onResult, onFinish, onExit }) {
  // onResult(resultado): una vez por ronda, apenas termina; guarda las estrellas
  // onFinish(resultado): al tocar «¡Seguir!»; solo vuelve al mapa
  // resultado: ({ stars: 1 | 2 | 3, medal: string, elapsed: number, flags: object })
  return { destroy() {} }
}
```

## 4. Restricciones globales
1. ESM estático en `dist/`, sin dependencias externas pesadas ni paso de build obligatorio.
2. Sin cuentas ni persistencia obligatoria (progreso en memoria de sesión).
3. Margen HUD seguro para escritorio `1280×720` y móvil horizontal `844×390`, despejando la barra «Privado» de ChatGPT Sites (`165×36 px`, hasta `56 px` del borde inferior derecho).
4. Respetar `prefers-reduced-motion: reduce`, targets táctiles `>= 44×44 px`, `0` errores de consola.
5. Lógica de cada capítulo separada en `*-reglas.mjs` con pruebas determinísticas ejecutables vía `node --test`.
6. **Cero colisiones entre paquetes:** `mapa.mjs` carga capítulos (`cap1..cap6`) y `postal.mjs` con `import()` dinámico y fallback «Próximamente», de modo que `W2..W5` jamás editan `mapa.mjs`, `index.html` ni `estilo.css`.
7. **Ciclo de vida limpio (incluido WebGL en Cap. 5):** `mountChapter()` devuelve `{ destroy() }` que limpia listeners, timers, `requestAnimationFrame`, DOM montado en `container` y recursos WebGL/PlayCanvas sin fugas al entrar y salir varias veces.
8. Conservar `entrega-1` (`cd93606`) intacta y no publicar ni hacer push sin autorización explícita de Facundo.

## 5. Paquetes delegables en paralelo
- **W0 (`saga/w0-base-y-sprites`) [Bloqueante · Antigravity]:** recortar las 8 planchas Pixar listas a `.webp` transparentes (`pose1..4.webp`, `retrato.webp`), crear `contrato.mjs`, `elenco.mjs`, ampliar `audio.mjs` y `tests/saga-contrato.mjs`.
- **W1 (`saga/w1-mapa-y-cap5`) [Antigravity / Opus]:** `mapa.mjs`, integración de `index.html`/`estilo.css` y puente limpio con Cap. 5 3D (`juego.mjs`/`escena.mjs` con zoom suave en victoria).
- **W2 (`saga/w2-cap4-mellis`) [Opus / Astra]:** Cap. 4 «¡Quilombo con las mellis!» + reglas y tests.
- **W3 (`saga/w3-cap2-asado`) [Opus / Astra]:** Cap. 2 «Aplauso para el asador» + reglas y tests.
- **W4 (`saga/w4-cap1-cap3`) [Astra / Gemini]:** Cap. 1 Compras + Cap. 3 Poner la mesa + reglas y tests.
- **W5 (`saga/w5-cap6-postal`) [Opus / Antigravity]:** Cap. 6 Lavar los platos + Postal Final + tests.
- **W6 (`saga/w6-integracion`) [Antigravity]:** sumar `Mami`, `Mery`, `Martu`, merge ordenado y QA completo en navegador (`1280×720`, `844×390` emulado y checklist para celular físico).

## 6. Planchas Pixar 3D generadas (fuera del repo, en artefactos de sesión)
Directorio: `C:\Users\fcapello\.gemini\antigravity\brain\edf76bac-e20f-47ec-84fb-ebfc81bb69b6\`
- `pixar_zelois_poses.jpg` (Ze Lois)
- `pixar_facu_poses_1797362138895.jpg` (Facu)
- `pixar_kichi_poses_1797362522453.jpg` (Kichi)
- `pixar_cepi_poses_1797362511833.jpg` (Cepi)
- `pixar_lale_poses_1797362512227.jpg` (Lale)
- `pixar_ema_poses_1797362516520.jpg` (Ema)
- `pixar_valen_poses_1797362517077.jpg` (Valen)
- `pixar_lois_poses_1797362524466.jpg` (Lois)
- Pendientes (fotos aún no provistas): Mami, Mery, Martu.
