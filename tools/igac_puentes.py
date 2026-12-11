"""Cota real del tablero de los puentes de Pereira (cartografía 1:1.000 del IGAC, 2021).
Las vías y, sobre todo, los bordes de vía del IGAC llevan la cota de lo que pisan: sobre un puente, la del tablero.
Para cada puente de calle del mapa se toman los puntos cercanos y paralelos a su eje y se queda la envolvente alta
(lo que pasa por debajo queda descartado). Escribe data/pereira-puentes.js: por puente, sus extremos y el perfil
(fracción del largo ×1000, cota en decímetros). El viaducto César Gaviria se ajusta a una recta, que es como está modelado.

    python3 tools/igac_puentes.py carpeta_con_capa8_y_capa9 [--escribir]
"""
import sys, os, json, math, statistics as st
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mapa
D = sys.argv[1]; ESCRIBIR = '--escribir' in sys.argv
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'pereira-puentes.js')
W = mapa.load(); M = W['M']; gz = mapa.suelo(W)
def loc(lon, lat): return ((lon - M['lon0']) * M['kx'] - M['x0'], (lat - M['lat0']) * M['ky'] - M['y0'])
ok = lambda z: z is not None and z > 800

G = {}   # puntos con cota y dirección, cada 3 m a lo largo de vías y bordes de vía
for name in ('capa8.json', 'capa9.json'):
    for f in json.load(open(os.path.join(D, name))):
        for path in f['geometry'].get('paths', []):
            P = [(*loc(p[0], p[1]), p[2] if len(p) > 2 else None) for p in path]
            for k in range(1, len(P)):
                a, b = P[k - 1], P[k]
                if not (ok(a[2]) and ok(b[2])): continue
                l = math.hypot(b[0] - a[0], b[1] - a[1])
                if l < .2 or l > 150: continue
                ux, uy = (b[0] - a[0]) / l, (b[1] - a[1]) / l; n = max(1, int(l / 3))
                for q in range(n + 1):
                    t = q / n; x = a[0] + (b[0] - a[0]) * t; y = a[1] + (b[1] - a[1]) * t
                    G.setdefault((int(x // 12), int(y // 12)), []).append((x, y, a[2] + (b[2] - a[2]) * t, ux, uy))
def cerca(x, y, tx, ty, lat, lon=6):
    c = (int(x // 12), int(y // 12)); r = int(lat // 12) + 1; zs = []
    for i in range(c[0] - r, c[0] + r + 1):
        for j in range(c[1] - r, c[1] + r + 1):
            for s in G.get((i, j), []):
                dx, dy = s[0] - x, s[1] - y
                if abs(dx * tx + dy * ty) < lon and abs(dy * tx - dx * ty) < lat and abs(s[3] * tx + s[4] * ty) > .8: zs.append(s[2])
    return zs
def tablero(x, y, tx, ty, lat):
    """Envolvente alta: la mediana de los puntos que quedan a menos de 1,2 m del más alto."""
    zs = cerca(x, y, tx, ty, lat)
    if len(zs) < 2: return None
    top = max(zs); hi = [z for z in zs if z >= top - 1.2]
    return st.median(hi) if len(hi) >= 2 else None

# --- viaducto César Gaviria: recta por la envolvente alta a lo largo de su eje
V = M['viaducto']['p']; cum = [0]
for k in range(1, len(V)): cum.append(cum[-1] + math.hypot(V[k][0] - V[k - 1][0], V[k][1] - V[k - 1][1]))
LV = cum[-1]; xs = []; ys = []; low = []
for k in range(1, len(V) - 1):
    l = math.hypot(V[k + 1][0] - V[k - 1][0], V[k + 1][1] - V[k - 1][1]); tx, ty = (V[k + 1][0] - V[k - 1][0]) / l, (V[k + 1][1] - V[k - 1][1]) / l
    z = tablero(V[k][0], V[k][1], tx, ty, 16)
    if z is not None: xs.append(cum[k]); ys.append(z)
    low += cerca(V[k][0], V[k][1], tx, ty, 16)
mx, my = st.mean(xs), st.mean(ys); sl = sum((a - mx) * (b - my) for a, b in zip(xs, ys)) / sum((a - mx) ** 2 for a in xs); recta = lambda s: my + sl * (s - mx)
res = [abs(b - recta(a)) for a, b in zip(xs, ys)]
print('viaducto: %d puntos de tablero · recta %.1f → %.1f m (%.1f ‰) · desvío máximo %.2f m · cota más baja debajo %.1f · antes %.1f → %.1f' % (len(xs), recta(0), recta(LV), sl * 1000, max(res), min(low), M['viaducto']['za'], M['viaducto']['zb']))
def en_viaducto(x, y):
    best = (1e9, 0)
    for k in range(1, len(V)):
        ax, ay = V[k - 1]; sx, sy = V[k][0] - ax, V[k][1] - ay; l2 = sx * sx + sy * sy; t = max(0, min(1, ((x - ax) * sx + (y - ay) * sy) / l2)); d = math.hypot(ax + sx * t - x, ay + sy * t - y)
        if d < best[0]: best = (d, cum[k - 1] + t * math.sqrt(l2))
    return best

# --- puentes de calle del mapa
NODO = {}; EXT = {}; recs = []; stat = dict(total=0, real=0, parcial=0, sin=0, viaducto=0); dif = []
B = [(cls, hw, fl, ni, pts) for cls, hw, fl, ni, pts in W['roads'] if cls not in (3, 4, 5) and fl & 2 and any(p[0] < 7300 and p[1] < 4700 for p in pts)]
B.sort(key=lambda r: 0 if all(en_viaducto(*p)[0] < 14 for p in r[4]) else 1)   # primero los del viaducto, para que sus nudos manden
for cls, hw, fl, ni, pts in B:
    stat['total'] += 1; n = len(pts); c = [0]
    for k in range(1, n): c.append(c[-1] + math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]))
    L = c[-1]
    if L < 4: stat['sin'] += 1; continue
    via = all(en_viaducto(*p)[0] < 14 for p in pts); z = [None] * n
    for k in range(n):
        key = (pts[k][0], pts[k][1])
        if key in NODO: z[k] = NODO[key]; continue
        ev = en_viaducto(*pts[k])
        if ev[0] < 14 and 0 <= ev[1] <= LV: z[k] = recta(ev[1])   # sobre el viaducto: la recta con la que está modelado
        else:
            a = pts[max(0, k - 1)]; b = pts[min(n - 1, k + 1)]; l = math.hypot(b[0] - a[0], b[1] - a[1]) or 1
            v = tablero(pts[k][0], pts[k][1], (b[0] - a[0]) / l, (b[1] - a[1]) / l, hw + 4)
            if v is not None and -7 < v - gz(*pts[k]) < 75: z[k] = v
    have = [k for k in range(n) if z[k] is not None]
    if len(have) < 2 or len(have) < n * .4: stat['sin'] += 1; continue
    for k in range(n):   # los vértices sin dato se interpolan entre los que sí tienen
        if z[k] is None:
            a = max([q for q in have if q < k], default=None); b = min([q for q in have if q > k], default=None)
            z[k] = z[b] if a is None else z[a] if b is None else z[a] + (z[b] - z[a]) * (c[k] - c[a]) / (c[b] - c[a])
    for k in have: NODO.setdefault((pts[k][0], pts[k][1]), z[k])
    stat['viaducto' if via else 'real' if len(have) == n else 'parcial'] += 1
    zA, zB = gz(*pts[0]), gz(*pts[-1]); mid = max(range(n), key=lambda k: z[k] - gz(*pts[k])); dif.append((round(z[mid] - gz(*pts[mid]), 1), round(L), M['rn'][ni - 1] if ni else '', pts[0], round(z[0] - zA, 1), round(z[-1] - zB, 1)))
    recs.append([pts[0][0], pts[0][1], pts[-1][0], pts[-1][1], [v for k in range(n) for v in (round(c[k] / L * 1000), round(z[k] * 10))]])
    for k in (0, n - 1): EXT[(pts[k][0], pts[k][1])] = EXT.get((pts[k][0], pts[k][1]), []) + [z[k]]
print(stat)
dif.sort(reverse=True); print('altura máxima del tablero sobre el suelo, largo, nombre, inicio, tablero − suelo en cada extremo:')
for d in dif[:14]: print('  ', d)
print('  … extremos: mediana |tablero − suelo| %.1f m' % st.median([abs(v) for d in dif for v in d[4:6]]))
# estribos: extremos de puente que no continúan en otro puente; ahí el tablero está a la cota del suelo
FIN = {}
for cls, hw, fl, ni, pts in B:
    for k in (0, len(pts) - 1): FIN[(pts[k][0], pts[k][1])] = FIN.get((pts[k][0], pts[k][1]), 0) + 1
EST = [[k[0], k[1], round(v[0], 2)] for k, v in EXT.items() if FIN.get(k, 0) == 1 and en_viaducto(k[0], k[1])[0] > 14] + [[round(V[0][0], 1), round(V[0][1], 1), round(recta(0), 2)], [round(V[-1][0], 1), round(V[-1][1], 1), round(recta(LV), 2)]]
print('estribos', len(EST))
if ESCRIBIR:
    s = "/* Cota real del tablero de los puentes de Pereira según la cartografía básica 1:1.000 del IGAC y el AMCO (2021): extremos del puente en el mapa\n   y perfil (fracción del largo ×1000, cota en decímetros). Datos abiertos del IGAC, CC BY 4.0. Lo genera tools/igac_puentes.py. */\n"
    s += 'const PPUENTES = ' + json.dumps({'v': 1, 'viaducto': {'za': round(recta(0), 2), 'zb': round(recta(LV), 2), 'rio': round(min(low), 1)}, 'estribos': EST, 'b': recs}, separators=(',', ':')) + ';\n'
    open(OUT, 'w').write(s); print('escrito', os.path.normpath(OUT), len(recs), 'puentes')
