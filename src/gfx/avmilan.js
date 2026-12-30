/* Avenida de Milán, en Dosquebradas: la diagonal 25F (en OpenStreetMap, alt_name «Avenida Milán») de la avenida Simón Bolívar a la
   transversal 21, y la transversal 21 hasta el frente de Coomnes. Une lo que ya estaba suelto: el centro comercial Único (comercios.js),
   Guaduales de Milán, Reservas de Milán, Terrazas de Milán, la Torre Santa María de Milán (milan.js) y el conjunto Coomnes (coomnes.js).

   De dónde sale cada cosa:
   · el eje: la línea media de las dos calzadas de OpenStreetMap; los sardineles y el perfil, de la cartografía 1:1.000 del IGAC
     (capa Limite_Via, con cota): los escribe tools/avmilan.py en avmilandata.js, cada 5 m;
   · la sección, las portadas y el mobiliario: la vista de calle de la avenida. Del cruce con la Simón Bolívar a la glorieta, una sola
     calzada de concreto con delineadores naranja en el eje y el puente de barandas amarillas sobre la quebrada Cañaveral; de la glorieta
     a la transversal 21, dos calzadas de concreto con separador de pasto, palmas reales, setos y farolas de dos brazos. Guaduales tiene
     franja verde con árboles grandes, bahía y una portada de pilares azul oscuro con viga y caseta; Reservas, bahía de sardinel azul y
     blanco, locales bajo un alero de teja y portada de postes verde azulados con tejadillo; Terrazas, reja negra sobre muro de ladrillo,
     setos y un aviso de piedra; la torre, andén de adoquín rojo con bahía; en la transversal 21, semáforos de ménsula amarilla.
   Aproximado: el relieve del juego queda aquí de 1 a 3 m por encima de las cotas oficiales y con lomos que no existen, así que la avenida
   sigue la pendiente del IGAC (del 0 al 2,6 %) asentada en ese relieve (DELTA); la quebrada se abre 3,3 m bajo el puente a ojo; los anchos
   de andén, bahías y franjas, el número de palmas y farolas y las medidas de las portadas se tantearon en las vistas de calle. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, M as META, gz, gzRaw } from '../world.js';
import { G } from './scene.js';
import { caraSem } from './semaforos.js';
import { TRK } from './trackgfx.js';
import { mergeStatic } from './merge.js';
import { tex } from './landmarks.js';
import { box, cyl, beam } from './victoria.js';
import { Obra, Mascara, rnd } from './bloques.js';
import { arbol } from './arboles.js';
import { aguaLejos } from './rios.js';
import { Lienzo, PALO } from './coomnes.js';
import { AVMILAN as D } from './avmilandata.js';

export const AVM = { ready: false, listo: false, tri: 0, bocas: [] };
const PASO = 5, sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const tabla = (T, s) => { if (s <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (s <= T[i][0]) return lerp(T[i - 1][1], T[i][1], (s - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); return T[T.length - 1][1]; };

/* ───────── los dos ejes: [x, y, sardinel derecho (−), sardinel izquierdo (+), cota] cada 5 m ───────── */
function hazEje(A) {
  const n = A.length, L = (n - 1) * PASO, tg = A.map((p, i) => { const a = A[Math.max(0, i - 1)], b = A[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of A) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  /* punto y tangente en la abscisa s; punto a un desvío o (positivo: a la izquierda del avance); una columna de la tabla */
  const at = s => { const f = clamp(s, 0, L) / PASO, i = Math.min(n - 2, f | 0), t = f - i, a = A[i], b = A[i + 1], tx = lerp(tg[i][0], tg[i + 1][0], t), ty = lerp(tg[i][1], tg[i + 1][1], t), l = Math.hypot(tx, ty) || 1; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), tx / l, ty / l]; };
  const pt = (s, o) => { const q = at(s); return [q[0] - q[3] * o, q[1] + q[2] * o]; };
  const col = (s, k) => { const f = clamp(s, 0, L) / PASO, i = Math.min(n - 2, f | 0); return lerp(A[i][k], A[i + 1][k], f - i); };
  /* abscisa y desvío de (x, y), o null si queda a más de lim del eje (las puntas se alargan 3,5 m) */
  const st = (x, y, lim) => {
    if (x < x0 - lim || x > x1 + lim || y < y0 - lim || y > y1 + lim) return null;
    let bi = 0, bd = 1e18; for (let i = 0; i < n; i += 3) { const dx = x - A[i][0], dy = y - A[i][1], d = dx * dx + dy * dy; if (d < bd) { bd = d; bi = i; } }
    if (bd > (lim + 16) * (lim + 16)) return null;
    let rd = lim * lim, rs = null, ro = 0;
    for (let i = Math.max(0, bi - 4); i < Math.min(n - 1, bi + 4); i++) { const a = A[i], b = A[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], u0 = ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), u = clamp(u0, i === 0 ? -.7 : 0, i === n - 2 ? 1.7 : 1);
      const ex = x - a[0] - dx * u, ey = y - a[1] - dy * u, d2 = ex * ex + ey * ey; if (d2 < rd) { rd = d2; rs = (i + u) * PASO; ro = dx * ey - dy * ex > 0 ? Math.sqrt(d2) : -Math.sqrt(d2); } }
    return rs === null ? null : [rs, ro];
  };
  return { A, n, L, at, pt, st, col };
}
const AV = hazEje(D.eje), TV = hazEje(D.t21);
const S0 = 3.5, S1 = 538, SM0 = 199, SM1 = 503.5, HM = 1.3, SGL = 183.6, SPT = 63.5, HPT = 4.7, DA = 3.6, SJ = 520.5, T0 = 8.6, T1 = 62.4, NUC = 3;
const ZC = .1, ZA = .26, ZM = .3;
/* el perfil: la cota del IGAC más lo que el relieve del juego queda por encima de ella en cada tramo */
const DELTA = [[0, 2.9], [120, 1.6], [200, .8], [300, .8], [400, 1.4], [550, 1.5]];
const Pz = s => AV.col(s, 4) + tabla(DELTA, s), Pt = t => { const a = Pz(SJ) + TV.col(t, 4) - TV.col(0, 4); if (t <= TR0) return a; const p = TV.pt(Math.min(t, TV.L), 0); return lerp(a, gzRaw(p[0], p[1]), sm((t - TR0) / 10)); };
/* la transversal 21 se estrecha al llegar a Coomnes: de los sardineles del IGAC a los 6 m de la calle que sigue (coomnes.js) */
const TR0 = 44, TN0 = 48, TN1 = 56.8, tKW = t => lerp(TV.col(t, 2), -3, sm((t - TN0) / (TN1 - TN0))), tKE = t => lerp(TV.col(t, 3), 3, sm((t - TN0) / (TN1 - TN0)));
const kD = s => AV.col(s, 2), kI = s => AV.col(s, 3), eK = (s, sd) => (sd > 0 ? kI(s) : -kD(s));
AVM.AV = AV; AVM.TV = TV; AVM.Pz = Pz; AVM.Pt = Pt;   /* para las pruebas: TGV.AVM.AV.pt(abscisa, desvío) */

/* ───────── la quebrada Cañaveral junto al puente (su trazo en el mapa): cauce de 3,3 m que se cierra hacia las puntas ───────── */
const QB = [[4756, 5228.5], [4748, 5225], [4683, 5189], [4677, 5189], [4651, 5195]], QD = [0]; for (let i = 1; i < QB.length; i++) QD.push(QD[i - 1] + Math.hypot(QB[i][0] - QB[i - 1][0], QB[i][1] - QB[i - 1][1]));
const LQ = QD[QB.length - 1], HC = 3.3;
function qb(x, y) {
  if (x < 4636 || x > 4772 || y < 5172 || y > 5246) return null; let bd = 1e18, bt = 0;
  for (let i = 0; i < QB.length - 1; i++) { const a = QB[i], b = QB[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], u = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1), ex = x - a[0] - dx * u, ey = y - a[1] - dy * u, d = ex * ex + ey * ey; if (d < bd) { bd = d; bt = QD[i] + (QD[i + 1] - QD[i]) * u; } }
  return [Math.sqrt(bd), bt];
}
const canal = (x, y) => { const q = qb(x, y); if (!q || q[0] > 7) return 0; return HC * sm(q[1] / 22) * sm((LQ - q[1]) / 22) * (1 - sm((q[0] - 1.3) / 5.4)); };
const canalK = (x, y) => { const q = qb(x, y); if (!q || q[0] > 13.5) return 0; return sm(q[1] / 10) * sm((LQ - q[1]) / 10) * (1 - sm((q[0] - 9.5) / 4)); };

