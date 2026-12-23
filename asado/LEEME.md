# «Que salga todo junto» · minijuego del asador

- **Jugar:** https://facundocapello-blip.github.io/sabado-en-el-quincho/asado/
- **Regla:** cada corte caliente servido junto duplica el aplauso (1, 2, 4, 8…). Se enfría en 4 s. Partida de 60 s; los mismos cortes para todos en la semana.
- **Criterio de la prueba:** si dos o tres personas no piden revancha solas, se cambia o se tira.
- `src/` reglas y vista · `arte/` cortes y personajes · `python asado/armar.py` arma `publicar/index.html` (un solo archivo, sin pedidos a la red).
- Pruebas (NODE_PATH con playwright, usan Edge): `node pruebas/jugarla.cjs <carpeta>`, `node pruebas/descuidos.cjs <carpeta>`, `node pruebas/tamanos.cjs publicar/index.html <carpeta>`, `node pruebas/bots.cjs`.
- Los puntajes quedan en el navegador de cada equipo: no hay ranking compartido.
- El sonido es sintético y provisorio.
- Los originales (referencias, imágenes sin recortar) quedan solo en la PC, en `local/prueba-asado/`. No subirlos.
