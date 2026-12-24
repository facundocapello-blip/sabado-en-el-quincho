# Auditoría integral · Sábado en el quincho · Operación Asado

Fecha: 23/12/2026. Etapa de diagnóstico: no se modificó ningún juego, rama publicada ni versión.

## Veredicto

El juego funciona y se ve bien en una captura, pero todavía le falta juego. La base técnica es sana: ni un error de consola y todas las pruebas del repositorio en verde. Lo que falta es que las decisiones importen, que los protagonistas estén en su propio capítulo y que todo parezca del mismo mundo.

**Promedio general: 5,4 de 10.** Primera tarea recomendada: **E1, que la carne no desaparezca al darla vuelta**.

## Puntajes

Se puntúa la versión publicada con cinemáticas de Astra, que comparte los seis capítulos con la raíz. «Rendimiento» vale para Chrome en una notebook: falta el iPhone. «Diversión potencial» es criterio de diseño, no una medición con personas.

| Capítulo | Gráficos | Animaciones | Jugabilidad | Diversión potencial | Game feel | Coherencia narrativa | Interfaz | Rendimiento | Rejugabilidad | Promedio |
|---|---|---|---|---|---|---|---|---|---|---|
| 1. ¡Falta el carbón! | 7 | 6 | 6 | 5 | 6 | 6 | 6 | 7 | 3 | **5,8** |
| 2. Aplauso para el asador | 7 | 2 | 5 | 6 | 5 | 5 | 6 | 7 | 4 | **5,2** |
| 3. Poner la mesa | 6 | 3 | 4 | 3 | 5 | 5 | 5 | 8 | 3 | **4,7** |
| 4. ¡Quilombo con las mellis! | 6 | 6 | 4 | 7 | 6 | 5 | 6 | 7 | 4 | **5,7** |
| 5. ¡A la mesa! | 7 | 4 | 6 | 6 | 6 | 5 | 6 | 8 | 5 | **5,9** |
| 6. ¿Quién lava los platos? | 7 | 4 | 5 | 5 | 7 | 3 | 7 | 7 | 2 | **5,2** |

## Hallazgos principales

| # | Gravedad | Hallazgo | Evidencia |
|---|---|---|---|
| H1 | Crítico | La carne desaparece al darla vuelta (cap. 2) | `cap2-reglas.mjs:334` avisa el giro sin el punto de cocción y `cap2-asado.mjs:657` lo lee igual. Queda un valor inválido y el corte no se dibuja en toda la segunda cara. Está en las cinco ramas revisadas de la saga. Reproducido en Chrome y WebKit; con el dato agregado solo en la prueba, la carne se ve. |
| H2 | Crítico | Las estrellas se pierden si no se toca «¡Seguir!» | El resultado se guarda recién al avanzar. En 1, 2, 3, 4 y 6, terminar y salir con la flecha o Escape deja 0/18; en el 5 pasa lo mismo si después de ganar se toca «Revancha». Con «Otra vuelta», una partida de 3★ seguida de una peor guarda la peor (caps. 1, 2 y 3). El mapa sabe conservar la mejor (`contrato.mjs:202`), pero nunca se entera. |
| H3 | Crítico | Aporrear gana el capítulo 4 | Tocar todos los botones cada 0,2 o 0,5 s da 3★ en el 100 % de 400 simulaciones (95 puntos) y en una partida real. Un jugador medio saca 88,8. |
| H4 | Alto | Sin pausa en cinco capítulos | Solo el 5 tiene botón. En los demás, Escape sale al mapa sin avisar y perder el foco no frena el reloj. Al ocultar la pestaña sí se detiene. |
| H5 | Alto | Perder en el capítulo 5 encierra | La tarjeta ofrece solo «Revancha» y Escape no la cierra. Para salir hay que empezar otra partida. |
| H6 | Alto | El reloj miente si el equipo se atrasa | Los capítulos 2, 4 y 6 descartan todo lo que pase de 0,1 s por cuadro. En WebKit de escritorio, a unos 4 fps, el reloj corrió a 0,20–0,24×. |
| H7 | Alto | Dos mundos visuales | Cinco capítulos parecen película animada y el 5 parece juguete. Kichi cambia el color de pelo y Lois la raza. |
| H8 | Alto | Protagonistas ausentes | Lale no está en su parrilla, Cepi no está en su bacha, Kichi es una tarjeta y Luisa, dos letras. Los objetos se mueven sin manos. |
| H9 | Alto | Las estrellas no distinguen | Un jugador torpe saca 3★ en el 54 % de las partidas del 1 y en el 58 % de las del 2. En el 3, jugar al azar da 2★. En el 5, toda victoria da 3★. |
| H10 | Medio | Casi nada cambia entre partidas | Orden fijo en 1, 3, 4 y 6. En el 2 la semilla solo mueve a Lois. |
| H11 | Medio | Las consecuencias entre capítulos no se sienten | El carbón mojado resta 6,6 puntos de 100 y casi no cambia las estrellas (3★ en 97 % contra 99 %); la mesa lista suma un punto, el asado a punto es solo un cartel en el 5 y nada llega al 6. |
| H12 | Medio | Sonido pobre | Todo es sintético. Durante la partida no hay música, solo un rumor cada 5,4 s. El clic de interfaz cubre 7, 9 y 11 llamadas en los capítulos 1, 2 y 4. |
| H13 | Medio | Tirón al empezar | Un cuadro de 267 a 533 ms en los capítulos 1, 2, 4 y 6. Ninguno en 3 y 5. |
| H14 | Medio | Textos por debajo de 12 px | Bandeja del 3 (8 px), mapa (10 px) y listas o tarjetas de 1, 2, 4 y 6 (11 px), medido a 932×430. |
| H15 | Bajo | Mesa de 6 y mesa de 10 | El capítulo 3 pone seis lugares; en el 5 hay diez. |
| H16 | Bajo | La postal se abre vacía en Campaña | `mapa.mjs:387` no consulta si está lista. |

