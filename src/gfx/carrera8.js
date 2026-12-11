/* Carrera 8.ª entre las calles 4 y 9 (Pereira), casa por casa, como se ve en Street View (marzo y abril de 2024).
   Empieza en el Centro Vida del Adulto Mayor, que cierra la carrera al oriente de la calle 4, y baja cinco cuadras hasta la calle 9.
   El motor (lotes, fachadas pintadas, calzada, andenes, postes, carros) es el de calle.js; aquí van su eje, su tabla de casas y las
   piezas que solo tiene ella: el Centro Vida (alero inclinado de aluminio, columnas en V, reja ondulada de tubos, atrio), el lote
   baldío de la calle 5 con su malla, el parqueadero de la calle 9 con el muro de grafitis y las casetas de rayas, las señales.
   Los nombres de vía del mapa (M.rn) vienen cruzados en esta zona; a la carrera se la reconoce por su trazado. */
import { clamp, lerp, hash2 } from '../util.js';
import { W, gz } from '../world.js';
import { ringOf } from './pintadas.js';
import { calle, K, N, S, CAL, gt, enF, marco, mater, porton, caja, barra, tubo } from './calle.js';

const HW = 4, ZA = .32, CENTRO = [4337, 3296];
/* el eje: s crece hacia el oriente (calle 9 → calle 4); o > 0 es el costado norte */
function eje() {
  let P = null; for (const id of [1055, 1054, 1056]) { const r = W.roads[id]; if (r && r.cls === 2 && Math.hypot(r.P[0] - 3707, r.P[1] - 3376) < 12) { P = r.P; break; } }
  if (!P) for (const r of W.roads) if (r.cls === 2 && Math.hypot(r.P[0] - 3707, r.P[1] - 3376) < 6 && r.P.length > 300) { P = r.P; break; }
  if (!P) return null;
  const AX = []; for (let k = 0; k < P.length / 2; k++) AX.push([P[k * 2], P[k * 2 + 1]]); return { AX, P: [P] };
}

/* ───────── las casas: lo anotado en las fotos, de la calle 9 (s = 142) a la calle 4 (s = 609); las claves, en calle.js ───────── */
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

/* antes de buscar los lotes: el parqueadero de la esquina de la calle 9 (los dos volúmenes que traía el mapa se quitan) */
function antes(X) { const { st } = X; for (let b = 0; b < W.nb; b++) { const cx = W.bCx[b], cy = W.bCy[b]; if (cx < 3840 || cx > 3875 || cy < 3335 || cy > 3362) continue; const q = st(cx, cy); if (q[1] < -5 && q[1] > -15 && q[0] > 143 && q[0] < 161) W.bHide[b] = 1; } }
/* el Centro Vida: el volumen del mapa queda de bloque gris, sin fachada genérica */
function prep(X) { const C = X.C; C.centro = -1; let best = -1, bd = 14; for (let b = 0; b < W.nb; b++) { const d = Math.hypot(W.bCx[b] - CENTRO[0], W.bCy[b] - CENTRO[1]); if (d < bd && W.bR[b] > 18) { bd = d; best = b; } }
  if (best >= 0) { C.centro = best; W.bPlain.set(best, -1); W.bKind[best] = 0; W.bRect[best] = 0; W.bAttr[best] |= 16; W.bRGB[best * 3] = 156; W.bRGB[best * 3 + 1] = 156; W.bRGB[best * 3 + 2] = 151; } }
/* lo pintado en el piso que solo tiene esta carrera: «Cl. 4» en la esquina, la línea de carril hacia la calle 9 y la flecha de la calle 7 */
function calcos(X) { const { C, CR, at, pt, calco } = X;
  { const q = at(C.L), p = pt(C.L + .2, -9.5); calco(p[0], p[1], q[3], -q[2], 4.4, 1.1, CAL.cl4, .17); }
  for (let s = CR[0] + 8; s < CR[2] - 6; s += 8) { if (CR.some(c => Math.abs(c - s) < 6)) continue; const q = at(s), p = pt(s, 0); calco(p[0], p[1], q[2], q[3], 3, .13, CAL.raya); }
  { const q = at(CR[2] - 9), p = pt(CR[2] - 9, 1.8); calco(p[0], p[1], -q[2], -q[3], 3.6, 1.5, CAL.flecha); } }
