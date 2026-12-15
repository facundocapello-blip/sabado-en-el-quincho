# ESTADO · Sábado en el quincho

## Continuidad

- **Fecha:** 2026-12-15
- **Herramienta:** Antigravity
- **Rama de trabajo:** `saga/w1-mapa-y-cap5` (sobre `saga/w0-base-y-sprites` `0957d9e`; `main` y `entrega-1` intactas en `cd93606`)
- **Publicado:** https://sabado-en-el-quincho.facucape.chatgpt.site (privado, V1 `cd93606`, etiqueta `entrega-1`)
- **Commit base:** `dfec00e` (`feat(arte): actualizar Mapa a Overworld ilustrado AAA y sumar 5 fondos Pixar 3D WebP`)
- **Sin commitear:** nada
- **En curso:**
- **Worktrees paralelos activos (sin colisiones):**
  - `C:\Users\fcapello\work\proyectos\Sabado-w2-mellis` → rama `saga/w2-cap4-mellis` (**Opus 5.5**, Cap. 4 «¡Quilombo con las mellis!»)
  - `C:\Users\fcapello\work\proyectos\Sabado-w3-asado` → rama `saga/w3-cap2-asado` (**Astra 6.3**, Cap. 2 «Aplauso para el asador»)
- **Qué se hizo:**
  - **W0 completado** (`saga/w0-base-y-sprites`, `5873926` + `0957d9e`): 40 sprites Pixar `.webp` (`<= 29.4 KB`), `arte/recortar_elenco.py`, `dist/saga/contrato.mjs`, `dist/saga/elenco.mjs` (11 personajes + canon familiar), 4 cues nuevos en `dist/audio.mjs`, `tests/saga-contrato.mjs` y `docs/DELEGACION-PROMPTS.md`.
  - **W1 + Upgrade gráfico AAA completados** (`saga/w1-mapa-y-cap5`, `566b776` + `dfec00e`):
    - Se generaron con Nano Banana y optimizaron a `1280×720` `.webp` (`153–230 KB`) **5 escenarios Pixar 3D AAA** (`dist/saga/fondos/mapa-overworld.webp`, `cap1-almacen.webp`, `cap2-parrilla.webp`, `cap3-mesa.webp`, `cap4-sillitas.webp`) + catálogo `dist/saga/fondos.mjs`.
    - Se reconstruyó `dist/saga/mapa.mjs` + `dist/estilo.css` como **Mapa Overworld ilustrado interactivo AAA**: diorama completo 16:9 con extensión suave para pantallas ultra-wide (`844×390`), 6 pins Pixar anclados sobre cada parada (`MAP_PINS`), halo pulsante dorado en Cap. 5, luciérnagas cálidas (`prefers-reduced-motion` seguro) y modales de viñeta con banner del escenario AAA de cada capítulo.
    - Puente limpio de Cap. 5 3D (`dist/juego.mjs`, `dist/escena.mjs`, `dist/cpu.mjs`) con `mountChapter(...)`, `destroy()` sin fugas WebGL/RAF/listeners, retrato Pixar de Facu y zoom suave en «¡A comer!».
    - Se sincronizaron los 10 skills de juegos/UI/verificación hacia `C:\Users\fcapello\.claude\skills` y `C:\Users\fcapello\.codex\skills`.
- **Pruebas reales:**
  - `node --test tests/rutas.mjs tests/saga-contrato.mjs tests/saga-mapa.mjs` → **24/24 pasaron** (`9/9` V1.1 + `8/8` W0 + `7/7` W1/fondos/overworld).
  - QA en navegador local (`http://127.0.0.1:4177`, **0 errores de consola / WebGL**):
    - Escritorio `1280×720`: Overworld AAA cargado HTTP 200, 6 pins centrados sobre los 6 dioramas, modal Cap. 2 con banner `cap2-parrilla.webp` + pose de Lale, 0 invasiones en esquina inferior derecha `165×56 px` (`#map-postal` despeja por `19 px`, Pin Cap. 6 por `139 px`).
    - Móvil horizontal `844×390`: 6 pins 100% dentro del viewport, 0 superposiciones entre pins/header/footer, 0 invasiones en esquina inferior derecha `165×56 px` (`#map-postal` despeja por `19 px`, Pin Cap. 6 por `35 px`).
- **Errores pendientes:**
  - Faltan 2 fondos AAA por cuota temporal de Nano Banana local: `cap6-bacha.webp` y `postal-atardecer.webp` (prompts listos para generar en Gemini / Nano Banana 3 externo o al resetear cuota).
  - Esperando entrega de `W2` (Opus 5.5) y `W3` (Astra 6.3) para integrar junto con sus fondos AAA (`cap4-sillitas.webp` y `cap2-parrilla.webp`); luego `W4` (Cap. 1 + Cap. 3), `W5` (Cap. 6 + Postal) y `W6` (sumar fotos de Mami/Luisa, Mery y Martu + QA final en celular físico).
- **Decisiones cerradas:**
  - Conservar `entrega-1` (`cd93606`) y `main` intactas como rollback limpio de V1.
  - Estética oficial: Overworld y escenarios prerenderizados Pixar 3D AAA (`.webp` `1280×720`) + sprites Pixar 3D transparentes del elenco + Cap. 5 en PlayCanvas 3D.
  - Ninguna foto real en el repositorio; no publicar ni hacer push sin autorización explícita de Facundo.
- **Próxima tarea:** integrar los 2 fondos AAA restantes (`cap6-bacha.webp`, `postal-atardecer.webp`) cuando Facundo los genere, y/o avanzar con `W4` / merge de `W2` y `W3`.
