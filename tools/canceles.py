#!/usr/bin/env python3
"""Datos del cerro Canceles (Pereira) para gfx/canceles.js.

    python3 -I tools/canceles.py <carpeta con capa9.json y capa13.json del IGAC> <zona.json de OpenStreetMap>

Entradas (se bajan aparte, a una carpeta propia):
  · capa9.json (Limite_Via) y capa13.json (Construccion_R) de la cartografía 1:1.000 del IGAC (Pereira, Dosquebradas y La Virginia),
    consultadas por recuadro con returnZ. En el cerro no traen cota: solo sirven en planta.
  · zona.json: la zona en el formato «out geom» de Overpass (vías con su geometría).

Salida: src/gfx/cancelesdata.js
  · eje: el eje de la subida al mirador, la línea media entre los dos bordes de vía del IGAC (objetos 8564 y 8808), a un punto cada
    4 m. El IGAC la levantó cuando daba una vuelta más y acababa en la cima; hoy la cima es la plazoleta y los carros se quedan en el
    patio del occidente: el eje se corta donde la vía deja el trazado viejo (CORTE) y sigue hasta el patio por la foto aérea (PATIO).
  · ancho: el ancho medido entre los dos bordes (mediana).
  · bosque: los montes de OpenStreetMap (natural=wood) que tocan el cerro.
  · casas: construcciones sueltas del IGAC en la falda que el mapa del juego no trae.
  · mirador: el punto que OpenStreetMap marca como mirador.
"""
import json, math, os, sys

KX, KY = 110923.05495029295, 110574
XY = lambda lon, lat: ((lon + 75.66) * KX + 6720, (lat - 4.84) * KY + 6360)
CIMA = (5228.0, 2145.0)
BORDES = (8564, 8808)            # los dos bordes de la subida en Limite_Via
CORTE = 356.0                    # abscisa (m) hasta donde vale el trazado del IGAC
PATIO = [(5202.6, 2150.6), (5199.6, 2143.2), (5196.4, 2136.0), (5193.8, 2128.6), (5192.6, 2121.4), (5192.4, 2116.6)]   # de la foto aérea
CASAS = (24442,)                 # construcciones del IGAC que se levantan
RADIO = 330.0


def largo(P): return sum(math.dist(P[i], P[i + 1]) for i in range(len(P) - 1))


def remuestra(P, paso):
    out = [P[0]]; acc = 0.0
    for i in range(len(P) - 1):
        a, b = P[i], P[i + 1]; l = math.dist(a, b)
        while acc + l >= paso:
            t = (paso - acc) / l; a = (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); out.append(a); l = math.dist(a, b); acc = 0.0
        acc += l
    if math.dist(out[-1], P[-1]) > .5: out.append(P[-1])
    return out


def cercano(p, Q):
    best = (1e9, None)
    for i in range(len(Q) - 1):
        a, b = Q[i], Q[i + 1]; sx, sy = b[0] - a[0], b[1] - a[1]; l2 = sx * sx + sy * sy or 1
        t = max(0, min(1, ((p[0] - a[0]) * sx + (p[1] - a[1]) * sy) / l2)); c = (a[0] + sx * t, a[1] + sy * t); d = math.dist(p, c)
        if d < best[0]: best = (d, c)
    return best


def dp(P, tol):
    """Douglas-Peucker"""
    if len(P) < 3: return P
    a, b = P[0], P[-1]; sx, sy = b[0] - a[0], b[1] - a[1]; l = math.hypot(sx, sy) or 1; im, dm = 0, 0
    for i in range(1, len(P) - 1):
        d = abs((P[i][0] - a[0]) * sy - (P[i][1] - a[1]) * sx) / l
        if d > dm: im, dm = i, d
    if dm <= tol: return [a, b]
    return dp(P[:im + 1], tol)[:-1] + dp(P[im:], tol)


def area(Q): return sum(Q[i][0] * Q[(i + 1) % len(Q)][1] - Q[(i + 1) % len(Q)][0] * Q[i][1] for i in range(len(Q))) / 2


def capa(car, n):
    d = json.load(open(os.path.join(car, 'capa%d.json' % n)))
    return d['features'] if isinstance(d, dict) else d


