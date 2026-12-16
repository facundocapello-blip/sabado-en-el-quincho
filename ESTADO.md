# ESTADO · Sábado en el quincho

## Continuidad

- Fecha: 2026-12-16
- Herramienta: Antigravity
- Rama de trabajo: `saga/w1-mapa-y-cap5`
- Publicado: https://sabado-en-el-quincho.facucape.chatgpt.site (privado, V1 `cd93606`, etiqueta `entrega-1`)
- Commit base: `bd5c8e4`
- Sin commitear: nada
- En curso: nada
- **Worktrees paralelos en disco:**
  - `C:\Users\fcapello\work\proyectos\Sabado-w6-polish-audio` → rama `saga/w6-polish-y-juice` (pendiente de correr si se usa Opus 5.5)
  - `C:\Users\fcapello\work\proyectos\Sabado-w6-cap5-3d` → rama `saga/w6-cap5-3d-aaa` (pendiente de correr si se usa Astra 6.3)
  - Worktrees ya integrados y listos para podar al cierre: `Sabado-w2-mellis` (W2), `Sabado-w4-cap1-cap3` (W4), `Sabado-w5-cap6-postal` (W5).
- **Qué se hizo:**
  - **Campaña completa 6/6 + Postal Final integrada en `saga/w1-mapa-y-cap5`** con 60 props y cuadros animados Pixar `.webp` y 7/7 fondos Pixar AAA.
  - **Auditoría visual AAA nivel por nivel en Chrome real (`1280×720` y `844×390`, `0` console errors):**
    - **Cap. 1 «¡Falta el carbón!» (`91f5881`):** Cepi proporcionado en sus 8 frames (`aspect-ratio: .92`, pies anclados al adoquín), respiración Disney + orientación hacia el producto, corrida atada a distancia real con polvareda, sin círculos punteados wireframe, diana reactiva (verde `✓` al alinear / roja `¡CORRETE!` en peligro), sombra radial dinámica sobre los adoquines, tocar carbón mojado ahora esquiva en vez de atraer, y `0` solapes entre callout y toast en `844×390`.
    - **Cap. 2 «Aplauso para el asador» (`e6ca44e`):** aprobado por Facundo como vara visual AAA de referencia.
    - **Cap. 3 «Poner la mesa» (`bd5c8e4`):** Ze Lois vivo y animado en escena junto a la cabecera derecha (`pose1..4` con halo gris bajo zapatos limpiado, respira, señala, alterna poses al preguntar `"¿Comiste, Luisa?"` y salta con corazones al responder), platos/fuentes más grandes (`10.4%`/`9.6%`) con sombra de contacto y vasos de fila delantera desplazados sin pisar la ensaladera, bug de texto `"Vaso"` tapado en la bandeja corregido, sin tildes verdes fijos ensuciando el mantel, y `0` solapes en `844×390` (`97 px` libres en esquina Privado).
  - **Reconstrucción AAA previa de Cap. 4 (`2d2d111`):** Ema y Valen con 6 cuadros Pixar sentadas en sillita + Kichi en 3 humores (`calmo`, `fruncido`, `cabron`) — listo para ser el próximo capítulo auditado en vivo.
- **Pruebas reales:**
  - `node --test tests/rutas.mjs tests/saga-contrato.mjs tests/saga-mapa.mjs tests/saga-cap1-3.mjs tests/saga-cap2.mjs tests/saga-cap4.mjs tests/saga-cap6.mjs` → **132/132 pasaron** (`0` fallos).
- **Errores pendientes:**
  - Auditar visualmente uno por uno en navegador (`1280×720` y `844×390`): **Cap. 4 (Mellis)** → **Cap. 5 (3D)** → **Cap. 6 (Platos) + Postal + Mapa**.
  - Cruzar el reporte externo de solo lectura de Astra 6.3 sobre Cap. 1 cuando Facundo lo comparta.
  - Sumar fotos de Mami (Luisa), Mery y Martu para completar 11/11 retratos Pixar, retirar worktrees antiguos y probar en celular físico real.
- **Decisiones cerradas:**
  - Conservar `entrega-1` (`cd93606`) y `main` intactas como rollback limpio de V1.
  - Auditar y pulir **un nivel por vez** en navegador real (`1280×720` y `844×390`) antes de avanzar al siguiente, al nivel de Cap. 2.
  - Prohibido pegar sprites estáticos parados cortados detrás de muebles; todos los personajes en escena deben estar vivos y animados.
  - Ninguna foto real en el repositorio; no publicar ni hacer push sin autorización explícita de Facundo.
- **Próxima tarea:** iniciar la auditoría exhaustiva en navegador (`1280×720` y `844×390`) de **Capítulo 4 («¡Quilombo con las mellis!»)** (y aplicar cualquier ajuste puntual del reporte de Astra sobre Cap. 1 si Facundo lo trae).
