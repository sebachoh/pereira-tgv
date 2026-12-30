#!/usr/bin/env python3
"""Avenida al estadio por La Villa (Pereira): genera src/gfx/avestadiodata.js.

De la avenida 30 de Agosto a la glorieta del obelisco y, por el ramal, a la calle 85, al lado del estadio Hernán Ramírez
Villegas. Todo público: la cartografía básica 1:1.000 del IGAC (Pereira - Dosquebradas - La Virginia).

  · el suelo, en malla de 2,5 m: los nudos con punto del IGAC cerca (vías, bordes de vía, cercas y zonas duras) valen su cota
    y los demás se relajan entre ellos (ecuación de Laplace). Se dejan fuera los bordes de los dos puentes de la 30 de Agosto
    donde vuelan sobre la avenida, los vértices sin cota y los que saltan de sus vecinos;
  · las construcciones de los costados, con la cota de su cubierta.

Las calzadas, los andenes y lo demás se digitalizaron sobre la foto aérea de Esri (World Imagery, zoom 19), que casa con los
bordes de vía del IGAC, y van escritos en src/gfx/avestadio.js.

Uso:
    python3 tools/avestadio.py bajar DIR                       # descarga el IGAC de la zona a DIR
    python3 tools/avestadio.py DIR src/gfx/avestadiodata.js    # genera el módulo de datos
"""
import sys, os, json, math, time, base64, struct, urllib.request, urllib.parse

KX, KY = 110923.05495029295, 110574.0
X = lambda lon: (lon + 75.66) * KX + 6720
Y = lambda lat: (lat - 4.84) * KY + 6360
LON = lambda x: (x - 6720) / KX - 75.66
LAT = lambda y: (y - 6360) / KY + 4.84
X0, Y0, X1, Y1, P = -3640, 2490, -3230, 3070, 2.5
NX, NY = int((X1 - X0) / P) + 1, int((Y1 - Y0) / P) + 1
IGAC = 'https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer'
CAPAS = (8, 9, 10, 13, 14)       # Via, Limite_Via, Cerca, Construccion_R, Zona_Dura
# eje del separador: origen y rumbo. s crece hacia la 30 de Agosto; o, hacia el oriente
O, U = (-3498, 2700), (.4775, .8786)
so = lambda x, y: ((x - O[0]) * U[0] + (y - O[1]) * U[1], (x - O[0]) * U[1] - (y - O[1]) * U[0])
CASAS = {28620: 'galpon', 33019: 'galpon2', 33021: 'coliseo', 28625: 'deporte', 28639: 'caseta', 32986: 'monumento', 32989: 'ventas', 28633: 'porteria', 32952: 'quiosco', 33006: 'cuarto1', 33025: 'cuarto2'}


def pide(u):
    for _ in range(12):
        try:
            r = json.loads(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'map-demo/1.0'}), timeout=60).read())
            if 'error' not in r: return r
        except Exception: pass
        time.sleep(3)
    raise SystemExit('no responde: ' + u[:140])


def bajar(d):
    os.makedirs(d, exist_ok=True)
    for c in CAPAS:
        F, off = [], 0
        while True:
            q = dict(geometry='%f,%f,%f,%f' % (LON(X0 - 60), LAT(Y0 - 50), LON(X1 + 10), LAT(Y1 + 10)), geometryType='esriGeometryEnvelope', inSR=4326, outSR=4326,
                     spatialRel='esriSpatialRelIntersects', outFields='*', returnZ='true', f='json', resultOffset=off)
            r = pide(IGAC + '/%d/query?' % c + urllib.parse.urlencode(q)); f = r['features']; F += f; off += len(f)
            if not f or not r.get('exceededTransferLimit'): break
        json.dump(F, open(os.path.join(d, '%d.json' % c), 'w')); print('igac', c, len(F))


