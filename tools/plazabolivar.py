#!/usr/bin/env python3
"""Datos de los edificios del marco de la Plaza de Bolívar (Pereira) para gfx/plazabolivar.js.

    python3 -I tools/plazabolivar.py <capa13.json del IGAC> <zona.json de OpenStreetMap>

Entradas (se bajan aparte, a una carpeta propia):
  · capa13.json: Construccion_R de la cartografía 1:1.000 del IGAC (Pereira, Dosquebradas y La Virginia), consultada por
    recuadro (-75.69625,4.81305,-75.69305,4.81568) con returnZ. El IGAC dibuja cada manzana como un solo contorno, con la cota
    de la cubierta en cada vértice: de ahí salen los paramentos y las alturas de los costados oriental, sur y occidental.
  · zona.json: el mismo recuadro de OpenStreetMap (api/0.6/map.json), para los linderos entre edificios y sus nombres.

Cada vértice de LOTES dice de dónde sale: 'i' se ajusta al vértice del IGAC más cercano (a menos de TOL metros, o falla), 'o' al de
OpenStreetMap y 'f' es una lectura sobre la foto aérea de Esri o un lindero prolongado. Las alturas: 'i' es la cota del IGAC; 'f',
estimada por la inclinación de la foto aérea (la manzana del costado norte no viene en el IGAC). La foto desplaza las cubiertas unos
0,31 m hacia el oriente y otro tanto hacia el norte por metro de altura, calibrado con cuatro edificios que sí traen cota.

Salida: src/gfx/plazabolivardata.js, en coordenadas del juego.
"""
import json, math, os, sys

