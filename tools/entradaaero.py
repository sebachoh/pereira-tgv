#!/usr/bin/env python3
"""Vía de entrada al aeropuerto Matecaña (Pereira): genera src/gfx/entradaaerodata.js.

De la avenida 30 de Agosto a la glorieta de la terminal: el intercambiador con su paso deprimido, los dos puentes de
retorno, la doble calzada que rodea la cabecera 26 y la glorieta. Fuentes, todas públicas:

  · Cartografía básica 1:1.000 del IGAC (Pereira - Dosquebradas - La Virginia): bordes de vía, andenes, cercas y zonas
    duras, de donde salen las cotas de cada calzada y el suelo; y las construcciones del barrio, con la cota de su cubierta.
  · Foto aérea de Esri (World Imagery, zoom 19): los ejes y los anchos, digitalizados sobre ella (tabla EJES).

Uso:
    python3 tools/entradaaero.py bajar DIR                         # descarga el IGAC de la zona a DIR/igac
    python3 tools/entradaaero.py DIR src/gfx/entradaaerodata.js    # genera el módulo de datos

El suelo fino es una malla de 2,5 m en las celdas de 10 m del anexo que toca la vía: en los puntos con cota del IGAC vale
esa cota, en el borde del recuadro la del anexo (matecanadata.js), y entre medias se relaja (ecuación de Laplace).
"""
import sys, os, re, json, math, time, base64, struct, urllib.request, urllib.parse

KX, KY = 110923.05495029295, 110574.0
X = lambda lon: (lon + 75.66) * KX + 6720
Y = lambda lat: (lat - 4.84) * KY + 6360
LON = lambda x: (x - 6720) / KX - 75.66
LAT = lambda y: (y - 6360) / KY + 4.84
ZONA = (-2260, 3380, -560, 3860)
IGAC = 'https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer'
CAPAS = (8, 9, 10, 12, 13, 14)   # Via, Limite_Via, Cerca, Drenaje_L, Construccion_R, Zona_Dura
UA = {'User-Agent': 'map-demo/1.0'}

