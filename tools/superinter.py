"""Super Inter de Playa Rica (Dosquebradas, avenida del Ferrocarril con calle 34) y las bodegas que comparten su nave. La capa de
construcciones del IGAC no trae la nave, así que su planta se saca de lo que la rodea: la línea del muro de atrás y la cota del alero
(borde interior de la zona dura 10175), el pie del muro de la calle 34 y el bordillo del frente (capa Via) y el muro que separa la
calle de servicio de la avenida (capa Muro). El chaflán y el límite de la tienda vienen de OpenStreetMap (vía 185448127). Escribe
src/gfx/superinterdata.js en metros del juego.
uso: python3 -I tools/superinter.py [carpeta con capa8.json, capa11.json y capa14.json ya bajadas] [salida.js]"""
import sys, json, math, os, time, urllib.request, urllib.parse

B = "https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer"
BBOX = "-75.6775,4.8372,-75.6745,4.8402"
KX, KY = 110923.05495029295, 110574
# OpenStreetMap (© colaboradores, ODbL), vía 185448127 «Super Inter»: esquina occidental, los dos vértices del chaflán y el límite norte
TIENDA = [(-75.6764359, 4.8387786), (-75.6760455, 4.8384775), (-75.6759653, 4.8384892), (-75.6757931, 4.8387108), (-75.6762286, 4.8390463)]
ATRAS, PIE_34, BORDILLO, MURO = 10175, 19474, 19267, 13394


def capa(n, carpeta):
    if carpeta and os.path.exists(os.path.join(carpeta, f"capa{n}.json")):
        d = json.load(open(os.path.join(carpeta, f"capa{n}.json")))
    else:
        q = dict(geometry=BBOX, geometryType="esriGeometryEnvelope", inSR=4326, outSR=4326, spatialRel="esriSpatialRelIntersects", outFields="OBJECTID", returnZ="true", f="json")
        req = urllib.request.Request(B + f"/{n}/query?" + urllib.parse.urlencode(q), headers={"User-Agent": "map-demo/1.0"})
        for _ in range(4):
            try:
                d = json.loads(urllib.request.urlopen(req, timeout=60).read())
                if "error" not in d:
                    break
            except Exception as e:
                print("reintento", n, e)
            time.sleep(3)
        else:
            raise SystemExit(f"no se pudo bajar la capa {n}")
    d = d["features"] if isinstance(d, dict) else d
    return {f["attributes"]["OBJECTID"]: [[xy(p) for p in L] for L in (f["geometry"].get("rings") or f["geometry"].get("paths") or [])] for f in d if "geometry" in f}


def xy(p):
    return ((p[0] + 75.66) * KX + 6720, (p[1] - 4.84) * KY + 6360, p[2] - 1400 if len(p) > 2 and p[2] else 0)


def main():
    carpeta = sys.argv[1] if len(sys.argv) > 1 else None
    salida = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "gfx", "superinterdata.js")
    via, muro, dura = capa(8, carpeta), capa(11, carpeta), capa(14, carpeta)
    # la línea del muro de atrás: los vértices de la zona dura a la cota del alero
    al = [p for p in dura[ATRAS][0] if p[2] > 33]
    n = len(al); mx, my = sum(p[0] for p in al) / n, sum(p[1] for p in al) / n
    t = .5 * math.atan2(2 * sum((p[0] - mx) * (p[1] - my) for p in al), sum((p[0] - mx) ** 2 - (p[1] - my) ** 2 for p in al))
    vx, vy = math.cos(t), math.sin(t)                              # v: a lo largo de la nave, hacia el nororiente
    if vy < 0:
        vx, vy = -vx, -vy
    ux, uy = vy, -vx                                               # u: de atrás hacia la avenida
    pie = min(via[PIE_34][0], key=lambda p: p[0])                  # el pie del muro en la esquina occidental
    d = (pie[0] - mx) * ux + (pie[1] - my) * uy
    ox, oy = pie[0] - ux * d, pie[1] - uy * d
    uv = lambda p: ((p[0] - ox) * ux + (p[1] - oy) * uy, (p[0] - ox) * vx + (p[1] - oy) * vy)
    T = [uv(xy(p)) for p in TIENDA]
    fondo = max(uv(p)[1] for p in dura[ATRAS][0])
    f2 = lambda Q: "[" + ",".join("[%.1f,%.1f]" % (q[0], q[1]) for q in Q) + "]"
    f3 = lambda Q: "[" + ",".join("[%.1f,%.1f,%.1f]" % (*uv(q), q[2]) for q in Q) + "]"
    alero = sorted(p[2] for p in al)[n // 2]
    with open(salida, "w") as o:
        o.write("/* Super Inter de Playa Rica (Dosquebradas), en metros. Cartografía 1:1.000 del IGAC y, el contorno de la tienda, OpenStreetMap\n"
                "   (© colaboradores, ODbL). marco: esquina occidental de la nave en el mapa del juego y ejes u (de atrás hacia la avenida) y v (al\n"
                "   nororiente); todo lo demás va en [u, v] o [u, v, cota sobre 1.400 m]. Lo escribe tools/superinter.py: no se edita a mano. */\n"
                "export const SINTER = {\n  marco: { x: %.2f, y: %.2f, ux: %.4f, uy: %.4f },\n" % (ox, oy, ux, uy))
        o.write("  tienda: %s,\n  fondo: %.1f, alero: %.1f,\n" % (f2(T), fondo, alero))
        o.write("  pie34: %s,\n  bordillo: %s,\n  muro: %s\n};\n" % (f3(via[PIE_34][0]), f3([p for k, p in enumerate(via[BORDILLO][0]) if k in (0, 1, 10, 17, 18) or p is via[BORDILLO][0][-1]]), f3(muro[MURO][0])))
    print(open(salida).read())


main()
