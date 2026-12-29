/* Conjunto residencial Coomnes (Transversal 21 n.º 26-95, barrio Milán, Dosquebradas), espacio por espacio.

   De dónde sale cada cosa:
   · plantas de las hileras, de los dos bloques y de las casas del fondo: OpenStreetMap (milandata.js);
   · qué hay en cada sitio: la foto de satélite (patio de adoquín con sus dos filas de carros, patio de gravilla detrás de los bloques,
     plazoleta redonda de ladrillo, cubierta clara junto a ella, caseta y quiosco del extremo occidental, franja de patios entre las
     dos hileras del norte, terrazas de la hilera de la calle);
   · cómo es por fuera: la vista de calle de la Transversal 21. Reja negra sobre murete de ladrillo con albardilla; portón de dos
     hojas con arco, machones verdes y faroles; portería crema y verde con la dirección en letras doradas; andén de concreto; palmas
     areca al sur; árboles de hoja menuda, macollas de duranta y bahía de adoquín al norte; paradero;
   · cómo es por dentro: las fotos de visitantes de la ficha del conjunto. Rótulo de ladrillo «CR Coomnes» en hierro; casas de dos
     pisos color crema con bóveda verde compartida por parejas, balcón de antepecho verde y tubo blanco, ventanas bajas con reja
     blanca y puerta en nicho de arco; parqueadero de adoquín con rayas amarillas; bloques de cinco pisos de bloque pintado, con
     franjas de ventana y antepecho verde y la escalera rayada de verde; hilera de la calle de tres pisos, blanca, con portones de
     madera, balcones de forja, terraza retranqueada bajo teja de barro y franjas verdes; plazoleta con bancas y setos, sardinel
     amarillo e hilera de franja y cornisa verdes con faldón de fibrocemento.
   La calle del frente: el mapa la trae como terraplén del puente de la quebrada, 1,4 m sobre el relieve y con pretil macizo; en la vista
   de calle va a ras del portón. Aquí baja en rampa desde el puente, pierde el pretil de este lado y el conjunto se enrasa con ella sobre
   una plataforma con muros de contención (el relieve de 30 m cae hacia el sur y el occidente más de lo que se ve en el sitio).
   Aproximado: la fachada norte de la hilera del norte (se viste como su gemela), las traseras y los costados que no salen en ninguna
   foto, las casas del fondo que no dan a la plazoleta (de planta suelta, con la misma franja y cornisa), la cubierta clara de la
   plazoleta (se deja como cobertizo), el cerramiento del norte, el occidente y el sur, el reparto de terrazas de la hilera de la
   calle casa por casa, y la caseta de servicio y el quiosco del occidente, que van unos 3 m más al oriente de su sitio porque el
   mapa trae el bloque vecino más ancho de lo que es. */
import * as THREE from 'three';
import { W, gz } from '../world.js';
import { TRK } from './trackgfx.js';
import { G } from './scene.js';
import { tex } from './landmarks.js';
import { box, cyl } from './victoria.js';
import { Obra, Mascara, caja, areaP, bbox, dentro, dlinea, dseg, hash, rnd, suelo } from './bloques.js';
import { MILAN } from './milandata.js';
import { arbol } from './arboles.js';
import { detalle, vidriera, relieve, liston, balconcillo, barandal, barra, tronco, porton, pilar, farolNegro, farolPie, aplique, matera as maceta, posteLuz, cables, carro, PINTURA, TAXI as AMARILLO } from './coomnesdet.js';

let DT = null;   /* el detalle en relieve de la obra que se está levantando (coomnesdet.js) */

export const COO = { ready: false, tri: 0, carros: 0, casas: 0 };

/* ───────── qué planta es qué (número de OSM) ───────── */
const ID = n => 1552340000 + n;
const H_CALLE = ID(674), H_NORTE = ID(678), H_PARQ = ID(677), H_PLAZA = ID(670), BLO = [ID(675), ID(676)], CUARTO = ID(673), TOLDO = ID(656);
const FONDO = [669, 668, 657, 665, 666, 660, 655, 667, 661, 672, 664, 654, 659, 663, 671, 653, 662, 658].map(ID);
export const COO_IDS = new Set([H_CALLE, H_NORTE, H_PARQ, H_PLAZA, CUARTO, TOLDO].concat(BLO, FONDO));
export const COO_PARQ = 1452387827;

/* ───────── trazado ───────── */
const ZP = 1434.75;                                              /* cota del conjunto: la de la calle frente al portón */
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* un lado de a a b: s a lo largo, e hacia la derecha (el exterior, en una planta antihoraria) */
export function lado(a, b) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [d[1], -d[0]]; return { a, b, L, d, n, pt: (s, e) => [a[0] + d[0] * s + n[0] * (e || 0), a[1] + d[1] * s + n[1] * (e || 0)] }; }
const tira = (F, s0, s1, e0, e1) => [F.pt(s0, e0), F.pt(s0, e1), F.pt(s1, e1), F.pt(s1, e0)];
/* la cara de una planta que mira hacia dir (entre las largas) */
function cara(P, dir) { let m = 0, best = null; const n = P.length; for (let k = 0; k < n; k++) m = Math.max(m, Math.hypot(P[(k + 1) % n][0] - P[k][0], P[(k + 1) % n][1] - P[k][1])); for (let k = 0; k < n; k++) { const F = lado(P[k], P[(k + 1) % n]); if (F.L < m * .6) continue; const q = F.n[0] * dir[0] + F.n[1] * dir[1]; if (!best || q > best.q) best = { q, F }; } return best.F; }
/* la reja del oriente: s metros hacia el norte desde la esquina de la hilera, e metros hacia la calle */
const FE = [.1568, .9876], FN = [.9876, -.1568], A0 = [5109.96, 4966.97];
const rj = (s, e) => [A0[0] + FE[0] * s + FN[0] * (e || 0), A0[1] + FE[1] * s + FN[1] * (e || 0)];
const S_SE = -11.95, S_NE = 87, PUERTA = [53.7, 60.3], PEATON = [60.55, 61.95], PORT = [62.1, 65.4];
const RJ = lado(rj(0), rj(10));
/* lindero (antihorario): reja al oriente y al norte; tapia contra el bloque vecino al occidente y por detrás de las casas al sur */
const PER = [rj(S_SE), rj(S_NE), [5053.6, 5064], [5045, 5015], [5055.5, 5013], [5048.7, 4970.1], [5093.6, 4963], [5094.5, 4957.4]];
const PERX = [rj(S_SE, 3), rj(S_NE, 3)].concat(PER.slice(2));
export const enCoomnes = (x, y) => dentro(x, y, PER);
/* los tres suelos duros: el patio de adoquín (con las bahías de visitantes junto a la portería), el de gravilla con su callejón y la
   placa de concreto sobre la que están las casas del fondo */
const PATIO_N = [[5053.6, 5031.3], [5062.6, 5029.7], [5064.4, 5023.3], [5100.6, 5018.1], [5104.2, 5017.8], rj(53.3, -13.5), rj(60.7, -13.5), rj(60.7, -3.3), rj(65.4, -3.3), rj(65.4, -9.2), [5110.42, 5032.07], [5063.93, 5038.45], [5062.6, 5044], [5055.4, 5044.6], [5053.9, 5034.6]];
const PATIO_S = [[5066.3, 5002.6], [5081, 5000.6], [5081.4, 4998.4], [5096.6, 4997], [5100, 4996.6], [5103.2, 5017.8], [5100.7, 5018], [5099.5, 5007.5], [5065.6, 5012.9]];
const PLACA_S = [[5050, 4970.4], [5094, 4963.6], [5095.6, 4968.9], [5100.2, 4996.5], [5081.4, 4998.4], [5081.1, 5000.5], [5076.6, 5000.6], [5074.8, 4989.6], [5064.2, 4991.3], [5052.9, 4993]];
/* marcos de las cuatro hileras: F el frente (s a lo largo, e hacia fuera) y Wd el fondo */
let MK = null;
function marcos() {
  if (MK) return MK; const E = new Map(MILAN.edif.map(o => [o.id, o.P])), P7 = E.get(H_PARQ), P8 = E.get(H_NORTE), P4 = E.get(H_CALLE), P0 = E.get(H_PLAZA); if (!P7 || !P8 || !P4 || !P0) return null;
  MK = { E, F7: cara(P7, [0, -1]), W7: caja(P7).W, F8: cara(P8, [0, 1]), W8: 7.6, F4: cara(P4, [1, 0]), W4: caja(P4).W, F0: cara(P0, [1, 0]), W0: caja(P0).W }; return MK;
}

/* ───────── la calle del frente ─────────
   El mapa trae este tramo como terraplén del puente de la quebrada: 1,4 m sobre el relieve de punta a punta y con pretil macizo a los dos
   lados. En la vista de calle va a ras del portón, con andén y zona verde. Aquí se deja en rampa desde el puente hasta quedar a nivel
   (prepCoomnes), sin pretil del lado del conjunto, y la plataforma de Coomnes se enrasa con la calzada. */
const CN = [5135, 5051], CS = [5120, 4969], LC = Math.hypot(CS[0] - CN[0], CS[1] - CN[1]), DR = [(CS[0] - CN[0]) / LC, (CS[1] - CN[1]) / LC], WR = [DR[1], -DR[0]], SUBE = 1.4, HWC = 3.5, NQ = Math.ceil(LC / 10);
const tCalle = (x, y) => ((x - CN[0]) * DR[0] + (y - CN[1]) * DR[1]) / LC, oCalle = (x, y) => (x - CN[0]) * WR[0] + (y - CN[1]) * WR[1];   /* fracción de norte a sur y metros al occidente del eje */
const zNudo = q => { const f = q / NQ; return gz(CN[0] + (CS[0] - CN[0]) * f, CN[1] + (CS[1] - CN[1]) * f) + SUBE * f + .09; };
const zCalle = t => { const f = clamp(t, 0, 1) * NQ, q = Math.min(NQ - 1, f | 0); return lerp(zNudo(q), zNudo(q + 1), f - q); };   /* cota de la calzada, como la tiende city.js: plana entre puntos cada 10 m */
const S_PTE = 3.6, S_F0 = -5, S_F1 = S_NE + 4;   /* el frente: al sur de S_PTE ya es el puente; en las puntas el suelo vuelve al relieve */
/* metros de la reja al borde de la zona verde: la calzada (o el pretil del puente) queda 30 cm más allá */
const borde = s => { const p = rj(s); return Math.max(2.5, s >= S_PTE ? oCalle(p[0], p[1]) - HWC - .12 : (p[0] - CS[0]) * -.9683 + (p[1] - CS[1]) * .2499 - 4); };
/* la plataforma: plana dentro del lindero; en el frente va de la reja a la cota de la calzada */
function plataforma(x, y, z) {
  if (dentro(x, y, PER)) return ZP;
  const dx = x - A0[0], dy = y - A0[1], e = dx * FN[0] + dy * FN[1]; if (e < 0) return z; const s = dx * FE[0] + dy * FE[1]; if (s < S_F0 || s > S_F1) return z;
  const E = borde(s); if (e > E) return z;
  let h = lerp(ZP, zCalle(tCalle(x, y)) - .1, clamp((e - 1) / (E - 1), 0, 1));
  if (s < S_PTE) { const w = clamp((s - S_F0) / (S_PTE - S_F0), 0, 1); h = lerp(z, h, w * w * (3 - 2 * w)); } else if (s > S_NE) h = lerp(h, z, (s - S_NE) / 4);
  return h;
}

/* ───────── colores (los muros llevan un solo estuco y el color va en cada paño) ───────── */
const rgb = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const C = { crema: rgb('#d3c8ab'), blanco: rgb('#efe9dc'), hueso: rgb('#e4dcc8'), verde: rgb('#5f7f5d'), verdeP: rgb('#4c6650'), verdeO: rgb('#4a6550'), verdeC: rgb('#7ea57c'), gris: rgb('#a3a199'), amar: rgb('#e2b318'), bloque: rgb('#ebe9e0'), cremaP: rgb('#cfc4a8'), lomo: [.5, .5, .51], techo: [.66, .66, .67] };
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
export const CURSIVA = '"Brush Script MT", "Segoe Script", "Lucida Handwriting", "URW Chancery L", "Z003", cursive', PALO = 'Arial, Helvetica, sans-serif';

