"""Los temas del juego: rock electrónico alegre, con bajo saltarín, notas repetidas, palmas y saxo.

Melodías y riffs propios. Mismos requisitos y grabación que componer.py.
Uso: python3 arte/musica/rock.py [mapa cap1 ...]   →  dist/musica/<tema>.mp3
Si cambia el tempo o la cantidad de compases, copiar la duración que imprime a TEMAS en dist/audio.mjs.
"""
from componer import Tema, acorde, main

PIANO, EPIANO, CLAVI, XILO, VIBRA, GLOCK, ORGANO, G_LIMPIA, G_TAPADA, G_ROCK = 1, 4, 7, 13, 11, 9, 18, 27, 28, 29
BAJO_PUA, BAJO_SINTE, SAXO, TROMP, BRONCES, CUADRADA, SIERRA, CUERDAS = 34, 38, 66, 56, 61, 80, 81, 50
KICK, CAJA, PALMA, HAT, HAT_AB, PLATO, PANDERO, TOM_G, TOM_M, TOM_A = 36, 38, 39, 42, 46, 49, 54, 45, 47, 50

# (corchea, duración, semitonos desde la fundamental)
SALTARIN = ((0, .8, 0), (1.5, .4, 0), (2, .8, 12), (3.5, .4, 0), (5, .8, 7), (6, .4, 12), (7, .8, 7))
FUNKY = ((0, .9, 0), (1.5, .4, 12), (3, .8, 0), (4.5, .4, 7), (6, .8, 12), (7, .7, 7))
GALOPE = tuple((c, .75, 12 if c in (3, 6) else 0) for c in range(8))
BOOGIE = tuple((c, .85, s) for c, s in enumerate((0, 0, 4, 4, 7, 7, 9, 7)))
DISCO = tuple((c, .7, 12 if c % 2 else 0) for c in range(8))


def base(nivel, riff, tin='tin', ritmo='g', contratiempo=False):
    """nivel 1: bajo, palmas y el «tin tin»; 2: entra la batería; 3: estribillo con todo."""
    def tocar(k, t, a, i):
        _, tonos = acorde(a)
        r = k.bajo(a, 0, 33)
        for c, d, s in riff:
            k.nota('b', t + c, d, r + s, 92 if c == 0 else 80, .012)
        # El «tin tin»: una nota aguda repetida que cambia con el acorde
        agudo = next(p for p in range(74, 90) if p % 12 in tonos)
        for c in range(8):
            k.nota(tin, t + c, .45, agudo + (12 if nivel == 3 and c in (3, 6) else 0), 78 if c in (0, 3, 6) else 56, .012)
        k.golpe(t + 2, PALMA, 82); k.golpe(t + 6, PALMA, 86)
        if nivel == 1:
            k.golpe(t, KICK, 74); k.golpe(t + 3, KICK, 56)
            for c in range(1, 8, 2):
                k.golpe(t + c, HAT, 38)
        else:
            for c in (0, 3, 4) if i % 2 == 0 else (0, 4, 5):
                k.golpe(t + c, KICK, 96)
            k.golpe(t + 2, CAJA, 92); k.golpe(t + 6, CAJA, 96)
            for c in range(8):
                k.golpe(t + c, HAT, 46 if c % 2 else 60)
            for c in (1, 3, 5, 7) if contratiempo else (0, 1.5, 3, 4, 5.5, 7):
                k.rasgueo(ritmo, t + c, a, 66, .55, desde=55, voces=3)
        if nivel == 3:
            for c in range(8):
                k.golpe(t + c, PANDERO, 34 if c % 2 else 46)
            for p in [x for x in range(57, 74) if x % 12 in tonos][:4]:
                k.nota('pad', t, 7.6, p, 58)
        if i == 0 and nivel > 1:
            k.golpe(t, PLATO, 78)
        if i == 7:  # redoble para pasar a la parte siguiente
            for c, tom in ((4, TOM_A), (4.5, TOM_A), (5, TOM_M), (6, TOM_M), (6.5, TOM_G), (7, TOM_G)):
                k.golpe(t + c, tom, 66 + 4 * c)
    return tocar


