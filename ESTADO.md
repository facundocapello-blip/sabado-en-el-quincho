# ESTADO · Sábado en el quincho

## Continuidad

- **Fecha:** 2026-12-15
- **Herramienta:** Antigravity
- **Rama de trabajo:** `saga/w0-base-y-sprites` (creada desde `piloto/avatar-facu` `78581a1`; `main` y `entrega-1` intactas en `cd93606`)
- **Publicado:** https://sabado-en-el-quincho.facucape.chatgpt.site (privado, V1 `cd93606`, etiqueta `entrega-1`)
- **Commit base:** `5873926` (`feat(saga): agregar contrato, elenco con canon familiar, cues de audio y tests W0`)
- **Sin commitear:** nada
- **En curso:**
- **Qué se hizo:**
  - **W0 completado** en `saga/w0-base-y-sprites`:
    - Se creó el script reproducible `arte/recortar_elenco.py` (modelo de fondo de estudio fila por fila + separación cromática `B-R` para proteger remeras blancas de Ze Lois y Cepi) y se recortaron **40 sprites `.webp` transparentes** (`pose1..4.webp` + `retrato.webp` para Ze Lois, Facu, Kichi, Cepi, Lale, Ema, Valen y Lois; tamaño máximo `29.4 KB`, auditados visualmente sobre `#153d34` y `#fff4d2`, `626c3f0`).
    - Se creó `dist/saga/contrato.mjs` (firma `mountChapter`, `CHAPTERS`, `createSession()` en memoria, `runChapterMount()`, `loadChapterModule()` con carga dinámica tolerante a ramas paralelas, `SAFE_HUD_MARGINS`, `normalizeResult()`, `computeStars()`).
    - Se creó `dist/saga/elenco.mjs` con los 11 personajes, fallbacks SVG limpios para los 3 pendientes (`mami`, `mery`, `martu`) y el canon familiar real validado por Facundo (Ze Lois: *«¿Comiste, Luisa? ¿Comiste, Luisa?»*, Lale asador, Cepi compras/logística, Kichi cabrón porque Luisa les da carne a las mellis, Ema y Valen imposibles de tener quietas y beso mirando al techo al escuchar *«¡Hay que compartir!»*).
    - Se amplió `dist/audio.mjs` con 4 cues procedurales de saga (`sizzle`, `splash`, `kiss`, `fanfare`) y guarda segura para Node sin romper compatibilidad V1.1.
    - Se agregaron pruebas automatizadas en `tests/saga-contrato.mjs`, se actualizó `docs/PLAN-OPERACION-ASADO.md` con el canon y resguardos técnicos, y se creó `docs/DELEGACION-PROMPTS.md` con prompts listos para `W1..W5`.
- **Pruebas reales:**
  - `python arte/recortar_elenco.py` → `40` sprites `.webp` generados en `10 s`, máximo `29.4 KB`, revisión visual completa sin huecos en remeras blancas ni restos de fondo.
  - `node --test tests/rutas.mjs tests/saga-contrato.mjs` → **17/17 pasaron** (`9/9` V1.1 + `8/8` contrato/elenco/sprites/audio, `330 ms`).
- **Errores pendientes:**
  - Faltan fotos de Mami (Luisa), Mery y Martu para completar 11/11 sprites Pixar en `W6` (no bloquea `W1..W5`; tienen fallback SVG limpio).
  - Falta prueba en celular físico real y conectar remoto GitHub si se delega a agentes en la nube (actualmente `origin` apunta al bundle en `Downloads`).
- **Decisiones cerradas:**
  - Conservar `entrega-1` (`cd93606`) y `main` intactas como rollback limpio de V1.
  - Estética oficial de la saga: cabezones Pixar 3D prerenderizados (`.webp` transparentes) para 2D/2.5D/HUD/diálogos + nivel 3D PlayCanvas actual como Cap. 5.
  - Carga dinámica en `mapa.mjs` para garantizar 0 colisiones entre `W1..W5`; `destroy()` limpio en cada capítulo.
  - Ninguna foto real de la familia se guarda en el repositorio; no publicar ni hacer push sin autorización explícita de Facundo.
- **Próxima tarea:** lanzar en paralelo desde `saga/w0-base-y-sprites` los paquetes **W1 (`saga/w1-mapa-y-cap5`)**, **W2 (`saga/w2-cap4-mellis`)** y **W3 (`saga/w3-cap2-asado`)** usando los prompts de `docs/DELEGACION-PROMPTS.md`.
