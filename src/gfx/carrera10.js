/* Carrera 10 entre las calles 25 y 14 (Pereira), cuadra por cuadra, como se ve en Street View (marzo y abril de 2024; de la 17 a la 14, marzo de 2026).
   Un solo sentido, hacia el oriente, con dos carriles de losas de concreto: el del norte es exclusivo del Megabús («SOLO BUS») y lo separa del
   mixto una línea blanca con topes negros y amarillos. De paramento a paramento hay 10,8 m (IGAC): calzada angosta y andenes de unos 2 m.
   El motor (lotes, fachadas pintadas, calzada, andenes, postes) es el de calle.js; aquí van su eje, su tabla de casas y lo que solo tiene
   ella: los muros de grafitis, el Palacio Nacional con su retícula de parasoles, los volúmenes en voladizo, las farolas de brazo
   doble, los buses verdes, las cebras de la calle 20 a la 18 y el paso de la calle 19B.
   · De la calle 25 a la 24 no hay carril exclusivo: ahí se parquea al norte. De la 24 a la 14 va el del Megabús.
   · Entre las calles 17 y 14 la carrera es más ancha (carril de bus y dos mixtos) y sus frentes son grandes: Lucy Tejada (lucytejada.js), la plaza
     Ciudad Victoria (centrovictoria.js) y el Éxito (exito.js) ya estaban hechos; aquí van la calzada, los andenes, el edificio de concreto
     de la calle 15 a la 16 y los muros de murales de la 14 a la 15. Es la función oriente().
   · padCarrera10 corrige el relieve: el modelo de 30 m ponía una loma de 14 m en la calle 20 que no existe. */
import * as THREE from 'three';
import { clamp, lerp, hash2 } from '../util.js';
import { W, CELL, gzRaw } from '../world.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { Buf } from './victoria.js';
import { calle, K, N, S, CAL, rgb, enF, casa, caja, barra, tubo, disco, suelta, PROPIO, gt } from './calle.js';
import { EJE, CRUCES } from './carrera10data.js';

const HW = 3.35, ANDEN = 5.8, S0 = 2.2, S1 = 764.2, FIN = 1031, C19B = 519.5, OE = -6.1, ANE = 2.2;   /* OE: sardinel sur entre las calles 17 y 14; ANE: ancho de esos andenes */
const sst = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

/* ───────── el relieve ─────────
   Entre las calles 21 y 19 el relieve de 30 m sube de 1.401 a 1.415 m y vuelve a bajar: es la altura de los edificios, no del suelo. En la calle
   (Street View) y en el IGAC la carrera sube seguido de la calle 20 (unos 1.401 m) a la 19. Aquí el suelo se recorta a esa rampa, que en la calle 19
   empalma con la cota que ya tiene el cruce; hacia la carrera 9 el tope sube con la pendiente de las calles 19 y 20 hasta dar con el relieve. */
const TOPE = [[2690, 1401.2], [2716, 1400.9], [2803, 1400.8], [2845, 1402.4], [2868.5, 1404], [2893, 1405.3], [2900, 1405.6]];
const tope = x => { let k = 1; while (k < TOPE.length - 1 && TOPE[k][0] < x) k++; const a = TOPE[k - 1], b = TOPE[k]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)); };
const ejeY = x => { let k = 1; while (k < EJE.length - 1 && EJE[k][0] < x) k++; const a = EJE[k - 1], b = EJE[k]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); };
export function padCarrera10() {
  const X0 = 2690, X1 = 2898, obra = (x, y, z) => { if (x <= X0 || x >= X1) return z; const o = y - ejeY(x), d = z - tope(x) - .17 * Math.max(0, o - 18); if (d <= 0) return z;
    const lado = o > 0 ? 1 - sst((o - 66) / 30) : 1 - sst((-o - 66) / 24), largo = sst((x - X0) / 14) * sst((X1 - x) / 10); return z - d * lado * largo; };
  /* se calcula en los nudos de la malla de 6 m y se reparte con sus mismos dos triángulos: el suelo que se pisa es el que se dibuja */
  const M = new Map(), nudo = (i, j) => { const k = i * 16384 + j; let v = M.get(k); if (v === undefined) { const z = gzRaw(i * 6, j * 6); v = obra(i * 6, j * 6, z) - z; M.set(k, v); } return v; };
  const top = (x, y, z) => { const i = Math.floor(x / 6), j = Math.floor(y / 6), u = x / 6 - i, v = y / 6 - j, a = nudo(i, j), d = nudo(i + 1, j + 1); if (u >= v) { const b = nudo(i + 1, j); return z + a + (b - a) * u + (d - b) * v; } const e = nudo(i, j + 1); return z + a + (d - e) * u + (e - a) * v; };
  (W.pads = W.pads || []).push({ x0: X0 - 6, y0: 3180, x1: X1 + 6, y1: 3406, top, cut: top, calles: true });
}

/* el eje, y las vías del mapa que lo siguen */
function eje() {
  const P = [], d = (x, y) => { let m = 1e9; for (let k = 1; k < EJE.length; k++) { const a = EJE[k - 1], b = EJE[k], sx = b[0] - a[0], sy = b[1] - a[1], t = clamp(((x - a[0]) * sx + (y - a[1]) * sy) / (sx * sx + sy * sy), 0, 1); m = Math.min(m, Math.hypot(a[0] + sx * t - x, a[1] + sy * t - y)); } return m; };
  for (const r of W.roads) { if (r.cls > 6 || !r.P || P.includes(r.P)) continue; const Q = r.P; let n = 0, m = 0;
    for (let k = r.a; k < r.b; k++) { const ux = Q[k * 2 + 2] - Q[k * 2], uy = Q[k * 2 + 3] - Q[k * 2 + 1], l = Math.hypot(ux, uy); if (l < .5 || ux / l * .9935 - uy / l * .114 > -.97 && ux / l * .9935 - uy / l * .114 < .97) continue; for (const t of [.1, .5, .9]) { const x = Q[k * 2] + ux * t, y = Q[k * 2 + 1] + uy * t; if (x < 2331 || x > 3361) continue; n++; if (d(x, y) < 5.5) m++; } }
    if (n && m / n > .7) P.push(Q); }
  return P.length ? { AX: EJE.map(p => p.slice()), P } : null;
}

/* ───────── pintores propios ───────── */
const sucia = (d, w, h, k) => { for (let q = 0, m = Math.round(w * (k || .8)); q < m; q++) { const x = d.R() * w, l = .5 + d.R() * 1.8; d.g(x, h - l, .1 + d.R() * .25, l, 'rgba(40,36,30,.24)', 'rgba(40,36,30,0)'); } };
const pie = (d, w) => d.g(0, -1.2, w, 1.8, 'rgba(45,38,30,0)', 'rgba(45,38,30,.32)');
const VID = { c0: '#8aa3b2', c1: '#2b3b47', m: 1.3, fr: '#c9ced2' };
/* muros de grafitis: letras con sombra sobre un fondo, como los de la calle 22 */
const letras = (d, x, y, w, h, a, b, t) => { const n = t.length, s = w / n; for (let k = 0; k < n; k++) for (const [dx, c] of [[.09, '#101014'], [0, a]]) d.t(t[k], x + s * (k + .5) + dx, y + h * .5 - dx + (k % 2 ? .1 : -.06), h * .68, c, { wt: '900', mw: s * 1.25, rot: (k % 3 - 1) * .14, lit: null });
  for (let k = 0; k < n * 3; k++) d.f(x + d.R() * w, y + h * (.2 + d.R() * .6), .18, .05, b); };
const muroGraf = (f0, f1, P) => (d, w, h) => { d.f(0, -1.2, w, h + 1.2, f0); d.n(0, 0, w, h, 5, [f1, 'rgba(0,0,0,.18)', 'rgba(255,255,255,.08)'], .1, .6);
  for (const [a, b, c1, c2, t] of P) { d.graf(w * a, .15, w * (b - a), h - .4, 3); letras(d, w * a, .25, w * (b - a), h - .5, c1, c2, t); } d.scr(0, .1, w, h * .7, Math.round(w / 2.2)); d.f(0, h - .07, w, .07, 'rgba(0,0,0,.45)'); pie(d, w); };
const nube = (d, x, y, r) => { for (const [a, b, q] of [[-.6, 0, .55], [0, .28, .68], [.6, 0, .55], [0, -.12, .6]]) d.el(x + a * r, y + b * r, q * r, q * r * .75, '#f2f2f2'); for (const e of [-.3, .3]) d.el(x + e * r, y + .15 * r, .1 * r, .1 * r, '#141418'); d.f(x - .35 * r, y - .28 * r, .7 * r, .07 * r, '#141418'); d.poly([[x - .1, y - r * .7], [x + .2, y - r * .7], [x + .05, y - r], [x + .25, y - r], [x - .1, y - r * 1.5], [x, y - r * 1.1], [x - .2, y - r * 1.1]], '#f2f2f2'); };
function pNube(d, w, h) { muroGraf('#4a4a46', 'rgba(120,110,95,.4)', [[.02, .34, '#e8e8ea', '#8a4fc0', 'ACRO'], [.62, .98, '#d8d8da', '#2f4fc0', 'PETS']])(d, w, h); const x = w * .47; d.f(x - 1.5, 0, 3, h - .1, '#15151c'); nube(d, x, h * .64, .75); d.scr(x - 1.3, .2, 2.6, 1, 3, 'rgba(240,240,240,.8)'); }
function pRosa(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#d8456a'); d.n(0, 0, w, h, 4, ['rgba(20,10,14,.3)', 'rgba(255,190,200,.16)'], .15, .9); for (const q of [.12, .5, .86]) d.el(w * q, h * .6, 1.6, 1, '#1b1b20'); const g = w * .13; d.f(g - .9, 0, 1.8, h - .15, '#3d2f6a'); d.el(g, h * .45, .62, .72, '#ecebf2'); for (const s of [-1, 1]) { d.poly([[g + s * .55, h * .5], [g + s * .5, h * .5 + .75], [g + s * .15, h * .5 + .5]], '#ecebf2'); d.el(g + s * .22, h * .48, .09, .13, '#15151a'); }
  letras(d, w * .3, .2, w * .66, h - .45, '#e2b32a', '#7a3a1c', 'VRBE'); d.f(0, h - .08, w, .08, 'rgba(0,0,0,.45)'); pie(d, w); }
