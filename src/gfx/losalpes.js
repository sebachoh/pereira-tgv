/* Los Alpes (Pereira): el barrio de torres y casas entre la avenida Circunvalar y la avenida Pinares, calles 13 a 8.

   · Límites: al norte, el fondo de la Circunvalar (circunvalar.js) y el Parque La Julia (parquejulia.js); al oriente, la calle 8; al occidente, la
     calle 13; al sur, la mitad de la manzana entre las carreras 16 Bis y 17 (la 17 es la avenida Pinares, pinares.js).
   · Calles: carreras 15, 15 Bis, 16 y 16 Bis, y calles 8 a 13, con la glorieta de la 8 Bis. Los ejes son de OpenStreetMap y el ancho, el de la foto
     aérea de Esri. Van fundidas en una sola calzada (losalpesdata.js), de la que salen sardinel, franja verde y andén.
   · Relieve: el del juego corregido con las cotas del IGAC 1:1.000; las calles quedan a nivel de lado a lado.
   · Edificios: plantas del IGAC y del mapa, 270 en total. Las fachadas (color, balcones, rejas, primer piso) siguen Street View de abril de 2024 en
     los nueve puntos que se miraron; las demás van por el estilo de su cuadra y son estimadas, igual que los pisos de las torres recientes.
   · Cada piso se levanta vano por vano: donde hay un vecino pegado el muro va ciego, y donde hay aire salen balcones de verdad.
   Los datos los escribe tools/losalpes.py; las fichas de los edificios están en tools/losalpes.json. */
import * as THREE from 'three';
import { lerp, clamp } from '../util.js';
import { W, M as META, gz, gzDraw } from '../world.js';
import { G } from './scene.js';
import { Obra, Mascara, areaP, dentro, dlinea, centro, caja, bbox, hash, rnd } from './bloques.js';
import { cyl, beam, box } from './victoria.js';
import { tex } from './landmarks.js';
import { poner } from './carros.js';
import { arbol } from './arboles.js';
import { tinte as C } from './plazasol.js';
import { materiales } from './circunvalar.js';
import { TRK } from './trackgfx.js';
import { ALP as D } from './losalpesdata.js';

export const ALPES = { ready: false, listo: false, group: null, tri: 0, casas: 0, balcones: 0, arboles: 0, carros: 0, ocultos: 0, fuera: [], bocas: [] };
/* lo que otra zona hace a su manera (zelva.js: la calle 8 y su torre): ahí no van ni árboles, ni postes, ni carros, ni edificio */
const enBoca = (x, y) => ALPES.bocas.some(f => f(x, y));   /* bocacalles que otra zona termina: el sardinel y el andén se abren */
const ajena = (x, y) => ALPES.fuera.some(f => f(x, y));
const X0 = 3370, Y0 = 2420, X1 = 3930, Y1 = 2800, enCaja = (x, y) => x > X0 && x < X1 && y > Y0 && y < Y1;
const suelo = (x, y) => Math.max(gz(x, y), gzDraw(x, y)), ZC = .15, ZA = .32, PISO = 2.9, VANO = 3.2;
const enZona = (x, y) => enCaja(x, y) && dentro(x, y, D.zona);

/* ───────── el relieve ───────── */
export function padLosAlpes() {
  const g = D.dz, dz = (x, y) => { const fx = (x - g.x0) / g.p, fy = (y - g.y0) / g.p; if (fx < 0 || fy < 0 || fx >= g.nx - 1 || fy >= g.ny - 1) return 0; const i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * g.nx + i, q = g.v; return ((q[k] * (1 - u) + q[k + 1] * u) * (1 - v) + (q[k + g.nx] * (1 - u) + q[k + g.nx + 1] * u) * v) / 10; };
  const top = (x, y, z) => z + dz(x, y); (W.pads = W.pads || []).push({ x0: g.x0, y0: g.y0, x1: g.x0 + g.p * (g.nx - 1), y1: g.y0 + g.p * (g.ny - 1), calles: true, top, cut: top }); ALPES.pad = true;
}

/* ───────── la calzada, para preguntar por ella ───────── */
const REJ = new Map(), CEL = 12;
for (const L of D.bordes) for (let k = 1; k < L.length; k++) { const a = L[k - 1], b = L[k], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)), ya = new Set(); for (let i = 0; i <= n; i++) { const c = Math.floor(lerp(a[0], b[0], i / n) / CEL) + '_' + Math.floor(lerp(a[1], b[1], i / n) / CEL); if (!ya.has(c)) { ya.add(c); (REJ.get(c) || REJ.set(c, []).get(c)).push([a, b]); } } }
/* distancia al sardinel, hasta 12 m */
function dBorde(x, y) { let d = CEL; const i = Math.floor(x / CEL), j = Math.floor(y / CEL); for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const S = REJ.get((i + p) + '_' + (j + q)); if (S) for (const s of S) d = Math.min(d, dlinea(x, y, s)); } return d; }
const CZ = [...D.asf, ...D.con].map(([P, H]) => ({ P, H, b: bbox(P, 0) }));
const enCalzada = (x, y) => CZ.some(c => x > c.b[0] && x < c.b[2] && y > c.b[1] && y < c.b[3] && dentro(x, y, c.P) && !c.H.some(h => dentro(x, y, h)));
const enVia = (x, y, m) => enCaja(x, y) && (enCalzada(x, y) || dBorde(x, y) < m);
/* los que dan a la Circunvalar entre las calles 9 y 7 los levanta circunfrentes.js */
const CIRCUN = new Set(['g31', 'g8', '2224', '2225', '2226', '1883', '1884', '1885', '1886']);
const ED = D.edif.filter(e => !CIRCUN.has(e[0])).map(([id, h, t, e, P]) => ({ id, h, t, e, P, b: bbox(P, 0), c: centro(P) }));
const enEdif = (x, y, m, sin) => { for (const e of ED) if (e !== sin && x > e.b[0] - m && x < e.b[2] + m && y > e.b[1] - m && y < e.b[3] + m && (dentro(x, y, e.P) || (m > 0 && dlinea(x, y, e.P, true) < m))) return e; return null; };

/* ───────── un eje con abscisas ───────── */
class Eje {
  constructor(P) { this.P = P; this.S = [0]; for (let k = 1; k < P.length; k++) this.S.push(this.S[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); this.L = this.S[P.length - 1]; }
  at(s) { const { P, S } = this; s = clamp(s, 0, this.L); let k = 1; while (k < P.length - 1 && S[k] < s) k++; const a = P[k - 1], b = P[k], l = S[k] - S[k - 1] || 1, t = (s - S[k - 1]) / l; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), (b[0] - a[0]) / l, (b[1] - a[1]) / l]; }
  pt(s, o) { const q = this.at(s); return [q[0] - q[3] * o, q[1] + q[2] * o]; }   /* o > 0: a la izquierda del avance */
}
const EJ = D.ejes.map(([n, h, m, P]) => Object.assign(new Eje(P), { n, h, m })), eje = (n, k) => EJ.filter(e => e.n === n)[k || 0];
const GLO = [3792.7, 2717.4];

/* dónde crece el monte: la quebrada con su guadual y el bosque del oriente (foto aérea) */
const BOSQUES = [
  [[[3476, 2650], [3484, 2676], [3496, 2696], [3503, 2684], [3494, 2664], [3493, 2646], [3503, 2626], [3510, 2612], [3505, 2596], [3516, 2584], [3498, 2574], [3482, 2590], [3464, 2606], [3458, 2628], [3462, 2640]], 'guadua', 4.4],
  [[[3516, 2590], [3548, 2592], [3562, 2586], [3582, 2592], [3600, 2604], [3622, 2602], [3630, 2616], [3637, 2590], [3624, 2580], [3596, 2584], [3578, 2572], [3556, 2576], [3524, 2574]], 'guadua', 4.6],
  [[[3390, 2656], [3412, 2648], [3440, 2642], [3456, 2640], [3456, 2622], [3432, 2624], [3416, 2628], [3400, 2640], [3388, 2648]], 'guadua', 5],
  [[[3632, 2588], [3654, 2592], [3668, 2572], [3684, 2548], [3700, 2540], [3736, 2548], [3770, 2552], [3812, 2550], [3824, 2520], [3818, 2498], [3796, 2486], [3772, 2496], [3744, 2494], [3730, 2520], [3690, 2526], [3660, 2534], [3640, 2546], [3626, 2566]], 'mixto', 6.2],
  [[[3818, 2508], [3850, 2512], [3862, 2502], [3850, 2494], [3822, 2494]], 'mixto', 7], [[[3556, 2740], [3566, 2752], [3576, 2744], [3568, 2732]], 'mixto', 6]];

/* ───────── antes de levantar la ciudad ───────── */
export function prepLosAlpes() {
  if (!ALPES.pad || !W.roads || !W.cellPT) return; const gancho = (Q, k, f) => { const pv = Q[k]; Q[k] = (x, y) => (pv && pv(x, y)) || f(x, y); };
  const mia = m => (x, y) => enZona(x, y) && enVia(x, y, m), todo = (x, y) => enZona(x, y);
  W.roads.forEach(r => { const Q = r.P; if (Q.rio || Q.alp) return; let ok = false, n = 0, t = 0; for (let k = 0; k < Q.length; k += 2) { t++; if (enCaja(Q[k], Q[k + 1])) ok = true; if (enZona(Q[k], Q[k + 1])) n++; } if (!ok) return; Q.alp = true;
    if (r.cls >= 5) { if (n === t) { Q.covered = true; for (const h of ['sinCalzada', 'sinAnden', 'sinPoste', 'sinFarola']) gancho(Q, h, () => true); } else for (const h of ['sinCalzada', 'sinAnden']) gancho(Q, h, mia(6)); return; }   /* senderos y entradas: van aquí con las zonas duras */
    let en = 0, propia = 0; for (let k = 2; k < Q.length; k += 2) for (const u of [.1, .3, .5, .7, .9]) { const x = lerp(Q[k - 2], Q[k], u), y = lerp(Q[k - 1], Q[k + 1], u), l = Math.hypot(Q[k] - Q[k - 2], Q[k + 1] - Q[k - 1]); if (enZona(x, y)) { en += l; if (enCalzada(x, y)) propia += l; } }
    gancho(Q, 'sinCalzada', mia(propia < en * .7 ? 6 : .4));   /* las entradas a predios que no van aquí se cortan antes del andén */
    for (const h of ['sinAnden', 'sinPoste', 'sinFarola']) gancho(Q, h, todo); });
  if (W.junc) for (const J of W.junc) if (enZona(J.x, J.y) && enVia(J.x, J.y, 1)) { J.sinAnden = true; J.lift = -3; }
  { const pv = W.sinSenal; W.sinSenal = (x, y) => (pv && pv(x, y)) || enZona(x, y); }
  { const pv = W.sinZona; W.sinZona = (x, y) => (pv && pv(x, y)) || (enZona(x, y) && enVia(x, y, 3)); }
  for (const b of D.quita) if (!W.bHide[b]) { W.bHide[b] = 1; ALPES.ocultos++; }
  for (let b = 0; b < W.nb; b++) if (!W.bHide[b] && enCaja(W.bCx[b], W.bCy[b]) && enEdif(W.bCx[b], W.bCy[b], 0)) { W.bHide[b] = 1; ALPES.ocultos++; }
  const m = new Mascara(X0, Y0, X1, Y1, 2); m.poli(D.zona, 0); m.aplica();   /* todo el verde del barrio se pone a mano */
  if (META.labels && !META.labels.some(l => l[0] === 'Los Alpes')) META.labels.push(['Los Alpes', 3640, 2690, 2]);
  ALPES.listo = true;
}

