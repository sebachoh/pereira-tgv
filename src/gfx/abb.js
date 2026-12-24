/* ───────── Transformadores ABB, hoy Hitachi Energy (Dosquebradas) ─────────
   La fábrica de transformadores que queda al sur del Makro, al otro lado de la calle 14, entre la avenida del Ferrocarril y la Simón
   Bolívar (relación 7734783 de OpenStreetMap). Muros, tanques y cotas del suelo vienen de la cartografía 1:1.000 del IGAC (abbdata.js);
   el reparto de naves, de la foto aérea; alturas de las naves nuevas, colores, rótulos y cerramientos, de las vistas de calle.

   · Oficinas de tres pisos en la esquina de la calle 14: torre de bloque de piedra con el rótulo, cajón gris de remate rojo, vestíbulo de
     vidrio, balcón rojo al occidente y escalera de acero al sur; delante, el parqueadero de visitantes.
   · Nave alta de lámina blanca (18 m) con su franja de persianas y paños rojos bajo el alero, escalera de gato y paneles solares; pegados
     a ella, la nave baja del occidente, el bloque solar, el de la puerta azul y la fila de anexos de la calle 14.
   · Nave solar con dos hileras de paneles y el cuerpo de ventanas rojas al norte; las tres naves del sur con su corredor de diez vanos.
   · Patio de tanques de cara al tren: trece tanques blancos con barandas, tuberías, mástil azul y palma real.
   · Patio nororiental: marquesina azul, carpa, transformadores de potencia, pescantes amarillos, guacales, contenedores y cama baja.
   · Suroriente: marquesina alta, tanque de agua de lámina ondulada y la valla triangular.
   · Cerramientos: reja gris de arcos, muro de bloque gris con concertina, muro de piedra de río y malla con polisombra y seto.

   El relieve del juego cae aquí 5 m de occidente a oriente; padAbb asienta el predio casi a nivel, como en la cartografía, y se funde con
   las calles sin moverlas. Los rótulos dicen lo que hoy se lee en la fachada (HITACHI, Hitachi Energy), en letra corriente y sin el
   símbolo; el lugar conserva el nombre de ABB. Aproximado: lo que hay en los patios, los costados que no dan a la calle, los interiores. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, M as META, gz } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { mergeStatic } from './merge.js';
import { tex } from './landmarks.js';
import { box, cyl, beam } from './victoria.js';
import { Obra, Mascara, rnd, dentro, dlinea, corrido, bbox, suelo } from './bloques.js';
import { arbol } from './arboles.js';
import { Lienzo, PALO, auto } from './coomnes.js';
import { ABB_MURO_NO, ABB_MURO_SO, ABB_TANQUES } from './abbdata.js';

export const ABB = { ready: false, tri: 0, group: null, arboles: 0 };
const sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

/* ───────── ejes de la planta: u al oriente a lo largo de la calle 14, v al norte ───────── */
const A0 = [3895, 4415], UX = .93556, UY = -.35319, EU = [UX, UY], EV = [-UY, UX], OE = [-UX, -UY], SU = [UY, -UX];
const S = (u, v) => [A0[0] + UX * u - UY * v, A0[1] + UY * u + UX * v];
const uv = (x, y) => { const dx = x - A0[0], dy = y - A0[1]; return [dx * UX + dy * UY, -dx * UY + dy * UX]; };
const PL = Q => Q.map(q => S(q[0], q[1])), R4 = (u0, v0, u1, v1) => PL([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);

/* calles de alrededor (OpenStreetMap): el eje y cuánto hay de él al borde del andén; ahí no se toca el suelo */
const C14 = [[3896.1, 4535.6], [4034.2, 4482.6], [4083.1, 4463.3]], R14 = 6.1;
const FER = [[3984.2, 4372.4], [3978, 4377.4], [3971.1, 4381.1], [3963.5, 4384.2], [3948.1, 4389.7], [3933.2, 4395.3], [3926.1, 4399], [3919.4, 4403.2], [3911.8, 4409.5], [3905.7, 4415.3], [3901, 4421.9], [3897.8, 4427.8], [3895.8, 4434.9], [3895, 4442.5], [3895, 4453.6], [3895.4, 4488.2], [3896.1, 4535.6]];
const RAM = [[4007.7, 4355.8], [4030.2, 4369.3], [4039.1, 4375.3], [4045.6, 4381], [4052.3, 4387.9], [4056.6, 4394.7], [4060.1, 4401.6], [4083.1, 4463.3]], RV = 6.6;
const FERS = [[3984.2, 4372.4], [3988.1, 4367.4], [3991.6, 4361.5], [3993.7, 4356.7], [3995.7, 4346.6]];

/* ───────── cerramiento, por tramos (u, v), en sentido antihorario desde el suroccidente ───────── */
const F_SO = ABB_MURO_SO.slice().reverse();                                                      /* (1.6, 40.8) … (21.2, 15.4) */
const F_S = [[21.2, 15.4], [29, 10.4], [37, 8], [60, 7], [124, 6.9], [133.5, 9.2], [139.6, 12.6], [142.6, 18]];
const F_E = [[142.6, 18], [143.8, 25], [146.3, 40], [147.6, 55], [148, 72], [148, 105.4]];
const F_PIEDRA = [[148, 105.4], [117.6, 105.9], [112.4, 103.5]];
const PORTON = [[112.4, 103.5], [101.3, 103.5]];
const F_MALLA = [[101.3, 103.5], [101.3, 106.2], [90, 106.4]];
const F_BLOQUE = [[90, 106.4], [8, 106.7]];
const F_VIS = [[.8, 103.6], [-1.6, 103.6], [-1.6, 102.2], [-22.6, 102.2], [-22.6, 93.5], [-19.9, 87.3]];   /* reja de arcos */
const F_NO = ABB_MURO_NO.slice().reverse().concat([[-5.1, 48.2]]);
const PRE = [F_SO, F_S, F_E, F_PIEDRA, PORTON, F_MALLA, F_BLOQUE, [[8, 106.7], [4.2, 106.6], [.8, 106.6]], F_VIS, F_NO, [[-5.1, 48.2], [-4.6, 43], [-2.6, 38.4], [1.3, 35]]].reduce((o, P) => { for (const p of P) { const q = o[o.length - 1]; if (!q || Math.hypot(q[0] - p[0], q[1] - p[1]) > .05) o.push(p); } return o; }, []);
/* el muro del suroccidente arranca donde llega la cerca del patio de tanques: se quita el pico que dejaría el contorno */
{ let k = 0; while (k < PRE.length && !(PRE[k][0] === 2.8)) k++; PRE.splice(0, k); }
const LOTE = PL(PRE), BB = bbox(LOTE, 26);

/* ───────── cotas ───────── */
const ZP = 1430.6;                       /* piso de las naves y de los patios (el IGAC da 1.430,0–1.430,9) */
let zN = null;                           /* cota de la calle 14, por u: el borde norte del predio sale a ella */
function zLot(u, v) {
  const n = zN(u), zb = u > 112 ? lerp(n, Math.max(n, ZP - .3), sm((u - 112) / 7)) : n;
  let z = lerp(ZP, zb, sm((v - 87) / 14)); if (v < 98) z = Math.max(z, lerp(z, ZP + .9, sm((8 - u) / 5) * sm((v - 40) / 8)));
  return z;
}
const lejosDe = (x, y) => Math.min(dlinea(x, y, C14, false) - R14, dlinea(x, y, FER, false) - RV, dlinea(x, y, RAM, false) - RV, dlinea(x, y, FERS, false) - RV);
function nivel(x, y, z, corte) {
  if (x < BB[0] || x > BB[2] || y < BB[1] || y > BB[3]) return z;
  const dr = lejosDe(x, y); if (dr <= 0) return z;
  const q = uv(x, y), dp = dlinea(x, y, LOTE, true);
  if (dentro(x, y, LOTE)) { const zl = zLot(q[0], q[1]); if (!corte) return zl; return dp < 8 && dr < 14 ? Math.min(zl, z) - .3 : zl - .3; }
  if (dp > 25 || q[0] > 154 || q[1] < -14) return z;
  /* por fuera de la cerca, el talud: llega a la cota de la calle justo en el borde del andén */
  const w = 1 - sm(dp / Math.min(dp + dr, 16)), t = lerp(z, zLot(q[0], q[1]), w);
  return corte && t > z ? lerp(z, t, sm(dr / 6)) : t;   /* la malla del terreno va a cuadros de 6 m: que no asome sobre el andén */
}
export function padAbb() {
  const Z = []; for (let u = -40; u <= 160; u += 4) { const p = S(u, 113.2 - (u + 41.6) * .008 - R14 - .3); Z.push(gz(p[0], p[1])); }
  zN = u => { const t = clamp((u + 40) / 4, 0, Z.length - 1.001), i = t | 0; return lerp(Z[i], Z[i + 1], t - i); };
  const pad = { x0: BB[0], y0: BB[1], x1: BB[2], y1: BB[3], top: (x, y, z) => nivel(x, y, z, false), cut: (x, y, z) => nivel(x, y, z, true), calles: true };
  (W.pads = W.pads || []).push(pad); ABB.pad = pad; ABB.S = S; ABB.uv = uv; ABB.zLot = zLot; ABB.lote = LOTE;
}

/* ───────── antes de levantar la ciudad: lo genérico que sobra y la siembra ───────── */
const planta = (u, v, h, esp) => { const p = S(u, v), x = Math.round(p[0] * 2) / 2, y = Math.round(p[1] * 2) / 2; if (lejosDe(x, y) < .4) return; const ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0), key = Math.round(x * 2) + '_' + Math.round(y * 2); W.forceTree = W.forceTree || new Map(); if (!W.forceTree.has(key)) (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); W.forceTree.set(key, { sp: 0, h, m3: 1 }); arbol(x, y, h, esp, null); ABB.arboles++; };
function siembra() {
  const R = rnd(4417), fila = (P, paso, f) => { for (let k = 0; k < P.length - 1; k++) { const L = Math.hypot(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1]), n = Math.max(1, Math.round(L / paso)); for (let i = 0; i < n; i++) f(lerp(P[k][0], P[k + 1][0], (i + .5) / n), lerp(P[k][1], P[k + 1][1], (i + .5) / n)); } };
  /* seto por fuera de la cerca del sur y del oriente, con cayenos */
  fila([[40, 6.2], [60, 5.4], [124, 5.3]], 2.1, (u, v) => planta(u, v, 1.5 + R() * .7, R() < .16 ? 'flor' : 'arbusto'));
  fila([[145.4, 27], [147.6, 40], [148.9, 55], [149.3, 72], [149.3, 103]], 2.2, (u, v) => planta(u, v, 1.3 + R() * .5, R() < .12 ? 'flor' : 'arbusto'));
  for (const [u, v, h] of [[110, 1.5, 6], [97, 2.5, 5], [66, 2.6, 4.5]]) planta(u, v, h, 'almendro');
  planta(30, 6, 5, 'real');
  /* jardín del occidente: arecas y arbustos detrás de la reja, la palma real de los tanques y la esquina de la calle 14 */
  for (const [u, v, h] of [[-16.3, 83], [-15.2, 79.2], [-18.6, 85.4], [-21.4, 90.5], [-14, 75.5]].map(q => [q[0], q[1], 4 + R() * 2.5])) planta(u, v, h, 'plumosa');
  for (const [u, v] of [[-13.6, 73.6], [-17.4, 81.5], [-20.6, 95], [-20.8, 98.5], [-18.4, 100.6], [-13, 100.8], [-8.2, 100.7], [-3.4, 100.7]]) planta(u, v, 1.1 + R() * .7, R() < .5 ? 'flor' : 'arbusto');
  planta(-13.7, 72, 5.4, 'ficus'); planta(-9.5, 65.6, 9.8, 'real'); planta(5.7, 65.5, 12.5, 'real');
  for (const [u, v, h, e] of [[-28.4, 97.5, 8, 'real'], [-30.2, 92, 7, 'plumosa'], [-26.6, 88.5, 6.5, 'plumosa'], [-25.4, 80, 7, 'ficus'], [-22.5, 72, 6, 'mango'], [-11.5, 47, 4.6, 'almendro'], [-9, 39.5, 6.5, 'plumosa'], [-7.6, 36.6, 6, 'plumosa'], [3.6, 23.4, 7.2, 'real'], [12.6, 15.6, 6.5, 'plumosa']]) planta(u, v, h, e);
  /* los árboles grandes del patio oriental y las palmas del talud de la rampa */
  for (const [u, v, h, e] of [[137.5, 30.5, 11, 'mango'], [139.6, 42, 12.5, 'saman'], [138, 50.5, 10.5, 'mango'], [143.4, 36.5, 9.5, 'ficus'], [138.6, 76.5, 12, 'mango'], [143.8, 78.5, 11, 'ficus'], [144.6, 88, 8, 'mango']]) planta(u, v, h, e);
  for (const [u, v] of [[149, 33], [151.2, 47], [151.6, 58], [151.8, 70.5], [151.4, 84], [151.2, 96]]) planta(u, v, 5.5 + R() * 3, R() < .5 ? 'real' : 'plumosa');
}
export function prepAbb() {
  if (!ABB.pad || !W.cellPT || !W.bHide) return;
  const en = (x, y) => x > BB[0] && x < BB[2] && y > BB[1] && y < BB[3] && dentro(x, y, LOTE);
  let nh = 0; for (let b = 0; b < W.nb; b++) if (!W.bHide[b] && en(W.bCx[b], W.bCy[b])) { W.bHide[b] = 1; nh++; }
  ABB.ocultos = nh;
  /* las vías de servicio que entran al predio por el portón de camiones las tiende este módulo, con su rampa hasta el andén */
  const mias = []; if (W.ways) W.ways.forEach((Q, i) => { const n = Q.length / 2; if (n < 2 || Q.rio || !(Q.cls >= 4)) return; let hondo = 0, pg = 99; for (let k = 0; k < n; k++) { const x = Q[k * 2], y = Q[k * 2 + 1]; if (Q.lift && Q.lift[k] > .3) return; pg = Math.min(pg, Math.hypot(x - S(106.9, 103.5)[0], y - S(106.9, 103.5)[1])); if (en(x, y)) hondo = Math.max(hondo, dlinea(x, y, LOTE, true)); else if (lejosDe(x, y) > 3.5) return; } if (hondo < 4 && pg > 4) return; Q.park = 1; mias.push(i); for (const k of ['sinAnden', 'sinPoste', 'sinFarola']) Q[k] = () => true; });
  ABB.vias = mias;
  if (W.junc) for (const J of W.junc) if (en(J.x, J.y)) { J.sinAnden = true; J.plano = true; J.lift = -10; }
  { const prev = W.sinZona; W.sinZona = (x, y) => (prev && prev(x, y)) || en(x, y); }
  const m = new Mascara(BB[0], BB[1], BB[2], BB[3], 2); m.poli(corrido(LOTE, 3), 0); m.poli(PL([[-37, 106], [-31, 86], [-24, 64], [-12, 46], [-18, 87], [-22, 102], [-24, 106]]), 0); m.aplica(); ABB.mask = m;
  if (META.labels) { const L = META.labels; if (!L.some(l => /ABB/.test(l[0]))) { const c = S(62, 56); L.push(['Transformadores ABB', Math.round(c[0]), Math.round(c[1]), 2]); } }
  siembra();
}

