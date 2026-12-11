/* Victoria Centro Comercial (Pereira): la manzana entre las calles 17 y 18, al occidente de la Plaza Cívica Ciudad Victoria.

   Sobre Street View (marzo de 2026 por la calle 17; abril de 2024 por la calle 18) y la foto de satélite:
   · costado de la plaza (calle 17), de sur a norte: la torre de la esquina, gris carbón con franjas blancas, el aviso de Victoria arriba
     y el portón del parqueadero abajo; un jardín vertical; el cuerpo oscuro con murales en el primer piso (la mujer del turbante blanco,
     aves azules, mariposas, flores), ventanales claros en el segundo, el aviso de Victoria entre los dos y, arriba, una galería de vidrio
     en voladizo bajo un alero grande de lamas; otro jardín vertical; y la escalinata que sube al portal blanco de Cine Colombia;
   · costado del jardín (sur): terrazas de losa blanca con baranda roja y locales al fondo, y un panel de rombos de colores;
   · costado de la calle 18: dos pisos altos de mosaico azul en voladizo sobre columnas negras, con el aviso gris de «CASINO»
     y el de Victoria sobre un tablero blanco en el remate;
   · cubierta: paneles solares, el lucernario central a dos aguas y franjas de teja azul traslúcida sobre las galerías;
   · al sur, el parque lineal Egoyá con las letras de «PEREIRA»: eso lo hace egoya.js.
   El mapa lo traía como cinco bloques genéricos de apartamentos. Aquí se ocultan y se levanta todo a mano; las fachadas se pintan
   en tres lienzos (calle 17, calle 18, y jardín con el callejón del norte).
   Los nombres de los locales son los que da el mapa, en letra corriente; murales, vitrinas y carteleras son de adorno. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, M as META, gz, gzDraw } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { mergeStatic } from './merge.js';
import { findBld, tex } from './landmarks.js';
import { rnd, fix, atlas } from './pintadas.js';
import { Buf, drape, beam, box, cyl } from './victoria.js';
import { orthoPatch } from './ortho.js';

export const CCV = { ready: false, hidden: 0, path: null };

/* ───────── medidas ─────────
   Ejes propios del edificio: u corre por el costado sur hacia la calle 17 y v sube hacia el norte; el origen es la esquina suroccidental. */
const O = [2990, 3141], U = [.9932, -.1168], V = [.1168, .9932];
const LU = 68.5, LV = 71, WS = 7.2;                 /* frente sur, fondo, y vuelo de los pisos altos sobre la calle 18 */
const Z1 = 1398.6, FH = 4.65, Z2 = Z1 + FH, Z3 = Z2 + FH, Z4 = Z3 + FH, ZR = Z4 + FH;   /* pisos y cubierta */
const ZT = ZR + 2.4, ZC = ZR + 5, ZB = 1395.5;      /* remate de la torre, del bloque de los cines, y fondo de los cimientos */
const PT = (u, v) => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v];
const LOC = (x, y) => { const dx = x - O[0], dy = y - O[1]; return [dx * U[0] + dy * U[1], dx * V[0] + dy * V[1]]; };
const treeNear = (x, y, r) => { const li = clamp((x / 60) | 0, 0, W.lx - 1), lj = clamp((y / 60) | 0, 0, W.ly - 1); for (let j = Math.max(0, lj - 1); j <= Math.min(W.ly - 1, lj + 1); j++) for (let i = Math.max(0, li - 1); i <= Math.min(W.lx - 1, li + 1); i++) { const P = W.cellPT[j * W.lx + i]; if (P) for (let k = 0; k < P.length; k += 2) if (Math.hypot(P[k] - x, P[k + 1] - y) < r) return true; } return false; };
const forceTree = (x, y, h, sp) => { x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; const ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); (W.forceTree = W.forceTree || new Map()).set(Math.round(x * 2) + '_' + Math.round(y * 2), { sp, h }); };

/* ───────── antes de levantar la ciudad ───────── */
export function prepCentroVictoria() {
  if (!W.cellPT || !W.bHide) return;
  /* los bloques genéricos con que el mapa dibuja el centro comercial */
  let n = 0;
  for (let b = 0; b < W.nb; b++) { if (W.bHide[b]) continue; const q = LOC(W.bCx[b], W.bCy[b]); if (q[0] > -WS - 1 && q[0] < LU + 1 && q[1] > -1 && q[1] < LV + 1) { W.bHide[b] = 1; n++; } }
  CCV.hidden = n; if (!n) return;
  /* la hilera de restaurantes del jardín: quioscos bajos y oscuros */
  for (const [x, y] of [[2990.5, 3128.5], [3006, 3127], [3021.5, 3125.5]]) { const b = findBld(x, y, 6); if (b >= 0 && W.bH[b] < 7) fix(b, 3.6, [46, 46, 49], 2); }
  /* el pabellón de la pérgola blanca, en medio del jardín: el mapa le daba 24 m de alto (la copa de los árboles) y tapaba el centro comercial */
  { const b = findBld(2996, 3114, 8); if (b >= 0 && W.bH[b] > 12) fix(b, 4.2, [228, 226, 218], 0); }
  /* el paseo pintado de colores que corre al pie del costado sur: lo dibuja este módulo */
  W.ways.forEach(P => { if (P.cls !== 5 || P.hw < 2 || CCV.path) return; const m = P.length, a = [P[0], P[1]], b = [P[m - 2], P[m - 1]], near = (p, x, y) => Math.hypot(p[0] - x, p[1] - y) < 8;
    if ((near(a, 2975, 3137) && near(b, 3069, 3126)) || (near(b, 2975, 3137) && near(a, 3069, 3126))) { P.park = 1; const pts = []; for (let q = 0; q < m; q += 2) pts.push([P[q], P[q + 1]]); if (pts[0][0] > pts[pts.length - 1][0]) pts.reverse(); CCV.path = pts; } });
  /* árboles del mapa: fuera los que caen dentro del edificio o en su andén */
  const zona = (x, y) => { const q = LOC(x, y); return q[0] > -WS - 3 && q[0] < LU + 6.6 && q[1] > -9 && q[1] < LV + 3; };
  for (let j = Math.floor(3080 / 60); j <= Math.floor(3230 / 60); j++) for (let i = Math.floor(2960 / 60); i <= Math.floor(3090 / 60); i++) { const ci = j * W.lx + i, T0 = W.cellPT[ci]; if (!T0) continue; const keep = []; for (let k = 0; k < T0.length; k += 2) if (!zona(T0[k], T0[k + 1])) keep.push(T0[k], T0[k + 1]); W.cellPT[ci] = keep; }
  /* palmas del jardín y de la esquina de la calle 17 */
  for (const [u, v, h] of [[45.5, -11.5, 15], [52, -13, 16.5], [58.5, -11.5, 14.5], [LU + 4.5, -11.5, 16], [LU + 5, -18.5, 15]]) { const p = PT(u, v); if (!treeNear(p[0], p[1], 3)) forceTree(p[0], p[1], h, 2); }
  W.noWild = (W.noWild || []).concat([[PT(-WS - 3, -9), PT(LU + 6.6, -9), PT(LU + 6.6, LV + 3), PT(-WS - 3, LV + 3)]]);
  if (META.labels && !META.labels.some(l => l[0] === 'Centro Comercial Victoria')) META.labels.push(['Centro Comercial Victoria', 3028, 3176, 2]);
  CCV.ready = true;
}

