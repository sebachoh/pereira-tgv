"""Universidad Católica de Pereira: junta en src/gfx/ucpdata.js lo que el juego necesita para levantar el campus, que queda fuera del
mapa por el occidente, al sur de la avenida de las Américas y sobre el río Consota. Recuadro de 900 × 620 m: x de -980 a -80, y de
2 160 a 2 780, sobre la rejilla del relieve lejano (300 m) y la del anexo del aeropuerto (10 m).

  · el suelo, cada 5 m, con los puntos con cota de la cartografía 1:1.000 del IGAC (vías, bordes de vía, cercas, muros, zonas duras y
    drenajes), por distancia inversa; el lecho del río, 0,9 m por debajo de su lámina de agua;
  · del IGAC también: el contorno del río con su cota, las plantas de los bloques del campus con la cota de cada vértice de la cubierta,
    los quioscos, y las casas de los barrios de alrededor con su altura;
  · de OpenStreetMap (© colaboradores, ODbL): lindero del campus, vías, senderos y canchas.

Las capas del IGAC y el osm.xml se bajan aparte (el servicio falla a ratos y hay que insistir) y se dejan en una carpeta:
capaN*.json, con la respuesta de /N/query?returnZ=true&outSR=4326, y osm.xml, de la API 0.6 de OpenStreetMap.

uso: python3 tools/ucp.py carpeta [salida.js]"""
import sys, json, math, os, glob, base64, struct
import xml.etree.ElementTree as ET

KX, KY = 110923.05495029295, 110574
X0, Y0, X1, Y1, PASO = -980, 2160, -80, 2780, 5
NX, NY = (X1 - X0) // PASO + 1, (Y1 - Y0) // PASO + 1
CAMPUS = 6794329                                   # relación de OpenStreetMap
CLS = {'primary': 0, 'primary_link': 1, 'secondary': 2, 'tertiary': 3, 'tertiary_link': 3, 'residential': 4, 'unclassified': 4, 'service': 5, 'track': 6, 'footway': 7, 'path': 7}
xy = lambda p: ((p[0] + 75.66) * KX + 6720, (p[1] - 4.84) * KY + 6360, p[2] if len(p) > 2 and 1260 < p[2] < 1360 else None)
r1 = lambda v: round(v, 1)


def dentro(x, y, Q):
    c = False; j = len(Q) - 1
    for i in range(len(Q)):
        if (Q[i][1] > y) != (Q[j][1] > y) and x < (Q[j][0] - Q[i][0]) * (y - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]: c = not c
        j = i
    return c


def dseg(x, y, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]; t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy or 1)))
    return math.hypot(x - a[0] - dx * t, y - a[1] - dy * t), t


area = lambda Q: sum(Q[i][0] * Q[(i + 1) % len(Q)][1] - Q[(i + 1) % len(Q)][0] * Q[i][1] for i in range(len(Q))) / 2


def dp(Q, tol):
    if len(Q) < 3: return Q
    a, b = Q[0], Q[-1]; m = k = 0
    for i in range(1, len(Q) - 1):
        d = dseg(Q[i][0], Q[i][1], a, b)[0]
        if d > m: m, k = d, i
    return dp(Q[:k + 1], tol)[:-1] + dp(Q[k:], tol) if m > tol else [a, b]


def cerrada(Q, tol):                               # Douglas-Peucker de un anillo, partido por su punto más lejano
    k = max(range(len(Q)), key=lambda i: math.hypot(Q[i][0] - Q[0][0], Q[i][1] - Q[0][1]))
    return dp(Q[:k + 1], tol)[:-1] + dp(Q[k:] + [Q[0]], tol)[:-1]


def recorta(Q, eje, v, sg):                        # Sutherland-Hodgman: medio plano
    out = []
    for a, b in zip(Q, Q[1:] + Q[:1]):
        da, db = (a[eje] - v) * sg, (b[eje] - v) * sg
        if da >= 0: out.append(a)
        if da * db < 0: t = da / (da - db); out.append(tuple(p + (q - p) * t for p, q in zip(a, b)))
    return out