/* los carros de dentro del parqueadero */
function carros(X, cars, TAXI) { for (const [ds, o, rot, col] of [[5, -11, 1.3, TAXI], [8.3, -12.6, 1.45, TAXI], [11.6, -16.5, .2, 0xe8e8e4], [4.2, -18, -.3, 0x2f4f8a]]) cars.push(X.CR[0] + 3.8 + ds, o, rot, col, 1); }
function piezas(X) {
  const { C, CR, L, at, pt, p3, QS, BL, BP, BM, E, cartel } = X;
  /* señal de peatones junto a la calle 4, sentido único y bolardos amarillos en la calle 7 */
  { const s = C.L - 15, q = at(s), p = p3(s, -(HW + .5), ZA); tubo(BL, p[0], p[1], p[2] - .3, p[2] + 3.5, .05, .05, [.5, .5, .52], 6); cartel(p[0] - q[2] * .07, p[1] - q[3] * .07, p[2] + 2.5, q[3], -q[2], .95, .95, CAL.peaton); }
  { const s = CR[2] + 4.3, q = at(s), p = p3(s, HW + .5, ZA); tubo(BL, p[0], p[1], p[2] - .3, p[2] + 3, .05, .05, [.5, .5, .52], 6); cartel(p[0] + q[3] * .07, p[1] - q[2] * .07, p[2] + 2.5, q[2], q[3], 1, .36, CAL.sentido); }
  for (const sd of [1, -1]) for (const ds of [-5.4, -3.9, 3.9, 5.4]) { const p = p3(CR[2] + ds, sd * (HW + .42), ZA); tubo(BL, p[0], p[1], p[2] - .1, p[2] + .78, .085, .085, [.95, .74, .12], 7); }
  /* el lote baldío de la calle 5 (malla eslabonada) */
  { const a = CR[4] - 3.2, s0 = L.filter(l => l.sd > 0 && l.s1 < a).reduce((m, l) => Math.max(m, l.s1), a - 20) + .3; if (a - s0 > 4) { const o = 6.3, n = Math.ceil((a - s0) / 2.5); for (let k = 0; k <= n; k++) { const s = lerp(s0, a, k / n), p = p3(s, o, ZA - .05); barra(BL, p, [p[0], p[1], p[2] + 2.05], .035, [.42, .25, .16]);
        if (k < n) { const q = p3(lerp(s0, a, (k + 1) / n), o, ZA - .05), l2 = Math.hypot(q[0] - p[0], q[1] - p[1]); BM.quad([p[0], p[1], p[2] + .05], [q[0], q[1], q[2] + .05], [q[0], q[1], q[2] + 2], [p[0], p[1], p[2] + 2], [0, 0, l2 / .32, 0, l2 / .32, 6.1, 0, 6.1]); } }
      for (let k = 0; k <= 3; k++) { const p = p3(a, o + k * 2.4, ZA - .3), q = p3(a, o + Math.min(3, k + 1) * 2.4, ZA - .3); barra(BL, p, [p[0], p[1], p[2] + 2.05], .035, [.42, .25, .16]); if (k < 3) BM.quad([p[0], p[1], p[2] + .05], [q[0], q[1], q[2] + .05], [q[0], q[1], q[2] + 2], [p[0], p[1], p[2] + 2], [0, 0, 7.5, 0, 7.5, 6.1, 0, 6.1]); } } }
  /* el parqueadero de la esquina de la calle 9: piso de gravilla, muro amarillo de grafitis y las dos casetas de rayas de la entrada */
  { const s0 = CR[0] + 3.8, s1 = s0 + 14.5, o = -6.5, q = at(s0 + 7), zb = gt(...pt(s0 + 5, o)) + ZA - .05, mk = (s, oo) => ({ a: pt(s, oo), tx: -q[2], ty: -q[3], nx: -q[3], ny: q[2] });
    for (let s = s0; s < s1 - .01; s += 2.4) for (let oo = 6.3; oo < 21; oo += 2.4) { const sb = Math.min(s1, s + 2.4), k = .9 + hash2(s, oo) * .1; BP.quad(p3(sb, -oo, ZA - .12), p3(s, -oo, ZA - .12), p3(s, -oo - 2.4, ZA - .12), p3(sb, -oo - 2.4, ZA - .12), [E, .5 + E, .5 - E, .5 + E, .5 - E, 1 - E, E, 1 - E], [.74 * k, .66 * k, .54 * k]); }
    const Fm = mk(s0 + 7.2, o); QS.push({ p0: enF(Fm, 0, .02, 0), p1: enF(Fm, 7.2, .02, 0), z0: zb, z1: zb + 2.35, paint: pMuro, below: 1.1, w: 7.2, h: 2.35, k: 1 }); caja(BL, Fm, 0, 7.2, -.2, 0, zb - .9, zb + 2.35, [.78, .68, .2]);
    for (const s of [s0 + 9.4, s0 + 14.3]) { const Fk = mk(s, o - .3); caja(BL, Fk, 0, 1.7, -1.7, 0, zb - .6, zb + 2.3, [.86, .7, .14]); caja(BL, Fk, -.12, 1.82, -1.85, .3, zb + 2.3, zb + 2.38, [.5, .5, .52]); QS.push({ p0: enF(Fk, 0, .02, 0), p1: enF(Fk, 1.7, .02, 0), z0: zb, z1: zb + 2.3, paint: pRayas, below: .6, w: 1.7, h: 2.3, k: 1 }); } }
  /* el Centro Vida del Adulto Mayor */
  if (C.centro >= 0) centroVida(X);
}