/* ───────── fachadas ─────────
   Un lienzo son 4 columnas (0 ventana, 1 ventana chica, 2 puerta de balcón, 3 paño liso de acento) × 4 filas (tres pisos tipo con distintas
   cortinas y, abajo, el primer piso: 0 vitrina o vestíbulo, 1 garaje, 2 ventana con reja, 3 muro liso del color del edificio). */
const F = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const ladrillo = (c, R, x, y, w, h, base) => { F(c, x, y, w, h, base); for (let j = 0, q = y; q < y + h - .01; q += .085, j++) for (let p = x - (j & 1) * .125; p < x + w; p += .25) { const a = Math.max(x, p), b = Math.min(x + w, p + .24); if (b > a) { c.fillStyle = ['rgba(120,50,30,.16)', 'rgba(255,190,150,.1)', 'rgba(60,20,10,.12)', 'rgba(0,0,0,0)'][(R() * 4) | 0]; c.fillRect(a, q, b - a, .073); } } c.fillStyle = 'rgba(235,215,195,.24)'; for (let q = y; q < y + h; q += .085) c.fillRect(x, q + .073, w, .012); };
const TX = {
  bl: { b: '#dddcd6', ac: '#8d97a3', mar: '#dfe2e3', v: ['#33424d', '#6e8794'], pb: '#c9c7c0' },
  br: { b: '#dedad0', ac: '#cdc8bc', mar: '#6b4f3a', v: ['#2a2723', '#5d564c'], pb: '#cdc8bb' },
  la: { b: '#b8623f', ac: '#dbd7cc', mar: '#dedad0', v: ['#2d3840', '#5d707a'], pb: '#a9573a', lad: 1 },
  cr: { b: '#ddd2ba', ac: '#c4b18c', mar: '#f6f3ea', v: ['#343c40', '#6b7a80'], pb: '#cbbfa5' },
  co: { b: '#b9b8b2', ac: '#8a5a43', mar: '#4a4e52', v: ['#2c3a42', '#6d868f'], pb: '#a5a49e', enc: 1 },
  vi: { b: '#d4d5d3', ac: '#5a6067', mar: '#3b4046', v: ['#2f4a58', '#86a9b6'], pb: '#d9dad8', gr: 1 },
  ca: { b: '#e2dfd6', ac: '#cdc7b8', mar: '#5a4030', v: ['#37352f', '#77756a'], pb: '#d3cec2', reja: 1 } };
const LUZ = ['#ffd58a', '#ffe3ae', '#cfd8ea', '#ffc978'], prende = (r, b, s) => hash(r * 5.3 + b * 3.7 + s) < .4;
function pared(c, R, t, x, y, w, h, col) {
  if (t.lad && col !== t.ac) return ladrillo(c, R, x, y, w, h, col); F(c, x, y, w, h, col);
  for (let k = 0; k < 46; k++) { const a = .5 + R() * 1.3, p = x + R() * w, q = y + R() * h, g = c.createRadialGradient(p, q, 0, p, q, a), l = R() < .5; g.addColorStop(0, l ? 'rgba(90,86,74,.05)' : 'rgba(255,255,255,.06)'); g.addColorStop(1, l ? 'rgba(90,86,74,0)' : 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x, y, w, h); } for (let k = 0; k < 7; k++) { const p = x + R() * w, a = h * (.2 + R() * .6), g = c.createLinearGradient(0, y + h, 0, y + h - a); g.addColorStop(0, 'rgba(70,66,56,.07)'); g.addColorStop(1, 'rgba(70,66,56,0)'); c.fillStyle = g; c.fillRect(p, y + h - a, .03 + R() * .1, a); } if (t.enc && col !== t.ac) { c.fillStyle = 'rgba(0,0,0,.09)'; for (let q = y; q < y + h; q += .72) c.fillRect(x, q, w, .018); for (let p = x; p < x + w; p += 1.6) c.fillRect(p, y, .018, h); }
}
function hueco(c, R, t, x, y, w, h, o) {   /* ventana: marco, vidrio con cielo reflejado, cortina y sombra del alféizar */
  F(c, x - .05, y - .05, w + .1, h + .1, 'rgba(0,0,0,.28)'); F(c, x - .035, y - .035, w + .07, h + .07, t.mar); const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, t.v[0]); g.addColorStop(.55, t.v[1]); g.addColorStop(1, t.v[0]); c.fillStyle = g; c.fillRect(x + .03, y + .03, w - .06, h - .06);
  const q = o.cor; if (q) { const a = .16 + R() * .28; c.fillStyle = ['rgba(238,232,218,.72)', 'rgba(214,205,188,.7)', 'rgba(245,244,240,.62)'][(R() * 3) | 0]; if (q & 1) c.fillRect(x + .04, y + .04, w * a, h - .08); if (q & 2) c.fillRect(x + w * (1 - a) - .04, y + .04, w * a, h - .08); c.fillStyle = 'rgba(0,0,0,.08)'; for (let p = x + .08; p < x + w - .06; p += .11) if ((q & 1 && p < x + w * a) || (q & 2 && p > x + w * (1 - a))) c.fillRect(p, y + .04, .02, h - .08); }
  c.fillStyle = 'rgba(255,255,255,.1)'; c.beginPath(); c.moveTo(x + w * .15, y + .04); c.lineTo(x + w * .4, y + .04); c.lineTo(x + w * .75, y + h - .04); c.lineTo(x + w * .5, y + h - .04); c.closePath(); c.fill();
  const n = o.n || 2; for (let k = 1; k < n; k++) F(c, x + w * k / n - .025, y, .05, h, t.mar); if (o.t) F(c, x, y + h * o.t, w, .045, t.mar); F(c, x, y + h - .07, w, .07, 'rgba(0,0,0,.32)'); if (!o.p) { F(c, x - .09, y - .1, w + .18, .065, t.lad ? '#dcd6c9' : 'rgba(255,255,255,.55)'); F(c, x - .09, y - .15, w + .18, .05, 'rgba(0,0,0,.18)'); }
  if (o.reja) { for (let p = x + .05; p < x + w; p += .13) F(c, p, y, .022, h, '#3a2f27'); for (const f of [.02, .5, .97]) F(c, x, y + h * f - .015, w, .03, '#3a2f27'); }
}
function celda(c, t, r, b, noche, R) {
  const w = VANO, h = PISO, L = (x, y, a, q, s) => { if (prende(r, b, s || 1)) F(c, x, y, a, q, LUZ[(r * 3 + b) % 4]); else F(c, x, y, a, q, '#0b0a08'); };
  if (noche) { if (r < 3) { if (b === 0) L(.45, .95, 2.3, 1.4); else if (b === 1) L(1.05, 1.15, 1.1, 1.1); else if (b === 2) L(.35, .08, 2.5, 2.2); } else if (b === 0) F(c, .3, .1, 2.6, 2.3, '#ffe2ad'); else if (b === 2) L(.7, .95, 1.8, 1.3, 2); return; }
  const base = r === 3 ? t.pb : t.b; pared(c, R, t, 0, 0, w, h, r < 3 && b === 3 ? t.ac : base);
  if (r < 3) {
    if (t.lad) { F(c, 0, 0, w, .2, '#ddd7ca'); F(c, 0, .2, w, .025, 'rgba(0,0,0,.25)'); }
    if (b === 0) { if (t === TX.bl) F(c, .1, .3, 3, .52, t.ac); hueco(c, R, t, .45, .95, 2.3, 1.42, { n: 3 - (r === 1), cor: (R() * 4) | 0 }); }
    else if (b === 1) hueco(c, R, t, 1.05, 1.15, 1.1, 1.12, { n: 2, cor: (R() * 3) | 0 });
    else if (b === 2) { F(c, .2, .02, 2.8, 2.5, 'rgba(0,0,0,.16)'); hueco(c, R, t, .35, .06, 2.5, 2.3, { n: 3, cor: 1 + ((R() * 3) | 0), p: 1 }); }
    else { if (t.gr || t.enc) { c.fillStyle = 'rgba(0,0,0,.16)'; for (let q = .2; q < h; q += .24) c.fillRect(0, q, w, .02); } else if (!t.lad) { c.fillStyle = 'rgba(0,0,0,.07)'; c.fillRect(0, h * .5, w, .02); } }
    F(c, 0, 0, w, .025, 'rgba(0,0,0,.18)'); F(c, 0, h - .05, w, .05, 'rgba(0,0,0,.07)'); return;
  }
  if (b === 0) { F(c, .2, 0, 2.8, 2.52, 'rgba(0,0,0,.25)'); hueco(c, R, t, .3, .06, 2.6, 2.34, { n: 3, t: .78, p: 1 }); c.fillStyle = 'rgba(255,225,170,.1)'; c.fillRect(.35, .1, 2.5, 1.7); }
  else if (b === 1) { const k = t.reja || t === TX.br ? '#6a4331' : '#8b9196'; F(c, .22, 0, 2.76, 2.36, 'rgba(0,0,0,.35)'); F(c, .3, 0, 2.6, 2.28, k); for (let q = .12; q < 2.28; q += .19) { F(c, .3, q, 2.6, .025, 'rgba(0,0,0,.28)'); F(c, .3, q + .025, 2.6, .02, 'rgba(255,255,255,.14)'); } }
  else if (b === 2) hueco(c, R, t, .7, .95, 1.8, 1.32, { n: 2, reja: 1, cor: 3 });
  F(c, 0, 0, w, .32, 'rgba(60,58,50,.17)'); F(c, 0, h - .06, w, .06, 'rgba(0,0,0,.12)');
}
let FA = null;
function fachadas() {
  if (FA) return FA; FA = {}; let s = 311;
  const lienzo = (t, noche, sd) => { const N = noche ? 256 : 1024, q = N / 4, R = rnd(sd), T = tex(N, N, c => { for (let r = 0; r < 4; r++) for (let b = 0; b < 4; b++) { c.save(); c.beginPath(); c.rect(b * q, r * q, q, q); c.clip(); c.translate(b * q, (r + 1) * q); c.scale(q / VANO, -q / PISO); if (noche) F(c, 0, 0, VANO, PISO, '#000'); celda(c, t, r, b, noche, R); c.restore(); } }); if (noche) T.anisotropy = 2; return T; };
  for (const k in TX) { const m = new THREE.MeshStandardMaterial({ map: lienzo(TX[k], false, s += 97), emissiveMap: lienzo(TX[k], true, 5), emissive: 0xffffff, emissiveIntensity: 0, roughness: .86, metalness: 0, vertexColors: true, side: THREE.DoubleSide }); m.userData.night = .6; FA[k] = m; }
  TRK.nightMats = (TRK.nightMats || []).concat(Object.values(FA)); return FA;
}
/* estilos: lienzo, tintes, baranda (vid vidrio, mur antepecho macizo, rej hierro), ritmo de los vanos y primer piso */
const ES = {
  abg: { x: 'bl', bal: 'vid', s: ['0230', '2032', '0220'], pb: 'res', banda: 1 }, cur: { x: 'bl', bal: 'vid', s: ['0232', '2032'], pb: 'res', banda: 1, corr: (nx, ny) => nx * -.75 + ny * .66 > .15 }, cub: { x: 'bl', bal: 'vid', s: ['0220', '2302'], pb: 'res', banda: 1, corr: (nx, ny) => nx * -.6 + ny * -.8 > .35 },
  acg: { x: 'bl', col: ['#f4f5f6'], bal: 'mur', s: ['0310', '0130', '0031'], pb: 'res' }, abv: { x: 'br', bal: 'mur', s: ['0220', '2002', '0120'], pb: 'res', banda: 1 }, bro: { x: 'br', bal: null, s: ['0010', '0100'], pb: 'res' },
  red: { x: 'br', bal: 'mur', s: ['2022', '0220'], pb: 'res', banda: 1, corr: (nx, ny) => nx * -.55 + ny * .83 > .72 }, bei: { x: 'cr', col: ['#fff4e6'], bal: 'rej', s: ['3203', '0230'], pb: 'loc', banda: 1 }, pfr: { x: 'co', col: ['#f6f3ee'], bal: null, s: ['0030', '3000'], pb: 'loc' },
  acn: { x: 'co', col: ['#f2f2ef'], bal: 'vid', s: ['2320', '0232'], pb: 'gar', banda: 1 }, alb: { x: 'la', bal: 'mur', s: ['0230', '3220', '0320'], pb: 'res', banda: 1 }, alc: { x: 'la', bal: null, s: ['0030'], pb: 'loc' }, lad: { x: 'la', bal: 'rej', s: ['0120', '0210'], pb: 'cas' },
  ara: { x: 'la', bal: null, s: ['0130', '0310'], pb: 'cas' }, abe: { x: 'cr', col: ['#ffffff', '#f3e8d4', '#e6dfd4', '#efe9e4'], bal: 'mur', s: ['0210', '2012', '0120'], pb: 'gar', banda: 1 }, cre: { x: 'cr', bal: 'rej', s: ['0202', '2002'], pb: 'cas' },
  caf: { x: 'ca', bal: 'rej', s: ['0202', '2020'], pb: 'cas' }, cas: { x: 'ca', col: ['#ffffff', '#fbecd0', '#dde6ea', '#efd9c4', '#e4ead6', '#f4e2b8', '#d8d4cc'], bal: 'rej', s: ['0120', '0021', '1020'], pb: 'cas' }, ocr: { x: 'ca', col: ['#fff3d6'], bal: 'mur', s: ['0200', '0020'], pb: 'gar' },
  azu: { x: 'bl', col: ['#ffffff'], bal: 'mur', s: ['0220', '2002'], pb: 'loc', banda: 1, marco: '#3a63b4' }, ama: { x: 'br', col: ['#fffaf0'], bal: 'mur', s: ['0220', '2022'], pb: 'res', banda: '#e2b340' }, gri: { x: 'co', bal: 'rej', s: ['0120', '0201'], pb: 'gar' },
  obr: { x: 'co', col: ['#ffffff'], bal: 'vid', s: ['0230', '2032'], pb: 'gar', banda: 1 }, ofi: { x: 'vi', bal: null, s: ['0003', '0300', '0030'], pb: 'loc' }, loc: { x: 'vi', col: ['#ffffff', '#f2e6d2', '#dfe3e6', '#ead9c6'], bal: null, s: ['0010', '1003', '0310'], pb: 'loc' },
  oko: { x: 'bl', col: ['#f7f8f8'], bal: 'vid', s: ['2202', '0220'], pb: 'loc', banda: 1 }, nav: { x: 'vi', bal: null, s: ['3333'], pb: 'loc' }, nar: { x: 'ca', col: ['#e0985f'], bal: null, s: ['0010'], pb: 'loc' }, ver: { x: 'vi', col: ['#5d8068'], bal: null, s: ['0303'], pb: 'loc' }, idi: { x: 'vi', col: ['#ffffff'], bal: null, s: ['0000'], pb: 'loc' } };
