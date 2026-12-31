"""Barrio El Jardín (Pereira): primera y segunda etapa y los conjuntos de la tercera, al norte de la avenida de las Américas. Escribe src/gfx/eljardindata.js en metros
del juego.
· OpenStreetMap (© colaboradores, ODbL): ejes de calles y senderos (m1.json).
· IGAC 1:1.000: cotas de sardineles y senderos (capas 8 y 9), con las que se corrige el relieve, y las plantas y alturas del colegio y de los conjuntos (13).
· Foto aérea de Esri: las manzanas se trazaron a mano sobre ella (BLOQ); de ella sale también el color de cada cubierta y dónde hay árboles. No se guarda.
· Juego (base.json {o: edificios, g: relieve cada 10 m} y ame.json {en: calzada de la avenida, fac: casas que pinta americas.js}).
uso: python3 tools/eljardin.py carpeta [revision.jpg]   (carpeta con osm/m1.json, ig/capa8…13.json, base.json, ame.json y aerea.jpg [3 px/m desde (290, 3330)])"""
import sys, os, json, math
import numpy as np
from collections import defaultdict
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve
from shapely.geometry import LineString, Polygon, Point, MultiPolygon, box
from shapely.ops import unary_union
from shapely.prepared import prep
from PIL import Image, ImageDraw
KX, KY = 110923.05495029295, 110574
C = sys.argv[1]; X = lambda lo: (lo + 75.66) * KX + 6720; Y = lambda la: (la - 4.84) * KY + 6360
CAJA = (290, 2730, 1410, 3330)
lee = lambda n: json.load(open(os.path.join(C, n)))
ZONA = Polygon([(296, 3066), (330, 3090), (372, 3120), (366, 3322), (470, 3326), (560, 3282), (640, 3266), (730, 3262), (762, 3200), (800, 3160), (860, 3128), (930, 3134), (1016, 3132), (1046, 3080), (1056, 3034), (1100, 3036), (1140, 3012), (1160, 2935), (1186, 2934), (1240, 2944), (1262, 2954), (1300, 2944), (1322, 2905), (1352, 2885), (1378, 2876), (1398, 2868), (1396, 2826), (1160, 2826), (1040, 2822), (1022, 2796), (960, 2782), (962, 2756), (900, 2734), (858, 2714), (800, 2722), (756, 2742), (712, 2790), (684, 2822), (640, 2838), (560, 2850), (470, 2850), (440, 2880), (420, 2930), (380, 2936), (300, 2960)])
O = lee('osm/m1.json'); N = {e['id']: (X(e['lon']), Y(e['lat'])) for e in O['elements'] if e['type'] == 'node'}; VI = {e['id']: e for e in O['elements'] if e['type'] == 'way'}
P = lambda i: [N[n] for n in VI[i]['nodes'] if n in N]

