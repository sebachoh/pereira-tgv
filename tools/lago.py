#!/usr/bin/env python3
"""Datos del Parque El Lago Uribe Uribe (Pereira) para gfx/lago.js.

    python3 -I tools/lago.py <carpeta con capa8.json, capa11.json y capa13.json del IGAC> <zona.json de OpenStreetMap>

Entradas (se bajan aparte, a una carpeta propia):
  · capa8.json (Via), capa11.json (Muro) y capa13.json (Construccion_R) de la cartografía 1:1.000 del IGAC (Pereira, Dosquebradas
    y La Virginia), consultadas por recuadro (-75.69975,4.81395,-75.69800,4.81565) con returnZ.
  · zona.json: el mismo recuadro de OpenStreetMap en el formato «out geom» de Overpass (vías con su geometría).

Salida: src/gfx/lagodata.js, en coordenadas del juego
  · centro, radio: el círculo que mejor ajusta el muro exterior del estanque (objetos 12971 y 14257 de Muro).
  · vaso: las dos mitades del estanque (sur y norte), cada una cerrada por el arco exterior, los muros de la calzada que lo cruza de
    oriente a occidente y el arco de la plazoleta central.
  · plazoleta: radios del muro de la plazoleta central y de su anillo interior (objeto 13352).
  · calzada: rumbo y ancho libre entre los dos muros rectos.
  · pergolas: los muros de tipo 4, con la cota de su coronación (unos 2,8 m sobre el piso).
  · bordillos: los demás muros de tipo 1 (bordes de prado), con su cota.
  · sendas: los bordes de andén de la capa Via (tipo 6).
  · casas: las construcciones de dentro de la manzana, con la cota de su cubierta.
  · prados: los prados de OpenStreetMap (relación 7423882 y demás landuse=grass de la manzana).
  · arboles: los árboles que OpenStreetMap trae con su especie.
"""
import json, math, os, sys

KX, KY = 110923.05495029295, 110574
XY = lambda lon, lat: ((lon + 75.66) * KX + 6720, (lat - 4.84) * KY + 6360)
MANZANA = (2362.0, 3524.0, 2458.0, 3622.0)      # recuadro de la manzana del parque
VASO = (12971, 14257)                           # las dos mitades del estanque en Muro
ANILLO = 13352                                  # el anillo interior de la plazoleta central
C0 = (2410.9, 3573.1)                           # centro aproximado, para separar arcos y rectas


def area(Q): return sum(Q[i][0] * Q[(i + 1) % len(Q)][1] - Q[(i + 1) % len(Q)][0] * Q[i][1] for i in range(len(Q))) / 2


def centro(P): return (sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P))


def dentro(p): return MANZANA[0] < p[0] < MANZANA[2] and MANZANA[1] < p[1] < MANZANA[3]


def capa(car, n):
    d = json.load(open(os.path.join(car, 'capa%d.json' % n)))
    return d['features'] if isinstance(d, dict) else d


def dp(P, tol):
    """Douglas-Peucker"""
    if len(P) < 3: return P[:]
    a, b = P[0], P[-1]; dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy) or 1e-9; im, dm = 0, 0.0
    for i in range(1, len(P) - 1):
        d = abs((P[i][0] - a[0]) * dy - (P[i][1] - a[1]) * dx) / L
        if d > dm: im, dm = i, d
    if dm <= tol: return [a, b]
    return dp(P[:im + 1], tol)[:-1] + dp(P[im:], tol)


def dpc(Q, tol):
    """Douglas-Peucker de un anillo cerrado: se parte en el punto más lejano del primero"""
    k = max(range(len(Q)), key=lambda i: math.dist(Q[i][:2], Q[0][:2]))
    return dp(Q[:k + 1], tol)[:-1] + dp(Q[k:] + [Q[0]], tol)[:-1]


def simple(P, tol):
    """simplifica una línea; si viene cerrada, la devuelve cerrada (repite el primer punto)"""
    Q = limpia(P, False)
    if len(Q) > 3 and math.dist(Q[0][:2], Q[-1][:2]) < 0.02:
        R = dpc(Q[:-1], tol); return R + [R[0]]
    return dp(Q, tol)


