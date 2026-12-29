"""Carrera 4 de Pereira, de la calle 13 a la 24: escribe src/gfx/carrera4data.js.

  python3 -I tools/carrera4.py [carpeta de caché]

Baja las construcciones con cota del IGAC 1:1.000 (capa 13; el servicio es lento y a veces contesta 503: se reintenta) y escribe:
  · eje: el eje de la calle, de la calle 13 (s = 0) a la 24, que es el sentido en que se circula. Sale del trazado de OpenStreetMap corrido
    al centro entre fachadas (CORRE: la mitad de la diferencia entre los dos paramentos, promediada en cada esquina);
  · cruces: dónde corta cada calle a ese eje (m);
  · frentes: los bordes de construcción que miran a la calle, con la cota de su cubierta: [costado, s0, s1, z0, z1]. El costado es 1 al sur
    y -1 al norte. Al IGAC le faltan las manzanas del sur entre las calles 13 y 16 y la del norte entre la 15 y la 16;
  · coliseo: la planta del Coliseo Menor, con la cota de su cubierta de antes de la reforma de 2023.
Coordenadas del juego (metros)."""
import json, math, os, sys, tempfile, time, urllib.parse, urllib.request
KX, KY = 110923.05495029295, 110574
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cache = sys.argv[1] if len(sys.argv) > 1 else os.path.join(tempfile.gettempdir(), 'cache-carrera4')
os.makedirs(cache, exist_ok=True)
IGAC = 'https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer/13/query?%s'
xy = lambda lon, lat: ((lon + 75.66) * KX + 6720, (lat - 4.84) * KY + 6360)
ll = lambda x, y: ((x - 6720) / KX - 75.66, (y - 6360) / KY + 4.84)

# el trazado de OpenStreetMap: sus nudos con las calles 13 a 24
OSM = [(3519.4, 3777.7), (3423.4, 3787.7), (3333.7, 3799.1), (3240.1, 3809.6), (3148.4, 3818.4), (3051, 3828.3), (2957.5, 3839.8), (2866.3, 3852.1), (2772.2, 3862.9), (2678.8, 3873.5), (2586, 3883.9), (2489.5, 3892.6)]
CALLES = ['13', '14', '15', '16', '17', '18', '19', '20', '21', '22', '23', '24']
CORRE = [-.2, -.2, 0, -.4, -1.2, -1.8, -1.3, -.2, -.1, -.3, -1.1, -.5]   # hacia el sur (negativo: hacia el norte)
RECUADROS = [(2480, 3830, 2860, 3920), (2850, 3790, 3260, 3930), (3235, 3730, 3530, 3850)]
COLISEO = 21168


def baja(k, caja):
    f = os.path.join(cache, 'igac13_%d.json' % k)
    q = dict(geometry='%f,%f,%f,%f' % (ll(*caja[:2]) + ll(*caja[2:])), geometryType='esriGeometryEnvelope', inSR=4326, outSR=4326, spatialRel='esriSpatialRelIntersects', outFields='OBJECTID', returnZ='true', geometryPrecision=8, f='json')
    for i in range(9):
        if os.path.exists(f): break
        try:
            d = urllib.request.urlopen(urllib.request.Request(IGAC % urllib.parse.urlencode(q), headers={'User-Agent': 'map-demo/1.0'}), timeout=90).read()
            if b'"error"' in d[:60]: raise OSError(d[:120])
            open(f, 'wb').write(d)
        except OSError as e:
            if i == 8: raise
            print('recuadro', k, e); time.sleep(4)
    return json.load(open(f))['features']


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


E = {}
for k, c in enumerate(RECUADROS):
    for f in baja(k, c): E[f['attributes']['OBJECTID']] = [[xy(p[0], p[1]) + (p[2],) for p in R] for R in f['geometry']['rings']]
F = []
for RR in E.values():
    for R in RR:
        for p, q in zip(R, R[1:]):
            a, b, l = st(*p[:2]), st(*q[:2]), math.dist(p[:2], q[:2])
            if l < .8 or abs(a[0] - b[0]) / l < .8 or a[1] * b[1] <= 0 or max(abs(a[1]), abs(b[1])) > 14: continue
            if a[0] > b[0]: a, b, p, q = b, a, q, p
            if b[0] < 0 or a[0] > AD[-1]: continue
            F.append((1 if a[1] > 0 else -1, round(a[0], 1), round(b[0], 1), round(p[2], 1), round(q[2], 1), abs(a[1] + b[1]) / 2))
# si dos bordes se tapan, manda el más cercano a la calle
F = [f for f in F if not any(g is not f and g[0] == f[0] and g[5] < f[5] - 1 and min(f[2], g[2]) - max(f[1], g[1]) > .7 * (f[2] - f[1]) for g in F)]
F.sort(key=lambda f: (-f[0], f[1]))
C = {c: round(s, 1) for c, s in zip(CALLES, AD)}
R = E[COLISEO][0]
# las cuatro esquinas de la nave: las dos de la carrera 4 y las dos del fondo
esq = lambda x, y: min(R, key=lambda p: math.dist(p[:2], (x, y)))
COL = [[round(v, 1) for v in esq(*p)] for p in ((2917, 3850), (2953, 3846), (2958, 3891), (2922, 3895))]
with open(os.path.join(RAIZ, 'src', 'gfx', 'carrera4data.js'), 'w') as o:
    o.write('/* Carrera 4 de Pereira: eje (OpenStreetMap, corrido al centro entre fachadas), cruces con las calles, cotas de cubierta de los frentes y planta\n   del Coliseo Menor (Construccion_R del IGAC, 1:1.000). Lo escribe tools/carrera4.py: no se edita a mano. s en metros desde la calle 13. */\nexport const C4D = {\n')
    o.write('  eje: ' + json.dumps(EJE).replace('(', '[').replace(')', ']') + ',\n  cruces: ' + json.dumps(C) + ',\n  /* esquinas [x, y, cota de cubierta en 2021]: suroeste, sureste, noreste, noroeste */\n  coliseo: ' + json.dumps(COL) + ',\n  /* [costado (1 sur, -1 norte), s0, s1, cota en s0, cota en s1] */\n  frentes: [\n')
    for i in range(0, len(F), 8): o.write('    ' + ', '.join(json.dumps(list(f[:5])).replace(' ', '') for f in F[i:i + 8]) + ',\n')
    o.write('  ],\n};\n')
print(len(F), 'frentes', C, 'largo', round(AD[-1], 1), COL)
