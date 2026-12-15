# ESTADO · Sábado en el quincho

## Continuidad

- **Fecha:** 2026-12-15
- **Herramienta:** Antigravity
- **Rama de trabajo:** `piloto/avatar-facu` (basada en `v1.1/feel-audio-y-hud` `3c24473`; `main` y `entrega-1` intactas en `cd93606`)
- **Publicado:** https://sabado-en-el-quincho.facucape.chatgpt.site (privado, V1 `cd93606`, etiqueta `entrega-1`)
- **Commit base:** `68231b7` (`feat(arte): piloto de avatar estilizado de Facu (remera/pantalón negro y mechón blanco)`)
- **Sin commitear:** nada
- **En curso:**
- **Qué se hizo:**
  - Sobre `v1.1/feel-audio-y-hud` (con entrega animada, telégrafo de Kichi, audio procedural Web Audio + `#mute`, botón `#action` tolerante y despejado de la barra «Privado», y regla actualizada para elenco familiar), se creó la rama `piloto/avatar-facu`.
  - Se adaptó `doll()` en `arte/taller.py` con el piloto estilizado de Facu en el lenguaje de miniatura/fieltro del quincho: remera negra manga corta, pantalón negro, zapatillas negras con suela marfil, barba corta suave, corte diagonal en ceja izquierda, reloj negro sutil y mechón blanco natural continuo sobre la coronilla derecha (`-X`) bien legible de frente y a 47°.
  - Se regeneró y validó `dist/modelos/jugador.glb` (`295 KB`, `11.844` triángulos, `0` normales invertidas, `0` caras degeneradas, piso `0.0` y contacto exacto de ambas manos con la tabla en `0.887` vs `0.88`). La foto de referencia nunca entró al repositorio.
- **Pruebas reales:**
  - `validar.py` (Python de Blender 5.2.2 LTS) → pasó sin errores.
  - `revisar.py -- jugador` (Blender 5.2.2 LTS Cycles) → planchas de control a `17°` y `47°` verificadas visualmente.
  - `node --test tests/rutas.mjs` → **9/9 pasaron** en `68231b7` (`405 ms`).
  - Verificación en navegador local (`http://127.0.0.1:4175/`, escritorio `1280×720`, **0 errores de consola**): el avatar renderiza limpio en el quincho, agarra la tabla con clic directo en `#action`, actualiza objetivo a `Llevá la tabla a la mesa` y muestra el mechón blanco claramente desde la cámara superior.
- **Errores pendientes:**
  - Pendiente revisión de Facu en vivo para ajustar rasgos/colores del avatar si quiere retocar algo antes de modelar al resto de la familia.
  - Falta prueba en celular físico real (táctil y audio en iOS/Android).
  - Falta configurar remoto GitHub y publicar previa privada de V1.1 cuando Facundo lo autorice.
- **Decisiones cerradas:**
  - Conservar `entrega-1` (`cd93606`) como punto limpio de rollback de la V1.
  - Miniaturas estilizadas inspiradas en la familia en distribución privada, sin fotos reales en el repositorio.
- **Próxima tarea:** recibir feedback de Facu jugando en vivo en `http://127.0.0.1:4175/`, ajustar su avatar si hace falta o pasar al siguiente familiar.