def main():
    car, zona = sys.argv[1], sys.argv[2]
    # ── la subida ──
    E = {}
    for q in capa(car, 9):
        i = q['attributes']['OBJECTID']
        if i in BORDES: E[i] = [XY(p[0], p[1]) for p in q['geometry']['paths'][0]]
    A, B = E[BORDES[0]], E[BORDES[1]]
    if math.dist(A[0], B[0]) > math.dist(A[0], B[-1]): B = B[::-1]
    C, Wd = [], []
    for p in remuestra(A, 2):
        d, c = cercano(p, B)
        if d < 9: C.append(((p[0] + c[0]) / 2, (p[1] + c[1]) / 2)); Wd.append(d)
    Wd.sort(); ancho = Wd[len(Wd) // 2]
    # hasta CORTE por el IGAC, y de ahí al patio
    eje, s = [C[0]], 0.0
    for i in range(1, len(C)):
        s += math.dist(C[i - 1], C[i])
        if s > CORTE: break
        eje.append(C[i])
    eje = remuestra(eje + PATIO, 4)
    print('subida: %d puntos del IGAC, ancho mediano %.1f m (de %.1f a %.1f); eje final de %.0f m con %d puntos' % (len(C), ancho, Wd[0], Wd[-1], largo(eje), len(eje)))
    # ── montes ──
    Z = json.load(open(zona))['elements']; bosque = []; mirador = None
    for e in Z:
        t = e.get('tags', {})
        if e['type'] == 'node' and t.get('tourism') == 'viewpoint': mirador = [round(v, 1) for v in XY(e['lon'], e['lat'])]
        if e['type'] != 'way' or t.get('natural') != 'wood': continue
        G = [XY(g['lon'], g['lat']) for g in e['geometry']]
        if min(math.dist(p, CIMA) for p in G) > RADIO: continue
        if math.dist(G[0], G[-1]) < .5: G = G[:-1]
        k = max(range(len(G)), key=lambda i: math.dist(G[i], G[0]))     # anillo cerrado: se simplifica en dos mitades
        Q = dp(G[:k + 1], 1.5)[:-1] + dp(G[k:] + [G[0]], 1.5)[:-1]
        if area(Q) < 0: Q.reverse()
        bosque.append([[round(p[0], 1), round(p[1], 1)] for p in Q])
    print('montes:', [len(b) for b in bosque], 'mirador de OSM', mirador)
    # ── casas sueltas ──
    casas = []
    for q in capa(car, 13):
        if q['attributes']['OBJECTID'] not in CASAS: continue
        R = q['geometry']['rings'][0]; Q = [XY(p[0], p[1]) for p in R]
        if math.dist(Q[0], Q[-1]) < .3: Q = Q[:-1]
        if area(Q) < 0: Q.reverse()
        casas.append([[round(p[0], 2), round(p[1], 2)] for p in Q])
    print('casas:', len(casas))
    sal = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'cancelesdata.js')
    with open(sal, 'w', encoding='utf-8') as f:
        f.write('/* Datos del cerro Canceles (Pereira). Los escribe tools/canceles.py: no editar a mano.\n')
        f.write('   eje: subida al mirador (línea media de los bordes de vía del IGAC 1:1.000 y, al final, la foto aérea) · ancho: el medido entre bordes ·\n')
        f.write('   bosque: montes de OpenStreetMap · casas: construcciones sueltas del IGAC · mirador: el punto de OpenStreetMap. */\n')
        f.write('export const CAND = {\n')
        f.write('  eje: %s,\n' % json.dumps([[round(p[0], 1), round(p[1], 1)] for p in eje], separators=(',', ':')))
        f.write('  ancho: %.1f,\n' % ancho)
        f.write('  mirador: %s,\n' % json.dumps(mirador))
        f.write('  bosque: %s,\n' % json.dumps(bosque, separators=(',', ':')))
        f.write('  casas: %s,\n' % json.dumps(casas, separators=(',', ':')))
        f.write('};\n')
    print('escrito', sal, os.path.getsize(sal), 'bytes')


if __name__ == '__main__':
    main()
