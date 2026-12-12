"""Barrio Milán (Dosquebradas) a partir de OpenStreetMap (© colaboradores, ODbL).

Descarga (Overpass, https://overpass-api.de/api/interpreter), con todo lo que cae en el rectángulo del barrio:

    [out:json][timeout:90];
    ( way["building"](4.8255,-75.6815,4.8325,-75.6685); way["highway"](4.8255,-75.6815,4.8325,-75.6685);
      way["leisure"](4.8255,-75.6815,4.8325,-75.6685);  way["amenity"](4.8255,-75.6815,4.8325,-75.6685);
      way["natural"](4.8255,-75.6815,4.8325,-75.6685);  way["barrier"](4.8255,-75.6815,4.8325,-75.6685);
      way["landuse"](4.8255,-75.6815,4.8325,-75.6685);  way["man_made"](4.8255,-75.6815,4.8325,-75.6685);
      relation["building"](4.8255,-75.6815,4.8325,-75.6685);
      relation["boundary"="administrative"]["admin_level"~"9|10"](4.8255,-75.6815,4.8325,-75.6685);
      node["name"](4.8255,-75.6815,4.8325,-75.6685); );
    out geom;

    python3 tools/milan.py descarga.json   →  src/gfx/milandata.js

Se guarda, en metros del mapa del juego (x al este, y al norte) y con un decimal: el lindero del barrio (la relación «Milan»), los
edificios de dentro (con su número de OSM, que es la clave de la tabla de gfx/milan.js) y los de EXTRA (los conjuntos del borde sur de la
avenida: Reservas de Milán, Coomnes, Terrazas de Milán), las calles de servicio y senderos de los conjuntos, canchas, piscinas,
parqueaderos y parques.
"""
import sys, os, json, math
KX, KY, LAT0, LON0, X0, Y0 = 110923.05495029295, 110574, 4.84, -75.66, 6720, 6360   # la proyección de PMETA (world.js)
BARRIO = 12644033                        # relación «Milan» (barrio, admin_level 9)
EXTRA = (4930, 4955, 5135, 5260)         # rectángulo de los conjuntos y la torre, por si el lindero los corta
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
def cadena(segs):
    segs = [s[:] for s in segs if s]; ring = segs.pop(0)
    while segs:
        for i, s in enumerate(segs):
            if math.hypot(s[0][0] - ring[-1][0], s[0][1] - ring[-1][1]) < .5: ring += s[1:]; segs.pop(i); break
            if math.hypot(s[-1][0] - ring[-1][0], s[-1][1] - ring[-1][1]) < .5: ring += s[::-1][1:]; segs.pop(i); break
        else: break
    return ring
def anillo(P, ccw=True):
    Q = []
    for p in P:
        if not Q or math.hypot(p[0] - Q[-1][0], p[1] - Q[-1][1]) > .05: Q.append(p)
    if len(Q) > 1 and math.hypot(Q[0][0] - Q[-1][0], Q[0][1] - Q[-1][1]) < .05: Q.pop()
    if (area2(Q) > 0) != ccw: Q.reverse()
    return [[round(p[0], 1), round(p[1], 1)] for p in Q]
def linea(P): return [[round(p[0], 1), round(p[1], 1)] for p in P]

els = json.load(open(sys.argv[1]))['elements']
rel = [e for e in els if e['type'] == 'relation' and e['id'] == BARRIO][0]
RING = cadena([[xy(g) for g in m['geometry']] for m in rel['members'] if m.get('role') == 'outer' and m.get('geometry')])
def en(p): return dentro(p, RING) or (EXTRA[0] <= p[0] <= EXTRA[2] and EXTRA[1] <= p[1] <= EXTRA[3])
huecos = {}
for e in els:
    if e['type'] == 'relation' and 'building' in e.get('tags', {}):
        ext = [m for m in e['members'] if m.get('role') == 'outer']; inn = [m for m in e['members'] if m.get('role') == 'inner' and m.get('geometry')]
        if len(ext) == 1 and inn: huecos[ext[0]['ref']] = [anillo([xy(g) for g in m['geometry']], False) for m in inn]

out = dict(borde=anillo(RING), edif=[], vias=[], canchas=[], pisc=[], parq=[], parques=[])
for e in els:
    t = e.get('tags', {})
    if e['type'] != 'way': continue
    P = geom(e)
    if len(P) < 2: continue
    cerr = math.hypot(P[0][0] - P[-1][0], P[0][1] - P[-1][1]) < .05 and len(P) > 3
    if 'building' in t and cerr:
        if en(cen(P[:-1])) and abs(area2(P)) > 8:
            b = dict(id=e['id'], P=anillo(P))
            if len(b['P']) < 3: continue
            if t.get('building:levels'): b['n'] = int(float(t['building:levels']))
            k = t.get('amenity') or t.get('shop') or t.get('leisure') or (t['building'] if t['building'] != 'yes' else '')
            if k: b['k'] = k
            if t.get('name'): b['nom'] = t['name']
            if e['id'] in huecos: b['H'] = huecos[e['id']]
            out['edif'].append(b)
        continue
    if 'highway' in t:
        h = t['highway']; k = 'v' if h == 'service' else 'f' if h in ('footway', 'pedestrian', 'path', 'steps') else ''
        if k and all(en(p) for p in P) and not (cerr and k == 'f'): out['vias'].append(dict(k=k, P=linea(P)))
        continue
    if not cerr or not en(cen(P[:-1])): continue
    if t.get('leisure') == 'pitch': out['canchas'].append(dict(id=e['id'], d=t.get('sport', ''), s=t.get('surface', ''), P=anillo(P)))
    elif t.get('leisure') == 'swimming_pool': out['pisc'].append(dict(id=e['id'], P=anillo(P)))
    elif t.get('amenity') == 'parking': out['parq'].append(dict(id=e['id'], P=anillo(P)))
    elif t.get('leisure') in ('park', 'garden', 'playground'): out['parques'].append(dict(id=e['id'], P=anillo(P)))
out['edif'].sort(key=lambda b: -abs(area2(b['P'])))
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'milandata.js')
txt = '/* Barrio Milán (Dosquebradas) según OpenStreetMap (© colaboradores, ODbL), en metros del mapa del juego.\n   Lo escribe tools/milan.py: no se edita a mano. */\nexport const MILAN = {\n' + ',\n'.join('  %s: %s' % (k, json.dumps(v, ensure_ascii=False, separators=(',', ':'))) for k, v in out.items()) + '\n};\n'
open(p, 'w').write(txt)
print({k: len(v) for k, v in out.items()}, len(txt), 'bytes')
bb = [min(p[0] for p in RING), min(p[1] for p in RING), max(p[0] for p in RING), max(p[1] for p in RING)]
print('lindero', [round(v) for v in bb], 'vias', {k: sum(1 for v in out['vias'] if v['k'] == k) for k in 'vf'})
print('con pisos', sum(1 for b in out['edif'] if 'n' in b), 'grandes', [(b['id'], round(cen(b['P'])[0]), round(cen(b['P'])[1]), round(abs(area2(b['P'])) / 2), b.get('n'), b.get('k', ''), b.get('nom', '')) for b in out['edif'][:44]])
print('canchas', [(c['id'], c['d'], c['s'], round(cen(c['P'])[0]), round(cen(c['P'])[1])) for c in out['canchas']], 'pisc', [(round(cen(c['P'])[0]), round(cen(c['P'])[1])) for c in out['pisc']], 'parq', [(c['id'], round(cen(c['P'])[0]), round(cen(c['P'])[1])) for c in out['parq']])