/* ───────── fachadas pintadas (en metros: x desde la izquierda del muro, y desde su pie) ───────── */
const CARB = '#2b2c30', BLAN = '#f2f1ec';
const loseta = (d, x, y, w, h, col, sz) => { d.f(x, y, w, h, col); for (let q = sz; q < h; q += sz) d.f(x, y + q, w, .025, 'rgba(0,0,0,.35)'); for (let q = sz; q < w; q += sz) d.f(x + q, y, .025, h, 'rgba(0,0,0,.3)'); d.n(x, y, w, h, 1.2, ['rgba(255,255,255,.035)', 'rgba(0,0,0,.08)'], .3, .7); };
/* el abanico de colores de Victoria */
function abanico(d, cx, cy, s) {
  ['#1d4fa8', '#2b8ad6', '#58b947', '#f4d01f', '#f39a1f', '#e8452c', '#c2287a'].forEach((c, i) => { const a = Math.PI * (.86 - i * .12), L = s * (.62 + .38 * Math.sin(Math.PI * (i + .5) / 7)), dx = Math.cos(a), dy = Math.sin(a), x0 = cx + dx * s * .1, y0 = cy + dy * s * .1, wd = s * .1;
    d.poly([[x0, y0], [x0 + dx * L * .55 - dy * wd, y0 + dy * L * .55 + dx * wd], [x0 + dx * L, y0 + dy * L], [x0 + dx * L * .55 + dy * wd, y0 + dy * L * .55 - dx * wd]], c); });
}
/* el aviso: abanico y nombre; placa = letras blancas sobre placa azul oscura (si no, letras azules sobre lo que haya) */
function rotulo(d, cx, cy, s, placa) {
  abanico(d, cx, cy + s * .22, s);
  if (placa) { d.f(cx - s * 1.28, cy - s * .36, s * 2.56, s * .52, '#f4f4f2'); d.f(cx - s * 1.23, cy - s * .32, s * 2.46, s * .44, '#1c2748'); d.lit(cx - s * .95, cy + s * .25, s * 1.9, s * 1.0, 'rgba(255,255,255,.22)'); }
  d.t('VICTORIA', cx, cy - s * .1, s * .28, placa ? '#ffffff' : '#1c2748', { mw: s * 2.3, wt: '900', lit: placa ? '#ffffff' : null });
}
/* torre de la esquina de la calle 17: franjas blancas, tira de vidrio y, en la cara de la calle, el aviso y el portón del parqueadero */
const pTorre = (z0, este) => function (d, w, h) {
  loseta(d, 0, 0, w, h, CARB, .9); const y1 = Z1 - z0, xv = este ? w - 2.3 : 1.0;
  for (let k = 0; k < 6; k++) { const y = y1 + 4.3 + k * 2.55; d.f(0, y, w, .24, BLAN); d.lit(0, y, w, .24, 'rgba(255,255,255,.22)'); if (k < 5 && k % 2 === (este ? 0 : 1)) d.gl(xv, y + .5, 1.3, 1.7, { c0: '#d5dce0', c1: '#98a4ac', m: .65, tr: [.85], fr: '#eef0ee', lit: 'rgba(255,240,205,.5)' }); }
  if (este) { rotulo(d, w * .42, h - 2.1, 1.75, true);
    d.f(1.6, 0, 6.6, y1 + 3.6, '#101012'); d.g(1.8, 0, 6.2, y1 + 3.0, '#0a0a0c', '#26272b'); d.lit(1.8, y1 + .2, 6.2, 2.4, 'rgba(255,225,170,.35)'); d.f(1.6, y1 + 3.0, 6.6, .6, '#17181b');
    let x = 2.8; for (const [s, c] of [['ENTRADA', '#3fae4f'], ['PARQUEADERO', '#f2f1ec'], ['SALIDA', '#e8452c']]) { d.t(s, x, y1 + 3.3, .2, c, { mw: 1.9, wt: '700', lit: c }); x += 2.1; } }
  else d.f(.4, 0, w - .8, y1 + .2, '#1a1b1e');
};
/* zócalo de loseta negra bajo los jardines verticales */
function pLoseta(d, w, h) { loseta(d, 0, 0, w, h, '#1c1d20', .6); d.g(0, 0, w, .9, 'rgba(0,0,0,0)', 'rgba(0,0,0,.35)'); }
/* el retiro blanco entre el jardín vertical y el cuerpo de los murales */
const pRetiro = z0 => function (d, w, h) { d.f(0, 0, w, h, '#eeede8'); d.f(0, 0, w, Z1 - z0 + 4.2, CARB); for (const z of [Z2, Z3, Z4]) d.gl(.25, z - z0 + .9, w - .5, 2.5, { c0: '#93a9b8', c1: '#3a4a56', m: .8, tr: [1.25], lit: 'rgba(255,236,190,.55)' }); d.g(0, 0, w, h, 'rgba(0,0,0,0)', 'rgba(0,0,0,.12)'); };
/* cuerpo de la calle 17: murales abajo, ventanales claros arriba y el aviso entre los dos */
const pMural = (z0, ga, gb) => function (d, w, h) {
  const R = d.R, yg = x => lerp(ga, gb, x / w) - z0, yT = Z2 - z0 + .15, bw = w / 4, HO = ['#1fa39a', '#7a3fb0', '#c2338a', '#2f6fd0', '#3aa35a', '#5b2a8a', '#17807a'];
  const hoja = (cx, cy, len, wid, ang, col) => { const dx = Math.cos(ang), dy = Math.sin(ang), P = [], T = [0, .2, .45, .75, 1], e = t => wid * Math.pow(Math.sin(Math.PI * t), .8);
    for (const t of T) P.push([cx + dx * (t - .5) * len - dy * e(t), cy + dy * (t - .5) * len + dx * e(t)]); for (const t of [.75, .45, .2]) P.push([cx + dx * (t - .5) * len + dy * e(t), cy + dy * (t - .5) * len - dx * e(t)]); d.poly(P, col); };
  const flor = (cx, cy, r) => { for (let q = 0; q < 7; q++) hoja(cx + Math.cos(q * .9) * r * .55, cy + Math.sin(q * .9) * r * .55, r * .95, r * .2, q * .9, '#f4f1e6'); d.el(cx, cy, r * .2, r * .2, '#f2c230'); };
  const ave = (cx, cy, s, c1, c2) => { hoja(cx, cy, s * 1.2, s * .28, .25, c1); hoja(cx - s * .55, cy - s * .15, s * .9, s * .12, -.5, c1); hoja(cx - s * .05, cy + s * .22, s * .85, s * .2, 1.0, c2); d.el(cx + s * .6, cy + s * .2, s * .2, s * .19, c1); d.poly([[cx + s * .78, cy + s * .22], [cx + s * 1.05, cy + s * .16], [cx + s * .78, cy + s * .12]], '#f2c230'); d.el(cx + s * .64, cy + s * .24, s * .04, s * .04, '#101014'); };
  const mari = (cx, cy, s, c) => { for (const [a, l] of [[.6, 1], [2.54, 1], [-.5, .7], [3.64, .7]]) hoja(cx + Math.cos(a) * s * .42 * l, cy + Math.sin(a) * s * .42 * l, s * .9 * l, s * .26 * l, a, c); d.f(cx - s * .04, cy - s * .3, s * .08, s * .6, '#101014'); };
  const cara = (cx, cy, s, turb) => { d.poly([[cx - s * 1.1, cy - s * 1.6], [cx - s * .5, cy - s * .75], [cx + s * .5, cy - s * .75], [cx + s * 1.1, cy - s * 1.6]], turb ? '#e9e4d6' : '#1f7f93'); d.f(cx - s * .17, cy - s * .85, s * .34, s * .45, turb ? '#9a6a4a' : '#c08e6c');
    if (!turb) d.el(cx, cy + s * .08, s * .72, s * .92, '#17100e'); d.el(cx, cy, s * .46, s * .6, turb ? '#a87454' : '#cf9c78');
    if (turb) { d.el(cx, cy + s * .62, s * .66, s * .42, '#f1eee4'); d.el(cx + s * .12, cy + s * 1.0, s * .42, s * .3, '#e6e2d6'); d.f(cx - s * .46, cy + s * .36, s * .92, s * .1, '#d8d3c4'); } else { d.el(cx - s * .5, cy + s * .2, s * .26, s * .6, '#17100e'); d.el(cx + s * .5, cy + s * .2, s * .26, s * .6, '#17100e'); }
    for (const q of [-1, 1]) { d.el(cx + q * s * .17, cy + s * .08, s * .075, s * .035, '#1a1210'); d.f(cx + q * s * .17 - s * .1, cy + s * .16, s * .2, s * .03, '#2a1c16'); } d.el(cx, cy - s * .27, s * .12, s * .045, '#b23a3a'); d.f(cx - s * .02, cy - s * .12, s * .04, s * .16, 'rgba(60,30,20,.35)'); };
  d.f(0, 0, w, h, CARB); d.g(0, 0, w, yT, '#1d1638', '#0c0c14');
  d.clip(0, 0, w, yT, () => { const yb = yg(w / 2), hm = yT - yb;
    for (let k = 0; k < 80; k++) hoja(R() * w, yg(0) + R() * (yT - yg(0)), .9 + R() * 1.5, .16 + R() * .22, R() * 6.28, HO[(R() * HO.length) | 0]);
    flor(bw * .3, yb + hm * .55, .75); flor(bw * .72, yb + hm * .3, .55); mari(bw * .55, yb + hm * .72, .7, '#3f8fe6'); mari(bw * .86, yb + hm * .62, .5, '#56b0f0');
    cara(bw * 1.42, yb + hm * .52, 1.05, true); ave(bw * 1.12, yb + hm * .7, .8, '#2f6fd0', '#7fc0f0');
    ave(bw * 2.25, yb + hm * .45, .9, '#2456c0', '#58a8f0'); ave(bw * 2.7, yb + hm * .68, .6, '#1fa3c0', '#9ad8f0'); flor(bw * 2.55, yb + hm * .25, .45);
    cara(bw * 3.35, yb + hm * .5, 1.0, false); flor(bw * 3.75, yb + hm * .62, .5); flor(bw * 3.02, yb + hm * .3, .42); mari(bw * 3.7, yb + hm * .25, .55, '#3f8fe6'); ave(bw * 3.85, yb + hm * .8, .45, '#b8742a', '#e8c890'); });
  d.poly([[0, 0], [w, 0], [w, yg(w)], [0, yg(0)]], '#232428');
  d.f(0, yT, w, .55, '#222327'); const yW = Z2 - z0 + 1.0, hW = h - .55 - yW;
  for (let k = 0; k < 4; k++) d.gl(k * bw + .75, yW, bw - 1.5, hW, { c0: '#e3e8ea', c1: '#aeb9bf', m: .78, tr: [hW * .55], fr: '#f4f4f2', mw: .06, lit: 'rgba(255,240,205,.6)' });
  d.f(0, h - .55, w, .55, '#1f2023'); rotulo(d, bw * 1.5, yT + .5, 1.3, true); d.g(0, 0, w, h, 'rgba(0,0,0,0)', 'rgba(0,0,0,.1)');
};
/* la galería de vidrio en voladizo */
function pGaleria(d, w, h) {
  d.g(0, 0, w, h, '#a9c0cf', '#33454f'); d.clip(0, 0, w, h, () => { for (let x = -h; x < w; x += 2.3) d.poly([[x, 0], [x + .7, 0], [x + .7 + h * .55, h], [x + h * .55, h]], 'rgba(255,255,255,.08)'); });
  for (let k = 0; k <= 30; k++) d.f(k * w / 30 - .035, 0, .07, h, '#1e2226'); d.f(0, 0, w, .1, '#1e2226'); d.f(0, h - .12, w, .12, '#1e2226'); d.f(0, h * .62, w, .05, '#2a2f34'); d.lit(0, .1, w, h * .6, 'rgba(255,232,185,.3)');
}
/* fondo del portal de Cine Colombia, en lo alto de la escalinata */
function pEntrada(d, w, h) {
  d.f(0, 0, w, h, '#efeee9'); d.g(0, h - 2.2, w, 2.2, 'rgba(0,0,0,.28)', 'rgba(0,0,0,0)');
  d.gl(.3, .1, w - .6, 2.75, { c0: '#52606a', c1: '#1a2025', m: 1.5, lit: 'rgba(255,226,170,.85)' }); d.f(.3, 2.9, w - .6, .75, '#c3262a'); d.t('DROGUERÍA', w * .3, 3.27, .34, '#ffffff', { mw: w * .5, wt: '900', lit: '#ffd9d0' }); d.t('Alemana', w * .72, 3.27, .34, '#ffe9a0', { mw: w * .34, wt: '700', it: true, lit: '#ffe9a0' });
  d.f(0, 4.3, w, .12, '#d9d7d0'); d.gl(.6, 5.3, w - 1.2, 1.1, { c0: '#3d4850', c1: '#1c2228', m: 1.2 }); d.f(0, 7.2, w, .1, '#d9d7d0');
  for (let x = 1.2; x < w; x += 2.2) { d.el(x, h - .5, .12, .12, '#fff6d8'); d.lit(x - .3, h - .8, .6, .6, 'rgba(255,240,200,.9)'); }
}
/* el muro blanco de Cine Colombia: remate oscuro en diagonal, anagrama de las dos ces y cartelera */
const pCine = () => function (d, w, h) {
  d.f(0, 0, w, h, '#f1f0eb'); d.g(0, 0, w, h, 'rgba(0,0,0,0)', 'rgba(0,0,0,.08)');
  d.poly([[0, h], [w, h], [w, h - 1.5], [0, h - 3.6]], '#2a2c33'); d.poly([[0, h - 4.1], [w, h - 2.0], [w, h - 2.5], [0, h - 4.6]], '#2a2c33');
  const cy = h - 6.9, r = .95, CX = [w / 2 - .62, w / 2 + .62]; for (const cx of CX) d.el(cx, cy, r, r * .82, '#2a4fa8'); for (const cx of CX) d.el(cx, cy, r * .6, r * .48, '#f1f0eb'); d.f(CX[1] + r * .5, cy - r * .2, r * .6, r * .4, '#f1f0eb'); d.f(CX[0] + r * .5, cy - r * .12, r * .3, r * .24, '#f1f0eb');
  d.t('CINE COLOMBIA', w / 2, cy - 1.3, .36, '#2a4fa8', { mw: w - 1.2, wt: '900' });
  const px = w / 2 - 1.5, py = h - 13; d.f(px, py, 3.0, 4.0, '#16264f'); d.g(px + .15, py + .15, 2.7, 3.7, '#23408a', '#0e1838'); d.f(px + .55, py + 1.0, 1.9, 1.15, '#bfe0ff'); d.lit(px, py, 3.0, 4.0, 'rgba(190,215,255,.8)');
  d.t('ESTRENOS', w / 2, py + 3.2, .3, '#ffffff', { mw: 2.5, wt: '900', lit: '#ffffff' }); d.t('EN CARTELERA', w / 2, py + .5, .18, '#ffd23a', { mw: 2.5, wt: '700', lit: '#ffd23a' });
};
/* costado del jardín: el fondo de las terrazas, con un local por vano en cada piso */
const pSur = z0 => function (d, w, h) {
  d.f(0, 0, w, h, '#1b1c1f');
  const NOM = [['CREPES & WAFFLES', '#6a3a1e', '#f4ecd8'], ['BON MARCHÉ', '#f2efe6', '#3a2a22'], ['DELIGHT', '#c8322a', '#ffffff'], ['PEPE GANGA', '#f2c230', '#c8322a'], ['BANCOLOMBIA', '#f2f1ec', '#1c1c1e'], ['PIZZA DI GARDA', '#2f8a4a', '#ffffff'], ['DUNKIN’', '#f2f1ec', '#e8581c'], ['TWO LIFE', '#16161a', '#f2f1ec'], ['CASA DE BELLEZA', '#c2338a', '#ffffff'], ['PUNTO DIGITAL', '#1f5fc0', '#ffffff'], ['BOSI', '#16161a', '#e8d8b0'], ['THE KING PETS', '#f08a24', '#16161a']];
  let q = 0; const bay = 8.9;
  [Z1, Z2, Z3, Z4].forEach((z, lv) => { const y = z - z0; d.g(0, y, w, FH - .4, '#131417', '#25262a');
    for (let x = 1.1; x < w - 2; x += bay) { if (lv < 2 && x > 45) continue;   /* ese vano, en los dos primeros pisos, es del panel de rombos */
      const bw = Math.min(bay, w - x) - .6, n = NOM[q++ % NOM.length];
      if (lv === 0 && x > 26 && x < 46) { d.f(x, y + .15, bw, 3.4, '#1f5fc0'); d.n(x, y + .15, bw, 3.4, 5, ['#2a72d8', '#1a52ac'], .15, .4); d.gl(x + 1, y + .2, bw - 2, 2.5, { c0: '#42525e', c1: '#141a1e', m: 1.3, lit: 'rgba(255,226,170,.8)' }); }
      else d.gl(x, y + .15, bw, 2.75, { c0: '#42525e', c1: '#141a1e', m: 1.6, tr: [2.1], fr: '#d8d8d4', lit: 'rgba(255,226,170,.8)' });
      d.f(x, y + 3.0, bw, .62, n[1]); d.t(n[0], x + bw / 2, y + 3.31, .3, n[2], { mw: bw - .6, wt: '900', lit: n[2] }); d.lit(x, y + 3.0, bw, .62, 'rgba(255,255,255,.45)'); } });
  { const xa = 46.6, ya = Z1 - z0 + .15, ww = 6.3, hh = 8.3, C = ['#f2f1ec', '#d8403a', '#f2c230', '#2f6fd0', '#f2f1ec'];   /* panel de rombos */
    d.f(xa - .12, ya - .12, ww + .24, hh + .24, '#1b1c1f'); d.f(xa, ya, ww, hh, '#f2f1ec');
    d.clip(xa, ya, ww, hh, () => { for (let j = -1; j < 20; j++) for (let i = -1; i < 8; i++) { const od = ((j % 2) + 2) % 2, cx = xa + i * .9 + (od ? .45 : 0), cy = ya + j * .475; d.poly([[cx, cy - .475], [cx + .45, cy], [cx, cy + .475], [cx - .45, cy]], C[(d.R() * 5) | 0]); } }); }
  d.g(0, 0, w, h, 'rgba(0,0,0,0)', 'rgba(0,0,0,.12)'); d.f(0, 0, w, Z1 - z0, '#77756f');
};
/* torre de loseta de la esquina de la calle 18: por la calle, la salida del parqueadero; por el jardín, un local */
const pTorreSO = (z0, oeste) => function (d, w, h) {
  loseta(d, 0, 0, w, h, '#26272b', .6); const y1 = Z1 - z0;
  if (oeste) { d.f(1.2, 0, 5.2, y1 + 2.4, '#0e0e10'); d.g(1.4, 0, 4.8, y1 + 2.2, '#0a0a0c', '#232428'); d.f(1.2, y1 + 2.4, 5.2, .5, '#1f5fc0'); d.t('CALLE 18 · SALIDA', 3.8, y1 + 2.65, .2, '#ffffff', { mw: 4.6, wt: '700', lit: '#cfe0ff' });
    d.f(w - 2.6, y1 + 1.2, 2.0, 1.4, '#101018'); d.g(w - 2.5, y1 + 1.3, 1.8, 1.2, '#5a2a8a', '#16102a'); d.el(w - 1.6, y1 + 1.9, .35, .35, '#e8c040'); d.lit(w - 2.6, y1 + 1.2, 2.0, 1.4, 'rgba(255,220,255,.8)'); d.f(w * .5 - .12, y1 + 6, .24, 7, '#141416'); }
  else { for (const z of [Z2, Z3, Z4]) d.f(0, z - z0 - .2, w, .2, BLAN); d.f(w - 4.2, y1, 3.4, 2.8, '#7a1f1c'); d.gl(w - 4.0, y1 + .1, 3.0, 2.3, { c0: '#4a5a66', c1: '#161c20', m: 1.0, lit: 'rgba(255,226,170,.8)' }); }
};
/* calle 18: los dos pisos altos de mosaico azul, con el aviso del casino */
function pOeste(d, w, h) {
  const R = d.R; d.f(0, 0, w, h, '#2f7bd2'); d.n(0, 0, w, h, 26, ['#3f93e6', '#2468c0', '#5aa8ee', '#1f5db0', '#4a9cf0'], .12, .3);
  for (let k = 0; k < 26; k++) d.el(R() * w, R() * h, 1.5 + R() * 3, .8 + R() * 1.4, R() < .5 ? 'rgba(255,255,255,.07)' : 'rgba(10,40,110,.1)');
  for (let x = 0; x < w - 1; x += 9) { d.gl(x + 1.3, .9, 6.4, 1.8, { c0: '#6f8ca4', c1: '#22303c', m: 1.05, fr: '#eef0f0', lit: 'rgba(255,236,190,.5)' }); if (x < 18 || x > 35) d.gl(x + 1.3, 5.6, 6.4, 1.7, { c0: '#6f8ca4', c1: '#22303c', m: 1.05, fr: '#eef0f0', lit: 'rgba(255,236,190,.5)' }); }
  d.f(0, 4.0, w, .14, 'rgba(255,255,255,.55)'); d.f(0, h - .25, w, .25, '#e9e8e3');
  d.f(19.5, 4.5, 15, 3.0, '#55585e'); d.f(19.5, 4.3, 15, .12, '#c9ccd0'); d.t('CASINO', 27, 6.0, 1.25, '#f4f4f2', { mw: 12, wt: '900', it: true, lit: '#ffffff' });
}
function pLogoBlanco(d, w, h) { d.f(0, 0, w, h, '#f3f2ee'); rotulo(d, w / 2, .75, 1.25, false); d.lit(0, 0, w, h, 'rgba(255,255,255,.5)'); }
/* calle 18, bajo el voladizo: locales del primer piso (que sigue la pendiente de la calle) y del segundo */
const pOesteBajo = (z0, ga, gb) => function (d, w, h) {
  const yg = x => lerp(ga, gb, x / w) - z0 + .6, y2 = Z2 - z0, S1 = [['YOYO', '#16161a', '#ffffff'], ['GIROS', '#f2c230', '#16161a'], ['MODA', '#c2338a', '#ffffff'], ['CALZATODO', '#c8322a', '#ffffff'], ['ÓPTICA', '#1f5fc0', '#ffffff'], ['CELULARES', '#2f8a4a', '#ffffff']];
  d.f(0, 0, w, h, '#ecebe6');
  for (let k = 0; k < 6; k++) { const x = k * 9, yf = yg(x + 4.5), n = S1[k], hv = Math.min(2.9, y2 - 1.3 - yf);
    if (hv > 1.6) { d.gl(x + .9, yf, 7.2, hv, { c0: '#4a5a66', c1: '#161c20', m: 1.45, lit: 'rgba(255,226,170,.85)' }); d.f(x + .9, yf + hv, 7.2, .6, n[1]); d.t(n[0], x + 4.5, yf + hv + .3, .3, n[2], { mw: 6, wt: '900', lit: n[2] }); }
    d.gl(x + .9, y2 + .1, 7.2, 2.7, { c0: '#52626e', c1: '#1a2025', m: 1.45, lit: 'rgba(255,226,170,.7)' }); d.f(x + .9, y2 + 2.9, 7.2, .5, k % 2 ? '#1f5fc0' : '#f2f1ec'); }
  d.f(0, y2 - .4, w, .4, '#232428'); d.poly([[0, 0], [w, 0], [w, yg(w)], [0, yg(0)]], '#8d8b85'); d.g(0, 0, w, h, 'rgba(0,0,0,.25)', 'rgba(0,0,0,.05)');
};
function pLiso(d, w, h) { loseta(d, 0, 0, w, h, CARB, .9); for (const y of [6, 10.5, 15]) if (y < h - 2) d.gl(1.2, y, w - 2.4, 1.3, { c0: '#5d7387', c1: '#222c36', m: 1.1 }); }
/* callejón del norte: la franja de colores sobre los locales del pasaje y dos filas de ventanas */
const pNorte = (z0, ga, gb) => function (d, w, h) {
  const R = d.R, yg = x => lerp(ga, gb, x / w) - z0, yb = Z3 - z0 - 1.9, C = ['#e8734a', '#2b4fa8', '#6a4fa0', '#f2f1ec', '#b7a6d8', '#f0a080']; loseta(d, 0, 0, w, h, CARB, .9);
  d.f(0, yb, w, 1.9, '#3a3558'); for (let k = 0; k < 90; k++) d.f(R() * w, yb + ((R() * 6) | 0) * .32, 3 + R() * 9, .3, C[(R() * 6) | 0]);
  for (let x = 1, k = 0; x < w - 6; x += 8.6, k++) { const yf = yg(x + 4) + .1; if (yb - yf > 3.2) { d.gl(x, yf, 7.4, 2.7, { c0: '#4a5a66', c1: '#161c20', m: 1.5, lit: 'rgba(255,226,170,.8)' }); d.f(x, yf + 2.75, 7.4, .5, ['#c3262a', '#f2f1ec', '#2f8a4a', '#1f5fc0'][k % 4]); } }
  for (const z of [Z3 + 1, Z4 + 1]) for (let x = 2; x < w - 5; x += 8.6) d.gl(x, z - z0, 6.4, 1.9, { c0: '#6f8ca4', c1: '#22303c', m: 1.05, fr: '#d8d8d4', lit: 'rgba(255,236,190,.45)' });
  d.poly([[0, 0], [w, 0], [w, yg(w)], [0, yg(0)]], '#232428');
};

