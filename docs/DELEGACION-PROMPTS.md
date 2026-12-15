# Prompts listos para delegar (`W1`..`W5`)

> **Prerrequisito cumplido:** `W0` (`saga/w0-base-y-sprites`) ya dejó listos los 40 sprites `.webp`, `dist/saga/contrato.mjs`, `dist/saga/elenco.mjs`, los 4 cues nuevos de `dist/audio.mjs` y `tests/saga-contrato.mjs`.
>
> Cada agente debe crear su rama desde `saga/w0-base-y-sprites` (o desde la base integrada de `W0`) y **solo tocar los archivos listados en su paquete**.

---

## W1 · Mapa del Sábado + Puente Cap. 5 3D (`saga/w1-mapa-y-cap5`)
**Herramienta sugerida:** Antigravity u Opus 5.5  
**Archivos exclusivos:** `dist/saga/mapa.mjs`, `dist/index.html`, `dist/estilo.css`, `dist/juego.mjs` (y zoom suave en victoria de `dist/escena.mjs` solo si hace falta).

> **Prompt:**
> Trabajá en `C:\Users\fcapello\work\proyectos\Sabado en el quincho` en la rama `saga/w1-mapa-y-cap5` (desde `saga/w0-base-y-sprites`).
> 1. Leé `AGENTS.md`, `ESTADO.md` y `docs/PLAN-OPERACION-ASADO.md`.
> 2. Construí `dist/saga/mapa.mjs` (Mapa del Sábado 10:30→16:30, campaña + modo libre, viñetas con retratos de `elenco.mjs`) usando `createSession()`, `loadChapterModule()` (import dinámico con tarjeta «Próximamente» si el capítulo aún no existe) y `runChapterMount()` de `dist/saga/contrato.mjs`.
> 3. Adaptá `dist/juego.mjs` para exportar `mountChapter({ container, audio, cast, context, onFinish, onExit })` con `destroy()` limpio (listeners, RAF y ciclo de vida WebGL sin fugas al entrar y salir varias veces), sumando retrato Pixar de Facu y zoom suave en «¡A comer!».
> 4. Mantené `dist/index.html` y `dist/estilo.css` compatibles con escritorio `1280×720` y móvil horizontal `844×390`, respetando el margen inferior derecho (`165×56 px`), targets `>= 44×44 px` y `prefers-reduced-motion: reduce`.
> 5. No toques `dist/reglas.mjs`, `dist/saga/cap1..cap4`, `dist/saga/cap6` ni `entrega-1`. Corré `node --test tests/rutas.mjs tests/saga-contrato.mjs` y verificá en navegador (`0` errores de consola). Hacé commits chicos y actualizá `ESTADO.md`.

---

## W2 · Cap. 4 «¡Quilombo con las mellis!» (`saga/w2-cap4-mellis`)
**Herramienta sugerida:** Opus 5.5 o Astra 6.3  
**Archivos exclusivos:** `dist/saga/cap4-mellis.mjs`, `dist/saga/cap4-reglas.mjs`, `tests/saga-cap4.mjs`.

> **Prompt:**
> Trabajá en `C:\Users\fcapello\work\proyectos\Sabado en el quincho` en la rama `saga/w2-cap4-mellis` (desde `saga/w0-base-y-sprites`).
> 1. Leé `AGENTS.md`, `ESTADO.md`, `docs/PLAN-OPERACION-ASADO.md`, `dist/saga/contrato.mjs` y `dist/saga/elenco.mjs`.
> 2. Implementá Cap. 4 «¡Quilombo con las mellis!» (40 s, Canvas 2D/DOM liviano, mouse y touch) respetando `export function mountChapter({ container, audio, cast, context, onFinish, onExit })` y devolviendo `{ destroy() }`.
> 3. Canon familiar obligatorio:
>    - **Ema y Valen** en 2 sillitas, imposibles de tener quietas (se mueven, tiran vasos, piden upa).
>    - **Mami (Luisa)** intenta acercarles un pedacito de carne a escondidas; si lo logra, **Kichi** (el más cabrón de todos) explota (*«¡Mami! ¡No les des carne a las mellis!»*) y baja la barra de calma.
>    - Botón/gesto especial **«¡Hay que compartir!»**: cuando lo tocás en un berrinche, Ema y Valen levantan la cabeza mirando al techo y dan un beso (`audio.kiss()`), calmando el caos con animación tierna.
> 4. Separá toda la lógica determinística en `dist/saga/cap4-reglas.mjs` con pruebas en `tests/saga-cap4.mjs`. Respetá margen HUD inferior derecho (`165×56 px`), targets `>= 44×44 px` y `prefers-reduced-motion: reduce`.
> 5. No toques otros archivos fuera de tu paquete. Corré `node --test tests/rutas.mjs tests/saga-contrato.mjs tests/saga-cap4.mjs`, commiteá en tu rama y actualizá `ESTADO.md`.

---

## W3 · Cap. 2 «Aplauso para el asador» (`saga/w3-cap2-asado`)
**Herramienta sugerida:** Opus 5.5 o Astra 6.3  
**Archivos exclusivos:** `dist/saga/cap2-asado.mjs`, `dist/saga/cap2-reglas.mjs`, `tests/saga-cap2.mjs`.

