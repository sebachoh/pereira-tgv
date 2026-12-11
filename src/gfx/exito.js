/* Éxito de Ciudad Victoria (Pereira): el hipermercado que llena la manzana al oriente de la Plaza Cívica, entre las calles 16 y 14.

   Sobre Street View (abril de 2024 por la calle 16; marzo de 2026 por la carrera 10 y la avenida del Ferrocarril) y la foto de satélite:
   · costado de la plaza (calle 16): zócalo de hormigón que crece hacia el sur porque la calle baja, una faja corrida de vidrio entre machones,
     un friso de chapa blanca y, en medio, el tablero amarillo con el aviso; en la esquina de la carrera 10, un cubo amarillo sobre base gris
     y, a su lado, un mural;
   · esquina de la avenida: otro cuerpo amarillo más alto, con cortinas metálicas abajo, vidrio oscuro arriba y la entrada del parqueadero;
   · costado de la avenida: el parqueadero abierto abajo, muro blanco con remate amarillo y, hacia la calle 14, ladrillo con dos filas de ventanas;
   · carrera 10: una arcada baja de machones de ladrillo, cortinas metálicas y marquesina de hormigón;
   · cubierta: una sola lámina gris de junta alzada, con lucernarios y extractores.
   El mapa lo traía como una nave genérica de 13,5 m. Aquí se oculta y se levanta sobre su mismo contorno; las fachadas van pintadas en un lienzo.
   Los nombres de los locales de la arcada son inventados; el aviso es una aproximación dibujada a mano. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, M as META, gz, gzDraw } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { mergeStatic } from './merge.js';
import { findBld, tex } from './landmarks.js';
import { rnd, fix, atlas } from './pintadas.js';
import { Buf, drape, box, cyl } from './victoria.js';
import { orthoPatch } from './ortho.js';

export const EXI = { ready: false, b: -1 };

/* ───────── medidas ─────────
   El contorno del mapa, en sentido antihorario desde la esquina de la calle 16 con la carrera 10. Lados: 0 calle 16 · 1 y 2 chaflán de la avenida ·
   3 y 4 avenida · 5 oriente · 6 y 7 retranqueo del nororiente · 8 y 9 carrera 10 · 10 retorno · 11 cara norte del cubo. */
const RING = [[3183, 3231], [3172, 3141], [3185, 3139], [3192, 3132], [3284, 3113], [3300, 3111], [3309, 3196], [3290, 3198], [3293, 3222], [3255.5, 3228], [3201, 3236], [3199, 3229]];
const ZR = 1415, ZQ = 1417.2, ZQ2 = 1416.5;      /* cubierta, cubo de la esquina norte y cuerpo de la esquina de la avenida */
const ZS = 1408.4, ZV = 1412.3, ZB = 1394;       /* piso del almacén (pie del vidrio), dintel del vidrio y fondo de los cimientos */
const unit = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l, l]; };
/* tramo del lado k entre las distancias t0 y t1, corrido off metros hacia fuera; devuelve también el rumbo */
const lado = (k, t0, t1, off) => { const a = RING[k], b = RING[(k + 1) % RING.length], d = unit(a, b), o = off || 0, ox = d[1] * o, oy = -d[0] * o; if (t1 === undefined || t1 > d[2]) t1 = d[2]; return [[a[0] + d[0] * t0 + ox, a[1] + d[1] * t0 + oy], [a[0] + d[0] * t1 + ox, a[1] + d[1] * t1 + oy], d]; };
const dentro = (x, y, Q) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if ((Q[i][1] > y) !== (Q[j][1] > y) && x < (Q[j][0] - Q[i][0]) * (y - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]) c = !c; return c; };
const distSeg = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };
const cerca = (x, y, Q, m) => { if (dentro(x, y, Q)) return true; for (let i = 0; i < Q.length; i++) if (distSeg(x, y, Q[i], Q[(i + 1) % Q.length]) < m) return true; return false; };
const treeNear = (x, y, r) => { const li = clamp((x / 60) | 0, 0, W.lx - 1), lj = clamp((y / 60) | 0, 0, W.ly - 1); for (let j = Math.max(0, lj - 1); j <= Math.min(W.ly - 1, lj + 1); j++) for (let i = Math.max(0, li - 1); i <= Math.min(W.lx - 1, li + 1); i++) { const P = W.cellPT[j * W.lx + i]; if (P) for (let k = 0; k < P.length; k += 2) if (Math.hypot(P[k] - x, P[k + 1] - y) < r) return true; } return false; };
const forceTree = (x, y, h, sp) => { x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; const ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); (W.forceTree = W.forceTree || new Map()).set(Math.round(x * 2) + '_' + Math.round(y * 2), { sp, h }); };

