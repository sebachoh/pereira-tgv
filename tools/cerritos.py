#!/usr/bin/env python3
"""Avenida de Cerritos (Pereira), de Belmonte a Cerritos Mall: genera src/gfx/cerritosdata.js.

La avenida queda al occidente del anexo del aeropuerto (tools/matecana.py), fuera del mapa del juego. Este anexo trae su propio
suelo de 10 m: x de -9680 a -3680 e y de 2760 a 3960, líneas todas de la malla lejana de 300 m.

  · Cartografía 1:1.000 del IGAC (vuelo de 2021): borde exterior de las calzadas con su cota (capa Limite_Via), construcciones con
    la cota de su cubierta (Construccion_R) y, donde respondan, cercas y drenajes, para el suelo.
  · OpenStreetMap (© colaboradores, ODbL): ejes, sentidos y puentes, calles, casas y nombres. Aquí está corrido respecto al IGAC
    6,5 m al occidente y 6 m al norte (mediana de 26 edificios que salen en los dos): se corrige.
  · Foto aérea de Esri (nivel 17): qué nodos del suelo son monte, prado, tierra o cultivo, y dónde tapan la avenida las copas.
  · Terrain Tiles (AWS Open Data), para el relieve donde el IGAC no tiene cotas.

Uso (numpy y Pillow):
    python3 tools/cerritos.py bajar DIR                              # descarga; se puede repetir: solo pide lo que falte
    python3 tools/cerritos.py DIR src/gfx/cerritosdata.js [control.png]
"""
import sys, os, json, math, glob, time, base64, urllib.request, urllib.parse, urllib.error
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from matecana import X, Y, LON, LAT, Dem, area, centro, dentro, dp, anillo, dm, delta, relleno, IGAC, UA

AX0, AY0, AX1, AY1, PASO = -9680, 2760, -3680, 3960, 10
NX, NY = (AX1 - AX0) // PASO + 1, (AY1 - AY0) // PASO + 1
CORRE = (6.5, -6.0)      # del mapa de OpenStreetMap al IGAC
ANCHO = 7.6              # calzada de dos carriles, medida en la foto (de línea a línea, con su berma)
W, S_, E_, N_ = -75.86, 4.785, -75.735, 4.825
# las dos calzadas, vía por vía, en el sentido de la marcha
OCC = [529740664, 639193154, 687858990, 687839668, 1335090418, 507869191, 507869183, 507869185, 174402429, 1081822964, 1229183811, 1229183808, 1229183813, 1229183809, 507869182, 1229182245, 1229183817, 1229182243, 1054832602, 686375962, 1311291084, 1335104810, 1229167779, 1229172157, 1194865928]
ORI = [1337557996, 1229167777, 686375960, 1081873538, 686375961, 1229185546, 1229185545, 507869189, 529740655, 304423400, 507869187, 507869190, 507869184, 1335090417, 78775890, 528903976, 687845118, 687858989, 528903978]
PUENTE = (-5205, -5098)  # la avenida vuela sobre la glorieta Mercasa


# ───────── descarga ─────────
def pide(url, t=12, n=10):
    for k in range(n):
        try: return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=t).read()
        except urllib.error.HTTPError as e:
            if e.code == 400: raise
        except Exception: pass
        time.sleep(.5 + k * .7)
    return None

