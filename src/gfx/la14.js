/* Centro Comercial La 14 de Pereira (calle 17 con avenida Sur, frente al Terminal de Transportes). El supermercado de La 14 reabrió
   en febrero de 2022 como La Montaña; Google Maps lo marca cerrado temporalmente. El conjunto conserva el nombre y el aviso de La 14.
   · Planta y cotas de cubierta de la cartografía 1:1.000 del IGAC (la14data.js, de tools/la14.py). La foto aérea de Esri está tomada
     al sesgo: las cubiertas salen corridas 0,28 m al oriente y 0,32 al norte por cada metro de alto, y aquí van ya devueltas a su sitio.
   · El almacén: tres naves de lámina parda que suben de occidente a oriente, con el muro de occidente crema a 11 m sobre la calle de
     servicio y el frente sur crema con paños rojos; delante, la galería de locales con su andén de columnas y la marquesina blanca.
   · El bloque de nororiente: la torre roja de tres pisos con el cilindro de vidrio en la esquina, su ala crema de ventana corrida, el
     volumen blanco sobre columnas, las bodegas y muelles del norte y la torre del aviso «LA 14».
   · El pabellón rojo del sur, el taller de llantas del suroriente, el parque infantil del norte, porterías, toldos y mástiles de luz.
   · El lote: una terraza que baja 9 m de sur a norte, con la malla de cotas del IGAC; reja de barrotes entre pilares de concreto, el
     pretil de la calle de servicio y el guadual del talud de occidente. El puente peatonal amarillo de la calle 17, hasta su rellano
     oriental: la rampa que baja al Terminal es de terminal.js.
   Vistas de calle: Street View de marzo de 2026 y abril de 2024, y de septiembre de 2017 dentro del parqueadero
   (la puerta de la torre roja tenía entonces el aviso de un gimnasio; por viejo no se pone).
   Estimado: las ventanas de los costados sin foto, el fondo de los locales, el sitio exacto de árboles y carros y el alto de los mástiles. */
import * as THREE from 'three';
import { lerp, clamp, smooth } from '../util.js';
import { W } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { beam, box, cyl, drape } from './victoria.js';
import { Obra, Mascara, dentro, dlinea, areaP, bbox, caja, rnd, suelo } from './bloques.js';
import { kit } from './plazasol.js';
import { Lienzo, PALO, auto } from './coomnes.js';
import { arbol } from './arboles.js';
import { LA14 as D } from './la14data.js';

export const L14 = { ready: false, group: null, tri: 0, mallas: 0, arboles: 0, guaduas: 0, carros: 0, ocultos: 0 };