## Capítulo por capítulo

### 1. ¡Falta el carbón! — 5,8

Es el capítulo mejor animado: Cepi corre, esquiva y festeja. Pero la decisión se termina a los 15 segundos y la partida dura 40.

- **Jugabilidad funcional:** Funciona completo: se juega con toque, avisa los peligros y registra el resultado.
- **Diversión real:** A los 13–15 s la lista está completa. Los 25 s restantes son «Sumá extras», sin nada en juego. El orden de los 21 productos es siempre el mismo.

| Pregunta | Respuesta |
|---|---|
| ¿Se entiende solo? | Sí. Los avisos «¡CORRETE!» y «¡Esquivá!» y la marca en la vereda se leen a tiempo. |
| ¿Hay una decisión? | Una sola: ir al producto o esquivar la bolsa mojada. Desaparece al completar la lista. |
| ¿Es justo? | Demasiado amable. Con 5 bolsas mojadas y 3 de 5 productos dio 2★, y la tarjeta igual felicita por el carbón seco. |
| ¿Ganar satisface? ¿Perder da risa? | Ganar, sí. Perder no: el error es un texto «¡Se escapó!» y Cepi no reacciona con humor. |
| ¿Dan ganas de revancha? | Poco: la segunda partida es idéntica. |

| Criterio | Nota | Por qué |
|---|---|---|
| Gráficos | 7 | Fondo de almacén muy bueno y Cepi integrado con su sombra. Los productos flotan y los textos se superponen con el toldo. |
| Animaciones | 6 | Ciclo de carrera de 4 cuadros, esquive, atrapada y festejo. Nadie tira los productos: salen solos de los puestos. |
| Jugabilidad | 6 | Controles directos y avisos claros. Tocar todo sin esquivar da 2★ en el 100 % de 400 simulaciones. |
| Diversión potencial | 5 | Buen arranque, final vacío. |
| Game feel | 6 | Atrapar tiene destello, texto y sonido. El mismo sonido corto se reutiliza para casi todo. |
| Coherencia narrativa | 6 | El carbón se conecta con el capítulo 2, aunque el premio casi no se nota: el jugador medio saca 3★ en el 99 % con carbón seco y en el 97 % con mojado. |
| Interfaz | 6 | En el resultado, «¡Seguir!» y «Otra vuelta» son del mismo color. La lista mide 11 px. Pide teclado en un celular. |
| Rendimiento | 7 | Fluido (16,7 ms por cuadro) salvo un tirón de 533 ms al empezar, que baja el promedio a 39 fps. |
| Rejugabilidad | 3 | Orden fijo, sin semilla visible y sin meta después de las 3★. |

![Aviso «¡Esquivá!» con la marca roja en la vereda: el mejor aviso de peligro del juego.](capturas/astra-j1-bien-08.webp)
*Aviso «¡Esquivá!» con la marca roja en la vereda: el mejor aviso de peligro del juego.*

![Partida con errores. El fallo es un cartel; Cepi queda igual.](capturas/astra-j1-mal-20.webp)
*Partida con errores. El fallo es un cartel; Cepi queda igual.*

![200 puntos, 3 de 5 y 5 bolsas mojadas: 2★ y felicitación por el carbón seco.](capturas/astra-j1-fin-mal.webp)
*200 puntos, 3 de 5 y 5 bolsas mojadas: 2★ y felicitación por el carbón seco.*