const TI = ['#ffffff', '#f6f1e6', '#eceff2', '#f3e9da', '#e6e4df'];
/* las que no tienen ficha salen de su altura y su planta */
const deducido = e => { const A = Math.abs(areaP(e.P)), r = hash(e.c[0] * .37 + e.c[1] * .61); return e.h > 16 ? (r < .5 ? 'abv' : 'abe') : e.h > 9.2 ? (r < .4 ? 'abe' : r < .6 ? 'lad' : r < .8 ? 'gri' : 'loc') : A > 230 && r < .5 ? 'loc' : r < .18 ? 'ocr' : r < .32 ? 'cre' : r < .42 ? 'ara' : 'cas'; };

/* ───────── construcción ───────── */
const BLA = C('#ecece6'), AMA = C('#e3b21c'), GRIS = C('#cfcdc5'), LOSA = C('#c9c5ba'), PAVI = C('#b7b1a2');
export function buildLosAlpes() {
  if (!ALPES.listo || ALPES.ready) return;
  const O = new Obra('los-alpes'), M = materiales(), R = rnd(1931), LUCES = [];
  const K = { O, M, R, LUCES, Ba: O.buf(M.asf, false, 2), Bn: O.buf(M.con, false, 2), Bv: O.buf(M.pas, false, 2), Bp: O.buf(M.pint, false, 3), Bc: O.buf(M.negro, false),
    liso: O.buf(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: THREE.DoubleSide })), vid: O.buf(new THREE.MeshStandardMaterial({ color: 0xa9cdd6, transparent: true, opacity: .38, roughness: .08, metalness: .35, depthWrite: false, side: THREE.DoubleSide }), false, 4),
    rej: O.buf(new THREE.MeshStandardMaterial({ roughness: .6, side: THREE.DoubleSide, alphaTest: .4, map: (() => { const t = tex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#2b2724'; for (let x = 4; x < w; x += 16) c.fillRect(x, 0, 5, h); c.fillRect(0, 0, w, 9); c.fillRect(0, h - 9, w, 9); }); t.wrapS = THREE.RepeatWrapping; return t; })() })),
    pon: (p, h, e, dz) => { if (ajena(p[0], p[1])) return; arbol(p[0], p[1], h, e, { z: suelo(p[0], p[1]) + (dz || 0) }); ALPES.arboles++; }, carro: (p, d, z, taxi) => { const tx = taxi === undefined ? R() < .12 : taxi; if (ajena(p[0], p[1])) return; poner(p, d, z === undefined ? suelo(p[0], p[1]) + ZC : z, { taxi: tx }); ALPES.carros++; } };
  calles(K); for (const e of ED) if (!ajena(e.c[0], e.c[1])) levanta(K, e); glorieta(K); rincones(K); verdes(K); redes(K); charcos(O, LUCES);
  const g = O.fin(); G.scene.add(g); ALPES.group = g; ALPES.tri = O.tri; ALPES.ready = true;
}

/* ───────── calles ───────── */
function calles(K) {
  const { O, M, Ba, Bn, Bv, Bp, carro, R, LUCES } = K;
  const tiende = (B, L, dz, t, col, max) => { for (const [P, H] of L) { const n0 = B.c.length; losa(B, P, H, dz, t, max || 3, dz === ZC ? null : enBoca); if (col) for (let i = n0; i < B.c.length; i += 3) { B.c[i] = col[0]; B.c[i + 1] = col[1]; B.c[i + 2] = col[2]; } } };
  tiende(Ba, D.asf, ZC, 12); tiende(Bn, D.con, ZC, 3.4, PAVI); tiende(Bv, D.verde, ZA - .03, 4); tiende(Bn, D.anden, ZA, 2.4, LOSA); tiende(Bn, D.sard, ZA, 3, GRIS); tiende(Bn, D.patio, .1, 2.6, C('#bdb8ac'), 4);
  /* la cara del sardinel */
  for (const L of D.bordes) for (let k = 1; k < L.length; k++) { const a = L[k - 1], b = L[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / 3)); for (let i = 0; i < n; i++) { const p = [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)], q = [lerp(a[0], b[0], (i + 1) / n), lerp(a[1], b[1], (i + 1) / n)]; if (!enZona(p[0], p[1]) || enBoca((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) continue; const zp = suelo(p[0], p[1]), zq = suelo(q[0], q[1]); Bn.quad([p[0], p[1], zp + ZC - .06], [q[0], q[1], zq + ZC - .06], [q[0], q[1], zq + ZA], [p[0], p[1], zp + ZA], [0, 0, l / n / 3, 0, l / n / 3, .06, 0, .06], GRIS); } }
  /* pintura */
  const z3 = (p, dz) => [p[0], p[1], suelo(p[0], p[1]) + ZC + (dz || .03)], raya = (E, s0, s1, o, w, col, trazo, hueco) => { const paso = trazo || 3; for (let s = s0; s < s1; s += paso + (hueco || 0)) { const e = Math.min(s1, s + paso); const m = E.at((s + e) / 2); if (!enZona(m[0], m[1])) continue; Bp.quad(z3(E.pt(s, o + w)), z3(E.pt(s, o)), z3(E.pt(e, o)), z3(E.pt(e, o + w)), null, col); } };
  const cebra = (E, s, h) => { for (let o = -h + .3; o < h - .5; o += 1) Bp.quad(z3(E.pt(s, o + .5)), z3(E.pt(s, o)), z3(E.pt(s + 3, o)), z3(E.pt(s + 3, o + .5)), null, BLA); };
  const flecha = (E, s, o, g) => { const p = (u, v) => z3(E.pt(s + u * g, o + v), .035), q = (a, b, c, d) => (g > 0 ? Bp.quad(a, b, c, d, null, BLA) : Bp.quad(b, a, d, c, null, BLA)); q(p(0, .09), p(0, -.09), p(1.7, -.09), p(1.7, .09)); Bp.tri(p(1.7, .38), p(1.7, -.38), p(2.8, 0), null, BLA); };
  { const [A, B, E] = [eje('cra15', 0), eje('cra15', 1), eje('cra15', 2)]; raya(A, 6, A.L - 8, -.06, .12, BLA, 3, 4); raya(B, 5, B.L - 7, -.06, .12, BLA, 3, 4); raya(E, 14, E.L - 12, -.06, .12, BLA, 3, 4); for (const [Q, a, b] of [[B, 14, B.L - 14], [E, 60, E.L - 16]]) for (const o of [Q.h - .3, -Q.h + .2]) raya(Q, a, b, o, .1, BLA);
    for (const s of [22, 70]) { flecha(B, s, -1.8, 1); flecha(B, s + 4, 1.8, 1); } flecha(E, 40, 2, 1); flecha(A, 40, -1.6, 1); cebra(E, 80, E.h); cebra(A, A.L - 11, A.h); }
  { const [A, B] = [eje('cra15b', 0), eje('cra15b', 1)]; for (const [Q, a, b] of [[A, 7, A.L - 4], [B, 8, B.L - 9]]) for (const o of [.08, -.2]) raya(Q, a, b, o, .12, AMA, 2.6, 2.6); cebra(B, 10, B.h); cebra(B, B.L - 13, B.h); }
  { const Q = eje('cl8'); for (const o of [.08, -.2]) raya(Q, 10, Q.L - 6, o, .12, AMA); const T = eje('cl11'); raya(T, 9, T.L - 17, -.06, .12, BLA, 2, 3); const N = eje('cl11n'); raya(N, 6, N.L - 8, -.06, .12, BLA, 2, 3); cebra(N, N.L - 12, N.h); cebra(eje('cl10b'), eje('cl10b').L - 13, 3.4); cebra(eje('cl12n'), 10, 3.6); cebra(eje('cl13n'), 8, 4); }
  /* PARE, en las bocas que salen a una carrera */
  { const mp = new THREE.MeshStandardMaterial({ transparent: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -6, map: tex(256, 160, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#efefe9'; c.font = '700 120px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.translate(w / 2, h / 2); c.scale(.8, 1.25); c.fillText('PARE', 0, 6); c.restore(); }) }), B = O.buf(mp, false, 4);
    for (const [E, s, g, o] of [[eje('cl11'), 88, 1, 0], [eje('cl9'), 45, 1, -1.7], [eje('cl10b'), 9, -1, 0], [eje('cl12'), 9, -1, 1.6], [eje('cra16', 1), 32, 1, 0], [eje('cl11s', 0), 12, -1, 2]]) { const a = Math.min(1.5, E.h - 1), p = (u, v) => z3(E.pt(s + u * g, o - v * g), .045); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const u = i / 3, U = (i + 1) / 3, v = j / 4, V = (j + 1) / 4, f = t => a * (2 * t - 1); B.quad(p(u * 2.2, f(v)), p(u * 2.2, f(V)), p(U * 2.2, f(V)), p(U * 2.2, f(v)), [v, u, V, u, V, U, v, U]); } Bp.quad(p(3, -a - .3), p(3, a + .3), p(3.35, a + .3), p(3.35, -a - .3), null, BLA); } }
  /* tapas de alcantarilla y sumideros */
  for (const E of EJ) for (let s = 14; s < E.L - 6; s += 34) { const p = E.pt(s, .9); if (!enZona(p[0], p[1])) continue; const z = suelo(p[0], p[1]) + ZC, n = 12; for (let k = 0; k < n; k++) { const a = k / n * 6.28319, b = (k + 1) / n * 6.28319; Bp.tri([p[0], p[1], z + .016], [p[0] + Math.cos(a) * .36, p[1] + Math.sin(a) * .36, z + .016], [p[0] + Math.cos(b) * .36, p[1] + Math.sin(b) * .36, z + .016], null, [.2, .19, .18]); } }
  /* carros a la orilla: [eje, desde, hasta, costado, probabilidad, taxis] (foto aérea y Street View) */
  const ori = (E, s0, s1, g, pr, tx) => { for (let s = s0; s < s1; s += 5.5) { if (R() > pr) continue; const q = E.at(s), p = E.pt(s, g * (E.h - 1.05)); if (!enZona(p[0], p[1]) || !enCalzada(p[0], p[1])) continue; const v = E.m === 'a' && g > 0 && E.h > 4 ? -1 : 1; carro(p, [q[2] * v, q[3] * v], undefined, tx ? R() < tx : undefined); } };
  const c15 = i => eje('cra15', i), b15 = i => eje('cra15b', i);
  ori(b15(0), 6, 78, 1, .72); ori(b15(1), 8, 34, -1, .95, .85); ori(b15(1), 60, 120, -1, .35); ori(b15(1), 130, 250, 1, .3); ori(c15(1), 34, 80, 1, .6); ori(c15(2), 20, 70, 1, .6); ori(c15(2), 74, 104, -1, .4); ori(eje('cl11'), 24, 78, 1, .35); ori(eje('cl11b'), 8, 60, 1, .55); ori(eje('cl11b'), 20, 50, -1, .25); ori(eje('cl12'), 12, 66, 1, .85); ori(eje('cl12n'), 12, 74, 1, .7); ori(eje('cl12n'), 20, 74, -1, .35);
  ori(eje('cra16b'), 20, 170, -1, .42); ori(eje('cra16b'), 190, 330, 1, .45); ori(eje('rinc'), 6, 60, 1, .8); ori(eje('rinc'), 6, 60, -1, .75); ori(eje('cl11s', 0), 14, 80, 1, .55); ori(eje('cl11s', 0), 20, 80, -1, .3); ori(eje('cra16'), 20, 170, 1, .5); ori(eje('cl10'), 20, 80, -1, .4); ori(eje('cl9'), 10, 44, 1, .5); ori(eje('cl10b'), 30, 90, 1, .3); ori(eje('cl13n'), 14, 54, 1, .5); ori(eje('cl10s'), 40, 66, -1, .5); ori(eje('cl11n'), 14, 50, -1, .8); ori(eje('cl8'), 60, 200, 1, .22);
  for (const [E, s, o, g] of [[c15(1), 52, -1.9, 1], [c15(2), 92, 1.6, 1], [b15(1), 72, -1.8, 1], [b15(1), 170, 1.7, -1], [b15(0), 50, 1.4 - 3, 1], [eje('cl11'), 60, -1, 1], [eje('cra16b'), 90, 0, 1], [eje('cl8'), 90, -1.8, 1], [eje('cl8'), 150, 1.8, -1], [c15(0), 60, -1.6, 1]]) { const q = E.at(s); carro(E.pt(s, o), [q[2] * g, q[3] * g]); }
  /* luminarias de brazo */
  for (const E of EJ) { if (E.L < 40 || E.n === 'glo' || E.n === 'cra15o') continue; const g = E.n === 'cra15b' ? 1 : -1; for (let s0 = 13; s0 < E.L - 4; s0 += 27) { let p = null, s = s0, l = g; for (const [ds, k] of [[0, 1], [3, 1], [-3, 1], [0, -1], [3, -1]]) { const c = E.pt(s0 + ds, g * k * (E.h + .75)); if (enZona(c[0], c[1]) && !ajena(c[0], c[1]) && !enCalzada(c[0], c[1]) && !enEdif(c[0], c[1], .6) && !LUCES.some(q => Math.hypot(q[0] - c[0], q[1] - c[1]) < 12)) { p = c; s = s0 + ds; l = g * k; break; } } if (!p) continue; const q = E.at(s), n = [q[3] * l, -q[2] * l], z = suelo(p[0], p[1]) + ZA; cyl(O.parts, p, z - .3, .1, .06, 8.6, M.galv, 7); beam(O.parts, [p[0], p[1], z + 8.1], [p[0] + n[0] * 1.9, p[1] + n[1] * 1.9, z + 8.6], .06, .06, M.galv); box(O.parts, [p[0] + n[0] * 2.1, p[1] + n[1] * 2.1], z + 8.52, .65, .28, .1, n, O.M.luz); LUCES.push([p[0] + n[0] * 3.4, p[1] + n[1] * 3.4, 13]); } }
}
/* losa con huecos tendida sobre el suelo que se ve, partida en trozos cortos para que no se hunda en las cuestas */
function losa(B, P, H, dz, t, max, sin) {
  const all = P.concat(...H), V = p => new THREE.Vector2(p[0], p[1]), T = THREE.ShapeUtils.triangulateShape(P.map(V), H.map(h => h.map(V))), memo = new Map(), vert = (x, y) => { const k = Math.round(x * 100) + '_' + Math.round(y * 100); let i = memo.get(k); if (i === undefined) { i = B.v([x, y, suelo(x, y) + dz], x / t, y / t); memo.set(k, i); } return i; };
  const sub = (a, b, c, d) => { const l0 = Math.hypot(b[0] - a[0], b[1] - a[1]), l1 = Math.hypot(c[0] - b[0], c[1] - b[1]), l2 = Math.hypot(a[0] - c[0], a[1] - c[1]), m = Math.max(l0, l1, l2); if (m > max && d < 14) { if (m === l0) { const q = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; sub(a, q, c, d + 1); sub(q, b, c, d + 1); } else if (m === l1) { const q = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2]; sub(a, b, q, d + 1); sub(a, q, c, d + 1); } else { const q = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]; sub(a, b, q, d + 1); sub(q, b, c, d + 1); } return; } if (sin && sin((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3)) return; const i = vert(...a), j = vert(...b), k = vert(...c); if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) B.i.push(i, j, k); else B.i.push(i, k, j); };
  for (const f of T) sub(all[f[0]], all[f[1]], all[f[2]], 0);
}

/* ───────── un edificio, vano por vano ───────── */
/* caja maciza pegada a un muro: s a lo largo, e hacia fuera */
function cu(B, a, d, n, s0, s1, e0, e1, z0, z1, col, sinTapa) { if (z1 - z0 < .13 && s1 - s0 > .5) { const p = (s, e, z) => [a[0] + d[0] * s + n[0] * e, a[1] + d[1] * s + n[1] * e, z]; B.quad(p(s0, e1, z0), p(s1, e1, z0), p(s1, e1, z1), p(s0, e1, z1), null, col); B.quad(p(s0, e1, z1), p(s1, e1, z1), p(s1, e0, z1), p(s0, e0, z1), null, col); return; } const p = (s, e, z) => [a[0] + d[0] * s + n[0] * e, a[1] + d[1] * s + n[1] * e, z]; B.quad(p(s0, e1, z0), p(s1, e1, z0), p(s1, e1, z1), p(s0, e1, z1), null, col); B.quad(p(s0, e0, z0), p(s0, e1, z0), p(s0, e1, z1), p(s0, e0, z1), null, col); B.quad(p(s1, e1, z0), p(s1, e0, z0), p(s1, e0, z1), p(s1, e1, z1), null, col); if (!sinTapa) { B.quad(p(s0, e1, z1), p(s1, e1, z1), p(s1, e0, z1), p(s0, e0, z1), null, col); B.quad(p(s0, e0, z0), p(s1, e0, z0), p(s1, e1, z0), p(s0, e1, z0), null, col); } }
function baranda(K, t, a, d, n, s0, s1, e, z, col) {
  const p = (s, q, h) => [a[0] + d[0] * s + n[0] * q, a[1] + d[1] * s + n[1] * q, z + h];
  cu(K.liso, a, d, n, s0, s1, 0, e, z - .16, z + .02, col);
  if (t === 'mur') { const g = .1; cu(K.liso, a, d, n, s0, s1, e - g, e, z, z + .95, col); cu(K.liso, a, d, n, s0, s0 + g, 0, e, z, z + .95, col); cu(K.liso, a, d, n, s1 - g, s1, 0, e, z, z + .95, col); return; }
  const B = t === 'vid' ? K.vid : K.rej, L = s1 - s0, u = t === 'vid' ? 1 : 1; for (const [q0, q1, l] of [[p(s0, e - .04, 0), p(s1, e - .04, 0), L], [p(s0, 0, 0), p(s0, e, 0), e], [p(s1, e, 0), p(s1, 0, 0), e]]) B.quad(q0, q1, [q1[0], q1[1], z + .98], [q0[0], q0[1], z + .98], [0, 0, l * u, 0, l * u, 1, 0, 1]);
  const c = t === 'vid' ? [.72, .74, .76] : [.17, .15, .14]; cu(K.liso, a, d, n, s0, s1, e - .07, e, z + .96, z + 1.02, c, 1);
}
function levanta(K, e) {
  const { O } = K, k = e.e || deducido(e), S = ES[k], sd = hash(e.c[0] * 1.7 + e.c[1] * .9) * 97, B = O.buf(fachadas()[S.x]), P = areaP(e.P) < 0 ? e.P.slice().reverse() : e.P, n = P.length, A = Math.abs(areaP(P)), tin = C((S.col || TI)[(hash(sd) * (S.col || TI).length) | 0]);
  let zs = 0, zx = -1e9; for (const p of P) { const z = suelo(p[0], p[1]); zs += z; zx = Math.max(zx, z); } const niv = Math.max(1, Math.round(e.h / PISO)), zG = lerp(zs / n, zx, .45) + .1, fh = clamp(e.h / niv, 2.75, 4.2), zT = zG + niv * fh, teja = e.t === 't' && niv < 5, seq = S.s[(hash(sd + 3) * S.s.length) | 0], acento = S.marco ? C(S.marco) : null;
  e.zT = zT; e.zG = zG;
  const bc = S.x === 'la' ? C('#d6d1c5') : S.x === 'co' ? C('#d5d5d0') : tin.map(v => v * .72), uv = (r, b, f0, f1, w) => { const u0 = b / 4 + .002, u1 = b / 4 + (w || 1) / 4 - .002, v0 = 1 - (r + 1) / 4 + f0 / 4 + .0012, v1 = 1 - (r + 1) / 4 + f1 / 4 - .0012; return [u0, v0, u1, v0, u1, v1, u0, v1]; };
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .06) continue; const d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nn = [d[1], -d[0]], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], za = suelo(a[0], a[1]), zb = suelo(b[0], b[1]), zl = Math.min(za, zb);
    /* el vecino pegado: hasta dónde tapa. Y si la calle queda enfrente */
    const nb = L < 1.7 ? 0 : Math.max(1, Math.round(L / VANO)), vw = nb ? L / nb : L, q = (s0, s1, z0, z1, u) => B.quad([a[0] + d[0] * s0, a[1] + d[1] * s0, z0], [a[0] + d[0] * s1, a[1] + d[1] * s1, z0], [a[0] + d[0] * s1, a[1] + d[1] * s1, z1], [a[0] + d[0] * s0, a[1] + d[1] * s0, z1], u, tin);
    const calle = dBorde(m[0] + nn[0] * 4, m[1] + nn[1] * 4) < 9 && !enEdif(m[0] + nn[0] * 5, m[1] + nn[1] * 5, 0, e), corr = S.corr && L < 14 && S.corr(nn[0], nn[1]) && !enEdif(m[0] + nn[0] * 1.6, m[1] + nn[1] * 1.6, 0, e);
    q(0, L, zT, zT + (teja ? .25 : 1), uv(3, 3, .4, .72, Math.min(1, L / VANO)));   /* antepecho de cubierta */
    if (!teja && L > .5) cu(K.liso, a, d, nn, -.06, L + .06, -.22, .07, zT + 1, zT + 1.09, bc);
    for (let j = 0; j < Math.max(1, nb); j++) { const s0 = j * vw, s1 = s0 + vw, c = [a[0] + d[0] * (s0 + s1) / 2, a[1] + d[1] * (s0 + s1) / 2], v1 = enEdif(c[0] + nn[0] * .9, c[1] + nn[1] * .9, 0, e), v2 = enEdif(c[0] + nn[0] * 2.4, c[1] + nn[1] * 2.4, 0, e), tapa = v => (v ? suelo(v.c[0], v.c[1]) + v.h + .4 : -1e9), z1 = tapa(v1), z2 = tapa(v2);
      const fu = [c[0] + nn[0] * 1.2, c[1] + nn[1] * 1.2], zc = suelo(fu[0], fu[1]), bajo = z => { const mz = (j + Math.floor(sd)) % 4; let q = !calle ? (hash(i * 3 + j + sd) < .5 ? 2 : 3) : S.pb === 'loc' ? (mz === 3 ? 3 : 0) : S.pb === 'gar' ? (mz === 1 ? 0 : mz === 3 ? 2 : 1) : S.pb === 'cas' ? (nb < 3 ? (j ? 2 : 1) : mz === 0 ? 1 : mz === 1 ? 3 : 2) : j === (nb >> 1) ? 0 : hash(j + sd) < .3 ? 3 : 2; if (vw < 2.4 && q < 2) q = 2; if (q < 2 && Math.abs(z - zc) > .75) q = 2; return z < zc - 1 ? 3 : q; };
      const ch = nb < 2 ? (L > 2.5 ? (hash(i + sd) < .5 ? 0 : 1) : 1) : +seq[(j < nb / 2 ? j : nb - 1 - j) % 4];
      for (let f = 0; f < niv; f++) { const z = zG + f * fh; let r, bb;
        if (!nb) { r = 3; bb = 3; } else if (z + 1 < z1) { r = 3; bb = 3; }
        else if (z < zc + 1.3) { r = 3; bb = bajo(z); }
        else { r = (f * 2 + j + Math.floor(sd)) % 3; bb = corr ? 2 : z + 1 < z2 && ch !== 3 ? 1 : ch; }
        q(s0, s1, z, z + fh, uv(r, bb, 0, 1, nb ? 1 : Math.min(1, L / VANO)));
        if (S.bal && f > 0 && bb === 2 && r < 3 && !corr && vw > 2.3 && z > z2 && z > Math.max(za, zb) + 2.2) { const w = Math.min(3, vw - .1) / 2, mm = (s0 + s1) / 2, ex = k === 'oko' ? 1.7 : 1.25; if (!enCalzada(c[0] + nn[0] * ex, c[1] + nn[1] * ex)) { baranda(K, S.bal, a, d, nn, mm - w, mm + w, ex, z, acento || bc); ALPES.balcones++; } }
      }
      let z = zG, h = 0; while (z > zl + .3 && h < 8) { const y = z - fh, ciego = !nb || y + 1 < z1 || y < zc - 1, pie = !ciego && y < zc + 1.3, r = ciego || pie ? 3 : h % 3; q(s0, s1, y, z, uv(r, ciego ? 3 : pie ? bajo(y) : ch === 2 ? 0 : ch, 0, 1, nb ? 1 : Math.min(1, L / VANO))); z = y; h++; }   /* sótanos que asoman ladera abajo */
      if (z > zl - 1) q(s0, s1, zl - 1, z, uv(3, 3, .12, .5, nb ? 1 : Math.min(1, L / VANO)));
    }
    if (corr) { const Q = 1.35; for (let f = 1; f < niv; f++) { const z = zG + f * fh; if (z > Math.max(za, zb) + 2) baranda(K, S.bal, a, d, nn, 0, L, Q, z, bc); } ALPES.balcones += niv - 1; }
    else if (S.banda && L > 2) { const v = enEdif(m[0] + nn[0] * .8, m[1] + nn[1] * .8, 0, e), col = typeof S.banda === 'string' ? C(S.banda) : bc; for (let f = 1; f <= niv; f++) if (!v || zG + f * fh > suelo(v.c[0], v.c[1]) + v.h) cu(K.liso, a, d, nn, 0, L, 0, .07, zG + f * fh - .2, zG + f * fh + .02, col, 1); }
  }
  /* cubierta */
  const cj = caja(P); if (teja) { if (A > .82 * cj.L * cj.W && cj.W < 14) O.dosAguas(cj, zT + .25, O.T.teja, 2.4, 1, null, { vuelo: .7 }); else O.cuatroAguas(P, [], zT + .25, O.T.teja, 2.4, cj); }
  else { O.tapa(P, null, zT + .3, e.t === 's' ? O.T.sol : e.t === 'b' ? O.T.met : e.t === 'z' || e.t === 'v' ? O.T.gris : hash(sd + 8) < .45 && niv < 5 ? O.T.fib : O.T.losa, e.t === 's' ? 8 : 4, cj, e.t === 's' ? null : [.7, .69, .66].map(v => v * (.8 + hash(sd + 11) * .4)));
    if (niv >= 5) { const c = dentro(cj.cx, cj.cy, P) ? [cj.cx, cj.cy] : e.c, u = [cj.ux, cj.uy]; if (dentro(c[0], c[1], P)) { box(O.parts, c, zT + .3, Math.min(8, cj.L * .3), Math.min(5, cj.W * .38), 3.1, u, O.M.blanco); box(O.parts, c, zT + 3.4, Math.min(8.4, cj.L * .3 + .4), Math.min(5.4, cj.W * .38 + .4), .15, u, O.M.hormigon); cyl(O.parts, [c[0] + u[0], c[1] + u[1]], zT + 3.5, .03, .03, 4, K.M.galv, 5); }
      for (const [fx, fy] of [[.3, .2], [.36, .2], [-.3, -.22]]) { const p = cj.pt(cj.L * fx, cj.W * fy); if (dentro(p[0], p[1], P)) cyl(O.parts, p, zT + .3, .72, .66, 1.5, hash(sd + fx) < .5 ? K.M.negro : O.M.hormigon, 12); } }
    else if (hash(sd + 5) < .6) { const p = cj.pt(cj.L * .22, cj.W * .15); if (dentro(p[0], p[1], P)) cyl(O.parts, p, zT + .3, .55, .5, 1.1, K.M.negro, 10); } }
  ALPES.casas++;
}

