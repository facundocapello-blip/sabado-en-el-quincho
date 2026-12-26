"""Versión criolla de los temas de la saga (la del juego es rock.py). Todo es propio: no usa servicios ni melodías ajenas.

Requiere: pip install mido numpy · fluidsynth · ffmpeg · FluidR3_GM.sf2 (licencia MIT).
Uso: python3 arte/musica/componer.py [mapa cap1 ...]   →  dist/musica/<tema>.mp3

Cada tema se toca tres vueltas y se recorta la del medio, con PAD segundos de
contexto a cada lado: así el eco del final suena en el principio y el bucle no
se corta. El juego repite desde PAD hasta PAD + duración (ver temas.mjs).
"""
import random, re, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import mido
import numpy as np

RAIZ = Path(__file__).resolve().parents[2]
SALIDA = RAIZ / 'dist' / 'musica'
SF2 = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
SR, PAD, TPQ, LUFS = 44100, .25, 480, -18.0
NOTAS = {n: i for i, n in enumerate(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'])}
ACORDES = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'm7': (0, 3, 7, 10), 'maj7': (0, 4, 7, 11),
           'm6': (0, 3, 7, 9), '6': (0, 4, 7, 9)}
# Programas General MIDI
GUIT, BAJO, VIOLIN, PIZZ, ACORD, BANDO, FLAUTA, QUENA, SILBO, CLARI, VIBRA, GLOCK, ORGANO, TROMP = (
    24, 32, 40, 45, 21, 23, 73, 75, 78, 71, 11, 9, 16, 56)
# Percusión
BOMBO, ARO, PALMA, GUIRO_C, GUIRO_L, MARACA, SHAKER, CENCERRO, CONGA, CONGA_G, KICK, TRIANG, BLOQUE = (
    41, 37, 39, 73, 74, 70, 82, 56, 63, 64, 36, 81, 76)


def midi(n):
    m = re.fullmatch(r'([A-G]#?)(\d)', n)
    return NOTAS[m[1]] + 12 * (int(m[2]) + 1)


def acorde(nombre):
    m = re.fullmatch(r'([A-G]#?)(.*)', nombre)
    raiz = NOTAS[m[1]]
    return raiz, [(raiz + i) % 12 for i in ACORDES[m[2]]]


class Tema:
    """Las duraciones van en corcheas; `n` es la cantidad de corcheas por compás."""

    def __init__(self, nombre, bpm, n, escala):
        self.nombre, self.bpm, self.n = nombre, bpm, n
        self.escala = sorted({NOTAS[x] for x in escala.split()})
        self.canales, self.notas, self.armonia, self.rng = {}, [], [], random.Random(nombre)
        self.compas = 0
        self.bateria = 0  # kit General MIDI

    def canal(self, clave, programa, vol=90, pan=64):
        c = len(self.canales)
        self.canales[clave] = (c + (c >= 9), programa, vol, pan)

    def nota(self, clave, t, dur, tono, vel, humano=.03):
        t += self.rng.uniform(-humano, humano)
        self.notas.append((clave, t, dur, tono, max(1, min(127, int(vel + self.rng.uniform(-6, 6))))))

    def golpe(self, t, tono, vel):
        self.nota('perc', t, .5, tono, vel, .02)

    def tercera(self, tono, a, dur):
        """Segunda voz: dos grados más abajo, con las notas del acorde por encima de la escala."""
        escala = set(self.escala)
        for pc in acorde(a)[1]:
            if pc not in escala:
                escala = (escala - {(pc - 1) % 12}) | {pc}
        if dur >= 1.5:  # las notas largas descansan en el acorde
            return next(x for x in range(tono - 3, 0, -1) if x % 12 in acorde(a)[1])
        escala.add(tono % 12)
        abajo = [x for x in range(tono - 6, tono) if x % 12 in escala]
        return abajo[-2] if tono - abajo[-2] > 2 else abajo[-3]

    def melodia(self, clave, inicio, texto, vel=88, octava=0, terceras=None, corte=.94):
        compases = texto.split('|')
        for i, compas in enumerate(compases):
            t = (inicio + i) * self.n
            suma = 0
            for tok in compas.split():
                nota, d = tok.split(':')
                d = float(d)
                if nota != '-':
                    p = midi(nota) + 12 * octava
                    acento = 6 if suma == 0 else 0
                    self.nota(clave, t + suma, d * corte, p, vel + acento)
                    if terceras:
                        self.nota(terceras, t + suma, d * corte, self.tercera(p, self.armonia[inicio + i], d), vel - 14)
                suma += d
            assert abs(suma - self.n) < 1e-6, (self.nombre, compas, suma)
        return len(compases)

    def seccion(self, acordes, base):
        """Agrega compases con su acompañamiento y devuelve el compás inicial."""
        inicio = self.compas
        for i, a in enumerate(acordes.split()):
            self.armonia.append(a)
            base(self, (inicio + i) * self.n, a, i)
        self.compas += len(acordes.split())
        return inicio

    def bajo(self, a, grado=0, piso=40):
        raiz, tonos = acorde(a)
        pc = tonos[2] if grado == 5 else tonos[1] if grado == 3 else raiz
        return piso + (pc - piso) % 12

    def rasgueo(self, clave, t, a, vel, dur, arriba=False, desde=52, voces=4):
        _, tonos = acorde(a)
        cuerdas = [p for p in range(desde, desde + 24) if p % 12 in tonos][:voces]
        for i, p in enumerate(reversed(cuerdas) if arriba else cuerdas):
            self.nota(clave, t + i * .055, dur, p, vel - 2 * i, .008)

    # --- grabación -------------------------------------------------------
    def grabar(self):
        corchea = 30 / self.bpm
        largo = self.compas * self.n
        mid = mido.MidiFile(ticks_per_beat=TPQ)
        pista = mido.MidiTrack()
        mid.tracks.append(pista)
        pista.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(self.bpm)))
        ev = []
        for clave, (ch, prog, vol, pan) in self.canales.items():
            ev += [(0, 0, mido.Message('program_change', channel=ch, program=prog)),
                   (0, 0, mido.Message('control_change', channel=ch, control=7, value=vol)),
                   (0, 0, mido.Message('control_change', channel=ch, control=10, value=pan))]
        ev.append((0, 0, mido.Message('control_change', channel=9, control=7, value=88)))
        ev.append((0, 0, mido.Message('program_change', channel=9, program=self.bateria)))
        for vuelta in range(3):
            for clave, t, d, p, v in self.notas:
                ch = 9 if clave == 'perc' else self.canales[clave][0]
                a = max(1, round((t + vuelta * largo + 1) * TPQ / 2))
                b = max(a + 10, round((t + d + vuelta * largo + 1) * TPQ / 2))
                ev += [(a, 2, mido.Message('note_on', channel=ch, note=p, velocity=v)),
                       (b, 1, mido.Message('note_off', channel=ch, note=p))]
        antes = 0
        for tick, _, m in sorted(ev, key=lambda e: e[:2]):
            pista.append(m.copy(time=tick - antes))
            antes = tick
        dur = largo * corchea
        with tempfile.TemporaryDirectory() as tmp:
            mid.save(f'{tmp}/a.mid')
            subprocess.run(['fluidsynth', '-ni', '-q', '-r', str(SR), '-g', '.45', '-O', 'float', '-T', 'wav',
                            '-o', 'synth.chorus.active=0', '-o', 'synth.reverb.room-size=.45',
                            '-o', 'synth.reverb.level=.28', '-o', 'synth.reverb.damp=.35',
                            '-F', f'{tmp}/a.wav', SF2, f'{tmp}/a.mid'], check=True, stdout=subprocess.DEVNULL)
            y = leer(f'{tmp}/a.wav')
            L, pad = round(dur * SR), round(PAD * SR)
            ini = round((1 + largo) * corchea * SR) - round(.012 * SR)
            corte = y[ini - pad:ini + L + pad].copy()
            # Los últimos 40 ms se funden con lo que sonaba antes del principio: empalme sin clic
            xf = round(.04 * SR)
            rampa = np.linspace(0, 1, xf)[:, None]
            fin = pad + L
            corte[fin - xf:fin] = corte[fin - xf:fin] * (1 - rampa) + corte[pad - xf:pad] * rampa
            corte[fin:] = corte[pad:pad + len(corte) - fin]
            escribir(f'{tmp}/b.wav', corte)
            ganancia = LUFS - sonoridad(f'{tmp}/b.wav')
            SALIDA.mkdir(parents=True, exist_ok=True)
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{tmp}/b.wav', '-af',
                            f'volume={ganancia:.2f}dB,alimiter=limit=.84:level=0:latency=1', '-c:a', 'libmp3lame',
                            '-b:a', '96k', '-map_metadata', '-1', str(SALIDA / f'{self.nombre}.mp3')], check=True)
        return self.nombre, dur


