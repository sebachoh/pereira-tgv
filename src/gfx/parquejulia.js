/* Parque La Julia (Pereira, avenida Circunvalar con calle 9), abierto en 2019 sobre un tramo de la calle 10 que dejó de ser de carros,
   con todo lo que le hace marco: la fila de locales del occidente, Circunvalar Plaza, las casas de la carrera 15 y la clínica veterinaria.
   · Cotas, ciclovía, jardineras y canto de los aleros: IGAC 1:1.000; plantas, piso de juegos y parqueaderos: OpenStreetMap
     (parquejuliadata.js, de tools/parquejulia.py). Paso elevado, tramas de piso, antejardín de la clínica y copas: foto aérea de Esri.
   · Escultura, carpas, juegos, bancas, fachadas, murales y letreros: Street View de abril de 2024. Solo van los nombres que se leen.
   · Estimado: el interior de los locales, las caras que dan a la calle 10 Bis, la altura de los letreros y el reparto de mesas y matas.
   La avenida es la de circunvalar.js; aquí se le tiende encima el paso de adoquín (CIRC.paso) y se le quita el mobiliario de este costado
   (CIRC.ajeno), que se pone a mano. */
import * as THREE from 'three';
import { lerp, clamp, smooth } from '../util.js';
import { W, gz } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { beam, box, cyl, drape } from './victoria.js';
import { Obra, Mascara, dentro, dlinea, bbox, areaP, centro, rnd, suelo } from './bloques.js';
import { Lienzo, PALO, CURSIVA, auto } from './coomnes.js';
import { arbol } from './arboles.js';
import { CIRC } from './circunvalar.js';
import { JULD as D } from './parquejuliadata.js';

export const JULI = { ready: false, group: null, tri: 0, mallas: 0, ocultos: 0, arboles: 0 };

/* ───────── el sitio ───────── */
/* sardinel sur de la avenida (el de circunvalar.js), de occidente a oriente */
const CURB = [[3701.1, 2853.3], [3705.7, 2852.1], [3710.3, 2850.7], [3714.7, 2849], [3719.2, 2847.1], [3723.3, 2845.1], [3727.1, 2842.7], [3731, 2839.8], [3734.8, 2836.8], [3738.6, 2833.7], [3742.4, 2830.5], [3746.2, 2827.2], [3750, 2824], [3753.8, 2820.8], [3757.6, 2817.5]];
/* el murete pintado del antejardín de la clínica */
const MURO = [[3761.2, 2811], [3757, 2814.4], [3753.2, 2817.7], [3750, 2819.6], [3747.2, 2819.6], [3745.1, 2817.9], [3744.1, 2814.8], [3744.2, 2810.8], [3745, 2806.8], [3746.2, 2803.4]];
/* todo lo que se pisa, en sentido antihorario: el frente de los locales, la entrada de la carrera 15, el muro de la clínica y la avenida */
const PISO = [[3698.6, 2849.6], [3698.9, 2843], [3700, 2839.4], [3706, 2837.4], [3712, 2829], [3717.6, 2821.8], [3721, 2819.4], [3725.4, 2812.6], [3728.2, 2806], [3729.4, 2801], [3728.8, 2794], [3727.2, 2793.8], [3725.5, 2788.5], [3724.7, 2782.4], [3722.4, 2776.9], [3718.4, 2772], [3724.6, 2766.6], [3729.4, 2767.9], [3747.2, 2774.5], [3746.4, 2780.6], [3747, 2785.6], [3750.4, 2790.2], [3747, 2793.4], [3749, 2796], [3745.8, 2799], ...MURO.slice().reverse(), ...CURB.slice().reverse()];
const BB = bbox(PISO, 0), K = D.suelo;
const liso = (x, y) => { const u = (x - 3730) / 10, v = (y - 2810) / 10; return K[0] + K[1] * u + K[2] * v + K[3] * u * u + K[4] * u * v + K[5] * v * v; };
const mA = (x, y) => smooth(.6, 9, dlinea(x, y, CURB)), mB = (x, y) => smooth(0, 3, dlinea(x, y, PISO, true)) * smooth(0, 9, dlinea(x, y, CURB));
const enCaja = (x, y) => x > BB[0] && x < BB[2] && y > BB[1] && y < BB[3];
export function padParqueJulia() {
  const top = (x, y, z) => (dentro(x, y, PISO) ? lerp(z, liso(x, y), mB(x, y)) : z);
  (W.pads = W.pads || []).push({ x0: BB[0], y0: BB[1], x1: BB[2], y1: BB[3], calles: true, top, cut: (x, y, z) => { if (!dentro(x, y, PISO)) return z; const t = top(x, y, z); return t - .4 * smooth(.2, 2.5, dlinea(x, y, PISO, true)); } }); JULI.pad = 1;
}
/* el piso acabado: junto a la avenida, a ras de su andén; adentro, 4 cm sobre el suelo */
const zp = (x, y) => gz(x, y) + lerp(.335, .06, mA(x, y)), z3 = (p, dz) => [p[0], p[1], zp(p[0], p[1]) + (dz || 0)];

const antih = P => (areaP(P) < 0 ? P.slice().reverse() : P);
/* el frente de la clínica: en la foto no hay ni árbol ni caseta de paradero */
const FRC = [[3757, 2819], [3782.2, 2797.2], [3775.8, 2789.2], [3751.7, 2809.5]];
const LOTES = [D.locales, D.medio, D.plaza, D.plaza2, D.casaA, D.casaB, D.clinica, D.kiosco.map(p => [p[0], p[1]])].map(antih);

/* ───────── antes de levantar la ciudad ───────── */
export function prepParqueJulia() {
  if (!JULI.pad || !W.bHide || !W.cellPT) return;
  for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (W.bHide[b] || x < 3694 || x > 3778 || y < 2768 || y > 2846) continue; if (dentro(x, y, PISO) || LOTES.some(P => dentro(x, y, P))) { W.bHide[b] = 1; JULI.ocultos++; } }
  const m = new Mascara(3690, 2762, 3784, 2858, 2); m.poli(PISO, 1); for (const P of LOTES) m.poli(P, 1); m.poli([[3745, 2800], [3752, 2810], [3782, 2796], [3786, 2802], [3757, 2822], [3744, 2820]], .5); m.aplica();
  { const prev = W.sinZona; W.sinZona = (x, y) => (prev && prev(x, y)) || (enCaja(x, y) && dentro(x, y, PISO)) || Math.hypot(x - 3771, y - 2803) < 4; }   /* el prado y los parqueaderos del mapa: aquí van los medidos */
  CIRC.ajeno = (x, y) => (enCaja(x, y) && dentro(x, y, PISO)) || dentro(x, y, FRC); CIRC.paso = [388, 409.5];
  const pon = (x, y, h, e) => { arbol(x, y, h, e, { z: zp(x, y) }); JULI.arboles++; };
  for (const [x, y, h, e] of [[3728.4, 2840.4, 5.6, 'ficus'], [3738.4, 2832.4, 4.6, 'ficus'], [3741.4, 2829.9, 4.4, 'ficus'], [3749, 2823.2, 7.5, 'almendro'], [3734.4, 2792.6, 6.4, 'ficus'], [3741, 2791.4, 6.8, 'mango'], [3734.6, 2780.6, 6.2, 'ficus'], [3741.9, 2805.4, 3.4, 'ficus'],
    [3737.4, 2780.3, 3.9, 'plumosa'], [3739.7, 2781.1, 3.6, 'plumosa'], [3732.7, 2778.4, 4.1, 'plumosa'], [3728.3, 2771.2, 4.4, 'plumosa'], [3723.6, 2774.1, 2.6, 'plumosa'], [3703.2, 2848.4, 4.2, 'plumosa'],
    [3752.4, 2812.6, 5, 'plumosa'], [3755.6, 2810.2, 3.4, 'plumosa'], [3748.2, 2811.2, 3.6, 'plumosa'], [3749.4, 2814.2, 1.6, 'arbusto'], [3757.8, 2806.9, 3.4, 'plumosa']]) pon(x, y, h, e);
  JULI.listo = true;
}

