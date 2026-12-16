# ESTADO · Sábado en el quincho

## Continuidad

- Fecha: 2026-12-16
- Herramienta: Antigravity
- Rama de trabajo: `saga/w1-mapa-y-cap5`
- Publicado: https://sabado-en-el-quincho.facucape.chatgpt.site (privado, V1 `cd93606`, etiqueta `entrega-1`)
- Commit base: `2dba32d`
- Sin commitear: nada
- En curso: upgrade AAA de animaciones reales cuadro a cuadro para Cap. 4 (Ema y Valen sentadas en sillita + Kichi cabrón) y Cap. 1 (Cepi corriendo)
- **Worktrees paralelos:**
  - `C:\Users\fcapello\work\proyectos\Sabado-w2-mellis` → rama `saga/w2-cap4-mellis` (**W2 completado e integrado**)
  - `C:\Users\fcapello\work\proyectos\Sabado-w4-cap1-cap3` → rama `saga/w4-cap1-cap3` (**W4 completado e integrado**)
  - `C:\Users\fcapello\work\proyectos\Sabado-w5-cap6-postal` → rama `saga/w5-cap6-postal` (**W5 completado e integrado**)
  - `C:\Users\fcapello\work\proyectos\Sabado-w6-cap5-3d` → rama `saga/w6-cap5-3d-aaa` (**Astra 6.3** · Upgrade 3D AAA de Cap. 5 en Blender + PlayCanvas)
  - `C:\Users\fcapello\work\proyectos\Sabado-w6-polish-audio` → rama `saga/w6-polish-y-juice` (**Opus 5.5** · Audio musical, Mapa vivo, pulido Cap. 3/6/Postal)
- **Qué se hizo:**
  - **6 de 6 capítulos + Postal Final descargable integrados en `saga/w1-mapa-y-cap5`:**
    - **W5 · Cap. 6 «¿Quién lava los platos?» + Postal Final** integrado desde `saga/w5-cap6-postal` (`323ddbb`, Opus 5.5) conectado a los 9 props Pixar reales de `dist/saga/props/cap6/`.
    - **W4 · Cap. 1 + Cap. 3** integrado (`2dba32d`, Astra 6.3 Ultra) con 12 props Pixar reales.
    - **W2 · Cap. 4** integrado (`c33b913`, Opus 5.5) — en curso de upgrade completo de personajes animados integrados a la sillita (eliminando el recorte plano).
    - **W3 · Cap. 2 AAA**, **W1 · Mapa Overworld AAA + 7/7 fondos Pixar + Cap. 5 3D**, **W0 · Base + 40 sprites + contrato + elenco + audio**.
- **Pruebas reales:**
  - Suite completa 1→6 + Postal: corriendo tras merge de W5 y upgrade de animaciones Cap. 4 / Cap. 1.
- **Errores pendientes:**
  - Terminar de integrar las planchas Pixar animadas de Ema y Valen sentadas en sillita (6 estados reales c/u), Kichi 3 expresiones (calmo/fruncido/cabrón) y Cepi ciclo de corrida 8 cuadros.
  - Fotos de Mami (Luisa), Mery y Martu para completar 11/11 retratos Pixar en cierre W6 y prueba en celular físico real.
- **Decisiones cerradas:**
  - Conservar `entrega-1` (`cd93606`) y `main` intactas como rollback limpio de V1.
  - Prohibido pegar sprites estáticos parados cortados detrás de muebles; los personajes protagonistas usan poses/ciclos animados integrados al mueble o ciclo completo de caminata/corrida.
  - Ninguna foto real en el repositorio; no publicar ni hacer push sin autorización explícita de Facundo.
- **Próxima tarea:** integrar spritesheets animados de Cap. 4 y Cap. 1, correr suite completa de tests (6/6 capítulos + Postal), y dejar ramas W6 de Opus 5.5 y Astra 6.3 listas para trabajo nocturno.