def leer(ruta):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(ruta), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2)


def escribir(ruta, y):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-',
                    '-c:a', 'pcm_f32le', ruta], input=y.astype(np.float32).tobytes(), check=True)


def sonoridad(ruta):
    e = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(ruta), '-af', 'ebur128', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', e)[-1])


# ---------------------------------------------------------------- temas

def mapa():
    """Zamba de bienvenida: guitarra criolla, bombo y una quena que entra al final."""
    k = Tema('mapa', 90, 6, 'D E F# G A B C#')
    k.canal('g1', GUIT, 112, 54); k.canal('g2', GUIT, 78, 84); k.canal('b', BAJO, 84); k.canal('q', QUENA, 60, 40)

    def base(k, t, a, i):
        k.nota('b', t, 2.6, k.bajo(a), 74); k.nota('b', t + 4, 1.8, k.bajo(a, 5), 60)
        k.rasgueo('g2', t + 2, a, 62, 1.2); k.rasgueo('g2', t + 4, a, 68, .9); k.rasgueo('g2', t + 5, a, 52, .8, True, voces=3)
        k.golpe(t, BOMBO, 74); k.golpe(t + 2, ARO, 34); k.golpe(t + 3, ARO, 42); k.golpe(t + 4, BOMBO, 58)
    s = k.seccion('D Bm Em A7 Em A7 D D7', base)
    k.melodia('g1', s, 'F#4:1 A4:1 D5:2 C#5:1 D5:1|B4:3 A4:1 B4:1 D5:1|G4:1 B4:1 E5:2 D5:1 B4:1|C#5:4 A4:2|'
              'E5:1 D5:1 B4:2 G4:1 B4:1|A4:1 G4:1 E4:2 F#4:1 G4:1|F#4:4 A4:2|D5:3 -:1 D5:1 E5:1')
    s = k.seccion('G A7 F#m Bm Em A7 D D', base)
    k.melodia('g1', s, 'G5:1 F#5:1 D5:2 B4:1 D5:1|E5:3 C#5:1 D5:1 E5:1|F#5:1 E5:1 C#5:2 A4:1 C#5:1|D5:4 B4:2|'
              'G4:1 B4:1 E5:2 D5:1 C#5:1|B4:1 A4:1 G4:2 F#4:1 E4:1|F#4:2 A4:1 F#4:1 D4:2|D4:3 -:1 D5:1 D5:1', terceras='g1')
    s = k.seccion('G D A7 D G F#m A7 D', base)
    m = ('G5:3 F#5:1 G5:1 A5:1|F#5:4 D5:2|E5:3 D5:1 C#5:1 E5:1|D5:4 A4:2|'
         'B4:1 D5:1 G5:2 F#5:1 E5:1|F#5:1 E5:1 C#5:2 A4:2|E5:2 D5:1 C#5:1 B4:1 C#5:1|D5:4 -:2')
    k.melodia('g1', s, m, terceras='g1'); k.melodia('q', s, m, 70, corte=1)
    return k


