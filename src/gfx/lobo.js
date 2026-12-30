/* La calle del Lobo: la última cuadra de la carrera 17 antes del estadio Hernán Ramírez Villegas, entre las calles 84 y 85, en el barrio Olímpico,
   al pie de La Villa. El Concejo de Pereira le dio ese nombre en noviembre de 2024 (proyecto de acuerdo 34) por la hinchada que sube por ella.

   Medido (IGAC 1:1.000): los dos bordillos con su cota, el contorno de la bodega, de las dos manzanas de casas y de los bloques de Rincón de La
   Villa, y con él el frente de cada casa (módulos de unos 6 m).
   Visto en Street View (abril de 2024): la fachada de las casas del sur en su orden, la bodega crema y vino tinto con sus murales y letreros, «La
   Previa» en la esquina, la portería y las rejas de Rincón de La Villa, el paso peatonal azul, los postes, los cables y las matas.
   Aproximado: la altura de los edificios (contando pisos), el sitio exacto de postes, matas, motos y carros, los fondos de las casas y las
   fachadas al oriente de la calle 83B, que no salen en las fotos. Los murales son dibujos propios (lobomurales.js).

   Marco de la calle: s, metros hacia el oriente desde la calle 85; o, metros hacia el norte desde el frente de las casas del sur. */
import * as THREE from 'three';
import { clamp, lerp, smooth, hash2 } from '../util.js';
import { M as META } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { Buf } from './victoria.js';
import { tex } from './landmarks.js';
import { Obra } from './bloques.js';
import { EST, sueloEst } from './estadio.js';
import { MAT } from './matecana.js';
import { MAT_DATA as AD } from './matecanadata.js';
import { ESTD as D } from './estadiodata.js';
import { MURAL, raya } from './lobomurales.js';
import { casa, relieve, caja, barra, tubo, disco, moto, rgb, enF } from './calle.js';
import { atlas, rnd } from './pintadas.js';
import { arbol, ARB } from './arboles.js';
import { poner } from './carros.js';

export const LOBO = { ready: false, listo: false, group: null, casas: 0, murales: 0, tri: 0, escala: 1 };
const AX = -3369.8, AY = 2529.2, TX = .9313, TY = .3642, SF = 301;
const so = (s, o) => [AX + TX * s - TY * o, AY + TY * s + TX * o];
const inv = (x, y) => { const a = x - AX, b = y - AY; return [a * TX + b * TY, -a * TY + b * TX]; };
/* bordillos y cota de la calzada, por s: [s, bordillo sur, bordillo norte, cota] (IGAC; desde s = 232, la cota sale del relieve) */
const CALZ = [[-1, 4.4, 10.9, 1284.45], [15, 4.4, 10.9, 1284.5], [28, 4.45, 10.9, 1284.4], [43, 4.3, 10.85, 1284], [55.5, 4.4, 10.9, 1283.8], [69, 4.4, 10.8, 1283.6], [76.5, 4.3, 10.7, 1283.55], [99, 4.2, 10.7, 1283], [107, 4.2, 10.7, 1282.85], [125, 4, 10.5, 1282.8], [139, 3.7, 10.2, 1282.65], [152, 3.5, 9.9, 1282.6], [167, 3.2, 9.7, 1282.4], [179, 3.1, 9.5, 1282.15], [195, 3.05, 9.5, 1282.05], [206, 2.9, 9.4, 1281.9], [216, 2.9, 9.3, 1281.65], [222, 2.8, 9.2, 1281.5], [232, 2.75, 9.1, 1281.2], [262, 2.6, 8.8, 0], [274, 2.9, 9.2, 0], [286, 4, 10.6, 0], [298, 6.4, 13.1, 0], [302.8, 7.7, 14.5, 0]];
const fila = s => { let k = 0; while (k < CALZ.length - 2 && CALZ[k + 1][0] < s) k++; const a = CALZ[k], b = CALZ[k + 1], t = clamp((s - a[0]) / (b[0] - a[0]), 0, 1); return [lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)]; };
const bs = s => fila(s)[0], bn = s => fila(s)[1], zC = s => fila(s)[2];
/* lo que el módulo del estadio deja de dibujar aquí: la carrera 17 (en el recuadro venía corrida 8 m) y estas manzanas del IGAC */
const VIAS = [489427384, 402711278, 509698542, 489427385, 402711276], MANZ = [20, 22, 23, 24, 25, 64, 88, 90, 91];
/* al doblar hacia la calle 85 el terreno sube un metro (IGAC: 1284,5 en el bordillo, 1285,5 a la altura de o = 26) */
const sube = (s, o) => clamp((o - 11) * .067, 0, 1.15) * (1 - smooth(17, 24, s));
const MZ = q => D.manz[q].P.map(p => p.slice());

export function prepLobo() {
  if (!EST.listo) return;
  for (const v of VIAS) EST.sinVia.add(v); for (const q of MANZ) EST.sinManz.add(q);
  const IA = Math.round((D.ax - D.x0) / D.paso), JA = Math.round((D.ay - D.y0) / D.paso), H = EST.H, X0 = D.x0, Y0 = D.y0, PS = D.paso, NX = D.nx, NY = D.ny;
  /* cotas del extremo oriental, donde el IGAC no se descargó: el relieve, alisado */
  for (const c of CALZ) if (!c[3]) { let z = 0, n = 0; for (let d = -12; d <= 12; d += 4) for (const o of [c[1], (c[1] + c[2]) / 2, c[2]]) { const p = so(c[0] + d, o); z += sueloEst(p[0], p[1]); n++; } c[3] = z / n + .1; }
  /* la calle queda explanada: los cuadros del relieve del estadio son de 10 m y aquí traían cubiertas mezcladas con el suelo */
  for (let j = 1; j < NY - 1; j++) for (let i = 1; i < NX - 1; i++) {
    const x = X0 + i * PS, y = Y0 + j * PS, [s, o] = inv(x, y); if (s < -9 || s > SF || o < -30 || o > 75) continue; const k = j * NX + i, z = zC(s) - .16 + sube(s, o);
    if (s > 84 && s < 215 && o > 9) H[k] = Math.min(H[k], z + .1 + Math.max(0, o - 12) * .035);
    if (o > 9 && o < 75 && s > 14 && s < 60) H[k] = Math.min(H[k], z + .5);
    const w = smooth(-9, 3, s) * (1 - smooth(SF - 14, SF, s)) * (o < 0 ? smooth(-19, -9, o) : 1 - smooth(20, 32, o)); H[k] = lerp(H[k], z, w);
    if (i >= IA && j >= JA) MAT.H[(j - JA) * AD.nx + (i - IA)] = H[k];   /* este rincón lo dibuja la malla del anexo del aeropuerto */
  }
  ARB.lista = ARB.lista.filter(a => { const [s, o] = inv(a.x, a.y); return s < -3 || s > 222 || o < -33 || o > (s < 60 ? 85 : 60); });
  siembra();
  LOBO.listo = true;
}

/* ───────── matas ───────── */
function siembra() {
  const R = rnd(8517), pon = (s, o, h, e) => { const p = so(s, o); arbol(p[0], p[1], h, e); };
  pon(14.2, 34, 9.5, 'mango'); pon(17.5, 45, 7.5, 'mango');                                                  /* el mango de La Previa */
  for (const [s, o, h] of [[27.5, 13, 7.6], [30.4, 13.3, 8.4], [33, 12.9, 7.2]]) pon(s, o, h, 'plumosa');
  for (const [s, h, e] of [[25, 2.6, 'arbusto'], [35.6, 3.4, 'arbusto'], [37.6, 2.6, 'arbusto'], [43.2, 3.1, 'arbusto'], [45, 2.4, 'arbusto'], [64.6, 2.2, 'arbusto'], [51.2, 1.7, 'arbusto'], [77.5, 6.4, 'ficus'], [81.5, 7, 'mango'], [86, 6.6, 'ficus'], [90.3, 5.4, 'almendro']]) pon(s, 13.4 + R() * .4, h, e);
  for (let s = 25; s < 92; s += 1.35) if (s < 67 || s > 76) pon(s + R() * .7, 12.85 + R() * 1.4, .45 + R() * .75, 'mata');
  for (const [s, o, h] of [[116.4, 15.2, 5.6], [118.2, 14.6, 6.4], [137, 14.6, 4.2], [149, 21, 5]]) pon(s, o, h, 'plumosa');
  for (let s = 115; s < 137; s += 1.9) if (s < 126 || s > 134) pon(s + R() * .8, 14 + R() * .8, .7 + R() * .8, R() < .5 ? 'mata' : 'arbusto');
  pon(85.6, 1.6, 3.6, 'ficus'); pon(33, 1.4, 1.8, 'arbusto'); pon(31.8, 1.3, 1.3, 'mata'); pon(139.6, 1.4, 2, 'arbusto'); pon(155, 1.3, 1.2, 'mata'); pon(105, 1.2, 1.1, 'mata'); pon(104, 1.4, .9, 'mata');
  pon(219, 12, 11, 'saman'); pon(236, 11.5, 9, 'mango');
}