/* ───────── calcas: puertas, ventanas y letreros, cada uno a su tamaño real, con su luz de noche ───────── */
export class Lienzo {
  constructor(w, h) { const mk = () => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; }; this.w = w; this.h = h; this.cv = mk(); this.ce = mk(); this.c = this.cv.getContext('2d'); this.e = this.ce.getContext('2d'); this.e.fillStyle = '#000'; this.e.fillRect(0, 0, w, h); this.x = 3; this.y = 3; this.rh = 0; this.R = {}; this.m = {}; }
  /* k: nombre; wm × hm: tamaño en metros; ppm: puntos por metro */
  add(k, wm, hm, ppm, draw) {
    const w = Math.round(wm * ppm), h = Math.round(hm * ppm); if (this.x + w + 3 > this.w) { this.x = 3; this.y += this.rh + 6; this.rh = 0; } if (this.y + h + 3 > this.h) console.warn('coomnes: no cabe la calca', k);
    for (const c of [this.c, this.e]) { c.save(); c.translate(this.x, this.y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); } draw(pintor(this.c, this.e, w, h, wm, hm)); this.c.restore(); this.e.restore();
    const ex = .6 / this.w, ey = .6 / this.h; this.R[k] = [this.x / this.w + ex, 1 - (this.y + h) / this.h + ey, (this.x + w) / this.w - ex, 1 - this.y / this.h - ey]; this.m[k] = [wm, hm]; this.x += w + 6; this.rh = Math.max(this.rh, h);
  }
  uv(k, vuelta) { const r = this.R[k]; return vuelta ? [r[2], r[1], r[0], r[1], r[0], r[3], r[2], r[3]] : [r[0], r[1], r[2], r[1], r[2], r[3], r[0], r[3]]; }
  mat(noche) { const t = new THREE.CanvasTexture(this.cv), e = new THREE.CanvasTexture(this.ce); t.colorSpace = e.colorSpace = THREE.SRGBColorSpace; t.anisotropy = e.anisotropy = 16; const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: e, emissive: 0xffffff, emissiveIntensity: 0, roughness: .85, metalness: 0, side: THREE.DoubleSide, alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); m.userData.night = noche; return m; }
}
/* pincel en metros sobre una calca de Wm × Hm (y desde abajo): c color, e luces */
function pintor(c, e, w, h, Wm, Hm) {
  const sx = w / Wm, sy = h / Hm, X = x => x * sx, Y = y => h - y * sy, r = (k, x, y, a, b, col) => { k.fillStyle = col; k.fillRect(x * sx, h - (y + b) * sy, a * sx, b * sy); };
  return { c, e, Wm, Hm, sx, sy, X, Y, r: (x, y, a, b, col) => r(c, x, y, a, b, col), luz: (x, y, a, b, col) => r(e, x, y, a, b, col), rr: (x, y, a, b, col) => { r(c, x, y, a, b, col); r(e, x, y, a, b, '#000'); },
    grad(x, y, a, b, c0, c1) { const g = c.createLinearGradient(0, Y(y + b), 0, Y(y)); g.addColorStop(0, c0); g.addColorStop(1, c1); c.fillStyle = g; c.fillRect(X(x), Y(y + b), a * sx, b * sy); },
    linea(x0, y0, x1, y1, col, gr) { c.strokeStyle = col; c.lineWidth = Math.max(1, gr * sx); c.beginPath(); c.moveTo(X(x0), Y(y0)); c.lineTo(X(x1), Y(y1)); c.stroke(); },
    aro(x, y, rad, col, gr) { c.strokeStyle = col; c.lineWidth = Math.max(1, gr * sx); c.beginPath(); c.arc(X(x), Y(y), rad * sx, 0, 6.2832); c.stroke(); },
    texto(t, x, y, alto, col, estilo, familia) { c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = estilo + ' ' + Math.round(alto * sy) + 'px ' + familia; c.fillText(t, X(x), Y(y)); } };
}
function calcas() {
  const A = new Lienzo(2048, 2048), R = rnd(8642), Q = 150, LZ = ['#ffd9a0', '#ffe2b4', '#ffcc88', '#dfe9ff'], N = '#141414';
  const CORT = ['rgba(226,222,212,.9)', 'rgba(196,184,160,.9)', 'rgba(112,96,84,.92)', 'rgba(52,74,112,.9)', 'rgba(104,78,54,.94)', 'rgba(122,58,52,.9)'];
  const vidrio = (P, x, y, a, b, o) => { o = o || {}; P.grad(x, y, a, b, '#26323a', '#56666c'); if (o.cort >= 0) { const lleno = o.lleno || R() < .3, cw = lleno ? a : a * (.4 + R() * .2), cx = lleno || R() < .5 ? x : x + a - cw; P.r(cx, y, cw, b, CORT[o.cort]); for (let q = cx + .05; q < cx + cw - .01; q += .085) P.r(q, y, .018, b, 'rgba(60,55,45,.15)'); } if (o.luz) P.luz(x, y, a, b, o.luz); P.r(x, y + b - .045, a, .045, 'rgba(0,0,0,.3)'); };
  const barrotes = (P, x, y, a, b, paso) => { for (let q = x + paso / 2; q < x + a; q += paso) P.rr(q - .011, y, .022, b, N); for (const f of [.12, .5, .88]) P.rr(x, y + b * f - .014, a, .028, N); };
  const rejaBlanca = (P, x, y, a, b) => { const col = '#f6f5ee', n = Math.round(a / .24); for (let k = 0; k <= n; k++) P.rr(x + (a - .026) * k / n, y, .026, b, col); for (const f of [0, .26, .74, 1]) P.rr(x, y + (b - .028) * f, a, .028, col); for (let k = 0; k < n; k++) { const x0 = x + a * k / n, x1 = x + a * (k + 1) / n; P.linea(x0, y + b * .26, x1, y + b * .74, col, .022); P.linea(x1, y + b * .26, x0, y + b * .74, col, .022); } };
  const madera = (P, x, y, a, b, n, o) => { P.r(x, y, a, b, '#1f1d1b'); const pw = (a - .055 * (n + 1)) / n; for (let k = 0; k < n; k++) vidrio(P, x + .055 + k * (pw + .055), y + .055, pw, b - .11, o); if (o.trav) P.r(x, y + b * .74, a, .05, '#1f1d1b'); };
  const balconcillo = (P, x, y, a, b) => { P.rr(x, y, a, .035, N); P.rr(x, y + b - .035, a, .035, N); const n = Math.round(a / .17); for (let k = 0; k <= n; k++) P.rr(x + (a - .02) * k / n, y, .02, b, N); for (let k = 0; k < n; k++) { const cx = x + a * (k + .5) / n; P.aro(cx, y + b * .36, .055, N, .016); P.aro(cx, y + b * .7, .04, N, .016); } };
  const puerta = (P, col) => { const a = P.Wm, b = P.Hm; P.r(0, 0, a, b, '#cfccc0'); P.r(.05, 0, a - .1, b - .05, col); P.r(.13, b * .55, a - .26, b * .34, 'rgba(0,0,0,.17)'); P.r(.13, .14, a - .26, b * .33, 'rgba(0,0,0,.17)'); P.r(a - .2, b * .47, .06, .06, '#c9b27a'); };
  const ladrillo = (P, x, y, a, b) => { P.r(x, y, a, b, '#8c8478'); const cs = ['#a4553a', '#9b4d34', '#ad5d40', '#964a31', '#a8583c']; for (let j = 0, yy = y; yy < y + b; j++, yy += .075) for (let xx = x - (j & 1) * .11; xx < x + a; xx += .22) { const x0 = Math.max(x, xx) + .006, wd = Math.min(xx + .214, x + a) - x0; if (wd > .01) P.r(x0, yy + .006, wd, .063, cs[(R() * 5) | 0]); } };
  const pisoBloque = (P, ct, lz) => { const a = P.Wm, V = '#5b7f5c'; P.r(0, 0, a, .95, V); P.r(0, 2.2, a, .55, V); for (let k = 0; k < 26; k++) P.r(R() * a, R() * 2.75, .02 + R() * .04, .1 + R() * .5, 'rgba(14,34,20,.14)'); P.r(0, .9, a, .05, '#cfcdc2'); P.r(0, .95, a, 1.25, '#c9cccc'); const n = a > 1 ? 2 : 1, pw = (a - .05 * (n + 1)) / n; for (let q = 0; q < n; q++) vidrio(P, .05 + q * (pw + .05), 1, pw, 1.15, { cort: ct, luz: lz }); };
  /* — casas de bóveda: ventana de aluminio del segundo piso, ventana baja con reja blanca, puerta-ventana del balcón, puerta en nicho — */
  [[0, 0], [2, LZ[0]], [3, LZ[3]]].forEach(([ct, lz], k) => A.add('va' + (k + 1), 1.5, 1.3, Q, P => { P.r(0, 0, 1.5, .06, '#bdb9ab'); P.r(0, .06, 1.5, 1.24, '#d6d9d9'); for (const x of [.05, .775]) vidrio(P, x, .11, .675, 1.14, { cort: ct, luz: lz, lleno: k > 0 }); P.r(.725, .06, .05, 1.24, '#c4c8c8'); }));
  [[0, LZ[1]], [1, 0]].forEach(([ct, lz], k) => A.add('vg' + (k + 1), 1.45, 1.4, Q, P => { P.r(0, 0, 1.45, 1.4, '#cfd2d1'); vidrio(P, .05, .05, 1.35, 1.3, { cort: ct, luz: lz, lleno: true }); P.r(.7, .05, .05, 1.3, '#c4c8c8'); rejaBlanca(P, 0, 0, 1.45, 1.4); }));
  A.add('pb', 1.5, 2.1, Q, P => { P.r(0, 0, 1.5, 2.1, '#c9cdcd'); vidrio(P, .06, .05, .66, 2, { cort: 0, luz: LZ[0] }); vidrio(P, .78, .05, .66, 2, { cort: 1 }); });
  [['#e6dec6', 0], ['#4c3423', 1]].forEach(([col, rej], k) => A.add('pa' + (k + 1), 1, 2.35, Q, P => { const c = P.c; c.fillStyle = '#2f2a25'; c.beginPath(); c.moveTo(P.X(0), P.Y(0)); c.lineTo(P.X(0), P.Y(1.85)); c.arc(P.X(.5), P.Y(1.85), .5 * P.sx, Math.PI, 0); c.lineTo(P.X(1), P.Y(0)); c.closePath(); c.fill(); P.r(.1, 0, .8, 2, col); P.r(.17, 1.08, .66, .8, 'rgba(0,0,0,.14)'); P.r(.17, .14, .66, .82, 'rgba(0,0,0,.14)'); P.r(.78, .98, .06, .06, '#c9b27a'); if (rej) barrotes(P, .1, 0, .8, 2, .1); }));
  /* — hilera de la calle y casas de la plazoleta: ventana alta de madera con balconcillo, puerta-ventana, portón de garaje, puertas — */
  [[4, LZ[0]], [0, 0], [1, LZ[2]]].forEach(([ct, lz], k) => A.add('vm' + (k + 1), 1.4, 2, Q, P => { P.r(.02, .25, 1.36, .05, '#c9c5b6'); madera(P, .05, .3, 1.3, 1.7, 3, { cort: ct, luz: lz, lleno: true }); balconcillo(P, 0, .22, 1.4, .55); }));
  [[4, 0], [0, LZ[1]]].forEach(([ct, lz], k) => A.add('pm' + (k + 1), 1.8, 2.2, Q, P => madera(P, 0, 0, 1.8, 2.2, 3, { cort: ct, luz: lz, lleno: true, trav: 1 })));
  [['#26272a', '#2c2d30', '#222326'], ['#3b2b21', '#443226', '#35271e']].forEach((cs, k) => A.add('gar' + (k + 1), 2.5, 2.2, Q, P => { P.r(0, 0, 2.5, 2.2, '#121314'); const n = 20; for (let q = 0; q < n; q++) { P.r(.05 + 2.4 * q / n, .04, 2.4 / n - .02, 2.1, cs[(R() * 3) | 0]); P.r(.05 + 2.4 * q / n, .04, .02, 2.1, 'rgba(255,255,255,.07)'); } P.grad(.09, 1.62, 1.1, .42, '#39444a', '#1c2226'); P.grad(1.31, 1.62, 1.1, .42, '#39444a', '#1c2226'); for (let q = .09; q < 2.4; q += .12) P.r(q, 1.62, .02, .42, '#15161a'); for (const y of [.7, 1.5]) P.r(.05, y, 2.4, .05, 'rgba(0,0,0,.28)'); P.r(1.238, .04, .024, 2.1, '#24150a'); P.r(1.34, 1.02, .05, .13, '#b9a36a'); }));
  A.add('pt1', .95, 2.1, Q, P => puerta(P, '#5b3b25')); A.add('pt2', .95, 2.1, Q, P => { puerta(P, '#43291a'); barrotes(P, .05, 0, .85, 2.05, .11); P.aro(.475, 1.5, .16, N, .02); });
  A.add('ptr', .95, 2.1, Q, P => puerta(P, '#8b8d8c')); A.add('ppo', .95, 2.1, Q, P => puerta(P, '#3f6143'));
  [[0, LZ[0]], [1, 0]].forEach(([ct, lz], k) => A.add('vr' + (k + 1), 1.4, 1.3, Q, P => { P.r(0, 0, 1.4, .06, '#bdb9ab'); P.r(0, .06, 1.4, 1.24, '#2b2724'); for (const x of [.05, .725]) vidrio(P, x, .11, .625, 1.14, { cort: ct, luz: lz }); barrotes(P, 0, .06, 1.4, 1.24, .13); }));
  A.add('vc', 2.8, 1.05, Q, P => { P.r(0, 0, 2.8, 1.05, '#1b1c1d'); for (let q = 0; q < 5; q++) vidrio(P, .05 + q * .55, .05, .5, .95, { cort: q % 2, luz: q === 1 || q === 2 ? LZ[1] : 0, lleno: q % 2 === 0 }); });
  A.add('vb', .6, .6, Q, P => { P.r(0, 0, .6, .6, '#d6d9d9'); vidrio(P, .05, .05, .5, .5, {}); for (let y = .12; y < .55; y += .1) P.r(.05, y, .5, .015, 'rgba(220,225,225,.55)'); });
  A.add('lou', .6, .9, Q, P => { P.r(0, 0, .6, .9, '#38553b'); for (let y = .05; y < .86; y += .09) { P.r(.04, y, .52, .05, '#58785a'); P.r(.04, y - .02, .52, .02, 'rgba(0,0,0,.4)'); } });
  /* — portería: ventana de arco con reja sobre el muro verde y ventana de la garita — */
  A.add('arcv', 1, 1.5, Q, P => { const c = P.c, arco = m => { c.beginPath(); c.moveTo(P.X(m), P.Y(m)); c.lineTo(P.X(m), P.Y(1)); c.arc(P.X(.5), P.Y(1), (.5 - m) * P.sx, Math.PI, 0); c.lineTo(P.X(1 - m), P.Y(m)); c.closePath(); }; c.fillStyle = '#b9b49e'; arco(0); c.fill(); c.save(); arco(.07); c.clip(); vidrio(P, 0, 0, 1, 1.5, { cort: 0, luz: LZ[1], lleno: true }); barrotes(P, 0, 0, 1, 1.5, .12); c.restore(); });
  A.add('pvg', 1.5, 1.6, Q, P => { P.r(0, 0, 1.5, 1.6, '#e8e6dd'); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) vidrio(P, .06 + i * .47, .06 + j * .505, .43, .465, { luz: '#fff0c8', cort: j ? -1 : 1, lleno: true }); });
  A.add('pv', 1.1, 1, Q, P => { P.r(0, 0, 1.1, 1, '#d6d9d9'); for (const x of [.05, .575]) vidrio(P, x, .05, .475, .9, { luz: '#fff0c8' }); });
  /* — bloques: un piso de la franja de ventanas, con el antepecho verde que la une a la de abajo y a la de arriba — */
  [[0, LZ[0]], [1, 0], [3, LZ[3]]].forEach(([ct, lz], k) => A.add('bw' + (k + 1), 1.25, 2.75, Q, P => pisoBloque(P, ct, lz)));
  [[0, 0], [1, LZ[2]]].forEach(([ct, lz], k) => A.add('bn' + (k + 1), .75, 2.75, Q, P => pisoBloque(P, ct, lz)));
  /* — rótulo, dirección, avisos, contador y paradero — */
  A.add('rot', 2.2, 1.3, Q, P => { ladrillo(P, 0, 0, 2.2, 1.3); P.texto('CR', 1.1, .9, .34, '#101010', 'italic 700', CURSIVA); P.texto('Coomnes', 1.1, .4, .5, '#101010', 'italic 700', CURSIVA); });
  A.add('dir', 1.2, .7, Q, P => { P.texto('TV. 21', .6, .42, .24, '#c9a548', '700', PALO); P.texto('26 95', .6, .08, .26, '#c9a548', '700', PALO); });
  A.add('aten', .42, .55, 220, P => { P.r(0, 0, .42, .55, '#e9bd12'); P.r(.02, .02, .38, .51, '#f6d43a'); P.texto('¡ATENCIÓN!', .21, .42, .06, '#111', '700', PALO); for (let y = .32; y > .08; y -= .06) P.r(.06, y, .3, .018, 'rgba(20,20,20,.7)'); });
  A.add('cont', .36, .46, Q, P => { P.r(0, 0, .36, .46, '#e2e1da'); P.r(.03, .03, .3, .4, '#f6f6f2'); P.r(.1, .16, .16, .14, '#8d9296'); P.r(.03, .03, .3, .012, 'rgba(0,0,0,.25)'); });
  A.add('par', .6, .75, Q, P => { P.r(0, 0, .6, .75, '#1c57a8'); P.r(.03, .03, .54, .69, '#2466c0'); P.r(.12, .32, .36, .28, '#f4f4f0'); P.r(.15, .44, .3, .12, '#2466c0'); for (const x of [.17, .37]) P.r(x, .27, .07, .06, '#111'); P.r(.06, .08, .48, .1, '#f2c81e'); });
  A.add('noe', .6, .6, Q, P => { const c = P.c; c.fillStyle = '#f4f4f0'; c.beginPath(); c.arc(P.X(.3), P.Y(.3), .29 * P.sx, 0, 6.2832); c.fill(); P.aro(.3, .3, .255, '#c8201c', .06); P.texto('E', .3, .15, .34, '#111', '700', PALO); P.linea(.13, .47, .47, .13, '#c8201c', .05); });
  return A;
}