def base_criolla(palmas=False, bombo=70):
    """Base de chacarera y gato: el bajo descansa en el primer tiempo y pega en el 2 y el 3."""
    def base(k, t, a, i):
        k.nota('b', t + 2, 1.7, k.bajo(a), 78); k.nota('b', t + 4, 1.7, k.bajo(a, 5), 72)
        k.rasgueo('g2', t, a, 66, .9); k.rasgueo('g2', t + 1, a, 48, .5, True, voces=3)
        k.rasgueo('g2', t + 3, a, 62, .5); k.rasgueo('g2', t + 4, a, 56, .9); k.rasgueo('g2', t + 5, a, 48, .5, True, voces=3)
        for c, tono, v in ((0, ARO, 46), (1, ARO, 30), (2, BOMBO, bombo), (3, ARO, 42), (4, BOMBO, bombo - 6), (5, ARO, 30)):
            k.golpe(t + c, tono, v)
        if palmas:
            k.golpe(t, PALMA, 54); k.golpe(t + 3, PALMA, 46)
    return base


def cap1():
    """Chacarera juguetona: Cepi salió apurado a buscar el carbón."""
    k = Tema('cap1', 125, 6, 'A B C D E F G')
    k.canal('v', VIOLIN, 112, 50); k.canal('g1', GUIT, 112, 74); k.canal('g2', GUIT, 74, 90); k.canal('b', BAJO, 88); k.canal('p', PIZZ, 96, 36)
    e = ('E5:1 E5:1 E5:1 D5:1 C5:1 B4:1|A4:2 C5:1 E5:3|D5:1 D5:1 D5:1 C5:1 B4:1 D5:1|C5:2 E5:1 G5:3|'
         'G5:1 F5:1 E5:1 D5:1 E5:1 C5:1|B4:2 D5:1 E5:3|E5:1 D5:1 C5:1 B4:1 G#4:1 B4:1|A4:2 A4:1 A4:2 -:1')
    v = ('F5:1 A5:1 F5:1 D5:1 F5:1 D5:1|B4:2 D5:1 G5:3|E5:1 G5:1 E5:1 C5:1 E5:1 C5:1|G4:2 C5:1 E5:3|'
         'F5:1 F5:1 F5:1 E5:1 D5:1 C5:1|B4:2 C5:1 D5:3|E5:1 D5:1 C5:1 B4:1 C5:1 B4:1|A4:2 A4:1 A4:2 -:1')
    A, B = 'Am Am G C C E7 E7 Am', 'Dm G7 C C F E7 E7 Am'
    k.melodia('g1', k.seccion(A, base_criolla(bombo=60)), e)
    k.melodia('v', k.seccion(A, base_criolla()), e, 84, corte=.8)
    s = k.seccion(B, base_criolla()); k.melodia('p', s, v, 92); k.melodia('g1', s, v, 74)
    s = k.seccion(A, base_criolla(True)); k.melodia('v', s, e, 86, corte=.8); k.melodia('g1', s, e, 84, terceras='g1')
    return k


