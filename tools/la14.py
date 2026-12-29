"""Centro Comercial La 14 de Pereira (calle 17 con avenida Sur, frente al Terminal de Transportes): baja de la cartografía 1:1.000
del IGAC la planta del edificio y de lo suelto de su lote con la cota de cada vértice (capa Construccion_R), las rejas (capa Cerca) y
los muros (capa Muro); saca de los bordes de calzada (Via) y de los pisos duros (Zona_Dura) las cotas del suelo, tiende por ellas una
superficie suave (función de base radial con un plano) y la escribe en malla, todo en metros del juego, en src/gfx/la14data.js.
uso: python3 -I tools/la14.py [carpeta con capa8.json, capa10.json, capa11.json, capa13.json y capa14.json ya bajadas] [salida.js]"""
import sys, json, math, os, time, urllib.request, urllib.parse

B = "https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer"
BBOX = "-75.6985,4.7995,-75.6915,4.8065"
KX, KY = 110923.05495029295, 110574
EDIFICIO, LLANTAS = 7371, 7305                                     # Construccion_R: el centro comercial y el taller del suroriente
SUELTOS = [7389, 7393, 8230, 8231, 8232, 8233, 8234, 8235, 8236]   # juegos, caseta del parque, porterías, toldos y cubiertas
REJA_E, REJA_N, REJA_S, REJA_O = 6133, 6845, 6939, 481             # la del oriente está en la capa Muro; las otras, en Cerca
MURO_NO, MURO_BAJO = 5227, 1452                                    # el pretil de la calle de servicio y el muro al pie del talud
RAMPA_N, RAMPA_S = 1559, 1649                                      # Muro: los dos lados de la rampa del puente peatonal
REDONDOS = [7875, 8972, 9511]                                      # Muro: círculos del parque infantil
GX0, GY0, PASO, NX, NY = 2736, 2106, 8, 32, 37                     # malla del suelo


def capa(n, carpeta):
    if carpeta and os.path.exists(os.path.join(carpeta, f"capa{n}.json")):
        d = json.load(open(os.path.join(carpeta, f"capa{n}.json")))
    else:
        q = dict(geometry=BBOX, geometryType="esriGeometryEnvelope", inSR=4326, outSR=4326, spatialRel="esriSpatialRelIntersects", outFields="OBJECTID", returnZ="true", f="json")
        req = urllib.request.Request(B + f"/{n}/query?" + urllib.parse.urlencode(q), headers={"User-Agent": "map-demo/1.0"})
        for _ in range(5):
            try:
                d = json.loads(urllib.request.urlopen(req, timeout=60).read())
                if "error" not in d:
                    break
            except Exception as e:
                print("reintento", n, e)
            time.sleep(3)
        else:
            raise SystemExit(f"no se pudo bajar la capa {n}")
    return {f["attributes"]["OBJECTID"]: [[xy(p) for p in L] for L in (f["geometry"].get("rings") or f["geometry"].get("paths") or [])] for f in d["features"]}


def xy(p):
    return ((p[0] + 75.66) * KX + 6720, (p[1] - 4.84) * KY + 6360, p[2] - 1400 if len(p) > 2 and p[2] else -999)


def dentro(x, y, P):
    c = False; j = len(P) - 1
    for i in range(len(P)):
        if (P[i][1] > y) != (P[j][1] > y) and x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]:
            c = not c
        j = i
    return c


def limpia(Q, tol=.15):
    out = []
    for q in Q:
        if not out or math.hypot(q[0] - out[-1][0], q[1] - out[-1][1]) > tol:
            out.append(q)
    if len(out) > 3 and math.hypot(out[0][0] - out[-1][0], out[0][1] - out[-1][1]) <= tol:
        out.pop()
    return out


def resuelve(A, b):
    """Gauss con pivote parcial"""
    n = len(b); M = [r[:] + [v] for r, v in zip(A, b)]
    for k in range(n):
        p = max(range(k, n), key=lambda i: abs(M[i][k])); M[k], M[p] = M[p], M[k]
        for i in range(k + 1, n):
            f = M[i][k] / M[k][k]
            if f:
                M[i] = [a - f * c for a, c in zip(M[i], M[k])]
    x = [0] * n
    for k in range(n - 1, -1, -1):
        x[k] = (M[k][n] - sum(M[k][j] * x[j] for j in range(k + 1, n))) / M[k][k]
    return x


