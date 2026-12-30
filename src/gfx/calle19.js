/* Calle 19 de Pereira, de la carrera 13 a la carrera 1, casa por casa, como se ve en Street View (marzo de 2024).
   La calle del Centro que pasa por la Plaza de Bolívar: un solo sentido, hacia el río Otún. Arriba (carreras 13 a 8) es de losas de concreto con
   una franja rojiza a cada lado, andenes anchos, árboles y casetas metálicas de venta en el costado occidental; abajo (carreras 6 a 1) es de
   asfalto, se angosta y baja entre casas de colores y marañas de cables.
   El motor (lotes, fachadas pintadas, calzada, andenes, postes, carros) es el de calle.js; las casas y sus pintores están en calle19casas.js;
   el eje, los cruces y las cotas de cubierta, en calle19data.js (tools/calle19.py). Aquí va lo demás: los edificios que el mapa no trae, las
   casetas, las sombrillas, los árboles, lo pintado en el piso y la loma falsa de la carrera 9, que se quita del relieve.
   La calle va en tres tramos: de la 13 a la 10, de la 10 a la 8 y de la 7 a la 1. El cruce de la carrera 10 es de carrera10.js y el costado de
   la plaza (de la 8 a la 7), de plazabolivar.js. */
import * as THREE from 'three';
import { lerp, clamp, hash2 } from '../util.js';
import { W, M, CELL } from '../world.js';
import { Buf } from './victoria.js';
import { calle, K, N, S, CAL, gt, rgb, enF, casa, relieve, caja, barra, tubo } from './calle.js';
import { rnd } from './pintadas.js';
import { C19D as D } from './calle19data.js';
import { CASAS19, ESP19 } from './calle19casas.js';

export const C19 = { ready: false, tramos: [], casetas: 0, arboles: 0, tri: 0 };
const X10 = D.cruces[10], X9 = D.cruces[9], X8 = D.cruces[8], X7 = D.cruces[7], X6 = D.cruces[6], X5 = D.cruces[5], X4 = D.cruces[4], X3 = D.cruces[3], X2 = D.cruces[2], X1 = D.cruces[1], BIS = 1084.4;

/* ───────── el relieve ─────────
   La malla de 30 m trae una loma de hasta 9 m sobre la calle entre las carreras 9 y 8 (el bulto de la torre de la esquina): la calle subía de
   1.405 a 1.425 m y volvía a bajar a 1.418. En la calle esa cuadra sube pareja hacia la plaza. Los nudos se bajan al perfil parejo. */
export function padCalle19() {
  if (!W.H) return; for (let j = 112; j <= 115; j++) for (let i = 95; i <= 99; i++) { const k = j * M.nx + i, z = lerp(1409.6, 1418, (j * 30 - 3330) / 120); if (W.H[k] > z) W.H[k] = z; }
}

/* el eje es el del IGAC y OpenStreetMap; aquí se buscan las vías del mapa que corren sobre él */
function eje() {
  const AX = D.eje.map(p => p.slice()), P = [], lejos = (x, y) => { let m = 1e9; for (let k = 1; k < AX.length; k++) { const a = AX[k - 1], b = AX[k], sx = b[0] - a[0], sy = b[1] - a[1], t = clamp(((x - a[0]) * sx + (y - a[1]) * sy) / (sx * sx + sy * sy), 0, 1); m = Math.min(m, Math.hypot(x - a[0] - sx * t, y - a[1] - sy * t)); } return m; };
  for (const r of W.roads) { if (r.cls > 2 || !r.P || P.includes(r.P)) continue; const Q = r.P; for (let k = r.a; k < r.b; k++) { const x0 = Q[k * 2], y0 = Q[k * 2 + 1], x1 = Q[k * 2 + 2], y1 = Q[k * 2 + 3]; if (Math.abs(y1 - y0) < 8 || Math.abs(x1 - x0) > Math.abs(y1 - y0) * .5) continue; if (lejos((x0 + x1) / 2, (y0 + y1) / 2) < 4 && lejos(x0, y0) < 5 && lejos(x1, y1) < 5) { P.push(Q); break; } } }
  return { AX, P };
}

/* ───────── alturas ─────────
   cota de cubierta del IGAC en el tramo [s0, s1] de un costado, menos la del andén. El suelo del juego va por encima del real de la plaza hacia el
   norte (en la plaza, 1.418,9 m contra 1.414,2 del IGAC): DZ es esa diferencia, medida en la plaza y estimada en lo demás. */
