#!/usr/bin/env python3
"""Datos de Molivento y Villavento (Dosquebradas) para gfx/molivento.js.

    python3 -I tools/molivento.py <carpeta con las capas del IGAC> <carpeta con los .osm>     (necesita numpy, scipy y shapely)

Entradas (se bajan aparte, a una carpeta propia):
  · capa8, 9, 11, 12, 13, 14 y 15.json de la cartografía 1:1.000 del IGAC (Pereira, Dosquebradas y La Virginia), por recuadro y con
    returnZ (tools/igac_dl.py): andenes y senderos, bordes de vía, muros, drenajes, construcciones, zonas duras y ríos;
  · uno o varios .osm de la API de OpenStreetMap que cubran el sector: ejes de calles y senderos, y los dos locales del centro comercial.

Salida: src/gfx/moliventodata.js
  · malla: cota del suelo cada 6 m, interpolada entre las cotas del IGAC, y cuánto manda (0: el relieve del juego, 1: la malla);
  · calz: calzadas (caras que cierran los bordes de vía alrededor de los ejes de OSM) · andenes: 1,9 m por fuera ·
    sendas: el paseo y los senderos del parque del mirador;
  · oeste y alto: los dos tramos de la avenida (hasta la glorieta y de ella arriba): [x, y, medio ancho] cada 4 m;
  · filas: las hileras de casas, cortadas cada 6 m: [de, a (a lo ancho), cota de la cubierta]; bloques: plantas de los edificios altos;
    otros: plantas sueltas de uno o dos pisos, con su altura;
  · muros: los del IGAC, con su cota.
"""
import base64, glob, json, math, os, sys
import xml.etree.ElementTree as ET
import numpy as np
from scipy.interpolate import LinearNDInterpolator
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
from shapely.geometry import LineString, Point, Polygon, MultiPolygon, box
from shapely.ops import polygonize, unary_union
from shapely.prepared import prep

