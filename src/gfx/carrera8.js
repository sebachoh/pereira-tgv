/* Carrera 8.ª entre las calles 4 y 9 (Pereira), casa por casa, como se ve en Street View (marzo y abril de 2024).
   Empieza en el Centro Vida del Adulto Mayor, que cierra la carrera al oriente de la calle 4, y baja cinco cuadras hasta la calle 9:
   · antes de levantar la ciudad se buscan los edificios del mapa que dan a la carrera (su muro de fachada, su cuadra y su costado),
     se les corrige altura y color y se les quita la fachada genérica; los andenes, postes y carros de siempre se apartan del tramo;
   · después cada fachada se pinta a mano —zócalo, puertas, portones, rejas, cortinas, balcones, avisos— en dos lienzos (uno por
     costado) y se cuelga de su muro; lo que no se alcanzó a ver en las fotos sale de un surtido propio del barrio;
   · la calle se rehace entera: calzada de losas de concreto de 8 m con «Cra. 8» pintado en cada cuadra, sardineles (amarillos en
     las esquinas), andenes hasta el paramento con la baldosa de cada casa, rejillas y tapas, postes de madera con su maraña de
     cables y acometidas, carros, taxis y camiones de estacas parqueados;
   · y las piezas sueltas: el Centro Vida (alero inclinado de aluminio, columnas en V, reja ondulada de tubos, atrio), el lote
     baldío de la calle 5 con su malla, el parqueadero de la calle 9 con el muro de grafitis y las casetas de rayas.
   El mapa trae la carrera rotulada con otro nombre (los rótulos de esa zona están cruzados); se la reconoce por su trazado. */
import * as THREE from 'three';
import { clamp, lerp, hash2 } from '../util.js';
import { W, gz, gzDraw } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { PROPS } from './props.js';
import { tex } from './landmarks.js';
import { Buf } from './victoria.js';
import { rnd, ringOf, atlas } from './pintadas.js';
import { texPrado } from './talud6a.js';

export const C8 = { ready: false, listo: false, group: null, lotes: [], L: 0, cruces: [142, 236, 329, 422, 516], n: 0, tri: 0, carros: 0, postes: 0, centro: -1 };
const HW = 4, BOCA = 3.15, BORD = .15, ZC = .15, ZA = .32, S0 = 138.6, S1 = 612.8, CENTRO = [4337, 3296];
let AX = null, AD = null, FL = null;

/* ───────── el eje: s crece hacia el oriente (calle 9 → calle 4); o > 0 es el costado norte ───────── */
function eje() {
  let P = null; for (const id of [1055, 1054, 1056]) { const r = W.roads[id]; if (r && r.cls === 2 && Math.hypot(r.P[0] - 3707, r.P[1] - 3376) < 12) { P = r.P; break; } }
  if (!P) for (const r of W.roads) if (r.cls === 2 && Math.hypot(r.P[0] - 3707, r.P[1] - 3376) < 6 && r.P.length > 300) { P = r.P; break; }
  if (!P) return null;
  AX = []; for (let k = 0; k < P.length / 2; k++) AX.push([P[k * 2], P[k * 2 + 1]]);
  AD = [0]; for (let k = 1; k < AX.length; k++) AD.push(AD[k - 1] + Math.hypot(AX[k][0] - AX[k - 1][0], AX[k][1] - AX[k - 1][1]));
  C8.L = AD[AD.length - 1]; return Math.abs(C8.L - 609) < 25 ? P : null;
}
function st(x, y) {
  let bd = 1e18, bs = 0, bo = 0; const n = AX.length;
  for (let k = 1; k < n; k++) { const a = AX[k - 1], b = AX[k], sx = b[0] - a[0], sy = b[1] - a[1], l2 = sx * sx + sy * sy || 1, u = ((x - a[0]) * sx + (y - a[1]) * sy) / l2, t = k === 1 ? Math.min(1, u) : k === n - 1 ? Math.max(0, u) : clamp(u, 0, 1), dx = x - a[0] - sx * t, dy = y - a[1] - sy * t, d = dx * dx + dy * dy;
    if (d < bd) { const l = Math.sqrt(l2); bd = d; bs = AD[k - 1] + l * t; bo = (sx * dy - sy * dx) / l; } }
  return [bs, bo];
}
function at(s) { const n = AX.length; let k = 1; while (k < n - 1 && AD[k] < s) k++; const a = AX[k - 1], b = AX[k], l = AD[k] - AD[k - 1] || 1, t = (s - AD[k - 1]) / l; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / l, (b[1] - a[1]) / l]; }
const pt = (s, o) => { const q = at(s); return [q[0] - q[3] * o, q[1] + q[2] * o]; };
const gt = (x, y) => Math.max(gz(x, y), gzDraw(x, y));
const p3 = (s, o, dz) => { const p = pt(s, o); return [p[0], p[1], gt(p[0], p[1]) + dz]; };
const dentro = (x, y) => { if (x < 3820 || x > 4345 || y < 3270 || y > 3400) return false; const q = st(x, y); return q[0] > S0 - 1.5 && q[0] < S1 + 1.5 && Math.abs(q[1]) < 7.4; };
/* ¿pisa el tramo la calle rehecha? (los andenes de siempre se cortan por tramos enteros, de hasta 10 m) */
const enTramo = (x0, y0, x1, y1) => { if (Math.min(x0, x1) > 4352 || Math.max(x0, x1) < 3812 || Math.min(y0, y1) > 3408 || Math.max(y0, y1) < 3262) return false; const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); for (let i = 0; i <= n; i++) if (dentro(lerp(x0, x1, i / n), lerp(y0, y1, i / n))) return true; return false; };
const rgb = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const hex3 = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };

/* ───────── los lotes: el muro de cada edificio que mira a la carrera ───────── */
function lotes() {
  const L = [];
  for (let b = 0; b < W.nb; b++) { const cx = W.bCx[b], cy = W.bCy[b]; if (cx < 3820 || cx > 4330 || cy < 3240 || cy > 3420 || W.bHide[b]) continue;
    const c = st(cx, cy); if (c[0] < 140 || c[0] > 607 || Math.abs(c[1]) > 34) continue;
    const P = ringOf(b).P, n = P.length; let best = null;
    for (let k = 0; k < n; k++) { const p = P[k], q = P[(k + 1) % n], len = Math.hypot(q[0] - p[0], q[1] - p[1]); if (len < 1.5) continue; const a = st(p[0], p[1]), e = st(q[0], q[1]); if (Math.abs(a[0] - e[0]) / len < .8 || a[1] * e[1] <= 0) continue;
      const off = (Math.abs(a[1]) + Math.abs(e[1])) / 2; if (!best || off < best.off) best = { b, k, s0: Math.min(a[0], e[0]), s1: Math.max(a[0], e[0]), off, sd: a[1] > 0 ? 1 : -1 }; }
    if (best && best.off <= 14) L.push(best); }
  for (const l of L) { let cov = 0; for (const m of L) if (m !== l && m.sd === l.sd && m.off < l.off - 2.5) cov += Math.max(0, Math.min(l.s1, m.s1) - Math.max(l.s0, m.s0)); l.front = cov <= .6 * (l.s1 - l.s0); }
  return L.filter(l => l.front).sort((p, q) => q.sd - p.sd || p.s0 - q.s0);
}
/* el muro k del edificio b visto desde fuera: a (izquierda), c (derecha), tangente y normal hacia la calle */
function marco(b, k, hacia) {
  const R0 = ringOf(b); let a = R0.P[k], c = R0.P[(k + 1) % R0.P.length]; if (!R0.ccw) { const t = a; a = c; c = t; }
  let ex = c[0] - a[0], ey = c[1] - a[1]; const l = Math.hypot(ex, ey) || 1;
  if (hacia && (hacia[0] - (a[0] + c[0]) / 2) * ey - (hacia[1] - (a[1] + c[1]) / 2) * ex < 0) { const t = a; a = c; c = t; ex = -ex; ey = -ey; }
  return { a, c, l, tx: ex / l, ty: ey / l, nx: ey / l, ny: -ex / l };
}
const enF = (F, u, o, z) => [F.a[0] + F.tx * u + F.nx * o, F.a[1] + F.ty * u + F.ny * o, z];

/* ───────── las casas: lo anotado en las fotos, de la calle 9 (s = 142) a la calle 4 (s = 609) ─────────
   n pisos · h altura · w muro (w2: pisos altos) · m material (lad ladrillo, bal baldosa, cua enchape en cuadrícula, pie piedra, gra granito lavado;
   mg: solo la planta baja) · zo zócalo (zm material, zh alto) · tr remates · fr franjas de entrepiso · g vanos de la planta baja · u vanos de los pisos
   altos (p puerta, P portón, v ventana enrejada, V ventanal, c cortina enrollable, a local abierto, r reja, m bodega de maderas, t postigo de madera,
   b puerta-balcón, B balcón corrido, J ventana corrida) · dc puerta · pc portón · rj reja · sh cortina · ds 'mad' hojas de madera · bal baranda (par antepecho,
   rej reja, bal balaustres, mad madera) · aw toldo o alerillo · teja alero de teja de barro · av aviso · and baldosa del andén (1 salmón, 2 ajedrez, 3 veteada) */
