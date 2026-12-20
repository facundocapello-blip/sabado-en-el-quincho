# Las mellis y Lois: diagnóstico de la versión 1.0.1 (2026-12-20)

**Opinión de Facundo después de jugarla:** las mellis se mueven muy rápido, Lois no termina de convencer y el juego no se siente bien. Lo de abajo es solo la parte técnica; el plan está en `PROMPT.md`.

## Qué se arregló en la última vuelta
- **El tirón.** Tenía dos causas, vistas con la traza de Edge: abrir el audio al tocar «¡A la mesa!» (130 a 330 ms) y la primera aparición de cada cartel, cuando la placa de video prepara cómo dibujarlo (85 a 290 ms). Ahora las dos cosas pasan durante «Cargando…».
- **La Lois doble.** Ya no hay fundido entre poses: el cambio es un corte limpio, con las caras alineadas. Lo mismo con los gestos de las mellis.
- **Los recortes.** El apoyapiés de Valen recuperó el color de madera y se alisó el contorno de las sillas. Los dibujos originales no se tocaron.

## Medición
En esta PC, con cargador, jugando de verdad. «Antes» y «Primera vuelta» son una corrida; «Ahora», tres.

| | Antes | Primera vuelta | Ahora |
|---|---|---|---|
| Tiempo por cuadro, mediana | 16,7 ms | 16,7 ms | 16,7 ms |
| El 1 % más lento tarda al menos | 232 ms | 19,6 ms | 17,4 a 21,6 ms |
| Peor tirón, pasado el arranque | 1145 ms | 275 ms | 21 a 44 ms |
| Procesador 4× más lento: peor tirón | 622 ms | 265 ms | 98 a 155 ms |

## Qué falta
- Probarlo en un teléfono real y escucharlo. El audio arranca con el toque y da señal, pero nadie lo oyó.
- Al empezar la partida, al pasar de la portada al juego, queda un frenazo de 145 a 324 ms.
- La carga hace más trabajo. Cuánto más tarda no quedó claro: en esta PC varió de 4 a 9 s en las dos versiones.
- A batería, o cada tanto, aparece algún tirón sin trabajo del juego. En una página casi vacía también pasó una vez (230 ms).
- El dibujo de las mellis sigue siendo chico (353 px de alto).

