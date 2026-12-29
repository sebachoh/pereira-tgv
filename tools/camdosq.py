"""CAM (Centro Administrativo Municipal) de Dosquebradas, en la avenida Simón Bolívar entre las calles 35B y 36: baja de la
cartografía 1:1.000 del IGAC la planta del conjunto con sus cotas (capa Construccion_R), el sardinel de la manzana y los dos muros
de la rampa del sótano (capa Limite_Via) y el sendero que sube a la plazoleta (capa Zona_Dura); ajusta un plano a las cotas del
sardinel, baja de OpenStreetMap los ejes de las cuatro calles y escribe src/gfx/camdosqdata.js en coordenadas del juego.
uso: python3 -I tools/camdosq.py [salida.js]      (sin argumentos escribe src/gfx/camdosqdata.js)"""
import sys, json, urllib.request, urllib.parse, time, os

B = "https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer"
OSM = "https://api.openstreetmap.org/api/0.6/way/{}/full.json"
BBOX = "-75.6719,4.8331,-75.6702,4.8346"
KX, KY = 110923.05495029295, 110574
UA = {"User-Agent": "map-demo/1.0"}
EDIFICIO, ENTRADA = 20100, 22673        # Construccion_R: el conjunto y la cubierta cuadrada de la entrada
SARDINEL, RAMPA_N, RAMPA_S = 7441, 7424, 7166   # Limite_Via: el borde de la manzana y los muros de la rampa
SENDERO = 9236                          # Zona_Dura
# ejes de las calles, en sentido antihorario desde la esquina de la avenida con la 35B; True: el mapa los trae al revés
EJES = [(402503855, False), (75566955, False), (540536429, False), (678026160, True)]
X0, Y0 = 5470, 5690                     # origen del plano de cotas


def pide(url):
    for _ in range(8):
        try:
            d = json.loads(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=20).read())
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


def xy(lon, lat):
    return [round((lon + 75.66) * KX + 6720, 1), round((lat - 4.84) * KY + 6360, 1)]


def linea(g):
    Q = []
    for p in (g.get("paths") or g["rings"])[0]:
        q = xy(p[0], p[1]) + [round(p[2], 1)]
        if not Q or q[:2] != Q[-1][:2]:
            Q.append(q)
    return Q


def eje(i, reves):
    E = pide(OSM.format(i))["elements"]
    N = {e["id"]: xy(e["lon"], e["lat"]) for e in E if e["type"] == "node"}
    P = [N[n] for e in E if e["type"] == "way" for n in e["nodes"]]
    return P[::-1] if reves else P


def plano(pts):
    """mínimos cuadrados z = a + b·(x − X0)/50 + c·(y − Y0)/50 (ecuaciones normales de 3 × 3)"""
    S = [[0.0] * 4 for _ in range(3)]
    for x, y, z in pts:
        v = [1.0, (x - X0) / 50, (y - Y0) / 50]
        for i in range(3):
            for j in range(3):
                S[i][j] += v[i] * v[j]
            S[i][3] += v[i] * z
    for i in range(3):
        p = S[i][i]
        S[i] = [e / p for e in S[i]]
        for k in range(3):
            if k != i:
                f = S[k][i]
                S[k] = [a - f * b for a, b in zip(S[k], S[i])]
    a, b, c = (S[i][3] for i in range(3))
    res = [z - (a + b * (x - X0) / 50 + c * (y - Y0) / 50) for x, y, z in pts]
    return a, b / 50, c / 50, (sum(r * r for r in res) / len(res)) ** .5, max(abs(r) for r in res)


js = lambda P: "[" + ", ".join("[" + ", ".join(f"{c:g}" for c in p) + "]" for p in P) + "]"
lim, cons, dura = capa(9), capa(13), capa(14)
sar = [p for p in linea(lim[SARDINEL]) if 5405 < p[0] < 5555 and 5620 < p[1] < 5765]
a, gx, gy, rms, peor = plano(sar)
ring = []
for i, r in EJES:
    for p in eje(i, r):
        if p not in ring:
            ring.append(p)
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "gfx", "camdosqdata.js")
with open(out, "w") as o:
    o.write("/* CAM de Dosquebradas: cartografía 1:1.000 del IGAC (Construccion_R, Limite_Via y Zona_Dura, cada vértice con su cota: [x, y, z])\n"
            "   y ejes de calle de OpenStreetMap, en coordenadas del juego. Lo escribe tools/camdosq.py: no se edita a mano. */\n")
    o.write(f"/* plano ajustado a {len(sar)} cotas del sardinel: z = z0 + gx·(x − {X0}) + gy·(y − {Y0}); error medio {rms:.2f} m, peor {peor:.2f} m */\n")
    o.write(f"export const CAM_PLANO = {{ z0: {a:.3f}, gx: {gx:.5f}, gy: {gy:.5f}, x0: {X0}, y0: {Y0} }};\n")
    o.write("/* la manzana: ejes de la calle 35B, la carrera 19, la calle 36 y la avenida Simón Bolívar (antihorario) */\n")
    o.write(f"export const CAM_EJES = {js(ring)};\n")
    o.write(f"/* contorno del conjunto: la cota de cada vértice es la de su cubierta */\nexport const CAM_PLANTA = {js(linea(cons[EDIFICIO]))};\n")
    o.write(f"export const CAM_ENTRADA = {js(linea(cons[ENTRADA]))};\n")
    o.write(f"/* muros norte y sur de la rampa del sótano, de la calle hacia abajo */\nexport const CAM_RAMPA_N = {js(sorted(linea(lim[RAMPA_N])))};\n")
    o.write(f"export const CAM_RAMPA_S = {js(sorted(linea(lim[RAMPA_S])))};\n")
    o.write(f"export const CAM_SENDERO = {js(linea(dura[SENDERO]))};\n")
print(out, len(sar), "cotas", f"plano {a:.2f} {gx:.4f} {gy:.4f} rms {rms:.2f} peor {peor:.2f}", len(ring))
