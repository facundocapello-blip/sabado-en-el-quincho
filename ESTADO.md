# ESTADO · Sábado en el quincho

## Continuidad

- **24/12 · Claude Code (Opus 5.6):** Cap. 7 «Los crayones de Martu» (`dist/saga/cap7-dibujo.mjs`), publicado en las cuatro copias con el OK de Facundo. Vuelta atrás: etiqueta `estable-20261224h`. Las copias con cinemáticas entran al capítulo sin escena previa hasta que exista la suya. Prueba: `node tests/crayones.cjs [escritorio|movil|chico]`
- Fecha: 2026-12-17
- Herramienta: Antigravity (rama comparativa de cinemáticas `saga/cine-astra`)
- Rama de trabajo: `saga/cine-astra` (rama paralela para comparar contra `saga/w1-mapa-y-cap5`, que conserva intacta la versión de Opus `213010f`)
- Publicado:
  - **Juego base (`saga/w1-mapa-y-cap5`):** https://facundocapello-blip.github.io/sabado-en-el-quincho/
  - **Versión 1 · Cinemáticas Opus (`saga/w7-cinematicas`):** https://facundocapello-blip.github.io/sabado-en-el-quincho/cinematicas/
  - **Versión 2 · Cinemáticas Astra (`saga/cine-astra`):** https://facundocapello-blip.github.io/sabado-en-el-quincho/cine-astra/
  - (V1 rollback intacto en `main` / etiqueta `entrega-1`)
- Commit base: rama `saga/cine-astra` sobre `213010f`
- Sin commitear: nada
- En curso: nada (ambas versiones de cinemáticas listas y publicadas para comparar)
- **Worktrees en disco:**
  - `Sabado-cine-astra` (`saga/cine-astra` — comparativa activa)
  - `Sabado-w6-cap5-3d`, `Sabado-w6-polish-audio`, `Sabado-w2-mellis`, `Sabado-w4-cap1-cap3`, `Sabado-w5-cap6-postal` (ya integrados en `saga/w1-mapa-y-cap5`, listos para podar cuando Facundo confirme).
- **Qué se hizo en `saga/cine-astra`:**
  - **Seis transiciones · 49 s exactos (`9+7+9+9+8+7`) con botón «¡Jugar!» sobre el remate sin taparlo:**
    - `dist/saga/cine-guion.mjs` y `dist/saga/cine.mjs` reescritos según el guion de 6 transiciones (`docs/GUION-CINEMATICAS.md`): canasta bajando con el peso de los 5 ítems de Compras (Cap. 1), pala SVG golpeando dos veces la parrilla fría con *Clanc, clanc.* (Cap. 2), tabla amagando a apoyar sobre el mantel vacío y retrocediendo despacito (Cap. 3), Ema y Valen en tironeo con el plato temblando entre ambas (Cap. 4), Quincho 3D (`fondo.webp`) con beso al techo y Lois debajo del mantel siguiendo la tabla como atado con un hilo tras la relamida (Cap. 5), y sobremesa (`postal-atardecer`) con corte a la bacha donde la pila se desliza y deja solo a Cepi (Cap. 6).
    - `dist/audio.mjs`: agregados efectos procedurales `clanc()` y `lick()` respetando cooldown, mute y limpieza de voces.
    - `.github/workflows/pages.yml`: despliega ambas ramas en paralelo en GitHub Pages (`/` = `saga/w1-mapa-y-cap5`, `/cine-astra/` = `saga/cine-astra`).
- **Pruebas reales (en `saga/cine-astra`):**
  - `node --test tests/*.mjs` → **154/154 pasaron** (`0` fallos).
  - `node tests/cine.cjs escritorio`, `node tests/cine.cjs movil` y `node tests/cine.cjs reducido` en Chrome real → **OK en las 6 escenas, 0 solapes, 0 errores de consola/red**, y revisión visual de capturas de los 6 remates.
  - `node tests/partida.cjs escritorio` en Chrome real → **OK escritorio sin solapes ni errores**.
- **Próxima tarea:** Facundo compara ambos links y decide cuál versión de cinemáticas queda (o si se combinan escenas), para luego fusionar/cerrar en `saga/w1-mapa-y-cap5`.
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
- **Próxima tarea:** publicar las cinemáticas cuando Facundo dé el OK; después, prueba en celular físico real sobre el link en vivo de GitHub Pages; si Facundo trae observaciones del móvil o las 3 fotos faltantes (Luisa, Mery, Martu), aplicarlas y podar los worktrees ya integrados.
