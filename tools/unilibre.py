#!/usr/bin/env python3
"""Universidad Libre, campus Belmonte (Pereira), y la avenida de las Américas de enfrente: genera src/gfx/unilibredata.js.

El campus queda fuera del mapa, entre el anexo de Cerritos (tools/cerritos.py, y >= 2760) y el del estadio (tools/estadio.py,
x >= -3980). Este recuadro trae su suelo de 10 m: x de -5180 a -3980 e y de 2160 a 2760. Sirve también a la Autónoma de las Américas.

  · Cartografía 1:1.000 del IGAC (vuelo de 2021): puntos con cota (vías, límites, cercas, drenajes, zonas duras) y construcciones.
  · OpenStreetMap (© colaboradores, ODbL): calles y casas. Junto al IGAC casa sin correrlo; solo hacia los bordes norte y oriente
    se va llevando a los 6,5 m al oriente y 6 m al sur con que están corridas las calles de los recuadros vecinos.
  · Foto aérea de Esri (nivel 17): dónde hay monte. · Terrain Tiles (AWS Open Data): relieve donde el IGAC no tiene cota.

Uso (numpy y Pillow):   python3 tools/unilibre.py bajar DIR ;  python3 tools/unilibre.py DIR src/gfx/unilibredata.js [control.png]
"""
import sys, os, json, math, base64, urllib.parse
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from matecana import X, Y, LON, LAT, Dem, area, centro, dentro, anillo, dm, delta, IGAC
from cerritos import pide, Foto
AX0, AY0, AX1, AY1, PASO = -5180, 2160, -3980, 2760, 10
NX, NY = (AX1 - AX0) // PASO + 1, (AY1 - AY0) // PASO + 1
CORRE = (6.5, -6.0)
CAMPUS = [(-4589, 2619), (-4594, 2629), (-4543, 2719), (-4521, 2765), (-4454, 2762), (-4427, 2736), (-4390, 2712), (-4369, 2716), (-4333, 2677), (-4288, 2649), (-4264, 2583), (-4248, 2543), (-4243, 2490), (-4201, 2476), (-4213, 2390), (-4257, 2383), (-4278, 2355), (-4316, 2284), (-4325, 2254), (-4392, 2395), (-4457, 2522), (-4532, 2578)]
VECINA = [(-4560, 2721), (-4611, 2636), (-4723, 2712), (-4688, 2783), (-4641, 2795)]      # Autónoma de las Américas: gfx/autonoma.js
AV = dict(A=[489423299, 939636683, 548165317], B=[331718374, 691548047])      # calzadas: la del campus y la de enfrente
ACCESO = {489423298, 528225116}      # la calle de entrada común con la Autónoma: va trazada a mano, de los bordes de vía del IGAC
AVENIDA = {331718374, 548165317, 489423299, 691548047, 939636683}

def bajar(d):
    for s in ('osm', 'igac', 'dem', 'esri'): os.makedirs(os.path.join(d, s), exist_ok=True)
    def osm(t):
        i, j = t; f = os.path.join(d, 'osm', '%d_%d.json' % t)
        if os.path.exists(f): return
        a, b = AX0 - 60 + i * 440, AY0 - 60 + j * 380
        r = pide('https://api.openstreetmap.org/api/0.6/map.json?bbox=%.6f,%.6f,%.6f,%.6f' % (LON(a), LAT(b), LON(a + 440), LAT(b + 380)), 40)
        if r: json.dump(json.loads(r)['elements'], open(f, 'w'))
    def igac(t):
        k, x, y = t; f = os.path.join(d, 'igac', '%d_%d_%d.json' % t)
        if os.path.exists(f): return
        F, off = [], 0
        while True:
            q = dict(geometry='%f,%f,%f,%f' % (LON(x), LAT(y), LON(x + 350), LAT(y + 400)), geometryType='esriGeometryEnvelope', inSR=4326, outSR=4326, spatialRel='esriSpatialRelIntersects', outFields='*', returnZ='true', geometryPrecision=7, orderByFields='OBJECTID', resultOffset=off, resultRecordCount=1000, f='json')
            r = pide(IGAC + '/%d/query?' % k + urllib.parse.urlencode(q)); r = json.loads(r) if r else {'error': 1}
            if 'error' in r: print('falta', t); return
            z = r.get('features', []); F += z
            if len(z) < 1000 and not r.get('exceededTransferLimit'): break
            off += len(z)
        json.dump(F, open(f, 'w'))
    foto = Foto(os.path.join(d, 'esri')); q = {foto.tes(x, y)[:2] for x in range(AX0 - 60, AX1 + 80, 60) for y in range(AY0 - 60, AY1 + 80, 60)}
    with ThreadPoolExecutor(8) as p:
        list(p.map(igac, [(k, x, y) for k in (8, 9, 10, 12, 13, 14, 15) for x in range(AX0 - 100, AX1 + 100, 350) for y in range(AY0 - 100, AY1 + 100, 400)])); list(p.map(foto.baja, q)); list(p.map(osm, [(i, j) for i in range(3) for j in range(2)]))
    dem = Dem(os.path.join(d, 'dem')); [dem.z(x, y) for x in range(AX0 - 200, AX1 + 300, 200) for y in range(AY0 - 200, AY1 + 300, 200)]

