# Guion · 6 mini-cinemáticas de «Operación Asado»

Cada escena dura 8 o 9 segundos y termina en el gag que da pie a «¡Jugar!». Los nombres entre paréntesis son poses (`idle`, `talk`, `action`, `celebrate`) o archivos de `dist/saga/props/`.

## En video (24/12/2026)

Facundo pidió rehacer las seis en video. Son dos tomas por escena, con voz y texto; las dibujadas de más abajo quedan para cuando el video no carga o el celular pide menos movimiento. Los diálogos se acortaron a lo que entra en cada toma:

1. **Lale:** ¡Hoy sale el asado del año! · **Lale:** ¡Falta todo! · **Cepi:** Tranqui, yo voy a comprar.
2. **Cepi:** ¿Alguien pidió carbón? · **Lale:** Esto lleva paciencia. · **Ze Lois:** ¿Ya está?
3. **Lale:** ¡Un aplauso para el asador! · **Ze Lois:** ¿Comiste, Luisa? · **Luisa:** ¿Y dónde querés que coma? ¡No hay platos!
4. **Kichi:** Mirá qué tranquilas. Un milagro. · **Kichi:** ¡Mami! ¡Que no pueden!
5. **Lale:** Facu, es toda tuya. · **Facu:** ¡Permiso, que quema! · **Facu:** ¡No, Lois, no!
6. **Ze Lois:** ¿Y quién lava los platos? · **Lale:** Yo cociné. · **Cepi:** Bueno... dale.

## 1. ¡Falta todo! · Intro → Cap. 1 · 9 s

- **Fondo:** `cap2-parrilla`, con las brasas tapadas por una sombra: está fría.
- **Personajes:** Lale (`celebrate`, después `idle`) y Cepi (`talk`, después sus cuadros de corrida `cepi_run1–4`).
- **Diálogos:**
  - **Lale:** ¡Hoy sale el asado del año!
  - **Lale:** ¿Y el carbón? ¿Y el pan? ¡Falta todo!
  - **Cepi:** Yo paso a comprar el carbón y resuelvo todo.
- **Gag final:** Cepi sale disparado y se olvida la canasta (`canasta_cepi`). Medio segundo de nada. Vuelve marcha atrás, la manotea y ahora sí se va corriendo. → **¡Jugar!**

## 2. ¿Ya está? · Cap. 1 → Cap. 2 · 8 s

- **Fondo:** `cap2-parrilla`, todavía fría.
- **Personajes:** Cepi (`celebrate`, con la canasta), Lale (`action`, con el `abanico`) y Ze Lois (`idle`).
- **Diálogos:**
  - **Cepi:** ¿Alguien pidió carbón?
  - **Lale:** Esto lleva paciencia. Acá nadie me apura.
  - **Ze Lois:** ¿Ya está?
- **Gag final:** Lale da un solo abanicazo y el humo tapa toda la pantalla. Cuando se despeja, Ze Lois está pegado a la parrilla con plato y cubiertos (`plato_cubiertos`). Ahí dice su línea. → **¡Jugar!**

## 3. ¿Dónde querés que coma? · Cap. 2 → Cap. 3 · 8 s

- **Fondo:** `cap3-mesa`: el mantel puesto y nada arriba.
- **Personajes:** Lale (`celebrate`), Ze Lois (`talk`, después `idle`) y Luisa en off.
- **Diálogos:**
  - **Lale:** ¡Salió a punto! ¡Aplauso para el asador!
  - **Ze Lois:** ¿Comiste, Luisa? ¿Comiste, Luisa?
  - **Luisa (off):** ¿Dónde querés que coma, Ze Lois? ¡No hay platos!
- **Gag final:** un solo vaso (`vaso_mesa`) cruza patinando toda la mesa vacía y se cae del otro lado. *¡Crash!* Ze Lois, sin perder la sonrisa, te señala a vos. → **¡Jugar!**

## 4. Qué tranquilas · Cap. 3 → Cap. 4 · 8 s

- **Fondo:** `cap4-sillitas`.
- **Personajes:** Kichi (`idle`, después `kichi_cabron`), Ema y Valen atrás, en sus sillitas (`ema_fussy` y `valen_fussy`, después `ema_happy` y `valen_happy`), Luisa en off con el `tenedor_carne`.
- **Diálogos:**
  - **Kichi:** Mesa puesta y las mellis tranquilas. Un milagro.
  - **Luisa (off):** ¡Dejalas, Kichi, si es un pedacito re tiernito!
  - **Kichi:** ¡Mami! ¡Que no pueden!
- **Gag final:** detrás de Kichi, Ema y Valen vienen tironeando de la `panera` desde el primer segundo. Las dos la sueltan a la vez: la panera vuela y le cae de sombrero a Kichi. Arriba se prende el cartel **«¡CABRÓN!»**. → **¡Jugar!**

## 5. Hay que compartir · Cap. 4 → Cap. 5 · 8 s

- **Fondo:** `cap3-mesa` en plano cerrado, con el borde del mantel abajo.
- **Personajes:** Lale (`talk`), Facu (`celebrate`, con la tabla), Ema y Valen (`ema_kiss` y `valen_kiss`) y Lois (`lois_peek`).
- **Diálogos:**
  - **Lale:** ¡Sale la tabla estrella! Facu, es toda tuya.
  - **Facu:** ¡Paso libre, que quema!
  - **Ema y Valen:** ¡Hay que compartir!
- **Gag final:** las mellis tiran el beso al techo. Por debajo del mantel sube Lois, relamiéndose. Facu levanta la tabla un poco y Lois sube un poco. Facu la levanta más y Lois sube más. Se miran. → **¡Jugar!**

## 6. Yo cociné · Cap. 5 → Cap. 6 · 8 s

- **Fondo:** `cap6-bacha`.
- **Personajes:** Ze Lois (`celebrate`), Lale (`idle`), Facu (`action`) y Cepi (`celebrate`).
- **Diálogos:**
  - **Ze Lois:** ¡Qué asado! ¿Y quién lava los platos?
  - **Lale:** Yo cociné.
  - **Facu:** Yo llevé la tabla.
- **Gag final:** cada uno desaparece apenas termina su excusa. Ze Lois también. Queda Cepi solo, todavía festejando. Al lado caen los platos (`plato_sucio`), la fuente y, último, la tabla engrasada (`tabla_sucia`). La esponja (`esponja_espuma`) le aterriza en la gorra. → **¡Jugar!**

## Para producirlas

- **La pala de Lale es el abanico.** No hay sprite de pala, y el abanico es lo que el jugador usa enseguida en el Cap. 2.
- **La tabla de la escena 5** se arma con `tabla_limpia` y los cortes cocidos encima (`vacio_cooked`, `tira_cooked`, `chorizo_cooked`).
- **`kichi_cabron` es de medio cuerpo:** encuadrarlo de la cintura para arriba.
- **Lois sube desde el borde inferior del cuadro,** porque la mesa está pintada en el fondo y no se puede meter nada debajo.
- **Se saltean con un toque,** y los globos alcanzan para seguirlas sin sonido.