# ejes de calzada sobre la foto aérea: nombre → (ancho, firme, puntos). Firme: 0 asfalto, 1 losa de concreto, 2 destapado
EJES = {
    # sentido centro → aeropuerto, del ramal que sale de la 30 de Agosto a la glorieta
    'entra': (7.8, 1, [(-748,3657.2),(-765,3656.6),(-780,3656.8),(-800,3657.3),(-820,3657.3),(-840,3656.7),(-860,3656),(-880,3657.3),(-900,3660.8),(-920,3668.8),(-940,3677.8),(-960,3685),(-972,3691),(-982,3698.5),(-990,3706.5),(-1000,3714.8),(-1010,3719),(-1020,3720.9),(-1040,3721.8),(-1060,3722.4),(-1080,3723.8),(-1100,3725.7),(-1120,3727.2),(-1140,3728.2),(-1162,3728.7),(-1185,3728.8),(-1200,3728.2),(-1220,3724.6),(-1245,3717),(-1270,3709.2),(-1285,3704.3),(-1305,3698),(-1325,3692),(-1349,3684.7),(-1370,3679),(-1390,3676.2),(-1405,3676.6),(-1420,3678.4),(-1445,3682.6),(-1470,3688.4),(-1490,3693.3),(-1520,3698),(-1540,3700.3),(-1560,3701.8),(-1580,3703.2),(-1590,3705.2),(-1600,3709.2),(-1610,3714.7),(-1620,3721.6),(-1632,3731.2),(-1650,3745),(-1665,3754.7),(-1680,3761),(-1700,3763.6),(-1720,3761.2),(-1740,3755.6),(-1762,3747.4),(-1780,3741),(-1800,3734.6),(-1820,3728.6),(-1840,3724.2),(-1860,3721.8),(-1880,3720),(-1900,3718.3),(-1920,3716.4),(-1940,3714),(-1956,3709.8),(-1972,3705),(-1982.5,3700),(-2002.5,3687.2),(-2022.5,3673.3),(-2036,3666),(-2051.5,3660.4),(-2067,3654.6),(-2080,3650.4),(-2095,3648.2),(-2110,3646.8),(-2122,3646.5)]),
    # sentido aeropuerto → centro, hasta juntarse con la 30 de Agosto
    'sale': (7.6, 1, [(-2101,3614),(-2098.5,3622),(-2093,3631),(-2086,3637.6),(-2078,3641.6),(-2060,3648),(-2045,3653),(-2032,3658.4),(-2018,3665.7),(-1997.7,3680),(-1977.5,3692.8),(-1967.5,3697.6),(-1953,3702),(-1940,3705),(-1920,3707.6),(-1900,3709.6),(-1880,3711.4),(-1860,3713.2),(-1840,3715.4),(-1820,3719.6),(-1800,3725.4),(-1780,3731.4),(-1762,3737.4),(-1740,3744.6),(-1720,3750),(-1700,3752.2),(-1680,3750),(-1665,3743.8),(-1650,3734),(-1636,3722.8),(-1620,3709.6),(-1605,3699.4),(-1590,3692.4),(-1570,3687),(-1545,3683.8),(-1520,3681.6),(-1495,3678.8),(-1470,3675.4),(-1445,3671.6),(-1420,3668.4),(-1403,3667.3),(-1388,3667.6),(-1370,3670),(-1347,3676.2),(-1323,3683.2),(-1302,3689.4),(-1283,3695.4),(-1257,3703.8),(-1240,3708.8),(-1220,3714.6),(-1200,3718.4),(-1180,3719.6),(-1162,3719.6),(-1140,3718.7),(-1120,3717),(-1100,3715.2),(-1080,3712.9),(-1060,3709.8),(-1042,3706.3),(-1026,3701.4),(-1015,3695.6),(-1008.6,3688),(-1006.6,3679.8),(-1008.2,3670.6),(-1013.8,3663.6),(-1022,3657),(-1030,3651.2),(-1044,3641.4),(-1055.4,3633),(-1066,3624),(-1077,3614.4)]),
    'fusion': (4.6, 0, [(-1066,3624),(-1077,3614.4),(-1087,3605),(-1097,3595),(-1105.4,3588.2),(-1114.6,3581),(-1124.6,3573),(-1140,3560),(-1154,3547.6),(-1170,3533.4),(-1183,3522.4)]),
    # la 30 de Agosto hacia el occidente, que baja al deprimido
    'baja': (7.4, 1, [(-707,3658.9),(-725,3656.6),(-745,3653.6),(-765,3650.8),(-785,3648.8),(-805,3647.4),(-825,3645.8),(-845,3644.4),(-865,3643),(-885,3642.4),(-905,3642.2),(-925,3643),(-945,3644.2),(-962,3645),(-980,3643.4),(-1000,3639.6),(-1015,3635),(-1030,3628.4),(-1045,3620),(-1060,3610.6),(-1075,3600),(-1090,3589.2),(-1105,3578.6),(-1120,3568),(-1135,3557),(-1150,3545.2),(-1166,3531.4),(-1183.1,3516.9),(-1194.7,3508.6),(-1210.5,3498),(-1224.9,3489.7),(-1242,3480.8),(-1263.5,3470.6),(-1280.8,3465),(-1303.2,3458.6)]),
    # carril lateral del deprimido
    'lateral': (3.6, 1, [(-845,3637.8),(-865,3636.6),(-885,3636),(-905,3636),(-925,3636.8),(-945,3638.2),(-962,3639),(-979,3637.4),(-998.4,3633.8),(-1012.6,3629.4),(-1027,3623.1),(-1041.8,3614.8),(-1056.6,3605.4),(-1071.5,3594.9),(-1086.5,3584.1),(-1101.5,3573.5),(-1116.5,3562.9),(-1131.4,3552.1),(-1146.2,3540.4),(-1162,3526.8)]),
    # la 30 de Agosto hacia el centro
    'centro': (7.6, 0, [(-1137.6,3531.9),(-1120,3543.6),(-1100,3557),(-1080,3570),(-1060,3582.8),(-1040,3597),(-1020,3610.6),(-1010,3615.2),(-1000,3618.8),(-980,3624.2),(-960,3626),(-940,3626.6),(-920,3626),(-900,3623.8),(-880,3621),(-860,3618.8),(-840,3620),(-820,3624),(-800,3628.6),(-780,3632.6),(-758.3,3636.4)]),
    # puentes de retorno
    'puenteE': (7.8, 0, [(-986,3627),(-973,3629.6),(-962,3633),(-952.5,3638.6),(-942.5,3647),(-936.4,3655),(-933.8,3663),(-935,3670),(-940,3675.6),(-950,3680.6),(-960,3684)]),
    'puenteO': (10.4, 0, [(-1066,3625),(-1073,3616),(-1075.6,3608.6),(-1074.4,3601.4),(-1069.6,3595),(-1062.4,3591),(-1053,3590.6),(-1042,3595)]),
    # las dos lengüetas de la isla
    'vuelve': (5.6, 0, [(-962,3686),(-971,3691.4),(-981,3694.6),(-990,3694.6),(-996.6,3691.4),(-1001,3686.6),(-1003.6,3680.6),(-1005,3674)]),
    'cruza': (5.2, 0, [(-1044,3707.6),(-1030,3706),(-1016,3703.4),(-1004,3700.8),(-996.6,3701.4),(-992,3704.4),(-988.6,3708)]),
    'casa': (4.4, 2, [(-1004,3661.4),(-994,3663.4),(-980,3665),(-964,3664.4),(-950,3661.6),(-938,3660.4)]),
    # Avenida San Mateo: baja del centro por debajo de la 30 de Agosto, y el ramal que sube
    'mateoB': (7.4, 0, [(-838,3643.4),(-850,3639.8),(-860,3635.8),(-868.6,3630.6),(-878.6,3622.4),(-889.9,3610.4),(-898.4,3598.8),(-910,3583),(-922.3,3566.5),(-933,3552.8),(-943.5,3539.6)]),
    'mateoS': (7.0, 0, [(-928.8,3529.7),(-918,3544.4),(-907.6,3557.6),(-893,3569.4),(-879,3580),(-864.6,3590.7),(-845.9,3603.2),(-830.4,3611),(-811.8,3618.4),(-793.6,3625.2),(-776,3631),(-758.3,3636.4)]),
}
GLORIETA = (-2122.5, 3623.3, 23.2, 9.2)      # centro, radio del eje y ancho del anillo
# perfil del paso deprimido (x, cota): los extremos, a nivel; el fondo, 5,9 m bajo los tableros de los dos retornos
FONDO = [(-846, 1338.9), (-862, 1338.4), (-880, 1337.4), (-905, 1336.1), (-930, 1335.35), (-950, 1335.1), (-985, 1334.8), (-1020, 1334.4), (-1050, 1334.1), (-1075, 1334.0), (-1092, 1334.7), (-1110, 1336.1), (-1128, 1337.7), (-1146, 1339.1), (-1160, 1339.75)]
# bordes altos del foso (foto aérea): muro norte y muro sur
FOSO_N = [(-846,3649.4),(-862,3648),(-882,3647.2),(-905,3647),(-925,3647.8),(-945,3649.2),(-962,3650),(-982,3648.6),(-1003,3644.6),(-1018,3640),(-1033,3633.2),(-1048,3624.8),(-1063,3615.4),(-1078,3604.8),(-1093,3594),(-1108,3583.4),(-1123,3572.8),(-1138,3561.6),(-1150,3551.6)]
FOSO_S = [(-1138,3541.6),(-1120,3552.2),(-1110,3559),(-1100,3564.8),(-1090,3571.2),(-1080,3578),(-1070,3585),(-1060,3591),(-1050,3597.6),(-1040,3604.6),(-1026,3614),(-1018,3618.6),(-1000,3625),(-985,3629),(-972,3631),(-958,3631.4),(-940,3631.6),(-920,3631),(-902,3630.2),(-884,3630.6),(-866,3633),(-852,3635.4)]
# la avenida San Mateo bajo la 30 de Agosto (cotas del IGAC en los dos extremos)
BAJO_30 = [(-838, 1339.6), (-852, 1338.7), (-868, 1336.7), (-880, 1334.9), (-892, 1332.9), (-905, 1330.6), (-922, 1327.9), (-943.5, 1325.2)]
NO_COTA = {5011, 6058, 1599, 5690}           # líneas del viaducto de salidas: no son la calzada
PUENTE_30 = (-893, -853)                     # la 30 de Agosto vuela sobre la avenida San Mateo