### 2. Aplauso para el asador — 5,2

Tiene las mejores reglas de la saga y el peor error: al dar vuelta un corte, la carne desaparece hasta servirla.

- **Jugabilidad funcional:** Las reglas funcionan, pero la mitad del capítulo se juega sin ver la carne. Solo queda la barrita.
- **Diversión real:** Es el que mejor castiga tocar a lo loco: 1★ siempre. Es la mejor base para crecer.

| Pregunta | Respuesta |
|---|---|
| ¿Se entiende solo? | La primera cara, sí. La segunda no: el corte se esfuma y parece que ya se sirvió. |
| ¿Hay una decisión? | Sí: qué corte atender y cuándo dejarlo para echar a Lois. |
| ¿Es justo? | La regla sí. La pantalla no, porque oculta lo que hay que mirar. |
| ¿Se recuperan los errores? | Un corte quemado no vuelve. Si se queman pronto, quedan unos 11 s con la parrilla vacía. |
| ¿Dan ganas de revancha? | Sí, por la puntería. Pero los cuatro cortes son siempre los mismos. |

| Criterio | Nota | Por qué |
|---|---|---|
| Gráficos | 7 | El mejor fondo de la saga, con brasas vivas. Lois es un recorte con borde blanco apoyado en la mesada. |
| Animaciones | 2 | La carne no se dibuja en toda la segunda cara. Lale, el asador, nunca está en la parrilla. Abanico y pinzas se mueven solos. |
| Jugabilidad | 5 | Reglas de 8, vista de 2: sin ver el corte, medio capítulo depende de una barra de pocos píxeles. |
| Diversión potencial | 6 | Buena tensión entre cortes y Lois; se corta con la parrilla vacía. |
| Game feel | 5 | Chispas y chirrido bien puestos. El momento clave, dar vuelta, termina en nada. |
| Coherencia narrativa | 5 | Se llama «Aplauso para el asador» y el asador es una tarjeta. |
| Interfaz | 6 | Resultado claro y con jerarquía. Las tarjetas del elenco miden 11 px. |
| Rendimiento | 7 | 56–60 fps y un tirón de 267 ms. Si el equipo se atrasa, el reloj corre más lento. |
| Rejugabilidad | 4 | La semilla solo decide de qué lado viene Lois. |

![Antes de dar vuelta: chorizo, vacío y tira visibles.](capturas/carne-1-antes.webp)
*Antes de dar vuelta: chorizo, vacío y tira visibles.*

![1,2 s después de tocar el chorizo: desapareció. Quedan la sombra y la barrita.](capturas/carne-2-despues.webp)
*1,2 s después de tocar el chorizo: desapareció. Quedan la sombra y la barrita.*

![Mismo momento con el dato agregado solo dentro de la prueba: se ve, aunque crudo. La solución final tiene que enviar la cocción real.](capturas/carne-3-corregida.webp)
*Mismo momento con el dato agregado solo dentro de la prueba: se ve, aunque crudo. La solución final tiene que enviar la cocción real.*

![Lois: una sola imagen, con borde claro, apoyada en la mesada.](capturas/astra-j2-lois.webp)
*Lois: una sola imagen, con borde claro, apoyada en la mesada.*


### 3. Poner la mesa — 4,7

Cumple el trámite. No hay forma de equivocarse, y sin riesgo no hay juego.

- **Jugabilidad funcional:** Funciona de punta a punta y sin tirones.
- **Diversión real:** Es el más flojo en diversión. Un juego torpe al azar llega igual a 2★ y uno rápido termina en 10 s.

| Pregunta | Respuesta |
|---|---|
| ¿Se entiende solo? | Sí: cada lugar dice qué le falta. |
| ¿Hay una decisión? | No. El globo dice exactamente qué tocar. |
| ¿Es justo? | Sí, pero sin costo: tocar mal solo hace un ruidito. |
| ¿Es gracioso? | La pregunta «¿Comiste, Luisa?» es el mejor chiste de la saga, y Luisa no está. |
| ¿Dan ganas de revancha? | No: sin azar, sin variantes y sin error posible. |

| Criterio | Nota | Por qué |
|---|---|---|
| Gráficos | 6 | Mesa linda. Ze Lois está chico, con borde blanco, pegado al lado de una silla. |
| Animaciones | 3 | Ze Lois cambia entre cuatro imágenes y late al preguntar. La vajilla aparece sin manos. |
| Jugabilidad | 4 | Es completar casilleros. Nada cambia según cómo se juegue. |
| Diversión potencial | 3 | Sin riesgo ni sorpresa. |
| Game feel | 5 | Los «pop» y el multiplicador de racha ayudan. |
| Coherencia narrativa | 5 | Le habla a Luisa y no hay nadie. Se ponen 6 lugares y en el capítulo 5 la mesa tiene 10. |
| Interfaz | 5 | Números de bandeja de 8 px y rótulos de 10,5 px. Los dos botones finales son iguales. |
| Rendimiento | 8 | 60 fps, sin tirón al empezar. |
| Rejugabilidad | 3 | Siempre los mismos 14 elementos. |