def main(d, salida, png=None):
    import glob, numpy as np
    from PIL import Image
    def capa(n):
        D = {}
        for f in glob.glob(os.path.join(d, 'igac', '%d_*.json' % n)):
            for a in json.load(open(f)): D[a['attributes']['OBJECTID']] = a
        return [(k, a['attributes'], [[(X(p[0]), Y(p[1]), p[2] if len(p) > 2 else None) for p in r] for r in (a['geometry'].get('rings') or a['geometry'].get('paths') or [])]) for k, a in D.items()]
    dem = Dem(os.path.join(d, 'dem'))
    # ── suelo: diferencia del IGAC con las teselas, repartida a tres escalas
    C, M = 5, 100; gx, gy = AX0 - M, AY0 - M; nx, ny = (AX1 - AX0 + 2 * M) // C, (AY1 - AY0 + 2 * M) // C
    S, N = np.zeros((ny, nx)), np.zeros((ny, nx))
    for n in (8, 9, 10, 12, 14, 15):
        for _, _, R in capa(n):
            for r in R:
                for a, b in zip(r, r[1:]):
                    if a[2] is None or b[2] is None or not (1150 < a[2] < 1350 and 1150 < b[2] < 1350) or abs(a[2] - b[2]) > 20: continue
                    m = max(1, int(math.dist(a[:2], b[:2]) / 3))
                    for k in range(m + 1):
                        t = k / m; i, j = int((a[0] + (b[0] - a[0]) * t - gx) // C), int((a[1] + (b[1] - a[1]) * t - gy) // C)
                        if 0 <= i < nx and 0 <= j < ny: S[j, i] += a[2] + (b[2] - a[2]) * t; N[j, i] += 1
    B = np.array([[dem.z(gx + (i + .5) * C, gy + (j + .5) * C) for i in range(nx)] for j in range(ny)]); hay = N > 0; R = np.where(hay, S / np.maximum(N, 1) - B, 0)
    for j, i in np.argwhere(hay):
        q = hay[max(0, j - 3):j + 4, max(0, i - 3):i + 4]; v = R[max(0, j - 3):j + 4, max(0, i - 3):i + 4][q]
        if len(v) > 4 and abs(R[j, i] - np.median(v)) > 4: hay[j, i] = False
    print('celdas con cota', int(hay.sum()))
    def gauss(A, s):
        k = np.exp(-np.arange(-int(3 * s), int(3 * s) + 1) ** 2 / (2 * s * s)); f = lambda v: np.convolve(np.pad(v, len(k) // 2), k, 'valid')
        return np.apply_along_axis(f, 0, np.apply_along_axis(f, 1, A))
    acum = np.zeros_like(B)
    for s in (16, 6, 2, .9):
        w = gauss(hay * 1., s); acum += np.where(w > 1e-9, gauss(np.where(hay, R - acum, 0), s) / np.maximum(w, 1e-9), 0) * np.minimum(1, w / .8)
    G = B + acum; H = np.zeros((NY, NX))
    for j in range(NY):
        for i in range(NX): a, b = (AX0 + i * PASO - gx) / C, (AY0 + j * PASO - gy) / C; H[j, i] = G[int(b) - 1:int(b) + 1, int(a) - 1:int(a) + 1].mean()
    print('suelo %.1f a %.1f' % (H.min(), H.max()))
    # ── usos: 1 monte, 2 ciudad, 0 potrero
    foto = Foto(os.path.join(d, 'esri')); q = {foto.tes(x, y)[:2] for x in range(AX0 - 60, AX1 + 80, 60) for y in range(AY0 - 60, AY1 + 80, 60)}; T = {t: np.asarray(Image.open(foto.ruta(t)).convert('RGB')).astype(float) for t in q if os.path.exists(foto.ruta(t))}; U = np.zeros((NY, NX), np.uint8)
    for j in range(NY):
        for i in range(NX):
            a, b, fx, fy = foto.tes(AX0 + i * PASO, AY0 + j * PASO); m = T.get((a, b))
            if m is None: continue
            u, v = int((fx - a) * 256), int((fy - b) * 256); c = m[max(0, v - 4):v + 5, max(0, u - 4):u + 5].reshape(-1, 3); l = c @ [.3, .59, .11]; r, g, z = c.mean(0); verde = g - (r + z) / 2
            U[j, i] = 1 if verde > 6 and l.mean() < 72 else 0 if verde > 8 else 2
    # ── construcciones, calles y casas
    con = []
    for k, a, RR in capa(13):
        if not RR: continue
        q = anillo([p[:2] for p in RR[0]], .15); z = [p[2] for p in RR[0] if p[2]]
        if not q or not z or abs(area(q)) < 5: continue
        c = centro(q)
        if AX0 + 20 < c[0] < AX1 - 20 and AY0 + 20 < c[1] < AY1 + 20: con.append((k, sum(z) / len(z), q, c))
    suelo = lambda x, y: float(H[min(NY - 1, max(0, round((y - AY0) / PASO))), min(NX - 1, max(0, round((x - AX0) / PASO)))])
    cam = {k: [round(z, 1)] + [[round(p[0], 1), round(p[1], 1)] for p in q] for k, z, q, c in con if dentro(*c, CAMPUS)}
    casas = [[int(max(2.8, min(30, z - min(suelo(*p) for p in q))) * 10)] + delta(q) for k, z, q, c in con if not dentro(*c, CAMPUS) and not dentro(*c, VECINA)]
    E = {}
    for f in glob.glob(os.path.join(d, 'osm', '*.json')):
        for e in json.load(open(f)): E[(e['type'], e['id'])] = e
    rampa = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (v - a) / (b - a))))
    def corre(x, y): w = max(rampa(2690, 2758, y), rampa(-4060, -3990, x)); return (x + CORRE[0] * w, y + CORRE[1] * w)
    P = {k[1]: corre(X(e['lon']), Y(e['lat'])) for k, e in E.items() if k[0] == 'node'}; vias = []; CL = dict(trunk=0, primary=0, secondary=0, tertiary=2, residential=3, unclassified=3, service=4)
    for (t, k), e in E.items():
        g = e.get('tags', {}); p = [P[n] for n in e.get('nodes', []) if n in P]
        if t != 'way' or g.get('highway') not in CL or len(p) < 2 or k in AVENIDA or k in ACCESO: continue
        if all(dentro(*q, CAMPUS) for q in p) or all(dentro(*q, VECINA) for q in p) or not any(AX0 + 15 < q[0] < AX1 - 15 and AY0 + 15 < q[1] < AY1 - 5 for q in p): continue
        vias.append([CL[g['highway']], 1 if g.get('oneway') == 'yes' else 0, int(g.get('lanes', 0) or 0), 0, k] + dm(p))
    av = {}
    for n, ids in AV.items():
        L = []
        for i in ids: L += [P[q] for q in E[('way', i)]['nodes']][1 if L else 0:]
        av[n] = [[round(p[0], 1), round(p[1], 1)] for p in L]
    print(len(cam), 'del campus', len(casas), 'casas', len(vias), 'calles')
    open(salida, 'w').write('/* Generado por tools/unilibre.py: suelo de 10 m, usos, construcciones del IGAC, casas y calles alrededor de la Universidad Libre (Belmonte).\n   Cartografía 1:1.000 del IGAC, © colaboradores de OpenStreetMap (ODbL), Terrain Tiles, foto aérea de Esri. */\nexport const UNID = ' + json.dumps(dict(x0=AX0, y0=AY0, paso=PASO, nx=NX, ny=NY, H=base64.b64encode(np.round((H - 1000) * 20).astype('<u2').tobytes()).decode(), U=base64.b64encode(U.tobytes()).decode(), con=cam, casas=casas, vias=vias, av=av), separators=(',', ':')) + ';\n')
    np.save('/tmp/ul/G.npy', G) if os.path.isdir('/tmp/ul') else None
    if png: s = np.clip((H - H.min()) / (H.max() - H.min()) * 255, 0, 255).astype(np.uint8); Image.fromarray(np.hstack([s[::-1], (U * 100)[::-1]])).resize((NX * 8, NY * 4), 0).save(png)

if __name__ == '__main__': bajar(sys.argv[2]) if sys.argv[1] == 'bajar' else main(*sys.argv[1:])
