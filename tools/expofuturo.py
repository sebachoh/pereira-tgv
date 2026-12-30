"""Expofuturo (Pereira), entre la carrera 19 y la calle 94: junta en src/gfx/expofuturodata.js lo que necesita gfx/expofuturo.js.
El recinto cae sobre el borde occidental del recuadro del estadio (tools/estadio.py): aquí se arma un recuadro propio de
490 × 300 m (x de -4 280 a -3 790, y de 2 460 a 2 760), cada 5 m, que se cose al estadio, a Cerritos y al relieve lejano.

  · el suelo: los puntos con cota de la cartografía 1:1.000 del IGAC (vías, límites de vía, cercas, muros, drenajes y zonas duras),
    por distancia inversa. Junto a cada nudo va cuánto hay que creerle: 0 donde no hay puntos a menos de 45 m;
  · del IGAC también: la planta de los edificios (capa Construccion_R), los muros, las cercas y las piscinas;
  · de OpenStreetMap (© colaboradores, ODbL): las calles, corridas 6,5 m al oriente y 6 m al sur, como en el estadio;
  · de la foto aérea de Esri: dónde hay árboles y qué tan ancha es cada copa.

uso: python3 tools/expofuturo.py [carpeta de trabajo] [salida.js]    (necesita Pillow)"""
import sys, os, io, json, math, time, base64, struct, urllib.request, urllib.parse

IGAC = "https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer"
ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/%d/%d/%d"
KX, KY = 110923.05495029295, 110574
X0, Y0, X1, Y1, PASO = -4280, 2460, -3790, 2760, 5
NX, NY = (X1 - X0) // PASO + 1, (Y1 - Y0) // PASO + 1
DES = (6.5, -6.0)                           # OpenStreetMap → IGAC
EX0, EY0, EX1 = -3980, 2160, -3080          # el recuadro del estadio: ahí las calles que tocan esta zona siguen hasta donde iban
PROPIOS = {33029, 33540, 32940, 32981, 32987, 32933}   # Expofuturo, el edificio de enfrente y las casetas: van a mano en expofuturo.js
# calles que en OpenStreetMap no caen sobre la calzada: su eje va trazado sobre la foto aérea y los límites de vía del IGAC
TRAZO = [
    [3, 0, 2, 0, 402507178, (-4046, 2601), (-4029.5, 2620), (-4013, 2640), (-3998, 2658.5), (-3981, 2680), (-3967, 2699.5), (-3952, 2720), (-3943.5, 2731), (-3931, 2743), (-3924.5, 2750), (-3921.8, 2760)],      # calle 94
    [4, 0, 0, 0, 511175401, (-3924.5, 2749.5), (-3917, 2750), (-3903, 2746.5), (-3880, 2735), (-3857, 2720), (-3828, 2698), (-3820, 2695), (-3811, 2694)],
    [4, 0, 2, 0, 527681076, (-4060, 2590), (-4072, 2598), (-4097, 2615), (-4122, 2632.5), (-4149, 2652.5), (-4165, 2664)],                                  # la calle 94 al occidente
    [5, 1, 0, 0, 534905067, (-3866, 2482), (-3878, 2499), (-3887, 2508.5), (-3895, 2510.8), (-3936, 2508.6), (-3944, 2506.5), (-3949, 2501)],                    # la bahía del frente
    [5, 0, 0, 0, 1424907025, (-4154, 2460), (-4152, 2474), (-4146, 2483), (-4136, 2488), (-4120, 2491.5), (-4078, 2499.5), (-4066, 2499.5), (-4056, 2497), (-4030, 2481), (-4001, 2460)]]
QUITA = {511175402, 1011712851, 1011712850, 511175399, 1011712847, 1011712848, 1011712849, 1011712853, 1011712854, 1012142057, 1012142058,       # la glorieta: una plazoleta de asfalto en expofuturo.js
         511175405, 1010952501, 1010965658, 1010965659, 1010965660, 1010965661} | {t[4] for t in TRAZO}                                          # lo de dentro del recinto: ídem
SIN_CORRER = {402507186, 511175408, 511175409, 511175411, 511175412, 511175413, 511175414, 511175415, 511175416}                               # Samanes de Belmonte: ahí el mapa ya casa
carpeta = sys.argv[1] if len(sys.argv) > 1 else "/tmp/expofuturo"
salida = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), "../src/gfx/expofuturodata.js")
os.makedirs(carpeta, exist_ok=True)
lon = lambda x: (x - 6720) / KX - 75.66
lat = lambda y: (y - 6360) / KY + 4.84
juego = lambda p: ((p[0] + 75.66) * KX + 6720, (p[1] - 4.84) * KY + 6360)


