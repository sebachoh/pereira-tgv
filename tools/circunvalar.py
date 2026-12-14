"""Avenida Circunvalar (Pereira) a partir de OpenStreetMap (© colaboradores, ODbL).

Descarga (Overpass, https://overpass-api.de/api/interpreter), con lo que cae en el rectángulo del corredor:

    [out:json][timeout:90];
    ( node[~"."~"."](4.8050,-75.6915,4.8098,-75.6775); way(4.8050,-75.6915,4.8098,-75.6775); relation["building"](4.8050,-75.6915,4.8098,-75.6775); );
    out geom;

(los nudos con alguna etiqueta —árboles, cebras, paraderos, bolardos…— y las vías y edificios del rectángulo; el conversor solo usa los nudos)

    python3 tools/circunvalar.py descarga.json   →  src/gfx/circunvalardata.js

Se guarda, en metros del mapa del juego (x al este, y al norte) y con un decimal, lo que hay a menos de 22 m del eje de la avenida:
los árboles con su especie (reducida a las siluetas de gfx/arboles.js), los pasos de cebra de la avenida (1: con semáforo, 2: sobre
resalto) y los de las bocacalles, los paraderos (1: con caseta), los bolardos, las canecas, las bancas y los aparcabicis.
También el eje: los tramos «Avenida Circunvalar» encadenados por sus nudos, de la calle 14 hacia el oriente (el juego trae la vía
simplificada, con las curvas en quiebros).
"""
import sys, os, json, math
KX, KY, LAT0, LON0, X0, Y0 = 110923.05495029295, 110574, 4.84, -75.66, 6720, 6360   # la proyección de PMETA (world.js)
# el eje de referencia, de la calle 14 a la clínica Comfamiliar (los vértices gruesos de la vía)
REF = [(3327, 2907), (3416, 2882), (3508, 2866), (3603, 2863), (3696, 2859), (3714, 2854), (3737, 2841), (3798, 2789), (3877, 2724), (3916, 2690), (3927, 2684), (4036, 2670),
       (4128, 2661), (4204, 2652), (4273, 2649), (4295, 2671), (4335, 2717), (4363, 2755), (4391, 2790), (4405, 2810), (4443, 2843), (4530, 2842), (4608, 2840), (4687, 2833)]
# siluetas: 0 ficus · 1 mango · 2 samán · 3 guayacán amarillo · 4 guayacán rosado · 5 almendro · 6 palma real · 7 palma plumosa · 8 arbusto
ESPECIES = [(2, ('samanea', 'saman', 'enterolobium', 'caesalpinia', 'acacia', 'gualanday', 'jacaranda', 'ebano', 'ébano', 'pimiento', 'schinus', 'delonix', 'albizia', 'leucaena', 'pithecellobium')),
            (3, ('chrysanth', 'guayacan amarillo', 'guayacán amarillo', 'tecoma', 'cassia', 'senna')),
            (4, ('rosea', 'lagerstroemia', 'bauhinia', 'guayacan rosado', 'guayacán rosado', 'spathodea', 'tulipan', 'erythrina')),
            (5, ('terminalia', 'almendro')),
            (6, ('roystonea', 'archontophoenix', 'adonidia', 'washingtonia', 'palma real', 'veitchia')),
            (7, ('syagrus', 'dypsis', 'phoenix', 'caryota', 'palma', 'cocos', 'areca')),
            (8, ('yucca', 'dracaena', 'brunfelsia', 'thuja', 'cupressus', 'eugenia', 'duranta', 'ixora', 'hibiscus', 'habano', 'croton', 'schefflera')),
            (1, ('mangifera', 'mango', 'fraxinus', 'urapan', 'urapán', 'grevillea', 'roble', 'quercus', 'persea', 'aguacate', 'psidium', 'guayabo', 'citrus', 'syzygium', 'pomarroso'))]

def xy(e): return ((e['lon'] - LON0) * KX + X0, (e['lat'] - LAT0) * KY + Y0)
def aleje(x, y):
    """distancia al eje, abscisa y desvío (positivo a la izquierda según se avanza)"""
    bd, bs, bo, acc = 1e9, 0, 0, 0
    for a, b in zip(REF, REF[1:]):
        sx, sy = b[0] - a[0], b[1] - a[1]; l = math.hypot(sx, sy); t = max(0, min(1, ((x - a[0]) * sx + (y - a[1]) * sy) / (l * l)))
        dx, dy = x - a[0] - sx * t, y - a[1] - sy * t; d = math.hypot(dx, dy)
        if d < bd: bd, bs, bo = d, acc + l * t, (sx * dy - sy * dx) / l
        acc += l
    return bd, bs, bo
