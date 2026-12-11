/* La Calle del Encuentro (Pereira): la carrera 12 bis, peatonal entre las calles 16 y 15, al otro lado del puente de Ciudad Victoria.

   Sobre Street View (abril de 2024 desde las calles 15 y 16; junio de 2024 desde la avenida del Ferrocarril) y la foto de satélite:
   · calle de adoquín de arcilla rojizo, en bajada hacia la calle 16, con guirnaldas de bombillos de colores de lado a lado;
   · costado sur, de la calle 15 a la 16: Artesanías Tikuna (avisos azules de letra amarilla) y su mural de la niña con flores y el colibrí;
     un edificio blanco de dos pisos con un local rojo de alero de teja; El Estanque; el edificio azul de la ventana de arco (Eje Beer Company);
     el naranja y rojo de las flores pintadas, con sus pasacalles de «se vende» y «se arrienda»; Baladar, retirado tras su terraza;
     y el bloque de concreto renegrido de zócalo negro y ventanas de reja, en la esquina de la calle 16;
   · costado norte, en la esquina de la calle 15: la casa blanca de teja de barro con zócalo turquesa, y su reja de pilares azules y amarillos.
   Los nombres son los que da el mapa a cada local, puestos en letra corriente sobre el edificio que les corresponde; murales, vitrinas y precios
   son de adorno.
   El costado norte es en la realidad un talud verde entre la calle y la avenida del Ferrocarril, con una plazoleta de adoquín (la estación
   del «Sistema de Bicicletas Públicas», de estructura azul; una matera de muro bajo con grafitis y plantas de hoja grande; el quiosco blanco
   de teja de Rumis Alas con sus parasoles rojos), árboles frondosos y palmas. Aquí la vía del tren ocupa el andén y el carril sur de la
   avenida, así que todo eso va en la franja que queda entre el adoquín y el bordillo de la plataforma, sin las gradas que bajan a la avenida. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, gz, gzDraw } from '../world.js';
import { T } from '../track.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { mergeStatic } from './merge.js';
import { findBld, tex } from './landmarks.js';
import { rnd, ringOf, edgeNear, fix, atlas } from './pintadas.js';
import { Buf, drape, beam, box, cyl } from './victoria.js';

export const ENC = { fac: [], ids: {}, way: null, sec: [], ready: false };

/* fachada pintada sobre el muro del edificio b que mira al punto (mx, my). o.cut: el muro se reparte entre varios pintores ·
   o.lo: menor resolución · o.dz: la coronación baja esos metros (bajo un alero) · o.awn: aleros [x0, x1, alto, vuelo, material] */
function face(b, mx, my, paint, o) { if (b < 0) return; const k = edgeNear(b, mx, my); W.bPlain.set(b, (W.bPlain.get(b) || 0) | (1 << k)); ENC.fac.push({ b, k, paint, o: o || {} }); }

/* ───────── el eje del paseo ───────── */
function axis(P) {
  const n = P.length / 2, C = []; let acc = 0; for (let k = 0; k < n; k++) { if (k) acc += Math.hypot(P[k * 2] - P[k * 2 - 2], P[k * 2 + 1] - P[k * 2 - 1]); C.push([P[k * 2], P[k * 2 + 1], acc]); }
  /* punto a s metros del origen y o metros a la izquierda (norte) */
  const at = (s, o) => { let k = 0; while (k < n - 2 && C[k + 1][2] < s) k++; const a = C[k], b = C[k + 1], l = b[2] - a[2] || 1, f = (s - a[2]) / l, tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l; return [a[0] + (b[0] - a[0]) * f - ty * (o || 0), a[1] + (b[1] - a[1]) * f + tx * (o || 0), tx, ty]; };
  /* abscisa y distancia (positiva al norte) de un punto cualquiera */
  const near = (x, y) => { let bd = 1e9, bs = 0, sg = 1; for (let k = 0; k < n - 1; k++) { const a = C[k], b = C[k + 1], sx = b[0] - a[0], sy = b[1] - a[1], l2 = sx * sx + sy * sy || 1, t = clamp(((x - a[0]) * sx + (y - a[1]) * sy) / l2, 0, 1), d = Math.hypot(a[0] + sx * t - x, a[1] + sy * t - y); if (d < bd) { bd = d; bs = a[2] + Math.sqrt(l2) * t; sg = sx * (y - a[1]) - sy * (x - a[0]) > 0 ? 1 : -1; } } return [bd * sg, bs]; };
  return { tot: acc, at, near };
}
const railDist = (x, y) => { let bd = 1e9; for (let i = 40; i < Math.min(T.n - 1, 85); i++) { const sx = T.X[i + 1] - T.X[i], sy = T.Y[i + 1] - T.Y[i], t = clamp(((x - T.X[i]) * sx + (y - T.Y[i]) * sy) / (sx * sx + sy * sy || 1), 0, 1), d = Math.hypot(T.X[i] + sx * t - x, T.Y[i] + sy * t - y); if (d < bd) bd = d; } return bd; };
const inQ = (Q, x, y) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if ((Q[i][1] > y) !== (Q[j][1] > y) && x < (Q[j][0] - Q[i][0]) * (y - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]) c = !c; return c; };
const ON = 3.5, OS = 4.4, RAIL = 5.5, FO = 3.65;   /* medio ancho del adoquín al norte y al sur (hasta meterse bajo los muros), resguardo del cerramiento de la vía y distancia del eje a la reja de la casa */
const and15 = y => 3241.23 + (y - 3030.85) * .1124;   /* borde interior del andén de la calle 15 frente a la casa */
const BED = 3.3;   /* del eje de la vía al borde de su plataforma (el bordillo va a 3,1 m) */
const treeNear = (x, y, r) => { const li = clamp((x / 60) | 0, 0, W.lx - 1), lj = clamp((y / 60) | 0, 0, W.ly - 1); for (let j = Math.max(0, lj - 1); j <= Math.min(W.ly - 1, lj + 1); j++) for (let i = Math.max(0, li - 1); i <= Math.min(W.lx - 1, li + 1); i++) { const P = W.cellPT[j * W.lx + i]; if (P) for (let k = 0; k < P.length; k += 2) if (Math.hypot(P[k] - x, P[k + 1] - y) < r) return true; } return false; };
const forceTree = (x, y, h, sp) => { x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; const ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); (W.forceTree = W.forceTree || new Map()).set(Math.round(x * 2) + '_' + Math.round(y * 2), { sp, h }); };
/* el talud: contorno del prado (del adoquín al bordillo de la plataforma, y de la calle 16 a la calzada que cruza la vía junto a la casa),
   la plazoleta del quiosco y el sendero que llega al pie de la escalera del puente */
function talud(A, extra) {
  const c = ENC.casa, I = ENC.ids; if (!c || I.trigal < 0 || !ENC.sec.length) return;
  const bed = i => { const tx = T.X[i + 1] - T.X[i - 1], ty = T.Y[i + 1] - T.Y[i - 1], l = Math.hypot(tx, ty) || 1; return [T.X[i] + ty / l * BED, T.Y[i] - tx / l * BED]; }, onBed = (i, x) => { const a = bed(i), b = bed(i + 1), f = (x - a[0]) / (b[0] - a[0] || 1); return [x, lerp(a[1], b[1], f)]; };
  const R = ringOf(I.trigal), k = edgeNear(I.trigal, 3171.5, 3043.3), ta = R.P[k], tb = R.P[(k + 1) % R.P.length], tw = ta[0] < tb[0] ? ta : tb, tn = ta[0] < tb[0] ? tb : ta, q0 = ENC.sec[0], L = [];
  L.push(onBed(53, 3160), [3159, 3040.2], tw, tn, A.at(q0.s, -q0.oS).slice(0, 2));
  for (const q of ENC.sec) if (q.s < c.sa - .5) L.push(A.at(q.s, q.oN - .15).slice(0, 2));
  L.push(A.at(c.sa, ON - .15).slice(0, 2), c.Pw, c.a, c.nw, [c.nw[0] + 2.8, c.nw[1] + 1.1], onBed(60, 3227.6));
  for (let i = 60; i >= 54; i--) L.push(bed(i));
  ENC.lawn = L;
  ENC.plaz = [A.at(42.3, ON - .3), A.at(55.6, ON - .3), A.at(55.6, 13.3), A.at(42.3, 10.5)].map(p => p.slice(0, 2));
  ENC.path = [[3200.4, 3049.7], [3196, 3052.8], [3192.4, 3054.8]]; extra.push(ENC.plaz);
  /* el sendero del mapa que sube a la escalera: lo hace este módulo, de adoquín */
  W.ways.forEach(P => { if (P.cls !== 5 || P.hw > 1.6) return; for (let q = 0; q < P.length; q += 2) if (Math.hypot(P[q] - 3200, P[q + 1] - 3050) < 1.5) { P.park = 1; return; } });
}
/* siembra del talud (abscisa y distancia al eje del paseo, altura, especie). A menos de 8,5 m del eje de la vía no crece nada: lo quita veg.js */
function siembra(A) {
  if (!ENC.lawn) return;
  const tree = (s, o, h, sp) => { const p = A.at(s, o); if (!treeNear(p[0], p[1], 2.2)) forceTree(p[0], p[1], h, sp); };
  for (const [s, o, h, sp] of [[39.4, 6, 13, 2], [57.6, 7.6, 11, 0], [63.5, 12.5, 12.5, 0], [58.6, 16.6, 10.5, 0], [65.5, 18.5, 15, 2], [61.5, 21, 16.5, 2], [68.2, 9, 13.5, 2], [58.2, 11.6, 8.5, 6],
    [47, 13.7, 4, 5], [51, 14.7, 4.4, 5], [54.6, 15.4, 3.8, 5], [66.8, 6.8, 4.2, 5], [60, 19.4, 4, 5], [58.3, 4.7, 2, 4], [61.2, 4.8, 2.2, 4], [64.6, 4.7, 1.9, 4], [69.2, 4.8, 2.1, 4]]) tree(s, o, h, sp);
  if (!treeNear(3164.5, 3042, 3.5)) forceTree(3164.5, 3042, 15, 2);   /* palma del rincón de la calle 16, junto a los dos árboles que ya trae el mapa */
}

