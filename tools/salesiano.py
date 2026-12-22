"""Colegio Salesiano San Juan Bosco (Dosquebradas, transversal 21 con carrera 21): saca de la cartografía 1:1.000 del IGAC las
plantas de sus edificios con la cota de cada vértice de cubierta (capa Construccion_R) y los canteros del jardín redondo (capa Via,
que trae los bordes de jardinera), y lo escribe con el lindero y las dos canchas de fútbol de OpenStreetMap en
src/gfx/salesianodata.js, en metros del juego.
uso: python3 tools/salesiano.py [carpeta con capa13.json y capa8.json ya bajadas] [salida.js]"""
import sys, json, math, os, time, urllib.request, urllib.parse

B = "https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer"
BBOX = "-75.6752,4.8291,-75.6698,4.8329"
KX, KY = 110923.05495029295, 110574
# OpenStreetMap (© colaboradores, ODbL): relación 8136515 «Colegio Salesiano» (el lindero sigue los ejes de las calles y la quebrada)
BORDE = [[5508.5, 5497.5], [5482.1, 5485.3], [5464.0, 5477.9], [5401.6, 5456.0], [5392.8, 5454.8], [5357.7, 5448.1], [5286.9, 5442.6],
         [5216.3, 5436.4], [5194.4, 5432.6], [5117.6, 5413.5], [5141.7, 5359.2], [5164.7, 5302.7], [5165.4, 5285.5], [5165.3, 5273.2],
         [5186.2, 5254.7], [5208.9, 5245.1], [5237.0, 5254.1], [5284.3, 5280.3], [5314.8, 5298.0], [5339.2, 5304.7], [5356.0, 5312.2],
         [5408.9, 5312.2], [5438.4, 5310.2], [5476.5, 5308.1], [5502.5, 5318.7], [5518.5, 5334.5], [5525.5, 5357.7], [5530.1, 5392.8],
         [5542.3, 5412.8], [5539.0, 5435.2], [5529.9, 5459.8]]
# vías 1452387824 y 1452387825 (leisure=pitch, sport=soccer)
CAMPOS = [[[5287.4, 5427.4], [5346.4, 5431.5], [5349.1, 5341.3], [5283.8, 5338.0]], [[5369.9, 5436.3], [5431.5, 5445.3], [5441.0, 5338.8], [5374.9, 5336.0]]]
PRINCIPAL = 19169   # el polígono que reúne coliseo, capilla, aulas, teatro y casa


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
    return ((p[0] + 75.66) * KX + 6720, (p[1] - 4.84) * KY + 6360, p[2] if len(p) > 2 and p[2] else 0)


def dentro(x, y, P):
    c = False
    for i in range(len(P)):
        a, b = P[i - 1], P[i]
        if (a[1] > y) != (b[1] > y) and x < a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]):
            c = not c
    return c


def area(Q):
    return sum(Q[i - 1][0] * Q[i][1] - Q[i][0] * Q[i - 1][1] for i in range(len(Q))) / 2


def limpia(Q, paso=.45):
    """Quita el vértice de cierre y los que quedan a menos de `paso` del anterior (los arcos vienen punto a punto)."""
    if math.hypot(Q[0][0] - Q[-1][0], Q[0][1] - Q[-1][1]) < .05:
        Q = Q[:-1]
    out = [Q[0]]
    for p in Q[1:]:
        if math.hypot(p[0] - out[-1][0], p[1] - out[-1][1]) >= paso:
            out.append(p)
    return out


def main():
    carpeta = sys.argv[1] if len(sys.argv) > 1 else None
    salida = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), "..", "src", "gfx", "salesianodata.js")
    cuerpo, patios, sueltos = None, [], {}
    for f in capa(13, carpeta):
        oid = f["attributes"]["OBJECTID"]
        for R in f.get("geometry", {}).get("rings") or []:
            Q = limpia([xy(p) for p in R]); cx = sum(q[0] for q in Q) / len(Q); cy = sum(q[1] for q in Q) / len(Q)
            if not dentro(cx, cy, BORDE):
                continue
            if oid == PRINCIPAL:
                if abs(area(Q)) > 1000:
                    cuerpo = Q if area(Q) > 0 else Q[::-1]          # antihorario
                else:
                    patios.append(Q if area(Q) < 0 else Q[::-1])      # horario
            else:
                sueltos[oid] = Q if area(Q) > 0 else Q[::-1]
    if not cuerpo:
        raise SystemExit("no aparece el polígono principal")
    patios.sort(key=lambda Q: -sum(q[1] for q in Q) / len(Q))        # de norte a sur
    canteros = []
    for f in capa(8, carpeta):
        for R in f.get("geometry", {}).get("paths") or []:
            Q = [xy(p) for p in R]
            if len(Q) < 40 or math.hypot(Q[0][0] - Q[-1][0], Q[0][1] - Q[-1][1]) > .3:
                continue
            cx = sum(q[0] for q in Q) / len(Q); cy = sum(q[1] for q in Q) / len(Q)
            if 5172 < cx < 5214 and 5316 < cy < 5350:               # el jardín redondo del costado occidental
                Q = limpia(Q, .9); canteros.append(Q if area(Q) > 0 else Q[::-1])
    canteros.sort(key=lambda Q: (round(sum(q[1] for q in Q) / len(Q) / 8), sum(q[0] for q in Q) / len(Q)))
    f3 = lambda Q: "[" + ",".join("[%.1f,%.1f,%.1f]" % q for q in Q) + "]"
    f2 = lambda Q: "[" + ",".join("[%.1f,%.1f]" % (q[0], q[1]) for q in Q) + "]"
    with open(salida, "w") as o:
        o.write("/* Colegio Salesiano San Juan Bosco (Dosquebradas), en metros del mapa del juego.\n"
                "   borde y campos: OpenStreetMap (© colaboradores, ODbL), relación 8136515 y sus dos canchas de fútbol.\n"
                "   cuerpo, patios y sueltos: plantas de la cartografía 1:1.000 del IGAC (capa Construccion_R) con la cota de cubierta de cada\n"
                "   vértice [x, y, cota]; el cuerpo es el polígono que reúne coliseo, capilla, aulas, teatro y casa, y los sueltos van por su\n"
                "   número de objeto. canteros: los cuatro canteros curvos del jardín redondo (capa Via, bordes de jardinera).\n"
                "   Lo escribe tools/salesiano.py: no se edita a mano. */\n")
        o.write("export const SALESIANO = {\n")
        o.write("  borde: " + f2(BORDE) + ",\n")
        o.write("  campos: [" + ",".join(f2(c) for c in CAMPOS) + "],\n")
        o.write("  cuerpo: " + f3(cuerpo) + ",\n")
        o.write("  patios: [" + ",\n    ".join(f2(p) for p in patios) + "],\n")
        o.write("  sueltos: {\n" + ",\n".join("    %d: %s" % (k, f3(sueltos[k])) for k in sorted(sueltos)) + "\n  },\n")
        o.write("  canteros: [" + ",\n    ".join(f2(c) for c in canteros) + "]\n};\n")
    print("cuerpo", len(cuerpo), "vértices · patios", len(patios), "· sueltos", len(sueltos), "· canteros", len(canteros), "→", salida)


main()
