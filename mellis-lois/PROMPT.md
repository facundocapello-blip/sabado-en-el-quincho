# Prompt para seguir «Las mellis y Lois»

Copiá todo lo que está abajo de la línea.

---

Vas a continuar «Las mellis y Lois», un juego web corto de un toque, para celular acostado. El trabajo no es agregar cosas: es que **se sienta bien**. La versión 1.0.1 funciona, pero a Facundo, el dueño del proyecto, no lo convenció.

## Lo que dijo Facundo (esto manda)

> «no es feel game good el juego... se mueven muy rápido las mellis, el perro no termina de convencer»

Las pruebas automáticas pasan y las mediciones dan 60 cuadros por segundo. Eso no alcanza y no es el problema: no respondas a esta crítica con más optimización.

## Dónde está

- Jugar: https://facundocapello-blip.github.io/sabado-en-el-quincho/mellis-lois/ (la portada muestra el número de versión)
- Repo: https://github.com/facundocapello-blip/sabado-en-el-quincho, rama `saga/mellis-lois`, carpeta `mellis-lois/`. No hace falta nada de afuera de esa carpeta.
- Leé primero `AGENTS.md` (raíz) y `mellis-lois/DIAGNOSTICO.md`.

## Cómo se juega

Ema y Valen piden comida con un anillo que se llena; tocarlas en la zona dorada suma más. Si tocás antes o tarde, la comida vuela y Lois, la perra, salta a robarla. Además hay que atajar un vaso, frenar un tenedor y darles pizza a las dos juntas. Termina cuando Kichi se enoja del todo.

## Punto de partida: datos del código

**Mellis** (`src/mellis.mjs`, función `avanzar`; tiempos en `src/reglas.mjs`)
- Comiendo: `sin(e*17)`, unos 5 rebotes por segundo.
- Enojadas: cabeceo `sin(e*24)`, casi 4 vaivenes por segundo.
- Pidiendo: `sin(t*(7+6a))`, de 2 a 4 rebotes por segundo, y al final un temblor `sin(t*43)`, casi 7 por segundo.
- Cambio de gesto: corte seco a los 37 ms, sin preparación. Antes era un fundido que mostraba dos caras; el corte lo resolvió, pero puede haber sumado brusquedad.
- Ritmo: cada pedido dura de 2 s a 1 s, con descansos de 0,2 a 1 s, y las dos pueden pedir a la vez.
- Visto en la versión publicada: a los 6 segundos de empezar, sin tocar nada, la barra de Kichi ya pasó la mitad, hay un vaso cayendo, Lois saltando y dos carteles encimados («¡Se cansó!» y «¡Al piso!»). Es demasiado para alguien que recién abre el juego.

**Lois** (`src/lois.mjs`)
- Son cuatro dibujos (sentada, agachada, trote, salto) deformados con huesos. Entre dibujo y dibujo hay un corte con las caras alineadas: no existen poses intermedias.
- Robo completo: alerta 0,08 s, agacharse 0,165 s, salto 0,52 s, caída 0,2 s, masticar 0,55 s.

Hipótesis para comprobar, no certezas: las mellis repiten un vaivén mecánico y parejo en vez de tener pausas; pasan demasiadas cosas a la vez para poder mirarlas; a Lois le faltan poses intermedias y se nota el muñeco deformado; las reacciones son todas igual de fuertes, así que ninguna se destaca.

## Qué hacer, en este orden

1. **Jugá la versión publicada** en un teléfono, o en 844×390 con toque. Grabala y mirala a velocidad normal. Anotá los tres momentos que peor se sienten.
2. **Mellis más calmas.** Primero la animación y después el ritmo del juego, por separado, para saber qué mejoró. Movimientos de bebé: amplios, con peso, con pausas quietas entre gesto y gesto, y desfasados entre las dos. Punto de partida sugerido: bajar las frecuencias a la mitad o menos, sacar el temblor y preparar cada cambio de gesto.
3. **Primer minuto más amable.** Que al principio pida una sola melli por vez y que haya tiempo de ver la reacción antes del pedido siguiente.
4. **Lois.** Definí primero qué falla: dibujo, tiempos o actuación. Probá pausas más largas para mirar la comida, mirar al jugador y disfrutar el robo. Si el límite son los cuatro dibujos, decilo y presentá la lista exacta de poses que habría que pintar, en vez de seguir deformando.
5. **Respuesta al toque.** Cada acierto tiene que sentirse claro y rico; cada error, gracioso y no castigador. Una reacción principal por evento, no cinco.
6. **Dos variantes, A (tranquila) y B (intermedia)**, elegibles con `?v=a` y `?v=b`, para que Facundo las compare. Él elige.

## Cuándo está terminado

Cuando Facundo lo juega y dice que se siente bien. Antes de mostrárselo:
- Un video de la versión 1.0.1 contra la nueva, a velocidad normal.
- Alguien que no lo conozca entiende qué hacer en los primeros 10 segundos, sin explicación. Si no lo probaste con nadie, decilo.
- `npm run probar` pasa y no hay errores de consola.

## Reglas

- Trabajá solo en `mellis-lois/`, en la rama `saga/mellis-lois`. No toques los otros capítulos ni las otras versiones publicadas.
- No subas fotos reales de la familia ni generes imágenes de ella en servicios externos sin permiso de Facundo.
- Decidido por Facundo: primero el cartel «¡Hay que compartir!», después aparece la pizza y, recién cuando comparten, los besos salen hacia arriba. No cambiar ese orden.
- Conservá lo que ya anda: un toque, dos mellis, sin cuentas, un solo archivo sin pedidos a la red, y una sola Lois en pantalla en cada cuadro.
- No digas «listo» ni «mejor» por una medición. Contá qué cambiaste, qué sentiste al jugar y qué no probaste.

## Cómo trabajar

```
cd mellis-lois
npm install
npm run armar      # genera publicar/index.html
npm run probar     # reglas, tamaños y sonido (usa Microsoft Edge)
```

- Mirar cuadro por cuadro: `node pruebas/hoja.cjs salida.jpg`
- Cámara lenta: agregar `?lento=0.25` a la dirección.
- Rehacer los dibujos (solo si cambian): `python rig/armar_rig.py` y `python rig/utileria.py` (numpy, opencv-python, pillow).
- Si agregás un cartel sobre el juego, sumalo a `ensayo()` en `src/juego.mjs`; si no, frena la primera vez que aparece.

## Publicar

1. Subí `version` en `package.json`. Así todos saben qué versión están jugando.
2. `npm run armar && npm run probar`, commit y `git push origin saga/mellis-lois`.
3. `gh workflow run pages.yml --ref saga/cine-astra` (el push solo no publica). Hace falta permiso de escritura en el repo.
4. Abrí el link y confirmá que la portada muestra la versión nueva.
