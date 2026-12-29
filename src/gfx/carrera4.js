/* Carrera 4 de Pereira, de la calle 13 a la calle 24, casa por casa, como se ve en Street View (marzo y mayo de 2024), con el Coliseo Menor
   Rafael Cuartas Gaviria en la esquina de la calle 19 y la Alianza Francesa sobre la calle 21.
   Es una calle de barrio de un solo sentido, hacia el occidente: dos carriles de losas viejas de concreto, andenes anchos y rotos, litografías y
   talleres abajo y vivienda arriba, árboles grandes entre las calles 15 y 19 y una maraña de cables por el costado sur.
   El motor (lotes, fachadas pintadas, calzada, andenes, postes, carros) es el de calle.js; las casas y sus pintores están en carrera4casas.js; el eje,
   los cruces y las cotas de cubierta, en carrera4data.js (tools/carrera4.py). Aquí van el relieve, el coliseo y la Alianza en volumen, los árboles,
   los semáforos y lo pintado en el piso.
   La calle va en dos tramos, a lado y lado de la calle 19: ese cruce es de calle19.js. De la calle 24 al occidente sigue sanjorge.js. */
import * as THREE from 'three';
import { lerp, clamp } from '../util.js';
import { W, CELL, gzRaw } from '../world.js';
import { Buf } from './victoria.js';
import { calle, K, CAL, gt, rgb, enF, marco, hex3, casa, relieve, caja, barra, tubo } from './calle.js';
import { rnd, ringOf, edgeNear } from './pintadas.js';
import { C4D as D } from './carrera4data.js';
import { CASAS4, ESP4, S4, N4 } from './carrera4casas.js';

export const C4 = { ready: false, tramos: [], arboles: 0, tri: 0, coliseo: false, alianza: false };
const X = D.cruces, X13 = X[13], X19 = X[19], X24 = X[24], FIN = X24;

/* ───────── el eje ───────── */
const AD = [0]; for (let k = 1; k < D.eje.length; k++) AD.push(AD[k - 1] + Math.hypot(D.eje[k][0] - D.eje[k - 1][0], D.eje[k][1] - D.eje[k - 1][1]));
function st(x, y) {
  let bd = 1e18, bs = 0, bo = 0; const E = D.eje, n = E.length;
  for (let k = 1; k < n; k++) { const a = E[k - 1], b = E[k], sx = b[0] - a[0], sy = b[1] - a[1], l = Math.hypot(sx, sy), u = ((x - a[0]) * sx + (y - a[1]) * sy) / l / l, t = k === 1 ? Math.min(1, u) : k === n - 1 ? Math.max(0, u) : clamp(u, 0, 1), dx = x - a[0] - sx * t, dy = y - a[1] - sy * t, d = dx * dx + dy * dy; if (d < bd) { bd = d; bs = AD[k - 1] + l * t; bo = (sx * dy - sy * dx) / l; } }
  return [bs, bo];
}
/* las vías del mapa que corren sobre el eje */
function eje() {
  const AX = D.eje.map(p => p.slice()), P = [], cerca = (x, y, m) => { const q = st(x, y); return q[0] > -3 && q[0] < FIN + 3 && Math.abs(q[1]) < m; };
  for (const r of W.roads) { if (r.cls > 2 || !r.P || P.includes(r.P)) continue; const Q = r.P; for (let k = r.a; k < r.b; k++) { const x0 = Q[k * 2], y0 = Q[k * 2 + 1], x1 = Q[k * 2 + 2], y1 = Q[k * 2 + 3]; if (Math.abs(x1 - x0) < 8 || Math.abs(y1 - y0) > Math.abs(x1 - x0) * .5) continue; if (cerca((x0 + x1) / 2, (y0 + y1) / 2, 4) && cerca(x0, y0, 5) && cerca(x1, y1, 5)) { P.push(Q); break; } } }
  return { AX, P };
}

/* ───────── el relieve ─────────
   La malla de 30 m traía sobre la calle escalones de hasta 3 m entre cuadra y cuadra. La calle de verdad sube pareja desde la calle 13 hasta la 16 y de
   ahí baja despacio hasta la 24. PERFIL es la cota en cada esquina (la del juego donde ya estaba bien; entre medias, las cotas de terreno del IGAC).
   En la calle 19 no se toca nada, porque ese cruce y su bajada son de calle19.js. */
const PERFIL = [[X[13], 1398.7], [X[14], 1400.3], [X[15], 1402.4], [X[16], 1403.2], [X[17], 1402.3], [X[18], 1401.2], [X[19], 1400.2], [X[20], 1399.9], [X[21] - 40, 1399.4], [X[22], 1397], [X[23], 1395.4], [X[24], 1393.3]];
const tramoEn = (T, s) => { if (s <= T[0][0]) return T[0][1]; for (let k = 1; k < T.length; k++) if (s < T[k][0]) return lerp(T[k - 1][1], T[k][1], (s - T[k - 1][0]) / (T[k][0] - T[k - 1][0])); return T[T.length - 1][1]; };
const suave = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export function padCarrera4() {
  const obra = (x, y, z) => { const [s, o] = st(x, y), w = suave((46 - Math.abs(o)) / 36) * suave((s + 26) / 26) * suave((FIN + 16 - s) / 16) * suave((Math.abs(x - 2957) - 10) / 14); return w > 0 ? lerp(z, tramoEn(PERFIL, s), w) : z; };
  /* se calcula en los nudos de la malla de 6 m y se interpola en sus dos triángulos: así lo que se pisa es lo que se dibuja */
  const M = new Map(), nudo = (i, j) => { const k = i * 16384 + j; let v = M.get(k); if (v === undefined) { const z = gzRaw(i * 6, j * 6); v = obra(i * 6, j * 6, z) - z; M.set(k, v); } return v; };
  const top = (x, y, z) => { const i = Math.floor(x / 6), j = Math.floor(y / 6), u = x / 6 - i, v = y / 6 - j, a = nudo(i, j), d = nudo(i + 1, j + 1); if (u >= v) { const b = nudo(i + 1, j); return z + a + (b - a) * u + (d - b) * v; } const e = nudo(i, j + 1); return z + a + (d - e) * u + (e - a) * v; };
  (W.pads = W.pads || []).push({ x0: 2466, y0: 3724, x1: 3552, y1: 3948, top, cut: top, calles: true });
}

