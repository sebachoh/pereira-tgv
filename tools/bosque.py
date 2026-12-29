"""Bosque Popular El Prado (Manizales, avenida Alberto Mendoza Hoyos): datos para src/gfx/bosque.js.
La cartografía 1:1.000 del IGAC que usa el resto del juego no llega a Manizales (mapas.igac.gov.co no la publica), así que
las fuentes son OpenStreetMap y la foto aérea de Esri (teselas de nivel 19, unos 30 cm por píxel):
  · de OpenStreetMap (API 0.6): el lindero del parque, la vía interna, los senderos, las pistas del kartódromo y de BMX, la
    quebrada Manizales, las piscinas y canchas, y la planta de las construcciones de los barrios que lo rodean;
  · de la foto aérea: dónde hay monte cerrado (malla de 5 m), la copa de cada árbol suelto de los prados con su radio, y los
    yarumos blancos, que se reconocen por su copa plateada.
El relieve no se baja: el juego ya trae el suyo y el módulo lo alisa (los 30 m del satélite incluyen las copas de los árboles).
Lo trazado a mano sobre la misma foto (circuito, motocrós, edificios del parque, juegos) va en src/gfx/bosqueplano.js.
uso: python3 -I tools/bosque.py [carpeta de trabajo]      (guarda allí lo que baja; por defecto, ./_bosque)
hacen falta numpy, scipy y Pillow."""
import sys, os, json, math, time, base64, urllib.request
from concurrent.futures import ThreadPoolExecutor

KX, KY = 110923.05495029295, 110574
UA = {"User-Agent": "map-demo/1.0"}
X0, Y0, X1, Y1 = 26330, 27450, 27660, 28350          # recuadro que se mide, en metros del juego
OSM = "https://api.openstreetmap.org/api/0.6/map.json?bbox=%.5f,%.5f,%.5f,%.5f"
TES = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/%d/%d/%d"
ZOOM, MPP, PASO = 19, .6, 5
LINDERO, VIA, KART, BMX, QUEBRADA = 45665804, 45665806, (314790657, 314888020, 489869607), (1499020069, 1499020070, 1499020071), 28668747
SENDAS = {45665793: 1.3, 1465376710: 1.1, 747158390: 1.5, 116077818: .8, 407518985: .9, 407518959: .9, 747158273: .8}
CALLES = ('residential', 'service', 'unclassified', 'living_street')


def pide(url, t=60):
    for _ in range(4):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=t).read()
        except Exception as e:
            print("reintento", url[:80], e); time.sleep(3)
    raise SystemExit("no se pudo bajar " + url[:90])


def xy(lon, lat): return ((lon + 75.66) * KX + 6720, (lat - 4.84) * KY + 6360)
def ll(x, y): return ((x - 6720) / KX - 75.66, (y - 6360) / KY + 4.84)
def js(P): return '[' + ','.join('[%g,%g]' % (round(p[0], 1), round(p[1], 1)) for p in P) + ']'


def dentro(x, y, P):
    c = False
    for i in range(len(P)):
        a, b = P[i], P[i - 1]
        if (a[1] > y) != (b[1] > y) and x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]: c = not c
    return c