/* ───────── antes de levantar la ciudad ───────── */
export function prepExito() {
  if (!W.cellPT || !W.bHide) return;
  const b = findBld(3240, 3185, 30); if (b < 0 || W.bR[b] < 60) return; W.bHide[b] = 1; EXI.b = b;
  /* el anexo de la esquina de la calle 14: amarillo, como el resto */
  { const a = findBld(3309, 3147, 8); if (a >= 0 && a !== b) fix(a, 0, [226, 186, 52], 0); }
  /* árboles del mapa que caen dentro del edificio */
  for (let j = Math.floor(3100 / 60); j <= Math.floor(3245 / 60); j++) for (let i = Math.floor(3160 / 60); i <= Math.floor(3320 / 60); i++) { const ci = j * W.lx + i, T0 = W.cellPT[ci]; if (!T0) continue; const keep = []; for (let k = 0; k < T0.length; k += 2) if (!cerca(T0[k], T0[k + 1], RING, 2.5)) keep.push(T0[k], T0[k + 1]); W.cellPT[ci] = keep; }
  /* palmas reales del andén de la calle 16 */
  for (let t = 22, k = 0; t < 76; t += 9, k++) { if (Math.abs(t - 46) < 4) continue; const p = lado(0, t, t, 4.4)[0]; if (!treeNear(p[0], p[1], 3.2)) forceTree(p[0], p[1], 14.5 + (k % 3) * 1.4, 2); }
  W.noWild = (W.noWild || []).concat([RING]);
  if (META.labels && !META.labels.some(l => /xito/i.test(l[0]) && Math.hypot(l[1] - 3240, l[2] - 3180) < 110)) META.labels.push(['Éxito Victoria', 3236, 3180, 2]);
  EXI.ready = true;
}

