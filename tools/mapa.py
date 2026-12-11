import sys, json, base64, gzip, struct, pickle, os
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'pereira-data.js')
def load(base_only=False):
    """Mapa empaquetado; si existe data/pereira-extra.js (lo que completa Pereira) se suma, salvo con base_only."""
    s = open(D).read(); i = s.index('const PMETA'); j = s.index('const PBLOB')
    m = s[i:j]; m = m[m.index('{'):m.rindex('}')+1]; M = json.loads(m)
    b = s[j:]; b = b[b.index('{'):b.rindex('}')+1]
    import re
    B = {k: gzip.decompress(base64.b64decode(v)) for k, v in re.findall(r'"?(\w+)"?\s*:\s*"([A-Za-z0-9+/=]+)"', b)}
    EX = None; ex = os.path.join(os.path.dirname(D), 'pereira-extra.js')
    if not base_only and os.path.exists(ex):
        EX = json.loads(open(ex).read().split('const PEXTRA = ', 1)[1].rstrip().rstrip(';'))
        M['rn'] = M['rn'] + EX['rn']; M['nb0'] = M['nb']; M['nb'] += EX['nb']
    roads = []; r = B['roads'] + (gzip.decompress(base64.b64decode(EX['roads'])) if EX else b''); o = 0
    while o < len(r):
        cls, hw, fl = r[o], r[o+1]/4, r[o+2]; ni, n = struct.unpack_from('<HH', r, o+3); o += 7
        pts = [struct.unpack_from('<HH', r, o+4*k) for k in range(n)]; o += 4*n
        roads.append((cls, hw, fl, ni, pts))
    zones = []; z = B['zones']; o = 0
    while o < len(z):
        t, n = z[o], z[o+1]; x = z[o+2] | z[o+3] << 8 | z[o+4] << 16; y = z[o+5] | z[o+6] << 8 | z[o+7] << 16; o += 8; pts = [(x/2, y/2)]
        for k in range(n-1):
            dx, dy = struct.unpack_from('<hh', z, o); o += 4; x += dx; y += dy; pts.append((x/2, y/2))
        zones.append((t, pts))
    blds = []; bl = B['bld'] + (gzip.decompress(base64.b64decode(EX['bld'])) if EX else b''); o = 0
    for bi in range(M['nb']):
        n = bl[o] & 127; w = bl[o] & 128; h = bl[o+1]/2; kind = bl[o+2] & 7; attr = bl[o+9]
        x = bl[o+3] | bl[o+4] << 8 | bl[o+5] << 16; y = bl[o+6] | bl[o+7] << 8 | bl[o+8] << 16; o += 10 + (3 if attr & 16 else 0); pts = [(x/2, y/2)]
        for k in range(n-1):
            if w: dx, dy = struct.unpack_from('<hh', bl, o); o += 4
            else: dx, dy = struct.unpack_from('<bb', bl, o); o += 2
            x += dx; y += dy; pts.append((x/2, y/2))
        blds.append((kind, h, pts))
    # relieve
    nx, ny = M['nx'], M['ny']; d = B['dem']; H = []
    o = 0
    for j2 in range(ny):
        q = 0; row = []
        for i2 in range(nx):
            q = (q + struct.unpack_from('<H', d, o)[0]) & 0xFFFF; o += 2; row.append((q - 65536 if q > 40000 else q)/2 + 1000)
        H.append(row)
    Wd = dict(M=M, roads=roads, zones=zones, blds=blds, H=H)
    Wd['raw'] = s; return Wd
def suelo(Wd, imx=262, jmx=176):
    """Altura del suelo como la calcula world.js en la zona de Pereira: relieve sin agujas más la corrección de cotas, si existe."""
    M = Wd['M']; H = [row[:imx + 2] for row in Wd['H'][:jmx + 2]]
    for p in range(3):
        lim = 28 if p else 45
        for j in range(1, len(H) - 1):
            for i in range(1, len(H[0]) - 1):
                av = (H[j][i - 1] + H[j][i + 1] + H[j - 1][i] + H[j + 1][i]) / 4
                if abs(H[j][i] - av) > lim: H[j][i] = av
    ct = os.path.join(os.path.dirname(D), 'pereira-cotas.js')
    if os.path.exists(ct):
        C = json.loads(open(ct).read().split('const PCOTAS = ', 1)[1].rstrip().rstrip(';')); d = gzip.decompress(base64.b64decode(C['d']))
        for j in range(min(C['ny'], len(H))):
            for i in range(min(C['nx'], len(H[0]))): H[j][i] += struct.unpack_from('<h', d, (j * C['nx'] + i) * 2)[0] / 10
    def gz(x, y):
        fx = min(max(x / 30, 0), len(H[0]) - 1.001); fy = min(max(y / 30, 0), len(H) - 1.001); i = int(fx); j = int(fy); u = fx - i; v = fy - j
        a = H[j][i]; d = H[j + 1][i + 1]   # dos triángulos por cuadro, diagonal de suroeste a noreste: la malla que se dibuja
        return a + (H[j][i + 1] - a) * u + (d - H[j][i + 1]) * v if u >= v else a + (d - H[j + 1][i]) * u + (H[j + 1][i] - a) * v
    return gz
if __name__ == '__main__':
    W = load(); M = W['M']; t = M['track']
    print('track0', t[0], 't12', t[12], 't60', t[60], 'n', len(t)); print('stations', M['stations']); print('keys', [k for k in M.keys()])
    import math
    for L in M['labels']:
        if math.hypot(L[1]-t[0][0], L[2]-t[0][1]) < 1300: print('label', L)
    for L in M.get('mon', []):
        if math.hypot(L[1]-t[0][0], L[2]-t[0][1]) < 2500: print('mon', L)
    print('cross', M['cross'][:14]); print('rn sample', M['rn'][:12])