const DZ = [[330, 0], [500, 4.6], [600, 4.4], [680, 4], [780, 2.8], [850, 1.6], [910, 1.4], [980, 2.8], [1040, 1.8], [1131, .8]];
const dz = s => { if (s <= DZ[0][0]) return 0; for (let k = 1; k < DZ.length; k++) if (s < DZ[k][0]) return lerp(DZ[k - 1][1], DZ[k][1], (s - DZ[k - 1][0]) / (DZ[k][0] - DZ[k - 1][0])); return DZ[DZ.length - 1][1]; };
function alto(pt, sd, s0, s1) {
  const z = []; for (let k = 0; k < 9; k++) { const s = lerp(s0, s1, (k + .5) / 9), f = D.frentes.find(f => f[0] === sd && f[1] <= s && f[2] >= s); if (f) z.push(lerp(f[3], f[4], (s - f[1]) / (f[2] - f[1] || 1))); }
  if (z.length < 3) return 0; z.sort((a, b) => a - b); const sm = (s0 + s1) / 2, p = pt(sm, sd * 6); return z[z.length >> 1] - (gt(p[0], p[1]) - dz(sm)) - .3;
}
/* las casas que no salen en las fotos: el IGAC da el alto; la fachada es de un surtido de la calle, sembrado por lote */
function barrio(sd, s0, s1, h) {
  const R = rnd(1900 + Math.round(s0 * 13) + (sd > 0 ? 0 : 7)), w = s1 - s0, abajo = s0 > 850, n = h > 2.4 ? clamp(Math.round(h / 3.1), 1, 7) : 1 + ((R() * (abajo ? 2 : 3)) | 0), de = A => A[(R() * A.length) | 0], H = h > 2.4 ? clamp(h, n * 2.9 + .4, n * 3.7 + .8) : n * 3 + .8;
  if (!abajo) return { n, h: H, hg: n > 1 ? 3.6 : undefined, w: de(['#e4dfd2', '#d8cdb4', '#cfcac0', '#c9b79a', '#b9b6ae', '#dcd2bc']), m: R() < .2 ? 'gra' : undefined, zo: 'rgba(0,0,0,.18)', g: w > 9 ? de(['aca', 'aap', 'cac']) : w > 5 ? de(['ac', 'ca', 'ap']) : 'a', sh: de(['#8d8f92', '#b9bcc0', '#4a4d52']), dc: K.ne, u: n > 3 ? 'J' : w > 7 ? de(['VV', 'vvv', 'J']) : de(['V', 'vv']), vf: de(['#5a5c5e', '#e6e3da', '#4a3a30']), sinCable: 1, gen: 1 };
  const sp = { n, h: H, w: de(['#eceae2', '#e8dcc0', '#e2cf9a', '#cfe0d0', '#b8d4e0', '#e8c4a8', '#d8a890', '#e9e6de', '#c9c6bd', '#a4a39c']), zo: de(['#8a4a34', '#7a7a76', '#a83a2e', 'rgba(0,0,0,.2)', '#4a5a6a']), zh: .9 + R() * .3, dc: de(['#3a2c24', K.ne, K.bl, '#4a5a6a', '#7a2a24']), rj: R() < .6 ? K.ne : K.bl, u: w > 7 ? de(['vv', 'bv', 'VV']) : de(['v', 'V', 'b']), bal: 'rej', vf: de(['#3a2c24', '#e8e8e4', '#5a5c5e']), gen: 1 };
  sp.g = w > 8 ? de(['pvp', 'Pvp', 'vpa']) : w > 5 ? de(['pv', 'Pp', 'vp']) : de(['pv', 'p', 'P']); sp.pc = de([K.gr, '#4a3a2c', '#5a5d60']); if (n < 3 && R() < .45) sp.teja = 1; else if (R() < .35) sp.aw = de(['#a88a5a', '#b8382e', '#8a8d90']); if (R() < .3) { sp.tr = de(['#a83a2e', '#d8743a', '#f0efe9']); sp.fr = 1; } if (R() < .2) { sp.w = K.la; sp.m = 'lad'; } return sp;
}
/* cada muro que el motor propone pasa por aquí: sin son de otra calle, fuera; si no está en la tabla, se le hace casa */
const salta = (A, B, T, x) => l => { const c = (l.s0 + l.s1) / 2; if (c < A || c > B || (l.sd > 0 && c > 262 && c < X10)) return true; const t = T.find(t => t[0] === l.sd && c >= t[1] && c < t[2]); if (!t) T.push([l.sd, l.s0, l.s1, barrio(l.sd, l.s0, l.s1, alto(x.pt, l.sd, l.s0, l.s1))]); return false; };

