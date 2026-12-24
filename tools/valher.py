"""Parque Valher (Dosquebradas, entre las calles 14 y 15 y las carreras 16B y 17A): baja de la cartografía 1:1.000 del IGAC
los bordes de los prados y de la plazoleta de la cancha (capa Via, tipo 6), la cubierta de la cancha y el CAI (capa
Construccion_R) y sus placas (capa Zona_Dura), ajusta un plano a las cotas de esos bordes, baja de OpenStreetMap los
senderos del parque y escribe src/gfx/valherdata.js en coordenadas del juego.
uso: python3 -I tools/valher.py [salida.js]      (sin argumentos escribe src/gfx/valherdata.js)"""
import sys, json, urllib.request, urllib.parse, time, os

B = "https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer"
BBOX = "-75.682718,4.822003,-75.680915,4.823540"
OVERPASS = "https://overpass-api.de/api/interpreter"
KX, KY = 110923.05495029295, 110574
UA = {"User-Agent": "map-demo/1.0"}
# capa 8 (Via, tipo 6): los dos prados grandes, el borde exterior de la plazoleta, el bordillo que rodea la cancha y dos líneas sueltas
PRADO_O, PRADO_S, PLAZA, BORDILLO, LINEA_N, LINEA_S = 18860, 20992, 20265, 20804, 21609, 20300
CUBIERTA, CAI = 21394, 21373            # capa 13 (Construccion_R)
GRADA_O, PLACA_CAI = 9022, 9380         # capa 14 (Zona_Dura): la gradería del occidente de la cancha y la placa del CAI
SENDEROS = [546376050, 546376049]       # OSM: la diagonal del noroccidente y el que cruza del suroriente a la cancha
X0, Y0 = 4300, 4450                     # origen del plano de cotas


def pide(url, data=None):
    req = urllib.request.Request(url, data=data, headers=UA)
    for _ in range(4):
        try:
            return json.loads(urllib.request.urlopen(req, timeout=120).read())
        except Exception as e:
            print("reintento", url[:60], e); time.sleep(4)
    raise SystemExit("no se pudo bajar " + url[:80])


def capa(n):
    q = dict(geometry=BBOX, geometryType="esriGeometryEnvelope", inSR=4326, outSR=4326, spatialRel="esriSpatialRelIntersects", outFields="OBJECTID", returnZ="true", geometryPrecision=8, f="json")
    return {f["attributes"]["OBJECTID"]: f["geometry"] for f in pide(B + f"/{n}/query?" + urllib.parse.urlencode(q)).get("features", [])}


def xy(lon, lat):
    return [round((lon + 75.66) * KX + 6720, 1), round((lat - 4.84) * KY + 6360, 1)]


def linea(P):
    Q = []
    for p in P:
        q = xy(p[0], p[1])
        if not Q or q != Q[-1]:
            Q.append(q)
    return Q


def anillo(P):
    Q = linea(P)
    if len(Q) > 1 and Q[0] == Q[-1]:
        Q.pop()
    a = sum(Q[i - 1][0] * Q[i][1] - Q[i][0] * Q[i - 1][1] for i in range(len(Q))) / 2
    return Q if a > 0 else Q[::-1]          # antihorario


def js(P):
    return '[' + ', '.join(f'[{p[0]:g}, {p[1]:g}]' for p in P) + ']'


