"""Hace la camiseta del Deportivo Pereira para el personaje de Mundo Libre (assets/camiseta-pereira.glb).
Necesita: pip install bpy numpy scipy pillow, y de github.com/microsoft/Microsoft-Rocketbox (MIT) los avatares Male_Adult_01 (el del polo) y Male_Adult_07 (el del juego).
  python3 camiseta.py <carpeta Assets/Avatars/Adults de Rocketbox> <raíz del juego>
Los dos avatares comparten esqueleto. Del primero salen el polo, los brazos y el arranque del cuello; del segundo, el pantalón y los zapatos, que siguen con su propia textura.
La tela se pinta aquí a partir de la camiseta oficial de 2026: bastones rojos y amarillos, cuello polo y puños amarillos con ribete rojo, y el escudo. Sin marcas ni patrocinadores."""
import sys, os, io, json, struct
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
AV, JUEGO = sys.argv[1], sys.argv[2]; N = 2048

# ───── mallas ─────
def lee(av):
    import bpy
    from mathutils import Matrix
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=f'{AV}/{av}/Export/{av}.fbx')
    arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; ob = [o for o in bpy.data.objects if o.type == 'MESH'][0]
    for o in bpy.data.objects: o.animation_data_clear()
    for pb in arm.pose.bones: pb.matrix_basis = Matrix()
    bpy.context.view_layer.update(); m = ob.data; mw = np.array(ob.matrix_world); m.calc_loop_triangles()
    V = np.array([v.co for v in m.vertices]) @ mw[:3, :3].T + mw[:3, 3]; Nn = np.array([c.vector for c in m.corner_normals]) @ np.linalg.inv(mw[:3, :3]); Nn /= np.linalg.norm(Nn, axis=1)[:, None]
    W = [{ob.vertex_groups[g.group].name: g.weight for g in v.groups} for v in m.vertices]
    return dict(V=V, T=np.array([t.vertices for t in m.loop_triangles]), L=np.array([t.loops for t in m.loop_triangles]), M=np.array([t.material_index for t in m.loop_triangles]), UV=np.array([u.uv for u in m.uv_layers[0].data]), N=Nn, W=W)
def islas(a, mat):
    """trozos de la malla que van juntos en la textura"""
    q = a['M'] == mat; t, l = a['T'][q], a['L'][q]; K = np.c_[t.reshape(-1, 1), np.round(a['UV'][l].reshape(-1, 2) * 4096)]
    _, inv = np.unique(K, axis=0, return_inverse=True); f = inv.reshape(-1, 3); n = f.max() + 1; E = np.r_[f[:, :2], f[:, 1:]]
    k, c = connected_components(coo_matrix((np.ones(len(E)), (E[:, 0], E[:, 1])), (n, n)), False); return t, l, c[f[:, 0]], k
polo, yo = lee('Male_Adult_01'), lee('Male_Adult_07')
def escoge(a, cond):
    t, l, c, k = islas(a, 0); s = np.zeros(len(t), bool)
    for i in range(k):
        v = a['V'][t[c == i]].reshape(-1, 3); u = a['UV'][l[c == i]].reshape(-1, 2)
        if cond(v, u): s |= c == i
    return t[s], l[s]
tc, lc = escoge(polo, lambda v, u: v[:, 2].min() > .88 and v[:, 2].max() > .9 and not (u[:, 1].min() > .74 and u[:, 1].max() > .95 and v[:, 2].min() < .5))   # polo, brazos y manos
tp, lp = escoge(yo, lambda v, u: v[:, 2].max() < 1.03 and v[:, 2].min() < .912 and abs(v[:, 0]).max() < .3)                     # pantalón y zapatos
h = polo['M'] == 1; th, lh = polo['T'][h], polo['L'][h]; s = polo['V'][th][:, :, 2].min(1) < 1.515; th, lh = th[s], lh[s]         # el cuello, que tapa el hueco del polo
print('triángulos: polo', len(tc), 'pantalón', len(tp), 'cuello', len(th))