# ───── manzanas: H (filas que miran al sur y al norte) o V (al occidente y al oriente); esquinas suroccidental, suroriental, nororiental y noroccidental; f: solo esas filas ─────
BLOQ = [
 # segunda etapa, sur
 ('V', (307, 3027.6), (318, 3018), (330, 3042), (313, 3054), 'a'), ('H', (322, 3013), (383.6, 2999.6), (390, 3026.4), (336, 3038.6)), ('H', (307, 2979), (377.4, 2962), (383, 2989), (313, 3005.6)), ('H', (392, 2997), (444, 2985.6), (449.6, 3013), (398, 3024)),
 ('H', (450, 3012.6), (508.6, 3001), (515, 3029), (456.6, 3042)), ('H', (444.4, 2986), (507, 2970.6), (513.4, 2998.6), (450, 3011)), ('H', (516, 2968.4), (583, 2952.6), (589.4, 2980.6), (521, 2996.6)), ('H', (557, 2989.6), (620, 2974.4), (626, 3002.6), (562.4, 3019)),
 ('H', (444, 2947.6), (506, 2932.4), (520, 2958.4), (449, 2974)), ('H', (506.5, 2932), (525, 2904.4), (541.5, 2925), (521, 2957.4)), ('H', (552, 2923), (609, 2910), (618, 2936.6), (545, 2954.6)), ('H', (632, 2947), (684, 2934.6), (691, 2962.6), (637, 2973)),
 ('H', (619, 2908), (690, 2892), (697, 2919), (623.6, 2935.6)), ('H', (683, 2924), (706, 2919), (710, 2954), (689, 2951)), ('H', (711, 2927.5), (743.6, 2921.6), (749, 2949.6), (712, 2957.6)), ('H', (744.6, 2921), (762, 2917), (773, 2946), (750, 2949)), ('H', (762.5, 2916.5), (792, 2898.5), (799, 2926), (774, 2945.4)),
 ('H', (703, 2888), (790, 2868.5), (799, 2897.6), (699, 2918)), ('H', (717, 2854), (786, 2840), (791, 2866), (711, 2884)), ('V', (463, 2876), (481, 2872), (489, 2914), (456, 2921)), ('H', (482, 2881), (543, 2867.5), (544, 2899), (489, 2911)), ('H', (548, 2870), (568, 2884), (573, 2909), (546, 2899)),
 # norte de la carrera 17
 ('V', (595, 3202), (607, 3200), (609, 3223), (587, 3226)), ('V', (606, 3181), (626, 3176), (634, 3226), (610, 3229)), ('V', (628.6, 3173), (650, 3170), (660, 3237), (636, 3233)), ('V', (652.4, 3170), (674.4, 3166.4), (685.5, 3247), (662, 3240)), ('V', (676.4, 3166), (698, 3162.4), (709, 3245), (687.5, 3248)),
 ('H', (709.6, 3236), (722, 3234), (725, 3246), (711, 3248)), ('H', (706, 3212), (728, 3209), (732, 3231), (709, 3233)), ('H', (703, 3189.5), (737, 3184), (731, 3207), (706, 3210)), ('H', (699.6, 3162), (749, 3157), (752, 3180), (701.6, 3187)),
 ('H', (652, 3138), (675, 3136), (676, 3155), (656, 3158)), ('H', (677.5, 3135), (699, 3133.6), (701, 3153), (681, 3155)), ('V', (676, 3084), (691, 3082), (697, 3133), (675, 3133)), ('V', (690, 3058), (712, 3052), (720, 3126), (698, 3128)), ('H', (703, 3130.5), (740, 3126), (741, 3141), (706, 3151)),
 ('H', (721, 3104), (762, 3099), (753, 3121), (724, 3124)), ('V', (713, 3037), (732.4, 3031), (740.5, 3096), (718.5, 3099)), ('H', (742.5, 3075.5), (780, 3070), (773, 3092), (744, 3097)), ('V', (734, 3030.5), (754, 3027), (761, 3070), (739, 3068)), ('H', (760.6, 3049), (804, 3043), (796, 3066), (763, 3071)), ('H', (757, 3023), (818, 3015), (828, 3036), (760, 3046)),
 # primera etapa, norte de la carrera 17
 ('V', (776, 3108), (794, 3092), (802, 3143), (778, 3146.6)), ('V', (796, 3081), (814, 3059), (825, 3135), (802, 3138)), ('V', (816, 3057), (839, 3051), (846, 3107), (824, 3115)), ('V', (840, 3050), (861, 3048), (867.5, 3105), (847.5, 3107)), ('V', (863, 3046.5), (885, 3043.5), (892, 3092.5), (869.6, 3097)), ('V', (887.6, 3042.5), (908.6, 3040), (915, 3090), (893.6, 3092)),
 ('V', (910.5, 3039), (931, 3036.5), (940, 3104), (917, 3099)), ('V', (934, 3037), (955.6, 3034), (967.5, 3120.5), (946, 3123)), ('V', (958, 3032), (981, 3030), (992, 3116), (970, 3119)), ('H', (993, 3100), (1011.5, 3098), (1014.5, 3117), (994, 3120.5)), ('H', (989.5, 3077), (1010, 3075), (1012, 3095), (991, 3096)), ('H', (989, 3052), (1031, 3046), (1033, 3066), (991, 3073)), ('H', (981, 3029), (1022, 3023), (1023.6, 3043.5), (984, 3049)),
 # primera etapa, sur de la carrera 17
 ('V', (851, 2968), (868, 2962), (875.6, 3031), (854, 3030)), ('V', (870, 2961), (890, 2951.5), (898.6, 3027), (878, 3032)), ('H', (899, 3005), (944, 2999.6), (935, 3022), (901.5, 3027)), ('V', (892.5, 2951), (913, 2943.6), (920, 3000), (899, 3003)), ('H', (921, 2978), (960, 2974), (953, 2996), (923, 3000)),
 ('V', (915, 2943), (936, 2937.6), (941, 2973), (919, 2976)), ('H', (939, 2951), (987, 2945.6), (974, 2970), (942, 2974)), ('H', (944, 2926), (1000, 2918.5), (996, 2942), (938, 2949)), ('H', (977, 2898), (1035, 2890), (1039, 2910), (961, 2921)),
 # calles 36A y 36B, y las casas hasta la avenida
 ('V', (1056, 2915), (1078, 2912), (1091, 3020), (1068, 3024)), ('V', (1080, 2912), (1101.6, 2909), (1113, 3003), (1094.5, 3006)), ('V', (1103, 2909), (1124.4, 2906), (1135, 2985), (1116, 2996)), ('V', (1127, 2905), (1149, 2903), (1143, 2944), (1132, 2945)),
 ('H', (1002, 2869.5), (1089, 2861), (1086, 2883), (1002, 2893)), ('H', (1036, 2838), (1107, 2836), (1098, 2857), (1032, 2864)), ('H', (1103, 2871), (1170, 2863), (1174, 2885), (1105, 2895)), ('H', (1118, 2840), (1168, 2839.5), (1171, 2861), (1110, 2867)),
 ('H', (1193, 2901), (1252, 2893), (1256, 2914), (1195, 2922)), ('H', (1213, 2875), (1247, 2869), (1251, 2890), (1201, 2897)), ('V', (1251, 2859), (1271, 2855), (1283, 2933), (1261, 2936)), ('V', (1275, 2859), (1296, 2852), (1303.6, 2920), (1284, 2922)),
 ('V', (1299, 2855), (1319, 2849), (1326, 2897), (1305, 2900)), ('V', (1322, 2853), (1342, 2853), (1345, 2874), (1327, 2887)), ('V', (1347, 2847), (1367, 2845), (1368, 2866), (1348, 2870)), ('V', (1370, 2849), (1389.4, 2842.5), (1392, 2862), (1371, 2863))]
