"""Parque La Julia (Pereira, avenida Circunvalar con calle 9): escribe src/gfx/parquejuliadata.js.

  python3 tools/parquejulia.py [carpeta de caché]

Baja del IGAC 1:1.000 las jardineras, los sardineles y la ciclovía (capa Via, tipo 6) y las construcciones, todos con cota, y de
OpenStreetMap las plantas de hoy, el piso de los juegos, los parqueaderos y las canecas; escribe, en metros del mapa del juego:
  · suelo: superficie de segundo grado ajustada a las cotas del IGAC (con esto el parque es liso y no el relieve de 10 m);
  · ciclo: los dos bordes de la ciclovía · camas: las jardineras · kiosco, alero (canto de las marquesinas, con cota) y plantas.
Las capas del IGAC van corridas (-0,3; +0,7) m, lo que se separan de OpenStreetMap en este sitio (kiosco y clínica). El servicio es
lento y a veces no contesta: se reintenta, y lo bajado queda en la caché."""
import json, math, os, sys, tempfile, time, urllib.parse, urllib.request
KX, KY = 110923.05495029295, 110574
DX, DY = -.3, .7
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cache = sys.argv[1] if len(sys.argv) > 1 else os.path.join(tempfile.gettempdir(), 'cache-parquejulia')
os.makedirs(cache, exist_ok=True)
CAJA = '-75.68775,4.8072,-75.6862,4.8086'
IGAC = 'https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer/%d/query?%s'
xy = lambda lon, lat: ((lon + 75.66) * KX + 6720, (lat - 4.84) * KY + 6360)

def baja(nombre, url):
    f = os.path.join(cache, nombre)
    for k in range(12):
        if os.path.exists(f): break
        try:
            d = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'map-demo/1.0'}), timeout=90).read()
            if b'"error"' in d[:40]: raise OSError(d[:120])
            open(f, 'wb').write(d)
        except OSError as e:
            if k == 11: raise
            print(nombre, e); time.sleep(4)
    return json.load(open(f))
def igac(capa):
    q = dict(geometry=CAJA, geometryType='esriGeometryEnvelope', inSR=4326, outSR=4326, spatialRel='esriSpatialRelIntersects', outFields='*', returnZ='true', geometryPrecision=8, f='json')
    J = baja('i%d.json' % capa, IGAC % (capa, urllib.parse.urlencode(q)))
    return {f['attributes']['OBJECTID']: [[(xy(p[0], p[1])[0] + DX, xy(p[0], p[1])[1] + DY, p[2]) for p in R] for R in f['geometry'].get('rings', f['geometry'].get('paths', []))] for f in J['features']}
V, C = igac(8), igac(13)
r1 = lambda P: [[round(v, 2) for v in p] for p in P]

# la ciclovía: el borde occidental (597) y el oriental (17427) vienen como anillos muy delgados que van y vuelven
def lado(i, pone):
    P = sorted((p for R in V[i] for p in R), key=lambda p: -p[1]); out = []
    for p in P:
        if pone(p) and (not out or out[-1][1] - p[1] > 1.2): out.append(p)
    return out
TODO = [p for i in (597, 17427) for R in V[i] for p in R]
def bordes(y):
    """cortes de los bordes del IGAC con la horizontal y"""
    X = []
    for i in (597, 17427):
        for R in V[i]:
            for a, b in zip(R, R[1:]):
                if (a[1] - y) * (b[1] - y) <= 0 and a[1] != b[1]:
                    t = (y - a[1]) / (b[1] - a[1]); X.append((a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t))
    return sorted(X)
occ, ori = [], []
for k in range(0, 43):
    y = 2849.5 - k * 2; X = bordes(y)
    if len(X) < 2: continue
    occ.append((X[0][0], y, X[0][1])); ori.append((X[-1][0], y, X[-1][1]))

CAMAS = [11779, 1131, 4979, 15125, 15492, 5191, 14622, 15174, 18021, 7137]
camas = [[p for p in V[i][0]][:-1] for i in CAMAS]

# el suelo: z = c0 + c1 u + c2 v + c3 u² + c4 uv + c5 v², con u, v en decenas de metros desde (3730, 2810)
Z = [(p[0], p[1], p[2]) for p in occ + ori] + [(p[0], p[1], p[2] - .12) for P in camas for p in P]   # las jardineras se midieron en el bordillo
def fila(x, y): u, v = (x - 3730) / 10, (y - 2810) / 10; return [1, u, v, u * u, u * v, v * v]
def ajusta(Z):
    n = 6; A = [[0.] * (n + 1) for _ in range(n)]
    for x, y, z in Z:
        f = fila(x, y)
        for i in range(n):
            for j in range(n): A[i][j] += f[i] * f[j]
            A[i][n] += f[i] * z
    for i in range(n):
        p = max(range(i, n), key=lambda k: abs(A[k][i])); A[i], A[p] = A[p], A[i]
        for k in range(n):
            if k != i: m = A[k][i] / A[i][i]; A[k] = [a - m * b for a, b in zip(A[k], A[i])]
    return [A[i][n] / A[i][i] for i in range(n)]
K = ajusta(Z); err = [z - sum(a * b for a, b in zip(K, fila(x, y))) for x, y, z in Z]
print('suelo:', len(Z), 'cotas, error medio %.2f m, máximo %.2f m' % (sum(map(abs, err)) / len(err), max(map(abs, err))))

W = baja('osm.json', 'https://api.openstreetmap.org/api/0.6/map.json?bbox=-75.6885,4.8065,-75.6855,4.8095')['elements']
N = {e['id']: xy(e['lon'], e['lat']) for e in W if e['type'] == 'node'}
via = {e['id']: [N[n] for n in e['nodes'][:-1]] for e in W if e['type'] == 'way' and all(n in N for n in e['nodes'])}
PL = dict(locales=1575742464, medio=1575742456, plaza=1575742463, plaza2=1575742459, casaA=1575742462, casaB=1575742458, clinica=1575742466, juegos=1125011356, bateria=1575742465, parqueo=1575742453)
canecas = [N[e['id']] for e in W if e['type'] == 'node' and e.get('tags', {}).get('amenity') == 'waste_basket' and 3700 < N[e['id']][0] < 3765 and 2795 < N[e['id']][1] < 2845]
alero = [p for p in C[8135][0] if 3699.5 < p[0] < 3731 and 2793 < p[1] < 2846 and p[2] < 1437.6]
D = dict(suelo=[round(v, 4) for v in K], ciclo=[r1(occ), r1(ori)], camas=[r1(P) for P in camas], kiosco=r1(C[9363][0][:-1]), alero=r1(alero), clinicaZ=1442.8, canecas=r1(canecas))
D.update({k: r1(via[i]) for k, i in PL.items()})
with open(os.path.join(RAIZ, 'src', 'gfx', 'parquejuliadata.js'), 'w') as f:
    f.write('/* Lo escribe tools/parquejulia.py: no editar a mano. IGAC 1:1.000 (cotas, ciclovía, jardineras, aleros); © colaboradores de OpenStreetMap (plantas, juegos, parqueaderos, canecas) */\nexport const JULD = {\n' + ',\n'.join('  %s: %s' % (k, json.dumps(v, separators=(',', ':'))) for k, v in D.items()) + '\n};\n')