def especie(t):
    s = ' '.join(str(t.get(k, '')) for k in ('species', 'species:es', 'genus', 'taxon', 'name', 'species:en')).lower()
    if not s.strip(): return -1
    for k, claves in ESPECIES:
        if any(c in s for c in claves): return k
    return 0
def r1(v): return round(v * 10) / 10
def fila(L): return '[' + ', '.join('[' + ', '.join(str(int(v)) if float(v).is_integer() else str(v) for v in q) + ']' for q in L) + ']'

def main():
    if len(sys.argv) < 2: sys.exit('uso: python3 tools/circunvalar.py descarga.json')
    E = json.load(open(sys.argv[1], encoding='utf-8'))['elements']
    arb, ceb, boc, par, bol, can, ban, bic = [], [], [], [], [], [], [], []
    for e in E:
        if e.get('type') != 'node' or 'tags' not in e: continue
        t = e['tags']; x, y = xy(e); d, s, o = aleje(x, y)
        if d > 22: continue
        p = [r1(x), r1(y)]
        if t.get('natural') == 'tree': arb.append((s, p + [especie(t)]))
        elif t.get('highway') == 'crossing':
            if abs(o) < 2.6 and 4 < s < 1440: ceb.append((s, p + [2 if t.get('traffic_calming') else 1 if t.get('crossing') == 'traffic_signals' else 0]))
            elif abs(o) >= 2.6: boc.append((s, p))
        elif t.get('highway') == 'bus_stop': par.append((s, p + [1 if t.get('shelter') == 'yes' else 0]))
        elif t.get('barrier') == 'bollard': bol.append((s, p))
        elif t.get('amenity') == 'waste_basket': can.append((s, p))
        elif t.get('amenity') == 'bench': ban.append((s, p))
        elif t.get('amenity') == 'bicycle_parking': bic.append((s, p))
    # el eje: los tramos con ese nombre, encadenados de nudo en nudo desde el más cercano al arranque
    V = {}
    for e in E:
        if e.get('type') == 'way' and e.get('tags', {}).get('name') == 'Avenida Circunvalar' and 'geometry' in e and 'highway' in e['tags']:
            g = [xy(q) for q in e['geometry']]
            if max(aleje(x, y)[0] for x, y in g) < 14: V[e['nodes'][0]] = (e['nodes'][-1], g)
    ini = min(V, key=lambda k: math.hypot(V[k][1][0][0] - REF[0][0], V[k][1][0][1] - REF[0][1])); eje = [V[ini][1][0]]; k = ini; vistos = set()
    while k in V and k not in vistos:
        vistos.add(k); fin, g = V[k]
        for q in g[1:]:
            if math.hypot(q[0] - eje[-1][0], q[1] - eje[-1][1]) > .4: eje.append(q)
        k = fin
    orden = lambda L: [q for _, q in sorted(L, key=lambda v: v[0])]
    out = ['/* Avenida Circunvalar: lo que OpenStreetMap (© colaboradores, ODbL) tiene a menos de 22 m de su eje. Lo escribe tools/circunvalar.py: no se edita a mano.',
           '   Metros del mapa del juego. ARBOLES: [x, y, silueta] (-1 sin especie, 0 ficus, 1 mango, 2 samán, 3 guayacán amarillo, 4 rosado, 5 almendro, 6 palma real,',
           '   7 palma plumosa, 8 arbusto) · CEBRAS: [x, y, clase] sobre la avenida (0 cebra, 1 con semáforo, 2 sobre resalto) · BOCAS: cebras de las bocacalles ·',
           '   PARADEROS: [x, y, caseta] · BOLARDOS, CANECAS, BANCAS y APARCABICIS: [x, y]. */']
    out.append('/* EJE: [x, y] de la calle 14 hacia el oriente (sentido único) */')
    out.append('export const EJE = ' + fila([[r1(x), r1(y)] for x, y in eje]) + ';')
    for k, L in (('ARBOLES', arb), ('CEBRAS', ceb), ('BOCAS', boc), ('PARADEROS', par), ('BOLARDOS', bol), ('CANECAS', can), ('BANCAS', ban), ('APARCABICIS', bic)):
        out.append('export const ' + k + ' = ' + fila(orden(L)) + ';')
    dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'circunvalardata.js')
    open(dst, 'w', encoding='utf-8').write('\n'.join(out) + '\n')
    print('eje', len(eje), 'puntos,', round(sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(eje, eje[1:]))), 'm ·', 'árboles', len(arb), '· cebras', len(ceb), '· bocas', len(boc), '· paraderos', len(par), '· bolardos', len(bol), '· canecas', len(can), '· bancas', len(ban), '· aparcabicis', len(bic))
    import collections; print(sorted(collections.Counter(q[2] for _, q in arb).items()))

if __name__ == '__main__': main()