/* ───────── texturas ───────── */
const repite = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return t; };
function texCalle() {   /* 6,5 m de ancho × 16 m: losas de concreto gastado, juntas selladas, fisuras y la doble vía con su raya amarilla continua */
  return repite(tex(1024, 2048, (c, w, h) => { const R = rnd(1717), m = w / 6.5; c.fillStyle = '#7f7e7a'; c.fillRect(0, 0, w, h);
    for (let k = 0; k < 52000; k++) { c.fillStyle = k % 3 ? 'rgba(36,36,38,.1)' : 'rgba(226,222,212,.1)'; const s = 1 + R() * 3; c.fillRect(R() * w, R() * h, s * 1.4, s); }
    const suave = (x, y, r, col) => { for (const q of [-h, 0, h]) { const g = c.createRadialGradient(x, y + q, 1, x, y + q, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(60,60,60,0)'); c.fillStyle = g; c.fillRect(x - r, y + q - r, r * 2, r * 2); } };
    for (let k = 0; k < 70; k++) suave(R() * w, R() * h, 30 + R() * 110, k % 3 ? 'rgba(30,30,32,.13)' : 'rgba(214,210,198,.11)');
    for (const x of [.95, 2.35, 4.15, 5.55]) { const g = c.createLinearGradient((x - .35) * m, 0, (x + .35) * m, 0); g.addColorStop(0, 'rgba(40,40,42,0)'); g.addColorStop(.5, 'rgba(40,40,42,.15)'); g.addColorStop(1, 'rgba(40,40,42,0)'); c.fillStyle = g; c.fillRect((x - .35) * m, 0, .7 * m, h); }
    c.strokeStyle = 'rgba(38,38,40,.55)'; for (let k = 0; k < 12; k++) { let x = R() * w, y = 60 + R() * h * .75; c.lineWidth = 1.2 + R() * 1.6; c.beginPath(); c.moveTo(x, y); for (let q = 0; q < 14 && y < h - 40; q++) { x += (R() - .5) * 60; y += 8 + R() * 30; c.lineTo(x, y); } c.stroke(); }
    c.fillStyle = 'rgba(40,40,42,.6)'; for (let q = 0; q < 4; q++) c.fillRect(0, q * h / 4, w, 3); c.fillRect(w / 2 - 12, 0, 3, h);
    c.fillStyle = '#d8a02c'; c.fillRect(w / 2 - 9, 0, 19, h); for (let k = 0; k < 500; k++) { c.fillStyle = 'rgba(112,108,100,.5)'; c.fillRect(w / 2 - 9 + R() * 17, R() * h, 1 + R() * 3, 1 + R() * 6); }
    for (const x of [0, w - 34]) { const g = c.createLinearGradient(x, 0, x + 34, 0); g.addColorStop(x ? 1 : 0, 'rgba(58,50,40,.55)'); g.addColorStop(x ? 0 : 1, 'rgba(58,50,40,0)'); c.fillStyle = g; c.fillRect(x, 0, 34, h); } }));
}
/* seis franjas de piso, 3 × 3 m cada una: andén de concreto · tableta gris con rombos rojos · tableta crema · concreto liso manchado · césped · tableta salmón y crema */
const PI = { and: 0, rom: 1, cre: 2, con: 3, ces: 4, sal: 5 }, uP = (p, t) => (p * 170 + 3 + t * 164) / 1024;
function texPisos() {
  return repite(tex(1024, 512, (c, w, h) => { const R = rnd(171), a = 170; const mota = (p, n, C) => { for (let k = 0; k < n; k++) { c.fillStyle = C[(R() * C.length) | 0]; const s = 1 + R() * 4; c.fillRect(p * a + R() * (a - 5), R() * h, s, s); } }, M = ['rgba(40,38,34,.12)', 'rgba(240,236,224,.12)'];
    c.fillStyle = '#a5a298'; c.fillRect(0, 0, a, h); mota(0, 2600, M); c.fillStyle = 'rgba(50,46,40,.6)'; for (const y of [0, h / 2]) c.fillRect(0, y, a, 3); c.fillRect(a - 26, 0, 2, h); c.fillStyle = 'rgba(206,202,190,.6)'; c.fillRect(a - 24, 0, 24, h);
    c.fillStyle = '#bdb8ab'; c.fillRect(a, 0, a, h); const q = a / 5, r = h / 15; for (let j = 0; j < 15; j++) for (let i = 0; i < 5; i++) { c.fillStyle = (i + (j % 5)) % 5 === 2 || (i + 5 - (j % 5)) % 5 === 2 ? ['#a8553c', '#b4634a'][(R() * 2) | 0] : ['#b9b4a6', '#c6c1b4', '#aeaa9e'][(R() * 3) | 0]; c.fillRect(a + i * q + 1, j * r + 1, q - 2, r - 2); } mota(1, 900, M);
    for (let j = 0; j < 12; j++) for (let i = 0; i < 4; i++) { c.fillStyle = ['#d9cbb2', '#cfc0a6', '#e2d6c0', '#c8b698'][(R() * 4) | 0]; c.fillRect(2 * a + i * a / 4 + 1, j * h / 12 + 1, a / 4 - 2, h / 12 - 2); } mota(2, 900, M);
    c.fillStyle = '#96948d'; c.fillRect(3 * a, 0, a, h); mota(3, 3200, M); for (let k = 0; k < 10; k++) { const x = 3 * a + R() * 100, y = R() * h; c.fillStyle = 'rgba(50,48,44,.13)'; c.fillRect(x, y, 20 + R() * 50, 10 + R() * 60); } c.fillStyle = 'rgba(50,46,40,.55)'; c.fillRect(3 * a, 0, a, 3); c.fillRect(3 * a + 84, 0, 2, h);
    c.fillStyle = '#5d6f35'; c.fillRect(4 * a, 0, a, h); mota(4, 5200, ['rgba(110,136,60,.5)', 'rgba(60,82,34,.5)', 'rgba(150,140,80,.35)', 'rgba(96,82,54,.4)', 'rgba(130,156,72,.4)']);
    for (let j = 0; j < 9; j++) for (let i = 0; i < 3; i++) { c.fillStyle = ['#e0b48e', '#ead2b4', '#d49a74', '#f0dfc8'][(R() * 4) | 0]; c.fillRect(5 * a + i * a / 3 + 1, j * h / 9 + 1, a / 3 - 2, h / 9 - 2); } mota(5, 600, M); }));
}
/* rejas con transparencia, 1 × 1 m: barrotes · puntas de lanza · malla */
function texReja() { const t = tex(768, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#fff'; for (let k = 0; k < 8; k++) { c.fillRect(k * 32 + 11, 0, 9, h); c.fillRect(256 + k * 32 + 10, 34, 11, h); c.beginPath(); c.moveTo(256 + k * 32 + 3, 42); c.lineTo(256 + k * 32 + 15.5, 2); c.lineTo(256 + k * 32 + 28, 42); c.fill(); } for (const y of [6, 222]) c.fillRect(0, y, 256, 16); for (const y of [70, 222]) c.fillRect(256, y, 256, 16);
  c.strokeStyle = '#fff'; c.lineWidth = 3; for (let k = -8; k < 16; k++) { c.beginPath(); c.save(); c.rect(512, 0, 256, 256); c.clip(); c.beginPath(); c.moveTo(512 + k * 32, 0); c.lineTo(512 + k * 32 + h, h); c.moveTo(512 + k * 32, h); c.lineTo(512 + k * 32 + h, 0); c.stroke(); c.restore(); } }); t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 8; return t; }

/* ───────── las casas del sur, de la calle 85 hacia el oriente: [s0, s1, frente (o), ficha] ─────────
   La ficha es la de calle.js (los vanos g y u se leen desde la calle, de oriente a occidente) más: piso, el del antejardín; re, su reja
   [color, alto, zócalo, tipo]; x, lo que tiene de propio. */
const NE = '#2a2523', CF = '#4a3426', DO = '#a8874a', BL = '#f1efe8', CR = '#ece0c2', OC = '#c98a42';
const CASAS = [
  [13.3, 19.5, 2.45, { n: 2, w: '#e7e2d2', zo: '#a9a596', g: 'Pv', u: 'VV', pc: '#5a5c58', rj: NE, teja: 1, piso: 'con' }],
  [19.5, 25.2, .8, { n: 2, w: BL, g: 'vp', u: 'b.', bal: 'rej', rj: NE, dc: CF, piso: 'cre', re: [NE, 1.2, '#b9b3a4'] }],
  [25.2, 31.2, .5, { n: 2, w: '#efe4c4', tr: '#a8322a', fr: 1, g: 'pP', u: 'VV', rj: CF, pc: CF, dc: CF, aw: '#8e2f28', piso: 'rom', re: [CF, 1.1, '#a65a3c'] }],
  [31.2, 37.1, .7, { n: 2, w: '#e4c6b0', w2: '#e9d3bf', zo: '#a6705a', g: 'vp', u: 'bv', bal: 'rej', rj: NE, dc: '#6a3a28', piso: 'sal', re: ['#8a3a30', 1, '#b06a50'] }],
  [37.1, 43, .4, { n: 2, w: '#d9cfb8', g: 'rr', u: 'J', vf: '#5a4634', rj: '#171616', piso: 'con', x: 'toldo' }],
  [43, 48.8, .5, { n: 2, w: '#efe9da', tr: OC, fr: 1, g: 'vP', u: 'vV', pc: '#4c3d31', rj: CF, piso: 'cre', x: 'saledizo' }],
  [48.8, 54.5, .4, { n: 2, w: BL, tr: '#cfc9bb', fr: 1, g: 'Pv', u: 'Bv', bal: 'rej', pc: '#4a3a2c', rj: NE, piso: 'rom', cort: '#c8502a' }],
  [54.5, 60.7, .4, { n: 2, h: 5.9, m: 'pie', w: '#d8cfbd', g: 'pV', u: 'vV', rj: null, vf: '#3a2e26', dc: '#5a4634', piso: 'con', re: ['#f4f3ee', 1.35, '#dcd2be', 0, .75], x: 'gris' }],
  [60.7, 66.6, .3, { n: 2, w: '#f3f2ec', g: 'vp', u: 'v.', rj: NE, dc: '#d8d6cc', piso: 'con', re: ['#e8e6de', 1.1, '#cfccc2'] }],
  [66.6, 72.4, .1, { n: 2, w: '#e9e4d6', g: 'Pp', u: 'J', vf: '#5a4030', pc: '#6a4a34', dc: '#5a3e2c', rj: CF, awp: '#d8cf9a', piso: 'cre', x: 'saledizo' }],
  [72.4, 78.4, .4, { n: 2, w: BL, tr: OC, fr: 1, g: 'vP', u: 'bv', bal: 'rej', rj: NE, pc: NE, piso: 'rom', re: [NE, 1.1, '#a65a3c'] }],
  [78.4, 84.1, .4, { n: 2, w: '#efece2', g: 'pv', u: 'VV', rj: NE, aw: '#a5352a', dc: CF, piso: 'sal', re: [NE, 1.2, '#c8c2b2'] }],
  [84.1, 90.2, .5, { n: 2, w: '#ebe0c8', g: 'Pv', u: 'B', bal: 'rej', rj: NE, pc: CF, teja: 1, piso: 'cre', re: [NE, 1.15, null] }],
  [90.2, 95.9, .5, { n: 2, w: '#efeadb', mg: 'lad', g: 'rp', u: 'BV', bal: 'rej', rj: NE, zo: '#a4583e', teja: 1, piso: 'rom', re: [NE, 1.5, '#a65a3c', 1] }],
  [95.9, 102, .4, { n: 2, w: '#f2efe6', tr: '#b88a68', fr: 1, g: 'rr', u: 'BV', bal: 'nada', rj: DO, dc: DO, teja: 1, piso: 'cre', re: [DO, 1.25, null], x: 'escalera' }],
  [102, 108, .3, { n: 2, w: '#f4f3ee', tr: '#b9a48e', fr: 1, g: 'Pvv', u: 'bv.', bal: 'rej', pc: '#55402f', rj: CF, piso: 'cre', re: [CF, 1.2, '#a8583c', 1] }],
  [108, 114, .1, { n: 2, w: '#ecdfc0', g: 'pr', u: 'vV', rj: NE, vf: '#2c2a2a', dc: '#e8e4d8', piso: 'rom', x: 'salon' }],
  [114, 120, .2, { n: 2, w: '#f1e8cf', tr: '#a63a2e', fr: 1, g: 'vP', u: 'VV', pc: '#3c2c26', rj: '#33261f', aw: null, piso: 'rom', re: ['#33261f', 1.2, null], x: 'saledizo' }],
  [120, 126, .4, { n: 2, w: '#f1e8cf', tr: '#a63a2e', fr: 1, g: 'vP', u: 'VV', pc: '#3c2c26', rj: '#33261f', piso: 'rom', re: ['#33261f', 1.2, null], x: 'saledizo' }],
  [126, 130, .4, { n: 2, w: '#e9e8e2', g: 'pv', u: 'b', bal: 'bal', rj: '#d8d6cc', piso: 'con', re: ['#e8e6de', 1.1, '#cfccc2'] }],
  [130, 136, -.4, { n: 2, w: '#f0eee6', w2: '#e4e6e2', g: 'Pv', u: 'Vv', rj: '#57534e', pc: '#8a8780', piso: 'cre', re: ['#57534e', 1.1, '#c8c2b2'] }],
  [136, 142, -.4, { n: 2, w: '#cfe0b8', w2: '#a9c98c', tr: '#3f7a4a', fr: 1, g: 'rp', u: 'VV', rj: '#1f3a2a', dc: '#1f3a2a', piso: 'con', re: ['#1f3a2a', 1.7, null, 1], x: 'verde' }],
  /* al otro lado de la calle 84 */
  [147.8, 153.5, 1.2, { n: 2, w: '#f3f0ea', tr: '#c8584a', fr: 1, g: 'ap', u: 'VV', rj: BL, dc: '#e4d6c8', orn: 1, piso: 'rom', re: ['#f4f3ee', 1, null], x: 'tienda' }],
  [153.5, 160, -.4, { n: 2, w: '#f3f2ec', tr: OC, fr: 1, g: 'vPv', u: 'VV', rj: '#3a2a22', pc: '#3a2a22', piso: 'con', re: ['#2a2220', 1.5, '#a8583c'] }],
  [160, 166, 1.6, { n: 2, w: '#efe6d2', g: 'rv', u: 'v', rj: NE, piso: 'cre', re: [NE, 1.3, '#a8583c'], x: 'chimenea' }],
  [166, 172, -.6, { n: 2, w: '#efe6d2', g: 'rr', u: 'VV', rj: NE, aw: '#b5281e', piso: 'cre', x: 'asadero' }],
];
/* las demás casas hasta la calle 83: no salen en las fotos de cerca; se visten al azar con la misma paleta */
for (const [a, b, o] of [[172, 178, -.7], [178, 184, -.1], [184, 190, -.1], [190, 196, -.2], [196, 202, -1.3], [202, 208, -1.3], [208, 214, .2], [214, 220, -1]]) { const h = q => hash2(a * 1.7 + q * 9.1, q * 3.3), e = (L, q) => L[(h(q) * L.length) | 0]; CASAS.push([a, b, o, { n: 2, w: e([BL, CR, '#e8d3b0', '#d7e3cf', '#f0e6d8'], 1), tr: e([OC, '#a63a2e', '#8a8578', '#3f7a4a'], 2), fr: h(3) < .5, g: e(['Pv', 'vP', 'pv', 'pV'], 4), u: e(['VV', 'bv', 'B', 'vV'], 5), bal: e(['rej', 'par'], 6), rj: e([NE, CF, '#e8e6de'], 7), pc: e([CF, '#5a5c58', '#7a3a2a'], 8), dc: CF, teja: h(9) < .4 ? 1 : 0, piso: e(['cre', 'rom', 'con', 'sal'], 10), re: h(11) < .75 ? [e([NE, CF, '#e8e6de'], 7), 1.2, h(12) < .5 ? '#b9b3a4' : null] : null }]); }

/* ───────── volúmenes ───────── */
const V2 = p => new THREE.Vector2(p[0], p[1]);
/* prisma de contorno P (antihorario) entre z0 y z1: muros lisos y tapa; no(k): muros que no se dibujan */
function prisma(B, BT, P, z0, z1, col, tapa, no) { const n = P.length; for (let k = 0; k < n; k++) { if (no && no(k)) continue; const a = P[k], b = P[(k + 1) % n], sh = .9 + .1 * hash2(k, n); B.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], null, col.map(v => v * sh)); }
  if (tapa) for (const f of THREE.ShapeUtils.triangulateShape(P.map(V2), [])) { let [a, b, c] = f.map(i => P[i]); if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) [b, c] = [c, b]; BT.tri([a[0], a[1], z1], [b[0], b[1], z1], [c[0], c[1], z1], [a[0] / 3, a[1] / 3, b[0] / 3, b[1] / 3, c[0] / 3, c[1] / 3]); } }
