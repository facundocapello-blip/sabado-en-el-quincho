# ESTADO · Sábado en el quincho

## Continuidad

- Fecha: 2026-12-16
- Herramienta: Antigravity
- Rama de trabajo: `saga/w1-mapa-y-cap5`
- Publicado: https://sabado-en-el-quincho.facucape.chatgpt.site (privado, V1 `cd93606`, etiqueta `entrega-1`)
- Commit base: `c33b913`
- Sin commitear: nada
- En curso: nada
- **Worktrees paralelos:**
  - `C:\Users\fcapello\work\proyectos\Sabado-w2-mellis` → rama `saga/w2-cap4-mellis` (**W2 completado e integrado**)
  - `C:\Users\fcapello\work\proyectos\Sabado-w4-cap1-cap3` → rama `saga/w4-cap1-cap3` (**W4 completado e integrado**)
  - `C:\Users\fcapello\work\proyectos\Sabado-w5-cap6-postal` → rama `saga/w5-cap6-postal` (**Opus 5.5** · Cap. 6 Platos + Postal Final descargable, único bloque pendiente)
- **Qué se hizo:**
  - **5 de 6 capítulos jugables integrados con arte AAA en `saga/w1-mapa-y-cap5`** (Cap. 1, Cap. 2, Cap. 3, Cap. 4 y Cap. 5 3D + Mapa Overworld AAA + 7/7 fondos Pixar + 37/37 props Pixar transparentes `.webp` recortados y verificados).
  - **W4 · Cap. 1 «¡Falta el carbón!» y Cap. 3 «Poner la mesa» integrados desde `saga/w4-cap1-cap3` (`cfb2af4`, Astra 6.3 Ultra):**
    - `dist/saga/cap1-reglas.mjs` y `dist/saga/cap1-compras.mjs`: Cepi recorriendo la vereda de `cap1-almacen.webp` con los 7+1 props Pixar reales (`dist/saga/props/cap1/*.webp`); entregar `carbonSeco: true` eleva el calor inicial del Cap. 2 de 18 a 42.
    - `dist/saga/cap3-reglas.mjs` y `dist/saga/cap3-mesa.mjs`: 14 piezas sobre los 6 lugares y 2 centros de `cap3-mesa.webp` con los 4 props Pixar reales (`dist/saga/props/cap3/*.webp`) y evento de Ze Lois «¿Comiste, Luisa?».
  - **W2 · Cap. 4 «¡Quilombo con las mellis!» integrado desde `saga/w2-cap4-mellis` (`35255a7`, Opus 5.5):** Ema y Valen en sillitas con los 5 props Pixar reales (`dist/saga/props/cap4/*.webp`), cucharada, vaso volando, botón «¡Hay que compartir!» con beso al techo, carne de Luisa y Humor de Kichi.
  - **Hitos previos consolidados:** `W0` (40 sprites Pixar + contrato + elenco + audio), `W1` (Mapa Overworld AAA + Cap. 5 3D + 7/7 fondos Pixar), `W3` (Cap. 2 AAA con 11 props Pixar), `dist/saga/props/cap6/` (9 props ya recortados listos para W5).
- **Pruebas reales:**
  - `node --test tests/rutas.mjs tests/saga-contrato.mjs tests/saga-mapa.mjs tests/saga-cap1-3.mjs tests/saga-cap2.mjs tests/saga-cap4.mjs` → **92/92 pasaron** (`0` fallos).
- **Errores pendientes:**
  - QA visual en vivo de Cap. 4, Cap. 1 y Cap. 3 ya con todos los props Pixar reales enchufados (alineación de sillitas/bandeja en Cap. 4, Cepi/vereda en Cap. 1, platos sobre mantel en Cap. 3).
  - Falta únicamente **W5** (Opus 5.5 · Cap. 6 «¿Quién lava los platos?» + Postal Final descargable) — sus 9 props `.webp` ya están listos en `dist/saga/props/cap6/`.
  - Fotos de Mami (Luisa), Mery y Martu para completar 11/11 retratos Pixar en `W6`, pulido fino de Cap. 2 y prueba en celular físico real.
- **Decisiones cerradas:**
  - Conservar `entrega-1` (`cd93606`) y `main` intactas como rollback limpio de V1.
  - Ninguna foto real en el repositorio; no publicar ni hacer push sin autorización explícita de Facundo.
- **Próxima tarea:** terminar QA visual en vivo de Cap. 4, Cap. 1 y Cap. 3 con props reales, y lanzar/integrar W5 (Cap. 6 + Postal Final) con Opus 5.5.
