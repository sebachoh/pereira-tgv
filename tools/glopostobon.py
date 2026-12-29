"""Glorieta de Postobón (Dosquebradas), en la avenida del Ferrocarril, con el puente Industriales encima: escribe
src/gfx/glopostobondata.js.

  python3 tools/glopostobon.py [carpeta de caché]

Ejes: el origen es el centro del anillo; s corre a lo largo de la avenida hacia el nororiente (Santa Rosa) y o crece hacia la izquierda, el
occidente (Campestre A). Postobón queda al suroriente (o negativo).

  · Medido en la foto aérea de Esri (nivel 19), girada a estos ejes: SEC, la sección de la avenida cada 10 a 40 m; PISO, el contorno de lo
    pavimentado en la glorieta; las juntas del puente; los postes, por su sombra; y PERFIL, la altura del tablero, por el ancho de la suya.
    Esta última es la medida menos segura (± 0,7 m): se ancla en el gálibo de 4,50 m del anillo (maxheight de OpenStreetMap).
  · De OpenStreetMap: el centro y el radio del anillo, el nombre del puente y las plantas de las casas vecinas.
  · Del IGAC 1:1.000 (capas Via y Limite_Via): cotas del suelo a cada costado. Solo se anotan: su cartografía es anterior al puente."""
import json, math, os, statistics, sys, tempfile, time, urllib.parse, urllib.request
KX, KY = 110923.05495029295, 110574
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cache = sys.argv[1] if len(sys.argv) > 1 else os.path.join(tempfile.gettempdir(), 'cache-glopostobon')
os.makedirs(cache, exist_ok=True)
IGAC = 'https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer/%d/query?%s'
xy = lambda lon, lat: ((lon + 75.66) * KX + 6720, (lat - 4.84) * KY + 6360)
ANILLO = [653798924, 677116573, 678286882, 678286883, 678286884, 817335318, 1586545506, 1586545528, 1586545529]
PUENTE = [931620123, 931620127]
# plantas que se levantan a mano (identificador de OpenStreetMap)
CASAS = {'cda': 1551162677, 'pan': 1553056717, 'pan2': 1553332517, 'lisa': 1553332518}

# desvíos medidos en la foto: s; andén occidental (borde de fuera e interior de la calzada lateral); eje de la calzada occidental de la
# avenida y de la oriental; calzada lateral del oriente (borde interior y de fuera). None: lo ocupa la glorieta
SEC = [
    [-232, 11.5, 3.6, -2.4, -11.2, -15.3, -19.3], [-222, 14.4, 6.3, .4, -8.9, -14.6, -19], [-205, 18.2, 9.4, 2.7, -6.25, -12.6, -18.4],
    [-190, 19.2, 11.9, 3.8, -4.8, -11.5, -17.6], [-174, 18.6, 11.3, 4.6, -4, -10, -17], [-160, 17.6, 10.2, 4.9, -3.3, -8.9, -16.6],
    [-142, 17.5, 10.8, 5.6, -2.75, -8, -15.8], [-126, 17.6, 11.5, 6.6, -2.1, -7.8, -15], [-110, 18, 12.4, 7.6, -1.6, -7.5, -14.3],
    [-95, 18.7, 12.9, 8, -1, -7, -13.7], [-80, 19.5, 13.2, 8.3, -.4, -6.4, -13.3], [-64, 20.6, 13.5, 8.7, .25, -5.8, -13],
    [-50, 21.4, 13.6, 8.8, .3, -5.6, -12.7], [-39, 22.6, 13.6, 8.8, .3, -5.6, -12.6], [-33, 22.6, 13.6, 8.7, 0, -5.7, -12.7], [-27, None, None, 8.6, -.2, -5.8, -12.7],
    [-23.6, None, None, 8.55, -.35, None, None], [-7.5, None, None, 8.1, -.7, None, None], [8.6, None, None, 7.4, -1.35, None, None], [24.6, None, None, 6.65, -1.95, None, None],
    [33, 20.5, 13.3, 6.4, -2.3, -11.2, -18.2], [40.7, 19.8, 12.8, 6.1, -2.6, -11.2, -18.1], [50, 19.3, 12.5, 5.6, -2.9, -11.2, -18], [57, 19.2, 12.3, 5.5, -3.25, -11, -17.8],
    [72.5, 19.1, 12.2, 5.3, -3.7, -10.7, -17.4], [90, 19.4, 12.3, 5.25, -3.9, -10.3, -16.9], [105, 20, 12.5, 5.7, -3.5, -9.9, -16.5], [120, 20.8, 12.9, 6.25, -2.9, -9.4, -16.2],
    [137, 21.6, 13.5, 6.6, -2.25, -8.8, -15.8], [152, 22.1, 14.1, 6.9, -1.9, -8.3, -15.4], [169, 22.6, 14.7, 7.3, -1.6, -7.9, -15], [187, 22.8, 15.2, 7.7, -1.25, -7.3, -14.8],
    [208, 22.7, 15.6, 8.1, -.8, -6.6, -14.6], [222, 21.5, 14.9, 8.7, -.4, -6.1, -14.1]]
