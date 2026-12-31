"""La Castellana (Dosquebradas): el barrio entre la avenida Simón Bolívar, la calle 64 y la quebrada La Soledad. Escribe src/gfx/castellanadata.js en metros del juego.
· Foto aérea de Esri (3 px/m): sobre ella se trazaron a mano edificios, bodegas, patios, calzadas y separador (ED, PATIOS, los perfiles de la avenida). No se guarda.
· IGAC 1:1.000: plantas y alturas (capa 13) con que se cotejó cada trazo, y cotas de sardineles, zonas duras y quebrada (8, 9, 14, 15), con las que se corrige el relieve.
  El relieve del juego y el del IGAC no arrancan de la misma cota en el extremo sur (el tramo de simonbolivar.js va 6 m más alto): SUBE reparte esa diferencia.
· OpenStreetMap (© colaboradores, ODbL): el límite del barrio y los nombres de las vías. · Juego (base.json): edificios del mapa y relieve cada 10 m.
uso: python3 tools/castellana.py carpeta [revision.jpg]   (carpeta con ig/capa8, 9, 13, 14, 15.json, base.json y aerea.jpg [desde (6180, 6900)])"""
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
lee = lambda n: json.load(open(os.path.join(C, n)))
# ───── la avenida, en su propio sistema: s metros hacia el nororiente, o metros hacia el suroriente ─────
A0 = (6309, 6549); T = (145 / 272.745, 231 / 272.745); N = (T[1], -T[0])
so = lambda s, o: (A0[0] + T[0] * s + N[0] * o, A0[1] + T[1] * s + N[1] * o)
a_so = lambda x, y: ((x - A0[0]) * T[0] + (y - A0[1]) * T[1], (x - A0[0]) * N[0] + (y - A0[1]) * N[1])
def tab(P, s): return float(np.interp(s, [p[0] for p in P], [p[1] for p in P]))
KSE = [(-46, 15.9), (-26, 12.8), (0, 11.6), (30, 10.3), (60, 9.4), (90, 9), (120, 7.8), (160, 6.7), (200, 5.6), (250, 4.6), (270, 4), (292, 2.8)]
MSE = [(-8, 4.6), (4, 3.6), (28, 2.8), (56, 2.2), (100, 1.1), (130, .3), (170, 0), (200, -.6), (250, -1.3), (292, -3.6)]
MNO = [(-8, 3.4), (4, -1.8), (28, -2.6), (56, -3.2), (108, -4), (125, -6), (192, -6.2), (225, -7.4), (270, -7.6), (292, -5.8)]
KNO = [(-46, -.6), (-26, -3.2), (-8, -4.6), (0, -6.9), (55, -7.1), (108, -7.9), (125, -10.2), (192, -10.1), (225, -11.4), (270, -11.6), (292, -12.4)]
SA, SB = -46, 291
def banda(p, q, a, b, m=4):
    S = [a + (b - a) * k / max(1, math.ceil((b - a) / m)) for k in range(max(1, math.ceil((b - a) / m)) + 1)]
    return Polygon([so(s, tab(p, s)) for s in S] + [so(s, tab(q, s)) for s in S[::-1]]).buffer(0)
MED = unary_union([banda(MNO, MSE, -8, 28), banda(MNO, MSE, 56, SB), Polygon([so(-46, 8.8), so(-46, 10.3), so(-36, 9.4)])]).buffer(-.6).buffer(.6)
# ───── las demás vías: nombre, medio ancho, eje ─────
EJES = [('calle 64', 3.4, [(6455, 6775.6), (6461.5, 6772.3), (6480.4, 6762), (6504.4, 6747.8), (6520.4, 6739.3), (6542.6, 6729), (6584.2, 6708.4), (6610.7, 6696), (6633.2, 6685), (6646, 6679), (6661, 6672)]),
  ('pasaje', 1.9, [(6519.8, 6737.5), (6510.2, 6720.6), (6502, 6706.6), (6494, 6694.2), (6488.6, 6685.6)]),
  ('calle 61', 2.9, [(6376.5, 6643), (6386, 6637.4), (6402, 6627.6), (6413, 6619)])]
