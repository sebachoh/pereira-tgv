"""El Cardal (Pereira): junta en src/gfx/cardaldata.js el suelo, las calles y las casas de alrededor de Arepas El Cardal, que quedan
fuera del mapa por el occidente. Recuadro de 600 × 600 m, sobre cuatro cuadros enteros del relieve lejano: x de -1 880 a -1 280, y de 660 a 1 260.

  · el suelo: los puntos con cota de la cartografía 1:1.000 del IGAC (vías, límites de vía y zonas duras), recorriendo cada línea, y
    entre ellos la superficie más tensa posible (Laplace); en los últimos 70 m se cose al relieve lejano. La rejilla es de 3 m en la
    esquina de la calle 86 con la carrera 39, de 8 m alrededor y de 20 m en el borde;
  · calles, senderos y casas: OpenStreetMap (© colaboradores, ODbL). Aquí casa con el IGAC y con la foto aérea sin correrlo.

uso: python3 tools/cardal.py carpeta [salida.js]
La carpeta lleva osm.json (Overpass: todo lo de -75.7375,4.7885 a -75.7315,4.7930) y c8.json, c9.json y c14.json (las entidades de las
capas 8, 9 y 14 del servicio carto1000pereiradosquebradaslavirginia del IGAC, con returnZ y outSR=4326)."""
import sys, json, math, os, base64
import numpy as np

D = sys.argv[1]; SAL = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'cardaldata.js')
KX, KY = 110923.05495029295, 110574.0
X0, Y0, X1, Y1 = -1880, 660, -1280, 1260
LEJ = [[1300, 1310, 1319], [1308, 1315, 1317], [1302, 1301, 1304]]      # nudos del relieve lejano (y 660, 960, 1260; x -1880, -1580, -1280)
SIN = {1585766777, 1585766781}                                       # el local: lo levanta el módulo a mano
xy = lambda lo, la: ((lo + 75.66) * KX + 6720, (la - 4.84) * KY + 6360)

def lejos(x, y):
    u, v = min(1.9999, (x - X0) / 300), min(1.9999, (y - Y0) / 300); i, j = int(u), int(v); u -= i; v -= j
    return (LEJ[j][i] * (1 - u) + LEJ[j][i + 1] * u) * (1 - v) + (LEJ[j + 1][i] * (1 - u) + LEJ[j + 1][i + 1] * u) * v

# ── suelo, primero en una malla pareja de 3 m
P = 3; N = 201; S = np.zeros((N, N)); C = np.zeros((N, N))
for capa in (8, 9, 14):
    for q in json.load(open(os.path.join(D, f'c{capa}.json'))):
        g = q['geometry']
        for r in g.get('rings') or g.get('paths') or []:
            R = [(*xy(p[0], p[1]), p[2]) for p in r if len(p) > 2 and p[2] > 1200]
            for a, b in zip(R, R[1:]):
                L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, int(L / 2))
                if L > 60 or abs(a[2] - b[2]) > .35 * L + .4: continue
                for k in range(n + 1):
                    t = k / n; x, y, z = (a[m] + (b[m] - a[m]) * t for m in range(3)); i, j = round((x - X0) / P), round((y - Y0) / P)
                    if 0 <= i < N and 0 <= j < N: S[j, i] += z; C[j, i] += 1
F = np.array([[lejos(X0 + i * P, Y0 + j * P) for i in range(N)] for j in range(N)]); fijo = C > 0; H = np.where(fijo, S / np.maximum(C, 1), F)
val = H.copy(); borde = np.zeros((N, N), bool); borde[0] = borde[-1] = True; borde[:, 0] = borde[:, -1] = True
def relaja(H, val, fijo, veces):
    for _ in range(veces):
        M = H.copy(); M[1:-1, 1:-1] = (H[:-2, 1:-1] + H[2:, 1:-1] + H[1:-1, :-2] + H[1:-1, 2:]) / 4; H = np.where(fijo, val, M)
    return H
# de grueso a fino, para que el promedio llegue lejos
for paso in (8, 4, 2, 1):
    if paso > 1:
        n = (N - 1) // paso + 1; hs = np.zeros((n, n)); cs = np.zeros((n, n))
        for j, i in zip(*np.nonzero(fijo)): a, b = min(n - 1, round(j / paso)), min(n - 1, round(i / paso)); hs[a, b] += val[j, i]; cs[a, b] += 1
        f = cs > 0; g = H[::paso, ::paso].copy(); v = np.where(f, hs / np.maximum(cs, 1), g); b = np.zeros((n, n), bool); b[0] = b[-1] = True; b[:, 0] = b[:, -1] = True
        g = relaja(np.where(f, v, g), np.where(f, v, F[::paso, ::paso]), f | b, 1500); jj = np.arange(N) / paso
        t = np.array([np.interp(jj, np.arange(n), r) for r in g]); H = np.array([np.interp(jj, np.arange(n), t[:, i]) for i in range(N)]).T; H = np.where(fijo, val, H)
    else: H = relaja(H, np.where(fijo, val, F), fijo | borde, 400)
