# Tareas · Sábado en el quincho

Actualizado el 24 de diciembre de 2026. El detalle de cada código está en [el plan de corrección](auditoria-2026-12-23/PLAN-DE-CORRECCION.md).

## Cómo venimos

De las 31 tareas del plan, 9 están publicadas, 1 está probada en una copia y 1 (A4, los dibujos) está publicada en parte. Las otras 20 no empezaron. El juego se puede jugar entero. Todavía le falta desafío, y nadie lo probó en un celular de verdad.

Nota: 5,4 el 23 de diciembre; 5,5 antes de publicar a Lale en su parrilla. Es criterio de Claude, no una medición con personas.

## Hecho y publicado

| Código | Qué cambió para quien juega |
|---|---|
| E1 | La carne del capítulo 2 ya no desaparece al darla vuelta |
| E2 | Las estrellas se guardan al terminar, aunque salgas sin tocar «¡Seguir!» |
| E3 | Al perder el capítulo 5 podés volver al mapa |
| A2 | Lale está en su parrilla y reacciona. Detalle pendiente: todavía hay unas pinzas que se mueven solas sobre la carne |
| D1 | En el capítulo 4, apretar todo sin mirar ya no gana: da 1★ |
| D2 | En el capítulo 5, el camino se elige mirando qué quiere Lois, no leyendo un cartel |
| V3, E7 y textos | Letra legible, un solo botón principal, y en Campaña la postal espera a los seis capítulos |
| E4 | La misma pausa en todos los capítulos, también en el 5 |
| A4, en parte | Lois, Luisa, Mery y Martu tienen dibujos nuevos en los capítulos 2 a 5 y en la postal. Faltan tres: uno de Luisa, uno de Mery y uno de Martu |

También se hizo la auditoría completa y la prueba de Godot. Conclusión: seguir en la web.

## Probado, sin publicar

| Código | Qué es | Qué falta |
|---|---|---|
| E8 | Sumar los efectos de golpe y el capítulo 5 con personajes articulados | Que Facundo apruebe la versión del enlace de prueba |
| Personajes | Los 11 rehechos y animados en los seis capítulos, el mapa y las cinemáticas. En el enlace de prueba, con las seis cinemáticas en video | El OK de Facundo para publicar, y probarla en un celular real |

## Le toca a Facundo

| Orden | Tarea | Qué destraba |
|---|---|---|
| 1 | Jugar 10 minutos en un iPhone, en horizontal y con sonido (E9). Si hay un Android, también | Saber si el juego anda de verdad donde se va a jugar |
| 2 | Mirar jugar a 4 a 6 personas de la familia, sin ayudar (D8). [Guía de la prueba](auditoria-2026-12-23/AUDITORIA-INTEGRAL.md#prueba-familiar-propuesta) | Qué capítulo queda, cuál se ajusta y cuál se rehace |
| 3 | Mirar el enlace de prueba (personajes nuevos y las seis cinemáticas en video) y decir si pasa a la dirección principal | E8, A1 y V5. Hoy la dirección principal no tiene cinemáticas |
| 4 | Decidir si Lois es macho o hembra. Hoy la saga dice «¡Buen perro!» y «tocalo» | A3 |
| 5 | Mirar a Luisa, Mery y Martu en el juego y decir si se las reconoce. Se dibujaron por descripción | A4 |
| 6 | Decidir quién hace los dibujos que faltan. Claude no gasta créditos sin permiso | A1, A4, A6 y A7 |

Cada publicación necesita además su OK.

## Le toca a Claude

### Puede empezar ya, en este orden

1. **E6** · Sacar el tirón al empezar los capítulos.
2. **D4** · Capítulo 3: que se pueda errar.
3. **D5** · Capítulo 6: que lave quien peor cocinó, atajó o sirvió.
4. **D3, D6 y D7** · Final del capítulo 1, estrellas más exigentes y consecuencias entre capítulos.
5. **Restos chicos** · «Revancha» en el capítulo 5: la propuesta es «Otra vuelta» en todos. La prueba de la pausa del capítulo 5, que en esta PC suelta la tecla demasiado rápido.
6. **E5** · Reloj fiel en equipos lentos.
7. **E8, primera parte** · Sumar los efectos y el capítulo 5 articulado. Después, **A5 y V2**: final en la mesa y luz del 3D.
8. **V1, V4, V6 y V7** · Bordes blancos, sonido, detalles y pantalla completa.

Después de la prueba familiar este orden puede cambiar.

### Espera a Facundo

- **Versión del enlace de prueba:** cierre de E8, A1 y V5.
- **Lois:** A3.
- **Figuras o dibujos nuevos:** A1, A4, A6 y A7.

## Textos para corregir

Revisión del 24 de diciembre sobre la saga publicada.

| Dónde | Hoy | Problema | Propuesta |
|---|---|---|---|
| Capítulo 5, al perder | «Dejá la pelota quieta y tomá el atajo.» | Da la solución | «Lois te vio venir. Mirá para dónde corre antes de salir.» (va con D2) |
| Capítulo 5, jugando | «Lois está en la tele. ¡Atajo libre!» | Elige por vos | «Lois fue a la tele.» (va con D2) |
| Capítulo 4, con 2★ | «Un poco más rápido y salen las 3 estrellas.» | Invita a apretar sin mirar | «Mirá quién pide primero y salen las 3 estrellas.» (hecho y publicado con D1) |
| Volver a jugar | «Otra vuelta» en los capítulos 1, 2 y 4, «Revancha» en el 5 y «Otra tanda» en el 6 | Tres nombres para lo mismo | «Otra vuelta» en todos |
| Postal | «Descarga iniciada · PNG de 1280 × 720» | Dato técnico | «Postal guardada en tus descargas» |

## Reglas para no pisarnos

- Una tarea por vez, en rama propia, con una prueba que falle primero.
- Nada se publica sin el OK de Facundo.
- No se borran ramas, copias ni versiones.
- Cuando algo se termina, se actualiza este archivo y `ESTADO.md`.
