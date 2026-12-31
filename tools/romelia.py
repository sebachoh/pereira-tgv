"""La Romelia (Dosquebradas): relieve, vías, edificios, muros y cercas para src/gfx/romeliadata.js.

Entradas:
  · carpeta con capa8, 9, 10, 11, 12, 13, 14 y 15 .json de la cartografía 1:1.000 del IGAC (carto1000pereiradosquebradaslavirginia),
    bajadas con tools/igac_dl.py cambiando BBOX a -75.659459,4.850853,-75.651886,4.860258
  · uno o más .json de Overpass (out body) con vías y edificios del sector
  · opcional: una foto aérea del recuadro 6880..7480 x 7640..8500, de la que solo se saca el color medio de cada cubierta

Uso: python3 tools/romelia.py carpeta_igac osm1.json [osm2.json …] [--foto foto.jpg]      (necesita numpy, scipy y shapely)
"""
import sys, os, json, math, base64
import numpy as np
from scipy.interpolate import LinearNDInterpolator
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
from shapely.geometry import Polygon, LineString, Point
from shapely.strtree import STRtree
A = sys.argv[1:]; FOTO = None
if '--foto' in A: i = A.index('--foto'); FOTO = A[i + 1]; del A[i:i + 2]
IG = A[0]; KX, KY = 110923.05495029295, 110574
xy = lambda lon, lat: ((lon + 75.66) * KX + 6720, (lat - 4.84) * KY + 6360)
def capa(k):
    for g in json.load(open(f'{IG}/capa{k}.json')):
        G = g['geometry']
        for r in G.get('paths') or G.get('rings') or []: yield g['attributes'], [(*xy(p[0], p[1]), p[2] if len(p) > 2 else 0) for p in r]
N, Wy = {}, {}
for f in A[1:]:
    for e in json.load(open(f))['elements']:
        if e['type'] == 'node': N[e['id']] = e
        elif e['type'] == 'way': Wy[e['id']] = e
P = lambda i: [xy(N[n]['lon'], N[n]['lat']) for n in Wy[i]['nodes'] if n in N]
def une(*ids):
    o = []
    for i in ids: q = P(i); o += q[1:] if o and math.dist(o[-1], q[0]) < .1 else q
    return o
def suave(p, paso=3, k=2):
    """Redondea la línea (Chaikin) y la reparte cada `paso` metros."""
    for _ in range(k): p = [p[0]] + [q for a, b in zip(p, p[1:]) for q in ((a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25), (a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75))] + [p[-1]]
    l = LineString(p); n = max(1, round(l.length / paso)); return [l.interpolate(i / n, normalized=True).coords[0] for i in range(n + 1)]
TAB = LineString([(7034, 7843), (7060, 7829)])   # el tablero del paso elevado
# ───────── vías del trébol: eje, media calzada ─────────
VIAS = {
    'variante': (suave([(6872, 7821), (6896, 7834.5), (6917, 7843.5), (6938, 7852), (6952, 7857), (6970, 7860.3), (6985, 7861), (7003, 7857), (7018, 7851), (7045, 7836.6), (7072.5, 7822), (7087, 7815.5)]), 3.7),
    'lazoSE': (suave([(7060, 7828.5), (7072.5, 7821)] + P(533898757)[1:]), 3.1),
    'lazoNE': (suave(P(533898763)), 3.0), 'lazoNO': (suave(P(533898767)), 3.0), 'lazoSO': (suave(P(533898769)), 3.0),
    'orejaN': (suave(P(533898759)), 3.2), 'orejaS': (suave(P(533898773)), 3.0),
    'salN': (suave([(7299, 8261.5)] + P(908401990) + P(995738406)[1:] + P(533898765)[1:]), 3.65), 'entN': (suave(P(685089033) + P(995738410)[1:3]), 3.65),
    'glorieta': (suave(P(533898785) + P(533898784)[1:] + P(1053095122)[1:] + P(533898781)[1:]), 3.9),
    'este': (suave([p for p in P(939228503) if p[0] < 7545]), 3.6), 'norte': (suave([p for p in P(519133619) if p[0] < 7530 and p[1] < 8551]), 3.6),
}
SB = P(995738410) + P(533898764)[1:] + P(1586572460)[1:] + P(1586572459)[1:] + P(1056932903)[1:] + P(533898792)[1:]
NB = P(531864889) + P(1056932904)[1:] + P(1586572275)[1:] + P(1586572276)[1:] + P(939228504)[1:] + P(995738420)[1:] + P(995738421)[1:] + P(1586572684)[1:] + P(519133597)[1:] + P(995738415)[1:] + P(908401990)[1:] + P(995738406)[1:]
SB = SB[::-1]                                     # los dos de sur a norte
ls, ln = LineString(SB), LineString(NB); EJE = []
for q in suave(SB, 5): r = ln.interpolate(ln.project(Point(q))); EJE.append(((q[0] + r.x) / 2, (q[1] + r.y) / 2))
EJE = suave(EJE, 5, 1); EL = LineString(EJE)
def marco(s):
    a, b = EL.interpolate(max(0, s - 4)), EL.interpolate(min(EL.length, s + 4)); l = math.hypot(b.x - a.x, b.y - a.y); p = EL.interpolate(s); return p.x, p.y, (b.x - a.x) / l, (b.y - a.y) / l