function materiales(O) {
  const R = rnd(5151), std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .9, metalness: 0 }, o)), M = {};
  const ruido = (c, w, h, n, cols, s0, s1) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect(R() * w, R() * h, s0 + R() * (s1 - s0), s0 + R() * (s1 - s0)); } };
  const piso = (map, o) => std(Object.assign({ map, roughness: .93, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }, o || {}));
  const hierro = { transparent: true, alphaTest: .05, depthWrite: false, side: THREE.DoubleSide, roughness: .6, metalness: .3 };
  M.verde = std({ color: 0x5a7659, roughness: .7 }); M.cal = std({ color: 0xefede4 }); M.capitel = std({ color: 0xe3d9b8 }); M.tanque = std({ color: 0x24272b, roughness: .6 }); M.zinc = std({ color: 0x9a9d9c, roughness: .5, metalness: .4 }); M.azul = std({ color: 0x1f5fae, roughness: .5 });
  M.hierro = std({ color: 0x17181a, roughness: .6, metalness: .3 }); M.moto = std({ color: 0x2b2e33, roughness: .4, metalness: .4 }); M.barro = std({ color: 0xb0603f }); M.mata = std({ color: 0x3f7a35 }); M.tronco = std({ color: 0x6b5a45 }); M.amarillo = std({ color: 0xe2b318, roughness: .7 }); M.pintura = std({ vertexColors: true, roughness: .42, metalness: .3, side: THREE.DoubleSide }); M.piedra = std({ color: 0xe8e6dc });
  /* estuco: una vuelta son 3 m; el color lo pone cada paño */
  M.est = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#f7f5f0'; c.fillRect(0, 0, w, h); ruido(c, w, h, 5200, ['rgba(90,84,70,.05)', 'rgba(255,255,255,.09)'], 1, 2.6); for (let k = 0; k < 90; k++) { const x = R() * w, y = R() * h, r = 14 + R() * 40, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, R() < .5 ? 'rgba(120,112,92,.05)' : 'rgba(255,255,255,.06)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); } })), vertexColors: true, side: THREE.DoubleSide });
  /* bloque de concreto pintado: 37,5 × 20 cm, una vuelta son 3 m */
  M.bloq = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#f3f2ec'; c.fillRect(0, 0, w, h); const bw = w / 8, bh = h / 15; for (let j = 0; j < 15; j++) for (let i = -1; i < 9; i++) { const x = (i + (j & 1) * .5) * bw; if (R() < .35) { c.fillStyle = 'rgba(80,80,70,' + (.02 + R() * .05) + ')'; c.fillRect(x, j * bh, bw, bh); } c.fillStyle = 'rgba(90,90,80,.09)'; c.fillRect(x, j * bh, 1.2, bh); c.fillRect(x, j * bh, bw, 1.2); } for (let k = 0; k < 260; k++) { c.fillStyle = 'rgba(70,72,62,.022)'; c.fillRect(R() * w, R() * h, 2 + R() * 6, 10 + R() * 70); } })), vertexColors: true, side: THREE.DoubleSide });
  /* chorreras de lluvia bajo los antepechos */
  M.chorro = std({ map: rep(tex(64, 128, (c, w, h) => { for (let x = 0; x < w; x++) { const g = c.createLinearGradient(0, 0, 0, h * (.35 + R() * .65)); g.addColorStop(0, 'rgba(58,60,52,' + (.1 + R() * R() * .55) + ')'); g.addColorStop(1, 'rgba(58,60,52,0)'); c.fillStyle = g; c.fillRect(x, 0, 1, h); } })), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  M.conc = std({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#a9a69c'; c.fillRect(0, 0, w, h); for (let k = 0; k < 700; k++) { c.fillStyle = R() < .6 ? 'rgba(60,62,55,.07)' : 'rgba(255,255,255,.07)'; c.fillRect(R() * w, R() * h, 2 + R() * 9, 4 + R() * 40); } c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, 0, w, 2); })) });   /* concreto visto: una vuelta son 3 m */
  M.fib = O.T.fib.clone(); M.fib.vertexColors = true;
  /* ladrillo del murete y del rótulo: una vuelta son 1,6 × 0,8 m */
  M.lad = std({ map: rep(tex(256, 128, (c, w, h) => { c.fillStyle = '#8c8478'; c.fillRect(0, 0, w, h); const cs = ['#a2614a', '#985840', '#ab6b52', '#8f523c', '#a5654b']; for (let j = 0; j < 5; j++) for (let i = -1; i < 5; i++) { c.fillStyle = cs[(R() * cs.length) | 0]; c.fillRect((i + (j & 1) * .5) * 64 + 1.5, j * 25.6 + 1.5, 61, 22.6); } ruido(c, w, h, 500, ['rgba(40,40,30,.12)', 'rgba(255,240,220,.07)'], 1, 7); })) });
  M.tapia = std({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#e9e7de'; c.fillRect(0, 0, w, h); for (let k = 0; k < 500; k++) { c.fillStyle = R() < .5 ? 'rgba(80,80,70,.06)' : 'rgba(255,255,255,.08)'; c.fillRect(R() * w, R() * h, 2 + R() * 8, 4 + R() * 30); } })) });
  /* charco de luz de los faroles: solo se ve de noche */
  M.charco = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffe2b8, emissiveIntensity: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -12, map: tex(128, 128, (c, w, h) => { const g = c.createRadialGradient(64, 64, 2, 64, 64, 63); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(.5, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }) }); M.charco.userData.night = .2; TRK.nightMats = (TRK.nightMats || []).concat([M.charco]);
  /* reja de barrotes lisos con punta: una vuelta es 1 m de largo por 1,55 de alto */
  M.reja = std(Object.assign({ map: rep(tex(128, 256, (c, w, h) => { c.fillStyle = '#141516'; for (let x = 0; x < w; x += 16) { c.fillRect(x + 6, 12, 4, h - 12); c.beginPath(); c.moveTo(x + 3.5, 16); c.lineTo(x + 8, 0); c.lineTo(x + 12.5, 16); c.fill(); } c.fillRect(0, 34, w, 7); c.fillRect(0, h - 16, w, 8); })) }, hierro));
  /* forja de volutas de balcones y terrazas: una vuelta es 1 m de largo por todo el alto */
  M.forja = std(Object.assign({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = c.strokeStyle = '#131414'; c.fillRect(0, 0, w, 9); c.fillRect(0, h - 12, w, 7); c.fillRect(0, 28, w, 4); for (let x = 0; x < w; x += 64) { c.fillRect(x, 0, 5, h); c.lineWidth = 3.2; c.beginPath(); c.moveTo(x + 34, 30); c.lineTo(x + 34, h - 12); c.stroke(); for (const [cy, r] of [[84, 18], [150, 23], [208, 16]]) { c.beginPath(); c.arc(x + 34, cy, r, 0, 6.3); c.stroke(); } for (const s of [-1, 1]) for (const [cy, r] of [[117, 9], [181, 8], [52, 8]]) { c.beginPath(); c.arc(x + 34 + s * 15, cy, r, 0, 6.3); c.stroke(); } } })) }, hierro));
  /* el portón entero (6,5 × 2,9 m): barrotes con punta hasta un arco que sube hacia el centro, segundo arco por debajo y dos travesaños */
  M.porton = std(Object.assign({ map: tex(512, 256, (c, w, h) => { const Wm = 6.5, Hm = 2.9, sx = w / Wm, sy = h / Hm, top = x => 2 + .6 * (1 - (2 * x / Wm - 1) ** 2), Y = y => h - y * sy; c.fillStyle = c.strokeStyle = '#141516';
    for (let x = .06; x < Wm; x += .125) { const t = top(x); c.fillRect(x * sx - 1.5, Y(t + .2), 3, (t + .12) * sy); c.beginPath(); c.moveTo(x * sx - 3.5, Y(t + .2)); c.lineTo(x * sx, Y(t + .33)); c.lineTo(x * sx + 3.5, Y(t + .2)); c.fill(); }
    const curva = (dz, lw) => { c.lineWidth = lw; c.beginPath(); for (let x = 0; x <= Wm + .01; x += .1) c.lineTo(x * sx, Y(top(x) + dz)); c.stroke(); }; curva(0, 5.5); curva(-.32, 3.5);
    c.fillRect(0, Y(.17), w, 5.5); c.fillRect(0, Y(1.02), w, 3.5); for (const x of [0, Wm / 2 - .06, Wm / 2 + .01, Wm - .07]) c.fillRect(x * sx, Y(top(x) + .04), .07 * sx, (top(x) - .04) * sy); }) }, hierro));
  M.calco = new THREE.MeshStandardMaterial({ map: tex(256, 512, (c, w, h) => { c.setTransform(.84, 0, 0, 7.6, w / 2, h / 2); c.font = '900 50px Arial, Helvetica, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(240,238,226,.86)'; c.fillText('DESPACIO', 0, 2); }), transparent: true, depthWrite: false, roughness: .9, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -18 });
  M.cebra = std({ color: 0xe6e4d8, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -18 });
  /* setos: duranta limón y seto oscuro; una vuelta son 3 m */
  const hojas = (base, cs) => rep(tex(256, 256, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let k = 0; k < 5200; k++) { c.fillStyle = cs[(R() * cs.length) | 0]; c.beginPath(); c.arc(R() * w, R() * h, 1.2 + R() * 2.6, 0, 6.3); c.fill(); } }));
  M.seto = std({ map: hojas('#8fb335', ['#b3d44a', '#7fa22c', '#c6e05c', '#6c8f26', '#a4c740']) }); M.setoO = std({ map: hojas('#2f6a2c', ['#3d7d36', '#285c26', '#4a8a3e', '#1f4d20']) });
  /* suelos: adoquín gris pardo con musgo en las juntas (una vuelta son 1,6 m), gravilla oscura y pintura */
  M.adoq = piso(rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#566040'; c.fillRect(0, 0, w, h); const cs = ['#8a857b', '#7f7a70', '#958f84', '#77736a', '#8c8377']; for (let j = 0; j < 16; j++) for (let i = -1; i < 9; i++) { c.fillStyle = cs[(R() * 5) | 0]; c.fillRect((i + (j & 1) * .5) * 32 + 1.5, j * 16 + 1.5, 29, 13); } ruido(c, w, h, 700, ['rgba(40,60,30,.16)', 'rgba(230,225,210,.07)'], 1, 5); })));
  M.grava = piso(rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#4c4d4b'; c.fillRect(0, 0, w, h); ruido(c, w, h, 9000, ['rgba(20,20,20,.25)', 'rgba(170,170,165,.16)', 'rgba(110,105,95,.2)'], 1, 3); })));
  M.amar = piso(null, { color: 0xe0b41c, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }); M.blancoP = piso(null, { color: 0xdedcd2, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  M.rejilla = piso(rep(tex(64, 64, (c, w, h) => { c.fillStyle = '#1b1c1d'; c.fillRect(0, 0, w, h); c.fillStyle = '#55585a'; for (let x = 0; x < w; x += 8) c.fillRect(x, 5, 4, h - 10); })), { polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  /* la plazoleta: círculo de adoquín de ladrillo con una estrella de hiladas claras (8 × 8 m) */
  M.plaza = piso(tex(512, 512, (c, w, h) => { const cx = w / 2, r = w / 2 - 8; c.save(); c.beginPath(); c.arc(cx, cx, r, 0, 6.3); c.clip(); c.fillStyle = '#7d3b2b'; c.fillRect(0, 0, w, h); const cs = ['#a4503a', '#93432f', '#ad5a41', '#8c3f2d', '#a8563d'];
    for (let j = 0; j < 64; j++) for (let i = -1; i < 33; i++) { c.fillStyle = cs[(R() * 5) | 0]; c.fillRect((i + (j & 1) * .5) * 16 + 1, j * 8 + 1, 14.4, 6.4); }
    c.strokeStyle = 'rgba(216,176,146,.8)'; c.lineWidth = 7; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; c.beginPath(); c.moveTo(cx, cx); c.lineTo(cx + Math.cos(a) * r, cx + Math.sin(a) * r); c.stroke(); }
    for (const f of [.42, .78]) { c.beginPath(); for (let k = 0; k <= 16; k++) { const a = k * Math.PI / 8, q = k & 1 ? f * .8 : f; c.lineTo(cx + Math.cos(a) * r * q, cx + Math.sin(a) * r * q); } c.stroke(); } c.restore(); c.strokeStyle = '#b9b3a4'; c.lineWidth = 9; c.beginPath(); c.arc(cx, cx, r - 3, 0, 6.3); c.stroke(); }), { alphaTest: .5, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  /* baldosa ajedrezada crema y terracota de los antejardines (una vuelta son 1,6 m) y andén de concreto oscuro */
  M.tabl = piso(rep(tex(256, 256, (c, w, h) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { c.fillStyle = (i + j) & 1 ? ['#b98a70', '#b08167', '#c09277'][(R() * 3) | 0] : ['#d9cbb0', '#d2c3a7', '#dfd2ba'][(R() * 3) | 0]; c.fillRect(i * 64, j * 64, 64, 64); c.strokeStyle = 'rgba(90,80,66,.5)'; c.lineWidth = 1.5; c.strokeRect(i * 64, j * 64, 64, 64); } ruido(c, w, h, 900, ['rgba(60,50,40,.07)', 'rgba(255,255,255,.07)'], 1, 5); })));
  M.anden = piso(rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#86847d'; c.fillRect(0, 0, w, h); ruido(c, w, h, 5000, ['rgba(40,42,38,.1)', 'rgba(220,216,205,.1)', 'rgba(60,72,46,.08)'], 1, 5); c.fillStyle = 'rgba(40,40,36,.5)'; c.fillRect(0, 0, w, 2.5); c.fillRect(0, 0, 2.5, h); })));
  M.zincO = std({ side: THREE.DoubleSide, roughness: .6, metalness: .3, map: rep(tex(128, 64, (c, w, h) => { for (let x = 0; x < w; x++) { const v = 78 + 26 * Math.sin(x / w * 6.2832 * 8); c.fillStyle = 'rgb(' + [v, v + 3, v + 1].map(Math.round) + ')'; c.fillRect(x, 0, 1, h); } })) });
  M.guadua = std({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#8c7340'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = R() < .5 ? '#a48a4e' : '#97803f'; c.fillRect(x + 1, 0, 14, h); c.fillStyle = 'rgba(40,30,10,.4)'; c.fillRect(x, 0, 1.5, h); for (let y = 10 + R() * 20; y < h; y += 34 + R() * 14) c.fillRect(x, y, 16, 2); } })), side: THREE.DoubleSide });
  return M;
}

/* ───────── geometría ───────── */
const T3 = 3, zr = z => (z - ZP) / T3, uvm = (a, b) => [0, 0, a / T3, 0, a / T3, b / T3, 0, b / T3];
const p3 = (F, s, e, z) => { const q = F.pt(s, e); return [q[0], q[1], z]; };
/* caja en el marco F: de s0 a s1 a lo largo, de e0 a e1 hacia fuera y de z0 a z1. tapas: 0 ninguna, 1 la de arriba, 2 las dos */
function caj(B, F, s0, s1, e0, e1, z0, z1, col, tapas) {
  const w = s1 - s0, d = e1 - e0, h = z1 - z0, p = (s, e, z) => p3(F, s, e, z);
  B.quad(p(s0, e1, z0), p(s1, e1, z0), p(s1, e1, z1), p(s0, e1, z1), uvm(w, h), col); B.quad(p(s1, e0, z0), p(s0, e0, z0), p(s0, e0, z1), p(s1, e0, z1), uvm(w, h), col);
  B.quad(p(s1, e1, z0), p(s1, e0, z0), p(s1, e0, z1), p(s1, e1, z1), uvm(d, h), col); B.quad(p(s0, e0, z0), p(s0, e1, z0), p(s0, e1, z1), p(s0, e0, z1), uvm(d, h), col);
  if (tapas !== 0) B.quad(p(s0, e1, z1), p(s1, e1, z1), p(s1, e0, z1), p(s0, e0, z1), uvm(w, d), col);
  if (tapas === 2) B.quad(p(s0, e0, z0), p(s1, e0, z0), p(s1, e1, z0), p(s0, e1, z0), uvm(w, d), col);
}
/* paño de muro sobre la línea e del marco */
function pano(B, F, s0, s1, e, z0, z1, col) { B.quad(p3(F, s0, e, z0), p3(F, s1, e, z0), p3(F, s1, e, z1), p3(F, s0, e, z1), [s0 / T3, zr(z0), s1 / T3, zr(z0), s1 / T3, zr(z1), s0 / T3, zr(z1)], col); }
/* paño entre dos cotas que cambian a lo largo (número o función de s) */
function tiraZ(B, F, s0, s1, e, zb, zt, col) {
  const fb = typeof zb === 'function' ? zb : () => zb, ft = typeof zt === 'function' ? zt : () => zt, N = Math.max(1, Math.round((s1 - s0) / .35));
  for (let k = 0; k < N; k++) { const a = s0 + (s1 - s0) * k / N, b = s0 + (s1 - s0) * (k + 1) / N; B.quad(p3(F, a, e, fb(a)), p3(F, b, e, fb(b)), p3(F, b, e, ft(b)), p3(F, a, e, ft(a)), [a / T3, zr(fb(a)), b / T3, zr(fb(b)), b / T3, zr(ft(b)), a / T3, zr(ft(a))], col); }
}
/* cuerpo volado que remata en arco rebajado: nace a zs en los extremos y sube f en el centro. Devuelve la cota del arco */
function arco(B, F, s0, s1, e0, e1, z0, zs, f, col) {
  const zt = s => zs + f * (1 - ((2 * (clamp(s, s0, s1) - s0) / (s1 - s0) - 1) ** 2));
  tiraZ(B, F, s0, s1, e1, z0, zt, col);
  B.quad(p3(F, s1, e1, z0), p3(F, s1, e0, z0), p3(F, s1, e0, zs), p3(F, s1, e1, zs), uvm(e1 - e0, zs - z0), col); B.quad(p3(F, s0, e0, z0), p3(F, s0, e1, z0), p3(F, s0, e1, zs), p3(F, s0, e0, zs), uvm(e1 - e0, zs - z0), col);
  B.quad(p3(F, s0, e0, z0), p3(F, s1, e0, z0), p3(F, s1, e1, z0), p3(F, s0, e1, z0), uvm(s1 - s0, e1 - e0), col);
  return zt;
}
/* el lomo de la bóveda, de e1 hacia atrás hasta e0 */
function lomo(B, F, s0, s1, e0, e1, zt, dz, col) { const N = 10; for (let k = 0; k < N; k++) { const a = s0 + (s1 - s0) * k / N, b = s0 + (s1 - s0) * (k + 1) / N; B.quad(p3(F, a, e1, zt(a) + dz), p3(F, b, e1, zt(b) + dz), p3(F, b, e0, zt(b) + dz), p3(F, a, e0, zt(a) + dz), [a / T3, 0, b / T3, 0, b / T3, (e1 - e0) / T3, a / T3, (e1 - e0) / T3], col); } }
/* una calca centrada en sc, apoyada en z0 y despegada e del marco; o: { v: vuelta, w: ancho } */
function pon(Bd, A, F, k, sc, z0, e, o) { const m = A.m[k]; if (!m) return; const w = (o && o.w) || m[0], h = m[1] * w / m[0]; Bd.quad(p3(F, sc - w / 2, e, z0), p3(F, sc + w / 2, e, z0), p3(F, sc + w / 2, e, z0 + h), p3(F, sc - w / 2, e, z0 + h), A.uv(k, o && o.v)); if (DT && !(o && o.raso)) relieve(DT, F, k, sc, z0, e, w, h); }
/* faldón de cubierta: a-b por la cumbrera (o el alero) y b-c por la pendiente */
const d3 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
function faldon(B, a, b, c, d, col, t) { const L = d3(a, b) / (t || 3), S = d3(b, c) / (t || 3); B.quad(a, b, c, d, [0, 0, L, 0, L, S, 0, S], col); }
/* tramo de forja sobre la línea e, y baranda de un vuelo por sus tres lados */
function forja(B, F, s0, s1, e, z, h) { const L = Math.abs(s1 - s0); B.quad(p3(F, s0, e, z), p3(F, s1, e, z), p3(F, s1, e, z + h), p3(F, s0, e, z + h), [0, 0, L, 0, L, 1, 0, 1]); }
function baranda(O, M, F, s0, s1, e0, e1, z, h) { const B = O.buf(M.forja, false, 1), a = lado(F.pt(s0, e0), F.pt(s0, e1)), b = lado(F.pt(s1, e1), F.pt(s1, e0)); forja(B, F, s0, s1, e1, z, h); forja(B, a, 0, a.L, 0, z, h); forja(B, b, 0, b.L, 0, z, h); }

/* ───────── piezas ───────── */
/* muro con sus dos caras y su tapa: de a a b, de z0 a z0 + h, grueso th */
function murete(O, a, b, z0, h, th, mat, tu, tv) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / L * th / 2, -(b[0] - a[0]) / L * th / 2], B = O.buf(mat), uv = [0, 0, L / tu, 0, L / tu, h / tv, 0, h / tv], p = (q, s, z) => [q[0] + n[0] * s, q[1] + n[1] * s, z];
  B.quad(p(a, 1, z0), p(b, 1, z0), p(b, 1, z0 + h), p(a, 1, z0 + h), uv); B.quad(p(b, -1, z0), p(a, -1, z0), p(a, -1, z0 + h), p(b, -1, z0 + h), uv); B.quad(p(a, 1, z0 + h), p(b, 1, z0 + h), p(b, -1, z0 + h), p(a, -1, z0 + h), [0, 0, L / tu, 0, L / tu, th / tv, 0, th / tv]);
}
/* reja negra sobre murete de ladrillo con albardilla de concreto y postes delgados; fondo: muro de contención por debajo */
function cerca(O, M, a, b, z, fondo) {
  const F = lado(a, b), n = Math.max(1, Math.round(F.L / 2.7)); murete(O, a, b, z - .45, .79, .26, M.lad, 1.6, .8); murete(O, a, b, z + .34, .08, .32, M.conc, 3, 3); if (fondo) murete(O, a, b, z - fondo, fondo - .45, .34, M.conc, 3, 3);
  O.buf(M.reja, false, 1).quad([a[0], a[1], z + .42], [b[0], b[1], z + .42], [b[0], b[1], z + 1.97], [a[0], a[1], z + 1.97], [0, 0, F.L, 0, F.L, 1, 0, 1]);
  for (let k = 0; k <= n; k++) box(O.parts, F.pt(F.L * k / n, 0), z + .42, .07, .07, 1.5, F.d, M.hierro, false);
}
/* tapia blanca con albardilla verde sobre su muro de contención */
function tapia(O, M, a, b, z) { const F = lado(a, b); murete(O, a, b, z - 3.6, 3.5, .3, M.conc, 3, 3); murete(O, a, b, z - .1, 2.4, .18, M.tapia, 3, 3); box(O.parts, F.pt(F.L / 2, 0), z + 2.3, F.L + .1, .26, .1, F.d, M.verde, false); }
/* seto recortado de a a b */
function seto(O, mat, a, b, w, h) { const F = lado(a, b), z = suelo(a[0], a[1]) + .03; caj(O.buf(mat), F, -.05, F.L + .05, -w / 2, w / 2, z, z + h, null, 1); }
function bola(O, p, z, r, mat, ey) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat); m.scale.y = ey || 1; m.position.set(p[0], z, -p[1]); m.castShadow = true; m.receiveShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); }
/* farol negro de machón, bombillo, matera de barro, banca de hierro y moto */
function farol(O, M, p, z) { if (DT) return farolNegro(DT, p, z, 1); box(O.parts, p, z, .16, .16, .05, [1, 0], M.hierro, false); box(O.parts, p, z + .05, .2, .2, .26, [1, 0], O.M.luz, false); cyl(O.parts, p, z + .31, .19, .02, .13, M.hierro, 4, false); }
function matera(O, M, p, z, k) { if (DT) return maceta(DT, p, z, 1.25 * k); cyl(O.parts, p, z, .15, .21, .32, M.barro, 10); bola(O, p, z + .5, .26 * k, M.mata, 1.1); }
function banca(O, M, p, mira) { const u = [-mira[1], mira[0]], z = ZP + .14, at = (a, b) => [p[0] + u[0] * a + mira[0] * b, p[1] + u[1] * a + mira[1] * b]; box(O.parts, p, z + .4, 1.5, .44, .05, u, M.hierro); box(O.parts, at(0, -.23), z + .5, 1.5, .05, .38, u, M.hierro); for (const a of [-.66, .66]) { box(O.parts, at(a, 0), z, .05, .44, .4, u, M.hierro, false); box(O.parts, at(a, -.23), z + .4, .05, .05, .5, u, M.hierro, false); } }
function moto(O, M, p, dir, col) {
  const at = d => [p[0] + dir[0] * d, p[1] + dir[1] * d], rueda = q => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .11, 12), M.hierro); m.position.set(q[0], ZP + .43, -q[1]); m.rotation.order = 'YXZ'; m.rotation.y = Math.atan2(dir[1], dir[0]); m.rotation.x = Math.PI / 2; m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); };
  box(O.parts, at(-.05), ZP + .5, 1.05, .3, .34, dir, col, false); box(O.parts, at(-.3), ZP + .84, .7, .28, .1, dir, O.M.oscuro, false); box(O.parts, at(.42), ZP + .52, .1, .1, .62, dir, M.hierro, false); box(O.parts, at(.42), ZP + 1.12, .08, .62, .06, dir, M.hierro, false); rueda(at(.62)); rueda(at(-.62));
}
/* carro: carrocería de perfil extruido, cabina con sus vidrios, ruedas, luces y placa amarilla. k: color; uno de cada tres es de portón trasero */
const PINT = [[.82, .82, .8], [.5, .52, .55], [.2, .22, .25], [.035, .035, .04], [.46, .05, .04], [.05, .12, .34], [.6, .55, .43], [.86, .6, .02]], TAXI = 7, VIDRIO = [.03, .045, .06], GOMA = [.025, .025, .03];
export function auto(O, M, p, dir, k, z) {
  const B = O.buf(M.pintura), z0 = z === undefined ? suelo(p[0], p[1]) : z, lf = [-dir[1], dir[0]], col = PINT[k % PINT.length], corto = k === TAXI || hash(p[0] * 1.7 + p[1]) < .36, hz = corto ? 1.08 : 1;
  const P = (x, y, z) => [p[0] + dir[0] * x + lf[0] * y, p[1] + dir[1] * x + lf[1] * y, z0 + (z > .5 ? .5 + (z - .5) * hz : z)];
  const W2 = .86, wb = .83, wt = .7, b0 = [corto ? -1.95 : -1.55, .95], b1 = [1, .98], t0 = [corto ? -1.72 : -1, 1.43], t1 = [.25, 1.44], LW = [[-2.05, .22], [-2.08, .5], [-2, .88], b0, b1, [1.9, .82], [2.08, .55], [2.05, .22]];
  for (const sy of [-1, 1]) for (let i = 1; i < LW.length - 1; i++) B.tri(P(LW[0][0], sy * W2, LW[0][1]), P(LW[i][0], sy * W2, LW[i][1]), P(LW[i + 1][0], sy * W2, LW[i + 1][1]), null, col);
  for (let i = 0; i < LW.length - 1; i++) B.quad(P(LW[i][0], -W2, LW[i][1]), P(LW[i][0], W2, LW[i][1]), P(LW[i + 1][0], W2, LW[i + 1][1]), P(LW[i + 1][0], -W2, LW[i + 1][1]), null, col);
  /* cabina: parabrisas, luneta, techo y costados con dos vidrios */
  B.quad(P(b1[0], -wb, b1[1]), P(b1[0], wb, b1[1]), P(t1[0], wt, t1[1]), P(t1[0], -wt, t1[1]), null, VIDRIO); B.quad(P(b0[0], wb, b0[1]), P(b0[0], -wb, b0[1]), P(t0[0], -wt, t0[1]), P(t0[0], wt, t0[1]), null, VIDRIO); B.quad(P(t0[0], -wt, t0[1]), P(t0[0], wt, t0[1]), P(t1[0], wt, t1[1]), P(t1[0], -wt, t1[1]), null, col);
  for (const sy of [-1, 1]) { const S = (u, t, o) => P(lerp(lerp(b0[0], b1[0], u), lerp(t0[0], t1[0], u), t), sy * (lerp(wb, wt, t) + o), lerp(lerp(b0[1], b1[1], u), lerp(t0[1], t1[1], u), t));
    B.quad(S(0, 0, 0), S(1, 0, 0), S(1, 1, 0), S(0, 1, 0), null, col); for (const [u0, u1] of [[.07, .47], [.53, .93]]) B.quad(S(u0, .14, .012), S(u1, .14, .012), S(u1, .86, .012), S(u0, .86, .012), null, VIDRIO); }
  /* ruedas con su rin */
  for (const sx of [-1.3, 1.32]) for (const sy of [-1, 1]) { const r = .31, N = 10, c = (a, y, rr) => P(sx + Math.cos(a) * rr, sy * y, r + Math.sin(a) * rr);
    for (let i = 0; i < N; i++) { const a0 = i / N * 6.2832, a1 = (i + 1) / N * 6.2832; B.tri(c(0, .885, 0), c(a0, .885, r), c(a1, .885, r), null, GOMA); B.quad(c(a0, .885, r), c(a1, .885, r), c(a1, .62, r), c(a0, .62, r), null, GOMA); }
    for (let i = 0; i < 6; i++) B.tri(c(0, .89, 0), c(i / 6 * 6.2832, .89, .15), c((i + 1) / 6 * 6.2832, .89, .15), null, [.45, .46, .48]); }
  /* faros, pilotos y placas */
  for (const sy of [-1, 1]) { B.quad(P(2.072, sy * .42, .58), P(2.072, sy * .8, .58), P(1.952, sy * .8, .76), P(1.952, sy * .42, .76), null, [.9, .9, .8]); B.quad(P(-2.067, sy * .5, .62), P(-2.067, sy * .82, .62), P(-2.025, sy * .82, .82), P(-2.025, sy * .5, .82), null, [.55, .04, .03]); }
  for (const sg of [-1, 1]) B.quad(P(sg * 2.071, -.17, .3), P(sg * 2.071, .17, .3), P(sg * 2.086, .17, .44), P(sg * 2.086, -.17, .44), null, k === TAXI ? [.85, .85, .82] : [.85, .65, .03]);
  if (k === TAXI) { B.quad(P(-.5, -.2, 1.45), P(-.5, .2, 1.45), P(-.5, .2, 1.58), P(-.5, -.2, 1.58), null, [.9, .9, .85]); B.quad(P(-.38, -.2, 1.45), P(-.38, .2, 1.45), P(-.38, .2, 1.58), P(-.38, -.2, 1.58), null, [.9, .9, .85]); B.quad(P(-.5, -.2, 1.58), P(-.5, .2, 1.58), P(-.38, .2, 1.58), P(-.38, -.2, 1.58), null, [.9, .9, .85]); }
}
/* poste de concreto con brazo y luminaria */
function poste(O, p, hacia, h) { const z = suelo(p[0], p[1]); cyl(O.parts, p, z - .3, .15, .1, h + .5, O.M.hormigon, 8); box(O.parts, [p[0] + hacia[0] * .8, p[1] + hacia[1] * .8], z + h, 1.7, .1, .1, hacia, O.M.poste, false); const m = new THREE.Mesh(new THREE.BoxGeometry(.6, .12, .26), O.M.luz); m.position.set(p[0] + hacia[0] * 1.5, z + h - .08, -(p[1] + hacia[1] * 1.5)); m.rotation.y = Math.atan2(hacia[1], hacia[0]); m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); }
function tanque(O, M, p, z) { box(O.parts, p, z, 1.1, 1.1, .4, [1, 0], O.M.hormigon); cyl(O.parts, p, z + .4, .5, .46, 1.05, M.tanque, 12); }

