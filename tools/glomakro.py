#!/usr/bin/env python3
"""Relieve de la glorieta de Makro (Dosquebradas) -> src/gfx/glomakrodata.js

La malla de 30 m del juego trae ahí una cañada que no existe (hasta 9 m por debajo de la calle). Se rehace con las cotas de la cartografía
1:1.000 del IGAC (Pereira, Dosquebradas y La Virginia): las capas 8 y 9 (bordes de vía y bordes de zona dura) llevan z en cada vértice.
En cada nudo de una malla de 10 m se toma el percentil 40 de las cotas cercanas (así un muro o una cubierta suelta no tira de él) y lo que
queda sin datos se rellena con el promedio de sus vecinos.  Uso: python3 tools/glomakro.py
"""
import json, math, os, urllib.parse, urllib.request

BASE = "https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer"
X0, Y0, D, NX, NY = 3680, 4480, 10, 31, 35
KX, KY = 110923.05495029295, 110574.0
lon = lambda x: (x - 6720) / KX - 75.66
lat = lambda y: (y - 6360) / KY + 4.84


def capa(l):
    q = dict(geometry=f"{lon(3630)},{lat(4430)},{lon(4030)},{lat(4880)}", geometryType="esriGeometryEnvelope", inSR=4326, outSR=4326,
             spatialRel="esriSpatialRelIntersects", outFields="OBJECTID", returnZ="true", f="json")
    r = urllib.request.Request(f"{BASE}/{l}/query?" + urllib.parse.urlencode(q), headers={"User-Agent": "map-demo/1.0"})
    for g in json.loads(urllib.request.urlopen(r, timeout=60).read())["features"]:
        for P in g["geometry"].get("paths") or g["geometry"].get("rings") or []:
            for p in P:
                yield (p[0] + 75.66) * KX + 6720, (p[1] - 4.84) * KY + 6360, p[2] - 1400


PT = [p for l in (8, 9) for p in capa(l) if 3640 < p[0] < 4030 and 4430 < p[1] < 4880]


def cota(x, y):
    for R, k in ((12, .45), (18, .3), (26, .12), (40, .05)):
        L = sorted((z, math.exp(-((a - x) ** 2 + (b - y) ** 2) / (R * .7) ** 2)) for a, b, z in PT if abs(a - x) < R and abs(b - y) < R)
        t = sum(w for _, w in L)
        if len(L) >= 3 and t > .6:
            s = 0
            for z, w in L:
                s += w
                if s >= t * .4:
                    return z, k
    return 32, 0


G = [[cota(X0 + i * D, Y0 + j * D) for i in range(NX)] for j in range(NY)]
Z = [[c[0] for c in f] for f in G]
for _ in range(60):
    N = [f[:] for f in Z]
    for j in range(NY):
        for i in range(NX):
            v = [Z[b][a] for a, b in ((i - 1, j), (i + 1, j), (i, j - 1), (i, j + 1)) if 0 <= a < NX and 0 <= b < NY]
            z, k = G[j][i]
            N[j][i] = sum(v) / len(v) * (1 - k) + z * k
    Z = N

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "gfx", "glomakrodata.js")
with open(out, "w") as f:
    f.write("/* Lo escribe tools/glomakro.py: cotas del suelo (centímetros sobre 1.400 m) cada 10 m alrededor de la glorieta de Makro, por filas de sur a norte. IGAC 1:1.000. */\n")
    f.write(f"export const GMD = {{ x0: {X0}, y0: {Y0}, d: {D}, nx: {NX}, ny: {NY}, z: [\n")
    f.write(",\n".join(",".join(str(round(v * 100)) for v in r) for r in Z) + "] };\n")
print(len(PT), "puntos")