def cap2():
    """Milonga campera: el fuego se hace con paciencia."""
    k = Tema('cap2', 100, 8, 'E F# G A B C D')
    k.canal('g1', GUIT, 114, 56); k.canal('g2', GUIT, 82, 84); k.canal('b', BAJO, 80); k.canal('f', BANDO, 34, 40)

    def base(k, t, a, i):
        _, tonos = acorde(a)
        alto = [p for p in range(55, 72) if p % 12 in tonos][:3]
        for c, g, v in ((0, 0, 82), (3, 5, 72), (6, 0, 74)):
            k.nota('b', t + c, 1.9, k.bajo(a, g), v); k.nota('g2', t + c, 1.9, k.bajo(a, g) + 12, v - 14)
        for c, x in ((1, 0), (2, 1), (4, 2), (5, 1), (7, 2)):
            k.nota('g2', t + c, 1.3, alto[x], 58)
        k.golpe(t, BOMBO, 50); k.golpe(t + 3, ARO, 28); k.golpe(t + 6, BOMBO, 38)
        for c in range(8):
            k.golpe(t + c, SHAKER, 26 if c % 2 else 36)
        if i >= 8:
            for p in alto:
                k.nota('f', t, 7.8, p, 56)
    s = k.seccion('Em Em B7 B7 B7 B7 Em E7 Am D7 G C Am B7 Em Em C B7 Em Em', base)
    k.melodia('g1', s, '-:1 B4:.5 E5:.5 G5:1 F#5:1 E5:1.5 D5:.5 B4:2|-:1 E5:.5 F#5:.5 G5:1 E5:1 B4:4|'
              '-:1 B4:.5 D#5:.5 F#5:1 E5:1 D#5:1.5 C5:.5 A4:2|-:1 A4:.5 B4:.5 C5:1 A4:1 F#4:4|'
              '-:1 F#4:.5 A4:.5 B4:1 C5:1 B4:1.5 A4:.5 F#4:2|-:1 D#5:.5 E5:.5 F#5:1 A5:1 G5:1 F#5:1 D#5:2|'
              '-:1 G5:.5 F#5:.5 E5:1 B4:1 G4:4|-:1 E4:.5 G#4:.5 B4:1 D5:1 E5:4|'
              '-:1 A5:.5 G5:.5 E5:1 C5:1 A4:2 C5:2|-:1 F#5:.5 E5:.5 D5:1 C5:1 A4:2 F#4:2|'
              '-:1 G5:.5 F#5:.5 D5:1 B4:1 G4:2 B4:2|-:1 E5:.5 D5:.5 C5:1 G4:1 E4:2 G4:2|'
              '-:1 C5:.5 D5:.5 E5:1 C5:1 A4:2 C5:2|-:1 B4:.5 C5:.5 D#5:1 F#5:1 A5:2 F#5:2|'
              'G5:1.5 F#5:.5 E5:1 D5:1 B4:4|E3:1 G3:1 B3:1 E4:1 G4:1 F#4:1 E4:2|'
              'E5:1.5 D5:.5 C5:1 B4:1 G4:4|F#5:1.5 E5:.5 D#5:1 C5:1 B4:4|'
              'E4:1 G4:1 B4:1 E5:1 G5:1 E5:1 B4:2|E4:6 -:2')
    return k


