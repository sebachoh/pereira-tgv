"""Campus de la Universidad Tecnológica de Pereira a partir de OpenStreetMap (© colaboradores, ODbL).

Descarga (Overpass, https://overpass-api.de/api/interpreter), con todo lo que cae en el rectángulo del campus:

    [out:json][timeout:90];
    ( way["building"](4.7855,-75.6965,4.8015,-75.6825); way["highway"](4.7855,-75.6965,4.8015,-75.6825);
      way["leisure"](4.7855,-75.6965,4.8015,-75.6825);  way["amenity"](4.7855,-75.6965,4.8015,-75.6825);
      way["natural"](4.7855,-75.6965,4.8015,-75.6825);  way["barrier"](4.7855,-75.6965,4.8015,-75.6825);
      way["man_made"](4.7855,-75.6965,4.8015,-75.6825); way["landuse"](4.7855,-75.6965,4.8015,-75.6825);
      relation["amenity"="university"](4.7855,-75.6965,4.8015,-75.6825); relation["building"](4.7855,-75.6965,4.8015,-75.6825);
      node["name"](4.7855,-75.6965,4.8015,-75.6825); );
    out geom;

    python3 tools/utp.py descarga.json   →  src/gfx/utpdata.js

Se guarda, en metros del mapa del juego (x al este, y al norte) y con un decimal: el lindero, los edificios (con su número de OSM, que es
la clave de la tabla de gfx/utp.js), calles de servicio, senderos y escaleras, canchas, parqueaderos, jardines, piscinas, el lago, las
cercas y los puntos con nombre. Los edificios de fuera del lindero no entran, salvo los de FUERA (el coliseo vecino).
"""
import sys, os, json, math
KX, KY, LAT0, LON0, X0, Y0 = 110923.05495029295, 110574, 4.84, -75.66, 6720, 6360   # la proyección de PMETA (world.js)
FUERA = {159259112}                      # Coliseo ITS: fuera del lindero, pero pegado a él
MARGEN = 14                              # metros fuera del lindero hasta donde se toman senderos y cercas
def xy(g): return ((g['lon'] - LON0) * KX + X0, (g['lat'] - LAT0) * KY + Y0)
def geom(e): return [xy(g) for g in e.get('geometry', [])]
def area2(P): return sum(P[i][0] * P[(i + 1) % len(P)][1] - P[(i + 1) % len(P)][0] * P[i][1] for i in range(len(P)))
def cen(P): return (sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P))
def dentro(p, P):
    c = False
    for i in range(len(P)):
        a, b = P[i], P[(i + 1) % len(P)]
        if (a[1] > p[1]) != (b[1] > p[1]) and p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]: c = not c
    return c
def dseg(p, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]; t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy or 1)))
    return math.hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1])
def cadena(segs):
    """une los tramos de un multipolígono en un anillo"""
    segs = [s[:] for s in segs]; ring = segs.pop(0)
    while segs:
        for i, s in enumerate(segs):
            if math.hypot(s[0][0] - ring[-1][0], s[0][1] - ring[-1][1]) < .5: ring += s[1:]; segs.pop(i); break
            if math.hypot(s[-1][0] - ring[-1][0], s[-1][1] - ring[-1][1]) < .5: ring += s[::-1][1:]; segs.pop(i); break
        else: break
    return ring
def anillo(P, ccw=True):
    """sin el punto repetido del cierre, sin puntos pegados y en el sentido pedido"""
    Q = []
    for p in P:
        if not Q or math.hypot(p[0] - Q[-1][0], p[1] - Q[-1][1]) > .05: Q.append(p)
    if len(Q) > 1 and math.hypot(Q[0][0] - Q[-1][0], Q[0][1] - Q[-1][1]) < .05: Q.pop()
    if (area2(Q) > 0) != ccw: Q.reverse()
    return [[round(p[0], 1), round(p[1], 1)] for p in Q]
def linea(P): return [[round(p[0], 1), round(p[1], 1)] for p in P]

els = json.load(open(sys.argv[1]))['elements']
uni = [e for e in els if e['type'] == 'relation' and e.get('tags', {}).get('amenity') == 'university'][0]
RING = cadena([[xy(g) for g in m['geometry']] for m in uni['members'] if m.get('role') == 'outer' and m.get('geometry')])
def dring(p): return min(dseg(p, RING[i], RING[(i + 1) % len(RING)]) for i in range(len(RING)))
def cerca(P, m): return any(dentro(p, RING) or dring(p) < m for p in P)

huecos = {}                              # patios: los anillos interiores de las relaciones de edificio, por el camino exterior
for e in els:
    if e['type'] == 'relation' and 'building' in e.get('tags', {}):
        ext = [m for m in e['members'] if m.get('role') == 'outer']; inn = [m for m in e['members'] if m.get('role') == 'inner' and m.get('geometry')]
        if len(ext) == 1 and inn: huecos[ext[0]['ref']] = [anillo([xy(g) for g in m['geometry']], False) for m in inn]