![Ze Lois le pregunta a una Luisa que no aparece.](capturas/astra-j3-pregunta.webp)
*Ze Lois le pregunta a una Luisa que no aparece.*

![Los globos dicen qué falta: no hay nada que decidir.](capturas/astra-j3-respuesta.webp)
*Los globos dicen qué falta: no hay nada que decidir.*

![Partida mala: 2★. «¡Seguir!» no se distingue de «Otra vuelta».](capturas/astra-j3-fin-mal.webp)
*Partida mala: 2★. «¡Seguir!» no se distingue de «Otra vuelta».*


### 4. ¡Quilombo con las mellis! — 5,7

El mayor potencial cómico, con un agujero: apretar todo sin mirar gana 3★ y rinde más que jugar bien.

- **Jugabilidad funcional:** Funciona completo. Los cuatro pedidos se distinguen y responden.
- **Diversión real:** Hay risa posible en las caras, el beso y el «¡CABRÓN!». Pero la estrategia ganadora es aporrear la pantalla.

| Pregunta | Respuesta |
|---|---|
| ¿Se entiende solo? | Casi: la tarjeta explica tres reglas juntas en 12 px. |
| ¿Hay una decisión? | Debería ser a quién atender primero. Tocar todo la anula. |
| ¿Es justo? | No premia jugar bien: aporrear da 95 puntos y un jugador medio 88,8. |
| ¿Perder da risa? | Sí. «Kichi, el más cabrón» es el mejor final malo de la saga. |
| ¿Dan ganas de revancha? | La secuencia es siempre la misma: 18 sucesos fijos, con ±0,3 s. |

| Criterio | Nota | Por qué |
|---|---|---|
| Gráficos | 6 | Muy buenas caras. Las sillitas flotan, con la sombra despegada del piso. Luisa y Mery son círculos «LU» y «ME». |
| Animaciones | 6 | Las mellis tienen hambre, enojo, risa, beso, llanto y parpadeo. El tenedor y la cuchara vuelan solos. |
| Jugabilidad | 4 | Tocar los cuatro botones cada 0,2 o 0,5 s: 3★ en el 100 % de 400 simulaciones y también en una partida real. |
| Diversión potencial | 7 | La mejor materia prima de humor familiar. |
| Game feel | 6 | Atajar el vaso y el beso al techo se sienten bien. |
| Coherencia narrativa | 5 | El conflicto es de Kichi y Luisa: él es una tarjeta y ella dos letras. |
| Interfaz | 6 | El humor de Kichi se lee bien. Los textos chicos miden 11 px. |
| Rendimiento | 7 | 50 fps de promedio, tirón de 467 ms y reloj a 0,86× en el arranque. |
| Rejugabilidad | 4 | Guion fijo. |

![«¡Hay que compartir!»: el mejor momento de actuación de las mellis.](capturas/astra-j4-pelea.webp)
*«¡Hay que compartir!»: el mejor momento de actuación de las mellis.*

![Luisa es un círculo «LU» y el tenedor flota solo.](capturas/astra-j4-cabron.webp)
*Luisa es un círculo «LU» y el tenedor flota solo.*

![Resultado de aporrear todos los botones: 3★ «Beso al techo».](capturas/astra-j4-fin-mash.webp)
*Resultado de aporrear todos los botones: 3★ «Beso al techo».*


### 5. ¡A la mesa! — 5,9

El más completo como juego. La versión piloto se mueve mucho mejor, pero sigue siendo otro mundo visual, y la pantalla sopla la respuesta.

- **Jugabilidad funcional:** Funciona con WebGL y con el modo de respaldo. Si se pierde, la única salida es «Revancha».
- **Diversión real:** Moverse, patear y elegir camino es lo más cercano a un juego de verdad. Se debilita porque la pantalla avisa qué ruta quedó libre.

| Pregunta | Respuesta |
|---|---|
| ¿Se entiende solo? | Sí: objetivo corto arriba y anillo sobre el personaje. |
| ¿Hay una decisión? | Sí: patear o no la pelota, y volver por el atajo o por la tele. Pero un cartel la resuelve: «¡Atajo libre!». |
| ¿Es justo? | En parte. En la primera ronda el camino de la tele solo sirve sin patear, y eso no se explica. |
| ¿Se recuperan los errores? | No: Lois toca y termina. Reintentar es rápido. |
| ¿Dan ganas de revancha? | Sí, para probar la otra ruta. Después de las dos, se agota. |

