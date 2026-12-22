"""Avenida de Milán (diagonal 25F de Dosquebradas, de la avenida Simón Bolívar a la transversal 21): saca de la cartografía
1:1.000 del IGAC (capa Limite_Via, que trae los sardineles con su cota) el ancho de la calzada a cada lado del eje y el perfil,
cada 5 m, y lo mismo para la transversal 21 hasta el frente de Coomnes. Escribe src/gfx/avmilandata.js en metros del juego.
El eje es la línea media de las dos calzadas de OpenStreetMap (diagonal 25F, alt_name «Avenida Milán»), suavizada.
uso: python3 tools/avmilan.py [carpeta con capa9.json ya bajada] [salida.js]"""
import sys, json, math, os, time, urllib.request, urllib.parse

B = "https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer"
BBOX = "-75.6790,4.8268,-75.6736,4.8305"
KX, KY = 110923.05495029295, 110574
EJE = [[4661.2, 5250.3], [4700.8, 5206.9], [4708.9, 5198.4], [4712.7, 5194.3], [4731.5, 5176.8], [4746.8, 5169.8], [4811.1, 5160.3],
       [4852.9, 5154.3], [4918.1, 5145.2], [5024.1, 5129.7], [5074.7, 5121.9], [5143.7, 5111.9], [5175, 5107.5]]
T21 = [[5144.5, 5112.0], [5143.8, 5107.3], [5136.5, 5063.4], [5134.5, 5051.4], [5133.4, 5045.0], [5130.9, 5030.6]]   # hasta pasar la portada de Coomnes
PASO, ALC, MIN = 5.0, 15.0, 3.2


def capa(n, carpeta):
    if carpeta and os.path.exists(os.path.join(carpeta, f"capa{n}.json")):
        return json.load(open(os.path.join(carpeta, f"capa{n}.json")))
    q = dict(geometry=BBOX, geometryType="esriGeometryEnvelope", inSR=4326, outSR=4326, spatialRel="esriSpatialRelIntersects", outFields="OBJECTID", returnZ="true", geometryPrecision=8, f="json")
    req = urllib.request.Request(B + f"/{n}/query?" + urllib.parse.urlencode(q), headers={"User-Agent": "map-demo/1.0"})
    for _ in range(4):
        try:
            return json.loads(urllib.request.urlopen(req, timeout=90).read()).get("features", [])
        except Exception as e:
            print("reintento", n, e); time.sleep(3)
    raise SystemExit(f"no se pudo bajar la capa {n}")


def xy(p):
    return ((p[0] + 75.66) * KX + 6720, (p[1] - 4.84) * KY + 6360, p[2] if len(p) > 2 and p[2] else 0)


def suave(P, n=2):
    """Chaikin: redondea los quiebros sin mover las puntas."""
    for _ in range(n):
        Q = [P[0]]
        for a, b in zip(P, P[1:]):
            Q += [[a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]]
        P = Q + [P[-1]]
    return P


def remuestra(P, paso):
    D = [0]
    for a, b in zip(P, P[1:]): D.append(D[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    n = int(D[-1] // paso); R = []; k = 1
    for i in range(n + 1):
        s = i * paso
        while k < len(P) - 1 and D[k] < s: k += 1
        a, b = P[k - 1], P[k]; l = D[k] - D[k - 1]; t = (s - D[k - 1]) / l
        R.append([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / l, (b[1] - a[1]) / l])
    return R


def rellena(V, defecto=0):
    idx = [i for i, v in enumerate(V) if v is not None]
    if not idx: return [defecto] * len(V)
    for i in range(len(V)):
        if V[i] is not None: continue
        a = max([j for j in idx if j < i], default=None); b = min([j for j in idx if j > i], default=None)
        V[i] = V[b] if a is None else V[a] if b is None else V[a] + (V[b] - V[a]) * (i - a) / (b - a)
    return V


def mediana(V, w):
    return [sorted(V[max(0, i - w):i + w + 1])[len(V[max(0, i - w):i + w + 1]) // 2] for i in range(len(V))]


def media(V, w):
    return [sum(V[max(0, i - w):i + w + 1]) / len(V[max(0, i - w):i + w + 1]) for i in range(len(V))]


def cortes(R, segs):
    """Para cada punto del eje: el sardinel más cercano a cada lado (desvío, + a la izquierda del avance) y la cota media."""
    S, N, Z = [], [], []
    for x, y, tx, ty in R:
        nx, ny = -ty, tx; H = []
        for u, v in segs:
            dx, dy = v[0] - u[0], v[1] - u[1]; den = nx * dy - ny * dx
            if abs(den) < 1e-9: continue
            t = ((u[0] - x) * dy - (u[1] - y) * dx) / den; w = ((u[0] - x) * ny - (u[1] - y) * nx) / den
            if 0 <= w <= 1 and abs(t) <= ALC: H.append((t, u[2] + (v[2] - u[2]) * w))
        a = max([h for h in H if h[0] < -MIN], default=None); b = min([h for h in H if h[0] > MIN], default=None)
        S.append(a[0] if a else None); N.append(b[0] if b else None)
        zz = [h[1] for h in (a, b) if h and h[1] > 0]; Z.append(sum(zz) / len(zz) if zz else None)
    S = media(mediana(rellena(S, -3.5), 1), 1); N = media(mediana(rellena(N, 3.5), 1), 1); Z = media(mediana(rellena(Z), 2), 2)
    return [[round(p[0], 1), round(p[1], 1), round(s, 2), round(n, 2), round(z, 2)] for p, s, n, z in zip(R, S, N, Z)]


def main():
    arg = [a for a in sys.argv[1:]]
    carpeta = arg[0] if arg and os.path.isdir(arg[0]) else None
    out = next((a for a in arg if a.endswith('.js')), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'avmilandata.js'))
    segs = []
    for ft in capa(9, carpeta):
        for L in ft.get('geometry', {}).get('paths') or []:
            P = [xy(p) for p in L]; segs += list(zip(P, P[1:]))
    av = cortes(remuestra(suave(EJE), PASO), segs); t21 = cortes(remuestra(T21, PASO), segs)
    f = lambda T: ',\n    '.join(', '.join('[%s]' % ','.join('%g' % v for v in e) for e in T[i:i + 6]) for i in range(0, len(T), 6))
    with open(out, 'w') as fh:
        fh.write("/* Avenida de Milán (diagonal 25F, Dosquebradas) y transversal 21 hasta Coomnes, en metros del mapa del juego.\n"
                 "   Cada 5 m: [x, y, sardinel a la derecha del avance, sardinel a la izquierda (desvíos desde el eje), cota del IGAC].\n"
                 "   El eje es la línea media de las calzadas de OpenStreetMap (© colaboradores, ODbL); sardineles y cotas, de la cartografía\n"
                 "   1:1.000 del IGAC (capa Limite_Via). Lo escribe tools/avmilan.py: no se edita a mano. */\n"
                 "export const AVMILAN = {\n  eje: [\n    %s],\n  t21: [\n    %s]\n};\n" % (f(av), f(t21)))
    print(out, len(av), len(t21))
    for i in range(0, len(av), 4): print('s%3d' % (i * PASO), av[i][2:])
    for i in range(0, len(t21), 2): print('t%3d' % (i * PASO), t21[i][2:])


main()
