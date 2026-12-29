#!/usr/bin/env python3
"""Carrera 10 de Pereira, entre las calles 25 y 14: escribe src/gfx/carrera10data.js.

  python3 -I tools/carrera10.py CARPETA_OSM CARPETA_IGAC

CARPETA_OSM: respuestas .json de https://api.openstreetmap.org/api/0.6/map.json (recuadros que cubran la carrera).
CARPETA_IGAC: la capa 13 (construcciones) de la cartografía 1:1.000 del IGAC (mapas.igac.gov.co, carto1000pereiradosquebradaslavirginia),
pedida por recuadros con returnZ=true y outSR=4326, en archivos 13_*.json.

El eje es el de OpenStreetMap corrido al centro de los paramentos medidos por el IGAC entre las calles 25 y 17 (mediana, cada 6 m)."""
import glob, json, math, os, statistics, sys

KX, KY = 110923.05495029295, 110574
XY = lambda lon, lat: ((lon + 75.66) * KX + 6720, (lat - 4.84) * KY + 6360)
VIAS = [375279850, 375279851, 375279852, 511389148, 375279853, 511379934, 402788008, 132525614, 1572332161]   # de la calle 25 a la 14
CALLES = ['Cl. 25', 'Cl. 24', 'Cl. 23', 'Cl. 22', 'Cl. 21', 'Cl. 20', 'Cl. 19', 'Cl. 18', 'Cl. 17', 'Cl. 16', 'Cl. 15', 'Cl. 14']
ESQ = [2336.6, 2430.5, 2523.5, 2615.9, 2707.6, 2802.4, 2897.5, 2989.6, 3086.3, 3173.1, 3267.2, 3360.4]          # x de cada esquina, para reconocer su nodo


def osm(carpeta):
    N, V = {}, {}
    for f in glob.glob(os.path.join(carpeta, '*.json')):
        d = json.load(open(f))
        for e in d['elements'] if isinstance(d, dict) else d:
            (N if e['type'] == 'node' else V if e['type'] == 'way' else {})[e['id']] = e
    eje = []
    for i in VIAS:
        for n in V[i]['nodes']:
            p = XY(N[n]['lon'], N[n]['lat'])
            if not eje or math.hypot(p[0] - eje[-1][0], p[1] - eje[-1][1]) > .5:
                eje.append(p)
    return eje


def igac(carpeta):
    S = {}
    for f in glob.glob(os.path.join(carpeta, '13_*.json')):
        for e in json.load(open(f)):
            S[e['attributes']['OBJECTID']] = e
    seg = []
    for e in S.values():
        for r in e['geometry']['rings']:
            q = [XY(p[0], p[1]) for p in r]
            seg += list(zip(q, q[1:]))
    return seg


def corte(seg, x, y, dx, dy):
    """el muro más cercano a cada lado de (x, y) sobre la normal a (dx, dy)"""
    m = {1: None, -1: None}
    for p, q in seg:
        a, b = (p[0] - x) * dx + (p[1] - y) * dy, (q[0] - x) * dx + (q[1] - y) * dy
        if a * b > 0 or a == b:
            continue
        t = a / (a - b)
        o = (1 - t) * (-(p[0] - x) * dy + (p[1] - y) * dx) + t * (-(q[0] - x) * dy + (q[1] - y) * dx)
        k = 1 if o > 0 else -1
        if m[k] is None or abs(o) < abs(m[k]):
            m[k] = o
    return m


def main():
    E, seg = osm(sys.argv[1]), igac(sys.argv[2])
    if E[0][0] > E[-1][0]:
        E.reverse()
    A = [0]
    for p, q in zip(E, E[1:]):
        A.append(A[-1] + math.hypot(q[0] - p[0], q[1] - p[1]))

    def at(s):
        k = 1
        while k < len(E) - 1 and A[k] < s:
            k += 1
        t = (s - A[k - 1]) / (A[k] - A[k - 1])
        l = A[k] - A[k - 1]
        return E[k - 1][0] + (E[k][0] - E[k - 1][0]) * t, E[k - 1][1] + (E[k][1] - E[k - 1][1]) * t, (E[k][0] - E[k - 1][0]) / l, (E[k][1] - E[k - 1][1]) / l

    cruces = [min(range(len(E)), key=lambda k: abs(E[k][0] - x)) for x in ESQ]
    cruces = [A[k] for k in cruces]
    medio, anchos = [], []
    s = cruces[0] + 8
    while s < A[-1] - 4:
        m = corte(seg, *at(s))
        n, u = m[1], m[-1]
        ok = lambda v: v is not None and abs(v) < 25
        if s < cruces[8] and ok(n) and ok(u) and n - u < 13 and min(abs(s - c) for c in cruces) > 7:
            medio.append((n + u) / 2)
            anchos.append(n - u)
        s += 6
    d = round(statistics.median(medio), 2)
    a0 = max(k for k in range(len(E)) if A[k] < cruces[0] - 3)                      # el eje empieza en el punto anterior a la calle 25…
    a1 = min(k for k in range(len(E)) if A[k] >= cruces[-1] - .1)                   # … y acaba en la calle 14
    out = []
    for k in range(a0, a1 + 1):
        p, a, b = E[k], E[max(0, k - 1)], E[min(len(E) - 1, k + 1)]
        l = math.hypot(b[0] - a[0], b[1] - a[1])
        out.append([round(p[0] - (b[1] - a[1]) / l * d, 1), round(p[1] + (b[0] - a[0]) / l * d, 1)])
    ancho = round(statistics.median(anchos), 1)
    J = lambda v: json.dumps(v, ensure_ascii=False)
    dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'carrera10data.js')
    with open(dst, 'w') as f:
        f.write(f"""/* Carrera 10 de Pereira, entre las calles 25 y 14. Lo escribe tools/carrera10.py: no se edita a mano.
   Metros del mapa del juego. Trazado y esquinas: OpenStreetMap (© colaboradores, ODbL). Paramentos: IGAC, cartografía 1:1.000 (2021).
   EJE: de occidente a oriente, corrido {d} m al norte del trazado de OpenStreetMap, al centro entre paramentos · CRUCES: abscisa de
   cada esquina. De paramento a paramento hay {ancho} m (mediana entre las calles 25 y 17). */
export const EJE = {J(out)};
export const CRUCES = {J([round(c - A[a0], 1) for c in cruces])};
export const CALLES = {J(CALLES)};
""")
    print('eje', len(out), 'puntos,', round(A[-1], 1), 'm; corrido', d, 'm;', len(medio), 'medidas')


main()
