# ESTADO · Sábado en el quincho

## Continuidad

- Fecha: 2026-12-24
- Herramienta: Claude Code (Opus 5.6) · auditoría integral, E1, E2, E3, el asador del cap. 2, la regla nueva del cap. 4 (D1) el cap. 5 sin cartel que sople (D2) y la letra, los textos y la postal (V3 y E7) publicados. **Este es el estado general al día de la saga.**
- Rama de trabajo: `docs/auditoria-integral-2026-12-23` (worktree `proyectos/Sabado-auditoria`), nacida de `docs/continuidad-2026-12-23` (`55bef07`). Solo documentación: no publica ni modifica el juego.
- Commit base de la saga integrada: `a1337df`. Rollback: etiqueta `estable-20261224h` (`18d0d9d`, saga con E4, antes de los dibujos nuevos), `estable-20261224g` (`b4223e0`, saga con V3 y E7, antes de E4), `estable-20261224f` (`ae0e561`, saga con D2, antes de V3 y E7), `estable-20261224e` (`cc63db2`, saga con D1, antes de D2), `estable-20261224d` (`8e5d44a`, saga con el asador, antes de D1), `estable-20261224c` (`551f8de`, saga con E1, E2 y E3, sin el asador), `estable-20261224b` (`61f76d9`, saga con E1 y E2, sin E3), `estable-20261224` (`d143999`, saga con E1 y sin E2), `estable-20261223b` (`9861fe9`, saga antes de E1), `estable-20261223` (`d915128`) y `main` / `entrega-1` (`cd93606`).
- Sin commitear: nada en esta rama. En la carpeta principal siguen sin rastrear `Capellos Game/` y `HANDOFF.md`: no tocarlos.
- **Auditoría de plataforma (24/12): recomendación, seguir en la web y no pasar a Godot.** Informe en `docs/auditoria-2026-12-24/INFORME.md`. Tres mejoras probadas juntas en la rama local `prueba/mejoras-20261224` (`b1377bb`, sin subir ni publicar): asador en su parrilla (cap. 2), unión de `feel/juice-aaa` y `cap5/rig-piloto`, y que apretar todo no gane (cap. 4). Facundo eligió empezar por el asador.
- **Reparto de tareas (24/12): `docs/TAREAS.md`.** Qué está hecho, qué le toca a Facundo, qué le toca a Claude y qué está frenado por una decisión.
- La saga al día está en el worktree `proyectos/Sabado-e2-estrellas` (rama local `mejora/dibujos-pausa-saga`, igual a `saga/w1-mapa-y-cap5` en `a1337df`).
- **Publicados el 24/12 con OK de Facundo: V3, E7 y los textos simples** (run `51639258758`). Ramas: `mejora/textos-saga` (`b4223e0`, con `cinematicas/` sincronizada), `mejora/textos-w7` (`62ff695`), `mejora/textos-astra` (`cdf3a74`) y `mejora/textos-rig` (`7d17ddd`). Pruebas: 177, 184, 185 y 187, todas pasan. Chrome: 18/18 en las cuatro. `tests/letra.cjs`: sin problemas en la saga a 844x390 y 932x430, y en w7 y cine-astra a 844x390. WebKit de escritorio: 18/18 en la saga. En vivo: las siete direcciones responden 200, los archivos `.mjs`, `.css` y `.html` de las cuatro copias son idénticos a los de sus ramas, y en Chrome móvil emulado la postal espera en Campaña, abre en Modo libre y no hay errores de consola. `letra.cjs` no se corrió en rig. **Falta iPhone y Android físicos.** Vuelta atrás: `git revert` de los commits en cada rama y `gh workflow run pages.yml --ref saga/cine-astra`.
- La falla de WebKit en los caps. 2 y 4 (3 partidas guardadas en vez de 4) era de `estrellas.cjs`: salía antes de que se dibujara el cuadro que guarda el resultado. Se reproduce igual en lo publicado y en lo nuevo; ahora espera ese cuadro.
- **E4 publicada (24/12), según su hilo:** la misma pausa en los capítulos; `saga/pausa.mjs`, prueba en `tests/pausa.cjs`. Commits: `18d0d9d`, `02aeafb` (w7), `032f0cb` (astra) y `ff97481` (rig). **Falta teléfono real.**
- Queda «Revancha» en `dist/juego.mjs` (cap. 5); `docs/TAREAS.md` propone «Otra vuelta» en todos.
- **Dibujos nuevos publicados el 24/12 con OK de Facundo** (run `51646621755`). Los 8 recortes de `proyectos/quincho-arte/recortes` ya están en el juego, encima de la pausa E4. Ramas: `mejora/dibujos-pausa-saga` (`a1337df`, con `cinematicas/` sincronizada), `mejora/dibujos-pausa-w7` (`9bac6e8`), `mejora/dibujos-pausa-astra` (`e876242`) y `mejora/dibujos-pausa-rig` (`2ebea0c`). Las `mejora/dibujos-*` sin «pausa» son la versión anterior a E4: no publicarlas.
  - Qué cambia: cap. 2, Lois asoma, sale corriendo o se escapa con un chorizo, y se relame en «Lois comió primero»; cap. 3, Martu ayuda detrás de la bandeja y Luisa le contesta a Ze Lois; cap. 4, Luisa se asoma con el tenedor y Mery tiene cara; cap. 5, Lois se relame si quería la carne; la postal muestra a los 11. No cambia reglas ni puntajes.
  - Falta: Luisa 3, Mery 2 y Martu 2 (Flow frenó el pedido), y que Facundo diga si reconoce a Luisa, Mery y Martu, dibujadas por descripción. Los personajes 3D de `personajes-prueba` son para `hilo-y-boton`, no para este juego.
  - Pruebas: 180, 187, 188 y 190, todas pasan. Chrome móvil emulado: 18/18 en las cuatro. WebKit de escritorio: 18/18 en la saga. `tests/letra.cjs`: sin problemas en las cuatro a 844x390 y en la saga a 932x430; encontró que la tarjeta de la postal sin foto no entraba con once personajes, y se corrigió. Pausa en móvil: los seis capítulos en la saga y en rig, con el ajuste de tecla de abajo. **Falta iPhone y Android físicos.**
  - En vivo: las siete direcciones responden 200, los 21 archivos comparados son idénticos a los de sus ramas en las cuatro copias, y el robot completó las cuatro en Chrome con 18/18. Vuelta atrás: `git revert` de los commits en cada rama y `gh workflow run pages.yml --ref saga/cine-astra`.
