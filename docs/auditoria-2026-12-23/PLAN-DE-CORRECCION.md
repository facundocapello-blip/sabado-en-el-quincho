# Plan de corrección · Sábado en el quincho

Fecha: 23/12/2026. Parte de `AUDITORIA-INTEGRAL.md`. Nada de esto está implementado: cada punto necesita aprobación.

## Primera tarea: E1

Es el error con más daño por línea de código: deja a ciegas la mitad del mejor capítulo, en todas las versiones, y se corrige en las reglas, con una prueba. Además conviene hacerlo antes de la prueba familiar del 24/12, para no evaluar el capítulo 2 roto.

## Reglas de trabajo

- Un punto por vez, en rama propia, con commit, prueba y vuelta atrás.
- Primero la prueba que falla, después el cambio.
- Publicar en GitHub Pages en una dirección nueva y verificar que responda por HTTPS. Las direcciones actuales siguen vivas.
- `main` y `entrega-1` no se tocan. No se fusiona nada sin aprobación.
- Sin créditos externos ni fotos familiares en el repositorio.

**Esfuerzo:** S = uno o dos archivos; M = un módulo o varios archivos; L = arte nuevo o varios módulos.

## Resumen

| Etapa | Tarea | Esfuerzo | Riesgo | Impacto |
|---|---|---|---|---|
| 1. Estabilidad | E1 · Que la carne no desaparezca al darla vuelta | S | Bajo | Muy alto |
| 1. Estabilidad | E2 · Guardar las estrellas al terminar, no al avanzar | M | Medio | Muy alto |
| 1. Estabilidad | E3 · Salida al perder el capítulo 5 | S | Bajo | Alto |
| 1. Estabilidad | E4 · La misma pausa en todos los capítulos | M | Medio | Alto |
| 1. Estabilidad | E5 · Reloj fiel con cuadros lentos | S | Medio | Medio |
| 1. Estabilidad | E6 · Sin tirón al empezar | M | Bajo | Medio |
| 1. Estabilidad | E7 · Postal cerrada hasta completar la Campaña | S | Bajo | Bajo |
| 1. Estabilidad | E8 · Una sola versión del juego | M | Alto | Alto |
| 1. Estabilidad | E9 · Prueba en el iPhone real | S | Nulo | Alto |
| 2. Diversión | D1 · Que aporrear no gane el capítulo 4 | M | Medio | Muy alto |
| 2. Diversión | D2 · Que el capítulo 5 no sople la respuesta | M | Medio | Muy alto |
| 2. Diversión | D3 · Un final para el capítulo 1 | M | Medio | Alto |
| 2. Diversión | D4 · Que en el capítulo 3 se pueda errar | M | Medio | Alto |
| 2. Diversión | D5 · ¿Quién lava? Que lo decida el sábado | M | Medio | Alto |
| 2. Diversión | D6 · Estrellas que digan algo | S | Medio | Alto |
| 2. Diversión | D7 · Consecuencias que se vean | M | Medio | Medio |
| 2. Diversión | D8 · Prueba con la familia | S | Nulo | Muy alto |
| 3. Animación y coherencia | A1 · Cinemáticas con actuación | M | Medio | Alto |
| 3. Animación y coherencia | A2 · Lale en su parrilla | L | Medio | Muy alto |
| 3. Animación y coherencia | A3 · Una sola Lois | L | Medio | Alto |
| 3. Animación y coherencia | A4 · Luisa, Mery y Martu con cara | L | Bajo | Alto |
| 3. Animación y coherencia | A5 · A la mesa de verdad | M | Medio | Alto |
| 3. Animación y coherencia | A6 · Manos en la bacha | M | Bajo | Medio |
| 3. Animación y coherencia | A7 · Ze Lois en la cabecera | M | Bajo | Medio |
| 4. Calidad visual profesional | V1 · Recortes sin borde blanco | S | Bajo | Alto |
| 4. Calidad visual profesional | V2 · Acercar el 3D al resto | L | Alto | Alto |
| 4. Calidad visual profesional | V3 · Letra legible y botón principal claro | S | Bajo | Medio |
| 4. Calidad visual profesional | V4 · Sonido con carácter | M | Bajo | Alto |
| 4. Calidad visual profesional | V5 · Fogonazo de la cinemática 2 | S | Bajo | Medio |
| 4. Calidad visual profesional | V6 · Detalles del 3 al 6 | M | Bajo | Medio |
| 4. Calidad visual profesional | V7 · Pantalla completa en celular | M | Bajo | Medio |