const pAzul = muroGraf('#17181d', 'rgba(60,64,80,.4)', [[.03, .4, '#5fd0c8', '#2a62c8', 'NSIR'], [.44, .62, '#d8a06a', '#8a3a4a', 'SI'], [.66, .98, '#6ab0e8', '#e8e8ee', 'SEAK']]);
/* Palacio Nacional: zócalo de granito con rejillas pintadas, galería alta de columnas y retícula honda (los parasoles son de bulto) */
function pPalacio(d, w, h) {
  d.f(0, -1.2, w, h + 1.2, '#cfc3a4'); d.n(0, 0, w, h, 4, ['rgba(90,80,60,.12)', 'rgba(255,255,255,.12)'], .1, .5);
  d.f(0, -1.2, w, 3.4, '#85827a'); d.n(0, -1.2, w, 3.4, 26, ['rgba(40,40,40,.22)', 'rgba(230,230,225,.18)'], .04, .1);
  const n = 9, m = w / n; for (let k = 0; k < n; k++) { const x = m * k + .5; d.f(x, .55, m - 1, 1.05, '#2b2c2e'); d.scr(x, .5, m - 1, 1.15, 3, 'rgba(225,225,225,.9)'); }
  d.g(0, 2.2, w, 4.1, '#39352c', '#6a6250'); for (let k = 0; k < n; k++) { const x = m * k + .35; d.gl(x, 2.5, m - .7, 3.5, { c0: '#7d8c8c', c1: '#30393a', m: .55, tr: [2.6], fr: '#24262a' }); if (k > 1 && k < 7) { d.f(x + .45, 3.1, 1.5, 1.35, '#c8322a'); d.t('Servicio de Empleo', x + 1.2, 3.95, .17, '#ffffff', { mw: 1.35 }); d.el(x + .75, 4.2, .11, .11, '#f2c230'); } }
  d.f(0, 6.3, w, .35, '#d9ceb0'); const f = Math.round((h - 6.9) / 3.25), hf = (h - 6.9) / f;
  for (let j = 0; j < f; j++) for (let k = 0; k < n; k++) { const y = 6.65 + j * hf; d.f(m * k, y, m, hf, '#8d836a'); d.gl(m * k + .2, y + .85, m - .4, hf - 1.15, { c0: '#8fa2ac', c1: '#36444c', m: (m - .4) / 4, tr: [(hf - 1.15) * .5], fr: '#23262a', lit: d.R() < .25 ? 'rgba(255,240,200,.5)' : null }); d.f(m * k + .2, y + .1, m - .4, .75, '#c2b797'); }
  d.f(0, h - .35, w, .35, '#d9ceb0'); sucia(d, w, h, .5); pie(d, w);
}
/* el edificio de franjas de la calle 18: abajo cinco locales, arriba persianas corridas entre antepechos de concreto */
function pBandas(d, w, h) {
  const hb = 3.9; d.f(0, -1.2, w, h + 1.2, '#c4b99c'); const f = 3, hf = (h - hb) / f;
  for (let j = 0; j < f; j++) { const y = hb + j * hf; d.f(0, y, w, 1.35, '#c9bd9d'); d.n(0, y, w, 1.35, 6, ['rgba(110,85,40,.2)', 'rgba(255,255,255,.12)', 'rgba(60,50,40,.14)'], .1, .5); for (let q = 0; q < w; q += .5 + d.R() * 1.4) d.g(q, y, .08 + d.R() * .16, 1.3, 'rgba(70,50,30,.32)', 'rgba(70,50,30,0)');
    d.gl(.3, y + 1.4, w - .6, hf - 1.5, { c0: '#77868a', c1: '#2f3638', m: 1.25, tr: [.3, .6, .9], fr: '#4c5052', lit: d.R() < .6 ? 'rgba(255,236,190,.3)' : null }); }
  d.f(0, -1.2, w, hb + 1.2, '#4a4844');
  /* de izquierda a derecha: La 18 Bis, Hernán Servigás, Barbería París, El Pandequeso y la cafetería */
  d.f(0, 0, 2.3, 2.7, '#b8241e'); d.g(.25, 0, 1.8, 2, '#2c1c18', '#5a4030'); d.f(0, 2.5, 2.3, .6, '#c8322a'); d.t('LA 18 BIS', 1.15, 2.8, .26, '#f4f0e6', { mw: 1.9, lit: '#f4f0e6' });
  d.f(2.4, 0, 3.4, 3.5, '#b8b4a8'); d.g(2.6, 0, 3, 2.3, '#4a3c30', '#6a5a48'); for (let q = 2.75; q < 5.4; q += .75) { d.f(q, .1, .65, 1.05, '#d9dde0'); d.f(q + .05, .55, .55, .5, '#8fa0a8'); } d.f(2.5, 2.45, 3.2, 1, '#e8dcc0'); d.t('HERNÁN SERVIGÁS', 4.1, 3.08, .32, '#c8281e', { mw: 2.9, wt: '900', lit: '#c8281e' }); d.t('Repuestos y servicio', 4.1, 2.7, .16, '#3a3a3a', { mw: 2.6 });
  d.f(5.9, 0, 2.6, hb - .2, '#a89c84'); d.g(6.3, 0, 1.8, 2.3, '#1e1a18', '#4a3e30'); for (const q of [6.05, 8.12]) for (let y = 0; y < 2.4; y += .3) d.f(q, y, .24, .3, ['#c8281e', '#f0f0ee', '#2a4fa8'][Math.round(y / .3) % 3]);
  d.f(8.6, 0, 9.6, hb, '#1d1d1f'); d.f(9.6, 0, 7.6, 1.1, '#a88a68'); for (let q = 0; q < 26; q++) d.f(9.6 + d.R() * 7, d.R() * 1, .5, .1, 'rgba(70,50,30,.3)'); d.gl(9.7, 1.1, 7.4, 1.6, { c0: '#7a6a48', c1: '#2a2622', m: 1.45, fr: '#dcdcd8', lit: 'rgba(255,214,140,.85)' }); d.t('EL PANDEQUESO', 13.2, 3.2, .62, '#e8e8e6', { mw: 7.2, wt: '900', lit: '#fff4dc' });
  d.g(18.3, 0, 2.4, 2.9, '#2a2622', '#4e453a'); d.lit(18.3, 0, 2.4, 2.9, 'rgba(255,226,170,.6)'); d.f(20.9, 0, w - 21.2, 2.7, '#3a3632'); d.gl(21, .7, w - 21.4, 1.9, { c0: '#7a7468', c1: '#2a2724', m: 1.2, fr: '#c9c5bb', lit: 'rgba(255,226,170,.6)' }); d.t('CAFETERÍA', (21 + w) / 2 - .1, 3.15, .36, '#f2c230', { mw: w - 22, wt: '900', lit: '#f2c230' });
  sucia(d, w, h, 1.2); pie(d, w);
}
/* el moderno de la esquina de la 19: placas gris claro y vidrio; en la base negra, Farmadona (se lee de oriente a occidente) */
function pModerno(d, w, h) {
  const hb = 4; d.f(0, -1.2, w, h + 1.2, '#c3c4c4'); const f = 2, hf = (h - hb) / f; for (let j = 0; j < f; j++) { const y = hb + j * hf; d.gl(0, y + 1.3, w, hf - 1.3, { c0: '#9cc3dc', c1: '#4d7390', m: 1.55, fr: '#dfe3e5', lit: d.R() < .5 ? 'rgba(220,236,255,.4)' : null }); for (let x = 0; x < w; x += 3.1) d.f(x, y, .04, 1.3, 'rgba(0,0,0,.25)'); }
  d.f(0, h - .5, w, .5, '#b4b6b7'); d.f(0, -1.2, w, hb + 1.2, '#1b1b1d'); d.f(0, -1.2, w, 1.55, '#a08d72');
  d.gl(.4, .3, w * .2, 2.9, { ...VID, lit: 'rgba(235,244,255,.7)' });
  const x = w * .24, a = w * .27; d.gl(x, .3, a, 2.5, { c0: '#c8dbe0', c1: '#5a7078', m: 2.2, fr: '#e8ecee', lit: 'rgba(240,250,255,.95)' }); for (let q = x + .3; q < x + a - .4; q += .32) for (let r = 0; r < 4; r++) d.f(q, .5 + r * .5, .24, .3, ['#e8e8ea', '#d8483a', '#3f8fd0', '#e8c63a'][(d.R() * 4) | 0]); d.f(x, 2.85, a, .95, '#5aa83c'); d.t('Farmadona', x + a * .54, 3.4, .5, '#ffffff', { it: 1, wt: '900', mw: a * .7, lit: '#ffffff' }); d.t('Droguerías', x + a * .68, 3.03, .2, '#e8c63a', { it: 1, mw: a * .4 }); d.f(x + .3, 3.2, .75, .25, '#f08a2a'); d.f(x + .55, 2.98, .25, .7, '#f08a2a');
  const p = w * .53; d.f(p + 1, .3, 2.6, 2.4, '#0d0d0f'); d.g(p + 1.15, .35, 1.1, 2.25, '#3c4448', '#1c2022'); d.gl(w * .7, .3, w * .28, 3.2, { c0: '#7f8f96', c1: '#2a3236', m: 1.5, fr: '#121214', lit: 'rgba(255,236,200,.6)' }); pie(d, w);
}
const calado = (d, w, h) => { d.f(0, 0, w, h, '#1a1a1c'); const q = .5; for (let y = .1; y < h - .2; y += q) for (let x = .1; x < w - .2; x += q) { const c = d.R() < .5 ? '#8f7a4a' : '#5f5334', k = (d.R() * 4) | 0, a = [x + .04, y + .04], b = [x + q - .04, y + .04], e = [x + q - .04, y + q - .04], g = [x + .04, y + q - .04]; d.poly([[a, b, e], [b, e, g], [e, g, a], [g, a, b]][k], c); if (d.R() < .35) d.el(x + q / 2, y + q / 2, .07, .07, '#1a1a1c'); } };
/* KFC y La Arrocería (se lee de oriente a occidente) */
function pKfc(d, w, h) {
  const hb = 3.5; d.f(0, -1.2, w, h + 1.2, '#77787a'); d.g(0, 0, w, hb, '#33261f', '#241a16'); for (let x = 0; x < w; x += .16) d.f(x, -1.2, .07, hb + 1.2, 'rgba(120,84,60,.35)');
  d.gl(w * .4, .2, 3.6, 2.6, { c0: '#8fa4a8', c1: '#38443f', m: 1.8, fr: '#1c1c1e', lit: 'rgba(255,232,190,.9)' }); d.g(w * .4 + 3.8, 0, 2.6, 2.75, '#3a2c22', '#8a7a68'); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if ((r + c) & 1) d.f(w * .4 + 3.9 + c * .6, r * .16, .6, .16, '#e8e4d8'); d.lit(w * .4 + 3.8, 0, 2.6, 2.75, 'rgba(255,220,160,.9)');
  d.f(w * .07, .5, 3.6, 2.2, '#c8241c'); d.t('RÁPIDO Y DELICIOSO', w * .07 + 1.8, 2.2, .28, '#ffffff', { mw: 3.2, wt: '900', lit: '#ffffff' }); for (const q of [.6, 1.6, 2.6]) { d.poly([[w * .07 + q, 1.5], [w * .07 + q + .7, 1.5], [w * .07 + q + .55, .8], [w * .07 + q + .15, .8]], '#f0ece4'); d.el(w * .07 + q + .35, 1.52, .36, .14, '#d8a24a'); }
  d.f(w - 2.6, .3, 1.8, 2.3, '#b8201a'); d.t('La Arrocería', w * .62, 3.12, .62, '#d8261c', { it: 1, wt: '900', ff: 'Georgia, serif', mw: 5.4, lit: '#ff5a48' }); d.t('express', w * .62 + 2.4, 2.72, .24, '#e8e4dc', { it: 1, mw: 1.4 });
  for (let k = 0; k < 4; k++) d.gl(w * (.04 + k * .24), hb + .35, w * .2, h - hb - 2.4, { c0: '#a9bcc4', c1: '#4a585e', m: w * .1, fr: '#5c5d5f', lit: 'rgba(255,228,176,.85)' }); pie(d, w);
}
const pRojoKfc = (d, w, h) => { d.g(0, 0, w, h, '#b4232c', '#9c1c26'); d.t('Kentucky Fried Chicken', w * .5, h * .5, .62, '#f6f4f0', { wt: '900', ff: 'Georgia, serif', mw: w * .84, lit: '#ffffff' }); };
/* edificio gris de losas en voladizo de la esquina de la 20 (dos lotes) */
const pGris = o => (d, w, h) => { const hb = 4.3, f = Math.max(2, Math.round((h - hb) / 3.1)), hf = (h - hb) / f; d.f(0, -1.2, w, h + 1.2, '#8f929c'); for (let j = 0; j < f; j++) { const y = hb + j * hf; d.g(0, y, w, hf, '#26282e', '#494c55'); d.f(0, y, w, 1.35, '#a6a9b4'); for (let x = 0; x < w; x += 4.8) d.f(x, y, .35, hf, '#7f828c'); }
  d.f(0, -1.2, w, hb + 1.2, '#7d7f86');
  if (o === 'dent') { d.gl(.4, .7, w * .42, 2.3, { c0: '#9aa8ae', c1: '#3a4448', m: 1.7, fr: '#222428', lit: 'rgba(255,240,214,.95)' }); d.f(.2, 3.05, w * .46, 1, '#a39e94'); d.t('dent160', w * .22, 3.55, .5, '#e6e2d8', { mw: 3.6, wt: 'normal', lit: '#fff4e0' }); d.f(w * .5, 2.7, 1.9, 1.3, '#a09b92'); d.t('dent160', w * .5 + .95, 3.05, .17, '#5a5650', { mw: 1.2 }); d.g(w * .5 + .1, 0, 1.7, 2.6, '#1c1c1e', '#3a3836'); d.f(w * .66, 0, w * .3, 1.1, '#96989c'); for (let q = 1.15; q < 4; q += .17) d.f(w * .66, q, w * .3, .08, '#c6c8cc'); d.f(w * .76, 2.7, .8, .65, '#17171a'); for (let k = 0; k < 40; k++) { const x = w * .67 + d.R() * w * .27; d.poly([[x, 1.05], [x + .1, 1.05], [x + (d.R() - .5) * .5, 1.8 + d.R() * .5]], ['#4a6a3a', '#6a8a4a', '#3a5230'][k % 3]); } }
  else { d.gl(.6, .3, w - 1.2, 2.7, { c0: '#c8b8c4', c1: '#6a5a6a', m: 2.1, fr: '#d9dce0', lit: 'rgba(255,236,224,.95)' }); for (let k = 0; k < 46; k++) d.el(.9 + d.R() * (w - 1.8), .55 + d.R() * 2.1, .2, .24, ['#e8a0b8', '#e8d8c0', '#a8784a', '#f0f0f0', '#8ab4d8', '#d84a6a'][k % 6]); d.bars(.6, .2, w * .3, 1.9, '#e8e8ea', .16); d.f(w * .34, 3.1, w * .32, .85, '#3f9a4a'); d.t('KOALA', w * .5, 3.52, .46, '#ffffff', { mw: w * .28, wt: '900', lit: '#ffffff' }); }
  sucia(d, w, h, .6); pie(d, w); };
