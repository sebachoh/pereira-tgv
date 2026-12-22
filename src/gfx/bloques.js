/* Bloques: lo común a los conjuntos que se levantan edificio por edificio desde su planta (el campus de la UTP, utp.js; Milán, milan.js).

   No hay una fachada pintada por muro, como en las calles del centro (calle.js): aquí son decenas de edificios grandes y exentos, que se
   miran desde lejos y por los cuatro costados. Cada ESTILO es un lienzo de 4 vanos × 4 filas (dos pisos tipo que se alternan, la planta
   baja y el zócalo) que se repite a lo largo del muro; los pisos se cuentan desde la cubierta, de modo que en ladera asoman sótanos por
   el costado bajo y, debajo, el zócalo. De noche cada lienzo trae su mapa de ventanas encendidas.

   · estilos(), techos(), suelos(): materiales compartidos (se crean una vez).
   · Obra: junta la geometría por material —muros, cubiertas (plana, a dos aguas, a cuatro, diente de sierra), cobertizos, quioscos,
     cintas de sendero, losas tendidas sobre el relieve, carros aparcados— y la entrega fundida.
   · Mascara: dónde no crece el monte (lo consulta veg.js por W.sinMonte) y qué árboles del mapa sobran.
   · explanadas(): terrazas a nivel para canchas y parqueaderos (W.pads).  */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, gz, gzRaw, gzDraw } from '../world.js';
import { TRK } from './trackgfx.js';
import { mergeStatic } from './merge.js';
import { tex } from './landmarks.js';
import { Buf, drape, box, cyl } from './victoria.js';

export const SH = 3.5, BW = 3.6;     /* alto de piso y ancho de vano de los lienzos */

/* ───────── geometría ───────── */
export const dentro = (x, y, Q) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if ((Q[i][1] > y) !== (Q[j][1] > y) && x < (Q[j][0] - Q[i][0]) * (y - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]) c = !c; return c; };
export const dseg = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };
export const dlinea = (x, y, P, cerr) => { let d = 1e9; const n = P.length; for (let k = 0; k < (cerr ? n : n - 1); k++) d = Math.min(d, dseg(x, y, P[k], P[(k + 1) % n])); return d; };
export const areaP = P => { let s = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) s += P[j][0] * P[i][1] - P[i][0] * P[j][1]; return s / 2; };   /* > 0: antihorario */
export const centro = P => { let x = 0, y = 0; for (const p of P) { x += p[0]; y += p[1]; } return [x / P.length, y / P.length]; };
export const bbox = (P, m) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); } return [x0 - (m || 0), y0 - (m || 0), x1 + (m || 0), y1 + (m || 0)]; };
export const largo = P => { let s = 0; for (let k = 1; k < P.length; k++) s += Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]); return s; };
export const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const rnd = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
/* el rectángulo más ajustado a una planta: centro, eje largo (u) y corto (v), y el paso de uno a otro sistema */
export function caja(P) {
  let best = null; const n = P.length;
  for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .5) continue; const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const p of P) { const u = p[0] * ux + p[1] * uy, v = -p[0] * uy + p[1] * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const A = (u1 - u0) * (v1 - v0); if (!best || A < best.A) best = { A, ux, uy, u0, u1, v0, v1 }; }
  if (!best) { const c = centro(P); best = { ux: 1, uy: 0, u0: c[0] - 1, u1: c[0] + 1, v0: c[1] - 1, v1: c[1] + 1 }; }
  let { ux, uy } = best, L = best.u1 - best.u0, Wd = best.v1 - best.v0; const cu = (best.u0 + best.u1) / 2, cv = (best.v0 + best.v1) / 2, cx = cu * ux - cv * uy, cy = cu * uy + cv * ux;
  if (Wd > L) { const t = ux; ux = -uy; uy = t; const q = L; L = Wd; Wd = q; }
  return { cx, cy, ux, uy, L, W: Wd, pt: (u, v) => [cx + ux * u - uy * v, cy + uy * u + ux * v], uv: (x, y) => [(x - cx) * ux + (y - cy) * uy, -(x - cx) * uy + (y - cy) * ux] };
}
/* contorno corrido d metros hacia fuera (antihorario) */
export function corrido(P, d) { const n = P.length, out = []; for (let k = 0; k < n; k++) { const a = P[(k + n - 1) % n], b = P[k], c = P[(k + 1) % n], e1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, e2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, n1 = [(b[1] - a[1]) / e1, -(b[0] - a[0]) / e1], n2 = [(c[1] - b[1]) / e2, -(c[0] - b[0]) / e2], den = Math.max(.35, 1 + n1[0] * n2[0] + n1[1] * n2[1]); out.push([b[0] + (n1[0] + n2[0]) / den * d, b[1] + (n1[1] + n2[1]) / den * d]); } return out; }
/* la parte de una planta entre dos rectas perpendiculares a su eje largo (f0 y f1: fracciones de su largo) */
export function franja(P, cj, f0, f1) { const cut = (Q, u, sg) => { const out = []; for (let k = 0; k < Q.length; k++) { const a = Q[k], b = Q[(k + 1) % Q.length], da = (cj.uv(a[0], a[1])[0] - u) * sg, db = (cj.uv(b[0], b[1])[0] - u) * sg; if (da >= 0) out.push(a); if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return out; }; return cut(cut(P, (f0 - .5) * cj.L, 1), (f1 - .5) * cj.L, -1); }
/* el suelo que de verdad se ve */
export const suelo = (x, y) => Math.max(gz(x, y), gzDraw(x, y));
/* árboles puestos a mano (los dibuja veg.js) */
export const arbolCerca = (x, y, r) => { const li = clamp((x / 60) | 0, 0, W.lx - 1), lj = clamp((y / 60) | 0, 0, W.ly - 1); for (let j = Math.max(0, lj - 1); j <= Math.min(W.ly - 1, lj + 1); j++) for (let i = Math.max(0, li - 1); i <= Math.min(W.lx - 1, li + 1); i++) { const P = W.cellPT[j * W.lx + i]; if (P) for (let k = 0; k < P.length; k += 2) if (Math.hypot(P[k] - x, P[k + 1] - y) < r) return true; } return false; };
export const siembra = (x, y, h, sp) => { x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; const ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); (W.forceTree = W.forceTree || new Map()).set(Math.round(x * 2) + '_' + Math.round(y * 2), { sp, h }); };

/* ───────── lienzos de fachada: se pintan en metros, con el origen al pie de cada vano ─────────
   Reglas que respetan todos: la franja x < 0,3 m es machón liso (con ella se visten los muros cortos) y, en los pisos tipo, de y = 2,75 m
   hacia arriba hay friso liso (con él se visten antepechos de cubierta y hastiales). */