def main(d, sal):
    lee = lambda c: json.load(open(os.path.join(d, '%d.json' % c)))
    casas = {}
    for f in lee(13):
        n = CASAS.get(f['attributes']['OBJECTID'])
        if n: casas[n] = [(X(p[0]), Y(p[1])) for p in f['geometry']['rings'][0]]
    cajas = [(min(p[0] for p in r) - 4, min(p[1] for p in r) - 4, max(p[0] for p in r) + 4, max(p[1] for p in r) + 4) for n, r in casas.items() if n not in ('galpon', 'galpon2', 'quiosco')]
    pts = []
    for c in (8, 9, 10, 14):
        for f in lee(c):
            for r in f['geometry'].get('paths', f['geometry'].get('rings', [])):
                q = [(X(p[0]), Y(p[1]), p[2] if len(p) > 2 and p[2] and 1262 < p[2] < 1330 else None) for p in r]
                for a, b in zip(q, q[1:]):
                    if a[2] is None or b[2] is None: continue
                    n = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5))
                    for k in range(n):
                        t = k / n; x, y, z = (a[i] + (b[i] - a[i]) * t for i in range(3)); s, o = so(x, y)
                        if c > 9 and -3368.5 < x < -3280 and 2548 < y < 2660: continue            # al pie del supermercado traen la cota del muro
                        if c > 9 and any(q[0] < x < q[2] and q[1] < y < q[3] for q in cajas): continue
                        if s > 296 and abs(o - 1) < 17 and z > 1301.3: continue          # los tableros de la 30 de Agosto
                        pts.append((x, y, z, f['attributes']['OBJECTID']))
    # los que saltan de sus vecinos de otras líneas
    R = {}
    for p in pts: R.setdefault((int(p[0] // 5), int(p[1] // 5)), []).append(p)
    def salta(p):
        v = sorted(q[2] for a in (-1, 0, 1) for b in (-1, 0, 1) for q in R.get((int(p[0] // 5) + a, int(p[1] // 5) + b), ()) if q[3] != p[3] and math.hypot(q[0] - p[0], q[1] - p[1]) < 4)
        return len(v) > 3 and abs(v[len(v) // 2] - p[2]) > 1.6
    n0 = len(pts); pts = [p for p in pts if not salta(p)]; print('puntos', n0, 'fuera', n0 - len(pts))
    K = {}
    for p in pts:
        i, j = round((p[0] - X0) / P), round((p[1] - Y0) / P)
        if 0 <= i < NX and 0 <= j < NY: K.setdefault(j * NX + i, []).append(p[2])
    fijo = {k: sorted(v)[len(v) // 2] for k, v in K.items()}
    # arranque: el punto más cercano; después, relajación con sobrepaso
    from collections import deque
    H = [None] * (NX * NY); Q = deque(fijo)
    for k, z in fijo.items(): H[k] = z
    while Q:
        k = Q.popleft(); i, j = k % NX, k // NX
        for a, b in ((i - 1, j), (i + 1, j), (i, j - 1), (i, j + 1)):
            if 0 <= a < NX and 0 <= b < NY and H[b * NX + a] is None: H[b * NX + a] = H[k]; Q.append(b * NX + a)
    lib = [k for k in range(NX * NY) if k not in fijo]
    for _ in range(420):
        for k in lib:
            i, j = k % NX, k // NX; m = [H[b * NX + a] for a, b in ((i - 1, j), (i + 1, j), (i, j - 1), (i, j + 1)) if 0 <= a < NX and 0 <= b < NY]
            H[k] += 1.75 * (sum(m) / len(m) - H[k])
    print('nudos', NX * NY, 'con cota', len(fijo), 'de %.1f a %.1f' % (min(H), max(H)))
    casas = {}
    for f in lee(13):
        n = CASAS.get(f['attributes']['OBJECTID'])
        if not n: continue
        r = f['geometry']['rings'][0]; Z = sorted(p[2] for p in r if len(p) > 2 and p[2] and p[2] > 1262); q = [(round(X(p[0]), 1), round(Y(p[1]), 1)) for p in r[:-1]]
        if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(q, q[1:] + q[:1])) < 0: q.reverse()
        casas[n] = dict(z=round(Z[len(Z) // 2], 1), P=q)
    print({k: (v['z'], len(v['P'])) for k, v in casas.items()})
    hz = base64.b64encode(struct.pack('<%dH' % (NX * NY), *[round((h - 1200) * 100) for h in H])).decode()
    with open(sal, 'w', encoding='utf-8') as f:
        f.write('/* Avenida al estadio por La Villa (Pereira): lo escribe tools/avestadio.py; no se edita a mano.\n   H: cota del suelo cada 2,5 m (uint16, centímetros sobre 1 200 m). casas: contorno y cota de la cubierta. Cartografía 1:1.000 del IGAC. */\n')
        f.write('export const AVE_DATA = {\n  x0: %d, y0: %d, paso: %s, nx: %d, ny: %d,\n  casas: %s,\n  H: "%s"\n};\n' % (X0, Y0, P, NX, NY, json.dumps(casas, separators=(',', ':')), hz))
    print(sal, os.path.getsize(sal) // 1024, 'KB')


if __name__ == '__main__':
    if len(sys.argv) < 3: raise SystemExit(__doc__)
    bajar(sys.argv[2]) if sys.argv[1] == 'bajar' else main(sys.argv[1], sys.argv[2])