/* ───────── las casas que no salen en las fotos ─────────
   El alto sale de la cota de cubierta del IGAC (o del mapa, donde al IGAC le falta la manzana); la fachada, de un surtido de la calle, sembrado por lote. */
function alto(pt, sd, s0, s1) {
  const z = []; for (let k = 0; k < 9; k++) { const s = lerp(s0, s1, (k + .5) / 9), f = D.frentes.find(f => f[0] === sd && f[1] <= s && f[2] >= s); if (f) z.push(lerp(f[3], f[4], (s - f[1]) / (f[2] - f[1] || 1))); }
  if (z.length < 3) return 0; z.sort((a, b) => a - b); const p = pt((s0 + s1) / 2, sd * 6); return z[z.length >> 1] - gt(p[0], p[1]);
}
function barrio(l, h) {
  if (h < 2.4) h = W.bH[l.b]; const R = rnd(400 + Math.round(l.s0 * 13) + (l.sd > 0 ? 0 : 7)), w = l.s1 - l.s0, n = clamp(Math.round(h / 3.2), 1, 5), de = A => A[(R() * A.length) | 0], com = R() < .6;
  const sp = { n, h: clamp(h, n * 2.9 + .6, n * 3.4 + 1), w: de(['#dcdad4', '#d6cdb4', '#cfc49a', '#c4c6c8', '#d9d9d6', '#b9bcc4', '#d8b48a', '#b4c0b0', '#c9a08a', '#cfd4da']), zo: de(['rgba(0,0,0,.2)', '#7a7a76', '#8a4a34', '#4a5a6a', '#a83a2e']), zh: .7 + R() * .5, dc: de(['#3a2c24', K.ne, '#6a6c70', '#4a5a6a', '#7a2a24']), rj: R() < .65 ? K.ne : K.bl, sh: de(['#8d8f92', '#a4a6a4', '#3a3c40', '#6a5a4c']), vf: de(['#3a2c24', '#d9d9d4', '#5a5c5e']), bal: de(['rej', 'par', 'rej']), gen: 1 };
  sp.balc = sp.w; sp.g = com ? (w > 9 ? de(['cpca', 'acpc', 'apcc']) : w > 5.5 ? de(['ac', 'cp', 'pca']) : w > 3.4 ? de(['cp', 'a']) : 'c') : w > 8 ? de(['vpvP', 'Pvpv']) : w > 5 ? de(['pv', 'vPp', 'pvv']) : w > 3 ? 'pv' : 'p'; sp.pc = de(['#6a6c70', '#4a3a2c', '#5a5d60']); sp.u = w > 8 ? de(['VvV', 'vbv', 'VV']) : w > 5 ? de(['vv', 'V', 'bv']) : 'v';
  if (R() < .22) { sp.w = K.la; sp.m = 'lad'; } else if (n > 1 && R() < .3) { sp.fr = 1; sp.tr = de(['#a83a2e', '#d8743a', '#e6e4dc', '#4a5a6a']); } if (n === 1 && R() < .45) sp.teja = 1; else if (com && R() < .3) sp.aw = de(['#3a3c40', '#b8382e', '#2f5f9a', '#c8743a']); if (R() < .15) sp.graf = .5; return sp;
}
const salta = (A, B, T, x) => l => { const c = (l.s0 + l.s1) / 2; if (c < A || c > B) return true; const t = T.find(t => t[0] === l.sd && c >= t[1] && c < t[2]); if (!t) T.push([l.sd, l.s0, l.s1, barrio(l, alto(x.pt, l.sd, l.s0, l.s1))]); return false; };

/* ───────── árboles de los andenes: [s, costado, alto, copa], situados sobre las fotos ───────── */
const ARB = [[215, S4, 9, 4], [219, S4, 7, 4.5], [224.5, S4, 10, 9], [232.5, S4, 10.5, 9.5], [244, S4, 9, 8], [262, S4, 9.5, 8.5], [198, N4, 5, 4], [258, N4, 8, 6.5],
  [292, N4, 8, 7], [314.5, N4, 8.5, 7], [336, N4, 12, 11], [352, N4, 9.5, 8], [347, S4, 9.5, 8.5], [361, S4, 8.5, 7], [309, S4, 8, 6.5],
  [392.5, N4, 9, 8.5], [406.5, N4, 9.5, 8], [424, N4, 8.5, 7], [438, N4, 12, 10], [456, N4, 9, 8], [404.5, S4, 10.5, 9.5], [391, S4, 9, 7.5], [444.5, S4, 10.5, 9.5], [459, S4, 9, 7],
  [487, N4, 9, 8], [494, N4, 10.5, 9], [504, N4, 11, 10], [542, N4, 10, 9], [552, N4, 8.5, 7], [496, S4, 8, 6.5], [538.5, S4, 9.5, 7.5], [524, S4, 8.5, 7],
  [721, N4, 3.4, 2.6], [729.5, N4, 2.6, 2.2], [728.5, S4, 4, 4.4], [820, N4, 11, 10], [833, N4, 12, 11], [842, N4, 8, 7], [907, S4, 9, 8], [909, N4, 3.2, 2.8], [962, N4, 8, 5.5], [969, N4, 9, 8], [979.5, N4, 9.5, 7.5], [983, N4, 5.5, 4.5], [1002, N4, 9.5, 9]];
const planta = (T, L) => { for (const [s, sd, h, w] of L) { const p = T.pt(s, sd * (T.HW + 1)), x = Math.round(p[0] * 2) / 2, y = Math.round(p[1] * 2) / 2, ci = Math.min(W.ly - 1, (y / CELL) | 0) * W.lx + Math.min(W.lx - 1, (x / CELL) | 0); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); (W.forceTree = W.forceTree || new Map()).set(Math.round(x * 2) + '_' + Math.round(y * 2), { sp: 0, h, w }); C4.arboles++; } };