/* ───────── materiales ───────── */
function materiales() {
  const R = rnd(1207), DS = THREE.DoubleSide, M = {}, liso = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .7, metalness: 0 }, o || {}));
  const ruido = (c, w, h, n, cols, a) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect(R() * w, R() * h, 1 + R() * (a || 4), 1 + R() * (a || 4)); } };
  const lamina = (base, o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .55, metalness: .1, side: DS, vertexColors: true, map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(0,0,0,.24)'; c.fillRect(x, 0, 2.5, h); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x + 2, 0, 2, h); c.fillStyle = 'rgba(0,0,0,.035)'; c.fillRect(x + 8, 0, 4, h); } ruido(c, w, h, 160, ['rgba(110,110,100,.025)', 'rgba(255,255,255,.04)'], 14); })) }, o || {}));
  const recorte = (w, h, f, o) => { const m = new THREE.MeshStandardMaterial(Object.assign({ roughness: .7, side: DS, alphaTest: .35, map: rep(tex(w, h, (c, a, b) => { c.clearRect(0, 0, a, b); f(c, a, b); })) }, o || {})); m.map.wrapT = THREE.ClampToEdgeWrapping; return m; };
  M.lam = lamina('#eef0ef'); M.cub = lamina('#dcdbd2', { roughness: .65 });      /* lámina de muros y de cubiertas; el color de vértice la matiza */
  /* paneles de fachada de las oficinas: blanco con junta fina (una vuelta, 3 m) */
  M.pan = new THREE.MeshStandardMaterial({ roughness: .6, side: DS, vertexColors: true, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#f3f3f1'; c.fillRect(0, 0, w, h); ruido(c, w, h, 500, ['rgba(90,90,90,.03)', 'rgba(255,255,255,.1)'], 12); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(0, 0, w, 1.5); c.fillRect(0, 0, 1.5, h); c.fillRect(0, h / 2, w, 1.5); })) });
  /* bloque partido de la torre y del muro de la calle 14 (una vuelta, 2,4 m); el color de vértice lo hace piedra o gris oscuro */
  M.bloq = new THREE.MeshStandardMaterial({ roughness: .95, side: DS, vertexColors: true, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#8f8f8f'; c.fillRect(0, 0, w, h); for (let j = 0; j < 12; j++) for (let i = -1; i < 6; i++) { const g = 175 + R() * 60 | 0, x = (i + (j & 1) * .5) * w / 6, y = j * h / 12; c.fillStyle = `rgb(${g},${g},${g})`; c.fillRect(x + 1.5, y + 1.5, w / 6 - 3, h / 12 - 3); for (let k = 0; k < 9; k++) { c.fillStyle = R() < .5 ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.2)'; c.fillRect(x + 2 + R() * 32, y + 2 + R() * 14, 3 + R() * 7, 2 + R() * 3); } } })) });
  /* piedra de río (una vuelta, 2 m) */
  M.canto = new THREE.MeshStandardMaterial({ roughness: .95, side: DS, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#5d5243'; c.fillRect(0, 0, w, h); const C = ['#8f7450', '#a98a60', '#7a644a', '#997c58', '#6e5a43', '#b8996c', '#85745e']; for (let j = 0; j < 14; j++) for (let i = 0; i < 14; i++) { const x = (i + .5 + (j & 1) * .5 + (R() - .5) * .35) * w / 14, y = (j + .5 + (R() - .5) * .3) * h / 14, a = 8 + R() * 3, b = 7.4 + R() * 2.6, t = R() * 3; c.fillStyle = C[(R() * C.length) | 0]; for (const dx of [0, -w]) { c.beginPath(); c.ellipse(x + dx, y, a, b, t, 0, 6.2832); c.fill(); } c.fillStyle = 'rgba(255,255,255,.13)'; c.beginPath(); c.ellipse(x - 2, y - 2, a * .5, b * .4, t, 0, 6.2832); c.fill(); } })) });
  M.conc = new THREE.MeshStandardMaterial({ roughness: .95, side: DS, vertexColors: true, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#b5b2a9'; c.fillRect(0, 0, w, h); ruido(c, w, h, 6000, ['rgba(60,60,55,.1)', 'rgba(235,235,225,.1)']); for (let k = 0; k < 12; k++) { c.fillStyle = 'rgba(50,55,45,' + (.04 + R() * .06) + ')'; c.fillRect(R() * w, 0, 6 + R() * 18, h * (.3 + R() * .7)); } })) });
  /* lámina ondulada galvanizada del tanque de agua: el valle va en horizontal (una vuelta, 1 m de alto) */
  M.galv = new THREE.MeshStandardMaterial({ roughness: .4, metalness: .45, map: rep(tex(128, 128, (c, w, h) => { for (let y = 0; y < h; y++) { const g = 150 + 55 * Math.sin(y / h * 6.2832 * 6) | 0; c.fillStyle = `rgb(${g},${g + 4},${g + 8})`; c.fillRect(0, y, w, 1); } c.fillStyle = 'rgba(40,45,50,.5)'; for (let y = 4; y < h; y += 9) c.fillRect(3, y, 3, 3); })) });
  /* reja de arcos (una vuelta, un vano de 2,6 m con su poste), reja de barrotes, malla, polisombra y concertina */
  const GR = '#565c63';
  M.arcos = recorte(256, 224, (c, w, h) => { c.fillStyle = GR; c.fillRect(0, 0, 20, h); for (let x = 28; x < w; x += 15) c.fillRect(x, 14, 5, h - 14); c.fillRect(0, h - 26, w, 7); c.strokeStyle = GR; c.lineWidth = 7; c.beginPath(); c.arc(w / 2 + 10, h * 1.02, w * .5, Math.PI * 1.2, Math.PI * 1.8); c.stroke(); c.beginPath(); c.arc(w / 2 + 10, -w * .22, w * .5, Math.PI * .2, Math.PI * .8); c.stroke(); });
  M.barr = recorte(128, 128, (c, w, h) => { c.fillStyle = GR; for (let x = 2; x < w; x += 12.8) c.fillRect(x, 4, 5, h - 4); c.fillRect(0, 2, w, 8); c.fillRect(0, h * .62, w, 6); c.fillRect(0, h - 10, w, 8); });
  const rombos = (c, w, h, y0, col) => { c.strokeStyle = col; c.lineWidth = 1.6; for (let x = -h; x < w + h; x += 16) { c.beginPath(); c.moveTo(x, y0); c.lineTo(x + (h - y0), h); c.moveTo(x, y0); c.lineTo(x - (h - y0), h); c.stroke(); } };
  M.malla = recorte(256, 192, (c, w, h) => { rombos(c, w, h, 26, '#7c838a'); c.fillStyle = GR; c.fillRect(0, 26, w, 4); c.fillRect(0, 6, w, 2.5); c.fillRect(0, 15, w, 2.5); c.fillRect(0, 0, 11, h); }, { alphaTest: .3 });
  M.poli = recorte(256, 192, (c, w, h) => { rombos(c, w, h, 26, '#7c838a'); c.fillStyle = '#23262a'; c.beginPath(); c.moveTo(0, 62); c.quadraticCurveTo(w / 2, 78, w, 62); c.lineTo(w, h); c.lineTo(0, h); c.fill(); c.fillStyle = 'rgba(255,255,255,.05)'; for (let x = 10; x < w; x += 23) c.fillRect(x, 80, 7, h); c.fillStyle = GR; c.fillRect(0, 26, w, 4); c.fillRect(0, 6, w, 2.5); c.fillRect(0, 15, w, 2.5); c.fillRect(0, 0, 11, h); }, { alphaTest: .3 });
  M.puas = recorte(256, 64, (c, w, h) => { c.strokeStyle = '#a9aeb2'; c.lineWidth = 2.2; for (let x = 0; x <= w; x += 21.33) for (const s of [0, 9]) { c.beginPath(); c.ellipse(x + s, h / 2, 17, h * .44, 0, 0, 6.2832); c.stroke(); } c.fillStyle = '#8b9196'; c.fillRect(0, h * .3, w, 2); c.fillRect(0, h * .7, w, 2); }, { alphaTest: .3, metalness: .4 });
  M.baran = recorte(128, 64, (c, w, h) => { c.fillStyle = '#fff'; for (let x = 0; x < w; x += 64) c.fillRect(x, 0, 4, h); c.fillRect(0, 0, w, 5); c.fillRect(0, h * .5, w, 4); }, { vertexColors: true });
  /* paneles solares inclinados de la nave solar, con el domo claro entre cada cuatro (una vuelta, 2,3 × 2,3 m) */
  M.sol = new THREE.MeshStandardMaterial({ roughness: .35, metalness: .25, map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#232c36'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(140,160,185,.3)'; for (let x = 0; x < w; x += 16) c.fillRect(x, 0, 1, h); for (let y = 0; y < h; y += 16) c.fillRect(0, y, w, 1); c.fillStyle = '#b9bfc2'; c.fillRect(0, 0, 3, h); c.fillRect(0, h / 2, w, 2.5); c.fillStyle = '#11161b'; c.fillRect(0, h - 9, w, 9); c.fillStyle = '#dfe3e3'; c.beginPath(); c.arc(w - 9, h - 14, 7, 0, 6.2832); c.fill(); })) });
  M.pasto = new THREE.MeshStandardMaterial({ roughness: .95, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -3, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#5a8c42'; c.fillRect(0, 0, w, h); ruido(c, w, h, 7000, ['rgba(30,70,25,.22)', 'rgba(160,190,90,.16)', 'rgba(110,90,50,.08)']); })) });
  M.lad = new THREE.MeshStandardMaterial({ roughness: .9, side: DS, map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#b8a896'; c.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { c.fillStyle = ['#a65a3e', '#9a5038', '#b06546'][(R() * 3) | 0]; c.fillRect((i + (j & 1) * .5) * 32 + 1, j * 16 + 1, 30, 14); } })) });
  M.guac = new THREE.MeshStandardMaterial({ roughness: .9, map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#5a4227'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 21.4) { c.fillStyle = ['#b98f58', '#a97f4a', '#c59c66'][(R() * 3) | 0]; c.fillRect(0, y + 2, w, 17); } c.fillStyle = '#9b7444'; for (const x of [4, 58, 112]) c.fillRect(x, 0, 12, h); })) });
  M.aleta = new THREE.MeshStandardMaterial({ roughness: .5, metalness: .2, map: rep(tex(64, 16, (c, w, h) => { c.fillStyle = '#4c5255'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { c.fillStyle = '#a4acae'; c.fillRect(x, 0, 4.5, h); } })) });
  M.bla = liso(0xf0f0ec, { side: DS }); M.gra = liso(0x565c63, { roughness: .6, side: DS }); M.caja = liso(0x6a7480, { roughness: .55, side: DS }); M.rojo = liso(0xc62026, { roughness: .5, side: DS }); M.azul = liso(0x1f4a86, { roughness: .5, metalness: .2, side: DS });
  M.ama = liso(0xe6b016, { roughness: .5 }); M.neg = liso(0x1d2024, { roughness: .6, side: DS }); M.trafo = liso(0x9aa3a5, { roughness: .45, metalness: .25 }); M.porc = liso(0x6e3f2c, { roughness: .3 }); M.gal = liso(0xb4b9bc, { roughness: .4, metalness: .45 }); M.verdeT = liso(0x86a08a, { roughness: .5 });
  M.lona = liso(0xecebe4, { roughness: .8, side: DS }); M.ptf = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .45, metalness: .2, side: DS }); M.cian = liso(0x2470a8, { roughness: .5 });
  M.pintura = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .4, metalness: .25, side: DS });
  M.pinta = new THREE.MeshStandardMaterial({ color: 0xd9b422, roughness: .85, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  return M;
}
/* ventanas, puertas y rótulos: calcas a su tamaño, con su luz de noche */
function calcas() {
  const A = new Lienzo(2048, 1024), R = rnd(88), LZ = ['#ffe2b4', '#e6eeff', '#ffd9a0'];
  const vid = (d, x, y, a, b, l) => { d.grad(x, y, a, b, '#1d2730', '#3d4d58'); d.r(x + a * .1, y + b * .1, a * .16, b * .8, 'rgba(255,255,255,.06)'); if (l) d.luz(x, y, a, b, l); };
  const banda = (d, n, marco, l) => { const a = d.Wm, b = d.Hm; d.r(0, 0, a, b, marco); const p = (a - .06 * (n + 1)) / n; for (let k = 0; k < n; k++) vid(d, .06 + k * (p + .06), .06, p, b - .12, l && (k + l) % 3 ? LZ[(k + l) % 3] : 0); };
  const letra = (d, t, x, y, h, col, luz) => { d.texto(t, x, y, h, col, '700', PALO); const e = d.e; e.fillStyle = luz; e.textAlign = 'center'; e.textBaseline = 'alphabetic'; e.font = d.c.font; e.fillText(t, d.X(x), d.Y(y)); };
  A.add('hit', 6.6, 1.5, 70, d => letra(d, 'HITACHI', 3.3, .22, 1.42, '#454d56', '#aeb8c4'));
  A.add('hitB', 4.6, 1.05, 90, d => letra(d, 'HITACHI', 2.3, .16, .98, '#f4f4f2', '#ffffff'));
  A.add('hen', 7.2, 1.3, 70, d => letra(d, 'Hitachi Energy', 3.6, .34, .96, '#c4242a', '#ff4a40'));
  A.add('valla', 7, 4, 60, d => { d.r(0, 0, 7, 4, '#f3f3f0'); d.luz(0, 0, 7, 4, '#8d8d88'); letra(d, 'HITACHI', 3.5, 1.5, 1.4, '#454d56', '#30353b'); });
  /* oficinas: paño de dos filas del cajón, bandas, vestíbulo de vidrio y ventanitas */
  for (const l of [1, 2]) A.add('of' + l, 3.7, 2.1, 70, d => { banda(d, 2, '#d9dcdd', l); d.rr(0, 1.35, 3.7, .06, '#d9dcdd'); });
  A.add('bw', 4.2, 1.9, 60, d => banda(d, 4, '#c9cdce', 1)); A.add('bw2', 4.2, 1.9, 60, d => banda(d, 4, '#c9cdce', 0));
  A.add('atrio', 4.4, 8.4, 60, d => { d.r(0, 0, 4.4, 8.4, '#e8eaea'); for (let j = 0; j < 6; j++) for (let i = 0; i < 2; i++) { d.grad(.06 + i * 2.17, .06 + j * 1.39, 2.1, 1.32, '#5f767f', '#93a7ab'); d.luz(.06 + i * 2.17, .06 + j * 1.39, 2.1, 1.32, '#ffe9c4'); } for (let k = 0; k < 11; k++) d.linea(.5 + k * .3, 2.6 + k * .2, .8 + k * .3, 2.8 + k * .2, '#e9ecec', .05); d.r(2.3, 0, 1.5, 2.3, '#22303a'); d.luz(2.3, 0, 1.5, 2.3, '#fff2d8'); });
  A.add('vent', .7, .7, 60, d => { d.r(0, 0, .7, .7, '#9aa1a6'); vid(d, .07, .07, .56, .56); });
  /* naves: ventana de marco rojo, persianas del alero, puertas y portones */
  for (const l of [1, 2]) A.add('vr' + l, 4.4, 2.2, 60, d => { d.r(0, 0, 4.4, 2.2, '#c62026'); d.rr(0, 0, 4.4, 1.75, '#e4e6e6'); for (let k = 0; k < 4; k++) vid(d, .06 + k * 1.085, .06, 1.02, 1.62, (k + l) % 3 ? LZ[(k + l) % 3] : 0); });
  A.add('lou', 3, 1.3, 60, d => { d.r(0, 0, 3, 1.3, '#dfe1e0'); for (let k = 0; k < 4; k++) { vid(d, .05 + k * .74, .08, .68, 1.14, k & 1 ? '#c9d6ea' : 0); d.r(.05 + k * .74, .62, .68, .05, 'rgba(220,225,228,.6)'); } });
  A.add('reji', 3, 1, 50, d => { d.r(0, 0, 3, 1, '#5e666c'); for (let y = .06; y < .96; y += .15) { d.r(.05, y, 2.9, .08, '#a7aeb1'); } });
  A.add('bandaN', 5, 1.4, 60, d => banda(d, 5, '#d5d8d8', 2));
  A.add('pAzul', 2, 2.8, 60, d => { d.r(0, 0, 2, 2.8, '#1c4a94'); d.r(.98, 0, .04, 2.8, '#0f2c5c'); for (const x of [.15, 1.12]) for (const y of [.2, 1.5]) d.r(x, y, .73, 1.1, '#2a60b4'); });
  const porton = col => d => { d.r(0, 0, d.Wm, d.Hm, col); for (let y = 0; y < d.Hm; y += .22) d.r(0, y, d.Wm, .04, 'rgba(0,0,0,.22)'); d.r(0, 0, d.Wm, .1, '#1c1f22'); };
  A.add('portA', 5, 4.4, 40, porton('#1f56a8')); A.add('portG', 5, 4.6, 40, porton('#a9b0b3'));
  A.add('abierto', 5, 4.6, 40, d => { d.grad(0, 0, 5, 4.6, '#0f1315', '#23292c'); d.luz(0, 0, 5, 4.6, '#6d5c3c'); d.luz(.4, 3.6, 1.2, .2, '#fff0cc'); d.luz(3, 3.6, 1.2, .2, '#fff0cc'); d.r(.7, .1, 1.5, 1.7, '#596164'); d.r(2.9, .1, 1.3, 1.2, '#59503d'); });
  A.add('pta', 1.1, 2.2, 60, d => { d.r(0, 0, 1.1, 2.2, '#cdd1d2'); d.r(.07, 0, .96, 2.1, '#79828a'); d.r(.82, 1, .08, .08, '#e0e0da'); });
  A.add('diez', .6, .8, 90, d => { d.r(0, 0, .6, .8, '#f3f3ef'); d.aro(.3, .48, .2, '#c62026', .05); d.texto('10', .3, .39, .22, '#1d2024', '700', PALO); d.texto('km/h', .3, .1, .11, '#1d2024', '700', PALO); });
  A.add('casetaV', 3, 1, 60, d => { d.r(0, 0, 3, 1, '#dcdfe0'); for (let k = 0; k < 3; k++) vid(d, .05 + k * .985, .05, .93, .9, '#fff0cc'); });
  return A;
}

/* ───────── la obra ───────── */
export function buildAbb() {
  if (!ABB.pad || !ABB.mask) return;
  const O = new Obra('abb'), P = new Obra('abb-menudo'), M = materiales(), A = calcas(), cal = A.mat(.9), SL = O.S, R = rnd(3105), LUCES = []; TRK.nightMats = (TRK.nightMats || []).concat([cal]);
  P.M = O.M; const Bc = O.buf(cal, false), Bl = O.buf(M.lam), Bt = O.buf(M.cub), Bp = O.buf(M.pan), Bs = O.buf(M.sol, false), Bb = O.buf(M.bloq), Bk = O.buf(M.conc);
  const p3 = (p, z) => [p[0], p[1], z], q3 = (u, v, z) => p3(S(u, v), z), zs = (u, v) => { const p = S(u, v); return suelo(p[0], p[1]); };
  const DIR = { N: EV, S: SU, E: EU, O: OE }, BL = [1, 1, 1], PIE = [.5, .45, .37], GRO = [.36, .38, .41], CRE = [.84, .82, .76];
  const caj = (G2, u, v, z, a, b, h, mat, cast, dir) => box(G2.parts, S(u, v), z, a, b, h, dir || EU, mat, cast);
  /* calca k sobre un muro que mira a dir, centrada en (u, v) */
  const pega = (k, u, v, d, w, h, z, s) => { const n = DIR[d], c = S(u, v), dx = -n[1], dy = n[0], e = s || .05, a = [c[0] + n[0] * e - dx * w / 2, c[1] + n[1] * e - dy * w / 2], b = [c[0] + n[0] * e + dx * w / 2, c[1] + n[1] * e + dy * w / 2]; Bc.quad(p3(a, z), p3(b, z), p3(b, z + h), p3(a, z + h), A.uv(k)); };
  const hilera = (ks, a, b, fijo, d, n, w, h, z) => { for (let i = 0; i < n; i++) { const t = lerp(a, b, (i + .5) / n), k = Array.isArray(ks) ? ks[i % ks.length] : ks; if (d === 'N' || d === 'S') pega(k, t, fijo, d, w, h, z); else pega(k, fijo, t, d, w, h, z); } };
  /* cuerpo de planta poligonal (u, v, antihorario): muros hasta zf(u, v) y cubierta de lámina con la costura a lo largo de v (o de u) */
  const cuerpo = (Q, zf, o) => { o = o || {}; const B = o.B || Bl, k = o.k || 2.4, n = Q.length, col = o.col || BL, sin = o.sin || [];
    for (let i = 0; i < n; i++) { if (sin.includes(i)) continue; const a = Q[i], b = Q[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), z0 = o.z0 !== undefined ? o.z0 : Math.min(zs(a[0], a[1]), zs(b[0], b[1]), zs((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) - .7, za = zf(a[0], a[1]) + (o.pp || 0), zb = zf(b[0], b[1]) + (o.pp || 0); B.quad(q3(a[0], a[1], z0), q3(b[0], b[1], z0), q3(b[0], b[1], zb), q3(a[0], a[1], za), [0, z0 / k, L / k, z0 / k, L / k, zb / k, 0, za / k], col); }
    if (o.techo === false) return; const V = Q.map(q => new THREE.Vector2(q[0], q[1])), ct = o.ct || CRE; for (const f of THREE.ShapeUtils.triangulateShape(V, [])) { let [a, b, c] = f.map(j => Q[j]); if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) [b, c] = [c, b]; const t = q => (o.costU ? [q[1] / 2.4, q[0] / 2.4] : [q[0] / 2.4, q[1] / 2.4]); Bt.tri(...[a, b, c].map(q => q3(q[0], q[1], zf(q[0], q[1]) - (o.hund || 0))), [...t(a), ...t(b), ...t(c)], ct); } };
  const rect = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  /* remate por el borde alto de una planta */
  const remate = (Q, zf, h, mat, w, ab) => { const n = Q.length; for (let i = 0; i < (ab ? n - 1 : n); i++) { const a = Q[i], b = Q[(i + 1) % n]; beam(O.parts, q3(a[0], a[1], zf(a[0], a[1]) + h / 2), q3(b[0], b[1], zf(b[0], b[1]) + h / 2), w || .2, h, mat, false); } };
  const panel = (u0, v0, u1, v1, zf, tu, tv) => { const d = .16, e = q => q3(q[0], q[1], zf(q[0], q[1]) + d); Bs.quad(e([u0, v0]), e([u1, v0]), e([u1, v1]), e([u0, v1]), [0, 0, (u1 - u0) / tu, 0, (u1 - u0) / tu, (v1 - v0) / tv, 0, (v1 - v0) / tv]); };
  const tumba = (G2, p, z, r, L, dir, mat, seg) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, seg || 12), mat); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dir[0], 0, -dir[1])); m.position.set(p[0], z, -p[1]); m.castShadow = true; m.receiveShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; G2.parts.add(m); };
  /* faja vertical recortada (rejas, mallas, barandas) sobre una línea: t metros por vuelta; zf: cota del pie */
  const faja = (G2, mat, Q, h, t, zf, col) => { const B = G2.buf(mat, false); let sr = 0; for (let k = 0; k < Q.length - 1; k++) { const a = Q[k], b = Q[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 5)), l = L / n; for (let i = 0; i < n; i++) { const p = [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)], q = [lerp(a[0], b[0], (i + 1) / n), lerp(a[1], b[1], (i + 1) / n)], zp = zf(p), zq = zf(q); B.quad(q3(p[0], p[1], zp), q3(q[0], q[1], zq), q3(q[0], q[1], zq + h), q3(p[0], p[1], zp + h), [sr / t, 0, (sr + l) / t, 0, (sr + l) / t, 1, sr / t, 1], col); sr += l; } } };
  /* cota alta y baja del suelo a los dos lados de un punto del cerramiento */
  const alr = q => [zs(q[0] + .8, q[1]), zs(q[0] - .8, q[1]), zs(q[0], q[1] + .8), zs(q[0], q[1] - .8)], alto = q => Math.max(...alr(q)), bajo = q => Math.min(...alr(q));
  const muro = (B, Q, h, th, tile, col, sobre) => { for (let k = 0; k < Q.length - 1; k++) { const a = Q[k], b = Q[k + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5)); for (let i = 0; i < n; i++) { const p = [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)], q = [lerp(a[0], b[0], (i + 1) / n), lerp(a[1], b[1], (i + 1) / n)]; B.wall(S(p[0], p[1]), S(q[0], q[1]), alto(p) + h, alto(q) + h, (sobre ? alto(p) + sobre : bajo(p) - .6), (sobre ? alto(q) + sobre : bajo(q) - .6), th, tile, col); } } };

  /* ── 1. suelos ── */
  O.losa(LOTE, null, .04, SL.con, 6, null, 5);
  const losa = (Q, dz, mat, t) => O.losa(PL(Q), null, dz, mat, t || 4, null, 4);
  losa([[113.5, 88.5], [147.5, 88.5], [147.6, 104.9], [118, 105.2], [113.5, 103.2]], .1, SL.tie, 5); losa([[125, 23.5], [142.8, 23.5], [145.6, 40], [147, 55], [147.5, 87.5], [130, 87.5], [130, 69], [125, 69]], .1, SL.tie, 5);
  losa([[134, 24.5], [142.8, 24.5], [145.6, 40], [147, 55], [147.5, 87.5], [139, 87.5], [139, 62], [134, 48]], .16, M.pasto);
  losa([[-19.5, 87.2], [-16.5, 80], [-13.4, 70.8], [-11.2, 65.2], [-9, 66.6], [-12, 66.8], [-12, 87.1]], .1, M.pasto); losa([[-22.3, 93.5], [-20.3, 88.6], [-20.3, 98.8], [-.6, 98.8], [-.6, 101.9], [-22.3, 101.9]], .1, M.pasto);
  losa([[3.2, 32.8], [8, 27.2], [21, 16], [29, 11], [30.8, 10.2], [30.8, 13], [26, 13.2], [26, 16.6], [19.6, 16.6], [3.6, 31.8]], .1, M.pasto);
  /* parqueadero de visitantes, por fuera de la reja */
  losa([[-25, 102.6], [-1.8, 102.6], [-1.8, 103.9], [.6, 103.9], [.6, 106.9], [-25, 107]], .08, SL.con); losa([[-25, 107], [.6, 106.9], [.6, 107.4], [-25, 107.5]], .11, M.lad, 1);
  losa([[101.4, 103.5], [112.4, 103.5], [113.6, 104.1], [114.4, 106.8], [100.9, 106.9], [101.4, 105]], .1, SL.con); losa([[.9, 106.3], [8, 106.3], [8.3, 106.9], [.7, 106.9]], .1, SL.con);
  { const Bpi = O.bs(M.pinta), ray = (u0, v0, u1, v1) => { const e = (u, v) => q3(u, v, zs(u, v) + .13); Bpi.quad(e(u0, v0), e(u1, v0), e(u1, v1), e(u0, v1)); }; for (let i = 0; i <= 9; i++) ray(-24.8 + i * 2.5, 102.7, -24.68 + i * 2.5, 106.8);
    for (let i = 0; i < 9; i++) if (i !== 5) { const p = S(-23.5 + i * 2.5, 104.9); auto(P, M, p, R() < .75 ? SU : EV, [4, 0, 1, 5, 2, 0, 3, 1, 0][i], suelo(p[0], p[1]) + .08); }
    for (let k = 0; k < 12; k++) { ray(101.8 + k * .85, 99.6, 102.2 + k * .85, 100.8); } ray(104, 88.2, 104.12, 99); ray(109.5, 88.2, 109.62, 99); }

  /* ── 2. oficinas ── */
  const ZO = 1443.6, zo = () => ZO;
  { const Q = [[-11.8, 66.8], [-3, 66.8], [-3, 69.7], [3.7, 69.7], [3.7, 98.3], [-14, 98.3], [-14, 87.3], [-11.8, 87.3]];
    cuerpo(Q, zo, { B: Bp, k: 3, pp: .1, hund: .5, ct: [.86, .86, .84] }); cuerpo([[-14, 92], [-14, 87.3], [-13.9, 87.3], [-13.9, 92]], zo, { techo: false, B: Bp, k: 3 });
    cuerpo(rect(-19.5, 87.3, -14, 92), () => ZO - .5, { B: Bp, k: 3, col: [.42, .46, .52], pp: .3, hund: 0, ct: [.8, .8, .8], sin: [1] });
    remate(Q, () => ZO + .1, .16, M.rojo, .24); remate(rect(-19.5, 87.3, -14, 92), () => ZO - .2, .16, M.rojo, .24);
    /* torre de bloque de piedra con el rótulo */
    cuerpo(rect(-20, 92, -14, 98.6), () => 1445.1, { B: Bb, k: 2.4, col: PIE, hund: .4 }); remate(rect(-20, 92, -14, 98.6), () => 1445.1, .12, M.rojo, .24);
    pega('hitB', -17, 98.6, 'N', 4.6, 1.05, 1443.3); pega('hen', -17, 98.6, 'N', 5, .9, 1441.7); pega('hitB', -20, 95.3, 'O', 4.6, 1.05, 1443.3); pega('hen', -20, 95.3, 'O', 5, .9, 1441.7);
    caj(O, -20.1, 92.35, 1433.6, .16, .7, 7.6, M.neg, false); cyl(O.parts, S(-19, 93), 1445, .04, .04, 1.5, O.M.poste, 6, false);
    /* norte: receso con sus ventanas, cajón gris de remate rojo sobre la planta baja en sombra, pórtico y vestíbulo de vidrio */
    pega('bw', -12.2, 98.3, 'N', 3.2, 2.1, 1439.3); pega('vent', -12.6, 98.3, 'N', .7, .7, 1437); pega('vent', -12.6, 98.3, 'N', .7, .7, 1434.8);
    caj(O, -5.4, 98.95, 1435.4, 10.4, 1.5, 7.2, M.caja); caj(O, -4.7, 99, 1442.6, 12.6, 1.9, .3, M.caja); remate(rect(-11.02, 98.3, 1.62, 99.97), () => 1442.62, .3, M.rojo, .06); caj(O, 1.2, 99, 1442, 1.6, 1.6, .6, M.caja);
    for (const z of [1436.3, 1439.4]) hilera(['of1', 'of2'], -9.8, -1.2, 99.7, 'N', 2, 4.1, 2.35, z);
    pega('bandaN', -6, 98.3, 'N', 7.5, 1.6, 1432.6); for (const u of [-.3, 3.6]) caj(O, u, 98.85, 1430.8, .5, 1.1, 11.2, M.bla);
    pega('atrio', 1.7, 98.3, 'N', 3.3, 9.6, 1431.7); caj(O, 1.7, 99.4, 1434.4, 4.2, 2.2, .16, M.gra, false);
    /* occidente: banda gris de la torre, bandas de ventanas, balcón rojo y paño ciego */
    for (const z of [1434.4, 1437.5, 1440.4]) pega('bw2', -19.5, 89.6, 'O', 3.7, 1.7, z);
    pega('bw', -11.8, 77.3, 'O', 6.2, 2.3, 1439.3); pega('bw2', -11.8, 77.3, 'O', 6.2, 2.1, 1434.9); pega('bw2', -11.8, 83.9, 'O', 5, 2.2, 1439.3);
    caj(O, -12.7, 83.6, 1433.2, 2, 5.2, 4.3, M.rojo); pega('bw', -13.7, 83.6, 'O', 3.8, 2, 1434.5); caj(O, -12.7, 83.6, 1431, 1.8, 5, 2.2, M.gra);
    faja(O, M.baran, [[-13.6, 86.1], [-13.6, 81.1], [-11.9, 81.1]], 1, 1.6, () => 1437.5, [.3, .32, .35]);
    /* oriente: franja roja con sus puertas y la escalerilla */
    caj(O, 3.74, 80, 1431.2, .1, 4.4, 10.4, M.rojo, false); for (const z of [1431.7, 1434.6, 1438]) pega('pta', 3.8, 80.8, 'E', 1.1, 2.2, z); hilera('bw2', 83.5, 97, 3.7, 'E', 3, 3, 1.4, 1438.6); hilera('bw2', 70, 77, 3.7, 'E', 2, 3, 1.4, 1438.6);
    caj(O, 4.6, 80.4, 1434.45, 1.7, 2.6, .12, M.gra, false); faja(O, M.baran, [[5.4, 79.1], [5.4, 81.7]], 1, 1.6, () => 1434.55, [.3, .32, .35]); beam(O.parts, q3(4.9, 81.7, 1434.4), q3(4.9, 86, 1431.6), .8, .12, M.gra, false);
    /* sur: la escalera de acero en su hueco, bajo la losa del techo */
    caj(O, .35, 68.25, ZO - .7, 6.7, 2.9, .8, M.bla); for (const u of [-2.8, 3.5]) caj(O, u, 67, 1430.8, .22, .22, ZO - 1431.5, M.gra); pega('pta', .5, 69.7, 'S', 1.1, 2.2, 1434.9); pega('pta', .5, 69.7, 'S', 1.1, 2.2, 1438.3); caj(O, 2.3, 69.66, 1431.4, 1.6, .1, 10, M.rojo, false);
    [[1431.5, 1434.8], [1434.8, 1438.2]].forEach(([a, b], k) => { const s = k ? -1 : 1, um = .35 + 2.3 * s, zm = (a + b) / 2; caj(O, um + .5 * s, 68.2, zm, 1.2, 2.6, .1, M.gra, false); caj(O, .35 - 2.6 * s, 69, b, 1.4, 1.3, .1, M.gra, false); beam(O.parts, q3(.35 - 2.1 * s, 67.5, a), q3(um, 67.5, zm), 1.1, .16, M.gra); beam(O.parts, q3(um, 68.9, zm), q3(.35 - 2.1 * s, 68.9, b), 1.1, .16, M.gra); beam(O.parts, q3(.35 - 2.1 * s, 66.95, a + 1), q3(um, 66.95, zm + 1), .05, .05, M.rojo, false); beam(O.parts, q3(um, 66.95, zm + 1), q3(.35 - 2.1 * s, 66.95, b + 1), .05, .05, M.rojo, false); });
    for (const [u, v] of [[-8, 76], [-8, 82], [-3, 90], [-8.5, 91]]) { caj(O, u, v, ZO - .5, 1.6, 1, 1, O.M.blanco); } }

  /* ── 3. naves del occidente ── */
  const zAlta = u => 1447.8 + (u - 26) * .025, ALTA = rect(26, 13.4, 49.5, 96.2);
  cuerpo(ALTA, zAlta, { pp: .25, ct: [1.06, 1.07, 1.07] }); remate(ALTA, u => zAlta(u) + .2, .12, M.gal, .3);
  { /* la franja de persianas del alero, con paños rojos, al occidente y al sur */
    const z = 1446.2; for (let k = 0; k < 12; k++) { const v = 15.6 + k * 3.7; if (k % 4 === 0) caj(O, 25.97, v, z, .12, 1.5, 1.35, M.rojo, false); else pega('lou', 26, v, 'O', 3.5, 1.3, z); }
    beam(O.parts, q3(25.6, 14, z + 1.45), q3(25.6, 59.6, z + 1.45), .9, .08, M.gal, false);
    for (let k = 0; k < 6; k++) { const u = 28 + k * 3.85; if (k === 0 || k === 5) caj(O, u, 13.37, z, 1.5, .12, 1.35, M.rojo, false); else pega('lou', u, 13.4, 'S', 3.5, 1.3, z); } beam(O.parts, q3(26.4, 13, z + 1.45), q3(49.2, 13, z + 1.45), .9, .08, M.gal, false);
    hilera('reji', 38, 49, 13.4, 'S', 3, 3.6, 1, 1441.4); beam(O.parts, q3(38, 13.1, 1442.5), q3(49, 13.1, 1442.5), .7, .07, M.gal, false);
    pega('hit', 30.3, 13.4, 'S', 5, 1.15, 1444.7, .08); pega('hen', 30.3, 13.4, 'S', 5.4, .98, 1443.2, .08);
    pega('hit', 49.5, 91, 'E', 5.6, 1.25, 1445.4, .08); pega('hen', 49.5, 91, 'E', 6, 1.08, 1443.7, .08);
    /* escalera de gato con su jaula */
    for (const s of [-.25, .25]) beam(O.parts, q3(34.6 + s, 13.1, 1431), q3(34.6 + s, 13.1, 1449), .05, .05, M.neg, false); for (let q = 1431.5; q < 1448.8; q += .6) caj(O, 34.6, 13.1, q, .5, .04, .04, M.neg, false); for (let q = 1434; q < 1448.8; q += 1.6) { caj(O, 34.6, 12.45, q, .8, .04, .06, M.neg, false); for (const s of [-.4, .4]) caj(O, 34.6 + s, 12.78, q, .04, .66, .06, M.neg, false); } caj(O, 34.6, 12.7, 1440.8, 1.1, 1, .08, M.neg, false);
    caj(O, 38, 96.75, 1440, 21, 1.1, .14, M.gal); for (let u = 29; u < 48; u += 3) beam(O.parts, q3(u, 96.2, 1439.2), q3(u, 97.2, 1440), .06, .06, M.gal, false); caj(O, 35, 96.7, 1440.5, 14, .22, .22, M.gal, false);
    for (const [u0, v0, u1, v1] of [[27, 52, 32.5, 76.2], [27, 77.6, 32.5, 89], [34, 58, 41.5, 76.2], [34, 77.6, 41.5, 89], [42.6, 62, 46.4, 76.2], [42.6, 77.6, 46.4, 89]]) panel(u0, v0, u1, v1, zAlta, 1.1, 2.3); }
  { const zf = u => lerp(1437.3, 1439.5, (u - 4) / 22), Q = [[4, 32.8], [20, 17], [26, 17], [26, 60], [8.4, 60], [8.4, 45], [4, 45]];
    cuerpo(Q, zf, { sin: [2], costU: 1, ct: [.84, .82, .76] }); pega('portA', 23, 17, 'S', 4.4, 3.6, ZP); hilera('reji', 24, 40, 4, 'O', 0, 3, .8, 1434.4); for (const v of [35.5, 39, 42.5]) pega('reji', 4, v, 'O', 2.8, .8, 1434.3); for (const v of [48, 52, 56]) pega('reji', 8.4, v, 'O', 3, .8, 1434.3);
    for (const [u, v, h, r] of [[15, 47, 8.2, .32], [20.5, 40, 5.4, .2]]) { cyl(O.parts, S(u, v), zf(u) - .2, r, r, h, M.neg, 10); cyl(O.parts, S(u, v), zf(u) + h, r * 1.5, r * 1.2, .35, M.neg, 10); } for (const [u, v] of [[18, 33], [12, 53], [22, 27]]) { cyl(O.parts, S(u, v), zf(u) - .1, .7, .7, .8, M.gal, 12); cyl(O.parts, S(u, v), zf(u) + .7, 1, .3, .5, M.gal, 12); } }
  { const zf = u => lerp(1448.3, 1447.2, (u - 12) / 14), Q = rect(12, 60, 26, 84); cuerpo(Q, zf, { sin: [1], costU: 1 }); for (const [a, b] of [[80, 83], [73.5, 79], [67.5, 72.5], [60.7, 66]]) panel(13.9, a, 25.6, b, zf, 1.1, 2.6);
    hilera('lou', 62, 82, 12, 'O', 2, 3.4, 1.3, 1446.2); hilera('reji', 61, 83, 12, 'O', 4, 3.2, .9, 1435); pega('portG', 12, 72, 'O', 4, 4.2, ZP + .1); }
  /* bloque de la puerta azul y la fila de anexos de la calle 14 */
  { const zf = v => 1440.2 - (v - 86) * .04; cuerpo(rect(8.7, 86, 20, 100.4), (u, v) => zf(v), { ct: [.86, .84, .78] }); pega('pAzul', 14.4, 100.4, 'N', 2, 2.8, 1436.7); caj(O, 17.4, 100.35, ZO - 6.8, 5.6, .14, 2.7, M.bla, false);
    const za = (u, v) => 1436.75 - Math.max(0, v - 97) * .03; cuerpo(rect(10, 97, 30, 104.9), za, { ct: CRE }); cuerpo(rect(30, 97.4, 50.4, 104.7), (u, v) => za(u, v) - .25, { sin: [3], ct: [1.04, 1.04, 1.03] });
    hilera('bandaN', 11, 29.6, 104.9, 'N', 3, 5.2, 1.4, 1434.2); hilera('bandaN', 31, 49.6, 104.7, 'N', 3, 5.2, 1.4, 1434.1);
    for (const [a, b, v] of [[10.6, 29.6, 105], [31, 49.8, 104.8]]) beam(O.parts, q3(a, v + .45, 1435.9), q3(b, v + .45, 1435.9), 1, .07, M.gal, false);
    for (const [u, v] of [[24, 100], [27, 100], [34, 101], [44, 100.4]]) caj(O, u, v, za(u, v), 1.3, .9, .9, O.M.blanco); caj(O, 47, 105.8, 1431, 6.4, 1.9, 3.1, M.bla); pega('abierto', 50.4, 101, 'E', 4.6, 4.2, zs(51.4, 101)); pega('reji', 8.7, 93, 'O', 4, .9, 1436.6);
    cuerpo(rect(32, 10.4, 41, 13.4), (u, v) => 1433.6 + (v - 10.4) * .16, { sin: [2] }); }

  /* ── 4. nave solar, cuerpo de ventanas rojas y bloques del oriente ── */
  { const zf = (u, v) => lerp(1443.5, 1444.3, (v - 45) / 33), Q = rect(49.5, 45, 109.5, 78); cuerpo(Q, zf, { sin: [3], ct: [1.04, 1.05, 1.05] }); remate(Q, (u, v) => zf(u, v) - .02, .1, M.gal, .3);
    for (const [a, b] of [[45.8, 59], [61.6, 75.4]]) for (const [c, d] of [[54, 67], [68.4, 108.4]]) panel(c, a, d, b, zf, 2.3, 2.3);
    pega('hit', 104.8, 78, 'N', 6.6, 1.5, 1442.2, .08); pega('hen', 104.6, 78, 'N', 7.2, 1.3, 1440.1, .08);
    for (let k = 0; k < 9; k++) { const u = 54 + k * 5; pega('lou', u, 78, 'N', 4.6, 1.2, 1440.1); if (k % 3 === 1) for (const s of [-2.4, 2.4]) caj(O, u + s, 78.05, 1440, .22, .1, 1.4, M.rojo, false); beam(O.parts, q3(u - 2.2, 78.35, 1441.4), q3(u + 2.2, 78.35, 1441.4), .8, .07, M.gal, false); }
    hilera('lou', 52, 108, 45, 'S', 8, 4.6, 1.2, 1441.3);
    const F = rect(50.4, 78, 99, 85.4); cuerpo(F, () => 1438.5, { sin: [0], B: Bp, k: 3, hund: .6, ct: CRE }); remate([[50.4, 85.4], [99, 85.4], [99, 78]], () => 1438.4, .18, M.rojo, .26, 1); hilera(['vr1', 'vr2', 'vr1'], 51, 98.4, 85.4, 'N', 8, 4.7, 2.2, 1435.3); hilera(['vr2'], 78.6, 84.6, 99, 'E', 1, 4, 2.2, 1435.3);
    caj(O, 74.7, 86.3, 1433.7, 48.8, 1.9, .5, M.gra); for (let u = 51.4; u < 99; u += 6) caj(O, u, 87, ZP - .3, .22, .22, 3.5, M.gra, false); for (let k = 0; k < 8; k++) { const u = 53.6 + k * 6; if (k === 2 || k === 6) pega('portG', u, 85.4, 'N', 3, 2.7, zs(u, 86)); else { pega('casetaV', u, 85.4, 'N', 3, 1.1, zs(u, 86) + 1.2); pega('pta', u + 2.4, 85.4, 'N', 1.1, 2.2, zs(u, 86)); } }
    for (const u of [57, 69, 83, 91]) caj(O, u, 86.2, 1434.2, 1.2, .5, .9, O.M.blanco, false); }
  { const E1 = [[109.5, 69.2], [129.5, 69.2], [129.5, 85.4], [99, 85.4], [99, 78], [109.5, 78]], ze = () => 1434.3; cuerpo(E1, ze, { ct: CRE, sin: [4] }); panel(111, 78, 127, 81.6, ze, 1.1, 1.8);
    caj(O, 114.3, 86.4, 1433.6, 31.2, 2.4, .6, M.gra); beam(O.parts, q3(98.7, 87.62, 1434.2), q3(129.95, 87.62, 1434.2), .06, .1, M.rojo, false); for (let u = 100; u < 130; u += 4.2) caj(O, u, 87.3, ZP - .4, .3, .3, 3.5, M.bla, false); for (let k = 0; k < 7; k++) { const u = 101.6 + k * 4.2; if (k % 3 === 1) pega('abierto', u, 85.4, 'N', 3.4, 2.9, zs(u, 86.2)); else pega('casetaV', u, 85.4, 'N', 3, 1.1, zs(u, 86.2) + 1.1); }
    caj(O, 119, 74.5, 1434.3, 5, 2.4, 2.1, M.gra); pega('casetaV', 119, 75.7, 'N', 4.4, 1.3, 1434.7); hilera('reji', 70, 85, 129.5, 'E', 3, 3.4, .9, 1432.6); cyl(O.parts, S(112, 73), 1434.2, .5, .5, 1.2, M.gal, 12);
    cuerpo(rect(109.5, 45, 115, 69.2), () => 1438.8, { sin: [3], ct: [1, 1, 1] }); cuerpo(rect(115, 57, 124.5, 69.2), () => 1437.7, { sin: [3], ct: [1.05, 1.05, 1.05] }); cuerpo(rect(115, 45, 124.5, 57), () => 1437.4, { sin: [3], ct: [.86, .84, .79] }); }

  /* ── 5. las tres naves del sur y su corredor ── */
  { const n = [[11.5, 23.7, 1436.7, 1437.9], [23.7, 34.7, 1437.6, 1438.7], [34.7, 45, 1438.1, 1439]];
    for (const [a, b, za, zb] of n) { const zf = (u, v) => lerp(za, zb, (v - a) / (b - a)); cuerpo(rect(49.5, a, 116, b), zf, { sin: [1, 3], ct: [.84, .82, .76] }); cuerpo(rect(116, a, 124.5, b), zf, { sin: [3], ct: [1.05, 1.05, 1.04] }); cuerpo([[49.5, b], [49.5, a], [49.6, a], [49.6, b]], zf, { techo: false }); beam(O.parts, q3(50, b - .1, zb + .1), q3(124, b - .1, zb + .1), .35, .1, M.gal, false); }
    for (const [u, v] of [[84, 25.6], [101, 26], [70, 28], [112, 30]]) { cyl(O.parts, S(u, v), 1437.8, .6, .6, 1, M.gal, 12); cyl(O.parts, S(u, v), 1438.8, .9, .3, .45, M.gal, 12); } cyl(O.parts, S(94, 31), 1438, .22, .22, 4.6, M.gal, 10);
    tumba(O, S(92.5, 25), 1438.5, .28, 14, EU, M.gal, 10);
    /* oriente: marquesinas oscuras, portones */
    for (const [a, b, z] of [[25.2, 43.8, 1436.2], [48.5, 67.5, 1435.6]]) { beam(O.parts, q3(125.1, a, z), q3(125.1, b, z), 1.3, .55, M.neg); for (const v of [a, b]) beam(O.parts, q3(124.6, v, z - 1.2), q3(125.5, v, z - .2), .16, .16, M.bla, false); }
    pega('abierto', 124.5, 30, 'E', 5, 4.6, ZP + .05); pega('portG', 124.5, 39, 'E', 5, 4.6, ZP + .05); pega('portG', 124.5, 53, 'E', 5, 4.2, ZP + .05); pega('abierto', 124.5, 62.5, 'E', 5, 4.2, ZP + .05);
    /* corredor: cubierta de lámina clara en diez vanos, columnas grises y muro con ventanas detrás */
    for (let k = 0; k < 10; k++) { const u0 = 51 + k * 7.3, u1 = u0 + 7.05; Bt.quad(q3(u0, 7.6, 1434.5), q3(u1, 7.6, 1434.5), q3(u1, 11.5, 1435.4), q3(u0, 11.5, 1435.4), [0, 0, 3, 0, 3, 1.6, 0, 1.6], [1.14, 1.15, 1.16]); caj(O, u0 - .12, 7.9, ZP - .5, .35, .35, 4.5, M.caja, false); hilera('reji', u0, u1, 11.5, 'S', 2, 2.6, 1.6, 1432); beam(O.parts, q3(u0, 7.6, 1434.4), q3(u1, 7.6, 1434.4), .12, .3, M.bla, false); }
    caj(O, 124.1, 7.9, ZP - .5, .35, .35, 4.5, M.caja, false); muro(Bk, [[51, 7.75], [124, 7.75]], 1, .15, 3, [1.2, 1.2, 1.2]); }

  /* ── 6. suroriente: marquesina alta, caseta, tanque de agua y valla ── */
  { const zf = v => 1440.4 - (22.5 - v) * .09, a = 117, b = 131; O.buf(M.bla).quad(q3(a, 11.8, zf(11.8)), q3(b, 11.8, zf(11.8)), q3(b, 22.5, zf(22.5)), q3(a, 22.5, zf(22.5))); for (const u of [a, b]) beam(O.parts, q3(u, 11.8, zf(11.8) - .2), q3(u, 22.5, zf(22.5) - .2), .2, .4, M.caja); for (const v of [11.8, 17, 22.5]) beam(O.parts, q3(a, v, zf(v) - .25), q3(b, v, zf(v) - .25), .18, .4, M.caja);
    for (const v of [12, 22.3]) { for (const u of [125, 130.8]) caj(O, u, v, ZP - .4, .3, .3, zf(v) - ZP + .2, M.caja); caj(O, 117.2, v, 1436, .3, .3, zf(v) - 1436.2, M.caja); } LUCES.push([...S(127.5, 17.5), ZP, 7]); caj(O, 127, 17, zf(17) - .5, 1.6, .3, .12, O.M.luz, false); caj(O, 128.4, 20.2, ZP, 3, 1.2, 1.6, M.guac);
    caj(O, 131.6, 12, ZP - .3, 3.6, 3.6, 3, M.bla); caj(O, 131.6, 12, ZP + 2.7, 4.2, 4.2, .15, M.gra); pega('casetaV', 131.6, 13.8, 'N', 2.4, 1, ZP + 1.2);
    const c = S(136.6, 18.6), r = 4.4, zt = 1442.6, z0 = zs(136.6, 18.6); { const g = new THREE.CylinderGeometry(r, r, zt - z0 + .6, 40, 1, true), t = g.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * 14, t.getY(i) * 12); const m = new THREE.Mesh(g, M.galv); m.position.set(c[0], (zt + z0 - .6) / 2, -c[1]); m.castShadow = m.receiveShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); }
    cyl(O.parts, c, zt, r + .05, .3, 1, M.gal, 40); cyl(O.parts, c, z0 - .5, r + .35, r + .35, .7, O.M.hormigon, 32); const aro = [], N = 24; for (let k = 0; k <= N; k++) { const a2 = k / N * 6.2832; aro.push([136.6 + Math.cos(a2) * (r - .05), 18.6 + Math.sin(a2) * (r - .05)]); } faja(O, M.baran, aro, 1, 1.6, () => zt, [.6, .63, .66]);
    for (const [u, v] of [[139.6, 22.3], [140.2, 21.8]]) { cyl(O.parts, S(u, v), ZP, .13, .13, 11.6, M.rojo, 10); beam(O.parts, q3(u, v, 1442.1), q3(136.6 + (u - 136.6) * .82, 18.6 + (v - 18.6) * .82, 1442.1), .24, .24, M.rojo, false); } for (const s of [-.22, .22]) beam(O.parts, q3(132.05, 18.6 + s, ZP), q3(132.05, 18.6 + s, 1443.6), .05, .05, M.gal, false); for (let q = ZP + .4; q < 1443; q += .5) caj(O, 132.05, 18.6, q, .04, .44, .04, M.gal, false);
    /* valla triangular sobre un mástil: los tres paños dicen HITACHI */
    const vc = [126, 9.3], za = 1442.5, T = [0, 1, 2].map(k => { const a2 = -Math.PI / 2 + k * 2.0944 + .1; return [vc[0] + Math.cos(a2) * 3.9, vc[1] + Math.sin(a2) * 3.9]; }); cyl(O.parts, S(vc[0], vc[1]), zs(vc[0], vc[1]) - .5, .42, .36, za - ZP + 1.2, M.neg, 14);
    for (let k = 0; k < 3; k++) { const a2 = T[k], b2 = T[(k + 1) % 3]; Bc.quad(q3(a2[0], a2[1], za), q3(b2[0], b2[1], za), q3(b2[0], b2[1], za + 4), q3(a2[0], a2[1], za + 4), A.uv('valla')); beam(O.parts, q3(a2[0], a2[1], za - .15), q3(b2[0], b2[1], za - .15), .16, .3, M.neg); beam(O.parts, q3(a2[0], a2[1], za - .1), q3(vc[0], vc[1], za - .1), .14, .22, M.neg, false); const m = [(a2[0] + b2[0]) / 2, (a2[1] + b2[1]) / 2], n = Math.hypot(m[0] - vc[0], m[1] - vc[1]), e = [m[0] + (m[0] - vc[0]) / n * 1.2, m[1] + (m[1] - vc[1]) / n * 1.2]; beam(O.parts, q3(m[0], m[1], za - .2), q3(e[0], e[1], za - .3), .05, .05, M.neg, false); caj(O, e[0], e[1], za - .3, .4, .4, .18, O.M.luz, false); }
    cyl(O.parts, S(130.2, 35), ZP - .1, 1.75, 1.75, 3, M.cian, 20); cyl(O.parts, S(130.2, 35), ZP + 2.9, 1.8, .7, .5, M.cian, 20); cyl(O.parts, S(130.2, 39.6), ZP - .1, 1.2, 1.2, 2.3, M.cian, 18); }

  /* ── 7. patio de tanques, de cara al tren ── */
  { muro(Bk, [[-4.6, 47.6], [6.9, 47.4]], .9, .2, 3); muro(Bk, [[-4.6, 47.6], [-9.8, 62.4], [-8.6, 64.4], [3.6, 64.4]], .9, .2, 3);
    ABB_TANQUES.forEach(([u, v, r, zt], i) => { const c = S(u, v), z0 = zs(u, v), ye = i % 3 === 1; cyl(O.parts, c, z0 - .3, r + .15, r + .15, .7, O.M.hormigon, 20); cyl(O.parts, c, z0 + .4, r, r, zt - z0 - .7, M.bla, 24); cyl(O.parts, c, zt - .3, r, r * .25, .35, M.bla, 24); for (const f of [.3, .65]) cyl(O.parts, c, lerp(z0 + .4, zt, f), r + .025, r + .025, .07, M.gal, 20);
      const Q = []; for (let k = 0; k <= 12; k++) { const a = k / 12 * 6.2832; Q.push([u + Math.cos(a) * (r + .05), v + Math.sin(a) * (r + .05)]); } faja(O, M.baran, Q, 1, 1.4, () => zt - .3, ye ? [.9, .62, .06] : [.88, .88, .86]);
      const a = (i % 5 - 2) * .5, e = [Math.cos(a), Math.sin(a)]; for (const s of [-.2, .2]) beam(O.parts, q3(u + e[0] * (r + .12) - e[1] * s, v + e[1] * (r + .12) + e[0] * s, z0 + .3), q3(u + e[0] * (r + .12) - e[1] * s, v + e[1] * (r + .12) + e[0] * s, zt + .7), .05, .05, ye ? M.ama : M.bla, false); });
    /* pasarela, tuberías, equipos verdes y mástil azul de celosía */
    caj(O, .7, 60.8, 1437.6, .9, 5, .1, M.gal, false); caj(O, -4.4, 61, 1436.9, 5.4, .9, .1, M.ama, false); for (const [a, b, z] of [[[-6.4, 57.2], [1.7, 57.2], 1434.4], [[-6.4, 57.4], [1.7, 57.4], 1434.8], [[-5, 51], [3, 51], 1433.6], [[3.2, 50], [3.2, 64], 1434.2]]) beam(O.parts, q3(a[0], a[1], z), q3(b[0], b[1], z), .14, .14, M.porc, false);
    for (const [u, v, a, b, h] of [[-6.3, 59.5, 4.4, 1.9, 3.8], [2.2, 53.6, 2.2, 5.6, 2.6]]) caj(O, u, v, zs(u, v) - .1, a, b, h, M.verdeT); caj(O, -2.1, 45.6, zs(-2, 45.6) - .1, 2.8, 2.3, 2.9, M.bla); caj(O, -.3, 39.2, zs(0, 39.2) - .1, 2.6, 2.3, 3, M.bla);
    { const u = 3.2, v = 46, z0 = zs(u, v), h = 8.4; for (const [a, b] of [[-.25, -.25], [.25, -.25], [0, .25]]) beam(O.parts, q3(u + a, v + b, z0), q3(u + a, v + b, z0 + h), .06, .06, M.azul, false); for (let q = 0; q < 14; q++) beam(O.parts, q3(u - .25 + (q & 1) * .5, v - .25, z0 + q * .6), q3(u + .25 - (q & 1) * .5, v - .25, z0 + (q + 1) * .6), .04, .04, M.azul, false); for (const s of [-.5, .5]) caj(O, u + s, v, z0 + h - .2, .5, .3, .35, O.M.luz, false); LUCES.push([...S(-1, 54), zs(-1, 54), 10]); } }

  /* ── 8. patio nororiental: marquesina azul, carpa y casetas ── */
  { const za = 1438, u0 = 51.6, u1 = 73, v0 = 92, v1 = 104.6; O.buf(M.bla).quad(q3(u0, v0, za + .3), q3(u1, v0, za + .3), q3(u1, v1, za), q3(u0, v1, za)); for (const v of [v0, v1]) beam(O.parts, q3(u0, v, za - .1), q3(u1, v, za - .1), .25, .6, M.azul); for (const u of [u0, u1]) beam(O.parts, q3(u, v0, za - .1), q3(u, v1, za - .1), .25, .6, M.azul); for (let u = u0 + 3.6; u < u1 - 1; u += 3.6) beam(O.parts, q3(u, v0, za), q3(u, v1, za - .2), .12, .25, M.azul, false);
    for (const u of [u0 + .3, 62.3, u1 - .3]) for (const v of [v0 + .3, v1 - .3]) { caj(O, u, v, zs(u, v) - .4, .32, .32, za - zs(u, v) + .2, u > 70 && v > 100 ? M.bla : M.azul); } for (const u of [57, 67.5]) { caj(O, u, 98.3, za - .55, 1.6, .3, .12, O.M.luz, false); LUCES.push([...S(u, 98.3), zs(u, 98.3), 7]); }
    const Bn = O.buf(M.lona), c0 = 76, c1 = 89, d0 = 94.5, d1 = 104.4, dm = (d0 + d1) / 2, zg = Math.max(zs(c0, d1), zs(c1, d1), zs(c0, d0)), ze = zg + 2.9, zr = zg + 5.6, n = 4; for (let k = 0; k < n; k++) { const a = lerp(c0, c1, k / n), b = lerp(c0, c1, (k + 1) / n); Bn.quad(q3(a, d0, ze), q3(b, d0, ze), q3(b, dm, zr), q3(a, dm, zr)); Bn.quad(q3(b, d1, ze), q3(a, d1, ze), q3(a, dm, zr), q3(b, dm, zr)); Bn.quad(q3(b, d1, zg - 1), q3(a, d1, zg - 1), q3(a, d1, ze), q3(b, d1, ze)); beam(O.parts, q3(a, d0, ze), q3(a, dm, zr - .06), .1, .1, M.gal, false); } for (const u of [c0, c1]) { Bn.quad(q3(u, d0, ze), q3(u, d1, ze), q3(u, dm, zr), q3(u, dm, zr)); Bn.quad(q3(u, dm, zg - 1), q3(u, d1, zg - 1), q3(u, d1, ze), q3(u, dm, ze)); } for (let u = c0; u <= c1; u += 4.33) caj(O, u, d0, zg - 1, .12, .12, 3.9, M.gal, false);
    /* caseta blanca, portería de camiones y portería de peatones */
    const casa = (a, b, c, d, h, fr) => { const z = Math.max(zs(a, d), zs(c, d)); caj(O, (a + c) / 2, (b + d) / 2, z - .9, c - a, d - b, h + .9, M.bla); caj(O, (a + c) / 2, (b + d) / 2, z + h, c - a + .7, d - b + .7, .5, fr); remate(rect(a - .36, b - .36, c + .36, d + .36), () => z + h + .42, .1, M.rojo, .06); return z; };
    casa(90.4, 101.6, 96.2, 105.9, 2.7, M.gal); pega('casetaV', 93.4, 101.6, 'S', 2.6, 1, zs(93, 101) + 1.2); { const z = casa(97, 101.6, 100.9, 105.8, 2.7, M.gra); pega('casetaV', 100.9, 103.9, 'E', 3, 1.1, z + 1.1); pega('casetaV', 99, 105.8, 'N', 3, 1.1, z + 1.1); pega('casetaV', 99, 101.6, 'S', 3, 1.1, z + 1.1); LUCES.push([...S(106.5, 101.5), zs(106.5, 101.5), 8]); }
    { const z = casa(.9, 102, 4, 106.3, 2.7, M.gra); pega('casetaV', 2.45, 106.3, 'N', 2.4, 1.1, z + 1.1); pega('casetaV', 4, 104.2, 'E', 3, 1.1, z + 1.1); caj(O, 6, 104.4, z + 2.75, 4.6, 4.4, .16, M.gra); LUCES.push([...S(5.8, 105.5), z, 6]); caj(O, 6, 105, z + 2.68, 1.2, .3, .07, O.M.luz, false); } }

  /* ── 9. cerramientos ── */
  { const conc = (Q, h) => faja(P, M.puas, Q, .6, 2.6, q => alto(q) + h);
    muro(Bb, F_BLOQUE, 2.3, .22, 2.4, GRO); muro(Bk, F_BLOQUE, 2.45, .3, 3, [.5, .53, .57], 2.28); conc(F_BLOQUE, 2.5); for (let u = 8; u <= 90; u += 3.73) { const v = lerp(106.7, 106.4, (u - 8) / 82), z = bajo([u, v]); caj(O, u, v, z - .5, .34, .36, alto([u, v]) + 2.5 - z + .5, M.gra, false); }
    const G1 = [F_VIS, F_NO]; for (const Q of G1) { muro(Bb, Q, .55, .2, 2.4, GRO); faja(O, M.arcos, Q, 2, 2.6, q => alto(q) + .53); conc(Q, 2.45); }
    faja(O, M.arcos, [[4.2, 106.6], [8, 106.7]], 2.5, 1.9, q => alto(q) + .06); muro(Bk, F_MALLA, .8, .18, 3, [1.35, 1.35, 1.35]); faja(P, M.malla, F_MALLA, 2.1, 2.8, q => alto(q) + .78);
    /* piedra de río con remate gris y malla encima */
    const BP = [[148, 101], ...F_PIEDRA]; muro(O.buf(M.canto), BP, .75, .4, 2); muro(Bk, BP, 1.15, .46, 3, [.5, .53, .57], .72); faja(P, M.malla, BP, 2.3, 2.8, q => alto(q) + 1.13);
    faja(O, M.poli, [[137, 105.35], [147.9, 105.2]], 2.2, 2.8, q => alto(q) + 1.1);
    /* malla con polisombra sobre murete de ladrillo */
    for (const Q of [F_E, F_S, F_SO.slice(1), [[2.9, 36], [1.3, 35], [-2.6, 38.4], [-4.6, 43], [-5.1, 48.2]]]) { muro(O.buf(M.lad), Q, .4, .2, 1.2); faja(P, M.poli, Q, 2.6, 2.8, q => alto(q) + .38); }
    /* portón corredizo de dos hojas con sus avisos de 10 km/h, bordillo amarillo y negro */
    const z = q => zs(q[0], q[1]) + .1; faja(O, M.barr, PORTON, 2.3, 1.9, z); for (const u of [101.4, 106.9, 112.3]) caj(O, u, 103.5, zs(u, 103.5) - .4, .28, .28, 3, M.gra); for (const u of [104.2, 109.6]) pega('diez', u, 103.56, 'N', .6, .8, zs(u, 104) + 1.4);
    for (let k = 0; k < 8; k++) caj(P, 101.6 + k * .02, 104 + k * .3, zs(101.6, 104 + k * .3) - .1, .3, .3, .35, k & 1 ? M.neg : M.ama, false); }

  /* ── 10. lo que se fabrica: transformadores de potencia y lo que los rodea ── */
  /* cuba con tapa, radiadores a los dos lados, conservador, bujes de alta y de baja, gabinete y patines. d: rumbo; k: talla */
  const trafo = (u, v, d, k, z, G2) => { const p = S(u, v), g = G2 || P, l = [-d[1], d[0]], z0 = z === undefined ? suelo(p[0], p[1]) + .06 : z, at = (a, b) => [p[0] + (d[0] * a + l[0] * b) * k, p[1] + (d[1] * a + l[1] * b) * k], c = (a, b, z1, w, dp, h, m, s) => box(g.parts, at(a, b), z0 + z1 * k, w * k, dp * k, h * k, d, m, s);
    for (const b of [-.55, .55]) c(0, b, 0, 4.2, .22, .25, M.neg, false); c(0, 0, .25, 3.7, 1.5, 2.2, M.trafo); c(0, 0, 2.45, 3.9, 1.7, .12, M.trafo); for (const a of [-1.2, 0, 1.2]) for (const s of [-1, 1]) { c(a, s * 1.12, .5, .95, .62, 1.75, M.aleta); c(a, s * .85, 2.05, .16, .3, .12, M.trafo, false); }
    tumba(g, at(-.9, -.35), z0 + 3.55 * k, .36 * k, 2.3 * k, l, M.trafo, 14); for (const b of [-1.1, .4]) c(-.9, b, 2.57, .14, .14, .72, M.trafo, false); c(-.35, -.35, 2.6, .16, .16, .7, M.trafo, false);
    for (const a of [.1, .8, 1.5]) { const q = at(a, .35); cyl(g.parts, q, z0 + 2.57 * k, .16 * k, .13 * k, .2 * k, M.trafo, 10, false); for (let j = 0; j < 5; j++) cyl(g.parts, q, z0 + (2.77 + j * .21) * k, (.17 - j * .012) * k, (.08 - j * .004) * k, .21 * k, M.porc, 10, false); cyl(g.parts, q, z0 + 3.82 * k, .025 * k, .025 * k, .22 * k, M.gal, 6, false); }
    for (const a of [.1, .6, 1.1, 1.6]) { const q = at(a, -.45); cyl(g.parts, q, z0 + 2.57 * k, .1 * k, .06 * k, .42 * k, M.porc, 8, false); cyl(g.parts, q, z0 + 2.99 * k, .03 * k, .03 * k, .14 * k, M.gal, 6, false); } c(1.98, 0, .7, .3, .8, 1.3, M.bla, false); };
  for (const [u, v, d, k] of [[56, 97.5, EV, 1.25], [61.5, 97, EV, 1], [67.8, 98, EV, 1.15], [121, 92.5, EU, 1.2], [129, 96, EV, 1.05], [136, 92, EU, 1.2], [128.5, 56, EV, .95], [141, 98, EV, .9]]) trafo(u, v, d, k);
  for (let i = 0; i < 6; i++) { const u = 115.2 + i * 1.7, v = 89.3, z = zs(u, v); cyl(P.parts, S(u, v), z, .5, .5, 1.25, M.trafo, 14); cyl(P.parts, S(u, v), z + 1.25, .54, .3, .14, M.trafo, 14); for (const s of [-.2, .2]) cyl(P.parts, S(u + s, v), z + 1.35, .06, .04, .32, M.porc, 8, false); }   /* de poste */
  /* cama baja con tractocamión azul, cargada */
  { const v = 90.6, z = zs(80, v) + .05, X = (u, dv, z1, a, b, h, m, s) => caj(P, u, v + dv, z + z1, a, b, h, m, s), rueda = (u, r) => { for (const s of [-1.05, 1.05]) tumba(P, S(u, v + s), z + r, r, .32, EV, M.neg, 14); }; X(78.6, 0, .75, 10.6, 2.5, .3, M.gra); X(85.3, 0, 1.25, 3.6, 2.2, .28, M.gra); X(74.8, 0, .75, 3, 2.5, .5, M.gra); for (const u of [73.6, 74.8, 76]) rueda(u, .42);
    X(88.6, 0, .6, 6.2, 1, .35, M.neg); X(90.3, 0, .95, 2.1, 2.4, 2.4, M.azul); X(91.36, 0, 2.05, .06, 2.1, .85, M.neg, false); X(90.5, 0, 2.05, 1, 2.44, .75, M.neg, false); X(91.4, 0, .6, .25, 2.4, .5, M.bla, false); X(90, 0, 3.35, 1.6, 2, .4, M.azul); for (const u of [86.6, 87.9, 90.9]) rueda(u, .5); trafo(79.4, v, EU, .95, z + 1.05); }
  /* pescantes amarillos con su polipasto */
  for (const [u, v, a] of [[116.5, 95.5, 2.7], [126.4, 90.2, 1.2], [133.5, 99.5, -2.6], [70, 90.4, .4]]) { const z = zs(u, v), e = [Math.cos(a), Math.sin(a)]; caj(P, u, v, z - .2, .9, .9, .4, O.M.hormigon, false); cyl(P.parts, S(u, v), z, .2, .18, 5.6, M.ama, 12); beam(P.parts, q3(u, v, z + 5.4), q3(u + e[0] * 4.4, v + e[1] * 4.4, z + 5.4), .2, .36, M.ama); beam(P.parts, q3(u, v, z + 4.4), q3(u + e[0] * 1.3, v + e[1] * 1.3, z + 5.3), .12, .12, M.ama, false); caj(P, u + e[0] * 3.6, v + e[1] * 3.6, z + 4.75, .35, .35, .45, M.neg, false); beam(P.parts, q3(u + e[0] * 3.6, v + e[1] * 3.6, z + 2.6), q3(u + e[0] * 3.6, v + e[1] * 3.6, z + 4.8), .03, .03, M.neg, false); }
  /* guacales, tablones, contenedores, bobinas y montacargas */
  { const guacal = (u, v, a, b, h, d) => caj(P, u, v, zs(u, v) + .08, a, b, h, M.guac, true, d);
    for (const [u, v] of [[117.5, 99.5], [120.6, 100.4], [124, 101.4], [131, 90.6], [139, 95.5], [135.6, 101.6]]) { const h = 1.1 + R() * .8; guacal(u, v, 2 + R() * .8, 1.4 + R() * .5, h); if (R() < .6) caj(P, u, v, zs(u, v) + h + .1, 1.7, 1.2, .9 + R() * .4, M.guac); }
    for (const [u, v] of [[54, 89.6], [57.2, 89.6], [60.4, 89.6], [64, 89.6]]) guacal(u, v, 2.4, 1.2, 1 + R() * .5); for (let k = 0; k < 4; k++) caj(P, 125.4 + (k & 1) * .3, 104 - (k & 1) * .2, zs(125, 104) + .1 + k * .32, 5.4, 1.4, .26, O.M.madera, k > 2);
    const cont = (u, v, d, m) => { const z = zs(u, v) + .08; caj(P, u, v, z, 6.06, 2.44, 2.6, m, true, d); for (const s of [-1, 1]) for (let q = -2.6; q < 2.8; q += .65) { const p = S(u, v); box(P.parts, [p[0] + d[0] * q - d[1] * s * 1.24, p[1] + d[1] * q + d[0] * s * 1.24], z + .15, .3, .06, 2.3, d, m, false); } }; cont(144.6, 95, EV, M.azul); cont(112.5, 91.6, EV, M.bla); cont(133, 76, EV, M.bla); cont(133, 83.4, EV, M.verdeT);
    for (const [u, v] of [[127.2, 27.5], [127.2, 30], [127.3, 44.4], [127.2, 47]]) { const p = S(u, v), z = zs(u, v) + 1; tumba(P, p, z, .85, 1.1, EV, M.guac, 18); for (const s of [-.6, .6]) tumba(P, S(u, v + s), z, 1, .1, EV, O.M.madera, 18); }
    caj(P, 120.4, 103.6, zs(120.4, 103.6), 4, 1.6, 1.5, M.neg); { const Bn = P.buf(M.neg), u = 139.6, v = 101, z = zs(u, v); for (const [a, b] of [[[-3, -2], [3, -2]], [[3, -2], [3, 2]], [[3, 2], [-3, 2]], [[-3, 2], [-3, -2]]]) Bn.tri(q3(u + a[0], v + a[1], z + .6), q3(u + b[0], v + b[1], z + .6), q3(u, v, z + 3.2)); }
    for (const [u, v, d] of [[107.6, 95, EU], [96, 90.2, OE]]) { const p = S(u, v), z = suelo(p[0], p[1]) + .06, a = q => [p[0] + d[0] * q, p[1] + d[1] * q]; box(P.parts, a(-.3), z + .3, 1.7, 1.1, .75, d, M.ama); box(P.parts, a(-.4), z + 2, 1.3, 1.1, .08, d, M.neg, false); for (const q of [-1, .3]) for (const s of [-.5, .5]) { const e = a(q); box(P.parts, [e[0] - d[1] * s, e[1] + d[0] * s], z + 1, .07, .07, 1.05, d, M.neg, false); } box(P.parts, a(.75), z + .1, .14, .9, 2.4, d, M.neg); box(P.parts, a(1.35), z + .12, 1.1, .7, .06, d, M.gal, false); for (const q of [-.85, .4]) { const e = a(q); tumba(P, e, z + .3, .3, 1.2, [-d[1], d[0]], M.neg, 12); } }
    for (const [u, v, d, k] of [[6.2, 92, EV, 0], [6, 86.5, EV, 3], [105, 96.8, SU, 2]]) { const p = S(u, v); auto(P, M, p, d, k, suelo(p[0], p[1]) + .06); } }
  /* poste doble de la esquina, con sus transformadores de la red */
  { const u = -25.6, v = 100.4, z = zs(u, v); for (const s of [-1.1, 1.1]) cyl(O.parts, S(u + s, v), z - .5, .2, .13, 11.5, O.M.hormigon, 10); for (const q of [6.2, 9.2, 10.4]) beam(O.parts, q3(u - 1.8, v, z + q), q3(u + 1.8, v, z + q), .12, .14, O.M.poste, false); for (const s of [-.55, .55]) { cyl(P.parts, S(u + s, v), z + 6.3, .42, .42, 1.1, M.trafo, 12); for (const e of [-.15, .15]) cyl(P.parts, S(u + s + e, v), z + 7.4, .05, .04, .3, M.porc, 8, false); } for (const s of [-1.6, -.6, .6, 1.6]) for (const q of [9.27, 10.47]) cyl(P.parts, S(u + s, v), z + q, .06, .05, .24, M.porc, 8, false); }

  /* ── 11. alumbrado: postes de los patios, reflectores de fachada y charcos de luz ── */
  for (const [u, v, d] of [[113.6, 97, EU], [131, 103.8, SU], [146.2, 84, OE], [146, 62, OE], [142.6, 30, OE], [-11, 101, SU], [-21, 100.8, SU]]) { const p = S(u, v), z = zs(u, v), h = u < 0 ? 5 : 8.5; cyl(O.parts, p, z - .3, .11, .07, h + .3, O.M.poste, 8); beam(O.parts, p3(p, z + h), p3([p[0] + d[0] * 1.5, p[1] + d[1] * 1.5], z + h + .2), .08, .08, O.M.poste, false); box(O.parts, [p[0] + d[0] * 1.5, p[1] + d[1] * 1.5], z + h + .08, .7, .3, .13, d, O.M.luz, false); LUCES.push([p[0] + d[0] * 2, p[1] + d[1] * 2, z, u < 0 ? 6 : 12]); }
  for (const [u, v, z, d] of [[60, 85.5, 1438.8, 'N'], [76, 85.5, 1438.8, 'N'], [92, 85.5, 1438.8, 'N'], [28, 13.3, 1445.9, 'S'], [46, 13.3, 1445.9, 'S'], [124.6, 34, 1436.9, 'E'], [124.6, 58, 1436.6, 'E'], [8.3, 50, 1437.4, 'O'], [20, 105, 1436.9, 'N'], [40, 104.8, 1436.6, 'N']]) { const n = DIR[d], p = S(u, v); box(O.parts, [p[0] + n[0] * .35, p[1] + n[1] * .35], z, .5, .35, .3, n, O.M.luz, false); const q = [p[0] + n[0] * 4, p[1] + n[1] * 4]; if (dentro(q[0], q[1], LOTE)) LUCES.push([q[0], q[1], suelo(q[0], q[1]), 8]); }
  { const tP = tex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, '#8a8a8a'); gr.addColorStop(1, '#000'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), mP = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: 0xfff0d2, emissiveMap: tP, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); mP.userData.night = .3;
    const pg = new THREE.Group(); for (const q of LUCES) { const m = new THREE.Mesh(new THREE.CircleGeometry(q[3] || 8, 20).rotateX(-Math.PI / 2), mP); m.position.set(q[0], q[2] + .32, -q[1]); pg.add(m); } const pm = mergeStatic(pg); pm.traverse(o => { if (o.isMesh) { o.renderOrder = 9; o.castShadow = false; o.receiveShadow = false; } }); O.extra.push(pm); TRK.nightMats = (TRK.nightMats || []).concat([mP]); }

  /* lo grande se ve desde 3 km; lo menudo del patio y las mallas, desde 900 m */
  /* un material, una malla: la sombra se decide por material, no por pieza */
  const conS = new Set([M.rojo, M.neg, M.gra, M.caja, M.gal, M.bla, M.azul, M.ama, M.trafo, M.guac, M.cian, M.verdeT, O.M.blanco, O.M.poste, O.M.hormigon, O.M.madera]); for (const G2 of [O, P]) G2.parts.traverse(o => { if (o.isMesh) o.castShadow = conS.has(o.material) || !!o.material.map; });
  const g = O.fin(), h = P.fin(); g.traverse(o => { if (o.isMesh) o.userData.lejos = 3200; }); h.traverse(o => { if (o.isMesh) o.userData.lejos = 900; }); for (const o of h.children.slice()) g.add(o);
  G.scene.add(g); ABB.group = g; ABB.tri = O.tri + P.tri; ABB.luces = LUCES.length; let nm = 0; g.traverse(o => { if (o.isMesh) nm++; }); ABB.mallas = nm; ABB.ready = true;
}
/* para las pruebas: miradores (ojo → mira, cotas absolutas) */
ABB.miradores = () => [
  { n: 'aérea desde el nororiente', ojo: [...S(165, 165), 1500], mira: [...S(62, 55), 1434] }, { n: 'aérea desde el suroccidente', ojo: [...S(-70, -45), 1490], mira: [...S(50, 58), 1434] },
  { n: 'desde el tren, en el paso a nivel', ojo: [3867, 4670, 1432.6], mira: [3905, 4500, 1440] }, { n: 'costado occidental desde la avenida', ojo: [...S(-62, 40), 1433], mira: [...S(4, 62), 1437] }, { n: 'oficinas desde la calle 14', ojo: [...S(-9, 115), 1433.4], mira: [...S(-7, 97), 1438.5] },
  { n: 'portón de camiones', ojo: [...S(110, 117), 1432.6], mira: [...S(100, 82), 1437] }, { n: 'suroriente, tanque y valla', ojo: [...S(139, -3), 1431.5], mira: [...S(127, 16), 1438] }
];
