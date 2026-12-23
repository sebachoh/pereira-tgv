/* ───────── Makro (Dosquebradas) ─────────
   El almacén mayorista de la «glorieta Makro»: la manzana entre la avenida del Ferrocarril, la calle 14, la avenida Simón Bolívar y la
   calle 15, a 80 m de la vía del tren. Las plantas y las alturas salen de la cartografía 1:1.000 del IGAC (makrodata.js); la manzana,
   de OpenStreetMap; cubiertas, colores y cerramientos, de la foto aérea y de las vistas de calle.

   · Nave de 90 × 78 m de lámina blanca, con la cubierta a dos aguas muy tendidas (cumbrera de norte a sur) y sus siete franjas.
   · Muelle de carga al occidente, de cara al tren: andén, portones, marquesina de canto rojo, camiones y el rótulo en lo alto.
   · Frente al oriente: alero rojo sobre columnas, muro bajo rojo, vestíbulo y pabellón de bóveda roja de la entrada, con su
     escalera a la calle 15; cobertizo de los carros de mercado.
   · Parqueadero en descenso hacia la avenida: tres filas dobles con seis cobertizos de sombra, dos cobertizos azules de motos,
     mástiles rojos de reflectores, ficus en alcorques, la casa de teja y la caseta del suroriente.
   · Estación de servicio en la entrada de la avenida: marquesina de canto blanco y remate verde, islas con surtidores, caseta,
     jardín tapiado con palmas y el tótem.
   · Patio de maniobras: cobertizo largo contra la avenida del Ferrocarril, tanque rojo de agua con su baranda, cuarto de bombas,
     casetas, portería y portón corredizo hacia la calle 15.
   · Cerramiento de reja roja, muro de contención del norte y del oriente y palmas reales en la berma de la calle 15.

   El relieve del juego trae aquí la nave como si fuera un lomo y un hueco que no existe en la calle 14: el módulo deja el lote en sus
   niveles (padMakro), sube la calle 14 hasta 4,7 m y corrige la calle 15 (entre −2,4 y +2,6 m) para que queden como en la cartografía.
   Los rótulos llevan el nombre en letra de palo con el color de la marca, no el logotipo. Aproximado: los colores de las fachadas
   que no dan a la calle, la posición de mástiles, ficus y camiones, el alto del tótem y el nivel del lote, que queda unos 40 cm por
   encima del cartografiado porque la avenida Simón Bolívar del juego va más alta que la real. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, M as META, gz } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { mergeStatic } from './merge.js';
import { tex } from './landmarks.js';
import { box, cyl, beam } from './victoria.js';
import { Obra, Mascara, rnd, dentro, dlinea, caja, corrido, bbox, areaP, suelo } from './bloques.js';
import { arbol } from './arboles.js';
import { Lienzo, PALO } from './coomnes.js';
import { MAKRO as D } from './makrodata.js';

export const MAK = { ready: false, tri: 0, arboles: 0 };
const sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const tinte = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

/* ───────── ejes de la nave ─────────
   Origen en su esquina suroccidental; u corre hacia el oriente por el muro sur y v hacia el norte. Las calles 14 y 15 y la avenida
   Simón Bolívar son paralelas a estos ejes; la avenida del Ferrocarril los corta al sesgo. */
const A0 = [3924.5, 4541.4], UX = .93556, UY = -.35319, EU = [UX, UY], EV = [-UY, UX], OE = [-UX, -UY], SU = [UY, -UX], LU = 90.3, LV = 78.2;
const S = (u, v) => [A0[0] + UX * u - UY * v, A0[1] + UY * u + UX * v];
const uv = (x, y) => { const dx = x - A0[0], dy = y - A0[1]; return [dx * UX + dy * UY, -dx * UY + dy * UX]; };
const R4 = (u0, v0, u1, v1) => [S(u0, v0), S(u1, v0), S(u1, v1), S(u0, v1)];
const PL = Q => Q.map(q => S(q[0], q[1]));
const ccw = P => (areaP(P) < 0 ? P.slice().reverse() : P);
const suelto = (k, du) => ccw(D.sueltos[k].map(p => { if (!du) return [p[0], p[1]]; const q = uv(p[0], p[1]); return S(q[0] + du, q[1]); }));

/* eje de una calle: st(x, y) → [abscisa, desvío (+ a la izquierda del avance)]; pt(s, o) → punto; dir(s) → rumbo */
function eje(P) {
  const Sa = [0]; for (let k = 1; k < P.length; k++) Sa.push(Sa[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
  const tramo = s => { let k = 0; while (k < P.length - 2 && Sa[k + 1] < s) k++; return k; };
  return { P, S: Sa, L: Sa[Sa.length - 1],
    st(x, y) { let bd = 1e9, bs = 0, bo = 0; for (let k = 0; k < P.length - 1; k++) { const a = P[k], b = P[k + 1], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / l2, 0, 1), d = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); if (d < bd) { bd = d; bs = Sa[k] + t * Math.sqrt(l2); bo = dx * (y - a[1]) - dy * (x - a[0]) >= 0 ? d : -d; } } return [bs, bo]; },
    dir(s) { const k = tramo(s), l = Sa[k + 1] - Sa[k]; return [(P[k + 1][0] - P[k][0]) / l, (P[k + 1][1] - P[k][1]) / l]; },
    pt(s, o) { const k = tramo(s), a = P[k], b = P[k + 1], l = Sa[k + 1] - Sa[k], t = (s - Sa[k]) / l, dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l; return [a[0] + (b[0] - a[0]) * t - dy * (o || 0), a[1] + (b[1] - a[1]) * t + dx * (o || 0)]; } };
}
/* calle 14 (hacia el oriente: el lote queda a la izquierda), calle 15 (hacia el oriente: el lote a la derecha), avenida del
   Ferrocarril (hacia el norte: el lote a la derecha) y calzada occidental de la avenida Simón Bolívar (hacia el norte: a la izquierda) */
const C14 = eje([[3896.1, 4535.6], [4083.1, 4463.3]]);
const C15 = eje([[3904.7, 4654.1], [3915.6, 4647.5], [3930.4, 4641.7], [3950.5, 4633.5], [3974.7, 4623.6], [4077.6, 4584.0], [4080.3, 4583.1], [4122.2, 4565.0]]);
const FER = eje([[3896.1, 4535.6], [3897.2, 4588.5], [3897.4, 4600.2], [3900.3, 4627.2], [3901.2, 4650.0], [3904.7, 4654.1]]);
const SB = eje([[4083.1, 4463.3], [4107.3, 4528.8], [4111.6, 4539.2], [4122.2, 4565.0]]);
const R14 = 6.1, R15 = 6.1, RF = 6.6, RS = 6.6;   /* del eje de cada calle al borde de su andén */

/* ───────── cotas ─────────
   Cuánto se corrige cada calle, por abscisa (0 en las puntas: empalma con el relieve). La calle 14 del juego baja a 1.425,5 m frente
   al parqueadero y la cartografía la da a 1.429,6; la calle 15 va 2,4 m alta junto a la nave y 2,6 m baja frente a la estación. */