/* ───────── las casas ───────── */
/* hilera de dos pisos color crema: cada pareja de casas comparte una bóveda verde volada sobre la medianera (una ventana por casa
   bajo su paño verde) y a cada lado quedan el paño liso y el balcón de antepecho verde con tubo blanco bajo su cornisa de cajón.
   Abajo, ventanas con reja blanca bajo dintel verde y la puerta en un nicho de arco. o.arcoE: extremo (0 o 1) cuyo testero lleva bóveda */
function hileraArco(O, M, A, F, Wd, n, sem, o) {
  const B = O.buf(M.est), Bd = O.buf(M.fach, false), Bt = O.buf(M.fib), z = ZP + .1, wv = F.L / n, L = F.L, H1 = 2.55, HE = 5.15, ZS = 5.35, FA = .7, VU = .12, AV = .34, cr = C.crema, vd = C.verde;
  const T = lado(F.pt(L, -Wd), F.pt(0, -Wd)), E1 = lado(F.pt(L, 0), F.pt(L, -Wd)), E0 = lado(F.pt(0, -Wd), F.pt(0, 0)), rise = Wd / 2 * .26, zR = z + HE + rise;
  pano(B, F, 0, L, 0, z - .9, z + H1, cr);
  for (let i = 0; i < n; i++) {
    const par = i & 1, iv = (q0, q1) => par ? [i * wv + q0, i * wv + q1] : [(i + 1) * wv - q1, (i + 1) * wv - q0], at = q => par ? i * wv + q : (i + 1) * wv - q, h = hash(sem + i * 7.3), v = !par;
    const [a0, a1] = iv(1.72, 3.05), [b0, b1] = iv(3.05, 4.8), [c0, c1] = iv(4.8, wv), zb = z + H1;
    caj(B, F, a0, a1, 0, VU, zb, z + HE, cr, 2); caj(B, F, c0, c1, 0, VU, zb, z + HE, cr, 2);
    /* el balcón: hueco, losa, antepecho verde por tres lados, dos tubos blancos y la cornisa de cajón */
    pano(B, F, b0, b1, -.8, zb, z + HE, cr); for (const s of [b0, b1]) B.quad(p3(F, s, -.8, zb), p3(F, s, VU, zb), p3(F, s, VU, z + HE), p3(F, s, -.8, z + HE), uvm(.92, HE - H1), cr);
    caj(B, F, b0, b1, -.8, .5, zb - .12, zb, cr, 2); caj(B, F, b0 - .03, b1 + .03, .38, .5, zb - .14, zb + .52, vd, 2); caj(B, F, b0 - .03, b0 + .09, VU, .38, zb - .14, zb + .52, vd, 2); caj(B, F, b1 - .09, b1 + .03, VU, .38, zb - .14, zb + .52, vd, 2);
    for (const dz of [.68, .9]) caj(B, F, b0, b1, .42, .46, zb + dz, zb + dz + .04, C.blanco, 2); for (const s of [b0 + .04, (b0 + b1) / 2, b1 - .04]) caj(B, F, s - .02, s + .02, .42, .46, zb + .52, zb + .92, C.blanco, 0);
    caj(B, F, b0 - .05, b1 + .05, -.1, .5, z + HE - .62, z + HE + .04, vd, 2); pon(Bd, A, F, 'pb', (b0 + b1) / 2, zb + .02, -.775, { v });
    /* planta baja */
    const g1 = at(.95), g2 = at(3.92);
    pon(Bd, A, F, h < .5 ? 'vg1' : 'vg2', g1, z + .95, .025, { v }); caj(B, F, g1 - .78, g1 + .78, -.05, .04, z + 2.34, z + 2.55, vd, 0); if (h > .35) caj(B, F, g1 - .78, g1 + .78, -.05, .04, z + .22, z + .9, vd, 0);
    pon(Bd, A, F, h < .62 ? 'pa1' : 'pa2', at(2.42), z + .06, .025, { v }); pon(Bd, A, F, h < .5 ? 'vg2' : 'vg1', g2, z + .95, .025, { v }); caj(B, F, g2 - .78, g2 + .78, -.05, .04, z + 2.34, z + 2.55, vd, 0);
    if (wv - 4.8 > .7) pon(Bd, A, F, 'cont', at(4.8 + (wv - 4.8) / 2), z + 1.2, .025);
    /* trasera: patio de ropas */
    const st = L - (i + .5) * wv, ht = hash(sem + i * 3.9 + 5); pon(Bd, A, T, 'va' + (1 + ((ht * 2.99) | 0)), st - 1.2, z + H1 + 1, .025); pon(Bd, A, T, 'vb', st + 1.3, z + H1 + 1.5, .025); pon(Bd, A, T, 'ptr', st + 1.4, z + .05, .025); pon(Bd, A, T, 'vr2', st - 1.1, z + 1, .025, { w: 1.1 });
    /* cubierta a dos aguas, casa por casa */
    const s0 = i * wv - (i ? 0 : .25), s1 = (i + 1) * wv + (i === n - 1 ? .25 : 0), g = .8 + hash(sem + i * 9.1) * .2, col = [g, g, g * .98];
    faldon(Bt, p3(F, s0, -Wd / 2, zR), p3(F, s1, -Wd / 2, zR), p3(F, s1, VU + .25, z + HE - .03), p3(F, s0, VU + .25, z + HE - .03), col); faldon(Bt, p3(F, s1, -Wd / 2, zR), p3(F, s0, -Wd / 2, zR), p3(F, s0, -Wd - .2, z + HE - .03), p3(F, s1, -Wd - .2, z + HE - .03), col);
    if (hash(sem + i * 4.9) < .4) tanque(O, M, F.pt((i + .5) * wv, -Wd * .72), z + HE + rise * .5);
  }
  /* las bóvedas, una por pareja: cuerpo volado, pilastra en la medianera, dos paños verdes y una ventana bajo cada uno */
  const boveda = (Fx, sc, fondo, sm) => { const s0 = sc - 1.72, s1 = sc + 1.72, zt = arco(B, Fx, s0, s1, 0, AV, z + H1 - .1, z + ZS, FA, cr);
    lomo(Bt, Fx, s0 - .05, s1 + .05, -fondo, AV + .05, zt, .04, C.lomo); tiraZ(B, Fx, s0, s1, -fondo, z + HE, zt, cr); for (const s of [s0, s1]) B.quad(p3(Fx, s, -fondo, z + HE), p3(Fx, s, 0, z + HE), p3(Fx, s, 0, z + ZS), p3(Fx, s, -fondo, z + ZS), uvm(fondo, ZS - HE), cr);
    caj(B, Fx, sc - .13, sc + .13, AV - .05, AV + .04, z + H1 - .1, zt(sc) - .02, cr, 0);
    [[s0 + .06, sc - .13], [sc + .13, s1 - .06]].forEach(([g0, g1], kv) => { const m = (g0 + g1) / 2; tiraZ(B, Fx, g0, g1, AV + .02, z + 4.62, s => zt(s) - .07, C.verdeP); pon(Bd, A, Fx, 'va' + (1 + ((hash(sm + kv * 2.3) * 2.99) | 0)), m, z + H1 + .75, AV + .03, { v: !!kv }); }); };
  for (let k = 0; k * 2 + 1 < n; k++) boveda(F, (2 * k + 1) * wv, 3.4, sem + k * 3.1);
  O.losa(tira(F, -.3, L + .3, .02, 1.3), null, .16, O.S.con, 2, null, 4);
  /* trasera y testeros */
  pano(B, T, 0, L, 0, z - .9, z + HE, cr);
  [E0, E1].forEach((E, k) => { pano(B, E, 0, Wd, 0, z - .9, z + HE, cr); B.tri(p3(E, 0, 0, z + HE), p3(E, Wd, 0, z + HE), p3(E, Wd / 2, 0, zR), [0, zr(z + HE), Wd / T3, zr(z + HE), Wd / 2 / T3, zr(zR)], cr);
    if (o && o.arcoE === k) { const VO = .5, zp = z + HE + .32, E2 = lado(E.pt(0, VO), E.pt(Wd, VO)); caj(B, E, .1, Wd - .1, -.2, VO, z + H1 + .05, zp, cr, 2); caj(B, E, .04, Wd - .04, -.24, VO + .06, zp, zp + .09, vd, 2); const sc = k ? 2.15 : Wd - 2.15, so = k ? 5.2 : Wd - 5.2; boveda(E2, sc, 1.6, sem + 40 + k); caj(B, E, sc - 1.6, sc + 1.6, -.05, .05, z, z + H1 + .05, C.verdeP, 0); for (const d of [-.8, .8]) pon(Bd, A, E, d < 0 ? 'vg1' : 'vg2', sc + d, z + .95, .075, { w: 1.3 }); caj(B, E, sc - .1, sc + .1, 0, .12, z, z + H1 + .05, cr, 0); pon(Bd, A, E2, 'va1', so, z + H1 + .95, .025, { w: 1.2 }); pon(Bd, A, E, 'vr2', so, z + 1, .025, { w: 1.1 }); }
    else { pon(Bd, A, E, 'va1', Wd / 2, z + H1 + .95, .025, { w: 1.2 }); pon(Bd, A, E, 'vr2', Wd / 2, z + 1, .025, { w: 1.1 }); } });
  COO.casas += n; return { T, E0, E1 };
}