/* El Centro Vida: fachada pintada sobre el muro que mira a la calle 4, alero-fascia inclinado de aluminio, columnas en V, reja ondulada y atrio */
function centroVida(X) {
  const { C, st, pt, BL, BP, BG } = X, Q = X.QN, b = C.centro, P = ringOf(b).P, fin = pt(C.L, 0); let bk = -1, bd = 1e9;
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
  const lejos = u => { const q = enF(F, u, 0, 0), s = st(q[0], q[1]); return clamp(s[0] - (C.L + 3.4), 4.6, 16); }, E = .006, pz = (u, o) => { const q = enF(F, u, o, 0); return [q[0], q[1], gt(q[0], q[1]) + .2]; };
  for (let u = -2; u < w + 1; u += 1.2) for (let o = .1; o < 16; o += 1.2) { const m = Math.min(lejos(u), lejos(u + 1.2)); if (o >= m) break; const o1 = Math.min(o + 1.2, m), rojo = u > ex0 - .6 && u < ex1 + .2 && o < OR + .2, prado = !rojo && o > .9 && o < OR - .5 && ((u > -.8 && u < ex0 - 1.7) || (u > ex1 + 1.7 && u < w - 3)), U0 = rojo ? .5 : 0, c = rojo ? [.86, .7, .64] : [.96, .96, .94];
    if (prado) BG.quad(pz(u, o), pz(u, o1), pz(u + 1.2, o1), pz(u + 1.2, o), [u / 3, o / 3, u / 3, o1 / 3, (u + 1.2) / 3, o1 / 3, (u + 1.2) / 3, o / 3], [1, 1, 1]);
    else BP.quad(pz(u, o), pz(u, o1), pz(u + 1.2, o1), pz(u + 1.2, o), [U0 + E, .5 + E, U0 + E, 1 - E, U0 + .5 - E, 1 - E, U0 + .5 - E, .5 + E], c); }
  /* caseta gris de la portería, al sur, y dos postes de luminaria redonda */
  { const Fc = { a: enF(F, w + 1.2, 6.5, 0), tx: F.tx, ty: F.ty, nx: F.nx, ny: F.ny }, z = gt(Fc.a[0], Fc.a[1]); caja(BL, Fc, 0, 3.4, -2.8, 0, z - .5, z + 2.7, [.74, .74, .73]); caja(BL, Fc, -.15, 3.55, -2.95, .15, z + 2.7, z + 2.82, [.6, .6, .6]); caja(BL, Fc, .9, 2.3, 0, .03, z + 1, z + 2, [.12, .15, .18]); }
  for (const u of [3.2, w * .78]) { const q = pz(u, OR + 2.6); barra(BL, q, [q[0], q[1], q[2] + 4.2], .06, [.5, .5, .52]); caja(BL, { a: [q[0], q[1]], tx: 1, ty: 0, nx: 0, ny: 1 }, -.32, .32, -.32, .32, q[2] + 4.2, q[2] + 4.38, [.92, .92, .9]); }
}
const CALLE = calle({
  id: 'carrera-8', rotulo: 'Cra. 8', rotulo2: 'Cl. 4', calles: ['Cl. 9', 'Cl. 8', 'Cl. 7', 'Cl. 6', 'Cl. 5', 'Cl. 4'], eje, largo: 609, HW, S0: 138.6, S1: 612.8, cruces: [142, 236, 329, 422, 516], cierra: true,
  caja: [3820, 3270, 4345, 3400], tabla: TABLA, esp: ESP, comercio: s => (s < 236 ? .6 : s < 422 ? .35 : 0), sentido: 1, postes: 1, farola: 1,
  dens: bi => [.62, .6, .55, .3, .18][bi], taxi: bi => (bi < 2 ? .22 : 0), camion: bi => (bi < 2 ? .16 : 0), motos: [4, 4, 3, 3, 4], antes, prep, calcos, carros, piezas,
});
export const C8 = CALLE.C, prepCarrera8 = CALLE.prep, buildCarrera8 = CALLE.build;