const FR = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l; return { a, tx, ty, nx: ty, ny: -tx, l }; };
const fuera = (F, d) => [[F.a[0] + F.nx * d, F.a[1] + F.ny * d], [F.a[0] + F.tx * F.l + F.nx * d, F.a[1] + F.ty * F.l + F.ny * d]];
const antihorario = P => { let a = 0; for (let k = 0; k < P.length; k++) { const p = P[k], q = P[(k + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a > 0 ? P : P.reverse(); };

export function buildLobo() {
  if (!LOBO.listo) return;
  const root = new THREE.Group(); root.name = 'calle-del-lobo'; const O = new Obra('obra-lobo'), BP = new Buf(), BC = new Buf(), BR = new Buf(), BS = new Buf(), BV = new Buf(), Q = [], X = { root, O, BP, BC, BR, BS, BV, Q, luz: [] };
  suelos(X); casasSur(X); panaderia(X); bodega(X); rincon(X); oriente(X); mobiliario(X);
  const A = atlas(Q, 4096, 4096); LOBO.escala = A.scale; A.mesh.name = 'fachadas-lobo'; A.mesh.userData.lejos = 3500; root.add(A.mesh); TRK.nightMats = (TRK.nightMats || []).concat([A.mat]);
  const DS = THREE.DoubleSide, vc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: .02, side: DS }), pon = (B, m, n, l, s, r) => { const q = B.mesh(m, s, r || 0); if (q) { q.name = n; q.userData.lejos = l; root.add(q); } return q; };
  pon(BP, vc, 'piezas-lobo', 1600, true); pon(BC, vc, 'cables-lobo', 340, false);
  pon(BR, new THREE.MeshStandardMaterial({ map: texReja(), vertexColors: true, alphaTest: .5, roughness: .6, metalness: .2, side: DS }), 'rejas-lobo', 700, true);
  pon(BV, new THREE.MeshStandardMaterial({ map: texCalle(), vertexColors: true, roughness: .94, metalness: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8 }), 'calzada-lobo', 5000, false, 2);
  pon(BS, new THREE.MeshStandardMaterial({ map: texPisos(), vertexColors: true, roughness: .95, metalness: 0, side: DS, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -5 }), 'andenes-lobo', 3000, false, 1);
  const g = O.fin(); g.traverse(o => { if (o.isMesh) o.userData.lejos = 3500; }); root.add(g);
  root.traverse(o => { if (o.isMesh && o.geometry) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); LOBO.tri += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
  if (META.labels && !META.labels.some(l => l[0] === 'Calle del Lobo')) { const p = so(75, 8); META.labels.push(['Calle del Lobo', p[0], p[1], 2]); }
  G.scene.add(root); LOBO.group = root; LOBO.ready = true;
}

/* ───────── calzada, andenes y prados ───────── */
/* cinta entre las distancias oa(s) y ob(s) (oa < ob), a dz de la calzada, con la franja de piso p */
function cinta(B, s0, s1, oa, ob, dz, p, tint) { const f = v => (typeof v === 'function' ? v : () => v), A = f(oa), C = f(ob), Z = f(dz), n = Math.max(1, Math.ceil((s1 - s0) / 5)), anc = Math.max(1, Math.round(Math.abs(C(s0) - A(s0)) / 3));
  for (let k = 0; k < n; k++) { const a = lerp(s0, s1, k / n), b = lerp(s0, s1, (k + 1) / n); for (let q = 0; q < anc; q++) { const P = (s, t) => { const r = so(s, lerp(A(s), C(s), t)); return [r[0], r[1], zC(s) + Z(s)]; }, t0 = q / anc, t1 = (q + 1) / anc, u0 = uP(p, 1), u1 = uP(p, 0); B.quad(P(a, t0), P(b, t0), P(b, t1), P(a, t1), [u0, a / 3, u0, b / 3, u1, b / 3, u1, a / 3], tint); } } }
function suelos(X) {
  const { BV, BS, BP } = X, con = [.56, .55, .51];
  for (let s = 1; s < SF - .1; s += 4) { const b = Math.min(SF, s + 4), P = (q, o) => { const r = so(q, o); return [r[0], r[1], zC(q) + .02]; }, m = q => (bs(q) + bn(q)) / 2; for (const [f, g, u0, u1] of [[bs, m, 0, .5], [m, bn, .5, 1]]) BV.quad(P(s, f(s)), P(b, f(b)), P(b, g(b)), P(s, g(s)), [u0, s / 16, u0, b / 16, u1, b / 16, u1, s / 16]); }
  const bordillo = (s0, s1, f, m) => { const n = Math.ceil((s1 - s0) / 5); for (let k = 0; k < n; k++) { const a = lerp(s0, s1, k / n), b = lerp(s0, s1, (k + 1) / n), F = FR(so(a, f(a)), so(b, f(b))), za = zC(a), zb = zC(b), c = hash2(a, m) < .5 ? con : con.map(v => v * .9), d = -m * .16, p = (u, o, z) => enF(F, u, o, z); BP.quad(p(0, 0, za - .15), p(F.l, 0, zb - .15), p(F.l, 0, zb + .17), p(0, 0, za + .17), null, c.map(v => v * .8)); BP.quad(p(0, 0, za + .17), p(F.l, 0, zb + .17), p(F.l, d, zb + .17), p(0, d, za + .17), null, c); } };
  /* sur */
  bordillo(3.6, 143.3, bs, -1); bordillo(146, 224, bs, -1); bordillo(232, SF - 2, bs, -1); cinta(BS, 3.6, 143.3, 2.25, bs, .16, PI.and); cinta(BS, 146, 224, 2.1, bs, .16, PI.and); cinta(BS, 232, 272, 1.2, bs, .16, PI.and); cinta(BS, 272, SF - 2, s => bs(s) - 1.8, bs, .16, PI.and);
  cinta(BS, 143.3, 146, 1.6, s => bs(s) + .02, .1, PI.con); cinta(BS, 0, 3.6, s => lerp(-1.2, 2.25, s / 3.6), s => 4.4 - 2.6 * Math.pow(1 - s / 3.6, 2.2), .16, PI.and);
  /* el callejón de la calle 84, que baja hacia el sur */
  for (let o = 1.6; o > -27; o -= 4) { const z = q => { const p = so(144.9, q); return Math.max(zC(145) + .1 - Math.max(0, 1.6 - q) * .1, sueloEst(p[0], p[1]) + .1); }, P = (s, q) => { const r = so(s, q); return [r[0], r[1], z(q)]; }, b = o - 4; BS.quad(P(142.1, b), P(147.7, b), P(147.7, o), P(142.1, o), [uP(3, 1), b / 3, uP(3, 0), b / 3, uP(3, 0), o / 3, uP(3, 1), o / 3]); }
  /* norte: césped, sendero y jardinera hasta la bodega; explanada del portón; frente de Rincón de La Villa */
  const fin = SF - 2; bordillo(15, 188, bn, 1); bordillo(196, 222, bn, 1); bordillo(234, fin, bn, 1);
  cinta(BS, 24, 91, bn, s => bn(s) + .9, .15, PI.ces); cinta(BS, 15, 91, s => bn(s) + (s < 24 ? 0 : .9), s => bn(s) + 2.05, .16, PI.con); cinta(BS, 17.6, 67.5, s => bn(s) + 2.05, 14.95, .14, PI.ces); cinta(BS, 67.5, 77, s => bn(s) + 2.05, 14.95, .17, PI.con); cinta(BS, 77, 91, s => bn(s) + 2.05, 14.95, .14, PI.ces);
  cinta(BS, 91, 101.6, bn, 14.95, .13, PI.con); cinta(BS, 101.6, 114, bn, 20.6, .13, PI.con); cinta(BS, 114, 146, bn, s => bn(s) + .95, .15, PI.ces); cinta(BS, 114, 146, s => bn(s) + .95, s => bn(s) + 2.1, .16, PI.con); cinta(BS, 114, 146, s => bn(s) + 2.1, 13.1, .14, PI.ces); cinta(BS, 114, 146, 13.1, 30, s => .1, PI.ces);
  cinta(BS, 146, 156, bn, 36, .12, PI.con); cinta(BS, 156, 171.6, bn, 24, .11, PI.ces); cinta(BS, 171.6, 188, bn, 14.9, .15, PI.and); cinta(BS, 188, 196, bn, 40, .06, PI.con); cinta(BS, 196, 222, bn, s => (s < 210 ? 15 : bn(s) + 2.4), .15, PI.and); cinta(BS, 234, fin, bn, s => bn(s) + 1.8, .15, PI.and);
  /* esquina de La Previa: el andén da la vuelta hacia la calle 85 */
  { const P = [[8.9, 19.6], [13.8, 12.1], [14.9, 10.9], [17.6, 10.9], [17.6, 15.2], [14.6, 19.3], [18.9, 30], [12.6, 28.5]]; for (const f of THREE.ShapeUtils.triangulateShape(P.map(V2), [])) { const T = f.map(i => { const p = so(P[i][0], P[i][1]); return [p[0], p[1], zC(14) + .16 + sube(12, P[i][1])]; }), u = f.flatMap(i => [uP(3, clamp((P[i][0] - 8.5) / 11, 0, 1)), P[i][1] / 3]); const [a, b, c] = T, pos = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0; if (pos) BS.tri(a, b, c, u); else BS.tri(a, c, b, [u[0], u[1], u[4], u[5], u[2], u[3]]); } }
  /* antejardines, cada uno con su piso */
  for (const [a, b, o, sp] of CASAS) cinta(BS, a, b, o - .1, 2.27, .17, PI[sp.piso || 'con']);
  /* paso peatonal azul de franjas blancas, tapas de alcantarilla y sumideros */
  const pinta = (s0, s1, o0, o1, col, dz) => { const P = (s, o) => { const r = so(s, o); return [r[0], r[1], zC(s) + dz]; }; X.BD.quad(P(s0, o0), P(s1, o0), P(s1, o1), P(s0, o1), null, col); };
  X.BD = new Buf(); pinta(10.4, 14.4, bs(12) + .1, bn(12) - .1, [.07, .25, .56], .035); for (let k = 0; k < 7; k++) { const o = bs(12) + .35 + k * .89; pinta(10.8, 14, o, o + .46, [.74, .74, .71], .045); }
  for (const [s, o] of [[23, 6.4], [49, 9.1], [71, 6], [98, 7.6], [118, 5.6], [150, 8.4], [153, 5.8], [156, 7.2]]) { const c = so(s, o); for (let k = 0; k < 14; k++) { const a = k / 14 * 6.2832, b = (k + 1) / 14 * 6.2832, z = zC(s) + .035; X.BD.tri([c[0], c[1], z], [c[0] + Math.cos(a) * .36, c[1] + Math.sin(a) * .36, z], [c[0] + Math.cos(b) * .36, c[1] + Math.sin(b) * .36, z], null, [.1, .1, .1]); } }
  for (const [a, b, c, d] of [[33, 35.6, 8, 9.6], [66.5, 68, 4.6, 6.3], [110, 113.4, 7.6, 9.9], [137, 138.6, 5, 6.4]]) pinta(a, b, c, d, [.17, .17, .175], .03);
  for (const s of [47.5, 62, 97, 131]) { const o = bs(s) + .05; pinta(s, s + 1.1, o, o + .55, [.02, .02, .02], .034); for (let k = 0; k < 8; k++) pinta(s + .04 + k * .135, s + .1 + k * .135, o, o + .55, [.16, .15, .14], .042); }
  { const m = X.BD.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, metalness: 0, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -14 }), false, 3); m.name = 'pintura-lobo'; m.userData.lejos = 1200; X.root.add(m); }
}

/* reja sobre zócalo entre dos puntos: t 0 barrotes, 1 lanzas, 2 malla */
function reja(X, a, b, z, h, col, zoc, t, hz) { const F = FR(a, b), c = rgb(col), z0 = z + (zoc ? hz || .35 : .04), u0 = (t || 0) / 3 + .001, vueltas = Math.max(1, Math.round(F.l)); for (let k = 0; k < vueltas; k++) { const p = enF(F, F.l * k / vueltas, 0, z0), q = enF(F, F.l * (k + 1) / vueltas, 0, z0); X.BR.quad(p, q, [q[0], q[1], z + h], [p[0], p[1], z + h], [u0, .01, u0 + .331, .01, u0 + .331, .99, u0, .99], c); }
  if (zoc) caja(X.BP, F, 0, F.l, -.07, .07, z - .4, z0, rgb(zoc)); for (const u of [0, F.l]) caja(X.BP, F, u - .035, u + .035, -.035, .035, z - .2, z + h + .04, c); caja(X.BP, F, 0, F.l, -.025, .025, z + h - .05, z + h, c); }

