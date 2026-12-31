#!/usr/bin/env python3
"""Carreras 6.ª, 7.ª y 8.ª de Pereira, del viaducto a la calle 33: escribe src/gfx/carreras78data.js.

  python3 -I tools/carreras78.py CARPETA_OSM

CARPETA_OSM: respuestas .json de https://api.openstreetmap.org/api/0.6/map.json (recuadros que cubran las tres carreras).
Los ejes son los de OpenStreetMap (los carriles de cada carrera), de occidente a oriente y sin puntos a menos de 2 m; el corrimiento
al centro de los paramentos va por tramos en carreras78.js, porque el ancho cambia de cuadra en cuadra."""
import glob, json, math, os, sys

KX, KY = 110923.05495029295, 110574
XY = lambda lon, lat: ((lon + 75.66) * KX + 6720, (lat - 4.84) * KY + 6360)
C6 = [512369477, 901800925, 540736117, 1051848570, 540736114, 540736115, 215306326, 540736111, 540736112, 1057385720, 686734447, 695507737, 512369476]
C7 = [375279882, 375279883, 375279884, 1575163276, 375279880, 375279881, 402784715, 402784717, 510843441, 510843443, 510844405, 1236404123, 375279879, 402786528, 402791233, 540736105]
C8 = [375279930, 375279931, 375279932, 375279933, 552689080, 375279934, 375279936, 375279937, 402784713, 402784719, 510843429, 756011331, 756011332, 1057020549, 415819782, 415819783, 1057020548]


def main():
    N, V = {}, {}
    for f in glob.glob(os.path.join(sys.argv[1], '*.json')):
        for e in json.load(open(f))['elements']:
            (N if e['type'] == 'node' else V if e['type'] == 'way' else {})[e['id']] = e

    def eje(ids):
        P = sorted({XY(N[n]['lon'], N[n]['lat']) for i in ids for n in V[i]['nodes']})
        out = [P[0]]
        for p in P[1:]:
            if math.dist(p, out[-1]) > 2:
                out.append(p)
        return [[round(p[0], 1), round(p[1], 1)] for p in out if 1560 < p[0] < 3712]
    dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'carreras78data.js')
    ya = {l.split(' ')[2]: l for l in open(dst) if l.startswith('export const')}
    with open(dst, 'w') as f:
        f.write('/* Ejes de las carreras 6.ª, 7.ª y 8.ª de Pereira. Lo escribe tools/carreras78.py: no se edita a mano.\n'
                '   Metros del mapa del juego, de occidente a oriente. Trazado: OpenStreetMap (© colaboradores, ODbL). */\n')
        for n, ids in (('EJE6', C6), ('EJE7', C7), ('EJE8', C8)):
            f.write(f'export const {n} = {json.dumps(eje(ids))};\n' if all(i in V for i in ids) else ya[n])   # si los recuadros no traen esa carrera, queda como estaba


main()
