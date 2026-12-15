# Lois y Kichi
Miniaturas estilizadas originales en lenguaje de fieltro y muñeco. Cabezas grandes y mirada alta para la cámara del quincho. Costuras, tela mate y brillos cosidos a la geometría comparten el lenguaje visual del personaje principal. El pañuelo, las manchas y la punta blanca de la cola identifican a Lois en movimiento. El bigote, los rulos grises y las rayas celestes distinguen a Kichi, sin escudos ni marcas. Si se suman o adaptan integrantes familiares en versiones privadas, se conserva esta misma escala, lenguaje estilizado y sistema de anclajes rígidos, sin guardar fotografías reales en el repositorio.

Generar ambos GLB con `python3 elenco.py` y las planchas de comprobación con `blender -b --factory-startup -P poses.py`. Se usa el generador compartido de mallas del taller, incluido en el propio script. Cada nodo es una malla rígida con COLOR_0 y sin texturas externas. Suelo Y=0, arriba +Y, frente +Z, lado L en +X. Todos los giros parten de identidad.

- Lois tiene Body, Head, Tail, LegFL, LegFR, LegBL y LegBR. La cola oscila en Y. Las patas alternan en X por pares diagonales, FL con BR y FR con BL.
- Kichi tiene Body, Head, ArmL, ArmR, LegL y LegR. Para sentarlo, girar las piernas −75° y los brazos −67° en X. La base del cuerpo queda a 0,36 del origen. Al festejar, los brazos giran −142° en X con apertura de hombros.
