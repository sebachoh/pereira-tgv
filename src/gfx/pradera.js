/* Avenida La Pradera (calle 21, Dosquebradas), de la avenida Simón Bolívar a la transversal 21: la calle de los restaurantes, casa por casa.

   De dónde sale cada cosa:
   · el eje: la línea media de las dos calzadas de OpenStreetMap; sardineles y separador, medidos en la foto aérea desenrollada a lo largo del
     eje; las cotas, de las cubiertas de un piso y los puntos del IGAC 1:1.000; el fondo de cada casa, de su planta en OpenStreetMap. Lo escribe
     tools/pradera.py en praderadata.js;
   · las casas, los locales, los colores y los rótulos: la vista de calle, frente por frente (praderalocales.js);
   · las palmas del separador: donde se ven sus sombras en la foto aérea.
   Aproximado: el relieve del juego tiene aquí un lomo de hasta 9 m sobre las cotas oficiales (hacia la carrera 21); la avenida sigue la
   pendiente del IGAC suavizada con ese relieve (PERFIL). Alturas de piso, salientes, vitrinas por dentro, jardineras, mesas, carros y motos
   van a ojo. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, M as META, gz } from '../world.js';
import { G } from './scene.js';
import { caraSem } from './semaforos.js';
import { TRK } from './trackgfx.js';
import { mergeStatic } from './merge.js';
import { tex } from './landmarks.js';
import { box, cyl, beam } from './victoria.js';
import { Obra, Mascara, rnd, hash } from './bloques.js';
import { arbol } from './arboles.js';
import { Lienzo, PALO, CURSIVA, auto } from './coomnes.js';
import { PRADERA as D } from './praderadata.js';
import { NORTE, SUR } from './praderalocales.js';

export const PRAD = { ready: false, listo: false, group: null, tri: 0, casas: 0, locales: 0, rotulos: 0, carros: 0, motos: 0, mesas: 0, ocultos: 0, arboles: 0 };
const PASO = 5, sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const tabla = (T, s) => { if (s <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (s <= T[i][0]) return lerp(T[i - 1][1], T[i][1], (s - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); return T[T.length - 1][1]; };
const mez = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/* ───────── el eje: [x, y, sardinel sur, separador sur, separador norte, sardinel norte, cota IGAC] cada 5 m. Desvío positivo: al norte ───────── */
const A = D.eje, NA = A.length, LA = (NA - 1) * PASO;
const TG = A.map((p, i) => { const a = A[Math.max(0, i - 1)], b = A[Math.min(NA - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
const BB = A.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [1e9, 1e9, -1e9, -1e9]);
const at = s => { const f = clamp(s, 0, LA) / PASO, i = Math.min(NA - 2, f | 0), t = f - i, a = A[i], b = A[i + 1], tx = lerp(TG[i][0], TG[i + 1][0], t), ty = lerp(TG[i][1], TG[i + 1][1], t), l = Math.hypot(tx, ty) || 1; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), tx / l, ty / l]; };
const pt = (s, o) => { const q = at(s); return [q[0] - q[3] * o, q[1] + q[2] * o]; };
const col = (s, k) => { const f = clamp(s, 0, LA) / PASO, i = Math.min(NA - 2, f | 0); return lerp(A[i][k], A[i + 1][k], f - i); };
function st(x, y, lim) {
  if (x < BB[0] - lim || x > BB[2] + lim || y < BB[1] - lim || y > BB[3] + lim) return null;
  let bi = 0, bd = 1e18; for (let i = 0; i < NA; i += 3) { const dx = x - A[i][0], dy = y - A[i][1], d = dx * dx + dy * dy; if (d < bd) { bd = d; bi = i; } }
  if (bd > (lim + 16) * (lim + 16)) return null;
  let rd = lim * lim, rs = null, ro = 0;
  for (let i = Math.max(0, bi - 4); i < Math.min(NA - 1, bi + 4); i++) { const a = A[i], b = A[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], u = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), i === 0 ? -4 : 0, i === NA - 2 ? 5 : 1), ex = x - a[0] - dx * u, ey = y - a[1] - dy * u, d2 = ex * ex + ey * ey; if (d2 < rd) { rd = d2; rs = (i + u) * PASO; ro = dx * ey - dy * ex > 0 ? Math.sqrt(d2) : -Math.sqrt(d2); } }
  return rs === null ? null : [rs, ro];
}
const S0 = 4, S1 = 890, ZC = .1, ZA = .26, ZM = .32, ZP = .3;
const kS = s => col(s, 2), kN = s => col(s, 5), eK = (s, g) => (g > 0 ? kN(s) : -kS(s));
/* el perfil: la pendiente del IGAC suavizada con el relieve del juego (ver arriba) */
const PERFIL = [[0, 1425.4], [60, 1426.9], [130, 1428.1], [215, 1428.5], [271, 1428.6], [340, 1428.7], [400, 1429.6], [440, 1430.6], [500, 1432.3], [560, 1434.3], [600, 1435.6], [680, 1437.1], [740, 1437.7], [808, 1439.7], [870, 1441.4], [905, 1442.6]];
const Pz = s => (tabla(PERFIL, s - 12) + 2 * tabla(PERFIL, s) + tabla(PERFIL, s + 12)) / 4;
PRAD.pt = pt; PRAD.Pz = Pz; PRAD.st = st;   /* para las pruebas: TGV.PRAD.pt(abscisa, desvío) */

/* bocacalles de cada costado: [de, a, tipo] (c: calle · p: paso peatonal) */
const BOCAS = { 1: [[145.4, 156.4, 'c'], [260.4, 271.6, 'c'], [408, 415.2, 'c'], [434.6, 439.2, 'p'], [463.6, 466.2, 'p'], [492.4, 496.6, 'p'], [521.6, 524.8, 'p'], [564.2, 576.4, 'c'], [695, 700.8, 'c'], [885.4, 890, 'c']],
  [-1]: [[9, 18.8, 'c'], [131.2, 138.2, 'c'], [259.2, 271.8, 'c'], [406, 418.2, 'c'], [564.2, 576.8, 'c'], [697.6, 702.2, 'c'], [813.5, 827, 'c']] };
const boca = (s, g) => { for (const b of BOCAS[g]) if (s > b[0] && s < b[1]) return b; return null; };
/* el separador se abre en los cruces */
const HUECO = [[-9, 13], [256, 275], [404.5, 418], [562, 579], [694.5, 703], [806, 999]];
const medio = s => { let d = 99; for (const h of HUECO) { if (s >= h[0] && s <= h[1]) return 0; d = Math.min(d, Math.abs(s - h[0]), Math.abs(s - h[1])); } return Math.sqrt(clamp(d / 1.6, 0, 1)); };

/* ───────── casas: frente y fondo ───────── */
const FTE = { 1: [[0, 11.9], [145, 12], [157, 11.3], [215, 11], [240, 10.6], [300, 10.6], [355, 10.7], [410, 10.7], [440, 10.6], [500, 11.2], [564, 11.1], [600, 10.8], [696, 10.4], [702, 10.9], [748, 11.5], [770, 11.5], [808, 11.2], [840, 11], [868, 9.6], [885, 8.6]],
  [-1]: [[0, 9.6], [131, 10], [190, 10.5], [215, 11.2], [258, 11.6], [300, 11.8], [400, 11.6], [418, 10.8], [470, 11], [500, 10.8], [564, 10.8], [600, 11], [640, 11.7], [697, 11], [760, 10.6], [796, 9.6], [810, 9.2]] };
const fondo = (g, a, b) => { let m = 0, w = 0; for (const p of (g > 0 ? D.predN : D.predS)) { const v = Math.min(b, p[1]) - Math.max(a, p[0]); if (v > w) { w = v; m = p[3]; } } return w > .5 ? clamp(m, 18, 38) : 21; };
const CASAS = []; for (const [g, L] of [[1, NORTE], [-1, SUR]]) for (const c of L) { const sc = (c[0] + c[1]) / 2, f = tabla(FTE[g], sc) + (c[4].f || 0); CASAS.push({ g, a: c[0], b: c[1], n: c[2], c: c[3], o: c[4], L: c[5], oU: f, F: Math.max(f + 6, fondo(g, c[0], c[1]) - .2), vol: c[2] > 1 && !c[4].obra ? .85 : 0 }); }
const casaEn = (s, g) => { for (const c of CASAS) if (c.g === g && s >= c.a - .15 && s <= c.b + .15) return c; return null; };
const oG = c => c.oU + c.vol;

/* ───────── el suelo ───────── */
const peso = (s, o) => sm((s - 1) / 10) * sm((904 - s) / 12) * (1 - sm((Math.abs(o) - 36) / 32));
function base(x, y, z) { const q = st(x, y, 70); if (!q) return z; const w = peso(q[0], q[1]); return w > 0 ? z + (Pz(clamp(q[0], 0, LA)) - z) * w : z; }
export function padPradera() {
  const pad = { x0: BB[0] - 62, y0: BB[1] - 62, x1: BB[2] + 62, y1: BB[3] + 62, top: base, cut: (x, y, z) => { const h = base(x, y, z), q = st(x, y, 16); return q && q[0] > S0 - 1 && q[0] < S1 + 1 && Math.abs(q[1]) < 12.6 ? h - .34 : h; }, calles: true };
  (W.pads = W.pads || []).push(pad); PRAD.pad = pad;
}

/* ───────── antes de levantar la ciudad ───────── */
export function prepPradera() {
  if (!PRAD.pad || !W.roads || !W.cellPT || !W.ways || !W.bHide) return;
  const enCalz = (x, y, m) => { const q = st(x, y, 14 + m); return !!q && q[0] > 1.5 && q[0] < S1 + 1 && q[1] > kS(q[0]) - m && q[1] < kN(q[0]) + m; };
  const enPav = (x, y) => { const q = st(x, y, 14); return !!q && q[0] > S0 && q[0] < S1 && Math.abs(q[1]) < tabla(FTE[q[1] > 0 ? 1 : -1], q[0]) + ((boca(q[0], q[1] > 0 ? 1 : -1) || [])[2] === 'c' ? 3.6 : .8); };
  const gancho = (Q, k, f) => { const prev = Q[k]; Q[k] = (x, y) => (prev && prev(x, y)) || f(x, y); }, enCorr = (x, y) => enPav(x, y) || enCalz(x, y, 3.4); let mias = 0;
  for (const Q of W.ways) { const n = Q.length / 2; if (n < 2 || Q.rio || Q.cls === 3 || Q.cls === 4) continue;
    let den = 0, toca = 0; for (let k = 0; k < n; k++) { const x = Q[k * 2], y = Q[k * 2 + 1]; if (enCalz(x, y, .8)) den++; if (enPav(x, y) || enCalz(x, y, 3.4)) toca++; else if (k) for (let u = .1; u < 1; u += .1) if (enPav(lerp(Q[k * 2 - 2], x, u), lerp(Q[k * 2 - 1], y, u))) { toca++; break; } } if (!toca) continue;
    if (den === n && Q.cls <= 2) { Q.park = 1; mias++; if (Q.lift) Q.lift.fill(0); for (const k of ['sinAnden', 'sinPoste', 'sinFarola']) gancho(Q, k, () => true); continue; }
    for (const k of ['sinAnden', 'sinPoste', 'sinFarola']) gancho(Q, k, enCorr); gancho(Q, 'sinCalzada', enPav); { const pv = Q.sinAndenSeg; Q.sinAndenSeg = (a, b, c, d) => !!(pv && pv(a, b, c, d)) || enCorr(a, b) || enCorr(c, d); }
    if (Q.lift) for (let k = 0; k < n; k++) if (enCalz(Q[k * 2], Q[k * 2 + 1], 14)) Q.lift[k] = 0; }
  if (W.junc) for (const J of W.junc) { const q = st(J.x, J.y, 12); if (q && q[0] > 12 && q[0] < S1 - 6 && Math.abs(q[1]) < 9) { J.sinAnden = true; J.plano = true; J.lift = -10; } }
  { const prev = W.sinSenal; W.sinSenal = (x, y) => (prev && prev(x, y)) || enCalz(x, y, 7); }
  /* las casas genéricas de los dos frentes */
  for (let b = 0; b < W.nb; b++) { if (W.bHide[b]) continue; const x = W.bCx[b], y = W.bCy[b], q = st(x, y, 34); if (!q || q[0] < 10 || q[0] > 892) continue;
    let mia = false; for (const p of D.quita) if (Math.abs(p[0] - x) < 4 && Math.abs(p[1] - y) < 4) { mia = true; break; }
    if (!mia) { const c = casaEn(q[0], q[1] > 0 ? 1 : -1); mia = !!c && c.n > 0 && Math.abs(q[1]) < Math.min(17, c.F - 2); } if (mia) { W.bHide[b] = 1; PRAD.ocultos++; } }
  { const m = new Mascara(BB[0] - 20, BB[1] - 20, BB[2] + 20, BB[3] + 20, 2), ln = []; for (let s = 6; s <= 886; s += 5) ln.push(pt(s, 0)); m.linea(ln, 14); for (const c of CASAS) if (c.n) m.poli([pt(c.a, c.g * 10), pt(c.b, c.g * 10), pt(c.b, c.g * c.F), pt(c.a, c.g * c.F)], 0); m.aplica(); }
  if (META.labels) { const L = META.labels, pon = (n, s, o) => { if (!L.some(l => l[0] === n)) { const p = pt(s, o); L.push([n, p[0], p[1], 2]); } }; pon('Avenida La Pradera', 300, 0); pon('La Pradera', 640, 60); }
  siembra(); PRAD.vias = mias; PRAD.listo = mias > 3;
}