def bajar(d):
    for s in ('osm', 'igac', 'dem', 'esri'): os.makedirs(os.path.join(d, s), exist_ok=True)
    def osm(b, prof=0):
        try: r = pide('https://api.openstreetmap.org/api/0.6/map.json?bbox=%.6f,%.6f,%.6f,%.6f' % b, 40); return json.loads(r)['elements'] if r else []
        except urllib.error.HTTPError:
            if prof > 2: raise
            a, c, m, o = b; mx, my = (a + m) / 2, (c + o) / 2
            return [e for q in ((a, c, mx, my), (mx, c, m, my), (a, my, mx, o), (mx, my, m, o)) for e in osm(q, prof + 1)]
    def uno(t):
        i, j = t; f = os.path.join(d, 'osm', 't_a_%d_%d.json' % t)
        if not os.path.exists(f):
            r = osm((W + (E_ - W) * i / 8, S_ + (N_ - S_) * j / 3, W + (E_ - W) * (i + 1) / 8, S_ + (N_ - S_) * (j + 1) / 3))
            if r: json.dump(r, open(f, 'w'))
    with ThreadPoolExecutor(2) as p: list(p.map(uno, [(i, j) for i in range(8) for j in range(3)]))
    def igac(t):
        k, x, y = t; f = os.path.join(d, 'igac', 'd%d_%d_%d.json' % t)
        if os.path.exists(f): return
        F, off = [], 0
        while True:
            q = dict(geometry='%f,%f,%f,%f' % (LON(x), LAT(y), LON(x + 300), LAT(y + 600)), geometryType='esriGeometryEnvelope', inSR=4326, outSR=4326, spatialRel='esriSpatialRelIntersects', outFields='*', returnZ='true', geometryPrecision=7, orderByFields='OBJECTID', resultOffset=off, resultRecordCount=1000, f='json')
            r = pide(IGAC + '/%d/query?' % k + urllib.parse.urlencode(q)); r = json.loads(r) if r else {'error': 1}
            if 'error' in r: print('falta', t); return
            z = r.get('features', []); F += z
            if len(z) < 1000 and not r.get('exceededTransferLimit'): break
            off += len(z)
        json.dump(F, open(f, 'w'))
    with ThreadPoolExecutor(3) as p: list(p.map(igac, [(k, x, y) for k in (9, 13, 10, 12) for y in (2700, 3300) for x in range(-9600, -3400, 300)]))
    foto = Foto(os.path.join(d, 'esri')); q = set()
    for x in range(AX0 - 60, AX1 + 80, 60):
        for y in range(AY0 - 60, AY1 + 80, 60): q.add(foto.tes(x, y)[:2])
    with ThreadPoolExecutor(4) as p: list(p.map(foto.baja, q))
    dem = Dem(os.path.join(d, 'dem'))
    for x in range(AX0 - 200, AX1 + 500, 200):
        for y in range(AY0 - 200, AY1 + 300, 200): dem.z(x, y)


class Foto:
    Z = 17
    def __init__(s, d): s.d, s.n = d, 2 ** s.Z
    def tes(s, x, y):
        fx = (LON(x) + 180) / 360 * s.n; fy = (1 - math.asinh(math.tan(math.radians(LAT(y)))) / math.pi) / 2 * s.n
        return int(fx), int(fy), fx, fy
    def ruta(s, q): return os.path.join(s.d, '%d_%d_%d.jpg' % (s.Z, q[0], q[1]))
    def baja(s, q):
        f = s.ruta(q)
        if not os.path.exists(f):
            r = pide('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/%d/%d/%d' % (s.Z, q[1], q[0]), 20, 4)
            if r: open(f, 'wb').write(r)
    def arma(s):
        import numpy as np
        from PIL import Image
        a, b = s.tes(AX0 - 60, AY1 + 60), s.tes(AX1 + 60, AY0 - 60); s.x0, s.y0 = a[0], a[1]
        M = np.zeros(((b[1] - a[1] + 1) * 256, (b[0] - a[0] + 1) * 256, 3), np.float32)
        for i in range(a[0], b[0] + 1):
            for j in range(a[1], b[1] + 1):
                f = s.ruta((i, j))
                if os.path.exists(f): M[(j - s.y0) * 256:(j - s.y0 + 1) * 256, (i - s.x0) * 256:(i - s.x0 + 1) * 256] = np.asarray(Image.open(f).convert('RGB'))
        s.M = M
    def px(s, x, y): q = s.tes(x, y); return (q[2] - s.x0) * 256, (q[3] - s.y0) * 256