const K = { bl: '#e8e5db', hu: '#dcd6c6', cr: '#e2d3a8', be: '#d2c29c', du: '#e8c6a4', sa: '#e0a08a', co: '#de6a56', ro: '#e2afac', oc: '#d7a136', am: '#e7c648', na: '#df7838', te: '#b25e3e', rj: '#b3382e', vt: '#7c292b', la: '#a2543a', tu: '#3dbda4', va: '#a8d2c2', vl: '#a4d048', ve: '#3d8d50', vo: '#2d5b48', ce: '#48a6da', ar: '#1e4eae', ag: '#aab4c4', ga: '#8d97a9', gr: '#a8a8a3', go: '#54575b', gv: '#989e8f', nv: '#2a2952', ca: '#69482f', ne: '#1d1d21', gc: '#c9c7bf', zi: '#b9bcc0' };
const N = 1, S = -1;
const TABLA = [
  /* cuadra de la calle 4 a la 5 */
  [N, 588, 607, { n: 1, h: 4.4, w: K.ag, zo: K.ga, tr: K.go, fr: 1, g: ['Pv', 'pvp'], dc: K.ca, pc: K.ca, ds: 'mad', rj: K.ca, aw: K.zi, and: 1 }],
  [N, 584, 588, { n: 2, w: K.bl, zo: '#9a8468', zm: 'pie', g: 'pv', u: 'b', rj: K.ne, dc: K.ne, bal: 'bal', and: 1, desc: 1 }],
  [N, 577, 584, { n: 2, w: K.be, zo: '#8a7a60', g: 'Pp', u: 'b', rj: K.ne, dc: K.ca, pc: K.ca, bal: 'rej' }],
  [N, 566, 577, { n: 1, h: 4.3, w: K.bl, zo: K.tu, zh: 1.5, tr: '#2a62b8', fr: 1, g: ['vr', 'vr'], rj: K.ne, dc: K.ne, num: '4-31' }],
  [N, 562, 566, { n: 2, w: K.cr, zo: K.gr, g: 'pv', u: 'v', dc: K.bl, rj: K.bl }],
  [N, 556, 562, { n: 2, w: '#a87a4a', zo: '#7a5a3a', g: 'pv', u: 'b', dc: K.ca, ds: 'mad', rj: K.ne, bal: 'mad' }],
  [N, 549, 556, { n: 2, w: K.ro, zo: '#c08a88', g: 'Pp', u: 'vv', dc: K.bl, pc: K.bl, rj: K.bl }],
  [N, 537, 549, { n: 1, h: 4.2, w: K.cr, zo: K.la, zm: 'lad', zh: 1.1, g: ['pV', 'Vp'], dc: K.ne, rj: K.ne, orn: 1, and: 2 }],
  [N, 532, 537, { n: 2, w: K.du, zo: K.la, zm: 'lad', g: 'pr', u: 'v', dc: K.ne, rj: K.ne, aw: '#c8523c' }],
  [N, 529, 532, { n: 2, w: '#c9bca6', m: 'pie', g: 'p', u: 'v', dc: K.ne, rj: K.ne, orn: 1 }],
  [N, 520, 529, { n: 1, h: 4.1, w: K.ce, zo: '#2f86bd', tr: K.na, fr: 1, g: 'pv', dc: K.ca, ds: 'mad', rj: K.bl, aw: K.te }],
  [S, 598, 607, { n: 2, w: K.cr, zo: '#cdb37c', tr: '#f0efe9', fr: 1, g: 'Pv', pc: K.ca, dc: K.ca, ds: 'mad', rj: K.ne, u: 'v', teja: 1 }],
  [S, 578, 598, { multi: [[0, .3, { n: 2, w: K.bl, zo: K.gc, g: 'P', pc: K.gr, u: 'V', rj: K.ne }], [.3, 1, { n: 2, w: '#d9703c', m: 'cua', zo: K.gr, zh: .5, g: 'PvP', pc: '#b9a468', dc: '#b9a468', rj: K.bl, orn: 1, u: 'VVV', vf: '#9a9c98', av: { t: 'SE VENDE', bg: '#f2f2ee', fg: '#c0282a', ch: 1, alto: 1 } }]] }],
  [S, 571, 578, { n: 2, w: '#c9c9c4', zo: K.gr, g: 'Pp', pc: '#a8322a', dc: '#a8322a', ds: 'mad', u: 'vv', vf: '#5a9a6a', rj: K.bl }],
  [S, 564, 571, { n: 2, w: K.bl, zo: '#c8322c', tr: '#c8322c', fr: 1, g: 'vrP', rj: K.bl, pc: K.bl, dc: K.bl, gl: 'az', u: 'V.b', bal: 'par', balc: '#c8322c', mat: 1, av: { t: 'AREPAS DE DIOSA', sub: 'LA CANTALETA', bg: '#1d2f52', fg: '#ffffff' }, and: 3 }],
  [S, 558, 564, { n: 1, h: 3.5, w: K.la, m: 'lad', g: 'PP', pc: K.ne, conc: 1 }],
  [S, 550, 558, { n: 2, w: K.bl, zo: K.gc, g: 'P', pc: K.ar, u: 'b', bal: 'bal', rj: K.bl }],
  [S, 535, 550, { n: 3, w: '#cdbf9f', m: 'bal', g: ['VP', 'PP'], pc: '#b9a878', dc: '#b9a878', vf: K.ca, u: 'bV', bal: 'par', balc: '#cdbf9f', rj: '#3a6a8a', gl: 'az', terr: 1 }],
  [S, 531, 535, { n: 2, w: K.bl, tr: K.ne, fr: 1, g: 'pv', u: 'b', bal: 'rej', dc: K.ne, rj: K.ne }],
  [S, 520, 531, { multi: [[0, .55, { n: 2, w: '#4f8f5a', m: 'bal', g: 'pv', dc: K.ca, ds: 'mad', rj: K.ne, u: 'v' }], [.55, 1, { n: 2, w: K.bl, zo: '#b98a5a', g: 'pv', dc: K.ca, rj: K.ne, u: 'v' }]] }],
  /* cuadra de la calle 5 a la 6 */
  [N, 484, 499, { n: 3, w: K.oc, zo: '#b98a2e', g: ['pv', 'rvP'], u: 'bv', rj: K.bl, dc: K.bl, pc: K.bl, bal: 'rej', terr: 1 }],
  [N, 480, 484, { n: 2, w: K.sa, zo: '#c0846e', g: 'pv', u: 'v', dc: K.ca, rj: K.ne, perg: 1 }],
  [N, 473, 480, { n: 2, w: '#c46a50', zo: '#9a4a38', g: 'pv', u: 'v', dc: K.ca, ds: 'mad', rj: K.ne }],
  [N, 461, 473, { n: 1, h: 4.4, w: K.bl, zo: '#2a62b8', zh: 1.2, tr: '#2a62b8', fr: 1, g: ['vp', 'v'], rj: K.bl, dc: K.bl, aw: K.zi }],
  [N, 458, 461, { n: 2, w: '#d8cfc0', m: 'pie', g: 'p', u: 'v', dc: K.ca, ds: 'mad', rj: K.ca, vf: K.ca }],
  [N, 452, 458, { n: 2, w: K.rj, zo: K.vo, tr: K.vo, fr: 1, g: 'Pv', u: 'v', pc: K.bl, rj: K.bl, dc: K.bl }],
  [N, 443, 452, { n: 4, w: K.cr, zo: K.gc, g: 'pvP', u: 'bv', bal: 'rej', rj: K.ne, dc: K.ca, pc: K.ca, cerca: 1 }],
  [N, 438, 443, { n: 2, w: K.vl, zo: '#7fa838', g: 'pv', u: 'v', dc: K.bl, rj: K.bl }],
  [N, 428, 438, { n: 2, w: K.na, zo: '#b85e28', g: ['p', 'Pp'], u: 'v', dc: K.ca, pc: K.ca, rj: K.ne }],
  [S, 506, 514, { n: 2, w: K.bl, zo: K.la, zm: 'lad', g: 'pv', dc: K.go, rj: K.ne, orn: 1, cal: 1, u: 'V', vf: '#3a3c40', num: '5-07' }],
  [S, 495, 506, { n: 1, h: 4, w: K.du, zo: K.la, zm: 'lad', g: ['pv', 'vp'], dc: K.ne, rj: K.ne, teja: 1, and: 1 }],
  [S, 490, 495, { n: 2, w: K.bl, tr: K.ne, fr: 1, g: 'Pp', pc: K.ne, dc: K.ne, u: 'b', bal: 'rej', rj: K.ne, gl: 'az' }],
  [S, 484, 490, { n: 3, w: K.ro, zo: '#c08a88', g: 'pv', u: 'v', dc: K.bl, rj: K.bl }],
  [S, 477, 484, { n: 2, w: K.oc, zo: '#b98a2e', g: 'pv', u: 'vv', dc: K.ca, rj: K.ne }],
  [S, 464, 477, { n: 3, w: '#d8d2bc', zo: K.vo, zm: 'bal', zh: 1.3, g: ['Cp', 'C'], sh: '#8a5a3a', dc: K.ca, u: 'J', ante: K.vo }],
  [S, 459, 464, { n: 2, w: '#cfcfca', zo: K.vo, zm: 'bal', g: 'vp', dc: K.ne, rj: K.ne, u: 'v' }],
  [S, 448, 459, { n: 2, w: K.bl, w2: K.co, zo: K.co, g: ['Pp', 'pP'], pc: K.ne, dc: K.ne, u: 'vv', rj: K.ne }],
  [S, 443, 448, { n: 2, w: K.cr, zo: K.be, g: 'pv', u: 'b', bal: 'rej', dc: K.ca, rj: K.ne }],
  /* cuadra de la calle 6 a la 7 */
  [N, 404, 416, { n: 1, h: 4.5, w: K.sa, cen: K.na, zo: K.va, zh: 1.3, g: 'rvvP', rj: K.ve, dc: K.ve, pc: K.ne, awp: '#3f9a54' }],
  [N, 395, 404, { n: 1, h: 4.7, w: K.bl, zo: K.gr, g: 'pV', dc: K.ne, rj: K.ne, orn: 1 }],
  [N, 388, 395, { n: 1, h: 4.7, w: K.gc, zo: K.gr, g: 'cp', sh: '#3a3c40', dc: K.go, av: { t: 'TALLER', bg: '#16161a', fg: '#e8e8e8' } }],
  [N, 377, 388, { esp: 'guibe', n: 1, h: 6.1, w: '#e4e2da' }],
  [N, 369, 377, { esp: 'guibe2', n: 1, h: 6.1, w: '#e4e2da' }],
  [N, 358, 369, { esp: 'obra', n: 2, h: 6.4, w: '#8f8d86' }],
  [N, 348, 358, { n: 1, h: 3.7, w: K.bl, lis: ['#e6c545', '#2a62b8'], g: 'P', pc: '#3a3c40' }],
  [N, 336, 348, { n: 4, w: '#9c9c96', g: 'pvP', u: 'vv', rj: K.ne, dc: K.go, pc: K.go, sucio: 1 }],
  [S, 411, 421, { n: 3, w: '#cfcdc6', m: 'gra', g: 'pa', dc: K.ca, ds: 'mad', u: 'vb', bal: 'rej', rj: K.ne, and: 1 }],
  [S, 404, 411, { n: 2, w: K.bl, tr: '#c8322c', fr: 1, g: 'Pp', pc: K.bl, dc: K.bl, u: 'v', rj: K.bl, aw: '#c8322c' }],
  [S, 401, 404, { n: 2, w: K.am, zo: '#c9a52e', g: 'p', u: 'v', dc: K.ca, rj: K.ne }],
  [S, 365, 384, { n: 3, w: K.bl, zo: K.gc, g: ['P', 'Pp', 'P'], pc: K.gr, dc: K.gr, u: 'V', rj: K.bl, gl: 'az' }],
  [S, 356, 365, { n: 2, w: K.cr, zo: K.be, g: 'pv', u: 'v', dc: K.ca, rj: K.ne, teja: 1 }],
  [S, 332, 344, { n: 4, w: K.la, m: 'lad', tr: K.gc, fr: 1, g: 'ccp', sh: '#8d8f92', dc: K.go, u: 'vv', vf: K.gc }],
  /* cuadra de la calle 7 a la 8 */
  [N, 314, 327, { n: 4, w: K.gv, g: 'cccca', sh: K.bl, u: 'VV', vf: K.ca, rj: K.ca, orn: 1, awu: '#2f9a5a' }],
  [N, 303, 310, { n: 4, w: K.bl, zo: K.gc, g: 'cp', sh: K.bl, dc: K.gr, u: 'vv', vf: '#6a6c70' }],
  [N, 282, 291, { n: 4, h: 12.6, w: K.oc, tr: K.cr, fr: 1, g: 'Pr', pc: K.te, dc: K.te, rj: K.bl, u: 'BV', bal: 'par', balc: K.cr, av: { t: 'EQUIPAR ML', bg: '#e8c63a', fg: '#b5302a' }, rot: 'SEDE SINDICAL' }],
  [N, 273.5, 282, { n: 4, h: 12.6, w: K.oc, tr: K.cr, fr: 1, g: 'cc', sh: K.bl, u: 'BV', bal: 'par', balc: K.cr, av: { t: 'IGLESIA DE DIOS', sub: 'MINISTERIAL DE JESUCRISTO INTERNACIONAL', bg: '#1f4fb0', fg: '#ffffff' } }],
  [N, 265, 273.5, { n: 1, h: 4.1, w: K.cr, zo: '#c9b98a', g: 'PP', pc: '#4a3426', av: { t: 'BOMBICOL', bg: '#f2f2ee', fg: '#c0282a' }, conc: 1 }],
  [N, 254, 265, { n: 1, h: 3.5, w: K.am, g: '', graf: 1 }],
  [N, 245, 254, { n: 1, h: 3.9, w: '#b8433a', zo: '#8a2f2a', g: 'pvp', dc: K.ca, ds: 'mad', rj: K.ca, teja: 1 }],
  [S, 312, 325, { n: 2, h: 7.7, w: K.nv, m: 'bal', g: ['P', 'Pp'], pc: K.ca, dc: K.ca, ds: 'mad', u: 'V', vf: K.ca, rj: K.ca, terr: 1 }],
  [S, 306, 312, { n: 1, h: 3.9, w: K.bl, zo: K.am, g: 'vp', rj: K.ca, dc: K.ca, ds: 'mad', teja: 1 }],
  [S, 299, 306, { n: 3, w: K.sa, zo: '#c0846e', g: 'ar', rj: K.ne, u: 'v', aw: '#2a2a30' }],
  [S, 293.5, 299, { n: 2, w: K.tu, zo: '#2f9a86', g: 'pp', dc: K.bl, u: 'b', bal: 'bal', rj: K.bl }],
  [S, 283, 293.5, { n: 2, w: K.la, mg: 'lad', w2: K.ce, g: 'P.', pc: K.gr, u: 'vv', vf: K.bl, av: { t: 'GARAJE', sub: 'NO ESTACIONAR', bg: '#e8c63a', fg: '#1a1a1a', ch: 1 } }],
  [S, 277, 283, { n: 3, w: K.am, zo: '#c9a52e', g: 'ap', dc: K.ne, u: 'vv', rj: K.ne, av: { t: 'TIENDA', bg: '#f2f2ee', fg: '#c0282a' } }],
  [S, 273, 277, { n: 3, w: '#2c2d31', g: 'c', sh: '#3a3c40', u: 'V', vf: '#18181b', gl: 'az' }],
  [S, 268, 273, { n: 2, w: K.ce, zo: '#2f86bd', g: 'pv', dc: K.bl, rj: K.bl, u: 'b', bal: 'par', balc: K.am }],
  /* cuadra de la calle 8 a la 9 */
  [N, 218, 229, { n: 2, w: K.bl, zo: K.ar, zh: 1.2, tr: K.ar, fr: 1, g: ['rv', 'vr'], u: 'V', dc: K.ne, rj: K.ne, vf: K.ar, aw: '#d8502c' }],
  [N, 212, 218, { n: 2, w: K.bl, tr: K.vl, fr: 1, zo: '#5a4a9a', zh: 1.4, g: 'cp', sh: K.bl, dc: K.bl, u: 'v', vf: K.ve, rj: K.ve, aw: '#c9a57a' }],
  [N, 200, 207, { n: 2, w: K.vt, tr: K.cr, zo: K.te, g: 'pp', u: 'vv', dc: K.cr, ds: 'mad', vf: K.cr, rj: K.ne }],
  [N, 195, 200, { n: 2, w: K.gc, zo: K.gr, g: 'a', u: 'vv', vf: K.ca, rj: K.ca, aw: '#c83a30', av: { t: 'RESTAURANTE', bg: '#f0ede4', fg: '#a8302a' } }],
  [N, 190, 195, { n: 3, w: K.bl, zo: K.gc, g: 'p', dc: K.gr, u: 'b', bal: 'rej', rj: K.ne }],
  [N, 183, 190, { n: 1, h: 6, w: K.ve, tr: '#2f6f40', fr: 1, g: 'm' }],
  [N, 171, 183, { n: 1, h: 4.5, w: '#dfe6ea', zo: '#b9d2e2', g: ['Pr', 'rP'], pc: '#9cc4dc', dc: '#9cc4dc', ds: 'mad', rj: '#d8b020', desc: 1, graf: .5 }],
  [N, 146, 152.5, { n: 1, h: 4.6, w: '#b5ad9c', zo: K.ne, zh: 1.4, g: 'cp', sh: '#34363a', dc: K.ne, cal: 1, aw: '#b83a30', teja: 1, av: { t: 'DOBLADORA AVENIDA', sub: 'SERVICIO DE DOBLADORA', bg: '#141416', fg: '#f0c820' } }],
  [S, 214, 230, { n: 1, h: 3.8, w: '#e6e2d6', zo: '#b9a468', zh: 1, g: ['t.p', 'p.t'], dc: '#3a2a20', ds: 'mad', post: '#3f8f3a', teja: 2, desc: 1 }],
  [S, 206, 212, { n: 2, w: K.bl, zo: K.gc, g: 'rc', sh: K.bl, rj: K.bl, u: 'J', vf: '#8d8f92' }],
  [S, 201, 206, { n: 4, w: K.la, m: 'lad', tr: K.cr, fr: 1, g: 'rp', rj: K.ne, dc: K.ca, u: 'b', bal: 'par', balc: K.cr, rot: 'EDIFICIO' }],
  [S, 179, 191, { n: 2, w: '#e0452e', w2: K.cr, zo: K.go, g: 'Pcrc', pc: K.ne, sh: '#c9c9c9', rj: K.ne, u: 'VV', vf: '#2a2a2e', ante: K.la, antem: 'lad', av: { t: 'SE ARRIENDA', bg: '#f2f2ee', fg: '#c0282a', ch: 1 } }],
  [S, 174, 179, { n: 2, w: '#55575c', g: 'cp', sh: '#2e3034', dc: K.am, u: 'B', bal: 'bal', vf: K.ve, mat: 1 }],
  [S, 170, 174, { n: 2, w: K.bl, zo: K.gc, g: 'pv', dc: K.ne, rj: K.ne, u: 'vv', vf: K.ca, teja: 1 }],
];
/* lo que no se vio en las fotos: un surtido del barrio, sembrado por lote; hacia la calle 9 hay más locales */
function generar(l, i) {
  const R = rnd(7000 + i * 131 + Math.round(l.s0 * 7)), w = l.s1 - l.s0, hm = W.bH[l.b], n = hm < 4.9 ? 1 : hm < 8.6 ? 2 : hm < 11.6 ? 3 : 4, com = l.s0 < 422 && R() < (l.s0 < 236 ? .6 : .35);
  const PW = [K.bl, K.bl, K.hu, K.cr, K.cr, K.be, K.du, K.sa, K.ro, K.oc, K.am, K.va, K.ag, K.gc, K.ce, K.vl, K.na, K.gr], lad = R() < .12, wc = lad ? K.la : PW[(R() * PW.length) | 0], q = R();
  const sp = { n, w: wc, m: lad ? 'lad' : undefined, zo: lad ? undefined : q < .25 ? K.la : q < .8 ? 'rgba(0,0,0,.2)' : K.gr, zm: q < .25 ? 'lad' : undefined, dc: [K.ne, K.ca, K.bl, K.go, '#7a2a24', '#2f5d4a'][(R() * 6) | 0], rj: R() < .6 ? K.ne : K.bl, ds: R() < .3 ? 'mad' : undefined, gen: 1 };
  sp.pc = R() < .5 ? sp.dc : [K.gr, K.bl, K.ca, '#8a5a3a'][(R() * 4) | 0]; sp.sh = ['#8d8f92', '#c9c9c9', '#3a3c40', '#6a7a8a', '#9a6a4a'][(R() * 5) | 0];
  sp.g = com ? (w > 6.5 ? 'cpc' : w > 4 ? 'cp' : 'c') : w > 8 ? 'PvpV' : w > 6 ? 'Pvp' : w > 4.2 ? (R() < .5 ? 'pv' : 'Pp') : w > 3 ? 'pv' : 'p';
  sp.u = w > 7 ? (R() < .5 ? 'vbv' : 'VV') : w > 4.5 ? (R() < .45 ? 'bv' : 'vv') : R() < .3 ? 'b' : 'v'; sp.bal = ['rej', 'rej', 'par', 'bal'][(R() * 4) | 0]; sp.balc = sp.w;
  if (n === 1 && R() < .3) sp.teja = 1; if (com && R() < .5) sp.aw = ['#c83a30', '#2f6fb8', '#2f9a5a', '#d8a52c'][(R() * 4) | 0]; if (R() < .18) sp.and = 1 + ((R() * 3) | 0); if (R() < .3) { sp.tr = ['#f0efe9', K.go, K.ca, K.ar, K.rj][(R() * 5) | 0]; sp.fr = 1; }
  return sp;
}
function espec(l, i) { const c = (l.s0 + l.s1) / 2; for (const t of TABLA) if (t[0] === l.sd && c >= t[1] && c < t[2]) return t[3]; return generar(l, i); }
const pisos = (sp, h) => { const n = sp.n || 1, par = sp.par === undefined ? (sp.teja ? .15 : .42) : sp.par, hg = n === 1 ? h - par : Math.min(sp.hg || 2.95, h - par - 2.3 * (n - 1)); return { n, par, hg, hu: n > 1 ? (h - par - hg) / (n - 1) : 0 }; };

