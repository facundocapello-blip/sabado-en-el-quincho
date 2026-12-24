# ¿Seguimos por la web o pasamos a Godot? · 24/12/2026

**Recomendación: seguir en la web.** Lo que le falta al juego es actuación, consecuencias y unir lo que ya está hecho. Godot no resuelve nada de eso y hace esperar mucho más para jugar.

Probé tres mejoras en una copia. Funcionan juntas y no están publicadas.

## Godot contra la web, medido

Pasé el capítulo 5 a Godot 4.8 con los mismos modelos y las reglas de movimiento, Lois y pelota, y lo exporté para navegador.

| | Web actual (piloto) | Godot |
|---|---|---|
| Descarga hasta poder jugar | 2,3 MB | 11,7 MB |
| Espera hasta poder jugar, primera vez | 12 a 14 s | 110 s |
| Cuadros por segundo | 45 a 51 | 26 |
| Memoria del navegador | 366 a 368 MB | 489 MB |

Medido en esta PC, en Chrome, a la misma resolución y con internet de 10 Mbps. Son tres mediciones de la web y una de Godot.

Cómo leerlo:
- De los 110 s, 85 son Windows preparando los efectos gráficos. **En un iPhone puede tardar mucho menos: no lo probé.** La descarga cinco veces mayor sí es igual en cualquier equipo.
- La escena de Godot es una prueba rápida, sin carteles, sonido ni luz afinada. Con trabajo se vería mejor que en la foto.
- La documentación de Godot avisa que Safari tiene problemas propios con sus juegos web y recomienda otros navegadores. En iPhone hay que jugarlo sí o sí con el motor de Safari.
- Pasarse obliga a rehacer seis capítulos, el mapa, la postal y las cinemáticas antes de sumar algo nuevo.

![Los mismos modelos en Godot y en la web](capturas/godot-contra-web.webp)

**Cuándo conviene Godot:** en un juego para instalar en la compu, con controles y dos jugadores. Es el caso de Hilo y Botón, que ya está ahí. Otros motores web tampoco cambian el problema: los capítulos 2 y 4 ya corren a 60 cuadros casi todo el tiempo.

## Las tres mejoras, probadas

### 1. El asador en su parrilla (capítulo 2)
El capítulo se llama «Aplauso para el asador» y el asador era una tarjetita. En `/asado/` ya estaba dibujado con ocho reacciones. Ahora está parado atrás de la mesada: mira, da vuelta, prueba, festeja y se asusta cuando Lois roba.

- Suma 258 KB. No toca las reglas. Corre a 57 cuadros, igual que antes.
- Es el cambio que más se nota de los tres.
- **Falta decidir Lale o Ale:** este dibujo tiene otra cara que el de la tarjeta final.

![Antes y después del capítulo 2](capturas/cap2-asador.webp)

### 2. Unir lo que ya está hecho y no se ve
Hay dos trabajos terminados fuera de la saga: los efectos de golpe, temblor y vibración, y el capítulo 5 con personajes articulados, cámara más cercana y un personaje que camina casi 50 % más rápido.

- Al unirlos choca un solo archivo, en el temblor de la cámara. El capítulo 5 sigue a 60 cuadros, igual que hoy (medido con el personaje quieto).
- Al unirlos cometí un error que trababa el capítulo al patear. Las 174 pruebas automáticas no lo vieron; jugar en Chrome, sí. Hay que sumar esa prueba.

![Capítulo 5: publicado y piloto](capturas/cap5-hoy-piloto.webp)

### 3. Que apretar todo no gane (capítulo 4)
> **Corrección del 24/12, más tarde:** la tabla de abajo contaba un toque que la pantalla no permite. Con los toques reales, esta versión de la regla todavía dejaba sacar 2★ apretando todo. Se cambió por otra; los números válidos están en `ESTADO.md`, en D1.

Hoy, apretar todos los botones sin mirar da 3★ siempre. Con la regla nueva, un toque de más se perdona; si insistís, las mellis se tientan, no te hacen caso y Kichi se enoja.

| 400 partidas simuladas de cada tipo | Hoy | Con la regla |
|---|---|---|
| Apretar todo | 3★ en 100 % | 1★ en 100 % |
| Jugador medio | 3★ en 74 % | 3★ en 74 % |
| Jugador medio que toca de más cada 3 s | 3★ en 88 % | 3★ en 87 % |

A quien juega leyendo la pantalla no le cambia nada. Falta el dibujo de las mellis tentadas: por ahora sale el cartel «¡Ji, ji!» de siempre.

**Comprobado con las tres juntas:** 174 de 174 pruebas. En Chrome con toque emulado, un robot ganó los seis capítulos, pidió revancha, perdió y salió: 18 de 18 estrellas guardadas y sin errores. Falta iPhone y Android de verdad.

## Cómo está el juego hoy

Notas mías, con el mismo criterio que ayer. Solo cambian donde hubo arreglos o una prueba.

| Capítulo | Ayer | Hoy, publicado | Con las tres mejoras |
|---|---|---|---|
| 1. Carbón | 5,8 | 5,8 | 5,9 |
| 2. Asador | 5,2 | 5,7 | 6,6 |
| 3. Mesa | 4,7 | 4,7 | 4,8 |
| 4. Mellis | 5,7 | 5,7 | 6,0 |
| 5. A la mesa | 5,9 | 6,0 | 6,7 |
| 6. Platos | 5,2 | 5,2 | 5,2 |
| **Promedio** | **5,4** | **5,5** | **5,9** |

La última columna es una estimación.

### Qué sigue flojo después de esto
1. **Capítulo 5:** el cartel dice qué camino tomar. Un robot que no esquiva a Kichi gana 2 de 8 combinaciones, justo las del atajo que el cartel anuncia. Hay que leer el peligro en Lois y Kichi (D2).
2. **Capítulo 3:** no hay forma de equivocarse (D4).
3. **Capítulo 6:** nadie lava y la pregunta del título no se contesta (D5). El camino es el mismo que con el asador: poner a la persona.
4. **Tirón al empezar los capítulos 2 y 4** (0,2 a 0,6 s): no es el código del juego, es la placa gráfica dibujando toda la pantalla de golpe. Se puede preparar detrás de la tarjeta de inicio.
5. **Pausa** en los capítulos 1, 2, 3, 4 y 6 (E4).

## Orden sugerido
1. Asador en su parrilla.
2. Regla del capítulo 4, con el dibujo de las mellis tentadas.
3. Efectos y capítulo 5 articulado.

Cada uno por separado, con su prueba y su vuelta atrás, en las cuatro copias publicadas.

## Para repetir las pruebas
- Las tres mejoras están en la rama local `prueba/mejoras-20261224` (`b1377bb`), que sale de `551f8de`. No está en GitHub ni publicada. Es para mirar, no para integrar tal cual.
- `pruebas/medir.cjs` compara carga y cuadros; `pruebas/robot4.mjs <dist>` simula el capítulo 4; `pruebas/rutas5.mjs <dist>` prueba los caminos del 5; `pruebas/tiron.cjs <dist> cap2,cap4` busca el tirón.
- `godot/` tiene el código de la prueba. Los modelos salen de `dist/modelos/` de `cap5/rig-piloto`.
- Fuentes: [exportar Godot a la web](https://docs.godotengine.org/en/latest/tutorials/export/exporting_for_web.html) y [cambios de Godot 4.3 para web](https://godotengine.org/article/progress-report-web-export-in-4-3/).