NUEVA = [(6639, 6684), (6631, 6670), (6621, 6655), (6612, 6641), (6606, 6628), (6603.4, 6614), (6603, 6600), (6602, 6586), (6603.4, 6577), (6608.4, 6570), (6618, 6565), (6640, 6559.5), (6650, 6554), (6660, 6543), (6666, 6530), (6669, 6519), (6667.4, 6509)]
CREEK = [(6317, 6516.5), (6337, 6505), (6358, 6498), (6367, 6501), (6385, 6520), (6405, 6535), (6432, 6544), (6434, 6554), (6432, 6565), (6436, 6572), (6446, 6582), (6457, 6584.5), (6488, 6576), (6514, 6571.5), (6535, 6576), (6555, 6581), (6585, 6592.5), (6603, 6598), (6616, 6602), (6622, 6612.5), (6628, 6626), (6634, 6637), (6640, 6646), (6646, 6651), (6652, 6645), (6656, 6633)]
ARROYO = [(6456, 6628), (6465, 6625), (6470, 6618), (6474, 6609), (6483, 6602), (6494, 6597), (6500, 6588), (6502, 6575)]
ZONA = Polygon([so(SA, -3.5), so(-26, -6), so(-6, -8.5), so(-1, -15), so(108, -16), so(123, -14), so(166, -15), so(292, -18), so(292, 6), (6474, 6777), (6492, 6764), (6512, 6752), (6521, 6750), (6532, 6766), (6552, 6754), (6579, 6741), (6594, 6735), (6622, 6722), (6630, 6700), (6646, 6687), (6668, 6675), (6670, 6640), (6664, 6625), (6642, 6619), (6628, 6607), (6612, 6594), (6614, 6578), (6624, 6569), (6648, 6562), (6668, 6545), (6678, 6522), (6676, 6508), (6659, 6508), (6655, 6530), (6640, 6550), (6610, 6558), (6592, 6572), (6588, 6582), (6560, 6564), (6510, 6558), (6458, 6568), (6444, 6534), (6410, 6522), (6380, 6502), (6362, 6485), (6330, 6492), so(-46, 24)]).buffer(0)
# ───── edificios. id, planta (el primer lado es el frente principal), altura, cubierta [color, forma: p plana, d dos aguas, u una agua hacia el frente], fachadas {lado: dibujo}, clase de muro ─────
ED = [
 # avenida, al sur de la calle 61
 ('a1', [so(-.5, 17.6), so(-8, 17.2), (6329.8, 6527.4), (6334, 6533.6)], 3.3, 'ru', {0: 'aserradero'}, 'mad'), ('a2', [(6331.2, 6552.2), (6326.2, 6542.6), (6340, 6534.6), (6346.4, 6543.6)], 6, 'fd', {0: 'blancavent'}, 'bla'),
 ('a3', [(6336.9, 6561.1), (6331.4, 6552.4), (6349.6, 6542.4), (6354, 6552.6)], 6.3, 'fd', {0: 'blancabalcon', 3: 'costado'}, 'bla'), ('a4', [(6359.8, 6550.2), (6354.2, 6552.4), (6350, 6542.8), (6356, 6540)], 4.2, 'mu', {}, 'bla'), ('a5', [(6351.8, 6525), (6356.5, 6536.4), (6362.7, 6533), (6358.2, 6520.8)], 3, 'md', {}, 'blo'), ('a6', [(6340.4, 6534.2), (6346.6, 6542.8), (6352.6, 6538), (6347, 6528.6)], 3.4, 'gu', {}, 'blo'),
 ('b2', [(6356.9, 6591.6), (6350.6, 6580.2), (6369.6, 6570.6), (6374.8, 6582.6)], 6.6, 'fp', {0: 'cremaventanas', 3: 'costadolad'}, 'cre'), ('b1', [(6350.4, 6580), (6346.2, 6572.2), (6365.4, 6562.8), (6369.4, 6570.4)], 6.2, 'fp', {0: 'cremabalcon', 1: 'costado'}, 'cre'), ('b3', [(6371.6, 6575.2), (6375, 6582.4), (6379.6, 6579.6), (6376, 6572.4)], 3, 'mu', {}, 'blo'),
 ('c1', [(6365.2, 6604.6), (6361.1, 6596.4), (6379.6, 6587.6), (6384, 6594.6)], 4.4, 'rd', {0: 'bodegaroja'}, 'lad'), ('c2', [(6379.2, 6580.8), (6385.8, 6594), (6400.4, 6586.2), (6395.8, 6572.4)], 4.8, 'rd', {}, 'lad'), ('c3', [(6365.2, 6610.6), (6363, 6606.2), (6388.8, 6592.8), (6391.2, 6596.8)], 3.2, 'gu', {0: 'localbajo'}, 'blo'),
 ('d1', [(6369.2, 6618), (6365.4, 6611.2), (6386.6, 6599.8), (6390.4, 6606.6)], 8.9, 'fp', {0: 'angosta', 1: 'costado', 3: 'costado'}, 'bla'), ('d2', [(6380.2, 6631.4), (6370.4, 6618), (6388.8, 6607.8), (6396.4, 6621.4)], 6.2, 'fp', {0: 'tiendasblancas', 3: 'costado'}, 'bla'), ('d3', [(6384.6, 6634.2), (6381, 6631.6), (6396.6, 6621.6), (6400, 6624.4)], 3.1, 'ru', {0: 'miscelanea', 3: 'talleres'}, 'blo'),
 ('d4', [(6400.2, 6624), (6396.6, 6621), (6388.9, 6606.9), (6391.8, 6605.6)], 3, 'ru', {3: 'talleres'}, 'blo'), ('d5', [(6408, 6597.9), (6395.6, 6604.9), (6393, 6600.3), (6405.4, 6593.2)], 3, 'ru', {0: 'talleres'}, 'blo'), ('d6', [(6417.6, 6592), (6409.6, 6596.6), (6406.2, 6591.4), (6414.2, 6586.8)], 3.6, 'mp', {0: 'talleres'}, 'bla'),
 ('e1', [(6397.3, 6609.1), (6402.4, 6618.3), (6414.6, 6611.5), (6409.7, 6602.2)], 3.3, 'rd', {2: 'talleres', 0: 'talleres'}, 'mad'),
 ('f1', [(6392.7, 6651.4), (6385.8, 6639.2), (6394.6, 6636.8), (6401.4, 6646)], 5.6, 'fp', {0: 'esquina61', 1: 'puertas61'}, 'bla'), ('f2', [(6394.8, 6636.8), (6403.2, 6631.8), (6407.4, 6637), (6399, 6642.8)], 3.2, 'ru', {0: 'talleres'}, 'blo'), ('f3', [(6403.4, 6631.7), (6420.5, 6620.6), (6424.5, 6625.6), (6407.6, 6636.9)], 3.4, 'mu', {0: 'talleres'}, 'blo'), ('f4', [(6420.7, 6620.5), (6433.4, 6611.4), (6438, 6616.4), (6424.7, 6625.5)], 3.3, 'ru', {0: 'talleres'}, 'blo'), ('f5', [(6433.6, 6611.2), (6448, 6600), (6452.8, 6604), (6438.2, 6616.2)], 3.3, 'ru', {0: 'talleres'}, 'blo'),
 ('g1', [(6411.8, 6581.2), (6408.5, 6575.3), (6424.2, 6567), (6427.4, 6572.8)], 3.4, 'td', {3: 'talleres'}, 'lad'), ('g2', [(6399.4, 6579.6), (6402.6, 6584.4), (6410, 6579.6), (6407.4, 6575.4)], 2.9, 'gu', {}, 'blo'),
 # avenida, del lote al costado de la calle 64
 ('h1', [(6419.1, 6697.1), (6409.8, 6680.9), (6421.6, 6675), (6431, 6690.8)], 20.4, 'tp', {0: 'vidrio', 1: 'vidriolado', 3: 'vidriolado'}, 'bla'), ('h2', [(6431.2, 6690.6), (6421.8, 6675), (6434, 6669.4), (6439.6, 6669.2), (6440.6, 6685.6)], 18.4, 'mp', {1: 'vidriolado', 4: 'vidriolado'}, 'bla'),
 ('h3', [(6443.6, 6682), (6440.4, 6669.2), (6458.4, 6650.8), (6466.4, 6660)], 5.2, 'gu', {3: 'muelles'}, 'blo'), ('h4', [(6477.8, 6649.4), (6466.6, 6659.6), (6458.8, 6651), (6472.6, 6636.6), (6479.6, 6643.8)], 4.6, 'mp', {0: 'muelles'}, 'bla'),
 ('i1', [(6421.4, 6703), (6418.6, 6698.2), (6431.8, 6691), (6434.6, 6696)], 5.4, 'gp', {0: 'bar', 3: 'costado'}, 'bla'), ('i2', [(6437.2, 6728.6), (6424.4, 6706.6), (6437.9, 6698.8), (6450.7, 6720.8)], 11.8, 'tp', {0: 'dental', 1: 'costado4', 2: 'rejilla', 3: 'costado4'}, 'bla'),
 ('j1', [(6444.8, 6739.2), (6440.2, 6730.6), (6448.4, 6726), (6453, 6734.6)], 6.2, 'gu', {0: 'garajeazul'}, 'blo'), ('j2', [(6449.4, 6747.8), (6444.9, 6739.4), (6453.1, 6734.8), (6457.6, 6743.2)], 6.6, 'gu', {0: 'rojoverde'}, 'bla'), ('j3', [(6454.5, 6758.8), (6449.9, 6750), (6461.2, 6743.8), (6466, 6752.6)], 8.9, 'fp', {0: 'amarillo3'}, 'bla'), ('j4', [(6459.3, 6767.4), (6454.7, 6759), (6473.3, 6748.7), (6478.2, 6757.5)], 9.2, 'fp', {0: 'esquina64', 3: 'esquina64b'}, 'cre'),
 # el corazón de bodegas
 ('r1', [(6453.7, 6735.3), (6460.4, 6745.8), (6480.6, 6734.8), (6473.6, 6722.2)], 6.6, 'rd', {}, 'lad'), ('r2', [(6451.6, 6722.4), (6455.2, 6733.6), (6473.2, 6721.6), (6463.6, 6706.8)], 6, 'fc', {}, 'blo'), ('r3', [(6481.6, 6734.4), (6490.8, 6727.6), (6474.6, 6701.8), (6464.8, 6706.6)], 6.3, 'fd', {}, 'blo'),
 ('s1', [(6447.6, 6705.4), (6470, 6682.2), (6486.6, 6683.6), (6464, 6705.8)], 4.8, 'fu', {0: 'muelles'}, 'blo'), ('s2', [(6470.2, 6682), (6508.4, 6642.2), (6520.6, 6649), (6486.8, 6683.4)], 5, 'fu', {0: 'muelles'}, 'blo'), ('s3', [(6508.6, 6642), (6545.8, 6603.6), (6554.8, 6612.6), (6520.8, 6648.8)], 5, 'fu', {0: 'muelles'}, 'blo'),
 # calle 64, costado sur, de occidente a oriente; y el pasaje
 ('n1', [(6482.8, 6754.4), (6478.4, 6757.4), (6473.6, 6748.6), (6478.2, 6746)], 5.7, 'gp', {0: 'casaverde'}, 'bla'), ('n2', [(6489.9, 6750.5), (6483, 6754.3), (6477.8, 6745.6), (6483.4, 6740.6)], 3.4, 'fu', {0: 'chatarreria'}, 'blo'), ('n3', [(6502, 6743.4), (6490.2, 6750.4), (6481.6, 6735), (6492.2, 6728.2)], 9, 'fp', {0: 'edificio64a'}, 'cre'), ('n4', [(6518, 6734.8), (6502.3, 6743.3), (6492.6, 6728), (6507.4, 6718.6)], 6.4, 'fp', {0: 'edificio64b', 3: 'pasajea'}, 'bla'),
 ('n5', [(6500.6, 6709.1), (6507.2, 6718.4), (6491.8, 6727.4), (6484.4, 6717.4)], 6.1, 'fp', {0: 'pasajeb'}, 'lad'), ('n6', [(6490.6, 6693.5), (6500.4, 6708.9), (6484.2, 6717), (6475.2, 6701.7)], 8.8, 'fp', {0: 'pasajec'}, 'bla'), ('n7', [(6486.6, 6686.9), (6490.4, 6693.2), (6475, 6701.2), (6473, 6699.6)], 5.4, 'fd', {0: 'pasajea'}, 'cre'),
 ('p1', [(6530, 6730), (6521.9, 6734.1), (6512.4, 6719), (6520, 6714.6)], 5.8, 'fd', {0: 'casa64', 1: 'pasajeb'}, 'cre'), ('p2', [(6512.3, 6718.8), (6503.3, 6704.4), (6512.4, 6698.4), (6519.8, 6714.4)], 3.4, 'fd', {0: 'pasajea'}, 'bla'), ('p3', [(6535, 6727.4), (6530.2, 6729.8), (6520.4, 6714.4), (6525.6, 6711.8)], 4.6, 'au', {0: 'portonazul'}, 'blo'), ('p4', [(6540.2, 6724.4), (6535.1, 6727.3), (6509.2, 6671), (6513.8, 6669.6)], 5.8, 'gu', {0: 'portongris'}, 'blo'), ('p5', [(6499.2, 6699.5), (6492.6, 6687.2), (6500, 6680.2), (6509.4, 6693)], 5.6, 'fd', {0: 'pasajeb'}, 'lad'), ('p6', [(6489.6, 6684.4), (6500, 6679.4), (6513.2, 6668.4), (6507.8, 6662.2)], 4.2, 'gu', {}, 'blo'),
 # la fábrica
 ('q1', [(6561.2, 6713.8), (6540.5, 6723.8), (6514.2, 6668.2), (6535, 6657.8)], 7, 'fn', {0: 'fabricaa', 1: 'fabricalado'}, 'gri'), ('q2', [(6582.3, 6703.6), (6561.3, 6713.8), (6539.2, 6666.4), (6560.4, 6656)], 7, 'fn', {0: 'fabricab', 3: 'fabricaeste'}, 'gri'), ('q3', [(6535, 6657.6), (6514.2, 6668), (6508.6, 6661.8), (6521, 6649.2), (6530.6, 6638.4), (6536, 6654)], 6.6, 'fp', {}, 'gri'), ('q4', [(6558.6, 6654), (6544.4, 6661), (6532.6, 6636.4), (6545.6, 6625.6)], 8.2, 'fd', {}, 'gri'), ('q5', [(6549.6, 6632.8), (6561.4, 6638.4), (6565.8, 6628.8), (6555, 6613), (6546, 6623.6)], 4.4, 'gp', {0: 'talleres'}, 'blo'),
 ('k1', [(6598.4, 6688.4), (6583.8, 6692.4), (6568.7, 6640.6), (6575.6, 6637.6), (6583.2, 6650.8), (6589.6, 6664.6)], 4.4, 'fp', {4: 'talleres'}, 'blo'), ('k2', [(6608.4, 6685.8), (6598.6, 6688.4), (6589.8, 6664.6), (6597.2, 6661.2)], 4.6, 'ru', {3: 'talleres', 2: 'talleres'}, 'blo'), ('k3', [(6608.2, 6691.4), (6593.6, 6698.2), (6591.6, 6694), (6606.2, 6687.2)], 3.3, 'td', {0: 'casateja'}, 'bla'), ('k4', [(6582.6, 6694), (6578.6, 6695.8), (6574.2, 6686.6), (6578.4, 6684.6)], 3.2, 'tu', {}, 'lad'), ('k5', [(6577, 6637), (6583.4, 6650.4), (6588.3, 6648.1), (6583.8, 6637.8)], 3.3, 'gp', {2: 'talleres'}, 'blo'), ('k6', [(6591.2, 6632), (6595.4, 6640.6), (6602.3, 6636.7), (6597.6, 6628.4)], 3.6, 'gp', {1: 'talleres'}, 'blo'), ('k7', [(6572.4, 6628.3), (6576.2, 6636.3), (6597.4, 6627.4), (6595, 6619.4), (6578.4, 6617.6)], 5, 'fb', {0: 'talleres'}, 'blo'),
 # calle 64, costado norte: la bodega entre el prado y la cancha
 ('t1', [(6543.2, 6733.7), (6568.8, 6720.9), (6578, 6739.4), (6552.4, 6752.3)], 4.6, 'rd', {0: 'bodegamural', 1: 'costadolad'}, 'lad')]
