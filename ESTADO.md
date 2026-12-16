# ESTADO · Sábado en el quincho

## Continuidad

- Fecha: 2026-12-16
- Herramienta: Antigravity
- Rama de trabajo: `saga/w1-mapa-y-cap5`
- Publicado: https://sabado-en-el-quincho.facucape.chatgpt.site (privado, V1 `cd93606`, etiqueta `entrega-1`)
- Commit base: `02ea551`
- Sin commitear: nada
- En curso: nada
- **Worktrees paralelos activos (todos sincronizados sobre la base AAA `02ea551`):**
  - `C:\Users\fcapello\work\proyectos\Sabado-w2-mellis` → rama `saga/w2-cap4-mellis` (**Opus 5.5** · Cap. 4 «¡Quilombo con las mellis!»)
  - `C:\Users\fcapello\work\proyectos\Sabado-w4-cap1-cap3` → rama `saga/w4-cap1-cap3` (**Astra 6.3** · Cap. 1 Compras + Cap. 3 Poner la mesa)
  - `C:\Users\fcapello\work\proyectos\Sabado-w5-cap6-postal` → rama `saga/w5-cap6-postal` (**Opus 5.5** · Cap. 6 Platos + Postal Final descargable)
- **Qué se hizo:**
  - Facundo aprobó la dirección visual y de jugabilidad del **Vertical Slice AAA de Cap. 2** como estándar oficial de toda la saga.
  - Se creó `docs/GUIA-ARTE-AAA.md` con reglas innegociables (lienzo 16:9 bloqueado al píxel del fondo Pixar, cero objetos «estilo Paint», tarjetas-reacción del elenco, efectos aditivos + principios Disney), anclas normalizadas (`nx, ny`) medidas sobre los fondos reales y manifiesto exacto de props `.webp` para W2, W4 y W5.
  - Se sincronizó `Sabado-w2-mellis` (`--ff-only` a `02ea551`), se retiró el worktree ya integrado `Sabado-w3-asado` y se crearon `Sabado-w4-cap1-cap3` y `Sabado-w5-cap6-postal` listos para delegación paralela.
  - **Hitos previos consolidados en esta rama:** `W0` (40 sprites Pixar + contrato + elenco + audio), `W1` (Mapa Overworld AAA + puente Cap. 5 3D + 7/7 fondos Pixar AAA `.webp`), `W3` (Cap. 2 AAA con 11 props Pixar recortados y `cap2-reglas.mjs`).
- **Pruebas reales:**
  - `node --test tests/rutas.mjs tests/saga-contrato.mjs tests/saga-mapa.mjs tests/saga-cap2.mjs` → **46/46 pasaron** (`0` fallos).
  - `git worktree list` confirmó los 4 worktrees limpios y alineados en `02ea551`.
- **Errores pendientes:**
  - Generar en Nano Banana 3 y recortar con `arte/recortar_props.py` las planchas de props Pixar para `cap4/`, `cap1/`, `cap3/` y `cap6/` (mientras Opus 5.5 y Astra 6.3 implementan la lógica/UI usando los placeholders pactados).
  - Anotar y aplicar detalles finos de pulido de Cap. 2 reportados por Facundo.
  - Fotos de Mami (Luisa), Mery y Martu para completar 11/11 retratos Pixar en `W6`, y QA final en celular físico.
- **Decisiones cerradas:**
  - Conservar `entrega-1` (`cd93606`) y `main` intactas como rollback limpio de V1.
  - Dirección de Arte/Specs/Recorte/Integración/QA a cargo de Antigravity; desarrollo paralelo de capítulos AAA en Opus 5.5 (`W2` y `W5`) y Astra 6.3 (`W4`).
  - Ninguna foto real en el repositorio; no publicar ni hacer push sin autorización explícita de Facundo.
- **Próxima tarea:** lanzar a Opus 5.5 (`W2` y `W5`) y Astra 6.3 (`W4`) en sus worktrees, y en paralelo generar/recortar las planchas de props Pixar 3D en Nano Banana 3 empezando por Cap. 4.