/* ───────── árboles de los andenes: [s, costado, alto, copa], situados a ojo sobre las fotos y la foto aérea ───────── */
const ARB = [[44, N, 6, 5], [66, N, 5.5, 4.5], [40, S, 6, 4.5], [46, S, 6.5, 5], [108, N, 7.5, 6.5], [131, N, 6.5, 5.5], [146, S, 7, 6], [176, N, 8, 7], [188, N, 7, 6], [204, N, 6.5, 5.5],
  [343, S, 7.5, 2.4], [346, N, 8, 6.5], [357, N, 8.5, 7], [369, N, 7.5, 6.5], [362, S, 7, 5.5], [391, N, 8.5, 7.5], [402, N, 9, 8], [414, N, 9, 8], [427, N, 8.5, 7.5], [440, N, 9, 8], [453, N, 8.5, 7], [391, S, 8, 7], [401, S, 8.5, 7.5], [419, S, 8.5, 7], [432, S, 9, 7.5], [446, S, 8, 7], [461, S, 8, 6.5]];
const planta = (X, L) => { for (const [s, sd, h, w] of L) { const p = X.pt(s, sd * (X.HW + 1)), x = Math.round(p[0] * 2) / 2, y = Math.round(p[1] * 2) / 2, ci = Math.min(W.ly - 1, (y / CELL) | 0) * W.lx + Math.min(W.lx - 1, (x / CELL) | 0); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); (W.forceTree = W.forceTree || new Map()).set(Math.round(x * 2) + '_' + Math.round(y * 2), { sp: 0, h, w }); C19.arboles++; } };

/* casetas metálicas del costado occidental: el panel de la cara que da a la calle lleva una foto de un ave */
const CASETAS = [18, 30, 57, 77, 113, 121, 154, 163, 210, 219, 229, 240, 250, 259, 306, 319, 340, 351, 363, 396, 408, 421, 434];
const AVES = [['#6f8f5a', '#2f4a2a', '#e8d84a', '#4a4a34'], ['#c9d6d0', '#8fa8a0', '#2f6fc8', '#1d1f26'], ['#4a7a3a', '#1f3a22', '#c8302a', '#1f6a4a'], ['#d9dcd4', '#9aa29a', '#5a4632', '#2a2420'], ['#5a6a4a', '#26301e', '#f2b42a', '#22262a'], ['#3f6a44', '#1d3320', '#c96a4a', '#e8dcc0']];
const cartel = k => (d, w, h) => { const [a, b, c, e] = AVES[k % AVES.length]; d.f(0, -1.2, w, h + 1.2, '#6a6d6c'); d.f(0, -1.2, w, 1.55, '#6a2a24'); d.g(.05, .4, w - .1, h - .95, a, b); const x = w * .5, y = 1.15; d.poly([[x - .55, y - .5], [x - .4, y - .55], [x + .1, y + .1], [x - .15, y + .25]], e); d.el(x, y + .1, .26, .38, c); d.el(x + .1, y + .5, .17, .17, e); d.poly([[x + .24, y + .54], [x + .42, y + .47], [x + .24, y + .43]], '#d8a83a'); d.f(.05, y - .42, w - .1, .05, '#5a4632'); d.f(.12, .5, .5, .3, 'rgba(255,255,255,.5)');
  d.f(.05, h - .52, w - .1, .44, '#f0efe9'); d.poly([[w * .5, h - .52], [w - .05, h - .52], [w - .05, h - .3]], '#e8862a'); d.el(.18, h - .28, .09, .11, '#c8302a'); d.t('PEREIRA', w * .56, h - .27, .15, '#2a2c30', { mw: w * .6, wt: '900' }); };
const lateral = k => (d, w, h) => { if (k % 3) { d.sh(0, 0, w, h, '#8d9092'); d.scr(.1, .2, w - .2, h - .7, 3); if (k % 3 === 1) d.graf(.2, .3, w - .4, 1.3, 2); } else { d.g(0, 0, w, h, '#2a2620', '#4a4238'); const C = ['#c8423a', '#1a1a1c', '#e8c63a', '#3f8fd0', '#e8e8e0', '#4aa85a']; for (let y = .5; y < h - .5; y += .34) for (let x = .1; x < w - .2; x += .24) d.f(x, y, .19, .26, C[(d.R() * 6) | 0]); d.lit(0, .3, w, h - .6, 'rgba(255,230,180,.6)'); } d.f(0, h - .4, w, .4, '#5a5d5c'); d.f(0, -1.2, w, 1.4, '#6a2a24'); };

