"""Avenida Juan B. Gutiérrez y parque La Rebeca (Pereira): saca del mapa y de la cartografía oficial lo que usan src/gfx/juanb.js y
src/gfx/rebeca.js, y escribe src/gfx/juanbdata.js en metros del juego.
· IGAC 1:1.000 (capas 8 y 9, bordes de prado y sardineles, con cota): el contorno del parque y el perfil de la avenida.
· OpenStreetMap (© colaboradores, ODbL): eje de la avenida, plantas de los edificios que faltan en la base, bancas, canecas
  y árboles del parque (casi todos traen especie, altura y copa del inventario del Jardín Botánico de la UTP).
· La cota de cubierta de cada edificio es la del IGAC (capa 13), anotada a mano junto a su número de vía en EDIF.
uso: python3 -I tools/juanb.py [carpeta con capa8.json, capa9.json, osm1.json y osm2.json ya bajados] [salida.js]"""
import sys, json, math, os, time, urllib.request, urllib.parse

B = "https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer"
OSM = "https://api.openstreetmap.org/api/0.6/map.json?bbox="
CAJA = "-75.6855,4.8030,-75.6780,4.8105"
CAJAS = {"osm1": "-75.6838,4.8050,-75.6780,4.8110", "osm2": "-75.6895,4.8010,-75.6825,4.8065"}
KX, KY = 110923.05495029295, 110574
# el eje de la avenida, de la glorieta pequeña del sur a la Circunvalar (nudos de sus vías en OpenStreetMap)
EJE = [(3840.6, 2152.8), (3851.3, 2160.8), (3864.7, 2171.3), (3870.5, 2177.0), (3903.7, 2214.6), (3938.1, 2255.6), (3965.2, 2292.6), (3989.4, 2321.8), (4026.9, 2361.6), (4034.5, 2370.5),
       (4093.9, 2441.1), (4100.3, 2448.5), (4129.8, 2482.9), (4145.9, 2502.1), (4186.0, 2552.2), (4209.9, 2577.2), (4254.4, 2629.2), (4272.7, 2648.8)]
# bordes del parque (IGAC): nombre: (capa, número)
BORDES = {"senda": (8, 12001), "pradoN": (8, 6304), "fuente": (8, 8826), "franjaIn": (8, 6413), "franjaOut": (8, 12), "norte": (9, 2389)}
# edificios de la avenida que la base no trae: vía de OpenStreetMap: (cota de cubierta del IGAC o 0, estilo de bloques.js)
EDIF = {1588088092: (1483.6, "tor"), 1588088093: (0, "res"), 1588088094: (1442.7, "bla"), 1588088095: (0, "bla"), 1588088098: (1464, "apt"), 1588088099: (1464, "apt"), 1588088100: (1464, "apt"),
        1588088090: (0, "cas"), 1588088091: (0, "cas"), 1587954028: (1442, "cas"), 1587954029: (1443, "cas"), 1587954031: (1444, "cas"), 1587954032: (1445, "cas"), 1587954033: (1446, "cas"), 1587954034: (1457.4, "bla"),
        1597816762: (0, "bla"), 1583426518: (0, "bla"), 1125209970: (0, "con")}
COLEGIO = [1588092308, 1588092309, 1588092310, 1588092311, 1588092312]
IGLESIA = 1587209678


def xy(lo, la):
    return ((lo + 75.66) * KX + 6720, (la - 4.84) * KY + 6360)


def baja(url):
    for _ in range(4):
        try:
            return json.loads(urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "map-demo/1.0"}), timeout=60).read())
        except Exception as e:
            print("reintento", e)
            time.sleep(3)
    raise SystemExit("no se pudo bajar " + url[:80])


def leido(nombre, carpeta):
    p = carpeta and os.path.join(carpeta, nombre + ".json")
    return json.load(open(p, encoding="utf-8")) if p and os.path.exists(p) else None


def capa(n, carpeta):
    d = leido(f"capa{n}", carpeta)
    if d is None:
        d, off = [], 0
        while True:
            q = dict(geometry=CAJA, geometryType="esriGeometryEnvelope", inSR=4326, outSR=4326, spatialRel="esriSpatialRelIntersects", outFields="OBJECTID", returnZ="true", geometryPrecision=7, resultOffset=off, orderByFields="OBJECTID", f="json")
            r = baja(B + f"/{n}/query?" + urllib.parse.urlencode(q))
            d += r.get("features", [])
            off = len(d)
            if not r.get("exceededTransferLimit"):
                break
    d = d["features"] if isinstance(d, dict) else d
    return {f["attributes"]["OBJECTID"]: [[(*xy(p[0], p[1]), p[2] if len(p) > 2 else 0) for p in L] for L in (f["geometry"].get("rings") or f["geometry"].get("paths") or [])] for f in d if f.get("geometry")}


AD = [0]
for a, b in zip(EJE, EJE[1:]):
    AD.append(AD[-1] + math.dist(a, b))


def st(x, y):
    """abscisa y desvío (positivo a la izquierda, el noroccidente) sobre el eje"""
    best = (1e9, 0, 0)
    for k, (a, b) in enumerate(zip(EJE, EJE[1:])):
        sx, sy = b[0] - a[0], b[1] - a[1]
        n = math.hypot(sx, sy)
        t = max(0, min(1, ((x - a[0]) * sx + (y - a[1]) * sy) / n / n))
        dx, dy = x - a[0] - sx * t, y - a[1] - sy * t
        d = math.hypot(dx, dy)
        if d < best[0]:
            best = (d, AD[k] + n * t, (sx * dy - sy * dx) / n)
    return best[1], best[2]


