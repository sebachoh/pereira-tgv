/* ───────── Colegio Salesiano San Juan Bosco (Dosquebradas) ─────────
   El colegio de la transversal 21 con carrera 21, a 120 m del final de la avenida de Milán: un predio de 425 × 250 m entre las dos
   calles y la quebrada Cañaveral. Las plantas y las alturas salen de la cartografía 1:1.000 del IGAC (salesianodata.js); el lindero y las
   dos canchas de fútbol, de OpenStreetMap; cubiertas, suelos y colores, de la foto aérea y de las vistas de calle.

   · Portería sobre la carrera 21: dos portones blancos de barrotes con su disco, garita crema de cornisa naranja, pilares naranja y
     el seto alto (con palmas reales detrás) que cierra todo el frente; sobre las canchas, la malla contra balones.
   · Coliseo: nave de cubierta a un agua (más alta al oriente), pilastras naranja, alero bajo al occidente, cuerpo bajo al oriente y,
     mirando a la portería, el muro del rótulo «COLEGIO SALESIANO» con su marquesina naranja y los dos tanques.
   · Salón en abanico, aulas en espina de pescado (dos pisos, cinco patios de luz, diez dientes), ala norte a dos aguas, ala sur de un
     piso, salón oriental a cuatro aguas con su cubierta blanca, casa de dos pisos con patio de baldosa y bloque de tres pisos con la
     escalera en medio cilindro junto al jardín redondo y su quiosco.
   · Plaza de concreto, parqueadero, tres canchas múltiples, dos canchas de fútbol con arcos, la arboleda que las separa, la quinta del
     oriente (casas de teja, piscinas) y, sobre la transversal 21, los galpones de tapia de ladrillo con el patio de los buses.

   El relieve del juego trae aquí un lomo que no existe (es un modelo de superficie: recoge el coliseo y los árboles); el módulo lo
   aplana en terrazas (padSalesiano) y baja hasta 3 m la carrera 21 frente a la portería para que la entrada quede a nivel, como es.
   Aproximado: las fachadas que no dan a la calle, el uso de cada edificio, las cotas de las terrazas y el disco de los portones, que
   lleva una marca genérica en vez del emblema. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, M as META } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { mergeStatic } from './merge.js';
import { tex } from './landmarks.js';
import { box, cyl, beam } from './victoria.js';
import { Obra, Mascara, rnd, hash, dentro, dlinea, caja, corrido, bbox, suelo, cancha } from './bloques.js';
import { arbol } from './arboles.js';
import { Lienzo, PALO } from './coomnes.js';
import { SALESIANO as D } from './salesianodata.js';

export const SAL = { ready: false, tri: 0, arboles: 0 };
const sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const tinte = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const CU = D.cuerpo, v = i => [CU[i][0], CU[i][1]], vs = (a, b) => { const o = []; for (let i = a; i <= b; i++) o.push(v(i)); return o; }, suelto = k => D.sueltos[k].map(p => [p[0], p[1]]);

/* eje de una calle: st(x, y) → [abscisa, desvío (+ a la izquierda del avance)]; pt(s, o) → punto; dir(s) → rumbo */
function eje(P) {
  const S = [0]; for (let k = 1; k < P.length; k++) S.push(S[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
  const tramo = s => { let k = 0; while (k < P.length - 2 && S[k + 1] < s) k++; return k; };
  return { P, S, L: S[S.length - 1],
    st(x, y) { let bd = 1e9, bs = 0, bo = 0; for (let k = 0; k < P.length - 1; k++) { const a = P[k], b = P[k + 1], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / l2, 0, 1), d = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); if (d < bd) { bd = d; bs = S[k] + t * Math.sqrt(l2); bo = dx * (y - a[1]) - dy * (x - a[0]) >= 0 ? d : -d; } } return [bs, bo]; },
    dir(s) { const k = tramo(s), l = S[k + 1] - S[k]; return [(P[k + 1][0] - P[k][0]) / l, (P[k + 1][1] - P[k][1]) / l]; },
    pt(s, o) { const k = tramo(s), a = P[k], b = P[k + 1], l = S[k + 1] - S[k], t = (s - S[k]) / l, dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l; return [a[0] + (b[0] - a[0]) * t - dy * (o || 0), a[1] + (b[1] - a[1]) * t + dx * (o || 0)]; } };
}
/* la carrera 21 (de la transversal 21 hacia el oriente), la transversal 21 (hacia el sur) y el lindero del monte (quebrada y oriente) */
const NOR = eje(D.borde.slice(0, 10).reverse()), T21 = eje(D.borde.slice(9, 14)), LEJ = D.borde.slice(13).concat([D.borde[0]]);
const RET = 6.4;   /* del eje de la calle al cerramiento */
const linN = (s0, s1, o, paso) => { const n = Math.max(1, Math.ceil((s1 - s0) / (paso || 4))), P = []; for (let i = 0; i <= n; i++) P.push(NOR.pt(lerp(s0, s1, i / n), o)); return P; };

/* ───────── cotas ─────────
   La cartografía da el colegio casi a nivel con sus calles (transversal 21 a 1.434–1.435 m, portería a 1.437, canchas de fútbol a
   1.438–1.441); el relieve del juego sube 6 m donde debería subir 3. Estas terrazas conservan los desniveles reales sobre la cota que
   el juego le da a la transversal 21. */
