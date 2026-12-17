#!/usr/bin/env python3
"""Aeropuerto Internacional Matecaña (Pereira) y su entorno: genera src/gfx/matecanadata.js.

El aeropuerto queda al occidente, fuera del mapa del juego (entre 1,1 y 3,1 km más allá de su borde), así que este
anexo trae su propio suelo, sus calles y sus casas. Tres fuentes, todas públicas:

  · OpenStreetMap (© colaboradores, ODbL), por la API 0.6: pista, calles de rodaje, plataforma, puestos, terminal,
    hangares, calles, edificios, cercas, ríos, bosques y usos del suelo.
  · Cartografía básica 1:1.000 del IGAC (Pereira - Dosquebradas - La Virginia), servicio de mapas público: vías, bordes
    de vía, cercas, drenajes y zonas duras, todas con cota; y las construcciones, con la cota de su cubierta.
  · Terrain Tiles (formato terrarium, AWS Open Data), para el relieve donde el IGAC no dice nada.

Uso:
    python3 tools/matecana.py bajar DIR                       # descarga todo a DIR/osm, DIR/igac y DIR/dem
    python3 tools/matecana.py DIR src/gfx/matecanadata.js     # genera el módulo de datos (opcional: un PNG de control)

El suelo es una malla de 10 m: el relieve de las teselas, corregido con la diferencia que le encuentran los puntos con
cota del IGAC (media ponderada por distancia, a dos escalas). Sobre los pavimentos del campo de vuelo (la «zona dura» de
la pista, las calles de rodaje y la plataforma) el suelo sale solo de las cotas de sus bordes, para que quede liso.
"""
import sys, os, json, math, time, base64, struct, urllib.request, urllib.parse
from array import array

KX, KY = 110923.05495029295, 110574.0
X = lambda lon: (lon + 75.66) * KX + 6720
Y = lambda lat: (lat - 4.84) * KY + 6360
LON = lambda x: (x - 6720) / KX - 75.66
LAT = lambda y: (y - 6360) / KY + 4.84
# el anexo: de la línea x = -3680 al borde del mapa, y de y = 2460 a 4560 (líneas de la malla lejana, de 300 m)
AX0, AY0, AX1, AY1, PASO = -3680, 2460, 0, 4560, 10
NX, NY = (AX1 - AX0) // PASO + 1, (AY1 - AY0) // PASO + 1
BBOX = (-75.7545, 4.8030, -75.7200, 4.8225)   # oeste, sur, este, norte
UA = {'User-Agent': 'map-demo/1.0'}
IGAC = 'https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer'
CAPAS = (8, 9, 10, 12, 13, 14, 15)   # Via, Limite_Via, Cerca, Drenaje_L, Construccion_R, Zona_Dura, Drenaje_R
ZOOM = 14


# ───────── descarga ─────────
def pide(url, t=120):
    for _ in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=t).read()
        except urllib.error.HTTPError as e:
            if e.code == 400: raise
            time.sleep(4)
        except Exception: time.sleep(4)
    raise SystemExit('no responde: ' + url)

def bajar(d):
    for s in ('osm', 'igac', 'dem'): os.makedirs(os.path.join(d, s), exist_ok=True)
    w, s, e, n = BBOX; vistos, todo = set(), []
    def tesela(a, b, c, dd, prof=0):
        try: return json.loads(pide('https://api.openstreetmap.org/api/0.6/map.json?bbox=%.6f,%.6f,%.6f,%.6f' % (a, b, c, dd))).get('elements', [])
        except urllib.error.HTTPError:   # demasiados nodos: se parte en cuatro
            if prof > 3: raise
            mx, my = (a + c) / 2, (b + dd) / 2; r = []
            for q in ((a, b, mx, my), (mx, b, c, my), (a, my, mx, dd), (mx, my, c, dd)): r += tesela(*q, prof + 1)
            return r
    for i in range(3):
        for j in range(2):
            for el in tesela(w + (e - w) * i / 3, s + (n - s) * j / 2, w + (e - w) * (i + 1) / 3, s + (n - s) * (j + 1) / 2):
                k = (el['type'], el['id'])
                if k not in vistos: vistos.add(k); todo.append(el)
            time.sleep(1)
    json.dump({'elements': todo}, open(os.path.join(d, 'osm', 'zona.json'), 'w')); print('osm', len(todo))
    for capa in CAPAS:
        feats, off = [], 0
        while True:
            q = dict(geometry='%f,%f,%f,%f' % BBOX, geometryType='esriGeometryEnvelope', inSR=4326, outSR=4326, spatialRel='esriSpatialRelIntersects', outFields='*', returnZ='true', geometryPrecision=7, orderByFields='OBJECTID', resultOffset=off, resultRecordCount=2000, f='json')
            r = json.loads(pide(IGAC + '/%d/query?' % capa + urllib.parse.urlencode(q))); f = r.get('features', []); feats += f
            if len(f) < 2000 and not r.get('exceededTransferLimit'): break
            off += len(f)
        json.dump(feats, open(os.path.join(d, 'igac', 'capa%d.json' % capa), 'w')); print('igac', capa, len(feats))
    Dem(os.path.join(d, 'dem')).z(AX0, AY0)