const tabla = T => { const s0 = T[0][0], s1 = T[T.length - 1][0], l = s => { if (s <= s0 || s >= s1) return 0; let k = 0; while (T[k + 1][0] < s) k++; return lerp(T[k][1], T[k + 1][1], (s - T[k][0]) / (T[k + 1][0] - T[k][0])); };
  return s => (s <= s0 || s >= s1 ? 0 : (l(s - 6) + 2 * l(s) + l(s + 6)) / 4 * sm((s - s0) / 8) * sm((s1 - s) / 8)); };
const del14 = tabla([[38, 0], [47, .28], [55, .52], [62, .52], [70, .62], [74, .9], [89, 1.9], [104, 3], [119, 4.1], [133, 4.7], [148, 4.4], [161, 4.05], [174.5, 2.65], [187.5, 1], [200.5, 0]]);
const del15 = tabla([[12.7, 0], [28.6, -1.2], [50.4, -1.9], [63.4, -2.4], [76.5, -2.3], [92.3, -1.5], [108, -.85], [123.8, .2], [139.5, .7], [155.3, 1.1], [171, 1.8], [186.8, 2.6], [204.8, 2], [220, 1.2], [235.25, 0]]);
/* niveles del lote: piso de la nave, patio de maniobras (1,2 m más bajo: el andén del muelle) y parqueadero, que cae hacia la avenida */
const ZP = 1431.8;
const zYard = v => 1430.6 + .6 * sm((v - 35) / 55);
const zEste = v => 1430.05 - .0145 * Math.max(0, v - 9) - .025 * Math.max(0, 9 - v);
const PU = [[96.6, 0], [105.9, .27], [117.9, .49], [138.9, .73], [158.9, .9], [173.9, 1]];
const pU = u => { if (u <= PU[0][0]) return 0; if (u >= PU[5][0]) return 1; let k = 0; while (PU[k + 1][0] < u) k++; return lerp(PU[k][1], PU[k + 1][1], (u - PU[k][0]) / (PU[k + 1][0] - PU[k][0])); };
/* el escalón del muelle no se le pide al relieve: bajo la nave el suelo sube del patio al piso, donde no se ve */
const zLot = (u, v) => { if (u > 96.6) return ZP + (zEste(v) - ZP) * pU(u); if (u >= 18) return ZP; const zy = zYard(v); return u <= 4 ? zy : zy + (ZP - zy) * sm((u - 4) / 14); };
/* cuánto manda el lote sobre el relieve. Al sur y al occidente, talud; al norte y al oriente, muro de contención (salvo en la rampa
   de salida a la calle 15 y en la entrada de la avenida). corr corre el escalón de los muros hacia dentro: así la malla del terreno,
   que va a cuadros de 6 m, no asoma por fuera del muro (por dentro la tapan los pisos del módulo). */
const VN1 = 83.7, VN2 = 83.1, UE1 = 168.9, UE2 = 167.2;
function peso(u, v, a14, a15, aF, aS, corr) {
  const t = sm((u - 88) / 12), wS = sm((a14 - lerp(6.6, 8.2, t)) / lerp(6, 3.2, t)), wO = sm((aF - 6.9) / 3.4);
  const VN = u > 125 ? VN2 : VN1, muroN = corr ? 1 - sm((v - (VN - corr - 3)) / 3) : 1 - sm((v - (VN - .15)) / .4);
  let wN = lerp(sm((a15 - 6.6) / 6), muroN, sm((u + 14) / 16)); wN = lerp(wN, sm((a15 - 6.3) / 8.6), sm(u - 120.5) * (1 - sm(u - 128.9)));
  const UE = v > 64 ? UE2 : UE1, muroE = corr ? 1 - sm((u - (UE - corr - 3)) / 3) : 1 - sm((u - (UE - .15)) / .4);
  const wE = lerp(muroE, sm((aS - 6.7) / 8.3), sm(v - 58.9) * (1 - sm(v - 68)));
  return Math.min(wS, wO, wN, wE);
}
const BB = bbox(D.borde, 34);
let zA14 = null, zA15 = null, zAF = null, zAS = null;   /* cota del eje de cada calle, por abscisa (se mide en padMakro) */
const k4 = d => { const q = 1 / (d + 1); return q * q * q * q; };
function nivel(x, y, z, corr) {
  if (x < BB[0] || x > BB[2] || y < BB[1] || y > BB[3]) return z;
  const q14 = C14.st(x, y), q15 = C15.st(x, y); let b = z;
  const d14 = del14(q14[0]); if (d14) b += d14 * (q14[1] >= 0 ? 1 - sm((q14[1] - 9) / 20) : 1 - sm((-q14[1] - 8) / 24));
  const d15 = del15(q15[0]); if (d15) b += d15 * (q15[1] <= 0 ? 1 - sm((-q15[1] - 9) / 20) : 1 - sm((q15[1] - 8) / 20));
  if (!dentro(x, y, D.borde)) return b;
  const qF = FER.st(x, y), qS = SB.st(x, y), a14 = Math.abs(q14[1]), a15 = Math.abs(q15[1]), aF = Math.abs(qF[1]), aS = Math.abs(qS[1]);
  const m = Math.min(a14 - R14, a15 - R15, aF - RF, aS - RS); if (m <= 0) return b;   /* calzadas y andenes: no se tocan más */
  /* la berma queda a la cota del eje de su calle (el relieve trae aquí el lomo de la nave) */
  const k1 = k4(a14), k2 = k4(a15), k3 = k4(aF), k5 = k4(aS), e = (zA14(q14[0]) * k1 + zA15(q15[0]) * k2 + zAF(qF[0]) * k3 + zAS(qS[0]) * k5) / (k1 + k2 + k3 + k5), g = b + (e - b) * sm(m / 2.5);
  const q = uv(x, y), w = peso(q[0], q[1], a14, a15, aF, aS, corr);
  return w > 0 ? g + (zLot(q[0], q[1]) - g) * w : g;
}
const cima = (x, y, z) => nivel(x, y, z, 0), corte = (x, y, z) => nivel(x, y, z, 8.5);
export function padMakro() {
  const perfil = (E, dl) => { const n = Math.ceil(E.L / 2) + 2, Z = new Float32Array(n); for (let i = 0; i < n; i++) { const s = Math.min(E.L, i * 2), p = E.pt(s, 0); Z[i] = gz(p[0], p[1]) + (dl ? dl(s) : 0); } return s => { const t = clamp(s / 2, 0, n - 1.001), i = t | 0; return Z[i] + (Z[i + 1] - Z[i]) * (t - i); }; };
  zA14 = perfil(C14, del14); zA15 = perfil(C15, del15); zAF = perfil(FER); zAS = perfil(SB);
  const pad = { x0: BB[0], y0: BB[1], x1: BB[2], y1: BB[3], top: cima, cut: corte, calles: true };
  (W.pads = W.pads || []).push(pad); MAK.pad = pad; MAK.S = S; MAK.uv = uv; MAK.zLot = zLot;
}