# ───── tela ─────
def tga(n): return np.asarray(Image.open(f'{AV}/Male_Adult_01/Textures/m002_body_{n}.tga').convert('RGB')).astype(np.float32) / 255
col, nor = tga('color'), tga('normal'); yy, xx = np.mgrid[0:N, 0:N].astype(np.float32); lum = col.mean(2)
def caja(x0, y0, x1, y1): return (xx >= x0) & (xx < x1) & (yy >= y0) & (yy < y1)
def mancha(m, r): return nd.binary_dilation(nd.binary_erosion(m, iterations=r), iterations=r)
K = N / 1300; torso = caja(320 * K, 0, 980 * K, 1192 * K); mangas = ((xx < 402 * K) | (xx > 898 * K)) & (yy > 560 * K) & (yy < 812 * K)
piel = (col[..., 0] - col[..., 2] > .17) & (lum > .3)
brazos = ((xx < 402 * K) | (xx > 898 * K)) & (yy >= 790 * K) & mancha(piel, 3); brazos = nd.binary_dilation(brazos, iterations=3) & ((xx < 402 * K) | (xx > 898 * K))
mangas &= ~brazos | (yy < 795 * K)
cuello = mancha((lum < .42) & caja(570 * K, 540 * K, 730 * K, 680 * K), 9); punos = mangas & (yy > 762 * K)
# pliegues: la luz de la foto sin las rayas del polo, más el relieve
raya = nd.binary_dilation(lum < nd.maximum_filter(nd.gaussian_filter(lum, 1.5), 25) * .9, iterations=3); val = (~raya & (lum > .1)).astype(np.float32)
base = nd.gaussian_filter(lum * val, 7) / (nd.gaussian_filter(val, 7) + 1e-4); amp = nd.gaussian_filter(base, 160); luz = np.clip(base / (amp + 1e-3), .62, 1.18); luz[nd.gaussian_filter(val, 7) < .02] = .92
# el relieve: se quitan la botonadura y los botones, y queda la trama
parche = caja(608 * K, 632 * K, 668 * K, 752 * K) & ~cuello; w = nd.gaussian_filter(parche.astype(np.float32), 4)[..., None]
liso = nor.copy(); ref = nor[int(770 * K):int(770 * K) + 200, int(600 * K):int(600 * K) + 120]; liso[int(620 * K):int(620 * K) + 200, int(603 * K):int(603 * K) + 120] = ref; nor = nor * (1 - w) + liso * w
n = nor * 2 - 1; hunde = nd.gaussian_filter(n[..., 1] * .5 - np.abs(n[..., 0]) * .35, 2.2); luz = np.clip(luz * (1 + .42 * hunde), .5, 1.2)
ROJO, AMAR = np.array([.80, .075, .055]), np.array([.965, .775, .10])
def bastones(u, p):
    f = (u / p) % 1; d = np.minimum(np.abs(f - .25), np.abs(f - 1.25)); a = np.clip((.25 - d) * p / 1.3 + .5, 0, 1); return a[..., None] * ROJO + (1 - a[..., None]) * AMAR