/* ───────── casas del sur ───────── */
function casasSur(X) {
  const { O, BP, Q } = X, BTe = O.buf(O.T.teja), BFi = O.buf(O.T.fib), BMu = X.BP;
  CASAS.forEach(([s0, s1, of, sp], k) => {
    const sm = (s0 + s1) / 2, zb = zC(sm) + .17, h = sp.h || 5.75 + (hash2(k, 4) - .5) * .35, p0 = so(s1, of), p1 = so(s0, of), F = FR(p0, p1), w = F.l, fondo = -12.4 + hash2(k, 8) * 1.6, col = rgb(sp.w2 || sp.w), z0 = zb - 3.4, zt = zb + h; LOBO.casas++;
    const [q0, q1] = fuera(F, .05), base = casa(sp); let pinta = base;
    if (sp.x === 'tienda') pinta = (d, W2, H2) => { base(d, W2, H2); /* las rejas de abanico del segundo piso */ for (const cx of [W2 * .27, W2 * .73]) for (let a = .1; a < 3.1; a += .17) raya(d, [[cx, 3.75], [cx + Math.cos(a) * 1.15, 3.75 + Math.min(1.2, Math.sin(a) * 1.35)]], .022, '#f4f3ee'); };
    else if (sp.x === 'asadero') pinta = (d, W2, H2) => { base(d, W2, H2); d.f(.3, 2.75, W2 * .62, .95, '#c8281e'); d.f(.36, 2.81, W2 * .62 - .12, .83, '#f0b62a'); d.t('RESTAURANTE', .3 + W2 * .31, 3.38, .22, '#b5201a', { mw: 3, wt: '900', lit: '#b5201a' }); d.t('RIKO POLLO TU CAFÉ', .3 + W2 * .31, 3.02, .17, '#7a1512', { mw: 3.2, lit: '#7a1512' }); d.lit(.36, 2.81, W2 * .62 - .12, .83, 'rgba(255,220,150,.4)'); };
    else if (sp.x === 'salon') pinta = (d, W2, H2) => { base(d, W2, H2); d.f(.2, 1.1, .9, 1.2, '#eceadf'); d.f(.25, 1.7, .8, .5, '#b9b2a4'); };
    Q.push({ p0: q0, p1: q1, z0: zb, z1: zt, below: 1, w, h, paint: pinta });
    /* medianeras, fondo y cubierta */
    const A = so(s0, of), B2 = so(s1, of), C2 = so(s1, fondo), E = so(s0, fondo), zf = zt - (sp.teja ? 0 : .1), za = zt - .95, muro = (a, b, ha, hb, c) => BMu.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], hb], [a[0], a[1], ha], null, c), g = sp.x === 'verde' ? rgb('#a9c48f') : col.map(v => v * .86);
    muro(C2, B2, za, zf, sp.x === 'verde' ? g : g); muro(A, E, zf, za, g); muro(E, C2, za, za, g.map(v => v * .9));
    { const R = sp.teja || hash2(k, 21) < .3 ? BTe : BFi, a = so(s0, of - .2), b = so(s1, of - .2), c = so(s1, fondo - .3), e = so(s0, fondo - .3), L = (of - fondo) / 2.4, U = (s1 - s0) / 2.4, z1 = zt - (sp.teja ? -.12 : .32), z2 = za + .02; R.quad([e[0], e[1], z2], [c[0], c[1], z2], [b[0], b[1], z1], [a[0], a[1], z1], [0, L, U, L, U, 0, 0, 0]); }
    relieve(BP, F, 0, w, zb, h, sp, sp.g);
    /* reja del antejardín, con su portillo, y medianera baja */
    const z = zb, o1 = 2.27; if (sp.re) { const [c, al, zoc, t, hz] = sp.re; if (sp.x === 'tienda') { reja(X, so(s0, o1), so(s0 + 3.4, o1), z, al, c, zoc, t, hz); reja(X, so(s0, of), so(s0, o1), z, al, c, zoc, t, hz); reja(X, so(s0 - 1.6, o1), so(s0 - 1.6, -5), z - .1, .95, c); } else { reja(X, so(s1 - .04, o1), so(s0 + .04, o1), z, al, c, zoc, t, hz); for (const s of [s0 + .04, s1 - .04]) reja(X, so(s, of), so(s, o1), z, al, c, zoc, t, hz); } }
    propio(X, k, sp, F, w, zb, h, s0, s1, of);
  });
  /* el costado de la casa verde que da al callejón: pañete claro con franjas verdes y su reja */
  { const F = FR(so(142.02, -12), so(142.02, -.4)), z = zC(142) - 1; Q.push({ p0: fuera(F, .05)[0], p1: fuera(F, .05)[1], z0: z, z1: zC(139) + 5.75, below: 1.6, w: F.l, h: zC(139) + 5.75 - z, k: .6, paint: (d, w, h) => { d.f(0, -1.6, w, h + 1.6, '#c2d3a8'); d.n(0, 0, w, h, 3, ['rgba(80,90,60,.1)', 'rgba(255,255,255,.12)'], .1, .5); d.f(0, 3.6, w, .3, '#6f9a68'); d.f(0, -1.6, w, 2.6, '#3f6a4c'); for (const x of [0, w * .5, w - .3]) d.f(x, 0, .3, h, '#7fa678'); d.poly([[0, h], [0, h - 1], [w, h]], '#8fae80'); } }); reja(X, so(143.2, -12), so(143.2, 1.4), zC(142) - .7, 1.5, '#1f3a2a', '#5a4a3a', 1); }
  /* fondos de las dos manzanas, que dan a la carrera 17A */
  for (const [a, b] of [[-4.5, 13], [13, 45], [45, 78], [78, 110], [110, 142], [147.4, 184], [184, 220.6]]) { const P = antihorario([so(a, -27), so(b, -27), so(b, -14.6), so(a < 0 ? a + 5 : a, -14.6)]), r = O.edificio(P, null, { n: 2, e: 'cas', col: rgb([BL, CR, '#e8d3b0', '#d7e3cf'][((a + 9) | 0) % 4]), pp: .25, z0: zC(Math.max(0, a)) - 1.2 }, 31 + (a | 0)); O.cuatroAguas(P, [], r.zT + .25, O.T[a > 40 && a < 100 ? 'fib' : 'teja'], 3, r.cj, { malla: 5, alto: 1.6 }); }
}
/* lo que cada casa tiene de suyo */
function propio(X, k, sp, F, w, zb, h, s0, s1, of) {
  const { BP } = X, C = (u0, u1, o0, o1, z0, z1, c) => caja(BP, F, u0, u1, o0, o1, zb + z0, zb + z1, typeof c === 'string' ? rgb(c) : c), L = (a, b, r, c) => barra(BP, enF(F, a[0], a[1], zb + a[2]), enF(F, b[0], b[1], zb + b[2]), r, rgb(c));
  if (sp.fr && sp.tr) { C(0, w, .02, .38, h - .32, h - .08, sp.tr); }                                         /* alero de losa pintado */
  if (sp.x === 'saledizo') { for (const a of [w * .06, w * .54]) { const b = a + w * .4; C(a, b, .05, .5, 3.0, 3.28, sp.w); C(a, b, .05, .55, 5.05, 5.18, sp.tr || sp.w); C(a, b, .46, .5, 3.28, 3.34, sp.rj); for (let u = a + .05; u < b; u += .14) C(u, u + .035, .46, .5, 3.28, 4.95, sp.rj); C(a, b, .46, .5, 4.9, 4.98, sp.rj); for (const u of [a, b - .04]) for (let o = .1; o < .46; o += .13) C(u, u + .04, o, o + .03, 3.28, 4.95, sp.rj); } }
  if (sp.x === 'toldo') { const n = '#1c1b1c'; BP.quad(enF(F, .05, .1, zb + 2.95), enF(F, .05, 3.6, zb + 2.55), enF(F, w - .05, 3.6, zb + 2.55), enF(F, w - .05, .1, zb + 2.95), null, rgb(n)); C(.05, w - .05, 3.55, 3.62, 2.42, 2.58, n); for (const u of [.1, w - .16]) C(u, u + .06, 3.5, 3.56, -.1, 2.55, n); for (let u = .1; u < w * .5; u += .15) C(u, u + .035, 1.85, 1.89, .5, 2.5, n); C(.1, w * .5, 1.8, 1.95, -.1, .5, '#8a4632');
    for (const [u, o] of [[w * .62, 2.5], [w * .75, 2.9], [w * .87, 2.4]]) { C(u - .22, u + .22, o - .22, o + .22, .4, .45, '#f2f2ee'); C(u - .22, u + .22, o - .24, o - .2, .45, .88, '#f2f2ee'); for (const a of [-.2, .16]) for (const b of [-.2, .16]) C(u + a, u + a + .04, o + b, o + b + .04, 0, .4, '#f2f2ee'); } }
  if (sp.cort) { C(w * .08, w * .22, .02, .06, 3.0, 5, sp.cort); C(w * .36, w * .44, .02, .06, 3.0, 5, sp.cort); }
  if (sp.x === 'gris') { /* tercer piso de cemento, volado, y terraza de cubierta metálica */ const g = [.36, .37, .34], z2 = h, F2 = F; C(-.05, w + .05, -9.5, .95, z2, z2 + 2.75, g); X.Q.push({ p0: enF(F2, -.05, 1, 0).slice(0, 2), p1: enF(F2, w + .05, 1, 0).slice(0, 2), z0: zb + z2, z1: zb + z2 + 2.76, below: .02, w: w + .1, h: 2.76, paint: (d, W2, H2) => { d.f(0, 0, W2, H2, '#a4a69c'); d.n(0, 0, W2, H2, 22, ['rgba(60,62,56,.12)', 'rgba(230,232,220,.12)'], .06, .4); for (const [x, a] of [[.6, 1.15], [2.3, 2.9]]) { d.gl(x, .8, a, 1.35, { c0: '#7f8c94', c1: '#2a2624', m: a / Math.round(a / .7), fr: '#4a3a30', lit: 'rgba(255,214,150,.4)' }); d.f(x - .05, .72, a + .1, .08, '#c8c8bc'); } } });
    const zt = z2 + 2.75; for (const u of [.1, w / 2, w - .2]) { C(u, u + .1, .6, .7, zt, zt + 2.5, '#6a6a66'); C(u, u + .1, -6, -5.9, zt, zt + 2.9, '#6a6a66'); } BP.quad(enF(F, -.4, 1.5, zb + zt + 2.45), enF(F, w + .4, 1.5, zb + zt + 2.45), enF(F, w + .4, -6.4, zb + zt + 3), enF(F, -.4, -6.4, zb + zt + 3), null, [.4, .4, .4]); C(0, w, .8, .9, zt, zt + .9, '#c9694a'); }
  if (sp.x === 'escalera') { /* escalera metálica dorada por fuera, al balcón */ const c = DO, n = 14, u0 = .4, u1 = w * .62, o0 = 1.3, o1 = 2.1; for (let i = 0; i < n; i++) { const u = lerp(u0, u1, i / n), z = lerp(.1, 2.95, (i + 1) / n); C(u, u + .3, o0, o1, z - .05, z, c); } for (const o of [o0, o1]) { L([u0, o, .05], [u1 + .25, o, 2.95], .045, c); L([u0, o, 1], [u1 + .25, o, 3.9], .03, c); for (let i = 0; i <= n; i += 2) { const u = lerp(u0, u1, i / n), z = lerp(.05, 2.95, i / n); L([u, o, z], [u, o, z + .95], .018, c); } }
    C(.15, w - .15, .08, 2.15, 2.82, 2.95, '#cfc6b4'); for (const z of [3.35, 3.9]) C(u1 + .3, w - .15, 2.08, 2.13, z - .04, z, c); for (let u = u1 + .3; u < w - .1; u += .5) C(u, u + .04, 2.08, 2.13, 2.95, 3.9, c); for (const u of [.2, w - .3]) C(u, u + .1, 2, 2.1, 0, 2.85, '#e8e4d8'); }
  if (sp.x === 'tienda') { const r = '#a83a32'; BP.quad(enF(F, -1.1, .1, zb + 3.05), enF(F, -1.1, 1.6, zb + 2.6), enF(F, w + .1, 1.6, zb + 2.6), enF(F, w + .1, .1, zb + 3.05), null, rgb(r)); for (let u = -1; u < w; u += .4) L([u, .12, 3.08], [u, 1.58, 2.63], .025, '#8a2f28'); for (const u of [-.95, w - .1]) C(u, u + .07, 1.5, 1.56, -.05, 2.62, '#d8d4c8'); }
  if (sp.x === 'chimenea') { C(w * .5, w * .85, -2.2, -.7, h - .6, h + 2.3, '#8a4a36'); C(w * .46, w * .89, -2.35, -.55, h + 2.3, h + 2.5, '#6a3a2c'); C(w * .5, w * .85, .06, .7, 2.9, h + .5, '#8a4a36'); /* el aviso del pollo */ const cu = w * .28; for (const [r, c, o] of [[.95, '#f4efe2', .74], [.86, '#c2241c', .8]]) disco(BP, F, cu, o - .05, o, zb + 4.1, r, rgb(c), 20); C(cu - 1.2, cu + 1.2, .8, .86, 3.75, 4.25, '#f4efe2'); X.Q.push({ p0: enF(F, cu - 1.15, .9, 0).slice(0, 2), p1: enF(F, cu + 1.15, .9, 0).slice(0, 2), z0: zb + 3.78, z1: zb + 4.22, below: 0, w: 2.3, h: .44, k: 1.6, paint: (d, a, b) => { d.f(0, 0, a, b, '#c2241c'); d.t('Riko Pollo', a / 2, b / 2, .24, '#fff4d8', { it: 1, wt: '900', lit: '#ffe9b8', mw: 2.1 }); } }); for (let q = 0; q < 3; q++) disco(BP, F, cu - .2 + q * .2, .84, .88, zb + 4.75 + (q === 1 ? .12 : 0), .2, rgb('#f0a22a'), 10); }
  if (sp.x === 'asadero') { for (const u of [.3, w - .5]) C(u, u + .12, 1.4, 1.52, 0, 2.5, NE); C(w * .72, w * .9, 1.7, 1.76, .2, 1.8, '#1c1a1a'); }
}