/* la hilera de la calle, como en la vista de calle: blanco hueso con marcos verdes. En el segundo, cada casa saca una caja de media habitación
   (ventana y paño liso) y deja al lado un vano hundido con ventanal y balcón de forja. Arriba cambia de sur a norte: tercer piso retirado con
   ventanas en banda tras un faldón de cubierta (R); terraza de antepecho verde volado con baranda negra y medianeros rematados (F); y, junto al
   portón, la casa de tres pisos con su terraza bajo teja de barro (T) */
const TERCERO = ['R', 'R', 'R', 'R', 'F', 'F', 'F', 'T'];
function hileraCalle(O, M, A, F, Wd, n, sem) {
  const B = O.buf(M.est), Bd = O.buf(M.fach, false), Bt = O.buf(M.fib), Bj = O.buf(O.T.teja), z = ZP + .1, wv = F.L / n, L = F.L, H1 = 2.6, H2 = 5.2, HT = 7.75, RT = 3.1, VA = .55, RR = 1.2, QA = 3.25, bl = C.blanco, vd = C.verde;
  const T = lado(F.pt(L, -Wd), F.pt(0, -Wd)), E1 = lado(F.pt(L, 0), F.pt(L, -Wd)), E0 = lado(F.pt(0, -Wd), F.pt(0, 0)), zC = z + HT + 1, zF = z + HT + .12, zB = z + HT - .3, z3 = z + H2 + 2.2, tipo = i => TERCERO[i % TERCERO.length];
  /* perfil de la cubierta de cada tipo, del frente (g = 0) al fondo */
  const perf = (t, g) => t === 'R' ? (g < RR ? lerp(z + H2 + .3, z + H2 + .62, g / RR) : lerp(z3 + .16, zB, (g - RR) / (Wd - RR))) : t === 'F' && g < RT ? z + H2 : g < RT ? lerp(zF, zC, g / RT) : lerp(zC, zB, (g - RT) / (Wd - RT));
  pano(B, F, 0, L, 0, z - .9, z + H2, bl); caj(B, F, -.03, L + .03, -.05, .07, z, z + .22, C.gris, 1);
  O.losa(tira(F, 0, L, .02, 2), null, .16, M.tabl, 1.6, null, 5);
  for (let i = 0; i < n; i++) {
    const t = tipo(i), par = i > 3 && (i & 1), s0 = i * wv, s1 = s0 + wv, at = q => par ? s1 - q : s0 + q, tr = (q0, q1) => par ? [s1 - q1, s1 - q0] : [s0 + q0, s0 + q1], v = !!par, h = hash(sem + i * 5.3), g = .8 + hash(sem + i * 9.1) * .2, col = [g, g, g * .98];
    const [a0, a1] = tr(.07, QA), qb = (QA + wv) / 2;
    /* bajo: garaje, puerta y ventana enrejada; en la primera casa, el ventanal de madera sube los dos pisos */
    pon(Bd, A, F, h < .6 ? 'gar1' : 'gar2', at(1.65), z + .04, .025, { v }); if (i) { pon(Bd, A, F, 'pt2', at(3.72), z + .04, .025, { v }); pon(Bd, A, F, h < .4 ? 'vr1' : 'vr2', at(5.08), z + .85, .025, { v }); } else pon(Bd, A, F, 'pm1', at(qb), z + .15, .025, { v });
    aplique(DT, F, at(3.1), .02, z + 1.95); if (h > .3) for (const q of [3.1, 4.35]) maceta(DT, F.pt(at(q), .3), z + .06, 1.3, i * 3 + q); pon(Bd, A, F, 'cont', at(wv - .24), z + 1.3, .02, { w: .24 });
    /* segundo: la caja volada, con su piso y sus marcos verdes, y el vano hundido */
    caj(B, F, a0, a1, 0, VA, z + H1 - .06, z + H2, bl, 2); caj(B, F, a0 - .07, a1 + .07, -.02, VA + .05, z + H1 - .2, z + H1 + .02, vd, 2); for (const s of [a0, a1]) caj(B, F, s - .07, s + .07, 0, VA + .05, z + H1, z + H2, vd, 0);
    pon(Bd, A, F, 'vm' + (1 + ((h * 2.99) | 0)), at(.95), z + H1 + .32, VA + .02, { v }); if (h > .55) pon(Bd, A, F, 'vm' + (1 + (((h * 7.1) % 1 * 2.99) | 0)), at(2.42), z + H1 + .32, VA + .02, { v, w: 1.15 });
    { const [b0, b1] = tr(QA + .1, wv); caj(B, F, b0, b1, -.05, .06, z + H1 - .2, z + H1 + .02, vd, 2); const w = 1.8, c = at(qb); pon(Bd, A, F, h < .5 ? 'pm1' : 'pm2', c, z + H1 + .16, .025, { v }); if (i) { liston(DT.L, F, c - w / 2 - .25, c + w / 2 + .25, 0, VA + .12, z + H1 + .02, z + H1 + .13, C.gris); balconcillo(DT, F, c - w / 2 - .22, c + w / 2 + .22, .02, VA + .05, z + H1 + .14, .95); if (h > .35) for (const d of [-.8, .8]) maceta(DT, F.pt(c + d, VA - .1), z + H1 + .14, .75, i + d); } }
    /* tercero */
    if (t === 'R') {
      caj(B, F, s0, s1, -.05, VA + .1, z + H2 - .16, z + H2 + .1, vd, 2);
      faldon(i ? Bt : Bj, p3(F, s0, -RR, z + H2 + .66), p3(F, s1, -RR, z + H2 + .66), p3(F, s1, VA + .4, z + H2 + .1), p3(F, s0, VA + .4, z + H2 + .1), i ? col : null, i ? 3 : 2.4); liston(DT.L, F, s0, s1, VA + .3, VA + .42, z + H2 + .02, z + H2 + .11, C.gris);
      pano(B, F, s0, s1, -RR, z + H2, z3 + .1, bl); pon(Bd, A, F, 'vc', at(1.75), z + H2 + .92, -RR + .025, { v }); pon(Bd, A, F, 'vc', at(4.55), z + H2 + .92, -RR + .025, { v: !v, w: 2.3 });
      caj(B, F, s0, s1, -RR - .1, -RR + .42, z3 + .02, z3 + .24, vd, 2); caj(B, F, s0 - .04, s0 + .04, -RR - .1, -RR + .12, z + H2 + .6, z3 + .1, vd, 0);
      faldon(Bt, p3(F, s1, -RR + .1, z3 + .26), p3(F, s0, -RR + .1, z3 + .26), p3(F, s0, -Wd - .25, zB - .05), p3(F, s1, -Wd - .25, zB - .05), col);
    } else {
      const zt = z + H2 + .06, vu = VA + .12; pano(B, F, s0, s1, -RT, z + H2, zC, bl); pon(Bd, A, F, h < .5 ? 'pm2' : 'pm1', at(2), zt + .06, -RT + .025, { v }); pon(Bd, A, F, 'vm' + (1 + (((h * 5.7) % 1 * 2.99) | 0)), at(4.6), zt + .35, -RT + .025, { v });
      caj(B, F, s0, s1, -RT, vu, z + H2 - .2, zt, C.gris, 2);
      if (t === 'T') { const ze = zF - .3; caj(B, F, s0, s1, vu - .04, vu + .1, z + H2 - .3, zt + .1, vd, 2); balconcillo(DT, F, s0 + .05, s1 - .05, -.1, vu, zt + .04, .92); for (const q of [.5, 1.4, 3, 4.2, 5.4]) if (q < wv) maceta(DT, F.pt(s0 + q, vu - .28), zt, 1.1, q * 3 + i);
        faldon(Bj, p3(F, s0, -RT, zC), p3(F, s1, -RT, zC), p3(F, s1, vu + .3, ze), p3(F, s0, vu + .3, ze), null, 2.4); liston(DT.L, F, s0, s1, vu + .2, vu + .32, ze - .16, ze - .01, C.verdeO);
        for (const s of [s0 + .12, (s0 + s1) / 2, s1 - .12]) { const q = F.pt(s, vu - .08); tronco(DT.L, q, zt, ze - .1, .07, .06, 8, C.blanco); tronco(DT.L, q, ze - .28, ze - .1, .07, .13, 8, C.blanco); } aplique(DT, F, (s0 + s1) / 2, -RT + .02, zt + 1.9); }
      else { caj(B, F, s0, s1, vu - .5, vu, z + H2 - .16, z + H2 + .42, vd, 2); liston(DT.L, F, s0, s1, vu - .06, vu + .07, z + H2 + .38, z + H2 + .47, C.verdeO); barandal(DT, F, s0 + .2, s1 - .2, vu - .2, z + H2 + .42, .68); for (const q of [.9, 2.3, 4, 5.2]) if (hash(q + i) < .7) maceta(DT, F.pt(s0 + q, vu - .36), z + H2 + .42, 1, q * 5 + i);
        /* pérgola de lámina al fondo de la terraza */
        faldon(Bt, p3(F, s0, -RT - .05, zC + .05), p3(F, s1, -RT - .05, zC + .05), p3(F, s1, -RT + 1.5, zC - .4), p3(F, s0, -RT + 1.5, zC - .4), col); for (const s of [s0 + .2, s1 - .2]) barra(DT.H, p3(F, s, -RT + 1.4, zt), p3(F, s, -RT + 1.4, zC - .4), .03); }
      faldon(Bt, p3(F, s1, -RT, zC), p3(F, s0, -RT, zC), p3(F, s0, -Wd - .25, zB - .05), p3(F, s1, -Wd - .25, zB - .05), col);
    }
    if (hash(sem + i * 4.9) < .6) tanque(O, M, F.pt((i + .5) * wv, -Wd * .7), perf(t, Wd * .7) - .15);
    /* trasera, hacia el callejón */
    const st = L - (i + .5) * wv; pon(Bd, A, T, 'ptr', st + 1.6, z + .05, .025); pon(Bd, A, T, 'vr2', st - 1.2, z + 1, .025, { w: 1.2 }); for (const hh of [H1, H2]) { pon(Bd, A, T, 'va' + (1 + ((hash(sem + i * 2.9 + hh) * 2.99) | 0)), st - 1.2, z + hh + .9, .025); pon(Bd, A, T, 'vb', st + 1.5, z + hh + 1.4, .025); } tronco(DT.L, T.pt(st + 2.7, .08), z, zB, .055, .055, 8, C.gris);
  }
  /* medianeros: donde cambia el perfil entre vecinos, el muro que asoma; entre terrazas, muro escalonado con remate a dos aguas */
  for (let i = 1; i < n; i++) { const a = tipo(i - 1), b = tipo(i), Lb = lado(F.pt(i * wv, 0), F.pt(i * wv, -Wd)); if (a !== b) tiraZ(B, Lb, 0, Wd, 0, s => Math.min(perf(a, s), perf(b, s)), s => Math.max(perf(a, s), perf(b, s)), bl);
    if (a !== 'F' && b !== 'F') continue; caj(B, F, i * wv - .1, i * wv + .1, -RT, -.6, z + H2, z + H2 + 1.75, bl, 1); caj(B, F, i * wv - .16, i * wv + .16, -.6, VA + .14, z + H2 + .4, z + H2 + 1.35, bl, 1); const q = F.pt(i * wv, VA - .08); caj(B, F, i * wv - .22, i * wv + .22, VA - .32, VA + .18, z + H2 + 1.35, z + H2 + 1.45, C.gris, 2); tronco(DT.L, q, z + H2 + 1.45, z + H2 + 1.72, .3, .02, 4, C.gris, Math.atan2(F.d[1], F.d[0]) + .785); if (i === 6) farolNegro(DT, F.pt(i * wv, -.3), z + H2 + 1.35, .9); }
  pano(B, T, 0, L, 0, z - .9, zB, bl);
  /* testeros: al sur, culata con cuadrícula de bandas verdes y una sola ventanita; al norte, dos columnas de ventanas altas con balconcillo */
  for (const [E, fin, gs] of [[E1, n - 1, q => q], [E0, 0, q => Wd - q]]) { const tp = tipo(fin), r0 = tp === 'R' ? RR : RT, fz = s => perf(tp, gs(s)), tramo = (g0, g1) => { const a = Math.min(gs(g0), gs(g1)), b = Math.max(gs(g0), gs(g1)); tiraZ(B, E, a, b, 0, z + H2, fz, bl); tiraZ(B, E, a, b, .05, s => fz(s) - .2, s => fz(s) + .02, vd); }, vg = (q, zz, k, o) => pon(Bd, A, E, k, gs(q), zz, .025, o);
    pano(B, E, 0, Wd, 0, z - .9, z + H2, bl); for (const hh of [H1, H2]) caj(B, E, -.03, Wd + .03, -.05, .07, z + hh - .16, z + hh + .04, vd, 2);
    if (tp === 'R') { tramo(.01, RR - .01); for (const q of [.08, 2.6, 5.3, 8, Wd - .08]) if (q < Wd) { const s = gs(q); caj(B, E, s - .08, s + .08, -.05, .06, z, Math.min(perf('R', q) - .1, z3), vd, 0); } vg(3.6, z + H1 + 1.5, 'vb'); vg(6.6, z + .95, 'vr2'); }
    else { for (const q of [5.3, 8.4]) { vg(q, z + H1 + .3, 'vm2', { w: 1.2 }); vg(q, z + H2 + .3, 'vm3', { w: 1.2 }); } vg(1.75, z + H1 + .3, 'vm1'); vg(5.3, z + .85, 'vr1'); vg(8.5, z + .04, 'pt1'); vg(2, z + .85, 'vr2'); const a = Math.min(gs(-VA), gs(RT)), b = Math.max(gs(-VA), gs(RT)); barandal(DT, E, a, b, -.06, z + H2 + .06, .92); caj(B, E, Math.min(gs(-VA - .1), gs(0)), Math.max(gs(-VA - .1), gs(0)), -.6, .02, z + H1 + .02, z + H2, bl, 0); }
    tramo(r0, Wd); }
  COO.casas += n; return { T, E0, E1 };
}

/* la hilera de la plazoleta: dos pisos color crema con franja verde en la losa y cornisa verde, faldón de fibrocemento hacia el frente
   y, en algunas, un tercer piso retranqueado. Puertas con reja negra y ventanas de madera con balconcillo */
function hileraPlaza(O, M, A, F, Wd, n, sem, tercer) {
  const B = O.buf(M.est), Bd = O.buf(M.fach, false), Bt = O.buf(M.fib), z = ZP + .1, wv = F.L / n, L = F.L, H1 = 2.55, HE = 5.15, R3 = 2.7, ZK = z + HE + .95, ZA = z + 7.95, ZB = z + 7.3, cr = C.crema, vd = C.verde, os = [.62, .62, .63];
  const T = lado(F.pt(L, -Wd), F.pt(0, -Wd));
  pano(B, F, 0, L, 0, z - .9, z + HE, cr); caj(B, F, -.03, L + .03, -.05, .06, z + H1 - .18, z + H1 + .12, vd, 2); caj(B, F, -.06, L + .06, -.05, .14, z + HE - .24, z + HE + .02, vd, 2);
  for (let i = 0; i < n; i++) { const par = i & 1, s0 = i * wv, s1 = s0 + wv, at = q => par ? s1 - q : s0 + q, v = !!par, h = hash(sem + i * 4.7);
    pon(Bd, A, F, 'pt2', at(1.15), z + .04, .025, { v }); pon(Bd, A, F, h < .5 ? 'vr1' : 'vr2', at(3.9), z + .95, .025, { v }); box(O.parts, F.pt(at(2), .08), z + 2, .14, .12, .2, F.d, O.M.luz, false);
    pon(Bd, A, F, 'vm' + (1 + ((h * 2.99) | 0)), at(1.55), z + H1 + .3, .025, { v }); pon(Bd, A, F, 'vm' + (1 + (((h * 7.3) % 1 * 2.99) | 0)), at(4.25), z + H1 + .3, .025, { v });
    faldon(Bt, p3(F, s0, -R3, ZK), p3(F, s1, -R3, ZK), p3(F, s1, .4, z + HE - .03), p3(F, s0, .4, z + HE - .03), os);
    if (tercer[i]) { pano(B, F, s0, s1, -R3, z + HE, ZA, cr); caj(B, F, s0, s1, -R3 - .05, -R3 + .1, ZA - .2, ZA + .02, vd, 2); pon(Bd, A, F, 'va1', at(1.6), ZK + .2, -R3 + .025, { v }); pon(Bd, A, F, 'va3', at(4.2), ZK + .2, -R3 + .025, { v });
      faldon(Bt, p3(F, s0, -R3 + .3, ZA + .06), p3(F, s1, -R3 + .3, ZA + .06), p3(F, s1, -Wd - .2, ZB), p3(F, s0, -Wd - .2, ZB), os);
      for (const s of [s0, s1]) { const Lb = lado(F.pt(s, -R3), F.pt(s, -Wd)); tiraZ(B, Lb, 0, Lb.L, 0, z + HE, q => lerp(ZA, ZB, q / Lb.L), cr); }
      pano(B, T, L - s1, L - s0, 0, z - .9, ZB, cr); }
    else { faldon(Bt, p3(F, s1, -R3, ZK), p3(F, s0, -R3, ZK), p3(F, s0, -Wd - .2, z + HE - .03), p3(F, s1, -Wd - .2, z + HE - .03), os); pano(B, T, L - s1, L - s0, 0, z - .9, z + HE, cr); }
    pon(Bd, A, T, 'vb', L - (s0 + s1) / 2, z + H1 + 1.4, .025); }
  for (const [E, i, gs] of [[lado(F.pt(L, 0), F.pt(L, -Wd)), n - 1, q => q], [lado(F.pt(0, -Wd), F.pt(0, 0)), 0, q => Wd - q]]) {
    const perfil = tercer[i] ? q => q < R3 ? lerp(z + HE, ZK, q / R3) : lerp(ZA, ZB, (q - R3) / (Wd - R3)) : q => q < R3 ? lerp(z + HE, ZK, q / R3) : lerp(ZK, z + HE, (q - R3) / (Wd - R3));
    pano(B, E, 0, Wd, 0, z - .9, z + HE, cr); caj(B, E, -.03, Wd + .03, -.05, .06, z + H1 - .18, z + H1 + .12, vd, 2); tiraZ(B, E, 0, Wd, 0, z + HE, s => perfil(gs(s)), cr); pon(Bd, A, E, 'vm2', Wd / 2, z + H1 + .3, .025); }
  O.losa(tira(F, -.2, L + .2, .02, 1.7), null, .13, O.S.ado, 2.6, null, 4);
  COO.casas += n;
}

