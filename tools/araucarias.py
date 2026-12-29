"""Parque de las Araucarias y su marco (Santa Rosa de Cabal, entre las calles 12 y 13 y las carreras 14 y 15).
La cartografía 1:1.000 del IGAC que usa el resto del juego no llega a Santa Rosa (mapas.igac.gov.co no publica tampoco
la 1:2.000 del municipio), así que aquí las fuentes son OpenStreetMap y el relieve de 30 m:
  · de OpenStreetMap (API 0.6): el contorno del parque, los ejes de las cuatro calles que lo rodean, el cruce de la
    calle 12 con la carrera 15 (origen del marco del módulo), las huellas del Centro Administrativo Municipal (con sus
    pisos) y del teatro, el punto del monumento, el de la basílica y los locales con nombre de las manzanas vecinas;
  · de Terrain Tiles (terrarium, AWS): el plano que mejor ajusta al relieve en un cuadro de 300 m alrededor del parque
    (el relieve trae el bulto de las copas y de los edificios: un plano regional lo alisa).
Escribe src/gfx/araucariasdata.js en coordenadas del juego. Lo demás del módulo (senderos, prados, araucarias, iglesia,
casas del marco) está medido o contado a mano sobre la foto aérea de Esri, y corregido mirando las fotoesferas de Street View
de la plaza (no hay recorrido del coche de Google en Santa Rosa), y va en src/gfx/araucarias.js y araucariasiglesia.js.
uso: python3 -I tools/araucarias.py [carpeta de trabajo]      (guarda allí lo que baja; por defecto, ./_araucarias)"""
import sys, os, json, math, time, urllib.request

KX, KY = 110923.05495029295, 110574
UA = {"User-Agent": "map-demo/1.0"}
BBOX = "-75.6236,4.8632,-75.6190,4.8672"
OSM = "https://api.openstreetmap.org/api/0.6/map.json?bbox=" + BBOX
DEM = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/%d/%d/%d.png"
ZOOM = 14
PARQUE, CAM, TEATRO = 998065243, 654281907, 1066605169
C12, C13, K14, K15 = "Calle 12", "Calle 13", "Carrera 14", "Carrera 15"
CLAVES = ("amenity", "shop", "tourism", "office")


def pide(url, t=120):
    req = urllib.request.Request(url, headers=UA)
    for _ in range(4):
        try:
            return urllib.request.urlopen(req, timeout=t).read()
        except Exception as e:
            print("reintento", url[:70], e); time.sleep(4)
    raise SystemExit("no se pudo bajar " + url[:90])


def xy(lon, lat): return ((lon + 75.66) * KX + 6720, (lat - 4.84) * KY + 6360)
def ll(x, y): return ((x - 6720) / KX - 75.66, (y - 6360) / KY + 4.84)
def r1(p): return [round(p[0], 1), round(p[1], 1)]
def js(P): return '[' + ', '.join('[%g, %g]' % (round(p[0], 1), round(p[1], 1)) for p in P) + ']'


