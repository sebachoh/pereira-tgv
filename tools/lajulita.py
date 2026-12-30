"""La Julita (Pereira): el tramo sur de la avenida Juan B. Gutiérrez, por donde se entra al barrio y a la UTP, la conexión vial
Álamos–Pinares que le pasa por debajo, la glorieta de la calle 9 y las construcciones del barrio. Escribe src/gfx/lajulitadata.js en
metros del juego.
· OpenStreetMap (© colaboradores, ODbL): ejes de las dos vías.
· IGAC 1:1.000: perfil de la avenida (capas 8 y 9), plantas y cota de cubierta (13), muros (11), cercas (10), zonas duras (14) y piscinas (17).
· Foto aérea de Esri: de qué color es cada cubierta (teja, blanca o gris). Solo se lee para clasificar; no se guarda.
uso: python3 -I tools/lajulita.py carpeta   (con ig8, ig9, ig10, ig11, ig13, ig14 e ig17 .json del IGAC, aerea.jpg y base.json)
     sin los .json, los baja; base.json son las plantas que el mapa ya trae: [{P: [[x, y]…]}]"""
import sys, os, json, math, re, statistics, urllib.request, urllib.parse
from PIL import Image
KX, KY = 110923.05495029295, 110574
C = sys.argv[1]
B = 'https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer'
AV = [(3771.8, 2098.4), (3767.4, 2095.8), (3759.8, 2089.8), (3754.3, 2083.2), (3746.4, 2069.0), (3737.3, 2050.1), (3733.9, 2040.3), (3731.7, 2027.1), (3730.1, 2001.3), (3733.4, 1984.4),
      (3740.9, 1946.2), (3748.9, 1907.0), (3751.7, 1893.7), (3755.9, 1873.5), (3769.0, 1788.0), (3773.3, 1746.2)]
CX = [(3806.6, 2078.6), (3804.2, 2062.4), (3803.1, 2031.1), (3800.5, 2020.6), (3795.9, 2012.8), (3783.4, 2002.8), (3770.7, 1998.2), (3755.0, 1998.2), (3707.0, 2001.4), (3695.9, 2000.9), (3681.3, 1998.7),
      (3666.3, 1993.7), (3582.4, 1950.5), (3567.6, 1944.7), (3543.6, 1938.4), (3521.6, 1938.0)]
CAJA = (3560, 1690, 4240, 2260)                # lo que cubre aerea.jpg, a 2,4 píxeles por metro
X = lambda lo: (lo + 75.66) * KX + 6720
Y = lambda la: (la - 4.84) * KY + 6360

def igac(n):
    f = os.path.join(C, 'ig%d.json' % n)
    if not os.path.exists(f):
        ll = lambda x, y: ((x - 6720) / KX - 75.66, (y - 6360) / KY + 4.84)
        a, b, out, off = ll(*CAJA[:2]), ll(*CAJA[2:]), [], 0
        while True:
            q = dict(geometry='%f,%f,%f,%f' % (a + b), geometryType='esriGeometryEnvelope', inSR=4326, outSR=4326, spatialRel='esriSpatialRelIntersects', outFields='*', returnZ='true', geometryPrecision=8, f='json', resultOffset=off, resultRecordCount=300)
            d = json.loads(urllib.request.urlopen(urllib.request.Request(B + '/%d/query?' % n + urllib.parse.urlencode(q), headers={'User-Agent': 'map-demo/1.0'}), timeout=90).read())
            fs = d.get('features', []); out += fs; off += len(fs)
            if not d.get('exceededTransferLimit') or not fs: break
        json.dump(out, open(f, 'w'))
    for e in json.load(open(f)):
        g = e['geometry']
        yield e['attributes'], [[(X(p[0]), Y(p[1]), p[2] if len(p) > 2 else 0) for p in r] for r in (g.get('rings') or g.get('paths') or [])]

area = lambda P: abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(P, P[1:] + P[:1]))) / 2
def dentro(x, y, P):
    c = False
    for (x0, y0, *_), (x1, y1, *_) in zip(P, P[1:] + P[:1]):
        if (y0 > y) != (y1 > y) and x < (x1 - x0) * (y - y0) / (y1 - y0) + x0: c = not c
    return c
def simple(P, e):                              # Douglas-Peucker
    if len(P) < 3: return P
    a, b = P[0], P[-1]; L = math.hypot(b[0] - a[0], b[1] - a[1]); k, m = 0, 0
    for i in range(1, len(P) - 1):
        p = P[i]; d = abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / L if L > 1e-6 else math.hypot(p[0] - a[0], p[1] - a[1])
        if d > m: m, k = d, i
    return [a, b] if m <= e else simple(P[:k + 1], e)[:-1] + simple(P[k:], e)
anillo = lambda r, e=.35: simple(r if math.dist(r[0][:2], r[-1][:2]) < .05 else r + [r[0]], e)[:-1]
red = lambda P: [[round(p[0], 1), round(p[1], 1)] for p in P]
def cota(r):
    z = [p[2] + (1000 if 300 < p[2] < 700 else 0) for p in r if p[2] > 300]     # unas pocas cotas del IGAC perdieron el millar
    return round(statistics.median(z), 1) if z else 0
