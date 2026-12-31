/* Parque Residencial y Comercial Santa Bárbara (avenida de Milán, diagonal 25F n.º 18-32, Dosquebradas): conjunto cerrado de casas de dos pisos en cuatro
   hileras sobre dos calles, con el bloque de locales y apartamentos sobre la avenida, la portería de ladrillo y la zona social al fondo.

   De dónde sale cada cosa:
   · las hileras, el quiebre de cada fachada, las calles, el parqueadero, la piscina, el vestier, el salón, la portería y el bloque de la avenida: cartografía
     1:1.000 del IGAC (construcciones, zonas duras y límites de vía, con cota); los patios de luz, los árboles, las entradas de baldosa y los pasos claros de la
     calle, de la foto aérea de Esri;
   · la fachada de las casas (balcón volado sobre el garaje, frontón blanco con nicho en arco, cornisa blanca con remate de teja, ladrillo claro, chimenea,
     jardinera de ladrillo) y el portal con su letrero, de una foto pública de su ficha en Google Maps (2021); el bloque de la avenida, la reja, la caseta y la
     casa de la esquina, de Street View (abril de 2024).
   Aproximado: por dentro solo se ve la hilera que mira al oriente desde el portal, así que las otras tres repiten su fachada; el fondo de las casas, el
   vestier, el salón social, el quiosco y los muros de los linderos salen de su planta y su altura; los nombres de los locales son genéricos, salvo el del
   bar que figura en Google Maps. El suelo es un plano a la cota de la avenida, como en el IGAC.
   Todo se piensa en el marco del conjunto: u hacia la avenida (norte) y v hacia el oriente, en metros. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, M as META, gz } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { Buf, drape } from './victoria.js';
import { Mascara, rnd, dentro, dlinea, techos } from './bloques.js';
import { arbol } from './arboles.js';
import { rgb } from './calle.js';
import { poner } from './carros.js';

export const SBAR = { ready: false, listo: false, group: null, casas: 0, tri: 0, carros: 0 };
const DU = [.1433, .98968], OR = [4878.8, 5021.3];
const XY = (u, v) => [OR[0] + u * DU[0] + v * DU[1], OR[1] + u * DU[1] - v * DU[0]];
const UV = (x, y) => [(x - OR[0]) * DU[0] + (y - OR[1]) * DU[1], (x - OR[0]) * DU[1] - (y - OR[1]) * DU[0]];
SBAR.XY = XY; SBAR.UV = UV;
const sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
/* el lote, sin el lindero de Reservas de Milán (v > 58) */
export const enSantaBarbara = (x, y) => { const q = UV(x, y); return q[0] > -40 && q[0] < 116.5 && q[1] > -30 && q[1] < 58.4; };

/* ───────── el suelo ───────── */
const ZI = 1428.4, ZP = ZI + .7;   /* las calles de adentro y la zona social */
const LOTE = [[-11.2, -9], [-2, -25.6], [12, -28.6], [114.4, -28.6], [114.4, 58], [-10, 58], [-10.6, 41]], SOC = [[-10.6, 40], [-10.6, 58], [-40, 58], [-40, 47.5], [-25.4, 47.5], [-25.4, 40.4], [-19, 34.4]];
const peso = (u, v, P, b) => (dentro(u, v, P) ? 1 : 1 - sm(dlinea(u, v, P, true) / b));
function suelo(x, y, z, baja) {
  const [u, v] = UV(x, y); if (u < -56 || u > 116.5 || v < -40 || v > 66) return z; const z1 = z;
  const wl = peso(u, v, LOTE, v > 58 ? 5 : 11); if (wl > 0) z = lerp(z, ZI - baja, wl);
  const ws = u < -9 && v > 24 ? peso(u, v, SOC, v > 58 ? 5 : u > -10.6 ? .4 : 9) : 0; if (ws > 0) z = lerp(z, ZP - baja, ws);
  return lerp(z, z1, sm((u - 105.5) / 9));   /* la rampa del portal: de la calle de adentro a la avenida */
}
export function padSantaBarbara() { const pad = { x0: 4806, y0: 4955, x1: 4964, y1: 5146, top: (x, y, z) => suelo(x, y, z, 0), cut: (x, y, z) => suelo(x, y, z, .22), calles: true }; (W.pads = W.pads || []).push(pad); SBAR.pad = pad; }

/* ───────── las hileras ─────────
   s: hacia dónde mira (+1 oriente); vf: cara del balcón; vb: fondo; cb: cumbrera; k: sardinel de su calle; c: eje de cada balcón, de sur a norte (del IGAC). La
   primera casa de cada hilera va en espejo, pegada a la segunda: comparten las dos entradas. ini, fin: los testeros */
const serie = (a, b, n) => Array.from({ length: n }, (_, i) => +(a + (b - a) * i / (n - 1)).toFixed(2));
const HIL = [
  { s: 1, vf: -10.2, vb: -26.8, cb: -18.6, k: -7.5, c: [18.4].concat(serie(22.2, 100.1, 13)), ini: 13.3, fin: 105.1 },
  { s: -1, vf: 2.95, vb: 16.1, cb: 10.4, k: 0, c: [4.9].concat(serie(8.7, 99.6, 15)), ini: .4, fin: 104.5, arb: 1 },
  { s: 1, vf: 30.8, vb: 16.1, cb: 22.9, k: 33.8, c: [4.9].concat(serie(8.7, 99.6, 15)), ini: .4, fin: 104.5 },
  { s: -1, vf: 44.1, vb: 57.9, cb: 51, k: 41, c: [-.8].concat(serie(3.1, 107.1, 17)), ini: -5.3, fin: 112.2, arb: 1 }];
const CASAS = []; HIL.forEach((h, r) => h.c.forEach((c, i) => { const m = i ? 1 : -1, sig = i === 0 ? c - h.ini : i === h.c.length - 1 ? h.fin - c : h.c[i + 1] - c - 1.45; CASAS.push({ r, i, c, m, L: sig, vec: i === 1 ? 1 : 0 }); }));
const ALTO = 5.75, PASOS = [[0, 89.5], [0, 56.8], [0, 22], [1, 82], [1, 32]];   /* pasos claros: calle y abscisa */

export function prepSantaBarbara() {
  if (!SBAR.pad || !W.cellPT) return;
  const si = () => true; SBAR.vias = 0;
  for (const Q of W.ways || []) { if (Q.cls < 5 || Q.rio) continue; const n = Q.length / 2; let d = 0; for (let k = 0; k < n; k++) { const q = UV(Q[k * 2], Q[k * 2 + 1]); if (q[0] > -12 && q[0] < 120 && q[1] > -30 && q[1] < 58) d++; } if (d === n) { Q.park = 1; SBAR.vias++; for (const k of ['sinAnden', 'sinPoste', 'sinFarola']) Q[k] = si; if (Q.lift) Q.lift.fill(0); } }
  for (const J of W.junc || []) { const q = UV(J.x, J.y); if (q[0] > -12 && q[0] < 116 && q[1] > -30 && q[1] < 58) { J.sinAnden = J.plano = true; J.lift = -10; } }   /* los nudos de las vías de adentro no se pintan */
  const m = new Mascara(4806, 4955, 4964, 5146, 1.5); m.poli(LOTE.map(p => XY(...p)), 1); m.poli(SOC.map(p => XY(...p)), 1); m.poli([[114, 21], [117.6, 21], [117.6, 58], [114, 58]].map(p => XY(...p)), 0); m.aplica();
  if (META.labels && !META.labels.some(l => l[0] === 'Santa Bárbara')) META.labels.push(['Santa Bárbara', ...XY(52, 16), 2]);
  siembra(); SBAR.listo = true;
}
function siembra() {
  const R = rnd(1832), pon = (u, v, h, e, dz) => { const p = XY(u, v); arbol(p[0], p[1], h, e, { z: gz(p[0], p[1]) + (dz || 0) }); };
  for (const q of CASAS) { const h = HIL[q.r], x = u => q.c + q.m * u, o = d => h.vf + h.s * d;
    if (h.arb) { pon(x(3.3), o(1.05), 4.5 + R() * .7, 'ficus', .3); for (const a of [1.95, 4.3]) pon(x(a), o(.1 + R() * 1.2), .5 + R() * .3, R() < .5 ? 'mata' : 'flor', .4); }
    else { const n = 4 + (R() * 3 | 0); for (let k = 0; k < n; k++) pon(x(2 + R() * 2.4), o(-.4 + R() * 1.8), .55 + R() * .55, ['flor', 'flor', 'mata', 'duranta', 'arbusto'][(R() * 5) | 0], .4); if (R() < .3) pon(x(3.4), o(.4), 1.9 + R(), R() < .5 ? 'robelini' : 'manila', .4); } }
  /* la entrada: el ciprés, las palmas reales del andén, agaves y duranta contra la reja y la caseta */
  pon(114, 43.4, 4.6, 'vela'); pon(113.6, 45.6, 1.6, 'arbusto'); for (const v of [23.6, 30.4]) pon(117, v, 11 + R() * 2, 'real'); pon(117, 46, 8.6, 'real'); pon(117, 53.6, 9.4, 'real');
  for (let v = 43.5; v < 57.5; v += 1.35) { pon(117.35 + R() * .3, v, .7 + R() * .35, R() < .6 ? 'mata' : 'flor'); pon(115.4 + R() * .5, v, .7 + R() * .4, R() < .5 ? 'duranta' : 'flor'); } for (let v = 21.2; v < 31.5; v += 1.2) pon(115.4 + R() * .4, v, .6 + R() * .6, ['duranta', 'arbusto', 'flor'][(R() * 3) | 0]);
  /* prados del fondo, borde de la piscina y del salón */
  for (const [u, v, h, e] of [[-13, 27.5, 3.6, 'arrayan'], [-8.5, 38.6, 4.2, 'areca'], [-8.8, 43, 3, 'areca'], [-8.7, 47, 3.4, 'areca'], [-8.6, 51, 3, 'areca'], [9.6, -23.5, 5, 'mango'], [-9.4, -15, 5.4, 'mango'], [-26.4, 44.5, 4.4, 'areca'], [-22, 38, 3.2, 'areca'], [-16, 20.5, 2.6, 'robelini'], [-15, 14, 3.8, 'guayacan']]) pon(u, v, h, e);
  for (let v = 42.4; v < 54.5; v += .95) pon(-10.1, v, .75, 'duranta'); for (let v = -6; v < 35; v += 1.4) pon(-11.6, v, .7, 'duranta');
  /* el monte de la quebrada La Víbora: guadua y árboles grandes contra el prado, sin meterse en el agua */
  const agua = (W.ways || []).filter(Q => Q.cls === 3 || Q.cls === 4), rio = (x, y) => agua.some(Q => { for (let k = 0; k + 3 < Q.length; k += 2) if (dlinea(x, y, [[Q[k], Q[k + 1]], [Q[k + 2], Q[k + 3]]]) < 3.2) return true; return false; });
  const MON = [[8, -31], [-1, -29], [-12, -13], [-15, 4], [-22, 14], [-27, 22], [-28, 37], [-39, 46], [-50, 45], [-50, 10], [-34, -20], [-12, -40], [6, -40]], H = [];
  for (let i = 0; i < 700 && H.length < 46; i++) { const u = -50 + R() * 58, v = -40 + R() * 86, p = XY(u, v); if (!dentro(u, v, MON) || rio(p[0], p[1]) || H.some(q => Math.hypot(q[0] - u, q[1] - v) < 5.2)) continue; H.push([u, v]); const q = R(); pon(u, v, q < .5 ? 10 + R() * 5 : 8 + R() * 5, q < .5 ? 'guadua' : q < .68 ? 'saman' : q < .84 ? 'yarumo' : 'casco'); }
  SBAR.arboles = H.length;
}