/* ───────── la panadería de la esquina ───────── */
function panaderia(X) {
  const { BP, Q, BS, O } = X, z = zC(6) + .17, zt = z + 6, P = [[13.3, 2.6], [4.2, 2.7], [3.2, 1], [-1.4, -9.6], [13.3, -9.6]], M = P.map(p => so(p[0], p[1])), A = antihorario(M.slice()), blan = [.86, .85, .8];
  prisma(BP, O.buf(O.T.teja), A, z - 2.5, zt - .3, [.55, .24, .16], true); LOBO.casas++;
  /* terraza de tableta, un peldaño más alta que el andén */
  const T = [[13.3, 4], [4.6, 4], [2.2, 2.2], [.6, -1.4], [3.2, 1], [4.2, 2.7], [13.3, 2.6]].map(p => so(p[0], p[1])); for (const f of THREE.ShapeUtils.triangulateShape(T.map(V2), [])) { let [a, b, c] = f.map(i => T[i]); if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) [b, c] = [c, b]; const q = p => { const [s, o] = inv(p[0], p[1]); return [uP(5, clamp((o + 1.5) / 5.6, 0, 1)), s / 3]; }; BS.tri([a[0], a[1], z + .3], [b[0], b[1], z + .3], [c[0], c[1], z + .3], [...q(a), ...q(b), ...q(c)]); }
  for (const [a, b] of [[0, 1], [1, 2], [2, 3]]) { const p = T[a], q = T[b]; BP.quad([q[0], q[1], z - .3], [p[0], p[1], z - .3], [p[0], p[1], z + .3], [q[0], q[1], z + .3], null, [.62, .46, .34]); }
  const vitrina = (esq, lado) => (d, w, h) => { const hg = 2.95; d.g(0, -.2, w, hg + .2, '#241d18', '#4a3a2c');
    if (!lado) { const n = Math.max(1, Math.round(w / 1.55)), a = w / n; for (let k = 0; k < n; k++) { const x = k * a + .06; d.f(x, .3, a - .12, .5, '#8a7a68'); d.f(x + .08, .38, a - .28, .3, '#c8b49a'); d.g(x, .8, a - .12, 1.15, '#3a3026', '#6a5236'); for (let r = 0; r < 4; r++) { d.f(x, .82 + r * .27, a - .12, .025, '#d8d8d4'); for (let q = x + .06; q < x + a - .22; q += .14) d.el(q + .06, .9 + r * .27, .06, .045, ['#d89a4a', '#e8c07a', '#a8602c', '#f0dcae', '#c84a3a'][(d.R() * 5) | 0]); } d.f(x, .8, .03, 1.15, '#d8dad8'); d.g(x, .8, a - .12, 1.15, 'rgba(220,235,240,.26)', 'rgba(220,235,240,.05)'); } d.lit(0, .3, w, 2.4, 'rgba(255,222,160,.85)'); }
    else { d.f(w * .1, .5, w * .36, 2, '#b8a07c'); d.f(w * .5, .7, w * .36, 1.8, '#c2ab88'); d.lit(0, .3, w * .1, 2.2, 'rgba(255,222,160,.8)'); }
    d.f(0, hg - .3, w, .3, '#1c1818'); d.f(0, hg, w, h - hg, '#a8583c'); for (let y = hg; y < h; y += .085) d.f(0, y, w, .018, 'rgba(236,216,196,.4)'); d.n(0, hg, w, h - hg, 9, ['rgba(70,26,14,.2)', 'rgba(255,180,140,.14)'], .2, .24);
    /* ventanal en esquina con reja de rombos y las ventanas azules */
    const vent = (x, y, a, b) => { d.gl(x, y, a, b, { c0: '#a8b4ac', c1: '#5a5f58', m: .62, fr: '#eceae2', lit: 'rgba(255,220,160,.4)' }); d.clip(x, y, a, b, () => { for (let q = x - b; q < x + a; q += .26) { raya(d, [[q, y], [q + b, y + b]], .02, '#d8d6cc'); raya(d, [[q + b, y], [q, y + b]], .02, '#d8d6cc'); } }); }, azul = x => { d.f(x - .06, 3.55, .82, 1.5, '#eceae2'); for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) d.f(x + c * .36, 3.62 + r * .345, .32, .3, '#27409a'); };
    if (esq) vent(.05, 3.5, w - .1, 1.6); else { vent(lado ? .1 : w - 2.6, 3.5, 2.5, 1.6); for (const x of lado ? [3, w - 1.9, w - .95] : [w - 3.9, 1.2, 2.2, w * .45]) if (x > .2 && x < w - .8) azul(x); }
    d.f(0, h - .28, w, .28, '#eceae2'); d.f(0, h - .1, w, .1, '#8a2f28'); };
  for (const [a, b, esq, lado] of [[M[0], M[1], 0, 0], [M[1], M[2], 1, 0], [M[2], M[3], 0, 1]]) { const F = FR(a, b), [p, q] = fuera(F, .06); Q.push({ p0: p, p1: q, z0: z, z1: zt, below: .2, w: F.l, h: 6, paint: vitrina(esq, lado) });
    /* marquesina blanca y alero */
    caja(BP, F, -.35, F.l + .35, .02, 1.5, z + 2.95, z + 3.1, blan); caja(BP, F, -.2, F.l + .2, 0, .55, zt - .12, zt + .02, [.78, .75, .7]); }
  /* mesas de listones negros y crema, con sus bancas, sobre la terraza */
  const F = FR(so(13.1, 3.25), so(4.4, 3.25)); for (let u = .7; u < 8.4; u += 1.75) { for (const [o, a, h2] of [[0, .28, .74], [-.5, .13, .45], [.5, .13, .45]]) for (let q = 0; q < 4; q++) caja(BP, F, u + q * .26, u + q * .26 + .25, o - a, o + a, z + .3 + h2 - .05, z + .3 + h2, q & 1 ? [.05, .05, .05] : [.78, .72, .56]); caja(BP, F, u + .35, u + .65, -.55, .55, z + .3, z + .36, [.08, .08, .08]); caja(BP, F, u + .46, u + .54, -.05, .05, z + .3, z + 1, [.08, .08, .08]); }
  /* las dos casas que siguen por la calle 85 */
  for (const [a, b, sp] of [[[-1.4, -9.6], [-4.6, -17.6], { n: 2, w: '#f0eee6', g: 'cp', u: 'VV', rj: BL, dc: CF }], [[-4.6, -17.6], [-7.8, -25.8], { n: 2, w: '#e8dcc0', g: 'Pv', u: 'bV', bal: 'rej', rj: NE, pc: CF, tr: OC, fr: 1 }]]) { const p = so(...a), q = so(...b), F2 = FR(p, q), zz = Math.max(sueloEst(p[0], p[1]), sueloEst(q[0], q[1]), zC(0) - 1) + .12, e = enF(F2, 0, -9, 0), f = enF(F2, F2.l, -9, 0); prisma(BP, O.buf(O.T.fib), antihorario([p, q, f.slice(0, 2), e.slice(0, 2)]), zz - 3, zz + 5.6, rgb(sp.w).map(v => v * .85), true); const [r, t] = fuera(F2, .06); Q.push({ p0: r, p1: t, z0: zz, z1: zz + 5.8, below: 1.5, w: F2.l, h: 5.8, paint: casa(sp) }); relieve(BP, F2, 0, F2.l, zz, 5.8, sp, sp.g); LOBO.casas++; }
}

/* ───────── la bodega ───────── */
const CREMA = '#d9c998', VINO = '#7f2c28', HB = 9.4;
/* paño de bodega: zócalo hasta zp, vigas y calados; cols, abscisas de las columnas */
function pano(d, w, h, cols, zp) { const R = d.R; if (zp === undefined) zp = 1.95; d.f(0, -3, w, h + 3, CREMA); d.n(0, 0, w, h, 26, ['rgba(120,100,60,.05)', 'rgba(255,250,226,.07)'], .03, .16); for (let k = 0; k < w * 1.1; k++) { const x = R() * w, l = .6 + R() * 2.6; d.g(x, (R() < .5 ? h - .5 : 5.1) - l, .06 + R() * .22, l, 'rgba(96,78,50,.17)', 'rgba(96,78,50,0)'); }
  { d.f(0, h - 1.15, w, .62, CREMA); for (let r = 0; r < 2; r++) for (let x = .1; x < w - .2; x += .34) d.f(x, h - 1.08 + r * .27, .2, .17, '#3a3024'); }
  d.f(0, h - .3, w, .3, VINO); d.f(0, h - .05, w, .05, '#3a1816'); d.f(0, h - 1.55, w, .3, VINO); d.f(0, 5.05, w, .27, VINO); d.f(0, -3, w, 3 + zp, VINO); d.n(0, -3, w, 2.95 + zp, 26, ['rgba(40,10,10,.1)', 'rgba(200,110,90,.08)'], .03, .16); d.g(0, zp - 2.1, w, .9, 'rgba(40,36,26,0)', 'rgba(40,36,26,.4)');
  for (const x of cols) { d.f(x - .15, 0, .3, h, VINO); d.f(x + .13, zp, .05, h - 2, 'rgba(50,20,16,.25)'); } }