# ───── patios y lotes: clase (gra: grava y tierra; con: concreto; pas: pasto; tie: tierra), contorno ─────
PATIOS = [('gra', [(6380, 6640), (6385.4, 6638.6), (6403, 6631.6), (6433, 6611), (6449, 6599), (6452, 6597), (6446, 6589), (6441, 6581), (6430, 6574.6), (6422, 6586), (6410, 6597.6), (6394, 6605), (6400.4, 6624.6), (6384.8, 6634.6), (6381, 6632)]),
  ('gra', [(6440.8, 6685.8), (6443.8, 6682.2), (6479.6, 6644), (6473, 6636.6), (6486, 6626), (6494, 6616), (6512, 6598), (6525, 6590.6), (6541, 6597), (6546, 6603.4), (6447.4, 6705.6), (6440, 6700), (6437.4, 6696.4)]), ('con', [(6421.6, 6703.2), (6424.2, 6706.4), (6437.6, 6698.6), (6440.6, 6700.4), (6447.4, 6705.4), (6450.6, 6720.6), (6452, 6722), (6463.4, 6706.6), (6447.6, 6705.4), (6440.6, 6686), (6431.4, 6691), (6434.8, 6696.2)]),
  ('gra', [(6579.4, 6654), (6589.8, 6664.4), (6597.4, 6661), (6608.6, 6685.8), (6611, 6689), (6630.4, 6680), (6627, 6671), (6617, 6655.6), (6604, 6640), (6598.4, 6628.4), (6590.4, 6631.6), (6584, 6638), (6588.4, 6648)]), ('con', [(6582.8, 6703), (6593.2, 6698), (6591.4, 6694), (6583.6, 6692.6), (6579, 6697)]), ('gra', [(6560.6, 6655.8), (6574, 6685), (6583, 6692), (6568.6, 6640.8), (6563.6, 6638.6), (6555, 6642)]), ('gra', [(6500, 6680), (6509.6, 6693), (6513.8, 6698), (6520.2, 6713.6), (6525.4, 6711.6), (6508.4, 6670.8)]),
  ('pas', [(6499.6, 6699.8), (6503.2, 6704), (6512.4, 6698.2), (6509.4, 6693.4)]), ('gra', [(6358.4, 6591.4), (6361, 6596.2), (6379.4, 6587.4), (6382, 6585), (6379.4, 6580.4), (6375, 6582.8)]), ('con', [(6342.8, 6565.8), (6346, 6572), (6365.4, 6562.6), (6363, 6556)]), ('con', [(6337.4, 6561), (6342.6, 6565.6), (6363, 6555.8), (6360, 6550.4)]), ('gra', [(6400.6, 6586), (6399, 6579.4), (6407.4, 6575.2), (6424, 6566.8), (6420, 6561), (6397, 6571.6)]),
  ('gra', [so(129.5, 7.6), so(129.5, 16.4), so(163.5, 14.6), so(164, 6.6)]), ('gra', [so(116, 8.2), so(116, 16.6), so(129.6, 16.6), so(129.6, 7.6)])]