/* ───────── ejes del edificio: u al oriente, v al norte, desde la esquina suroccidental ───────── */
const C = .9945, N = -.1045, OX = 2768, OY = 2190, DU = [C, N], DV = [-N, C];
const P = (u, v) => [OX + u * C - v * N, OY + u * N + v * C], uv = (x, y) => [(x - OX) * C + (y - OY) * N, -(x - OX) * N + (y - OY) * C];
const R4 = (u0, v0, u1, v1) => [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], PL = Q => Q.map(q => P(q[0], q[1]));
const ccw = Q => (areaP(Q) > 0 ? Q : Q.slice().reverse()), dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), p3 = (p, z) => [p[0], p[1], z], mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const uni = (a, b) => { const l = dist(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, Z = z => 1400 + z, xyz = Q => Q.map(q => [q[0], q[1]]);

/* ───────── el suelo del lote ───────── */
const LOTE = ccw(D.lote), REJA_E = xyz(D.rejaE).filter(p => p[1] < 2372), REJA_S = xyz(D.rejaS), ORIENTE = [[2937.5, 2202.4]].concat(REJA_E), SURESTE = [[2918.5, 2175.5], [2928, 2180], [2932.9, 2184], [2936.9, 2191.5], [2937.5, 2202.4]], SUR = REJA_S.filter(p => p[0] > 2850);
const BB = bbox(LOTE, 14), SU = D.suelo;
const malla = (x, y) => { const fx = clamp((x - SU.x0) / SU.paso, 0, SU.nx - 1.001), fy = clamp((y - SU.y0) / SU.paso, 0, SU.ny - 1.001), i = fx | 0, j = fy | 0, a = fx - i, b = fy - j, k = j * SU.nx + i, H = SU.z; return Z(lerp(lerp(H[k], H[k + 1], a), lerp(H[k + SU.nx], H[k + SU.nx + 1], a), b)); };
/* por el norte y el occidente el lote es una terraza que cae en talud hacia la avenida; junto a la calle 17 y al sur se funde con el relieve */
const peso = (x, y) => { const en = dentro(x, y, LOTE), dl = dlinea(x, y, LOTE, true), w = en ? 1 : 1 - smooth(0, 9, dl); if (w <= 0) return 0; const dE = Math.min(dlinea(x, y, ORIENTE, false), dlinea(x, y, SURESTE, false), dlinea(x, y, SUR, false)); return w * (en ? smooth(0, 11, dE) : smooth(5, 16, dE)); };
const alto = (x, y, z) => { const w = peso(x, y); return w > 0 ? lerp(z, malla(x, y), w) : z; };
export function padLa14() {
  const pad = { x0: BB[0], y0: BB[1], x1: BB[2], y1: BB[3], calles: true, top: alto, cut: (x, y, z) => { const t = alto(x, y, z); return dentro(x, y, LOTE) ? t - .55 * smooth(0, 5, dlinea(x, y, LOTE, true)) : t; } };
  (W.pads = W.pads || []).push(pad); L14.pad = pad;
}

/* prados del parqueadero, leídos de la foto aérea */
const PRADO_O = PL([[85, 2], [103, 2], [107, 12], [108.5, 40], [108, 64], [102, 74], [92, 77.5], [85.5, 74], [85, 62.5], [96, 62.5], [96, 47.5], [85, 47.5]]), PRADO_E = PL([[116, 17], [130, 15], [139, 24], [142, 38], [137, 54], [127, 66], [118, 66], [113.5, 54], [113, 32]]);
const PRADOS = [PRADO_O, PRADO_E, PL([[113, 84], [124, 77], [137, 80], [140, 88], [132, 96], [119, 99], [113, 97]]), PL([[127, 104], [133, 105], [135, 114], [133, 123], [127, 124]]), PL([[142, 108], [152, 107], [155, 122], [151, 141], [142, 140], [139, 126]]), PL([[158, 78], [164, 76], [170, 100], [174, 150], [167, 152], [162, 120]]), PL([[136, 158], [152, 160], [166, 158], [170, 200], [160, 206], [150, 204], [146, 170], [137, 168]]), PL([[139, 14], [150, 12], [160, 24], [156, 34], [146, 32]])];
/* el guadual del talud de occidente y la calle de la reja del sur */
const GUADUAL = PL([[-10, 62], [-13, 30], [-10, 5], [0, -13], [20, -27], [40, -35], [70, -42], [74, -49], [50, -49], [22, -43], [2, -36], [-10, -22], [-19, 0], [-20.5, 30], [-17, 60]]);

/* ───────── antes de levantar la ciudad ───────── */
export function prepLa14() {
  if (!L14.pad || !W.cellPT || !W.bHide) return;
  for (let b = 0; b < W.nb; b++) if (!W.bHide[b] && dentro(W.bCx[b], W.bCy[b], LOTE)) { W.bHide[b] = 1; L14.ocultos++; }
  { const prev = W.sinZona; W.sinZona = (x, y) => (prev && prev(x, y)) || dentro(x, y, LOTE); }
  const m = new Mascara(BB[0] + 6, BB[1] - 2, BB[2] - 6, BB[3] - 6, 2); m.poli(LOTE, 1); m.poli(GUADUAL, 2); m.poli(CALLE_S, 1); m.poli([[2897, 2160], [2905, 2138], [2918, 2158], [2931, 2176], [2952, 2171], [2952, 2178], [2927, 2183]], 1); m.aplica(); L14.mask = m;
  siembra(); L14.listo = true;
}
/* la calle de la reja del sur: del taller al portón amarillo de occidente */
const REJA_SO = REJA_S.filter(p => p[0] < 2853), CALLE_S = (() => { const A = REJA_SO, B = A.map((p, k) => { const a = A[Math.max(0, k - 1)], b = A[Math.min(A.length - 1, k + 1)], d = uni(a, b); return [p[0] + d[1] * 6.2, p[1] - d[0] * 6.2]; }), up = B[2][1] > A[2][1] ? B : A.map((p, k) => { const a = A[Math.max(0, k - 1)], b = A[Math.min(A.length - 1, k + 1)], d = uni(a, b); return [p[0] - d[1] * 6.2, p[1] + d[0] * 6.2]; }); return ccw(A.concat(up.slice().reverse())); })();
function siembra() {
  const R = rnd(1714), pon = (u, v, h, e, o) => { const p = P(u, v); arbol(p[0], p[1], h, e, o); L14.arboles++; };
  /* el parque de sombra del centro: samanes y mangos grandes, palmas y pinos altos */
  for (const [u, v, h, e] of [[90, 70, 11, 'mango'], [98, 69, 13, 'plumosa'], [104, 66, 11, 'saman'], [92, 41, 12, 'mango'], [101, 52, 13, 'saman'], [90, 29, 11, 'mango'], [102, 36, 12, 'mango'], [97, 20, 12, 'saman'], [89, 11, 9, 'plumosa'], [103, 9, 10, 'mango'], [95, 5, 8, 'plumosa'], [106, 60, 12, 'mango'], [106, 27, 11, 'saman'], [95, 74, 8, 'ficus'], [88, 20, 9, 'mango'], [88, 36, 8, 'real'], [106, 17, 9, 'mango'], [119, 45, 10, 'mango'], [135, 42, 11, 'saman'], [130, 57, 10, 'mango'], [121, 64, 11, 'ficus'], [126, 27, 11, 'real'],
    [119, 56, 13, 'saman'], [129, 46, 14, 'saman'], [122, 34, 12, 'mango'], [133, 33, 12, 'mango'], [127, 21, 12, 'saman'], [118, 24, 9, 'plumosa'],
    [128, 88, 10, 'mango'], [135, 86, 8, 'guayacan'], [146, 114, 10, 'mango'], [145, 133, 11, 'mango'], [149, 122, 7, 'almendro'], [163, 86, 11, 'saman'], [168, 104, 8, 'almendro'], [168, 128, 10, 'mango'], [171, 142, 9, 'ficus'],
    [149, 156, 9, 'mango'], [160, 170, 10, 'mango'], [165, 186, 12, 'saman'], [163, 199, 11, 'mango'], [153, 203, 9, 'mango'], [172, 176, 11, 'mango'], [148, 27, 11, 'saman'], [156, 26, 9, 'mango'], [137, -12, 8, 'guayacan'], [130, -30, 8, 'mango'], [138, -22, 7, 'almendro']]) pon(u, v, h, e);
  /* yucas y palmitas de la reja de la calle 17 */
  for (let v = 128, k = 0; v < 176; v += 6.5, k++) pon(173 + (v - 128) * .06, v, 3.2 + R() * 1.3, 'plumosa');
  /* la hilera de la reja del norte y del pretil */
  for (const [u, v, h] of [[53, 164, 11], [66, 174, 9], [77, 181, 10], [87, 187, 10], [112, 199, 9], [128, 207, 9], [33, 159, 8], [20, 147, 7], [5, 131, 6]]) pon(u, v, h, R() < .6 ? 'mango' : 'ficus');
  /* el guadual: matas cada 3,4 m */
  const b = bbox(GUADUAL, 0); for (let y = b[1]; y < b[3]; y += 3.4) for (let x = b[0]; x < b[2]; x += 3.4) { const px = x + (R() - .5) * 2.4, py = y + (R() - .5) * 2.4; if (dentro(px, py, GUADUAL) && !dentro(px, py, CALLE_S)) { arbol(px, py, 9 + R() * 5, 'guadua'); L14.guaduas++; } }
}

/* ───────── texturas y calcas ───────── */
const CRE = '#e3d9c0', ROJ = '#81453d', LZ = ['#ffe2b4', '#e6ecff', '#ffd9a0'], rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const mancha = (c, w, h, R, n, cols, a) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect(R() * w, R() * h, 1 + R() * a, 1 + R() * a); } };
/* pañete: una vuelta, 6 m; paneles verticales cada 1,5 m y escurridos de lluvia */
const panete = (col, junta, sem) => rep(tex(384, 384, (c, w, h) => { const R = rnd(sem); c.fillStyle = col; c.fillRect(0, 0, w, h); mancha(c, w, h, R, 2600, ['rgba(60,50,40,.05)', 'rgba(255,250,240,.06)'], 5); for (let k = 0; k < 46; k++) { c.fillStyle = 'rgba(70,58,44,' + (.02 + R() * .045) + ')'; c.fillRect(R() * w, 0, 2 + R() * 7, h); } if (junta) for (let x = 0; x < w; x += w / 4) { c.fillStyle = junta; c.fillRect(x, 0, 1.5, h); } }));
const lamina = (col, onda, sem, cols) => rep(tex(256, 256, (c, w, h) => { const R = rnd(sem); c.fillStyle = col; c.fillRect(0, 0, w, h); for (let k = 0; k < 90; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect(R() * w, R() * h, 14 + R() * 60, 20 + R() * 90); } for (let y = 0; y < h; y += onda) { c.fillStyle = 'rgba(20,12,8,.24)'; c.fillRect(0, y, w, onda * .3); c.fillStyle = 'rgba(255,240,225,.09)'; c.fillRect(0, y + onda * .5, w, onda * .25); } c.fillStyle = 'rgba(20,12,8,.22)'; c.fillRect(0, 0, 3, h); }));
function calcas() {
  const A = new Lienzo(2048, 2048), R = rnd(7117), Q = 90;
  const vid = (T, x, y, a, b, luz) => { T.grad(x, y, a, b, '#20282d', '#5b6b72'); if (luz) T.luz(x, y, a, b, luz); };
  /* ventana corrida: módulo de 6 m, cinco hojas */
  [LZ[1], 0, LZ[0]].forEach((l, k) => A.add('cor' + k, 6, 1.4, Q, T => { T.r(0, 0, 6, 1.4, '#c9c5ba'); for (let i = 0; i < 5; i++) vid(T, .08 + i * 1.18, .1, 1.1, 1.2, R() < .75 ? l : 0); }));
  /* ventanas de la torre roja: pares oscuros */
  [0, 1].forEach(k => A.add('tor' + k, 4.4, 1.7, Q, T => { T.r(0, 0, 4.4, 1.7, k ? '#70403a' : '#74443c'); for (let i = 0; i < 3; i++) vid(T, .1 + i * 1.42, .12, 1.34, 1.46, i !== 1 ? LZ[k] : 0); }));
  /* cilindro de vidrio ahumado: un paño por piso */
  A.add('cil', 1.3, 2.3, Q, T => { vid(T, 0, 0, 1.3, 2.3, '#8a7a58'); T.rr(0, 0, .05, 2.3, '#4a4a48'); T.rr(0, 0, 1.3, .09, '#4a4a48'); });
  /* frentes de local de la galería: módulo de 7 m, con vitrina y franja de aviso sin nombre */
  [['#b5322c', LZ[0]], ['#e8e4d8', LZ[1]], ['#b5322c', LZ[2]], ['#2f5f8f', LZ[1]], ['#d9b23a', LZ[0]]].forEach(([f, l], k) => A.add('loc' + k, 7, 3.1, Q, T => { T.r(0, 0, 7, 3.1, '#cfc8b8'); T.r(.2, 2.45, 6.6, .55, f); if (k !== 1) T.luz(.2, 2.45, 6.6, .55, f); vid(T, .25, .25, 2.9, 2.1, l); vid(T, 3.85, .25, 2.9, 2.1, l); T.grad(3.2, 0, .6, 2.35, '#15191c', '#39434a'); T.luz(3.2, 0, .6, 2.35, l); for (let i = 0; i < 9; i++) T.rr(.35 + (i % 5) * .58 + (i > 4 ? 3.6 : 0), .3, .4, .4 + R() * .9, ['#8d4b3a', '#d6cfbd', '#4c6b57', '#c79a45'][(R() * 4) | 0]); for (const x of [.25, 1.7, 3.1, 3.85, 5.3, 6.7]) T.rr(x, .2, .05, 2.2, '#8e9294'); }));
  A.add('ent', 4, 3.2, 80, T => { T.r(0, 0, 4, 3.2, '#8a7f66'); vid(T, .08, .08, 1.6, 3.04, LZ[0]); vid(T, 1.8, 2.35, 2.1, .77, LZ[0]); vid(T, 1.84, .1, .96, 2.1, LZ[0]); vid(T, 2.92, .1, .96, 2.1, LZ[0]); T.rr(2.7, .9, .05, .5, '#ddd'); T.rr(2.96, .9, .05, .5, '#ddd'); });
  A.add('por', 4, 3.6, 70, T => { T.r(0, 0, 4, 3.6, '#8d9296'); for (let y = 0; y < 3.6; y += .22) T.r(0, y, 4, .04, 'rgba(0,0,0,.25)'); T.r(0, 0, 4, .3, '#d8b52c'); });
  A.add('pta', 1.1, 2.2, 70, T => { T.r(0, 0, 1.1, 2.2, '#e9e7e0'); T.r(.08, .06, .94, 2.06, '#f4f2ec'); T.r(.88, 1, .06, .12, '#777'); });
  A.add('ven', 1.9, 1.15, 70, T => { T.r(0, 0, 1.9, 1.15, '#a9a390'); T.r(.06, .06, 1.78, 1.03, '#e4e6e4'); for (let y = .12; y < 1.05; y += .1) T.r(.06, y, 1.78, .025, 'rgba(90,100,105,.35)'); });
  /* avisos: solo lo que se lee en las fotos */
  A.add('la14', 4.6, 6.4, 70, T => { T.r(0, 0, 4.6, 6.4, '#e6e8e6'); T.luz(0, 0, 4.6, 6.4, '#4a4c4c'); T.r(1.15, .5, 2.3, 5.4, '#b3202c'); T.luz(1.15, .5, 2.3, 5.4, '#b3202c'); T.texto('LA', 2.3, 3.65, 1.75, '#fff', '900', PALO); T.texto('14', 2.3, 1.05, 2.05, '#fff', '900', PALO); T.r(1.35, 3.25, 1.9, .12, '#fff'); });
  A.add('kum', 11, 1.5, 80, T => { T.r(0, 0, 11, 1.5, '#f3f3f0'); T.luz(0, 0, 11, 1.5, '#6a6a68'); T.r(0, 0, 11, .07, '#c22a30'); T.texto('KUMHO TIRE', 5.5, .4, 1.05, '#26262a', '900', PALO); });
  A.add('fit', 6.6, 1.35, 80, T => { T.r(0, 0, 6.6, 1.35, '#e3b04a'); T.r(.3, .3, .32, .75, '#b3202c'); T.texto('LA', .46, .7, .24, '#fff', '900', PALO); T.texto('14', .46, .38, .26, '#fff', '900', PALO); T.texto('smart fit', 3.1, .45, .74, '#1c1a16', '800', PALO); });
  A.add('valla', 5, 4.4, 50, T => { T.r(0, 0, 5, 4.4, '#c9423a'); T.r(0, 2.5, 5, .7, '#ece6da'); for (let k = 0; k < 40; k++) T.r(R() * 4.6, R() * 2.3, .3 + R() * .5, .2 + R() * .4, ['#e08a3c', '#d9d4c4', '#7a9a4a', '#8e2a26'][(R() * 4) | 0]); });
  A.add('pen0', 1.5, 3, 50, T => { T.r(0, 0, 1.5, 3, '#6bb24a'); T.r(0, 2.1, 1.5, .5, '#d8483c'); T.r(0, 2.6, 1.5, .4, '#eceae2'); T.r(.2, .6, 1.1, 1, '#d9e4a0'); });
  /* barrotes de la reja: módulo de 5,5 m */
  A.add('bar', 2.75, 1.9, 70, T => { for (let x = .05; x < 2.7; x += .153) T.rr(x, 0, .05, 1.9, '#a5a294'); for (const y of [.18, 1.62]) T.rr(0, y, 2.75, .055, '#8e8b7e'); });
  A.add('bam', 2.2, 1.05, 70, T => { for (let x = .06; x < 2.2; x += .137) T.rr(x, 0, .035, 1.05, '#e29a24'); for (const y of [.06, .97]) T.rr(0, y, 2.2, .07, '#e8a42c'); T.rr(0, 0, .08, 1.05, '#d98c1c'); });
  return A;
}