class Dem:
    def __init__(s, d): s.d, s.n, s.T = d, 2 ** ZOOM, {}
    def tes(s, tx, ty):
        if (tx, ty) not in s.T:
            from PIL import Image
            f = os.path.join(s.d, '%d_%d_%d.png' % (ZOOM, tx, ty))
            if not os.path.exists(f): open(f, 'wb').write(pide('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/%d/%d/%d.png' % (ZOOM, tx, ty), 60))
            s.T[(tx, ty)] = Image.open(f).convert('RGB').load()
        return s.T[(tx, ty)]
    def px(s, gx, gy): r, g, b = s.tes(gx // 256, gy // 256)[gx % 256, gy % 256]; return r * 256 + g + b / 256 - 32768
    def z(s, x, y):
        fx = (LON(x) + 180) / 360 * s.n * 256 - .5; fy = (1 - math.asinh(math.tan(math.radians(LAT(y)))) / math.pi) / 2 * s.n * 256 - .5
        ix, iy = math.floor(fx), math.floor(fy); u, v = fx - ix, fy - iy
        return (s.px(ix, iy) * (1 - u) + s.px(ix + 1, iy) * u) * (1 - v) + (s.px(ix, iy + 1) * (1 - u) + s.px(ix + 1, iy + 1) * u) * v


# ───────── geometría ─────────
def area(P): return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(P, P[1:] + P[:1])) / 2
def centro(P): return (sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P))
def dentro(x, y, P):
    c = False; j = len(P) - 1
    for i in range(len(P)):
        a, b = P[i], P[j]
        if (a[1] > y) != (b[1] > y) and x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]: c = not c
        j = i
    return c
def dp(P, tol):   # Douglas-Peucker
    if len(P) < 3: return P[:]
    keep = [False] * len(P); keep[0] = keep[-1] = True; st = [(0, len(P) - 1)]
    while st:
        a, b = st.pop(); ax, ay = P[a][0], P[a][1]; dx, dy = P[b][0] - ax, P[b][1] - ay; L = math.hypot(dx, dy) or 1; m, k = 0, -1
        for i in range(a + 1, b):
            d = abs((P[i][0] - ax) * dy - (P[i][1] - ay) * dx) / L
            if d > m: m, k = d, i
        if m > tol: keep[k] = True; st += [(a, k), (k, b)]
    return [p for p, q in zip(P, keep) if q]
def anillo(P, tol):   # contorno cerrado sin el punto repetido, simplificado y antihorario
    if len(P) > 1 and P[0] == P[-1]: P = P[:-1]
    if len(P) < 3: return None
    k = max(range(len(P)), key=lambda i: (P[i][0] - P[0][0]) ** 2 + (P[i][1] - P[0][1]) ** 2)
    Q = dp(P[:k + 1], tol)[:-1] + dp(P[k:] + [P[0]], tol)[:-1]
    if len(Q) < 3: return None
    return Q if area(Q) > 0 else Q[::-1]
def dm(P): return [int(round(v * 10)) for p in P for v in p[:2]]
def delta(P):   # primer punto en decímetros y los demás como diferencias
    q = dm(P); return q[:2] + [q[i] - q[i - 2] for i in range(2, len(q))]
def relleno(P, x0, y0, paso, nx, ny, hecho):   # barrido de un polígono (par-impar) sobre una malla; hecho(i, j)
    ys = [p[1] for p in P]; j0 = max(0, math.ceil((min(ys) - y0) / paso)); j1 = min(ny - 1, math.floor((max(ys) - y0) / paso)); n = len(P)
    for j in range(j0, j1 + 1):
        y = y0 + j * paso + 1e-6; xs = []
        for k in range(n):
            a, b = P[k], P[(k + 1) % n]
            if (a[1] > y) != (b[1] > y): xs.append(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]))
        xs.sort()
        for k in range(0, len(xs) - 1, 2):
            for i in range(max(0, math.ceil((xs[k] - x0) / paso)), min(nx - 1, math.floor((xs[k + 1] - x0) / paso)) + 1): hecho(i, j)