/* ───────── el Coliseo Menor ─────────
   La planta es la del IGAC. La reforma de 2023 le puso la piel: lámina acanalada vino en paneles inclinados entre costillas de concreto a la vista, que
   salen de las columnas y se abren sobre el andén; atrás, retirada, la planta baja de bloque con sus puertas de vidrio, bajo las graderías. Por la calle
   19 la lámina baja en diagonal con las graderías y deja ver la cuña de concreto. u va del oriente al occidente por el frente; v, de la carrera al fondo. */
const COL = { v0: -1.55, v1: -.95, zb: 5.7, zt: 12, cum: 14.6, vc: 18, fondo: 11, codo: 13.5 };
function coliseo(T) {
  const { BL, QS } = T, [sw, se, ne, nw] = D.coliseo, P = (u, v, z) => { const a = u / 36, b = v / 45; return [lerp(lerp(se[0], sw[0], a), lerp(ne[0], nw[0], a), b), lerp(lerp(se[1], sw[1], a), lerp(ne[1], nw[1], a), b), z]; };
  const suelo = (u, v) => { const p = P(u, v, 0); return gt(p[0], p[1]); }, z0 = Math.max(suelo(1, 0), suelo(18, 0), suelo(35, 0)) + .3, zE = Math.max(z0 + 1, suelo(-1, 22) + 3.2);
  const co = rgb('#aaa598'), cs = rgb('#8a867b'), osc = rgb('#5c5a54'), vino = [rgb('#9a2f42'), rgb('#7c2233')], q4 = (a, b, c, d, col) => BL.quad(a, b, c, d, null, col);
  const cum = v => (v < COL.vc ? lerp(COL.zt, COL.cum, (v - COL.v1) / (COL.vc - COL.v1)) : lerp(COL.cum, COL.fondo, (v - COL.vc) / (45 - COL.vc)));
  /* lámina del frente: cuatro paños, uno por luz, con el acanalado horizontal; cada paño se inclina hacia la calle */
  const EJES = [.45, 9.2, 18, 26.8, 35.55], PZ = .3, lam = (u0, u1, vA, vB, zA, zB) => { const n = Math.ceil((zB - zA) / PZ); for (let k = 0; k < n; k++) { const a = k / n, b = (k + .62) / n, c = (k + 1) / n, f = (t, z) => [lerp(vA, vB, t), z0 + lerp(zA, zB, t) + z]; const [v0, h0] = f(a, 0), [v1, h1] = f(b, 0), [v2, h2] = f(c, 0); q4(P(u1, v0, h0), P(u0, v0, h0), P(u0, v1, h1), P(u1, v1, h1), vino[0]); q4(P(u1, v1, h1), P(u0, v1, h1), P(u0, v2, h2), P(u1, v2, h2), vino[1]); } };
  for (let k = 0; k < 4; k++) { const a = EJES[k] + .3, b = EJES[k + 1] - .3; lam(a, b, COL.v0, COL.v1, COL.zb, COL.zt); for (let j = 0; j < 4; j++) { const va = lerp(COL.v0 + .1, 2.3, j / 4), vb = lerp(COL.v0 + .1, 2.3, (j + 1) / 4), za = z0 + lerp(COL.zb + .1, 4.7, j / 4), zb = z0 + lerp(COL.zb + .1, 4.7, (j + 1) / 4); q4(P(a, va, za), P(b, va, za), P(b, vb, za), P(a, vb, za), osc); q4(P(a, vb, za), P(b, vb, za), P(b, vb, zb), P(a, vb, zb), cs); } }
  /* columnas y costillas: el pilar, la ménsula que se abre y la aleta que sube escalonada por fuera de la lámina */
  const prisma = (u0, u1, pts, col) => { const m = pts.length; for (let k = 0; k < m; k++) { const [va, za] = pts[k], [vb, zb] = pts[(k + 1) % m]; q4(P(u0, va, z0 + za), P(u1, va, z0 + za), P(u1, vb, z0 + zb), P(u0, vb, z0 + zb), col); } for (const u of [u0, u1]) for (let k = 1; k < m - 1; k++) BL.tri(P(u, pts[0][0], z0 + pts[0][1]), P(u, pts[k][0], z0 + pts[k][1]), P(u, pts[k + 1][0], z0 + pts[k + 1][1]), null, cs); };
  for (const u of EJES) { prisma(u - .45, u + .45, [[1.3, -1.2], [.15, -1.2], [.15, 3.7], [1.3, 3.7]], co); prisma(u - .45, u + .45, [[1.5, 3.5], [.15, 3.5], [-1.95, 5.5], [-1.95, 6.3], [1.5, 6.3]], co); prisma(u - .3, u + .3, [[-1.4, 6.2], [-1.95, 6.2], [-1.75, 9.2], [-1.2, 9.2]], co); prisma(u - .26, u + .26, [[-1.1, 9.1], [-1.6, 9.1], [-1.2, 12.35], [-.8, 12.35]], co); }
  /* planta baja retirada, pintada: cuatro luces, de occidente a oriente como se ven desde la calle */
  const cuadra = (Q, a, b, za, zb, paint, below, k) => Q.push({ p0: [a[0], a[1], 0], p1: [b[0], b[1], 0], z0: za, z1: zb, paint, below, w: Math.hypot(b[0] - a[0], b[1] - a[1]), h: zb - za, k: k || 1 });
  cuadra(QS, P(36, 2.25, 0), P(0, 2.25, 0), z0, z0 + 4.8, ESPCOL.frente, 1.4, 1.2);
  /* gradas de la entrada y jardinera redondeada de la esquina */
  for (let k = 0; k < 4; k++) { const v = -.1 + k * .36, h = .02 + .15 * (k + 1), F = { a: P(1.4, 2.25, 0), tx: 0, ty: 0 }; const a = P(1.4, 0, 0), b = P(8.6, 0, 0), l = Math.hypot(b[0] - a[0], b[1] - a[1]); F.a = [a[0], a[1]]; F.tx = (b[0] - a[0]) / l; F.ty = (b[1] - a[1]) / l; F.nx = -F.ty; F.ny = F.tx; if (F.nx * (P(5, 9, 0)[0] - P(5, 0, 0)[0]) + F.ny * (P(5, 9, 0)[1] - P(5, 0, 0)[1]) < 0) { F.nx = -F.nx; F.ny = -F.ny; } caja(BL, F, 0, l, v, 2.3, z0 - .8, z0 + h - .25, rgb(['#9a968b', '#a19d92', '#a8a499', '#afaba0'][k])); }
  { const c = P(-1.7, .4, 0), z = gt(c[0], c[1]) + .2; tubo(BL, c[0], c[1], z - .6, z + .7, 1.45, 1.45, co, 14); tubo(BL, c[0], c[1], z + .68, z + .74, 1.25, 1.25, rgb('#4a3a2c'), 12); for (let k = 0; k < 16; k++) { const a = k * 2.4, r = .25 + (k % 4) * .28, x = c[0] + Math.cos(a) * r, y = c[1] + Math.sin(a) * r; barra(BL, [x, y, z + .7], [x + Math.cos(a) * .35, y + Math.sin(a) * .35, z + 1.15 + (k % 3) * .2], .05, rgb(k % 2 ? '#3f6a34' : '#6a8a3f')); } }
  /* costado de la calle 19: lámina recortada en diagonal, franja por franja */
  const uE = -.18, bajo = v => (v < COL.codo ? lerp(z0 + COL.zb, zE, (v - COL.v0) / (COL.codo - COL.v0)) : zE), techo = v => z0 + cum(v);
  { const zA = zE, zB = z0 + COL.cum, n = Math.ceil((zB - zA) / PZ), izq = z => (z < z0 + COL.zb ? lerp(COL.codo, COL.v0, (z - zE) / (z0 + COL.zb - zE)) : z < z0 + COL.zt ? lerp(COL.v0, COL.v1, (z - z0 - COL.zb) / (COL.zt - COL.zb)) : lerp(COL.v1, COL.vc, (z - z0 - COL.zt) / (COL.cum - COL.zt))), der = z => (z < z0 + COL.fondo ? 45 : lerp(45, COL.vc, (z - z0 - COL.fondo) / (COL.cum - COL.fondo)));
    for (let k = 0; k < n; k++) for (const [a, b, c] of [[k, k + .62, vino[0]], [k + .62, k + 1, vino[1]]]) { const za = lerp(zA, zB, a / n), zb = lerp(zA, zB, b / n); q4(P(uE, izq(za), za), P(uE, der(za), za), P(uE, der(zb), zb), P(uE, izq(zb), zb), c); } }
  /* canto inferior de la lámina, muro bajo ella y bajante roja */
  for (const [va, vb] of [[COL.v0, COL.codo], [COL.codo, 45]]) q4(P(uE, va, bajo(va)), P(uE, vb, bajo(vb)), P(.5, vb, bajo(vb)), P(.5, va, bajo(va)), osc);
  const g2 = suelo(-1, 24) + .15; cuadra(QS, P(.35, 0, 0), P(.35, 45, 0), g2, z0 + COL.zb + .1, ESPCOL.costado(z0 - g2, zE - g2, z0 + COL.zb - g2), 2.4, .8);
  { const r = rgb('#a82a30'), z = suelo(-.4, 2) + .1; barra(BL, P(-.05, .3, z0 + 5.2), P(-.05, 2.2, z0 + 4.5), .09, r); barra(BL, P(-.05, 2.2, z0 + 4.5), P(-.05, 2.2, z), .09, r); }
  /* cubierta a dos aguas, muro del fondo y culata occidental */
  const tj = rgb('#8f2f3f'), n = 12; for (const [va, vb] of [[COL.v1, COL.vc], [COL.vc, 45]]) for (let k = 0; k < n; k++) { const a = lerp(-.18, 36.1, k / n), b = lerp(-.18, 36.1, (k + 1) / n), t = .94 + (k % 2) * .08; q4(P(a, va, techo(va)), P(b, va, techo(va)), P(b, vb, techo(vb)), P(a, vb, techo(vb)), [tj[0] * t, tj[1] * t, tj[2] * t]); }
  { const g = Math.min(suelo(2, 46), suelo(34, 46)) - 1.5, c = rgb('#a09c91'); q4(P(-.18, 45, g), P(36.1, 45, g), P(36.1, 45, techo(45)), P(-.18, 45, techo(45)), c); q4(P(36.1, .15, g), P(36.1, 45, g), P(36.1, 45, techo(45)), P(36.1, COL.vc, techo(COL.vc)), c); BL.tri(P(36.1, .15, g), P(36.1, COL.vc, techo(COL.vc)), P(36.1, COL.v1, techo(COL.v1)), null, c); }
  C4.coliseo = true;
}
/* lo pintado del coliseo: la planta baja del frente y la del costado de la calle 19 */
const LZ = 'rgba(255,238,205,.75)', bloque = (d, x, y, w, h) => { d.f(x, y, w, h, '#8b8d8b'); for (let q = y; q < y + h; q += .2) d.f(x, q, w, .018, 'rgba(225,225,220,.35)'); for (let q = y, k = 0; q < y + h; q += .2, k++) for (let p = x + (k % 2) * .2; p < x + w; p += .4) d.f(p, q, .016, .2, 'rgba(225,225,220,.28)'); d.n(x, y, w, h, 5, ['rgba(40,40,40,.09)', 'rgba(255,255,255,.08)'], .18, .38); };
const persiana = (d, x, y, w, h) => { d.f(x, y, w, h, '#a4a8aa'); for (let q = y; q < y + h; q += .1) d.f(x, q, w, .045, '#666a6c'); for (let k = 1; k < 4; k++) d.f(x + w * k / 4 - .03, y, .06, h, '#c4c6c6'); };
const puertasV = (d, x, w, h, n) => { d.gl(x, 0, w, h, { c0: '#6f7c84', c1: '#262d32', m: w / n, tr: [h * .33, h * .66], mw: .1, fr: '#a9adb0', lit: LZ }); for (let k = 2; k < n; k += 2) d.f(x + w * k / n - .07, 0, .14, h, '#c4c7c8'); };
const pendon = (d, x, y, w, h, t) => { const A = ['#3f9a3f', '#e0c030', '#2a6ab8', '#c8402c', '#e8e4d8']; d.f(x, y, w, h, '#5aa83f'); for (let k = 0; k < 7; k++) { const a = x + w * k / 7; d.poly([[a, y], [a + w / 9, y], [a + w / 7, y + h], [a + w / 30, y + h]], A[k % 5]); } d.el(x + w * .12, y + h * .5, .3, .34, '#2a4a9a'); d.el(x + w * .88, y + h * .5, .3, .34, '#e0b020'); if (t) d.t(t, x + w * .5, y + h * .5, h * .5, '#ffffff', { mw: w * .62, wt: '900', lit: '#fff' }); d.lit(x, y, w, h, 'rgba(255,255,255,.12)'); };
const ESPCOL = {
  frente: (d, w, h) => { d.f(0, -1.4, w, h + 1.4, '#8f8c83'); const a = w / 4; d.f(0, 3.3, w, h - 3.3, '#6f6d66'); d.g(0, 3.3, w, h - 3.3, 'rgba(0,0,0,.45)', 'rgba(0,0,0,0)');
    bloque(d, .3, -1.4, a - .6, 3.5); persiana(d, .5, 2.2, a - 1, 1); for (const [k, t] of [[1, 'COLISEO MENOR'], [2, '']]) { puertasV(d, k * a + .8, a - 1.6, 2.35, 8); pendon(d, k * a + .7, 2.5, a - 1.4, .85, t); }
    bloque(d, 3 * a + .3, -1.4, a - .6, 3.7); d.gl(3 * a + .5, 2.45, a * .62, .85, { c0: '#8a979e', c1: '#39434a', m: a * .15, fr: '#c4c7c8', lit: LZ }); persiana(d, 3 * a + .5 + a * .62, 2.45, a * .26, .85); d.f(3 * a + a * .42, .35, a * .52, 2, '#55595b'); d.gl(3 * a + a * .44, .4, a * .48, 1.9, { c0: '#7f8d95', c1: '#20272c', m: a * .12, mw: .09, fr: '#c9ccce', lit: LZ }); d.g(0, -1.4, w, 1.6, 'rgba(40,36,30,0)', 'rgba(40,36,30,.35)'); },
  /* zc, zl y zh: alturas, sobre el andén de abajo, del andén de la carrera, de la lámina ya horizontal y de su esquina */
  costado: (zc, zl, zh) => (d, w, h) => { const c = w * .335; d.f(0, -2.4, w, h + 2.4, '#8d9187'); bloque(d, 0, -2.4, c, h + 2.4); d.f(0, -2.4, w * .05, h + 2.4, '#a19d92'); d.f(0, zc - .3, c, .3, '#a8a499'); d.poly([[0, -2.4], [c, -2.4], [c, zc - .5], [0, zc + .1]], '#98958b'); d.poly([[0, zh], [0, zh - .7], [c, zl - .7], [c, zl]], '#a5a196');
    d.f(w * .335, -2.4, w * .19, h + 2.4, '#8a8f80'); const y = 0, hd = Math.min(zl - .25, 2.9); d.gl(w * .54, y, w * .23, hd, { c0: '#93a4ac', c1: '#333d43', m: w * .0288, tr: [hd * .33, hd * .66], mw: .11, fr: '#eceeed', lit: LZ }); for (let k = 0; k <= 4; k++) d.f(w * (.54 + k * .0575) - .09, 0, .18, hd, '#eceeed'); d.f(w * .78, -2.4, w * .22, 3.4, '#959789'); d.gl(w * .79, 1.05, w * .19, hd - 1.05, { c0: '#93a4ac', c1: '#333d43', m: w * .032, fr: '#d9dbda', lit: LZ }); d.g(0, -2.4, w, 2.8, 'rgba(40,36,30,0)', 'rgba(40,36,30,.35)'); },
};