/* letras de aerosol, trazo a trazo: cada una es una lista de quebradas en un cuadro de 1 × 1 */
const LET = { A: [[0, 0, .45, 1, .9, 0], [.18, .38, .74, .38]], B: [[0, 0, 0, 1, .6, .85, .55, .6, 0, .52, .7, .4, .65, .05, 0, 0]], C: [[.8, .85, .4, 1, .05, .6, .1, .15, .5, 0, .85, .15]], D: [[0, 0, .05, 1, .6, .85, .8, .45, .5, .05, 0, 0]], E: [[.75, 1, .05, .97, 0, 0, .75, .03], [.02, .5, .6, .52]], G: [[.8, .85, .4, 1, .05, .55, .2, .05, .7, .05, .8, .45, .45, .45]], I: [[.3, 0, .35, 1]], J: [[.6, 1, .6, .2, .3, 0, .05, .2]], L: [[.05, 1, 0, .02, .7, 0]], M: [[0, 0, .1, 1, .45, .4, .8, 1, .9, 0]], N: [[0, 0, .05, 1, .7, .05, .78, 1]], O: [[.4, 1, .05, .6, .15, .1, .5, 0, .85, .4, .7, .9, .4, 1]], P: [[0, 0, .05, 1, .65, .9, .65, .55, .05, .48]], R: [[0, 0, .05, 1, .65, .88, .6, .55, .05, .5, .75, 0]], S: [[.75, .9, .3, 1, .08, .75, .65, .4, .6, .08, .05, .05]], T: [[0, .97, .85, 1], [.42, .98, .4, 0]], U: [[0, 1, .05, .2, .4, 0, .75, .2, .8, 1]], V: [[0, 1, .4, 0, .85, 1]], K: [[0, 0, .05, 1], [.75, 1, .05, .48, .8, 0]], Á: [[0, 0, .45, 1, .9, 0], [.18, .38, .74, .38], [.45, 1.12, .7, 1.35]] };
LET.Í = [LET.I[0], [.3, 1.12, .5, 1.35]];
function letrero(d, s, x, y, h, c, rot) { const a = h * .72, w = s.length * (a + h * .16), cs = Math.cos(rot || 0), sn = -Math.sin(rot || 0); let u = -w / 2; for (const L of s) { const dy = (d.R() - .5) * h * .14, e = .92 + d.R() * .16; for (const T of LET[L] || []) { const P = []; for (let k = 0; k < T.length; k += 2) { const px = u + T[k] * a * e, py = (T[k + 1] - .5) * h * e + dy; P.push([x + px * cs - py * sn, y + px * sn + py * cs]); } raya(d, P, Math.max(.022, h * .1), c); } u += L === 'I' || L === 'Í' ? a * .62 : a + h * .16; } }
/* el mismo pincel, corrido dy metros hacia arriba */
const corre = (d, dy) => { const e = { ...d }; for (const m of ['f', 'g', 'lit', 'el', 'clip', 'n', 'gl', 'sh', 'bars', 'graf', 'scr']) e[m] = (x, y, ...a) => d[m](x, y + dy, ...a); e.t = (q, x, y, ...a) => d.t(q, x, y + dy, ...a); e.poly = (P, c) => d.poly(P.map(q => [q[0], q[1] + dy]), c); return e; };
function bodega(X) {
  const { BP, Q, O } = X, z = 1284.75, zt = z + HB, P = MZ(88), n = P.length, st = P.map(p => inv(p[0], p[1])), i0 = st.findIndex(q => Math.abs(q[0] - 17.4) < .3 && Math.abs(q[1] - 15.1) < .3), rg = rgb(VINO), cr = rgb('#c8b888');
  /* muros traseros lisos, con zócalo; los que dan a la calle van pintados */
  const vista = k => { const a = st[k], b = st[(k + 1) % n]; return (a[1] < 21 && b[1] < 21) || (a[0] < 42 && b[0] < 42 && a[1] < 85 && b[1] < 85); };
  prisma(BP, O.buf(O.T.gris), P, z - 3, zt - .25, cr, true); for (let k = 0; k < n; k++) if (!vista(k)) { const F = FR(P[k], P[(k + 1) % n]); if (F.l > .5) caja(BP, F, 0, F.l, 0, .06, z - 2.5, z + 1.9, rg); }
  const pon = (a, b, h, paint, k, zz) => { const F = FR(a, b), [p, q] = fuera(F, .07); Q.push({ p0: p, p1: q, z0: zz || z, z1: (zz || z) + h, below: 2.2, w: F.l, h, k: k || 1, paint }); return F; };
  /* frente de la carrera 17, en tres lienzos: s = 17,4 a 101,4; columnas cada 6,46 m */
  const S0 = 17.4, col = k => k * 6.46, COL = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(col), NG = 'rgba(24,20,20,.9)', RO = 'rgba(190,70,46,.85)', of = s => lerp(15.1, 14.8, clamp((s - S0) / 60, 0, 1));
  const zp = s => 1.45 + zC(s) - zC(40), lienzo = (s0, s1, mas) => pon(so(s0, of(s0)), so(s1, of(s1)), HB, (d, w, h) => { const u = s => s - s0; pano(d, w, h, COL.map(c => c + S0 - s0).filter(c => c > -.2 && c < w + .2), zp((s0 + s1) / 2)); mas(d, u, w, h); });
  lienzo(S0, 45.4, (d0, u, w, h) => { let d = d0;
    /* oficinas de la esquina: ventanales oscuros en dos franjas */
    d.f(0, 5.3, 6.3, h - 6.85, VINO); d.gl(.35, 5.75, 5.6, 2, { c0: '#5a6a74', c1: '#14191e', m: .93, tr: [.5], fr: '#2c1c1a', lit: 'rgba(255,220,160,.28)' }); d.gl(.35, 3.95, 5.6, 1, { c0: '#5a6a74', c1: '#161b20', m: .7, fr: '#2c1c1a' }); d.f(0, -2, 6.3, 5.7, CREMA);
    MURAL.lobo(d, u(18), -.05, 4.7, 3.7); MURAL.jugador(d, u(24), -.05, 1.6, 2.8); d = corre(d0, -.55); d.f(u(25.8), 1.2, .5, 1.1, '#cfcabc'); d.f(u(25.86), 1.3, .38, .8, '#a8a498');
    d.poly([[u(32.4), 5], [u(36.6), 5], [u(36.4), 4.1], [u(35.4), 3.8], [u(35.2), 2.6], [u(34.3), 1.9], [u(33.6), 2.2], [u(33.4), 3.4], [u(32.6), 3.7]], '#8f8d86'); d.n(u(32.5), 3.6, 3.8, 1.3, 20, ['rgba(60,60,56,.2)', 'rgba(220,216,200,.2)'], .05, .3);
    d.poly([[u(37.2), 3.7], [u(39.2), 3.75], [u(39.1), 1.7], [u(37.1), 1.75]], '#dfa02c'); letrero(d, 'GALÁN', u(37.6), 3, .34, 'rgba(120,70,20,.75)', .12);
    d.poly([[u(41.4), 3.9], [u(44.7), 4.3], [u(44.9), 1.9], [u(41.7), 1.9]], '#e39c28'); d.f(u(43.24) - .15, 4.1, .3, .9, VINO); d.el(u(43.1), 2.75, .62, .98, '#16121a'); for (let k = 0; k < 9; k++) raya(d, [[u(42.75) + k * .09, 2.3 + (k % 3) * .2], [u(42.85) + k * .08, 3.1 + (k % 2) * .2]], .025, 'rgba(220,170,60,.8)');
    letrero(d, 'EDMEDA', u(28.6), 4, .22, 'rgba(200,100,70,.5)'); d.lit(u(18), 0, 8, 4, 'rgba(255,206,140,.15)');
  });
  lienzo(45.4, 73.4, (d0, u) => { const d = corre(d0, -.55);
    letrero(d, 'GALÁN', u(47), 4.15, .36, NG, -.08); for (let k = 0; k < 9; k++) { const x = u(46.4) + k * .36; raya(d, [[x, 2.05 + (k % 2) * .1], [x + .1, 2.75], [x + .25, 2.2 + (k % 3) * .15], [x + .28, 2.7]], .06, NG); } d.f(u(46), 2, .07, .8, NG); d.f(u(49.4), 2, .07, .8, NG);
    letrero(d, 'SANTA R', u(48.6), 3.25, .17, RO); letrero(d, 'APÍA', u(48.3), 3, .17, RO); letrero(d, 'LA VIRGINIA', u(48.8), 2.76, .15, RO); letrero(d, 'CMT', u(50.95), 2.35, .66, NG); letrero(d, 'CAMILO', u(50.6), 1.45, .2, '#141012'); letrero(d, 'TORRES', u(50.6), 1.15, .2, '#141012'); raya(d, [[u(49.95), 1.6], [u(49.9), .8], [u(50.1), .7]], .05, NG);
    letrero(d, 'APÍA', u(51.95), 3.05, .2, RO); letrero(d, 'SANTA', u(52.1), 2.3, .2, RO); for (const [x, y, r] of [[51.65, 1.2, .24], [52, 1.2, .22]]) { const P2 = []; for (let k = 0; k <= 14; k++) P2.push([u(x) + Math.cos(k * .449) * r * 1.2, y + Math.sin(k * .449) * r]); raya(d, P2, .04, '#c4c2c8'); } 
    MURAL.lobos(d, u(52.35), -.2, 4.4, 2.8); LOBO.murales++; letrero(d, 'DP', u(60.4), 1, .3, 'rgba(200,196,200,.7)'); letrero(d, 'EDMEDA', u(65.6), 3.6, .3, RO, -.1); d.lit(u(52.35), .05, 4.4, 2.75, 'rgba(255,206,140,.3)');
    /* entrada oscura a mitad de cuadra */
    d.f(u(69.2), -2, 4.1, 6.2, '#6a2420'); d.g(u(69.45), -.75, 3.6, 4.7, '#17191e', '#24262c'); for (let q = u(69.7); q < u(73); q += .45) d.f(q, -.75, .03, 4.7, 'rgba(120,130,150,.18)'); d.f(u(69.7), 2.6, .7, .5, '#d8d6cc'); d.gl(u(69.7), 5.7, 1.6, 1.3, { c0: '#6a7a86', c1: '#1c2228', fr: '#ddd8c8', m: .8 }); d.gl(u(71.6), 5.7, 1.6, 1.3, { c0: '#6a7a86', c1: '#1c2228', fr: '#ddd8c8', m: .8, lit: 'rgba(255,220,160,.4)' });
  });
  lienzo(73.4, 101.8, (d0, u) => { const d = corre(d0, -.55); for (const [s, y] of [[90.6, 3], [90.6, 6.2]]) { d.gl(u(s), y, 1.7, .85, { c0: '#4a5660', c1: '#14181c', m: .57, tr: [.42], fr: '#2c2422' }); d.f(u(s) - .06, y - .1, 1.82, .1, '#c8bc94'); } d.gl(u(76), 5.8, 1.7, 1.2, { c0: '#6a7a86', c1: '#1c2228', fr: '#ddd8c8', m: .85 }); d.f(u(97.5), 4.2, .35, .28, '#a09468'); letrero(d, 'DP', u(94.2), .75, .24, '#c9c4c4'); letrero(d, 'VIDA', u(94.3), .42, .22, '#c9c4c4'); for (const s of [92.5, 96.6]) letrero(d, 'DVK', u(s), .6, .3, 'rgba(50,20,24,.8)', -.2); });
  LOBO.murales += 2;
  /* chaflán y frente de la calle 85: los dos hinchas y la persiana de La Previa; el piso de adentro queda a un metro del andén */
  const ofi = (d, w, h, f) => { pano(d, w, h, [.15, w - .15]); d.f(0, 5.3, w, h - 6.85, VINO); d.gl(.35, 5.75, w - .7, 2, { c0: '#5a6a74', c1: '#14191e', m: (w - .7) / Math.max(1, Math.round((w - .7) / 1.9)), fr: '#2c1c1a', lit: 'rgba(255,220,160,.3)' }); d.gl(.35, 3.95, w - .7, 1, { c0: '#5a6a74', c1: '#161b20', m: (w - .7) / Math.max(1, Math.round((w - .7) / 1.3)), fr: '#2c1c1a' }); d.f(0, -2, w, 5.8, CREMA); f(d); };
  const A = so(18.9, 30), B = so(14.5, 19.2), C = so(17.4, 15.1);
  pon(B, C, HB, (d, w, h) => ofi(d, w, h, () => { MURAL.grito(d, .05, .1, w - .5, 3.5); d.f(0, 3.15, w * .72, .62, '#191418'); d.f(.06, 3.21, w * .72 - .12, .5, '#231a1c'); d.t('LKD', w * .36, 3.46, .4, '#f0c23a', { wt: '900', ff: 'Georgia, serif', lit: '#a8842a' }); d.f(w * .74, 3.1, w * .26, .55, '#e2b636'); d.t('MEDELLÍN', w * .87, 3.38, .26, '#3a2a50', { mw: 1.1, wt: '900' }); }));
  pon(A, B, HB, (d, w, h) => ofi(d, w, h, () => { d.f(0, -2, w * .3, 5.6, '#7a2420'); d.poly([[.7, 3.1], [1.1, 2.7], [1.5, 3.05], [1.9, 2.7], [2.3, 2.95], [2.1, 2.2], [2.4, 1.5], [1.9, 1.6], [1.6, 1.1], [1.2, 1.5], [.7, 1.4], [.95, 2.1]], '#d8d6d2'); MURAL.bombo(d, 3.2, .45, 4, 3.15); d.f(7.35, 0, .25, 3.7, CREMA); MURAL.previa(d, 7.6, 1.2, w - 7.75, 2.5); d.f(7.3, 3.7, w - 7.3, .2, '#8a8478'); }), 1.15); LOBO.murales += 3;
  { const F = FR(A, B), u0 = 7.3, u1 = F.l, c = [.42, .41, .39]; for (let k = 0; k < 5; k++) caja(BP, F, u0 - .25, u1 + .1, 0, .7 + (4 - k) * .34, z - .5, z + .27 + .186 * (k + 1), c.map(v => v * (1 - k * .03))); caja(BP, F, u0 - .2, u1, .05, .9, z + 3.72, z + 3.86, [.5, .48, .44]);
    baranda(X, [so(15.6, 28.6), so(13.2, 23)], z + .75); baranda(X, [so(13.6, 15.4), so(16.4, 12.6)], z - .02); }
  /* muro rojo de la calle 85 hacia el norte, con el carnaval y los grafitis */
  const roja = (a, b, f) => pon(so(...a), so(...b), HB, (d, w, h) => { pano(d, w, h, [w * .5]); d.f(0, 2, w, 3.1, '#a8332a'); d.f(0, -1, w, 3.1, '#a8332a'); d.n(0, 0, w, 5, 20, ['rgba(60,14,12,.1)', 'rgba(230,140,110,.08)'], .04, .2); f(d, w); }, .8);
  roja([23, 40], [18.9, 30], (d, w) => { MURAL.carnaval(d, 5.2, .75, w - 5.4, 2.9); d.graf(1, .9, 3.4, 2.2, 3); }); roja([32.9, 63.8], [23, 40], (d, w) => { d.f(3, 0, 1.3, 3, '#8a5a3a'); for (const x of [6.5, 11, 16.5, 21]) d.graf(x, .9, 3.2, 2.2, 4); d.scr(0, .8, w, 2.4, 9); }); roja([41.6, 84.2], [32.9, 63.8], (d, w) => { d.f(0, 1.9, w, 2, CREMA); d.gl(2, 5.6, w - 4, 1.4, { c0: '#5a6a74', c1: '#161b20', m: 1.4, fr: '#3a2422' }); d.graf(3, 1, 6, 2.6, 5); d.graf(12, 1, 5, 2.4, 4); }); LOBO.murales += 2;
  /* el entrante del portón rojo */
  const g0 = so(101.8, 14.8), g1 = so(106.2, 20.4), g2 = so(113.6, 20.3);
  pon(g0, g1, HB, (d, w, h) => pano(d, w, h, [w - .1], zp(104))); pon(g1, g2, HB, (d, w, h) => { pano(d, w, h, [w - .15], zp(110)); d = corre(d, -.55); d.f(0, -3, w, 8.05, VINO); d.g(.25, -1.2, w - .75, 6, '#a5302a', '#8e2722'); for (let k = 0; k <= 4; k++) d.f(.25 + k * (w - .75) / 4 - .03, -1.2, .06, 6, 'rgba(60,12,12,.6)'); for (const y of [.8, 2.8]) d.f(.25, y, w - .75, .05, 'rgba(60,12,12,.5)'); d.f(.6, -1.15, .95, 2.05, '#120e10'); d.f(w * .55, 2.2, .7, .1, '#e8dcc8'); d.poly([[w * .2, 6.3], [w * .5, 7.6], [w * .62, 6.25], [w * .45, 6.15]], '#e2ded2'); d.f(w * .47, 7.5, .22, .5, '#1c1a1a'); });
  { const F = FR(so(113.6, 20.3), so(110.7, 26.5)); caja(BP, F, 0, F.l, 0, .07, z - 1, zt - .3, cr); }
  /* columnas y vigas en relieve sobre el frente, y el aire acondicionado de la esquina */
  { const F = FR(so(S0, 15.1), so(101.8, 14.8)); COL.forEach((c, k) => caja(BP, F, clamp(c - .15, 0, F.l - .3), clamp(c + .15, .3, F.l), .05, .16, k === 6 ? z + 2.1 : k < 2 ? z + 3.72 : z - 1.6, zt, rg)); caja(BP, F, 0, F.l, .05, .15, z + 5.05, z + 5.32, rg); caja(BP, F, 0, F.l, .05, .15, z + HB - 1.55, z + HB - 1.25, rg); caja(BP, F, 0, F.l, -.1, .35, zt - .06, zt + .04, [.2, .09, .08]);
    const u = 12.2, g = [.5, .5, .48]; caja(BP, F, u, u + 1.5, .25, 1.35, z + 4.1, z + 5.3, [.55, .55, .52]); caja(BP, F, u - .1, u + 1.6, .1, 1.4, z + 4, z + 4.1, g); for (const a of [u, u + 1.45]) barra(BP, enF(F, a, .1, z + 3.2), enF(F, a, 1.35, z + 4), .035, g);
    /* barandas metálicas de la rampa de la entrada */ for (const [a, b] of [[49.5, 55.5]]) for (const o of [1.5, 3.4]) for (let q = a; q < b; q += 1.5) { const p0 = enF(F, q, o, zC(70) + .1), p1 = enF(F, Math.min(b, q + 1.5), o, zC(70) + .1); tubo(BP, p0[0], p0[1], p0[2], p0[2] + 1.05, .03, .03, g, 5); if (o > 2 && q > 51 && q < 54) continue; for (const h of [.45, .75, 1.03]) barra(BP, [p0[0], p0[1], p0[2] + h], [p1[0], p1[1], p1[2] + h], .02, g); } }
  /* baranda baja de troncos junto al sendero */
  for (const [a, b] of [[25, 45], [45, 66], [78, 91]]) { const L = []; for (let s = a; s <= b; s += 2.6) L.push(so(s, bn(s) + 2.25)); baranda(X, L); }
}
/* baranda de troncos: postes gruesos y un rollizo encima */
function baranda(X, L, z) { const c = [.16, .1, .07], q = p => { const [s] = inv(p[0], p[1]); return z !== undefined ? z : zC(s) + .1; }; L.forEach((p, k) => { tubo(X.BP, p[0], p[1], q(p) - .3, q(p) + .72, .085, .08, c, 7); if (k) { const a = L[k - 1]; for (const h of [.6, .3]) barra(X.BP, [a[0], a[1], q(a) + h], [p[0], p[1], q(p) + h], .06, c); } }); }