> **Prompt:**
> Trabajá en `C:\Users\fcapello\work\proyectos\Sabado en el quincho` en la rama `saga/w3-cap2-asado` (desde `saga/w0-base-y-sprites`).
> 1. Leé `AGENTS.md`, `ESTADO.md`, `docs/PLAN-OPERACION-ASADO.md`, `dist/saga/contrato.mjs` y `dist/saga/elenco.mjs`.
> 2. Implementá Cap. 2 «Aplauso para el asador» (45 s, parrilla 2.5D frontal, mouse y touch) con **Lale** como asador principal, usando `mountChapter(...)` y `audio.sizzle()` / `audio.fanfare()`.
> 3. Dos fases cortas: (a) prender/avivar las brasas (~10 s, bonificado si `context.carbonSeco === true`) y (b) dar vuelta 4 cortes a punto (~35 s) mientras **Ze Lois**, **Cepi** y **Lois** comentan/merodean desde los costados con sus retratos Pixar (`cast.pose(...)`, `cast.portrait(...)`).
> 4. Separá toda la lógica en `dist/saga/cap2-reglas.mjs` y escribí pruebas en `tests/saga-cap2.mjs`. Respetá margen HUD inferior derecho (`165×56 px`), targets `>= 44×44 px` y `prefers-reduced-motion: reduce`.
> 5. No toques otros archivos fuera de tu paquete. Corré `node --test tests/rutas.mjs tests/saga-contrato.mjs tests/saga-cap2.mjs`, commiteá y actualizá `ESTADO.md`.

---

## W4 · Cap. 1 Compras + Cap. 3 Poner la mesa (`saga/w4-cap1-cap3`)
**Herramienta sugerida:** Astra 6.3 + Gemini (guion)  
**Archivos exclusivos:** `dist/saga/cap1-compras.mjs`, `dist/saga/cap1-reglas.mjs`, `dist/saga/cap3-mesa.mjs`, `dist/saga/cap3-reglas.mjs`, `tests/saga-cap1-3.mjs`.

> **Prompt:**
> Trabajá en `C:\Users\fcapello\work\proyectos\Sabado en el quincho` en la rama `saga/w4-cap1-cap3` (desde `saga/w0-base-y-sprites`).
> 1. Leé `AGENTS.md`, `ESTADO.md`, `docs/PLAN-OPERACION-ASADO.md`, `dist/saga/contrato.mjs` y `dist/saga/elenco.mjs`.
> 2. Implementá ambos minijuegos (~40 s c/u, mouse y touch) exportando `mountChapter(...)`:
>    - **Cap. 1 «¡Falta el carbón!»:** protagonizado por **Cepi** (el que siempre hace las compras y se encarga de casi todo), juntando carbón seco, hielo, pan y bebida sin agarrar bolsas rotas; devuelve `{ flags: { carbonSeco: true } }` si suma buen puntaje.
>    - **Cap. 3 «Poner la mesa»:** **Mami (Luisa)** y **Martu** arman el mantel a cuadros con platos/vasos/ensalada mientras **Ze Lois** aparece con su frase infaltable *«¿Comiste, Luisa? ¿Comiste, Luisa?»*.
> 3. Separá reglas puras en `cap1-reglas.mjs` y `cap3-reglas.mjs` con pruebas en `tests/saga-cap1-3.mjs`. Respetá margen HUD inferior derecho (`165×56 px`) y `prefers-reduced-motion: reduce`.
> 4. No toques otros archivos fuera de tu paquete. Corré `node --test tests/rutas.mjs tests/saga-contrato.mjs tests/saga-cap1-3.mjs`, commiteá y actualizá `ESTADO.md`.

---

## W5 · Cap. 6 Lavar los platos + Postal Final (`saga/w5-cap6-postal`)
**Herramienta sugerida:** Opus 5.5 o Antigravity  
**Archivos exclusivos:** `dist/saga/cap6-platos.mjs`, `dist/saga/cap6-reglas.mjs`, `dist/saga/postal.mjs`, `tests/saga-cap6.mjs`.

> **Prompt:**
> Trabajá en `C:\Users\fcapello\work\proyectos\Sabado en el quincho` en la rama `saga/w5-cap6-postal` (desde `saga/w0-base-y-sprites`).
> 1. Leé `AGENTS.md`, `ESTADO.md`, `docs/PLAN-OPERACION-ASADO.md`, `dist/saga/contrato.mjs` y `dist/saga/elenco.mjs`.
> 2. Implementá **Cap. 6 «¿Quién lava los platos?»** (40 s, frotado táctil/mouse con espuma en la bacha usando `audio.splash()`, **Cepi**, **Facu** y **Lale** turnándose y **Ze Lois** rematando con *«¿Comiste, Luisa?»*), con lógica pura en `dist/saga/cap6-reglas.mjs` y tests en `tests/saga-cap6.mjs`.
> 3. Implementá `dist/saga/postal.mjs` (exportando `mountPostal({ container, audio, cast, summary, onReplay, onBack })`) que dibuja la **Postal Final del Sábado** en Canvas/DOM con los retratos Pixar de la familia, estrellas totales, medallas de los 6 capítulos y botón de descarga PNG opcional (sin subir nada a servidores).
> 4. Respetá margen HUD inferior derecho (`165×56 px`), targets `>= 44×44 px` y `prefers-reduced-motion: reduce`. Corré `node --test tests/rutas.mjs tests/saga-contrato.mjs tests/saga-cap6.mjs`, commiteá y actualizá `ESTADO.md`.