/* ───────── las piezas sueltas de un tramo ───────── */
function piezas(o) { return X => {
  const { C, CC, L, at, pt, p3, QN, QS, BL, Fd, grp, marcoEje, HW, S0, S1, BOCA, ZA, ZC, segs } = X, BT = new Buf(), bla = [.92, .92, .9], azul = [.16, .36, .62], zC = ZC + .03, zA = ZA + .02;
  const tira = (s0, s1, o0, o1, z, col) => { const n = Math.max(1, Math.ceil((s1 - s0) / 1.2)); for (let k = 0; k < n; k++) { const a = lerp(s0, s1, k / n), b = lerp(s0, s1, (k + 1) / n), c = typeof col === 'function' ? col(a) : col; BT.quad(p3(a, o0, z), p3(b, o0, z), p3(b, o1, z), p3(a, o1, z), null, c); } };
  const cara = (Q, p0, p1, z0, z1, paint, k) => Q.push({ p0: [p0[0], p0[1], 0], p1: [p1[0], p1[1], 0], z0, z1, paint, below: 0, w: Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), h: z1 - z0, k: k || 1 });
  /* edificio que el mapa no trae: su fachada en el paramento y el volumen detrás */
  for (const [sd, s0, s1, sp, fondo] of o.edif || []) { const sm = (s0 + s1) / 2, h = sp.h, of = Fd(sd, sm) + .02, pm = pt(sm, sd * of), zb = gt(pm[0], pm[1]) + ZA - .02, a = pt(sd > 0 ? s0 : s1, sd * of), b = pt(sd > 0 ? s1 : s0, sd * of), F = marcoEje(s0, sd * of), q = at(sm);
    (sd > 0 ? QN : QS).push({ p0: [a[0], a[1], 0], p1: [b[0], b[1], 0], z0: zb, z1: zb + h, paint: sp.esp ? ESP19[sp.esp] : casa(sp, false, null), below: 1.1, w: s1 - s0, h, k: 1 }); caja(BL, F, 0, s1 - s0, sd > 0 ? .04 : -fondo - .04, sd > 0 ? fondo + .04 : -.04, zb - 1.4, zb + h, rgb(sp.w));
    if (!sp.esp) relieve(BL, { a, tx: sd * q[2], ty: sd * q[3], nx: sd * q[3], ny: -sd * q[2] }, 0, s1 - s0, zb, h, sp, sp.g || ''); C.n++; }
  /* franja rojiza del andén, junto al sardinel, partida en paños */
  if (o.franja) for (const sd of [1, -1]) for (const [A, B] of segs) { const a = Math.max(A, S0) + .6, b = Math.min(B, S1) - .6; if (b > a) tira(a, b, sd * (HW + .17), sd * (HW + 1.75), zA, s => { const k = .92 + hash2(Math.floor(s / 1.2), sd) * .16; return [.6 * k, .39 * k, .34 * k]; }); }
  /* cebras: [s, 1 si va sobre fondo azul] */
  for (const [s, az] of o.cebras || []) { if (az) tira(s, s + 3.2, -HW + .1, HW - .1, zC - .01, azul); for (let q = -HW + .35; q < HW - .4; q += .95) tira(s + .2, s + 3, q, q + .5, zC, bla); }
  if (o.lineas) for (const sd of [1, -1]) for (const [A, B] of segs) if (A < o.lineas) tira(Math.max(A, S0) + 3, Math.min(B, o.lineas) - 3, sd * (HW - .28), sd * (HW - .18), zC, bla);
  /* casetas */
  CASETAS.forEach((s, k) => { if (s < S0 + 3 || s > S1 - 3) return; const o0 = HW + .55, o1 = HW + 2.25, l = 2.7, c = pt(s, (o0 + o1) / 2), z = gt(c[0], c[1]) + ZA - .02, h = 2.35, F = marcoEje(s - l / 2, o0); caja(BL, F, .03, l - .03, .03, o1 - o0 - .03, z - .4, z + h, [.42, .43, .42]);
    cara(QN, pt(s - l / 2, o0), pt(s + l / 2, o0), z, z + h, cartel(k), .8); cara(QN, pt(s - l / 2, o1), pt(s - l / 2, o0), z, z + h, lateral(k), .7); cara(QN, pt(s + l / 2, o0), pt(s + l / 2, o1), z, z + h, lateral(k + 1), .7);
    const q = (u, v, zz) => enF(F, u, v, z + zz); for (const [zz, c2] of [[h + .16, [.6, .56, .5]], [h + .06, [.34, .32, .3]]]) BL.quad(q(-.9, -.75, zz), q(l + .9, -.75, zz), q(l + .9, o1 - o0 + .3, zz + .16), q(-.9, o1 - o0 + .3, zz + .16), null, c2); BL.quad(q(-.9, -.75, h + .06), q(l + .9, -.75, h + .06), q(l + .9, -.75, h + .16), q(-.9, -.75, h + .16), null, [.45, .42, .38]); C19.casetas++; });
  /* sombrillas de los vendedores, con su mesa: [s, costado, color] */
  for (const [s, sd, col] of o.sombrillas || []) { const p = p3(s, sd * (HW + 1.1), ZA), c = rgb(col), n = 8, r = 1.25, zc = p[2] + 2.55; tubo(BL, p[0], p[1], p[2], zc, .025, .025, [.7, .7, .7], 5); for (let k = 0; k < n; k++) { const a = k / n * 6.2832, b = (k + 1) / n * 6.2832, m = k % 2 ? 1 : .86, A = [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, zc - .5], B = [p[0] + Math.cos(b) * r, p[1] + Math.sin(b) * r, zc - .5]; BL.tri([p[0], p[1], zc], A, B, null, [c[0] * m, c[1] * m, c[2] * m]); BL.quad(A, B, [B[0], B[1], B[2] - .14], [A[0], A[1], A[2] - .14], null, [c[0] * .75, c[1] * .75, c[2] * .75]); }
    const F = marcoEje(s, sd * (HW + 1.1)); caja(BL, F, -.7, .7, -.3, .3, p[2] + .1, p[2] + .82, [.32, .38, .55]); for (let u = -.6; u < .55; u += .2) caja(BL, F, u, u + .14, -.24, .2, p[2] + .82, p[2] + .9 + hash2(u * 9, s) * .16, rgb(['#c8302a', '#e8c63a', '#e8e4da', '#3f8a4a', '#2f5fa8'][(hash2(s, u * 7) * 5) | 0])); }
  /* semáforos en las esquinas: poste negro al costado oriental */
  for (const s of o.semaforos || []) { const F = marcoEje(s, -(HW + .5)), z = gt(F.a[0], F.a[1]) + ZA; tubo(BL, F.a[0], F.a[1], z - .2, z + 3.3, .06, .06, [.1, .1, .11], 7); caja(BL, F, -.16, .16, -.17, .17, z + 2.4, z + 3.4, [.06, .06, .07]); for (const [zz, c] of [[3.1, [.85, .12, .1]], [2.8, [.9, .7, .1]], [2.5, [.15, .75, .3]]]) caja(BL, F, -.19, -.16, -.09, .09, z + zz, z + zz + .2, c); }
  if (o.mas) o.mas(X, tira);
  const me = BT.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }), false, 3); if (me) { me.name = 'pintura'; grp.add(me); C.tri += BT.i.length / 3; } }; }

