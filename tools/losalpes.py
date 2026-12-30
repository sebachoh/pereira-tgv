"""Los Alpes (Pereira): el barrio entre la avenida Circunvalar y la avenida Pinares, calles 13 a 8. Escribe src/gfx/losalpesdata.js en metros
del juego.
· OpenStreetMap (© colaboradores, ODbL): ejes de las calles; los anchos se miden en la foto aérea de Esri.
· IGAC 1:1.000: cotas de sardineles, entradas, cercas y quebrada (capas 8, 9, 10 y 12), con las que se corrige el relieve del juego, y las plantas
  que el mapa del juego no trae (13).
· Mapa del juego (base.json): plantas y alturas de los demás edificios, separados uno por uno.
· Foto aérea: el color de cada cubierta. Solo se lee para clasificar; no se guarda.
Las calles se funden en una sola calzada (con sus esquinas en curva) y de ella salen sardinel, franja verde y andén: así no hay cruces encimados.
uso: python3 -I tools/losalpes.py carpeta   (con osm.xml, ig8 … ig14.json, aerea.jpg [3 píxeles por metro] y base.json {o: edificios, g: relieve cada 10 m})"""
import sys, os, json, math, xml.etree.ElementTree as ET
import numpy as np
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import spsolve
from shapely.geometry import LineString, Polygon, Point, MultiPolygon, box
from shapely.ops import unary_union
from PIL import Image
KX, KY = 110923.05495029295, 110574
C = sys.argv[1]; X = lambda lo: (lo + 75.66) * KX + 6720; Y = lambda la: (la - 4.84) * KY + 6360
CAJA = (3370, 2430, 3930, 2800)
# el barrio: al sur, la línea acordada con pinares.js; al norte, el fondo de la Circunvalar y del Parque La Julia; al oriente, la calle 8
ZONA = Polygon([(3383, 2566), (3395, 2562), (3452, 2530), (3496, 2512), (3542, 2487), (3584, 2473), (3650, 2462), (3736, 2448), (3795, 2436), (3903, 2424), (3908, 2496), (3906, 2600), (3901, 2672), (3882, 2700), (3858, 2722), (3838, 2741), (3806, 2766), (3790, 2777), (3764, 2766), (3738, 2762), (3722, 2766), (3704, 2774), (3690, 2784), (3600, 2784), (3560, 2791), (3398, 2791), (3383, 2748)])
r = ET.parse(os.path.join(C, 'osm.xml')).getroot()
N = {n.get('id'): (X(float(n.get('lon'))), Y(float(n.get('lat')))) for n in r.iter('node')}
V = {w.get('id'): [N[q.get('ref')] for q in w.iter('nd')] for w in r.iter('way')}
# eje: (nombre, vías de OSM, medio ancho, material a asfalto / c concreto)
CALLES = [('cra15', ['76224686'], 3.7, 'a'), ('cra15', ['76225784', '1001624820', '542347072'], 4.1, 'a'), ('cra15', ['76224672', '835949023'], 4.8, 'a'), ('cl11', ['76225022'], 3.5, 'a'), ('cl11n', ['542347073'], 4, 'a'),
  ('cl12', ['523920713'], 3.4, 'c'), ('cl12n', ['375277440'], 3.6, 'a'), ('cl13', ['1002045790'], 3.2, 'c'), ('cl13n', ['76224728'], 4, 'a'), ('cra15o', ['1575106489'], 3.7, 'a'), ('cra15bo', ['523920677'], 3.2, 'a'),
  ('cl11b', ['542347070', '542347071'], 3.7, 'a'), ('cra15b', ['835949025'], 4.3, 'a'), ('cra15b', ['76224611'], 4.3, 'a'), ('cl10b', ['76224815'], 3.4, 'a'), ('cl10', ['835949024', '1453591548'], 3.6, 'a'),
  ('cl8b', ['523926230'], 3.4, 'a'), ('cl8b', ['523926231'], 3.4, 'a'), ('glo', ['523926229'], 3.5, 'a'), ('cl9', ['76225115'], 3.4, 'a'), ('cra16', ['76225507'], 3.5, 'a'), ('cra16', ['817315700'], 3.4, 'a'), ('priv', ['562090771'], 2.7, 'c'),
  ('cl8', ['541943824', '76224931'], 3.9, 'a'), ('cl8n', ['541943834'], 3.3, 'a'), ('cl8n', ['541943836'], 3.3, 'a'), ('cra16b', ['76224790'], 4.3, 'c'), ('rinc', ['542347095', '76224638'], 4.8, 'c'),
  ('cl11s', ['1008966420'], 4, 'c'), ('cl11s', ['1056730169'], 4.6, 'c'), ('cl10s', ['1056730162'], 4, 'c')]