def pide(u):
    for _ in range(8):
        try:
            r = json.loads(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=90).read())
            if 'error' not in r: return r
        except Exception: pass
        time.sleep(3)
    raise SystemExit('no responde: ' + u[:140])

def bajar(d):
    os.makedirs(os.path.join(d, 'igac'), exist_ok=True)
    for c in CAPAS:
        F, off = [], 0
        while True:
            q = dict(geometry='%f,%f,%f,%f' % (LON(ZONA[0]), LAT(ZONA[1]), LON(ZONA[2]), LAT(ZONA[3])), geometryType='esriGeometryEnvelope', inSR=4326, outSR=4326, spatialRel='esriSpatialRelIntersects', outFields='*', returnZ='true', geometryPrecision=7, orderByFields='OBJECTID', resultOffset=off, resultRecordCount=1000, f='json')
            r = pide(IGAC + '/%d/query?' % c + urllib.parse.urlencode(q)); f = r.get('features', []); F += f; off += len(f)
            if not f or (len(f) < 1000 and not r.get('exceededTransferLimit')): break
        json.dump(F, open(os.path.join(d, 'igac', '%d.json' % c), 'w')); print('igac', c, len(F))


# ───────── geometría ─────────
def suave(P, n=2):   # Chaikin: redondea las esquinas sin mover los extremos
    for _ in range(n):
        Q = [P[0]]
        for a, b in zip(P, P[1:]): Q += [(a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25), (a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75)]
        P = Q + [P[-1]]
    return P
