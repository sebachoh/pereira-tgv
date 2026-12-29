"""Calle 14 de Pereira, de la avenida Circunvalar a la carrera 27 (la entrada a la UTP), con la glorieta de Pinares
(el intercambiador de la calle 14 con la avenida Belalcázar y la carrera 17: la calle pasa en puente sobre la glorieta).

Baja y mide (todo se guarda en la carpeta de caché para no repetir descargas):
  · OpenStreetMap (© colaboradores, ODbL), por la API de openstreetmap.org en ocho cajas pequeñas: los ejes de las dos calzadas de
    la calle 14, los ramales del intercambiador, el anillo de la glorieta, las llegadas de Belalcázar y la carrera 17, y los árboles,
    cebras, semáforos, paraderos y bolardos que hay a menos de 26 m del eje;
  · IGAC, cartografía básica 1:1.000 de Pereira (capas Via y Limite_Via, con cota): el perfil longitudinal de la calle, el del
    tablero del puente y el del suelo de la glorieta y sus ramales, y el ancho del tablero.

    python3 tools/calle14.py [carpeta_de_cache]   →  src/gfx/calle14data.js

El eje de referencia es la línea media entre las dos calzadas, de norte (Circunvalar) a sur; las abscisas `s` se miden sobre él y los
desvíos `o` son positivos a la izquierda del avance (el oriente, la calzada que baja hacia el centro).
"""
import sys, os, json, math, time, statistics, urllib.request, urllib.parse
KX, KY, LAT0, LON0, X0, Y0 = 110923.05495029295, 110574, 4.84, -75.66, 6720, 6360   # la proyección de PMETA (world.js)
UA = {'User-Agent': 'map-demo/1.0'}
CACHE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.expanduser('~'), '.cache', 'calle14')
IGAC = 'https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer'
ANCHO_CALZADA = 12.4                     # donde el IGAC solo trae un borde (o ninguno), el otro se pone a esta distancia
Y_FIN = 1556                             # el tramo acaba 35 m al sur de la carrera 27
# el intercambiador: ramales (número de vía de OSM) y lo que se guarda de cada uno
RAMALES = {'no': [76225972, 1421982586],   # baja de la calzada occidental a la glorieta por el norte
           'nb': [1573163371],             # su atajo directo a la avenida Belalcázar
           'ne': [511382427],              # sale de la glorieta hacia el norte por el oriente (y a la carrera 15 Bis)
           'ne2': [958963347],             # y entra a la calzada oriental
           'se': [511383708],              # baja de la calzada oriental a la glorieta por el sur
           'so': [511383712],              # sale de la glorieta hacia el sur por el occidente
           'bs': [542347059], 'be': [542347061],     # avenida Belalcázar: sale y entra
           'cs': [74584072], 'ce': [75564719]}       # carrera 17: sale y entra
RECORTE = {'bs': 46, 'be': 46, 'cs': 42, 'ce': 42}   # metros que se guardan de cada llegada, contados desde la glorieta

def xy(lon, lat): return ((lon - LON0) * KX + X0, (lat - LAT0) * KY + Y0)
def ll(x, y): return ((x - X0) / KX + LON0, (y - Y0) / KY + LAT0)
def pide(url, n=5):
    for i in range(n):
        try:
            d = json.loads(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=150).read())
            if 'error' not in d: return d
            print('  el servidor no responde bien, reintento…')
        except Exception as e: print('  reintento:', e)
        time.sleep(5 + 5 * i)
    raise SystemExit('no se pudo bajar ' + url[:90])

def osm():
    N, V = {}, {}
    k = 0
    for la in ((4.7930, 4.7975), (4.7975, 4.8020), (4.8020, 4.8060), (4.8060, 4.8100)):
        for lo in ((-75.6960, -75.6900), (-75.6900, -75.6840)):
            k += 1; f = os.path.join(CACHE, 'b%d.json' % k)
            if not os.path.exists(f):
                print('OSM caja', k); d = pide('https://api.openstreetmap.org/api/0.6/map.json?bbox=%s,%s,%s,%s' % (lo[0], la[0], lo[1], la[1]))
                json.dump(d, open(f, 'w')); time.sleep(1)
            for e in json.load(open(f))['elements']:
                if e['type'] == 'node': N[e['id']] = e
                elif e['type'] == 'way': V[e['id']] = e
    return N, V