def cap3():
    """Gato liviano con palmas: platos que van y vienen."""
    k = Tema('cap3', 115, 6, 'G A B C D E F#')
    k.canal('fl', FLAUTA, 76, 48); k.canal('g1', GUIT, 112, 72); k.canal('g2', GUIT, 72, 90); k.canal('b', BAJO, 84); k.canal('gl', GLOCK, 44, 36)
    a = ('D5:1 B4:1 D5:1 G5:2 F#5:1|E5:1 C5:1 E5:1 G5:3|F#5:1 E5:1 D5:1 C5:1 B4:1 A4:1|B4:2 D5:1 G4:3|'
         'D5:1 B4:1 D5:1 B5:2 A5:1|G5:1 E5:1 G5:1 C5:3|A4:1 C5:1 E5:1 F#5:1 E5:1 F#5:1|G5:2 G5:1 G5:2 -:1')
    b = ('E5:2 E5:1 E5:1 F#5:1 E5:1|G5:2 E5:1 C5:3|D5:2 D5:1 D5:1 E5:1 D5:1|B5:2 G5:1 D5:3|'
         'C5:1 D5:1 E5:1 F#5:1 G5:1 A5:1|F#5:2 D5:1 A4:3|B4:1 C5:1 D5:1 E5:1 F#5:1 D5:1|G5:2 D5:1 G4:3')
    z = ('G5:1 -:1 G5:1 D5:1 -:1 D5:1|E5:1 G5:1 E5:1 C5:3|F#5:1 -:1 F#5:1 D5:1 -:1 D5:1|B4:1 D5:1 B4:1 G4:3|'
         'B5:1 -:1 G5:1 D5:1 -:1 G5:1|E5:1 F#5:1 G5:1 C5:3|D5:1 E5:1 F#5:1 A5:1 F#5:1 D5:1|G5:2 G5:1 G5:2 -:1')
    A, B = 'G C D7 G G C D7 G', 'C C G G D7 D7 G G'
    k.melodia('g1', k.seccion(A, base_criolla(bombo=52)), a)
    s = k.seccion(B, base_criolla(True, 56)); k.melodia('fl', s, b, 82, corte=.85); k.melodia('g1', s, b, 66)
    s = k.seccion(A, base_criolla(True, 62)); k.melodia('g1', s, z, 90, terceras='g1'); k.melodia('gl', s, z, 66)
    s = k.seccion(B, base_criolla(True, 62)); k.melodia('fl', s, b, 84, corte=.85); k.melodia('g1', s, b, 76, terceras='g1')
    return k