# alisa los escalones de las líneas y cose el borde
for _ in range(2): M = H.copy(); M[1:-1, 1:-1] = (H[1:-1, 1:-1] * 4 + H[:-2, 1:-1] + H[2:, 1:-1] + H[1:-1, :-2] + H[1:-1, 2:]) / 8; H = M
sm = lambda t: (lambda q: q * q * (3 - 2 * q))(max(0, min(1, t)))
for j in range(N):
    for i in range(N): d = min(i, j, N - 1 - i, N - 1 - j) * P; H[j, i] = F[j, i] + (H[j, i] - F[j, i]) * sm(d / 70)
def eje(a, b, f0, f1, m0, m1):
    out = [a]; x = a
    while x < b - .1:
        p = 3 if f0 <= x < f1 else 9 if m0 <= x < m1 else 21; lim = f0 if x < f0 else f1 if x < f1 else b
        lim = min([q for q in (m0, f0, f1, m1, b) if q > x + .1]); x = min(x + p, lim); out.append(x)
    return out
XS = eje(X0, X1, -1595, -1478, -1784, -1340); YS = eje(Y0, Y1, 834, 951, 741, 1134)
XS = [X0 + round((x - X0) / 3) * 3 for x in XS]; YS = [Y0 + round((y - Y0) / 3) * 3 for y in YS]
q = np.array([[round((H[(y - Y0) // 3, (x - X0) // 3] - 1290) * 100) for x in XS] for y in YS], dtype='<u2')

# ── OpenStreetMap
E = json.load(open(os.path.join(D, 'osm.json')))['elements']; nod = {e['id']: xy(e['lon'], e['lat']) for e in E if e['type'] == 'node'}
dentro = lambda p, m=0: X0 + m < p[0] < X1 - m and Y0 + m < p[1] < Y1 - m
CLS = {'secondary': 0, 'tertiary': 0, 'residential': 1, 'service': 2, 'footway': 3, 'steps': 3}; vias, casas = [], []
def dm(L): r = []; a = (0, 0); [r.extend((round(p[0] * 10) - a[0], round(p[1] * 10) - a[1])) or (a := (round(p[0] * 10), round(p[1] * 10))) for p in L]; return r
for e in E:
    if e['type'] != 'way': continue
    t = e.get('tags', {}); L = [nod[k] for k in e['nodes'] if k in nod]
    if 'highway' in t and t['highway'] in CLS:
        tr = []
        for p in L + [None]:
            if p and dentro(p, 4): tr.append(p); continue
            if len(tr) > 1: vias.append([CLS[t['highway']]] + dm(tr))
            tr = []
    elif 'building' in t and e['id'] not in SIN and len(L) > 3 and all(dentro(p, 6) for p in L):
        if L[0] == L[-1]: L = L[:-1]
        a = sum(L[i - 1][0] * L[i][1] - L[i][0] * L[i - 1][1] for i in range(len(L))) / 2
        if abs(a) < 12: continue
        if a < 0: L = L[::-1]
        casas.append([10 if t['building'] == 'apartments' else 0] + dm(L))
with open(SAL, 'w') as f:
    f.write('/* El Cardal: suelo, calles y casas. Lo escribe tools/cardal.py con la cartografía 1:1.000 del IGAC y OpenStreetMap (© colaboradores, ODbL).\n'
            '   H: cota en centímetros sobre 1 290 m, uint16, fila a fila (YS × XS). vias: [clase, x, y, dx, dy…] y casas: [pisos (0: sin dato), x, y, dx, dy…], en decímetros. */\n')
    f.write('export const CARD = ' + json.dumps(dict(XS=XS, YS=YS, H=base64.b64encode(q.tobytes()).decode(), vias=vias, casas=casas), separators=(',', ':')) + ';\n')
print(len(XS), len(YS), 'vias', len(vias), 'casas', len(casas), os.path.getsize(SAL), 'bytes;', 'zmin', H.min(), 'zmax', H.max())
for y in range(1000, 800, -20): print(y, [round(float(H[(y - Y0) // 3, (x - X0) // 3]), 1) for x in range(-1660, -1440, 20)])
