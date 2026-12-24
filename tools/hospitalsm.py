"""Hospital Santa Mónica y Centro Comercial Santa Mónica (Dosquebradas): baja de la cartografía 1:1.000 del IGAC las plantas
(capa Construccion_R, con la cota de cubierta en cada vértice), las placas (Zona_Dura) y las cotas de bordes y sardineles (capas Via y
Limite_Via), ajusta a las del hospital una superficie de segundo grado y escribe src/gfx/hospitalsmdata.js en coordenadas del juego.
uso: python3 -I tools/hospitalsm.py [salida.js]      (sin argumentos escribe src/gfx/hospitalsmdata.js)"""
import sys, json, urllib.request, urllib.parse, time, os

B = "https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer"
BBOX = "-75.681907,4.822907,-75.679112,4.826163"
KX, KY = 110923.05495029295, 110574
UA = {"User-Agent": "map-demo/1.0"}
CONJUNTO, COMERCIO = 20300, 20377          # Construccion_R: el hospital con la Secretaría de Salud; la manzana del centro comercial
SUELTOS = [21408, 21415, 21426, 21432, 21438, 21493, 21494, 22186, 22187, 22509]   # casetas, cubiertas y quioscos sueltos del hospital
PLACAS = [9032, 9038, 9039, 9051, 9057, 9066, 9684, 9685]                          # Zona_Dura
CAJA = (4405, 4495, 4568, 4690)            # de dónde se toman las cotas del suelo del hospital
X0, Y0 = 4490, 4590


def capa(n):
    q = dict(geometry=BBOX, geometryType="esriGeometryEnvelope", inSR=4326, outSR=4326, spatialRel="esriSpatialRelIntersects", outFields="OBJECTID", returnZ="true", geometryPrecision=8, f="json")
    req = urllib.request.Request(B + f"/{n}/query?" + urllib.parse.urlencode(q), headers=UA)
    for _ in range(4):
        try:
            return {f["attributes"]["OBJECTID"]: f["geometry"] for f in json.loads(urllib.request.urlopen(req, timeout=120).read()).get("features", [])}
        except Exception as e:
            print("reintento", n, e); time.sleep(4)
    raise SystemExit(f"no se pudo bajar la capa {n}")


def pt(p):
    return (round((p[0] + 75.66) * KX + 6720, 1), round((p[1] - 4.84) * KY + 6360, 1), round(p[2] - 1400, 1))


def partes(g):
    return [[pt(p) for p in r] for r in (g.get("rings") or g.get("paths") or [])]


def anillo(P):                              # sin repetidos y antihorario
    Q = []
    for p in P:
        if not Q or p[:2] != Q[-1][:2]:
            Q.append(p)
    if len(Q) > 1 and Q[0][:2] == Q[-1][:2]:
        Q.pop()
    a = sum(Q[i - 1][0] * Q[i][1] - Q[i][0] * Q[i - 1][1] for i in range(len(Q)))
    return Q if a > 0 else Q[::-1]


def js(P):
    return "[" + ", ".join("[" + ", ".join(f"{c:g}" for c in p) + "]" for p in P) + "]"


def ajusta(pts):
    """mínimos cuadrados z = Σ c·[1, u, v, u², uv, v²], con u = (x − X0)/50, v = (y − Y0)/50"""
    n = 6; S = [[0.0] * (n + 1) for _ in range(n)]
    f = lambda x, y: (lambda u, v: [1, u, v, u * u, u * v, v * v])((x - X0) / 50, (y - Y0) / 50)
    for x, y, z in pts:
        b = f(x, y)
        for i in range(n):
            for j in range(n):
                S[i][j] += b[i] * b[j]
            S[i][n] += b[i] * z
    for i in range(n):
        p = S[i][i]; S[i] = [e / p for e in S[i]]
        for k in range(n):
            if k != i:
                q = S[k][i]; S[k] = [a - q * c for a, c in zip(S[k], S[i])]
    C = [S[i][n] for i in range(n)]
    R = [z - sum(a * b for a, b in zip(C, f(x, y))) for x, y, z in pts]
    return C, (sum(r * r for r in R) / len(R)) ** .5, max(map(abs, R))


via, lim, cons, dura = capa(8), capa(9), capa(13), capa(14)
suelo = [p for D in (via, lim, dura) for g in D.values() for P in partes(g) for p in P if CAJA[0] < p[0] < CAJA[2] and CAJA[1] < p[1] < CAJA[3]]
C, rms, peor = ajusta(suelo)
hosp, com = partes(cons[CONJUNTO]), partes(cons[COMERCIO])
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "gfx", "hospitalsmdata.js")
with open(out, "w") as o:
    o.write("/* Hospital Santa Mónica y Centro Comercial Santa Mónica (Dosquebradas): cartografía 1:1.000 del IGAC en coordenadas del juego.\n"
            "   Lo escribe tools/hospitalsm.py: no se edita a mano. Vértices [x, y, z − 1400]; en las construcciones z es la cota de la cubierta. */\n")
    o.write(f"/* suelo del hospital: superficie de 2.º grado ajustada a {len(suelo)} cotas de bordes, sardineles y placas; error medio {rms:.2f} m, peor {peor:.2f} m.\n"
            f"   z − 1400 = Σ c·[1, u, v, u², uv, v²], u = (x − {X0})/50, v = (y − {Y0})/50 */\n")
    o.write(f"export const HSM_SUELO = {{ x0: {X0}, y0: {Y0}, c: [{', '.join(f'{c:.4f}' for c in C)}] }};\n")
    o.write("/* contorno del conjunto (hospital y Secretaría de Salud), con la numeración de la cartografía, y sus patios */\n")
    o.write(f"export const HSM_CONTORNO = {js(hosp[0])};\nexport const HSM_PATIOS = [{', '.join(js(P) for P in hosp[1:])}];\n")
    o.write("/* casetas, marquesinas y quioscos sueltos (Construccion_R) */\nexport const HSM_SUELTOS = {\n" + ",\n".join(f"  {i}: {js(anillo(partes(cons[i])[0]))}" for i in SUELTOS if i in cons) + "\n};\n")
    o.write("/* placas de concreto, vías internas y parqueaderos (Zona_Dura) */\nexport const HSM_PLACAS = {\n" + ",\n".join(f"  {i}: {js(anillo(partes(dura[i])[0]))}" for i in PLACAS if i in dura) + "\n};\n")
    o.write("/* la manzana del centro comercial y el galpón de ladrillo: contorno y patios */\n")
    o.write(f"export const CCSM_CONTORNO = {js(com[0])};\nexport const CCSM_PATIOS = [{', '.join(js(P) for P in com[1:])}];\n")
print(out, len(suelo), "cotas, rms", round(rms, 2), "peor", round(peor, 2), [round(c, 2) for c in C])