/* ───────── la Alianza Francesa y el comienzo de la calle 21 ─────────
   [x, y] un punto del muro que da a la calle, su casa y el sentido. Los muros se hallan por cercanía en las construcciones del mapa. */
const CL21 = [[2772.2, 3824.5, { esp: 'alianza', w: '#ebe5d3', h: 5.4 }], [2771, 3814.5, { esp: 'casaAmarilla', w: '#dcc88a', h: 4.8 }], [2772.8, 3834, { esp: 'gris3', w: '#b4b1a8', h: 9.4 }], [2774, 3841.3, { esp: 'moderno21', w: '#c4c1b6', h: 9.6 }], [2770.7, 3807.7, { esp: 'roja3', w: '#b8482c', h: 9.2 }], [2768.5, 3800.7, { esp: 'moderno21', w: '#c4c1b6', h: 12 }], [2765.7, 3843, { esp: 'roja1', w: '#8f3434', h: 4.8 }]];
function lotes21() {
  C4.l21 = []; for (const [x, y, sp] of CL21) { let b = -1, bd = 9; for (let q = 0; q < W.nb; q++) { if (W.bHide[q] || Math.abs(W.bCx[q] - x) > 30 || Math.abs(W.bCy[q] - y) > 30) continue; const P = ringOf(q).P, k = edgeNear(q, x, y), a = P[k], c = P[(k + 1) % P.length], d = Math.hypot((a[0] + c[0]) / 2 - x, (a[1] + c[1]) / 2 - y); if (d < bd) { bd = d; b = q; } }
    if (b < 0 || bd > 3.5) continue; const F = marco(b, edgeNear(b, x, y), [2768.8, y]), za = gt(F.a[0] + F.nx, F.a[1] + F.ny), zc = gt(F.c[0] + F.nx, F.c[1] + F.ny), piso = W.bZ1[b] - W.bH[b], zb = Math.max(za, zc) + .2;
    W.bZ1[b] = zb + sp.h; W.bH[b] = Math.max(2.6, W.bZ1[b] - piso); W.bKind[b] = 0; W.bRect[b] = 0; const c = hex3(sp.w); W.bAttr[b] |= 16; for (let k = 0; k < 3; k++) W.bRGB[b * 3 + k] = c[k]; (W.bPlain = W.bPlain || new Map()).set(b, -1); C4.l21.push({ b, F, sp, zb }); }
}
function calle21(T) {
  const { BL, QN } = T; for (const l of C4.l21) { const { F, sp, zb } = l; QN.push({ p0: enF(F, 0, .1, 0), p1: enF(F, F.l, .1, 0), z0: zb, z1: zb + sp.h, paint: ESP4[sp.esp], below: 1.6, w: F.l, h: sp.h, k: sp.esp === 'alianza' ? 1.5 : .8 });
    if (sp.esp !== 'alianza') continue; const w = F.l, ne = [.015, .015, .018], as = rgb('#c4c4be');
    /* remate de teja, rejas de forja en resalto, reflector y las dos banderas en sus astas inclinadas */
    caja(BL, F, 0, w, .02, .22, zb + sp.h - .06, zb + sp.h + .08, rgb('#8a4a38')); for (const [a, b, y0, y1] of [[.045, .175, 1.2, 3.2], [.67, .96, .9, 3]]) { for (let u = w * a; u <= w * b + .01; u += .26) caja(BL, F, u, u + .035, .3, .335, zb + y0, zb + y1, ne); for (const z of [y0, (y0 + y1) / 2, y1]) caja(BL, F, w * a, w * b, .29, .34, zb + z, zb + z + .04, ne); for (const u of [w * a, w * b]) for (const z of [y0, y1]) caja(BL, F, u - .02, u + .02, .1, .32, zb + z, zb + z + .04, ne); }
    barra(BL, enF(F, w * .74, .1, zb + 4.8), enF(F, w * .74, .75, zb + 5.15), .03, ne); caja(BL, F, w * .74 - .16, w * .74 + .16, .65, .95, zb + 5.02, zb + 5.16, ne);
    for (const [u, c] of [[.03, ['#f0c81e', '#f0c81e', '#23408f', '#c4242c'].map(rgb)], [.665, ['#23408f', '#f0f0ee', '#cc2c36'].map(rgb)]]) { const a = [.1, 3.75], b = [1.25, 5.35]; barra(BL, enF(F, w * u, a[0], zb + a[1]), enF(F, w * u, b[0], zb + b[1]), .025, as); const m = c.length, col = u < .1, L = 1.5, H = 1; /* la tela cuelga del asta */
      for (let k = 0; k < m; k++) { const t0 = .4 + .6 * k / m, t1 = .4 + .6 * (k + 1) / m, p = (t, dz, du) => enF(F, w * u + (du || 0), lerp(a[0], b[0], t), zb + lerp(a[1], b[1], t) - dz); if (col) { const q = (t, j) => p(t, L * j / m, .06 * Math.sin(j * 2 + t * 5)); BL.quad(q(.4, k), q(1, k), q(1, k + 1), q(.4, k + 1), null, c[k]); } else BL.quad(p(t0, 0, 0), p(t1, 0, 0), p(t1, L * (H - .1 * k), .1), p(t0, L * (H - .1 * k), -.05), null, c[k]); } }
    C4.alianza = true; }
}