def une(ids):
    P = list(V[ids[0]])
    for i in ids[1:]:
        Q = V[i]
        if P[-1] == Q[0]: P += Q[1:]
        elif P[-1] == Q[-1]: P += Q[::-1][1:]
        elif P[0] == Q[-1]: P = Q[:-1] + P
        else: P = Q[::-1][:-1] + P
    return P
def suave(P, v=4):
    L = LineString(P); n = max(2, int(L.length / 2)); Q = [L.interpolate(k / n, normalized=True).coords[0] for k in range(n + 1)]; cer = math.dist(P[0], P[-1]) < .01
    for _ in range(v): Q = [p if (k in (0, n) and not cer) else tuple((Q[(k - 1) % n if cer else k - 1][i] + 2 * p[i] + Q[(k + 1) % n if cer else k + 1][i]) / 4 for i in (0, 1)) for k, p in enumerate(Q)]
    return Q
ejes = [(n, suave(une(i)), h, m) for n, i, h, m in CALLES]
ISLA = Point(3792.7, 2717.4).buffer(10.2, 32)
buf = lambda L: unary_union([LineString(P).buffer(h, cap_style=2 if n in ('priv',) else 1) for n, P, h, m in L])
esquina = lambda g, q=3.2: g.buffer(q).buffer(-2 * q).buffer(q)                     # redondea las esquinas entrantes
tot = unary_union([buf(ejes), Point(3548, 2519).buffer(9)]).buffer(3.4).buffer(-3.4).difference(ISLA).buffer(0)
circ = LineString(V['375279944'] + V['375279945'][1:] + V['541950713'][1:] + V['541951069'][1:]).buffer(8.2)
VEC = unary_union([Polygon(p).buffer(.6) for p in [[[3445.8, 2531.2], [3448.1, 2537.4], [3444.4, 2538.8], [3437.8, 2518.7], [3447.3, 2515], [3449, 2518.6], [3456.4, 2515.3], [3456, 2514.5], [3458.9, 2513.2], [3467.1, 2529.9], [3452.9, 2535.6], [3450.2, 2529.4]], [[3394.3, 2532.8], [3397.2, 2532], [3396.8, 2530.6], [3408.3, 2527.1], [3414.8, 2548.1], [3400.4, 2552.6]]]])     # edificios del borde que levanta pinares.js (igual que 1036 y 1049, en FUERA)
calz = tot.intersection(ZONA.buffer(6)).difference(circ).difference(VEC)
conc = unary_union([LineString(P).buffer(h + 2.5) for n, P, h, m in ejes if m == 'c']).difference(unary_union([LineString(P).buffer(h) for n, P, h, m in ejes if m == 'a']))

