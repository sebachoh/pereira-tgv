"""Calle 19 de Pereira, de la carrera 13 a la carrera 1: escribe src/gfx/calle19data.js.

  python3 tools/calle19.py [carpeta de caché]

Baja las construcciones con cota del IGAC 1:1.000 (capa 13; el servicio es lento y a veces contesta 503: se reintenta) y escribe:
  · eje: el eje de la calle, de la carrera 13 (s = 0) a la 1. Sale del trazado de OpenStreetMap corrido al centro entre fachadas, porque el
    trazado va hasta 1,5 m a un lado: el corrimiento de cada tramo (CORRE) es la mitad de la diferencia entre los dos paramentos;
  · cruces: dónde corta cada carrera a ese eje (m);
  · frentes: los bordes de construcción que miran a la calle, con la cota de su cubierta: [costado, s0, s1, z0, z1]. El costado es 1 al
    occidente y -1 al oriente. De ahí saca el juego la altura de cada edificio (cota de cubierta menos cota del andén).
Coordenadas del juego (metros)."""
import json, math, os, sys, tempfile, time, urllib.parse, urllib.request
KX, KY = 110923.05495029295, 110574
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cache = sys.argv[1] if len(sys.argv) > 1 else os.path.join(tempfile.gettempdir(), 'cache-calle19')
os.makedirs(cache, exist_ok=True)
IGAC = 'https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer/%d/query?%s'
xy = lambda lon, lat: ((lon + 75.66) * KX + 6720, (lat - 4.84) * KY + 6360)
ll = lambda x, y: ((x - 6720) / KX - 75.66, (y - 6360) / KY + 4.84)

# el trazado de OpenStreetMap: sus nudos con las carreras (13, 12, 10, 9, 8, plaza, 7, 6, 5, 4, 3, 2 y 1)
OSM = [(2864.6, 2995.3), (2875.8, 3093), (2886.6, 3186.6), (2897.5, 3280.3), (2907.9, 3373.3), (2918.1, 3468.7), (2922.2, 3531.9), (2927.6, 3565.9), (2939.1, 3654.9), (2949, 3748.6), (2957.5, 3839.8), (2968.7, 3931.7), (2980.4, 4025.3), (2991.2, 4119.1)]
CARRERAS = ['13', '12', '11', '10', '9', '8', None, '7', '6', '5', '4', '3', '2', '1']
CORRE = [1.1, 1, .9, .9, .5, .8, 0, .2, 0, -.5, -.8, -.6, -.4, 0]   # hacia el occidente

def baja(nombre, url):
    f = os.path.join(cache, nombre)
    for k in range(9):
        if os.path.exists(f): break
        try:
            d = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'map-demo/1.0'}), timeout=90).read()
            if b'"error"' in d[:60]: raise OSError(d[:120])
            open(f, 'wb').write(d)
        except OSError as e:
            if k == 8: raise
            print(nombre, e); time.sleep(4)
    return json.load(open(f))

EJE = []
for k, p in enumerate(OSM):
    a, b = OSM[max(0, k - 1)], OSM[min(len(OSM) - 1, k + 1)]; l = math.dist(a, b)
    EJE.append((round(p[0] - (b[1] - a[1]) / l * CORRE[k], 2), round(p[1] + (b[0] - a[0]) / l * CORRE[k], 2)))
AD = [0]
for a, b in zip(EJE, EJE[1:]): AD.append(AD[-1] + math.dist(a, b))

def st(x, y):
    best = None; n = len(EJE)
    for k in range(1, n):
        a, b = EJE[k - 1], EJE[k]; sx, sy = b[0] - a[0], b[1] - a[1]; l = math.hypot(sx, sy); t = ((x - a[0]) * sx + (y - a[1]) * sy) / l / l
        if k > 1: t = max(0, t)
        if k < n - 1: t = min(1, t)
        dx, dy = x - a[0] - sx * t, y - a[1] - sy * t; d = math.hypot(dx, dy)
        if best is None or d < best[0]: best = (d, AD[k - 1] + l * t, (sx * dy - sy * dx) / l)
    return best[1], best[2]

def igac(capa):
    a, b = ll(2760, 2830), ll(3080, 4220)
    q = dict(geometry='%f,%f,%f,%f' % (a + b), geometryType='esriGeometryEnvelope', inSR=4326, outSR=4326, spatialRel='esriSpatialRelIntersects', outFields='*', returnZ='true', geometryPrecision=8, f='json')
    return [[xy(p[0], p[1]) + (p[2],) for p in R] for f in baja('igac%d.json' % capa, IGAC % (capa, urllib.parse.urlencode(q)))['features'] for R in f['geometry'].get('rings', f['geometry'].get('paths', []))]

F = []
for R in igac(13):
    for p, q in zip(R, R[1:]):
        a, b, l = st(*p[:2]), st(*q[:2]), math.dist(p[:2], q[:2])
        if l < .8 or abs(a[0] - b[0]) / l < .8 or a[1] * b[1] <= 0 or max(abs(a[1]), abs(b[1])) > 14: continue
        if a[0] > b[0]: a, b, p, q = b, a, q, p
        F.append((1 if a[1] > 0 else -1, round(a[0], 1), round(b[0], 1), round(p[2], 1), round(q[2], 1), abs(a[1] + b[1]) / 2))
# si dos bordes se tapan, manda el más cercano a la calle
F = [f for f in F if not any(g is not f and g[0] == f[0] and g[5] < f[5] - 1 and min(f[2], g[2]) - max(f[1], g[1]) > .7 * (f[2] - f[1]) for g in F)]
F.sort(key=lambda f: (-f[0], f[1]))
C = {c: round(s, 1) for c, s in zip(CARRERAS, AD) if c}
sal = os.path.join(RAIZ, 'src', 'gfx', 'calle19data.js')
with open(sal, 'w') as o:
    o.write('/* Calle 19 de Pereira: eje (OpenStreetMap, corrido al centro entre fachadas), cruces con las carreras y cotas de cubierta de los frentes\n   (Construccion_R del IGAC, 1:1.000). Lo escribe tools/calle19.py: no se edita a mano. s en metros desde la carrera 13. */\nexport const C19D = {\n')
    o.write('  eje: ' + json.dumps(EJE).replace('(', '[').replace(')', ']') + ',\n  cruces: ' + json.dumps(C) + ',\n  /* [costado (1 occidente, -1 oriente), s0, s1, cota en s0, cota en s1] */\n  frentes: [\n')
    for i in range(0, len(F), 8): o.write('    ' + ', '.join(json.dumps(list(f[:5])).replace(' ', '') for f in F[i:i + 8]) + ',\n')
    o.write('  ],\n};\n')
print(len(F), 'frentes', C, 'largo', round(AD[-1], 1))