KX, KY = 110923.05495029295, 110574
XY = lambda lon, lat: ((lon + 75.66) * KX + 6720, (lat - 4.84) * KY + 6360)
TOL = 0.4
i, o, f = 'i', 'o', 'f'
# id: (nombre, cota de cubierta, origen de la cota, contorno antihorario)
LOTES = [
    # ── costado norte (carrera 7.ª): sin IGAC ──
    ('caldas', 'Edificio Banco de Caldas', 1470, f, [(2841, 3577, f), (2861.8, 3574.6, f), (2864.1, 3595.5, f), (2843.3, 3597.8, f)]),
    ('pardo', 'Edificio de franjas pardas', 1465, f, [(2861.8, 3574.6, f), (2877.8, 3572.8, f), (2880.3, 3590, f), (2863.7, 3591.8, f)]),
    ('torre', 'Edificio Torre Bolívar', 1467, f, [(2877.8, 3572.8, f), (2899.2, 3570.4, f), (2902.6, 3596, f), (2881.1, 3598.4, f)]),
    ('soratama', 'Hotel Soratama', 1450, f, [(2899.2, 3569.6, f), (2921.4, 3567.1, f), (2925, 3594, f), (2902.6, 3596, f)]),
    # ── esquina nororiental ──
    ('finan', 'Centro Financiero', 1444, i, [(2937.55, 3568.74, i), (2963.9, 3566, f), (2966.6, 3590.2, f), (2940.14, 3593.2, i)]),
    ('finanb', 'Centro Financiero (cuerpo bajo)', 1434.4, i, [(2946.4, 3564.09, i), (2961.96, 3562.33, i), (2962.4, 3566.1, f), (2946.44, 3567.8, i)]),
    # ── costado oriental (calle 19) ──
    ('alc1', 'Alcaldía de Pereira (cuerpo de la calle 19)', 1444.4, i, [(2931.76, 3534.37, i), (2938.46, 3534.05, i), (2940.2, 3550.2, f), (2933.66, 3551.02, i)]),
    ('alc2', 'Alcaldía de Pereira', 1454.1, i, [(2938.46, 3534.05, i), (2953.76, 3532.16, i), (2953.66, 3530.99, i), (2973.47, 3528.65, i), (2975.3, 3546, f), (2940.2, 3550.2, f)]),
    ('alc3', 'Alcaldía de Pereira (cuerpo oriental)', 1447.4, i, [(2973.47, 3528.65, i), (2984.87, 3528.47, i), (2986.57, 3544.6, i), (2975.3, 3546, f)]),
    ('alc4', 'Alcaldía de Pereira (zócalo de la carrera 7.ª)', 1428.1, i, [(2933.66, 3551.02, i), (2940.2, 3550.2, f), (2975.3, 3546, f), (2986.57, 3544.6, i), (2987.36, 3552.39, i), (2934.34, 3558.41, i)]),
    ('londono', 'Edificio Santiago Londoño', 1439, i, [(2931.55, 3515.88, i), (2952.7, 3513.5, f), (2954.3, 3526.8, f), (2933.61, 3529.38, i)]),
    ('sansimon', 'San Simón Hotel', 1442.3, i, [(2929.97, 3506.62, i), (2951.7, 3504.3, f), (2952.7, 3513.5, f), (2931.55, 3515.88, i)]),
    ('loteria', 'Lotería de Risaralda', 1447, i, [(2928.97, 3497.07, i), (2950.7, 3494.6, f), (2951.7, 3504.3, f), (2929.97, 3506.62, i)]),
    ('braulio', 'Edificio Braulio Londoño', 1438.6, i, [(2929.24, 3472.76, i), (2952.23, 3469.65, i), (2954.9, 3494.2, f), (2928.97, 3497.07, i), (2926.81, 3476.05, i)]),
    ('valencia', 'Edificio Esteban Valencia', 1429.7, i, [(2952.23, 3469.65, i), (2965.73, 3468.52, i), (2968.2, 3492.9, f), (2954.9, 3494.2, f)]),
    # ── costado sur (carrera 8.ª) ──
    ('esqso', 'Torre de la esquina suroccidental', 1442.2, i, [(2792.5, 3448.2, f), (2814.32, 3445.94, i), (2817.25, 3472.72, i), (2795.43, 3475.17, i)]),
    ('ladrillo', 'Torre de ladrillo', 1457.5, o, [(2827.5, 3445, f), (2838, 3443.8, f), (2839.83, 3470.19, i), (2830.36, 3471.06, i)]),
    ('bajo1', 'Local de la carrera 8.ª', 1427.8, i, [(2839.1, 3459.7, f), (2850.66, 3459.79, o), (2853.34, 3470.67, i), (2839.97, 3471.43, i)]),
    ('cine', 'Centro comercial del cine', 1427.2, i, [(2850.4, 3437, f), (2883, 3433.2, f), (2886.53, 3463.98, i), (2869.1, 3466.3, i), (2853.08, 3467.49, i)]),
    ('bajo2', 'Local de la carrera 8.ª', 1424.8, i, [(2883, 3433.2, f), (2896, 3431.8, f), (2899.2, 3462.5, i), (2895.93, 3462.73, i), (2886.53, 3463.98, i)]),
    ('blanca', 'Torre de la carrera 8.ª con calle 19', 1456.6, i, [(2893.1, 3406.6, f), (2903.83, 3405.31, i), (2910.29, 3461.13, i), (2907.8, 3462.84, i), (2899.34, 3463.68, i)]),
    ('calza', 'Calzatodo', 1429.6, i, [(2923.7, 3451.6, f), (2932.9, 3450.4, f), (2933.77, 3458.9, i), (2924.58, 3459.84, i)]),
    # ── costado occidental (calle 20) ──
    ('occ1', 'Edificio contiguo a la Catedral', 1429.8, i, [(2799.5, 3521.2, f), (2824.83, 3518.7, i), (2827.4, 3540.87, i), (2822.2, 3541.3, f), (2801.9, 3543.4, f)]),
    ('casa', 'Casa de patio', 1424.7, i, [(2802.7, 3504.8, f), (2822.45, 3502.54, i), (2824.28, 3518.72, i), (2804.5, 3520.7, f)]),
    ('occ3', 'Edificio de la calle 20', 1428.9, i, [(2799.4, 3496.9, f), (2821.81, 3494.54, i), (2822.45, 3502.54, i), (2800.2, 3505, f)]),
    ('esqocc', 'Esquina de la calle 20 con carrera 8.ª', 1427.2, i, [(2798.66, 3487.41, i), (2819.42, 3485.23, i), (2821.24, 3486.72, i), (2821.81, 3494.54, i), (2799.4, 3496.9, f)]),
    # ── esquina noroccidental ──
    ('nob', 'Zócalo de la torre de la esquina noroccidental', 1426.4, i, [(2809.61, 3579.56, o), (2829.78, 3577.18, o), (2832.19, 3579.58, o), (2836.92, 3620.36, o), (2814.58, 3623.34, o)]),
]
TORRE_NO = 18306                                # la torre de la esquina noroccidental: contorno completo del IGAC
# edificios de segunda fila a los que solo se les corrige la altura: centro en el mapa del juego, cota del IGAC, qué es
COTAS = [(2947.1, 3440.6, 1472.9, 'torre de la carrera 8.ª, detrás de Calzatodo')]


