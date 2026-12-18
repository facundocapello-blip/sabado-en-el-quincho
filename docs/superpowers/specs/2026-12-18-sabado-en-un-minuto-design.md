# El sábado en un minuto · diseño

Fecha: 2026-12-18 · Rama: `saga/minuto` (sale de `feel/juice-aaa`, `896a430`) · Estado: **aprobado por Facundo el 2026-12-18; etapa 1 construida, falta su prueba en iPhone**

Marcas: **[F]** lo decidió Facundo · **[P]** propuesta de Claude, corregible.

## 1. Qué es y para qué

Un modo corto, aparte de la campaña, con 4 escenas de unos 15 segundos que se juegan con un solo toque en un iPhone horizontal.

- **[F]** 3 o 4 escenas cortas, 1 toque, 844×390, con un rol visual y mecánico concreto para Lale, Lois, Kichi, las mellis y Martu.
- **[F]** Sin diálogo largo ni listas de frases: acciones visuales graciosas y jugabilidad clara.
- **[F]** Modo aparte: los 6 capítulos no cambian.
- **[F]** Arte con dibujos cuadro a cuadro, en el estilo actual.
- **[P]** Para qué: que cualquiera de la familia agarre el teléfono y juegue sin que nadie le explique.

**Sale bien si:** alguien que nunca lo jugó entiende cada escena en el primer o segundo intento, la vuelta completa dura menos de 80 segundos y pide revancha.

**Sale mal si:** hay que leer para entender, se gana tocando sin mirar, un error se siente injusto o alguien de la familia queda como el torpe del chiste.

**Fuera de alcance:** puntajes numéricos, estrellas, guardar progreso, descargar la foto, dificultad elegible, otros personajes y cambios en los 6 capítulos.

## 2. Formas consideradas

| Forma | A favor | En contra |
|---|---|---|
| **A. Dibujos cuadro a cuadro — elegida [F]** | Igual al juego actual; reutiliza mucho; liviana | Hay que crear cuadros nuevos y cuidar que la cara no cambie |
| B. Muñecos articulados | Un dibujo por personaje alcanza | Se notan las uniones; desentona |
| C. 3D como «¡A la mesa!» | Movimiento libre | Faltan modelos; lo más largo y pesado; se cruza con trabajo en curso |

## 3. Reglas comunes

- **Un toque en cualquier parte de la pantalla.** Cuenta al apoyar el dedo, no al levantarlo. Mantener apretado no hace nada. En computadora: clic, Espacio o Enter.
- **Cada corte, bocado u obstáculo se resuelve una sola vez:** acierto o un error, nunca más de uno.
- **Siempre se termina.** No hay vidas ni game over.
- **Tocar sin mirar no sirve.** Cada escena tiene una consecuencia para el toque a destiempo.
- **Todo peligro avisa antes**, con movimiento y sonido, al menos 0,5 s.
- **Lois es el marcador.** Cada error termina en su boca. La panza tiene 4 tamaños según los errores acumulados: 0–2, 3–6, 7–11, 12 o más. Cada error da un rebote de panza aunque no cambie de tamaño. El máximo posible es 25 (6 + 6 + 7 + 6).
- **Sin texto durante el juego.** Al empezar cada escena, un dedo dibujado toca una vez y el personaje muestra su acción (1,2 s). Ese toque de muestra no puntúa.
- **Ritmo de cada escena:** muestra 1,2 s → juego 12 a 16 s → remate 1,5 s → corte a la siguiente.
- **Pantalla:** lienzo 16:9 centrado (693×390 en el iPhone) con el fondo desenfocado a los costados. Lo importante va entre 8 % y 92 % del ancho y entre 13 % y 82 % del alto, para librar el notch y las barras. Coordenadas normalizadas, como el resto del juego.
- **En pantalla solo hay:** 4 puntos de avance arriba a la izquierda y pausa arriba a la derecha (≥ 44×44 px). Tocar pausa no cuenta como jugada. Pausa ofrece seguir, sonido y volver al mapa. En teclado: Esc pausa y M silencia.
- **Vertical:** se usa el aviso de girar que ya existe y el juego queda en pausa. También pausa si se cambia de app.
- **El iPhone no vibra desde una página web.** Cada acierto y error se tiene que entender con imagen y sonido, y también con el sonido apagado.
- **Movimiento reducido:** sin temblor, pausas de impacto ni zoom; los avisos y las acciones se mantienen.

