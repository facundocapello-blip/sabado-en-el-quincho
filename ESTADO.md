# ESTADO · Sábado en el quincho

## Continuidad

- Fecha: 2026-12-16
- Herramienta: Antigravity
- Rama de trabajo: `saga/w1-mapa-y-cap5`
- Publicado: https://sabado-en-el-quincho.facucape.chatgpt.site (privado, V1 `cd93606`, etiqueta `entrega-1`)
- Commit base: `7f3db20`
- Sin commitear: nada
- En curso: nada
- **Worktrees paralelos activos:**
  - `C:\Users\fcapello\work\proyectos\Sabado-w2-mellis` → rama `saga/w2-cap4-mellis` (**W2 completado e integrado**)
  - `C:\Users\fcapello\work\proyectos\Sabado-w4-cap1-cap3` → rama `saga/w4-cap1-cap3` (**Astra 6.3** · Cap. 1 Compras + Cap. 3 Poner la mesa, en curso)
  - `C:\Users\fcapello\work\proyectos\Sabado-w5-cap6-postal` → rama `saga/w5-cap6-postal` (**Opus 5.5** · Cap. 6 Platos + Postal Final descargable, listo para lanzar)
- **Qué se hizo:**
  - **100 % de los props Pixar AAA de toda la saga recortados y verificados (`1f6cb27`, `7f3db20`):** 37 sprites transparentes `.webp` (`4.6–26.7 KB` c/u, sin halos ni sombras grises): `cap2/` (11), `cap4/` (5), `cap1/` (8), `cap3/` (4) y `cap6/` (9).
  - **W2 · Cap. 4 «¡Quilombo con las mellis!» integrado desde `saga/w2-cap4-mellis` (`35255a7`, Opus 5.5):**
    - `dist/saga/cap4-reglas.mjs`: 40 s determinísticos con semilla (hambre, vaso volando en parábola, pelea → botón «¡Hay que compartir!» con beso al techo, carne de Luisa, calma por melli y medidor de Humor de Kichi). `context.mesaLista` otorga ventaja inicial.
    - `dist/saga/cap4-mellis.mjs`: stage 16:9 sobre `cap4-sillitas.webp` conectado a los 5 props Pixar reales (`dist/saga/props/cap4/*.webp`), efectos Canvas (luz, estelas, gotitas, corazones) y controles toque/mouse + teclado (`1`, `2`, `Espacio`, `M`, `Esc`).
  - **Hitos previos consolidados en esta rama:** `W0` (40 sprites Pixar + contrato + elenco + audio), `W1` (Mapa Overworld AAA + puente Cap. 5 3D + 7/7 fondos Pixar AAA `.webp`), `W3` (Cap. 2 AAA completo), `docs/GUIA-ARTE-AAA.md`.
- **Pruebas reales:**
  - `node --test tests/rutas.mjs tests/saga-contrato.mjs tests/saga-mapa.mjs tests/saga-cap2.mjs tests/saga-cap4.mjs` → pendiente de corrida post-merge.
- **Errores pendientes:**
  - Verificar visualmente en vivo Cap. 4 AAA con los 5 props reales (en particular alineación de Ema/Valen sobre la bandeja en `CHAIR` de `cap4-mellis.mjs`).
  - Esperar finalización de **W4** (Astra 6.3 · Cap. 1 y Cap. 3) y lanzar **W5** (Opus 5.5 · Cap. 6 y Postal Final) para integrarlos sobre los props ya listos.
  - Fotos de Mami (Luisa), Mery y Martu para completar 11/11 retratos Pixar en `W6`, y QA final en celular físico.
- **Decisiones cerradas:**
  - Conservar `entrega-1` (`cd93606`) y `main` intactas como rollback limpio de V1.
  - Ninguna foto real en el repositorio; no publicar ni hacer push sin autorización explícita de Facundo.
- **Próxima tarea:** verificar en vivo Cap. 4 AAA con props reales (`1280×720` y `844×390`), ajustar si hace falta la alineación de sillitas/bandeja, y lanzar a Opus 5.5 en W5 (`Sabado-w5-cap6-postal`).