/* ───────── texturas ───────── */
function textures() {
  const R = rnd(4711), rep = (t, a, b) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; if (a) t.repeat.set(a, b || a); return t; };
  /* jardín vertical */
  const verde = rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#3c6422'; c.fillRect(0, 0, w, h); const cols = ['#4f7f2a', '#35591c', '#6a9a36', '#2c4a18', '#7aa844', '#557f22', '#8fb04a'];
    for (let k = 0; k < 2600; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; const s = 2 + R() * 6; c.beginPath(); c.ellipse(R() * w, R() * h, s, s * (.35 + R() * .4), R() * 3.14, 0, 6.2832); c.fill(); }
    for (let k = 0; k < 40; k++) { c.fillStyle = 'rgba(20,40,10,.25)'; c.beginPath(); c.ellipse(R() * w, R() * h, 14 + R() * 22, 8 + R() * 12, 0, 0, 6.2832); c.fill(); } }), 4, 5);
  /* mosaico azul de la calle 18 */
  const azul = rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#2f7bd2'; c.fillRect(0, 0, w, h); const cols = ['#3f93e6', '#2468c0', '#5aa8ee', '#1f5db0', '#4a9cf0', '#2a72cc'];
    for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { c.fillStyle = cols[(R() * cols.length) | 0]; c.globalAlpha = .35 + R() * .5; c.fillRect(x, y, 3.4, 3.4); } c.globalAlpha = 1;
    for (let k = 0; k < 14; k++) { c.fillStyle = R() < .5 ? 'rgba(255,255,255,.1)' : 'rgba(10,40,110,.14)'; c.beginPath(); c.ellipse(R() * w, R() * h, 30 + R() * 50, 18 + R() * 30, 0, 0, 6.2832); c.fill(); } }), 6, 3);
  /* alero por debajo: blanco con lamas */
  const alero = rep(tex(64, 64, (c, w, h) => { c.fillStyle = '#eceae4'; c.fillRect(0, 0, w, h); c.fillStyle = '#8a8880'; c.fillRect(0, 0, 5, h); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(5, 0, 4, h); for (let y = 8; y < h; y += 16) { c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(0, y, w, 2); } }));
  /* teja traslúcida azul */
  const azulT = rep(tex(64, 64, (c, w, h) => { c.fillStyle = '#2a63c8'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(x, 0, 3, h); c.fillStyle = 'rgba(0,0,40,.18)'; c.fillRect(x + 5, 0, 2, h); } }));
  /* paneles solares del lucernario */
  const solar = rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#14213b'; c.fillRect(0, 0, w, h); c.fillStyle = '#3e5684'; for (let x = 0; x < w; x += 32) c.fillRect(x, 0, 2, h); for (let y = 0; y < h; y += 64) c.fillRect(0, y, w, 2); c.fillStyle = 'rgba(120,150,210,.16)'; for (let x = 8; x < w; x += 8) c.fillRect(x, 0, 1, h); for (let y = 8; y < h; y += 8) c.fillRect(0, y, w, 1); }));
  /* andén de losetas grises */
  const piso = rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#a9a69f'; c.fillRect(0, 0, w, h); for (let k = 0; k < 2200; k++) { c.fillStyle = R() < .5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.07)'; c.fillRect(R() * w, R() * h, 2 + R() * 3, 2 + R() * 3); } c.fillStyle = 'rgba(0,0,0,.22)'; for (let q = 0; q < w; q += 32) { c.fillRect(q, 0, 1.5, h); c.fillRect(0, q, w, 1.5); } }));
  /* paseo pintado: franjas onduladas de colores */
  const camino = rep(tex(512, 128, (c, w, h) => { c.fillStyle = '#9a9892'; c.fillRect(0, 0, w, h); c.lineCap = 'round';
    [['#2f6fd0', 26, 30, 1, 0], ['#d8403a', 58, 22, 2, 1.3], ['#58b848', 86, 18, 1, 2.6], ['#f0c830', 108, 14, 2, .7]].forEach(([col, y0, lw, k, ph]) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (let x = -8; x <= w + 8; x += 8) { const y = y0 + 10 * Math.sin(x / w * 6.2832 * k + ph); if (x === -8) c.moveTo(x, y); else c.lineTo(x, y); } c.stroke(); }); }));
  /* cubierta: grava gris, lucernarios en tiras, campos de paneles solares y equipos */
  const techo = tex(1024, 1024, (c, w, h) => { const X = u => u / LU * w, Y = v => (1 - v / LV) * h, rect = (u0, v0, u1, v1, col) => { c.fillStyle = col; c.fillRect(X(u0), Y(v1), X(u1) - X(u0), Y(v0) - Y(v1)); };
    c.fillStyle = '#8f918e'; c.fillRect(0, 0, w, h); for (let k = 0; k < 9000; k++) { c.fillStyle = R() < .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)'; c.fillRect(R() * w, R() * h, 2 + R() * 5, 2 + R() * 5); }
    for (let v = 6; v < LV; v += 6) rect(0, v, LU, v + .08, 'rgba(0,0,0,.18)');
    rect(1, 1.5, 23, 22, '#a7a9a5'); for (let u = 3; u < 22; u += 3.2) rect(u, 3, u + .9, 20.5, '#5c6670');
    const arr = (u0, v0, u1, v1) => { rect(u0, v0, u1, v1, '#15223d'); for (let u = u0; u < u1; u += 1.05) rect(u, v0, u + .06, v1, '#3e5684'); for (let v = v0; v < v1; v += 1.75) rect(u0, v, u1, v + .07, '#3e5684'); };
    for (const [u0, v0, u1, v1] of [[25, 2, 65.5, 6.5], [25, 8, 65.5, 12.5], [25, 14, 65.5, 18.5], [60, 22, 66, 58], [26, 50, 46, 58.5], [3, 25, 19, 30]]) arr(u0, v0, u1, v1);
    rect(24.5, 23, 59, 47.7, '#20262e');
    for (let k = 0; k < 16; k++) { const u = 2 + R() * 56, v = 50 + R() * 18, s = .9 + R() * 1.4; rect(u + .3, v - .3, u + s + .3, v + s * .8 - .3, 'rgba(0,0,0,.3)'); rect(u, v, u + s, v + s * .8, R() < .5 ? '#d9dad6' : '#b7bab8'); }
    rect(47, 60, 60, 68, '#9c9e9a'); });
  return { verde, azul, alero, azulT, solar, piso, camino, techo };
}