KX, KY = 110923.05495029295, 110574
XY = lambda lon, lat: ((lon + 75.66) * KX + 6720, (lat - 4.84) * KY + 6360)
X0, Y0, X1, Y1, PASO = 5640, 4830, 6750, 5430, 6                       # recuadro de la malla
SECTOR = Polygon([(5668, 5160), (5668, 5372), (5846, 5372), (5870, 5402), (6030, 5402), (6060, 5374), (6330, 5376), (6420, 5400), (6530, 5400), (6620, 5210), (6720, 5085), (6745, 4925), (6560, 4850), (6395, 4850), (6385, 5010), (6240, 5030), (6050, 5085), (5860, 5128), (5840, 5160)])
PARQUE = Polygon([(6338, 5300), (6352, 5297), (6432, 5238), (6466, 5188), (6486, 5120), (6494, 5024), (6455, 5012), (6455, 5050), (6410, 5140), (6370, 5215)])
# el parque, medido en la foto aérea de Esri y cotejado con los bordes del IGAC: el paseo ondulado de arriba, por su contorno, y los senderos
# del abanico (tan juntos que en la cartografía sus bordes se funden), por su eje: (ancho, (x, y)...)
PASEO = Polygon([(6434.7, 5214.1), (6431.9, 5205.5), (6432.7, 5200.4), (6435.3, 5194.7), (6438.2, 5186.8), (6441.0, 5181.1), (6441.3, 5175.9), (6444.1, 5173.7), (6445.0, 5167.4), (6448.5, 5156.0), (6454.8, 5148.6), (6455.9, 5142.4), (6463.4, 5137.2), (6464.5, 5131.0), (6463.1, 5126.4), (6465.6, 5119.6), (6470.8, 5115.1), (6482.2, 5108.0), (6480.5, 5113.9), (6473.7, 5117.3), (6469.4, 5124.2), (6469.9, 5127.6), (6468.5, 5136.7), (6463.4, 5145.2), (6459.9, 5151.5), (6457.1, 5154.9), (6458.8, 5161.7), (6457.1, 5168.0), (6450.8, 5172.2), (6447.1, 5175.4), (6444.5, 5179.9), (6444.7, 5185.4), (6440.7, 5190.2), (6443.5, 5202.1), (6441.6, 5205.5), (6438.7, 5210.1)])
SENDEROS = [(2.0, (6342, 5293), (6350, 5284), (6358, 5276), (6364, 5266), (6367, 5258), (6373, 5251), (6385, 5245), (6391, 5244)),
            (2.8, (6386.5, 5268), (6391.5, 5262), (6395, 5252), (6396.5, 5244), (6398, 5236), (6400, 5226), (6402.3, 5215), (6404.5, 5205), (6409.8, 5196), (6418.7, 5185.6), (6424, 5175), (6430.6, 5162)),
            (2.0, (6388, 5244.6), (6393, 5241), (6397.4, 5236)), (2.0, (6388, 5244.6), (6391.6, 5248), (6394, 5255)),
            (2.2, (6412, 5247.5), (6416.4, 5241), (6418, 5233), (6421, 5218), (6424, 5203), (6427.2, 5191), (6430, 5179), (6432.6, 5163)),
            (2.2, (6378.6, 5222.6), (6388.9, 5208.4), (6403.8, 5192.4), (6418.7, 5174.2), (6430, 5161)),
            (1.9, (6429, 5160.5), (6416, 5168), (6414.8, 5155), (6419.6, 5143.6), (6431, 5136.2), (6432.8, 5138.4), (6430.4, 5157.6)), (1.9, (6419.6, 5143.6), (6415.4, 5139)),
            (1.8, (6431.9, 5157), (6440.5, 5135.5), (6444.5, 5113), (6449, 5094), (6455, 5075), (6464, 5050)),
            (2.8, (6433.6, 5156), (6442, 5138), (6447, 5124), (6451.5, 5108), (6456, 5094), (6463, 5079), (6470.6, 5064)), (3.4, (6470.6, 5064), (6471.6, 5056), (6471.4, 5046), (6469.6, 5038), (6465.6, 5032.6)),
            (2.4, (6435, 5156.5), (6443, 5145), (6449, 5131), (6457, 5121), (6462, 5109), (6468.6, 5094), (6468.4, 5089), (6475, 5080), (6481, 5073), (6488.4, 5070))]
# hileras que el IGAC no trae: [centro x, y, rumbo (dx, dy), largo, ancho, de dónde]. «foto»: medidas en la foto aérea de Esri (enero de 2020);
# «calles»: solo están trazadas las calles en OpenStreetMap (la foto las muestra en obra) y la hilera se tantea entre una y otra
A_MANO = [(6100, 5225.5, (.9, .436), 122, 10.5, 'foto'), (6079.5, 5230, (.9, .436), 58, 10.5, 'foto'),
          (6641, 5128, (.93, .37), 22, 15, 'foto'), (6658, 5094, (.95, .31), 30, 15, 'foto'), (6644, 5060, (.955, .297), 90, 16, 'foto'), (6637, 5016.5, (.955, .297), 72, 13, 'foto'),
          (6494, 4906, (-.055, .9985), 58, 18, 'calles'), (6460, 4902, (.01, 1), 58, 19, 'calles'), (6423, 4900, (.02, 1), 54, 21, 'calles'),
          (6563.5, 4930, (-.194, .981), 62, 14, 'calles'), (6597, 4939, (-.225, .974), 62, 21, 'calles'), (6642.5, 4951, (-.24, .971), 66, 23, 'calles'), (6690, 4958, (-.26, .966), 62, 26, 'calles')]
OBRA_VIEJA = (24629, 24613, 25627, 25628, 25629, 25630, 25631, 24603, 24595, 24596, 24594, 25621, 25622, 25623, 25624, 25625, 24597)   # oficinas y campamentos de obra: ya no están
MALL = {'1551488939': 'ara', '1551488940': 'mall'}


def lee(d, c):
    f = os.path.join(d, 'capa%d.json' % c)
    if not os.path.exists(f): return []
    q = json.load(open(f)); return q['features'] if isinstance(q, dict) else q


