"""Avenida La Pradera (calle 21, Dosquebradas): escribe src/gfx/praderadata.js.

  python3 tools/pradera.py [carpeta de caché]

Baja de la API de OpenStreetMap las dos calzadas y las plantas de las casas, saca la línea media cada 5 m, le pone los sardineles y el
separador (medidos en la foto aérea «desenrollada» a lo largo del eje, a 0,3 m por punto) y las cotas de calle deducidas de las
construcciones de un piso del IGAC 1:1.000, y anota el fondo de cada predio. Coordenadas del juego (metros, x al oriente, y al norte)."""
import json, math, os, sys, tempfile, urllib.request
KX, KY = 110923.05495029295, 110574
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cache = sys.argv[1] if len(sys.argv) > 1 else os.path.join(tempfile.gettempdir(), 'cache-pradera')
os.makedirs(cache, exist_ok=True)
CAJAS = [(-75.6808, 4.8262, -75.6768, 4.8286), (-75.6784, 4.8232, -75.6742, 4.8264)]

def baja(k, c):
    f = os.path.join(cache, 'osm%d.json' % k)
    if not os.path.exists(f):
        q = urllib.request.Request('https://api.openstreetmap.org/api/0.6/map.json?bbox=%f,%f,%f,%f' % c, headers={'User-Agent': 'map-demo/1.0'})
        open(f, 'wb').write(urllib.request.urlopen(q, timeout=60).read())
    return json.load(open(f))['elements']

nodos, vias = {}, {}
for k, c in enumerate(CAJAS):
    for e in baja(k, c):
        if e['type'] == 'node': nodos[e['id']] = ((e['lon'] + 75.66) * KX + 6720, (e['lat'] - 4.84) * KY + 6360)
        elif e['type'] == 'way': vias[e['id']] = e
P = lambda i: [nodos[n] for n in vias[i]['nodes'] if n in nodos]
# costado sur (hacia el oriente) y costado norte (al revés)
SUR = P(908647201) + P(908647200)[1:] + P(74583039)[1:]
NOR = (P(540728397) + P(540728398)[1:] + P(185336419)[1:] + P(935164770)[1:])[::-1]

def cada(Q, d):
    L = [0]
    for a, b in zip(Q, Q[1:]): L.append(L[-1] + math.dist(a, b))
    n = round(L[-1] / d); r = []
    for k in range(n + 1):
        s = L[-1] * k / n; i = min(max(j for j in range(len(L)) if L[j] <= s + 1e-9), len(Q) - 2); t = (s - L[i]) / (L[i + 1] - L[i] or 1)
        r.append([Q[i][q] + (Q[i + 1][q] - Q[i][q]) * t for q in (0, 1)])
    return r
def cerca(p, Q):
    m = None
    for u, v in zip(Q, Q[1:]):
        dx, dy = v[0] - u[0], v[1] - u[1]; t = max(0, min(1, ((p[0] - u[0]) * dx + (p[1] - u[1]) * dy) / (dx * dx + dy * dy or 1))); q = (u[0] + dx * t, u[1] + dy * t); d = math.dist(p, q)
        if m is None or d < m[0]: m = (d, q)
    return m[1]
eje = []
for p in cada(SUR, 5): q = cerca(p, NOR); eje.append([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2])

# medido en la foto aérea: abscisa → sardinel sur, borde sur y norte del separador, sardinel norte (desvíos del eje, + al norte)
SEC = [(0, -5, .2, 2.7, 8.7), (100, -5, .2, 2.7, 8.7), (160, -5.6, -.2, 2.1, 8.1), (210, -6.4, -.4, 1.8, 7.6), (250, -6.8, -.6, 1.4, 7.2), (300, -7, -.9, .9, 6.7), (400, -6.7, -.8, .8, 6.6),
       (450, -6.2, -.75, .75, 6.6), (560, -6, -.7, .8, 6.6), (580, -6, -.6, .8, 5.2), (605, -6, -.6, .8, 4.6), (700, -5.9, -.6, .8, 4.4), (806, -5.9, -.6, .8, 4.3), (840, -6.3, -.2, .2, 4.3), (870, -6.8, -.2, .2, 5.4), (905, -6.8, -.2, .2, 5.4)]