- **Personajes nuevos y cinemáticas en video, en el enlace de prueba (25/12).** https://facundocapello-blip.github.io/sabado-en-el-quincho/prueba/ muestra la rama `saga/personajes` (worktree `Sabado-personajes`, subida, `dc2caec`). La dirección principal no cambió: falta el OK de Facundo. Los 11 personajes rehechos según lo que pidió, con 53 animaciones de ocho cuadros; el cap. 5 usa dibujos en lugar de los muñecos 3D. Facundo rechazó las cinemáticas de recortes: van en video, hechas con Flow y revisadas cuadro por cuadro. Están las seis (caps. 1 a 6); el cap. 7 no tiene. El 25/12 Facundo reescribió los diálogos: rehechas y publicadas ahí las de los caps. 1 a 3; siguen 4, 5 y 6 con los textos anteriores hasta que salgan sus tomas. Para actualizar el enlace: subir la rama y correr `gh workflow run pages.yml --ref saga/cine-astra` (el workflow vive en esa rama, `26400e3`; vuelta atrás, `8271951`). Falta: WebKit, iPhone y Android reales. Detalle en el `ESTADO.md` de esa rama. Los originales están en `proyectos/quincho-arte` (`v2` y `cine`).
- **Cierre de esta versión, en pausa.** Rama local `saga/unificada` (worktree `Sabado-e2-estrellas`, `40bd6c7`, sin subir): junta cinemáticas, cap. 5 con rig, sensación de juego y reloj E5; 216 pruebas pasan. Queda `tests/feel.cjs` sin commitear ni correr, y el tirón del arranque (E6). Jugar con el celular parado y los cambios de niveles van en la versión siguiente.
- **Pruebas después de E4:** `estrellas.cjs` sale con ← antes de la tarjeta, porque en ese segundo Escape ya no sale (visto en el cap. 1; sin tocar). `tests/pausa.cjs` falla en el cap. 5 en esta PC, también en lo publicado: suelta la D antes del primer cuadro y el reloj no arranca. Con la tecla apretada hasta que arranca, pasa. Falta corregirla en las ramas.