| Criterio | Nota | Por qué |
|---|---|---|
| Gráficos | 7 | 3D prolijo y con linda luz. Rompe con los otros cinco: juguete 3D contra dibujo de película. Los personajes se ven muy chicos. |
| Animaciones | 4 | Versión publicada: brazos y piernas rígidos, sin huesos. La piloto suma 20 clips y sería un 7. |
| Jugabilidad | 6 | Buen control con joystick. En cada ronda ganan dos de las cuatro combinaciones de patada y ruta, siempre las mismas. |
| Diversión potencial | 6 | Persecución, engaño y gol de Kichi: buena base. |
| Game feel | 6 | Esquive, patada y aviso de Lois bien marcados. |
| Coherencia narrativa | 5 | Se gana y nadie se sienta a comer. Kichi es morocho en 2D y castaño en 3D; Lois parece otra raza. |
| Interfaz | 6 | Textos de 14 px o más y pausa propia. La tarjeta de derrota no tiene «Volver al mapa». |
| Rendimiento | 8 | 60 fps sin tirón. Con el procesador 4 veces más lento, 33 ms en el peor 5 %. |
| Rejugabilidad | 5 | Dos rutas y 3★ en cualquiera que gane. |

![Versión publicada: cámara lejana y personajes diminutos.](capturas/astra-j5-pierde-lois.webp)
*Versión publicada: cámara lejana y personajes diminutos.*

![Versión piloto: cámara más cerca, extremidades articuladas y aviso de Lois en el piso.](capturas/rig-j5-pierde-lois.webp)
*Versión piloto: cámara más cerca, extremidades articuladas y aviso de Lois en el piso.*

![Se ganó y la mesa sigue vacía: ni Kichi ni la familia vienen a comer.](capturas/rig-j5-gana-fin700.webp)
*Se ganó y la mesa sigue vacía: ni Kichi ni la familia vienen a comer.*

![Derrota: la única opción es «Revancha».](capturas/prog5-pierde.webp)
*Derrota: la única opción es «Revancha».*


### 6. ¿Quién lava los platos? — 5,2

Frotar da gusto. Pero la pregunta del título nunca se contesta y siempre son las mismas cinco piezas.

- **Jugabilidad funcional:** Funciona completo: frotar, arrastrar, enjuagar y apilar.
- **Diversión real:** Es una tarea satisfactoria, no un cierre. Frotando sin parar salen 3★ a cualquier velocidad razonable.

| Pregunta | Respuesta |
|---|---|
| ¿Se entiende solo? | Sí: la esponja muestra el gesto hasta que el jugador frota. |
| ¿Hay una decisión? | No. El orden viene dado. |
| ¿Es justo? | Sí. Enjuagar antes de tiempo casi no cuesta. |
| ¿Es gracioso? | El chiste está en la cinemática, no en el juego. |
| ¿Dan ganas de revancha? | No: mismas piezas, mismo orden. |

| Criterio | Nota | Por qué |
|---|---|---|
| Gráficos | 7 | Bacha y espuma muy logradas. El chorro es un tubo celeste que no sale de la canilla. Los platos limpios flotan: no hay escurridor. |
| Animaciones | 4 | Espuma y brillo bien. No hay manos ni personaje: la esponja va sola. |
| Jugabilidad | 5 | Gesto claro y preciso, sin variación. |
| Diversión potencial | 5 | Relaja, no sorprende. |
| Game feel | 7 | El mejor de la saga al tacto: espuma por donde se frota, sonido propio y brillo al terminar. |
| Coherencia narrativa | 3 | El título pregunta quién lava y la respuesta está decidida: Cepi. |
| Interfaz | 7 | Limpia y con buena jerarquía en el resultado. |
| Rendimiento | 7 | 56 fps y tirón de 300 ms al empezar. |
| Rejugabilidad | 2 | Cinco piezas fijas. |

![El chorro no coincide con la canilla y no hay nadie lavando.](capturas/astra-j6-bien-04.webp)
*El chorro no coincide con la canilla y no hay nadie lavando.*

![Plato espumado en tránsito: buen material, sin manos.](capturas/astra-j6-arrastre.webp)
*Plato espumado en tránsito: buen material, sin manos.*

![4 de 5 piezas, con el robot de prueba frotando lento.](capturas/astra-j6-fin-bien.webp)
*4 de 5 piezas, con el robot de prueba frotando lento.*

## Mapa, postal, cinemáticas y versiones aparte