const F = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const grad = (c, y0, y1, c0, c1) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, c0); g.addColorStop(1, c1); return g; };
const mota = (c, R, x, y, w, h, n, cols, s0, s1) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; const s = s0 + R() * (s1 - s0); c.fillRect(x + R() * Math.max(.01, w - s), y + R() * Math.max(.01, h - s * .5), s, s * .5); } };
const ladr = (c, R, x, y, w, h, base) => { F(c, x, y, w, h, base || '#a5563c'); mota(c, R, x, y, w, h, Math.round(w * h * 14), ['#8f4632', '#b05e44', '#99503a', '#b4654a'], .12, .3); c.fillStyle = 'rgba(60,30,20,.2)'; for (let q = 0; q < h; q += .22) c.fillRect(x, y + q, w, .025); };
const vidrio = (c, x, y, w, h, c0, c1) => { c.fillStyle = grad(c, y, y + h, c0, c1); c.fillRect(x, y, w, h); c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(x + w * .08, y + h * .1, w * .2, h * .8); };
const zocalo = (c, R, col) => { F(c, 0, 0, BW, SH, col); mota(c, R, 0, 0, BW, SH, 260, ['rgba(40,40,36,.14)', 'rgba(210,205,190,.1)'], .1, .5); F(c, 0, SH - .1, BW, .1, 'rgba(0,0,0,.25)'); c.fillStyle = grad(c, 0, 1.3, 'rgba(50,60,40,.3)', 'rgba(50,60,40,0)'); c.fillRect(0, 0, BW, 1.3); };
const LIT = (r, b) => ((r * 7 + b * 13 + 3) % 5) < 2;
const luz = (c, r, b, x, y, w, h) => { if (LIT(r, b)) F(c, x, y, w, h, (r + b) % 3 ? '#ffd58a' : '#e6eeff'); else if ((r + b * 3) % 4 === 0) F(c, x, y, w, h, '#2e2a1e'); };
/* r: 0 y 1 pisos tipo, 2 planta baja, 3 zócalo · b: vano · n: mapa de luces de noche */
const PINTA = {
  /* pañete crema con antepecho de ladrillo y ventana corrida: los bloques viejos de la UTP */
  cre(c, r, b, n, R) {
    if (n) { if (r < 3 && !(r === 2 && b === 1)) luz(c, r, b, .32, 1.02, BW - .34, 1.4); return; }
    if (r === 3) return zocalo(c, R, '#8f8d85');
    F(c, 0, 0, BW, SH, '#dccb98'); mota(c, R, 0, 0, BW, SH, 160, ['rgba(120,100,60,.07)', 'rgba(255,250,230,.08)'], .15, .6);
    ladr(c, R, 0, .06, BW, .94); F(c, 0, 0, .3, 2.45, '#d2c08c');
    if (r === 2 && b === 1) { F(c, .9, 0, 1.9, 2.45, '#cfc3a0'); F(c, 1.05, 0, 1.6, 2.3, '#3d4c58'); F(c, 1.83, 0, .04, 2.3, '#1f262c'); F(c, 1.05, 1, 1.6, .03, '#2a333b'); }
    else { vidrio(c, .32, 1.02, BW - .34, 1.4, '#5d7684', '#86a2ad'); c.fillStyle = '#ece5d0'; for (let x = .32; x < BW - .1; x += .82) c.fillRect(x, 1.02, .05, 1.4); c.fillRect(.32, 1.95, BW - .34, .04); F(c, .3, .98, BW - .3, .05, '#e6dcc0'); }
    F(c, 0, 2.3, BW, .13, 'rgba(0,0,0,.2)'); F(c, 0, 2.43, BW, .27, '#eadfc0'); F(c, 0, 2.68, BW, .03, 'rgba(0,0,0,.12)'); F(c, 0, 0, BW, .06, 'rgba(0,0,0,.28)');
  },
  /* ladrillo a la vista con losas de hormigón y ventanas en pareja: biblioteca, Ambientales, el bloque Y */
  lad(c, r, b, n, R) {
    const win = r === 2 ? [[.55, .5, 1.15, 2.1], [2.1, .5, 1.15, 2.1]] : [[.55, 1, 1.15, 1.5], [2.1, 1, 1.15, 1.5]];
    if (n) { if (r < 3) { if (r === 2 && b === 2) F(c, .8, 0, 2.3, 2.5, '#ffe2a8'); else win.forEach((w, q) => luz(c, r, b + q, w[0], w[1], w[2], w[3])); } return; }
    if (r === 3) return zocalo(c, R, '#99968e');
    ladr(c, R, 0, 0, BW, SH); F(c, 0, 0, BW, .3, '#bdb7a8'); F(c, 0, .3, BW, .04, 'rgba(0,0,0,.2)');
    if (r === 2 && b === 2) { F(c, .55, 0, 2.8, 2.75, '#c4bdae'); F(c, .7, 0, 2.5, 2.6, '#272b2f'); vidrio(c, .8, 0, 2.3, 2.5, '#33424c', '#51656f'); F(c, 1.93, 0, .05, 2.5, '#9aa0a2'); }
    else for (const w of win) { F(c, w[0] - .08, w[1] - .08, w[2] + .16, w[3] + .16, '#cfc9bb'); vidrio(c, w[0], w[1], w[2], w[3], '#2f3d47', '#566b76'); F(c, w[0] + w[2] / 2 - .02, w[1], .04, w[3], '#b9bcbc'); F(c, w[0] - .08, w[1] - .14, w[2] + .16, .06, 'rgba(0,0,0,.22)'); }
  },
  /* pañete blanco con ventana corrida de vidrio oscuro: Bellas Artes, Salud y los bloques nuevos */
  bla(c, r, b, n, R) {
    const pta = r === 2 && b === 0;
    if (n) { if (r < 3) luz(c, r, b, pta ? .5 : .32, pta ? 0 : 1.05, pta ? 2.6 : BW - .34, pta ? 2.5 : 1.3); return; }
    if (r === 3) return zocalo(c, R, '#a5a39c');
    F(c, 0, 0, BW, SH, '#eceae4'); mota(c, R, 0, 0, BW, SH, 120, ['rgba(90,90,80,.05)', 'rgba(255,255,255,.1)'], .15, .7);
    if (pta) { F(c, .42, 0, 2.76, 2.58, '#9fa4a6'); vidrio(c, .5, 0, 2.6, 2.5, '#3b4a55', '#5f7682'); F(c, 1.78, 0, .05, 2.5, '#9fa4a6'); }
    else { vidrio(c, .32, 1.05, BW - .34, 1.3, '#34424c', '#5a707c'); c.fillStyle = '#c5c9cb'; for (let x = .32; x < BW; x += 1.09) c.fillRect(x, 1.05, .04, 1.3); F(c, .3, 1, BW - .3, .05, '#d8d6cf'); F(c, .3, 2.35, BW - .3, .05, 'rgba(0,0,0,.18)'); }
    F(c, 0, 0, BW, .04, 'rgba(0,0,0,.18)'); F(c, 0, 3.05, BW, .02, 'rgba(0,0,0,.07)');
  },
  /* hormigón a la vista y paños de vidrio de piso a techo: los edificios altos recientes */
  con(c, r, b, n, R) {
    if (n) { if (r < 3 && b !== 3) luz(c, r, b, .4, .35, BW - .5, 2.4); return; }
    F(c, 0, 0, BW, SH, r === 3 ? '#8d8b84' : '#b4b2aa'); mota(c, R, 0, 0, BW, SH, 200, ['rgba(40,40,36,.08)', 'rgba(230,230,220,.08)'], .12, .6); c.fillStyle = 'rgba(0,0,0,.07)'; for (let y = .6; y < SH; y += .6) c.fillRect(0, y, BW, .02);
    if (r === 3) { F(c, 0, SH - .1, BW, .1, 'rgba(0,0,0,.25)'); return; }
    if (b === 3) vidrio(c, 1.3, 1.2, 1.3, 1.1, '#3f5a62', '#6a8a90');
    else { vidrio(c, .4, .35, BW - .5, 2.4, '#4a6c74', '#7fa3a8'); c.fillStyle = '#d5d8d8'; for (let x = .4; x < BW - .2; x += 1.04) c.fillRect(x, .35, .04, 2.4); c.fillRect(.4, 1.25, BW - .5, .04); }
    F(c, 0, 0, BW, .05, 'rgba(0,0,0,.25)');
  },
  /* nave: ladrillo abajo y lámina ondulada arriba, con portón: el Galpón, talleres, deportes */
  nav(c, r, b, n, R) {
    if (n) { if (r === 0) luz(c, 0, b, .32, 1.9, BW - .4, .8); return; }
    if (r === 3) return zocalo(c, R, '#94928a');
    F(c, 0, 0, BW, SH, '#c6cacb'); for (let x = 0; x < BW; x += .2) { F(c, x, 0, .1, SH, 'rgba(255,255,255,.1)'); F(c, x + .1, 0, .02, SH, 'rgba(0,0,0,.1)'); }
    if (r === 0) { F(c, .32, 1.9, BW - .4, .8, '#dfe8d6'); c.fillStyle = 'rgba(120,140,110,.35)'; for (let x = .32; x < BW - .1; x += .4) c.fillRect(x, 1.9, .02, .8); }
    if (r === 2) { ladr(c, R, 0, 0, BW, 2.2); F(c, 0, 2.2, BW, .08, '#b9b4a6'); if (b === 1) { F(c, .4, 0, 2.8, 3, '#586a7b'); for (let x = .4; x < 3.2; x += .28) F(c, x, 0, .02, 3, 'rgba(0,0,0,.2)'); F(c, .4, 3, 2.8, .1, '#3c4852'); } }
    F(c, 0, 0, BW, .04, 'rgba(0,0,0,.2)');
  },
  /* guadua: machones de dos cañas, esterilla abajo y vano abierto arriba (aulas de guadua, Jardín Botánico) */
  gua(c, r, b, n, R) {
    if (n) { if (r < 3) luz(c, r, b, .32, 1.1, BW - .32, 1.72); return; }
    if (r === 3) return zocalo(c, R, '#8a857a');
    F(c, 0, 0, BW, SH, '#c3a257'); F(c, .3, 1.1, BW - .3, 1.75, '#2f2b23');
    F(c, 0, 0, BW, 1.1, '#b9985a'); c.fillStyle = 'rgba(80,55,20,.25)'; for (let y = .06; y < 1.1; y += .09) c.fillRect(0, y, BW, .015); for (let x = .45; x < BW; x += .5) F(c, x, 0, .02, 1.1, 'rgba(80,55,20,.3)');
    const cana = (x, y, w, h, v) => { F(c, x, y, w, h, '#cdaa5c'); F(c, x, y, v ? w * .3 : w, v ? h : h * .3, 'rgba(255,240,190,.3)'); c.fillStyle = 'rgba(90,60,20,.5)'; if (v) for (let q = y + .2; q < y + h; q += .42) c.fillRect(x, q, w, .025); else for (let q = x + .2; q < x + w; q += .42) c.fillRect(q, y, .025, h); };
    c.strokeStyle = '#c9a658'; c.lineWidth = .1; c.beginPath(); c.moveTo(.3, 1.1); c.lineTo(1.1, 2.85); c.moveTo(BW, 1.1); c.lineTo(BW - .8, 2.85); c.stroke();
    cana(.02, 0, .12, 2.9, 1); cana(.16, 0, .12, 2.9, 1); cana(0, 2.85, BW, .13, 0); F(c, 0, 2.98, BW, .52, '#bfa05a'); cana(0, 2.98, BW, .12, 0);
    mota(c, R, 0, 3.1, BW, .4, 40, ['rgba(80,55,20,.12)', 'rgba(255,240,190,.12)'], .1, .5);
  },
  /* bloque de hormigón a la vista con ventana alta y losa volada: pabellones bajos y casetas */
  blq(c, r, b, n, R) {
    if (n) { if (r < 3) luz(c, r, b, .6, 2, 2.6, .7); return; }
    F(c, 0, 0, BW, SH, r === 3 ? '#8b8982' : '#a9a79f'); mota(c, R, 0, 0, BW, SH, 180, ['rgba(40,40,36,.08)', 'rgba(230,230,220,.08)'], .12, .5);
    c.fillStyle = 'rgba(0,0,0,.1)'; for (let y = .2; y < SH; y += .2) c.fillRect(0, y, BW, .012); for (let y = 0, k = 0; y < SH; y += .2, k++) for (let x = (k & 1) * .2; x < BW; x += .4) c.fillRect(x, y, .012, .2);
    if (r === 3) { F(c, 0, SH - .1, BW, .1, 'rgba(0,0,0,.25)'); return; }
    if (r === 2 && b === 0) { F(c, 1.2, 0, 1.1, 2.2, '#5f6d77'); F(c, 1.15, 2.2, 1.2, .06, '#77756e'); }
    if (r < 2 || b !== 0) { F(c, .55, 1.95, 2.7, .8, '#c9c7bf'); vidrio(c, .6, 2, 2.6, .7, '#3a4850', '#5d737d'); c.fillStyle = '#c9c7bf'; for (let x = 1.25; x < 3.1; x += .65) c.fillRect(x, 2, .04, .7); }
    F(c, 0, 2.78, BW, .72, '#c4c2ba'); F(c, 0, 2.74, BW, .05, 'rgba(0,0,0,.2)');
  },
  /* vivienda en altura: ladrillo con balcones y antepechos claros (Milán) */
  apt(c, r, b, n, R) {
    const bal = b % 2 === 1;
    if (n) { if (r < 3) luz(c, r, b, bal ? .5 : .9, bal ? .1 : 1, bal ? 2.7 : 1.9, bal ? 2.3 : 1.35); return; }
    if (r === 3) return zocalo(c, R, '#9a968c');
    ladr(c, R, 0, 0, BW, SH, '#b0603f'); F(c, 0, 0, BW, .22, '#d9d4c6'); F(c, 0, .22, BW, .03, 'rgba(0,0,0,.2)');
    if (r === 2) { F(c, .3, .22, BW - .3, 2.4, '#cfcabb'); if (b === 0) { F(c, 1, 0, 1.6, 2.4, '#4a3a2e'); F(c, 1.78, 0, .04, 2.4, '#2a211a'); } else { vidrio(c, .7, .9, 2.4, 1.4, '#34424c', '#5a707c'); for (let x = .7; x < 3.1; x += .16) F(c, x, .9, .02, 1.4, 'rgba(20,20,20,.5)'); } }
    else if (bal) { F(c, .4, .1, 2.9, 2.35, '#3a3632'); vidrio(c, .5, .1, 2.7, 2.3, '#2f3a42', '#55676f'); F(c, 1.83, .1, .05, 2.3, '#c9c9c4'); F(c, .3, .22, 3.1, 1, '#e4e0d4'); F(c, .3, 1.2, 3.1, .05, 'rgba(0,0,0,.25)'); F(c, .3, .22, 3.1, .04, 'rgba(0,0,0,.18)'); }
    else { F(c, .82, .92, 2.06, 1.51, '#e0dccf'); vidrio(c, .9, 1, 1.9, 1.35, '#2f3d47', '#566b76'); F(c, 1.83, 1, .04, 1.35, '#c5c9cb'); F(c, .82, .86, 2.06, .06, 'rgba(0,0,0,.22)'); }
  },
  /* bloque de conjunto: pañete blanco con una franja de color, ventanas y balcón de baranda (Reservas de Milán, Coomnes) */
  res(c, r, b, n, R) {
    const bal = b === 3, wx = b === 1 ? 1.6 : 1;
    if (n) { if (r < 3) luz(c, r, b, bal ? .6 : wx, bal ? .12 : 1, bal ? 2.6 : 1.6, bal ? 2.2 : 1.3); return; }
    if (r === 3) return zocalo(c, R, '#a09d95');
    F(c, 0, 0, BW, SH, '#f0efea'); mota(c, R, 0, 0, BW, SH, 120, ['rgba(90,90,80,.05)', 'rgba(255,255,255,.1)'], .15, .7);
    if (b === 1) { F(c, .3, 0, 1.05, SH, '#2c8a93'); F(c, .3, 0, .03, SH, 'rgba(0,0,0,.15)'); }
    if (r === 2 && b === 0) { F(c, 1.1, 0, 1.3, 2.3, '#4f5b63'); F(c, 1.05, 2.3, 1.4, .06, 'rgba(0,0,0,.25)'); }
    else if (bal) { F(c, .5, .1, 2.8, 2.35, '#35322e'); vidrio(c, .6, .12, 2.6, 2.2, '#2f3a42', '#56686f'); F(c, 1.88, .12, .05, 2.2, '#c9c9c4'); F(c, .3, 0, 3.2, .13, '#d9d7d0'); F(c, .4, 1.08, 3, .06, '#5b6064'); for (let x = .45; x < 3.4; x += .14) F(c, x, .13, .025, .95, 'rgba(70,75,80,.85)'); }
    else { F(c, wx - .07, .93, 1.74, 1.44, '#d6d4cd'); vidrio(c, wx, 1, 1.6, 1.3, '#2f3d47', '#566b76'); F(c, wx + .78, 1, .04, 1.3, '#c5c9cb'); F(c, wx - .07, .87, 1.74, .06, 'rgba(0,0,0,.2)'); }
    F(c, 0, 0, BW, .04, 'rgba(0,0,0,.2)');
  },
  /* bloque sobre la avenida: pañete blanco con cuerpos azul oscuro, balcones de baranda y locales con aviso en el primer piso
     (Guaduales de Milán) */
  gdm(c, r, b, n, R) {
    const bal = b === 3, az = b === 1 || b === 3;
    if (n) { if (r < 3) luz(c, r, b, r === 2 ? .35 : bal ? .6 : 1, r === 2 ? .1 : bal ? .12 : 1, r === 2 ? 2.9 : bal ? 2.6 : 1.6, r === 2 ? 2.2 : bal ? 2.2 : 1.3); return; }
    if (r === 3) return zocalo(c, R, '#a09d95');
    F(c, 0, 0, BW, SH, az ? '#26376a' : '#eef0f1'); mota(c, R, 0, 0, BW, SH, 120, ['rgba(60,60,70,.06)', 'rgba(255,255,255,.08)'], .15, .7);
    if (r === 2) { F(c, .22, 0, 3.16, 2.5, '#3a3f44'); vidrio(c, .32, .08, 2.96, 2.32, '#2c3942', '#5e737d'); F(c, 1.78, .08, .05, 2.32, '#b9bdc0'); F(c, .22, 2.56, 3.16, .62, ['#b5332d', '#e9e6dc', '#2f6b4f', '#e3a428'][b]); F(c, .22, 2.5, 3.16, .06, 'rgba(0,0,0,.3)'); }
    else if (bal) { F(c, .5, .1, 2.8, 2.35, '#35322e'); vidrio(c, .6, .12, 2.6, 2.2, '#2f3a42', '#56686f'); F(c, 1.88, .12, .05, 2.2, '#c9c9c4'); F(c, .3, 0, 3.2, .13, '#d9d7d0'); F(c, .4, 1.08, 3, .06, '#c9ced2'); for (let x = .45; x < 3.4; x += .14) F(c, x, .13, .025, .95, 'rgba(215,220,225,.85)'); }
    else { F(c, .93, .93, 1.74, 1.44, az ? '#3a4b80' : '#d6d4cd'); vidrio(c, 1, 1, 1.6, 1.3, '#2f3d47', '#566b76'); F(c, 1.78, 1, .04, 1.3, '#c5c9cb'); F(c, .93, .87, 1.74, .06, 'rgba(0,0,0,.2)'); }
    F(c, 0, 0, BW, .04, 'rgba(0,0,0,.2)');
  },
  /* casas de conjunto en hilera: pañete crema, ventanas enmarcadas y balcones de balaustres (Terrazas de Milán) */
  ter(c, r, b, n, R) {
    const bal = b % 2 === 1 && r < 2;
    if (n) { if (r < 3) luz(c, r, b, bal ? .8 : .95, bal ? .14 : 1, bal ? 2.2 : 1.8, bal ? 2.1 : 1.3); return; }
    if (r === 3) return zocalo(c, R, '#a8a294');
    F(c, 0, 0, BW, SH, '#efe6cf'); mota(c, R, 0, 0, BW, SH, 120, ['rgba(110,95,60,.06)', 'rgba(255,255,255,.1)'], .15, .7);
    if (r === 2 && b % 2 === 0) { F(c, .5, 0, 2.6, 2.4, '#e2d9c0'); for (let y = .3; y < 2.4; y += .42) F(c, .5, y, 2.6, .04, 'rgba(0,0,0,.18)'); F(c, .44, 2.4, 2.72, .08, 'rgba(0,0,0,.25)'); }
    else if (r === 2) { F(c, 1.2, 0, 1.15, 2.3, '#6d5140'); F(c, 1.14, 2.3, 1.27, .07, 'rgba(0,0,0,.25)'); F(c, 2.6, 1, .7, 1.2, '#fbf7ea'); vidrio(c, 2.66, 1.06, .58, 1.08, '#2f3d47', '#566b76'); }
    else if (bal) { F(c, .7, .1, 2.4, 2.3, '#4a4038'); vidrio(c, .8, .12, 2.2, 2.15, '#2f3a42', '#5a6d75'); F(c, 1.88, .12, .05, 2.15, '#e6dfcb'); F(c, .35, 0, 3.1, .14, '#e3dac2'); F(c, .35, 1, 3.1, .1, '#f6f0df'); for (let x = .45; x < 3.4; x += .22) F(c, x, .14, .1, .86, '#f6f0df'); }
    else { F(c, .82, .92, 2.06, 1.5, '#fbf7ea'); vidrio(c, .95, 1.02, 1.8, 1.3, '#2f3d47', '#566b76'); F(c, 1.83, 1.02, .04, 1.3, '#e6dfcb'); F(c, .82, .84, 2.06, .08, '#fbf7ea'); }
    F(c, 0, SH - .14, BW, .14, '#f7f1e0'); F(c, 0, SH - .17, BW, .03, 'rgba(0,0,0,.14)'); F(c, 0, 0, BW, .04, 'rgba(0,0,0,.18)');
  },
  /* torre de vivienda: pañete blanco con franjas beis, ventana pequeña y balcones de vidrio azul; zócalo comercial de color ladrillo
     (Torre Santa María de Milán) */
  tor(c, r, b, n, R) {
    if (n) { if (r < 3) luz(c, r, b, r === 2 ? .5 : 1.5, r === 2 ? 0 : 1.05, r === 2 ? 2.8 : 1.5, r === 2 ? 2.5 : 1.25); return; }
    if (r === 3) return zocalo(c, R, '#9c8f80');
    if (r === 2) { F(c, 0, 0, BW, SH, '#b5825d'); mota(c, R, 0, 0, BW, SH, 160, ['rgba(80,40,20,.1)', 'rgba(255,220,190,.08)'], .15, .5); F(c, .42, 0, 2.96, 2.6, '#8e9498'); vidrio(c, .5, 0, 2.8, 2.5, '#33424c', '#5d7480'); F(c, 1.88, 0, .05, 2.5, '#8e9498'); F(c, 0, 2.75, BW, .75, '#c79c78'); F(c, 0, 2.72, BW, .04, 'rgba(0,0,0,.25)'); return; }
    F(c, 0, 0, BW, SH, '#f1eee6'); mota(c, R, 0, 0, BW, SH, 110, ['rgba(90,90,80,.05)', 'rgba(255,255,255,.1)'], .15, .7);
    if (b % 2 === 0) F(c, .3, 0, .95, SH, '#d8c5a0');
    if (b === 3) { F(c, .8, .12, 2.6, 2.3, '#3a3835'); vidrio(c, .9, .14, 2.4, 2.15, '#2f3a42', '#55676f'); F(c, .7, 0, 2.8, .12, '#dcd9d0'); F(c, .7, .12, 2.8, 1, '#3f73b5'); F(c, .7, .12, 2.8, .3, 'rgba(255,255,255,.14)'); F(c, .7, 1.1, 2.8, .05, '#c9ced2'); }
    else { F(c, 1.44, .99, 1.62, 1.37, '#d9d6cd'); vidrio(c, 1.5, 1.05, 1.5, 1.25, '#2b3740', '#50646e'); F(c, 2.23, 1.05, .04, 1.25, '#c5c9cb'); F(c, 1.44, .93, 1.62, .06, 'rgba(0,0,0,.2)'); }
    F(c, 0, 0, BW, .03, 'rgba(0,0,0,.14)');
  },
  /* colegio: pañete crema con cenefa y zócalo naranja y ventana corrida de marco oscuro; en los pisos de abajo, el canto de la losa
     en naranja (Colegio Salesiano de Dosquebradas) */
  sal(c, r, b, n, R) {
    if (n) { if (r < 3 && !(r === 2 && b === 1)) luz(c, r, b, .34, 1.05, BW - .38, 1.4); return; }
    if (r === 3) { zocalo(c, R, '#b0672f'); return; }
    F(c, 0, 0, BW, SH, '#eddfa8'); mota(c, R, 0, 0, BW, SH, 150, ['rgba(120,100,50,.07)', 'rgba(255,250,225,.09)'], .15, .6); F(c, 0, 0, .3, SH, '#e7d79c');
    if (r === 2 && b === 1) { F(c, .86, 0, 1.98, 2.5, '#d8c88e'); F(c, .98, 0, 1.74, 2.36, '#3b3a36'); vidrio(c, 1.06, .06, .76, 2.22, '#35434b', '#61777f'); vidrio(c, 1.88, .06, .76, 2.22, '#35434b', '#61777f'); F(c, 1.06, 1.02, 1.58, .06, '#3b3a36'); }
    else { F(c, .3, 1, BW - .3, 1.5, '#3b3a36'); vidrio(c, .34, 1.05, BW - .38, 1.4, '#33424a', '#657d86'); c.fillStyle = '#e9ddb0'; for (let x = 1.12; x < BW - .3; x += .82) c.fillRect(x, 1.05, .06, 1.4); F(c, .34, 2.02, BW - .38, .05, '#e9ddb0'); F(c, .3, .93, BW - .3, .07, '#f6ecc4'); F(c, .3, .9, BW - .3, .03, 'rgba(0,0,0,.16)'); }
    if (r === 0) { F(c, 0, 2.72, BW, .78, '#e2742b'); F(c, 0, 2.68, BW, .04, 'rgba(0,0,0,.25)'); F(c, 0, 3.4, BW, .1, '#ee8a45'); }
    else { F(c, 0, 3.24, BW, .26, '#e2742b'); F(c, 0, 3.2, BW, .04, 'rgba(0,0,0,.2)'); }
    if (r === 2) { F(c, 0, 0, BW, .42, '#e2742b'); F(c, 0, .42, BW, .03, 'rgba(0,0,0,.18)'); }
    F(c, 0, 0, BW, .03, 'rgba(0,0,0,.2)');
  },
  /* coliseo y teatro del colegio: muro crema ciego con pilastras naranja cada dos vanos, calados de ventilación arriba y zócalo naranja */
  coz(c, r, b, n, R) {
    if (n) { if (r === 2 && b === 1) luz(c, r, b, 1.06, .06, 1.58, 2.22); return; }
    if (r === 3) { zocalo(c, R, '#b0672f'); return; }
    F(c, 0, 0, BW, SH, '#eddfa8'); mota(c, R, 0, 0, BW, SH, 170, ['rgba(120,100,50,.08)', 'rgba(255,250,225,.09)', 'rgba(70,70,50,.05)'], .15, .7);
    if (b % 2 === 0) { F(c, 0, 0, .42, SH, '#e2742b'); F(c, .42, 0, .04, SH, 'rgba(0,0,0,.16)'); }
    if (r === 0) { F(c, 1.1, 2, 1.9, .62, '#d9c98f'); c.fillStyle = '#4a4338'; for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) c.fillRect(1.16 + i * .205, 2.05 + j * .19, .14, .13); F(c, 0, 3.3, BW, .2, '#e2742b'); F(c, 0, 3.26, BW, .04, 'rgba(0,0,0,.2)'); }
    if (r === 2) { F(c, 0, 0, BW, .42, '#e2742b'); F(c, 0, .42, BW, .03, 'rgba(0,0,0,.18)'); if (b === 1) { F(c, .9, 0, 1.9, 2.42, '#d8c88e'); F(c, .98, 0, 1.74, 2.34, '#7a2f22'); F(c, 1.84, 0, .03, 2.34, 'rgba(0,0,0,.4)'); } }
    F(c, 0, 0, BW, .03, 'rgba(0,0,0,.2)');
  },
  /* tapia de galpón: ladrillo a la vista entre machones de hormigón, con viga de remate (galpones de la transversal 21 de Dosquebradas) */
  gal(c, r, b, n, R) {
    if (n) return;
    if (r === 3) { zocalo(c, R, '#8b877d'); return; }
    ladr(c, R, 0, 0, BW, SH, '#9a5a43'); mota(c, R, 0, 0, BW, SH, 90, ['rgba(40,35,30,.16)', 'rgba(200,190,170,.1)'], .3, 1.1);
    F(c, 0, 0, .3, SH, '#a19d92'); F(c, .3, 0, .03, SH, 'rgba(0,0,0,.2)'); F(c, 0, 3.22, BW, .28, '#a8a498'); F(c, 0, 3.18, BW, .04, 'rgba(0,0,0,.25)'); F(c, 0, 0, BW, .3, 'rgba(60,70,45,.22)');
  },
  /* casa de barrio: pañete de color con ventana de reja y puerta (el color lo pone el tinte del muro) */
  cas(c, r, b, n, R) {
    if (n) { if (r < 3 && !(r === 2 && b % 2 === 0)) luz(c, r, b, .9, 1, 1.9, 1.3); return; }
    if (r === 3) return zocalo(c, R, '#9c9a93');
    F(c, 0, 0, BW, SH, '#f2f0ea'); mota(c, R, 0, 0, BW, SH, 140, ['rgba(90,90,80,.06)', 'rgba(255,255,255,.1)'], .15, .6); F(c, 0, 0, BW, .5, 'rgba(0,0,0,.1)');
    if (r === 2 && b % 2 === 0) { F(c, 1.15, 0, 1.2, 2.25, '#6a5646'); F(c, 1.1, 2.25, 1.3, .06, 'rgba(0,0,0,.25)'); F(c, 1.3, 1.2, .9, .8, 'rgba(0,0,0,.25)'); }
    else { F(c, .82, .92, 2.06, 1.46, 'rgba(0,0,0,.14)'); vidrio(c, .9, 1, 1.9, 1.3, '#34424c', '#5d737d'); F(c, 1.83, 1, .04, 1.3, '#d8d8d2'); if (r === 2) for (let x = .9; x < 2.8; x += .16) F(c, x, 1, .02, 1.3, 'rgba(15,15,15,.6)'); }
    F(c, 0, 0, BW, .04, 'rgba(0,0,0,.2)'); F(c, 0, 3.1, BW, .03, 'rgba(0,0,0,.08)');
  }
};
function lienzo(k, noche, seed) {
  const N = noche ? 256 : 1024, c4 = N / 4, R = rnd(seed), pinta = PINTA[k];
  const t = tex(N, N, c => { for (let r = 0; r < 4; r++) for (let b = 0; b < 4; b++) { c.save(); c.beginPath(); c.rect(b * c4, r * c4, c4, c4); c.clip(); c.translate(b * c4, (r + 1) * c4); c.scale(c4 / BW, -c4 / SH); if (noche) F(c, 0, 0, BW, SH, '#000'); pinta(c, r, b, noche, R); c.restore(); } });
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; if (noche) t.anisotropy = 2; return t;
}
let EST = null;
export function estilos() {
  if (EST) return EST; EST = {}; let s = 77;
  for (const k in PINTA) { const m = new THREE.MeshStandardMaterial({ map: lienzo(k, false, s += 131), emissiveMap: lienzo(k, true, 5), emissive: 0xffffff, emissiveIntensity: 0, roughness: .9, metalness: 0, side: THREE.DoubleSide, vertexColors: true }); m.userData.night = .9; EST[k] = m; }
  TRK.nightMats = (TRK.nightMats || []).concat(Object.values(EST)); return EST;
}

