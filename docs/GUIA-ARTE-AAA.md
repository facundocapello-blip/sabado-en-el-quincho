# Guía de Arte e Ingeniería AAA · Operación Asado

> **Referencia viva obligatoria:** [`dist/saga/cap2-asado.mjs`](../dist/saga/cap2-asado.mjs) es el Vertical Slice AAA aprobado por Facundo. Todos los capítulos restantes (`Cap. 1`, `Cap. 3`, `Cap. 4`, `Cap. 6` y `Postal Final`) **deben replicar este estándar visual, de sensación de juego y de arquitectura**.

---

## 1. Reglas de oro del estándar AAA (innegociables)

1. **Lienzo 16:9 bloqueado al píxel del fondo Pixar (`.webp`):**
   - Cada capítulo carga su escenario prerenderizado con `getBackdrop('capX')` desde `dist/saga/fondos.mjs`.
   - En pantallas anchas o móviles (`844×390`), se usa un fondo desenfocado ambiental detrás y un contenedor central **16:9 exacto (`aspect-ratio: 16 / 9`, centrado y escalado `contain`)** donde viven tanto los hotspots interactivos como el `<canvas>` de efectos.
   - Toda coordenada interactiva se define en espacio normalizado del lienzo 16:9 (`nx: 0..1`, `ny: 0..1`) para que ningún botón, prop o sombra se desplace respecto a los muebles del fondo al cambiar de `1280×720` a `844×390`.
2. **CERO muebles, comida ni objetos dibujados «estilo Paint»:**
   - **Prohibido** dibujar sillitas, parrillas, mesas, platos, vasos, bolsas de carbón, tenedores o esponjas con rectángulos/elipses/polígonos de Canvas.
   - Todo objeto protagonista usa su ruta pactada `.webp` en `dist/saga/props/capX/<nombre>.webp` (recortados de planchas Pixar 3D de Nano Banana 3 por Dirección de Arte).
   - **Mientras la plancha `.webp` todavía no está en el repo** (desarrollo paralelo), el capítulo carga la `<img>` por esa ruta exacta y, únicamente en `onerror` (cuando el `.webp` aún no existe en disco), muestra una **ficha táctica limpia estilo Nintendo** (medallón crema `#fff4d2` con borde chocolate `#49281f`, ícono tipográfico y etiqueta corta). En cuanto Dirección de Arte agrega los `.webp` recortados, la imagen AAA aparece sola sin tocar el código.
3. **Elenco: tarjetas-reacción ancladas (estilo *Overcooked / Mario Party*) o poses ancladas con sombra real:**
   - **Nunca** pegar cuerpos enteros flotando sin sombra en medio de un fondo 3D.
   - Usar retratos circulares/tarjetas ancladas en bordes seguros con `cast.portrait(id)` (y `cast.pose(id, ...)` únicamente si el personaje está sólidamente apoyado en el suelo/sillita con sombra de contacto elíptica debajo).
   - Si un evento entra por un borde (ej. Lois o Luisa asomándose), ocultar/atenuar momentáneamente la tarjeta de ese borde para evitar solapamientos.
4. **Canvas reservado para vida, luz y feel (Disney 12 principios + `game-feel`):**
   - Usar `<canvas>` solo para: luz aditiva (`globalCompositeOperation = 'lighter'`), chispas, vapor, burbujas iridiscentes, estelas de vuelo parabólico, anillos de telégrafo, partículas de festejo y ondas de toque.
   - Aplicar **anticipación → arco parabólico → squash & stretch**, **hit-stop breve (35–50 ms)** en impactos clave y **micro trauma-shake** (siempre desactivado si `prefersReducedMotion()` es `true`).
5. **HUD seguro y accesibilidad:**
   - Respetar el rectángulo inferior derecho reservado para la barra «Privado» de ChatGPT Sites: **`165×56 px`** (`SAFE_HUD_MARGINS` en `dist/saga/contrato.mjs`) tanto en `1280×720` como en `844×390`.
   - Botones táctiles `≥ 44×44 px`, `box-shadow: none !important` en botones transparentes de escena (para no heredar la sombra terracota global de `estilo.css`), soporte de mouse + touch + teclado (`Esc` volver, `M` silenciar + atajos numéricos/barra espaciadora).
   - `0` errores de consola, `0` fugas de memoria (`destroy()` limpia `requestAnimationFrame`, `AbortController`, timers y DOM).
   - **Lógica separada en `*-reglas.mjs` pura** (sin tocar `window`/`document`), testeada con `node --test`.

---

## 2. Canon familiar obligatorio (guion y personalidades)