def zmed(P):
    zs = sorted(p[2] for p in P if len(p) > 2)
    return zs[len(zs) // 2]


def plano(pts):
    """mínimos cuadrados z = a + b·(x − X0)/50 + c·(y − Y0)/50 (ecuaciones normales de 3 × 3)"""
    S = [[0.0] * 4 for _ in range(3)]
    for x, y, z in pts:
        v = [1.0, (x - X0) / 50, (y - Y0) / 50]
        for i in range(3):
            for j in range(3):
                S[i][j] += v[i] * v[j]
            S[i][3] += v[i] * z
    for i in range(3):                      # Gauss-Jordan
        p = S[i][i]
        S[i] = [e / p for e in S[i]]
        for k in range(3):
            if k != i:
                f = S[k][i]
                S[k] = [a - f * b for a, b in zip(S[k], S[i])]
    a, b, c = (S[i][3] for i in range(3))
    res = [z - (a + b * (x - X0) / 50 + c * (y - Y0) / 50) for x, y, z in pts]
    return a, b / 50, c / 50, (sum(r * r for r in res) / len(res)) ** .5, max(abs(r) for r in res)


via, cons, dura = capa(8), capa(13), capa(14)
g = lambda D, i: D[i].get("paths", D[i].get("rings"))[0]
# las cotas de los bordes del parque y de la plazoleta (sin las del CAI, que son de su cubierta)
pts = []
for i in (PRADO_O, PRADO_S, PLAZA, BORDILLO, LINEA_N, LINEA_S):
    for p in g(via, i):
        q = xy(p[0], p[1]); pts.append((q[0], q[1], p[2]))
a, gx, gy, rms, peor = plano(pts)
cub = g(cons, CUBIERTA)
osm = pide(OVERPASS, ("[out:json][timeout:60];way(id:" + ",".join(map(str, SENDEROS)) + ");out geom;").encode())
sen = {e["id"]: [xy(n["lon"], n["lat"]) for n in e["geometry"]] for e in osm["elements"] if e["type"] == "way"}

out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'valherdata.js')
with open(out, 'w') as o:
    o.write("/* Parque Valher (Dosquebradas): planta de la cartografía 1:1.000 del IGAC (capa Via, tipo 6: bordes de prados y de la\n"
            "   plazoleta; Construccion_R: la cubierta de la cancha y el CAI; Zona_Dura: sus placas) y senderos de OpenStreetMap, en\n"
            "   coordenadas del juego. Lo escribe tools/valher.py: no se edita a mano. Contornos cerrados en sentido antihorario;\n"
            "   z: cota mediana del borde según el IGAC (m). */\n")
    o.write(f"/* plano ajustado a {len(pts)} cotas de bordes: z = z0 + gx·(x − {X0}) + gy·(y − {Y0}); error medio {rms:.2f} m, peor {peor:.2f} m */\n")
    o.write(f"export const VAL_PLANO = {{ z0: {a:.3f}, gx: {gx:.5f}, gy: {gy:.5f}, x0: {X0}, y0: {Y0} }};\n")
    o.write(f"export const VAL_PRADO_O = {{ z: {zmed(g(via, PRADO_O)):.2f}, P: {js(anillo(g(via, PRADO_O)))} }};\n")
    o.write(f"export const VAL_PRADO_S = {{ z: {zmed(g(via, PRADO_S)):.2f}, P: {js(anillo(g(via, PRADO_S)))} }};\n")
    o.write("/* borde exterior de la plazoleta que rodea la cancha (con la diagonal del noroccidente) y bordillo interior, de esquinas redondas */\n")
    o.write(f"export const VAL_PLAZA = {{ z: {zmed(g(via, PLAZA)):.2f}, P: {js(anillo(g(via, PLAZA)))} }};\n")
    o.write(f"export const VAL_BORDILLO = {{ z: {zmed(g(via, BORDILLO)):.2f}, P: {js(anillo(g(via, BORDILLO)))} }};\n")
    o.write("/* líneas abiertas: el borde del jardín del noroccidente de la cancha y el del sur de la cancha */\n")
    o.write(f"export const VAL_LINEA_N = {js(linea(g(via, LINEA_N)))};\n")
    o.write(f"export const VAL_LINEA_S = {js(linea(g(via, LINEA_S)))};\n")
    o.write("/* la cubierta de la cancha: contorno y cotas del alero y de la cumbrera */\n")
    o.write(f"export const VAL_CUBIERTA = {{ alero: {min(p[2] for p in cub):.2f}, cumbre: {max(p[2] for p in cub):.2f}, P: {js(anillo(cub))} }};\n")
    o.write(f"export const VAL_CAI = {{ z: {max(p[2] for p in g(cons, CAI)):.2f}, P: {js(anillo(g(cons, CAI)))} }};\n")
    o.write(f"export const VAL_GRADA_O = {js(anillo(g(dura, GRADA_O)))};\n")
    o.write(f"export const VAL_PLACA_CAI = {js(anillo(g(dura, PLACA_CAI)))};\n")
    o.write("/* senderos de OSM: la diagonal del noroccidente y el que va del suroriente a la cancha */\n")
    o.write("export const VAL_SENDEROS = [\n" + ",\n".join(f"  {js(sen[i])}" for i in SENDEROS if i in sen) + "\n];\n")
print(out, len(pts), "cotas", f"plano {a:.2f} {gx:.4f} {gy:.4f} rms {rms:.2f}")