def cap4():
    """Chamamé pícaro con acordeón: las mellis no se quedan quietas."""
    k = Tema('cap4', 135, 6, 'C D E F G A B')
    k.canal('a', ACORD, 106, 56); k.canal('g2', GUIT, 80, 88); k.canal('b', BAJO, 92); k.canal('c', CLARI, 84, 36); k.canal('p', PIZZ, 92, 80)

    def base(k, t, a, i):
        k.nota('b', t, 1.7, k.bajo(a), 84); k.nota('b', t + 4, 1.6, k.bajo(a, 5 if i % 2 == 0 else 3), 72)
        k.rasgueo('g2', t + 2, a, 66, .8); k.rasgueo('g2', t + 4, a, 62, .8); k.rasgueo('g2', t + 5, a, 46, .5, True, voces=3)
        k.golpe(t, KICK, 46); k.golpe(t + 2, ARO, 32); k.golpe(t + 4, ARO, 32)
        if i % 4 == 3:
            k.golpe(t + 3, BLOQUE, 50); k.golpe(t + 5, BLOQUE, 44)
    a = ('G4:1 C5:1 E5:1 G5:1 E5:1 C5:1|E5:2 D#5:1 E5:3|F5:1 D5:1 B4:1 G4:1 B4:1 D5:1|F5:2 E5:1 F5:3|'
         'A5:1 G5:1 F5:1 E5:1 D5:1 C5:1|B4:2 D5:1 G5:3|E5:1 F5:1 G5:1 A5:1 G5:1 E5:1|C5:2 C5:1 C5:2 -:1')
    b = ('A5:2 A5:1 A5:1 G5:1 F5:1|C5:2 F5:1 A5:3|G5:2 G5:1 G5:1 F5:1 E5:1|C5:2 E5:1 G5:3|'
         'F5:1 E5:1 F5:1 D5:1 F5:1 A5:1|G5:2 F5:1 D5:3|E5:1 D5:1 C5:1 G4:1 A4:1 B4:1|C5:2 G4:1 C5:2 -:1')
    A, B = 'C C G7 G7 G7 G7 C C', 'F F C C G7 G7 C C'
    k.melodia('a', k.seccion(A, base), a, 86, terceras='a', corte=.72)
    k.melodia('a', k.seccion(B, base), b, 88, terceras='a', corte=.8)
    s = k.seccion(A, base); k.melodia('c', s, a, 84, corte=.6); k.melodia('p', s, a, 84)
    s = k.seccion(B, base); k.melodia('a', s, b, 90, terceras='a', corte=.8); k.melodia('c', s, b, 62, -1, corte=.7)
    return k