P = 35.; out = np.zeros((N, N, 3), np.float32) + np.array([.5, .3, .2])
ond = 1.6 * np.sin(yy / 97 + 1.3) + 1.1 * np.sin(yy / 41)     # la tela nunca cae a plomo
T = bastones(xx - N / 2 + ond + P / 4, P); out[torso] = T[torso]; mx = np.where(xx < N / 2, 175 * K, N - 175 * K); S_ = bastones(xx - mx + ond, P); out[mangas] = S_[mangas]
out[cuello] = AMAR * 1.0; out[punos] = AMAR
for y0, y1 in ((769, 772.5), (777, 812)): out[mangas & (yy > y0 * K) & (yy < y1 * K)] = ROJO          # ribete del puño
out[mangas & (yy > 786 * K)] = ROJO * .8
borde = cuello & ~nd.binary_erosion(cuello, iterations=4); out[borde] *= .84
# costuras: el dobladillo y la unión del puño
for y in (1078, 1081.5): out[torso & (np.abs(yy - y * K) < .8)] *= .72
for y in (763,): out[mangas & (np.abs(yy - y * K) < 1)] *= .62
# el remate en pico entre las puntas del cuello
pico = Image.new('L', (N, N), 0); ribete = Image.new('L', (N, N), 0); q = [(626 * K, 640 * K), (650 * K, 672 * K), (674 * K, 640 * K)]; ImageDraw.Draw(pico).polygon(q, fill=255); ImageDraw.Draw(ribete).line(q, fill=255, width=5)
pk = (np.asarray(pico) > 0) & ~cuello; out[pk | (caja(628 * K, 630 * K, 668 * K, 655 * K) & ~cuello)] = AMAR * .95; rb = np.asarray(ribete.filter(ImageFilter.GaussianBlur(.7))).astype(np.float32)[..., None] / 255 * (~cuello)[..., None]; out = out * (1 - rb) + ROJO * .85 * rb
# por dentro del cuello, en sombra
lc_ = nd.gaussian_filter(lum, 3); dentro = np.clip((np.median(lum[cuello]) * .8 - lc_) / .06, 0, 1) * cuello; luz = np.where(cuello, 1.04 + .2 * hunde - .4 * dentro, luz)
interior = caja(320 * K, 1112 * K, 980 * K, 1192 * K) | (caja(400 * K, 430 * K, 509 * K, 740 * K) | caja(794 * K, 430 * K, 900 * K, 740 * K)); luz = np.where(interior, .7, luz); luz = np.where(punos, .97 + .25 * hunde, luz); luz = np.clip(luz, .5, 1.04)
luz = np.clip(luz, .5, 1.04); trama = 1 + .035 * np.sin(yy * 2.1) * np.sin(xx * 1.05) + np.random.default_rng(7).normal(0, .012, (N, N)); tela = torso | mangas; out = np.where(tela[..., None], out * (luz * trama)[..., None], out)

# el escudo, dibujado grande y puesto sobre el corazón
def escudo(H=1000):
    W = int(H * .72); im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); NE, R_, A_ = (22, 18, 20, 255), (200, 24, 26, 255), (250, 205, 40, 255); y0 = int(H * .27)
    def forma(g):
        a, b, t, f = g, W - 1 - g, y0 + g, H - 1 - g; r = (H - y0) * .26; L = [(a, t), (b, t), (b, f - r)]; c = W / 2
        L += [(c + (b - c) * np.cos(k / 12 * np.pi / 2) ** .62, f - r + r * np.sin(k / 12 * np.pi / 2) ** 1.15) for k in range(13)]; L += [(c - (b - c) * np.cos(k / 12 * np.pi / 2) ** .62, f - r + r * np.sin(k / 12 * np.pi / 2) ** 1.15) for k in range(12, -1, -1)]; return L + [(a, f - r)]
    d.polygon(forma(0), fill=NE); m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).polygon(forma(26), fill=255); c = Image.new('RGBA', (W, H), A_); e = ImageDraw.Draw(c); e.polygon([(0, 0), (W, 0), (W, y0 + 20), (0, H * .93)], fill=R_); e.line([(W, y0 + 20), (0, H * .93)], fill=NE, width=16); im.paste(c, (0, 0), m); d = ImageDraw.Draw(im)
    f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', int(H * .25)); d.text((W * .30, H * .46), 'D', font=f, fill=A_, anchor='mm', stroke_width=5, stroke_fill=NE); d.text((W * .69, H * .74), 'P', font=f, fill=R_, anchor='mm', stroke_width=5, stroke_fill=NE)
    cx, cy, r = W / 2, H * .235, H * .115; d.ellipse([cx - r - 12, cy - r - 12, cx + r + 12, cy + r + 12], fill=NE); d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(246, 246, 240, 255))
    pent = lambda x, y, q, g: [(x + q * np.sin(g + k * 2 * np.pi / 5), y - q * np.cos(g + k * 2 * np.pi / 5)) for k in range(5)]; d.polygon(pent(cx, cy, r * .42, 0), fill=NE)
    for k in range(5): g = k * 2 * np.pi / 5; d.line([(cx + r * .4 * np.sin(g), cy - r * .4 * np.cos(g)), (cx + r * .78 * np.sin(g), cy - r * .78 * np.cos(g))], fill=NE, width=10); g += np.pi / 5; d.polygon(pent(cx + r * .86 * np.sin(g), cy - r * .86 * np.cos(g), r * .24, g), fill=NE)
    L = [(cx + (H * .07 if k % 2 == 0 else H * .029) * np.sin(k * np.pi / 5), H * .062 - (H * .07 if k % 2 == 0 else H * .029) * np.cos(k * np.pi / 5)) for k in range(10)]; d.polygon(L, fill=NE); L = [(cx + (x - cx) * .66, H * .062 + (y - H * .062) * .66) for x, y in L]; d.polygon(L, fill=A_); return im