/* ───────── Rincón de La Villa ───────── */
const VG = '#a9b3c4', VB = '#e6e7e6';
function rincon(X) {
  const { BP, Q, O } = X, HR = 13.6;
  for (const q of [22, 25]) { const P = antihorario(MZ(q)), n = P.length, c = P.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]), z = Math.max(sueloEst(c[0], c[1]), zC(130)) + .15; prisma(BP, O.buf(O.T.losa), P, z - 2.5, z + HR - .3, rgb('#aab0ba'), true);
    for (let k = 0; k < n; k++) { const F = FR(P[k], P[(k + 1) % n]); if (F.l < 1.6) continue; const [a, b] = fuera(F, .05), tipo = F.l > 5 ? 2 : k % 3 === 0 ? 1 : 0, sem = k; Q.push({ p0: a, p1: b, z0: z, z1: z + HR + (tipo === 1 ? .5 : 0), below: 1, w: F.l, h: HR + (tipo === 1 ? .5 : 0), k: .56, paint: (d, w, h) => torre(d, w, h, tipo, sem) }); } }
  /* cerramiento: muro claro con pilares y reja negra */
  const zr = s => zC(s) + .13, gr = rgb('#c4c9d2'), tramo = (s0, s1, o) => { for (let s = s0; s < s1 - .1; s += 3) { const e = Math.min(s1, s + 3); reja(X, so(s, o), so(e, o), zr(s), 2.5, '#1b1b1e', '#c4c9d2', 0, .95); const F = FR(so(s, o), so(e, o)); caja(BP, F, -.17, .17, -.17, .17, zr(s) - .3, zr(s) + 1.75, gr); } };
  tramo(114, 127.5, 13.1); tramo(135.6, 146.6, 13.1); { const F = FR(so(113.7, 20.2), so(113.7, 13.1)); caja(BP, F, 0, F.l, -.1, .1, zr(113) - .4, zr(113) + 2.5, rgb(VINO)); }
  { const F = FR(so(127.6, 14.3), so(135.5, 14.3)); caja(BP, F, 0, F.l, -.12, .12, zr(131) - .3, zr(131) + 1.45, rgb('#a5533a')); Q.push({ p0: fuera(F, .15)[0], p1: fuera(F, .15)[1], z0: zr(131), z1: zr(131) + 2.3, below: .2, w: F.l, h: 2.3, paint: (d, w, h) => { d.f(0, -.2, w, 1.65, '#a5533a'); for (let y = 0; y < 1.45; y += .085) d.f(0, y, w, .018, 'rgba(236,216,196,.4)'); d.n(0, 0, w, 1.4, 9, ['rgba(70,26,14,.2)', 'rgba(255,180,140,.14)'], .2, .24); d.f(0, 1.45, w, .85, '#26262a'); d.t('RINCÓN DE', w / 2, 2.06, .3, '#d9b45a', { wt: '900', lit: '#8a7038' }); d.t('LA VILLA', w / 2, 1.68, .3, '#d9b45a', { wt: '900', lit: '#8a7038' }); } }); for (let k = 0; k < 3; k++) caja(BP, F, .3, 5, .15, .5 + (2 - k) * .33, zr(131) - .2, zr(131) + .15 * (k + 1), [.5, .49, .46]); }
  /* portería de teja */
  { const P = antihorario(MZ(64)), z = zr(142); prisma(BP, O.buf(O.T.teja), P, z - .6, z + 2.7, rgb('#b8623f'), false); const c = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]), V = P.map(p => [c[0] + (p[0] - c[0]) * 1.42, c[1] + (p[1] - c[1]) * 1.42]), B = O.buf(O.T.fib); for (let k = 0; k < V.length; k++) { const a = V[k], b = V[(k + 1) % V.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 3; B.tri([a[0], a[1], z + 2.55], [b[0], b[1], z + 2.55], [c[0], c[1], z + 4], [0, 1.4, l, 1.4, l / 2, 0]); BP.quad([a[0], a[1], z + 2.38], [b[0], b[1], z + 2.38], [b[0], b[1], z + 2.55], [a[0], a[1], z + 2.55], null, rgb('#a5442c')); } for (let k = 0; k < P.length; k++) { const F = FR(P[k], P[(k + 1) % P.length]); if (F.l > 2) caja(BP, F, F.l * .25, F.l * .75, .02, .06, z + 1, z + 2.1, [.05, .07, .09]); } }
  /* portón negro, su aviso amarillo y el muro blanco */
  reja(X, so(146.6, 13.2), so(150.2, 13.5), zr(148), 2.6, '#1b1b1e'); reja(X, so(150.2, 13.5), so(153.8, 13.8), zr(152), 2.6, '#1b1b1e'); { const F = FR(so(146.6, 13.2), so(153.8, 13.8)); caja(BP, F, 3.7, 4.4, .06, .09, zr(150) + 1.2, zr(150) + 2, rgb('#e2c53a')); const W2 = FR(so(154, 20), so(154, 13)); caja(BP, W2, 0, W2.l, -.1, .1, zr(154) - .4, zr(154) + 1.9, [.85, .85, .83]); }
}
/* un paño de Rincón de La Villa. t 0: columna de ventanas gris azulada; 1: igual, con remate en arco; 2: muro ciego o con dos columnas */
function torre(d, w, h, t, sem) {
  const base = t === 2 ? VB : sem & 1 ? VB : VG; d.f(0, -1, w, h + 1, base); d.n(0, 0, w, h, 14, ['rgba(70,74,84,.07)', 'rgba(255,255,255,.08)'], .05, .3); for (let k = 0; k < w * 3; k++) { const x = d.R() * w, l = 1 + d.R() * 5; d.g(x, h - l, .08 + d.R() * .3, l, 'rgba(44,46,50,.3)', 'rgba(44,46,50,0)'); }
  const cols = w > 9 ? [w * .14, w * .38, w * .62, w * .86] : w > 5 ? [w * .28, w * .72] : [w / 2], a = Math.min(1.5, w * .62);
  for (const cx of cols) { if (t === 1) { d.f(cx - a / 2 - .22, 0, a + .44, h - .9, '#8f9cb4'); d.el(cx, h - .95, a / 2 + .22, .62, '#8f9cb4'); d.el(cx, h - 1, a / 2 + .02, .42, '#c2c9d6'); } for (let f = 0; f < 5; f++) { const y = .95 + f * 2.65; d.f(cx - a / 2 - .05, y - .14, a + .1, .12, '#c9ccd2'); d.gl(cx - a / 2, y, a, 1.25, { c0: '#5f6d78', c1: '#1d242b', m: a / 2, tr: f % 2 ? null : [.85], fr: '#e4e4e0', lit: d.R() < .4 ? 'rgba(255,214,150,.55)' : null }); if (d.R() < .55) d.f(cx - a / 2 + .05, y + .06, a * (.35 + d.R() * .5), 1.12, ['rgba(236,232,222,.6)', 'rgba(222,196,140,.5)', 'rgba(190,200,214,.5)'][(d.R() * 3) | 0]); } }
  d.f(0, h - .12, w, .12, '#5a5f68');
}