## 4. Escenas

Los tiempos son puntos de partida **[P]**; se ajustan jugando.

### Escena 1 · La parrilla
**Toque:** Lale da vuelta el corte. **Fondo:** el de la parrilla.

```
│ ●○○○                                  Ⅱ │
│            [ parrilla: 1 corte ]        │
│   cola de Lois ~>   ◎ borde dorado      │
│  Lois                        Lale+pinza │
```

1. Entran 6 cortes, de a uno: chorizo, provoleta, vacío, chorizo, tira, chorizo.
2. Cada corte se infla y humea cerca de 1 s. Después el borde se pone dorado: ventana de 0,7 s, que baja a 0,5 s en los dos últimos.
3. **Tocar en dorado:** vuela, gira y cae del lado cocido.
4. **Tocar antes:** se resbala de la pinza y se lo lleva Lois.
5. **No tocar:** se carboniza, Lale lo esconde atrás de la espalda y Lois lo encuentra.
6. **La trampa (cortes 3 y 5):** la cola asoma 0,6 s antes y el hocico aparece justo cuando el borde se dora. Si lo das vuelta ahí, Lois lo caza en el aire. El hocico se va a los 0,45 s y el dorado dura 0,6 s más.
7. **Remate:** Lois tira de un chorizo y sale la ristra entera.

### Escena 2 · La tele
**Toque:** Martu se agacha (0,55 s abajo; después 0,35 s parada antes de poder repetir). **Fondo:** el interior del quincho.

```
│ ○●○○                                  Ⅱ │
│          Kichi en el sillón   ~almohadón│
│  Martu+panera →                         │
│                        Lois esperando   │
```

1. Martu cruza sola de izquierda a derecha 3 veces, 4,5 s cada una: con la panera, la ensaladera y los vasos de plástico en la cabeza.
2. La tele está del lado del jugador y no se ve: se nota por el resplandor en la cara de Kichi.
3. En cada cruce hay 2 obstáculos, primero Kichi y después el almohadón. El peligro de cada uno dura 0,25 s:
   - **Kichi:** aprieta los apoyabrazos, tiembla 0,6 s y salta con los brazos abiertos.
   - **Almohadón:** lo levanta 0,6 s y lo revolea a la altura de la panera.
4. **Agacharse a tiempo:** la carga salta un poquito y vuelve a caer justo en la cabeza.
5. **Error:** vuela parte de la carga y Lois la ataja. Martu hace un paso de baile para recuperar el equilibrio y sigue; nunca se cae ni se lastima.
6. **Remate:** último gol; Kichi la sube a los hombros y ella levanta la panera como una copa.

### Escena 3 · Las mellis
**Toque:** soltás la cuchara-avioncito. **Fondo:** el interior del quincho, con las dos sillitas.

```
│ ○○●○                                  Ⅱ │
│          ← cuchara-avioncito →          │
│      Ema                     Valen      │
│                 Lois                    │
```