/* ───────── calcas ───────── */
const LZ = ['#ffdca4', '#fff0cc', '#ffcf8c'];
function calcas() {
  const A = new Lienzo(2048, 3072), R = rnd(2019);
  const poli = (T, Q, col, k) => { const c = k || T.c; c.fillStyle = col; c.beginPath(); Q.forEach((q, i) => (i ? c.lineTo(T.X(q[0]), T.Y(q[1])) : c.moveTo(T.X(q[0]), T.Y(q[1])))); c.closePath(); c.fill(); };
  const disco = (T, x, y, rx, ry, col, k) => { const c = k || T.c; c.fillStyle = col; c.beginPath(); c.ellipse(T.X(x), T.Y(y), rx * T.sx, ry * T.sy, 0, 0, 6.2832); c.fill(); };
  const letra = (T, t, x, y, alto, col, peso, fam, luz) => { T.texto(t, x, y, alto, col, peso, fam); const e = T.e; e.fillStyle = luz || '#000'; e.textAlign = 'center'; e.textBaseline = 'alphabetic'; e.font = T.c.font; e.fillText(t, T.X(x), T.Y(y)); };
  const vid = (T, x, y, a, b, luz, n) => { T.r(x - .06, y - .06, a + .12, b + .12, '#d9d9d4'); T.grad(x, y, a, b, '#7f96a2', '#2f3e47'); if (luz) T.luz(x, y, a, b, luz); n = n || 2; for (let k = 1; k < n; k++) T.rr(x + a * k / n - .03, y, .06, b, '#e4e4df'); };
  const tablas = (T, x, y, a, b, col) => { T.r(x, y, a, b, col); for (let q = y; q < y + b; q += .22) T.r(x, q, a, .03, 'rgba(0,0,0,.4)'); };
  const matas = (T, x, y, a, b, n, cols) => { for (let k = 0; k < n; k++) { const px = x + R() * a, py = y + R() * b, l = .25 + R() * .6, g = R() * 6.28; T.c.save(); T.c.translate(T.X(px), T.Y(py)); T.c.rotate(g); T.c.fillStyle = cols[(R() * cols.length) | 0]; T.c.beginPath(); T.c.ellipse(0, 0, l * T.sx, l * .3 * T.sy, 0, 0, 6.2832); T.c.fill(); T.c.restore(); } };

  /* los locales del occidente, por el segundo piso */
  A.add('once', 3.8, 3.1, 90, T => { T.r(0, 0, 3.8, 3.1, '#1f7f86'); for (let k = 0; k < 40; k++) T.r(R() * 3.7, R() * 3, .03 + R() * .1, .2 + R() * .9, 'rgba(8,50,56,.12)'); vid(T, 1.05, .75, 1.75, 1, LZ[0], 3); for (const s of [-1, 1]) poli(T, [[1.95 + s * .45, 2.5], [1.95 + s * .95, 2.72], [1.95 + s * .8, 2.45], [1.95 + s * .95, 2.2]], '#e08a3c'); letra(T, 'ONCE', 1.95, 2.52, .34, '#bfe9ea', '900', PALO, '#5d8f90'); letra(T, 'ONCE', 1.95, 2.17, .34, '#bfe9ea', '900', PALO, '#5d8f90'); });
  A.add('monos', 6.2, 3.1, 90, T => { tablas(T, 0, 0, 6.2, 3.1, '#2b2d33'); T.r(.12, 1.95, 6, 1.05, '#f2c21a'); T.luz(.12, 1.95, 6, 1.05, '#6b5510'); letra(T, 'Monøs', 3.2, 2.2, .82, '#17181a', '700', CURSIVA); vid(T, .75, .2, 1.75, 1.45, LZ[1], 2); vid(T, 3.7, .2, 1.75, 1.45, 0, 2); });
  A.add('monosb', 6.2, 2.7, 80, T => { T.r(0, 0, 6.2, 2.7, '#d9a316'); T.luz(0, 0, 6.2, 2.7, '#7a5c1a'); T.r(0, 0, 6.2, .75, '#5a3f22'); T.rr(2.6, .3, 2.7, 1.75, '#1d1a18'); T.r(2.8, 1.1, 1, .8, '#8d8a80'); T.r(2.8, .4, 2.3, .55, '#b9bcb8'); T.luz(2.8, .4, 2.3, 1.5, '#ffe2ac'); letra(T, 'Monøs', 1.3, 1.85, .5, '#2a1d12', '700', CURSIVA); for (const x of [.6, 2.2, 5.6]) { T.r(x, 2.2, .02, .5, '#222'); T.r(x - .15, 2.05, .32, .16, '#222'); T.luz(x - .15, 2, .32, .1, '#fff'); } });
  A.add('osc', 4.2, 2.7, 60, T => { T.r(0, 0, 4.2, 2.7, '#1b1a1c'); T.r(.2, 0, 1.3, 2.3, '#2c2622'); T.r(1.85, 0, .85, 2.15, '#c8c9c5'); for (let k = 0; k < 6; k++) T.r(1.92 + k * .13, .1, .03, 1.95, '#6b6e6c'); for (let k = 0; k < 7; k++) T.r(3 + k * .15, 0, .06, 2.7, '#a9822e'); T.luz(.2, .8, 1.3, 1.3, '#c99455'); T.luz(3, 0, 1, 2.6, '#6b4d1c'); });
  A.add('cortv', 3.8, 2.7, 50, T => { T.r(0, 0, 3.8, 2.7, '#124a50'); for (let y = 0; y < 2.7; y += .14) T.r(0, y, 3.8, .05, 'rgba(0,0,0,.35)'); });
  A.add('he', 2.4, 1.1, 110, T => { T.r(0, 0, 2.4, 1.1, '#1e3f9e'); T.luz(0, 0, 2.4, 1.1, '#101f4c'); letra(T, 'HE', .42, .5, .46, '#fff', '900', PALO, '#fff'); letra(T, 'IbrefCompany', 1.48, .5, .25, '#fff', '700', PALO, '#fff'); T.r(.3, .3, 1.9, .05, 'rgba(255,255,255,.7)'); });
  A.add('alma', 2.8, 1, 100, T => { T.grad(0, 0, 2.8, 1, '#c9c7bb', '#a9a79a'); for (let k = 0; k < 5; k++) T.linea(0, .2 + k * .1, 1.4, k * .22, 'rgba(180,150,70,.35)', .03); letra(T, 'Alma', 1.6, .3, .62, '#a98634', '400', CURSIVA, '#5a4518'); });
  A.add('v3', 2.1, 1.25, 90, T => { vid(T, .06, .06, 1.98, 1.13, LZ[1], 3); });
  A.add('kami', 5.3, 3.3, 80, T => { T.r(0, 0, 5.3, 3.3, '#e8e6df'); T.r(0, 2.75, 5.3, .55, '#222326'); vid(T, .5, .75, 4, 1.45, LZ[2], 4); T.r(0, 0, 5.3, .5, '#1d1d20'); letra(T, 'KAMIKAZE', 2.6, .1, .36, '#f1f1ee', '900', PALO, '#fff'); });
  A.add('rombo', 2, 2, 110, T => { poli(T, [[1, 0], [2, 1], [1, 2], [0, 1]], '#25262a'); poli(T, [[1, .1], [1.9, 1], [1, 1.9], [.1, 1]], '#eceae4'); disco(T, 1, 1.18, .36, .34, '#9c2a24'); disco(T, 1, 1.02, .3, .18, '#1d1d20'); letra(T, 'KAMIKAZE', 1, .62, .2, '#1d1d20', '900', PALO); });
  A.add('monr', 1.1, 1.1, 90, T => { disco(T, .55, .55, .55, .55, '#1d1d20'); disco(T, .55, .55, .5, .5, '#f2c21a'); letra(T, 'Monøs', .55, .3, .28, '#17181a', '700', CURSIVA); disco(T, .55, .72, .2, .16, '#b5602a'); });
  /* Circunvalar Plaza */
  A.add('cplaza', 9, .9, 64, T => { letra(T, 'CIRCUNVALAR PLAZA', 4.5, .14, .78, '#2f5da8', '700', 'Georgia, "Times New Roman", serif', '#4f86e0'); });
  A.add('hooka', 2.8, 1.5, 90, T => { poli(T, [[0, 1.35], [.3, 1.5], [2.5, 1.5], [2.8, 1.35], [2.65, .75], [2.8, .15], [2.5, 0], [.3, 0], [0, .15], [.15, .75]], '#e6ece6'); poli(T, [[.12, 1.28], [.35, 1.4], [2.45, 1.4], [2.68, 1.28], [2.54, .75], [2.68, .22], [2.45, .1], [.35, .1], [.12, .22], [.26, .75]], '#1d5a49'); letra(T, 'HOOKA', 1.62, .58, .54, '#e9efe9', '900', PALO, '#dff5e6'); letra(T, 'CLUB', 1.62, .3, .19, '#e9efe9', '700', PALO, '#dff5e6'); T.r(.5, .35, .1, .8, '#e9efe9'); disco(T, .55, .42, .16, .14, '#e9efe9'); });
  A.add('vina', 3.6, .85, 80, T => { T.r(0, 0, 3.6, .85, '#c3202a'); T.luz(0, 0, 3.6, .85, '#7d1016'); letra(T, 'La Vina', 2.1, .24, .46, '#fff', '700', PALO, '#fff'); disco(T, .65, .42, .26, .3, '#e9a13a'); });
  A.add('herm', 2.8, 1.05, 80, T => { T.r(0, 0, 2.8, 1.05, '#121314'); for (let k = 0; k < 26; k++) disco(T, .1 + R() * .75, .15 + R() * .75, .09, .08, ['#3f8fd0', '#c05ab0', '#4fb5a0', '#6a5ac0'][k % 4]); letra(T, 'hermanos', 1.82, .46, .36, '#cfe6b8', '900', PALO, '#e8f7d8'); T.texto('DRINKS', 1.82, .22, .13, '#cfe6b8', '700', PALO); });
  A.add('panta', 3, 1.9, 40, T => { T.r(0, 0, 3, 1.9, '#26302c'); for (let j = 0; j < 9; j++) for (let k = 0; k < 14; k++) if (R() < .7) T.r(.1 + k * .205, .1 + j * .2, .13, .05, ['#3f7a48', '#8a4038', '#5a6a60'][(R() * 3) | 0]); T.luz(0, 0, 3, 1.9, '#2c4a38'); });
  A.add('taq', 3.4, .85, 80, T => { T.r(0, 0, 3.4, .85, '#efe9e6'); T.luz(0, 0, 3.4, .85, '#54504e'); letra(T, 'LA TAQUERÍA', 1.7, .24, .42, '#b5305e', '900', PALO); });
  for (let q = 0; q < 3; q++) A.add('vit' + q, 4, 2.7, 56, T => { T.r(0, 0, 4, 2.7, '#1f2022'); for (let k = 0; k < 4; k++) { T.grad(.06 + k, .06, .9, 2.3, '#4b5254', '#1c1f21'); if ((k + q) % 3) T.luz(.06 + k, .06, .9, 2.3, LZ[(k + q) % 3]); } for (let k = 0; k < 9; k++) T.r(.2 + R() * 3.4, .2 + R() * .9, .3 + R() * .3, .2 + R() * .3, ['#7a3a28', '#b98a3c', '#3f5a48', '#c9c2b0'][(R() * 4) | 0]); if (q === 1) T.r(1.6, 0, .5, 2.3, '#b3241f'); });
  A.add('pgris', 4, 2.7, 50, T => { T.r(0, 0, 4, 2.7, '#6d6c69'); for (let k = 0; k < 20; k++) T.r(R() * 4, R() * 2.7, .1, .3 + R(), 'rgba(30,30,30,.07)'); vid(T, .35, .9, 1.4, 1.2, LZ[0], 2); T.r(2.2, 0, .9, 2.1, '#2a2b2d'); T.r(3.3, 1, .5, 1, '#3a4a50'); });
  A.add('pneg', 4, 2.6, 40, T => { T.r(0, 0, 4, 2.6, '#1c1d20'); for (let x = 0; x < 4; x += .25) T.r(x, 0, .03, 2.6, 'rgba(255,255,255,.05)'); T.luz(0, .4, 4, .8, '#3a2a18'); });
  A.add('bar', 3, 1, 50, T => { T.rr(0, .92, 3, .08, '#6a4a30'); T.rr(0, 0, 3, .05, '#2a2b2d'); for (let k = 0; k <= 6; k++) T.rr(k * .49, 0, .05, 1, '#2a2b2d'); for (const y of [.25, .48, .7]) T.rr(0, y, 3, .025, '#2a2b2d'); });
  /* las casas de la carrera 15 */
  A.add('rosa', 6, 2.6, 56, T => { T.r(0, 0, 6, 2.6, '#c79396'); T.r(0, 2.2, 6, .4, '#9a5a4a'); vid(T, .7, .8, 1.6, 1.1, 0, 2); vid(T, 3.4, .8, 2, 1.1, LZ[0], 3); });
  A.add('graf', 6, 2.4, 60, T => { T.r(0, 0, 6, 2.4, '#26282b'); for (let y = 0; y < 2.4; y += .12) T.r(0, y, 6, .04, 'rgba(130,135,140,.25)'); const cs = ['#7a5aa8', '#4f9ab0', '#b0b4b6', '#a83a5a']; for (let k = 0; k < 46; k++) { const x = .4 + (k % 23) * .23, y = .5 + R() * 1.1; T.linea(x, y, x + (R() - .3) * .6, y + (R() - .5) * .9, cs[(k / 6 | 0) % 4], .07); } T.r(3.6, 1.85, .9, .35, '#d8d8d2'); });
  /* la clínica veterinaria */
  A.add('cv', 2.1, 1.5, 70, T => { vid(T, .08, .08, .86, 1.3, LZ[1], 1); vid(T, 1.14, .08, .86, 1.3, 0, 1); });
  A.add('cvs', 1, .8, 60, T => { vid(T, .07, .07, .38, .62, 0, 1); vid(T, .55, .07, .38, .62, LZ[1], 1); });
  A.add('cent', 8.6, 2.9, 62, T => { T.r(0, 0, 8.6, 2.9, '#15171a'); T.grad(.1, .1, 8.4, 1.4, 'rgba(90,100,106,.5)', 'rgba(20,22,24,.4)'); T.luz(5.6, 0, 1.6, 2.3, '#dfe6ea'); T.r(5.6, 0, 1.6, 2.3, '#8d9598'); for (const x of [2, 4, 5.55, 7.2]) T.r(x, 0, .05, 2.9, '#3b3f42'); letra(T, 'FACULTAD DE MEDICINA VETERINARIA Y ZOOTECNIA', 2.75, 2.45, .2, '#e8e9e6', '700', PALO, '#fff'); letra(T, 'CLÍNICA VETERINARIA', 2.75, 2.02, .3, '#e8e9e6', '700', PALO, '#fff'); });
  A.add('clet', 3.2, .7, 80, T => { letra(T, 'CLÍNICA VETERINARIA', 1.6, .3, .27, '#4a5258', '700', PALO, '#888'); });
  const V = ['#2f6b3a', '#3f8a46', '#1f4f30', '#6aa84a', '#8fbf52', '#245f55'];
  A.add('selva', 8, 3.4, 64, T => { T.grad(0, 0, 8, 3.4, '#3f7f58', '#17493c'); matas(T, 0, 0, 8, 3.4, 230, V); T.grad(1.2, .5, 4.4, 1.9, '#4f9fb0', '#1f5a6a'); matas(T, 1, .3, 4.8, .7, 60, V); matas(T, 1, 2, 4.8, .8, 60, V); disco(T, 2.6, 1.15, .75, .45, '#b5894f'); disco(T, 3.35, 1.4, .36, .34, '#c79a5c'); disco(T, 3.45, 1.45, .05, .06, '#1a1410'); for (let k = 0; k < 9; k++) disco(T, .4 + R() * 7.2, .3 + R() * 2.9, .16, .15, ['#e58a2f', '#d8455a', '#f0d04a', '#e9e4f0'][k % 4]); });
  A.add('perro', 2.6, 5.6, 64, T => { T.grad(0, 0, 2.6, 5.6, '#3f8052', '#1f5040'); matas(T, 0, 0, 2.6, 5.6, 170, V); disco(T, 1.3, 1.5, .95, 1.4, '#c89a58'); disco(T, 1.3, 3.1, .78, .85, '#d9b070'); for (const s of [-1, 1]) { disco(T, 1.3 + s * .72, 3, .26, .62, '#a9763c'); disco(T, 1.3 + s * .28, 3.3, .09, .1, '#1c1510'); } disco(T, 1.3, 2.86, .34, .28, '#ecd9b4'); disco(T, 1.3, 2.98, .13, .1, '#1c1510'); disco(T, .7, .7, .5, .55, '#8a8d8e'); disco(T, .7, 1.25, .34, .32, '#9a9d9e'); });
  A.add('flores', 5, .9, 76, T => { T.grad(0, 0, 5, .9, '#5a9fc0', '#2f7a58'); matas(T, 0, 0, 5, .5, 90, V); for (let k = 0; k < 13; k++) { const x = .3 + k * .37, y = .3 + R() * .35, c = ['#f0c531', '#f2f0e8', '#e58a2f'][k % 3]; for (let j = 0; j < 7; j++) disco(T, x + Math.cos(j * .9) * .1, y + Math.sin(j * .9) * .1, .06, .06, c); disco(T, x, y, .05, .05, '#7a4a1c'); } });
  /* kiosco: damero en el canto, tablero de avisos y el tucán pintado */
  A.add('dam', 4, .36, 80, T => { T.r(0, 0, 4, .36, '#f0f0ec'); for (let i = 0; i < 34; i++) for (let j = 0; j < 3; j++) if ((i + j) & 1) T.r(i * .12, j * .12, .12, .12, '#16171a'); });
  A.add('tucan', 1.9, 2.3, 80, T => { T.grad(0, 0, 1.9, 2.3, '#9fd0b8', '#5fa58a'); matas(T, 0, 0, 1.9, 2.3, 50, ['#7fc0a0', '#4f9a7a', '#a8d8b8']); disco(T, 1, 1, .32, .62, '#1c1d20'); disco(T, 1, 1.35, .22, .24, '#f0ece0'); poli(T, [[1, 1.7], [.9, 1.25], [.72, 1.3], [.78, 1.9]], '#d8502f'); });
  A.add('avisos', 1.5, 1.9, 60, T => { T.r(0, 0, 1.5, 1.9, '#e9e7e0'); for (const y of [1.35, .85, .35]) { T.r(.35, y, .8, .2, '#26272a'); T.r(.45, y - .12, .6, .05, '#8a8a86'); } });
  /* juegos, señales y piso */
  for (const [k, c] of [['jr', '#a5262a'], ['jn', '#e07a2c']]) A.add(k, 1.3, .85, 80, T => { T.r(0, 0, 1.3, .85, c); T.r(.25, .15, .8, .52, k === 'jr' ? '#26272a' : '#f0b04a'); for (let j = 0; j < 6; j++) disco(T, .38 + (j % 3) * .27, .3 + (j / 3 | 0) * .24, .08, .08, ['#efeee8', '#e7b71c', '#2f7ab5'][j % 3]); });
  A.add('disc', 2.3, 2.3, 60, T => { T.r(0, 0, 2.3, 2.3, '#2f6fc0'); const B = '#f2f3f0'; disco(T, 1.1, 1.85, .16, .16, B); T.r(1, .95, .18, .75, B); T.r(1, .95, .6, .15, B); T.r(1.5, .5, .15, .5, B); T.aro(1.05, .85, .5, B, .12); });
  A.add('domi', 3, .6, 70, T => { T.texto('DOMICILIOS', 1.5, .1, .46, '#d9c79a', '700', PALO); });
  A.add('bici', 1.6, 1.1, 80, T => { const B = '#eceee9'; for (const x of [.4, 1.2]) T.aro(x, .35, .27, B, .05); for (const [a, b, c, d] of [[.4, .35, .7, .8], [.7, .8, 1.1, .8], [1.1, .8, 1.2, .35], [.7, .8, .8, .35], [.8, .35, 1.1, .8], [.8, .35, .4, .35], [1.1, .8, 1.02, .98]]) T.linea(a, b, c, d, B, .05); });
  A.add('pea', .8, 1.3, 80, T => { const B = '#eceee9'; disco(T, .45, 1.15, .11, .11, B); for (const [a, b, c, d] of [[.42, 1, .4, .55], [.4, .55, .62, .08], [.4, .55, .15, .1], [.42, .95, .7, .7], [.42, .95, .15, .75]]) T.linea(a, b, c, d, B, .09); });
  A.add('sp', .7, 1.15, 90, T => { T.r(0, 0, .7, 1.15, '#1f4fa8'); T.r(.07, .42, .56, .66, '#f1f2ef'); letra(T, 'P', .35, .52, .52, '#17181a', '900', PALO); T.r(.08, .1, .54, .22, '#dfe4ea'); });
  A.add('spea', .9, .9, 100, T => { poli(T, [[.45, 0], [.9, .45], [.45, .9], [0, .45]], '#17181a'); poli(T, [[.45, .03], [.87, .45], [.45, .87], [.03, .45]], '#f0d21e'); disco(T, .47, .68, .05, .05, '#17181a'); for (const [a, b, c, d] of [[.46, .62, .44, .42], [.44, .42, .56, .22], [.44, .42, .34, .22], [.46, .6, .58, .48], [.46, .6, .34, .5]]) T.linea(a, b, c, d, '#17181a', .05); });
  A.add('sbic', .7, .95, 100, T => { disco(T, .35, .6, .35, .35, '#c3202a'); disco(T, .35, .6, .28, .28, '#f3f3f0'); T.r(.33, .34, .035, .52, '#17181a'); for (const x of [.2, .5]) { disco(T, x, .72, .04, .04, '#17181a'); T.r(x - .03, .46, .06, .2, '#17181a'); } T.r(0, 0, .7, .22, '#f3f3f0'); T.texto('PRIORIDAD PEATÓN', .35, .08, .07, '#17181a', '700', PALO); });
  A.add('emer', .42, 1.9, 90, T => { T.r(0, 0, .42, 1.9, '#1c3f86'); T.c.save(); T.c.translate(T.X(.3), T.Y(.35)); T.c.rotate(-Math.PI / 2); T.c.fillStyle = '#eef0f2'; T.c.font = '700 ' + Math.round(.22 * T.sy) + 'px ' + PALO; T.c.fillText('EMERGENCIA', 0, 0); T.c.restore(); });
  return A;
}
/* el piso de caucho: verde grisáceo con manchas de color, como se ve desde la avenida; el lienzo cubre la caja de la planta */
const JB = bbox(D.juegos, .1);
const juegos = () => tex(512, 640, (c, w, h) => {
  const X = x => (x - JB[0]) / (JB[2] - JB[0]) * w, Y = y => (JB[3] - y) / (JB[3] - JB[1]) * h, s = w / (JB[2] - JB[0]), R = rnd(31);
  const m = (x, y, r, col, ry) => { c.fillStyle = col; c.beginPath(); c.ellipse(X(x), Y(y), r * s, (ry || r) * s, 0, 0, 6.2832); c.fill(); };
  c.fillStyle = '#47524b'; c.fillRect(0, 0, w, h); m(3733, 2818.4, 5.4, '#3d4c68', 6); m(3738.6, 2815.4, 3.4, '#3d4c68'); m(3736.4, 2820.6, 2.2, '#2d3b55', 1.5); m(3739.2, 2822.7, 1.75, '#d9b457'); m(3732.5, 2824.6, 2.3, '#955440'); m(3735.2, 2824, .8, '#c98a4c'); m(3736.8, 2818, .9, '#c98a4c'); m(3734.6, 2819.4, .55, '#e0c05a'); m(3738.2, 2818.4, .5, '#e0c05a'); m(3734.4, 2815.6, .9, '#955440'); m(3732.4, 2820.6, .6, '#e0c05a');
  for (let k = 0; k < 9000; k++) { c.fillStyle = R() < .5 ? 'rgba(0,0,0,.09)' : 'rgba(255,255,255,.07)'; c.fillRect(R() * w, R() * h, 2, 2); } });

