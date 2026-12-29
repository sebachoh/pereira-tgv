#!/usr/bin/env python3
"""«El Ferro» (La Ferro): el corredor de murales de la carrera 11 en Nacederos, junto al aeropuerto Matecaña. Escribe src/gfx/elferrodata.js.

  python3 tools/elferro.py [carpeta de caché]

  · Cartografía 1:1.000 del IGAC (capas Via, Limite_Via, Construccion_R y Zona_Dura): bordes de la calzada con su cota (de ellos salen el eje,
    el ancho y el perfil), las cotas de la ladera, las plantas de las manzanas con la cota de su cubierta, las escaleras y la cancha.
  · Foto aérea de Esri (nivel 19): el color de cada cubierta y las copas grandes. Al oriente de x = -1400 la tapa una nube: ahí el color se sortea.
  · Las manzanas del mapa vienen de una sola pieza; se parten en casas de 5 a 7,5 m de frente (estimado) perpendiculares a la calle.
Ejes: s corre por la carrera desde la vía del aeropuerto (oriente) hacia el occidente; o crece hacia la izquierda, el sur."""
import base64, io, json, math, os, random, re, struct, sys, tempfile, time, urllib.parse, urllib.request
KX, KY = 110923.05495029295, 110574.0
X = lambda lon: (lon + 75.66) * KX + 6720
Y = lambda lat: (lat - 4.84) * KY + 6360
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cache = sys.argv[1] if len(sys.argv) > 1 else os.path.join(tempfile.gettempdir(), 'cache-elferro')
os.makedirs(cache, exist_ok=True)
IGAC = 'https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer/%d/query?'
CAJA = (-2020, 3660, -1130, 4000)

def pide(url, t=100):
    for k in range(9):
        try: return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'map-demo/1.0'}), timeout=t).read()
        except OSError as e: print(url[:70], e); time.sleep(4)
    raise SystemExit('no responde: ' + url)
def capa(n):
    f = os.path.join(cache, 'capa%d.json' % n)
    if not os.path.exists(f):
        b = ((CAJA[0] - 6720) / KX - 75.66, (CAJA[1] - 6360) / KY + 4.84, (CAJA[2] - 6720) / KX - 75.66, (CAJA[3] - 6360) / KY + 4.84); F, off = [], 0
        while True:
            r = json.loads(pide(IGAC % n + urllib.parse.urlencode(dict(geometry='%f,%f,%f,%f' % b, geometryType='esriGeometryEnvelope', inSR=4326, outSR=4326, spatialRel='esriSpatialRelIntersects', outFields='*', returnZ='true', geometryPrecision=7, orderByFields='OBJECTID', resultOffset=off, resultRecordCount=500, f='json'))))
            if 'error' in r: print('capa', n, r['error'].get('code')); time.sleep(4); continue
            F += r.get('features', [])
            if len(r.get('features', [])) < 500: break
            off += 500
        json.dump(F, open(f, 'w'))
    return [[(X(p[0]), Y(p[1]), p[2] if len(p) > 2 and p[2] else None) for p in r] for q in json.load(open(f)) for r in (q['geometry'].get('rings') or q['geometry'].get('paths') or [])]

# ── el eje: OpenStreetMap (vías 800864394, 800864392, 535119841, 535111639, 512352006 y 512167338), centrado entre los bordes del IGAC
OSM = [(-1264, 3713), (-1274, 3715), (-1299, 3717), (-1348, 3723), (-1379, 3727), (-1405, 3732), (-1435, 3741), (-1458, 3751), (-1483, 3765), (-1511, 3784), (-1544, 3804), (-1564, 3817), (-1600, 3842), (-1622, 3855), (-1648, 3865), (-1666, 3869), (-1705, 3874), (-1775, 3885), (-1824, 3891), (-1844, 3894), (-1870, 3898), (-1899, 3900)]
def muestra(P, paso):
    L = [0]
    for a, b in zip(P, P[1:]): L.append(L[-1] + math.dist(a[:2], b[:2]))
    n = max(1, round(L[-1] / paso)); out = []; k = 0
    for i in range(n + 1):
        s = L[-1] * i / n
        while k < len(P) - 2 and L[k + 1] < s: k += 1
        t = (s - L[k]) / (L[k + 1] - L[k] or 1); out.append(tuple(P[k][j] + (P[k + 1][j] - P[k][j]) * t for j in range(len(P[0]))))
    return out