def armar(k, versos, coro, riff, voz, voz_coro, tin, ritmo, vuelta=False, contratiempo=False, octava_coro=0,
          riff_coro=None, bajo=BAJO_PUA, vols=(86, 60, 62, 104, 100)):
    v_b, v_tin, v_r, v_voz, v_coro = vols
    k.bateria = 16
    k.canal('b', bajo, v_b); k.canal('tin', tin, v_tin, 82); k.canal('g', ritmo, v_r, 38); k.canal('pad', CUERDAS, 34, 90)
    k.canal('v', voz, v_voz, 58); k.canal('c', voz_coro, v_coro, 70)
    acordes, m = versos
    if vuelta:  # solo la entrada: bajo, palmas y tin tin
        k.seccion(' '.join(acordes.split()[:4]), base(1, riff))
    k.melodia('v', k.seccion(acordes, base(1 if not vuelta else 2, riff, contratiempo=contratiempo)), m, 92, corte=.8)
    ac, mc = coro
    s = k.seccion(ac, base(3, riff_coro or riff, contratiempo=contratiempo))
    k.melodia('c', s, mc, 96, octava_coro, corte=.85)
    k.melodia('v', s, mc, 70, terceras='v', corte=.8)
    s = k.seccion(acordes, base(2, riff, contratiempo=contratiempo))
    k.melodia('v', s, m, 92, corte=.8); k.melodia('c', s, m, 74, octava_coro, corte=.7)
    return k


def mapa():
    """Bienvenida: arranca con bajo, palmas y tin tin, y explota en el estribillo con saxo."""
    return armar(Tema('mapa', 118, 8, 'D E F# G A B C#'),
        ('D Bm G A D Bm G A',
         'F#5:1 F#5:1 F#5:1 E5:.5 F#5:1.5 A5:1 F#5:2|D5:1 D5:1 D5:1 C#5:.5 D5:1.5 F#5:1 D5:2|'
         'B4:1 D5:1 G5:1.5 F#5:.5 E5:1 D5:1 B4:2|C#5:1 E5:1 A5:1.5 G5:.5 E5:2 -:2|'
         'F#5:1 F#5:1 F#5:1 E5:.5 F#5:1.5 A5:1 F#5:2|D5:1 D5:1 D5:1 C#5:.5 D5:1.5 F#5:1 D5:2|'
         'G5:1 G5:1 G5:1 F#5:.5 G5:1.5 B5:1 G5:2|A5:1.5 G5:.5 E5:1 C#5:1 E5:2 -:2'),
        ('G A D Bm G A D D',
         'B5:3 A5:1 G5:2 D5:2|C#6:3 B5:1 A5:2 E5:2|D6:1.5 D6:.5 A5:1 F#5:1 A5:4|D6:1 C#6:1 B5:2 F#5:4|'
         'G5:1 A5:1 B5:1 D6:1 B5:2 G5:2|A5:1 B5:1 C#6:1 E6:1 C#6:2 A5:2|D6:1.5 A5:.5 F#5:1 A5:1 D6:4|-:2 A5:1 A5:1 D5:2 -:2'),
        SALTARIN, PIANO, SAXO, CUADRADA, G_LIMPIA, vuelta=True, octava_coro=-1, vols=(88, 40, 62, 104, 108))