# altura del tablero sobre el suelo, por la sombra que echa al occidente
PERFIL = [[-176, 0], [-150, .75], [-125, 1.8], [-100, 3], [-75, 4.35], [-50, 5.65], [-35, 6.35], [-20, 6.8], [0, 7], [20, 6.8], [35, 6.3], [50, 5.55], [75, 3.95], [100, 2.35], [125, 1.05], [145, .3], [160, 0]]
JUNTAS = [-49.7, 51]
# lo pavimentado de la glorieta (antihorario) y las dos narices de tierra bajo el puente
PISO = [[-27, -12.7], [-24, -14], [-20, -17.8], [-14, -21.5], [-9.5, -24.5], [-8, -28], [-7.4, -34], [-6.2, -42], [3.6, -42], [5.3, -34], [5.5, -28], [7, -25.6], [11, -24], [17, -20.4], [23, -18.6], [33, -18.2],
        [33, -11.2], [24, -10.6], [23.4, -6], [23.2, 0], [23.4, 8], [25, 12.6], [33, 13.3], [33, 20.5], [30.6, 22.4], [29.6, 26], [31, 33], [34.4, 42], [12, 42], [8.6, 34], [5, 29], [0, 26], [-6, 24.6], [-12, 23.9], [-19, 23.2], [-27, 22.6], [-33, 22.6],
        [-33, 13.6], [-25, 12.8], [-23.4, 8], [-23.2, 0], [-23.4, -4], [-27, -5.8]]
MEDIANA26 = [[17.6, 25.2], [19.8, 24.8], [21.6, 26.6], [26, 42], [20.6, 42], [17.6, 33]]
# postes de concreto del andén oriental, por la sombra que cruza la calzada
POSTES = [[-245, -21.5], [-222, -21], [-184, -19.5], [-144, -18], [-104, -16.6], [-64, -15.6], [65, -20], [101, -19], [137, -18.4], [171, -17.6], [206, -17]]
ARBOLES = [[-217, -21.6], [-207, -22], [-180, -20.5], [-160, -19.3], [-152, -19.6], [-131, -19.6], [-121, -18.4], [-112, -18.6], [-99, -17.8], [-93, -18.2], [-81, -17.8], [-52.5, -17.2], [-44.6, -17.6],
           [91, -24], [98, -25], [114, -25], [158, -19], [180, -19.5], [189, -22], [119, 23.6], [135.6, 23.8]]

def baja(nombre, url):
    f = os.path.join(cache, nombre)
    for k in range(9):
        if os.path.exists(f): break
        try:
            d = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'map-demo/1.0'}), timeout=100).read()
            if b'"error"' in d[:40]: raise OSError(d[:120])
            open(f, 'wb').write(d)
        except OSError as e:
            if k == 8: raise
            print(nombre, e); time.sleep(4)
    return json.load(open(f))