## Etapa 1 · Estabilidad

Que lo que ya existe funcione y no pierda el progreso.

### E1 · Que la carne no desaparezca al darla vuelta

> **Hecha y publicada el 23/12/2026** (`690c4a2`). Evidencia y vuelta atrás en `ESTADO.md`. Falta probarla en un iPhone físico.

- **Problema:** En el capítulo 2, el corte se vuelve invisible durante toda la segunda cara.
- **Evidencia:** Capturas antes y después en Chrome y WebKit; con el dato agregado solo en la prueba, el corte se ve.
- **Causa probable:** Las reglas avisan el giro sin el punto de cocción y la vista lo espera. El resultado es un número inválido que ninguna comparación dibuja.
- **Solución:** Guardar la cocción antes de reiniciarla y enviarla en el aviso: `{type:"flip", id, grade, p}`. No parchear la vista.
- **Archivos o assets:** `dist/saga/cap2-reglas.mjs:331-334`, `tests/saga-cap2.mjs`
- **Skill:** Systematic Debugging, Verification
- **Esfuerzo:** S
- **Riesgo de regresión:** Bajo
- **Impacto:** Muy alto
- **Se acepta si:** Una prueba nueva falla antes del cambio y pasa después. A 0,2, 1,2 y 3,5 s de darlo vuelta, el corte se ve en Chrome y WebKit.

### E2 · Guardar las estrellas al terminar, no al avanzar

> **Hecha y publicada el 24/12/2026** (`2f3c278`). Evidencia y vuelta atrás en `ESTADO.md`.

- **Problema:** Salir o pedir revancha borra el resultado.
- **Evidencia:** Los capítulos 1, 2, 3, 4 y 6 terminan y vuelven con 0/18. De 3★ a 1★ queda 1★.
- **Causa probable:** El capítulo informa el resultado solo al tocar «¡Seguir!».
- **Solución:** Sumar un aviso `onResult` al contrato, que guarda apenas aparece la tarjeta. «¡Seguir!» solo navega. No contar dos veces la misma partida.
- **Archivos o assets:** `contrato.mjs`, `mapa.mjs`, `juego.mjs`, los cinco capítulos 2D, `tests/saga-contrato.mjs`
- **Skill:** Writing Plans, Verification
- **Esfuerzo:** M
- **Riesgo de regresión:** Medio
- **Impacto:** Muy alto
- **Se acepta si:** En los seis capítulos: ganar 3★, pedir revancha, perder y salir deja 3★ en el mapa y una sola partida contada por ronda.

### E3 · Salida al perder el capítulo 5

> **Hecha el 24/12/2026, sin publicar** (`0daf284`). Evidencia y vuelta atrás en `ESTADO.md`.

- **Problema:** La tarjeta de derrota solo ofrece «Revancha».
- **Evidencia:** Captura; Escape no la cierra.
- **Causa probable:** El segundo botón se muestra solo al ganar (`juego.mjs:385`).
- **Solución:** Mostrar «Volver al mapa» también al perder, como botón secundario.
- **Archivos o assets:** `dist/juego.mjs:382-386`, `tests/partida.cjs`
- **Skill:** Game UI/UX
- **Esfuerzo:** S
- **Riesgo de regresión:** Bajo
- **Impacto:** Alto
- **Se acepta si:** Al perder se ven dos botones y el mapa abre en un toque.

### E4 · La misma pausa en todos los capítulos

- **Problema:** Cinco capítulos no tienen pausa y Escape expulsa.
- **Evidencia:** Al perder el foco el reloj sigue: 0,92 s en 0,9 s.
- **Causa probable:** Cada capítulo resolvió salida y foco por su cuenta.
- **Solución:** Una capa común de pausa con «Seguir», «Empezar de nuevo» y «Mapa». Escape pausa. Perder el foco también.
- **Archivos o assets:** Archivo nuevo `saga/pausa.mjs` y los cinco capítulos 2D
- **Skill:** Game UI/UX
- **Esfuerzo:** M
- **Riesgo de regresión:** Medio
- **Impacto:** Alto
- **Se acepta si:** En los seis: Escape pausa, otro Escape sigue, el reloj no se mueve y el sonido se corta.

