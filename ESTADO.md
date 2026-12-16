# ESTADO · Sábado en el quincho

## Continuidad

- Fecha: 2026-12-16
- Herramienta: Claude Code
- Rama de trabajo: `saga/w2-cap4-mellis`
- Publicado: https://sabado-en-el-quincho.facucape.chatgpt.site (privado, V1 `cd93606`, etiqueta `entrega-1`)
- Commit base: `763896d`
- Sin commitear: nada
- En curso: nada
- **Worktrees paralelos:**
  - `C:\Users\fcapello\work\proyectos\Sabado-w2-mellis` → rama `saga/w2-cap4-mellis` (**W2 · Cap. 4 completado**, sin integrar; faltan los `.webp` de `props/cap4`)
  - `C:\Users\fcapello\work\proyectos\Sabado-w3-asado` → rama `saga/w3-cap2-asado` (**W3 completado e integrado**)
- **Qué se hizo:**
  - **W2 · Cap. 4 «¡Quilombo con las mellis!» (`763896d`):**
    - `dist/saga/cap4-reglas.mjs`: 40 s determinísticos con semilla (hambre, vaso en parábola, pelea → beso al techo, carne de Luisa, calma por melli y Humor de Kichi). `mesaLista` da más calma, menos enojo y ventanas 12 % más largas.
    - `dist/saga/cap4-mellis.mjs`: lienzo 16:9 sobre `cap4-sillitas.webp`; mellis, sillitas y objetos son sprites del DOM; el Canvas solo pinta luz, estelas, gotitas, corazones y partículas. Si falta un `.webp`, `onerror` muestra la ficha Nintendo; al agregarlo aparece solo.
    - Controles: toque/mouse, `1` Ema, `2` Valen, `Espacio` (primero frena la carne, después comparte), `M`, `Esc`.
    - Convención: `besosAlTecho` cuenta uno por cada «¡Hay que compartir!» (beso doble), máximo 3.
  - **Vertical Slice AAA · Cap. 2 «Aplauso para el asador» (`e6ca44e`):**
    - Se creó el recortador reproducible `arte/recortar_props.py` y se extrajeron **11 props Pixar 3D transparentes** (`dist/saga/props/cap2/*.webp`, `5.5–26.7 KB` c/u, sin sombras grises): `chorizo`, `vacio`, `tira` y `provoleta` en crudo y dorado a punto, más `abanico`, `pinzas` y `lois_peek`.
    - Se reescribió completamente `dist/saga/cap2-asado.mjs` sobre `cap2-parrilla.webp` en lienzo 16:9 bloqueado al pixel (**0 parrilla de Paint, 0 cuerpos flotantes**): brasas aditivas vivas sobre los carbones reales, abanico criollo animado con ráfagas de viento, 4 cortes Pixar con cross-fade crudo→dorado, volteo en arco parabólico con pinzas + squash/stretch + hit-stop (`45 ms`) + trauma micro-shake, servido volando hasta apilarse sobre la **tabla de madera real a la izquierda**, tarjetas-reacción del elenco (Lale, Ze Lois, Cepi) estilo *Overcooked/Mario Party*, Lois asomándose con `lois_peek.webp` y atajos de teclado (`1–4`, `Espacio`, `M`, `Esc`).
  - **Hitos previos consolidados en esta rama:** `W0` (40 sprites Pixar + contrato + elenco + audio), `W1` (Mapa Overworld AAA + puente Cap. 5 3D + 7/7 fondos Pixar AAA `.webp`), `W3` (`cap2-reglas.mjs` determinístico).
- **Pruebas reales:**
  - Cap. 4: `node --test tests/rutas.mjs tests/saga-contrato.mjs tests/saga-mapa.mjs tests/saga-cap2.mjs tests/saga-cap4.mjs` → **78/78 pasaron**.
  - Cap. 4 en navegador local, `1280×720` y `844×390`: intro, cucharada, vaso, pelea, beso, carne frenada y perdida, `¡CABRÓN!` y cierre; partida completa desde el Mapa hasta `¡Seguir!` (★★★). Los únicos errores de consola son los 404 de archivos todavía inexistentes (5 props de `cap4` y los módulos de Cap. 1, 3, 6 y Postal).
  - `node --test tests/rutas.mjs tests/saga-contrato.mjs tests/saga-mapa.mjs tests/saga-cap2.mjs` → **46/46 pasaron** (`0` fallos).
  - QA visual cuadro a cuadro en navegador local (`http://127.0.0.1:4177`, **0 errores de consola / pageerror**, `11/11` props HTTP 200) en `1280×720` y `844×390`: Fase 1 brasas/abanico, Fase 2 cortes sobre hierros reales, chorizo servido sobre la tabla real (`Tabla · 1/4`), Lois asomándose con `¡Tocalo!` legible y sin solapamiento, esquina «Privado» `165×56 px` despejada (`0` invasiones).
- **Errores pendientes:**
  - Cap. 4: Dirección de Arte debe agregar `sillita_madera`, `cuchara_pure`, `vaso_volando`, `tenedor_carne` y `juguete_peluche` en `dist/saga/props/cap4/`. Con la sillita real, revisar que la bandeja caiga en `ny 0.655` (constante `CHAIR` de `cap4-mellis.mjs`).
  - Cap. 4: no se probó en celular físico, ni se escuchó el audio, ni se midieron fps con la pestaña visible.
  - Kichi no tiene pose enojada (sus 5 sprites sonríen); hoy el enojo lo dan la tarjeta roja, el medidor y el grito.
  - Esperando puntuación y feedback de Facundo sobre el **Vertical Slice AAA de Cap. 2** para decidir si replicamos exactamente este estándar AAA en Cap. 4, Cap. 1, Cap. 3, Cap. 6 y Postal Final.
  - Faltan fotos de Mami (Luisa), Mery y Martu para completar 11/11 retratos Pixar en `W6`, y prueba en celular físico real.
- **Decisiones cerradas:**
  - Conservar `entrega-1` (`cd93606`) y `main` intactas como rollback limpio de V1.
  - Regla de arte AAA: cero muebles ni comida dibujados con rectángulos/elipses de Canvas sobre fondos Pixar 3D; todo prop protagonista es sprite Pixar 3D `.webp` anclado al pixel del escenario + efectos de luz/humo/chispas + animaciones Disney.
  - Ninguna foto real en el repositorio; no publicar ni hacer push sin autorización explícita de Facundo.
- **Próxima tarea:** Facundo prueba Cap. 4 desde el Mapa; Dirección de Arte agrega los 5 `.webp` de `props/cap4`; después, integrar `saga/w2-cap4-mellis` en `saga/w1-mapa-y-cap5`.