# canchas: tipo y esquinas
CANCHAS = [('arena', [(644, 3022.4), (664, 3011.4), (670.8, 3023.6), (649.6, 3034.4)]), ('pasto', [(667, 2995), (703, 2985.6), (708, 3006.4), (672.4, 3015.6)]), ('multi', [(715.8, 2986), (745, 2980), (748.4, 2998), (719, 3003.8)]), ('multi', [(754.4, 2976), (790, 2965.4), (795.6, 2983), (760, 2994.6)]),
  ('tierra', [(1039, 2981.6), (1048, 3012), (1028.6, 3018), (1020.4, 2987.4)]), ('azul', [(407.6, 2942.4), (415, 2968.6), (396.4, 2972), (390.4, 2946.4)]), ('multi', [(397, 3128.5), (449, 3121.7), (452.5, 3148), (401, 3154.5)]), ('pasto', [(775.5, 2750.5), (796, 2766), (787.5, 2776), (767, 2760.5)])]
# parqueaderos de asfalto (con su hilera de carros: eje del borde donde apuntan los morros)
PARQ = [[(400, 3024), (420, 3021), (427, 3037), (402, 3037)], [(512, 3000), (524, 2997), (530, 3018), (514, 3022)], [(434, 2925), (463, 2921), (466, 2936), (438, 2943)], [(625, 2947), (633, 2945), (637, 2968), (631, 2970)], [(792, 2898), (804, 2896), (806, 2920), (799, 2922)], [(806, 2888), (858, 2877), (862, 2892), (809, 2905)],
  [(960, 3011), (997, 3004), (1002, 3024), (962, 3031)], [(765, 3134), (776, 3131), (778, 3147), (764, 3150)], [(806, 2838), (838, 2831), (850, 2846), (822, 2868), (808, 2862)], [(850, 2824), (895, 2814), (902, 2824), (852, 2837)], [(968, 2846), (985, 2832), (1010, 2822), (1028, 2824), (1024, 2838), (988, 2868)], [(735, 2838), (800, 2822), (798, 2814), (770, 2820), (736, 2828)], [(846, 2806), (890, 2795), (898, 2784), (858, 2790)], [(462, 3207), (520, 3204), (526, 3224), (466, 3230)], [(452, 3208), (462, 3208), (466, 3280), (454, 3280)]]
