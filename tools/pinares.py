"""Avenida Pinares (carrera 17 de Pereira), de la glorieta de la calle 14 a la avenida Juan B. Gutiérrez, y los edificios que rodean la
glorieta. Escribe src/gfx/pinaresdata.js en metros del juego.
· OpenStreetMap (© colaboradores, ODbL): los ejes de las dos calzadas y las plantas marcadas con «o».
· IGAC 1:1.000: el perfil (capas 8 y 9) y las plantas marcadas con «i», con la cota de su cubierta (capa 13).
uso: python3 -I tools/pinares.py carpeta   (con osm.json, de la API de OpenStreetMap, y del IGAC ig9.json, ig13.json y p8_*.json)"""
import sys, os, glob, json, math, statistics
C = sys.argv[1]; KX, KY = 110923.05495029295, 110574
X = lambda lo: (lo + 75.66) * KX + 6720
Y = lambda la: (la - 4.84) * KY + 6360
D = json.load(open(os.path.join(C, 'osm.json')))['elements']
N = {e['id']: (X(e['lon']), Y(e['lat'])) for e in D if e['type'] == 'node'}
V = {e['id']: [N[k] for k in e['nodes']] for e in D if e['type'] == 'way'}
SUR = [74584072, 1056730165, 1056730170, 542347102, 542347083, 542347079, 542347103, 909484391]                    # hacia el oriente
NOR = [918002051, 542347092, 542347091, 1056730163, 1344900294, 1056730167, 1344900293, 1056730166, 75564719]     # hacia la glorieta
def une(ids):
    P = []
    for i in ids: P += V[i] if not P else V[i][1:]
    return P
S, NO = une(SUR), une(NOR)[::-1]
def densa(P, d=2.):
    out = [P[0]]
    for a, b in zip(P, P[1:]):
        n = max(1, round(math.dist(a, b) / d)); out += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(1, n + 1)]
    return out
def cerca(p, P):
    b = (1e9, None)
    for a, c in zip(P, P[1:]):
        dx, dy = c[0] - a[0], c[1] - a[1]; t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy))); q = (a[0] + dx * t, a[1] + dy * t); d = math.dist(p, q)
        if d < b[0]: b = (d, q)
    return b
# el eje de la avenida es la media de las dos calzadas; h, la mitad de lo que las separa
EJE = []
for p in densa(S, 9):
    d, q = cerca(p, NO)
    if p[0] > 3306 and p[0] < 4031: EJE.append([round((p[0] + q[0]) / 2, 1), round((p[1] + q[1]) / 2, 1), round(d / 2, 2)])
AC = [0]
for a, b in zip(EJE, EJE[1:]): AC.append(AC[-1] + math.dist(a[:2], b[:2]))
def st(x, y):
    b = (1e9, 0, 0)
    for k in range(1, len(EJE)):
        a, c = EJE[k - 1], EJE[k]; dx, dy = c[0] - a[0], c[1] - a[1]; l = math.hypot(dx, dy); t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l / l)); d = math.hypot(a[0] + dx * t - x, a[1] + dy * t - y)
        if d < b[0]: b = (d, AC[k - 1] + l * t, (dx * (y - a[1]) - dy * (x - a[0])) / l)
    return b