def remuestra(P, paso):
    L = [0]
    for a, b in zip(P, P[1:]): L.append(L[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    n = max(1, round(L[-1] / paso)); out, k = [], 0
    for q in range(n + 1):
        s = L[-1] * q / n
        while k < len(L) - 2 and L[k + 1] < s: k += 1
        t = (s - L[k]) / (L[k + 1] - L[k] or 1); out.append((P[k][0] + (P[k + 1][0] - P[k][0]) * t, P[k][1] + (P[k + 1][1] - P[k][1]) * t))
    return out
def dentro(x, y, P):
    c, j = False, len(P) - 1
    for i in range(len(P)):
        a, b = P[i], P[j]
        if (a[1] > y) != (b[1] > y) and x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]: c = not c
        j = i
    return c
def dlin(x, y, P):
    m = 1e9
    for a, b in zip(P, P[1:]):
        dx, dy = b[0] - a[0], b[1] - a[1]; t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy or 1))); m = min(m, math.hypot(x - a[0] - dx * t, y - a[1] - dy * t))
    return m
def area(P): return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(P, P[1:] + P[:1])) / 2
def tabla(T, x):
    if x >= T[0][0]: return T[0][1]
    for a, b in zip(T, T[1:]):
        if x >= b[0]: return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])
    return T[-1][1]