def anillos(L):
    """une líneas por sus extremos hasta cerrar anillos"""
    L = [l[:] for l in L]; out = []
    while L:
        r = L.pop()
        while math.dist(r[0], r[-1]) > 0.05:
            for k, l in enumerate(L):
                if math.dist(l[0], r[-1]) < 0.05: r += l[1:]; L.pop(k); break
                if math.dist(l[-1], r[-1]) < 0.05: r += l[::-1][1:]; L.pop(k); break
            else: break
        if math.dist(r[0], r[-1]) < 0.05 and len(r) > 3: out.append(r[:-1])
    return out


def limpia(P, cerr):
    Q = []
    for p in P:
        if not Q or math.dist(p[:2], Q[-1][:2]) > 0.02: Q.append(p)
    if cerr and len(Q) > 1 and math.dist(Q[0][:2], Q[-1][:2]) < 0.02: Q.pop()
    return Q


def circulo(P):
    """ajuste de círculo por mínimos cuadrados (Kåsa)"""
    n = len(P); sx = sum(p[0] for p in P) / n; sy = sum(p[1] for p in P) / n
    U = [(p[0] - sx, p[1] - sy) for p in P]
    suu = sum(u * u for u, v in U); svv = sum(v * v for u, v in U); suv = sum(u * v for u, v in U)
    suuu = sum(u ** 3 for u, v in U); svvv = sum(v ** 3 for u, v in U); suvv = sum(u * v * v for u, v in U); svuu = sum(v * u * u for u, v in U)
    det = suu * svv - suv * suv
    uc = ((suuu + suvv) / 2 * svv - (svvv + svuu) / 2 * suv) / det; vc = ((svvv + svuu) / 2 * suu - (suuu + suvv) / 2 * suv) / det
    r = math.sqrt(uc * uc + vc * vc + (suu + svv) / n)
    return (sx + uc, sy + vc, r)