def cap5():
    """Cumbia de persecución: Facu con la tabla y Lois atrás."""
    k = Tema('cap5', 110, 8, 'D E F G A A# C')
    k.canal('a', ACORD, 112, 54); k.canal('o', ORGANO, 44, 88); k.canal('b', BAJO, 86); k.canal('t', TROMP, 92, 40); k.canal('g', GUIT, 88, 80)

    def base(k, t, a, i):
        for c, g, v, d in ((0, 0, 92, 2.6), (4, 3, 80, 1.6), (6, 5, 84, 1.6)):
            k.nota('b', t + c, d, k.bajo(a, g, 38), v)
        for c in (2, 6):
            k.rasgueo('o', t + c, a, 70, .8, desde=57, voces=3); k.rasgueo('g', t + c, a, 64, .6, desde=57, voces=3)
        for c in (0, 4):
            k.golpe(t + c, KICK, 78); k.golpe(t + c, GUIRO_L, 50); k.golpe(t + c + 2, GUIRO_C, 54); k.golpe(t + c + 3, GUIRO_C, 44)
            k.golpe(t + c, CENCERRO, 40); k.golpe(t + c + 2, CENCERRO, 28)
        for c, tono, v in ((2, CONGA, 58), (3, CONGA, 40), (6, CONGA_G, 64), (7, CONGA_G, 56)):
            k.golpe(t + c, tono, v)
        if i % 8 == 7:
            for c in (4, 5, 6, 6.5, 7, 7.5):
                k.golpe(t + c, CONGA if c < 6 else CONGA_G, 60 + 4 * c)
    a = ('D5:1 F5:1 A5:1 F5:1 D5:1 F5:1 E5:1 D5:1|A5:1.5 G5:.5 F5:1 E5:1 D5:2 -:2|G5:1 A#5:1 G5:1 D5:1 A#4:1 D5:1 G5:2|'
         'F5:1.5 E5:.5 D5:1 C5:1 A4:2 -:2|C#5:1 E5:1 G5:1 E5:1 A5:1 G5:1 F5:1 E5:1|C#5:1.5 D5:.5 E5:1 G5:1 E5:2 -:2|'
         'F5:1 E5:1 D5:1 F5:1 A5:1 F5:1 D5:1 A4:1|D5:2 -:1 D5:1 D5:2 -:2')
    b = ('-:1 D5:1 F5:1 D5:1 A#5:2 A5:1 G5:1|-:1 E5:1 G5:1 E5:1 C6:2 A#5:1 G5:1|A5:1 C6:1 A5:1 F5:1 C5:2 F5:2|'
         'A5:1 G5:1 F5:1 E5:1 D5:4|-:1 D5:1 F5:1 G5:1 A#5:1 A5:1 G5:1 F5:1|E5:1 C#5:1 E5:1 G5:1 A5:4|'
         'F5:1 D5:1 F5:1 E5:1 D5:1 C5:1 A4:2|D5:2 -:1 D5:1 D5:2 -:2')
    A, B = 'Dm Dm Gm Dm A7 A7 Dm Dm', 'A# C F Dm A# A7 Dm Dm'
    k.melodia('a', k.seccion(A, base), a, 90, corte=.75)
    s = k.seccion(B, base); k.melodia('t', s, b, 84, terceras='t', corte=.7)
    s = k.seccion(A, base); k.melodia('a', s, a, 92, terceras='a', corte=.75); k.melodia('g', s, a, 78)
    return k


def cap6():
    """Bossa de sobremesa: espuma, bacha y nadie apurado."""
    k = Tema('cap6', 85, 8, 'C D E F G A B')
    k.canal('v', VIBRA, 122, 50); k.canal('g', GUIT, 88, 80); k.canal('b', BAJO, 74); k.canal('fl', FLAUTA, 72, 40)

    def base(k, t, a, i):
        for c, g, v, d in ((0, 0, 80, 2.8), (3, 5, 62, .9), (4, 5, 76, 2.8), (7, 0, 58, .9)):
            k.nota('b', t + c, d, k.bajo(a, g), v)
        for c, d in (((0, 1.2), (3, 1.2), (6, 1.4)) if i % 2 == 0 else ((1, 1.2), (4, 1.2), (6, 1.4))):
            k.rasgueo('g', t + c, a, 62, d, desde=55)
        for c in ((0, 3, 6) if i % 2 == 0 else (2, 5)):
            k.golpe(t + c, ARO, 38)
        for c in range(8):
            k.golpe(t + c, SHAKER, 24 if c % 2 else 34)
    s = k.seccion('Cmaj7 Am7 Dm7 G7 Em7 A7 Dm7 G7 Fmaj7 Fm6 Em7 Am7 Dm7 G7 C6 G7', base)
    m = ('E5:3 G5:3 B4:2|C5:3 E5:1 A4:4|F5:3 E5:1 D5:1 C5:1 A4:2|B4:3 D5:1 G4:4|G5:3 E5:3 D5:2|C#5:3 E5:1 G5:4|'
         'F5:2 A5:1 F5:1 D5:2 C5:2|B4:6 -:2|A5:3 G5:1 E5:4|G#5:3 F5:1 D5:4|G5:3 E5:1 B4:2 D5:2|C5:6 -:2|'
         'F5:1 E5:1 D5:1 F5:1 A5:2 C6:2|B5:3 A5:1 F5:2 D5:2|E5:6 -:2|-:8')
    k.melodia('v', s, m, 80, corte=1)
    k.melodia('fl', s + 8, '|'.join(m.split('|')[8:]), 66, corte=.95)
    return k


