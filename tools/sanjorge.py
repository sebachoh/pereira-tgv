"""Parque Gaitán (los dos medios parques) y Hospital Universitario San Jorge (Pereira): baja de la cartografía 1:1.000 del IGAC los
bordes de prado (capa Via, tipo 6), los muros (capa Muro), la placa hundida (Zona_Dura) y el contorno del hospital con la cota de su
cubierta (Construccion_R) y escribe src/gfx/sanjorgedata.js en coordenadas del juego.
uso: python3 -I tools/sanjorge.py [salida.js [carpeta]]      (sin argumentos escribe src/gfx/sanjorgedata.js; el servidor del IGAC
responde lento: si la carpeta ya trae capa8.json, capa11.json, capa13.json o capa14.json de una consulta anterior, no las vuelve a pedir)"""
import sys, json, urllib.request, urllib.parse, time, os

B = "https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer"
KX, KY = 110923.05495029295, 110574
CAJA = (2285, 3835, 2515, 4025)            # recuadro en metros del juego
BBOX = f"{(CAJA[0]-6720)/KX-75.66:.6f},{(CAJA[1]-6360)/KY+4.84:.6f},{(CAJA[2]-6720)/KX-75.66:.6f},{(CAJA[3]-6360)/KY+4.84:.6f}"
PRADOS = {18782: 'g', 20018: 'g', 22405: 'g', 19776: 'p', 21149: 'p', 22666: 'p', 18739: 'p', 18889: 'p'}   # g: Parque Gaitán; p: Parque de la Policía
SENDA_N = 21215                            # el borde norte de las diagonales: límite del prado del norte, que no viene cerrado
MUROS = {14604: 'foso', 13900: 'matera', 12010: 'anden', 12277: 'anden', 12820: 'anden', 13202: 'anden', 13543: 'anden'}
PLACA, HOSPITAL = 8973, 21079


def capa(n):
    local = os.path.join(sys.argv[2], f"capa{n}.json") if len(sys.argv) > 2 else ""
    if local and os.path.exists(local): return {f["attributes"]["OBJECTID"]: f["geometry"] for f in json.load(open(local))["features"]}
    q = dict(geometry=BBOX, geometryType="esriGeometryEnvelope", inSR=4326, outSR=4326, spatialRel="esriSpatialRelIntersects", outFields="OBJECTID", returnZ="true", geometryPrecision=8, f="json")
    req = urllib.request.Request(B + f"/{n}/query?" + urllib.parse.urlencode(q), headers={"User-Agent": "map-demo/1.0"})
    for _ in range(5):
        try:
            d = json.loads(urllib.request.urlopen(req, timeout=100).read())
            if "error" in d: raise RuntimeError(d["error"].get("message"))
            return {f["attributes"]["OBJECTID"]: f["geometry"] for f in d.get("features", [])}
        except Exception as e:
            print("reintento", n, e); time.sleep(4)
    raise SystemExit(f"no se pudo bajar la capa {n}")


def pt(p): return (round((p[0] + 75.66) * KX + 6720, 1), round((p[1] - 4.84) * KY + 6360, 1), round(p[2], 1))


def linea(g):
    Q = []
    for p in (g.get("rings") or g.get("paths"))[0]:
        q = pt(p)
        if not Q or q[:2] != Q[-1][:2]: Q.append(q)
    return Q


def anillo(g):                              # cerrado, sin repetir el primero y antihorario
    Q = linea(g)
    if len(Q) > 1 and Q[0][:2] == Q[-1][:2]: Q.pop()
    a = sum(Q[i - 1][0] * Q[i][1] - Q[i][0] * Q[i - 1][1] for i in range(len(Q)))
    return Q if a > 0 else Q[::-1]


js = lambda P, n=2: "[" + ", ".join("[" + ", ".join(f"{c:g}" for c in p[:n]) + "]" for p in P) + "]"
via, muro, cons, dura = capa(8), capa(11), capa(13), capa(14)
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "gfx", "sanjorgedata.js")
with open(out, "w") as o:
    o.write("/* Parque Gaitán y Hospital San Jorge (Pereira): cartografía 1:1.000 del IGAC en coordenadas del juego. Lo escribe tools/sanjorge.py:\n   no se edita a mano. */\n")
    o.write("/* prados; t: g Parque Gaitán, p la mitad de la Policía */\nexport const SJ_PRADOS = [\n" + ",\n".join(f"  {{ id: {i}, t: '{t}', P: {js(anillo(via[i]))} }}" for i, t in PRADOS.items() if i in via) + "\n];\n")
    o.write(f"/* borde norte de las diagonales, de oriente a occidente */\nexport const SJ_SENDA_N = {js(linea(via[SENDA_N]))};\n")
    o.write("/* muros, con la cota de su coronación */\nexport const SJ_MUROS = [\n" + ",\n".join(f"  {{ id: {i}, t: '{t}', P: {js(linea(muro[i]), 3)} }}" for i, t in MUROS.items() if i in muro) + "\n];\n")
    o.write(f"/* la placa hundida, con su cota */\nexport const SJ_PLACA = {js(anillo(dura[PLACA]), 3)};\n")
    o.write(f"/* contorno del hospital: [x, y, cota de la cubierta en ese vértice] */\nexport const SJ_HOSPITAL = {js(anillo(cons[HOSPITAL]), 3)};\n")
print(out, len(PRADOS), "prados")
