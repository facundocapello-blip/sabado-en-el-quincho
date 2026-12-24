# ESTADO · Sábado en el quincho

## Continuidad

- **24/12 · Claude Code (Opus 5.6):** portada «La mesa larga» (`dist/saga/portada.mjs`, arte en `arte/portada.py`), elegida por Facundo entre tres y publicada en las cuatro copias con su OK. Se carga desde `dist/index.html`, sin tocar el mapa; `?mapa` la saltea (lo usan las pruebas). Vuelta atrás de la principal: etiqueta `estable-20261224j`. Prueba: `node tests/portada.cjs`
- **24/12 · Claude Code (Opus 5.6):** Cap. 7 «Los crayones de Martu» (`dist/saga/cap7-dibujo.mjs`), publicado en las cuatro copias con el OK de Facundo. Vuelta atrás: etiqueta `estable-20261224i`. Las copias con cinemáticas entran al capítulo sin escena previa hasta que exista la suya. Prueba: `node tests/crayones.cjs [escritorio|movil|chico]`
- Fecha: 2026-12-17
- Herramienta: Claude Code (cinemáticas entre capítulos)
- Rama de trabajo: `saga/w7-cinematicas` (versión con cinemáticas, separada por pedido de Facundo; worktree `Sabado-w7-cinematicas`)
- Publicado: https://facundocapello-blip.github.io/sabado-en-el-quincho/ (GitHub Pages público, auto-deploy desde `saga/w1-mapa-y-cap5` → `./dist/`; V1 rollback en `main` / etiqueta `entrega-1` y ChatGPT Site `https://sabado-en-el-quincho.facucape.chatgpt.site`)
- Versión con cinemáticas: https://facundocapello-blip.github.io/sabado-en-el-quincho/cinematicas/ — Pages sirve una sola rama, así que es una **copia** de `dist/` de esta rama en la carpeta `cinematicas/` de `saga/w1-mapa-y-cap5`; no se actualiza sola
- Commit base: `213010f` (cinemáticas), solo en esta rama; el juego principal sigue sin ellas
- Sin commitear: nada (carpeta `Capellos Game/` sin rastrear conservada intacta)
- En curso: nada (ola paralela W6 100% integrada y verificada en `saga/w1-mapa-y-cap5`)
- **Worktrees en disco (todos ya integrados en `saga/w1-mapa-y-cap5`, listos para podar cuando Facundo confirme):**
  - `Sabado-w6-cap5-3d` (`saga/w6-cap5-3d-aaa`, `ad77bd4` — integrado en `11749f2`)
  - `Sabado-w6-polish-audio` (`saga/w6-polish-y-juice`, `3880e45` — integrado en `9b1a9e7`)
  - `Sabado-w2-mellis` (W2), `Sabado-w4-cap1-cap3` (W4), `Sabado-w5-cap6-postal` (W5).
- **Qué se hizo:**
  - **Seis mini-cinemáticas, una antes de cada capítulo** (guion aprobado por Facundo en `docs/GUION-CINEMATICAS.md`; la versión larga descartada queda en `docs/GUION-CINEMATICAS-LARGO.md`): 8–9 s, solo con sprites y props existentes. `dist/saga/cine-guion.mjs` tiene los datos y `evaluar(escena, t)` puro; `dist/saga/cine.mjs`, la vista; `mapa.mjs` las muestra la primera vez que se entra a cada capítulo en la sesión. Se saltean con toque, Espacio, Enter o Esc; M silencia; con movimiento reducido son cuadros fijos. Pruebas: `tests/saga-cine.mjs` y `tests/cine.cjs` en Chrome real (`escritorio`, `movil`, `reducido`).
  - **Integración unificada AAAA de toda la saga 6/6 + Mapa + Postal + Audio (`11749f2`, `9b1a9e7`):** merge limpio con 0 conflictos de las tres ramas paralelas sobre `saga/w1-mapa-y-cap5`:
    - **Cap. 5 «¡A la mesa!» 3D AAAA (`saga/w6-cap5-3d-aaa`, Opus · 4 commits `fbbf7d7..ad77bd4`):** sol bajo de atardecer horneado con sombras largas y guirnalda/brasas sin luces extra por cuadro; Facu con inclinación/peso y tabla con inercia; Lois canela con pecho blanco (acecho, galope, seguimiento visual y aviso «!») y Kichi pelo oscuro (tensión antes del gol, festejo con papelitos y aviso «!»); patada con anticipación de 0,09 s, esquive justo («¡Dejaste pagando a Lois!»), hit-stop, cámara acompañante, humo/brasas/vapor/papelitos, remate visible 1,75 s antes de la tarjeta, reloj visible, título que se retira al jugar y HUD táctil ampliado (`#pad`, `#action`); `tests/partida.cjs` y `tests/escena.cjs` actualizados para entrar desde el mapa.
    - **Cap. 6 «¿Quién lava los platos?» + Postal Final + Mapa + Audio AAAA (`saga/w6-polish-y-juice`, Astra 6.3 Ultra · 6 commits `7402022..3880e45`):** audio diferenciado por gesto (frotar, enjuagar, brillo, navegación del mapa, disparo de postal) con corte real al mutear y recuperación tras suspensión; Cap. 6 con espuma por trazo acotada al área lavable, plato sin recorte, vuelo limpio al escurridor y control táctil recuperable; Mapa con señales numeradas sobre el camino sin solapes ni corte en móvil; Postal Final revelada con cámara, globos despejados de los 11 retratos y márgenes estables al volver con foco.
    - **Cap. 4 «¡Quilombo con las mellis!» AAAA (`fcdd052`, `6d1714d`, Antigravity):** defringe en 17 sprites `.webp`, globo de Luisa en carril izquierdo sin invadir a Ema, «¡Hay que compartir!» arriba de ambas sillitas, popups acotados/escalonados, corazones sobre las cabezas, vaso sobre bandeja con halo de ventana de atajada, tangente en cuchara/tenedor, animación Disney y Kichi GPU (`--jx`, sin layout thrash).
  - **Cap. 1 (`635a9a8`, `5ca4c67`), Cap. 2 (`e6ca44e`) y Cap. 3 (`bd5c8e4`):** auditados AAA y verificados en smoke E2E tras el merge unificado sin regresiones.
- **Pruebas reales (ejecutadas sobre el árbol unificado `9b1a9e7`):**
  - `node --test tests/*.mjs` (`rutas`, `saga-cap1-3`, `saga-cap2`, `saga-cap4`, `saga-cap6`, `saga-contrato`, `saga-mapa`) → **146/146 pasaron** (`0` fallos, 5,8 s).
  - `node tests/partida.cjs escritorio` y `node tests/partida.cjs movil` en Chrome real con GPU (mapa → Cap. 5 atajo → tarjeta → revancha → mapa) → **OK escritorio y móvil sin solapes ni errores**.
  - QA E2E en Chrome real (`1280×720` y `844×390` táctil) recorriendo Mapa → Cap. 1–6 → Postal Final → **`0` errores/advertencias de consola, `0` fallos de red/404, `0` imágenes rotas**, y revisión visual de 10 capturas clave.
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
- **Próxima tarea:** Facundo prueba la versión con cinemáticas y decide si pasa al juego principal (merge de esta rama en `saga/w1-mapa-y-cap5` y borrar `cinematicas/`); después, prueba en celular físico real sobre el link en vivo de GitHub Pages; si Facundo trae observaciones del móvil o las 3 fotos faltantes (Luisa, Mery, Martu), aplicarlas y podar los worktrees ya integrados.
