"""Completa Pereira: añade al mapa los edificios y las calles de OpenStreetMap que el empaquetado original dejó fuera
(solo traía una franja junto a la línea). Lee una descarga de Overpass y escribe data/pereira-extra.js, en el mismo
formato binario que data/pereira-data.js; world.js lo suma al cargar. No toca el mapa original.

    python3 tools/completar.py descarga.json            # solo informa
    python3 tools/completar.py descarga.json --escribir # escribe data/pereira-extra.js
    … --rel relaciones.json                             # contornos de los edificios con patio (multipolígonos)
"""
import sys, os, json, math, gzip, base64, struct, hashlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mapa

SRC = sys.argv[1]; ESCRIBIR = '--escribir' in sys.argv
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'pereira-extra.js')
W = mapa.load(base_only=True); M = W['M']
XMAX, YMAX = 7000, 4400     # recuadro de Pereira en metros del mapa
def loc(lon, lat): return ((lon - M['lon0']) * M['kx'] - M['x0'], (lat - M['lat0']) * M['ky'] - M['y0'])
def h01(s): return int(hashlib.md5(str(s).encode()).hexdigest()[:8], 16) / 0xffffffff

# --- el río Otún separa Pereira de Dosquebradas
RIV = [p for cls, hw, fl, ni, pts in W['roads'] if cls == 3 and max(q[1] for q in pts) <= 4470 and min(q[0] for q in pts) < 7100 for p in pts]
def south(x, y):
    near = [p[1] for p in RIV if abs(p[0] - x) < 90] or [min(RIV, key=lambda p: abs(p[0] - x))[1]]
    return y < min(near) - 5
def dentro(x, y): return 0 <= x <= XMAX and 0 <= y <= YMAX and south(x, y)