### Inventario para retomar (24/12)

| Versión | Rama | Commit en GitHub | URL registrada |
|---|---|---|---|
| Saga integrada, mapa 6/6 | saga/w1-mapa-y-cap5 | a1337df | https://facundocapello-blip.github.io/sabado-en-el-quincho/ |
| Cinemáticas Opus | saga/w7-cinematicas | 9bac6e8 | https://facundocapello-blip.github.io/sabado-en-el-quincho/cinematicas/ |
| Cinemáticas Astra y workflow de publicación | saga/cine-astra | e876242 | https://facundocapello-blip.github.io/sabado-en-el-quincho/cine-astra/ |
| Cap. 5 piloto rig | cap5/rig-piloto | 2ebea0c | https://facundocapello-blip.github.io/sabado-en-el-quincho/rig-piloto/ |
| Las mellis y Lois 1.1.0 (B por defecto) | saga/mellis-lois | 87241bf | https://facundocapello-blip.github.io/sabado-en-el-quincho/mellis-lois/ |
| Asado 0.1.1 | saga/asado | 2f9776d | https://facundocapello-blip.github.io/sabado-en-el-quincho/asado/ |
| Game feel AAA (no integrado) | feel/juice-aaa | 896a430 | Sin URL propia confirmada |
| Modo minuto (no integrado) | saga/minuto | 64c551c | Sin URL propia confirmada |

### D2 publicada (24/12): el camino se elige mirando a Lois
- Regla: cada ronda Lois espera de un lado y quiere la pelota o la carne. Si es la pelota, patearla la manda al otro lado; si es la carne, ni la mira. De cada cinco rondas, dos cuida el atajo por la carne y hay una de cada una de las otras tres; nunca dos iguales seguidas. Perder no cambia la ronda.
- Cómo se lee: un globito sobre Lois y su postura (salta frente a la pelota o se agazapa siguiendo la tabla). Los avisos cuentan qué pasó y no nombran la ruta. Kichi queda igual.
- Estrellas: la vuelta por la tele es más larga, así que tiene sus tiempos: 3★ hasta 26 s y 2★ hasta 38 s. El atajo sigue en 18 y 30.

| 1000 partidas simuladas de cada tipo | Antes | Con la regla |
|---|---|---|
| Jugador medio: gana | 91 % | 83 % |
| Jugador medio: de lo que gana, atajo / tele | 86 / 14 | 62 / 38 |
| Repetir siempre el mismo plan, sin mirar: el mejor gana | 60 % | 60 % |
| Leer bien a Lois | 100 % | 100 % |

| Rama local | Commit | Publicada en | Pruebas |
|---|---|---|---|
| mejora/cap5-sin-soplar | ae0e561 (f4a1797, b8fd5b0 y la copia en `cinematicas/`) | saga/w1-mapa-y-cap5 | 170/170 |
| mejora/cap5-w7 | 8b7264c | saga/w7-cinematicas | 177/177 |
| mejora/cap5-astra | 208c732 | saga/cine-astra | 178/178 |
| mejora/cap5-rig | ce02068 | cap5/rig-piloto | 180/180 |