/* ───────── lo que se siembra ───────── */
/* palmas y matas del separador: las sombras de la foto aérea */
const MED = [17, 37, 66, 75, 96, 104, 117, 126, 131, 170, 177, 196, 203, 230, 237, 244, 277, 283, 317, 322, 331, 353, 358, 363, 383, 389, 425, 431, 461, 481, 503, 508, 532, 592, 598, 620, 626, 640, 648, 665, 671, 728, 735, 760, 768, 787, 799];
/* palmas de los andenes vistas en la calle: [s, costado, especie, alto] */
const AND = [[22, -1, 'plumosa', 4.2], [30, -1, 'plumosa', 4], [36, -1, 'plumosa', 4.2], [41, -1, 'plumosa', 4.4], [49, -1, 'real', 6.5], [88, -1, 'real', 8], [95, -1, 'real', 8.5], [97, -1, 'real', 9], [106, -1, 'real', 8], [141, -1, 'real', 6.5], [148, -1, 'real', 7], [172, -1, 'plumosa', 6], [175, -1, 'plumosa', 5.6], [205, -1, 'plumosa', 2.6], [213, -1, 'plumosa', 7], [215, -1, 'plumosa', 6.6], [229, -1, 'plumosa', 4.6], [286, -1, 'real', 9], [306, -1, 'plumosa', 7], [309, -1, 'plumosa', 7.4], [364, -1, 'plumosa', 3.4], [388, -1, 'real', 8], [395, -1, 'real', 8.4], [402, -1, 'plumosa', 7], [404, -1, 'plumosa', 7], [421, -1, 'plumosa', 6], [432, -1, 'plumosa', 4], [512, -1, 'plumosa', 5.4], [519, -1, 'plumosa', 5.8], [548, -1, 'plumosa', 2.8], [553, -1, 'plumosa', 3], [557, -1, 'mango', 4], [641, -1, 'plumosa', 2], [652, -1, 'plumosa', 2.6], [727, -1, 'plumosa', 5], [732, -1, 'plumosa', 4.6], [741, -1, 'plumosa', 3.6], [838, -1, 'real', 11], [846, -1, 'real', 12],
  [34, 1, 'arbusto', 1.6], [70, 1, 'real', 7.5], [79, 1, 'plumosa', 7], [81, 1, 'plumosa', 7.6], [97, 1, 'yarumo', 7], [104, 1, 'plumosa', 7.4], [107, 1, 'plumosa', 7.8], [109, 1, 'plumosa', 7.2], [193, 1, 'almendro', 3.6], [200, 1, 'plumosa', 4.2], [218, 1, 'plumosa', 6.4], [220, 1, 'plumosa', 6.8], [224, 1, 'plumosa', 7], [228, 1, 'plumosa', 5.6], [275, 1, 'plumosa', 5.4], [278, 1, 'plumosa', 5], [285, 1, 'plumosa', 5.6], [386, 1, 'plumosa', 7.4], [389, 1, 'plumosa', 7.8], [391, 1, 'plumosa', 7.4], [417, 1, 'plumosa', 5], [469, 1, 'plumosa', 6.4], [471, 1, 'plumosa', 6.8], [505, 1, 'plumosa', 7.6], [508, 1, 'plumosa', 7.4], [511, 1, 'plumosa', 7], [528, 1, 'plumosa', 7.4], [530, 1, 'plumosa', 7.8], [534, 1, 'plumosa', 7.6], [545, 1, 'plumosa', 7], [547, 1, 'plumosa', 7.4], [834, 1, 'real', 11], [840, 1, 'real', 11.5], [847, 1, 'real', 10], [861, 1, 'real', 10.5], [820, 1, 'mango', 6]];
const enJardin = (s, g) => { const c = casaEn(s, g); return !c || hash(c.a * 3.7 + g) < .62; };
function siembra() {
  const R = rnd(5119); let n = 0;
  const planta = (x, y, h, esp, z) => { x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; const ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0), key = Math.round(x * 2) + '_' + Math.round(y * 2); W.forceTree = W.forceTree || new Map(); if (W.forceTree.has(key)) return; (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); W.forceTree.set(key, { sp: 0, h, m3: 1 }); arbol(x, y, h, esp, z === undefined ? null : { z }); n++; };
  for (const s of MED) { const o = (col(s, 3) + col(s, 4)) / 2, p = pt(s, o), k = R(); planta(p[0], p[1], k < .55 ? 5.5 + R() * 2.5 : k < .8 ? 4 + R() * 2 : 7 + R() * 2, k < .55 ? 'plumosa' : k < .8 ? 'mango' : 'real', Pz(s) + ZM - .05); }
  for (let s = 20; s < 804; s += 6.5) { if (medio(s) < 1 || R() < .45) continue; const o = (col(s, 3) + col(s, 4)) / 2, p = pt(s + R() * 2, o); planta(p[0], p[1], .8 + R() * .7, ['duranta', 'arbusto', 'mata', 'flor'][(R() * 4) | 0], Pz(s) + ZM - .05); }
  for (const [s, g, esp, h] of AND) { const p = pt(s, g * (eK(s, g) + .85)); planta(p[0], p[1], h, esp, Pz(s) + ZA - .03); }
  PRAD.jard = []; for (const c of CASAS) { if (!enJardin((c.a + c.b) / 2, c.g) && !c.o.jard) continue; const L = c.b - c.a, w = clamp(L * (.3 + R() * .2), 1.6, 4.4), a = c.a + .5 + R() * Math.max(.1, L - w - 1), t = R(); PRAD.jard.push([a, a + w, c.g, t]);
    if (AND.some(q => q[1] === c.g && q[0] > a - 1 && q[0] < a + w + 1)) continue; for (let s = a + .5; s < a + w - .2; s += 1.1) { const p = pt(s, c.g * (eK(s, c.g) + .85)); planta(p[0], p[1], .55 + R() * .55, t < .4 ? 'duranta' : t < .6 ? 'flor' : t < .8 ? 'mata' : 'arbusto', Pz(s) + ZA + .12); } }
  for (const c of CASAS) if (c.o.setos || c.o.jard) for (let s = c.a + .8; s < c.b - .5; s += 1.6) { const p = pt(s, c.g * (oG(c) - 1.3)); if (R() < .6) planta(p[0], p[1], .8 + R() * .7, R() < .5 ? 'arbusto' : 'flor', Pz(s) + ZP - .04); }
  /* La Milagrosa: cipreses, como arbustos altos, al pie del costado de la carrera 21; y el guadual del puente y del final de la avenida */
  for (let o = 20; o < 44; o += 5) { const p = pt(579.4, o); planta(p[0], p[1], 1.7, 'arbusto'); }
  for (let k = 0; k < 34; k++) { const s = 829 + R() * 38, o = -(11.5 + R() * 24); if (Math.abs(s - 866) < 4) continue; const p = pt(s, o); planta(p[0], p[1], 10 + R() * 5, R() < .75 ? 'guadua' : 'mango'); }
  for (let k = 0; k < 7; k++) { const p = pt(811 + R() * 2, -(14 + k * 3.4)); planta(p[0], p[1], 9 + R() * 4, k & 1 ? 'guadua' : 'ficus'); }
  PRAD.arboles = n;
}