def area(P): return sum(P[k][0] * P[(k + 1) % len(P)][1] - P[(k + 1) % len(P)][0] * P[k][1] for k in range(len(P))) / 2


def main():
    d = json.load(open(sys.argv[1])); VI = [XY(p[0], p[1]) + (p[2],) for ft in d['features'] for r in ft['geometry']['rings'] for p in r]
    E = json.load(open(sys.argv[2]))['elements']; VO = [XY(e['lon'], e['lat']) for e in E if e['type'] == 'node' and not e.get('tags')]
    cerca = lambda V, x, y: min(V, key=lambda p: math.hypot(p[0] - x, p[1] - y))
    sal = []
    for k, nom, z, oz, P in LOTES:
        Q = []; zs = []
        for x, y, s in P:
            if s == 'f': Q.append((x, y)); continue
            p = cerca(VI if s == 'i' else VO, x, y); dd = math.hypot(p[0] - x, p[1] - y)
            if dd > TOL: sys.exit('%s: (%.2f, %.2f) queda a %.2f m del vértice más cercano de %s' % (k, x, y, dd, s))
            Q.append(p[:2])
            if s == 'i': zs.append(p[2])
        if area(Q) < 0: sys.exit(k + ': el contorno va en sentido horario')
        print('%-9s %5.0f m²  cubierta %.1f (%s)  cotas del IGAC en sus vértices: %s' % (k, area(Q), z, oz, ' '.join('%.1f' % v for v in zs)))
        sal.append((k, nom, z, oz, Q))
    no = [XY(p[0], p[1]) + (p[2],) for ft in d['features'] if ft['attributes']['OBJECTID'] == TORRE_NO for p in ft['geometry']['rings'][0]][:-1]
    Q = [p[:2] for p in no]; Q = Q if area(Q) > 0 else Q[::-1]; zt = sorted(p[2] for p in no)[len(no) // 2]
    print('torre noroccidental: %d vértices, cubierta %.1f' % (len(Q), zt)); sal.append(('noc', 'Torre de la esquina noroccidental', zt, 'i', Q))
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'plazabolivardata.js')
    n = lambda v: ('%.2f' % v).rstrip('0').rstrip('.')
    with open(out, 'w', encoding='utf-8') as s:
        s.write("/* Edificios del marco de la Plaza de Bolívar (Pereira): contornos y cotas de la cartografía 1:1.000 del IGAC (Construccion_R),\n"
                "   linderos y nombres de OpenStreetMap y lecturas de la foto aérea, en coordenadas del juego. Lo escribe tools/plazabolivar.py:\n"
                "   no se edita a mano. z: cota de la cubierta (m s. n. m.); oz: su origen (i: IGAC, o: pisos de OpenStreetMap, f: foto aérea). */\n")
        s.write("export const PBOLD = {\n  lotes: {\n" + ",\n".join("    %s: { n: '%s', z: %s, oz: '%s', P: [%s] }" % (k, nom, n(z), oz, ', '.join('[%s, %s]' % (n(p[0]), n(p[1])) for p in Q)) for k, nom, z, oz, Q in sal))
        s.write("\n  },\n  /* segunda fila: solo se corrige la altura (centro, cota) */\n  cotas: [%s]\n};\n" % ', '.join('[%s, %s, %s]' % (n(a), n(b), n(c)) for a, b, c, _ in COTAS))
    print(out, os.path.getsize(out), 'bytes')


if __name__ == '__main__':
    main()