const E = (esp, w, h) => ({ esp, w, h });
/* arranque de cada tramo: las bocacalles de los extremos se corren para que la calzada termine donde empieza la obra vecina */
const comun = (o, i0, i1) => ({ eje, largo: 1131, sentido: 1, farola: 1, esp: ESP19, sinEsquina: [i0, i1].filter(i => i >= 0), sinCable: 1,
  antes: X => { o.x.pt = X.pt;
    /* la calzada de siempre y los discos de los nudos asomaban en la pendiente bajo la nueva: en el tramo no se tienden */
    const bajo = (x, y) => { const q = X.st(x, y); return q[0] > X.S0 + .5 && q[0] < X.S1 - .5 && Math.abs(q[1]) < X.HW - .1; };
    for (const Q of [...X.vias, ...X.C.otros]) { const pv = Q.sinCalzada; Q.sinCalzada = (x, y) => (pv && pv(x, y)) || bajo(x, y); }
    if (W.junc) for (const J of W.junc) if (bajo(J.x, J.y)) { J.plano = true; J.lift = -10; } }, prep: X => { const { C, S0, S1, BOCA } = X; C.cruces[0] = S0 - BOCA; C.cruces[C.cruces.length - 1] = S1 + BOCA; if (W.cellPT) planta(X, ARB.filter(a => a[0] > S0 + 2 && a[0] < S1 - 2)); } });