/* ───────── pintores: todo en metros, x desde la izquierda del muro visto desde la calle, y desde el andén ───────── */
const wallTex = (d, x, y, w, h, k) => d.n(x, y, w, h, k || 3, ['rgba(60,56,50,.07)', 'rgba(255,255,255,.10)'], .05, .22);
const grime = (d, w, h, a) => { d.g(0, -1, w, 1.5, 'rgba(50,46,40,0)', `rgba(50,46,40,${a || .35})`); d.g(0, h - .9, w, .9, 'rgba(0,0,0,.16)', 'rgba(0,0,0,0)'); };
function flor(d, x, y, r, col, cen) { for (let k = 0; k < 5; k++) { const a = k / 5 * 6.2832 + .3; d.el(x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .55, r * .5, r * .5, col); } d.el(x, y, r * .28, r * .28, cen || '#f6d23a'); }
function hoja(d, x, y, l, a, col) { const c = Math.cos(a), s = Math.sin(a), wd = l * .2; d.poly([[x, y], [x + c * l * .5 - s * wd, y + s * l * .5 + c * wd], [x + c * l, y + s * l], [x + c * l * .5 + s * wd, y + s * l * .5 - c * wd]], col); }
const VERDES = ['#2f8a4a', '#3da35a', '#1f6a3c', '#58b070', '#2a7fa8'], FLORES = ['#7a4fb8', '#3f6fd0', '#f6f2ea', '#e8527e', '#9a3fa8', '#f8d040'];