/* ───────── el pincel de las casas ───────── */
const NAT = { p: 1, P: 2.7, v: 1.35, V: 2.3, c: 2.9, C: 3.9, a: 3.2, r: 1.15, m: 5, t: 1.1, '.': 1.3 }, NATU = { v: 1.3, V: 2.4, b: 1.6, B: 1.6, J: 3.4, '.': 1.2 };
function huecos(tok, w, T) { const A = (tok || '').split(''), sum = A.reduce((s, t) => s + (T[t] || 1.2), 0) || 1, W0 = w - .5, out = []; let x = .25;
  for (const t of A) { const sw = (T[t] || 1.2) / sum * W0, ow = Math.min((T[t] || 1.2) * 1.3, sw - .34); if (t !== '.' && ow > .55) out.push({ t, x: x + (sw - ow) / 2, w: ow, sx: x, sw }); x += sw; } return out; }
function mater(d, x, y, w, h, m, col) {
  d.f(x, y, w, h, col);
  if (m === 'lad') { for (let q = y + .075; q < y + h; q += .075) d.f(x, q, w, .016, 'rgba(232,222,205,.4)'); d.n(x, y, w, h, 7, ['rgba(60,24,14,.22)', 'rgba(255,170,130,.14)', 'rgba(40,20,14,.16)'], .2, .24); }
  else if (m === 'bal' || m === 'cua') { const st = m === 'cua' ? .6 : .3, c = m === 'cua' ? 'rgba(255,235,215,.3)' : 'rgba(0,0,0,.22)'; for (let q = y; q < y + h; q += st) d.f(x, q, w, .016, c); for (let q = x; q < x + w; q += st) d.f(q, y, .016, h, c); d.n(x, y, w, h, 5, ['rgba(255,255,255,.1)', 'rgba(0,0,0,.08)'], .26, .29); }
  else if (m === 'pie') { const R = d.R, T = ['rgba(255,255,255,.22)', 'rgba(90,70,50,.26)', 'rgba(150,120,90,.22)', 'rgba(0,0,0,0)']; for (let q = y; q < y + h; q += .21) { let px = x - R() * .3; while (px < x + w) { const bw = .28 + R() * .42; d.f(px, q, bw - .02, .19, T[(R() * 4) | 0]); px += bw; } } }
  else if (m === 'gra') d.n(x, y, w, h, 55, ['rgba(60,60,60,.2)', 'rgba(255,255,255,.25)', 'rgba(120,110,100,.2)'], .03, .07);
  else d.n(x, y, w, h, 2.5, ['rgba(70,60,50,.07)', 'rgba(255,255,255,.1)'], .08, .4);
}
function puerta(d, sp, x, w, hg) {
  const h = Math.min(2.12, hg - .45), c = sp.dc || K.ca; d.f(x - .07, 0, w + .14, h + .07, 'rgba(255,255,255,.32)'); d.f(x - .03, 0, w + .06, h + .03, 'rgba(0,0,0,.35)'); d.f(x, 0, w, h, c);
  if (sp.ds === 'mad') { for (let q = x + .16; q < x + w - .05; q += .16) d.f(q, 0, .015, h, 'rgba(0,0,0,.3)'); d.f(x, h * .48, w, .05, 'rgba(0,0,0,.22)'); }
  else { d.f(x + .1, .14, w - .2, h * .36, 'rgba(0,0,0,.14)'); d.f(x + .1, h * .5, w - .2, h * .42, 'rgba(0,0,0,.14)'); if (sp.orn || sp.rj === K.bl) { d.f(x + .14, h * .54, w - .28, h * .34, '#20262c'); d.bars(x + .14, h * .54, w - .28, h * .34, sp.rj || K.ne, .11); } }
  d.f(x + w - .17, h * .47, .06, .1, '#c9b46a'); d.f(x - .12, -.03, w + .24, .1, '#9c9a92');
  if (hg - h > .95) { d.f(x, h + .14, w, .3, '#1d2328'); d.bars(x, h + .14, w, .3, sp.rj || K.ne, .12); }
  return h;
}
function porton(d, sp, x, w, hg) {
  const h = Math.min(2.5, hg - .4), c = sp.pc || sp.dc || K.gr; d.f(x - .06, 0, w + .12, h + .06, 'rgba(0,0,0,.3)'); d.f(x, 0, w, h, c);
  if (sp.ds === 'mad') for (let q = x + .14; q < x + w; q += .14) d.f(q, 0, .014, h, 'rgba(0,0,0,.3)');
  else { const nh = Math.max(2, Math.round(w / .9)); for (let k = 1; k < nh; k++) d.f(x + w * k / nh - .012, 0, .024, h, 'rgba(0,0,0,.4)'); for (let q = x + .09; q < x + w; q += .09) d.f(q, 0, .008, h, 'rgba(0,0,0,.1)'); d.f(x, h - .42, w, .03, 'rgba(0,0,0,.3)'); for (let q = x + .1; q < x + w - .1; q += .07) d.f(q, h - .36, .03, .26, 'rgba(0,0,0,.45)'); }
  d.g(x, 0, w, .5, 'rgba(40,30,20,0)', 'rgba(40,30,20,.3)'); return h;
}
function ventana(d, sp, x, y, w, h, lit) {
  const az = sp.gl === 'az'; d.f(x - .08, y - .1, w + .16, .1, 'rgba(255,255,255,.3)'); d.f(x - .05, y - .05, w + .1, h + .1, 'rgba(0,0,0,.22)');
  d.gl(x, y, w, h, { c0: az ? '#6f9ec4' : '#5f7482', c1: az ? '#2d4f74' : '#1c252c', m: w > 1.7 ? w / 3 : w / 2, fr: sp.vf || '#e6e3da', lit: lit ? 'rgba(255,214,150,.55)' : null });
  if (d.R() < .6) d.f(x + .06, y + .06, w * (.3 + d.R() * .25), h - .12, 'rgba(236,228,210,.45)');
  if (sp.rj) d.bars(x - .03, y - .03, w + .06, h + .06, sp.rj, sp.orn ? .1 : .15);
}
function abierto(d, sp, x, w, hg) {
  const h = Math.min(2.6, hg - .35), CC = ['#c8423a', '#e8c63a', '#3f8fd0', '#e8e8e0', '#4aa85a', '#e08a3a']; d.g(x, 0, w, h, '#2a2620', '#4a4238');
  for (let r = 0; r < 3; r++) for (let q = x + .15; q < x + w - .2; q += .22) d.f(q, 1.05 + r * .45, .17, .3, CC[(d.R() * 6) | 0]);
  d.f(x + .1, 0, w * .55, .95, '#7a6a58'); d.f(x + .05, .95, w * .6, .05, '#a8947a'); for (let q = x + w * .7; q < x + w - .3; q += .5) { d.f(q, 0, .04, .8, '#e8e8e0'); d.f(q - .1, .42, .34, .05, '#e8e8e0'); }
  d.lit(x, 0, w, h, 'rgba(255,226,170,.8)'); d.f(x - .05, h, w + .1, .08, 'rgba(0,0,0,.4)'); return h;
}
function maderas(d, sp, x, w, hg) {
  const h = Math.min(4.3, hg - .6), CC = ['#c9a36a', '#b98a52', '#d8b47a', '#a87a48']; d.g(x, 0, w, h, '#1c1812', '#3a3026');
  for (let k = 0; k < 16; k++) { const px = x + .2 + d.R() * (w - .7), ph = h * (.5 + d.R() * .4), lean = (d.R() - .5) * .5; d.poly([[px, 0], [px + .16, 0], [px + .16 + lean, ph], [px + lean, ph]], CC[(d.R() * 4) | 0]); }
  for (let r = 0; r < 5; r++) d.f(x + w * .55, r * .15, w * .4, .12, CC[r % 4]); d.sh(x, h, w, Math.min(.8, hg - h - .15), '#8d8a80'); d.lit(x, 0, w, h, 'rgba(255,220,160,.3)'); return h;
}
function aviso(d, av, x, y, w, h) {
  if (av.bg) { d.f(x - .03, y - .03, w + .06, h + .06, 'rgba(0,0,0,.35)'); d.f(x, y, w, h, av.bg); d.lit(x, y, w, h, 'rgba(255,255,255,.2)'); }
  if (av.sub) { d.t(av.t, x + w / 2, y + h * .63, h * .34, av.fg, { mw: w * .92, wt: '900', lit: av.fg }); d.t(av.sub, x + w / 2, y + h * .24, h * .19, av.fg, { mw: w * .92, lit: av.fg }); }
  else d.t(av.t, x + w / 2, y + h * .5, h * .5, av.fg, { mw: w * .9, wt: '900', lit: av.fg });
}
function casa(sp, lado, placa) {
  return (d, w, h) => {
    const { n, par, hg, hu } = pisos(sp, h), R = d.R, tr = sp.tr || 'rgba(0,0,0,.16)';
    mater(d, 0, -1.2, w, hg + 1.2, sp.mg || sp.m, sp.w); mater(d, 0, hg, w, h - hg, sp.m, sp.w2 || sp.w);
    if (sp.cen) d.f(0, h - par - .3, w, par + .3, sp.cen);
    if (sp.lis) sp.lis.forEach((c, k) => d.f(0, h - .5 - k * .28, w, .2, c));
    if (sp.zo) { const zh = sp.zh || .95; mater(d, 0, -1.2, w, zh + 1.2, sp.zm, sp.zo); d.f(0, zh, w, .035, 'rgba(0,0,0,.22)'); }
    d.g(0, -1.2, w, 1.8, 'rgba(50,42,34,0)', 'rgba(50,42,34,.32)');
    for (let f = 1; f < n; f++) { const z = hg + (f - 1) * hu; if (sp.fr) d.f(0, z - .16, w, .22, tr); else d.f(0, z - .05, w, .05, 'rgba(0,0,0,.16)'); }
    if (!sp.teja) { d.f(0, h - .2, w, .2, sp.fr ? tr : 'rgba(255,255,255,.16)'); d.f(0, h - .24, w, .04, 'rgba(0,0,0,.28)'); } else d.g(0, h - .55, w, .55, 'rgba(0,0,0,.42)', 'rgba(0,0,0,0)');
    for (let k = 0, m = Math.round(w / (sp.sucio ? .8 : 2.2)); k < m; k++) { const x = R() * w, l = .6 + R() * 1.8; d.g(x, h - l - .2, .1 + R() * .25, l, 'rgba(40,36,30,.22)', 'rgba(40,36,30,0)'); }
    if (sp.desc) { d.n(0, .3, w, h - .5, 1.6, ['rgba(150,140,125,.3)', 'rgba(120,110,98,.22)', 'rgba(255,255,255,.2)'], .12, .45); for (let k = 0; k < w * .7; k++) d.el(R() * w, .3 + R() * 1.2, .12 + R() * .3, .06 + R() * .14, 'rgba(140,128,112,.38)'); }
    if (sp.graf) { const gw = w * Math.min(1, sp.graf); d.graf(.2, .25, gw - .4, Math.min(2.2, hg - .7), Math.max(2, Math.round(gw / 2.2))); d.scr(0, .1, w, 1.3, Math.round(w / 2)); }
    /* planta baja */
    const gtok = lado ? Array(Math.max(1, Math.round(w / 5))).fill('v').join('.') : sp._g !== undefined ? sp._g : sp.g, H = huecos(gtok, w, NAT); let pu = null, tope = 0;
    for (const o of H) {
      let ht = 0;
      if (o.t === 'p') { ht = puerta(d, sp, o.x, o.w, hg); if (!pu) pu = o; } else if (o.t === 'P') ht = porton(d, sp, o.x, o.w, hg);
      else if (o.t === 'v' || o.t === 'V') { ventana(d, sp, o.x, 1, o.w, Math.min(1.3, hg - 1.6), R() < .35); ht = 2.3; }
      else if (o.t === 'c' || o.t === 'C') { ht = Math.min(o.t === 'C' ? 3.1 : 2.6, hg - .32); d.f(o.x - .07, 0, o.w + .14, ht + .2, 'rgba(0,0,0,.28)'); d.sh(o.x, 0, o.w, ht, sp.sh || '#8d8f92'); d.f(o.x, ht, o.w, .16, 'rgba(60,60,64,.9)'); }
      else if (o.t === 'a') ht = abierto(d, sp, o.x, o.w, hg); else if (o.t === 'm') ht = maderas(d, sp, o.x, o.w, hg);
      else if (o.t === 'r') { ht = Math.min(2.2, hg - .4); d.f(o.x - .05, 0, o.w + .1, ht + .05, 'rgba(0,0,0,.3)'); d.g(o.x, 0, o.w, ht, '#2a2c30', '#14161a'); d.bars(o.x, 0, o.w, ht, sp.rj || K.ne, .11); }
      else if (o.t === 't') { d.f(o.x - .06, .94, o.w + .12, 1.32, 'rgba(60,40,24,.8)'); d.f(o.x, 1, o.w, 1.2, sp.post || '#3f8f3a'); for (let q = o.x + .14; q < o.x + o.w; q += .14) d.f(q, 1, .014, 1.2, 'rgba(0,0,0,.3)'); d.f(o.x + o.w / 2 - .012, 1, .024, 1.2, 'rgba(0,0,0,.45)'); ht = 2.3; }
      if (sp.cal && (o.t === 'p' || o.t === 'v') && hg > 2.8) { const y = Math.min(hg - .7, 2.4); d.f(o.x, y, o.w, .5, '#f2f0e8'); for (let a = o.x + .1; a < o.x + o.w - .05; a += .2) for (let b = y + .08; b < y + .45; b += .19) d.el(a + .04, b + .05, .06, .06, '#2a2c30'); }
      tope = Math.max(tope, ht);
    }
    if (pu) { d.f(pu.x + pu.w + .12, 1.35, .24, .34, '#b9b7ae'); d.f(pu.x + pu.w + .15, 1.4, .18, .16, '#3a3c40'); if (sp.num) { d.f(pu.x + .1, 2.2, .5, .17, '#f0efe9'); d.t(sp.num, pu.x + .35, 2.285, .1, '#1a1a1a', { mw: .44 }); } }
    /* pisos altos */
    for (let f = 1; f < n; f++) { const zf = hg + (f - 1) * hu, U = huecos(lado ? Array(Math.max(1, Math.round(w / 4.5))).fill('v').join('.') : (f === n - 1 && sp.u2) || sp.u || 'v', w, NATU), hv = Math.min(1.25, hu - 1.3);
      if (sp.ante) mater(d, 0, zf + .06, w, .86, sp.antem || 'bal', sp.ante);
      for (const o of U) {
        if (o.t === 'v' || o.t === 'V') ventana(d, sp, o.x, zf + .95, o.w, hv, R() < .4);
        else if (o.t === 'J') { d.f(o.sx + .05, zf + .92, o.sw - .1, hv + .16, 'rgba(0,0,0,.25)'); d.gl(o.sx + .1, zf + 1, o.sw - .2, hv, { c0: '#8fa9a4', c1: '#33443f', m: .62, tr: [hv * .5], fr: sp.vf || '#d8d2bc', lit: R() < .5 ? 'rgba(255,224,170,.5)' : null }); }
        else { d.f(o.x - .07, zf, o.w + .14, 2.14, 'rgba(0,0,0,.22)'); d.gl(o.x, zf + .04, o.w, 2.04, { c0: sp.gl === 'az' ? '#6f9ec4' : '#5f7482', c1: '#1c252c', m: o.w / 2, fr: sp.vf || '#e6e3da', lit: R() < .45 ? 'rgba(255,214,150,.55)' : null }); }
      } }
    /* avisos, rótulos de letras sueltas y cables de fachada */
    if (sp.av && !lado) { const av = sp.av, aw = av.ch ? Math.min(1.7, w * .5) : Math.min(w - .5, av.sub ? 6.4 : 5.2), ah = av.ch ? .55 : av.sub ? .95 : .7, y = av.alto && n > 1 ? hg + .25 : n === 1 ? Math.min(h - ah - .3, Math.max(tope + .25, h - ah - .9)) : Math.max(tope + .1, hg - ah - .08); aviso(d, av, av.ch ? w * .32 - aw / 2 : (w - aw) / 2, y, aw, ah); }
    if (sp.rot && !lado) d.t(sp.rot, w / 2, hg + .32, .24, 'rgba(90,86,80,.9)', { mw: w * .8, wt: '900' });
    if (!lado) for (let k = 0, m = 1 + ((R() * 2) | 0); k < m; k++) d.f(0, Math.min(h - .5, hg + .18 + k * .13 + R() * .1), w, .028, 'rgba(18,18,22,.8)');
    if (sp.conc) for (let x = 0; x < w; x += .22) d.el(x + .11, h - .06, .11, .1, 'rgba(70,70,74,.55)');
    if (placa && h > 3.2) { const px = placa.d ? w - .9 : .22, py = Math.min(h - .5, 2.62); d.f(px - .025, py - .025, .7, .33, '#f4f4f0'); d.f(px, py, .65, .28, '#1c7a3e'); d.t(placa.t, px + .325, py + .14, .12, '#ffffff', { mw: .56 }); }
  };
}
/* las que no son casas */
const pGuibe = con => (d, w, h) => {
  mater(d, 0, -1.2, w, h + 1.2, 'lad', '#e4e2da'); d.f(0, -1.2, w, 2.3, '#8a8780'); d.n(0, 0, w, 1.1, 6, ['rgba(40,40,40,.15)'], .1, .4); d.g(0, 1.1, w, .5, 'rgba(60,56,50,.3)', 'rgba(60,56,50,0)');
  if (con) { d.f(0, h - 1.8, w, 1.55, '#b3243a'); d.f(0, h - 1.86, w, .07, 'rgba(0,0,0,.3)'); d.t('GB', w * .15, h - 1, .62, '#ffffff', { wt: '900', it: 1, mw: w * .2, lit: '#ffd0d6' }); d.t('GUIBE', w * .6, h - .9, .64, '#ffffff', { wt: '900', mw: w * .56, lit: '#ffd0d6' }); d.t('C O C I N A S', w * .6, h - 1.45, .2, '#ffffff', { mw: w * .5, lit: '#ffd0d6' }); d.lit(0, h - 1.8, w, 1.55, 'rgba(255,90,110,.2)'); d.f(w * .16, 2.3, 1.2, 1.4, '#f0efe9'); d.f(w * .16 + .1, 2.6, 1, .9, '#c9d2d8'); }
  else { porton(d, { pc: '#8d8f92' }, w * .2, Math.min(3.4, w * .6), h - .6); d.f(0, h - .25, w, .25, '#d0cec6'); }
  d.f(0, h - .22, w, .04, 'rgba(0,0,0,.25)');
};
function pObra(d, w, h) {
  const hb = Math.min(4.2, h - 1.3); d.f(0, -1.2, w, h + 1.2, '#8f8d86'); d.n(0, 0, w, h, 8, ['rgba(50,50,50,.14)', 'rgba(230,230,230,.1)'], .08, .5); mater(d, 0, hb + .45, w, h - hb - .45, 'lad', '#9c5a40');
  d.f(0, hb, w, .45, '#9b9992'); d.f(0, hb - .04, w, .04, 'rgba(0,0,0,.35)'); for (const x of [0, w * .36, w * .7, w - .35]) d.f(x, -1.2, .35, hb + 1.2, '#a09e97');
  d.sh(.35, 0, w * .36 - .35, hb - .1, '#3c3e42'); d.g(w * .36 + .35, 0, w * .34 - .35, hb - .1, '#16161a', '#34322e'); d.f(w * .42, 0, w * .2, .9, '#b9bcc0'); d.f(w * .44, .9, w * .16, .5, '#8a8f96'); d.lit(w * .36 + .35, 0, w * .34 - .35, hb - .1, 'rgba(255,230,180,.3)');
  d.f(w * .7 + .35, 0, w * .3 - .7, hb - .1, '#17181a'); d.bars(w * .7 + .35, 0, w * .3 - .7, hb - .1, '#2a2a2e', .13); d.f(w * .74, 1.5, .8, 1, '#e8cf3a'); for (let x = .4; x < w; x += 1.1) d.f(x, h - .5, .03, .5, '#5a3a2a');
}
function pMuro(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#e3c53a'); d.n(0, 0, w, h, 5, ['rgba(90,70,20,.14)', 'rgba(255,255,255,.14)'], .08, .5); d.graf(.2, .15, w - .4, h - .45, Math.max(3, Math.round(w / 1.6))); d.scr(0, .1, w, h * .7, Math.round(w / 1.5)); d.g(0, -1.2, w, 1.7, 'rgba(50,42,34,0)', 'rgba(50,42,34,.4)'); d.f(0, h - .1, w, .1, 'rgba(0,0,0,.3)'); }
function pRayas(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#e8c22c'); for (let x = -h; x < w + h; x += .44) d.poly([[x, 0], [x + .22, 0], [x + .22 + h * .8, h], [x + h * .8, h]], '#1b1b1e'); d.f(0, h - .5, w, .5, '#e8c22c'); d.f(0, -1.2, w, 1.5, '#e8c22c'); d.f(w * .2 - .05, .95, w * .6 + .1, 1, '#e8c22c'); d.f(w * .2, 1, w * .6, .9, '#20262c'); d.f(0, h - .08, w, .08, 'rgba(0,0,0,.35)'); }
function pCentro(d, w, h) {
  const G0 = '#9c9c97'; d.f(0, -1.2, w, h + 1.2, G0); for (let q = .2; q < h; q += .2) d.f(0, q, w, .02, 'rgba(0,0,0,.2)'); for (let k = 0, m = w * h * 3; k < m; k++) { const x = d.R() * w, y = Math.floor(d.R() * h / .2) * .2; d.f(x, y, .4, .2, d.R() < .5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.07)'); d.f(x, y, .02, .2, 'rgba(0,0,0,.14)'); }
  /* bloque verde del norte */
  d.f(0, -1.2, w * .18, h + 1.2, '#2fa84f'); d.g(0, 0, w * .18, h, 'rgba(0,0,0,.12)', 'rgba(0,0,0,0)'); d.gl(w * .05, 1, w * .09, 1.4, { c0: '#8fa9b4', c1: '#33444f', m: w * .045, fr: '#f0f0ec', lit: 'rgba(255,236,190,.5)' });
  /* muro del letrero */
  const lx = w * .26; for (const [t, y] of [['CENTRO VIDA', 3.55], ['DEL ADULTO', 3.05], ['MAYOR', 2.55]]) d.t(t, lx, y, .3, '#35363a', { wt: '900', mw: w * .13 });
  d.poly([[lx - .32, 1.95], [lx + .32, 1.95], [lx + .32, 1.45], [lx, 1.15], [lx - .32, 1.45]], '#c62a2e'); d.f(lx - .2, 1.62, .4, .06, '#f0e9e0'); d.f(lx - .03, 1.4, .06, .46, '#f0e9e0');
  /* entrada: persianas arriba, vidrio abajo y los dos paneles verdes */
  const ex = w * .345, ew = w * .37, ey = 2.75; d.f(ex, ey, ew, 1.75, '#8b8d8c'); for (let q = ey + .05; q < ey + 1.7; q += .07) d.f(ex, q, ew, .025, 'rgba(0,0,0,.3)'); for (let k = 0; k <= 10; k++) d.f(ex + ew * k / 10 - .03, ey, .06, 1.75, '#6f7170'); d.f(ex, ey - .12, ew, .12, '#77797a');
  d.gl(ex, 0, ew * .62, ey - .12, { c0: '#4a5a62', c1: '#141a1e', m: ew * .62 / 5, tr: [1.1, 2.05], fr: '#2e3034', lit: 'rgba(255,240,205,.6)' }); for (const y of [.75, .95, 1.15, 1.35, 1.55]) d.f(ex + ew * .2, y, ew * .22, .08, 'rgba(236,240,240,.55)');
  d.gl(ex + ew * .62, 0, ew * .38, ey - .12, { c0: '#4a5a62', c1: '#141a1e', m: ew * .19, fr: '#2e3034', lit: 'rgba(255,240,205,.4)' }); d.poly([[ex + ew * .6, 0], [ex + ew * .68, 0], [ex + ew * .64, ey - .12], [ex + ew * .56, ey - .12]], '#bfd23a'); d.f(ex + ew * .72, 0, ew * .14, ey - .12, '#3f9c3a');
  /* muro sur con su ventana baja */
  d.gl(w * .8, .9, w * .12, 1.1, { c0: '#8fa9b4', c1: '#33444f', m: w * .03, fr: '#d8d8d4' }); d.g(0, h - .9, w, .9, 'rgba(0,0,0,.5)', 'rgba(0,0,0,0)'); d.g(0, -1.2, w, 1.6, 'rgba(50,46,40,0)', 'rgba(50,46,40,.25)');
}
const ESP = { guibe: pGuibe(true), guibe2: pGuibe(false), obra: pObra };

/* ───────── antes de levantar la ciudad ───────── */
export function prepCarrera8() {
  if (!W.roads || !W.nb) return; const P = eje(); if (!P) return;
  W.bPlain = W.bPlain || new Map();
  /* las bocacalles de verdad (el mapa las trae sin nudo: cruzan sin tocarse) y los ganchos: en el tramo no van el andén, los carros ni los postes de siempre */
  const otros = new Set();
  W.roads.forEach(r => { if (r.cls > 2 || r.P === P || otros.has(r.P)) return; const Q = r.P; for (let k = r.a; k < r.b; k++) { const x = Q[k * 2], y = Q[k * 2 + 1]; if (x < 3820 || x > 4345 || y < 3270 || y > 3400) continue; const a = st(x, y), b = st(Q[k * 2 + 2], Q[k * 2 + 3]); if (a[0] > S0 - 4 && a[0] < S1 + 4 && (Math.abs(a[1]) < 9 || a[1] * b[1] < 0)) { otros.add(Q); if (a[1] * b[1] < 0 && Math.abs(a[0] - b[0]) < 6) { const sc = (a[0] + b[0]) / 2; C8.cruces.forEach((c, i) => { if (Math.abs(c - sc) < 6) C8.cruces[i] = sc; }); } break; } } });
  const gancho = (Q, k) => { const prev = Q[k]; Q[k] = (x, y) => (prev && prev(x, y)) || dentro(x, y); };
  const tramo = Q => { const prev = Q.sinAndenSeg; Q.sinAndenSeg = (a, b, c, d) => (prev && prev(a, b, c, d)) || enTramo(a, b, c, d); };
  gancho(P, 'sinAnden'); gancho(P, 'sinPoste'); tramo(P); P.ladoFarola = 1; for (const Q of otros) { gancho(Q, 'sinAnden'); gancho(Q, 'sinPoste'); gancho(Q, 'sinFarola'); tramo(Q); } C8.otros = otros;
  /* el parqueadero de la esquina de la calle 9: los dos volúmenes que traía el mapa se quitan */
  for (let b = 0; b < W.nb; b++) { const cx = W.bCx[b], cy = W.bCy[b]; if (cx < 3840 || cx > 3875 || cy < 3335 || cy > 3362) continue; const q = st(cx, cy); if (q[1] < -5 && q[1] > -15 && q[0] > 143 && q[0] < 161) W.bHide[b] = 1; }
  const L = lotes();
  L.forEach((l, i) => {
    const sp = l.sp = espec(l, i), F = l.F = marco(l.b, l.k, pt((l.s0 + l.s1) / 2, 0)), b = l.b, R = rnd(900 + i * 17);
    const partes = sp.multi || [[0, 1, sp]], nmax = Math.max(...partes.map(p => p[2].n || 1)), mayor = partes.slice().sort((p, q) => (q[1] - q[0]) - (p[1] - p[0]))[0][2];
    l.h = mayor.h || [0, 4.1, 6.6, 9.4, 12.3][nmax] + (R() - .5) * .5;
    for (const p of partes) if (Array.isArray(p[2].g)) { const s2 = p[2]; s2._k = s2._k || 0; l.g = s2.g[Math.min(s2.g.length - 1, s2._k++)]; }
    const g0 = gz(F.a[0] + F.nx * 1.2, F.a[1] + F.ny * 1.2), g1 = gz(F.c[0] + F.nx * 1.2, F.c[1] + F.ny * 1.2); l.zb = (g0 + g1) / 2 + Math.abs(g1 - g0) * .2 + ZA - .02;
    const piso = W.bZ1[b] - W.bH[b]; W.bZ1[b] = l.zb + l.h; W.bH[b] = Math.max(2.6, W.bZ1[b] - piso); W.bKind[b] = 0; if (nmax >= 3 || mayor.terr || mayor.esp) W.bRect[b] = 0;
    const c = hex3(mayor.w); W.bAttr[b] |= 16; W.bRGB[b * 3] = c[0]; W.bRGB[b * 3 + 1] = c[1]; W.bRGB[b * 3 + 2] = c[2]; W.bPlain.set(b, -1);
  });
  /* el Centro Vida: el volumen del mapa queda de bloque gris, sin fachada genérica */
  { let best = -1, bd = 14; for (let b = 0; b < W.nb; b++) { const d = Math.hypot(W.bCx[b] - CENTRO[0], W.bCy[b] - CENTRO[1]); if (d < bd && W.bR[b] > 18) { bd = d; best = b; } }
    if (best >= 0) { C8.centro = best; W.bPlain.set(best, -1); W.bKind[best] = 0; W.bRect[best] = 0; W.bAttr[best] |= 16; W.bRGB[best * 3] = 156; W.bRGB[best * 3 + 1] = 156; W.bRGB[best * 3 + 2] = 151; } }
  /* árboles del mapa y monte silvestre: en la calle no hay */
  if (W.cellPT) for (let c = 0; c < W.cellPT.length; c++) { const T = W.cellPT[c]; if (!T) continue; let w = 0; for (let k = 0; k < T.length; k += 2) if (!dentro(T[k], T[k + 1])) { T[w++] = T[k]; T[w++] = T[k + 1]; } if (w < T.length) T.length = w; }
  W.noWild = (W.noWild || []).concat([[pt(S0, 7.4), pt(S1, 7.4), pt(S1, -7.4), pt(S0, -7.4)]]);
  C8.lotes = L; C8.listo = true;
}

/* ───────── texturas ───────── */
const repetida = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
function texPiso() {   /* cuatro andenes en un lienzo: concreto, baldosa salmón, ajedrez crema y rojo, granito veteado; cada cuadrante son 1,2 m */
  return tex(512, 512, (c, w) => { const R = rnd(81), q = w / 2;
    const cel = (ox, oy, n, col) => { const s = q / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { c.fillStyle = col(i, j); c.fillRect(ox + i * s, oy + j * s, s, s); } c.fillStyle = 'rgba(40,34,30,.5)'; for (let k = 0; k <= n; k++) { c.fillRect(ox + k * s - 1, oy, 2, q); c.fillRect(ox, oy + k * s - 1, q, 2); } };
    cel(0, 0, 2, () => ['#b6b3aa', '#aeaba2', '#bbb8af', '#b1aea6'][(R() * 4) | 0]); cel(q, 0, 4, () => ['#d99a84', '#d4937c', '#de a28c'.replace(' ', ''), '#cf8e78'][(R() * 4) | 0]);
    cel(0, q, 4, (i, j) => ((i + j) & 1 ? '#b8523e' : '#e6dcc0')); cel(q, q, 3, () => ['#c9c5bb', '#c2beb4', '#d0ccc2'][(R() * 3) | 0]);
    for (let k = 0; k < 9000; k++) { c.fillStyle = k % 3 ? 'rgba(60,56,50,.1)' : 'rgba(255,255,255,.1)'; c.fillRect(R() * w, R() * w, 1 + R() * 2, 1 + R() * 2); }
    for (let k = 0; k < 1500; k++) { c.fillStyle = k % 2 ? 'rgba(40,40,44,.3)' : 'rgba(250,250,250,.3)'; c.fillRect(q + R() * q, q + R() * q, 1 + R() * 3, 1 + R() * 1.5); }
    for (let k = 0; k < 14; k++) { const x = R() * w, y = R() * w, r = 16 + R() * 40, g = c.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, 'rgba(50,46,40,.16)'); g.addColorStop(1, 'rgba(50,46,40,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } });
}
function texCalzada() {   /* una losa de 4 × 3,5 m: concreto viejo y gris, juntas, fisuras, parches y manchas de aceite */
  return repetida(tex(256, 256, (c, w) => { const R = rnd(53); c.fillStyle = '#8a8984'; c.fillRect(0, 0, w, w);
    for (let k = 0; k < 6200; k++) { c.fillStyle = k % 3 ? 'rgba(40,40,42,.08)' : 'rgba(225,223,215,.08)'; const s = 1 + R() * 3; c.fillRect(R() * w, R() * w, s * 1.6, s * .8); }
    for (let k = 0; k < 9; k++) { const x = R() * w, y = R() * w, r = 12 + R() * 30, g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, k % 3 ? 'rgba(30,30,34,.16)' : 'rgba(215,212,200,.12)'); g.addColorStop(1, 'rgba(30,30,34,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
    for (const x of [62, 192]) { const g = c.createLinearGradient(x - 26, 0, x + 26, 0); g.addColorStop(0, 'rgba(40,40,42,0)'); g.addColorStop(.5, 'rgba(40,40,42,.1)'); g.addColorStop(1, 'rgba(40,40,42,0)'); c.fillStyle = g; c.fillRect(x - 26, 0, 52, w); }
    c.strokeStyle = 'rgba(34,34,36,.4)'; c.lineWidth = 1; c.beginPath(); let x = 150, y = 40; c.moveTo(x, y); while (y < 200) { x += (R() - .5) * 30; y += 8 + R() * 16; c.lineTo(x, y); } c.stroke();
    c.fillStyle = 'rgba(40,40,42,.5)'; c.fillRect(0, 0, w, 1.6); c.fillRect(0, 0, 1.6, w); c.fillRect(128, 0, 1.2, w); }));
}
const CAL = { cra: [0, 0, 768, 160], cl4: [0, 176, 768, 336], reja: [784, 0, 912, 256], tapa: [784, 272, 912, 400], raya: [928, 0, 1008, 256], flecha: [0, 352, 320, 512], peaton: [336, 352, 496, 512], sentido: [516, 356, 764, 444] };
function texCalcos() {   /* lo pintado y lo empotrado en la calzada, con transparencia */
  const t = tex(1024, 512, c => { const R = rnd(29), letra = (s, x, y) => { c.font = '900 150px Arial, Helvetica, sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillStyle = 'rgba(238,236,226,.92)'; c.fillText(s, x, y + 6); };
    c.clearRect(0, 0, 1024, 512); letra('Cra. 8', 384, 80); letra('Cl. 4', 384, 256);
    c.fillStyle = 'rgba(238,236,226,.9)'; c.fillRect(934, 4, 68, 248); c.beginPath(); c.moveTo(10, 432); c.lineTo(110, 366); c.lineTo(110, 408); c.lineTo(310, 408); c.lineTo(310, 456); c.lineTo(110, 456); c.lineTo(110, 498); c.closePath(); c.fill();
    c.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 5200; k++) { c.fillStyle = 'rgba(0,0,0,' + (.25 + R() * .6).toFixed(2) + ')'; const s = 1 + R() * 5; c.fillRect(R() * 1024, R() * 512, s * 1.8, s * .7); } c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#2a2a2c'; c.fillRect(784, 0, 128, 256); c.fillStyle = '#0e0e10'; for (let y = 14; y < 244; y += 22) c.fillRect(796, y, 104, 12); c.strokeStyle = '#4a4a4c'; c.lineWidth = 6; c.strokeRect(787, 3, 122, 250);
    c.fillStyle = '#6f6d68'; c.beginPath(); c.arc(848, 336, 62, 0, 6.2832); c.fill(); c.fillStyle = '#4c4b48'; c.beginPath(); c.arc(848, 336, 52, 0, 6.2832); c.fill(); c.strokeStyle = '#6a6964'; c.lineWidth = 3; for (let k = -40; k <= 40; k += 16) { c.beginPath(); c.moveTo(848 + k, 296); c.lineTo(848 + k, 376); c.stroke(); c.beginPath(); c.moveTo(808, 336 + k); c.lineTo(888, 336 + k); c.stroke(); }
    /* señal de peatones (rombo amarillo) y de sentido único */
    c.save(); c.translate(416, 432); c.rotate(Math.PI / 4); c.fillStyle = '#f2c21a'; c.fillRect(-54, -54, 108, 108); c.strokeStyle = '#1a1a1a'; c.lineWidth = 5; c.strokeRect(-47, -47, 94, 94); c.restore();
    c.fillStyle = '#1a1a1a'; c.beginPath(); c.arc(417, 402, 9, 0, 6.2832); c.fill(); c.lineWidth = 9; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#1a1a1a'; c.beginPath(); c.moveTo(416, 416); c.lineTo(414, 442); c.lineTo(402, 468); c.moveTo(414, 442); c.lineTo(430, 466); c.moveTo(400, 434); c.lineTo(416, 422); c.lineTo(432, 436); c.stroke();
    c.fillStyle = '#f4f4f0'; c.fillRect(518, 358, 244, 84); c.fillStyle = '#141414'; c.fillRect(524, 364, 232, 72); c.fillStyle = '#f4f4f0'; c.beginPath(); c.moveTo(744, 400); c.lineTo(700, 374); c.lineTo(700, 390); c.lineTo(538, 390); c.lineTo(538, 410); c.lineTo(700, 410); c.lineTo(700, 426); c.closePath(); c.fill(); });
  return t;
}
function texMalla() { return repetida(tex(64, 64, c => { c.clearRect(0, 0, 64, 64); c.strokeStyle = 'rgba(150,152,150,.95)'; c.lineWidth = 2.2; for (let k = -64; k <= 128; k += 16) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + 64, 64); c.stroke(); c.beginPath(); c.moveTo(k + 64, 0); c.lineTo(k, 64); c.stroke(); } })); }

/* ───────── piezas ───────── */
function caja(B, F, u0, u1, o0, o1, z0, z1, col) {
  const p = (u, o, z) => enF(F, u, o, z);
  B.quad(p(u0, o1, z0), p(u1, o1, z0), p(u1, o1, z1), p(u0, o1, z1), null, col); B.quad(p(u1, o0, z0), p(u0, o0, z0), p(u0, o0, z1), p(u1, o0, z1), null, col);
  B.quad(p(u0, o0, z1), p(u0, o1, z1), p(u1, o1, z1), p(u1, o0, z1), null, col); B.quad(p(u0, o0, z0), p(u1, o0, z0), p(u1, o1, z0), p(u0, o1, z0), null, col);
  B.quad(p(u0, o0, z0), p(u0, o1, z0), p(u0, o1, z1), p(u0, o0, z1), null, col); B.quad(p(u1, o1, z0), p(u1, o0, z0), p(u1, o0, z1), p(u1, o1, z1), null, col);
}
/* barra de sección cuadrada entre dos puntos del mapa */
function barra(B, a, b, r, col) { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), ux = l > .01 ? -dy / l * r : r, uy = l > .01 ? dx / l * r : 0, tx = l > .01 ? dx / l * r : 0, ty = l > .01 ? dy / l * r : r;
  const C = (p, i) => [p[0] + (i === 0 || i === 3 ? -1 : 1) * ux + (i < 2 ? -1 : 1) * tx, p[1] + (i === 0 || i === 3 ? -1 : 1) * uy + (i < 2 ? -1 : 1) * ty, p[2]];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; B.quad(C(a, i), C(a, j), C(b, j), C(b, i), null, col); } }
/* tubo de n caras, de radio r0 abajo y r1 arriba */
function tubo(B, x, y, z0, z1, r0, r1, col, n) { n = n || 7; for (let k = 0; k < n; k++) { const a0 = k / n * 6.2832, a1 = (k + 1) / n * 6.2832, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1), sh = .8 + .2 * Math.cos(a0 - .9), c = [col[0] * sh, col[1] * sh, col[2] * sh];
  B.quad([x + c0 * r0, y + s0 * r0, z0], [x + c1 * r0, y + s1 * r0, z0], [x + c1 * r1, y + s1 * r1, z1], [x + c0 * r1, y + s0 * r1, z1], null, c); B.tri([x, y, z1], [x + c0 * r1, y + s0 * r1, z1], [x + c1 * r1, y + s1 * r1, z1], null, col); } }
/* disco de canto (una rueda, una antena): eje a lo ancho, centro en (u, zc) */
function disco(B, F, u, o0, o1, zc, r, col, n) { n = n || 10; const P = (a, o) => enF(F, u + Math.cos(a) * r, o, zc + Math.sin(a) * r);
  for (let k = 0; k < n; k++) { const a0 = k / n * 6.2832, a1 = (k + 1) / n * 6.2832; B.quad(P(a0, o0), P(a1, o0), P(a1, o1), P(a0, o1), null, col); B.tri(enF(F, u, o0, zc), P(a1, o0), P(a0, o0), null, col); B.tri(enF(F, u, o1, zc), P(a0, o1), P(a1, o1), null, col); } }
/* moto parqueada: F en su centro, u hacia delante */
function moto(B, F, z, col) { const ne = [.05, .05, .06], c = rgb(col), cr = [.6, .61, .63];
  for (const u of [-.64, .66]) { disco(B, F, u, -.055, .055, z + .3, .3, ne, 10); disco(B, F, u, -.065, .065, z + .3, .13, cr, 6); }
  caja(B, F, -.3, .3, -.11, .11, z + .28, z + .58, [.22, .22, .24]); caja(B, F, -.08, .42, -.13, .13, z + .6, z + .86, c); caja(B, F, -.72, -.08, -.12, .12, z + .7, z + .82, ne); caja(B, F, -.95, -.62, -.08, .08, z + .7, z + .9, c);
  caja(B, F, -.95, -.6, -.07, .07, z + .54, z + .6, ne); caja(B, F, -.85, -.2, .12, .19, z + .3, z + .38, cr); barra(B, enF(F, .66, 0, z + .3), enF(F, .43, 0, z + 1.03), .03, cr);
  caja(B, F, .4, .46, -.32, .32, z + 1, z + 1.05, ne); caja(B, F, .5, .58, -.08, .08, z + .82, z + .98, [.92, .92, .86]); }
/* marco de una pieza suelta sobre la calle: u a lo largo (hacia el oriente), o hacia el norte */
const marcoEje = (s, o) => { const q = at(s); return { a: [q[0] - q[3] * o, q[1] + q[2] * o], tx: q[2], ty: q[3], nx: -q[3], ny: q[2] }; };
/* toldos, aleros de teja y balcones de una casa (o de una parte de ella): F es el muro, u0 su arranque, w su ancho, zb el andén */
function relieve(B, F, u0, w, zb, h, sp, gtok) {
  const { n, hg, hu } = pisos(sp, h), H = huecos(gtok, w, NAT), col = c => rgb(c);
  for (const o of H) if (o.t === 'p') caja(B, F, u0 + o.x - .12, u0 + o.x + o.w + .12, .1, .46, zb - .6, zb + .13, [.6, .59, .56]);
  if (sp.aw || sp.awp || sp.awu) { const c = col(sp.aw || sp.awp || sp.awu), corrido = /[ca]/.test(gtok || '') && sp.aw, T = corrido ? [[.15, w - .15, Math.min(2.9, hg - .1)]] : H.filter(o => (sp.awp ? o.t === 'P' : sp.awu ? o === H[H.length - 1] : 'vVpt'.includes(o.t))).map(o => [o.x - .2, o.x + o.w + .2, o.t === 'v' || o.t === 'V' || o.t === 't' ? 2.62 : Math.min(2.75, hg - .12)]);
    for (const [a, b, z] of T) { const p = (u, o, zz) => enF(F, u0 + u, o, zb + zz), dp = corrido ? 1.15 : .7; B.quad(p(a, .1, z), p(a, dp, z - .34), p(b, dp, z - .34), p(b, .1, z), null, c); B.quad(p(a, dp, z - .34), p(a, dp, z - .5), p(b, dp, z - .5), p(b, dp, z - .34), null, [c[0] * .8, c[1] * .8, c[2] * .8]); } }
  if (sp.teja) { const dp = sp.teja > 1 ? 1 : .72, zt = zb + h; for (let a = 0; a < w; a += .5) { const b = Math.min(w, a + .5), k = .82 + hash2(a * 3.1 + u0, w) * .3, c = [.62 * k, .3 * k, .2 * k], p = (u, o, zz) => enF(F, u0 + u, o, zz); B.quad(p(a, -.1, zt + .16), p(a, dp, zt - .2), p(b, dp, zt - .2), p(b, -.1, zt + .16), null, c); }
    const p = (u, o, zz) => enF(F, u0 + u, o, zz); B.quad(p(0, .05, zt - .02), p(w, .05, zt - .02), p(w, dp, zt - .26), p(0, dp, zt - .26), null, [.2, .14, .1]); B.quad(p(0, dp, zt - .2), p(0, dp, zt - .28), p(w, dp, zt - .28), p(w, dp, zt - .2), null, [.45, .22, .15]); }
  for (let f = 1; f < n; f++) { const zf = zb + hg + (f - 1) * hu, tok = (f === n - 1 && sp.u2) || sp.u || 'v', U = huecos(tok, w, NATU), cor = tok.includes('B'), T = cor ? [[.15, w - .15]] : U.filter(o => o.t === 'b').map(o => [o.sx + .08, o.sx + o.sw - .08]);
    for (const [a, b] of T) { const cs = [.78, .76, .72]; caja(B, F, u0 + a, u0 + b, .08, .88, zf - .13, zf, cs);
      if (sp.bal === 'par') { const c = col(sp.balc || sp.w); caja(B, F, u0 + a, u0 + b, .8, .88, zf, zf + .9, c); caja(B, F, u0 + a, u0 + a + .08, .08, .8, zf, zf + .9, c); caja(B, F, u0 + b - .08, u0 + b, .08, .8, zf, zf + .9, c); }
      else { const c = sp.bal === 'bal' ? [.9, .88, .82] : sp.bal === 'mad' ? [.3, .2, .13] : col(sp.rj || K.ne), g = sp.bal === 'bal' ? .07 : .025, st2 = sp.bal === 'bal' ? .22 : .16; caja(B, F, u0 + a, u0 + b, .82, .88, zf + .9, zf + .96, c); caja(B, F, u0 + a, u0 + b, .83, .87, zf + .06, zf + .1, c);
        for (let u = a + .04; u < b; u += st2) caja(B, F, u0 + u, u0 + u + g, .85 - g / 2, .85 + g / 2, zf + .1, zf + .9, c); for (const u of [a, b - .04]) { caja(B, F, u0 + u, u0 + u + .04, .08, .88, zf + .9, zf + .96, c); caja(B, F, u0 + u, u0 + u + .04, .44, .48, zf, zf + .9, c); } }
      if (sp.mat) for (let u = a + .3; u < b - .2; u += .55) caja(B, F, u0 + u, u0 + u + .3, .5, .78, zf + .9, zf + 1.25, [.2, .42 + hash2(u, zf) * .2, .16]); } }
  if (!sp.teja && w > 3.5 && hash2(u0 * 1.7 + w, zb) < .3) { const u = u0 + w * (.25 + hash2(zb, w) * .5), z = zb + h; caja(B, F, u - .03, u + .03, -.5, -.44, z - .1, z + .55, [.5, .5, .52]); antena(B, F, u, -.47, z + .72); }
  if (sp.perg) { const z = zb + h; for (let u = .3; u < w; u += .8) caja(B, F, u0 + u, u0 + u + .08, -2.2, .2, z + 2.1, z + 2.2, [.36, .24, .16]); for (const u of [.3, w - .4]) caja(B, F, u0 + u, u0 + u + .1, -.1, 0, z, z + 2.1, [.36, .24, .16]); }
}
/* antena parabólica: un plato inclinado que mira al cielo del norte */
function antena(B, F, u, o, z) { const n = 9, r = .36, P = a => enF(F, u + Math.cos(a) * r, o + Math.sin(a) * r * .55, z + Math.sin(a) * r * .8), c0 = enF(F, u, o + .1, z - .06);
  for (let k = 0; k < n; k++) { const a0 = k / n * 6.2832, a1 = (k + 1) / n * 6.2832; B.tri(c0, P(a0), P(a1), null, k % 2 ? [.82, .83, .84] : [.74, .75, .77]); } barra(B, c0, enF(F, u, o + .34, z + .12), .012, [.4, .4, .42]); }
/* camión de estacas con su carpa negra: F en el centro del costado derecho, mirando hacia +u */
function camion(B, F, col) {
  const c = rgb(col), ne = [.06, .06, .07], ma = [.42, .3, .2]; caja(B, F, -3.4, 3.2, .25, 1.95, .55, .75, [.12, .12, .13]);
  caja(B, F, 1.5, 3.3, .1, 2.1, .75, 2.5, c); caja(B, F, 3.1, 3.32, .25, 1.95, 1.55, 2.3, [.1, .14, .18]); caja(B, F, 3.3, 3.42, .15, 2.05, .6, 1.05, [.7, .7, .72]);
  caja(B, F, -3.5, 1.35, .05, 2.15, .75, .9, ma); for (let u = -3.5; u < 1.3; u += .6) { caja(B, F, u, u + .08, .03, .09, .9, 2.1, ma); caja(B, F, u, u + .08, 2.11, 2.17, .9, 2.1, ma); } for (const z of [1.2, 1.6, 2]) { caja(B, F, -3.5, 1.35, .04, .08, z, z + .16, ma); caja(B, F, -3.5, 1.35, 2.12, 2.16, z, z + .16, ma); }
  caja(B, F, -3.45, 1.3, .1, 2.1, 2.1, 3.05, ne); caja(B, F, -3.3, 1.15, .4, 1.8, 3.05, 3.3, ne);
  for (const u of [-2.4, -1.5, 2.3]) for (const o of [.1, 1.75]) caja(B, F, u - .42, u + .42, o, o + .35, 0, .84, [.05, .05, .055]);
}

/* ───────── las mallas ───────── */
export function buildCarrera8() {
  if (!C8.listo || C8.ready || !W.cellR) return; const grp = new THREE.Group(); grp.name = 'carrera-8'; C8.group = grp;
  const CR = C8.cruces, DS = THREE.DoubleSide, off = f => ({ polygonOffset: true, polygonOffsetFactor: -f, polygonOffsetUnits: -2 * f });
  const mPiso = new THREE.MeshStandardMaterial(Object.assign({ map: texPiso(), vertexColors: true, roughness: .95, side: DS }, off(2))), mCalz = new THREE.MeshStandardMaterial(Object.assign({ map: texCalzada(), vertexColors: true, roughness: .93, side: DS }, off(1.6)));
  const mCalco = new THREE.MeshStandardMaterial(Object.assign({ map: texCalcos(), transparent: true, depthWrite: false, roughness: .9, side: DS }, off(5))), mLiso = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: DS }), mMalla = new THREE.MeshStandardMaterial({ map: texMalla(), alphaTest: .4, roughness: .7, metalness: .3, side: DS });
  const BP = new Buf(), BC = new Buf(), BK = new Buf(), BL = new Buf(), BM = new Buf(), BG = new Buf(), L = C8.lotes, QN = [], QS = [];
  /* 1. fachadas: cada lote cuelga la suya (o las suyas, si el mapa juntó dos casas en un solo edificio) y, si hace esquina, también el costado */
  const PAR = {};
  const cuelga = (Q, F, paint, u0, u1, z0, z1, lo) => Q.push({ p0: enF(F, u0, .12, 0), p1: enF(F, u1, .12, 0), z0, z1, paint, below: 1.1, w: u1 - u0, h: z1 - z0, k: lo });
  for (const l of L) {
    const sp = l.sp, F = l.F, Q = l.sd > 0 ? QN : QS, partes = sp.multi || [[0, 1, sp]], zt = W.bZ1[l.b];
    /* ¿hace esquina? entonces lleva placa de nomenclatura y se le pinta también el costado sobre la bocacalle */
    const CC = [...CR, C8.L], ci = CC.findIndex(c => Math.abs(c + 3.4 - l.s0) < 4.5 || Math.abs(c - 3.4 - l.s1) < 4.5), cerca = ci < 0 ? undefined : CC[ci], este = cerca !== undefined && Math.abs(cerca - 3.4 - l.s1) < 4.5, pe = este === (l.sd > 0) ? partes.length - 1 : 0;
    partes.forEach(([f0, f1, s2], pi) => { const u0 = f0 * F.l, u1 = f1 * F.l, s3 = s2 === sp && l.g !== undefined ? Object.assign({}, s2, { _g: l.g }) : s2, gtok = s3._g !== undefined ? s3._g : Array.isArray(s3.g) ? s3.g[0] : s3.g;
      if (Array.isArray(s3.g) && s3._g === undefined) s3._g = gtok; cuelga(Q, F, s3.esp ? ESP[s3.esp] : casa(s3, false, cerca !== undefined && pi === pe ? { t: 'Cra. 8', d: este === (l.sd > 0) } : null), u0, u1, l.zb, zt, 1); if (!s3.esp) relieve(BL, F, u0, u1 - u0, l.zb, zt - l.zb, s3, gtok || ''); });
    if (cerca === undefined) continue;
    const P = ringOf(l.b).P; let bk = -1, bl = 3;
    for (let k = 0; k < P.length; k++) { if (k === l.k) continue; const p = P[k], q = P[(k + 1) % P.length], a = st(p[0], p[1]), e = st(q[0], q[1]), len = Math.hypot(q[0] - p[0], q[1] - p[1]); if (Math.abs(a[1] - e[1]) / len < .8) continue; const sm = (a[0] + e[0]) / 2; if ((este ? sm > l.s1 - 1.5 : sm < l.s0 + 1.5) && len > bl) { bl = len; bk = k; } }
    if (bk >= 0) { const F2 = marco(l.b, bk, pt(cerca, l.sd * (l.off + 4))), base = partes[pe][2]; PAR[ci + '_' + l.sd + '_' + (este ? -1 : 1)] = Math.abs(st((F2.a[0] + F2.c[0]) / 2, (F2.a[1] + F2.c[1]) / 2)[0] - cerca); const pl = { t: 'Cl. ' + (9 - ci), d: Math.abs(st(F2.c[0], F2.c[1])[1]) < Math.abs(st(F2.a[0], F2.a[1])[1]) }; cuelga(Q, F2, base.esp ? casa({ n: 1, w: base.w, m: 'lad' }, true, pl) : casa(base, true, pl), 0, F2.l, l.zb, zt, .6); }
  }
  /* 2. el paramento: hasta dónde llega el andén en cada punto (cada medio metro), y con qué baldosa */
  const NF = Math.ceil((S1 - S0) / .5) + 1, FN = new Float32Array(NF).fill(NaN), FS = new Float32Array(NF).fill(NaN), TN = new Uint8Array(NF), TS = new Uint8Array(NF);
  for (const l of L) { const A = l.sd > 0 ? FN : FS, T = l.sd > 0 ? TN : TS, sp = (l.sp.multi ? l.sp.multi[0][2] : l.sp); for (let i = Math.max(0, Math.ceil((l.s0 - S0) / .5)); i <= Math.min(NF - 1, Math.floor((l.s1 - S0) / .5)); i++) { A[i] = clamp(l.off, 5.2, 7.3); T[i] = sp.and || 0; } }
  for (const A of [FN, FS]) { let last = -1; for (let i = 0; i < NF; i++) if (!isNaN(A[i])) { if (last < 0) for (let k = 0; k < i; k++) A[k] = A[i]; else for (let k = last + 1; k < i; k++) A[k] = lerp(A[last], A[i], (k - last) / (i - last)); last = i; } for (let k = last + 1; k < NF; k++) A[k] = last >= 0 ? A[last] : 6.6; }
  const Fd = (sd, s) => { const A = sd > 0 ? FN : FS, x = clamp((s - S0) / .5, 0, NF - 1.001), i = x | 0; return lerp(A[i], A[i + 1], x - i); }, Td = (sd, s) => (sd > 0 ? TN : TS)[clamp(Math.round((s - S0) / .5), 0, NF - 1)];
  FL = Fd;
  /* 3. calzada: losas de 4 × 3,5 m, de sardinel a sardinel */
  for (let i = Math.floor(S0 / 1.75); i * 1.75 < S1; i++) { const sa = Math.max(S0, i * 1.75), sb = Math.min(S1, (i + 1) * 1.75); if (sb - sa < .05) continue;
    for (let o = -HW; o < HW; o += 2) { const k = .84 + hash2(Math.floor(i / 2) * 1.7, o < 0 ? 3 : 9) * .16, c = [k, k, k * .99], va = sa / 3.5, vb = sb / 3.5, ua = (o + HW) / 4, ub = (o + 2 + HW) / 4; BC.quad(p3(sa, o, ZC), p3(sb, o, ZC), p3(sb, o + 2, ZC), p3(sa, o + 2, ZC), [ua, va, ua, vb, ub, vb, ub, va], c); } }
  /* 4. andenes, sardineles y remates de esquina */
  const TR = [...CR.map(c => [c - BOCA, c + BOCA]), [C8.L - BOCA, C8.L + 9]], segs = []; for (let k = 0; k < TR.length - 1; k++) segs.push([TR[k][1], TR[k + 1][0]]);
  const sub = t => [(t % 2) * .5, t < 2 ? .5 : 0], E = .006;
  for (const sd of [1, -1]) for (const [A, B] of segs) {
    const cortes = new Set([A, B]); for (const l of L) if (l.sd === sd) for (const s of [l.s0, l.s1]) if (s > A + .3 && s < B - .3) cortes.add(Math.round(s * 10) / 10);
    const C = [...cortes].sort((p, q) => p - q), gris = [.86, .86, .84], ama = [.95, .74, .12];
    for (let k = 0; k < C.length - 1; k++) { const n = Math.max(1, Math.ceil((C[k + 1] - C[k]) / 1.2 - .01)), t = Td(sd, (C[k] + C[k + 1]) / 2), [U0, V0] = sub(t), tinte = t ? [1, 1, 1] : [.93, .93, .91];
      for (let j = 0; j < n; j++) { const sa = C[k] + j * 1.2, sb = Math.min(C[k + 1], sa + 1.2), fa = Fd(sd, sa), fb = Fd(sd, sb), ub2 = U0 + E + (sb - sa) / 1.2 * (.5 - 2 * E);
        for (let o = HW + BORD; o < Math.max(fa, fb) - .02; o += 1.2) { const oa = Math.min(o + 1.2, fa), ob = Math.min(o + 1.2, fb); if (oa <= o && ob <= o) continue; const va = V0 + E + Math.max(0, oa - o) / 1.2 * (.5 - 2 * E), vb = V0 + E + Math.max(0, ob - o) / 1.2 * (.5 - 2 * E), q = [p3(sa, sd * o, ZA), p3(sb, sd * o, ZA), p3(sb, sd * Math.max(o, ob), ZA), p3(sa, sd * Math.max(o, oa), ZA)], uv = [U0 + E, V0 + E, ub2, V0 + E, ub2, vb, U0 + E, va];
          if (sd > 0) BP.quad(q[0], q[1], q[2], q[3], uv, tinte); else BP.quad(q[1], q[0], q[3], q[2], [uv[2], uv[3], uv[0], uv[1], uv[6], uv[7], uv[4], uv[5]], tinte); }
        /* sardinel: cara y lomo; amarillo junto a las esquinas */
        const c = Math.min(sa - A, B - sb) < 7 ? ama : gris, a0 = p3(sa, sd * HW, ZC), b0 = p3(sb, sd * HW, ZC), a1 = p3(sa, sd * HW, ZA), b1 = p3(sb, sd * HW, ZA), a2 = p3(sa, sd * (HW + BORD), ZA), b2 = p3(sb, sd * (HW + BORD), ZA), uk = [E, .5 + E, .1, .5 + E, .1, .55, E, .55];
        BP.quad(a0, b0, b1, a1, uk, c); BP.quad(a1, b1, b2, a2, uk, c); } }
    /* testeros del andén en las bocacalles */
    for (const s of [A, B]) { const f = Fd(sd, s); BP.quad(p3(s, sd * HW, ZC), p3(s, sd * f, ZC - .1), p3(s, sd * f, ZA), p3(s, sd * HW, ZA), [E, .5 + E, .2, .5 + E, .2, .55, E, .55], gris); }
  }
  /* remates de esquina: el andén dobla por cada bocacalle hasta donde vuelve el de siempre (que se corta por tramos enteros) */
  { const CC = [...CR, C8.L], EXT = CC.map(() => ({ 1: 99, [-1]: 99 })), cara = (a, b, c, d, uv, col) => { if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) >= 0) BP.quad(a, b, c, d, uv, col); else BP.quad(b, a, d, c, [uv[2], uv[3], uv[0], uv[1], uv[6], uv[7], uv[4], uv[5]], col); };
    W.roads.forEach(r => { if (r.cls > 2 || !C8.otros || !C8.otros.has(r.P)) return; const Q = r.P; for (let k = r.a + 1; k <= r.b; k++) { const x0 = Q[k * 2 - 2], y0 = Q[k * 2 - 1], x1 = Q[k * 2], y1 = Q[k * 2 + 1], m = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 10)); let ax = x0, ay = y0;
      for (let q = 1; q <= m; q++) { const bx = lerp(x0, x1, q / m), by = lerp(y0, y1, q / m); if (Math.abs(ax - 4080) < 290 && Math.abs(ay - 3335) < 110 && !enTramo(ax, ay, bx, by)) { const a = st(ax, ay), b = st(bx, by); if (a[1] * b[1] > 0) CC.forEach((c, i) => { if (Math.abs(a[0] - c) < 7 && Math.abs(b[0] - c) < 7) { const sd = a[1] > 0 ? 1 : -1; EXT[i][sd] = Math.min(EXT[i][sd], Math.abs(a[1]), Math.abs(b[1])); } }); } ax = bx; ay = by; } } });
    CC.forEach((sc, i) => { for (const sd of [1, -1]) for (const f of i < 5 ? [-1, 1] : [-1]) { if (EXT[i][sd] > 40) continue; const sA = sc + f * BOCA, wd = clamp((PAR[i + '_' + sd + '_' + f] || BOCA + 1.9) - BOCA, 1.6, 5.5), sB = sA + f * wd, o0 = Fd(sd, sA) - .02, o1 = Math.min(EXT[i][sd], 20) + .4, gris = [.86, .86, .84]; if (o1 - o0 < .5) continue; C8.esquinas = (C8.esquinas || 0) + 1;
      for (let o = o0; o < o1 - .01; o += 1.2) { const ob = Math.min(o1, o + 1.2), vv = .5 + E + (ob - o) / 1.2 * (.5 - 2 * E);
        for (let u = 0; u < wd - .01; u += 1.2) { const ub = Math.min(wd, u + 1.2), uu = E + (ub - u) / 1.2 * (.5 - 2 * E); cara(p3(sA + f * u, sd * o, ZA), p3(sA + f * ub, sd * o, ZA), p3(sA + f * ub, sd * ob, ZA), p3(sA + f * u, sd * ob, ZA), [E, .5 + E, uu, .5 + E, uu, vv, E, vv], [.93, .93, .91]); }
        BP.quad(p3(sA, sd * o, .02), p3(sA, sd * ob, .02), p3(sA, sd * ob, ZA), p3(sA, sd * o, ZA), [E, .5 + E, .1, .5 + E, .1, .55, E, .55], gris); }
      BP.quad(p3(sA, sd * o1, .02), p3(sB, sd * o1, .02), p3(sB, sd * o1, ZA), p3(sA, sd * o1, ZA), [E, .5 + E, .1, .5 + E, .1, .55, E, .55], gris); } }); }
  /* 5. lo pintado en el piso: el nombre de la carrera en cada cuadra, la línea de carril hacia la calle 9, rejillas y tapas */
  const calco = (cx, cy, ux, uy, lu, lv, r, dz) => { const vx = -uy, vy = ux, n = Math.max(1, Math.round(lu / 2.2)), u0 = r[0] / 1024, u1 = r[2] / 1024, v0 = 1 - r[3] / 512, v1 = 1 - r[1] / 512, P = (a, b) => { const x = cx + ux * a + vx * b, y = cy + uy * a + vy * b; return [x, y, gt(x, y) + (dz || ZC + .035)]; };
    for (let k = 0; k < n; k++) { const a0 = -lu / 2 + lu * k / n, a1 = -lu / 2 + lu * (k + 1) / n, ua = lerp(u0, u1, k / n), ub = lerp(u0, u1, (k + 1) / n); BK.quad(P(a0, -lv / 2), P(a1, -lv / 2), P(a1, lv / 2), P(a0, lv / 2), [ua, v0, ub, v0, ub, v1, ua, v1]); } };
  [...CR.slice(1), C8.L].forEach(c => { const q = at(c - 8.5), p = pt(c - 8.5, -.7); calco(p[0], p[1], q[2], q[3], 5, 1.05, CAL.cra); });
  { const q = at(C8.L), p = pt(C8.L + .2, -9.5); calco(p[0], p[1], q[3], -q[2], 4.4, 1.1, CAL.cl4, .17); }
  for (let s = CR[0] + 8; s < CR[2] - 6; s += 8) { if (CR.some(c => Math.abs(c - s) < 6)) continue; const q = at(s), p = pt(s, 0); calco(p[0], p[1], q[2], q[3], 3, .13, CAL.raya); }
  { const q = at(CR[2] - 9), p = pt(CR[2] - 9, 1.8); calco(p[0], p[1], -q[2], -q[3], 3.6, 1.5, CAL.flecha); }
  for (const c of [...CR, C8.L]) for (const [ds, o] of [[-5, 3.55], [5, -3.55]]) { if (c + ds > S1 - 1 || c + ds < S0 + 1) continue; const q = at(c + ds), p = pt(c + ds, o); calco(p[0], p[1], q[2], q[3], 1, .5, CAL.reja); }
  for (let s = CR[0] + 30; s < C8.L - 10; s += 47) { const q = at(s), p = pt(s, .9); calco(p[0], p[1], q[2], q[3], .8, .8, CAL.tapa); }
  /* 6. postes de madera por el costado norte, con sus cables, y las acometidas a las casas de los dos lados */
  const postes = [], hilo = []; for (const [A, B] of segs) { const n = Math.max(2, Math.round((B - A) / 31)); for (let k = 0; k < n; k++) postes.push(A + 4 + (B - A - 8) * k / (n - 1)); }
  const PP = postes.map(s => { const p = pt(s, HW + .42), q = at(s); return { s, x: p[0], y: p[1], z: gt(p[0], p[1]) + ZA - .05, tx: q[2], ty: q[3] }; });
  const tiende = (a, b, flecha, n) => { for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n, f = t => flecha * 4 * t * (1 - t); hilo.push(lerp(a[0], b[0], t0), lerp(a[2], b[2], t0) - f(t0), -lerp(a[1], b[1], t0), lerp(a[0], b[0], t1), lerp(a[2], b[2], t1) - f(t1), -lerp(a[1], b[1], t1)); } };
  for (let k = 0; k < PP.length - 1; k++) { const a = PP[k], b = PP[k + 1]; for (const [lat, h, fl] of [[.75, 8.95, .45], [-.75, 8.95, .45], [.5, 7.95, .5], [-.5, 7.95, .5], [.12, 6.7, .7], [-.1, 6.45, .85], [.16, 6.2, .95], [-.14, 5.95, 1.05]]) tiende([a.x - a.ty * lat, a.y + a.tx * lat, a.z + h], [b.x - b.ty * lat, b.y + b.tx * lat, b.z + h], fl, 6); }
  for (const l of L) { const sm = (l.s0 + l.s1) / 2; let pb = null; for (const p of PP) if (!pb || Math.abs(p.s - sm) < Math.abs(pb.s - sm)) pb = p; if (!pb || Math.abs(pb.s - sm) > 24) continue; const q = enF(l.F, l.F.l * (.25 + hash2(l.b, 1.7) * .5), .15, l.zb + Math.min(l.h - .35, 3.4 + hash2(l.b, 5.1) * 2.2)); tiende([pb.x, pb.y, pb.z + 6.3 + hash2(l.b, 2.2) * .5], q, l.sd > 0 ? .25 : .55, 4); }
  PP.forEach((p, k) => { const F = { a: [p.x, p.y], tx: p.tx, ty: p.ty, nx: p.ty, ny: -p.tx }, mad = [.31 + hash2(k, 3) * .07, .235, .17], hi = [.8, .82, .82];
    tubo(BL, p.x, p.y, p.z - .4, p.z + 9.4, .15, .1, mad, 7); caja(BL, F, -.06, .06, -.85, .85, p.z + 8.86, p.z + 8.97, mad); caja(BL, F, -.05, .05, -.6, .6, p.z + 7.87, p.z + 7.97, mad);
    for (const o of [-.75, -.28, .28, .75]) caja(BL, F, -.04, .04, o - .04, o + .04, p.z + 8.97, p.z + 9.12, hi); for (const o of [-.5, .5]) caja(BL, F, -.04, .04, o - .04, o + .04, p.z + 7.97, p.z + 8.1, hi);
    if (k % 3 === 1) { const c = enF(F, .44, 0, 0); tubo(BL, c[0], c[1], p.z + 6.55, p.z + 7.45, .27, .27, [.5, .52, .54], 8); caja(BL, F, .1, .44, -.04, .04, p.z + 7.2, p.z + 7.28, [.3, .3, .32]); }
    if (k % 2 === 0) tubo(BL, p.x + p.tx * .24, p.y + p.ty * .24, p.z + 5.7, p.z + 5.82, .25, .25, [.07, .07, .08], 8); });   /* el rollo de cable sobrante */
  C8.postes = PP.length;
  if (hilo.length) {
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(hilo, 3)); wg.computeBoundingSphere(); const ln = new THREE.LineSegments(wg, PROPS.mWire); ln.matrixAutoUpdate = false; grp.add(ln); }
  /* 7. carros parqueados a los dos lados (más hacia la calle 9, y allá con taxis) y camiones de estacas */
  if (PROPS.gCar) { const cars = [], R = rnd(4242), COL = [0xd6d6d1, 0xb4b7bc, 0x8d9096, 0x2a2c30, 0x1a1a1c, 0xa8322a, 0x2f4f8a, 0x7a2a2a, 0x3f6f5a, 0xd8d2c0, 0x5a4a3a], TAXI = 0xe8c420, camiones = [];
    segs.forEach(([A, B], bi) => { const dens = [.62, .6, .55, .3, .18][bi]; for (const sd of [1, -1]) for (let s = A + 8; s < B - 8; s += 5.6) { if (R() > dens) continue; const taxi = bi < 2 && R() < .22, grande = bi < 2 && !taxi && R() < .16 && s < B - 14; if (PP.some(p => sd > 0 && Math.abs(p.s - s) < 1)) continue;
      if (grande) { camiones.push([s, sd, ['#e8e8e4', '#a8322a', '#2f6fb8', '#e8e8e4'][(R() * 4) | 0]]); s += 3.4; continue; } cars.push(s + (R() - .5) * .8, sd * (HW - 1.02 + (R() - .5) * .16), R() < .1 ? Math.PI : 0, taxi ? TAXI : COL[(R() * COL.length) | 0], .92 + R() * .14); } });
    for (const [ds, o, rot, col] of [[5, -11, 1.3, TAXI], [8.3, -12.6, 1.45, TAXI], [11.6, -16.5, .2, 0xe8e8e4], [4.2, -18, -.3, 0x2f4f8a]]) cars.push(CR[0] + 3.8 + ds, o, rot, col, 1);
    const im = new THREE.InstancedMesh(PROPS.gCar, PROPS.mCar, cars.length / 5), q = new THREE.Quaternion(), ax = new THREE.Vector3(0, 1, 0), ps = new THREE.Vector3(), sc = new THREE.Vector3(), mt = new THREE.Matrix4(), tc = new THREE.Color();
    for (let k = 0, o = 0; o < cars.length; k++, o += 5) { const a = at(cars[o]), p = pt(cars[o], cars[o + 1]); q.setFromAxisAngle(ax, Math.atan2(a[3], a[2]) + cars[o + 2]); ps.set(p[0], gt(p[0], p[1]) + ZC + .03, -p[1]); sc.setScalar(cars[o + 4]); mt.compose(ps, q, sc); im.setMatrixAt(k, mt); im.setColorAt(k, tc.setHex(cars[o + 3])); }
    im.castShadow = true; im.receiveShadow = true; im.matrixAutoUpdate = false; im.computeBoundingSphere(); grp.add(im); C8.carros = cars.length / 5;
    for (const [s, sd, col] of camiones) { const F = marcoEje(s, sd > 0 ? HW - .25 : -HW + 2.35), p = pt(s, sd * (HW - 1.3)), z = gt(p[0], p[1]) + ZC + .02, B2 = new Buf(); camion(B2, { a: [0, 0], tx: 1, ty: 0, nx: 0, ny: -1 }, col);
      for (let k = 0; k < B2.p.length; k += 3) { const u = B2.p[k], zz = B2.p[k + 1], o = B2.p[k + 2]; BL.p.push(F.a[0] + F.tx * u - F.nx * o, z + zz, -(F.a[1] + F.ty * u - F.ny * o)); } const base = BL.u.length / 2; for (const v of B2.u) BL.u.push(v); for (const v of B2.c) BL.c.push(v); for (const v of B2.i) BL.i.push(v + base); } }
  /* señal de peatones junto a la calle 4, sentido único y bolardos amarillos en la calle 7, motos sobre el andén */
  const cartel = (x, y, z, ux, uy, w, h, r) => { const u0 = r[0] / 1024, u1 = r[2] / 1024, v0 = 1 - r[3] / 512, v1 = 1 - r[1] / 512; BK.quad([x - ux * w / 2, y - uy * w / 2, z], [x + ux * w / 2, y + uy * w / 2, z], [x + ux * w / 2, y + uy * w / 2, z + h], [x - ux * w / 2, y - uy * w / 2, z + h], [u0, v0, u1, v0, u1, v1, u0, v1]); };
  { const s = C8.L - 15, q = at(s), p = p3(s, -(HW + .5), ZA); tubo(BL, p[0], p[1], p[2] - .3, p[2] + 3.5, .05, .05, [.5, .5, .52], 6); cartel(p[0] - q[2] * .07, p[1] - q[3] * .07, p[2] + 2.5, q[3], -q[2], .95, .95, CAL.peaton); }
  { const s = CR[2] + 4.3, q = at(s), p = p3(s, HW + .5, ZA); tubo(BL, p[0], p[1], p[2] - .3, p[2] + 3, .05, .05, [.5, .5, .52], 6); cartel(p[0] + q[3] * .07, p[1] - q[2] * .07, p[2] + 2.5, q[2], q[3], 1, .36, CAL.sentido); }
  for (const sd of [1, -1]) for (const ds of [-5.4, -3.9, 3.9, 5.4]) { const p = p3(CR[2] + ds, sd * (HW + .42), ZA); tubo(BL, p[0], p[1], p[2] - .1, p[2] + .78, .085, .085, [.95, .74, .12], 7); }
  { const R = rnd(977), MC = ['#b3261e', '#16161a', '#1f4fa8', '#e8e8e4', '#2f8f4a', '#d8a020']; segs.forEach(([A, B], bi) => { const n = [4, 4, 3, 3, 4][bi]; for (let k = 0; k < n; k++) { const sd = R() < .6 ? 1 : -1, s = A + 6 + R() * (B - A - 12), o = sd * (HW + .55 + R() * .5), q = at(s), an = Math.atan2(q[3], q[2]) + sd * (.9 + R() * .5), p = pt(s, o), F = { a: p, tx: Math.cos(an), ty: Math.sin(an) }; F.nx = F.ty; F.ny = -F.tx;
      if (PP.some(pp => Math.abs(pp.s - s) < 1.6 && sd > 0)) continue; moto(BL, F, gt(p[0], p[1]) + ZA, MC[(R() * MC.length) | 0]); C8.motos = (C8.motos || 0) + 1; } }); }
  /* 8. el lote baldío de la calle 5 (malla eslabonada) y la cerca del edificio retirado */
  { const a = CR[4] - 3.2, s0 = L.filter(l => l.sd > 0 && l.s1 < a).reduce((m, l) => Math.max(m, l.s1), a - 20) + .3; if (a - s0 > 4) { const o = 6.3, n = Math.ceil((a - s0) / 2.5); for (let k = 0; k <= n; k++) { const s = lerp(s0, a, k / n), p = p3(s, o, ZA - .05); barra(BL, p, [p[0], p[1], p[2] + 2.05], .035, [.42, .25, .16]);
        if (k < n) { const q = p3(lerp(s0, a, (k + 1) / n), o, ZA - .05), l2 = Math.hypot(q[0] - p[0], q[1] - p[1]); BM.quad([p[0], p[1], p[2] + .05], [q[0], q[1], q[2] + .05], [q[0], q[1], q[2] + 2], [p[0], p[1], p[2] + 2], [0, 0, l2 / .32, 0, l2 / .32, 6.1, 0, 6.1]); } }
      for (let k = 0; k <= 3; k++) { const p = p3(a, o + k * 2.4, ZA - .3), q = p3(a, o + Math.min(3, k + 1) * 2.4, ZA - .3); barra(BL, p, [p[0], p[1], p[2] + 2.05], .035, [.42, .25, .16]); if (k < 3) BM.quad([p[0], p[1], p[2] + .05], [q[0], q[1], q[2] + .05], [q[0], q[1], q[2] + 2], [p[0], p[1], p[2] + 2], [0, 0, 7.5, 0, 7.5, 6.1, 0, 6.1]); } } }
  for (const l of L) if (l.sp.cerca && l.off > 7.6) { const o = 7.1, n = Math.max(2, Math.round((l.s1 - l.s0) / 2.2)); for (let k = 0; k <= n; k++) { const s = lerp(l.s0, l.s1, k / n), F = marcoEje(s, l.sd * o), z = gt(F.a[0], F.a[1]) + ZA - .05; caja(BL, F, -.15, .15, -.15, .15, z, z + 1.5, [.86, .6, .5]); if (k < n) { const dl = (l.s1 - l.s0) / n; for (const zz of [.35, .8, 1.25]) caja(BL, F, .15, dl - .15, -.03, .03, z + zz, z + zz + .06, [.2, .2, .22]); for (let u = .4; u < dl - .2; u += .22) caja(BL, F, u, u + .03, -.015, .015, z + .35, z + 1.3, [.2, .2, .22]); } } }
  /* 9. el parqueadero de la esquina de la calle 9: piso de gravilla, muro amarillo de grafitis y las dos casetas de rayas de la entrada */
  { const s0 = CR[0] + 3.8, s1 = s0 + 14.5, o = -6.5, q = at(s0 + 7), zb = gt(...pt(s0 + 5, o)) + ZA - .05, mk = (s, oo) => ({ a: pt(s, oo), tx: -q[2], ty: -q[3], nx: -q[3], ny: q[2] });
    for (let s = s0; s < s1 - .01; s += 2.4) for (let oo = 6.3; oo < 21; oo += 2.4) { const sb = Math.min(s1, s + 2.4), k = .9 + hash2(s, oo) * .1; BP.quad(p3(sb, -oo, ZA - .12), p3(s, -oo, ZA - .12), p3(s, -oo - 2.4, ZA - .12), p3(sb, -oo - 2.4, ZA - .12), [E, .5 + E, .5 - E, .5 + E, .5 - E, 1 - E, E, 1 - E], [.74 * k, .66 * k, .54 * k]); }
    const Fm = mk(s0 + 7.2, o); QS.push({ p0: enF(Fm, 0, .02, 0), p1: enF(Fm, 7.2, .02, 0), z0: zb, z1: zb + 2.35, paint: pMuro, below: 1.1, w: 7.2, h: 2.35, k: 1 }); caja(BL, Fm, 0, 7.2, -.2, 0, zb - .9, zb + 2.35, [.78, .68, .2]);
    for (const s of [s0 + 9.4, s0 + 14.3]) { const Fk = mk(s, o - .3); caja(BL, Fk, 0, 1.7, -1.7, 0, zb - .6, zb + 2.3, [.86, .7, .14]); caja(BL, Fk, -.12, 1.82, -1.85, .3, zb + 2.3, zb + 2.38, [.5, .5, .52]); QS.push({ p0: enF(Fk, 0, .02, 0), p1: enF(Fk, 1.7, .02, 0), z0: zb, z1: zb + 2.3, paint: pRayas, below: .6, w: 1.7, h: 2.3, k: 1 }); } }
  /* 10. el Centro Vida del Adulto Mayor */
  if (C8.centro >= 0) centroVida(QN, BL, BP, BG);
  /* 11. los dos lienzos de fachadas y las mallas */
  const AT = [atlas(QN, 4096, 2048), atlas(QS, 4096, 2048)]; for (const a of AT) grp.add(a.mesh);
  const add = (B, m, cast, ord, name) => { const me = B.mesh(m, cast, ord); if (me) { me.name = name; grp.add(me); C8.tri += B.i.length / 3; } };
  add(BC, mCalz, false, 1, 'calzada'); add(BP, mPiso, false, 2, 'andenes'); add(BK, mCalco, false, 3, 'calcos'); add(BL, mLiso, true, 0, 'relieve'); add(BM, mMalla, false, 0, 'malla'); add(BG, new THREE.MeshStandardMaterial(Object.assign({ map: texPrado(), vertexColors: true, roughness: 1, side: DS }, off(2))), false, 2, 'prado');
  TRK.nightMats = (TRK.nightMats || []).concat(AT.map(a => a.mat)); G.scene.add(grp); C8.n = QN.length + QS.length; C8.scale = AT.map(a => a.scale); C8.ready = true;
}