1. La cuchara vuela de un lado al otro por arriba de las dos. Ida y vuelta completa: 1,6 s.
2. Abre la boca una sola por vez. Son 6 bocados, con orden variado según la semilla y nunca más de 2 seguidos para la misma.
3. **Valen avisa:** 0,5 s antes señala a quién le toca; si le toca a ella, levanta el dedo («¡yo!»).
4. **Tocar sobre la boca abierta:** la cuchara aterriza y ella mastica feliz. Cuenta como «sobre la boca» el último 25 % del recorrido de ese lado. Un aro punteado marca el lugar y se pone dorado cuando hay que tocar.
5. **Ema acelera:** cuando come, aplaude y la cuchara va un 8 % más rápido, con un tope de 1,3 s por ida y vuelta.
6. **Tocar mal:** puré en la nariz de la más cercana, que se ríe; lo que cae es para Lois. **No tocar en 2,2 s:** pone cara de fastidio y el bocado es para Lois.
7. **Remate jugable, «compartir»:** las dos abren la boca juntas y la cuchara baja a 2,2 s por ida y vuelta. Tocando en el centro se parte en dos, comen a la vez, miran al techo y tiran un beso. Si a los 3,5 s no salió, comparten igual pero con puré en las dos narices, y cuenta un error.

### Escena 4 · ¡A la mesa!
**Toque:** Lale salta con la tabla (0,6 s en el aire). Un toque hasta 0,12 s antes de aterrizar vale para el salto siguiente. **Fondo:** panorámica nueva, de la parrilla a la mesa, con cámara que lo sigue.

```
│ ○○○●                                  Ⅱ │
│   Kichi (atrás)        mellis (atrás)   │
│   Lale+tabla →   ● pelota    Martu ✋→  │
│ Lois                                    │
```

1. Lale corre solo, siempre al 30 % del ancho. Martu va adelante, al 75 %, y levanta el brazo 0,7 s antes de que cada obstáculo llegue a Lale.
2. Son 6 obstáculos, en este orden: pelota, vaso, Lois, pelota, vaso, Lois.
   - **Pelota:** la patea Kichi desde atrás y viene picando bajo.
   - **Vaso de las mellis:** vuela desde las sillitas, cae y rueda.
   - **Lois:** se agazapa, mueve la cola y cruza corriendo.
3. **Error:** Lale trastabilla 0,4 s, salta un pedazo de la tabla y Lois lo ataja. No frena la carrera.
4. **Tocar de más:** aterrizar sobre el obstáculo también es error.
5. **Remate:** frena derrapando, la tabla se desliza y queda clavada en el centro de la mesa. Flash suave y foto.

**[P]** En «¡A la mesa!» de la campaña la tabla la lleva Facu. Acá la lleva Lale, porque es uno de los personajes pedidos y ya la viene cocinando desde la escena 1.

## 5. La foto final

Están Lale, Martu, Kichi, Ema, Valen y Lois. Muestra cómo jugaste, sin números:

| Escena | Qué se ve |
|---|---|
| 1 | De 0 a 6 cortes en la tabla |
| 2 | Panera llena (0–1 errores), por la mitad (2–3) o casi vacía (4–6) |
| 3 | Puré en las narices de las mellis: una mancha por cada vez que le cayó, hasta 3 |
| 4 | Migas y salsa en la remera de Lale: limpia (0–1 errores), manchada (2–3), un desastre (4–6) |
| Todas | La panza de Lois, en 4 tamaños |

Todos salen sonriendo, aun en la peor foto. Dos botones: **Otra vez** (arranca enseguida) y **Mapa**.

## 6. Entrada y límites con el juego actual

- **Página propia con link propio.** No hay botón en el mapa. Sumarlo al juego principal es una decisión posterior de Facundo, coordinada con Antigravity.
- No se agrega a la lista de capítulos: cambiaría el 6/6 y las estrellas de la campaña. No da ni quita estrellas, ni desbloquea nada.
- Carpeta propia (`dist/saga/minuto/`), con la misma firma de montaje y limpieza que los capítulos y la postal.
- Reglas puras separadas de la vista, probadas con `node --test`. El azar sale de una semilla: misma semilla, misma partida.
- Reutiliza la capa de efectos (`feel.mjs`), el sonido (`audio.mjs`) y los fondos existentes.

### Convivencia con Antigravity

