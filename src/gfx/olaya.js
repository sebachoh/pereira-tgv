/* Parque Olaya Herrera (Pereira), el punto de partida del tren. Trazado tomado del mapa (senderos de OpenStreetMap) y
   contrastado con la foto de satélite y con Street View (marzo 2024 y octubre 2022):
   · prados con senderos de adoquín rojo de unos 4 m, con bordillo de concreto;
   · plazoleta del Obelisco (fuste negro sobre una cúpula rebajada de concreto con el nombre de Pereira Martínez), con materas redondas de ladrillo y palmas;
   · redondel de la Niña con Ánfora, en su arriate; la Diana de Gabies junto a la estación del Megacable; la plazoleta del sol y las canchas, al occidente;
   · patio de adoquín oscuro detrás de la Antigua Estación, con su seto amarillo;
   · calle 19 peatonal entre el parque y la Gobernación, con dos hileras de palmas, y la explanada de La Fundación;
   · arboleda densa de copa ancha (mangos, ceibas), guayacanes y palmas reales; bancas y faroles.
   La altura del obelisco y los detalles de las esculturas son estimados a ojo sobre las fotos. */
import * as THREE from 'three';
import { lerp, clamp, hash2, vnoise } from '../util.js';
import { W, M, gz, inPoly } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { T, nearest } from '../track.js';
import { mergeStatic } from './merge.js';
import { tex, findBld, ring } from './landmarks.js';
import { MEGA } from './megadata.js';
import { arbol } from './arboles.js';
import { VEG } from './veg.js';

const OB = [2810, 2958.5], NINA = [2693.3, 2972.4], SOL = [2625.5, 2980], DIANA = [2675.2, 2912.2], FUND = [2876, 2970];
const R_OB = 10.5, R_NINA = 11.5, R_SOL = 9;
/* contornos amplios de los dos sectores (a un lado y otro de la calle 21) y de la explanada de la Gobernación */
const MAIN_OUT = [[2667.5, 2902], [2740, 2892], [2850, 2878], [2861, 2879], [2874, 2992], [2760, 3006], [2681, 3015]];
const WEST_OUT = [[2560, 2938], [2574, 2922], [2600, 2911], [2654, 2904], [2666, 3012], [2566, 3026]];
const C19 = [[2850.4, 2884.5], [2852, 2916], [2859, 2975], [2864.5, 2985]];   /* eje de la calle 19 peatonal */
const OL = { paths: [], discs: [], court: null, gob: null, lawnM: null, lawnW: null, ready: false };

const inQ = (Q, x, y) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if ((Q[i][1] > y) !== (Q[j][1] > y) && x < (Q[j][0] - Q[i][0]) * (y - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]) c = !c; return c; };
const dseg = (x, y, a, b) => { const sx = b[0] - a[0], sy = b[1] - a[1], t = clamp(((x - a[0]) * sx + (y - a[1]) * sy) / (sx * sx + sy * sy || 1), 0, 1); return Math.hypot(a[0] + sx * t - x, a[1] + sy * t - y); };
const dpoly = (x, y, P) => { let d = 1e9; for (let k = 1; k < P.length; k++) { const q = dseg(x, y, P[k - 1], P[k]); if (q < d) d = q; } return d; };
const plen = P => { let l = 0; for (let k = 1; k < P.length; k++) l += Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]); return l; };
const pat = (P, t) => { let d = t * plen(P); for (let k = 1; k < P.length; k++) { const l = Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]); if (d <= l || k === P.length - 1) { const f = l ? clamp(d / l, 0, 1) : 0; return [lerp(P[k - 1][0], P[k][0], f), lerp(P[k - 1][1], P[k][1], f)]; } d -= l; } return P[P.length - 1]; };
const dens = (P, step) => { const out = [P[0]]; for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let q = 1; q <= m; q++) out.push([lerp(a[0], b[0], q / m), lerp(a[1], b[1], q / m)]); } return out; };
const chaikin = P => { if (P.length < 3) return P; const out = [P[0]]; for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k]; if (k > 1) out.push([lerp(a[0], b[0], .25), lerp(a[1], b[1], .25)]); if (k < P.length - 1) out.push([lerp(a[0], b[0], .75), lerp(a[1], b[1], .75)]); } out.push(P[P.length - 1]); return out; };
/* calzada o carril más cercano (no cuentan los senderos ni el agua) */
function roadNear(x, y, lim) {
  const lx = W.lx, ly = W.ly, ci0 = clamp((x / 60) | 0, 0, lx - 1), cj0 = clamp((y / 60) | 0, 0, ly - 1); let best = null, bd = lim;
  for (let j = Math.max(0, cj0 - 1); j <= Math.min(ly - 1, cj0 + 1); j++) for (let i = Math.max(0, ci0 - 1); i <= Math.min(lx - 1, ci0 + 1); i++) { const R = W.cellR[j * lx + i]; if (!R) continue;
    for (let o = 0; o < R.length; o += 10) { const c = R[o + 6]; if (c === 3 || c === 4 || c === 5) continue; const sx = R[o + 3] - R[o], sy = R[o + 4] - R[o + 1], t = clamp(((x - R[o]) * sx + (y - R[o + 1]) * sy) / (sx * sx + sy * sy || 1), 0, 1), px = R[o] + sx * t, py = R[o + 1] + sy * t, d = Math.hypot(px - x, py - y) - R[o + 7]; if (d < bd) { bd = d; const l = Math.hypot(sx, sy) || 1; best = { px, py, ex: sx / l, ey: sy / l, hw: R[o + 7], d }; } } }
  return best;   /* d: distancia al borde de la calzada */
}
const inBld = (x, y, m) => { const li = clamp((x / 60) | 0, 0, W.lx - 1), lj = clamp((y / 60) | 0, 0, W.ly - 1); for (let j = Math.max(0, lj - 1); j <= Math.min(W.ly - 1, lj + 1); j++) for (let i = Math.max(0, li - 1); i <= Math.min(W.lx - 1, li + 1); i++) { const lc = j * W.lx + i; for (let k = W.bStart[lc]; k < W.bStart[lc + 1]; k++) { const b = W.bIdx[k], rr = W.bR[b] + m; if (Math.abs(x - W.bCx[b]) < rr && Math.abs(y - W.bCy[b]) < rr && (inPoly(b, x, y) || Math.hypot(x - W.bCx[b], y - W.bCy[b]) < Math.min(W.bR[b] * .7, 3) + m)) return true; } } return false; };
const treeNear = (x, y, r) => { const li = clamp((x / 60) | 0, 0, W.lx - 1), lj = clamp((y / 60) | 0, 0, W.ly - 1); for (let j = Math.max(0, lj - 1); j <= Math.min(W.ly - 1, lj + 1); j++) for (let i = Math.max(0, li - 1); i <= Math.min(W.lx - 1, li + 1); i++) { const P = W.cellPT[j * W.lx + i]; if (P) for (let k = 0; k < P.length; k += 2) if (Math.hypot(P[k] - x, P[k + 1] - y) < r) return true; } return false; };
/* holgura de la copa: ni invade el gálibo de la vía ni atraviesa las fachadas */
const copaMax = (x, y) => { let w = 99; const nr = nearest(x, y, 26); if (nr && !nr.tun) w = Math.max(3, (nr.d - 4.6) * 2); for (const m of [2.5, 4, 5.5, 7, 9]) if (inBld(x, y, m)) { w = Math.min(w, (m + 1.2) * 2); break; } return w; };
/* un árbol del parque: de los de verdad (arboles.js); en el mapa queda apuntado (m3) para que veg.js no pinte encima su silueta plana */
const planta = (x, y, h, esp, o) => { x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; const ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0), key = Math.round(x * 2) + '_' + Math.round(y * 2); W.forceTree = W.forceTree || new Map(); if (!W.forceTree.has(key)) (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); W.forceTree.set(key, { sp: 0, h, m3: 1 });
  arbol(x, y, h, esp, Object.assign({ ancho: copaMax(x, y) }, o)); };
/* ¿cae (x, y) sobre algo pavimentado del parque? m: margen; self: sendero que no cuenta */
function paved(x, y, self, m) {
  for (const d of OL.discs) { const r = Math.hypot(x - d[0], y - d[1]); if (r < d[2] + m && r > d[3] - m) return true; }
  if (OL.court && inQ(OL.court, x, y)) return true; if (OL.pad && inQ(OL.pad, x, y)) return true; if (OL.atrio && inQ(OL.atrio, x, y)) return true; if (OL.hall && inQ(OL.hall, x, y)) return true; if (OL.gob) for (const Q of OL.gob) if (inQ(Q, x, y)) return true;
  for (let w = 0; w < OL.paths.length; w++) { if (w === self) continue; const p = OL.paths[w], b = p.bb, e = p.hw + m; if (x < b[0] - e || x > b[2] + e || y < b[1] - e || y > b[3] + e) continue; if (dpoly(x, y, p.p) < e) return true; }
  return false;
}
const addPath = (P, hw, smooth) => { let p = P; if (smooth) p = chaikin(chaikin(p)); p = dens(p, 2); if (plen(p) < 2.5) return;
  /* los que van pegados a una calzada se apartan hasta dejar el bordillo libre */
  const n = p.length, cutR = new Array(n).fill(false), mv = p.map((q, k) => { const rd = roadNear(q[0], q[1], 14); if (!rd || rd.d >= hw + .25) return null; const a = p[Math.max(0, k - 1)], b = p[Math.min(n - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    if (Math.abs((b[0] - a[0]) / l * rd.ex + (b[1] - a[1]) / l * rd.ey) < .7) { if (rd.d < .15) cutR[k] = true; return null; }   /* cruza la calzada: se corta en el bordillo */
    const dx = q[0] - rd.px, dy = q[1] - rd.py, l2 = Math.hypot(dx, dy) || 1, need = rd.hw + hw + .25; return [rd.px + dx / l2 * need, rd.py + dy / l2 * need]; });
  mv.forEach((q, k) => { if (q) p[k] = q; });
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const q of p) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }
  OL.paths.push({ p, hw, bb: [x0, y0, x1, y1], ok: p.map((q, k) => !cutR[k] && !nearest(q[0], q[1], hw + 7.9) && !(OL.hall && inQ(OL.hall, q[0], q[1]))) }); };