function pTikuna(d, w, h) {
  const AZ = '#2a3fae', AM = '#f6c81e', C = ['#c8322a', '#e8a020', '#2f7fc0', '#3da35a', '#8a3fa0', '#e8e0c8', '#d05a8c', '#1f1f24'], top = Math.min(2.75, h - 2.1);
  d.f(0, -1, w, h + 1, '#eceae4');
  /* local abierto: mochilas colgadas arriba, estantes de joyería abajo */
  d.g(.35, 0, w - .7, top, '#3a2f2a', '#15110f'); d.lit(.35, 0, w - .7, top, 'rgba(255,226,170,.75)');
  for (let r = 0; r < 2; r++) for (let x = .55; x < w - .65; x += .34) { const y = top - .55 - r * .62; d.f(x + .1, y + .2, .02, .3, '#d8d0c0'); d.el(x + .11, y + .08, .13, .15, C[(d.R() * C.length) | 0]); d.f(x + .02, y + .08, .18, .03, C[(d.R() * C.length) | 0]); }
  d.f(.45, .05, w - .9, .95, '#f2f0ea'); for (const y of [.33, .64]) d.f(.45, y, w - .9, .03, '#b8b4aa'); for (let x = .55; x < w - .6; x += .22) for (const y of [.1, .4, .7]) d.f(x, y, .13, .14 + d.R() * .08, C[(d.R() * C.length) | 0]);
  /* pilastras azules con el aviso vertical, aviso menor, alero de zinc y aviso grande */
  for (const x of [0, w - .35]) { d.f(x, -1, .35, top + 1.1, AZ); d.t('JOYERÍA EN ACERO', x + .175, top * .5, .15, AM, { rot: -Math.PI / 2, mw: top - .3 }); }
  d.f(0, top + .1, w, .42, AZ); d.t('ARTESANÍAS TIKUNA', w / 2, top + .31, .2, AM, { mw: w - .3, lit: '#ffe9a0' });
  d.f(0, top + .52, w, .14, '#8a8a86'); d.f(0, top + .5, w, .04, 'rgba(0,0,0,.4)');
  const y0 = top + .66, fh = h - y0, cy = y0 + fh * .5; d.f(0, y0, w, fh, AZ); d.f(0, h - .07, w, .07, '#1c2a80');
  d.t('ARTESANÍAS', w / 2, y0 + fh * .84, fh * .1, '#ffffff', { mw: w * .55 }); d.t('TIKUNA', w / 2, cy + fh * .04, fh * .3, AM, { mw: w - .5, wt: '900', lit: '#ffe9a0' });
  for (let x = .3; x < w - .5; x += .3) d.poly([[x, y0 + fh * .25], [x + .15, y0 + fh * .31], [x + .3, y0 + fh * .25]], '#ffffff');
  d.t('TEJEMOS CULTURA EN CADA DETALLE', w / 2, y0 + fh * .13, fh * .07, '#ffffff', { mw: w - .4 });
}
function pNina(d, w, h) {
  d.g(0, -1, w, h + 1, '#f6c93c', '#f0b52e'); for (let k = 0; k < w * h * 2.2; k++) { const r = .06 + d.R() * .16; d.el(d.R() * w, d.R() * h, r, r, d.R() < .7 ? 'rgba(255,255,255,.34)' : 'rgba(170,200,90,.35)'); }
  /* reja negra y, encima, el colibrí */
  const gw = Math.min(1.25, w * .36); d.f(.25, 0, gw, 2.75, '#141416'); d.bars(.25, 0, gw, 2.75, '#3a3a3e', .12);
  { const x = .25 + gw * .62, y = Math.min(h - .9, 3.9); d.poly([[x - .32, y + .1], [x - .05, y + .22], [x + .12, y + .05], [x - .1, y - .28], [x - .22, y - .62], [x - .34, y - .3]], '#2f8a4a'); d.poly([[x - .05, y + .22], [x + .12, y + .05], [x + .02, y - .02]], '#c8322a'); d.poly([[x - .3, y + .05], [x - .78, y + .42], [x - .7, y + .08], [x - .9, y + .12], [x - .5, y - .12]], '#3da38a'); d.poly([[x + .1, y + .1], [x + .62, y + .02], [x + .1, y + .05]], '#1c1c1e'); d.el(x + .02, y + .1, .025, .025, '#101010'); }
  /* la niña: pelo, vestido, cara y flores en el pelo */
  const cx = Math.max(.25 + gw + 1.1, w * .68), cy = Math.min(2.45, h * .5), s = Math.min(1, (w - gw - .5) / 2.1);
  d.el(cx - .12 * s, cy + .22 * s, .98 * s, 1.12 * s, '#2a1c16'); d.poly([[cx - 1.0 * s, cy + .3 * s], [cx - .78 * s, cy - 1.3 * s], [cx - .2 * s, cy - .8 * s]], '#2a1c16');
  d.poly([[cx - .9 * s, -1], [cx - .62 * s, cy - .78 * s], [cx + .7 * s, cy - .78 * s], [cx + 1.0 * s, -1]], '#f4f1ea');
  [['#f2c230', 0], ['#2f5fc0', 1], ['#d9342b', 2]].forEach(([col, k]) => d.f(cx - .86 * s, .12 + k * .09, 1.84 * s, .07, col));
  d.el(cx, cy - .72 * s, .2 * s, .26 * s, '#dca27c'); d.el(cx, cy, .7 * s, .88 * s, '#e9b48e');
  for (const sx of [-1, 1]) { d.el(cx + .33 * s * sx, cy - .12 * s, .16 * s, .11 * s, 'rgba(226,120,110,.35)'); d.el(cx + .27 * s * sx, cy + .14 * s, .13 * s, .085 * s, '#f6f2ec'); d.el(cx + .27 * s * sx, cy + .14 * s, .07 * s, .075 * s, '#3a2418'); d.f(cx + (sx < 0 ? -.42 : .12) * s, cy + .3 * s, .3 * s, .04 * s, '#2a1c16'); }
  d.el(cx, cy - .38 * s, .24 * s, .1 * s, '#c2324e'); d.f(cx - .26 * s, cy - .38 * s, .52 * s, .12 * s, '#e9b48e'); d.el(cx, cy - .12 * s, .05 * s, .04 * s, '#c98e6a');
  flor(d, cx - .62 * s, cy + .8 * s, .42 * s, '#e8527e', '#f8d8e0'); flor(d, cx - .12 * s, cy + 1.02 * s, .3 * s, '#fff3cf'); flor(d, cx - .92 * s, cy + .3 * s, .26 * s, '#2f7fd0', '#e8f0ff'); flor(d, cx + .35 * s, cy + .98 * s, .22 * s, '#fff3cf'); flor(d, cx + .55 * s, cy - 1.25 * s, .16 * s, '#d9342b');
  d.g(0, -1, w, 1.4, 'rgba(60,50,30,0)', 'rgba(60,50,30,.3)');
}
function pBlanco(d, w, h) {
  d.f(0, -1, w, h + 1, '#e9e7df'); wallTex(d, 0, 0, w, h); const mid = 3.25, xr = w * .56, hv = h - mid - 1.5;
  /* piso alto: ventanas altas y cornisa */
  for (const x of [w * .16, w * .5, w * .82]) { d.f(x - .7, mid + .55, 1.4, .1, '#cfcdc4'); d.gl(x - .62, mid + .65, 1.24, hv, { c0: '#8c9ca4', c1: '#39464c', m: .62, tr: [hv * .68], fr: '#f4f4f0', lit: x > w * .4 && x < w * .6 ? 'rgba(255,228,170,.55)' : null }); }
  d.f(0, h - .32, w, .32, '#dcdad2'); d.f(0, h - .36, w, .05, 'rgba(0,0,0,.28)'); d.f(0, mid, w, .16, '#d6d4cb'); d.f(0, mid - .04, w, .04, 'rgba(0,0,0,.22)');
  /* local rojo de la izquierda: aviso de cuadros amarillos, ventanilla y puerta */
  d.f(0, -1, xr, mid + 1, '#c2271f'); d.n(0, 0, xr, mid, 3, ['rgba(60,10,8,.10)', 'rgba(255,200,160,.08)'], .05, .2);
  d.f(.3, 2.2, xr - .6, .85, '#a81f18'); for (let k = 0; k < 12; k++) { if ((k * 7) % 5 === 0) continue; d.f(xr * .6 + (k % 4) * .27, 2.3 + ((k / 4) | 0) * .22, .23, .18, '#f2c230'); } d.t('JUGOS · HELADOS', xr * .31, 2.63, .2, '#f6ead0', { mw: xr * .46, lit: '#fff0c0' });
  d.f(.4, .85, xr * .45 + .2, .1, '#e8dcc0'); d.gl(.5, .95, xr * .45, 1.2, { c0: '#5a4a40', c1: '#1c1614', m: xr * .15, fr: '#e8dcc0', lit: 'rgba(255,220,160,.7)' });
  d.f(xr * .62, 0, 1.05, 2.15, '#2a1a16'); d.f(xr * .62 + .06, 0, .93, 2.09, '#4a2a22'); d.lit(xr * .62 + .06, 0, .93, 2.09, 'rgba(255,214,150,.4)');
  /* local blanco de la derecha: cortina y puerta de reja */
  d.f(xr, -1, .12, mid + 1, '#cfcdc4'); d.sh(xr + .5, 0, 1.9, 2.5, '#8b8f93'); d.f(xr + 2.9, 0, 1.0, 2.2, '#3c3a38'); d.bars(xr + 2.9, 0, 1.0, 2.2, '#b8b8b4', .13);
  grime(d, w, h);
}
function pEstanque(d, w, h) {
  d.g(0, -1, w, h + 1, '#8cc0de', '#6fa9cf'); wallTex(d, 0, 0, w, h);
  /* mural: juncos y lotos que suben del andén, peces arriba */
  for (let k = 0; k < w * 2.6; k++) hoja(d, d.R() * w, -.1, .7 + d.R() * 1.5, 1.57 + (d.R() - .5) * .7, VERDES[(d.R() * 4) | 0]);
  for (let k = 0; k < 5; k++) { const x = .6 + d.R() * (w - 1.2), y = 1.0 + d.R() * 1.3; d.el(x, y - .12, .34, .1, '#2f8a4a'); flor(d, x, y, .24, k % 2 ? '#f29ab8' : '#fff3f6'); }
  for (let k = 0; k < 3; k++) { const x = w * (.2 + k * .3), y = h - 1.2 + (k % 2) * .25; d.poly([[x - .42, y], [x - .1, y + .14], [x + .3, y + .05], [x + .5, y + .2], [x + .46, y - .16], [x + .3, y - .03], [x - .1, y - .14]], k === 1 ? '#f08a3a' : '#f6f2ea'); d.el(x - .22, y + .03, .03, .03, '#101010'); }
  /* ventana, puerta de madera, otra ventana y el aviso */
  const px = w * .42, V = { c0: '#6e7f78', c1: '#26302c', m: .8, fr: '#6a4428', lit: 'rgba(255,220,160,.6)' };
  d.f(.6, .95, 1.8, 1.5, '#f4f1e8'); d.gl(.7, 1.05, 1.6, 1.3, V); d.f(px - .1, 0, 1.4, 2.5, '#f4f1e8'); d.f(px, 0, 1.2, 2.4, '#6a4428'); for (const x of [px + .12, px + .66]) d.f(x, .2, .42, 2.0, '#7c5232'); d.el(px + .58, 1.15, .035, .035, '#d8c070');
  d.f(px + 2.0, .95, 1.8, 1.5, '#f4f1e8'); d.gl(px + 2.1, 1.05, 1.6, 1.3, V);
  d.f(w * .5 - 1.6, 3.15, 3.2, .7, '#3c2a1c'); d.f(w * .5 - 1.52, 3.23, 3.04, .54, '#5a3e28'); d.t('EL ESTANQUE', w * .5, 3.5, .3, '#f4ead2', { mw: 2.8, lit: '#ffeec0' });
  d.f(0, h - .28, w, .28, '#5f97bd'); d.f(0, h - .32, w, .05, 'rgba(0,0,0,.25)'); grime(d, w, h, .25);
}
function pEje(d, w, h) {
  d.f(0, -1, w, h + 1, '#2f6f9f'); wallTex(d, 0, 0, w, h); const mid = 3.3, V = { c0: '#5d7888', c1: '#22303a', fr: '#f1efe8' };
  /* piso alto: la ventana de arco y dos rectas con antepecho de reja */
  { const x = w * .3, y = mid + .7, ww = 1.5, hh = Math.min(2.0, h - mid - 1.75); d.el(x, y + hh, ww / 2 + .1, ww / 2 + .1, '#f1efe8'); d.f(x - ww / 2 - .1, y - .1, ww + .2, hh + .1, '#f1efe8'); d.el(x, y + hh, ww / 2, ww / 2, '#3a4c58'); d.gl(x - ww / 2, y, ww, hh, Object.assign({ m: ww / 2, lit: 'rgba(255,226,170,.55)' }, V)); d.f(x - .025, y + hh, .05, ww / 2, '#f1efe8'); }
  for (const x of [w * .62, w * .84]) { d.f(x - .6, mid + .6, 1.2, .1, '#f1efe8'); d.gl(x - .52, mid + .7, 1.04, 1.7, Object.assign({ m: .52, tr: [1.15] }, V)); d.bars(x - .52, mid + .7, 1.04, .8, '#1c1c1e', .13); }
  d.f(0, mid, w, .14, '#27608c'); d.f(0, h - .3, w, .3, '#27608c'); d.f(0, h - .34, w, .05, 'rgba(0,0,0,.3)');
  /* aviso claro, portón negro, vitrina y hojas pintadas en la esquina */
  d.f(w * .5 - 2.1, 2.5, 4.2, .72, '#e6f0dc'); d.f(w * .5 - 2.1, 2.5, 4.2, .05, '#9ab08a'); d.t('EJE BEER COMPANY', w * .5, 2.88, .26, '#1f3a2a', { mw: 3.8, wt: '900', lit: '#f4ffe0' });
  d.f(.6, 0, 2.6, 2.35, '#17181a'); d.bars(.6, 0, 2.6, 2.35, '#34363a', .16); d.lit(.6, 0, 2.6, 2.35, 'rgba(255,200,120,.28)');
  d.gl(3.9, .8, 2.2, 1.55, { c0: '#48606e', c1: '#182028', m: 1.1, fr: '#17181a', lit: 'rgba(255,200,120,.65)' });
  for (let k = 0; k < 9; k++) hoja(d, w - 1.9 + d.R() * 1.7, -.1, .8 + d.R() * 1.3, 1.57 + (d.R() - .5) * .9, ['#34b0a8', '#2a8f96', '#58c8b8', '#1f6a7a'][(d.R() * 4) | 0]);
  grime(d, w, h, .3);
}
function pFlores(d, w, h) {
  d.g(0, -1, w, h + 1, '#f2a233', '#e4482a', 1); wallTex(d, 0, 0, w, h); const mid = 3.4, nw = 4, bw = w / nw, hv = h - mid - 1.66;
  /* piso alto: cuatro ventanas de reja blanca y flores grandes entre ellas */
  for (let k = 0; k < nw; k++) { const x = (k + .5) * bw; d.f(x - .62, mid + .62, 1.24, hv + .16, '#f4f2ec'); d.gl(x - .54, mid + .7, 1.08, hv, { c0: '#70858f', c1: '#2a363c', m: .54, tr: [hv * .6], fr: '#f4f2ec', lit: k === 1 ? 'rgba(255,226,170,.55)' : null }); d.bars(x - .54, mid + .7, 1.08, hv * .55, '#f4f2ec', .135); }
  for (let k = 0; k <= nw; k++) { const x = clamp(k * bw, .5, w - .5); flor(d, x, mid + 1.1 + (k % 2) * 1.1, .38 + (k % 3) * .08, FLORES[k % FLORES.length]); flor(d, x + (k % 2 ? .5 : -.4), mid + 2.3 - (k % 2) * 1.2, .24, FLORES[(k + 3) % FLORES.length]); }
  d.f(0, h - .26, w, .26, 'rgba(120,40,20,.5)'); d.f(0, mid - .05, w, .14, 'rgba(120,40,20,.35)');
  /* planta baja: hojas y flores, la lora, la puerta del café con sus sillas y la ventana de madera */
  for (let k = 0; k < w * 2.2; k++) hoja(d, d.R() * w, -.15, .9 + d.R() * 1.6, 1.57 + (d.R() - .5) * 1.0, VERDES[(d.R() * 5) | 0]);
  for (let k = 0; k < 7; k++) flor(d, .5 + d.R() * (w - 1), .9 + d.R() * 1.5, .2 + d.R() * .16, FLORES[(d.R() * FLORES.length) | 0]);
  { const x = w * .14, y = .35; d.poly([[x - .15, y + 2.0], [x + .1, y + 2.25], [x + .42, y + 2.1], [x + .3, y + 1.6], [x + .38, y + 1.0], [x + .12, y + 1.5], [x - .05, y + 1.55]], '#3da35a'); d.poly([[x + .1, y + 2.25], [x + .42, y + 2.1], [x + .26, y + 1.95]], '#e8402c'); d.poly([[x + .05, y + 1.9], [x + .3, y + 1.6], [x + .12, y + 1.5]], '#2f7fd0'); d.poly([[x - .15, y + 2.0], [x - .32, y + 1.88], [x - .1, y + 1.9]], '#2a2a2a'); d.el(x + .02, y + 2.05, .03, .03, '#101010'); }
  const dx = w * .3; d.f(dx - .08, 0, 2.36, 2.58, '#8a3a22'); d.g(dx, 0, 2.2, 2.5, '#3a2a22', '#15100e'); d.lit(dx, 0, 2.2, 2.5, 'rgba(255,214,150,.7)'); for (const x of [dx + .3, dx + .95, dx + 1.6]) { d.f(x, 0, .36, .46, '#f0742a'); d.f(x, .46, .04, .38, '#f0742a'); d.f(x + .32, .46, .04, .38, '#f0742a'); d.f(x, .78, .36, .08, '#f0742a'); }
  const vx = w * .76; d.f(vx - .1, .85, 1.7, 1.7, '#6a4428'); d.gl(vx, .95, 1.5, 1.5, { c0: '#70858f', c1: '#2a363c', m: .75, tr: [.75], fr: '#6a4428', lit: 'rgba(255,220,160,.5)' });
  /* pasacalles */
  d.f(w * .34, mid - .78, 1.9, .62, '#f6f4ee'); d.t('SE VENDE', w * .34 + .95, mid - .47, .2, '#c8201a', { mw: 1.7, wt: '900' }); d.f(w * .62, mid - .7, 1.9, .62, '#f6e03a'); d.t('SE ARRIENDA', w * .62 + .95, mid - .39, .18, '#1a1a1c', { mw: 1.7, wt: '900' });
  grime(d, w, h, .28);
}
function pFloresLado(d, w, h) {
  d.f(0, -1, w, h + 1, '#e4482a'); wallTex(d, 0, 0, w, h); for (let k = 0; k < w * 2; k++) hoja(d, d.R() * w, -.15, 1 + d.R() * 1.8, 1.57 + (d.R() - .5), VERDES[(d.R() * 5) | 0]);
  for (let k = 0; k < 6; k++) flor(d, .4 + d.R() * (w - .8), 1 + d.R() * (h - 2.2), .25 + d.R() * .25, FLORES[k % FLORES.length]); d.f(0, h - .26, w, .26, 'rgba(120,40,20,.5)'); grime(d, w, h, .28);
}
function pBaladar(d, w, h) {
  d.f(0, -1, w, h + 1, '#a82c26'); wallTex(d, 0, 0, w, h); const mid = 3.5;
  /* piso alto: ventanales de marco negro y el aviso */
  for (const x of [w * .27, w * .73]) d.gl(x - .95, mid + 1.5, 1.9, h - mid - 2.3, { c0: '#5a6a72', c1: '#1c2428', m: .95, fr: '#141416', lit: 'rgba(255,190,110,.6)' });
  d.f(.5, mid + .25, w - 1, .95, '#141416'); d.t('BALADAR', w / 2, mid + .82, .4, '#f4ead2', { mw: w - 1.6, wt: '900', lit: '#fff0c8' }); d.t('GASTRO BAR', w / 2, mid + .42, .13, '#d8a84a', { mw: w - 2.4, lit: '#ffd070' });
  d.f(0, h - .3, w, .3, '#8a221e'); d.f(0, h - .34, w, .05, 'rgba(0,0,0,.3)');
  /* planta baja abierta a la terraza: la barra al fondo, con sus botellas, y una hilera de bombillos */
  d.f(.4, 0, w - .8, 3.0, '#141416'); d.g(.52, 0, w - 1.04, 2.88, '#4a3426', '#17100c'); d.lit(.52, 0, w - 1.04, 2.88, 'rgba(255,196,120,.8)');
  d.f(.9, 0, w - 1.8, 1.05, '#2a1c14'); d.f(.85, 1.05, w - 1.7, .07, '#8a6a48'); for (const y of [1.45, 1.87, 2.29]) { d.f(.9, y, w - 1.8, .04, '#6a4a30'); for (let x = 1.05; x < w - 1.1; x += .2) if (d.R() < .8) d.f(x, y + .04, .09, .2 + d.R() * .12, ['#c8a040', '#3da35a', '#a83a2a', '#e8e0c8'][(d.R() * 4) | 0]); }
  d.f(w / 2 - .06, 0, .12, 3.0, '#141416');
  d.f(.4, mid - .06, w - .8, .015, '#1c1c1e'); for (let x = .5; x < w - .4; x += .42) { d.el(x, mid - .13, .045, .06, '#ffd98a'); d.lit(x - .1, mid - .23, .2, .2, 'rgba(255,220,150,1)'); }
  grime(d, w, h, .3);
}
/* el bloque de la esquina de la calle 16: nv ventanas (0: culata sin vanos) */
const pTrigal = vent => function (d, w, h) {
  d.f(0, -1, w, h + 1, '#8f8c84'); d.n(0, 0, w, h, 5, ['rgba(40,38,34,.10)', 'rgba(230,226,214,.08)'], .06, .3);
  const lo = 2.7, sl = Math.min(4.25, h - 1.6);
  /* piso alto de concreto renegrido por la lluvia, con sus chorreras */
  d.f(0, sl, w, h - sl, '#55524c'); d.n(0, sl, w, h - sl, 6, ['rgba(20,20,18,.16)', 'rgba(120,130,96,.10)'], .08, .4);
  for (let k = 0; k < w * 2.2; k++) { const x = d.R() * w, l = .3 + d.R() * 1.2; d.g(x, sl - l * .3, .05 + d.R() * .12, l, 'rgba(24,24,20,.5)', 'rgba(24,24,20,0)'); }
  d.f(0, sl - .08, w, .2, '#3e3c38'); d.f(0, sl - .13, w, .06, 'rgba(60,84,40,.5)'); d.f(0, h - .22, w, .22, '#3a3834'); d.scr(w * .52, sl + .4, Math.min(2.2, w * .3), 1.1, 2, 'rgba(210,210,200,.5)');
  /* zócalo negro, ventanas de reja blanca y la puerta del 12-65 */
  d.f(0, -1, w, lo + 1, '#232427'); d.n(0, 0, w, lo, 4, ['rgba(255,255,255,.04)', 'rgba(0,0,0,.2)'], .05, .3);
  if (vent) { const nv = Math.max(2, Math.round(w / 4)), bw = w / nv;
    for (let k = 0; k < nv; k++) { const x = (k + .5) * bw + (k === 0 ? -.4 : 0); d.f(x - .78, 1.82, 1.56, 2.06, '#7d7a72'); d.f(x - .7, 1.9, 1.4, 1.9, '#1a1b1d'); d.bars(x - .7, 1.9, 1.4, 1.9, '#d8d6ce', .14); for (const y of [2.35, 2.85, 3.3]) d.f(x - .7, y, 1.4, .035, '#d8d6ce'); }
    { const x = bw * .98; d.f(x, 0, .95, 2.3, '#101112'); d.bars(x, 0, .95, 2.3, '#cfcdc6', .12); d.t('12-65', x + .47, 2.48, .11, '#d8d6ce', { mw: .8 }); } }
  d.scr(w * .2, .3, w * .6, 1.3, Math.round(w / 3), 'rgba(150,150,150,.35)'); d.g(0, -1, w, 1.5, 'rgba(70,66,56,0)', 'rgba(70,66,56,.45)');
};
const CASA = { az: '#1f7f93', am: '#efb42c', md: '#5a3b24' };
function pCasa(d, w, h) {
  d.f(0, -1, w, h + 1, '#efede6'); wallTex(d, 0, 0, w, h); const mid = 2.9, nb = Math.max(3, Math.round(w / 3.2)), bw = w / nb, hp = h - mid - 1.0;
  /* zócalo turquesa y sombra del alero */
  d.f(0, -1, w, 1.75, CASA.az); d.f(0, .75, w, .06, '#17606f'); d.g(0, h - .8, w, .8, 'rgba(0,0,0,.3)', 'rgba(0,0,0,0)');
  /* piso alto: puertas-ventana azules tras el corredor de chambranas amarillas */
  d.f(0, mid - .08, w, .2, CASA.md); d.f(0, mid + .12, w, .04, 'rgba(0,0,0,.25)');
  for (let k = 0; k < nb; k++) { const x = (k + .5) * bw; d.f(x - .55, mid + .12, 1.1, hp + .08, '#f8f6ee'); d.f(x - .47, mid + .12, .94, hp, CASA.az); for (const xx of [x - .43, x + .03]) { d.f(xx, mid + .2, .4, hp * .42, '#27909f'); d.f(xx, mid + .26 + hp * .42, .4, hp * .5, '#16323a'); } if (k % 2) d.lit(x - .47, mid + .26 + hp * .42, .94, hp * .5, 'rgba(255,224,160,.5)'); }
  d.f(0, mid + 1.02, w, .07, CASA.am); d.f(0, mid + .16, w, .05, CASA.am); for (let x = .08; x < w; x += .16) d.f(x, mid + .2, .045, .84, CASA.am); for (let k = 0; k <= nb; k++) d.f(clamp(k * bw - .07, 0, w - .14), mid + .12, .14, h - mid - .12, CASA.am);
  /* planta baja: portón de madera y ventanas de reja */
  for (let k = 0; k < nb; k++) { const x = (k + .5) * bw; if (k === (nb >> 1)) { d.f(x - .75, 0, 1.5, 2.45, CASA.az); d.f(x - .65, 0, 1.3, 2.35, CASA.md); d.f(x - .02, 0, .04, 2.35, '#2a1a10'); continue; } d.f(x - .72, .82, 1.44, 1.62, CASA.az); d.gl(x - .62, .92, 1.24, 1.42, { c0: '#75888c', c1: '#28343a', m: .62, fr: '#f8f6ee', lit: k === 0 ? 'rgba(255,224,160,.6)' : null }); d.bars(x - .62, .92, 1.24, 1.42, '#16323a', .155); }
  d.scr(0, 0, w, .7, Math.round(w / 3), 'rgba(240,240,240,.5)'); d.g(0, -1, w, 1.3, 'rgba(50,46,40,0)', 'rgba(50,46,40,.3)');
}
function pNoPase(d, w, h) { d.f(0, 0, w, h, '#f2f2ee'); const r = w * .4, cy = h - r - .06; d.el(w / 2, cy, r, r, '#d3271d'); d.f(w * .2, cy - .035, w * .6, .07, '#ffffff'); d.t('NO', w / 2, cy + r * .5, r * .3, '#ffffff', { wt: '900' }); d.t('PASE', w / 2, cy - r * .52, r * .3, '#ffffff', { wt: '900' }); d.t('CALLE PEATONAL', w / 2, .1, .06, '#1a1a1c', { mw: w - .08, wt: '900' }); }
function pAlmuerzos(d, w, h) { d.f(0, 0, w, h, '#f6d21e'); d.f(0, h * .68, w, h * .32, '#d3271d'); d.t('ALMUERZOS', w / 2, h * .84, h * .17, '#fff6c8', { mw: w - .2, wt: '900' }); d.t('$ 14.000', w / 2, h * .44, h * .22, '#c8201a', { mw: w - .4, wt: '900' }); d.t('EJECUTIVOS · ESPECIALES', w / 2, h * .14, h * .08, '#1a1a1c', { mw: w - .2 }); }

