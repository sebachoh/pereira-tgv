#!/usr/bin/env python3
"""Parque Consotá (Comfamiliar Risaralda, sector Galicia, Pereira): genera src/gfx/consotadata.js.

El parque queda fuera del mapa del juego, al sur de la franja de la avenida de Cerritos (tools/cerritos.py). Este anexo trae su propio
suelo de 5 m: x de -10280 a -9080 e y de 1260 a 2760, líneas todas de la malla lejana de 300 m.

  · Cartografía 1:1.000 del IGAC: cubiertas de las construcciones con su cota (capa 13), zonas duras (14: piscinas, playas, canchas,
    parqueaderos), bordes de vía y de sendero (8 y 9), cercas (10), drenajes (12) y el río Consota (15). De las cotas sale el suelo.
  · OpenStreetMap (© colaboradores, ODbL): calles de alrededor y casas que no trae el IGAC.
  · Foto aérea de Esri: qué es monte, prado o tierra (nivel 17) y, a mano sobre el nivel 19 (30 cm por píxel), ejes de vías y senderos y
    orillas de los lagos, a ±2 m.
  · Terrain Tiles (AWS Open Data), para el relieve donde el IGAC no tiene cotas.

Uso (numpy y Pillow):
    python3 tools/consota.py bajar DIR                             # descarga; se puede repetir: solo pide lo que falte
    python3 tools/consota.py DIR src/gfx/consotadata.js [control.png]
"""
import sys, os, json, math, glob, base64, urllib.parse
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from matecana import X, Y, LON, LAT, Dem, area, centro, dentro, dp, anillo, dm, delta, IGAC
import cerritos as C

AX0, AY0, AX1, AY1, P = -10280, 1260, -9080, 2760, 5
NX, NY = (AX1 - AX0) // P + 1, (AY1 - AY0) // P + 1
C.AX0, C.AY0, C.AX1, C.AY1 = AX0, AY0, AX1, AY1          # el recuadro de la foto
PARQUE = [(-10112, 1290), (-9905, 1290), (-9880, 1376), (-9690, 1376), (-9660, 1540), (-9440, 1552), (-9300, 1612), (-9120, 1612), (-9106, 1690), (-9215, 1812), (-9262, 1850), (-9318, 1962), (-9420, 1962), (-9438, 1925), (-9508, 1930), (-9530, 1938), (-9660, 1908), (-9700, 1862), (-9850, 1850), (-9925, 1742), (-9975, 1700), (-10062, 1622), (-10112, 1572)]
pt = lambda s: [tuple(float(v) for v in q.split(',')) for q in s.split()]