def lineas(F):
    for q in F:
        g = q.get('geometry') or {}
        for P in g.get('paths', g.get('rings', [])):
            yield q['attributes'].get('OBJECTID'), [XY(p[0], p[1]) + ((p[2] if len(p) > 2 else 0),) for p in P]


def osm(d):
    N, V = {}, {}
    for f in sorted(glob.glob(os.path.join(d, '*.osm'))):
        try: r = ET.parse(f).getroot()
        except ET.ParseError: continue
        for n in r.iter('node'): N[n.get('id')] = XY(float(n.get('lon')), float(n.get('lat')))
        for w in r.iter('way'): V[w.get('id')] = ({t.get('k'): t.get('v') for t in w.iter('tag')}, [x.get('ref') for x in w.iter('nd')])
    return {i: (t, [N[a] for a in r if a in N]) for i, (t, r) in V.items()}


def partes(g):
    if g.is_empty: return []
    return [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon']


def anillos(g, tol=.15, amin=6, hueco=3):
    out = []
    for p in partes(g.simplify(tol)):
        if p.area < amin: continue
        p = Polygon(p.exterior, [h for h in p.interiors if Polygon(h).area > hueco])
        r = lambda c: [[round(a, 1), round(b, 1)] for a, b in list(c.coords)[:-1]]
        e = r(p.exterior)
        if not p.exterior.is_ccw: e.reverse()
        hs = []
        for h in p.interiors:
            q = r(h)
            if h.is_ccw: q.reverse()
            hs.append(q)
        out.append([e] + hs)
    return out


def baldosas(g, lado=48):
    # los andenes, troceados en cuadros: el anillo entero, tan largo y delgado, no se deja triangular sin cruces
    out = []; x0, y0, x1, y1 = g.bounds; g = g.simplify(.1).buffer(0)
    for i in range(int(x0 // lado), int(x1 // lado) + 1):
        for j in range(int(y0 // lado), int(y1 // lado) + 1):
            for a in anillos(g.intersection(box(i * lado, j * lado, (i + 1) * lado, (j + 1) * lado)), .05, 1):
                p = Polygon(a[0], a[1:])
                out += [a] if p.is_valid else anillos(p.buffer(0), .05, 1)
    return out


def main():
    ig, od = sys.argv[1], sys.argv[2]
    V = osm(od); marco = box(X0 - 60, Y0 - 60, X1 + 60, Y1 + 60)
    # ── el suelo ──
    pts = {}
    for c in (8, 9, 12, 14, 15):
        for _, P in lineas(lee(ig, c)):
            for k in range(len(P)):
                if P[k][2] > 1000: pts[(round(P[k][0], 1), round(P[k][1], 1))] = P[k][2]
                if k and P[k][2] > 1000 and P[k - 1][2] > 1000:
                    l = math.dist(P[k][:2], P[k - 1][:2])
                    for q in range(1, int(l // 5)): t = q * 5 / l; pts[tuple(round(P[k - 1][i] + (P[k][i] - P[k - 1][i]) * t, 1) for i in (0, 1))] = P[k - 1][2] + (P[k][2] - P[k - 1][2]) * t
    A = np.array(list(pts)); Z = np.array(list(pts.values()))
    # cotas sueltas que no casan con sus vecinas (cubiertas mal clasificadas, pasos elevados)
    T = cKDTree(A); d, i = T.query(A, 10); ok = np.abs(Z - np.median(Z[i], axis=1)) < 1.6; A, Z = A[ok], Z[ok]; T = cKDTree(A)
    L = LinearNDInterpolator(A, Z)
    gx, gy = np.arange(X0, X1 + 1, PASO), np.arange(Y0, Y1 + 1, PASO); GX, GY = np.meshgrid(gx, gy)
    H = L(GX, GY); dist = T.query(np.c_[GX.ravel(), GY.ravel()])[0].reshape(GX.shape)
    # el relleno donde no llega la triangulación, y un suavizado leve lejos de las cotas
    H = np.where(np.isnan(H), Z[T.query(np.c_[GX.ravel(), GY.ravel()])[1]].reshape(GX.shape), H)
    S = gaussian_filter(H, 1.0); H = np.where(dist > 5, S, H * .6 + S * .4)
    ps = SECTOR; fuera = np.array([ps.distance(Point(x, y)) for x, y in zip(GX.ravel(), GY.ravel())]).reshape(GX.shape)
    w = np.clip(1 - (fuera - 2) / 34, 0, 1); w = w * w * (3 - 2 * w)
    borde = np.minimum.reduce([GX - X0, X1 - GX, GY - Y0, Y1 - GY]); w *= np.clip(borde / 24, 0, 1)
    # el arranque junto al puente y la quebrada se deja al relieve del juego
    w *= np.clip((GX - 5650) / 24, 0, 1)
    print('suelo: %d cotas del IGAC (%d descartadas), malla de %d x %d; hueco mayor dentro del sector %.0f m' % (len(Z), (~ok).sum(), len(gx), len(gy), dist[fuera == 0].max()))
    cota = lambda x, y: float(L(x, y)) if not np.isnan(L(x, y)) else float(Z[T.query([x, y])[1]])

    # ── calzadas ──
    bordes = [LineString([p[:2] for p in P]) for _, P in lineas(lee(ig, 9)) if len(P) > 1]
    bordes = [b for b in bordes if b.intersects(marco)]
    casas = unary_union([Polygon([p[:2] for p in P]).buffer(0) for _, P in lineas(lee(ig, 13)) if len(P) > 3])
    calles = {i: (t, LineString(P)) for i, (t, P) in V.items() if len(P) > 1 and t.get('highway') in ('residential', 'tertiary', 'service', 'unclassified') and LineString(P).intersects(SECTOR)}
    ancha = lambda t: t.get('lanes') == '2' or t.get('oneway') == 'yes' or t.get('junction')
    caras = []
    for nivel, r in ((True, 9.5), (False, 5.2)):
        E = [l for t, l in calles.values() if bool(ancha(t)) == nivel]; U = unary_union(E); Bf = U.buffer(r, cap_style=2)
        for f in polygonize(unary_union(bordes + [Bf.boundary])):
            if not Bf.buffer(.1).contains(f.representative_point()): continue
            l = U.intersection(f).length
            if l > 1.5 and (l / f.area > .05 or f.area > 1500): caras.append(f)
        # donde el IGAC no tiene bordes, un ancho corriente
        caras.append(U.buffer(3.4 if nivel else 2.7, cap_style=2))
    manos = unary_union([Polygon([(x + u[0] * a - u[1] * b, y + u[1] * a + u[0] * b) for a, b in ((-L_ / 2, -W_ / 2), (L_ / 2, -W_ / 2), (L_ / 2, W_ / 2), (-L_ / 2, W_ / 2))]) for x, y, u, L_, W_, _ in A_MANO])
    calz = unary_union(caras).buffer(.4).buffer(-.4).difference(casas.buffer(.3)).difference(manos.buffer(2)).intersection(SECTOR.buffer(3))
    # ── senderos del parque ──
    sendas = unary_union([PASEO] + [LineString(q[1:]).buffer(q[0] / 2, join_style=1) for q in SENDEROS]).difference(calz.buffer(.1))
    print('calzadas %.0f m2 · senderos %.0f m2' % (calz.area, sendas.area))

    # ── la avenida: la línea media de la calzada, cada 4 m, y su medio ancho (de sardinel a sardinel) ──
    def eje(P, r):
        L = LineString(P); o = []
        for k in range(int(L.length // 4) + 1):
            p, q = L.interpolate(k * 4), L.interpolate(min(L.length, k * 4 + .5)); q0 = L.interpolate(max(0, k * 4 - .5)); l = math.dist((q.x, q.y), (q0.x, q0.y)); n = (-(q.y - q0.y) / l, (q.x - q0.x) / l)
            s = calz.intersection(LineString([(p.x - n[0] * r, p.y - n[1] * r), (p.x + n[0] * r, p.y + n[1] * r)])); t = [(c[0] - p.x) * n[0] + (c[1] - p.y) * n[1] for g in getattr(s, 'geoms', [s]) for c in g.coords]
            o.append((p.x, p.y, n, min(t), max(t)))
        out = []
        for k in range(len(o)):   # las bocacalles ensanchan el corte: manda la mediana de los vecinos
            v = o[max(0, k - 7):k + 8]; a, b = sorted(e[3] for e in v)[len(v) * 2 // 3], sorted(e[4] for e in v)[len(v) // 3]; x, y, n = o[k][:3]; c = (a + b) / 2; out.append([round(x + n[0] * c, 1), round(y + n[1] * c, 1), round((b - a) / 2, 1)])
        return out
    oeste = eje([(5676, 5173), (5841, 5174), (5954, 5173.5), (6024, 5173.5), (6057, 5179), (6089, 5190), (6131, 5212), (6200, 5247), (6283, 5291)], 13)
    A_, B_ = LineString(sum((V[i][1] for i in ('841102245', '932546187', '932546186', '1350875136')), [])), LineString(sum((V[i][1] for i in ('932546188', '841102353', '932546181', '932546190')), []))
    alto = []
    for k in range(6, int(A_.length // 6) - 1): p = A_.interpolate(k * 6); q = B_.interpolate(B_.project(p)); alto.append(((p.x + q.x) / 2, (p.y + q.y) / 2))
    alto = eje(alto, 12)

    # las islas del separador se dibujan aparte: por debajo la calzada es una sola, sin flecos ni rendijas
    tira = lambda E, m: unary_union([LineString([p[:2], q[:2]]).buffer(max(1, min(p[2], q[2]) - m)) for p, q in zip(E, E[1:])])
    calz = unary_union([calz, tira(oeste, .3), tira(alto, .3)]).buffer(1.3, join_style=2).buffer(-2.6, join_style=2).buffer(1.3, join_style=2).difference(casas.buffer(.3)).difference(manos.buffer(2)); sendas = sendas.difference(calz.buffer(.1))
    andenes = calz.buffer(1.9, join_style=1).difference(calz).difference(casas.buffer(.2)).difference(sendas).intersection(SECTOR.buffer(1))

    # ── construcciones ──
    filas, bloques, otros = [], [], []
    for oid, P in lineas(lee(ig, 13)):
        g = Polygon([p[:2] for p in P]).buffer(0)
        if g.area < 45 or oid in OBRA_VIEJA or g.geom_type != 'Polygon': continue
        c = g.centroid
        if not SECTOR.contains(c): continue
        zr = np.array([p[2] for p in P]); sue = np.array([cota(p[0], p[1]) for p in P]); h = float(np.median(zr - sue))
        if h > 18: bloques.append(anillos(g, .3)[0][:1] + [round(h, 1), round(float(np.median(zr)), 1)]); continue
        r = list(g.minimum_rotated_rectangle.exterior.coords); a, b = math.dist(r[0], r[1]), math.dist(r[1], r[2])
        u = ((r[1][0] - r[0][0]) / a, (r[1][1] - r[0][1]) / a) if a >= b else ((r[2][0] - r[1][0]) / b, (r[2][1] - r[1][1]) / b); L_, W_ = max(a, b), min(a, b)
        if L_ < 24 or g.area < 250 or h > 9 or h < 4 or (g.area / (L_ * W_) < .6):
            otros.append(anillos(g, .3)[0][:1] + [round(h, 1)]); continue
        cx, cy = (r[0][0] + r[2][0]) / 2, (r[0][1] + r[2][1]) / 2; v = (-u[1], u[0]); UV = np.array([((p[0] - cx) * u[0] + (p[1] - cy) * u[1], (p[0] - cx) * v[0] + (p[1] - cy) * v[1]) for p in P])
        n = max(3, round(L_ / 6)); st = L_ / n; T_ = []
        for k in range(n):
            um = -L_ / 2 + (k + .5) * st; s = []
            for f in (-.3, 0, .3):
                a0 = (cx + u[0] * (um + f * st) - v[0] * 60, cy + u[1] * (um + f * st) - v[1] * 60); b0 = (cx + u[0] * (um + f * st) + v[0] * 60, cy + u[1] * (um + f * st) + v[1] * 60); q = g.intersection(LineString([a0, b0]))
                if not q.is_empty: e = [((p[0] - cx) * v[0] + (p[1] - cy) * v[1]) for z in getattr(q, 'geoms', [q]) for p in z.coords]; s.append((min(e), max(e)))
            if len(s) < 2: T_.append(0); continue
            v0, v1 = sorted(x[0] for x in s)[len(s) // 2], sorted(x[1] for x in s)[len(s) // 2]
            if v1 - v0 < 5: T_.append(0); continue
            j = np.argsort(np.abs(UV[:, 0] - um))[:6]; T_.append([round(v0, 1), round(v1, 1), round(float(np.median(zr[j])), 1)])
        filas.append([round(cx, 1), round(cy, 1), round(u[0], 4), round(u[1], 4), round(st, 2), T_])
    for x, y, u, L_, W_, _ in A_MANO:
        l = math.hypot(*u); u = (u[0] / l, u[1] / l); n = round(L_ / 6); filas.append([x, y, round(u[0], 4), round(u[1], 4), round(L_ / n, 2), [[-W_ / 2, W_ / 2, round(cota(x + u[0] * (k + .5 - n / 2) * L_ / n, y + u[1] * (k + .5 - n / 2) * L_ / n) + (8.7 if _ == 'calles' else 6), 1)] for k in range(n)]])
    print('hileras %d (%d casas de frente a cada lado) · bloques %d · otros %d' % (len(filas), sum(1 for f in filas for t in f[5] if t), len(bloques), len(otros)))
    muros = []
    for oid, P in lineas(lee(ig, 11)):
        l = LineString([p[:2] for p in P]) if len(P) > 1 else None
        if l is None or l.length < 14 or box(6490, 4955, 6535, 5014).contains(l.centroid) or not SECTOR.contains(l.interpolate(l.length / 2)): continue
        q = list(l.simplify(.25).coords); zz = {tuple(p[:2]): p[2] for p in P}; muros.append([[round(p[0], 1), round(p[1], 1), round(zz.get((p[0], p[1]), 0), 1)] for p in q])
    mall = {v: anillos(Polygon(V[k][1]), .1)[0][0] for k, v in MALL.items() if k in V}

    sal = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'moliventodata.js')
    base = float(np.floor(H.min())); q = np.round((H - base) * 20).astype(np.uint16); j = lambda o: json.dumps(o, separators=(',', ':'))
    with open(sal, 'w', encoding='utf-8') as f:
        f.write('/* Datos de Molivento y Villavento (Dosquebradas). Los escribe tools/molivento.py: no editar a mano.\n')
        f.write('   Cartografía 1:1.000 del IGAC (cotas del suelo y de las cubiertas, bordes de vía, andenes, muros y construcciones) y OpenStreetMap (ejes,\n   senderos y locales). Qué es cada campo, en la cabecera de la herramienta. */\n')
        f.write('export const MOLD = {\n  malla: { x0: %d, y0: %d, p: %d, nx: %d, ny: %d, base: %g, esc: 20,\n    z: "%s",\n    w: "%s" },\n' % (X0, Y0, PASO, len(gx), len(gy), base, base64.b64encode(q.astype('<u2').tobytes()).decode(), base64.b64encode(np.round(w * 255).astype(np.uint8).tobytes()).decode()))
        for n, v in (('sector', [[round(a, 1), round(b, 1)] for a, b in list(SECTOR.exterior.coords)[:-1]]), ('parque', [list(p) for p in list(PARQUE.exterior.coords)[:-1]]), ('calz', anillos(calz, .12, 6, 70)), ('andenes', baldosas(andenes)), ('sendas', anillos(sendas, .1, 3)), ('oeste', oeste), ('alto', alto), ('filas', filas), ('bloques', bloques), ('otros', otros), ('muros', muros), ('mall', mall)): f.write('  %s: %s,\n' % (n, j(v)))
        f.write('};\n')
    print('escrito', os.path.getsize(sal), 'bytes')


if __name__ == '__main__':
    main()
