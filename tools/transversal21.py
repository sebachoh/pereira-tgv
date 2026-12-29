"""Avenida Transversal 21 (Dosquebradas), de la calle 21 a la quebrada La Víbora: escribe src/gfx/transversal21data.js.

  python3 tools/transversal21.py [carpeta de caché]

Baja las plantas de las casas de OpenStreetMap y las construcciones y vías con cota del IGAC 1:1.000 (el servicio es lento y a veces
contesta 503: se reintenta), y escribe:
  · eje: sección de la avenida cada 5 m (fachadas, sardineles y separador), medida en la foto aérea;
  · frentes: los predios que dan a la avenida: [costado, desde, hasta, fondo, pisos]. El costado es 1 al occidente y -1 al oriente;
  · lotes: las demás casas de las manzanas vecinas, que al mapa del juego le faltan: [alto en m, x, y, x, y…].
Las plantas de OpenStreetMap se corren (-0,8; +0,7) m, el ajuste que mejor las casa con las manzanas del IGAC. Los pisos salen de la cota
de la cubierta menos la de la calle más cercana; donde el IGAC no tiene cota se supone un piso. Donde el IGAC tiene manzana y
OpenStreetMap no dibuja predios, el frente se reparte en casas supuestas. Coordenadas del juego (metros)."""
import json, math, os, sys, tempfile, time, urllib.parse, urllib.request
KX, KY = 110923.05495029295, 110574
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cache = sys.argv[1] if len(sys.argv) > 1 else os.path.join(tempfile.gettempdir(), 'cache-transversal21')
os.makedirs(cache, exist_ok=True)
OSM = [(-75.6768, 4.8222, -75.6745, 4.8248), (-75.6745, 4.8222, -75.6722, 4.8248), (-75.6768, 4.8248, -75.6745, 4.8274), (-75.6745, 4.8248, -75.6722, 4.8274)]
IGAC = 'https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer/%d/query?%s'
xy = lambda lon, lat: ((lon + 75.66) * KX + 6720, (lat - 4.84) * KY + 6360)

def baja(nombre, url):
    f = os.path.join(cache, nombre)
    for k in range(9):
        if os.path.exists(f): break
        try:
            d = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'map-demo/1.0'}), timeout=90).read()
            if b'"error"' in d[:40]: raise OSError(d[:120])
            open(f, 'wb').write(d)
        except OSError as e:
            if k == 8: raise
            print(nombre, e); time.sleep(4)
    return json.load(open(f))

# ── plantas de OpenStreetMap ──
nodos, plantas = {}, {}
for k, c in enumerate(OSM):
    E = baja('osm%d.json' % k, 'https://api.openstreetmap.org/api/0.6/map.json?bbox=%f,%f,%f,%f' % c)['elements']
    for e in E:
        if e['type'] == 'node': nodos[e['id']] = xy(e['lon'], e['lat'])
    for e in E:
        if e['type'] == 'way' and 'building' in e.get('tags', {}) and all(n in nodos for n in e['nodes']): plantas[e['id']] = [(nodos[n][0] - .8, nodos[n][1] + .7) for n in e['nodes'][:-1]]
# ── cotas del IGAC: cubiertas (capa 13) y calles (capa 8) ──
def igac(capa):
    r = []
    for k in range(4):
        a = 4.8220 + k * .0025
        q = dict(geometry='-75.6762,%f,-75.6728,%f' % (a, a + .0025), geometryType='esriGeometryEnvelope', inSR=4326, outSR=4326, spatialRel='esriSpatialRelIntersects', outFields='OBJECTID', returnZ='true', geometryPrecision=8, f='json')
        r += baja('igac%d_%d.json' % (capa, k), IGAC % (capa, urllib.parse.urlencode(q)))['features']
    return [[xy(p[0], p[1]) + (p[2],) for p in R] for f in r for R in f['geometry'].get('rings', f['geometry'].get('paths', []))]
MANZ = igac(13); CUB, CALLE = [p for R in MANZ for p in R], [p for R in igac(8) for p in R]