# vías de adentro: nombre, ancho, material y eje
VIAS = [
    ('entrada', 7, 'asf', '-9441.8,1988 -9449,1952 -9446,1928 -9443,1901 -9438.8,1877 -9434.6,1859 -9432.8,1838 -9435.2,1814 -9449,1796 -9470,1775 -9488,1757 -9506,1736 -9530,1715 -9551,1706 -9590,1700 -9629,1692.8'),
    ('recepcion', 6, 'asf', '-9401,1805 -9416,1787 -9440,1769 -9470,1742 -9494,1721 -9518,1701.8 -9542,1689.2 -9572,1680.8 -9608,1676 -9633.2,1673 -9648.8,1680.8 -9658.4,1689.2'),
    ('parq', 6.4, 'asf', '-9436.4,1872.8 -9422,1877 -9392,1910 -9362,1937 -9344,1949.6 -9329,1946 -9316.4,1928 -9320,1910 -9338,1892 -9362,1871 -9381.2,1850 -9392,1826 -9401,1805'),
    ('parq2', 6, 'asf', '-9422,1857.2 -9395,1881.2 -9365,1905.2 -9341,1928 -9336.8,1941.2'),
    ('hotel', 5, 'asf', '-9394.4,1815.8 -9380,1815.8 -9356,1815.2 -9338,1805 -9320,1787 -9308,1769 -9314,1748 -9326,1730 -9341,1706 -9362,1676 -9380,1655 -9393.2,1641.2 -9399.2,1632.8'),
    ('futbol', 4.6, 'tie', '-9339.2,1701.2 -9326,1710.8 -9308,1730 -9272,1763 -9239,1790 -9219.2,1799.6 -9207.2,1797.8 -9182,1772 -9152,1736 -9128,1694 -9117.8,1672.4'),
    ('principal', 7.4, 'asf', '-9629,1692.8 -9656,1691 -9680,1679 -9710,1655 -9740,1625 -9770,1598 -9800,1572.8 -9830,1547 -9860,1523 -9879.8,1506.8'),
    ('occidental', 6, 'con', '-9879.8,1506.8 -9896,1520 -9912.8,1523 -9924.8,1515.2 -9932,1490 -9948.8,1478.6 -9970.4,1481.6 -9981.8,1496 -9987.8,1520 -10010,1529 -10028,1539.2 -10039.4,1553 -10039.4,1566.8 -10022,1586 -9998,1607 -9980,1634 -9956,1652 -9932,1676 -9911,1700 -9890,1709 -9860,1715 -9824,1722.8 -9794,1733 -9770,1751 -9752,1775 -9728,1793 -9704,1814 -9680,1825.4 -9656,1826'),
    ('coliseo', 4.6, 'con', '-9656,1826 -9620,1820 -9602,1812.8 -9587,1810.4 -9576.8,1813.4'),
    ('coliseo2', 4, 'con', '-9615.2,1818.8 -9599,1821.2 -9588.8,1832 -9581,1850 -9572,1859'),
    ('guaduas', 4.6, 'con', '-9654.8,1825.4 -9644,1796 -9635,1760 -9632,1730 -9634.4,1697'),
    ('sur', 5, 'con', '-9882.8,1504.4 -9886.4,1484 -9887.6,1430 -9882.2,1395.2 -9869.6,1382 -9845,1378.4 -9818,1370 -9782,1379 -9740,1400 -9710,1421 -9689,1448 -9685.4,1484 -9685.4,1532 -9674,1540.4 -9650,1542.8 -9620,1545.2 -9578,1550 -9554,1544 -9524,1556 -9494,1556'),
    ('sur2', 3.4, 'tie', '-9866,1380.2 -9888.8,1376 -9902,1355 -9917,1319 -9932,1312.4 -9946.4,1318.4'),
    ('canchas', 5, 'con', '-9593,1671.2 -9593,1616 -9589.4,1596.8 -9566,1580 -9549.2,1566.8 -9527,1555.4'),
    ('palmas', 2.6, 'con', '-9549.2,1608.8 -9524,1619.6 -9494,1632.8 -9470,1643.6 -9460.4,1659.2'),
    ('driveway', 4.6, 'ado', '-9441.2,1758.2 -9410,1757 -9386,1760 -9374,1775 -9380,1793 -9393.2,1799 -9400.4,1802'),
    ('ukumari', 6, 'asf', '-9752,2000 -9800,1946 -9848,1892 -9872,1856 -9920,1838 -9956,1808 -9992,1790 -10028,1766 -10052,1742'),
]
SENDEROS = [
    '-9317,1888.4 -9320,1871 -9323,1853 -9329,1835 -9336.8,1824.8',
    '-9347,1887.2 -9332,1880 -9317.6,1877 -9302,1884.8',
    '-9350,1859 -9335,1854.2 -9323,1856',
    '-9320,1863.2 -9296,1866.8',
    '-9329,1835 -9308,1845.2 -9296,1850 -9281,1842.8 -9252.8,1838',
    '-9296,1850 -9288.8,1859.6',
    '-9336.8,1824.8 -9320,1820 -9290,1826 -9266,1824.8 -9258.2,1810.4',
    '-9336.8,1824.8 -9324.8,1812.8 -9312.8,1799 -9290,1802 -9276.8,1784 -9275.6,1772.6 -9304.4,1767.8',
    '-9351.2,1816.4 -9335,1822.4',
    '-9824,1721.6 -9833,1706 -9838.4,1697',
    '-9838.4,1697 -9860,1696.4 -9882.8,1691.6 -9896,1682 -9906.8,1673 -9912.8,1662.8',
    '-9838.4,1697 -9812,1705.4 -9782,1707.2 -9773,1728.8 -9746,1748 -9737,1741.4',
    '-9836,1656.8 -9860,1649 -9894.8,1639.4 -9903.2,1631.6 -9902,1611.2 -9918.8,1598.6 -9942.8,1587.2 -9969.8,1582.4',
    '-9969.8,1582.4 -9972.8,1616 -9971,1632.8 -9959,1643.6',
    '-9969.8,1582.4 -9978.8,1568 -9982.4,1538 -9979.4,1503.2 -9968,1492.4 -9951.2,1496 -9941,1514 -9933.2,1538 -9936.8,1562 -9948.8,1578.8',
    '-9732.8,1762.4 -9716,1766 -9695,1767.8 -9683,1755.2',
    '-9737,1727 -9707,1731.2 -9680,1737.2 -9650,1742 -9635.6,1743.2',
    '-9896,1741.4 -9882.8,1760 -9866,1778 -9848,1790',
    '-9860,1734.8 -9857,1745 -9848,1757 -9833,1763',
    '-9848,1805 -9824,1820 -9800,1835 -9782,1839.2 -9770,1829 -9761,1836.8 -9749,1826 -9737,1826 -9704,1850 -9689,1859 -9689,1871 -9680,1875.2 -9668,1871 -9671,1859 -9662,1846.4',
    '-9768.8,1778 -9759.2,1788.8 -9744.2,1803.2 -9719,1820 -9699.2,1833.2 -9689.6,1840.4',
    '-9980,1409 -9968,1400 -9944,1421 -9920,1439 -9910.4,1451.6',
    '-9926,1460 -9944,1448 -9962,1436',
    '-9911,1473.2 -9908,1442 -9908,1412 -9912.8,1382 -9926,1373 -9935,1355',
    '-9992,1400 -9986,1388 -9998,1370 -10016,1352 -10040,1349 -10049,1346 -10049,1331 -10037,1322 -10022,1328 -10004,1337 -9988.4,1343',
    '-9938,1395.2 -9942.8,1406',
    '-9926,1373 -9938,1388',
    '-9953,1400 -9935,1409',
    '-10082,1571 -10094,1556 -10094,1541 -10082,1536.8 -10067,1541 -10056.8,1526 -10044.8,1526 -10070,1508 -10032.8,1504.4 -10025,1490 -10038.8,1460 -10041.2,1442 -10031,1400 -10033.4,1364 -10044.8,1349',
    '-10082,1571 -10073,1580 -10056.8,1586 -10040,1601',
    '-9839,1611.2 -9830,1601 -9824,1586 -9827,1577.6',
    '-9803,1614.2 -9792.8,1608.8 -9780.8,1613',
    '-9857,1572.8 -9842,1559 -9831.2,1550',
    '-9629,1718 -9602,1732.4 -9584,1727 -9580.4,1713.2',
    '-9602,1732.4 -9576.8,1742',
    '-9569,1754 -9566,1764.2 -9524,1758.8',
    '-9434,1853 -9422,1839.2 -9400.4,1826',
    '-9807.8,1554.8 -9796.4,1520 -9788,1478 -9786.2,1412 -9794,1391.6 -9836,1389.2 -9876.8,1392.8 -9880.4,1379.6',
    '-9628.4,1652 -9628.4,1601.6 -9670.4,1600.4',
    '-9665,1598 -9665,1562 -9599,1561.4',
    '-9636.2,1599.2 -9636.2,1562',
    '-9554,1607 -9536,1596.8 -9522.8,1586',
]
# lagos: orilla y, si se sabe, la cota del agua (None: 35 cm por debajo de la orilla más baja)
LAGOS = {
    'botes': '-9908,1657 -9900,1662 -9897,1672 -9890,1677 -9882,1684 -9876,1690 -9868,1694 -9858,1697 -9838,1699 -9823,1700 -9817,1695 -9810,1690 -9802,1686 -9790,1690 -9787,1700 -9777,1703 -9772,1712 -9767,1722 -9757,1730 -9748,1737 -9742,1740 -9738,1735 -9733,1717 -9725,1710 -9721,1702 -9725,1693 -9730,1691 -9743,1690 -9753,1684 -9763,1680 -9775,1682 -9783,1682 -9785,1673 -9775,1666 -9773,1661 -9782,1658 -9793,1654 -9803,1656 -9813,1662 -9830,1658 -9852,1654 -9863,1651 -9877,1647 -9883,1642 -9900,1643 -9908,1650',
    'chalupas': '-9949,1640 -9945,1635 -9938,1632 -9927,1632.5 -9917,1629 -9908,1628 -9912,1622 -9920,1618 -9930,1610 -9935,1603 -9938,1597 -9947,1592 -9954,1586 -9960,1582.5 -9967,1585 -9971,1590 -9972,1597 -9969,1605 -9966,1613 -9962,1622 -9957,1628 -9954,1635',
    'pesca': '-9962.5,1575 -9957.5,1572 -9955,1567 -9949,1564 -9944,1558 -9941.7,1552 -9941,1547 -9945,1542.5 -9951,1542.5 -9956,1538 -9956.7,1532 -9954,1523 -9950,1518 -9952,1510 -9956,1503 -9957,1496 -9962.5,1495 -9968,1497 -9972.5,1502 -9968,1507 -9970,1513 -9976,1520 -9977,1527 -9975,1535 -9976,1542 -9969,1547 -9968,1553 -9971.7,1560 -9971.7,1568 -9968,1573',
    'humedal': '-9727.5,1738 -9717,1741.7 -9713,1753 -9693,1757 -9680,1752 -9668,1742 -9650,1741.7 -9643,1735 -9646,1720 -9653,1723 -9663,1731.7 -9680,1728 -9693,1724 -9702,1716.7 -9713,1712.5 -9720,1718 -9727,1721',
    'patos': '-9847.5,1804 -9838,1809 -9831,1804 -9832,1797.5 -9842,1794'}