Tomar los datos de `ELENCO` en `dist/saga/elenco.mjs`:

- **Ze Lois:** pregunta todo el tiempo en la mesa *«¿Comiste, Luisa? ¿Comiste, Luisa?»*.
- **Mami (Luisa):** le encanta mimar a las mellis y les intenta convidar pedacitos de carne a escondidas.
- **Lale:** el asador oficial del sábado.
- **Cepi:** el que siempre hace las compras y se encarga de resolver todo.
- **Kichi:** *«el más cabrón de todos»*; llega con las mellis y se enoja porque Luisa les quiere dar carne y todavía no pueden.
- **Ema y Valen (las mellis, 2 años):** imposible tenerlas quietas en la sillita; cuando les dicen **«¡Hay que compartir!»**, levantan la cabeza mirando al techo y tiran un beso.
- **Facu, Mery, Martu (4 años) y Lois (perro).**

---

## 3. Especificación de escenario, coordenadas y props por capítulo

### W2 · Cap. 4 «¡Quilombo con las mellis!» (`dist/saga/cap4-mellis.mjs` + `cap4-reglas.mjs`)
- **Fondo AAA:** `getBackdrop('cap4')` → `dist/saga/fondos/cap4-sillitas.webp` (interior del quincho con piso de baldosas terracota libre al centro y arco al jardín a la derecha).
- **Anclas exactas del lienzo 16:9:**
  - Sillita **Ema** (izq): centro `nx: 0.34, ny: 0.72` (base apoyada en baldosa `ny: 0.90`, bandeja `ny: 0.67`, cabecita `ny: 0.49`).
  - Sillita **Valen** (der): centro `nx: 0.66, ny: 0.72` (espejo simétrico).
  - Botón/pulso central **«¡Hay que compartir!»**: `nx: 0.50, ny: 0.56` (aparece cuando se pelean por un juguete o se ponen inquietas → al tocarlo, ambas inclinan la cabeza mirando al techo, salen corazones y suena `audio.kiss()`).
  - Entrada sigilosa de **Luisa (Mami)** con carne prohibida: borde izquierdo `nx: 0.14, ny: 0.56` deslizando el tenedor hacia la bandeja de Ema o Valen.
  - Tarjeta-reacción de **Kichi cabrón** (con barra de humor Calmo → Fruncido → ¡CABRÓN!): anclada arriba-derecha (`top`, lejos del rincón Privado inferior derecho).
- **Manifest de props pactados (`dist/saga/props/cap4/`):**
  - `sillita_madera.webp` — sillita alta de madera estilo Pixar 3D (frente 3/4).
  - `cuchara_pure.webp` — cuchara infantil con puré (para dar cucharada avioncito).
  - `vaso_volando.webp` — vasito infantil con pico derramando gotitas (sale volando en arco parabólico y hay que atajarlo antes de que toque el piso).
  - `tenedor_carne.webp` — tenedor con pedacito de asado que acerca Luisa (hay que interceptarlo antes de que llegue a la bandeja o sube fuerte el enojo de Kichi).
  - `juguete_peluche.webp` — juguete que se disputan las mellis (dispara la oportunidad de *«¡Hay que compartir!»*).
  - `ema_beso_techo.webp` y `valen_beso_techo.webp` — (opcionales si se suman poses dedicadas; por defecto animar `cast.portrait('ema')` / `cast.pose('ema', ...)` con rotación de cabeza hacia arriba + partículas de corazón).
- **Contexto y flags:**
  - Lee `context.mesaLista` (si la mesa ya estaba lista, Ema y Valen arrancan un poco más tranquilas).
  - Devuelve `flags: { mellisFelices: boolean, besosAlTecho: number, carneInterceptada: number, humorKichi: number }`.
- **Importante en `onResult` y `onFinish`:** llamar a `onResult(result)` una vez por ronda, apenas termina (guarda las estrellas); mostrar modal de cierre con resumen + botón **«¡Seguir!»** y recién llamar a `onFinish(result)` cuando el jugador toca «¡Seguir!» (igual que Cap. 2).

---