def main(d, salida, png=None):
    import numpy as np
    t0 = time.time(); EL = {}
    for f in glob.glob(os.path.join(d, 'osm', '*.json')):
        for e in json.load(open(f)): EL[(e['type'], e['id'])] = e
    def corr(x): t = min(1, max(0, (AX1 - 20 - x) / 260)); return t * t * (3 - 2 * t)      # junto al aeropuerto, el mapa sin correr: así casan las calles
    def xy(e): x, y = X(e['lon']), Y(e['lat']); c = corr(x); return (x + CORRE[0] * c, y + CORRE[1] * c)
    N = {k[1]: xy(e) for k, e in EL.items() if k[0] == 'node'}; WY = {k[1]: e for k, e in EL.items() if k[0] == 'way'}; RL = [e for k, e in EL.items() if k[0] == 'relation']
    pts = lambda w: [N[n] for n in w.get('nodes', []) if n in N]
    def capa(n):
        D = {}
        for f in glob.glob(os.path.join(d, 'igac', '[cd]%d_*.json' % n)):
            for a in json.load(open(f)): D[a['attributes']['OBJECTID']] = a
        return [(a['attributes'], [[(X(p[0]), Y(p[1]), p[2] if len(p) > 2 else None) for p in r] for r in ((a.get('geometry') or {}).get('rings') or (a.get('geometry') or {}).get('paths') or [])]) for a in D.values()]
    LV = capa(9); print('límites de vía', len(LV))

    # ── las dos calzadas: borde exterior del IGAC cada 6 m, con su cota
    SG, GR = [], {}
    for a, R in LV:
        for r in R:
            for p, q in zip(r, r[1:]):
                l = math.dist(p[:2], q[:2])
                if l < .05 or p[2] is None or not 1150 < p[2] < 1350: continue
                k = len(SG); SG.append((p, q))
                for t in range(int(l // 8) + 2): u = min(1, t * 8 / l); GR.setdefault((int((p[0] + (q[0] - p[0]) * u) // 20), int((p[1] + (q[1] - p[1]) * u) // 20)), set()).add(k)
    def cruces(x, y, tx, ty, r):      # límites que corta la perpendicular en (x, y): desvío (+ a la izquierda) y cota
        out, K = [], set(); m = int(r // 20) + 1
        for i in range(-m, m + 1):
            for j in range(-m, m + 1): K |= GR.get((int(x // 20) + i, int(y // 20) + j), set())
        for k in K:
            p, q = SG[k]; ua, ub = (p[0] - x) * tx + (p[1] - y) * ty, (q[0] - x) * tx + (q[1] - y) * ty
            if (ua > 0) == (ub > 0) or abs(ua - ub) < .8 * math.dist(p[:2], q[:2]): continue
            t = ua / (ua - ub); va, vb = -(p[0] - x) * ty + (p[1] - y) * tx, -(q[0] - x) * ty + (q[1] - y) * tx; o = va + (vb - va) * t
            if abs(o) < r: out.append((o, p[2] + (q[2] - p[2]) * t))
        return out
    def cadena(ids):
        P = []
        for i in ids:
            q = pts(WY[i])
            if P: assert math.dist(P[-1], q[0]) < 1, i
            P += q[1:] if P else q
        return P
    def muestra(P, paso):
        out, s, nx = [], 0, 0
        for a, b in zip(P, P[1:]):
            l = math.dist(a, b)
            if l < .01: continue
            while nx <= s + l: t = (nx - s) / l; out.append([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); nx += paso
            s += l
        return out
    def suaviza(v, r, it=2):
        v = np.asarray(v, float)
        for _ in range(it): p = np.pad(v, r, mode='edge'); v = np.convolve(p, np.ones(2 * r + 1) / (2 * r + 1), 'valid')
        return v
    def tang(P): Q = np.asarray(P, float); T = np.gradient(Q, axis=0); return T / np.maximum(1e-6, np.hypot(T[:, 0], T[:, 1]))[:, None]
    def calzada(ids, nombre):
        P = muestra(cadena(ids), 6); T = tang(P); O, Z = [], []
        for p, t in zip(P, T):
            c = [q for q in cruces(p[0], p[1], t[0], t[1], 11) if -8.6 < q[0] < -1.2]      # el borde exterior queda a la derecha de la marcha
            if c: q = min(c, key=lambda q: abs(q[0] + 4.9)); O.append(q[0]); Z.append(q[1])
            else: O.append(None); Z.append(None)
        n = len(P); ok = [k for k in range(n) if O[k] is not None]
        med = lambda v, k: sorted(v[i] for i in ok if abs(i - k) <= 7)      # fuera los que desentonan de sus vecinos
        ok = [k for k in ok if abs(O[k] - med(O, k)[len(med(O, k)) // 2]) < 1.3 and abs(Z[k] - med(Z, k)[len(med(Z, k)) // 2]) < 2]
        o = suaviza(np.interp(range(n), ok, [O[k] for k in ok]), 4); z = np.interp(range(n), ok, [Z[k] for k in ok])
        for k in range(n):      # el puente sobre la glorieta: joroba de 1 m sobre la recta que une las dos rampas
            if -5290 < P[k][0] < -5030: z[k] += 1.1 * math.cos((P[k][0] + 5150) / 125 * math.pi / 2) ** 2 if abs(P[k][0] + 5150) < 125 else 0
        z = suaviza(z, 4); C = np.array(P) + np.stack([-T[:, 1], T[:, 0]], 1) * (o + ANCHO / 2)[:, None]
        print(nombre, n * 6, 'm · borde del IGAC en', '%d %%' % (100 * len(ok) / n), '· desvío medio del eje %.1f' % float(np.mean(o + ANCHO / 2)))
        k = [i for i in range(n) if AX0 <= C[i][0] <= AX1]
        return [(C[i][0], C[i][1], float(z[i])) for i in k]
    AV = {'occ': calzada(OCC, 'calzada al occidente'), 'ori': calzada(ORI, 'calzada al oriente')}

    # ── el suelo: teselas de relieve corregidas con las cotas del IGAC, a dos escalas
    dem = Dem(os.path.join(d, 'dem')); C5 = 5; M0 = 200; gx0, gy0 = AX0 - M0, AY0 - M0; gnx, gny = (AX1 - AX0 + 2 * M0) // C5, (AY1 - AY0 + 2 * M0) // C5
    ys, xs = np.mgrid[0:gny, 0:gnx]; base = np.zeros((gny, gnx)); st = 4      # el relieve de las teselas va a 9 m: basta cada 20 m
    cz = np.array([[dem.z(gx0 + i * 20, gy0 + j * 20) for i in range(gnx // st + 2)] for j in range(gny // st + 2)])
    def bil(M, fx, fy):
        i = np.clip(np.floor(fx).astype(int), 0, M.shape[1] - 2); j = np.clip(np.floor(fy).astype(int), 0, M.shape[0] - 2); u, v = np.clip(fx - i, 0, 1), np.clip(fy - j, 0, 1)
        return (M[j, i] * (1 - u) + M[j, i + 1] * u) * (1 - v) + (M[j + 1, i] * (1 - u) + M[j + 1, i + 1] * u) * v
    base = bil(cz, (xs + .5) / st, (ys + .5) / st); S1, N1 = np.zeros((gny, gnx)), np.zeros((gny, gnx))
    for n, L in ((9, LV), (10, capa(10)), (12, capa(12))):
        for a, R in L:
            for r in R:
                for p, q in zip(r, r[1:]):
                    if p[2] is None or q[2] is None or not (1150 < p[2] < 1350 and 1150 < q[2] < 1350) or abs(p[2] - q[2]) > 12: continue
                    m = max(1, int(math.dist(p[:2], q[:2]) / 4))
                    for k in range(m + 1):
                        x, y, z = (p[c] + (q[c] - p[c]) * k / m for c in range(3)); i, j = int((x - gx0) // C5), int((y - gy0) // C5)
                        if 0 <= i < gnx and 0 <= j < gny: S1[j, i] += z; N1[j, i] += 1
    hay = N1 > 0; R1 = np.where(hay, S1 / np.maximum(N1, 1) - base, 0); hay &= np.abs(R1) < 45
    def gauss(M, sg):
        r = int(sg * 2.6 / C5) + 1; k = np.exp(-(np.arange(-r, r + 1) * C5) ** 2 / (2 * sg * sg)); M = np.apply_along_axis(lambda v: np.convolve(v, k, 'same'), 1, M); return np.apply_along_axis(lambda v: np.convolve(v, k, 'same'), 0, M)
    m0 = hay.astype(float); g = gauss(R1 * m0, 30) / np.maximum(gauss(m0, 30), 1e-6); hay &= np.abs(R1 - g) < 6; m0 = hay.astype(float)
    s1, w1, s2, w2, s3, w3 = gauss(R1 * m0, 11), gauss(m0, 11), gauss(R1 * m0, 55), gauss(m0, 55), gauss(R1 * m0, 170), gauss(m0, 170)
    reg = (s2 + s3 * .002) / (w2 + w3 * .002 + 1e-4); res = (s1 + reg * .06) / (w1 + .06); HF = base + res
    nx_, ny_ = np.arange(NX) * PASO + AX0, np.arange(NY) * PASO + AY0; XX, YY = np.meshgrid(nx_, ny_)
    H = bil(HF, (XX - gx0) / C5 - .5, (YY - gy0) / C5 - .5); print('suelo: %d celdas con cota, corrección media %.1f m' % (hay.sum(), float(np.mean(R1[hay]))), '%.0f s' % (time.time() - t0))
    p = np.pad(H, 1, mode='edge'); H = (p[1:-1, 1:-1] * 4 + (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) * 2 + p[:-2, :-2] + p[2:, 2:] + p[:-2, 2:] + p[2:, :-2]) / 16
    suelo = lambda x, y: float(bil(H, np.array([(x - AX0) / PASO]), np.array([(y - AY0) / PASO]))[0])
    def asienta(P, hw, hunde, sua, salta=None):      # el suelo bajo una calzada: a su cota menos `hunde`, y vuelve al relieve en `sua` metros
        nonlocal H
        Q = np.array(P); D = np.full((NY, NX), 1e9); ZR = np.zeros((NY, NX)); R = hw + 7.5 + sua
        for q in Q:
            if salta and salta(q): continue
            i0, i1, j0, j1 = max(0, int((q[0] - R - AX0) // PASO)), min(NX - 1, int((q[0] + R - AX0) // PASO) + 1), max(0, int((q[1] - R - AY0) // PASO)), min(NY - 1, int((q[1] + R - AY0) // PASO) + 1)
            if i1 < i0 or j1 < j0: continue
            dd = np.hypot(XX[j0:j1 + 1, i0:i1 + 1] - q[0], YY[j0:j1 + 1, i0:i1 + 1] - q[1]); s = D[j0:j1 + 1, i0:i1 + 1]; m = dd < s; s[m] = dd[m]; ZR[j0:j1 + 1, i0:i1 + 1][m] = q[2]
        t = np.clip((D - hw - 7.5) / sua, 0, 1); w = 1 - t * t * (3 - 2 * t); w[D > 1e8] = 0; H = H * (1 - w) + (ZR - hunde) * w; return D
    # las demás calles principales (ramales, glorieta, variante, avenida de las Américas): eje de OpenStreetMap y cota del suelo
    RAM = []; usadas = set(OCC) | set(ORI)
    for w in WY.values():
        t = w.get('tags', {})
        if t.get('highway') not in ('trunk', 'trunk_link', 'primary', 'primary_link') or w['id'] in usadas: continue
        P = pts(w)
        if len(P) < 2 or not any(AX0 < p[0] < AX1 and AY0 + 40 < p[1] < AY1 for p in P): continue
        lan = int(t.get('lanes', '1') or 1); an = 7.4 if lan >= 2 else 5.2 if 'link' in t['highway'] else 6.4
        M = muestra(P, 5); M.append(list(P[-1])); M = [p for p in M if AX0 <= p[0] <= AX1 and AY0 <= p[1] <= AY1]
        if len(M) < 2: continue
        RAM.append({'id': w['id'], 'an': an, 'dos': 0 if t.get('oneway') == 'yes' or t.get('junction') else 1, 'P': M, 'glo': 1 if 'Glorieta Mercasa' in t.get('name', '') and t['highway'] == 'trunk' else 0})
    cerca = lambda x, y, r: next((None for _ in ()), None)
    AA = np.array(AV['occ'] + AV['ori'])
    for r in RAM:
        z = []
        for p in r['P']:
            dd = np.hypot(AA[:, 0] - p[0], AA[:, 1] - p[1]); k = int(dd.argmin()); zz = 1254.7 if r['glo'] else suelo(*p)
            if dd[k] < 6 and not PUENTE[0] < p[0] < PUENTE[1]: zz = AA[k, 2]
            if math.hypot(p[0] + 5147, p[1] - 3314) < 44: zz = 1254.7      # todo lo que llega a la glorieta pasa bajo el puente
            z.append(zz)
        z = np.array(z); f = z.copy(); z = suaviza(z, min(3, max(1, len(z) // 4)), 2); z[0], z[-1] = f[0], f[-1]; r['P'] = [(p[0], p[1], float(q)) for p, q in zip(r['P'], z)]
    # los cabos que se tocan comparten cota (la de la glorieta o la avenida manda)
    nudo = {}
    for r in RAM:
        for e in (0, -1): p = r['P'][e]; nudo.setdefault((round(p[0]), round(p[1])), []).append((r, e))
    for L in nudo.values():
        zz = [r['P'][e][2] for r, e in L]; g = [r['P'][e][2] for r, e in L if r['glo']]; z = 1254.7 if math.hypot(L[0][0]['P'][L[0][1]][0] + 5147, L[0][0]['P'][L[0][1]][1] - 3314) < 44 else g[0] if g else sum(zz) / len(zz)
        for r, e in L:
            n = len(r['P']); dz = z - r['P'][e][2]
            for k in range(min(10, n)): i = k if e == 0 else n - 1 - k; p = r['P'][i]; r['P'][i] = (p[0], p[1], p[2] + dz * (1 - k / min(10, n)))
    for r in RAM: asienta(r['P'], r['an'] / 2, .3, 14)
    enP = lambda q: PUENTE[0] < q[0] < PUENTE[1]
    for k in ('occ', 'ori'): asienta(AV[k], ANCHO / 2, .3, 16, enP)
    i0, i1, j0, j1 = (-5196 - AX0) // PASO, (-5108 - AX0) // PASO + 1, (3278 - AY0) // PASO, (3352 - AY0) // PASO + 1      # bajo el puente, la glorieta a nivel
    for j in range(j0, j1 + 1):
        for i in range(i0, i1 + 1):
            x, y = AX0 + i * PASO, AY0 + j * PASO; q = math.hypot(x + 5147, y - 3314)
            if q < 42: H[j, i] = 1254.4

    # ── usos del suelo por la foto: 0 potrero · 1 monte · 2 ciudad · 3 tierra · 4 cultivo o prado
    foto = Foto(os.path.join(d, 'esri')); foto.arma(); U = np.zeros((NY, NX), np.uint8); MM = foto.M; lum = MM @ np.array([.3, .59, .11], np.float32); verde = MM[:, :, 1] - (MM[:, :, 0] + MM[:, :, 2]) / 2
    def ventana(x, y, r):
        a, b = foto.px(x, y); a, b = int(a), int(b); s = np.s_[max(0, b - r):b + r + 1, max(0, a - r):a + r + 1]; return lum[s], verde[s], MM[s]
    copa = (lum < 74) & (verde > 3)
    def fcopa(x, y, r): a, b = foto.px(x, y); a, b = int(a), int(b); s = copa[max(0, b - r):b + r + 1, max(0, a - r):a + r + 1]; return float(s.mean()) if s.size else 0
    for j in range(NY):
        for i in range(NX):
            x, y = AX0 + i * PASO, AY0 + j * PASO; l, v, c = ventana(x, y, 5); m, vv = float(l.mean()), float(v.mean()); r, g, b = (float(c[..., k].mean()) for k in range(3))
            U[j, i] = 1 if fcopa(x, y, 5) > .66 else 4 if vv > 14 else 0 if vv > 5 else 3 if r - b > 22 else 2

    # ── edificios: planta de OpenStreetMap y altura por la cubierta del IGAC; los que solo trae el IGAC, también
    CO = []
    for a, R in capa(13):
        for r in R:
            zs = sorted(p[2] for p in r if p[2] is not None and 1150 < p[2] < 1400)
            if len(r) > 3 and zs: CO.append(([(p[0], p[1]) for p in r], zs[len(zs) // 2], centro(r)))
    IC = {}
    for k, c in enumerate(CO): IC.setdefault((int(c[2][0] // 40), int(c[2][1] // 40)), []).append(k)
    def cubierta(x, y): return next((k for a in range(-2, 3) for b in range(-2, 3) for k in IC.get((int(x // 40) + a, int(y // 40) + b), []) if dentro(x, y, CO[k][0])), -1)
    enA = lambda x, y, m=0: AX0 - m <= x <= AX1 + m and AY0 - m <= y <= AY1 + m
    TR = [(np.array([p[:2] for p in AV[k]]), ANCHO / 2) for k in AV] + [(np.array([p[:2] for p in r['P']]), r['an'] / 2) for r in RAM]
    def pisa(q):
        Q = np.array(q)
        return any((np.hypot(P[:, None, 0] - Q[None, :, 0], P[:, None, 1] - Q[None, :, 1]).min() < hw - .3) for P, hw in TR)
    casas, espe, visto = [], [], set()
    for w in WY.values():
        t = w.get('tags', {})
        if 'building' not in t: continue
        q = anillo(pts(w), .35)
        if not q or abs(area(q)) < 12: continue
        cx, cy = centro(q)
        if not enA(cx, cy, -20): continue
        k = cubierta(cx, cy); h = None
        if k >= 0: visto.add(k); h = CO[k][1] - suelo(cx, cy)
        if h is None or not 2.4 < h < 60:
            try: h = float(t.get('building:levels', '')) * 3.1 + .6
            except ValueError: h = 7.5 if abs(area(q)) > 700 else 3.6 + 3 * ((w['id'] * 7919 % 97) / 97)
        if pisa(q): continue
        if t.get('name') or t.get('brand'): espe.append({'id': w['id'], 'n': t.get('name', t.get('brand')), 'h': round(h, 1), 'P': [round(v, 1) for p in q for v in p]})
        else: casas.append([int(round(h * 10))] + delta(q))
    solo = 0
    for k, c in enumerate(CO):
        q = anillo(c[0], .5) if k not in visto else None
        if not q or not 30 < abs(area(q)) < 6000 or not enA(*c[2], -20) or pisa(q): continue
        h = c[1] - suelo(*c[2])
        if 2.4 < h < 45 and not any(dentro(c[2][0], c[2][1], [(e['P'][i], e['P'][i + 1]) for i in range(0, len(e['P']), 2)]) for e in espe): casas.append([int(round(h * 10))] + delta(q)); solo += 1
    for c in casas:
        i, j = int(round((c[1] / 10 - AX0) / PASO)), int(round((c[2] / 10 - AY0) / PASO)); U[max(0, j - 1):j + 2, max(0, i - 1):i + 2] = 2
    print('casas', len(casas), '(solo del IGAC', solo, ') con nombre', len(espe))

    # ── calles menores, como en el anexo del aeropuerto
    CLS = {'secondary': 2, 'secondary_link': 2, 'tertiary': 3, 'tertiary_link': 3, 'residential': 4, 'unclassified': 4, 'living_street': 4, 'service': 5, 'track': 6}; vias = []
    for w in WY.values():
        t = w.get('tags', {}); c = CLS.get(t.get('highway'))
        if c is None or t.get('tunnel') in ('yes', 'culvert'): continue
        fl = (1 if t.get('oneway') == 'yes' else 0) | (2 if t.get('bridge', 'no') != 'no' else 0); tr = []
        for p in muestra(pts(w), 4) + [pts(w)[-1]] if len(pts(w)) > 1 else []:
            if AX0 < p[0] < AX1 and AY0 < p[1] < AY1: tr.append(p); continue
            if len(tr) > 1: vias.append([c, fl, int(t.get('lanes', '0') or 0) if t.get('lanes', '0').isdigit() else 0, 0, w['id']] + dm(dp(tr, .5)))
            tr = []
        if len(tr) > 1: vias.append([c, fl, int(t.get('lanes', '0') or 0) if t.get('lanes', '0').isdigit() else 0, 0, w['id']] + dm(dp(tr, .5)))

    # ── los samanes: donde la foto da copa, en el separador y en los dos costados de la avenida
    AR = []; OC, OR = np.array(AV['occ']), np.array(AV['ori']); casasP = [[(c[1] / 10, c[2] / 10)] for c in casas]
    def cabe(x, y, r): return all(math.hypot(a[0] - x, a[1] - y) > r for a in AR[-40:]) and all(np.hypot(P[:, 0] - x, P[:, 1] - y).min() > hw + 1.4 for P, hw in TR)
    def planta(x, y, sit, paso):
        f = fcopa(x, y, 4)
        if f > .5 and enA(x, y, -15) and cabe(x, y, paso): AR.append((x, y, sit, f))
    sep = []
    for k in range(0, len(OC)):
        p = OC[k]; dd = np.hypot(OR[:, 0] - p[0], OR[:, 1] - p[1]); q = int(dd.argmin()); sep.append((dd[q] - ANCHO, q))
        if 2 < sep[-1][0] < 24: planta((p[0] + OR[q][0]) / 2, (p[1] + OR[q][1]) / 2, 0, 14 + (k * 7919 % 13) / 3)
    n0 = len(AR)
    for P in (OC, OR):
        T = tang(P[:, :2])
        for off in (5, 14):
            for k in range(len(P)):
                of = off + (k * 6151 % 11) / 11 * 3 - 1.5
                if -9045 < P[k][0] < -8855 and P is OR and off > 5: continue      # el frente del centro comercial, solo la hilera del antejardín
                planta(P[k][0] + T[k][1] * (ANCHO / 2 + of), P[k][1] - T[k][0] * (ANCHO / 2 + of), 1, 16 + (k * 4801 % 17) / 3)
    print('samanes', n0, 'en el separador y', len(AR) - n0, 'en los costados')

    b64 = lambda b: base64.b64encode(bytes(b)).decode(); j_ = lambda o: json.dumps(o, separators=(',', ':'), ensure_ascii=False)
    hh = np.clip(np.round((H - 1000) * 20), 0, 65535).astype('<u2').tobytes(); lin = lambda P: [v for p in P for v in (int(round(p[0] * 10)), int(round(p[1] * 10)), int(round((p[2] - 1000) * 100)))]
    with open(salida, 'w') as f:
        f.write('/* Generado por tools/cerritos.py: la avenida de Cerritos (Pereira), de Belmonte a Cerritos Mall, fuera del mapa por el occidente.\n'
                '   Cartografía 1:1.000 del IGAC, OpenStreetMap (© colaboradores, ODbL), foto aérea de Esri y relieve de Terrain Tiles (AWS Open Data).\n'
                '   Metros del mapa; ejes en decímetros con la cota en centímetros sobre 1 000 m; calles y casas, como en matecanadata.js. */\n')
        f.write('export const CERR = {\n  x0: %d, y0: %d, paso: %d, nx: %d, ny: %d, ancho: %s, puente: [%d, %d],\n' % (AX0, AY0, PASO, NX, NY, ANCHO, *PUENTE))
        f.write('  /* cotas del suelo: 5 cm sobre 1 000 m, 16 bits */\n  H: "%s",\n  /* uso por nodo: 0 potrero, 1 monte, 2 ciudad, 3 tierra, 4 cultivo o prado */\n  U: "%s",\n' % (b64(hh), b64(U.tobytes())))
        f.write('  /* las dos calzadas cada 6 m, en el sentido de la marcha */\n  occ: %s,\n  ori: %s,\n' % (j_(lin(AV['occ'])), j_(lin(AV['ori']))))
        f.write('  /* ramales, glorieta y avenidas que llegan: [vía de OSM, ancho en dm, doble sentido, glorieta, x, y, z…] */\n  ram: %s,\n' % j_([[r['id'], int(r['an'] * 10), r['dos'], r['glo']] + lin(r['P']) for r in RAM]))
        f.write('  vias: %s,\n  casas: %s,\n  espe: %s,\n  /* samanes: x, y, 0 separador o 1 costado */\n  saman: %s\n};\n' % (j_(vias), j_(casas), j_(espe), j_([v for a in AR for v in (round(a[0], 1), round(a[1], 1), a[2])])))
    print('escrito', os.path.getsize(salida) // 1024, 'kB', '%.0f s' % (time.time() - t0), 'cotas', round(float(H.min())), round(float(H.max())))
    if png:
        from PIL import Image, ImageDraw
        k = 2; C = np.array([(170, 190, 120), (50, 95, 50), (190, 180, 170), (200, 165, 120), (120, 175, 90)], float)[U]; sh = np.clip(1 + (np.gradient(H, axis=0) - np.gradient(H, axis=1)) / PASO * 1.5, .4, 1.5)[..., None]
        im = Image.fromarray(np.clip(C * sh, 0, 255).astype(np.uint8)[::-1]).resize((NX * k, NY * k)); g = ImageDraw.Draw(im); f = lambda p: ((p[0] - AX0) / PASO * k, (AY1 - p[1]) / PASO * k)
        for r in RAM: g.line([f(p) for p in r['P']], fill=(255, 170, 0))
        for q, c in (('occ', (255, 0, 0)), ('ori', (0, 0, 255))): g.line([f(p) for p in AV[q]], fill=c)
        for a in AR: x, y = f(a); g.point((x, y), fill=(255, 255, 0))
        im.save(png)


if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[1] == 'bajar': bajar(sys.argv[2])
    elif len(sys.argv) > 2: main(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None)
    else: print(__doc__)
