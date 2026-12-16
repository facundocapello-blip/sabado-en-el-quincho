# ESTADO · Sábado en el quincho

## Continuidad

- Fecha: 2026-12-16
- Herramienta: ChatGPT Astra 6.3 Ultra
- Rama de trabajo: `saga/w4-cap1-cap3`
- Publicado: https://sabado-en-el-quincho.facucape.chatgpt.site (privado, V1 `cd93606`, etiqueta `entrega-1`)
- Commit base: `95e82d3`
- Sin commitear: nada
- En curso: nada
- W4 terminado localmente sobre `02ea551`, sin push ni publicación. El mapa de esta rama ya abre Compras y Mesa por contrato. Los capítulos comparten el marco 16:9, HUD, gestión de recursos y cierre de `cap1-compras.mjs`; integrar el paquete completo.
- Cap. 1: Cepi recoge la lista entre cuatro puestos y esquiva carbón mojado. El resultado se acredita al tocar «¡Seguir!». Con carbón seco, el Cap. 2 real arranca en 42 en vez de 18 y aplica su factor de enfriamiento 0,6. Verificado en reglas con `createSession` + `createAsado` y en la tarjeta de inicio de Asado tras volver al mapa.
- Cap. 3: seis lugares y dos centros, 14 piezas. Ze Lois pregunta cada 9 s; su respuesta aumenta calma y combo. Límite de 40 s; si la mesa se completa antes, se resuelve la pregunta pendiente y se cierra sin espera artificial. `mesaLista` se registra para Cap. 4; no se probó dentro de ese capítulo porque no está en esta rama.
- Pruebas: `node --test tests/rutas.mjs tests/saga-contrato.mjs tests/saga-mapa.mjs tests/saga-cap2.mjs tests/saga-cap1-3.mjs` → 60/60, incluidos 14 casos W4 de lógica, integración, revancha, cierre manual y limpieza.
- Navegador local, entrada `dist/index.html` con reloj controlado: Chromium 1280×720, 844×390 y 667×320 (movimiento reducido). Toque emulado, arrastre y teclado; escena 16:9, botones ≥44 px, bandeja ≥54 px y esquina «Privado» libre. Compra de carbón → bonus en Asado; mesa 14/14, Ze Lois 2/2, revancha y salida. WebKit de escritorio con toque emulado y movimiento reducido: mismo recorrido a 844×390. Sin prueba física de iPhone.
- Arte: cargan los dos fondos y el elenco de W4. En esta copia no están los 7 props de Cap. 1 ni los 4 de Cap. 3: se solicitaron 11 rutas y se vieron las fichas de contingencia solo tras error de carga. Sin excepciones de juego; no confundir con ausencia de 404: también faltan los módulos Cap. 4, Cap. 6 y Postal de otras ramas.
- Próximo paso: incorporar desde Arte los 11 WebP del manifiesto sin cambiar las rutas y repetir QA visual con esos recortes y en Safari físico. No se modificaron el mapa, el Cap. 2, la V1 ni `entrega-1`.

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
