"""Estadio Hernán Ramírez Villegas y la Villa Olímpica de Pereira: junta en src/gfx/estadiodata.js lo que el juego necesita para
levantar el estadio y su entorno, que quedan fuera del mapa por el occidente, pegados a la esquina suroccidental del anexo del
aeropuerto (gfx/matecana.js). Recuadro de 900 × 600 m: x de -3 980 a -3 080, y de 2 160 a 2 760, sobre la rejilla del relieve lejano.

  · el suelo, cada 10 m, con los puntos con cota de la cartografía 1:1.000 del IGAC (vías, límites de vía, cercas, drenajes y
    zonas duras), por distancia inversa;
  · del IGAC también: los dos anillos de la cubierta del estadio con la cota de cada vértice (capa Construccion_R), las zonas
    duras, los muros, las cercas y las demás construcciones del recinto;
  · de OpenStreetMap (© colaboradores, ODbL): calles, casas (con la altura de su cubierta en el IGAC), canchas, prados,
    árboles y el obelisco. (El velódromo, la pista de patinaje y las casetas del recinto salen del IGAC.)

En esta zona OpenStreetMap está corrido respecto al IGAC y a la foto aérea (las canchas de tenis y las vías salen 6,5 m al
occidente y 6 m al norte): todo lo de OpenStreetMap se corre aquí 6,5 m al oriente y 6 m al sur, y el corrimiento se desvanece en
los últimos 120 m antes del borde del recuadro, para que las calles casen con las del anexo.

uso: python3 tools/estadio.py [carpeta con zona.json y capa8…capa15.json ya bajadas] [salida.js]"""
import sys, json, math, os, time, base64, struct, urllib.request, urllib.parse

IGAC = "https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer"
KX, KY = 110923.05495029295, 110574
X0, Y0, X1, Y1, PASO = -3980, 2160, -3080, 2760, 10
NX, NY = (X1 - X0) // PASO + 1, (Y1 - Y0) // PASO + 1
AX, AY = -3680, 2460                      # el anexo del aeropuerto ocupa x >= AX, y >= AY
DES = (6.5, -6.0)                         # OpenStreetMap → IGAC
C = (-3491.3, 2440.6)                     # centro del estadio (de los anillos del IGAC)
ESTADIO = 32960                           # el estadio en la capa Construccion_R
# el recinto de la Villa Olímpica que se modela a mano (en el marco del IGAC): ahí no van casas ni calles genéricas
RECINTO = [[-3384, 2236], [-3379, 2330], [-3364, 2470], [-3364, 2560], [-3372, 2596], [-3420, 2606], [-3470, 2598], [-3520, 2586],
           [-3562, 2566], [-3600, 2552], [-3668, 2540], [-3800, 2512], [-3812, 2380], [-3776, 2262], [-3620, 2262], [-3520, 2272]]
LL = (X0 - 60 - 6720) / KX - 75.66, (Y0 - 60 - 6360) / KY + 4.84, (X1 + 60 - 6720) / KX - 75.66, (Y1 + 60 - 6360) / KY + 4.84


def pide(u, datos=None, t=90):
    for _ in range(4):
        try:
            return urllib.request.urlopen(urllib.request.Request(u, data=datos, headers={"User-Agent": "map-demo/1.0"}), timeout=t).read()
        except Exception as e:
            print("reintento", e); time.sleep(4)
    raise SystemExit("no se pudo bajar " + u[:80])


def capa(n, carpeta):
    f = os.path.join(carpeta, "capa%d.json" % n) if carpeta else None
    if f and os.path.exists(f):
        d = json.load(open(f))
    else:
        q = dict(geometry="%f,%f,%f,%f" % LL, geometryType="esriGeometryEnvelope", inSR=4326, outSR=4326, spatialRel="esriSpatialRelIntersects", outFields="OBJECTID", returnZ="true", f="json")
        d = json.loads(pide(IGAC + "/%d/query?" % n + urllib.parse.urlencode(q)))
    return d["features"] if isinstance(d, dict) else d