const ZJ = 1437.9, ZN = 1438.8, ZC = 1439.3, Z1 = 1440.6, Z2 = 1443.4, ZQ = 1446.8, zPar = x => 1439.2 + clamp((x - 5220) / 65, 0, 1) * .9;
const F1 = [[5288.8, 5338.2], [5349.1, 5341.3], [5346.4, 5431.5], [5292.4, 5427.7]], F2 = D.campos[1].slice().reverse();
const NUC = [[5174, 5415.5], [5173.8, 5377], [5178.5, 5374.5], [5178.5, 5350], [5208, 5349.5], [5210.5, 5349], [5209, 5272.5], [5257.5, 5272], [5258, 5298], [5305, 5297.5], [5305.5, 5334.5], [5285, 5335], [5285.5, 5371.5], [5263, 5372], [5262.8, 5369.2], [5250.5, 5369.8], [5251, 5413], [5219.5, 5413.5], [5219.8, 5425.5], [5197, 5421.5], [5196.5, 5415.5]];
const T_CASA = [[5254.5, 5384], [5288.5, 5383.5], [5289, 5416.5], [5255.5, 5417]], T_PAR = [[5221, 5417.2], [5253, 5416.8], [5253.5, 5419], [5289.5, 5418.5], [5290, 5430.5], [5252, 5428.5], [5221.5, 5426.5]];
/* jardín redondo, vía del occidente y patio de los buses: una sola terraza, a nivel */
const T_JAR = [[5171.5, 5301], [5205, 5300.5], [5205, 5345], [5179.5, 5345.2], [5173.5, 5346.5], [5173.5, 5370], [5169, 5376], [5169, 5416.2], [5160, 5414], [5146.5, 5410.6], [5150, 5394], [5150.8, 5386.4], [5168, 5385.4], [5168.2, 5360.5], [5167.8, 5340], [5170.4, 5335], [5170.9, 5319.5], [5171.5, 5319]];
const T_QUI = [[5441.5, 5463.5], [5441, 5398], [5449, 5397], [5449, 5340], [5486, 5340], [5497.5, 5360], [5497.5, 5396], [5508, 5418], [5507, 5436], [5490, 5440], [5486, 5464.5]];
const TERR = [{ P: NUC, h: ZN, b: 6 }, { P: T_CASA, h: ZC, b: 4 }, { P: T_PAR, h: zPar, b: 4 }, { P: T_JAR, h: ZJ, b: 5 }, { P: corrido(F1, 1.5), h: Z1, b: 6 }, { P: corrido(F2, 3), h: Z2, b: 7 }, { P: T_QUI, h: ZQ, b: 6 }];
for (const e of TERR) e.bb = bbox(e.P, e.b);
const cota = (e, x) => (typeof e.h === 'function' ? e.h(x) : e.h);
function nivel(x, y, z) {
  for (const e of TERR) if (x >= e.bb[0] && x <= e.bb[2] && y >= e.bb[1] && y <= e.bb[3] && dentro(x, y, e.P)) return cota(e, x);
  for (const e of TERR) { if (x < e.bb[0] || x > e.bb[2] || y < e.bb[1] || y > e.bb[3]) continue; const d = dlinea(x, y, e.P, true); if (d < e.b) z += (cota(e, x) - z) * sm(1 - d / e.b); }
  return z;
}
/* cuánto baja la carrera 21 frente al colegio, por abscisa (0 en las puntas: empalma con el relieve) */
const DEL = [[33, 0], [59, -1], [79, -2], [101, -3], [119, -3.2], [137, -3.2], [154, -2.6], [172, -2], [190, -1.5], [208, -.7], [226, 0]];
const delL = s => { if (s <= DEL[0][0] || s >= DEL[DEL.length - 1][0]) return 0; let k = 0; while (DEL[k + 1][0] < s) k++; return lerp(DEL[k][1], DEL[k + 1][1], (s - DEL[k][0]) / (DEL[k + 1][0] - DEL[k][0])); };
const del = s => (delL(s - 7) + 2 * delL(s) + delL(s + 7)) / 4;
const BB = bbox(D.borde, 30);
function alto(x, y, z) {
  if (x < BB[0] || x > BB[2] || y < BB[1] || y > BB[3]) return z;
  const q = NOR.st(x, y), dd = del(q[0]); let b = z;
  if (dd) b = z + dd * (q[1] >= 0 ? 1 - sm((q[1] - 7) / 17) : 1 - sm((-q[1] - 45) / 25));   /* la calle y, al norte, 17 m de empalme */
  if (!dentro(x, y, D.borde)) return b;
  const d = Math.min(Math.abs(q[1]), Math.abs(T21.st(x, y)[1])); if (d <= RET) return b;   /* las calles no se tocan más */
  const w = sm((d - RET) / 3) * sm(dlinea(x, y, LEJ, false) / 4); return w > 0 ? b + (nivel(x, y, b) - b) * w : b;
}
export function padSalesiano() {
  const pad = { x0: BB[0], y0: BB[1], x1: BB[2], y1: BB[3], top: alto, cut: alto, calles: true };
  (W.pads = W.pads || []).push(pad); SAL.pad = pad;
}

/* ───────── plantas del conjunto ───────── */
const HALL = [v(20), v(21), v(13), v(14)], ALERO = [v(19), v(20), v(15), v(16), v(17), v(18)], BAJO = [v(21), v(22), [5214.1, 5377.3], v(9), v(10), v(11), v(12), v(13)];
const PASO = [[5210.2, 5368.7], [5213.7, 5368.6], [5214.1, 5377.3], [5206.6, 5377.5], [5206.5, 5375.7], [5210.5, 5375.4]];
const ABANICO = vs(28, 38), AULAS = vs(41, 62).concat(vs(73, 94)), ALA_N = [v(40), v(41), v(94), v(95), v(96), v(118), v(5), v(6), v(7), v(26)];
const ALA_S = [[5212.1, 5276], v(68), v(69), v(70), v(71), v(72), v(73), v(62), [5211.2, 5288.5]], SALON = [[5268.8, 5341.5], v(111), v(112), v(116)];
const CASA = [v(3), v(121), v(1), v(2)], GALPON = suelto(20118), BLOQUE = suelto(19103);
const PLAZA = [[5219.5, 5370.2], [5250.5, 5369.8], [5251, 5413], [5226, 5412], [5220.5, 5414]], ISLA = [[5226.5, 5411.5], [5250.5, 5410.5], [5251, 5421], [5240, 5422], [5228.5, 5421]];
const CORTE = [[5197.5, 5413.6], [5220.5, 5414], [5221.6, 5426.6], [5218.6, 5430.2], [5197.4, 5426.4]];
const PARQ = [[5220.5, 5414], [5226, 5412], [5228, 5421.5], [5240, 5422.5], [5251, 5421.5], [5253, 5418.6], [5281.5, 5418], [5281.8, 5428.6], [5221.6, 5426.6]];
const PATIO_B = [[5144.5, 5410.5], [5149.5, 5394], [5150.2, 5385.8], [5167.2, 5385], [5167.8, 5361], [5168.2, 5340], [5169.5, 5321.2], [5187, 5320.6], [5187, 5327.5], [5180.5, 5331], [5180.5, 5338], [5186, 5341.5], [5186, 5349.5], [5177.5, 5349.8], [5174.8, 5377.5], [5173.5, 5378.5], [5174.5, 5412.6], [5179, 5413.6], [5197.5, 5413.6], [5197.4, 5426.4], [5176, 5419.6], [5160, 5415.6], [5147.5, 5412]];
const CANCHAS = [0, 1, 2].map(k => [[5259.2 + k * 15.3, 5301], [5273.4 + k * 15.3, 5301], [5273.4 + k * 15.3, 5332], [5259.2 + k * 15.3, 5332]]);
const PISCINAS = [[[5452.8, 5364.3], [5470, 5364.3], [5470, 5390.5], [5452.8, 5390.5]], [[5480.5, 5383.4], [5491, 5383.4], [5491, 5392.2], [5480.5, 5392.2]], [[5481.4, 5366.6], [5491, 5366.6], [5491, 5375.4], [5481.4, 5375.4]]];
const DECK = [[5448.7, 5362.2], [5496, 5362.2], [5496, 5395], [5479.6, 5399.3], [5448.7, 5399.3]], KIOSCO = [5186.6, 5334];
/* la portería, por abscisas de la carrera 21: tapia con lámina, pilar, portón, garita, portón, pilar, tapia con lámina */
const PT = { t0: 76.5, p0: 81.8, a0: 82.1, a1: 89.1, g0: 89.5, g1: 93.1, b0: 93.5, b1: 101.5, p1: 101.8, t1: 107.1 }, PT2 = [319.5, 324.7];
const FAROLAS = [[5222, 5372.5], [5222, 5410], [5249, 5372.5], [5249, 5408], [5236, 5427.6], [5266, 5427.8], [5200, 5424], [5216.5, 5423], [5199.6, 5333.3], [5257.8, 5316], [5172.5, 5360], [5172.5, 5398], [5448, 5399.5], [5474, 5361]];