### E5 · Reloj fiel con cuadros lentos

- **Problema:** Los capítulos 2, 4 y 6 corren en cámara lenta si el equipo se atrasa.
- **Evidencia:** 0,20–0,24× a unos 4 fps en WebKit de escritorio.
- **Causa probable:** `step` recorta a 0,1 s y descarta el resto.
- **Solución:** Partir el tiempo en pasos de hasta 0,05 s en lugar de descartarlo. Tope de 0,5 s para volver de una suspensión.
- **Archivos o assets:** `cap2`, `cap4` y `cap6-reglas.mjs`, sus pruebas
- **Skill:** Verification
- **Esfuerzo:** S
- **Riesgo de regresión:** Medio
- **Impacto:** Medio
- **Se acepta si:** Con cuadros de 250 ms, 40 s de juego duran entre 39 y 41 s reales.

### E6 · Sin tirón al empezar

- **Problema:** Un cuadro de 267 a 533 ms al tocar «¡A jugar!».
- **Evidencia:** Medido en los capítulos 1, 2, 4 y 6; 3 y 5 no lo tienen.
- **Causa probable:** Por confirmar. En `/mellis-lois/` la causa fue abrir el audio y dibujar carteles por primera vez.
- **Solución:** Medir primero. Si coincide, preparar audio e imágenes mientras se muestra la tarjeta.
- **Archivos o assets:** `cap1`, `cap2`, `cap4`, `cap6`
- **Skill:** Systematic Debugging
- **Esfuerzo:** M
- **Riesgo de regresión:** Bajo
- **Impacto:** Medio
- **Se acepta si:** Ningún cuadro supera 100 ms en los primeros 2 s, en tres corridas.

### E7 · Postal cerrada hasta completar la Campaña

- **Problema:** Se abre y se descarga con 0 estrellas.
- **Evidencia:** Captura en modo Campaña.
- **Causa probable:** `launchPostal()` no consulta `postalReady` (`mapa.mjs:387`).
- **Solución:** En Campaña, mostrar cuánto falta. En modo libre, dejar como está.
- **Archivos o assets:** `mapa.mjs`, `tests/saga-mapa.mjs`
- **Skill:** Game UI/UX
- **Esfuerzo:** S
- **Riesgo de regresión:** Bajo
- **Impacto:** Bajo
- **Se acepta si:** En Campaña con 5 de 6, el botón explica qué falta. En modo libre abre.

### E8 · Una sola versión del juego

- **Problema:** Lo mejor está repartido en cinco ramas.
- **Evidencia:** Prueba de fusión sin tocar ramas: solo chocan `ESTADO.md` y, entre piloto y feel, `escena.mjs`.
- **Causa probable:** Trabajo en paralelo sin cierre.
- **Solución:** Rama nueva desde la saga: sumar cinemáticas elegidas, piloto y feel, en ese orden y con prueba entre cada una. Publicar en una dirección nueva y dejar las actuales.
- **Archivos o assets:** Rama nueva `saga/unificada`; `dist/escena.mjs`; workflow de Pages
- **Skill:** Writing Plans, Verification
- **Esfuerzo:** M
- **Riesgo de regresión:** Alto
- **Impacto:** Alto
- **Se acepta si:** Las pruebas de las tres ramas pasan juntas, los seis capítulos se completan sin errores y cada dirección anterior sigue respondiendo.

### E9 · Prueba en el iPhone real

- **Problema:** No hay ninguna medición en el equipo objetivo.
- **Evidencia:** Esta PC no lo puede simular.
- **Causa probable:** Falta el equipo.
- **Solución:** Una pasada de 10 minutos en Safari: sonido, encuadre, fluidez, llamada entrante y bloqueo de pantalla.
- **Archivos o assets:** Lista de control en `docs/`
- **Skill:** Mamba Control Visual
- **Esfuerzo:** S
- **Riesgo de regresión:** Nulo
- **Impacto:** Alto
- **Se acepta si:** Planilla completa con versión, dirección y defecto por capítulo.