/* ───────── la glorieta de la calle 8 Bis y sus vecinos ───────── */
function letrero(K, txt, o) {   /* aviso plano: p centro, d hacia la derecha de quien lee */
  const m = new THREE.MeshStandardMaterial({ transparent: !o.f, alphaTest: o.f ? 0 : .35, roughness: .6, emissive: 0xffffff, emissiveIntensity: 0, map: tex(512, Math.max(32, Math.round(512 * o.h / o.w)), (c, w, h) => { if (o.f) { c.fillStyle = o.f; c.fillRect(0, 0, w, h); } c.textAlign = 'center'; c.textBaseline = 'middle'; const L = Array.isArray(txt) ? txt : [txt]; L.forEach((t, i) => { c.font = (o.t || '700 ') + h / L.length * (o.k || .72) + 'px ' + (o.y || 'Arial, sans-serif'); if (Array.isArray(o.c)) { const ws = [...t].map(q => c.measureText(q).width), W0 = ws.reduce((a, b) => a + b, 0); let x = w / 2 - W0 / 2; [...t].forEach((q, j) => { c.fillStyle = o.c[j % o.c.length]; c.fillText(q, x + ws[j] / 2, h * (i + .54) / L.length); x += ws[j]; }); } else { c.fillStyle = o.c; c.fillText(t, w / 2, h * (i + .54) / L.length, w * .96); } }); }) });
  m.emissiveMap = m.map; m.userData.night = .5; TRK.nightMats.push(m); const [x, y, z] = o.p, l = Math.hypot(...o.d), d = [o.d[0] / l * o.w / 2, o.d[1] / l * o.w / 2]; K.O.buf(m, false, 3).quad([x - d[0], y - d[1], z], [x + d[0], y + d[1], z], [x + d[0], y + d[1], z + o.h], [x - d[0], y - d[1], z + o.h], [0, 0, 1, 0, 1, 1, 0, 1]);
}
/* aviso sobre la fachada que mira a un punto: el muro más largo entre los de frente */
function aviso(K, id, hacia, txt, o) {
  const e = ED.find(q => q.id === id); if (!e) return; const P = areaP(e.P) < 0 ? e.P.slice().reverse() : e.P; let best = null, bv = 0; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 2.5) continue; const n = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], q = [hacia[0] - m[0], hacia[1] - m[1]], l = Math.hypot(...q), f = (q[0] * n[0] + q[1] * n[1]) / l; if (f > .3 && !enEdif(m[0] + n[0] * 1.5, m[1] + n[1] * 1.5, 0, e) && L * f > bv) { bv = L * f; best = { a, b, L, n, m }; } }
  if (!best) return; const w = Math.min(o.w, best.L * .85); letrero(K, txt, Object.assign({}, o, { w, h: o.h * w / o.w, p: [best.m[0] + best.n[0] * .16, best.m[1] + best.n[1] * .16, e.zG + o.z], d: [best.b[0] - best.a[0], best.b[1] - best.a[1]] }));
}
function glorieta(K) {
  const { O, M, Bv, Bn, pon, R } = K, [cx, cy] = GLO, z0 = suelo(cx, cy), piedra = new THREE.MeshStandardMaterial({ color: 0xaf9f82, roughness: .85 });
  const anillo = (B, r0, r1, dz, col, t, N) => { for (let i = 0; i < (N || 40); i++) { const a = i / (N || 40) * 6.28319, b = (i + 1) / (N || 40) * 6.28319, q = (r, f) => { const x = cx + Math.cos(f) * r, y = cy + Math.sin(f) * r; return [x, y, suelo(x, y) + dz]; }, A = q(r0, a), D1 = q(r1, a), C1 = q(r1, b), B1 = q(r0, b); B.quad(A, D1, C1, B1, [A[0] / t, A[1] / t, D1[0] / t, D1[1] / t, C1[0] / t, C1[1] / t, B1[0] / t, B1[1] / t], col); } };
  anillo(Bn, 0, 3.4, ZA + .06, C('#d6cdb8'), 1.6); anillo(Bn, 7.3, 7.55, ZA + .12, GRIS, 3);
  { const d = [.95, -.31], n = [.31, .95], q = (s, o) => { const x = cx + d[0] * s + n[0] * o, y = cy + d[1] * s + n[1] * o; return [x, y, suelo(x, y) + ZA + .07]; }; for (const g of [1, -1]) for (let k = 0; k < 3; k++) { const s = 3 + k * 2.4, a = [q(s * g, -.9 * g), q((s + 2.4) * g, -.9 * g), q((s + 2.4) * g, .9 * g), q(s * g, .9 * g)]; Bn.quad(...a, [0, 0, 1, 0, 1, .75, 0, .75], C('#d6cdb8')); } }
  /* fuente de piedra: pileta, columna y dos tazas */
  const z = z0 + ZA; cyl(O.parts, GLO, z, 1.75, 1.75, .55, piedra, 20); cyl(O.parts, GLO, z + .55, 1.86, 1.86, .1, piedra, 20); cyl(O.parts, GLO, z + .56, 1.55, 1.55, .1, O.S.agua, 20, false); cyl(O.parts, GLO, z + .5, .3, .2, 1.1, piedra, 12); cyl(O.parts, GLO, z + 1.5, .25, .95, .28, piedra, 16); cyl(O.parts, GLO, z + 1.78, .16, .13, .6, piedra, 10); cyl(O.parts, GLO, z + 2.3, .12, .48, .2, piedra, 14); cyl(O.parts, GLO, z + 2.5, .12, .02, .4, piedra, 8);
  for (const a of [.75, 2.85, 4.95]) { const n = [Math.cos(a), Math.sin(a)], p = [cx + n[0] * 9.3, cy + n[1] * 9.3], h = suelo(p[0], p[1]) + ZA; cyl(O.parts, p, h - .3, .1, .06, 7.6, M.galv, 7); beam(O.parts, [p[0], p[1], h + 7.2], [p[0] + n[0] * 1.6, p[1] + n[1] * 1.6, h + 7.6], .06, .06, M.galv); box(O.parts, [p[0] + n[0] * 1.8, p[1] + n[1] * 1.8], h + 7.52, .65, .28, .1, n, O.M.luz); K.LUCES.push([p[0] + n[0] * 1.5, p[1] + n[1] * 1.5, 12]); }
  for (let k = 0; k < 6; k++) { const a = .55 + k * 1.047, p = [cx + Math.cos(a) * 3.05, cy + Math.sin(a) * 3.05], d = [-Math.sin(a), Math.cos(a)], o = [Math.cos(a), Math.sin(a)], zz = suelo(p[0], p[1]) + ZA; box(O.parts, p, zz + .42, 1.5, .42, .06, d, M.negro); box(O.parts, [p[0] + o[0] * .22, p[1] + o[1] * .22], zz + .5, 1.5, .05, .42, d, M.negro); for (const s of [-.6, .6]) box(O.parts, [p[0] + d[0] * s, p[1] + d[1] * s], zz, .06, .4, .42, d, M.negro); }
  for (const [a, r, h, e] of [[1.2, 5, 6.5, 'plumosa'], [1.6, 5.8, 5.4, 'plumosa'], [2, 5, 6.2, 'plumosa'], [2.35, 6, 4.8, 'plumosa'], [3.7, 5.4, 5, 'guayacan'], [4.6, 5.6, 9.5, 'real'], [5.3, 5.3, 4.6, 'ficus'], [.3, 5.6, 4.4, 'plumosa'], [5.8, 6, 5.2, 'plumosa']]) pon([cx + Math.cos(a) * r, cy + Math.sin(a) * r], h, e, ZA);
  for (let k = 0; k < 16; k++) { const a = R() * 6.28, r = 4.2 + R() * 2.4; pon([cx + Math.cos(a) * r, cy + Math.sin(a) * r], .5 + R() * .4, ['flor', 'duranta', 'mata'][k % 3], ZA); }
  /* occidente: arcada blanca, estatua, juegos tras su reja y el andén de rombos */
  { const a0 = [3768, 2735], a1 = [3774.6, 2729.6], L = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]), d = [(a1[0] - a0[0]) / L, (a1[1] - a0[1]) / L], zz = suelo(a0[0], a0[1]); for (let k = 0; k <= 4; k++) { const s = k / 4 * L, p = [a0[0] + d[0] * s, a0[1] + d[1] * s]; box(O.parts, p, zz - .4, .42, .3, 3.1, d, O.M.blanco); if (k < 4) { const c = [p[0] + d[0] * L / 8, p[1] + d[1] * L / 8]; box(O.parts, c, zz + 2.45, L / 4, .3, .55, d, O.M.blanco); for (const g of [-1, 1]) box(O.parts, [c[0] + d[0] * g * (L / 8 - .36), c[1] + d[1] * g * (L / 8 - .36)], zz + 2.1, .34, .28, .4, d, O.M.blanco); box(O.parts, c, zz - .4, L / 4, .3, 1, d, O.M.blanco); } } }
  { const p = [3772.4, 2721.6], zz = suelo(...p), br = O.M.bronce; box(O.parts, p, zz, .9, .9, .7, [1, 0], piedra); const bola = (x, y, z, r, a) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), br); m.position.set(x, z, -y); m.scale.y = a || 1; m.castShadow = true; O.extra.push(m); }; cyl(O.parts, p, zz + .7, .36, .22, 1.05, br, 12); cyl(O.parts, p, zz + 1.7, .2, .27, .5, br, 12); bola(p[0], p[1], zz + 2.2, .27, .5); cyl(O.parts, p, zz + 2.25, .08, .08, .18, br, 8); bola(p[0], p[1], zz + 2.52, .15, 1.25); beam(O.parts, [p[0] - .25, p[1], zz + 2.2], [p[0] - .5, p[1] + .2, zz + 1.5], .11, .11, br); beam(O.parts, [p[0] + .25, p[1], zz + 2.2], [p[0] + .6, p[1] - .2, zz + 2.6], .11, .11, br); }
  { const c = [3777.6, 2736.6], zz = suelo(...c), am = M.tach, ro = O.M.rojo; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) cyl(O.parts, [c[0] + x * .8, c[1] + y * .8], zz, .07, .07, 2.7, O.M.madera, 6); box(O.parts, c, zz + 1.25, 1.7, 1.7, .1, [1, 0], O.M.madera); for (const g of [-1, 1]) beam(O.parts, [c[0], c[1] + g * .55, zz + 2.95], [c[0], c[1] + g * 1.1, zz + 2.6], 2, .06, ro); beam(O.parts, [c[0] + .8, c[1], zz + 1.35], [c[0] + 3.2, c[1] - .6, zz + .25], .55, .07, am); for (const g of [-.3, .3]) beam(O.parts, [c[0] + .8, c[1] + g, zz + 1.5], [c[0] + 3.2, c[1] - .6 + g, zz + .42], .05, .22, am);
    const Q = [[3774.6, 2733], [3777.5, 2731.6], [3781.6, 2733.6], [3783, 2737], [3781, 2740.6]]; for (let k = 1; k < Q.length; k++) { const a = Q[k - 1], b = Q[k], za = suelo(...a), zb = suelo(...b), L = Math.hypot(b[0] - a[0], b[1] - a[1]); K.rej.quad([...a, za + .5], [...b, zb + .5], [...b, zb + 1.5], [...a, za + 1.5], [0, 0, L, 0, L, 1, 0, 1]); K.liso.wall(a, b, za + .5, zb + .5, za - .3, zb - .3, .2, 1, [.2, .2, .2]); } }
  { const rojo = C('#a4604f'), cl = C('#e6dccb'); for (let k = 0; k < 22; k++) { const a = 2.05 + k * .115, r = 19.4, p = [cx + Math.cos(a) * r, cy + Math.sin(a) * r], t = [-Math.sin(a), Math.cos(a)], o = [Math.cos(a), Math.sin(a)]; if (enCalzada(p[0], p[1]) || enEdif(p[0], p[1], .9) || dBorde(p[0], p[1]) < 1.4) continue; for (const [s, c, dz] of [[1, rojo, .03], [.72, cl, .038], [.42, rojo, .046]]) { const q = (u, v) => { const x = p[0] + t[0] * u * s + o[0] * v * s, y = p[1] + t[1] * u * s + o[1] * v * s; return [x, y, suelo(x, y) + ZA + dz]; }; K.Bp.quad(q(-1.05, 0), q(0, .75), q(1.05, 0), q(0, -.75), null, c); K.Bp.quad(q(-1.05, 0), q(0, -.75), q(1.05, 0), q(0, .75), null, c); } } }
  /* la casa naranja, con sus cactus y palmas; el restaurante verde del norte */
  { const cac = new THREE.MeshStandardMaterial({ color: 0x5f8156, roughness: .9 }); for (const [x, y, h] of [[3777.4, 2705.4, 4.6], [3779.2, 2704.4, 3.8], [3775.6, 2703.6, 3.2]]) { const z1 = suelo(x, y); for (let k = 0; k < 6; k++) { const a = k * 1.05, r = k ? .42 : 0; cyl(O.parts, [x + Math.cos(a) * r, y + Math.sin(a) * r], z1 + (k ? .7 : 0), .13, .1, h * (k ? .55 + (k % 3) * .14 : 1), cac, 7); if (k) beam(O.parts, [x, y, z1 + .55], [x + Math.cos(a) * r, y + Math.sin(a) * r, z1 + .8], .2, .2, cac); } } pon([3782, 2703], 6.4, 'plumosa'); pon([3773, 2707.4], 5.2, 'plumosa'); }
  aviso(K, 'unl', GLO, 'unlugar', { w: 7, h: 1.7, z: 3.9, f: '#22352c', c: '#efe6cf', t: '500 ', y: 'Georgia, serif', k: .8 });
}