/* ───────── antes de levantar la ciudad: senderos, árboles y lo que se aparta ───────── */
export function prepOlaya() {
  if (!W.ways || !T.X) return;
  /* el pabellón de viajeros de la estación del tren (trackgfx): 34 × 9 m, a 12,8 m del eje, con su explanada */
  { const st = T.ST[0]; if (st && st.i > 0 && st.i < T.n - 1) { const i = st.i, tx = T.X[i + 1] - T.X[i - 1], ty = T.Y[i + 1] - T.Y[i - 1], l = Math.hypot(tx, ty) || 1, ux = tx / l, uy = ty / l, sx = uy, sy = -ux, cx = T.X[i] + sx * 12.8, cy = T.Y[i] + sy * 12.8, q = (a, b) => [cx + ux * a + sx * b, cy + uy * a + sy * b]; OL.hall = [q(-42, 5.2), q(-23, 5.2), q(-23, -8.5), q(23, -8.5), q(23, 11.2), q(-42, 11.2)]; OL.atrio = [q(-11, 10.6), q(11, 10.6), q(11, 14.6), q(-11, 14.6)]; } }   /* con la escalinata y la rampa que bajan al parque (estacion.js) y un atrio de adoquín al pie */
  /* el zócalo del obelisco viene en el mapa como un edificio, y el obelisco, como un monumento sin nombre */
  { const b = findBld(OB[0], OB[1], 7); if (b >= 0 && W.bR[b] < 10) W.bHide[b] = 1; if (M.mon) M.mon = M.mon.filter(m => Math.hypot(m[1] - OB[0], m[2] - OB[1]) > 9); }
  /* patio de la Antigua Estación: del borde de la carrera 14 al sendero que lo rodea por el norte */
  { const b = findBld(2805, 2900, 10); if (b >= 0 && W.bN[b] === 4) { const P = ring(b); let k0 = 0, bl = 0; for (let k = 0; k < 4; k++) { const l = Math.hypot(P[(k + 1) % 4][0] - P[k][0], P[(k + 1) % 4][1] - P[k][1]); if (l > bl) { bl = l; k0 = k; } }
      const a = P[k0], c = P[(k0 + 1) % 4], d = P[(k0 + 2) % 4]; let tx = (c[0] - a[0]) / bl, ty = (c[1] - a[1]) / bl; if (tx < 0) { tx = -tx; ty = -ty; } const nx = -ty, ny = tx, cx = (P[0][0] + P[1][0] + P[2][0] + P[3][0]) / 4, cy = (P[0][1] + P[1][1] + P[2][1] + P[3][1]) / 4, Lh = bl / 2, Dh = Math.hypot(d[0] - c[0], d[1] - c[1]) / 2, at = (u, v) => [cx + tx * u + nx * v, cy + ty * u + ny * v];
      OL.court = [at(-Lh - 15, -Dh - 3.2), at(Lh + 17, -Dh - 3.2), at(Lh + 17, Dh + 17), at(-Lh - 15, Dh + 17)]; OL.st = { at, Lh, Dh, yaw: Math.atan2(ty, tx) }; } }
  /* explanada de la Gobernación (en L, alrededor del bloque norte) */
  { const o = [2866.5, 2936], vx = .1178, vy = .993, ux = .993, uy = -.1178, at = (u, v) => [o[0] + ux * u + vx * v, o[1] + uy * u + vy * v]; OL.gob = [[at(0, 0), at(39, 0), at(39, 24.5), at(0, 24.5)], [at(0, 24.5), at(18.5, 24.5), at(18.5, 44.5), at(0, 44.5)]]; }
  { const mp = (MEGA.stations.find(s => /Olaya/.test(s.n)) || {}).P; if (mp && mp.length > 4) { const q = [mp[1], mp[4], mp[3], mp[2]], cx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4; OL.pad = q.map(e => [cx + (e[0] - cx) * 1.15, cy + (e[1] - cy) * 1.24]); } }
  OL.discs.push([OB[0], OB[1], R_OB, 0], [NINA[0], NINA[1], R_NINA + 2, R_NINA - 2], [SOL[0], SOL[1], R_SOL, 0]);
  /* senderos del mapa dentro del parque: los pinta este módulo, no la ciudad */
  W.ways.forEach(P => { if (P.cls !== 5 || (P.fl & 2)) return; const n = P.length / 2; let inside = 0; for (let k = 0; k < n; k++) if (inQ(MAIN_OUT, P[k * 2], P[k * 2 + 1]) || inQ(WEST_OUT, P[k * 2], P[k * 2 + 1])) inside++; if (inside < n * .6) return;
    P.park = 1; if (P.hw >= 2) return;   /* la calle 19 lleva su propio eje */
    const pts = []; for (let k = 0; k < n; k++) { const q = [P[k * 2], P[k * 2 + 1]]; if (!pts.length || Math.hypot(q[0] - pts[pts.length - 1][0], q[1] - pts[pts.length - 1][1]) > .5) pts.push(q); } if (pts.length > 1) addPath(pts, 2, true); });
  addPath(C19.map(q => q.slice()), 3.6, true);
  /* prados: un parche por sector, ceñido a la vía por el norte */
  { const N = []; for (let i = 1; i < 26 && i < T.n - 1; i++) { const tx = T.X[i + 1] - T.X[i - 1], ty = T.Y[i + 1] - T.Y[i - 1], l = Math.hypot(tx, ty) || 1; N.push([T.X[i] + ty / l * 7.9, T.Y[i] - tx / l * 7.9]); }
    const cut = (P, xa, xb) => { const out = []; for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k]; if (b[0] <= xa || a[0] >= xb) continue; const f0 = clamp((xa - a[0]) / (b[0] - a[0]), 0, 1), f1 = clamp((xb - a[0]) / (b[0] - a[0]), 0, 1); if (!out.length) out.push([lerp(a[0], b[0], f0), lerp(a[1], b[1], f0)]); out.push([lerp(a[0], b[0], f1), lerp(a[1], b[1], f1)]); } return out; };
    const Nm = cut(N, 2682.4, 2857.6), S = [[2670.8, 2907.2], [2737, 2899.8], [2766, 2896.8], [2847, 2886]];
    if (Nm.length > 1) OL.lawnM = { S, N: Nm, Wp: [S[0], Nm[0]], E: [S[3], [2848.6, 2916], [2855.6, 2975], Nm[Nm.length - 1]] };
    const Sw = [[2566, 2941.5], [2570, 2934.5], [2576, 2928.6], [2581, 2925.2], [2591, 2920.7], [2604, 2916.7], [2619, 2913.7], [2652, 2910.2]], Nw = [[2569.5, 3019.8], [2600, 3015.9], [2632, 3011.6], [2641, 3007], [2648, 3003], [2662.9, 3002.2]];
    OL.lawnW = { S: Sw, N: Nw, Wp: [Sw[0], Nw[0]], E: [Sw[Sw.length - 1], Nw[Nw.length - 1]] }; }
  const poly = L => L.S.concat(L.E.slice(1), L.N.slice().reverse().slice(1), L.Wp.slice().reverse().slice(1));
  const QM = OL.lawnM ? poly(OL.lawnM) : null, QW = poly(OL.lawnW), megaP = (MEGA.stations.find(s => /Olaya/.test(s.n)) || {}).P;
  /* canchas del sector occidental */
  const courts = []; for (let z = 0; z < (W.nz || 0); z++) if (W.zT[z] >= 2 && W.zT[z] <= 5 && W.zCx[z] > 2540 && W.zCx[z] < 2680 && W.zCy[z] > 2890 && W.zCy[z] < 3030) { const Q = []; for (let k = 0; k < W.zN[z]; k++) Q.push([W.ZV[(W.zO[z] + k) * 2], W.ZV[(W.zO[z] + k) * 2 + 1]]); courts.push(Q); }
  const libre = (x, y, m) => { if (paved(x, y, -1, m)) return false; if (Math.hypot(x - NINA[0], y - NINA[1]) < R_NINA - 1) return false;   /* el redondel de la Niña con Ánfora es prado abierto */
    if (megaP && (inQ(megaP, x, y) || dpoly(x, y, megaP.concat([megaP[0]])) < 3)) return false; for (const Q of courts) if (inQ(Q, x, y) || dpoly(x, y, Q.concat([Q[0]])) < 2.5) return false;
    if (inBld(x, y, 2.5)) return false; if (OL.hall && dpoly(x, y, OL.hall.concat([OL.hall[0]])) < 3) return false; if (OL.atrio && dpoly(x, y, OL.atrio.concat([OL.atrio[0]])) < 6.5) return false;   /* la entrada de la estación, despejada */ const rd = roadNear(x, y, 12); if (rd && rd.d < 2.2) return false; if (nearest(x, y, 10.5)) return false; return !treeNear(x, y, 5.5); };
  /* lo que el mapa ya trae sembrado en el parque y en sus calles: pasa a ser árbol de verdad, con la especie al azar */
  { const X0 = 2540, X1 = 2895, Y0 = 2868, Y1 = 3036; for (let lj = (Y0 / 60) | 0; lj <= ((Y1 / 60) | 0); lj++) for (let li = (X0 / 60) | 0; li <= ((X1 / 60) | 0); li++) { const P = W.cellPT[lj * W.lx + li]; if (!P) continue; const n = P.length;
      for (let k = 0; k < n; k += 2) { const x = P[k], y = P[k + 1]; if (x < X0 || x > X1 || y < Y0 || y > Y1 || (W.forceTree && W.forceTree.has(Math.round(x * 2) + '_' + Math.round(y * 2)))) continue; const nr = nearest(x, y, 12); if (nr && !nr.tun && nr.d < 8.5) continue;
        const r = hash2(x * .13, y * .17), r2 = hash2(x * .7, 3.3 + y * .11); if (Math.round(x * 2) / 2 !== x || Math.round(y * 2) / 2 !== y) { P[k] = Math.round(x * 2) / 2; P[k + 1] = Math.round(y * 2) / 2; }
        planta(x, y, r < .5 ? 9 + r2 * 4 : r < .62 ? 8 + r2 * 2.5 : r < .74 ? 6 + r2 * 1.5 : r < .86 ? 6.5 + r2 * 2 : 11 + r2 * 4, r < .5 ? 'mango' : r < .62 ? 'guayacan' : r < .74 ? 'almendro' : r < .86 ? 'ficus' : 'plumosa'); } } }
  /* arboleda: tresbolillo con desorden y con claros, como en la foto aérea (prados abiertos entre manchas de sombra).
     Mangos sobre todo; samanes y ceibas, que piden sitio, apartados entre sí; y debajo o en los bordes, ficus de bola,
     guayacanes en flor, almendros jóvenes y palmas sueltas */
  const grandes = [], cerca = (x, y, d) => grandes.some(q => Math.hypot(q[0] - x, q[1] - y) < d + q[2]);
  const grove = (Q, x0, x1, y0, y1, sx, sy, big) => { if (!Q) return; for (let j = 0, y = y0; y < y1; y += sy, j++) for (let x = x0 + (j & 1) * sx / 2; x < x1; x += sx) { const jx = x + (hash2(x * .37, y * .91) - .5) * sx * .55, jy = y + (hash2(x * .73 + 5, y * .29) - .5) * sy * .55; if (!inQ(Q, jx, jy) || !libre(jx, jy, 1.3)) continue;
      if (vnoise(jx / 31 + 1.3, jy / 31 + 5.1) + vnoise(jx / 11 + 7, jy / 11) * .3 < -.2) continue;   /* claro */
      const r = hash2(jx * .31, jy * .47), r2 = hash2(jx * .17 + 3, jy * .61 + 1), w = copaMax(jx, jy);
      if (r < .14 && w > 15 && !cerca(jx, jy, 9)) { planta(jx, jy, (big ? 13.5 : 11.5) + r2 * 4, 'saman'); grandes.push([jx, jy, 7]); }
      else if (r < .22 && w > 11 && !cerca(jx, jy, 6)) { planta(jx, jy, (big ? 18 : 15) + r2 * 5, 'ceiba'); grandes.push([jx, jy, 4]); }
      else if (r < .62 && !cerca(jx, jy, 1.5)) planta(jx, jy, (big ? 11 : 9.5) + r2 * 4.5, 'mango');
      else if (r < .7) planta(jx, jy, 6.2 + r2 * 2.2, 'ficus'); else if (r < .78) planta(jx, jy, 8 + r2 * 3, 'guayacan'); else if (r < .83) planta(jx, jy, 8.5 + r2 * 3, 'rosado');
      else if (r < .91) planta(jx, jy, 5.5 + r2 * 2.2, 'almendro'); else if (r < .96) planta(jx, jy, 11 + r2 * 4, 'plumosa'); else planta(jx, jy, 14 + r2 * 5, 'real'); } };
  /* primero lo que va en su sitio exacto: palmas reales de la calle 19 y de la explanada, y las plumosas de las materas del Obelisco */
  { const ax = dens(C19, 1); for (let d = 6, k = 0; d < ax.length - 8; d += 9, k++) { const a = ax[d], b = ax[d + 1], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; for (const sd of [-1, 1]) { const x = a[0] - ty / l * 5.5 * sd, y = a[1] + tx / l * 5.5 * sd; if (!inBld(x, y, 2) && !nearest(x, y, 9) && !paved(x, y, -1, .4)) planta(x, y, 14.5 + ((k * 7 + (sd > 0 ? 3 : 0)) % 5) * .7, 'real'); } } }
  { OL.planters = []; const sp = []; for (const p of OL.paths) for (const e of [p.p[0], p.p[p.p.length - 1]]) { const d = Math.hypot(e[0] - OB[0], e[1] - OB[1]); if (d > 6 && d < R_OB + 4) sp.push(Math.atan2(e[1] - OB[1], e[0] - OB[0])); }
    sp.sort((a, b) => a - b); for (let k = 0; k < sp.length; k++) { const a0 = sp[k], a1 = k + 1 < sp.length ? sp[k + 1] : sp[0] + Math.PI * 2; if (a1 - a0 < .5) continue; const am = (a0 + a1) / 2, px = OB[0] + Math.cos(am) * (R_OB - 2.4), py = OB[1] + Math.sin(am) * (R_OB - 2.4); OL.planters.push([px, py]); planta(px, py, k % 2 ? 9.5 + (k % 3) * .9 : 12.5 + (k % 3) * .8, k % 2 ? 'plumosa' : 'real', { dz: .5 });
      const qx = OB[0] + Math.cos(am) * (R_OB + 3.4), qy = OB[1] + Math.sin(am) * (R_OB + 3.4); if (!paved(qx, qy, -1, 1.2)) planta(qx, qy, 12.5 + (k % 4) * .9, 'plumosa'); } }
  if (OL.gob) { const g = OL.gob[0]; for (let k = 0; k < 4; k++) { const f = (k + .5) / 4, x = lerp(g[0][0], g[1][0], f) + .6, y = lerp(g[0][1], g[1][1], f) + 3; if (!inBld(x, y, 1.5)) planta(x, y, 13 + k % 2, 'real'); } }
  /* palmas reales en corro alrededor de la plazoleta del sol (se adivinan por sus sombras en la foto de satélite) */
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 + .3, x = SOL[0] + Math.cos(a) * (R_SOL + 2.4), y = SOL[1] + Math.sin(a) * (R_SOL + 2.4); if (!paved(x, y, -1, 1.5) && !inBld(x, y, 2)) planta(x, y, 11 + (k % 3) * 1.3, 'real'); }
  grove(QM, 2672, 2862, 2888, 3006, 8.8, 7.6, true); grove(QW, 2562, 2668, 2906, 3024, 10.5, 9.2, false);
  /* jardinería: el ruedo de matas de la Niña con Ánfora y manchas de flor, arbusto y pasto a la vera de los senderos, entre banca y farol */
  { const zN = gz(NINA[0], NINA[1]) + .02; for (let k = 0; k < 30; k++) { const a = k / 30 * Math.PI * 2, r = 3.7 + (k % 3) * .33; arbol(NINA[0] + Math.cos(a) * r, NINA[1] + Math.sin(a) * r, k % 5 === 2 ? .8 : .75 + (k % 4) * .09, k % 5 === 2 ? 'flor' : 'mata', { z: zN }); } }
  OL.paths.forEach((p, w) => { const P = p.p, L = (P.length - 1) * 2; if (L < 40 || p.hw < 1.5 || p.hw > 3) return; let side = w % 2 ? -1 : 1;
    for (let d = 17; d < L - 8; d += 32) { const k = Math.round(d / 2), a = P[Math.max(0, k - 1)], c = P[Math.min(P.length - 1, k + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, tx = (c[0] - a[0]) / l, ty = (c[1] - a[1]) / l, o = (p.hw + 1.5) * side, x = P[k][0] - ty * o, y = P[k][1] + tx * o; side = -side;
      if (!p.ok[k] || paved(x, y, w, 1.6) || inBld(x, y, 2) || nearest(x, y, 9.6) || !(inQ(MAIN_OUT, x, y) || inQ(WEST_OUT, x, y))) continue; const rd = roadNear(x, y, 6); if (rd && rd.d < 2.5) continue;
      const q = hash2(x * .21, y * .37), n = 4 + ((q * 4) | 0); for (let j = 0; j < n; j++) { const u = (j - (n - 1) / 2) * .85, v = (hash2(x + j * 3.1, y) - .5) * .9, e = hash2(x * .7 + j, y * .3 + j * 2.7); arbol(x + tx * u - ty * v, y + ty * u + tx * v, e < .4 ? .75 + e : e < .75 ? 1.1 + e * .5 : .7 + e * .2, q < .34 ? (e < .6 ? 'flor' : 'mata') : q < .67 ? (e < .5 ? 'arbusto' : 'flor') : (e < .55 ? 'duranta' : 'mata')); } } });
  /* dentro del parque no crece nada silvestre: todo lo que hay se ha sembrado arriba o viene del mapa */
  W.noWild = (W.noWild || []).concat([MAIN_OUT, WEST_OUT, [[2652, 2902], [2669, 2902], [2683, 3016], [2664, 3016]]], OL.gob || []);   /* y la calzada de la calle 21, entre los dos sectores */
  OL.ready = true;
}

/* ───────── mallas ───────── */
const O0 = [2700, 2950];
class Buf {
  /* col: true (gris por vértice) o una función (x, y) → matiz, gris o [r, g, b]; o: origen de las coordenadas de textura */
  constructor(col, o) { this.pos = []; this.uv = []; this.idx = []; this.col = col ? [] : null; this.tone = typeof col === 'function' ? col : null; this.o = o || O0; }
  tint(x, y, c) { if (!this.col) return; if (this.tone) c = this.tone(x, y); if (c && c.length) this.col.push(c[0], c[1], c[2]); else { if (c == null) c = 1; this.col.push(c, c, c); } }
  v(x, y, z, s, c) { this.pos.push(x, z, -y); this.uv.push((x - this.o[0]) / s, (y - this.o[1]) / s); this.tint(x, y, c); return this.pos.length / 3 - 1; }
  w(x, y, z, u, v, c) { this.pos.push(x, z, -y); this.uv.push(u, v); this.tint(x, y, c); return this.pos.length / 3 - 1; }   /* con sus propias coordenadas de textura */
  mesh(mat, order) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); if (this.col) g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setIndex(this.idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = order || 0; return m; }
}
/* parche de Coons entre cuatro bordes (S y N de oeste a este; Wp y E de sur a norte), tendido sobre el terreno */
function patch(buf, S, N, Wp, E, step, dz, s, colf) {
  const nu = Math.max(2, Math.ceil(Math.max(plen(S), plen(N)) / step)), nv = Math.max(2, Math.ceil(Math.max(plen(Wp), plen(E)) / step)), base = buf.pos.length / 3, c00 = S[0], c10 = S[S.length - 1], c01 = N[0], c11 = N[N.length - 1];
  for (let j = 0; j <= nv; j++) { const v = j / nv, w = pat(Wp, v), e = pat(E, v); for (let i = 0; i <= nu; i++) { const u = i / nu, sp = pat(S, u), np = pat(N, u), f = k => (1 - v) * sp[k] + v * np[k] + (1 - u) * w[k] + u * e[k] - ((1 - u) * (1 - v) * c00[k] + u * (1 - v) * c10[k] + (1 - u) * v * c01[k] + u * v * c11[k]), x = f(0), y = f(1); buf.v(x, y, gz(x, y) + dz, s, colf ? colf(x, y) : 1); } }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i; buf.idx.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1); }
}
/* cinta entre dos desvíos laterales (izquierda > 0) a lo largo de una polilínea; ok[k] = false corta la cinta; dzR: otra cota para el borde derecho */
function strip(buf, P, oL, oR, dz, s, ok, dzR) {
  let prev = -1;
  for (let k = 0; k < P.length; k++) { if (ok && !ok(k)) { prev = -1; continue; } const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, xl = P[k][0] + nx * oL, yl = P[k][1] + ny * oL, xr = P[k][0] + nx * oR, yr = P[k][1] + ny * oR;
    const i = buf.v(xl, yl, gz(xl, yl) + dz, s, 1); buf.v(xr, yr, gz(xr, yr) + (dzR == null ? dz : dzR), s, 1); if (prev >= 0) buf.idx.push(prev, prev + 1, i + 1, prev, i + 1, i); prev = i; }
}
/* corona circular (r0 = 0: disco); con dz1, la cota va de dz en r0 a dz1 en r1 (r0 = r1: pared vertical) */
function disc(buf, cx, cy, r0, r1, dz, s, seg, ok, dz1) {
  const nr = Math.max(1, Math.ceil((r1 - r0) / 3.5));
  for (let a = 0; a < seg; a++) { const a0 = a / seg * Math.PI * 2, a1 = (a + 1) / seg * Math.PI * 2; if (ok && !ok(cx + Math.cos((a0 + a1) / 2) * (r0 + r1) / 2, cy + Math.sin((a0 + a1) / 2) * (r0 + r1) / 2)) continue;
    for (let q = 0; q < nr; q++) { const ra = lerp(r0, r1, q / nr), rb = lerp(r0, r1, (q + 1) / nr), P = [[ra, a0], [rb, a0], [rb, a1], [ra, a1]].map((e, i4) => { const x = cx + Math.cos(e[1]) * e[0], y = cy + Math.sin(e[1]) * e[0], f = r1 > r0 ? (e[0] - r0) / (r1 - r0) : (i4 === 1 || i4 === 2 ? 1 : 0); return buf.v(x, y, gz(x, y) + (dz1 == null ? dz : lerp(dz, dz1, f)), s, 1); }); buf.idx.push(P[0], P[1], P[2], P[0], P[2], P[3]); } }
}

