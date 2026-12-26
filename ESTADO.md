# ESTADO · Sábado en Garincito

## Continuidad

- Fecha: 2026-12-25
- Herramienta: Claude Code (Sonnet 5.6)
- Rama de trabajo: `saga/personajes` (worktree `proyectos/Sabado-personajes`)
- Publicado en prueba: https://facundocapello-blip.github.io/sabado-en-el-quincho/prueba/ (la arma `pages.yml` de `saga/cine-astra`; para actualizarla: subir `saga/personajes` y correr `gh workflow run pages.yml --ref saga/cine-astra`). La dirección principal no cambió: falta el OK de Facundo.
- Vuelta atrás del enlace de prueba: etiqueta `estable-20261225` (`9ebcfe8`, sin los niveles 1 y 3 nuevos).
- Commit base: `57d3c9c`
- Sin commitear: nada
- En curso: nada
- Qué tiene esta versión: once personajes nuevos animados, las seis cinemáticas en video con los diálogos de Facundo (`docs/GUION-CINEMATICAS.md`; el cap. 7 no lleva), música por nivel, nivel 6 con Facu secando y rajándose, nivel 7 arreglado, y los niveles 1 y 3 nuevos (puchos de Lale y volver o quedarse; condimentos de memoria y Kichi que se los lleva).
- Pruebas (25/12): `node --test tests/*.mjs` 287/287; en Chrome `letra`, `cine-video`, `cine movil`, `musica`, `portada` y `partida movil` pasan; recorrido entero en celular emulado (844×390), de la portada a la postal, sin errores ni archivos faltantes.
- Errores pendientes: el tirón al abrir un nivel por primera vez mejoró solo en parte (`calentar.mjs`). `tests/pausa.cjs` falla a veces y `tests/feel.cjs` falla en esta PC, también sin los niveles nuevos. `tests/crayones.cjs` marca en Windows que la barra pisa la hoja del cap. 7; también pasa en `saga/w1-mapa-y-cap5`.
- Falta: que Facundo la juegue de punta a punta, iPhone y Android reales, WebKit y su OK para la dirección principal.
- Próxima tarea: corregir lo que Facundo anote al jugarla.
- Decisiones cerradas: conservar `main` y `entrega-1` como vuelta atrás de la V1; los cigarrillos los piden y los llevan solo adultos; jugar con el celular parado queda para la versión siguiente.

## Historial

> **Rama `saga/personajes` (24/12/2026), en prueba:** personajes nuevos animados cuadro por cuadro en los seis capítulos, el mapa y las cinemáticas, más el cap. 7 y la portada ya publicados. Se ve en https://facundocapello-blip.github.io/sabado-en-el-quincho/prueba/ (la arma `pages.yml` de `saga/cine-astra`); la dirección principal no cambió. Las cinemáticas pasan a video (`dist/saga/cine-video.mjs`; los videos salen de `quincho-arte/cine/`): están las seis (caps. 1 a 6; el 7 no lleva). La dibujada queda solo como respaldo si el video no carga. **25/12, 16:30, nivel 6 con la idea de Facundo:** Cepi lava y Facu seca, pero pone excusas y se raja; hay que tocarlo (o F) cuando se escapa y dejarlo cuando está secando. Orden de piezas con semilla, estrellas medidas con partidas simuladas en `tests/saga-cap6-facu.mjs`. **17:00:** sumada la música (un tema por nivel; callada mientras hablan las cinemáticas). Arreglado el nivel 7, que en esta copia no abría: le faltaban `apertura` y `cierre`. Arranque (E6): `calentar.mjs` prepara el nivel durante la tarjeta; en el cap. 1 baja la primera trabada de ~1,4 s a ~0,2 s, pero queda otra de ~1,3 s a medio segundo y en el cap. 6 no se vio mejora. Pasa solo la primera vez que se abre cada nivel y se midió en una PC con poca memoria: falta medirlo en un celular. En curso, en rama propia: niveles 1 y 3. **25/12, 15:50:** Facundo reescribió los diálogos; ya están rehechas las seis (Flow: 432 de 480 créditos) (`docs/GUION-CINEMATICAS.md`). La voz ya no se corta si el video se atrasa en un celular lento: la imagen se apura hasta alcanzarla. Pasan las 254 pruebas de lógica. **Falta:** iPhone y Android reales, WebKit y el OK de Facundo para la dirección principal. `tests/crayones.cjs` marca en Windows que la barra pisa la hoja del cap. 7; también pasa en `saga/w1-mapa-y-cap5`. Las hojas salen de `quincho-arte/v2` (`exportar.py`, `exportar5.py`, `estaticos.py`); `kichi-quieto` y `lalem-mira` quedaron con la exportación anterior, no regenerarlas sin mirar el tamaño. Los muñecos 3D del cap. 5 siguen en `?rig=b`. Si el robot toca ← cuando ya salió la tarjeta (1,3 s), falla en el cap. 4: es del robot, no del juego. Para publicar cambios de esta rama: subirla y correr `gh workflow run pages.yml --ref saga/cine-astra`.

