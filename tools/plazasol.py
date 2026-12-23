"""Plaza del Sol, Postobón y la estación Milán de Megabús (Dosquebradas, avenida Simón Bolívar entre las dos quebradas): saca de la
cartografía 1:1.000 del IGAC las plantas del centro comercial, de la planta de gaseosas y de todo lo suelto de sus dos lotes con la
cota de cada vértice de cubierta (capa Construccion_R), los pisos duros (capa Zona_Dura: el frente del centro comercial y el
parqueadero y los muelles de Postobón), los muros (capa Muro) y las cercas (capa Cerca), y lo escribe con los linderos, la estación y
las vías de servicio de OpenStreetMap en src/gfx/plazasoldata.js, en metros del juego.
uso: python3 tools/plazasol.py [carpeta con capa13.json, capa14.json, capa11.json y capa10.json ya bajadas] [salida.js]"""
import sys, json, math, os, time, urllib.request, urllib.parse

B = "https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer"
BBOX = "-75.6825,4.8278,-75.6778,4.8320"
KX, KY = 110923.05495029295, 110574
# OpenStreetMap (© colaboradores, ODbL). Lindero de la relación 9413822 «Plaza del Sol»: del lado de la avenida va por el eje de la
# calzada suroriental; al sur y al occidente, por la quebrada; al nororiente, por el eje de la calle que lo separa del CC Único.
SOL = [[4630.8, 5089.1], [4622.1, 5085.2], [4618.2, 5082.2], [4613.0, 5075.2], [4607.5, 5069.0], [4597.9, 5068.5], [4586.3, 5070.0],
       [4571.7, 5075.3], [4567.7, 5074.8], [4559.8, 5071.0], [4554.7, 5067.5], [4549.7, 5067.0], [4546.2, 5066.6], [4535.2, 5065.5],
       [4523.6, 5068.5], [4510.2, 5078.8], [4503.7, 5086.2], [4484.5, 5103.8], [4489.1, 5108.7], [4493.5, 5112.4], [4509.7, 5126.0],
       [4538.6, 5149.8], [4580.3, 5184.9], [4586.4, 5189.7], [4590.6, 5184.4], [4607.6, 5167.0], [4653.1, 5112.8], [4658.0, 5103.4],
       [4647.1, 5097.6], [4640.0, 5097.3], [4630.4, 5093.5], [4630.0, 5092.3]]
# Lindero de la relación 9399816 «Postobon S.A»: la avenida (eje de la calzada noroccidental) al suroriente, la diagonal 25 al
# nororiente, la avenida del Ferrocarril al noroccidente y la quebrada al suroccidente.
POS = [[4478.5, 5120.3], [4421.7, 5194.2], [4404.0, 5197.9], [4386.6, 5191.1], [4362.6, 5176.3], [4336.6, 5168.1], [4320.7, 5173.3],
       [4307.8, 5208.1], [4288.9, 5226.6], [4292.0, 5230.8], [4439.0, 5432.4], [4442.2, 5432.0], [4445.5, 5432.2], [4448.7, 5433.0],
       [4451.7, 5434.3], [4454.4, 5436.1], [4467.5, 5429.2], [4485.6, 5412.7], [4546.3, 5357.8], [4578.6, 5328.0], [4621.9, 5289.0],
       [4643.4, 5268.9], [4648.1, 5259.9], [4642.3, 5255.2], [4596.3, 5218.0], [4581.4, 5205.8], [4570.9, 5197.2], [4528.1, 5162.3]]