/* ───────── un frente: línea de puntos vista desde fuera de izquierda a derecha; s a lo largo, e hacia fuera ───────── */
function Frente(P) {
  const S = [0], T = []; for (let k = 1; k < P.length; k++) { const l = Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]); T.push([(P[k][0] - P[k - 1][0]) / l, (P[k][1] - P[k - 1][1]) / l]); S.push(S[k - 1] + l); }
  /* normal en cada vértice (bisectriz), para que las bandas voladas no se abran en los quiebres */
  const N = P.map((_, k) => { const a = T[Math.max(0, k - 1)], b = T[Math.min(T.length - 1, k)], x = a[1] + b[1], y = -a[0] - b[0], m = 1 + a[0] * b[0] + a[1] * b[1]; return [x / m, y / m]; }), L = S[S.length - 1];
  const p = (s, e, z) => { let k = 1; while (k < P.length - 1 && S[k] < s) k++; const t = (s - S[k - 1]) / (S[k] - S[k - 1]), x = lerp(P[k - 1][0], P[k][0], t) + lerp(N[k - 1][0], N[k][0], t) * (e || 0), y = lerp(P[k - 1][1], P[k][1], t) + lerp(N[k - 1][1], N[k][1], t) * (e || 0); return z === undefined ? [x, y] : [x, y, z]; };
  const cortes = (a, b) => [a, ...S.filter(v => v > a + .02 && v < b - .02), b], dir = s => { let k = 1; while (k < P.length - 1 && S[k] < s) k++; return T[k - 1]; };
  return { L, p, dir, S,
    muro(B, a, b, z0, z1, col, e) { const Q = cortes(a, b), f = (z, s) => (typeof z === 'function' ? z(s) : z); for (let k = 1; k < Q.length; k++) { const u = Q[k - 1], v = Q[k]; B.quad(p(u, e, f(z0, u)), p(v, e, f(z0, v)), p(v, e, f(z1, v)), p(u, e, f(z1, u)), [u / 3, f(z0, u) / 3, v / 3, f(z0, v) / 3, v / 3, f(z1, v) / 3, u / 3, f(z1, u) / 3], col); } },
    faldon(B, a, b, e0, z0, e1, z1, col) { const Q = cortes(a, b), f = (z, s) => (typeof z === 'function' ? z(s) : z); for (let k = 1; k < Q.length; k++) { const u = Q[k - 1], v = Q[k], l = Math.abs(e1 - e0); B.quad(p(u, e0, f(z0, u)), p(v, e0, f(z0, v)), p(v, e1, f(z1, v)), p(u, e1, f(z1, u)), [u / 3, 0, v / 3, 0, v / 3, l / 3, u / 3, l / 3], col); } },
    calca(B, uv, a, b, z, h, e) { const f = v => (typeof z === 'function' ? z(v) : z); B.quad(p(a, e, f(a)), p(b, e, f(b)), p(b, e, f(b) + h), p(a, e, f(a) + h), uv); } };
}