def igac(n):
    f = os.path.join(CACHE, 'igac_%d.json' % n)
    if not os.path.exists(f):
        out = {}
        for y0 in range(1340, 2960, 270):          # por franjas: el servidor corta las consultas grandes
            print('IGAC capa', n, 'franja', y0); a = ll(3080, y0); b = ll(3720, y0 + 270); off = 0
            while True:
                q = dict(geometry='%f,%f,%f,%f' % (a[0], a[1], b[0], b[1]), geometryType='esriGeometryEnvelope', inSR=4326, outSR=4326, spatialRel='esriSpatialRelIntersects', outFields='*', returnZ='true', geometryPrecision=8, f='json', resultOffset=off, resultRecordCount=500)
                d = pide(IGAC + '/%d/query?' % n + urllib.parse.urlencode(q)); fs = d.get('features', [])
                for x in fs: out[x['attributes']['OBJECTID']] = x
                off += len(fs)
                if not d.get('exceededTransferLimit') or not fs: break
        json.dump(list(out.values()), open(f, 'w'))
    return json.load(open(f))

def largo(P): return sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(P, P[1:]))
def remuestra(P, paso):
    out = [P[0]]; resto = paso
    for a, b in zip(P, P[1:]):
        l = math.hypot(b[0] - a[0], b[1] - a[1]); d = resto
        while d <= l: out.append((a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l)); d += paso
        resto = d - l
    if math.hypot(out[-1][0] - P[-1][0], out[-1][1] - P[-1][1]) > paso * .3: out.append(P[-1])
    return out