/* ───────── materiales ───────── */
function materiales() {
  const R = rnd(913), M = {}, DS = THREE.DoubleSide;
  const std = (o, f) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .93, metalness: 0, side: DS, vertexColors: true }, f ? { polygonOffset: true, polygonOffsetFactor: -f, polygonOffsetUnits: -2 * f } : {}, o));
  const ruido = (c, w, h, n, cols, a) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect(R() * w, R() * h, 1 + R() * (a || 4), 1 + R() * (a || 4)); } };
  M.cal = std({ map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#a5a298'; c.fillRect(0, 0, w, h); for (let k = 0; k < 6; k++) { c.fillStyle = 'rgba(' + (R() < .55 ? '70,70,66' : '208,205,194') + ',.15)'; c.fillRect(((R() * 2) | 0) * w / 2, ((R() * 2) | 0) * h / 2, w / 2, h / 2); } ruido(c, w, h, 16000, ['rgba(60,60,55,.12)', 'rgba(240,240,228,.1)', 'rgba(90,80,60,.07)'], 3); for (let k = 0; k < 16; k++) { c.fillStyle = 'rgba(40,38,34,.05)'; const r = 8 + R() * 26; c.beginPath(); c.ellipse(R() * w, R() * h, r, r * .6, 0, 0, 6.3); c.fill(); }
    c.fillStyle = 'rgba(40,40,38,.5)'; for (const v of [0, .5]) { c.fillRect(v * w, 0, 3, h); c.fillRect(0, v * h, w, 3); } c.strokeStyle = 'rgba(30,30,30,.3)'; c.lineWidth = 1.2; for (let k = 0; k < 6; k++) { c.beginPath(); let x = R() * w, y = R() * h; c.moveTo(x, y); for (let i = 0; i < 5; i++) { x += (R() - .5) * 70; y += (R() - .5) * 70; c.lineTo(x, y); } c.stroke(); } })) }, 1.4);
  M.asf = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#4c4c4e'; c.fillRect(0, 0, w, h); ruido(c, w, h, 7000, ['rgba(20,20,22,.2)', 'rgba(165,165,165,.09)'], 3); })) }, 1.4);
  const losas = (base, n, junta, manchas) => rep(tex(256, 256, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); if (manchas) manchas(c, w, h); ruido(c, w, h, 4500, ['rgba(60,60,55,.1)', 'rgba(250,250,240,.09)']); c.fillStyle = junta; for (let k = 0; k < n; k++) { c.fillRect(0, k * h / n, w, 2); c.fillRect(k * w / n, 0, 2, h); } }));
  M.and = std({ map: losas('#aeaba1', 2, 'rgba(0,0,0,.28)', (c, w, h) => { for (let k = 0; k < 3; k++) { c.fillStyle = 'rgba(80,78,70,.12)'; c.fillRect(((R() * 2) | 0) * w / 2, ((R() * 2) | 0) * h / 2, w / 2, h / 2); } }) }, 1.4);
  /* los antejardines: damero de tableta roja y gravilla, tableta roja con dilatación clara, baldosa beige (1,6 m por vuelta) */
  M.dam = std({ map: losas('#a49f94', 4, 'rgba(0,0,0,.22)', (c, w, h) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if ((i + j) & 1) { c.fillStyle = ['#a65a45', '#9c5340', '#b0644c'][(R() * 3) | 0]; c.fillRect(i * w / 4, j * h / 4, w / 4, h / 4); } }) }, 1.4);
  M.tab = std({ map: losas('#b4623f', 6, '#d8c4ae', (c, w, h) => { for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { c.fillStyle = ['#ad5a3a', '#bb6a46', '#a65438'][(R() * 3) | 0]; c.fillRect(i * w / 6, j * h / 6, w / 6, h / 6); } }) }, 1.4);
  M.bei = std({ map: losas('#c9baa0', 4, 'rgba(90,70,50,.3)') }, 1.4);
  M.pas = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#628c44'; c.fillRect(0, 0, w, h); ruido(c, w, h, 7000, ['rgba(30,70,25,.22)', 'rgba(165,195,95,.16)', 'rgba(120,95,55,.14)']); })) }, 1.4);
  M.con = std({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#d9d7cf'; c.fillRect(0, 0, w, h); ruido(c, w, h, 1400, ['rgba(60,60,55,.12)', 'rgba(250,250,240,.1)']); })) }, 1.4);
  M.pint = std({ roughness: .78, map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#f4f4f0'; c.fillRect(0, 0, w, h); ruido(c, w, h, 1400, ['rgba(60,60,60,.22)', 'rgba(255,255,255,.2)'], 6); })) }, 3.2);
  /* muros: pañete, ladrillo, piedra y baldosín (tintados por casa) */
  M.mur = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#f2f1ed'; c.fillRect(0, 0, w, h); ruido(c, w, h, 2600, ['rgba(90,85,75,.05)', 'rgba(255,255,255,.12)'], 6); for (let k = 0; k < 26; k++) { const x = R() * w, l = 30 + R() * 120, g = c.createLinearGradient(0, 0, 0, l); g.addColorStop(0, 'rgba(70,64,54,.1)'); g.addColorStop(1, 'rgba(70,64,54,0)'); c.fillStyle = g; c.fillRect(x, 0, 2 + R() * 9, l); } })) });
  M.lad = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#c9b7aa'; c.fillRect(0, 0, w, h); const K = ['#f4e4dc', '#e6d2c8', '#ffeee6', '#dcc6ba']; for (let j = 0; j < 24; j++) for (let i = -1; i < 8; i++) { c.fillStyle = K[(R() * 4) | 0]; c.fillRect((i + (j & 1) * .5) * (w / 8) + .8, j * (h / 24) + .8, w / 8 - 1.6, h / 24 - 1.6); } })) });
  M.pie = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#9a9488'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { let x = -R() * 40; while (x < w) { const l = 26 + R() * 50, v = 200 + R() * 55 | 0; c.fillStyle = `rgb(${v},${v - 6},${v - 16})`; c.fillRect(x, y + 1, l - 2, 14); x += l; } } })) });
  M.mad = std({ map: rep(tex(128, 128, (c, w, h) => { for (let y = 0; y < h; y += 16) { const v = 205 + R() * 45 | 0; c.fillStyle = `rgb(${v},${v - 8},${v - 18})`; c.fillRect(0, y, w, 16); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(0, y, w, 2); } })) });
  M.teja = std({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#b0604a'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(0,0,0,.24)'; c.fillRect(x, 0, 3, h); c.fillStyle = 'rgba(255,200,170,.14)'; c.fillRect(x + 7, 0, 4, h); } for (let y = 0; y < h; y += 32) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, y, w, 2); } })) });
  M.fib = std({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#a7a59d'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(x, 0, 3, h); } ruido(c, w, h, 900, ['rgba(60,55,45,.16)', 'rgba(240,240,230,.1)'], 8); })) });
  M.lona = std({ roughness: .8, map: rep(tex(64, 64, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,.07)'; for (let x = 0; x < w; x += 16) c.fillRect(x, 0, 2, h); })) });
  M.reja = std({ roughness: .6, alphaTest: .5, map: rep(tex(64, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#fff'; for (let x = 2; x < w; x += 8) c.fillRect(x, 0, 2.2, h); c.fillRect(0, 4, w, 7); c.fillRect(0, h - 12, w, 7); })) }); M.reja.map.wrapT = THREE.ClampToEdgeWrapping;
  M.liso = std({ roughness: .75 }); M.pintura = std({ roughness: .42, metalness: .3 });
  const liso = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .8, metalness: 0 }, o || {}));
  M.galv = liso(0x8e9396, { roughness: .5, metalness: .55 }); M.negro = liso(0x1d1f21, { roughness: .55, metalness: .2 }); M.amar = liso(0xe2a81c, { roughness: .6 }); M.naranja = liso(0xe8642a, { roughness: .6 }); M.poste = liso(0xa5a29a);
  return M;
}

/* ───────── calcas: ventanas, puertas y el interior de los locales, a su tamaño real y con su luz de noche ───────── */
function calcas() {
  const L = new Lienzo(2048, 2048), R = rnd(6203), Q = 130, N = '#17181a', CAL = '#ffd9a0', FRIA = '#e6f0ff';
  const cristal = (P, x, y, a, b) => { P.grad(x, y, a, b, '#5d7380', '#2b3942'); P.c.fillStyle = 'rgba(210,230,240,.16)'; P.c.beginPath(); P.c.moveTo(P.X(x + a * .1), P.Y(y)); P.c.lineTo(P.X(x + a * .35), P.Y(y + b)); P.c.lineTo(P.X(x + a * .55), P.Y(y + b)); P.c.lineTo(P.X(x + a * .3), P.Y(y)); P.c.fill(); };
  const cortina = (P, x, y, a, b, c) => { P.r(x, y, a, b, c); for (let q = x + .04; q < x + a; q += .09) P.r(q, y, .025, b, 'rgba(60,50,40,.16)'); };
  const marco = (P, x, y, a, b, c, n, e) => { e = e || .05; for (const [u, v, w, h] of [[x, y, a, e], [x, y + b - e, a, e], [x, y, e, b], [x + a - e, y, e, b]]) P.rr(u, v, w, h, c); for (let k = 1; k < n; k++) P.rr(x + a * k / n - e / 2, y, e, b, c); };
  const barras = (P, x, y, a, b, c, p) => { for (let q = x + p / 2; q < x + a; q += p) P.rr(q - .012, y, .024, b, c); for (const f of [.04, .5, .96]) P.rr(x, y + b * f - .015, a, .03, c); };
  const CORT = ['#d8cdb6', '#c3b49a', '#8f8272', '#e6e2d8', '#8f9db0', '#a87a72'];
  /* ventanas de los pisos altos: 2,2 × 1,45 m; dos versiones, una con luz */
  for (const v of [0, 1]) { const luz = (P, x, y, a, b) => { if (v) P.luz(x, y, a, b, '#e8b878'); };
    L.add('w' + v, 2.2, 1.45, Q, P => { cristal(P, 0, 0, 2.2, 1.45); cortina(P, 0, 0, .7, 1.45, CORT[v]); cortina(P, 1.5, 0, .7, 1.45, CORT[v]); luz(P, 0, 0, 2.2, 1.45); marco(P, 0, 0, 2.2, 1.45, '#6d675e', 3); });
    L.add('n' + v, 2.2, 1.45, Q, P => { cristal(P, 0, 0, 2.2, 1.45); if (v) cortina(P, 1.1, 0, 1.1, 1.45, CORT[3]); luz(P, 0, 0, 2.2, 1.45); marco(P, 0, 0, 2.2, 1.45, N, 2, .08); });
    L.add('r' + v, 2.2, 1.45, Q, P => { cristal(P, 0, 0, 2.2, 1.45); cortina(P, 0, 0, 2.2, 1.45, CORT[v + 1]); luz(P, 0, 0, 2.2, 1.45); marco(P, 0, 0, 2.2, 1.45, N, 2); barras(P, 0, 0, 2.2, 1.45, N, .14); });
    L.add('c' + v, 2.2, 1.45, Q, P => { cristal(P, 0, 0, 2.2, 1.45); cortina(P, 0, 0, 2.2, 1.45, CORT[v + 3]); luz(P, 0, 0, 2.2, 1.45); marco(P, 0, 0, 2.2, 1.45, '#f0efe9', 3); barras(P, 0, 0, 2.2, 1.45, '#f0efe9', .2); });
    L.add('g' + v, 3, 1.7, Q, P => { cristal(P, 0, 0, 3, 1.7); if (v) cortina(P, 2, 0, 1, 1.7, CORT[4]); luz(P, 0, 0, 3, 1.7); marco(P, 0, 0, 3, 1.7, '#3a4046', 4); P.rr(0, .5, 3, .05, '#3a4046'); });
    L.add('b' + v, 2.8, 2.15, Q, P => { P.grad(0, 0, 2.8, 2.15, '#57524a', '#8c867a'); P.r(.15, 0, .8, 2, '#3b2c22'); marco(P, .15, 0, .8, 2, '#221a15', 1); cristal(P, 1.15, .75, 1.5, 1.25); cortina(P, 1.15, .75, .75, 1.25, CORT[v * 3]); if (v) P.luz(1.15, .75, 1.5, 1.25, '#e8b878'); marco(P, 1.15, .75, 1.5, 1.25, '#4a443c', 2); }); }
  /* ventana y puerta de casa; portón, persiana y puerta se tiñen con el color de cada una */
  L.add('ve', 2, 1.35, Q, P => { cristal(P, 0, 0, 2, 1.35); cortina(P, 0, 0, 2, 1.35, CORT[0]); P.luz(0, 0, 2, 1.35, '#6a5030'); marco(P, 0, 0, 2, 1.35, '#efeee8', 2); barras(P, 0, 0, 2, 1.35, '#ecebe4', .16); });
  L.add('ga', 3.2, 2.35, Q, P => { P.r(0, 0, 3.2, 2.35, '#e9e9e6'); for (let k = 0; k < 4; k++) { const x = k * .8; P.r(x, 0, .03, 2.35, 'rgba(0,0,0,.5)'); P.r(x + .1, .12, .6, 1.1, 'rgba(0,0,0,.1)'); for (let q = 0; q < 5; q++) P.r(x + .14 + q * .12, 1.35, .05, .8, 'rgba(0,0,0,.45)'); } P.r(0, 2.3, 3.2, .05, 'rgba(0,0,0,.4)'); });
  L.add('pe', 3, 2.35, Q, P => { P.r(0, 0, 3, 2.35, '#ececea'); for (let y = 0; y < 2.35; y += .09) { P.r(0, y, 3, .025, 'rgba(0,0,0,.3)'); P.r(0, y + .05, 3, .02, 'rgba(255,255,255,.4)'); } P.r(0, 0, 3, .08, 'rgba(0,0,0,.35)'); P.r(1.4, .5, .2, .08, 'rgba(0,0,0,.6)'); });
  L.add('pu', 1, 2.2, Q, P => { P.r(0, 0, 1, 2.2, '#e8e6e2'); marco(P, 0, 0, 1, 2.2, '#b8b6b0', 1, .06); for (let k = 0; k < 4; k++) P.r(.16 + k * .18, .9, .07, 1.05, 'rgba(0,0,0,.5)'); P.r(.14, .15, .72, .6, 'rgba(0,0,0,.14)'); P.r(.86, 1, .05, .12, '#c9a94a'); });
  L.add('reja', 3, 2.35, Q, P => { P.grad(0, 0, 3, 2.35, '#4a443c', '#26221e'); P.r(.2, 0, 1.2, 1.1, '#5d4a38'); P.r(1.7, 0, 1.1, 1.6, '#3a4a55'); P.luz(0, 0, 3, 2.35, '#5a4024'); barras(P, 0, 0, 3, 2.35, '#e4e2da', .17); });
  /* los interiores, 4 × 2,35 m: fondo con su iluminación, estantes o mesas y gente apenas insinuada */
  const COL = ['#c9352c', '#e0a52a', '#2f6fb0', '#3f9a58', '#e8e4da', '#8a4a9a', '#e07a3a', '#5ab0c0', '#d86a94'], c1 = () => COL[(R() * COL.length) | 0];
  const persona = (P, x, h) => { const c = c1(); P.r(x - .13, .02, .1, h * .46, '#2c3240'); P.r(x + .03, .02, .1, h * .46, '#2c3240'); P.r(x - .17, h * .45, .34, h * .37, c); P.r(x - .09, h * .84, .18, h * .15, '#8a5f48'); };
  const estante = (P, x, y, a, b, filas, cc) => { P.r(x, y, a, b, '#4a4238'); const dh = b / filas; for (let j = 0; j < filas; j++) { P.r(x, y + j * dh, a, .03, '#c8c0b0'); let u = x + .04; while (u < x + a - .1) { const w = .07 + R() * .14; P.r(u, y + j * dh + .03, w, dh * (.45 + R() * .4), cc ? cc[(R() * cc.length) | 0] : c1()); u += w + .015; } } };
  const DENTRO = {
    com: P => { P.grad(0, 0, 4, 2.35, '#7a5a3e', '#b08a5c'); P.r(2.5, .2, 1.4, .95, '#c9c6be'); P.r(2.5, 1.12, 1.4, .06, '#efece4'); P.r(2.6, 1.45, 1.2, .6, '#241f1c'); for (let k = 0; k < 5; k++) P.r(2.66, 1.52 + k * .1, .7 + R() * .35, .03, '#e8dcc0'); for (const x of [.2, 1.3]) { P.r(x, .68, .8, .06, '#5a3a24'); P.r(x + .37, 0, .06, .7, '#33241a'); P.r(x - .12, 0, .06, .9, '#7a2a22'); P.r(x + .88, 0, .06, .9, '#7a2a22'); } for (const x of [.6, 2, 3.4]) { P.r(x, 2.02, .02, .33, N); P.r(x - .1, 1.92, .22, .12, '#ffe9b8'); } persona(P, 3.2, 1.65); persona(P, 1.1, 1.3); },
    far: P => { P.grad(0, 0, 4, 2.35, '#cdd6da', '#f2f6f8'); estante(P, .1, .95, 3.8, 1.3, 5, ['#f0f0ee', '#2f6fb0', '#e8e4da', '#3f9a58', '#c9352c', '#dce8f0']); P.r(.2, 0, 3.4, .9, '#eef2f4'); P.r(.25, .1, 3.3, .7, '#9fb6c0'); for (let k = 0; k < 16; k++) P.r(.3 + k * .2, .15, .13, .15 + R() * .4, c1()); persona(P, 2.2, 1.7); P.r(.2, .86, 3.4, .06, '#ffffff'); },
    rop: P => { P.grad(0, 0, 4, 2.35, '#8f887e', '#d6d0c6'); for (let k = 0; k < 2; k++) { P.r(.2 + k * 2, 1.75, 1.7, .03, N); for (let q = 0; q < 14; q++) P.r(.24 + k * 2 + q * .12, .85 + R() * .2, .1, .9 - R() * .12, c1()); } for (const x of [.6, 1.9, 3.3]) { const c = c1(); P.r(x - .14, .85, .28, .65, c); P.r(x - .1, .35, .2, .5, c1()); P.r(x - .06, 1.52, .12, .17, '#efe6dc'); P.r(x - .02, 0, .04, .36, '#888888'); } },
    aba: P => { P.grad(0, 0, 4, 2.35, '#6a5a48', '#a89478'); estante(P, 0, .2, 1.4, 2.05, 6); estante(P, 2.6, .2, 1.4, 2.05, 6); estante(P, 1.4, .9, 1.2, 1.3, 4); P.r(1.3, 0, 1.5, .85, '#d8d4cc'); for (let k = 0; k < 9; k++) { P.r(.1 + k * .42, 1.75 + R() * .3, .3, .28, c1()); } persona(P, 2, 1.65); },
    pel: P => { P.grad(0, 0, 4, 2.35, '#a8a4a8', '#e8e6ea'); for (const x of [.3, 1.55, 2.8]) { P.r(x, .95, .85, 1.05, '#2a2a2e'); P.r(x + .05, 1, .75, .95, '#b8ccd4'); P.r(x + .1, .55, .6, .42, '#2a2326'); P.r(x + .3, .1, .2, .46, '#8a8a8e'); P.r(x + .08, .9, .14, .5, '#2a2326'); } persona(P, 1.4, 1.65); },
    bar: P => { P.grad(0, 0, 4, 2.35, '#2a2422', '#5a4638'); estante(P, .2, 1.1, 3.6, .9, 3, ['#6a3a1c', '#2f5a3a', '#c9a02a', '#8a2a22', '#d8d0b8']); P.r(.1, 0, 3.8, 1, '#4a3020'); P.r(.1, .98, 3.8, .06, '#8a6a44'); for (const x of [.6, 1.5, 2.4, 3.3]) { P.r(x - .13, .72, .26, .05, '#1c1816'); P.r(x - .02, 0, .04, .72, '#1c1816'); } persona(P, 2, 1.7); },
    fru: P => { P.grad(0, 0, 4, 2.35, '#5a5a44', '#9a9a74'); for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) { P.r(.1 + i * .55, .12 + j * .38, .5, .12, '#8a6a3c'); const c = ['#d8a02a', '#5a9a3a', '#c8402a', '#e0c83a', '#7a4a2a', '#8ab84a'][(R() * 6) | 0]; for (let q = 0; q < 5; q++) { P.c.fillStyle = c; P.c.beginPath(); P.c.arc(P.X(.17 + i * .55 + q * .09), P.Y(.28 + j * .38), .06 * P.sx, 0, 6.3); P.c.fill(); } } estante(P, 2.6, 1.3, 1.3, .9, 3); persona(P, 1.4, 1.68); },
    tec: P => { P.grad(0, 0, 4, 2.35, '#8a98a4', '#dce4ea'); estante(P, .1, 1.05, 3.8, 1.15, 4, ['#1c1e22', '#2f6fb0', '#e8e8ea', '#c9352c', '#3a3e44']); P.r(.2, 0, 3.5, .95, '#30557a'); P.r(.25, .4, 3.4, .5, '#a8c4d4'); for (let k = 0; k < 13; k++) P.r(.35 + k * .25, .45, .12, .22, k & 1 ? '#1c1e22' : '#e8e8ea'); persona(P, 1.7, 1.68); },
    flo: P => { P.grad(0, 0, 4, 2.35, '#c8a8b0', '#f0dce0'); for (let k = 0; k < 190; k++) { P.c.fillStyle = ['#d83a6a', '#f0a0b8', '#e8c83a', '#ffffff', '#a84ab0', '#4a8a4a', '#e8703a', '#6a4a30'][(R() * 8) | 0]; P.c.beginPath(); P.c.arc(P.X(R() * 4), P.Y(R() * 1.9 + .1), (.05 + R() * .1) * P.sx, 0, 6.3); P.c.fill(); } P.r(0, .95, 4, .04, '#e8e4e0'); P.r(0, 1.55, 4, .04, '#e8e4e0'); },
    osc: P => { P.grad(0, 0, 4, 2.35, '#20262a', '#3e4a50'); P.r(.4, 0, 1.2, .8, '#2a3236'); } };
  for (const k in DENTRO) for (const v of ['ab', 'vi']) L.add(v + k, 4, 2.35, 88, P => { DENTRO[k](P); P.grad(0, 1.9, 4, .45, 'rgba(0,0,0,.5)', 'rgba(0,0,0,0)'); if (v === 'vi') { P.c.fillStyle = 'rgba(190,215,225,.14)'; P.c.fillRect(0, 0, 4 * P.sx, 2.35 * P.sy); P.c.fillStyle = 'rgba(235,245,250,.16)'; for (const x of [.3, 2.2]) { P.c.beginPath(); P.c.moveTo(P.X(x), P.Y(0)); P.c.lineTo(P.X(x + .7), P.Y(2.35)); P.c.lineTo(P.X(x + 1.2), P.Y(2.35)); P.c.lineTo(P.X(x + .5), P.Y(0)); P.c.fill(); } }
    if (k !== 'osc') { P.e.drawImage(P.c.canvas, L.x, L.y, 4 * P.sx, 2.35 * P.sy, 0, 0, 4 * P.sx, 2.35 * P.sy); P.e.fillStyle = k === 'far' || k === 'tec' || k === 'pel' ? 'rgba(10,16,24,.35)' : 'rgba(40,18,0,.4)'; P.e.fillRect(0, 0, 4 * P.sx, 2.35 * P.sy); }
    if (v === 'vi') marco(P, 0, 0, 4, 2.35, '#d2d4d2', 4, .06); });
  /* iglesia: ventana y reja de arco; semáforo */
  const arco = (c, P, x, y, a, b) => { c.beginPath(); c.moveTo(P.X(x), P.Y(y)); c.lineTo(P.X(x), P.Y(y + b - a / 2)); c.arc(P.X(x + a / 2), P.Y(y + b - a / 2), a / 2 * P.sx, Math.PI, 0); c.lineTo(P.X(x + a), P.Y(y)); c.closePath(); };
  L.add('arco', 3, 3.2, 90, P => { P.c.clearRect(0, 0, 3 * P.sx, 3.2 * P.sy); arco(P.c, P, 0, 0, 3, 3.2); P.c.fillStyle = '#3a342c'; P.c.fill(); arco(P.e, P, 0, 0, 3, 3.2); P.e.fillStyle = '#7a5a30'; P.e.fill(); P.c.save(); arco(P.c, P, 0, 0, 3, 3.2); P.c.clip(); for (let x = .1; x < 3; x += .2) P.r(x, 0, .03, 3.2, N); for (const y of [.1, 1.05, 2]) P.r(0, y, 3, .04, N); for (let x = .2; x < 3; x += .4) P.aro(x, 1.5, .16, N, .025); P.r(1.48, 0, .05, 3.2, N); P.c.restore(); });
  L.add('vitral', .9, 2, 110, P => { P.c.clearRect(0, 0, .9 * P.sx, 2 * P.sy); arco(P.c, P, 0, 0, .9, 2); P.c.fillStyle = '#ece6d4'; P.c.fill(); arco(P.c, P, .1, .1, .7, 1.8); P.c.fillStyle = '#2f3a44'; P.c.fill(); arco(P.e, P, .1, .1, .7, 1.8); P.e.fillStyle = '#8a6a3a'; P.e.fill(); P.r(.43, .1, .04, 1.7, N); for (const y of [.6, 1.1]) P.r(.1, y, .7, .03, N); });
  L.add('semaforo', .32, .98, 160, d => { d.rr(0, 0, .32, .98, '#141516'); for (const [y, c, l] of [[.8, '#ff3b2a', '#ff2a18'], [.49, '#4a3a0c', '#000'], [.18, '#0f3a1a', '#000']]) for (const [k, q] of [[d.c, c], [d.e, l]]) { k.fillStyle = q; k.beginPath(); k.arc(d.X(.16), d.Y(y), .105 * d.sx, 0, 6.2832); k.fill(); } });
  L.add('grafiti', 7, 2.4, 60, P => { P.r(0, 0, 7, 2.4, '#7f7a80'); P.r(0, 0, 3.6, 2.4, '#5a78a8'); P.r(3.7, 0, 2, 2.1, '#6a3a34'); for (const x of [4, 4.7, 5.3]) P.r(x, 0, .12, 2.1, '#d8d4cc'); P.c.lineJoin = 'round'; P.c.font = 'italic 900 ' + Math.round(1.3 * P.sy) + 'px ' + PALO; P.c.textAlign = 'center'; P.c.lineWidth = .28 * P.sx; P.c.strokeStyle = '#e8e8ec'; P.c.strokeText('PRA', P.X(1.8), P.Y(.55)); P.c.fillStyle = '#17171c'; P.c.fillText('PRA', P.X(1.8), P.Y(.55)); P.r(5.9, .2, 1, 1.9, '#8ab0b8'); });
  return L;
}

/* ───────── los rótulos: uno por aviso, con letra sencilla y los colores del original ───────── */
function rotulos() {
  const L = new Lienzo(2048, 4096), LST = [], ALTO = [];
  const familia = e => (e === 'c' ? ['italic 700', '"Georgia", "Times New Roman", serif'] : e === 'n' ? ['700', '"Arial Narrow", "Liberation Sans Narrow", Arial, sans-serif'] : ['800', PALO]);
  for (let i = 0; i < CASAS.length; i++) { const c = CASAS[i], L0 = c.b - c.a, W0 = c.L.reduce((a, l) => a + l[0], 0) || 1;
    if (c.o.cartel) LST.push({ k: 'T' + i, r: c.o.cartel, w: Math.min(L0 * .92, 6.4), h: 1.15 }); if (c.o.anexo) LST.push({ k: 'X' + i, r: c.o.anexo, w: 1.7, h: 1.9, q: 1 });
    c.L.forEach((l, j) => { const o = l[2] || {}, w = l[0] * L0 / W0; if (o.r) LST.push({ k: 'R' + i + '_' + j, r: o.r, w: Math.min(w * .94, 6.6), h: c.o.alto1 ? .55 + .32 * c.o.alto1 : c.n > 1 ? .78 : .6 }); if (o.alto) LST.push({ k: 'A' + i + '_' + j, r: o.alto, w: Math.min(w * .9, 5), h: .7 }); if (o.red) LST.push({ k: 'D' + i + '_' + j, r: o.red, w: 1.15, h: 1.15, red: 1 }); }); }
  LST.sort((a, b) => b.h - a.h);
  for (const q of LST) L.add(q.k, q.w, q.h, 92, P => { const [t, bg, fg, sub] = q.r, [est, fam] = familia(q.r[4]), pinta = (k, b, f) => {
    if (q.red) { k.clearRect(0, 0, q.w * P.sx, q.h * P.sy); k.fillStyle = b; k.beginPath(); k.arc(P.X(q.w / 2), P.Y(q.h / 2), q.w / 2 * P.sx - 1, 0, 6.3); k.fill(); k.strokeStyle = f; k.lineWidth = 3; k.beginPath(); k.arc(P.X(q.w / 2), P.Y(q.h / 2), q.w * .45 * P.sx, 0, 6.3); k.stroke(); } else { k.fillStyle = b; k.fillRect(0, 0, q.w * P.sx, q.h * P.sy); k.strokeStyle = f; k.globalAlpha = .35; k.lineWidth = 2; k.strokeRect(3, 3, q.w * P.sx - 6, q.h * P.sy - 6); k.globalAlpha = 1; }
    k.textAlign = 'center'; k.textBaseline = 'middle'; const pon = (s, y, alto, anc, e) => { let px = alto * P.sy; k.font = e + ' ' + px + 'px ' + fam; const m = k.measureText(s).width, lim = anc * P.sx; if (m > lim) { px *= lim / m; k.font = e + ' ' + px + 'px ' + fam; } k.fillText(s, P.X(q.w / 2), P.Y(y)); };
    k.fillStyle = f; if (q.red || q.q) { const pal = t.split(' '), m = pal.length > 1 ? Math.ceil(pal.length / 2) : 1, r = pal.length > 1 ? [pal.slice(0, m).join(' '), pal.slice(m).join(' ')] : [t]; r.forEach((s, i) => pon(s, q.h * (r.length > 1 ? .62 - i * .27 : .5), q.h * .3, q.w * (q.q ? .9 : .78), est)); if (sub) pon(sub, q.h * .86, q.h * .13, q.w * .8, '700'); }
    else if (sub) { pon(t, q.h * .58, q.h * .58, q.w * .92, est); pon(sub, q.h * .17, q.h * .2, q.w * .86, '700'); } else pon(t, q.h * .48, q.h * .68, q.w * .92, est); };
    pinta(P.c, bg, fg); if (!q.red) { pinta(P.e, bg, fg); P.e.fillStyle = 'rgba(0,0,0,.3)'; P.e.fillRect(0, 0, q.w * P.sx, q.h * P.sy); } else { pinta(P.e, bg, fg); } });
  PRAD.rotulos = LST.length; return L;
}

/* materiales y calcas de la calle, una sola vez: los comparte la transversal 21 (transversal21.js) */
let KIT = null;
export function kitCalle() { if (KIT) return KIT; const M = materiales(), K = calcas(), mK = K.mat(.85); mK.vertexColors = true; TRK.nightMats = (TRK.nightMats || []).concat([mK]); return KIT = { M, K, mK }; }

/* ───────── la obra ───────── */
export function buildPradera() {
  if (!PRAD.listo || PRAD.ready) return;
  const O = new Obra('pradera'), R = rnd(2203), { M, K, mK } = kitCalle(), Z = rotulos(), mZ = Z.mat(.8); mZ.vertexColors = true; TRK.nightMats = (TRK.nightMats || []).concat([mZ]);
  const suel = m => O.buf(m, false, 2), Bc = suel(M.cal), Ba = suel(M.asf), Bn = suel(M.and), Bd = suel(M.dam), Bt = suel(M.tab), Bb = suel(M.bei), Bv = suel(M.pas), Bk = suel(M.con), Bp = O.buf(M.pint, false, 3), Bm = O.buf(M.mur), Bl = O.buf(M.liso, false), Bj = O.buf(M.reja, false), Btj = O.buf(M.teja), Bf = O.buf(M.fib), Bx = O.buf(M.lona), Bw = O.buf(mK, false), Bs = O.buf(mZ, false);
  const MURO = { lad: O.buf(M.lad), pie: O.buf(M.pie), mad: O.buf(M.mad), bal: Bm }, PISO = { d: [Bd, 1.6], t: [Bt, 1.6], b: [Bb, 1.6], c: [Bn, 2.4], verde: [Bb, 1.6] };
  const GRIS = C('#c9c7be'), AMA = C('#e3b21c'), BLA = C('#ecece6'), NEGRO = C('#17181a'), LOSA = C('#d2cfc6'), ASF = C('#cfcfd2'), LADRI = C('#a85a42'), VERDE = C('#8fd07a');
  const LUCES = [];
  const p3 = (s, o, dz) => { const p = pt(s, o); return [p[0], p[1], Pz(s) + dz]; };
  const banda = (B, s0, s1, a, b, dz, t, c, a1, b1) => { if (a1 === undefined) a1 = a; if (b1 === undefined) b1 = b; B.quad(p3(s0, a, dz), p3(s1, a1, dz), p3(s1, b1, dz), p3(s0, b, dz), [a / t, s0 / t, a1 / t, s1 / t, b1 / t, s1 / t, b / t, s0 / t], c); };
  const cara = (s0, s1, o, zA, zB, c, o1) => { if (o1 === undefined) o1 = o; Bk.quad(p3(s0, o, zA), p3(s1, o1, zA), p3(s1, o1, zB), p3(s0, o, zB), [s0 / 3, 0, s1 / 3, 0, s1 / 3, .1, s0 / 3, .1], c); };
  const testa = (s, a, b, zA, zB, c) => { const l = Math.abs(b - a) / 3; Bk.quad(p3(s, a, zA), p3(s, b, zA), p3(s, b, zB), p3(s, a, zB), [0, 0, l, 0, l, .1, 0, .1], c); };
  const pinta = (s0, s1, o0, o1, c) => { const n = Math.max(1, Math.ceil((s1 - s0) / 5)); for (let i = 0; i < n; i++) banda(Bp, lerp(s0, s1, i / n), lerp(s0, s1, (i + 1) / n), Math.min(o0, o1), Math.max(o0, o1), ZC + .014, 2, c); };

  /* ── 1. calzadas, separador, andenes y antejardines ── */
  const SA0 = 12.5, SA1 = 883, enAsf = s => s < SA0 || s > SA1;
  let SS = [S0, S1, SA0, SA1]; for (let s = S0; s < S1; s += 5) SS.push(s); for (const g of [1, -1]) for (const b of BOCAS[g]) SS.push(b[0], b[1]); for (const c of CASAS) SS.push(c.a, c.b); for (const h of HUECO) for (const d of [0, .4, 1.6]) SS.push(h[0] - d, h[1] + d);
  SS = SS.filter(s => s >= S0 && s <= S1).sort((a, b) => a - b); { const T = [SS[0]]; for (const s of SS) if (s - T[T.length - 1] > .12) T.push(s); SS = T; }
  const ANCHO = { f: 1.45, a: 1.75 };   /* franja de jardineras y andén; el resto, hasta la fachada, es antejardín */
  const lib = (s, g) => { const c = casaEn(s, g); return c ? (c.n ? oG(c) : c.oU) : tabla(FTE[g], s) + .8; }, abierto = { 1: false, [-1]: false };
  for (let j = 0; j < SS.length - 1; j++) { const s0 = SS[j], s1 = SS[j + 1], sc = (s0 + s1) / 2, h0 = medio(s0), h1 = medio(s1), as = enAsf(sc), B = as ? Ba : Bc, t = as ? 12 : 8, z = ZC + (as ? .03 : 0), cc = as ? ASF : null;
    if (h0 <= 0 && h1 <= 0) banda(B, s0, s1, kS(s0), kN(s0), z, t, cc, kS(s1), kN(s1));
    else { const m = (s, h, g) => { const a = col(s, 3), b = col(s, 4), c = (a + b) / 2; return c + g * (b - a) / 2 * h; }; banda(B, s0, s1, kS(s0), m(s0, h0, -1), z, t, cc, kS(s1), m(s1, h1, -1)); banda(B, s0, s1, m(s0, h0, 1), kN(s0), z, t, cc, m(s1, h1, 1), kN(s1));
      for (const g of [-1, 1]) { cara(s0, s1, m(s0, h0, g), ZC - .02, ZM, GRIS, m(s1, h1, g)); banda(Bk, s0, s1, m(s0, h0, g) - g * .16 * h0, m(s0, h0, g), ZM, 3, GRIS, m(s1, h1, g) - g * .16 * h1, m(s1, h1, g)); }
      banda(Bv, s0, s1, m(s0, h0, -1) + .16 * h0, m(s0, h0, 1) - .16 * h0, ZM - .03, 4, null, m(s1, h1, -1) + .16 * h1, m(s1, h1, 1) - .16 * h1); }
    for (const g of [1, -1]) { const e0 = eK(s0, g), e1 = eK(s1, g), b = boca(sc, g), X = lib(sc, g), calle = !!b && b[2] === 'c'; const X0 = X, X1 = X;
      if (sc < 9) continue;
      if (calle !== abierto[g]) { testa(s0, g * e0, g * X0, ZC - .05, ZP, AMA); abierto[g] = calle; }
      if (calle) { const Y = tabla(FTE[g], sc) + 4; banda(Bc, s0, s1, g * e0, g * Y, ZC, 8, LOSA, g * e1, g * Y); continue; }
      const casa = casaEn(sc, g), esq = BOCAS[g].some(q => q[2] === 'c' && Math.min(Math.abs(sc - q[0]), Math.abs(sc - q[1])) < 3.4), pasto = !casa || sc > 575, cS = esq ? AMA : GRIS;
      cara(s0, s1, g * e0, ZC - .02, ZA, cS, g * e1); banda(Bk, s0, s1, g * e0, g * (e0 + .16), ZA, 3, cS, g * e1, g * (e1 + .16));
      const f = Math.min(ANCHO.f, X0 - e0 - 2.2), a = Math.min(ANCHO.a, X0 - e0 - f - .4);
      banda(pasto && !esq ? Bv : Bn, s0, s1, g * (e0 + .16), g * (e0 + f), ZA, pasto ? 4 : 2.4, pasto ? null : LOSA, g * (e1 + .16), g * (e1 + f)); banda(Bn, s0, s1, g * (e0 + f), g * (e0 + f + a), ZA, 2.4, null, g * (e1 + f), g * (e1 + f + a));
      const [Bq, tq] = casa ? PISO[casa.o.p || 'c'] : [sc > 576 && sc < 600 && g > 0 ? Bv : sc > 827 && g < 0 ? Bv : Bn, 2.4]; if (X0 > e0 + f + a + .05) { banda(Bq, s0, s1, g * (e0 + f + a), g * X0, ZP, tq, casa && casa.o.p === 'verde' ? VERDE : null, g * (e1 + f + a), g * X1); cara(s0, s1, g * (e0 + f + a), ZA - .02, ZP, GRIS, g * (e1 + f + a)); } } }
  /* jardineras: bordillo de ladrillo o de concreto pintado, con tierra y prado dentro */
  for (const [a, b, g, t] of PRAD.jard || []) { const e = eK((a + b) / 2, g), o0 = e + .22, o1 = e + 1.42, col1 = t < .5 ? LADRI : t < .8 ? BLA : GRIS, z0 = ZA, z1 = ZA + .24; for (const [u0, u1] of [[o0, o0 + .12], [o1 - .12, o1]]) { cara(a, b, g * u0, z0, z1, col1); cara(a, b, g * u1, z0, z1, col1); banda(Bk, a, b, g * u0, g * u1, z1, 3, col1); } testa(a, g * o0, g * o1, z0, z1, col1); testa(b, g * o0, g * o1, z0, z1, col1); banda(Bv, a, b, g * (o0 + .12), g * (o1 - .12), z1 - .05, 4, null); }
  /* pintura: borde amarillo junto al separador, trazos de carril, cebras y líneas de pare */
  const CEBRA = [[13.6, 16.6], [255.6, 258.6], [272.6, 275.6], [401.4, 404.2], [418.6, 421.4], [559, 562], [578.6, 581.6]], enCebra = (s, m) => CEBRA.some(q => s > q[0] - m && s < q[1] + m);
  for (let s = 18; s < 804; s += 5) if (medio(s) === 1 && medio(s + 5) === 1 && !enCebra(s + 2.5, 3)) { pinta(s, s + 5, col(s, 3) - .3, col(s, 3) - .2, AMA); pinta(s, s + 5, col(s, 4) + .2, col(s, 4) + .3, AMA); }
  for (let s = 810; s < 880; s += 5) { pinta(s, s + 5, -.16, -.06, AMA); pinta(s, s + 5, .06, .16, AMA); }
  for (const q of CEBRA) { const sc = (q[0] + q[1]) / 2; for (let o = kS(sc) + .4; o < kN(sc) - .6; o += 1) if (medio(sc) === 0 || o + .5 < col(sc, 3) - .15 || o > col(sc, 4) + .15) pinta(q[0], q[1], o, o + .5, BLA); }
  for (const s of [254.2, 557.8, 400.2]) pinta(s, s + .4, kS(s) + .3, col(s, 3) - .3, BLA); for (const s of [276.6, 583, 422.4]) pinta(s, s + .4, col(s, 4) + .3, kN(s) - .3, BLA);

  /* ── 2. las casas ── */
  const H1 = 2.95, HP = 2.65; let mesas = 0, locales = 0;
  const dirDe = s => { const q = at(s); return [q[2], q[3]]; };
  /* una mesa con sus sillas */
  const COLS = ['#b8322a', '#efeeea', '#5a3a24', '#2a6a8a', '#26262a', '#3a8a5a'].map(C);
  const cubo = (s, o, z, a, b, h, c) => { const q = at(s), p = pt(s, o), u = [q[2] * a / 2, q[3] * a / 2], v = [-q[3] * b / 2, q[2] * b / 2], E = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, k]) => [p[0] + u[0] * i + v[0] * k, p[1] + u[1] * i + v[1] * k]), n = [0, 0, 1, 0, 1, 1, 0, 1]; for (let i = 0; i < 4; i++) { const e = E[i], f = E[(i + 1) & 3]; Bl.quad([e[0], e[1], z], [f[0], f[1], z], [f[0], f[1], z + h], [e[0], e[1], z + h], n, c); } Bl.quad(...E.map(e => [e[0], e[1], z + h]), n, c); };
  const mesa = (s, o, c, cs) => { const z = Pz(s) + ZP; cubo(s, o, z + .7, .74, .74, .05, c); cubo(s, o, z, .08, .08, .7, NEGRO); for (const g of [-1, 1]) { const x = s + g * .68; cubo(x, o, z + .4, .42, .42, .05, cs); cubo(x + g * .2, o, z + .45, .05, .42, .42, cs); for (const v of [-.17, .17]) cubo(x, o + v, z, .34, .04, .4, cs); } mesas++; };
  for (let ci = 0; ci < CASAS.length; ci++) { const c = CASAS[ci], { g, a, b, n, o } = c, sm0 = (a + b) / 2, z0 = Pz(sm0) + ZP, iz = g > 0 ? a : b, de = g > 0 ? b : a, dg = g > 0 ? 1 : -1;
    const q3 = (s, of, z) => { const p = pt(s, g * of); return [p[0], p[1], z]; };
    /* paño de fachada: de x0 a x1 (metros desde la izquierda de quien mira) */
    const pano = (B, x0, x1, of, za, zb, uv, cl) => B.quad(q3(iz + dg * x0, of, za), q3(iz + dg * x1, of, za), q3(iz + dg * x1, of, zb), q3(iz + dg * x0, of, zb), uv || [x0 / 2, za / 2, x1 / 2, za / 2, x1 / 2, zb / 2, x0 / 2, zb / 2], cl);
    const lat = (B, s, oa, ob, za, zb, cl) => B.quad(q3(s, oa, za), q3(s, ob, za), q3(s, ob, zb), q3(s, oa, zb), [oa / 2, za / 2, ob / 2, za / 2, ob / 2, zb / 2, oa / 2, zb / 2], cl);
    const caja = (x0, x1, oa, ob, za, zb, cl, B) => { B = B || Bl; const u = [0, 0, 1, 0, 1, 1, 0, 1]; pano(B, x0, x1, oa, za, zb, u, cl); lat(B, iz + dg * x0, oa, ob, za, zb, cl); lat(B, iz + dg * x1, oa, ob, za, zb, cl); for (const z of [za, zb]) B.quad(q3(iz + dg * x0, oa, z), q3(iz + dg * x1, oa, z), q3(iz + dg * x1, ob, z), q3(iz + dg * x0, ob, z), u, z === za ? cl.map(v => v * .7) : cl); };
    const reja = (x0, x1, oa, ob, za, h, cl) => { const l = Math.abs(x1 - x0) + Math.abs(ob - oa); Bj.quad(q3(iz + dg * x0, oa, za), q3(iz + dg * x1, ob, za), q3(iz + dg * x1, ob, za + h), q3(iz + dg * x0, oa, za + h), [0, 0, l, 0, l, 1, 0, 1], cl || NEGRO); };
    const Lc = b - a, cU = C(o.m === 'lad' && o.m2 === undefined ? mez(C(c.c), [1, .8, .7], .12).map ? c.c : c.c : c.c), cG = C(o.z || c.c), cA = C(o.ca || c.c), Bu = MURO[o.m] || Bm, Bg = o.z ? (MURO[o.m1] || Bm) : Bu, gris = [.52, .5, .47], cT = o.tl ? C(o.tl) : o.q ? cU : hash(ci * 5.1) < .4 ? C('#a8674f') : gris, Bq = o.tl || o.q ? (o.m === 'lad' && !o.tl ? Bu : Bm) : hash(ci * 5.1) < .4 ? MURO.lad : Bm;
    if (o.lote) { /* solar: cierre de polisombra, de obra o de tapia pintada */ const of = c.oU - .3; if (o.lote === 'grafiti') { pano(Bw, 0, Lc, of, z0 - .3, z0 + 2.5, K.uv('grafiti')); } else { const cv = C(c.c); let pv = null; for (let x = 0; x <= Lc + .01; x += Lc / 5) { const h = 2 + hash(x + ci) * .25; if (pv) Bx.quad(q3(iz + dg * pv[0], of, z0 - .3), q3(iz + dg * x, of, z0 - .3), q3(iz + dg * x, of, z0 + h), q3(iz + dg * pv[0], of, z0 + pv[1]), [pv[0], 0, x, 0, x, 1, pv[0], 1], cv); pv = [x, h]; cyl(O.parts, pt(iz + dg * x, g * (of - .06)), z0 - .2, .05, .05, 2.6, O.M.madera, 5, false); }
        for (const s of [a, b]) lat(Bx, s, of, c.F, z0 - .3, z0 + 2, cv); if (o.lote === 'obra') { for (const x of [2, 5.4, 8.8, 12.2]) for (const d of [3, 8]) box(O.parts, pt(iz + dg * x, g * (of + d)), z0, .35, .35, 3.2, dirDe(sm0), O.M.hormigon); for (const d of [3, 8]) box(O.parts, pt(sm0, g * (of + d)), z0 + 3, Lc - 2.6, .35, .35, dirDe(sm0), O.M.hormigon); pano(Bx, .6, Lc - .6, of + 2.7, z0 + 2.9, z0 + 4, [0, 0, 6, 0, 6, 1, 0, 1], cv); } } continue; }
    PRAD.casas++;
    const zt = z0 + H1 + (n - 1) * HP + (n === 1 ? .15 : 0), of = c.oU, og = oG(c), alto = o.alto1 ? .55 + .42 * o.alto1 : 0, rem = o.a || 'p';
    /* muros: primer piso, pisos altos salientes, costados y fondo */
    pano(Bg, 0, Lc, og, z0 - .5, n > 1 ? z0 + H1 : zt, null, cG); if (o.zoc) pano(Bl, 0, Lc, og - .012, z0 - .2, z0 + .75, null, C(o.zoc));
    if (n > 1) { if (o.m2) { pano(Bu, 0, Lc / 2, of, z0 + H1 - .35, zt, null, cU); pano(Bu, Lc / 2, Lc, of, z0 + H1 - .35, zt, null, C(o.m2)); } else pano(Bu, 0, Lc, of, z0 + H1 - .35, zt, null, o.vidrio ? C('#9cc0d4') : cU); Bm.quad(q3(a, of, z0 + H1 - .35), q3(b, of, z0 + H1 - .35), q3(b, og, z0 + H1 - .35), q3(a, og, z0 + H1 - .35), [0, 0, Lc / 2, 0, Lc / 2, .5, 0, .5], cG.map(v => v * .8)); }
    for (const [s, e] of [[a, -1], [b, 1]]) { const cs = o.q === e ? (o.tl ? C(o.tl) : o.z ? cG : cU) : cT, cu = o.q === e ? (o.tl ? C(o.tl) : cU) : cT, Bz = o.q === e && !o.tl ? Bu : Bq; lat(o.q === e && o.z ? Bm : Bz, s, og, c.F, z0 - .8, z0 + H1, cs); if (n > 1) lat(Bz, s, of, c.F, z0 + H1 - .35, zt, cu); else lat(Bz, s, og, c.F, z0 + H1, zt, cu); }
    Bm.quad(q3(b, c.F, z0 - .8), q3(a, c.F, z0 - .8), q3(a, c.F, zt), q3(b, c.F, zt), [0, 0, Lc / 2, 0, Lc / 2, (zt - z0) / 2, 0, (zt - z0) / 2], mez(cU, gris, .5));
    /* franjas de otro color bajo cada losa */
    if (o.franja) for (let k = 1; k < n; k++) pano(Bl, 0, Lc, of - .015, z0 + H1 + (k - 1) * HP - .35, z0 + H1 + (k - 1) * HP + .15, null, C(o.franja));
    /* cubierta y remate */
    const techo = (B, oa, ob, za, zb, t, cl) => B.quad(q3(a, oa, za), q3(b, oa, za), q3(b, ob, zb), q3(a, ob, zb), [0, oa / t, Lc / t, oa / t, Lc / t, ob / t, 0, ob / t], cl), GF = C(['#c4c2ba', '#b0aea6', '#d2cfc6', '#a89f94'][(hash(ci * 2.3) * 4) | 0]);
    if (rem === 't') { const r = Math.min(4.6, (c.F - of) / 2), sub = Math.min(1.5, r * .3); techo(Btj, of - .65, of + r, zt - .14, zt + sub, 2, null); techo(Bf, of + r, c.F + .3, zt + sub, zt, 2, GF); for (const s of [a, b]) Bq.tri(q3(s, of, zt), q3(s, c.F, zt), q3(s, of + r, zt + sub), [0, 0, 2, 0, 1, .5], cT); pano(Bl, 0, Lc, of - .65, zt - .26, zt - .14, null, C('#7a4636')); }
    else if (rem === 'h') { const h = clamp(Lc * .13, .8, 1.3), m = sm0; Bu.tri(q3(iz, of, zt), q3(de, of, zt), q3(m, of, zt + h + .25), [0, 0, Lc / 2, 0, Lc / 4, .6], cU); for (const s of [a, b]) { Bf.quad(q3(s, of - .35, zt - .05), q3(m, of - .35, zt + h + .3), q3(m, c.F, zt + h), q3(s, c.F, zt - .05), [0, 0, 2, 0, 2, 9, 0, 9], GF); } for (const [s, t] of [[iz, m], [m, de]]) { const za = s === m ? zt + h + .3 : zt, zb = t === m ? zt + h + .3 : zt; Bl.quad(q3(s, of - .36, za - .22), q3(t, of - .36, zb - .22), q3(t, of - .36, zb + .04), q3(s, of - .36, za + .04), [0, 0, 1, 0, 1, 1, 0, 1], o.ca ? cA : BLA); } }
    else if (rem === 'z') { techo(Bf, of - 1.9, c.F, zt - .35, zt + .5, 2, o.ca ? cA : GF); pano(Bl, 0, Lc, of - 1.9, zt - .47, zt - .33, null, o.ca ? cA : GRIS); for (let x = .15; x <= Lc; x += (Lc - .3) / Math.max(1, Math.round(Lc / 4))) cyl(O.parts, pt(iz + dg * x, g * (of - 1.75)), z0 - .1, .05, .05, zt - z0 - .28, M.negro, 6, false); }
    else { techo(Bf, of + .15, c.F, zt + .1, zt - .05, 2, GF); const hp = rem === 'p' ? .65 + alto : rem === 'k' ? .3 : .12;
      if (rem === 'p') { pano(Bu, 0, Lc, of, zt, zt + hp, null, cU); for (const s of [a, b]) lat(Bq, s, of, Math.min(c.F, of + 3), zt, zt + hp, cT); techo(Bl, of, of + .18, zt + hp, zt + hp, 2, cA); if (o.ca) pano(Bl, 0, Lc, of - .015, zt + hp - (n > 1 ? .5 : .3), zt + hp, null, cA); }
      if (rem === 'l') { caja(-.05, Lc + .05, of - .55, of + .3, zt - .06, zt + .14, o.ca ? cA : mez(cU, [.5, .48, .45], .35)); if (alto) { pano(Bu, 0, Lc, of, zt + .14, zt + alto, null, cU); techo(Bl, of, of + .18, zt + alto, zt + alto, 2, cU); } }
      if (rem === 'k') { const N = 10, hh = clamp(Lc * .11, .6, 1.1); let pv = null; for (let i = 0; i <= N; i++) { const x = Lc * i / N, h = .25 + hh * Math.sin(Math.PI * i / N); if (pv) { Bu.quad(q3(iz + dg * pv[0], of, zt), q3(iz + dg * x, of, zt), q3(iz + dg * x, of, zt + h), q3(iz + dg * pv[0], of, zt + pv[1]), [pv[0] / 2, 0, x / 2, 0, x / 2, h / 2, pv[0] / 2, pv[1] / 2], cU); Bl.quad(q3(iz + dg * pv[0], of - .12, zt + pv[1]), q3(iz + dg * x, of - .12, zt + h), q3(iz + dg * x, of + .2, zt + h), q3(iz + dg * pv[0], of + .2, zt + pv[1]), [0, 0, 1, 0, 1, 1, 0, 1], cA); Bl.quad(q3(iz + dg * pv[0], of - .12, zt + pv[1] - .16), q3(iz + dg * x, of - .12, zt + h - .16), q3(iz + dg * x, of - .12, zt + h), q3(iz + dg * pv[0], of - .12, zt + pv[1]), [0, 0, 1, 0, 1, 1, 0, 1], cA); } pv = [x, h]; } }
      if (rem === 'o') { pano(Bl, 0, Lc, of, zt, zt + .45, null, cA); reja(.05, Lc - .05, of + .05, of + .05, zt + .4, .65); for (const s of [a + .2, b - .2]) for (const d of [.3, 5]) cyl(O.parts, pt(s, g * (of + d)), zt, .05, .05, 2.4 + (d > 1 ? .35 : 0), M.negro, 6, false); techo(Bf, of - .4, of + 5.4, zt + 2.38, zt + 2.78, 2, GF); } }
    if (o.chimenea) cyl(O.parts, pt(a + 1, g * (of + .5)), z0 + H1, .24, .24, zt - z0 - H1 + 2, M.galv, 10);
    if (o.obra) { for (let k = 0; k < n; k++) caja(0, Lc, of - .12, of + .1, z0 + H1 + k * HP - .3, z0 + H1 + k * HP, C('#a5a29a')); for (let k = 1; k < n; k++) pano(Bl, .5, Lc - .5, of - .02, z0 + H1 + (k - 1) * HP + .5, z0 + H1 + k * HP - .5, null, C('#33302c')); if (o.tela) { const cv = C(o.tela); Bx.quad(q3(iz, of - 1.4, z0 + H1 + .5), q3(de, of - 1.4, z0 + H1 + .9), q3(de, of - .2, z0 + H1 + 1.7), q3(iz, of - .2, z0 + H1 + 1.4), [0, 0, 5, 0, 5, 1, 0, 1], cv); } }
    const BAL = [];   /* balcones del segundo piso: el aviso que queda debajo se cuelga de su borde */
    /* ventanas de los pisos altos */
    for (let k = 1; k < n && !o.obra; k++) { const cad = Array.isArray(o.v) ? o.v[Math.min(k - 1, o.v.length - 1)] : o.v || 'w', v = g > 0 ? cad : cad.split('').reverse().join(''), m = v.length, zp = z0 + H1 + (k - 1) * HP, paso = Lc / m;
      for (let i = 0; i < m; i++) { const t = v[i]; if (t === '-') continue; const xc = paso * (i + .5), kk = t + (hash(ci * 7.3 + k * 3.1 + i) < .45 ? 1 : 0), w = Math.min(paso * (t === 'g' ? .9 : .82), t === 'g' ? 4.4 : t === 'b' ? 3 : 2.3), h = t === 'b' ? 2.1 : t === 'g' ? 1.65 : 1.35, zv = zp + (t === 'b' ? .1 : t === 'g' ? .55 : .8); pano(Bw, xc - w / 2, xc + w / 2, of - .02, zv, zv + h, K.uv(kk), BL3);
        if (t === 'b') { const w2 = Math.min(paso * .92, w + .6) / 2; if (k === 1) BAL.push([xc - w2, xc + w2]); caja(xc - w2, xc + w2, of - .8, of, zp - .12, zp + .06, mez(cU, cA, .4)); const cr = hash(ci * 1.9) < .7 ? NEGRO : BLA; reja(xc - w2 + .03, xc + w2 - .03, of - .76, of - .76, zp + .04, .95, cr); reja(xc - w2 + .03, xc - w2 + .03, of, of - .76, zp + .04, .95, cr); reja(xc + w2 - .03, xc + w2 - .03, of - .76, of, zp + .04, .95, cr); }
        else if (t !== 'g') caja(xc - w / 2 - .08, xc + w / 2 + .08, of - .12, of, zv - .1, zv, o.marco ? C(o.marco) : mez(cU, [.4, .38, .35], .3)); }
      if (o.panel) caja(Lc * .08, Lc * .55, of - .1, of, zp - .3, zp + .7, C(o.panel)); }
    if (o.balcon) { caja(0, Lc, of - .7, of, z0 + H1 - .12, z0 + H1 + .05, cU); reja(.03, Lc - .03, of - .68, of - .68, z0 + H1 + .04, .9, C('#3a3d40')); }
    /* costado de esquina: ventanas por piso, y vitrina corrida en los primeros metros */
    if (o.q) { const s = (o.q > 0 ? b : a) + o.q * .02, sg = (o.q > 0 ? 1 : -1) * g; const lv = (kk, oa, ob, za, zb, cl) => { const p = sg > 0 ? [oa, ob] : [ob, oa]; Bw.quad(q3(s, p[0], za), q3(s, p[1], za), q3(s, p[1], zb), q3(s, p[0], zb), K.uv(kk), cl); };
      const m = Math.floor((c.F - og - .6) / 3.4), com = c.L.length ? (o.q > 0 ? c.L[c.L.length - 1] : c.L[0]) : null; for (let i = 0; i < m; i++) { const x = og + .5 + i * 3.4; for (let k = 1; k < n; k++) lv('wnrc'[(hash(ci + 3) * 4) | 0] + (hash(ci + i * 3 + k * 5) < .4 ? 1 : 0), x + .5, x + 2.6, z0 + H1 + (k - 1) * HP + .8, z0 + H1 + (k - 1) * HP + 2.15, BL3); if (com && i < 2 && (com[1] === 'ab' || com[1] === 'vi')) lv(com[1] + ((com[2] || {}).k || 'osc'), x, x + 3, z0 + .02, z0 + 2.35, BL3); else if (hash(ci * 3 + i) < .7) lv('ve', x + .6, x + 2.4, z0 + .85, z0 + 2.1, BL3); }
      if (com && (com[2] || {}).r && !com[2].gen) { const j = o.q > 0 ? c.L.length - 1 : 0, kk = 'R' + ci + '_' + j, w = Math.min(5, Z.m[kk][0]), oa = (n > 1 ? of : og) + .3, h = Z.m[kk][1], p = sg > 0 ? [oa, oa + w] : [oa + w, oa]; Bs.quad(q3(s + o.q * .06, p[0], z0 + 2.45), q3(s + o.q * .06, p[1], z0 + 2.45), q3(s + o.q * .06, p[1], z0 + 2.45 + h), q3(s + o.q * .06, p[0], z0 + 2.45 + h), Z.uv(kk), BL3); } }
    /* los locales */
    const W0 = c.L.reduce((q, l) => q + l[0], 0), LL = g > 0 ? c.L.map((l, j) => [l, j]) : c.L.map((l, j) => [l, j]).reverse(); let x = 0;
    for (const [l, j] of LL) { const w = l[0] * Lc / W0, t = l[1], q = l[2] || {}, xa = x + .12, xb = x + w - .12, xm = x + w / 2, wl = xb - xa; x += w; locales++; const tin = q.c ? C(q.c) : BL3;
      if (t === 'ab' || t === 'vi') { const m = Math.max(1, Math.round(wl / 4.2)); for (let i = 0; i < m; i++) { const u0 = lerp(xa, xb, i / m), u1 = lerp(xa, xb, (i + 1) / m); pano(Bw, u0, u1, og - .02, z0 + .02, z0 + 2.38, K.uv(t + (q.k || 'osc'), ((i + j) & 1) === 1 && t === 'vi' ? false : false), BL3); } if (q.c) { pano(Bl, xa - .1, xa + .12, og - .05, z0, z0 + 2.45, null, tin); pano(Bl, xb - .12, xb + .1, og - .05, z0, z0 + 2.45, null, tin); pano(Bl, xa, xb, og - .045, z0 + .02, z0 + .4, null, tin); } }
      else if (t === 'mu') { if (q.c) pano(Bl, xa - .1, xb + .1, og - .015, z0, z0 + 2.6, null, tin); }
      else if (t === 've') { const wv = Math.min(wl, 2.6); pano(Bw, xm - wv / 2, xm + wv / 2, og - .02, z0 + .8, z0 + 2.15, K.uv('ve'), tin); }
      else if (t === 'pu') { const wv = Math.min(wl, 1.15); pano(Bw, xm - wv / 2, xm + wv / 2, og - .02, z0 + .02, z0 + 2.2, K.uv('pu'), tin); }
      else { const m = Math.max(1, Math.round(wl / 4.4)), kk = t === 're' ? 'reja' : t; for (let i = 0; i < m; i++) pano(Bw, lerp(xa, xb, i / m), lerp(xa, xb, (i + 1) / m), og - .02, z0 + .02, z0 + 2.38, K.uv(kk), t === 're' ? BL3 : tin); }
      /* el aviso: cajón de lámina con su cara impresa */
      const aviso = (kk, za) => { const [aw, ah] = Z.m[kk], oy = n > 1 && (o.balcon || BAL.some(b => xm + aw / 2 > b[0] && xm - aw / 2 < b[1])) ? of - .82 : n > 1 ? of : og; caja(xm - aw / 2, xm + aw / 2, oy - .12, oy, za, za + ah, C(q.r ? q.r[1] : '#333333').map(v => v * .8)); pano(Bs, xm - aw / 2, xm + aw / 2, oy - .135, za, za + ah, Z.uv(kk), BL3); };
      if (q.r) aviso('R' + ci + '_' + j, n === 1 ? z0 + 2.55 : z0 + 2.62); if (q.alto) aviso('A' + ci + '_' + j, z0 + 3.45);
      if (q.red) { const s = iz + dg * (xm + w * .22), e = eK(s, g) + ANCHO.f + .12, p = pt(s, g * e), z = Pz(s) + ZA, [aw] = Z.m['D' + ci + '_' + j], d = at(s); cyl(O.parts, p, z, .05, .05, 2.5, M.negro, 6, false); cyl(O.parts, p, z + 2.5, .03, .03, .2, M.negro, 6, false); for (const v of [1, -1]) { const h = [-d[3] * aw / 2, d[2] * aw / 2], f = [d[2] * .05 * v, d[3] * .05 * v]; Bs.quad([p[0] + f[0] - h[0] * v * -1, p[1] + f[1] + h[1] * v, z + 2.5], [p[0] + f[0] - h[0] * v, p[1] + f[1] - h[1] * v, z + 2.5], [p[0] + f[0] - h[0] * v, p[1] + f[1] - h[1] * v, z + 2.5 + aw], [p[0] + f[0] + h[0] * v, p[1] + f[1] + h[1] * v, z + 2.5 + aw], Z.uv('D' + ci + '_' + j), BL3); } }
      /* toldo con su faldón, a dos colores si es de rayas; caseta de teja o enramada de guadua sobre postes */
      if (q.t) { const oo = og, sal = q.t === 'teja' || q.t === 'guadua' ? 2.3 : 1.45, zA = z0 + 2.56, zB = z0 + 2.12, Bz = q.t === 'teja' ? Btj : q.t === 'guadua' ? Bf : Bx, cl = q.t === 'teja' ? null : q.t === 'guadua' ? C('#7fb08a') : C(q.t), m = q.raya ? Math.round(wl / .4) : 1; for (let i = 0; i < m; i++) { const u0 = lerp(xa - .06, xb + .06, i / m), u1 = lerp(xa - .06, xb + .06, (i + 1) / m), ck = i & 1 ? BLA : cl; Bz.quad(q3(iz + dg * u0, oo - sal, zB), q3(iz + dg * u1, oo - sal, zB), q3(iz + dg * u1, oo - .02, zA), q3(iz + dg * u0, oo - .02, zA), [u0, 0, u1, 0, u1, 1, u0, 1], ck); pano(Bx, u0, u1, oo - sal, zB - .22, zB, [u0, 0, u1, 0, u1, .2, u0, .2], ck || C('#a2523a')); }
        if (sal > 2) for (const u of [xa, xb]) cyl(O.parts, pt(iz + dg * u, g * (oo - sal + .08)), z0 - .02, .06, .06, zB - z0, O.M.madera, 6, false); }
      if (q.me) { const cs = COLS[(hash(ci * 3.3 + j) * COLS.length) | 0], cm = hash(ci + j) < .5 ? C('#e8e4da') : C('#6a4a30'), prof = og - (eK(sm0, g) + ANCHO.f + ANCHO.a), m = Math.max(1, Math.min(q.me, Math.floor(wl / 2.1))); for (let i = 0; i < m; i++) mesa(iz + dg * lerp(xa, xb, (i + .5) / m), g * (og - Math.min(prof * .5, 1.3) - (i & 1 ? .25 : 0)), cm, cs); } }
    /* aviso grande sobre la cubierta y aviso de costado */
    if (o.cartel) { const kk = 'T' + ci, [aw, ah] = Z.m[kk], za = n > 1 ? zt - (rem === 'p' ? .45 : -.1) : zt; caja(Lc / 2 - aw / 2, Lc / 2 + aw / 2, of - .16, of, za, za + ah, C(o.cartel[1]).map(v => v * .8)); pano(Bs, Lc / 2 - aw / 2, Lc / 2 + aw / 2, of - .175, za, za + ah, Z.uv(kk), BL3); }
    if (o.anexo) { const kk = 'X' + ci, [aw, ah] = Z.m[kk], xc = Lc - 1.2; caja(xc - aw / 2, xc + aw / 2, of - .16, of, z0 + 3.6, z0 + 3.6 + ah, C(o.anexo[1])); pano(Bs, xc - aw / 2, xc + aw / 2, of - .175, z0 + 3.6, z0 + 3.6 + ah, Z.uv(kk), BL3); }
    /* antejardín con reja sobre murete; materas con plantas de sansevieria */
    const ofR = eK(sm0, g) + ANCHO.f + ANCHO.a + .1; if (o.cerca && og - ofR > .5) { const cl = C(o.cerca), puertaX = Lc * (.35 + hash(ci) * .3); for (const [u0, u1] of [[0, puertaX - .8], [puertaX + .8, Lc]]) { if (u1 - u0 < .4) continue; caja(u0, u1, ofR, ofR + .14, z0 - .15, z0 + .3, o.f ? BLA : LADRI); reja(u0, u1, ofR + .07, ofR + .07, z0 + .28, o.f ? 1.45 : .8, cl); if (o.f) for (const u of [u0 + .1, u1 - .1]) caja(u - .14, u + .14, ofR - .06, ofR + .2, z0 - .15, z0 + 1.95, BLA); } }
    if (o.mat) for (let u = .8; u < Lc - .6; u += 2.1) { const oo = Math.max(ofR + .3, og - 1.7); caja(u - .6, u + .6, oo - .18, oo + .18, z0 - .02, z0 + .42, C('#8d8b84')); for (let i = 0; i < 9; i++) { const v = u - .5 + i * .125, h = .4 + hash(i + u) * .3; Bl.tri(q3(iz + dg * (v - .04), oo, z0 + .4), q3(iz + dg * (v + .04), oo, z0 + .4), q3(iz + dg * (v + (hash(i) - .5) * .16), oo, z0 + .4 + h), null, C(i & 1 ? '#5f7f3a' : '#93a552')); } }
  }
  PRAD.mesas = mesas; PRAD.locales = locales;

  iglesia(); finales();

  /* ── 3. farolas del separador, postes de energía con sus cables y semáforos ── */
  const cabezal = (p, z, dir) => { box(O.parts, p, z + .05, .3, .8, .12, dir, M.galv, false); box(O.parts, p, z, .22, .62, .05, dir, O.M.luz, false); };
  for (let s = 27; s < 800; s += 33) { if (medio(s) < 1 || medio(s + 3) < 1) continue; const o = (col(s, 3) + col(s, 4)) / 2, p = pt(s, o), z = Pz(s) + ZM, d = dirDe(s); cyl(O.parts, p, z, .11, .07, 8.6, M.galv, 8); for (const g of [-1, 1]) { const e = pt(s, o + g * 1.9); beam(O.parts, [p[0], p[1], z + 8.2], [e[0], e[1], z + 8.75], .08, .08, M.galv, false); cabezal(pt(s, o + g * 2.2), z + 8.65, d); const l = pt(s, o + g * 3.6); LUCES.push([l[0], l[1], Pz(s) + ZC, 9]); } }
  for (const s of [812, 838, 862, 880]) { const p = pt(s, kN(s) + .5), z = Pz(s) + ZA, e = pt(s, kN(s) - 1.5); cyl(O.parts, p, z, .1, .07, 8.4, M.galv, 8); beam(O.parts, [p[0], p[1], z + 8], [e[0], e[1], z + 8.5], .08, .08, M.galv, false); cabezal(e, z + 8.4, dirDe(s)); LUCES.push([e[0], e[1], Pz(s) + ZC, 9]); }
  /* postes de concreto cada 28 m en los dos costados, donde no caen en una bocacalle; cuatro hilos por tramo y un transformador cada cuatro */
  const cinta = (a, b, caida, gr) => { const T = 5, u = [0, 0, 1, 0, 1, 1, 0, 1]; let pv = a; for (let i = 1; i <= T; i++) { const t = i / T, q = [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t) - caida * 4 * t * (1 - t)]; Bl.quad([pv[0], pv[1], pv[2] - gr], [q[0], q[1], q[2] - gr], [q[0], q[1], q[2] + gr], [pv[0], pv[1], pv[2] + gr], u, NEGRO); pv = q; } };
  let np = 0; for (const g of [1, -1]) { let ant = null; for (let s0 = g > 0 ? 22 : 34; s0 < 884; s0 += 28) { let s = s0; while (boca(s - .8, g) || boca(s + .8, g)) s += 1; if (g < 0 && s > 808 && s < 829) { ant = null; continue; } const p = pt(s, g * (eK(s, g) + .5)), z = Pz(s) + ZA, d = at(s), nr = [-d[3] * g, d[2] * g]; cyl(O.parts, p, z - .2, .16, .11, 9.6, M.poste, 8); box(O.parts, p, z + 8.9, .09, 1.7, .1, [d[2], d[3]], O.M.madera, false); if (np++ % 4 === 1) { cyl(O.parts, [p[0] + nr[0] * -.36, p[1] + nr[1] * -.36], z + 7, .24, .24, .75, M.galv, 10); box(O.parts, [p[0] + d[2] * .25, p[1] + d[3] * .25], z + 5.6, .3, .2, .45, [d[2], d[3]], O.M.poste, false); }
    if (s > 130 && np % 2) { const e = [p[0] - nr[0] * 1.5, p[1] - nr[1] * 1.5]; beam(O.parts, [p[0], p[1], z + 7.6], [e[0], e[1], z + 8], .06, .06, M.galv, false); cabezal(e, z + 7.9, [d[2], d[3]]); LUCES.push([e[0] - nr[0] * .8, e[1] - nr[1] * .8, Pz(s) + ZC, 7]); }
    const H = [[-.75, 8.98, .012], [0, 9.05, .012], [.75, 8.98, .012], [-.14, 6.9, .03], [-.14, 6.4, .035], [-.14, 5.95, .022]], cab = H.map(([v, h, gr]) => [p[0] + nr[0] * v, p[1] + nr[1] * v, z + h, gr]); if (ant) cab.forEach((q, i) => cinta(ant[i], q, .35 + i * .08, q[3])); ant = cab; } }
  const caraS = (c, nr, z0) => { const dx = -nr[1], dy = nr[0], w = .16; Bw.quad([c[0] - dx * w, c[1] - dy * w, z0], [c[0] + dx * w, c[1] + dy * w, z0], [c[0] + dx * w, c[1] + dy * w, z0 + .98], [c[0] - dx * w, c[1] - dy * w, z0 + .98], K.uv('semaforo'), BL3); };
  const cabeza = (p, z, dir, mira) => { box(O.parts, p, z, .26, .36, 1.02, dir, M.negro); const f = [dir[0] * mira, dir[1] * mira]; caraS([p[0] + f[0] * .14, p[1] + f[1] * .14], f, z + .02); caraSem(p[0] + f[0] * .15, p[1] + f[1] * .15, [z + .82, z + .51, z + .2], f[0], f[1], .112); };
  /* ménsula amarilla con el pie a franjas negras: mira −1 hacia quien sube (costado sur), +1 hacia quien baja */
  const semaforo = (s, g, oB, mira) => { const oP = g * (eK(s, g) + .5), p = pt(s, oP), dir = dirDe(s), z = Pz(s) + ZA, h = 5.7, e = pt(s, oB); cyl(O.parts, p, z, .12, .1, h + .2, M.amar, 8); for (const u of [.15, .75, 1.35, 1.95]) cyl(O.parts, p, z + u, .13, .13, .3, M.negro, 8, false); beam(O.parts, [p[0], p[1], z + h], [e[0], e[1], z + h + .15], .12, .12, M.amar); cabeza(e, z + h - 1.05, dir, mira); cabeza(pt(s, oP - g * .34), z + 2.5, dir, mira); };
  semaforo(12.6, -1, -2.4, -1); semaforo(12.8, 1, 5.6, 1); semaforo(259, -1, -3.2, -1); semaforo(272.4, 1, 3.8, 1); semaforo(272.6, -1, -3.6, -1); semaforo(563.4, -1, -3, -1); semaforo(577.6, 1, 2.6, 1); semaforo(577.6, -1, -3, -1);

  /* ── 4. carros junto al sardinel (los del sur suben, los del norte bajan), motos entre ellos y conos ── */
  let nc = 0, nm = 0; const libre = (s, g) => !BOCAS[g].some(b => s > b[0] - 5 && s < b[1] + 5) && !enCebra(s, 4);
  const moto = (s, o, ang, c) => { const p = pt(s, o), q = at(s), z = Pz(s) + ZC, d = [q[2] * Math.cos(ang) - q[3] * Math.sin(ang), q[3] * Math.cos(ang) + q[2] * Math.sin(ang)], n = [-d[1], d[0]], P = (u, v, w) => [p[0] + d[0] * u + n[0] * v, p[1] + d[1] * u + n[1] * v, z + w], cj = (u0, u1, w, za, zb, cl) => { const E = [[u0, -w], [u1, -w], [u1, w], [u0, w]], uv = [0, 0, 1, 0, 1, 1, 0, 1]; for (let i = 0; i < 4; i++) { const e = E[i], f = E[(i + 1) & 3]; Bl.quad(P(e[0], e[1], za), P(f[0], f[1], za), P(f[0], f[1], zb), P(e[0], e[1], zb), uv, cl); } Bl.quad(...E.map(e => P(e[0], e[1], zb)), uv, cl); };
    for (const u of [-.62, .62]) for (let i = 0; i < 8; i++) { const a0 = i / 8 * 6.283, a1 = (i + 1) / 8 * 6.283; Bl.tri(P(u, .05, .3), P(u + Math.cos(a0) * .3, .05, .3 + Math.sin(a0) * .3), P(u + Math.cos(a1) * .3, .05, .3 + Math.sin(a1) * .3), null, NEGRO); Bl.tri(P(u, -.05, .3), P(u + Math.cos(a0) * .3, -.05, .3 + Math.sin(a0) * .3), P(u + Math.cos(a1) * .3, -.05, .3 + Math.sin(a1) * .3), null, NEGRO); }
    for (const u of [-.62, .62]) for (const v of [-.056, .056]) for (let i = 0; i < 6; i++) { const a0 = i / 6 * 6.283, a1 = (i + 1) / 6 * 6.283; Bl.tri(P(u, v, .3), P(u + Math.cos(a0) * .17, v, .3 + Math.sin(a0) * .17), P(u + Math.cos(a1) * .17, v, .3 + Math.sin(a1) * .17), null, C('#9a9da0')); }
    cj(-.45, .4, .11, .35, .62, C('#33363a')); cj(-.05, .42, .14, .6, .86, c); cj(-.7, 0, .12, .66, .78, NEGRO); cj(-.85, -.55, .1, .55, .68, c); cj(.42, .52, .05, .5, 1.02, C('#6a6e72')); cj(.38, .46, .33, .98, 1.03, NEGRO); nm++; };
  const CM = ['#b02a24', '#1f2226', '#2a4a8a', '#c8c8c4', '#26282c', '#8a1f1c'].map(C);
  for (const g of [-1, 1]) for (let s = g < 0 ? 26 : 29; s < 878; s += 6.1) { if (!libre(s, g) || (g < 0 && s > 806) ) continue; const k = R(), oc = g * (eK(s, g) - 1.08); if (k < .62) { const q = at(s); auto(O, M, pt(s + R() * .5, oc), [q[2] * -g, q[3] * -g], (R() * 7) | 0, Pz(s) + ZC); nc++; } else if (k < .86) for (let i = 0; i < 3; i++) if (R() < .8) moto(s - 1.4 + i * 1.25, g * (eK(s, g) - .95), g * (1.2 + R() * .4), CM[(R() * CM.length) | 0]); }
  for (const [s, o] of [[212, -2.6], [385, 3], [625, -3], [745, 2.2]]) { const q = at(s), g = Math.sign(o); auto(O, M, pt(s, o), [q[2] * -g, q[3] * -g], s === 385 ? 7 : (R() * 7) | 0, Pz(s) + ZC); nc++; }
  for (const s of [30, 188, 366, 374, 662, 702, 742, 770]) { const g = s > 600 || s < 400 ? 1 : -1, p = pt(s, g * (eK(s, g) - .3)), z = Pz(s) + ZC; cyl(O.parts, p, z, .2, .2, .05, M.negro, 8, false); cyl(O.parts, p, z + .05, .07, .05, .85, M.naranja, 7, false); }

  /* ── 5. de noche: charcos de luz de las farolas y de los locales abiertos ── */
  for (const c of CASAS) if (c.L.some(l => l[1] === 'ab' || l[1] === 'vi') && hash(c.a) < .7) { const s = (c.a + c.b) / 2, p = pt(s, c.g * (oG(c) - 1.2)); LUCES.push([p[0], p[1], Pz(s) + ZP, 3.2]); }
  { const tP = tex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, '#8a8a8a'); gr.addColorStop(1, '#000'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), mPool = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: 0xffe6bc, emissiveMap: tP, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); mPool.userData.night = .26;
    const pg = new THREE.Group(); for (const q of LUCES) { const m = new THREE.Mesh(new THREE.CircleGeometry(q[3], 14).rotateX(-Math.PI / 2), mPool); m.position.set(q[0], q[2] + .2, -q[1]); pg.add(m); } const pm = mergeStatic(pg); pm.traverse(o => { if (o.isMesh) { o.renderOrder = 9; o.castShadow = false; o.receiveShadow = false; } }); O.extra.push(pm); TRK.nightMats = (TRK.nightMats || []).concat([mPool]); }

  const gr = O.fin(); G.scene.add(gr); PRAD.group = gr; PRAD.tri = O.tri; PRAD.carros = nc; PRAD.motos = nm; PRAD.luces = LUCES.length; let nmall = 0; gr.traverse(o => { if (o.isMesh) nmall++; }); PRAD.mallas = nmall; PRAD.ready = true;

  /* ── la iglesia La Milagrosa: nave de dos aguas con el frente hacia la avenida, pórtico saliente con reja de arco y contrafuertes terracota,
        torre cuadrada con cruz, y la hilera de ventanas de arco del costado de la carrera 21 ── */
  function iglesia() {
    const g = 1, zb = Pz(590) + ZP, CR = C('#efe8d2'), BL = C('#f6f3ea'), TE = C('#c0593a'), P = (s, o, z) => { const p = pt(s, o); return [p[0], p[1], zb + z]; }, u1 = [0, 0, 3, 0, 3, 2, 0, 2], a = 580.6, b = 599.4, m = 590, f = 18.4, F = 43.6, h = 4.4, hc = 7.2;
    const q = (B, p0, p1, p2, p3a, c, uv) => B.quad(p0, p1, p2, p3a, uv || u1, c);
    q(Bm, P(a, f, -.6), P(b, f, -.6), P(b, f, h), P(a, f, h), CR); Bm.tri(P(a, f, h), P(b, f, h), P(m, f, hc), [0, 0, 6, 0, 3, 1.5], CR); q(Bm, P(b, F, -.6), P(a, F, -.6), P(a, F, h), P(b, F, h), BL); Bm.tri(P(b, F, h), P(a, F, h), P(m, F, hc), [0, 0, 6, 0, 3, 1.5], BL);
    for (const s of [a, b]) { q(Bm, P(s, f, -.6), P(s, F, -.6), P(s, F, h), P(s, f, h), BL, [0, 0, 12, 0, 12, 2, 0, 2]); q(Bl, P(s + (s === a ? -.02 : .02), f, -.3), P(s + (s === a ? -.02 : .02), F, -.3), P(s + (s === a ? -.02 : .02), F, 1.1), P(s + (s === a ? -.02 : .02), f, 1.1), TE); q(Bf, P(s + (s === a ? -.6 : .6), f - .6, h - .2), P(m, f - .6, hc + .12), P(m, F + .4, hc + .12), P(s + (s === a ? -.6 : .6), F + .4, h - .2), C('#e6e2da'), [0, 0, 5, 0, 5, 13, 0, 13]); }
    for (let o = f + 2; o < F - 1; o += 2.7) { const s = a - .04; Bw.quad(P(s, o + .5, 1.5), P(s, o - .5, 1.5), P(s, o - .5, 3.7), P(s, o + .5, 3.7), K.uv('vitral'), BL3); }
    /* pórtico */
    const pa = 586.4, pb = 593.6, pf = 15.2, ph = 3.9, pc = 5.1; q(Bm, P(pa, pf, -.6), P(pb, pf, -.6), P(pb, pf, ph), P(pa, pf, ph), CR); Bl.tri(P(pa, pf, ph), P(pb, pf, ph), P(m, pf, pc), null, TE); for (const s of [pa, pb]) { q(Bm, P(s, pf, -.6), P(s, f, -.6), P(s, f, ph), P(s, pf, ph), CR); const e = s === pa ? -.45 : .45; q(Bf, P(s + e, pf - .5, ph - .12), P(m, pf - .5, pc + .1), P(m, f + 3, pc + .1), P(s + e, f + 3, ph - .12), C('#e6e2da'), [0, 0, 2, 0, 2, 3, 0, 3]);
      const lx = s === pa ? -1 : 1; Bl.tri(P(s, pf - .02, 0), P(s + lx * .9, pf - .02, 0), P(s, pf - .02, 3.4), null, TE); Bl.tri(P(s, pf + .35, 0), P(s + lx * .9, pf + .35, 0), P(s, pf + .35, 3.4), null, TE); q(Bl, P(s + lx * .9, pf - .02, 0), P(s + lx * .9, pf + .35, 0), P(s, pf + .35, 3.4), P(s, pf - .02, 3.4), TE); Bw.quad(P(s + lx * .03, lx < 0 ? pf + 2.4 : pf + .7, 0), P(s + lx * .03, lx < 0 ? pf + .7 : pf + 2.4, 0), P(s + lx * .03, lx < 0 ? pf + .7 : pf + 2.4, 2.8), P(s + lx * .03, lx < 0 ? pf + 2.4 : pf + .7, 2.8), K.uv('arco'), BL3); }
    Bw.quad(P(m - 1.6, pf - .03, .02), P(m + 1.6, pf - .03, .02), P(m + 1.6, pf - .03, 3.2), P(m - 1.6, pf - .03, 3.2), K.uv('arco'), BL3); for (const s of [583.4, 596.6]) Bw.quad(P(s - 1.2, f - .03, .02), P(s + 1.2, f - .03, .02), P(s + 1.2, f - .03, 2.7), P(s - 1.2, f - .03, 2.7), K.uv('arco'), BL3);
    /* torre: 3 × 3 m y unos 14 m, con pilastras crema, vanos de arco arriba y la cruz en relieve */
    const ts = 594.8, to = 21.4, r = 1.55, th = 13.4; for (const [s0, o0, s1, o1, fo] of [[ts - r, to - r, ts + r, to - r, 0], [ts + r, to - r, ts + r, to + r, 1], [ts + r, to + r, ts - r, to + r, 2], [ts - r, to + r, ts - r, to - r, 3]]) { const w = (t, z) => P(lerp(s0, s1, t), lerp(o0, o1, t), z), nx = [0, 1, 0, -1][fo] * .03, ny = [-1, 0, 1, 0][fo] * .03, W2 = (t, z) => P(lerp(s0, s1, t) + nx, lerp(o0, o1, t) + ny, z); q(Bm, w(0, 0), w(1, 0), w(1, th), w(0, th), BL, [0, 0, 1.5, 0, 1.5, 6, 0, 6]); for (const [t0, t1] of [[0, .13], [.87, 1]]) q(Bl, W2(t0, 0), W2(t1, 0), W2(t1, th), W2(t0, th), C('#dccf9c')); for (const z of [8.6, th - .35]) q(Bl, W2(0, z), W2(1, z), W2(1, z + .3), W2(0, z + .3), C('#dccf9c')); Bw.quad(W2(.32, 9.6), W2(.68, 9.6), W2(.68, 11.9), W2(.32, 11.9), K.uv('vitral'), BL3); if (fo === 0) { q(Bl, W2(.46, 5.4), W2(.54, 5.4), W2(.54, 8.3), W2(.46, 8.3), C('#a8a8a4')); q(Bl, W2(.3, 7), W2(.7, 7), W2(.7, 7.25), W2(.3, 7.25), C('#a8a8a4')); } }
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const k = x * y > 0 ? 1 : -1; Bf.tri(P(ts + x * (r + .25), to + y * (r + .25), th), k > 0 ? P(ts - x * (r + .25), to + y * (r + .25), th) : P(ts + x * (r + .25), to - y * (r + .25), th), P(ts, to, th + 1), [0, 0, 1, 0, .5, .5], C('#e6e2da')); } { const p = pt(ts, to); box(O.parts, p, zb + th + .9, .09, .09, 1.3, [1, 0], M.negro, false); box(O.parts, p, zb + th + 1.65, .7, .09, .09, dirDe(590), M.negro, false); }
    /* senderos del prado: hasta el pórtico y a lo largo del frente */
    banda(Bn, 588, 592, 7.2, 15.2, ZP + .03, 2.4, null); banda(Bn, 577, 600, 14, 15.2, ZP + .02, 2.4, null); banda(Bv, 576.6, 599.8, 11.6, 18.4, ZP, 4, null); banda(Bv, 576.6, 580.6, 18.4, 43, ZP, 4, null);
  }
  /* ── el puente de barandas amarillas de la entrada del conjunto (calle 20) y el café Mithik, negro, tras su reja ── */
  function finales() {
    const s0 = 813.5, s1 = 827; for (const s of [s0 + .4, s1 - .4]) { let pv = null; for (let o = 10; o <= 30; o += 2) { const p = pt(s, -o), z = gz(p[0], p[1]) + .15; cyl(O.parts, p, z - .3, .07, .07, 1.35, M.amar, 6, false); if (pv) for (const u of [.45, .75, 1]) beam(O.parts, [pv[0], pv[1], pv[2] + u], [p[0], p[1], z + u], .07, .07, M.amar, false); pv = [p[0], p[1], z]; } }
    const N1 = C('#232428'), zb = Pz(876) + ZP, P = (s, o, z) => { const p = pt(s, -o); return [p[0], p[1], zb + z]; }, u = [0, 0, 3, 0, 3, 3, 0, 3]; let f = 13.6;
    const B = [[869.5, 873, 13.4, 5.9], [873, 876.6, 14, 5.6], [876.6, 880.2, 13.4, 6], [880.2, 884, 14, 5.7]]; for (const [a, b, o, h] of B) { Bm.quad(P(b, o, -.6), P(a, o, -.6), P(a, o, h - .3), P(b, o, h), u, N1); Bm.quad(P(a, o, -.6), P(a, 22.5, -.6), P(a, 22.5, h - .3), P(a, o, h - .3), u, N1); Bm.quad(P(b, o, -.6), P(b, 22.5, -.6), P(b, 22.5, h), P(b, o, h), u, N1); Bf.quad(P(a, o, h - .3), P(b, o, h), P(b, 22.5, h), P(a, 22.5, h - .3), [0, 0, 2, 0, 2, 5, 0, 5], C('#5a5a5e')); Bm.quad(P(a, 22.5, -.6), P(b, 22.5, -.6), P(b, 22.5, h), P(a, 22.5, h), u, N1); const m = (a + b) / 2; Bw.quad(P(m + 1, o - .03, 3.4), P(m - 1, o - .03, 3.4), P(m - 1, o - .03, 4.7), P(m + 1, o - .03, 4.7), K.uv('n0'), BL3); }
    Bw.quad(P(880, 13.3, .02), P(876.2, 13.3, .02), P(876.2, 13.3, 2.38), P(880, 13.3, 2.38), K.uv('vicom'), BL3); MURO.mad.quad(P(884, 13.2, 2.4), P(872, 13.2, 2.4), P(872, 13.2, 3.1), P(884, 13.2, 3.1), [0, 0, 6, 0, 6, .4, 0, .4], C('#b0854e')); Bf.quad(P(885, 11.8, 2.7), P(870, 11.8, 2.7), P(870, 13.5, 3), P(885, 13.5, 3), [0, 0, 7, 0, 7, 1, 0, 1], C('#4a4a4e'));
    { const w = 2.4; MITHIK(P); void w; } void f;
    for (let s = 866; s < 886; s += 4) { const s2 = Math.min(886, s + 4); if (Math.abs(s - 874) < 1) continue; Bj.quad(p3(s, -9.3, ZA + .3), p3(s2, -9.3, ZA + .3), p3(s2, -9.3, ZA + 1.9), p3(s, -9.3, ZA + 1.9), [0, 0, 4, 0, 4, 1, 0, 1], NEGRO); Bk.quad(p3(s, -9.3, -.2), p3(s2, -9.3, -.2), p3(s2, -9.3, ZA + .32), p3(s, -9.3, ZA + .32), [0, 0, 2, 0, 2, .2, 0, .2], LADRI); }
  }
  function MITHIK(P) { const L = new Lienzo(256, 80); L.add('m', 2.4, .6, 100, d => { d.r(0, 0, 2.4, .6, '#17181a'); d.texto('MITHIK', 1.2, .16, .38, '#e8dcc0', '700', PALO); d.luz(0, 0, 2.4, .6, '#17140e'); }); const m = L.mat(.8); TRK.nightMats.push(m); O.buf(m, false).quad(P(875.6, 13.15, 2.45), P(873.2, 13.15, 2.45), P(873.2, 13.15, 3.05), P(875.6, 13.15, 3.05), L.uv('m')); }
}
const BL3 = [1, 1, 1];
