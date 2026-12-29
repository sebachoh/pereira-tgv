#!/usr/bin/env python3
"""Datos del Parque Recreacional Lago de La Pradera (Dosquebradas) para gfx/lagopradera.js.

    python3 -I tools/lagopradera.py <carpeta de trabajo> [salida.js] [--sin-copas]

En la carpeta de trabajo (fuera del repo) se guarda lo que se baja; lo que ya esté no se vuelve a pedir:
  · capa8.json … capa19.json: la cartografía 1:1.000 del IGAC (Pereira, Dosquebradas y La Virginia), por recuadro y con cotas
    (returnZ): Via (8), Cerca (10), Muro (11), Construccion_R (13), Zona_Dura (14), Deposito_Agua_R (16), Piscina (17) e Isla (19).
    El servidor del IGAC responde despacio y a veces con un 503: se reintenta.
  · rel9591728.json: la pista (un patinódromo) en OpenStreetMap (relación 9591728, leisure=track), por la API de openstreetmap.org.
  · barrio.json y capa8b.json, capa13b.json: el barrio de alrededor (las manzanas al occidente de la carrera 24 y las de los
    bordes norte y sur): las plantas de sus casas en OpenStreetMap (map.json del recuadro BARRIO) y, del IGAC, las cubiertas por
    manzana (Construccion_R) y los bordes de calle (Via) de ese mismo recuadro, para sacar los pisos de cada casa.

Salida: src/gfx/lagopraderadata.js, en coordenadas del juego (x al este, y al norte, en metros) y con las cotas del IGAC (z, metros
sobre el nivel del mar, sin retocar):
  · mdt: malla de cotas del suelo cada 4 m, interpolada (inverso de la distancia) de los vértices de Via, Zona_Dura, Cerca y
    Piscina y de las orillas (la cota del agua más 25 cm). No entran coronaciones de muro ni cubiertas.
  · agua: los dos espejos (el lago, 551, y el estanque del sur, 550), con su cota y sus islas.
  · piscinas, duras (placas: canchas, piscina, tenis), vias (bordes de sendero, tipo 6, y caminos de tierra, tipo 5), muros,
    cercas y casas (contorno de la cubierta con su cota más alta y más baja).
  · sendas: los ejes de los senderos, deducidos de sus dos bordes (ver sendas()).
  · arboles: las copas que se ven en la foto aérea de Esri (hace falta Pillow; con --sin-copas se omite): ver copas().
  · barrio: las casas de alrededor, una por una: la planta de OpenStreetMap y los pisos que salen de la cota de cubierta del
    IGAC más cercana menos la de la calle (2,7 m por piso; 0 si el IGAC no da cubierta ahí). Ver barrio().
  · pista: el estadio (dos rectas y dos medias vueltas) que mejor ajusta el muro que ciñe la pista en el IGAC, y su ancho, de
    OpenStreetMap (la diferencia entre las vueltas exterior e interior).
"""
import json, math, os, sys, time, urllib.parse, urllib.request

IGAC = "https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer"
OSM = "https://api.openstreetmap.org/api/0.6/relation/%d/full.json"
BBOX = "-75.67480,4.82400,-75.67070,4.82760"
CAPAS = (8, 10, 11, 13, 14, 16, 17, 19)
PISTA = 9591728
MURO_PISTA = 20608                                # Muro: el que ciñe el patinódromo
UA = {"User-Agent": "map-demo/1.0"}
KX, KY = 110923.05495029295, 110574
XY = lambda lon, lat: ((lon + 75.66) * KX + 6720, (lat - 4.84) * KY + 6360)
ZONA = (5140.0, 4592.0, 5480.0, 4950.0)           # recuadro del parque: lo que cae fuera no se exporta
MDT = (5128.0, 4580.0, 5492.0, 4964.0, 4.0)       # recuadro y paso de la malla de cotas
LAGO, SUR = 551, 550                              # Deposito_Agua_R: el lago (con el estanque de los lotos) y el estanque del sur
ORILLA = .25                                      # la orilla, sobre la cota del agua
BARRIO = "-75.67640,4.82250,-75.67240,4.82740"   # recuadro del barrio de alrededor (OpenStreetMap y capas 8 y 13 del IGAC)
ZBARRIO = (5030.0, 4440.0, 5340.0, 4962.0)        # lo que se exporta del barrio (el módulo descarta lo que cae en el parque o ya está en el mapa)
OSMMAP = "https://api.openstreetmap.org/api/0.6/map.json?bbox=%s"
YSUR = 4598.0                                     # hasta aquí se modela el estanque del sur