/* ───────── antes de levantar la ciudad: lo genérico que sobra, las vías de servicio y la siembra ───────── */
const planta = (x, y, h, esp) => { x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; const ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0), key = Math.round(x * 2) + '_' + Math.round(y * 2); W.forceTree = W.forceTree || new Map(); if (!W.forceTree.has(key)) (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); W.forceTree.set(key, { sp: 0, h, m3: 1 }); arbol(x, y, h, esp, null); SAL.arboles++; };
function siembra() {
  const R = rnd(8136), en = (P, n, f) => { const bb = bbox(P, 0); let k = 0, t = 0; while (k < n && t++ < n * 30) { const x = lerp(bb[0], bb[2], R()), y = lerp(bb[1], bb[3], R()); if (dentro(x, y, P) && dlinea(x, y, P, true) > .7) { f(x, y); k++; } } };
  /* palmas reales tras el seto, a los dos lados de la portería */
  for (const s of [50, 57, 64, 71, 110, 115.5, 121, 127]) { const p = NOR.pt(s, -RET - 2.6); planta(p[0], p[1], 12 + R() * 3.5, 'real'); }
  /* isla del parqueadero y jardín al sur de la casa: árboles grandes */
  for (const [x, y, h, e] of [[5231.5, 5416.5, 11, 'mango'], [5238.5, 5417.6, 12.5, 'saman'], [5245.5, 5416, 10, 'mango'], [5247.5, 5419.6, 8, 'ficus'], [5263.5, 5378, 11, 'mango'], [5270.5, 5376.5, 13, 'saman'], [5277.5, 5378.5, 10, 'mango'], [5281, 5374.5, 8, 'ficus'],
    [5199.6, 5329.5, 7, 'guayacan'], [5196.5, 5342.5, 6.5, 'rosado'], [5178, 5296, 10, 'mango'], [5190, 5291.5, 11, 'yarumo'], [5201, 5296.5, 7, 'guayacan'], [5176.5, 5310, 9, 'almendro'], [5462, 5433.5, 6.5, 'guayacan'], [5457.5, 5437.5, 4, 'platano'], [5466, 5430, 4, 'platano'],
    [5450, 5396.5, 9, 'plumosa'], [5476.5, 5397.5, 10, 'plumosa'], [5497.5, 5379, 9, 'plumosa'], [5446.5, 5378, 9, 'plumosa'], [5216, 5300, 9, 'mango'], [5236, 5268, 12, 'saman'], [5262, 5290, 10, 'mango'], [5300, 5292.5, 11, 'yarumo']]) planta(x, y, h, e);
  /* canteros del jardín redondo: matas y flores */
  for (const Q of D.canteros) en(Q, 9, (x, y) => planta(x, y, .8 + R() * .8, R() < .4 ? 'flor' : R() < .6 ? 'duranta' : 'arbusto'));
  /* la arboleda entre las dos canchas de fútbol, en dos hileras */
  for (let y = 5351; y < 5434; y += 7.4) { planta(5351.5 + R() * 3, y + R() * 2, 9 + R() * 4, ['mango', 'ficus', 'saman', 'yarumo'][(R() * 4) | 0]); planta(5359 + R() * 3, y + 3.5 + R() * 2, 9 + R() * 4, ['mango', 'ficus', 'mango', 'yarumo'][(R() * 4) | 0]); }
  /* yarumos y mangos tras el seto del norte, guadua sobre la transversal 21 y el monte de la quebrada */
  for (const s of [150, 196, 221, 270, 300, 345, 366, 384]) { const p = NOR.pt(s, -RET - 3 - R() * 2); planta(p[0], p[1], 9 + R() * 3, R() < .5 ? 'yarumo' : 'mango'); }
  for (const s of [108, 116, 124, 133, 141]) { const p = T21.pt(s, 9.5 + R() * 2); planta(p[0], p[1], 12 + R() * 3, 'guadua'); }
  for (let x = 5296; x < 5450; x += 9.5) { planta(x + R() * 4, 5322 + R() * 9 + (x > 5352 ? 0 : -12), 10 + R() * 6, ['guadua', 'yarumo', 'saman', 'mango', 'ceiba'][(R() * 4.3) | 0]); }
  for (let y = 5345; y < 5460; y += 10) planta(5514 + R() * 8, y + R() * 5, 10 + R() * 6, ['guadua', 'yarumo', 'saman', 'mango'][(R() * 4) | 0]);
  /* el talud entre la cancha del oriente y la quinta */
  for (let y = 5346; y < 5396; y += 8) planta(5445 + R() * 1.5, y + R() * 3, 6 + R() * 3, R() < .5 ? 'ficus' : 'almendro');
}
export function prepSalesiano() {
  if (!SAL.pad || !W.cellPT || !W.bHide) return;
  let nh = 0; for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (W.bHide[b] || x < BB[0] || x > BB[2] || y < BB[1] || y > BB[3]) continue; if (dentro(x, y, D.borde)) { W.bHide[b] = 1; nh++; } }
  SAL.ocultos = nh;
  /* vías de servicio y senderos de dentro: los tiende este módulo */
  let nv = 0; if (W.ways) for (const Q of W.ways) { const n = Q.length / 2; if (n < 2 || Q.rio || !(Q.cls >= 5)) continue; let den = 0; for (let k = 0; k < n; k++) { const x = Q[k * 2], y = Q[k * 2 + 1]; if (x > BB[0] && x < BB[2] && y > BB[1] && y < BB[3] && (dentro(x, y, D.borde) || dlinea(x, y, D.borde, true) < 1.5)) den++; } if (den === n) { Q.park = 1; nv++; for (const k of ['sinAnden', 'sinPoste', 'sinFarola']) Q[k] = () => true; } }
  SAL.vias = nv;
  if (W.junc) for (const J of W.junc) if (J.x > BB[0] && J.x < BB[2] && J.y > BB[1] && J.y < BB[3] && dentro(J.x, J.y, D.borde) && dlinea(J.x, J.y, D.borde, true) > 3) { J.sinAnden = true; J.plano = true; J.lift = -10; }
  { const prev = W.sinZona; W.sinZona = (x, y) => (prev && prev(x, y)) || (x > BB[0] && x < BB[2] && y > BB[1] && y < BB[3] && dentro(x, y, D.borde)); }   /* las canchas las pinta este módulo */
  const m = new Mascara(BB[0], BB[1], BB[2], BB[3], 2); for (const e of TERR) m.poli(e.P, 2); m.poli(PATIO_B, 1); m.poli(GALPON, 1.5); m.poli(PARQ, 1); m.poli(CORTE, 2); m.linea(linN(22, 395, -RET - .8, 6), 3); m.aplica(); SAL.mask = m;
  if (META.labels) { const L = META.labels; if (!L.some(l => /Salesiano/i.test(l[0]))) L.push(['Colegio Salesiano', 5236, 5390, 2]); }
  siembra();
}