def pega(im, cx, cy, h):
    global out; e = im.resize((round(im.width * h / im.height), h), Image.LANCZOS); a = np.asarray(e).astype(np.float32) / 255; x, y = round(cx - e.width / 2), round(cy - h / 2); z = out[y:y + h, x:x + e.width]; q = a[..., 3:]; z[:] = z * (1 - q) + a[..., :3] * q * np.clip(luz[y:y + h, x:x + e.width, None], .8, 1.1)
pega(escudo(), 1150, 1176, 114)

# la piel de los brazos, con el tono de la persona del juego
def glb(r):
    d = open(r, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; return json.loads(d[20:20 + n]), d[28 + n:]
J, B = glb(f'{JUEGO}/assets/yo.glb')
def imagen(nombre): i = [q for q in J['images'] if q['name'] == nombre][0]; v = J['bufferViews'][i['bufferView']]; o = v.get('byteOffset', 0); return np.asarray(Image.open(io.BytesIO(B[o:o + v['byteLength']])).convert('RGB')).astype(np.float32) / 255
suya = imagen('m013_body_color'); mano = np.zeros((N, N), bool); mano[1790:2000, 60:420] = True; mano &= (suya[..., 0] - suya[..., 2] > .15)
mia = brazos & (yy > 1790) & (yy < 2000) & (xx < 420); lin = lambda c: c ** 2.2; k = lin(suya[mano]).mean(0) / lin(col[mia]).mean(0); print('tono de piel', k)
pi = np.clip(lin(col) * k, 0, 1) ** (1 / 2.2); arriba = np.clip(.72 + .28 * (yy - 1262) / 55, .72, 1)[..., None]; pi = pi * arriba; out[brazos] = pi[brazos]     # la manga le hace sombra al brazo
cara = imagen('m013_head_color'); pc = np.array(lin(suya[mano]).mean(0) ** (1 / 2.2)); PIEL = caja(0, 0, 300, 300); out[PIEL] = pc * .86; nor[PIEL] = (.5, .5, 1)
# márgenes: cada hueco copia lo que tenga más cerca
lleno = torso | mangas | brazos | PIEL; ix = nd.distance_transform_edt(~lleno, return_distances=False, return_indices=True); out = out[ix[0], ix[1]]
im = Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)); nm = Image.fromarray((np.clip(nor, 0, 1) * 255).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS)
rug = np.zeros((N, N, 3), np.uint8); rug[..., 1] = np.where(brazos | PIEL, 150, 205); rm = Image.fromarray(rug).resize((256, 256))
def webp(i, q): b = io.BytesIO(); i.save(b, 'WEBP', quality=q, method=6); return b.getvalue()

# ───── glb ─────
nodos = [J['nodes'][i]['name'] for i in J['skins'][0]['joints']]; limpio = lambda s: s.replace(' ', '_'); ih = {limpio(x): i for i, x in enumerate(nodos)}
def malla(piezas):
    """piezas: (avatar, triángulos, esquinas, función de uv) → vértices sin repetir, en los ejes de glTF"""
    F, Q = [], []
    for a, t, l, fuv in piezas:
        uv = a['UV'][l].reshape(-1, 2); uv = fuv(uv) if fuv else np.c_[uv[:, 0], 1 - uv[:, 1]]; v = a['V'][t].reshape(-1, 3); n = a['N'][l].reshape(-1, 3)
        for i, vi in enumerate(t.reshape(-1)):
            g = sorted(((w, ih[limpio(b)]) for b, w in a['W'][vi].items() if limpio(b) in ih), reverse=True)[:4]; s = sum(w for w, _ in g); g += [(0, 0)] * (4 - len(g))
            Q.append([v[i][0], v[i][2], -v[i][1], n[i][0], n[i][2], -n[i][1], *uv[i], *[j for _, j in g], *[w / s for w, _ in g]])
    Q = np.array(Q); _, u, inv = np.unique(np.round(Q, 5), axis=0, return_index=True, return_inverse=True); return Q[u], inv.reshape(-1).astype(np.uint16)