/* ───────── fachadas pintadas (en metros: x desde la izquierda del muro, y desde su pie) ───────── */
const AM = '#f0c22a', BLA = '#ecebe6', CON = '#9a9892', LAD = '#a2523c';
const chapa = (d, x, y, w, h, col, mw) => { d.f(x, y, w, h, col); for (let q = mw; q < w - .05; q += mw) d.f(x + q, y, .03, h, 'rgba(0,0,0,.15)'); for (let q = 1.25; q < h - .05; q += 1.25) d.f(x, y + q, w, .025, 'rgba(0,0,0,.1)'); };
const ladrillo = (d, x, y, w, h) => { d.f(x, y, w, h, LAD); d.n(x, y, w, h, 6, ['#8f4632', '#b05e44', '#99503a', '#ad5a40'], .12, .32); for (let q = .25; q < h; q += .25) d.f(x, y + q, w, .02, 'rgba(60,30,20,.22)'); };
const hormigon = (d, x, y, w, h) => { d.f(x, y, w, h, CON); d.n(x, y, w, h, 2, ['rgba(255,255,255,.06)', 'rgba(0,0,0,.08)'], .2, .6); };
const tierra = (d, w, ya, yb) => d.poly([[0, 0], [w, 0], [w, yb], [0, ya]], '#6b6964');
const sombra = (d, w, h) => d.g(0, 0, w, h, 'rgba(0,0,0,0)', 'rgba(0,0,0,.07)');
/* el aviso: la palabra en gris oscuro; la i no lleva punto arriba: se corta por abajo y el punto, rojo, va al pie */
function rotuloEx(d, cx, cy, hh) { const xi = cx + hh * .117, yb = cy - hh * .48; d.t('éxıto', cx, cy, hh, '#47484c', { wt: '900', mw: 99 }); d.f(xi - hh * .2, yb - hh * .06, hh * .4, hh * .4, AM); d.el(xi, yb + hh * .13, hh * .17, hh * .17, '#d8362e'); }
/* mural de la calle 16: un rostro entre manchas de color */
function muralCara(d, x, y, w, h) {
  const R = d.R, C = ['#1f8fa8', '#e8862a', '#d63a6a', '#f2c230', '#6a3fa0', '#2fb07a', '#2a5fc0'];
  d.clip(x, y, w, h, () => { d.g(x, y, w, h, '#2a7fb0', '#e89a3a', true);
    for (let k = 0; k < 26; k++) { const cx = x + R() * w, cy = y + R() * h, s = .5 + R() * 1.1, a = R() * 6.28; d.poly([[cx + Math.cos(a) * s, cy + Math.sin(a) * s], [cx + Math.cos(a + 2.2) * s * .7, cy + Math.sin(a + 2.2) * s * .7], [cx + Math.cos(a + 4) * s * .9, cy + Math.sin(a + 4) * s * .9]], C[(R() * C.length) | 0]); }
    const cx = x + w * .46, cy = y + h * .5, s = h * .3;
    for (let k = 0; k < 7; k++) { const a = .5 + k * .36; d.poly([[cx + Math.cos(a) * s, cy + Math.sin(a) * s * 1.2], [cx + Math.cos(a - .1) * s * 1.9, cy + Math.sin(a - .1) * s * 2], [cx + Math.cos(a + .16) * s * 1.1, cy + Math.sin(a + .16) * s * 1.3]], C[k % C.length]); }
    d.el(cx, cy + s * .15, s * 1.05, s * 1.35, '#1c1418'); d.el(cx, cy, s * .72, s * .98, '#b9805c');
    for (const q of [-1, 1]) { d.el(cx + q * s * .28, cy + s * .12, s * .13, s * .06, '#f4efe6'); d.el(cx + q * s * .28, cy + s * .12, s * .05, s * .05, '#1a1210'); }
    d.el(cx, cy - s * .45, s * .2, s * .07, '#a8323a'); d.f(cx - s * .03, cy - s * .2, s * .06, s * .28, 'rgba(70,40,30,.4)'); });
}
/* calle 16: zócalo, vidrio entre machones y friso blanco. xa: distancia del tramo al arranque del lado */
const pOeste = (z0, xa, ga, gb) => function (d, w, h) {
  const yg = x => lerp(ga, gb, clamp(x / w, 0, 1)) - z0, ys = ZS - z0, yv = ZV - z0, Bv = 6.2;
  hormigon(d, 0, 0, w, yv); chapa(d, 0, yv, w, h - yv, BLA, 1.55); d.f(0, yv - .1, w, .12, '#74777a');
  for (let k = Math.floor(xa / Bv); k * Bv < xa + w; k++) { const x = k * Bv - xa;
    if (k * Bv < 27.5) { d.f(x, ys - .2, Bv, yv - ys + .1, '#e4e2dc'); continue; }   /* paño ciego junto al cubo: ahí van el mural y la puerta */
    d.gl(x + .34, ys, Bv - .68, yv - .1 - ys, { c0: '#8aa2b0', c1: '#2a3840', m: .96, tr: [(yv - ys) * .48], fr: '#d5d8d8', mw: .06, lit: 'rgba(255,240,205,.55)' });
    if (ys - yg(x + Bv / 2) > 3.3) { d.f(x + 1.6, ys - 2.3, 3, 1.3, '#5a5d60'); for (let q = 0; q < 1.3; q += .16) d.f(x + 1.6, ys - 2.3 + q, 3, .05, '#2e3032'); } }
  if (xa < 27) { const x0 = 17.4 - xa, ym = yg(x0 + 4.5); muralCara(d, x0, ym + .15, 9.4, Math.min(4.6, yv - ym - .5));
    const x = 28 - xa, yd = yg(x); d.f(x, yd, 2.5, 2.55, '#8b9298'); d.f(x + 1.23, yd, .04, 2.55, '#5c6368'); d.f(x, yd + 2.55, 2.5, .08, '#6a7075'); }
  for (const gx of [52, 63, 71]) if (gx > xa && gx < xa + w - 6) { const x = gx - xa, hp = ys - yg(x); if (hp > 1) d.scr(x, yg(x) + .15, 5.5, Math.min(1.3, hp - .2), 4, 'rgba(40,40,44,.6)'); }
  tierra(d, w, yg(0), yg(w)); sombra(d, w, h);
};
/* cubo amarillo de la esquina de la carrera 10: base gris con ventanas de cuadrícula; por el norte, el aviso; por la calle 16, la puerta y la placa del gimnasio */
const pCubo = (z0, ga, gb, norte) => function (d, w, h) {
  const yg = x => lerp(ga, gb, clamp(x / w, 0, 1)) - z0, yb = Math.max(ga, gb) + 3.7 - z0;
  chapa(d, 0, yb, w, h - yb, AM, 1.22); d.f(0, 0, w, yb, '#8e9194'); d.n(0, 0, w, yb, 2, ['rgba(255,255,255,.05)', 'rgba(0,0,0,.07)'], .2, .6); d.f(0, yb - .1, w, .1, '#6d7073');
  const vent = x => d.gl(x, yg(x) + 1.25, 2.7, 1.75, { c0: '#b9c4ca', c1: '#687883', m: .68, tr: [.6, 1.18], fr: '#e6e8e8', lit: 'rgba(255,240,205,.5)' });
  if (norte) { for (const x of [1.4, 5.6, 9.8]) vent(x); rotuloEx(d, w * .7, yb + (h - yb) * .5, 1.3); }
  else { for (const x of [1.2, 4.6]) vent(x); const x = 8.3, yd = yg(x); d.f(x, yd, 2.7, 2.7, '#8b9298'); d.f(x + 1.33, yd, .04, 2.7, '#5c6368'); d.f(x + .2, yd + 1.5, .9, .9, '#6f777d'); d.f(x + 1.6, yd + 1.5, .9, .9, '#6f777d');
    const px = 12.7, py = yg(px) + 1.4; d.f(px, py, 2.1, 2.2, '#121213'); d.t('SMART', px + 1.05, py + 1.62, .3, '#f2f2f0', { mw: 1.8, wt: '900' }); d.t('FIT', px + 1.05, py + .78, .78, '#f6b21c', { mw: 1.8, wt: '900', lit: '#f6b21c' }); d.lit(px, py, 2.1, 2.2, 'rgba(255,255,255,.25)'); }
  tierra(d, w, yg(0), yg(w)); sombra(d, w, h);
};
/* tablero del aviso sobre la calle 16 */
function pAviso(d, w, h) { chapa(d, 0, 0, w, h, AM, 1.25); rotuloEx(d, w / 2, h * .57, h * .44); d.lit(0, 0, w, h, 'rgba(255,214,90,.5)'); }
/* cuerpo amarillo de la esquina de la avenida. modo 1: con la entrada del parqueadero; modo 2: con el aviso de cara a la avenida */
const pSO = (z0, ga, gb, modo) => function (d, w, h) {
  const yg = x => lerp(ga, gb, clamp(x / w, 0, 1)) - z0, y1 = ZS - z0, yv = ZV - z0;
  hormigon(d, 0, 0, w, y1 + .4); chapa(d, 0, yv, w, h - yv, AM, 1.22);
  d.gl(.35, y1 + .4, w - .7, yv - y1 - .4, { c0: '#5b6b75', c1: '#182026', m: 1.3, tr: [(yv - y1 - .4) * .5], fr: '#c9cccc', lit: 'rgba(255,236,190,.45)' });
  for (let x = .55; x + 3.5 < w - .3; x += 4.05) { const yf = yg(x + 1.75); if (y1 - .2 - yf > 2.9) d.sh(x, yf, 3.5, 2.85, '#a3a8ab'); }
  if (modo === 1) { const x = w / 2 - 3.3, yf = Math.min(yg(x), yg(x + 6.6)); d.f(x - .3, yf, 7.2, 3.9, CON); d.g(x, yf, 6.6, 3.1, '#0c0d0f', '#25282b'); d.lit(x, yf, 6.6, 2.6, 'rgba(255,225,170,.4)'); d.f(x, yf + 3.1, 6.6, .6, '#1f5fc0'); d.t('PARQUEADERO', x + 3.3, yf + 3.4, .26, '#ffffff', { mw: 6, wt: '900', lit: '#dfe9ff' }); }
  if (modo === 2) rotuloEx(d, w * .5, yv + (h - yv) * .52, Math.min(1.5, (h - yv) * .42));
  tierra(d, w, yg(0), yg(w)); sombra(d, w, h);
};
/* avenida: parqueadero abierto abajo, muro blanco con remate amarillo y, hacia la calle 14, ladrillo con dos filas de ventanas */
const pSur = (z0, ga, gb) => function (d, w, h) {
  const yg = x => lerp(ga, gb, clamp(x / w, 0, 1)) - z0, yp = 1403.2 - z0, yt = 1413.2 - z0, xl = w * .6;
  chapa(d, 0, yp, w, yt - yp, BLA, 1.55); chapa(d, 0, yt, w, h - yt, AM, 1.55); d.f(0, yt - .08, w, .1, 'rgba(0,0,0,.25)');
  for (let x = 1.2; x + 5.2 < xl; x += 7) d.gl(x, 1409.4 - z0, 5.2, 1.5, { c0: '#93a9b6', c1: '#3a4a54', m: 1.04, fr: '#d5d8d8', lit: 'rgba(255,240,205,.45)' });
  ladrillo(d, xl, yp, w - xl, yt - yp - 2.4); for (const zy of [1404.6, 1407.6]) for (let x = xl + 1.2; x + 5.6 < w; x += 6.9) d.gl(x, zy - z0, 5.6, 1.7, { c0: '#aebbc2', c1: '#5a6a74', m: .7, tr: [.85], fr: '#eeeeea', mw: .07, lit: 'rgba(255,240,205,.5)' });
  hormigon(d, 0, 0, w, yp); d.f(0, yp - .12, w, .12, '#7b7975');
  for (let x = .4; x + 6.2 < w; x += 7) { const yf = yg(x + 3.1) + 1.05, hh = yp - .55 - yf; if (hh > 1.1) { d.g(x, yf, 6.2, hh, '#0f1113', '#2a2d30'); for (let q = .5; q < 6.2; q += .5) d.f(x + q, yf, .025, hh, 'rgba(120,125,130,.35)'); d.lit(x, yf, 6.2, hh, 'rgba(255,230,180,.22)'); } }
  d.graf(xl + 2, yg(xl + 8) + .1, 14, 1.9, 6); d.graf(6, yg(10) + .1, 9, 1, 3);
  tierra(d, w, yg(0), yg(w)); sombra(d, w, h);
};
const pSE = (z0, ga, gb) => function (d, w, h) { const yg = x => lerp(ga, gb, clamp(x / w, 0, 1)) - z0, ym = Math.max(ga, gb) + 4.2 - z0; chapa(d, 0, ym, w, h - ym, AM, 1.3); ladrillo(d, 0, 0, w, ym); d.f(0, ym - .12, w, .12, '#7b7975'); d.gl(2, ym - 2.4, w - 4, 1.5, { c0: '#aebbc2', c1: '#5a6a74', m: .7, fr: '#eeeeea' }); d.graf(1, yg(w / 2) + .1, w - 2, 1.6, 4); tierra(d, w, yg(0), yg(w)); sombra(d, w, h); };
/* oriente: muro blanco de chapa con remate amarillo sobre un zócalo de ladrillo que sigue la pendiente */
const pEste = (z0, ga, gb) => function (d, w, h) {
  const yg = x => lerp(ga, gb, clamp(x / w, 0, 1)) - z0, yt = 1413.2 - z0;
  chapa(d, 0, 0, w, yt, BLA, 1.6); chapa(d, 0, yt, w, h - yt, AM, 1.6);
  d.poly([[0, yg(0)], [w, yg(w)], [w, yg(w) + 2.6], [0, yg(0) + 2.6]], LAD); d.poly([[0, yg(0) + 2.6], [w, yg(w) + 2.6], [w, yg(w) + 2.8], [0, yg(0) + 2.8]], '#7b7975');
  for (const x of [14, 40, 62]) d.sh(x, yg(x), 4.2, 3.4, '#9ea3a6'); for (let x = 6; x < w - 8; x += 11) d.f(x, yt - 2.2, 1.6, 1, '#5a5d60');
  d.graf(22, yg(26) + .1, 12, 1.8, 5); tierra(d, w, yg(0), yg(w)); sombra(d, w, h);
};
const pMuro = (z0, ga, gb) => function (d, w, h) { const yg = x => lerp(ga, gb, clamp(x / w, 0, 1)) - z0; ladrillo(d, 0, 0, w, h); d.f(0, h - 1.4, w, 1.4, '#cfcdc6'); if (w > 10) d.sh(w / 2 - 2.2, yg(w / 2), 4.4, 3.6, '#9ea3a6'); tierra(d, w, yg(0), yg(w)); };
/* carrera 10: machones de ladrillo, cortinas metálicas, algún local abierto y la marquesina (zc: su cota) */
const pNorte = (z0, ga, gb, zc) => function (d, w, h) {
  const R = d.R, yg = x => lerp(ga, gb, clamp(x / w, 0, 1)) - z0, yc = zc - z0, Bn = 4.9, N = [['CAFETERÍA', '#7a3a1e', '#f4ecd8'], ['MISCELÁNEA', '#1f5fc0', '#ffffff'], ['JUGOS', '#2f8a4a', '#ffffff'], ['CERRAJERÍA', '#c8322a', '#ffffff'], ['PAPELERÍA', '#f2c230', '#1c1c1e']];
  d.f(0, 0, w, h, '#d6d4cd'); chapa(d, 0, yc + .6, w, Math.max(.1, h - yc - .6), AM, 1.5);
  for (let x = 0, k = 0; x < w; x += Bn, k++) { const yf = yg(x + Bn / 2), bw = Math.min(Bn, w - x) - .78, r = R(), hs = yc - .5 - yf; ladrillo(d, x, 0, .78, yc); if (bw < 1.5 || hs < 1.8) continue;
    if (r < .34) { const n = N[k % N.length]; d.g(x + .78, yf, bw, hs, '#40362a', '#16120e'); d.lit(x + .78, yf, bw, hs, 'rgba(255,214,150,.8)'); d.f(x + .78, yc - .95, bw, .45, n[1]); d.t(n[0], x + .78 + bw / 2, yc - .72, .22, n[2], { mw: bw - .4, wt: '900', lit: n[2] }); }
    else d.sh(x + .78, yf, bw, hs, '#9da2a6');
    d.f(x + .78, yc - .5, bw, .5, '#c9c7c0'); }
  d.f(0, yc, w, .6, '#bdbbb4'); tierra(d, w, yg(0), yg(w));
};

