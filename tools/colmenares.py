"""Unidad Residencial Colmenares (transversal 21 n.º 26-62, Dosquebradas): escribe src/gfx/colmenaresdata.js.

  python3 tools/colmenares.py [carpeta de caché]

Baja las construcciones, zonas duras y vías con cota del IGAC 1:1.000 (el servicio es lento y a veces contesta 503: se reintenta) y las
plantas de las casas de OpenStreetMap, y escribe, en metros del mapa del juego:
  · hileras: el rectángulo de cada hilera (esquina, dirección, largo y fondo), cuántas casas da a cada lado y la cota de su cubierta;
  · casas: el número de OpenStreetMap de cada planta, para que milan.js no las levante también;
  · duras: parqueaderos y cancha · kiosco y portería · muro: el borde del jardín, calcado de la foto aérea de Esri.
Todo va corrido (+3,0; -1,25) m respecto al IGAC: 2 m son lo que OpenStreetMap, el marco del juego, se separa aquí de la cartografía, y
el otro metro deja sitio al andén, porque la transversal 21 del juego corre unos 3 m al oriente de la de verdad."""
import json, math, os, sys, tempfile, time, urllib.parse, urllib.request
KX, KY = 110923.05495029295, 110574
DX, DY = 3.0, -1.25
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cache = sys.argv[1] if len(sys.argv) > 1 else os.path.join(tempfile.gettempdir(), 'cache-colmenares')
os.makedirs(cache, exist_ok=True)
CAJA = '-75.6746,4.8272,-75.6728,4.8288'
IGAC = 'https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer/%d/query?%s'
xy = lambda lon, lat: ((lon + 75.66) * KX + 6720, (lat - 4.84) * KY + 6360)

def baja(nombre, url):
    f = os.path.join(cache, nombre)
    for k in range(15):
        if os.path.exists(f): break
        try:
            d = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'map-demo/1.0'}), timeout=90).read()
            if b'"error"' in d[:40]: raise OSError(d[:120])
            open(f, 'wb').write(d)
        except OSError as e:
            if k == 14: raise
            print(nombre, e); time.sleep(4)
    return json.load(open(f))
def igac(capa):
    q = dict(geometry=CAJA, geometryType='esriGeometryEnvelope', inSR=4326, outSR=4326, spatialRel='esriSpatialRelIntersects', outFields='*', returnZ='true', geometryPrecision=8, f='json')
    return [[xy(p[0], p[1]) + (p[2],) for p in R] for f in baja('i%d.json' % capa, IGAC % (capa, urllib.parse.urlencode(q)))['features'] for R in f['geometry'].get('rings', f['geometry'].get('paths', []))]
area = lambda P: abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(P, P[1:] + P[:1]))) / 2
centro = lambda P: (sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P))

def rect(P):
    """rectángulo ajustado: esquina de menor u y v, dirección u (hacia el oriente o el norte) y tamaños"""
    m = None
    for a, b in zip(P, P[1:]):
        l = math.dist(a[:2], b[:2])
        if l < 3: continue
        ux, uy = (b[0] - a[0]) / l, (b[1] - a[1]) / l; U = [p[0] * ux + p[1] * uy for p in P]; V = [-p[0] * uy + p[1] * ux for p in P]
        A = (max(U) - min(U)) * (max(V) - min(V))
        if m is None or A < m[0]: m = (A, ux, uy, min(U), max(U), min(V), max(V))
    A, ux, uy, u0, u1, v0, v1 = m
    if u1 - u0 < v1 - v0: ux, uy, u0, u1, v0, v1 = -uy, ux, v0, v1, -u1, -u0
    if (ux if abs(ux) > abs(uy) else uy) < 0: ux, uy, u0, u1, v0, v1 = -ux, -uy, -u1, -u0, -v1, -v0
    return dict(o=(u0 * ux - v0 * uy, u0 * uy + v0 * ux), d=(ux, uy), L=u1 - u0, W=v1 - v0)

C = igac(13); VIAS = [p for R in igac(8) + igac(9) for p in R]
FIL = sorted((R for R in C if area(R) > 400 and 5130 < centro(R)[0] < 5230 and 5010 < centro(R)[1] < 5100), key=lambda R: (centro(R)[0] > 5165, -centro(R)[1]))
E = baja('osm.json', 'https://api.openstreetmap.org/api/0.6/map.json?bbox=-75.6775,4.8255,-75.6715,4.8300')['elements']
N = {e['id']: xy(e['lon'], e['lat']) for e in E if e['type'] == 'node'}
CASAS = {e['id']: [N[n] for n in e['nodes'][:-1]] for e in E if e['type'] == 'way' and 'building' in e.get('tags', {}) and all(n in N for n in e['nodes'])}
r1 = lambda v: round(v, 2); mv = lambda p: [r1(p[0] + DX), r1(p[1] + DY)]
hil, ids = [], []
for R in FIL:
    q = rect(R); lados = [0, 0]
    for i, P in CASAS.items():
        x, y = centro(P); x -= 2.0; y += 1.1; u = (x - q['o'][0]) * q['d'][0] + (y - q['o'][1]) * q['d'][1]; v = -(x - q['o'][0]) * q['d'][1] + (y - q['o'][1]) * q['d'][0]
        if 0 < u < q['L'] and 0 < v < q['W'] and 25 < area(P) < 80: lados[v > q['W'] / 2] += 1; ids.append(i)
    Z = sorted(p[2] for p in R); s = sorted((math.dist(p[:2], c[:2]), p[2]) for p in VIAS for c in R)[:6]
    hil.append(dict(o=mv(q['o']), d=[round(v, 4) for v in q['d']], L=r1(q['L']), W=r1(q['W']), n=lados, alto=r1(Z[len(Z) // 2] - sum(z for _, z in s) / 6)))
    print(hil[-1])
D14 = [R for R in igac(14) if 5125 < centro(R)[0] < 5185 and 4970 < centro(R)[1] < 5100]
cancha = next(R for R in D14 if centro(R)[1] < 4990)
kio = next(R for R in C if 40 < area(R) < 80 and math.dist(centro(R), (5174, 5019)) < 4); por = next(R for R in C if area(R) < 40 and math.dist(centro(R), (5143, 5057)) < 3)
MURO = [(5155.2, 4994.2), (5159, 5001.5), (5164.5, 5007), (5171, 5010.8), (5180, 5013.4), (5190, 5015), (5199.5, 5016.6), (5204.5, 5018.6)]   # calcado de la foto aérea
D = dict(hileras=hil, casas=sorted(set(ids)), cancha=[mv(p) for p in cancha[:-1]], kiosco=mv(centro(kio[:-1])), porteria=mv(centro(por[:-1])), muro=[mv(p) for p in MURO])
with open(os.path.join(RAIZ, 'src', 'gfx', 'colmenaresdata.js'), 'w') as f:
    f.write('/* Lo escribe tools/colmenares.py: no editar a mano. IGAC 1:1.000 (hileras, cotas, zonas duras); © colaboradores de OpenStreetMap (casas); borde del jardín calcado de la foto aérea de Esri */\nexport const COLD = {\n' + ',\n'.join('  %s: %s' % (k, json.dumps(v, separators=(',', ':'))) for k, v in D.items()) + '\n};\n')
print(len(ids), 'casas', D['cancha'], D['kiosco'], D['porteria'])