## Etapa 2 · Diversión

Que haya algo que decidir y que perder.

### D1 · Que aporrear no gane el capítulo 4

- **Problema:** Tocar todo da 3★.
- **Evidencia:** 400 de 400 simulaciones y una partida real.
- **Causa probable:** Tocar fuera de momento no cuesta nada.
- **Solución:** Copiar la regla de `/mellis-lois/`: tocar antes de tiempo hace caer la comida y sube el enojo de Kichi.
- **Archivos o assets:** `cap4-reglas.mjs`, `cap4-mellis.mjs`, `tests/saga-cap4.mjs`
- **Skill:** design-game-encounters
- **Esfuerzo:** M
- **Riesgo de regresión:** Medio
- **Impacto:** Muy alto
- **Se acepta si:** El robot que toca todo saca 1★ siempre. El medio saca 2★ o más en 9 de cada 10.

### D2 · Que el capítulo 5 no sople la respuesta

- **Problema:** El cartel dice qué camino tomar.
- **Evidencia:** «¡Atajo libre!» y «Pateá para despejar el atajo».
- **Causa probable:** En cada ronda ganan dos de cuatro combinaciones de patada y ruta, siempre las mismas. Sin el cartel sería prueba y error.
- **Solución:** Que el peligro se lea en la postura de Lois y de Kichi, no en un cartel: atajo corto y peligroso, tele larga y segura con el salto de Kichi de por medio. Variar el inicio de Lois con semilla.
- **Archivos o assets:** `dist/reglas.mjs`, `dist/juego.mjs`, `tests/rutas.mjs`, `tests/jugabilidad.mjs`
- **Skill:** design-game-encounters
- **Esfuerzo:** M
- **Riesgo de regresión:** Medio
- **Impacto:** Muy alto
- **Se acepta si:** En 20 semillas, las dos rutas ganan y ninguna supera el 65 % de victorias del robot medio. Ningún cartel nombra la ruta.

### D3 · Un final para el capítulo 1

- **Problema:** 25 s sin nada en juego.
- **Evidencia:** Lista completa a los 13–15 s de 40.
- **Causa probable:** La lista es corta y el orden fijo.
- **Solución:** Al completar, elegir: volver ya con bonus de tiempo, o arriesgar por extras con la canasta pesada. Orden con semilla.
- **Archivos o assets:** `cap1-reglas.mjs`, `cap1-compras.mjs`, `tests/saga-cap1-3.mjs`
- **Skill:** design-game-encounters
- **Esfuerzo:** M
- **Riesgo de regresión:** Medio
- **Impacto:** Alto
- **Se acepta si:** Nunca pasan más de 8 s sin una decisión. Dos partidas seguidas no repiten orden. Esquivar sigue siendo una acción del jugador.

### D4 · Que en el capítulo 3 se pueda errar

- **Problema:** El globo dice qué tocar.
- **Evidencia:** Jugar al azar da 2★.
- **Causa probable:** No hay información que recordar.
- **Solución:** El pedido se muestra 2 s y se guarda. Equivocarse corta la racha y Ze Lois comenta. Orden con semilla.
- **Archivos o assets:** `cap3-reglas.mjs`, `cap3-mesa.mjs`, `tests/saga-cap1-3.mjs`
- **Skill:** Game UI/UX
- **Esfuerzo:** M
- **Riesgo de regresión:** Medio
- **Impacto:** Alto
- **Se acepta si:** El azar saca 1★; el medio, 2★. Quien no recuerda puede volver a pedir el dato, con costo.

### D5 · ¿Quién lava? Que lo decida el sábado

- **Problema:** El título pregunta y la respuesta es fija.
- **Evidencia:** Seis partidas: siempre Cepi y las mismas cinco piezas.
- **Causa probable:** El capítulo 6 no recibe nada de los anteriores.
- **Solución:** Lava el responsable del capítulo con menos estrellas; en empate, Cepi. Las piezas salen de lo que se cocinó y se rompió.
- **Archivos o assets:** `mapa.mjs`, `cap6-reglas.mjs`, `cap6-platos.mjs`
- **Skill:** Writing Plans
- **Esfuerzo:** M
- **Riesgo de regresión:** Medio
- **Impacto:** Alto
- **Se acepta si:** Con el 2 en 1★ y el resto en 3★ lava Lale. Cambian al menos dos piezas según las partidas previas.

