/* Carrera 9.ª entre las calles 4 y 9 (Pereira), casa por casa, como se ve en Street View (abril de 2024 y marzo de 2026).
   Una cuadra al sur de la carrera 8.ª y paralela a ella: vía principal de un solo sentido (hacia el occidente, hacia el Centro),
   calzada de concreto ancha, busetas, taxis, comercio en los bajos y árboles grandes en los andenes.
   El motor (lotes, fachadas pintadas, calzada, andenes, postes, carros) es el de calle.js; aquí van su eje, su tabla de casas y las
   piezas que solo tiene ella: el colegio de la calle 4 (muro amarillo de zócalo verde y bloque con hastial), el puente peatonal
   de viga roja con sus escaleras en Y, la cerca del jardín infantil, los muros de grafitis, la bahía de taxis, el resalto de
   franjas, la zona pintada de naranja, las tachas del carril norte, los alcorques en rombo, el semáforo de la calle 9 y una buseta.
   El mapa trae los edificios unos 3 m más separados que en la realidad (19,5 m de fachada a fachada por 16,5): la calzada y los
   andenes salen algo más anchos. Los avisos son los de los locales; donde no se alcanzó a leer va un rótulo genérico. */
import * as THREE from 'three';
import { lerp } from '../util.js';
import { W, CELL } from '../world.js';
import { Buf } from './victoria.js';
import { calle, K, N, S, CAL, gt, rgb, enF, casa, relieve, caja, barra, tubo, suelta, PROPIO } from './calle.js';

const HW = 5.2, CORRE = .75;
/* el eje: la vía principal que corre 90 m al sur de la carrera 8.ª; s se cuenta como en ella (calle 9 ≈ 142 … calle 4 ≈ 609) y o > 0 es el norte.
   El mapa lo trae algo al norte del centro entre fachadas: se corre 0,75 m al sur. */
const A0 = [3696.8, 3286.6], DX = .9935, DY = -.1137;
function eje() {
  const pr = (x, y) => [(x - A0[0]) * DX + (y - A0[1]) * DY, -(x - A0[0]) * DY + (y - A0[1]) * DX], V = [], P = [];
  for (const r of W.roads) { if (r.cls !== 1 || !r.P) continue; const Q = r.P, a = pr(Q[r.a * 2], Q[r.a * 2 + 1]), b = pr(Q[r.b * 2], Q[r.b * 2 + 1]);
    if (Math.abs(a[1]) > 6 || Math.abs(b[1]) > 6 || Math.max(a[0], b[0]) < 60 || Math.min(a[0], b[0]) > 720) continue;
    if (!P.includes(Q)) P.push(Q); for (let k = r.a; k <= r.b; k++) { const q = pr(Q[k * 2], Q[k * 2 + 1]); if (q[0] > 30 && q[0] < 730) V.push([q[0], Q[k * 2], Q[k * 2 + 1]]); } }
  if (V.length < 4) return null; V.sort((p, q) => p[0] - q[0]);
  const AX = [A0.slice()]; for (const v of V) { const u = AX[AX.length - 1]; if (Math.hypot(v[1] - u[0], v[2] - u[1]) > .5) AX.push([v[1], v[2]]); }
  for (const p of AX) { p[0] += DY * CORRE; p[1] -= DX * CORRE; }
  return { AX, P };
}

/* ───────── pintores propios ───────── */
/* local de frontis: planta baja abierta (o de vidrio) entre columnas y, encima, un frontis de color con su letrero */
const frontis = o => (d, w, h) => {
  const hb = o.hb || 3.3, R = d.R, col = o.col || '#d6d4cc', b0 = o.bay ? o.bay[0] * w : 0, b1 = o.bay ? o.bay[1] * w : w;
  d.f(0, -1.2, w, h + 1.2, o.wb || o.fc);
  if (o.vid) d.gl(b0 + .3, .25, b1 - b0 - .6, hb - .45, { c0: '#a4bac6', c1: '#34444f', m: 1.45, tr: [hb - 1.35], fr: '#dfe2e4', lit: 'rgba(255,244,214,.7)' });
  else { d.g(b0, 0, b1 - b0, hb, '#1e1a16', '#4a4238'); const G = o.gen || ['#c8a878', '#8a6a48', '#e8e0d0', '#6a8a5a', '#b8483a'];
    for (let r = 0; r < 3; r++) for (let x = b0 + .4; x < b1 - .45; x += .3) if (R() < .8) d.f(x, .25 + r * .8, .24, .32 + R() * .3, G[(R() * G.length) | 0]);
    d.lit(b0, 0, b1 - b0, hb, 'rgba(255,226,170,.75)'); }
  const nc = Math.max(2, Math.round((b1 - b0) / 4.6) + 1); for (let k = 0; k < nc; k++) d.f(b0 + (b1 - b0 - .3) * k / (nc - 1), -1.2, .3, hb + 1.2, col);
  d.f(0, hb, w, .2, col); d.f(0, hb - .05, w, .05, 'rgba(0,0,0,.35)');
  const f0 = hb + .2; d.f(0, f0, w, h - f0, o.fc); if (o.fc2) d.poly([[w * o.diag, f0], [w, f0], [w, h], [w * o.diag + (h - f0) * .5, h]], o.fc2);
  d.n(0, f0, w, h - f0, 2, ['rgba(0,0,0,.06)', 'rgba(255,255,255,.07)'], .1, .5);
  const fg = o.fg || '#ffffff', th = Math.min(o.th || 1.05, (h - f0) * .42), ty = f0 + (h - f0) * (o.sub ? .6 : .5), tx = w * (o.tx || .5), mw = w * (o.tmw || .8);
  d.t(o.t, tx, ty, th, fg, { wt: '900', mw, lit: fg, it: o.it }); if (o.sub) d.t(o.sub, tx, ty - th * .86, th * (o.sk || .4), o.fg2 || fg, { wt: o.swt || 'bold', mw, lit: o.fg2 || fg });
  d.f(0, h - .1, w, .1, 'rgba(0,0,0,.3)'); d.g(0, -1.2, w, 1.8, 'rgba(50,42,34,0)', 'rgba(50,42,34,.3)');
};
/* el mural de la esquina de la calle 4: noche azul con estrellas y una figura sentada */
function pMural(d, w, h) {
  d.g(0, -1.2, w, h + 1.2, '#1b2a5a', '#0e1632'); for (let k = 0; k < w * 9; k++) { const r = .02 + d.R() * .03; d.el(d.R() * w, .9 + d.R() * (h - 1), r, r, 'rgba(255,244,200,.9)'); }
  d.poly([[w * .3, .25], [w * .62, 1.15], [w, .7], [w, .25]], '#16306a'); d.el(w * .78, h - .75, .32, .32, '#f2e6b0'); d.el(w * .84, h - .7, .29, .29, '#17265a');
  const x = w * .2; d.el(x, 2.05, .3, .34, '#2a2f6a'); d.el(x + .05, 1.95, .2, .23, '#c9a0d8'); d.poly([[x - .35, .35], [x - .3, 1.75], [x + .3, 1.75], [x + .45, .35]], '#8f7fd8');
  d.poly([[x + .2, .35], [x + .35, 1], [x + 1.3, 1.05], [x + 1.45, .35]], '#b08fe0'); d.poly([[x + 1.2, .25], [x + 1.25, 1.05], [x + 1.55, 1.05], [x + 1.6, .25]], '#c9a0d8');
  d.f(0, h - .1, w, .1, 'rgba(0,0,0,.3)'); d.g(0, -1.2, w, 1.6, 'rgba(30,26,22,0)', 'rgba(30,26,22,.35)');
}
/* dos pisos: abajo bodega abierta entre postes a rayas, arriba muro blanco con un grafiti de letras grandes */
function pBodega(d, w, h) {
  const hb = 3; d.f(0, -1.2, w, h + 1.2, '#e4e2da'); d.n(0, 0, w, h, 5, ['rgba(60,60,60,.1)', 'rgba(255,255,255,.12)'], .08, .5);
  d.g(.3, 0, w - .6, hb, '#1c1814', '#4a4034'); for (let k = 0; k < 7; k++) d.f(.6 + d.R() * (w - 2.1), 0, .9, .15 + d.R() * .5, ['#c9a36a', '#b98a52', '#d8b47a'][k % 3]); d.lit(.3, 0, w - .6, hb, 'rgba(255,226,170,.5)');
  for (const x of [0, w - .3]) { d.f(x, -1.2, .3, hb + 1.2, '#e8c22c'); for (let y = -.2; y < hb; y += .5) d.poly([[x, y], [x + .3, y + .25], [x + .3, y + .5], [x, y + .25]], '#1b1b1e'); }
  d.f(0, hb, w, .22, '#8a8880'); d.graf(.3, hb + .5, w - .6, h - hb - .9, 3); d.scr(.3, hb + .4, w - .6, h - hb - .7, 2); d.f(0, h - .1, w, .1, 'rgba(0,0,0,.3)');
}
/* el muro del colegio: amarillo pálido con zócalo verde, portones de lámina, avisos azules y rayones */
const pCol = o => (d, w, h) => {
  d.f(0, -1.2, w, h + 1.2, '#e9dca6'); d.n(0, 0, w, h, 4, ['rgba(120,100,40,.1)', 'rgba(255,255,255,.12)'], .08, .5); d.f(0, -1.2, w, 2.25, '#3f8a52'); d.f(0, 1.05, w, .04, 'rgba(0,0,0,.2)');
  for (const [x, gw, c] of o.gates || []) { d.f(x - .08, 0, gw + .16, 2.78, 'rgba(0,0,0,.3)'); d.f(x, 0, gw, 2.7, c); for (let q = x + .16; q < x + gw; q += .16) d.f(q, 0, .014, 2.7, 'rgba(0,0,0,.22)'); d.f(x + gw / 2 - .015, 0, .03, 2.7, 'rgba(0,0,0,.5)'); d.f(x, 2.05, gw, .04, 'rgba(0,0,0,.3)'); for (let q = x + .1; q < x + gw - .1; q += .09) d.f(q, 2.2, .04, .35, 'rgba(0,0,0,.35)'); }
  for (const x of o.signs || []) { d.f(x - .03, 1.72, 1.56, .91, 'rgba(0,0,0,.3)'); d.f(x, 1.75, 1.5, .85, '#2a62b8'); d.t('I. E. CENTENARIO', x + .75, 2.36, .12, '#ffffff', { mw: 1.3, wt: '900' }); d.t('Sede educativa', x + .75, 2.05, .09, '#dfe8f8', { mw: 1.3 }); }
  if (o.scr) d.scr(o.scr[0], 1.1, o.scr[1], 1.1, 3, 'rgba(200,70,60,.8)');
  if (o.fila) for (let x = .9; x < w - 2.4; x += 2.8) { d.f(x - .08, h - 3.08, 2.16, 1.76, '#b9ae84'); d.g(x, h - 3, 2, 1.6, '#39463f', '#566a5e'); for (let q = x + .5; q < x + 1.9; q += .5) d.f(q, h - 3, .04, 1.6, '#b9ae84'); d.f(x, h - 2.2, 2, .04, '#b9ae84'); }
  if (o.win) { d.f(w - 2.7, h - 3, 2.1, 1.8, '#b9ae84'); d.g(w - 2.6, h - 2.9, 1.9, 1.6, '#39463f', '#566a5e'); for (let q = w - 2.6; q < w - .7; q += .47) d.f(q, h - 2.9, .04, 1.6, '#b9ae84'); d.f(w * .12, 1.9, .7, .45, '#3f7ad0'); }
  d.g(0, -1.2, w, 1.7, 'rgba(50,42,34,0)', 'rgba(50,42,34,.3)'); d.f(0, h - .12, w, .12, 'rgba(0,0,0,.25)');
};
const pPorton = (cw, cg) => (d, w, h) => { d.f(0, -1.2, w, h + 1.2, cw); d.n(0, 0, w, h, 4, ['rgba(90,80,60,.1)', 'rgba(255,255,255,.12)'], .08, .5); const gw = Math.min(w - .8, 3.6), x = (w - gw) / 2; d.f(x - .1, 0, gw + .2, 3.3, 'rgba(0,0,0,.3)'); d.f(x, 0, gw, 3.2, cg);
  for (let q = x + .18; q < x + gw; q += .18) d.f(q, 0, .014, 3.2, 'rgba(0,0,0,.22)'); d.f(x + gw / 2 - .02, 0, .04, 3.2, 'rgba(0,0,0,.5)'); d.f(x, 2.3, gw, .05, 'rgba(0,0,0,.3)'); d.f(0, h - .14, w, .14, '#b4573a'); d.g(0, -1.2, w, 1.7, 'rgba(50,42,34,0)', 'rgba(50,42,34,.3)'); };