const T1 = CASAS19.filter(t => t[1] < 285), T2 = CASAS19.filter(t => t[1] > 285 && t[1] < 480), T3 = CASAS19.filter(t => t[1] > 600), x1 = {}, x2 = {}, x3 = {};
const SUR = calle({ ...comun({ x: x1 }, 0, 3), id: 'calle-19-sur', rotulo: 'Cl. 19', calles: ['Cra. 13', 'Cra. 12', 'Cra. 11', 'Cra. 10'], HW: 3.4, anden: 4.8, S0: 4, S1: 280.5, cruces: [0, D.cruces[12], D.cruces[11], X10], tabla: T1, semilla: 1901,
  salta: salta(4, 274.5, T1, x1), lot0: 4, lot1: 276, postes: 0, lienzo: [4096, 1024], hwFarola: 4.2, dens: (b, sd) => (sd < 0 ? [.2, .3, .3][b] : 0), taxi: () => .45, motos: [2, 3, 5],
  paramento: [[N, 90, 97, 7.6], [N, 184.4, 197.6, 7.6], [N, 262, 281, 6.7], [S, 264, 281, 7]],
  piezas: piezas({ franja: 1, cebras: [[D.cruces[12] - 7, 0], [D.cruces[11] - 7, 0], [D.cruces[11] + 3.8, 0]], semaforos: [D.cruces[12] - 3.6, D.cruces[11] - 3.6], sombrillas: [[204, S, '#dfe0c8'], [208.5, S, '#2a5fc0'], [216, S, '#c8302a'], [221, S, '#2a5fc0']] }) });
const CENTRO = calle({ ...comun({ x: x2 }, 0, 2), id: 'calle-19-centro', rotulo: 'Cl. 19', calles: ['Cra. 10', 'Cra. 9', 'Cra. 8'], HW: 3.5, anden: 6.8, S0: 295.7, S1: 471.5, cruces: [X10, X9, X8], tabla: T2, semilla: 1902,
  salta: salta(299, 459, T2, x2), lot0: 297, lot1: 473, postes: 0, lienzo: [4096, 1024], hwFarola: 4.3, dens: (b, sd) => (sd < 0 ? .4 : 0), taxi: () => .6, motos: [3, 4],
  paramento: [[N, 296, 337, 6.4], [S, 296, 302, 10.2], [S, 350.5, 367.8, 7.4], [N, 385, 401.3, 8.1], [N, 401.3, 422, 7], [N, 422, 472, 6.9], [S, 387, 409, 7.7], [S, 458, 472, 7.9]],
  piezas: piezas({ franja: 1, cebras: [[X9 - 7, 1], [X9 + 3.8, 1]], semaforos: [X9 - 3.6, 468.5],
    edif: [[S, 351, 367.7, E('hotelN', '#ece9e2', 22.6), 14], [N, 385.7, 399.8, E('lamas', '#3f4347', 21), 9], [N, 399.8, 413, E('vuelo', '#3a5068', 32), 9.5], [S, 387.2, 402, E('pacho', '#dccfa8', 10.6), 5.5], [S, 402, 409.1, E('catA', '#c9bfa8', 13), 6]],
    /* las banderas del Gran Hotel, sobre la entrada */
    mas: X => { const F = X.marcoEje(350, -(X.Fd(-1, 350) - .2)), z = gt(F.a[0], F.a[1]) + X.ZA; caja(X.BL, F, -4.2, 4.2, -.1, 1.5, z + 3.7, z + 4.1, rgb('#6e2a2c')); [['#c8302a', '#e8c63a'], ['#e8c63a', '#2f5fa8'], ['#f0efe9', '#c8302a'], ['#6e2a2c', '#6e2a2c']].forEach(([a, b], k) => { const u = -2.7 + k * 1.8, p = (o, zz) => enF(F, u, o, z + zz); barra(X.BL, p(1.4, 4.1), p(2.3, 6.2), .025, [.8, .8, .8]); X.BL.quad(p(1.55, 4.45), p(2.2, 5.95), p(2.75, 5.2), p(2.1, 3.9), null, rgb(a)); X.BL.quad(enF(F, u + .01, 1.55, z + 4.45), enF(F, u + .01, 1.85, z + 5.15), enF(F, u + .01, 2.4, z + 4.5), enF(F, u + .01, 2.1, z + 3.9), null, rgb(b)); }); } }) });