/* el bloque beige de Maxi Outlet: antepechos macizos y huecos corridos (los antepechos son de bulto) */
function pMaxi(d, w, h) {
  const hb = 4.6, f = Math.round((h - hb) / 2.9), hf = (h - hb) / f; d.f(0, -1.2, w, h + 1.2, '#c7bfac'); for (let j = 0; j < f; j++) { const y = hb + j * hf; d.g(0, y, w, hf, '#1e1d1b', '#38352f'); for (let x = 0; x < w; x += 2.7) d.f(x, y, .3, hf, '#9a9382'); d.f(0, y, w, .4, '#8a8372'); }
  d.f(0, 2.75, w, hb - 2.75, '#cbc3b0'); d.f(0, -1.2, w, 1.35, '#8a4a34'); for (let k = 0; k < 6; k++) { const x = .4 + k * (w - .8) / 6, a = (w - .8) / 6 - .25; d.gl(x, .1, a, 2.5, { c0: '#8a8f94', c1: '#33302e', m: a / 2, fr: '#d4d6d8', lit: 'rgba(255,236,206,.9)' }); if (k < 5) for (let q = 0; q < 14; q++) d.f(x + .15 + d.R() * (a - .5), .2 + d.R() * 1.9, .2 + d.R() * .2, .25 + d.R() * .3, ['#e87a9a', '#7ab8e0', '#e8d060', '#d83a4a', '#f0f0f0', '#7ac08a'][(d.R() * 6) | 0]); }
  const x = w * .12, a = 8; d.f(x, 2.85, a, 2.6, '#8fb4e0'); d.poly([[x, 2.85], [x + 3, 2.85], [x + 1.4, 5.45], [x, 5.45]], '#5a62c0'); d.poly([[x + a - 2.6, 2.85], [x + a, 2.85], [x + a, 5.45], [x + a - 1.2, 5.45]], '#e8d84a'); d.t('MAXI', x + a / 2, 4.95, .55, '#c84aa8', { wt: '900', mw: 3.2, lit: '#ff8ae0' }); d.t('OUTLET', x + a / 2, 4.2, .78, '#ffffff', { wt: '900', mw: 5, lit: '#ffffff' }); d.f(x + 2, 3.2, 4, .38, '#d8407a'); d.t('TIENDA PARA BEBÉS', x + a / 2, 3.39, .22, '#ffffff', { wt: '900', mw: 3.7, lit: '#ffffff' }); for (const q of [.9, a - .9]) { d.el(x + q, 3.9, .45, .6, '#8ac83a'); d.el(x + q, 4.65, .38, .32, '#8ac83a'); }
  sucia(d, w, h, 1); pie(d, w);
}
function pTorre(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#cbc2ae'); const f = Math.round(h / 2.8), hf = h / f; for (let j = 1; j < f; j++) { const y = j * hf; d.f(0, y - .12, w, .12, 'rgba(0,0,0,.16)'); for (const q of [.12, .56]) { d.gl(w * q, y + .75, w * .32, 1.45, { c0: '#7d929e', c1: '#2c3840', m: w * .16, fr: '#8a8372', lit: d.R() < .35 ? 'rgba(255,224,170,.6)' : null }); } } sucia(d, w, h, .5); }
function pEntrada(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#b9b09c'); d.g(.6, 0, w - 1.2, 3, '#241f1b', '#574a3e'); d.f(0, -1.2, w, 1.35, '#8a4a34'); for (let k = 0; k < 5; k++) d.f(.6, .15 * k, w - 1.2, .05, 'rgba(230,180,150,.5)'); d.gl(w * .3, .75, w * .4, 2.1, { ...VID, lit: 'rgba(255,230,180,.8)' }); d.t('20-11', w * .5, 3.3, .22, '#3a342a', { mw: 1.2 }); pie(d, w); }
/* Makrón: pórtico terracota con rejas grises */
function pMakron(d, w, h) {
  const t = '#c4553c', hb = 5.6; d.f(0, -1.2, w, h + 1.2, t); const f = Math.max(1, Math.round((h - hb) / 2.9)), hf = (h - hb) / f;
  for (let j = 0; j < f; j++) { const y = hb + j * hf; d.f(.4, y + .3, w - .8, .95, '#a8442f'); for (let q = y + .3; q < y + 1.2; q += .1) d.f(.4, q, w - .8, .015, 'rgba(240,200,180,.35)'); d.gl(.6, y + 1.3, w - 1.2, hf - 1.5, { c0: '#7a868c', c1: '#2a3034', m: 1.1, fr: '#b9bcc0', lit: d.R() < .5 ? 'rgba(255,214,150,.5)' : null }); }
  d.g(.45, .15, w - .9, 2.4, '#2c2c30', '#4a4a50'); d.bars(.45, .15, w - .9, 2.4, '#a9adb2', .17); d.gl(.45, 2.8, w - .9, 2.4, { c0: '#5f6a70', c1: '#22282c', m: 1.4, fr: '#b9bcc0' }); d.bars(.45, 2.8, w - .9, 2.4, '#9a9ea4', .3); d.f(w / 2 - 1.8, 3, 3.6, 1.9, '#e4ebf4'); d.f(w / 2 - 1.8, 3, 3.6, .4, '#2a5fa8'); d.el(w / 2 - 1.1, 4.1, .5, .5, '#4a7ac0'); d.t('MAKRON', w / 2 + .45, 4.25, .42, '#c8322a', { wt: '900', mw: 2.1 }); d.t('ELECTRÓNICA', w / 2 + .5, 3.75, .2, '#1a3a78', { mw: 2 });
  d.f(0, 2.55, w, .2, t); d.f(w * .3, 2.58, .9, .15, '#e8eef4'); d.t('20-65', w * .3 + .45, 2.655, .11, '#1a3a78', { mw: .8 }); d.scr(.5, .2, w - 1, .7, 4); pie(d, w);
}
/* San José: franjas claras, base gris oscura, portada blanca en punta y La Licuadora a los lados */
function pSanJose(d, w, h) {
  const hb = 4.4, f = Math.round((h - hb) / 2.9), hf = (h - hb) / f; d.f(0, -1.2, w, h + 1.2, '#d4d6da'); for (let j = 0; j < f; j++) { const y = hb + j * hf; for (const [a, b] of [[.03, .24], [.46, .62], [.7, .96]]) { d.f(w * a - .1, y + .95, w * (b - a) + .2, .1, '#4a4c52'); d.gl(w * a, y + 1.05, w * (b - a), 1.35, { c0: '#8c9aa4', c1: '#303a42', m: .95, fr: '#5a5e64', lit: d.R() < .4 ? 'rgba(255,224,170,.55)' : null }); } d.f(w * .285, y, w * .13, hf, '#5b5f68'); d.gl(w * .32, y + 1.1, w * .06, .9, { ...VID, m: 0 }); d.f(0, y - .06, w, .08, 'rgba(0,0,0,.22)'); }
  d.f(0, -1.2, w, hb + 1.2, '#43474f'); const x = w * .23, a = 3.1; d.f(x, 0, a, hb - .2, '#e8e9ea'); d.poly([[x + .6, 0], [x + a - .6, 0], [x + a - .6, 2.4], [x + a / 2, 3.1], [x + .6, 2.4]], '#1c1e22'); d.f(x + a / 2 - .04, 0, .08, 3, '#4a4c52'); d.t('SAN JOSÉ', x + a / 2, 3.65, .3, '#9a9ca0', { mw: 2.4 });
  for (const [q, b, os] of [[.2, x - .5, 0], [x + a + .5, 7, 1]]) { d.f(q, 2.7, b, 1.45, '#f0c41c'); if (os) { d.f(q, 2.7, b * .4, 1.45, '#5a1e3a'); d.t('Oster', q + b * .2, 3.45, .5, '#ffffff', { it: 1, wt: '900', mw: b * .32, lit: '#ffffff' }); } d.t('La Licuadora', q + b * (os ? .7 : .5), 3.7, .42, '#1a1a1a', { wt: '900', ff: 'Georgia, serif', mw: b * (os ? .52 : .9), lit: '#1a1a1a' }); d.t('REPUESTOS ORIGINALES · SERVICIO TÉCNICO', q + b * (os ? .7 : .5), 3.2, .13, '#1a1a1a', { mw: b * (os ? .5 : .86) }); d.gl(q, .25, b, 2.35, { c0: '#8a949a', c1: '#33383c', m: 1.6, fr: '#26282c', lit: 'rgba(255,240,200,.85)' }); for (let k = 0; k < 9; k++) d.f(q + .2 + d.R() * (b - .8), .4 + d.R() * 1.4, .5, .5, ['#f0c41c', '#2a4fa8', '#e8e8e8'][k % 3]); }
  sucia(d, w, h, .5); pie(d, w);
}
/* crema de franjas verdes entre las calles 21 y 22 (se lee de oriente a occidente) */
function pVerde(d, w, h) {
  const hb = 4.2, f = 5, hf = (h - hb) / f, v = w * .62; d.f(0, -1.2, w, h + 1.2, '#dcdacb'); for (let j = 0; j < f; j++) { const y = hb + j * hf; for (const [a, b] of [[.03, .17], [.29, .45]]) { d.f(w * a - .1, y + .85, w * (b - a) + .2, .12, '#b9b7a8'); d.gl(w * a, y + .97, w * (b - a), 1.5, { c0: '#93a5b0', c1: '#3a474f', m: 1.3, fr: '#ecece6', lit: d.R() < .4 ? 'rgba(255,224,170,.55)' : null }); } d.f(0, y - .05, w, .08, 'rgba(0,0,0,.18)'); }
  d.gl(v, hb, w - v, h - hb - .6, { c0: '#5a6e80', c1: '#1c262f', m: 1.5, tr: Array.from({ length: f * 2 }, (_, k) => k * hf / 2), fr: '#6c7580', lit: 'rgba(220,232,255,.22)' }); for (const q of [.21, .24, .5, .58]) d.f(w * q, hb, .5, h - hb, '#5f8f72'); for (const q of [.19, .47, .55]) d.f(w * q, hb, .45, h - hb, '#efeddf');
  d.f(0, -1.2, w, hb + 1.2, '#cfccbb'); d.f(.3, .9, w * .24, 1.9, '#d8dcdf'); d.f(.6, 1.1, 2.6, 1.6, '#e8eef2'); d.t('makita', 1.9, 2.3, .4, '#c8202a', { it: 1, wt: '900', mw: 2.2, lit: '#ff4a50' }); d.f(3.4, 1.1, 2.2, 1.6, '#c23038'); d.t('makita', 4.5, 1.9, .34, '#ffffff', { it: 1, wt: '900', mw: 1.8 }); d.f(.3, 3, w * .24, .95, '#2458a8'); d.t('HERRAMIENTA', 2.4, 3.55, .34, '#ffffff', { wt: '900', mw: 3.6, lit: '#ffffff' }); d.f(4.6, 3.1, 1.6, .7, '#f0f0f0'); d.t('BOSCH', 5.4, 3.45, .34, '#c8202a', { wt: '900', mw: 1.4 });
  d.g(w * .285, 0, 1.4, 2.9, '#2a2a2c', '#55534c'); d.gl(w * .36, .95, w * .15, 1.9, { c0: '#7f8c92', c1: '#30363a', m: 2, fr: '#3a3c40', lit: 'rgba(255,232,190,.7)' }); d.f(w * .37, 1.35, 1.7, 1.2, '#d8cfd0'); d.t('CONFECCIÓN', w * .37 + .85, 2.15, .2, '#a81e28', { wt: '900', mw: 1.5 }); d.t('ESTILO SASTRE', w * .37 + .85, 1.8, .15, '#a81e28', { mw: 1.5 }); d.scr(w * .34, .1, w * .19, .8, 4);
  d.g(w * .56, 0, w * .33, 3.3, '#1a1a1c', '#3c3a38'); d.bars(w * .56, 0, w * .33, 3.3, '#0e0e10', .17); d.f(w * .91, 1, 1.5, 2.1, '#f0f0ee'); d.t('TAEKWONDO', w * .91 + .75, 2.05, .2, '#1a1a1a', { rot: -1.4, wt: '900', mw: 1.9 }); sucia(d, w, h, .5); pie(d, w);
}
/* granito con marcos café y paños de piedra laja, cinco pisos */
function pLaja(d, w, h) {
  const hb = 3.3, f = 4, hf = (h - hb) / f; d.f(0, -1.2, w, h + 1.2, '#a9a9a3'); d.n(0, 0, w, h, 34, ['rgba(60,60,60,.25)', 'rgba(255,255,255,.3)'], .04, .09);
  for (let j = 0; j < f; j++) { const y = hb + j * hf; d.f(.3, y + .1, w * .2, hf * .5, '#8f9a98'); for (let k = 0; k < 16; k++) d.el(.4 + d.R() * w * .18, y + .2 + d.R() * hf * .4, .2, .16, ['#a9b4b0', '#76827f', '#c0c8c2'][k % 3]); d.gl(.35, y + hf * .56, w * .19, hf * .3, { ...VID, m: .8, lit: d.R() < .4 ? 'rgba(255,224,170,.5)' : null }); if (j) { d.f(w * .28, y + .1, w * .34, hf - .4, '#f0efea'); d.gl(w * .36, y + .12, w * .2, 1.95, { c0: '#8a98a0', c1: '#3a444a', m: .9, fr: '#f4f4f0', lit: d.R() < .5 ? 'rgba(255,224,170,.6)' : null }); } else d.gl(w * .3, y + 1, w * .28, 1.2, VID); d.gl(w * .69, y + .95, w * .2, 1.3, { ...VID, lit: d.R() < .4 ? 'rgba(255,224,170,.5)' : null }); d.f(0, y - .2, w, .38, '#7c4e36'); }
  for (const x of [0, w * .245, w - .28]) d.f(x, hb, .28, h - hb, '#7c4e36'); d.f(0, -1.2, w, hb + 1, '#6f7276'); for (const [a, b] of [[.05, .2], [.33, .62], [.7, .96]]) { d.f(w * a, 0, w * (b - a), 2.75, '#b4b7ba'); for (let x = w * a + .2; x < w * b; x += .28) d.f(x, .1, .03, 2.6, 'rgba(0,0,0,.35)'); } for (const x of [0, w * .24, w * .64, w - .35]) d.f(x, -1.2, .4, hb + .9, '#2f4a78'); d.scr(w * .2, .3, w * .14, 1.6, 3); d.f(0, hb - .25, w, .3, '#dfe6e8'); sucia(d, w, h, .7); pie(d, w);
}
/* rejas ornamentales en flor, turquesa y verde */
function pFlor(d, w, h) { const hb = 3.4; d.f(0, -1.2, w, h + 1.2, '#7fd4bf'); const n = 3, m = w / n; for (let k = 0; k < n; k++) { const x = m * k + .5, a = m - .75; d.f(x, .1, a, 2.9, '#24321f'); d.bars(x, .1, a, 2.9, '#c4cf86', .32); for (const q of [.25, .5, .75]) d.el(x + a * q, 1.6, .3, .3, 'rgba(196,207,134,.75)'); d.f(x, hb + .25, a, h - hb - 1, '#1f4a2c'); for (let y = hb + .7; y < h - 1; y += .85) for (let q = x + .45; q < x + a - .2; q += .85) for (let r = 0; r < 8; r++) { const t = r * .785; d.poly([[q, y], [q + Math.cos(t - .22) * .38, y + Math.sin(t - .22) * .38], [q + Math.cos(t + .22) * .38, y + Math.sin(t + .22) * .38]], r % 2 ? '#d8dc9a' : '#b4c474'); } }
  for (let k = 0; k <= n; k++) { const x = clamp(m * k - .1, 0, w - .5); d.f(x, -1.2, .5, h + .7, '#d8b49a'); for (let y = 0; y < h - .6; y += .16) d.f(x, y, .5, .025, 'rgba(120,70,50,.4)'); } d.f(0, h - .6, w, .6, '#7fd4bf'); pie(d, w); }
/* turquesa con el mural de los rostros */
function pRostros(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#6fc4c8'); d.gl(w * .2, 4.2, 1.9, 1, { ...VID, fr: '#f0f0ec' }); d.gl(w * .72, 5, 1.2, 1, { ...VID, fr: '#f0f0ec' }); d.g(0, -.2, w, 3.8, '#7a5a9a', '#c86a4a'); for (let k = 0; k < 60; k++) d.el(d.R() * w, d.R() * 3.4, .15 + d.R() * .4, .1 + d.R() * .25, ['#d88a4a', '#5a4a8a', '#e8c06a', '#3a6a9a', '#a83a4a'][k % 5]); for (const [q, c] of [[.3, '#c89a78'], [.72, '#5f8aa8']]) { const x = w * q; d.el(x, 1.9, 1, 1.35, c); d.el(x, 2.9, 1.1, .45, '#ece6dc'); for (const s of [-.35, .35]) { d.el(x + s, 2.1, .2, .1, '#f4f4f0'); d.el(x + s, 2.1, .09, .09, '#17171a'); } d.poly([[x - .1, 1.95], [x + .1, 1.95], [x + .2, 1.45], [x - .2, 1.45]], 'rgba(60,30,20,.4)'); d.f(x - .35, 1.1, .7, .1, '#7a2a2a'); } d.f(0, h - .15, w, .15, '#b9c4c4'); pie(d, w); }
/* la casa gastada de la calle 18: tres ventanas de cuadrícula, tejadillo azul, cortinas con grafiti y zócalo azul */
function pVieja(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#c9c8c2'); d.n(0, 3.6, w, h - 3.6, 9, ['rgba(80,78,70,.25)', 'rgba(255,255,255,.2)'], .15, .7); for (let k = 0; k < 3; k++) { const x = w * (.06 + k * .32); d.gl(x, 4.9, w * .24, 1.9, { c0: '#d8dcd4', c1: '#9aa49c', m: w * .06, tr: [.63, 1.26], fr: '#6a6e6a', lit: d.R() < .5 ? 'rgba(255,224,170,.4)' : null }); } d.f(0, 3.2, w, .5, '#25304a'); d.f(0, -1.2, w, 4.3, '#b8a888'); d.f(.4, 0, w * .7, 2.9, '#3a3c40'); d.sh(.4, 1.9, w * .7, 1, '#a8a08a'); d.graf(.4, .1, w * .7, 2.2, 1); letras(d, .5, .2, w * .66, 2, '#e8e8ea', '#17171a', 'RIPS'); d.f(w * .76, 0, w * .2, 2.7, '#a89468'); d.f(w * .77, 0, w * .16, 1.7, '#28407a'); d.f(w * .72, -1.2, w * .28, 1.75, '#2a3f9a'); d.scr(w * .72, .1, w * .26, 2.2, 4); sucia(d, w, h, 1.6); pie(d, w); }
/* parqueadero abierto entre postes a rayas */
function pParq(d, w, h) { d.g(0, -1.2, w, h + 1.2, '#57544c', '#98948a'); d.g(0, 0, w, h - .4, '#3a3833', '#6f6b61'); for (let k = 0; k < w / 1.1; k++) { const x = .4 + d.R() * (w - 1.2); d.f(x, .1, .8, .45, ['#a8322a', '#1c1c1f', '#2f4f8a', '#3a3c40'][k % 4]); d.el(x + .1, .22, .2, .2, '#101012'); d.el(x + .75, .22, .2, .2, '#101012'); } for (const x of [0, w - .3]) for (let y = 0; y < h; y += .5) { d.f(x, y, .3, .5, '#e8c22c'); d.poly([[x, y], [x + .3, y + .25], [x + .3, y + .5], [x, y + .25]], '#17171a'); } d.f(0, h - .35, w, .35, '#a89c88'); }
const pCulata = (c, lad) => (d, w, h) => { d.f(0, -1.2, w, h + 1.2, c); if (lad) { for (let y = 0; y < h; y += .1) d.f(0, y, w, .02, 'rgba(230,200,180,.25)'); for (let y = 2.7; y < h; y += 2.7) d.f(0, y, w, .25, '#a9a398'); } d.n(0, 0, w, h, 4, ['rgba(60,50,40,.18)', 'rgba(255,255,255,.12)'], .2, .9); sucia(d, w, h, 1.4); pie(d, w); };
/* cuadra de la calle 18 a la 17, costado norte */
function pEstanco(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#8f5a42'); for (let y = 3.6; y < h; y += .1) d.f(0, y, w, .02, 'rgba(230,205,185,.28)'); d.n(0, 3.4, w, h - 3.4, 8, ['rgba(40,24,18,.3)', 'rgba(210,170,140,.2)'], .1, .6); d.f(0, -1.2, w, 4.7, '#1f2422'); const n = 5, m = w / n; for (let k = 0; k < n; k++) { const x = m * k + .25, a = m - .5; d.g(x, 0, a, 2.35, '#2a241f', '#5a4e42'); for (let r = 0; r < 4; r++) for (let q = x + .1; q < x + a - .3; q += .3) d.f(q, .35 + r * .48, .24, .15 + d.R() * .15, ['#c8a86a', '#e8e4da', '#8a3a2a', '#3a4a6a', '#e08a3a'][(d.R() * 5) | 0]); d.lit(x, 0, a, 2.35, 'rgba(255,228,180,.75)'); } d.f(0, 2.45, w, 1, '#1f4a38'); d.t('Estanquillo y Confitería la 10', w * .42, 2.95, .34, '#e8ecd8', { it: 1, ff: 'Georgia, serif', mw: w * .5, lit: '#e8ecd8' }); pie(d, w); }
function pDistri(d, w, h) { const hb = 3.9, f = 3, hf = (h - hb) / f; d.f(0, -1.2, w, h + 1.2, '#e6e3d9'); for (let j = 0; j < f; j++) { const y = hb + j * hf; d.f(0, y - .15, w, .4, '#5f3f34'); if (j === 2) { d.g(0, y + .25, w, hf - .7, '#2c2826', '#4d443e'); d.f(0, y + .25, w, .9, '#e6e3d9'); continue; } for (const q of [.03, .29, .54, .79]) { d.gl(w * q, y + .9, w * .17, 1.45, { c0: '#5c666c', c1: '#1c2226', m: w * .057, tr: [.72], fr: '#1b1b1d', lit: d.R() < .4 ? 'rgba(255,224,170,.55)' : null }); } }
  d.f(0, h - .5, w, .5, '#5a4a44'); d.f(0, -1.2, w, hb + 1, '#cfccc2'); d.g(.4, 0, w * .4, 2.4, '#3a3230', '#7a6e64'); for (let k = 0; k < 6; k++) d.f(.6 + k * 1.1, .2, .95, 1.1, ['#dfe6ea', '#c8d4da'][k % 2]); d.lit(.4, 0, w * .4, 2.4, 'rgba(255,244,224,.9)'); d.sh(w * .46, .9, w * .22, 1.5, '#b0392c'); d.f(w * .46, 0, w * .22, .9, '#2a2422'); d.sh(w * .72, 0, w * .12, 2.5, '#5a5c60'); d.sh(w * .86, 0, w * .12, 2.5, '#7a7c80'); d.f(.2, 2.45, w * .68, .95, '#4a2a20'); for (const q of [.03, .09, .53, .6]) d.f(w * q, 2.55, w * .05, .75, ['#e8a24a', '#c8463a'][(q * 100 | 0) % 2]); d.t('DISTRI CÁRNICOS LA 18', w * .34, 2.92, .5, '#e8402c', { wt: '900', mw: w * .3, lit: '#ff5a44' }); d.f(0, 3.4, w, .4, '#1f3a30'); d.t('DISTRI-CÁRNICOS LA 18', w * .5, 3.6, .2, '#e8ecd8', { mw: 5 }); pie(d, w); }
const pBajo2 = (c, tc, fg, t, sub) => (d, w, h) => { const hb = 5, f = 2, hf = (h - hb) / f; d.f(0, -1.2, w, h + 1.2, '#cdbfa6'); for (let j = 0; j < f; j++) { const y = hb + j * hf; d.f(w * .72, y, w * .28, hf, '#8f4f38'); d.gl(w * .08, y + .3, w * .56, 2, { c0: '#6a767c', c1: '#20282c', m: w * .14, fr: '#26262a', lit: d.R() < .4 ? 'rgba(255,224,170,.5)' : null }); d.bars(w * .06, y + .1, w * .6, .95, '#17171a', .14); d.f(0, y - .1, w, .2, '#7a6a58'); } d.f(0, -1.2, w, hb + 1.2, c); d.gl(.4, 2.9, w - .8, 1.7, { c0: '#8a949a', c1: '#2a2e32', m: 1.1, fr: c }); d.g(.4, 0, w - .8, 2.4, '#2c2a26', '#6a665c'); for (let k = 0; k < w * 2; k++) d.f(.5 + d.R() * (w - 1.4), .2 + d.R() * 1.7, .4, .35, ['#e8e8e4', '#4aa84a', '#e8c63a', '#c8463a'][k % 4]); d.lit(.4, 0, w - .8, 2.4, 'rgba(255,236,200,.8)'); d.f(w * .15, 3, w * .7, 1.1, tc); d.t(t, w * .5, 3.7, .4, fg, { wt: '900', mw: w * .62, lit: fg }); d.t(sub, w * .5, 3.25, .26, fg, { wt: '900', mw: w * .6, lit: fg }); pie(d, w); };
function pEla(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#eceae6'); d.n(0, 0, w, h, 2, ['rgba(90,90,90,.06)'], .2, .8); d.t('ELA', w * .16, h * .66, 1.05, '#8f9194', { wt: 'normal', mw: 3.4, lit: '#ffffff' }); for (let k = 0; k < 3; k++) { const x = w * (.31 + k * .235), a = w * .195; d.gl(x, .45, a, h - 1.7, { c0: '#aab4ba', c1: '#4a5054', m: a / 2, fr: '#c9ccce', lit: 'rgba(255,240,214,.9)' }); for (let q = x + .3; q < x + a - .3; q += .28) d.f(q, 1.3, .2, .75, ['#c8d4e0', '#e8e8e8', '#8a9ab0', '#d8c8b8'][(d.R() * 4) | 0]); for (let q = x; q < x + a; q += .16) d.f(q, 2.7, .1, h - 3.9, '#dcdcda'); } d.f(0, h - .12, w, .12, 'rgba(0,0,0,.18)'); d.f(0, -1.2, w, 1.35, '#c9c7c2'); pie(d, w); }
/* la casa clásica blanca de la calle 17 */
function pClasica(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#eceae2'); for (let y = .9; y < 4.6; y += .42) d.f(0, y, w, .03, 'rgba(0,0,0,.14)'); d.f(0, -1.2, w, 2, '#b48a78'); const n = 4, m = w / n; for (let k = 0; k < n; k++) { const x = m * (k + .5); d.f(x - .75, .9, 1.5, 3, '#f6f5f0'); if (k === 1) d.f(x - .6, 0, 1.2, 3.5, '#4a3226'); else d.gl(x - .55, 1.1, 1.1, 2.5, { c0: '#8a969c', c1: '#2c3438', m: .55, tr: [1.7], fr: '#f4f2ec' }); d.el(x, 3.75, .7, .3, '#f6f5f0'); d.f(x - .75, 5.1, 1.5, 3, '#f6f5f0'); d.gl(x - .5, 5.3, 1, 2.4, { c0: '#8a969c', c1: '#2c3438', m: .5, tr: [1.6], fr: '#f4f2ec', lit: d.R() < .4 ? 'rgba(255,224,170,.6)' : null }); for (let q = x - .7; q < x + .7; q += .16) d.f(q, 5.1, .08, .55, '#d8d6cc'); } d.f(0, 4.65, w, .3, '#d6d3c8'); d.f(0, h - 1.7, w, .4, '#d6d3c8'); d.f(0, h - 1.3, w, 1.3, '#7f8588'); for (let q = .1; q < w; q += .3) d.f(q, h - 1.3, .16, 1.05, '#efede6'); d.f(0, h - .25, w, .25, '#efede6'); pie(d, w); }
/* de la calle 16 a la 15, costado norte: ladrillo gris entre pilares de concreto, parasoles arriba, entrada honda con «tigo» */
function pConcreto(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#a9a69c'); const n = Math.round(w / 7.4), m = w / n, hf = (h - 1) / 8; for (let k = 0; k < n; k++) for (let j = 0; j < 8; j++) { const x = m * k + .9, y = j * hf, a = m - 1.8, abre = k === n - 3 && j < 3, loc = k >= n - 2 && j < 2; if (abre) { d.f(x - .4, y, a + .8, hf, '#2a2825'); if (!j) { d.gl(x + .8, .1, a - 1.6, 2.4, { c0: '#8fb0b8', c1: '#2c4a54', m: 1.1, fr: '#e8ecee', lit: 'rgba(220,240,255,.9)' }); d.t('tigo', x + a / 2, 2.8, .42, '#ffffff', { wt: '900', lit: '#ffffff' }); } continue; }
    if (loc) { d.gl(x, y + .25, a, hf - .6, j ? { c0: '#7fc0cc', c1: '#3f7a8c', m: 1.4, fr: '#cfd6d8', lit: 'rgba(200,236,255,.7)' } : { c0: '#4a5054', c1: '#17191b', m: 1.6, fr: '#26282a', lit: 'rgba(200,220,255,.7)' }); if (j && k === n - 1) { d.f(x + .5, y + 1, 2.6, 1.2, '#16307a'); d.t('tigo', x + 1.8, y + 1.6, .55, '#ffffff', { wt: '900', lit: '#ffffff' }); } continue; }
    if (j < 2 || (j === 2 && k % 3)) { d.f(x, y + .2, a, hf - .4, '#b9b5a8'); for (let q = y + .2; q < y + hf - .2; q += .16) d.f(x, q, a, .025, 'rgba(70,66,58,.3)'); d.n(x, y + .2, a, hf - .4, 3, ['rgba(70,66,58,.16)', 'rgba(255,255,255,.14)'], .15, .35); } else { d.f(x, y, a, 1, '#b4b0a4'); d.gl(x, y + 1, a, hf - 1.15, { c0: '#6f7f88', c1: '#222a30', m: 1.2, fr: '#7f8284', lit: d.R() < .35 ? 'rgba(255,240,206,.45)' : null }); for (let q = y + 1.7; q < y + hf - .2; q += .17) d.f(x, q, a, .08, '#c3c5c4'); } }
  for (let j = 1; j < 9; j++) d.f(0, j * hf - .12, w, .28, '#b9b6ac'); for (let k = 0; k <= n; k++) { d.f(clamp(m * k - .9, 0, w - .9), -1.2, k && k < n ? 1.8 : .9, h + 1.2, '#b1aea4'); d.f(clamp(m * k - .9, 0, w - .9), -1.2, k && k < n ? 1.8 : .9, 3.6, '#8f9196'); } sucia(d, w, h, .5); pie(d, w); }
/* el muro azul de murales y el de ladrillo de la calle 14 */
function pMurales(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#5a7096'); for (let y = 0; y < h; y += .2) d.f(0, y, w, .02, 'rgba(20,24,40,.3)'); d.n(0, 0, w, h, 4, ['rgba(20,24,40,.25)', 'rgba(200,214,240,.16)'], .1, .5); for (let x = 0; x < w; x += 4.2) d.f(x, -1.2, .28, h + 1.2, '#6a80a6');
  letras(d, w * .1, .25, 4.6, h - .6, '#4fa83a', '#1c4a1c', 'FAME'); { const x = w * .2; d.el(x, 1.3, 1.6, 1.05, '#d8d0b8'); d.poly([[x - .3, 2.1], [x - 1.9, 1.5], [x - 1.7, .7], [x - .2, 1.2]], '#4ab0d0'); d.el(x, 1.35, .5, .72, '#c89472'); d.f(x - .3, 1.45, .2, .07, '#1a1a1c'); d.f(x + .1, 1.45, .2, .07, '#1a1a1c'); d.f(x - .15, 1, .3, .08, '#8a2a2a'); } d.poly([[w * .3, 0], [w * .34, 1.7], [w * .4, 2], [w * .46, 0]], '#4a6a3a'); letras(d, w * .52, .2, 4.4, h - .7, '#3a6ad0', '#101a3a', 'SNE');
  { const x = w * .68; d.poly([[x - 2.4, 1.3], [x, 2.35], [x + 2.4, 1.3], [x, .2]], '#17171a'); d.poly([[x - 2, 1.3], [x, 2.15], [x + 2, 1.3], [x, .4]], '#d8c84a'); d.el(x, 1.7, .2, .22, '#121214'); d.poly([[x - .4, .5], [x - .15, 1.5], [x + .2, 1.5], [x + .1, .9], [x + .6, .6], [x + .5, .45]], '#121214'); d.poly([[x + .1, 1.5], [x + .6, 1.9], [x + .5, 1.2], [x + .4, 1.25], [x + .45, 1.65]], '#121214'); } { const x = w * .84; d.f(x - 3.4, -1, 6.8, h + .9, '#7fa86a'); d.el(x, .9, 2.6, 1.5, '#a83a5a'); d.el(x, 1.25, .62, .85, '#17171c'); d.el(x, 1.25, .4, .55, '#d8a888'); d.f(x - .4, 1.3, .35, .18, '#2a6a4a'); d.f(x + .05, 1.3, .35, .18, '#2a6a4a'); } d.scr(0, .1, w, h * .7, 9); d.g(0, -1.2, w, 1.9, 'rgba(16,18,16,0)', 'rgba(16,18,16,.6)'); d.f(0, h - .1, w, .1, '#7a8494'); }
function pLadrillo(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#a4472f'); for (let y = 0; y < h; y += .1) d.f(0, y, w, .018, 'rgba(235,205,185,.28)'); d.n(0, 0, w, h, 6, ['rgba(50,20,12,.25)', 'rgba(255,190,150,.12)'], .1, .4); d.f(w * .62, h - .9, w * .38, .9, '#d8a42a'); for (let x = 0; x < w; x += 6.5) d.f(x, -1.2, .4, h + 1.2, '#94402a'); letras(d, 3, .3, 5, 1.8, '#d8dcde', '#1a1a1c', 'ATC'); letras(d, 10.5, .3, 5.5, 1.8, '#c8ccd0', '#1a1a1c', 'KURS'); letras(d, 22, .3, 6, 1.8, '#b8c4cc', '#1a1a1c', 'NOVA'); { const x = w * .6; d.f(x - .9, 0, 1.8, 1.5, '#f0f0ee'); d.poly([[x - .9, 1.5], [x - .6, 2], [x - .3, 1.5]], '#f0f0ee'); d.poly([[x + .3, 1.5], [x + .6, 2], [x + .9, 1.5]], '#f0f0ee'); for (const s of [-.35, .35]) d.el(x + s, 1.05, .09, .12, '#1a1a1c'); d.f(x - .1, .75, .2, .07, '#1a1a1c'); } letras(d, w * .72, .3, 6, 1.7, '#c8d0d4', '#1a1a1c', 'GHER'); d.scr(0, .1, w, 1.8, 12); d.f(0, h - .14, w, .14, '#b9b3a6'); pie(d, w); }
/* las dos figuras del mural azul que mira a la calle 23 */
function pMuralAzul(d, w, h) { d.g(0, 0, w, h, '#3f7fae', '#2f5f8f'); for (let k = 0; k < 90; k++) d.el(d.R() * w, d.R() * h, .1 + d.R() * .5, .1 + d.R() * .3, ['rgba(140,200,226,.5)', 'rgba(30,60,110,.4)', 'rgba(230,240,246,.35)'][k % 3]); for (const [q, c, r] of [[.3, '#6a4632', 1.05], [.7, '#5c3c2c', .9]]) { const x = w * q, y = h * .62 * r; d.poly([[x - 1.2, 0], [x - .9, y - 1], [x + .9, y - 1], [x + 1.2, 0]], '#e2dccb'); d.el(x, y, .62, .82, c); d.el(x, y + .55, .95, .7, '#1d1a1a'); d.el(x, y - .02, .52, .66, c); for (const s of [-.2, .2]) d.el(x + s, y + .08, .1, .06, '#f0ece4'); d.f(x - .15, y - .35, .3, .06, '#3a1c18'); } }
/* casas de la 23 a la 25 */
function pTerraza(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#1b1b1d'); for (let k = 0; k < w * 9; k++) d.el(d.R() * w, -.6 + d.R() * 2.1, .1 + d.R() * .14, .06 + d.R() * .08, 'rgba(90,90,96,.5)'); d.g(.2, 1.6, w - .4, h - 2.1, '#141210', '#3a2a24'); for (let k = 0; k < 9; k++) d.lit(.6 + k * (w - 1.2) / 9, h - 1, .14, .14, '#ffd890'); d.lit(.2, 1.6, w - .4, 1, 'rgba(120,90,255,.35)'); d.bars(.1, 1.5, w - .2, 1, '#3a3a3e', .5); d.f(0, h - .5, w, .5, '#101012'); }
function pMosaico(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#a9b8b2'); d.n(0, 3.2, w, h - 3.2, 30, ['rgba(60,90,84,.3)', 'rgba(240,250,246,.35)'], .05, .1); d.f(0, 3, w, .22, '#6a7470'); for (const q of [.07, .54]) { d.gl(w * q, 4.1, w * .38, 1.6, { ...VID, lit: 'rgba(255,224,170,.4)' }); d.bars(w * q - .05, 4, w * .38 + .1, 1.8, '#121214', .15); } d.f(0, 6.6, w, h - 6.6, '#3a3430'); d.f(0, 6.5, w, .5, '#a4583e'); d.bars(0, 7, w, .8, '#efefea', .15); d.f(0, h - .25, w, .25, '#4a4644'); d.f(0, -1.2, w, 4.1, '#5a4a42'); d.g(.2, 0, w * .5, 2.2, '#1c1a18', '#4a4038'); d.f(.1, 2.2, w * .56, .65, '#8ac83a'); d.t('TAPICERÍA', w * .3, 2.52, .32, '#1a3a1a', { wt: '900', mw: w * .5, lit: '#c8ff8a' }); d.bars(w * .6, .9, w * .18, 1.4, '#e8e8e4', .14); d.f(w * .83, 0, w * .14, 2.2, '#1f1c1a'); pie(d, w); }
function pBodegaN(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#d8d8d2'); d.f(0, h - .7, w, .7, '#4a4440'); const n = 4, m = w / n; for (let k = 0; k < n; k++) { const x = m * k + .25; if (k) d.sh(x, 0, m - .5, 3.1, '#2a2c31'); else { d.sh(x, 2.1, m - .5, 1, '#2a2c31'); d.g(x, 0, m - .5, 2.1, '#1a1816', '#4a443c'); for (let q = x + .3; q < x + m - 1; q += .9) { d.el(q + .15, .32, .28, .3, '#0e0e10'); d.f(q, .5, .6, .4, '#8a2a22'); } } d.f(m * k, -1.2, .25, h + .6, '#e2b32a'); } d.f(w * .4, 1.4, .8, .7, '#c8322a'); d.f(w * .45, 1.4, .8, .7, '#e8c63a'); pie(d, w); }
/* cartel mural de la calle 24, sur */
function pMc(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#1c2a4e'); d.n(0, 0, w, h, 5, ['rgba(80,110,170,.3)', 'rgba(8,10,24,.4)'], .1, .6); for (let k = 0; k < 14; k++) { const x = d.R() * w, y = 1 + d.R() * (h - 1.4); d.poly([[x - .16, y], [x, y + .04], [x + .16, y], [x, y - .04]], '#dfe8ff'); d.poly([[x - .04, y], [x, y + .2], [x + .04, y], [x, y - .2]], '#dfe8ff'); } letras(d, w * .05, .1, w * .4, h * .78, '#e8b42a', '#5a5f6a', 'MIC'); { const x = w * .56; d.el(x, h * .66, .85, .78, '#8a5a3e'); d.el(x, h * .56, .5, .5, '#2a2422'); for (const s of [-.2, .2]) d.el(x + s, h * .62, .12, .08, '#6ac0f0'); d.el(x, h * .4, .3, .28, '#8a8ab0'); } letras(d, w * .68, .15, w * .29, h * .7, '#d86a9a', '#2a62b8', 'KOR'); d.f(0, h - .16, w, .16, '#4a5a34'); pie(d, w); }
const ESP = { estanco: pEstanco, distri: pDistri, naturista: pBajo2('#c8283a', '#1f5a4a', '#f0f4ee', 'CENTRO', 'NATURISTA'), finca: pBajo2('#5ac02a', '#e8f0e0', '#1a5a2a', 'DISTRI', 'FINCA'), ela: pEla, clasica: pClasica, terraza: pTerraza, mosaico: pMosaico, bodegaN: pBodegaN, palacio: pPalacio, bandas: pBandas, moderno: pModerno, kfc: pKfc, gris: pGris(''), dent: pGris('dent'), maxi: pMaxi, torre: pTorre, entrada: pEntrada, makron: pMakron, sanjose: pSanJose, verde: pVerde, laja: pLaja, flor: pFlor, rostros: pRostros, vieja: pVieja, parq: pParq, nube: pNube, azulG: pAzul, culB: pCulata('#a8593c', 1), culG: pCulata('#a9a8a2') };

/* ───────── las casas ───────── de la calle 25 (s = 6) a la 17 (s = 761); las claves, en calle.js. En el costado sur los vanos (g, u) y las
   partes de un «multi» se leen de oriente a occidente, como se ven desde la calle. */
const TABLA = [
  /* de la calle 25 a la 24 */
  [N, 34, 58.2, { esp: 'parq', n: 1, h: 4, w: '#a89c88' }],
  [N, 58.2, 67.6, { n: 4, h: 13, w: '#a9aeb2', zo: '#5a5e64', zh: 2.9, g: 'CC', sh: '#7a7e84', u: 'J', vf: '#cfd4d8' }],
  [N, 67.6, 74.3, { esp: 'mosaico', n: 3, h: 9, w: '#a9b8b2' }],
  [N, 74.3, 89, { esp: 'bodegaN', n: 1, h: 4.6, w: '#d8d8d2' }],
  [N, 89, 97, { n: 4, h: 13, w: '#e2e2dc', g: 'CC', sh: '#2a2c31', u: 'v.v' }],
  [S, 11, 32.2, { n: 2, h: 7, w: '#ece8de', zo: '#a8412c', zh: 1.3, g: 'vppvvpp', dc: '#a8412c', rj: '#a8412c', vf: '#a8412c', u: 'VVVV', teja: 2 }],
  [S, 32.2, 42.4, { n: 3, h: 10, w: '#b4dcc4', zo: '#8ab8a0', g: 'Pp', pc: '#262a44', dc: '#262a44', u: 'VV', vf: '#3a3c40' }],
  [S, 42.4, 47.6, { n: 3, h: 10.4, w: '#d9d2c0', zo: K.gc, g: 'pv', dc: K.ca, rj: K.ne, u: 'b', bal: 'rej' }],
  [S, 47.6, 53.6, { n: 3, h: 10.4, w: '#c8b49a', zo: K.go, g: 'Pp', u: 'V', fr: 1 }],
  [S, 73, 93.6, { n: 4, h: 13, w: '#a8573c', m: 'lad', tr: '#e6e2d6', fr: 1, g: 'v.pv.pc', dc: K.bl, sh: '#e2e0d8', vf: '#ecece8', u: 'V.V.V' }],
  /* de la calle 24 a la 23 */
  [N, 104, 119.2, { esp: 'terraza', n: 1, h: 4.2, w: '#1b1b1d' }],
  [N, 119, 126.3, { n: 2, h: 7.4, w: '#eceae4', zo: '#5a6676', zh: 1.1, g: 'Vpv', dc: '#c9ccd0', rj: '#c9ccd0', vf: '#f0f0ec', u: 'VV', perg: 1 }],
  [N, 126.3, 132.1, { n: 4, h: 13, w: '#e6e4dc', tr: '#76835a', fr: 1, g: 'cP', sh: '#8d9196', pc: '#7a7e84', u: 'VV', u2: 'V', rj: K.ne, vf: '#3a2a2a' }],
  [N, 132.1, 138.3, { n: 4, h: 13, w: '#d8d2c4', zo: K.gr, g: 'cp', u: 'V', fr: 1 }],
  [N, 138.3, 147, { n: 4, h: 13.6, w: '#a8573c', m: 'lad', zo: '#5a5e64', zh: 2.8, g: 'Cp', sh: '#9aa0a4', u: 'B', bal: 'bal', vf: '#e8e6de' }],
  [N, 147, 164.2, { n: 2, h: 6.4, w: '#eeece6', cen: '#5a636c', zo: '#8a9096', zh: .8, g: 'v.pv', dc: '#7a7e84', rj: '#c9ccd0', vf: '#5a2a2a', u: 'V.V' }],
  [N, 164.2, 177, { n: 1, h: 4.4, w: '#efeee8', zo: '#1c1c1f', zh: 1.4, tr: '#1c1c1f', fr: 1, g: 'vp', dc: K.ne, rj: K.ne }],
  [N, 177, 188.7, { n: 4, h: 13, w: '#cfd1d3', zo: '#c3c5c8', zh: 2.9, g: '.vpp', dc: '#e8e8e6', rj: K.ne, vf: '#f4f4f2', u: 'V.V' }],
  [S, 105, 111.3, { n: 4, h: 13, w: '#e2ddcf', zo: K.gc, g: 'cp', u: 'V', fr: 1 }],
  [S, 111.3, 122, { n: 3, h: 10.4, w: '#dcdad2', zo: '#d8a02c', zh: 3, tr: '#d8a02c', fr: 1, g: 'rpP', dc: '#1c1c1f', rj: '#1c1c1f', pc: '#5a5c60', u: 'V.V', vf: '#3a3c40' }],
  [S, 122, 126.1, { n: 1, h: 4, w: '#7d8596', g: '.pp', dc: '#a9adb4', graf: .4, teja: 1 }],
  [S, 126.1, 131.1, { n: 2, h: 6.6, w: '#d9d4ba', zo: '#6ab83a', zh: 1, g: 'pv', dc: '#3a2436', rj: '#3a2436', u: 'b', bal: 'rej', w2: '#6ab83a', vf: '#1f3a1c' }],
  [S, 155, 164.8, { n: 1, h: 4, w: '#ecebe6', zo: '#8a3440', zh: 1.4, g: 'vpv', dc: '#8a3440', rj: '#f0f0ee', graf: .3 }],
  [S, 164.8, 177.4, { n: 3, h: 10, w: '#e4d3a0', zo: '#a8573a', zh: .6, tr: '#a8573a', fr: 1, g: 'pvpP', pc: '#1f1a1a', dc: '#2a2424', rj: K.ne, u: 'bvv', bal: 'rej', vf: '#2a2020' }],
  [S, 177.4, 188, { n: 1, h: 3.8, w: '#d2cdbf', zo: K.gr, g: 'pv', dc: K.ne, rj: K.ne, teja: 1 }],
  /* de la calle 23 a la 22 */
  [N, 197, 206.3, { esp: 'culB', n: 4, h: 13, w: '#a8593c' }],
  [N, 206.3, 211.8, { n: 1, h: 4, w: K.gc, g: 'r', rj: '#17171a', av: { t: 'SE ARRIENDA', sub: 'Local · doble altura', bg: '#c8241c', fg: '#ffffff' } }],
  [N, 211.8, 218.8, { n: 1, h: 4.4, w: '#b4523a', m: 'lad', zo: '#8f3a28', zh: .7, tr: '#7a3324', g: 'vpv', dc: K.ne, rj: K.ne, vf: '#3a3c40' }],
  [N, 218.8, 226.8, { n: 1, h: 4.6, w: '#dedfda', zo: '#3b4148', zh: 1.4, g: 'v.p', dc: '#3b4148', rj: '#3a2a2a', vf: '#5a2a2a' }],
  [N, 226.8, 239.9, { n: 5, h: 13, w: '#b0603f', m: 'lad', fr: 1, tr: '#aaa59a', zo: '#8a8c88', zh: 2.7, g: 'cPc', sh: '#8d8f92', u: 'V.V', vf: '#d8dade' }],
  [N, 239.9, 245.6, { n: 4, h: 13, w: '#ddd6c6', g: 'Pp', u: 'V', fr: 1 }],
  [N, 245.6, 251.1, { n: 3, h: 10, w: '#a9a8a2', zo: K.go, g: 'cp', u: 'vv' }],
  [N, 251.1, 260.2, { esp: 'flor', n: 2, h: 6.6, w: '#7fd4bf' }],
  [N, 260.2, 269.3, { esp: 'laja', n: 5, h: 15, w: '#a9a9a3' }],
  [N, 269.3, 281, { esp: 'rostros', n: 2, h: 6.8, w: '#6fc4c8' }],
  [S, 206, 214, { esp: 'culB', n: 4, h: 13, w: '#a8593c' }],
  [S, 214, 221.6, { n: 1, h: 4.6, w: '#d2b1a2', zo: '#6f4032', zh: 1.2, g: 'ppvv', dc: K.ne, rj: K.ne, vf: '#26262a', tr: '#5a4a44', fr: 1 }],
  [S, 221.6, 225.2, { n: 1, h: 4.5, w: '#8f918f', g: 'vp', dc: '#5a5d62', rj: '#b9bcc0', aw: '#a84a48', graf: .5 }],
  [S, 225.2, 229.3, { n: 1, h: 4.2, w: '#cfcabb', zo: K.gc, g: 'pp', dc: '#1f1d22', rj: K.ne }],
  [S, 229.3, 232.8, { n: 2, h: 6, w: '#dcd2bc', g: 'vp', u: 'v', rj: K.ne }],
  [S, 232.8, 236.8, { n: 2, h: 6, w: '#b9a4a0', zo: '#7a5a50', g: 'pv', u: 'v', rj: K.bl }],
  [S, 236.8, 244.8, { n: 1, h: 4.2, w: K.bl, zo: K.gr, g: 'vpP', dc: K.ca, rj: K.ne, teja: 1 }],
  [S, 244.8, 252.8, { n: 1, h: 4, w: '#d9c9a8', zo: '#8a5a44', g: 'vpv', dc: K.ca, rj: K.ne, teja: 1 }],
  [S, 252.8, 262, { n: 1, h: 4.4, w: '#d9b24a', zo: '#d8cfc0', zm: 'pie', zh: 1.2, g: 'vpv', dc: '#8a9a6a', rj: K.ne, vf: '#26262a', teja: 2 }],
  [S, 262, 267, { n: 1, h: 4.3, w: '#e2dfd2', zo: '#c4603a', zh: .8, g: 'ap', dc: '#5a4a5a', aw: '#7a4a2e', graf: .3 }],
  [S, 267, 273, { n: 1, h: 4, w: '#c9c6ba', zo: K.gr, g: 'pv', dc: K.ne, rj: K.ne, teja: 1 }],
  [S, 273, 282.5, { n: 1, h: 4.1, w: '#eceae2', zo: '#1f4a9a', zh: 1.1, tr: '#1f4a9a', g: 'vpv', dc: '#1f4a9a', rj: K.bl, teja: 2 }],
  /* de la calle 22 a la 21 */
  [N, 293, 307, { esp: 'culG', n: 3, h: 11.5, w: '#d8d6cc' }],
  [N, 320, 326.2, { n: 4, h: 14, w: '#e2e0d8', zo: '#6a4034', zh: 1.1, g: 'ppv', dc: '#3a2620', rj: '#5a3a30', u: 'V', vf: '#3a3c40' }],
  [N, 326.2, 333.2, { n: 5, h: 16, w: '#dfddd6', zo: '#4c5560', zh: 3, g: 'Cp', sh: '#5a6672', dc: '#2a2c30', u: 'VV', vf: '#3a3c40' }],
  [N, 333.2, 344.9, { n: 5, h: 16, w: '#d8d8d4', zo: '#59626c', zh: 3, g: 'aPc', sh: '#8d959c', pc: '#3a3e44', u: 'VVV', vf: '#33363a' }],
  [N, 344.9, 358.2, { n: 3, h: 10.4, w: '#e8e2d2', zo: K.gc, g: 'apPa', dc: '#5a2a26', pc: '#5a2a26', u: 'vvBv', bal: 'bal', vf: '#7a3a30' }],
  [N, 358.2, 366.9, { n: 3, h: 11, w: '#c6c8ca', zo: '#7a7e84', zh: 2.9, g: 'V.', u: 'J', vf: '#9aa0a4', av: { t: 'UNIMINUTO', bg: '#3a4654', fg: '#e8c63a', alto: 1 } }],
  [S, 298, 319.3, { esp: 'nube', n: 1, h: 3.3, w: '#5a5a55' }],
  [S, 319.3, 325.9, { esp: 'culG', n: 1, h: 3.6, w: '#a9a49a' }],
  [S, 325.9, 339.3, { esp: 'culB', n: 3, h: 8.4, w: '#a8593c' }],
  [S, 339.3, 366.6, { esp: 'verde', n: 6, h: 20.5, w: '#dcdacb' }],
  /* de la calle 21 a la 20 */
  [N, 394, 409.7, { esp: 'sanjose', n: 6, h: 19, w: '#d4d6da' }],
  [N, 409.7, 415.4, { n: 4, h: 13, w: '#b9a68c', zo: K.go, zh: 2.9, g: 'ca', u: 'V', fr: 1, tr: '#8a7a64' }],
  [N, 415.4, 421, { n: 3, h: 10, w: '#d9d2c4', zo: K.gr, g: 'cp', u: 'V' }],
  [S, 403.8, 410.2, { esp: 'makron', n: 4, h: 14.2, w: '#c4553c' }],
  [S, 410.2, 419.9, { n: 1, h: 4.6, w: '#1b1b1e', g: 'cPc', sh: '#2c2d31', pc: '#0f0f11' }],
  [S, 419.9, 428.7, { n: 1, h: 4.4, w: '#d0c9b8', zo: '#8a4a34', zh: .6, g: 'cac', aw: '#8a4a34' }],
  [S, 428.7, 450.2, { esp: 'maxi', n: 4, h: 13.6, w: '#c7bfac' }],
  [S, 450.2, 458, { esp: 'entrada', n: 1, h: 4.4, w: '#b9b09c' }],
  [S, 458, 463.7, { esp: 'torre', n: 4, h: 52, w: '#cbc2ae' }],
  [S, 463.7, 470, { n: 1, h: 4.4, w: '#c7bfac', zo: '#8a4a34', zh: .4, g: 'a' }],
  /* de la calle 20 a la 19 */
  [S, 481, 498.6, { esp: 'gris', n: 4, h: 20, w: '#8f929c' }],
  [S, 498.6, 513.3, { esp: 'dent', n: 4, h: 20, w: '#8f929c' }],
  [S, 525, 545.7, { n: 1, h: 4.6, w: '#3f6484', zo: '#8a9298', zh: 1, g: 'V.V.P', pc: '#2f4a64', vf: '#d8dcdf' }],
  [S, 545.7, 563, { esp: 'kfc', n: 2, h: 8.6, w: '#77787a' }],
  /* de la calle 19 a la 18 */
  [N, 585, 617, { esp: 'palacio', n: 4, h: 23, w: '#cfc3a4', cua: 1 }],
  [N, 630, 657, { esp: 'bandas', n: 4, h: 13.4, w: '#c4b99c' }],
  [S, 576, 610.9, { esp: 'moderno', n: 3, h: 12, w: '#c3c4c4' }],
  [S, 610.9, 617.5, { n: 3, h: 10, w: '#cfcdc6', zo: K.go, g: 'cp', u: 'v' }],
  [S, 617.5, 635, { esp: 'parq', n: 1, h: 3, w: '#a89c88' }],
  [S, 635, 642, { esp: 'vieja', n: 2, h: 8, w: '#c9c8c2' }],
  [S, 642, 659.2, { n: 3, h: 11, w: '#d8d0bc', zo: K.gc, tr: '#8a8272', fr: 1, g: 'cacac', sh: '#8d8f92', u: 'VvV', aw: '#3a4a7a' }],
  /* de la calle 18 a la 17 (el costado sur lo ocupa la Torre Central, energia.js) */
  [N, 669, 692, { esp: 'estanco', n: 2, h: 7.6, w: '#8f5a42' }],
  [N, 692, 710.1, { esp: 'distri', n: 4, h: 13.5, w: '#e6e3d9' }],
  [N, 710.1, 717.6, { n: 3, h: 11, w: '#d4cbb6', zo: K.go, zh: 2.9, g: 'cp', u: 'V', fr: 1, tr: '#8a7a64' }],
  [N, 717.6, 727.6, { esp: 'naturista', n: 4, h: 12.4, w: '#cdbfa6' }],
  [N, 727.6, 732.1, { esp: 'finca', n: 4, h: 12.4, w: '#cdbfa6' }],
  [N, 732.1, 752, { esp: 'ela', n: 1, h: 6.4, w: '#eceae6' }],
  [S, 667, 682.4, { n: 2, h: 8.5, w: '#dcd8cc', zo: K.gc, zh: 1, g: 'cacp', sh: '#8d8f92', u: 'VvV' }],
  [S, 734, 747, { esp: 'clasica', n: 2, h: 9.4, w: '#eceae2' }],
];

/* ───────── palmas y árboles: [s, desvío, alto, ancho de copa (0: palma)] ───────── */
const ARB = [[588.5, 5, 13, 0], [601, 5, 14, 0], [614, 5, 12.5, 0], [621.5, 7.6, 9, 0], [566, -7.6, 6, 0], [806, -7.2, 17, 0], [817, -7.2, 18, 0], [828, -7.2, 17, 0], [839, -7.2, 16, 0]];
const cerca = (s, m) => CRUCES.some(c => Math.abs(c - s) < m);
function prep(X) {
  const { pt, st } = X; if (!W.cellPT) return;
  for (const [s, o, h, w] of ARB) { const p = pt(s, o), x = Math.round(p[0] * 2) / 2, y = Math.round(p[1] * 2) / 2, ci = Math.min(W.ly - 1, (y / CELL) | 0) * W.lx + Math.min(W.lx - 1, (x / CELL) | 0);
    (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); (W.forceTree = W.forceTree || new Map()).set(Math.round(x * 2) + '_' + Math.round(y * 2), w ? { sp: 0, h, w } : { sp: 2, h, esp: 'plumosa' }); }
  /* las farolas del juego se cambian por las de aquí, y la calzada del carril del Megabús que trae el mapa queda bajo la nuestra */
  const pon = (P, k, f) => { const pv = P[k]; P[k] = (x, y) => (pv && pv(x, y)) || f(x, y); };
  for (const P of X.vias) { pon(P, 'sinFarola', X.dentro); pon(P, 'sinCalzada', (x, y) => { const q = st(x, y); return q[0] > S0 + 1 && q[0] < FIN - 1 && Math.abs(q[1]) < HW + 1.5; }); }
  /* entre las calles 17 y 14 la calzada, los andenes, las farolas y los postes también son los de aquí */
  const este = (x, y) => { if (x < 3085 || x > 3360 || y < 3215 || y > 3275) return false; const q = st(x, y); return q[0] > S1 - 1 && q[0] < FIN && q[1] < HW + ANE + 1.2 && q[1] > OE - ANE - 1.2; }, ya = new Set();
  W.roads.forEach(r => { if (r.cls > 6 || !r.P || ya.has(r.P)) return; const Q = r.P; let t = false; for (let k = r.a; k < r.b && !t; k++) for (let j = 0; j <= 6 && !t; j++) t = este(lerp(Q[k * 2], Q[k * 2 + 2], j / 6), lerp(Q[k * 2 + 1], Q[k * 2 + 3], j / 6)); if (!t) return; ya.add(Q);
    pon(Q, 'sinAnden', este); pon(Q, 'sinPoste', este); pon(Q, 'sinFarola', este); const pv = Q.sinAndenSeg; Q.sinAndenSeg = (a, b, c, d) => (pv && pv(a, b, c, d)) || este(a, b) || este(c, d) || este((a + c) / 2, (b + d) / 2); });
  if (W.junc) for (const J of W.junc) if (este(J.x, J.y)) J.sinAnden = true;
  /* el edificio de concreto (en el mapa son tres cuerpos) y las bodegas del lote del muro azul */
  X.C.concreto = []; for (let b = 0; b < W.nb; b++) { if (W.bHide[b] || Math.abs(W.bCx[b] - 3260) > 110 || Math.abs(W.bCy[b] - 3260) > 45) continue; const q = st(W.bCx[b], W.bCy[b]); if (q[1] < 8 || q[1] > 45) continue;
    const c = q[0] > 858 && q[0] < 935 && W.bH[b] > 18 ? [172, 169, 158] : q[0] > 950 && q[0] < 1032 && q[1] < 22 && W.bH[b] < 8 ? [150, 128, 108] : null; if (!c) continue; W.bAttr[b] |= 16; c.forEach((v, k) => { W.bRGB[b * 3 + k] = v; }); W.bPlain.set(b, -1); W.bKind[b] = 0; W.bRect[b] = 0; if (W.bH[b] > 18) X.C.concreto.push(b); else if (W.bH[b] > 4) { W.bZ1[b] -= W.bH[b] - 4; W.bH[b] = 4; } }
}

/* ───────── los buses del Megabús: verdes, con su franja de ventanas oscuras; u hacia delante ───────── */
export function bus(B, art) {
  const F = PROPIO, v = [.16, .5, .2], v2 = [.12, .4, .16], vd = [.07, .1, .12], ne = [.05, .05, .055], na = [.93, .42, .1], am = [.95, .78, .16];
  const cuerpo = (a, b) => { caja(B, F, a, b, -1.25, 1.25, .38, 2.95, v); caja(B, F, a + .25, b - .25, -1.05, 1.05, 2.95, 3.12, v2); for (const s of [-1, 1]) { caja(B, F, a + .35, b - .45, s * 1.25 - .015, s * 1.25 + .015, 1.42, 2.45, vd); for (let u = a + 1.7; u < b - .8; u += 1.42) caja(B, F, u, u + .09, s * 1.27 - .015, s * 1.27 + .015, 1.42, 2.45, v); caja(B, F, (a + b) / 2 - .32, (a + b) / 2 + .02, s * 1.26 - .015, s * 1.26 + .015, .75, 1.09, na); caja(B, F, (a + b) / 2 - .06, (a + b) / 2 + .28, s * 1.26 - .015, s * 1.26 + .015, .95, 1.29, am); } };
  const rueda = u => { for (const s of [-1.27, .95]) disco(B, F, u, s, s + .32, .48, .48, ne, 10); };
  if (art) { cuerpo(-9, -.55); cuerpo(.55, 9); caja(B, F, -.55, .55, -1.1, 1.1, .5, 2.85, [.13, .13, .14]); for (let u = -.45; u < .5; u += .2) caja(B, F, u, u + .08, -1.16, 1.16, .45, 2.9, [.2, .2, .21]); for (const u of [-6.2, 2.4, 6.6]) rueda(u); } else { cuerpo(-5.4, 5.4); for (const u of [-3, 3.1]) rueda(u); }
  const e = art ? 9 : 5.4; caja(B, F, e, e + .05, -1.1, 1.1, 1.25, 2.75, vd); caja(B, F, e, e + .06, -.8, .8, 2.5, 2.78, [.95, .6, .12]); for (const s of [-1.05, .75]) { caja(B, F, e, e + .06, s, s + .3, .68, .88, [.96, .94, .82]); caja(B, F, -e - .06, -e, s, s + .3, 1.05, 1.5, [.75, .08, .06]); } caja(B, F, -e - .05, -e, -.95, .95, 1.75, 2.6, vd);
}

/* ───────── lo pintado: SOLO BUS y las flechas ───────── */
const texBus = () => tex(512, 256, c => { let q = 7; const R = () => (q = (q * 16807) % 2147483647) / 2147483647; c.clearRect(0, 0, 512, 256); c.fillStyle = 'rgba(240,239,230,.95)'; c.font = '900 118px Arial, Helvetica, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; 
  /* dos renglones que lee quien circula: SOLO primero, BUS después (u crece hacia delante) */
  for (const [t, x] of [['SOLO', 130], ['BUS', 380]]) { c.save(); c.translate(x, 128); c.rotate(Math.PI / 2); c.scale(-.72, 1.7); c.fillText(t, 0, 4); c.restore(); }
  c.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 2600; k++) { c.fillStyle = 'rgba(0,0,0,' + (.2 + R() * .5).toFixed(2) + ')'; const s = 1 + R() * 4; c.fillRect(R() * 512, R() * 256, s * 1.7, s * .7); } c.globalCompositeOperation = 'source-over'; });

function calcos(X) {
  const { at, pt, calco, BK, CC } = X;
  BK.i.splice(0, (CC.length - 1) * 2 * 6);   /* el nombre de la carrera no va pintado en esta calzada: el que se ve en las fotos lo pone el visor */
  for (const c of CC.slice(0, -1)) for (const [d, o] of c < 50 ? [[26, -1.75]] : [[20, 1.75], [58, 1.75], [26, -1.75]]) { const s = c + d, q = at(s), p = pt(s, o); calco(p[0], p[1], -q[2], -q[3], 3.6, 1.2, CAL.flecha); }
}
/* el tráfico del carril mixto: en fila, sin nadie parqueado */
function carros(X, cars, TAXI) {
  const COL = [0xd6d6d1, 0xb4b7bc, 0x8d9096, 0x2a2c30, 0x1a1a1c, 0xa8322a, 0x2f4f8a, 0xd8d2c0];
  for (let s = 18, k = 0; s < S1 - 14; k++) { const r = hash2(k * 1.7, 3.3); if (!cerca(s, 7)) cars.push(s, -1.72 + (hash2(k, 8) - .5) * .2, 0, hash2(k, 5.1) < .4 ? TAXI : COL[(hash2(k, 2.2) * COL.length) | 0], .94 + r * .1); s += r < .45 ? 6.4 : 12 + r * 26; }
  for (let s = 13, k = 0; s < 92; s += 5.7, k++) if (hash2(k, 6.1) < .7) cars.push(s, HW - 1.05, 0, COL[(hash2(k, 9.2) * COL.length) | 0], 1);          /* parqueados al norte, de la 25 a la 24 */
  for (const [s, o, a] of [[11, 10.5, 1.2], [15, 11.5, 1.2], [27, 12.5, -1.1], [30.3, 12, -1.1], [33.6, 12.5, -1.1]]) cars.push(s, o, a, COL[(s | 0) % COL.length], 1);   /* parqueadero «La 25» */
  for (const [s, o, t] of [[776, -1.6, 0], [790, -4.5, 1], [812, -1.5, 0], [835, -1.6, 1], [838, -4.6, 0], [868, -4.5, 0], [880, -1.5, 1], [911, -1.6, 0], [927, -4.6, 1], [962, -1.5, 0], [986, -4.5, 0], [1006, -1.6, 1]]) cars.push(s, o, 0, t ? TAXI : COL[(s | 0) % COL.length], 1);
}

/* ───────── de la calle 17 a la 14: calzada de carril de bus y dos mixtos, andenes y los frentes que faltaban ───────── */
function oriente(X, H) {
  const { C, pt, p3, BP, marcoEje, ZA, ZC } = X, { muro, cuelga, tira, farola, BL, BC, bla, zC } = H, G = [.86, .86, .84], cr = CRUCES.slice(8), rol = (o, sd) => (sd > 0 ? HW : OE) + sd * o;
  /* 1. calzada de losas y rayas */
  for (let s = S1; s < FIN - .05; s += 1.75) { const b = Math.min(FIN, s + 1.75); for (let j = 0; j < 3; j++) { const o = lerp(OE, HW, j / 3), q = lerp(OE, HW, (j + 1) / 3), k = .84 + hash2(Math.floor(s / 3.5) * 1.7, j) * .16; BC.quad(p3(s, o, ZC), p3(b, o, ZC), p3(b, q, ZC), p3(s, q, ZC), [j * .8, s / 3.5, j * .8, b / 3.5, j * .8 + .8, b / 3.5, j * .8 + .8, s / 3.5], [k, k, k * .99]); } }
  for (let i = 0; i < 3; i++) { const a = cr[i] + 5.4, b = cr[i + 1] - 8.6; for (let s = a; s < b - 3; s += 8) tira(s, s + 3, -3.06, -2.94, zC, bla); tira(b - 6, b, -3.06, -2.94, zC, bla); tira(a, b, OE + .25, OE + .36, zC, bla); }
  for (const c of cr) for (const a of [c - 7, c + 4.1]) { if (a < S1 || a + 2.8 > FIN) continue; for (let o = OE + .3; o < HW - .4; o += .92) tira(a, a + 2.8, o, o + .48, zC, bla); }
  /* 2. andenes con su sardinel, cortados en las bocacalles; al norte, delante de la estación Victoria, solo el sardinel */
  const ub = [.006, .506, .494, .506, .494, .994, .006, .994];
  for (const sd of [1, -1]) for (let i = 0; i < 3; i++) { const a = cr[i] + 3.6, b = Math.min(FIN, cr[i + 1] - 3.6), n = Math.ceil((b - a) / 1.2); for (let k = 0; k < n; k++) { const s = lerp(a, b, k / n), t = lerp(a, b, (k + 1) / n), p = (x, o, z) => p3(x, rol(o, sd), z), pon = (q, w, c) => (sd > 0 ? BP.quad(q[0], q[1], q[2], q[3], w, c) : BP.quad(q[1], q[0], q[3], q[2], w, c));
      pon([p(s, 0, ZC), p(t, 0, ZC), p(t, 0, ZA), p(s, 0, ZA)], ub, G); pon([p(s, 0, ZA), p(t, 0, ZA), p(t, .16, ZA), p(s, .16, ZA)], ub, [.7, .7, .68]); const est = sd > 0 && s > 780 && s < 830; if (est) continue;
      for (let o = .16; o < ANE - .01; o += 1.02) pon([p(s, o, ZA), p(t, o, ZA), p(t, o + 1.02, ZA), p(s, o + 1.02, ZA)], ub, k % 9 === 0 ? [.98, .8, .74] : [.9, .88, .86]); pon([p(s, ANE, ZA), p(t, ANE, ZA), p(t, ANE, 0), p(s, ANE, 0)], ub, G); } }
  /* 3. farolas a los dos lados */
  for (const s of [842, 862, 890, 918, 958, 985, 1012]) farola(s, 1, HW); for (const s of [774, 803, 832, 874, 904, 932, 970, 998, 1022]) farola(s, -1, -OE);
  /* 4. el edificio de concreto: una sola fachada pintada y, de bulto, pilares, losas y parasoles */
  { let s0 = 1e9, s1 = -1e9, o = 1e9; for (const b of C.concreto) for (let k = 0; k < W.bN[b]; k++) { const q = X.st(W.V[(W.bOff[b] + k) * 2], W.V[(W.bOff[b] + k) * 2 + 1]); s0 = Math.min(s0, q[0]); s1 = Math.max(s1, q[0]); o = Math.min(o, q[1]); }
    if (s1 > s0) { const F0 = marcoEje(s0, o - .1), e = pt(s1, o - .1), w = Math.hypot(e[0] - F0.a[0], e[1] - F0.a[1]), F = { a: F0.a, tx: (e[0] - F0.a[0]) / w, ty: (e[1] - F0.a[1]) / w }; F.nx = F.ty; F.ny = -F.tx; let zb = 1e9; for (let u = 0; u <= w; u += 5) { const p = enF(F, u, .5, 0); zb = Math.min(zb, gt(p[0], p[1])); } const zt = Math.max(...C.concreto.map(b => W.bZ1[b])), h = zt - zb, n = Math.round(w / 7.4), m = w / n, hf = (h - 1) / 8, c = [.68, .67, .62];
      cuelga(N, { p0: enF(F, 0, .05, 0), p1: enF(F, w, .05, 0), z0: zb, z1: zt, w, h, below: 1.1, paint: pConcreto });
      for (let k = 0; k <= n; k++) { const a = clamp(m * k - .8, 0, w - .9), b = Math.min(w, m * k + .8); caja(BL, F, a, b, .06, .75, zb - 1, zt + .1, c); caja(BL, F, a - .02, b + .02, .06, .8, zb - 1, zb + 3.6, [.53, .54, .57]); }
      for (let j = 3; j <= 8; j++) { caja(BL, F, 0, w, .06, .55, zb + j * hf - .14, zb + j * hf + .16, c); if (j < 8) for (let k = 0; k < n; k++) for (let q = 0; q < 3; q++) caja(BL, F, m * k + .85, m * (k + 1) - .85, .35, .62, zb + j * hf + 1.5 + q * .42, zb + j * hf + 1.56 + q * .42, [.76, .77, .77]); } } }
  /* 5. calle 15 a la 14: muro azul de murales al norte; al sur, franja de prado y muro de ladrillo con su portón, la caseta y la antena */
  /* el lote sin construir de la calle 24 a la 23: vacío en la foto aérea; el muro se ve en ella, su altura y su color son supuestos */
  muro(S, 131.4, 154.7, 2.4, muroGraf('#a89c8c', 'rgba(70,56,44,.3)', []), .2, [.6, .55, .48]);
  muro(S, 54, 72.5, 3, pMc, .25, [.12, .17, .32]);
  muro(N, 951, 1027, 2.6, pMurales, .25, [.35, .44, .6], HW + ANE + .35);
  { const o = 13.2; muro(S, 953, 1013, 3, pLadrillo, .25, [.62, .27, .18], o); const F = marcoEje(1013.4, -o), z = gt(F.a[0], F.a[1]) + .3; caja(BL, F, 0, 3.4, -2.6, .2, z - .6, z + 2.7, [.6, .27, .18]); caja(BL, F, -.3, 3.7, -2.9, .7, z + 2.7, z + 2.9, [.72, .7, .65]); caja(BL, F, .4, 1.3, .2, .24, z, z + 2, [.86, .85, .8]); caja(BL, F, 1.7, 3.1, .2, .24, z + 1, z + 2, [.12, .13, .15]); for (let u = 3.6; u < 10; u += .28) caja(BL, F, u, u + .2, -.03, .03, z - .3, z + 2.4, [.64, .63, .58]); caja(BL, F, 3.6, 10, -.05, 0, z + 2.3, z + 2.4, [.5, .5, .47]);
    const q = pt(1003, -19); tubo(BL, q[0], q[1], gt(q[0], q[1]) - .5, gt(q[0], q[1]) + 25, .55, .4, [.62, .64, .66], 10); for (const a of [0, 2.1, 4.2]) barra(BL, [q[0] + Math.cos(a) * .7, q[1] + Math.sin(a) * .7, gt(q[0], q[1]) + 22.4], [q[0] + Math.cos(a) * .7, q[1] + Math.sin(a) * .7, gt(q[0], q[1]) + 24.8], .13, [.85, .86, .87]); }
}

/* ───────── piezas ───────── */
function piezas(X) {
  const { C, CC, L, at, pt, p3, QN, QS, BC, BL, Fd, grp, marcoEje, BOCA, ZA, ZC } = X, zC = ZC + .03, zA = ZA + .012;
  const BT = new Buf(), BS = new Buf(), BF = new Buf(), ama = [.93, .72, .1], bla = [.92, .92, .9], ne = [.07, .07, .08], caf = [.2, .13, .1], azu = [.16, .4, .74];
  const tira = (s0, s1, o0, o1, z, col, B) => { const n = Math.max(1, Math.ceil((s1 - s0) / 2.2)); for (let k = 0; k < n; k++) { const a = lerp(s0, s1, k / n), b = lerp(s0, s1, (k + 1) / n); (B || BT).quad(p3(a, o0, z), p3(b, o0, z), p3(b, o1, z), p3(a, o1, z), null, col); } };
  const lote = (sd, s) => L.find(l => l.sd === sd && l.s0 < s && l.s1 > s && l.sp), cuelga = (sd, q) => (sd > 0 ? QN : QS).push(Object.assign({ below: 0, k: 1 }, q));
  /* un volumen que sale del muro F, de u0 a u1 y de z0 a z1, con su cara pintada si se da */
  const vuelo = (sd, F, u0, u1, z0, z1, sal, col, paint) => { caja(BL, F, u0, u1, .02, sal, z0, z1, col); if (paint) cuelga(sd, { p0: enF(F, u0, sal + .03, 0), p1: enF(F, u1, sal + .03, 0), z0, z1, paint, w: u1 - u0, h: z1 - z0 }); };
  const muro = (sd, s0, s1, h, paint, fondo, col, of) => { const sm = (s0 + s1) / 2, o = of || Fd(sd, sm) + .02, pm = pt(sm, sd * o), zb = gt(pm[0], pm[1]) + ZA - .02, a = pt(sd > 0 ? s0 : s1, sd * o), b = pt(sd > 0 ? s1 : s0, sd * o), F = marcoEje(s0, sd * o);
    cuelga(sd, { p0: [a[0], a[1], 0], p1: [b[0], b[1], 0], z0: zb, z1: zb + h, paint, below: 1.1, w: s1 - s0, h }); caja(BL, F, 0, s1 - s0, sd > 0 ? .03 : -fondo - .03, sd > 0 ? fondo + .03 : -.03, zb - 1.1, zb + h, col); return { F, zb }; };

  /* 1. el carril: línea blanca corrida, topes negros y amarillos, SOLO BUS; en las esquinas se interrumpe. Sigue hasta la calle 14 */
  for (let k = 1; k < CRUCES.length - 1; k++) { const a = CRUCES[k] + 5.4, b = CRUCES[k + 1] - 8.6; tira(a, b, .02, .16, zC, bla); for (let s = a + 1; s < b; s += 2.1) { const F = marcoEje(s, -.16), z = gt(F.a[0], F.a[1]) + ZC; caja(BL, F, -.28, .28, -.09, .09, z - .02, z + .09, ama); caja(BL, F, -.42, -.28, -.09, .09, z - .02, z + .08, ne); caja(BL, F, .28, .42, -.09, .09, z - .02, z + .08, ne); }
    for (const s of [CRUCES[k] + 12, (a + b) / 2 + 4]) { const m = 3.4, t = (s0, s1, u0, u1) => BS.quad(p3(s0, .75, zC + .01), p3(s1, .75, zC + .01), p3(s1, 2.75, zC + .01), p3(s0, 2.75, zC + .01), [u0, 1, u1, 1, u1, 0, u0, 0]); for (let j = 0; j < 4; j++) t(s - m + j * m / 2, s - m + (j + 1) * m / 2, j / 4, (j + 1) / 4); } }
  for (let s = 12; s < 92; s += 8) tira(s, s + 3, -.06, .06, zC, bla);   /* de la calle 25 a la 24, raya a trazos */

  /* 2. cebras: franjas blancas y azules, una al lado de otra para que ninguna se hunda en la otra, en las calles 20, 19 y 18; blancas en las demás. Se circula hacia el oriente: van antes y después del cruce */
  CC.forEach((c, i) => { const az = i >= 5 && i <= 7; for (const a of [c - BOCA - 3.4, c + BOCA + .5]) { if (a < S0 + .5 || a + 2.8 > S1) continue; for (let o = -HW + .3; o < HW - .4; o += .92) { tira(a, a + 2.8, o, o + .48, zC, bla); if (az) tira(a, a + 2.8, o + .48, Math.min(o + .92, HW - .12), zC, azu); } } tira(c - BOCA - 4.4, c - BOCA - 4, -HW + .1, 0, zC, bla); });
  /* 3. el cruce con la calle 19, pavimentado de paramento a paramento, y sus cebras sobre la 19 */
  { const c = CC[6], g = [.9, .9, .89]; for (const sd of [1, -1]) { const e = sd > 0 ? 7.2 : 7.6; for (let o = HW; o < e - .01; o += 1) { const ob = Math.min(e, o + 1), a = p3(c - BOCA, sd * o, ZC), b = p3(c + BOCA, sd * o, ZC), d = p3(c + BOCA, sd * ob, ZC), f = p3(c - BOCA, sd * ob, ZC); BC.quad(a, b, d, f, [0, o / 3.5, 1.7, o / 3.5, 1.7, ob / 3.5, 0, ob / 3.5], g); }
      for (let s = c - BOCA + .25; s < c + BOCA - .3; s += .92) for (const [q0, q1, col] of [[0, .48, bla], [.48, .92, azu]]) tira(s + q0, Math.min(s + q1, c + BOCA), sd > 0 ? HW + .8 : -HW - 3.4, sd > 0 ? HW + 3.4 : -HW - .8, zC, col); } }
  /* 4. la calle 19B sale hacia el sur entre el edificio gris y el local azul: la calzada cruza el andén */
  { const g = [.84, .84, .83]; for (let o = HW - .02; o < 13; o += 1) { const a = p3(C19B - 2.7, -o, ZA + .02), b = p3(C19B + 2.7, -o, ZA + .02), d = p3(C19B + 2.7, -o - 1, ZA + .02), f = p3(C19B - 2.7, -o - 1, ZA + .02); BC.quad(f, d, b, a, [0, o / 3.5 + .3, 1.35, o / 3.5 + .3, 1.35, o / 3.5, 0, o / 3.5], g); } }

  /* 5. farolas café de brazo doble en curva, en el andén del norte (en el del sur, de la calle 21 al oriente) */
  const LUZ = []; for (let i = 0; i < CC.length - 1; i++) { const a = CC[i] + 13, b = CC[i + 1] - 9; for (let s = a, k = 0; s < b; s += 27, k++) { const sd = i >= 4 && k % 2 ? -1 : 1; if (sd < 0 && Math.abs(s - C19B) < 5) continue; if (sd > 0 && s > 428 && s < 464) continue; farola(s, sd, HW); } }
  function farola(s, sd, hw) { const F = marcoEje(s, sd * (hw + .5)), G = sd > 0 ? { a: F.a, tx: F.tx, ty: F.ty, nx: -F.nx, ny: -F.ny } : F, z = gt(F.a[0], F.a[1]) + ZA; tubo(BL, F.a[0], F.a[1], z - .2, z + 6.4, .1, .07, caf, 8); tubo(BL, F.a[0], F.a[1], z - .05, z + .35, .17, .15, caf, 8);
      for (const [r, h0, h1] of [[1.7, 5.1, 7.5], [1.15, 4.3, 6.4]]) { let p = enF(G, 0, 0, z + h0); for (let j = 1; j <= 5; j++) { const t = j / 5, q = enF(G, 0, r * t * t, z + lerp(h0, h1, Math.sin(t * 1.5708))); barra(BL, p, q, .035, caf); p = q; } if (r < 1.5) continue; const c = enF(G, 0, r + .25, 0); tubo(BL, c[0], c[1], z + h1 - .1, z + h1 + .12, .36, .2, caf, 10); tubo(BF, c[0], c[1], z + h1 - .16, z + h1 - .09, .28, .3, [1, .96, .86], 10); LUZ.push(p3(s, sd * (hw - 1.45), .3)); } }
  /* 6. bolardos de tapa dorada en las esquinas y semáforos de la calle 21 a la 17 */
  CC.forEach((c, i) => { for (const sd of [1, -1]) for (const ds of [-(BOCA + 1), -(BOCA + 2.3), BOCA + 1, BOCA + 2.3]) { if (c + ds < S0 + 1 || c + ds > S1 - 1) continue; const p = p3(c + ds, sd * (HW + .42), ZA); tubo(BL, p[0], p[1], p[2] - .1, p[2] + .55, .12, .11, [.62, .61, .58], 8); tubo(BL, p[0], p[1], p[2] + .55, p[2] + .66, .13, .1, [.78, .6, .2], 8); }
    if (i < 1) return; const F = marcoEje(c + BOCA + 1.6, -(HW + .5)); if (c + BOCA + 1.6 > S1 - .5) return; const z = gt(F.a[0], F.a[1]) + ZA; tubo(BL, F.a[0], F.a[1], z - .2, z + 5.6, .09, .07, [.75, .72, .2], 8); barra(BL, enF(F, 0, 0, z + 5.5), enF(F, 0, 3.4, z + 5.7), .05, [.75, .72, .2]);
    for (const [o, zz] of [[3.3, 4.7], [0, 2.7]]) { caja(BL, F, -.32, -.06, o - .17, o + .17, z + zz, z + zz + .98, ne); for (const [dz, cl] of [[.7, [.85, .12, .1]], [.4, [.9, .7, .1]], [.1, [.15, .75, .3]]]) caja(BL, F, -.36, -.32, o - .09, o + .09, z + zz + dz, z + zz + dz + .19, cl); } });

  /* 7. muros y casas que el mapa no trae */
  muro(N, 290.8, 313.2, 2.9, pAzul, .25, [.16, .16, .18]); for (let k = 0; k < 46; k++) { const s = 291.5 + hash2(k, 1) * 21, F = marcoEje(s, Fd(1, s) + .2), z = gt(F.a[0], F.a[1]) + ZA + 2.55 + hash2(k, 2) * .5, r = .25 + hash2(k, 3) * .35, g = .75 + hash2(k, 4) * .4; caja(BL, F, -r, r, -.35, .3, z, z + r * 1.1, [.24 * g, .36 * g, .15 * g]); }   /* la enredadera */
  { const m = muro(N, 313.4, 320.3, 3.9, casa({ n: 1, w: '#a9cfc0', zo: '#26403a', zm: 'bal', zh: 1.3, tr: '#dfe6e0', g: 'vpp', dc: K.ne, rj: K.ne, vf: '#5a2a2a', aw: '#7a3a30' }, false, null), 9, rgb('#a9cfc0')); for (let u = 0; u < 6.9; u += .3) disco(BL, m.F, u, .1, .13, m.zb + 4.1, .2, [.55, .56, .57], 7); }
  muro(S, 289.5, 298, 2.9, pRosa, .25, [.7, .25, .36]);
  { muro(S, 384.5, 403.8, 14.2, (d, w, h) => { d.clip(0, -1.2, w * .52, h + 1.2, () => pMakron({ ...d, t: () => {} }, w * .52, h)); casa({ n: 4, h, w: '#b9b2a4', zo: K.go, zh: 2.9, g: 'cPc', u: 'VV', sh: '#6a6e74', fr: 1 }, false, null)({ ...d, f: (x, ...r) => d.f(x + w * .52, ...r), g: (x, ...r) => d.g(x + w * .52, ...r), n: (x, ...r) => d.n(x + w * .52, ...r), gl: (x, ...r) => d.gl(x + w * .52, ...r), sh: (x, ...r) => d.sh(x + w * .52, ...r), el: (x, ...r) => d.el(x + w * .52, ...r), bars: (x, ...r) => d.bars(x + w * .52, ...r), lit: (x, ...r) => d.lit(x + w * .52, ...r), t: (s, x, ...r) => d.t(s, x + w * .52, ...r) }, w * .48, h); }, 11, rgb('#b06a52')); }
  /* el parqueadero tras la estación: baranda gris y muro del fondo */
  for (const [a, b] of [[421.5, 433], [459, 470]]) { const F = marcoEje(a, 9.4), z = gt(F.a[0], F.a[1]) + ZA; caja(BL, F, 0, b - a, -.1, .1, z - .6, z + .6, [.6, .59, .56]); for (let u = 0; u <= b - a; u += 1.6) caja(BL, F, u - .04, u + .04, -.04, .04, z + .6, z + 2, [.45, .46, .48]); for (const h of [1.1, 1.95]) caja(BL, F, 0, b - a, -.025, .025, z + h, z + h + .06, [.45, .46, .48]); }
  /* la caseta roja del pasaje de la 18B */
  { const m = { F: marcoEje(626.4, 6.2) }, z = gt(m.F.a[0], m.F.a[1]) + ZA; caja(BL, m.F, 0, 2.6, 0, 2.4, z - .3, z + 2.6, rgb('#b8241e')); caja(BL, m.F, -.3, 2.9, -.7, 2.6, z + 2.6, z + 2.72, [.5, .14, .12]); caja(BL, m.F, .3, 2.3, -.03, .02, z + 1, z + 2.2, [.12, .1, .09]); }

  /* 8. los volúmenes que salen de los muros: dan la sombra de verdad */
  { const l = lote(N, 600); if (l) { const F = l.F, n = 9, m = F.l / n, z0 = l.zb, h = l.h, f = Math.round((h - 6.9) / 3.25), hf = (h - 6.9) / f, c = rgb('#d2c7a9'), g = rgb('#a29a86');   /* Palacio Nacional */
    for (let k = 0; k <= n; k++) caja(BL, F, clamp(m * k - .12, 0, F.l - .24), clamp(m * k + .12, .24, F.l), .1, 1, z0 + 6.3, z0 + h, c); for (let j = 0; j <= f; j++) caja(BL, F, 0, F.l, .1, 1.05, z0 + 6.65 + j * hf - .16, z0 + 6.65 + j * hf + .1, c); caja(BL, F, -.2, F.l + .2, .1, 1.5, z0 + 6.2, z0 + 6.55, c); caja(BL, F, 0, F.l, .1, 1.35, z0 - 1.1, z0 + 2.2, [.52, .51, .47]);
    for (let k = 0; k < n; k++) { const p = enF(F, m * (k + .5), 1, 0); tubo(BL, p[0], p[1], z0 + 2.2, z0 + 6.2, .24, .24, g, 10); }
    cuelga(N, { p0: enF(F, 0, 1.38, 0), p1: enF(F, F.l, 1.38, 0), z0: z0, z1: z0 + 2.2, below: 1.1, w: F.l, h: 2.2, k: .8, paint: (d, w, hh) => { d.f(0, -1.2, w, hh + 1.2, '#85827a'); d.n(0, -1.2, w, hh + 1.2, 26, ['rgba(40,40,40,.22)', 'rgba(230,230,225,.18)'], .04, .1); for (let k = 0; k < n; k++) { d.f(m * k + .5, .5, m - 1, 1.1, '#2b2c2e'); d.scr(m * k + .5, .45, m - 1, 1.2, 4, 'rgba(225,225,225,.9)'); } d.f(0, hh - .12, w, .12, '#9c988e'); d.scr(0, 1.5, w, .6, 6, 'rgba(230,230,230,.6)'); } }); } }
  { const l = lote(N, 645); if (l) { const F = l.F, hb = 3.9, f = 3, hf = (l.h - hb) / f, c = rgb('#c9bd9d'); for (let j = 0; j < f; j++) vuelo(N, F, 0, F.l, l.zb + hb + j * hf, l.zb + hb + j * hf + 1.35, .55, c, (d, w, h) => { d.f(0, 0, w, h, '#c9bd9d'); d.n(0, 0, w, h, 6, ['rgba(110,85,40,.22)', 'rgba(255,255,255,.12)', 'rgba(60,50,40,.16)'], .1, .5); sucia(d, w, h, 2); });
    { const u = 7.2, n = 10; for (let k = 0; k < n; k++) for (let j = 0; j < 3; j++) { const A = q => q / n * 3.1416, P = (a, t) => enF(F, u + Math.cos(a) * 1.15 * Math.cos(t), .12 + Math.sin(a) * 1 * Math.cos(t), l.zb + 2.4 + Math.sin(t) * .95), t0 = j / 3 * 1.5708, t1 = (j + 1) / 3 * 1.5708; BL.quad(P(A(k), t0), P(A(k + 1), t0), P(A(k + 1), t1), P(A(k), t1), null, [[.76, .13, .11], [.93, .93, .92], [.14, .28, .62]][k % 3]); } }   /* el toldo de cúpula de la barbería */
    caja(BL, F, 0, 2.3, .1, 1.3, l.zb + 2.62, l.zb + 2.72, [.6, .12, .1]); caja(BL, F, 2.4, 5.8, .1, 1, l.zb + 2.36, l.zb + 2.44, [.55, .12, .1]); } }
  { const l = lote(S, 594); if (l) { const F = l.F, w = F.l, h = l.h; vuelo(S, F, w * .53, w * .7, l.zb + 4, l.zb + h, 1.15, [.1, .1, .11], calado); caja(BL, F, w * .52, w * .71, .1, 1.3, l.zb + 2.95, l.zb + 4, [.13, .13, .14]); caja(BL, F, 0, w, .1, .5, l.zb + 3.95, l.zb + 4.15, [.2, .2, .21]); } }
  { const l = lote(S, 554); if (l) { const F = l.F, w = F.l, h = l.h; vuelo(S, F, w * .06, w + .3, l.zb + h - 2.1, l.zb + h + .3, 1.2, rgb('#a8202a'), pRojoKfc); for (let k = 0; k <= 4; k++) caja(BL, F, clamp(w * (.02 + k * .24), 0, w - .3), clamp(w * (.02 + k * .24), 0, w - .3) + .35, .1, .5, l.zb + 3.5, l.zb + h - 2.1, [.42, .42, .43]); for (let u = 0; u < w; u += .32) caja(BL, F, u, u + .12, .12, .22, l.zb + 2.8, l.zb + 3.5, [.2, .13, .1]); } }
  for (const s of [490, 506]) { const l = lote(S, s); if (!l) continue; const F = l.F, hb = 4.3, f = Math.round((l.h - hb) / 3.1), hf = (l.h - hb) / f, c = rgb('#a6a9b4'); for (let j = 0; j < f; j++) { const z = l.zb + hb + j * hf, sal = 1.15 + (s > 500 ? .35 : 0) + (j % 2 ? .3 : 0); caja(BL, F, 0, F.l, .05, sal, z - .22, z, [.5, .51, .55]); caja(BL, F, 0, F.l, sal - .16, sal, z, z + 1.2, c); caja(BL, F, 0, .16, .05, sal, z, z + 1.2, c); caja(BL, F, F.l - .16, F.l, .05, sal, z, z + 1.2, c); }
    if (s > 500) for (let k = 0; k < 3; k++) caja(BL, F, F.l * .46 - k * .3, F.l * .64 + k * .3, .1, 1.35 - k * .35 + .35, l.zb - .6, l.zb + .45 - k * .15, [.36, .38, .42]); }
  { const l = lote(S, 440); if (l) { const F = l.F, hb = 4.6, f = Math.round((l.h - hb) / 2.9), hf = (l.h - hb) / f; for (let j = 0; j < f; j++) vuelo(S, F, 0, F.l, l.zb + hb + j * hf + .75, l.zb + hb + (j + 1) * hf, .5, rgb('#cbc3b0'), (d, w, h) => { d.f(0, 0, w, h, '#cbc3b0'); d.n(0, 0, w, h, 5, ['rgba(80,70,50,.14)', 'rgba(255,255,255,.14)'], .1, .6); sucia(d, w, h, 1.6); }); } }
  { const l = lote(N, 402); if (l) { const F = l.F, w = F.l, hb = 4.4, f = Math.round((l.h - hb) / 2.9), hf = (l.h - hb) / f; for (const [a, b] of [[0, .27], [.43, 1]]) vuelo(N, F, w * a, w * b, l.zb + hb, l.zb + l.h, .7, rgb('#cfd1d5'), (d, ww, h) => { d.f(0, 0, ww, h, '#d4d6da'); for (let j = 0; j < f; j++) { const y = j * hf; for (const [p, q] of a ? [[.05, .33], [.46, .95]] : [[.1, .9]]) { d.f(ww * p - .1, y + .95, ww * (q - p) + .2, .1, '#4a4c52'); d.gl(ww * p, y + 1.05, ww * (q - p), 1.35, { c0: '#8c9aa4', c1: '#303a42', m: .95, fr: '#5a5e64', lit: d.R() < .4 ? 'rgba(255,224,170,.55)' : null }); } d.f(0, y, ww, .07, 'rgba(0,0,0,.2)'); } sucia(d, ww, h, .6); }); } }
  for (const s of [323, 330, 339]) { const l = lote(N, s); if (!l) continue; const F = l.F, hb = 3.2, n = l.sp.n - 1, hf = (l.h - hb) / n, c = l.sp.w; vuelo(N, F, 0, F.l, l.zb + hb, l.zb + l.h, .95, rgb(c), (d, w, h) => { d.f(0, 0, w, h, c); d.n(0, 0, w, h, 3, ['rgba(80,75,65,.1)', 'rgba(255,255,255,.14)'], .1, .5); for (let j = 0; j < n; j++) { const m = Math.max(1, Math.round(w / 3.4)); for (let k = 0; k < m; k++) d.gl(w * (k + .12) / m, j * hf + .95, w * .76 / m, 1.35, { c0: '#7d8c94', c1: '#2a3238', m: .85, fr: '#33363a', lit: d.R() < .4 ? 'rgba(255,224,170,.55)' : null }); d.f(0, j * hf, w, .09, 'rgba(0,0,0,.2)'); } sucia(d, w, h, 1); }); }
  { const l = lote(N, 300); if (l) { const F = l.F, z = l.zb + 6.2; caja(BL, F, .4, F.l - .4, .1, 1.7, z, z + .15, [.36, .35, .33]); for (let u = .6; u < F.l; u += 2.4) { barra(BL, enF(F, u, 1.6, z), enF(F, u, .1, z - 1.6), .05, [.34, .33, .32]); caja(BL, F, u, u + 1.1, .4, 1.2, z + .15, z + 1.1, [.72, .73, .74]); } for (const h of [.6, 1.1]) caja(BL, F, .4, F.l - .4, 1.64, 1.7, z + h, z + h + .04, [.4, .39, .38]); } }   /* la plataforma de los aires */
  { const l = lote(S, 352); if (l) { const F = l.F, w = F.l; for (const [q, c] of [[.2, '#efeddf'], [.235, '#5f8f72'], [.48, '#efeddf'], [.515, '#5f8f72'], [.565, '#efeddf']]) caja(BL, F, w * q, w * q + .6, .1, .75, l.zb + 4.2, l.zb + l.h, rgb(c)); caja(BL, F, 0, w, .1, .8, l.zb + 4, l.zb + 4.25, rgb('#cfccbb')); } }
  { const l = lote(N, 264); if (l) { const F = l.F, w = F.l, hb = 3.3, hf = (l.h - hb) / 4; for (let j = 1; j < 4; j++) { const z = l.zb + hb + j * hf; caja(BL, F, w * .27, w * .63, .1, .9, z - .18, z, rgb('#7c4e36')); for (let u = w * .28; u < w * .62; u += .3) caja(BL, F, u, u + .09, .8, .87, z, z + .8, [.92, .92, .9]); caja(BL, F, w * .27, w * .63, .78, .9, z + .8, z + .88, [.92, .92, .9]); } } }
  { const l = lote(S, 407); if (l) { const F = l.F; vuelo(S, F, .3, F.l, l.zb + 5.6, l.zb + 6.8, 1.1, rgb('#b04c36')); vuelo(S, F, .3, F.l, l.zb + 8.6, l.zb + 9.7, 1.1, rgb('#b04c36')); } }
  { const l = lote(S, 638); if (l) { const F = l.F, z = l.zb; caja(BL, F, -.2, F.l + .2, .1, 1, z + 3.1, z + 3.25, [.12, .15, .24]); const FR = [[.9, .6, .15], [.85, .2, .15], [.55, .7, .2], [.95, .8, .3], [.8, .4, .2]]; for (let k = 0; k < 6; k++) { caja(BL, F, .2 + k * 1, 1.1 + k * 1, .35, 1.1, z, z + .35, [.55, .12, .1]); for (let j = 0; j < 7; j++) { const p = enF(F, .3 + k + hash2(k, j) * .7, .45 + hash2(j, k) * .55, 0); tubo(BL, p[0], p[1], z + .33, z + .48, .09, .06, FR[k % 5], 5); } } } }   /* el puesto de frutas */

  /* el parqueadero «La 25»: malla de marcos amarillos con llantas; y la reja gris de los antejardines de la calle 23 */
  for (const [a, b] of [[8, 17.5], [24.5, 34]]) for (let s = a; s < b - .1; s += 3.15) { const F = marcoEje(s, 5.3), z = gt(F.a[0], F.a[1]) + ZA; for (const u of [0, 3.05]) caja(BL, F, u, u + .08, -.04, .04, z - .2, z + 1.9, [.8, .6, .12]); for (const h of [.1, 1.85]) caja(BL, F, 0, 3.1, -.03, .03, z + h, z + h + .06, [.8, .6, .12]); X.BM.quad(enF(F, 0, 0, z + .1), enF(F, 3.1, 0, z + .1), enF(F, 3.1, 0, z + 1.85), enF(F, 0, 0, z + 1.85), [0, 0, 9, 0, 9, 5.4, 0, 5.4]); disco(BL, F, .9, .1, .3, z + .32, .32, [.75, .6, .12], 9); disco(BL, F, 2.2, .1, .3, z + .32, .32, [.1, .1, .1], 9); }
  { const l = lote(N, 142); if (l) { const a = pt(147.15, l.off + .4), b = pt(147.15, l.off + 9); cuelga(N, { p0: [...a, 0], p1: [...b, 0], z0: l.zb + 6.3, z1: l.zb + l.h - .3, w: 8.6, h: l.h - 6.6, paint: pMuralAzul }); } }
  oriente(X, { muro, vuelo, cuelga, tira, farola, BL, BT, BC, bla, zC });

  /* 9. los buses: uno en la estación de la calle 20, otro frente a la calle 21, otro en la 18 y otro llegando a la Victoria */
  for (const [s, art] of [[151, 1], [240, 0], [372, 0], [446, 1], [688, 1], [905, 1]]) { const F = marcoEje(s, 1.78), a = p3(s - 5, 1.78, ZC), b = p3(s + 5, 1.78, ZC), z = Math.max(p3(s, 1.78, ZC)[2], (a[2] + b[2]) / 2) + .02, G = { a: F.a, tx: F.tx, ty: F.ty, nx: F.ty, ny: -F.tx }, k0 = BL.p.length; suelta(BL, G, z, B => bus(B, art)); const pend = (b[2] - a[2]) / 10; for (let k = k0; k < BL.p.length; k += 3) BL.p[k + 1] += ((BL.p[k] - F.a[0]) * F.tx - (BL.p[k + 2] + F.a[1]) * F.ty) * pend; }

  /* mallas propias: pintura del piso, letras del carril, luminarias y charcos de luz */
  const DS = THREE.DoubleSide, dec = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .9, side: DS, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }, o)), pon = (B, m, ord, nom) => { const me = B.mesh(m, false, ord); if (me) { me.name = nom; me.castShadow = false; grp.add(me); C.tri += B.i.length / 3; } };
  pon(BT, dec({ vertexColors: true }), 3, 'pintura'); pon(BS, dec({ map: texBus(), transparent: true, depthWrite: false, polygonOffsetFactor: -6 }), 4, 'solo-bus');
  const mL = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, emissive: 0xfff0d2, emissiveIntensity: 0 }); mL.userData.night = 2.4; pon(BF, mL, 0, 'luminarias');
  const mC = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: 0xfff0d2, emissiveMap: tex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, '#8a8a8a'); gr.addColorStop(1, '#000'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -20 }); mC.userData.night = .3;
  { const B = new Buf(); for (const g of LUZ) { const q = at(X.st(g[0], g[1])[0]), n = 4, r = 6.2, P = (a, b) => { const x = g[0] + q[2] * a - q[3] * b, y = g[1] + q[3] * a + q[2] * b; return [x, y, gt(x, y) + .36]; }; for (let i = 0; i < n; i++) { const a = -r + 2 * r * i / n, b = a + 2 * r / n; B.quad(P(a, -4), P(b, -4), P(b, 4), P(a, 4), [i / n, 0, (i + 1) / n, 0, (i + 1) / n, 1, i / n, 1]); } } pon(B, mC, 9, 'charcos'); }
  TRK.nightMats = (TRK.nightMats || []).concat([mL, mC]); C.arboles = ARB.length; C.farolas = LUZ.length;
}

const CALLE = calle({
  id: 'carrera-10', rotulo: 'Cra. 10', calles: ['Cl. 25', 'Cl. 24', 'Cl. 23', 'Cl. 22', 'Cl. 21', 'Cl. 20', 'Cl. 19', 'Cl. 18', 'Cl. 17'], eje, HW, BOCA: 3.6, anden: ANDEN, S0, S1, cruces: CRUCES.slice(0, 9), pasa: true,
  tabla: TABLA, esp: ESP, comercio: s => (s > 380 ? .8 : .35), semilla: 10000, sentido: 1, postes: S, posteCol: [.62, .62, .6], sinPoste: s => s > 380 || (s > 300 && s < 302),
  dens: () => 0, motos: [2, 2, 3, 6, 3, 1, 4, 3], prep, calcos, carros, piezas,
});
export const C10 = CALLE.C, prepCarrera10 = CALLE.prep, buildCarrera10 = CALLE.build;