| Qué | Diagnóstico | Decisión sugerida |
|---|---|---|
| Mapa | Fuerte. Dibujo isométrico coherente, carteles legibles y camino claro. Los horarios miden 10 px y el botón «Modo libre» dice el estado, no la acción. | Conservar |
| Postal | Buena composición. Luisa, Mery y Martu son «LU», «ME» y «MA». En modo Campaña se abre y se descarga con 0 de 18 estrellas. Es el único lugar donde existe Martu. | Corregir |
| Cinemáticas Opus | Cuentan mejor: hay causa («¡No hay platos!»), reacción (Kichi rojo) y remate (la panera en la cabeza). Fallan el borde blanco de los recortes, los objetos sin manos y un fogonazo blanco que tapa toda la pantalla en la 2. | Base recomendada |
| Cinemáticas Astra | Cinco adultos usan la misma pose de dedo levantado, sonriendo aunque se quejen. La 5 es la más floja: recortes 2D sobre un patio 3D y la tabla tapando la cara de Lale. Su pila de platos resbalando es el mejor gag físico. | Rescatar gags |
| /rig-piloto/ | El mismo capítulo 5 con huesos, cámara cercana y avisos en el piso. Mejora clara en movimiento. No trae cinemáticas. | Integrar |
| /mellis-lois/ | La mejor Lois del proyecto: salta, mastica y se relame. Tiene pausa y castiga aporrear (en la variante B, publicada, dura 11 s). Con la variante base jugar regular alcanzaba 134 s; con la B el robot medio no pierde en 4 minutos: puede quedar larga. | Usar como modelo |
| /asado/ | La decisión más interesante: poner primero lo lento para que salga todo junto. Planear rinde 9.320 contra 2.500 de servir de a uno. Ale y Facu tienen cuerpo entero y aplauden. | Usar como modelo |
| feel/juice-aaa | Experimental, sin publicar. Suma golpes de cámara medidos, vibración y un panel de «Efectos» accesible. Su ESTADO dice integrado: no lo está. | Integrar |
| saga/minuto | Experimental, sin publicar. Una cucharada por toque, sin texto: se termina en unos 20 s. Muy claro, todavía una sola escena. | Mantener aparte |

## Lo que se ve artificial, quieto o generado

- **La misma pose para todos.** Cinco adultos levantan el dedo con la otra mano en la cintura (Astra 1, 2, 3, 5 y 6). Es la señal más clara de imágenes generadas en serie.
- **La cara contradice al texto.** Kichi sonríe mientras grita «¡No les des carne!» y Lale mientras nota que falta el carbón (Astra).
- **Borde blanco de recorte.** Ze Lois, Facu y Lois, más visible sobre fondos oscuros.
- **Luz de estudio sobre fondo con sol.** Los personajes no reciben la luz del atardecer en la escena 6 ni la del ventanal en la 4.
- **Objetos sin manos.** Abanico, pinzas, pala, tabla, tenedor, cuchara y esponja se mueven solos.
- **Sombras despegadas.** Sillitas de las mellis (cap. 4) y platos limpios (cap. 6).
- **Escalas que no cierran.** En Astra 5 las mellis miden unos tres cuartos de la altura de Facu; en el capítulo 3 Ze Lois es más chico que las sillas.
- **Letras en lugar de personas.** «LU», «ME» y «MA».

### Qué separa esto de un trabajo profesional

|  | Hoy | Profesional |
|---|---|---|
| Personaje | Una imagen quieta que se desliza | Se prepara, actúa y se recupera |
| Objeto | Aparece y vuela | Alguien lo toma, pesa y lo suelta |
| Error | Un cartel rojo | Una reacción que da risa y enseña |
| Decisión | El juego dice qué tocar | El juego muestra la situación y el jugador elige |
| Final | Tarjeta con números | La familia reacciona y después aparece la tarjeta |
| Mundo | Tres estilos de arte | Un solo criterio de luz, color y contorno |

## Coherencia de la historia

| Paso | Qué funciona | Qué falla |
|---|---|---|
| Falta el carbón → Cepi sale | Clara en las dos versiones. | Al volver, el premio casi no cambia el asado. |
| Llega el carbón → se prende | Astra deja el chiste al aire: «¿Prendemos el fuego primero?». Opus muestra el paso del tiempo con el fogonazo blanco. | El fogonazo tapa el momento que debía contar. |
| La carne está → no hay mesa | Opus lo dice: «¡No hay platos!». Astra lo sugiere: «¿En la mano querés que coma?». | La carne sale a las 12:30 y recién se busca a las 13:30, desde la parrilla. |
| Mesa puesta → pelea de las mellis | Bien planteada: Luisa ofrece carne y Kichi estalla. | En el juego no se ve ni a uno ni a la otra de cuerpo entero. |
| Tabla lista → Facu la lleva | Clara, con Lois al acecho. | Al ganar, nadie se sienta. El título promete «¡A la mesa!». |
| Comieron → ¿quién lava? | El remate en Cepi funciona en las dos. | El juego no usa la pregunta y la decisión ya está tomada. |