/* ───────── cerramiento y pisos ───────── */
const FW = s => FER.pt(s, -7.6);   /* la reja de la avenida del Ferrocarril */
const halla = f => { for (let s = 0; s < FER.L; s += .1) if (f(FW(s))) return s; return FER.L; };
const sW0 = halla(p => C14.st(p[0], p[1])[1] >= 7.2), sWa = halla(p => uv(p[0], p[1])[1] >= .5), sW1 = halla(p => uv(p[0], p[1])[1] >= 81.2);
const lineaW = (a, b) => { const n = Math.max(1, Math.ceil(Math.abs(b - a) / 8)), P = []; for (let i = 0; i <= n; i++) P.push(FW(lerp(a, b, i / n))); return P; };
const SHW = [[-17.9, .5], [-20.4, 7.3], [-26.3, 22.3], [-31.7, 37.9], [-35.4, 48.5], [-37.6, 55.4]];   /* cara occidental del cobertizo largo */
const B22 = [[-36.7, 65.7], [-40.1, 64.8], [-41.7, 71.3], [-38.2, 72.4]];
const FRANJA_S = [FW(sW0), C14.pt(115, 7.2), S(90.45, -.05), S(0, -.05), S(-1.2, .25), S(-13.3, .45), S(-17.9, .5), FW(sWa)];
const FRANJA_O = PL(SHW.concat([[-34.1, 56.6], [-35.3, 61.2]], B22, [[-40.4, 81.1]])).concat(lineaW(sW1, sWa));
const PATIO = PL([[-13.3, .45], [-1.2, .25], [-1.2, 59.8], [-18.6, 59.8], [-20, 60.5], [-20, 78.95], [-33.5, 78.95], [-33.5, 81.4], [-40.4, 81.1], [-38.2, 72.4], [-36.7, 65.7], [-35.3, 61.2], [-34.1, 56.6]].concat(SHW.slice().reverse()));
const PRADO = PL([[-20, 60.5], [-18.6, 59.8], [0, 59.8], [0, 78.25], [4, 78.25], [4, 83.5], [-20.6, 83.5], [-20.6, 78.95], [-20, 78.95]]);
const ASFALTO = PL([[90.4, -4.6], [168.75, -5.2], [168.75, 59.25], [169.25, 59.25], [169.25, 68.65], [167.05, 68.65], [167.05, 82.95], [128.95, 82.95], [128.95, 87.4], [121.45, 87.4], [121.45, 83.5], [90.4, 83.5]]);
const ANDEN = PL([[96.6, 7.9], [96.6, 68.3], [120.5, 68.3], [120.5, 83.5], [4, 83.5], [4, 78.25], [90.35, 78.25], [90.35, 7.9]]);
const FILAS = [12.68, 28.68, 44.68], PLAZAS = R4(104.5, 7.68, 155, 49.68);
const SOMBRAS = [21405, 21406, 21412, 21414, 21422, 21425], MOTOS2 = R4(96.2, -3.7, 106.6, 1);
const FICUS = [[102.9, 12.68], [102.9, 28.68], [102.9, 44.68], [156.7, 12.68], [156.7, 28.68], [156.7, 44.68]];
const MASTILES = [[126.5, 12.68], [126.5, 28.68], [126.5, 44.68], [150, 12.68], [150, 28.68], [150, 44.68]];

/* ───────── antes de levantar la ciudad: lo genérico que sobra, las vías de servicio y la siembra ───────── */
const planta = (p, h, esp) => { const x = Math.round(p[0] * 2) / 2, y = Math.round(p[1] * 2) / 2, ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0), key = Math.round(x * 2) + '_' + Math.round(y * 2); W.forceTree = W.forceTree || new Map(); if (!W.forceTree.has(key)) (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); W.forceTree.set(key, { sp: 0, h, m3: 1 }); arbol(x, y, h, esp, null); MAK.arboles++; };
function siembra() {
  const R = rnd(7719);
  /* palmas reales en la berma de la calle 15, al pie del muro, y en el jardín de la estación */
  for (let u = 9; u < 118; u += 9.6) planta(S(u + R() * 1.5, 86.1), 12 + R() * 3.5, 'real');
  for (const [u, v, h] of [[141, 80.6, 10], [151, 80.4, 11.5], [160.5, 80.2, 10.5], [165.2, 73.4, 9.5]]) planta(S(u, v), h, 'real');
  planta(S(166.2, 60.3), 7, 'plumosa');
  /* la franja verde entre la nave y la calle 14 */
  { const E = ['mango', 'almendro', 'ficus', 'guayacan', 'mango', 'saman', 'ficus', 'almendro', 'rosado']; let k = 0; for (let u = 3; u < 89; u += 10.6, k++) planta(S(u + R() * 2, -4.8 + R() * 1.6), 7 + R() * 3.5, E[k % E.length]); }
  /* ficus recortados en los remates de las filas y duranta en la jardinera de la estación */
  for (const q of FICUS) planta(S(q[0], q[1]), 5 + R(), 'ficus');
  for (let u = 130; u < 155; u += 2.3) planta(S(u, 55.45), .9 + R() * .4, 'duranta');
  for (const [u, v] of [[-17, 62], [-12.5, 80.5], [-3.5, 81.5], [-16.5, 70]]) planta(S(u, v), 1.2 + R() * .8, 'arbusto');
}
export function prepMakro() {
  if (!MAK.pad || !W.cellPT || !W.bHide) return;
  const caj = (x, y) => x > BB[0] && x < BB[2] && y > BB[1] && y < BB[3], en = (x, y) => caj(x, y) && dentro(x, y, D.borde);
  let nh = 0; for (let b = 0; b < W.nb; b++) if (!W.bHide[b] && en(W.bCx[b], W.bCy[b])) { W.bHide[b] = 1; nh++; }
  MAK.ocultos = nh;
  /* vías de servicio del lote: las tiende este módulo. Se dejan las que suben (el puente peatonal de la calle 14) y las que no se
     apartan de la calle (sus accesos) */
  const mias = []; if (W.ways) W.ways.forEach((Q, i) => { const n = Q.length / 2; if (n < 2 || Q.rio || !(Q.cls >= 5)) return; let hondo = 0;
    for (let k = 0; k < n; k++) { const x = Q[k * 2], y = Q[k * 2 + 1]; if (Q.lift && Q.lift[k] > .3) return; if (!caj(x, y)) return; const d = dlinea(x, y, D.borde, true), den = dentro(x, y, D.borde); if (!den && d > 1.5) return; if (den) hondo = Math.max(hondo, d); }
    if (hondo < 14) return; Q.park = 1; mias.push(i); for (const k of ['sinAnden', 'sinPoste', 'sinFarola']) Q[k] = () => true; });
  MAK.vias = mias;
  if (W.junc) for (const J of W.junc) if (en(J.x, J.y) && dlinea(J.x, J.y, D.borde, true) > 9) { J.sinAnden = true; J.plano = true; J.lift = -10; }
  { const prev = W.sinZona; W.sinZona = (x, y) => (prev && prev(x, y)) || en(x, y); }
  const m = new Mascara(BB[0], BB[1], BB[2], BB[3], 2); m.poli(corrido(D.borde, -6.5), 0); m.aplica(); MAK.mask = m;
  if (META.labels) { const L = META.labels; if (!L.some(l => /Makro/i.test(l[0]))) { const c = S(45, 39); L.push(['Makro', Math.round(c[0]), Math.round(c[1]), 2]); } }
  siembra();
}