# ───── edificios ─────
D = json.load(open(os.path.join(C, 'base.json'))); B = {o[0]: o for o in D['o']}
IG = {}
for e in json.load(open(os.path.join(C, 'ig13.json'))):
    R = e['geometry']['rings']; z = sorted(p[2] for p in R[0]); IG[e['attributes']['OBJECTID']] = (Polygon([(X(p[0]), Y(p[1])) for p in R[0]]).buffer(0), z[len(z) // 2])
foto = Image.open(os.path.join(C, 'aerea.jpg')).convert('RGB')
def techo(P):
    s = np.zeros(3); n = 0; x0, y0, x1, y1 = P.bounds; y = y0
    while y < y1:
        x = x0
        while x < x1:
            if P.contains(Point(x, y)):
                u, v = int((x - 3370) * 3), int((2800 - y) * 3)
                if 0 <= u < foto.width and 0 <= v < foto.height: s += foto.getpixel((u, v)); n += 1
            x += 1.3
        y += 1.3
    if not n: return 'g'
    a, b, c = s / n; return 't' if a > c * 1.2 and a > b * 1.07 else 'b' if (a + b + c) / 3 > 165 else 'g'
FUERA = {1036, 1049, 1633, 1411, 1634, 1622, 1138, 89138, 1866, 1874}
J = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'losalpes.json')); FI = json.load(J)     # fichas a mano: planta, altura y estilo
usados = set(); edif = []
def pon(P, h, t, f, i):
    P = P.difference(calz.buffer(.9)).difference(VEC).buffer(0)
    if isinstance(P, MultiPolygon): P = max(P.geoms, key=lambda g: g.area)
    P = Polygon(P.exterior).simplify(.25)
    if P.area < 10: return
    if P.exterior.is_ccw is False: P = Polygon(list(P.exterior.coords)[::-1])
    edif.append(dict(i=i, P=P, h=h, t=t, f=f))
for k, f in FI.items():
    ids = f.get('ids', []); usados |= set(ids) | set(f.get('quita', []))
    if 'P' in f: P = Polygon(f['P'])
    elif 'ig' in f: P = IG[f['ig']][0]
    else: P = unary_union([Polygon(B[i][3]).buffer(.35) for i in ids]).buffer(-.35)
    if 'corta' in f: P = P.intersection(Polygon(f['corta']))
    if 'menos' in f: P = P.difference(Polygon(f['menos']))
    if 'retiro' in f: P = P.difference(calz.buffer(f['retiro']))
    if isinstance(P, MultiPolygon): P = max(P.geoms, key=lambda g: g.area)
    pon(P.buffer(0), f['h'], f.get('t') or techo(P), f['e'], k)
hechos = unary_union([e['P'] for e in edif])
for i, o in B.items():
    if i in usados or i in FUERA or o[2]: continue
    P = Polygon(o[3]).buffer(0)
    if P.area < 12 or not ZONA.contains(P.centroid): continue
    if P.intersection(hechos).area > .4 * P.area: continue
    if hechos.intersects(P): P = P.difference(hechos.buffer(.05))
    pon(P, o[1], techo(P), '', str(i))
masa = unary_union([e['P'] for e in edif])

# ───── andenes ─────
interior = calz.buffer(.18).difference(calz)
verde = calz.buffer(1.25).difference(calz.buffer(.18)); ande = calz.buffer(2.85).difference(calz.buffer(1.25))
recorta = lambda g: g.difference(masa.buffer(.05)).difference(circ).intersection(ZONA.buffer(3)).buffer(0)
verde, ande, sard = recorta(verde.difference(ISLA)).union(ISLA.buffer(-.18, 32)), recorta(ande.difference(ISLA)), interior.intersection(ZONA.buffer(5)).difference(circ)

patio = masa.buffer(2.6, join_style=2).difference(masa.buffer(.02)).difference(calz.buffer(2.85)).intersection(ZONA)
base_o = [i for i, o in B.items() if i in usados or ZONA.contains(Polygon(o[3]).buffer(0).centroid) or Polygon(o[3]).buffer(0).intersection(masa).area > .35 * Polygon(o[3]).area]

# ───── relieve: el del juego más la diferencia con las cotas del IGAC, repartida en suave; las calles, a nivel de lado a lado ─────
P0 = 4; nx, ny = (CAJA[2] - CAJA[0]) // P0 + 1, (CAJA[3] - CAJA[1]) // P0 + 1; G = np.array(D['g'])
def gz(x, y):
    u, v = min(55.999, max(0, (x - 3370) / 10)), min(36.999, max(0, (y - 2430) / 10)); a, b = int(u), int(v); u -= a; v -= b
    return (G[b][a] * (1 - u) + G[b][a + 1] * u) * (1 - v) + (G[b + 1][a] * (1 - u) + G[b + 1][a + 1] * u) * v
