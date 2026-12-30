"""Esculpe «En busca de la luz» (bronce, 1995), el monumento de la plazoleta del Edificio Diario del Otún, y escribe src/gfx/buscaluz.js.
La figura se arma con cápsulas y elipsoides (huesos, haces de músculo, costillas) fundidos en un campo de distancias, del que se saca la malla.
Postura, a partir de las vistas de calle: hombre desnudo y enjuto en zancada, cabeza echada atrás, un brazo en alto con la mano abierta y el
otro doblado con la mano horizontal. Marco: x a la derecha de quien la mira de frente, y hacia atrás, z arriba; metros, pies en z = 0.

    python3 tools/busca_luz.py [paso_en_metros]        (necesita numpy y scikit-image)
"""
import sys, os, base64, json
import numpy as np
from skimage.measure import marching_cubes
PASO = float(sys.argv[1]) if len(sys.argv) > 1 else .03
A = lambda *p: np.array(p, float)
PR = []   # (caja, función, radio de fusión)
def cap(a, b, ra, rb, k=.03):
    a, b = A(*a), A(*b); r = max(ra, rb) + .12
    def f(P):
        d = b - a; t = np.clip(((P - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(P - a - t[:, None] * d, axis=1) - (ra + (rb - ra) * t)
    PR.append((np.minimum(a, b) - r, np.maximum(a, b) + r, f, k))
def haz(a, b, r, k=.012, m=.45):
    """haz de músculo: fino en los extremos y grueso hacia m"""
    a, b = A(*a), A(*b); R = r + .1
    def f(P):
        d = b - a; t = np.clip(((P - a) @ d) / (d @ d), 0, 1); s = np.where(t < m, t / m, (1 - t) / (1 - m)); return np.linalg.norm(P - a - t[:, None] * d, axis=1) - r * (.38 + .62 * np.sin(s * np.pi / 2) ** .8)
    PR.append((np.minimum(a, b) - R, np.maximum(a, b) + R, f, k))
def eli(c, r, ex=None, k=.03, sg=1):
    c, r = A(*c), A(*r); Q = np.eye(3) if ex is None else ejes(*ex); R = r.max() + .12
    def f(P):
        q = (P - c) @ Q.T; n = np.linalg.norm(q / r, axis=1); g = np.linalg.norm(q / r ** 2, axis=1); return n * (n - 1) / np.maximum(g, 1e-6)
    PR.append((c - R, c + R, f, k * sg))
def ejes(z, x):
    z = A(*z); z /= np.linalg.norm(z); x = A(*x); x = x - z * (x @ z); x /= np.linalg.norm(x); return np.stack([x, np.cross(z, x), z])
def rama(a, b, r0, r1, n, sep, rh, frente=(0, -1, 0), giro=0.0, k=.012):
    """miembro: hueso y n haces alrededor, con surcos entre ellos"""
    a, b = A(*a), A(*b); cap(a, b, r0 * .8, r1 * .85, .012); z = (b - a) / np.linalg.norm(b - a); x = np.cross(z, A(*frente)); x /= np.linalg.norm(x); y = np.cross(z, x)
    for i in range(n):
        t = giro + 2 * np.pi * i / n; d = x * np.cos(t) + y * np.sin(t); s0 = .02 + .1 * ((i * 7) % 3) / 2; s1 = .98 - .12 * ((i * 5) % 3) / 2
        haz(a + (b - a) * s0 + d * sep * .92, a + (b - a) * s1 + d * sep * .62, rh * .74 * (1 + .18 * ((i * 3) % 4 - 1.5) / 1.5), k, .36 + .1 * (i % 3))

# puntos del esqueleto (x, y, z)
CAD_D, CAD_I = (-.17, .03, 1.80), (.21, -.05, 1.76)        # caderas: la de la pierna de atrás y la de la que apoya
ROD_A, TOB_A = (-.52, .42, 1.06), (-.93, .86, .17)         # pierna de atrás, casi recta
ROD_F, TOB_F = (.60, -.46, 1.05), (.05, -.30, .20)         # pierna doblada, bajo el cuerpo
HOM_D, HOM_I = (-.27, .02, 2.86), (.40, .02, 2.90)
COD_D, MUN_D = (-.74, -.10, 3.36), (-.73, -.06, 3.90)      # brazo doblado, mano horizontal
COD_I, MUN_I = (.80, .02, 3.82), (.78, .06, 4.45)          # brazo en alto
# piernas
for c, r, t, s in ((CAD_D, ROD_A, TOB_A, 1), (CAD_I, ROD_F, TOB_F, 2)):
    rama(c, r, .125, .085, 7, .098, .078, giro=.3 * s); rama(r, t, .062, .042, 5, .055, .05, giro=.5 * s)
    c, r, t = A(*c), A(*r), A(*t); d = (t - r) / np.linalg.norm(t - r); at = A(0, 1, 0) - d * d[1]; at /= np.linalg.norm(at)
    eli(r + A(0, -.045, 0), (.075, .07, .085), k=.02); haz(r + at * .05 + d * .03, r + d * .52 + at * .035 + A(.03, 0, 0), .062, .012, .35); haz(r + at * .05 + d * .03, r + d * .46 + at * .03 - A(.035, 0, 0), .058, .012, .35); haz(r + at * .03 + d * .35, t + at * .045, .026, .012)
# pies
def pie(t, dx, dy, plano):
    t = A(*t); d = A(dx, dy, 0); d /= np.linalg.norm(d); n = A(-d[1], d[0], 0)
    talon = t - d * .09; talon[2] = .055 if plano else .13; punta = t + d * .27; punta[2] = .05
    cap(t + A(0, 0, .02), talon, .05, .06, .02); cap(t + A(0, 0, .0), punta, .055, .042, .02); cap(talon, punta, .05, .045, .02)
    for i in range(5):
        a = punta + n * (.052 * (i - 2) / 1.6) - d * .05 * abs(i - 1) * .4; b = a + d * (.115 - .012 * i); a[2] = .05; b[2] = .032; cap(a, b, .026 if i else .03, .018 if i else .026, .01); haz(t + n * .02 * (i - 2) + d * .06, a, .017, .008)
pie(TOB_F, .25, -1, False); pie(TOB_A, -.35, -1, True)
# pelvis, vientre y tronco
eli((.02, .01, 1.84), (.25, .165, .17), k=.05); cap((.02, .0, 1.86), (.045, -.01, 2.22), .17, .155, .05); cap((.045, .0, 2.22), (.075, .02, 2.62), .165, .215, .05)
for s in (-1, 1):
    eli((.02 + s * .105, .13, 1.76), (.13, .12, .15), k=.03)                                     # glúteos
    haz((.02 + s * .22, -.03, 1.93), (.03 + s * .03, -.13, 1.66), .036, .012)                     # pliegue de la ingle
    haz((.045 + s * .16, -.02, 1.93), (.06 + s * .19, -.03, 2.42), .055, .012); haz((.045 + s * .12, .1, 1.95), (.07 + s * .2, .11, 2.7), .065, .015)   # oblicuos y dorsales
    haz((.05 + s * .045, .15, 1.9), (.08 + s * .05, .17, 2.8), .045, .012)                         # espinales
    for i in range(3): eli((.043 + .008 * i + s * .055, -.155 - .012 * i, 2.03 + i * .125), (.05, .024, .056), k=.01)   # abdominales
    for i in range(6):   # costillas
        z = 2.30 + i * .062; w = .185 + .006 * i; haz((.07 + s * .075, -.175 - .008 * i, z - .01 + .012 * i), (.075 + s * (w + .045), -.01, z + .07), .024, .006, .5)
    eli((.075 + s * .125, -.135, 2.70), (.165, .046, .115), ((s * .35, .0, 1), (1, 0, -s * .35)), k=.014)   # pectorales
    eli((.075 + s * .13, .13, 2.72), (.14, .075, .15), k=.02)                                        # omóplatos
eli((.075, .0, 2.70), (.29, .15, .19), k=.04); eli((.07, .04, 2.87), (.30, .115, .10), k=.05)
eli((.02, -.155, 1.63), (.042, .05, .085), k=.012); eli((.02, -.135, 1.62), (.062, .045, .05), k=.012)
# hombros, cuello y cabeza echada atrás
for h, c in ((HOM_D, COD_D), (HOM_I, COD_I)):
    h, c = A(*h), A(*c); d = (c - h) / np.linalg.norm(c - h); eli(h + d * .05, (.105, .105, .15), (d, (0, 1, 0)), k=.03); s = np.sign(h[0] - .07)
    haz((.07 + s * .04, .05, 2.96), h + d * .06 + A(0, .03, .04), .06, .02); haz((.075 + s * .2, -.12, 2.72), h + d * .2 + A(0, -.05, 0), .055, .015); haz((.075 + s * .22, .1, 2.6), h + d * .22 + A(0, .06, 0), .06, .015)
cap((.06, .03, 2.86), (.005, .12, 3.08), .085, .078, .03)
for s in (-1, 1): haz((.065 + s * .03, -.06, 2.9), (.0 + s * .075, .1, 3.12), .028, .01)
eli((.02, .015, 3.0), (.03, .03, .035), k=.012)
CZ = (-.03, .17, 3.22); UP = A(-.16, .56, .80); UP /= np.linalg.norm(UP); FR = A(-.10, -.8, .55); FR -= UP * (FR @ UP); FR /= np.linalg.norm(FR); LA = np.cross(UP, FR)   # UP: coronilla; FR: hacia donde mira la cara
c = A(*CZ); en = lambda u, f, l=0.: c + UP * u + FR * f + LA * l
eli(en(.05, -.01), (.122, .15, .15), (UP, LA), k=.03); eli(en(-.075, .045), (.082, .085, .1), (UP, LA), k=.025)
cap(en(-.17, .10), en(-.06, .0, .08), .032, .03, .015); cap(en(-.17, .10), en(-.06, .0, -.08), .032, .03, .015); eli(en(-.185, .105), (.04, .035, .035), k=.015)   # mandíbula abierta
cap(en(.055, .125, .06), en(.055, .125, -.06), .024, .024, .012); cap(en(.05, .13), en(-.03, .17), .017, .027, .01)
for s in (-1, 1): eli(en(-.03, .1, s * .065), (.035, .03, .03), k=.012); eli(en(.02, .118, s * .045), (.022, .02, .026), k=.01, sg=-1); eli(en(-.01, -.01, s * .112), (.035, .014, .03), k=.01)
eli(en(-.105, .135), (.03, .055, .036), (FR, LA), k=.012, sg=-1)   # la boca
for i in range(14):
    t = -1.25 + 2.5 * i / 13; haz(en(.15 * np.cos(t * .6), .06 - .03 * abs(t), .11 * np.sin(t)), en(-.03, -.125, .1 * np.sin(t)), .02, .008)   # el pelo
# brazos y manos
rama(HOM_D, COD_D, .07, .05, 5, .052, .052, giro=.2); rama(COD_D, MUN_D, .05, .036, 5, .042, .036, giro=.6)
rama(HOM_I, COD_I, .07, .05, 5, .052, .052, giro=.9); rama(COD_I, MUN_I, .05, .036, 5, .042, .036, giro=.1)
for p in (COD_D, COD_I): eli(p, (.058, .058, .058), k=.015)
def mano(m, d, n, ab, curva):
    """palma hacia n, dedos hacia d"""
    m, d, n = A(*m), A(*d), A(*n); d /= np.linalg.norm(d); n = n - d * (n @ d); n /= np.linalg.norm(n); l = np.cross(d, n); c = m + d * .11
    eli(c, (.075, .032, .1), (d, l), k=.02); L = (.17, .2, .19, .15)
    for i in range(4):
        o = (i - 1.5); a = c + d * .075 + l * o * .037; e = d + l * o * ab; e /= np.linalg.norm(e); b = a + e * L[i] * .5 + n * curva * .02; f = b + e * L[i] * .5 + n * curva * .06; cap(a, b, .021, .018, .008); cap(b, f, .018, .012, .006); cap(m + l * o * .015, a, .016, .017, .01)
    a = m + d * .04 - l * .05; b = a - l * .075 + d * .065 + n * .02; cap(a, b, .026, .02, .012); cap(b, b + d * .085 - l * .03, .019, .012, .006)
mano(MUN_D, (-1, -.12, .10), (.1, 0, 1), .10, 1.0); mano(MUN_I, (.12, -.1, 1), (.2, -1, .1), .2, 1.2)
cap(MUN_D, A(*MUN_D) + A(.13, .02, -.02), .034, .026, .02)   # talón de la mano, quebrada hacia atrás

lo = np.min([p[0] for p in PR], 0); hi = np.max([p[1] for p in PR], 0); N = np.ceil((hi - lo) / PASO).astype(int) + 1
F = np.full(N, .2); G = [lo[i] + PASO * np.arange(N[i]) for i in range(3)]
for orden in (1, -1):
    for a, b, f, k in PR:
        if (k > 0) != (orden > 0): continue
        i0 = np.maximum(((a - lo) / PASO).astype(int), 0); i1 = np.minimum(((b - lo) / PASO).astype(int) + 2, N); S = tuple(slice(i0[i], i1[i]) for i in range(3))
        P = np.stack(np.meshgrid(*[G[i][S[i]] for i in range(3)], indexing='ij'), -1); d = f(P.reshape(-1, 3)).reshape(P.shape[:3]); o = F[S]
        if k > 0: h = np.clip(.5 + .5 * (o - d) / k, 0, 1); F[S] = o + (d - o) * h - k * h * (1 - h)
        else: h = np.clip(.5 - .5 * (o + d) / -k, 0, 1); F[S] = o + (-d - o) * h + -k * h * (1 - h)
F = np.maximum(F, -np.broadcast_to(G[2], F.shape))   # plantas de los pies a ras de la base
V, T, NM, _ = marching_cubes(F, 0, spacing=(PASO,) * 3); V += lo; T = T[:, ::-1] if ((np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]) * NM[T[:, 0]]).sum(1) < 0).mean() > .5 else T
# solo la pieza mayor
par = np.arange(len(V))
def raiz(i):
    while par[i] != i: par[i] = par[par[i]]; i = par[i]
    return i
for t in T:
    a, b, c_ = raiz(t[0]), raiz(t[1]), raiz(t[2]); par[b] = a; par[raiz(t[2])] = a
R = np.array([raiz(i) for i in range(len(V))]); u, n = np.unique(R, return_counts=True); m = R == u[n.argmax()]; mp = np.cumsum(m) - 1; T = mp[T[m[T].all(1)]]; V = V[m]; NM = NM[m]
# las normales salen del gradiente del campo
gr = np.stack(np.gradient(F, PASO), -1); q = (V - lo) / PASO; i = np.minimum(q.astype(int), N - 2); fr = q - i; NG = np.zeros_like(V)
for a in (0, 1):
    for b in (0, 1):
        for e in (0, 1): NG += gr[i[:, 0] + a, i[:, 1] + b, i[:, 2] + e] * (np.where(a, fr[:, 0], 1 - fr[:, 0]) * np.where(b, fr[:, 1], 1 - fr[:, 1]) * np.where(e, fr[:, 2], 1 - fr[:, 2]))[:, None]
NG /= np.maximum(np.linalg.norm(NG, axis=1, keepdims=True), 1e-9)
if (np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]) * NG[T[:, 0]]).sum() < 0: T = T[:, ::-1]
mn, mx = V.min(0), V.max(0); b64 = lambda a: base64.b64encode(a.tobytes()).decode()
o = dict(min=[round(float(x), 4) for x in mn], max=[round(float(x), 4) for x in mx], nv=len(V), nt=len(T), v=b64(np.round((V - mn) / (mx - mn) * 65535).astype('<u2')), n=b64(np.round(NG * 127).astype('i1')), t=b64(T.astype('<u2')))
assert len(V) < 65536
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'gfx', 'buscaluz.js')
open(out, 'w').write('/* «En busca de la luz»: malla del monumento (vértices en 16 bits, normales en 8, triángulos). La escribe tools/busca_luz.py: no se edita a mano. */\nexport const LUZ = ' + json.dumps(o, separators=(',', ':')) + ';\n')
print('vértices', len(V), 'triángulos', len(T), 'caja', mn.round(2), mx.round(2), 'KB', os.path.getsize(out) // 1024)