/* El Centro Vida: fachada pintada sobre el muro que mira a la calle 4, alero-fascia inclinado de aluminio, columnas en V, reja ondulada y atrio */
function centroVida(Q, BL, BP, BG) {
  const b = C8.centro, P = ringOf(b).P, fin = pt(C8.L, 0); let bk = -1, bd = 1e9;
  for (let k = 0; k < P.length; k++) { const p = P[k], q = P[(k + 1) % P.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]); if (len < 12) continue; const d = Math.hypot((p[0] + q[0]) / 2 - fin[0], (p[1] + q[1]) / 2 - fin[1]); if (d < bd) { bd = d; bk = k; } }
  if (bk < 0) return; const F = marco(b, bk, fin), w = F.l, zb = gz(F.a[0] + F.nx * 3, F.a[1] + F.ny * 3) * .5 + gz(F.c[0] + F.nx * 3, F.c[1] + F.ny * 3) * .5 + .22, h = 5.7;
  /* el volumen del mapa se sube lo justo para que la fachada no asome por encima */
  W.bZ1[b] = Math.max(W.bZ1[b], zb + h - .05);
  Q.push({ p0: enF(F, 0, .12, 0), p1: enF(F, w, .12, 0), z0: zb, z1: zb + h, paint: pCentro, below: 1.2, w, h, k: 1.25 });
  const al = [.63, .65, .67], al2 = [.56, .58, .61], os = [.2, .21, .23], p = (u, o, z) => enF(F, u, o, zb + z);
  /* fascia: un gran paralelogramo de paneles, alto al norte y en punta al sur, con su sofito y su cubierta */
  const A = [-4.6, 9.3], Bq = [w * .86, 6.2], Cq = [w * .8, 5.15], D = [-3.3, 6.5], O = 2.7, NP = 12;
  for (let k = 0; k < NP; k++) { const t0 = k / NP, t1 = (k + 1) / NP, c = k % 2 ? al : al2; BL.quad(p(lerp(D[0], Cq[0], t0), O, lerp(D[1], Cq[1], t0)), p(lerp(D[0], Cq[0], t1), O, lerp(D[1], Cq[1], t1)), p(lerp(A[0], Bq[0], t1), O, lerp(A[1], Bq[1], t1)), p(lerp(A[0], Bq[0], t0), O, lerp(A[1], Bq[1], t0)), null, c); }
  BL.quad(p(D[0], O, D[1]), p(Cq[0], O, Cq[1]), p(Cq[0], -.3, Cq[1] + .25), p(D[0], -.3, D[1] + .25), null, os);   /* sofito */
  BL.quad(p(A[0], O, A[1]), p(Bq[0], O, Bq[1]), p(Bq[0], -6, Bq[1] - .2), p(A[0], -6, A[1] - .6), null, al2);   /* cubierta */
  BL.quad(p(A[0], O, A[1]), p(D[0], O, D[1]), p(D[0], -.3, D[1] + .25), p(A[0], -6, A[1] - .6), null, al);   /* testero norte */
  BL.quad(p(Bq[0], O, Bq[1]), p(Cq[0], O, Cq[1]), p(Cq[0], -.3, Cq[1] + .25), p(Bq[0], -6, Bq[1] - .2), null, al2);
  /* columnas inclinadas */
  barra(BL, p(2.6, 2.3, -.3), p(.2, 2.4, 6.6), .16, al); barra(BL, p(w * .72, 2.3, -.3), p(w * .79, 2.4, 5.2), .16, al);
  /* reja ondulada de tubos sobre murete, a los dos lados de la entrada */
  const ex0 = w * .345, ex1 = w * .345 + w * .37 * .62, OR = 4.4, TC = [[.18, .5, .47], [.62, .83, .54], [.93, .94, .9], [.24, .6, .36]];
  for (const [u0, u1] of [[-1.5, ex0 - .3], [ex1 + .3, w * .93]]) { const z0 = gt(...enF(F, (u0 + u1) / 2, OR, 0).slice(0, 2)) - zb + .2; caja(BL, F, u0, u1, OR - .12, OR + .12, zb + z0 - .6, zb + z0 + .45, [.72, .72, .7]);
    for (let u = u0 + .1, k = 0; u < u1; u += .21, k++) { const ht = 1.15 + .95 * Math.abs(Math.sin(u * .62 + 1.1)) + .25 * Math.sin(u * 2.3), c = TC[(k * 7 + ((u * 3) | 0)) % 4]; barra(BL, p(u, OR, z0 + .45), p(u, OR, z0 + .45 + ht), .028, c); } }
  for (const u of [ex0 - .3, ex1 + .3]) caja(BL, F, u - .1, u + .1, .2, OR, zb - .4, zb + .3, [.72, .72, .7]);
  /* atrio: concreto hasta la calle 4, adoquín rojizo en la entrada y dos cuñas de prado */
  const lejos = u => { const q = enF(F, u, 0, 0), s = st(q[0], q[1]); return clamp(s[0] - (C8.L + 3.4), 4.6, 16); }, E = .006, pz = (u, o) => { const q = enF(F, u, o, 0); return [q[0], q[1], gt(q[0], q[1]) + .2]; };
  for (let u = -2; u < w + 1; u += 1.2) for (let o = .1; o < 16; o += 1.2) { const m = Math.min(lejos(u), lejos(u + 1.2)); if (o >= m) break; const o1 = Math.min(o + 1.2, m), rojo = u > ex0 - .6 && u < ex1 + .2 && o < OR + .2, prado = !rojo && o > .9 && o < OR - .5 && ((u > -.8 && u < ex0 - 1.7) || (u > ex1 + 1.7 && u < w - 3)), U0 = rojo ? .5 : 0, c = rojo ? [.86, .7, .64] : [.96, .96, .94];
    if (prado) BG.quad(pz(u, o), pz(u, o1), pz(u + 1.2, o1), pz(u + 1.2, o), [u / 3, o / 3, u / 3, o1 / 3, (u + 1.2) / 3, o1 / 3, (u + 1.2) / 3, o / 3], [1, 1, 1]);
    else BP.quad(pz(u, o), pz(u, o1), pz(u + 1.2, o1), pz(u + 1.2, o), [U0 + E, .5 + E, U0 + E, 1 - E, U0 + .5 - E, 1 - E, U0 + .5 - E, .5 + E], c); }
  /* caseta gris de la portería, al sur, y dos postes de luminaria redonda */
  { const Fc = { a: enF(F, w + 1.2, 6.5, 0), tx: F.tx, ty: F.ty, nx: F.nx, ny: F.ny }, z = gt(Fc.a[0], Fc.a[1]); caja(BL, Fc, 0, 3.4, -2.8, 0, z - .5, z + 2.7, [.74, .74, .73]); caja(BL, Fc, -.15, 3.55, -2.95, .15, z + 2.7, z + 2.82, [.6, .6, .6]); caja(BL, Fc, .9, 2.3, 0, .03, z + 1, z + 2, [.12, .15, .18]); }
  for (const u of [3.2, w * .78]) { const q = pz(u, OR + 2.6); barra(BL, q, [q[0], q[1], q[2] + 4.2], .06, [.5, .5, .52]); caja(BL, { a: [q[0], q[1]], tx: 1, ty: 0, nx: 0, ny: 1 }, -.32, .32, -.32, .32, q[2] + 4.2, q[2] + 4.38, [.92, .92, .9]); }
}