/* ───────── las piezas sueltas de un tramo ───────── */
function piezas(o) { return T => {
  const { C, L, at, pt, p3, QN, QS, BL, Fd, grp, marcoEje, HW, S0, S1, ZA, ZC, calco } = T, BT = new Buf(), bla = rgb('#dcdbd4'), ama = rgb('#d8a82a'), zC = ZC + .03;
  const tira = (s0, s1, o0, o1, z, col) => { const n = Math.max(1, Math.ceil(Math.abs(s1 - s0) / 1.2)); for (let k = 0; k < n; k++) { const a = lerp(s0, s1, k / n), b = lerp(s0, s1, (k + 1) / n); BT.quad(p3(a, o0, z), p3(b, o0, z), p3(b, o1, z), p3(a, o1, z), null, col); } };
  /* edificio que el mapa no trae: su fachada en el paramento y el volumen detrás */
  for (const [sd, s0, s1, sp, fondo, of] of o.edif || []) { const pm = pt((s0 + s1) / 2, sd * of), zb = gt(pm[0], pm[1]) + ZA - .02, h = sp.h, a = pt(sd > 0 ? s0 : s1, sd * of), b = pt(sd > 0 ? s1 : s0, sd * of), F = marcoEje(s0, sd * of), q = at((s0 + s1) / 2);
    (sd > 0 ? QN : QS).push({ p0: [a[0], a[1], 0], p1: [b[0], b[1], 0], z0: zb, z1: zb + h, paint: sp.esp ? ESP4[sp.esp] : casa(sp, false, null), below: 1.1, w: s1 - s0, h, k: 1 }); caja(BL, F, 0, s1 - s0, sd > 0 ? .06 : -fondo, sd > 0 ? fondo : -.06, zb - 2, zb + h, rgb(sp.w)); if (!sp.esp) relieve(BL, { a, tx: sd * q[2], ty: sd * q[3], nx: sd * q[3], ny: -sd * q[2] }, 0, s1 - s0, zb, h, sp, sp.g || ''); C.n++; }
  for (const s of o.cebras || []) for (let q = -HW + .35; q < HW - .4; q += .95) tira(s, s + 2.8, q, q + .5, zC, bla);
  /* rampas amarillas y negras de los parqueaderos: [costado, s0, s1] */
  for (const [sd, a, b] of o.rampas || []) { const n = Math.max(3, Math.round((b - a) / .9)); for (let k = 0; k < n; k++) { const s = lerp(a, b, k / n); tira(s, s + (b - a) / n * .55, sd * (HW + .2), sd * (HW + 2.2), ZA + .025, ama); } }
  /* semáforos: poste a rayas al costado sur, antes de la esquina, con el brazo gris sobre la calzada */
  for (const s of o.semaforos || []) { const F = marcoEje(s, HW + .55), z = gt(F.a[0], F.a[1]) + ZA, g = rgb('#9a9d9c'); for (let k = 0; k < 6; k++) tubo(BL, F.a[0], F.a[1], z + k * .35 - (k ? 0 : .2), z + (k + 1) * .35, .085, .085, k % 2 ? [.78, .78, .75] : [.015, .015, .018], 8); tubo(BL, F.a[0], F.a[1], z + 2.1, z + 5.2, .08, .06, g, 8); const a = [F.a[0], F.a[1], z + 5.1], b = enF(F, 0, -HW - .6, z + 5.7); barra(BL, a, b, .05, g);
    for (const [ob, zb] of [[-HW - .5, 5.05], [-.02, 2.5]]) { const p = enF(F, 0, ob, 0), G = { a: [p[0], p[1]], tx: F.tx, ty: F.ty, nx: F.nx, ny: F.ny }; caja(BL, G, -.15, .13, -.17, .17, z + zb - .5, z + zb + .5, [.02, .02, .025]); for (const [dz, c] of [[.2, [.85, .12, .1]], [-.1, [.85, .65, .1]], [-.4, [.15, .7, .3]]]) caja(BL, G, -.18, -.15, -.09, .09, z + zb + dz, z + zb + dz + .19, c); } }
  if (o.mas) o.mas(T, tira, cajaEn);
  const me = BT.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }), false, 3); if (me) { me.name = 'pintura'; grp.add(me); C.tri += BT.i.length / 3; } }; }