ISLA = pt('-9715,1741.7 -9710,1750 -9697,1753 -9688,1750 -9687,1743 -9700,1737.5 -9710,1738')
# explanadas: zonas duras del IGAC que van a nivel, y las que solo salen de la foto, con sus metros de talud
NIVEL = {3713: 9, 4878: 7, 5622: 7, 5536: 7, 5612: 6, 5575: 6, 5619: 6, 5621: 6, 5620: 6, 3343: 7, 3342: 7, 3350: 9, 3347: 9, 3360: 11, 3366: 6, 5485: 6, 5560: 6, 3374: 8, 5617: 6}
OVALO = [(-9738 + 46.5 * math.cos(math.radians(a)), 1504.5 + (39 if math.sin(math.radians(a)) >= 0 else -39) + 46.5 * math.sin(math.radians(a))) for a in range(0, 360, 12)]
MANO = [(OVALO, 9), (pt('-9732,1594 -9672,1594 -9672,1634 -9732,1634'), 6), ([(-9820 + 17.5 * math.cos(k * math.pi / 8), 1773.5 + 17.5 * math.sin(k * math.pi / 8)) for k in range(16)], 6), (pt('-10022,1626 -10004,1622 -9986,1634 -9988,1652 -10004,1656 -10020,1646'), 6), (pt('-9641,1656 -9600,1656 -9600,1672 -9628,1686 -9641,1680'), 6), (pt('-9548,1592 -9525,1588 -9532,1566 -9549,1574'), 6), (pt('-9484,1571 -9472,1572 -9471,1584 -9479,1594'), 6)]