/* ───────── cubiertas ───────── */
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const lam = (c, w, h, base, paso, R) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += paso) { c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(x, 0, 2, h); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(x + 2, 0, 2, h); } for (let k = 0; k < 500; k++) { c.fillStyle = R() < .5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.05)'; c.fillRect(R() * w, R() * h, 3 + R() * 14, 2 + R() * 30); } };
/* metros por vuelta de textura y cómo se pinta */
export const TILE = { losa: 8, gris: 3, met: 2.4, teja: 2.4, roja: 2.4, sol: 8, fib: 3, verde: 2.4 };
const TECHO = {
  losa: (c, w, h, R) => { c.fillStyle = '#b6b4ab'; c.fillRect(0, 0, w, h); for (let k = 0; k < 1500; k++) { c.fillStyle = ['rgba(60,60,55,.08)', 'rgba(235,235,225,.08)', 'rgba(40,50,40,.06)'][(R() * 3) | 0]; c.fillRect(R() * w, R() * h, 2 + R() * 22, 2 + R() * 12); } c.fillStyle = 'rgba(40,40,38,.25)'; for (let k = 0; k < 5; k++) c.fillRect(R() * w, R() * h, 8 + R() * 26, 6 + R() * 18); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(0, 0, w, 2); c.fillRect(0, 0, 2, h); },
  gris: (c, w, h, R) => lam(c, w, h, '#5b5e60', 16, R),
  met: (c, w, h, R) => lam(c, w, h, '#e2e4e3', 32, R),
  roja: (c, w, h, R) => lam(c, w, h, '#93392f', 32, R),
  verde: (c, w, h, R) => lam(c, w, h, '#3f6d55', 32, R),
  fib: (c, w, h, R) => { lam(c, w, h, '#6d665d', 12, R); for (let k = 0; k < 260; k++) { c.fillStyle = ['rgba(40,50,35,.14)', 'rgba(150,140,120,.1)'][(R() * 2) | 0]; c.fillRect(R() * w, R() * h, 4 + R() * 30, 3 + R() * 20); } },
  teja: (c, w, h, R) => { c.fillStyle = '#a2523a'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x, 0, 3, h); c.fillStyle = 'rgba(255,200,170,.14)'; c.fillRect(x + 7, 0, 4, h); } for (let y = 0; y < h; y += 32) { c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(0, y, w, 2); } for (let k = 0; k < 600; k++) { c.fillStyle = ['rgba(70,30,20,.14)', 'rgba(210,140,110,.12)', 'rgba(60,60,40,.1)'][(R() * 3) | 0]; c.fillRect(R() * w, R() * h, 4 + R() * 12, 6 + R() * 26); } },
  sol: (c, w, h, R) => { c.fillStyle = '#8b8d8c'; c.fillRect(0, 0, w, h); for (let k = 0; k < 600; k++) { c.fillStyle = R() < .5 ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.06)'; c.fillRect(R() * w, R() * h, 3 + R() * 16, 2 + R() * 10); }
    for (let j = 0; j < 3; j++) { const y = 14 + j * 82; c.fillStyle = '#1c2942'; c.fillRect(12, y, w - 24, 60); c.fillStyle = 'rgba(160,180,210,.35)'; for (let x = 12; x < w - 12; x += 29) c.fillRect(x, y, 1.5, 60); c.fillRect(12, y + 30, w - 24, 1.5); c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(12, y, w - 24, 20); } }
};
let TEC = null;
export function techos() {
  if (TEC) return TEC; TEC = {}; let s = 9;
  for (const k in TECHO) { const R = rnd(s += 17); TEC[k] = new THREE.MeshStandardMaterial({ map: rep(tex(256, 256, (c, w, h) => TECHO[k](c, w, h, R))), roughness: k === 'met' || k === 'sol' ? .5 : .85, metalness: k === 'met' || k === 'roja' || k === 'verde' ? .25 : 0, side: THREE.DoubleSide }); }
  /* vidrio de lucernarios y dientes de sierra, plástico de invernadero */
  { const t = rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#8fb0bb'; c.fillRect(0, 0, w, h); c.fillStyle = '#d9dcdc'; c.fillRect(0, 0, 5, h); c.fillRect(0, 0, w, 5); c.fillStyle = 'rgba(255,255,255,.15)'; c.fillRect(20, 12, 30, h - 24); }));
    TEC.vid = new THREE.MeshStandardMaterial({ map: t, roughness: .2, metalness: .3, emissive: 0xffe8b8, emissiveMap: t, emissiveIntensity: 0, side: THREE.DoubleSide }); TEC.vid.userData.night = .35; TRK.nightMats = (TRK.nightMats || []).concat(TEC.vid); }
  TEC.plast = new THREE.MeshStandardMaterial({ color: 0xd4e2cf, roughness: .5, transparent: true, opacity: .78, side: THREE.DoubleSide });
  return TEC;
}