def cap7():
    """Paseo de colores para Martina: silbido, campanitas y guitarra saltarina."""
    k = Tema('cap7', 104, 8, 'F G A A# C D E')
    k.canal('s', SILBO, 66, 56); k.canal('gl', GLOCK, 100, 40); k.canal('g', GUIT, 100, 82); k.canal('p', PIZZ, 100, 64)

    def base(k, t, a, i):
        k.nota('p', t, 1, k.bajo(a, 0, 41), 84); k.nota('p', t + 4, 1, k.bajo(a, 5, 41), 76)
        for c in (2, 6):
            k.rasgueo('g', t + c, a, 66, .7, desde=60); k.rasgueo('g', t + c + 1, a, 48, .5, True, desde=60, voces=3)
        k.golpe(t, BLOQUE, 34); k.golpe(t + 4, BLOQUE, 28)
        for c in range(8):
            k.golpe(t + c, MARACA, 26 if c % 2 else 36)
        if i % 4 == 3:
            k.golpe(t + 6, TRIANG, 40)
    a = ('C5:1 F5:1 A5:2 G5:1 F5:1 C5:2|D5:1 F5:1 A#5:2 A5:1 G5:1 F5:2|E5:1 G5:1 C6:2 A#5:1 G5:1 E5:2|F5:1 G5:1 A5:2 C5:4|'
         'A5:1 C6:1 A5:2 F5:1 A5:1 C6:2|A#5:1 A5:1 G5:2 F5:1 D5:1 A#4:2|C5:1 E5:1 G5:1 A#5:1 A5:2 G5:2|F5:2 A5:1 C6:1 F5:4')
    b = ('D5:3 F5:1 A5:2 F5:2|D5:3 F5:1 A#5:4|A5:3 G5:1 F5:2 C5:2|E5:3 F5:1 G5:4|A5:1 F5:1 D5:2 A5:1 F5:1 D5:2|'
         'A#5:1 G5:1 D5:2 F5:4|E5:1 F5:1 G5:1 A5:1 A#5:1 G5:1 E5:2|F5:4 -:4')
    A, B = 'F A# C7 F F A# C7 F', 'Dm A# F C Dm A# C7 F'
    k.melodia('s', k.seccion(A, base), a, 78, corte=.9)
    s = k.seccion(B, base); k.melodia('gl', s, b, 78); k.melodia('g', s, b, 74)
    s = k.seccion(A, base); k.melodia('s', s, a, 78, corte=.9); k.melodia('gl', s, a, 62)
    return k


TEMAS = {f.__name__: f for f in (mapa, cap1, cap2, cap3, cap4, cap5, cap6, cap7)}


def main(temas=TEMAS):
    with ThreadPoolExecutor(3) as ex:
        for nombre, dur in ex.map(lambda n: temas[n]().grabar(), sys.argv[1:] or temas):
            print(f'{nombre}: {dur:.6f}')


if __name__ == '__main__':
    main()