/* ───────── rincones que se reconocen ───────── */
function rincones(K) {
  const { O, M, pon, carro, R } = K, pasa = (P, dz, mat, t, H) => O.losa(areaP(P) < 0 ? P.slice().reverse() : P, H || null, dz, mat, t, null, 3);
  /* parqueaderos: el de la calle 11 con 14, el de la calle 12, el de la torre de 22 pisos */
  const PQ = [[[3535, 2742], [3547, 2737], [3560, 2738], [3571, 2750], [3586, 2768], [3589, 2779], [3582, 2780], [3566, 2770], [3544, 2764], [3530, 2759], [3529, 2745]], [[3471, 2706], [3478, 2703], [3475, 2690], [3482, 2680], [3478, 2664], [3472, 2668], [3474, 2684], [3468, 2694]], [[3833, 2466], [3864, 2461], [3869, 2491], [3858, 2496], [3834, 2495]]];
  PQ.forEach(P => pasa(P, .12, O.S.asf, 6));
  const bat = (a, b, d, pr) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 1.4; s < L - 1; s += 2.75) { const p = [lerp(a[0], b[0], s / L), lerp(a[1], b[1], s / L)]; if (R() < pr && !enEdif(p[0], p[1], 1.4) && !enCalzada(p[0], p[1])) carro(p, d, suelo(p[0], p[1]) + .13); } };
  bat([3534, 2747], [3548, 2741], [.4, 1], .9); bat([3532, 2758], [3560, 2766], [.3, -1], .85); bat([3551, 2747], [3568, 2755], [-.4, 1], .8); bat([3569, 2753], [3583, 2770], [-.8, .6], .8); bat([3837, 2491], [3856, 2492], [0, -1], .75); bat([3837, 2479], [3862, 2476], [0, 1], .7); bat([3838, 2468], [3860, 2464.5], [0, 1], .7); bat([3479, 2666], [3477, 2688], [1, .1], .7);
  /* el lote de la 15 Bis: tierra, tela verde y muro viejo */
  { const L = [[3602, 2608], [3606, 2619.6], [3622, 2621], [3626, 2604], [3614, 2600]]; pasa(L, .07, O.S.tie, 6); const mt = new THREE.MeshStandardMaterial({ color: 0x2fa58c, roughness: .9, side: THREE.DoubleSide, transparent: true, opacity: .86 }), B = O.buf(mt); const Q = [L[0], L[1], L[2], L[3]]; for (let k = 1; k < Q.length; k++) { const a = Q[k - 1], b = Q[k], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.4); for (let i = 0; i < n; i++) { const p = [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)], q = [lerp(a[0], b[0], (i + 1) / n), lerp(a[1], b[1], (i + 1) / n)], z = suelo(...p), y = suelo(...q); B.quad([...p, z], [...q, y], [...q, y + 1.75 + R() * .15], [...p, z + 1.8], [0, 0, 1, 0, 1, 1, 0, 1]); cyl(O.parts, p, z - .2, .05, .05, 2.2, O.M.madera, 5); } } }
  /* muro de piedra bajo la calle 11 y su talud con matas */
  { const E = eje('cl11'), bl = O.M.piedra; for (let s = 62; s < 82; s += 1.6) { const p = E.pt(s, 5.2), q = E.at(s), z = suelo(...p); if (enEdif(p[0], p[1], .3) || enCalzada(p[0], p[1])) continue; box(O.parts, p, z - .6, 1.62, .4, 1.9, [q[2], q[3]], bl); pon(E.pt(s, 6), .9 + R() * .7, ['arbusto', 'mata', 'flor'][(s | 0) % 3], .4); } }
  /* isla de palmas de la carrera 15 con calle 11, y la triangular de la calle 12 con su árbol grande */
  for (const [x, y, h] of [[3581.5, 2703, 11], [3577, 2701.5, 9.5], [3573.5, 2700.5, 12], [3578.6, 2698.6, 8.4], [3569.5, 2699, 10.4], [3583, 2699.6, 13]]) pon([x, y], h, h > 10.5 ? 'real' : 'plumosa'); for (let k = 0; k < 9; k++) pon([3564 + k * 2.2, 2697 + R() * 2.4], 1 + R() * .8, k % 2 ? 'flor' : 'arbusto');
  pon([3497.6, 2689], 12.5, 'mango'); pon([3493, 2684], 5.4, 'guayacan'); pon([3499, 2679], 4.8, 'almendro');
  /* casetas de vigilancia: la verde de la 16 Bis con 11 y la café de la calle 8, bajo su árbol enorme */
  const caseta = (p, d, mat) => { const z = suelo(...p) + .3; box(O.parts, p, z - .5, 1.7, 1.5, 1.55, d, mat); box(O.parts, p, z + 1.05, 1.6, 1.4, 1, d, M.cris, false); for (const a of [-.8, .8]) for (const b of [-.7, .7]) box(O.parts, [p[0] + d[0] * a - d[1] * b, p[1] + d[1] * a + d[0] * b], z + 1, .09, .09, 1.15, d, O.M.blanco); box(O.parts, p, z + 2.12, 2.2, 2, .1, d, O.M.rojo); };
  caseta([3540.6, 2525.6], [.86, -.5], new THREE.MeshStandardMaterial({ color: 0x4fae3f, roughness: .7 })); pon([3535.6, 2528], 11, 'mango', .2);
  caseta([3892.6, 2615.6], [1, .06], new THREE.MeshStandardMaterial({ color: 0x7c4436, roughness: .7 })); pon([3888.6, 2617.6], 14, 'saman', .2); for (let k = 0; k < 5; k++) pon([3891 + R() * 3, 2618.6 + k * .9], .9 + R() * .4, k % 2 ? 'mata' : 'arbusto', .2);
  /* carrera 15 Bis con calle 9: mural sobre el zócalo de ladrillo y la escalera curva del talud */
  { const m = new THREE.MeshStandardMaterial({ roughness: .9, side: THREE.DoubleSide, map: tex(1024, 192, (c, w, h) => { const r = rnd(15); c.fillStyle = '#4f7fae'; c.fillRect(0, 0, w, h); const Kc = ['#6b3f93', '#2fb0a8', '#2d56a0', '#1e2230', '#d8a13a', '#b94b83', '#e9e7df']; for (let k = 0; k < 420; k++) { c.fillStyle = c.strokeStyle = Kc[(r() * 7) | 0]; c.lineWidth = 5 + r() * 14; c.beginPath(); const x = r() * w, y = r() * h; c.moveTo(x, y); c.bezierCurveTo(x + r() * 90 - 45, y - r() * 80, x + r() * 90 - 40, y + r() * 80 - 40, x + r() * 90 - 40, y + r() * 60 - 30); k % 3 ? c.stroke() : c.fill(); } }) }); m.map.wrapS = THREE.RepeatWrapping; const B = O.buf(m), e = ED.find(q => q.id === 'm5'); if (e) { const P = areaP(e.P) < 0 ? e.P.slice().reverse() : e.P; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L]; if (n[1] > -.45 || L < .8) continue; const p = [a[0] + n[0] * .06, a[1] + n[1] * .06], q = [b[0] + n[0] * .06, b[1] + n[1] * .06]; B.quad([...p, suelo(...p) - .2], [...q, suelo(...q) - .2], [...q, suelo(...q) + 1.5], [...p, suelo(...p) + 1.5], [p[0] / 14, 0, p[0] / 14 + L / 14, 0, p[0] / 14 + L / 14, 1, p[0] / 14, 1]); } }
    for (let k = 0; k < 11; k++) { const a = -1.5 + k * .13, p = [3757 + Math.cos(a) * 7, 2659 + Math.sin(a) * 7]; if (!enCalzada(p[0], p[1]) && !enEdif(p[0], p[1], .5)) box(O.parts, p, suelo(...p) - .3, 1.8, .5, .55, [Math.cos(a), Math.sin(a)], O.M.hormigon); } }
  aviso(K, 'idi', [3412, 2742], 'kids', { w: 3.4, h: 1.2, z: 3.2, c: ['#e2442f', '#2f7fd0', '#f0b429', '#3aa757'] });
  aviso(K, 'w2', [3396, 2712], ['CIRUGÍA', 'PLÁSTICA'], { w: 3.2, h: 1.3, z: 3.6, c: '#3a3d42' });
  /* antejardines: setos y matas frente a los edificios que dan a la calle, sin tapar garajes */
  for (const e of ED) { if (e.h > 60) continue; const P = areaP(e.P) < 0 ? e.P.slice().reverse() : e.P; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 2.4) continue; const n = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L]; for (let s = .8; s < L; s += 1.25) { if (R() > .42) continue; const p = [lerp(a[0], b[0], s / L) + n[0] * 3.1, lerp(a[1], b[1], s / L) + n[1] * 3.1]; const db = dBorde(p[0], p[1]); if (db > 11.5 || db < 3.2 || enCalzada(p[0], p[1]) || enEdif(p[0], p[1], .7)) continue; pon(p, .7 + R() * .7, ['arbusto', 'duranta', 'mata', 'flor', 'arbusto'][(R() * 5) | 0], .02); } } }
}