/* el quiosco blanco de teja: al frente la ventanilla y el aviso; atrás, la puerta de servicio */
const pKiosko = back => function (d, w, h) {
  d.f(0, -1, w, h + 1, '#f1efe8'); wallTex(d, 0, 0, w, h); d.f(0, h - .46, w, .46, '#b3261f'); d.f(0, h - .5, w, .05, 'rgba(0,0,0,.3)'); d.f(0, -1, w, 1.3, '#d9d5ca');
  if (back) { d.f(w * .5 - .5, 0, 1.0, 2.0, '#7a2a20'); d.f(w * .5 - .4, .15, .8, 1.7, '#8a3428'); d.gl(.35, 1.25, .8, .6, { c0: '#5a6a72', c1: '#1c2428', m: .4, fr: '#7a2a20' }); d.scr(w * .55, .2, w * .4, .9, 2, 'rgba(60,60,70,.45)'); }
  else { d.t('RUMIS ALAS', w / 2, h - .23, .25, '#fff4dc', { mw: w - .5, wt: '900', lit: '#fff0c8' });
    d.f(.27, .86, 2.26, .98, '#6a4428'); d.g(.35, .95, 2.1, .81, '#3a2c24', '#15100e'); d.lit(.35, .95, 2.1, .81, 'rgba(255,214,150,.85)'); d.f(.35, 1.5, 2.1, .03, '#8a6a48'); for (let x = .45; x < 2.35; x += .17) if (d.R() < .8) d.f(x, 1.53, .08, .13 + d.R() * .08, ['#c8a040', '#a83a2a', '#e8e0c8', '#3da35a'][(d.R() * 4) | 0]);
    d.f(.2, .84, 2.4, .08, '#8a6a48'); d.f(.5, .16, 1.8, .52, '#1c1c1e'); d.t('ALITAS · PARRILLA', 1.4, .42, .13, '#f6d23a', { mw: 1.6, wt: '700' });
    d.f(w - .82, 0, .66, 1.98, '#7a2a20'); d.f(w - .75, .12, .52, 1.74, '#8a3428'); }
  d.g(0, -1, w, 1.3, 'rgba(50,46,40,0)', 'rgba(50,46,40,.3)');
};
function pBiciAviso(d, w, h) { d.f(0, 0, w, h, '#f4f4f0'); d.f(0, 0, w, .03, '#1f4fb0'); d.el(.3, h / 2, .11, .11, '#1f4fb0'); d.el(.3, h / 2, .06, .06, '#f4f4f0'); d.t('Sistema de Bicicletas Públicas', w / 2 + .18, h / 2, .19, '#1c2a5a', { mw: w - .9, wt: '700' }); }
function pBiciPanel(d, w, h) {
  d.f(0, 0, w, h, '#f4f4f0'); d.f(0, h - .3, w, .3, '#1f4fb0'); d.t('CONDICIONES DE USO', w / 2, h - .15, .09, '#ffffff', { mw: w - .16, wt: '700' });
  for (let k = 0; k < 6; k++) d.f(.1, h - .46 - k * .09, (w - .2) * (.6 + d.R() * .4), .03, '#9aa0a8');
  d.f(.1, .5, w - .2, h - 1.56, '#e6ecf2'); for (let k = 0; k < 5; k++) { d.f(.1, .58 + k * .12, w - .2, .015, '#b8c2cc'); d.f(.18 + k * .2, .5, .015, h - 1.56, '#b8c2cc'); } d.poly([[.2, .62], [.5, .7], [.72, .98], [1.0, 1.02], [1.0, 1.06], [.7, 1.02], [.48, .74], [.2, .66]], '#1f4fb0'); d.el(.5, .72, .04, .04, '#d3271d'); d.el(1.0, 1.04, .04, .04, '#d3271d');
  d.scr(.05, .05, w - .1, .5, 2, 'rgba(30,30,40,.75)'); d.scr(.2, .6, w - .4, .5, 1, 'rgba(40,60,160,.5)');
}
/* el muro bajo de la matera, de bloque gris, rayado */
function pMurete(d, w, h) {
  d.f(0, -1, w, h + 1, '#8a877f'); d.n(0, 0, w, h, 6, ['rgba(40,38,34,.12)', 'rgba(230,226,214,.08)'], .05, .25); for (let y = .19; y < h; y += .19) d.f(0, y, w, .012, 'rgba(40,38,34,.35)'); for (let x = 0, r = 0; x < w; x += .2, r++) d.f(x, (r % 4) * .19, .012, .19, 'rgba(40,38,34,.3)');
  d.f(0, h - .07, w, .07, '#9d9a92'); d.g(0, -1, w, 1.25, 'rgba(50,70,36,0)', 'rgba(50,70,36,.4)');
  d.scr(.3, .08, w * .3, h - .2, 3, 'rgba(24,24,28,.8)'); d.scr(w * .36, .1, w * .22, h - .22, 2, 'rgba(200,44,40,.7)'); d.scr(w * .62, .08, w * .32, h - .2, 3, 'rgba(34,54,150,.7)'); d.scr(w * .1, .1, w * .8, h - .3, 2, 'rgba(236,236,230,.5)');
}