export function buildOlaya() {
  if (!OL.ready) return;
  const g = new THREE.Group(); g.name = 'parque-olaya';
  const pav = tex(256, 256, (c, w, h) => { c.fillStyle = '#8f8a84'; c.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const j = (Math.random() - .5) * 34, hz = (x + y) & 1; c.fillStyle = `rgb(${222 + j},${214 + j},${208 + j})`; if (hz) c.fillRect(x * 16 + 1, y * 16 + 1, 14, 6.5), c.fillRect(x * 16 + 1, y * 16 + 9, 14, 6.5); else c.fillRect(x * 16 + 1, y * 16 + 1, 6.5, 14), c.fillRect(x * 16 + 9, y * 16 + 1, 6.5, 14); }
    for (let k = 0; k < 26; k++) { c.fillStyle = `rgba(60,48,40,${.04 + Math.random() * .07})`; c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, 14 + Math.random() * 30, 10 + Math.random() * 22, Math.random() * 3, 0, 7); c.fill(); } }); pav.wrapS = pav.wrapT = THREE.RepeatWrapping;
  /* pasto: hoja fina en varios verdes, algo de trébol y alguna hoja seca */
  const grass = tex(512, 512, (c, w, h) => { c.fillStyle = '#5c8a33'; c.fillRect(0, 0, w, h); for (let k = 0; k < 60; k++) { c.fillStyle = Math.random() < .5 ? 'rgba(44,80,30,.10)' : 'rgba(160,184,80,.10)'; c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, 30 + Math.random() * 60, 20 + Math.random() * 50, Math.random() * 3, 0, 7); c.fill(); }
    for (let k = 0; k < 26000; k++) { const x = Math.random() * w, y = Math.random() * h, j = Math.random(); c.strokeStyle = j < .4 ? 'rgba(42,82,30,.55)' : j < .8 ? 'rgba(112,156,58,.5)' : j < .94 ? 'rgba(164,180,84,.42)' : 'rgba(196,186,116,.4)'; c.lineWidth = .8 + Math.random() * .9; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (Math.random() - .5) * 5, y - 2 - Math.random() * 6); c.stroke(); }
    for (let k = 0; k < 90; k++) { const x = Math.random() * w, y = Math.random() * h; c.fillStyle = 'rgba(50,104,40,.5)'; for (let q = 0; q < 3; q++) { c.beginPath(); c.arc(x + Math.cos(q * 2.1) * 2.6, y + Math.sin(q * 2.1) * 2.6, 2.1, 0, 7); c.fill(); } }
    for (let k = 0; k < 46; k++) { c.fillStyle = `rgba(${150 + Math.random() * 50 | 0},${118 + Math.random() * 34 | 0},48,.55)`; c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, 3.2, 1.5, Math.random() * 3, 0, 7); c.fill(); } }); grass.wrapS = grass.wrapT = THREE.RepeatWrapping;
  /* adoquín de arcilla de 10 × 20 cm: en espina de pescado para los senderos y a soga para la plazoleta del Obelisco, con el color pieza a pieza */
  const pieza = () => { const r = Math.random(), j = (Math.random() - .5) * 12, q = r < .42 ? [170, 110, 92] : r < .72 ? [161, 102, 85] : r < .87 ? [180, 122, 103] : r < .97 ? [150, 97, 82] : [128, 90, 78]; return `rgb(${q[0] + j | 0},${q[1] + j * .8 | 0},${q[2] + j * .7 | 0})`; },
    mota = (c, w, h, n) => { for (let k = 0; k < n; k++) { c.fillStyle = Math.random() < .5 ? 'rgba(40,30,26,.11)' : 'rgba(255,238,222,.09)'; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); } };
  const ado = tex(512, 512, (c, w, h) => { const C = 32; c.fillStyle = '#5b4d44'; c.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = (x + y) & 3; if (d === 0) { c.fillStyle = pieza(); c.fillRect(x * C + 1, y * C + 1, 2 * C - 2, C - 2); if (x === 15) c.fillRect(-C + 1, y * C + 1, 2 * C - 2, C - 2); } else if (d === 2) { c.fillStyle = pieza(); c.fillRect(x * C + 1, y * C + 1, C - 2, 2 * C - 2); if (y === 15) c.fillRect(x * C + 1, -C + 1, C - 2, 2 * C - 2); } } mota(c, w, h, 6000); }); ado.wrapS = ado.wrapT = THREE.RepeatWrapping; ado.repeat.set(1.25, 1.25);
  const ladr = tex(512, 256, (c, w, h) => { c.fillStyle = '#5b4d44'; c.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) { const o = (r & 1) * 32; c.fillStyle = pieza(); c.fillRect(k * 64 + o + 1, r * 32 + 1, 62, 30); if (o && k === 7) c.fillRect(k * 64 + o + 1 - w, r * 32 + 1, 62, 30); } mota(c, w, h, 3000); }); ladr.wrapS = ladr.wrapT = THREE.RepeatWrapping;
  const tK = tex(128, 128, (c, w, h) => { c.fillStyle = '#8a887d'; c.fillRect(0, 0, w, h); for (let k = 0; k < 26; k++) { c.fillStyle = Math.random() < .6 ? `rgba(58,64,44,${.1 + Math.random() * .2})` : `rgba(226,222,210,${.08 + Math.random() * .12})`; c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, 4 + Math.random() * 16, 3 + Math.random() * 10, Math.random() * 3, 0, 7); c.fill(); } mota(c, w, h, 900); }); tK.wrapS = tK.wrapT = THREE.RepeatWrapping;
  const tSol = tex(512, 512, (c, w, h) => { const o = w / 2, m = w / (2 * R_SOL); c.fillStyle = '#d2a089'; c.fillRect(0, 0, w, h); mota(c, w, h, 5000); c.strokeStyle = 'rgba(120,80,64,.22)'; c.lineWidth = 1.5; for (let r = 5.5; r < R_SOL; r += .5) { c.beginPath(); c.arc(o, o, r * m, 0, 7); c.stroke(); }
    c.fillStyle = '#e6d6a8'; c.beginPath(); for (let k = 0; k < 28; k++) { const a = k * Math.PI / 14, r = (k & 1 ? 2.9 : 4.9) * m; c.lineTo(o + Math.cos(a) * r, o + Math.sin(a) * r); } c.closePath(); c.fill(); c.strokeStyle = 'rgba(140,110,70,.6)'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#cfc8b4'; c.beginPath(); c.arc(o, o, 1.7 * m, 0, 7); c.fill(); c.strokeStyle = 'rgba(96,88,72,.6)'; for (const r of [1.7, 1.1, .5]) { c.beginPath(); c.arc(o, o, r * m, 0, 7); c.stroke(); }
    for (let k = 0; k < 60; k++) { c.fillStyle = `rgba(70,56,46,${.03 + Math.random() * .06})`; c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, 8 + Math.random() * 34, 6 + Math.random() * 22, Math.random() * 3, 0, 7); c.fill(); } });
  /* matices a gran escala, por vértice: prado más o menos seco, y adoquín con sus parches de humedad */
  const tone = (x, y) => { const d = clamp(vnoise(x / 15 + 11, y / 15 + 3) * 3 - .55, 0, 1), t = .88 + vnoise(x / 26 + 3.1, y / 26 + 7.7) * .22 + vnoise(x / 7, y / 7) * .09; return [t * (1 + d * .2), t * (1 + d * .04), t * (1 - d * .28)]; },
    toneAdo = (x, y) => { const d = clamp(vnoise(x / 13 + 5, y / 13 + 2) * 3 - .5, 0, 1), t = .95 + vnoise(x / 9 + 1.7, y / 9 + 4.2) * .14 + vnoise(x / 2.3 + 9, y / 2.3) * .07; return [t * (1 - d * .17), t * (1 - d * .1), t * (1 - d * .13)]; };
  const flatM = (o, f, u) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: u }, o));
  const mLawn = flatM({ map: grass, vertexColors: true, roughness: 1 }, -1, -3), mAdo = flatM({ map: ado, vertexColors: true }, -3, -8), mCourt = flatM({ map: pav, color: 0x6f6f72 }, -2, -5), mPink = flatM({ map: pav, color: 0xd6a48e }, -2, -5), mTan = flatM({ map: pav, color: 0xd9bd8f }, -3, -8), mPad = flatM({ map: pav, color: 0xa9a8a3 }, -2, -5), mKerb = flatM({ map: tK }, -4, -11);
  /* prados */
  { const b = new Buf(tone); for (const L of [OL.lawnM, OL.lawnW]) if (L) patch(b, L.S, L.N, L.Wp, L.E, 5, .05, 7); g.add(b.mesh(mLawn, 1)); }
  /* patio de la Estación y explanada de la Gobernación */
  if (OL.court) { const b = new Buf(), Q = OL.court; patch(b, [Q[0], Q[1]], [Q[3], Q[2]], [Q[0], Q[3]], [Q[1], Q[2]], 6, .09, 2.4); g.add(b.mesh(mCourt, 2)); }
  if (OL.atrio) { const b = new Buf(toneAdo), Q = OL.atrio; patch(b, [Q[0], Q[1]], [Q[3], Q[2]], [Q[0], Q[3]], [Q[1], Q[2]], 3, .13, 2); g.add(b.mesh(mAdo, 3)); }
  if (OL.pad) { const b = new Buf(), Q = OL.pad; patch(b, [Q[0], Q[1]], [Q[3], Q[2]], [Q[0], Q[3]], [Q[1], Q[2]], 6, .09, 2.4); g.add(b.mesh(mPad, 2)); }
  if (OL.gob) { const b = new Buf(); for (const Q of OL.gob) patch(b, [Q[0], Q[1]], [Q[3], Q[2]], [Q[0], Q[3]], [Q[1], Q[2]], 6, .1, 2.4); g.add(b.mesh(mPink, 2)); }
  /* senderos, plazoletas y bordillos */
  { const b = new Buf(toneAdo), kb = new Buf(), KZ = .2;
    OL.paths.forEach((p, w) => { const P = p.p, okP = k => p.ok[k]; strip(b, P, p.hw, -p.hw, .13, 2, okP); for (const e of [0, P.length - 1]) if (p.ok[e]) disc(b, P[e][0], P[e][1], 0, p.hw, .13, 2, 12);
      /* bordillo de concreto, estrecho y resaltado, como en las fotos: canto de arriba y sus dos caras */
      for (const sd of [1, -1]) { const o = (p.hw + .07) * sd, okK = k => { if (!p.ok[k]) return false; const a = P[Math.max(0, k - 1)], c = P[Math.min(P.length - 1, k + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, x = P[k][0] - (c[1] - a[1]) / l * o, y = P[k][1] + (c[0] - a[0]) / l * o; return !paved(x, y, w, .02); };
        strip(kb, P, o + .07, o - .07, KZ, 2, okK); strip(kb, P, o - .07 * sd, o - .07 * sd, KZ, 2, okK, .12); strip(kb, P, o + .07 * sd, o + .07 * sd, KZ, 2, okK, .03); } });
    disc(b, NINA[0], NINA[1], R_NINA - 2, R_NINA + 2, .13, 2, 48);
    /* plazoleta del sol: el dibujo que se ve en la foto de satélite (estrella clara de catorce puntas sobre el piso salmón, con su redondel en el centro) */
    { const bs = new Buf(false, [SOL[0] - R_SOL, SOL[1] - R_SOL]); disc(bs, SOL[0], SOL[1], 0, R_SOL, .14, 2 * R_SOL, 40); g.add(bs.mesh(flatM({ map: tSol }, -3, -8), 3)); }
    const libreK = (x, y) => { for (const p of OL.paths) if (dpoly(x, y, p.p) < p.hw + .05) return false; return true; };
    const aroK = (c, r, wk, seg) => { disc(kb, c[0], c[1], Math.min(r, r + wk), Math.max(r, r + wk), KZ, 2, seg, libreK); disc(kb, c[0], c[1], r, r, .12, 2, seg, libreK, KZ); disc(kb, c[0], c[1], r + wk, r + wk, KZ, 2, seg, libreK, .03); };
    aroK(OB, R_OB, .14, 96); aroK(NINA, R_NINA + 2, .14, 96); aroK(NINA, R_NINA - 2, -.14, 72); aroK(SOL, R_SOL, .14, 72);
    g.add(b.mesh(mAdo, 3)); g.add(kb.mesh(mKerb, 4)); }
  /* ── piezas ── */
  const grp = new THREE.Group(), flat = geo => { const q = geo.index ? geo.toNonIndexed() : geo; q.computeVertexNormals(); return q; };
  const put = (geo, mat, x, y, z, cast) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, z, -y); m.castShadow = cast !== false; m.receiveShadow = true; grp.add(m); return m; };
  const mConc = new THREE.MeshStandardMaterial({ color: 0xc9c6bc, roughness: .9 }), mBrick = new THREE.MeshStandardMaterial({ color: 0x9a4d3a, roughness: .9 }), mBlack = new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: .22, metalness: .35, envMapIntensity: 1.2 }), mStone = new THREE.MeshStandardMaterial({ color: 0xb6b1a4, roughness: .9 }), mWater = new THREE.MeshStandardMaterial({ color: 0x4a7a78, roughness: .1, metalness: .1, envMapIntensity: 1.3 }),
    mBronze = new THREE.MeshStandardMaterial({ color: 0x3d463a, roughness: .5, metalness: .75, envMapIntensity: 1 }), mCorten = new THREE.MeshStandardMaterial({ color: 0x5e3b27, roughness: .85, metalness: .35 }), mWood = new THREE.MeshStandardMaterial({ color: 0x6f4b2e, roughness: .8 }), mIron = new THREE.MeshStandardMaterial({ color: 0x3a3d40, roughness: .6, metalness: .5 }), mPole = new THREE.MeshStandardMaterial({ color: 0x8c9094, roughness: .5, metalness: .6 }),
    mSoil = new THREE.MeshStandardMaterial({ color: 0x55802f, roughness: 1 }), mHedge = new THREE.MeshStandardMaterial({ color: 0xa3ad3a, roughness: 1 }), mGlow = new THREE.MeshStandardMaterial({ color: 0xeeeadf, roughness: .4, emissive: 0xffe3b4, emissiveIntensity: 0 });
  mGlow.userData.night = 2.4;
  /* canchas del sector occidental, pintadas como en la foto de satélite: la de baloncesto, gris azulada con las zonas de tres puntos en naranja y la
     botella azul; la múltiple, de concreto claro con las áreas gris azuladas y el círculo central naranja. Tableros y arcos son estimados */
  { const pinta = bk => tex(256, 512, (c, w, h) => { const sx = w / (bk ? 15 : 16), sy = h / (bk ? 28 : 24), R = bk ? 6.3 : 5.5, rc = bk ? 1.8 : 2.4; c.fillStyle = bk ? '#77849b' : '#cbb994'; c.fillRect(0, 0, w, h); c.strokeStyle = '#f1efe6'; c.lineWidth = 3;
      for (const e of [0, 1]) { c.save(); c.translate(w / 2, e ? h : 0); if (e) c.scale(1, -1); c.fillStyle = bk ? '#d5583a' : '#7d8ca6'; c.beginPath(); c.ellipse(0, 0, R * sx, R * sy, 0, 0, Math.PI); c.fill(); c.stroke(); if (bk) { c.fillStyle = '#3e5fa3'; c.fillRect(-1.8 * sx, 0, 3.6 * sx, 5.8 * sy); c.strokeRect(-1.8 * sx, 0, 3.6 * sx, 5.8 * sy); c.beginPath(); c.ellipse(0, 5.8 * sy, 1.8 * sx, 1.8 * sy, 0, 0, Math.PI); c.stroke(); } else c.strokeRect(-1.5 * sx, 0, 3 * sx, .2 * sy); c.restore(); }
      c.fillStyle = '#e0653a'; c.beginPath(); c.ellipse(w / 2, h / 2, rc * sx, rc * sy, 0, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke(); c.strokeRect(3, 3, w - 6, h - 6);
      for (let k = 0; k < 70; k++) { c.fillStyle = `rgba(${Math.random() < .6 ? '40,40,44' : '236,232,224'},${.03 + Math.random() * .06})`; c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, 6 + Math.random() * 30, 5 + Math.random() * 22, Math.random() * 3, 0, 7); c.fill(); } for (let k = 0; k < 5000; k++) { c.fillStyle = Math.random() < .5 ? 'rgba(30,30,34,.10)' : 'rgba(250,246,238,.09)'; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); } });
    const mTab = new THREE.MeshStandardMaterial({ color: 0xf0efe9, roughness: .7 }), mAro = new THREE.MeshStandardMaterial({ color: 0xd8632e, roughness: .6, metalness: .3 }), dd = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    for (let zi = 0; zi < (W.nz || 0); zi++) if (W.zT[zi] >= 2 && W.zT[zi] <= 5 && W.zN[zi] === 4 && W.zCx[zi] > 2540 && W.zCx[zi] < 2610 && W.zCy[zi] > 2930 && W.zCy[zi] < 3000) { let Q = []; for (let k = 0; k < 4; k++) Q.push([W.ZV[(W.zO[zi] + k) * 2], W.ZV[(W.zO[zi] + k) * 2 + 1]]); if (dd(Q[0], Q[1]) > dd(Q[1], Q[2])) Q = [Q[1], Q[2], Q[3], Q[0]];
      const bk = W.zCx[zi] < 2576, bq = new Buf(), NU = 3, NV = 6, zc = W.zZ[zi] + .25,   /* la ciudad tiende estas canchas en una plataforma plana, 22 cm sobre su cota: la pintura va encima */
         pt = (u, v) => [lerp(lerp(Q[0][0], Q[1][0], u), lerp(Q[3][0], Q[2][0], u), v), lerp(lerp(Q[0][1], Q[1][1], u), lerp(Q[3][1], Q[2][1], u), v)];
      for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const q = pt(i / NU, j / NV); bq.w(q[0], q[1], Math.max(zc, gz(q[0], q[1]) + .13), i / NU, j / NV); } for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i; bq.idx.push(a, a + 1, a + NU + 2, a, a + NU + 2, a + NU + 1); } g.add(bq.mesh(flatM({ map: pinta(bk) }, -3, -8), 3));
      const A = pt(.5, 0), B = pt(.5, 1), l = dd(A, B) || 1, dx = (B[0] - A[0]) / l, dy = (B[1] - A[1]) / l, yaw = Math.atan2(dy, dx);
      for (const [e, s] of [[A, 1], [B, -1]]) { const px = e[0] - dx * s * .7, py = e[1] - dy * s * .7, z = Math.max(zc, gz(e[0], e[1]) + .13), R = (geo, mat, a, hh, o) => { const m = put(geo, mat, px + dx * s * a - dy * (o || 0), py + dy * s * a + dx * (o || 0), z + hh); m.rotation.y = yaw; return m; };
        if (bk) { R(new THREE.BoxGeometry(.14, 3.3, .14), mPole, 0, 1.65); R(new THREE.BoxGeometry(1.5, .1, .1), mPole, .7, 3.25); R(new THREE.BoxGeometry(.05, 1.05, 1.8), mTab, 1.45, 3.4); const ar = R(new THREE.TorusGeometry(.23, .018, 6, 16).rotateX(Math.PI / 2), mAro, 1.45 + .26, 3.05); ar.castShadow = false; }
        else { for (const o of [-1.5, 1.5]) R(new THREE.BoxGeometry(.08, 2, .08), mTab, .7, 1, o); R(new THREE.BoxGeometry(.08, .08, 3.08), mTab, .7, 2.02); R(new THREE.BoxGeometry(.1, 1.2, .1), mPole, .7, 2.6); R(new THREE.BoxGeometry(.05, .9, 1.2), mTab, .82, 3.05); const ar = R(new THREE.TorusGeometry(.23, .018, 6, 16).rotateX(Math.PI / 2), mAro, 1.08, 2.85); ar.castShadow = false; } } } }
  /* Obelisco, sobre la foto esférica de octubre de 2022 tomada encima del zócalo: cúpula rebajada de concreto de 9,2 m, con el borde a medio
     metro del suelo, el nombre «JOSÉ FRANCISCO PEREIRA MARTÍNEZ» en letras de molde junto al canto (lo único que se alcanza a leer en la foto)
     y una cruz de losas claras al pie del fuste negro; alrededor, faldones de ladrillo en rampa y cuñas de prado (tres y tres: su reparto es
     estimado), y la plazoleta, con el ladrillo a soga en hiladas concéntricas */
  { const x0 = OB[0], y0 = OB[1], z = gz(x0, y0) + .13, RD = 4.6, RF = 6.5, HR = .52, HC = .98, giro = Math.PI / 4 + .12, hD = r => HR + (HC - HR) * (1 - Math.pow(r / RD, 1.6));
    const tD = tex(1024, 1024, (c, w, h) => { const m = w / (2 * RD), cx = w / 2, cy = h / 2; c.fillStyle = '#a9a69b'; c.fillRect(0, 0, w, h);
      for (let k = 0; k < 260; k++) { c.fillStyle = `rgba(${Math.random() < .7 ? '70,66,56' : '236,232,222'},${.03 + Math.random() * .07})`; c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, 8 + Math.random() * 46, 6 + Math.random() * 30, Math.random() * 3, 0, 7); c.fill(); }
      for (let k = 0; k < 9000; k++) { c.fillStyle = Math.random() < .5 ? 'rgba(60,56,50,.12)' : 'rgba(245,242,232,.12)'; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      c.strokeStyle = 'rgba(64,60,54,.5)'; c.lineWidth = 2; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + .5; c.beginPath(); c.moveTo(cx + Math.cos(a) * 1.5 * m, cy + Math.sin(a) * 1.5 * m); c.lineTo(cx + Math.cos(a) * RD * m, cy + Math.sin(a) * RD * m); c.stroke(); }
      /* cruz de losas y cuadro de piedra gris al pie del fuste, con su mismo giro */
      c.save(); c.translate(cx, cy); c.rotate(-.12); c.fillStyle = '#cbb991'; c.fillRect(-.78 * m, -3.1 * m, 1.56 * m, 6.2 * m); c.fillRect(-3.1 * m, -.78 * m, 6.2 * m, 1.56 * m); c.strokeStyle = 'rgba(90,80,60,.5)'; c.strokeRect(-.78 * m, -3.1 * m, 1.56 * m, 6.2 * m); c.strokeRect(-3.1 * m, -.78 * m, 6.2 * m, 1.56 * m);
      for (let k = 0; k < 40; k++) { c.fillStyle = `rgba(110,96,70,${.04 + Math.random() * .08})`; const q = Math.random() < .5, u = (Math.random() - .5) * 6 * m, v = (Math.random() - .5) * 1.4 * m; c.beginPath(); c.ellipse(q ? u : v, q ? v : u, 10 + Math.random() * 30, 8 + Math.random() * 18, Math.random() * 3, 0, 7); c.fill(); }
      c.fillStyle = '#a3a29c'; c.fillRect(-m, -m, 2 * m, 2 * m); c.strokeStyle = 'rgba(60,58,54,.6)'; c.strokeRect(-m, -m, 2 * m, 2 * m); c.beginPath(); c.moveTo(0, -m); c.lineTo(0, m); c.moveTo(-m, 0); c.lineTo(m, 0); c.stroke(); c.restore();
      c.strokeStyle = 'rgba(70,66,58,.7)'; c.lineWidth = 3; c.beginPath(); c.arc(cx + Math.sin(1.05) * 2.7 * m, cy - Math.cos(1.05) * 2.7 * m, .3 * m, 0, 7); c.stroke();   /* tapa redonda */
      /* el nombre, para leerlo desde fuera mirando al fuste: arranca al nornoroeste y da la vuelta por el occidente hasta el sursuroeste */
      const txt = 'JOSÉ FRANCISCO PEREIRA MARTÍNEZ'; c.font = '700 54px "Barlow Condensed","Arial Narrow",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (let i = 0; i < txt.length; i++) { const be = (340 - i * 4.13) * Math.PI / 180; c.save(); c.translate(cx + Math.sin(be) * 3.93 * m, cy - Math.cos(be) * 3.93 * m); c.rotate(be + Math.PI); c.fillStyle = 'rgba(244,240,230,.5)'; c.fillText(txt[i], 2, 2); c.fillStyle = 'rgba(74,68,58,.82)'; c.fillText(txt[i], 0, 0); c.restore(); } });
    const bd = new Buf(), RS = [0, 1.1, 2.2, 3.3, 4.1, RD], NS = 56; for (const r of RS) for (let i = 0; i <= NS; i++) { const a = i / NS * Math.PI * 2, x = x0 + Math.cos(a) * r, y = y0 + Math.sin(a) * r; bd.w(x, y, z + hD(r), .5 + (x - x0) / (2 * RD), .5 + (y - y0) / (2 * RD)); }
    for (let j = 0; j < RS.length - 1; j++) for (let i = 0; i < NS; i++) { const a = j * (NS + 1) + i, b = a + NS + 1; bd.idx.push(a, b, b + 1, a, b + 1, a + 1); }
    const md = bd.mesh(new THREE.MeshStandardMaterial({ map: tD, roughness: .9 }), 0); md.castShadow = true; g.add(md);
    const mConcO = new THREE.MeshStandardMaterial({ color: 0x9c9a8f, roughness: .95, side: THREE.DoubleSide }); put(new THREE.CylinderGeometry(RD, RD, .08, 64, 1, true), mConc, x0, y0, z + HR - .04); put(new THREE.CylinderGeometry(RD - .13, RD - .1, HR, 64, 1, true), mConcO, x0, y0, z + HR / 2 - .07);
    const sh = flat(new THREE.CylinderGeometry(.52, .84, 8.4, 4, 1).rotateY(giro)), tip = flat(new THREE.ConeGeometry(.52, 1.15, 4, 1).rotateY(giro)); put(flat(new THREE.CylinderGeometry(.94, .98, .16, 4, 1).rotateY(giro)), mBlack, x0, y0, z + HC + .08); put(sh, mBlack, x0, y0, z + HC + .16 + 4.2); put(tip, mBlack, x0, y0, z + HC + .16 + 8.4 + .575);
    /* faldones de ladrillo (al norte, al estesudeste y al oestesudoeste), con sus costados de concreto, y cuñas de prado entre ellos */
    const bl = new Buf(toneAdo), bg = new Buf(tone), bw = new Buf(), NT = 22, n = 10;
    for (let s3 = 0; s3 < 3; s3++) { const b0 = (s3 * 120 - 30) * Math.PI / 180, b1 = b0 + Math.PI / 3, b2 = b0 + Math.PI * 2 / 3; let base = bl.pos.length / 3;
      for (let i = 0; i <= n; i++) { const be = lerp(b0, b1, i / n), cs = Math.sin(be), cc = Math.cos(be), u = be / (2 * Math.PI) * NT; bl.w(x0 + cs * RD, y0 + cc * RD, z + HR - .03, u, 0); bl.w(x0 + cs * RF, y0 + cc * RF, z + .02, u, 2.5); }
      for (let i = 0; i < n; i++) { const a = base + i * 2; bl.idx.push(a, a + 3, a + 1, a, a + 2, a + 3); }
      for (const be of [b0, b1]) { const cs = Math.sin(be), cc = Math.cos(be), a = bw.v(x0 + cs * RD, y0 + cc * RD, z - .12, 2, 1); bw.v(x0 + cs * RD, y0 + cc * RD, z + HR - .03, 2, 1); bw.v(x0 + cs * RF, y0 + cc * RF, z + .02, 2, 1); bw.v(x0 + cs * RF, y0 + cc * RF, z - .12, 2, 1); bw.idx.push(a, a + 1, a + 2, a, a + 2, a + 3); }
      base = bg.pos.length / 3; for (let i = 0; i <= n; i++) { const be = lerp(b1, b2, i / n), cs = Math.sin(be), cc = Math.cos(be); bg.v(x0 + cs * (RD - .14), y0 + cc * (RD - .14), z - .02, 7); bg.v(x0 + cs * RF, y0 + cc * RF, z - .02, 7); }
      for (let i = 0; i < n; i++) { const a = base + i * 2; bg.idx.push(a, a + 3, a + 1, a, a + 2, a + 3); } }
    /* plazoleta: cinco coronas de ocho hiladas, cada una con su número entero de ladrillos */
    const bp = new Buf(toneAdo), NB = 5, NG = 72; for (let j = 0; j < NB; j++) { const ra = RF + (R_OB - RF) * j / NB, rb = RF + (R_OB - RF) * (j + 1) / NB, nt = Math.round(Math.PI * (ra + rb) / 1.6), b0 = bp.pos.length / 3;
      for (let i = 0; i <= NG; i++) { const a = i / NG * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a); for (const [r, v] of [[ra, j], [rb, j + 1]]) { const x = x0 + cs * r, y = y0 + sn * r; bp.w(x, y, gz(x, y) + .15, i / NG * nt, v); } }
      for (let i = 0; i < NG; i++) { const a = b0 + i * 2; bp.idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } }
    const mLadr = flatM({ map: ladr, vertexColors: true }, -3, -8); g.add(bl.mesh(mLadr, 3)); g.add(bp.mesh(mLadr, 3)); g.add(bg.mesh(mLawn, 1)); g.add(bw.mesh(mConcO, 0)); }
  /* materas redondas de ladrillo pintado de rojo, con el pasto dentro y su palma */
  { const mMat = new THREE.MeshStandardMaterial({ color: 0xa9493c, roughness: .9 }), gM1 = new THREE.CylinderGeometry(1.45, 1.48, .42, 28, 1, true), gM2 = new THREE.RingGeometry(1.2, 1.45, 28).rotateX(-Math.PI / 2), gM3 = new THREE.CylinderGeometry(1.2, 1.2, .04, 28);
    for (const q of OL.planters || []) { const z = gz(q[0], q[1]) + .13; put(gM1, mMat, q[0], q[1], z + .21); put(gM2, mMat, q[0], q[1], z + .42, false); put(gM3, mSoil, q[0], q[1], z + .37, false); } }
  /* figura de bronce sencilla: túnica, torso, cabeza y brazos */
  const figure = (x, y, z, s, mat, pose) => { put(new THREE.CylinderGeometry(.13 * s, .25 * s, .95 * s, 10), mat, x, y, z + .475 * s); const t = put(new THREE.SphereGeometry(1, 12, 10), mat, x, y, z + 1.2 * s); t.scale.set(.2 * s, .33 * s, .15 * s); put(new THREE.SphereGeometry(.115 * s, 10, 8), mat, x, y, z + 1.63 * s);
    for (const sd of [-1, 1]) { const up = pose === 2 || (pose === 1 && sd > 0), arm = put(new THREE.CylinderGeometry(.045 * s, .04 * s, .62 * s, 6), mat, x + sd * (up ? .2 : .25) * s, y, z + (up ? 1.52 : 1.12) * s); arm.rotation.z = sd * (up ? -.5 : .16); } };
  /* Niña con Ánfora, sobre la foto esférica de octubre de 2022: no es una fuente con agua, sino un arriate redondo de muro bajo, sembrado de pasto, con un pedestal claro y alto, la basa de bronce y la niña con el cántaro al hombro */
  { const x = NINA[0], y = NINA[1], z = gz(x, y) + .05, RB = 3.0, mPed = new THREE.MeshStandardMaterial({ color: 0xd9d3c1, roughness: .9 }), q4 = (r0, r1, hh) => flat(new THREE.CylinderGeometry(r0, r1, hh, 4, 1).rotateY(Math.PI / 4));
    put(new THREE.CylinderGeometry(RB, RB + .06, .46, 40, 1, true), mStone, x, y, z + .23); put(new THREE.RingGeometry(RB - .36, RB, 40).rotateX(-Math.PI / 2), mStone, x, y, z + .46, false); put(new THREE.CylinderGeometry(RB - .36, RB - .36, .04, 40), mSoil, x, y, z + .4, false);
    put(q4(.72, .78, .22), mPed, x, y, z + .42 + .11); put(q4(.46, .62, 1.9), mPed, x, y, z + .64 + .95); put(q4(.56, .5, .12), mPed, x, y, z + 2.54 + .06);
    put(new THREE.CylinderGeometry(.26, .32, .12, 14), mBronze, x, y, z + 2.72); put(new THREE.CylinderGeometry(.15, .24, .42, 14), mBronze, x, y, z + 2.99); put(new THREE.CylinderGeometry(.25, .17, .1, 14), mBronze, x, y, z + 3.25);
    figure(x, y, z + 3.3, .8, mBronze, 1); const jar = put(new THREE.SphereGeometry(1, 10, 8), mBronze, x + .244, y, z + 3.3 + 1.373); jar.scale.set(.126, .185, .126); }   /* la niña mide 1,4 m: 4,7 m con el pedestal */
  /* Diana de Gabies, junto a la estación del Megacable */
  { const x = DIANA[0], y = DIANA[1], z = gz(x, y) + .06; put(new THREE.BoxGeometry(1.5, .25, 1.5), mStone, x, y, z + .125); put(new THREE.BoxGeometry(.95, 1.3, .95), mStone, x, y, z + .9); put(new THREE.BoxGeometry(1.12, .14, 1.12), mStone, x, y, z + 1.62); figure(x, y, z + 1.69, 1.08, mBronze, 1); }
  /* La Fundación (explanada de la Gobernación): cinco figuras altas de acero corten, con el brazo en alto */
  { const z = gz(FUND[0], FUND[1]) + .1, a = .38, bed = put(new THREE.BoxGeometry(9.6, .3, 2.6), mBrick, FUND[0], FUND[1], z + .15); bed.rotation.y = a;
    for (let k = 0; k < 5; k++) { const u = (k - 2) * 1.75, x = FUND[0] + Math.cos(a) * u, y = FUND[1] + Math.sin(a) * u, h = 4.6 + ((k * 3) % 4) * .45, body = put(flat(new THREE.CylinderGeometry(.17, .5, h, 4, 1)), mCorten, x, y, z + .3 + h / 2); body.scale.z = .3; body.rotation.y = a + (k % 2 ? .25 : -.2);
      const head = put(new THREE.SphereGeometry(.2, 8, 6), mCorten, x, y, z + .3 + h + .22); head.scale.z = .5; const arm = put(new THREE.BoxGeometry(.09, 1.9, .05), mCorten, x + Math.cos(a) * .35, y + Math.sin(a) * .35, z + .3 + h - .1); arm.rotation.y = a; arm.rotation.z = -.5 - (k % 3) * .22; } }
  /* seto amarillo (duranta) al borde norte del patio, con la entrada frente al Obelisco */
  /* (el seto del patio se recorta más abajo, con la misma hoja que los de la calle 19) */
  /* bancas y faroles a lo largo de los senderos */
  /* banca de listones sobre costados de fundición, con apoyabrazos; farol de fuste cónico con brazo y luminaria */
  const gList = new THREE.BoxGeometry(1.8, .03, .1), gResp = new THREE.BoxGeometry(1.8, .1, .03), gPata = new THREE.BoxGeometry(.05, .45, .06), gPataT = new THREE.BoxGeometry(.05, .96, .06), gBrazo = new THREE.BoxGeometry(.05, .04, .52), gTrav = new THREE.BoxGeometry(.05, .05, .46);
  const lamps = [], bench = (x, y, a) => { const b = new THREE.Group(), z = gz(x, y) + .1, add = (geo, mat, dx, dy, dz, rx) => { const m = new THREE.Mesh(geo, mat); m.position.set(dx, dz, -dy); if (rx) m.rotation.x = rx; m.castShadow = true; m.receiveShadow = true; b.add(m); };
    for (let q = 0; q < 4; q++) add(gList, mWood, 0, .16 - q * .115, .45); for (let q = 0; q < 3; q++) add(gResp, mWood, 0, -.26 - q * .032, .6 + q * .13, .24);
    for (const dx of [-.8, .8]) { add(gPata, mIron, dx, .17, .225); add(gPataT, mIron, dx, -.27, .47, .2); add(gBrazo, mIron, dx, -.04, .68); add(gTrav, mIron, dx, -.04, .41); } add(gTrav, mIron, 0, -.04, .41); b.position.set(x, z, -y); b.rotation.y = a; grp.add(b); };
  const gFuste = new THREE.CylinderGeometry(.05, .085, 6.2, 10), gCuello = new THREE.CylinderGeometry(.1, .13, .9, 10), gAnillo = new THREE.CylinderGeometry(.075, .075, .08, 10), gBrazoF = new THREE.BoxGeometry(.9, .05, .06), gLum = new THREE.BoxGeometry(.62, .08, .27), gLente = new THREE.BoxGeometry(.5, .025, .2);
  const lamp = (x, y, a) => { const z = gz(x, y) + .1, c = Math.cos(a), s = Math.sin(a); put(new THREE.CylinderGeometry(.17, .19, .1, 10), mPole, x, y, z + .05, false); put(gCuello, mPole, x, y, z + .5); put(gFuste, mPole, x, y, z + 3.1); put(gAnillo, mPole, x, y, z + 5.2, false);
    const br = put(gBrazoF, mPole, x + c * .4, y + s * .4, z + 6.32); br.rotation.y = a; br.rotation.z = .3; const hd = put(gLum, mPole, x + c * 1.05, y + s * 1.05, z + 6.47); hd.rotation.y = a; const gl = put(gLente, mGlow, x + c * 1.05, y + s * 1.05, z + 6.42, false); gl.rotation.y = a; lamps.push([x + c * 1.05, y + s * 1.05, z]); };
  OL.paths.forEach((p, w) => { const P = p.p, L = (P.length - 1) * 2; if (L < 24 || p.hw < 1.5) return; let side = w % 2 ? 1 : -1;
    for (let d = 9; d < L - 6; d += 16) { const k = Math.round(d / 2), a = P[Math.max(0, k - 1)], c = P[Math.min(P.length - 1, k + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, tx = (c[0] - a[0]) / l, ty = (c[1] - a[1]) / l, isLamp = Math.round((d - 9) / 16) % 2 === 0, o = (p.hw + (isLamp ? .75 : .65)) * side, x = P[k][0] - ty * o, y = P[k][1] + tx * o;
      if (!p.ok[k] || paved(x, y, w, .9) || nearest(x, y, 9.6) || inBld(x, y, 1.2)) continue; const rd = roadNear(x, y, 6); if (rd && rd.d < 1) continue;
      if (isLamp) lamp(x, y, Math.atan2(-tx * side, ty * side)); else { bench(x, y, Math.atan2(ty, tx) + (side > 0 ? Math.PI : 0)); if (((OL.nb = (OL.nb || 0) + 1) & 1) === 0) (OL.bins = OL.bins || []).push([x + tx * 1.45, y + ty * 1.45]); } side = -side; } });
  for (let k = 0; k < 4; k++) { const an = k * Math.PI / 2 + .62, x = OB[0] + Math.cos(an) * (R_OB + 1.1), y = OB[1] + Math.sin(an) * (R_OB + 1.1); if (!paved(x, y, -1, .6)) lamp(x, y, an + Math.PI); }
  /* ── lo que añaden las fotos: setos, báculos, mástil de luz, banderas, materas y canecas ── */
  const hojas = tex(256, 256, (c, w, h) => { c.fillStyle = '#7d942c'; c.fillRect(0, 0, w, h); for (let k = 0; k < 5200; k++) { const j = Math.random(); c.fillStyle = j < .3 ? 'rgba(74,98,28,.7)' : j < .7 ? 'rgba(160,184,58,.75)' : 'rgba(206,214,96,.7)'; c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 1.2 + Math.random() * 1.6, Math.random() * 3.14, 0, 7); c.fill(); } }); hojas.wrapS = hojas.wrapT = THREE.RepeatWrapping;
  const mSeto = new THREE.MeshStandardMaterial({ map: hojas, roughness: 1 }), mNegro = new THREE.MeshStandardMaterial({ color: 0x1c1d1f, roughness: .55, metalness: .5 }), mTerra = new THREE.MeshStandardMaterial({ color: 0xa8623f, roughness: .9 }), mVerde = new THREE.MeshStandardMaterial({ color: 0x2f5d3a, roughness: .6, metalness: .3 });
  /* seto recortado a lo largo de una polilínea: sección de lomo redondo, algo desigual, con la hoja menuda de la duranta */
  const seto = (P, w, h) => { if (P.length < 2) return; const pos = [], uv = [], idx = [], S = [[-w / 2, -.1, 0], [-w / 2, h * .72, .8], [-w / 2 + .2, h * .95, 1.05], [0, h, 1.5], [w / 2 - .2, h * .95, 1.95], [w / 2, h * .72, 2.2], [w / 2, -.1, 3]], m = S.length;
    P.forEach((q, k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, z0 = gz(q[0], q[1]) + .1, e = k === 0 || k === P.length - 1 ? .5 : 1;
      for (const sc of S) { const x = q[0] + nx * sc[0], y = q[1] + ny * sc[0], j = 1 + vnoise(x * 1.7, y * 1.7) * .16; pos.push(x, z0 + (sc[1] > 0 ? sc[1] * j * e : sc[1]), -y); uv.push(k * .9, sc[2] * .6); } });
    for (let k = 0; k < P.length - 1; k++) for (let c = 0; c < m - 1; c++) { const a = k * m + c, b = a + m; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g2.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g2.setIndex(idx); g2.computeVertexNormals(); const me = new THREE.Mesh(g2, mSeto); me.castShadow = true; me.receiveShadow = true; grp.add(me); };
  if (OL.st) { const { at, Lh, Dh } = OL.st; for (const [u0, u1] of [[-Lh - 13.5, -2.5], [6.5, Lh + 15.5]]) { const S = []; for (let u = u0; u < u1; u += 2) S.push(at(u, Dh + 16)); S.push(at(u1, Dh + 16)); seto(S, 1.25, .9); } }
  /* farol de báculo, negro, con el brazo en arco y la linterna colgada (calle 19) */
  const baculo = (x, y, a) => { const z = gz(x, y) + .1, R = .42, cx = x + Math.cos(a) * R, cy = y + Math.sin(a) * R, lx = x + Math.cos(a) * R * 2, ly = y + Math.sin(a) * R * 2; put(new THREE.CylinderGeometry(.1, .13, .5, 8), mNegro, x, y, z + .25, false); put(new THREE.CylinderGeometry(.045, .07, 4.4, 8), mNegro, x, y, z + 2.2);
    const arc = put(new THREE.TorusGeometry(R, .03, 6, 12, Math.PI), mNegro, cx, cy, z + 4.4); arc.rotation.y = a; put(new THREE.CylinderGeometry(.05, .2, .26, 8), mNegro, lx, ly, z + 4.27); put(new THREE.SphereGeometry(.13, 10, 8), mGlow, lx, ly, z + 4.08, false); lamps.push([lx, ly, z]); };
  { const ax = dens(C19, 1), lados = [[], []], corta = L => { if (L.length > 3) seto(L.filter((q, k) => k % 2 === 0 || k === L.length - 1), 2.1, 1); L.length = 0; };
    for (let d = 2; d < ax.length - 2; d++) { const a = ax[d - 1], b = ax[d + 1], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; [1, -1].forEach((sd, i) => { const x = ax[d][0] - ty / l * 5.5 * sd, y = ax[d][1] + tx / l * 5.5 * sd; if (paved(x, y, -1, 1.1) || inBld(x, y, 1.3) || nearest(x, y, 9)) corta(lados[i]); else lados[i].push([x, y]); });
      if (d % 18 === 9) { const sd = (d / 18 | 0) % 2 ? 1 : -1, x = ax[d][0] - ty / l * 4.05 * sd, y = ax[d][1] + tx / l * 4.05 * sd; if (!paved(x, y, -1, .1) && !inBld(x, y, 1) && !nearest(x, y, 9)) baculo(x, y, Math.atan2(-tx * sd, ty * sd)); } }
    corta(lados[0]); corta(lados[1]); }
  /* mástil de alumbrado, de los altos, con su corona de reflectores: el que está al pie del Obelisco (foto de 2022) y otro, estimado, en mitad del parque */
  const mastil = (x, y) => { const z = gz(x, y) + .1; put(new THREE.CylinderGeometry(.5, .56, .22, 12), mConc, x, y, z + .11); put(new THREE.CylinderGeometry(.12, .29, 22, 10), mPole, x, y, z + 11.2); const r = put(new THREE.TorusGeometry(1.05, .05, 6, 18), mPole, x, y, z + 22.1); r.rotation.x = Math.PI / 2; put(new THREE.CylinderGeometry(.03, .03, 1.2, 6), mPole, x, y, z + 22.7, false);
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, fx = x + Math.cos(a) * 1.05, fy = y + Math.sin(a) * 1.05, f = put(new THREE.BoxGeometry(.36, .16, .5), mPole, fx, fy, z + 22); f.rotation.y = a; const gl = put(new THREE.BoxGeometry(.3, .03, .42), mGlow, fx, fy, z + 21.91, false); gl.rotation.y = a; }
    lamps.push([x + 4, y + 2, z], [x - 3, y - 4, z], [x - 2, y + 5, z]); };
  mastil(2800.6, 2952.5); if (!paved(2736, 2956, -1, .3)) mastil(2736, 2956); else mastil(2737.5, 2958.5);
  /* materas de barro con su arbusto, a los lados de la entrada del patio de la Estación */
  if (OL.st) { const { at, Dh, yaw } = OL.st; for (const u of [-4.2, 8.2, -9.5, 13.5]) { const c = at(u, Dh + 17.3), z = gz(c[0], c[1]) + .1, b = put(new THREE.BoxGeometry(1.3, .55, .6), mTerra, c[0], c[1], z + .275); b.rotation.y = yaw; arbol(c[0], c[1], 1 + (u > 0 ? .15 : 0), 'arbusto', { z: z + .5 }); } }
  /* canecas junto a algunas bancas */
  for (const q of OL.bins || []) { const z = gz(q[0], q[1]) + .1; put(new THREE.CylinderGeometry(.03, .03, .9, 6), mIron, q[0], q[1], z + .45, false); put(new THREE.CylinderGeometry(.2, .16, .5, 10), mVerde, q[0], q[1], z + .62); }
  /* astas de la Gobernación: Colombia, Risaralda (verde con sus catorce estrellas en arco) y Pereira (triángulo amarillo con el gorro frigio entre dos rojos).
     Su sitio en la explanada es estimado */
  if (OL.gob) { const o = [2866.5, 2936], at = (u, v) => [o[0] + .993 * u + .1178 * v, o[1] - .1178 * u + .993 * v];
    const estrella = (c, x, y, r) => { c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * .42 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); };
    const PINTA = [(c, w, h) => { c.fillStyle = '#fcd116'; c.fillRect(0, 0, w, h / 2); c.fillStyle = '#003893'; c.fillRect(0, h / 2, w, h / 4); c.fillStyle = '#ce1126'; c.fillRect(0, h * .75, w, h / 4); },
      (c, w, h) => { c.fillStyle = '#0c8a4a'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8ebee'; for (let k = 0; k < 14; k++) { const a = Math.PI * (1.08 + .84 * k / 13); estrella(c, w / 2 + Math.cos(a) * w * .36, h * .78 + Math.sin(a) * h * .56, 6); } },
      (c, w, h) => { c.fillStyle = '#d2202a'; c.fillRect(0, 0, w, h); c.fillStyle = '#f6c915'; c.beginPath(); c.moveTo(0, h); c.lineTo(w / 2, 0); c.lineTo(w, h); c.closePath(); c.fill(); c.fillStyle = '#c4202b'; c.beginPath(); c.moveTo(w / 2 - 13, h * .68); c.quadraticCurveTo(w / 2 - 12, h * .44, w / 2 + 6, h * .46); c.quadraticCurveTo(w / 2 + 17, h * .5, w / 2 + 13, h * .68); c.closePath(); c.fill(); }];
    const onda = sh => { sh.uniforms.uTime = VEG.uni.uTime; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\n { float k = smoothstep(0., .5, position.x); transformed.z += sin(position.x * 2.7 - uTime * 3.6 + position.y) * .14 * k; transformed.y += (sin(position.x * 1.9 - uTime * 2.2) * .05 - position.x * position.x * .035) * k; }'); };
    PINTA.forEach((pinta, k) => { const q = at(2.4, 8.5 + k * 3.4); if (inBld(q[0], q[1], .8)) return; const z = gz(q[0], q[1]) + .1; put(new THREE.CylinderGeometry(.2, .24, .3, 10), mConc, q[0], q[1], z + .15); put(new THREE.CylinderGeometry(.04, .065, 9.6, 8), mPole, q[0], q[1], z + 4.8); put(new THREE.SphereGeometry(.09, 8, 6), mPole, q[0], q[1], z + 9.66, false);
      const mf = new THREE.MeshStandardMaterial({ map: tex(192, 128, pinta), side: THREE.DoubleSide, roughness: .85 }); mf.onBeforeCompile = onda; const fl = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.8, 12, 4).translate(1.39, 0, 0), mf); fl.position.set(q[0], z + 8.55, -q[1]); fl.rotation.y = .35 + k * .12; fl.castShadow = true; g.add(fl); }); }
  /* de noche: el charco de luz de cada farol */
  if (lamps.length) { const tP = tex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, '#8a8a8a'); gr.addColorStop(1, '#000'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), mPool = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: 0xffd9a0, emissiveMap: tP, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); mPool.userData.night = .5;
    const pg = new THREE.Group(); for (const q of lamps) { const m = new THREE.Mesh(new THREE.CircleGeometry(7.5, 20).rotateX(-Math.PI / 2), mPool); m.position.set(q[0], q[2] + .16, -q[1]); pg.add(m); } const pm = mergeStatic(pg); pm.traverse(o => { if (o.isMesh) { o.renderOrder = 9; o.castShadow = false; o.receiveShadow = false; } }); g.add(pm); TRK.nightMats = (TRK.nightMats || []).concat(mPool); }
  TRK.nightMats = (TRK.nightMats || []).concat(mGlow);
  g.add(mergeStatic(grp)); G.scene.add(g);
}