/* ───────── construcción ───────── */
export function buildCentroVictoria() {
  if (!CCV.ready) return;
  /* el suelo que de verdad se ve (junto a la vía el terreno se dibuja con malla de 6 m) */
  const gt = (x, y) => Math.max(gz(x, y), gzDraw(x, y)), gp = (u, v) => { const p = PT(u, v); return gt(p[0], p[1]); }, gmin = (...pts) => Math.min(...pts.map(p => gp(p[0], p[1])));
  const TX = textures(), std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .9, metalness: 0 }, o)), dr = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 };
  const M = { carbon: std({ color: 0x2b2c30, roughness: .8 }), blanco: std({ color: 0xf0efea }), negro: std({ color: 0x18181a, roughness: .6 }), gris: std({ color: 0x8d8b85 }), concreto: std({ color: 0xb4b2ab }), rojo: std({ color: 0xc8322a }),
    verde: std({ map: TX.verde }), azul: std({ map: TX.azul, roughness: .5 }), vidrio: std({ color: 0x5d7f98, roughness: .2, metalness: .3 }), acero: std({ color: 0xb9bcc0, roughness: .5, metalness: .4 }),
    alero: std({ map: TX.alero, side: THREE.DoubleSide }), azulT: std({ map: TX.azulT, side: THREE.DoubleSide, roughness: .4 }), techo: std({ map: TX.techo }), solar: std({ map: TX.solar, roughness: .3, metalness: .3, side: THREE.DoubleSide }),
    piso: std(Object.assign({ map: TX.piso }, dr)), camino: std(Object.assign({ map: TX.camino }, dr)) };
  orthoPatch(M.techo, 0, .9, true, [330, 600]);   /* cerca del tren, la cubierta modelada; la foto aérea solo a lo lejos (como en gfx/near.js) */
  const parts = new THREE.Group(), out = [], QA = [], QB = [], QC = [], E = LU;   /* lienzos: QA calle 17, QB calle 18, QC jardín y callejón */
  const bx = (u0, u1, v0, v1, z0, z1, mat, cast) => box(parts, PT((u0 + u1) / 2, (v0 + v1) / 2), z0, u1 - u0, v1 - v0, z1 - z0, U, mat, cast);
  const col = (u, v, z0, z1, r, mat, seg) => cyl(parts, PT(u, v), z0, r, r, z1 - z0, mat, seg || 10);
  const wall = (Q, a, b, z0, z1, paint, k) => Q.push({ p0: a, p1: b, z0, z1, paint, below: 0, w: Math.hypot(b[0] - a[0], b[1] - a[1]), h: z1 - z0, k });
  const p3 = (u, v, z) => { const p = PT(u, v); return [p[0], p[1], z]; };

  /* 1. el cuerpo: dos cajas (la del norte, retirada en la esquina de la escalinata), antepecho, cubierta y bloque alto de los cines */
  bx(0, E, 0, 60.5, ZB, ZR - .1, M.carbon); bx(0, E - 6, 60.5, LV, ZB, ZR - .1, M.carbon);
  for (const [u0, u1, v0, v1] of [[0, E, 0, .3], [E - .3, E, 0, 60.5], [0, .3, 0, LV], [0, E - 6, LV - .3, LV]]) bx(u0, u1, v0, v1, ZR - .1, ZR + .45, M.carbon, false);
  { const B = new Buf(), z = ZR - .06; B.quad(p3(0, 0, z), p3(E, 0, z), p3(E, LV, z), p3(0, LV, z), [0, 0, 1, 0, 1, 1, 0, 1]); const m = B.mesh(M.techo, 0); if (m) out.push(m); }
  bx(0, 20.2, 23, LV, ZR - .2, ZC, M.concreto);
  /* lucernario central a dos aguas, cubierto de paneles */
  { const u0 = 25, u1 = 58.5, v0 = 23.5, v1 = 47.2, vm = (v0 + v1) / 2, ze = ZR + .7, zr = ZR + 3.1, B = new Buf();
    bx(u0, u1, v0, v1, ZR - .1, ze, M.concreto, false);
    B.quad(p3(u0, v0, ze), p3(u1, v0, ze), p3(u1, vm, zr), p3(u0, vm, zr), [0, 0, 12, 0, 12, 5, 0, 5]); B.quad(p3(u1, v1, ze), p3(u0, v1, ze), p3(u0, vm, zr), p3(u1, vm, zr), [0, 0, 12, 0, 12, 5, 0, 5]);
    B.tri(p3(u1, v0, ze), p3(u1, v1, ze), p3(u1, vm, zr), [0, 0, 4, 0, 2, 1]); B.tri(p3(u0, v1, ze), p3(u0, v0, ze), p3(u0, vm, zr), [0, 0, 4, 0, 2, 1]);
    const m = B.mesh(M.solar, 1); if (m) out.push(m); }

  /* 2. calle 17, de sur a norte. La torre de la esquina */
  bx(E - 9, E + .5, -.5, 9.5, ZB, ZT, M.carbon);
  { const z0 = gmin([E + 1, -.5], [E + 1, 9.5]) - .5; wall(QA, PT(E + .55, -.5), PT(E + .55, 9.5), z0, ZT, pTorre(z0, true));
    const zs = gmin([E - 9, -1.2], [E + .5, -1.2]) - .5; wall(QC, PT(E - 9, -.55), PT(E + .5, -.55), zs, ZT, pTorre(zs, false)); }
  /* jardín vertical sobre zócalo de loseta, y el retiro blanco */
  { const zg = gmin([E + 1, 9.5], [E + 1, 21]) - .5, zt = Z1 + 4.4; wall(QA, PT(E + .05, 9.5), PT(E + .05, 21), zg, zt, pLoseta, .7); bx(E, E + .4, 9.5, 21, zt, ZR - .15, M.verde); }
  { const zg = gmin([E + 1, 21], [E + 1, 24]) - .5; wall(QA, PT(E + .05, 21), PT(E + .05, 24), zg, ZR - .1, pRetiro(zg)); }
  /* el cuerpo de los murales, sus columnas y la galería de vidrio en voladizo */
  { const ga = gp(E + 1, 24), gb = gp(E + 1, 51), z0 = Math.min(ga, gb) - .5, z1 = Z3 + .55; wall(QA, PT(E + .05, 24), PT(E + .05, 51), z0, z1, pMural(z0, ga, gb), 1.35);
    for (const v of [24, 30.75, 37.5, 44.25, 51]) col(E + .45, v, gp(E + .5, v) - .4, z1, .36, M.negro);
    bx(E - .2, E + 2.5, 23.6, 51.4, z1, z1 + .6, M.carbon); bx(E - .2, E + 2.2, 23.9, 51.1, z1 + .6, Z4 + 2.3, M.vidrio); bx(E - .2, E + 2.7, 23.5, 51.5, Z4 + 2.3, Z4 + 2.6, M.carbon);
    wall(QA, PT(E + 2.25, 23.9), PT(E + 2.25, 51.1), z1 + .6, Z4 + 2.3, pGaleria, .8); }
  { const zg = gmin([E + 1, 51.4], [E + 1, 60.5]) - .5, zt = gp(E + 1, 56) + 2.4; wall(QA, PT(E + .05, 51.4), PT(E + .05, 60.5), zg, zt, pLoseta, .7); bx(E, E + .4, 51.4, 60.5, zt, ZR - .15, M.verde); }
  /* la escalinata y el portal blanco de Cine Colombia */
  { const gs = gp(E + 5.4, 64), zE = gs + 3.0, n = 12, rise = (zE - gs) / n;
    bx(E - 6, E, 60.5, LV, ZB, zE, M.gris); bx(E - 6, E + .5, 60.5, 61, ZB, ZR - 1.3, M.blanco); bx(E - 6, E + .5, LV - .5, LV, ZB, ZR - 1.3, M.blanco); bx(E - 6, E + .6, 60.4, LV, ZR - 1.3, ZR + .35, M.blanco);
    wall(QA, PT(E - 5.95, 61), PT(E - 5.95, LV - .5), zE, ZR - 1.3, pEntrada);
    for (let k = 0; k < n; k++) bx(E + k * .44, E + (k + 1) * .44, 61.1, 67, ZB, zE - (k + 1) * rise, M.gris, false);
    for (const v of [61.15, 64.05, 66.95]) beam(parts, p3(E, v, zE + .95), p3(E + n * .44, v, gs + .95), .05, .05, M.acero, false);
    const a = PT(E - 1.6, 67.4), b = PT(E + 5.4, LV + .3), zc = gmin([E + 2, 69], [E + 5.4, LV + .3]) - .6, zt = ZR + 1.1, zm = (zc + zt) / 2, l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l;
    beam(parts, [a[0], a[1], zm], [b[0], b[1], zm], .5, zt - zc, M.blanco); wall(QA, [a[0] + nx * .27, a[1] + ny * .27], [b[0] + nx * .27, b[1] + ny * .27], zc, zt, pCine()); }

  /* 3. aleros de lamas (blancos por debajo, de teja azul traslúcida por encima) sobre la calle 17 y sobre el jardín, y teja azul sobre la calle 18 */
  { const Ba = new Buf(), Bz = new Buf();
    { const vi = 21, vf = 61.5, ui = E - 1.5, uo = E + 5.2, zi = ZR + .2, zo = ZR + 1.3, n = (vf - vi) / 1.25;
      Ba.quad(p3(ui, vi, zi), p3(ui, vf, zi), p3(uo, vf, zo), p3(uo, vi, zo), [0, 0, n, 0, n, 1, 0, 1]); Bz.quad(p3(ui, vi, zi + .14), p3(uo, vi, zo + .14), p3(uo, vf, zo + .14), p3(ui, vf, zi + .14), [0, 0, 0, 1, n / 2, 1, n / 2, 0]); bx(uo - .05, uo + .1, vi, vf, zo - .12, zo + .22, M.carbon, false); }
    { const ui = 4, uf = E - 9, vi = 1, vo = -4.4, zi = ZR + .2, zo = ZR + .95, n = (uf - ui) / 1.25;
      Ba.quad(p3(ui, vi, zi), p3(ui, vo, zo), p3(uf, vo, zo), p3(uf, vi, zi), [0, 0, 0, 1, n, 1, n, 0]); Bz.quad(p3(ui, vo, zo + .14), p3(uf, vo, zo + .14), p3(uf, vi, zi + .14), p3(ui, vi, zi + .14), [0, 1, n / 2, 1, n / 2, 0, 0, 0]); bx(ui, uf, vo - .1, vo + .05, zo - .12, zo + .22, M.carbon, false); }
    Bz.quad(p3(-WS, 8, ZR - .07), p3(0, 8, ZR - .07), p3(0, 62, ZR - .07), p3(-WS, 62, ZR - .07), [0, 0, 5, 0, 5, 1, 0, 1]);
    const m = Ba.mesh(M.alero, 1); if (m) out.push(m); const m2 = Bz.mesh(M.azulT, 1); if (m2) out.push(m2); }

  /* 4. costado del jardín: zócalo de la terraza, losas blancas con baranda roja, columnas y el cuerpo de mosaico azul */
  { const u0 = 4, u1 = E - 9, z0 = gmin([u0, -1.5], [u1, -1.5], [(u0 + u1) / 2, -1.5]) - .5; wall(QC, PT(u0, -.05), PT(u1, -.05), z0, ZR - .1, pSur(z0));
    bx(u0, u1, -3, 0, ZB, Z1, M.gris); bx(u0, u1, -3.6, -3, ZB, Z1 - .25, M.gris, false); bx(u0, u1, -4.2, -3.6, ZB, Z1 - .5, M.gris, false);
    for (const z of [Z2, Z3, Z4]) { bx(10.5, u1, -3, 0, z - .4, z, M.blanco); bx(10.5, u1, -3.08, -2.94, z, z + 1, M.blanco, false); bx(10.5, u1, -3.1, -2.92, z + 1, z + 1.08, M.rojo, false); }
    for (let u = 14; u < u1; u += 8.9) col(u, -2.6, Z1, ZR - .1, .28, M.blanco, 8);
    bx(u0, 10.5, -3.2, 0, Z2 - .4, ZR - .1, M.azul); }
  /* torre de loseta de la esquina de la calle 18 */
  bx(-WS, 4, -1, 8, ZB, ZR + .9, M.carbon);
  { const z0 = gmin([-WS, -2], [4, -2]) - .5; wall(QC, PT(-WS, -1.05), PT(4, -1.05), z0, ZR + .9, pTorreSO(z0, false));
    const zw = gmin([-WS - 1, 8], [-WS - 1, -1]) - .5; wall(QB, PT(-WS - .05, 8), PT(-WS - .05, -1), zw, ZR + .9, pTorreSO(zw, true)); }

  /* 5. calle 18: pisos altos de mosaico azul sobre columnas negras, balcón del segundo piso, locales retirados y gradas */
  { const v0 = 8, v1 = 62, zs = Z3 - .3;
    bx(-WS, 0, v0, v1, zs, ZR - .1, M.azul); bx(-WS, 0, v0, v1, zs - .12, zs, M.blanco, false); wall(QB, PT(-WS - .05, v1), PT(-WS - .05, v0), zs, ZR - .1, pOeste);
    bx(-WS - .02, -WS + .3, 30, 40, ZR - .7, ZR + 2.2, M.blanco); wall(QB, PT(-WS - .08, 40), PT(-WS - .08, 30), ZR - .7, ZR + 2.2, pLogoBlanco, 1.6);
    bx(-3.4, 0, v0, v1, Z2 - .4, Z2, M.carbon); bx(-3.46, -3.38, v0, v1, Z2, Z2 + 1.0, M.vidrio, false);
    const ga = gp(-WS - 1, v1), gb = gp(-WS - 1, v0), z0 = Math.min(ga, gb) - .5; wall(QB, PT(-.05, v1), PT(-.05, v0), z0, zs - .12, pOesteBajo(z0, ga, gb));
    for (let k = 0; k < 6; k++) { const va = v0 + k * 9, vb = va + 9, zw = gp(-WS - 1, (va + vb) / 2) + .6; bx(-4.4, 0, va, vb, ZB, zw, M.gris, false); bx(-5, -4.4, va, vb, ZB, zw - .2, M.gris, false); bx(-5.6, -5, va, vb, ZB, zw - .4, M.gris, false); }
    for (let v = 12.5; v < v1; v += 9) col(-WS + .7, v, gp(-WS + .7, v) - .4, zs - .12, .42, M.negro);
    const zn = gmin([-1, LV], [-1, v1]) - .5; wall(QB, PT(-.05, LV), PT(-.05, v1), zn, ZR - .1, pLiso, .6); }
  /* 6. callejón del norte */
  { const ga = gp(E - 6, LV + 1), gb = gp(0, LV + 1), z0 = Math.min(ga, gb) - .5; wall(QC, PT(E - 6, LV + .05), PT(0, LV + .05), z0, ZR - .1, pNorte(z0, ga, gb), .95); }

  /* 7. andén de losetas alrededor y el paseo pintado del jardín */
  { const B = new Buf(), uvf = (x, y) => [x / 3, y / 3];
    for (const [u0, u1, v0, v1] of [[E, E + 6.3, -3.3, LV + 2.8], [-WS - 2.4, E, -3.3, 0], [-WS - 2.4, 0, 0, LV + 2.8], [0, E, LV, LV + 2.8]]) drape(B, [PT(u0, v0), PT(u1, v0), PT(u1, v1), PT(u0, v1)], [], .06, uvf, 4, gt);
    const m = B.mesh(M.piso, 0, 2); if (m) out.push(m); }
  if (CCV.path) { const B = new Buf(), pts = CCV.path, D = [], hw = 2.6; let s = 0;
    for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / 3)); for (let q = k ? 1 : 0; q <= n; q++) D.push([lerp(a[0], b[0], q / n), lerp(a[1], b[1], q / n), s + l * q / n]); s += l; }
    const C = D.filter(p => p[2] > 9 && p[2] < s - 9), Rw = C.map((p, k) => { const a = C[Math.max(0, k - 1)], b = C[Math.min(C.length - 1, k + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; return [1, 0, -1].map(o => { const x = p[0] + ty / l * hw * o, y = p[1] - tx / l * hw * o; return { p: [x, y, gt(x, y) + .08], u: p[2] / 16, v: (o + 1) / 2 }; }); });
    for (let k = 0; k < Rw.length - 1; k++) for (let j = 0; j < 2; j++) { const a = Rw[k][j], b = Rw[k + 1][j], c = Rw[k + 1][j + 1], e = Rw[k][j + 1]; B.quad(a.p, b.p, c.p, e.p, [a.u, a.v, b.u, b.v, c.u, c.v, e.u, e.v]); }
    const m = B.mesh(M.camino, 0, 2); if (m) out.push(m); }

  /* 8. los tres lienzos y a escena */
  const AT = [QA, QB, QC].map(Q => atlas(Q, 2048, 2048)), grp = mergeStatic(parts); grp.name = 'cc-victoria'; for (const m of out) grp.add(m); for (const a of AT) grp.add(a.mesh);
  TRK.nightMats = (TRK.nightMats || []).concat(AT.map(a => a.mat)); G.scene.add(grp); CCV.group = grp; CCV.canvas = AT.map(a => a.canvas); CCV.scale = AT.map(a => a.scale); CCV.n = QA.length + QB.length + QC.length;
}