/* ───────── el parque ───────── */
export function buildParqueJulia() {
  if (!JULI.listo || JULI.ready) return;
  const O = new Obra('julia'), Om = new Obra('julia-menudo'), A = calcas(), cal = A.mat(.95), R = rnd(909), DS = THREE.DoubleSide, C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  TRK.nightMats = (TRK.nightMats || []).concat([cal]);
  const std = (o, f) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .92, metalness: 0, side: DS }, f ? { polygonOffset: true, polygonOffsetFactor: -f, polygonOffsetUnits: -2 * f } : {}, o));
  const mota = (c, w, h, n, cols, a) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect(R() * w, R() * h, 1 + R() * (a || 4), 1 + R() * (a || 4)); } };
  /* materiales: adoquín (2,4 m), concreto (3 m), asfalto fino (6 m), prado (4 m), caucho, estuco con el color en los vértices */
  const ladr = rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#7d5c4b'; c.fillRect(0, 0, w, h); const Q = ['#ad6b52', '#a5624b', '#b87860', '#9a5a46', '#b5735a', '#a86d58', '#bd8469']; for (let j = 0; j < 24; j++) for (let i = -1; i < 12; i++) { c.fillStyle = Q[(R() * Q.length) | 0]; c.fillRect((i + (j & 1) * .5) * w / 12 + 1, j * h / 24 + 1, w / 12 - 2, h / 24 - 2); } mota(c, w, h, 2600, ['rgba(40,28,22,.13)', 'rgba(235,215,195,.09)']); }));
  const conc = rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#b7b3a8'; c.fillRect(0, 0, w, h); mota(c, w, h, 5000, ['rgba(60,60,55,.1)', 'rgba(250,250,240,.1)']); c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(0, 0, w, 2); c.fillRect(0, 0, 2, h); }));
  const M = { ado: std({ map: ladr, color: 0xe4dcd4 }, 1), con: std({ map: conc, vertexColors: true }, 2), asf: std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#5c5e60'; c.fillRect(0, 0, w, h); mota(c, w, h, 7000, ['rgba(20,20,22,.18)', 'rgba(190,190,190,.1)'], 2); })) }, 2), pas: std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#557f3c'; c.fillRect(0, 0, w, h); mota(c, w, h, 7000, ['rgba(30,70,25,.25)', 'rgba(165,195,95,.18)', 'rgba(110,90,50,.12)']); })) }, 2),
    cau: std({ map: juegos() }, 3), pin: std({ vertexColors: true, roughness: .8 }, 4), est: std({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#f5f4f0'; c.fillRect(0, 0, w, h); mota(c, w, h, 420, ['rgba(0,0,0,.025)', 'rgba(255,255,255,.05)'], 9); })), vertexColors: true, roughness: .88 }),
    lam: std({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#eceded'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x, 0, 3, h); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x + 6, 0, 4, h); } })), vertexColors: true, roughness: .6, metalness: .15 }),
    pintura: std({ vertexColors: true, roughness: .42, metalness: .3 }) };
  const cor = std({ roughness: .95, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#6f3423'; c.fillRect(0, 0, w, h); mota(c, w, h, 2600, ['rgba(130,64,36,.22)', 'rgba(60,24,16,.2)', 'rgba(160,86,50,.12)'], 16); for (let k = 0; k < 26; k++) { c.fillStyle = 'rgba(50,20,14,.16)'; c.fillRect(R() * w, 0, 1 + R() * 5, h); } })), vertexColors: true });
  const neg = std({ color: 0x1b1c1e, roughness: .55, metalness: .2 }), gal = std({ color: 0x8c9194, roughness: .45, metalness: .5 }), mad = std({ color: 0x5b4030, roughness: .8 }), osc = std({ color: 0x2b2422, roughness: .8 }), lona = std({ color: 0xf0efe9, roughness: .8 }), tie = std({ color: 0x5a4736 }), folla = rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#4c5f38'; c.fillRect(0, 0, w, h); const Q = ['#26361a', '#3f5a28', '#6f8f45', '#8aa85a', '#55733a', '#1d2a14']; for (let k = 0; k < 1500; k++) { c.fillStyle = Q[(R() * 6) | 0]; c.save(); c.translate(R() * w, R() * h); c.rotate(R() * 6.28); c.fillRect(-3.5, -1.2, 7, 2.4); c.restore(); } })),
    hoj = [0xc4d2b0, 0xdbe6c0, 0xaec09c].map(c => std({ color: c, map: folla })), azu = std({ color: 0x1c3f86, roughness: .5 }), roj = std({ color: 0xb8261f, roughness: .7 });
  const Be = O.buf(M.est), Bl = O.buf(M.lam), D1 = O.buf(cal, false, 5), D2 = Om.buf(cal, false, 5), Bc = O.buf(M.con), Bp = O.buf(M.pin, false, 4), BLA = C('#e9e8e0'), GRI = C('#d2cfc5'), CRE = C('#dcc79a'), NEG = C('#232427'), NEG2 = C('#34353a');

  /* 1. el piso. dz sube de a centímetro y medio por capa */
  const tende = (mat, P, dz, t, maxL, H) => drape(O.bs(mat), antih(P), H || [], dz, (x, y) => [x / t, y / t], maxL || 1.6, (x, y) => zp(x, y));
  const cinta = (B, Q, w, dz, col, paso) => { for (let k = 1; k < Q.length; k++) { const a = Q[k - 1], b = Q[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.ceil(L / 1.6)), n = i => { const c = Q[Math.max(0, i - 1)], d = Q[Math.min(Q.length - 1, i + 1)], l = Math.hypot(d[0] - c[0], d[1] - c[1]) || 1; return [-(d[1] - c[1]) / l * w / 2, (d[0] - c[0]) / l * w / 2]; }, na = n(k - 1), nb = n(k);
      for (let j = 0; j < m; j++) { if (paso && (j + k) % paso) continue; const f = t => { const x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t), u = lerp(na[0], nb[0], t), v = lerp(na[1], nb[1], t); return [[x - u, y - v], [x + u, y + v]]; }, q = f(j / m), r = f((j + 1) / m); B.quad(z3(q[0], dz), z3(r[0], dz), z3(r[1], dz), z3(q[1], dz), [0, 0, L / m / 3, 0, L / m / 3, w / 3, 0, w / 3], col); } } };
  tende(M.ado, PISO, 0, 2.4);
  const occ = D.ciclo[0].map(p => [p[0], p[1]]), ori = D.ciclo[1].map(p => [p[0], p[1]]), eje = occ.map((p, k) => [(p[0] + ori[k][0]) / 2, (p[1] + ori[k][1]) / 2]);
  tende(M.asf, [...occ, ...ori.slice().reverse()], .016, 6);
  cinta(Bp, occ, .12, .034, BLA); cinta(Bp, ori, .12, .034, BLA); for (const [L, g] of [[occ, -.2], [ori, .2]]) cinta(Bc, L.map(p => [p[0] + g, p[1]]), .22, .02, GRI);
  /* concreto entre la ciclovía y la tarima, donde van los aparcabicis */
  tende(M.con, [[3712, 2843.4], [3713.4, 2840.6], [3716.7, 2835.3], [3719.2, 2831.4], [3721.6, 2827.6], [3722.6, 2828.6], [3719.8, 2833], [3721.4, 2838.2], [3718, 2841.4], [3713.4, 2845]], .016, 3);
  tende(M.cau, D.juegos, .02, 1, 1.4); { const B = O.bs(M.cau), u = B.u; const n0 = u.length; for (let k = 0; k < n0; k += 2) { u[k] = (u[k] - JB[0]) / (JB[2] - JB[0]); u[k + 1] = (u[k + 1] - JB[1]) / (JB[3] - JB[1]); } }
  /* guías crema: la curva grande de la avenida a la entrada y el borde de los juegos */
  { const g = CURB.map((p, k) => { const a = CURB[Math.max(0, k - 1)], b = CURB[Math.min(CURB.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] + (b[1] - a[1]) / l * 2.5, p[1] - (b[0] - a[0]) / l * 2.5]; }); cinta(Bp, g.slice(3, 14), .4, .02, CRE);
    cinta(Bp, [[3702.6, 2849.6], [3706.4, 2847.4], [3708.3, 2844.2], [3710.2, 2840.4]], .4, .02, CRE); cinta(Bp, [[3738.9, 2806.6], [3739.6, 2800], [3739.6, 2794], [3738.8, 2787], [3736.9, 2783.4]], .4, .02, CRE); }
  /* pintura de la ciclovía: bicicletas y peatones */
  const enPiso = (B, k, p, d, w, h, dz) => { const l = [-d[1], d[0]], q = (a, b) => z3([p[0] - l[0] * a + d[0] * b, p[1] - l[1] * a + d[1] * b], dz || .04); B.quad(q(-w / 2, 0), q(w / 2, 0), q(w / 2, h), q(-w / 2, h), A.uv(k)); };
  for (const [i, k, w, h] of [[2, 'bici', 1.5, 1], [4, 'pea', .7, 1.1], [14, 'bici', 1.5, 1], [17, 'pea', .7, 1.1], [27, 'bici', 1.5, 1], [35, 'pea', .7, 1.1], [38, 'bici', 1.5, 1]]) { const a = eje[i], b = eje[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); enPiso(D1, k, a, [(b[0] - a[0]) / l, (b[1] - a[1]) / l], w, h, .045); }

  /* 2. el paso elevado de la avenida, con sus dos rampas amarillas */
  if (CIRC.pt) { const Ba = O.buf(M.ado, false, 3), S0 = CIRC.paso[0], S1 = CIRC.paso[1], Rm = 2.4, h = s => .15 + .13 * clamp(Math.min(s - S0, S1 - s) / Rm, 0, 1) + .03, OS = [-4.55, -2.5, 0, 2.5, 5, 7.55], q3 = (s, o, d) => { const p = CIRC.pt(s, o); return [p[0], p[1], suelo(p[0], p[1]) + h(s) + (d || 0)]; }, SS = [S0, S0 + Rm]; for (let s = S0 + Rm + 1.55; s < S1 - Rm - .5; s += 1.55) SS.push(s); SS.push(S1 - Rm, S1);
    const AMA = C('#d9b021');
    for (let i = 1; i < SS.length; i++) for (let j = 1; j < OS.length; j++) { const a = SS[i - 1], b = SS[i], r = i === 1 || i === SS.length - 1, P = [q3(a, OS[j - 1]), q3(b, OS[j - 1]), q3(b, OS[j]), q3(a, OS[j])]; if (r) O.buf(M.pin, false, 4).quad(...P, null, AMA); else Ba.quad(...P, P.flatMap(p => [p[0] / 2.4, p[1] / 2.4])); } }

  /* 3. la tarima redonda con la escultura, las carpas y las mesas */
  const TC = [3727.4, 2831.2], TR = 7.1, ZT = zp(TC[0] + 1.5, TC[1]) + .3, giro = (r, a) => [TC[0] + Math.cos(a) * r, TC[1] + Math.sin(a) * r];
  { const N = 56, Bk = O.bs(M.ado); for (let k = 0; k < N; k++) { const a = k / N * 6.2832, b = (k + 1) / N * 6.2832, r1 = TR - .75, p = (r, t, z) => [...giro(r, t), z], base = t => { const q = giro(TR, t); return Math.min(ZT, zp(q[0], q[1])) - .15; };
      Bk.tri([...TC, ZT], p(r1, a, ZT), p(r1, b, ZT), [TC[0] / 2.4, TC[1] / 2.4, ...giro(r1, a).map(v => v / 2.4), ...giro(r1, b).map(v => v / 2.4)]); Bc.quad(p(r1, a, ZT), p(TR, a, ZT), p(TR, b, ZT), p(r1, b, ZT), [a * 2, 0, a * 2, .25, b * 2, .25, b * 2, 0], GRI); Bc.quad(p(TR, a, base(a)), p(TR, b, base(b)), p(TR, b, ZT), p(TR, a, ZT), [a * 2, 0, b * 2, 0, b * 2, .2, a * 2, .2], C('#b9b5a9'));
      /* el escalón de abajo, por el lado que queda alto */
      const f = giro(TR + .5, (a + b) / 2), g = zp(f[0], f[1]), dz = ZT - g; if (dz > .3) { const z1 = g + dz * .5; Bc.quad(p(TR, a, z1), p(TR + .8, a, z1), p(TR + .8, b, z1), p(TR, b, z1), [a * 2, 0, a * 2, .25, b * 2, .25, b * 2, 0], GRI); Bc.quad(p(TR + .8, a, g - .2), p(TR + .8, b, g - .2), p(TR + .8, b, z1), p(TR + .8, a, z1), [a * 2, 0, b * 2, 0, b * 2, .1, a * 2, .1], C('#b9b5a9')); } } }
  /* dos láminas de acero oxidado: la del norte a plomo, la del sur recostada contra ella */
  { const b0 = [3722.6, 2836.1], u = [-.207, -.978], v = [.978, -.207], B = O.buf(cor), P = (x, y, z) => [b0[0] + u[0] * x + v[0] * y, b0[1] + u[1] * x + v[1] * y, ZT + z];
    const pris = Q => { const n = Q.length; for (let k = 0; k < n; k++) { const a = Q[k], b = Q[(k + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); B.quad(P(a[0], -.48, a[1]), P(b[0], -.48, b[1]), P(b[0], .48, b[1]), P(a[0], .48, a[1]), [0, 0, l / 3, 0, l / 3, .33, 0, .33]); } for (const y of [-.48, .48]) for (let k = 1; k < n - 1; k++) B.tri(P(Q[0][0], y, Q[0][1]), P(Q[k][0], y, Q[k][1]), P(Q[k + 1][0], y, Q[k + 1][1]), [Q[0][0] / 3, Q[0][1] / 3, Q[k][0] / 3, Q[k][1] / 3, Q[k + 1][0] / 3, Q[k + 1][1] / 3]); };
    pris([[.12, -.05], [.85, -.05], [.98, 4.1], [-.1, 4.25]]); pris([[2.35, -.05], [3, -.05], [1.75, 3.95], [1, 4.1], [1, 3.6]]); }
  const mesa = (p, d) => { const z = p[2]; box(Om.parts, p, z + .7, 1.7, .75, .06, d, osc, true); const l = [-d[1], d[0]]; for (const s of [-1, 1]) { box(Om.parts, [p[0] + l[0] * .7 * s, p[1] + l[1] * .7 * s], z + .42, 1.7, .26, .05, d, osc, false); const q = (u, v, h) => [p[0] + d[0] * u + l[0] * v, p[1] + d[1] * u + l[1] * v, z + h]; box(Om.parts, q(.6 * s, 0, 0), z + .34, .07, 1.5, .08, d, osc, false); for (const v of [-1, 1]) beam(Om.parts, q(.6 * s, .62 * v, 0), q(.6 * s, .22 * v, .7), .07, .07, osc, false); } };
  const enT = (x, y) => [x, y, ZT];
  for (const [x, y] of [[3730.2, 2831.4], [3727.4, 2828]]) { const d = [.777, -.63], l = [.63, .777], h = 1.65, q = (a, b, z) => [x + d[0] * a + l[0] * b, y + d[1] * a + l[1] * b, ZT + z], B = O.buf(lona); for (const [a, b] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) cyl(Om.parts, q(a * h, b * h, 0), ZT, .03, .03, 2.15, gal, 6, false);
    const K4 = [[1, 1], [-1, 1], [-1, -1], [1, -1]]; for (let k = 0; k < 4; k++) { const [a, b] = K4[k], [c, e] = K4[(k + 1) % 4]; B.tri(q(a * h, b * h, 2.12), q(c * h, e * h, 2.12), q(0, 0, 3.05)); B.quad(q(a * h, b * h, 1.88), q(c * h, e * h, 1.88), q(c * h, e * h, 2.12), q(a * h, b * h, 2.12)); } for (const s of [-.75, .75]) mesa(q(s * d[0] * 0 + 0, s, 0), d); }
  for (const [x, y] of [[3732.6, 2828.8], [3730.2, 2826.4]]) mesa(enT(x, y), [.777, -.63]);

  /* 4. jardineras: bordillo de concreto, tierra y matas; la de la entrada, con murete verde azulado y prado */
  const PLAN = D.camas.map(P => antih(P.map(p => [p[0], p[1]]))), VER = C('#4d8f8c');
  const encoge = (P, d) => { const n = P.length; return P.map((b, k) => { const a = P[(k + n - 1) % n], c = P[(k + 1) % n], l1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, l2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1; let x = -(b[1] - a[1]) / l1 - (c[1] - b[1]) / l2, y = (b[0] - a[0]) / l1 + (c[0] - b[0]) / l2; const l = Math.hypot(x, y) || 1; return [b[0] + x / l * d, b[1] + y / l * d]; }); };
  const bola = (p, r, z, k, ez) => { const ge = new THREE.IcosahedronGeometry(r, 1), a = ge.attributes.position, u = ge.attributes.uv, nn = ge.attributes.normal; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), zz = a.getZ(i), f = 1 + .17 * Math.sin((x * 9.1 + y * 5.3) / r + k) * Math.cos((zz * 7.7 - y * 4.1) / r + k * 2); u.setXY(i, (x + zz * .6) / .8, (y + zz * .5) / .8); a.setXYZ(i, x * f, y * f, zz * f); nn.setXYZ(i, x / r, y / r + .25, zz / r); }
    const m = new THREE.Mesh(ge, hoj[k % 3]); m.position.set(p[0], z, -p[1]); m.scale.y = ez || .8; m.castShadow = true; m.receiveShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; Om.parts.add(m); };
  const lanza = (p, z, h, n) => { const B = Om.buf(M.pintura); for (let k = 0; k < n; k++) { const a = R() * 6.28, r = .05 + R() * .2, x = p[0] + Math.cos(a) * r, y = p[1] + Math.sin(a) * r, t = R() * 6.28, w = .035, hh = h * (.7 + R() * .5); B.tri([x - Math.cos(t) * w, y - Math.sin(t) * w, z], [x + Math.cos(t) * w, y + Math.sin(t) * w, z], [x + Math.cos(a) * hh * .3, y + Math.sin(a) * hh * .3, z + hh], null, [.18 + R() * .12, .34 + R() * .12, .1]); } };
  PLAN.forEach((P, i) => { const ent = i === 9, al = ent ? .5 : .36, Q = encoge(P, .2), n = P.length, col = ent ? VER : GRI, zt = p => zp(p[0], p[1]) + al;
    for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], c = Q[(k + 1) % n], d = Q[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 3; Bc.quad([...a, zt(a) - al - .1], [...b, zt(b) - al - .1], [...b, zt(b)], [...a, zt(a)], [0, 0, l, 0, l, .15, 0, .15], col); Bc.quad([...a, zt(a)], [...b, zt(b)], [...c, zt(c)], [...d, zt(d)], [0, 0, l, 0, l, .07, 0, .07], GRI); }
    drape(O.bs(ent ? M.pas : tie), Q, [], al - .06, (x, y) => [x / 4, y / 4], 1.4, zp);
    const c = centro(P), bb = bbox(P, 0), nm = ent ? 5 : Math.round((bb[2] - bb[0] + bb[3] - bb[1]) * 1.5); let puestas = 0; for (let t = 0; t < 200 && puestas < nm; t++) { const p = [lerp(bb[0], bb[2], R()), lerp(bb[1], bb[3], R())]; if (!dentro(p[0], p[1], Q)) continue; puestas++; if (R() < (ent ? .7 : .35)) bola(p, .3 + R() * .16, zt(p) + .18, puestas); else lanza(p, zt(p) - .08, .6, 12); }
    if (i === 0 || i === 2) bola(i ? [3730, 2821.6] : [3740.6, 2825.6], .62, zt(c) + .5, i, 1.05); });
  /* arbolitos podados en sombrilla junto a los juegos y uno en su jardinera redonda */
  for (const [x, y, h] of [[3729.9, 2818.6, 2.4], [3732.6, 2812.6, 2.3], [3724.6, 2826.2, 2.2]]) { const z = zp(x, y); if (y > 2826) cyl(O.parts, [x, y], z - .1, .75, .75, .5, O.M.hormigon, 16); cyl(Om.parts, [x, y], z, .06, .045, h, mad, 6); for (let k = 0; k < 6; k++) bola([x + Math.cos(k * 1.05) * .55, y + Math.sin(k * 1.05) * .55], .5, z + h, k, .45); }
  /* alcorque cuadrado del guayacán de la esquina */
  { const c = [3749, 2823.2], d = [.76, -.65]; box(O.parts, c, zp(...c) - .15, 1.9, 1.9, .24, d, O.M.hormigon, false); box(O.parts, c, zp(...c), 1.6, 1.6, .1, d, tie, false); }
  /* seto bajo al pie de los árboles de la avenida */
  for (const [a, b] of [[[3726.6, 2841], [3730.6, 2838.1]], [[3737, 2833], [3743, 2828]]]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], z = zp(...m); box(O.parts, m, z - .1, L + .5, 1.7, .22, d, O.M.hormigon, false); for (let s = .3; s < L; s += .62) bola([a[0] + d[0] * s, a[1] + d[1] * s], .55, zp(a[0] + d[0] * s, a[1] + d[1] * s) + .45, s * 3 | 0, .8); }

  /* 5. juegos: tableros rojos, el balancín de resortes y las bancas alrededor */
  { const cm = (p, d, k) => { const z = zp(p[0], p[1]), l = [-d[1], d[0]]; box(Om.parts, p, z + .16, 1.3, .1, .85, d, roj); for (const s of [-1, 1]) { const f = [p[0] + l[0] * .065 * s, p[1] + l[1] * .065 * s], a = [f[0] - d[0] * .65 * s, f[1] - d[1] * .65 * s], b = [f[0] + d[0] * .65 * s, f[1] + d[1] * .65 * s]; D2.quad([...b, z + .16], [...a, z + .16], [...a, z + 1.01], [...b, z + 1.01], A.uv(k)); box(Om.parts, [p[0] + d[0] * .55 * s, p[1] + d[1] * .55 * s], z, .08, .08, .3, d, neg, false); } };
    cm([3734.4, 2815.4], [.95, -.3], 'jr'); cm([3732.5, 2818.6], [.3, .95], 'jr'); cm([3735.6, 2817.4], [.9, .4], 'jr'); cm([3732.6, 2822], [.5, .86], 'jn');
    const c = [3739.2, 2822.7], z = zp(...c); cyl(Om.parts, c, z, .1, .1, .42, neg, 8); box(Om.parts, c, z + .45, 1.5, .6, .07, [.8, .6], std({ color: 0xd8752a })); box(Om.parts, c, z + .47, .4, 2.3, .06, [.8, .6], neg); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = [c[0] + (.8 * a - .6 * b) * 1, c[1] + (.6 * a + .8 * b) * 1]; cyl(Om.parts, p, z + .5, .02, .02, .45, neg, 5, false); cyl(Om.parts, p, z, .07, .07, .4, gal, 7, false); }
    const cc = [3736, 2820]; for (const [x, y] of [[3730.9, 2813.6], [3729.8, 2816.4], [3728.8, 2824.4], [3736.6, 2828.6], [3738.8, 2828], [3741.9, 2817.2], [3742.8, 2819.6]]) { const l = Math.hypot(cc[0] - x, cc[1] - y), n = [(cc[0] - x) / l, (cc[1] - y) / l], d = [-n[1], n[0]], z = zp(x, y); for (let k = 0; k < 3; k++) box(Om.parts, [x + n[0] * (k * .15 - .15), y + n[1] * (k * .15 - .15)], z + .43, 1.8, .13, .045, d, mad, k === 1); for (let k = 0; k < 3; k++) box(Om.parts, [x - n[0] * (.27 + k * .02), y - n[1] * (.27 + k * .02)], z + .55 + k * .15, 1.8, .035, .11, d, mad, k === 1); for (const s of [-.75, .75]) box(Om.parts, [x + d[0] * s - n[0] * .05, y + d[1] * s - n[1] * .05], z, .07, .5, .44, d, neg, false); } }
  /* bancas del paseo, entre jardinera y jardinera */
  for (const [x, y, dx] of [[3735.9, 2800.4, 1], [3736.1, 2793.4, 1], [3743.2, 2801.2, -1], [3743.1, 2793, -1]]) { const z = zp(x, y); for (let k = 0; k < 3; k++) box(Om.parts, [x + (k * .15 - .15), y], z + .43, 1.7, .13, .045, [0, 1], mad, k === 1); for (let k = 0; k < 3; k++) box(Om.parts, [x - dx * .27, y], z + .55 + k * .15, 1.7, .035, .11, [0, 1], mad, k === 1); for (const s of [-.7, .7]) box(Om.parts, [x, y + s], z, .07, .46, .43, [0, 1], neg, false); }

  /* 6. bolardos, aparcabicis, canecas, tótem, poste de emergencia y señales */
  const bol = p => { const z = zp(p[0], p[1]); cyl(Om.parts, p, z, .085, .075, .82, neg, 9); cyl(Om.parts, p, z + .82, .05, .075, .05, neg, 9, false); };
  { const pp = (s, o) => (CIRC.pt ? CIRC.pt(s, o) : null); if (CIRC.pt) for (let s = 389; s < 411; s += 1.65) bol(pp(s, -5.15)); for (let k = 1; k < occ.length - 2; k += 2) bol([occ[k][0] - .5, occ[k][1]]); for (const p of [[3710.6, 2848.2], [3710.7, 2846.6]]) bol(p); for (let y = 2775; y < 2779; y += 1.4) bol([ori[36][0] + 1.2 + (y - 2775) * .8, y]); }
  const arco = (p, d, z) => { const a = [p[0] - d[0] * .17, p[1] - d[1] * .17], b = [p[0] + d[0] * .17, p[1] + d[1] * .17]; for (const q of [a, b]) cyl(Om.parts, q, z, .022, .022, .72, gal, 6, false); beam(Om.parts, [...a, z + .72], [p[0], p[1], z + .86], .04, .04, gal, false); beam(Om.parts, [p[0], p[1], z + .86], [...b, z + .72], .04, .04, gal, false); };
  for (const [a, b] of [[[3719, 2835.6], [3717.9, 2838.2]], [[3717.6, 2838.7], [3716.2, 2841.2]]]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; for (let s = .2; s < L; s += .4) { const p = [a[0] + d[0] * s, a[1] + d[1] * s]; arco(p, d, zp(...p)); } const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; for (const s of [-.16, .16]) box(Om.parts, [m[0] - d[1] * s, m[1] + d[0] * s], zp(...m) + .04, L, .05, .05, d, gal, false); }
  for (const p of [...D.canecas.slice(0, 2), D.canecas[3], [3724.6, 2842.3], [3736.4, 2805.9], [3742.4, 2782.8]]) { if (!dentro(p[0], p[1], PISO)) continue; const z = zp(p[0], p[1]); cyl(Om.parts, p, z + .25, .2, .23, .68, gal, 10); for (const s of [-.26, .26]) cyl(Om.parts, [p[0] + s, p[1]], z, .022, .022, .95, gal, 5, false); }
  { const p = [3741, 2830.4], z = zp(...p); box(Om.parts, p, z, .75, .3, 2.1, [.76, -.65], std({ color: 0x9b8468, roughness: .9 })); box(Om.parts, p, z + 2.1, .8, .34, .06, [.76, -.65], gal, false); }
  { const p = [3725.4, 2842.4], z = zp(...p), d = [.84, -.55]; box(Om.parts, p, z, .6, .6, .06, d, neg, false); cyl(Om.parts, p, z, .22, .22, 2.3, azu, 12); cyl(Om.parts, p, z + 2.3, .06, .045, 3, azu, 7); beam(Om.parts, [p[0], p[1], z + 5.25], [p[0] + .7, p[1] - .9, z + 5.35], .07, .07, azu); cyl(Om.parts, [p[0] + .7, p[1] - .9], z + 4.98, .14, .14, .3, lona, 10);
    /* el letrero, envuelto en el tubo por sus dos costados */
    const U = A.uv('emer'); for (const s of [0, Math.PI]) { const a0 = Math.atan2(d[0], -d[1]) + s, f = t => { const q = a0 - .95 + 1.9 * t; return [p[0] + Math.cos(q) * .228, p[1] + Math.sin(q) * .228]; }; for (let k = 0; k < 4; k++) { const a = f(k / 4), b = f((k + 1) / 4), u0 = lerp(U[0], U[2], k / 4), u1 = lerp(U[0], U[2], (k + 1) / 4); D2.quad([...a, z + .3], [...b, z + .3], [...b, z + 2.2], [...a, z + 2.2], [u0, U[1], u1, U[1], u1, U[5], u0, U[5]]); } } }
  const senal = (p, n, k, h, w, a) => { const z = zp(p[0], p[1]), t = [-n[1], n[0]]; cyl(Om.parts, p, z, .03, .03, h + a, lona, 6); const f = [p[0] + n[0] * .05, p[1] + n[1] * .05]; D2.quad([f[0] + t[0] * -w / 2, f[1] + t[1] * -w / 2, z + h], [f[0] + t[0] * w / 2, f[1] + t[1] * w / 2, z + h], [f[0] + t[0] * w / 2, f[1] + t[1] * w / 2, z + h + a], [f[0] - t[0] * w / 2, f[1] - t[1] * w / 2, z + h + a], A.uv(k)); };
  senal([3703.6, 2851.4], [-.9, .44], 'spea', 2.1, .9, .9); senal([3712.9, 2844.6], [-.6, .8], 'sbic', 1.95, .7, .95); senal([3728.9, 2769.9], [.2, -.98], 'sp', 1.9, .7, 1.15);
  /* luminarias altas de brazo y faroles bajos del parque */
  const Bch = O.M.luz, alta = (p, d) => { const z = zp(p[0], p[1]); cyl(O.parts, p, z, .1, .07, 7.2, neg, 8); beam(O.parts, [p[0], p[1], z + 7.15], [p[0] + d[0] * .7, p[1] + d[1] * .7, z + 7.85], .09, .09, neg); beam(O.parts, [p[0] + d[0] * .7, p[1] + d[1] * .7, z + 7.85], [p[0] + d[0] * 1.5, p[1] + d[1] * 1.5, z + 8], .2, .09, neg); box(O.parts, [p[0] + d[0] * 1.25, p[1] + d[1] * 1.25], z + 7.87, .5, .16, .04, d, Bch, false); };
  for (const [x, y, dx, dy] of [[3711.6, 2838.4, .84, .54], [3719.8, 2825.6, .84, .54], [3730.2, 2809.2, .92, .38], [3731.7, 2787.2, 1, 0], [3744.4, 2783.6, -1, 0]]) alta([x, y], [dx, dy]);
  for (const [x, y] of [[3743.9, 2825.2], [3733.6, 2827.2], [3740.6, 2798.6], [3738.6, 2785.4]]) { const z = zp(x, y); cyl(O.parts, [x, y], z, .06, .05, 3.7, neg, 7); for (let k = 0; k < 4; k++) { const a = k * 1.5708; beam(O.parts, [x, y, z + 3.4], [x + Math.cos(a) * .42, y + Math.sin(a) * .42, z + 4.05], .03, .03, neg, false); } cyl(O.parts, [x, y], z + 4.05, .55, .3, .16, std({ color: 0x5a4030 }), 14); cyl(O.parts, [x, y], z + 3.98, .3, .4, .07, Bch, 12, false); }

  /* 7. los locales del occidente: cuerpo de dos pisos, marquesina de lámina sobre postes y terrazas con materas */
  { const F = Frente([[3715.88, 2827.94], [3706.29, 2842.34], [3704.19, 2844.56], [3702.69, 2845], [3701.17, 2844.44], [3700.04, 2842.57], [3699.95, 2839.6]]), L0 = F.S[1], ZS = s => lerp(1431.15, 1430.72, clamp(s / 17, 0, 1)), ZA = s => lerp(1433.72, 1433.22, clamp(s / 17, 0, 1)), ZU = 1436.9;
    /* cuerpo: el contorno de atrás es el de OpenStreetMap */
    const e2 = -2.5, tr = (a, b, c, n) => { const Q = []; for (let k = 0; k <= n; k++) { const t = k / n; Q.push(F.p(lerp(a, b, t), c + Math.sin(Math.PI * t) * .85)); } return Q; }, s1 = 3.8, s2 = 10, s3 = 14.5, HE = tr(s2, s3, e2 - .35, 8), AL = [F.p(s3 + .02, -3.1), F.p(16.4, -2.9), F.p(17.6, -2.6), [3703.4, 2841.4], [3701.4, 2841.2], [3700.2, 2840]];
    const ATR = [[3699.4, 2838.4], [3698, 2833.9], [3695.2, 2811.4], [3701.6, 2810.5], [3706.7, 2808.8], [3712.6, 2815.9]], KA = [[3717.7, 2821.9], [3713.85, 2825.5]], BODY = [...ATR.slice().reverse().slice(0, 1), ...KA, F.p(.02, e2), F.p(s1, e2), F.p(s2, e2), ...HE, ...AL, ...ATR.slice(0, 5)], PB = antih(BODY);
    O.tapa(PB, null, ZU - .35, M.lam, 3, { uv: (x, y) => [x, y] }, C('#a9aaa6'));
    for (let k = 0; k < PB.length; k++) { const a = PB[k], b = PB[(k + 1) % PB.length], f = Frente([a, b]), m = f.p(f.L / 2, 0), al = m[1] > 2824 && dlinea(m[0], m[1], BODY.slice(3, 6 + HE.length + AL.length)) < .2, z0 = al ? 1433 : Math.min(suelo(...f.p(.1, .6)), suelo(...f.p(f.L - .1, .6))) - 1, tono = m[1] > 2824 && m[0] > 3703 ? C('#ece9e1') : C('#d8d3c6'); f.muro(Be, 0, f.L, z0, ZU, tono, 0); f.muro(Be, 0, f.L, ZU - .22, ZU + .06, NEG, .07); }
    /* bajos retirados, piso de la terraza y su canto */
    const e1 = -4.6; F.muro(Be, .2, L0 - .4, s => ZS(s) - .3, 1434.2, NEG2, e1); F.calca(D1, A.uv('cortv'), .1, 3.7, ZS, 2.6, e1 + .06); F.calca(D1, A.uv('monosb'), s1, s2, ZS, 2.7, e1 + .06); F.calca(D1, A.uv('osc'), s2 + .1, s3 - .1, ZS, 2.6, e1 + .06); F.calca(D1, A.uv('osc'), s3, L0 - .4, ZS, 2.6, e1 + .06);
    for (const s of [s1, s2]) { const a = F.p(s, e1), b = F.p(s, -1.2); beam(O.parts, [...a, ZS(s) + 1.3], [...b, ZS(s) + 1.3], .12, 2.7, s === s1 ? neg : std({ color: 0xd9a316 })); }
    F.faldon(Bc, 0, F.L, -.35, s => ZS(s), -5.2, s => ZS(s) + .02, C('#8f8a82')); F.muro(Bc, 0, F.L, s => ZS(s) - 1.6, s => ZS(s), GRI, -.35);
    F.faldon(Bl, 0, F.L, .1, s => ZA(s), e2 - .6, s => ZA(s) + .62, C('#b9bab6')); F.muro(Be, 0, F.L, s => ZA(s) - .3, s => ZA(s) + .04, NEG, .1); F.faldon(Be, 0, F.L, .08, s => ZA(s) - .3, e1, s => ZA(s) - .12, C('#4a4540'));
    for (let s = .2; s < F.L; s += 3.4) { const p = F.p(s, -.15); cyl(O.parts, p, ZS(s) - .4, .06, .06, ZA(s) - ZS(s) + .3, neg, 7); }
    /* segundos pisos */
    F.calca(D1, A.uv('once'), 0, s1, 1433.95, 3.0, e2 + .05); F.calca(D1, A.uv('monos'), s1, s2, 1433.85, 3.1, e2 + .05); { const p = F.p(s1 + .1, e2 + .6), d = F.dir(3), n = [d[1], -d[0]]; for (const g of [-1, 1]) D1.quad([p[0] - n[0] * .55 * g, p[1] - n[1] * .55 * g, 1435.3], [p[0] + n[0] * .55 * g, p[1] + n[1] * .55 * g, 1435.3], [p[0] + n[0] * .55 * g, p[1] + n[1] * .55 * g, 1436.4], [p[0] - n[0] * .55 * g, p[1] - n[1] * .55 * g, 1436.4], A.uv('monr')); }
    { const h = Frente(HE); h.calca(D1, A.uv('v3'), h.L * .22, h.L * .62, 1434.5, 1.25, .1); const a = Frente([F.p(s2 + 1.4, e2 + .75), F.p(s2 + 3.8, e2 + .75)]); a.calca(D1, A.uv('he'), 0, 2.4, 1436, 1.1, .1); box(O.parts, a.p(1.2, 0), 1436, 2.4, .12, 1.1, a.dir(0), azu); const l = Frente([F.p(s3 - .9, e2 + .1), F.p(s3 - .4, e2 + .02)]); for (const s of [0, .45]) beam(Om.parts, l.p(s, .2, 1434.2), l.p(s, .2, 1437.3), .04, .04, neg, false); for (let z = 1434.4; z < 1437.2; z += .3) beam(Om.parts, l.p(0, .2, z), l.p(.45, .2, z), .03, .03, neg, false); }
    { const a = Frente(AL.slice(1, 4)); a.calca(D1, A.uv('v3'), .4, 2.3, 1434.5, 1.25, .12); a.muro(Be, .2, 3, 1435.9, 1436.95, C('#bdbbae'), .3); a.calca(D1, A.uv('alma'), .25, 2.95, 1435.92, 1, .34); box(O.parts, F.p(s3 + .7, -2.75), 1434.9, .9, .35, .65, F.dir(10), O.M.blanco); }
    { const a = Frente(KA); a.calca(D1, A.uv('kami'), 0, a.L, 1433.55, 3.3, .06); a.calca(D1, A.uv('vit1'), .3, a.L - .3, 1431.35, 2.2, .06); a.faldon(Be, .1, a.L - .1, .05, 1433.6, 1.5, 1433.2, roj ? C('#a5241e') : NEG); const p = Frente([a.p(3.6, .9), a.p(5.3, .9)]); for (const g of [-.04, .04]) p.calca(D1, A.uv('rombo'), -.1, 1.9, 1436.5, 2, g); beam(O.parts, a.p(4.4, 0, 1436.8), a.p(4.4, .9, 1437.2), .08, .08, neg); }
    /* materas a lo largo del canto: de concreto en Once Once, negras en Monos y de barro al final */
    for (let s = .5; s < L0 - .3; s += 1.25) { const p = F.p(s, -.75), d = F.dir(s), k = s < s1 ? 0 : s < s2 + 1 ? 1 : 2; box(Om.parts, p, ZS(s), 1.1, .45, .5, d, [O.M.hormigon, neg, std({ color: 0xa5563a })][k], false); for (let j = -1; j < 2; j++) { const q = [p[0] + d[0] * .34 * j, p[1] + d[1] * .34 * j]; if (k === 2) lanza(q, ZS(s) + .5, .75, 14); else bola(q, .3, ZS(s) + .66, j + 1); } }
    for (let s = 5; s < L0; s += 2.2) { const p = F.p(s, -2.6), d = F.dir(s); box(Om.parts, p, ZS(s) + .7, 1.3, .7, .05, d, mad); box(Om.parts, p, ZS(s), .1, .1, .7, d, neg, false); for (const t of [-.62, .62]) box(Om.parts, F.p(s, -2.6 + t), ZS(s) + .42, 1.1, .3, .05, d, mad, false); }
    /* ducto y antena sobre las cubiertas, y el ciprés del costado de Kamikaze */
    cyl(O.parts, F.p(3.3, -2.9), 1436, .17, .17, 2.6, gal, 10); cyl(O.parts, F.p(3.3, -2.9), 1438.6, .26, .26, .35, gal, 10); { const p = [3718.7, 2823.4], z = zp(...p); cyl(O.parts, p, z, .1, .1, .5, mad, 6); cyl(O.parts, p, z + .3, .55, .5, 2.4, hoj[2], 9); cyl(O.parts, p, z + 2.7, .5, .06, 3, hoj[2], 9); }
    { const p = [3719.9, 2822.2], z = zp(...p); cyl(Om.parts, p, z, .03, .03, 2.3, gal, 6); cyl(Om.parts, p, z + 2.1, 1.35, .05, .45, roj, 8); cyl(Om.parts, p, z + .7, .4, .4, .04, mad, 10); cyl(Om.parts, p, z, .05, .05, .7, neg, 6, false); } }

  /* 8. Circunvalar Plaza: tres niveles sobre un frente curvo que sigue la ciclovía */
  { const F = Frente([[3729.9, 2794.1], [3730.3, 2798.1], [3730.1, 2801], [3729.2, 2805.1], [3728, 2808.6], [3725.6, 2813.3], [3722.8, 2817.6], [3721, 2820.2]]), Z0 = s => { const p = F.p(s, .3); return zp(p[0], p[1]) + .02; }, L = F.L, z1 = 1435.5, z2 = 1436.4, z3p = 1439.1, z4 = 1441.9;
    const PF = [F.p(0, -1.6), F.p(F.S[1], -1.6), F.p(F.S[2], -1.6), F.p(F.S[3], -1.6), F.p(F.S[4], -1.6), F.p(F.S[5], -1.6), F.p(F.S[6], -1.6), F.p(L, -1.6)], PT = antih([...PF, [3712.9, 2815.6], [3707, 2806], [3707, 2803.5], [3710.4, 2797], [3721, 2795]]);
    /* bajos: vitrinas bajo la marquesina de teja oscura */
    F.muro(Be, 0, L, s => Z0(s) - 1, z2, NEG2, -1.5); for (let k = 0, m = Math.round(L / 4), w = L / m; k < m; k++) F.calca(D1, A.uv('vit' + k % 3), k * w + .1, (k + 1) * w - .1, Z0, 2.7, -1.42);
    F.faldon(Bl, 0, L, .15, z1 - .05, -1.5, z1 + .45, NEG2); F.muro(Be, 0, L, z1 - .28, z1 - .02, NEG, .15); for (let s = .4; s < L; s += 3.9) { const p = F.p(s, 0); cyl(O.parts, p, Z0(s) - .3, .06, .06, z1 - Z0(s) + .1, neg, 7); }
    F.muro(Be, 0, L, z1 + .3, z2 + .15, C('#e9e6df'), -1.3); for (const [k, s, w] of [['vina', 7.2, 3.8], ['herm', 14.4, 2.8], ['taq', 19.4, 3.6]]) { const a = Frente([F.p(s, -.98), F.p(s + w, -.98)]); a.calca(D1, A.uv(k), 0, a.L, z1 + .42, .85, .04); box(O.parts, a.p(a.L / 2, -.05), z1 + .42, a.L, .1, .85, a.dir(0), neg, false); }
    /* terraza del segundo nivel con baranda, muro gris detrás y, arriba, el piso negro bajo la cubierta curva */
    O.tapa(PT, null, z2 + .1, M.con, 3, { uv: (x, y) => [x, y] }, GRI); for (let s = 0; s < L - .5; s += 3) F.calca(D1, A.uv('bar'), s, Math.min(L, s + 3), z2 + .15, 1, -1.32);
    const e3 = -3.1, mk = Math.round(L / 4); F.muro(Be, .3, L - .3, z2, z3p, C('#73726f'), e3); for (let k = 0; k < mk; k++) F.calca(D1, A.uv('pgris'), .3 + k * (L - .6) / mk, .3 + (k + 1) * (L - .6) / mk - .05, z2 + .1, 2.5, e3 + .05);
    F.muro(Be, .3, L - .3, z3p - .15, z3p + .25, C('#8a8985'), e3 + .35); for (let k = 0; k < mk; k++) F.calca(D1, A.uv('pneg'), .3 + k * (L - .6) / mk, .3 + (k + 1) * (L - .6) / mk, z3p + .2, 2.4, e3 - .7);
    { const a = Frente([F.p(17.6, e3 - .6), F.p(20.8, e3 - .6)]); a.calca(D1, A.uv('panta'), 0, 3, z3p + .4, 1.9, .06); }
    const ze = s => z4 - .55 * Math.pow(2 * s / L - 1, 2); F.faldon(Bl, 0, L, e3 + 1.3, s => ze(s) - .2, e3 - 1, s => ze(s) + .15, NEG2); F.muro(Be, 0, L, s => ze(s) - .4, s => ze(s) - .16, C('#5b5d5e'), e3 + 1.3); for (let s = 1.2; s < L; s += 4.6) { const a = F.p(s, e3 + .1), b = F.p(s, e3 + 1.2); beam(O.parts, [...a, z3p + .3], [...b, ze(s) - .3], .09, .09, neg); }
    const PC = antih([...F.S.map(s => F.p(clamp(s, 0, L), e3 - .8)), [3712.9, 2815.6], [3707, 2806], [3707, 2803.5], [3710.4, 2797], [3721, 2795]]); O.tapa(PC, null, z4 - .35, M.lam, 3, { uv: (x, y) => [x, y] }, C('#8f9a98'));
    for (let k = 0; k < PC.length; k++) { const f = Frente([PC[k], PC[(k + 1) % PC.length]]), m = f.p(f.L / 2, .5), g = Math.min(suelo(...m), suelo(...f.p(.1, .5))); f.muro(Be, 0, f.L, dentro(m[0], m[1], PT) ? z2 : g - 1.2, z4 - .1, C('#6a6a68'), 0); }
    { const a = Frente([F.p(9.5, e3 + 1.1), F.p(18.5, e3 + 1.1)]); a.calca(D1, A.uv('cplaza'), 0, a.L, z4 + .1, .9, 0); beam(O.parts, a.p(0, -.05, z4 + .08), a.p(a.L, -.05, z4 + .08), .06, .06, neg); const b = Frente([F.p(13.6, e3 + 1.32), F.p(16.4, e3 + 1.32)]); b.calca(D1, A.uv('hooka'), 0, b.L, z3p + .5, 1.5, .03); box(O.parts, b.p(b.L / 2, -.04), z3p + .7, b.L * .8, .05, 1.1, b.dir(0), neg, false); }
    /* el mirador de la esquina norte: tablado con baranda y techo plano sobre postes, y la escalera */
    { const c = F.p(L - 2.6, -2.2), d = F.dir(L - 2.6); box(O.parts, c, z3p, 5, 3.4, .2, d, mad); box(O.parts, c, z4 + .35, 5.6, 4, .16, d, neg); for (const u of [-2.4, 2.4]) for (const v of [-1.6, 1.6]) cyl(O.parts, [c[0] + d[0] * u - d[1] * v, c[1] + d[1] * u + d[0] * v], z2, .07, .07, z4 - z2 + .4, neg, 6); const f = Frente([[c[0] - d[0] * 2.5 + d[1] * 1.7, c[1] - d[1] * 2.5 - d[0] * 1.7], [c[0] + d[0] * 2.5 + d[1] * 1.7, c[1] + d[1] * 2.5 - d[0] * 1.7]]); f.calca(D1, A.uv('bar'), 0, 2.5, z3p + .2, .95, .02); f.calca(D1, A.uv('bar'), 2.5, 5, z3p + .2, .95, .02);
      for (let k = 0; k < 12; k++) box(Om.parts, F.p(L - .9 - k * .3, -.95), z2 + .15 + k * .23, .3, .8, .05, d, neg, false); beam(Om.parts, F.p(L - .8, -.6, z2 + .15), F.p(L - 4.3, -.6, z3p), .05, .22, neg); }
    }

  /* 9. las casas de la entrada sur: la rosada de dos pisos y la baja de teja con la cortina pintada */
  { const oxi = std({ map: O.T.fib.map, color: 0xb98563 }), casa = (P0, zb, zt, col, al) => { const P = antih(P0); for (let k = 0; k < P.length; k++) { const f = Frente([P[k], P[(k + 1) % P.length]]), g = Math.min(suelo(...f.p(.1, .4)), suelo(...f.p(f.L - .1, .4))); f.muro(Be, 0, f.L, Math.min(g, zb) - 1, zt, col, 0); } O.cuatroAguas(P, [], zt - .1, oxi, 3, { uv: (x, y) => [x * .78 + y * .62, y * .78 - x * .62] }, { pend: .3, alto: al, malla: 2 }); return P; };
    casa(D.casaA, 1433.6, 1438.4, C('#c79396'), 1.6); casa(D.casaB, 1433.6, 1436.1, C('#8f6a58'), 2.2);
    const a = Frente([[3725.2, 2783.4], [3726.5, 2788.5], [3727.4, 2793.6]]), za = s => { const p = a.p(s, .5); return zp(p[0], p[1]); }; a.calca(D1, A.uv('rosa'), .1, a.S[1], 1436, 2.4, .12); a.calca(D1, A.uv('rosa'), a.S[1], a.L - .1, 1436, 2.4, .12); a.calca(D1, A.uv('vit0'), .3, a.S[1] - .1, za, 2.2, .1); a.calca(D1, A.uv('vit1'), a.S[1] + .2, a.L - .2, za, 2.2, .1); a.faldon(Be, 0, a.L, .1, 1436.05, 1.6, 1435.75, C('#a5321f'));
    const b = Frente([[3718.2, 2773.2], [3722.6, 2776.9], [3724.9, 2782.2]]), zb = s => { const p = b.p(s, .5); return zp(p[0], p[1]); }; b.calca(D1, A.uv('graf'), .1, b.S[1], zb, 2.1, .1); b.calca(D1, A.uv('graf'), b.S[1], b.L - .1, zb, 2.1, .1); b.faldon(O.buf(oxi), 0, b.L, 1.5, 1435.85, -.2, 1436.35); for (let s = .3; s < b.L; s += 2.6) cyl(O.parts, b.p(s, 1.35), zb(s) - .2, .05, .05, 2.4, neg, 6); }

  /* 10. la clínica veterinaria: blanca, de dos pisos, con murales al sur, y su antejardín de murete pintado */
  { const P = antih(D.clinica), zt = D.clinicaZ, n = P.length, blan = C('#eceded'), caras = P.map((p, k) => Frente([p, P[(k + 1) % n]])), de = (a, b) => caras.reduce((m, f) => { const q = f.p(f.L / 2, 0), d = Math.hypot(q[0] - a, q[1] - b); return d < m[0] ? [d, f] : m; }, [1e9, null])[1];
    caras.forEach(f => { const g = Math.min(suelo(...f.p(.1, .5)), suelo(...f.p(f.L / 2, .5)), suelo(...f.p(f.L - .1, .5))); f.muro(Be, 0, f.L, g - 1, zt, blan, 0); f.muro(Be, 0, f.L, zt - .32, zt + .05, C('#d9dada'), .22); f.faldon(Be, 0, f.L, .22, zt + .05, -.2, zt + .05, C('#d9dada')); }); O.tapa(P, null, zt - .1, M.con, 3, { uv: (x, y) => [x, y] }, C('#a9a79c'));
    /* a la avenida */
    const f = de(3763.7, 2799.3), zg = 1433.95; const s0 = f.L; void s0; for (const s of [2.6, 7.4, 11, 15.4, 20.2, 25.6]) if (s + 2.1 < f.L) f.calca(D1, A.uv('cv'), s, s + 2.1, 1440.1, 1.5, .05); for (const s of [5.3, 13.6, 18.1, 23.2]) f.calca(D1, A.uv('cvs'), s, s + 1, 1440.7, .8, .05);
    f.calca(D1, A.uv('cent'), 2.2, 10.8, zg + .2, 2.9, .06); f.muro(Be, .5, f.L - .3, 1438.35, 1438.75, C('#f4f4f2'), .5); f.faldon(Be, .5, f.L - .3, .5, 1438.75, 0, 1438.8, blan); f.calca(D1, A.uv('clet'), 21.5, 24.7, 1436.9, .7, .06);
    { const c = f.p(14.8, 1.4), d = f.dir(1); box(O.parts, c, zg - .6, 7.6, 2.8, 4, d, O.M.blanco); const g = Frente([f.p(11.1, 2.8), f.p(18.5, 2.8)]); for (let k = 0; k < 4; k++) g.calca(D1, A.uv('cvs'), .8 + k * 1.55, 1.8 + k * 1.55, zg + 1.6, .9, .06); }
    /* murales de la esquina suroccidental */
    const g = de(3748.95, 2778.4), h = de(3747.2, 2782.5), i = de(3748.6, 2787.8), base = k => { const p = k.p(k.L / 2, .4); return suelo(p[0], p[1]); }; g.calca(D1, A.uv('selva'), 0, g.L, base(g), 3.6, .05); for (const s of [.6, g.L - 3.1]) g.calca(D1, A.uv('cv'), s, s + 2.1, 1439.7, 1.5, .05); h.calca(D1, A.uv('perro'), .3, h.L - .1, base(h), 6.4, .05); i.calca(D1, A.uv('selva'), 0, i.L, base(i), 2.6, .05); const j = de(3757.2, 2782); j.calca(D1, A.uv('selva'), j.L - 7.5, j.L, base(j), 3.2, .05); for (let s = 1; s < j.L - 2.4; s += 3.4) j.calca(D1, A.uv('cv'), s, s + 2.1, 1439.9, 1.5, .05);
    /* ventanas de los costados que dan al parque y al sur */
    for (const k of caras) if (k !== f && k !== g && k !== h && k !== i && k !== j && k.L > 3.4) { const q = k.p(k.L / 2, 1); if (dentro(q[0], q[1], P)) continue; const m = Math.max(1, Math.floor(k.L / 4.2)); for (let t = 0; t < m; t++) { const s = (t + .5) * k.L / m; k.calca(D1, A.uv('cv'), s - 1.05, s + 1.05, 1439.9, 1.5, .05); if (t % 2 === 0) k.calca(D1, A.uv('cvs'), s - .5, s + .5, 1436.4, .8, .05); } }
    /* antejardín: prado, murete con flores pintadas y seto */
    const zj = (x, y) => lerp(gz(x, y), 1433.9, .6) + .35, JAR = antih([...MURO, [3748, 2801.9], [3746.4, 2803.3], [3751.7, 2809.5], [3757.6, 2804.6]]); drape(O.bs(M.pas), JAR, [], 0, (x, y) => [x / 4, y / 4], 1.6, zj);
    const m = Frente(MURO.slice().reverse()), mu = Frente(MURO), za = s => { const p = mu.p(s, -.15); return zj(p[0], p[1]) + .22; }; void m; const o = areaP([...MURO, [3752, 2806]]) > 0 ? 1 : -1, W2 = o > 0 ? mu : m, zw = s => { const p = W2.p(s, 0); return zj(p[0], p[1]) + .22; }, zf = s => { const p = W2.p(s, .4); return Math.min(gz(p[0], p[1]), zj(p[0], p[1])) - .3; };
    W2.muro(Be, 0, W2.L, zf, zw, C('#4d8f8c'), 0); W2.faldon(Bc, 0, W2.L, .03, zw, -.25, zw, GRI); W2.muro(Be, 0, W2.L, s => zw(s) - .4, zw, GRI, -.25); for (let s = 0; s < W2.L - .5; s += 2.5) { const e = Math.min(W2.L, s + 2.5), u = A.uv('flores'); for (const q of W2.S.filter(v => v > s + .1 && v < e - .1).concat(e).reduce((r, v) => (r.push([r.length ? r[r.length - 1][1] : s, v]), r), [])) W2.calca(D1, u, q[0], q[1], v => zw(v) - .82, .8, .04); }
    for (let s = 2; s < W2.L - 6; s += .62) { const p = W2.p(s, -1); bola(p, .55, zw(s) + .3, s * 5 | 0, 1.15); }
    /* parqueadero en batería sobre la avenida */
    const B4 = D.bateria, dq = [(B4[1][0] - B4[0][0]), (B4[1][1] - B4[0][1])], lb = Math.hypot(...dq), dv = [dq[0] / lb, dq[1] / lb], nv = [dv[1], -dv[0]]; drape(O.bs(M.con), antih([[3760, 2815.4], [3761.35, 2811], [3757.8, 2804.5], [3775.6, 2789.4], [3778.6, 2787.6], [3785.6, 2793.6]]), [], .35, (x, y) => [x / 3, y / 3], 2, suelo);
    [2, 1, 3, 0, 4].forEach((c, k) => { const p = [B4[0][0] + dv[0] * (2 + k * 3.6) + nv[0] * .4, B4[0][1] + dv[1] * (2 + k * 3.6) + nv[1] * .4], d = [nv[0] * .9 + dv[0] * .43, nv[1] * .9 + dv[1] * .43]; auto(Om, M, p, d, c, suelo(...p) + .37); }); }

  /* 11. el kiosco negro de canto ajedrezado */
  { const P = antih(D.kiosco.map(p => [p[0], p[1]])), zt = 1436.55; for (let k = 0; k < 4; k++) { const f = Frente([P[k], P[(k + 1) % 4]]), z = zp(...f.p(f.L / 2, .3)); f.muro(Be, 0, f.L, z - .6, zt, NEG, 0); f.muro(Be, -.25, f.L + .25, zt - .42, zt + .02, NEG, .25); f.calca(D1, A.uv('dam'), -.25, f.L + .25, zt - .4, .36, .27); f.faldon(Be, -.25, f.L + .25, .25, zt + .02, -.1, zt + .02, C('#e4e4df')); const n = f.dir(0); if (-n[0] > .5) { f.calca(D1, A.uv('tucan'), f.L - 2.2, f.L - .3, z + .3, 2.3, .05); f.calca(D1, A.uv('avisos'), .5, 2, z + .7, 1.9, .05); } else f.calca(D1, A.uv('vit2'), .3, f.L - .3, z + .1, 2.4, .05); }
    O.tapa(P, null, zt, M.lam, 3, { uv: (x, y) => [x, y] }, C('#eeeeea')); }

  /* 12. el parqueadero de la carrera 15 */
  { const Q = D.parqueo, a = Q[1], b = Q[2], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [d[1], -d[0]], p = (u, v) => [a[0] + d[0] * u + n[0] * v, a[1] + d[1] * u + n[1] * v], PAR = [p(-.6, 0), p(l + 1.2, 0), p(l + 1.2, 6.4), p(-.6, 6.4)].filter(Boolean);
    drape(O.bs(M.asf), antih(PAR), [], .03, (x, y) => [x / 6, y / 6], 1.6, zp); for (const u of [4.2, 7, 9.6, 12.2, 14.8]) cinta(Bp, [p(u, .3), p(u, 4.9)], .1, .05, CRE); cinta(Bp, [p(.2, .3), p(4, 4.6)], .1, .05, CRE); cinta(Bp, [p(4, .3), p(.2, 4.6)], .1, .05, CRE);
    enPiso(D1, 'disc', p(8.3, 4.4), [-n[0], -n[1]], 2.3, 4, .06); enPiso(D1, 'domi', p(2.2, 5.6), [-n[0], -n[1]], 3, .7, .06);
    for (const [u, c] of [[10.9, 1], [13.5, 2]]) auto(Om, M, p(u, 2.6), [n[0], n[1]], c, zp(...p(u, 2.6)) + .04); for (const u of [7.4, 9.2, 10.2, 11.6, 12.8, 14.2]) box(Om.parts, p(u, .35), zp(...p(u, .35)) + .03, .5, .14, .11, d, std({ color: 0xd9a81c }), false);
    const Bm = Om.buf(M.pintura), moto = (q, e, col) => { const z = zp(...q) + .04, w = [-e[1], e[0]], P3 = (x, y, h) => [q[0] + e[0] * x + w[0] * y, q[1] + e[1] * x + w[1] * y, z + h], caj = (x0, x1, y, h0, h1, k) => { for (const s of [-1, 1]) Bm.quad(P3(x0, s * y, h0), P3(x1, s * y, h0), P3(x1, s * y, h1), P3(x0, s * y, h1), null, k); Bm.quad(P3(x0, -y, h1), P3(x1, -y, h1), P3(x1, y, h1), P3(x0, y, h1), null, k); Bm.quad(P3(x0, -y, h0), P3(x0, y, h0), P3(x0, y, h1), P3(x0, -y, h1), null, k); Bm.quad(P3(x1, -y, h0), P3(x1, y, h0), P3(x1, y, h1), P3(x1, -y, h1), null, k); };
      for (const x of [-.62, .64]) for (const y of [-.05, .05]) for (let k = 0; k < 9; k++) { const s = k * .698, t = s + .698; Bm.tri(P3(x, y, .3), P3(x + Math.cos(s) * .3, y, .3 + Math.sin(s) * .3), P3(x + Math.cos(t) * .3, y, .3 + Math.sin(t) * .3), null, [.03, .03, .035]); } caj(-.35, .3, .11, .3, .62, [.16, .16, .17]); caj(-.05, .42, .13, .62, .9, col); caj(-.8, -.02, .12, .66, .82, [.03, .03, .03]); caj(.44, .6, .05, .3, 1, [.4, .41, .42]); caj(.36, .44, .34, .98, 1.03, [.03, .03, .03]); };
    moto(p(.8, 2.6), [-n[0] * .8 - d[0] * .6, -n[1] * .8 - d[1] * .6], [.03, .03, .04]); moto(p(2.3, 3), [-n[0] * .8 - d[0] * .6, -n[1] * .8 - d[1] * .6], [.3, .32, .05]); moto(p(5.4, 2.4), [-n[0], -n[1]], [.4, .03, .04]);
    /* murete bajo verde azulado de la curva, junto a la ciclovía */
    const w = Frente([p(4.3, -.25), p(1.4, -.1), p(-.4, 1.4), p(-.9, 3.4), p(-.4, 5.4)].reverse()), zw = s => zp(...w.p(s, 0)); for (const e of [-.13, .13]) w.muro(Be, 0, w.L, s => zw(s) - .3, s => zw(s) + .55, VER, e); w.faldon(Bc, 0, w.L, .15, s => zw(s) + .55, -.15, s => zw(s) + .55, GRI); }

  /* 13. charcos de luz del parque de noche: los da la luminaria; nada más que tender. Se entrega en dos grupos, lo grande y lo menudo */
  const g = O.fin(), gm = Om.fin(), root = new THREE.Group(); root.name = 'parque-la-julia';
  g.traverse(o => { if (o.isMesh) o.userData.lejos = 2600; }); gm.traverse(o => { if (o.isMesh) o.userData.lejos = 550; });
  root.add(g); root.add(gm); root.traverse(o => { if (o.isMesh) { JULI.mallas++; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); } });
  G.scene.add(root); JULI.group = root; JULI.tri = O.tri + Om.tri; JULI.ready = true;
}