def cap1():
    """Rocanrol apurado: Cepi sale a buscar el carbón."""
    return armar(Tema('cap1', 144, 8, 'A B C# D E F# G#'),
        ('A A D A E D A E',
         'A4:1 C#5:1 E5:1 F#5:1 E5:2 C#5:2|-:1 E5:1 E5:1 F#5:1 E5:1 C#5:1 A4:2|D5:1 F#5:1 A5:1 B5:1 A5:2 F#5:2|'
         '-:1 E5:1 E5:1 F#5:1 E5:1 C#5:1 A4:2|B4:1 B4:1 G#5:2 F#5:1 E5:1 B4:2|A4:1 A4:1 F#5:2 E5:1 D5:1 A4:2|'
         'C#5:1 E5:1 A5:1.5 F#5:.5 E5:1 C#5:1 A4:2|B4:1 E5:1 G#5:1 B5:1 E5:2 -:2'),
        ('D D A A E E A E',
         'F#5:1 F#5:1 -:1 F#5:1 A5:2 F#5:2|D5:1 E5:1 F#5:1 D5:1 A5:4|E5:1 E5:1 -:1 E5:1 A5:2 E5:2|C#5:1 D5:1 E5:1 C#5:1 E5:4|'
         'G#5:1 G#5:1 -:1 G#5:1 B5:2 G#5:2|E5:1 F#5:1 G#5:1 B5:1 E6:4|C#6:1.5 B5:.5 A5:1 E5:1 F#5:1 E5:1 C#5:2|'
         'B4:1 D5:1 E5:1 G#5:1 B5:2 -:2'),
        BOOGIE, PIANO, SAXO, XILO, G_ROCK, vuelta=True, octava_coro=-1, vols=(84, 58, 44, 106, 108))


def cap2():
    """Funk de parrilla: Lale maneja el fuego con onda."""
    return armar(Tema('cap2', 112, 8, 'E F# G A B C D'),
        ('Em Em C D Em Em C B7',
         'B4:1 E5:1 -:1 E5:1 G5:1.5 E5:.5 D5:2|B4:1 D5:1 E5:2 -:4|G4:1 C5:1 -:1 C5:1 E5:1.5 C5:.5 G4:2|'
         'A4:1 D5:1 F#5:2 E5:1 D5:1 A4:2|B4:1 E5:1 -:1 E5:1 G5:1.5 E5:.5 D5:2|B5:1 A5:1 G5:1 E5:1 G5:2 E5:2|'
         'E5:1 G5:1 C6:2 B5:1 G5:1 E5:2|D#5:1 F#5:1 A5:2 B5:2 -:2'),
        ('G D Em C G D C B7',
         'D5:1 G5:1 B5:3 A5:1 G5:2|F#5:1 A5:1 D6:3 A5:1 F#5:2|E5:1 G5:1 B5:2 B5:1 A5:1 G5:2|G5:3 E5:1 C5:4|'
         'D5:1 G5:1 B5:3 A5:1 G5:2|F#5:1 A5:1 D6:3 A5:1 F#5:2|E6:1 D6:1 C6:2 G5:1 E5:1 G5:2|F#5:1 A5:1 B5:2 D#6:2 -:2'),
        FUNKY, G_LIMPIA, SAXO, CLAVI, CLAVI, octava_coro=-1, bajo=BAJO_SINTE, vols=(92, 52, 62, 106, 104))


def cap3():
    """Platos que saltan: xilofón, palmas y bronces."""
    return armar(Tema('cap3', 128, 8, 'G A B C D E F#'),
        ('G C G D Em C D G',
         'D5:.5 D5:.5 D5:1 G5:1 D5:1 B4:1 D5:1 G5:2|E5:.5 E5:.5 E5:1 G5:1 E5:1 C5:1 E5:1 G5:2|B5:1 A5:1 G5:1 D5:1 G5:2 D5:2|'
         'F#5:1 E5:1 D5:1 A4:1 D5:4|G5:.5 G5:.5 G5:1 B5:1 G5:1 E5:1 G5:1 B5:2|E5:1 G5:1 C6:2 B5:1 G5:1 E5:2|'
         'A5:1 F#5:1 D5:1 F#5:1 A5:1 B5:1 A5:2|B5:1 G5:1 D5:1 G5:1 G5:2 -:2'),
        ('C D G Em C D G G',
         'C6:2 B5:1 A5:1 G5:2 E5:2|D6:2 C6:1 B5:1 A5:2 F#5:2|B5:1.5 A5:.5 G5:1 B5:1 D6:4|B5:1.5 A5:.5 G5:1 E5:1 B4:4|'
         'E5:1 F#5:1 G5:1 A5:1 C6:2 G5:2|F#5:1 G5:1 A5:1 B5:1 D6:2 A5:2|G5:1 -:1 B5:1 -:1 D6:1 B5:1 G5:2|-:2 D5:1 D5:1 G5:2 -:2'),
        SALTARIN, XILO, BRONCES, CUADRADA, G_LIMPIA, riff_coro=DISCO, octava_coro=-1, vols=(84, 38, 58, 122, 88))


