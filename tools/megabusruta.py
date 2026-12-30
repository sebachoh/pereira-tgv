"""Ruta troncal 1 del Megabús por la 30 de Agosto (OpenStreetMap, relaciones 9525051 y 9586609) -> src/libre/rutabus.js
Uso: curl https://api.openstreetmap.org/api/0.6/relation/<id>/full.json -o r<id>.json (las dos) y python3 megabusruta.py <carpeta>
Se queda con el tramo que hoy tiene ciudad: de El Jardín al Parque Olaya, ida y vuelta (más al oriente el tren ocupa el corredor). Coordenadas del mapa, en metros."""
import json, math, os, sys
D = sys.argv[1]; R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
s = open(R + '/src/gfx/megabusdata.js').read(); ST = {e[0]: e[1:3] for e in json.loads(s[s.index('= [') + 2:s.rindex(';')])}
f = lambda n: ((n['lon'] + 75.66) * 110923.05495 + 6720, (n['lat'] - 4.84) * 110574 + 6360)
PAR = {9525051: ['El Jardín', 'Ucumarí', 'Consota', 'El Cafetero', 'Francisco Pereira CL 30', 'Centenario CL 27', 'Condina'],
       9586609: ['Parque Olaya', 'Centenario CL 27', 'Francisco Pereira CL 30', 'El Cafetero', 'Consota', 'Ucumarí', 'El Jardín']}
out = []
for r in PAR:
    d = json.load(open(f'{D}/r{r}.json'))['elements']; N = {e['id']: f(e) for e in d if e['type'] == 'node'}; W = {e['id']: e for e in d if e['type'] == 'way'}
    rel = [e for e in d if e['id'] == r and e['type'] == 'relation'][0]
    ways = [list(W[m['ref']]['nodes']) for m in rel['members'] if m['type'] == 'way' and not m['role'].startswith('platform') and 'highway' in W.get(m['ref'], {}).get('tags', {})]
    L = []
    for k, w in enumerate(ways):
        if not L:
            if w[0] in (ways[1][0], ways[1][-1]): w.reverse()
            L += w; continue
        if w[0] != L[-1] and (w[-1] == L[-1] or math.dist(N[L[-1]], N[w[-1]]) < math.dist(N[L[-1]], N[w[0]])): w.reverse()
        L += w[1:] if w[0] == L[-1] else w
    P = [N[i] for i in L]; S = [0]
    for a, b in zip(P, P[1:]): S.append(S[-1] + math.dist(a, b))
    def cerca(c): return min((math.dist(c, tuple(P[k][q] + (P[k + 1][q] - P[k][q]) * t / 20 for q in (0, 1))), S[k] + (S[k + 1] - S[k]) * t / 20) for k in range(len(P) - 1) for t in range(21))[1]
    ps = [(n, cerca(ST[n])) for n in PAR[r]]; a, b = ps[0][1] - 25, ps[-1][1] + 25
    def en(q):
        for k in range(len(S) - 1):
            if S[k + 1] >= q and S[k + 1] > S[k]: t = (q - S[k]) / (S[k + 1] - S[k]); return [P[k][0] + (P[k + 1][0] - P[k][0]) * t, P[k][1] + (P[k + 1][1] - P[k][1]) * t]
    pts = [en(a)] + [list(P[k]) for k in range(len(P)) if a + .5 < S[k] < b - .5] + [en(b)]; Q = [pts[0]]
    for p in pts[1:]:
        if math.dist(p, Q[-1]) > .5: Q.append(p)
    out.append({'P': [[round(v, 1) for v in p] for p in Q], 'par': [[n, round(q - a, 1)] for n, q in ps]}); print(r, len(Q), round(b - a), out[-1]['par'])
open(R + '/src/libre/rutabus.js', 'w').write('/* Troncal 1 del Megabús entre El Jardín y el Parque Olaya, ida y vuelta: eje del carril y paradas [nombre, metros desde el arranque].\n   © colaboradores de OpenStreetMap, ODbL. Lo escribe tools/megabusruta.py: no se edita a mano. */\nexport const RUTA = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