/* ───────── la obra ───────── */
export function buildLa14() {
  if (!L14.listo) return;
  const O = new Obra('la14'), Om = new Obra('la14-muebles'), K = kit(O), Km = kit(Om), LUCES = [], A = calcas(), mA = A.mat(.85), S = O.S, DS = THREE.DoubleSide; TRK.nightMats = (TRK.nightMats || []).concat([mA]);
  const std = (col, o) => new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: .85, metalness: 0 }, o || {})), tx = (map, o) => std(0xffffff, Object.assign({ map }, o || {}));
  const mCre = tx(panete(CRE, 'rgba(90,75,55,.3)', 11)), mBla = tx(panete('#eeede8', 'rgba(90,90,85,.14)', 12)), mRoj = tx(panete(ROJ, 0, 13)), mGris = tx(panete('#a39f93', 'rgba(50,48,42,.25)', 14)), mVer = tx(panete('#a49c84', 0, 15));
  const PAR = ['rgba(120,74,48,.35)', 'rgba(70,40,28,.3)', 'rgba(160,110,78,.28)', 'rgba(96,58,40,.3)'], CLA = ['rgba(180,170,150,.2)', 'rgba(250,248,240,.25)', 'rgba(150,135,110,.12)'];
  const mPar = tx(lamina('#74503c', 9, 21, PAR), { roughness: .8 }), mCla = tx(lamina('#dcd6c6', 9, 22, CLA), { roughness: .6 }), mBlT = tx(lamina('#eef0ee', 14, 23, CLA), { roughness: .55 }), mOsc = tx(lamina('#6c6c66', 22, 24, ['rgba(40,40,38,.3)', 'rgba(150,150,140,.2)']), { roughness: .7 }), mCla2 = std(0xa9bcc2, { roughness: .25 });
  const mNeg = std(0x17191b), mAzu = std(0x2c62a8, { side: DS }), mAma = std(0xe2a02a), mRojP = std(0x9c3a33), mTub = std(0x9aa0a2, { roughness: .4, metalness: .5 }), mMar = std(0x8f8a4a), mPil = std(0x9b978a), mOsM = std(0x4d5650, { roughness: .5, metalness: .4 }), mRama = std(0x2f4f33, { side: DS }), mTronco = std(0x5b4c3d), mPint = std(0xe9e6dc, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), mPinA = std(0xd9ac34, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  const mPiso = tx(rep(tex(512, 512, (c, w, h) => { const R = rnd(33); c.fillStyle = '#8f8b81'; c.fillRect(0, 0, w, h); for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { c.fillStyle = 'rgba(' + (R() < .5 ? '60,56,48,' : '190,186,172,') + (.02 + R() * .05) + ')'; c.fillRect(i * 256, j * 256, 256, 256); } mancha(c, w, h, R, 9000, ['rgba(40,38,34,.12)', 'rgba(215,210,198,.1)'], 4); for (let k = 0; k < 14; k++) { c.fillStyle = 'rgba(30,28,26,.07)'; c.beginPath(); c.ellipse(R() * w, R() * h, 10 + R() * 40, 8 + R() * 22, R() * 3, 0, 6.3); c.fill(); } c.fillStyle = 'rgba(35,33,30,.5)'; for (const q of [0, 256]) { c.fillRect(q, 0, 2, h); c.fillRect(0, q, w, 2); } })), { roughness: .95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const zp = p => alto(p[0], p[1], suelo(p[0], p[1])), zs = (x, y) => suelo(x, y);
  const Bf = O.buf(mA), rotula = (k, a, b, z0, h) => { const n = uni(a, b), e = .05, o = q => [q[0] + n[1] * e, q[1] - n[0] * e]; Bf.quad(p3(o(a), z0), p3(o(b), z0), p3(o(b), z0 + h), p3(o(a), z0 + h), A.uv(k)); };
  /* muro de a a b (lo de fuera, a la derecha) y contorno de muros; techo inclinado: zf(u, v) en metros del edificio */
  const muro = (a, b, z0, z1, mat, z1b) => K.pano(O.buf(mat), a, b, z0, z1, z1b === undefined ? z1 : z1b, 6);
  const cuerpo = (Q, z1, mat, o) => { o = o || {}; const n = Q.length; for (let k = 0; k < n; k++) { const a = Q[k], b = Q[(k + 1) % n], m = o.lados && o.lados[k] !== undefined ? o.lados[k] : mat; if (!m) continue; muro(a, b, o.z0 !== undefined ? o.z0 : Math.min(zp(a), zp(b)) - .8, z1, m); }
    if (o.techo !== 0) O.tapa(Q, null, z1 - (o.pretil || 0), o.techo || O.T.gris, 5, caja(Q));
    if (o.pretil) { const B = O.buf(mat); for (let k = 0; k < n; k++) { const a = Q[k], b = Q[(k + 1) % n], d = uni(a, b), e = q => [q[0] - d[1] * .13, q[1] + d[0] * .13]; B.wall(e(a), e(b), z1 + .02, z1 + .02, z1 - o.pretil - .05, z1 - o.pretil - .05, .26, 6); } } };
  const techo = (u0, v0, u1, v1, mat, zf, t) => { const q = 5; O.buf(mat).quad(p3(P(u0, v0), zf(u0, v0)), p3(P(u1, v0), zf(u1, v0)), p3(P(u1, v1), zf(u1, v1)), p3(P(u0, v1), zf(u0, v1)), t ? [u0 / q, v0 / q, u1 / q, v0 / q, u1 / q, v1 / q, u0 / q, v1 / q] : [v0 / q, u0 / q, v0 / q, u1 / q, v1 / q, u1 / q, v1 / q, u0 / q]); };
  const corrida = (a, b, z0, h, k0) => { const L = dist(a, b), n = Math.max(1, Math.round(L / 6)); for (let i = 0; i < n; i++) rotula('cor' + ((i + (k0 || 0)) % 3), mix(a, b, i / n), mix(a, b, (i + 1) / n), z0, h || 1.4); };

  /* 1. suelos: la terraza de losas, los prados con su bordillo, la calle de la reja del sur y los círculos del parque infantil */
  const tiende = (Q, dz, mat, t, zf) => drape(O.bs(mat), ccw(Q), [], dz, (x, y) => { const q = uv(x, y); return [q[0] / t, q[1] / t]; }, 8, zf || zs);
  tiende(LOTE, .05, mPiso, 7); tiende(GUADUAL, .1, S.pas, 5); tiende(CALLE_S, .14, mPiso, 7);
  for (const Q of PRADOS) { tiende(Q, .15, S.pas, 5); const B = O.buf(mPinA, false); for (let k = 0; k < Q.length; k++) { const a = Q[k], b = Q[(k + 1) % Q.length], m = Math.ceil(dist(a, b) / 7); for (let i = 0; i < m; i++) { const p = mix(a, b, i / m), q = mix(a, b, (i + 1) / m); B.wall(p, q, zp(p) + .19, zp(q) + .19, zp(p) - .1, zp(q) - .1, .16, 2); } } }
  { const mC = std(0xaaa698, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), aro = (c, r) => { const Q = Array.from({ length: 20 }, (_, k) => [c[0] + Math.cos(k / 20 * 6.2832) * r, c[1] + Math.sin(k / 20 * 6.2832) * r]); tiende(Q, .12, mC, 3); return Q; }, cs = [];
    for (const Q of D.redondos) { tiende(Q.map(q => [q[0], q[1]]), .12, mC, 3); let x = 0, y = 0; for (const q of Q) { x += q[0] / Q.length; y += q[1] / Q.length; } cs.push([x, y]); }
    for (const [u, v] of [[111, 168], [122, 168]]) cs.push(P(u, v)), aro(P(u, v), 3.5); tiende(R4(97, 165, 105.5, 185), .11, mC, 3);
    /* juegos: balancines, pasamanos y rodadero de colores sobre los círculos */
    const col = [0xd9482f, 0x2f7fc4, 0xe2b32a, 0x3f9a4f].map(c => std(c, { roughness: .5 })); cs.forEach((c, k) => { const z = zp(c) + .12; for (const s of [-1.2, 1.2]) for (const t of [-.6, .6]) cyl(Om.parts, [c[0] + s, c[1] + t], z, .05, .05, 2.1, col[k % 4], 6); for (const t of [-.6, .6]) beam(Om.parts, [c[0] - 1.2, c[1] + t, z + 2.1], [c[0] + 1.2, c[1] + t, z + 2.1], .07, .07, col[(k + 1) % 4], false); if (k % 2) beam(Om.parts, [c[0] + 1.2, c[1], z + 1.5], [c[0] + 3.2, c[1], z + .1], .7, .06, col[(k + 2) % 4]); else box(Om.parts, c, z + 1.3, 1.3, 1.3, .1, DU, col[(k + 2) % 4]); }); }

  /* 2. las tres naves del almacén. A: la baja de occidente; B: la del medio, a dos aguas; C: la alta */
  const zA = u => Z(lerp(5.2, 6.1, (u + 4.2) / 15.2)), zB = u => Z(u < 25 ? lerp(8.2, 9.4, (u - 11) / 14) : lerp(9.4, 8.3, (u - 25) / 18)), zC = u => Z(lerp(10, 8.6, (u - 43) / 26));
  const A4 = PL([[-4.2, 4.4], [11, 4.4], [11, 107.7], [1.2, 100], [-4, 96.4]]), V0 = 4.4, V1 = 107.5;
  { const n = A4.length; for (const k of [0, 2, 3, 4]) { const a = A4[k], b = A4[(k + 1) % n]; muro(a, b, Math.min(zp(a), zp(b)) - .8, zA(uv(a[0], a[1])[0]) + .35, mCre, zA(uv(b[0], b[1])[0]) + .35); } 
    techo(-4.2, V0, 11, 43, mPar, zA); techo(-3.8, 43, 11, 66, O.T.gris, () => Z(4.7)); techo(-4.1, 66, 11, 96.4, mPar, zA); O.buf(mPar).tri(p3(P(-4, 96.4), zA(-4.2)), p3(P(11, 96.4), zA(11)), p3(P(11, 107.7), zA(11)), [96 / 5, 0, 96 / 5, 3, 107 / 5, 3]); for (const v of [43, 66]) { const s = v === 43 ? 1 : -1, a = P(-4.2, v), b = P(11, v); if (s > 0) muro(b, a, Z(4.7), zA(11), mGris, zA(-4.2)); else muro(a, b, Z(4.7), zA(-4.2), mGris, zA(11)); }
    { const c = P(-.2, 58); box(O.parts, c, Z(4.7), 5.2, 11, 1.5, DU, O.M.blanco); }
    /* la ventana corrida del muro de occidente, a trechos */
    for (const v of [90, 68, 46, 24]) { const a = P(-4.2 + (v > 88 ? .1 : 0), v), b = P(-4.2, v - 9); for (let i = 0; i < 2; i++) rotula('cor' + (i + 1), mix(a, b, i / 2), mix(a, b, (i + 1) / 2), Z(-.4), 1.1); } }
  /* frente sur de B y C con sus paños rojos, y los costados que asoman sobre lo vecino */
  { const cor = [[11, 0], [32, 1], [41, 0], [56, 1], [61, 0], [66, 1]], fin = 69.5, zf = u => (u < 43 ? zB(u) : zC(u)) + .4; cor.forEach(([u0, r], i) => { const u1 = i < cor.length - 1 ? cor[i + 1][0] : fin, cs = [u0].concat([25, 43].filter(c => c > u0 && c < u1), [u1]); for (let k = 0; k < cs.length - 1; k++) { const a = P(cs[k], V0), b = P(cs[k + 1], V0), za = zf(cs[k] + .01), zb = zf(cs[k + 1] - .01); muro(a, b, zp(a) - .8, za, r ? mRoj : mCre, zb); } });
    muro(P(11, V1), P(11, V0), Z(4.5), zB(11) + .35, mCre); muro(P(43, V1), P(43, V0), Z(8), zC(43) + .35, mCre); muro(P(69.5, V0), P(69.5, V1), Z(1.5), zC(69) + .35, mCre);
    for (const [a, b] of [[69.5, 43], [43, 25], [25, 11]]) muro(P(a, V1), P(b, V1), Z(-7.5), (a > 43 ? zC(a) : zB(a)) + .4, mCre, (a > 43 ? zC(43) : zB(b)) + .4);
    corrida(P(69.5, 8), P(69.5, 104), Z(5.4), 1.5); corrida(P(13, V0), P(31, V0), Z(5.6), 1.3, 1); corrida(P(44, V0), P(55, V0), Z(6), 1.3, 0); }
  techo(11, V0, 25, V1, mPar, zB); techo(25, V0, 43, V1, mPar, zB); techo(43, V0, 69.5, V1, mPar, zC);
  { const s = d => u => (u < 43 ? zB(u) : zC(u)) + d; for (const [u0, v0, u1, v1, m] of [[31, 5, 41, 27, mCla], [44, 5, 53.5, 24, mCla], [54, 11, 64, 50, mCla], [64.5, 9, 69, 33, mCla], [12, 5, 24.6, 8, mCla], [12.5, 8, 24.6, 23, mCla], [54, 52, 64, 55, mCla2], [54, 92, 64, 95, mCla2], [54, 96, 64, 100, mCla2]]) techo(u0, v0, u1, v1, m, s(.05));
    /* los canales de los lucernarios y los pozos de máquinas de la nave B */
    for (const u of [54, 64]) beam(O.parts, p3(P(u, 6), zC(u) + .12), p3(P(u, 106), zC(u) + .12), .5, .3, O.M.hormigon, false);
    for (const [u0, v0, u1, v1] of [[26, 68, 31.5, 91], [25.5, 15, 30.5, 31]]) { techo(u0, v0, u1, v1, mNeg, s(.07)); O.buf(mGris).wall(P(u0, v0), P(u0, v1), zB(u0) + .5, zB(u0) + .5, zB(u0), zB(u0), .3, 6); O.buf(mGris).wall(P(u1, v0), P(u1, v1), zB(u1) + .5, zB(u1) + .5, zB(u1) - .1, zB(u1) - .1, .3, 6); for (let v = v0 + 3; v < v1 - 2; v += 5) box(O.parts, P((u0 + u1) / 2, v), zB(28) + .05, 2.6, 2, 1.1, DU, O.M.poste); }
    cyl(O.parts, P(28.5, 22), zB(28), 1.6, 1.6, 1.7, O.M.hormigon, 16); for (const [u, v] of [[24, 87], [24, 65], [24, 45], [23.5, 32], [54.5, 56], [54.5, 78], [54.5, 96]]) { const z = s(0)(u); cyl(O.parts, P(u, v), z - .1, .35, .35, .7, mTub, 10); cyl(O.parts, P(u, v), z + .6, .5, .15, .5, mTub, 12); } }

  /* 3. la galería de locales del oriente: andén cubierto sobre columnas, cornisa blanca y terraza de máquinas */
  { const u0 = 69.5, u1 = 81.6, uf = 77.6, va = 4.4, vb = 81.9, zt = Z(2.2), zb = Z(-.55), n = 11, paso = (vb - va) / n; O.tapa(R4(u0, va - 5.6, u1, vb + 25), null, zt - .25, O.T.gris, 5, caja(R4(u0, 0, u1, 100))); O.tapa(R4(uf, va, u1, vb), null, zb, mBla, 6, caja(R4(uf, va, u1, vb)));
    muro(P(u1, va - 5.6), P(u1, vb), zb, zt, mBla); O.buf(mBla).quad(p3(P(uf, va), zb), p3(P(uf, vb), zb), p3(P(u1, vb), zb), p3(P(u1, va), zb)); box(O.parts, P(u1 + .15, (va - 5.6 + vb) / 2), zt - .1, .7, vb - va + 5.6, .3, DU, O.M.blanco); beam(O.parts, p3(P(u1 + .06, va), zb + .25), p3(P(u1 + .06, vb), zb + .25), .1, .45, mRojP, false);
    for (let k = 0; k < n; k++) { const a = P(uf, va + k * paso), b = P(uf, va + (k + 1) * paso), z = Math.max(zp(a), zp(b)) + .12; muro(a, b, z - 1.5, zb, mCre); rotula('loc' + (k * 2 % 5), a, b, z, Math.min(3.1, zb - z)); }
    for (let k = 0; k <= n; k++) { const p = P(u1 - .4, va + k * paso); box(O.parts, p, zp(p) - .3, .55, .55, zb - zp(p) + .35, DU, k % 2 ? O.M.blanco : mRojP); }
    for (let k = 0; k < n; k += 2) LUCES.push([...P(80, va + (k + .5) * paso), zp(P(80, va + k * paso)), 6]);
    { const e = [P(uf, va - 5.6), P(u1, va - 5.6)]; muro(e[0], e[1], zp(e[0]) - .8, zt, mCre); muro(P(u1, va - 5.6), P(u1, va), zp(e[1]) - .8, zb, mCre); muro(P(69.5, va), P(uf, va - 5.6), zp(e[0]) - .8, zt, mCre); }
    cuerpo(R4(70, 45, 77.5, 68), Z(3.7), mCre, { z0: Z(1.8), techo: mCla }); for (const v of [12, 22, 30, 40, 74, 86]) box(O.parts, P(75 + (v % 4), v), zt - .2, 2.2, 1.6, 1.2, DU, O.M.poste); corrida(P(u1, 8), P(u1, 78), Z(.55), 1.1, 1); }
  /* la marquesina de la entrada: tres bóvedas de lámina blanca sobre seis columnas */
  { const z = Z(1.5), B = O.buf(tx(lamina('#eef0ee', 14, 23, CLA), { side: DS, roughness: .55 })), v0 = 49.2, w = 10.7 / 3, m = 6; for (let j = 0; j < 3; j++) for (let i = 0; i < m; i++) { const f = t => [v0 + (j + t) * w, z + Math.sin(t * Math.PI) * .75], a = f(i / m), b = f((i + 1) / m); B.quad(p3(P(81.6, a[0]), a[1]), p3(P(93.8, a[0]), a[1]), p3(P(93.8, b[0]), b[1]), p3(P(81.6, b[0]), b[1]), [0, i / 6, 2.4, i / 6, 2.4, (i + 1) / 6, 0, (i + 1) / 6]); }
    for (const v of [49.2, 54.5, 59.9]) { for (const u of [87, 93.2]) { const p = P(u, v); cyl(O.parts, p, zp(p) - .3, .16, .16, z - zp(p) + .3, O.M.blanco, 10); } beam(O.parts, p3(P(81.6, v), z - .05), p3(P(93.8, v), z - .05), .2, .3, O.M.blanco); } LUCES.push([...P(88, 54.5), zp(P(88, 54.5)), 8]); }

  /* 4. el bloque del nororiente */
  /* el volumen blanco sobre columnas, con su ventana corrida */
  { const Q = R4(81.6, 83.7, 110.7, 101), zb = Z(-2.1), zt = Z(2.5); for (const k of [0, 1, 2]) muro(Q[k], Q[(k + 1) % 4], zb, zt, mBla); O.tapa(Q, null, zt - .1, mBlT, 5, caja(Q)); O.tapa(Q, null, zb, O.S.con, 4, caja(Q)); { const B = O.buf(mGris); B.quad(p3(Q[3], zb), p3(Q[2], zb), p3(Q[1], zb), p3(Q[0], zb)); } corrida(Q[0], Q[1], Z(.95), 1.2, 0); corrida(Q[1], Q[2], Z(.95), 1.2, 1); beam(O.parts, p3(P(81.6, 83.6), zb + .1), p3(P(110.8, 83.6), zb + .1), .16, .35, O.M.hormigon, false);
    for (let u = 82.4; u < 111; u += 5.5) for (const v of [84.3, 92.5, 100.4]) { const p = P(Math.min(u, 110.2), v); box(O.parts, p, zp(p) - .3, .45, .45, zb - zp(p) + .35, DU, O.M.blanco); }
    muro(P(81.6, 81.9), P(81.6, 107.3), Z(-6), zb + .1, mGris); /* y el paso cubierto entre él y la torre */ O.tapa(R4(81.6, 101, 110.7, 107.3), null, Z(1.5), mCla, 5, caja(R4(81.6, 101, 110.7, 107.3))); O.buf(mGris).quad(p3(P(81.6, 107.3), Z(1.3)), p3(P(110.7, 107.3), Z(1.3)), p3(P(110.7, 101), Z(1.3)), p3(P(81.6, 101), Z(1.3))); muro(P(110.7, 101), P(110.7, 107.3), Z(.8), Z(1.55), mBla); }
  /* la torre: ala crema y cabeza roja */
  { const uR = 111.5, z1 = Z(8.6), v0 = 107.3, v1 = 123, base = Z(-8.4); O.tapa(R4(67.5, v0, 124.5, v1), null, z1 - .5, O.T.gris, 5, caja(R4(67.5, v0, 124.5, v1)));
    muro(P(67.5, v0), P(uR, v0), base, z1, mCre); muro(P(uR, v0), P(124.5, v0), base, z1 + .35, mRoj); muro(P(124.5, v0), P(124.5, v1), base, z1 + .35, mRoj); muro(P(124.5, v1), P(uR, v1), base, z1 + .35, mRoj); muro(P(uR, v1), P(67.5, v1), base, z1, mCre); muro(P(67.5, v1), P(67.5, v0), base, z1, mCre);
    { const B = O.buf(mRoj); for (const [a, b] of [[[uR, v0 + .13], [124.4, v0 + .13]], [[124.37, v0], [124.37, v1]], [[124.5, v1 - .13], [uR, v1 - .13]], [[uR, v0], [uR, v1]]]) B.wall(P(a[0], a[1]), P(b[0], b[1]), z1 + .37, z1 + .37, z1 - .6, z1 - .6, .26, 6); }
    { const B = O.buf(mCre); for (const v of [v0 + .13, v1 - .13]) B.wall(P(67.5, v), P(uR, v), z1 + .02, z1 + .02, z1 - .6, z1 - .6, .26, 6); }
    /* ventanas: corrida en el ala, pares en la cabeza */
    corrida(P(74, v0), P(uR - 1, v0), Z(5.7), 1.4, 1); corrida(P(uR - 1, v1), P(70, v1), Z(5.7), 1.4, 0); corrida(P(uR - 1, v1), P(88, v1), Z(3.2), 1.3, 2);
    rotula('tor0', P(119.6, v0), P(124, v0), Z(6.2), 1.7); { const z = zp(P(124.5, 115)); for (const [va, vb, h, a, k] of [[107.9, 112.5, 12.5, 1.65, 0], [113.2, 118, 12.5, 1.65, 1], [119, 122.6, 12.4, 1.65, 0], [108.4, 112.4, 10.8, 1.2, 1], [113.2, 118, 10.8, 1.2, 0], [113.2, 118, 7.4, 2.1, 1], [113.2, 118, 4.8, 2.1, 0]]) rotula('tor' + k, P(124.5, va), P(124.5, vb), z + h, a); rotula('ent', P(124.5, 113.7), P(124.5, 117.7), z + .15, 3.2);
      /* el andén rojo con sardinel a rayas */ box(O.parts, P(125.7, 115.2), z - .5, 2.4, 16.5, .62, DU, mRojP); for (let k = 0; k < 16; k++) box(O.parts, P(126.96, 107.4 + k * 1.03), z - .5, .16, 1.03, .66, DU, k % 2 ? mNeg : mAma, false); } for (const u of [123, 117.6]) rotula('tor1', P(u, v1), P(u - 4.6, v1), Z(6.2), 1.7);
    rotula('valla', P(119.4, v0), P(124.1, v0), Z(1.4), 4.5); beam(O.parts, p3(P(uR, v0 - .15), Z(.7)), p3(P(124.6, v0 - .15), Z(.7)), .3, .5, O.M.hormigon); 
    { rotula('pta', P(119, v0), P(120.1, v0), zp(P(119, v0)) + .05, 2.2); }
    /* el cilindro de vidrio */
    { const c = P(116.4, 106.9), r = 2.5, n = 14, zc = Z(1.05); for (let k = 0; k < n; k++) { const p = [c[0] + Math.cos(k / n * 6.2832) * r, c[1] + Math.sin(k / n * 6.2832) * r], q = [c[0] + Math.cos((k + 1) / n * 6.2832) * r, c[1] + Math.sin((k + 1) / n * 6.2832) * r]; for (let j = 0; j < 3; j++) rotula('cil', p, q, zc + j * 2.32, 2.32); } cyl(O.parts, c, zc + 6.96, r + .1, r + .1, .2, mRojP, 20); cyl(O.parts, c, zc - .25, r + .05, r + .05, .28, O.M.hormigon, 20); }
    /* las dos claraboyas alargadas y los equipos de la cubierta */
    for (const [u0, u1] of [[69.5, 82], [93, 107.5]]) { const v = 113.2, B = O.buf(mCla); for (let i = 0; i < 6; i++) { const f = t => [v + Math.cos(t * Math.PI) * -1.8, z1 - .1 + Math.sin(t * Math.PI) * 1.2], a = f(i / 6), b = f((i + 1) / 6); B.quad(p3(P(u0, a[0]), a[1]), p3(P(u1, a[0]), a[1]), p3(P(u1, b[0]), b[1]), p3(P(u0, b[0]), b[1]), [u0 / 5, i / 6, u1 / 5, i / 6, u1 / 5, (i + 1) / 6, u0 / 5, (i + 1) / 6]); } box(O.parts, P((u0 + u1) / 2, v), z1 - .5, u1 - u0 + .8, 4.4, .5, DU, O.M.hormigon); }
    for (const [u, v] of [[84, 119.5], [87, 119.8], [90.5, 119.4], [112, 111], [100, 119.4]]) box(O.parts, P(u, v), z1 - .5, 2, 1.4, 1.2, DU, O.M.poste); }
  /* la torre del aviso */
  { const Q = R4(67.6, 104.6, 71.2, 109.8), z1 = Z(13.6); cuerpo(Q, z1, mBla, { z0: Z(2), techo: O.T.gris }); rotula('la14', P(71.2, 104.9), P(71.2, 109.5), z1 - 6.6, 6.4); rotula('la14', P(67.6, 109.5), P(67.6, 104.9), z1 - 6.6, 6.4); cuerpo(R4(66, 90, 70, 95), Z(10.8), mCre, { z0: Z(8), techo: O.T.gris }); }
  /* lo del norte: el cuerpo medio, la bodega de lámina oscura, la clara, la de lámina blanca al sesgo y el paso del noroccidente */
  cuerpo(R4(45, 107.5, 67.5, 126.5), Z(5), mGris, { pretil: .5 });
  { const q = R4(56.6, 126.5, 86.6, 143), z = v => Z(lerp(2.4, 1.3, (v - 126.5) / 16.5)); for (const [a, b, m] of [[2, 3, mGris], [3, 0, mGris]]) muro(q[a], q[b], Z(-8.6), Z(1.3), m, a === 3 ? Z(2.4) : Z(1.3)); techo(56.6, 126.5, 86.6, 143, mOsc, (u, v) => z(v), 0);
    const r = R4(86.6, 123, 103, 143); cuerpo(r, Z(2.4), mCre, { techo: mCla, lados: { 0: 0 } }); muro(P(67.5, 123), P(67.5, 126.5), Z(0), Z(5), mGris);
    for (const u of [100, 93.5, 82, 75, 68, 61]) { const a = P(u, 143), b = P(u - 4, 143); rotula('por', a, b, Math.min(zp(a), zp(b)) + .9, 3.4); box(O.parts, P(u - 2, 143.9), zp(a) - .4, 4.6, 1.8, 1.25, DU, O.M.hormigon); } box(O.parts, P(80, 144.6), Z(-1.5), 46, 3.2, .18, DU, O.M.poste);
    corrida(P(103, 126), P(103, 141), Z(-.6), 1.2, 1); muro(P(103, 129), P(109, 128.8), Z(-8.4), Z(.4), mCre); muro(P(109, 128.8), P(113.4, 123), Z(-8.4), Z(.4), mCre); O.tapa(PL([[103, 123], [113.4, 123], [109, 128.8], [103, 129]]), null, Z(.35), O.T.gris, 5, caja(R4(103, 123, 113, 129))); }
  { const Q = PL([[22.6, 107.5], [45, 107.5], [45, 125], [56.6, 125], [56.6, 143], [41.6, 143.2], [42.6, 137.9], [34.4, 133.9], [22.6, 127.6]]); cuerpo(Q, Z(3), mCre, { techo: mBlT, lados: { 0: 0, 1: 0, 2: 0, 3: 0 } }); cuerpo(PL([[11, 107.6], [22.6, 107.6], [22.6, 114.1], [15, 114.2], [8, 111.8], [9.8, 109]]), Z(.6), mCre, { lados: { 0: 0, 1: 0 } }); cuerpo(R4(20.1, 120.8, 22.6, 124), Z(1.8), mCre, { lados: { 1: 0 } }); const a = P(33.5, 133.4), b = P(27, 130); rotula('por', a, mix(a, b, .55), zp(a) + .1, 3.4); }

  /* 5. el frente sur: cubiertas bajas, jardinera y el pabellón rojo sobre su plataforma */
  cuerpo(R4(22, -1.4, 49.9, 4.4), Z(1), mCre, { lados: { 2: 0 }, pretil: .3 }); corrida(P(23, -1.4), P(31, -1.4), Z(-.9), 1.2, 0);
  { const z = Z(.6); O.tapa(R4(32.4, -7, 43.3, -1.4), null, z, mBlT, 5, caja(R4(32.4, -7, 43.3, -1.4))); for (const [u0, v0, u1, v1] of [[32.4, -7, 43.3, -7], [43.3, -7, 43.3, -1.4], [32.4, -1.4, 32.4, -7]]) muro(P(u0, v0), P(u1, v1), z - .45, z, mBla); for (const u of [32.8, 38, 42.9]) { const p = P(u, -6.6); cyl(O.parts, p, zp(p) - .3, .12, .12, z - zp(p) + .1, O.M.blanco, 8); } const a = P(34.5, -1.4), b = P(41.5, -1.4); rotula('loc3', a, b, zp(a) + .1, 3); }
  { const Q = R4(49.9, -21.8, 77.8, -1.8), z = Z(5.6), zq = v => Z(lerp(5.9, 6.7, 1 - Math.abs(v + 11.8) / 10)); cuerpo(Q, z, mRoj, { techo: 0 }); techo(49.9, -21.8, 77.8, -11.8, mPar, (u, v) => zq(v) - .6); techo(49.9, -11.8, 77.8, -1.8, mPar, (u, v) => zq(v) - .6); for (const u of [49.9, 77.8]) { const a = P(u, -21.8), b = P(u, -1.8), c = P(u, -11.8), B = O.buf(mRoj); if (u > 60) B.tri(p3(a, z - .35), p3(b, z - .35), p3(c, Z(6.1))); else B.tri(p3(b, z - .35), p3(a, z - .35), p3(c, Z(6.1))); }
    const PQ = PL([[47, -28], [81, -29.5], [84, -26], [84, -3], [79.5, -2], [46.5, -2], [45.5, -24]]), zt = p => zp(p) + .45; tiende(PQ, .5, S.con, 3); { const B = O.buf(mGris); for (let k = 0; k < PQ.length; k++) { const a = PQ[k], b = PQ[(k + 1) % PQ.length]; B.wall(a, b, zt(a) + .12, zt(b) + .12, zt(a) - .9, zt(b) - .9, .25, 6); } }
    for (const [a, b, n] of [[P(51, -21.8), P(77, -21.8), 4], [P(77.8, -21), P(77.8, -2.6), 3]]) for (let i = 0; i < n; i++) { const p = mix(a, b, (i + .08) / n), q = mix(a, b, (i + .92) / n), zz = Math.max(zp(p), zp(q)) + .55; rotula('loc' + (i % 2 ? 1 : 0), p, q, zz, 3.1); } corrida(P(51, -21.8), P(77, -21.8), Z(3.4), 1.3, 0); corrida(P(49.9, -3), P(49.9, -21), Z(3), 1.3, 1);
    const J = R4(54, -1.6, 79, 4.2); tiende(J, .55, S.pas, 5); }

  /* 6. el taller de llantas: cubierta plana, cornisa blanca con su nombre y cobertizo de columnas rojas */
  { const Q = ccw(xyz(D.taller)), z = Z(4.2), n = Q.length; O.tapa(Q, null, z - .15, mBlT, 5, caja(Q)); const c = [2860, 2131]; for (let k = 0; k < n; k++) { const a = Q[k], b = Q[(k + 1) % n], sur = (a[1] + b[1]) / 2 < c[1] - 1.5; muro(a, b, z - 1.5, z + .1, mBla); if (sur) { const q = p => mix(p, c, .18); muro(q(a), q(b), zp(a) - .8, z - 1.4, mGris); } else muro(a, b, Math.min(zp(a), zp(b)) - .8, z - 1.4, mCre); const p = mix(a, c, .04); if (dist(a, b) > 1.5) box(O.parts, p, zp(p) - .4, .4, .4, z - 1.3 - zp(p), DU, mRojP); }
    O.buf(mGris).quad(...ccw(caja(Q) && R4(0, 0, 1, 1)).map(p => p3(p, Z(-9))));
    /* el nombre, en el lado más largo que mira a la curva */
    let m = 0, L = 0; for (let k = 0; k < n; k++) { const a = Q[k], b = Q[(k + 1) % n], l = dist(a, b); if ((a[1] + b[1]) / 2 < c[1] + 3 && (a[0] + b[0]) / 2 > 2856 && l > L) { L = l; m = k; } } { const a = Q[m], b = Q[(m + 1) % n], w = Math.min(11, L * .94); rotula('kum', mix(a, b, .5 - w / L / 2), mix(a, b, .5 + w / L / 2), z - 1.45, 1.5); } for (let k = 0; k < n; k++) { const a = Q[k], b = Q[(k + 1) % n]; if (Math.abs(a[0] - 2857.9) < .3 && Math.abs(b[0] - 2861.7) < .3) rotula('kum', a, b, z - 1.45, 1.4); if (Math.abs(a[0] - 2849.6) < .4 && Math.abs(b[0] - 2851.3) < .4) { const w = dist(a, b); rotula('kum', mix(a, b, .04), mix(a, b, .96), z - 1.45, Math.min(1.5, w * .16)); } }
    const H = ccw(xyz(D.sueltos[8236])), zh = Z(3.2); O.tapa(H, null, zh, mGris, 5, caja(H)); for (let k = 0; k < H.length; k++) muro(H[k], H[(k + 1) % H.length], zh - .5, zh, mGris); for (const p of [[2835.6, 2129], [2835.8, 2131.8], [2841.5, 2128.3], [2842, 2131.3]]) box(O.parts, p, zp(p) - .4, .35, .35, zh - zp(p), DU, mRojP); }

  /* 7. lo suelto: porterías de columnas rojas, toldos azules, caseta del parque y kioscos */
  { const cub = (id, h, mat, col, zt) => { const Q = ccw(xyz(D.sueltos[id])), cj = caja(Q), c = [cj.cx, cj.cy], z = zt === undefined ? zp(c) + h : Z(zt); O.tapa(Q, null, z, mat, 5, cj); O.tapa(Q, null, z - .3, mat, 5, cj); for (let k = 0; k < Q.length; k++) K.pano(O.buf(mat), Q[k], Q[(k + 1) % Q.length], z - .3, z, z, 6); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = cj.pt(a * (cj.L / 2 - .4), b * (cj.W / 2 - .4)); cyl(O.parts, p, zp(p) - .3, .15, .15, z - zp(p), col, 10); } LUCES.push([c[0], c[1], zp(c), 5]); return { c, cj, z }; };
    const p1 = cub(8230, 3.4, mCla, mRojP); box(O.parts, p1.c, zp(p1.c), 2.2, 1.6, 2.4, [p1.cj.ux, p1.cj.uy], O.M.blanco); cub(8231, 2.7, mAzu, O.M.poste); cub(8235, 3, mCla, mRojP); cub(8234, 2.6, mAzu, O.M.poste); cub(8233, 2.6, mCla, O.M.poste);
    /* talanquera amarilla de la entrada */
    { const a = P(163.5, 39), z = zp(a); box(O.parts, a, z, .4, .4, 1.1, DU, mAma); beam(O.parts, p3(a, z + 1), p3([a[0] - 2.6, a[1] - 4], z + 1.05), .09, .09, mAma); }
    for (const [u, v, w, d, m] of [[96, -13.5, 9, 5, mCla], [104.5, -13, 5.4, 5.8, mAzu], [117.5, -20, 6.5, 7, mAzu]]) { const c = P(u, v), z = zp(c), h = 2.4, q = R4(u - w / 2, v - d / 2, u + w / 2, v + d / 2), B = O.buf(m); for (let k = 0; k < 4; k++) { B.tri(p3(q[k], z + h), p3(q[(k + 1) % 4], z + h), p3(c, z + h + 1.2)); cyl(Om.parts, q[k], zp(q[k]) - .2, .05, .05, h + z - zp(q[k]) + .2, O.M.poste, 6); } }
    const Q = ccw(xyz(D.sueltos[7393])); cuerpo(Q, Z(-5.5), mCre, { techo: mOsc }); const F = P(141, 170); rotula('loc1', P(140.5, 157.5), P(143.5, 157.4), zp(F) + .1, 2.4); }

  /* 8. rejas: pilares de concreto cada 5,5 m, murete y barrotes; el pretil de la calle de servicio y el portón amarillo */
  const reja = L => { const B = O.buf(mGris), h = 1.9; let s0 = 0; for (let k = 0; k < L.length - 1; k++) { const a = L[k], b = L[k + 1], l = dist(a, b), m = Math.max(1, Math.round(l / 2.75)); for (let i = 0; i < m; i++) { const p = mix(a, b, i / m), q = mix(a, b, (i + 1) / m), z0 = zp(p), z1 = zp(q); B.wall(p, q, z0 + .5, z1 + .5, z0 - .9, z1 - .9, .25, 6); Bf.quad(p3(p, z0 + .5), p3(q, z1 + .5), p3(q, z1 + .5 + h), p3(p, z0 + .5 + h), A.uv('bar')); s0 += l / m; if (s0 >= 5.2 || (k === 0 && i === 0)) { s0 = 0; box(O.parts, p, z0 - .5, .46, .46, 3.15, uni(a, b), mPil); } } } };
  reja(REJA_E); reja(xyz(D.rejaN).slice(0, 13)); reja(xyz(D.pretil)); reja(REJA_S); reja([[2929.8, 2181.8], [2933.2, 2185.2], [2936.4, 2191.5], [2937.2, 2200.6]]);
  /* el muro de contención de paneles sobre la avenida, al pie del talud del noroccidente */
  { const B = O.buf(mVer), L = xyz(D.muroBajo); for (let k = 0; k < L.length - 1; k++) { const m = Math.ceil(dist(L[k], L[k + 1]) / 3); for (let i = 0; i < m; i++) { const p = mix(L[k], L[k + 1], i / m), q = mix(L[k], L[k + 1], (i + 1) / m), z = r => suelo(r[0], r[1]); B.wall(p, q, z(p) + 2.2, z(q) + 2.2, z(p) - 2.4, z(q) - 2.4, .35, 6); } } }
  { /* murete gris con la franja amarilla entre la calle del sur y el guadual */ const n = CALLE_S.length / 2, dn = REJA_SO.length, L = []; const en = CALLE_S.filter(p => dlinea(p[0], p[1], REJA_SO, false) > 3); en.sort((a, b) => b[0] - a[0]); for (const p of en) L.push(p); for (let k = 0; k < L.length - 1; k++) { const a = L[k], b = L[k + 1], za = zs(a[0], a[1]), zb = zs(b[0], b[1]); O.buf(mGris).wall(a, b, za + .8, zb + .8, za - .8, zb - .8, .25, 6); O.buf(mAma).wall(a, b, za + .22, zb + .22, za - .1, zb - .1, .4, 6); }
    const i = L.findIndex(p => p[0] < 2832); if (i > 0) { const a = L[i], b = L[i - 1], z = Math.max(zs(a[0], a[1]), zs(b[0], b[1])) + 1.1, w = Math.min(6.6, dist(a, b)); const q = t => mix(a, b, .5 + t * w / dist(a, b) / 2), d = uni(a, b), e = p => [p[0] + d[1] * .3, p[1] - d[0] * .3]; rotula('fit', e(q(-1)), e(q(1)), z, 1.35); for (const t of [-1, 1]) cyl(O.parts, q(t), z - 2, .05, .05, 3.4, O.M.poste, 6); }
    const g = [REJA_SO[REJA_SO.length - 1], L[L.length - 1]]; O.buf(mAma).wall(g[0], g[1], zs(...g[0]) + 2.4, zs(...g[1]) + 2.4, zs(...g[0]) + .1, zs(...g[1]) + .1, .15, 3); }

  /* 9. el puente peatonal: brazo del parqueadero, brazo del andén, la rampa con sus cuartos debajo y el tramo sobre la calle 17 */
  { const w = 1.05, losa = (a, b, za, zb, o) => { const d = uni(a, b), q = (p, s) => [p[0] - d[1] * s, p[1] + d[0] * s], B = O.buf(O.M.hormigon), g = .45; B.quad(p3(q(a, -w), za), p3(q(b, -w), zb), p3(q(b, w), zb), p3(q(a, w), za)); B.quad(p3(q(a, w), za - g), p3(q(b, w), zb - g), p3(q(b, -w), zb - g), p3(q(a, -w), za - g));
      for (const s of [-1, 1]) { const u = q(a, s * w), v = q(b, s * w), mm = O.buf(o && o.lleno ? mVer : O.M.hormigon); const zu = o && o.lleno ? zs(...u) - .6 : za - g, zv = o && o.lleno ? zs(...v) - .6 : zb - g; if (s < 0) mm.quad(p3(u, zu), p3(v, zv), p3(v, zb), p3(u, za), [0, 0, 2, 0, 2, 1, 0, 1]); else mm.quad(p3(v, zv), p3(u, zu), p3(u, za), p3(v, zb), [0, 0, 2, 0, 2, 1, 0, 1]); if (o && o.sin === s) continue; const n = Math.max(1, Math.round(dist(u, v) / 2.2)); for (let i = 0; i < n; i++) { const p = mix(u, v, i / n), r = mix(u, v, (i + 1) / n), zi = lerp(za, zb, i / n), zj = lerp(za, zb, (i + 1) / n); Bf.quad(p3(p, zi), p3(r, zj), p3(r, zj + 1.05), p3(p, zi + 1.05), A.uv('bam')); } } };
    const a0 = [2900, 2164], a1 = [2913.4, 2161.8], s0 = [2904.6, 2142.6], c0 = [2914.9, 2161.6], c1 = [2928.2, 2178.2], e1 = [2951.9, 2173.7], z = p => zs(p[0], p[1]);
    losa(a0, a1, z(a0) + .12, Z(1.3), { lleno: 1 }); losa(s0, c0, z(s0) + .12, Z(1.3), { lleno: 1 }); losa(c0, c1, Z(1.3), Z(4.4), { lleno: 1 }); losa(c1, e1, Z(4.4), Z(4.4)); 
    /* puertas y ventanas del costado de la calle */
    { const d = uni(c0, c1), e = (s, o) => [c0[0] + d[0] * s + d[1] * (w + o), c0[1] + d[1] * s - d[0] * (w + o)]; for (const [s, k, l, h, y] of [[1.4, 'pta', 1.1, 2.1, 0], [4, 'ven', 1.9, 1.1, .95], [7.6, 'pta', 1.1, 2.1, 0], [9.6, 'pta', 1.1, 2.1, 0], [12.2, 'ven', 1.9, 1.1, .95], [15.6, 'pta', 1.1, 2.1, 0], [18, 'ven', 1.9, 1.1, .95]]) { const a = e(s, 0), b = e(s + l, 0), zb = Math.max(zs(...a), zs(...b)) + .1 + y; if (zb + h < lerp(1401.3, 1404.4, s / dist(c0, c1)) - .25) rotula(k, a, b, zb, h); } }
    for (const p of [[2929.2, 2177.9], [2950.8, 2173.9]]) { const zz = zs(...p); box(O.parts, p, zz - .5, .75, .75, 1403.95 - zz + .5, uni(c1, e1), mVer); } const q = [2927.4, 2183.4]; rotula('pen0', [q[0], q[1] - 1.5], q, zs(...q) + .4, 3); }

  /* 10. pintura del piso, carros y mástiles de luz */
  { const Bp = O.bs(mPint), By = O.bs(mPinA), raya = (B, a, b, g) => { const d = uni(a, b), n = [-d[1] * g / 2, d[0] * g / 2], m = Math.max(1, Math.ceil(dist(a, b) / 6)); for (let i = 0; i < m; i++) { const p = mix(a, b, i / m), q = mix(a, b, (i + 1) / m), z = r => zs(r[0], r[1]) + .1; B.quad(p3([p[0] - n[0], p[1] - n[1]], z(p)), p3([q[0] - n[0], q[1] - n[1]], z(q)), p3([q[0] + n[0], q[1] + n[1]], z(q)), p3([p[0] + n[0], p[1] + n[1]], z(p))); } };
    const R = rnd(1995), M = { pintura: std(0xffffff, { vertexColors: true, roughness: .35, metalness: .25, side: DS }) }, pon = (p, d, k) => { auto(Om, M, p, d, k, zs(p[0], p[1]) + .07); L14.carros++; };
    /* fila de plazas de a a b (en metros del edificio); hacia: a qué lado queda el morro; lleno: cuánto de la fila está ocupado */
    const fila = (a, b, lado, lleno, taxi) => { const p = P(...a), q = P(...b), d = uni(p, q), n = [-d[1] * lado, d[0] * lado], L = dist(p, q), m = Math.floor(L / 2.6); for (let k = 0; k <= m; k++) { const s = [p[0] + d[0] * k * 2.6, p[1] + d[1] * k * 2.6]; raya(By, s, [s[0] + n[0] * 5, s[1] + n[1] * 5], .12); if (k < m && R() < lleno) pon([s[0] + d[0] * 1.3 + n[0] * 2.4, s[1] + d[1] * 1.3 + n[1] * 2.4], R() < .75 ? n : [-n[0], -n[1]], taxi ? 7 : (R() * 7) | 0); } };
    fila([11, -10], [41, -10], -1, .45); fila([12, -20.5], [41, -20.5], 1, .35); fila([0, 3.6], [21, 3.6], -1, .4); fila([109.4, 6], [109.4, 62], -1, .3); fila([84.5, 80.8], [105, 80.8], -1, .35); fila([112.6, 60], [112.6, 34], -1, .25); fila([143.5, 20], [143.5, 62], -1, .16); fila([143.5, 66], [143.5, 100], -1, .06); fila([104, 146], [134, 146], 1, .08); fila([84, 88], [109, 88], 1, .3); fila([104, 14], [104, -8], 1, .5);
    /* taxis en fila frente a la galería */
    for (let k = 0; k < 5; k++) pon(P(83.4, 14 + k * 6.4), DV, 7);
    /* cebras y flechas de la entrada */
    for (let k = 0; k < 7; k++) raya(Bp, P(149 + k * .2, 60 + k * 1.1), P(153.6 + k * .2, 63.4 + k * 1.1), .45); for (let k = 0; k < 6; k++) raya(Bp, P(82.6 + k * 1.1, 45), P(82.6 + k * 1.1, 48.2), .5); for (const [u, v, a] of [[147, 48, 1], [131, 73, 2], [146, 104, 1], [110.8, 20, 1], [95, -32, 0]]) { const c = P(u, v), d = a === 1 ? DV : a === 2 ? [-DU[0], -DU[1]] : DU, q = (s, o) => [c[0] + d[0] * s - d[1] * o, c[1] + d[1] * s + d[0] * o]; raya(Bp, q(-1.6, 0), q(.8, 0), .25); raya(Bp, q(1.6, 0), q(.6, .6), .25); raya(Bp, q(1.6, 0), q(.6, -.6), .25); }
    /* mástiles: tubo verde amarillento con escalera, canastilla y seis reflectores */
    for (const [u, v] of [[176, 78], [110.5, 78], [138, 112], [158, 45], [92, -34], [45, 152], [128, 160]]) { const p = P(u, v), z = zs(...p), h = 13.5; if (!dentro(p[0], p[1], LOTE)) continue; cyl(O.parts, p, z - .4, .2, .13, h + .4, mMar, 8); cyl(Om.parts, p, z + h - 1, .3, .55, .95, mOsM, 8); for (let k = 0; k < 4; k++) { const a = k * 1.5708 + .4, e = [p[0] + Math.cos(a) * 1.6, p[1] + Math.sin(a) * 1.6]; beam(Om.parts, p3(p, z + h), p3(e, z + h + .3), .08, .08, O.M.poste, false); box(Om.parts, e, z + h + .2, .5, .35, .3, [Math.cos(a), Math.sin(a)], O.M.luz, false); } LUCES.push([p[0], p[1], z, 17]); } }
  /* los pinos altos (araucarias excelsas): el que tapa la torre roja y los del parque de sombra */
  { const Br = Om.buf(mRama); for (const [u, v, h] of [[131, 109.5, 18], [100.5, 59, 17], [107, 45, 12], [127, 60, 13]]) { const p = P(u, v), z0 = zs(...p); cyl(O.parts, p, z0 - .2, .3, .05, h, mTronco, 7); for (let k = 0; k < 22; k++) { const t = k / 21, L = lerp(h * .2, .4, Math.pow(t, 1.15)), zr = z0 + lerp(h * .2, h * .98, t), n = 13 - (t * 6 | 0); for (let i = 0; i < n; i++) { const a = (i / n + k * .37) * 6.2832, c = Math.cos(a), q = Math.sin(a), w = .1 + L * .07, F = (d, e, y) => p3([p[0] + c * d - q * e, p[1] + q * d + c * e], zr + y); Br.quad(F(.1, -w * .4, 0), F(L * .6, -w, -.12), F(L * .6, w, -.12), F(.1, w * .4, 0)); Br.tri(F(L * .6, -w, -.12), F(L, 0, .16), F(L * .6, w, -.12)); Br.quad(F(.1, 0, .05), F(L * .6, 0, -.32), F(L, 0, .16), F(L * .6, 0, .12)); } } L14.arboles++; } }
  K.charcos(LUCES);

  const g = O.fin(), gm = Om.fin(), root = new THREE.Group(); root.name = 'la14';
  g.traverse(o => { if (o.isMesh) o.userData.lejos = 3200; }); gm.traverse(o => { if (o.isMesh) o.userData.lejos = 900; });
  root.add(g); root.add(gm); root.traverse(o => { if (o.isMesh) { L14.mallas++; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); } });
  G.scene.add(root); L14.group = root; L14.tri = O.tri + Om.tri; L14.ready = true;
}