/* ───────── árboles: los de la franja verde, los patios y el monte de la quebrada ───────── */
function verdes(K) {
  const { pon, R } = K, libre = (p, m) => enZona(p[0], p[1]) && !enCalzada(p[0], p[1]) && !enEdif(p[0], p[1], m);
  const HIL = { cra15: [['ficus', 'mango'], ['plumosa', 'almendro']], cra15b: [['plumosa', 'ficus'], ['mango', 'ficus']], cl11: [['ficus'], ['almendro', 'plumosa']], cra16b: [['mango', 'ficus'], ['ficus', 'plumosa', 'guayacan']], cl8: [['mango', 'saman'], ['ficus', 'guayacan']], cl11s: [['mango'], ['ficus', 'mango']] };
  for (const E of EJ) { if (E.L < 30 || E.n === 'glo') continue; const T = HIL[E.n] || [['ficus', 'almendro', 'guayacan'], ['mango', 'plumosa', 'rosado']]; for (const g of [1, -1]) for (let s = 11 + R() * 5, k = 0; s < E.L - 8; s += 8.5 + R() * 6, k++) { const p = E.pt(s, g * (E.h + .8)); const d = dBorde(p[0], p[1]); if (!libre(p, 2) || d < .5 || d > 1.4) continue; const L = T[g > 0 ? 0 : 1], e = L[(k + (R() < .3 ? 1 : 0)) % L.length], h = { ficus: 5.5, mango: 7.5, plumosa: 5.5, almendro: 5.4, guayacan: 5.8, rosado: 6, saman: 9.5 }[e]; pon(p, h * (.8 + R() * .45), e, ZA - .05); } }
  for (const [P, e, d0] of BOSQUES) { const d = d0 * .8; losa(K.Bv, P, [], .07, 4, 3); const b = bbox(P, 0); for (let x = b[0]; x < b[2]; x += d) for (let y = b[1]; y < b[3]; y += d) { const p = [x + R() * d * .85, y + R() * d * .85]; if (!dentro(p[0], p[1], P) || !libre(p, 2.2) || dBorde(p[0], p[1]) < 2.4) continue; const r = R(), q = e === 'guadua' ? (r < .76 ? 'guadua' : r < .88 ? 'ficus' : 'yarumo') : r < .36 ? 'mango' : r < .62 ? 'ficus' : r < .76 ? 'yarumo' : r < .86 ? 'saman' : r < .95 ? 'guadua' : 'platano'; pon(p, { guadua: 11, mango: 9.5, ficus: 8.5, yarumo: 10, saman: 11, platano: 4 }[q] * (.8 + R() * .5), q); if (R() < .35) pon([p[0] + 1.4, p[1] + 1], .8 + R() * .8, R() < .5 ? 'arbusto' : 'mata'); } }
  /* patios y fondos de lote */
  for (let x = 3392; x < 3902; x += 9) for (let y = 2442; y < 2784; y += 9) { const p = [x + R() * 7, y + R() * 7]; if (R() > .5 || !libre(p, 3) || dBorde(p[0], p[1]) < 4 || BOSQUES.some(b => dentro(p[0], p[1], b[0])) || Math.hypot(p[0] - GLO[0], p[1] - GLO[1]) < 24 || (p[0] > 3528 && p[0] < 3592 && p[1] > 2734 && p[1] < 2784) || (p[0] > 3830 && p[0] < 3872 && p[1] > 2455 && p[1] < 2550) || (p[0] > 3596 && p[0] < 3628 && p[1] > 2598 && p[1] < 2624) || (p[0] > 3466 && p[0] < 3484 && p[1] > 2660 && p[1] < 2710)) continue; const e = ['mango', 'ficus', 'plumosa', 'guayacan', 'platano', 'almendro'][(R() * 6) | 0]; pon(p, { mango: 7, ficus: 5.5, plumosa: 5.6, guayacan: 5.5, platano: 3.6, almendro: 5 }[e] * (.8 + R() * .5), e); }
}

