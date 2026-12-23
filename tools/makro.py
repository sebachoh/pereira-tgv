"""Makro de Dosquebradas (avenida Simón Bolívar con calle 15, junto a la glorieta de la avenida del Ferrocarril): saca de la
cartografía 1:1.000 del IGAC las plantas de la tienda y de todo lo suelto de su manzana con la cota de cada vértice de cubierta (capa
Construccion_R), los pisos duros con su cota (capa Zona_Dura: el parqueadero y el patio de camiones) y los muros (capa Muro), y lo
escribe con el lindero de OpenStreetMap en src/gfx/makrodata.js, en metros del juego.
uso: python3 tools/makro.py [carpeta con capa13.json, capa14.json y capa11.json ya bajadas] [salida.js]"""
import sys, json, math, os, time, urllib.request, urllib.parse

B = "https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer"
BBOX = "-75.6861,4.8222,-75.6829,4.8252"
KX, KY = 110923.05495029295, 110574
# OpenStreetMap (© colaboradores, ODbL): la manzana de la relación 7734781 «Makro» y de la 7734780 (su estación de servicio), por los
# ejes de sus cuatro calles: calle 14 (sur), avenida Simón Bolívar (oriente), calle 15 (norte) y avenida del Ferrocarril (occidente)
BORDE = [[3896.1, 4535.6], [4034.2, 4482.6], [4083.1, 4463.3], [4107.3, 4528.8], [4111.6, 4539.2], [4122.2, 4565.0], [4080.3, 4583.1],
         [4077.6, 4584.0], [3974.7, 4623.6], [3950.5, 4633.5], [3930.4, 4641.7], [3915.6, 4647.5], [3904.7, 4654.1], [3901.2, 4650.0],
         [3900.3, 4627.2], [3897.4, 4600.2], [3897.2, 4588.5]]
TIENDA = 18577
AJENOS = {21399, 21398}      # la estación de Megabús y la caseta de la pasarela: no son de la manzana
PARQUEO, PATIO, SURTIDOR = 9363, 9531, 9364


def capa(n, carpeta):
    if carpeta and os.path.exists(os.path.join(carpeta, f"capa{n}.json")):
        return json.load(open(os.path.join(carpeta, f"capa{n}.json")))
    q = dict(geometry=BBOX, geometryType="esriGeometryEnvelope", inSR=4326, outSR=4326, spatialRel="esriSpatialRelIntersects", outFields="OBJECTID", returnZ="true", f="json")
    req = urllib.request.Request(B + f"/{n}/query?" + urllib.parse.urlencode(q), headers={"User-Agent": "map-demo/1.0"})
    for _ in range(4):
        try:
            return json.loads(urllib.request.urlopen(req, timeout=90).read()).get("features", [])
        except Exception as e:
            print("reintento", n, e); time.sleep(3)
    raise SystemExit(f"no se pudo bajar la capa {n}")


def xy(p):
    return ((p[0] + 75.66) * KX + 6720, (p[1] - 4.84) * KY + 6360, (p[2] - 1400) if len(p) > 2 and p[2] else 0)


def dentro(x, y, P):
    c = False; j = len(P) - 1
    for i in range(len(P)):
        if (P[i][1] > y) != (P[j][1] > y) and x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]:
            c = not c
        j = i
    return c


def area(Q):
    return sum(Q[i - 1][0] * Q[i][1] - Q[i][0] * Q[i - 1][1] for i in range(len(Q))) / 2


def limpia(Q, tol=.12):
    """quita el cierre repetido y los vértices pegados"""
    out = []
    for q in Q:
        if not out or math.hypot(q[0] - out[-1][0], q[1] - out[-1][1]) > tol:
            out.append(q)
    if len(out) > 1 and math.hypot(out[0][0] - out[-1][0], out[0][1] - out[-1][1]) <= tol:
        out.pop()
    return out