/* ───────── texturas ───────── */
function textures() {
  const R = rnd(8123), rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  /* lámina de junta alzada: un paño de 7,5 m entre limatesas */
  const techo = rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#c4c6c3'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x, 0, 2, h); c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(x + 2, 0, 2, h); }
    c.fillStyle = 'rgba(70,74,78,.55)'; c.fillRect(0, 0, 5, h); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(5, 0, 3, h);
    for (let k = 0; k < 500; k++) { c.fillStyle = R() < .5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.05)'; c.fillRect(R() * w, R() * h, 3 + R() * 10, 20 + R() * 60); } c.fillStyle = 'rgba(0,0,0,.1)'; c.fillRect(0, 0, w, 2); }));
  /* adoquín de arcilla del andén */
  const piso = rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#6a4a3e'; c.fillRect(0, 0, w, h); const C = ['#9a6a54', '#8c5e4a', '#a4745c', '#84584a', '#96664e'];
    for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { c.fillStyle = C[(R() * C.length) | 0]; c.fillRect((i + (j & 1) * .5) * 32 + 1, j * 16 + 1, 30, 14); }
    for (let k = 0; k < 900; k++) { c.fillStyle = R() < .5 ? 'rgba(30,20,16,.12)' : 'rgba(220,200,180,.07)'; c.fillRect(R() * w, R() * h, 2 + R() * 4, 2 + R() * 4); } }));
  return { techo, piso };
}