/* ───────── suelos (van tendidos sobre el relieve) ───────── */
let SUE = null;
export function suelos() {
  if (SUE) return SUE; const R = rnd(4242), mk = (map, o) => new THREE.MeshStandardMaterial(Object.assign({ map, roughness: .93, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }, o || {}));
  const ruido = (c, w, h, n, cols) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect(R() * w, R() * h, 1 + R() * 4, 1 + R() * 4); } };
  SUE = {
    asf: mk(rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#4b4b4d'; c.fillRect(0, 0, w, h); ruido(c, w, h, 5000, ['rgba(20,20,22,.2)', 'rgba(150,150,150,.1)']); }))),
    /* parqueadero: una vuelta son dos plazas (5 m) por dos filas con su carril (16 m) */
    par: mk(rep(tex(256, 512, (c, w, h) => { c.fillStyle = '#4b4b4d'; c.fillRect(0, 0, w, h); ruido(c, w, h, 8000, ['rgba(20,20,22,.2)', 'rgba(150,150,150,.1)']); c.fillStyle = 'rgba(236,234,226,.8)'; for (let x = 0; x < w; x += w / 2) { c.fillRect(x - 2, 0, 4, h * .3125); c.fillRect(x - 2, h * .6875, 4, h * .3125); } c.fillRect(0, h * .3125 - 2, w, 3); c.fillRect(0, h * .6875 - 1, w, 3); }))),
    con: mk(rep(tex(128, 256, (c, w, h) => { c.fillStyle = '#b3b0a7'; c.fillRect(0, 0, w, h); ruido(c, w, h, 2500, ['rgba(60,60,55,.12)', 'rgba(240,240,230,.1)']); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(0, 0, w, 3); c.fillRect(0, h / 2, w, 3); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(0, 0, 3, h); c.fillRect(w - 3, 0, 3, h); }))),
    ado: mk(rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#6f5a4c'; c.fillRect(0, 0, w, h); const C = ['#a98a72', '#9c7e68', '#b3947a', '#94765f', '#a5866c']; for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { c.fillStyle = C[(R() * C.length) | 0]; c.fillRect((i + (j & 1) * .5) * 32 + 1, j * 16 + 1, 30, 14); } ruido(c, w, h, 900, ['rgba(30,20,16,.12)', 'rgba(220,200,180,.07)']); }))),
    tie: mk(rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#9a8f7c'; c.fillRect(0, 0, w, h); ruido(c, w, h, 7000, ['rgba(60,50,40,.18)', 'rgba(220,210,190,.14)', 'rgba(120,110,95,.2)']); }))),
    pas: mk(rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#5f9146'; c.fillRect(0, 0, w, h); ruido(c, w, h, 6000, ['rgba(30,70,25,.2)', 'rgba(160,190,90,.16)']); }))),
    pista: mk(rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#8c7b6c'; c.fillRect(0, 0, w, h); ruido(c, w, h, 6000, ['rgba(60,45,35,.2)', 'rgba(200,180,160,.14)']); }))),
    mad: mk(rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#8a6a44'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { c.fillStyle = 'rgba(40,25,10,.35)'; c.fillRect(0, y, w, 2); c.fillStyle = R() < .5 ? 'rgba(255,220,170,.1)' : 'rgba(0,0,0,.08)'; c.fillRect(0, y + 2, w, 14); } })), { polygonOffset: false, side: THREE.DoubleSide }),
    agua: new THREE.MeshStandardMaterial({ color: 0x3fa9c9, roughness: .12, metalness: .1, envMapIntensity: 1.2, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }),
    lago: new THREE.MeshStandardMaterial({ color: 0x47695a, roughness: .15, metalness: .1, envMapIntensity: 1.2, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })
  };
  return SUE;
}
/* cancha pintada sobre su rectángulo (eje largo en u). tipo: sint, pasto, multi, azul, tenis, arena */
export function cancha(tipo) {
  const t = tex(512, 256, (c, w, h) => {
    const ln = (col, lw) => { c.strokeStyle = col; c.lineWidth = lw; }, rect = (x, y, a, b) => c.strokeRect(x, y, a, b), circ = (x, y, r, a0, a1) => { c.beginPath(); c.arc(x, y, r, a0 === undefined ? 0 : a0, a1 === undefined ? 6.2832 : a1); c.stroke(); };
    if (tipo === 'sint' || tipo === 'pasto') { const A = tipo === 'sint' ? ['#2e6b3a', '#337543'] : ['#5c9a48', '#66a552']; for (let k = 0; k < 12; k++) { c.fillStyle = A[k & 1]; c.fillRect(k * w / 12, 0, w / 12 + 1, h); }
      ln('rgba(245,245,240,.9)', 3); rect(14, 12, w - 28, h - 24); c.beginPath(); c.moveTo(w / 2, 12); c.lineTo(w / 2, h - 12); c.stroke(); circ(w / 2, h / 2, 34); for (const s of [0, 1]) { const x = s ? w - 14 - 62 : 14; rect(x, h / 2 - 72, 62, 144); rect(s ? w - 14 - 22 : 14, h / 2 - 34, 22, 68); circ(s ? w - 14 - 44 : 14 + 44, h / 2, 2); } }
    else if (tipo === 'tenis') { c.fillStyle = '#b9603a'; c.fillRect(0, 0, w, h); for (let k = 0; k < 1200; k++) { c.fillStyle = k & 1 ? 'rgba(90,40,20,.1)' : 'rgba(240,180,140,.1)'; c.fillRect(Math.random() * w, Math.random() * h, 6, 3); }
      ln('rgba(250,248,240,.95)', 3); const x0 = 90, x1 = w - 90, y0 = 38, y1 = h - 38; rect(x0, y0, x1 - x0, y1 - y0); c.beginPath(); c.moveTo(x0, y0 + 26); c.lineTo(x1, y0 + 26); c.moveTo(x0, y1 - 26); c.lineTo(x1, y1 - 26); const sx = (x1 - x0) * .27; c.moveTo(w / 2 - sx, y0 + 26); c.lineTo(w / 2 - sx, y1 - 26); c.moveTo(w / 2 + sx, y0 + 26); c.lineTo(w / 2 + sx, y1 - 26); c.moveTo(w / 2 - sx, h / 2); c.lineTo(w / 2 + sx, h / 2); c.stroke(); ln('rgba(30,30,30,.8)', 4); c.beginPath(); c.moveTo(w / 2, y0 - 12); c.lineTo(w / 2, y1 + 12); c.stroke(); }
    else if (tipo === 'arena') { c.fillStyle = '#d6b27c'; c.fillRect(0, 0, w, h); for (let k = 0; k < 3000; k++) { c.fillStyle = k & 1 ? 'rgba(120,90,50,.12)' : 'rgba(255,240,200,.12)'; c.fillRect(Math.random() * w, Math.random() * h, 5, 3); } ln('rgba(40,80,170,.9)', 4); rect(60, 40, w - 120, h - 80); ln('rgba(30,30,30,.8)', 4); c.beginPath(); c.moveTo(w / 2, 28); c.lineTo(w / 2, h - 28); c.stroke(); }
    else { const azul = tipo === 'azul'; c.fillStyle = azul ? '#3f8f58' : '#8b9698'; c.fillRect(0, 0, w, h); if (azul) { c.fillStyle = '#3566b0'; c.fillRect(22, 18, w - 44, h - 36); } else for (let k = 0; k < 1500; k++) { c.fillStyle = k & 1 ? 'rgba(40,40,40,.08)' : 'rgba(240,240,240,.08)'; c.fillRect(Math.random() * w, Math.random() * h, 10, 5); }
      ln('rgba(250,250,245,.92)', 3); rect(22, 18, w - 44, h - 36); c.beginPath(); c.moveTo(w / 2, 18); c.lineTo(w / 2, h - 18); c.stroke(); circ(w / 2, h / 2, 30); for (const s of [0, 1]) { const x = s ? w - 22 : 22, d = s ? -1 : 1; rect(s ? x - 70 : x, h / 2 - 34, 70, 68); circ(x + d * 70, h / 2, 34, s ? 1.5708 : -1.5708, s ? 4.7124 : 1.5708); ln('rgba(240,200,60,.9)', 3); circ(x, h / 2, 96, s ? 1.5708 : -1.5708, s ? 4.7124 : 1.5708); ln('rgba(250,250,245,.92)', 3); } }
  });
  return new THREE.MeshStandardMaterial({ map: t, roughness: .9, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
}

/* ───────── la obra ───────── */
const BL = [1, 1, 1];
export class Obra {
  constructor(nombre) { this.nombre = nombre; this.E = estilos(); this.T = techos(); this.S = suelos(); this.B = new Map(); this.parts = new THREE.Group(); this.extra = [];
    const std = (col, o) => new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: .85, metalness: 0 }, o || {}));
    this.M = { poste: std(0x777b7e, { roughness: .5, metalness: .4 }), blanco: std(0xe8e8e4), hormigon: std(0xa9a79f), madera: std(0xb8975a), oscuro: std(0x2c3136, { roughness: .4 }), bronce: std(0x5c4a33, { roughness: .5, metalness: .3 }), piedra: std(0x8d8a82), rojo: std(0xa33a2e, { roughness: .6 }),
      carro: [0xd8d8d6, 0x8f9499, 0x2f3338, 0xa8322c, 0x2e4f86, 0xc9c2ad].map(c => std(c, { roughness: .4, metalness: .35 })), luz: std(0xfff3d0, { emissive: 0xffe6a8, emissiveIntensity: 0 }) };
    this.M.luz.userData.night = 5; TRK.nightMats = (TRK.nightMats || []).concat(this.M.luz); }
  buf(mat, cast, ord) { let e = this.B.get(mat); if (!e) { e = { b: new Buf(), cast: cast !== false, ord: ord || 0 }; this.B.set(mat, e); } return e.b; }
  bs(mat) { return this.buf(mat, false, 2); }   /* suelos: no dan sombra y se pintan después del relieve */

  /* muros de un contorno (antihorario; los patios, horario). Pisos contados desde la cubierta (zT); zG es la cota de la planta baja */
  muros(P, est, zT, niv, zG, o) {
    const B = this.buf(this.E[est]), n = P.length, pp = o && o.pp !== undefined ? o.pp : .9, sem = (o && o.sem) || 0, col = o && o.col, rv = (r, f) => 1 - (r + 1) / 4 + clamp(f, .006, .994) / 4;
    for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .08) continue;
      const za = suelo(a[0], a[1]), zb = suelo(b[0], b[1]), zl = Math.min(za, zb), zh = Math.max(za, zb), nb = L < 2.2 ? 0 : Math.max(1, Math.round(L / BW)), u0 = nb ? ((hash(k * 3.1 + sem) * 4) | 0) / 4 : .002, u1 = nb ? u0 + nb / 4 : .28 / BW / 4;
      const q = (z0, z1, r, f0, f1) => B.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], [u0, rv(r, f0), u1, rv(r, f0), u1, rv(r, f1), u0, rv(r, f1)], col);
      if (pp > 0) q(zT, zT + pp, 0, .79, 1);
      const puerta = zG - zh < 1.6 && zG - zh > -1.2; let z = zT, j = 0;
      while (j < niv || (z - SH >= zl - .3 && j < niv + 8)) { q(z - SH, z, j === niv - 1 && puerta ? 2 : j % 2, 0, 1); z -= SH; j++; }
      if (z > zl - .8) q(zl - .8, z, 3, 0, 1); }
  }
  /* tapa plana de una planta (con patios), con la textura a lo largo de sus ejes */
  tapa(P, H, z, mat, tile, cj, col) {
    const B = this.buf(mat), V = p => new THREE.Vector2(p[0], p[1]), hs = H || [], all = P.concat(...hs), tris = THREE.ShapeUtils.triangulateShape(P.map(V), hs.map(h => h.map(V))), uv = (x, y) => { const q = cj.uv(x, y); return [q[0] / tile, q[1] / tile]; };
    for (const f of tris) { const a = all[f[0]]; let b = all[f[1]], c = all[f[2]]; if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) { const t = b; b = c; c = t; } const ua = uv(a[0], a[1]), ub = uv(b[0], b[1]), uc = uv(c[0], c[1]); B.tri([a[0], a[1], z], [b[0], b[1], z], [c[0], c[1], z], [ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]], col); }
  }
  /* cubierta a dos aguas sobre el rectángulo de la planta, en una o varias naves paralelas; est: estilo con que se cierran los hastiales */
  dosAguas(cj, ze, mat, tile, naves, est, o) {
    const B = this.buf(mat), m = naves || 1, ov = o && o.vuelo !== undefined ? o.vuelo : .6, half = cj.W / (2 * m), rise = Math.min(half * ((o && o.pend) || .32), 3.4), L2 = cj.L / 2, zr = ze + rise, p = (u, v, z) => { const q = cj.pt(u, v); return [q[0], q[1], z]; }, col = o && o.col;
    for (let i = 0; i < m; i++) { const vc = -cj.W / 2 + (i + .5) * cj.W / m, e0 = i === 0 ? ov : 0, e1 = i === m - 1 ? ov : 0, va = vc - half - e0, vb = vc + half + e1, za = ze - e0 * rise / half, zb = ze - e1 * rise / half, u0 = -L2 - ov, u1 = L2 + ov;
      B.quad(p(u0, vc, zr), p(u1, vc, zr), p(u1, vb, zb), p(u0, vb, zb), [u0 / tile, 0, u1 / tile, 0, u1 / tile, (vb - vc) / tile, u0 / tile, (vb - vc) / tile]);
      B.quad(p(u1, vc, zr), p(u0, vc, zr), p(u0, va, za), p(u1, va, za), [u1 / tile, 0, u0 / tile, 0, u0 / tile, (vc - va) / tile, u1 / tile, (vc - va) / tile]);
      if (est) { const Bw = this.buf(this.E[est]), U = [.004, .955, .02, .955, .012, .995]; Bw.tri(p(-L2, vc + half, ze), p(-L2, vc - half, ze), p(-L2, vc, zr), U, col); Bw.tri(p(L2, vc - half, ze), p(L2, vc + half, ze), p(L2, vc, zr), U, col); } }
    return zr;
  }
  /* cubierta a cuatro aguas sobre cualquier planta (con patios): la altura crece con la distancia al alero y se remata plana */
  cuatroAguas(P, H, ze, mat, tile, cj, o) {
    const B = this.buf(mat), pend = (o && o.pend) || .32, cap = ((o && o.alto) || 3.2) / pend, all = [P].concat(H || []), db = (x, y) => { let d = 1e9; for (const Q of all) d = Math.min(d, dlinea(x, y, Q, true)); return d; };
    drape(B, P, H || [], 0, (x, y) => { const q = cj.uv(x, y); return [q[0] / tile, q[1] / tile]; }, (o && o.malla) || 2.6, (x, y) => ze + Math.min(db(x, y), cap) * pend);
  }
  /* diente de sierra: faldones que suben a lo largo del eje largo y paños de vidrio verticales */
  sierra(cj, ze, mat, tile, est, o) {
    const B = this.buf(mat), Bv = this.buf(this.T.vid), Bw = this.buf(this.E[est]), m = Math.max(2, Math.round(cj.L / ((o && o.paso) || 6.5))), tw = cj.L / m, ht = tw * .36, W2 = cj.W / 2, s = Math.hypot(tw, ht), p = (u, v, z) => { const q = cj.pt(u, v); return [q[0], q[1], z]; }, U = [.004, .955, .02, .955, .012, .995];
    for (let j = 0; j < m; j++) { const u0 = -cj.L / 2 + j * tw, u1 = u0 + tw;
      B.quad(p(u0, -W2, ze), p(u1, -W2, ze + ht), p(u1, W2, ze + ht), p(u0, W2, ze), [-W2 / tile, 0, -W2 / tile, s / tile, W2 / tile, s / tile, W2 / tile, 0]);
      Bv.quad(p(u1, -W2, ze), p(u1, W2, ze), p(u1, W2, ze + ht), p(u1, -W2, ze + ht), [0, 0, cj.W / 1.6, 0, cj.W / 1.6, 1, 0, 1]);
      Bw.tri(p(u0, -W2, ze), p(u1, -W2, ze), p(u1, -W2, ze + ht), U); Bw.tri(p(u1, W2, ze), p(u0, W2, ze), p(u1, W2, ze + ht), U); }
  }
  /* un edificio entero. sp: { n pisos, e estilo, r cubierta (losa, gris, met, sol, teja… plana; dos, cua, sie inclinada), m material de la
     cubierta inclinada, naves, z0 cota de la planta baja, col tinte de los muros }. Devuelve sus cotas y su rectángulo */
  edificio(P, H, sp, sem) {
    const cj = caja(P), T = this.T; let zs = 0, zmax = -1e9, zmin = 1e9; for (const p of P) { const z = suelo(p[0], p[1]); zs += z; zmax = Math.max(zmax, z); zmin = Math.min(zmin, z); }
    const zG = sp.z0 !== undefined ? sp.z0 : lerp(zs / P.length, zmax, .5), niv = sp.n || 1, zT = zG + niv * SH, r = sp.r || 'losa', inc = r === 'dos' || r === 'cua' || r === 'sie', mk = sp.m || (r === 'sie' ? 'roja' : inc ? 'fib' : r), mat = T[mk] || T.losa, tile = TILE[mk] || 4, pp = inc ? .25 : sp.pp === undefined ? .9 : sp.pp;
    this.muros(P, sp.e, zT, niv, zG, { pp, sem, col: sp.col }); for (const h of H || []) this.muros(h, sp.e, zT, niv, zG, { pp, sem: sem + 7, col: sp.col });
    let zC = zT + pp;
    if (r === 'dos' && areaP(P) > .8 * cj.L * cj.W) zC = this.dosAguas(cj, zT + .25, mat, tile, sp.naves, sp.e, { col: sp.col });
    else if (r === 'dos' || r === 'cua') { this.cuatroAguas(P, H, zT + .25, mat, tile, cj); zC = zT + 3; }
    else if (r === 'sie') this.sierra(cj, zT + .25, mat, tile, sp.e);
    else this.tapa(P, H, zT + Math.min(.3, pp), mat, tile, cj);
    /* paneles solares sobre una parte de la losa: pan = [f0, f1, dx, dy], fracciones del largo contadas hacia (dx, dy) */
    if (sp.pan && !inc) { let f0 = sp.pan[0], f1 = sp.pan[1]; if (cj.ux * sp.pan[2] + cj.uy * sp.pan[3] < 0) { f0 = 1 - sp.pan[1]; f1 = 1 - sp.pan[0]; } const Q = franja(P, cj, f0, f1); if (Q.length > 2) this.tapa(Q, null, zT + Math.min(.3, pp) + .18, T.sol, TILE.sol, cj); }
    return { cj, zG, zT, zC, zmin, zmax };
  }
  /* cubierta sobre postes, sin muros: parqueaderos de motos, porterías, canchas cubiertas */
  cobertizo(P, sp) {
    const cj = caja(P), mk = sp.m || 'met', mat = this.T[mk], tile = TILE[mk] || 3, n = P.length; let zmax = -1e9; for (const p of P) zmax = Math.max(zmax, suelo(p[0], p[1])); const zT = zmax + (sp.h || 4), c = centro(P);
    for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(L / (sp.paso || 6))); for (let q = 0; q < m; q++) { let x = lerp(a[0], b[0], q / m), y = lerp(a[1], b[1], q / m); const d = Math.hypot(c[0] - x, c[1] - y) || 1; x += (c[0] - x) / d * .25; y += (c[1] - y) / d * .25; const z = suelo(x, y); cyl(this.parts, [x, y], z - .3, sp.grueso || .1, sp.grueso || .1, zT - z + .3, sp.madera ? this.M.madera : this.M.poste, 6); } }
    if (sp.r === 'dos') this.dosAguas(cj, zT, mat, tile, sp.naves, null, { vuelo: .5, pend: sp.pend }); else this.tapa(P, null, zT, mat, tile, cj);
    return { cj, zT, zmax };
  }
  /* quiosco: cuatro postes y cubierta a cuatro aguas con alero */
  kiosco(P, sp) {
    const cj = caja(P), mk = sp.m || 'gris', B = this.buf(this.T[mk]), tile = TILE[mk] || 3; let zmax = -1e9; for (const p of P) zmax = Math.max(zmax, suelo(p[0], p[1])); const h = sp.h || 2.7, ze = zmax + h, ov = .7, L2 = cj.L / 2 + ov, W2 = cj.W / 2 + ov, rise = Math.min(W2 * .5, 2.4), r2 = Math.max(0, L2 - W2), zr = ze + rise, p = (u, v, z) => { const q = cj.pt(u, v); return [q[0], q[1], z]; }, s = Math.hypot(W2, rise) / tile;
    B.quad(p(-r2, 0, zr), p(r2, 0, zr), p(L2, W2, ze), p(-L2, W2, ze), [-r2 / tile, 0, r2 / tile, 0, L2 / tile, s, -L2 / tile, s]); B.quad(p(r2, 0, zr), p(-r2, 0, zr), p(-L2, -W2, ze), p(L2, -W2, ze), [r2 / tile, 0, -r2 / tile, 0, -L2 / tile, s, L2 / tile, s]);
    B.tri(p(r2, 0, zr), p(L2, -W2, ze), p(L2, W2, ze), [0, 0, -W2 / tile, s, W2 / tile, s]); B.tri(p(-r2, 0, zr), p(-L2, W2, ze), p(-L2, -W2, ze), [0, 0, W2 / tile, s, -W2 / tile, s]);
    for (const [su, sv] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const q = cj.pt(su * (cj.L / 2 - .2), sv * (cj.W / 2 - .2)), z = suelo(q[0], q[1]); cyl(this.parts, q, z - .3, .09, .09, ze - z + .3, sp.madera === false ? this.M.poste : this.M.madera, 6); }
    this.tapa(P, null, zmax + .12, this.S.con, 2, cj);   /* el piso */
    if (sp.barra) { box(this.parts, [cj.cx, cj.cy], zmax + .12, Math.max(1.2, cj.L - 1.6), Math.max(1, cj.W - 1.6), 1.05, [cj.ux, cj.uy], this.M.blanco); }
    return { cj, zT: ze, zmax };
  }
  /* cinta tendida a lo largo de una línea: senderos y calles de servicio. zf: cota (por defecto, el suelo) */
  cinta(P, hw, dz, mat, tile, zf) {
    const n = P.length; if (n < 2) return; const B = this.bs(mat), Lf = [], Rt = [], S = [0], z = zf || suelo, mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], p3 = q => [q[0], q[1], z(q[0], q[1]) + dz];
    for (let k = 0; k < n; k++) { const a = P[Math.max(0, k - 1)], b = P[Math.min(n - 1, k + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; Lf.push([P[k][0] - dy * hw, P[k][1] + dx * hw]); Rt.push([P[k][0] + dy * hw, P[k][1] - dx * hw]); if (k) S.push(S[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); }
    for (let k = 0; k < n - 1; k++) { const m = Math.max(1, Math.ceil((S[k + 1] - S[k]) / 4)); for (let q = 0; q < m; q++) { const t0 = q / m, t1 = (q + 1) / m, v0 = lerp(S[k], S[k + 1], t0) / tile, v1 = lerp(S[k], S[k + 1], t1) / tile; B.quad(p3(mix(Rt[k], Rt[k + 1], t0)), p3(mix(Rt[k], Rt[k + 1], t1)), p3(mix(Lf[k], Lf[k + 1], t1)), p3(mix(Lf[k], Lf[k + 1], t0)), [1, v0, 1, v1, 0, v1, 0, v0]); } }
  }
  /* losa tendida sobre el relieve; cj: si se da, la textura va de 0 a 1 sobre su rectángulo (canchas); si no, se repite cada tile metros */
  losa(P, H, dz, mat, tile, cj, maxL, ejes) {
    const uvf = cj && !tile ? (x, y) => { const q = cj.uv(x, y); return [q[0] / cj.L + .5, q[1] / cj.W + .5]; } : ejes ? (x, y) => { const q = ejes.uv(x, y); return [q[0] / tile[0], q[1] / tile[1]]; } : (x, y) => [x / tile, y / tile];
    drape(this.bs(mat), P, H || [], dz, uvf, maxL || 5, suelo);
  }
  /* carro aparcado en p, con el morro hacia dir */
  carro(p, dir, k) { const z = suelo(p[0], p[1]), M = this.M; box(this.parts, p, z + .22, 4.1, 1.74, .62, dir, M.carro[k % M.carro.length]); box(this.parts, [p[0] - dir[0] * .25, p[1] - dir[1] * .25], z + .84, 2.2, 1.56, .52, dir, M.oscuro); }
  /* farola de sendero */
  farola(p, h) { const z = suelo(p[0], p[1]); cyl(this.parts, p, z - .2, .07, .05, (h || 4.4) + .2, this.M.poste, 6, false); const m = new THREE.Mesh(new THREE.SphereGeometry(.22, 8, 6), this.M.luz); m.position.set(p[0], z + (h || 4.4) + .15, -p[1]); m.updateMatrix(); m.matrixAutoUpdate = false; this.parts.add(m); }
  /* cúpula sobre tambor */
  cupula(c, r, z0, alto, mat) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat); m.scale.set(1, alto / r, 1); m.position.set(c[0], z0, -c[1]); m.castShadow = true; m.receiveShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; m.userData.keep = 1; this.parts.add(m); return m; }
  fin() {
    const g = mergeStatic(this.parts); g.name = this.nombre; let tri = 0;
    for (const [mat, e] of this.B) { const m = e.b.mesh(mat, e.cast, e.ord); if (m) { m.geometry.computeBoundingSphere(); g.add(m); } }
    for (const m of this.extra) g.add(m);
    g.traverse(o => { if (o.isMesh) tri += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); this.tri = Math.round(tri); return g;
  }
}

