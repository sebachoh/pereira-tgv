"""Ejes de la avenida 30 de Agosto, de la calle 27 al occidente: escribe src/gfx/avenida30ejes.js.
   Entradas: bus.json (los dos carriles exclusivos del Megabús, vías «Megabus» de OpenStreetMap, encadenadas de occidente a oriente, en coordenadas
   del juego) y el límite occidental. Los anchos KS y KN (del centro del carril del Megabús al sardinel de fuera, en metros, por x) se leyeron a mano en
   Limite_Via de la cartografía 1:1.000 del IGAC y en la ortofoto de Esri enderezada a lo largo del carril.
   uso: python3 tools/avenida30oeste.py bus.json XW"""
import json, sys
B, XW = json.load(open(sys.argv[1])), float(sys.argv[2])
KS = [(560, 7.3), (610, 7.7), (735, 7.4), (760, 7.6), (1085, 7.7), (1118, 8.2), (1700, 8.2), (1760, 8.2), (1965, 7.8), (2060, 7.9), (2126, 8.35)]
KN = [(480, 7.4), (600, 7.6), (1085, 7.6), (1118, 8.5), (1700, 8.6), (1756, 8.8), (1770, 9.2), (1846, 9.2), (1860, 8.7), (2060, 8.4), (2126, 7.9)]
def corta(P):
    Q = []
    for a, b in zip(P, P[1:]):
        if b[0] <= XW: continue
        if a[0] < XW < b[0] and not Q: f = (XW - a[0]) / (b[0] - a[0]); Q.append((XW, a[1] + (b[1] - a[1]) * f))
        elif not Q: Q.append(a)
        Q.append(b)
    return Q
# al occidente de la calle 38 la línea del mapa va un metro al sur del carril: así lo dicen a la vez los dos sardineles y las estaciones
def corre(P):
    o = lambda x: max(0., min(1., (1115 - x) / 30))
    R = []
    for i, p in enumerate(P):
        a, b = P[max(0, i - 1)], P[min(len(P) - 1, i + 1)]; l = ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2) ** .5; R.append((p[0] - (b[1] - a[1]) / l * o(p[0]), p[1] + (b[0] - a[0]) / l * o(p[0])))
    return R
S = lambda P: '[' + ', '.join('[%.1f, %.1f]' % tuple(p) for p in P) + ']'
T = lambda P: '[' + ', '.join('[%g, %g]' % p for p in P) + ']'
open('src/gfx/avenida30ejes.js', 'w').write(f"""/* Avenida 30 de Agosto al occidente de la calle 27: los carriles exclusivos del Megabús (OpenStreetMap), de occidente a oriente, y la distancia de
   cada uno a su sardinel de fuera (IGAC 1:1.000 y ortofoto). Lo escribe tools/avenida30oeste.py. */
export const BUSS = {S(corre(corta(B['S'])))};
export const BUSN = {S(corre(corta(B['N'])))};
export const KS = {T(KS)};
export const KN = {T(KN)};
""")