def area(P): return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(P, P[1:] + P[:1])) / 2
def dentro(x, y, P):
    c = False
    for a, b in zip(P, P[1:] + P[:1]):
        if (a[1] > y) != (b[1] > y) and x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]: c = not c
    return c
def dist(x, y, P):
    m = 1e9
    for a, b in zip(P, P[1:] + P[:1]):
        dx, dy = b[0] - a[0], b[1] - a[1]; t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy or 1))); m = min(m, math.hypot(a[0] + dx * t - x, a[1] + dy * t - y))
    return m
def simple(P, t=.35):
    """quita los vértices que no doblan el contorno más de t metros"""
    P = list(P); k = 0
    while k < len(P) and len(P) > 4:
        a, b, c = P[k - 1], P[k], P[(k + 1) % len(P)]; l = math.dist(a, c) or 1
        if abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / l < t: P.pop(k)
        else: k += 1
    return P
def suelo(x, y):
    V = sorted((math.hypot(p[0] - x, p[1] - y), p[2]) for p in CALLE)[:4]
    return sum(z / (d + 1) for d, z in V) / sum(1 / (d + 1) for d, z in V)
def pisos(P):
    cx, cy = sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P)
    x0, x1, y0, y1 = min(p[0] for p in P) - 2, max(p[0] for p in P) + 2, min(p[1] for p in P) - 2, max(p[1] for p in P) + 2
    Z = sorted(p[2] for p in CUB if x0 < p[0] < x1 and y0 < p[1] < y1 and (dentro(p[0], p[1], P) or dist(p[0], p[1], P) < 1.6))
    return max(1, min(5, round((Z[int(len(Z) * .6)] - suelo(cx, cy) - .3) / 2.85))) if Z else 1

# ── sección medida en la foto aérea: y → fachada occ., sardinel occ., separador (occ., ori.), sardinel ori., fachada ori. (x del juego) ──
SEC = [(4484, 5104, 5105.9, 5110.5, 5112.9, 5118.9, 5120.5), (4545, 5104.1, 5105.8, 5110.4, 5112.6, 5118.4, 5120.2), (4575, 5103.8, 5105.5, 5109.8, 5111.6, 5117.6, 5119.3),
       (4600, 5102, 5103.8, 5109, 5110.6, 5116.9, 5118.6), (4620, 5100.3, 5102, 5107.9, 5109.5, 5116.4, 5118.1), (4655, 5099.2, 5100.9, 5106.7, 5108.3, 5115.8, 5117.5), (4690, 5099.8, 5101.3, 5105.7, 5107.3, 5113.9, 5115.5),
       (4720, 5099.6, 5101, 5105.6, 5107.2, 5113.4, 5115), (4745, 5098.9, 5100.4, 5104.3, 5105.9, 5111.9, 5113.5), (4780, 5097, 5098.8, 5103.2, 5104.8, 5111.3, 5113), (4820, 5096, 5097.5, 5102.4, 5104.3, 5110.4, 5112),
       (4840, 5094.8, 5096.3, 5101.1, 5104.3, 5109.7, 5111.2), (4885, 5093.2, 5095, 5102.9, 5105.9, 5109.6, 5111)]
def sec(y, k):
    if y <= SEC[0][0]: return SEC[0][k]
    for a, b in zip(SEC, SEC[1:]):
        if y <= b[0]: return a[k] + (b[k] - a[k]) * (y - a[0]) / (b[0] - a[0])
    return SEC[-1][k]
EJE = [[y] + [round(sec(y, k), 2) for k in range(1, 7)] for y in range(4480, 4891, 5)]

# ── reparto: frentes de la avenida y casas de atrás ──
# el parque del lago (al oriente de la carrera 24) no lleva casas
CRA24 = [(5319, 4570), (5253, 4681), (5226, 4732), (5209, 4745), (5186, 4795), (5144, 4884), (5141, 4897)]
def pasada24(x, y):
    for a, b in zip(CRA24, CRA24[1:]):
        if a[1] <= y <= b[1]: return x > a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) - 5
    return y > 4897