## Simulaciones

400 partidas por estrategia sobre las reglas reales. Muestran equilibrio y agujeros, **no diversión humana**. Se repiten con `node docs/auditoria-2026-12-23/robots.mjs <carpeta dist>`.

| Capítulo | No tocar nada | Tocar todo | Torpe | Medio | Muy bueno |
|---|---|---|---|---|---|
| 1. Carbón | 1★ | 2★ | 3★ en 54 %, 2★ en 46 % | 3★ en 94 % | 3★ |
| 2. Asador | 1★ | 1★ | 3★ en 58 %, 2★ en 42 % | 3★ en 99 % | 3★ |
| 3. Mesa | 1★ | 2★ (al azar) | 3★ en 53 %, 2★ en 47 % | 3★ en 94 % | 3★ en 10 s |
| 4. Mellis | 1★ | **3★ en 100 %** | 2★ en 59 %, 1★ en 27 % | 3★ en 77 % | 3★ |
| 5. A la mesa | — | — | Pierde en 2 de 4 combinaciones | 3★ | 3★ en 15–18 s |
| 6. Platos | 1★ | 3★ en 15,6 s | 2★ muy lento | 3★ en 22 s | 3★ en 15 s |

## Prueba familiar propuesta

**Objetivo.** Saber si la familia entiende, se ríe y vuelve a jugar sin que nadie se lo pida. Las simulaciones de este informe no responden eso.

**Quiénes.** De 4 a 6 personas, por separado y sin haber visto el juego: al menos una mayor de 55, una que juegue poco y una que juegue seguido. El iPhone en horizontal, con sonido.

1. Decir solo: «Jugá lo que quieras, yo miro». No explicar ni ayudar durante 60 segundos.
2. Dejar que elija capítulo. Anotar en cuál entra y cuál saltea.
3. No sugerir revancha. Esperar 10 segundos callado después de cada resultado.
4. Al final, tres preguntas: ¿qué había que hacer?, ¿qué te dio gracia?, ¿cuál jugarías de nuevo?

| Mide | Cómo | Se considera bien si… |
|---|---|---|
| Comprensión | Segundos hasta la primera acción correcta sin ayuda | 10 s o menos en 4 de 5 personas |
| Risas | Risas espontáneas por capítulo y qué las causó | Al menos 1 por capítulo en la mitad de las personas |
| Cambio de estrategia | Hizo algo distinto en el segundo intento | En 3 de 5 personas |
| Revancha espontánea | Toca «Otra vuelta» sin que se lo pidan | 2 de 5 o más. Con 0 o 1, el capítulo se rediseña |
| Frustración | Suspiros, abandono o «no entiendo» | Ninguna en el primer minuto |

Son umbrales de decisión propuestos para un grupo chico, no estadística. Conviene probar con el error de la carne ya corregido: si no, el capítulo 2 se evalúa roto.

## Auditoría técnica

| Aspecto | Estado | Resultado |
|---|---|---|
| Publicado = ramas | Verificado | Comparación archivo por archivo: 144, 146, 146, 151, 1 y 1 iguales. HTTP 200. |
| Pruebas del repositorio | Verificado | Saga 146/146, Astra 154/154, piloto 156/156, feel 158/158, minuto 175/175, mellis-lois 21/21. |
| Errores de consola | Verificado | Ninguno en 12 cinemáticas, 6 capítulos jugados, mapa, postal y las versiones aparte. |
| Fluidez en Chrome (notebook, 932×430) | Verificado | Mediana de 16,7 ms en los seis. Con procesador 4 veces más lento sigue en 16,7; el capítulo 5 llega a 33 ms en el 5 % peor. |
| Peso inicial | Verificado | 373–423 KB en 22–26 pedidos por versión de la saga. Mellis-Lois 827 KB y Asado 1.149 KB en un solo archivo. |
| Contenido total | Verificado | 9,6 MB por versión: 3,2 de modelos, 2,9 de motor y tipografías, 2,9 de imágenes. Sin duplicados internos ni referencias rotas. `/cinematicas/` repite casi todo. |
| Audio | Verificado | No arranca antes del primer toque. Con la pestaña oculta se suspende y al volver se reanuda. Un solo contexto. No escuché el resultado: medí los eventos. |
| Entrar y salir 5 veces | Verificado | Sin oyentes acumulados y memoria estable (3,3 → 4,2 MB). Los nodos suben entre 22 y 211 por entrada: posible fuga chica, sin confirmar. |
| Tamaños | Verificado | 932×430, 844×340 y 667×375 sin botones cortados. En vertical pide girar. |
| Toque | Verificado | Todos los blancos miden 44 px o más. |
| WebKit de escritorio | Parcial | Carga todo, sin errores. Corre a 3–11 fps porque dibuja por software: no representa a un iPhone. |
| iPhone 15 Pro Max con Safari | Sin probar | No tengo el equipo. Fluidez, sonido, áreas seguras y temperatura quedan pendientes. |
| Celular Android físico | Sin probar | Tampoco disponible. La emulación de Chrome no lo reemplaza. |

