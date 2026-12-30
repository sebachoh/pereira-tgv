#!/usr/bin/env python3
"""Combia y el Alto del Nudo (Pereira y Dosquebradas): relieve, color y bosque reales del noroccidente.

Escribe src/gfx/combiadata.js y assets/combia.jpg a partir de:
  · relieve: Terrain Tiles (Mapzen/AWS), el mismo del resto del mapa, a 30 m;
  · color: Copernicus Sentinel-2 L2A, 10 m (30-8-2024; las nubes se rellenan con otras cinco fechas despejadas);
  · cobertura (árboles, pasto, construido): ESA WorldCover 2021 v200, 10 m;
  · vías y casas: OpenStreetMap (api.openstreetmap.org).

    pip install numpy scipy pillow rasterio
    python3 -I tools/combia.py            (unos dos minutos; guarda lo descargado en /tmp/combia)
"""
import base64, gzip, io, json, math, os, subprocess, xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
from scipy import ndimage as ND

os.environ.update(AWS_NO_SIGN_REQUEST='YES', GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR')
import rasterio
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject

AQUI = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); TMP = '/tmp/combia'; os.makedirs(TMP, exist_ok=True)
KX, KY = 110923.05495029295, 110574          # la proyección de PMETA (world.js)
lon = lambda x: (x - 6720) / KX - 75.66
lat = lambda y: (y - 6360) / KY + 4.84
X = lambda o: (o + 75.66) * KX + 6720
Y = lambda a: (a - 4.84) * KY + 6360
RX0, RX1, RY0, RY1 = -10200, 0, 3600, 13200  # recuadro con relieve propio (30 m)
CX0, CX1, CY0, CY1 = -14000, 8000, 3600, 15600  # recuadro del color y de la cobertura
S2 = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/18/N/VL/'
FECHAS = ['2024/8/S2B_18NVL_20240830_0_L2A/', '2019/1/S2A_18NVL_20190104_0_L2A/', '2019/8/S2B_18NVL_20190827_0_L2A/', '2020/1/S2B_18NVL_20200114_0_L2A/', '2021/9/S2B_18NVL_20210905_0_L2A/', '2020/1/S2A_18NVL_20200109_0_L2A/']
WC = 'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N03W078_Map.tif'


def malla(url, ps, bandas, rs):
    """una imagen remota, remuestreada al recuadro del color; fila 0 = norte"""
    nx, ny = (CX1 - CX0) // ps, (CY1 - CY0) // ps; t = from_origin(lon(CX0), lat(CY1), ps / KX, ps / KY); o = np.zeros((len(bandas), ny, nx), 'float32')
    with rasterio.open('/vsicurl/' + url) as d:
        for k, b in enumerate(bandas): reproject(rasterio.band(d, b), o[k], dst_transform=t, dst_crs='EPSG:4326', resampling=rs)
    return o


def guarda(nombre, f):
    p = f'{TMP}/{nombre}.npy'
    if not os.path.exists(p): np.save(p, f())
    return np.load(p)