/* ───────── al oriente de la calle 84, por el norte ───────── */
function oriente(X) {
  const { BP, BR, Q, O } = X, zr = s => zC(s) + .12, ver = '#2fa88c';
  /* lote cerrado con malla verde y, detrás, muro de ladrillo */
  for (let s = 154; s < 171; s += 2.8) { const e = Math.min(171.4, s + 2.8), F = FR(so(s, 14), so(e, 14.4)), p = (u, o, z) => enF(F, u, o, z), z = zr(s); const m = (k) => .08 * Math.sin(k * 2.1 + s); BP.quad(p(0, 0, z + .1), p(F.l, 0, z + .05), p(F.l, m(1), z + 1.85), p(0, m(2), z + 1.95), null, rgb(ver).map(v => v * (.85 + .15 * hash2(s, 3)))); tubo(BP, F.a[0], F.a[1], z - .3, z + 2.35, .04, .04, [.5, .5, .5], 5); }
  { const F = FR(so(156.5, 40), so(170, 16)), z = zr(165); caja(BP, F, 0, F.l, -.1, .1, z - .5, z + 3, rgb('#c07a50')); Q.push({ p0: fuera(F, .14)[0], p1: fuera(F, .14)[1], z0: z, z1: z + 3, below: .4, w: F.l, h: 3, k: .5, paint: (d, w, h) => { d.f(0, -.4, w, h + .4, '#c47c52'); d.n(0, 0, w, h, 8, ['rgba(120,50,26,.22)', 'rgba(255,200,160,.2)'], .3, .36); for (let y = 0; y < h; y += .2) d.f(0, y, w, .025, 'rgba(210,196,176,.6)'); for (let x = 0; x < w; x += 3.2) d.f(x, 0, .25, h, '#a8a49a'); d.f(0, h - .22, w, .22, '#a8a49a'); } }); }
  /* el edificio gris de tres pisos en la esquina y las casas blancas de la manzana */
  const gris = antihorario([so(172.2, 14.8), so(183.1, 14.3), so(185.4, 15.5), so(181.8, 23), so(168.6, 23)]), z = zr(178); prisma(BP, O.buf(O.T.fib), gris, z - 2, z + 8.8, rgb('#a9a9a4'), true);
  const FG = { n: 3, w: '#d9dad8', w2: '#b2b2ac', g: 'Pav', u: 'v.vv', rj: null, pc: '#e8e6de', vf: '#e6e3da' };
  for (let k = 0; k < gris.length; k++) { const F = FR(gris[k], gris[(k + 1) % gris.length]); if (F.l < 3) continue; const [a, b] = fuera(F, .06), fr = Math.abs(F.ny + TX) < .15; Q.push({ p0: a, p1: b, z0: z, z1: z + 8.9, below: 1, w: F.l, h: 8.9, k: .8, paint: casa(fr ? FG : { ...FG, g: '.v..', u: 'v..v' }) }); }
  const sp = q => ({ n: 2, w: '#f2f1ec', g: ['.v.', 'vPv', 'vp'][q % 3], u: ['V.V', 'VV', 'vVv'][q % 3], rj: '#e8e6de', dc: '#d8d4c8', pc: '#d8d4c8' });
  for (const [q, corte] of [[23, 23], [24, 0], [90, 0]]) { let P = antihorario(MZ(q)); if (corte) P = P.filter(p => inv(p[0], p[1])[1] > corte - 1); const n = P.length, c = P.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]), z2 = Math.max(sueloEst(c[0], c[1]) + .1, zr(180)); prisma(BP, O.buf(O.T.fib), P, z2 - 3, z2 + 5.9, rgb('#e8e7e2'), true); for (let k = 0; k < n; k++) { const F = FR(P[k], P[(k + 1) % n]); if (F.l < 2.6) continue; const [a, b] = fuera(F, .06); Q.push({ p0: a, p1: b, z0: z2, z1: z2 + 6, below: 1.4, w: F.l, h: 6, k: .5, paint: casa(sp(k)) }); } }
}

/* ───────── postes, cables, faroles, señales, carros y motos ───────── */
function mobiliario(X) {
  const { root, O, BP, BC } = X, con = [.55, .54, .5], mad = [.24, .17, .12], P = (s, o, dz) => { const p = so(s, o); return [p[0], p[1], zC(s) + (dz || 0)]; }, NG = [.06, .06, .07];
  const cable = (a, b, fl, r) => { let q0 = null; for (let k = 0; k <= 7; k++) { const t = k / 7, q = [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t) - fl * 4 * t * (1 - t)]; if (q0) barra(BC, q0, q, r, NG); q0 = q; } };
  const farol = (s, o, dir, h) => { const p = P(s, o), F = FR(so(s, o), so(s + dir, o)); /* brazo hacia la calle */ const N = { a: [p[0], p[1]], tx: TX, ty: TY, nx: -TY * dir, ny: TX * dir }; void F; barra(BP, enF(N, 0, .05, p[2] + h - .5), enF(N, 0, 1.3, p[2] + h), .035, [.4, .42, .44]); caja(BP, N, -.12, .12, 1.2, 1.85, p[2] + h - .02, p[2] + h + .1, [.3, .32, .33]); X.luz.push([N, p[2] + h - .05]); };
  /* sur: postes de concreto con media docena larga de cables bajos */
  const SUR = [6.4, 39.5, 71, 99.5, 128, 150.5, 182, 214, 246]; let ant = null;
  SUR.forEach((s, k) => { const o = bs(s) - .35, p = P(s, o), m = k === 0 || s === 150.5 ? mad : con; tubo(BP, p[0], p[1], p[2] - .4, p[2] + 9, .16, .11, m, 8); const N = { a: [p[0], p[1]], tx: TX, ty: TY, nx: -TY, ny: TX }; caja(BP, N, -.05, .05, -.35, .35, p[2] + 7.7, p[2] + 7.8, [.3, .3, .3]); disco(BP, N, .1, .16, .2, p[2] + 6.4, .3, NG, 12); disco(BP, N, -.14, .16, .2, p[2] + 6.7, .26, NG, 12); if (k % 3 === 1) tubo(BP, p[0] + N.nx * .42, p[1] + N.ny * .42, p[2] + 6.9, p[2] + 7.8, .24, .24, [.5, .52, .54], 8); farol(s, o, 1, 7.1);
    const T = [[-.3, 7.8, .5, .018], [0, 7.82, .55, .018], [.3, 7.8, .5, .018], [.12, 6.9, .6, .03], [.1, 6.7, .75, .024], [.16, 6.55, .6, .036], [.08, 6.4, .85, .022], [.14, 6.25, .7, .03], [.1, 6.1, .95, .02], [.05, 5.95, .8, .024]]; if (ant) for (const [oo, h, fl, r] of T) cable([ant[0] + N.nx * oo, ant[1] + N.ny * oo, ant[2] + h], [p[0] + N.nx * oo, p[1] + N.ny * oo, p[2] + h], fl, r);
    if (s < 215) for (const d of [-9, -3.5, 4, 10]) { const a = [p[0] + N.nx * .1, p[1] + N.ny * .1, p[2] + 6.3], e = so(clamp(s + d, 5, 219), .5); if (s + d > 142 && s + d < 148) continue; cable(a, [e[0], e[1], zC(s + d) + 5.3], .35, .014); } ant = p; });
  /* norte: la línea de media tensión, en crucetas */
  ant = null; for (const s of [25.4, 61.5, 91, 124.5, 157, 200, 240]) { const o = bn(s) + .45, p = P(s, o); tubo(BP, p[0], p[1], p[2] - .4, p[2] + 10.6, .17, .1, con, 8); const N = { a: [p[0], p[1]], tx: TX, ty: TY, nx: -TY, ny: TX }; caja(BP, N, -.05, .05, -.95, .95, p[2] + 9.9, p[2] + 10.02, [.32, .3, .27]); for (const a of [-.88, 0, .88]) { const q = enF(N, 0, a, p[2]); tubo(BP, q[0], q[1], p[2] + 10.02, p[2] + 10.25, .05, .04, [.42, .24, .18], 6); } if (s === 61.5 || s === 157) farol(s, o, -1, 7.6);
    if (ant) for (const a of [-.88, 0, .88]) cable([ant[0] + N.nx * a, ant[1] + N.ny * a, ant[2] + 10.25], [p[0] + N.nx * a, p[1] + N.ny * a, p[2] + 10.25], .6, .013); ant = p; }
  { const a = P(39.5, bs(39.5) - .35, 7.7), b = P(25.4, bn(25.4) + .45, 9.4); for (const d of [0, .2]) cable([a[0], a[1], a[2] + d], [b[0], b[1], b[2] + d], .4, .014); }
  /* luz de noche: la lámpara y su charco sobre la calzada */
  { const BL2 = O.buf(O.M.luz, false, 0), BZ = new Buf(); for (const [N, z] of X.luz) { caja(BL2, N, -.09, .09, 1.3, 1.78, z, z + .04, [1, 1, 1]); const c = enF(N, 0, 1.8, 0), [s, o] = inv(c[0], c[1]), V = [[-7.5, -5], [7.5, -5], [7.5, 5], [-7.5, 5]].map(([a, b]) => { const p = so(s + a, o + b); return [p[0], p[1], zC(s + a) + .24]; }); BZ.quad(V[0], V[1], V[2], V[3], [0, 0, 1, 0, 1, 1, 0, 1]); }
    const t = tex(128, 128, (c, w) => { const g = c.createRadialGradient(64, 64, 2, 64, 64, 63); g.addColorStop(0, '#ffe2b4'); g.addColorStop(.4, '#7c6446'); g.addColorStop(1, '#000000'); c.fillStyle = '#000'; c.fillRect(0, 0, w, w); c.fillStyle = g; c.fillRect(0, 0, w, w); }), m = new THREE.MeshLambertMaterial({ color: 0, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -10 }); m.userData.night = .36; TRK.nightMats = (TRK.nightMats || []).concat([m]); const q = BZ.mesh(m, false, 5); q.receiveShadow = false; q.name = 'luz-lobo'; q.userData.lejos = 900; root.add(q); }
  /* señales de tránsito de la esquina y la flecha a Expofuturo */
  const senal = (s, o, h, f) => { const p = P(s, o, .14); tubo(BP, p[0], p[1], p[2] - .2, p[2] + h, .035, .035, [.75, .75, .75], 6); f({ a: [p[0], p[1]], tx: TY, ty: -TX, nx: -TX, ny: -TY }, p[2]); }, bl = [.85, .85, .83], gr = [.55, .55, .55];
  senal(17.2, 11.6, 3, (F, z) => { const p = (u, v) => enF(F, u, .05, z + 2.9 + v), q = (u, v) => enF(F, u, -.02, z + 2.9 + v); BP.quad(p(0, -.52), p(.52, 0), p(0, .52), p(-.52, 0), null, gr); BP.quad(q(0, -.52), q(.52, 0), q(0, .52), q(-.52, 0), null, bl); caja(BP, F, -.25, .25, -.02, .03, z + 1.8, z + 2.3, bl); });
  senal(19.4, 11.7, 2.5, (F, z) => { for (const [o, c] of [[.05, rgb('#b5231c')], [-.03, bl]]) disco(BP, F, 0, o - .02, o, z + 2.3, .38, c, 8); X.Q.push({ p0: enF(F, -.27, .07, 0).slice(0, 2), p1: enF(F, .27, .07, 0).slice(0, 2), z0: z + 2.2, z1: z + 2.42, below: 0, w: .54, h: .22, k: 2, paint: (d, w, h) => { d.f(0, 0, w, h, '#b5231c'); d.t('PARE', w / 2, h / 2, .15, '#ffffff', { wt: '900' }); } }); });
  { const p = P(31.5, 11.9, .14); tubo(BP, p[0], p[1], p[2] - .2, p[2] + 2.5, .035, .035, bl, 6); const F = { a: [p[0], p[1]], tx: TX, ty: TY, nx: TY, ny: -TX }; caja(BP, F, -.75, .75, -.02, .02, p[2] + 2.1, p[2] + 2.5, [.4, .42, .42]); X.Q.push({ p0: enF(F, -.75, .06, 0).slice(0, 2), p1: enF(F, .75, .06, 0).slice(0, 2), z0: p[2] + 2.1, z1: p[2] + 2.5, below: 0, w: 1.5, h: .4, k: 1.6, paint: (d, w, h) => { d.f(0, 0, w, h, '#9a9c98'); d.f(.03, .03, w - .06, h - .06, '#b4b6b2'); d.t('EXPOFUTURO →', w / 2, h / 2, .17, '#22242a', { mw: 1.35, wt: '900' }); } }); }
  /* carros y motos, donde se ven en las fotos */
  for (const [s, o, dx, dy] of [[52.6, 2.9, .5, -1], [96, 12.6, 1, .06], [109.6, 16.6, -.25, 1], [138, 9, -1, 0], [177, 11.4, 1, .35], [122, 5, 1, 0], [209, 4, 1, 0]]) { const p = so(s, o); poner(p, [TX * dx - TY * dy, TY * dx + TX * dy], zC(s) + (o > bs(s) && o < bn(s) ? .03 : .17)); }
  for (const [s, o, a, c] of [[104, 18.6, 1.5, '#1d1d21'], [105.6, 19, 1.6, '#c8302a'], [107, 19, 1.55, '#1d1d21'], [92.8, 13.6, .3, '#1d1d21'], [94.4, 13.3, .3, '#2a3a5a'], [112.4, 15.6, 2.2, '#d8d8d4'], [111, 1.5, 1.4, '#c8302a'], [109, 1.4, 1.7, '#1d1d21'], [75.2, 3, .2, '#1d1d21'], [73.4, 3.1, .2, '#2a4a8a'], [38.6, 1.5, .5, '#c8302a'], [157.5, 12.3, 1.2, '#1d1d21'], [159.4, 12.4, 1.1, '#1d1d21'], [161.2, 12.6, 1.3, '#2a2a30'], [99.4, 1.7, .4, '#e8e8e4']]) { const p = P(s, o, .17), t = [TX * Math.cos(a) - TY * Math.sin(a), TY * Math.cos(a) + TX * Math.sin(a)]; moto(BP, { a: [p[0], p[1]], tx: t[0], ty: t[1], nx: -t[1], ny: t[0] }, p[2], c); }
}
/* desde la calle 85, con La Previa a la izquierda y la calle abriéndose al fondo */
export const vistaLobo = { n: 'Pereira · Calle del Lobo', x: so(24, 12)[0], y: so(24, 12)[1], h: 3.4, d: 27, el: 3, az: -124 };
