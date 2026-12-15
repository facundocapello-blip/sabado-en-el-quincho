# ESTADO · Sábado en el quincho

## Continuidad

- **Fecha:** 2026-12-15
- **Herramienta:** Antigravity
- **Rama de trabajo:** `saga/w1-mapa-y-cap5` (sobre `saga/w0-base-y-sprites` `0957d9e`; `main` y `entrega-1` intactas en `cd93606`)
- **Publicado:** https://sabado-en-el-quincho.facucape.chatgpt.site (privado, V1 `cd93606`, etiqueta `entrega-1`)
- **Commit base:** `566b776` (`feat(saga): implementar Mapa del Sabado, puente Cap. 5 3D con destroy limpio y tests W1`)
- **Sin commitear:** nada
- **En curso:**
- **Worktrees paralelos listos (sin colisiones):**
  - `C:\Users\fcapello\work\proyectos\Sabado-w2-mellis` → rama `saga/w2-cap4-mellis` (para **Opus 5.5**, Cap. 4 «¡Quilombo con las mellis!»)
  - `C:\Users\fcapello\work\proyectos\Sabado-w3-asado` → rama `saga/w3-cap2-asado` (para **Astra 6.3**, Cap. 2 «Aplauso para el asador»)
- **Qué se hizo:**
  - **W0 completado** (`saga/w0-base-y-sprites`, `5873926` + `0957d9e`): 40 sprites Pixar `.webp` (`<= 29.4 KB`), `arte/recortar_elenco.py`, `dist/saga/contrato.mjs`, `dist/saga/elenco.mjs` (11 personajes + canon familiar), 4 cues nuevos en `dist/audio.mjs`, `tests/saga-contrato.mjs` y `docs/DELEGACION-PROMPTS.md`.
  - **W1 completado** (`saga/w1-mapa-y-cap5`, `566b776`):
    - Se creó `dist/saga/mapa.mjs` (Mapa del Sábado 10:30→16:30, 6 tarjetas con retratos Pixar, toggle Campaña / Modo libre, citas familiares rotativas, viñetas para capítulos en taller, preview de Postal Final y carga dinámica vía `loadChapterModule()`).
    - Se adaptó `dist/juego.mjs` a `mountChapter({ container, audio, cast, context, onFinish, onExit })` con `AbortController` + `destroy()` limpio, retrato Pixar de Facu en HUD/modal, botón `#back-map`, estrellas + botón «Seguir el Sábado» y «Revancha».
    - Se agregó `destroy()` limpio en `dist/escena.mjs` y `dist/cpu.mjs`, más zoom suave en victoria (`«¡A comer!»`, respeta `prefers-reduced-motion: reduce`).
    - Se actualizaron `dist/index.html`, `dist/estilo.css` y se sumó `tests/saga-mapa.mjs`.
- **Pruebas reales:**
  - `node --test tests/rutas.mjs tests/saga-contrato.mjs tests/saga-mapa.mjs` → **22/22 pasaron** (`9/9` V1.1 + `8/8` W0 + `5/5` W1).
  - QA en navegador local (`http://127.0.0.1:4177`, servidor temporal cerrado, **0 errores de consola / WebGL**):
    - Escritorio `1280×720`: Mapa del Sábado (6 tarjetas, 0 invasiones en esquina inferior derecha `165×56 px`, `#map-postal` despeja por `44.6 px`), viñeta Cap. 4 con Kichi, entrada → salida → re-entrada → salida de Cap. 5 3D (`#action` a `72.8 px` del borde inferior).
    - Móvil horizontal `844×390`: Mapa (0 superposiciones, botones `>= 44 px`, `#map-postal` despeja esquina inferior derecha por `37.5 px`) y Cap. 5 3D (`#action` a `72 px` del borde inferior).
- **Errores pendientes:**
  - Ejecutar `W2` (Opus 5.5) y `W3` (Astra 6.3) en sus worktrees paralelos; luego `W4` (Cap. 1 + Cap. 3) y `W5` (Cap. 6 + Postal Final).
  - Faltan fotos de Mami (Luisa), Mery y Martu para completar 11/11 sprites Pixar en `W6`.
  - Falta prueba en celular físico real y configurar remoto GitHub si se trabaja desde la nube.
- **Decisiones cerradas:**
  - Conservar `entrega-1` (`cd93606`) y `main` intactas como rollback limpio de V1.
  - Estética oficial: cabezones Pixar 3D prerenderizados (`.webp` transparentes) para 2D/2.5D/HUD/diálogos + PlayCanvas 3D como Cap. 5.
  - Carga dinámica en `mapa.mjs` para garantizar 0 colisiones entre `W1..W5`; `destroy()` limpio en cada capítulo.
  - Ninguna foto real en el repositorio; no publicar ni hacer push sin autorización explícita de Facundo.
- **Próxima tarea:** correr `W2` (Opus 5.5 en `Sabado-w2-mellis`) y `W3` (Astra 6.3 en `Sabado-w3-asado`) en paralelo; luego lanzar `W4` y `W5` e integrar todo en `W6`.
