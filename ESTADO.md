# ESTADO · Sábado en el quincho

## Continuidad

- Fecha: 2026-12-23
- Herramienta: Claude Code (Opus 5.6)
- Rama de trabajo: `saga/asado` (worktree `proyectos/Sabado-asado`, sale de `saga/w1-mapa-y-cap5`)
- Publicado: https://facundocapello-blip.github.io/sabado-en-el-quincho/asado/ (lo arma el workflow de `saga/cine-astra`; para republicar: push acá y después `gh workflow run` sobre `saga/cine-astra`)
- Sin commitear: nada
- En curso: nada
- **Qué se hizo:** el minijuego del asador pasó de `local/prueba-asado/` a `asado/`. Facu y Lois quedaban detrás de los cortes en celulares anchos; ahora se anclan al panel derecho.
- **Pruebas reales:** `jugarla.cjs` (celular y escritorio), `descuidos.cjs`, `tamanos.cjs` (6 tamaños) y `bots.cjs`, sin errores. Emulado en Edge: falta un celular real.
- **Ramas respaldadas en GitHub, SIN integrar a `saga/w1-mapa-y-cap5`:** `feel/juice-aaa` (su ESTADO dice que ya se integró; no es así) y `saga/minuto` (incluye a la anterior).
- **Ojo:** `saga/w1-mapa-y-cap5` no tiene workflow: un push ahí NO publica solo, hay que correr el de `saga/cine-astra`.
- **Próxima tarea:** prueba familiar del 24/12 (¿piden revancha solos?). Después Facundo elige cinemáticas (Opus o Astra) y si va el Cap. 5 de `/rig-piloto/`; recién ahí unificar.

## Continuidad anterior (rama `saga/w1-mapa-y-cap5`)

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
