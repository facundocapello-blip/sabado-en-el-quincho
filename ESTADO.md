# ESTADO · Sábado en el quincho

## Continuidad

- Fecha: 2026-12-18
- Herramienta: Claude Code (Opus 5.5) · pasada de game feel AAA en toda la saga
- Rama de trabajo: `saga/w1-mapa-y-cap5` (trabajo hecho en `feel/juice-aaa`, worktree `proyectos/Sabado-feel`, integrado por fast-forward)
- Publicado: https://facundocapello-blip.github.io/sabado-en-el-quincho/ (GitHub Pages público, auto-deploy desde `saga/w1-mapa-y-cap5` → `./dist/`; V1 rollback en `main` / etiqueta `entrega-1` y ChatGPT Site `https://sabado-en-el-quincho.facucape.chatgpt.site`)
- Otra versión: `/cinematicas/` es una copia de `dist/` de la rama `saga/w7-cinematicas` (las seis cinemáticas). No editarla acá
- Commit base: `c49abc8`
- Sin commitear: nada (carpeta `Capellos Game/` sin rastrear conservada intacta en la carpeta principal)
- En curso: Claude Code · rama `saga/minuto` (worktree `proyectos/Sabado-minuto`) · modo corto «El sábado en un minuto», **separado del trabajo de Antigravity por decisión de Facundo (2026-12-18)**. Diseño aprobado: `docs/superpowers/specs/2026-12-18-sabado-en-un-minuto-design.md`. Etapa 1 (las mellis) construida en `dist/minuto/` + `dist/saga/minuto/`, sin tocar archivos del juego y **sin publicar**. Pruebas: `node --test tests/*.mjs` 175/175; `node tests/minuto.cjs movil|safari|escritorio|reducido` OK en Chrome. Falta: prueba en el iPhone de Facundo (necesita su OK para publicar un link) y recién después la etapa 2 (La tele, con Martu). La parrilla, ¡A la mesa! y la foto esperan el piloto de Antigravity.
- **Qué se hizo (game feel AAA, 4 commits `d8fcd4b..c49abc8`):**
  - **`dist/saga/feel.mjs` (nuevo):** capa común de feel por tiers (`small` / `medium` / `large`): temblor por trauma² con senos y giro sobre `translate`/`rotate`/`scale` (no pisa ningún `transform`), pausa de impacto que se extiende sin reiniciarse (máx. 0,15 s) y `advance()` que **devuelve el tiempo** (el reloj de la partida queda exacto), destellos limitados a 3/s (WCAG 2.3.1) con modo tinte, vibración corta que espera el primer gesto, squash que vuelve exacto a reposo y `installPressFeel` (todos los botones se hunden y rebotan).
  - **Ajustes «Efectos» en el mapa** (botón de deslizadores junto al sonido): temblor Fuerte/Suave/Nada, destellos Normales/Suaves, vibración Sí/No (sólo si el equipo vibra), con demo en vivo; en memoria de sesión (sin persistencia). Con `prefers-reduced-motion` el temblor queda apagado.
  - **Cap. 1 y 3** (escenario común de `cap1-compras.mjs`): tiers por evento (producto nuevo medio, lista completa y mesa servida grandes, errores medios con tinte), chispas proporcionales, estrellas del resultado que entran de a una con tic y vibración; se quitó el congelado de un cuadro que saltaba.
  - **Cap. 2, 4 y 6:** sus tres temblores/pausas propios pasan a la capa común; remates con su tier (corte a punto, robo de Lois, al carbón, atajadón, carne a las mellis, tabla limpia, finales). Abanico de Cap. 2 con squash (acción repetida: casi sin cámara).
  - **Cap. 5:** sólo vibración (patada, esquive, pérdida, servida) y la fuerza de temblor respeta el ajuste (`escena.mjs`, una línea). **Ojo integración `cap5/rig-piloto`:** esa rama reemplaza el temblor por `camara.shake(n)`; al mergear, aplicar `shakeScale()` de `saga/feel.mjs` sobre la magnitud de `camara-quincho.mjs`.
  - Postal: vibra al revelarse.
- **Pruebas reales (árbol `c49abc8`):**
  - `node --test tests/*.mjs` → **158/158** (incluye `tests/saga-feel.mjs`, 12 pruebas: dos golpes a 30 ms, trauma a 0 en 1/decay, reposo exacto, 3 destellos/s, reloj exacto con `advance`).
  - `node tests/feel.cjs escritorio|movil|reducido` (Chrome real, nuevo) → **OK los tres**: cabecera sin solapes, presión que vuelve a reposo, demo de ajustes viva, Cap. 1/2/3/4/6 sin errores de consola.
  - `node tests/partida.cjs escritorio` y `movil` → **OK** (el primer intento de cada uno falló por tiempos con la PC cargada; los reintentos pasan limpios). `node tests/escena.cjs` → sin errores.
- **Errores pendientes:**
  - Probar en **celular físico real** (iOS/Android horizontal) desde la URL pública de GitHub Pages para validar tacto, audio en WebKit/Chrome móvil y 60/30 fps reales en Cap. 5 3D.
  - Sumar fotos de **Mami (Luisa), Mery y Martu** para reemplazar sus iniciales (`LU`, `ME`, `MA`) y completar 11/11 retratos Pixar.
  - Podar los 5 worktrees antiguos ya integrados cuando Facundo confirme.
- **Decisiones cerradas:**
  - Conservar `entrega-1` (`cd93606`) y `main` intactas como rollback limpio de V1.
  - Auditar y pulir **un nivel por vez** en navegador real (`1280×720` y `844×390`) antes de avanzar al siguiente, al nivel de Cap. 2.
  - Prohibido pegar sprites estáticos parados cortados detrás de muebles; todos los personajes en escena deben estar vivos y animados.
  - En Cap. 1, esquivar el carbón mojado es siempre una decisión activa (vereda/teclado/otro puesto), nunca auto-esquiva por tocar el producto.
  - Ninguna foto real ni `Capellos Game/` en el repositorio. Facundo autorizó (2026-12-16) el repo público `facundocapello-blip/sabado-en-el-quincho` y GitHub Pages continuo: **todas las IAs deben pushear cada avance verificado a `origin saga/w1-mapa-y-cap5`** para mantener el link siempre actualizado.
- **Próxima tarea:** probar el feel en celular físico real (vibración Android, temblor y destellos; ajustar tiers si algo marea o queda corto) y prueba en celular físico real sobre el link en vivo de GitHub Pages; si Facundo trae observaciones del móvil o las 3 fotos faltantes (Luisa, Mery, Martu), aplicarlas y podar los worktrees ya integrados.