/* ───────── dónde no crece el monte ───────── */
export class Mascara {
  constructor(x0, y0, x1, y1, c) { this.x0 = x0; this.y0 = y0; this.c = c || 2; this.nx = Math.ceil((x1 - x0) / this.c); this.ny = Math.ceil((y1 - y0) / this.c); this.m = new Uint8Array(this.nx * this.ny); }
  _caja(bb, f) { const c = this.c; for (let j = Math.max(0, Math.floor((bb[1] - this.y0) / c)); j <= Math.min(this.ny - 1, Math.floor((bb[3] - this.y0) / c)); j++) for (let i = Math.max(0, Math.floor((bb[0] - this.x0) / c)); i <= Math.min(this.nx - 1, Math.floor((bb[2] - this.x0) / c)); i++) if (!this.m[j * this.nx + i] && f(this.x0 + (i + .5) * c, this.y0 + (j + .5) * c)) this.m[j * this.nx + i] = 1; }
  poli(P, margen) { const m = margen || 0; this._caja(bbox(P, m), (x, y) => dentro(x, y, P) || (m > 0 && dlinea(x, y, P, true) < m)); }
  linea(P, r) { for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k]; this._caja([Math.min(a[0], b[0]) - r, Math.min(a[1], b[1]) - r, Math.max(a[0], b[0]) + r, Math.max(a[1], b[1]) + r], (x, y) => dseg(x, y, a, b) < r); } }
  en(x, y) { const i = Math.floor((x - this.x0) / this.c), j = Math.floor((y - this.y0) / this.c); return i >= 0 && j >= 0 && i < this.nx && j < this.ny && this.m[j * this.nx + i] === 1; }
  /* quita los árboles del mapa que caen en lo marcado y veda ahí el monte silvestre */
  aplica() {
    for (let j = Math.max(0, Math.floor(this.y0 / 60)); j <= Math.min(W.ly - 1, Math.floor((this.y0 + this.ny * this.c) / 60)); j++) for (let i = Math.max(0, Math.floor(this.x0 / 60)); i <= Math.min(W.lx - 1, Math.floor((this.x0 + this.nx * this.c) / 60)); i++) { const ci = j * W.lx + i, T0 = W.cellPT[ci]; if (!T0 || !T0.length) continue; const keep = []; for (let k = 0; k < T0.length; k += 2) if (!this.en(T0[k], T0[k + 1])) keep.push(T0[k], T0[k + 1]); W.cellPT[ci] = keep; }
    (W.sinMonte = W.sinMonte || []).push(this);
  }
}