def pide(url, intentos=8):
    for k in range(intentos):
        try:
            d = json.loads(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=150).read())
            if 'error' not in d: return d
            print('  el servidor dice', d['error'].get('code'), '· reintento', k + 1)
        except Exception as e:
            print('  ', e, '· reintento', k + 1)
        time.sleep(6)
    raise SystemExit('no se pudo bajar ' + url[:90])


def capa(car, n, bbox=BBOX, suf=''):
    f = os.path.join(car, 'capa%d%s.json' % (n, suf))
    if not os.path.exists(f):
        q = dict(geometry=bbox, geometryType="esriGeometryEnvelope", inSR=4326, outSR=4326, spatialRel="esriSpatialRelIntersects", outFields="*", returnZ="true", geometryPrecision=8, f="json")
        print('bajando la capa', n, 'del IGAC'); d = pide(IGAC + '/%d/query?' % n + urllib.parse.urlencode(q)); json.dump(d, open(f, 'w'))
    return json.load(open(f))['features']


def area(Q): return sum(Q[i][0] * Q[(i + 1) % len(Q)][1] - Q[(i + 1) % len(Q)][0] * Q[i][1] for i in range(len(Q))) / 2


def centro(P): return (sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P))


def med(V): V = sorted(V); return V[len(V) // 2]


def en(p): return ZONA[0] < p[0] < ZONA[2] and ZONA[1] < p[1] < ZONA[3]


def limpia(P, cerr):
    Q = []
    for p in P:
        if not Q or math.dist(p[:2], Q[-1][:2]) > .03: Q.append(p)
    if cerr and len(Q) > 1 and math.dist(Q[0][:2], Q[-1][:2]) < .03: Q.pop()
    return Q


def dp(P, tol):
    """Douglas-Peucker"""
    if len(P) < 3: return P[:]
    a, b = P[0], P[-1]; dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy) or 1e-9; im, dm = 0, 0.0
    for i in range(1, len(P) - 1):
        d = abs((P[i][0] - a[0]) * dy - (P[i][1] - a[1]) * dx) / L if L > 1e-6 else math.dist(P[i][:2], a[:2])
        if d > dm: im, dm = i, d
    if dm <= tol: return [a, b]
    return dp(P[:im + 1], tol)[:-1] + dp(P[im:], tol)


def anillo(P, tol):
    """anillo cerrado, simplificado y antihorario (sin repetir el primer punto)"""
    Q = limpia(P, True)
    if len(Q) > 8:
        k = max(range(len(Q)), key=lambda i: math.dist(Q[i][:2], Q[0][:2])); Q = dp(Q[:k + 1], tol)[:-1] + dp(Q[k:] + [Q[0]], tol)[:-1]
    return Q if area(Q) > 0 else Q[::-1]


def linea(P, tol): return dp(limpia(P, False), tol)


def js(P, nd=2): return '[' + ', '.join('[' + ', '.join(('%.*f' % (nd, v)).rstrip('0').rstrip('.') for v in p[:2]) + ']' for p in P) + ']'


def geo(f):
    g = f.get('geometry') or {}
    return [[XY(p[0], p[1]) + (p[2] if len(p) > 2 else 0.0,) for p in R] for R in g.get('rings', g.get('paths', []))]


def corta(P, y0):
    """recorta un anillo por la recta y = y0 y se queda con lo que cae al norte"""
    Q = []
    for k in range(len(P)):
        a, b = P[k], P[(k + 1) % len(P)]
        if a[1] >= y0: Q.append(a)
        if (a[1] >= y0) != (b[1] >= y0): t = (y0 - a[1]) / (b[1] - a[1]); Q.append((a[0] + (b[0] - a[0]) * t, y0, a[2]))
    return Q