LOTE = Polygon([so(131, 16.6), so(163.6, 14.8), (6421.6, 6674.6), (6434, 6669), (6440, 6668.8), (6472, 6636.2), (6486, 6625.4), (6494, 6615.4), (6512, 6597), (6500, 6586), (6474, 6588), (6454, 6599), (6453.4, 6604.4), (6424.8, 6626), (6401.8, 6646.4)])
PRADO = [(6523.6, 6746.8), (6541.6, 6735.6), (6550.6, 6752.4), (6532.4, 6763.4)]
CANCHA = [(6590, 6730), (6610.4, 6719.6), (6604.8, 6706.6), (6582.8, 6718.2)]

F3 = np.asarray(Image.open(os.path.join(C, 'aerea.jpg')).convert('RGB')).astype(float)
D = lee('base.json'); B = {o[0]: Polygon(o[1]).buffer(0) for o in D['o']}; G = np.array(D['g']); GH, GW = G.shape
def gz(x, y):
    u, v = min(GW - 1.001, max(0, (x - D['x0']) / 10)), min(GH - 1.001, max(0, (y - D['y0']) / 10)); a, b = int(u), int(v); u -= a; v -= b
    return (G[b][a] * (1 - u) + G[b][a + 1] * u) * (1 - v) + (G[b + 1][a] * (1 - u) + G[b + 1][a + 1] * u) * v