- Seis pruebas nuevas fallaban antes; otra cuida que ningún plan fijo pase del 65 %. En Chrome móvil emulado: 18/18 en la saga y el cap. 5 en las otras tres. En WebKit de escritorio: el cap. 5 de la saga y del rig. `leer5.cjs` gana las cuatro situaciones con la palanca real mirando solo la pantalla. `tests/partida.cjs` pasa en móvil y sin placa de video. **Falta iPhone y Android físicos.**
- **Error viejo arreglado de paso en el rig (`ce02068`):** al reiniciar, si alguien se movía en ese mismo cuadro, la escena quedaba congelada. Estaba en lo publicado de `cap5/rig-piloto`, con un margen de un cuadro. Las pruebas automáticas no lo ven; `rig-azar.cjs` sí: antes fallaba, ahora 402 partidas al azar sin fallas. Las otras tres copias no usan esos esqueletos.
- Publicada con OK de Facundo: run `51635201652` desde `208c732`. En vivo por HTTPS: las siete direcciones responden 200 y los archivos del cap. 5 son idénticos a los de sus ramas en las cuatro copias. En vivo y en Chrome: 18/18 en la saga, `leer5.cjs` gana en la saga y en el rig, y el cap. 5 completo en las otras dos. El cap. 5 de la saga también en WebKit de escritorio.
- Vuelta atrás: `git revert` de los commits en cada rama (en la saga, `ae0e561`, `b8fd5b0` y `f4a1797`) y `gh workflow run pages.yml --ref saga/cine-astra`. En el rig conviene conservar `ce02068`, que arregla la escena congelada.

### D1 publicada (24/12): apretar todo no gana el capítulo 4
- Regla: el primer toque de más se perdona. Otro dentro de 2,5 s tienta a las mellis 1,2 s: no hacen caso, Kichi se enoja y cuenta como un pedido perdido. A Luisa se la puede frenar igual y una pelea corta la risa. Se avisa en la presentación, con un cartel y en la tarjeta final. Usa los dibujos que ya había.
- **Corrige la prueba anterior:** la regla de `prueba/mejoras-20261224` castigaba un toque que la pantalla no permite («compartir» sin pelea). Con los toques reales dejaba llegar a 2★ en hasta 99 % de las partidas, según el ritmo. Esta es otra regla, medida con lo que se puede tocar.

| 200 partidas simuladas de cada tipo | Antes | Con la regla |
|---|---|---|
| Apretar todo, cada 0,1 a 1,2 s | 3★ en 100 % | 1★ en 100 % |
| Un dedo, de a un botón, cada 0,15 a 0,5 s | 3★ en 100 % | 1★ en 100 % |
| Un dedo, de a un botón, cada 0,8 s | 3★ en 100 % | 2★ en 99 % |
| Jugador medio | 3★ en 75 % | 3★ en 75 % |
| Jugador medio que toca de más cada 3 s | 3★ en 86 % | 3★ en 67 % |

| Rama local | Commit | Publicada en | Pruebas |
|---|---|---|---|
| mejora/cap4-no-aporrear | 9499997 y cc63db2 (copia en `cinematicas/`) | saga/w1-mapa-y-cap5 | 163/163 |
| mejora/cap4-w7 | bef75aa | saga/w7-cinematicas | 170/170 |
| mejora/cap4-astra | 322ec56 | saga/cine-astra | 171/171 |
| mejora/cap4-rig | 2530252 | cap5/rig-piloto | 173/173 |

