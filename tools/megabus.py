"""Estaciones de Megabús de Pereira a partir de la descarga de Overpass (edificios `building=transportation` de la red CO:MEGABUS).
De cada planta se guarda el rectángulo mínimo que la envuelve: nombre, centro, eje largo, largo y ancho.

    python3 tools/megabus.py descarga.json   →  src/gfx/megabusdata.js
"""
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mapa
W = mapa.load(base_only=True); M = W['M']
def loc(lon, lat): return ((lon - M['lon0']) * M['kx'] - M['x0'], (lat - M['lat0']) * M['ky'] - M['y0'])
RIV = [p for cls, hw, fl, ni, pts in W['roads'] if cls == 3 and max(q[1] for q in pts) <= 4470 and min(q[0] for q in pts) < 7100 for p in pts]
def south(x, y):
    near = [p[1] for p in RIV if abs(p[0] - x) < 90] or [min(RIV, key=lambda p: abs(p[0] - x))[1]]
    return y < min(near) - 5
def caja(P):
    best = None
    for k in range(len(P)):
        ax, ay = P[k]; bx, by = P[(k + 1) % len(P)]; l = math.hypot(bx - ax, by - ay)
        if l < .5: continue
        ux, uy = (bx - ax) / l, (by - ay) / l; us = [p[0] * ux + p[1] * uy for p in P]; vs = [-p[0] * uy + p[1] * ux for p in P]
        a = (max(us) - min(us)) * (max(vs) - min(vs))
        if best is None or a < best[0]: best = (a, ux, uy, min(us), max(us), min(vs), max(vs))
    a, ux, uy, u0, u1, v0, v1 = best; L, Wd = u1 - u0, v1 - v0; cu, cv = (u0 + u1) / 2, (v0 + v1) / 2; cx, cy = cu * ux - cv * uy, cu * uy + cv * ux
    if Wd > L: ux, uy, L, Wd = -uy, ux, Wd, L
    return cx, cy, ux, uy, L, Wd
out = []
for e in json.load(open(sys.argv[1]))['elements']:
    t = e.get('tags', {})
    if t.get('building') != 'transportation' or 'MEGABUS' not in t.get('network', '').upper().replace('Ú', 'U'): continue
    rings = [e['geometry']] if e['type'] == 'way' and e.get('geometry') else [m['geometry'] for m in e.get('members', []) if m.get('role') == 'outer' and m.get('geometry')]
    P = [loc(g['lon'], g['lat']) for r in rings for g in r]
    if len(P) < 3: continue
    cx, cy, ux, uy, L, Wd = caja(P)
    if not (0 < cx < 7000 and 0 < cy < 4400 and south(cx, cy)) or L < 10: continue
    out.append([t.get('name', ''), round(cx, 1), round(cy, 1), round(ux, 4), round(uy, 4), round(L, 1), round(Wd, 1)])
out.sort(key=lambda s: s[0])
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'megabusdata.js')
open(p, 'w').write('/* Estaciones de Megabús de Pereira según OpenStreetMap (© colaboradores, ODbL): nombre, centro x, y, eje largo, largo y ancho en metros. */\nexport const MEGABUS = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
for s in out: print(s)
print(len(out), 'estaciones')