### D6 · Estrellas que digan algo

- **Problema:** Un jugador torpe saca 3★ más de la mitad de las veces en 1 y 2; en el 5 cualquier triunfo da 3★.
- **Evidencia:** Capítulos 1, 2, 3 y 5 en simulación.
- **Causa probable:** Umbrales puestos para no frustrar.
- **Solución:** Reajustar con robots como prueba: torpe 1★, medio 2★, bueno 3★.
- **Archivos o assets:** Los `*-reglas.mjs` y sus pruebas
- **Skill:** Verification
- **Esfuerzo:** S
- **Riesgo de regresión:** Medio
- **Impacto:** Alto
- **Se acepta si:** En cada capítulo, el torpe saca 1★ en 6 de cada 10 y el medio llega a 3★ en no más de 4 de cada 10.

### D7 · Consecuencias que se vean

- **Problema:** Los premios entre capítulos no se notan.
- **Evidencia:** 3★ en el 99 % con carbón seco y en el 97 % con mojado.
- **Causa probable:** Bonus chico y sin imagen.
- **Solución:** Carbón mojado: humo que tapa un corte 5 s. Mesa incompleta: una melli arranca enojada. Asado a punto: Lois tarda más en olerlo.
- **Archivos o assets:** `cap2`, `cap4` y `reglas.mjs`
- **Skill:** Game Feel
- **Esfuerzo:** M
- **Riesgo de regresión:** Medio
- **Impacto:** Medio
- **Se acepta si:** Cada consecuencia baja al menos 15 puntos porcentuales las 3★ del robot medio y se ve en los primeros 5 s.

### D8 · Prueba con la familia

- **Problema:** No hay ningún dato de diversión humana.
- **Evidencia:** Este informe solo simula.
- **Causa probable:** Faltó probar con personas.
- **Solución:** El protocolo de este informe, después de E1 a E3 y otra vez al cerrar esta etapa.
- **Archivos o assets:** Planilla en `docs/`
- **Skill:** —
- **Esfuerzo:** S
- **Riesgo de regresión:** Nulo
- **Impacto:** Muy alto
- **Se acepta si:** Cuatro planillas completas y una decisión por capítulo: queda, se ajusta o se rediseña.

## Etapa 3 · Animación y coherencia

Que los protagonistas estén y actúen.

### A1 · Cinemáticas con actuación

- **Problema:** Cinco adultos comparten la pose del dedo levantado.
- **Evidencia:** Escenas 1, 2, 3, 5 y 6 de Astra.
- **Causa probable:** Cuatro poses por personaje.
- **Solución:** Base Opus, con la pila de Astra. Una pose nueva por persona, según lo que dice.
- **Archivos o assets:** `cine-guion.mjs`, `cine.mjs`, `personajes/`
- **Skill:** Disney Animation Rules
- **Esfuerzo:** M
- **Riesgo de regresión:** Medio
- **Impacto:** Alto
- **Se acepta si:** Sin sonido ni texto, una persona ajena describe bien qué pasa en 5 de 6.

### A2 · Lale en su parrilla

- **Problema:** El asador no está.
- **Evidencia:** Capítulo 2 completo.
- **Causa probable:** Se resolvió con tarjetas.
- **Solución:** Medio cuerpo a un costado: abanica, da vuelta, prueba, sufre con Lois y agradece. Las herramientas, en su mano.
- **Archivos o assets:** `cap2-asado.mjs`, 5 imágenes nuevas
- **Skill:** Disney Animation Rules
- **Esfuerzo:** L
- **Riesgo de regresión:** Medio
- **Impacto:** Muy alto
- **Se acepta si:** Ninguna herramienta se mueve sin mano. Cada gesto empieza antes de su efecto.

### A3 · Una sola Lois

