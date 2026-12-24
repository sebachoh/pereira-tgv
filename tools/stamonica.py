#!/usr/bin/env python3
"""Avenida Santa Mónica (calle 18 de Dosquebradas): escribe src/gfx/stamonicadata.js.

Uso: python3 -I tools/stamonica.py <carpeta con capa9.json y capa13.json> [--frentes]

Las capas salen de la cartografía 1:1.000 del IGAC (9 Limite_Via, 13 Construccion_P), consultadas en geojson de Esri (con cota) dentro de
-75.682087,4.822455,-75.676047,4.826525; cada archivo es la lista de elementos. El eje es la línea media del separador, seguida en la
foto aérea (el IGAC no lo dibuja). Donde el IGAC trae el borde de la vía se usa ese; donde no (casi todo el costado norte entre las
carreras 17 y 20, y el sur entre las 18 y la 21), los desvíos de TN y TS, medidos en la foto aérea. --frentes no escribe nada: lista, cada
2,5 m, a qué distancia queda la primera construcción de cada costado y su cota (con eso se armó la tabla de predios de stamonica.js)."""
import json, math, os, sys

KX, KY = 110923.05495029295, 110574
def xy(p): return (p[0] + 75.66) * KX + 6720, (p[1] - 4.84) * KY + 6360, p[2] if len(p) > 2 else 0
EJE = [[4299.6, 4829.9], [4513.9, 4695.2], [4554.9, 4673.4], [4573.5, 4667.6], [4682.5, 4666.9], [4695.5, 4664.0], [4709.0, 4658.2], [4905.2, 4462.0]]
PASO = 5
# sardineles por tramos (abscisa, desvío): mezcla del IGAC y la foto aérea
TN = [[0, 5.5], [30, 5.7], [76, 5.9], [83, 6.4], [95, 7.4], [245, 7.6], [300, 7.5], [388, 7.4], [403, 6.2], [430, 5.8], [455, 6.2], [464, 6.7], [483, 6.5], [545, 6.6], [557, 6.0], [650, 6.0], [670, 6.0], [683, 6.4], [700, 6.8], [727, 7.3]]
TS = [[0, 8.4], [18, 8.5], [78, 8.6], [94, 7.9], [131, 7.6], [175, 7.4], [248, 7.2], [257, 7.8], [280, 7.9], [295, 7.4], [299, 7.0], [311, 6.6], [322, 7.8], [430, 8.0], [460, 8.4], [545, 8.4], [556, 7.6], [650, 7.6], [668, 8.1], [728, 8.0]]
COTA = [[11, 1422.7], [90, 1423.2], [133, 1423.5], [163, 1424.0], [190, 1424.5], [257, 1426.4], [278, 1427.0], [295, 1427.4], [310, 1427.8], [433, 1430.6], [460, 1431.0], [480, 1431.4], [630, 1434.0], [666, 1435.0], [688, 1435.6], [707, 1435.8], [735, 1436.2]]

def suave(P, n=3):
    for _ in range(n):
        Q = [P[0]]
        for a, b in zip(P, P[1:]): Q += [[a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]]
        P = Q + [P[-1]]
    return P
def remuestra(P, paso):
    D = [0]
    for a, b in zip(P, P[1:]): D.append(D[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    R, k = [], 1
    for i in range(int(D[-1] // paso) + 1):
        s = i * paso
        while k < len(P) - 1 and D[k] < s: k += 1
        a, b = P[k - 1], P[k]; t = (s - D[k - 1]) / (D[k] - D[k - 1]); R.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    return R
A = remuestra(suave(EJE), PASO); N = len(A)
def tabla(T, s):
    if s <= T[0][0]: return T[0][1]
    for a, b in zip(T, T[1:]):
        if s <= b[0]: return a[1] + (b[1] - a[1]) * (s - a[0]) / (b[0] - a[0])
    return T[-1][1]
def suaviza(f, s, r=8): return sum(f(s + d) for d in range(-r, r + 1, 2)) / (r + 1)
def en(s):
    f = max(0, min(N - 1.001, s / PASO)); i = int(f); t = f - i; a, b = A[i], A[i + 1]; l = math.hypot(b[0] - a[0], b[1] - a[1])
    return a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / l, (b[1] - a[1]) / l
def corte(L, s, lado, lo, hi):
    """primer cruce de la perpendicular al eje en s con los segmentos L: (distancia, cota)"""
    x, y, tx, ty = en(s); nx, ny = -ty * lado, tx * lado; m = None
    for a, b in L:
        dx, dy = b[0] - a[0], b[1] - a[1]; den = nx * dy - ny * dx
        if abs(den) < 1e-9 or abs(tx * dx + ty * dy) < .8 * math.hypot(dx, dy) * (hi < 12): continue
        t = ((a[0] - x) * dy - (a[1] - y) * dx) / den; w = ((a[0] - x) * ny - (a[1] - y) * nx) / den
        if 0 <= w <= 1 and lo < t < hi and (m is None or t < m[0]): m = (t, a[2] + (b[2] - a[2]) * w)
    return m
def segmentos(ruta, clave):
    S = []
    for f in json.load(open(ruta)):
        for r in f['geometry'].get(clave, []):
            Q = [xy(p) for p in r]; S += list(zip(Q, Q[1:]))
    return S

def main():
    d = sys.argv[1]; via = segmentos(os.path.join(d, 'capa9.json'), 'paths')
    if '--frentes' in sys.argv:
        con = segmentos(os.path.join(d, 'capa13.json'), 'rings')
        for lado, nom in ((1, 'norte'), (-1, 'sur')):
            print(nom)
            for k in range(0, (N - 1) * 2):
                q = corte(con, k * 2.5, lado, 3, 45)
                if q: print('%6.1f  %5.1f  %.1f' % (k * 2.5, q[0], q[1]))
        return
    F, med = [], 0
    for i, p in enumerate(A):
        s = i * PASO; k = []
        for lado, T in ((-1, TS), (1, TN)):
            t = suaviza(lambda u: tabla(T, u), s, 4); q = corte(via, s, lado, 4.5, 9.5)
            if q and abs(q[0] - t) < .7: t = q[0]; med += 1
            k.append(lado * t)
        F.append('[%s]' % ','.join('%g' % v for v in (round(p[0], 2), round(p[1], 2), round(k[0], 2), round(k[1], 2), round(suaviza(lambda u: tabla(COTA, u), s), 2))))
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'stamonicadata.js')
    with open(out, 'w') as f:
        f.write('/* Avenida Santa Mónica (calle 18, Dosquebradas), en metros del mapa del juego.\n   Cada 5 m, de la avenida Simón Bolívar al oriente: [x, y, sardinel derecho (sur, −), sardinel izquierdo (norte, +), cota del IGAC].\n   El eje es la línea media del separador en la foto aérea; sardineles y cotas, de la cartografía 1:1.000 del IGAC (capa Limite_Via) donde\n   los dibuja y de la foto aérea donde no. Lo escribe tools/stamonica.py: no se edita a mano. */\nexport const STAMONICA = {\n  eje: [\n')
        for i in range(0, len(F), 6): f.write('    ' + ', '.join(F[i:i + 6]) + (',' if i + 6 < len(F) else ']') + '\n')
        f.write('};\n')
    print(len(F), 'puntos;', med, 'sardineles medidos en el IGAC de', 2 * len(F))
main()