## Versiones auditadas

| Dirección | Qué es | Rama | Commit | Estado |
|---|---|---|---|---|
| / | Saga integrada, sin cinemáticas | saga/w1-mapa-y-cap5 | 9861fe9 | Publicada |
| /cine-astra/ | Saga con cinemáticas de Astra | saga/cine-astra | e2891fd | Publicada |
| /cinematicas/ | Saga con cinemáticas de Opus | saga/w7-cinematicas | a5fe195 | Publicada |
| /rig-piloto/ | Saga con el capítulo 5 articulado | cap5/rig-piloto | 16c86fc | Publicada, experimental |
| /mellis-lois/ | Juego aparte | saga/mellis-lois | 87241bf | Publicado |
| /asado/ | Juego aparte | saga/asado | 2f9776d | Publicado |
| — | Golpes de cámara, vibración y ajustes | feel/juice-aaa | 896a430 | Sin publicar, sin integrar |
| — | Modo de un minuto (contiene feel) | saga/minuto | 64c551c | Sin publicar, sin integrar |

## Qué conservar sin tocar

- El motor: DOM y Canvas en 2D, PlayCanvas en el capítulo 5. No hay razón técnica para cambiarlo.
- Los fondos de los seis capítulos y el mapa.
- La identidad: Lilita y Nunito, crema, marrón y amarillo.
- Reglas puras separadas de la vista, con pruebas.
- La regla del capítulo 2 que castiga tocar a lo loco.
- Avisos de peligro del capítulo 1 y tacto de la esponja del 6.
- Expresiones de las mellis y el final «Kichi, el más cabrón».
- La voz de Luisa fuera de cuadro en las cinemáticas.
- Los 20 clips del capítulo 5 piloto.
- `main`, `entrega-1`, la etiqueta `estable-20261223` y todas las versiones publicadas.

## Skills

| Skill | Uso | Detalle |
|---|---|---|
| Systematic Debugging | Usada | Causa de la carne invisible: reproducir, comparar ramas, hipótesis y prueba mínima. |
| Verification Before Completion | Usada | Cada afirmación de estado tiene su corrida. |
| Writing Plans | Usada en parte | Formato de tareas verificables. Sin pasos de código, porque esta etapa no implementa. |
| Game Feel | Usada | Niveles de respuesta, límite de destellos y reloj durante los golpes de impacto. |
| Disney Animation Rules | Usada | Anticipación, arcos, contacto y acción secundaria en la matriz. |
| Game UI/UX | Usada | Tamaños de texto, jerarquía, pausa y navegación. |
| Build Game Audio Feedback | Usada | Mapa de eventos por capítulo y prueba de suspensión. |
| Unslop Anything | Usada en parte | Criterios de detección aplicados a mano. No corrí su detector automático. |
| Impeccable | Usada en parte | Leí la guía y su piso de calidad. No corrí su lanzador ni la crítica con puntaje. |
| Mamba Control Visual de Juegos Web | Usada a mano | No está registrada en Claude. Leí el archivo de Codex y seguí su método. |
| configure-animation, light-scene, blender-animation, blender-character-rigging, design-game-encounters | Disponibles, no usadas | Sirven para implementar las etapas 3 y 4. |
| gflow, desktop-commander | No conectadas | No hicieron falta. No se gastó ningún crédito. |

## Decisiones que necesito de Facundo

1. ¿El asador es Lale o Ale? La saga dice una cosa y `/asado/` otra.
2. ¿Lois es macho o hembra? Los textos usan los dos.
3. ¿Cinemáticas Opus o Astra? Recomiendo Opus como base, con la pila de platos de Astra.
4. ¿Se pueden crear las figuras de Luisa, Mery y Martu, y con qué referencia privada?

---
Informe navegable con todas las capturas: `INFORME.html`. Otros documentos: `AUDITORIA-INTEGRAL.md`, `AUDITORIA-PERSONAJES-ANIMACIONES.md`, `PLAN-DE-CORRECCION.md`.