def med(V): V = sorted(V); return V[len(V) // 2]


def js(P, nd=2): return '[' + ', '.join('[' + ', '.join(('%.*f' % (nd, v)).rstrip('0').rstrip('.') for v in p[:2]) + ']' for p in P) + ']'


def main():
    car, zona = sys.argv[1], sys.argv[2]
    vaso, perg, bord, anillo = [], [], [], None; ext, cen, rect, otros = [], [], [], []
    for f in capa(car, 11):
        a = f['attributes']; i = a['OBJECTID']
        for R in f['geometry'].get('paths', []):
            P = [XY(p[0], p[1]) + (p[2],) for p in R]
            if not dentro(centro(P)): continue
            z = med([p[2] for p in P])
            if i in VASO:
                Q = limpia(P, True)
                for k, p in enumerate(Q):
                    r = math.dist(p[:2], C0); q = Q[(k + 1) % len(Q)]
                    (ext if r > 22.5 else cen if r < 7 else otros).append(p)
                    if math.dist(p[:2], q[:2]) > 10: rect.append((p, q))           # un muro recto de la calzada
                Q = dpc(Q, 0.03)
                if area(Q) < 0: Q.reverse()
                vaso.append((centro(Q)[1], i, Q, [p[2] for p in P]))
            elif i == ANILLO: anillo = circulo(P) + (z,)
            elif a.get('MuTipo') == 4: perg.append((i, simple(P, 0.06), z))
            else: bord.append((i, simple(P, 0.05), z))
    vaso.sort(); cx, cy, R = circulo(ext); c2 = circulo(cen)
    print('estanque: centro (%.2f, %.2f), radio %.2f m con %d puntos; cota del muro exterior %.2f–%.2f' % (cx, cy, R, len(ext), min(p[2] for p in ext), max(p[2] for p in ext)))
    print('plazoleta: centro (%.2f, %.2f), radio %.2f; cota %.2f–%.2f; anillo interior (%.2f, %.2f) r %.2f cota %.2f' % (c2[0], c2[1], c2[2], min(p[2] for p in cen), max(p[2] for p in cen), anillo[0], anillo[1], anillo[2], anillo[3]))
    # la calzada: los muros rectos, a un lado y otro del eje
    rum = []; lados = {1: [], -1: []}
    for p, q in rect:
        t = math.atan2(q[1] - p[1], q[0] - p[0]); rum.append(((t + math.pi / 2) % math.pi) - math.pi / 2)
    rumbo = sum(rum) / len(rum); ux, uy = math.cos(rumbo), math.sin(rumbo)
    for p, q in rect:
        v = (-((p[0] + q[0]) / 2 - cx) * uy + ((p[1] + q[1]) / 2 - cy) * ux)
        lados[1 if v > 0 else -1].append(v)
    vn, vs = med(lados[1]), med(lados[-1])
    print('calzada: rumbo %.2f°, muros a %.2f y %.2f m del centro (ancho libre %.2f m); %d tramos rectos de %.1f–%.1f m; cotas de sus extremos %s' % (math.degrees(rumbo), vn, vs, vn - vs, len(rect), min(math.dist(p[:2], q[:2]) for p, q in rect), max(math.dist(p[:2], q[:2]) for p, q in rect), sorted(set(round(z, 2) for p, q in rect for z in (p[2], q[2])))))
    for y, i, Q, Z in vaso: print('  vaso %d: %d puntos (de %d), área %.0f m², cotas %s' % (i, len(Q), len(Z), abs(area(Q)), sorted(set(round(z, 1) for z in Z))))
    for i, P, z in perg: print('  pérgola %d: %d puntos, %.1f m, cota %.2f' % (i, len(P), sum(math.dist(P[k][:2], P[k + 1][:2]) for k in range(len(P) - 1)), z))
    # ── sendas y construcciones ──
    send = []
    for f in capa(car, 8):
        for Rr in f['geometry'].get('paths', []):
            P = [XY(p[0], p[1]) + (p[2],) for p in Rr]
            if dentro(centro(P)): send.append((f['attributes']['OBJECTID'], P, med([p[2] for p in P])))
    casas = []
    for f in capa(car, 13):
        for Rr in f['geometry'].get('rings', []):
            P = [XY(p[0], p[1]) + (p[2],) for p in Rr]
            if not dentro(centro(P)): continue
            Q = limpia(P, True)
            if area(Q) < 0: Q.reverse()
            casas.append((f['attributes']['OBJECTID'], Q, max(p[2] for p in P), min(p[2] for p in P), abs(area(Q))))
    casas.sort()
    for i, Q, z1, z0, A in casas: print('  construcción %d: %.0f m², cubierta %.2f–%.2f, centro (%.1f, %.1f)' % (i, A, z0, z1, *centro(Q)))
    # ── OpenStreetMap ──
    E = json.load(open(zona))['elements']; V = {e['id']: e for e in E if e['type'] == 'way'}; usadas = set(); prados, arboles = [], []
    for e in E:
        if e['type'] == 'relation' and e.get('tags', {}).get('landuse') == 'grass':
            ids = [m['ref'] for m in e.get('members', []) if m['type'] == 'way' and m['ref'] in V]; usadas.update(ids)
            for P in anillos([[XY(q['lon'], q['lat']) for q in V[i]['geometry']] for i in ids]):
                if dentro(centro(P)): prados.append((e['id'], P if area(P) > 0 else P[::-1]))
    for e in E:
        t = e.get('tags', {})
        if e['type'] == 'way' and t.get('landuse') == 'grass' and e['id'] not in usadas:
            P = limpia([XY(q['lon'], q['lat']) for q in e['geometry']], True)
            if len(P) > 2 and dentro(centro(P)): prados.append((e['id'], P if area(P) > 0 else P[::-1]))
        elif e['type'] == 'node' and t.get('natural') == 'tree':
            p = XY(e['lon'], e['lat'])
            if dentro(p): arboles.append((p[0], p[1], (t.get('species') or t.get('genus') or '').split(' ')[0] + ' ' + ((t.get('species') or ' ').split(' ') + [''])[1]))
    prados.sort(key=lambda q: math.atan2(centro(q[1])[1] - cy, centro(q[1])[0] - cx)); arboles.sort()
    esp = {}
    for a in arboles: esp[a[2]] = esp.get(a[2], 0) + 1
    print('OpenStreetMap: %d prados, %d árboles %s' % (len(prados), len(arboles), esp))
    for i, P in prados: print('  prado: %d puntos, %.0f m², centro (%.1f, %.1f)' % (len(P), abs(area(P)), *centro(P)))

    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'lagodata.js')
    with open(out, 'w', encoding='utf-8') as o:
        o.write("/* Parque El Lago Uribe Uribe (Pereira): planta de la cartografía 1:1.000 del IGAC (capas Muro, Via y Construccion_R) y\n"
                "   prados y árboles de OpenStreetMap, en coordenadas del juego. Lo escribe tools/lago.py: no se edita a mano.\n"
                "   Las cotas (z) son las del IGAC, en metros sobre el nivel del mar. */\n")
        o.write("export const LAGOD = {\n")
        o.write("  /* el estanque: centro y radio del muro exterior; la plazoleta hundida del centro (muro y anillo interior) */\n")
        o.write("  c: [%.2f, %.2f], r: %.2f, plazoleta: { c: [%.2f, %.2f], r: %.2f, anillo: %.2f, z: %.2f },\n" % (cx, cy, R, c2[0], c2[1], c2[2], anillo[2], anillo[3]))
        o.write("  /* la calzada que cruza de oriente a occidente: rumbo (grados) y distancia de cada muro al centro (norte, sur) */\n")
        o.write("  calzada: { rumbo: %.2f, norte: %.2f, sur: %.2f },\n" % (math.degrees(rumbo), vn, vs))
        o.write("  /* las dos mitades del vaso (sur y norte), antihorarias */\n")
        o.write("  vaso: [\n" + ",\n".join("    { id: %d, z: %.2f, P: %s }" % (i, med(Z), js(Q)) for y, i, Q, Z in vaso) + "\n  ],\n")
        o.write("  /* pérgolas (Muro, tipo 4): la línea de cada una y la cota de su coronación */\n")
        o.write("  pergolas: [\n" + ",\n".join("    { id: %d, z: %.2f, P: %s }" % (i, z, js(P)) for i, P, z in sorted(perg)) + "\n  ],\n")
        o.write("  /* bordillos de prado (Muro, tipo 1) */\n")
        o.write("  bordillos: [\n" + ",\n".join("    { id: %d, z: %.2f, P: %s }" % (i, z, js(P)) for i, P, z in sorted(bord)) + "\n  ],\n")
        o.write("  /* bordes de andén (Via, tipo 6) */\n")
        o.write("  sendas: [\n" + ",\n".join("    { id: %d, z: %.2f, P: %s }" % (i, z, js(P)) for i, P, z in sorted(send)) + "\n  ],\n")
        o.write("  /* construcciones: contorno de la cubierta y sus cotas */\n")
        o.write("  casas: [\n" + ",\n".join("    { id: %d, z: %.2f, z0: %.2f, P: %s }" % (i, z1, z0, js(Q)) for i, Q, z1, z0, A in casas) + "\n  ],\n")
        o.write("  /* prados de OpenStreetMap, en orden de ángulo desde el centro */\n")
        o.write("  prados: [\n" + ",\n".join("    { id: %d, P: %s }" % (i, js(P, 1)) for i, P in prados) + "\n  ],\n")
        o.write("  /* árboles de OpenStreetMap: x, y, especie */\n")
        o.write("  arboles: [" + ", ".join("[%.1f, %.1f, '%s']" % a for a in arboles) + "]\n")
        o.write("};\n")
    print(out, os.path.getsize(out), 'bytes')


if __name__ == '__main__':
    main()