class Dem:
    def __init__(s, d): s.d, s.n, s.T = d, 2 ** ZOOM, {}
    def tes(s, tx, ty):
        if (tx, ty) not in s.T:
            from PIL import Image
            f = os.path.join(s.d, 'dem_%d_%d_%d.png' % (ZOOM, tx, ty))
            if not os.path.exists(f): open(f, 'wb').write(pide(DEM % (ZOOM, tx, ty), 60))
            s.T[(tx, ty)] = Image.open(f).convert('RGB').load()
        return s.T[(tx, ty)]
    def px(s, gx, gy): r, g, b = s.tes(gx // 256, gy // 256)[gx % 256, gy % 256]; return r * 256 + g + b / 256 - 32768
    def z(s, x, y):
        lon, lat = ll(x, y)
        fx = (lon + 180) / 360 * s.n * 256 - .5; fy = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * s.n * 256 - .5
        ix, iy = math.floor(fx), math.floor(fy); u, v = fx - ix, fy - iy
        return (s.px(ix, iy) * (1 - u) + s.px(ix + 1, iy) * u) * (1 - v) + (s.px(ix, iy + 1) * (1 - u) + s.px(ix + 1, iy + 1) * u) * v


def plano(pts, x0, y0):
    """mínimos cuadrados z = a + b·(x − x0) + c·(y − y0)"""
    S = [[0.0] * 4 for _ in range(3)]
    for x, y, z in pts:
        v = [1.0, (x - x0) / 50, (y - y0) / 50]
        for i in range(3):
            for j in range(3): S[i][j] += v[i] * v[j]
            S[i][3] += v[i] * z
    for i in range(3):
        p = S[i][i]; S[i] = [e / p for e in S[i]]
        for k in range(3):
            if k != i:
                f = S[k][i]; S[k] = [a - f * b for a, b in zip(S[k], S[i])]
    a, b, c = (S[i][3] for i in range(3)); b /= 50; c /= 50
    res = [z - (a + b * (x - x0) + c * (y - y0)) for x, y, z in pts]
    return a, b, c, (sum(r * r for r in res) / len(res)) ** .5, max(abs(r) for r in res)


def main():
    d = sys.argv[1] if len(sys.argv) > 1 else '_araucarias'; os.makedirs(d, exist_ok=True)
    f = os.path.join(d, 'osm.json')
    if not os.path.exists(f): open(f, 'wb').write(pide(OSM))
    E = json.load(open(f))['elements']; N = {e['id']: e for e in E if e['type'] == 'node'}; Wy = {e['id']: e for e in E if e['type'] == 'way'}
    pt = lambda n: xy(N[n]['lon'], N[n]['lat'])
    via = lambda nom: [w for w in Wy.values() if w.get('tags', {}).get('name') == nom and 'highway' in w['tags']]
    nodos = lambda nom: set(n for w in via(nom) for n in w['nodes'])
    cruce = lambda a, b: pt(next(iter(nodos(a) & nodos(b))))
    # el marco: origen en el cruce de la calle 12 con la carrera 15; u a lo largo de la calle 12 hacia la carrera 14
    O = cruce(C12, K15); SE = cruce(C12, K14); NE = cruce(C13, K14)
    L = math.dist(O, SE); U = ((SE[0] - O[0]) / L, (SE[1] - O[1]) / L); V = (-U[1], U[0])
    uv = lambda p: ((p[0] - O[0]) * U[0] + (p[1] - O[1]) * U[1], (p[0] - O[0]) * V[0] + (p[1] - O[1]) * V[1])
    # la carrera 15 y la calle 13 se cruzan sin nodo común en algunas ediciones del mapa: el corte de sus ejes
    def eje(nom, lim):
        P = []
        for w in via(nom):
            for n in w['nodes']:
                q = uv(pt(n))
                if lim(q) and all(math.dist(q, r) > .5 for r in P): P.append(q)
        return P
    cerca = lambda q: -130 < q[0] < 225 and -130 < q[1] < 225
    ejes = {'c12': sorted(eje(C12, cerca)), 'c13': sorted(eje(C13, cerca)), 'k14': sorted(eje(K14, cerca), key=lambda q: q[1]), 'k15': sorted(eje(K15, cerca), key=lambda q: q[1])}
    anillo = lambda i: [pt(n) for n in Wy[i]['nodes'][:-1]]
    # locales con nombre a menos de 20 m de alguna de las cuatro calles del marco (en el marco: s a lo largo, lado)
    loc = []
    for e in E:
        t = e.get('tags') or {}
        if e['type'] != 'node' or 'name' not in t or not any(k in t for k in CLAVES): continue
        q = uv(pt(e['id']))
        if -25 < q[0] < 121 and -25 < q[1] < 119 and not (9 < q[0] < 87 and 9 < q[1] < 84):
            loc.append((t['name'], next(t[k] for k in CLAVES if k in t), xy(e['lon'], e['lat'])))
    loc.sort(key=lambda l: (round(uv(l[2])[1] / 30), uv(l[2])[0]))
    mon = next(pt(e['id']) for e in E if e['type'] == 'node' and (e.get('tags') or {}).get('tourism') == 'artwork' and 20 < uv(pt(e['id']))[0] < 80 and 20 < uv(pt(e['id']))[1] < 70)
    bas = next(pt(e['id']) for e in E if e['type'] == 'node' and 'Victorias' in (e.get('tags') or {}).get('name', ''))
    # el plano del relieve en 300 m alrededor del centro del parque
    dem = Dem(d); C = (O[0] + U[0] * 48 + V[0] * 46, O[1] + U[1] * 48 + V[1] * 46)
    pts = [(C[0] + i * 10, C[1] + j * 10, dem.z(C[0] + i * 10, C[1] + j * 10)) for i in range(-15, 16) for j in range(-15, 16)]
    a, gx, gy, rms, peor = plano(pts, C[0], C[1])
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'araucariasdata.js')
    with open(out, 'w') as o:
        o.write("/* Parque de las Araucarias (Santa Rosa de Cabal) y su marco: lo que dan OpenStreetMap y el relieve de 30 m, en\n"
                "   coordenadas del juego. Lo escribe tools/araucarias.py: no se edita a mano. */\n")
        o.write("/* el marco del módulo: origen en el cruce de la calle 12 con la carrera 15; u por la calle 12 hacia la carrera 14\n"
                "   (%.1f m hasta su cruce); v hacia la calle 13 (el cruce nororiental cae en u %.1f, v %.1f) */\n" % (L, *uv(NE)))
        o.write("export const ARA_MARCO = { o: [%.2f, %.2f], u: [%.5f, %.5f], v: [%.5f, %.5f], lado: %.1f };\n" % (O[0], O[1], U[0], U[1], V[0], V[1], L))
        o.write("/* ejes de las cuatro calles, en el marco (u, v), de OpenStreetMap */\n")
        o.write("export const ARA_EJES = { c12: %s, c13: %s, k14: %s, k15: %s };\n" % tuple(js(ejes[k]) for k in ('c12', 'c13', 'k14', 'k15')))
        o.write("/* el contorno del parque según OpenStreetMap (vía %d) */\n" % PARQUE)
        o.write("export const ARA_PARQUE = %s;\n" % js(anillo(PARQUE)))
        o.write("/* Centro Administrativo Municipal (vía %d, building:levels = %s) y teatro (vía %d) */\n" % (CAM, Wy[CAM]['tags'].get('building:levels', '?'), TEATRO))
        o.write("export const ARA_CAM = { pisos: %s, P: %s };\n" % (Wy[CAM]['tags'].get('building:levels', '8'), js(anillo(CAM))))
        o.write("export const ARA_TEATRO = %s;\n" % js(anillo(TEATRO)))
        o.write("/* el monumento a Bolívar (nodo tourism=artwork) y el punto de la basílica */\n")
        o.write("export const ARA_MONUMENTO = [%.1f, %.1f];\nexport const ARA_BASILICA = [%.1f, %.1f];\n" % (mon[0], mon[1], bas[0], bas[1]))
        o.write("/* locales con nombre en las cuadras que dan al parque: [nombre, clase, x, y] */\n")
        o.write("export const ARA_LOCALES = [\n" + ",\n".join("  [%s, '%s', %.1f, %.1f]" % (json.dumps(n, ensure_ascii=False), k, p[0], p[1]) for n, k, p in loc) + "\n];\n")
        o.write("/* plano ajustado a %d cotas del relieve de 30 m (Terrain Tiles) en 300 × 300 m: z = z0 + gx·(x − x0) + gy·(y − y0);\n"
                "   error medio %.2f m, peor %.2f m (copas y edificios incluidos) */\n" % (len(pts), rms, peor))
        o.write("export const ARA_PLANO = { z0: %.2f, gx: %.5f, gy: %.5f, x0: %.1f, y0: %.1f };\n" % (a, gx, gy, C[0], C[1]))
    print(out, 'marco', r1(O), 'lado %.1f' % L, 'plano %.2f %.4f %.4f rms %.2f' % (a, gx, gy, rms), len(loc), 'locales')


main()