def bajar(d):
    for s in ('osm', 'igac', 'dem', 'esri'): os.makedirs(os.path.join(d, s), exist_ok=True)
    def igac(t):
        k, x, y = t; f = os.path.join(d, 'igac', 'd%d_%d_%d.json' % t)
        if os.path.exists(f): return
        q = dict(geometry='%f,%f,%f,%f' % (LON(x), LAT(y), LON(x + 400), LAT(y + 350)), geometryType='esriGeometryEnvelope', inSR=4326, outSR=4326, spatialRel='esriSpatialRelIntersects', outFields='*', returnZ='true', geometryPrecision=7, resultRecordCount=1000, f='json')
        r = C.pide(IGAC + '/%d/query?' % k + urllib.parse.urlencode(q), 20, 8); j = json.loads(r) if r else {'error': 1}
        if 'error' in j: print('falta', t); return
        json.dump(j['features'], open(f, 'w'))
    with ThreadPoolExecutor(6) as p: list(p.map(igac, [(k, x, y) for k in (13, 12, 10, 9, 8, 14, 15) for y in (1050, 1400, 1750, 2100, 2450) for x in (-10300, -9900, -9500, -9100)]))
    for i in range(3):
        for j in range(4):
            f = os.path.join(d, 'osm', 'c_%d_%d.json' % (i, j)); a, b = AX0 - 20 + i * 415, AY0 - 20 + j * 390
            if not os.path.exists(f):
                r = C.pide('https://api.openstreetmap.org/api/0.6/map.json?bbox=%.6f,%.6f,%.6f,%.6f' % (LON(a), LAT(b), LON(a + 415), LAT(b + 390)), 40)
                if r: json.dump(json.loads(r)['elements'], open(f, 'w'))
    foto = C.Foto(os.path.join(d, 'esri')); q = {foto.tes(x, y)[:2] for x in range(AX0 - 60, AX1 + 80, 60) for y in range(AY0 - 60, AY1 + 80, 60)}
    with ThreadPoolExecutor(4) as p: list(p.map(foto.baja, q))
    dem = Dem(os.path.join(d, 'dem'))
    for x in range(AX0 - 200, AX1 + 300, 200):
        for y in range(AY0 - 200, AY1 + 300, 200): dem.z(x, y)