/* ───────── el suelo ─────────
   Dos explanadas. La primera (antes que las de Único y Coomnes, que mandan en lo suyo) lleva el terreno al perfil de la avenida hasta 9,5 m
   más allá del sardinel y lo devuelve al relieve en 24 m; además abre el cauce. La segunda (la última) deja la plataforma exacta entre
   andenes y rebaja 30 cm el terreno que se dibuja debajo, para que no asome por la calzada; sobre el cauce, es el tablero del puente. */
function baseA(x, y, z) {
  const q = AV.st(x, y, 46);
  if (q && q[0] > 0 && q[0] < AV.L) { const s = q[0], o = q[1], e = o < 0 ? kD(s) - 9.5 - o : o - kI(s) - 9.5, w = sm(1 - e / 24) * sm(s / 6) * sm((AV.L - s) / 8); if (w > 0) z += (Pz(s) - z) * w; }
  const r = TV.st(x, y, 30);
  if (r && r[0] > 4 && r[0] < TV.L) { const t = r[0], o = r[1], e = o < 0 ? TV.col(t, 2) - 5 - o : o - TV.col(t, 3) - 5, w = sm(1 - e / 12) * sm((t - 4) / 8) * sm((58 - t) / 6); if (w > 0) z += (Pt(t) - z) * w; }
  return z - canal(x, y);
}
function nucleo(x, y) {
  const q = AV.st(x, y, 14);
  if (q && q[0] >= S0 && q[0] <= S1) { const s = q[0], o = q[1]; if (o > kD(s) - NUC && o < kI(s) + NUC) return Pz(s); }
  const r = TV.st(x, y, 12);
  if (r && r[0] > 4 && r[0] <= 54) { const t = r[0], o = r[1]; if (o > tKW(t) - 2.4 && o < tKE(t) + 2.4) return Pt(t); }
  return null;
}
export function padAvMilan() {
  const pad = { x0: 4612, y0: 5012, x1: 5222, y1: 5298, top: baseA, cut: (x, y, z) => baseA(x, y, z) - .8 * canalK(x, y), calles: true };
  (W.pads = W.pads || []).push(pad); AVM.pad = pad;
}
export function padAvMilanFin() {
  if (!AVM.pad) return;
  const pad = { x0: 4650, y0: 5040, x1: 5185, y1: 5265, top: (x, y, z) => { const h = nucleo(x, y); return h === null ? z : h; }, cut: (x, y, z) => { const h = nucleo(x, y); return h === null ? z : Math.min(z, h - .3); }, calles: true };
  W.pads.push(pad); AVM.pad2 = pad;
}

/* ───────── la sección a cada lado, del sardinel hacia fuera: [de, a, receta] ─────────
   bah: bahía (a nivel de calzada; el sardinel va detrás) · and: andén de losetas · roj: andén de adoquín rojo · pas: franja de pasto ·
   jar: jardín hasta la fachada · los: antejardín de concreto */
const REC = { a20: [['and', 2]], a24: [['and', 2.4]], a26: [['and', 2.6]], gv: [['pas', 2.2], ['and', 2.2], ['jar', 2.9]], gb: [['bah', 2.4], ['and', 2.2], ['jar', 2.7]], tr: [['roj', 8.7]], tb: [['bah', 2.4], ['roj', 6.3]],
  fo: [['and', 2.4], ['los', 3.6]], rb: [['bah', 2.6], ['and', 2.6]], te: [['and', 2.4], ['pas', 1]] };
const TRAMO = { 1: [[7, 196, 'a20'], [196, 296, 'a24'], [296, 362, 'gv'], [362, 393, 'gb'], [393, 407, 'gv'], [407, 446, 'gb'], [446, 459, 'a26'], [459, 464, 'tr'], [464, 490, 'tb'], [490, 506.5, 'tr'], [506.5, S1, 'a24']],
  [-1]: [[7, 244, 'a24'], [244, 300, 'fo'], [300, 358, 'a24'], [358, 432, 'rb'], [432, 506.5, 'te'], [506.5, S1, 'a24']] };
const receta = (s, sd) => { for (const t of TRAMO[sd]) if (s >= t[0] && s < t[1]) return REC[t[2]]; return null; };
const ancho = R => R.reduce((a, r) => a + r[1], 0);
const boca = (s, sd) => { for (const b of AVM.bocas) if (b.sd === sd && Math.abs(s - b.s) < b.hb) return b; return null; };
const dBoca = (s, sd) => { let d = 1e9; for (const b of AVM.bocas) if (b.sd === sd) d = Math.min(d, Math.abs(s - b.s) - b.hb); return d; };
const hMed = s => (s <= SM0 || s >= SM1 ? 0 : HM * Math.sqrt(clamp(Math.min(s - SM0, SM1 - s) / 2.6, 0, 1)));   /* medio ancho del separador, con sus puntas redondas */