# plantas del IGAC que se levantan: (x, y) dentro, altura (0: la del IGAC), estilo


# ───── avenida y casas de otros módulos ─────
AM = lee('ame.json'); filas = []
for j, s in enumerate(AM['en']):
    i = 0
    while i < len(s):
        if s[i] == '1':
            k = i
            while k < len(s) and s[k] == '1': k += 1
            filas.append(box(690 + i, 2700 + j, 690 + k, 2701 + j)); i = k
        else: i += 1
AVE = unary_union(filas).buffer(1.2).buffer(-1.2).simplify(.6)
D = lee('base.json'); B = {o[0]: o for o in D['o']}; FAC = {b for b in AM['fac'] if b in B}; PF = {b: Polygon(B[b][1]).buffer(0) for b in FAC}
UF = unary_union([p for p in PF.values()])
foto = Image.open(os.path.join(C, 'aerea.jpg')).convert('RGB'); FO = np.asarray(foto).astype(float)
pix = lambda x, y: FO[min(FO.shape[0] - 1, max(0, int((3330 - y) * 3))), min(FO.shape[1] - 1, max(0, int((x - 290) * 3)))]

# ───── calles ─────
ANCHO = {'tertiary': 3.7, 'residential': 3.1, 'service': 2.4}
FUERA = {130163566, 1065059152, 76225128, 535302811, 535307839, 1216266481, 1160713123, 1010150095, 535302818, 535307846, 535302809}
APARTE = {76225300, 171235924, 531358008, 76224549, 76225675, 529539790}   # la salida a la avenida la tiende americas.js
MED = {535307878: 3.6, 535307877: 3.5, 76224606: 3.5, 529539754: 3.9, 76224683: 3.2, 529539795: 3.4, 529539749: 3.3, 1010150094: 2.6, 535302807: 2, 76224812: 2, 76225726: 2, 535307844: 2, 817579042: 2.4}
ejes = []
def suave(L, v=3):
    G = LineString(L); n = max(2, int(G.length / 2.5)); Q = [G.interpolate(k / n, normalized=True).coords[0] for k in range(n + 1)]
    for _ in range(v): Q = [p if k in (0, n) else tuple((Q[k - 1][i] + 2 * p[i] + Q[k + 1][i]) / 4 for i in (0, 1)) for k, p in enumerate(Q)]
    return Q
for i, w in VI.items():
    t = w.get('tags', {}).get('highway')
    if t not in ANCHO or i in FUERA or i in APARTE: continue
    L = P(i)
    if len(L) < 2 or not ZONA.buffer(2).intersects(LineString(L)) or LineString(L).intersection(ZONA).length < .5 * LineString(L).length: continue
    ejes.append((i, t, suave(L), MED.get(i, ANCHO[t])))
QM = [Polygon(b[1:5]) for b in BLOQ]; MZ = unary_union(QM)
buf = lambda L: unary_union([LineString(Q).buffer(h) for i, t, Q, h in L])
parq = unary_union([Polygon(q) for q in PARQ])
calz = unary_union([buf(ejes), parq]).buffer(2.4).buffer(-2.4).difference(MZ.buffer(.9)).buffer(-.6).buffer(.6).difference(AVE.buffer(.3)).difference(UF.buffer(1)).intersection(ZONA.buffer(8)).buffer(0)
calz = unary_union([g for g in (calz.geoms if hasattr(calz, 'geoms') else [calz]) if g.area > 25])

# ───── edificios sueltos del IGAC: colegio, salón comunal, conjuntos, casas de finca ─────
G = np.array(D['g']); GH, GW = G.shape
def gz(x, y):
    u, v = min(GW - 1.001, max(0, (x - 220) / 10)), min(GH - 1.001, max(0, (y - 2690) / 10)); a, b = int(u), int(v); u -= a; v -= b
    return (G[b][a] * (1 - u) + G[b][a + 1] * u) * (1 - v) + (G[b + 1][a] * (1 - u) + G[b + 1][a + 1] * u) * v