def so(x, y):
    s = EL.project(Point(x, y)); p = marco(s); return s, -(x - p[0]) * p[3] + (y - p[1]) * p[2]
# ───────── el relieve: cotas de vías, drenajes, zonas duras y cercas, sin lo que va en alto ─────────
bajo = []; PEAT = [LineString(P(i)) for i in (519149471, 519149472, 519149473)]
CAJA = (6780, 7560, 7620, 8600)
BR = [r for k in (8, 9, 14, 12, 15) for a, r in capa(k)]
C = np.array([p for r in BR for p in r if p[2] > 1300 and CAJA[0] < p[0] < CAJA[2] and CAJA[1] < p[1] < CAJA[3]])
tr = cKDTree(C[:, :2]); vale = np.ones(len(C), bool)
for i, (x, y, z) in enumerate(C):
    q = Point(x, y)
    if q.distance(TAB) < 9 and z > 1493: vale[i] = False                      # el tablero
    if min(l.distance(q) for l in PEAT) < 3:                                   # las pasarelas: su cota no es la del suelo
        v = tr.query_ball_point((x, y), 9); m = np.percentile(C[v, 2], 8)
        if z > m + .7: vale[i] = False
C = C[vale]
v = cKDTree(C[:, :2]).query(C[:, :2], k=9)[1]; C = C[np.abs(C[:, 2] - np.median(C[v, 2], 1)) < 3.2]   # agujas
X0, Y0, PASO, NX, NY = 6800, 7600, 3, 254, 327
gx, gy = np.meshgrid(X0 + PASO * np.arange(NX), Y0 + PASO * np.arange(NY))
lin = LinearNDInterpolator(C[:, :2], C[:, 2]); G = lin(gx, gy)
if np.isnan(G).any(): t = cKDTree(C[:, :2]); m = np.isnan(G); G[m] = C[t.query(np.c_[gx[m], gy[m]])[1], 2]
SU = gaussian_filter(G, 1.6)
# las cotas de cada vía, de sus dos bordes; la calzada se graba plana en el relieve
borde = np.array([p for a, r in capa(9) for p in LineString(r).segmentize(2).coords if p[2] > 1300]); tb = cKDTree(borde[:, :2])
def rasante(q):
    """cota de la avenida junto a un punto (borde bajo: el alto es de la ladera)"""
    s, o = so(*q); x, y, ux, uy = marco(s); c = [borde[j, 2] for j in tb.query_ball_point((x, y), 13) if abs(so(*borde[j, :2])[0] - s) < 9]; return float(np.percentile(c, 30)) if c else np.nan