/* ───────── antes de levantar la ciudad: sus vías fuera de city.js, las bocacalles y lo genérico que sobra ───────── */
export function prepAvMilan() {
  if (!AVM.pad2 || !W.roads || !W.cellPT || !W.ways) return;
  const enCalz = (x, y, m) => { const q = AV.st(x, y, 12 + m); if (q && q[0] > -3.4 && q[0] <= S1 + 1 && q[1] > kD(q[0]) - m && q[1] < kI(q[0]) + m) return 1; const r = TV.st(x, y, 9 + m); return r && r[0] > 0 && r[0] < 63.5 && r[1] > tKW(r[0]) - m && r[1] < tKE(r[0]) + m ? 2 : 0; };
  const mias = new Set(), otras = new Set(), gancho = (Q, k, f) => { const prev = Q[k]; Q[k] = (x, y) => (prev && prev(x, y)) || f(x, y); }, enCorr = (x, y) => !!enCalz(x, y, 3.4);
  /* lo que pavimenta este módulo: la calzada y, a cada lado, el ancho de su sección (ahí las bocacalles son suyas) */
  const enPav = (x, y) => { const q = AV.st(x, y, 24); if (q && q[0] > -3.4 && q[0] <= S1 + 1) { const sd = q[1] > 0 ? 1 : -1, rec = receta(q[0], sd), w = rec ? ancho(rec) + .3 : 0; if (q[1] > kD(q[0]) - (sd < 0 ? w : 0) && q[1] < kI(q[0]) + (sd > 0 ? w : 0)) return true; } const r = TV.st(x, y, 12); return !!r && r[0] > 0 && r[0] < T1 && r[1] > tKW(r[0]) - 2.2 && r[1] < tKE(r[0]) + 2.2; };
  for (const Q of W.ways) { const n = Q.length / 2; if (n < 2 || Q.rio) continue;
    if (Q.cls === 3 || Q.cls === 4) { for (let k = 0; k < n; k++) if (Math.hypot(Q[k * 2] - 4683, Q[k * 2 + 1] - 5189) < 4) { Q.park = 1; AVM.rio = Q; } continue; }   /* la quebrada: su agua la tiende este módulo por el cauce */
    let den = 0, toca = 0, lejos = 0; for (let k = 0; k < n; k++) { const x = Q[k * 2], y = Q[k * 2 + 1]; if (enCalz(x, y, .8)) den++; if (enCalz(x, y, 3.4)) toca++; const q = AV.st(x, y, 12), r = TV.st(x, y, 9); if ((q && q[0] > 6) || (r && r[0] > 14)) lejos = 1; }
    if (!toca) continue;
    if (den === n && lejos && Q.cls <= 2) { Q.park = 1; mias.add(Q); if (Q.lift) Q.lift.fill(0); for (const k of ['sinAnden', 'sinPoste', 'sinFarola']) gancho(Q, k, () => true); continue; }   /* ni farolas ni carros genéricos: los pone este módulo */
    otras.add(Q); gancho(Q, 'sinAnden', enCorr); gancho(Q, 'sinPoste', enCorr); gancho(Q, 'sinFarola', enCorr); gancho(Q, 'sinCalzada', enPav); { const pv = Q.sinAndenSeg; Q.sinAndenSeg = (a, b, c, d) => !!(pv && pv(a, b, c, d)) || enCorr(a, b) || enCorr(c, d); }
    if (Q.lift) for (let k = 0; k < n; k++) if (enCalz(Q[k * 2], Q[k * 2 + 1], 14)) Q.lift[k] = 0;   /* la rampa del puente genérico: aquí la avenida va a nivel */
  }
  if (mias.size < 8) return;
  if (W.junc) for (const J of W.junc) { const q = AV.st(J.x, J.y, 12), r = TV.st(J.x, J.y, 9); if ((q && q[0] > 5 && q[0] < S1 && q[1] > kD(q[0]) - 3.4 && q[1] < kI(q[0]) + 3.4) || (r && r[0] > 4 && r[0] < 60 && Math.abs(r[1]) < 6)) { J.sinAnden = true; J.plano = true; J.lift = -10; } }   /* su disco de asfalto, enterrado: la calzada la tiende este módulo */
  { const prev = W.sinSenal; W.sinSenal = (x, y) => (prev && prev(x, y)) || !!enCalz(x, y, 6); }
  /* las bocacalles: cada calle o entrada que llega a la calzada abre el andén del costado por donde sale */
  const B = [];
  for (const Q of otras) { if (!(Q.cls <= 2 || Q.cls === 6)) continue; const n = Q.length / 2;
    for (const [k, dk] of [[0, 1], [n - 1, -1]]) { const x = Q[k * 2], y = Q[k * 2 + 1], q = AV.st(x, y, 12); if (!q || q[0] < 9 || q[0] > S1 - 3 || q[1] < kD(q[0]) - 1.2 || q[1] > kI(q[0]) + 1.2) continue;
      let j = k, px = x, py = y, sal = null, len = 0, fin = false;
      while (!sal && !fin && j + dk >= 0 && j + dk < n && len < 40) { const nx = Q[(j + dk) * 2], ny = Q[(j + dk) * 2 + 1], l = Math.hypot(nx - px, ny - py), m = Math.max(1, Math.ceil(l)); for (let i = 1; i <= m; i++) { const u = AV.st(lerp(px, nx, i / m), lerp(py, ny, i / m), 16); if (!u) { fin = true; break; } if (u[1] < kD(u[0]) - .3 || u[1] > kI(u[0]) + .3) { sal = u; break; } } len += l; px = nx; py = ny; j += dk; }
      if (sal && sal[0] > 9 && sal[0] < S1 - 3) B.push({ s: sal[0], sd: sal[1] > 0 ? 1 : -1, hb: clamp(Q.hw + .7, 2.3, 4.4), cls: Q.cls }); } }
  /* las portadas de los conjuntos y la transversal 21 hacia Coomnes, que es de este módulo */
  const en = (x, y, d) => (AV.st(x, y, 30) || [d])[0];
  AVM.SG = en(5024.1, 5133.8, 399); AVM.SR = en(5047, 5122.4, 421.5); AVM.ST = en(5120.5, 5103, 498); AVM.SB = en(4930, 5132, 303);
  for (const [s, sd, hb] of [[AVM.SG, 1, 3.7], [AVM.SR, -1, 3.4], [AVM.ST, -1, 3], [AVM.SB, -1, 3.2], [SJ - 2, -1, 5.9]]) { const v = B.find(b => b.sd === sd && Math.abs(b.s - s) < hb + 3); if (v) { v.s = s; v.hb = Math.max(v.hb, hb); v.fija = 1; } else B.push({ s, sd, hb, cls: 6, fija: 1 }); }
  B.sort((a, b) => a.sd - b.sd || a.s - b.s); const R = [];
  for (const m of B) { const u = R[R.length - 1]; if (u && u.sd === m.sd && m.s - m.hb < u.s + u.hb + 1.2) { const a = Math.min(u.s - u.hb, m.s - m.hb), b = Math.max(u.s + u.hb, m.s + m.hb); u.s = (a + b) / 2; u.hb = (b - a) / 2; u.cls = Math.min(u.cls, m.cls); } else R.push(m); }
  AVM.bocas = R; AVM.vias = mias.size;
  /* los árboles del mapa que caen en la calzada y los andenes: el separador y las franjas se siembran al levantar */
  { const m = new Mascara(4640, 5030, 5190, 5270, 2), ln = [], lt = []; for (let s = S0; s <= S1; s += 5) ln.push(AV.pt(s, (kD(s) + kI(s)) / 2)); m.linea(ln, 12.5); for (let t = 6; t <= 62; t += 4) lt.push(TV.pt(t, (TV.col(t, 2) + TV.col(t, 3)) / 2)); m.linea(lt, 8); m.aplica(); }
  if (META.labels) { const L = META.labels, pon = (n, x, y) => { if (!L.some(l => l[0] === n)) L.push([n, x, y, 2]); }; pon('Avenida de Milán', 4905, 5150); pon('Guaduales de Milán', 5000, 5205); pon('Terrazas de Milán', 5094, 5078); }
  siembra(); AVM.listo = true;
}

/* ───────── lo que se siembra: separador, franja de Guaduales, cerca de Terrazas y orillas de la quebrada ───────── */
function siembra() {
  const R = rnd(4177), T = [];
  const planta = (x, y, h, esp, z) => { x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; const ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0), key = Math.round(x * 2) + '_' + Math.round(y * 2); W.forceTree = W.forceTree || new Map(); if (!W.forceTree.has(key)) (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); W.forceTree.set(key, { sp: 0, h, m3: 1 }); arbol(x, y, h, esp, z === undefined ? null : { z }); T.push([x, y]); };
  /* separador: una farola de dos brazos cada 30 m y, entre dos, un árbol (hasta Guaduales) o una palma real (de ahí a la transversal 21) */
  AVM.farolas = []; AVM.setos = [];
  for (let s = 214; s < SM1 - 6; s += 30) { AVM.farolas.push(s); const u = s + 15; if (u > SM1 - 7) break; const p = AV.pt(u, 0), z = Pz(u) + ZM - .05; if (u < 345) planta(p[0], p[1], 5.5 + R() * 1.5, R() < .5 ? 'guayacan' : 'mango', z); else planta(p[0], p[1], 9 + R() * 2.5, 'real', z); if (u > 350) for (const g of [-7.5, 7.5]) AVM.setos.push(u + g); }
  /* Guaduales: palmas en la franja junto al sardinel y árboles grandes en el jardín, delante de los bloques */
  for (let s = 303; s < 360; s += 12) { const p = AV.pt(s, kI(s) + 1.2); planta(p[0], p[1], 7.5 + R() * 2, 'real', Pz(s) + ZA - .08); }
  for (let s = 305; s < 444; s += 13) { if (Math.abs(s - AVM.SG) < 8) continue; const p = AV.pt(s, kI(s) + 5.9); planta(p[0], p[1], 8.5 + R() * 2.5, R() < .55 ? 'saman' : 'mango', Pz(s) + ZA - .08); }
  /* Terrazas: palmas tras la reja, sobre la avenida y sobre la transversal 21 */
  for (let s = 441; s < 492; s += 12.5) { const p = AV.pt(s, kD(s) - 5.2); planta(p[0], p[1], 6.5 + R() * 1.5, 'real'); }
  for (let t = 15; t < 58; t += 11) { const p = TV.pt(t, TV.col(t, 2) - 3.9); planta(p[0], p[1], 6.5 + R() * 1.5, 'real'); }
  /* la quebrada: monte en las dos orillas, fuera de la calzada y sin caer sobre las casas de la ribera */
  const enCasa = (x, y) => { for (let b = 0; b < W.nb; b++) if (!(W.bHide && W.bHide[b]) && Math.abs(W.bCx[b] - x) < 8 && Math.abs(W.bCy[b] - y) < 8) return true; return false; };
  for (let k = 0; k < 16; k++) { const t = 6 + (LQ - 12) * (k + R() * .6) / 16; let i = 1; while (i < QB.length - 1 && QD[i] < t) i++; const a = QB[i - 1], b = QB[i], l = QD[i] - QD[i - 1], u = (t - QD[i - 1]) / l, d = (k & 1 ? 1 : -1) * (4.5 + R() * 3), x = lerp(a[0], b[0], u) - (b[1] - a[1]) / l * d, y = lerp(a[1], b[1], u) + (b[0] - a[0]) / l * d, q = AV.st(x, y, 30);
    if (q && q[1] > kD(q[0]) - 5 && q[1] < kI(q[0]) + 5) continue; if (enCasa(x, y)) continue; planta(x, y, 6 + R() * 4, R() < .4 ? 'ficus' : R() < .6 ? 'saman' : 'mango'); }
  AVM.arboles = T.length;
}

