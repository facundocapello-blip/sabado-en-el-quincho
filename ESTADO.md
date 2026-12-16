# ESTADO · Sábado en el quincho

## Continuidad

- Fecha: 2026-12-16
- Herramienta: Claude Code
- Rama de trabajo: `saga/w5-cap6-postal`
- Publicado: https://sabado-en-el-quincho.facucape.chatgpt.site (privado, V1 `cd93606`, etiqueta `entrega-1`)
- Commit base: `26468af`
- Sin commitear: nada
- En curso: nada
- **Worktrees paralelos:**
  - `C:\Users\fcapello\work\proyectos\Sabado-w2-mellis` → rama `saga/w2-cap4-mellis` (pendiente para Cap. 4 con estándar AAA)
  - `C:\Users\fcapello\work\proyectos\Sabado-w4-cap1-cap3` → rama `saga/w4-cap1-cap3` (Cap. 1 y Cap. 3)
  - `C:\Users\fcapello\work\proyectos\Sabado-w5-cap6-postal` → rama `saga/w5-cap6-postal` (W5 terminado, sin integrar a W1)
- **Qué se hizo:**
  - **W5 · Cap. 6 «¿Quién lava los platos?» (`cf7b0de`, `7434248`, `b386cb5`):**
    - `dist/saga/cap6-reglas.mjs`: lógica pura. Cada pieza tiene una grilla de mugre de 24×24; la esponja limpia solo donde pasa y en movimiento. Cinco piezas en orden, 40 s, y la tabla del asado pide el doble de esponja.
    - `dist/saga/cap6-platos.mjs`: esa misma grilla es la máscara entre lámina sucia y limpia, así que lo que se ve borrado es lo que puntúa. Burbujas iridiscentes, chorro desde la boca real de la canilla, vuelo al escurridor, tarjetas de Cepi, Facu, Lale y Ze Lois, teclado (`Espacio` frota, `Enter` enjuaga, `M`, `Esc`).
  - **W5 · Postal Final (`26468af`):** `dist/saga/postal.mjs`. La postal en pantalla es el mismo canvas 1280×720 que se descarga como `sabado-en-el-quincho-postal.png`, sin conexión. Salen los 11: 8 retratos Pixar, y Luisa, Mery y Martu con sus iniciales hasta tener lámina.
  - **Vertical Slice AAA · Cap. 2 «Aplauso para el asador» (`e6ca44e`):**
    - Se creó el recortador reproducible `arte/recortar_props.py` y se extrajeron **11 props Pixar 3D transparentes** (`dist/saga/props/cap2/*.webp`, `5.5–26.7 KB` c/u, sin sombras grises): `chorizo`, `vacio`, `tira` y `provoleta` en crudo y dorado a punto, más `abanico`, `pinzas` y `lois_peek`.
    - Se reescribió completamente `dist/saga/cap2-asado.mjs` sobre `cap2-parrilla.webp` en lienzo 16:9 bloqueado al pixel (**0 parrilla de Paint, 0 cuerpos flotantes**): brasas aditivas vivas sobre los carbones reales, abanico criollo animado con ráfagas de viento, 4 cortes Pixar con cross-fade crudo→dorado, volteo en arco parabólico con pinzas + squash/stretch + hit-stop (`45 ms`) + trauma micro-shake, servido volando hasta apilarse sobre la **tabla de madera real a la izquierda**, tarjetas-reacción del elenco (Lale, Ze Lois, Cepi) estilo *Overcooked/Mario Party*, Lois asomándose con `lois_peek.webp` y atajos de teclado (`1–4`, `Espacio`, `M`, `Esc`).
  - **Hitos previos consolidados en esta rama:** `W0` (40 sprites Pixar + contrato + elenco + audio), `W1` (Mapa Overworld AAA + puente Cap. 5 3D + 7/7 fondos Pixar AAA `.webp`), `W3` (`cap2-reglas.mjs` determinístico).
- **Pruebas reales:**
  - W5: `node --test tests/rutas.mjs tests/saga-contrato.mjs tests/saga-mapa.mjs tests/saga-cap2.mjs tests/saga-cap6.mjs` → **86/86 pasaron** (40 nuevas).
  - W5: partida completa de Cap. 6 en Chromium a `1280×720` y `844×390`, desde el mapa y hasta volver con `★★★`; también con movimiento reducido y con láminas `.webp` de prueba. Postal descargada con la red cortada: PNG de 1280×720. Al salir, memoria, nodos y listeners vuelven siempre al mismo valor.
  - `node --test tests/rutas.mjs tests/saga-contrato.mjs tests/saga-mapa.mjs tests/saga-cap2.mjs` → **46/46 pasaron** (`0` fallos).
  - QA visual cuadro a cuadro en navegador local (`http://127.0.0.1:4177`, **0 errores de consola / pageerror**, `11/11` props HTTP 200) en `1280×720` y `844×390`: Fase 1 brasas/abanico, Fase 2 cortes sobre hierros reales, chorizo servido sobre la tabla real (`Tabla · 1/4`), Lois asomándose con `¡Tocalo!` legible y sin solapamiento, esquina «Privado» `165×56 px` despejada (`0` invasiones).
- **Errores pendientes:**
  - Faltan las 9 láminas de `dist/saga/props/cap6/`: `plato_sucio`, `plato_limpio`, `fuente_sucia`, `fuente_limpia`, `tabla_sucia`, `tabla_limpia`, `vaso_sucio`, `vaso_limpio`, `esponja_espuma`. Hasta entonces Cap. 6 se juega con fichas y la consola muestra un 404 por cada una. Cada par sucio/limpio tiene que venir con el mismo encuadre y tamaño, porque se superponen.
  - Cap. 6 y la Postal no se probaron en un celular físico ni con sonido escuchado por una persona.
  - Esperando puntuación y feedback de Facundo sobre el **Vertical Slice AAA de Cap. 2** para decidir si replicamos exactamente este estándar AAA en Cap. 4, Cap. 1, Cap. 3, Cap. 6 y Postal Final.
  - Faltan fotos de Mami (Luisa), Mery y Martu para completar 11/11 retratos Pixar en `W6`, y prueba en celular físico real.
- **Decisiones cerradas:**
  - Conservar `entrega-1` (`cd93606`) y `main` intactas como rollback limpio de V1.
  - Regla de arte AAA: cero muebles ni comida dibujados con rectángulos/elipses de Canvas sobre fondos Pixar 3D; todo prop protagonista es sprite Pixar 3D `.webp` anclado al pixel del escenario + efectos de luz/humo/chispas + animaciones Disney.
  - Ninguna foto real en el repositorio; no publicar ni hacer push sin autorización explícita de Facundo.
- **Próxima tarea:** Facundo juega Cap. 6 y mira la Postal en esta rama; Dirección de Arte entrega las 9 láminas de `props/cap6/`; después, integrar `saga/w5-cap6-postal` en `saga/w1-mapa-y-cap5` (esa rama ya tiene un commit propio en `ESTADO.md`, puede haber conflicto ahí).