def sendas(vias):
    """Ejes de los senderos: los bordes del IGAC van de dos en dos, a un ancho de sendero uno del otro. Se recorre cada borde metro a
    metro, se busca enfrente (casi en perpendicular, entre 0,9 y 4,6 m) el punto más cercano de otro borde —o del mismo, más adelante— y
    el punto medio es del eje. Los medios seguidos de una misma pareja de bordes hacen un tramo, con el ancho mediano de la pareja."""
    D = []
    for v in vias:
        P, cerr, Q = v['P'], v['c'], []; n = len(P)
        for k in range(n if cerr else n - 1):
            a, b = P[k], P[(k + 1) % n]; L = math.dist(a[:2], b[:2]); m = max(1, int(L))
            for i in range(m): Q.append((a[0] + (b[0] - a[0]) * i / m, a[1] + (b[1] - a[1]) * i / m, (b[0] - a[0]) / (L or 1), (b[1] - a[1]) / (L or 1)))
        if not cerr: Q.append((P[-1][0], P[-1][1], Q[-1][2], Q[-1][3]))
        D.append((v, Q))
    out = []
    for a, (v, Q) in enumerate(D):
        tramo = None
        for i, p in enumerate(Q):
            mejor = None
            for b, (w, R) in enumerate(D):
                if b < a: continue
                for j, q in enumerate(R):
                    if b == a and j < i + 8: continue
                    d = math.hypot(p[0] - q[0], p[1] - q[1])
                    if d < .9 or d > 4.6: continue
                    if abs((q[0] - p[0]) * p[2] + (q[1] - p[1]) * p[3]) / d < .35 and (mejor is None or d < mejor[0]): mejor = (d, q, b)
            if mejor and tramo and tramo['b'] == mejor[2] and math.dist(tramo['P'][-1], ((p[0] + mejor[1][0]) / 2, (p[1] + mejor[1][1]) / 2)) < 3.2:
                tramo['P'].append(((p[0] + mejor[1][0]) / 2, (p[1] + mejor[1][1]) / 2)); tramo['W'].append(mejor[0])
            else:
                tramo = {'b': mejor[2], 't': v['t'], 'P': [((p[0] + mejor[1][0]) / 2, (p[1] + mejor[1][1]) / 2)], 'W': [mejor[0]]} if mejor else None
                if tramo: out.append(tramo)
    S = []
    for t in out:
        L = sum(math.dist(t['P'][k], t['P'][k + 1]) for k in range(len(t['P']) - 1))
        if L >= 2.5: S.append({'t': t['t'], 'w': med(t['W']), 'L': L, 'P': dp(t['P'], .1)})
    return S


def dentro(x, y, Q):
    c = False; j = len(Q) - 1
    for i in range(len(Q)):
        if (Q[i][1] > y) != (Q[j][1] > y) and x < (Q[j][0] - Q[i][0]) * (y - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]: c = not c
        j = i
    return c


def dseg(x, y, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]; t = max(0.0, min(1.0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy or 1)))
    return math.hypot(x - a[0] - dx * t, y - a[1] - dy * t)