VS = {}
for k, (p, hw) in VIAS.items():
    z = []
    for q in p:
        i = [j for j in tb.query_ball_point(q, hw + 2.5)]; en = Point(q).distance(TAB) < 14
        i = [j for j in i if not (en and borde[j, 2] < 1494)]; z.append(rasante(q) if k in ('entN', 'salN') and so(*q)[0] < 740 else np.median(borde[i, 2]) if i else np.nan)
    z = np.array(z); ok = ~np.isnan(z); s = np.arange(len(z)); z = np.interp(s, s[ok], z[ok]); m = 'wrap' if k == 'glorieta' else 'edge'; e = np.pad(z[:-1] if m == 'wrap' else z, 5, mode=m); z2 = np.array([np.median(e[j:j + 11]) for j in range(len(z))])
    if m == 'wrap': z2 = np.r_[z2[:-1], z2[0]]
    e = np.pad(z2[:-1], (9, 10), mode='wrap') if m == 'wrap' else np.pad(z2, 9, mode='reflect', reflect_type='odd'); h = np.hanning(15); z = np.convolve(e, h / h.sum(), 'same')[9:-9]; VS[k] = [(round(a[0], 1), round(a[1], 1), round(float(c), 2)) for a, c in zip(p, z)]
G = SU.copy(); PESO = np.zeros_like(G); SUMA = np.zeros_like(G); pts = np.c_[gx.ravel(), gy.ravel()]
DM = np.full(G.shape, 99.)
for k, (p, hw) in VIAS.items():
    L = np.array(VS[k]); D = []
    for a, b in zip(L, L[1:]):
        m = max(1, int(math.dist(a[:2], b[:2]) / .75)); D += [a + (b - a) * i / m for i in range(m)]
    D = np.array(D); D = D[[Point(q[:2]).distance(TAB) > 1.2 for q in D]]; d, i = cKDTree(D[:, :2]).query(pts); d = np.maximum(0, d - hw).reshape(G.shape); z = D[i, 2].reshape(G.shape)
    w = np.where(d < 14, np.exp(-(d / 1.6) ** 2) + 1e-6, 0); PESO += w; SUMA += w * z; DM = np.minimum(DM, d)
zr = np.where(PESO > 0, SUMA / np.maximum(PESO, 1e-9), 0); t = np.clip((DM - 1.8) / 4.5, 0, 1); t = t * t * (3 - 2 * t); G = np.where(PESO > 0, zr * (1 - t) + SU * t, SU)
# la avenida: cotas de sus bordes, repartidas a lo ancho
AV = []
for s in np.arange(0, EL.length + .1, 5):
    x, y, ux, uy = marco(s); f = []
    for g in (1, -1):
        c = [(so(*borde[j, :2]), borde[j, 2]) for j in tb.query_ball_point((x, y), 17)]; c = [(abs(o), z) for (q, o), z in c if abs(q - s) < 5 and o * g > 6 and z < SU[int((y - Y0) / PASO), int((x - X0) / PASO)] + 2.2]
        f.append((min(a for a, b in c), float(np.median([b for a, b in c]))) if c else (np.nan, np.nan))
    AV.append((s, f[0][0], f[1][0], f[0][1], f[1][1]))
AV = np.array(AV)
def llena(v, k=5, med=5):
    ok = ~np.isnan(v); i = np.arange(len(v)); v = np.interp(i, i[ok], v[ok]); e = np.pad(v, med, mode='edge'); v = np.array([np.median(e[j:j + 2 * med + 1]) for j in range(len(v))]); e = np.pad(v, k, mode='edge'); h = np.hanning(2 * k + 1); return np.convolve(e, h / h.sum(), 'same')[k:-k]
KI, KD, ZI, ZD = [llena(AV[:, j]) for j in (1, 2, 3, 4)]
near = np.abs(DM) * 0 + 99.; Z2 = np.zeros_like(G); et = cKDTree(np.array([marco(s)[:2] for s in AV[:, 0]]))
dd, ii = et.query(pts); dd = dd.reshape(G.shape); ii = ii.reshape(G.shape)
for j, i in np.argwhere(dd < 34):
    x, y = gx[j, i], gy[j, i]; s, o = so(x, y)
    if s > 722: continue
    q = s / 5; k = min(int(q), len(KI) - 2); f = q - k; ki, kd, zi, zd = [a[k] * (1 - f) + a[k + 1] * f for a in (KI, KD, ZI, ZD)]
    z = zd + (zi - zd) * min(1, max(0, (o + kd) / (ki + kd))); d = max(0, o - ki if o > 0 else -o - kd); t = min(1, max(0, (d - 3.2) / 9)); t = t * t * (3 - 2 * t)
    if DM[j, i] < 5 and G[j, i] > z + .4 and Point(x, y).distance(TAB) > 9: continue   # el lazo que ya va subiendo
    G[j, i] = z * (1 - t) + G[j, i] * t
