# ESTADO · Sábado en el quincho

## Continuidad

- **Fecha:** 2026-12-15
- **Herramienta:** Antigravity
- **Rama de trabajo:** `v1.1/despejar-boton-accion` (base local `main` en `cd93606` / tag `entrega-1`)
- **Publicado:** https://sabado-en-el-quincho.facucape.chatgpt.site (privado, V1 `cd93606`, etiqueta `entrega-1`)
- **Commit base:** `6c2000c` (`fix(hud): despejar botón de acción de la barra Privado de Sites`)
- **Sin commitear:** nada
- **En curso:**
- **Qué se hizo:**
  - Se recuperó y verificó el clon local de la V1 (`cd93606`, etiqueta `entrega-1`) en `C:\Users\fcapello\work\proyectos\Sabado en el quincho`.
  - Se creó la rama local `main` en `cd93606` (conservando `entrega-1` intacta), la rama `v1.1/despejar-boton-accion` y los archivos de continuidad (`AGENTS.md`, `ESTADO.md`, `docs/PROTOCOLO-IA.md`).
  - Se despejó el botón de acción (`#action` y `.touch #action`) en `dist/estilo.css` mediante `--action-bottom: max(calc(72px + env(safe-area-inset-bottom)), calc(var(--base) + 44px))`, dejándolo por encima de la barra flotante «Privado» de ChatGPT Sites (`56 px` desde el borde inferior).
- **Pruebas reales:**
  - `node --test tests/rutas.mjs` → 9/9 pasaron en `6c2000c`.
  - Verificación visual y de coordenadas en navegador sobre build local (`http://127.0.0.1:4173/`, 0 errores de consola):
    - Escritorio `1280×720`: `#action` queda a `72,8 px` del borde inferior (`16,8 px` por encima de la barra «Privado», sin superposición); clic directo sobre `#action` agarró la tabla y actualizó el objetivo a `Llevá la tabla a la mesa`.
    - Móvil horizontal `844×390` (emulado): `#action` queda a `72 px` del borde inferior (`16 px` por encima de «Privado»); en `.touch #action` queda a `76,9 px` (`20,9 px` por encima de «Privado»).
- **Errores pendientes:**
  - Falta prueba completa en celular físico real (táctil).
  - Falta configurar remoto GitHub (actualmente `origin` apunta al bundle local en `Downloads`).
  - Falta publicar la previa privada de V1.1 cuando Facundo lo autorice.
- **Decisiones cerradas:**
  - Conservar `entrega-1` (`cd93606`) como punto limpio de rollback de la V1.
  - Mantener una sola acción contextual, sin cuentas ni persistencia, y distribución privada.
- **Próxima tarea:** elegir mejoras de V1.1 (pulido de entrega/sonido/feedback o mejoras de jugabilidad), integrar a `main` y probar en celular físico antes de publicar.