out = dict(borde=anillo(RING), edif=[], vias=[], canchas=[], parq=[], jard=[], agua=[], pisc=[], teatro=[], tanq=[], cercas=[], pts=[])
VEH = {'service', 'residential', 'tertiary', 'unclassified', 'living_street', 'secondary'}; PIE = {'footway', 'pedestrian', 'path', 'cycleway', 'track'}
for e in els:
    t = e.get('tags', {})
    if e['type'] == 'node':
        if t.get('name'):
            p = xy(e)
            if dentro(p, RING) and not t.get('shop') == 'supermarket': out['pts'].append([t['name'], round(p[0], 1), round(p[1], 1), t.get('historic') or t.get('tourism') or t.get('amenity') or t.get('man_made') or t.get('studio') or ''])
        continue
    if e['type'] != 'way': continue
    P = geom(e)
    if len(P) < 2: continue
    cerr = math.hypot(P[0][0] - P[-1][0], P[0][1] - P[-1][1]) < .05 and len(P) > 3
    if 'building' in t and cerr:
        if dentro(cen(P[:-1]), RING) or e['id'] in FUERA:
            b = dict(id=e['id'], P=anillo(P))
            if t.get('building:levels'): b['n'] = int(float(t['building:levels']))
            nom = t.get('name') or t.get('addr:housename') or t.get('alt_name') or t.get('loc_name')
            if nom: b['nom'] = nom
            k = t.get('amenity') or t.get('leisure') or (t['building'] if t['building'] not in ('yes', 'university') else '')
            if k: b['k'] = k
            if e['id'] in huecos: b['H'] = huecos[e['id']]
            out['edif'].append(b)
        continue
    if 'highway' in t:
        h = t['highway']; k = 'v' if h in VEH else 'e' if h == 'steps' else 'f' if h in PIE else ''
        if k and cerca(P, MARGEN if k != 'v' else 0):
            v = dict(k=k, P=linea(P))
            if t.get('bridge') == 'yes': v['pte'] = 1
            if t.get('covered') == 'yes': v['cub'] = 1
            if t.get('name'): v['nom'] = t['name']
            if h in ('tertiary', 'residential', 'secondary', 'unclassified'): v['pub'] = 1      # calle pública: ya viene en el mapa del juego
            if h == 'pedestrian': v['w'] = 5
            if cerr and (h == 'pedestrian' or t.get('area') == 'yes'): v['area'] = 1
            out['vias'].append(v)
        continue
    if not cerca(P, 0 if cerr else MARGEN): continue
    if cerr:
        if t.get('leisure') == 'pitch': out['canchas'].append(dict(id=e['id'], d=t.get('sport', ''), s=t.get('surface', ''), P=anillo(P)))
        elif t.get('amenity') == 'parking': out['parq'].append(dict(id=e['id'], P=anillo(P)))
        elif t.get('leisure') == 'garden': out['jard'].append(dict(id=e['id'], P=anillo(P)))
        elif t.get('leisure') == 'swimming_pool': out['pisc'].append(dict(id=e['id'], P=anillo(P)))
        elif t.get('natural') == 'water': out['agua'].append(dict(id=e['id'], P=anillo(P)))
        elif t.get('amenity') == 'theatre' or t.get('leisure') == 'common': out['teatro'].append(dict(id=e['id'], P=anillo(P)))
        elif t.get('man_made') == 'storage_tank': out['tanq'].append(dict(id=e['id'], P=anillo(P)))
    if 'barrier' in t and t['barrier'] in ('fence', 'wall', 'hedge', 'retaining_wall'): out['cercas'].append(dict(k=t['barrier'][0], P=linea(P)))
out['edif'].sort(key=lambda b: -abs(area2(b['P'])))
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'utpdata.js')
txt = '/* Campus de la Universidad Tecnológica de Pereira según OpenStreetMap (© colaboradores, ODbL), en metros del mapa del juego.\n   Lo escribe tools/utp.py: no se edita a mano. */\nexport const UTP = {\n' + ',\n'.join('  %s: %s' % (k, json.dumps(v, ensure_ascii=False, separators=(',', ':'))) for k, v in out.items()) + '\n};\n'
open(p, 'w').write(txt)
print({k: len(v) for k, v in out.items()}, len(txt), 'bytes')
print('vias', {k: sum(1 for v in out['vias'] if v['k'] == k) for k in 'vfe'}, 'publicas', sum(1 for v in out['vias'] if v.get('pub')), 'puentes', [(v.get('nom'), len(v['P'])) for v in out['vias'] if v.get('pte')])
print('canchas', [(c['id'], c['d'], c['s'], round(abs(area2(c['P'])) / 2)) for c in out['canchas']])