# ───────── edificios: plantas de OSM (casa por casa) y del IGAC donde OSM no tiene; alturas del IGAC ─────────
CT = [(a, r) for a, r in capa(13) if len(r) > 3]; cv = np.array([p for a, r in CT for p in LineString(r).segmentize(1.5).coords]); tc = cKDTree(cv[:, :2])
def suelo(x, y):
    fx, fy = (x - X0) / PASO, (y - Y0) / PASO; i, j = min(max(int(fx), 0), NX - 2), min(max(int(fy), 0), NY - 2); u, w = fx - i, fy - j; return (G[j, i] * (1 - u) + G[j, i + 1] * u) * (1 - w) + (G[j + 1, i] * (1 - u) + G[j + 1, i + 1] * u) * w
def limpia(p):
    q = Polygon([a[:2] for a in p]).buffer(0)
    if q.geom_type != 'Polygon': q = max(q.geoms, key=lambda g: g.area)
    q = q.simplify(.45); c = list(q.exterior.coords)[:-1]; return c if q.exterior.is_ccw else c[::-1]
ED = []; ZONA = Polygon([(6920, 7900), (7060, 7965), (7090, 7930), (7105, 7893), (7180, 7850), (7300, 7830), (7420, 7960), (7400, 8180), (7345, 8330), (7332, 8395), (7256, 8412), (7200, 8405), (7150, 8330), (7135, 8300), (7085, 8290), (7030, 8260), (7030, 8080), (6920, 8000)])
osm = [(i, Polygon(P(i)).buffer(0)) for i, w in Wy.items() if 'building' in w.get('tags', {}) and len(w['nodes']) > 3]; osm = [(i, p) for i, p in osm if p.area > 5 and ZONA.contains(p.centroid)]
hechos = STRtree([p for i, p in osm])
for i, p in osm: ED.append((p, 'o'))
for a, r in CT:
    p = Polygon(r).buffer(0)
    if p.area < 5 or not ZONA.contains(p.centroid): continue
    cub = sum(p.intersection(osm[j][1]).area for j in hechos.query(p))
    if cub < .25 * p.area: ED.append((p, 'i'))
foto = None
if FOTO: from PIL import Image; foto = np.asarray(Image.open(FOTO).convert('RGB')).astype(float); FE = foto.shape[1] / 600
SAL = []; VL = [LineString(p) for p in [EJE] + [P(i) for i, w in Wy.items() if w.get('tags', {}).get('highway') in ('residential', 'service', 'footway', 'living_street', 'steps', 'pedestrian') and any(6900 < q[0] < 7450 and 7800 < q[1] < 8450 for q in P(i))]]
polis = [p for p, _ in ED]; arb = STRtree(polis)
for n, (p, f) in enumerate(ED):
    c = limpia(p.exterior.coords); q = Polygon(c); cen = q.representative_point(); z0 = [suelo(*a) for a in c]; ids = [j for a in c for j in tc.query_ball_point(a, 2.2)]
    if not ids: ids = tc.query_ball_point((cen.x, cen.y), math.sqrt(q.area) * .8)
    h = float(np.median(cv[ids, 2])) - np.mean(z0) if ids else 4.
    ex = ''
    for a, b in zip(c, c[1:] + c[:1]):
        l = math.dist(a, b); nx, ny = (b[1] - a[1]) / (l or 1), -(b[0] - a[0]) / (l or 1); libre = 0
        for t in (.25, .5, .75):
            m = (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); w = Point(m[0] + nx * 1.3, m[1] + ny * 1.3); libre += not any(k != n and polis[k].contains(w) for k in arb.query(w))
        if libre < 2: ex += 'm'; continue
        m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); ray = LineString([(m[0] + nx * .3, m[1] + ny * .3), (m[0] + nx * 16, m[1] + ny * 16)]); da = min([ray.intersection(v).distance(Point(m)) for v in VL if v.intersects(ray)] or [99]); tap = min([polis[k].distance(Point(m)) for k in arb.query(ray) if k != n and polis[k].intersects(ray)] or [99]); ex += 'f' if da < 16 and tap > da - 1.5 and l > 2 else 'e'
    col = 0
    if foto is not None:
        ma = []; b = q.buffer(-.8); b = b if not b.is_empty else q
        for _x in np.arange(q.bounds[0], q.bounds[2], .6):
            for _y in np.arange(q.bounds[1], q.bounds[3], .6):
                if b.contains(Point(_x, _y)): u, w = int((_x - 6880) * FE), int((8500 - _y) * FE); ma += [foto[w, u]] if 0 <= u < foto.shape[1] and 0 <= w < foto.shape[0] else []
        if ma: m = np.median(np.array(ma), 0); col = (int(m[0]) << 16) + (int(m[1]) << 8) + int(m[2])
    SAL.append([[round(v, 1) for a in c for v in a], round(float(np.mean(z0)), 1), round(h, 1), ex, col])