pts = []
for n, lim, w in ((8, 5, 3), (9, 5, 3), (10, 8, 1), (12, 6, 1)):
    for e in json.load(open(os.path.join(C, 'ig%d.json' % n))):
        for R in e['geometry'].get('paths') or []:
            for p in R:
                x, y = X(p[0]), Y(p[1])
                if CAJA[0] < x < CAJA[2] and CAJA[1] < y < CAJA[3] and abs(p[2] - gz(x, y)) < lim: pts.append((x, y, p[2] - gz(x, y), w))
K = nx * ny; idx = lambda i, j: j * nx + i; I, Jj, Vv = [], [], []
def fila(L, w):
    for a, va in L:
        for b, vb in L: I.append(a); Jj.append(b); Vv.append(va * vb * w)
for j in range(ny):
    for i in range(nx):
        if 0 < i < nx - 1: fila([(idx(i - 1, j), 1), (idx(i, j), -2), (idx(i + 1, j), 1)], 1)
        if 0 < j < ny - 1: fila([(idx(i, j - 1), 1), (idx(i, j), -2), (idx(i, j + 1), 1)], 1)
        fila([(idx(i, j), 1)], .004)
b = np.zeros(K)
for x, y, d, w in pts:
    u, v = (x - CAJA[0]) / P0, (y - CAJA[1]) / P0; i, j = min(nx - 2, int(u)), min(ny - 2, int(v)); u -= i; v -= j
    L = [(idx(i, j), (1 - u) * (1 - v)), (idx(i + 1, j), u * (1 - v)), (idx(i, j + 1), (1 - u) * v), (idx(i + 1, j + 1), u * v)]; fila(L, .25 * w)
    for a, va in L: b[a] += va * d * .25 * w
dz = spsolve(coo_matrix((Vv, (I, Jj)), shape=(K, K)).tocsr(), b).reshape(ny, nx)
def dd(x, y):
    u, v = min(nx - 1.001, max(0, (x - CAJA[0]) / P0)), min(ny - 1.001, max(0, (y - CAJA[1]) / P0)); i, j = int(u), int(v); u -= i; v -= j
    return (dz[j][i] * (1 - u) + dz[j][i + 1] * u) * (1 - v) + (dz[j + 1][i] * (1 - u) + dz[j + 1][i + 1] * u) * v
Zf = np.zeros((ny, nx)); peso = np.zeros((ny, nx)); perf = []
for n, P, h, m in ejes:                                                              # perfil suavizado de cada eje
    z = np.array([gz(*p) + dd(*p) for p in P])
    for _ in range(14): z[1:-1] = (z[:-2] + 2 * z[1:-1] + z[2:]) / 4
    perf.append((np.array(P), z, h))
for j in range(ny):
    for i in range(nx):
        x, y = CAJA[0] + i * P0, CAJA[1] + j * P0; z = gz(x, y) + dz[j][i]; sw = sz = 0; mx = 0
        for P, zz, h in perf:
            d = np.hypot(P[:, 0] - x, P[:, 1] - y); k = int(d.argmin()); q = d[k] - h - 2.9
            if q < 9: w = 1 if q <= 0 else (1 - q / 9) ** 2 * (1 + 2 * q / 9); ww = (w + 1e-4) / (d[k] + .5) ** 2; sw += ww; sz += ww * zz[k]; mx = max(mx, w)
        if mx: z += (sz / sw - z) * mx
        Zf[j][i] = z - gz(x, y); p = Point(x, y); f = min(1, max(0, (ZONA.exterior.distance(p) if ZONA.contains(p) else 0) / 13)); Zf[j][i] *= f * f * (3 - 2 * f)