/* ───────── postes de la red, transformadores y cables ───────── */
function redes(K) {
  const { O, M, Bc } = K;
  for (const [n, i, g] of [['cra15', 0, 1], ['cra15', 1, -1], ['cra15', 2, -1], ['cra15b', 0, -1], ['cra15b', 1, -1], ['cl11', 0, 1], ['cra16b', 0, -1], ['cra16', 0, -1], ['cl11s', 0, -1], ['cl8', 0, 1], ['cl12n', 0, -1], ['cl10', 0, 1], ['rinc', 0, 1]]) { const E = eje(n, i), F0 = []; if (!E) continue;
    for (let s = 6, k = 0; s < E.L - 2; s += 26, k++) { let p = null, q = null; for (const ds of [0, 2.5, -2.5, 5]) { const c = E.pt(s + ds, g * (E.h + .55)); if (enZona(c[0], c[1]) && !ajena(c[0], c[1]) && !enCalzada(c[0], c[1]) && !enEdif(c[0], c[1], .5)) { p = c; q = E.at(s + ds); break; } } if (!p) continue; const nn = [-q[3], q[2]], z = suelo(p[0], p[1]) + ZA; cyl(O.parts, p, z - .4, .17, .11, 10.4, O.M.hormigon, 8); for (const h of [9.7, 8.4]) beam(O.parts, [p[0] - nn[0] * .9, p[1] - nn[1] * .9, z + h], [p[0] + nn[0] * .9, p[1] + nn[1] * .9, z + h], .1, .1, M.mad); if (k % 4 === 1) cyl(O.parts, [p[0] + nn[0] * .42, p[1] + nn[1] * .42], z + 7, .3, .3, .95, M.galv, 10); F0.push([p, z, nn]); }
    for (let k = 1; k < F0.length; k++) { const a = F0[k - 1], b = F0[k]; if (Math.hypot(a[0][0] - b[0][0], a[0][1] - b[0][1]) > 60) continue; for (const [o, h, fl] of [[-.8, 9.8, .5], [0, 9.8, .5], [.8, 9.8, .5], [-.5, 8.5, .7], [.5, 8.5, .7], [.1, 6.9, .8], [.15, 6.6, .95]]) { const v = (t, dz) => [lerp(a[0][0] + a[2][0] * o, b[0][0] + b[2][0] * o, t), lerp(a[0][1] + a[2][1] * o, b[0][1] + b[2][1] * o, t), lerp(a[1], b[1], t) + h - Math.sin(Math.PI * t) * fl + dz], w = h < 7 ? .06 : .03; for (let i = 0; i < 5; i++) Bc.quad(v(i / 5, 0), v((i + 1) / 5, 0), v((i + 1) / 5, w), v(i / 5, w)); } } }
}
/* de noche: el charco de luz de cada farola */
export function charcos(O, L) {
  const mt = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: 0xffe2b0, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, emissiveMap: tex(128, 128, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#8a8a8a'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, w, h); }) }), P = [], U = [], I = [], N = 7; mt.userData.night = .45;
  for (const [x0, y0, r] of L) { const o = P.length / 3; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = x0 + (i / N * 2 - 1) * r, y = y0 + (j / N * 2 - 1) * r; P.push(x, suelo(x, y) + .42, -y); U.push(i / N, j / N); if (i < N && j < N) { const a = o + j * (N + 1) + i; I.push(a, a + 1, a + N + 2, a, a + N + 2, a + N + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, mt); m.renderOrder = 9; m.castShadow = m.receiveShadow = false; O.extra.push(m); TRK.nightMats = (TRK.nightMats || []).concat([mt]);
}
