"""Terminal de Transporte de Pereira (calle 17 con carrera 22): baja de la cartografía 1:1.000 del IGAC los sardineles
(Limite_Via), los ejes de vía (Via), las zonas duras (Zona_Dura), los muros (Muro) y las construcciones (Construccion_R), todos con la
cota de cada vértice; con las cotas del suelo resuelve dos mallas de alturas de 4 m (la de arriba: plataforma, taludes y calles;
la de abajo: la bahía de taxis) y escribe src/gfx/terminaldata.js en coordenadas del juego.
uso: python3 -I tools/terminal.py [salida.js]      (sin argumentos escribe src/gfx/terminaldata.js)"""
import sys, json, urllib.request, urllib.parse, time, os

B = "https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer"
BBOX = "-75.6953,4.8000,-75.6912,4.8037"
KX, KY = 110923.05495029295, 110574
UA = {"User-Agent": "map-demo/1.0"}
PASO, X0, Y0, NX, NY = 4, 2896, 1988, 68, 74          # malla de arriba
BX0, BY0, BNX, BNY = 3036, 2056, 28, 28               # malla de la bahía
# la bahía: la corta de la plataforma el muro de contención (occidente y norte); por el sur y el oriente sigue a nivel
BAHIA = [[3052.4, 2060], [3051.2, 2072], [3048.9, 2090], [3046.6, 2100], [3044.8, 2112], [3043.4, 2130], [3044.6, 2136], [3049.4, 2141.6], [3056, 2144], [3072, 2149.4], [3086, 2154.2], [3096.5, 2157.6],
         [3112, 2162], [3140, 2150], [3126, 2128], [3121, 2112], [3121, 2090], [3116, 2076], [3114, 2060]]
MANZANA = 4653            # Limite_Via: sardinel de la calzada de buses y, de vuelta, el de la manzana
ISLETAS = {"bomba": 1239, "tienda": 4277, "anden": 3451, "parterre": 5429}
MUROS = {"rampa_o": 2001, "rampa_e": 7544, "puente": 2345}
PATIOS = {"norte": 6378, "sur": 6377}
CONST = {"hexagono": 7231, "bodega": 7263, "carpa": 7301, "bomba": 7296, "tienda": 7304, "azul": 8217, "ovalo": 8219, "escalera": 8229,
         "garita1": 8226, "garita2": 8227, "edificio": 8221, "refugio1": 8222, "refugio2": 8223, "casas": 7267, "taller": 7250, "taller2": 7248, "cuarto": 7272, "oficina": 8220}


def pide(url):
    for _ in range(8):
        try:
            d = json.loads(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40).read())
            if "error" not in d:
                return d
            print("reintento", d["error"].get("message"))
        except Exception as e:
            print("reintento", url[:70], e)
        time.sleep(3)
    raise SystemExit("no se pudo bajar " + url[:90])


def capa(n):
    q = dict(geometry=BBOX, geometryType="esriGeometryEnvelope", inSR=4326, outSR=4326, spatialRel="esriSpatialRelIntersects", outFields="OBJECTID", returnZ="true", geometryPrecision=8, f="json")
    return {f["attributes"]["OBJECTID"]: f["geometry"] for f in pide(B + f"/{n}/query?" + urllib.parse.urlencode(q)).get("features", [])}


def xyz(p):
    return [(p[0] + 75.66) * KX + 6720, (p[1] - 4.84) * KY + 6360, p[2]]


partes = lambda g: [[xyz(p) for p in r] for r in (g.get("paths") or g["rings"])]
primera = lambda g: partes(g)[0]


def simple(P, tol):
    """Douglas-Peucker en planta"""
    if len(P) < 3:
        return P
    a, b = P[0], P[-1]
    dx, dy = b[0] - a[0], b[1] - a[1]
    l = (dx * dx + dy * dy) ** .5
    d = [abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / l if l > .01 else ((p[0] - a[0]) ** 2 + (p[1] - a[1]) ** 2) ** .5 for p in P]
    k = max(range(len(P)), key=lambda i: d[i])
    return [a, b] if d[k] <= tol else simple(P[:k + 1], tol)[:-1] + simple(P[k:], tol)