/* casa suelta del fondo, sobre su planta: crema o blanca, con la franja y la cornisa verdes y cubierta de fibrocemento (a dos aguas
   la de planta recta, a cuatro la quebrada); puertas y ventanas solo donde hay aire */
function casaFondo(O, M, A, P, id, ocupado) {
  const B = O.buf(M.est), Bd = O.buf(M.fach, false), z = ZP + .1, h = hash(id * .0173), h2 = hash(id * .031 + 2), ar = Math.abs(areaP(P)), cj = caja(P), recta = ar > .82 * cj.L * cj.W && P.length === 4, np = ar < 16 ? 1 : h < .4 && ar > 28 ? 3 : 2, H1 = 2.55, HE = np === 1 ? 2.75 : np === 2 ? 5.15 : 7.75, pp = 0, col = [C.crema, C.blanco, C.crema, C.hueso][(h2 * 4) | 0], n = P.length;
  for (let k = 0; k < n; k++) { const F = lado(P[k], P[(k + 1) % n]); if (F.L < .3) continue;
    pano(B, F, 0, F.L, 0, z - .9, z + HE + pp, col); for (let f = 1; f < np; f++) caj(B, F, 0, F.L, -.05, .05, z + f * 2.6 - .2, z + f * 2.6 + .1, C.verde, 2); caj(B, F, -.04, F.L + .04, -.05, .1, z + HE - .2, z + HE + .02, C.verde, 2);
    const m = F.pt(F.L / 2, 3); if (F.L < 2.4 || ocupado(m[0], m[1])) continue;
    const nv = Math.max(1, Math.round(F.L / 3.2)); for (let q = 0; q < nv; q++) { const s = F.L * (q + .5) / nv, r = hash(id * .7 + k * 3.3 + q * 1.7), w = Math.min(1.4, F.L / nv - .5);
      if (q === 0 && F.L > 3.4) pon(Bd, A, F, r < .5 ? 'pt2' : 'pt1', s, z + .04, .025); else pon(Bd, A, F, r < .5 ? 'vr1' : 'vr2', s, z + .95, .025, { w });
      for (let f = 1; f < np; f++) pon(Bd, A, F, f === 2 ? 'va' + (1 + ((r * 2.99) | 0)) : 'vm' + (1 + ((r * 2.99) | 0)), s, z + f * 2.6 + (f === 2 ? .95 : .3), .025, { w }); } }
  if (recta) { const zc = O.dosAguas(cj, z + HE, M.fib, 3, 1, null, { vuelo: .25, pend: .3 }), pt = (u, v, zz) => { const q = cj.pt(u, v); return [q[0], q[1], zz]; }; for (const su of [-1, 1]) B.tri(pt(su * cj.L / 2, -cj.W / 2, z + HE), pt(su * cj.L / 2, cj.W / 2, z + HE), pt(su * cj.L / 2, 0, zc), null, col); }
  else O.cuatroAguas(P, null, z + HE, M.fib, 3, cj, { pend: .3, alto: 1.5, malla: 1.8 });
  COO.casas++;
}

/* un bloque de cinco pisos de bloque pintado: al sur, franjas de ventana con antepecho verde, de dos en dos; al norte, las cajas de
   escalera voladas, rayadas de verde y más altas que el antepecho; azotea plana con tanques y chorreras de lluvia */
function bloque(O, M, A, P, sem, este) {
  const cj = caja(P), L2 = cj.L / 2, W2 = cj.W / 2, z = ZP + .1, PH = 2.75, pp = .9, zT = z + 5 * PH, zc = zT + pp, B = O.buf(M.bloq), Bd = O.buf(M.fach, false), Be = O.buf(M.est), Bc = O.buf(M.chorro, false, 1), bl = C.bloque, sn = cj.ux > 0 ? 1 : -1;
  const q = (u, v) => cj.pt(u * sn * L2, v * sn * W2), FSu = lado(q(-1, -1), q(1, -1)), FNo = lado(q(1, 1), q(-1, 1)), FEa = lado(q(1, -1), q(1, 1)), FWe = lado(q(-1, 1), q(-1, -1)), L = FSu.L, nb = Math.max(2, Math.round(L / 3.6)), bw = L / nb, nt = L > 17 ? 3 : 2;
  for (const F of [FSu, FNo, FEa, FWe]) { pano(B, F, 0, F.L, 0, z - .9, zc, bl); caj(Be, F, -.06, F.L + .06, -.22, .06, zc - .02, zc + .08, C.gris, 2); Bc.quad(p3(F, 0, .012, zc - 2.7), p3(F, F.L, .012, zc - 2.7), p3(F, F.L, .012, zc - .02), p3(F, 0, .012, zc - .02), [0, 0, F.L / 5, 0, F.L / 5, 1, 0, 1]); }
  /* relieve: zócalo verde, cinta de cada losa, pilastras de esquina, cornisa y bajantes */
  for (const F of [FSu, FNo, FEa, FWe]) { caj(Be, F, -.05, F.L + .05, -.05, .06, z - .9, z + .55, C.verdeO, 2); for (let f = 1; f < 5; f++) caj(Be, F, -.04, F.L + .04, -.05, .05, z + f * PH - .2, z + f * PH - .02, C.verdeC, 3); caj(Be, F, -.14, F.L + .14, -.05, .14, zT - .06, zT + .1, C.verde, 3); for (const c of [.18, F.L - .18]) caj(Be, F, c - .22, c + .22, -.05, .085, z + .55, zT - .06, C.hueso, 0); }
  for (const [F, c] of [[FSu, .7], [FSu, L - .7], [FNo, .7], [FNo, L - .7], [FWe, .7]]) { barra(DT.L, F.pt(c, .13).concat(z), F.pt(c, .13).concat(zT), .05, C.gris); for (let f = 0; f < 5; f++) liston(DT.L, F, c - .09, c + .09, .05, .19, z + f * PH + 1.3, z + f * PH + 1.36, C.gris); }
  /* sur: dos franjas por vano */
  for (let b = 0; b < nb; b++) for (let f = 0; f < 5; f++) { const r = hash(sem + b * 3.7 + f * 1.9); pon(Bd, A, FSu, 'bw' + (1 + ((r * 2.99) | 0)), (b + .34) * bw, z + f * PH, .025); pon(Bd, A, FSu, 'bn' + (1 + (((r * 7.7) % 1 * 1.99) | 0)), (b + .78) * bw, z + f * PH, .025); }
  /* norte: escaleras y, entre ellas, la franja de las cocinas */
  const tor = []; for (let k = 0; k < nt; k++) tor.push(L * (k + .5) / nt);
  for (const s of tor) { caj(B, FNo, s - 1.3, s + 1.3, -.05, 1.25, z - .9, zc + 1, bl, 1); caj(Be, FNo, s - .45, s + .45, 1.2, 1.27, z + PH, zc + 1, C.verdeO, 0); for (let f = 1; f < 5; f++) pon(Bd, A, FNo, 'lou', s, z + f * PH + 1.2, 1.29); pon(Bd, A, FNo, 'ptr', s, z + .05, 1.275);
    liston(DT.L, FNo, s - 1.15, s + 1.15, 1.2, 2.25, z + 2.52, z + 2.64, C.hueso); liston(DT.L, FNo, s - 1.2, s + 1.2, 2.2, 2.29, z + 2.46, z + 2.7, C.verde); for (const d of [-.95, .95]) barra(DT.H, [...FNo.pt(s + d, 1.25), z + 3.2], [...FNo.pt(s + d, 2.2), z + 2.66], .02);
    liston(DT.L, FNo, s - .95, s + .95, 1.2, 1.75, z - .2, z + .1, C.gris); liston(DT.L, FNo, s + .72, s + 1.12, 1.24, 1.32, z + 1.1, z + 1.75, C.gris); for (const d of [-1.62, 1.62]) maceta(DT, FNo.pt(s + d, .8), z, 1.25, s * 3 + d);
    for (const d of [-1.3, 1.3]) liston(DT.L, FNo, s + d - .1, s + d + .1, 1.1, 1.3, z + .55, zc + 1, C.hueso); liston(DT.L, FNo, s - 1.42, s + 1.42, 0, 1.38, zc + .98, zc + 1.12, C.verde); box(O.parts, FNo.pt(s, 1.33), z + 2.3, .16, .12, .2, FNo.d, O.M.luz, false); }
  for (let b = 0; b < nb; b++) { const s = (b + .5) * bw; if (tor.some(t => Math.abs(t - s) < 2.1)) continue; for (let f = 0; f < 5; f++) { pon(Bd, A, FNo, 'bn' + (1 + ((hash(sem + b * 2.1 + f * 5.3) * 1.99) | 0)), s - .5, z + f * PH, .025); pon(Bd, A, FNo, 'vb', s + .7, z + f * PH + 1.5, .025); } }
  /* testeros: el del oriente, con su raya verde y la rejilla arriba */
  if (este) { const c = FEa.L * .66; caj(B, FEa, c - 1.1, c + 1.1, -.05, .45, z - .9, zc + 1, bl, 1); caj(Be, FEa, c - .5, c + .5, .4, .47, z + PH, zc + 1, C.verdeO, 0); pon(Bd, A, FEa, 'lou', c, zc - .6, .49); pon(Bd, A, FEa, 'lou', c, z + 2 * PH + 1.2, .49); }
  { const c = FWe.L * .5; caj(B, FWe, c - 1.1, c + 1.1, -.05, .4, z - .9, zc + 1, bl, 1); caj(Be, FWe, c - .5, c + .5, .35, .42, z + PH, zc + 1, C.verdeO, 0); caj(Be, FWe, c - 1.2, c + 1.2, -.05, .5, zc + .98, zc + 1.12, C.verde, 1); for (let f = 1; f < 5; f++) { pon(Bd, A, FWe, 'vb', c, z + f * PH + 1.5, .44); for (const d of [-1, 1]) if (c + d * 2.6 > 1.2 && c + d * 2.6 < FWe.L - 1.2) pon(Bd, A, FWe, 'bn' + (1 + (f + (d > 0)) % 2), c + d * 2.6, z + f * PH, .025); } }
  O.tapa([q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)], null, zT + .2, O.T.losa, 8, cj); for (const u of [-.45, .3]) tanque(O, M, q(u, -.3), zT + .2);
  O.losa(tira(FNo, -.6, L + .6, .02, 1.2), null, .16, O.S.con, 2, null, 4); O.losa(tira(FSu, -.6, L + .6, .02, 1.2), null, .16, O.S.con, 2, null, 4);
  return { FSu, FNo, FEa, FWe };
}

/* ───────── explanada, vegetación y obra ───────── */
/* top es el suelo que se pisa; cut, el terreno que se dibuja: solo se rebaja. Donde la plataforma vuela sobre la ladera (al sur y al
   occidente, hasta 2,5 m) el relieve sigue debajo, intacto para los vecinos, y lo tapan los muros de contención */
export function padCoomnes() {
  const bb = bbox(PER.concat([rj(S_F0, 13), rj(S_F1, 13)]), 2), pad = { x0: bb[0], y0: bb[1], x1: bb[2], y1: bb[3], top: plataforma, cut: (x, y, z) => Math.min(z, plataforma(x, y, z)), calles: true };
  (W.pads = W.pads || []).push(pad); COO.pad = pad;
}
/* un árbol, una palma (2) o una mata (4) puestos a mano; veg.js lee de W.forceTree la especie, el alto, el ancho (w) y el tinte (c) */
const planta = (x, y, h, sp, mas) => { x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; const ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); (W.forceTree = W.forceTree || new Map()).set(Math.round(x * 2) + '_' + Math.round(y * 2), Object.assign({ sp, h }, mas || {})); return [x, y]; };

export function prepCoomnes() {
  if (!W.cellPT || !MILAN.edif.length) return;
  /* la calle del frente: en rampa desde el puente (el nudo del norte queda a nivel) y sin pretil del lado del conjunto */
  for (const P of W.ways || []) { if (!P.lift) continue; for (let k = 0; k < P.length / 2; k++) if (Math.abs(P[k * 2] - CN[0]) < 1 && Math.abs(P[k * 2 + 1] - CN[1]) < 1) P.lift[k] = 0; }
  /* ni andén de baldosa roja del mapa: el del frente es de concreto entre dos franjas de prado */
  for (const P of W.ways || []) { const n = P.length / 2, es = c => [0, n - 1].some(i => Math.hypot(P[i * 2] - c[0], P[i * 2 + 1] - c[1]) < 1); if (es(CN) && es(CS)) { const pv = P.sinAnden; P.sinAnden = (x, y) => (pv && pv(x, y)) || true; } }
  /* las calles de servicio que el mapa trae dentro del conjunto las pinta este módulo */
  for (const P of W.ways || []) { let n = 0; for (let q = 0; q < P.length; q += 2) if (dentro(P[q], P[q + 1], PERX)) n++; if (n * 2 === P.length) P.park = 1; }
  { const prev = W.sinPretil; W.sinPretil = (x, y) => (prev && prev(x, y)) || (oCalle(x, y) > 2.4 && oCalle(x, y) < 5.4 && tCalle(x, y) > -.02 && tCalle(x, y) < 1.02); }
  const bb = bbox(PERX, 14), m = new Mascara(bb[0], bb[1], bb[2], bb[3], 1.5); m.poli(PERX, .5); m.poli([rj(S_F0, 0), rj(S_F0, 9), rj(S_F1, 11), rj(S_F1, 0)], 0); m.aplica();
  const lima = { w: 1.2, c: [.93, 1, .5] };
  /* frente: la franja entre la reja y la calzada, árbol por árbol. Al sur, macollas de palma areca inclinadas; hacia el portón y al norte, los árboles de
     hoja menuda y copa ancha que tapan media fachada; al pie, macollas de duranta. Sale de la vista de calle y de la foto aérea */
  const R = rnd(2695), pone = (p, h, esp, z) => { const x = Math.round(p[0] * 2) / 2, y = Math.round(p[1] * 2) / 2, k = Math.round(x * 2) + '_' + Math.round(y * 2); W.forceTree = W.forceTree || new Map(); if (W.forceTree.has(k)) return; const ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); W.forceTree.set(k, { sp: 0, h, m3: 1 }); arbol(x, y, h, esp, z === undefined && esp !== 'saman' ? null : { z, ancho: esp === 'saman' ? h * (h > 7.9 ? .86 : 1.02) : 0 }); COO.plantas = (COO.plantas || 0) + 1; };
  for (const [s, e] of [[7.5, 1.15], [16, 1.2], [23.5, 1.1], [31, 1.2]]) for (let k = 0; k < 4; k++) { const a = k * 1.9 + s; pone(rj(s + Math.cos(a) * .75, e + Math.sin(a) * .4), 4.6 + R() * 2.2, 'plumosa'); }
  for (const [s, e, h] of [[2, 4.4, 6], [27, 4.3, 5.2], [38, 4.4, 5.4], [43.5, 4.5, 6], [49, 4.6, 7], [64.6, 4.9, 9], [72.4, 2.6, 7.6], [75.6, 2.7, 8.6], [78.6, 2.5, 9], [82.8, 2.7, 8.4], [87.4, 2.4, 9.5]]) { const p = rj(s, Math.min(e, borde(s) - .7)); pone(p, h, 'saman'); }
  for (let s = 71.6; s < 87; s += .95) pone(rj(s, 2.7 + (hash(s) - .5) * .9), .5 + hash(s * 3.1) * .35, 'duranta');
  for (let s = 5; s < 51; s += 6.5) pone(rj(s + R(), 4.4), .5 + R() * .3, R() < .5 ? 'duranta' : 'flor');
  /* el monte de la quebrada, detrás de la tapia del sur: en la foto aérea la copa es continua desde el lindero hasta la glorieta */
  { const agua = (W.ways || []).filter(Q => Q.cls === 3 || Q.cls === 4), seco = (x, y) => { for (const Q of agua) for (let k = 0; k < Q.length / 2 - 1; k++) if (dseg(x, y, [Q[k * 2], Q[k * 2 + 1]], [Q[k * 2 + 2], Q[k * 2 + 3]]) < 3.4) return false; return true; }, V = []; for (let k = 0; k < 900 && V.length < 60; k++) { const x = 5036 + R() * 80, y = 4918 + R() * 48; if (x > 5104 - (4958 - y) * .3 || dlinea(x, y, PER, true) < 2.6 || dentro(x, y, PER) || y > 4962 - (x - 5048) * .13 || !seco(x, y) || V.some(p => Math.hypot(p[0] - x, p[1] - y) < 4.6)) continue; V.push([x, y]); const q = R(); pone([x, y], q < .5 ? 9 + R() * 4 : 7 + R() * 4, q < .5 ? 'guadua' : q < .75 ? 'mango' : q < .9 ? 'saman' : 'yarumo'); } }
  const K = marcos();
  if (K) { const { F8, F0 } = K;
    /* plazoleta: palma chica, arbolito y matas; franja del norte: arbolitos entre el andén y el seto */
    for (const [s, e, h, sp, mas] of [[10.7, 3.1, 3.6, 2, { w: 2.4 }], [1.6, 2.8, 4.6, 0, { w: 3.6 }], [2.2, 5.3, 1.3, 4], [1.6, 9.4, 1.5, 4], [9.9, 11.9, 1.2, 4], [1.9, 11.6, 1, 4, lima], [3, 3, .8, 4, lima]]) { const p = F0.pt(s, e); planta(p[0], p[1], h, sp, mas); }
    for (const [s, h] of [[6, 4.8], [17.5, 5.6], [29, 4.4], [40.5, 5.2]]) { const p = F8.pt(s, 2); planta(p[0], p[1], h, 0, { w: 3 }); } }
  /* occidente, prados y jardín del sur */
  for (const [x, y, h, sp, mas] of [[5061.5, 5046.5, 5, 0, { w: 4.5 }], [5063, 5041.5, 4.2, 0, { w: 2.6 }], [5055, 5057, 8, 0], [5061, 5059.5, 6, 0], [5050.4, 5020.3, 9, 0], [5057.8, 5019.2, 6.5, 0], [5053.2, 5025.6, 7, 0], [5120.4, 5044.5, 7, 0, { w: 4 }], [5118.5, 5037.5, 1.4, 4], [5096.5, 4961.5, 6, 0], [5107, 4958, 5.5, 2, { w: 3 }]]) planta(x, y, h, sp, mas);
  COO.ready = true;
}

