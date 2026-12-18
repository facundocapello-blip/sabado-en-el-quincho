# Etapa 1 · Las mellis — plan de implementación

> **Para quien lo ejecute:** usar superpowers:executing-plans, tarea por tarea. Los pasos usan casillas (`- [x]`).

**Goal:** la escena de las mellis, jugable con un toque en una página propia, para que Facundo pruebe el toque en su iPhone.

**Architecture:** reglas puras y determinísticas en un módulo; la vista dibuja ese estado y consume sus eventos. Una página aparte monta la escena. Ningún archivo del juego actual se modifica.

**Tech Stack:** ESM nativo sin build, DOM + Web Animations, `node --test`, Playwright con Chrome, Python + Pillow/OpenCV para recortar arte.

**Spec:** `docs/superpowers/specs/2026-12-18-sabado-en-un-minuto-design.md` (secciones 3, 4 · Escena 3, 6, 7, 8 · etapa 1, 9)

## Global Constraints

- Rama `saga/minuto`, carpeta `proyectos/Sabado-minuto`. No escribir en `local/` de la carpeta principal, ni en otras ramas. Sin push.
- Un toque en cualquier parte; cuenta al apoyar el dedo. Clic, Espacio o Enter en computadora. Esc pausa, M silencia.
- Cada bocado se resuelve una sola vez. Sin game over, estrellas ni puntaje.
- Lienzo 16:9 centrado; lo importante entre 8–92 % del ancho y 13–82 % del alto.
- Tiempos: ida y vuelta 1,6 s; −8 % cada vez que come Ema, tope 1,3 s; aviso 0,5 s; espera 2,2 s; remate 2,2 s por vuelta y 3,5 s de límite. Acierto: último 25 % del recorrido. Centro: 45 %.
- Panza provisoria: 0 · 1–2 · 3–4 · 5 o más errores.
- Todo se entiende sin sonido y sin vibración. Movimiento reducido: sin temblor, pausas ni zoom.
- Nada de comida ni objetos dibujados con formas simples: siempre `.webp`.

## Review Focus

1. Dos dedos a la vez: un solo resultado.
2. Volver de otra app o girar el teléfono a mitad de un bocado: queda en pausa y no se pierde el bocado.
3. Tocar mientras mastican o antes de que abran la boca: no castiga ni adelanta nada.
4. Jugar varias veces seguidas: sin restos en pantalla ni sonidos duplicados.
5. Safari con barras (alto ~330 px): nada importante queda cortado.

---

### Task 1: Reglas

**Files:** Create `dist/saga/minuto/mellis-reglas.mjs` · Test `tests/minuto-mellis.mjs`

**Interfaces — Produces:**
- `REGLAS` (constantes de arriba), `crearMellis({ seed = 2026, muestra = true }) → s`
- `avanzar(s, dt) → void`, `tocar(s) → 'acierto' | 'error' | null`, `sacarEventos(s) → Evento[]`
- `posCuchara(s) → −1 (Ema) .. 1 (Valen)`, `enZona(s) → boolean`, `nivelPanza(errores) → 0..3`
- `s.fase`: `muestra | aviso | bocado | reaccion | avisoCompartir | compartir | remate | fin`; además `s.edad`, `s.quien`, `s.orden`, `s.errores`, `s.manchas.{ema,valen}`, `s.periodo`
- Eventos: `muestra, aviso, abre, acierto, pure, fastidio, compartir, beso, fin`, con `quien` cuando corresponde

- [x] Escribir las pruebas: orden de 6 sin 3 iguales seguidas; misma semilla, misma partida; borde 0,75 de la zona; acierto, puré y fastidio; un solo resultado por bocado; toque ignorado fuera de `bocado`/`compartir`; aceleración con tope; compartir bien, mal y por tiempo; partida sin tocar = 7 errores; un `dt` enorme no saltea bocados; tocar sin parar rinde peor que jugar mirando en 200 semillas.
- [x] `node --test tests/minuto-mellis.mjs` → falla porque falta el módulo
- [x] Implementar
- [x] `node --test tests/minuto-mellis.mjs` → todo pasa
- [x] Commit

### Task 2: Arte derivado

**Files:** Create `arte/minuto_props.py`, `dist/saga/props/minuto/{valen_senala_ema,valen_yo,pure_mancha,lois_panza0,lois_panza1,lois_panza2,lois_panza3}.webp`

**Produces:** Valen del mismo tamaño y anclaje que `valen_idle.webp`; las 4 panzas con el mismo lienzo y las patas en el mismo lugar.

- [x] Componer Valen desde `valen_idle`, `valen_hungry` y sus poses de pie; puré desde `cuchara_pure`; panzas deformando `lois/pose1`
- [x] Mirar la lámina ampliada: sin brazos de más, cortes visibles ni bordes sucios
- [x] Commit

### Task 3: Escena y página

**Files:** Create `dist/saga/minuto/mellis-escena.mjs`, `dist/minuto/index.html` · Test `tests/minuto.cjs`

**Interfaces — Consumes:** todo lo de Task 1; `createAudio()`, `createFeel()`, `prefersReducedMotion()`, `getBackdrop('cap4')`.
**Produces:** `montarMellis({ container, audio, seed, muestra, onSalir }) → { destroy(), estado }`

- [x] Escribir `tests/minuto.cjs [escritorio|movil|safari|reducido]`: partida completa mirando (0 errores) y sin tocar (7); dos dedos; pausa que congela; girar pausa; 5 revanchas sin nodos de más; elementos clave dentro de pantalla; consola limpia; capturas en `local/`
- [x] Correrlo → falla porque falta la página
- [x] Implementar
- [x] Los cuatro modos pasan; revisar las capturas a ojo
- [x] Commit

### Task 4: Cierre

- [x] `node --test tests/*.mjs` completo, sin regresiones sobre las 158
- [x] Repasar el diff completo contra el diseño
- [x] Actualizar `ESTADO.md` de la rama y commit. Sin push: publicar el link necesita el OK de Facundo