def main():
    carpeta = sys.argv[1] if len(sys.argv) > 1 else None
    salida = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), "..", "src", "gfx", "makrodata.js")
    cen = lambda Q: (sum(q[0] for q in Q) / len(Q), sum(q[1] for q in Q) / len(Q))
    tienda, sueltos, tanque = None, {}, None
    for f in capa(13, carpeta):
        oid = f["attributes"]["OBJECTID"]
        for R in f.get("geometry", {}).get("rings") or []:
            Q = limpia([xy(p) for p in R]); c = cen(Q)
            if oid in AJENOS or len(Q) < 3 or not dentro(c[0], c[1], BORDE):
                continue
            Q = Q if area(Q) > 0 else Q[::-1]                      # antihorario
            if oid == TIENDA:
                tienda = Q
            elif len(Q) > 40:                                       # el tanque redondo: centro, radio y cota del remate
                r = sum(math.hypot(q[0] - c[0], q[1] - c[1]) for q in Q) / len(Q)
                tanque = (c[0], c[1], r, sum(q[2] for q in Q) / len(Q))
            else:
                sueltos[oid] = Q
    if not tienda or not tanque:
        raise SystemExit("no aparece la tienda o el tanque")
    duras = {}
    for f in capa(14, carpeta):
        oid = f["attributes"]["OBJECTID"]
        if oid not in (PARQUEO, PATIO, SURTIDOR):
            continue
        R = max(f["geometry"]["rings"], key=lambda R: abs(area([xy(p) for p in R])))   # el contorno de fuera
        Q = limpia([xy(p) for p in R], .3); duras[oid] = Q if area(Q) > 0 else Q[::-1]
    muros = {}
    for f in capa(11, carpeta):
        oid = f["attributes"]["OBJECTID"]
        for R in f.get("geometry", {}).get("paths") or []:
            Q = limpia([xy(p) for p in R]); den = [q for q in Q if dentro(q[0], q[1], BORDE)]
            if len(den) == len(Q) and len(Q) > 1:
                muros[oid] = Q
    f3 = lambda Q: "[" + ",".join("[%.1f,%.1f,%.1f]" % q for q in Q) + "]"
    f2 = lambda Q: "[" + ",".join("[%.1f,%.1f]" % (q[0], q[1]) for q in Q) + "]"
    with open(salida, "w") as o:
        o.write("/* Makro de Dosquebradas, en metros del mapa del juego. Las cotas son metros sobre el nivel del mar menos 1.400.\n"
                "   borde: OpenStreetMap (© colaboradores, ODbL), la manzana de las relaciones 7734781 «Makro» y 7734780 (su estación de\n"
                "   servicio) por los ejes de sus calles.\n"
                "   tienda, sueltos y tanque: plantas de la cartografía 1:1.000 del IGAC (capa Construccion_R) con la cota de cubierta de cada\n"
                "   vértice [x, y, cota]; los sueltos van por su número de objeto y el tanque es [x, y, radio, cota].\n"
                "   parqueo, patio y surtidor: pisos duros (capa Zona_Dura) con su cota; muros: capa Muro, con la cota de su coronación.\n"
                "   Lo escribe tools/makro.py: no se edita a mano. */\n")
        o.write("export const MAKRO = {\n")
        o.write("  borde: " + f2(BORDE) + ",\n")
        o.write("  tienda: " + f3(tienda) + ",\n")
        o.write("  tanque: [%.1f,%.1f,%.2f,%.1f],\n" % tanque)
        o.write("  sueltos: {\n" + ",\n".join("    %d: %s" % (k, f3(sueltos[k])) for k in sorted(sueltos)) + "\n  },\n")
        o.write("  parqueo: " + f3(duras[PARQUEO]) + ",\n")
        o.write("  patio: " + f3(duras[PATIO]) + ",\n")
        o.write("  surtidor: " + f3(duras[SURTIDOR]) + ",\n")
        o.write("  muros: {\n" + ",\n".join("    %d: %s" % (k, f3(muros[k])) for k in sorted(muros)) + "\n  }\n};\n")
    print("tienda", len(tienda), "vértices · sueltos", sorted(sueltos), "· tanque r=%.2f" % tanque[2], "· muros", sorted(muros), "→", salida)


main()