ccw = lambda P: Polygon(P).exterior.is_ccw
EDI = []
for i, P, h, r, F, m in ED:
    P = [tuple(p) for p in P]; n = len(P)
    if not ccw(P): P = P[::-1]; F = {(n - 2 - k) % n: v for k, v in F.items()}
    q = Polygon(P); assert q.is_valid, i; EDI.append((i, P, h, r, F, m, q))
masa = unary_union([e[6] for e in EDI])
for a in range(len(EDI)):
    for b in range(a):
        s = EDI[a][6].intersection(EDI[b][6]).area
        if s > 1.5: print('se montan', EDI[a][0], EDI[b][0], round(s, 1))
cz = {n: LineString(L).buffer(h, cap_style=2, join_style=1) for n, h, L in EJES}
aven = banda(KNO, KSE, SA, SB)
zS = unary_union([Polygon([so(-46, 13), so(272, 0), (6457, 6778), (6520, 6742), (6612, 6697), (6634, 6686), (6612, 6590), (6560, 6564), (6458, 6568), (6410, 6522), (6330, 6492)]).buffer(0), Polygon(PRADO), Polygon(CANCHA).buffer(5)])
quita = [b for b, q in B.items() if q.area > 1 and (q.intersection(zS).area > .3 * q.area or q.intersection(masa).area > .2 * q.area)]
vec = unary_union([q for b, q in B.items() if b not in set(quita)])
# bocas de las calles que llegan a la avenida por el noroccidente y a la calle 64 por el norte (ejes de OpenStreetMap)
BOCAS = [[(6309, 6549), (6247, 6586)], [(6337, 6598), (6279, 6634)], [(6367, 6649), (6338, 6666)], [(6395, 6697), (6366, 6715)], [(6425, 6746), (6362, 6779)], [(6454, 6796), (6393, 6831)], [(6513, 6746), (6550, 6804)], [(6616, 6695), (6645, 6746)]]
bocas = unary_union([LineString(q).buffer(3, cap_style=2).intersection(ZONA.buffer(1.5)) for q in BOCAS]).difference(vec.buffer(.6))
calz = unary_union([aven, cz['calle 64'], bocas]).buffer(1.5).buffer(-1.5).difference(MED).difference(vec.buffer(.6)).difference(masa.buffer(.5)).buffer(-.4).buffer(.4)
patio = {}
usado = unary_union([calz.buffer(.16), masa])
con = unary_union([cz['pasaje'], cz['calle 61']] + [Polygon(p).buffer(0) for k, p in PATIOS if k == 'con'])
# andenes: el frente de la avenida hasta las casas, y los dos costados de la calle 64
apr = unary_union([banda(KSE, [(-46, 17.6), (-9, 17.4), (28, 19), (62, 19), (114, 19), (130, 9.6), (164, 8.4), (166, 18), (272, 16), (292, 5)], -34, 274), banda([(-46, -3), (-26, -5.4), (-8, -7), (0, -14.5), (292, -17)], KNO, SA, SB)])
apr = unary_union([apr.intersection(ZONA.buffer(2)), LineString(EJES[0][2]).buffer(5.4, cap_style=2).intersection(box(6456, 6660, 6646, 6790))])
anden = apr.difference(usado).difference(vec.buffer(.15)).difference(unary_union([Polygon(p).buffer(0) for k, p in PATIOS])).difference(cz['calle 61']).buffer(-.2).buffer(.2)
via = LineString(NUEVA).buffer(4.3, cap_style=2, join_style=1).difference(calz.buffer(.2))
via = unary_union([via, Polygon([(6632, 6681), (6646, 6677), (6640, 6660), (6628, 6640), (6614, 6632), (6608, 6634), (6620, 6652)])]).difference(calz.buffer(.2)).buffer(0)
hecho = unary_union([usado, anden]); PT = {}
for k in ('con', 'gra', 'pas'):
    g = con if k == 'con' else unary_union([Polygon(p).buffer(0) for q, p in PATIOS if q == k]); g = g.difference(hecho).difference(via).buffer(-.05).buffer(.05); PT[k] = g; hecho = hecho.union(g)