- Cuatro pruebas nuevas fallaban antes y pasan ahora; otras dos cuidan lo que no tiene que cambiar. `estrellas.cjs` en Chrome móvil emulado: 18/18 en la saga y el cap. 4 en las otras tres copias; en WebKit de escritorio, el cap. 4 de la saga. Aporrear con los botones reales dio 1★ en Chrome y en WebKit. **Falta iPhone y Android físicos.**
- Publicada con OK de Facundo: run `51622390017` desde `322ec56`. En vivo por HTTPS: las siete direcciones responden 200 y `cap4-reglas.mjs` y `cap4-mellis.mjs` son idénticos a los de sus ramas en las cuatro copias. `estrellas.cjs` en vivo: 18/18 en la saga y el cap. 4 en las otras tres, en Chrome; el cap. 4 de la saga también en WebKit de escritorio.
- En WebKit la prueba falló primero por tiempo. Medido contra la versión anterior: las dos tardan 28 cuadros en mostrar la tarjeta, y en esta PC ese motor hace 3 a 9 por segundo. No es de D1; es el reloj lento de E5. La prueba ahora le espera hasta 40 s.
- Vuelta atrás: `git revert` del commit en cada rama (en la saga, `cc63db2` y `9499997`) y `gh workflow run pages.yml --ref saga/cine-astra`.

### Asador en su parrilla publicado (24/12)
- Qué cambia: en el cap. 2 el asador está atrás de la mesada. Mira, da vuelta la carne, prueba, festeja lo que sale a punto, se asusta cuando Lois roba o algo humea, y llama a la mesa si ganó. Solo lee los eventos: no cambia reglas, puntajes ni toques. Módulo nuevo `dist/saga/cap2-asador.mjs`; 15 dibujos (267 KB) achicados de `asado/arte/personajes/ale` (`saga/asado`).
- En el cap. 2 toda la cara de Lale es la del asador (presentación, tarjetita y resultado). El resto de la saga sigue con los dibujos anteriores de `personajes/lale/`. **Decidido por Facundo: se llama Lale.**

| Rama local | Commit | Publicada en | Pruebas |
|---|---|---|---|
| mejora/asador-cap2 | 9945a85 y 8e5d44a (copia en `cinematicas/`) | saga/w1-mapa-y-cap5 | 157/157 |
| mejora/asador-w7 | c7985d7 | saga/w7-cinematicas | 164/164 |
| mejora/asador-astra | b2cf43c | saga/cine-astra | 165/165 |
| mejora/asador-rig | ea909ab | cap5/rig-piloto | 167/167 |

- Cinco pruebas nuevas y una cambiada fallaban antes y pasan ahora. `estrellas.cjs` en Chrome móvil emulado: 18/18 en la saga, y el cap. 2 en las otras tres copias; en WebKit de escritorio, el cap. 2 de la saga. Fluidez del cap. 2 en Chrome a 844×390: 59,9 cuadros antes, 58,4 con el asador. **Falta iPhone y Android físicos.**
- Publicado con OK de Facundo: run `51611635266` desde `b2cf43c`. En vivo por HTTPS: las siete direcciones responden 200 y los 17 archivos del asador son idénticos a los de sus ramas en las cuatro copias. `estrellas.cjs` en vivo: 18/18 en la saga y el cap. 2 en las otras tres, en Chrome; el cap. 2 de la saga también en WebKit de escritorio.
- Vuelta atrás: `git revert` del commit en cada rama (en la saga, `8e5d44a` y `9945a85`) y `gh workflow run pages.yml --ref saga/cine-astra`.

### E3 publicada (24/12): salida al perder el capítulo 5
- Qué cambia: la tarjeta de derrota suma «Volver al mapa» como botón secundario; «Revancha» sigue siendo el principal. Perder no suma ni borra estrellas.

| Rama local | Commit | Publicada en | Pruebas |
|---|---|---|---|
| fix/e3-salida-cap5 | 0daf284 y 551f8de (copia en `cinematicas/`) | saga/w1-mapa-y-cap5 | 152/152 |
| fix/e3-salida-w7 | cf94bd6 | saga/w7-cinematicas | 159/159 |
| fix/e3-salida-astra | 2b57b94 | saga/cine-astra | 160/160 |
| fix/e3-salida-rig | 5db3cbb | cap5/rig-piloto | 162/162 |