/* ───────── materiales y calcas ───────── */
function materiales(O) {
  const R = rnd(977), DS = THREE.DoubleSide, M = {}, liso = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .85, metalness: 0 }, o || {}));
  const piso = map => new THREE.MeshStandardMaterial({ map, roughness: .93, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -3 });
  const ruido = (c, w, h, n, cols, a) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect(R() * w, R() * h, 1 + R() * (a || 4), 1 + R() * (a || 4)); } };
  M.liso = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, metalness: 0, side: DS });
  M.nar = liso(0xe2742b, { roughness: .75 }); M.cre = liso(0xeddfa8); M.bla = liso(0xf1f0ea, { roughness: .6 }); M.lam = liso(0x9da2a5, { roughness: .45, metalness: .5 }); M.vid = liso(0x26323a, { roughness: .25, metalness: .3 }); M.rojo = liso(0xc9372c, { roughness: .6, side: DS }); M.kio = liso(0x4f4a45, { roughness: .9 }); M.red = liso(0xd9d9d4, { roughness: .7 });
  /* seto alto: follaje menudo (una vuelta, 2,5 m) */
  M.seto = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, side: DS, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#3f6a2c'; c.fillRect(0, 0, w, h); ruido(c, w, h, 5200, ['rgba(22,48,18,.5)', 'rgba(96,140,56,.45)', 'rgba(60,100,36,.5)', 'rgba(140,170,80,.22)', 'rgba(14,30,12,.4)'], 7); })) });
  /* malla contra balones y reja de barrotes blancos, recortadas */
  M.malla = new THREE.MeshStandardMaterial({ roughness: .8, side: DS, alphaTest: .35, map: rep(tex(64, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(214,216,212,1)'; for (let k = 0; k < w; k += 16) { c.fillRect(k, 0, 2.6, h); c.fillRect(0, k, w, 2.6); } })) });
  M.reja = new THREE.MeshStandardMaterial({ roughness: .6, side: DS, alphaTest: .5, map: rep(tex(64, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#f4f4f0'; for (let x = 1; x < w; x += 8) c.fillRect(x, 0, 3.2, h); c.fillRect(0, 2, w, 7); c.fillRect(0, h - 12, w, 7); c.fillRect(0, h * .52, w, 4); })) }); M.reja.map.wrapT = THREE.ClampToEdgeWrapping;
  /* baldosa de barro de patios y piscina (2,4 m), cebra azul y blanca de la portería (1,6 m) y concreto claro de la plaza (4 m) */
  M.barro = piso(rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#b9683f'; c.fillRect(0, 0, w, h); const K = ['#c8774b', '#c06f45', '#cf8053', '#b96940']; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { c.fillStyle = K[(R() * K.length) | 0]; c.fillRect(i * 32 + 1, j * 32 + 1, 30, 30); } ruido(c, w, h, 900, ['rgba(60,30,16,.12)', 'rgba(240,210,180,.08)']); })));
  M.cebra = piso(rep(tex(64, 64, (c, w, h) => { c.fillStyle = '#eceae2'; c.fillRect(0, 0, w, h); c.fillStyle = '#2f62b0'; c.fillRect(0, 0, w / 2, h / 2); c.fillRect(w / 2, h / 2, w / 2, h / 2); }))); M.cebra.polygonOffsetFactor = -3; M.cebra.polygonOffsetUnits = -6;
  M.plaza = piso(rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#a9a69c'; c.fillRect(0, 0, w, h); for (let k = 0; k < 6; k++) { c.fillStyle = 'rgba(' + (R() < .5 ? '70,70,66' : '214,210,198') + ',.12)'; c.fillRect(((R() * 2) | 0) * w / 2, ((R() * 2) | 0) * h / 2, w / 2, h / 2); } ruido(c, w, h, 7000, ['rgba(60,60,55,.1)', 'rgba(240,240,228,.1)'], 3); c.fillStyle = 'rgba(40,40,38,.4)'; for (const q of [0, .5]) { c.fillRect(q * w, 0, 2, h); c.fillRect(0, q * h, w, 2); } })));
  M.pasto = piso(rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#5a8c42'; c.fillRect(0, 0, w, h); ruido(c, w, h, 7000, ['rgba(30,70,25,.22)', 'rgba(160,190,90,.16)', 'rgba(110,90,50,.08)']); })));
  /* lámina asalmonada del bloque de tres pisos (3 m) */
  M.salm = new THREE.MeshStandardMaterial({ roughness: .8, metalness: .05, side: DS, map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#c9a493'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { c.fillStyle = 'rgba(0,0,0,.1)'; c.fillRect(x, 0, 2, h); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x + 3, 0, 2, h); } ruido(c, w, h, 260, ['rgba(90,60,50,.12)', 'rgba(255,240,230,.1)'], 12); })) });
  O.T.salm = M.salm;
  return M;
}
function calcas() {
  const A = new Lienzo(1024, 256);
  A.add('rotulo', 8.8, .74, 112, d => { d.rr(0, 0, 8.8, .74, '#eddfa8'); d.texto('COLEGIO SALESIANO', 4.4, .15, .52, '#2e2621', '700', PALO); });
  A.add('calado', 2.4, 1, 100, d => { d.rr(0, 0, 2.4, 1, '#dccc92'); for (let j = 0; j < 4; j++) for (let i = 0; i < 10; i++) d.r(.1 + i * .225, .1 + j * .215, .16, .15, '#463f34'); });
  A.add('diez', .6, .6, 160, d => { d.c.clearRect(0, 0, 200, 200); d.c.fillStyle = '#c8281e'; d.c.beginPath(); d.c.arc(d.X(.3), d.Y(.3), .29 * d.sx, 0, 6.2832); d.c.fill(); d.c.fillStyle = '#f6f6f2'; d.c.beginPath(); d.c.arc(d.X(.3), d.Y(.3), .225 * d.sx, 0, 6.2832); d.c.fill(); d.texto('10', .3, .19, .3, '#1c1c1c', '700', PALO); });
  return A;
}

/* ───────── la obra ───────── */
export function buildSalesiano() {
  if (!SAL.pad || !SAL.mask) return;
  const O = new Obra('salesiano'), S = O.S, T = O.T, R = rnd(4409), M = materiales(O), A = calcas(), cal = A.mat(1); TRK.nightMats = (TRK.nightMats || []).concat([cal]);
  const Bc = O.buf(cal, false), Bp = O.buf(M.liso), CRE = tinte('#eddfa8'), CAL = tinte('#f3ead2'), LUCES = [];
  const p3 = (p, z) => [p[0], p[1], z], un = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const rotulo = (k, c, nr, w, h, z0) => { const dx = -nr[1], dy = nr[0], a = [c[0] - dx * w / 2, c[1] - dy * w / 2], b = [c[0] + dx * w / 2, c[1] + dy * w / 2]; Bc.quad(p3(a, z0), p3(b, z0), p3(b, z0 + h), p3(a, z0 + h), A.uv(k)); };
  /* seto: una banda de follaje de alto h y grueso g sobre la línea P, con el lomo desigual */
  let ns = 0; const seto = (P, h, g) => { const B = O.buf(M.seto), alt = j => h * (.9 + .22 * hash(j * 1.7 + 3)), t = 2.5;
    for (let k = 0; k < P.length - 1; k++, ns++) { const a = P[k], b = P[k + 1], d = un(a, b), nx = -d[1] * g / 2, ny = d[0] * g / 2, L = Math.hypot(b[0] - a[0], b[1] - a[1]), za = suelo(a[0], a[1]) - .4, zb = suelo(b[0], b[1]) - .4, ha = za + .4 + alt(ns), hb = zb + .4 + alt(ns + 1), u0 = ns * 1.37, u1 = u0 + L / t;
      for (const sg of [1, -1]) B.quad([a[0] + nx * sg, a[1] + ny * sg, za], [b[0] + nx * sg, b[1] + ny * sg, zb], [b[0] + nx * sg * .8, b[1] + ny * sg * .8, hb], [a[0] + nx * sg * .8, a[1] + ny * sg * .8, ha], [u0, 0, u1, 0, u1, (hb - zb) / t, u0, (ha - za) / t]);
      B.quad([a[0] + nx * .8, a[1] + ny * .8, ha], [b[0] + nx * .8, b[1] + ny * .8, hb], [b[0] - nx * .8, b[1] - ny * .8, hb], [a[0] - nx * .8, a[1] - ny * .8, ha], [u0, 0, u1, 0, u1, g / t, u0, g / t]);
      if (k === 0 || k === P.length - 2) { const e = k === 0 ? a : b, ze = k === 0 ? za : zb, he = k === 0 ? ha : hb; B.quad([e[0] + nx, e[1] + ny, ze], [e[0] - nx, e[1] - ny, ze], [e[0] - nx * .8, e[1] - ny * .8, he], [e[0] + nx * .8, e[1] + ny * .8, he], [0, 0, g / t, 0, g / t, (he - ze) / t, 0, (he - ze) / t]); } } };
  /* malla contra balones sobre postes naranja */
  const malla = (P, h) => { const B = O.buf(M.malla, false); let s = 0; for (let k = 0; k < P.length - 1; k++) { const a = P[k], b = P[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), za = suelo(a[0], a[1]), zb = suelo(b[0], b[1]); B.quad(p3(a, za + 2.6), p3(b, zb + 2.6), p3(b, zb + h), p3(a, za + h), [s, 0, s + L, 0, s + L, h - 2.6, s, h - 2.6]); cyl(O.parts, a, za - .3, .07, .06, h + .4, M.nar, 6, false); if (k === P.length - 2) cyl(O.parts, b, zb - .3, .07, .06, h + .4, M.nar, 6, false); s += L; } };
  /* tapia de ladrillo de 3 m, por tramos (cada uno con su cota) */
  const tapia = (P, h) => { for (let k = 0; k < P.length - 1; k++) { const a = P[k], b = P[k + 1], d = un(a, b), nx = -d[1] * .13, ny = d[0] * .13, Q = [[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]], zG = Math.max(suelo(a[0], a[1]), suelo(b[0], b[1])); O.muros(Q, 'gal', zG + h, 1, zG + h - 3.5, { pp: 0, sem: 70 + k }); O.tapa(Q, null, zG + h, T.losa, 4, caja(Q)); } };
  const bus = (p, d) => { const z = suelo(p[0], p[1]); box(O.parts, p, z + .38, 9.2, 2.5, 2.75, d, M.bla); box(O.parts, p, z + 1.62, 9.26, 2.56, .95, d, M.vid); box(O.parts, p, z + .05, 8.2, 2.2, .4, d, O.M.oscuro); };
  const arco = (cj, u, sg) => { const a = cj.pt(u, -3.66), b = cj.pt(u, 3.66), z = suelo(a[0], a[1]); cyl(O.parts, a, z, .06, .06, 2.44, M.bla, 6, false); cyl(O.parts, b, z, .06, .06, 2.44, M.bla, 6, false); beam(O.parts, p3(a, z + 2.44), p3(b, z + 2.44), .12, .12, M.bla, false);
    const a2 = cj.pt(u + sg * 1.6, -3.66), b2 = cj.pt(u + sg * 1.6, 3.66); O.buf(M.malla, false).quad(p3(a, z + 2.44), p3(b, z + 2.44), p3(b2, z), p3(a2, z), [0, 0, 7.3, 0, 7.3, 2.9, 0, 2.9]); };

  /* ── 1. suelos: plaza, corte de la portería, patio de los buses, parqueadero, isla, jardín redondo y patios de baldosa ── */
  O.losa(PATIO_B, null, .1, M.plaza, 4, null, 2.5); O.losa(PLAZA, null, .05, M.plaza, 4); O.losa(CORTE, null, .07, M.plaza, 4, null, 2.5); O.losa(PARQ, null, .06, S.asf, 4, null, 3); O.losa(ISLA, null, .16, M.pasto, 4);
  O.losa([[5231, 5402], [5242, 5401.6], [5242.2, 5406.6], [5231.2, 5407]], null, .09, M.barro, 2.4);   /* la figura del piso de la plaza */
  O.losa([[5210.4, 5416.4], [5213.6, 5416.4], [5214.6, 5428.6], [5211.2, 5428.2]], null, .1, M.cebra, 1.6);   /* el paso azul y blanco hasta la marquesina */
  { const j0 = [[5188, 5320.6], [5210, 5320], [5210.4, 5346.2], [5188.6, 5347]]; O.losa(j0, null, .05, S.tie, 6); for (const Q of D.canteros) { O.losa(Q, null, .12, M.pasto, 4); const n = Q.length; for (let k = 0; k < n; k++) { const a = Q[k], b = Q[(k + 1) % n], z = Math.max(suelo(a[0], a[1]), suelo(b[0], b[1])); beam(O.parts, p3(a, z + .12), p3(b, z + .12), .16, .22, O.M.hormigon, false); } } }
  O.losa(D.patios[0].slice().reverse(), null, .06, M.barro, 2.4);   /* el patio de la casa */
  O.losa([[5214.2, 5348.2], [5223.3, 5347.8], [5223.5, 5357.7], [5214.4, 5358.1]], null, .06, M.barro, 2.4); O.losa([[5247.8, 5346.9], [5257, 5346.5], [5257.2, 5356.4], [5247.9, 5356.6]], null, .06, M.barro, 2.4);
  for (const k of [44, 48, 52, 56, 76, 80, 84, 88]) O.losa(vs(k, k + 3), null, .05, M.barro, 2.4);   /* los patios entre los dientes */
  /* vía de servicio de la quinta y senda de tierra que rodea la cancha del oriente */
  O.cinta([NOR.pt((PT2[0] + PT2[1]) / 2, -RET + 2.4), [5436.6, 5452], [5437.4, 5432], [5440.5, 5410], [5444.5, 5399], [5447.5, 5392]], 2, .06, S.tie, 6);
  { const Q = corrido(F2, 2.6); O.losa(Q, [F2.slice().reverse()], .04, S.tie, 6); }
  /* frente de la portería: del cerramiento a la calzada, concreto */
  { const Q = [NOR.pt(PT.a0, -RET), NOR.pt(PT.b1, -RET), NOR.pt(PT.b1 + 1.5, -3.4), NOR.pt(PT.a0 - 1.5, -3.4)]; O.losa(Q, null, .24, M.plaza, 4, null, 3); }
  { const Q = [NOR.pt(PT2[0], -RET), NOR.pt(PT2[1], -RET), NOR.pt(PT2[1] + 1, -3.4), NOR.pt(PT2[0] - 1, -3.4)]; O.losa(Q, null, .24, M.plaza, 4, null, 3); }

  /* ── 2. coliseo ── */
  { const z0 = ZN, [sw, se, ne, nw] = HALL, zw = z0 + 7, ze = z0 + 8.8, eE = un(sw, se), eN = un(sw, nw), Lw = Math.hypot(se[0] - sw[0], se[1] - sw[1]), Ln = Math.hypot(nw[0] - sw[0], nw[1] - sw[1]);
    O.muros(HALL, 'coz', zw, 2, z0, { pp: 0, sem: 3 });
    Bp.tri(p3(nw, zw), p3(ne, zw), p3(ne, ze), null, CRE); Bp.tri(p3(se, zw), p3(sw, zw), p3(se, ze), null, CRE); Bp.quad(p3(se, zw), p3(ne, zw), p3(ne, ze), p3(se, ze), null, CRE);
    beam(O.parts, p3(nw, zw + .02), p3(ne, ze + .02), .42, .3, M.nar); beam(O.parts, p3(sw, zw + .02), p3(se, ze + .02), .42, .3, M.nar); beam(O.parts, p3(se, ze + .02), p3(ne, ze + .02), .42, .3, M.nar);
    for (const q of [se, ne]) box(O.parts, q, z0, .5, .5, 8.8, eE, M.nar);   /* pilastras de las esquinas altas */
    const P = (a, b) => [sw[0] + eE[0] * a + eN[0] * b, sw[1] + eE[1] * a + eN[1] * b, lerp(zw, ze, a / Lw) + .12];
    O.buf(T.fib).quad(P(-.6, -.35), P(Lw + .25, -.35), P(Lw + .25, Ln + .35), P(-.6, Ln + .35), [0, 0, (Lw + .85) / 3, 0, (Lw + .85) / 3, (Ln + .7) / 3, 0, (Ln + .7) / 3]);
    O.edificio(ALERO, null, { n: 1, e: 'sal', r: 'fib', pp: .2, z0 }, 11); O.edificio(BAJO, null, { n: 1, e: 'sal', r: 'fib', pp: .9, z0 }, 12); O.cobertizo(PASO, { m: 'fib', h: 3 });
    /* alero de teja del costado sur */
    { const a = [sw[0] - 2.4 * eE[0], sw[1] - 2.4 * eE[1]], b = [sw[0] + 19.5 * eE[0], sw[1] + 19.5 * eE[1]], a2 = [a[0] - eN[0] * 2.3, a[1] - eN[1] * 2.3], b2 = [b[0] - eN[0] * 2.3, b[1] - eN[1] * 2.3]; O.buf(T.teja).quad(p3(a2, z0 + 2.55), p3(b2, z0 + 2.55), p3(b, z0 + 3.3), p3(a, z0 + 3.3), [0, 0, 9, 0, 9, 1, 0, 1]); for (let k = 0; k <= 5; k++) cyl(O.parts, [lerp(a2[0], b2[0], k / 5) + eN[0] * .15, lerp(a2[1], b2[1], k / 5) + eN[1] * .15], z0 - .2, .07, .07, 2.75, M.cre, 6); }
    /* muro del rótulo, sobre el cuerpo bajo y de cara a la portería; delante, la marquesina naranja con los dos tanques */
    const a = v(12), b = v(11), d = un(a, b), nr = [-d[1], d[0]], c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    box(O.parts, c, z0 + 4.3, L + .5, .3, 2.5, d, M.cre); box(O.parts, c, z0 + 6.8, L + .9, .46, .32, d, M.nar); box(O.parts, [a[0] - d[0] * .1, a[1] - d[1] * .1], z0, .55, .55, 7.2, d, M.nar);
    rotulo('rotulo', [c[0] + nr[0] * .17, c[1] + nr[1] * .17], nr, 8.8, .74, z0 + 5.95); rotulo('calado', [c[0] + nr[0] * .17 + d[0] * 2.2, c[1] + nr[1] * .17 + d[1] * 2.2], nr, 2.4, 1, z0 + 4.65);
    const m = [c[0] + nr[0] * 2.7 - d[0] * .6, c[1] + nr[1] * 2.7 - d[1] * .6]; box(O.parts, m, z0 + 3.05, 11.4, 5, .5, d, M.nar); box(O.parts, m, z0 + 3, 11, 4.6, .08, d, M.cre, false);
    for (const [u, w] of [[-5.2, 2.1], [0, 2.1], [5.2, 2.1]]) cyl(O.parts, [m[0] + d[0] * u + nr[0] * w, m[1] + d[1] * u + nr[1] * w], z0 - .2, .15, .15, 3.3, M.cre, 8);
    for (const u of [-3.4, -1.3]) cyl(O.parts, [m[0] + d[0] * u - nr[0] * 1.2, m[1] + d[1] * u - nr[1] * 1.2], z0 + 3.55, .85, .85, 1.35, M.cre, 14);
    LUCES.push([m[0], m[1], z0]); }

  /* ── 3. salón en abanico: muros de 3,5 m y, encima, el tímpano hasta el alero que da la cartografía; cubierta en gajos ── */
  { const z0 = ZN, hC = [5.9, 3.5, 4.7, 5.3, 4.7, 5.6, 5, 5.3, 4.7, 3.5, 5.9], cc = [5197, 5364], zc = z0 + 6.7, n = ABANICO.length, Bf = O.buf(T.fib);
    O.muros(ABANICO, 'sal', z0 + 3.5, 1, z0, { pp: 0, sem: 21 });
    for (let i = 0; i < n; i++) { const a = ABANICO[i], b = ABANICO[(i + 1) % n], za = z0 + hC[i], zb = z0 + hC[(i + 1) % n];
      Bp.quad(p3(a, z0 + 3.5), p3(b, z0 + 3.5), p3(b, zb), p3(a, za), null, CRE); beam(O.parts, p3(a, za + .05), p3(b, zb + .05), .3, .22, M.nar, false);
      Bf.tri(p3(a, za + .1), p3(b, zb + .1), [cc[0], cc[1], zc], [a[0] / 3, a[1] / 3, b[0] / 3, b[1] / 3, cc[0] / 3, cc[1] / 3]); }
    O.edificio([v(38), v(39), v(27), v(28)], null, { n: 1, e: 'sal', r: 'fib', pp: .2, z0 }, 22); }

  /* ── 4. aulas en espina de pescado, alas norte y sur, salón oriental y sus anexos ── */
  { const z0 = ZN;
    O.edificio(AULAS, D.patios.slice(1), { n: 2, e: 'sal', r: 'fib', pp: .3, z0 }, 31);
    O.edificio(ALA_N, null, { n: 2, e: 'sal', r: 'dos', m: 'fib', z0 }, 32); O.edificio(ALA_S, null, { n: 1, e: 'sal', r: 'fib', pp: .3, z0 }, 33);
    O.edificio(SALON, null, { n: 2, e: 'coz', r: 'cua', m: 'fib', z0 }, 34);
    O.cobertizo([[5265.8, 5335.7], [5282.6, 5335.2], [5282.9, 5341], [5266, 5341.5]], { m: 'met', h: 4.4, paso: 5.5 });
    O.edificio([[5261.1, 5346.3], [5266.4, 5346.3], [5266.7, 5353.1], [5261.4, 5353.2]], null, { n: 1, e: 'sal', r: 'met', pp: .2, z0 }, 35);
    O.edificio([[5261.4, 5353.2], [5266.7, 5353.1], [5266.9, 5365], [5261.3, 5365.3]], null, { n: 1, e: 'sal', r: 'fib', pp: .2, z0 }, 36);
    O.edificio([v(102), v(103), [5261.4, 5352.6], v(101)], null, { n: 1, e: 'sal', r: 'fib', pp: .2, z0 }, 37);
    O.cobertizo([v(5), v(119), v(120), v(4)], { m: 'fib', h: 2.8, paso: 4.6 });
    /* cubiertas translúcidas: la del remate norte de la espina y la del segundo patio de luz */
    O.tapa([[5225.6, 5354.2], [5245.4, 5353.5], [5245.5, 5356.9], [5225.7, 5357.6]], null, z0 + 7.75, T.plast, 3, caja(AULAS)); O.tapa(D.patios[2].slice().reverse(), null, z0 + 7.45, T.plast, 3, caja(AULAS)); }

  /* ── 5. casa del patio, con sus dos anexos del oriente ── */
  O.edificio(CASA, [D.patios[0]], { n: 2, e: 'sal', r: 'cua', m: 'fib', z0: ZC }, 41);
  O.edificio([v(121), v(122), v(123), v(124)], null, { n: 1, e: 'sal', r: 'fib', pp: .15, z0: ZC }, 42); O.edificio([v(125), v(126), v(127), v(0)], null, { n: 1, e: 'sal', r: 'fib', pp: .15, z0: ZC }, 43);

  /* ── 6. bloque de tres pisos, quiosco del jardín y caseta del parqueadero ── */
  O.edificio(BLOQUE, null, { n: 3, e: 'sal', r: 'cua', m: 'salm', z0: ZJ }, 51);
  { const z = suelo(KIOSCO[0], KIOSCO[1]); cyl(O.parts, KIOSCO, z - .2, 5.5, 5.5, .34, O.M.hormigon, 24, false); cyl(O.parts, KIOSCO, z + 2.7, 6.1, .2, 1.9, M.kio, 20); for (let k = 0; k < 8; k++) cyl(O.parts, [KIOSCO[0] + Math.cos(k * .7854) * 5, KIOSCO[1] + Math.sin(k * .7854) * 5], z, .11, .11, 2.75, O.M.madera, 6); }
  O.edificio(suelto(19173), null, { n: 1, e: 'sal', r: 'cua', m: 'teja', z0: zPar(5285) }, 52);

  /* ── 7. galpones de la transversal 21 y tapia de la esquina ── */
  { const Z = GALPON.map(p => suelo(p[0], p[1])).sort((a, b) => a - b), zG = Z[Z.length >> 1] + .2, zT = zG + 3.5; O.muros(GALPON, 'gal', zT, 1, zG, { pp: .2, sem: 61 }); O.cuatroAguas(GALPON, null, zT + .2, T.fib, 3, caja(GALPON), { pend: .2, alto: 1.7 });
    tapia([GALPON[10], T21.pt(8, RET + .6), NOR.pt(11, -RET - .2), NOR.pt(22, -RET - .2)], 3); }

  /* ── 8. canchas: tres múltiples con sus tableros y las dos de fútbol con sus arcos ── */
  O.losa([[5258.4, 5299.6], [5304.6, 5299.6], [5304.6, 5333.4], [5258.4, 5333.4]], null, .05, M.plaza, 4);
  { const mc = cancha('multi'); for (const Q of CANCHAS) { const cj = caja(Q); O.losa(Q, null, .09, mc, 0, cj); for (const sg of [-1, 1]) { const p = cj.pt(sg * (cj.L / 2 + .3), 0), z = suelo(p[0], p[1]), q = cj.pt(sg * (cj.L / 2 - .9), 0); cyl(O.parts, p, z, .09, .09, 3.1, O.M.poste, 6); beam(O.parts, p3(p, z + 3.05), p3(q, z + 3.05), .1, .1, O.M.poste, false); box(O.parts, q, z + 2.75, .06, 1.8, 1.1, [cj.ux, cj.uy], M.bla, false); } } }
  { const mp = cancha('pasto'); for (const Q of [F1, F2]) { const cj = caja(Q); O.losa(Q, null, .07, mp, 0, cj, 6); for (const sg of [-1, 1]) arco(cj, sg * (cj.L / 2 - 2.6), sg); } }

  /* ── 9. la quinta del oriente: casas de teja, piscinas con su piso de baldosa y quiosco ── */
  { const QS = { n: 1, e: 'cas', r: 'cua', m: 'teja', z0: ZQ, col: CAL }; for (const k of [20117, 19186, 19190, 21871, 22341]) O.edificio(suelto(k), null, QS, k % 89);
    O.edificio(suelto(19178), null, { n: 1, e: 'cas', r: 'losa', pp: .9, z0: ZQ, col: tinte('#e9e7df') }, 75); O.kiosco(suelto(21878), { m: 'teja', h: 2.6 }); O.cobertizo(suelto(20116), { m: 'met', h: 2.8 });
    O.edificio([[5460, 5342], [5481.4, 5342], [5481.4, 5350.7], [5460, 5350.7]], null, { n: 1, e: 'cas', r: 'losa', pp: .4, z0: ZQ, col: CAL }, 77); for (const k of [19110, 19111]) O.edificio(suelto(k), null, { n: 1, e: 'cas', r: 'gris', pp: .2, col: CAL }, k % 89);
    O.losa(DECK, null, .05, M.barro, 2.4); for (const Q of PISCINAS) { O.losa(corrido(Q, .35), null, .1, S.con, 2); O.losa(Q, null, .14, S.agua, 4); } }

  /* ── 10. cerramiento: seto alto, malla contra balones, tapias con lámina, pilares, portones y garita ── */
  seto(linN(22, PT.t0, -RET - .9, 3.6), 3.7, 1.9); seto(linN(PT.t1, PT2[0] - .4, -RET - .9, 3.6), 3.7, 1.9); seto(linN(PT2[1] + .4, 395, -RET - .9, 3.6), 3.7, 1.9);
  { const P = []; for (let s = 103.5; s <= 147; s += 3.6) P.push(T21.pt(s, RET + .9)); seto(P, 3.4, 1.8); }
  seto([[5217.6, 5379.5], [5218, 5395], [5218.4, 5411.2]], 1.5, 2.2);   /* el seto entre el coliseo y la plaza */
  malla(linN(177, 238, -RET - 2.3, 7.6), 8.2); malla(linN(258, 317, -RET - 2.3, 7.4), 8.2);
  { const pilar = s => { const p = NOR.pt(s, -RET), z = suelo(p[0], p[1]); box(O.parts, p, z - .3, .5, .5, 3, NOR.dir(s), M.nar); const l = new THREE.Mesh(new THREE.SphereGeometry(.2, 10, 8), O.M.luz); l.position.set(p[0], z + 2.9, -p[1]); l.updateMatrix(); l.matrixAutoUpdate = false; O.parts.add(l); };
    const lamina = (s0, s1) => { const c = NOR.pt((s0 + s1) / 2, -RET), z = Math.max(suelo(NOR.pt(s0, -RET)[0], NOR.pt(s0, -RET)[1]), suelo(NOR.pt(s1, -RET)[0], NOR.pt(s1, -RET)[1])), d = NOR.dir((s0 + s1) / 2); box(O.parts, c, z - .5, s1 - s0, .3, 1.5, d, M.nar); box(O.parts, c, z + 1, s1 - s0 - .2, .06, 1.5, d, M.lam); };
    const porton = (s0, s1) => { const a = NOR.pt(s0, -RET - .35), b = NOR.pt(s1, -RET - .35), za = suelo(a[0], a[1]), zb = suelo(b[0], b[1]), L = s1 - s0, d = un(a, b), nr = [-d[1], d[0]]; O.buf(M.reja).quad(p3(a, za + .12), p3(b, zb + .12), p3(b, zb + 2.3), p3(a, za + 2.3), [0, 0, L / .9, 0, L / .9, 1, 0, 1]);
      const c = [lerp(a[0], b[0], .62), lerp(a[1], b[1], .62)], zc = lerp(za, zb, .62) + 1.2; for (const [r, mt, o] of [[.62, M.bla, .05], [.3, M.rojo, .07]]) for (const sg of [1, -1]) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28), mt); m.position.set(c[0] + nr[0] * o * sg, zc, -(c[1] + nr[1] * o * sg)); m.rotation.y = Math.atan2(nr[0] * sg, -nr[1] * sg) + Math.PI; m.updateMatrix(); m.matrixAutoUpdate = false; m.userData.keep = 1; O.parts.add(m); } };
    lamina(PT.t0, PT.p0 - .3); pilar(PT.p0); porton(PT.a0, PT.a1); porton(PT.b0, PT.b1); pilar(PT.p1); lamina(PT.p1 + .3, PT.t1);
    /* garita: crema, con ventana corrida oscura, zócalo y cornisa naranja */
    { const c = NOR.pt((PT.g0 + PT.g1) / 2, -RET - 1.5), z = suelo(c[0], c[1]), d = NOR.dir(PT.g0); box(O.parts, c, z - .3, 3.5, 3.1, 3, d, M.cre); box(O.parts, c, z - .3, 3.56, 3.16, .8, d, M.nar); box(O.parts, c, z + 1.15, 3.6, 3.2, 1, d, M.vid); box(O.parts, c, z + 2.6, 4.5, 4.1, .55, d, M.nar);
      for (const [u, w] of [[-1.75, -1.55], [1.75, -1.55], [-1.75, 1.55], [1.75, 1.55]]) box(O.parts, [c[0] + d[0] * u - d[1] * w, c[1] + d[1] * u + d[0] * w], z - .3, .22, .22, 3, d, M.cre); LUCES.push([c[0], c[1] - 3, z]); }
    /* señal de velocidad junto al paso */
    { const p = [5216.2, 5421.5], z = suelo(p[0], p[1]); cyl(O.parts, p, z, .04, .04, 2.3, O.M.poste, 6, false); rotulo('diez', [p[0], p[1] + .06], [0, 1], .6, .6, z + 1.75); }
    /* portón de la quinta: dos pilares blancos y reja */
    { const a = NOR.pt(PT2[0] + .3, -RET), b = NOR.pt(PT2[1] - .3, -RET), za = suelo(a[0], a[1]), zb = suelo(b[0], b[1]); O.buf(M.reja).quad(p3(a, za + .1), p3(b, zb + .1), p3(b, zb + 2.1), p3(a, za + 2.1), [0, 0, 5, 0, 5, 1, 0, 1]); for (const s of PT2) { const p = NOR.pt(s, -RET); box(O.parts, p, suelo(p[0], p[1]) - .3, .45, .45, 2.8, NOR.dir(s), M.bla); } } }

  /* ── 11. carros, buses y farolas ── */
  for (let k = 0; k < 7; k++) if (R() < .85) O.carro([5257.6 + k * 2.75, 5420.6], [0, -1], (R() * 97) | 0);
  for (const [x, y, dx, dy] of [[5183, 5340.5, -1, 0], [5183, 5343.3, -1, 0], [5183, 5346.1, -1, 0], [5172.5, 5324.2, 1, 0], [5172.5, 5327.2, 1, 0], [5183.6, 5323, 0, 1], [5226, 5376, 0, 1], [5229, 5376, 0, 1], [5246, 5380, 1, 0], [5246, 5383, 1, 0], [5234, 5425, 1, 0]]) if (R() < .9) O.carro([x, y], [dx, dy], (R() * 97) | 0);
  bus([5155.6, 5410], [.97, .24]); bus([5152.4, 5405], [.97, .24]); bus([5157.3, 5389], [.03, 1]);
  for (const p of FAROLAS) { O.farola(p, 5); LUCES.push([p[0], p[1], suelo(p[0], p[1])]); }

  /* ── 12. de noche: el charco de luz de cada farola ── */
  { const tP = tex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, '#8a8a8a'); gr.addColorStop(1, '#000'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), mPool = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: 0xfff0d2, emissiveMap: tP, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); mPool.userData.night = .3;
    const pg = new THREE.Group(); for (const q of LUCES) { const m = new THREE.Mesh(new THREE.CircleGeometry(8, 20).rotateX(-Math.PI / 2), mPool); m.position.set(q[0], q[2] + .3, -q[1]); pg.add(m); } const pm = mergeStatic(pg); pm.traverse(o => { if (o.isMesh) { o.renderOrder = 9; o.castShadow = false; o.receiveShadow = false; } }); O.extra.push(pm); TRK.nightMats = (TRK.nightMats || []).concat([mPool]); }

  const g = O.fin(); G.scene.add(g); SAL.group = g; SAL.tri = O.tri; SAL.luces = LUCES.length; SAL.ready = true;
}
