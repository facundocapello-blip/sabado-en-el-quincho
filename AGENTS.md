# AGENTS · Sábado en Garincito

> **Continuidad entre IA (obligatorio):** seguir `C:\Users\fcapello\work\PROTOCOLO-IA.md` (copia en `docs/PROTOCOLO-IA.md`).
> Antes de tocar código, leer este archivo y el bloque **«Continuidad»** de `ESTADO.md`.

## Auditoría en improvement/game-polish

Solo en esta rama, mantené los avances aislados de Pages. Guardá los cambios en la rama de mejora y omití la publicación continua descrita más abajo. Conservá main, la saga integrada y sus variantes. Antes de cambiar una mecánica, documentá el fallo y el criterio de aceptación.

En .claude/skills/ consultá party-game-fun-audit para ritmo, character-animation-audit para contactos, game-feel-director para respuesta, cartoon-art-director para composición y mobile-game-qa para regresión. Registrá el SHA probado, capítulo, gesto, evidencia y límites. Separá la emulación de una prueba física en Safari.

## Producto y límites
- **Juego:** web 3D en pantalla completa (PlayCanvas + GLB en `dist/`), para escritorio y celular horizontal.
- **Nombre del lugar:** se llama **Garincito**, sin artículo («en Garincito», «la parrilla de Garincito»). Ningún texto ni dibujo que vea el jugador dice «quincho»; sí quedan así la dirección web, el repositorio y los nombres internos.
- **Primera misión:** llevar la tabla de asado de la parrilla a la mesa por una de dos rutas (atajo o lado de la tele), con revancha inmediata donde Lois cambia de lado.
- **Límites cerrados:** miniaturas estilizadas inspiradas en la familia (en distribución privada; cualquier foto de referencia queda fuera del repositorio y solo se versionan los modelos estilizados y sus scripts), una sola acción contextual (`#action` / tecla `E`), sin cuentas ni persistencia.
- **Conservar lo que funciona:** la etiqueta `entrega-1` (`cd93606`) es el punto de vuelta verificado de la V1.

## Estructura
- `dist/` — sitio estático listo para servir/publicar (`index.html`, `estilo.css`, `juego.mjs`, `reglas.mjs`, `escena.mjs`, `cpu.mjs`, `modelos/`, `vendor/`).
- `arte/` — fuentes y scripts de generación/validación de arte (`ARTE.md`, `ELENCO.md`, `*.py`).
- `tests/` — pruebas automatizadas (`tests/rutas.mjs` con `node --test`, y pruebas visuales `tests/partida.cjs` / `tests/escena.cjs`).

## Reglas de trabajo
- Una tarea activa por rama; commits chicos y verificables.
- No agregar archivos a ciegas (`git add -A`); revisar `git status` y agregar por nombre (nunca subir `Capellos Game/` ni fotos reales).
- **Publicación continua en GitHub Pages (autorizada por Facundo el 2026-12-16):**
  - Repo público: `https://github.com/facundocapello-blip/sabado-en-el-quincho`
  - URL viva (auto-actualizable desde `saga/w1-mapa-y-cap5`): `https://facundocapello-blip.github.io/sabado-en-el-quincho/` (redirige a `./dist/`).
  - **Obligatorio para todas las IAs:** después de cada avance verificado con pruebas en verde, hacer commit y `git push origin saga/w1-mapa-y-cap5` para mantener la última versión publicada en vivo para probar desde el celular. Conservar `main` y la etiqueta `entrega-1` intactas como rollback de V1.
- Correr pruebas antes de cerrar cualquier cambio:
  - Lógica y rutas: `node --test tests/rutas.mjs`
  - Revisión visual/HUD en escritorio (`1280×720`) y móvil horizontal (`844×390`), contemplando el margen inferior derecho de la barra flotante «Privado» de ChatGPT Sites (`~165×36 px` con `20 px` de margen, hasta `56 px` desde el borde inferior).
