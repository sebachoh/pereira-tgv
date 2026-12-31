#!/usr/bin/env python3
"""Datos de La Florida (gfx/laflorida.js): el pueblo queda al sur del mapa del juego, en el valle del Otún.
   python3 tools/laflorida.py  escribe src/gfx/lafloridadata.js
   Relieve: Terrain Tiles (Mapzen/AWS, terrarium z14). Calles, casas, canchas, piscina y río: OpenStreetMap."""
import base64, json, math, os, struct, sys, urllib.request
import numpy as np
from io import BytesIO
from PIL import Image

X0, Y0, PS, N = 11620, -3240, 12, 101          # cuadro de 1 200 m, sobre los nudos del relieve lejano (300 m)
TMP = sys.argv[1] if len(sys.argv) > 1 else '/tmp/laflorida'; os.makedirs(TMP, exist_ok=True)
lat = lambda y: (y - 6360) / 110574 + 4.84
lon = lambda x: (x - 6720) / 110923.055 - 75.66
xy = lambda la, lo: ((lo + 75.66) * 110923.055 + 6720, (la - 4.84) * 110574 + 6360)
def baja(u, f):
    f = os.path.join(TMP, f)
    if not os.path.exists(f):
        r = urllib.request.Request(u, headers={'User-Agent': 'mapa-juego/1.0'}); open(f, 'wb').write(urllib.request.urlopen(r, timeout=60).read())
    return open(f, 'rb').read()
Z = 14; n = 2 ** Z
def pix(la, lo): return (lo + 180) / 360 * n * 256, (1 - math.asinh(math.tan(math.radians(la))) / math.pi) / 2 * n * 256
T = {}
def dem(px, py):
    k = int(px // 256), int(py // 256)
    if k not in T:
        a = np.asarray(Image.open(BytesIO(baja(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{k[0]}/{k[1]}.png', f't{k[0]}_{k[1]}.png'))).convert('RGB')).astype(float); T[k] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    return T[k][int(py % 256), int(px % 256)]
def alt(x, y):
    px, py = pix(lat(y), lon(x)); px -= .5; py -= .5; i, j = math.floor(px), math.floor(py); u, v = px - i, py - j
    return (dem(i, j) * (1 - u) + dem(i + 1, j) * u) * (1 - v) + (dem(i, j + 1) * (1 - u) + dem(i + 1, j + 1) * u) * v
H = np.array([[alt(X0 + i * PS, Y0 + j * PS) for i in range(N)] for j in range(N)])
for _ in range(3):                             # el modelo es de 30 m: se le quita el escalonado
    P = np.pad(H, 1, 'edge'); H = (P[:-2, 1:-1] + P[2:, 1:-1] + P[1:-1, :-2] + P[1:-1, 2:] + 4 * H) / 8

X1, Y1 = X0 + (N - 1) * PS, Y0 + (N - 1) * PS
q = f'https://api.openstreetmap.org/api/0.6/map.json?bbox={lon(X0):.5f},{lat(Y0):.5f},{lon(X1):.5f},{lat(Y1):.5f}'
E = json.loads(baja(q, 'osm.json'))['elements']; ND = {e['id']: xy(e['lat'], e['lon']) for e in E if e['type'] == 'node'}
dentro = lambda p, m=0: X0 + m < p[0] < X1 - m and Y0 + m < p[1] < Y1 - m
def simple(P, t):
    if len(P) < 3: return P
    a, b = P[0], P[-1]; L = math.hypot(b[0] - a[0], b[1] - a[1]) or 1e-9; d = [abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / L for p in P]; k = max(range(len(P)), key=lambda i: d[i])
    return [a, b] if d[k] < t else simple(P[:k + 1], t)[:-1] + simple(P[k:], t)
def tramos(P):
    out, cur = [], []
    for p in P:
        if dentro(p, 14): cur.append(p)
        else:
            if len(cur) > 1: out.append(cur)
            cur = []
    if len(cur) > 1: out.append(cur)
    return out
ent = lambda P: [round(v * 10 - o * 10) for p in P for v, o in ((p[0], X0), (p[1], Y0))]
CL = {'tertiary': 0, 'residential': 0, 'unclassified': 0, 'service': 1, 'track': 2, 'path': 3, 'footway': 3}
vias, casas, rios, otros = [], [], [], {}
for e in E:
    if e['type'] != 'way' or 'tags' not in e: continue
    t, P = e['tags'], [ND[k] for k in e['nodes'] if k in ND]
    if len(P) < 2: continue
    if t.get('highway') in CL: vias += [[CL[t['highway']]] + ent(simple(q, .6)) for q in tramos(P)]
    elif 'building' in t and all(dentro(p, 20) for p in P): casas.append(ent(P[:-1]))
    elif t.get('waterway') in ('river', 'stream'): rios += [[0 if t['waterway'] == 'river' else 1] + ent(simple(q, .8)) for q in tramos(P)]
    elif t.get('leisure') in ('pitch', 'swimming_pool') and all(dentro(p) for p in P): otros.setdefault(t['leisure'], []).append(ent(P[:-1]))
casas = [c for c in casas if len(c) >= 6]
z0 = math.floor(H.min()) - 5; h = b''.join(struct.pack('<H', round((v - z0) * 100)) for v in H.reshape(-1))
D = dict(x0=X0, y0=Y0, ps=PS, n=N, z0=z0, vias=vias, casas=casas, rios=rios, canchas=otros.get('pitch', []), piscina=otros.get('swimming_pool', []))
out = os.path.join(os.path.dirname(__file__), '..', 'src', 'gfx', 'lafloridadata.js')
open(out, 'w').write('/* Generado por tools/laflorida.py: relieve de Terrain Tiles (Mapzen/AWS); lo demás, © colaboradores de OpenStreetMap (ODbL). Puntos en decímetros desde (x0, y0). */\nexport const FLO_DATA = ' + json.dumps(D, separators=(',', ':'))[:-1] + ',"H":"' + base64.b64encode(h).decode() + '"};\n')
print('alturas', H.min().round(), H.max().round(), 'vías', len(vias), 'casas', len(casas), 'ríos', len(rios), {k: len(v) for k, v in otros.items()}, os.path.getsize(out) // 1024, 'KB')