def color(P0):
    s = []; x0, y0, x1, y1 = P0.bounds; pp = prep(P0.buffer(-.8)); y = y0
    while y < y1:
        x = x0
        while x < x1:
            if pp.contains(Point(x, y)): s.append(pix(x, y))
            x += 1
        y += 1
    if not s: return 'g'
    r, g, b = np.median(np.array(s), 0)
    return 'b' if min(r, g, b) > 178 else 'a' if b > r * 1.22 and b > 85 else 'r' if r > 125 and r > b * 1.5 else 't' if r > b * 1.24 and r > g * 1.1 else 'g' if r + g + b < 345 else 'c'
OB = []
for e in lee('ig/capa13.json'):
    R = e['geometry']['rings']; q = Polygon([(X(p[0]), Y(p[1])) for p in R[0]]).buffer(0)
    if q.is_empty or q.area < 24 or not ZONA.contains(q.centroid): continue
    if q.intersection(MZ).area > .25 * q.area or q.intersection(UF).area > .2 * q.area or q.intersection(AVE).area > 1: continue
    if isinstance(q, MultiPolygon): q = max(q.geoms, key=lambda g: g.area)
    z = float(np.median([p[2] for p in R[0]])); H = [Polygon([(X(p[0]), Y(p[1])) for p in r]) for r in R[1:]]; H = [h for h in H if h.area > 12]
    OB.append([q.simplify(.25), z, H])

# ───── relieve ─────
P0 = 4; nx, ny = (CAJA[2] - CAJA[0]) // P0 + 1, (CAJA[3] - CAJA[1]) // P0 + 1; pts = []
for n, w in ((8, 3), (9, 3)):
    for e in lee('ig/capa%d.json' % n):
        for R in e['geometry'].get('paths') or []:
            for a, b in zip(R, R[1:]):
                l = math.dist((X(a[0]), Y(a[1])), (X(b[0]), Y(b[1]))); m = max(1, int(l / 4))
                for k in range(m):
                    t = k / m; x = X(a[0] + (b[0] - a[0]) * t); y = Y(a[1] + (b[1] - a[1]) * t); z = a[2] + (b[2] - a[2]) * t
                    if CAJA[0] < x < CAJA[2] and CAJA[1] < y < CAJA[3] and ZONA.buffer(12).contains(Point(x, y)): pts.append((x, y, z - gz(x, y), w))
