"""Corrige el relieve de Pereira con las cotas oficiales de las calles (cartografía 1:1.000 del IGAC, 2021).
El relieve del mapa es una malla de 30 m que en ciudad se equivoca varios metros; las vías y bordes de vía del IGAC
traen la cota real del suelo. Se ajusta la altura de cada nudo de la malla para que la superficie pase por esas cotas
y se escribe la diferencia en data/pereira-cotas.js (decímetros por nudo). Fuera de la zona con datos la corrección se apaga.
La superficie es la malla que se dibuja: dos triángulos por cuadro, con la diagonal de suroeste a noreste.

    python3 tools/igac_cotas.py carpeta_con_capa8_y_capa9 [--escribir]

Si en la carpeta están también capa12.json y capa15.json (drenajes), las cotas de ríos y quebradas tallan los valles.
"""
import sys, os, json, math, gzip, base64, struct, statistics as st
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mapa
D = sys.argv[1]; ESCRIBIR = '--escribir' in sys.argv
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'pereira-cotas.js')
W = mapa.load(); M = W['M']; H0 = W['H']; NX, NY = M['nx'], M['ny']
IMX, JMX = 246, 160      # nudos de la zona: hasta x = 7380, y = 4800
def loc(lon, lat): return ((lon - M['lon0']) * M['kx'] - M['x0'], (lat - M['lat0']) * M['ky'] - M['y0'])

# la misma limpieza de agujas que hace world.js al leer el relieve (solo en la zona, con margen)
H = [row[:IMX + 12] for row in H0[:JMX + 12]]
for p in range(3):
    lim = 28 if p else 45
    for j in range(1, len(H) - 1):
        for i in range(1, len(H[0]) - 1):
            av = (H[j][i - 1] + H[j][i + 1] + H[j - 1][i] + H[j + 1][i]) / 4
            if abs(H[j][i] - av) > lim: H[j][i] = av
HD = [row[:] for row in H]   # el relieve tal como lo deja world.js: la corrección que se escribe se suma a este
def bil(G, x, y):
    """Altura en (x, y) de la malla tal como se dibuja (dos triángulos por cuadro de 30 m, diagonal de suroeste a noreste)
    y los pesos de los cuatro nudos del cuadro: el que no toca el triángulo pesa cero."""
    fx = min(max(x / 30, 0), IMX - .001); fy = min(max(y / 30, 0), JMX - .001); i = int(fx); j = int(fy); u = fx - i; v = fy - j
    w = (1 - u, u - v, 0.0, v) if u >= v else (1 - v, 0.0, v - u, u)   # nudos (i, j), (i+1, j), (i, j+1), (i+1, j+1)
    return G[j][i] * w[0] + G[j][i + 1] * w[1] + G[j + 1][i] * w[2] + G[j + 1][i + 1] * w[3], i, j, w
def pesos(i, j, w): return ((j, i, w[0]), (j, i + 1, w[1]), (j + 1, i, w[2]), (j + 1, i + 1, w[3]))