- `tests/partida.cjs` ahora empieza perdiendo de verdad contra Lois: falla antes del cambio y pasa después, en Chrome móvil emulado en las cuatro ramas y en escritorio en la saga. `estrellas.cjs` sale del cap. 5 por el botón nuevo y conserva las 3★ en las cuatro copias, y en WebKit de escritorio en la saga. **Falta iPhone y Android físicos.**
- Publicada con OK de Facundo: run `51504442961` desde `2b57b94`. En vivo por HTTPS: las siete direcciones responden 200 y `juego.mjs` y `estilo.css` son idénticos a los de sus ramas en las cuatro copias. `estrellas.cjs` en vivo da 18/18 en las cuatro, saliendo del cap. 5 por «Volver al mapa», sin errores de consola.
- Vuelta atrás: `git revert` del commit en cada rama (en la saga, `551f8de` y `0daf284`) y `gh workflow run pages.yml --ref saga/cine-astra`.

### E2 publicada (24/12): las estrellas se guardan al terminar la ronda
- Qué cambia: cada capítulo avisa con `onResult` apenas termina la ronda y «¡Seguir!» solo vuelve al mapa. Una revancha peor no baja las estrellas, la medalla ni el bonus para el capítulo siguiente. En el cap. 5 perder no cuenta como partida, igual que antes.

| Rama local | Commit | Publicada en | Pruebas |
|---|---|---|---|
| fix/e2-estrellas-al-terminar | 2f3c278 y 61f76d9 (copia en `cinematicas/`) | saga/w1-mapa-y-cap5 | 152/152 |
| fix/e2-estrellas-w7 | 2d617af | saga/w7-cinematicas | 159/159 |
| fix/e2-estrellas-astra | bddea36 | saga/cine-astra | 160/160 |
| fix/e2-estrellas-rig | 3b8d742 | cap5/rig-piloto | 162/162 |

- Las pruebas nuevas fallaban antes del cambio (7 fallas). En navegador, `navegador/estrellas.cjs` juega los seis capítulos con un robot de reloj acelerado y toca los botones de verdad: gana 3★, pide revancha, pierde y sale. Con E2 da 18/18 y una partida por ronda en saga (Chrome y WebKit de escritorio), Cinemáticas, Astra y piloto, sin errores de consola. Sin E2 falla en los seis. El cap. 5 además se jugó entero con `tests/partida.cjs` en escritorio y móvil emulado. **Falta iPhone y Android físicos.**
- Publicada con OK de Facundo: run `51499999314` desde `bddea36`. En vivo por HTTPS: las siete direcciones responden 200 y los 28 archivos cambiados (7 por versión) son idénticos a los de sus ramas. `node estrellas.cjs <saga|opus|astra|rig> chrome vivo` da 18/18 en las cuatro, sin errores de consola. En vivo se mira solo el mapa; la cuenta de una partida por ronda se comprobó en local.
- Vuelta atrás: `git revert` del commit en cada rama (en la saga, `61f76d9` y `2f3c278`) y `gh workflow run pages.yml --ref saga/cine-astra`. La saga anterior es la etiqueta `estable-20261224`.
- `feel/juice-aaa` y `saga/minuto` no tienen E2 ni E3.
- Visto de paso, sin tocar: en los caps. 2, 4 y 6 la tarjeta final tapa el botón de volver; en el celular se sale con «¡Seguir!» o pidiendo otra vuelta. Es parte de E4.