### W4 · Cap. 1 «¡Falta el carbón!» (`dist/saga/cap1-compras.mjs` + `cap1-reglas.mjs`)
- **Fondo AAA:** `getBackdrop('cap1')` → `dist/saga/fondos/cap1-almacen.webp` (almacén de esquina con toldos verde/crema, verdulería izq/der, puerta central, heladera blanca/roja y vereda de adoquines).
- **Anclas exactas del lienzo 16:9:**
  - **Vereda jugable de Cepi:** franja horizontal `nx: 0.10..0.90`, pies apoyados en `ny: 0.84` con sombra elíptica en los adoquines.
  - **4 puntos de salida del almacén** (de donde salen o brillan los productos en arco parabólico):
    1. Panadería / Verdulería izq: `nx: 0.24, ny: 0.56`
    2. Puerta central del almacén: `nx: 0.50, ny: 0.52`
    3. Heladera hielo/bebidas: `nx: 0.63, ny: 0.60`
    4. Depósito de carbón der: `nx: 0.84, ny: 0.58`
  - **Lista de compras del sábado (HUD arriba-izquierda):** Carbón seco (obligatorio), Pan flauta, Hielo, Gaseosa/Fernet y Ensalada.
- **Manifest de props pactados (`dist/saga/props/cap1/`):**
  - `bolsa_carbon_seco.webp` — bolsa de carbón kraft impecable con chispita dorada.
  - `bolsa_carbon_mojado.webp` — bolsa rota/mojada (trampa a esquivar o descartar).
  - `pan_flauta.webp` — bolsa con panes flauta crocantes.
  - `bolsa_hielo.webp` — bolsa de cubitos de hielo cristalinos.
  - `botella_fernet.webp` — bebida del sábado (botella oscura + gaseosa).
  - `bolsa_ensalada.webp` — bolsa de verduras frescas (tomate y lechuga).
  - `canasta_cepi.webp` — bolsa/canasta de compras que lleva Cepi.
- **Controles:** arrastrar/tocar directamente sobre la vereda o mover con flechas/`A`/`D` (y toque directo sobre un ítem en el aire o puesto para que en celular sea rapidísimo).
- **Flags que entrega:** `flags: { carbonSeco: boolean, listaCompleta: boolean, itemsAtrapados: number }` (`carbonSeco: true` activa el bonus real en Cap. 2!).

---

### W4 · Cap. 3 «Poner la mesa» (`dist/saga/cap3-mesa.mjs` + `cap3-reglas.mjs`)
- **Fondo AAA:** `getBackdrop('cap3')` → `dist/saga/fondos/cap3-mesa.webp` (mesa en perspectiva 3/4 con mantel a cuadros rojo y blanco y 6–7 sillas de madera).
- **Anclas exactas de los 6 lugares sobre el mantel 16:9:**
  - Lado fondo-izquierda:
    - Lugar 1: `nx: 0.26, ny: 0.51`
    - Lugar 2: `nx: 0.40, ny: 0.43`
    - Lugar 3: `nx: 0.54, ny: 0.35`
  - Lado frente-derecha:
    - Lugar 4: `nx: 0.44, ny: 0.65`
    - Lugar 5: `nx: 0.58, ny: 0.55`
    - Lugar 6: `nx: 0.71, ny: 0.46`
  - Centro del mantel (fuentes compartidas):
    - Ensaladera: `nx: 0.49, ny: 0.50`
    - Panera / Jarra: `nx: 0.37, ny: 0.57`
- **Mecánica divertida y veloz (40 s):**
  - Bandeja de 4 botones táctiles grandes (`≥ 54 px`) anclada abajo-izquierda (dejando totalmente libre la esquina Privado abajo-derecha): **Plato + cubiertos**, **Vaso**, **Ensaladera**, **Panera**.
  - Cada lugar del mantel pide qué le falta con un globito claro; al seleccionar el ítem (o tocar directo si solo falta 1) vuela en arco hasta caer con squash/stretch sobre el mantel a cuadros.
  - **Evento estelar de Ze Lois:** cada ~8–10 s aparece la tarjeta vibrante de Ze Lois arriba-derecha diciendo *«¿Comiste, Luisa? ¿Comiste, Luisa?»*. Tocándola a tiempo respondés *«¡Sí, papá, ya comió!»*, sumando combo de calma y puntos extra.
- **Manifest de props pactados (`dist/saga/props/cap3/`):**
  - `plato_cubiertos.webp` — plato blanco con tenedor, cuchillo y servilleta en perspectiva 3/4.
  - `vaso_mesa.webp` — vaso con bebida fresca y hielo.
  - `ensaladera.webp` — bowl de madera con ensalada criolla colorida.
  - `panera.webp` — canastita de mimbre con rodajas de pan.
- **Flags que entrega:** `flags: { mesaLista: boolean, respuestasZeLois: number, lugaresCompletos: number }`.

---