def osm(carpeta):
    f = os.path.join(carpeta, "zona.json") if carpeta else None
    if f and os.path.exists(f):
        return json.load(open(f))["elements"]
    q = "[out:json][timeout:90];(nwr(%f,%f,%f,%f););out geom tags;" % (LL[1], LL[0], LL[3], LL[2])
    return json.loads(pide("https://overpass-api.de/api/interpreter", urllib.parse.urlencode({"data": q}).encode(), 120))["elements"]


sm = lambda t: 0 if t <= 0 else 1 if t >= 1 else t * t * (3 - 2 * t)
xy = lambda p: ((p[0] + 75.66) * KX + 6720, (p[1] - 4.84) * KY + 6360, p[2] if len(p) > 2 and p[2] and 1150 < p[2] < 1500 else None)


def corre(x, y):
    w = sm((x - X0) / 120) * sm((X1 - x) / 120) * sm((y - Y0) / 120) * sm((Y1 - y) / 120)
    return x + DES[0] * w, y + DES[1] * w


def P(g):
    return corre((g["lon"] + 75.66) * KX + 6720, (g["lat"] - 4.84) * KY + 6360)


def dentro(x, y, Q):
    c = False; j = len(Q) - 1
    for i in range(len(Q)):
        if (Q[i][1] > y) != (Q[j][1] > y) and x < (Q[j][0] - Q[i][0]) * (y - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]:
            c = not c
        j = i
    return c


def area(Q):
    return sum(Q[i][0] * Q[(i + 1) % len(Q)][1] - Q[(i + 1) % len(Q)][0] * Q[i][1] for i in range(len(Q))) / 2


def centro(Q):
    return sum(p[0] for p in Q) / len(Q), sum(p[1] for p in Q) / len(Q)


def dp(Q, tol):
    """Douglas-Peucker"""
    if len(Q) < 3: return Q
    a, b = Q[0], Q[-1]; dx, dy = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dy) or 1; m = 0; k = 0
    for i in range(1, len(Q) - 1):
        d = abs((Q[i][0] - a[0]) * dy - (Q[i][1] - a[1]) * dx) / l
        if d > m: m, k = d, i
    return dp(Q[:k + 1], tol)[:-1] + dp(Q[k:], tol) if m > tol else [a, b]


def recorta(Q):
    """los tramos de una línea que caen dentro del recuadro, cortados en el borde"""
    def t_en(a, b):
        ts = []
        for eje, v in ((0, X0), (0, X1), (1, Y0), (1, Y1)):
            d = b[eje] - a[eje]
            if abs(d) > 1e-9:
                t = (v - a[eje]) / d
                if 0 < t < 1: ts.append(t)
        return sorted(ts)
    en = lambda p: X0 - 1e-6 <= p[0] <= X1 + 1e-6 and Y0 - 1e-6 <= p[1] <= Y1 + 1e-6
    out, cur = [], []
    for a, b in zip(Q, Q[1:]):
        pts = [a] + [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for t in t_en(a, b)] + [b]
        for p, q in zip(pts, pts[1:]):
            m = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
            if en(m):
                if not cur: cur = [p]
                cur.append(q)
            elif cur:
                out.append(cur); cur = []
    if cur: out.append(cur)
    return [c for c in out if len(c) > 1]


r1 = lambda v: round(v, 1)
dm = lambda Q: [int(round(v * 10)) for p in Q for v in p]


