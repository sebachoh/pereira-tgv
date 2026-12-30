#!/usr/bin/env python3
"""Eje y sección de la avenida Simón Bolívar (Dosquebradas), desde el cruce de El Progreso hacia el nororiente.

  python3 tools/simonbolivar.py osm.json        escribe src/gfx/simonbolivardata.js

osm.json: los elementos de la API de OpenStreetMap (map.json) de la caja -75.670,4.8355,-75.662,4.843, ya sin la envoltura «elements».
El eje es la línea media de las dos calzadas, cada 5 m; la sección (sardineles, separador y línea de fachadas) se midió a mano en la foto
aérea de Esri desenrollada a lo largo del eje: s, sardinel NO, separador NO y SE, sardinel SE, fachadas NO y SE (positivo al noroeste)."""
import json, math, os, sys

SECCION = [
  (0, 10.5, .6, -.9, -8, 14, -14), (55, 10.5, .7, -1, -8, 14.5, -14.5), (100, 10, .7, -1, -7.2, 14, -14.5), (150, 9.8, .8, -1, -7, 13.8, -14.5),
  (190, 9.6, 1.3, -1.6, -6.8, 13.5, -14.5), (250, 9.6, 1.2, -2, -7.6, 13.2, -14.5), (300, 9.5, 1.1, -2.1, -8.2, 13.8, -14.8), (350, 10, .7, -1.1, -8.6, 14, -14.8),
  (430, 10, .6, -.9, -8.6, 14, -15), (460, 9.4, .9, -1.5, -7.8, 13.5, -15), (510, 9, 1, -1.8, -7.4, 13.8, -13.3), (550, 8.8, 1.1, -1.8, -7.4, 13.5, -13.3),
  (620, 8.8, 1.2, -2, -6.9, 14, -12.7), (660, 9, 1.6, -3, -8.5, 13.2, -13), (690, 8, .5, -4.5, -10.5, 13, -16), (715, 6, 0, -4.6, -10, 8.5, -13),
  (745, 6.5, 0, -4.8, -10, 9, -13), (760, 7.5, -.6, -3.2, -9, 10, -13), (800, 8.6, -1.2, -2.6, -8, 11, -12)]
IDA = [677116542, 908719985, 908719984, 677116546, 353558591, 653812006, 955919001, 955918962, 685757594, 685756433, 687189183, 955918961, 685756432, 318459663, 685757479]
VUELTA = [685756434, 653807665, 318459652, 653812005, 1062111933, 698124179, 353558589, 685758043, 653817594]

def main():
  E = json.load(open(sys.argv[1])); xy = lambda n: ((n['lon'] + 75.66) * 110923.05495029295 + 6720, (n['lat'] - 4.84) * 110574 + 6360)
  way = {e['id']: e for e in E if e['type'] == 'way'}; nod = {e['id']: xy(e) for e in E if e['type'] == 'node'}
  def une(L):
    P = []
    for w in L:
      for n in way[w]['nodes']:
        if not P or math.dist(nod[n], P[-1]) > .1: P.append(nod[n])
    return P
  def cerca(p, P):
    b = (1e9, p)
    for u, v in zip(P, P[1:]):
      dx, dy = v[0] - u[0], v[1] - u[1]; t = max(0, min(1, ((p[0] - u[0]) * dx + (p[1] - u[1]) * dy) / (dx * dx + dy * dy))); q = (u[0] + dx * t, u[1] + dy * t); b = min(b, (math.dist(p, q), q))
    return b[1]
  def paso(P, d):
    R = [P[0]]; r = 0
    for u, v in zip(P, P[1:]):
      l = math.dist(u, v); k = d - r
      while k <= l: R.append((u[0] + (v[0] - u[0]) * k / l, u[1] + (v[1] - u[1]) * k / l)); k += d
      r = l - (k - d)
    return R
  A, B = une(IDA), une(VUELTA)[::-1]; M = []
  for p in paso(A, 5): q = cerca(p, B); M.append(((p[0] + q[0]) / 2, (p[1] + q[1]) / 2))
  for _ in range(6): M = [M[0]] + [tuple((M[i - 1][k] + 2 * M[i][k] + M[i + 1][k]) / 4 for k in (0, 1)) for i in range(1, len(M) - 1)] + [M[-1]]
  ini = min(range(len(M)), key=lambda i: math.dist(M[i], (5697, 5993))); fin = min(range(len(M)), key=lambda i: math.dist(M[i], (6320, 6560))); EJ = paso(M[ini:fin + 1], 5)
  out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'simonbolivardata.js'); f = lambda v: ('%.2f' % v).rstrip('0').rstrip('.')
  with open(out, 'w') as g:
    g.write('/* Lo escribe tools/simonbolivar.py: no editar a mano. © colaboradores de OpenStreetMap (eje); sección medida en la foto aérea de Esri */\nexport const SBD = {\n  /* x, y cada 5 m, del cruce de El Progreso al nororiente */\n  eje: [' + ', '.join('[%s, %s]' % (f(x), f(y)) for x, y in EJ) + '],\n')
    g.write('  /* s; sardinel NO; separador NO y SE; sardinel SE; fachadas NO y SE: metros a la izquierda de quien va al nororiente */\n  sec: [' + ', '.join('[' + ', '.join(f(v) for v in q) + ']' for q in SECCION) + ']\n};\n')
  print(len(EJ), 'puntos del eje')
main()