/* prisma: caras verticales del contorno (antihorario) entre z0 y z1; tapa: su cara de arriba */
function prisma(B, ring, z0, z1) { const n = ring.length; for (let k = 0; k < n; k++) { const a = ring[k], b = ring[(k + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); B.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], [0, 0, l / 4, 0, l / 4, (z1 - z0) / 4, 0, (z1 - z0) / 4]); } }
function tapa(B, ring, z, uvf) {
  const tris = THREE.ShapeUtils.triangulateShape(ring.map(p => new THREE.Vector2(p[0], p[1])), []);
  for (const f of tris) { const a = ring[f[0]]; let b = ring[f[1]], c = ring[f[2]]; if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) { const t = b; b = c; c = t; }
    const ua = uvf(a[0], a[1]), ub = uvf(b[0], b[1]), uc = uvf(c[0], c[1]); B.tri([a[0], a[1], z], [b[0], b[1], z], [c[0], c[1], z], [ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]]); }
}

/* ───────── construcción ───────── */
export function buildExito() {
  if (!EXI.ready) return;
  const gt = (x, y) => Math.max(gz(x, y), gzDraw(x, y));   /* el suelo que de verdad se ve */
  const TX = textures(), std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .9, metalness: 0 }, o));
  const M = { muro: std({ color: 0xdcdad3, side: THREE.DoubleSide }), amar: std({ color: 0xe6b824, roughness: .7, side: THREE.DoubleSide }), gris: std({ color: 0x8e8c86 }), losa: std({ color: 0xcfcdc6 }), claro: std({ color: 0xd3d6d4, roughness: .5 }), osc: std({ color: 0x3a3d40, roughness: .6 }),
    techo: std({ map: TX.techo, roughness: .55, metalness: .25 }), piso: std({ map: TX.piso, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }) };
  orthoPatch(M.techo, 0, .9, true, [330, 600]);   /* cerca del tren, la cubierta modelada; la foto aérea solo a lo lejos (como en gfx/near.js) */
  const parts = new THREE.Group(), out = [], Q = [], push = (B, mat, cast, ord) => { const m = B.mesh(mat, cast, ord); if (m) out.push(m); };
  const wall = (s, z0, z1, paint, k) => Q.push({ p0: s[0], p1: s[1], z0, z1, paint, below: 0, w: Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]), h: z1 - z0, k });
  /* suelo al pie de un tramo: en sus dos extremos y la cota desde la que se pinta */
  const suelo = s => { const d = s[2], ox = d[1] * 1.6, oy = -d[0] * 1.6, a = gt(s[0][0] + ox, s[0][1] + oy), b = gt(s[1][0] + ox, s[1][1] + oy), m = gt((s[0][0] + s[1][0]) / 2 + ox, (s[0][1] + s[1][1]) / 2 + oy); return [a, b, Math.min(a, b, m) - .6]; };
  const mid = s => [(s[0][0] + s[1][0]) / 2, (s[0][1] + s[1][1]) / 2];
  /* ejes del edificio: e hacia el oriente y a hacia el norte, desde la esquina de la calle 16 con la avenida */
  const Qp = (e, a) => [RING[1][0] + .9926 * e + .1213 * a, RING[1][1] - .1213 * e + .9926 * a], dA = [.1213, .9926];

  /* 1. el cuerpo y la cubierta */
  { const B = new Buf(); prisma(B, RING, ZB, ZR); push(B, M.muro, 1); }
  { const B = new Buf(); tapa(B, RING, ZR - .35, (x, y) => { const dx = x - RING[1][0], dy = y - RING[1][1]; return [(dx * .9926 - dy * .1213) / 7.5, (dx * .1213 + dy * .9926) / 20]; }); push(B, M.techo, 0); }
  for (const e of [28, 50, 72, 94, 114]) box(parts, Qp(e, 34), ZR - .35, 14, 1.6, .45, dA, M.claro, false);                 /* lucernarios */
  for (const [e, a] of [[20, 78], [27, 77]]) cyl(parts, Qp(e, a), ZR - .35, 1.5, 1.5, 1.1, M.claro, 14);                     /* extractores */
  for (const [e, a] of [[60, 70], [66, 70], [88, 8], [40, 6], [104, 60]]) box(parts, Qp(e, a), ZR - .35, 2.4, 1.6, 1.2, dA, M.osc);   /* equipos de aire */

  /* 2. el cubo amarillo de la esquina de la carrera 10 y el cuerpo de la esquina de la avenida */
  const dW = unit(RING[0], RING[1]), dS = unit(RING[3], RING[4]);
  { const C1 = [RING[0][0] + dW[0] * 16.1, RING[0][1] + dW[1] * 16.1], C2 = [C1[0] + RING[11][0] - RING[0][0], C1[1] + RING[11][1] - RING[0][1]], CUBO = [RING[0], C1, C2, RING[11]];
    const B = new Buf(); prisma(B, CUBO, ZR - .4, ZQ); push(B, M.amar, 1); const B2 = new Buf(); tapa(B2, CUBO, ZQ, () => [0, 0]); push(B2, M.gris, 0); }
  { const S0 = [RING[1][0] - dW[0] * 14, RING[1][1] - dW[1] * 14], S1 = [RING[3][0] + dS[0] * 24, RING[3][1] + dS[1] * 24], S2 = [S1[0] - dS[1] * 14, S1[1] + dS[0] * 14], S3 = [S0[0] - dW[1] * 14, S0[1] + dW[0] * 14], SO = [S0, RING[1], RING[2], RING[3], S1, S2, S3];
    const B = new Buf(); prisma(B, SO, ZR - .4, ZQ2); push(B, M.amar, 1); const B2 = new Buf(); tapa(B2, SO, ZQ2, () => [0, 0]); push(B2, M.gris, 0); }
  /* el tablero del aviso, que sobresale de la cubierta en mitad de la calle 16 */
  { const s = lado(0, 39.75, 52.25, .3); box(parts, mid(s), ZV, 12.5, .6, 5.3, [dW[0], dW[1]], M.amar); wall(lado(0, 39.75, 52.25, .63), ZV, ZV + 5.3, pAviso, 1.3); }

  /* 3. la marquesina de la carrera 10 */
  const canop = {};
  for (const k of [8, 9]) { const s = lado(k, 0, undefined, 1.25), g = suelo(lado(k, 0, undefined, 0)), zc = Math.max(g[0], g[1]) + 3.45; box(parts, mid(s), zc, s[2][2], 2.5, .6, [s[2][0], s[2][1]], M.losa); canop[k] = zc; }

  /* 4. fachadas, lado por lado */
  { const s = lado(0, 0, 16.1, .06), g = suelo(s); wall(s, g[2], ZQ, pCubo(g[2], g[0], g[1], false), .8); }
  for (const [t0, t1] of [[16.1, 46.4], [46.4, 76.7]]) { const s = lado(0, t0, t1, .06), g = suelo(s); wall(s, g[2], ZR, pOeste(g[2], t0, g[0], g[1]), .85); }
  { const s = lado(0, 76.7, undefined, .06), g = suelo(s); wall(s, g[2], ZQ2, pSO(g[2], g[0], g[1], 0), .7); }
  { const s = lado(1, 0, undefined, .06), g = suelo(s); wall(s, g[2], ZQ2, pSO(g[2], g[0], g[1], 0), .7); }
  { const s = lado(2, 0, undefined, .06), g = suelo(s); wall(s, g[2], ZQ2, pSO(g[2], g[0], g[1], 1), .7); }
  { const s = lado(3, 0, 24, .06), g = suelo(s); wall(s, g[2], ZQ2, pSO(g[2], g[0], g[1], 2), .7); }
  { const s = lado(3, 24, undefined, .06), g = suelo(s); wall(s, g[2], ZR, pSur(g[2], g[0], g[1]), .8); }
  { const s = lado(4, 0, undefined, .06), g = suelo(s); wall(s, g[2], ZR, pSE(g[2], g[0], g[1]), .6); }
  { const s = lado(5, 0, undefined, .06), g = suelo(s); wall(s, g[2], ZR, pEste(g[2], g[0], g[1]), .6); }
  for (const k of [6, 7, 10]) { const s = lado(k, 0, undefined, .06), g = suelo(s); wall(s, g[2], ZR, pMuro(g[2], g[0], g[1]), .4); }
  for (const k of [8, 9]) { const s = lado(k, 0, undefined, .06), g = suelo(s); wall(s, g[2], ZR, pNorte(g[2], g[0], g[1], canop[k]), k === 9 ? .8 : .6); }
  { const s = lado(11, 0, undefined, .06), g = suelo(s); wall(s, g[2], ZQ, pCubo(g[2], g[0], g[1], true), .8); }

  /* 5. andén de adoquín al pie de la calle 16 y de la carrera 10 */
  { const B = new Buf(), uvf = (x, y) => [x / 2.4, y / 2.4];
    for (const [k, an] of [[0, 5.3], [8, 2.1], [9, 2.1]]) { const a = lado(k, 0, undefined, 0), b = lado(k, 0, undefined, an); drape(B, [b[0], b[1], a[1], a[0]], [], .07, uvf, 4, gt); }
    push(B, M.piso, 0, 2); }

  /* 6. el lienzo y a escena */
  const AT = atlas(Q, 4096, 2048), grp = mergeStatic(parts); grp.name = 'exito'; for (const m of out) grp.add(m); grp.add(AT.mesh);
  TRK.nightMats = (TRK.nightMats || []).concat([AT.mat]); G.scene.add(grp); EXI.group = grp; EXI.canvas = AT.canvas; EXI.scale = AT.scale; EXI.n = Q.length;
}
