"""Altura real de los edificios de Pereira a partir de la cartografía 1:1.000 del IGAC (2021):
   cota de cubierta de los contornos oficiales menos la cota de la calle más cercana."""
import sys, json, math, gzip, base64, statistics as st
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import mapa
D = sys.argv[1]; OUT = sys.argv[2] if len(sys.argv) > 2 else None
W = mapa.load(); M = W['M']
def loc(lon, lat): return ((lon - M['lon0']) * M['kx'] - M['x0'], (lat - M['lat0']) * M['ky'] - M['y0'])
ok = lambda z: z is not None and z > 800
# --- suelo: vértices de vías y de bordes de vía con cota
GC = 30; GR = {}
for name in ('capa8.json', 'capa9.json'):
    for f in json.load(open(D + '/' + name)):
        for path in f['geometry'].get('paths', []):
            for p in path:
                if len(p) > 2 and ok(p[2]): x, y = loc(p[0], p[1]); GR.setdefault((int(x // GC), int(y // GC)), []).append((x, y, p[2]))
def ground(x, y, R=90):
    c = (int(x // GC), int(y // GC)); best = []
    for rr in range(0, int(R // GC) + 2):
        for i in range(c[0] - rr, c[0] + rr + 1):
            for j in range(c[1] - rr, c[1] + rr + 1):
                if max(abs(i - c[0]), abs(j - c[1])) != rr: continue
                for p in GR.get((i, j), []):
                    d = math.hypot(p[0] - x, p[1] - y)
                    if d < R: best.append((d, p[2]))
        if len(best) >= 4 and rr >= 1: break
    if not best: return None
    best.sort(); b = best[:4]; w = [1 / (q[0] + 2) for q in b]; return sum(q[1] * ww for q, ww in zip(b, w)) / sum(w)
def cerca(pts, cx, cy, R=45, RV=28):
    """cotas de calle alrededor de un edificio: a R metros del centro o a RV de alguno de sus vértices"""
    out = []; c = (int(cx // GC), int(cy // GC))
    for i in range(c[0] - 3, c[0] + 4):
        for j in range(c[1] - 3, c[1] + 4):
            for p in GR.get((i, j), []):
                if math.hypot(p[0] - cx, p[1] - cy) < R or any(math.hypot(p[0] - q[0], p[1] - q[1]) < RV for q in pts): out.append(p[2])
    return out
# --- contornos oficiales: muestras cada metro con su cota, y polígonos para saber cuál contiene a cada edificio
SC = 8; SM = {}; POL = []; PG = {}
for f in json.load(open(D + '/capa13.json')):
    rings = f['geometry'].get('rings', [])
    if not rings: continue
    allz = []; ext = None
    for ri, r in enumerate(rings):
        pts = [(*loc(p[0], p[1]), p[2] if len(p) > 2 else None) for p in r]
        ext = (ext or []) + [[(p[0], p[1]) for p in pts]]
        for k in range(1, len(pts)):
            a, b = pts[k - 1], pts[k]
            if not (ok(a[2]) and ok(b[2])): continue
            l = math.hypot(b[0] - a[0], b[1] - a[1]); m = max(1, int(l))
            for q in range(m + 1):
                t = q / m; x = a[0] + (b[0] - a[0]) * t; y = a[1] + (b[1] - a[1]) * t; z = a[2] + (b[2] - a[2]) * t
                SM.setdefault((int(x // SC), int(y // SC)), []).append((x, y, z, q == 0 or q == m)); allz.append(z)
    if not allz or not ext: continue
    xs = [p[0] for r2 in ext for p in r2]; ys = [p[1] for r2 in ext for p in r2]; pi = len(POL); POL.append((ext, st.median(allz), min(xs), min(ys), max(xs), max(ys)))
    for i in range(int(min(xs) // 40), int(max(xs) // 40) + 1):
        for j in range(int(min(ys) // 40), int(max(ys) // 40) + 1): PG.setdefault((i, j), []).append(pi)
def inpoly(P, x, y):
    c = False; n = len(P); j = n - 1
    for i in range(n):
        xi, yi = P[i]; xj, yj = P[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi: c = not c
        j = i
    return c
def dseg(x, y, a, b):
    sx, sy = b[0] - a[0], b[1] - a[1]; l2 = sx * sx + sy * sy
    t = 0 if l2 == 0 else max(0, min(1, ((x - a[0]) * sx + (y - a[1]) * sy) / l2)); return math.hypot(a[0] + sx * t - x, a[1] + sy * t - y)
# --- el río Otún separa Pereira de Dosquebradas
RIV = [p for cls, hw, fl, ni, pts in W['roads'] if cls == 3 and max(q[1] for q in pts) <= 4470 and min(q[0] for q in pts) < 7100 for p in pts]
print('puntos del Otún', len(RIV))
def south(x, y):
    near = [p[1] for p in RIV if abs(p[0] - x) < 90]
    if not near: near = [min(RIV, key=lambda p: abs(p[0] - x))[1]]
    return y < min(near) - 5
XMAX = (-75.6575 - M['lon0']) * M['kx'] - M['x0']; YMAX = (4.8214 - M['lat0']) * M['ky'] - M['y0']
GZM = mapa.suelo(W)
DN = []; lado = dict(sur=[], norte=[]); H = bytearray(M['nb']); stats = dict(zona=0, frente=0, dentro=0, sinsuelo=0, nada=0, bajo=0, ladera=0, hondo=0, borde=0); antes = []; desp = []; tall = []
for b, (kind, h0, pts) in enumerate(W['blds']):
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]; cx = sum(xs) / len(xs); cy = sum(ys) / len(ys)
    if cx > XMAX or cy > YMAX: continue
    sur = south(cx, cy); stats['zona'] += 1
    zs = []; zv = []; dmin = 99
    for i in range(int((min(xs) - 9) // SC), int((max(xs) + 9) // SC) + 1):
        for j in range(int((min(ys) - 9) // SC), int((max(ys) + 9) // SC) + 1):
            for s in SM.get((i, j), []):
                if s[0] < min(xs) - 9 or s[0] > max(xs) + 9 or s[1] < min(ys) - 9 or s[1] > max(ys) + 9: continue
                d = 0 if inpoly(pts, s[0], s[1]) else min(dseg(s[0], s[1], pts[k - 1], pts[k]) for k in range(len(pts)))
                if d < dmin: dmin = d
                if d < 2.5: zs.append(s[2])
                if d < 3 and s[3]: zv.append(s[2])
    roof = None
    if len(zv) >= 2: zv.sort(); roof = zv[(len(zv) - 1) // 2]; src = 'frente'      # vértices de cubierta junto al edificio: la mediana baja
    elif len(zs) >= 3: zs.sort(); roof = zs[len(zs) // 2]; src = 'frente'
    else:
        for pi in PG.get((int(cx // 40), int(cy // 40)), []):
            P = POL[pi]
            if P[2] <= cx <= P[4] and P[3] <= cy <= P[5] and sum(1 for r2 in P[0] if inpoly(r2, cx, cy)) % 2: roof = P[1]; src = 'dentro'; break
    if roof is None: stats['nada'] += 1; DN.append(dmin); continue
    gc = ground(cx, cy)
    g = min([v for v in (gc,) + tuple(ground(p[0], p[1], 60) for p in pts[::max(1, len(pts) // 4)]) if v is not None], default=None)
    # el suelo del modelo bajo el edificio, como lo pone world.js (el mayor entre el centro y el vértice más bajo), y lo que mediría contra él
    hm = roof - max(GZM(cx, cy), min(GZM(p[0], p[1]) for p in pts)); ar = abs(sum(pts[k - 1][0] * pts[k][1] - pts[k][0] * pts[k - 1][1] for k in range(len(pts)))) / 2
    if sur:
        if g is None: stats['sinsuelo'] += 1; continue
        h = roof - g
        # casa pequeña en ladera medida contra la calle de abajo: sale como una torre de 15 o 30 m sobre 30 m²
        if ar < 60 and h >= 13.5 and h > hm + 6 and hm < 11: h = max(2.8, hm + 2.5); stats['ladera'] += 1   # (si aun así pasa de 13,5 m es un trozo de torre: se deja)
        if h < 1.5: stats['bajo'] += 1; continue
    else:
        # Al norte del Otún los barrios trepan por laderas. Se mide contra la calle junto al edificio, sin dejar que la cubierta suba más de
        # 2,5 m sobre su cota real en el modelo; si la casa queda por debajo de su calle, contra el suelo del modelo.
        gs = gc if gc is not None else g
        if gs is None: h = hm; stats['sinsuelo'] += 1
        else:
            h = roof - gs
            if h > hm + 2.5: h = hm + 2.5; stats['ladera'] += 1
            elif h < 2.8 and hm > h: h = min(hm, 6.5); stats['hondo'] += 1
        # Lo que aun así pasa de dos pisos y medio se contrasta con la calle más alta de las que rodean el edificio que queda 2,5 m por debajo
        # de la cubierta (la fachada que da a esa calle): en el borde de una loma la calle cercana es la de abajo y salían torres de 15 a 30 m
        # sobre 30 m².
        if h > 7.5:
            cand = sorted((z for z in cerca(pts, cx, cy) if z <= roof - 2.5), reverse=True)
            if cand and roof - cand[1 if len(cand) > 2 else 0] < h: h = roof - cand[1 if len(cand) > 2 else 0]; stats['borde'] += 1
        if h < 2.8: h = 3
    h = max(2.8, min(127, h)); stats[src] += 1; H[b] = max(1, min(255, round(h * 2))); antes.append(h0); desp.append(h); lado['sur' if sur else 'norte'].append((h0, h, ar, round(cx), round(cy)))
    if h > 30: tall.append((round(h), round(h0, 1), round(cx), round(cy), src))
print(stats)
print('sin contorno: distancia al contorno oficial más cercano  <3 m %d · 3-9 m %d · más lejos %d' % (sum(1 for d in DN if d < 3), sum(1 for d in DN if 3 <= d < 9), sum(1 for d in DN if d >= 9)))
q = lambda a, p: sorted(a)[int(len(a) * p)]
print('antes   p25 %.1f p50 %.1f p75 %.1f p95 %.1f max %.1f' % (q(antes, .25), q(antes, .5), q(antes, .75), q(antes, .95), max(antes)))
print('después p25 %.1f p50 %.1f p75 %.1f p95 %.1f max %.1f' % (q(desp, .25), q(desp, .5), q(desp, .75), q(desp, .95), max(desp)))
for k, v in lado.items():
    if v: print('%s del Otún: %d edificios con altura · antes p50 %.1f · después p10 %.1f p50 %.1f p90 %.1f p99 %.1f · de menos de 60 m² y 13,5 m o más: %d' % (k, len(v), q([a[0] for a in v], .5), q([a[1] for a in v], .1), q([a[1] for a in v], .5), q([a[1] for a in v], .9), q([a[1] for a in v], .99), sum(1 for a in v if a[2] < 60 and a[1] >= 13.5)))
print('más de 30 m:', len(tall)); tall.sort(reverse=True)
for t in tall[:25]: print('  ', t)
if OUT:
    s = "/* Altura real de los edificios de Pereira (medios metros; 0 = sin dato), deducida de la cartografía básica 1:1.000\n   del IGAC y el AMCO (2021, restitución fotogramétrica): cota de cubierta menos cota de la calle. Datos abiertos del IGAC, CC BY 4.0. */\n"
    # para las casas que quedan sin dato: el cauce del Otún (para saber de qué lado caen) y cómo se reparten las alturas medidas al norte
    rio = sorted(set((round(p[0]), round(p[1])) for p in RIV)); cas = sorted(a[1] for a in lado['norte'] if a[2] < 250)
    qn = [[pp, round(cas[min(len(cas) - 1, int(pp * len(cas)))] * 2) / 2] for pp in (0, .1, .25, .5, .75, .9, .97, .995)] if cas else []
    if qn: qn[-1][0] = 1   # el tope es el percentil 99,5: el máximo es alguna torre suelta
    print('cauce', len(rio), 'puntos · casas del norte', len(cas), 'cuantiles', qn)
    s += 'const PIGAC = {"v":2,"n":%d,"rio":%s,"qn":%s,"h":"%s"};\n' % (sum(1 for v in H if v), json.dumps([c for p in rio for c in p], separators=(',', ':')), json.dumps(qn, separators=(',', ':')), base64.b64encode(gzip.compress(bytes(H), 9)).decode())
    open(OUT, 'w').write(s); print('escrito', OUT, len(s))