/* ───────── antes de levantar la ciudad ───────── */
export function prepEncuentro() {
  if (!W.ways || !W.cellPT || !T.X) return;
  /* el paseo del mapa: lo adoquina este módulo, no la ciudad */
  let way = null, bd = 5; W.ways.forEach(P => { if (P.cls !== 5 || P.hw < 2) return; for (let k = 0; k < P.length; k += 2) { const d = Math.hypot(P[k] - 3211, P[k + 1] - 3036); if (d < bd) { bd = d; way = P; } } });
  if (!way) return; way.park = 1; const A = ENC.ax = axis(way);
  /* secciones cada dos metros, desde donde el eje se aparta del cerramiento de la vía hasta el andén de la calle 15 */
  let s0 = 0; { let bd = 1e9; for (let s = 0; s < A.tot * .6; s += .5) { const d = railDist(...A.at(s)); if (d < bd) { bd = d; s0 = s; } } }   /* donde el paseo del mapa cruza la vía */
  while (s0 < A.tot && railDist(...A.at(s0)) < RAIL + .6) s0 += .5; const s1 = A.tot - 3.4;
  for (let s = s0; s < s1 + 1e-6; s = Math.min(s + 2, s1) === s ? s1 + 1 : Math.min(s + 2, s1)) { let oN = ON, oS = OS; while (oN > -.5 && railDist(...A.at(s, oN)) < RAIL) oN -= .25; while (oS > 1 && railDist(...A.at(s, -oS)) < RAIL) oS -= .25; ENC.sec.push({ s, oN, oS }); }
  ENC.s0 = s0; ENC.s1 = s1;
  W.bPlain = W.bPlain || new Map(); const B = (x, y) => findBld(x, y, 6), I = ENC.ids;
  I.trigal = fix(B(3179, 3039), 6.6, [112, 110, 104], 0); I.baladar = fix(B(3190, 3035), 7.6, [150, 44, 38], 0); I.flores = fix(B(3198, 3034), 7.2, [226, 120, 52], 0); I.eje = fix(B(3206, 3020), 7, [52, 104, 150], 0);
  I.estanque = fix(B(3214, 3024), 5.4, [132, 182, 214], 0); I.blanco = fix(B(3221, 3016), 6.6, [232, 230, 222], 0); I.tikuna = fix(B(3231, 3017), 5, [236, 234, 228], 0);
  /* la casa del costado norte: blanca, de dos pisos, con cubierta de teja de barro a cuatro aguas (el mapa la traía rosada y de azotea) */
  { const b = I.casa = B(3232, 3045); if (b >= 0) { W.bZ1[b] += 8 - W.bH[b]; W.bH[b] = 8; W.bKind[b] = 0; W.bRect[b] = 1; W.bRoofT[b] = 3; W.bAttr[b] = (W.bAttr[b] & 248) | 3 | 16;   /* a cuatro aguas (gfx/style.js lee la forma de los tres bits bajos) */ W.bRGB[b * 3] = 238; W.bRGB[b * 3 + 1] = 236; W.bRGB[b * 3 + 2] = 228; } }
  face(I.tikuna, 3230.3, 3021.5, [pTikuna, pNina], { cut: [0, .5, 1] }); face(I.tikuna, 3234.2, 3014.8, pTikuna, { lo: .85 });
  face(I.blanco, 3222.5, 3026.5, pBlanco, { awn: [[.25, 5.2, 3.05, 1.15, 'teja']] }); face(I.estanque, 3214.5, 3030.3, pEstanque); face(I.eje, 3207.3, 3033.5, pEje);
  face(I.flores, 3199, 3037.3, pFlores, { awn: [[2.85, 5.45, 2.75, .9, 'teja']] }); face(I.flores, 3194.3, 3037.3, pFloresLado, { lo: .8 }); face(I.baladar, 3188.5, 3037, pBaladar, { awn: [[.3, 5.8, 3.2, 1.6, 'lona']] });
  face(I.trigal, 3180.8, 3044.8, pTrigal(1)); face(I.trigal, 3171.5, 3043.3, pTrigal(1), { lo: .85 }); face(I.trigal, 3185.5, 3038.5, pTrigal(0), { lo: .7 });
  face(I.casa, 3230.5, 3035.8, pCasa, { dz: -2.3 }); face(I.casa, 3238.5, 3044.3, pCasa, { dz: -2.3, lo: .8 }); face(I.casa, 3233.5, 3054.5, pCasa, { dz: -2.3, lo: .8 }); face(I.casa, 3225.5, 3046, pCasa, { dz: -2.3, lo: .8 });
  /* los demás muros de estos edificios quedan lisos, sin las ventanas genéricas */
  for (const k in I) if (I[k] >= 0) W.bPlain.set(I[k], -1);
  /* antejardín de la casa: la casa no va paralela al paseo, pero su reja sí; y el rincón que queda hasta el andén de la calle 15 se adoquina
     (el mapa deja la casa a cuatro metros del andén, y en la calle llega hasta él) */
  const extra = [];
  if (I.casa >= 0) { const R = ringOf(I.casa), n = R.P.length, k = edgeNear(I.casa, 3230.5, 3035.8), a = R.P[R.ccw ? k : (k + 1) % n], b = R.P[R.ccw ? (k + 1) % n : k], ne = R.P[R.ccw ? (k + 2) % n : (k + n - 1) % n];
    const ra = A.near(a[0], a[1]), rb = A.near(b[0], b[1]), Pw = A.at(ra[1], FO).slice(0, 2), Pe = A.at(rb[1], FO).slice(0, 2);
    ENC.casa = { a, b, ne, nw: R.P[R.ccw ? (k + n - 1) % n : (k + 2) % n], Pw, Pe, sa: ra[1], sb: rb[1] }; ENC.fore = [Pw, Pe, b, a];
    ENC.apron = [A.at(rb[1] - .3, ON - .3).slice(0, 2), A.at(s1, ON - .3).slice(0, 2), [and15(3031), 3031], [and15(ne[1]), ne[1]], ne, b, Pe]; extra.push(ENC.fore, ENC.apron); }
  /* terraza de Baladar; y que nada crezca sobre el adoquín */
  const strip = ENC.sec.map(q => A.at(q.s, q.oN).slice(0, 2)).concat(ENC.sec.slice().reverse().map(q => A.at(q.s, -q.oS).slice(0, 2)));
  ENC.terr = [[3186.1, 3042.7], [3194.7, 3039.7], [3194.1, 3034.9], [3191.4, 3035.4], [3191.4, 3036.4], [3185.4, 3037.4]]; extra.push(ENC.terr);
  talud(A, extra);
  W.noWild = (W.noWild || []).concat([strip], extra, ENC.lawn ? [ENC.lawn] : []);
  for (let j = Math.floor(3000 / 60); j <= Math.floor(3075 / 60); j++) for (let i = Math.floor(3150 / 60); i <= Math.floor(3260 / 60); i++) { const ci = j * W.lx + i, P = W.cellPT[ci]; if (!P) continue; const keep = [];
    for (let k = 0; k < P.length; k += 2) { const r = A.near(P[k], P[k + 1]); if ((r[1] > s0 - 1 && r[1] < A.tot - .5 && r[0] < ON + .6 && r[0] > -OS) || extra.some(Q => inQ(Q, P[k], P[k + 1]))) continue; keep.push(P[k], P[k + 1]); } W.cellPT[ci] = keep; }
  siembra(A);
  ENC.ready = true;
}