N, V = {}, {}
for k, c in enumerate([(-75.6830, 4.8295, -75.6800, 4.8320), (-75.6830, 4.8320, -75.6800, 4.8340), (-75.6800, 4.8295, -75.6785, 4.8340)]):
    for e in baja('osm%d.json' % k, 'https://api.openstreetmap.org/api/0.6/map.json?bbox=%f,%f,%f,%f' % c)['elements']:
        if e['type'] == 'node': N[e['id']] = xy(e['lon'], e['lat'])
        elif e['type'] == 'way': V[e['id']] = e
geo = lambda i: [N[n] for n in V[i]['nodes'] if n in N]
A = [p for i in ANILLO for p in geo(i)]
x0, x1, y0, y1 = min(p[0] for p in A), max(p[0] for p in A), min(p[1] for p in A), max(p[1] for p in A)
C = (round((x0 + x1) / 2, 1), round((y0 + y1) / 2, 1)); RAD = round((x1 - x0 + y1 - y0) / 4, 1)
P = geo(PUENTE[0]); L = math.dist(P[0], P[-1]); U = ((P[-1][0] - P[0][0]) / L, (P[-1][1] - P[0][1]) / L)
C0, U0 = (4443, 5451), (.6192, .7852)        # los ejes con que se midió la foto; el eje del puente en OpenStreetMap da lo mismo
print('anillo: centro', C, 'radio', RAD, '· rumbo del puente', [round(u, 4) for u in U], V[PUENTE[0]]['tags'].get('description'))
assert math.dist(C, C0) < 1.5 and abs(U[0] - U0[0]) < .02
so = lambda p: ((p[0] - C0[0]) * U0[0] + (p[1] - C0[1]) * U0[1], -(p[0] - C0[0]) * U0[1] + (p[1] - C0[1]) * U0[0])
casas = {k: [[round(v, 1) for v in so(p)] for p in geo(i)[:-1]] for k, i in CASAS.items()}

cotas = {}
for capa in (8, 9):
    q = dict(geometry='-75.6824,4.8294,-75.6786,4.8339', geometryType='esriGeometryEnvelope', inSR=4326, outSR=4326, spatialRel='esriSpatialRelIntersects', outFields='OBJECTID', returnZ='true', geometryPrecision=8, f='json')
    for f in baja('igac%d.json' % capa, IGAC % (capa, urllib.parse.urlencode(q)))['features']:
        for R in f['geometry']['paths']:
            for p in R:
                s, o = so(xy(p[0], p[1]))
                if len(p) > 2 and p[2] and -240 < s < 230 and 8 < abs(o) < 27: cotas.setdefault((round(s / 40) * 40, 1 if o > 0 else -1), []).append(p[2])
print('IGAC, cota mediana del suelo por tramos de 40 m (occidente, oriente):')
for s in range(-240, 241, 40): print('  s = %4d' % s, *('%7.1f' % statistics.median(cotas[(s, k)]) if (s, k) in cotas else '      –' for k in (1, -1)))

js = lambda v: json.dumps(v, separators=(',', ':'))
with open(os.path.join(RAIZ, 'src/gfx/glopostobondata.js'), 'w') as f:
    f.write('/* Generado por tools/glopostobon.py: no editar a mano. Glorieta de Postobón y puente Industriales (Dosquebradas).\n   Ejes: s a lo largo de la avenida del Ferrocarril hacia el nororiente, o hacia el occidente; origen en el centro del anillo.\n   Foto aérea de Esri (medidas), © colaboradores de OpenStreetMap (anillo y plantas). */\n')
    f.write('export const GPD = {\n  c: %s, u: %s, r: %s,\n' % (js(C0), js(U0), RAD))
    for k, v in (('sec', SEC), ('perfil', PERFIL), ('juntas', JUNTAS), ('piso', PISO), ('mediana', MEDIANA26), ('postes', POSTES), ('arboles', ARBOLES), ('casas', casas)): f.write('  %s: %s,\n' % (k, js(v)))
    f.write('};\n')