### E1 publicada (23/12): la carne del capítulo 2 ya no desaparece al darla vuelta
- Commits: `690c4a2` y `d143999` (saga y su copia `cinematicas/`), `aa273e3` (w7), `bb60c5c` (cine-astra), `d184137` (rig-piloto). Desplegado por el run `51491154559` desde `bb60c5c`.
- Pruebas antes de subir: saga 148/148, w7 155/155, cine-astra 156/156, rig-piloto 158/158.
- En vivo por HTTPS: las siete direcciones (las seis y `/dist/`) responden 200 y las cuatro copias publicadas de `cap2-reglas.mjs` son la corregida. Parrilla jugada en Chrome con toque emulado en `/dist/`, `/cinematicas/`, `/cine-astra/` y `/rig-piloto/`: 0 cuadros sin dibujar en los cuatro cortes dados vuelta y 0 errores de consola. La provoleta tuvo pocos cuadros de muestra (5 a 10).
- Antes del arreglo faltaba en 1.105 de 1.109 cuadros. WebKit de escritorio se probó en local. **Falta iPhone y Android físicos.**
- Vuelta atrás: `git revert` del commit en cada rama (en la saga, `d143999` y `690c4a2`) y `gh workflow run pages.yml --ref saga/cine-astra`.
- `feel/juice-aaa` y `saga/minuto` (sin publicar) **todavía no tienen la corrección**: `git cherry-pick -x 690c4a2` entra sin choques (probado en copias: 160 y 177 pruebas pasan).
- Detalle menor sin tocar: si Lois roba un corte ya dado vuelta, se lo ve crudo mientras se va (`cap2-asado.mjs:1314`).

### Auditoría integral (23/12)
- Documentos en `docs/auditoria-2026-12-23/`: `AUDITORIA-INTEGRAL.md`, `AUDITORIA-PERSONAJES-ANIMACIONES.md`, `PLAN-DE-CORRECCION.md` e `INFORME.html` (navegable, un solo archivo).
- Se comprobó archivo por archivo que las seis direcciones publicadas coinciden con sus ramas.
- Pruebas corridas: saga 146/146, cine-astra 154/154, rig-piloto 156/156, feel 158/158, minuto 175/175, mellis-lois 21/21.
- Jugados los seis capítulos en Chrome con toque emulado, 0 errores de consola. WebKit de escritorio carga todo. **Sin probar: iPhone y Android físicos.**
- Scripts para repetir las pruebas en navegador: `docs/auditoria-2026-12-23/navegador/` (`node carne.cjs '[["saga","chrome",false,true]]'` juega la parrilla en vivo). Correr de a dos: la PC tiene poca memoria libre.
- Hallazgos críticos: en el cap. 2 la carne desaparecía al darla vuelta (**corregido y publicado, E1**), las estrellas se pierden si no se toca «¡Seguir!» (**corregido y publicado, E2**), y aporrear gana el cap. 4.
- `feel/juice-aaa` y `saga/minuto` no están integradas, aunque el `ESTADO.md` de feel diga lo contrario.
- Prueba de fusión sin tocar ramas: solo chocan `ESTADO.md` y, entre rig-piloto y feel, `dist/escena.mjs`.
- El workflow de Pages vive en `saga/cine-astra`: `gh workflow run pages.yml --ref saga/cine-astra` y comprobar el despliegue.

### Próximos pasos (orden)
1. Prueba familiar del 24/12 y pasada en el iPhone, con el protocolo del informe.
2. Después de la prueba familiar: D1 (que aporrear no gane el cap. 4) y D2 (que el cap. 5 no sople la respuesta), según el orden del plan y con OK de Facundo.
3. Decisiones de Facundo: cinemáticas Opus o Astra, Lois macho o hembra, y las figuras de Luisa, Mery y Martu.
4. No eliminar ramas, worktrees ni versiones. No incluir fotografías reales ni archivos privados.

## Continuidad anterior (16/12/2026)

- Fecha: 2026-12-16
- Herramienta: Antigravity (integrando ola paralela W6 con Opus y Astra 6.3 Ultra)
- Rama de trabajo: `saga/w1-mapa-y-cap5`
- Publicado: https://facundocapello-blip.github.io/sabado-en-el-quincho/ (GitHub Pages público, auto-deploy desde `saga/w1-mapa-y-cap5` → `./dist/`; V1 rollback en `main` / etiqueta `entrega-1` y ChatGPT Site `https://sabado-en-el-quincho.facucape.chatgpt.site`)
- Otra versión: `/cinematicas/` es una copia de `dist/` de la rama `saga/w7-cinematicas` (las seis cinemáticas). No editarla acá; si Facundo la aprueba, mergear esa rama y borrar la carpeta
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