def copas(car, veda):
    """Las copas de los árboles, leídas de la foto aérea de Esri (World Imagery, nivel 19; solo se usa para esto y no se guarda en el
    repo). Copa: verde, oscuro y rugoso (el prado es liso y más claro). Sobre una rejilla de 1 m se siembra un árbol donde más
    copa hay alrededor, con el radio que la copa deja, y se veda su contorno; veda(x, y) dice dónde no cabe un árbol."""
    from PIL import Image, ImageChops, ImageFilter
    td = os.path.join(car, 'teselas'); os.makedirs(td, exist_ok=True); z = 19; n = 2 ** z
    def tes(x, y): lon, lat = (x - 6720) / KX - 75.66, (y - 6360) / KY + 4.84; return ((lon + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n)
    x0, y0, x1, y1 = ZONA; a, b = tes(x0, y1), tes(x1, y0); tx0, ty0, tx1, ty1 = int(a[0]), int(a[1]), int(b[0]), int(b[1])
    im = Image.new('RGB', ((tx1 - tx0 + 1) * 256, (ty1 - ty0 + 1) * 256))
    for tx in range(tx0, tx1 + 1):
        for ty in range(ty0, ty1 + 1):
            f = os.path.join(td, '%d_%d_%d.jpg' % (z, tx, ty))
            if not os.path.exists(f): open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/%d/%d/%d' % (z, ty, tx), headers=UA), timeout=60).read())
            im.paste(Image.open(f), ((tx - tx0) * 256, (ty - ty0) * 256))
    gris = im.convert('L'); rug = ImageChops.difference(gris, gris.filter(ImageFilter.BoxBlur(3))).filter(ImageFilter.BoxBlur(3)); sua = im.filter(ImageFilter.BoxBlur(2))
    R, V, S = rug.load(), sua.load(), gris.filter(ImageFilter.BoxBlur(2)).load()
    px = lambda x, y: ((tes(x, y)[0] - tx0) * 256, (tes(x, y)[1] - ty0) * 256)
    nx, ny = int(x1 - x0), int(y1 - y0); C = bytearray(nx * ny)
    for j in range(ny):
        for i in range(nx):
            u, v = px(x0 + i + .5, y0 + j + .5); u, v = int(u), int(v); r, g, bl = V[u, v]
            if g > r + 6 and g > bl + 4 and S[u, v] < 82 and R[u, v] >= 7: C[j * nx + i] = 1
    # cuánta copa hay en un disco de radio r alrededor de cada celda
    def frac(i, j, r):
        s = c = 0
        for dj in range(-r, r + 1):
            for di in range(-r, r + 1):
                if di * di + dj * dj > r * r: continue
                a, b = i + di, j + dj
                if 0 <= a < nx and 0 <= b < ny: s += C[b * nx + a]
                c += 1
        return s / c
    cand = []
    for j in range(2, ny - 2):
        for i in range(2, nx - 2):
            if not C[j * nx + i]: continue
            f = frac(i, j, 3)
            if f >= .62 and not veda(x0 + i + .5, y0 + j + .5): cand.append((f + ((i * 7919 + j * 104729) % 97) * 1e-4, i, j))
    cand.sort(reverse=True); T = []; ocup = bytearray(nx * ny)
    for f, i, j in cand:
        if ocup[j * nx + i]: continue
        r = 2
        while r < 7 and frac(i, j, r + 1) >= .78: r += 1
        T.append((x0 + i + .5, y0 + j + .5, r)); q = max(3, int(round(r * 1.25)))
        for dj in range(-q, q + 1):
            for di in range(-q, q + 1):
                if di * di + dj * dj <= q * q and 0 <= i + di < nx and 0 <= j + dj < ny: ocup[(j + dj) * nx + i + di] = 1
    return sorted(T)


def une(L):
    """une tramos por sus extremos hasta cerrar un anillo"""
    L = [l[:] for l in L]; r = L.pop(0)
    while L:
        for k, l in enumerate(L):
            if l[0] == r[-1]: r += l[1:]; L.pop(k); break
            if l[-1] == r[-1]: r += l[::-1][1:]; L.pop(k); break
        else: break
    return r


def barrio(car):
    """Las casas del barrio que rodea el parque. La planta, de OpenStreetMap (edificios del recuadro BARRIO). Los pisos, del IGAC: la
    capa Construccion_R da allí la cubierta de cada manzana entera, con la cota de cada vértice; a cada casa le tocan las cotas de
    cubierta que caen a menos de 9 m de su planta (la mediana) y, como suelo, la mediana de los tres vértices de borde de calle
    (Via) más cercanos. Pisos = (cubierta − calle) / 2,7 m, entre 1 y 6; 0 si no hay cotas cerca (el módulo los supone)."""
    f = os.path.join(car, 'barrio.json')
    if not os.path.exists(f): print('bajando el barrio de OpenStreetMap'); json.dump(pide(OSMMAP % BARRIO), open(f, 'w'))
    E = json.load(open(f))['elements']; N = {e['id']: XY(e['lon'], e['lat']) for e in E if e['type'] == 'node'}
    cub = [p for g in capa(car, 13, BARRIO, 'b') for r in geo(g) for p in r if p[2] > 1300]
    via = [p for g in capa(car, 8, BARRIO, 'b') for r in geo(g) for p in r if p[2] > 1300]
    G = {}
    for p in cub: G.setdefault((int(p[0] // 10), int(p[1] // 10)), []).append(p)
    out = []; H = []
    for e in E:
        if e['type'] != 'way' or 'building' not in e.get('tags', {}) or any(i not in N for i in e['nodes']): continue
        P = anillo([N[i] + (0.0,) for i in e['nodes']], .3); c = centro(P)
        if len(P) < 3 or abs(area(P)) < 12 or not (ZBARRIO[0] < c[0] < ZBARRIO[2] and ZBARRIO[1] < c[1] < ZBARRIO[3]): continue
        ci, cj = int(c[0] // 10), int(c[1] // 10)
        Z = [p[2] for a in range(ci - 3, ci + 4) for b in range(cj - 3, cj + 4) for p in G.get((a, b), []) if dentro(p[0], p[1], P) or min(dseg(p[0], p[1], P[k], P[(k + 1) % len(P)]) for k in range(len(P))) < 9]
        n = 0
        if Z:
            zs = med([d[1] for d in sorted((math.dist(p[:2], c), p[2]) for p in via)[:3]]); H.append(med(Z) - zs); n = max(1, min(6, round((med(Z) - zs) / 2.7 + .1)))
        niv = e['tags'].get('building:levels', '')
        if niv.isdigit(): n = max(1, min(8, int(niv)))
        out.append((e['id'], n, P))
    out.sort()
    H.sort(); print('barrio: cubierta sobre la calle, cuartiles %.1f, %.1f y %.1f m' % (H[len(H) // 4], H[len(H) // 2], H[3 * len(H) // 4]))
    print('barrio: %d casas de OpenStreetMap; pisos: %s' % (len(out), {k: sum(1 for o in out if o[1] == k) for k in range(0, 9) if any(o[1] == k for o in out)}))
    return out


def main():
    car = sys.argv[1]; os.makedirs(car, exist_ok=True)
    out = sys.argv[2] if len(sys.argv) > 2 and not sys.argv[2].startswith('--') else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'lagopraderadata.js')
    C = {n: capa(car, n) for n in CAPAS}
    fo = os.path.join(car, 'rel%d.json' % PISTA)
    if not os.path.exists(fo): print('bajando la pista de OpenStreetMap'); json.dump(pide(OSM % PISTA), open(fo, 'w'))
    E = json.load(open(fo))['elements']

    # ── el agua y sus islas ──
    agua = []
    for f in C[16]:
        i = f['attributes']['OBJECTID']
        if i not in (LAGO, SUR): continue
        R = sorted(geo(f), key=lambda r: -abs(area(r))); z = med([p[2] for p in R[0]])
        if i == SUR: R[0] = corta(R[0], YSUR)                               # el estanque del sur sigue 80 m más, ya como quebrada entre guaduales
        agua.append({'id': i, 'z': z, 'P': anillo(R[0], .22), 'islas': [anillo(r, .15) for r in R[1:]], 'bruto': R[0]})
    agua.sort(key=lambda a: a['id'] != LAGO)
    for a in agua: print('agua %d: cota %.2f, %d puntos (de %d), %.0f m², %d islas' % (a['id'], a['z'], len(a['P']), len(a['bruto']), abs(area(a['P'])), len(a['islas'])))
    islas = sum(1 for f in C[19] for r in geo(f) if en(centro(r))); print('capa Isla:', islas, 'islas (las mismas que los huecos del agua)')

    # ── piscinas, placas, sendas, muros, cercas y construcciones ──
    pisc = [{'id': f['attributes']['OBJECTID'], 'z': med([p[2] for p in r]), 'P': anillo(r, .05)} for f in C[17] for r in geo(f) if en(centro(r))]
    duras = []
    for f in C[14]:
        for k, r in enumerate(geo(f)):
            Z = [p[2] for p in r if p[2] > 1300]
            if en(centro(r)) and abs(area(r)) > 8 and Z: duras.append({'id': f['attributes']['OBJECTID'], 'k': k, 't': f['attributes'].get('ZDTipo') or 0, 'z': med(Z), 'P': anillo(r, .06)})
    vias = []
    for f in C[8]:
        for r in geo(f):
            if not en(centro(r)): continue
            Q = linea(r, .12); cerr = math.dist(r[0][:2], r[-1][:2]) < .05 and len(r) > 3
            if len(Q) > 1: vias.append({'id': f['attributes']['OBJECTID'], 't': f['attributes'].get('VTipo') or 0, 'c': 1 if cerr else 0, 'z': med([p[2] for p in r]), 'P': Q[:-1] if cerr else Q, 'Z': [p[2] for p in (Q[:-1] if cerr else Q)]})
    muros = [{'id': f['attributes']['OBJECTID'], 'z': med([p[2] for p in r]), 'P': linea(r, .12)} for f in C[11] for r in geo(f) if en(centro(r))]
    cercas = [{'id': f['attributes']['OBJECTID'], 't': f['attributes'].get('CeTipo') or 0, 'z': med([p[2] for p in r]), 'P': linea(r, .15)} for f in C[10] for r in geo(f) if en(centro(r))]
    casas = []
    for f in C[13]:
        R = geo(f)
        if not R or f['attributes'].get('SHAPE_Area', 0) > 700: continue          # las manzanas enteras de los barrios vecinos no son del parque
        r = max(R, key=lambda q: abs(area(q)))
        if en(centro(r)) and abs(area(r)) > 2.5: casas.append({'id': f['attributes']['OBJECTID'], 't': f['attributes'].get('CTipo') or 0, 'z': max(p[2] for p in r), 'z0': min(p[2] for p in r), 'P': anillo(r, .06)})
    for L in (duras, vias, muros, cercas, casas, pisc): L.sort(key=lambda e: (e['id'], e.get('k', 0)))
    send = sendas(vias); print('%d tramos de sendero, %.0f m; anchos de %.1f a %.1f m' % (len(send), sum(t['L'] for t in send), min(t['w'] for t in send), max(t['w'] for t in send)))
    print('%d placas, %d sendas, %d muros, %d cercas, %d construcciones, %d piscinas' % (len(duras), len(vias), len(muros), len(cercas), len(casas), len(pisc)))

    # ── el patinódromo: el muro que lo ciñe (IGAC) es un estadio (dos rectas y dos medias vueltas); el ancho, de OpenStreetMap ──
    N = {e['id']: XY(e['lon'], e['lat']) for e in E if e['type'] == 'node'}; Wy = {e['id']: e['nodes'] for e in E if e['type'] == 'way'}
    rel = next(e for e in E if e['type'] == 'relation'); vuelta = {}
    for rol in ('outer', 'inner'):
        r = une([Wy[m['ref']] for m in rel['members'] if m['role'] == rol]); P = [N[i] for i in r]; vuelta[rol] = sum(math.dist(P[k], P[k + 1]) for k in range(len(P) - 1))
    ancho = (vuelta['outer'] - vuelta['inner']) / (2 * math.pi)
    M = next(geo(f)[0] for f in C[11] if f['attributes']['OBJECTID'] == MURO_PISTA)
    def err(v): return sum((dseg(p[0], p[1], (v[0], v[1]), (v[2], v[3])) - v[4]) ** 2 for p in M)
    cx, cy = centro(M); v = [cx - 8, cy + 20, cx + 8, cy - 20, 19.0]; paso = 4.0; e0 = err(v)
    while paso > .005:                                                    # búsqueda por coordenadas
        mejora = False
        for k in range(5):
            for sg in (1, -1):
                w = v[:]; w[k] += sg * paso; e = err(w)
                if e < e0: v, e0, mejora = w, e, True
        if not mejora: paso /= 2
    pista = {'c': [(v[0], v[1]), (v[2], v[3])], 'r': v[4], 'ancho': ancho}
    print('pista: centros (%.1f, %.1f) y (%.1f, %.1f), radio exterior %.2f m, recta %.1f m, ancho %.2f m (OSM: vueltas de %.0f y %.0f m); error medio del ajuste %.2f m' % (v[0], v[1], v[2], v[3], v[4], math.dist(v[:2], v[2:4]), ancho, vuelta['outer'], vuelta['inner'], math.sqrt(e0 / len(M))))

    casasb = barrio(car)

    # ── los árboles, de la foto aérea ──
    arboles = []
    if '--sin-copas' not in sys.argv:
        solidos = [c['P'] for c in casas] + [d['P'] for d in duras] + [p['P'] for p in pisc]
        cajas = [(min(p[0] for p in Q) - 1.5, min(p[1] for p in Q) - 1.5, max(p[0] for p in Q) + 1.5, max(p[1] for p in Q) + 1.5) for Q in solidos]
        def veda(x, y):
            for a in agua:
                if dentro(x, y, a['P']) and not any(dentro(x, y, i) for i in a['islas']): return True
            for Q, c in zip(solidos, cajas):
                if c[0] < x < c[2] and c[1] < y < c[3] and (dentro(x, y, Q) or min(dseg(x, y, Q[k], Q[(k + 1) % len(Q)]) for k in range(len(Q))) < 1.2): return True
            if dseg(x, y, pista['c'][0], pista['c'][1]) < pista['r'] + 1.5: return True
            for t in send:
                P = t['P']
                if min(dseg(x, y, P[k], P[k + 1]) for k in range(len(P) - 1)) < t['w'] / 2 + 1: return True
            return False
        arboles = copas(car, veda); print('%d copas en la foto aérea; radios: %s' % (len(arboles), {r: sum(1 for t in arboles if t[2] == r) for r in range(2, 8)}))

    # ── la malla de cotas del suelo ──
    pts = []
    for n in (8, 10, 14, 17):
        for f in C[n]:
            for r in geo(f):
                pts += [p for p in r if p[2] > 1300]
    for a in agua:
        b = a['bruto']; pts += [(p[0], p[1], a['z'] + ORILLA) for p in b[::2]]
    # celdas de 12 m para buscar vecinos
    G = {}
    for p in pts: G.setdefault((int(p[0] // 12), int(p[1] // 12)), []).append(p)
    x0, y0, x1, y1, paso = MDT; nx = int(round((x1 - x0) / paso)) + 1; ny = int(round((y1 - y0) / paso)) + 1; H = []
    for j in range(ny):
        for i in range(nx):
            x, y = x0 + i * paso, y0 + j * paso; ci, cj = int(x // 12), int(y // 12); V = []; r = 1
            while len(V) < 10 and r < 9:
                V = [(math.hypot(p[0] - x, p[1] - y), p[2]) for a in range(ci - r, ci + r + 1) for b in range(cj - r, cj + r + 1) for p in G.get((a, b), [])]; r += 1
            V.sort(); V = V[:14]; d0 = V[0][0]
            # inverso de la distancia al cuadrado, suavizado con 3 m: no hace picos en los puntos
            sw = sz = 0.0
            for d, z in V:
                if d > max(40.0, d0 * 2.5): break
                w = 1 / (d * d + 9.0); sw += w; sz += w * z
            H.append(sz / sw)
    for _ in range(2):                                                    # dos pasadas de suavizado
        S = H[:]
        for j in range(1, ny - 1):
            for i in range(1, nx - 1):
                k = j * nx + i; S[k] = H[k] * .5 + (H[k - 1] + H[k + 1] + H[k - nx] + H[k + nx]) * .125
        H = S
    zb = math.floor(min(H)); print('malla de cotas: %d × %d cada %g m, de %.1f a %.1f m, con %d cotas del IGAC' % (nx, ny, paso, min(H), max(H), len(pts)))

    with open(out, 'w', encoding='utf-8') as o:
        o.write("/* Parque Recreacional Lago de La Pradera (Dosquebradas): planta y cotas de la cartografía 1:1.000 del IGAC (capas Via, Cerca,\n"
                "   Muro, Construccion_R, Zona_Dura, Deposito_Agua_R, Piscina e Isla), el patinódromo y las casas del barrio de OpenStreetMap, en coordenadas del\n"
                "   juego. Lo escribe tools/lagopradera.py: no se edita a mano. Las cotas (z) son las del IGAC, en metros sobre el nivel del\n"
                "   mar, sin retocar; los contornos cerrados van en sentido antihorario y sin repetir el primer punto. */\n")
        o.write("export const LPD = {\n")
        o.write("  /* malla de cotas del suelo: origen, paso, columnas, filas y decímetros sobre la cota base (filas de sur a norte) */\n")
        o.write("  mdt: { x0: %g, y0: %g, paso: %g, nx: %d, ny: %d, base: %d, H: [%s] },\n" % (x0, y0, paso, nx, ny, zb, ','.join('%d' % round((h - zb) * 10) for h in H)))
        o.write("  /* el agua: el lago (con el estanque de los lotos, al noroccidente) y el estanque del sur; cada uno con sus islas */\n")
        o.write("  agua: [\n" + ",\n".join("    { id: %d, z: %.2f, P: %s,\n      islas: [%s] }" % (a['id'], a['z'], js(a['P'], 1), ', '.join(js(i, 1) for i in a['islas'])) for a in agua) + "\n  ],\n")
        o.write("  piscinas: [\n" + ",\n".join("    { id: %d, z: %.2f, P: %s }" % (e['id'], e['z'], js(e['P'])) for e in pisc) + "\n  ],\n")
        o.write("  /* placas (Zona_Dura): canchas, playa de la piscina, tenis; t: tipo; k: anillo dentro del objeto */\n")
        o.write("  duras: [\n" + ",\n".join("    { id: %d, k: %d, t: %d, z: %.2f, P: %s }" % (e['id'], e['k'], e['t'], e['z'], js(e['P'])) for e in duras) + "\n  ],\n")
        o.write("  /* bordes de sendero (Via, t: 6) y caminos de tierra (t: 5); c: 1 si es un contorno cerrado; z: cota mediana */\n")
        o.write("  vias: [\n" + ",\n".join("    { id: %d, t: %d, c: %d, z: %.2f, P: %s }" % (e['id'], e['t'], e['c'], e['z'], js(e['P'])) for e in vias) + "\n  ],\n")
        o.write("  /* ejes de sendero, deducidos de los bordes: t como en vias; w: ancho mediano entre los dos bordes */\n")
        o.write("  sendas: [\n" + ",\n".join("    { t: %d, w: %.2f, P: %s }" % (e['t'], e['w'], js(e['P'])) for e in send) + "\n  ],\n")
        o.write("  /* muros: la línea y la cota mediana de su coronación */\n")
        o.write("  muros: [\n" + ",\n".join("    { id: %d, z: %.2f, P: %s }" % (e['id'], e['z'], js(e['P'])) for e in muros) + "\n  ],\n")
        o.write("  cercas: [\n" + ",\n".join("    { id: %d, t: %d, z: %.2f, P: %s }" % (e['id'], e['t'], e['z'], js(e['P'])) for e in cercas) + "\n  ],\n")
        o.write("  /* construcciones: contorno de la cubierta, su cota más alta (z) y más baja (z0); t: 1 = cubierta sin muros (quioscos, puente) */\n")
        o.write("  casas: [\n" + ",\n".join("    { id: %d, t: %d, z: %.2f, z0: %.2f, P: %s }" % (e['id'], e['t'], e['z'], e['z0'], js(e['P'])) for e in casas) + "\n  ],\n")
        o.write("  /* copas de árbol leídas de la foto aérea (Esri World Imagery): x, y y radio aproximado de la copa (m) */\n")
        o.write("  arboles: [" + ", ".join("[%.1f, %.1f, %d]" % t for t in arboles) + "],\n")
        o.write("  /* el barrio de alrededor: cada casa, [pisos (0: sin cota del IGAC), x, y, x, y…] con la planta de OpenStreetMap */\n")
        o.write("  barrio: [" + ", ".join("[%d, %s]" % (n, ', '.join('%.1f, %.1f' % (q[0], q[1]) for q in P)) for _, n, P in casasb) + "],\n")
        o.write("  /* el patinódromo: centros de las dos medias vueltas y radio exterior (ajuste al muro %d del IGAC) y ancho (OpenStreetMap, relación %d) */\n" % (MURO_PISTA, PISTA))
        o.write("  pista: { c: %s, r: %.2f, ancho: %.2f }\n" % (js(pista['c']), pista['r'], pista['ancho']))
        o.write("};\n")
    print(out, os.path.getsize(out), 'bytes')


if __name__ == '__main__':
    main()