def abscisa(x, y, E):
    b, acc = (1e9, 0), 0
    for a, c in zip(E, E[1:]):
        dx, dy = c[0] - a[0], c[1] - a[1]; l = math.hypot(dx, dy); t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l / l))
        b = min(b, (math.hypot(a[0] + dx * t - x, a[1] + dy * t - y), acc + l * t)); acc += l
    return b

foto = Image.open(os.path.join(C, 'aerea.jpg')).convert('RGB')
def techo(P):
    s, n = [0, 0, 0], 0
    x0, x1 = min(p[0] for p in P), max(p[0] for p in P); y0, y1 = min(p[1] for p in P), max(p[1] for p in P); y = y0
    while y < y1:
        x = x0
        while x < x1:
            if dentro(x, y, P):
                u, v = int((x - CAJA[0]) * 2.4), int((CAJA[3] - y) * 2.4)
                if 0 <= u < foto.width and 0 <= v < foto.height: c = foto.getpixel((u, v)); s = [a + b for a, b in zip(s, c)]; n += 1
            x += 1
        y += 1
    if not n: return 'g'
    r, g, b = [v / n for v in s]
    return 't' if r > b * 1.18 and r > g * 1.08 else 'b' if (r + g + b) / 3 > 165 else 'g'

# el perfil de la avenida: mediana de las cotas del borde de la calzada cada 15 m
Z = {}
for n in (8, 9):
    for _, R in igac(n):
        for r in R:
            for p in r:
                d, s = abscisa(p[0], p[1], AV)
                if d < 6.5 and p[2] > 1300 and s > 0: Z.setdefault(int(s // 15), []).append(p[2])
perfil = [[k * 15 + 7.5, round(statistics.median(v), 2)] for k, v in sorted(Z.items()) if len(v) > 1]

base = [e['P'] for e in json.load(open(os.path.join(C, 'base.json'))) if len(e['P']) < 60 and area(e['P']) < 1600]
j = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'juanbdata.js')).read()
juan = [[[float(a), float(b)] for a, b in re.findall(r'\[(-?[\d.]+),\s*(-?[\d.]+)\]', m)] for m in re.findall(r'\[(\[\[-?[\d.]+,.*?\]\]),', j[j.index('edif'):])]
cen = lambda P: (sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P))
zona = lambda x, y: x > 3850 and y > (1870 if x < 3885 else 1790) and y < 2235
F = []
for a, R in igac(13):
    if not R: continue
    P = anillo(R[0]); A = area(P); c = cen(P)
    if A < 14 or not zona(*c): continue
    F.append((a['CTipo'] != 2, -A, a['OBJECTID'], cota(R[0]), P, [anillo(h) for h in R[1:] if area(h) > 12]))
F.sort(key=lambda e: e[:3]); edif = []; quita = 0
for t1, A, i, z, P, H in F:
    c = cen(P)
    if any(dentro(*c, Q) for Q in juan + base) or any(dentro(*c, q['_']) for q in edif): quita += 1; continue
    if t1 and -A < 100: continue
    edif.append({'_': P, 'id': i, 'z': z, 't': techo(P), 'P': red(P), 'H': [red(h) for h in H]})
lin = lambda n, L: [red(simple(r, .3)) for _, R in igac(n) for r in R if zona(*cen(r)) and sum(math.dist(a[:2], b[:2]) for a, b in zip(r, r[1:])) > L]
duras = [[a['ZDTipo'], red(anillo(R[0], .3))] for a, R in igac(14) if R and zona(*cen(R[0])) and a['ZDTipo'] in (1, 3) and area(R[0]) > 12]
pisc = [red(anillo(R[0], .25)) for _, R in igac(17) if R and zona(*cen(R[0]))]
fila = lambda v: json.dumps(v, separators=(',', ':'), ensure_ascii=False)
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'lajulitadata.js'), 'w') as f:
    f.write('/* La Julita y su avenida, en metros del mapa del juego: ejes de OpenStreetMap (© colaboradores, ODbL) y cartografía 1:1.000 del IGAC.\n   Lo escribe tools/lajulita.py: no se edita a mano.\n   edif: [número del IGAC, cota de cubierta (0: sin dato), cubierta (t teja, b blanca, g gris), planta, patios] */\nexport const LJ = {\n')
    f.write('  av: %s,\n  cx: %s,\n  perfil: %s,\n' % (fila(AV), fila(CX), fila(perfil)))
    f.write('  edif: [\n' + ',\n'.join('    ' + fila([e['id'], e['z'], e['t'], e['P'], e['H']]) for e in edif) + '],\n')
    f.write('  muros: %s,\n  cercas: %s,\n  duras: %s,\n  piscinas: %s\n};\n' % (fila(lin(11, 3)), fila(lin(10, 6)), fila(duras), fila(pisc)))
print(len(edif), 'edificios;', quita, 'repetidos;', len(duras), 'zonas duras;', len(pisc), 'piscinas'); print(perfil)