### W5 · Cap. 6 «¿Quién lava los platos?» (`dist/saga/cap6-platos.mjs` + `cap6-reglas.mjs`)
- **Fondo AAA:** `getBackdrop('cap6')` → `dist/saga/fondos/cap6-bacha.webp` (bacha doble de acero inoxidable centrada bajo ventana arqueada al jardín, con mesada a izquierda y derecha).
- **Anclas exactas del lienzo 16:9:**
  - **Bacha izquierda (frotar con jabón):** centro `nx: 0.38, ny: 0.74` (`w: 0.22, h: 0.19`).
  - **Bacha derecha (enjuagar y sacar brillo):** centro `nx: 0.62, ny: 0.74` (`w: 0.22, h: 0.19`).
  - **Canilla central:** `nx: 0.49, ny: 0.53` (chorro de agua animable con Canvas + `audio.splash()`).
  - **Mesada izquierda (pila sucia):** `nx: 0.14, ny: 0.74`.
  - **Mesada derecha (escurridor brillante, encima de la zona segura):** `nx: 0.85, ny: 0.64` (NO bajar de `ny: 0.78` en la esquina derecha).
- **Mecánica táctil súper satisfactoria (40 s):**
  - Cola de 5 piezas icónicas del sábado: **Plato con chimichurri**, **Plato grasoso**, **Fuente de ensalada**, **Vaso con fernet**, y el jefe final: **¡La tabla del asado!**
  - En la bacha izquierda, el jugador frota con el dedo/mouse moviendo `esponja.webp` sobre las manchas (las manchas se van borrando de verdad mientras brotan burbujas iridiscentes en Canvas + `audio.splash()`).
  - Al llegar al 100 % limpio de espuma, un toque en la bacha derecha (o arrastrar hacia ella) enjuaga bajo el chorro con destello dorado y la pieza vuela al escurridor limpio (`audio.fanfare()` al completar la tabla final).
  - También incluir botón/atajo de teclado accesible (`Espacio` frota en ráfagas / `Enter` enjuaga) para que funcione perfecto sin mouse.
- **Manifest de props pactados (`dist/saga/props/cap6/`):**
  - `plato_sucio.webp` / `plato_limpio.webp`
  - `fuente_sucia.webp` / `fuente_limpia.webp`
  - `tabla_sucia.webp` / `tabla_limpia.webp`
  - `vaso_sucio.webp` / `vaso_limpio.webp`
  - `esponja_espuma.webp`
- **Flags que entrega:** `flags: { cocinaImpecable: boolean, piezasLavadas: number, tablaBrillante: boolean }`.

---

### W5 · Postal Final del Sábado (`dist/saga/postal.mjs`)
- **Contrato exacto que invoca `dist/saga/mapa.mjs`:**
  ```js
  export function mountPostal({ container, audio, cast, summary, onReplay, onBack }) {
    // devuelve { destroy() }
  }
  ```
- **Fondo AAA:** `getBackdrop('postal')` → `dist/saga/fondos/postal-atardecer.webp` (pérgola con guirnaldas al atardecer).
- **Diseño:**
  - Compone una tarjeta postal real `1280×720` con el fondo del atardecer, los retratos Pixar del elenco (`cast.listReady()` + fallbacks elegantes si alguno falta), total de estrellas (`summary.totalStars / summary.maxStars`), grilla con las 6 medallas logradas y 2 frases memorables del sábado (Ze Lois *«¿Comiste, Luisa?»* y *«¡Hay que compartir!»*).
  - **Botón «Descargar Postal (.png)»:** renderiza la postal a un `<canvas width="1280" height="720">` real y descarga `sabado-en-el-quincho-postal.png` (funciona offline sin backend).
  - **Botones «Volver al Mapa» (`onBack`) y «Jugar otro sábado» (`onReplay`)**, manteniendo libre la esquina Privado `165×56 px`.
  - Exportar además una función pura testeable en Node (`buildPostalModel(summary, castIds)`) y cubrirla en `tests/saga-cap6.mjs`.

---

## 4. Checklist de entrega antes de cerrar cada rama

1. `node --test tests/rutas.mjs tests/saga-contrato.mjs tests/saga-mapa.mjs <tu-test>` → **100 % verde**.
2. Cero modificaciones fuera de los archivos asignados a tu paquete (no tocar `dist/escena.mjs`, `dist/reglas.mjs`, `dist/saga/cap2-asado.mjs`, `dist/saga/mapa.mjs` ni `entrega-1`).
3. Actualizar el bloque `Continuidad` de `ESTADO.md` (sin negritas en `Rama de trabajo:`, `Commit base:` ni `En curso:` para que `ia-estado` los lea bien) y ejecutar `ia-estado`.
4. Commits chicos con archivos explícitos (nunca `git add -A`), **sin `git push`**.
