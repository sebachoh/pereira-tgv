#!/usr/bin/env python3
"""Árboles de OpenStreetMap, uno por uno, con su especie, su altura y el ancho de su copa → src/gfx/arbolesdata.js

    python3 tools/arboles.py [caché.json]

En Pereira muchos árboles del mapa salen del inventario del espacio público y traen nombre científico, altura y diámetro de copa.
Aquí cada nombre se lleva a uno de los modelos de src/gfx/arboles.js; lo que no trae especie queda en blanco (código 0) y la decide
src/gfx/especies.js según el sitio y la altitud. Datos © colaboradores de OpenStreetMap (ODbL).
"""
import json, math, os, re, subprocess, sys, time, collections
import xml.etree.ElementTree as ET

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = sys.argv[1] if len(sys.argv) > 1 else '/tmp/arboles-osm.json'
X0, Y0, LAT0, LON0, KX, KY = -6720, -6360, 4.84, -75.66, 110923.05495029295, 110574
ANCHO, ALTO = 922 * 30, 1150 * 30
loc = lambda lon, lat: ((lon - LON0) * KX - X0, (lat - LAT0) * KY - Y0)

# modelo ← nombres (sin tildes, en minúscula). El orden manda: gana el primero que aparece en el nombre.
MODELOS = [
    ('acacia', ['caesalpinia pluviosa', 'cenostigma', 'peltophorum', 'acacia amarilla', 'libidibia', 'ebano', 'geoffroea', 'acacia decurrens', 'pithecellobium', 'delonix', 'azadirachta']),
    ('casco', ['bauhinia', 'casco de']),
    ('plumosa', ['syagrus', 'yatay', 'palma zancona', 'aiphanes', 'cocos', 'palma reina']),
    ('quency', ['archontophoenix', 'ptychosperma', 'palma quency']),
    ('real', ['roystonea', 'palma cubana']),
    ('manila', ['adonidia', 'palma manila']),
    ('robelini', ['phoenix roebelenii', 'robelini']),
    ('areca', ['dypsis', 'caryota', 'chamaedorea', 'areca']),
    ('abanico', ['washingtonia', 'livistona']),
    ('yuca', ['yucca', 'dracaena', 'pandanus', 'cordyline']),
    ('urapan', ['fraxinus', 'gmelina', 'liquidambar', 'populus', 'cedrela', 'roble australiano', 'melia']),
    ('guayacan', ['handroanthus', 'tabebuia chrys', 'guayacan amarillo']),
    ('rosado', ['tabebuia rosea', 'guayacan rosado']),
    ('tulipan', ['spathodea', 'tulipan africano']),
    ('arrayan', ['lafoensia', 'lafoencia', 'arrayan', 'guayacan de manizales', 'magnolia', 'ligustrum', 'sambucus']),
    ('reina', ['lagerstroemia', 'brazo de reina', 'calistemo', 'tibouchina']),
    ('gualanday', ['jacaranda', 'gualanday', 'falso pimiento', 'schinus']),
    ('tambor', ['schizolobium']),
    ('saman', ['samanea', 'pseudosamanea', 'enterolobium', 'hymenaea', 'inga ', 'zygia', 'guamo', 'saman']),
    ('mango', ['mangifera', 'persea', 'mammea', 'habano', 'aguacate']),
    ('almendro', ['terminalia', 'psidium', 'carica']),
    ('ficus', ['ficus', 'licania', 'syzygium', 'schefflera', 'eugenia', 'pomarroso', 'oiti', 'pachira', 'cojoba', 'colubrina', 'malpighia', 'phyllanthus']),
    ('araucaria', ['araucaria']),
    ('vela', ['cupressus sempervirens', 'pino vela']),
    ('pino', ['cupressus', 'thuja', 'pinus', 'callitropsis', 'cryptomeria', 'cipres', 'pino libro']),
    ('nogal', ['cordia alliodora', 'brownea']),
    ('matorral', ['tabernaemontana', 'brunfelsia', 'codiaeum', 'hibiscus', 'san joaquin', 'calliandra', 'plumeria', 'jatropha', 'bougainvillea', 'megaskepasma', 'abutilon', 'evonimo', 'euonymus', 'arbusto']),
    ('duranta', ['duranta']),
]
CODIGOS = [''] + [m for m, _ in MODELOS]
FUERA = ['faltante', 'muerto', 'muerta', 'talado', 'bunganvil', 'buganvil', 'lirio', 'iresine', 'origen de especie: eurasia', 'margarita', 'liriope', 'chlorophytum', 'cereus', 'jardin)', 'tocon']   # hoyos vacíos, árboles secos y matas de jardín que el mapa apunta como árbol
TOPE = {'casco': 14, 'acacia': 17, 'almendro': 12, 'guayacan': 14, 'rosado': 18, 'mango': 14, 'ficus': 14, 'matorral': 3.2, 'duranta': 2, 'vela': 14, 'pino': 14, 'yuca': 8, 'areca': 9, 'real': 22, 'plumosa': 24, 'urapan': 24, 'tulipan': 18, 'tambor': 30, 'saman': 18}