FR, LO = [], []
for i, P in plantas.items():
    if area(P) < 0: P = P[::-1]
    P = simple(P); cx, cy = sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P)
    if not (4905 < cx < 5345 and 4396 < cy < 4896) or area(P) < 14 or pasada24(cx, cy): continue
    n = pisos(P); g = 1 if cx < (sec(cy, 3) + sec(cy, 4)) / 2 else -1; F = [abs(p[0] - sec(p[1], 1 if g > 0 else 6)) if (p[0] - sec(p[1], 1 if g > 0 else 6)) * g < 0 else 0 for p in P]
    if 4484 < cy < 4886 and min(F) < 4.5 and abs(cx - sec(cy, 1 if g > 0 else 6)) < 45:
        Y = [p[1] for p, f in zip(P, F) if f < min(F) + 3]
        if max(Y) - min(Y) > 2.6: FR.append([g, round(min(Y), 1), round(max(Y), 1), round(max(F), 1), n]); continue
    LO.append([round(n * 2.85 + .5, 1)] + [round(v, 1) for p in P for v in p])
# los frentes de un mismo costado no se pisan; los huecos de menos de 2,5 m se cierran
FR.sort(key=lambda f: (-f[0], f[1])); R = []
for f in FR:
    u = R[-1] if R else None
    if u and u[0] == f[0] and f[1] - u[2] < 2.5:
        if f[2] - u[2] < 2: continue
        m = round((f[1] + u[2]) / 2, 1) if f[1] < u[2] else f[1]; u[2] = m; f[1] = m
    R.append(f)
R = [f for f in R if f[2] - f[1] > 2.5]
# donde OpenStreetMap no dibuja predio pero el IGAC sí tiene manzana, casas supuestas de 6 a 9 m de frente
for g in (1, -1):
    lib, y = [], 4486.
    while y < 4884:
        x = sec(y, 1 if g > 0 else 6) - g * 4
        lib.append((y, not any(f[0] == g and f[1] - .3 < y < f[2] + .3 for f in R) and any(dentro(x, y, M) for M in MANZ if len(M) > 3))); y += .5
    k = 0
    while k < len(lib):
        if not lib[k][1]: k += 1; continue
        j = k
        while j + 1 < len(lib) and lib[j + 1][1]: j += 1
        a, b = lib[k][0], lib[j][0]; k = j + 1
        if b - a < 3: continue
        m = max(1, round((b - a) / 7.5))
        for i in range(m):
            u, v = a + (b - a) * i / m, a + (b - a) * (i + 1) / m; x = sec((u + v) / 2, 1 if g > 0 else 6)
            R.append([g, round(u, 1), round(v, 1), 9.0, pisos([(x, u), (x, v), (x - g * 9, v), (x - g * 9, u)])])
R.sort(key=lambda f: (-f[0], f[1]))
js = lambda L: '[' + ',\n  '.join(json.dumps(x, separators=(',', ':')) for x in L) + ']'
with open(os.path.join(RAIZ, 'src', 'gfx', 'transversal21data.js'), 'w') as f:
    f.write('/* Lo escribe tools/transversal21.py: no editar a mano. © colaboradores de OpenStreetMap (plantas); IGAC 1:1.000 (cotas); sección medida en la foto aérea de Esri */\n')
    f.write('export const T21D = {\n  /* y, fachada occ., sardinel occ., separador occ. y ori., sardinel ori., fachada ori. */\n  eje: ' + js(EJE) + ',\n  /* costado, desde, hasta, fondo, pisos */\n  frentes: ' + js(R) + ',\n  /* alto y planta */\n  lotes: ' + js(LO) + '\n};\n')
from collections import Counter
print(len(R), 'frentes', Counter(r[4] for r in R), len(LO), 'lotes', Counter(l[0] for l in LO)); [print(r) for r in R]