def tang(P, i):
    a, b = P[max(0, i - 1)], P[min(len(P) - 1, i + 1)]; l = math.dist(a[:2], b[:2]) or 1; return (b[0] - a[0]) / l, (b[1] - a[1]) / l
def corta(p, d, a, b):   # el rayo p + t·d corta el segmento a-b: t y fracción
    ex, ey = b[0] - a[0], b[1] - a[1]; den = d[0] * ey - d[1] * ex
    if abs(den) < 1e-9: return None
    t = ((a[0] - p[0]) * ey - (a[1] - p[1]) * ex) / den; u = ((a[0] - p[0]) * d[1] - (a[1] - p[1]) * d[0]) / den
    return (t, u) if 0 <= u <= 1 else None
BOR = [r for r in capa(9)]
P = muestra(OSM, 4); C = []
for i, p in enumerate(P):
    t = tang(P, i); n = (-t[1], t[0]); best = {1: None, -1: None}
    for r in BOR:
        for a, b in zip(r, r[1:]):
            q = corta(p, n, a, b)
            if q and abs(q[0]) < 7 and a[2] and b[2]:
                sg = 1 if q[0] > 0 else -1
                if best[sg] is None or abs(q[0]) < abs(best[sg][0]): best[sg] = (q[0], a[2] + (b[2] - a[2]) * q[1])
    C.append((p, n, best[1], best[-1]))
def relleno(v):   # huecos por interpolación
    k = [i for i, x in enumerate(v) if x is not None]
    return [v[i] if v[i] is not None else (lambda a, b: v[a] if a == b else v[a] + (v[b] - v[a]) * (i - a) / (b - a))(max([j for j in k if j < i] or [k[0]]), min([j for j in k if j > i] or [k[-1]])) if k[0] < i < k[-1] else v[k[0]] if i < k[0] else v[k[-1]] for i in range(len(v))]
def suave(v, m):
    for _ in range(m): v = [v[0]] + [(a + 2 * b + c) / 4 for a, b, c in zip(v, v[1:], v[2:])] + [v[-1]]
    return v
ok = [bool(c[2] and c[3] and 3.6 < c[2][0] - c[3][0] < 9) for c in C]
des = suave(relleno([(c[2][0] + c[3][0]) / 2 if o else None for c, o in zip(C, ok)]), 3)
anc = suave(relleno([c[2][0] - c[3][0] if o else None for c, o in zip(C, ok)]), 3)
cz = [(c[2][1] + c[3][1]) / 2 if o else None for c, o in zip(C, ok)]
for i in range(len(cz)):   # en el arranque el IGAC no cierra los dos bordes: cotas del borde norte y del sendero del sur
    if cz[i] is None and i * 4 < 60: cz[i] = 1333.8 - .7 * i * 4 / 60
cot = suave(relleno(cz), 6)
# la calzada se rehízo después de esa cartografía: dos carriles hasta el parque (Street View, marzo de 2024)
anc = [max(w, 6.4 - 1.6 * max(0, min(1, (i * 4 - 92) / 24))) for i, w in enumerate(anc)]
EJE = [(p[0] + n[0] * d, p[1] + n[1] * d, w, z) for (p, n, _, _), d, w, z in zip(C, des, anc, cot)]
EJE = muestra(EJE, 4); S = [0]
for a, b in zip(EJE, EJE[1:]): S.append(S[-1] + math.dist(a[:2], b[:2]))
print('eje %.0f m, %d de %d secciones con los dos bordes; ancho %.1f a %.1f; cota %.1f a %.1f' % (S[-1], sum(ok), len(ok), min(anc), max(anc), min(cot), max(cot)))
def en(s):
    s = max(0, min(S[-1], s)); k = min(len(S) - 2, int(s / S[-1] * (len(S) - 1)))
    while k > 0 and S[k] > s: k -= 1
    while k < len(S) - 2 and S[k + 1] < s: k += 1
    f = (s - S[k]) / (S[k + 1] - S[k]); a, b = EJE[k], EJE[k + 1]; t0, t1 = tang(EJE, k), tang(EJE, k + 1); tx, ty = t0[0] + (t1[0] - t0[0]) * f, t0[1] + (t1[1] - t0[1]) * f; l = math.hypot(tx, ty)
    return [a[j] + (b[j] - a[j]) * f for j in range(4)] + [tx / l, ty / l]