def inpoly(P, x, y):
    c = False; j = len(P) - 1
    for i in range(len(P)):
        xi, yi = P[i]; xj, yj = P[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi: c = not c
        j = i
    return c
def area2(P): return sum(P[i][0] * P[(i + 1) % len(P)][1] - P[(i + 1) % len(P)][0] * P[i][1] for i in range(len(P)))

# --- edificios que ya están
BG = {}; cw = 0
for b, (kind, h, pts) in enumerate(W['blds']):
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    if min(xs) > XMAX + 100 or min(ys) > YMAX + 100: continue
    cw += 1 if area2(pts) < 0 else -1
    for i in range(int(min(xs) // 20), int(max(xs) // 20) + 1):
        for j in range(int(min(ys) // 20), int(max(ys) // 20) + 1): BG.setdefault((i, j), []).append(pts)
HORARIO = cw > 0   # sentido de giro mayoritario de las plantas del mapa
def ya_esta(cx, cy):
    for P in BG.get((int(cx // 20), int(cy // 20)), []):
        if inpoly(P, cx, cy): return True
        if math.hypot(sum(p[0] for p in P) / len(P) - cx, sum(p[1] for p in P) / len(P) - cy) < 3: return True
    return False

def simplifica(P, tol):
    """Douglas-Peucker sobre un anillo abierto (lista de puntos)."""
    if len(P) < 4: return P
    def dp(a, b):
        if b <= a + 1: return []
        ax, ay = P[a]; bx, by = P[b]; sx, sy = bx - ax, by - ay; l2 = sx * sx + sy * sy; best = -1; bd = tol
        for k in range(a + 1, b):
            t = 0 if l2 == 0 else max(0, min(1, ((P[k][0] - ax) * sx + (P[k][1] - ay) * sy) / l2)); d = math.hypot(ax + sx * t - P[k][0], ay + sy * t - P[k][1])
            if d > bd: bd = d; best = k
        return [] if best < 0 else dp(a, best) + [best] + dp(best, b)
    far = max(range(len(P)), key=lambda k: (P[k][0] - P[0][0]) ** 2 + (P[k][1] - P[0][1]) ** 2)
    idx = [0] + dp(0, far) + [far] + dp(far, len(P) - 1) + [len(P) - 1]
    return [P[k] for k in sorted(set(idx))]

def num(v):
    try: return float(str(v).replace(',', '.').split()[0].replace('m', ''))
    except Exception: return None
ROOF = {'flat': 1, 'gabled': 2, 'hipped': 3, 'skillion': 4}
def edificio(eid, tags, ring):
    P = [loc(g['lon'], g['lat']) for g in ring]
    if len(P) > 1 and P[0] == P[-1]: P = P[:-1]
    if len(P) < 3: return None
    cx = sum(p[0] for p in P) / len(P); cy = sum(p[1] for p in P) / len(P)
    if not dentro(cx, cy) or ya_esta(cx, cy): return None
    Q = []
    for p in P:
        q = (round(p[0] * 2), round(p[1] * 2))
        if not Q or q != Q[-1]: Q.append(q)
    if len(Q) > 1 and Q[0] == Q[-1]: Q.pop()
    tol = .6
    while len(Q) > 110: Q = simplifica(Q, tol); tol *= 1.5
    if len(Q) < 3 or min(min(q) for q in Q) < 0: return None
    a = abs(area2(Q)) / 8
    if a < 6: return None
    if (area2(Q) < 0) != HORARIO: Q.reverse()
    t = tags.get('building', 'yes'); lv = num(tags.get('building:levels')); ht = num(tags.get('height')); r = h01(eid)
    if t in ('church', 'cathedral', 'chapel', 'temple') or tags.get('amenity') == 'place_of_worship': kind = 3
    elif t in ('industrial', 'warehouse', 'hangar', 'supermarket') or (t in ('retail', 'commercial') and a > 900 and not lv): kind = 2
    elif (lv or 0) >= 6 or (ht or 0) >= 19: kind = 4
    elif t in ('apartments', 'office', 'hotel', 'commercial') and (lv or 0) >= 4: kind = 1
    else: kind = 0
    if ht: h = ht
    elif lv: h = (1 + 3 * lv) if kind == 0 else (.5 + 3 * lv)
    elif kind == 3: h = 14 + 6 * r
    elif kind == 2: h = 6 + 3.5 * r
    else: h = 4 if a < 38 or r < .44 else 7 if r < .87 else 10
    h = max(3, min(127, h)); attr = ROOF.get(tags.get('roof:shape', ''), 0)
    dx = [Q[k][0] - Q[k - 1][0] for k in range(1, len(Q))]; dy = [Q[k][1] - Q[k - 1][1] for k in range(1, len(Q))]
    wide = any(abs(v) > 127 for v in dx + dy)
    rec = bytes([len(Q) | (128 if wide else 0), min(255, round(h * 2)), kind | (int(r * 997) % 32) << 3]) + Q[0][0].to_bytes(3, 'little') + Q[0][1].to_bytes(3, 'little') + bytes([attr])
    rec += b''.join(struct.pack('<hh' if wide else '<bb', a2, b2) for a2, b2 in zip(dx, dy))
    return rec, [(q[0] / 2, q[1] / 2) for q in Q], kind

# --- calles que ya están: vértices (para empalmar) y tramos (para no repetir)
VG = {}; SG = {}
for cls, hw, fl, ni, pts in W['roads']:
    if cls in (3, 4): continue
    for k, p in enumerate(pts):
        if p[0] > XMAX + 300 or p[1] > YMAX + 300: continue
        VG.setdefault((p[0] // 4, p[1] // 4), []).append(p)
        if k:
            a = pts[k - 1]
            for i in range(min(a[0], p[0]) // 20, max(a[0], p[0]) // 20 + 1):
                for j in range(min(a[1], p[1]) // 20, max(a[1], p[1]) // 20 + 1): SG.setdefault((i, j), []).append((a, p))
def dseg(x, y, a, b):
    sx, sy = b[0] - a[0], b[1] - a[1]; l2 = sx * sx + sy * sy
    t = 0 if l2 == 0 else max(0, min(1, ((x - a[0]) * sx + (y - a[1]) * sy) / l2)); return math.hypot(a[0] + sx * t - x, a[1] + sy * t - y)
def cubierto(x, y):
    c = (int(x) // 20, int(y) // 20)
    for i in (c[0] - 1, c[0], c[0] + 1):
        for j in (c[1] - 1, c[1], c[1] + 1):
            for a, b in SG.get((i, j), []):
                if dseg(x, y, a, b) < 2.2: return True
    return False
def empalma(x, y):
    best = None; bd = 1.5; c = (int(x) // 4, int(y) // 4)
    for i in (c[0] - 1, c[0], c[0] + 1):
        for j in (c[1] - 1, c[1], c[1] + 1):
            for p in VG.get((i, j), []):
                d = math.hypot(p[0] - x, p[1] - y)
                if d < bd: bd = d; best = p
    return best or (x, y)
CLS = {'trunk': 0, 'primary': 0, 'trunk_link': 0, 'primary_link': 0, 'secondary': 1, 'tertiary': 1, 'secondary_link': 1, 'tertiary_link': 1, 'busway': 1,
       'residential': 2, 'unclassified': 2, 'living_street': 2, 'pedestrian': 5}
RN = list(M['rn']); RN0 = len(RN)
def calle(tags, geom, out):
    if tags.get('tunnel') in ('yes', 'building_passage') or tags.get('area') == 'yes': return
    cls = CLS.get(tags.get('highway'));
    if cls is None: return
    P = [(round(x), round(y)) for x, y in (loc(g['lon'], g['lat']) for g in geom)]
    ok = [dentro(p[0], p[1]) and p[0] > 0 and p[1] > 0 for p in P]; cov = [cubierto(p[0], p[1]) for p in P]
    ln = num(tags.get('lanes')); ln = int(ln) if ln else 0
    if cls <= 1: ln = ln or 2; hw = 3.5 if ln <= 2 else 5.0 if ln == 3 else 6.75
    elif cls == 2: hw = 2.5 if ln == 1 else 3.0; ln = 0
    else: hw = 2.5; ln = 0
    fl = (1 if tags.get('oneway') in ('yes', '1', 'true') or tags.get('highway') == 'busway' or tags.get('junction') == 'roundabout' else 0) | (2 if tags.get('bridge') not in (None, 'no') else 0) | (4 if tags.get('lit') == 'yes' else 0) \
        | (8 if tags.get('surface') in ('unpaved', 'gravel', 'dirt', 'ground', 'earth', 'sand', 'grass') else 0) | (min(7, ln) << 4)
    nm = tags.get('name'); ni = 0
    if nm:
        if nm not in RN: RN.append(nm)
        ni = RN.index(nm) + 1
    k = 0; n = len(P)
    while k < n:
        if not ok[k] or cov[k]: k += 1; continue
        a = k
        while k < n and ok[k] and not cov[k]: k += 1
        i0 = a - 1 if a > 0 and ok[a - 1] else a; i1 = k if k < n and ok[k] else k - 1      # un vértice ya existente a cada lado, para empalmar
        run = []
        for q in range(i0, i1 + 1):
            p = empalma(*P[q]) if (q == i0 and i0 < a) or (q == i1 and i1 >= k) else P[q]
            if not run or p != run[-1]: run.append((int(p[0]), int(p[1])))
        if len(run) >= 2 and sum(math.hypot(run[q][0] - run[q - 1][0], run[q][1] - run[q - 1][1]) for q in range(1, len(run))) > 6:
            out.append(struct.pack('<BBBHH', cls, round(hw * 4), fl, ni, len(run)) + b''.join(struct.pack('<HH', p[0], p[1]) for p in run))

d = json.load(open(SRC)); B = []; R = []; nb = 0; kinds = {}; cel = {}
# Edificios con patio (multipolígonos): la descarga general los trae sin contorno. Si se pasa --rel archivo.json (los mismos
# identificadores pedidos con «out geom»), se toma de ahí su anillo exterior; si viene en varias piezas, se cosen por los extremos.
REL = {e['id']: e for e in json.load(open(sys.argv[sys.argv.index('--rel') + 1]))['elements']} if '--rel' in sys.argv else {}
def anillos(members):
    segs = [[(q['lat'], q['lon']) for q in m['geometry']] for m in members if m.get('role') == 'outer' and m.get('geometry')]; out = []
    while segs:
        cur = segs.pop(0)
        while cur[0] != cur[-1]:
            for k, s2 in enumerate(segs):
                if s2[0] == cur[-1]: cur += s2[1:]; segs.pop(k); break
                if s2[-1] == cur[-1]: cur += s2[-2::-1]; segs.pop(k); break
            else: break
        if cur[0] == cur[-1] and len(cur) >= 4: out.append([{'lat': a, 'lon': b} for a, b in cur])
    return out
nrel = 0
for e in d['elements']:
    if e['type'] == 'relation' and not e.get('members') and e['id'] in REL:
        e['members'] = [{'role': 'outer', 'geometry': r} for r in anillos(REL[e['id']].get('members', []))]; nrel += bool(e['members'])
if REL: print('edificios con patio recuperados:', nrel, 'de', len(REL))
for e in d['elements']:
    t = e.get('tags', {})
    if 'building' in t and t['building'] != 'no':
        rings = [e['geometry']] if e['type'] == 'way' and e.get('geometry') else [m['geometry'] for m in e.get('members', []) if m.get('role') == 'outer' and m.get('geometry')] if e['type'] == 'relation' else []
        for ri, ring in enumerate(rings):
            if len(ring) < 4: continue
            r = edificio('%s%d' % (e['id'], ri), t, ring)
            if r:
                B.append(r[0]); nb += 1; kinds[r[2]] = kinds.get(r[2], 0) + 1; c = (int(r[1][0][0] // 1000), int(r[1][0][1] // 1000)); cel[c] = cel.get(c, 0) + 1
                xs = [p[0] for p in r[1]]; ys = [p[1] for p in r[1]]
                for i in range(int(min(xs) // 20), int(max(xs) // 20) + 1):
                    for j in range(int(min(ys) // 20), int(max(ys) // 20) + 1): BG.setdefault((i, j), []).append(r[1])
    elif e['type'] == 'way' and 'highway' in t and e.get('geometry'): calle(t, e['geometry'], R)
print('edificios nuevos', nb, 'por clase', kinds, '· ya había', len(W['blds']))
print('por kilómetro (y norte→sur, x oeste→este):')
for j in range(4, -1, -1): print('  y%d ' % (j * 1000) + ' '.join('%5d' % cel.get((i, j), 0) for i in range(7)))
print('tramos de calle nuevos', len(R), '· nombres nuevos', len(RN) - RN0, '· bytes edificios', sum(map(len, B)), 'calles', sum(map(len, R)))
if ESCRIBIR:
    z = lambda b: base64.b64encode(gzip.compress(b, 9)).decode()
    s = "/* Lo que le faltaba a Pereira en el mapa empaquetado: edificios y calles de OpenStreetMap (© colaboradores, ODbL) fuera de la franja\n   junto a la línea. Mismo formato que pereira-data.js. Lo genera tools/completar.py. */\n"
    s += 'const PEXTRA = ' + json.dumps({'v': 1, 'nb': nb, 'rn': RN[RN0:], 'bld': z(b''.join(B)), 'roads': z(b''.join(R))}, ensure_ascii=False, separators=(',', ':')) + ';\n'
    open(OUT, 'w').write(s); print('escrito', os.path.normpath(OUT), len(s) // 1024, 'KB')