def cap4():
    """Ska con trompeta: las mellis no se quedan quietas."""
    return armar(Tema('cap4', 150, 8, 'C D E F G A B'),
        ('C Am F G C Am F G',
         'G5:1 G5:1 E5:1 G5:1 -:1 E5:1 C5:2|A5:1 A5:1 E5:1 A5:1 -:1 E5:1 C5:2|A5:1 G5:1 F5:1 A5:1 C6:2 A5:2|'
         'B5:1 A5:1 G5:1 D5:1 G5:2 -:2|G5:1 G5:1 E5:1 G5:1 -:1 E5:1 C5:2|A5:1 A5:1 E5:1 A5:1 -:1 E5:1 C5:2|'
         'F5:1 G5:1 A5:1 C6:1 A5:1 G5:1 F5:2|D5:1 E5:1 F5:1 F#5:1 G5:2 -:2'),
        ('F G C Am F G C C',
         'C6:1.5 C6:.5 C6:1 A5:1 F5:2 A5:2|D6:1.5 D6:.5 D6:1 B5:1 G5:2 B5:2|E6:1 D6:1 C6:1 G5:1 E5:2 G5:2|C6:1 B5:1 A5:1 E5:1 A5:4|'
         'A5:1 -:1 A5:1 -:1 C6:1 A5:1 F5:2|B5:1 -:1 B5:1 -:1 D6:1 B5:1 G5:2|E6:1 C6:1 G5:1 E5:1 C6:2 G5:2|C5:1 D5:1 E5:1 G5:1 C6:2 -:2'),
        SALTARIN, TROMP, SAXO, XILO, ORGANO, vuelta=True, contratiempo=True, octava_coro=-1, vols=(86, 54, 62, 84, 108))


def cap5():
    """Persecución: bajo al galope, guitarra y Lois atrás."""
    return armar(Tema('cap5', 154, 8, 'D E F G A A# C'),
        ('Dm Dm A# C Dm Dm A# A7',
         'D5:1 D5:1 F5:1 D5:1 G5:1 F5:1 D5:2|A5:1.5 G5:.5 F5:1 D5:1 F5:1 E5:1 D5:2|D5:1 D5:1 F5:1 D5:1 A#5:1 A5:1 F5:2|'
         'E5:1.5 F5:.5 G5:1 E5:1 C5:2 -:2|D5:1 D5:1 F5:1 D5:1 G5:1 F5:1 D5:2|A5:1 C6:1 D6:2 C6:1 A5:1 F5:2|'
         'A#5:1 A5:1 F5:1 D5:1 F5:4|E5:1 G5:1 A5:1 C#6:1 A5:2 -:2'),
        ('F C Dm A# F C A# A7',
         'A5:2 C6:1 A5:1 F5:2 C5:2|G5:2 C6:1 G5:1 E5:2 C5:2|F5:1 G5:1 A5:1 D6:1 A5:4|D6:1.5 C6:.5 A#5:1 F5:1 A#5:4|'
         'C6:1 C6:1 -:1 A5:1 C6:2 F5:2|C6:1 C6:1 -:1 G5:1 E6:2 C6:2|D6:1 C6:1 A#5:1 F5:1 D5:2 F5:2|E5:1 G5:1 C#6:1 E6:1 A5:2 -:2'),
        GALOPE, SIERRA, SAXO, CUADRADA, G_ROCK, vuelta=True, octava_coro=-1, vols=(84, 38, 46, 66, 112))