# cota de la calle: la de las cubiertas de un piso del IGAC menos 3,2 m, y los puntos de cota vecinos
COTA = [(0, 1422), (66, 1422.3), (131, 1423.6), (163, 1424), (215, 1425.2), (271, 1426.1), (319, 1426.3), (360, 1427.3), (440, 1428), (466, 1429), (563, 1430.5), (600, 1432), (680, 1434.2), (720, 1435.2), (808, 1437.7), (870, 1441), (905, 1442.6)]
def tabla(T, s, k):
    if s <= T[0][0]: return T[0][k]
    for a, b in zip(T, T[1:]):
        if s <= b[0]: return a[k] + (b[k] - a[k]) * (s - a[0]) / (b[0] - a[0])
    return T[-1][k]
E = [[round(p[0], 2), round(p[1], 2)] + [round(tabla(SEC, i * 5, k), 2) for k in (1, 2, 3, 4)] + [round(tabla(COTA, i * 5, 1), 2)] for i, p in enumerate(eje)]

def so(x, y):
    m = None
    for i, (u, v) in enumerate(zip(eje, eje[1:])):
        dx, dy = v[0] - u[0], v[1] - u[1]; t = max(0, min(1, ((x - u[0]) * dx + (y - u[1]) * dy) / (dx * dx + dy * dy))); ex, ey = x - u[0] - dx * t, y - u[1] - dy * t; d = math.hypot(ex, ey)
        if m is None or d < m[0]: m = (d, (i + t) * 5, d if dx * ey - dy * ex > 0 else -d)
    return m[1], m[2]
pred, quita = {1: [], -1: []}, []
for i, w in vias.items():
    if 'building' not in w.get('tags', {}): continue
    Q = P(i); S = [so(*p) for p in Q]; c = so(sum(p[0] for p in Q[:-1]) / (len(Q) - 1), sum(p[1] for p in Q[:-1]) / (len(Q) - 1)); g = 1 if c[1] > 0 else -1
    O = [q[1] * g for q in S]; a, b = min(q[0] for q in S), max(q[0] for q in S)
    if min(O) < 0 or min(O) > 16.8 or max(O) > 60 or b < 12 or a > 892: continue
    pred[g].append([round(a, 1), round(b, 1), round(min(O), 1), round(max(O), 1)]); xs = [p[0] for p in Q]; ys = [p[1] for p in Q]
    quita.append([round((min(xs) + max(xs)) / 2, 1), round((min(ys) + max(ys)) / 2, 1)])
for g in pred: pred[g].sort()
J = lambda v: json.dumps(v, separators=(',', ':'))
open(os.path.join(RAIZ, 'src/gfx/praderadata.js'), 'w').write("""/* Escrito por tools/pradera.py: no editar a mano. Avenida La Pradera, de la Simón Bolívar a la transversal 21.
   eje: cada 5 m, [x, y, sardinel sur, borde sur y norte del separador, sardinel norte, cota IGAC]; predN y predS: [s0, s1, frente, fondo] de cada
   casa de OpenStreetMap; quita: centro de las casas genéricas que sustituye. Datos © colaboradores de OpenStreetMap (ODbL) e IGAC (CC BY 4.0). */
export const PRADERA = {
  eje: %s,
  predN: %s,
  predS: %s,
  quita: %s,
};
""" % (J(E), J(pred[1]), J(pred[-1]), J(quita)))
print(len(E), 'puntos;', len(pred[1]), 'casas al norte,', len(pred[-1]), 'al sur;', E[0], E[-1])