Z = {}
for f in glob.glob(os.path.join(C, 'p8_*.json')) + [os.path.join(C, 'ig9.json')]:
    for e in json.load(open(f)):
        for r in e['geometry']['paths']:
            for p in r:
                if len(p) > 2 and p[2] > 1300:
                    d, s, o = st(X(p[0]), Y(p[1]))
                    if d < 13 and 6 < s < AC[-1] - 1: Z.setdefault(int(s // 20), []).append(p[2])
perfil = [[k * 20 + 10, round(statistics.median(v), 2)] for k, v in sorted(Z.items()) if len(v) > 1]

area = lambda P: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(P, P[1:] + P[:1])) / 2
def simple(P, e):
    if len(P) < 3: return P
    a, b = P[0], P[-1]; L = math.dist(a, b); m, k = 0, 0
    for i in range(1, len(P) - 1):
        p = P[i]; d = abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / L if L > 1e-6 else math.dist(p, a)
        if d > m: m, k = d, i
    return [a, b] if m <= e else simple(P[:k + 1], e)[:-1] + simple(P[k:], e)
def planta(R, e):
    R = [p[:2] for p in R]
    if math.dist(R[0], R[-1]) < .05: R = R[:-1]
    k = max(range(len(R)), key=lambda i: math.dist(R[i], R[0])); P = simple(R[:k + 1], e)[:-1] + simple(R[k:] + R[:1], e)[:-1]
    if area(P) < 0: P = P[::-1]
    return [[round(x, 1), round(y, 1)] for x, y in P]
edif = {}
B = [e for e in D if e['type'] == 'way' and 'building' in e.get('tags', {})]
OSM = [int(a) for a in '''132473418 132473420 520792659 520794948 1101354983 1337146065 1569831507 1569831508 1569831509 1569831510 1569831511 1570092563
1570092564 1570092565 1570092566 1570092567 1570094286 1570189437 1570189438 1570189439 1570189440 1570189441 1570189442 1570189443
1570189444 1570189445 1570189446 1570189447 1570189448 1570189449 1570189450 1570189451 1570189452 1570189453 1570189454 1570189455
1570189456 1570189457 1570189458 1570189459 1570189460 1570222218 1570222219 1570222220 1570222221 1570709370 1570709371 1570709374
1570709375 1572224309 1572224310 1575501108 1575503161 1575503162 1575503163 1575503164 1575503165 1575503166 1575503167 1575503168
1575503169 1575503170 1575503171 1575503172 1575831529 1575831531 1575884762 1576040704 1576040705 1576040706 1576040707 1576040708
1576040709 1576040710 1576040711 1576060862 1576060864 1576060865 1576060866 1576060867 1576402142 1576402146 1576429545 1576429546
1576429547 1576429548 1576429549 1576429550 1576430426 1576863889 1576863904 1576913754 1576913756 1576917902 1576917903 1576917904
1576917905 1576917907 1576917908 1576917910 1576917911 1576918466 1576918467 1576918473 1576919090 1576919091 1576919092 1576919093
1576919094 1576919095'''.split()]
for i in OSM:
    edif['o%d' % i] = [0, planta(V[i], .5)]
IGAC = [7490, 8314, 7480, 7465, 7472, 7450, 7444, 7436, 8330, 7435, 7432, 8328, 7407, 7418, 7395, 8336, 8346, 8345, 8344, 8097, 7368, 8326, 8201]
for e in json.load(open(os.path.join(C, 'ig13.json'))):
    i = e['attributes']['OBJECTID']
    if i in IGAC:
        r = [(X(p[0]), Y(p[1]), p[2]) for p in e['geometry']['rings'][0]]; z = [p[2] for p in r if p[2] > 1300]
        edif['i%d' % i] = [round(statistics.median(z), 1) if z else 0, planta(r, .6)]
j = lambda o: json.dumps(o, separators=(',', ':'))
sal = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'pinaresdata.js')
open(sal, 'w').write('/* Avenida Pinares (carrera 17 de Pereira) y contorno de la glorieta de la calle 14. Lo escribe tools/pinares.py: no se edita a mano.\n'
  '   eje: [x, y, mitad de la separación entre calzadas] · perfil: [abscisa, cota] · edif: clave → [cota de cubierta (0: sin dato), planta].\n'
  '   Fuentes: OpenStreetMap (© colaboradores, ODbL) y cartografía 1:1.000 del IGAC. */\nexport const PIN = {\n  eje: %s,\n  perfil: %s,\n  edif: {\n%s\n  }\n};\n'
  % (j(EJE), j(perfil), ',\n'.join('    %s: %s' % (k, j(v)) for k, v in edif.items())))
print(len(EJE), 'puntos', round(AC[-1]), 'm', perfil, len(edif))