def pide(u, t=50):
    for _ in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "map-demo/1.0"}), timeout=t).read()
        except Exception as e: print("reintento", e); time.sleep(3)
    raise SystemExit("no se pudo bajar " + u[:80])


def capa(n):
    f = os.path.join(carpeta, "capa%d.json" % n)
    if not os.path.exists(f):
        q = dict(geometry="%f,%f,%f,%f" % (lon(X0 - 30), lat(Y0 - 30), lon(X1 + 30), lat(Y1 + 30)), geometryType="esriGeometryEnvelope", inSR=4326, outSR=4326, spatialRel="esriSpatialRelIntersects", outFields="*", returnZ="true", f="json")
        open(f, "wb").write(pide(IGAC + "/%d/query?" % n + urllib.parse.urlencode(q)))
    out = []
    for e in json.load(open(f))["features"]:
        g = e["geometry"]; out.append((e["attributes"]["OBJECTID"], [[juego(p) + (p[2],) for p in r] for r in g.get("rings") or g.get("paths") or []]))
    return out


def dentro(x, y, Q):
    c = False; j = len(Q) - 1
    for i in range(len(Q)):
        if (Q[i][1] > y) != (Q[j][1] > y) and x < (Q[j][0] - Q[i][0]) * (y - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]: c = not c
        j = i
    return c


def dseg(p, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]; t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy or 1)))
    return math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t)


def dlin(p, L, cerr=False):
    return min(dseg(p, L[k], L[(k + 1) % len(L)]) for k in range(len(L) if cerr else len(L) - 1))


def dp(P, e):
    if len(P) < 3: return P
    k, d = 0, 0
    for i in range(1, len(P) - 1):
        q = dseg(P[i], P[0], P[-1])
        if q > d: k, d = i, q
    return [P[0], P[-1]] if d < e else dp(P[:k + 1], e)[:-1] + dp(P[k:], e)


def area(P): return sum(P[i - 1][0] * P[i][1] - P[i][0] * P[i - 1][1] for i in range(len(P))) / 2


def anillo(r, e=.25):
    P = [(p[0], p[1]) for p in r]
    if math.dist(P[0], P[-1]) < .05: P = P[:-1]
    k = max(range(len(P)), key=lambda i: math.dist(P[0], P[i])); return dp(P[:k + 1], e)[:-1] + dp(P[k:] + [P[0]], e)[:-1]


r1 = lambda P: [[round(p[0], 1), round(p[1], 1)] for p in P]
CO = capa(13)
techos = [r[0] for _, r in CO if len(r[0]) > 3]

# ── el suelo
PT = []
for n in (8, 9, 10, 11, 12, 14):
    for i, rs in capa(n):
        for r in rs:
            for k in range(len(r)):
                a = r[k]; b = r[k + 1] if k + 1 < len(r) else a
                m = max(1, int(math.dist(a[:2], b[:2]) / 6))
                if not (1230 < a[2] < 1275 and 1230 < b[2] < 1275) or a[2] == 1241.0 or b[2] == 1241.0: m = 1      # 1 241: cota de relleno de la capa
                for q in range(m):
                    t = q / m; x, y, z = (a[c] + (b[c] - a[c]) * t for c in range(3))
                    if not (X0 - 40 < x < X1 + 40 and Y0 - 40 < y < Y1 + 40) or not 1236 < z < 1272 or abs(z - 1241) < .02: continue
                    if any(dentro(x, y, P) for P in techos) or n == 14 and any(dlin((x, y), P, True) < 1.2 for P in techos): continue
                    PT.append((x, y, z))