- **Problema:** Cambia de raza y actuación entre capítulos.
- **Evidencia:** Capítulos 2, 5 y cinemáticas.
- **Causa probable:** Tres orígenes de arte.
- **Solución:** Llevar la actuación de `/mellis-lois/` al capítulo 2 y ajustar pelaje y hocico del 3D.
- **Archivos o assets:** `mellis-lois/src/lois.mjs` y su atlas, `lois-rig.glb`
- **Skill:** configure-animation, blender-animation
- **Esfuerzo:** L
- **Riesgo de regresión:** Medio
- **Impacto:** Alto
- **Se acepta si:** Cinco personas la reconocen como la misma perra o el mismo perro en 2D y 3D.

### A4 · Luisa, Mery y Martu con cara

- **Problema:** Son iniciales.
- **Evidencia:** Capítulo 4 y postal.
- **Causa probable:** Falta de referencias.
- **Solución:** Empezar por Luisa: dos escenas y seis poses. Después retratos de Mery y Martu.
- **Archivos o assets:** `elenco.mjs`, `personajes/mami`, `mery`, `martu`
- **Skill:** Disney Animation Rules
- **Esfuerzo:** L
- **Riesgo de regresión:** Bajo
- **Impacto:** Alto
- **Se acepta si:** No queda ningún círculo con letras. Las referencias no entran al repositorio.

### A5 · A la mesa de verdad

- **Problema:** Se gana y nadie se sienta.
- **Evidencia:** Final del capítulo 5.
- **Causa probable:** El festejo es confeti y brazos en alto.
- **Solución:** Kichi se levanta, Lois se acerca y Facu apoya la tabla; dos segundos, y tarjeta.
- **Archivos o assets:** `escena.mjs`, `rig-elenco.mjs`
- **Skill:** configure-animation
- **Esfuerzo:** M
- **Riesgo de regresión:** Medio
- **Impacto:** Alto
- **Se acepta si:** Antes de la tarjeta hay al menos dos personajes en la mesa.

### A6 · Manos en la bacha

- **Problema:** La esponja se mueve sola.
- **Evidencia:** Capítulo 6 completo.
- **Causa probable:** No se dibujó a nadie.
- **Solución:** Antebrazos de quien lava, siguiendo el dedo con un leve atraso.
- **Archivos o assets:** `cap6-platos.mjs`, 4 imágenes
- **Skill:** Disney Animation Rules
- **Esfuerzo:** M
- **Riesgo de regresión:** Bajo
- **Impacto:** Medio
- **Se acepta si:** La mano nunca se separa de la esponja y no tapa la suciedad que falta.

### A7 · Ze Lois en la cabecera

- **Problema:** Chico y pegado a una silla.
- **Evidencia:** Capítulo 3.
- **Causa probable:** Se agregó sobre un fondo sin lugar para él.
- **Solución:** Sentarlo en la punta, 50 % más grande, con anticipación antes de preguntar.
- **Archivos o assets:** `cap3-mesa.mjs`, 2 imágenes
- **Skill:** Disney Animation Rules
- **Esfuerzo:** M
- **Riesgo de regresión:** Bajo
- **Impacto:** Medio
- **Se acepta si:** Los pies o la silla tocan el piso y su sombra coincide.

## Etapa 4 · Calidad visual profesional

Que parezca un solo juego.

### V1 · Recortes sin borde blanco

- **Problema:** Se nota el recorte.
- **Evidencia:** Ze Lois, Facu y Lois.
- **Causa probable:** Restos del fondo original en el borde.
- **Solución:** Limpiar el contorno con el método que ya se usó en 17 imágenes de las mellis.
- **Archivos o assets:** `arte/recortar_elenco.py`, `personajes/`
- **Skill:** Unslop Anything
- **Esfuerzo:** S
- **Riesgo de regresión:** Bajo
- **Impacto:** Alto
- **Se acepta si:** Sobre fondo oscuro, a 200 %, no hay línea clara en ninguna imagen.

### V2 · Acercar el 3D al resto

- **Problema:** El capítulo 5 parece otro juego.
- **Evidencia:** Comparación lado a lado.
- **Causa probable:** Modelos simples con colores planos.
- **Solución:** Sin cambiar el motor: materiales, luz y paleta de los fondos 2D, y la cámara cercana del piloto.
- **Archivos o assets:** `escena.mjs`, `modelos/*.glb`
- **Skill:** light-scene, blender-pbr-materials
- **Esfuerzo:** L
- **Riesgo de regresión:** Alto
- **Impacto:** Alto
- **Se acepta si:** Cinco personas ubican el capítulo dentro del mismo juego. Sigue a 60 fps en el iPhone.

