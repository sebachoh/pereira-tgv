"""Transformadores ABB / Hitachi Energy (Dosquebradas, entre la calle 14, la avenida del Ferrocarril y la Simón Bolívar): baja de
la cartografía 1:1.000 del IGAC los muros y cercas del predio (capas Muro y Limite_Via), la planta de las oficinas y los tanques del
patio occidental con sus cotas (capa Construccion_R), y de OpenStreetMap el lindero (relación 7734783), las calles que lo rodean y
el tanque de agua, y escribe src/gfx/abbdata.js en coordenadas del juego.
uso: python3 -I tools/abb.py [salida.js]      (sin argumentos escribe src/gfx/abbdata.js)"""
import sys, json, urllib.request, urllib.parse, time, os

B = "https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer"
BBOX = "-75.686000,4.821700,-75.683500,4.823700"
OVERPASS = "https://overpass-api.de/api/interpreter"
KX, KY = 110923.05495029295, 110574
UA = {"User-Agent": "map-demo/1.0"}
# capa 11 (Muro): el muro del occidente en dos tramos y el que baja en diagonal al suroccidente; capa 9 (Limite_Via): la cerca del sur
MURO_NO, MURO_O, MURO_SO, CERCA_S = 14471, 13321, 13542, 7935
OFICINAS, NAVES = 20387, 18513          # capa 13 (Construccion_R)
TANQUES = [21375, 21380, 21381, 21383, 21384, 21386, 21387, 21388, 21389, 21391, 21392, 21395, 21397]
RELACION, TANQUE_AGUA = 7734783, 1551344553
AX, AY, UX, UY = 3895, 4415, .93556, -.35319   # ejes de la planta


def pide(url, data=None):
    req = urllib.request.Request(url, data=data, headers=UA)
    for _ in range(4):
        try:
            return json.loads(urllib.request.urlopen(req, timeout=120).read())
        except Exception as e:
            print("reintento", url[:60], e); time.sleep(5)
    raise SystemExit("no se pudo bajar " + url[:80])


def capa(n):
    q = dict(geometry=BBOX, geometryType="esriGeometryEnvelope", inSR=4326, outSR=4326, spatialRel="esriSpatialRelIntersects", outFields="OBJECTID", returnZ="true", geometryPrecision=8, f="json")
    return {f["attributes"]["OBJECTID"]: f["geometry"] for f in pide(B + f"/{n}/query?" + urllib.parse.urlencode(q)).get("features", [])}


def xy(lon, lat):
    return [(lon + 75.66) * KX + 6720, (lat - 4.84) * KY + 6360]


def uv(p):
    dx, dy = p[0] - AX, p[1] - AY
    return [round(dx * UX + dy * UY, 1), round(-dx * UY + dy * UX, 1)]


def linea(P):
    Q = []
    for p in P:
        q = uv(xy(p[0], p[1]))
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
    return '[' + ', '.join('[' + ', '.join(f'{c:g}' for c in p) + ']' for p in P) + ']'


g = lambda D, i: D[i].get("paths", D[i].get("rings"))[0]
muro, lim, cons = capa(11), capa(9), capa(13)
tan = []
for i in TANQUES:
    P = g(cons, i); Q = [xy(p[0], p[1]) for p in P[:-1]]
    x, y = sum(q[0] for q in Q) / len(Q), sum(q[1] for q in Q) / len(Q)
    r = sum(((q[0] - x) ** 2 + (q[1] - y) ** 2) ** .5 for q in Q) / len(Q)
    tan.append(uv((x, y)) + [round(r, 2), round(max(p[2] for p in P), 1)])
osm = pide(OVERPASS, f"[out:json][timeout:60];relation({RELACION});out geom;way({TANQUE_AGUA});out geom;".encode())
vias, agua = {}, None
for e in osm["elements"]:
    if e["type"] == "relation":
        for m in e["members"]:
            if m["type"] == "way":
                vias[m["ref"]] = [[round(c, 1) for c in xy(n["lon"], n["lat"])] for n in m["geometry"]]
    else:
        Q = [xy(n["lon"], n["lat"]) for n in e["geometry"][:-1]]
        c = [sum(q[0] for q in Q) / len(Q), sum(q[1] for q in Q) / len(Q)]
        agua = uv(c) + [round(sum(((q[0] - c[0]) ** 2 + (q[1] - c[1]) ** 2) ** .5 for q in Q) / len(Q), 1)]

out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'abbdata.js')
with open(out, 'w') as o:
    o.write("/* Transformadores ABB / Hitachi Energy (Dosquebradas): cartografía 1:1.000 del IGAC y OpenStreetMap. Lo escribe tools/abb.py: no\n"
            "   se edita a mano. Salvo el lindero, en los ejes de la planta: u hacia el oriente a lo largo de la calle 14 y v hacia el norte,\n"
            f"   con origen en ({AX}, {AY}) y u = ({UX}, {UY}). Alturas en metros sobre el nivel del mar. */\n")
    o.write("/* muros del occidente (norte y centro) y del suroccidente, y la cerca del sur con el corredor de detrás */\n")
    o.write(f"export const ABB_MURO_NO = {js(linea(g(muro, MURO_NO)))};\nexport const ABB_MURO_O = {js(linea(g(muro, MURO_O)))};\n")
    o.write(f"export const ABB_MURO_SO = {js(linea(g(muro, MURO_SO)))};\nexport const ABB_CERCA_S = {js(linea(g(lim, CERCA_S)))};\n")
    o.write("/* plantas de las oficinas y del conjunto de naves, de 2017 o antes: referencia de medidas */\n")
    for n, i in (("OFICINAS", OFICINAS), ("NAVES", NAVES)):
        zs = [p[2] for p in g(cons, i)]
        o.write(f"export const ABB_{n} = {{ z0: {min(zs):.1f}, z1: {max(zs):.1f}, P: {js(anillo(g(cons, i)))} }};\n")
    o.write("/* tanques del patio occidental: [u, v, radio, cota de la tapa] */\n")
    o.write(f"export const ABB_TANQUES = {js(tan)};\n")
    o.write(f"/* tanque de agua contra incendios (OSM {TANQUE_AGUA}): [u, v, radio] */\nexport const ABB_AGUA = {agua};\n")
    o.write("/* tramos de calle que cierran el lindero en OpenStreetMap, por número de vía, en coordenadas del juego */\n")
    o.write("export const ABB_LINDERO = {\n" + ",\n".join(f"  {k}: {js(v)}" for k, v in vias.items()) + "\n};\n")
print(out, len(tan), "tanques", "agua", agua, len(vias), "vías")