/* ───────── texturas ───────── */
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
function textures() {
  const speck = (c, w, h, n, cols, R, s0, s1) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; const s = s0 + R() * (s1 - s0); c.fillRect(R() * w, R() * h, s, s); } };
  /* adoquín de arcilla en espina de pescado */
  const ladr = rep(tex(256, 256, (c, w) => { const R = rnd(123), n = 16, s = w / n, T2 = ['#9a5a44', '#8a4e3c', '#a8664e', '#7c4636', '#b07258', '#94523e']; c.fillStyle = '#4a3028'; c.fillRect(0, 0, w, w);
    const br = (x, y, bw, bh) => { c.fillStyle = T2[(R() * T2.length) | 0]; for (const ox of [0, -n, n]) for (const oy of [0, -n, n]) c.fillRect((x + ox) * s + .7, (y + oy) * s + .7, bw * s - 1.4, bh * s - 1.4); };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const r = (((i - j) % 4) + 4) % 4; if (r === 0) br(i, j, 2, 1); else if (r === 2) br(i, j - 1, 1, 2); }
    speck(c, w, w, 900, ['rgba(30,22,20,.16)', 'rgba(210,190,170,.08)'], R, 2, 6); for (let k = 0; k < 5; k++) { const x = R() * w, y = R() * w, g = c.createRadialGradient(x, y, 2, x, y, 30 + R() * 50); g.addColorStop(0, 'rgba(30,24,22,.2)'); g.addColorStop(1, 'rgba(30,24,22,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); } }));
  /* teja de barro de los aleros: canales a lo largo de la pendiente */
  const teja = rep(tex(128, 128, (c, w, h) => { const R = rnd(131); c.fillStyle = '#9a4e36'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { const g = c.createLinearGradient(x, 0, x + 16, 0); g.addColorStop(0, 'rgba(50,20,12,.5)'); g.addColorStop(.3, 'rgba(210,120,84,.35)'); g.addColorStop(.7, 'rgba(120,56,36,.1)'); g.addColorStop(1, 'rgba(50,20,12,.5)'); c.fillStyle = g; c.fillRect(x, 0, 16, h); } for (let y = 0; y < h; y += 32) { c.fillStyle = 'rgba(40,16,10,.35)'; c.fillRect(0, y, w, 2); } speck(c, w, h, 300, ['rgba(40,30,24,.2)', 'rgba(70,90,50,.14)'], R, 2, 6); }));
  /* baldosa del antejardín */
  const bald = rep(tex(128, 128, (c, w, h) => { const R = rnd(139); c.fillStyle = '#b6906e'; c.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { c.fillStyle = ['#b98e6a', '#ad8462', '#c29a78', '#a67c5c'][(R() * 4) | 0]; c.fillRect(i * 32 + 1, j * 32 + 1, 30, 30); } speck(c, w, h, 300, ['rgba(40,30,24,.14)'], R, 1, 4); }));
  /* prado del talud */
  const pasto = rep(tex(256, 256, (c, w, h) => { const R = rnd(151); c.fillStyle = '#5a8c44'; c.fillRect(0, 0, w, h); speck(c, w, h, 4200, ['rgba(30,62,20,.2)', 'rgba(150,182,92,.16)', 'rgba(84,120,52,.18)', 'rgba(196,188,110,.07)'], R, 1, 4);
    for (let k = 0; k < 7; k++) { const x = 40 + R() * (w - 80), y = 40 + R() * (h - 80), g = c.createRadialGradient(x, y, 2, x, y, 24 + R() * 16); g.addColorStop(0, k % 3 ? 'rgba(36,70,28,.2)' : 'rgba(150,170,90,.15)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } }));
  return { ladr, teja, bald, pasto };
}

/* ───────── construcción ───────── */
export function buildEncuentro() {
  if (!ENC.ready) return;
  /* el suelo que de verdad se ve: junto a la vía el terreno se dibuja con malla de 6 m y queda hasta 30 cm por encima de la cota lógica;
     todo lo de esta calle (adoquín, prado, mobiliario) se apoya en el más alto de los dos */
  const gt = (x, y) => Math.max(gz(x, y), gzDraw(x, y));
  const TX = textures(), std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .9, metalness: 0 }, o)), dr = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }, A = ENC.ax;
  const M = { piso: std(Object.assign({ map: TX.ladr, emissive: 0xffd9a8, emissiveMap: TX.ladr, emissiveIntensity: 0 }, dr)), bald: std(Object.assign({ map: TX.bald }, dr)), teja: std({ map: TX.teja, side: THREE.DoubleSide }), lona: std({ color: 0x1b1b1e, side: THREE.DoubleSide, roughness: .8 }),
    poste: std({ color: 0x21412e, roughness: .6, metalness: .2 }), madera: std({ color: 0x5c4634 }), cable: std({ color: 0x18181a }), blanco: std({ color: 0xefede6 }), turq: std({ color: 0x1f7f93 }), azul: std({ color: 0x2a5fc0 }), amar: std({ color: 0xefb42c }), negro: std({ color: 0x1c1c1e, roughness: .6 }),
    acero: std({ color: 0xb9bcc0, roughness: .5, metalness: .4 }), carpa: std({ color: 0xf2f0ea, side: THREE.DoubleSide }), rojo: std({ color: 0xc8322a, side: THREE.DoubleSide }), verde: std({ color: 0x2f8a4a, side: THREE.DoubleSide }), silla: std({ color: 0xf0742a }), mesa: std({ color: 0x3a2c22 }),
    pasto: std(Object.assign({ map: TX.pasto, roughness: .96 }, dr)), muro: std({ color: 0x8a877f }) };
  M.piso.userData.night = .3;
  const BOM = [0xff4a3a, 0xffd23a, 0x4ad06a, 0x4a8cff, 0xffe9c0].map(c => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: .4, emissive: c, emissiveIntensity: 0 }); m.userData.night = 2.6; return m; });
  const out = [], parts = new THREE.Group(), Q = [], Bt = new Buf(), Bl = new Buf();
  /* 1. dónde cuelga cada fachada, y sus aleros */
  for (const f of ENC.fac) {
    const R0 = ringOf(f.b); let a = R0.P[f.k], b = R0.P[(f.k + 1) % R0.P.length]; if (!R0.ccw) { const t = a; a = b; b = t; }
    const ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey) || 1, tx = ex / l, ty = ey / l, nx = ty, ny = -tx, o = f.o, zt = W.bZ1[f.b] + (o.dz || 0);
    const zs = (gt(a[0] + nx * 1.2, a[1] + ny * 1.2) + gt(b[0] + nx * 1.2, b[1] + ny * 1.2)) / 2, paints = Array.isArray(f.paint) ? f.paint : [f.paint], cut = o.cut || [0, 1];
    paints.forEach((paint, i) => { const u0 = cut[i] * l, u1 = cut[i + 1] * l; Q.push({ p0: [a[0] + tx * u0 + nx * .14, a[1] + ty * u0 + ny * .14], p1: [a[0] + tx * u1 + nx * .14, a[1] + ty * u1 + ny * .14], z0: zs, z1: zt, paint, below: .8, w: u1 - u0, h: zt - zs, k: o.lo }); });
    for (const [x0, x1, y, dp, key] of o.awn || []) { const p = (u, dd, zz) => [a[0] + tx * u + nx * dd, a[1] + ty * u + ny * dd, zz], bf = key === 'teja' ? Bt : Bl; bf.quad(p(x0, dp, zs + y - dp * .34), p(x1, dp, zs + y - dp * .34), p(x1, .1, zs + y), p(x0, .1, zs + y), [0, 0, (x1 - x0) / 1.3, 0, (x1 - x0) / 1.3, 1, 0, 1]);
      if (key === 'lona') for (const u of [x0 + .1, x1 - .1]) beam(parts, p(u, dp - .05, zs - .1), p(u, dp - .05, zs + y - dp * .34), .06, .06, M.negro); }
  }
  { const m = Bt.mesh(M.teja, 1); if (m) out.push(m); const m2 = Bl.mesh(M.lona, 1); if (m2) out.push(m2); }

  /* 2. el adoquín: la calle, la terraza de Baladar y el antejardín de la casa */
  { const B = new Buf(), uvf = (x, y) => [(x + y) * .33, (x - y) * .33], S = ENC.sec.map(q => [-q.oS, -q.oS * .5, 0, q.oN * .5, q.oN].map(o => { const p = A.at(q.s, o); return [p[0], p[1], gt(p[0], p[1]) + .07]; }));
    for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < 4; j++) { const a = S[i][j], b = S[i + 1][j], c = S[i + 1][j + 1], e = S[i][j + 1], ua = uvf(a[0], a[1]), ub = uvf(b[0], b[1]), uc = uvf(c[0], c[1]), ue = uvf(e[0], e[1]); B.quad(a, b, c, e, [ua[0], ua[1], ub[0], ub[1], uc[0], uc[1], ue[0], ue[1]]); }
    drape(B, ENC.terr, [], .07, uvf, 4, gt); if (ENC.apron) drape(B, ENC.apron, [], .06, uvf, 2, gt);
    /* la plazoleta del talud y el sendero que lleva al pie de la escalera del puente */
    if (ENC.plaz) { drape(B, ENC.plaz, [], .09, uvf, 2, gt); const D = [], pts = ENC.path, hw = 1.25;
      for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let q = k ? 1 : 0; q <= n; q++) D.push([lerp(a[0], b[0], q / n), lerp(a[1], b[1], q / n)]); }
      const R = D.map((p, k) => { const a = D[Math.max(0, k - 1)], b = D[Math.min(D.length - 1, k + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; return [[p[0] + ty / l * hw, p[1] - tx / l * hw], [p[0], p[1]], [p[0] - ty / l * hw, p[1] + tx / l * hw]].map(q => [q[0], q[1], gt(q[0], q[1]) + .09]); });
      for (let k = 0; k < R.length - 1; k++) for (let j = 0; j < 2; j++) { const P4 = [R[k][j], R[k + 1][j], R[k + 1][j + 1], R[k][j + 1]], U = P4.map(p => uvf(p[0], p[1])); B.quad(P4[0], P4[1], P4[2], P4[3], [U[0][0], U[0][1], U[1][0], U[1][1], U[2][0], U[2][1], U[3][0], U[3][1]]); } }
    const m = B.mesh(M.piso, 0, 2); if (m) out.push(m); }
  /* el prado del talud, por debajo del adoquín: siempre pintado, porque la foto aérea trae ahí el asfalto de la avenida de verdad */
  if (ENC.lawn) { const B = new Buf(); drape(B, ENC.lawn, [], .05, (x, y) => [x / 7, y / 7], 2, gt);   /* malla fina: el terreno sube medio metro al llegar a la plataforma */ const m = B.mesh(M.pasto, 0, 1); if (m) out.push(m); }

  /* 3. guirnaldas de bombillos, en zigzag entre postes de los dos costados */
  { const HP = 5.3, PN = [30.5, 39.5, 48.5, 57.5, 66.5, 75.5, 84.5], PS = [35, 44, 53, 62, 71, 80], top = [], pole = (s, o) => { if (s < ENC.s0 + 1 || s > ENC.s1) return null; const p = A.at(s, o), z = gt(p[0], p[1]); cyl(parts, p, z - .2, .06, .045, HP + .2, M.poste, 6); return [p[0], p[1], z + HP - .08]; };
    for (let k = 0; k < PN.length; k++) { top.push(pole(PN[k], ON - .25)); if (k < PS.length) top.push(pole(PS[k], -3.25)); }
    const sph = new THREE.SphereGeometry(.075, 6, 5); let nb = 0;
    for (let k = 0; k < top.length - 1; k++) { const a = top[k], b = top[k + 1]; if (!a || !b) continue; const NS = 8, P = []; for (let q = 0; q <= NS; q++) { const t = q / NS; P.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t) - .5 * 4 * t * (1 - t)]); }
      for (let q = 0; q < NS; q++) beam(parts, P[q], P[q + 1], .022, .022, M.cable, false);
      for (let q = 1; q < NS; q++) { const m = new THREE.Mesh(sph, BOM[nb++ % BOM.length]); m.position.set(P[q][0], P[q][2] - .1, -P[q][1]); m.updateMatrix(); m.matrixAutoUpdate = false; parts.add(m); } } }

  /* 4. postes de la luz, de madera, con sus cables, por el costado sur */
  { let prev = null; for (const s of [33.5, 59.5, 82.5]) { const p = A.at(s, -2.95), z = gt(p[0], p[1]); cyl(parts, p, z - .3, .15, .1, 8.8, M.madera, 8); box(parts, p, z + 7.9, 1.7, .09, .09, [-p[3], p[2]], M.madera); const tp = [p[0], p[1], z];
      if (prev) for (const [o, h] of [[-.7, 7.95], [0, 7.95], [.7, 7.95], [0, 6.9]]) { const a = [prev[0] - prev[4] * o, prev[1] + prev[3] * o, prev[2] + h], b = [p[0] - p[3] * o, p[1] + p[2] * o, z + h], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 - .45]; beam(parts, a, mid, .03, .03, M.cable, false); beam(parts, mid, b, .03, .03, M.cable, false); }
      prev = [p[0], p[1], z, p[2], p[3]]; void tp; } }

  /* 5. la casa de teja: reja de pilares azules y amarillos sobre murete blanco de zócalo turquesa, portón de arco, carpa y pasacalle */
  if (ENC.casa) { const c = ENC.casa, Pw = c.Pw, Pe = c.Pe, L = Math.hypot(Pe[0] - Pw[0], Pe[1] - Pw[1]), t = [(Pe[0] - Pw[0]) / L, (Pe[1] - Pw[1]) / L], n = [t[1], -t[0]] /* hacia la calle */, F = (u, o) => [Pw[0] + t[0] * u + n[0] * (o || 0), Pw[1] + t[1] * u + n[1] * (o || 0)], nbay = Math.max(3, Math.round(L / 2.6)), bw = L / nbay, gate = nbay - 2;
    const run = (pa, pb, gateBay, bays) => { const l = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]), dir = [(pb[0] - pa[0]) / l, (pb[1] - pa[1]) / l], bl = l / bays, P = u => [pa[0] + dir[0] * u, pa[1] + dir[1] * u];
      for (let k = 0; k <= bays; k++) { const p = P(k * bl), z = gt(p[0], p[1]) - .2; box(parts, p, z, .36, .36, 1.25, dir, M.azul); box(parts, p, z + 1.25, .36, .36, 1.1, dir, M.amar); box(parts, p, z + 2.35, .46, .46, .1, dir, M.azul); }
      for (let k = 0; k < bays; k++) { if (k === gateBay) continue; const p = P((k + .5) * bl), z = gt(p[0], p[1]); box(parts, p, z - .3, bl - .36, .2, .65, dir, M.turq); box(parts, p, z + .35, bl - .36, .18, .6, dir, M.blanco); for (const h of [1.05, 1.95]) box(parts, p, z + h, bl - .36, .04, .04, dir, M.negro, false); for (let u = -bl / 2 + .34; u < bl / 2 - .2; u += .17) box(parts, [p[0] + dir[0] * u, p[1] + dir[1] * u], z + .95, .025, .025, 1.02, dir, M.negro, false); } };
    run(Pw, Pe, gate, nbay); run(c.a, Pw, -1, 1); run(c.b, Pe, -1, 2);
    /* portón de arco */
    { const p = F((gate + .5) * bw), z = gt(p[0], p[1]), R = bw / 2 - .18, m = new THREE.Mesh(new THREE.TorusGeometry(R, .09, 6, 14, Math.PI), M.azul); m.position.set(p[0], z + 2.3, -p[1]); m.rotation.y = Math.atan2(t[1], t[0]); m.castShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; parts.add(m);
      for (let u = -R + .14; u < R; u += .16) box(parts, [p[0] + t[0] * u, p[1] + t[1] * u], z, .03, .03, 2.3 + Math.sqrt(Math.max(0, R * R - u * u)) - .05, t, M.azul, false); box(parts, p, z + 1.1, R * 2, .05, .06, t, M.azul, false); }
    /* antejardín embaldosado, carpa blanca del almuerzo y su pasacalle amarillo colgado de la reja */
    { const B = new Buf(); drape(B, ENC.fore, [], .06, (x, y) => [x / 1.2, y / 1.2], 4, gt); const m = B.mesh(M.bald, 0, 2); if (m) out.push(m); }
    { const p = F(L - 3.4, -2.55), z = gt(p[0], p[1]), m = new THREE.Mesh(new THREE.ConeGeometry(2.25, .95, 4, 1, true), M.carpa); m.position.set(p[0], z + 3.0, -p[1]); m.rotation.y = Math.atan2(t[1], t[0]) + Math.PI / 4; m.castShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; parts.add(m);
      for (const i of [-1, 1]) for (const j of [-1, 1]) cyl(parts, [p[0] + t[0] * 1.5 * i + n[0] * 1.5 * j, p[1] + t[1] * 1.5 * i + n[1] * 1.5 * j], z, .035, .035, 2.56, M.acero, 6); }
    { const u0 = (nbay - 1) * bw + .2, u1 = Math.min(u0 + 2.2, L - .2), p0 = F(u0, .14), p1 = F(u1, .14), z = gt(p0[0], p0[1]) + 1.0; Q.push({ p0, p1, z0: z, z1: z + .95, paint: pAlmuerzos, below: 0, w: u1 - u0, h: .95, k: 2.2 }); } }

  /* 6. la entrada por la calle 15: dos señales de «no pase, calle peatonal» */
  for (const o of [-2.9, 2.9]) { const p = A.at(ENC.s1 - .6, o), z = gt(p[0], p[1]), e = [p[2], p[3]], s = [-p[3], p[2]], w = .72; cyl(parts, p, z - .2, .04, .04, 3.0, M.acero, 6);
    const c0 = [p[0] + e[0] * .06, p[1] + e[1] * .06], p0 = [c0[0] - s[0] * w / 2, c0[1] - s[1] * w / 2], p1 = [c0[0] + s[0] * w / 2, c0[1] + s[1] * w / 2]; Q.push({ p0, p1, z0: z + 1.85, z1: z + 2.8, paint: pNoPase, below: 0, w, h: .95, k: 4 }); box(parts, [p[0] + e[0] * .035, p[1] + e[1] * .035], z + 1.85, .03, w, .95, e, M.acero, false); }

  /* 7. vida de la calle: parasoles y mesas en la terraza de Baladar y en los puestos del costado norte */
  const parasol = (x, y, k) => { const z = gt(x, y) + .07, m = new THREE.Mesh(new THREE.ConeGeometry(1.45, .5, 8, 1, true), M[k]); m.position.set(x, z + 2.4, -y); m.rotation.y = x; m.castShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; parts.add(m); cyl(parts, [x, y], z, .03, .03, 2.45, M.acero, 6, false); cyl(parts, [x, y], z + .68, .42, .42, .05, M.mesa, 10, false);
    for (const a of [.6, 2.7, 4.8]) { const q = [x + Math.cos(a + x) * .78, y + Math.sin(a + x) * .78]; box(parts, q, z, .36, .36, .44, [1, 0], M.silla, false); box(parts, [q[0] + Math.cos(a + x) * .17, q[1] + Math.sin(a + x) * .17], z + .44, .36, .05, .4, [-Math.sin(a + x), Math.cos(a + x)], M.silla, false); } };
  parasol(3188.6, 3040.3, 'lona'); parasol(3191.9, 3038.3, 'rojo'); for (const [s, o, k] of [[37, 2.1, 'rojo'], [52.5, 2.3, 'verde'], [63, 2.2, 'rojo']]) { const p = A.at(s, o); parasol(p[0], p[1], k); }

  /* 8. la plazoleta del talud: el quiosco blanco de teja con sus parasoles rojos, la estación de bicicletas públicas y la matera de muro bajo */
  if (ENC.plaz) { const K = A.at(52.3, 10.4), t = [K[2], K[3]], N = [-K[3], K[2]], pt = (c, u, v) => [c[0] + t[0] * u + N[0] * v, c[1] + t[1] * u + N[1] * v];
    /* quiosco: 3,4 × 2,4 m, cubierta a cuatro aguas con caballete; el vuelo de la teja hace de alero sobre la ventanilla */
    { const z = gt(K[0], K[1]) + .05, a = 2.25, b = 1.75, H = 2.35, zr = z + H + .95, Bk = new Buf(), c3 = (u, v, zz) => { const p = pt(K, u, v); return [p[0], p[1], zz]; };
      box(parts, K, z, 3.4, 2.4, H, t, M.blanco);
      const c1 = c3(-a, -b, z + H), c2 = c3(a, -b, z + H), c4 = c3(-a, b, z + H), c5 = c3(a, b, z + H), r1 = c3(-(a - b), 0, zr), r2 = c3(a - b, 0, zr), ul = 2 * a / 1.3;
      Bk.quad(c1, c2, r2, r1, [0, 0, ul, 0, ul * .7, 1, ul * .3, 1]); Bk.quad(c5, c4, r1, r2, [0, 0, ul, 0, ul * .7, 1, ul * .3, 1]); Bk.tri(c2, c5, r2, [0, 0, 2 * b / 1.3, 0, b / 1.3, 1]); Bk.tri(c4, c1, r1, [0, 0, 2 * b / 1.3, 0, b / 1.3, 1]);
      { const m = Bk.mesh(M.teja, 1); if (m) out.push(m); }
      Q.push({ p0: pt(K, -1.7, -1.23), p1: pt(K, 1.7, -1.23), z0: z, z1: z + H, paint: pKiosko(false), below: 0, w: 3.4, h: H, k: 1.6 }, { p0: pt(K, 1.7, 1.23), p1: pt(K, -1.7, 1.23), z0: z, z1: z + H, paint: pKiosko(true), below: 0, w: 3.4, h: H }); }
    for (const [s, o] of [[47.2, 6.1], [51.6, 6.5]]) { const p = A.at(s, o); parasol(p[0], p[1], 'rojo'); }
    /* estación de bicicletas: estructura azul, aviso blanco en el frente, tablero de condiciones y aparcabicis */
    { const C = A.at(47.4, 9.9), z = gt(C[0], C[1]) + .07;
      for (const u of [-2.3, 2.3]) for (const v of [-.85, .85]) cyl(parts, pt(C, u, v), z, .045, .045, 2.5, M.azul, 6);
      box(parts, C, z + 2.5, 4.9, 2.0, .07, t, M.azul); box(parts, pt(C, 0, -1.0), z + 2.5, 4.6, .04, .4, t, M.blanco, false);
      Q.push({ p0: pt(C, -2.3, -1.03), p1: pt(C, 2.3, -1.03), z0: z + 2.5, z1: z + 2.9, paint: pBiciAviso, below: 0, w: 4.6, h: .4, k: 3 }, { p0: pt(C, 2.3, -.97), p1: pt(C, -2.3, -.97), z0: z + 2.5, z1: z + 2.9, paint: pBiciAviso, below: 0, w: 4.6, h: .4, k: 3 });
      box(parts, pt(C, 1.4, .8), z, 1.4, .1, 1.95, t, M.blanco); Q.push({ p0: pt(C, .75, .74), p1: pt(C, 2.05, .74), z0: z + .1, z1: z + 1.9, paint: pBiciPanel, below: 0, w: 1.3, h: 1.8, k: 2.4 }, { p0: pt(C, 2.05, .86), p1: pt(C, .75, .86), z0: z + .1, z1: z + 1.9, paint: pBiciPanel, below: 0, w: 1.3, h: 1.8, k: 1.6 });
      for (let k = 0; k < 4; k++) { const p = pt(C, -1.9 + k * .75, .1); for (const v of [-.3, .3]) box(parts, pt(p, 0, v), z, .04, .04, .78, t, M.acero, false); box(parts, p, z + .78, .04, .64, .04, t, M.acero, false); } }
    /* matera: muro bajo de bloque por el borde norte de la plazoleta, con el prado y las plantas de hoja grande detrás */
    { const a = A.at(43.6, 10.95), b = A.at(55.6, 13.3), l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [d[1], -d[0]] /* hacia la plazoleta */, mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], z = Math.min(gt(a[0], a[1]), gt(b[0], b[1])) - .15, zt = Math.max(gt(a[0], a[1]), gt(b[0], b[1]), gt(mid[0], mid[1])) + .72;
      box(parts, mid, z, l, .3, zt - z, d, M.muro); const o = (p, k) => [p[0] + n[0] * k, p[1] + n[1] * k];
      Q.push({ p0: o(a, .16), p1: o(b, .16), z0: z + .15, z1: zt, paint: pMurete, below: 0, w: l, h: zt - z - .15, k: 1.3 }, { p0: o(b, -.16), p1: o(a, -.16), z0: z + .15, z1: zt, paint: pMurete, below: 0, w: l, h: zt - z - .15 }); } }

  /* 9. el lienzo con todas las fachadas y los avisos */
  const AT = atlas(Q, 2048, 2048), grp = mergeStatic(parts); grp.name = 'calle-encuentro'; for (const m of out) grp.add(m); grp.add(AT.mesh);
  TRK.nightMats = (TRK.nightMats || []).concat([AT.mat, M.piso], BOM); G.scene.add(grp); ENC.group = grp; ENC.canvas = AT.canvas; ENC.scale = AT.scale; ENC.n = Q.length;
}
