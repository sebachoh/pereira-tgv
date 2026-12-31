#!/usr/bin/env python3
"""Vía a Armenia, de la glorieta del Terminal a pasado San Luis: escribe src/gfx/viaarmeniadata.js.

Entradas (se bajan aparte y no se guardan en el repositorio):
  · osm.json   api.openstreetmap.org/api/0.6/map.json?bbox=-75.698,4.790,-75.688,4.8035
  · igac.json  {capa: {OBJECTID: rasgo}} de la cartografía 1:1.000 del IGAC (mapas.igac.gov.co, carto1000pereiradosquebradaslavirginia),
               con returnZ=true, outSR=4326 y la caja -75.6985,4.7912,-75.6928,4.8012
Uso: python3 tools/viaarmenia.py osm.json igac.json      (necesita numpy y scipy)

Todo va en el sistema de la vía: s, metros desde la glorieta hacia el sur; o, metros a la izquierda de quien sale (oriente > 0).
"""
import json, math, os, sys
import numpy as np
from scipy.interpolate import LinearNDInterpolator
from scipy.spatial import cKDTree

OSM, IGAC = (json.load(open(f)) for f in sys.argv[1:3])
KX, KY = 110923.05495029295, 110574
xy = lambda lon, lat: ((lon + 75.66) * KX + 6720, (lat - 4.84) * KY + 6360)
N = {e['id']: xy(e['lon'], e['lat']) for e in OSM['elements'] if e['type'] == 'node'}
Wy = {e['id']: e for e in OSM['elements'] if e['type'] == 'way'}

# ── eje: la vía Pereira – Armenia de OpenStreetMap, un punto cada 5 m ──
VIAS = [1057000872, 375276862, 542287335, 541360741, 541360731, 541360748, 542282522, 692344818, 541360715, 542282575, 541360714, 542282574, 546922590]
L = []
for v in VIAS:
    for n in Wy[v]['nodes']:
        p = N[n]
        if not L or math.dist(L[-1], p) > .05: L.append(p)
i0 = min(range(len(L)), key=lambda i: math.dist(L[i], (2929.9, 2008.2))); L = L[i0:]
def cada(L, paso):
    o = [L[0]]; d = 0; n = paso
    for a, b in zip(L, L[1:]):
        l = math.dist(a, b)
        while n <= d + l: t = (n - d) / l; o.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)); n += paso
        d += l
    return o
E = [p for p in cada(L, 5) if p[1] > 930]
def d_(j): a, b = E[max(0, j - 1)], E[min(len(E) - 1, j + 1)]; l = math.dist(a, b); return (b[0] - a[0]) / l, (b[1] - a[1]) / l
def at(s):
    i = min(len(E) - 2, max(0, int(s // 5))); t = s / 5 - i; a, b = d_(i), d_(i + 1); dx, dy = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t; l = math.hypot(dx, dy)
    return E[i][0] + (E[i + 1][0] - E[i][0]) * t, E[i][1] + (E[i + 1][1] - E[i][1]) * t, dx / l, dy / l
def pt(s, o): x, y, dx, dy = at(s); return x - dy * o, y + dx * o
def st(x, y):
    b = (1e9, 0, 0)
    for i in range(len(E) - 1):
        ax, ay = E[i]; dx, dy = E[i + 1][0] - ax, E[i + 1][1] - ay; q = dx * dx + dy * dy; t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / q)); d = math.hypot(ax + dx * t - x, ay + dy * t - y)
        if d < b[0]: b = (d, (i + t) * 5, (dx * (y - ay) - dy * (x - ax)) / math.sqrt(q))
    return b[1], b[2]

# ── relieve: vías, bordes, cercas, muros y zonas duras traen cota; se triangulan y se leen en una malla (s, o) ──
def anillos(g): return g['geometry'].get('paths') or g['geometry'].get('rings') or []
pts = []
for k in ('8', '9', '10', '11', '14', '17'):
    for g in IGAC[k].values():
        for r in anillos(g):
            for p in r:
                if p[2] < 1300: continue
                x, y = xy(p[0], p[1]); s, o = st(x, y)
                if abs(o) < 14 and (abs(s - 240) < 16 and p[2] > 1401.2 or abs(s - 672) < 9 and p[2] > 1412): continue   # los dos puentes peatonales
                pts.append((x, y, p[2]))
pts = np.array(pts); G = LinearNDInterpolator(pts[:, :2], pts[:, 2]); near = cKDTree(pts[:, :2])
OO = [-75, -62, -52, -44, -37, -31, -26, -22, -18, -15, -12, -9.5, -7, -4, 0, 4, 7, 9.5, 12, 14, 17, 20, 24, 28, 33, 39, 46, 54, 64, 75]
SS = list(range(0, 1106, 5)); Z = np.array([[float(G(*pt(s, o))) for o in OO] for s in SS])
for i in range(len(SS)):
    for j in range(len(OO)):
        if Z[i, j] != Z[i, j]: Z[i, j] = pts[near.query(pt(SS[i], OO[j]))[1], 2]
Z = np.array([(Z[max(0, i - 1)] + 2 * Z[i] + Z[min(len(SS) - 1, i + 1)]) / 4 for i in range(len(SS))])

# ── plantas: [id, cota de cubierta, x, y, x, y…]; cota, la mediana de sus vértices ──
def limpia(P):
    P = [p for i, p in enumerate(P) if math.dist(p, P[i - 1]) > .35]; ch = True
    while ch and len(P) > 4:
        ch = False
        for i in range(len(P)):
            a, b, c = P[i - 1], P[i], P[(i + 1) % len(P)]; l = math.dist(a, c) or 1
            if abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / l < .22: P.pop(i); ch = True; break
    if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(P, P[1:] + P[:1])) < 0: P.reverse()
    return P