function pGraf(d, w, h) { d.g(0, -1.2, w, h + 1.2, '#3f8ad0', '#2f5fa8'); d.graf(.1, .1, w - .2, h - .25, Math.max(4, Math.round(w / 1.3))); d.scr(0, .1, w, h * .8, Math.round(w / 1.4)); d.f(0, h - .08, w, .08, 'rgba(0,0,0,.3)'); d.g(0, -1.2, w, 1.6, 'rgba(40,34,28,0)', 'rgba(40,34,28,.35)'); }
function pZinc(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#e3c02a'); for (let x = 0; x < w; x += .09) d.f(x, 0, .03, h, 'rgba(0,0,0,.16)'); d.f(.15, 0, w - .3, 2.1, '#2a2c30'); for (let x = .15; x < w - .15; x += .09) d.f(x, 0, .025, 2.1, 'rgba(255,255,255,.08)'); d.f(0, h - .06, w, .06, 'rgba(0,0,0,.35)'); }
function pNegra(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#1a1a1d'); for (let x = 0; x < w; x += .8) d.f(x, 0, .05, h, '#34343a'); for (let y = .9; y < h; y += .9) d.f(0, y, w, .05, '#34343a'); d.f(w / 2 - .03, 0, .06, h, '#0c0c0e'); d.n(0, 0, w, h, 4, ['rgba(120,90,60,.14)'], .05, .3); }
function pCrema(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#e0d8c4'); d.n(0, 0, w, h, 5, ['rgba(90,80,60,.12)', 'rgba(255,255,255,.14)'], .08, .5); d.scr(.3, .3, w - .6, 1.4, 2); d.f(0, h - .1, w, .1, 'rgba(0,0,0,.25)'); d.g(0, -1.2, w, 1.7, 'rgba(50,42,34,0)', 'rgba(50,42,34,.32)'); }

const MAD = ['#c9a36a', '#b98a52', '#d8b47a', '#8a6a48', '#e8dcc0'], FRU = ['#e8a030', '#c8302a', '#4a9a3a', '#e8d84a', '#8a4a9a', '#e86a3a'], BUL = ['#e8e0d0', '#d8c8a8', '#e86a8a', '#6ab8d8', '#f0f0e8'];
const ESP = {
  tabl: frontis({ hb: 3.3, fc: '#8f9396', fc2: '#5cb85a', diag: .78, col: '#3f9a4a', t: 'TABLEROS HISPANOS', sub: 'MASISA', th: .5, sk: .7, swt: '900', tx: .42, tmw: .7, gen: MAD }),
  tolua: frontis({ hb: 3.3, fc: '#5cb85a', col: '#3f9a4a', t: 'Toluá', sub: 'Maderas & Herrajes', th: 1.3, tmw: .7, gen: MAD }),
  ara: frontis({ vid: 1, hb: 3.6, fc: '#e8703a', wb: '#9fb0c0', col: '#c9d0d6', t: 'ara', th: 1.5, tmw: .38, it: 1 }),
  fruver: frontis({ hb: 4.1, fc: '#ecece6', col: '#e8c63a', t: 'TRINIDAD', sub: 'Frutas y verduras', fg: '#2a7a34', th: 1, gen: FRU }),
  agro: frontis({ hb: 3.6, fc: '#2f9a4a', col: '#f0f0ea', t: 'AGRO', sub: 'ALIMENTOS', th: 1.3, sk: .62, swt: '900', tmw: .78, gen: BUL }),
  cielo: frontis({ hb: 3.4, fc: '#141416', col: '#141416', t: 'Cielo Azul', sub: 'COLCHONES', th: .95, it: 1, gen: ['#f0f0f0', '#d8d0e8', '#e8e0d0'] }),
  ferre: frontis({ hb: 4.2, fc: '#4a4c50', col: '#7a7c80', t: 'PUNTO FERRETERO', fg: '#f08a24', th: .75, gen: ['#c8302a', '#e8c63a', '#3f7ad0', '#e8e8e0', '#8a8c88'] }),
  champion: frontis({ hb: 3.3, bay: [.27, .73], wb: '#e8702a', fc: '#f2f0ea', col: '#f2f0ea', t: 'Champion', sub: 'Centro de Lubricación', fg: '#e2541c', fg2: '#5a5c60', th: .8, it: 1, gen: ['#e8c63a', '#3a3c40', '#c8302a', '#e8e8e0'] }),
  mural: pMural, bodega: pBodega, colA: pCol({ gates: [[9.3, 1.6, '#ecece8']], scr: [2.2, 4.5], win: 1 }), colB: pCol({ fila: 1, scr: [3, 4] }),
};

/* ───────── las casas: lo anotado en las fotos, de la calle 9 (s = 142) a la calle 4 (s = 609); las claves, en calle.js.
   En el costado sur los vanos (g, u) y las partes de un «multi» se leen de oriente a occidente, como se ven desde la calle. ───────── */
const GO = '#4a4d52', GR = '#f0f0ec';
const TABLA = [
  /* cuadra de la calle 9 a la 8 */
  [N, 146, 157.5, { n: 1, h: 3.4, w: '#bdb9ad', zo: '#8f8c84', g: 'P', pc: '#5a6f8a', conc: 1, desc: 1 }],
  [N, 157.5, 164.5, { esp: 'tabl', n: 1, h: 7.2, w: '#8f9396' }],
  [N, 164.5, 171.2, { esp: 'tolua', n: 1, h: 7.2, w: '#5cb85a' }],
  [N, 171.2, 178.2, { n: 3, w: '#e6b9ae', m: 'bal', zo: '#c99a8e', g: 'rP', pc: '#8a5a3a', ds: 'mad', rj: K.bl, u: 'vv', vf: '#4a3a30', perg: 1 }],
  [N, 178.2, 187, { n: 3, w: K.bl, zo: K.ar, g: 'Pp', pc: K.bl, dc: K.bl, rj: K.bl, u: 'bv', bal: 'bal', perg: 1, av: { t: 'NOMBRE DE JESÚS', sub: 'Iglesia', bg: '#f4f6fa', fg: '#1d4fa8' } }],
  [N, 187, 193.5, { n: 3, w: K.bl, zo: K.gc, g: 'c', sh: '#e8e8e4', u: 'b', bal: 'rej', rj: K.bl, av: { t: 'CAPITÁN LICORES', bg: '#f2d21c', fg: '#1a1a1a' } }],
  [N, 193.5, 199.2, { n: 1, h: 3.6, w: K.bl, zo: K.gc, g: 'rr', rj: K.bl, aw: '#3f8a4a', av: { t: 'PUNTO DE VENTA', bg: '#f4f4f0', fg: '#c8201e', ch: 1 } }],
  [N, 199.2, 205.8, { n: 1, h: 4.6, w: '#d9d2c4', g: 'a', aw: '#6a4a2a', av: { t: 'Super Pan', sub: 'REPOSTERÍA', bg: '#141c36', fg: '#ffffff' } }],
  [N, 205.8, 213.6, { n: 2, h: 7, w: '#17171a', m: 'cua', g: 'c.', sh: '#b9bcc0', u: '.', av: { t: 'Iglesia Unión Misionera', sub: 'Evangélica Colombiana', fg: '#f2f2f2', alto: 1 } }],
  [N, 213.6, 233, { multi: [[0, .28, { n: 3, w: GO, zo: '#1c1c1f', zh: 3, g: 'ca', sh: '#e2e2de', u: 'V', u2: 'J', vf: GR, av: { t: 'LUXURY', bg: '#141416', fg: '#d8c27a' } }], [.28, .62, { n: 3, w: GO, zo: '#2a2c30', zh: 3, g: 'cp', sh: '#e8e8e4', dc: K.bl, rj: K.bl, u: 'V', u2: 'J', vf: GR, av: { t: 'Misionera', sub: 'Librería cristiana', bg: '#2f7a3a', fg: '#ffffff' } }], [.62, 1, { n: 3, w: GO, zo: '#2a2c30', zh: 3, g: 'aa', u: 'V', u2: 'J', vf: GR, av: { t: 'Broaster Combo', bg: '#c8201e', fg: '#ffffff' } }]] }],
  [S, 146, 153.2, { n: 4, w: '#2a5fd0', zo: '#f0efe9', zh: 2.9, tr: '#1f4aa8', fr: 1, g: 'pr', dc: K.ne, rj: K.ne, u: 'V', vf: '#f4f4f0' }],
  [S, 153.2, 157.2, { n: 1, h: 3.6, w: '#3fb5a0', zo: '#2f9685', g: 'pv', dc: K.ca, rj: '#7a2a2a', teja: 1 }],
  [S, 157.2, 162, { n: 1, h: 3.7, w: '#aab4c4', zo: '#3a6ab0', g: 'pp', dc: K.ca, rj: K.ne, teja: 1 }],
  [S, 162, 165.2, { n: 2, w: K.bl, zo: K.gc, g: 'cp', sh: '#ecece8', dc: K.bl, rj: K.bl, u: 'b', bal: 'bal' }],
  [S, 165.2, 172, { n: 2, h: 7, w: '#7a7c80', w2: '#2438b8', zo: '#3a3c40', g: 'aa', u: '.', av: { t: 'MUNDIAL DE CIELO RASOS', sub: 'Y ACABADOS · IMPORTADORA', bg: '#2438b8', fg: '#ffffff', alto: 1 } }],
  [S, 172, 176.2, { n: 2, w: K.bl, zo: K.la, zm: 'lad', g: 'ap', dc: K.ca, u: 'b', bal: 'rej', rj: K.bl, aw: '#b4573a' }],
  [S, 176.2, 181, { n: 2, w: K.bl, zo: '#e8c23a', zh: 2.7, tr: '#b8302a', fr: 1, g: 'pa', dc: '#3f8a4a', u: 'v', vf: '#e88aa0' }],
  [S, 181, 185, { n: 2, w: K.la, m: 'lad', g: 'pv', dc: '#3f8a4a', rj: K.ne, u: 'v', vf: '#2a62b8' }],
  [S, 185, 189.2, { n: 2, w: K.bl, zo: '#2448b8', zh: 2.9, g: 'a', u: 'v', aw: '#c8302a' }],
  [S, 189.2, 197.2, { multi: [[0, .42, { n: 2, w: K.bl, zo: '#e8702a', zh: 1.1, g: 'a', u: 'v', rj: K.ne, av: { t: 'RIKIPAN', sub: 'Panadería y cafetería', bg: '#6a3a9a', fg: '#ffffff' } }], [.42, 1, { n: 2, w: K.bl, zo: '#2a52c0', zh: 1, g: 'ap', dc: '#2a52c0', u: 'v', rj: K.ne, av: { t: 'PC Centro', bg: '#f0f4fa', fg: '#1d4fa8' } }]] }],
  [S, 197.2, 203.2, { n: 1, h: 3.8, w: '#d8d4c8', g: 'P', pc: '#b8302a', teja: 1 }],
  [S, 203.2, 210.2, { n: 1, h: 5.6, w: K.bl, zo: '#c8302a', zh: .5, lis: ['#e8502a', '#3f9ad0', '#f2c230'], g: 'aa', av: { t: 'every', bg: '#f4f4f0', fg: '#c8201e' } }],
  [S, 210.2, 220.5, { n: 1, h: 6, w: '#b4b6b8', zo: '#5a5c60', zh: .9, lis: ['#c8201e'], g: '.P.', pc: '#1a1a1c', av: { t: 'METALYA', sub: 'Perfiles y aceros del Eje', bg: '#f4f4f0', fg: '#c8201e' } }],
  [S, 220.5, 222.2, { n: 4, w: '#5fbfb0', g: 'p', dc: K.bl, rj: K.bl, u: 'v' }],
  [S, 222.2, 233, { n: 4, w: '#5fbfb0', zo: K.cr, zh: 2.9, g: 'rap', rj: K.bl, dc: K.bl, u: 'B', bal: 'bal', ante: K.cr, antem: 'x', perg: 1, av: { t: 'TIENDA', bg: '#e8802a', fg: '#fdf6e0', ch: 1 } }],
  /* cuadra de la calle 8 a la 7 */
  [N, 238, 250.4, { n: 3, w: K.la, m: 'lad', g: ['vp', 'rpv'], rj: K.bl, dc: K.ca, u: 'vv', aw: K.zi, graf: 1 }],
  [N, 250.4, 256.2, { n: 3, w: '#ddd6c6', zo: '#2a52b0', zh: .9, tr: '#d8957a', fr: 1, g: 'ccp', sh: '#8d8f92', dc: K.ne, u: 'Vv', vf: '#3a3c40', sucio: 1 }],
  [N, 256.2, 265, { multi: [[0, .42, { n: 2, w: K.bl, zo: K.gc, g: 'pr', dc: K.bl, rj: K.bl, u: 'b', bal: 'par', balc: K.bl }], [.42, 1, { n: 2, w: '#f2c230', w2: K.la, m: 'lad', mg: 'x', zo: '#2a62b8', zh: .8, g: 'aa', u: 'v', av: { t: 'PINTURAS', bg: '#f4f6fa', fg: '#1d4fa8' } }]] }],
  [N, 265, 270, { n: 3, w: '#d9c9a8', zo: K.gc, g: 'rr', rj: K.ne, u: 'B', u2: 'v', bal: 'mad', av: { t: 'Will Fashion', bg: '#f4f4f0', fg: '#2a2a2a', alto: 1 } }],
  [N, 270, 274.2, { n: 4, w: K.bl, zo: K.gc, g: 'rv', rj: K.ne, u: 'b', bal: 'rej', vf: '#2a2a2e' }],
  [N, 274.2, 278.2, { n: 2, w: '#ecece8', m: 'bal', mg: 'x', zo: '#9aa89a', zh: 2.8, g: 'pP', dc: K.ne, pc: K.ne, u: 'V', rj: K.ne }],
  [N, 278.2, 284.2, { n: 2, w: '#e2a89a', zo: '#d9a53a', zh: 2.8, g: 'rar', rj: K.ne, u: 'vv', vf: '#3a3c40' }],
  [N, 284.2, 287.2, { n: 3, w: '#cdbf9f', zo: '#8a7a60', g: 'P', pc: '#2a2a2e', u: 'v', u2: 'b', bal: 'rej', rj: K.ne }],
  [N, 287.2, 291.2, { n: 3, w: '#2f5d4a', m: 'bal', g: 'Pp', pc: K.ca, dc: K.ca, ds: 'mad', u: 'b', bal: 'rej', rj: K.ne }],
  [N, 291.2, 297.2, { n: 1, h: 4.4, w: '#b4bcc8', cen: '#e0957a', zo: K.ga, g: 'rpv', rj: K.bl, dc: K.bl, aw: '#c8302a' }],
  [N, 297.2, 301.5, { n: 2, w: '#e6d9b0', zo: '#cdbf90', g: 'a', u: 'B', bal: 'bal', teja: 1, av: { t: 'LA PODEROSA', sub: 'Fábrica y distribuidora', bg: '#f4f0e0', fg: '#1a1a6a' } }],
  [N, 301.5, 306.2, { n: 1, h: 4, w: K.bl, cen: K.gr, g: 'a', aw: '#c8483a' }],
  [N, 306.2, 311.2, { n: 2, w: '#1c1c1f', g: 'r', rj: '#3a3a3e', u: 'B', bal: 'mad', vf: '#2a2a2e' }],
  [N, 311.2, 314.5, { n: 3, w: '#c4c6c8', zo: K.gr, g: 'a', u: 'v', vf: '#2a2a2e' }],
  [N, 314.5, 318.2, { n: 3, w: '#cdbf9f', m: 'pie', g: 'a', u: 'b', bal: 'rej', rj: K.ne, perg: 1 }],
  [N, 318.2, 328, { n: 4, w: K.bl, zo: K.gc, tr: '#e0a0b0', fr: 1, g: 'rpr', rj: K.ne, dc: K.ne, u: 'bv', bal: 'rej', vf: '#2a2a2e' }],
  [S, 315.8, 328, { esp: 'ferre', n: 1, h: 7.4, w: '#6a6c70' }],
  [S, 310.8, 315.8, { n: 2, h: 5.6, w: '#e6dcc4', zo: '#c8704a', zm: 'bal', zh: 1.1, tr: '#a8483a', fr: 1, g: 'pv', dc: '#7a2a2a', rj: '#7a2a2a', u: '.', aw: '#d8a52c' }],
  [S, 306, 310.8, { n: 2, w: '#8a8468', m: 'pie', g: 'ap', dc: K.ne, u: 'bv', bal: 'rej', rj: K.ne, vf: '#2a2a2e', aw: '#3f8a3a' }],
  [S, 301, 306, { n: 3, w: K.bl, zo: K.gc, g: 'rP', rj: K.ne, pc: K.ne, u: 'v', u2: 'b', bal: 'rej', av: { t: 'MISCELÁNEA', bg: '#2a62b8', fg: '#ffffff', ch: 1 } }],
  [S, 297, 301, { n: 3, w: K.la, m: 'lad', g: 'P', pc: K.ne, u: 'b', bal: 'par', balc: K.la, mat: 1, rj: K.ne }],
  [S, 294, 297, { n: 3, w: '#9aa89a', m: 'bal', g: 'rp', rj: K.bl, dc: K.bl, u: 'v', aw: '#2a52b0', av: { t: 'ANDINA', bg: '#2a52b0', fg: '#ffffff', ch: 1 } }],
  [S, 289.5, 294, { n: 2, w: K.la, m: 'lad', g: 'cp', sh: '#6a4a3a', dc: '#6a4a3a', u: 'v', vf: K.ca }],
  [S, 287.2, 289.5, { n: 3, w: K.bl, zo: K.ne, zh: .6, g: 'p', dc: K.ne, u: 'v', u2: 'b', bal: 'rej', rj: K.ne }],
  [S, 280.8, 287.2, { esp: 'agro', n: 1, h: 8, w: '#2f9a4a' }],
  [S, 277, 280.8, { n: 2, h: 8, w: '#2f9a4a', g: 'c', sh: '#8d8f92', u: 'v', rj: K.ne }],
  [S, 273, 277, { esp: 'cielo', n: 1, h: 7.2, w: '#141416' }],
  [S, 268, 273, { n: 2, w: '#e6dcc4', zo: K.gc, g: 'rc', sh: '#ecece8', rj: K.bl, u: 'vv', av: { t: 'HUEVOS DEL CAMPO', bg: '#f2d21c', fg: '#c8201e', alto: 1 } }],
  [S, 265.8, 268, { n: 2, w: '#c4c6c8', zo: K.gr, g: 'r', rj: K.bl, u: 'b', bal: 'par', balc: '#8a8c88' }],
  [S, 263, 265.8, { n: 2, w: '#c4c6c8', zo: K.gr, g: 'a', u: 'v', av: { t: 'MASCOTAS', bg: '#3f9a3a', fg: '#f2d83a', ch: 1 } }],
  [S, 259, 263, { n: 2, w: '#d9c27a', m: 'lad', g: 'pv', dc: K.bl, rj: K.ne, u: 'b', bal: 'bal' }],
  [S, 255, 259, { n: 3, w: K.la, m: 'lad', g: 'pv', dc: K.ca, rj: K.ne, u: 'v', u2: 'B', bal: 'mad' }],
  [S, 248, 249.3, { n: 2, w: K.gc, g: '.', u: '.' }],
  [S, 249.3, 255, { n: 2, w: K.cr, zo: '#2a62b8', zm: 'bal', zh: .9, g: 'ap', dc: K.ca, u: 'vb', vf: '#3f8a4a', bal: 'rej', rj: K.ne, mat: 1, teja: 1, av: { t: 'Apostar', bg: '#c8201e', fg: '#f2d21c' } }],
  [S, 238, 248, { n: 3, w: '#55585c', zo: '#8a8c88', zm: 'pie', zh: 1.2, g: 'pPr', dc: K.ne, pc: K.ne, rj: K.ne, u: 'vb', u2: 'B', bal: 'bal', vf: '#2a2a2e', perg: 1 }],
  /* cuadra de la calle 7 a la 6 */
  [N, 330, 343.5, { n: 3, w: K.bl, zo: '#b8302a', zh: .8, g: 'apca', sh: '#ecece8', dc: K.bl, u: 'vv', ante: '#b8483a', antem: 'bal', perg: 1, aw: '#c8302a', av: { t: 'DROGUERIA FRANCESA', sub: 'Servicio a domicilio', bg: '#1d4fa8', fg: '#ffffff' } }],
  [N, 351, 360.5, { n: 1, h: 3.9, w: K.bl, zo: '#7a2a2a', g: 'aapv', dc: K.ca, rj: K.ca, aw: '#3f9a3a', av: { t: 'FRUTAS Y VERDURAS', bg: '#3f9a3a', fg: '#f4f4e0' } }],
  [N, 360.5, 372, { n: 2, w: '#e88a5a', zo: K.bl, zh: 2.9, tr: '#c8603a', fr: 1, g: 'rPr', rj: K.ne, pc: '#1c1c1f', u: 'B', bal: 'rej', vf: '#3a3c40' }],
  [N, 372, 382, { n: 3, w: '#efe6d2', zo: '#e0907a', tr: '#e0907a', fr: 1, g: 'rP', rj: '#7a2a2a', pc: '#2458c8', u: 'bb', bal: 'bal', av: { t: 'TALENTOS', sub: 'Jardín infantil', bg: '#fbfbf4', fg: '#e8502a', ch: 1 } }],
  [N, 382, 389.2, { n: 4, w: K.bl, zo: K.gc, g: 'Vp', dc: '#4a3a30', vf: '#4a3a30', u: 'VV' }],
  [N, 389.2, 400, { n: 2, w: '#efefe9', zo: K.gc, g: 'rar', rj: K.bl, u: 'J', vf: '#d8dcdf', aw: '#7a2a2a', av: { t: 'MACARENA', sub: 'Mercatiendas', bg: '#2f8a3a', fg: '#f2d83a' } }],
  [N, 400, 421, { multi: [[0, .4, { n: 2, w: '#3fa84a', zo: '#c8502a', zh: .5, g: 'c', sh: '#3a3c40', u: 'v', rj: K.ne }], [.4, 1, { n: 2, w: K.bl, w2: K.la, m: 'lad', mg: 'x', zo: '#8a8478', zm: 'pie', g: 'rra', rj: K.bl, u: 'v', aw: '#a8322a', av: { t: 'ASADERO', bg: '#a8322a', fg: '#f2d83a', ch: 1 } }]] }],
  [S, 407, 421, { n: 3, w: '#8a94a8', zo: '#8a7a6a', zm: 'pie', g: 'pr', dc: '#b8483a', rj: K.ne, u: 'Bv', u2: 'b', bal: 'rej', vf: '#3a3c40' }],
  [S, 402, 407, { n: 3, w: K.bl, zo: '#e8702a', zh: 2.9, g: 'ra', rj: K.bl, u: 'B', bal: 'bal', ante: '#8a3a4a', antem: 'x', av: { t: 'PAPELERÍA Y VARIEDADES', bg: '#2a52b0', fg: '#ffffff' } }],
  [S, 396.3, 402, { n: 2, w: '#e8c23a', zo: '#d85a9a', zh: 2.9, g: 'pP', dc: '#4a2a2a', pc: '#4a2a2a', u: 'bv', bal: 'par', balc: '#8a3a4a', rj: K.ne }],
  [S, 391, 396.3, { n: 2, w: K.bl, tr: '#c8302a', fr: 1, g: 'a', u: 'b', bal: 'bal', teja: 1 }],
  [S, 375.3, 391, { n: 2, h: 7.5, hg: 4.8, w: '#e0d8c4', w2: K.la, m: 'lad', mg: 'x', g: '.mp', dc: K.ne, u: '.', sinCable: 1 }],
  [S, 366.2, 375.3, { multi: [[0, .55, { n: 1, h: 4, w: '#e0d8c4', g: 'p.', dc: K.ne }], [.55, 1, { n: 1, h: 4, w: '#d9c27a', m: 'lad', zo: '#5a5a5e', zm: 'pie', g: 'v', rj: K.bl }]] }],
  [S, 360.2, 366.2, { n: 1, h: 4.2, w: K.bl, zo: K.la, zm: 'lad', zh: .8, g: 'pc', sh: '#ecece8', dc: K.bl, av: { t: 'EL MONO', sub: 'Comidas rápidas', bg: '#2a8ab8', fg: '#ffffff' } }],
  [S, 352.5, 360.2, { n: 3, w: '#f0ece0', zo: K.ne, zh: .6, tr: '#d8283a', fr: 1, g: 'ccp', sh: '#1c1c1f', dc: K.ne, u: 'bb', bal: 'rej', rj: K.ne, ante: '#c9a84a', antem: 'lad', av: { t: 'HOTEL', bg: '#fbfbf4', fg: '#c8201e', ch: 1, alto: 1 } }],
  [S, 346, 352.5, { multi: [[0, .58, { n: 2, w: '#1c1c1f', m: 'cua', g: 'P', pc: '#1c1c1f', u: '.' }], [.58, 1, { n: 2, w: '#e8c23a', w2: '#4a4c50', g: 'c', sh: '#3a3c40', u: '.', aw: '#7a2a2a' }]] }],
  [S, 339.3, 346, { n: 2, w: '#b9a4e0', zo: '#e8e4d8', zm: 'bal', zh: 1, tr: '#3f8a5a', fr: 1, g: 'pv', dc: K.ca, rj: K.ne, u: 'vv', vf: '#3a3c40', av: { t: 'PIÑATERÍA', bg: '#f2e8a0', fg: '#c8306a' } }],
  [S, 330, 339.3, { n: 3, w: '#e8553a', zo: '#8a8c88', zh: 2.9, g: 'aa', u: 'vb', bal: 'par', balc: '#b4b6b8', vf: K.bl, perg: 1, av: { t: 'TALLER DE MOTOS', bg: '#2a62b8', fg: '#f2d83a' } }],
  /* cuadra de la calle 6 a la 5 */
  [N, 423, 435.5, { n: 2, w: K.bl, zo: '#f2c230', zh: 2.9, tr: '#2a62b8', fr: 1, g: 'cap', sh: '#3a3c40', dc: K.bl, u: 'bbb', bal: 'rej', rj: K.bl, av: { t: 'TIENDA', bg: '#f2c230', fg: '#1a1a1a', ch: 1 } }],
  [N, 435.5, 442.3, { n: 3, w: '#e6dcc4', zo: '#7a5a48', zh: .5, tr: '#7a5a48', fr: 1, g: 'pvr', dc: K.ca, rj: K.ne, u: 'VV', vf: '#4a3a30' }],
  [N, 442.3, 451, { esp: 'ara', n: 1, h: 7.6, w: '#e8703a' }],
  [N, 451, 466, { esp: 'fruver', n: 1, h: 10, w: '#ecece6' }],
  [N, 466, 477.3, { multi: [[0, .28, { n: 2, w: '#8a2a2a', m: 'bal', g: 'vp', dc: K.ne, rj: K.ne, u: '.' }], [.28, .62, { n: 2, w: '#e8d0c8', zo: '#8a8478', zm: 'pie', g: 'pv', dc: K.ca, rj: K.ca, u: 'b', bal: 'rej' }], [.62, 1, { n: 2, w: '#d8d4c8', w2: K.la, m: 'lad', mg: 'x', g: 'a', u: '.', aw: '#c8302a' }]] }],
  [N, 477.3, 486, { esp: 'bodega', n: 2, h: 6.8, w: '#e4e2da' }],
  [N, 505, 516, { n: 2, w: '#e8a890', zo: '#c88a70', g: 'pa', dc: K.ca, u: 'B', bal: 'rej', rj: K.ne }],
  [S, 503, 516, { n: 2, w: K.bl, lis: ['#2a62b8'], tr: '#2a62b8', fr: 1, zo: K.gc, zh: .5, g: 'aa', u: 'vv', vf: '#4a3a30', av: { t: 'SALUD DROGAS', sub: 'Droguería', bg: '#1d4fa8', fg: '#ffffff' } }],
  [S, 495.2, 503, { esp: 'champion', n: 1, h: 6.2, w: '#e8702a' }],
  [S, 489, 495.2, { n: 1, h: 4.6, w: K.bl, g: '.', teja: 1 }],
  [S, 480.2, 489, { n: 2, w: '#f0efe9', zo: K.gc, zh: .4, g: 'ac', sh: '#a8322a', u: 'J', vf: GR, av: { t: 'COOPERATIVA DE TAXIS LUXOR', sub: 'Radio taxi', bg: '#c8281e', fg: '#ffffff' } }],
  [S, 474, 480.2, { n: 2, w: '#e8c23a', zo: '#3fa84a', zh: 2.9, g: 'pa', dc: '#2a6a34', u: 'vv', rj: K.bl }],
  [S, 469, 474, { n: 2, w: '#e0604a', zo: '#c84a3a', tr: '#c8402a', fr: 1, g: 'rp', rj: '#4ac84a', dc: K.ne, u: 'v', av: { t: 'LA COMPETENCIA', bg: '#f4f4f0', fg: '#2a8a3a', ch: 1 } }],
  [S, 459, 469, { n: 4, w: '#d9c9a0', m: 'pie', g: 'PPp', pc: '#5a3a2a', dc: '#5a3a2a', ds: 'mad', u: 'bVb', u2: 'B', bal: 'rej', rj: K.ne, vf: '#4a3a30', av: { t: 'PARQUEADERO', bg: '#f2d21c', fg: '#1a1a1a', ch: 1 } }],
  [S, 453.5, 459, { n: 3, w: '#2f5d4a', m: 'bal', g: 'pa', dc: K.ne, u: 'B', bal: 'rej', rj: K.ne, vf: K.bl }],
  [S, 448.2, 453.5, { n: 2, w: '#e6dcc4', tr: K.la, fr: 1, g: 'pPP', dc: '#8a94a8', pc: K.ne, u: 'v', vf: '#3a3c40' }],
  [S, 439.8, 448.2, { n: 2, h: 7.4, w: '#d8201e', w2: '#b9bbbd', g: 'VV', vf: '#d8dcdf', u: 'vv', av: { t: 'D1', bg: '#ffffff', fg: '#d8201e', ch: 1 } }],
  [S, 423, 439.8, { n: 2, h: 7.4, w: '#ecece8', w2: '#5a5c60', zo: '#1c1c1f', zh: .6, g: 'CCr', sh: '#3a3c40', rj: K.bl, u: 'Bvv', bal: 'rej', vf: K.bl }],
  /* cuadra de la calle 5 a la 4 */
  [N, 517, 530.5, { n: 1, h: 4.2, w: K.bl, zo: K.gc, zh: .4, g: 'c.p.v', sh: '#6a4a3a', dc: '#6a4a3a', rj: K.ne, aw: '#e8b83a' }],
  [N, 530.5, 534.5, { n: 4, w: K.bl, zo: K.gc, g: 'r', rj: K.ne, u: 'B', bal: 'par', balc: K.bl, vf: '#4a3a30', perg: 1 }],
  [N, 534.5, 542, { n: 1, h: 3.9, w: '#e0a890', zo: K.la, zm: 'lad', zh: .9, g: 'pvv', dc: '#c8962a', rj: '#c8962a', teja: 1 }],
  [N, 542.6, 555, { esp: 'colA', n: 2, h: 7.6, w: '#e9dca6', sinCable: 1 }],
  [N, 566, 579, { esp: 'colB', n: 2, h: 7.6, w: '#e9dca6', sinCable: 1 }],
  [N, 594, 608, { n: 2, h: 7.6, w: '#e9dca6', zo: '#3f8a52', zh: 1.05, g: 'p', dc: '#6a4a3a', u: '.v', vf: '#b9b08a', sinCable: 1 }],
  [S, 597, 608, { esp: 'mural', n: 1, h: 3.3, w: '#16224a' }],
  [S, 584.2, 593, { n: 1, h: 3.6, w: K.bl, zo: '#2a4a7a', zh: .9, g: 'vpv', dc: K.ne, rj: K.ne, teja: 1 }],
  [S, 578.2, 584.2, { n: 2, w: '#8a2a2a', m: 'bal', g: 'rP', rj: K.ne, pc: K.ne, u: 'v', vf: '#3a3c40' }],
  [S, 574.2, 578.2, { n: 3, w: '#d8dade', zo: '#1f2f52', zh: 2.9, g: 'a', u: 'v', rj: K.ne, aw: '#c8302a' }],
  [S, 568.2, 574.2, { n: 3, w: K.bl, zo: K.ne, zh: 2.9, g: 'ap', dc: K.ne, u: 'v', ante: '#1c1c1f', antem: 'cua', vf: '#3a3c40' }],
  [S, 558.2, 568.2, { n: 2, h: 6.8, w: '#dedacb', g: 'p..', dc: K.bl, u: '.', av: { t: 'LA ALIANZA', sub: 'Sede El Encuentro de Vida · Pereira', bg: '#cfcbbc', fg: '#8f8b7c', alto: 1 }, sinCable: 1 }],
  [S, 554.2, 558.2, { n: 2, w: '#e8903a', zo: '#c8302a', zh: 1, g: 'pv', dc: K.ne, rj: K.ne, u: 'v', vf: '#3a3c40', teja: 1 }],
  [S, 544.2, 554.2, { n: 3, w: '#8a4a36', m: 'lad', tr: '#1c1c1e', fr: 1, g: 'pca', dc: '#1c1c1e', sh: '#1c1c1e', u: 'VV', vf: '#1c1c1e', graf: .5, av: { t: 'AUTO SPA', bg: '#1d2f6a', fg: '#ffffff' } }],
  [S, 534.2, 544.2, { n: 1, h: 3.5, w: K.bl, zo: K.gc, g: 'vvpv', rj: K.bl, dc: K.bl, aw: K.zi }],
  [S, 530.2, 534.2, { n: 2, w: '#b9b6ac', m: 'pie', g: 'P', pc: K.ne, u: 'b', bal: 'rej', rj: K.ne }],
  [S, 517, 522.5, { n: 4, w: '#a8483a', m: 'lad', mg: 'x', zo: '#e8c23a', zh: 2.9, g: 'a', u: 'v', vf: K.bl, rj: K.bl, ante: '#f0efe9', antem: 'x' }],
  [S, 522.5, 530.2, { n: 4, w: '#a8483a', m: 'lad', mg: 'x', zo: '#e8c23a', zh: 2.9, g: 'aa', u: 'vv', vf: K.bl, rj: K.bl, ante: '#f0efe9', antem: 'x', perg: 1, av: { t: 'Antojos de Berlín', sub: 'Panadería · Repostería', bg: '#efe6cf', fg: '#7a4a2a' } }],
];

/* ───────── árboles de los andenes: [s, costado, alto, ancho de copa (0: palma)] ───────── */
const ARB = [
  [177, N, 6, 5], [184.4, N, 10, 8], [192.9, N, 10, 8], [209, N, 9.5, 8], [217, N, 6, 4.5], [278.4, N, 11, 9], [284.5, N, 8, 6], [291.6, N, 7, 0], [298.6, N, 8.5, 0], [310.9, N, 6.5, 0],
  [356, N, 6.5, 5.5], [363.3, N, 10.5, 8.5], [404.5, N, 10, 8], [466.7, N, 11, 9], [472.8, N, 10, 8], [486.3, N, 11, 9], [532.7, N, 9, 7.5], [539.5, N, 9.5, 8], [547.4, N, 8, 7], [587, N, 9, 8], [592.5, N, 9.5, 8],
  [157.4, S, 10, 8.5], [177.4, S, 5, 4], [186.2, S, 11.5, 10], [191.5, S, 9, 7], [203.3, S, 12, 10], [251, S, 4.5, 3.6], [370.4, S, 12, 10], [383.6, S, 11, 9], [390.7, S, 11, 9], [397.7, S, 10, 8], [404.8, S, 10, 8],
  [537, S, 11, 9], [545.5, S, 7, 6], [574.5, S, 11.5, 9.5],
];
const OA = HW + 1.55, PUENTE = 569;
function prep(X) {
  const { pt, st } = X; if (!W.cellPT) return;
  for (const [s, sd, h, w] of ARB) { const p = pt(s, sd * OA), x = Math.round(p[0] * 2) / 2, y = Math.round(p[1] * 2) / 2, ci = Math.min(W.ly - 1, (y / CELL) | 0) * W.lx + Math.min(W.lx - 1, (x / CELL) | 0);
    (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); (W.forceTree = W.forceTree || new Map()).set(Math.round(x * 2) + '_' + Math.round(y * 2), w ? { sp: 0, h, w } : { sp: 2, h }); }
  /* bajo las escaleras del puente no va farola */
  for (const P of X.vias || []) { const prev = P.sinFarola; P.sinFarola = (x, y) => (prev && prev(x, y)) || Math.abs(st(x, y)[0] - PUENTE) < 16; }
}
/* lo pintado en el piso: línea de carriles a trazos y flechas del sentido único (hacia el occidente) */
function calcos(X) {
  const { CC, at, pt, calco, S0, S1 } = X;
  for (let s = S0 + 6; s < S1 - 4; s += 8) { if (CC.some(c => s > c - 7 && s < c + 12.5) || (s > 540 && s < 552) || (s > 254 && s < 278)) continue; const q = at(s), p = pt(s, 0); calco(p[0], p[1], q[2], q[3], 3, .13, CAL.raya); }
  for (const c of CC.slice(0, -1)) for (const o of [-2.5, 2.5]) { const s = c + 18, q = at(s), p = pt(s, o); calco(p[0], p[1], q[2], q[3], 3.6, 1.5, CAL.flecha); }
}
/* los taxis de la bahía de la cooperativa */
function carros(X, cars, TAXI) { for (const s of [458.5, 464.3, 470.1, 481.2, 487]) cars.push(s, -(HW - 1.05), Math.PI, TAXI, 1); }
const libre = (s, sd) => !(s > 540 && s < 551) && !(s > 565 && s < 573) && !(sd < 0 && s > 452 && s < 492) && !(sd > 0 && s > 254 && s < 278);

/* una buseta (u hacia delante, centrada en su eje) */
function buseta(B) {
  const F = PROPIO, rj = [.84, .22, .1], bl = [.93, .93, .9], vd = [.09, .12, .15], ne = [.05, .05, .055];
  caja(B, F, -3.6, 3.5, -1.15, 1.15, .42, 1.5, rj); caja(B, F, -3.58, 3.48, -1.13, 1.13, 1.5, 2.35, vd); caja(B, F, -3.6, 3.5, -1.15, 1.15, 2.35, 2.72, rj); caja(B, F, -3.3, 3.2, -.9, .9, 2.72, 2.82, bl); caja(B, F, -3.6, 3.5, -1.16, 1.16, 1.02, 1.12, bl);
  for (const u of [-3.6, -2.2, -.8, .6, 2, 3.4]) for (const o of [-1.16, 1.1]) caja(B, F, u, u + .1, o, o + .06, 1.5, 2.35, rj);
  caja(B, F, 3.5, 3.56, -1.02, 1.02, 1.42, 2.3, vd); caja(B, F, 3.5, 3.6, -1.12, 1.12, .45, .78, [.2, .2, .22]); for (const o of [-1, .72]) caja(B, F, 3.56, 3.62, o, o + .28, .85, 1.05, [.96, .92, .7]); caja(B, F, 3.5, 3.57, -.7, .7, 2.38, 2.66, [.95, .8, .2]);
  for (const u of [-2.3, 2.3]) for (const o of [-1.18, .88]) caja(B, F, u - .46, u + .46, o, o + .3, 0, .92, ne);
}

function piezas(X) {
  const { C, CC, L, at, pt, p3, QN, QS, BL, BM, Fd, grp, marcoEje, S0, S1, BOCA, ZA, ZC } = X;
  const BT = new Buf(), ama = [.93, .74, .12], bla = [.92, .92, .9], con = [.66, .65, .62], zC = ZC + .03, zA = ZA + .012;
  const tira = (s0, s1, o0, o1, z, col) => { const n = Math.max(1, Math.ceil((s1 - s0) / 2.2)); for (let k = 0; k < n; k++) { const a = lerp(s0, s1, k / n), b = lerp(s0, s1, (k + 1) / n); BT.quad(p3(a, o0, z), p3(b, o0, z), p3(b, o1, z), p3(a, o1, z), null, col); } };
  const rombo = (s, o, r, z, col) => BT.quad(p3(s - r, o, z), p3(s, o - r, z), p3(s + r, o, z), p3(s, o + r, z), null, col);
  const cinta = (a, b, alto, col) => BL.quad(a, b, [b[0], b[1], b[2] + alto], [a[0], a[1], a[2] + alto], null, col);
  /* muro pintado en el paramento del costado sd, de s0 a s1, con su espesor (o su fondo) detrás */
  const muro = (sd, s0, s1, h, paint, fondo, col) => {
    const sm = (s0 + s1) / 2, o = Fd(sd, sm) + .02, pm = pt(sm, sd * o), zb = gt(pm[0], pm[1]) + ZA - .02, a = pt(sd > 0 ? s0 : s1, sd * o), b = pt(sd > 0 ? s1 : s0, sd * o), F = marcoEje(s0, sd * o);
    (sd > 0 ? QN : QS).push({ p0: [a[0], a[1], 0], p1: [b[0], b[1], 0], z0: zb, z1: zb + h, paint, below: 1.1, w: s1 - s0, h, k: 1 });
    caja(BL, F, 0, s1 - s0, sd > 0 ? .03 : -fondo - .03, sd > 0 ? fondo + .03 : -.03, zb - 1.1, zb + h, col); return { F, zb };
  };
  /* edificio que el mapa no trae: una fachada del barrio con su fondo */
  const edif = (sd, s0, s1, h, sp, fondo) => { const sm = (s0 + s1) / 2, m = muro(sd, s0, s1, h, casa(sp, false, null), fondo, rgb(sp.w)), q = at(sm), a = pt(sd > 0 ? s0 : s1, sd * (Fd(sd, sm) + .02));
    relieve(BL, { a, tx: sd * q[2], ty: sd * q[3], nx: sd * q[3], ny: -sd * q[2] }, 0, s1 - s0, m.zb, h, sp, sp.g || ''); };
  /* 1. alcorques en rombo de borde blanco: los de los árboles y, al norte, los vacíos de cada 9 m */
  for (const [s, sd] of ARB) { rombo(s, sd * OA, .95, zA, bla); rombo(s, sd * OA, .7, zA + .006, [.36, .3, .22]); }
  for (let s = S0 + 12; s < S1 - 8; s += 9.4) { if (CC.some(c => Math.abs(c - s) < 6.5) || (s > 560 && s < 586) || ARB.some(a => a[1] > 0 && Math.abs(a[0] - s) < 4)) continue; rombo(s, OA, .95, zA, bla); rombo(s, OA, .7, zA + .006, [.7, .69, .66]); }
  /* 2. cebras antes de cada bocacalle (se circula hacia el occidente), resalto de franjas frente al colegio, zona naranja y bahía de taxis */
  for (const c of CC) { const a = c + BOCA + .5; if (a + 2.8 > S1) continue; for (let o = -HW + .45; o < HW - .5; o += 1) tira(a, a + 2.8, o, o + .5, zC, bla); }
  for (let o = -HW + .15, k = 0; o < HW - .2; o += .62, k++) tira(543.6, 548.4, o, Math.min(HW - .15, o + .62), zC, k % 2 ? bla : ama);
  tira(256, 276, .35, HW - .45, zC - .01, [.85, .42, .2]); for (let k = 0; k < 4; k++) { const a = 256 + 5 * k, oa = k % 2 ? HW - .85 : .75, ob = k % 2 ? .75 : HW - .85; BT.quad(p3(a, oa - .2, zC), p3(a + 5, ob - .2, zC), p3(a + 5, ob + .2, zC), p3(a, oa + .2, zC), null, bla); }
  tira(455, 491, -(HW - 2.2) - .06, -(HW - 2.2) + .06, zC, ama); for (let s = 455; s <= 491; s += 6) tira(s - .06, s + .06, -HW + .15, -(HW - 2.2), zC, ama);
  /* 3. las tachas del carril norte, bolardos amarillos en las esquinas y el semáforo de la calle 9 */
  for (let s = S0 + 8; s < S1 - 6; s += 2.6) { if (CC.some(c => Math.abs(c - s) < 5.5) || (s > 542 && s < 550) || (s > 254 && s < 278)) continue; const F = marcoEje(s, HW - 2.3), z = gt(F.a[0], F.a[1]) + ZC; caja(BL, F, -.2, .2, -.08, .08, z, z + .06, [.8, .64, .2]); }
  for (const c of CC.slice(1, 5)) for (const ds of [-(BOCA + 1), -(BOCA + 2.4), BOCA + 1, BOCA + 2.4]) { const p = p3(c + ds, HW + .45, ZA); tubo(BL, p[0], p[1], p[2] - .1, p[2] + .8, .075, .075, ama, 7); }
  { const F = marcoEje(CC[0] + BOCA + .9, -(HW + .55)), z = gt(F.a[0], F.a[1]) + ZA; tubo(BL, F.a[0], F.a[1], z - .2, z + 3.2, .06, .06, [.2, .2, .22], 7); caja(BL, F, -.15, .15, -.16, .16, z + 2.35, z + 3.3, [.07, .07, .08]);
    for (const [zz, c] of [[3.02, [.85, .12, .1]], [2.74, [.9, .7, .1]], [2.46, [.15, .75, .3]]]) caja(BL, F, .15, .18, -.09, .09, z + zz, z + zz + .19, c); }
  /* 4. el colegio: el mapa lo trae entero, con tres alas hasta la calle; las alas llevan su fachada (tabla) y aquí van los hastiales,
     los techos a dos aguas de las dos alas largas y la tapia que las une */
  { const A = rgb('#e9dca6'), te = [.5, .47, .42];
    for (const [sa, fondo] of [[548, 20.5], [600, 31.5]]) { const l = L.find(l => l.sd > 0 && l.s0 < sa && l.s1 > sa); if (!l) continue; const F = l.F, w = F.l, zt = W.bZ1[l.b] - .02, hc = 1.5;
      BL.tri(enF(F, 0, .1, zt), enF(F, w, .1, zt), enF(F, w / 2, .1, zt + hc), null, A);
      BL.quad(enF(F, -.3, .45, zt - .1), enF(F, w / 2, .45, zt + hc + .05), enF(F, w / 2, -fondo, zt + hc + .05), enF(F, -.3, -fondo, zt - .1), null, te); BL.quad(enF(F, w / 2, .45, zt + hc + .05), enF(F, w + .3, .45, zt - .1), enF(F, w + .3, -fondo, zt - .1), enF(F, w / 2, -fondo, zt + hc + .05), null, te); }
    muro(1, 541.9, 543.05, 3.1, pCol({ gates: [[.1, .95, '#6a4a3a']] }), .25, A); muro(1, 554.7, 566.6, 3.1, pCol({ gates: [[9.2, 2.3, '#ecece8']], scr: [2, 3] }), .25, A); muro(1, 578.9, 594.9, 3.1, pCol({ signs: [1.2, 7.4], scr: [10, 3] }), .25, A); }
  /* 5. muros y portones sueltos entre lotes */
  edif(1, 185.2, 190.05, 9.4, { n: 3, w: '#7a2e34', zo: '#4a1c20', g: 'pc', sh: '#b9bcc0', dc: K.ne, u: 'vv', vf: '#e8e0d0', rj: K.ne }, 7.4); muro(-1, 488.7, 492.9, 4.6, pPorton(K.bl, '#2448a8'), .25, rgb(K.bl));
  muro(1, 343.8, 352.4, 2.7, pGraf, .25, [.25, .5, .78]); muro(1, 371.3, 374.3, 3.1, pZinc, .2, [.8, .68, .2]); muro(1, 397.3, 402.9, 3.6, pNegra, .15, [.1, .1, .11]); muro(-1, 388.3, 392.8, 3.2, pCrema, .25, [.84, .8, .72]);
  /* 6. la cerca del jardín infantil (muro bajo, malla, columnas azules y portón de barrotes) y la reja del parqueadero de la calle 4 */
  { const s0 = 484.7, s1 = 507.3, azul = [.13, .2, .42], gv = [.6, .63, .57], sal = [.88, .6, .5], n = 7;
    for (let k = 0; k <= n; k++) { const s = lerp(s0, s1, k / n), F = marcoEje(s, Fd(1, s) - .1), z = gt(F.a[0], F.a[1]) + ZA - .05; caja(BL, F, -.17, .17, -.17, .17, z, z + 2.6, azul); if (k === n) break;
      const dl = (s1 - s0) / n;
      if (s > 489 && s < 493) { for (let u = .25; u < dl - .2; u += .15) caja(BL, F, u, u + .04, -.02, .02, z + .1, z + 2.3, sal); for (const zz of [.1, 1.2, 2.26]) caja(BL, F, .17, dl - .17, -.025, .025, z + zz, z + zz + .06, sal); }
      else { caja(BL, F, .17, dl - .17, -.09, .09, z - .3, z + 1.05, gv); const a = enF(F, .17, 0, z + 1.05), b = enF(F, dl - .17, 0, z + 1.05); BM.quad(a, b, [b[0], b[1], z + 2.4], [a[0], a[1], z + 2.4], [0, 0, dl / .32, 0, dl / .32, 4.1, 0, 4.1]); caja(BL, F, .17, dl - .17, -.03, .03, z + 2.36, z + 2.42, azul); } } }
  { const s0 = 592.4, dl = 5.2, ne = [.08, .08, .09], F = marcoEje(s0, -(Fd(-1, 595) - .1)), z = gt(F.a[0], F.a[1]) + ZA - .05;
    for (let u = 0; u <= dl + .01; u += .16) caja(BL, F, u - .018, u + .018, -.018, .018, z + .05, z + 2.4, ne); for (const zz of [.05, 1.2, 2.36]) caja(BL, F, 0, dl, -.025, .025, z + zz, z + zz + .06, ne); for (const u of [0, dl / 2, dl]) caja(BL, F, u - .05, u + .05, -.05, .05, z, z + 2.5, ne); }
  /* 7. el puente peatonal: losa entre dos vigas rojas, una columna en cada andén y escaleras en Y (hacia el oriente al norte, hacia el occidente al sur) */
  { const q = at(PUENTE), a = pt(PUENTE, 0), zr = gt(a[0], a[1]) + ZC, zt = zr + 5.7, FN = marcoEje(PUENTE, 0), FS = { a, tx: -q[2], ty: -q[3], nx: q[3], ny: -q[2] }, rojo = [.6, .2, .17], verde = [.13, .25, .2], oX = HW + 3.3, o0 = HW + .5, o1 = o0 + 1.3, o2 = o1 + .1, o3 = o2 + 1.3;
    caja(BL, FN, -1.15, 1.15, -oX, oX, zt - .28, zt, con);
    const viga = (u, oa, ob) => { caja(BL, FN, u, u + .25, oa, ob, zt - .8, zt + .25, rojo); caja(BL, FN, u + .08, u + .17, oa, ob, zt + .98, zt + 1.04, verde); for (let o = oa + .1; o < ob; o += 1.1) caja(BL, FN, u + .1, u + .15, o, o + .05, zt + .25, zt + 1, verde); };
    viga(1.05, -oX, o0); viga(1.05, o1, oX); viga(-1.3, -oX, -o1); viga(-1.3, -o0, oX); for (const o of [-oX, oX - .2]) caja(BL, FN, -1.3, 1.3, o, o + .2, zt - .8, zt + 1.04, rojo);
    for (const sd of [1, -1]) { const c = enF(FN, 0, sd * (HW + .9), 0); tubo(BL, c[0], c[1], gt(c[0], c[1]) + ZA - .3, zt - .7, .4, .4, con, 12); caja(BL, FN, -.9, .9, sd * (HW + .9) - .6, sd * (HW + .9) + .6, zt - .7, zt - .28, con); }
    for (const F of [FN, FS]) {
      const zs = (u, o) => { const p = enF(F, u, o, 0); return gt(p[0], p[1]) + ZA; }, uA = 1.2, uB = 6.8, uC = 8.4, zm = zs(7.6, o1) + 2.85;
      const tramo = (ua, ub, za, zb, oa, ob) => { const n = Math.max(3, Math.round((za - zb) / .175)), du = (ub - ua) / n, dz = (zb - za) / n;
        for (let k = 0; k < n; k++) { const u = ua + du * k, z = za + dz * (k + 1); caja(BL, F, Math.min(u, u + du), Math.max(u, u + du), oa, ob, z - .24, z, con); }
        for (const o of [oa + .03, ob - .03]) { cinta(enF(F, ua, o, za + .95), enF(F, ub, o, zb + .95), .06, verde); cinta(enF(F, ua, o, za + .48), enF(F, ub, o, zb + .48), .04, verde); for (let k = 0; k <= n; k += 4) { const u = ua + du * k, z = za + dz * k; caja(BL, F, u - .025, u + .025, o - .025, o + .025, z - .1, z + .98, verde); } } };
      tramo(uA, uB, zt, zm, o0, o1); caja(BL, F, uB, uC, o0, o3, zm - .24, zm, con); tramo(uC, uC + 5.6, zm, zs(uC + 5.6, o1), o0, o1); tramo(uB, uB - 5.6, zm, zs(uB - 5.6, o3), o2, o3);
      { const c = enF(F, (uB + uC) / 2, (o0 + o3) / 2, 0); tubo(BL, c[0], c[1], gt(c[0], c[1]) + ZA - .3, zm - .24, .22, .22, con, 9); }
      for (const [ua, ub, o] of [[uB, uC, o3 - .03], [uB + .1, uC, o0 + .03]]) { cinta(enF(F, ua, o, zm + .95), enF(F, ub, o, zm + .95), .06, verde); cinta(enF(F, ua, o, zm + .48), enF(F, ub, o, zm + .48), .04, verde); }
      cinta(enF(F, uC, o1, zm + .95), enF(F, uC, o3, zm + .95), .06, verde); cinta(enF(F, uB, o0, zm + .95), enF(F, uB, o0 + .01, zm + .95), .06, verde);
    } }
  /* 8. una buseta que baja hacia el Centro por el carril norte y el mástil de radio de la cooperativa de taxis */
  { const s = 300, q = at(s), a = pt(s, 1.9); suelta(BL, { a, tx: -q[2], ty: -q[3], nx: q[3], ny: -q[2] }, gt(a[0], a[1]) + ZC + .02, buseta); }
  { const c = pt(484, -27), z0 = gt(c[0], c[1]), H = 24, col = [.74, .24, .2], P = (k, t) => { const an = k * 2.0944 + .4, r = lerp(.55, .14, t); return [c[0] + Math.cos(an) * r, c[1] + Math.sin(an) * r, z0 + H * t]; };
    for (let k = 0; k < 3; k++) { barra(BL, P(k, 0), P(k, 1), .035, col); for (let j = 1; j <= 11; j++) cinta(P(k, j / 11), P((k + 1) % 3, j / 11), .05, j % 2 ? col : bla); } }
  const me = BT.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }), false, 3); if (me) { me.name = 'pintura'; grp.add(me); C.tri += BT.i.length / 3; }
  C.arboles = ARB.length;
}

const CALLE = calle({
  id: 'carrera-9', rotulo: 'Cra. 9', calles: ['Cl. 9', 'Cl. 8', 'Cl. 7', 'Cl. 6', 'Cl. 5', 'Cl. 4'], eje, largo: 702, HW, anden: 5.8, S0: 138.4, S1: 612.6, cruces: [142, 236, 329, 422, 516, 609], pasa: true,
  tabla: TABLA, esp: ESP, escalones: true, comercio: () => .6, semilla: 9000, sentido: -1, postes: 1, posteCol: [.62, .62, .6], sinPoste: s => s > 561 && s < 586, corte: [PUENTE], farola: 1, hwFarola: HW + .2,
  dens: (bi, sd) => (sd < 0 ? [.5, .45, .5, .3, .35][bi] : [.3, .2, .25, .2, .1][bi]), taxi: bi => (bi === 0 ? .25 : .1), camion: bi => (bi === 2 ? .25 : .1), motos: [4, 5, 4, 4, 0], libre, prep, calcos, carros, piezas,
});
export const C9 = CALLE.C, prepCarrera9 = CALLE.prep, buildCarrera9 = CALLE.build;