def dentro(x, y, Q):
    c, j = False, len(Q) - 1
    for i in range(len(Q)):
        if (Q[i][1] > y) != (Q[j][1] > y) and x < (Q[j][0] - Q[i][0]) * (y - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]:
            c = not c
        j = i
    return c


def malla(puntos, x0, y0, nx, ny):
    """interpola las cotas: se fijan los nudos vecinos a un punto con cota y el resto resuelve Laplace (sobrerrelajación)"""
    S, puntos = {}, [p for p in puntos if p[2] > 1375]          # hay vértices sin cota (0)
    for x, y, z in puntos:
        i, j = round((x - x0) / PASO), round((y - y0) / PASO)
        if 0 <= i < nx and 0 <= j < ny:
            w = 1 / (.3 + ((x - x0 - i * PASO) ** 2 + (y - y0 - j * PASO) ** 2) ** .5)
            s = S.setdefault((i, j), [0, 0])
            s[0] += w * z
            s[1] += w
    m = sum(p[2] for p in puntos) / len(puntos)
    H = [[m] * nx for _ in range(ny)]
    for (i, j), (a, b) in S.items():
        H[j][i] = a / b
    for _ in range(1500):
        peor = 0
        for j in range(ny):
            for i in range(nx):
                if (i, j) in S:
                    continue
                v = [H[b][a] for a, b in ((i - 1, j), (i + 1, j), (i, j - 1), (i, j + 1)) if 0 <= a < nx and 0 <= b < ny]
                d = (sum(v) / len(v) - H[j][i]) * 1.8
                H[j][i] += d
                peor = max(peor, abs(d))
        if peor < .002:
            break
    return [round((h - 1390) * 10) for f in H for h in f], len(S)


def denso(P, paso=2):
    out = []
    for a, b in zip(P, P[1:]):
        n = max(1, int(((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2) ** .5 / paso))
        out += [[a[k] + (b[k] - a[k]) * t / n for k in range(3)] for t in range(n)]
    return out + [P[-1]]


lim, via, dura, muro, cons = capa(9), capa(8), capa(14), capa(11), capa(13)
M = primera(lim[MANZANA])
corte = max(range(len(M)), key=lambda i: M[i][0] + 2 * M[i][1] if M[i][1] > 2225 else -1e9)   # la punta nororiental
ini = next(i for i, p in enumerate(M) if p[0] < 3096)
sur = min(range(corte, len(M)), key=lambda i: M[i][1])
fin = next(i for i, p in enumerate(M) if i > sur and p[1] > 2103)
BUSES, CALLE = M[ini:corte + 1], M[corte:fin]
arriba, abajo = denso(BUSES), []
arriba += denso(CALLE)
# el borde de la plataforma, repetido 3 m hacia dentro: así la malla no lo redondea
for a, b in zip(BUSES, BUSES[1:]):
    l = ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2) ** .5
    if l > .3:
        arriba += [[p[0] + (b[1] - a[1]) / l * 3, p[1] - (b[0] - a[0]) / l * 3, p[2]] for p in denso([a, b])]
for g in lim.values():
    for P in partes(g):
        if g is lim[MANZANA]:
            continue
        for p in denso(P):
            (abajo if dentro(p[0], p[1], BAHIA) else arriba).append(p)
abajo += [p for p in denso(M[:0] + M[fin - 14:]) if dentro(p[0], p[1], BAHIA) or p[1] < 2100]
for g in dura.values():
    for P in partes(g):
        for p in denso(P):
            if p[2] > 1300 and not dentro(p[0], p[1], BAHIA) and p[2] < 1414 and (p[1] > 2170 or p[1] < 2075):
                arriba.append(p)
# ejes de la calle 17 y de las calles del norte; se descartan los tableros de los puentes
for g in via.values():
    for P in partes(g):
        for p in P:
            if (p[0] < 2946 and not (p[2] > 1401.6 and 2160 < p[1] < 2185) and p[2] < 1404.2) or (p[1] > 2238 and p[2] < 1400 and p[0] < 3080) or (p[0] > 3098 and 2146 < p[1] < 2200 and p[2] < 1406):
                arriba.append(p)
            if dentro(p[0], p[1], BAHIA) and p[2] < 1406:
                abajo.append(p)