vz = np.array([(*xy(p[0], p[1]), p[2]) for g in IGAC['13'].values() for r in anillos(g) for p in r if p[2] > 1300]); vt = cKDTree(vz[:, :2]); IG, OS = {}, {}
fila = lambda z, P: [round(z, 1)] + [round(c, 1) for p in P for c in p]
for i, g in IGAC['13'].items():
    r = anillos(g)[0]; P = [xy(p[0], p[1]) for p in r]; c = np.mean(P, 0); s, o = st(*c); z = [p[2] for p in r if p[2] > 1300]
    if abs(o) < 85 and 0 < s < 1060 and g['attributes']['SHAPE_Area'] > 14: IG[i] = fila(float(np.median(z)) if z else 0, limpia(P[:-1]))
for i, w in Wy.items():
    if 'building' not in w.get('tags', {}): continue
    P = [N[n] for n in w['nodes'][:-1] if n in N]; c = np.mean(P, 0); s, o = st(*c)
    if len(P) > 3 and 200 < s < 346 and 12 < o < 80: d, k = vt.query(c, 6); OS[i] = fila(float(np.median(vz[k, 2])) if d[0] < 9 else 0, limpia(P))

J = lambda v: json.dumps(v, separators=(',', ':'))
with open(os.path.join(os.path.dirname(__file__), '../src/gfx/viaarmeniadata.js'), 'w') as f:
    f.write('/* Vía a Armenia por San Luis: lo escribe tools/viaarmenia.py. Eje y casas de la ladera: © colaboradores de OpenStreetMap (ODbL). Relieve, cotas y\n   demás plantas: cartografía 1:1.000 del IGAC (CC BY-SA 4.0). El sistema es el del juego: x este, y norte, z cota. */\nexport const VAD = {\n')
    f.write('  /* un punto cada 5 m, de la glorieta hacia el sur */\n  eje: ' + J([[round(c, 2) for c in p] for p in E]) + ',\n')
    f.write('  /* relieve en decímetros sobre 1380 m: una fila cada 5 m de s, una columna por cada distancia al eje */\n  oo: ' + J(OO) + ',\n  rel: [\n' + ',\n'.join('    ' + J([int(round((z - 1380) * 10)) for z in f_]) for f_ in Z) + '],\n')
    f.write('  /* plantas: cota de cubierta y contorno */\n  igac: {' + ',\n    '.join(f'"{k}":' + J(v) for k, v in IG.items()) + '},\n  osm: {' + ',\n    '.join(f'"{k}":' + J(v) for k, v in OS.items()) + '} };\n')
print(len(E), Z.shape, len(IG), len(OS))