/* ───────── terrazas ─────────
   lista: [{ Q: [contornos que comparten nivel], b: metros de talud, h: cota (si no se da, la mediana del relieve bajo ellos) }].
   Dentro de una terraza el suelo es su cota; fuera, el relieve se acerca a ella en los b metros del talud. Devuelve la explanada para W.pads. */
export function explanadas(lista, B) {
  const E = lista.map(e => { let bb = [1e9, 1e9, -1e9, -1e9]; for (const P of e.Q) { const q = bbox(P, e.b || B); bb = [Math.min(bb[0], q[0]), Math.min(bb[1], q[1]), Math.max(bb[2], q[2]), Math.max(bb[3], q[3])]; } return { Q: e.Q, bb, b: e.b || B, h: e.h === undefined ? null : e.h, dh: e.dh || 0 }; });
  const cota = e => { const Z = []; for (const P of e.Q) { const bb = bbox(P, 0); for (let y = bb[1]; y <= bb[3]; y += 4) for (let x = bb[0]; x <= bb[2]; x += 4) if (dentro(x, y, P)) Z.push(gzRaw(x, y)); if (!Z.length) for (const p of P) Z.push(gzRaw(p[0], p[1])); } Z.sort((a, b) => a - b); return Z[Z.length >> 1] + e.dh; };
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const e of E) { x0 = Math.min(x0, e.bb[0]); y0 = Math.min(y0, e.bb[1]); x1 = Math.max(x1, e.bb[2]); y1 = Math.max(y1, e.bb[3]); }
  const f = (x, y, z) => {
    for (const e of E) { if (x < e.bb[0] || x > e.bb[2] || y < e.bb[1] || y > e.bb[3]) continue; for (const P of e.Q) if (dentro(x, y, P)) { if (e.h === null) e.h = cota(e); return e.h; } }
    for (const e of E) { if (x < e.bb[0] || x > e.bb[2] || y < e.bb[1] || y > e.bb[3]) continue; let d = 1e9; for (const P of e.Q) d = Math.min(d, dlinea(x, y, P, true)); if (d >= e.b) continue; if (e.h === null) e.h = cota(e); const t = 1 - d / e.b; z += (e.h - z) * t * t * (3 - 2 * t); }
    return z; };
  return { x0, y0, x1, y1, top: f, cut: f, calles: true, E };
}