def mediana_vecina(p):
    v = sorted(q[2] for q in PT if abs(q[0] - p[0]) < 14 and abs(q[1] - p[1]) < 14); return v[len(v) // 2]
PT = [p for p in PT if abs(p[2] - mediana_vecina(p)) < 2.6]       # fuera las cotas que vienen de un alero
H, C = [], []
for j in range(NY):
    for i in range(NX):
        x, y = X0 + i * PASO, Y0 + j * PASO; v = sorted(((q[0] - x) ** 2 + (q[1] - y) ** 2, q[2]) for q in PT)[:14]; s = w = 0
        for d, z in v: k = 1 / (d + 3) ** 1.3; s += k * z; w += k
        H.append(s / w); d = math.sqrt(v[0][0]); C.append(max(0, min(1, (45 - d) / 25)))
for _ in range(2):
    G = H[:]
    for j in range(NY):
        for i in range(NX):
            V = [G[b * NX + a] for b in range(max(0, j - 1), min(NY, j + 2)) for a in range(max(0, i - 1), min(NX, i + 2))]; H[j * NX + i] = G[j * NX + i] * .5 + sum(V) / len(V) * .5
print("suelo: %d puntos, de %.1f a %.1f m" % (len(PT), min(H), max(H)))

# ── calles
f = os.path.join(carpeta, "osm.json")
if not os.path.exists(f): open(f, "wb").write(pide("https://api.openstreetmap.org/api/0.6/map.json?bbox=%f,%f,%f,%f" % (lon(X0 - 60), lat(Y0 - 60), lon(-3500), lat(Y1 + 60))))
E = json.load(open(f))["elements"]; N = {e["id"]: (lambda q: (q[0] + DES[0], q[1] + DES[1]))(juego((e["lon"], e["lat"]))) for e in E if e["type"] == "node"}
CLS = {'primary': 0, 'secondary': 2, 'tertiary': 3, 'residential': 4, 'unclassified': 4, 'living_street': 4, 'service': 5}
def cabe(p):   # hasta dónde se dibuja: este recuadro y, al oriente, el del estadio
    return p[1] <= Y1 + .01 and (X0 - .01 <= p[0] <= EX0 and p[1] >= Y0 - .01 or EX0 <= p[0] <= EX1 and p[1] >= EY0)
def recorta(Q):
    out, act = [], []
    for k in range(len(Q) - 1):
        a, b = Q[k], Q[k + 1]; m = max(1, int(math.dist(a, b)))
        for q in range(m + (k == len(Q) - 2)):
            p = (a[0] + (b[0] - a[0]) * q / m, a[1] + (b[1] - a[1]) * q / m)
            if cabe(p): act.append(p)
            elif act: out.append(act); act = []
    if act: out.append(act)
    return [dp(t, .3) for t in out if len(t) > 3]
toca = lambda P: any(X0 < p[0] < X1 and Y0 < p[1] < Y1 for p in P)
vias = []
for w in E:
    t = w.get("tags", {}); c = CLS.get(t.get("highway"))
    if w["type"] != "way" or c is None or t.get("area") == "yes" or w["id"] in QUITA: continue
    e = DES if w["id"] in SIN_CORRER else (0, 0); Q = [(N[n][0] - e[0], N[n][1] - e[1]) for n in w["nodes"] if n in N]
    for tr in recorta(Q):
        if not toca([(tr[k][0] + (tr[k + 1][0] - tr[k][0]) * q / 9, tr[k][1] + (tr[k + 1][1] - tr[k][1]) * q / 9) for k in range(len(tr) - 1) for q in range(10)]): continue
        fl = (1 if t.get("oneway") == "yes" or t.get("junction") == "roundabout" else 0) | (2 if t.get("bridge") not in (None, "no") else 0) | (4 if t.get("junction") == "roundabout" else 0)
        v = [c, fl, int(t.get("lanes", "0") or 0), int(t.get("layer", "0") or 0), w["id"]]
        for p in tr: v += [round(p[0] * 10), round(p[1] * 10)]
        vias.append(v)
for t in TRAZO: vias.append(t[:5] + [round(c * 10) for p in t[5:] for c in p])
bordes = []                                 # sardineles: límites de vía del IGAC dentro del recuadro
for i, rs in capa(9):
    for r in rs:
        act = []
        for p in r + [(0, 0, 0)]:
            if X0 < p[0] < X1 and Y0 < p[1] < Y1: act.append(p[:2])
            else:
                if len(act) > 1: bordes.append(r1(dp(act, .2)))
                act = []
print("calles", len(vias), "bordes", len(bordes), sum(len(b) for b in bordes))

# ── los demás edificios, los muros, las cercas y las piscinas
casas, manos = [], {}
zs = lambda x, y: H[max(0, min(NY - 1, round((y - Y0) / PASO))) * NX + max(0, min(NX - 1, round((x - X0) / PASO)))]
for i, rs in CO:
    P = anillo(rs[0]); cx, cy = sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P)
    if not (X0 - 15 < cx < X1 and Y0 - 12 < cy < Y1): continue
    z = sorted(p[2] for r in rs for p in r if 1236 < p[2] < 1300); hs = [anillo(r) for r in rs[1:]]
    if area(P) < 0: P.reverse()
    for h in hs:
        if area(h) > 0: h.reverse()
    d = dict(id=i, P=r1(P), H=[r1(h) for h in hs if len(h) > 2], g=round(zs(cx, cy), 1), z=round(z[len(z) // 2], 1) if z else 0)
    if i in PROPIOS: manos[i] = d
    else: casas.append(d)
lin = lambda n: [[i, r1(dp([p[:2] for p in rs[0]], .2))] for i, rs in capa(n) if any(X0 < p[0] < X1 and Y0 < p[1] < Y1 for p in rs[0])]
muros, cercas = lin(11), lin(10)
pisc = [r1(anillo(rs[0])) for _, rs in capa(17) if X0 < rs[0][0][0] < X1 and Y0 < rs[0][0][1] < Y1]
DURAS = {12830, 12831, 13573, 13574, 13575, 13576, 13577, 13578, 13679}
duras = {i: r1(anillo(rs[0])) for i, rs in capa(14) if i in DURAS}
print("casas", len(casas), "a mano", sorted(manos), "muros", len(muros), "cercas", len(cercas), "piscinas", len(pisc))

# ── las copas de la foto aérea
from PIL import Image
f = os.path.join(carpeta, "foto.png"); Z = 18; n2 = 2 ** Z
px = lambda x: (lon(x) + 180) / 360 * n2 * 256
py = lambda y: (1 - math.asinh(math.tan(math.radians(lat(y)))) / math.pi) / 2 * n2 * 256
ax, ay, bx, by = px(X0), py(Y1), px(X1), py(Y0)
if not os.path.exists(f):
    im = Image.new("RGB", (int(bx - ax), int(by - ay)))
    for ty in range(int(ay // 256), int(by // 256) + 1):
        for tx in range(int(ax // 256), int(bx // 256) + 1): im.paste(Image.open(io.BytesIO(pide(ESRI % (Z, ty, tx)))), (int(tx * 256 - ax), int(ty * 256 - ay)))
    im.save(f)
im = Image.open(f).convert("RGB").resize((X1 - X0, Y1 - Y0), Image.BOX); A = im.load(); w, h = im.size
vivos = [r1(anillo(rs[0])) for i, rs in CO]
def copa(i, j):
    r, g, b = A[i, j]; return g >= r and g - b > 9 and r + g + b < 235
M = [[copa(i, j) for i in range(w)] for j in range(h)]
for j in range(h):
    for i in range(w):
        if M[j][i] and any(dentro(X0 + i + .5, Y1 - j - .5, P) for P in vivos): M[j][i] = False
D = [[0 if not M[j][i] else 9 for i in range(w)] for j in range(h)]       # distancia al borde de la copa
for _ in range(9):
    D2 = [f[:] for f in D]
    for j in range(h):
        for i in range(w):
            if D[j][i]: D2[j][i] = min(D[j][i], 1 + min(D[b][a] if 0 <= a < w and 0 <= b < h else 9 for a, b in ((i - 1, j), (i + 1, j), (i, j - 1), (i, j + 1))))
    D = D2
V = sorted(((D[j][i], (i * 7919 + j * 104729) % 997, i, j) for j in range(h) for i in range(w) if D[j][i] >= 2), reverse=True); arb = []
for d, _, i, j in V:
    r = max(1.8, min(5.4, d * 1.15)); x, y = X0 + i + .5, Y1 - j - .5
    if all((x - q[0]) ** 2 + (y - q[1]) ** 2 > (.72 * (r + q[2])) ** 2 for q in arb): arb.append((x, y, r))
print("copas", len(arb))

j1 = lambda o: json.dumps(o, separators=(",", ":"))
hb = base64.b64encode(b"".join(struct.pack("<H", round((z - 1000) * 100)) for z in H)).decode(); cb = base64.b64encode(bytes(round(c * 255) for c in C)).decode()
open(salida, "w").write("""/* Expofuturo (Pereira): lo que junta tools/expofuturo.py. No se edita a mano.
   suelo, plantas, muros, cercas y piscinas: IGAC, cartografía 1:1.000 de Pereira; calles: OpenStreetMap (© colaboradores, ODbL);
   copas de los árboles: foto aérea de Esri. */
export const EXPD = { x0: %d, y0: %d, paso: %d, nx: %d, ny: %d,
  /* cota de cada nudo (cm sobre 1 000 m, 16 bits) y cuánto creerle (0…255) */
  H: '%s',
  C: '%s',
  /* [clase, banderas (1 un sentido, 2 puente, 4 glorieta), carriles, capa, vía de OSM, x, y… en decímetros] */
  vias: %s,
  quita: %s,      /* calles del mapa que no se dibujan: las rehace expofuturo.js */
  manos: %s,
  casas: %s,
  muros: %s, cercas: %s, piscinas: %s,
  /* zonas duras: plazoleta 13575, patio de entrada 13573, parqueadero 13577, el del edificio de enfrente 12830 y 12831 */
  duras: %s,
  bordes: %s,
  /* [x, y, radio de la copa] en decímetros */
  arboles: %s };
""" % (X0, Y0, PASO, NX, NY, hb, cb, j1(vias), j1(sorted(QUITA)), j1(manos), j1(casas), j1(muros), j1(cercas), j1(pisc), j1(duras), j1(bordes), j1([[round(a * 10) for a in q] for q in arb])))
print(os.path.getsize(salida), "bytes")