# ───────── muros y cercas ─────────
def dentro(r): return any(ZONA.contains(Point(p[:2])) for p in r)
MU = [[round(v, 1) for q in LineString([p[:2] for p in r]).simplify(.4).coords for v in q] for a, r in capa(11) if dentro(r) and LineString([p[:2] for p in r]).length > 4 and all(LineString([p[:2] for p in r]).distance(l) > 2.6 or LineString([p[:2] for p in r]).length > 200 for l in PEAT)]
CE = [[round(v, 1) for q in LineString([p[:2] for p in r]).simplify(.4).coords for v in q] for a, r in capa(10) if dentro(r) and LineString([p[:2] for p in r]).length > 4]
ZD = [[round(v, 1) for q in limpia([p[:2] for p in r]) for v in q] for a, r in capa(14) if dentro(r) and len(r) > 3 and Polygon([p[:2] for p in r]).area > 20]
# ───────── salida ─────────
q = np.round((G - 1470) * 20).astype(int); d = np.diff(q.ravel(), prepend=0); by = bytearray()
for v in d:
    v = (int(v) << 1) ^ (int(v) >> 63)
    while v > 127: by.append(v & 127 | 128); v >>= 7
    by.append(v)
J = lambda o: json.dumps(o, separators=(',', ':'), ensure_ascii=False)
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'romeliadata.js')
with open(out, 'w') as f:
    f.write('/* La Romelia: lo escribe tools/romelia.py. Vías y casas: © colaboradores de OpenStreetMap (ODbL). Relieve, alturas, muros, cercas y demás plantas:\n   cartografía 1:1.000 del IGAC (CC BY-SA 4.0). Color de cubiertas: media de una foto aérea. Sistema del juego: x este, y norte, z cota. */\nexport const ROD = {\n')
    f.write(f'  rel: {{ x0: {X0}, y0: {Y0}, paso: {PASO}, nx: {NX}, ny: {NY}, base: 1470, d: "{base64.b64encode(bytes(by)).decode()}" }},\n')
    f.write('  /* eje de la avenida cada 5 m, de sur a norte; seccion: media calzada al noroccidente y al suroriente */\n  eje: ' + J([[round(a, 2) for a in marco(s)[:2]] for s in AV[:, 0]]) + ',\n  sec: ' + J([[round(float(a), 1), round(float(b), 1)] for a, b in zip(KI, KD)]) + ',\n')
    f.write('  sb: ' + J([[round(float(so(*p)[1]), 1) for p in [ls.interpolate(ls.project(Point(marco(s)[:2]))).coords[0]]][0] for s in AV[:, 0]]) + ',\n  nb: ' + J([[round(float(so(*p)[1]), 1) for p in [ln.interpolate(ln.project(Point(marco(s)[:2]))).coords[0]]][0] for s in AV[:, 0]]) + ',\n')
    f.write('  /* [eje con cota, media calzada] */\n  vias: {' + ',\n    '.join(f'{k}: [{J(VS[k])}, {VIAS[k][1]}]' for k in VIAS) + '},\n')
    f.write('  /* planta, cota del suelo, altura, lados (f calle, e despejado, m medianero), color de la cubierta */\n  ed: [' + ',\n    '.join(J(e) for e in SAL) + '],\n')
    f.write('  muros: ' + J(MU) + ',\n  cercas: ' + J(CE) + ',\n  duras: ' + J(ZD) + ' };\n')
print(len(SAL), 'edificios', len(MU), 'muros', len(CE), 'cercas', len(ZD), 'zonas duras; eje', round(EL.length), 'm;', os.path.getsize(out), 'bytes')