/* ───────── materiales y calcas ───────── */
function materiales() {
  const R = rnd(2521), M = {}, DS = THREE.DoubleSide;
  const std = (o, f) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .93, metalness: 0, side: DS }, f ? { polygonOffset: true, polygonOffsetFactor: -f, polygonOffsetUnits: -2 * f } : {}, o));
  const ruido = (c, w, h, n, cols, a) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect(R() * w, R() * h, 1 + R() * (a || 4), 1 + R() * (a || 4)); } };
  /* concreto de la calzada: una vuelta son 8 m, con las juntas de las losas (4 m), alguna losa repuesta y fisuras */
  M.cal = std({ vertexColors: true, map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#aaa79d'; c.fillRect(0, 0, w, h); for (let k = 0; k < 5; k++) { c.fillStyle = 'rgba(' + (R() < .5 ? '70,70,66' : '208,205,194') + ',.13)'; c.fillRect(((R() * 2) | 0) * w / 2, ((R() * 2) | 0) * h / 2, w / 2, h / 2); } ruido(c, w, h, 16000, ['rgba(60,60,55,.1)', 'rgba(240,240,228,.1)', 'rgba(90,80,60,.06)'], 3);
    c.fillStyle = 'rgba(40,40,38,.5)'; for (const v of [0, .5]) { c.fillRect(v * w, 0, 3, h); c.fillRect(0, v * h, w, 3); } c.strokeStyle = 'rgba(30,30,30,.28)'; c.lineWidth = 1.2; for (let k = 0; k < 4; k++) { c.beginPath(); let x = R() * w, y = R() * h; c.moveTo(x, y); for (let i = 0; i < 5; i++) { x += (R() - .5) * 60; y += (R() - .5) * 60; c.lineTo(x, y); } c.stroke(); } })) }, 1.4);
  M.asf = std({ vertexColors: true, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#4a4a4c'; c.fillRect(0, 0, w, h); ruido(c, w, h, 7000, ['rgba(20,20,22,.2)', 'rgba(165,165,165,.09)'], 3); for (let k = 0; k < 4; k++) { c.fillStyle = 'rgba(22,22,24,.1)'; c.fillRect(R() * w, R() * h, 20 + R() * 60, 30 + R() * 90); } })) }, 1.4);
  /* andén de losetas grises (2 m por vuelta), adoquín rojo del frente de la torre (1,6 m) y pasto (4 m) */
  M.and = std({ vertexColors: true, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#b9b6ac'; c.fillRect(0, 0, w, h); ruido(c, w, h, 4500, ['rgba(60,60,55,.1)', 'rgba(250,250,240,.1)']); c.fillStyle = 'rgba(0,0,0,.2)'; for (let k = 0; k < 5; k++) { c.fillRect(0, k * h / 5, w, 2); c.fillRect(k * w / 5, 0, 2, h); } })) }, 1.4);
  M.roj = std({ vertexColors: true, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#6a4636'; c.fillRect(0, 0, w, h); const K = ['#a8604a', '#9c5642', '#b26a52', '#93503d', '#a9654c', '#b87458']; for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { c.fillStyle = K[(R() * K.length) | 0]; c.fillRect((i + (j & 1) * .5) * (w / 8) + .7, j * (h / 16) + .7, w / 8 - 1.4, h / 16 - 1.4); } ruido(c, w, h, 1200, ['rgba(30,20,16,.14)', 'rgba(230,210,190,.08)']); })) }, 1.4);
  M.pas = std({ vertexColors: true, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#5d8f45'; c.fillRect(0, 0, w, h); ruido(c, w, h, 7000, ['rgba(30,70,25,.22)', 'rgba(165,195,95,.16)', 'rgba(110,90,50,.1)']); })) }, 1.4);
  M.orilla = std({ vertexColors: true, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#679c4e'; c.fillRect(0, 0, w, h); ruido(c, w, h, 8000, ['rgba(30,60,25,.2)', 'rgba(150,170,90,.14)', 'rgba(110,90,60,.12)'], 6); })) }, 1);
  M.con = std({ vertexColors: true, map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#d9d7cf'; c.fillRect(0, 0, w, h); ruido(c, w, h, 1400, ['rgba(60,60,55,.1)', 'rgba(250,250,240,.1)']); })) }, 1.4);
  M.pint = std({ vertexColors: true, roughness: .78, map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#f4f4f0'; c.fillRect(0, 0, w, h); ruido(c, w, h, 900, ['rgba(60,60,60,.16)', 'rgba(255,255,255,.2)'], 5); })) }, 3.2);
  /* ladrillo a la vista (1 m por vuelta), teja de barro (2 m) y reja de barrotes (1 m, recortada) */
  M.lad = std({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#7a5a48'; c.fillRect(0, 0, w, h); const K = ['#a8553c', '#9c4e37', '#b25f44', '#974a33']; for (let j = 0; j < 12; j++) for (let i = -1; i < 4; i++) { c.fillStyle = K[(R() * K.length) | 0]; c.fillRect((i + (j & 1) * .5) * (w / 4) + .8, j * (h / 12) + .8, w / 4 - 1.6, h / 12 - 1.6); } })) });
  M.teja = std({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#a2523a'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(x, 0, 3, h); c.fillStyle = 'rgba(255,200,170,.14)'; c.fillRect(x + 7, 0, 4, h); } for (let y = 0; y < h; y += 32) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, y, w, 2); } })) });
  M.reja = std({ vertexColors: true, roughness: .6, alphaTest: .5, map: rep(tex(64, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#fff'; for (let x = 2; x < w; x += 8) c.fillRect(x, 0, 2.4, h); c.fillRect(0, 6, w, 5); c.fillRect(0, h - 12, w, 5); })) }); M.reja.map.wrapT = THREE.ClampToEdgeWrapping;
  const liso = (col, o) => new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: .8, metalness: 0 }, o || {}));
  M.galv = liso(0x8e9396, { roughness: .5, metalness: .55 }); M.negro = liso(0x1d1f21, { roughness: .55, metalness: .2 }); M.amar = liso(0xe7b716, { roughness: .6 }); M.azul = liso(0x22335f); M.teal = liso(0x2c8a93); M.seto = liso(0x6f8f2c, { roughness: .95 });
  M.naranja = liso(0xf0661a, { roughness: .6 }); M.piedra = liso(0x8f8c84); M.vid = liso(0x33434c, { roughness: .2, metalness: .3 }); M.crema = liso(0xefe6cf); M.toldo = [0xb5332d, 0x2f6b4f, 0xe3a428, 0x2a4f8a, 0xe9e6dc].map(c => liso(c));
  return M;
}
function calcas() {
  const A = new Lienzo(1024, 512), disco = (d, k, x, y, r, col) => { k.fillStyle = col; k.beginPath(); k.arc(d.X(x), d.Y(y), r * d.sx, 0, 6.2832); k.fill(); };
  A.add('guaduales', 8.4, .7, 100, d => { d.rr(0, 0, 8.4, .7, '#22335f'); d.texto('GUADUALES DE MILÁN', 4.2, .17, .44, '#f2f2ee', '700', PALO); });
  A.add('reservas', 4.2, 1.2, 110, d => { d.rr(0, 0, 4.2, 1.2, '#f1f0ea'); d.r(0, 0, 4.2, .09, '#2c8a93'); d.texto('RESERVAS DE MILÁN', 2.1, .62, .36, '#1f6f77', '700', PALO); d.texto('DG 25 F No. 19 82', 2.1, .26, .2, '#4b4f52', '600', PALO); });
  A.add('terrazas', 3.2, 1.1, 120, d => { d.rr(0, 0, 3.2, 1.1, '#8f8c84'); for (let k = 0; k < 60; k++) d.r((k * .617) % 3.2, (k * .371) % 1.1, .22, .1, k & 1 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.08)'); d.texto('CONJUNTO RESIDENCIAL', 1.6, .74, .17, '#26241f', '600', PALO); d.texto('TERRAZAS DE MILÁN', 1.6, .3, .29, '#26241f', '700', PALO); });
  A.add('barbara', 5.6, .7, 100, d => { d.rr(0, 0, 5.6, .7, '#9a553c'); d.texto('SANTA BÁRBARA', 2.8, .17, .42, '#f3efe6', '700', PALO); });
  A.add('semaforo', .32, .98, 160, d => { d.rr(0, 0, .32, .98, '#141516'); for (const [y, col, luz] of [[.8, '#ff3b2a', '#ff2a18'], [.49, '#4a3a0c', '#000'], [.18, '#0f3a1a', '#000']]) { disco(d, d.c, .16, y, .105, col); disco(d, d.e, .16, y, .105, luz); } });
  return A;
}

/* ───────── la obra ───────── */
export function buildAvMilan() {
  if (!AVM.listo || AVM.ready) return;
  const O = new Obra('avmilan'), R = rnd(733), M = materiales(), A = calcas(), cal = A.mat(1); TRK.nightMats = (TRK.nightMats || []).concat([cal]);
  const Bc = O.buf(M.cal, false, 2), Ba = O.buf(M.asf, false, 2), Bn = O.buf(M.and, false, 2), Br = O.buf(M.roj, false, 2), Bv = O.buf(M.pas, false, 2), Bk = O.buf(M.con, false, 2), Bp = O.buf(M.pint, false, 3), Bs = O.buf(cal, false, 0), Bj = O.buf(M.reja, true, 0), Bt = O.buf(M.teja, true, 0), Bo = O.buf(M.orilla, false, 2);
  const GRIS = C('#cfcdc5'), AMA = C('#e3b21c'), AZU = C('#2c63b8'), BLA = C('#ecece6'), LOSA = C('#c9c6bb'), BAH = C('#e2dfd4'), NEGRO = C('#17181a'), LODO = C('#8d8f6c'), MONTE = C('#b4c4ac'), MONTE2 = C('#dbe3d6');
  const LUCES = [];
  /* cintas sobre un eje E con su perfil zf: banda entre dos desvíos, cara vertical a lo largo, testa de través y pintura */
  const cinta = (E, zf, zr) => {
    const p3 = (s, o, dz) => { const p = E.pt(s, o); return [p[0], p[1], zf(s, o, p) + (typeof dz === 'function' ? dz(s) : dz)]; };
    const banda = (Bf, s0, s1, a, b, dz, t, col, a1, b1) => { if (a1 === undefined) a1 = a; if (b1 === undefined) b1 = b; Bf.quad(p3(s0, a, dz), p3(s1, a1, dz), p3(s1, b1, dz), p3(s0, b, dz), [a / t, s0 / t, a1 / t, s1 / t, b1 / t, s1 / t, b / t, s0 / t], col); };
    const cara = (Bf, s0, s1, o, zA, zB, col, o1) => { if (o1 === undefined) o1 = o; Bf.quad(p3(s0, o, zA), p3(s1, o1, zA), p3(s1, o1, zB), p3(s0, o, zB), [s0 / 3, 0, s1 / 3, 0, s1 / 3, .1, s0 / 3, .1], col); };
    const testa = (Bf, s, a, b, zA, zB, col) => { if (Math.abs(b - a) < .05) return; const l = Math.abs(b - a) / 3; Bf.quad(p3(s, a, zA), p3(s, b, zA), p3(s, b, zB), p3(s, a, zB), [0, 0, l, 0, l, .1, 0, .1], col); };
    const pinta = (s0, s1, o0, o1, col, dz) => { const n = Math.max(1, Math.ceil((s1 - s0) / 2.5)); for (let i = 0; i < n; i++) banda(Bp, lerp(s0, s1, i / n), lerp(s0, s1, (i + 1) / n), Math.min(o0, o1), Math.max(o0, o1), zr ? s => zr(s) + (dz || .014) : ZC + (dz || .014), 2, col); };
    return { p3, banda, cara, testa, pinta };
  };
  /* piezas sueltas: rótulo vertical que mira hacia nr, reja entre dos puntos, muro por tramos */
  const rotulo = (k, c, nr, w, h, z0) => { const dx = -nr[1], dy = nr[0], a = [c[0] - dx * w / 2, c[1] - dy * w / 2], b = [c[0] + dx * w / 2, c[1] + dy * w / 2]; Bs.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z0 + h], [a[0], a[1], z0 + h], A.uv(k)); };
  const reja = (a, b, za, zb, h, col) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); Bj.quad([a[0], a[1], za], [b[0], b[1], zb], [b[0], b[1], zb + h], [a[0], a[1], za + h], [0, 0, l, 0, l, 1, 0, 1], col || NEGRO); };
  const muro = (a, b, z, h, g, mat) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l > .05) box(O.parts, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], z, l, g, h, [dx / l, dy / l], mat); };

  /* ── 1. la avenida: calzada, separador, sardineles y lo que hay hasta las fachadas ── */
  /* los dos extremos van en asfalto, como los cruces a los que llegan, y 3 cm más altos: tapan el disco y la corona de andén que el
     cruce genérico tiende ahí, y el concreto arranca en una junta recta */
  const SA0 = 12, SA1 = 532.9, enAsf = s => s < SA0 || s > SA1, zR = s => ZC + (enAsf(s) ? .03 : 0), ASF = C('#c9c9cc');
  const V = cinta(AV, Pz, zR), { banda, cara, testa, pinta } = V;
  let SS = []; for (let s = S0; s < S1; s += 2.5) SS.push(s); SS.push(S1);
  for (const sd of [1, -1]) for (const t of TRAMO[sd]) SS.push(t[0], t[1]);
  for (const b of AVM.bocas) SS.push(b.s - b.hb, b.s + b.hb);
  for (let s = 358; s <= 432; s += 1.25) SS.push(s);
  SS.push(SA0, SA1, SM0, SM0 + .4, SM0 + 1.2, SM0 + 2.6, SM1, SM1 - .4, SM1 - 1.2, SM1 - 2.6, SPT - HPT, SPT + HPT);
  SS = SS.filter(s => s >= S0 && s <= S1).sort((a, b) => a - b); { const T = [SS[0]]; for (const s of SS) if (s - T[T.length - 1] > .05) T.push(s); SS = T; }
  const ant = { 1: 0, [-1]: 0 };
  for (let j = 0; j < SS.length - 1; j++) {
    const s0 = SS[j], s1 = SS[j + 1], sc = (s0 + s1) / 2, h0 = hMed(s0), h1 = hMed(s1);
    if (h0 <= 0 && h1 <= 0) { if (enAsf(sc)) banda(Ba, s0, s1, kD(s0), kI(s0), ZC + .03, 12, ASF, kD(s1), kI(s1)); else banda(Bc, s0, s1, kD(s0), kI(s0), ZC, 8, null, kD(s1), kI(s1)); }
    else { const g0 = Math.max(0, h0 - .16), g1 = Math.max(0, h1 - .16); banda(Bc, s0, s1, kD(s0), -h0, ZC, 8, null, kD(s1), -h1); banda(Bc, s0, s1, h0, kI(s0), ZC, 8, null, h1, kI(s1));
      for (const g of [-1, 1]) { cara(Bk, s0, s1, g * h0, ZC - .02, ZM, GRIS, g * h1); banda(Bk, s0, s1, g * g0, g * h0, ZM, 3, GRIS, g * g1, g * h1); } banda(Bv, s0, s1, -g0, g0, ZM - .02, 4, null, -g1, g1); }
    for (const sd of [1, -1]) {
      const e0 = eK(s0, sd), e1 = eK(s1, sd), rec = receta(sc, sd), bc = rec && boca(sc, sd), wT = rec ? ancho(rec) : 0, cur = rec && !bc ? wT : 0;
      if (cur !== ant[sd]) { const w = Math.max(cur, ant[sd]); testa(Bk, s0, sd * e0, sd * (e0 + w), -.3, ZA, dBoca(s0, sd) < .2 ? AMA : GRIS); ant[sd] = cur; }
      if (!rec) continue;
      if (bc) { banda(bc.cls === 6 ? Bc : Ba, s0, s1, sd * e0, sd * (e0 + wT + .3), ZC, bc.cls === 6 ? 8 : 12, bc.cls === 6 ? BAH : ASF, sd * e1, sd * (e1 + wT + .3)); continue; }
      let x = 0, sard = false; const esq = dBoca(sc, sd) < 3.2;
      for (const [tp, w] of rec) {
        if (tp === 'bah') { banda(Bc, s0, s1, sd * (e0 + x), sd * (e0 + x + w), ZC, 8, BAH, sd * (e1 + x), sd * (e1 + x + w)); x += w; continue; }
        let a = x;
        if (!sard) { const col = rec === REC.rb ? (Math.floor(sc / 1.25) & 1 ? AZU : BLA) : esq ? AMA : GRIS; cara(Bk, s0, s1, sd * (e0 + x), ZC - .02, ZA, col, sd * (e1 + x)); banda(Bk, s0, s1, sd * (e0 + x), sd * (e0 + x + .16), ZA, 3, col, sd * (e1 + x), sd * (e1 + x + .16)); sard = true; a = x + .16; }
        const Bf = tp === 'and' ? Bn : tp === 'roj' ? Br : tp === 'los' ? Bk : Bv, t = tp === 'and' ? 2 : tp === 'roj' ? 1.6 : tp === 'los' ? 3 : 4, dz = tp === 'pas' || tp === 'jar' ? ZA - .03 : ZA;
        banda(Bf, s0, s1, sd * (e0 + a), sd * (e0 + x + w), dz, t, tp === 'los' ? LOSA : null, sd * (e1 + a), sd * (e1 + x + w)); x += w;
      }
      let hondo = -.3; if (Math.abs(sc - SPT) < 26) { const pa = AV.pt(s0, sd * (e0 + wT)), pb = AV.pt(s1, sd * (e1 + wT)), pm = [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2], d = qb(pm[0], pm[1]); hondo = d && d[0] < DA - .2 ? -.92 : -Math.max(.3, Math.max(canal(pa[0], pa[1]), canal(pb[0], pb[1]), canal(pm[0], pm[1])) + .5); }
      cara(Bk, s0, s1, sd * (e0 + wT), hondo, ZA, GRIS, sd * (e1 + wT));   /* borde libre: no queda al aire (junto al puente baja lo que baje el cauce; sobre el vano, solo el canto del tablero) */
    }
  }
  /* pintura: doble amarilla y trazos de carril hasta la glorieta; después, borde amarillo junto al separador y trazos de carril */
  const CEBRA = [[108, 112], [169.5, 173.5], [193.5, 197.5], [505.5, 509.5], [527, 531]], enCebra = (s, m) => CEBRA.some(z => s > z[0] - m && s < z[1] + m);
  for (let j = 0; j < SS.length - 1; j++) { const s0 = SS[j], s1 = SS[j + 1], sc = (s0 + s1) / 2; if (enCebra(sc, .6) || sc < SA0 || sc > 526) continue;
    if (sc < SGL - 12) { pinta(s0, s1, -.24, -.12, AMA); pinta(s0, s1, .12, .24, AMA); } else if (sc > SM0 + 3 && sc < SM1 - 3) for (const g of [-1, 1]) pinta(s0, s1, g * (HM + .28), g * (HM + .4), AMA); }
  for (let s = 12; s < 502; s += 9) { if (enCebra(s + 1.5, 3) || Math.abs(s + 1.5 - SGL) < 12) continue; if (s < SGL) for (const o of [kD(s) / 2, kI(s) / 2]) pinta(s, s + 3, o - .06, o + .06, BLA); else if (s > SM0 + 4) { pinta(s, s + 3, (HM + kI(s)) / 2 - .06, (HM + kI(s)) / 2 + .06, BLA); pinta(s, s + 3, -HM - 3.46, -HM - 3.34, BLA); } }
  for (const z of CEBRA) { const sc = (z[0] + z[1]) / 2, h = hMed(sc); for (let o = kD(sc) + .35; o < kI(sc) - .8; o += 1) if (Math.abs(o + .25) > h + .3) pinta(z[0], z[1], o, o + .5, BLA); }
  pinta(503.6, 504, kD(504) + .3, -HM - .2, BLA); pinta(532.3, 532.7, .3, kI(532.5) - .3, BLA);   /* líneas de pare de los semáforos */

  /* ── 2. glorieta del cruce con la carrera 19: isleta de sardinel amarillo, y los delineadores naranja del eje hasta ella ── */
  { const c = AV.pt(SGL, 0), z = Pz(SGL) + ZC; cyl(O.parts, c, z - .05, 2.3, 2.3, .27, M.amar, 24, false); cyl(O.parts, c, z + .22, 2.05, 2.05, .05, M.seto, 24, false); cyl(O.parts, c, z + .2, .05, .05, 2.2, M.galv, 6, false); box(O.parts, c, z + 1.7, .04, .7, .7, [.7071, .7071], M.azul, false); }
  for (let s = 16; s < SGL - 12; s += 4) { if (enCebra(s, 2.5)) continue; const p = AV.pt(s, 0), z = Pz(s) + ZC; cyl(O.parts, p, z, .06, .05, .75, M.naranja, 6, false); cyl(O.parts, p, z + .48, .062, .062, .1, O.M.blanco, 6, false); }

  /* ── 3. el puente sobre la quebrada Cañaveral: losa, estribos y barandas amarillas de tubo; el cauce con su malla fina y el agua ── */
  /* la quebrada cruza en esviaje (unos 59° con la avenida): los estribos van paralelos a ella, a DA metros de su eje, y sobresalen
     1,6 m de cada borde a modo de aletas; el tablero cubre todo el vano y las barandas acompañan al cauce en cada costado */
  { const zp = Pz(SPT), oS = kD(SPT) - 2.4, oN = kI(SPT) + 2, wd = oN - oS, a = QB[1], b = QB[2], l = QD[2] - QD[1], ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
    const corte = (g, oT) => { let pv = null; for (let u = 0; u <= l; u += .25) { const p = [a[0] + ux * u - uy * g * DA, a[1] + uy * u + ux * g * DA], st = AV.st(p[0], p[1], 40); if (!st) continue; const v = st[1] - oT; if (pv !== null && (pv > 0) !== (v > 0)) return [p, st[0]]; pv = v; } return null; };
    let sA = SPT, sB = SPT; for (const g of [-1, 1]) { const n = corte(g, oN + 1.6), s = corte(g, oS - 1.6); if (!n || !s) continue; muro(n[0], s[0], zp - 4.6, 4, .8, O.M.hormigon); sA = Math.min(sA, n[1], s[1]); sB = Math.max(sB, n[1], s[1]); }
    const sc = (sA + sB) / 2, q = AV.at(sc); box(O.parts, AV.pt(sc, (oS + oN) / 2), zp - .9, sB - sA + 1.4, wd + .5, .62, [q[2], q[3]], O.M.hormigon);   /* bajo la calzada, que ahí va en pendiente: no asoma por ella */ AVM.puente = [sA, sB];
    for (const o of [oS + .12, oN - .12]) { const c = corte(0, o), s0 = c ? c[1] : SPT; let pa = null; for (let s = s0 - 7.2; s <= s0 + 7.21; s += 1.8) { const p = AV.pt(s, o), z = Pz(s) + ZA; cyl(O.parts, p, z, .05, .05, 1.1, M.amar, 6, false); if (pa) for (const u of [.55, 1.08]) beam(O.parts, [pa[0], pa[1], pa[2] + u], [p[0], p[1], z + u], .07, .07, M.amar, false); pa = [p[0], p[1], z]; } } }
  const zCauce = (x, y) => (nucleo(x, y) !== null ? baseA(x, y, gzRaw(x, y)) : gz(x, y));
  { const N = Math.round(LQ / 3), DD = [-13.5, -10, -6.7, -4.2, -1.6, 1.6, 4.2, 6.7, 10, 13.5], qa = t => { let i = 1; while (i < QB.length - 1 && QD[i] < t) i++; const a = QB[i - 1], b = QB[i], l = QD[i] - QD[i - 1], u = (t - QD[i - 1]) / l; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), (b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    let fa = null; for (let k = 0; k <= N; k++) { const t = LQ * k / N, q = qa(t), fila = DD.map(d => { const x = q[0] - q[3] * d, y = q[1] + q[2] * d; return [x, y, zCauce(x, y) + (nucleo(x, y) !== null ? -.06 : .04)]; });   /* bajo la calzada y los andenes, 6 cm por debajo de la rasante */
      if (fa) for (let i = 0; i < DD.length - 1; i++) Bo.quad(fa[i], fa[i + 1], fila[i + 1], fila[i], [DD[i] / 4, (t - 3) / 4, DD[i + 1] / 4, (t - 3) / 4, DD[i + 1] / 4, t / 4, DD[i] / 4, t / 4], (m => m < 3.5 ? LODO : m < 6 ? MONTE : m < 9 ? MONTE2 : null)(Math.abs(DD[i] + DD[i + 1]) / 2)); fa = fila; } }
  if (AVM.rio) { const Q = AVM.rio, P = [], pos = [], uv = [], nor = [], idx = []; for (let k = 0; k < Q.length / 2 - 1; k++) { const ax = Q[k * 2], ay = Q[k * 2 + 1], bx = Q[k * 2 + 2], by = Q[k * 2 + 3], l = Math.hypot(bx - ax, by - ay), m = Math.max(1, Math.ceil(l / 4)); for (let i = k ? 1 : 0; i <= m; i++) P.push([lerp(ax, bx, i / m), lerp(ay, by, i / m)]); }
    let d = 0; for (let k = 0; k < P.length; k++) { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, hw = canal(P[k][0], P[k][1]) > .5 ? 1.5 : 2, z = zCauce(P[k][0], P[k][1]) + .14; if (k) d += Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]);
      for (const g of [1, -1]) { pos.push(P[k][0] + nx * hw * g, z, -(P[k][1] + ny * hw * g)); uv.push(g > 0 ? 0 : 1, d / 20); nor.push(0, 1, 0); } if (k) { const o = k * 2; idx.push(o - 2, o - 1, o + 1, o - 2, o + 1, o); } }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ge.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); ge.setIndex(idx);
    const ma = aguaLejos().clone(); ma.side = THREE.DoubleSide; const ag = new THREE.Mesh(ge, ma); ag.receiveShadow = true; ag.renderOrder = 3; O.extra.push(ag); }

  /* ── 4. la transversal 21 hasta el frente de Coomnes: asfalto, andenes y cebra ── */
  const zT = (t, o, p) => { if (t <= 54) return Pt(t); const q = p || TV.pt(t, o || 0); return lerp(Pt(t), gz(q[0], q[1]), sm((t - 54) / 3)); }, X = cinta(TV, zT), tW = tKW, tE = tKE;
  const TS = [TN0, 52, TN1, T1]; for (let u = T0; u < T1 - .5; u += 2.5) TS.push(u); TS.sort((a, b) => a - b);
  for (let j = 0; j < TS.length - 1; j++) { const t0 = TS[j], t1 = TS[j + 1]; if (t1 - t0 < .05) continue; X.banda(Ba, t0, t1, tW(t0), tE(t0), t0 >= TN1 - .01 ? ZC + .03 : ZC, 12, ASF, tW(t1), tE(t1));   /* el último tramo, 3 cm más alto: se monta sobre el arranque de la calle genérica */
    for (const g of [-1, 1]) { if (g < 0 && t0 >= TN1 - .01) continue;   /* al sur de ahí el andén occidental es el de Coomnes */
      if (g > 0 && t0 > 47.9 && t1 < 54) { X.banda(Ba, t0, t1, tE(t0), tE(t0) + 2.1, ZC, 12, ASF, tE(t1), tE(t1) + 2.1); continue; }   /* la entrada de Colmenares (colmenares.js) */
      const e0 = g < 0 ? tW(t0) : tE(t0), e1 = g < 0 ? tW(t1) : tE(t1); X.cara(Bk, t0, t1, e0, ZC - .02, ZA, GRIS, e1); X.banda(Bk, t0, t1, e0, e0 + g * .16, ZA, 3, GRIS, e1, e1 + g * .16); X.banda(Bn, t0, t1, e0 + g * .16, e0 + g * 2, ZA, 2, null, e1 + g * .16, e1 + g * 2); X.cara(Bk, t0, t1, e0 + g * 2, -.3, ZA, GRIS, e1 + g * 2); } }
  for (let t = 18; t < T1 - 4; t += 6) { const o = (tW(t) + tE(t)) / 2 + sm((TN1 - t) / 9); X.pinta(t, t + 3, o - .06, o + .06, AMA); }
  for (let o = tW(12.5) + .4; o < tE(12.5) - .8; o += 1) X.pinta(10.5, 14.5, o, o + .5, BLA);
  X.pinta(16, 16.4, (tW(16) + tE(16)) / 2 + 1.2, tE(16) - .3, BLA);

  /* ── 5. farolas (de dos brazos en el separador; de uno en los andenes), setos del separador y semáforos de ménsula amarilla ── */
  const cabezal = (p, z, dir) => { box(O.parts, p, z + .05, .3, .8, .12, dir, M.galv, false); box(O.parts, p, z, .22, .62, .05, dir, O.M.luz, false); };
  for (const s of AVM.farolas || []) { const p = AV.pt(s, 0), z = Pz(s) + ZM, q = AV.at(s), dir = [q[2], q[3]]; cyl(O.parts, p, z, .12, .08, 9, M.galv, 8);
    for (const g of [-1, 1]) { const e = AV.pt(s, g * 2.1); beam(O.parts, [p[0], p[1], z + 8.7], [e[0], e[1], z + 9.15], .09, .09, M.galv, false); cabezal(AV.pt(s, g * 2.4), z + 9.05, dir); const l = AV.pt(s, g * 4.4); LUCES.push([l[0], l[1], Pz(s) + ZC]); } }
  const farola1 = (E, zf, s, o, g) => { const p = E.pt(s, o), z = zf(s) + ZA, q = E.at(s), e = E.pt(s, o - g * 1.9), l = E.pt(s, o - g * 4.2); cyl(O.parts, p, z, .1, .07, 8, M.galv, 8); beam(O.parts, [p[0], p[1], z + 7.8], [e[0], e[1], z + 8.2], .08, .08, M.galv, false); cabezal(E.pt(s, o - g * 2.2), z + 8.1, [q[2], q[3]]); LUCES.push([l[0], l[1], zf(s) + ZC]); };
  for (const s of [22, 50, 86, 114, 142, 168]) farola1(AV, Pz, s, kI(s) + .55, 1); for (const s of [510, 531.5]) farola1(AV, Pz, s, kD(s) - .55, -1); for (const t of [24, 45]) farola1(TV, zT, t, tE(t) + .55, 1);
  for (const s of AVM.setos || []) { const q = AV.at(s); box(O.parts, AV.pt(s, 0), Pz(s) + ZM - .03, 5.2, .9, .42, [q[2], q[3]], M.seto, false); }
  const cabeza = (p, z0, dir, mira) => { box(O.parts, p, z0, .26, .36, 1.02, dir, M.negro); const f = [dir[0] * mira, dir[1] * mira]; rotulo('semaforo', [p[0] + f[0] * .14, p[1] + f[1] * .14], f, .32, .98, z0 + .02); caraSem(p[0] + f[0] * .15, p[1] + f[1] * .15, [z0 + .82, z0 + .51, z0 + .2], f[0], f[1], .112); };
  const semaforo = (E, zf, s, oP, oB, mira) => { const p = E.pt(s, oP), q = E.at(s), dir = [q[2], q[3]], z = zf(s) + ZA, h = 5.8, e = E.pt(s, oB); cyl(O.parts, p, z, .13, .1, h + .3, M.amar, 8); for (const u of [.4, 1.1]) cyl(O.parts, p, z + u, .14, .14, .3, M.negro, 8, false); beam(O.parts, [p[0], p[1], z + h], [e[0], e[1], z + h + .15], .12, .12, M.amar);
    for (const f of [.55, 1]) cabeza(E.pt(s, lerp(oP, oB, f)), z + h - 1.1, dir, mira); cabeza(E.pt(s, oP + Math.sign(oB - oP) * .32), z + 2.4, dir, mira); };
  semaforo(AV, Pz, 503.2, kD(503.2) - .7, -2.4, -1); semaforo(AV, Pz, 532.6, kI(532.6) + .7, 1.2, 1); semaforo(TV, zT, 16.6, tE(16.6) + .7, -1.2, 1);

  /* ── 6. Guaduales de Milán (costado norte): portada de pilares azules con viga y aviso, caseta en medio y talanqueras ── */
  { const s = AVM.SG, o = kI(s) + 7.25, z = Pz(s) + ZC, q = AV.at(s), dir = [q[2], q[3]], nr = [-q[3], q[2]];
    for (const u of [-4.9, 4.9]) box(O.parts, AV.pt(s + u, o), z, .6, .6, 4.5, dir, M.azul); box(O.parts, AV.pt(s, o), z + 4.5, 11, .7, .95, dir, M.azul); rotulo('guaduales', AV.pt(s, o - .37), [-nr[0], -nr[1]], 8.4, .7, z + 4.62);
    box(O.parts, AV.pt(s, o + .5), z, 2.2, 2.6, 2.5, dir, O.M.blanco); box(O.parts, AV.pt(s, o + .5), z + 2.5, 2.7, 3.1, .16, dir, M.azul); box(O.parts, AV.pt(s, o - .82), z + 1, 1.5, .06, 1, dir, M.vid, false); box(O.parts, AV.pt(s, o + .5), z + .0, 2.26, 2.66, .5, dir, M.azul, false);
    for (const g of [-1, 1]) { box(O.parts, AV.pt(s + g * 1.4, o - 1.3), z, .25, .25, 1.05, dir, M.amar, false); const a = AV.pt(s + g * 1.45, o - 1.3), b = AV.pt(s + g * 4.5, o - 1.3); beam(O.parts, [a[0], a[1], z + 1], [b[0], b[1], z + 1], .09, .09, M.amar, false); } }

  /* ── 7. Reservas de Milán (costado sur): portada de postes verde azulados con tejadillo de barro, muro del aviso, y los locales bajo su alero ── */
  { const s = AVM.SR, o = kD(s) - 5.5, z = Pz(s) + ZC, q = AV.at(s), dir = [q[2], q[3]], nr = [-q[3], q[2]], p3 = (u, v, h) => { const p = AV.pt(s + u, o + v); return [p[0], p[1], z + h]; };
    for (const u of [-3.3, 3.3]) for (const v of [.3, -2.3]) box(O.parts, AV.pt(s + u, o + v), z, .28, .28, 3.1, dir, M.teal); for (const v of [.3, -2.3]) box(O.parts, AV.pt(s, o + v), z + 3.02, 7.2, .2, .2, dir, M.teal, false);
    Bt.quad(p3(-4.1, 1.1, 3.1), p3(4.1, 1.1, 3.1), p3(4.1, -1, 4.05), p3(-4.1, -1, 4.05), [0, 0, 4.1, 0, 4.1, 1.15, 0, 1.15]); Bt.quad(p3(4.1, -3.1, 3.1), p3(-4.1, -3.1, 3.1), p3(-4.1, -1, 4.05), p3(4.1, -1, 4.05), [0, 0, 4.1, 0, 4.1, 1.15, 0, 1.15]);
    box(O.parts, AV.pt(s - 6.9, o + .2), z, 4.6, .3, 1.6, dir, O.M.blanco); rotulo('reservas', AV.pt(s - 6.9, o + .37), nr, 4.2, 1.2, z + .25);
    box(O.parts, AV.pt(s + 1.2, o + .6), z, .25, .25, 1.05, dir, M.amar, false); { const a = AV.pt(s + 1.1, o + .6), b = AV.pt(s - 2.6, o + .6); beam(O.parts, [a[0], a[1], z + 1], [b[0], b[1], z + 1], .09, .09, M.amar, false); }
    /* locales: alero de teja sobre el andén, postes y un aviso de color por local */
    let n = 0; for (const [sa, sb] of [[361, 385.5], [388.5, s - 8.5]]) { const zf = u => Pz(u) + ZA, q3 = (u, v, h) => { const p = AV.pt(u, kD(u) + v); return [p[0], p[1], zf(u) + h]; };
      for (let u = sa; u < sb - .01; u += 4.2) { const u1 = Math.min(sb, u + 4.2), l = (u1 - u) / 2; Bt.quad(q3(u, -4.2, 2.55), q3(u1, -4.2, 2.55), q3(u1, -6.95, 3.25), q3(u, -6.95, 3.25), [0, 0, l, 0, l, 1.4, 0, 1.4]); cyl(O.parts, AV.pt(u, kD(u) - 4.35), zf(u), .05, .05, 2.55, M.teal, 6, false);
        const c = (u + u1) / 2, d = AV.at(c); box(O.parts, AV.pt(c, kD(c) - 6.95), zf(c) + 2.35, u1 - u - .3, .1, .5, [d[2], d[3]], M.toldo[n++ % M.toldo.length], false); box(O.parts, AV.pt(c, kD(c) - 7.02), zf(c), u1 - u - .5, .08, 2.3, [d[2], d[3]], M.vid, false); } } }

  /* ── 8. Terrazas de Milán (costado sur y transversal 21): muro de ladrillo con reja negra, seto, portada de pilares blancos y aviso de piedra ── */
  { const sT = AVM.ST, oF = s => kD(s) - 3.5, zf = s => Pz(s) + ZA - .04, q = AV.at(sT), dir = [q[2], q[3]], nr = [-q[3], q[2]];
    const cerca = (E, of, zz, sa, sb) => { for (let u = sa; u < sb - .05; u += 4) { const u1 = Math.min(sb, u + 4), a = E.pt(u, of(u)), b = E.pt(u1, of(u1)), za = zz(u), zb = zz(u1); muro(a, b, Math.min(za, zb) - .25, .95, .22, M.lad); reja(a, b, za + .7, zb + .7, 1.5); const d = E.at(u); box(O.parts, a, za, .3, .3, 2.3, [d[2], d[3]], O.M.blanco, false); } };
    cerca(AV, oF, zf, 436, sT - 3.1); cerca(AV, oF, zf, sT + 3.1, 506);
    for (const [sa, sb] of [[437.5, sT - 4.2], [sT + 8.4, 505]]) for (let u = sa; u < sb - .5; u += 4.4) { const u1 = Math.min(sb, u + 4.4), c = (u + u1) / 2, d = AV.at(c); box(O.parts, AV.pt(c, oF(c) + .55), zf(c), u1 - u, .75, .7, [d[2], d[3]], M.seto, false); }
    for (const g of [-1, 1]) { const p = AV.pt(sT + g * 2.95, oF(sT)); box(O.parts, p, zf(sT), .5, .5, 2.75, dir, O.M.blanco); box(O.parts, p, zf(sT) + 2.75, .66, .66, .14, dir, M.crema, false); }
    for (const g of [-1, 1]) reja(AV.pt(sT + g * 2.7, oF(sT) + .05), AV.pt(sT + g * .05, oF(sT) + .05), zf(sT) + .1, zf(sT) + .1, 2.1);
    box(O.parts, AV.pt(sT + 5.7, oF(sT) + .75), zf(sT), 3.5, .4, 1.35, dir, M.piedra); rotulo('terrazas', AV.pt(sT + 5.7, oF(sT) + .96), nr, 3.2, 1.1, zf(sT) + .15);
    /* la esquina y el costado de la transversal 21 */
    const oW = t => TV.col(t, 2) - 2.25, zw = t => { const p = TV.pt(t, oW(t)); return (t <= 50 ? Pt(t) : gz(p[0], p[1])) + ZA - .04; }, a = AV.pt(506, oF(506)), b = TV.pt(11, oW(11)); muro(a, b, Math.min(zf(506), zw(11)) - .25, .95, .22, M.lad); reja(a, b, zf(506) + .7, zw(11) + .7, 1.5); cerca(TV, oW, zw, 11, 58);
    { const c = TV.pt(58, oW(58)), e = [5123.6, 5052.9], zc = zw(58), ze = gz(e[0], e[1]) + .2; muro(c, e, Math.min(zc, ze) - .25, .95, .22, M.lad); reja(c, e, zc + .7, ze + .7, 1.5); box(O.parts, c, zc, .3, .3, 2.3, [1, 0], O.M.blanco, false); } }   /* cierre con la esquina de Coomnes */
  /* el lote tapiado del costado sur y el portal de ladrillo de Santa Bárbara */
  for (let u = 198; u < 242; u += 4) muro(AV.pt(u, kD(u) - 2.55), AV.pt(u + 4, kD(u + 4) - 2.55), Pz(u) - .1, 2.7, .2, O.M.blanco);
  { const s = AVM.SB, o = kD(s) - 3.4, z = Pz(s) + ZC, q = AV.at(s), dir = [q[2], q[3]]; for (const u of [-3.9, 3.9]) box(O.parts, AV.pt(s + u, o), z, 1, 1, 4.3, dir, M.lad); box(O.parts, AV.pt(s, o), z + 4.3, 8.8, 1, 1.1, dir, M.lad); rotulo('barbara', AV.pt(s, o + .52), [-q[3], q[2]], 5.6, .7, z + 4.5); }
  /* bolardos del frente de la torre, entre la bahía y el andén rojo */
  for (let s = 465; s <= 489; s += 2) { const p = AV.pt(s, kI(s) + 2.75); cyl(O.parts, p, Pz(s) + ZA, .09, .09, .8, M.negro, 6, false); }

  /* ── 9. carros en las bahías y junto al sardinel ── */
  let nc = 0; const carro = (E, s, o, k) => { const q = E.at(s); O.carro(E.pt(s, o), [q[2], q[3]], k); nc++; };
  for (let s = 364; s < 430; s += 6.2) if (Math.abs(s - AVM.SR) > 5.5 && R() < .72) carro(AV, s, kD(s) - 1.3, (R() * 97) | 0);
  for (let s = 365; s < 444; s += 6.4) if (Math.abs(s - AVM.SG) > 8.5 && R() < .7) carro(AV, s, kI(s) + 1.2, (R() * 97) | 0);
  for (const s of [468, 475.5, 486]) carro(AV, s, kI(s) + 1.2, (R() * 97) | 0); for (const s of [203, 210, 222, 236]) carro(AV, s, kI(s) - 1.15, (R() * 97) | 0);
  for (let t = 22; t < 47; t += 7.5) if (R() < .7) carro(TV, t, tW(t) + 1.15, (R() * 97) | 0);

  /* ── 10. de noche: el charco de luz de cada farola ── */
  { const tP = tex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, '#8a8a8a'); gr.addColorStop(1, '#000'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), mPool = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: 0xfff0d2, emissiveMap: tP, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); mPool.userData.night = .3;
    const pg = new THREE.Group(); for (const q of LUCES) { const m = new THREE.Mesh(new THREE.CircleGeometry(9, 20).rotateX(-Math.PI / 2), mPool); m.position.set(q[0], q[2] + .08, -q[1]); pg.add(m); } const pm = mergeStatic(pg); pm.traverse(o => { if (o.isMesh) { o.renderOrder = 9; o.castShadow = false; o.receiveShadow = false; } }); O.extra.push(pm); TRK.nightMats = (TRK.nightMats || []).concat([mPool]); }

  const g = O.fin(); G.scene.add(g); AVM.group = g; AVM.tri = O.tri; AVM.carros = nc; AVM.luces = LUCES.length; AVM.ready = true;
}