def llano(s):
    return ''.join({'á': 'a', 'é': 'e', 'í': 'i', 'ó': 'o', 'ú': 'u', 'ü': 'u', 'ñ': 'n'}.get(c, c) for c in s.lower())


def baja():
    """Los árboles, por la API de OpenStreetMap: cuadros de 0,01° donde el juego tiene mapa con árboles."""
    T = {(lo, la) for lo in range(-7572, -7565) for la in range(479, 485)} | {(lo, la) for lo in (-7565, -7564, -7563) for la in (482, 483, 484, 485, 486, 487)} | {(lo, la) for lo in (-7552, -7551, -7550, -7549) for la in range(502, 508)}
    out, tmp = {}, CACHE + '.xml'

    def cuadro(a, b, c, d, n=0):
        url = f'https://api.openstreetmap.org/api/0.6/map?bbox={a:.4f},{b:.4f},{c:.4f},{d:.4f}'
        for _ in range(3):
            r = subprocess.run(['curl', '-sS', '-m', '120', '--compressed', '-A', 'pereira-map-tools', '-o', tmp, '-w', '%{http_code}', url], capture_output=True, text=True).stdout
            if r in ('200', '400'): break
            time.sleep(10)
        if r == '400' and n < 3:   # demasiados nodos: en cuatro
            e, f = (a + c) / 2, (b + d) / 2
            for q in ((a, b, e, f), (e, b, c, f), (a, f, e, d), (e, f, c, d)): cuadro(*q, n + 1)
            return
        if r != '200': print('sin datos', a, b, r); return
        for el in ET.parse(tmp).getroot().iter('node'):
            t = {x.get('k'): x.get('v') for x in el.findall('tag')}
            if t.get('natural') == 'tree': out[el.get('id')] = [float(el.get('lon')), float(el.get('lat')), t]
    for lo, la in sorted(T): cuadro(lo / 100, la / 100, lo / 100 + .01, la / 100 + .01); time.sleep(1)
    json.dump(out, open(CACHE, 'w')); return out


def num(s):
    try: return float(re.sub('[^0-9.]', '', s.replace(',', '.')))
    except ValueError: return 0


def main():
    A = json.load(open(CACHE)) if os.path.exists(CACHE) else baja()
    F, visto, cuenta, raros = [], {}, collections.Counter(), collections.Counter()
    for lon, lat, t in A.values():
        if lat is None: continue   # hileras: van en el mapa como trazo, no como árbol
        x, y = loc(lon, lat)
        if not (10 < x < ANCHO - 10 and 10 < y < ALTO - 10): continue
        nombre = llano(' '.join(t.get(k, '') for k in ('species', 'species:es', 'genus', 'taxon', 'name', 'name:es', 'description')))
        if any(f in nombre for f in FUERA): cuenta['(fuera)'] += 1; continue
        esp = next((m for m, L in MODELOS if any(n in nombre for n in L)), '')
        if not esp and t.get('leaf_type') == 'needleleaved': esp = 'pino'
        if not esp and nombre.strip(): raros[nombre.strip()[:60]] += 1
        h, c = min(num(t.get('height', '')), TOPE.get(esp, 22)), min(num(t.get('diameter_crown', '')), 26)
        if h and h < 1.2: h = 0
        k = (round(x * 2), round(y * 2))
        if any((k[0] + i, k[1] + j) in visto for i in (-1, 0, 1) for j in (-1, 0, 1)): cuenta['(repetidos)'] += 1; continue
        visto[k] = 1; cuenta[esp or '(sin especie)'] += 1
        F.append((k[0], k[1], CODIGOS.index(esp), round(h * 10), round(c * 10)))
    F.sort(key=lambda f: (f[1] // 480, f[0] // 480, f[1], f[0]))
    s = ','.join(str(v) for f in F for v in f)
    open(os.path.join(RAIZ, 'src/gfx/arbolesdata.js'), 'w').write(
        '/* Árboles de OpenStreetMap (© colaboradores, ODbL), muchos con la especie, la altura y la copa del inventario del espacio público de Pereira.\n'
        '   Lo escribe tools/arboles.py. De a cinco números: x · 2, y · 2, especie (índice de ESPECIE; 0, sin dato), altura · 10 y copa · 10 (0, sin dato). */\n'
        f'export const ESPECIE = {json.dumps(CODIGOS)};\nexport const ARBOLES = [{s}];\n')
    print(len(F), 'árboles', cuenta.most_common()); print('sin modelo:', raros.most_common(40))


if __name__ == '__main__': main()