def foto(d):
    """la foto aérea del recuadro, llevada a MPP metros por píxel"""
    from PIL import Image
    f = os.path.join(d, 'foto.png')
    if os.path.exists(f): return Image.open(f).convert('RGB')
    n = 2 ** ZOOM * 256
    gx = lambda lo: (lo + 180) / 360 * n
    gy = lambda la: (1 - math.asinh(math.tan(math.radians(la))) / math.pi) / 2 * n
    a, b = ll(X0, Y1); c, e = ll(X1, Y0); px = (gx(a), gy(b), gx(c), gy(e)); i0, j0, i1, j1 = (int(v // 256) for v in px)
    im = Image.new('RGB', ((i1 - i0 + 1) * 256, (j1 - j0 + 1) * 256))
    def una(t):
        g = os.path.join(d, 't_%d_%d.jpg' % t)
        if not os.path.exists(g): open(g, 'wb').write(pide(TES % (ZOOM, t[1], t[0])))
        return t, g
    with ThreadPoolExecutor(6) as ex:
        for (i, j), g in ex.map(una, [(i, j) for i in range(i0, i1 + 1) for j in range(j0, j1 + 1)]): im.paste(Image.open(g), ((i - i0) * 256, (j - j0) * 256))
    im = im.crop([round(v - o * 256) for v, o in zip(px, (i0, j0, i0, j0))]).resize((round((X1 - X0) / MPP), round((Y1 - Y0) / MPP)), Image.LANCZOS)
    im.save(f); return im


def copas(im, prohibido):
    """monte cerrado, árboles sueltos (x, y, radio) y yarumos blancos"""
    import numpy as np
    from scipy import ndimage as nd
    A = np.asarray(im).astype(float); R, G, B = A[..., 0], A[..., 1], A[..., 2]; L = nd.gaussian_filter(A.mean(2), 1.6)
    verde = nd.gaussian_filter(G - R, 1.6); r, g, b = (nd.gaussian_filter(c, 3) for c in (R, G, B)); l = (r + g + b) / 3
    osc = L < 47
    plata = (l > 62) & (l < 150) & (b / g > .76) & (b / g < .97) & (r / g < .97) & (g - r > 5) & ~prohibido      # verde gris, casi sin color
    plata = nd.binary_opening(plata, iterations=3)
    arb = (osc | plata) & ~prohibido; arb = nd.binary_opening(arb, iterations=2)
    f = nd.uniform_filter(arb.astype(float), int(34 / MPP)); monte = nd.binary_opening(f > .62, iterations=6); monte = nd.binary_dilation(monte, iterations=8) & (nd.uniform_filter(arb.astype(float), 9) > .5)
    def bultos(M, paso):
        D = nd.gaussian_filter(nd.distance_transform_edt(M), 1.2); P = (D == nd.maximum_filter(D, size=paso)) & (D > 1.8 / MPP)
        return [(X0 + (i + .5) * MPP, Y1 - (j + .5) * MPP, D[j, i] * MPP) for j, i in zip(*np.nonzero(P))]
    suel = bultos(arb & ~monte, 9); yar = [q for q in bultos(plata, 13) if q[2] > 2.2]
    nx, ny = (X1 - X0) // PASO, (Y1 - Y0) // PASO; k = PASO / MPP; bits = np.zeros((ny, nx), bool)
    for j in range(ny):
        for i in range(nx): bits[j, i] = monte[min(monte.shape[0] - 1, int((Y1 - Y0 - (j + .5) * PASO) / MPP)), min(monte.shape[1] - 1, int((i + .5) * k))]
    return bits, suel, yar


def techo(im, P):
    """cubierta de una casa por el color medio de su planta: t teja, b blanca, a azul, g gris"""
    from PIL import Image, ImageDraw
    import numpy as np
    q = [((p[0] - X0) / MPP, (Y1 - p[1]) / MPP) for p in P]; x0, y0 = int(min(p[0] for p in q)), int(min(p[1] for p in q)); x1, y1 = int(max(p[0] for p in q)) + 2, int(max(p[1] for p in q)) + 2
    m = Image.new('1', (x1 - x0, y1 - y0)); ImageDraw.Draw(m).polygon([(a - x0, b - y0) for a, b in q], fill=1); A = np.asarray(im.crop((x0, y0, x1, y1))).astype(float)[np.asarray(m)]
    if not len(A): return 'g'
    r, g, b = np.median(A, 0)
    return 't' if r > 1.22 * b and r > 95 else 'a' if b > 1.2 * r else 'b' if (r + g + b) / 3 > 172 else 'g'


def main():
    d = sys.argv[1] if len(sys.argv) > 1 else '_bosque'; os.makedirs(d, exist_ok=True)
    import numpy as np
    from PIL import Image, ImageDraw
    f = os.path.join(d, 'osm.json')
    if not os.path.exists(f): a, b = ll(X0, Y0); c, e = ll(X1, Y1); open(f, 'wb').write(pide(OSM % (a, b, c, e), 120))
    E = json.load(open(f))['elements']; N = {e['id']: xy(e['lon'], e['lat']) for e in E if e['type'] == 'node'}; V = {e['id']: e for e in E if e['type'] == 'way'}
    pts = lambda i: [N[n] for n in V[i]['nodes'] if n in N]
    en = lambda p, m=0: X0 + m < p[0] < X1 - m and Y0 + m < p[1] < Y1 - m
    PQ = pts(LINDERO)[:-1]
    casas, calles = [], []
    for i, e in V.items():
        t = e.get('tags', {}); P = pts(i)
        if len(P) < 2: continue
        cx, cy = sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P)
        if t.get('building') and t['building'] != 'roof' and P[0] == P[-1] and all(en(p, 12) for p in P) and not dentro(cx, cy, PQ):
            casas.append((P[:-1], int(t.get('building:levels', 0) or 0), t.get('name', '')))
        elif t.get('highway') in CALLES and not dentro(cx, cy, PQ) and i not in BMX and i != VIA:
            tr = []
            for p in P + [None]:
                if p and en(p, 14): tr.append(p)
                else:
                    if len(tr) > 1: calles.append((tr, 0 if t['highway'] in ('residential', 'unclassified') else 1))
                    tr = []
    im = foto(d); veda = Image.new('1', im.size); dr = ImageDraw.Draw(veda); q = lambda p: ((p[0] - X0) / MPP, (Y1 - p[1]) / MPP)
    for P, _, _ in casas: dr.polygon([q(p) for p in P], fill=1)
    from scipy import ndimage as nd
    bits, suel, yar = copas(im, nd.binary_dilation(np.asarray(veda), iterations=3))
    suel = [s for s in suel if not any(math.hypot(s[0] - y[0], s[1] - y[1]) < 3 for y in yar)]
    ny, nx = bits.shape
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'bosquedata.js')
    with open(out, 'w') as o:
        o.write('/* Bosque Popular El Prado (Manizales): lo escribe tools/bosque.py. Datos © colaboradores de OpenStreetMap (ODbL); arbolado leído de la foto aérea de Esri.\n   Metros del juego. monte: malla de %d m, un bit por cuadro, fila a fila desde el sur · arboles y yarumos: x, y, radio de la copa · casas: planta, pisos (0: sin dato), cubierta por su color (t teja, b blanca, a azul, g gris), nombre */\n' % PASO)
        o.write('export const BQD = {\n lindero: %s,\n via: %s,\n quebrada: %s,\n' % (js(PQ), js(pts(VIA)), js([p for p in pts(QUEBRADA) if en(p, -60)])))
        o.write(' kart: [%s],\n bmx: [%s],\n' % (','.join(js(pts(i)) for i in KART), ','.join(js(pts(i)) for i in BMX)))
        o.write(' sendas: [%s],\n' % ','.join('{w:%g,P:%s}' % (w, js(pts(i))) for i, w in SENDAS.items() if i in V))
        o.write(' monte: { x0: %d, y0: %d, paso: %d, nx: %d, ny: %d, b: "%s" },\n' % (X0, Y0, PASO, nx, ny, base64.b64encode(np.packbits(bits.ravel(), bitorder='little').tobytes()).decode()))
        for k, L in (('arboles', suel), ('yarumos', yar)): o.write(' %s: [%s],\n' % (k, ','.join('%d,%d,%.1f' % (x, y, r) for x, y, r in L)))
        o.write(' calles: [%s],\n' % ','.join('{t:%d,P:%s}' % (t, js(P)) for P, t in calles))
        o.write(' casas: [%s]\n};\n' % ','.join('{P:%s,n:%d,r:"%s"%s}' % (js(P), n, techo(im, P), ',t:' + json.dumps(t, ensure_ascii=False) if t and not t.isdigit() else '') for P, n, t in casas))
    print('monte %.0f %%, %d árboles sueltos, %d yarumos, %d casas, %d calles, %d KB' % (bits.mean() * 100, len(suel), len(yar), len(casas), len(calles), os.path.getsize(out) // 1024))
    # comprobación visual
    I = im.copy(); D = ImageDraw.Draw(I)
    for j in range(ny):
        for i in range(nx):
            if bits[j, i]: x, y = q((X0 + (i + .5) * PASO, Y0 + (j + .5) * PASO)); D.point([(x, y), (x + 1, y), (x, y + 1)], fill=(255, 60, 60))
    for L, c in ((suel, (255, 255, 0)), (yar, (0, 255, 255))):
        for x, y, r in L: a, b = q((x, y)); r /= MPP; D.ellipse([a - r, b - r, a + r, b + r], outline=c)
    for P, _, _ in casas: D.line([q(p) for p in P + P[:1]], fill=(255, 140, 0))
    for P, _ in calles: D.line([q(p) for p in P], fill=(255, 0, 255))
    I.save(os.path.join(d, 'control.png'))


main()
