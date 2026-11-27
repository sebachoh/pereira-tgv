#!/usr/bin/env python3
"""Retraza el arranque de la línea en Pereira y despega la vía de las calzadas.

1. Lleva la cabecera al borde norte del Parque Olaya Herrera (donde estuvo la estación del Ferrocarril de Caldas)
   y sale hacia la Avenida del Ferrocarril por el corredor del carril exclusivo, en puente sobre la glorieta.
2. En el tramo urbano, corre la vía de lado lo justo para no pisar las calzadas que van en paralelo.
3. Vuelve a muestrear todo cada 10 m y rehace los índices de estaciones, túneles y cruces.

Uso:  python3 -I retrazar.py [--escribir]      (sin --escribir solo informa y dibuja retrazo.png)
"""
import sys, os, math, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mapa import load, D

W = load(); M = W['M']; H = W['H']; T0 = M['track']; RN = M['rn']
if M.get('retrazo'): sys.exit('El trazado ya está retrazado (PMETA.retrazo).')
def gz(x, y):
    fx, fy = x / 30, y / 30; i, j = int(fx), int(fy); u, v = fx - i, fy - j
    return (H[j][i] * (1 - u) + H[j][i + 1] * u) * (1 - v) + (H[j + 1][i] * (1 - u) + H[j + 1][i + 1] * u) * v
def resample(P, step):
    out = [P[0]]; acc = 0.0
    for a, b in zip(P, P[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1]); d = step - acc
        while d <= L: out.append((a[0] + (b[0] - a[0]) * d / L, a[1] + (b[1] - a[1]) * d / L)); d += step
        acc = (acc + L) % step if L else acc
    return out
def radius(a, b, c):
    A = math.hypot(b[0] - c[0], b[1] - c[1]); B = math.hypot(a[0] - c[0], a[1] - c[1]); C = math.hypot(a[0] - b[0], a[1] - b[1]); ar = abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2
    return 1e9 if ar < 1e-9 else A * B * C / (4 * ar)

# ── 1. nueva cabecera ───────────────────────────────────────────────────────────────────────────────
def arc(p, h, R, ang, step=2.0):
    """arco de radio R desde p con rumbo h (radianes, antihorario desde el este); ang > 0 gira a la izquierda"""
    n = max(1, int(abs(ang) * R / step)); out = []
    cx, cy = (p[0] - R * math.sin(h), p[1] + R * math.cos(h)) if ang > 0 else (p[0] + R * math.sin(h), p[1] - R * math.cos(h))
    for k in range(1, n + 1):
        a = h + ang * k / n; out.append((cx + R * math.sin(a), cy - R * math.cos(a)) if ang > 0 else (cx - R * math.sin(a), cy + R * math.cos(a)))
    return out, h + ang
A0, A1, A2 = (2650.6, 3008.9), (2897.0, 2986.0), (3012.0, 2978.5)      # andén recto junto a la avenida; paso entre la Gobernación y el teatro; arranque de la curva
RC, TAN = 118.0, float(os.environ.get("TAN", 12))
h = math.atan2(A2[1] - A1[1], A2[0] - A1[0]); arc1, h = arc(A2, h, RC, math.radians(53.7))
E2 = (arc1[-1][0] + TAN * math.cos(h), arc1[-1][1] + TAN * math.sin(h)); arc2, h = arc(E2, h, RC, -math.radians(50))
E3 = arc2[-1]; JOIN = min(range(10, 60), key=lambda q: math.hypot(T0[q][0] - E3[0], T0[q][1] - E3[1])) + 3      # primer punto del trazado viejo que se conserva
print('fin del arco', [round(v, 1) for v in E3], 'rumbo %.1f°' % math.degrees(h), '· punto viejo', JOIN - 3, T0[JOIN - 3][:2], 'rumbo viejo %.1f°' % math.degrees(math.atan2(T0[JOIN - 2][1] - T0[JOIN - 4][1], T0[JOIN - 2][0] - T0[JOIN - 4][0])))
CTRL = [A0, A1, A2] + arc1 + [E2] + arc2 + [(T0[i][0], T0[i][1]) for i in range(JOIN, JOIN + 14)]
P = resample(CTRL, 2.0); nfix = int((math.hypot(A1[0] - A0[0], A1[1] - A0[1]) + math.hypot(A2[0] - A1[0], A2[1] - A1[1]) + len(arc1) * 2.0) / 2) - 8
RMIN = 110
def relax(P, w, passes):
    for it in range(passes):
        worst = 1e9; Q = P[:]
        for k in range(max(w, nfix), len(P) - w - 3):
            r = radius(P[k - w], P[k], P[k + w]); worst = min(worst, r)
            if r < RMIN * 1.1: Q[k] = ((P[k - w][0] + P[k + w][0]) / 2 * .5 + P[k][0] * .5, (P[k - w][1] + P[k + w][1]) / 2 * .5 + P[k][1] * .5)
        P = Q
        if worst >= RMIN: break
    return P