### V3 · Letra legible y botón principal claro

- **Problema:** Textos de 8 a 11 px; botones iguales en 1 y 3.
- **Evidencia:** Medición a 932×430.
- **Causa probable:** Regla de color aplicada al primer botón, que está oculto (`cap1-compras.mjs:56`).
- **Solución:** Mínimo de 12 px, amarillo solo en la acción principal y sin ayuda de teclado en pantallas táctiles.
- **Archivos o assets:** `cap1`, `cap2`, `cap3`, `cap4`, `cap6`, `mapa.mjs`
- **Skill:** Game UI/UX
- **Esfuerzo:** S
- **Riesgo de regresión:** Bajo
- **Impacto:** Medio
- **Se acepta si:** Ningún texto baja de 12 px a 844×340 y hay un solo botón amarillo por tarjeta.

### V4 · Sonido con carácter

- **Problema:** Sin música en partida y con el mismo clic para todo.
- **Evidencia:** Conteo de llamadas y de sonidos reales.
- **Causa probable:** Un banco chico, reutilizado.
- **Solución:** Guitarra suave en partida que baja en los momentos clave, y un sonido propio por suceso importante.
- **Archivos o assets:** `audio.mjs` y los capítulos
- **Skill:** Build Game Audio Feedback
- **Esfuerzo:** M
- **Riesgo de regresión:** Bajo
- **Impacto:** Alto
- **Se acepta si:** A ciegas, una persona distingue acierto, error, aviso y final. Silenciar corta todo.

### V5 · Fogonazo de la cinemática 2

- **Problema:** Una pantalla blanca completa tapa la escena.
- **Evidencia:** Captura en Opus 2.
- **Causa probable:** Transición de tiempo resuelta con blanco.
- **Solución:** Humo que cruza la parrilla. Con movimiento reducido, un corte simple.
- **Archivos o assets:** `cine-guion.mjs` de Opus
- **Skill:** Game Feel
- **Esfuerzo:** S
- **Riesgo de regresión:** Bajo
- **Impacto:** Medio
- **Se acepta si:** Ningún cuadro queda blanco por completo y la acción se sigue siempre.

### V6 · Detalles del 3 al 6

- **Problema:** Seis lugares contra diez, chorro que no sale de la canilla, platos flotando y sillitas en el aire.
- **Evidencia:** Capturas de los capítulos 3 a 6.
- **Causa probable:** Piezas hechas por separado.
- **Solución:** Igualar los lugares, alinear el chorro, dibujar un escurridor y asentar las sillitas.
- **Archivos o assets:** `cap4-mellis.mjs`, `cap6-platos.mjs`, `patio.glb`
- **Skill:** Mamba Control Visual
- **Esfuerzo:** M
- **Riesgo de regresión:** Bajo
- **Impacto:** Medio
- **Se acepta si:** Cada objeto toca una superficie y su sombra lo confirma.

### V7 · Pantalla completa en celular

- **Problema:** Quedan franjas borrosas a los lados.
- **Evidencia:** A 932×430 en los cinco capítulos 2D.
- **Causa probable:** Fondos de 16:9.
- **Solución:** Extender los fondos hasta 19,5:9 solo con decorado.
- **Archivos o assets:** `fondos/*.webp`, `fondos.mjs`
- **Skill:** Impeccable
- **Esfuerzo:** M
- **Riesgo de regresión:** Bajo
- **Impacto:** Medio
- **Se acepta si:** Sin franjas a 932×430 y sin mover ninguna zona de juego.

## Orden recomendado

1. E1, E2 y E3; después la prueba familiar (D8) y el iPhone (E9).
2. D1 y D2: los dos cambios que más diversión agregan.
3. E8, cuando Facundo elija cinemáticas. Es la base de las etapas 3 y 4.
4. A2 y A3 antes que cualquier retoque visual general.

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

---
Informe navegable con todas las capturas: `INFORME.html`. Otros documentos: `AUDITORIA-INTEGRAL.md`, `AUDITORIA-PERSONAJES-ANIMACIONES.md`, `PLAN-DE-CORRECCION.md`.