# bajo el edificio no hay cotas del suelo: en cada fachada se toma la de la calzada de buses de enfrente
enfrente = lambda x, y: min(BUSES, key=lambda p: (p[0] - x) ** 2 + (p[1] - y) ** 2)[2]
for t in range(0, 11):
    f = t / 10
    y = 2078 + f * 68
    arriba.append([2985 - f * 9, y, min(BUSES, key=lambda p: abs(p[1] - y) + (99 if p[0] > 3000 else 0))[2]])            # occidente
    y = 2078 + f * 56
    arriba.append([3036.5 - f * 5, y, min(BUSES, key=lambda p: abs(p[1] - y) + (99 if p[0] < 3000 else 0))[2]])          # oriente
    x, y = 2986 + f * 74, 2179 + f * 24
    arriba.append([x, y, enfrente(x - 7, y + 21)])                                                                        # norte
    x, y = 3042 + f * 45, 2152 + f * 15.5
    arriba.append([x, y, enfrente(x + 4, y - 11)])                                                                        # sur del ala oriental
arriba = [p for p in arriba if not dentro(p[0], p[1], BAHIA)] + [p for p in abajo if p[0] > 3098 or p[1] < 2064]
HA, na = malla(arriba, X0, Y0, NX, NY)
HB, nb = malla(abajo, BX0, BY0, BNX, BNY)

c1 = lambda v: f"{v:.1f}".rstrip("0").rstrip(".")
js = lambda P: "[" + ",".join("[" + ",".join(c1(c) for c in p) + "]" for p in P) + "]"
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "gfx", "terminaldata.js")
with open(out, "w") as o:
    o.write("/* Terminal de Transporte de Pereira: cartografía 1:1.000 del IGAC (Limite_Via, Via, Zona_Dura, Muro y Construccion_R), en coordenadas del\n"
            "   juego; cada vértice lleva su cota: [x, y, z]. Lo escribe tools/terminal.py: no se edita a mano. */\n")
    o.write(f"/* alturas del suelo cada {PASO} m, en decímetros sobre 1390 m: {na} nudos con cota del IGAC, el resto interpolado */\n")
    o.write(f"export const TER_MALLA = {{ x0: {X0}, y0: {Y0}, nx: {NX}, ny: {NY}, p: {PASO}, h: {json.dumps(HA, separators=(',', ':'))} }};\n")
    o.write(f"/* la bahía de taxis, 3 a 6 m más abajo que la plataforma ({nb} nudos con cota) */\n")
    o.write(f"export const TER_BAJA = {{ x0: {BX0}, y0: {BY0}, nx: {BNX}, ny: {BNY}, p: {PASO}, h: {json.dumps(HB, separators=(',', ':'))} }};\n")
    o.write(f"export const TER_BAHIA = {js(BAHIA)};\n")
    o.write(f"/* sardinel de la calzada de buses (del pórtico de entrada, por el sur y el occidente, hasta la salida) y el de la manzana, por las calles */\n")
    o.write(f"export const TER_BUSES = {js(simple(BUSES, .2))};\nexport const TER_CALLE = {js(simple(CALLE, .25))};\n")
    for n, L, D in (("ISLA", ISLETAS, lim), ("MURO", MUROS, muro), ("PATIO", PATIOS, dura)):
        o.write(f"export const TER_{n} = {{\n" + ",\n".join(f"  {k}: {js(simple(primera(D[i]), .15))}" for k, i in L.items()) + "\n};\n")
    o.write("/* construcciones: la cota de cada vértice es la de su cubierta */\n")
    o.write("export const TER_CONS = {\n" + ",\n".join(f"  {k}: {js(simple(primera(cons[i]), .2))}" for k, i in CONST.items()) + "\n};\n")
print(out, os.path.getsize(out), "bytes;", len(BUSES), "vértices de la calzada,", len(CALLE), "de la manzana;", na, nb, "nudos")