def main():
    carpeta = sys.argv[1] if len(sys.argv) > 1 else None
    salida = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "gfx", "la14data.js")
    cons, via, cerca, muro, dura = (capa(n, carpeta) for n in (13, 8, 10, 11, 14))
    edif, taller = limpia(cons[EDIFICIO][0]), limpia(cons[LLANTAS][0])
    rE, rN, rS, rO, mN = (limpia(L[0]) for L in (muro[REJA_E], cerca[REJA_N], cerca[REJA_S], cerca[REJA_O], muro[MURO_NO]))
    # el lote, antihorario: reja del oriente (de sur a norte), del norte, pretil, reja del occidente, taller, reja del sur y rampa
    lote = [p for p in rE if p[1] < 2372] + rN[-3::-1] + mN + rO[1:] + [p for p in rS[::-1] if p[0] > 2851] + [(2909, 2165.5, 0), (2918.5, 2175.5, 0), (2928, 2180, 0), (2932.9, 2184, 0), (2936.9, 2191.5, 0), (2937.5, 2202.4, 0)]
    lote = limpia(lote)
    # cotas del suelo dentro del lote. En los pisos duros sobran vértices que heredan la cota de un muro o de una cubierta
    pts = []
    for C, fuera in ((via, (0, 0)), (dura, (6394, 6393, 6395, 6396, 5713))):
        for oid, Ls in C.items():
            for L in Ls:
                for x, y, z in L:
                    if oid not in fuera and dentro(x, y, lote) and -9.6 < z < .9 and not (z > -3.5 and y > 2262):
                        pts.append((x, y, z))
    medidos = len(pts)
    # y al pie de rejas y pretiles, cuya cota es la de su coronación
    pts += [(x, y, z - 1.7) for x, y, z in mN] + [(x, y, min(z, -5.1) - 1.6) for x, y, z in rN[:9]] + [(x, y, z - 2.1) for x, y, z in rS if x > 2860] + [(2757, 2215, -5.7), (2766, 2185, -5.6)]
    red = []
    for p in pts:
        if all(math.hypot(p[0] - q[0], p[1] - q[1]) > 2.5 for q in red):
            red.append(p)
    n = len(red); d = lambda a, b: math.hypot(a[0] - b[0], a[1] - b[1]); nor = lambda p: (1, (p[0] - 2850) / 100, (p[1] - 2250) / 100)
    A = [[d(red[i], red[j]) - (6 if i == j else 0) for j in range(n)] + list(nor(red[i])) for i in range(n)] + [[nor(red[j])[k] for j in range(n)] + [0] * 3 for k in range(3)]
    w = resuelve(A, [p[2] for p in red] + [0] * 3)
    f = lambda x, y: sum(w[i] * d((x, y), red[i]) for i in range(n)) + sum(a * b for a, b in zip(w[n:], nor((x, y))))
    err = [abs(f(p[0], p[1]) - p[2]) for p in red]
    malla = [[f(GX0 + i * PASO, GY0 + j * PASO) for i in range(NX)] for j in range(NY)]
    f3 = lambda Q: "[" + ",".join("[%.1f,%.1f,%.1f]" % tuple(q) for q in Q) + "]"
    f2 = lambda Q: "[" + ",".join("[%.1f,%.1f]" % (q[0], q[1]) for q in Q) + "]"
    with open(salida, "w") as o:
        o.write("/* Centro Comercial La 14 de Pereira, en metros del mapa del juego. Las cotas son metros sobre el nivel del mar menos 1.400.\n"
                "   Todo sale de la cartografía 1:1.000 del IGAC. edificio, taller y sueltos: plantas (capa Construccion_R) con la cota de cubierta\n"
                "   de cada vértice [x, y, cota]; rejas y muros: capas Cerca y Muro, con la cota de su coronación; lote: el contorno que cierran.\n"
                "   suelo: malla de %d × %d cada %d m desde (%d, %d), tendida por %d cotas del terreno (error medio %.2f m, el peor %.2f).\n"
                "   Lo escribe tools/la14.py: no se edita a mano. */\n" % (NX, NY, PASO, GX0, GY0, n, sum(err) / n, max(err)))
        o.write("export const LA14 = {\n  lote: " + f2(lote) + ",\n  edificio: " + f3(edif) + ",\n  taller: " + f3(taller) + ",\n")
        o.write("  sueltos: {\n" + ",\n".join("    %d: %s" % (k, f3(limpia(cons[k][0]))) for k in SUELTOS) + "\n  },\n")
        for k, L in (("rejaE", rE), ("rejaN", rN), ("rejaS", rS), ("rejaO", rO), ("pretil", mN), ("muroBajo", limpia(muro[MURO_BAJO][0])), ("rampaN", limpia(muro[RAMPA_N][0])), ("rampaS", limpia(muro[RAMPA_S][0]))):
            o.write("  %s: %s,\n" % (k, f3(L)))
        o.write("  redondos: [" + ", ".join(f3(limpia(muro[k][0])) for k in REDONDOS) + "],\n")
        o.write("  suelo: { x0: %d, y0: %d, paso: %d, nx: %d, ny: %d, z: [\n" % (GX0, GY0, PASO, NX, NY) + ",\n".join("    " + ",".join("%.2f" % z for z in F) for F in malla) + "] }\n};\n")
    print(medidos, "cotas leídas,", n, "usadas · error medio %.2f, peor %.2f" % (sum(err) / n, max(err)), "→", salida)


main()