const cajaEn = (T, s, o, l, a, h, col) => { const F = T.marcoEje(s - l / 2, o), z = gt(F.a[0], F.a[1]) + T.ZA; caja(T.BL, F, 0, l, -a / 2, a / 2, z - .3, z + h, col); return z; };
/* muro o reja por el paramento, donde no hay construcción: [costado, s0, s1, alto, color] */
const muros = (T, L) => { for (const [sd, a, b, h, c] of L) { const n = Math.max(1, Math.round((b - a) / 3)); for (let k = 0; k < n; k++) { const s = lerp(a, b, (k + .5) / n); cajaEn(T, s, sd * (T.Fd(sd, s) + .1), (b - a) / n + .02, .18, h, rgb(c)); } } };

/* ───────── los dos tramos ───────── */
const BO = 3.2;
const comun = (o, i0, i1, tr) => ({ eje, largo: 1036, sentido: 1, farola: -1, esp: ESP4, sinEsquina: [i0, i1].filter(i => i >= 0), HW: 3.3, anden: 5.2, BOCA: BO, hwFarola: 4.2, posteCol: [.3, .29, .27], tono: .86, tapa: 1.6, lienzo: [4096, 2048],
  antes: T => { o.x.pt = T.pt;
    /* bajo la calzada nueva no se tienden la de siempre ni los discos de sus nudos */
    const bajo = (x, y) => { const q = T.st(x, y); return q[0] > T.S0 + .5 && q[0] < T.S1 - .5 && Math.abs(q[1]) < T.HW - .1; };
    for (const Q of [...T.vias, ...T.C.otros]) { const pv = Q.sinCalzada; Q.sinCalzada = (x, y) => (pv && pv(x, y)) || bajo(x, y); }
    if (W.junc) for (const J of W.junc) if (bajo(J.x, J.y)) { J.plano = true; J.lift = -10; } },
  /* en la calle 19 la calzada llega hasta el borde de la otra y los andenes, hasta su paramento */
  prep: T => { const c = T.C.cruces; if (tr.fin !== undefined) c[c.length - 1] = tr.fin + BO; if (tr.ini !== undefined) c[0] = tr.ini - BO; if (W.cellPT) planta(T, ARB.filter(a => a[0] > T.S0 + 2 && a[0] < T.S1 - 2)); },
  calcos: T => { for (let s = T.S0 + 9; s < T.S1 - 8; s += 6.5) if (!T.CC.some(c => Math.abs(c - s) < 10)) { const q = T.at(s), p = T.pt(s, 0); T.calco(p[0], p[1], q[2], q[3], 2.4, .11, CAL.raya); } for (const c of T.CC.slice(0, -1)) for (const o of [-1.7, 1.7]) { const q = T.at(c + 15), p = T.pt(c + 15, o); T.calco(p[0], p[1], -q[2], -q[3], 3, 1.1, CAL.flecha); } } });