# fuera las cotas que no casan con las de alrededor (muros, puentes)
A = np.array(pts); cel = defaultdict(list)
for k, p in enumerate(A): cel[(int(p[0] // 12), int(p[1] // 12))].append(k)
bien = []
for k, p in enumerate(A):
    i, j = int(p[0] // 12), int(p[1] // 12); V = [q for a in (-1, 0, 1) for b in (-1, 0, 1) for q in cel.get((i + a, j + b), [])]; m = np.median(A[V, 2])
    if abs(p[2] - m) < 2 and abs(p[2]) < 13: bien.append(tuple(p))
K = nx * ny; idx = lambda i, j: j * nx + i; I, J, V = [], [], []
def fila(L, w):
    for a, va in L:
        for b, vb in L: I.append(a); J.append(b); V.append(va * vb * w)
for j in range(ny):
    for i in range(nx):
        if 0 < i < nx - 1: fila([(idx(i - 1, j), 1), (idx(i, j), -2), (idx(i + 1, j), 1)], 1)
        if 0 < j < ny - 1: fila([(idx(i, j - 1), 1), (idx(i, j), -2), (idx(i, j + 1), 1)], 1)
        fila([(idx(i, j), 1)], .003)
rh = np.zeros(K)
for x, y, d, w in bien:
    u, v = (x - CAJA[0]) / P0, (y - CAJA[1]) / P0; i, j = min(nx - 2, int(u)), min(ny - 2, int(v)); u -= i; v -= j
    L = [(idx(i, j), (1 - u) * (1 - v)), (idx(i + 1, j), u * (1 - v)), (idx(i, j + 1), (1 - u) * v), (idx(i + 1, j + 1), u * v)]; fila(L, .12 * w)
    for a, va in L: rh[a] += va * d * .12 * w
dz = spsolve(coo_matrix((V, (I, J)), shape=(K, K)).tocsr(), rh).reshape(ny, nx)
def bil(F, x, y):
    u, v = min(nx - 1.001, max(0, (x - CAJA[0]) / P0)), min(ny - 1.001, max(0, (y - CAJA[1]) / P0)); i, j = int(u), int(v); u -= i; v -= j
    return (F[j][i] * (1 - u) + F[j][i + 1] * u) * (1 - v) + (F[j + 1][i] * (1 - u) + F[j + 1][i + 1] * u) * v
Zf = np.zeros((ny, nx)); perf = []
for i0, t, Q, h in ejes:
    z = np.array([gz(*p) + bil(dz, *p) for p in Q])
    for _ in range(12): z[1:-1] = (z[:-2] + 2 * z[1:-1] + z[2:]) / 4
    perf.append((np.array(Q), z, h))
UA = AVE.union(UF.buffer(1))
for j in range(ny):
    for i in range(nx):
        x, y = CAJA[0] + i * P0, CAJA[1] + j * P0; p = Point(x, y); f = min(1, ZONA.exterior.distance(p) / 14) if ZONA.contains(p) else 0; f *= min(1, max(0, UA.distance(p) - 3) / 14)
        if f <= 0: continue
        z = gz(x, y) + dz[j][i]; sw = sz = mx = 0
        for R, zz, h in perf:
            d = np.hypot(R[:, 0] - x, R[:, 1] - y); k = int(d.argmin()); q = d[k] - h - 1.6
            if q < 7: w = 1 if q <= 0 else (1 - q / 7) ** 2 * (1 + 2 * q / 7); ww = (w + 1e-4) / (d[k] + .5) ** 2; sw += ww; sz += ww * zz[k]; mx = max(mx, w)
        if mx: z += (sz / sw - z) * mx
        Zf[j][i] = (z - gz(x, y)) * f * f * (3 - 2 * f)
suelo = lambda x, y: gz(x, y) + bil(Zf, x, y)

# ───── las casas: cada fila, un frente recto con sus lotes. g: antejardín; el color de la cubierta, de la foto ─────
FILAS = []; casas = 0; solidos = []
def corta(a, b, t): return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
pc = prep(calz.buffer(.3)); uo = unary_union([o[0] for o in OB]) if OB else Polygon()
hechas = Polygon()
for m, q in enumerate(BLOQ):
    a, b, c, d = q[1:5]; solo = q[5] if len(q) > 5 else 'ab'
    F = [('a', a, b, d, c), ('b', c, d, b, a)] if q[0] == 'H' else [('a', d, a, c, b), ('b', b, c, a, d)]      # frente p→q con el interior a la izquierda; r, s: el fondo
    for k, p, s, r, u in F:
        if k not in solo: continue
        L = math.dist(p, s); ux, uy = (s[0] - p[0]) / L, (s[1] - p[1]) / L; n = (-uy, ux)
        h0 = (r[0] - p[0]) * n[0] + (r[1] - p[1]) * n[1]; h1 = (u[0] - s[0]) * n[0] + (u[1] - s[1]) * n[1]
        medio = corta(p, s, .5); fc = Point(medio[0] - n[0] * 3, medio[1] - n[1] * 3); calle = calz.distance(fc) < 4
        nc = max(1, round(L / 6.5)); w = L / nc; cod = ''; prof = []
        for i in range(nc):
            t = (i + .5) / nc; H = (h0 + (h1 - h0) * t) / (len(solo)); g = 2.5 if H > 11 else 1.4 if H > 8 else .6; Dp = min(11.5 if g > 2 else 8.1 if g > 1 else 6.1, H - g - .35)
            e = lambda q0, o: (p[0] + ux * q0 + n[0] * o, p[1] + uy * q0 + n[1] * o)
            po = Polygon([e(i * w + .05, g), e((i + 1) * w - .05, g), e((i + 1) * w - .05, g + Dp), e(i * w + .05, g + Dp)])
            if Dp < 4.5 or po.intersection(UF).area > 3 or po.intersection(AVE.buffer(2)).area > .5 or pc.intersects(po) and calz.intersection(po).area > 1.5 or po.intersection(uo).area > 6 or po.intersection(hechas).area > 5: cod += '-'; prof.append(0); continue
            cod += color(po); prof.append(round(Dp, 1)); solidos.append(po); casas += 1
        if cod.strip('-'): FILAS.append([[round(p[0], 1), round(p[1], 1)], [round(s[0], 1), round(s[1], 1)], 1 if calle else 0, cod, prof])
    hechas = unary_union([hechas, unary_union(solidos).buffer(0)]) if solidos else hechas
masa = unary_union(solidos + [o[0] for o in OB]).buffer(.02)

# ───── senderos y andenes: la franja que rodea cada manzana, el andén de las calles y los senderos del mapa ─────
send = [i for i, w in VI.items() if w.get('tags', {}).get('highway') in ('footway', 'path') and len(P(i)) > 1 and ZONA.contains(LineString(P(i)).interpolate(.5, normalized=True))]
sen = unary_union([LineString(P(i)).buffer(.85, cap_style=2) for i in send] + [LineString(P(i)).buffer(1.7) for i in send if False])
vivas = unary_union([QM[k] for k in range(len(QM)) if QM[k].intersection(unary_union(solidos)).area > 20])
junto = unary_union([vivas.buffer(1.5, join_style=2), vivas.buffer(2.6).buffer(-1.2)])
anden = unary_union([junto, sen, calz.buffer(1.5).intersection(vivas.buffer(6))]).difference(calz.buffer(.16)).difference(vivas).difference(masa).difference(AVE.buffer(3)).difference(UF.buffer(.3)).intersection(ZONA.buffer(3)).buffer(-.15).buffer(.15)
for t, q in CANCHAS: anden = anden.difference(Polygon(q))
sard = calz.buffer(.16).difference(calz).intersection(ZONA.buffer(8)).difference(AVE.buffer(.4))

# ───── árboles, de la foto: bosque (verde oscuro y revuelto) y prado (claro y liso) ─────
rng = np.random.default_rng(36); libre = prep(ZONA.difference(unary_union([vivas.buffer(.6), calz.buffer(1.6), masa.buffer(1.6), AVE.buffer(6), UF.buffer(3), anden.buffer(.5)] + [Polygon(q).buffer(1.5) for t, q in CANCHAS])))
arb = []; paso = 6.2; gris = FO.mean(2)
def verde(x, y):
    u, v = int((x - 290) * 3), int((3330 - y) * 3)
    if not (6 < u < FO.shape[1] - 7 and 6 < v < FO.shape[0] - 7): return 0
    q = FO[v - 5:v + 6, u - 5:u + 6].reshape(-1, 3); r, g, b = q.mean(0); s = gris[v - 5:v + 6, u - 5:u + 6].std()
    if g < r * 1.02 or g < b * 1.06: return 0
    return 2 if r + g + b < 235 and s > 6 else 1 if s > 13 and r + g + b < 290 else 0
y = CAJA[1]
while y < CAJA[3]:
    x = CAJA[0]
    while x < CAJA[2]:
        a, b = x + rng.uniform(-2, 2), y + rng.uniform(-2, 2); x += paso
        if libre.contains(Point(a, b)):
            k = verde(a, b)
            if k: arb.append((a, b, k))
    y += paso
# en lo hondo del bosque basta un árbol de cada dos
T = np.array([(a, b) for a, b, k in arb]); lista = []
for q, (a, b, k) in enumerate(arb):
    n = int((np.hypot(T[:, 0] - a, T[:, 1] - b) < 13).sum()); hondo = n >= 12 and calz.distance(Point(a, b)) > 9 and vivas.distance(Point(a, b)) > 9
    if hondo and rng.random() < .45: continue
    lista += [round(a), round(b), 2 if hondo else 1 if n > 5 else 0]

# ───── salida ─────
r1 = lambda v: round(v, 1) + 0; r2 = lambda v: round(v, 2)
def polis(g, e=.1, amin=1.5):
    out = []
    for q in (g.geoms if hasattr(g, 'geoms') else [g]):
        if q.geom_type != 'Polygon' or q.area < amin: continue
        q = q.simplify(e)
        if q.is_empty or q.geom_type != 'Polygon': continue
        c = lambda R, ccw: [[r2(a), r2(b)] for a, b in (list(R.coords)[:-1] if R.is_ccw == ccw else list(R.coords)[::-1][:-1])]
        out.append([c(q.exterior, True), [c(h, False) for h in q.interiors if Polygon(h).area > .8]])
    return out
bordes = [[[r2(a), r2(b)] for a, b in R.simplify(.08).coords] for q in (calz.geoms if hasattr(calz, 'geoms') else [calz]) for R in [q.exterior, *q.interiors]]
obra = [[r1(z - float(np.mean([suelo(*p) for p in q.exterior.coords]))), color(q), [[r2(a), r2(b)] for a, b in (list(q.exterior.coords)[:-1] if q.exterior.is_ccw else list(q.exterior.coords)[::-1][:-1])], [[[r2(a), r2(b)] for a, b in list(h.exterior.coords)[:-1]] for h in H]] for q, z, H in OB]
quita = [b for b, o in B.items() if b not in FAC and ZONA.contains(Polygon(o[1]).buffer(0).centroid)]
s = lambda v: json.dumps(v, separators=(',', ':'), ensure_ascii=False)
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'eljardindata.js'), 'w') as f:
    f.write('/* Barrio El Jardín (Pereira), en metros del mapa del juego: calles y senderos de OpenStreetMap (© colaboradores, ODbL), cotas y plantas del IGAC 1:1.000, manzanas\n   trazadas sobre la foto aérea de Esri. Lo escribe tools/eljardin.py: no se edita a mano.\n   filas: [inicio, fin, 1 calle / 0 sendero, cubierta de cada casa (g gris, c clara, b blanca, a azul, r roja, t teja, - no hay), fondo de cada casa]\n   obra: [altura del techo, cubierta, planta, patios] · arb: x, y, clase (2 bosque hondo, 1 bosque, 0 suelto) · dz: decímetros que se suman al relieve cada %d m */\nexport const JAR = {\n' % P0)
    f.write('  zona: %s,\n' % s([[r1(a), r1(b)] for a, b in ZONA.exterior.coords[:-1]]))
    f.write('  ejes: [\n' + ',\n'.join('    ' + s([i, t, h, [[r1(a), r1(b)] for a, b in LineString(Q).simplify(.12).coords]]) for i, t, Q, h in ejes) + '],\n')
    f.write('  send: %s,\n' % s([[[r1(a), r1(b)] for a, b in P(i)] for i in send]))
    for k, g in (('asf', calz), ('anden', anden), ('sard', sard)): f.write('  %s: %s,\n' % (k, s(polis(g))))
    f.write('  bordes: %s,\n  canchas: %s,\n  parq: %s,\n  quita: %s,\n' % (s(bordes), s(CANCHAS), s(PARQ), s(quita)))
    f.write('  filas: [\n' + ',\n'.join('    ' + s(q) for q in FILAS) + '],\n  obra: [\n' + ',\n'.join('    ' + s(q) for q in obra) + '],\n')
    f.write('  arb: %s,\n' % s(lista))
    f.write('  dz: { x0: %d, y0: %d, p: %d, nx: %d, ny: %d, v: %s }\n};\n' % (CAJA[0], CAJA[1], P0, nx, ny, s([int(round(v * 10)) for v in Zf.ravel()])))
print(casas, 'casas en', len(FILAS), 'filas;', len(obra), 'plantas;', len(lista) // 3, 'árboles;', len(bien), 'de', len(pts), 'cotas; dz', Zf.min(), Zf.max(), '; calzada', round(calz.area), 'm2; ejes', len(ejes))
if len(sys.argv) > 2:
    k = 2; im = foto.resize((1120 * k, 600 * k)); d = ImageDraw.Draw(im, 'RGBA'); p = lambda R: [((a - 290) * k, (3330 - b) * k) for a, b in R]
    for g, c in ((calz, (60, 60, 90, 170)), (anden, (240, 230, 200, 170))):
        for e, H in polis(g): d.polygon(p(e), fill=c); [d.polygon(p(h), fill=(90, 160, 90, 90)) for h in H]
    for q in solidos: d.polygon(p(q.exterior.coords), outline=(255, 255, 0, 255))
    for q in OB: d.polygon(p(q[0].exterior.coords), outline=(255, 60, 60, 255))
    for q in PF.values(): d.polygon(p(q.exterior.coords), outline=(255, 0, 255, 255))
    for t, q in CANCHAS: d.polygon(p(q), outline=(0, 255, 255, 255))
    for i in range(0, len(lista), 3): u, v = p([lista[i:i + 2]])[0]; d.ellipse((u - 2, v - 2, u + 2, v + 2), fill=[(120, 255, 120, 255), (0, 220, 0, 255), (0, 120, 0, 255)][lista[i + 2]])
    d.line(p(ZONA.exterior.coords), fill=(255, 0, 255, 255), width=2); im.save(sys.argv[2], quality=88)
