"""Parque La Libertad (Pereira): baja de la cartografía 1:1.000 del IGAC los bordes de las jardineras (capa Via, tipo 6),
el muro del mosaico (capa Muro) y la caseta (capa Construccion_R) y escribe src/gfx/libertaddata.js en coordenadas del juego.
uso: python3 tools/libertad.py [salida.js]      (sin argumentos escribe src/gfx/libertaddata.js)"""
import sys, json, urllib.request, urllib.parse, time, os

B = "https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer"
BBOX = "-75.6906,4.8127,-75.6886,4.8147"
KX, KY = 110923.05495029295, 110574
CENTRO = {10001: 'O', 10465: 'E', 15784: 'N', 16081: 'S'}          # las cuatro del anillo central
FRANJA = {10199, 2260, 4804, 8291, 15295, 15179}                    # las de borde, contra la acera
RAMPA = {11270, 3564}                                               # las rampas de la estación de Megabús: no son jardineras
MURO, CASETA = 4989, 9441


def capa(n):
    q = dict(geometry=BBOX, geometryType="esriGeometryEnvelope", inSR=4326, outSR=4326, spatialRel="esriSpatialRelIntersects", outFields="OBJECTID", returnZ="true", geometryPrecision=8, f="json")
    req = urllib.request.Request(B + f"/{n}/query?" + urllib.parse.urlencode(q), headers={"User-Agent": "map-demo/1.0"})
    for _ in range(4):
        try:
            return json.loads(urllib.request.urlopen(req, timeout=90).read()).get("features", [])
        except Exception as e:
            print("reintento", n, e); time.sleep(3)
    raise SystemExit(f"no se pudo bajar la capa {n}")


def xy(p):
    return [round((p[0] + 75.66) * KX + 6720, 1), round((p[1] - 4.84) * KY + 6360, 1)]


def anillo(P):
    Q = []
    for p in P:
        q = xy(p)
        if not Q or q != Q[-1]:
            Q.append(q)
    if len(Q) > 1 and Q[0] == Q[-1]:
        Q.pop()
    a = sum(Q[i - 1][0] * Q[i][1] - Q[i][0] * Q[i - 1][1] for i in range(len(Q))) / 2
    return Q if a > 0 else Q[::-1]          # antihorario


def js(P):
    return '[' + ', '.join(f'[{p[0]:g}, {p[1]:g}]' for p in P) + ']'


jard = []
for f in capa(8):
    i = f["attributes"]["OBJECTID"]
    for R in f["geometry"].get("paths", []):
        P = anillo(R)
        cx = sum(p[0] for p in P) / len(P); cy = sum(p[1] for p in P) / len(P)
        if i in RAMPA or not (3388 < cx < 3476 and 3406 < cy < 3500) or len(P) < 4:
            continue
        zs = sorted(p[2] for p in R)
        jard.append((i, 'c' + CENTRO[i] if i in CENTRO else 'f' if i in FRANJA else 'j', P, zs[len(zs) // 2]))
jard.sort(key=lambda j: (j[1], j[0]))
muro = next(f for f in capa(11) if f["attributes"]["OBJECTID"] == MURO)["geometry"]["paths"][0]
cas = next(f for f in capa(13) if f["attributes"]["OBJECTID"] == CASETA)["geometry"]["rings"][0]

out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'libertaddata.js')
with open(out, 'w') as o:
    o.write("/* Parque La Libertad: planta de la cartografía 1:1.000 del IGAC (capa Via, tipo 6: bordes de jardinera; capa Muro: el\n"
            "   muro del mosaico; capa Construccion_R: la caseta), en coordenadas del juego. Lo escribe tools/libertad.py: no se edita\n"
            "   a mano. t: cN, cS, cE, cO las cuatro del anillo central · f las franjas de borde · j las cuñas; z: cota mediana del\n"
            "   borde según el IGAC (m). */\n")
    o.write("export const LIB_JARD = [\n" + ",\n".join(f"  {{ id: {i}, t: '{t}', z: {z:.2f}, P: {js(P)} }}" for i, t, P, z in jard) + "\n];\n")
    o.write("/* el muro del mosaico, de norte a sur, con la cota de su coronación */\n")
    o.write("export const LIB_MURO = [" + ', '.join(f'[{xy(p)[0]:g}, {xy(p)[1]:g}, {p[2]:.2f}]' for p in muro) + "];\n")
    o.write("/* la caseta: contorno de la cubierta y su cota */\n")
    o.write(f"export const LIB_CASETA = {{ z: {max(p[2] for p in cas):.2f}, P: {js(anillo(cas))} }};\n")
print(out, len(jard), "jardineras")