- **[F]** Este modo va por aparte, porque Antigravity está trabajando en el mismo proyecto. Según `local/produccion-visual/ESTADO-ARTE.md` (18/12), tiene a cargo el proyecto completo y un piloto propio de «La Parrilla» con un Lale nuevo.
- Este modo trabaja solo en la rama `saga/minuto` y la carpeta `proyectos/Sabado-minuto`. No escribe en `local/`, ni en las otras ramas, ni en la carpeta principal.
- Los archivos del juego actual se usan sin modificarlos. Lo nuevo va en archivos nuevos; si hace falta otro sonido, va en la carpeta del modo. De los archivos compartidos solo cambia `ESTADO.md`, para registrar el avance en esta rama.
- **[P]** Las escenas 1 y 4 usan a Lale y quedan en espera: no se dibuja otro Lale ni se construye otra parrilla hasta que Facundo cierre el piloto de Antigravity. Ahí se decide si la escena 1 toma ese Lale, se simplifica o se saca.

## 7. Arte

Ya está: las 6 caras de cada melli en la sillita, la cuchara, el vaso volando, la panera, la ensaladera, los vasos, los cortes crudos y cocidos, la pinza, Lois asomado/corriendo/agazapado y Kichi con los brazos abiertos.

| Etapa | Dibujos nuevos |
|---|---|
| 1 | Valen señalando a Ema; Valen con el dedo levantado; mancha de puré; Lois echado con 4 panzas |
| 2 | Martu: 4 cuadros caminando, agachada, baile de equilibrio, festejo; sillón; Kichi sentado, tenso y en el salto; Kichi con Martu a los hombros; almohadón |
| 3 (en espera) | Lale de medio cuerpo con pinza: espera, voltea, esconde; ristra de chorizos; cola de Lois |
| 3 (en espera) | Lale con la tabla: 4 cuadros corriendo, 2 saltando, 1 trastabillando; Martu corriendo (4) y con el brazo en alto; pelota; panorámica; poses y manchas de la foto |

- Cada personaje nuevo se dibuja a partir de su pose actual como referencia. Misma altura, luz y apoyo de pies en todos los cuadros.
- **Martu [P]:** personaje original de 4 años con delantal naranja, sin usar ninguna foto. El nombre ya figura en el juego publicado. Si Facundo prefiere que se le parezca, lo decide antes de la etapa 2; ninguna foto entra al repositorio.
- Nadie queda quieto: respiración, parpadeo o rebote siempre.
- Peso máximo agregado por todo el modo: 2 MB. Cada escena carga lo suyo mientras se juega la anterior.

## 8. Etapas

1. **Prueba del toque:** solo la escena 3 (las mellis), con su remate, la panza de Lois y «Otra vez». Como hay solo 7 errores posibles, la panza usa una escala provisoria: 0, 1–2, 3–4, 5 o más. Facundo la prueba en su iPhone. Si el toque no divierte, se cambia la mecánica antes de dibujar más.
2. **La tele**, con Martu, y el pase entre escenas.
3. **En espera del piloto de Antigravity:** la parrilla, ¡A la mesa! y la foto final.

**Publicar el link de prueba necesita el OK de Facundo cada vez.**

**Dependencia:** la rama sale de `feel/juice-aaa`, que tiene 5 commits todavía sin publicar. Integrar este modo lleva también esos cambios.

## 9. Cómo se comprueba

- Reglas: bordes de cada ventana de tiempo, tocar sin parar, no tocar nunca y repetir la misma semilla.
- Tocar sin parar tiene que dar peor resultado que jugar mirando, en las 4 escenas.
- Chrome real a 844×390 y 1280×720: recorrido completo, consola sin errores y entrar/salir 5 veces sin restos.
- Las pruebas actuales (158) siguen pasando.
- iPhone real de Facundo: tacto, sonido, notch y barras de Safari. Es lo único que no se puede comprobar desde acá.

## 10. Queda a criterio de quien construye

Nombres de archivos dentro de la carpeta, DOM o canvas para cada elemento, curvas de animación, partículas, sonidos y ajuste fino de tiempos, respetando las reglas de la sección 3.