def cu(uv): return np.c_[.02 + uv[:, 0] * .1, .02 + uv[:, 1] * .1]
# el arranque del cuello va un pelo por dentro, para no pelear con el de la cabeza
mete = dict(polo, V=polo['V'] - 0); c0 = np.array([0, -.005]); alto = np.clip((yo['V'][:, 2:] - .92) / .04, 0, 1); cadera = np.array([0, -.012]); yo['V'][:, :2] = cadera + (yo['V'][:, :2] - cadera) * (1 - .05 * alto);   # y la pretina, para que no asome por el dobladillo al correr
mete['V'][:, :2] = c0 + (mete['V'][:, :2] - c0) * .965
G = {'asset': {'version': '2.0', 'generator': 'tools/persona/camiseta.py'}, 'extensionsUsed': ['EXT_texture_webp'], 'scene': 0, 'scenes': [{'nodes': [0, 1]}], 'nodes': [{'name': 'polo', 'mesh': 0}, {'name': 'pantalon', 'mesh': 1}], 'meshes': [], 'accessors': [], 'bufferViews': [], 'samplers': [{'magFilter': 9729, 'minFilter': 9987}],
     'images': [], 'textures': [{'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': i}}} for i in range(3)], 'materials': [{'name': 'camiseta', 'doubleSided': True, 'normalTexture': {'index': 1}, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'metallicRoughnessTexture': {'index': 2}}}, {'name': 'pantalon'}]}; D = bytearray()
def vista(b): 
    while len(D) % 4: D.append(0)
    G['bufferViews'].append({'buffer': 0, 'byteOffset': len(D), 'byteLength': len(b)}); D.extend(b); return len(G['bufferViews']) - 1
def acc(a, ct, ty, mm=False, norm=False):
    d = {'bufferView': vista(a.tobytes()), 'componentType': ct, 'count': len(a), 'type': ty}
    if mm: d['min'], d['max'] = a.min(0).tolist(), a.max(0).tolist()
    if norm: d['normalized'] = True
    G['accessors'].append(d); return len(G['accessors']) - 1
for nombre, mat, pz in (('polo', 0, [(polo, tc, lc, None), (mete, th, lh, cu)]), ('pantalon', 1, [(yo, tp, lp, None)])):
    Q, I = malla(pz); print(nombre, len(Q), 'vértices'); f4 = lambda a: a.astype('<f4')
    pr = {'attributes': {'POSITION': acc(f4(Q[:, :3]), 5126, 'VEC3', True), 'NORMAL': acc(f4(Q[:, 3:6]), 5126, 'VEC3'), 'TEXCOORD_0': acc(f4(Q[:, 6:8]), 5126, 'VEC2'), 'JOINTS_0': acc(Q[:, 8:12].astype(np.uint8), 5121, 'VEC4'), 'WEIGHTS_0': acc(f4(Q[:, 12:]), 5126, 'VEC4')}, 'indices': acc(I.astype('<u2'), 5123, 'SCALAR'), 'material': mat}; G['meshes'].append({'name': nombre, 'primitives': [pr]})
for i, (nombre, b) in enumerate((('camiseta_color', webp(im, 88)), ('camiseta_normal', webp(nm, 88)), ('camiseta_orm', webp(rm, 80)))): G['images'].append({'name': nombre, 'mimeType': 'image/webp', 'bufferView': vista(b)})
while len(D) % 4: D.append(0)
G['buffers'] = [{'byteLength': len(D)}]; G['asset']['extras'] = {'huesos': nodos}; js = json.dumps(G, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
sal = f'{JUEGO}/assets/camiseta-pereira.glb'; open(sal, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(D)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(D), 0x4E4942) + bytes(D)); print(sal, os.path.getsize(sal) // 1024, 'kB')
if os.environ.get('VER'): im.save(os.environ['VER'])
