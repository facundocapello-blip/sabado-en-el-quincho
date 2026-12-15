# Miniaturas de Sábado en el quincho

El muñeco lleva buzo turquesa para distinguirse de los ladrillos y la mesa. La costura del pelo, los dos broches amarillos, el pañuelo y el sol de la espalda ayudan a leer la dirección desde arriba. La parrilla tiene leña, brasas y una mesada despejada junto al repasador. Todo se dibuja con geometría estilizada de miniatura/fieltro. A partir de V1.1+, los personajes pueden adaptarse como caricaturas/miniaturas estilizadas inspiradas en integrantes reales de la familia para uso privado; las fotos de referencia siempre se mantienen fuera del repositorio.

## Anclajes en PlayCanvas

Los dos GLB usan Y hacia arriba y miran a +Z, con la base en el origen. Los ángulos locales iniciales son cero. Los hombros ArmL y ArmR cargan con −75° en X. La tabla de 1,15 × 0,09 × 0,65 se centra en Grip (0, 0.925, 0.575) o en Apoyo (0.66, 0.975, 0.17). Head gira desde el cuello. LegL y LegR giran sobre las caderas. Para ángulos de hasta 27°, el desplazamiento vertical durante el paso se aproxima con 0.039 × sin(π/2 × |ángulo| / 27).

## Cómo regenerar y revisar

Desde esta carpeta, con Python 3 y Blender, se pueden regenerar las mallas y los archivos editables. La revisión de Blender guarda las escenas de cada objeto antes de agregar la tabla de prueba y la iluminación. Las vistas de control usan 17° y 47° de elevación para el muñeco, y 37° para la parrilla.

```sh
python3 taller.py
python3 validar.py
blender -b -t 4 --factory-startup --python-exit-code 1 -P revisar.py -- parrilla jugador
```