def main():
    car = sys.argv[1]; sal = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "gfx", "ucpdata.js")

    def capa(n):
        vis = {}
        for f in sorted(glob.glob(os.path.join(car, "capa%d.json" % n)) + glob.glob(os.path.join(car, "capa%d_*.json" % n))):
            for e in json.load(open(f)): vis.setdefault(e["attributes"]["OBJECTID"], e["geometry"])
        return {k: [[xy(p) for p in r] for r in g.get("rings", g.get("paths", []))] for k, g in vis.items()}

    # ── OpenStreetMap
    R = ET.parse(os.path.join(car, "osm.xml")).getroot(); N = {n.get("id"): ((float(n.get("lon")) + 75.66) * KX + 6720, (float(n.get("lat")) - 4.84) * KY + 6360) for n in R.iter("node")}
    W = {w.get("id"): ([N[q.get("ref")] for q in w.iter("nd") if q.get("ref") in N], {t.get("k"): t.get("v") for t in w.iter("tag")}) for w in R.iter("way")}
    rel = next(r for r in R.iter("relation") if r.get("id") == str(CAMPUS)); S = [W[m.get("ref")][0][:] for m in rel.iter("member") if m.get("role") == "outer"]
    B = S.pop(0)
    while S:
        for k, s in enumerate(S):
            if math.dist(s[0], B[-1]) < .1: B += s[1:]; S.pop(k); break
            if math.dist(s[-1], B[-1]) < .1: B += s[::-1][1:]; S.pop(k); break
        else: raise SystemExit("el lindero no cierra")
    B = B[:-1]
    if area(B) < 0: B.reverse()

    # ── el río: anillo grande de la capa 15, recortado al recuadro; su cota, por el vértice más cercano
    rio = max((r for g in capa(15).values() for r in g), key=len); rz = [p for p in rio if p[2] and X0 - 60 < p[0] < X1 + 60 and Y0 - 60 < p[1] < Y1 + 60]
    Q = [(p[0], p[1]) for p in rio]
    for eje, v, sg in ((0, X0, 1), (0, X1, -1), (1, Y0, 1), (1, Y1, -1)): Q = recorta(Q, eje, v, sg)
    Q = cerrada(Q, .5); agua = lambda x, y: min(((p[0] - x) ** 2 + (p[1] - y) ** 2, p[2]) for p in rz)[1]
    print("río", len(Q), "vértices")

    # ── el suelo
    pts = [p for n in (8, 9, 10, 11, 12, 14) for g in capa(n).values() for r in g for p in r if p[2] and X0 - 150 < p[0] < X1 + 150 and Y0 - 150 < p[1] < Y1 + 150]
    c13 = capa(13); huella = [r for g in c13.values() for r in g if len(r) > 3]
    pts = [p for p in pts if not any(min(q[0] for q in r) - .6 < p[0] < max(q[0] for q in r) + .6 and min(q[1] for q in r) - .6 < p[1] < max(q[1] for q in r) + .6 and (dentro(p[0], p[1], r) or min(dseg(p[0], p[1], a, b)[0] for a, b in zip(r, r[1:])) < .6) for r in huella if dentro(r[0][0], r[0][1], B))]   # en los bloques, la cota es la de la cubierta
    G = {}
    for p in pts: G.setdefault((int(p[0] // 20), int(p[1] // 20)), []).append(p)
    H = [None] * (NX * NY)
    for j in range(NY):
        for i in range(NX):
            x, y = X0 + i * PASO, Y0 + j * PASO
            for rr in (30, 70, 150):
                n = rr // 20 + 1; a0, b0 = int(x // 20), int(y // 20); L = sorted((d, p[2]) for a in range(a0 - n, a0 + n + 1) for b in range(b0 - n, b0 + n + 1) for p in G.get((a, b), ()) for d in [math.hypot(p[0] - x, p[1] - y)] if d < rr)[:12]
                if len(L) >= 4: break
            if len(L) >= 4: w = [1 / (d * d + 6) for d, _ in L]; H[j * NX + i] = sum(a * z for a, (_, z) in zip(w, L)) / sum(w)
    falt = [k for k in range(NX * NY) if H[k] is None]
    for k in falt: H[k] = 1300
    for _ in range(300):
        for k in falt:
            i, j = k % NX, k // NX; v = [H[b * NX + a] for a, b in ((i - 1, j), (i + 1, j), (i, j - 1), (i, j + 1)) if 0 <= a < NX and 0 <= b < NY]; H[k] = sum(v) / len(v)
    for _ in range(2):
        s = H[:]
        for j in range(1, NY - 1):
            for i in range(1, NX - 1): k = j * NX + i; H[k] = s[k] * .4 + (s[k - 1] + s[k + 1] + s[k - NX] + s[k + NX]) * .15
    nr = 0
    for j in range(NY):
        for i in range(NX):
            x, y = X0 + i * PASO, Y0 + j * PASO; d = min(dseg(x, y, a, b)[0] for a, b in zip(Q, Q[1:] + Q[:1])); k = j * NX + i
            if d > 14 and not dentro(x, y, Q): continue
            z = agua(x, y)
            if dentro(x, y, Q): H[k] = z - .5 - min(.6, d * .15); nr += 1
            elif d < 14: t = d / 14; H[k] = min(H[k], z + .6 + t * 9) if H[k] > z else max(H[k], z + .3 + t * .6)
    print("suelo: %d puntos, %d nudos sin dato, %d en el río, cotas %.1f a %.1f" % (len(pts), len(falt), nr, min(H), max(H)))
    suelo = lambda x, y: H[max(0, min(NY - 1, round((y - Y0) / PASO))) * NX + max(0, min(NX - 1, round((x - X0) / PASO)))]

    # ── construcciones: las del campus, con la cota de cada vértice; las de fuera, con su altura
    bloq, casas = {}, []
    for k, g in c13.items():
        for q, r in enumerate(g):
            r = r[:-1]; cx, cy = sum(p[0] for p in r) / len(r), sum(p[1] for p in r) / len(r); zs = sorted(p[2] for p in r if p[2])
            if not zs or not (X0 + 6 < cx < X1 - 6 and Y0 + 6 < cy < Y1 - 6): continue
            if dentro(cx, cy, B) or k == 30131: bloq["%d%s" % (k, "h" if q else "")] = [[r1(p[0]), r1(p[1]), r1(p[2] or 0)] for p in r]; continue
            if q or abs(area(r)) < 14 or len(r) > 160: continue
            P = cerrada([(p[0], p[1]) for p in r], .4)
            if len(P) < 3: continue
            if area(P) < 0: P.reverse()
            h = zs[len(zs) // 2] - suelo(cx, cy); h = h if 2.6 < h < 45 else 6
            d = [round(h * 10), round(P[0][0] * 10), round(P[0][1] * 10)]; a = d[1:]
            for p in P[1:]: b = [round(p[0] * 10), round(p[1] * 10)]; d += [b[0] - a[0], b[1] - a[1]]; a = b
            casas.append(d)
    # ── vías y canchas
    vias, canchas = [], []
    for k, (P, t) in W.items():
        if t.get("leisure") == "pitch" and len(P) > 3 and dentro(P[0][0], P[0][1], B): canchas.append([t.get("sport", ""), [[r1(p[0]), r1(p[1])] for p in P[:-1]]])
        c = CLS.get(t.get("highway")); en = [X0 - 40 < p[0] < X1 + 40 and Y0 - 40 < p[1] < Y1 for p in P]
        if c is None or not any(en) or t.get("tunnel"): continue
        if all(dentro(p[0], p[1], B) for p in P): continue                                   # las de dentro van a mano
        lan = int(t.get("lanes", "0")) if t.get("lanes", "0").isdigit() else 0
        vias.append([c, (1 if t.get("oneway") == "yes" else 0) | (2 if t.get("bridge") else 0), lan, 0, int(k)] + [round(v * 10) for p in dp(P, .4) for v in p])
    print("bloques", len(bloq), "casas", len(casas), "vías", len(vias), "canchas", len(canchas))
    J = lambda v: json.dumps(v, separators=(",", ":"))
    with open(sal, "w") as f:
        f.write("""/* Universidad Católica de Pereira y su entorno: lo escribe tools/ucp.py; no se edita a mano.
   H: cota del suelo cada 5 m (uint16, centímetros sobre 1 200 m), con los puntos con cota del IGAC 1:1.000. rio: contorno del Consota;
   lamina: [x, y, cota] del agua; bloq: plantas del campus con la cota de la cubierta en cada vértice; casas: las de los barrios
   vecinos (alto en decímetros, primer punto y diferencias). Todo eso es de la cartografía 1:1.000 del IGAC (Pereira, Dosquebradas y
   La Virginia). borde, vias y canchas: OpenStreetMap (© colaboradores, ODbL). Metros del juego. */
export const UCP_DATA = {
  x0: %d, y0: %d, paso: %d, nx: %d, ny: %d,
""" % (X0, Y0, PASO, NX, NY))
        f.write("  borde: %s,\n  rio: %s,\n  lamina: %s,\n" % (J([[r1(p[0]), r1(p[1])] for p in B]), J([[r1(p[0]), r1(p[1])] for p in Q]), J([[round(p[0]), round(p[1]), r1(p[2])] for p in rz[::12]])))
        f.write("  bloq: {\n%s\n  },\n" % ",\n".join("    '%s': %s" % (k, J(v)) for k, v in sorted(bloq.items())))
        f.write("  canchas: %s,\n  vias: %s,\n  casas: %s,\n" % (J(canchas), J(vias), J(casas)))
        f.write("  H: '%s'\n};\n" % base64.b64encode(struct.pack("<%dH" % len(H), *[max(0, round((z - 1200) * 100)) for z in H])).decode())
    print(os.path.getsize(sal), "bytes")


main()
