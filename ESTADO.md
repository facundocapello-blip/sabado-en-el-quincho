# ESTADO · Sábado en el quincho

## Continuidad

- Fecha: 2026-12-16
- Herramienta: ChatGPT Astra 6.3 Ultra
- Rama de trabajo: `saga/w4-cap1-cap3`
- Publicado: https://sabado-en-el-quincho.facucape.chatgpt.site (privado, V1 `cd93606`, etiqueta `entrega-1`)
- Commit base: `02ea551`
- Sin commitear: nada
- En curso: W4 · Compras y Mesa, en saga/w4-cap1-cap3 (ChatGPT Astra 6.3 Ultra)

## Historial anterior · W1

- **Worktrees paralelos:**
  - `C:\Users\fcapello\work\proyectos\Sabado-w2-mellis` → rama `saga/w2-cap4-mellis` (pendiente para Cap. 4 con estándar AAA)
  - `C:\Users\fcapello\work\proyectos\Sabado-w3-asado` → rama `saga/w3-cap2-asado` (**W3 completado e integrado**)
- **Qué se hizo:**
  - **Vertical Slice AAA · Cap. 2 «Aplauso para el asador» (`e6ca44e`):**
    - Se creó el recortador reproducible `arte/recortar_props.py` y se extrajeron **11 props Pixar 3D transparentes** (`dist/saga/props/cap2/*.webp`, `5.5–26.7 KB` c/u, sin sombras grises): `chorizo`, `vacio`, `tira` y `provoleta` en crudo y dorado a punto, más `abanico`, `pinzas` y `lois_peek`.
    - Se reescribió completamente `dist/saga/cap2-asado.mjs` sobre `cap2-parrilla.webp` en lienzo 16:9 bloqueado al pixel (**0 parrilla de Paint, 0 cuerpos flotantes**): brasas aditivas vivas sobre los carbones reales, abanico criollo animado con ráfagas de viento, 4 cortes Pixar con cross-fade crudo→dorado, volteo en arco parabólico con pinzas + squash/stretch + hit-stop (`45 ms`) + trauma micro-shake, servido volando hasta apilarse sobre la **tabla de madera real a la izquierda**, tarjetas-reacción del elenco (Lale, Ze Lois, Cepi) estilo *Overcooked/Mario Party*, Lois asomándose con `lois_peek.webp` y atajos de teclado (`1–4`, `Espacio`, `M`, `Esc`).
  - **Hitos previos consolidados en esta rama:** `W0` (40 sprites Pixar + contrato + elenco + audio), `W1` (Mapa Overworld AAA + puente Cap. 5 3D + 7/7 fondos Pixar AAA `.webp`), `W3` (`cap2-reglas.mjs` determinístico).
- **Pruebas reales:**
  - `node --test tests/rutas.mjs tests/saga-contrato.mjs tests/saga-mapa.mjs tests/saga-cap2.mjs` → **46/46 pasaron** (`0` fallos).
  - QA visual cuadro a cuadro en navegador local (`http://127.0.0.1:4177`, **0 errores de consola / pageerror**, `11/11` props HTTP 200) en `1280×720` y `844×390`: Fase 1 brasas/abanico, Fase 2 cortes sobre hierros reales, chorizo servido sobre la tabla real (`Tabla · 1/4`), Lois asomándose con `¡Tocalo!` legible y sin solapamiento, esquina «Privado» `165×56 px` despejada (`0` invasiones).
- **Errores pendientes:**
  - Esperando puntuación y feedback de Facundo sobre el **Vertical Slice AAA de Cap. 2** para decidir si replicamos exactamente este estándar AAA en Cap. 4, Cap. 1, Cap. 3, Cap. 6 y Postal Final.
  - Faltan fotos de Mami (Luisa), Mery y Martu para completar 11/11 retratos Pixar en `W6`, y prueba en celular físico real.
- **Decisiones cerradas:**
  - Conservar `entrega-1` (`cd93606`) y `main` intactas como rollback limpio de V1.
  - Regla de arte AAA: cero muebles ni comida dibujados con rectángulos/elipses de Canvas sobre fondos Pixar 3D; todo prop protagonista es sprite Pixar 3D `.webp` anclado al pixel del escenario + efectos de luz/humo/chispas + animaciones Disney.
  - Ninguna foto real en el repositorio; no publicar ni hacer push sin autorización explícita de Facundo.
- **Próxima tarea:** evaluación de Cap. 2 AAA por Facundo en `http://127.0.0.1:4177/`; tras su visto bueno, documentar el estándar AAA y aplicarlo a Cap. 4 (Las Mellis) y el resto de capítulos.