# ───── salida ─────
r1 = lambda v: round(v * 10) / 10 + 0; r2 = lambda v: round(v, 2)
def polis(g, e=.12, amin=1.2):
    out = []
    for q in (g.geoms if hasattr(g, 'geoms') else [g]):
        if q.geom_type != 'Polygon' or q.area < amin: continue
        q = q.simplify(e)
        if q.is_empty or q.geom_type != 'Polygon': continue
        c = lambda R, ccw: [[r2(a), r2(b)] for a, b in (list(R.coords)[:-1] if R.is_ccw == ccw else list(R.coords)[::-1][:-1])]
        out.append([c(q.exterior, True), [c(h, False) for h in q.interiors if Polygon(h).area > .8]])
    return out
trozos = lambda g: g if g.is_empty else unary_union([g])
conc = conc.difference(buf([e for e in ejes if e[2] == 'a']).buffer(.6))     # en los cruces manda el asfalto
cas, cco = calz.difference(conc.buffer(.01)), calz.intersection(conc)
bordes = [[[r2(a), r2(b)] for a, b in R.simplify(.08).coords] for q in (calz.geoms if hasattr(calz, 'geoms') else [calz]) for R in [q.exterior, *q.interiors]]
s = lambda v: json.dumps(v, separators=(',', ':'), ensure_ascii=False)
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'losalpesdata.js'), 'w') as f:
    f.write('/* Los Alpes (Pereira), en metros del mapa del juego: ejes de OpenStreetMap (© colaboradores, ODbL), cotas y plantas del IGAC 1:1.000.\n   Lo escribe tools/losalpes.py: no se edita a mano.\n   edif: [clave, altura, cubierta (t teja, b blanca, g gris), estilo, planta] · dz: decímetros que se suman al relieve cada %d m */\nexport const ALP = {\n' % P0)
    f.write('  zona: %s,\n' % s([[r1(a), r1(b)] for a, b in ZONA.exterior.coords[:-1]]))
    f.write('  ejes: [\n' + ',\n'.join('    ' + s([n, h, m, [[r1(a), r1(b)] for a, b in LineString(P).simplify(.12).coords]]) for n, P, h, m in ejes) + '],\n')
    for k, g in (('asf', cas), ('con', cco), ('verde', verde), ('anden', ande), ('sard', sard), ('patio', patio)): f.write('  %s: %s,\n' % (k, s(polis(g))))
    f.write('  quita: %s,\n' % s(base_o))
    f.write('  bordes: %s,\n' % s(bordes))
    f.write('  edif: [\n' + ',\n'.join('    ' + s([e['i'], e['h'], e['t'], e['f'], [[r2(a), r2(b)] for a, b in e['P'].exterior.coords[:-1]]]) for e in edif) + '],\n')
    f.write('  dz: { x0: %d, y0: %d, p: %d, nx: %d, ny: %d, v: %s }\n};\n' % (CAJA[0], CAJA[1], P0, nx, ny, s([int(round(v * 10)) for v in Zf.ravel()])))
print(len(edif), 'edificios;', len(pts), 'cotas; dz', Zf.min(), Zf.max(), '; calzada', round(calz.area), 'm2')
if len(sys.argv) > 2:
    from PIL import ImageDraw
    k = 3; im = Image.new('RGB', (560 * k, 370 * k), '#5a7'); d = ImageDraw.Draw(im); p = lambda R: [((a - 3370) * k, (2800 - b) * k) for a, b in R]
    im.paste(foto, (0, 0)); ov = im.copy(); d = ImageDraw.Draw(ov)
    for g, c in ((cas, '#556'), (cco, '#aa9'), (verde, '#3a3'), (ande, '#ddc')):
        for e, H in polis(g): d.polygon(p(e), fill=c); [d.polygon(p(h), fill='#5a7') for h in H]
    im = Image.blend(im, ov, .55); d = ImageDraw.Draw(im)
    for e in edif: q = p(e['P'].exterior.coords); d.line(q, fill={'': '#ff0'}.get(e['f'], '#f33'), width=2); c = e['P'].centroid; d.text(((c.x - 3370) * k - 8, (2800 - c.y) * k - 9), '%s\n%g%s' % (e['i'], e['h'], e['t']), fill='#fff')
    d.line(p(ZONA.exterior.coords), fill='#f0f', width=2); im.save(sys.argv[2])