def aSO(x, y):   # s, o de un punto (o > 0: izquierda, el sur)
    m = None
    for k in range(len(EJE) - 1):
        a, b = EJE[k], EJE[k + 1]; dx, dy = b[0] - a[0], b[1] - a[1]; L2 = dx * dx + dy * dy; t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2)); d = math.hypot(x - a[0] - dx * t, y - a[1] - dy * t)
        if m is None or d < m[0]: m = (d, S[k] + (S[k + 1] - S[k]) * t, dx * (y - a[1]) - dy * (x - a[0]))
    return m[1], math.copysign(m[0], m[2])

# ── foto aérea
from PIL import Image
FX0, FY0, FX1, FY1, ZZ = -1920, 3680, -1240, 3960, 19; NN = 2 ** ZZ * 256
def px(x, y): lo, la = (x - 6720) / KX - 75.66, (y - 6360) / KY + 4.84; return (lo + 180) / 360 * NN, (1 - math.asinh(math.tan(math.radians(la))) / math.pi) / 2 * NN
fa = os.path.join(cache, 'foto.png'); A, B = px(FX0, FY1), px(FX1, FY0)
if not os.path.exists(fa):
    im = Image.new('RGB', (int(B[0] - A[0]), int(B[1] - A[1])))
    for i in range(int(A[0] // 256), int(B[0] // 256) + 1):
        for j in range(int(A[1] // 256), int(B[1] // 256) + 1):
            im.paste(Image.open(io.BytesIO(pide('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/%d/%d/%d' % (ZZ, j, i), 30))).convert('RGB'), (int(i * 256 - A[0]), int(j * 256 - A[1])))
    im.save(fa)
FO = Image.open(fa).convert('RGB'); FP = FO.load()
def color(x, y):
    q = px(x, y); i, j = int(q[0] - A[0]), int(q[1] - A[1]); return FP[i, j] if 0 <= i < FO.size[0] and 0 <= j < FO.size[1] else None
def techo(pts, rnd):   # 0 fibrocemento gris, 1 zinc blanco, 2 zinc oxidado, 3 teja o lámina roja, 4 azul, 5 gris oscuro
    c = [q for q in (color(*p) for p in pts) if q]
    if not c or pts[0][0] > -1400: return rnd.choice([0, 0, 0, 5, 2, 2, 1, 3])
    r, g, b = (sorted(v[k] for v in c)[len(c) // 2] for k in range(3))
    if b > r + 28 and b > g + 10: return 4
    if r > g + 55: return 3
    if min(r, g, b) > 165: return 1
    if r > g + 14: return 2
    return 5 if r < 78 else 0

# ── casas: rayos perpendiculares a la calle sobre las plantas del IGAC
rnd = random.Random(1163); CO = []
for r in capa(13):
    if len(r) > 3:
        zs = sorted(p[2] for p in r if p[2] and 1150 < p[2] < 1500)
        if zs: CO.append((r, zs[len(zs) // 2]))
def tramos(P, s, sg):   # intervalos |o| dentro de la planta, en la sección s
    e = en(s); n = (-e[5] * sg, e[4] * sg); T = sorted(q[0] for a, b in zip(P, P[1:]) for q in [corta(e, n, a, b)] if q)
    return [(a, b) for a, b in zip(T[::2], T[1::2]) if a > 0 and b - a > 1.2]
CASAS, USADAS = [], 0
for P0, zt in CO:
    so = [aSO(p[0], p[1]) for p in P0]; near = min(abs(o) for s, o in so); cx, cy = sum(p[0] for p in P0) / len(P0), sum(p[1] for p in P0) / len(P0)
    s0, s1 = min(s for s, o in so), max(s for s, o in so); sg = 1 if sum(o for s, o in so) > 0 else -1
    if near > 6.5 or s1 < 14 or s0 > S[-1] - 6 or s1 - s0 < 3: continue
    n0 = len(CASAS); s = max(s0, 14); s1 = min(s1, S[-1] - 4)
    while s < s1 - 2.2:
        w = 5 + rnd.random() * 2.5
        if s1 - s - w < 3: w = s1 - s
        T = [tramos(P0, s + w * f, sg) for f in (.2, .5, .8)]
        if T[1]:
            for a, b in T[1]:
                fr = [t for U in (T[0], T[2]) for t in U if min(b, t[1]) - max(a, t[0]) > 1.5]; o0 = max([a] + [t[0] for t in fr if abs(t[0] - a) < 2.5]) if fr else a; o1 = min([b] + [t[1] for t in fr if abs(t[1] - b) < 5])
                if o0 > 34: continue
                k = 0
                while o1 - o0 > 2.4:   # la del frente y las de atrás, en fondos de 9 a 14 m
                    f = min(o1 - o0, 9 + rnd.random() * 5)
                    if o1 - o0 - f < 4: f = min(o1 - o0, 17)
                    e = en(s + w / 2); q = [(e[0] - e[5] * sg * o + e[4] * d, e[1] + e[4] * sg * o + e[5] * d) for o in (o0 + f * .3, o0 + f * .5, o0 + f * .7) for d in (-1, 0, 1)]
                    CASAS.append([round(s, 1), round(s + w, 1), round(sg * o0, 1), round(sg * (o0 + f), 1), round(zt - e[3], 1), techo(q, rnd)]); o0 += f
        s += w
    if len(CASAS) > n0: USADAS += 1
# las casas que el IGAC dibuja al sur entre s = 296 y 330 ya no están: en la foto aérea y en Street View hay talud
CASAS = [c for c in CASAS if not (c[2] > 0 and 296 < (c[0] + c[1]) / 2 < 330)]
print('manzanas', USADAS, 'casas', len(CASAS), 'con frente', sum(1 for c in CASAS if abs(c[2]) < 7))

# ── suelo: malla de 2,5 m con las cotas del IGAC (diferencia con el perfil de la calle, ponderada por distancia)
GX0, GY0, PS = -1930, 3680, 2.5; NX, NY = 257, 109
PT = []
for n in (8, 9, 14):
    for r in capa(n):
        for a, b in zip(r, r[1:]):
            if not (a[2] and b[2]) or not (1240 < a[2] < 1420) or not (1240 < b[2] < 1420) or abs(a[2] - b[2]) > 15: continue
            m = max(1, int(math.dist(a[:2], b[:2]) / 2.5))
            for k in range(m): PT.append(tuple(a[j] + (b[j] - a[j]) * k / m for j in range(3)))
for e in EJE: PT += [(e[0], e[1], e[3])] * 2
IX = {}
for p in PT: IX.setdefault((int(p[0] // 5), int(p[1] // 5)), []).append(p)
IX = {k: (sum(p[0] for p in v) / len(v), sum(p[1] for p in v) / len(v), sum(p[2] for p in v) / len(v)) for k, v in IX.items()}
H, G = [], []
for j in range(NY):
    for i in range(NX):
        x, y = GX0 + i * PS, GY0 + j * PS; c = (int(x // 5), int(y // 5)); V = []
        for R in (4, 9):
            V = [IX[k] for a in range(-R, R + 1) for b in range(-R, R + 1) for k in [(c[0] + a, c[1] + b)] if k in IX]
            if len(V) >= 8: break
        s = w = 0; dm = 1e9
        for p in V: d2 = (p[0] - x) ** 2 + (p[1] - y) ** 2; q = 1 / (d2 + 1.5) ** 1.5; s += q * p[2]; w += q; dm = min(dm, d2)
        H.append(s / w if w else 0); G.append(1 if math.sqrt(dm) < 22 else 0)
b64 = base64.b64encode(struct.pack('<%dH' % len(H), *(int(round((h - 1200) * 100)) if g else 0 for h, g in zip(H, G)))).decode()
# ── escaleras y senderos con cota (capa Via) que tocan la carrera, y la cancha (Zona_Dura)
def linea(a, b):   # el tramo de una línea de la capa Via entre los puntos más cercanos a a y b
    best = None
    for r in capa(8):
        r = [p for p in r if p[2]]
        if len(r) < 2: continue
        i, j = (min(range(len(r)), key=lambda k: math.dist(r[k][:2], q)) for q in (a, b)); d = math.dist(r[i][:2], a) + math.dist(r[j][:2], b)
        if i != j and (best is None or d < best[0]): best = (d, r[i:j + 1] if i < j else r[j:i + 1][::-1])
    return [round(v, 1) for p in best[1] for v in p]
SEN = [linea((-1452, 3750), (-1468, 3799)), linea((-1484, 3763), (-1502, 3731))]   # la bajada a la ladera y la subida a la plataforma del aeropuerto
CAN = [r for r in capa(14) if len(r) == 12 and abs(r[0][0] + 1339.9) < 1 and abs(r[0][1] - 3700.1) < 1]
f1 = lambda v: re.sub(r'\.0(?=[,\]])', '', json.dumps(v, separators=(',', ':')))
open(os.path.join(RAIZ, 'src/gfx/elferrodata.js'), 'w').write('''/* Generado por tools/elferro.py: la carrera 11 de Nacederos (La Ferro). IGAC 1:1.000, OpenStreetMap (ODbL) y foto aérea de Esri. */
export const FERRO_DATA = {
  /* eje cada 4 m: x, y, ancho de calzada, cota */
  eje: %s,
  /* s0, s1, o0, o1 (o > 0: sur), alto de la cubierta sobre la calle, clase de cubierta */
  casas: %s,
  /* escaleras y senderos: x, y, z… */
  sendas: %s,
  cancha: %s,
  x0: %d, y0: %d, paso: %s, nx: %d, ny: %d,
  /* cotas en centímetros sobre 1 200 m (0: sin dato) */
  H: "%s"
};
''' % (f1([[round(e[0], 1), round(e[1], 1), round(e[2], 1), round(e[3], 2)] for e in EJE]), f1(CASAS), f1(SEN), f1([[round(p[0], 1), round(p[1], 1)] for r in CAN for p in r[:-1]]), GX0, GY0, PS, NX, NY, b64))
# control
if '--control' in sys.argv:
    from PIL import ImageDraw
    im = FO.resize((FO.size[0] * 2, FO.size[1] * 2)); d = ImageDraw.Draw(im); q = lambda x, y: tuple((a - b) * 2 for a, b in zip(px(x, y), A))
    def so2(s, o): e = en(s); return e[0] - e[5] * o, e[1] + e[4] * o
    TC = ['#ccc', '#fff', '#b64', '#f22', '#44f', '#666']
    for c in CASAS: R = [q(*so2(s, o)) for s, o in ((c[0], c[2]), (c[1], c[2]), (c[1], c[3]), (c[0], c[3]))]; d.line(R + R[:1], fill=TC[c[5]], width=2); d.text(R[0], '%.0f' % c[4], fill='yellow')
    d.line([q(e[0], e[1]) for e in EJE], fill='cyan')
    for r in SEN: d.line([q(r[k], r[k + 1]) for k in range(0, len(r), 3)], fill='lime')
    for s in range(0, int(S[-1]), 50): p = q(*so2(s, 0)); d.text(p, str(s), fill='red')
    im.save(os.path.join(cache, 'control.png'))
print('sendas', len(SEN), 'cancha', len(CAN))
