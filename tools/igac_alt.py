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
DN = []; H = bytearray(M['nb']); stats = dict(zona=0, frente=0, dentro=0, sinsuelo=0, nada=0, bajo=0); antes = []; desp = []; tall = []
for b, (kind, h0, pts) in enumerate(W['blds']):
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]; cx = sum(xs) / len(xs); cy = sum(ys) / len(ys)
    if cx > XMAX or cy > YMAX or not south(cx, cy): continue
    stats['zona'] += 1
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
    g = min([v for v in (ground(cx, cy),) + tuple(ground(p[0], p[1], 60) for p in pts[::max(1, len(pts) // 4)]) if v is not None], default=None)
    if g is None: stats['sinsuelo'] += 1; continue
    h = roof - g
    if h < 1.5: stats['bajo'] += 1; continue
    h = max(2.8, min(127, h)); stats[src] += 1; H[b] = max(1, min(255, round(h * 2))); antes.append(h0); desp.append(h)
    if h > 30: tall.append((round(h), round(h0, 1), round(cx), round(cy), src))
print(stats)
print('sin contorno: distancia al contorno oficial más cercano  <3 m %d · 3-9 m %d · más lejos %d' % (sum(1 for d in DN if d < 3), sum(1 for d in DN if 3 <= d < 9), sum(1 for d in DN if d >= 9)))
q = lambda a, p: sorted(a)[int(len(a) * p)]
print('antes   p25 %.1f p50 %.1f p75 %.1f p95 %.1f max %.1f' % (q(antes, .25), q(antes, .5), q(antes, .75), q(antes, .95), max(antes)))
print('después p25 %.1f p50 %.1f p75 %.1f p95 %.1f max %.1f' % (q(desp, .25), q(desp, .5), q(desp, .75), q(desp, .95), max(desp)))
print('más de 30 m:', len(tall)); tall.sort(reverse=True)
for t in tall[:25]: print('  ', t)
if OUT:
    s = "/* Altura real de los edificios de Pereira (medios metros; 0 = sin dato), deducida de la cartografía básica 1:1.000\n   del IGAC y el AMCO (2021, restitución fotogramétrica): cota de cubierta menos cota de la calle. Datos abiertos del IGAC, CC BY 4.0. */\n"
    s += 'const PIGAC = {"v":1,"n":%d,"h":"%s"};\n' % (sum(1 for v in H if v), base64.b64encode(gzip.compress(bytes(H), 9)).decode())
    open(OUT, 'w').write(s); print('escrito', OUT, len(s))
