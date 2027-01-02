---
name: mobile-game-qa
description: Comprobar controles, pausas, audio y navegación en móvil horizontal y escritorio.
---

# mobile-game-qa

1. Serví la copia de prueba por HTTP local. Registrá SHA y navegador. Ejecutá node --test tests/*.mjs y revisá los requisitos de tests/pausa.cjs y tests/letra.cjs. Probá mapa, inicio, derrota, revancha, victoria y regreso en 844×390 y 1280×720.
2. Probá dedo fuera del área, segundo dedo, pointercancel, pausa durante arrastre, rotación y vuelta desde segundo plano. Verificá que se libere la entrada, que no se duplique el puntaje ni el audio y que no avance el reloj en pausa. Repetí entradas y salidas y compará errores y tiempos de cuadro.
3. Separá resultados de emulación y Safari físico por HTTPS. Informá cada fallo con pasos, esperado, observado, severidad y evidencia. Marcá como pendiente cualquier entorno sin ejecutar.