- Fecha: 2026-12-16
- Herramienta: Antigravity (integrando ola paralela W6 con Opus y Astra 6.3 Ultra)
- Rama de trabajo: `saga/w1-mapa-y-cap5`
- Publicado: https://facundocapello-blip.github.io/sabado-en-el-quincho/ (GitHub Pages público, auto-deploy desde `saga/w1-mapa-y-cap5` → `./dist/`; V1 rollback en `main` / etiqueta `entrega-1` y ChatGPT Site `https://sabado-en-el-quincho.facucape.chatgpt.site`)
- Otra versión: `/cinematicas/` es una copia de `dist/` de la rama `saga/w7-cinematicas` (las seis cinemáticas). No editarla acá; si Facundo la aprueba, mergear esa rama y borrar la carpeta
- **23/12 · Claude Code (Opus 5.6):** corregida la carne del Cap. 2 que desaparecía al darla vuelta (`690c4a2`), también en la copia `cinematicas/` (igual que `aa273e3` de `saga/w7-cinematicas`). Vuelta atrás: `git revert` o etiqueta `estable-20261223b` (`9861fe9`). El estado general al día está en `ESTADO.md` de la rama `docs/auditoria-integral-2026-12-23`
- **26/12 · Claude Code (Opus 5.6):** el lugar se llama **Garincito** (pedido de Facundo): cambian el título, los textos, la postal y el cartel con lamparitas de la portada (`arte/portada.py`). La dirección web, el repositorio y los nombres internos quedan igual. Vuelta atrás: `git revert` de este cambio
- **24/12 · Claude Code (Opus 5.6):** E4, la misma pausa en los seis capítulos (`dist/saga/pausa.mjs`), publicada en las cuatro copias con el OK de Facundo. Vuelta atrás: etiqueta `estable-20261224g`. Prueba: `node tests/pausa.cjs [escritorio|movil|reducido]`
- **24/12 · Claude Code (Opus 5.6):** portada «La mesa larga» (`dist/saga/portada.mjs`, arte en `arte/portada.py`), elegida por Facundo entre tres y publicada en las cuatro copias con su OK. Se carga desde `dist/index.html`, sin tocar el mapa; `?mapa` la saltea (lo usan las pruebas). Vuelta atrás de la principal: etiqueta `estable-20261224j`. Prueba: `node tests/portada.cjs`
- **24/12 · Claude Code (Opus 5.6):** Cap. 7 «Los crayones de Martu» (`dist/saga/cap7-dibujo.mjs`), publicado en las cuatro copias con el OK de Facundo. Vuelta atrás: etiqueta `estable-20261224i`. Las copias con cinemáticas entran al capítulo sin escena previa hasta que exista la suya. Prueba: `node tests/crayones.cjs [escritorio|movil|chico]`
- Commit base: `9b1a9e7`
- Sin commitear: nada (carpeta `Capellos Game/` sin rastrear conservada intacta)
- En curso: nada (ola paralela W6 100% integrada y verificada en `saga/w1-mapa-y-cap5`)
- **Worktrees en disco (todos ya integrados en `saga/w1-mapa-y-cap5`, listos para podar cuando Facundo confirme):**
  - `Sabado-w6-cap5-3d` (`saga/w6-cap5-3d-aaa`, `ad77bd4` — integrado en `11749f2`)
  - `Sabado-w6-polish-audio` (`saga/w6-polish-y-juice`, `3880e45` — integrado en `9b1a9e7`)
  - `Sabado-w2-mellis` (W2), `Sabado-w4-cap1-cap3` (W4), `Sabado-w5-cap6-postal` (W5).
- **Qué se hizo:**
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
- **Próxima tarea:** prueba en celular físico real sobre el link en vivo de GitHub Pages; si Facundo trae observaciones del móvil o las 3 fotos faltantes (Luisa, Mery, Martu), aplicarlas y podar los worktrees ya integrados.