const xA = {}, xB = {}, TA = CASAS4.filter(t => t[1] < X19), TB = CASAS4.filter(t => t[1] > X19), C19 = 564.5, corte = C19 - 2.85, corte2 = C19 + 2.85;   /* C19: donde se cruzan los dos ejes */
const ORIENTE = calle({ ...comun({ x: xA }, -1, 6, { fin: C19 - 5.6 }), id: 'carrera-4-oriente', rotulo: 'Cra. 4', calles: ['Cl. 13', 'Cl. 14', 'Cl. 15', 'Cl. 16', 'Cl. 17', 'Cl. 18', 'Cl. 19'], S0: 2.9, S1: corte, cruces: [X13, X[14], X[15], X[16], X[17], X[18], X19], tabla: TA, semilla: 41,
  salta: salta(1, X19 - 3, TA, xA), lot0: 1, lot1: X19 - 3, dens: b => [.2, .3, .35, .35, .25, .3][b], taxi: () => .2, motos: [2, 5, 5, 4, 4, 4], libre: (s, sd) => !(sd > 0 && s > 117 && s < 131),
  paramento: [[S4, 118, 131, 7.2], [S4, 226.5, 234, 6.6], [N4, 14, 33, 6.2], [N4, 317, 328, 7.4], [N4, 381, 395, 7.3]],
  piezas: piezas({ cebras: [X[17] - 7.4, X[18] - 7.4], semaforos: [X[14] - 4, X[17] - 4, X[18] - 4], rampas: [[S4, 213.4, 219]],
    edif: [[N4, 381.5, 395.5, { esp: 'rosada17', w: '#d9d6d6', h: 9.8 }, 12, 7.5], [N4, 441, 446.7, { esp: 'grafiti17', w: '#c4c4bc', h: 4.6 }, .3, 7.6], [N4, 317.6, 327.5, { n: 1, h: 3, w: '#b9b19a', g: '.P.', pc: '#4a4c4e', sinCable: 1 }, .3, 7.5]],
    /* la entrada del parqueadero El Viaducto, con su cerca a rayas, y la baranda del vacío que mira al guadual */
    mas: T => { const z = cajaEn(T, 131.4, T.Fd(1, 131) + 2.6, .1, 5, 2.4, rgb('#2a2a2c')); for (let k = 0; k < 8; k++) cajaEn(T, 131.33, T.Fd(1, 131) + .4 + k * .62, .06, .3, 2.35, rgb('#d8a82a')); const F = T.marcoEje(130.9, T.Fd(1, 131) + .3); caja(T.BL, F, -.04, .1, -.1, 1.3, z + 1, z + 2.3, rgb('#d8d2bc')); T.QN.push({ p0: T.pt(129.6, T.Fd(1, 131) + .15), p1: T.pt(131.4, T.Fd(1, 131) + .15), z0: z + .9, z1: z + 2.3, below: 0, w: 1.8, h: 1.4, k: 1, paint: (d, w, h) => { d.f(0, 0, w, h, '#dcd8c4'); d.t('PARQUEADERO', w / 2, h * .78, .19, '#2a2a2c', { mw: w * .9, wt: '900' }); d.t('EL VIADUCTO', w / 2, h * .55, .17, '#c8302a', { mw: w * .86, wt: '900' }); d.f(w * .1, .1, w * .8, h * .3, '#e0c43a'); } });
      muros(T, [[N4, 14.6, 33, .22, '#c4bfb0']]); } }) });