/* ───────── materiales y calcas ───────── */
function materiales(O) {
  const R = rnd(613), DS = THREE.DoubleSide, M = {}, liso = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .8, metalness: 0 }, o || {}));
  const piso = map => new THREE.MeshStandardMaterial({ map, roughness: .93, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -3 });
  const ruido = (c, w, h, n, cols, a) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect(R() * w, R() * h, 1 + R() * (a || 4), 1 + R() * (a || 4)); } };
  const lamina = (base, o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .55, metalness: .15, side: DS, map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x, 0, 2, h); c.fillStyle = 'rgba(255,255,255,.32)'; c.fillRect(x + 2, 0, 2, h); c.fillStyle = 'rgba(0,0,0,.04)'; c.fillRect(x + 8, 0, 4, h); } ruido(c, w, h, 160, ['rgba(110,110,100,.07)', 'rgba(255,255,255,.08)'], 14); })) }, o || {}));
  M.rojo = liso(0xc4222a, { roughness: .55, side: DS }); M.rojoC = liso(0xd6504a, { roughness: .6, side: DS }); M.bla = liso(0xf0efea, { roughness: .6 }); M.gris = liso(0x8d9194, { roughness: .5, metalness: .35 }); M.zoc = liso(0xa5a39c);
  M.vid = liso(0x24313a, { roughness: .25, metalness: .3 }); M.azul = liso(0x2d62ad, { roughness: .5, metalness: .2, side: DS }); M.verde = liso(0x2f9455, { roughness: .6 }); M.ama = liso(0xe6c020, { roughness: .6 }); M.cre = liso(0xe4d9bb, { roughness: .7, side: DS });
  M.canal = liso(0xaab0b3, { roughness: .5, metalness: .3 }); M.neg = liso(0x1d1f22, { roughness: .7 });
  /* lámina blanca de la nave y lámina roja de aleros y bóveda (una vuelta, 2,4 m) */
  M.lam = lamina('#eceeed'); M.lamR = lamina('#b9262c', { metalness: .25 });
  /* concreto de muros de contención y andenes del muelle (una vuelta, 3 m) */
  M.conc = new THREE.MeshStandardMaterial({ roughness: .95, side: DS, vertexColors: true, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#aeaba2'; c.fillRect(0, 0, w, h); ruido(c, w, h, 6000, ['rgba(60,60,55,.1)', 'rgba(235,235,225,.1)'], 4); for (let k = 0; k < 14; k++) { c.fillStyle = 'rgba(50,55,45,' + (.05 + R() * .08) + ')'; c.fillRect(R() * w, 0, 6 + R() * 18, h * (.3 + R() * .7)); } c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, 0, 2, h); c.fillRect(0, h / 2, w, 2); })) });
  /* reja roja de barrotes, recortada: de lejos se cierra en una banda */
  M.reja = new THREE.MeshStandardMaterial({ roughness: .6, side: DS, alphaTest: .35, map: rep(tex(64, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#c4222a'; for (let x = 1; x < w; x += 8) c.fillRect(x, 4, 3.4, h - 4); c.fillRect(0, 9, w, 6); c.fillRect(0, h - 15, w, 6); c.fillRect(0, 0, 5, h); })) }); M.reja.map.wrapT = THREE.ClampToEdgeWrapping;
  /* muro del muelle: una vuelta son 6 m con su portón enrollable */
  M.muelle = new THREE.MeshStandardMaterial({ roughness: .8, side: DS, map: rep(tex(256, 160, (c, w, h) => { c.fillStyle = '#d5d6d1'; c.fillRect(0, 0, w, h); ruido(c, w, h, 900, ['rgba(70,70,64,.08)', 'rgba(255,255,255,.1)'], 6); const dw = w * 2.9 / 6, dh = h * 3.05 / 3.7, x0 = (w - dw) / 2; c.fillStyle = '#3a3d40'; c.fillRect(x0 - 5, h - dh - 5, dw + 10, dh + 5); c.fillStyle = '#8e9498'; c.fillRect(x0, h - dh, dw, dh); c.fillStyle = 'rgba(0,0,0,.16)'; for (let y = h - dh; y < h; y += 7) c.fillRect(x0, y, dw, 1.5); c.fillStyle = '#e2b81c'; c.fillRect(x0 - 10, h - 30, 5, 30); c.fillRect(x0 + dw + 5, h - 30, 5, 30); c.fillStyle = '#1e1f21'; c.fillRect(x0 - 3, h - 9, dw + 6, 9); })) });
  M.pasto = piso(rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#5a8c42'; c.fillRect(0, 0, w, h); ruido(c, w, h, 7000, ['rgba(30,70,25,.22)', 'rgba(160,190,90,.16)', 'rgba(110,90,50,.08)']); })));
  O.T.mkazul = M.azul; O.T.mkroja = M.lamR;
  return M;
}
function calcas() {
  const A = new Lienzo(1024, 512);
  /* el nombre, en letra de palo y sin fondo: letras sueltas sobre el muro, que de noche se encienden */
  A.add('makro', 9, 2.9, 80, d => { d.texto('makro', 4.5, .62, 2.6, '#cc1f27', '700', PALO); d.e.fillStyle = '#ff3b30'; d.e.textAlign = 'center'; d.e.textBaseline = 'alphabetic'; d.e.font = d.c.font; d.e.fillText('makro', d.X(4.5), d.Y(.62)); });
  A.add('entrada', 3.2, .7, 90, d => { d.rr(0, 0, 3.2, .7, '#c4222a'); d.texto('ENTRADA', 1.6, .17, .42, '#f4f4f0', '700', PALO); });
  A.add('gim', 4, .8, 70, d => { d.rr(0, 0, 4, .8, '#f1f0ea'); d.texto('GIMNASIO', 2, .2, .46, '#22262b', '700', PALO); });
  return A;
}

/* ───────── la obra ───────── */
export function buildMakro() {
  if (!MAK.pad || !MAK.mask) return;
  const O = new Obra('makro'), SL = O.S, T = O.T, R = rnd(5521), M = materiales(O), A = calcas(), cal = A.mat(.9); TRK.nightMats = (TRK.nightMats || []).concat([cal]);
  const Bc = O.buf(cal, false), Bl = O.buf(M.lam), Bz = O.buf(M.zoc), Br = O.buf(M.rojo), Bm = O.buf(M.muelle), LUCES = [];
  const p3 = (p, z) => [p[0], p[1], z], zs = p => suelo(p[0], p[1]), un = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const rotulo = (k, c, nr, w, h, z0) => { const dx = -nr[1], dy = nr[0], a = [c[0] - dx * w / 2, c[1] - dy * w / 2], b = [c[0] + dx * w / 2, c[1] + dy * w / 2]; Bc.quad(p3(a, z0), p3(b, z0), p3(b, z0 + h), p3(a, z0 + h), A.uv(k)); };
  /* paño vertical entre a y b, de z0 a la coronación (que puede ir en pendiente), con la textura en metros */
  const pano = (B, a, b, z0, z1a, z1b, t) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = t || 2.4; B.quad(p3(a, z0), p3(b, z0), p3(b, z1b), p3(a, z1a), [0, z0 / k, L / k, z0 / k, L / k, z1b / k, 0, z1a / k]); };
  /* muro suelto o de contención por una línea de puntos (u, v): corona h metros sobre el lado alto y baja medio metro bajo el lado bajo */
  const lados = q => [S(q[0] + .7, q[1]), S(q[0] - .7, q[1]), S(q[0], q[1] + .7), S(q[0], q[1] - .7)].map(zs), altoM = q => Math.max(...lados(q)), bajoM = q => Math.min(...lados(q));
  const muro = (Q, th, h, col) => { const B = O.buf(M.conc); for (let k = 0; k < Q.length - 1; k++) { const L = Math.hypot(Q[k + 1][0] - Q[k][0], Q[k + 1][1] - Q[k][1]), n = Math.max(1, Math.ceil(L / 6)); for (let i = 0; i < n; i++) { const qa = [lerp(Q[k][0], Q[k + 1][0], i / n), lerp(Q[k][1], Q[k + 1][1], i / n)], qb = [lerp(Q[k][0], Q[k + 1][0], (i + 1) / n), lerp(Q[k][1], Q[k + 1][1], (i + 1) / n)]; B.wall(S(qa[0], qa[1]), S(qb[0], qb[1]), altoM(qa) + h, altoM(qb) + h, bajoM(qa) - .5, bajoM(qb) - .5, th, 3, col); } } };
  /* reja de 2 m sobre una línea de puntos del mapa; zf: cota del pie */
  let sr = 0; const reja = (P, h, zf) => { const B = O.buf(M.reja, false), f = zf || zs; for (let k = 0; k < P.length - 1; k++) { const a = P[k], b = P[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 5)), l = L / n; for (let i = 0; i < n; i++) { const p = [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)], q = [lerp(a[0], b[0], (i + 1) / n), lerp(a[1], b[1], (i + 1) / n)], zp = f(p), zq = f(q); B.quad(p3(p, zp), p3(q, zq), p3(q, zq + h), p3(p, zp + h), [sr / 2.4, 0, (sr + l) / 2.4, 0, (sr + l) / 2.4, 1, sr / 2.4, 1]); sr += l; } } };
  const sobreMuro = h => p => { const q = uv(p[0], p[1]); return altoM(q) + h; };
  const tumbado = (p, z, r, L, dir, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 14), mat); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dir[0], 0, -dir[1])); m.position.set(p[0], z, -p[1]); m.castShadow = true; m.receiveShadow = true; m.updateMatrix(); O.parts.add(m); };

  /* ── 1. suelos: asfalto del parqueadero, plazas pintadas, andenes de concreto, adoquín de la entrada, patio y prados ── */
  O.losa(ASFALTO, null, .05, SL.asf, 4);
  O.losa(PLAZAS, null, .08, SL.par, [5, 16], null, 5, { uv: (x, y) => { const q = uv(x, y); return [q[0] - 104.5, q[1] - FILAS[0]]; } });
  O.losa(ANDEN, null, .09, SL.con, 4);
  O.losa(R4(152, 61.2, 169.25, 68.2), null, .09, SL.ado, 2); O.losa(R4(129.6, 55.5, 152, 73.1), null, .09, SL.con, 4); O.losa(R4(147.6, 73.1, 152.9, 76.9), null, .09, SL.con, 4);
  O.losa(R4(129.6, 73.2, 167.05, 82.95), null, .11, M.pasto, 4); O.losa(R4(157.9, 68.65, 167.05, 73.2), null, .11, M.pasto, 4); O.losa(R4(158.5, 59.45, 168.75, 61.2), null, .11, M.pasto, 4);
  O.losa(ccw(D.surtidor.map(p => [p[0], p[1]])), null, .14, SL.con, 4);
  O.losa(PATIO, null, .06, SL.con, 6, null, 4); O.losa(PRADO, null, .07, M.pasto, 4);
  O.losa(FRANJA_S, null, .06, M.pasto, 4, null, 3); O.losa(FRANJA_O, null, .06, M.pasto, 4, null, 2.5);
  O.cinta([S(-24.2, 79.1), S(-26.4, 84.5), C15.pt(28.6, -3.4)], 3.4, .07, SL.con, 4);   /* del portón a la calle 15 */
  for (const q of FICUS) { const p = S(q[0], q[1]), z = zs(p); box(O.parts, p, z - .2, 1.7, 1.7, .5, EU, M.zoc, false); }

  /* ── 2. nave: zócalo, lámina blanca hasta el alero, hastiales al sur y al norte y cubierta a dos aguas ── */
  const ZE = ZP + 7.8, ZR = ZP + 9.1, UC = LU / 2, zT = u => ZE + (ZR - ZE) * (1 - Math.abs(clamp(u, 0, LU) - UC) / UC);
  { const tramo = (ua, va, ub, vb) => { const a = S(ua, va), b = S(ub, vb), zb = Math.min(zs(a), zs(b), ZP) - .7; pano(Bz, a, b, zb, ZP + 1, ZP + 1, 3); pano(Bl, a, b, ZP + 1, zT(ua), zT(ub)); };
    const US = [0, 11.29, 22.58, 33.86, 45.15, 56.44, 67.73, 79.01, 90.3], UN = [90.3, 79.01, 67.73, 56.44, 45.15, 33.86, 22.58, 17.5];
    for (let k = 0; k < 8; k++) tramo(US[k], 0, US[k + 1], 0);
    for (let k = 0; k < 7; k++) tramo(UN[k], LV, UN[k + 1], LV);
    tramo(17.5, LV, 17.5, 70.3); tramo(17.5, 70.3, 0, 70.3); tramo(90.3, 0, 90.3, 7.9);
    /* oriente: muro bajo rojo al abrigo del alero y lámina encima */
    { const a = S(LU, 7.9), b = S(LU, LV); pano(Br, a, b, ZP - .5, ZP + 5.9, ZP + 5.9); pano(Bl, a, b, ZP + 5.9, ZE, ZE); }
    /* occidente: andén de concreto, franja de portones bajo la marquesina y lámina encima */
    { const V = [70.3, 57, 3, 0]; for (let k = 0; k < 3; k++) { const a = S(0, V[k]), b = S(0, V[k + 1]), zb = Math.min(zs(a), zs(b)) - .7; pano(Bz, a, b, zb, ZP, ZP, 3); const n = k === 1 ? 9 : .18; Bm.quad(p3(a, ZP), p3(b, ZP), p3(b, ZP + 3.7), p3(a, ZP + 3.7), k === 1 ? [0, 0, n, 0, n, 1, 0, 1] : [.02, 0, .02 + n, 0, .02 + n, 1, .02, 1]); }
      pano(Bl, S(0, 70.3), S(0, 0), ZP + 3.7, ZE, ZE); }
    /* cubierta: las costuras corren con la pendiente; siete franjas y unos equipos */
    const Bt = O.buf(T.met), Bn = O.buf(M.canal), ov = .35, t = 2.4;
    const techo = (B, u0, v0, u1, v1, dz) => { const P = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(q => { const m = S(q[0], q[1]); return [m[0], m[1], zT(q[0]) + .12 + (dz || 0)]; }); B.quad(P[0], P[1], P[2], P[3], [v0 / t, u0 / t, v0 / t, u1 / t, v1 / t, u1 / t, v1 / t, u0 / t]); };
    techo(Bt, -ov, -ov, 17.5 - ov, 70.3 + ov); techo(Bt, 17.5 - ov, -ov, UC, LV + ov); techo(Bt, UC, -ov, LU + ov, LV + ov);
    for (let k = 1; k < 7; k++) { const vk = k * LV / 7; techo(Bn, 0, vk - .22, UC, vk + .22, .05); techo(Bn, UC, vk - .22, LU, vk + .22, .05); }
    for (const [u, v] of [[29, 19], [29, 52], [61, 19], [61, 52], [45.15, 72]]) box(O.parts, S(u, v), zT(u) + .1, 3.2, 2.2, 1.3, EU, M.gris);
    /* el nombre: arriba en el muro del muelle, de cara al tren, y sobre el alero del frente */
    rotulo('makro', S(-.08, 24), OE, 9, 2.9, ZP + 4.3); rotulo('makro', S(LU + .08, 44), EU, 5.6, 1.8, ZP + 5.95); }
  /* cuarto de máquinas de la esquina noroccidental, más bajo */
  { const z0 = zLot(9, 74); O.edificio(R4(0, 70.3, 17.5, LV), null, { n: 1, e: 'blq', r: 'gris', pp: .8, z0 }, 11); for (const u of [5, 11.5]) box(O.parts, S(u, 74.2), z0 + 4.3, 3, 2, 1.1, EU, M.gris); }

  /* ── 3. muelle: andén, marquesina de canto rojo con sus tirantes, grada del extremo norte y camiones ── */
  { const zy0 = zYard(0), zy1 = zYard(60), zc0 = ZP + 3.75, zc1 = ZP + 3.5, a = S(0, .1), b = S(-5.1, .1), c = S(-5.1, 59.9), d = S(0, 59.9);
    box(O.parts, S(-.6, 30), zy0 - .6, 1.2, 59.8, ZP - zy0 + .6, EU, M.zoc);
    O.buf(T.met).quad(p3(b, zc1), p3(a, zc0), p3(d, zc0), p3(c, zc1), [0, 0, 0, 5.1 / 2.4, 59.8 / 2.4, 5.1 / 2.4, 59.8 / 2.4, 0]);
    beam(O.parts, p3(b, zc1 - .1), p3(c, zc1 - .1), .14, .5, M.rojo); beam(O.parts, p3(b, zc1 - .1), p3(a, zc0 - .1), .14, .5, M.rojo); beam(O.parts, p3(c, zc1 - .1), p3(d, zc0 - .1), .14, .5, M.rojo);
    for (let v = 6; v < 59; v += 12) beam(O.parts, p3(S(0, v), ZP + 5.7), p3(S(-4.9, v), zc1 + .1), .07, .07, M.rojo, false);
    for (let i = 0; i < 5; i++) box(O.parts, S(-.6, 60.05 + i * .3), zy1 - .3, 1.2, .3, (ZP - zy1) * (1 - (i + 1) / 6) + .3, EU, M.zoc);
    const camion = (v, k) => { const z = zYard(v); box(O.parts, S(-5.2, v), z + 1.05, 7.4, 2.5, 2.75, EU, O.M.blanco); box(O.parts, S(-5.6, v), z + .45, 9.4, 2.1, .6, EU, M.neg); box(O.parts, S(-10.1, v), z + .7, 2.1, 2.4, 2.2, EU, O.M.carro[k % O.M.carro.length]); box(O.parts, S(-10.95, v), z + 1.85, .5, 2.2, .85, EU, M.vid); };
    camion(22, 0); camion(34, 4); camion(49.5, 3);
    for (const v of [12, 30, 48]) LUCES.push([...S(-3, v), zYard(v), 9]); }

  /* ── 4. frente: alero rojo sobre columnas, local bajo del sur, vestíbulo, pabellón de bóveda y cobertizo de los carros ── */
  { const a = S(LU, 7.9), b = S(95, 7.9), c = S(95, LV), d = S(LU, LV), z0 = ZP + 5.9, z1 = ZP + 4;
    O.buf(M.lamR).quad(p3(a, z0), p3(b, z1), p3(c, z1), p3(d, z0), [0, 0, 0, 5.1 / 2.4, 70.3 / 2.4, 5.1 / 2.4, 70.3 / 2.4, 0]);
    beam(O.parts, p3(b, z1 - .12), p3(c, z1 - .12), .12, .3, M.rojo);
    for (let i = 0; i <= 12; i++) cyl(O.parts, S(94.85, 7.9 + i * 70.3 / 12), ZP - .2, .09, .09, 4.1, M.rojo, 8);
    for (const v of [20, 38, 56]) LUCES.push([...S(93, v), ZP, 8]);
    box(O.parts, S(93.25, 13.3), ZP - .3, 5.9, 10.2, 2.9, EU, M.bla); box(O.parts, S(93.3, 13.3), ZP + 2.6, 6.3, 10.6, .22, EU, M.rojo); rotulo('gim', S(96.25, 13.3), EU, 4, .8, ZP + 1.5); }
  { const u0 = 95.7, um = 105.6, u1 = 120.5, v0 = 69, v1 = 79.25, zA = zLot(u0, 73), zB = zLot(um, 73), zV = zB + 2.55, n = 8, Bv = O.buf(M.lamR), arco = t => zV + 1.05 * Math.sin(Math.PI * t);
    box(O.parts, S((u0 + um) / 2, 73.25), zB - .4, um - u0, 9.9, zA + 3.3 - zB + .4, EU, M.rojoC); box(O.parts, S((u0 + um) / 2, 73.25), zA + 3.3, um - u0 + .4, 10.3, .22, EU, M.rojo);
    box(O.parts, S(um + .04, 73.25), zB + .05, .08, 5.6, 2.5, EU, M.vid);   /* la puerta de vidrio, hacia el pabellón */
    const US = [um + .1, (um + u1) / 2, u1 - .1];
    for (let j = 0; j < n; j++) { const ta = j / n, tb = (j + 1) / n, va = lerp(v0, v1, ta), vb = lerp(v0, v1, tb);
      Bv.quad(p3(S(um, va), arco(ta)), p3(S(u1, va), arco(ta)), p3(S(u1, vb), arco(tb)), p3(S(um, vb), arco(tb)), [um / 2.4, va / 2.4, u1 / 2.4, va / 2.4, u1 / 2.4, vb / 2.4, um / 2.4, vb / 2.4]);
      for (const u of US) beam(O.parts, p3(S(u, va), arco(ta) - .08), p3(S(u, vb), arco(tb) - .08), .12, .14, M.rojo, false); }
    for (const u of US) for (const v of [v0 + .1, v1 - .1]) { const p = S(u, v), z = zs(p); cyl(O.parts, p, z - .2, .09, .09, zV - z + .2, M.rojo, 8); }
    for (const v of [v0 + .1, v1 - .1]) beam(O.parts, p3(S(um, v), zV), p3(S(u1, v), zV), .12, .16, M.rojo, false);
    rotulo('entrada', S(u1 + .06, 74.1), EU, 3.2, .7, zV + .1); LUCES.push([...S(113, 74), zLot(113, 74), 8]); }
  O.cobertizo(suelto(21435), { m: 'mkroja', h: 2.7, paso: 4 });

  /* ── 5. parqueadero: cobertizos de sombra y de motos, casa de teja y caseta del suroriente, mástiles y carros ── */
  for (const k of SOMBRAS) O.cobertizo(suelto(k), { m: 'gris', h: 2.5, paso: 5.9 });
  O.cobertizo(suelto(21401), { m: 'mkazul', h: 2.3, paso: 5 }); O.cobertizo(MOTOS2, { m: 'mkazul', h: 2.3, paso: 5 });
  O.edificio(suelto(18510, -1.3), null, { n: 1, e: 'cas', r: 'cua', m: 'teja', col: tinte('#efe6d2') }, 21);
  O.edificio(suelto(18505), null, { n: 1, e: 'cas', r: 'losa', pp: .25, col: tinte('#f1efe8') }, 22);
  for (const q of MASTILES) { const p = S(q[0], q[1]), z = zs(p); cyl(O.parts, p, z - .3, .17, .1, 12.3, M.rojo, 8); cyl(O.parts, p, z + 11.6, .75, .75, .1, M.gris, 12, false);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .6, e = [Math.cos(a), Math.sin(a)]; box(O.parts, [p[0] + e[0] * .75, p[1] + e[1] * .75], z + 11.25, .5, .3, .32, e, O.M.luz, false); } LUCES.push([p[0], p[1], z, 15]); }
  for (const vc of FILAS) for (let i = 0; i < 20; i++) for (const sg of [-1, 1]) if (R() < .42) O.carro(S(104.5 + 1.25 + i * 2.5, vc + sg * 2.6), sg > 0 ? EV : SU, (R() * 97) | 0);
  for (const [u, v, d] of [[166.4, 30, EU], [166.4, 35, EU], [166.4, 45, OE], [110, 2.5, SU], [150, -1.6, SU], [147.4, -1.6, EV]]) if (R() < .85) O.carro(S(u, v), d, (R() * 97) | 0);

  /* ── 6. estación de servicio: marquesina, islas y surtidores, caseta, tótem y tapias del jardín ── */
  { const cu = 141.9, cv = 63.85, c = S(cu, cv), z = zs(c), zc = z + 4.7;
    box(O.parts, c, zc, 15.4, 7.5, .9, EU, M.bla); box(O.parts, c, zc + .9, 15.5, 7.6, .22, EU, M.verde);
    for (const du of [-3.9, 3.9]) { const p = S(cu + du, cv), zp = zs(p); cyl(O.parts, p, zp, .26, .26, zc - zp, M.bla, 12); box(O.parts, p, zp, 4.6, 1.3, .2, EU, M.zoc);
      for (const dd of [-1.4, 1.4]) { const q = S(cu + du + dd, cv); box(O.parts, q, zp + .2, .9, .55, 1.55, EU, M.rojo); box(O.parts, q, zp + 1.75, .92, .57, .38, EU, M.bla); } }
    for (const du of [-5, 0, 5]) for (const dv of [-2, 2]) box(O.parts, S(cu + du, cv + dv), zc - .04, 1, 1, .05, EU, O.M.luz, false);
    rotulo('makro', S(cu + 7.74, cv), EU, 2.6, .84, zc + .04); rotulo('makro', S(cu, cv - 3.79), SU, 2.6, .84, zc + .04); rotulo('makro', S(cu, cv + 3.79), EV, 2.6, .84, zc + .04);
    LUCES.push([c[0], c[1], z, 11]); O.carro(S(138, 61.75), OE, 3); }
  { const P = suelto(21433), cj = caja(P), c = [cj.cx, cj.cy], z = zs(c), d = [cj.ux, cj.uy]; box(O.parts, c, z - .3, cj.L, cj.W, 3.6, d, M.bla); box(O.parts, c, z - .3, cj.L + .06, cj.W + .06, 1, d, M.rojo); box(O.parts, c, z + 1.2, cj.L + .08, cj.W + .08, 1.05, d, M.vid); box(O.parts, c, z + 2.9, cj.L + .5, cj.W + .5, .45, d, M.rojo); LUCES.push([...S(143.3, 71.4), z, 7]); }
  { const cj = caja(suelto(21431)), c = [cj.cx, cj.cy]; box(O.parts, c, zs(c) - .2, cj.L, cj.W, 2, [cj.ux, cj.uy], M.gris); }
  { const p = S(163.2, 60.3), z = zs(p); for (const s of [-1.1, 1.1]) box(O.parts, [p[0] + EU[0] * s, p[1] + EU[1] * s], z - .3, .28, .28, 9, EU, M.rojo); box(O.parts, p, z + 5.5, 3, .34, 3.2, EU, M.bla); box(O.parts, p, z + 4.1, 3, .34, 1.3, EU, M.rojo);
    for (const sg of [1, -1]) rotulo('makro', [p[0] + EV[0] * .19 * sg, p[1] + EV[1] * .19 * sg], [EV[0] * sg, EV[1] * sg], 2.7, .87, z + 6.7); }
  const CAL = [1.32, 1.33, 1.34];
  muro([[129.4, VN2], [UE2, VN2], [UE2, 68.5], [157.9, 68.5]], .25, 1.7, CAL); muro([[129.4, 68.9], [129.4, VN2]], .25, 1.5, CAL); muro([[128.9, 54.8], [155.3, 54.8]], .25, 1);

  /* ── 7. patio de maniobras: cobertizo largo, bodega, portería, tanque, cuarto de bombas y casetas ── */
  { const Pw = PL(SHW), Bw = O.buf(M.conc), mats = [T.fib, T.fib, T.fib, M.lamR, M.cre], fin = [];
    for (let k = 0; k < 5; k++) { const a = Pw[k], b = Pw[k + 1], d = un(a, b), nr = [d[1], -d[0]], a2 = [a[0] + nr[0] * 3.5, a[1] + nr[1] * 3.5], b2 = [b[0] + nr[0] * 3.5, b[1] + nr[1] * 3.5], za = zYard(SHW[k][1]), zb = zYard(SHW[k + 1][1]), L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      Bw.wall(a, b, za + 4.1, zb + 4.1, za - .6, zb - .6, .2, 3);
      O.buf(mats[k]).quad(p3(a2, za + 2.7), p3(b2, zb + 2.7), p3(b, zb + 4.15), p3(a, za + 4.15), [0, 0, L / 2.4, 0, L / 2.4, 1.6, 0, 1.6]);
      const m = Math.max(1, Math.round(L / 5.5)); for (let i = 0; i < m; i++) { const p = [lerp(a2[0], b2[0], i / m) - nr[0] * .15, lerp(a2[1], b2[1], i / m) - nr[1] * .15]; cyl(O.parts, p, lerp(za, zb, i / m) - .2, .08, .08, 2.9, O.M.poste, 6); }
      if (k === 0) fin.push([a, a2, za]); if (k === 4) fin.push([b, b2, zb]); }
    for (const [a, a2, z] of fin) Bw.wall(a, a2, z + 4.1, z + 2.7, z - .6, z - .6, .2, 3); }
  O.edificio(ccw(PL(B22)), null, { n: 1, e: 'blq', r: 'met', pp: .3, z0: zYard(68) }, 31);
  O.edificio(R4(-33.5, 79.2, -30.6, 83.1), null, { n: 1, e: 'cas', r: 'losa', pp: .3, z0: zYard(81), col: tinte('#f1efe8') }, 32);
  { const c = [D.tanque[0], D.tanque[1]], z = zs(c), r = D.tanque[2]; cyl(O.parts, c, z - .3, r, r, 8.3, M.rojo, 28); cyl(O.parts, c, z + 8, r + .05, .4, .7, M.rojo, 28);
    const g = new THREE.CylinderGeometry(r - .05, r - .05, 1.05, 28, 1, true), au = g.attributes.uv; for (let i = 0; i < au.count; i++) au.setX(i, au.getX(i) * 11); const m = new THREE.Mesh(g, M.reja); m.position.set(c[0], z + 8.5, -c[1]); m.updateMatrix(); O.parts.add(m);
    box(O.parts, [c[0] + EU[0] * (r + .06), c[1] + EU[1] * (r + .06)], z, .1, .5, 8.6, EU, M.gris, false); }
  for (const [k, h] of [[21452, 1.9], [21453, 2.8], [21456, 3], [21458, 2.6], [21462, 2.3]]) { const cj = caja(suelto(k)), c = [cj.cx, cj.cy], z = zs(c), d = [cj.ux, cj.uy]; box(O.parts, c, z - .2, cj.L, cj.W, h + .2, d, M.bla); box(O.parts, c, z + h, cj.L + .3, cj.W + .3, .12, d, M.gris); }
  muro([[-7.1, 65.2], [-7.2, 63.8], [-2.1, 63.7], [-2, 68.3], [-10.9, 68.5], [-10.9, 66.8]], .2, 2.6); muro([[-4.2, 63.2], [-4.2, 60.9], [-7.8, 61], [-7.9, 63.1]], .2, 1.7);
  { const z = zYard(74); box(O.parts, S(-13.6, 74.6), z, 6.1, 2.45, 2.6, EV, M.bla); tumbado(S(-15.2, 67.6), z + 1.05, .8, 4.2, EU, M.bla); for (const du of [-1.3, 1.3]) box(O.parts, S(-15.2 + du, 67.6), z, .3, 1.2, .4, EU, M.zoc, false); }

  /* ── 8. cerramiento: muros de contención del norte y del oriente, rampa y escalera a la calle 15, portón y rejas ── */
  muro([[-20.8, VN1], [121, VN1]], .3, .3); muro([[UE1, -5.3], [UE1, 59.4]], .3, .3); muro([[UE1, 59.4], [158.5, 59.4]], .25, .6);
  muro([[121, 79.4], [121, 87.4]], .25, .3); muro([[129.4, VN2], [129.4, 87.4]], .25, .25);
  reja(PL([[-20.8, VN1], [111.85, VN1]]), 1.9, sobreMuro(.3)); reja(PL([[115.15, VN1], [121, VN1]]), 1.9, sobreMuro(.3)); reja(PL([[UE1, -5.3], [UE1, 59.4]]), 1.9, sobreMuro(.3));
  reja(PL([[-20.8, VN1], [-20.8, 78.95]]), 2); reja(PL([[-30.6, 79.2], [-27.7, 78.95]]), 2); reja([S(-33.5, 81.4), FW(sW1)], 2);
  reja(lineaW(sW1, sW0), 2.1); reja([FW(sW0), C14.pt(115, 7.2), C14.pt(115, 11.6), C14.pt(193.4, 11.6)], 2);
  { const a = S(-27.7, 78.95), b = S(-20.8, 78.95); reja([a, [lerp(a[0], b[0], .55), lerp(a[1], b[1], .55)]], 2.2); for (const p of [a, b]) box(O.parts, p, zs(p) - .3, .32, .32, 2.9, EU, M.rojo); }   /* el portón corredizo, a medio abrir */
  for (const u of [121.6, 128.8]) { const p = S(u, 79.6); box(O.parts, p, zs(p) - .3, .3, .3, 2.7, EU, M.rojo); }
  { const p = S(70, VN1 + .17); box(O.parts, p, zs(S(70, VN1 + .8)) - .1, 1.3, .06, 2.1, EU, M.rojo, false); }   /* la puerta roja del muro */
  /* escalera del pabellón a la calle 15, con sus barandas amarillas */
  { const uc = 113.5, v0 = VN1 + .15, zt = zLot(uc, VN1 - .5), zb = zs(S(uc, v0 + 4.2)), n = 13, r = (zt - zb) / n;
    for (let i = 0; i < n - 1; i++) box(O.parts, S(uc, v0 + (i + .5) * .3), zb - .4, 3, .3, zt - (i + 1) * r - zb + .4, EU, M.zoc);
    const Bw = O.buf(M.conc); for (const du of [-1.65, 1.65]) { const a = S(uc + du, v0), b = S(uc + du, v0 + 3.75); Bw.wall(a, b, zt + .25, zb + .25, zb - .5, zb - .5, .22, 3); beam(O.parts, p3(a, zt + 1.1), p3(b, zb + 1.1), .06, .06, M.ama, false); for (const f of [0, .5, 1]) { const p = [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; cyl(O.parts, p, lerp(zt, zb, f) + .2, .03, .03, .9, M.ama, 6, false); } } }

  /* ── 9. de noche: el charco de luz de cada reflector ── */
  { const tP = tex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, '#8a8a8a'); gr.addColorStop(1, '#000'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), mPool = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: 0xfff0d2, emissiveMap: tP, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); mPool.userData.night = .3;
    const pg = new THREE.Group(); for (const q of LUCES) { const m = new THREE.Mesh(new THREE.CircleGeometry(q[3] || 8, 20).rotateX(-Math.PI / 2), mPool); m.position.set(q[0], q[2] + .3, -q[1]); pg.add(m); } const pm = mergeStatic(pg); pm.traverse(o => { if (o.isMesh) { o.renderOrder = 9; o.castShadow = false; o.receiveShadow = false; } }); O.extra.push(pm); TRK.nightMats = (TRK.nightMats || []).concat([mPool]); }

  const g = O.fin(); G.scene.add(g); MAK.group = g; MAK.tri = O.tri; MAK.luces = LUCES.length; MAK.ready = true;
}
