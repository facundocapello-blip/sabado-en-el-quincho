# ESTADO · Sábado en el quincho

## Continuidad

- Fecha: 2026-12-16
- Herramienta: Antigravity
- Rama de trabajo: `saga/w1-mapa-y-cap5`
- Publicado: https://sabado-en-el-quincho.facucape.chatgpt.site (privado, V1 `cd93606`, etiqueta `entrega-1`)
- Commit base: `2d2d111`
- Sin commitear: nada
- En curso: nada
- **Worktrees paralelos activos (sincronizados en `2d2d111` + cierre de estado):**
  - `C:\Users\fcapello\work\proyectos\Sabado-w6-polish-audio` → rama `saga/w6-polish-y-juice` (**Opus 5.5 nocturno** · música/Foley procedural, Mapa vivo, pulido fino Cap. 2/3/6/Postal)
  - `C:\Users\fcapello\work\proyectos\Sabado-w6-cap5-3d` → rama `saga/w6-cap5-3d-aaa` (**Astra 6.3 nocturno** · upgrade 3D AAA de Cap. 5 con Blender 5.2.2 LTS + PlayCanvas `light-scene` / `configure-animation`)
  - Worktrees ya completados e integrados: `Sabado-w2-mellis` (W2), `Sabado-w4-cap1-cap3` (W4), `Sabado-w5-cap6-postal` (W5).
- **Qué se hizo:**
  - **Campaña completa 6/6 + Postal Final integrada en `saga/w1-mapa-y-cap5` (`da1262a`)** con **60 props y cuadros animados Pixar `.webp`** (`16` Cap. 1, `11` Cap. 2, `4` Cap. 3, `20` Cap. 4, `9` Cap. 6) y **7/7 fondos Pixar AAA**.
  - **Reconstrucción AAA de personajes animados (`2d2d111`):**
    - **Cap. 4 «¡Quilombo con las mellis!»:** eliminado el recorte plano de nenas paradas detrás de una silla; ahora Ema y Valen son personajes Pixar 3D integrados de una sola pieza dentro de la sillita de madera con **6 cuadros animados reales cada una** (`idle`, parpadeo natural `blink`, boca abierta `hungry`, berrinche `fussy`, **pose real mirando al techo tirando beso `kiss`**, y comiendo/aplaudiendo con puré `happy`), más **3 expresiones reales de Kichi** (`kichi_calmo`, `kichi_fruncido` y `kichi_cabron` rojo gritando).
    - **Cap. 1 «¡Falta el carbón!»:** Cepi ahora corre y actúa con un **ciclo animado Pixar de 8 cuadros** (`run1..4`, `idle`, `catch` saltando con canasta, `cheer` y `dodge`), eliminando el deslizamiento rígido y la canasta pegada aparte.
- **Pruebas reales:**
  - `node --test tests/rutas.mjs tests/saga-contrato.mjs tests/saga-mapa.mjs tests/saga-cap1-3.mjs tests/saga-cap2.mjs tests/saga-cap4.mjs tests/saga-cap6.mjs` → **132/132 pasaron** (`0` fallos).
- **Errores pendientes:**
  - Integrar los dos paquetes nocturnos (`saga/w6-polish-y-juice` de Opus 5.5 y `saga/w6-cap5-3d-aaa` de Astra 6.3) y retirar los worktrees antiguos ya mergeados.
  - Sumar fotos de Mami (Luisa), Mery y Martu para completar 11/11 retratos Pixar y hacer QA final en celular físico real.
- **Decisiones cerradas:**
  - Conservar `entrega-1` (`cd93606`) y `main` intactas como rollback limpio de V1.
  - Prohibido pegar sprites estáticos parados cortados detrás de muebles; los personajes protagonistas usan cuadros animados integrados o ciclos completos de movimiento.
  - Ninguna foto real en el repositorio; no publicar ni hacer push sin autorización explícita de Facundo.
- **Próxima tarea:** correr Opus 5.5 en `Sabado-w6-polish-audio` y Astra 6.3 en `Sabado-w6-cap5-3d` durante la noche; a la mañana integrar ambas ramas y hacer QA visual completo en navegador y celular físico.