# El andén de la estación «Milán» (relación 7734764, public_transport=platform, Megabús S.A.), en el separador de la avenida
ESTACION = [[4543.0, 5159.7], [4565.7, 5178.3], [4561.3, 5183.8], [4538.6, 5165.1]]
# Vías de servicio de Postobón (highway=service): el anillo que rodea la planta, la portería de la diagonal 25 y el parqueadero
VIAS = {
    817318355: [[4531.0, 5335.8], [4534.0, 5320.4], [4533.1, 5257.8], [4517.6, 5240.6]],
    817318356: [[4449.8, 5390.2], [4470.9, 5385.7], [4518.5, 5345.5], [4531.0, 5335.8]],
    817318357: [[4517.6, 5240.6], [4498.9, 5229.1], [4471.5, 5224.1], [4423.9, 5221.1], [4394.3, 5222.9], [4368.9, 5227.2], [4356.5, 5240.0], [4350.7, 5255.0]],
    817318358: [[4546.3, 5357.8], [4540.3, 5350.0], [4531.0, 5335.8]],
    817318359: [[4350.7, 5255.0], [4349.8, 5271.7], [4354.9, 5292.1], [4363.2, 5305.9], [4418.8, 5380.4], [4430.1, 5386.6], [4449.8, 5390.2]],
    1008065422: [[4509.7, 5197.5], [4498.9, 5229.1]],
    1008065423: [[4479.2, 5176.6], [4509.7, 5197.5], [4536.1, 5215.5]],
    1008065424: [[4333.0, 5212.4], [4343.1, 5209.2], [4354.0, 5209.1], [4362.0, 5215.1], [4368.9, 5227.2]],
}
CENTRO, PLANTA = 20233, 19155      # el centro comercial y la planta de gaseosas en la capa Construccion_R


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
    salida = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), "..", "src", "gfx", "plazasoldata.js")
    cen = lambda Q: (sum(q[0] for q in Q) / len(Q), sum(q[1] for q in Q) / len(Q))
    lote = lambda c: "sol" if dentro(c[0], c[1], SOL) else "posto" if dentro(c[0], c[1], POS) else None
    ccw = lambda Q: Q if area(Q) > 0 else Q[::-1]
    mayor = {}; sueltos = {"sol": {}, "posto": {}}
    for f in capa(13, carpeta):
        oid = f["attributes"]["OBJECTID"]
        for R in f.get("geometry", {}).get("rings") or []:
            Q = limpia([xy(p) for p in R])
            if len(Q) < 3:
                continue
            if oid in (CENTRO, PLANTA):
                mayor[oid] = ccw(Q); continue
            k = lote(cen(Q))
            if k:
                sueltos[k][oid] = ccw(Q)
    if CENTRO not in mayor or PLANTA not in mayor:
        raise SystemExit("no aparece el centro comercial o la planta")
    duras = {"sol": {}, "posto": {}}
    for f in capa(14, carpeta):
        oid = f["attributes"]["OBJECTID"]
        R = max(f["geometry"]["rings"], key=lambda R: abs(area([xy(p) for p in R])))   # el contorno de fuera
        Q = limpia([xy(p) for p in R], .3); k = lote(cen(Q))
        if k and abs(area(Q)) > 100:
            duras[k][oid] = ccw(Q)
    lineas = {11: {}, 10: {}}
    for n in lineas:
        for f in capa(n, carpeta):
            oid = f["attributes"]["OBJECTID"]
            for R in f.get("geometry", {}).get("paths") or []:
                Q = limpia([xy(p) for p in R], .8); den = [q for q in Q if dentro(q[0], q[1], POS)]
                if len(Q) > 1 and len(den) >= .6 * len(Q) and sum(math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]) for i in range(1, len(Q))) > 30:
                    lineas[n][oid] = Q
    f3 = lambda Q: "[" + ",".join("[%.1f,%.1f,%.1f]" % q for q in Q) + "]"
    f2 = lambda Q: "[" + ",".join("[%.1f,%.1f]" % (q[0], q[1]) for q in Q) + "]"
    dic = lambda D, f, sg="      ": "{\n" + ",\n".join(sg + "%d: %s" % (k, f(D[k])) for k in sorted(D)) + "\n    }"
    with open(salida, "w") as o:
        o.write("/* Plaza del Sol, Postobón y la estación Milán de Megabús (Dosquebradas), en metros del mapa del juego. Las cotas son metros\n"
                "   sobre el nivel del mar menos 1.400.\n"
                "   borde, estacion y vias: OpenStreetMap (© colaboradores, ODbL): los linderos de las relaciones 9413822 «Plaza del Sol» y\n"
                "   9399816 «Postobon S.A», el andén de la relación 7734764 (estación Milán) y las vías de servicio de Postobón.\n"
                "   centro, planta y sueltos: plantas de la cartografía 1:1.000 del IGAC (capa Construccion_R) con la cota de cubierta de cada\n"
                "   vértice [x, y, cota]; los sueltos van por su número de objeto.\n"
                "   duras: pisos duros (capa Zona_Dura) con su cota; muros y cercas: capas Muro y Cerca, con la cota de su coronación.\n"
                "   Lo escribe tools/plazasol.py: no se edita a mano. */\n")
        o.write("export const PSOL = {\n")
        o.write("  estacion: " + f2(ESTACION) + ",\n")
        o.write("  sol: {\n    borde: " + f2(SOL) + ",\n    centro: " + f3(mayor[CENTRO]) + ",\n")
        o.write("    sueltos: " + dic(sueltos["sol"], f3) + ",\n    duras: " + dic(duras["sol"], f3) + "\n  },\n")
        o.write("  posto: {\n    borde: " + f2(POS) + ",\n    planta: " + f3(mayor[PLANTA]) + ",\n")
        o.write("    sueltos: " + dic(sueltos["posto"], f3) + ",\n    duras: " + dic(duras["posto"], f3) + ",\n")
        o.write("    muros: " + dic(lineas[11], f3) + ",\n    cercas: " + dic(lineas[10], f3) + ",\n    vias: " + dic(VIAS, f2) + "\n  }\n};\n")
    print("centro", len(mayor[CENTRO]), "vértices · planta", len(mayor[PLANTA]), "· sueltos", {k: sorted(v) for k, v in sueltos.items()},
          "· duras", {k: sorted(v) for k, v in duras.items()}, "· muros", sorted(lineas[11]), "· cercas", sorted(lineas[10]), "→", salida)


main()