def cap6():
    """Disco de sobremesa: burbujas, piano eléctrico y a bailar con la esponja."""
    return armar(Tema('cap6', 116, 8, 'F G A A# C D E'),
        ('Fmaj7 Dm7 Gm7 C7 Fmaj7 Dm7 Gm7 C7',
         'C5:1 A5:1 -:1 A5:1 G5:1 F5:1 C5:2|A4:1 F5:1 -:1 F5:1 E5:1 D5:1 A4:2|A#4:1 D5:1 F5:1 G5:1 A#5:2 G5:2|'
         'G5:1 E5:1 C5:1 E5:1 G5:2 -:2|C5:1 A5:1 -:1 A5:1 G5:1 F5:1 C5:2|D5:1 F5:1 A5:2 C6:1 A5:1 F5:2|'
         'A#5:1 A5:1 G5:1 F5:1 D5:4|E5:1 G5:1 A#5:2 G5:2 -:2'),
        ('A#maj7 C7 Am7 Dm7 Gm7 C7 Fmaj7 C7',
         'D5:1 F5:1 A5:3 F5:1 D5:2|E5:1 G5:1 A#5:3 G5:1 E5:2|C6:1 C6:1 A5:2 G5:1 E5:1 C5:2|A5:1 A5:1 F5:2 D5:1 F5:1 A5:2|'
         'A#5:2 G5:1 D5:1 F5:2 D5:2|C5:1 E5:1 G5:1 A#5:1 C6:2 G5:2|A5:3 F5:1 C5:4|-:2 C5:1 E5:1 G5:2 -:2'),
        DISCO, EPIANO, SAXO, VIBRA, G_LIMPIA, octava_coro=-1, vols=(84, 62, 66, 104, 92))


def cap7():
    """Electrónica de juguete: Martu dibuja con campanitas y palmas."""
    return armar(Tema('cap7', 124, 8, 'C D E F G A B'),
        ('C F C G Am F G C',
         'E5:1 E5:1 G5:1 E5:1 C5:2 G4:2|F5:1 F5:1 A5:1 F5:1 C5:4|E5:1 G5:1 C6:1 G5:1 E5:2 G5:2|D5:1 E5:1 D5:1 B4:1 G4:4|'
         'C5:1 C5:1 E5:1 C5:1 A5:2 E5:2|A5:1 G5:1 F5:1 A5:1 C6:4|B5:1 G5:1 D5:1 G5:1 B5:1 A5:1 G5:2|C6:1 G5:1 E5:1 G5:1 C5:2 -:2'),
        ('F G Em Am F G C C',
         'A5:1.5 A5:.5 C6:2 A5:1 F5:1 C5:2|B5:1.5 B5:.5 D6:2 B5:1 G5:1 D5:2|G5:1 B5:1 E6:2 B5:2 G5:2|E6:1 C6:1 A5:2 E5:4|'
         'F5:1 A5:1 C6:1 A5:1 F5:2 A5:2|G5:1 B5:1 D6:1 B5:1 G5:2 B5:2|C6:1 -:1 G5:1 -:1 E5:1 G5:1 C6:2|-:2 G5:1 G5:1 C6:2 -:2'),
        SALTARIN, CUADRADA, GLOCK, PIANO, G_TAPADA, riff_coro=DISCO, bajo=BAJO_SINTE, vols=(84, 62, 76, 66, 104))


TEMAS = {f.__name__: f for f in (mapa, cap1, cap2, cap3, cap4, cap5, cap6, cap7)}

if __name__ == '__main__':
    main(TEMAS)