const OCCIDENTE = calle({ ...comun({ x: xB }, 0, -1, { ini: C19 + 4.7, fin: X24 - 3 }), id: 'carrera-4-occidente', rotulo: 'Cra. 4', calles: ['Cl. 19', 'Cl. 20', 'Cl. 21', 'Cl. 22', 'Cl. 23', 'Cl. 24'], S0: corte2, S1: X24 - 2.3, cruces: [X19, X[20], X[21], X[22], X[23], X24], tabla: TB, semilla: 42,
  salta: salta(X19 + 3, X24 - 5, TB, xB), lot0: X19 + 3, lot1: X24 - 5, dens: (b, sd) => (b === 0 && sd < 0 ? 0 : [.3, .3, .3, .25, .3][b]), taxi: () => .3, motos: [4, 5, 5, 6, 3],
  paramento: [[N4, X19 + 3, 606, 7.35], [N4, 708.5, 718, 6.4], [N4, 899, 906, 6.6]],
  piezas: piezas({ cebras: [X[20] - 7.4, X[21] - 7.4, X[22] - 7.4], semaforos: [X[20] - 4, X[21] - 4, X[22] - 4, X[23] - 4], rampas: [[S4, 779, 785.5], [N4, 709, 717.5], [N4, 914.5, 921]],
    edif: [[N4, 708.6, 717.9, { n: 1, h: 2.9, w: '#26282a', g: '.P.', pc: '#1d1e20', sinCable: 1, av: { t: 'PARQUEADERO', bg: '#d8a92a', fg: '#1a1a1c' } }, .3, 8.2], [N4, 898.8, 906.8, { esp: 'rejasAzules', w: '#a4a6aa', h: 4.2 }, 6, 6.8]],
    mas: T => { coliseo(T); calle21(T);
      /* jardineras: la verde de Uniremington, la del mango, la de los flores rojas y la amarilla de la calle 22 */
      for (const [s, sd, l, a, c] of [[729.5, N4, 2.4, 1, '#7a9a4a'], [721, N4, 1.2, 1, '#7a9a4a'], [728.5, S4, 3.2, 1.2, '#a8a69c'], [1012, S4, 6, .9, '#a4a096'], [909, N4, 1.9, .8, '#c89a34']]) { const o = sd * (T.HW + 1.05), z = cajaEn(T, s, o, l, a, .42, rgb(c)), R = rnd(Math.round(s)); for (let k = 0; k < l * 7; k++) { const p = T.pt(s + (R() - .5) * (l - .3), o + (R() - .5) * (a - .3)); barra(T.BL, [p[0], p[1], z + .4], [p[0] + (R() - .5) * .25, p[1] + (R() - .5) * .25, z + .65 + R() * .3], .06, s > 1000 && k % 3 === 0 ? rgb('#c83a40') : [.05 + R() * .05, .13 + R() * .08, .035]); } } } }) });

const TR = [ORIENTE, OCCIDENTE];
/* si el mapa parte una casa en dos construcciones, el letrero va solo en la más ancha; la otra queda lisa, del mismo color */
function unaVez(L) { const A = new Map(), an = l => l.s1 - l.s0; for (const l of L) if (l.sp && !l.sp.multi && (l.sp.esp || l.sp.av)) { const k = A.get(l.sp); if (!k) A.set(l.sp, [l]); else k.push(l); }
  for (const [sp, g] of A) { g.sort((a, b) => an(b) - an(a)); for (const l of g.slice(1)) l.sp = { n: sp.n || 1, h: sp.h, w: sp.w, m: sp.m, zo: sp.zo, zh: sp.zh, g: an(l) < 3.5 ? 'p' : an(l) < 6.5 ? 'pv' : 'pvv', u: an(l) < 5 ? 'v' : 'vv', dc: '#4a3a30', rj: '#2a2a2c' }; C4.partidas = (C4.partidas || 0) + g.length - 1; } }
/* va antes que la calle 19: el coliseo, que ella pintaba plano sobre las construcciones del mapa, se levanta aquí en volumen */
export function prepCarrera4() {
  if (!W.nb || !W.bHide) return; const [sw, , ne] = D.coliseo; for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (x > sw[0] - 2 && x < ne[0] && y > sw[1] - 7 && y < ne[1] - 1) W.bHide[b] = 1; }
  for (const t of TR) { t.prep(); unaVez(t.C.lotes || []); } lotes21();
}
export function buildCarrera4() { for (const t of TR) t.build(); C4.tramos = TR.map(t => t.C); C4.tri = C4.tramos.reduce((a, c) => a + c.tri, 0); C4.ready = C4.tramos.every(c => c.ready); }