def main(d, sal):
    lee = lambda c: json.load(open(os.path.join(d, 'igac', '%d.json' % c)))
    pts = []   # (x, y, z, capa): puntos con cota de lo que está en el suelo (los muros traen la coronación: fuera)
    for c in (8, 9, 10, 12, 14):
        for f in lee(c):
            if f['attributes']['OBJECTID'] in NO_COTA and c == 9: continue
            for P in f['geometry'].get('paths', f['geometry'].get('rings', [])):
                Q = [(X(p[0]), Y(p[1]), p[2]) for p in P if len(p) > 2 and p[2] and p[2] > 1200]
                for a, b in zip(Q, Q[1:]):
                    n = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / 4))
                    for k in range(n): pts.append((a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, a[2] + (b[2] - a[2]) * k / n, c))
    reja = {}
    for p in pts: reja.setdefault((int(p[0] // 10), int(p[1] // 10)), []).append(p)
    def cerca(x, y, r, capas):
        g, k = [], int(r // 10) + 1; i, j = int(x // 10), int(y // 10)
        for a in range(i - k, i + k + 1):
            for b in range(j - k, j + k + 1):
                for p in reja.get((a, b), ()):
                    if p[3] in capas and math.hypot(p[0] - x, p[1] - y) < r: g.append(p)
        return g

    # ── cada calzada, cada 5 m, con su cota: la mediana de los bordes de vía y andenes que la tocan ──
    V = {}
    def cotas(P, hw):
        Z = []
        for x, y in P:
            for r in (hw + 1.6, hw + 4, hw + 9):
                g = cerca(x, y, r, (8, 9))
                if len(g) >= 2: break
            if len(g) >= 2: z = sorted(p[2] for p in g); Z.append(z[len(z) // 2])
            else: Z.append(None)
        i = [k for k, z in enumerate(Z) if z is not None]
        for k in range(len(Z)):
            if Z[k] is None:
                a = max([q for q in i if q < k], default=None); b = min([q for q in i if q > k], default=None)
                Z[k] = Z[b] if a is None else Z[a] if b is None else Z[a] + (Z[b] - Z[a]) * (k - a) / (b - a)
        for _ in range(2): Z = [sorted(Z[max(0, k - 3):k + 4])[len(Z[max(0, k - 3):k + 4]) // 2] for k in range(len(Z))]
        for _ in range(14): Z = [Z[0]] + [(Z[k - 1] + 2 * Z[k] + Z[k + 1]) / 4 for k in range(1, len(Z) - 1)] + [Z[-1]]
        return Z
    # las que mandan primero; las demás toman, donde pisan a una anterior, la cota de esa
    ORDEN = ['entra', 'sale', 'centro', 'baja', 'puenteE', 'puenteO', 'vuelve', 'cruza', 'fusion', 'lateral', 'casa', 'mateoS', 'mateoB']
    def en_calzada(x, y, sin, margen=0):
        for n, (w, _, P, Z) in V.items():
            if n in sin: continue
            for k in range(len(P) - 1):
                a, b = P[k], P[k + 1]; dx, dy = b[0] - a[0], b[1] - a[1]; t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy or 1)))
                if math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) < w / 2 + margen: return Z[k] + (Z[k + 1] - Z[k]) * t
        return None
    for n in ORDEN:
        w, f, P = EJES[n]; P = remuestra(suave(P), 5); Z = cotas(P, w / 2)
        hondo = n in ('baja', 'lateral')
        if hondo: Z = [tabla(FONDO, p[0]) if FONDO[0][0] >= p[0] >= FONDO[-1][0] else z for p, z in zip(P, Z)]
        if n == 'lateral': Z = [tabla(FONDO, p[0]) for p in P]
        if n == 'mateoB': Z = [tabla(BAJO_30, p[0]) for p in P]
        if n == 'fusion': Z = [min(z, 1340.2) for z in Z]
        fijo = [None if n in ('entra', 'centro') else en_calzada(p[0], p[1], {'baja', 'lateral', 'mateoB'} if not n in ('lateral', 'mateoB', 'fusion') else {'centro', 'puenteE', 'puenteO', 'sale'}) for p in P]
        if n == 'baja': fijo = [z if p[0] > -790 else None for z, p in zip(fijo, P)]
        if n in ('mateoB', 'lateral'): fijo = [None] * len(P)
        if n == 'fusion': fijo = [z if p[0] > -1072 or p[0] < -1163 else None for z, p in zip([en_calzada(p[0], p[1], {'centro', 'lateral'}) for p in P], P)]
        # el ajuste a la calzada que manda se reparte en 25 m
        dif = [None if a is None else a - z for a, z in zip(fijo, Z)]; k0 = [k for k, a in enumerate(dif) if a is not None]
        if k0: Z = [z + (dif[k] if dif[k] is not None else (lambda q: dif[q] * max(0, 1 - abs(q - k) / 6))(min(k0, key=lambda q: abs(q - k)))) for k, z in enumerate(Z)]
        for _ in range(5): Z = [Z[0]] + [(Z[k - 1] + 2 * Z[k] + Z[k + 1]) / 4 for k in range(1, len(Z) - 1)] + [Z[-1]]
        V[n] = (w, f, P, Z)
        g = max(abs(Z[k + 1] - Z[k]) / 5 for k in range(len(Z) - 1)); print('%-8s %4d puntos  cota %.1f → %.1f  (mín %.1f, máx %.1f)  pendiente máx %.1f %%' % (n, len(P), Z[0], Z[-1], min(Z), max(Z), g * 100))
    cx, cy, r, w = GLORIETA; P = [(cx + r * math.cos(2 * math.pi * k / 36), cy + r * math.sin(2 * math.pi * k / 36)) for k in range(37)]; Z = cotas(P[:-1], w / 2); Z = [(Z[k - 2] + Z[k - 1] + Z[k] + Z[(k + 1) % 36] + Z[(k + 2) % 36]) / 5 for k in range(36)]; Z.append(Z[0]); V['glorieta'] = (w, 1, P, Z); print('glorieta', '%.1f a %.1f' % (min(Z), max(Z)))

    # ── celdas de 10 m del anexo que cambian de malla ──
    src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'matecanadata.js')).read()
    AX, AY, PS, NX, NY = -3680, 2460, 10, 369, 211; H = [1000 + v / 10 for v in struct.unpack('<%dH' % (NX * NY), base64.b64decode(re.search(r'H: "([^"]+)"', src).group(1)))]
    aero = json.loads(re.search(r'^\s*aero: (\{.*\}),\s*$', src, re.M).group(1)); pav = [p[3:] for p in aero['pavimento'] if p[1] and not p[2]] + aero['plataforma']; pav = [[(p[k], p[k + 1]) for k in range(0, len(p), 2)] for p in pav]
    celdas = {}
    for n, (w, _, P, _) in V.items():
        R = w / 2 + (5 if n in ('mateoB', 'mateoS', 'casa') else 15)
        for x, y in P:
            for i in range(int((x - R - AX) // PS), int((x + R - AX) // PS) + 1):
                for j in range(int((y - R - AY) // PS), int((y + R - AY) // PS) + 1):
                    x0, y0 = AX + i * PS, AY + j * PS; q = (max(x0, min(x, x0 + PS)), max(y0, min(y, y0 + PS)))
                    if math.hypot(q[0] - x, q[1] - y) < R: celdas[(i, j)] = 1
    lados = lambda i, j: [(AX + (i + a) * PS, AY + (j + b) * PS) for a in (0, .5, 1) for b in (0, .5, 1)]
    celdas = [c for c in celdas if not any(dentro(x, y, Q) for x, y in lados(*c) for Q in pav) and not (AX + c[0] * PS < -2155) and not (AY + c[1] * PS >= 3700 and AX + c[0] * PS < -1290 and AX + c[0] * PS > -1480 and en_calzada(AX + c[0] * PS + 5, AY + c[1] * PS + 5, (), 16) is None)]
    celdas = sorted(set(celdas)); print('celdas de 10 m con malla fina:', len(celdas))

    # ── suelo: en nudos de 2,5 m, fijos donde hay cota, relajados entre medias ──
    F = {}
    for i, j in celdas:
        for a in range(5):
            for b in range(5): F[(i * 4 + a, j * 4 + b)] = None
    K = {}
    for p in pts: K.setdefault((round((p[0] - AX) / 2.5), round((p[1] - AY) / 2.5)), []).append(p[2])
    gruesa = lambda i, j: (lambda u, v, a, b: (lambda k: (1 - u) * (1 - v) * H[k] + u * (1 - v) * H[k + 1] + (1 - u) * v * H[k + NX] + u * v * H[k + NX + 1])(b * NX + a))((i % 4) / 4, (j % 4) / 4, i // 4, j // 4)
    fijo = {}
    for k in F:
        if k in K: z = sorted(K[k]); fijo[k] = z[len(z) // 2]
        F[k] = fijo.get(k, gruesa(*k))
    cs = set(celdas); borde = lambda k: any((a, b) not in cs for a in {k[0] // 4, (k[0] - 1) // 4} for b in {k[1] // 4, (k[1] - 1) // 4})
    lib = [k for k in F if k not in fijo and not borde(k)]
    for k in F:   # el borde: cota del IGAC si la hay cerca; si no, la del anexo
        if borde(k) and k not in fijo:
            g = cerca(AX + k[0] * 2.5, AY + k[1] * 2.5, 7, (8, 9, 10, 12, 14)); F[k] = sum(p[2] / (1 + math.hypot(p[0] - AX - k[0] * 2.5, p[1] - AY - k[1] * 2.5)) for p in g) / sum(1 / (1 + math.hypot(p[0] - AX - k[0] * 2.5, p[1] - AY - k[1] * 2.5)) for p in g) if g else gruesa(*k)
    for _ in range(260):
        for k in lib: F[k] = (F[(k[0] - 1, k[1])] + F[(k[0] + 1, k[1])] + F[(k[0], k[1] - 1)] + F[(k[0], k[1] + 1)]) / 4
    print('nudos de 2,5 m:', len(F), 'con cota:', len(fijo))

    # ── casas del barrio Matecaña y de la orilla sur: construcciones del IGAC ──
    casas = []
    for f in lee(13):
        for R in f['geometry']['rings'][:1]:
            P = [(X(p[0]), Y(p[1])) for p in R[:-1]]; zt = sorted(p[2] for p in R if len(p) > 2 and p[2])
            if len(P) < 3 or not zt: continue
            a = area(P); c = (sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P))
            if a < 0: P.reverse()
            if not (-1288 < c[0] < -640 and 3530 < c[1] < 3800) or abs(a) < 9: continue
            if min(dlin(c[0], c[1], V[n][2]) for n in ('entra', 'centro', 'sale')) > 95: continue
            g = cerca(c[0], c[1], 22, (8, 9, 10, 12, 14)); casas.append([round(zt[len(zt) // 2] * 10), round(abs(a))] + [round(v * 10) for p in P for v in p])
    print('construcciones:', len(casas))

    js = lambda v: json.dumps(v, separators=(',', ':'), ensure_ascii=False)
    hz = base64.b64encode(struct.pack('<%dH' % (25 * len(celdas)), *[max(0, round((F[(i * 4 + a, j * 4 + b)] - 1200) * 100)) for i, j in celdas for b in range(5) for a in range(5)])).decode()
    with open(sal, 'w') as o:
        o.write('/* Generado por tools/entradaaero.py: la vía de entrada al aeropuerto Matecaña.\n   Cotas y construcciones de la cartografía 1:1.000 del IGAC; ejes y anchos sobre la foto aérea de Esri. Metros del mapa. */\nexport const ENT_DATA = {\n')
        o.write('  /* calzadas: ancho, firme (0 asfalto, 1 losa, 2 destapado) y x, y, cota cada 5 m */\n  vias: {\n' + ',\n'.join('    %s: { w: %g, f: %d, P: %s }' % (n, w, f, js([[round(p[0], 2), round(p[1], 2), round(z, 2)] for p, z in zip(P, Z)])) for n, (w, f, P, Z) in V.items()) + '\n  },\n')
        o.write('  fosoN: %s,\n  fosoS: %s,\n  fondo: %s,\n  glorieta: %s,\n  puente30: %s,\n' % (js(FOSO_N), js(FOSO_S), js(FONDO), js(GLORIETA), js(PUENTE_30)))
        o.write('  /* celdas de 10 m del anexo con malla de 2,5 m (columna, fila) y sus 25 cotas: centímetros sobre 1 200 m, 16 bits */\n  celdas: %s,\n  H: "%s",\n' % (js([v for c in celdas for v in c]), hz))
        o.write('  /* construcciones: cota de cubierta (dm), planta (m²) y contorno (dm) */\n  casas: [\n%s\n  ]\n};\n' % ',\n'.join('    ' + js(c) for c in casas))
    print(sal, os.path.getsize(sal) // 1024, 'KB')

if __name__ == '__main__':
    if len(sys.argv) < 3: raise SystemExit(__doc__)
    if sys.argv[1] == 'bajar': bajar(sys.argv[2])
    else: main(sys.argv[1], sys.argv[2])