/* ───────── los dibujos: vanos, letreros, locales ───────── */
const A = 2048, PX = 100;
/* x, y, ancho y alto en píxeles; 100 por metro */
const Z = { venA: [0, 0, 240, 210], venB: [244, 0, 240, 210], venC: [488, 0, 240, 210], puer: [732, 0, 96, 212], vpbA: [832, 0, 170, 170], vpbB: [1006, 0, 170, 170], esl: [1180, 0, 70, 180], arc: [1254, 0, 170, 290], semi: [1428, 0, 170, 85], nic: [1428, 90, 90, 110], tra: [0, 300, 653, 560], tra2: [657, 300, 653, 560], let: [1314, 300, 700, 90], bie: [1602, 0, 110, 26], tar: [1602, 30, 90, 60],
  vcoA: [1314, 400, 200, 160], vcoB: [1518, 400, 200, 160], vcoC: [1722, 400, 200, 160], l0: [0, 870, 420, 330], l1: [424, 870, 420, 330], l2: [848, 870, 420, 330], l3: [1272, 870, 420, 330], l4: [0, 1204, 420, 330], l5: [424, 1204, 420, 330], soc: [848, 1204, 620, 300], ves: [1472, 1204, 520, 260], pis: [1722, 570, 200, 100] };
function atlas() {
  const cv = document.createElement('canvas'), ce = document.createElement('canvas'); cv.width = cv.height = A; ce.width = ce.height = A / 2; const c = cv.getContext('2d'), e = ce.getContext('2d'), R = rnd(1977); c.fillStyle = '#eeeae0'; c.fillRect(0, 0, A, A); e.fillStyle = '#000'; e.fillRect(0, 0, A, A); e.scale(.5, .5);
  const en = (k, f) => { const [X, Y, w, h] = Z[k], r = (x, y, a, b, col, lz) => { c.fillStyle = col; c.fillRect(X + x * PX, Y + h - (y + b) * PX, a * PX, b * PX); e.fillStyle = lz || '#000'; if (lz !== 0) e.fillRect(X + x * PX, Y + h - (y + b) * PX, a * PX, b * PX); }; for (const g of [c, e]) { g.save(); g.beginPath(); g.rect(X, Y, w, h); g.clip(); } f(r, w / PX, h / PX, X, Y); for (const g of [c, e]) g.restore(); };
  const txt = (k, t, x, y, px, col, luz, f, max) => { const [X, Y, , h] = Z[k]; for (const [g, q] of [[c, col], [e, luz]]) { if (!q) continue; g.font = (f || '700') + ' ' + px + 'px Arial,Helvetica,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = q; g.fillText(t, X + x * PX, Y + h - y * PX, max ? max * PX : undefined); } };
  const MAR = '#4a3022', LUZ = '#ffd896', TEL = ['#c9ae88', '#d9c7a6', '#b99b74', '#e2d6bf'];
  /* cortina plisada entre dos puntos */
  const cort = (r, x, y, w, h, col, lz) => { r(x, y, w, h, col, lz); for (let q = x; q < x + w; q += .055) r(q, y, .02 + R() * .016, h, R() < .5 ? 'rgba(60,35,15,.26)' : 'rgba(255,245,220,.22)', 0); };
  const vidrio = (r, x, y, w, h) => { r(x, y, w, h, '#2b3338'); for (let k = 0; k < 4; k++) r(x + R() * w * .8, y, w * .1, h, 'rgba(170,195,210,.10)', 0); };
  const ventana = (r, w, h, n, tel, lz, ab) => { r(0, 0, w, h, MAR); const g = w / n; for (let k = 0; k < n; k++) { const x = k * g + .045, a = g - .09; vidrio(r, x, .05, a, h - .1); if (n === 4 && (k === 1 || k === 2)) { if (ab && lz) r(x, .05, a, h - .1, 'rgba(150,115,70,.5)', lz); else cort(r, k === 1 ? x : x + a * .5, .05, a * .5, h - .1, tel, lz); } else if (!ab || k === 0 || k === 3) cort(r, x, .05, a, h - .1, tel, lz); else if (lz) r(x, .05, a, h - .1, '#6a5236', lz); r(x, .05, .02, h - .1, 'rgba(255,255,255,.14)', 0); } r(0, h * .8, w, .035, MAR); };
  en('venA', (r, w, h) => ventana(r, w, h, 4, TEL[0], LUZ)); en('venB', (r, w, h) => ventana(r, w, h, 4, TEL[1])); en('venC', (r, w, h) => ventana(r, w, h, 4, TEL[2], '#ffcf80', 1));
  en('puer', (r, w, h) => { r(0, 0, w, h, '#e9e5da'); r(.05, 0, w - .1, h - .05, '#5b3520'); for (const [y, k] of [[.15, .7], [.95, .95]]) for (const x of [.13, .5]) { r(x, y, .32, k, '#3f2314'); r(x + .03, y + .03, .26, k - .06, '#6d4128'); } r(w - .2, 1, .06, .16, '#c9a94e'); });
  const enreja = (r, w, h) => { for (let x = .08; x < w; x += .13) r(x, 0, .02, h, '#17181a', 0); for (const y of [.05, h / 2, h - .07]) r(0, y, w, .025, '#17181a', 0); };
  en('vpbA', (r, w, h) => { ventana(r, w, h, 3, TEL[3], LUZ); enreja(r, w, h); }); en('vpbB', (r, w, h) => { ventana(r, w, h, 3, TEL[0]); enreja(r, w, h); }); en('esl', (r, w, h) => ventana(r, w, h, 1, TEL[1], LUZ));
  const arcos = (k, col, fn) => en(k, (r, w, h, X, Y) => fn(r, w, h, X, Y));
  arcos('arc', 0, (r, w, h, X, Y) => { ventana(r, w, h, 3, TEL[0], LUZ); c.strokeStyle = MAR; c.lineWidth = 7; const cx = X + w * 50, cy = Y + w * 50; r(0, h - w / 2 - .05, w, .08, MAR); c.beginPath(); c.arc(cx, cy, w * 48, Math.PI, 0); c.stroke(); c.beginPath(); c.arc(cx, cy, w * 22, Math.PI, 0); c.stroke(); for (const a of [.25, .5, .75]) { c.beginPath(); c.moveTo(cx - Math.cos(a * Math.PI) * w * 22, cy - Math.sin(a * Math.PI) * w * 22); c.lineTo(cx - Math.cos(a * Math.PI) * w * 48, cy - Math.sin(a * Math.PI) * w * 48); c.stroke(); } });
  arcos('semi', 0, (r, w, h, X, Y) => { vidrio(r, 0, 0, w, h); r(0, 0, w, h, 'rgba(255,214,150,.03)', '#c79a58'); c.strokeStyle = '#241812'; c.lineWidth = 7; const cx = X + w * 50, cy = Y + h * 100; c.beginPath(); c.arc(cx, cy, w * 24, Math.PI, 0); c.stroke(); c.beginPath(); c.arc(cx, cy, w * 48, Math.PI, 0); c.stroke(); for (const a of [.25, .5, .75]) { c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx - Math.cos(a * Math.PI) * w * 50, cy - Math.sin(a * Math.PI) * w * 50); c.stroke(); } r(0, 0, w, .05, '#241812'); });
  en('nic', (r, w, h) => { r(0, 0, w, h, '#c4c2bb'); for (let k = 0; k < 12; k++) r(k * w / 12, 0, w / 12, h, 'rgba(70,72,78,' + (.34 - k * .025) + ')', 0); });
  /* fondo de las casas */
  const fondo = (r, w, h, a) => { r(0, 0, w, h, '#e6e0d2'); for (let k = 0; k < 90; k++) r(R() * w, R() * h, .05 + R() * .4, .2 + R(), 'rgba(110,100,80,.05)', 0); r(0, 0, w, .35, '#b9b2a2'); for (const [x, y, q, k, lz] of a) { r(x - .06, y - .06, q + .12, k + .12, '#f6f3ea'); r(x, y, q, k, MAR); vidrio(r, x + .05, y + .05, q - .1, k - .1); r(x + .05, y + .05, q - .1, k - .1, 'rgba(214,196,160,.55)', lz); r(x + q / 2 - .02, y, .04, k, MAR); } };
  en('tra', (r, w, h) => fondo(r, w, h, [[.8, 1, 1.5, 1.1, LUZ], [4.2, .1, .9, 2], [1, 3.6, 1.7, 1.3], [4.3, 3.6, 1.3, 1.3, LUZ]])); en('tra2', (r, w, h) => fondo(r, w, h, [[.6, .1, 1.8, 2.05], [4, 1.1, 1.3, 1], [.8, 3.7, 1.2, 1.2, LUZ], [3.8, 3.5, 1.9, 1.4]]));
  /* el letrero del portal: letras de metal sobre viga gris oscura */
  en('let', (r, w, h) => { r(0, 0, w, h, '#2b2c30', '#000'); for (let k = 0; k < 40; k++) r(R() * w, 0, .05 + R() * .2, h, 'rgba(255,255,255,.012)', 0); }); c.save(); c.letterSpacing = '3px'; txt('let', 'Parque Residencial y Comercial', 3.5, .66, 25, '#b9bcc2', '#6b6b6b'); c.letterSpacing = '5px'; txt('let', 'SANTA BÁRBARA', 3.5, .29, 39, '#c9ccd2', '#8a8a8a'); c.restore();
  en('bie', (r, w, h) => r(0, 0, w, h, '#efece4')); txt('bie', 'Bienvenidos', .55, .13, 17, '#4a4d52', null, 'italic 700'); en('tar', (r, w, h) => { r(0, 0, w, h, '#f3f2ec'); r(0, h - .16, w, .16, '#1f6b3c'); }); txt('tar', 'VISITANTES', .45, .34, 13, '#23272a'); txt('tar', 'ANÚNCIESE', .45, .16, 13, '#23272a');
  /* ventanas del bloque de la avenida, con su antepecho de reja */
  for (const [k, t, lz] of [['vcoA', TEL[1], LUZ], ['vcoB', '#59626a', 0], ['vcoC', TEL[3], '#ffe6b8']]) en(k, (r, w, h) => { r(0, 0, w, h, '#d9d8d2'); r(.06, .06, w - .12, h - .12, '#3a3d40'); vidrio(r, .1, .1, w - .2, h - .2); if (lz) { cort(r, .1, .1, .55, h - .2, t, lz); cort(r, w - .65, .1, .55, h - .2, t, lz); r(.65, .1, w - 1.3, h - .2, 'rgba(120,100,70,.35)', lz); } r(w / 2 - .02, .06, .04, h - .12, '#c9cac6', 0); for (let x = .05; x < w; x += .11) r(x, .02, .018, .55, '#1c1d1f', 0); r(0, .56, w, .035, '#1c1d1f', 0); });
  /* los locales de la planta baja */
  const local = (k, n, sub, fon, let2, f) => { en(k, (r, w, h) => { r(0, 0, w, h, '#ece9e0'); r(.15, 0, w - .3, 2.45, '#2a2e31'); f(r, w, h); r(.1, 2.55, w - .2, .6, fon, '#3a3a3a'); }); txt(k, n, 2.1, sub ? 2.93 : 2.85, sub ? 28 : 34, let2, '#ffffff', '800', 3.7); if (sub) txt(k, sub, 2.1, 2.67, 15, let2, '#dddddd', '600', 3.6); };
  const vitrina = (r, w, cols, lz) => { r(.2, .1, w - .4, 2.3, '#39464c', lz || '#54462e'); for (let y = .35; y < 1.9; y += .5) { r(.3, y, w * .5, .03, '#c9c6bc', 0); for (let x = .32; x < w * .5 + .2; x += .16) r(x, y + .03, .11, .14 + R() * .2, cols[(R() * cols.length) | 0], 0); } r(w * .58, 0, .05, 2.45, '#c9cac6', 0); r(w * .8, 0, .05, 2.45, '#c9cac6', 0); r(w * .6, 0, w * .2, 2.3, '#22282b', '#2c261c'); };
  local('l0', 'DROGUERÍA', 'Domicilios · Inyectología', '#1d7a4a', '#ffffff', (r, w) => vitrina(r, w, ['#d94a3c', '#f0efe8', '#3f7fc0', '#e8c23c'], '#77756a')); local('l1', 'PELUQUERÍA', 'Damas y caballeros', '#5a4a8c', '#ffffff', (r, w) => vitrina(r, w, ['#c98ab0', '#e9e2ee', '#8a7ab8']));
  local('l2', 'MISCELÁNEA', 'Papelería · Recargas', '#2461a8', '#ffffff', (r, w) => vitrina(r, w, ['#e8c23c', '#d94a3c', '#4aa36a', '#f0efe8'])); local('l3', "O' SAMPAIO", 'PARRILLA · BAR', '#7a1f1c', '#f6e6c0', (r, w) => { r(.2, 0, w - .4, 2.4, '#3a1a14', '#6e3a18'); for (let x = .4; x < w - .4; x += .62) { r(x, .75, .5, .05, '#8a5a32', 0); r(x + .2, 0, .06, .75, '#4a2f1c', 0); } r(w * .4, 1.4, w * .3, .6, '#c9762e', '#ffb35c'); });
  local('l4', 'CAFETERÍA', 'Tintos · Empanadas', '#a3491f', '#fff3d8', (r, w) => vitrina(r, w, ['#d9a24a', '#8a5a32', '#e8dcc0'], '#6e5630')); local('l5', 'INMOBILIARIA', 'Ventas · Arriendos', '#33373c', '#ffffff', (r, w) => vitrina(r, w, ['#f0efe8', '#dfe6ea']));
  en('soc', (r, w, h) => { r(0, 0, w, h, '#e8d9bd'); r(0, 0, w, .3, '#9a5a44'); for (let k = 0; k < 4; k++) { const x = .3 + k * 1.45; r(x, .05, 1.25, 2.3, MAR); vidrio(r, x + .06, .1, 1.13, 2.2); r(x + .06, .1, 1.13, 2.2, 'rgba(230,205,160,.16)', '#e8b870'); r(x + .6, .05, .05, 2.3, MAR); r(x, 1.7, 1.25, .05, MAR); } });
  en('ves', (r, w, h) => { r(0, 0, w, h, '#eae5d8'); r(0, 0, w, .3, '#9a5a44'); for (const x of [.6, 3.6]) { r(x, 0, .95, 2.1, '#5b3520'); r(x + .1, .1, .75, 1.9, '#6d4128'); } for (const x of [1.9, 2.8]) { r(x, 1.6, .6, .5, '#3a3d40', '#c9b080'); } }); txt('ves', 'DAMAS', 1.07, 2.28, 15, '#4a3022'); txt('ves', 'HOMBRES', 4.07, 2.28, 15, '#4a3022');
  en('pis', (r, w, h) => { r(0, 0, w, h, '#1e5f9c'); }); txt('pis', 'PISCINA', 1, .68, 30, '#fff'); txt('pis', 'Ducharse antes de entrar', 1, .32, 14, '#fff', null, '600');
  const t = new THREE.CanvasTexture(cv), u = new THREE.CanvasTexture(ce); for (const q of [t, u]) { q.colorSpace = THREE.SRGBColorSpace; q.anisotropy = 8; } return [t, u];
}
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
/* metros por vuelta de cada textura */
const ESC = { obj: [1, 1], lad: [1.92, .96], por: [1.92, .96], est: [4, 4], fib: [3, 3], teja: [2.4, 2.4] };
function materiales() {
  const DS = THREE.DoubleSide, R = rnd(66), M = {}, [t, u] = atlas(), std = o => new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: .9, metalness: 0, side: DS }, o)), pis = f => ({ polygonOffset: true, polygonOffsetFactor: -f, polygonOffsetUnits: -2 * f });
  const grano = (c, w, h, base, n, cols, q) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; const s = 1 + R() * (q || 3); c.fillRect(R() * w, R() * h, s, s); } };
  const muro = (junta, K, fil) => rep(tex(512, 256, (c, w, h) => { c.fillStyle = junta; c.fillRect(0, 0, w, h); const bw = w / 8, bh = h / fil; for (let j = 0; j < fil; j++) for (let i = -1; i < 9; i++) { c.fillStyle = K[(R() * K.length) | 0]; c.fillRect((i + (j & 1) * .5) * bw + 1.2, j * bh + 1.2, bw - 2.4, bh - 2.4); } for (let k = 0; k < 900; k++) { c.fillStyle = R() < .5 ? 'rgba(70,30,15,.09)' : 'rgba(255,235,210,.1)'; c.fillRect(R() * w, R() * h, 2 + R() * 9, 1 + R() * 3); } }));
  M.dib = std({ map: t, emissive: 0xffffff, emissiveMap: u, emissiveIntensity: 0, roughness: .7 }); M.dib.userData.night = .95; M.obj = std({ roughness: .8 });
  M.lad = std({ map: muro('#cfae8a', ['#dcb48c', '#d6ab82', '#e2bd98', '#d0a37a', '#dfb893', '#d9b08a'], 12) });   /* ladrillo claro de las casas */
  M.por = std({ map: muro('#e0b596', ['#cf7350', '#d98a66', '#b95c40', '#e2a27c', '#d47c58', '#c0664a', '#dd9670', '#9a5544'], 12) });   /* el veteado de la portería */
  M.est = std({ map: rep(tex(256, 256, (c, w, h) => { grano(c, w, h, '#fbfaf6', 2600, ['rgba(80,78,68,.05)', 'rgba(255,255,255,.2)'], 3); for (let k = 0; k < 60; k++) { c.fillStyle = 'rgba(90,86,70,.035)'; c.fillRect(R() * w, 0, 2 + R() * 6, 30 + R() * 120); } })) });
  M.fib = techos().fib.clone(); M.teja = techos().teja.clone(); for (const k of ['fib', 'teja']) { M[k].vertexColors = true; M[k].side = DS; }
  M.asf = std(Object.assign({ map: rep(tex(256, 256, (c, w, h) => { grano(c, w, h, '#5b5b5a', 6000, ['rgba(20,20,22,.2)', 'rgba(170,170,165,.13)']); c.strokeStyle = 'rgba(25,25,25,.3)'; c.lineWidth = 1; for (let k = 0; k < 3; k++) { c.beginPath(); let x = R() * w, y = R() * h; c.moveTo(x, y); for (let q = 0; q < 6; q++) c.lineTo(x += R() * 40 - 20, y += R() * 40 - 20); c.stroke(); } })) }, pis(1)));
  M.con = std(Object.assign({ map: rep(tex(256, 256, (c, w, h) => { grano(c, w, h, '#c4c0b4', 4200, ['rgba(60,60,52,.12)', 'rgba(250,250,240,.14)']); c.fillStyle = 'rgba(40,40,36,.34)'; for (const q of [0, 128]) { c.fillRect(q, 0, 2, h); c.fillRect(0, q, w, 2); } })) }, pis(2)));
  M.bal = std(Object.assign({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#b98a72'; c.fillRect(0, 0, w, h); const K = ['#cf8e70', '#c98567', '#d69a7d', '#c47f62']; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { c.fillStyle = K[(R() * 4) | 0]; c.fillRect(i * w / 6 + 1.5, j * h / 6 + 1.5, w / 6 - 3, h / 6 - 3); } })) }, pis(2)));
  M.pas = std(Object.assign({ map: rep(tex(256, 256, (c, w, h) => grano(c, w, h, '#5f8a40', 9000, ['rgba(35,70,22,.3)', 'rgba(150,180,85,.25)', 'rgba(110,95,50,.12)']))) }, pis(1)));
  M.pint = std(Object.assign({ roughness: .8 }, pis(4)));
  M.reja = std({ roughness: .55, alphaTest: .42, map: rep(tex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#fff'; for (let x = 5; x < w; x += 16) c.fillRect(x, 0, 4, h); for (const y of [2, h - 9]) c.fillRect(0, y, w, 6); })) });
  M.agua = std({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#4fb4d2'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(235,250,255,.35)'; for (let k = 0; k <= 8; k++) { c.beginPath(); c.moveTo(k * 16, 0); c.lineTo(k * 16, h); c.moveTo(0, k * 16); c.lineTo(w, k * 16); c.stroke(); } })), roughness: .1, metalness: .15, emissive: 0x2a86c8, emissiveIntensity: 0 }); M.agua.userData.night = .3;
  M.luz = std({ color: 0xf6f2e6, emissive: 0xffe0a8, emissiveIntensity: 0 }); M.luz.userData.night = 3.2;
  M.haz = std({ color: 0x000000, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, emissive: 0xffc878, emissiveIntensity: 0, emissiveMap: tex(64, 64, (c, w, h) => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, '#fff'); g.addColorStop(.4, '#666'); g.addColorStop(1, '#000'); c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.fillStyle = g; c.fillRect(0, 0, w, h); }), polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }); M.haz.userData.night = .42;
  TRK.nightMats = (TRK.nightMats || []).concat([M.dib, M.agua, M.luz, M.haz]); return M;
}

/* ───────── la obra ───────── */
const LEJOS = { reja: 450, pint: 600, haz: 700, luz: 1200, con: 1500, bal: 900, agua: 1500 }, SOMBRA = new Set(['obj', 'lad', 'por', 'est', 'fib', 'teja', 'reja']);
export function buildSantaBarbara() {
  if (!SBAR.listo || SBAR.ready) return;
  const M = materiales(), BF = new Map(), g = new THREE.Group(), R = rnd(1832); g.name = 'santa-barbara';
  const bz = k => BF.get(k) || BF.set(k, new Buf()).get(k), GZ = (u, v) => gz(...XY(u, v));
  const BLA = rgb('#f4f1ea'), CRE = rgb('#e9e3d5'), REM = rgb('#7d5240'), REM2 = rgb('#94614b'), NEG = rgb('#1b1c1e'), GRI = rgb('#9f9c93'), OCR = rgb('#cc9a5e'), TER = rgb('#b4603f'), SAR = rgb('#c6c3b8'), VER = rgb('#4d7434'), HOJ = rgb('#3d4043'), U1 = [1, 1, 1], AMA = rgb('#e2ac1f'), CLA = rgb('#e6dcbc'), BAR = rgb('#c06a3c');
  /* un marco es una función (a, o) → [u, v]: a a lo largo de la fachada, o hacia fuera */
  const fila = h => (a, o) => [a, h.vf + h.s * o], norte = u0 => (a, o) => [u0 + o, a], sur = u0 => (a, o) => [u0 - o, a], este = v0 => (a, o) => [a, v0 + o], oeste = v0 => (a, o) => [a, v0 - o];
  const P = (f, a, o, z) => { const q = f(a, o), p = XY(q[0], q[1]); return [p[0], p[1], z]; };
  const cara = (k, p, uv, col) => bz(k).quad(p[0], p[1], p[2], p[3], uv, col || U1);
  /* caja con la textura en metros (sin fondo) */
  const caj = (k, f, a0, a1, o0, o1, z0, z1, col) => { const [ex, ey] = ESC[k] || [1, 1], q = (a, o, z) => P(f, a, o, z), A0 = a0 / ex, A1 = a1 / ex, O0 = o0 / ex, O1 = o1 / ex, Z0 = (z0 - ZI) / ey, Z1 = (z1 - ZI) / ey;
    cara(k, [q(a0, o1, z0), q(a1, o1, z0), q(a1, o1, z1), q(a0, o1, z1)], [A0, Z0, A1, Z0, A1, Z1, A0, Z1], col); cara(k, [q(a0, o0, z0), q(a1, o0, z0), q(a1, o0, z1), q(a0, o0, z1)], [A0, Z0, A1, Z0, A1, Z1, A0, Z1], col);
    for (const a of [a0, a1]) cara(k, [q(a, o0, z0), q(a, o1, z0), q(a, o1, z1), q(a, o0, z1)], [O0, Z0, O1, Z0, O1, Z1, O0, Z1], col); cara(k, [q(a0, o0, z1), q(a1, o0, z1), q(a1, o1, z1), q(a0, o1, z1)], [A0, O0, A1, O0, A1, O1, A0, O1], col); };
  const techo = (f, a0, a1, o0, o1, z) => cara('obj', [P(f, a0, o0, z), P(f, a1, o0, z), P(f, a1, o1, z), P(f, a0, o1, z)], null, CRE);   /* cielo raso */
  const pared = (k, f, a0, a1, o, z0, z1, col) => { const [ex, ey] = ESC[k] || [1, 1]; cara(k, [P(f, a0, o, z0), P(f, a1, o, z0), P(f, a1, o, z1), P(f, a0, o, z1)], [a0 / ex, (z0 - ZI) / ey, a1 / ex, (z0 - ZI) / ey, a1 / ex, (z1 - ZI) / ey, a0 / ex, (z1 - ZI) / ey], col); };
  const canto = (k, f, a, o0, o1, z0, z1, col) => { const [ex, ey] = ESC[k] || [1, 1]; cara(k, [P(f, a, o0, z0), P(f, a, o1, z0), P(f, a, o1, z1), P(f, a, o0, z1)], [o0 / ex, (z0 - ZI) / ey, o1 / ex, (z0 - ZI) / ey, o1 / ex, (z1 - ZI) / ey, o0 / ex, (z1 - ZI) / ey], col); };
  /* espejo: los dibujos se leen al derecho visto desde fuera, sea cual sea el sentido de a */
  const zuv = (k, i0, i1) => { const [X, Y, w, h] = Z[k], a = i => (X + 1 + (w - 2) * i) / A, y0 = 1 - (Y + h - 1) / A, y1 = 1 - (Y + 1) / A; return [a(i0), y0, a(i1), y0, a(i1), y1, a(i0), y1]; };
  const dib = (f, k, a0, a1, o, z0, z1) => { const p = f(a0, 0), q = f(a1, 0), r = f(a0, 1), der = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0; cara('dib', [P(f, a0, o, z0), P(f, a1, o, z0), P(f, a1, o, z1), P(f, a0, o, z1)], der ? zuv(k, 0, 1) : zuv(k, 1, 0)); };   /* (u, v) es un marco volteado respecto al mapa */
  const arco = (f, k, c, w, o, z0, h, marco) => { const n = 12, r = w / 2, zc = z0 + h - r, L = [[-r, z0], [r, z0]]; for (let i = 0; i <= n; i++) L.push([Math.cos(i / n * Math.PI) * r, zc + Math.sin(i / n * Math.PI) * r]); const [X, Y, W1, H1] = Z[k], uv = q => [(X + 1 + (q[0] / w + .5) * (W1 - 2)) / A, 1 - (Y + H1 - 1 - (q[1] - z0) / h * (H1 - 2)) / A], m = [0, z0 + h * .4];
    for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length]; bz('dib').tri(P(f, c + m[0], o, m[1]), P(f, c + a[0], o, a[1]), P(f, c + b[0], o, b[1]), [...uv(m), ...uv(a), ...uv(b)], U1); }
    if (marco) for (let i = 2; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], e = q => [q[0] * (1 + marco[1] / r), zc + (q[1] - zc) * (1 + marco[1] / r)], a2 = e(a), b2 = e(b); cara('obj', [P(f, c + a[0], o + .05, a[1]), P(f, c + b[0], o + .05, b[1]), P(f, c + b2[0], o + .05, b2[1]), P(f, c + a2[0], o + .05, a2[1])], null, marco[0]); } };
  const viga = (k, p, q, r, col) => { const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(), s = new THREE.Vector3(0, 0, 1).cross(d); if (s.length() < .01) s.set(1, 0, 0); s.normalize().multiplyScalar(r); const t = d.clone().cross(s), e = (o, a, b) => [o[0] + s.x * a + t.x * b, o[1] + s.y * a + t.y * b, o[2] + s.z * a + t.z * b], C = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let i = 0; i < 4; i++) { const a = C[i], b = C[(i + 1) % 4]; cara(k, [e(p, ...a), e(p, ...b), e(q, ...b), e(q, ...a)], null, col); } };
  const cil = (k, u, v, z0, z1, r0, r1, n, col, tapa) => { const c = XY(u, v), q = (i, r, z) => [c[0] + Math.cos(i / n * 6.2832) * r, c[1] + Math.sin(i / n * 6.2832) * r, z]; for (let i = 0; i < n; i++) { cara(k, [q(i, r0, z0), q(i + 1, r0, z0), q(i + 1, r1, z1), q(i, r1, z1)], null, col); if (tapa !== 0) bz(k).tri([c[0], c[1], z1], q(i, r1, z1), q(i + 1, r1, z1), null, col); } };
  const reja = (f, a0, a1, o, z0, z1, col) => cara('reja', [P(f, a0, o, z0), P(f, a1, o, z0), P(f, a1, o, z1), P(f, a0, o, z1)], [a0 / .96, 0, a1 / .96, 0, a1 / .96, 1, a0 / .96, 1], col || NEG), rejaL = (f, a, o0, o1, z0, z1) => cara('reja', [P(f, a, o0, z0), P(f, a, o1, z0), P(f, a, o1, z1), P(f, a, o0, z1)], [o0 / .96, 0, o1 / .96, 0, o1 / .96, 1, o0 / .96, 1], NEG);
  /* pisos tendidos: polígono en (u, v), con huecos */
  const piso = (k, L, dz, t, col, zf, H) => { const B = new Buf(), D = bz(k), o = D.p.length / 3; drape(B, L.map(p => XY(...p)), (H || []).map(h => h.map(p => XY(...p))), dz, (x, y) => { const q = UV(x, y); return [q[1] / t, q[0] / t]; }, 5, zf); D.p.push(...B.p); D.u.push(...B.u); for (let i = 0; i < B.p.length / 3; i++) D.c.push(...(col || U1)); D.i.push(...B.i.map(i => i + o)); };
  const rec = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], plano = z => () => z;
  /* tejado de un agua entre dos alturas; en metros de textura con la onda pendiente abajo */
  const agua = (k, f, a0, a1, o0, o1, z0, z1, col) => { const e = ESC[k][0], l = Math.hypot(o1 - o0, z1 - z0); cara(k, [P(f, a0, o0, z0), P(f, a1, o0, z0), P(f, a1, o1, z1), P(f, a0, o1, z1)], [a0 / e, 0, a1 / e, 0, a1 / e, l / e, a0 / e, l / e], col); };

  /* ── 1. suelos: prado de base, calles, sardineles y pasos ── */
  piso('pas', [[-11.2, -9], [-2, -25.6], [12, -28.4], [108, -28.4], [108, 57.8], [-10.6, 57.8]], .03, 4); piso('pas', [[108, 41.6], [117.7, 41.6], [117.7, 58], [108, 58]], .06, 4); piso('pas', [[-10.6, 34], [-19, 34], [-26.6, 40], [-26.6, 47.5], [-40, 47.5], [-40, 57.8], [-10.6, 57.8]], .03, 4); piso('pas', [[-11, -9], [-11, 35], [-19, 34.4], [-21, 14], [-14, -4]], .03, 4);
  piso('asf', [[-10.7, -7.5], [104.6, -7.5], [104.6, 34], [117.9, 34.3], [117.9, 41.2], [-.8, 41], [-7.8, 41], [-7.9, 33.7], [-10.5, 32.1]], .09, 6, null, null, [[[-.9, 0], [104.4, 0], [104.4, 33.8], [-.9, 33.8]]]);
  piso('asf', [[104.6, -28.4], [108.8, -28.4], [108.8, 33.9], [104.6, 33.9]], .085, 6);
  const sard = (u0, v0, u1, v1) => { const n = Math.max(1, Math.ceil(Math.hypot(u1 - u0, v1 - v0) / 6)); for (let i = 0; i < n; i++) { const a = [lerp(u0, u1, i / n), lerp(v0, v1, i / n)], b = [lerp(u0, u1, (i + 1) / n), lerp(v0, v1, (i + 1) / n)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], za = GZ(...a), zb = GZ(...b), f = (s, o) => [a[0] + t[0] * s - t[1] * o, a[1] + t[1] * s + t[0] * o]; for (const o of [-.09, .09]) cara('obj', [P(f, 0, o, za - .1), P(f, l, o, zb - .1), P(f, l, o, zb + .23), P(f, 0, o, za + .23)], null, SAR); cara('obj', [P(f, 0, -.09, za + .23), P(f, l, -.09, zb + .23), P(f, l, .09, zb + .23), P(f, 0, .09, za + .23)], null, SAR); } };
  /* andén de concreto junto al sardinel; delante de cada entrada, el sardinel baja en rampa */
  for (const h of HIL) { const o0 = (h.k - h.vf) * h.s, f = fila(h), an = 1.05; piso('con', [[h.ini, h.k], [h.fin, h.k], [h.fin, h.k - h.s * an], [h.ini, h.k - h.s * an]], .2, 2); let a = h.ini; for (const c of h.c.concat(1e3)) { const b = Math.min(h.fin, c - 1.5); if (b > a) sard(a, h.k, b, h.k); if (c < 999) cara('con', [P(f, c - 1.5, o0 + .25, ZI + .095), P(f, c + 1.5, o0 + .25, ZI + .095), P(f, c + 1.5, o0 - .1, ZI + .2), P(f, c - 1.5, o0 - .1, ZI + .2)], [0, 0, 1.5, 0, 1.5, .2, 0, .2]); a = c + 1.5; } }
  sard(104.5, .1, 104.5, 33.7); sard(-.9, .1, -.9, 33.7); sard(108.8, -28, 108.8, 20.2); sard(-7.9, 41, -.8, 41); sard(-10.7, -7.4, -10.6, 32); sard(106, 41.2, 117.6, 41.3); piso('con', rec(-.8, .3, .1, 33.7), .2, 2); piso('con', rec(104.5, 104.45, 3, 31), .2, 2);
  for (const [c, u] of PASOS) { const v = c ? 34.1 : -7.4, w = c ? 6.8 : 7.3; piso('pint', rec(u - .85, u + .85, v, v + w), .13, 1, CLA); for (let k = 0; k < 6; k++) piso('pint', rec(u - .7, u + .7, v + .3 + k * w / 6, v + .3 + (k + .5) * w / 6), .14, 1, BLA); }
  piso('pint', rec(-8, -1.4, 15.7, 17.2), .13, 1, CLA);
  /* flechas de la calzada: la del portal entra y sale */
  const flecha = (u, v, d, col) => { const t = (a, b) => [u + d * a * 1.5, v + b * 1.5]; piso('pint', [t(-1.1, -.09), t(.2, -.09), t(.2, .09), t(-1.1, .09)], .13, 1, col); piso('pint', [t(.2, -.32), t(1, 0), t(.2, .32)], .13, 1, col); };
  for (const u of [96, 62, 38]) { flecha(u, 35.9, -1, BLA); flecha(u, 39.2, 1, AMA); flecha(u - 2, -5.6, 1, AMA); flecha(u - 2, -1.9, -1, BLA); } flecha(111.6, 36, -1, AMA); flecha(111.6, 39.5, 1, AMA);
  /* parqueadero de visitantes */
  for (let v = 2.2; v < 32; v += 2.6) { if (v > 14.6 && v < 17.4) continue; piso('pint', rec(-10.3, -5.8, v - .05, v + .05), .13, 1, BLA); }

  /* ── 2. las casas ── */
  const luces = [];
  for (const q of CASAS) {
    const h = HIL[q.r], f0 = fila(h), f = (x, o) => f0(q.c + q.m * x, o), z = ZI + .24, D = Math.abs(h.vb - h.vf), L = q.L, cum = Math.abs(h.cb - h.vf), lz = R(), ti = .94 + R() * .1, T = [ti, ti, ti], B0 = 1.45, oG = -5.2, oE = -2.4, oR = -1.9, z1 = z + 2.62, z2 = z + 2.92, zc = z + 4.98, zt = z + ALTO, G0 = (h.k - h.vf) * h.s, izq = -(q.i === 0 || q.vec ? 1.9 : 1.45);
    /* entrada de baldosa hasta el garaje, jardinera de ladrillo con su prado */
    piso('bal', [f(-B0, oG), f(B0, oG), f(B0, G0 - .1), f(-B0, G0 - .1)], .235, 1.8, h.arb ? [.98, 1.1, 1.18] : null, plano(ZI)); piso('bal', [f(B0, oE), f(L, oE), f(L, -.78), f(B0, -.78)], .235, 1.8, null, plano(ZI));
    { const a0 = 1.72, a1 = Math.min(L - .06, 5), o1 = G0 - 1.08; for (const [x0, x1, p0, p1] of [[a0, a1, o1 - .14, o1], [a0, a1, -.72, -.58], [a0, a0 + .14, -.58, o1 - .14], [a1 - .14, a1, -.58, o1 - .14]]) { caj('lad', f, x0, x1, p0, p1, ZI, ZI + .56, [.92, .8, .74]); caj('obj', f, x0 - .02, x1 + .02, p0 - .02, p1 + .02, ZI + .56, ZI + .63, TER); } piso('pas', [f(a0, -.6), f(a1, -.6), f(a1, o1), f(a0, o1)], .5, 4, null, plano(ZI)); }
    /* planta baja: garaje abierto bajo el balcón, puerta y ventana al fondo del jardín */
    pared('est', f, -B0, B0, oG, z - .1, z1, CRE); dib(f, 'puer', -.95, 0, oG + .03, z, z + 2.1); dib(f, R() < .5 ? 'vpbA' : 'vpbB', .2, 1.3, oG + .03, z + .9, z + 2.1);
    for (const x of [izq, B0]) caj('est', f, x < 0 ? izq : x, x < 0 ? -B0 + .02 : x + .14, oG, x < 0 ? -.95 : oE, z - .2, z1, BLA); if (izq === -1.45) caj('est', f, -B0, -B0 + .12, oG, -.95, z - .2, z1, BLA);
    pared('lad', f, B0, L, oE, z - .2, z1, T); dib(f, 'puer', 1.75, 2.7, oE + .04, z, z + 2.12); dib(f, lz < .5 ? 'vpbA' : 'vpbB', 3, Math.min(4.6, L - .2), oE + .04, z + .5, z + 2.15);
    for (const x of [-B0 + .16, B0 + .1]) { caj('est', f, x - .14, x + .14, -1.1, -.82, z - .1, z1, BLA); for (const s of [-.1, .1]) bz('obj').tri(P(f, x + s, -.82, z1 - .72), P(f, x + s, -.82, z1), P(f, x + s, -.04, z1), null, BLA); cara('obj', [P(f, x - .1, -.82, z1 - .72), P(f, x + .1, -.82, z1 - .72), P(f, x + .1, -.04, z1), P(f, x - .1, -.04, z1)], null, BLA); }
    /* losa blanca del entrepiso */
    caj('est', f, izq, B0 + .05, oG, 0, z1, z2, BLA); caj('est', f, B0 + .05, L, oE, -.82, z1, z2, BLA); techo(f, izq, B0 + .05, oG, 0, z1); techo(f, B0, L, oE, -.82, z1);
    /* segundo piso: ventanal con balcón, columna blanca y paño de ladrillo */
    pared('lad', f, izq, B0 + .62, -.92, z2, zc, T); canto('lad', f, B0 + .62, oR, -.92, z2, zc, T); pared('lad', f, B0 + .62, L, oR, z2, zc, T); if (q.i > 1) canto('lad', f, izq, oR, -.92, z2, zc, T);
    dib(f, lz < .4 ? 'venA' : lz < .72 ? 'venB' : 'venC', -1.2, 1.2, -.88, z2 + .03, zc); for (const x of [-1.27, 1.27]) caj('est', f, x - .07, x + .07, -.92, -.8, z2, zc, BLA);
    { const c = f(B0 + .34, -.7); cil('obj', c[0], c[1], z2, zc, .15, .15, 9, BLA, 0); } dib(f, 'esl', L - 1.3, L - .65, oR + .03, z2 + .5, z2 + 1.95);
    caj('lad', f, -B0 + .04, B0 - .04, -.86, .06, z2, z2 + .2, [.98, .84, .76]); caj('obj', f, -B0 + .02, B0 - .02, -.86, .09, z2 + .2, z2 + .25, REM2); reja(f, -1.36, 1.36, .02, z2 + .25, z2 + 1.14); for (const x of [-1.36, 1.36]) rejaL(f, x, -.86, .02, z2 + .25, z2 + 1.14); viga('obj', P(f, -1.38, .02, z2 + 1.16), P(f, 1.38, .02, z2 + 1.16), .025, NEG); for (const x of [-1.36, 1.36]) viga('obj', P(f, x, .02, z2 + 1.16), P(f, x, -.86, z2 + 1.16), .025, NEG);
    /* frontón blanco con el nicho en arco, y cornisa sobre el resto del frente */
    caj('est', f, -B0 - .04, B0 + .04, -1, 0, zc, zt, BLA); techo(f, -B0 - .04, B0 + .04, -1, 0, zc); const zp = zt + .98; bz('est').tri(P(f, -B0 - .04, 0, zt), P(f, B0 + .04, 0, zt), P(f, 0, 0, zp), [0, 0, .7, 0, .35, .25], BLA); arco(f, 'nic', 0, .78, .02, zc + .24, .98);
    const cor = [[B0 + .04, B0 + .75, -.28], [B0 + .75, L, -.72]]; if (izq < -1.5) cor.push([izq, -B0 - .04, -.28]); for (const [x0, x1, o] of cor) { caj('est', f, x0, x1, oR - .1, o, zc, zt, BLA); techo(f, x0, x1, oR - .1, o, zc); caj('obj', f, x0, x1, oR - .1, o + .07, zt, zt + .13, (x0 * 7 | 0) & 1 ? REM : REM2); }
    for (const s of [-1, 1]) { const e = s * (B0 + .12), p0 = [e, zt - .02], p1 = [0, zp + .04]; for (const [o0, o1, dz] of [[-.32, .1, .13]]) { cara('obj', [P(f, p0[0], o1, p0[1]), P(f, p1[0], o1, p1[1]), P(f, p1[0], o1, p1[1] + dz), P(f, p0[0], o1, p0[1] + dz)], null, REM); cara('obj', [P(f, p0[0], o0, p0[1] + dz), P(f, p1[0], o0, p1[1] + dz), P(f, p1[0], o1, p1[1] + dz), P(f, p0[0], o1, p0[1] + dz)], null, REM2); cara('obj', [P(f, p0[0], o0, p0[1]), P(f, p1[0], o0, p1[1]), P(f, p1[0], o1, p1[1]), P(f, p0[0], o1, p0[1])], null, REM); }
      /* cubierta del frontón, que muere contra la de la casa */ const zr = zt - .12 + .95, oc = -1 - (cum - 1) * Math.min(1, (zp - zt + .12) / .95); cara('fib', [P(f, e, -.32, zt + .06), P(f, 0, -.32, zp + .08), P(f, 0, oc, zp + .02), P(f, e, -1, zt - .1)], [0, 0, .5, 0, .5, 2, 0, .5], [.86, .84, .82]); void zr; }
    /* cubierta de fibrocemento a dos aguas, con el patio de luz cortado al fondo */
    const zr = zt + .83, za = zt - .12, xs = [izq, B0 + .5, L], pat = [D - 1.6, D], tn = [.92 + R() * .16, .95, .95], zAt = o => (o < cum ? lerp(za, zr, (o - 1) / (cum - 1)) : lerp(zr, za - .1, (o - cum) / (D - cum)));
    xs.slice(0, 2).forEach((x0, i) => { const x1 = xs[i + 1], fin = i ? pat[0] - (q.r === 3 ? 1.2 : 0) : D + (q.r === 0 || q.r === 3 ? .3 : 0); agua('fib', f, x0, x1, -1, -cum, za, zr, tn); agua('fib', f, x0, x1, -fin, -cum, zAt(fin), zr, tn); if (i) { const y0 = -fin, y1 = q.r === 3 ? -D + .5 : -D; pared('est', f, x0, x1, y0, z - .3, zAt(fin), CRE); dib(f0.length ? (a, o) => f(a, y0 - o) : f, 'esl', (x0 + x1) / 2 - .35, (x0 + x1) / 2 + .35, .03, z + 3.4, z + 4.9); for (const x of [x0, x1]) canto('est', f, x, y1, y0, z - .3, zAt(fin) - .05, CRE); piso('con', [f(x0, y0), f(x1, y0), f(x1, y1), f(x0, y1)], .24, 2, [.7, .7, .7], plano(ZI)); } });
    viga('obj', P(f, izq, -cum, zr + .03), P(f, L, -cum, zr + .03), .09, [.42, .41, .4]);
    { const x = 3.3 + R() * .3, o = -3.1, zq = zAt(3.1); caj('lad', f, x - .42, x + .42, o - .34, o + .34, zq - .2, zt + 1.05, [.95, .86, .8]); caj('obj', f, x - .32, x + .32, o - .26, o + .26, zt + 1.05, zt + 1.22, NEG); caj('obj', f, x - .52, x + .52, o - .44, o + .44, zt + 1.22, zt + 1.32, REM); }
    /* fondo: cara trasera hacia los linderos (en el bloque del centro las casas van espalda con espalda) */
    if (q.r === 0) { const b = (a, o) => f(a, -D - o); dib(b, R() < .5 ? 'tra' : 'tra2', izq, L, 0, z - .1, za - .05); } if (q.r === 3) { const b = (a, o) => f(a, -D - o); pared('est', b, izq, B0 + .5, 0, z - .6, za - .1, CRE); caj('est', b, B0 + .5, L, -.5, -.3, z - .6, z + 2.6, CRE); }
    /* farol junto al ventanal, medidor y número */
    caj('luz', f, L - .32, L - .2, oR + .06, oR + .18, z2 + 1.5, z2 + 1.72, U1); caj('obj', f, L - .34, L - .18, oR, oR + .2, z2 + 1.72, z2 + 1.78, NEG); caj('luz', f, -.12, .12, -3, -2.76, z1 - .06, z1 - .02, U1); caj('obj', f, 2.78, 2.94, oE, oE + .08, z + 1.45, z + 1.6, NEG);
    if (R() < .3) { const a = P(f, 4.2, -5, zAt(5)); viga('obj', a, [a[0], a[1], a[2] + .7], .025, GRI); const d = f(4.2, -5); cil('obj', d[0], d[1], zAt(5) + .6, zAt(5) + .75, .08, .38, 10, rgb('#c9cbcc'), 0); }
    if (R() < .46) { const c = f(0, -1.5), p = XY(...c), a = XY(...f(0, 0)), b = XY(...f(0, R() < .7 ? 1 : -1)); poner(p, [b[0] - a[0], b[1] - a[1]], ZI + .25, { corto: 1 }); SBAR.carros++; }
    if (q.i % 3 === 1) luces.push([...f(1.6, G0 - .5)]); SBAR.casas++;
  }
  /* medianeras de los testeros: ladrillo hasta la cumbrera, con remate de teja, pilastras blancas y ventanas en arco */
  const testero = (f, pts, z0, o) => { for (let i = 0; i + 1 < pts.length; i++) { const [a, h] = pts[i], [b, k] = pts[i + 1], [ex, ey] = ESC.lad; cara('lad', [P(f, a, 0, z0), P(f, b, 0, z0), P(f, b, 0, k), P(f, a, 0, h)], [a / ex, (z0 - ZI) / ey, b / ex, (z0 - ZI) / ey, b / ex, (k - ZI) / ey, a / ex, (h - ZI) / ey], [.97, .93, .88]); for (const y of [.09, -.25]) cara('obj', [P(f, a, y, h - .02), P(f, b, y, k - .02), P(f, b, y, k + .13), P(f, a, y, h + .13)], null, REM); cara('obj', [P(f, a, -.25, h + .13), P(f, b, -.25, k + .13), P(f, b, .09, k + .13), P(f, a, .09, h + .13)], null, REM2); }
    for (const [a, w] of o.pil) caj('est', f, a - w / 2, a + w / 2, 0, .1, z0, ZI + ALTO + .1, BLA); for (const a of o.arc) arco(f, 'arc', a, 1.7, .04, ZI + 2.9, 2.75, [rgb('#c78f66'), .16]); for (const a of o.esl || []) dib(f, 'esl', a - .35, a + .35, .04, ZI + 3.4, ZI + 5.2); for (const a of o.baj || []) arco(f, 'arc', a, 1.7, .04, ZI + .35, 2.2, [rgb('#c78f66'), .14]); };
  const E = ZI + ALTO + .28, K0 = E + .85;
  for (const [u, s] of [[104.5, 1], [.4, -1]]) testero(s > 0 ? norte(u + .05) : sur(u - .05), [[4.75, E], [10.4, K0], [16.1, E - .1], [22.9, K0], [28.95, E]], ZI - .3, { pil: [[4.9, .3], [9.4, .26], [16.1, .3], [24.4, .26], [28.8, .3]], arc: [7.1, 26.7], esl: [12.6, 20.2] });
  testero(norte(105.15), [[-26.8, E], [-18.6, K0], [-12, E]], ZI - .3, { pil: [[-26.6, .3], [-19.6, .26], [-12.2, .3]], arc: [-15.2], esl: [-22.4] }); testero(sur(13.25), [[-26.8, E], [-18.6, K0], [-12, E]], ZI - .3, { pil: [[-26.6, .3], [-12.2, .3]], arc: [-15.6], esl: [-22] });
  testero(norte(112.25), [[46, E], [51, K0], [57.9, E]], ZI - .4, { pil: [[46.2, .32], [49.4, .26], [53.4, .26], [57.7, .3]], arc: [47.8], esl: [51.4], baj: [47.8] }); testero(sur(-5.35), [[46, E], [51, K0], [57.9, E]], ZI - .3, { pil: [[46.2, .3], [57.7, .3]], arc: [49], esl: [53.6] });

  /* ── 3. el bloque de la avenida: locales abajo y dos pisos de apartamentos, blanco con fajas ocre ── */
  { const f = norte(114.7), b = sur(108.9), v0 = -26.7, v1 = 20.3, F = 5.8, H = ZI + 10.6, zs = v => GZ(117.5, v), N1 = ZI + 3.55, N2 = ZI + 6.75, E0 = -4.7, E1 = -2.1;   /* el hueco de la escalera */
    for (const [a0, a1] of [[v0, E0], [E1, v1]]) { pared('est', f, a0, a1, 0, ZI - 1.6, H, BLA); for (const a of [a0, a1]) canto('est', f, a, -F, 0, ZI - 1.6, H, BLA); pared('est', b, a0, a1, 0, ZI - .3, H, BLA); for (const z of [N1 - .22, N2 - .22, H - .95]) { caj('obj', f, a0, a1, 0, .12, z, z + .24, OCR); caj('obj', b, a0, a1, 0, .08, z, z + .2, OCR); } caj('obj', f, a0 - .05, a1 + .05, -F - .05, .08, H, H + .14, GRI); }
    agua('fib', f, v0 + .2, v1 - .2, -.2, -F + .2, H - .05, H - .35, [1.05, 1.08, 1.05]); canto('obj', b, v1, -.02, 0, N1, N1 + .1, OCR);
    /* escalera entre los dos cuerpos */ pared('est', f, E0, E1, -F + .4, ZI - .8, H, CRE); for (let k = 0; k < 3; k++) { const z = [ZI + .1, N1, N2][k]; caj('obj', f, E0, E1, -F + .4, -F + 1.7, z - .16, z, GRI); caj('obj', f, E0, E1, -1.4, -.1, z - .16, z, GRI); reja(f, E0, E1, -.12, z, z + 1); if (k < 2) for (let i = 0; i < 9; i++) caj('obj', f, E0 + .1, E1 - .1, -1.4 - (i + 1) * .3, -1.4 - i * .3, z + i * .19 - .05, z + (i + 1) * .19, SAR); } cara('obj', [P(f, E0, -F + .4, H), P(f, E1, -F + .4, H), P(f, E1, 0, H), P(f, E0, 0, H)], null, GRI);
    /* ventanas: seis por cuerpo y piso */
    for (const [a0, a1] of [[v0, E0], [E1, v1]]) { const n = 6, w = (a1 - a0) / n; for (let i = 0; i < n; i++) for (const z of [N1, N2]) { const c = a0 + (i + .5) * w; dib(f, ['vcoA', 'vcoB', 'vcoC', 'vcoB'][(R() * 4) | 0], c - 1, c + 1, .03, z + .75, z + 2.4); caj('obj', f, c - 1.08, c + 1.08, 0, .14, z + .66, z + .75, GRI); dib(b, ['vcoA', 'vcoB', 'vcoC'][(R() * 3) | 0], c - .8, c + .8, .03, z + .8, z + 2.15); } }
    /* locales y toldos */
    const LOC = [['l3', -26.3, 1], ['l3', -21.7, 1], ['l2', -17.1, 0], ['l0', -12.5, 0], ['l5', -8.9, 0], ['l4', -1.7, 1], ['l1', 2.7, 0], ['l2', 7.1, 0], ['l5', 11.5, 0], ['l1', 15.9, 0]];
    for (const [k, a, t] of LOC) { const w = k === 'l5' && a < 0 ? 3.9 : 4.2, z = zs(a + 2) + .27; dib(f, k, a, a + w, .04, z, z + 3.1); if (t) { const c = k === 'l3' ? rgb('#6a2320') : rgb('#b5432c'); cara('obj', [P(f, a, .06, z + 2.62), P(f, a + w, .06, z + 2.62), P(f, a + w, 1.9, z + 2.2), P(f, a, 1.9, z + 2.2)], null, c); cara('obj', [P(f, a, 1.9, z + 2.2), P(f, a + w, 1.9, z + 2.2), P(f, a + w, 1.9, z + 1.98), P(f, a, 1.9, z + 1.98)], null, c.map(q => q * .8)); } }
    /* la terraza del bar en la esquina occidental: cubierta de lámina, baranda roja y mesas */
    for (const a of [-28.4, -24.3, -19.4]) { const z = zs(a); caj('obj', f, a - .06, a + .06, 2.6, 2.72, z, z + 2.75, NEG); } cara('obj', [P(f, -28.6, 0, zs(-26) + 3.1), P(f, -19.2, 0, zs(-26) + 3.1), P(f, -19.2, 2.9, zs(-26) + 2.72), P(f, -28.6, 2.9, zs(-26) + 2.72)], null, rgb('#4d3a34')); for (const [a, c] of [[-28.4, -24.4], [-23, -19.4]]) { const z = zs(a) + .24; caj('obj', f, a, c, 2.62, 2.7, z + .85, z + .95, rgb('#a3282a')); reja(f, a, c, 2.66, z, z + .9, rgb('#a3282a')); }
    for (const a of [-27, -24.8, -21.6]) { const z = zs(a) + .24; caj('obj', f, a - .4, a + .4, 1, 1.8, z + .7, z + .75, rgb('#7a4a2c')); caj('obj', f, a - .05, a + .05, 1.35, 1.45, z, z + .7, NEG); for (const o of [.65, 2]) { caj('obj', f, a - .2, a + .2, o - .2, o + .2, z + .42, z + .47, rgb('#a3282a')); caj('obj', f, a - .03, a + .03, o - .03, o + .03, z, z + .42, NEG); } } }

  /* ── 4. la portería ── */
  { const f = norte(114.2), zg = GZ(114.2, 30) + .08, z0 = zg - .8, mx = 30, p0 = 26.5, p1 = 33.5, U = zg + 2.55, V1 = zg + 4.95, X = zg + 6.35;
    /* cuerpo bajo, retirado, y el volumen alto que vuela 35 cm */
    for (const [a0, a1] of [[p0, 32.25], [33.35, p1]]) pared('por', f, a0, a1, -.35, z0, U); for (const a of [p0, p1]) canto('por', f, a, -3.7, -.35, z0, U); pared('por', f, p0, p1, -3.7, z0, V1); pared('por', f, 32.25, 33.35, -.35, zg + 2.15, U); piso('con', rec(110.5, 117.8, 26.4, 33.6), .09, 2);
    pared('por', f, p0, p1, 0, U, V1); techo(f, p0, p1, -3.7, 0, U); for (const a of [p0, p1]) canto('por', f, a, -3.7, 0, U, V1); { const [ex, ey] = ESC.por; for (const o of [0, -3.7]) bz('por').tri(P(f, p0, o, V1), P(f, p1, o, V1), P(f, mx, o, X), [p0 / ex, V1 / ey, p1 / ex, V1 / ey, mx / ex, X / ey], U1); }
    caj('obj', f, p0, p1, 0, .06, U - .02, U + .16, TER);
    /* marcos blancos */ for (const a of [26.72, 30, 32.9]) caj('est', f, a - .13, a + .13, 0, .05, U + .16, V1 - .1, BLA); caj('est', f, p0, p1, 0, .055, V1 - .28, V1 - .06, BLA); for (const s of [[p0, 1], [p1, -1]]) { const k = (X - V1) / 3.5, q = d => [s[0] + s[1] * d, V1 + d * k]; cara('est', [P(f, q(.1)[0], .05, q(.1)[1] - .34), P(f, mx, .05, X - .38), P(f, mx, .05, X - .16), P(f, q(.1)[0], .05, q(.1)[1] - .1)], [0, 0, 1, 0, 1, .1, 0, .1], BLA); }
    for (const a of [26.7, 30, 32.12]) caj('est', f, a - .13, a + .13, -.35, -.3, z0, U, BLA); arco(f, 'semi', mx, 1.5, .06, V1 - .02, .75, [REM2, .2]);
    /* cubierta de teja con su alero de ladrillo de canto */ for (const s of [-1, 1]) { const e = mx + s * 3.85, k = (X - V1) / 3.5, ze = V1 - .35 * k; agua('teja', (a, o) => [114.2 + a, mx + s * o], -4, .3, 3.85, 0, ze + .16, X + .16); cara('obj', [P(f, e, .3, ze), P(f, mx, .3, X), P(f, mx, .3, X + .17), P(f, e, .3, ze + .17)], null, REM); cara('obj', [P(f, e, .3, ze), P(f, mx, .3, X), P(f, mx, -4, X), P(f, e, -4, ze)], null, REM); }
    /* ventana del vigilante, paso peatonal con su reja abierta y el saludo */ dib(f, 'vpbA', 30.35, 31.8, -.31, zg + .95, zg + 2.15); dib(f, 'bie', 32.25, 33.35, -.32, zg + 2.2, zg + 2.45); rejaL(f, 32.3, -1.45, -.4, zg, zg + 2.1); caj('obj', f, 31, 31.5, -.35, .1, zg + .15, zg + .5, rgb('#dcdcd8')); canto('est', f, 32.25, -3.7, -.35, zg - .3, U, CRE); dib(oeste(33.4), 'vpbB', 111, 112.6, .11, zg + 1, zg + 2.2); dib(sur(110.5), 'puer', 28, 28.95, .03, zg, zg + 2.1);
    /* portal: dos machones y la viga con el letrero */ const gA = 33.55, gB = 41.35, uG = 115.1, zp = GZ(uG, 37.5), fg = norte(uG); for (const [a0, a1] of [[gA, gA + .85], [gB - .05, gB + .8]]) { caj('por', fg, a0, a1, -.45, .45, zp - .6, zp + 5.2, [.92, .84, .82]); caj('obj', fg, a0 - .1, a1 + .1, -.55, .55, zp + 5.2, zp + 5.32, REM); caj('obj', fg, a0 - .18, a1 + .18, -.63, .63, zp + 5.32, zp + 5.44, rgb('#4d3830')); }
    caj('obj', fg, gA + .85, gB - .05, -.2, .2, zp + 4.1, zp + 5, rgb('#2b2c30')); dib(fg, 'let', gA + .87, gB - .07, .22, zp + 4.1, zp + 5);
    /* hojas del portón, abiertas hacia adentro, de copete curvo */ for (const [a, s] of [[gA + .95, 1], [gB - .15, -1]]) { const n = 7, L = 3.1, h = i => 2.25 + .45 * Math.sin(i / n * Math.PI * .5), q = i => [a + s * .12 * i / n, -.4 - L * i / n]; for (let i = 0; i < n; i++) { const [a0, o0] = q(i), [a1, o1] = q(i + 1); cara('reja', [P(fg, a0, o0, zp + .14), P(fg, a1, o1, zp + .14), P(fg, a1, o1, zp + h(n - i - 1)), P(fg, a0, o0, zp + h(n - i))], [i / n * 3.2, 0, (i + 1) / n * 3.2, 0, (i + 1) / n * 3.2, 1, i / n * 3.2, 1], NEG); viga('obj', P(fg, a0, o0, zp + h(n - i)), P(fg, a1, o1, zp + h(n - i - 1)), .035, NEG); } for (const z of [.14, 1.1]) viga('obj', P(fg, ...q(0), zp + z), P(fg, ...q(n), zp + z), .035, NEG); for (const i of [0, n]) viga('obj', P(fg, ...q(i), zp), P(fg, ...q(i), zp + h(n - i)), .045, NEG); }
    /* talanquera con el brazo arriba, cámara y aviso */ caj('obj', fg, gA + 1, gA + 1.4, .6, 1, zp - .1, zp + 1.15, HOJ); for (let k = 0; k < 10; k++) caj('obj', fg, gA + 1.15, gA + 1.23, 1, 1.06, zp + .9 + k * .52, zp + .9 + (k + 1) * .52, k % 3 === 2 ? rgb('#c0302a') : BLA); caj('obj', fg, gB - .35, gB - .05, .3, .42, zp + 3.2, zp + 3.34, BLA); dib(fg, 'tar', gA + .02, gA + .8, .47, zp + 1.4, zp + 1.92);
    /* pasos frente al portal: cebra blanca y azul, y la rampa amarilla con su triángulo blanco */ for (let k = 0; k < 9; k++) piso('pint', rec(116.1, 117.5, 34.6 + k * .74, 35 + k * .74), .135, 1, k & 1 ? rgb('#5a83b4') : BLA); piso('pint', rec(117.9, 119.9, 34.1, 41.3), .145, 1, AMA); piso('pint', [[117.95, 36.4], [117.95, 39.2], [119.5, 37.8]], .155, 1, BLA);
    /* tapia de ladrillo hasta el bloque, con marcos blancos, y el cuerpo blanco del arco que asoma detrás */ pared('por', f, 20.3, 26.5, -.3, z0 - .3, zg + 2.35); pared('por', f, 20.3, 26.5, -.5, z0 - .3, zg + 2.35); caj('por', f, 20.3, 25.2, -.5, -.3, zg + 2.35, zg + 2.95, [.85, .8, .8]); for (const a of [20.42, 23.2, 26.35]) caj('est', f, a - .13, a + .13, -.3, -.24, z0 - .3, zg + 2.35, BLA); caj('est', f, 20.3, 26.5, -.5, -.22, zg + 2.2, zg + 2.38, BLA);
    caj('est', f, 22.4, 25.4, -3.4, -.9, ZI, zg + 4.5, BLA); bz('est').tri(P(f, 22.4, -.9, zg + 4.5), P(f, 25.4, -.9, zg + 4.5), P(f, 23.9, -.9, zg + 5.15), null, BLA); for (const s of [-1, 1]) cara('teja', [P(f, 23.9 + s * 1.65, -.75, zg + 4.45), P(f, 23.9, -.75, zg + 5.2), P(f, 23.9, -3.5, zg + 5.2), P(f, 23.9 + s * 1.65, -3.5, zg + 4.45)], [0, 0, 0, .8, 1.2, .8, 1.2, 0], U1); arco(f, 'arc', 23.9, 1.3, -.87, zg + 2.7, 1.9);
    /* jardín del oriente: reja negra entre machones de ladrillo */ const fr = norte(116.5); for (let i = 0; i <= 6; i++) { const a = 42.6 + i * 2.5, z = GZ(116.5, a); caj('por', fr, a - .2, a + .2, -.2, .2, z - .4, z + 1.95); caj('obj', fr, a - .26, a + .26, -.26, .26, z + 1.95, z + 2.05, REM); if (i < 6) { caj('por', fr, a + .2, a + 2.3, -.1, .1, z - .4, z + .5); reja(fr, a + .2, a + 2.3, 0, z + .5, z + 1.8); } } for (let u = 112.4; u < 116.3; u += 1.3) { const z = GZ(u, 57.9); caj('por', este(57.9), u, u + 1.3, -.1, .1, z - .5, z + .5); reja(este(57.9), u, u + 1.3, 0, z + .5, z + 1.8); }
    /* macetas de barro con su mata */ for (const [u, v] of [[117.2, 42.6], [117.2, 32.6]]) { const z = GZ(u, v) + .1; cil('obj', u, v, z, z + .62, .36, .52, 14, BAR); cil('obj', u, v, z + .62, z + .98, .52, .44, 14, BAR); const p = XY(u, v); for (let k = 0; k < 9; k++) { const a = k * .7, q = [p[0] + Math.cos(a) * .75, p[1] + Math.sin(a) * .75]; bz('obj').tri([p[0] + Math.cos(a + 1.5) * .1, p[1] + Math.sin(a + 1.5) * .1, z + .95], [p[0] - Math.cos(a + 1.5) * .1, p[1] - Math.sin(a + 1.5) * .1, z + .95], [q[0], q[1], z + 1.5 + (k % 3) * .15], null, VER); } }
    luces.push([112.5, 33.9], [113, 42.4]); }

  /* ── 5. la zona social: piscina, vestier, salón y quiosco ── */
  { const DK = [[-10.8, 39.9], [-10.8, 54.9], [-18, 54.9], [-18, 57.4], [-24.4, 57.4], [-24.4, 41], [-23.9, 40.6], [-18.5, 35.2]], circ = (u, v, r) => Array.from({ length: 18 }, (_, i) => [u + Math.cos(i / 18 * 6.2832) * r, v + Math.sin(i / 18 * 6.2832) * r]), PG = rec(-18, -12.7, 42.2, 51.9), NI = [[-18.7, 45.2], [-18.7, 42.4], [-20.1, 41], [-22.3, 40.8], [-22.4, 45.2]], JA = circ(-17.6, 40.1, 1), z = ZP + .28;
    piso('bal', DK, 0, 1.8, [1.1, 1.12, 1.1], plano(z), [PG, NI, JA]); const orilla = (L, w, zz, col, k) => L.forEach((a, i) => { const b = L[(i + 1) % L.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; caj(k || 'obj', (s, o) => [a[0] + t[0] * s - t[1] * o, a[1] + t[1] * s + t[0] * o], -w, l + w, -w, w, zz[0], zz[1], col); });
    orilla(DK, .13, [ZP - .9, z + .1], [.95, .86, .84], 'por'); for (const [L, h] of [[PG, 1.3], [NI, .5], [JA, .6]]) { orilla(L, .14, [z - .06, z + .05], CLA); piso('agua', L, 0, 1.28, null, plano(z - .14)); L.forEach((a, i) => { const b = L[(i + 1) % L.length], p = XY(...a), q = XY(...b); cara('obj', [[...p, z - .3], [...q, z - .3], [...q, z], [...p, z]], null, rgb('#7cc3d8')); }); void h; }
    /* gradas de la entrada, por el parqueadero, y su reja */ for (let k = 0; k < 4; k++) caj('obj', norte(-10.8), 45.4, 47.4, k * .32, (k + 1) * .32, ZI - .2, z - k * .24, SAR); const fd = norte(-10.8); for (const [a, b] of [[40, 45.3], [47.5, 54.8]]) reja(fd, a, b, 0, z + .1, z + 1.15); dib(norte(-10.75), 'pis', 47.7, 49.2, .02, z + .35, z + 1.05); for (const [a, b] of [[DK[7], DK[0]], [DK[6], DK[7]], [DK[5], DK[4]]]) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; if (b === DK[4]) continue; reja((s, o) => [a[0] + t[0] * s - t[1] * o, a[1] + t[1] * s + t[0] * o], 0, l, 0, z + .1, z + 1.15); }
    /* escalerilla, asoleadoras y parasoles */ for (const v of [43.4, 43.9]) { viga('luz', [...XY(-12.5, v), z], [...XY(-12.5, v), z + .8], .025, GRI); viga('luz', [...XY(-12.5, v), z + .8], [...XY(-13, v), z + .75], .025, GRI); viga('luz', [...XY(-13, v), z + .75], [...XY(-13, v), z - .3], .025, GRI); }
    for (const v of [47.6, 49.2, 50.8, 53.4]) { const f = norte(-20.6); caj('obj', f, v - .3, v + .3, -.9, .5, z + .28, z + .34, BLA); cara('obj', [P(f, v - .3, .5, z + .34), P(f, v + .3, .5, z + .34), P(f, v + .3, 1.05, z + .8), P(f, v - .3, 1.05, z + .8)], null, BLA); for (const o of [-.8, .4]) caj('obj', f, v - .28, v + .28, o - .03, o + .03, z, z + .28, GRI); }
    for (const [u, v, c] of [[-20.9, 48.4, '#f1efe8'], [-20.9, 52.2, '#2f77b5'], [-22.2, 55.6, '#f1efe8']]) { viga('obj', [...XY(u, v), z], [...XY(u, v), z + 2.5], .03, GRI); cil('obj', u, v, z + 2.05, z + 2.55, 1.45, .05, 8, rgb(c), 0); }
    /* vestier contra el lindero */ const f = oeste(55.05); caj('est', f, -17.9, -10.2, -2.9, 0, ZI - .4, z + 2.5, BLA); dib(f, 'ves', -16.8, -11.6, .03, z, z + 2.55); agua('teja', f, -18.2, -9.9, .5, -3, z + 2.45, z + 3.3); for (const a of [-17.9, -10.2]) bz('est').tri(P(f, a, 0, z + 2.5), P(f, a, -2.9, z + 2.5), P(f, a, -2.9, z + 3.25), null, BLA);
    /* salón social: ventanales a la piscina, corredor y cubierta de teja a dos aguas */ const s = norte(-25.2), a0 = 48.8, a1 = 56.2, F = 10.4, zs = z, H = zs + 3, C = (a0 + a1) / 2, X = zs + 4.7; for (const a of [a0, a1]) canto('est', s, a, -F, 0, ZP - .8, H, CRE); for (const o of [0, -F]) { pared('est', s, a0, a1, o, ZP - .8, H, CRE); bz('est').tri(P(s, a0, o, H), P(s, a1, o, H), P(s, C, o, X), null, CRE); } dib(s, 'soc', C - 3.1, C + 3.1, .03, zs, zs + 3); dib(oeste(a0), 'soc', -34, -27.8, .03, zs, zs + 3); arco(s, 'semi', C, 1.4, .04, H + .25, .7, [REM2, .14]);
    for (const q of [-1, 1]) { agua('teja', (a, o) => [-25.2 + a, C + q * o], -F - .4, 1.6, a1 - C + .6, 0, H - .22, X + .08); } for (const a of [a0 + .1, C - 1.6, C + 1.6, a1 - .1]) caj('est', s, a - .12, a + .12, 1.15, 1.39, zs - .5, H + (1.7 * (1 - Math.abs(a - C) / (a1 - C + .6))) - .25, BLA); piso('con', rec(-25.2, -23.5, a0, a1), 0, 2, null, plano(z + .01)); viga('obj', P(s, C, 1.6, X + .1), P(s, C, -F - .4, X + .1), .1, REM);
    /* quiosco y plazoleta del prado occidental */ const q0 = 6.6, w0 = -12, zk = GZ(q0, w0) + .1; piso('con', rec(q0 - 2.1, q0 + 2.1, w0 - 2.1, w0 + 2.1), .1, 2); for (const [a, b] of [[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5]]) cil('obj', q0 + a, w0 + b, zk, zk + 2.4, .08, .08, 7, rgb('#7a4a2c'), 0); for (let k = 0; k < 4; k++) { const S = [[-2, -2], [2, -2], [2, 2], [-2, 2]], a = S[k], b = S[(k + 1) % 4], p = XY(q0 + a[0], w0 + a[1]), r = XY(q0 + b[0], w0 + b[1]), c = XY(q0, w0); bz('teja').tri([...p, zk + 2.3], [...r, zk + 2.3], [...c, zk + 3.3], [0, 0, 1.6, 0, .8, 1], [1.5, 1.7, 1.5]); } caj('obj', norte(q0), w0 - .5, w0 + .5, -.5, .5, zk + .7, zk + .76, GRI); cil('obj', q0, w0, zk, zk + .7, .12, .12, 8, GRI); for (const b of [-1.05, 1.05]) caj('obj', norte(q0), w0 + b - .18, w0 + b + .18, -.6, .6, zk + .38, zk + .45, rgb('#8a5a35'));
    piso('con', rec(-1.6, 1.2, -20.6, -16), .1, 2); piso('con', [[.2, -16], [.2, -7.6], [-.8, -7.6], [-.8, -16]], .1, 2); for (const v of [-19.6, -17]) { const zb = GZ(0, v) + .1; caj('obj', norte(0), v - .75, v + .75, -.22, .22, zb + .4, zb + .47, rgb('#8a5a35')); for (const a of [-.6, .6]) caj('obj', norte(0), v + a - .05, v + a + .05, -.2, .2, zb, zb + .4, NEG); }
    luces.push([-11.4, 39.2], [-19.4, 53.6], [-25.8, 46.8], [2.6, -9.4], [-11.3, 20], [-11.3, 3]); }

  /* ── 6. linderos ── */
  { const muro = (L, h, col, k) => { for (let i = 0; i + 1 < L.length; i++) { const a = L[i], b = L[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = Math.max(1, Math.ceil(l / 6)); for (let j = 0; j < n; j++) { const s0 = l * j / n, s1 = l * (j + 1) / n, f = (s, o) => [a[0] + t[0] * s - t[1] * o, a[1] + t[1] * s + t[0] * o], z = Math.max(GZ(...f(s0, 0)), GZ(...f(s1, 0))), zb = Math.min(...[-1.5, 1.5].flatMap(o => [GZ(...f(s0, o)), GZ(...f(s1, o))])) - .5; if (k === 'malla') { viga('obj', P(f, s0, 0, zb), P(f, s0, 0, z + 2.1), .05, GRI); reja(f, s0, s1, 0, z, z + 2, rgb('#8d9396')); } else { caj(k || 'est', f, s0, s1, -.1, .1, zb, z + h, col); caj('obj', f, s0, s1, -.14, .14, z + h, z + h + .08, REM); } } } };
    muro([[13.3, -28.4], [108.9, -28.5]], 2.5, CRE); muro([[108.9, -28.5], [114.4, -28.5]], 2.5, CRE); muro([[-10, 58.15], [112.3, 58.15]], 2.6, [.96, .9, .86], 'lad'); muro([[13.3, -28.4], [12.6, -25], [-2, -24.8]], 2.2, CRE); muro([[-2, -24.8], [-11.6, -9], [-12.8, 6], [-20, 24], [-20.4, 33]], 2, null, 'malla'); muro([[-37, 58.1], [-10, 58.1]], 2.4, CRE); muro([[-36, 47.6], [-37, 58.1]], 2.2, CRE); }

  /* ── 7. faroles, carros sueltos y piezas fijas de la calle ── */
  for (const [u, v] of luces) { const z = GZ(u, v), p = XY(u, v); viga('obj', [...p, z], [...p, z + 3.3], .04, NEG); cil('obj', u, v, z, z + .3, .1, .07, 8, NEG, 0); cil('luz', u, v, z + 3.3, z + 3.72, .11, .15, 9, U1); cil('obj', u, v, z + 3.72, z + 3.8, .19, .1, 9, NEG); const r = 4.6, q = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, b]) => { const e = XY(u + a, v + b); return [e[0], e[1], gz(e[0], e[1]) + .17]; }); if (u < 104) cara('haz', q, null, U1); }
  const carro = (u, v, du, dv) => { const p = XY(u, v), q = XY(u + du, v + dv); poner(p, [q[0] - p[0], q[1] - p[1]], ZI + .1); SBAR.carros++; };
  carro(-8.1, 3.5, 1, 0); carro(-8.1, 24.3, 1, 0); carro(-8, 29.4, -1, 0); carro(-8.1, 11.3, -1, 0); carro(70.5, -6.3, 1, 0); carro(44, 35.2, -1, 0); carro(4, -6.3, 1, 0); carro(106.9, -17, 0, 1); carro(106.9, -9, 0, 1);
  for (const [u, v] of [[88, -3.8], [40, -3.8], [68, 37.5], [14, 37.5], [106.6, 12]]) { const L = Array.from({ length: 14 }, (_, i) => [u + Math.cos(i / 14 * 6.2832) * .34, v + Math.sin(i / 14 * 6.2832) * .34]); piso('pint', L, .135, 1, rgb('#6f6d66')); }

  for (const [k, B] of BF) { const m = B.mesh(M[k], SOMBRA.has(k), k === 'haz' ? 3 : 0); if (!m) continue; m.name = 'sb-' + k; m.userData.lejos = LEJOS[k] || 3000; if (k === 'haz') m.receiveShadow = false; SBAR.tri += B.i.length / 3; g.add(m); }
  G.scene.add(g); SBAR.group = g; SBAR.ready = true;
}
