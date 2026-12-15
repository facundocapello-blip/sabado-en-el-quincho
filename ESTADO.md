# ESTADO · Sábado en el quincho

## Continuidad

- **Fecha:** 2026-12-15
- **Herramienta:** Antigravity (integrando W3 de Astra 6.3)
- **Rama de trabajo:** `saga/w1-mapa-y-cap5` (sobre `saga/w0-base-y-sprites` `0957d9e` + merge `saga/w3-cap2-asado` `8b9e1b9`; `main` y `entrega-1` intactas en `cd93606`)
- **Publicado:** https://sabado-en-el-quincho.facucape.chatgpt.site (privado, V1 `cd93606`, etiqueta `entrega-1`)
- **Commit base:** merge `saga/w3-cap2-asado` (`8b9e1b9`) + 7/7 fondos AAA Pixar 3D (`b5fb791`)
- **Sin commitear:** nada
- **En curso:**
- **Worktrees paralelos:**
  - `C:\Users\fcapello\work\proyectos\Sabado-w2-mellis` → rama `saga/w2-cap4-mellis` (**Opus 5.5**, pendiente entrega Cap. 4)
  - `C:\Users\fcapello\work\proyectos\Sabado-w3-asado` → rama `saga/w3-cap2-asado` (**Astra 6.3**, **COMPLETADO e integrado** en `saga/w1-mapa-y-cap5`)
- **Qué se hizo:**
  - **W0 completado** (`saga/w0-base-y-sprites`, `5873926` + `0957d9e`): 40 sprites Pixar `.webp` (`<= 29.4 KB`), `arte/recortar_elenco.py`, `dist/saga/contrato.mjs`, `dist/saga/elenco.mjs` (11 personajes + canon familiar), 4 cues nuevos en `dist/audio.mjs`, `tests/saga-contrato.mjs` y `docs/DELEGACION-PROMPTS.md`.
  - **W1 + 7/7 Fondos AAA Pixar 3D completados** (`saga/w1-mapa-y-cap5`, `566b776` + `dfec00e` + `b5fb791`):
    - **7/7 escenarios Pixar 3D AAA** optimizados a `1280×720` `.webp` (`103–230 KB`): `mapa-overworld.webp`, `cap1-almacen.webp`, `cap2-parrilla.webp`, `cap3-mesa.webp`, `cap4-sillitas.webp`, `cap6-bacha.webp` y `postal-atardecer.webp` + `dist/saga/fondos.mjs`.
    - Overworld ilustrado AAA en `dist/saga/mapa.mjs` + `dist/estilo.css`, y puente limpio de Cap. 5 3D (`dist/juego.mjs`, `dist/escena.mjs`, `dist/cpu.mjs`).
  - **W3 integrado (Cap. 2 «Aplauso para el asador», Astra 6.3 + escenario AAA `cap2-parrilla.webp`):**
    - Merge limpio de `saga/w3-cap2-asado` (`dist/saga/cap2-reglas.mjs`, `dist/saga/cap2-asado.mjs`, `tests/saga-cap2.mjs`): fase fuego (10 s) + 4 cortes a punto (35 s) con Lale, Ze Lois, Cepi y Lois; conectado con el fondo Pixar AAA `cap2-parrilla.webp`.
    - Ya se puede jugar **Cap. 2 (2.5D)** y **Cap. 5 (3D)** directamente desde el Mapa Overworld AAA.
- **Pruebas reales:**
  - `node --test tests/rutas.mjs tests/saga-contrato.mjs tests/saga-mapa.mjs tests/saga-cap2.mjs` → **45/45 pasaron** (verificado abajo).
  - QA en navegador local (`http://127.0.0.1:4177`, **0 errores de consola / WebGL**) verificando Mapa Overworld AAA con Cap. 2 y Cap. 5 activos, entrada a Cap. 2 con fondo `cap2-parrilla.webp`, vuelta limpia al Mapa y compatibilidad `1280×720` y `844×390`.
- **Errores pendientes:**
  - Falta implementar/integrar `W2` (Cap. 4 Las Mellis), `W4` (Cap. 1 Compras + Cap. 3 Mesa), `W5` (Cap. 6 Platos + Postal Final) y `W6` (fotos de Mami/Luisa, Mery y Martu + QA final en celular físico).
- **Decisiones cerradas:**
  - Conservar `entrega-1` (`cd93606`) y `main` intactas como rollback limpio de V1.
  - Estética oficial: «Diorama Pixar 3D · Party Game Criollo» (7 fondos AAA `.webp` `1280×720` + sprites Pixar 3D transparentes + Cap. 5 PlayCanvas 3D).
  - Ninguna foto real en el repositorio; no publicar ni hacer push sin autorización explícita de Facundo.
- **Próxima tarea:** definir cómo cerramos `W2` (Cap. 4 Las Mellis — ver respuesta de Opus o ejecutarlo acá) y avanzar con `W4` / `W5`.