# puentes del mapa y viaducto: ahí la cota de la vía es la del tablero, no la del suelo
BR = {}
def marca(a, b):
    l = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, int(l / 6))
    for q in range(n + 1):
        x = a[0] + (b[0] - a[0]) * q / n; y = a[1] + (b[1] - a[1]) * q / n; BR.setdefault((int(x // 16), int(y // 16)), []).append((x, y))
vp = M['viaducto']['p']; VZ = [M['viaducto']['za'], M['viaducto']['zb']]
_pu = os.path.join(os.path.dirname(OUT), 'pereira-puentes.js')
if os.path.exists(_pu):
    _v = json.loads(open(_pu).read().split('const PPUENTES = ', 1)[1].rstrip().rstrip(';')).get('viaducto')
    if _v: VZ = [_v['za'], _v['zb']]   # rasante medida del tablero
def viad(x, y):
    """Distancia al eje del viaducto César Gaviria y cota del tablero en ese punto."""
    bd = 1e9; bk = 0
    for k in range(1, len(vp)):
        ax, ay = vp[k - 1]; sx, sy = vp[k][0] - ax, vp[k][1] - ay; t = max(0, min(1, ((x - ax) * sx + (y - ay) * sy) / (sx * sx + sy * sy))); d = math.hypot(ax + sx * t - x, ay + sy * t - y)
        if d < bd: bd = d; bk = k - 1 + t
    return bd, VZ[0] + (VZ[1] - VZ[0]) * bk / (len(vp) - 1)
VB = (min(p[0] for p in vp) - 140, min(p[1] for p in vp) - 140, max(p[0] for p in vp) + 140, max(p[1] for p in vp) + 140)
cerca_viad = lambda x, y, r: VB[0] < x < VB[2] and VB[1] < y < VB[3] and viad(x, y)[0] < r
for cls, hw, fl, ni, pts in W['roads']:
    if cls in (3, 4) or not fl & 2: continue
    if all(cerca_viad(p[0], p[1], 14) for p in pts): continue   # las calzadas del propio viaducto: se resuelve con la cota del tablero, abajo
    for k in range(1, len(pts)): marca(pts[k - 1], pts[k])
def en_tablero(x, y, z):
    """¿Es un punto del tablero del viaducto (y no del suelo de debajo)? A menos de 17 m del eje y a menos de 5 m bajo su rasante."""
    if not cerca_viad(x, y, 17): return False
    return z > viad(x, y)[1] - 5
def en_puente(x, y):
    c = (int(x // 16), int(y // 16))
    for i in (c[0] - 1, c[0], c[0] + 1):
        for j in (c[1] - 1, c[1], c[1] + 1):
            for p in BR.get((i, j), []):
                if abs(p[0] - x) < 15 and abs(p[1] - y) < 15: return True
    return False

# muestras del suelo: vértices de vías y bordes de vía, y puntos intermedios cada 8 m
S = []; ok = lambda z: z is not None and z > 800
for name in ('capa8.json', 'capa9.json'):
    for f in json.load(open(os.path.join(D, name))):
        for path in f['geometry'].get('paths', []):
            P = [(*loc(p[0], p[1]), p[2] if len(p) > 2 else None) for p in path]
            for k, p in enumerate(P):
                if not ok(p[2]): continue
                S.append(p)
                if k and ok(P[k - 1][2]):
                    a = P[k - 1]; l = math.hypot(p[0] - a[0], p[1] - a[1]); n = int(l / 8)
                    if l < 120:
                        for q in range(1, n): t = q / n; S.append((a[0] + (p[0] - a[0]) * t, a[1] + (p[1] - a[1]) * t, a[2] + (p[2] - a[2]) * t))
S = [s for s in S if 0 < s[0] < IMX * 30 - 31 and 0 < s[1] < JMX * 30 - 31 and not en_puente(s[0], s[1]) and not en_tablero(*s)]
# en los estribos de los puentes el tablero está a la cota del suelo: se añaden como muestras (un puñado alrededor de cada uno)
pu = os.path.join(os.path.dirname(OUT), 'pereira-puentes.js')
if os.path.exists(pu):
    E = json.loads(open(pu).read().split('const PPUENTES = ', 1)[1].rstrip().rstrip(';')).get('estribos', [])
    for x, y, z in E:
        if 0 < x < IMX * 30 - 40 and 0 < y < JMX * 30 - 40: S += [(x + a, y + b, z) for a in (-7, 0, 7) for b in (-7, 0, 7)]
    print('estribos de puente añadidos', len(E))
print('muestras del suelo', len(S))
# Ríos y quebradas (capas 12 y 15 del IGAC, si están en la carpeta): la cota del agua es el fondo del valle, justo lo que el relieve
# de radar no ve —y bajo el viaducto ve el tablero en vez del río—. Se quedan siempre: ni son puentes ni se filtran como valores sueltos.
SH = []; visto = set()
for name in ('capa12.json', 'capa15.json'):
    fp = os.path.join(D, name)
    if not os.path.exists(fp): continue
    for f in json.load(open(fp)):
        g = f['geometry']
        for path in g.get('paths') or g.get('rings') or []:
            P = [(*loc(p[0], p[1]), p[2] if len(p) > 2 else None) for p in path]
            for k, p in enumerate(P):
                if not ok(p[2]): continue
                pts = [p]
                if k and ok(P[k - 1][2]):
                    a = P[k - 1]; l = math.hypot(p[0] - a[0], p[1] - a[1]); n = int(l / 8)
                    if l < 150: pts += [(a[0] + (p[0] - a[0]) * q / n, a[1] + (p[1] - a[1]) * q / n, a[2] + (p[2] - a[2]) * q / n) for q in range(1, n)]
                for x, y, z in pts:
                    c = (int(x // 4), int(y // 4))
                    if c in visto or not (0 < x < IMX * 30 - 31 and 0 < y < JMX * 30 - 31): continue
                    visto.add(c); SH.append((x, y, z))
# el agua no puede quedar muy por encima de lo que vio el radar (que ve copas y laderas, nunca menos que el suelo): fuera las cotas absurdas
n0 = len(SH); SH = [s for s in SH if s[2] - bil(H, s[0], s[1])[0] < 8]
print('muestras de ríos y quebradas', len(SH), '(descartadas por quedar más de 8 m sobre el relieve: %d)' % (n0 - len(SH)))
# El relieve del mapa es de radar: en ciudad ve tejados, y las manzanas de torres salen como cerros de 10 a 15 m. Donde hay cotas
# de calle cerca, el ajuste de abajo lo arregla; en los huecos de la cartografía (casi todo el Centro) no. Ahí, en los nudos con
# edificios y sin ninguna cota a menos de 60 m, se recorta lo que sobresalga más de 2 m de la apertura morfológica (erosión y
# dilatación, ventana de 150 m): quita los bultos estrechos sin tocar laderas ni vaguadas. Como mucho, 20 m.
NB = [[0] * len(H[0]) for _ in H]; NS = [[0] * len(H[0]) for _ in H]
for kind, h, pts in W['blds']:
    i = round(sum(p[0] for p in pts) / len(pts) / 30); j = round(sum(p[1] for p in pts) / len(pts) / 30)
    if 0 <= j < len(H) and 0 <= i < len(H[0]): NB[j][i] += 1
for s_ in S + SH: NS[round(s_[1] / 30)][round(s_[0] / 30)] += 1
def ventana(G, f, r=2): return [[f(G[jj][ii] for jj in range(max(0, j - r), min(len(G), j + r + 1)) for ii in range(max(0, i - r), min(len(G[0]), i + r + 1))) for i in range(len(G[0]))] for j in range(len(G))]
AP = ventana(ventana(H, min), max); CERCA = ventana(NS, max); nrec = 0; mrec = 0
for j in range(1, len(H) - 1):
    for i in range(1, len(H[0]) - 1):
        if not CERCA[j][i] and sum(NB[jj][ii] for jj in (j - 1, j, j + 1) for ii in (i - 1, i, i + 1)) >= 3 and H[j][i] > AP[j][i] + 2:
            c = min(20, H[j][i] - AP[j][i] - 2); nrec += 1; mrec = max(mrec, c); H[j][i] -= c
print('bultos de edificio recortados en %d nudos sin cotas cerca (hasta %.1f m)' % (nrec, mrec))
# fuera valores sueltos: los que se apartan más de 6 m de la mediana de su vecindad (pasos elevados, errores)
R0 = [s[2] - bil(H, s[0], s[1])[0] for s in S]; B = {}
for s, r in zip(S, R0): B.setdefault((int(s[0] // 60), int(s[1] // 60)), []).append(r)
MED = {k: st.median(v) for k, v in B.items()}
def med9(s):
    c = (int(s[0] // 60), int(s[1] // 60)); v = [MED[(c[0] + a, c[1] + b)] for a in (-1, 0, 1) for b in (-1, 0, 1) if (c[0] + a, c[1] + b) in MED]; return st.median(v)
# junto al viaducto no se filtra: ahí el relieve del mapa está mal hasta en 55 m y cualquier mediana engaña
keep = [abs(r - med9(s)) <= 6 or cerca_viad(s[0], s[1], 130) for s, r in zip(S, R0)]
S = [s for s, k in zip(S, keep) if k] + SH; R0 = [r for r, k in zip(R0, keep) if k] + [s[2] - bil(H, s[0], s[1])[0] for s in SH]
q = lambda a, p: sorted(a)[min(len(a) - 1, int(len(a) * p))]
print('tras limpiar', len(S), '· diferencia calle − relieve del mapa: p5 %.1f  mediana %.1f  p95 %.1f  ·  error absoluto: mediana %.2f  p90 %.2f' % (q(R0, .05), q(R0, .5), q(R0, .95), q([abs(r) for r in R0], .5), q([abs(r) for r in R0], .9)))

# ajuste: corrección por nudo para que la malla (triángulos) pase por las muestras
DZ = [[0.0] * (IMX + 1) for _ in range(JMX + 1)]; KN = [[0.0] * (IMX + 1) for _ in range(JMX + 1)]
PRE = [(s[2], *bil(H, s[0], s[1])) for s in S]   # z, h0, i, j, pesos
for it in range(24):
    A = [[0.0] * (IMX + 1) for _ in range(JMX + 1)]; Wt = [[0.0] * (IMX + 1) for _ in range(JMX + 1)]
    for z, h0, i, j, w4 in PRE:
        r = z - h0 - sum(DZ[jj][ii] * w for jj, ii, w in pesos(i, j, w4))
        for jj, ii, w in pesos(i, j, w4): A[jj][ii] += w * r; Wt[jj][ii] += w
    for j in range(JMX + 1):
        for i in range(IMX + 1):
            if Wt[j][i] > .6: DZ[j][i] += .85 * A[j][i] / Wt[j][i]; KN[j][i] = 1.0
    # Amortiguamiento: donde una quebrada honda queda pegada a una calle, la malla de 30 m no puede pasar por las dos y el ajuste oscila
    # (nudos vecinos a +80 y −80 m). Cada nudo cede hacia la media de sus vecinos con dato, tanto más cuanto menos muestras lo sostienen.
    N2 = [row[:] for row in DZ]
    for j in range(1, JMX):
        for i in range(1, IMX):
            if not KN[j][i]: continue
            v = [DZ[jj][ii] for jj, ii in ((j, i - 1), (j, i + 1), (j - 1, i), (j + 1, i)) if KN[jj][ii]]
            if v: mu = 2.5 / (Wt[j][i] + 2.5); N2[j][i] = max(-80, min(80, (1 - mu) * DZ[j][i] + mu * sum(v) / len(v)))
    DZ = N2
kn = sum(sum(r) for r in KN); print('nudos con dato', int(kn), 'de', (IMX + 1) * (JMX + 1))
# nudos sin calles cerca: se rellenan por difusión desde los que sí tienen (y cero en el borde de la zona)
for it in range(400):
    for j in range(1, JMX):
        for i in range(1, IMX):
            if not KN[j][i]: DZ[j][i] = (DZ[j][i - 1] + DZ[j][i + 1] + DZ[j - 1][i] + DZ[j + 1][i]) / 4
# Nudos donde se admite una corrección grande: junto a un río o quebrada con cota (a dos nudos) y a la sombra del viaducto.
HY = [[0] * (IMX + 1) for _ in range(JMX + 1)]
for x, y, z in SH: HY[min(JMX, round(y / 30))][min(IMX, round(x / 30))] = 1
HY = ventana(HY, max); SOMBRA = [[1 if cerca_viad(i * 30, j * 30, 85) else 0 for i in range(IMX + 1)] for j in range(JMX + 1)]
# un suavizado ligero quita el ruido de nudo a nudo (no en esos nudos: ahí la corrección cambia de golpe y suavizarla devolvería el bulto)
SM = [row[:] for row in DZ]
for j in range(1, JMX):
    for i in range(1, IMX):
        if not HY[j][i] and not SOMBRA[j][i]: SM[j][i] = .6 * DZ[j][i] + .1 * (DZ[j][i - 1] + DZ[j][i + 1] + DZ[j - 1][i] + DZ[j + 1][i])
DZ = SM
# A la sombra del viaducto el radar vio el tablero como si fuera suelo: los nudos sin dato de ahí no heredan la corrección de sus
# vecinos, sino su cota (la superficie se tiende entre las calles, el río y las quebradas de alrededor).
T = [[H[j][i] + DZ[j][i] for i in range(IMX + 1)] for j in range(JMX + 1)]; ns = 0
for it in range(400):
    for j in range(1, JMX):
        for i in range(1, IMX):
            if SOMBRA[j][i] and not KN[j][i]: T[j][i] = (T[j][i - 1] + T[j][i + 1] + T[j - 1][i] + T[j + 1][i]) / 4
for j in range(1, JMX):
    for i in range(1, IMX):
        if SOMBRA[j][i] and not KN[j][i]: DZ[j][i] = T[j][i] - H[j][i]; ns += 1
print('nudos a la sombra del viaducto rellenados con la cota de sus vecinos:', ns)
# en ladera abrupta y con pocas calles la diferencia llega a 30 m y arrastraría cerros enteros: se acota a ±15 m,
# salvo junto a ríos y quebradas y bajo el viaducto, donde el dato es firme y la diferencia real pasa de 50 m
for j in range(JMX + 1):
    for i in range(IMX + 1):
        L = 80 if HY[j][i] or SOMBRA[j][i] else 15; DZ[j][i] = L * math.tanh(DZ[j][i] / L)
sm = lambda t: 0 if t <= 0 else 1 if t >= 1 else t * t * (3 - 2 * t)
# Puntos de control en los huecos de la cartografía (el Centro): la diferencia en cada punto se reparte, ponderada por la inversa
# del cuadrado de la distancia, entre los nudos sin cota de calle que quedan a menos de 450 m; junto a nudos con dato se apaga.
cf = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cotas_control.json')
if os.path.exists(cf):
    CC = json.load(open(cf)); CP = []
    for lat, lon, alt in CC['puntos']:
        x, y = loc(lon, lat)
        if 0 < x < IMX * 30 - 31 and 0 < y < JMX * 30 - 31: CP.append((x, y, alt - CC['altura_camara'] - bil(H, x, y)[0] - bil(DZ, x, y)[0]))
    DD = [[0 if KN[j][i] else 99 for i in range(IMX + 1)] for j in range(JMX + 1)]   # distancia (en nudos) al nudo con dato más cercano
    for it in range(2):
        for j in (range(JMX + 1) if not it else range(JMX, -1, -1)):
            for i in (range(IMX + 1) if not it else range(IMX, -1, -1)):
                for dj, di in ((-1, 0), (0, -1), (1, 0), (0, 1)):
                    jj, ii = j + dj, i + di
                    if 0 <= jj <= JMX and 0 <= ii <= IMX and DD[jj][ii] + 1 < DD[j][i]: DD[j][i] = DD[jj][ii] + 1
    ADD = [[0.0] * (IMX + 1) for _ in range(JMX + 1)]
    for j in range(JMX + 1):
        for i in range(IMX + 1):
            if not DD[j][i]: continue
            sw = sr = 0; dm = 1e9
            for x, y, r in CP:
                d2 = (i * 30 - x) ** 2 + (j * 30 - y) ** 2; dm = min(dm, d2); w = 1 / (d2 + 900); sw += w; sr += w * r
            if dm < 450 ** 2: ADD[j][i] = sr / sw * sm(DD[j][i] / 4) * sm((450 - math.sqrt(dm)) / 150)
    for j in range(JMX + 1):
        for i in range(IMX + 1): DZ[j][i] += ADD[j][i]
    print('puntos de control %d · diferencia antes: %s · después: %s' % (len(CP), ' '.join('%+.1f' % c[2] for c in CP), ' '.join('%+.1f' % (c[2] - bil(ADD, c[0], c[1])[0]) for c in CP)))
R1 = [z - h0 - sum(DZ[jj][ii] * w for jj, ii, w in pesos(i, j, w4)) for z, h0, i, j, w4 in PRE]
print('después: error absoluto mediana %.2f  p90 %.2f  p99 %.2f' % (q([abs(r) for r in R1], .5), q([abs(r) for r in R1], .9), q([abs(r) for r in R1], .99)))
# a la corrección se le suma lo recortado a los bultos de edificio, y todo se apaga hacia el borde de la zona con datos
# (este y norte); al oeste y al sur acaba el mapa
for j in range(JMX + 1):
    for i in range(IMX + 1): DZ[j][i] = (DZ[j][i] + H[j][i] - HD[j][i]) * sm((7320 - i * 30) / 320) * sm((4740 - j * 30) / 400)
ext = sorted(((DZ[j][i], i * 30, j * 30) for j in range(JMX + 1) for i in range(IMX + 1)), key=lambda e: e[0])
print('correcciones extremas (m, x, y): más bajas', [(round(a), b, c) for a, b, c in ext[:4]], '· más altas', [(round(a), b, c) for a, b, c in ext[-4:]])
fl = [v for row in DZ for v in row]; print('corrección por nudo: mín %.1f  p5 %.1f  mediana %.1f  p95 %.1f  máx %.1f' % (min(fl), q(fl, .05), q(fl, .5), q(fl, .95), max(fl)))
for name, x, y in (('Parque Olaya', 2800, 2960), ('Plaza de Bolívar', 2876, 3521), ('Megabús Central (Carrera 6)', 2870, 3663), ('Bulto junto a Megabús Central', 2940, 3630), ('Viaducto, lado Pereira', 3690, 3500), ('Bajo el viaducto, Carrera 4', 3777, 3747), ('Bajo el viaducto, río Otún', 3830, 3895), ('Quebrada bajo el acceso norte', 3862, 3990), ('San Judas', 4075, 3715), ('Av. 30 de Agosto / deprimido', 2258, 3077), ('Estación Ferrocarril', 3533, 3126)):
    print('  %-30s relieve %.1f → %.1f' % (name, bil(HD, x, y)[0], bil(HD, x, y)[0] + bil(DZ, x, y)[0]))
if ESCRIBIR:
    raw = b''.join(struct.pack('<h', max(-32000, min(32000, round(DZ[j][i] * 10)))) for j in range(JMX + 1) for i in range(IMX + 1))
    s = "/* Corrección del relieve de Pereira con las cotas de las calles de la cartografía básica 1:1.000 del IGAC y el AMCO (2021):\n   decímetros que se suman a cada nudo de la malla de 30 m. Datos abiertos del IGAC, CC BY 4.0. Lo genera tools/igac_cotas.py. */\n"
    s += 'const PCOTAS = ' + json.dumps({'v': 1, 'nx': IMX + 1, 'ny': JMX + 1, 'd': base64.b64encode(gzip.compress(raw, 9)).decode()}, separators=(',', ':')) + ';\n'
    open(OUT, 'w').write(s); print('escrito', os.path.normpath(OUT), len(s) // 1024, 'KB')