def relieve():
    z = 14; n = 2 ** z; fx = lambda o: (o + 180) / 360 * n; fy = lambda a: (1 - math.asinh(math.tan(math.radians(a))) / math.pi) / 2 * n
    a0, a1, b0, b1 = int(fx(lon(RX0))), int(fx(lon(RX1))) + 1, int(fy(lat(RY1))), int(fy(lat(RY0))) + 1; M = np.zeros(((b1 - b0 + 1) * 256, (a1 - a0 + 1) * 256))
    def baja(q):
        a, b = q; r = subprocess.run(['curl', '-sf', '--retry', '3', f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{a}/{b}.png'], capture_output=True, check=True).stdout
        p = np.asarray(Image.open(io.BytesIO(r)).convert('RGB')).astype(float); M[(b - b0) * 256:(b - b0 + 1) * 256, (a - a0) * 256:(a - a0 + 1) * 256] = p[..., 0] * 256 + p[..., 1] + p[..., 2] / 256 - 32768
    with ThreadPoolExecutor(8) as e: list(e.map(baja, [(a, b) for a in range(a0, a1 + 1) for b in range(b0, b1 + 1)]))
    gx = [(fx(lon(x)) - a0) * 256 - .5 for x in range(RX0, RX1 + 1, 30)]; gy = [(fy(lat(y)) - b0) * 256 - .5 for y in range(RY0, RY1 + 1, 30)]
    A, B = np.meshgrid(gy, gx, indexing='ij'); H = ND.map_coordinates(ND.gaussian_filter(M, 1), [A, B], order=1)   # fila 0 = sur
    # agujas del modelo de elevación: lo que se sale más de 45 m de la mediana de alrededor se rellena con ella
    m = ND.median_filter(H, 9); w = np.clip(ND.gaussian_filter(ND.binary_dilation(abs(H - m) > 45, iterations=3).astype(float), 1.2) * 1.6, 0, 1); return H * (1 - w) + ND.gaussian_filter(m, 1.5) * w


def color():
    with ThreadPoolExecutor(6) as e:
        T = list(e.map(lambda f: malla(S2 + f + 'TCI.tif', 10, [1, 2, 3], Resampling.bilinear), FECHAS)); N = list(e.map(lambda f: malla(S2 + f + 'SCL.tif', 10, [1], Resampling.nearest)[0], FECHAS))
    ref = T[0]; malo = [ND.binary_dilation(np.isin(n, [0, 1, 3, 8, 9, 10]), iterations=12) for n in N]; otros = []
    for t, m in zip(T[1:], malo[1:]):   # cada fecha, llevada a los tonos de la primera
        ok = ~m & ~malo[0]; u = np.stack([(t[k] - t[k][ok].mean()) / t[k][ok].std() * ref[k][ok].std() + ref[k][ok].mean() for k in range(3)]); u[:, m] = np.nan; otros.append(u)
    med = np.nanmedian(np.stack(otros), 0); med = np.where(np.isnan(med), ref, med)
    w = ND.gaussian_filter(ND.binary_dilation(malo[0] | (abs(ND.gaussian_filter(ref.mean(0) - med.mean(0), 5)) > 20), iterations=6).astype(float), 4); w = np.clip(w * 2, 0, 1); return ref * (1 - w) + med * w


def osm():
    p = f'{TMP}/osm.json'
    if os.path.exists(p): return json.load(open(p))
    W, S, E, N = lon(RX0), lat(3900), lon(RX1) + .0005, lat(RY1); n, m = 5, 4; J = [(W + (E - W) * i / n, S + (N - S) * j / m, W + (E - W) * (i + 1) / n, S + (N - S) * (j + 1) / m) for i in range(n) for j in range(m)]
    def baja(b): return subprocess.run(['curl', '-sf', '-m', '120', 'https://api.openstreetmap.org/api/0.6/map?bbox=' + ','.join('%.5f' % v for v in b)], capture_output=True, check=True).stdout
    nodos, vias = {}, {}
    with ThreadPoolExecutor(2) as e:
        for s in e.map(baja, J):
            for o in ET.fromstring(s):
                if o.tag == 'node': nodos[o.get('id')] = (X(float(o.get('lon'))), Y(float(o.get('lat'))))
                elif o.tag == 'way': vias[o.get('id')] = ({k.get('k'): k.get('v') for k in o.findall('tag')}, [q.get('ref') for q in o.findall('nd')])
    r = [(t, [nodos[q] for q in w if q in nodos]) for t, w in vias.values() if 'highway' in t or 'building' in t]; json.dump(r, open(p, 'w')); return r


sur = lambda x: 3960 if x < -3680 else 4560   # al sur mandan los recuadros de Cerritos y del aeropuerto
dentro = lambda x, y: RX0 + 60 < x < 0 and sur(x) - 12 < y < RY1 - 60
CLS = {'trunk': 0, 'primary': 0, 'secondary': 0, 'tertiary': 0, 'trunk_link': 1, 'unclassified': 4, 'residential': 4, 'service': 4, 'living_street': 4, 'track': 6, 'path': 7, 'footway': 7}


def rect(P):
    """rectángulo de área mínima: centro, largo, ancho y rumbo del lado largo"""
    P = np.array(P[:-1] if P[0] == P[-1] else P); best = None
    for k in range(len(P)):
        d = P[(k + 1) % len(P)] - P[k]; l = np.hypot(*d)
        if l < .5: continue
        u = d / l; v = np.array([-u[1], u[0]]); a, b = P @ u, P @ v; L, A = np.ptp(a), np.ptp(b)
        if best is None or L * A < best[0]: c = u * (a.max() + a.min()) / 2 + v * (b.max() + b.min()) / 2; best = (L * A, c[0], c[1], L, A, math.atan2(u[1], u[0])) if L >= A else (L * A, c[0], c[1], A, L, math.atan2(v[1], v[0]))
    return best and best[1:]


def main():
    H = guarda('relieve', relieve); C = guarda('color', color); K = guarda('cobertura', lambda: malla(WC, 10, [1], Resampling.nearest)[0]); O = osm()
    lum = ND.gaussian_filter(np.tensordot([.3, .59, .11], C, 1), 1.5)
    arb = K == 10; corte = np.percentile(lum[arb], 45)
    print('luz: árboles', np.percentile(lum[arb], [10, 45, 90]).round(), 'pasto', np.percentile(lum[K == 30], [10, 50, 90]).round(), 'color medio árbol', C[:, arb].mean(1).round(), 'pasto', C[:, K == 30].mean(1).round())
    # cobertura a 20 m: 0 pasto · 1 bosque · 2 cafetal, platanera y rastrojo (arbolado claro) · 3 construido · 4 suelo desnudo · 5 agua
    c = np.zeros(K.shape, 'uint8'); c[arb & (lum <= corte)] = 1; c[arb & (lum > corte)] = 2; c[K == 50] = 3; c[(K == 60) | (K == 40)] = 4; c[K == 80] = 5
    b = np.stack([c[0::2, 0::2], c[1::2, 0::2], c[0::2, 1::2], c[1::2, 1::2]]); u = np.stack([(b == k).sum(0) for k in range(6)]).argmax(0).astype('uint8')[::-1]   # fila 0 = sur
    vias, casas = [], []
    for t, P in O:
        h = t.get('highway')
        if h in CLS and len(P) > 1:
            if h == 'footway' and t.get('footway') in ('sidewalk', 'crossing'): continue
            cl = CLS[h]; cl = 6 if cl == 4 and t.get('surface') in ('unpaved', 'dirt', 'gravel', 'ground', 'earth') else cl; fl = 1 if t.get('oneway') == 'yes' else 0
            run = []; Q = [P[0]]
            for a, b in zip(P, P[1:]):   # donde la vía cruza el borde del recuadro se corta en el borde, no en el último vértice
                if dentro(*a) != dentro(*b):
                    s, e = 0., 1.
                    for _ in range(20): m = (s + e) / 2; s, e = (m, e) if dentro(a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m) == dentro(*a) else (s, m)
                    Q += [[a[0] + (b[0] - a[0]) * t2, a[1] + (b[1] - a[1]) * t2] for t2 in (s, e)]
                Q.append(b)
            for q in Q + [None]:
                if q and dentro(*q): run += [round(q[0] * 10), round(q[1] * 10)]; continue
                if len(run) > 3: vias.append([cl, fl, 0, 0, -1] + run)
                run = []
        elif 'building' in t and len(P) > 3:
            r = rect(P)
            if r and dentro(r[0], r[1]) and r[3] > 2.5: casas.append([round(r[0], 1), round(r[1], 1), round(min(r[2], 60), 1), round(min(r[3], 40), 1), round(r[4], 2)])
    # lo construido que OpenStreetMap no trae: una casa por cada mancha pequeña de WorldCover (y una cada 25 m en las grandes)
    ocu = np.zeros(K.shape, bool)
    for q in casas: ocu[int((CY1 - q[1]) / 10), int((q[0] - CX0) / 10)] = 1
    ocu = ND.binary_dilation(ocu, iterations=3); nosm = len(casas); R = np.random.default_rng(7)
    ed = lambda P: [(P[k], P[k + 1], P[k + 2], P[k + 3]) for k in range(5, len(P) - 3, 2)]; SEG = np.array([s for v in vias for s in ed(v)]) / 10
    for j, i in zip(*np.nonzero(c == 3)):
        x, y = CX0 + i * 10 + 5, CY1 - j * 10 - 5
        if not dentro(x, y) or ocu[j, i]: continue
        x += R.uniform(-3, 3); y += R.uniform(-3, 3); a, d = SEG[:, :2], SEG[:, 2:] - SEG[:, :2]; w = np.clip(((np.array([x, y]) - a) * d).sum(1) / np.maximum((d * d).sum(1), .01), 0, 1); e = np.array([x, y]) - a - d * w[:, None]; D = np.hypot(*e.T); k = D.argmin()
        if D[k] < 11: continue
        g = math.atan2(d[k][1], d[k][0]) if D[k] < 80 else R.uniform(0, 3.14); casas.append([round(x, 1), round(y, 1), round(R.uniform(9, 15), 1), round(R.uniform(6.5, 9), 1), round(g, 2)]); ocu[max(0, j - 2):j + 3, max(0, i - 2):i + 3] = 1
    # color: la foto de satélite sale oscura; se lleva a los tonos del suelo del juego
    # y lo construido y lo muy claro se apaga hacia el tono del campo vecino: las casas van modeladas, no pintadas
    f = np.clip(C / 255, 0, 1) ** .74 * 1.1; duro = ((K == 50) | (lum > 105)).astype(float); lib = 1 - ND.binary_dilation(duro > 0, iterations=1); p = ND.gaussian_filter(lib.astype(float), 9) + 1e-4
    campo = np.stack([ND.gaussian_filter(q * lib, 9) / p for q in f]); u2 = ND.gaussian_filter(ND.binary_dilation(duro > 0, iterations=1).astype(float), .8) * .72; f = f * (1 - u2) + campo * u2
    g = np.tensordot([.3, .59, .11], f, 1); f = f * (np.where(g > .46, .46 + (g - .46) * .45, g) / np.maximum(g, .01)); f = np.clip(f * np.array([1.02, 1.06, .84])[:, None, None], 0, 1)
    im = Image.fromarray((f.transpose(1, 2, 0) * 255).astype('uint8')); im.save(f'{AQUI}/assets/combia.jpg', quality=80, optimize=True, progressive=True)
    z = lambda a: base64.b64encode(gzip.compress(a.tobytes(), 9, mtime=0)).decode()
    Hq = np.round(H * 4).astype('int32'); dH = np.diff(Hq, axis=1, prepend=0).astype('<i2')
    js = ('/* Combia y el Alto del Nudo. Generado por tools/combia.py; no editar a mano.\n   Relieve: Terrain Tiles (Mapzen/AWS). Color (assets/combia.jpg): contiene datos modificados de Copernicus Sentinel (2019-2024).\n'
          '   Cobertura: © ESA WorldCover 2021 (CC BY 4.0). Vías y casas: © OpenStreetMap contributors (ODbL). */\nexport const COMBIA = ' +
          json.dumps({'x0': RX0, 'y0': RY0, 'nx': H.shape[1], 'ny': H.shape[0], 'c': [CX0, CY0, CX1, CY1], 'cn': [u.shape[1], u.shape[0]], 'H': z(dH), 'U': z(u), 'vias': vias, 'casas': casas}, separators=(',', ':')) + ';\n')
    open(f'{AQUI}/src/gfx/combiadata.js', 'w').write(js)
    print(f'relieve {H.shape} {H.min():.0f}–{H.max():.0f} m · vías {len(vias)} · casas {nosm} de OSM + {len(casas) - nosm} · js {len(js) // 1024} KB · foto {os.path.getsize(AQUI + "/assets/combia.jpg") // 1024} KB', np.bincount(u.ravel()))


main()