def perfil(capas):
    """cota de la avenida cada 20 m: mediana de los sardineles y bordes de prado a menos de 14 m del eje (al sur de 180 m no hay cartografía)"""
    Z = []
    for c in capas:
        for L in c.values():
            for r in L:
                for a, b in zip(r, r[1:]):
                    n = max(1, int(math.dist(a[:2], b[:2]) / 2))
                    for i in range(n + 1):
                        q = [a[k] + (b[k] - a[k]) * i / n for k in range(3)]
                        s, o = st(q[0], q[1])
                        if abs(o) < 14 and 1 < s < AD[-1] - 1 and q[2] > 1300:
                            Z.append((s, q[2]))
    out = []
    for s in range(180, int(AD[-1]), 20):
        v = sorted(z for q, z in Z if abs(q - s) <= 10)
        if v:
            out.append((s, v[len(v) // 2]))
    # sin escalones: la pendiente no pasa de la que dan los tramos vecinos
    for _ in range(3):
        out = [out[0]] + [(s, (out[i][1] + 2 * z + out[i + 2][1]) / 4) for i, (s, z) in enumerate(out[1:-1])] + [out[-1]]
    return [(s, round(z, 2)) for s, z in out]


ESP = [("saman", ("samanea", "saman")), ("ceiba", ("algarrobo", "hymenaea", "ceiba")), ("real", ("roystonea", "syagrus sancona", "zancona", "washingtonia", "archontophoenix")), ("plumosa", ("syagrus", "dypsis", "palma", "cocos", "phoenix", "areca", "caryota")),
       ("rosado", ("rosea", "guayacan rosado", "guayacán rosado", "lagerstroemia", "bauhinia", "spathodea")), ("guayacan", ("chrysanth", "amarillo", "acacia", "cassia", "senna", "tecoma")), ("almendro", ("terminalia", "almendro")),
       ("arbusto", ("dracaena", "yucca", "thuja", "cupressus", "ixora", "hibiscus", "duranta", "croton")), ("mango", ("mangifera", "mango", "persea", "fraxinus", "urapan", "citrus", "psidium", "syzygium")), ("ficus", ("ficus", "laurel"))]


def arbol(e):
    t = e["tags"]
    s = " ".join(str(t.get(k, "")) for k in ("species", "species:es", "genus", "taxon", "name")).lower()
    k = next((k for k, c in ESP if any(q in s for q in c)), "")
    def num(v):   # "4.06;8.04" (varios troncos): el mayor
        w = [float(q) for q in str(v or 0).replace("m", "").replace(",", ".").split(";") if q.strip()]
        return max(w) if w else 0
    x, y = xy(e["lon"], e["lat"])
    return [round(x, 1), round(y, 1), k, round(num(t.get("height")), 1), round(num(t.get("diameter_crown")), 1)]


def main():
    carpeta = sys.argv[1] if len(sys.argv) > 1 else None
    salida = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "gfx", "juanbdata.js")
    C = {n: capa(n, carpeta) for n in (8, 9)}
    N, V, T = {}, {}, {}
    for k, c in CAJAS.items():
        for e in (leido(k, carpeta) or baja(OSM + c))["elements"]:
            if e["type"] == "node":
                N[e["id"]] = xy(e["lon"], e["lat"])
                if e.get("tags"):
                    T[e["id"]] = e
            elif e["type"] == "way":
                V[e["id"]] = e
    planta = lambda i: [[round(q, 1) for q in N[n]] for n in V[i]["nodes"][:-1]] if i in V else None
    P = {k: [[round(q[0], 1), round(q[1], 1)] for q in C[c][i][0]] for k, (c, i) in BORDES.items()}
    ed = [[planta(i), z, e, i] for i, (z, e) in EDIF.items() if planta(i)]
    falta = [i for i in list(EDIF) + COLEGIO + [IGLESIA] if not planta(i)]
    if falta:
        print("sin planta en el mapa:", falta)
    arp, ban, can = [], [], []
    for e in T.values():
        t = e["tags"]
        x, y = xy(e["lon"], e["lat"])
        if not (4340 < x < 4470 and 2740 < y < 2892):
            continue
        p = [round(x, 1), round(y, 1)]
        if t.get("natural") == "tree":
            arp.append(arbol(e))
        elif t.get("amenity") == "bench":
            ban.append(p)
        elif t.get("amenity") == "waste_basket":
            can.append(p)
    j = lambda v: json.dumps(v, ensure_ascii=False, separators=(",", ":"))
    with open(salida, "w", encoding="utf-8") as f:
        f.write("/* Generado por tools/juanb.py. Contornos y cotas: IGAC 1:1.000. Eje, plantas, árboles, bancas y cebras: © colaboradores de OpenStreetMap (ODbL). */\n")
        f.write("export const JUANB = {\n")
        f.write(f"  eje: {j(EJE)},\n  /* [abscisa, cota] */ perfil: {j(perfil([C[8], C[9]]))},\n  /* [planta, cota de cubierta (0: sin medir), estilo, vía] */ edif: {j(ed)}\n}};\n")
        f.write(f"export const REBECA = {{\n  bordes: {j(P)},\n  iglesia: {j(planta(IGLESIA))},\n  colegio: {j([planta(i) for i in COLEGIO])},\n  /* [x, y, especie, altura, copa] */ arboles: {j(arp)},\n  bancas: {j(ban)}, canecas: {j(can)}\n}};\n")
    print("escrito", os.path.normpath(salida), os.path.getsize(salida), "bytes;", len(ed), "edificios,", len(arp), "árboles del parque")


if __name__ == "__main__":
    main()