def main(d, salida, png=None):
    import numpy as np
    from PIL import Image, ImageDraw
    def capa(n):
        D = {}
        for f in glob.glob(os.path.join(d, 'igac', 'd%d_*.json' % n)):
            for a in json.load(open(f)): D[a['attributes']['OBJECTID']] = a
        return {i: [[(X(p[0]), Y(p[1]), p[2] if len(p) > 2 else 0) for p in r] for r in ((a.get('geometry') or {}).get('rings') or (a.get('geometry') or {}).get('paths') or [])] for i, a in sorted(D.items())}
    ok = lambda z: z is not None and 1100 < z < 1400
    med = lambda v: sorted(v)[len(v) // 2]
    # ── suelo: relieve de las teselas corregido con las cotas del IGAC, a tres escalas
    dem = Dem(os.path.join(d, 'dem')); M = 200; gx0, gy0 = AX0 - M, AY0 - M; gnx, gny = (AX1 - AX0 + 2 * M) // P, (AY1 - AY0 + 2 * M) // P
    ys, xs = np.mgrid[0:gny, 0:gnx]; cz = np.array([[dem.z(gx0 + i * 20, gy0 + j * 20) for i in range(gnx // 4 + 2)] for j in range(gny // 4 + 2)])
    def bil(Q, fx, fy):
        i = np.clip(np.floor(fx).astype(int), 0, Q.shape[1] - 2); j = np.clip(np.floor(fy).astype(int), 0, Q.shape[0] - 2); u, v = np.clip(fx - i, 0, 1), np.clip(fy - j, 0, 1)
        return (Q[j, i] * (1 - u) + Q[j, i + 1] * u) * (1 - v) + (Q[j + 1, i] * (1 - u) + Q[j + 1, i + 1] * u) * v
    base = bil(cz, xs / 4, ys / 4); S1, N1 = np.zeros((gny, gnx)), np.zeros((gny, gnx)); CAP = {n: capa(n) for n in (8, 9, 10, 12, 13, 14, 15)}
    for n in (8, 9, 10, 12, 14):
        for R in CAP[n].values():
            for r in R:
                for p, q in zip(r, r[1:]):
                    if not (ok(p[2]) and ok(q[2])) or abs(p[2] - q[2]) > 8: continue
                    m = max(1, int(math.dist(p[:2], q[:2]) / 3))
                    for k in range(m + 1):
                        x, y, z = (p[c] + (q[c] - p[c]) * k / m for c in range(3)); i, j = int(round((x - gx0) / P)), int(round((y - gy0) / P))
                        if 0 <= i < gnx and 0 <= j < gny: S1[j, i] += z; N1[j, i] += 1
    hay = N1 > 0; R1 = np.where(hay, S1 / np.maximum(N1, 1) - base, 0); hay &= np.abs(R1) < 45
    def gauss(Q, sg):
        r = int(sg * 2.6 / P) + 1; k = np.exp(-(np.arange(-r, r + 1) * P) ** 2 / (2 * sg * sg)); Q = np.apply_along_axis(lambda v: np.convolve(v, k, 'same'), 1, Q); return np.apply_along_axis(lambda v: np.convolve(v, k, 'same'), 0, Q)
    m0 = hay.astype(float); g = gauss(R1 * m0, 30) / np.maximum(gauss(m0, 30), 1e-6); hay &= np.abs(R1 - g) < 5; m0 = hay.astype(float)
    s1, w1, s2, w2, s3, w3 = gauss(R1 * m0, 8), gauss(m0, 8), gauss(R1 * m0, 45), gauss(m0, 45), gauss(R1 * m0, 170), gauss(m0, 170)
    reg = (s2 + s3 * .002) / (w2 + w3 * .002 + 1e-4); HF = base + (s1 + reg * .1) / (w1 + .1); o = M // P; H = HF[o:o + NY, o:o + NX].copy()
    XX, YY = np.meshgrid(np.arange(NX) * P + AX0, np.arange(NY) * P + AY0)
    print('suelo: %d nodos con cota, corrección media %.1f m' % (hay.sum(), float(np.mean(R1[hay]))))
    suelo = lambda x, y: float(bil(H, np.array([(x - AX0) / P]), np.array([(y - AY0) / P]))[0])
    # máscaras a 1 m, para distancias y rellenos
    K = 1; mw, mh = AX1 - AX0 + 1, AY1 - AY0 + 1
    def mascara(polis=(), lineas=()):
        im = Image.new('L', (mw, mh)); g = ImageDraw.Draw(im)
        for Q in polis: g.polygon([(p[0] - AX0, p[1] - AY0) for p in Q], fill=1, outline=1)
        for Q, w in lineas: g.line([(p[0] - AX0, p[1] - AY0) for p in Q], fill=1, width=max(1, int(round(w))), joint='curve')
        return np.asarray(im).astype(bool)
    def dpoli(Q, b):      # peso 1 dentro del contorno y 0 a b metros
        q = np.array([p[:2] for p in Q]); x0, y0 = q.min(0) - b; x1, y1 = q.max(0) + b; i0, i1, j0, j1 = max(0, int((x0 - AX0) // P)), min(NX, int((x1 - AX0) // P) + 2), max(0, int((y0 - AY0) // P)), min(NY, int((y1 - AY0) // P) + 2)
        sx, sy = XX[j0:j1, i0:i1], YY[j0:j1, i0:i1]; D = np.full(sx.shape, 1e9); en = np.zeros(sx.shape, bool)
        for a, c in zip(q, np.roll(q, -1, 0)):
            dx, dy = c - a; t = np.clip(((sx - a[0]) * dx + (sy - a[1]) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1); D = np.minimum(D, np.hypot(sx - a[0] - dx * t, sy - a[1] - dy * t))
            en ^= ((a[1] > sy) != (c[1] > sy)) & (sx < (c[0] - a[0]) * (sy - a[1]) / (c[1] - a[1] + 1e-12) + a[0])
        D[en] = 0; t = np.clip((D - 3.6) / b, 0, 1); return np.s_[j0:j1, i0:i1], 1 - t * t * (3 - 2 * t), en
    def aplana(Q, z, b): s, w, _ = dpoli(Q, b); H[s] = H[s] * (1 - w) + z * w
    enP = lambda p: dentro(p[0], p[1], PARQUE)
    # ── construcciones: planta y altura de la cubierta sobre el suelo
    ED, CO = [], []
    for i, R in CAP[13].items():
        for r in R:
            q = anillo([p[:2] for p in r], .3); zs = [p[2] for p in r if ok(p[2])]
            if not q or not zs or abs(area(q)) < 3: continue
            c = centro(q); (ED if enP(c) else CO).append([i % 10000, med(zs), q, c])
    for i, z, q, c in ED:
        if area(q) > 40: aplana(q, med([suelo(*p) for p in q]), 5)
    # ── vías: perfil suave a lo largo y a nivel de lado a lado
    def muestra(Q, paso):
        out = []
        for a, b in zip(Q, Q[1:]):
            m = max(1, int(math.dist(a, b) / paso)); out += [(a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m) for k in range(m)]
        return out + [Q[-1]]
    def asienta(Q, hw, b):
        S = np.array(muestra(Q, 3)); z = np.array([suelo(*p) for p in S]); r = 5
        if len(z) > 4: z = np.convolve(np.pad(z, r, mode='edge'), np.ones(2 * r + 1) / (2 * r + 1), 'valid')
        Dm = np.full((NY, NX), 1e9); Z = np.zeros((NY, NX)); R = hw + b + 6
        for p, zz in zip(S, z):
            i0, i1, j0, j1 = max(0, int((p[0] - R - AX0) // P)), min(NX, int((p[0] + R - AX0) // P) + 2), max(0, int((p[1] - R - AY0) // P)), min(NY, int((p[1] + R - AY0) // P) + 2)
            if i1 <= i0 or j1 <= j0: continue
            dd = np.hypot(XX[j0:j1, i0:i1] - p[0], YY[j0:j1, i0:i1] - p[1]); s = Dm[j0:j1, i0:i1]; m = dd < s; s[m] = dd[m]; Z[j0:j1, i0:i1][m] = zz
        t = np.clip((Dm - hw - 3) / b, 0, 1); w = 1 - t * t * (3 - 2 * t); w[Dm > 1e8] = 0; H[:] = H * (1 - w) + Z * w
    VI = [(n, w, m, pt(s)) for n, w, m, s in VIAS]; SE = [pt(s) for s in SENDEROS]
    EL = {}
    for f in glob.glob(os.path.join(d, 'osm', 'c_*.json')):
        for e in json.load(open(f)): EL[(e['type'], e['id'])] = e
    def corr(y): t = min(1, max(0, (y - 1980) / 700)); return t * t * (3 - 2 * t)      # hacia la avenida de Cerritos, el mapa se corre como allí
    N = {k[1]: (X(e['lon']) + C.CORRE[0] * corr(Y(e['lat'])), Y(e['lat']) + C.CORRE[1] * corr(Y(e['lat']))) for k, e in EL.items() if k[0] == 'node'}; WY = [e for k, e in EL.items() if k[0] == 'way']
    pts = lambda w: [N[n] for n in w.get('nodes', []) if n in N]
    CLS = {'secondary': 2, 'tertiary': 3, 'residential': 4, 'unclassified': 4, 'living_street': 4, 'service': 5, 'track': 6}; vias = []; AF = []
    dentroP = mascara([PARQUE]); enM = lambda M_, p: 0 <= p[0] - AX0 < mw and 0 <= p[1] - AY0 < mh and bool(M_[int(p[1] - AY0), int(p[0] - AX0)])
    ya = mascara((), [(q, w + 9) for n, w, m, q in VI])
    for w in WY:
        t = w.get('tags', {}); c = CLS.get(t.get('highway')); Q = pts(w)
        if c is None or len(Q) < 2: continue
        tr = []
        for p in muestra(Q, 4) + [None]:
            if p and AX0 < p[0] < AX1 and AY0 < p[1] < AY1 and not enM(dentroP, p) and not enM(ya, p): tr.append(p); continue
            if len(tr) > 2: vias.append([c, 1 if t.get('oneway') == 'yes' else 0, 0, 0, w['id']] + dm(dp(tr, .5))); AF.append(tr)
            tr = []
    for q in AF: asienta(q, 4, 8)
    for q in SE: asienta(q, 1, 4)
    for n, w, m, q in VI: asienta(q, w / 2, 7)
    # ── zonas duras con nombre propio: su número del IGAC
    DU = {}
    for i, R in CAP[14].items():
        L = [(abs(area([p[:2] for p in r])), r) for r in R]
        for a, r in L:
            q = anillo([p[:2] for p in r], .12)
            if q and a > 5 and enP(centro(q)): DU.setdefault(i % 10000, []).append((a, q, [p[2] for p in r if ok(p[2])]))
    TER = []
    for i, L in DU.items():
        L.sort(key=lambda e: -e[0])
        if i in NIVEL:
            for a, q, zs in L[:1]:
                z = med([suelo(*p) for p in q]); TER.append((i, z)); aplana(q, z, NIVEL[i])
    for q, b in MANO: aplana(q, med([suelo(*p) for p in q]), b)
    # ── agua: los lagos a nivel y el río con la cota de su orilla
    LG = []
    for n, s in LAGOS.items():
        q = anillo(pt(s), .05); z = min(np.percentile([suelo(*p) for p in q], 25), 9e9) - .35; sl, w, en = dpoli(q, 4)
        t = np.where(en, 1, 0); hh = H[sl]; orilla = (w > .5) & ~en; hh[orilla] = np.maximum(hh[orilla], z + .3)
        m = mascara([q])[::P, ::P][sl] & en; hh[m] = z - (.45 if n in ('humedal', 'patos') else 1.1); LG.append((n, z, q))
    s, w, en = dpoli(ISLA, 3); H[s][en] = 0; h = H[s]; h[en] = [z for n, z, q in LG if n == 'humedal'][0] + .5
    RI = [[p for p in r] for R in CAP[15].values() for r in R]; rio = mascara([r for r in RI])[::P, ::P]; zr, nr = np.zeros((NY, NX)), np.zeros((NY, NX))
    for r in RI:
        for p in r:
            i, j = int(round((p[0] - AX0) / P)), int(round((p[1] - AY0) / P))
            if ok(p[2]) and 0 <= i < NX and 0 <= j < NY: zr[j, i] += p[2]; nr[j, i] += 1
    ZR = gauss(zr, 22) / np.maximum(gauss(nr, 22), 1e-9); cerca = gauss(rio.astype(float), 4) > .12; valle = gauss(nr, 22) > 1e-4
    rio &= valle; cerca &= valle; H[rio] = np.minimum(H[rio], ZR[rio] - 1); bor = cerca & ~rio; H[bor] = np.maximum(H[bor], ZR[bor] + .1)
    # el cauce va encajado 5 a 10 m: el talud se tiende a 30° (hasta 30 m del agua, sin tocar construcciones ni caminos) y se alisa, para que la orilla no salga en escalones de 5 m
    no = mascara([q for i, z, q, c in ED] + [q for n, z, q in LG] + [OVALO], [(q, w + 2) for n, w, m, q in VI] + [(q, 4) for q in SE] + [(q, 7) for q in AF])[::P, ::P]; L0 = np.where(rio, H, 1e9)
    for _ in range(6):
        for a, b in ((0, 1), (0, -1), (1, 1), (1, -1)): L0 = np.minimum(L0, np.roll(L0, b, a) + 2.9)
    tal = (L0 < 1e8) & ~no; H[tal] = np.minimum(H[tal], L0[tal])
    UN = gauss(np.ones((NY, NX)), 5)
    for _ in range(2): B = gauss(H, 5) / UN; H[tal] = B[tal]
    H[rio] = np.minimum(H[rio], ZR[rio] - 1.7); tal |= rio; B = gauss(H, 4.5) / gauss(np.ones((NY, NX)), 4.5); H[tal] = B[tal]; H[rio] = np.minimum(H[rio], ZR[rio] - .5)
    agua = [[int(i), int(j), int(round((ZR[j, i] - .35 - 1000) * 20))] for j, i in zip(*np.nonzero(cerca))]
    # ── usos del suelo por la foto: 0 potrero · 1 monte · 2 ciudad · 3 tierra · 4 prado
    foto = C.Foto(os.path.join(d, 'esri')); foto.arma(); MM = foto.M; lum = MM @ np.array([.3, .59, .11], np.float32); verde = MM[:, :, 1] - (MM[:, :, 0] + MM[:, :, 2]) / 2; copa = ((lum < 74) & (verde > 3)).astype(float); U = np.zeros((NY, NX), np.uint8)
    def vent(Q, x, y, r): a, b = foto.px(x, y); a, b = int(a), int(b); return Q[max(0, b - r):b + r + 1, max(0, a - r):a + r + 1]
    for j in range(NY):
        for i in range(NX):
            x, y = AX0 + i * P, AY0 + j * P; vv = float(vent(verde, x, y, 3).mean()); c = vent(MM, x, y, 3); U[j, i] = 1 if vent(copa, x, y, 4).mean() > .6 else 4 if vv > 14 else 0 if vv > 5 else 3 if float(c[..., 0].mean() - c[..., 2].mean()) > 22 else 2
    limpio = mascara([q for n, z, q in LG] + [OVALO] + [q for i, z, q, c in ED if area(q) > 30])[::P, ::P]; U[limpio] = 4
    # ── casas de afuera: IGAC y las que solo trae OpenStreetMap
    casas = []; vis = np.zeros((mh, mw), bool); calle = mascara((), [(q, 6) for q in AF])
    for i, z, q, c in CO:
        if not 18 < area(q) < 6000 or not (AX0 + 15 < c[0] < AX1 - 15 and AY0 + 15 < c[1] < AY1 - 15): continue
        h = z - suelo(*c); casas.append([int(round((h if 2.4 < h < 45 else 3.4) * 10))] + delta(q)); vis |= mascara([q])
    ni = len(casas)
    for w in WY:
        if 'building' not in w.get('tags', {}): continue
        q = anillo(pts(w), .35)
        if not q or area(q) < 18: continue
        c = centro(q)
        if not (AX0 + 15 < c[0] < AX1 - 15 and AY0 + 15 < c[1] < AY1 - 15) or enP(c) or enM(vis, c): continue
        t = w['tags'].get('building:levels', ''); casas.append([int(float(t) * 31 + 6) if t.replace('.', '').isdigit() else 62 if area(q) < 90 else 40] + delta(q))
    # ── árboles: donde la foto da copa. Cerca de los caminos, árbol entero; lejos, copa sencilla
    R = np.random.RandomState(1969); obra = mascara([q for i, z, q, c in ED] + [L[0][1] for i, L in DU.items() if L[0][0] > 20] + [q for n, z, q in LG] + [q for q, b in MANO[1:]] + [q for i, q in [(0, OVALO)]], [(q, w + 3) for n, w, m, q in VI] + [(q, 3.4) for q in SE]); isla = mascara([ISLA]); obra &= ~isla
    dil = np.asarray(Image.fromarray((obra * 255).astype(np.uint8)).resize((mw // 4, mh // 4), Image.BOX)).astype(float) / 255; PASEO = gauss2(dil, 5) > .035
    AR = []
    for j in range(int((AY1 - AY0) / 7.3)):
        for i in range(int((AX1 - AX0) / 7.3)):
            x, y = AX0 + (i + .5 + (R.rand() - .5) * .8) * 7.3, AY0 + (j + .5 + (R.rand() - .5) * .8) * 7.3; a, b = int(x - AX0), int(y - AY0)
            if not (6 < a < mw - 6 and 6 < b < mh - 6) or obra[b - 1:b + 2, a - 1:a + 2].any() or not dentroP[b, a] or not PASEO[min(b // 4, PASEO.shape[0] - 1), min(a // 4, PASEO.shape[1] - 1)]: continue
            f = float(vent(copa, x, y, 3).mean())
            if f < .55: continue
            dens = float(vent(copa, x, y, 22).mean()); gu = R.rand() < (dens - .45) * 1.7
            AR.append((x, y, 1 if gu else 0, dens))
    fino = np.zeros((NY, NX), bool)
    for x, y, g_, f in AR: i, j = int(round((x - AX0) / P)), int(round((y - AY0) / P)); fino[max(0, j - 1):j + 2, max(0, i - 1):i + 2] = 1
    noc = np.zeros((NY, NX), bool); ob5 = mascara([q for i, z, q, c in ED] + [L[0][1] for i, L in DU.items() if L[0][0] > 20] + [q for n, z, q in LG] + [OVALO] + [q for q, b in MANO], [(q, w + 9) for n, w, m, q in VI] + [(q, 8) for q in SE] + [(q, 14) for q in AF]) | vis; LE = []
    for j in range(1, NY - 1, 2):
        for i in range(1, NX - 1, 2):
            if U[j, i] != 1 or fino[j, i] or rio[j, i] or cerca[j, i]: continue
            x, y = AX0 + i * P + (R.rand() - .5) * 7, AY0 + j * P + (R.rand() - .5) * 7
            if ob5[max(0, int(y - AY0) - 3):int(y - AY0) + 4, max(0, int(x - AX0) - 3):int(x - AX0) + 4].any() or R.rand() > .86: continue
            LE.append((x, y))
    print('construcciones', len(ED), 'afuera', ni, '+', len(casas) - ni, '· árboles', len(AR), 'copas lejanas', len(LE), '· agua del río', len(agua), '· terrazas', [(i, round(z, 1)) for i, z in TER], [(n, round(z, 1)) for n, z, q in LG])
    b64 = lambda b: base64.b64encode(bytes(b)).decode(); j_ = lambda o: json.dumps(o, separators=(',', ':'), ensure_ascii=False)
    hh = np.clip(np.round((H - 1000) * 50), 0, 65535).astype('<u2').tobytes()
    with open(salida, 'w') as f:
        f.write('/* Generado por tools/consota.py: el Parque Consotá de Comfamiliar (Pereira) y sus alrededores, fuera del mapa por el occidente.\n   Cartografía 1:1.000 del IGAC, OpenStreetMap (© colaboradores, ODbL), foto aérea de Esri y relieve de Terrain Tiles (AWS Open Data).\n   Metros del mapa; en las listas, decímetros. */\n')
        f.write('export const CONS_D = {\n  x0: %d, y0: %d, paso: %d, nx: %d, ny: %d,\n  /* cotas del suelo: 2 cm sobre 1 000 m, 16 bits */\n  H: "%s",\n  /* uso por nodo: 0 potrero, 1 monte, 2 ciudad, 3 tierra, 4 prado */\n  U: "%s",\n' % (AX0, AY0, P, NX, NY, b64(hh), b64(U.tobytes())))
        f.write('  /* vías de adentro: nombre, ancho, material, eje · senderos */\n  sendas: %s,\n  senderos: %s,\n' % (j_([[n, w, m, dm(q)] for n, w, m, q in VI]), j_([dm(q) for q in SE])))
        f.write('  /* construcciones: número del IGAC, cota de la cubierta (dm sobre 1 000 m), planta */\n  edif: %s,\n' % j_([[i, int(round((z - 1000) * 10))] + delta(q) for i, z, q, c in ED]))
        f.write('  /* zonas duras: número del IGAC, contornos de mayor a menor */\n  duras: %s,\n' % j_({str(i): [delta(q) for a, q, zs in L] for i, L in DU.items()}))
        f.write('  /* lagos: nombre, cota del agua en cm, orilla · río: nodo i, nodo j, cota (5 cm) */\n  lagos: %s,\n  isla: %s,\n  rio: %s,\n' % (j_([[n, int(round((z - 1000) * 100))] + delta(q) for n, z, q in LG]), j_(delta(ISLA)), j_([v for a in agua for v in a])))
        f.write('  /* árboles cerca de los caminos: x, y, 1 guadua · copas lejanas: x, y (m) */\n  arb: %s,\n  copas: %s,\n' % (j_([v for a in AR for v in (int(round(a[0])), int(round(a[1])), a[2])]), j_([int(round(v)) for a in LE for v in a])))
        f.write('  vias: %s,\n  casas: %s\n};\n' % (j_(vias), j_(casas)))
    print('escrito', os.path.getsize(salida) // 1024, 'kB; cotas', round(float(H.min())), round(float(H.max())))
    if png:
        CC = np.array([(170, 190, 120), (50, 95, 50), (190, 180, 170), (200, 165, 120), (120, 175, 90)], float)[U]; sh = np.clip(1 + (np.gradient(H, axis=0) - np.gradient(H, axis=1)) / P * 1.5, .3, 1.7)[..., None]; k = 5
        im = Image.fromarray(np.clip(CC * sh, 0, 255).astype(np.uint8)[::-1]).resize((NX * k, NY * k)); g = ImageDraw.Draw(im); f = lambda p: ((p[0] - AX0) / P * k, (AY1 - p[1]) / P * k)
        for n, z, q in LG: g.polygon([f(p) for p in q], fill=(60, 120, 200))
        for i, j, z in agua: x, y = f((AX0 + i * P, AY0 + j * P)); g.rectangle((x - 2, y - 2, x + 2, y + 2), fill=(60, 120, 200))
        for n, w, m, q in VI: g.line([f(p) for p in q], fill=(70, 70, 70), width=int(w))
        for q in AF: g.line([f(p) for p in q], fill=(110, 70, 110), width=5)
        for q in SE: g.line([f(p) for p in q], fill=(255, 255, 0))
        for i, z, q, c in ED: g.polygon([f(p) for p in q], fill=(230, 80, 40))
        for c in casas:
            q = [(c[1] / 10, c[2] / 10)]
            for e in range(3, len(c), 2): q.append((q[-1][0] + c[e] / 10, q[-1][1] + c[e + 1] / 10))
            g.polygon([f(p) for p in q], fill=(230, 200, 180))
        for a in AR: x, y = f(a); g.ellipse((x - 2, y - 2, x + 2, y + 2), fill=(0, 255, 80) if a[2] else (0, 200, 255))
        for a in LE: g.point(f(a), fill=(255, 255, 255))
        im.save(png)


def gauss2(Q, s):
    import numpy as np
    k = np.exp(-np.arange(-3 * s, 3 * s + 1) ** 2 / (2 * s * s)); k /= k.sum(); Q = np.apply_along_axis(lambda v: np.convolve(v, k, 'same'), 1, Q); return np.apply_along_axis(lambda v: np.convolve(v, k, 'same'), 0, Q)


if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[1] == 'bajar': bajar(sys.argv[2])
    elif len(sys.argv) > 2: main(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None)
    else: print(__doc__)