def main(d, salida, png=None):
    t0 = time.time(); osm = json.load(open(os.path.join(d, 'osm', 'zona.json')))['elements']
    N = {e['id']: (X(e['lon']), Y(e['lat'])) for e in osm if e['type'] == 'node' and 'lon' in e}
    NT = [e for e in osm if e['type'] == 'node' and e.get('tags')]
    WY = {e['id']: e for e in osm if e['type'] == 'way'}
    RL = [e for e in osm if e['type'] == 'relation']
    pts = lambda w: [N[n] for n in w.get('nodes', []) if n in N]
    capa = lambda n: json.load(open(os.path.join(d, 'igac', 'capa%d.json' % n)))
    partes = lambda f: (f['geometry'].get('rings') or f['geometry'].get('paths') or [])
    P3 = lambda r: [(X(p[0]), Y(p[1]), p[2] if len(p) > 2 else None) for p in r]
    dem = Dem(os.path.join(d, 'dem')); enA = lambda x, y, m=0: AX0 - m <= x <= AX1 + m and AY0 - m <= y <= AY1 + m
    def unir(ids):   # anillos a partir de vías sueltas que se tocan por los extremos
        S = [list(WY[i]['nodes']) for i in ids if i in WY]; R = []
        while S:
            r = S.pop(0); ok = True
            while r[0] != r[-1] and ok:
                ok = False
                for k, s in enumerate(S):
                    if s[0] == r[-1]: r += s[1:]; S.pop(k); ok = True; break
                    if s[-1] == r[-1]: r += s[-2::-1]; S.pop(k); ok = True; break
            R.append([N[n] for n in r if n in N])
        return R

    # ── puentes de OpenStreetMap: sus cotas del IGAC son las del tablero, no las del suelo
    PU = {}
    for w in WY.values():
        t = w.get('tags', {})
        if t.get('bridge') and t.get('bridge') != 'no' and 'highway' in t:
            P = pts(w)
            for a, b in zip(P, P[1:]):
                m = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / 6))
                for k in range(m + 1): PU.setdefault((int((a[0] + (b[0] - a[0]) * k / m) // 12), int((a[1] + (b[1] - a[1]) * k / m) // 12)), 1)
    enPuente = lambda x, y: any((int(x // 12) + i, int(y // 12) + j) in PU for i in (-1, 0, 1) for j in (-1, 0, 1))

    # ── pavimentos del campo de vuelo (zona dura del IGAC): pista y rodajes (tipo 2, con las isletas como huecos) y plataformas (tipo 4)
    ZD = capa(14); PAV = []; pav_pts = []
    for f in ZD:
        R = [P3(r) for r in partes(f)]
        if not R: continue
        cx, cy = centro(R[0]); tipo = f['attributes'].get('ZDTipo')
        if not (-3300 < cx < -900 and 2850 < cy < 3900): continue
        for r in R:
            if abs(area(r)) < 150: continue
            campo = (tipo == 2 or (tipo == 4 and abs(area(r)) > 3000)) and -3300 < centro(r)[0] < -1000 and 2900 < centro(r)[1] < 3720
            q = anillo([(p[0], p[1]) for p in r], .25)
            if q: PAV.append({'t': tipo, 'c': 1 if campo else 0, 'a': round(abs(area(r))), 'P': q, 'id': f['attributes']['OBJECTID']})
            if campo:
                for a, b in zip(r, r[1:]):
                    if a[2] is None or b[2] is None or not (1250 < a[2] < 1420 and 1250 < b[2] < 1420): continue
                    m = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / 4))
                    for k in range(m + 1): pav_pts.append((a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m, a[2] + (b[2] - a[2]) * k / m))
    # junto a los edificios el IGAC tomó la cota del alero, no la del piso: fuera lo que sobresale de sus vecinos
    def limpio(P):
        out = []
        for p in P:
            v = sorted(q[2] for q in P if abs(q[0] - p[0]) < 70 and abs(q[1] - p[1]) < 70)
            if v[len(v) // 4] - 3 < p[2] < v[len(v) // 4] + 2.2: out.append(p)
        return out
    pav_pts = limpio(pav_pts)
    # el contorno mayor de tipo 2 es el pavimento; los otros anillos del mismo objeto son sus isletas de pasto
    mayor = max((p for p in PAV if p['t'] == 2), key=lambda p: p['a'])
    for p in PAV:
        p['h'] = 1 if p['t'] == 2 and p is not mayor and p['id'] == mayor['id'] else 0
    # máscara del pavimento a 2 m
    MX0, MY0, MP = -3320, 2880, 2; MNX, MNY = (2360 // MP) + 1, (900 // MP) + 1; MK = bytearray(MNX * MNY)
    def pon(v): return lambda i, j: MK.__setitem__(j * MNX + i, v)
    for p in PAV:
        if p['c'] and not p['h']: relleno(p['P'], MX0, MY0, MP, MNX, MNY, pon(1))
    for p in PAV:
        if p['h']: relleno(p['P'], MX0, MY0, MP, MNX, MNY, pon(0))
    for w in WY.values():   # y la plataforma de hoy (OpenStreetMap), que ya ocupa el solar de la terminal vieja
        if w.get('tags', {}).get('aeroway') == 'apron': relleno(pts(w)[:-1], MX0, MY0, MP, MNX, MNY, pon(1))
    def cubre(x, y, r=10):   # 1 sobre el pavimento, baja a 0 a r metros de su borde
        i, j, k = int(round((x - MX0) / MP)), int(round((y - MY0) / MP)), int(r / MP)
        if i < -k or j < -k or i >= MNX + k or j >= MNY + k: return 0
        s = n = 0
        for b in range(j - k, j + k + 1):
            if b < 0 or b >= MNY: n += 2 * k + 1; continue
            for a in range(i - k, i + k + 1):
                n += 1
                if 0 <= a < MNX: s += MK[b * MNX + a]
        return min(1, 2 * s / n)

    # ── puntos con cota del IGAC, en celdas de 5 m (media de la diferencia con el relieve de las teselas)
    C5 = 5; GX0, GY0 = AX0 - 150, AY0 - 150; GNX, GNY = (AX1 - AX0 + 300) // C5, (AY1 - AY0 + 300) // C5
    S1 = array('f', bytes(4 * GNX * GNY)); N1 = array('f', bytes(4 * GNX * GNY)); usados = 0
    for n in (8, 9, 10, 12, 14, 15):
        for f in (ZD if n == 14 else capa(n)):
            for r in partes(f):
                r = P3(r)
                for a, b in zip(r, r[1:]):
                    if a[2] is None or b[2] is None or not (1150 < a[2] < 1500 and 1150 < b[2] < 1500) or abs(a[2] - b[2]) > 25: continue
                    L = math.hypot(b[0] - a[0], b[1] - a[1]); m = max(1, int(L / 4))
                    for k in range(m + 1):
                        x, y, z = a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m, a[2] + (b[2] - a[2]) * k / m
                        i, j = int((x - GX0) // C5), int((y - GY0) // C5)
                        if i < 0 or j < 0 or i >= GNX or j >= GNY: continue
                        if n in (8, 9) and enPuente(x, y): continue
                        if cubre(x, y, 4) > .99: continue   # lo de encima del pavimento va por su cuenta
                        S1[j * GNX + i] += z; N1[j * GNX + i] += 1; usados += 1
    cel = 0
    for k in range(GNX * GNY):
        if N1[k]:
            i, j = k % GNX, k // GNX; r = S1[k] / N1[k] - dem.z(GX0 + (i + .5) * C5, GY0 + (j + .5) * C5)
            if abs(r) > 45: N1[k] = 0; continue
            S1[k] = r; N1[k] = min(N1[k], 3); cel += 1
    print('puntos del IGAC', usados, 'celdas', cel, 'pavimento', len(pav_pts), '%.0f s' % (time.time() - t0))
    # quita las celdas que desentonan con sus vecinas (cotas sueltas mal tomadas)
    for k in range(GNX * GNY):
        if not N1[k]: continue
        i, j = k % GNX, k // GNX; v = sorted(S1[b * GNX + a] for b in range(max(0, j - 3), min(GNY, j + 4)) for a in range(max(0, i - 3), min(GNX, i + 4)) if N1[b * GNX + a])
        if len(v) >= 5 and abs(S1[k] - v[len(v) // 2]) > 9: N1[k] = -1
    for k in range(GNX * GNY):
        if N1[k] < 0: N1[k] = 0
    # escala regional: celdas de 20 m
    C20 = 20; RNX, RNY = GNX // 4 + 1, GNY // 4 + 1; S2 = array('f', bytes(4 * RNX * RNY)); N2 = array('f', bytes(4 * RNX * RNY))
    for k in range(GNX * GNY):
        if N1[k]: q = (k // GNX // 4) * RNX + (k % GNX) // 4; S2[q] += S1[k] * N1[k]; N2[q] += N1[k]
    K2 = [[math.exp(-((a + .5) ** 2 + (b + .5) ** 2) * 400 / (2 * 55 ** 2)) for a in range(-7, 7)] for b in range(-7, 7)]
    REG = array('f', bytes(4 * RNX * RNY)); RW = array('f', bytes(4 * RNX * RNY))   # en las esquinas de las celdas de 20 m
    for j in range(RNY):
        for i in range(RNX):
            s = w = 0
            for b in range(-7, 7):
                jj = j + b
                if jj < 0 or jj >= RNY: continue
                row = K2[b + 7]; o = jj * RNX
                for a in range(-7, 7):
                    ii = i + a
                    if 0 <= ii < RNX and N2[o + ii]: s += row[a + 7] * S2[o + ii]; w += row[a + 7] * N2[o + ii]
            REG[j * RNX + i] = s / w if w else 0; RW[j * RNX + i] = w
    def regional(x, y):
        fx, fy = (x - GX0) / C20, (y - GY0) / C20; i, j = min(RNX - 2, max(0, int(fx))), min(RNY - 2, max(0, int(fy))); u, v = min(1, max(0, fx - i)), min(1, max(0, fy - j)); k = j * RNX + i
        r = (REG[k] * (1 - u) + REG[k + 1] * u) * (1 - v) + (REG[k + RNX] * (1 - u) + REG[k + RNX + 1] * u) * v
        w = (RW[k] * (1 - u) + RW[k + 1] * u) * (1 - v) + (RW[k + RNX] * (1 - u) + RW[k + RNX + 1] * u) * v
        return r, w
    K1 = [[math.exp(-((a + .5) ** 2 + (b + .5) ** 2) * 25 / (2 * 11 ** 2)) for a in range(-6, 6)] for b in range(-6, 6)]
    # pavimento: celdas de 5 m con la cota de sus bordes
    SP = array('f', bytes(4 * GNX * GNY)); NP = array('f', bytes(4 * GNX * GNY))
    for x, y, z in pav_pts:
        i, j = int((x - GX0) // C5), int((y - GY0) // C5)
        if 0 <= i < GNX and 0 <= j < GNY: SP[j * GNX + i] += z; NP[j * GNX + i] += 1
    KP = [[math.exp(-((a + .5) ** 2 + (b + .5) ** 2) * 25 / (2 * 26 ** 2)) for a in range(-16, 16)] for b in range(-16, 16)]
    def liso(x, y):   # cota del pavimento: media de las cotas de sus bordes
        i0, j0 = int(round((x - GX0) / C5)), int(round((y - GY0) / C5)); s = w = 0
        for b in range(-16, 16):
            jj = j0 + b
            if jj < 0 or jj >= GNY: continue
            row = KP[b + 16]; o = jj * GNX
            for a in range(-16, 16):
                ii = i0 + a
                if 0 <= ii < GNX and NP[o + ii]: s += row[a + 16] * SP[o + ii]; w += row[a + 16] * NP[o + ii]
        return s / w if w > 1e-6 else None

    # ── la malla del suelo
    H = [0.0] * (NX * NY); M = [0.0] * (NX * NY)
    for j in range(NY):
        y = AY0 + j * PASO; j0 = (y - GY0) // C5
        for i in range(NX):
            x = AX0 + i * PASO; i0 = (x - GX0) // C5; s = w = 0
            for b in range(-6, 6):
                row = K1[b + 6]; o = (j0 + b) * GNX + i0
                for a in range(-6, 6):
                    n = N1[o + a]
                    if n: s += row[a + 6] * n * S1[o + a]; w += row[a + 6] * n
            rr, rw = regional(x, y); wr = .06 * min(rw, 4)
            res = (s + wr * rr) / (w + wr + .03)
            z = dem.z(x, y) + res; m = cubre(x, y)
            if m > 0:
                zp = liso(x, y)
                if zp is not None: z = z + (zp - z) * m
                else: m = 0
            H[j * NX + i] = z; M[j * NX + i] = m
    # un pase de suavizado fuera del pavimento
    H2 = H[:]
    for j in range(1, NY - 1):
        for i in range(1, NX - 1):
            k = j * NX + i
            if M[k] >= 1: continue
            a = (H[k] * 4 + (H[k - 1] + H[k + 1] + H[k - NX] + H[k + NX]) * 2 + H[k - NX - 1] + H[k - NX + 1] + H[k + NX - 1] + H[k + NX + 1]) / 16
            H2[k] = a + (H[k] - a) * M[k]
    H = H2; print('suelo %.0f s' % (time.time() - t0), 'cotas', round(min(H), 1), round(max(H), 1))
    def suelo(x, y):
        fx, fy = min(NX - 1.001, max(0, (x - AX0) / PASO)), min(NY - 1.001, max(0, (y - AY0) / PASO)); i, j = int(fx), int(fy); u, v = fx - i, fy - j; k = j * NX + i
        return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + NX] * (1 - u) + H[k + NX + 1] * u) * v

    # ── usos del suelo por nodo: 0 potrero · 1 bosque · 2 ciudad · 3 pasto del aeropuerto · 4 prado (cementerio, parques) · 5 río
    U = bytearray(NX * NY); marca = lambda v: (lambda i, j: U.__setitem__(j * NX + i, v))
    def polis(cond):
        out = []
        for w in WY.values():
            if cond(w.get('tags', {})) and len(w.get('nodes', [])) > 3 and w['nodes'][0] == w['nodes'][-1]: out.append(pts(w)[:-1])
        for r in RL:
            if cond(r.get('tags', {})): out += [q[:-1] for q in unir([m['ref'] for m in r['members'] if m['type'] == 'way' and m.get('role') != 'inner']) if len(q) > 3]
        return out
    for P in polis(lambda t: t.get('landuse') in ('residential', 'commercial', 'retail', 'industrial', 'garages', 'military', 'construction')): relleno(P, AX0, AY0, PASO, NX, NY, marca(2))
    for P in polis(lambda t: t.get('landuse') in ('cemetery', 'grass', 'village_green', 'recreation_ground') or t.get('leisure') in ('park', 'pitch', 'stadium')): relleno(P, AX0, AY0, PASO, NX, NY, marca(4))
    aer = polis(lambda t: t.get('aeroway') == 'aerodrome'); perimetro = max(aer, key=lambda P: abs(area(P))) if aer else []
    if perimetro: relleno(perimetro, AX0, AY0, PASO, NX, NY, marca(3))
    for P in polis(lambda t: t.get('natural') in ('wood', 'scrub') or t.get('landuse') == 'forest'): relleno(P, AX0, AY0, PASO, NX, NY, marca(1))

    # ── edificios: planta de OpenStreetMap y altura por la cota de cubierta del IGAC
    CO = []
    for f in capa(13):
        for r in partes(f):
            r = P3(r); zs = sorted(p[2] for p in r if p[2] is not None and 1150 < p[2] < 1500)
            if len(r) > 3 and zs: CO.append(([(p[0], p[1]) for p in r], zs[len(zs) // 2], zs[-1], centro(r)))
    IC = {}
    for k, c in enumerate(CO): IC.setdefault((int(c[3][0] // 40), int(c[3][1] // 40)), []).append(k)
    def cubierta(x, y):
        for a in range(-2, 3):
            for b in range(-2, 3):
                for k in IC.get((int(x // 40) + a, int(y // 40) + b), []):
                    if dentro(x, y, CO[k][0]): return k
        return -1
    AERO = lambda x, y: -2650 < x < -1550 and 3380 < y < 3720   # los edificios del aeropuerto van aparte, con su nombre
    casas, edif, visto = [], [], set(); term = set()
    for r in RL:
        if r.get('tags', {}).get('aeroway') == 'terminal': term |= {m['ref'] for m in r['members']}
    bld = [(w['id'], w.get('tags', {}), pts(w)) for w in WY.values() if 'building' in w.get('tags', {}) and w['id'] not in term]
    for r in RL:
        t = r.get('tags', {})
        if 'building' in t and t.get('aeroway') != 'terminal':
            for q in unir([m['ref'] for m in r['members'] if m['type'] == 'way' and m.get('role') != 'inner']): bld.append((r['id'], t, q))
    for wid, t, P in bld:
        q = anillo(P, .35)
        if not q or abs(area(q)) < 9: continue
        cx, cy = centro(q)
        if not enA(cx, cy, -15) or cx > -6: continue
        k = cubierta(cx, cy); zg = suelo(cx, cy); h = None
        if k >= 0: visto.add(k); h = CO[k][1] - zg
        if h is None or h < 2.4 or h > 60:
            try: h = float(t.get('building:levels', '')) * 3.1 + .6
            except ValueError: h = 3.4 + (6 if abs(area(q)) > 900 else 3.2 if abs(area(q)) > 160 else 0) * ((wid * 7919 % 97) / 97)
        h = max(2.6, min(h, 60))
        if AERO(cx, cy) and (abs(area(q)) > 60 or 'aeroway' in t or 'name' in t):
            edif.append({'id': wid, 'n': t.get('name', t.get('aeroway', t.get('amenity', t.get('building', '')))), 'h': round(h, 1), 'zt': round(CO[k][2], 1) if k >= 0 else 0, 'P': [round(v, 1) for p in q for v in p]})
        else: casas.append([int(round(h * 10))] + delta(q))
    extra = 0
    for k, c in enumerate(CO):   # manzanas que solo trae el IGAC
        if k in visto: continue
        q = anillo(c[0], .5)
        if not q or abs(area(q)) < 30 or abs(area(q)) > 2500: continue
        cx, cy = centro(q)
        if not enA(cx, cy, -15) or cx > -6 or AERO(cx, cy): continue
        h = c[1] - suelo(cx, cy)
        if 2.4 < h < 40: casas.append([int(round(h * 10))] + delta(q)); extra += 1
    for c in casas:   # donde hay casas, el suelo es de ciudad
        i, j = int(round((c[1] / 10 - AX0) / PASO)), int(round((c[2] / 10 - AY0) / PASO))
        for b in range(max(0, j - 1), min(NY, j + 2)):
            for a in range(max(0, i - 1), min(NX, i + 2)):
                if U[b * NX + a] in (0, 1): U[b * NX + a] = 2
    print('edificios', len(casas), '(del IGAC solo', extra, ') del aeropuerto', len(edif))

    # ── calles
    CLS = {'motorway': 0, 'trunk': 0, 'primary': 0, 'motorway_link': 1, 'trunk_link': 1, 'primary_link': 1, 'secondary': 2, 'secondary_link': 2, 'tertiary': 3, 'tertiary_link': 3, 'residential': 4, 'unclassified': 4, 'living_street': 4, 'service': 5, 'track': 6, 'pedestrian': 7, 'footway': 7, 'path': 7, 'steps': 7, 'cycleway': 7}
    vias = []
    for w in WY.values():
        t = w.get('tags', {}); c = CLS.get(t.get('highway'))
        if c is None or t.get('tunnel') in ('yes', 'culvert') or t.get('area') == 'yes': continue
        P = pts(w)
        if c == 7 and not any(-2400 < p[0] < -1500 and 3450 < p[1] < 3850 for p in P): continue   # sendas: solo las del aeropuerto
        puente = 1 if t.get('bridge') and t.get('bridge') != 'no' else 0
        try: carr = int(t.get('lanes', '0'))
        except ValueError: carr = 0
        try: capa_ = int(t.get('layer', '0'))
        except ValueError: capa_ = 0
        fl = (1 if t.get('oneway') == 'yes' or t.get('junction') == 'roundabout' else 0) | puente << 1 | (4 if t.get('junction') == 'roundabout' else 0)
        tramo = []
        def cierra():
            if len(tramo) > 1:
                q = dp(tramo, .5 if c < 7 else .3)
                if len(q) > 1: vias.append([c, fl, carr, capa_, w['id']] + dm(q))
            tramo.clear()
        for a, b in zip(P, P[1:]):   # se recorta en el borde del mapa (x = 0) y del anexo
            ina, inb = a[0] < 0 and enA(*a, 0), b[0] < 0 and enA(*b, 0)
            if ina and not tramo: tramo.append(a)
            if ina and inb: tramo.append(b)
            elif ina != inb:
                lo, hi = (0.0, 1.0)
                for _ in range(24):
                    m = (lo + hi) / 2; x, y = a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m
                    if (x < 0 and enA(x, y, 0)) == ina: lo = m
                    else: hi = m
                x, y = a[0] + (b[0] - a[0]) * lo, a[1] + (b[1] - a[1]) * lo
                if ina: tramo.append((x, y)); cierra()
                else: tramo.extend([(x, y), b])
        cierra()
    print('calles', len(vias), 'puentes', sum(1 for v in vias if v[1] & 2))

    # ── lo del aeropuerto
    AE = {'pista': [], 'rodajes': [], 'plataforma': [], 'puestos': [], 'puertas': [], 'esperas': [], 'mangas': [], 'papi': [], 'luces': [], 'terminal': []}
    for w in WY.values():
        t = w.get('tags', {}); a = t.get('aeroway')
        if a == 'runway': AE['pista'].append({'ref': t.get('ref', ''), 'ancho': float(t.get('width', 45)), 'P': [round(v, 1) for p in pts(w) for v in p]})
        elif a == 'taxiway': AE['rodajes'].append([t.get('ref', ''), float(t.get('width', 0) or 0), w['id']] + [round(v, 1) for p in pts(w) for v in p])
        elif a == 'apron': AE['plataforma'].append([round(v, 1) for p in pts(w)[:-1] for v in p])
        elif a == 'parking_position': AE['puestos'].append([t.get('ref', '')] + [round(v, 1) for p in pts(w) for v in p])
    for e in NT:
        t = e['tags']; a = t.get('aeroway'); p = [round(X(e['lon']), 1), round(Y(e['lat']), 1)]
        if a == 'gate': AE['puertas'].append([t.get('ref', '')] + p)
        elif a == 'holding_position': AE['esperas'].append(p)
        elif a == 'windsock': AE['mangas'].append(p)
        elif a == 'papi': AE['papi'].append(p)
        elif a == 'navigationaid': AE['luces'].append(p)
        elif a == 'parking_position': AE['puestos'].append([t.get('ref', '')] + p)
    for r in RL:
        if r.get('tags', {}).get('aeroway') == 'terminal':
            for q in unir([m['ref'] for m in r['members'] if m['type'] == 'way']): AE['terminal'].append([round(v, 1) for p in (q[:-1] if q[0] == q[-1] else q) for v in p])
    AE['perimetro'] = [round(v, 1) for p in (anillo(perimetro, 1.0) or []) for v in p]
    AE['pavimento'] = [[p['t'], p['c'], p['h']] + [round(v, 1) for q in p['P'] for v in q] for p in PAV]

    # ── cercas, ríos, árboles, parqueaderos y canchas
    cercas = []
    for w in WY.values():
        t = w.get('tags', {})
        if t.get('barrier') in ('fence', 'wall', 'retaining_wall'):
            P = [p for p in pts(w) if p[0] < 0 and enA(*p, 0)]
            if len(P) > 1 and any(-3350 < p[0] < -900 and 2850 < p[1] < 3900 for p in P): cercas.append([{'fence': 0, 'wall': 1, 'retaining_wall': 2}[t['barrier']]] + dm(dp(P, .4)))
    for f in capa(10):   # y las del IGAC alrededor del campo de vuelo
        for r in partes(f):
            P = [(p[0], p[1]) for p in P3(r) if p[0] < 0]
            if len(P) > 1 and all(-3350 < p[0] < -900 and 2850 < p[1] < 3900 for p in P) and sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(P, P[1:])) > 25: cercas.append([3 + (f['attributes'].get('CeTipo') or 0)] + dm(dp(P, .5)))
    rios = []
    for w in WY.values():
        t = w.get('tags', {})
        if t.get('waterway') in ('river', 'stream', 'canal') and t.get('tunnel') != 'culvert':
            P = [p for p in pts(w) if p[0] < 0 and enA(*p, 0)]
            if len(P) > 1:
                rios.append([0 if t['waterway'] == 'river' else 1] + dm(dp(P, 1.0)))
                if t['waterway'] == 'river':
                    for a, b in zip(P, P[1:]):
                        m = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / 5))
                        for k in range(m + 1):
                            i, j = int(round((a[0] + (b[0] - a[0]) * k / m - AX0) / PASO)), int(round((a[1] + (b[1] - a[1]) * k / m - AY0) / PASO))
                            if 0 <= i < NX and 0 <= j < NY: U[j * NX + i] = 5
    arboles = [v for e in NT if e['tags'].get('natural') == 'tree' and X(e['lon']) < -2 and enA(X(e['lon']), Y(e['lat']), -10) for v in (int(round(X(e['lon']) * 10)), int(round(Y(e['lat']) * 10)))]
    parq = [dm(q) for q in (anillo(P, .4) for P in polis(lambda t: t.get('amenity') == 'parking')) if q and centro(q)[0] < -5 and enA(*centro(q), -10) and abs(area(q)) > 120]
    canchas = [dm(q) for q in (anillo(P, .3) for P in polis(lambda t: t.get('leisure') == 'pitch')) if q and centro(q)[0] < -5 and enA(*centro(q), -10) and abs(area(q)) > 100]
    cemen = [dm(q) for q in (anillo(P, .8) for P in polis(lambda t: t.get('landuse') == 'cemetery')) if q]

    b64 = lambda b: base64.b64encode(bytes(b)).decode()
    hh = struct.pack('<%dH' % (NX * NY), *[max(0, min(65535, int(round((z - 1000) * 10)))) for z in H])
    j = lambda o: json.dumps(o, separators=(',', ':'), ensure_ascii=False)
    with open(salida, 'w') as f:
        f.write('/* Generado por tools/matecana.py: el aeropuerto Matecaña y su entorno, fuera del mapa por el occidente.\n'
                '   OpenStreetMap (© colaboradores, ODbL), cartografía 1:1.000 del IGAC y relieve de Terrain Tiles (AWS Open Data).\n'
                '   Coordenadas en metros del mapa; las de calles, casas, cercas y ríos, en decímetros (las casas: alto, primer punto y diferencias). */\n')
        f.write('export const MAT_DATA = {\n  x0: %d, y0: %d, paso: %d, nx: %d, ny: %d,\n' % (AX0, AY0, PASO, NX, NY))
        f.write('  /* cotas del suelo: decímetros sobre 1 000 m, 16 bits */\n  H: "%s",\n' % b64(hh))
        f.write('  /* uso del suelo por nodo: 0 potrero, 1 bosque, 2 ciudad, 3 pasto del aeropuerto, 4 prado, 5 río */\n  U: "%s",\n' % b64(U))
        f.write('  aero: %s,\n  edif: %s,\n' % (j(AE), j(edif)))
        f.write('  /* [clase, banderas (1 un sentido, 2 puente, 4 glorieta), carriles, capa, vía de OSM, x, y…] */\n  vias: %s,\n' % j(vias))
        f.write('  casas: %s,\n  cercas: %s,\n  rios: %s,\n  arboles: %s,\n  parq: %s,\n  canchas: %s,\n  cemen: %s\n};\n' % (j(casas), j(cercas), j(rios), j(arboles), j(parq), j(canchas), j(cemen)))
    print('escrito', salida, os.path.getsize(salida) // 1024, 'kB', '%.0f s' % (time.time() - t0))
    if png:
        from PIL import Image
        im = Image.new('RGB', (NX * 2, NY * 2)); px = im.load(); COL = [(150, 170, 110), (60, 110, 60), (170, 165, 160), (130, 180, 100), (110, 170, 90), (90, 130, 190)]
        for jj in range(NY * 2):
            for ii in range(NX * 2):
                i, jn = min(NX - 2, ii // 2), min(NY - 2, (NY * 2 - 1 - jj) // 2); k = jn * NX + i
                sh = max(.25, min(1.5, 1 + ((H[k] - H[k + 1]) + (H[k + NX] - H[k])) / PASO * 1.2)); c = COL[U[k]]
                if M[k] > .5: c = (90, 90, 95)
                px[ii, jj] = tuple(int(min(255, v * sh)) for v in c)
        im.save(png)


if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[1] == 'bajar': bajar(sys.argv[2])
    elif len(sys.argv) > 2: main(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None)
    else: print(__doc__)