PT['tie'] = via.difference(hecho); hecho = hecho.union(PT['tie']); PT['lot'] = unary_union([LOTE.buffer(0), Polygon(PRADO)]).difference(hecho.buffer(.05))
sard = unary_union([calz.buffer(.16).difference(calz), MED.difference(MED.buffer(-.18))]).difference(masa)

# ───── relieve ─────
P0 = 4; b = ZONA.buffer(8).bounds; CAJA = (int(b[0] // 4 * 4), int(b[1] // 4 * 4), int(b[2] // 4 * 4 + 4), int(b[3] // 4 * 4 + 4)); nx, ny = (CAJA[2] - CAJA[0]) // P0 + 1, (CAJA[3] - CAJA[1]) // P0 + 1
SUBE = [(-60, 6.7), (-40, 6.4), (0, 4.2), (50, 2.6), (120, 1.4), (300, 1)]; sube = lambda x, y: tab(SUBE, a_so(x, y)[0])
pts = []; zb = prep(ZONA.buffer(10))
for n, w in ((8, 3), (9, 3), (14, 2), (15, 2)):
    for e in lee('ig/capa%d.json' % n):
        g = e['geometry']
        for R in g.get('paths') or g.get('rings') or []:
            for a, b in zip(R, R[1:]):
                if a[2] < 1000 or b[2] < 1000: continue
                l = math.dist((X(a[0]), Y(a[1])), (X(b[0]), Y(b[1]))); m = max(1, int(l / 4))
                for k in range(m):
                    t = k / m; x = X(a[0] + (b[0] - a[0]) * t); y = Y(a[1] + (b[1] - a[1]) * t); z = a[2] + (b[2] - a[2]) * t
                    if CAJA[0] < x < CAJA[2] and CAJA[1] < y < CAJA[3] and zb.contains(Point(x, y)): pts.append((x, y, z + sube(x, y) - gz(x, y), w))
A = np.array(pts); cel = defaultdict(list)
for k, p in enumerate(A): cel[(int(p[0] // 10), int(p[1] // 10))].append(k)
bien = []
for k, p in enumerate(A):
    i, j = int(p[0] // 10), int(p[1] // 10); V = [q for a in (-1, 0, 1) for b in (-1, 0, 1) for q in cel.get((i + a, j + b), [])]; m = np.median(A[V, 2])
    if abs(p[2] - m) < 3 and abs(p[2]) < 12: bien.append(tuple(p))
K = nx * ny; idx = lambda i, j: j * nx + i; I, J, V = [], [], []
def fila(L, w):
    for a, va in L:
        for b, vb in L: I.append(a); J.append(b); V.append(va * vb * w)
for j in range(ny):
    for i in range(nx):
        if 0 < i < nx - 1: fila([(idx(i - 1, j), 1), (idx(i, j), -2), (idx(i + 1, j), 1)], 1)
        if 0 < j < ny - 1: fila([(idx(i, j - 1), 1), (idx(i, j), -2), (idx(i, j + 1), 1)], 1)
        fila([(idx(i, j), 1)], .002)
rh = np.zeros(K)
for x, y, d, w in bien:
    u, v = (x - CAJA[0]) / P0, (y - CAJA[1]) / P0; i, j = min(nx - 2, int(u)), min(ny - 2, int(v)); u -= i; v -= j
    L = [(idx(i, j), (1 - u) * (1 - v)), (idx(i + 1, j), u * (1 - v)), (idx(i, j + 1), (1 - u) * v), (idx(i + 1, j + 1), u * v)]; fila(L, .12 * w)
    for a, va in L: rh[a] += va * d * .12 * w
dz = spsolve(coo_matrix((V, (I, J)), shape=(K, K)).tocsr(), rh).reshape(ny, nx)
def bil(F, x, y):
    u, v = min(nx - 1.001, max(0, (x - CAJA[0]) / P0)), min(ny - 1.001, max(0, (y - CAJA[1]) / P0)); i, j = int(u), int(v); u -= i; v -= j
    return (F[j][i] * (1 - u) + F[j][i + 1] * u) * (1 - v) + (F[j + 1][i] * (1 - u) + F[j + 1][i + 1] * u) * v
peso = lambda x, y: min(1, ZONA.exterior.distance(Point(x, y)) / 9) if ZONA.contains(Point(x, y)) else 0
def sua(L, paso=3):
    g = LineString(L); n = max(2, int(g.length / paso)); return [g.interpolate(k / n, normalized=True).coords[0] for k in range(n + 1)]
perf = []
for L, h, v in [([so(s, (tab(KNO, s) + tab(KSE, s)) / 2) for s in range(SA, SB + 1, 4)], 11.5, 60)] + [(sua(q), h + 1.4, 25) for n, h, q in EJES] + [(sua(NUEVA), 5, 30)]:
    z = np.array([gz(*p) + bil(dz, *p) * min(1, peso(*p) * 1.4) for p in L])
    for _ in range(v): z[1:-1] = (z[:-2] + 2 * z[1:-1] + z[2:]) / 4
    perf.append((np.array(L), z, h))
Zf = np.zeros((ny, nx))
for j in range(ny):
    for i in range(nx):
        x, y = CAJA[0] + i * P0, CAJA[1] + j * P0; f = peso(x, y)
        if f <= 0: continue
        z = gz(x, y) + dz[j][i]; sw = sz = mx = 0
        for R, zz, h in perf:
            d = np.hypot(R[:, 0] - x, R[:, 1] - y); k = int(d.argmin()); q = d[k] - h
            if q < 7: w = 1 if q <= 0 else (1 - q / 7) ** 2 * (1 + 2 * q / 7); ww = (w + 1e-4) / (d[k] + .5) ** 2; sw += ww; sz += ww * zz[k]; mx = max(mx, w)
        if mx: z += (sz / sw - z) * mx
        Zf[j][i] = (z - gz(x, y)) * f * f * (3 - 2 * f)
suelo = lambda x, y: gz(x, y) + bil(Zf, x, y)

# el agua baja pareja de oriente a occidente
LQ = LineString(CREEK).length; cota_q = [[x, y, round(1454.2 + 3 * LineString(CREEK).project(Point(x, y)) / LQ, 2)] for x, y in CREEK]

# ───── árboles, de la foto ─────
rng = np.random.default_rng(64); no = prep(unary_union([hecho.buffer(1.3), masa.buffer(1.6), calz.buffer(2), vec.buffer(1.5), MED.buffer(1), LineString(CREEK).buffer(1.6), Polygon(CANCHA).buffer(7), via.buffer(1), LOTE.buffer(0).buffer(-3)])); zo = prep(ZONA); gris = F3.mean(2); arb = []
def verde(x, y):
    u, v = int((x - 6180) * 3), int((6900 - y) * 3); q = F3[v - 5:v + 6, u - 5:u + 6].reshape(-1, 3); r, g, b = q.mean(0); s = gris[v - 5:v + 6, u - 5:u + 6].std()
    return 0 if g < r * 1.02 or g < b * 1.06 else 2 if r + g + b < 250 and s > 4 else 1 if s > 12 and r + g + b < 300 else 0
for y in np.arange(CAJA[1], CAJA[3], 5):
    for x in np.arange(CAJA[0], CAJA[2], 5):
        a, b = x + rng.uniform(-1.8, 1.8), y + rng.uniform(-1.8, 1.8)
        if zo.contains(Point(a, b)) and not no.contains(Point(a, b)):
            k = verde(a, b)
            if k: arb += [round(a), round(b), k]

# ───── salida ─────
r1 = lambda v: round(v, 1) + 0; r2 = lambda v: round(v, 2) + 0
def polis(g, e=.06, amin=1.5):
    out = []
    for q in (g.geoms if hasattr(g, 'geoms') else [g]):
        if q.geom_type != 'Polygon' or q.area < amin: continue
        q = q.simplify(e)
        if q.is_empty or q.geom_type != 'Polygon': continue
        c = lambda R, d: [[r2(a), r2(b)] for a, b in (list(R.coords)[:-1] if R.is_ccw == d else list(R.coords)[::-1][:-1])]
        out.append([c(q.exterior, True), [c(h, False) for h in q.interiors if Polygon(h).area > .8]])
    return out
bordes = [[[r2(a), r2(b)] for a, b in R.simplify(.05).coords] for q in (calz.geoms if hasattr(calz, 'geoms') else [calz]) if q.area > 1.5 for R in [q.exterior, *q.interiors]]
# sin sardinel atravesado donde la calzada sigue fuera de la zona
tapas = unary_union([LineString([so(SA, -6), so(SA, 22)]), LineString([so(SB, -20), so(SB, 8)]), LineString([(6657.5, 6665), (6664.5, 6679)])] + [LineString(q).buffer(3.3, cap_style=2).intersection(ZONA.buffer(1.5).exterior.buffer(.1)) for q in BOCAS]).buffer(.7)
bordes = [[[r2(a), r2(b)] for a, b in g.coords] for q in bordes for m in [LineString(q).difference(tapas)] for g in (m.geoms if hasattr(m, 'geoms') else [m]) if g.length > .3]
s = lambda v: json.dumps(v, separators=(',', ':'), ensure_ascii=False)
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'castellanadata.js'), 'w') as f:
    f.write('/* La Castellana (Dosquebradas), en metros del mapa del juego: trazado a mano sobre la foto aérea de Esri, cotejado con las plantas y cotas del IGAC 1:1.000 y con\n   OpenStreetMap (© colaboradores, ODbL). Lo escribe tools/castellana.py: no se edita a mano.\n   ed: [id, altura, cubierta, clase de muro, planta, {lado: fachada}] · piso: clase → [contorno, huecos] · arb: x, y, clase · dz: decímetros que se suman al relieve cada %d m */\nexport const CAS = {\n' % P0)
    f.write('  zona: %s,\n  av: %s,\n' % (s([[r1(a), r1(b)] for a, b in ZONA.exterior.coords[:-1]]), s({'a': A0, 't': [round(v, 5) for v in T], 'kse': KSE, 'mse': MSE, 'mno': MNO, 'kno': KNO, 'sa': SA, 'sb': SB})))
    f.write('  ejes: %s,\n  nueva: %s,\n  creek: %s,\n  arroyo: %s,\n' % (s(EJES), s(NUEVA), s(cota_q), s(ARROYO)))
    f.write('  asf: %s,\n  anden: %s,\n  sard: %s,\n  med: %s,\n  bordes: %s,\n' % tuple(s(v) for v in (polis(calz), polis(anden), polis(sard, .03, .2), polis(MED.buffer(-.16)), bordes)))
    f.write('  piso: {%s},\n' % ', '.join('%s: %s' % (k, s(polis(v))) for k, v in PT.items()))
    f.write('  cancha: %s, prado: %s, lote: %s,\n  quita: %s,\n' % (s(CANCHA), s(PRADO), s([[r1(a), r1(b)] for a, b in LOTE.exterior.coords[:-1]]), s(quita)))
    f.write('  ed: [\n' + ',\n'.join('    ' + s([i, h, r, m, [[r2(a), r2(b)] for a, b in P], F]) for i, P, h, r, F, m, q in EDI) + '],\n')
    f.write('  arb: %s,\n  dz: { x0: %d, y0: %d, p: %d, nx: %d, ny: %d, v: %s }\n};\n' % (s(arb), CAJA[0], CAJA[1], P0, nx, ny, s([int(round(v * 10)) for v in Zf.ravel()])))
print(len(EDI), 'edificios;', len(quita), 'del mapa fuera;', len(arb) // 3, 'árboles;', len(bien), 'de', len(pts), 'cotas; dz', round(Zf.min(), 1), round(Zf.max(), 1), '; calzada', round(calz.area), 'm2')
print('avenida', [(int(s_), round(suelo(*so(s_, 3)), 1)) for s_ in range(-44, 290, 24)]); print('calle 64', [round(suelo(*p), 1) for p in EJES[0][2]]); print('vía nueva', [round(suelo(*p), 1) for p in NUEVA]); print('quebrada', [round(suelo(*p), 1) for p in CREEK])
if len(sys.argv) > 2:
    im = Image.open(os.path.join(C, 'aerea.jpg')).convert('RGB').crop((300, 300, 1530, 1230)); d = ImageDraw.Draw(im, 'RGBA'); p = lambda R: [((a - 6280) * 3, (6800 - b) * 3) for a, b in R]
    for g, c in ((calz, (60, 60, 90, 150)), (anden, (240, 230, 200, 150)), (MED, (60, 200, 60, 110)), (PT['gra'], (200, 160, 90, 110)), (PT['con'], (220, 220, 220, 120)), (PT['tie'], (230, 150, 60, 110)), (PT['lot'], (120, 230, 60, 60))):
        for e, H in polis(g): d.polygon(p(e), fill=c, outline=(0, 0, 0, 160))
    for e in EDI: d.polygon(p(e[1]), outline=(255, 255, 0, 255)); d.text(p([e[6].centroid.coords[0]])[0], e[0], fill=(255, 255, 255, 255))
    for b, q in B.items():
        if b not in quita and q.geom_type == 'Polygon': d.polygon(p(q.exterior.coords), outline=(255, 0, 255, 200))
    for i in range(0, len(arb), 3): u, v = p([arb[i:i + 2]])[0]; d.ellipse((u - 2, v - 2, u + 2, v + 2), fill=(0, 255, 0, 255) if arb[i + 2] > 1 else (190, 255, 120, 255))
    d.line(p(ZONA.exterior.coords), fill=(255, 0, 255, 255), width=2); d.line(p(CREEK), fill=(0, 200, 255, 255), width=2); im.save(sys.argv[2], quality=88)