def suaviza(P, n):
    for _ in range(n): P = [P[0]] + [((a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4) for a, b, c in zip(P, P[1:], P[2:])] + [P[-1]]
    return P
def proyecta(P, x, y):
    """punto más cercano de la polilínea: distancia, abscisa y desvío (positivo a la izquierda)"""
    bd, bs, bo, acc = 1e9, 0, 0, 0
    for a, b in zip(P, P[1:]):
        sx, sy = b[0] - a[0], b[1] - a[1]; l = math.hypot(sx, sy) or 1; t = max(0, min(1, ((x - a[0]) * sx + (y - a[1]) * sy) / (l * l)))
        dx, dy = x - a[0] - sx * t, y - a[1] - sy * t; d = math.hypot(dx, dy)
        if d < bd: bd, bs, bo = d, acc + l * t, (sx * dy - sy * dx) / l
        acc += l
    return bd, bs, bo
def recorta(P, f):
    """la parte de la polilínea que cumple f, cortada en el borde"""
    out = []
    for a, b in zip(P, P[1:]):
        fa, fb = f(a), f(b)
        if fa and not out: out.append(a)
        if fa != fb:
            lo, hi = (a, b) if fa else (b, a)
            for _ in range(24):
                m = ((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2)
                if f(m): lo = m
                else: hi = m
            out.append(lo)
        elif fb: out.append(b)
    return out
def r1(v): return round(v * 10) / 10
def fila(L, dec=1): return '[' + ', '.join('[' + ', '.join(('%.' + str(dec) + 'f') % v if not float(v).is_integer() else str(int(v)) for v in q) + ']' for q in L) + ']'

def main():
    os.makedirs(CACHE, exist_ok=True)
    N, V = osm()
    geo = lambda w: [xy(N[i]['lon'], N[i]['lat']) for i in w['nodes'] if i in N]
    # 1. las dos calzadas: los tramos «Calle 14» encadenados de nudo en nudo
    C14 = {w['nodes'][0]: w for w in V.values() if w.get('tags', {}).get('name') == 'Calle 14' and 'highway' in w['tags']}
    def cadena(x, y):
        k = min(C14, key=lambda i: math.hypot(*[a - b for a, b in zip(xy(N[i]['lon'], N[i]['lat']), (x, y))])); P = []; vistos = set()
        while k in C14 and k not in vistos:
            vistos.add(k); g = geo(C14[k]); P += g if not P else g[1:]; k = C14[k]['nodes'][-1]
        return P
    en = lambda p: Y_FIN <= p[1] <= 2912
    OCC = recorta(cadena(3321, 2909), en)                 # baja hacia la UTP (occidente), de norte a sur
    ORI = recorta(cadena(3155, 1451), en)[::-1]           # sube hacia el centro (oriente), puesta también de norte a sur
    # 2. el eje medio, a un punto cada 3 m y suavizado, y la media separación entre calzadas
    oc = remuestra(OCC, 3); EJE = []
    for p in oc:
        best = None
        for a, b in zip(ORI, ORI[1:]):
            sx, sy = b[0] - a[0], b[1] - a[1]; t = max(0, min(1, ((p[0] - a[0]) * sx + (p[1] - a[1]) * sy) / (sx * sx + sy * sy or 1))); q = (a[0] + sx * t, a[1] + sy * t); d = math.hypot(q[0] - p[0], q[1] - p[1])
            if best is None or d < best[0]: best = (d, q)
        EJE.append(((p[0] + best[1][0]) / 2, (p[1] + best[1][1]) / 2))
    EJE = remuestra(suaviza(EJE, 10), 3); L = largo(EJE)
    S = [0]
    for a, b in zip(EJE, EJE[1:]): S.append(S[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    sy = lambda y: min(zip(S, EJE), key=lambda e: abs(e[1][1] - y))[0]     # abscisa de una latitud del juego
    # 3. cotas del IGAC: los puntos de Via y Limite_Via cerca del eje
    PT = []
    for n in (8, 9):
        for F in igac(n):
            rojo = n == 9 and F['attributes'].get('LVTipo') == 1
            for path in F['geometry'].get('paths', []):
                for p in path:
                    if len(p) < 3 or p[2] < 800: continue
                    x, y = xy(p[0], p[1])
                    if Y_FIN - 40 < y < 2950 and abs(x - 3250) < 220:
                        d, s, o = proyecta(EJE, x, y)
                        if d < 34: PT.append((s, o, p[2], rojo))
    # los bordes de la calzada (Limite_Via tipo 1): tramos paralelos al eje, cada 30 m; donde falta uno, el otro ± ANCHO_CALZADA
    BP = []
    for F in igac(9):
        if F['attributes'].get('LVTipo') != 1: continue
        for path in F['geometry'].get('paths', []):
            pts = [xy(p[0], p[1]) for p in path]
            for a, b in zip(pts, pts[1:]):
                l = math.hypot(b[0] - a[0], b[1] - a[1])
                if l < .3 or l > 80 or abs(a[0] - 3250) > 200: continue
                for q in range(max(1, int(l / 2))):
                    t = (q + .5) / max(1, int(l / 2)); d, s, o = proyecta(EJE, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
                    if d > 13: continue
                    k = min(len(EJE) - 2, int(s / 3)); tx, ty = EJE[k + 1][0] - EJE[k][0], EJE[k + 1][1] - EJE[k][1]
                    if abs((b[0] - a[0]) * tx + (b[1] - a[1]) * ty) / (l * (math.hypot(tx, ty) or 1)) > .93: BP.append((s, o))
    BORDES = []
    for k in range(int(L // 30) + 2):
        s = min(L, k * 30); Q = [o for q, o in BP if abs(q - s) < 15]; O_ = [o for o in Q if -9 < o < -1]; E_ = [o for o in Q if 4 < o < 12]
        o = statistics.median(O_) if len(O_) >= 3 else None; e = statistics.median(E_) if len(E_) >= 3 else None
        if o is None and e is None: o, e, m = -ANCHO_CALZADA / 2, ANCHO_CALZADA / 2, 0
        elif o is None: o, m = e - ANCHO_CALZADA, 1
        elif e is None: e, m = o + ANCHO_CALZADA, 1
        else: m = 2
        BORDES.append([s, o, e, m])
    for _ in range(2): BORDES = [BORDES[0]] + [[b[0], (a[1] + 2 * b[1] + c[1]) / 4, (a[2] + 2 * b[2] + c[2]) / 4, b[3]] for a, b, c in zip(BORDES, BORDES[1:], BORDES[2:])] + [BORDES[-1]]
    # el puente: de la junta norte a la sur (donde el tablero se despega del suelo), y sus estribos (las dos líneas de través del IGAC)
    S_N, S_EN, S_ES, S_S = sy(2682), sy(2592), sy(2543), sy(2478)
    med = lambda Z: statistics.median(Z) if Z else None
    PERFIL, BAJO, ANCHO = [], [], []
    for k in range(int(L // 10) + 1):
        s = min(L, k * 10); Q = [p for p in PT if abs(p[0] - s) < 6]
        if S_N - 4 < s < S_S + 4:
            alto = [p for p in Q if abs(p[1]) < 9.5]; bajo = [p[2] for p in Q if 6.5 < abs(p[1]) < 19]
            zb = med(sorted(bajo)[:max(1, len(bajo) * 2 // 3)]) if bajo else None
            za = [p for p in alto if p[3] and (zb is None or p[2] > zb + .9 or abs(s - S_N) < 12 or abs(s - S_S) < 12)]
            if za:
                z = statistics.median(sorted(p[2] for p in za)[len(za) // 3:]); PERFIL.append((s, z, len(za)))
                ANCHO.append((s, min(p[1] for p in za), max(p[1] for p in za)))
            if zb is not None and not (PERFIL and PERFIL[-1][0] == s and PERFIL[-1][1] - zb < 2.5 and S_N + 30 < s < S_S - 30) and not (S_EN < s < S_ES and not za and zb > 1403): BAJO.append((s, zb, len(bajo)))
        else:
            Z = [p[2] for p in Q if abs(p[1]) < 12.5]
            if len(Z) >= 3:
                m = med(Z); Z = [z for z in Z if abs(z - m) < 1.6]; PERFIL.append((s, med(Z), len(Z)))
    # huecos del perfil: recta entre vecinos; y un suavizado corto (no en el puente, que ya es una curva limpia)
    def tabla(T, paso=10):
        out = []; k = 0
        s = 0
        while s <= L + .01:
            while k < len(T) - 2 and T[k + 1][0] < s: k += 1
            a, b = T[k], T[min(k + 1, len(T) - 1)]; t = 0 if b[0] == a[0] else max(0, min(1, (s - a[0]) / (b[0] - a[0]))); out.append([s, a[1] + (b[1] - a[1]) * t]); s += paso
        return out
    PF = tabla(PERFIL)
    for _ in range(2): PF = [PF[0]] + [[b[0], (a[1] + 2 * b[1] + c[1]) / 4] for a, b, c in zip(PF, PF[1:], PF[2:])] + [PF[-1]]
    # 4. el intercambiador: ramales, anillo y llegadas
    R = {}
    for k, ids in RAMALES.items():
        P = []
        for i in ids: g = geo(V[i]); P += g if not P else g[1:]
        R[k] = P
    anillo = [p for w in V.values() if w.get('tags', {}).get('junction') == 'roundabout' and w['tags'].get('highway') == 'secondary' for p in geo(w)]
    cx = sum(p[0] for p in anillo) / len(anillo); cy = sum(p[1] for p in anillo) / len(anillo)
    for _ in range(20):      # centro: el punto que deja todos los nudos a la misma distancia
        rm = sum(math.hypot(p[0] - cx, p[1] - cy) for p in anillo) / len(anillo); gx = gy = 0
        for p in anillo: d = math.hypot(p[0] - cx, p[1] - cy) or 1; gx += (p[0] - cx) * (1 - rm / d); gy += (p[1] - cy) * (1 - rm / d)
        cx += gx / len(anillo); cy += gy / len(anillo)
    rm = sum(math.hypot(p[0] - cx, p[1] - cy) for p in anillo) / len(anillo)
    for k, m in RECORTE.items():
        P = R[k] if k in ('bs', 'cs') else R[k][::-1]; R[k] = recorta(remuestra(P, 2), lambda p: math.hypot(p[0] - cx, p[1] - cy) < rm + m)
        if k in ('be', 'ce'): R[k] = R[k][::-1]
    # 5. lo que hay junto al eje
    arb, ceb, sem, par, bol = [], [], [], [], []
    for e in N.values():
        t = e.get('tags')
        if not t: continue
        x, y = xy(e['lon'], e['lat'])
        if not (Y_FIN - 10 < y < 2915 and abs(x - 3250) < 200): continue
        d, s, o = proyecta(EJE, x, y)
        dg = math.hypot(x - cx, y - cy)
        if d > 26 and dg > 60: continue
        p = [r1(x), r1(y)]
        if t.get('natural') == 'tree': arb.append((s, p))
        elif t.get('highway') == 'crossing': ceb.append((s, p + [1 if t.get('crossing') == 'traffic_signals' else 0]))
        elif t.get('highway') == 'traffic_signals': sem.append((s, p))
        elif t.get('highway') == 'bus_stop': par.append((s, p + [1 if t.get('shelter') == 'yes' else 0]))
        elif t.get('barrier') == 'bollard': bol.append((s, p))
    orden = lambda Q: [q for _, q in sorted(Q, key=lambda v: v[0])]
    out = ['/* Calle 14 de Pereira (de la avenida Circunvalar a la carrera 27) y glorieta de Pinares. Lo escribe tools/calle14.py: no se edita a mano.',
           '   Metros del mapa del juego. Trazado y puntos: OpenStreetMap (© colaboradores, ODbL). Cotas: IGAC, cartografía 1:1.000 (2021).',
           '   EJE: línea media entre las dos calzadas de OpenStreetMap, de norte a sur, un punto cada 3 m · BORDES: [abscisa, desvío del borde',
           '   occidental de la calzada, desvío del oriental] cada 30 m (Limite_Via del IGAC) · PERFIL: [abscisa, cota] de la rasante cada 10 m (en el puente, la del tablero) · BAJO: [abscisa, cota] del',
           '   suelo de la glorieta y sus ramales bajo el puente y junto a sus rampas · PUENTE: abscisas de la junta norte, los dos estribos y la',
           '   junta sur, y desvíos de los dos bordes del tablero · GLORIETA: centro y radio del eje del anillo · RAMALES: ejes (no y so: calzada',
           '   occidental; se y ne: oriental; nb: atajo a Belalcázar; bs/be y cs/ce: salida y entrada de Belalcázar y de la carrera 17) ·',
           '   ARBOLES, SEMAFOROS, BOLARDOS: [x, y] · CEBRAS: [x, y, con semáforo] · PARADEROS: [x, y, con caseta]. */']
    out.append('export const EJE = ' + fila([[r1(p[0]), r1(p[1])] for p in EJE]) + ';')
    out.append('export const BORDES = ' + fila([b[:3] for b in BORDES], 2) + ';')
    out.append('export const PERFIL = ' + fila([[s, z] for s, z in PF], 2) + ';')
    out.append('export const BAJO = ' + fila([[s, z] for s, z, _ in BAJO], 2) + ';')
    ao = statistics.median(a[1] for a in ANCHO if S_EN - 30 < a[0] < S_ES + 30); ae = statistics.median(a[2] for a in ANCHO if S_EN - 30 < a[0] < S_ES + 30)
    out.append('export const PUENTE = { sN: %.1f, sEN: %.1f, sES: %.1f, sS: %.1f, oO: %.1f, oE: %.1f };' % (S_N, S_EN, S_ES, S_S, ao, ae))
    out.append('export const GLORIETA = { x: %.1f, y: %.1f, r: %.1f };' % (cx, cy, rm))
    out.append('export const RAMALES = {\n' + ',\n'.join('  %s: %s' % (k, fila([[r1(p[0]), r1(p[1])] for p in P])) for k, P in R.items()) + '\n};')
    for k, Q in (('ARBOLES', arb), ('CEBRAS', ceb), ('SEMAFOROS', sem), ('PARADEROS', par), ('BOLARDOS', bol)): out.append('export const ' + k + ' = ' + fila(orden(Q)) + ';')
    dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'calle14data.js')
    open(dst, 'w', encoding='utf-8').write('\n'.join(out) + '\n')
    print('eje %d m, %d puntos · perfil %d estaciones medidas de %d' % (L, len(EJE), len(PERFIL), len(PF)))
    print('bordes (0 estimado, 1 un borde medido, 2 los dos):', ' '.join('%d:%.1f/%.1f(%d)' % tuple(b) for b in BORDES))
    print('puente: junta N %.0f, estribos %.0f y %.0f, junta S %.0f · tablero de %.1f a %.1f del eje' % (S_N, S_EN, S_ES, S_S, ao, ae))
    print('glorieta: centro (%.1f, %.1f), radio %.1f · árboles %d · cebras %d · semáforos %d · paraderos %d · bolardos %d' % (cx, cy, rm, len(arb), len(ceb), len(sem), len(par), len(bol)))
    print('rasante:', ' '.join('%d:%.1f(%d)' % (s, z - 1300, n) for s, z, n in PERFIL))
    print('bajo:', ' '.join('%d:%.1f(%d)' % (s, z - 1300, n) for s, z, n in BAJO))
    print('ancho tablero:', ' '.join('%d:%.1f/%.1f' % a for a in ANCHO))

if __name__ == '__main__': main()
