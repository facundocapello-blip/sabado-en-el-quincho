# ESTADO · Sábado en el quincho

## Continuidad

- Fecha: 2026-12-23
- Herramienta: ChatGPT (cierre y relevo a Opus).
- Rama de trabajo de referencia: `saga/w1-mapa-y-cap5`; esta rama documental `docs/continuidad-2026-12-23` no publica ni modifica el juego.
- Commit base de la saga integrada: `9861fe9`. Rollback: `main` / `entrega-1` (`cd93606`).
- Sin commitear: sin cambios de código en los worktrees consultados. En curso: nada.

### Inventario para retomar (23/12)

| Versión | Rama | Commit local y referencia remota local | URL registrada |
|---|---|---|---|
| Saga integrada, mapa 6/6 | saga/w1-mapa-y-cap5 | 9861fe9 | https://facundocapello-blip.github.io/sabado-en-el-quincho/ |
| Cinemáticas Opus | saga/w7-cinematicas | a5fe195 | https://facundocapello-blip.github.io/sabado-en-el-quincho/cinematicas/ |
| Cinemáticas Astra y workflow de publicación | saga/cine-astra | e2891fd | https://facundocapello-blip.github.io/sabado-en-el-quincho/cine-astra/ |
| Cap. 5 piloto rig | cap5/rig-piloto | 16c86fc | https://facundocapello-blip.github.io/sabado-en-el-quincho/rig-piloto/ |
| Las mellis y Lois 1.1.0 (B por defecto) | saga/mellis-lois | 87241bf | https://facundocapello-blip.github.io/sabado-en-el-quincho/mellis-lois/ |
| Asado 0.1.1 | saga/asado | 2f9776d | https://facundocapello-blip.github.io/sabado-en-el-quincho/asado/ |
| Game feel AAA (no integrado) | feel/juice-aaa | 896a430 | Sin URL propia confirmada |
| Modo minuto (no integrado) | saga/minuto | 64c551c | Sin URL propia confirmada |

### Evidencia y novedades
- En esta conversación se recuperaron los enlaces y se abrió el mapa de Astra en navegador el 20/12: visibles seis capítulos, modo libre, 18 estrellas y postal. No se ejecutó una partida completa ni se confirmó el SHA de ese despliegue.
- El 23/12, las ramas de las mellis y el asado ya contenían avances de Opus según sus estados (no se atribuyen a esta sesión). La B es la variante elegida de las mellis; el asado se publicó como juego separado. Consultar los ESTADO.md de cada rama para sus pruebas históricas.
- GitHub confirmó que saga/w1-mapa-y-cap5 coincide con el SHA completo 9861fe9d23d8817a73cac736bf9ec5f02615ce69. Las demás filas reflejan referencias locales; verificar remoto fresco antes de trabajar.
- El workflow de Pages vive en saga/cine-astra. Un push a una rama de minijuego no garantiza publicación: tras cambios aprobados, ejecutar `gh workflow run pages.yml --ref saga/cine-astra` y comprobar el despliegue.
- No se modificó código, assets, tags ni las ramas de publicación. No se repitieron tests; las pruebas históricas no equivalen a QA del despliegue actual.

### Próximos pasos (orden)
1. Ejecutar ia-estado, revisar AGENTS.md y ESTADO.md de la rama elegida; comprobar remotos y despliegue. No fusionar nada todavía.
2. Prueba familiar del 24/12, primero la saga con mapa y los minijuegos independientes. En Safari de iPhone físico horizontal: navegación, encuadre, controles, sonido, rendimiento y revancha espontánea sin sugerirla. Registrar versión/URL, resultado y defectos.
3. Con evidencia, elegir cinemáticas Opus/Astra o combinación, decidir si incorporar el rig del Cap. 5 y si conviene integrar game feel o el modo minuto. No confundir ramas ya respaldadas con ramas integradas.
4. Solo tras decisión explícita: integrar en rama aislada, verificar unidad + E2E escritorio y móvil, comprobar Safari físico, acordar rollback y publicar por el workflow de Pages. Mantener main/entrega-1 intactos.
5. No eliminar ramas, worktrees ni variantes hasta confirmar que no se necesitan. No incluir fotografías reales ni archivos privados.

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