def main():
    carpeta = sys.argv[1] if len(sys.argv) > 1 else None
    sal = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "gfx", "estadiodata.js")
    E = osm(carpeta)
    partes = lambda f: f["geometry"].get("rings", f["geometry"].get("paths", []))
    enR = lambda x, y: X0 <= x <= X1 and Y0 <= y <= Y1
    rc = math.hypot

    # ── el estadio: los dos anillos de la cubierta
    C13 = capa(13, carpeta)
    est = next(f for f in C13 if f["attributes"]["OBJECTID"] == ESTADIO)
    anillos = sorted(([[r1(v) for v in xy(p)] for p in r[:-1]] for r in partes(est)), key=lambda r: -abs(area(r)))
    techo = dict(ext=anillos[0], int=anillos[1])
    print("estadio: anillo exterior", len(techo["ext"]), "interior", len(techo["int"]))

    # ── el suelo
    pts = []
    for n in (8, 9, 10, 12, 14):
        for f in capa(n, carpeta):
            for r in partes(f):
                for p in r:
                    x, y, z = xy(p)
                    if z is None or not (X0 - 150 < x < X1 + 150 and Y0 - 150 < y < Y1 + 150): continue
                    if rc(x - C[0], y - C[1]) < 135 and z > 1287: continue          # vértices pegados a la cubierta del estadio
                    pts.append((x, y, z))
    G = {}
    for p in pts: G.setdefault((int(p[0] // 25), int(p[1] // 25)), []).append(p)
    H = [None] * (NX * NY)
    for j in range(NY):
        for i in range(NX):
            x, y = X0 + i * PASO, Y0 + j * PASO
            for R in (60, 140):
                L = []; n = int(R // 25) + 1; a0, b0 = int(x // 25), int(y // 25)
                for a in range(a0 - n, a0 + n + 1):
                    for b in range(b0 - n, b0 + n + 1):
                        for p in G.get((a, b), ()):
                            d = rc(p[0] - x, p[1] - y)
                            if d < R: L.append((d, p[2]))
                if len(L) >= 3: break
            if len(L) >= 3:
                L.sort(); L = L[:10]; w = [1 / (d * d + 9) for d, _ in L]
                H[j * NX + i] = sum(a * z for a, (_, z) in zip(w, L)) / sum(w)
    falt = [k for k in range(NX * NY) if H[k] is None]
    med = sorted(h for h in H if h is not None); med = med[len(med) // 2]
    for k in falt: H[k] = med
    for _ in range(400):                                                              # los huecos, por relajación
        for k in falt:
            i, j = k % NX, k // NX; s = n = 0
            for a, b in ((i - 1, j), (i + 1, j), (i, j - 1), (i, j + 1)):
                if 0 <= a < NX and 0 <= b < NY: s += H[b * NX + a]; n += 1
            H[k] = s / n
    S = H[:]
    for j in range(NY):                                                                # un suavizado ligero
        for i in range(NX):
            s = w = 0
            for b in (-1, 0, 1):
                for a in (-1, 0, 1):
                    if 0 <= i + a < NX and 0 <= j + b < NY:
                        q = (2 - abs(a)) * (2 - abs(b)); s += H[(j + b) * NX + i + a] * q; w += q
            S[j * NX + i] = H[j * NX + i] * .5 + s / w * .5
    H = S
    suelo = lambda x, y: H[min(NY - 1, max(0, round((y - Y0) / PASO))) * NX + min(NX - 1, max(0, round((x - X0) / PASO)))]
    print("suelo: %d puntos del IGAC, %d nudos sin dato, cotas %.1f a %.1f" % (len(pts), len(falt), min(H), max(H)))

    # ── construcciones del IGAC (para la altura de las casas y para lo del recinto)
    CO = []
    for f in C13:
        if f["attributes"]["OBJECTID"] == ESTADIO: continue
        for r in partes(f):
            Q = [xy(p) for p in r[:-1]]; zs = sorted(p[2] for p in Q if p[2] is not None)
            if len(Q) > 2 and zs and abs(area(Q)) > 6: CO.append(dict(id=f["attributes"]["OBJECTID"], P=[(p[0], p[1]) for p in Q], z=zs[len(zs) // 2], zm=zs[-1], c=centro(Q)))
    # ── manzanas del IGAC fuera del recinto: contorno, patios y altura de la cubierta sobre el suelo
    def simple(Q):
        q = dp(Q + [Q[0]], .35)[:-1]
        return [[r1(p[0]), r1(p[1])] for p in (q if len(q) > 2 else Q)]
    manz = []
    for f in C13:
        if f["attributes"]["OBJECTID"] == ESTADIO: continue
        anillos = sorted(([xy(p) for p in r[:-1]] for r in partes(f)), key=lambda Q: -abs(area(Q)) if len(Q) > 2 else 0)
        ext = []
        for Q in anillos:
            if len(Q) < 3: continue
            casa = next((e for e in ext if dentro(Q[0][0], Q[0][1], e["P"]) and not any(dentro(Q[0][0], Q[0][1], h) for h in e["H"])), None)
            if casa is None: ext.append(dict(P=Q, H=[]))
            elif abs(area(Q)) > 6: casa["H"].append(Q)
        for e in ext:
            Q = e["P"]; cx, cy = centro(Q)
            if abs(area(Q)) < 14 or not (X0 + 4 < cx < X1 - 4 and Y0 + 4 < cy < Y1 - 4) or dentro(cx, cy, RECINTO): continue
            zs = sorted(p[2] for p in Q if p[2] is not None); h = zs[len(zs) // 2] - suelo(cx, cy) if zs else 6.5
            if not 2.6 <= h <= 60: h = 6.5
            q = simple(Q)
            if area(q) < 0: q.reverse()
            manz.append(dict(P=q, H=[simple(hh) for hh in e["H"]], h=r1(h), c=(cx, cy)))
    def en_manzana(Q, cx, cy):
        for m in manz:
            if abs(m["c"][0] - cx) > 260 or abs(m["c"][1] - cy) > 260: continue
            if dentro(cx, cy, m["P"]) or dentro(m["c"][0], m["c"][1], Q) or any(dentro(p[0], p[1], m["P"]) for p in Q) or any(dentro(p[0], p[1], Q) for p in m["P"]): return True
        return False

    def cubierta(x, y):
        for c in CO:
            if abs(c["c"][0] - x) < 90 and abs(c["c"][1] - y) < 90 and dentro(x, y, c["P"]): return c
        return None

    # ── OpenStreetMap
    W = [e for e in E if e["type"] == "way" and "geometry" in e]
    R = [e for e in E if e["type"] == "relation"]
    CLS = {'motorway': 0, 'trunk': 0, 'primary': 0, 'motorway_link': 1, 'trunk_link': 1, 'primary_link': 1, 'secondary': 2, 'secondary_link': 2, 'tertiary': 3, 'tertiary_link': 3,
           'residential': 4, 'unclassified': 4, 'living_street': 4, 'service': 5, 'track': 6}
    vias = []
    for w in W:
        t = w.get("tags", {}); c = CLS.get(t.get("highway"))
        if c is None or t.get("area") == "yes" or t.get("tunnel") in ("yes", "culvert"): continue
        Q = [P(g) for g in w["geometry"]]
        if c >= 5 and sum(dentro(p[0], p[1], RECINTO) for p in Q) * 2 >= len(Q): continue      # las de dentro del recinto van a mano
        try: carr = int(t.get("lanes", "0"))
        except ValueError: carr = 0
        try: cp = int(t.get("layer", "0"))
        except ValueError: cp = 0
        fl = (1 if t.get("oneway") == "yes" or t.get("junction") == "roundabout" else 0) | (2 if t.get("bridge") not in (None, "no") else 0) | (4 if t.get("junction") == "roundabout" else 0)
        for tr in recorta(Q):
            q = dp(tr, .4)
            if len(q) > 1: vias.append([c, fl, carr, cp, w["id"]] + dm(q))
    casas, mancha = [], []
    for w in W:
        t = w.get("tags", {})
        if "building" not in t or w["geometry"][0] != w["geometry"][-1]: continue
        Q = [P(g) for g in w["geometry"][:-1]]
        if len(Q) < 3: continue
        cx, cy = centro(Q)
        if not enR(cx, cy) or dentro(cx, cy, RECINTO) or abs(area(Q)) < 8 or en_manzana(Q, cx, cy): continue      # donde el IGAC tiene manzana, manda el IGAC
        if area(Q) < 0: Q.reverse()
        g = suelo(cx, cy); k = cubierta(cx, cy); h = None
        if k: h = k["z"] - g
        if h is None or not 2.6 <= h <= 60:
            try: h = float(t.get("height", "")) if t.get("height") else float(t.get("building:levels", "2")) * 3
            except ValueError: h = 6
        if h >= 25 and abs(area(Q)) < 80: continue      # el obelisco viene también como edificio: lo levanta estadio.js
        d = [int(round(h * 10)), int(round(Q[0][0] * 10)), int(round(Q[0][1] * 10))]; a = (d[1], d[2])
        for p in Q[1:]:
            b = (int(round(p[0] * 10)), int(round(p[1] * 10))); d += [b[0] - a[0], b[1] - a[1]]; a = b
        casas.append(d); mancha.append((cx, cy))
    for m in manz:
        mancha.append(m["c"]); mancha.extend(m["P"][::3])
    print("calles", len(vias), "casas", len(casas), "manzanas del IGAC", len(manz), "con", sum(len(m["P"]) + sum(len(h) for h in m["H"]) for m in manz), "vértices")

    # uso del suelo: 3 prado, 2 urbano (junto a las casas), 1 bosque
    U = bytearray([3]) * (NX * NY)
    for cx, cy in mancha:
        for b in range(int((cy - 16 - Y0) // PASO), int((cy + 16 - Y0) // PASO) + 2):
            for a in range(int((cx - 16 - X0) // PASO), int((cx + 16 - X0) // PASO) + 2):
                if 0 <= a < NX and 0 <= b < NY and rc(X0 + a * PASO - cx, Y0 + b * PASO - cy) < 17: U[b * NX + a] = 2
    bosques = []
    def pol(w): return [P(g) for g in w["geometry"][:-1]]
    for w in W:
        t = w.get("tags", {})
        if (t.get("natural") == "wood" or t.get("landuse") == "forest") and w["geometry"][0] == w["geometry"][-1]: bosques.append(pol(w))
    for r in R:
        t = r.get("tags", {})
        if t.get("natural") == "wood" or t.get("landuse") == "forest":
            for m in r.get("members", []):
                if m.get("role") == "outer" and "geometry" in m and len(m["geometry"]) > 3: bosques.append([P(g) for g in m["geometry"][:-1]])
    for Q in bosques:
        bx = [min(p[0] for p in Q), min(p[1] for p in Q), max(p[0] for p in Q), max(p[1] for p in Q)]
        for b in range(max(0, int((bx[1] - Y0) // PASO)), min(NY, int((bx[3] - Y0) // PASO) + 2)):
            for a in range(max(0, int((bx[0] - X0) // PASO)), min(NX, int((bx[2] - X0) // PASO) + 2)):
                if dentro(X0 + a * PASO, Y0 + b * PASO, Q): U[b * NX + a] = 1

    # ── lo del recinto, de OpenStreetMap
    red = lambda Q: [[r1(p[0]), r1(p[1])] for p in Q]
    canchas = dict(tenis=[], basket=[], voley=[]); prados, arboles, obelisco = [], [], None
    for w in W:
        t = w.get("tags", {}); cer = w["geometry"][0] == w["geometry"][-1]
        if not cer: continue
        Q = pol(w); cx, cy = centro(Q)
        if not enR(cx, cy): continue
        if t.get("leisure") == "pitch":
            k = {"tennis": "tenis", "basketball": "basket", "volleyball": "voley"}.get(t.get("sport"))
            if k and dentro(cx, cy, RECINTO): canchas[k].append(red(Q if area(Q) > 0 else Q[::-1]))
        elif t.get("landuse") == "grass" or t.get("leisure") in ("park", "garden"): prados.append(red(Q))
        elif "Obelisco" in t.get("name", ""): obelisco = [r1(cx), r1(cy), float(t.get("height", 35))]
    for e in E:
        if e["type"] == "node" and e.get("tags", {}).get("natural") == "tree":
            x, y = P(e)
            if enR(x, y): arboles.append([r1(x), r1(y)])
    print("canchas", {k: len(v) for k, v in canchas.items()}, "prados", len(prados), "árboles", len(arboles), "obelisco", obelisco)

    # ── lo del recinto, del IGAC: zonas duras, muros, cercas y construcciones
    BB = (-3830, 2225, -3340, 2700)
    enB = lambda x, y: BB[0] < x < BB[2] and BB[1] < y < BB[3]
    def con_z(r):
        Q = [list(xy(p)) for p in r]; zs = [p[2] for p in Q if p[2] is not None and not (rc(p[0] - C[0], p[1] - C[1]) < 135 and p[2] > 1287)]
        if not zs: return None
        for k, p in enumerate(Q):
            if p[2] is None or (rc(p[0] - C[0], p[1] - C[1]) < 135 and p[2] > 1287):
                v = [(rc(q[0] - p[0], q[1] - p[1]), q[2]) for q in Q if q[2] is not None and not (rc(q[0] - C[0], q[1] - C[1]) < 135 and q[2] > 1287)]
                p[2] = min(v)[1]
        return [[r1(v) for v in p] for p in Q]
    duras, muros, cercas, constr = {}, {}, {}, {}
    for f in capa(14, carpeta):
        # la plaza norte viene sin cotas: se guarda con 0 y el juego la tiende sobre su suelo
        sin_z = lambda r: [[r1(q[0]), r1(q[1]), 0] for q in (xy(p) for p in r)]
        rs = [con_z(r[:-1]) or sin_z(r[:-1]) for r in partes(f)]; rs = [r for r in rs if r and len(r) > 2]
        if rs and enB(*centro(rs[0])): duras[f["attributes"]["OBJECTID"]] = rs
    for n, dic in ((11, muros), (10, cercas)):
        for f in capa(n, carpeta):
            for k, r in enumerate(partes(f)):
                q = con_z(r)
                if q and len(q) > 1 and enB(*centro(q)): dic["%d%s" % (f["attributes"]["OBJECTID"], "abcdef"[k] if k else "")] = q
    for c in CO:
        if enB(*c["c"]) and dentro(c["c"][0], c["c"][1], RECINTO):
            Q = c["P"] if area(c["P"]) > 0 else c["P"][::-1]
            constr.setdefault(c["id"], []).append(dict(P=red(Q), z=r1(c["z"]), zm=r1(c["zm"]), g=r1(suelo(*c["c"]))))
    print("zonas duras", len(duras), "muros", len(muros), "cercas", len(cercas), "construcciones del recinto", len(constr))

    hb = base64.b64encode(b"".join(struct.pack("<H", int(round((h - 1000) * 10))) for h in H)).decode()
    ub = base64.b64encode(bytes(U)).decode()
    j = lambda o: json.dumps(o, separators=(",", ":"), ensure_ascii=False)
    with open(sal, "w", encoding="utf-8") as f:
        f.write("/* Estadio Hernán Ramírez Villegas y Villa Olímpica (Pereira): lo escribe tools/estadio.py; no se edita a mano.\n")
        f.write("   H: cota del suelo cada 10 m (uint16, decímetros sobre 1 000 m), con los puntos con cota del IGAC 1:1.000. U: uso del suelo.\n")
        f.write("   techo, manz, duras, muros, cercas y constr: cartografía 1:1.000 del IGAC (Pereira, Dosquebradas y La Virginia), con la cota en metros.\n")
        f.write("   vias, casas, canchas, prados, arboles y obelisco: OpenStreetMap (© colaboradores, ODbL),\n")
        f.write("   corrido 6,5 m al oriente y 6 m al sur para casar con el IGAC. Metros del juego. */\n")
        f.write("export const ESTD = {\n  x0: %d, y0: %d, paso: %d, nx: %d, ny: %d, ax: %d, ay: %d, centro: %s,\n" % (X0, Y0, PASO, NX, NY, AX, AY, j(list(C))))
        f.write("  recinto: %s,\n  H: '%s',\n  U: '%s',\n  techo: %s,\n" % (j(RECINTO), hb, ub, j(techo)))
        f.write("  /* [clase, banderas (1 un sentido, 2 puente, 4 glorieta), carriles, capa, vía de OSM, x, y… en decímetros] */\n  vias: %s,\n" % j(vias))
        f.write("  /* [altura, x, y del primer vértice y saltos al siguiente, en decímetros] */\n  casas: %s,\n" % j(casas))
        f.write("  canchas: %s,\n  prados: %s,\n  arboles: %s,\n  obelisco: %s,\n" % (j(canchas), j(prados), j(arboles), j(obelisco)))
        f.write("  /* manzanas del IGAC: contorno (antihorario), patios y altura de la cubierta sobre el suelo */\n  manz: %s,\n" % j([dict(P=m["P"], H=m["H"], h=m["h"]) for m in manz]))
        f.write("  duras: %s,\n  muros: %s,\n  cercas: %s,\n  constr: %s\n};\n" % (j(duras), j(muros), j(cercas), j(constr)))
    print("escrito", sal, os.path.getsize(sal), "bytes")


if __name__ == "__main__":
    main()