for w, n in ((16, 300), (8, 300), (4, 400), (8, 200)): P = relax(P, w, n); it = n
P = resample(P, 2.0)
print('cabecera: radio mínimo %.0f m, %.0f m' % (min(radius(P[k - 8], P[k], P[k + 8]) for k in range(8, len(P) - 8)), 2 * len(P)))
for kb, (kind, hb, pts) in enumerate(W['blds']):
    cx = sum(q[0] for q in pts) / len(pts); cy = sum(q[1] for q in pts) / len(pts)
    if 2600 < cx < 3250 and 2940 < cy < 3110:
        dmin = min(math.hypot(q[0] - a[0], q[1] - a[1]) for q in pts + [(cx, cy)] for a in P[::2])
        if dmin < 6.2: print('  edificio que se quita:', kb, 'tipo', kind, 'alto', hb, 'a %.1f m' % dmin, (round(cx), round(cy)))

# ── 2. el resto del tramo urbano se despega de las calzadas paralelas ──────────────────────────────
KMAX = 700
def parallels(x, y, ang):
    """calzadas casi paralelas a menos de 16 m: (desvío lateral con signo [+ = derecha], semiancho, clase)"""
    out = []; nx, ny = math.sin(ang), -math.cos(ang)
    for cls, hw, fl, ni, pts in ROADS_NEAR.get((int(x // 60), int(y // 60)), ()):
        for a, b in zip(pts, pts[1:]):
            sx, sy = b[0] - a[0], b[1] - a[1]; L = sx * sx + sy * sy
            if L < 1: continue
            da = abs((math.atan2(sy, sx) - ang + math.pi / 2) % math.pi - math.pi / 2)
            if da > math.radians(28): continue
            tt = ((x - a[0]) * sx + (y - a[1]) * sy) / L
            if tt < -.05 or tt > 1.05: continue
            px, py = a[0] + sx * tt - x, a[1] + sy * tt - y; o = px * nx + py * ny
            if abs(o) < 16: out.append((o, hw, cls))
    return out
ROADS_NEAR = {}
for cls, hw, fl, ni, pts in W['roads']:
    if cls in (3, 4, 5) or fl & 2: continue
    keys = set()
    for a, b in zip(pts, pts[1:]):
        n = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / 30))
        for q in range(n + 1):
            x = a[0] + (b[0] - a[0]) * q / n; y = a[1] + (b[1] - a[1]) * q / n
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1): keys.add((int(x // 60) + dx, int(y // 60) + dy))
    for k in keys: ROADS_NEAR.setdefault(k, []).append((cls, hw, fl, ni, pts))
shift = [0.0] * len(T0); CLEAR = 3.3
for i in range(JOIN, KMAX):
    x, y, z = T0[i][0], T0[i][1], T0[i][2]
    if z - gz(x, y) > 3.2: continue
    ang = math.atan2(T0[i + 1][1] - T0[i - 1][1], T0[i + 1][0] - T0[i - 1][0])
    keep = [(o, hw) for o, hw, cls in parallels(x, y, ang) if cls <= 2]
    L = max([o + hw for o, hw in keep if o < 0], default=None); R = min([o - hw for o, hw in keep if o >= 0], default=None)   # bordes interiores
    if L is not None and R is not None and R - L > 2 * 1.6: shift[i] = max(-5, min(5, (L + R) / 2))
    elif R is not None and R < CLEAR: shift[i] = max(-4.5, R - CLEAR)
    elif L is not None and L > -CLEAR: shift[i] = min(4.5, L + CLEAR)
for _ in range(3): shift = [sum(shift[max(0, i - 5):i + 6]) / len(shift[max(0, i - 5):i + 6]) for i in range(len(shift))]
for i in range(JOIN, JOIN + 12): shift[i] *= (i - JOIN) / 12
OLD = []
for i in range(JOIN, len(T0)):
    x, y = T0[i][0], T0[i][1]
    if i < KMAX + 30 and shift[i]:
        ang = math.atan2(T0[min(len(T0) - 1, i + 1)][1] - T0[i - 1][1], T0[min(len(T0) - 1, i + 1)][0] - T0[i - 1][0]); x += math.sin(ang) * shift[i]; y -= math.cos(ang) * shift[i]
    OLD.append((x, y))
print('desvío lateral: máx %.1f m; puntos movidos %d' % (max(abs(s) for s in shift), sum(1 for s in shift if abs(s) > .3)))

# ── 3. se cose y se remuestrea todo cada 10 m ──────────────────────────────────────────────────────
k = min(range(len(P)), key=lambda q: math.hypot(P[q][0] - OLD[0][0], P[q][1] - OLD[0][1]))
FULL = P[:max(1, k - 2)] + OLD; NEWLEN = 2.0 * (k - 2)
NP = resample(FULL, 10.0)
# cota y límite: cabecera diseñada; después, los del punto viejo más cercano
import bisect
def old_at(x, y, hint):
    best = hint; bd = 1e18
    for q in range(max(0, hint - 40), min(len(T0), hint + 60)):
        d = (T0[q][0] - x) ** 2 + (T0[q][1] - y) ** 2
        if d < bd: bd = d; best = q
    return best
S_ST = 230.0; Z_W, Z_E, Z_TOP = 1402.4, 1405.0, 1407.0
sj = None; out = []; hint = JOIN
for n, (x, y) in enumerate(NP):
    s = n * 10.0
    if s < NEWLEN + 60:
        zj = T0[JOIN + 8][2]
        if s <= S_ST: z = Z_W + (Z_E - Z_W) * s / S_ST
        elif s <= S_ST + 170: f = (s - S_ST) / 170; z = Z_E + (Z_TOP - Z_E) * (f * f * (3 - 2 * f))
        else: f = min(1, (s - S_ST - 170) / max(1, NEWLEN + 60 - S_ST - 170)); z = Z_TOP + (zj - Z_TOP) * f
        lim = 30 if s < 260 else 38
    else:
        hint = old_at(x, y, hint); q = hint
        # interpola la cota entre los dos puntos viejos que lo abrazan
        a = T0[q]; b = T0[min(len(T0) - 1, q + 1)]; c = T0[max(0, q - 1)]
        def proj(p0, p1):
            sx, sy = p1[0] - p0[0], p1[1] - p0[1]; L = sx * sx + sy * sy or 1; return ((x - p0[0]) * sx + (y - p0[1]) * sy) / L
        tt = proj(a, b)
        z = a[2] + (b[2] - a[2]) * max(0, min(1, tt)) if tt >= 0 else c[2] + (a[2] - c[2]) * max(0, min(1, proj(c, a)))
        lim = a[3]
    out.append([round(x, 1), round(y, 1), round(z, 2), int(min(lim, 170 / 1.23 + 1))])
# suaviza la cota en la costura
for _ in range(6):
    for n in range(int(NEWLEN / 10) - 4, int(NEWLEN / 10) + 14): out[n][2] = round((out[n - 1][2] + out[n][2] * 2 + out[n + 1][2]) / 4, 2)
def new_index(x, y):
    return min(range(len(out)), key=lambda q: (out[q][0] - x) ** 2 + (out[q][1] - y) ** 2)
stations = []
for st in M['stations']:
    o = T0[st['i']]; stations.append(dict(st, i=12 if st['n'] == 'Pereira' else new_index(o[0], o[1])))
tun = [[new_index(T0[a][0], T0[a][1]), new_index(T0[b][0], T0[b][1])] for a, b in M['tun']]
# cruces: se rehacen del todo con las calles del mapa
def seg_int(p, p2, q, q2):
    rx, ry = p2[0] - p[0], p2[1] - p[1]; sx, sy = q2[0] - q[0], q2[1] - q[1]; den = rx * sy - ry * sx
    if abs(den) < 1e-9: return None
    t = ((q[0] - p[0]) * sy - (q[1] - p[1]) * sx) / den; u = ((q[0] - p[0]) * ry - (q[1] - p[1]) * rx) / den
    return t if 0 <= t <= 1 and 0 <= u <= 1 else None
bins = {}
for n in range(len(out) - 1): bins.setdefault((int(out[n][0] // 100), int(out[n][1] // 100)), []).append(n)
cross = []
NAME = lambda ni: RN[ni - 1] if 1 <= ni <= len(RN) else ''
for cls, hw, fl, ni, pts in W['roads']:
    if cls == 5 or cls == 6: continue
    for a, b in zip(pts, pts[1:]):
        for kx in range(int(min(a[0], b[0]) // 100), int(max(a[0], b[0]) // 100) + 1):
            for ky in range(int(min(a[1], b[1]) // 100), int(max(a[1], b[1]) // 100) + 1):
                for n in bins.get((kx, ky), ()):
                    if seg_int(out[n], out[n + 1], a, b) is None: continue
                    nm = NAME(ni); typ = 2 if cls in (3, 4) else 0
                    if not nm or cls > 3 or any(c[1] == nm and abs(c[0] - n) < 60 for c in cross): continue
                    cross.append([n, nm, typ])
old_junto = [[new_index(T0[c[0]][0], T0[c[0]][1]), c[1], 1] for c in M['cross'] if c[2] == 1 and c[0] >= JOIN]
cross = sorted(cross + old_junto)
print('puntos: %d → %d · estaciones %s · túneles %s · cruces %d (antes %d)' % (len(T0), len(out), [s['i'] for s in stations], tun, len(cross), len(M['cross'])))
print('primeros cruces', cross[:12]); print('viejos', M['cross'][:10])
gaps = [(n, round(out[n][2] - gz(out[n][0], out[n][1]), 1)) for n in range(0, 60, 3)]; print('altura sobre el suelo', gaps)

if '--escribir' in sys.argv:
    M2 = dict(M); M2['track'] = out; M2['stations'] = stations; M2['tun'] = tun; M2['cross'] = cross; M2['retrazo'] = 1
    s = W['raw']; i = s.index('const PMETA'); j = s.index('const PBLOB'); head = s[i:j]; a = head.index('{'); b = head.rindex('}') + 1
    s2 = s[:i] + head[:a] + json.dumps(M2, ensure_ascii=False, separators=(',', ':')) + head[b:] + s[j:]
    os.replace(D, D + '.antes'); open(D, 'w').write(s2); print('escrito', D, '(copia en .antes)')
json.dump(dict(track=out[:120], P=P), open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'retrazo.json'), 'w'))