export function buildCoomnes() {
  const K = COO.ready && marcos(); if (!K) return;
  const O = new Obra('coomnes'), S = O.S, M = materiales(O), A = calcas(); M.fach = vidriera(A.mat(.9)); DT = detalle(O, M.forja); TRK.nightMats = (TRK.nightMats || []).concat([M.fach]);
  const { E, F7, W7, F8, W8, F4, W4, F0, W0 } = K, B = O.buf(M.est), Bd = O.buf(M.fach, false), Bt = O.buf(M.fib), z = ZP + .1;
  const piso = (P, mat, dz, tile) => O.losa(P, null, dz, mat, tile, null, 6), paso = (nombre, f) => { try { f(); } catch (err) { console.error('coomnes · ' + nombre, err); } };
  const HUELLAS = [...COO_IDS].map(id => E.get(id)).filter(Boolean), ocupado = (x, y) => !dentro(x, y, PER) || HUELLAS.some(P => dentro(x, y, P));
  let nc = 0; const car = (p, dir, k) => { const taxi = k === TAXI; carro(DT, p, dir, taxi ? AMARILLO : PINTURA[k % 7], taxi ? 'hatch' : ['sedan', 'suv', 'hatch'][(hash(p[0] * 1.7 + p[1]) * 3) | 0], suelo(p[0], p[1]), taxi); nc++; }, azar = h => ((h * 97) | 0) % 7, opuesto = d => [-d[0], -d[1]], rect = (c, d, hu, hv) => { const n = [-d[1], d[0]], q = (a, b) => [c[0] + d[0] * a + n[0] * b, c[1] + d[1] * a + n[1] * b]; return [q(-hu, -hv), q(hu, -hv), q(hu, hv), q(-hu, hv)]; };
  /* franja del frente público, siguiendo la reja: de sa a sb y de e0 a e1 (número o función de s) */
  const fr = (sa, sb, e0, e1) => { const ss = []; for (let s = sa; s < sb - .5; s += 4.6) ss.push(s); ss.push(sb); const f = (e, s) => typeof e === 'function' ? e(s) : e; return ss.map(s => rj(s, f(e1, s))).concat(ss.slice().reverse().map(s => rj(s, f(e0, s)))); };

  const LUZ = O.buf(M.charco, false, 4), charco = (p, r) => { const z = suelo(p[0], p[1]) + .19; LUZ.quad([p[0] - r, p[1] - r, z], [p[0] + r, p[1] - r, z], [p[0] + r, p[1] + r, z], [p[0] - r, p[1] + r, z]); };
  /* postes de la calle con su tendido, y las luminarias */
  const tendido = () => { const Ps = [[-3, 0], [21, 0], [50.6, 1], [80, 0]].map(([s, tr]) => { const p = rj(s, borde(s) - .55), z = suelo(p[0], p[1]); posteLuz(DT, p, z, 9.6, FE, tr); return { p, z: z + 9.6 }; }); cables(DT, Ps);
    for (const s of [21, 50.6, 80]) { const p = rj(s, borde(s) - .55), z = suelo(p[0], p[1]) + 7.4, a = [p[0], p[1], z], b = [p[0] + FN[0] * 1.9, p[1] + FN[1] * 1.9, z + .45]; barra(DT.H, a, b, .035); box(O.parts, [b[0] + FN[0] * .25, b[1] + FN[1] * .25], b[2] - .06, .62, .24, .1, FN, O.M.poste, false); box(O.parts, [b[0] + FN[0] * .25, b[1] + FN[1] * .25], b[2] - .1, .46, .17, .04, FN, O.M.luz, false); } for (const s of [4, 12, 30, 40, 57, 74, 84]) charco(rj(s, s === 57 ? 1.5 : 3), 5.5); };
  /* lo que acaba de poblar el conjunto: postes de la reja con bola, concertina del sur, antenas, bajantes y materas de los andenes interiores */
  const remates = () => {
    for (const [s0, s1] of [[S_PTE + .4, PUERTA[0] - .42], [PORT[1] + .1, S_NE]]) { const n = Math.round((s1 - s0) / 2.7); for (let k = 0; k <= n; k++) { const p = rj(s0 + (s1 - s0) * k / n); barra(DT.H, [p[0], p[1], ZP + .4], [p[0], p[1], ZP + 2.1], .042); tronco(DT.H, p, ZP + 2.1, ZP + 2.24, .055, .01, 6); } }
    { const Fs = lado(rj(S_SE), rj(S_PTE + .4)); DT.CC.quad(p3(Fs, 0, 0, ZP + 1.95), p3(Fs, Fs.L, 0, ZP + 1.95), p3(Fs, Fs.L, 0, ZP + 2.4), p3(Fs, 0, 0, ZP + 2.4), [0, 0, Fs.L, 0, Fs.L, 1, 0, 1]); }
    for (let i = 0; i < 8; i++) for (const d of [.35, 5.4]) if (hash(i * 3.3 + d) < .75) maceta(DT, F7.pt((i + .02) * F7.L / 8 + d, .42), ZP + .17, 1.1 + hash(i + d) * .5, i * 2 + d);
    for (let i = 0; i < 3; i++) for (const d of [2.2, 5.2]) maceta(DT, F0.pt(i * F0.L / 3 + d, .4), ZP + .15, 1.3, i * 4 + d);
    for (const Q of BLQ) { for (const X of [Q.FSu, Q.FNo]) for (const s of [.25, X.L - .25]) tronco(DT.L, X.pt(s, .07), ZP + .1, ZP + 14.6, .055, .055, 8, C.gris);
      for (const u of [.2, .52, .8]) { const p = Q.FSu.pt(Q.FSu.L * u, -1.2), z = ZP + 14.75; barra(DT.H, [p[0], p[1], z - .9], [p[0], p[1], z + .45], .025); tronco(DT.L, p, z + .3, z + .42, .06, .36, 12, [.62, .63, .64]); } }
  };

  paso('suelos', () => {
    piso(PER, S.pas, .04, 6); piso(PLACA_S, S.con, .08, 3); piso(PATIO_N, M.adoq, .12, 1.6); piso(PATIO_S, M.grava, .125, 3);
    piso(tira(RJ, -.3, 53.4, -3.45, -.14), S.con, .1, 3); piso(tira(RJ, 49.1, 53.4, -14.4, -3.4), S.con, .105, 3); piso(tira(RJ, 53.3, 60.7, -13.5, 0), S.con, .13, 3);   /* franja de la hilera de la calle, rincón del testero y entrada */
    piso([F7.pt(0, -W7), F7.pt(F7.L, -W7), F8.pt(0, -W8), F8.pt(F8.L, -W8)], S.con, .09, 3);   /* patios entre las dos hileras del norte */
    /* frente público: prado de la reja a la calzada; al sur, andén entre dos prados; ante la portería, plazuela de concreto; al norte, bahía de adoquín con su sardinel */
    piso(tira(RJ, S_F0, S_PTE, .1, borde(S_PTE - .1)), S.pas, .09, 6); piso(fr(S_PTE, S_NE, .1, borde), S.pas, .09, 6); piso(tira(RJ, S_NE, S_F1, 0, borde(S_NE)), S.pas, .09, 6);
    piso(fr(S_PTE, 52.6, 1.9, 3.7), M.anden, .12, 1.8); piso(fr(52.6, 71, -.12, borde), M.anden, .13, 3); piso(fr(71, S_NE, .5, 1.7), M.anden, .13, 1.8); piso(fr(71.3, S_NE, 3.6, borde), M.adoq, .12, 1.6); piso(fr(71.3, S_NE, 3.3, 3.6), S.con, .2, 2);
    piso([rj(S_NE, 3.6), rj(S_NE, 5.6), [5132.34, 5056.46], [5130.47, 5056.76]], S.con, .12, 2);
    { const c = rj(64.6, 4.9), P = []; for (let k = 0; k < 10; k++) P.push([c[0] + Math.cos(k * .6283) * 1.05, c[1] + Math.sin(k * .6283) * 1.05]); piso(P, S.pas, .17, 6); }   /* isleta del árbol del portón */
    /* sardinel de la calle, tendido a la cota de la calzada y rebajado frente al portón y a la bahía */
    const Bk = O.buf(O.M.hormigon), N = NQ * 4, at = (i, o, dz) => { const f = i / N; return [CN[0] + (CS[0] - CN[0]) * f + WR[0] * o, CN[1] + (CS[1] - CN[1]) * f + WR[1] * o, zCalle(f) + dz]; }, sDe = i => { const p = at(i, HWC, 0); return (p[0] - A0[0]) * FE[0] + (p[1] - A0[1]) * FE[1]; };
    for (let i = 0; i < N; i++) { const sm = (sDe(i) + sDe(i + 1)) / 2, h = (sm > PUERTA[0] - .8 && sm < PEATON[1] + .6) || sm > 71.3 ? .05 : .13;
      Bk.quad(at(i, HWC - .05, h), at(i, HWC + .17, h), at(i + 1, HWC + .17, h), at(i + 1, HWC - .05, h)); Bk.quad(at(i + 1, HWC - .05, -.35), at(i, HWC - .05, -.35), at(i, HWC - .05, h), at(i + 1, HWC - .05, h)); }
    /* la calzada del mapa se queda corta del sardinel y baila de cota: se cubre entera, con su raya amarilla partida y las blancas de borde */
    { const mA = S.asf.clone(); mA.color.setScalar(.62); const mY = M.cebra.clone(); mY.color.set(0xd9a92c); const Ba = O.buf(mA, false), By = O.buf(mY, false, 3), Bw = O.buf(M.cebra, false, 3), v = i => i / N * LC / 6, tr = (B, i, i1, a, b, dz) => B.quad(at(i, a, dz), at(i, b, dz), at(i1, b, dz), at(i1, a, dz), [v(i), a / 6, v(i), b / 6, v(i1), b / 6, v(i1), a / 6]);
      for (let i = 0; i < N; i++) { tr(Ba, i, i + 1, -HWC + .04, HWC - .04, -.02); for (const o of [-3.2, 3.1]) tr(Bw, i, i + 1, o, o + .1, .02); const f = (i + .5) / N; if (i % 3 === 0 && Math.abs(f - .689) > .045 && Math.abs(f - .878) > .045) tr(By, i, i + 1, -.06, .06, .02); } }
    /* «DESPACIO» en el carril que baja y los dos pasos de cebra */
    const zc = (x, y) => zCalle(tCalle(x, y)) + .05;
    { const rd = [.1799, .9837], we = [-.9837, .1799], c0 = [5125.6, 5009], q = (a, b) => { const x = c0[0] + rd[0] * a + we[0] * b, y = c0[1] + rd[1] * a + we[1] * b; return [x, y, zc(x, y)]; }; O.buf(M.calco, false, 3).quad(q(2.7, -1.2), q(2.7, 1.2), q(-2.7, 1.2), q(-2.7, -1.2)); }
    const Bz = O.buf(M.cebra, false, 3); for (const t of [.689, .878]) for (let k = -3; k <= 3; k++) { const q = (a, b) => { const x = CN[0] + (CS[0] - CN[0]) * t + DR[0] * a + WR[0] * b, y = CN[1] + (CS[1] - CN[1]) * t + DR[1] * a + WR[1] * b; return [x, y, zc(x, y)]; }; Bz.quad(q(-1.5, k * .95 - .25), q(-1.5, k * .95 + .25), q(1.5, k * .95 + .25), q(1.5, k * .95 - .25)); }
  });

  paso('hileras del norte', () => {
    hileraArco(O, M, A, F7, W7, 8, 3.7, { arcoE: 1 }); hileraArco(O, M, A, F8, W8, 8, 11.3, { arcoE: 0 });
    /* la franja de patios entre las dos: cerrada en las puntas, con sus tapias, tanques y un cobertizo de teja */
    const a = F7.pt(0, -W7), b = F7.pt(F7.L, -W7), c = F8.pt(0, -W8), d = F8.pt(F8.L, -W8); murete(O, b, c, ZP, 2.3, .15, M.tapia, 3, 3); murete(O, d, a, ZP, 2.3, .15, M.tapia, 3, 3);
    for (let k = 1; k < 8; k++) { const t = k / 8, p = [lerp(a[0], b[0], t), lerp(a[1], b[1], t)], q = [lerp(d[0], c[0], t), lerp(d[1], c[1], t)]; murete(O, p, q, ZP, 1.9, .12, M.tapia, 3, 3); if (hash(k * 5.3) < .5) tanque(O, M, [lerp(p[0], q[0], .5) + 1.4, lerp(p[1], q[1], .5)], ZP + .1); }
    const cb = rect([5093, 5043.3], F7.d, 1.5, 1.1), Fc = lado(cb[0], cb[1]); caj(B, Fc, 0, Fc.L, -2.2, 0, ZP, ZP + 2.1, C.blanco, 0); faldon(O.buf(O.T.teja), p3(Fc, -.2, -2.4, ZP + 2.55), p3(Fc, Fc.L + .2, -2.4, ZP + 2.55), p3(Fc, Fc.L + .2, .25, ZP + 2.05), p3(Fc, -.2, .25, ZP + 2.05), null, 2.4);
  });

  paso('hilera de la calle', () => hileraCalle(O, M, A, F4, W4, 8, 5.1));
  paso('hilera de la plazoleta', () => hileraPlaza(O, M, A, F0, W0, 3, 7.9, [false, true, true]));
  const BLQ = [];
  paso('bloques', () => { BLO.forEach((id, k) => { const P = E.get(id); if (P) BLQ.push(bloque(O, M, A, P, 2.3 + k * 9, k === 1)); }); });
  paso('casas del fondo', () => { for (const id of FONDO) { const P = E.get(id); if (P) casaFondo(O, M, A, P, id, ocupado); } });

  paso('cerramiento', () => {
    cerca(O, M, rj(S_SE), rj(S_PTE + .4), ZP, 3.6); cerca(O, M, rj(S_PTE + .4), rj(PUERTA[0] - .42), ZP); cerca(O, M, rj(PORT[1] + .1), rj(S_NE), ZP); cerca(O, M, PER[7], rj(S_SE), ZP, 3.6); cerca(O, M, PER[1], PER[2], ZP, 3.6);
    for (let k = 2; k < 7; k++) tapia(O, M, PER[k], PER[k + 1], ZP);
    seto(O, M.setoO, lado(PER[1], PER[2]).pt(1.5, -.7), lado(PER[1], PER[2]).pt(68, -.7), .7, 1.5);   /* seto alto contra la reja del norte */
  });

  paso('portón y portería', () => {
    /* portón de barrotes con arco rebajado de doble pasamanos y puntas de lanza; machones redondos de capitel de concreto y, en el del sur, el farol */
    const g0 = PUERTA[0] + .05, g1 = PUERTA[1] - .05, a = rj(g0), Fg = lado(a, rj(g1)); porton(DT, Fg, Fg.L, ZP + .06);
    for (const s of [PUERTA[0] - .24, PUERTA[1] + .1]) pilar(DT, rj(s), ZP, 2.15, .23); farolNegro(DT, rj(PUERTA[0] - .24), ZP + 2.36, 1.25);
    O.losa(tira(RJ, g0, g1, -.75, -.4), null, .15, M.rejilla, [.4, .35], null, 4, { uv: (x, y) => [(x - a[0]) * FE[0] + (y - a[1]) * FE[1], 0] });
    /* puerta peatonal de reja bajo su alero de lámina, con el aviso amarillo y un bombillo */
    const Fp = lado(rj(PEATON[0]), rj(PEATON[1])); O.buf(M.reja, false, 1).quad(p3(Fp, 0, 0, ZP + .05), p3(Fp, Fp.L, 0, ZP + .05), p3(Fp, Fp.L, 0, ZP + 2.1), p3(Fp, 0, 0, ZP + 2.1), [0, 0, 1.4, 0, 1.4, 1, 0, 1]); pon(Bd, A, Fp, 'aten', .7, ZP + 1.25, .03);
    /* alero de lámina ondulada, algo curvo, sobre su estructura */
    { const Fa = lado(rj(60.3), rj(62.15)), Ba = O.buf(M.zincO); for (let k = 0; k < 5; k++) { const e = t => -1.7 + 2.9 * t, zz = t => ZP + 2.35 + .42 * (1 - (2 * t - 1) ** 2) * .8; faldon(Ba, p3(Fa, 0, e(k / 5), zz(k / 5)), p3(Fa, Fa.L, e(k / 5), zz(k / 5)), p3(Fa, Fa.L, e((k + 1) / 5), zz((k + 1) / 5)), p3(Fa, 0, e((k + 1) / 5), zz((k + 1) / 5)), null, 2); } for (const s of [.04, Fa.L - .06]) for (const e of [1.1, -1.6]) barra(DT.H, p3(Fa, s, e, ZP), p3(Fa, s, e, ZP + 2.42), .032); aplique(DT, Fa, Fa.L / 2, .1, ZP + 1.95); }
    /* la portería: caja beige de cubierta plana con cornisa fina; hacia la calle, el cuerpo verde saliente con su ventana de medio punto; al norte, el paño verde sobre el ventanal de cuadrícula */
    const zp = ZP + .08, H = 2.85, cr = C.cremaP, q = [rj(PORT[0], -3.3), rj(PORT[0], .1), rj(PORT[1], .1), rj(PORT[1], -3.3)], FEa = lado(q[1], q[2]), FSu = lado(q[0], q[1]), FNo = lado(q[2], q[3]), FOe = lado(q[3], q[0]);
    for (const X of [FEa, FSu, FNo, FOe]) { pano(B, X, 0, X.L, 0, zp - .5, zp + H, cr); caj(B, X, -.02, X.L + .02, -.03, .04, zp - .1, zp + .2, C.verdeO, 1); }
    caj(B, FEa, 1.25, 2.6, 0, .55, zp - .4, zp + 2.2, C.verdeO, 1); caj(B, FEa, 1.17, 2.68, -.02, .63, zp + 2.2, zp + 2.3, C.verdeO, 2); caj(B, FEa, 1.32, 2.53, 0, .5, zp + 2.3, zp + 2.38, C.gris, 1);
    pon(Bd, A, FEa, 'dir', .6, zp + 1.6, .025); pon(Bd, A, FEa, 'arcv', 1.925, zp + .72, .58); liston(DT.L, FEa, 1.36, 2.49, .55, .68, zp + .64, zp + .72, C.gris);
    caj(B, FNo, .35, 2.05, -.02, .05, zp + 2.12, zp + H, C.verdeO, 0); pon(Bd, A, FNo, 'pvg', 1.2, zp + .5, .025); pon(Bd, A, FSu, 'pv', 2.45, zp + 1.05, .025); pon(Bd, A, FSu, 'ppo', 1, zp + .04, .025); pon(Bd, A, FOe, 'pv', FOe.L / 2, zp + 1.05, .025);
    caj(B, FEa, -.25, FEa.L + .25, -3.65, .25, zp + H, zp + H + .1, C.gris, 2); liston(DT.L, FEa, -.27, FEa.L + .27, .22, .29, zp + H - .03, zp + H + .13, C.verdeO); aplique(DT, FEa, .6, .02, zp + 2.35); aplique(DT, FEa, 3, .02, zp + 2.0);
    { const p = p3(FNo, 2.6, .03, zp + 2.3), o = p3(FNo, 2.6, .4, zp + 2.42); barra(DT.H, p, o, .02); liston(DT.L, FNo, 2.42, 2.78, .34, .46, zp + 2.36, zp + 2.6, [.5, .5, .5]); }
    /* jardinera de ladrillo pintado de verde al pie, y el poste de la luz en su esquina */
    caj(B, lado(rj(62.2, .16), rj(65.4, .16)), 0, 3.2, 0, .95, zp - .3, zp + .32, C.verdeO, 1); box(O.parts, rj(63.8, .64), zp + .3, .75, 3, .04, FN, O.M.oscuro, false); for (const s of [62.6, 63.2, 63.9, 64.5, 65]) maceta(DT, rj(s, .66 + hash(s) * .2), zp + .04, 1.5, s);
    /* paradero: señal azul en su tubo, junto al sardinel */
    { const p = rj(62.4, 6.2), zs = suelo(p[0], p[1]), Fs = lado([p[0] - FE[0] * .3, p[1] - FE[1] * .3], [p[0] + FE[0] * .3, p[1] + FE[1] * .3]); cyl(O.parts, p, zs - .2, .035, .035, 2.95, O.M.poste, 6, false); pon(Bd, A, Fs, 'par', .3, zs + 2, .04); pon(Bd, A, Fs, 'par', .3, zs + 2, -.04, { v: true }); }
  });

  paso('rótulo', () => {
    /* «CR Coomnes»: paño de ladrillo con marco verde y letras de hierro, sobre su jardinera de piedritas, al norte de la portería */
    const a = rj(68, 1.75), b = rj(70.4, 1.75), F = lado(a, b), zs = suelo(a[0], a[1]) + .02;
    murete(O, F.pt(.16, 0), F.pt(2.24, 0), zs, 1.45, .24, M.lad, 1.6, .8); pon(Bd, A, F, 'rot', 1.2, zs + .14, .13);
    /* machones que se abren hacia el pie, tapa volada y jardinera de piedra blanca con una mata y la carretica de barro (foto de visitante, 2016; pintados de verde en 2024) */
    const g = Math.atan2(F.d[1], F.d[0]) + .7854; for (const c of [.05, 2.35]) tronco(DT.L, F.pt(c, 0), zs - .25, zs + 1.5, .36, .2, 4, C.verde, g); caj(B, F, -.2, 2.6, -.3, .3, zs + 1.5, zs + 1.62, C.verde, 3);
    caj(B, F, -.12, 2.52, .16, 1.05, zs - .3, zs + .2, C.verde, 1); box(O.parts, F.pt(1.2, .6), zs + .19, 2.4, .72, .03, F.d, M.piedra, false); maceta(DT, F.pt(.2, .72), zs + .06, .8, 7);
    box(O.parts, F.pt(2.05, .74), zs + .29, .36, .2, .12, F.d, M.barro); for (const d of [-.13, .13]) cyl(O.parts, F.pt(2.05 + d, .87), zs + .22, .07, .07, .04, M.hierro, 8, false); bola(O, F.pt(2.05, .74), zs + .44, .1, M.mata);
  });

  paso('patio norte', () => {
    /* rayas amarillas: plazas en batería contra el andén de las casas y contra el de los bloques, y la raya partida del medio */
    const raya = (F, s, e0, e1) => O.losa(tira(F, s - .06, s + .06, e0, e1), null, .16, M.amar, 1, null, 6), nor = opuesto(F7.n);
    for (let s = 1.25, k = 0; s < F7.L + .1; s += 2.5, k++) { raya(F7, s - 1.25, 1.5, 6.2); const h = hash(k * 3.7 + 1); if (h < .62) car(F7.pt(s, 3.8), nor, azar(h)); }
    for (let s = 2; s < F7.L - 1; s += 3.4) O.losa(tira(F7, s, s + 1.7, 8.55, 8.67), null, .16, M.amar, 1, null, 6);
    BLQ.forEach((Q, kb) => { const F = Q.FNo, hacia = opuesto(F.n); for (let s = 1.25, k = 0; s < F.L; s += 2.5, k++) { raya(F, s - 1.25, 1.4, 6); const h = hash(k * 5.1 + 8 + kb * 3), taxi = kb === 1 && k === 2; if (taxi || h < .6) car(F.pt(s, 3.7), hacia, taxi ? TAXI : azar(h)); } raya(F, F.L, 1.4, 6); });
    poste(O, [5101.1, 5019.3], [-.92, .39], 7.2); for (const u of [2, 12, 24, 35]) { const p = F7.pt(u, 1.05); farolPie(DT, p, ZP + .14, 3.5); charco(p, 4.5); }
    moto(O, M, F7.pt(9.4, 1.9), F7.d, O.M.rojo); matera(O, M, F7.pt(3.3, .4), ZP + .16, 1); matera(O, M, F7.pt(15.2, .4), ZP + .16, .8); matera(O, M, F7.pt(27.6, .35), ZP + .16, 1.1);
    /* junto a la portería: dos plazas de visitantes y un carro; otro, arrimado al testero de la hilera de la calle */
    for (const s of [61.2, 63.7]) raya(RJ, s, -8.6, -3.6); car(rj(62.45, -6), FE, 4); car(rj(51.2, -8.6), FN, 1);
    /* la hilera de la calle: carros en fila tras la reja */
    for (const [s, k] of [[9, 0], [22.5, 2], [36, 5]]) car(rj(s, -1.25), FE, k);
    car(rj(79, 5.6), opuesto(FE), 1);   /* y uno en la bahía de fuera */
  });

  paso('occidente', () => {
    /* caseta de servicio: blanca, de una planta, con cubierta de fibrocemento, dos puertas y ventanas chicas con reja */
    const F = lado([5053.9, 5034.7], [5055.3, 5043.4]), D = 3.9, zs = ZP + .08, T = lado(F.pt(F.L, -D), F.pt(0, -D));
    pano(B, F, 0, F.L, 0, zs - .5, zs + 2.6, C.blanco); pano(B, T, 0, F.L, 0, zs - .5, zs + 2.2, C.blanco); for (const s of [0, F.L]) B.quad(p3(F, s, -D, zs - .5), p3(F, s, 0, zs - .5), p3(F, s, 0, zs + 2.6), p3(F, s, -D, zs + 2.2), uvm(D, 3), C.blanco);
    faldon(Bt, p3(F, -.2, .4, zs + 2.68), p3(F, F.L + .2, .4, zs + 2.68), p3(F, F.L + .2, -D - .2, zs + 2.2), p3(F, -.2, -D - .2, zs + 2.2), C.techo);
    for (const s of [1.3, 5.7]) pon(Bd, A, F, 'ptr', s, zs + .04, .025); for (const s of [3.5, 7.7]) pon(Bd, A, F, 'vr2', s, zs + 1.25, .025, { w: 1 });
    /* motos en fila ante la caseta y las dos zonas pintadas de blanco */
    for (let k = 0; k < 7; k++) if (hash(k * 2.7) < .8) moto(O, M, F.pt(.9 + k * 1.05, 1.5), opuesto(F.n), k % 3 ? M.moto : O.M.rojo);
    for (const c of [[5056.9, 5033.2], [5062.2, 5032.3]]) O.losa(rect(c, F7.d, .9, 2.2), null, .15, M.blancoP, 1, null, 6);
    /* quiosco de guadua con cubierta rojiza, en el prado del rincón */
    const PK = rect([5055.9, 5048.6], F7.d, 3.3, 2.3); O.kiosco(PK, { m: 'roja', h: 2.5, madera: true }); for (const [i, j] of [[2, 3], [3, 0], [1, 2]]) murete(O, PK[i], PK[j], ZP + .1, 1.15, .1, M.guadua, 1, 1.15);
  });

  paso('patio sur y plazoleta', () => {
    /* sardinel pintado de amarillo entre la gravilla y la plazoleta, y los carros del patio */
    const k0 = F0.pt(11.75, 1.6), k1 = F0.pt(11.75, 17.6), sur = F7.n;
    murete(O, k0, k1, ZP, .2, .18, M.amarillo, 1, 1);
    for (const [x, y, k] of [[5083.3, 5001.4, 2], [5085.9, 5001.05, 3], [5091.1, 5000.35, 0], [5093.7, 5000, 1]]) car([x, y], sur, k);
    car([5070.2, 5005.2], F7.d, 3); car([5068.4, 5009.6], opuesto(F7.d), 2); farolPie(DT, [5082.4, 5009.9], ZP + .1, 3.6); charco([5082.4, 5009.9], 5);
    /* la plazoleta: círculo de ladrillo, adorno en el centro, bancas de hierro, setos de duranta, tronco con matera y farol bajo */
    const c = F0.pt(7.6, 7.85), SQ = rect(c, [1, 0], 4, 4); O.losa(SQ, null, .15, M.plaza, null, caja(SQ), 5);
    cyl(O.parts, c, ZP + .12, .3, .24, .35, M.cal, 10); bola(O, c, ZP + .66, .26, M.mata, 1.3);
    for (const a of [3.14, 4.55, .1, 1.45]) { const p = [c[0] + Math.cos(a) * 3.3, c[1] + Math.sin(a) * 3.3]; banca(O, M, p, [-Math.cos(a), -Math.sin(a)]); }
    for (const [a0, a1] of [[2.2, 2.95], [3.35, 4.3], [4.8, 5.55], [5.85, 6.7]]) for (let a = a0; a < a1 - .01; a += .25) { const b = Math.min(a1, a + .25), r = 4.35; seto(O, M.seto, [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r], [c[0] + Math.cos(b) * r, c[1] + Math.sin(b) * r], .55, .5); }
    { const p = F0.pt(6, 3.2); cyl(O.parts, p, ZP, .2, .17, 2.5, M.tronco, 8); matera(O, M, p, ZP + 2.5, 1.2); } for (const q of [F0.pt(8.6, 3.4), F0.pt(3.2, 11.9), F0.pt(11.4, 11.6)]) { farolPie(DT, q, ZP + .1, 3.1); charco(q, 4); }
    /* cubierta clara al oriente de la plazoleta: cobertizo sobre postes con dos bancas */
    const TP = tira(F0, 3.4, 10.6, 13, 17.3); O.losa(TP, null, .1, S.con, 3, null, 6); O.cobertizo(TP, { m: 'met', h: 2.6, paso: 3.6, grueso: .05 }); banca(O, M, F0.pt(5.2, 16.6), opuesto(F0.n)); banca(O, M, F0.pt(8.6, 16.6), opuesto(F0.n));
  });

  paso('jardín del sur', () => {
    /* caseta verde del rincón: muros verde claro, puerta doble negra hacia el jardín, placa y cubierta verde ondulada */
    const P = E.get(CUARTO);
    if (P) { const F = cara(P, [1, 0]), D = caja(P).W, T = lado(F.pt(F.L, -D), F.pt(0, -D)), vc = C.verdeC; caj(B, F, 0, F.L, -D, 0, z - .9, z + 2.5, vc, 0);
      faldon(O.buf(O.T.verde), p3(F, -.25, .3, z + 2.62), p3(F, F.L + .25, .3, z + 2.62), p3(F, F.L + .25, -D - .25, z + 2.42), p3(F, -.25, -D - .25, z + 2.42), null, 2.4);
      box(O.parts, F.pt(F.L / 2, .03), z, 2.2, .06, 2.1, F.d, M.hierro); box(O.parts, F.pt(F.L / 2, .07), z, .04, .02, 2.1, F.d, O.M.poste, false); box(O.parts, F.pt(F.L / 2, .04), z + 2.18, .5, .03, .16, F.d, M.cal, false); pon(Bd, A, T, 'vb', T.L / 2, z + 1.5, .025); }
    /* jardín: sendero de concreto con materas, setos bajos de duranta, bolas recortadas y seto alto contra el lindero del sur */
    piso(tira(RJ, -11.2, -.3, -3.6, -2.5), S.con, .1, 2); for (const s of [-1.8, -4.6, -7.4, -10.2]) matera(O, M, rj(s, -2.2), ZP + .04, .9);
    seto(O, M.seto, rj(-10.8, -.7), rj(-.9, -.7), .5, .45); seto(O, M.seto, rj(-10.8, -4.1), rj(-1.2, -4.1), .45, .4); seto(O, M.seto, rj(-10.8, -6.1), rj(-10.8, -4.35), .45, .4);
    for (const [s, e, r] of [[-3, -1.55, .45], [-6.4, -1.5, .5], [-9.6, -1.55, .45], [-4.6, -5.3, .5], [-8.9, -5.3, .5]]) bola(O, rj(s, e), ZP + .4, r, M.setoO, .9);
    seto(O, M.setoO, lado(PER[7], rj(S_SE)).pt(.6, -.45), lado(PER[7], rj(S_SE)).pt(13.2, -.45), .5, 1.7);
  });

  paso('norte y oriente', () => {
    /* el sendero que rodea los testeros, del andén de las casas del norte al del patio */
        O.cinta([F8.pt(-.4, .7), F8.pt(-2.1, -1), F8.pt(-2.6, -W8 - 2), F7.pt(F7.L + 2.3, -W7 + 1), F7.pt(F7.L + 2.1, .7), F7.pt(F7.L + .3, .7)], .6, .14, S.con, 2);
    seto(O, M.seto, rj(66.2, -.9), rj(86, -.9), .5, .5);   /* duranta al pie de la reja, por dentro */
    for (const [s, e] of [[70, -4.2], [75.5, -3.4], [83, -3.6]]) bola(O, rj(s, e), ZP + .42, .5, M.setoO, .9);
    /* alumbrado de la calle y señal de prohibido parquear, de cara a los que bajan */
    tendido();
    { const p = rj(27, borde(27) - .7), zs = suelo(p[0], p[1]), Fs = lado([p[0] + FN[0] * .3, p[1] + FN[1] * .3], [p[0] - FN[0] * .3, p[1] - FN[1] * .3]); cyl(O.parts, p, zs - .2, .03, .03, 2.75, O.M.poste, 6, false); pon(Bd, A, Fs, 'noe', .3, zs + 1.95, .035); pon(Bd, A, Fs, 'noe', .3, zs + 1.95, -.035, { v: true }); }
  });

  paso('remates', remates);

  const g = O.fin(); G.scene.add(g); COO.group = g; COO.tri = O.tri; COO.carros = nc; COO.lienzo = A.cv; COO.vanos = DT.n; DT = null;
}