/* la esquina de la carrera 4 la remata carrera4.js, y el boquete de los andenes va centrado en su calzada */
const PN = comun({ x: x3 }, 0, 7);
const NORTE = calle({ ...PN, sinEsquina: [0, 3, 7], prep: X => { PN.prep(X); X.C.cruces[3] = 851; }, id: 'calle-19-norte', rotulo: 'Cl. 19', calles: ['Cra. 7', 'Cra. 6', 'Cra. 5', 'Cra. 4', 'Cra. 3', 'Cra. 2', 'Cra. 1 Bis', 'Cra. 1'], HW: 2.9, anden: 4.6, S0: 577.8, S1: 1127.5, cruces: [X7, X6, X5, X4, X3, X2, BIS, X1], tabla: T3, semilla: 1903,
  salta: salta(608, 1127.5, T3, x3), tapa: 1.2, lot0: 606, lot1: 1127, tono: .52, postes: 1, posteCol: [.6, .6, .58], sinPoste: s => s < X5 + 8, hwFarola: 3.6,
  dens: (b, sd) => (sd < 0 ? [.1, .25, .3, .35, .55, .5, .5][b] : [0, 0, .1, 0, .08, 0, 0][b]), taxi: b => (b < 2 ? .5 : .1), motos: [2, 4, 4, 4, 4, 3, 2], libre: (s, sd) => sd < 0 || s > X5,
  paramento: [[N, 838, 848, 5.2], [N, 854, 895, 7.4], [N, 578, 604, 7.4], [N, 604, 662, 4.6], [S, 578, 596.5, 7.2], [S, 596.5, 609, 6.4], [S, 609, 621.7, 5.3], [N, 895, 902, 6.4], [N, 1033, 1042, 4.3], [N, 1080, 1089, 4.4]],
  calcos: X => { for (let s = X6 + 9; s < X4 - 8; s += 7) if (!X.CC.some(c => Math.abs(c - s) < 9)) { const q = X.at(s), p = X.pt(s, 0); X.calco(p[0], p[1], q[2], q[3], 2.8, .12, CAL.raya); } for (const c of [X6, X4, X2]) { const q = X.at(c + 14), p = X.pt(c + 14, 0); X.calco(p[0], p[1], -q[2], -q[3], 3.4, 1.4, CAL.flecha); } },
  piezas: piezas({ cebras: [[X6 - 7, 1], [X6 + 3.8, 1], [X5 - 7, 0], [X4 - 7, 0], [X3 - 7, 0]], lineas: X5, semaforos: [X6 - 3.6, X5 - 3.6], sombrillas: [[684, N, '#c8302a'], [694, N, '#2a5fc0'], [703, N, '#e8c63a'], [713, N, '#2a5fc0'], [724, N, '#c8302a'], [735, N, '#e8c63a'], [619, N, '#2a5fc0']],
    edif: [[N, 604.5, 612, E('coop', '#e2dccc', 13.5), 14], [N, 612, 622, E('gris', '#3f4347', 15.5), 18], [N, 622, 661.5, E('davi', '#55595d', 17.4), 32], [S, 597.5, 609, E('louver', '#565a5d', 12.6), 8]],
    mas: (X, tira) => { const { BL, pt, S0 } = X;
      /* la carrera 1 Bis solo sale al occidente: el andén oriental sigue de largo */
      tira(BIS - 3.2, BIS + 3.2, -X.Fd(-1, BIS), -X.HW, X.ZA, [.62, .61, .58]);
      /* torre de comunicaciones roja y blanca sobre el edificio de las columnas inclinadas */
      { const c = pt(652, -13), z0 = gt(c[0], c[1]) + 21, H = 20, rj = [.76, .16, .13], bl = [.92, .92, .9], P = (k, t) => { const an = k * 2.0944 + .4, r = lerp(.95, .25, t); return [c[0] + Math.cos(an) * r, c[1] + Math.sin(an) * r, z0 + H * t]; };
        for (let k = 0; k < 3; k++) for (let j = 0; j < 9; j++) { const col = j % 2 ? bl : rj; barra(BL, P(k, j / 9), P(k, (j + 1) / 9), .05, col); barra(BL, P(k, j / 9), P((k + 1) % 3, (j + 1) / 9), .03, col); } }
      /* columnas inclinadas exentas, delante de la planta baja retirada */
      for (const s of [646, 652, 658]) { const a = X.p3(s, -(X.Fd(-1, s) - .25), X.ZA), b = pt(s + 1.6, -(X.Fd(-1, s) - .1)); barra(BL, a, [b[0], b[1], a[2] + 5.7], .22, [.93, .93, .91]); }
      /* marquesina clara del Pindaná */
      { const F = X.marcoEje(622.4, -(X.Fd(-1, 630) - .1)), z = gt(F.a[0], F.a[1]) + X.ZA; caja(BL, F, 0, 16.5, 0, 1.1, z + 3.75, z + 3.92, [.86, .84, .76]); }
      /* jardinera de los cipreses frente al volumen rojo */
      for (let k = 0; k < 5; k++) { const p = X.p3(861 + k * 2.6, X.Fd(1, 866) - .7, X.ZA); tubo(BL, p[0], p[1], p[2], p[2] + 2 + (k % 2) * .5, .24, .03, [.16, .3, .15], 7); }
      /* cubierta de cercha amarilla detrás del muro de los murales */
      { const F = X.marcoEje(901.6, 7.2), z = gt(F.a[0], F.a[1]) + .6, am = [.86, .62, .12], D0 = 20; for (let k = 0; k < 3; k++) { const u = k * 6.8; for (const v of [0, D0]) barra(BL, enF(F, u, v, z - 3), enF(F, u, v, z + 7), .16, am); barra(BL, enF(F, u, 0, z + 7.6), enF(F, u, D0, z + 8.8), .12, am); barra(BL, enF(F, u, 0, z + 6.6), enF(F, u, D0, z + 7.8), .09, am); for (let v = 0; v < D0; v += 2.5) barra(BL, enF(F, u, v, z + 6.6 + v * .06), enF(F, u, v + 1.25, z + 7.68 + v * .06), .05, am), barra(BL, enF(F, u, v + 1.25, z + 7.68 + v * .06), enF(F, u, v + 2.5, z + 6.75 + v * .06), .05, am); }
        BL.quad(enF(F, -.6, -1, z + 7.75), enF(F, 14.2, -1, z + 7.75), enF(F, 14.2, D0 + .5, z + 9), enF(F, -.6, D0 + .5, z + 9), null, [.5, .48, .44]); }
      /* el muro de los murales: baja con la calle, con su malla encima */
      { const a = 897, b = 934.6, of = 5.2, h = 2.5, pa = pt(a, of), pb = pt(b, of), za = gt(pa[0], pa[1]) + X.ZA, zb = gt(pb[0], pb[1]) + X.ZA, gr = [.42, .4, .37]; X.QN.push({ p0: [pa[0], pa[1], 0], p1: [pb[0], pb[1], 0], z0: za, z1: za + h, dz: [0, zb - za], paint: ESP19.mural, below: 1, w: b - a, h, k: 1 });
        const q = (s, o, u) => { const p = pt(s, o); return [p[0], p[1], za + (zb - za) * (s - a) / (b - a) + u]; }; BL.quad(q(a, of, h), q(b, of, h), q(b, of + .25, h), q(a, of + .25, h), null, gr); BL.quad(q(b, of + .25, -1), q(a, of + .25, -1), q(a, of + .25, h), q(b, of + .25, h), null, gr); for (const s of [a, b]) BL.quad(q(s, of, -1), q(s, of + .25, -1), q(s, of + .25, h), q(s, of, h), null, gr);
        for (let s = a + .5; s < b; s += 3.4) barra(BL, q(s, of + .12, h), q(s, of + .12, h + 1.5), .03, [.5, .5, .5]); for (const u of [.75, 1.5]) barra(BL, q(a + .5, of + .12, h + u), q(b - .4, of + .12, h + u), .02, [.55, .55, .55]); } } }) });

const TR = [SUR, CENTRO, NORTE];
export function prepCalle19() { for (const t of TR) t.prep(); }
export function buildCalle19() { for (const t of TR) t.build(); C19.tramos = TR.map(t => t.C); C19.tri = C19.tramos.reduce((a, c) => a + c.tri, 0); C19.ready = C19.tramos.every(c => c.ready); }
