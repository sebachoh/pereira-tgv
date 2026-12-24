/* Avenida Santa Mónica (calle 18), en Dosquebradas: de la avenida Simón Bolívar a la carrera 21A y el arranque del puente, 710 m.

   De dónde sale cada cosa:
   · el eje, los sardineles y el perfil: tools/stamonica.py (cartografía 1:1.000 del IGAC donde dibuja el borde de la vía; foto aérea donde no);
   · los predios: el ancho de cada fachada, sus pisos, colores, puertas, avisos y antejardines, de la vista de calle de los dos costados;
     el paramento y la altura, de las construcciones del IGAC. Cada predio es una línea de LOTES;
   · el separador con sus árboles y las farolas de dos brazos, de la vista de calle y la foto aérea.
   El Centro Comercial Santa Mónica (sur, s 22–78) y el hospital (sur, s 257–311) son de otros módulos: aquí solo llega el andén.
   Aproximado: el relieve del juego se aparta hasta 4 m de las cotas oficiales, así que la avenida sigue la pendiente del IGAC asentada en
   ese relieve (DELTA); el ancho del separador, los fondos de los predios, el orden exacto de puertas y ventanas y las especies de árboles
   se tantearon. Los avisos llevan nombre solo cuando se lee en la vista de calle; los demás son genéricos (COMIDAS, TIENDA, MUEBLES, REPUESTOS, ALMACÉN, TALLER, ODONTOLOGÍA, VARIEDADES, PAPELERÍA, SALA DE VENTAS). El «ESCOLAR» pintado al final se lee mal en la foto. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, M as META, gzRaw } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { mergeStatic } from './merge.js';
import { tex } from './landmarks.js';
import { box, cyl, beam } from './victoria.js';
import { Obra, Mascara, rnd, hash } from './bloques.js';
import { arbol } from './arboles.js';
import { Lienzo, PALO } from './coomnes.js';
import { STAMONICA as D } from './stamonicadata.js';

export const STAM = { ready: false, listo: false, tri: 0, group: null, faltan: [] };
const PASO = 5, sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const mezcla = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const tabla = (T, s) => { if (s <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (s <= T[i][0]) return lerp(T[i - 1][1], T[i][1], (s - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); return T[T.length - 1][1]; };

/* ───────── el eje: abscisa s desde la Simón Bolívar, desvío o (positivo al norte) ───────── */
const A = D.eje, NA = A.length, LA = (NA - 1) * PASO, TG = A.map((p, i) => { const a = A[Math.max(0, i - 1)], b = A[Math.min(NA - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
const at = s => { const f = clamp(s, 0, LA) / PASO, i = Math.min(NA - 2, f | 0), t = f - i, a = A[i], b = A[i + 1], tx = lerp(TG[i][0], TG[i + 1][0], t), ty = lerp(TG[i][1], TG[i + 1][1], t), l = Math.hypot(tx, ty) || 1; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), tx / l, ty / l]; };
const pt = (s, o) => { const q = at(s); return [q[0] - q[3] * o, q[1] + q[2] * o]; };
const col = (s, k) => { const f = clamp(s, 0, LA) / PASO, i = Math.min(NA - 2, f | 0); return lerp(A[i][k], A[i + 1][k], f - i); };
const BBX = A.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [1e9, 1e9, -1e9, -1e9]);
function st(x, y, lim) {
  if (x < BBX[0] - lim || x > BBX[2] + lim || y < BBX[1] - lim || y > BBX[3] + lim) return null;
  let bi = 0, bd = 1e18; for (let i = 0; i < NA; i += 3) { const dx = x - A[i][0], dy = y - A[i][1], d = dx * dx + dy * dy; if (d < bd) { bd = d; bi = i; } }
  if (bd > (lim + 16) * (lim + 16)) return null;
  let rd = lim * lim, rs = null, ro = 0;
  for (let i = Math.max(0, bi - 4); i < Math.min(NA - 1, bi + 4); i++) { const a = A[i], b = A[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], u = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), i === 0 ? -1 : 0, i === NA - 2 ? 2 : 1), ex = x - a[0] - dx * u, ey = y - a[1] - dy * u, d2 = ex * ex + ey * ey;
    if (d2 < rd) { rd = d2; rs = (i + u) * PASO; ro = dx * ey - dy * ex > 0 ? Math.sqrt(d2) : -Math.sqrt(d2); } }
  return rs === null ? null : [rs, ro];
}
const S0 = 18, S1 = 728, ZC = .1, ZA = .26, ZM = .3, VERDE = 1.35, ANDEN = 2;
/* lo que el relieve del juego queda por encima (o por debajo) del IGAC, muy suavizado */
const DELTA = [[0, 3.7], [60, 2.5], [110, .2], [160, -1.7], [210, -1.7], [260, -.3], [310, 1.4], [350, 1.9], [400, .8], [450, 1.7], [500, 1.2], [560, .3], [620, .5], [730, 0]];
const Pz = s => col(s, 4) + (tabla(DELTA, s - 12) + 2 * tabla(DELTA, s) + tabla(DELTA, s + 12)) / 4;
const eK = (s, sd) => (sd > 0 ? col(s, 3) : -col(s, 2));

/* ───────── las bocas: [costado, de, a, tipo] — c: carrera; g: entrada de conjunto ───────── */
const BOCAS = [[1, 78.5, 93.5, 'c'], [1, 163.5, 175, 'c'], [1, 248, 259, 'c'], [1, 391.5, 403.5, 'c'], [1, 431, 439, 'g'], [1, 459, 464.5, 'g'], [1, 476.5, 482.5, 'g'], [1, 546, 556, 'c'], [1, 629.5, 637, 'g'],
  [-1, 80, 94, 'c'], [-1, 162, 176, 'c'], [-1, 247.5, 257, 'c'], [-1, 311, 320.5, 'c'], [-1, 390, 403.5, 'c'], [-1, 468.5, 475, 'g'], [-1, 500, 508, 'g'], [-1, 545.5, 556, 'c'], [-1, 652.5, 667, 'c']].map(b => ({ sd: b[0], a: b[1], b: b[2], g: b[3] === 'g', c0: (b[1] + b[2]) / 2, c1: (b[1] + b[2]) / 2, hw: 3 }));
const boca = (s, sd) => { for (const b of BOCAS) if (b.sd === sd && s > b.a && s < b.b) return b; return null; };
/* cortes del separador y su medio ancho; al oeste de la carrera 17 es más angosto y va corrido al sur */
const CORTES = [[78, 93], [161, 175], [247, 259], [304, 319], [389, 403], [545, 556], [655, 668]], SEP0 = 19.5, SEP1 = 714;
const hsT = s => tabla([[70, 1.05], [96, 1.65], [545, 1.65], [560, 1.35], [700, 1.4], [714, 1]], s), cSep = s => tabla([[76, -.3], [96, 0]], s);
const hSep = s => { let d = Math.min(s - SEP0, SEP1 - s); for (const c of CORTES) d = Math.min(d, s < (c[0] + c[1]) / 2 ? c[0] - s : s - c[1]); return d <= 0 ? 0 : hsT(s) * Math.sqrt(clamp(d / 1.8, 0, 1)); };
/* franja de pasto entre el sardinel y el andén */
const PASTO = { 1: [[18, 74], [96, 118], [403, 430], [440, 458], [483, 510], [576, 628], [638, 668], [711, 728]], [-1]: [[22, 78], [96, 161], [177, 246], [258, 303], [322, 340], [404, 467], [476, 499], [509, 544], [600, 640], [668, 728]] };
const verde = (s, sd) => { for (const t of PASTO[sd]) if (s > t[0] && s < t[1]) return VERDE; return 0; };
const AJENO = { 1: [], [-1]: [[18, 80], [257, 311]] }, ajeno = (s, sd) => AJENO[sd].some(t => s > t[0] && s < t[1]);

/* ───────── los predios ─────────
   P(costado, de, a, paramento, altura, color, cubierta, pisos de abajo arriba, más)
   cubierta: p placa con antepecho · e lámina tras antepecho · t teja y f fibrocemento a dos aguas con alero a la calle · T y F, con el hastial a la calle.
   pisos: piezas de izquierda a derecha, como se ven desde la calle —
     v ventana · V ventana ancha · r con reja negra · R con reja blanca · a de arco · q de cuadrícula · o redonda · x ventanilla · y vidrio alto verdoso
     b balcón · p puerta de madera · P puerta blanca · N puerta de hierro · g G m garaje blanco, negro, de madera · c cortina metálica
     t vitrina · T local abierto · l local cerrado con vidriera · . paño liso
   más: pb color del primer piso · zoc zócalo · vol vuelo de los pisos altos · cor cornisas entre pisos · pil pilastras · br color de baranda · bs antepecho macizo
     av avisos [calca, fracción, cota] · tol toldos [de, a, cota, vuelo, color] · mar aleros [cota, vuelo, color, de, a, postes] · cer cerca [desvío, muro, color, reja, color]
     piso del antejardín (con, ped, pas) · car carros · L y R pisos de las fachadas laterales · tq tanque de agua · F fondo · pta puertas en el muro de la cerca */
const LOTES = [], P = (sd, a, b, o, h, c, t, pi, mas) => LOTES.push(Object.assign({ sd, a, b, o, h, c, t, pi, k: LOTES.length }, mas || {}));
const BL = '#eeece5', CR = '#ecdfbf', GR = '#b9bbb8', OC = '#d9a441', LAD = 'lad', NG = '#1d1f21', TJ = '#a2523a';
/* — norte, de la Simón Bolívar a la carrera 17 — */
P(1, 20.5, 31, 12.2, 9.4, '#8ea2b4', 'p', ['t T', 'b b', 'b b'], { pb: '#e9ece8', bs: '#dfe5ea', av: [['cruz', .5, 2.75]], cor: '#dfe5ea', piso: 'pas', vol: .5, tq: 1 });
P(1, 31, 43.5, 12.5, 12.1, BL, 'p', ['g p g T', 'b v b', 'b v b', 'V v V'], { vol: .7, cor: '#cfcdc5', av: [['tienda', .84, 2.7]], br: '#8d9396', tq: 1, car: [.3] });
P(1, 43.5, 54, 12, 5.6, '#ecc53c', 'e', ['T p T', 'V v V'], { pb: '#2f7d4a', av: [['obregon', .5, 2.75]], cor: '#2f7d4a', tol: [[.05, .95, 2.7, 1.2, '#2f7d4a']] });
P(1, 54, 66, 12, 5, BL, 't', ['G r p', 'v b v'], { cer: [10.1, 2.3, BL, 0], pta: [['G', .3], ['N', .72]], bs: '#e3e0d6' });
P(1, 66, 78.5, 13, 4.6, '#f3f1ea', 'e', ['T t t'], { zoc: '#b5332d', av: [['conduc', .5, 3.35]], pil: '#b5332d', R: ['t t'], car: [.2], mar: [3.2, 1.2, '#b5332d'] });
/* — norte, de la 17 a la 18 — */
P(1, 93.5, 101.5, 13.7, 3.2, BL, 'f', ['r p r'], { cer: [10, .5, BL, 1.2, NG], piso: 'pas', L: ['r . r'] });
P(1, 101.5, 111.5, 13, 3.4, '#55524d', 'e', ['T T T'], { av: [['muebles', .5, 2.55]], mar: [2.55, 4, '#2c2b2a', 0, 1, 3], piso: 'ped' });
P(1, 111.5, 118.7, 13.9, 3.1, '#e6b3b3', 'f', ['r p r'], { cer: [10.2, .5, '#d99c9c', 1.3, '#e9e6de'] });
P(1, 118.7, 123.7, 12.7, 5, BL, 'e', ['G p', 'b x'], { cer: [10.3, .3, BL, 1.7, NG], tol: [[0, .7, 2.6, 1.3, '#b5332d']] });
P(1, 123.7, 131, 13.4, 7.1, '#a9acad', 'p', ['l N', 'V v', 'V v'], { pil: '#e2742b', cor: '#2c63b8', av: [['crear', .5, 2.55]], tq: 1 });
P(1, 131, 138.5, 12.5, 9.2, '#c4c5c3', 'p', ['g p', 'b v', 'b v'], { bs: '#d6d6d2', cor: '#b0382e', vol: .5 });
P(1, 138.5, 146.3, 12.9, 7.4, BL, 'e', ['c p t', 'a a a', 'a b a'], { pb: '#e08a3c', cor: '#e08a3c', av: [['comidas', .25, 2.6]] });
P(1, 146.3, 151.5, 13.6, 5, '#f3f2ee', 'e', ['G p', 'V'], { mar: [2.65, 2.6, '#f4f4f1', 0, 1, 2] });
P(1, 151.5, 163.5, 13.8, 5.2, '#cf9d4b', 'p', ['l T l', 'v V v'], { av: [['oxxo', .5, 2.7]], pb: '#f0efe9', R: ['l l', 'v v v'], car: [.2, .75] });
/* — norte, de la 18 a la 19 — */
P(1, 175, 188.5, 15.3, 3.6, '#f1f0ea', 'f', ['r . G'], { cer: [10.2, .4, BL, 1.8, '#8d9396'], piso: 'pas', L: ['r . r'] });
P(1, 188.5, 194.5, 13.9, 5.6, LAD, 'e', ['c p', 'V x'], { pb: '#b9bbb8', cor: '#b9bbb8' });
P(1, 194.5, 200, 14.6, 3.4, BL, 'e', ['T p'], { tol: [[.02, .98, 2.75, 1.6, '#2a5fa8']], av: [['tienda', .4, 2.8]] });
P(1, 200, 207, 13.9, 8.2, '#f4f3ef', 'p', ['N G N', 'y y', 'V V'], { pil: '#ffffff', cor: '#e2e0d9', tq: 1 });
P(1, 207, 212, 13.8, 3.5, '#d9d5c8', 'f', ['r p'], { cer: [10.4, .3, BL, 1.7, NG] });
P(1, 212, 218, 14.6, 3.5, '#efeae0', 'e', ['m p'], { cer: [10.4, .3, '#a83428', 1.8, NG], av: [['cedin', .5, 2.55]] });
P(1, 218, 222, 10.4, 3.3, '#c23b30', 'e', ['P x'], { av: [['preescolar', .5, 2.4]], zoc: '#2c63b8', F: 11 });
P(1, 222, 229, 12, 11.5, '#f1f0ec', 'p', ['l N', 'b v', 'b v', 'b v'], { vol: .8, av: [['idime', .4, 2.6]], br: '#8d9396', tq: 1 });
P(1, 229, 248, 13.2, 13.6, '#f0eee7', 'p', ['l t l t l', 'v y V y v', 'v y V y v', 'v y V y v'], { cor: '#d9d6cc', pil: LAD, av: [['odonto', .26, 2.75], ['servi', .72, 2.7]], cer: [10, .9, LAD, .5, '#e9e6de'], piso: 'ped', R: ['l t l', 'v y v', 'v y v', 'v y v'], L: ['.', 'x . x', 'x . x', 'x . x'], tq: 1 });
/* — norte, de la 19 a la 20 — */
P(1, 259, 270, 13.7, 9, '#d8d4c8', 'p', ['T T T', 'V V', 'V V'], { av: [['gym', .5, 5.4], ['comidas', .5, 2.65]], mar: [2.6, 3.4, '#8a2f28', 0, 1, 3], piso: 'ped', cor: '#e08a3c', L: ['T T', 'v v v', 'v v v'] });
P(1, 270, 276.5, 13.7, 3.6, BL, 'e', ['l p'], { zoc: LAD, av: [['claro', .5, 2.55]] });
P(1, 276.5, 287.5, 14, 3.6, '#f3f2ee', 'e', ['G r p r'], { mar: [2.75, 2.4, '#f4f4f1', 0, .5, 2], cer: [10.4, .3, BL, 1.6, NG] });
P(1, 287.5, 293, 13.7, 3.4, '#f0ead9', 't', ['l p'], { av: [['labor', .5, 2.35]] });
P(1, 293, 300, 13.3, 3.5, '#f1efe8', 't', ['r p r'], { mar: [2.6, 2.6, '#f4f4f1', 0, 1, 3], piso: 'dam' });
P(1, 300, 304, 13.8, 3.5, '#dcd8cc', 'e', ['c'], { av: [['variedades', .5, 2.65]] });
P(1, 304, 313, 13.8, 3.3, '#efe9db', 't', ['l p r'], { cer: [10.4, .8, LAD, 0], av: [['inter', .3, 2.3]] });
P(1, 313, 323.5, 14.6, 3.3, '#5fae62', 'e', ['T T T'], { pil: '#2c63b8', av: [['papel', .5, 2.6]], mar: [2.55, 2.2, '#2c63b8', 0, 1, 3] });
P(1, 323.5, 333.5, 12, 9.6, '#4d5257', 'p', ['l N l', 'V V', 'V V', 'V V'], { cor: '#6b7176', av: [['bien', .5, 2.45]], tq: 1 });
P(1, 333.5, 342, 13, 3.3, LAD, 't', ['r p r'], { cer: [10.4, .6, LAD, 1.1, NG], piso: 'pas' });
P(1, 342, 349, 13.3, 3.2, '#cfd2d0', 'f', ['c p r'], {});
P(1, 349, 357, 12.6, 3.3, '#f2f1ea', 'e', ['r p r'], { arc: '#3f9a5a', mar: [2.8, 4.2, '#3f9a5a', 0, 1, 4] });
P(1, 357, 364, 12.3, 5.6, '#f2f2ec', 'e', ['c p', 'b v'], { cor: '#3f9a5a', pb: '#5fae72', br: '#e9e6de' });
P(1, 364, 371.5, 12.6, 8, '#eef0f1', 'p', ['R p R', 'b R', 'R R'], { cor: '#2c63b8', mar: [2.7, 4.2, '#d9dcdc', 0, 1, 3], br: '#f4f4f1', tq: 1 });
P(1, 371.5, 383, 11.9, 5.6, '#f3efe6', 'e', ['T p T', 'v b v'], { cor: '#e2742b', av: [['tienda', .2, 2.65]], cer: [9.9, .9, LAD, 0] });
P(1, 383, 391.5, 11.4, 5.4, '#f3f2ee', 'p', ['l p t', 'V b'], { av: [['eps', .5, 2.6]], br: '#2f7d4a', piso: 'ped', R: ['l . t', 'v V v'] });
/* — norte, de la 20 a la 21 — */
P(1, 403.5, 413, 11.5, 5.2, CR, 'T', ['r p V', 'b v'], { bs: OC, cor: OC, cer: [9.4, .8, OC, 1, NG], piso: 'pas', L: ['r r', 'v v'] });
P(1, 413, 423, 11.7, 5.2, CR, 'T', ['V r m', 'v b'], { bs: OC, cor: OC, cer: [9.4, .8, OC, 1, NG], piso: 'pas' });
P(1, 423, 431, 12, 5.4, '#f2f0e9', 'T', ['r p r', 'v b v'], { pb: '#9a5542', cer: [9.4, 1, '#a9aba8', 1, NG] });
P(1, 439, 449, 13, 5.2, '#f3f2ec', 'T', ['G p r', 'v b v'], { cer: [9.2, .5, BL, 1.3, NG], piso: 'pas' });
P(1, 449, 459, 12.5, 5.5, '#e08a3c', 'T', ['r p V', 'v b v'], { cor: '#f0b778', cer: [9.2, .5, '#c9742c', 1.2, NG], piso: 'pas' });
P(1, 464.5, 476.5, 14.3, 7.6, CR, 'T', ['r p r r', 'v V v', 'v v'], { pb: LAD, cer: [9, .8, LAD, 1.4, OC], piso: 'pas', cor: '#c9a05a' });
P(1, 482.5, 495, 13.3, 7.4, CR, 'T', ['r p r r', 'V b V', 'v v'], { pb: '#b0463a', cor: '#b0463a', cer: [9.6, .7, '#b0463a', 1.2, NG], piso: 'pas' });
P(1, 495, 501, 13.7, 3.1, '#e59a4a', 'f', ['r p'], { cer: [10, .5, '#d28636', 1.2, NG] });
P(1, 501, 512.5, 14.6, 9.4, '#a5a49d', 'p', ['P c P', 'v . v', 'v v v'], { cor: '#8d8c85', F: 14 });
P(1, 512.5, 518, 13.5, 3.2, LAD, 'f', ['r p'], { cer: [10, .7, LAD, 1.2, NG] });
P(1, 518, 526, 13.5, 3.3, '#eceae2', 'e', ['r p r'], { cor2: '#3f9a5a', cer: [10, .3, BL, 1.6, NG] });
P(1, 526, 536, 13.6, 3.3, '#9a7352', 'f', ['r p r'], { cer: [10, .6, '#8a6446', 1.2, NG], piso: 'pas' });
P(1, 536, 546, 12.6, 5.6, '#2a2d30', 'p', ['T T T', '. V .'], { av: [['kano', .28, 2.75], ['mobil', .76, 2.75]], mar: [2.6, 3.6, '#2c63b8', 0, 1, 3], R: ['T l', '. V .'] });
/* — norte, de la 21 al puente — */
P(1, 556, 564.5, 10.6, 5, '#4a4f55', 'p', ['l T l', '. V .'], { pb: '#e9ebe9', av: [['drog', .5, 2.55]], mar: [2.5, 1.4, '#24407a'], L: ['l l', 'V . V'] });
P(1, 564.5, 569, 13, 3.2, '#dfe7e4', 'e', ['l'], { mar: [2.7, 4.4, '#4fb3b0', 0, 1, 2] });
P(1, 569, 576, 13.3, 3.1, '#d8c7a4', 'f', ['r p r'], { cer: [10.2, .5, '#cbb88f', 1.2, NG] });
P(1, 576, 581.5, 13.4, 3.2, BL, 'f', ['r p'], { zoc: '#e0b83c', cer: [10.2, .5, '#e0b83c', 1.2, '#f4f4f1'] });
P(1, 581.5, 588, 12.2, 5, '#f3f2ec', 't', ['r p', 'V v'], { av: [['hogar', .5, 2.35]], cer: [9.8, .4, BL, 1.6, NG] });
P(1, 588, 597, 12.5, 3.4, '#f1efe8', 'f', ['r p r'], { cer: [9.8, .4, BL, 1.6, NG], piso: 'pas' });
P(1, 597, 603, 13.5, 3.2, '#b98f63', 'e', ['m p'], {});
P(1, 603, 608.5, 13, 3.2, '#f0cb3f', 'e', ['P R'], { zoc: '#2c63b8', cor2: '#c23b30' });
P(1, 608.5, 621, 13.8, 5, '#eeeeea', 'F', ['c c p', 'x x x'], { cor2: '#c9cbc9', car: [.25] });
P(1, 621, 629.5, 13.2, 6, LAD, 'f', ['r p r', 'v v v'], { cor: '#d9d4c6', cer: [9.4, .3, LAD, 1.9, '#b0382e'], piso: 'pas' });
P(1, 637, 643.5, 13.4, 6.2, LAD, 'f', ['r p', 'v v'], { cor: '#d9d4c6', cer: [9.4, .3, LAD, 1.9, '#b0382e'] });
P(1, 643.5, 650.5, 12.4, 5.2, '#ecc53c', 'T', ['m p', 'b v'], { av: [['comidas', .74, 2.5]], br: '#7a4a2a', cer: [9.6, 0, BL, 1.9, '#b0382e'] });
P(1, 650.5, 658, 12.3, 5.4, '#f3f2ec', 'f', ['T N c', 'V b'], { tol: [[0, .5, 2.7, 1.4, '#a83c2c']], av: [['tienda', .2, 2.7]], car: [.6] });
P(1, 658, 667, 12.4, 2.7, '#a9a394', 'f', ['c . c'], { graf: 1, F: 8 });
P(1, 667, 704, 13, 3.6, '#f1f0ec', 'p', ['l t l . l t l'], { cor2: '#4a4d52', av: [['ventas', .16, 2.6]], F: 4, car: [.1, .17, .24, .31, .38, .52, .59, .66, .8] });
P(1, 668.5, 703, 17, 28.6, '#f3f2ee', 'p', ['V V V V', 'V b V b V b V', 'V b V b V b V', 'V b V b V b V', 'V b V b V b V', 'V b V b V b V', 'V b V b V b V', 'V b V b V b V', 'V b V b V b V', 'V b V b V b V'], { sub: 1, cor: '#4a4d52', corA: .85, bs: '#4a4d52', F: 14, torre: 1, L: Array(10).fill('V v V'), R: Array(10).fill('V v V') });
P(1, 711, 722, 13.6, 7.6, LAD, 'f', ['G p r', 'v b v', 'v b v'], { br: '#e9e6de', cor: '#d9d4c6', mar: [2.7, 1.8, TJ, .3, .75, 2], cer: [9.8, .3, LAD, 1.7, '#2c63b8'] });
P(1, 722, 728.5, 13.4, 4.9, CR, 'f', ['r p', 'b v'], { cer: [9.8, .4, CR, 1.5, NG] });
/* — sur, de la diagonal 17 a la carrera 18 — */
P(-1, 94, 102, 16.7, 3.7, BL, 'e', ['l T l'], { av: [['ofertas', .5, 2.65]], R: ['t t t'], car: [.7] });
P(-1, 102, 110, 16.7, 3.5, '#f1f0ea', 'e', ['c p t'], { av: [['taller', .5, 2.6]], car: [.3] });
P(-1, 110, 119, 15.7, 3.2, '#ecc95a', 't', ['r p r'], { cer: [11, .5, '#dcb548', 1.2, NG], piso: 'pas' });
P(-1, 119, 138.5, 16.6, 15.6, '#b7bab8', 'p', ['G l N l', 'V b v b V', 'V b v b V', 'V b v b V', 'V b v b V'], { pil: '#b0382e', br: '#d9dcdc', cor: '#cfd1cf', tq: 1, L: ['.', 'x . x', 'x . x', 'x . x', 'x . x'], car: [.12, .85] });
P(-1, 138.5, 162, 16, 4.4, '#e5b93a', 'e', ['T . T . T'], { mar: [3.6, 5.6, '#232425', .3, 1, 4], av: [['parq', .55, 3.1, -5.7]], car: [.38, .52, .66, .8, .93], cer: [10.4, .9, '#e5b93a', 0, 0, .0, .28] });
/* — sur, de la 18 a la 19 — */
P(-1, 176, 185.5, 14.2, 5.8, CR, 'e', ['l p l', 'V V'], { cor: '#d9c79c', av: [['consul', .5, 2.55]], R: ['r . r', 'v v'] });
P(-1, 185.5, 194.5, 14.2, 5.6, BL, 't', ['g p r', 'v b'], { cer: [10.6, .4, BL, 1.4, NG] });
P(-1, 194.5, 201.5, 13.4, 3.3, '#ecc95a', 'e', ['R p R'], { mar: [2.6, 3.1, '#a83428', 0, 1, 3], cer: [10.5, .5, '#dcb548', 1.6, '#a83428'] });
P(-1, 201.5, 207.5, 14.8, 6, '#8cba7f', 'e', ['T p', 'V v'], { av: [['moda', .5, 2.85]], tol: [[.02, .98, 2.75, 1.6, '#9a9da0']] });
P(-1, 207.5, 213, 14.3, 6, '#eef0f1', 'e', ['l p', 'v v'], { pb: '#9fb0bd', av: [['cedin', .5, 2.7]], cer: [10.8, .3, '#9fb0bd', 1.7, NG] });
P(-1, 213, 219, 15.2, 5.4, '#f0cdb0', 't', ['p r', 'V'], { piso: 'ped', car: [.5] });
P(-1, 219, 228.5, 14.4, 5.8, '#f3f3f0', 'e', ['g p r', 'v b v'], { cor: '#2c63b8', zoc: '#2c63b8', br: '#2c63b8' });
P(-1, 228.5, 241.5, 14.4, 5.4, '#f3efe6', 'T', ['T p T', 'v b v'], { cor: '#e08a3c', av: [['vivero', .5, 2.55]], vivero: 1, piso: 'pas' });
P(-1, 241.5, 247.5, 14.6, 3.2, '#e9e4d6', 'e', ['T T'], { mar: [2.6, 3, '#7a4a2a', 0, 1, 2], L: ['T . T'], piso: 'ped', mesas: 1 });
/* — sur, de la 19A a la 20 — */
P(-1, 320.5, 334, 15.8, 5.6, '#f3f2ec', 't', ['g p r r', 'v b b v'], { cer: [11, .6, LAD, .9, '#e9e6de'], br: '#f4f4f1', piso: 'pas', R: ['r r', 'v v'] });
P(-1, 334, 343, 15.1, 10, '#f1f2ef', 'p', ['l N l', 'y V', 'y V', 'y V'], { cor: '#d6d9d6', av: [['consul', .5, 2.55]], tq: 1, car: [.8] });
P(-1, 343, 351.5, 16.2, 5.4, '#f3f2ee', 'f', ['g p o', 'v b v'], { bs: '#f4f4f1', piso: 'pas', cer: [11.2, .5, BL, 1, '#f4f4f1'] });
P(-1, 351.5, 356, 16.4, 3, CR, 'f', ['m'], { car: [.5] });
P(-1, 356, 361.5, 16.3, 3.3, '#f4f4f1', 'e', ['l p'], { av: [['gaxo', .5, 2.5]] });
P(-1, 361.5, 374, 16, 4.6, '#f3f3f0', 'T', ['G . r', 'q q'], { cer: [11.2, 1.9, '#f1f1ed', 0], pta: [['G', .3]], piso: 'pas', pendiente: .62 });
P(-1, 374, 389.5, 16, 4.2, '#f3f3f0', 'T', ['r r p r', 'q q q'], { cer: [11.2, 1.6, '#f1f1ed', 0], piso: 'pas', pendiente: .5, bandera: 1, L: ['r . r', 'q . q'] });
/* — sur, de la 20 a la 21 — */
P(-1, 403.5, 409.5, 15.8, 7.4, '#eceae3', 'e', ['g p', 'V', 'V'], { zoc: '#8f8c84', cor: '#b5b3aa', br: NG, R: ['.', '.', '.'], ladN: 1 });
P(-1, 409.5, 416, 14, 3.2, '#5f8fc4', 'f', ['r p r'], { zoc: '#f4f4f1', cer: [11, .4, '#f4f4f1', 1.3, '#f4f4f1'] });
P(-1, 416, 423, 16.8, 3.2, '#c5dcb9', 'f', ['r p r'], { cer: [11.2, .5, '#a9c89a', 1.2, NG], piso: 'pas' });
P(-1, 423, 431, 16.8, 3.2, '#8c3a30', 'f', ['r p r'], { cer: [11.2, 1.1, BL, .9, '#f4f4f1'] });
P(-1, 431, 443.5, 16.7, 5.2, CR, 'T', ['r p V', 'v b v'], { bs: '#e08a3c', cor: '#e08a3c', cer: [12, 1.9, LAD, 0], seto: 1, piso: 'pas' });
P(-1, 443.5, 456, 15.8, 5.2, '#eab07a', 'T', ['V p r', 'v b v'], { bs: '#e9dcbc', cor: '#e9dcbc', cer: [12, 1.9, LAD, 0], seto: 1, piso: 'pas' });
P(-1, 456, 468.5, 16, 5.2, CR, 'T', ['r p V', 'v b v'], { bs: '#e08a3c', cor: '#e08a3c', cer: [12, 1.9, LAD, 0], seto: 1, piso: 'pas' });
P(-1, 475, 487, 15.7, 4.6, CR, 'T', ['r p r', 'v V v'], { cer: [11.6, 1.7, LAD, 0], seto: 1, piso: 'pas' });
P(-1, 487, 500, 16.4, 5, '#f1f2ea', 'T', ['r p r r', 'v b v'], { cor: '#4f9a62', br: '#4f9a62', cer: [11.5, 2, '#f4f4f1', 0], piso: 'pas', pilC: '#4f9a62' });
P(-1, 508, 514.5, 16.5, 5, '#f1f2ea', 'T', ['r p', 'v b'], { cor: '#4f9a62', br: '#4f9a62', cer: [11.5, 1, '#f4f4f1', .9, '#f4f4f1'], piso: 'pas' });
P(-1, 514.5, 526, 14.7, 5, '#e8b9ae', 'f', ['r p g', 'v b v'], { cer: [11, .6, '#dba596', .9, '#f4f4f1'], br: '#f4f4f1' });
P(-1, 526, 536, 16.8, 5, CR, 'f', ['r p r', 'v b v'], { cer: [11, .6, '#dba596', .9, '#f4f4f1'], br: '#f4f4f1', car: [.3, .7] });
P(-1, 536, 545.5, 15.2, 4.4, '#e8b9ae', 'f', ['g p r', 'v v v'], { cer: [11, .6, '#dba596', .9, '#f4f4f1'], L: ['r . r', 'v . v'] });
/* — sur, de la 21 a la 21A — */
P(-1, 556, 567, 11.2, 5.8, '#f3f2ec', 'p', ['T T T', 'v V v'], { av: [['maxi', .5, 2.6]], mar: [2.55, 1.6, '#1d1f21'], R: ['T l', 'v v'], mesas: 1, tq: 1 });
P(-1, 567, 574.5, 11.4, 5.2, '#a9acad', 'e', ['c p t', 'b v'], { terr: 1, av: [['comidas', .72, 2.55]] });
P(-1, 574.5, 582, 13.5, 3.3, '#ecc53c', 'e', ['m p m'], { zoc: '#2c63b8', cor2: '#2c63b8' });
P(-1, 582, 589.5, 13.6, 3.2, '#b9ae99', 'f', ['r p r'], { pil: LAD, cer: [10.2, .6, LAD, 1.1, NG] });
P(-1, 589.5, 599, 13.4, 3.2, '#dadcd9', 'T', ['r p r'], { cer: [10.2, .3, BL, 1.3, '#f4f4f1'], piso: 'pas' });
P(-1, 599, 607, 12.2, 5, '#f3f2ec', 'f', ['g p r', 'v b v'], { bs: '#f4f4f1' });
P(-1, 607, 614, 13.1, 3.2, '#f1efe8', 'f', ['r p r'], { cer: [10, .3, BL, 1.6, NG] });
P(-1, 614, 619, 13.5, 3.1, '#cf9d4b', 'f', ['r p'], { pta: [['p', .6]], cer: [10.2, 1.6, '#c9a24e', 0] });
P(-1, 619, 626, 12.6, 3.2, '#6faa6c', 'f', ['R p R'], { cer: [10.4, .5, '#5b965a', 1.4, '#f4f4f1'] });
P(-1, 626, 633.5, 13.3, 3.2, '#e08a3c', 'T', ['g p r'], { cer: [10.4, .3, '#d07a2e', 1.4, NG], piso: 'pas' });
P(-1, 633.5, 640, 12.6, 3.2, CR, 'f', ['g p'], {});
/* — sur, de la 21A al puente — */
P(-1, 667, 674, 12.9, 3.2, '#7cba63', 'e', ['R p R'], { cor2: '#5b965a', cer: [10.6, .6, '#5b965a', 1.2, '#f4f4f1'], R: ['r . r'], F: 12 });
P(-1, 674, 681, 12.8, 3.2, '#a9cbe0', 'f', ['r p r'], { zoc: '#a83428', pil: LAD, F: 12, cer: [10.6, .6, LAD, 1.1, NG] });
P(-1, 681, 688.5, 13.2, 3.1, '#c9b89a', 'f', ['r p r'], { mar: [2.6, 1.9, '#2c2b2a', 0, 1, 3], cer: [10.8, .9, LAD, 0], bolas: 1, F: 12 });
P(-1, 688.5, 697, 12.8, 3.1, BL, 'T', ['r p r'], { cer: [10.6, .3, BL, 1.4, NG], piso: 'pas', F: 12 });
P(-1, 697, 704.5, 12.4, 3.2, '#d2563a', 'f', ['R p R'], { F: 12, cer: [10.4, .5, '#b8452c', 1.2, NG] });
P(-1, 704.5, 711.5, 12.2, 5.6, '#f3f2ec', 'e', ['G p', 'V v'], { F: 12, tq: 1 });
P(-1, 711.5, 718.5, 11.5, 5.4, '#eef0f1', 'e', ['l p', 'b v'], { zoc: '#2c63b8', cor: '#2c63b8', F: 12 });
P(-1, 718.5, 728.5, 11.4, 11, '#26365e', 'p', ['T N T', 'q q q', 'q q q', 'q q q'], { pil: '#d9a441', cor: '#d9a441', av: [['tienda', .2, 2.55]], F: 12, tq: 1 });

const lote = (s, sd) => { for (const l of LOTES) if (l.sd === sd && !l.sub && s >= l.a && s < l.b) return l; return null; };
/* hasta dónde pavimenta este módulo, desde el eje */
const borde = (s, sd) => { if (boca(s, sd)) return 18.5; if (ajeno(s, sd)) return eK(s, sd) + verde(s, sd) + ANDEN; const l = lote(s, sd); return l ? l.o : 12.6; };

/* ───────── el suelo: el terreno se lleva al perfil de la avenida hasta detrás de las fachadas y se funde con el relieve a 30 m del eje;
   donde el costado es de otro módulo, se funde en los 9 m que siguen al andén. Bajo lo pavimentado se dibuja 30 cm más abajo ───────── */
function peso(s, o) { const sd = o > 0 ? 1 : -1, d = Math.abs(o); let k = 1 - sm((d - 18) / 12); const m = Math.min(...AJENO[sd].map(t => Math.max(t[0] - s, s - t[1])), 1e9); if (m < 6) k = lerp(k, 1 - sm((d - borde(clamp(s, 22, 727), sd) - .8) / 9), 1 - sm(m / 6)); return k * sm((s - 4) / 14) * sm((730 - s) / 12); }
const alto = (x, y, z) => { const q = st(x, y, 30); if (!q || q[0] <= 4 || q[0] >= 730) return z; const w = peso(q[0], q[1]); return w <= 0 ? z : lerp(z, Pz(q[0]), w); };
export function padStaMonica() {
  const pad = { x0: BBX[0] - 32, y0: BBX[1] - 32, x1: BBX[2] + 32, y1: BBX[3] + 32, calles: true, top: alto,
    cut: (x, y, z) => { const t = alto(x, y, z), q = st(x, y, 24); if (!q || q[0] < S0 || q[0] > S1) return t; const sd = q[1] > 0 ? 1 : -1, l = lote(q[0], sd), e = borde(q[0], sd) + (l ? 2.5 : 0) - Math.abs(q[1]); return e > 0 ? t - .3 * sm(e / .5) : t; } };
  (W.pads = W.pads || []).push(pad); STAM.pad = pad; Object.assign(STAM, { pt, at, st, Pz });   /* para las pruebas: TGV.STAM.pt(abscisa, desvío) */
}

/* ───────── antes de levantar la ciudad ───────── */
export function prepStaMonica() {
  if (!STAM.pad || !W.ways || !W.cellPT || !W.bHide) return;
  /* las vías: la avenida entera y los 18 m de cada bocacalle los pavimenta este módulo */
  const enPav = (x, y) => { const q = st(x, y, 20); return !!q && q[0] > S0 && q[0] < S1 && Math.abs(q[1]) < Math.min(18, borde(q[0], q[1] > 0 ? 1 : -1)); };
  const enCorr = (x, y) => { const q = st(x, y, 20); return !!q && q[0] > S0 - 2 && q[0] < S1 + 1 && Math.abs(q[1]) < 17.5; };
  const gancho = (Q, k, f) => { const prev = Q[k]; Q[k] = (x, y) => (prev && prev(x, y)) || f(x, y); };
  const enAnd = (x, y) => { const q = st(x, y, 20); return enCorr(x, y) && q[0] > S0 + 7; };   /* junto a la Simón Bolívar el andén genérico llega hasta el de este módulo */
  let nv = 0;
  for (const Q of W.ways) { const n = Q.length / 2; if (n < 2 || Q.rio || Q.cls === 3 || Q.cls === 4) continue;
    let toca = false; const cr = {};
    for (let k = 1; k < n; k++) { const ax = Q[k * 2 - 2], ay = Q[k * 2 - 1], bx = Q[k * 2], by = Q[k * 2 + 1]; if (Math.min(ax, bx) > BBX[2] + 30 || Math.max(ax, bx) < BBX[0] - 30 || Math.min(ay, by) > BBX[3] + 30 || Math.max(ay, by) < BBX[1] - 30) continue;
      const m = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay))); let pv = null;
      for (let i = 0; i <= m; i++) { const q = st(lerp(ax, bx, i / m), lerp(ay, by, i / m), 26); if (!q) { pv = null; continue; } if (enCorr(lerp(ax, bx, i / m), lerp(ay, by, i / m))) toca = true;
        if (pv && q[1] * pv[1] > 0) { const sd = q[1] > 0 ? 1 : -1, d0 = Math.abs(pv[1]), d1 = Math.abs(q[1]); for (const [w, h] of [['c0', eK(q[0], sd)], ['c1', 18.5]]) if ((d0 - h) * (d1 - h) <= 0 && d0 !== d1) (cr[sd] = cr[sd] || {})[w] = q[0]; } pv = q; } }
    if (!toca) continue; nv++;
    gancho(Q, 'sinAnden', enAnd); gancho(Q, 'sinPoste', enCorr); gancho(Q, 'sinFarola', enCorr); gancho(Q, 'sinCalzada', enPav); { const pv = Q.sinAndenSeg; Q.sinAndenSeg = (a, b, c, d) => !!(pv && pv(a, b, c, d)) || (enCorr((a + c) / 2, (b + d) / 2) && (st((a + c) / 2, (b + d) / 2, 20) || [0])[0] > S0) || enAnd(a, b) || enAnd(c, d); }
    if (Q.cls <= 2) for (const sd of [1, -1]) if (cr[sd] && cr[sd].c1 !== undefined) { const c1 = cr[sd].c1, b = BOCAS.find(v => v.sd === sd && !v.g && c1 > v.a - 6 && c1 < v.b + 6); if (b) { b.c1 = c1; b.c0 = clamp(cr[sd].c0 === undefined ? c1 : cr[sd].c0, b.a + 4, b.b - 4); b.hw = Q.hw; b.via = 1; } } }
  if (W.junc) for (const J of W.junc) { const q = st(J.x, J.y, 14); if (q && q[0] > S0 && q[0] < S1 - 4) { J.sinAnden = true; J.plano = true; J.lift = -10; } }
  { const prev = W.sinSenal; W.sinSenal = (x, y) => (prev && prev(x, y)) || enCorr(x, y); }
  /* las construcciones genéricas de la primera fila; de cada una queda el fondo, que hereda el predio que la reemplaza */
  const V = W.V; let nb = 0; const fondo = LOTES.map(() => 0);
  for (let b = 0; b < W.nb; b++) { if (W.bHide[b]) continue; const q = st(W.bCx[b], W.bCy[b], 40); if (!q || q[0] < 20.5 || q[0] > S1) continue; const sd = q[1] > 0 ? 1 : -1; if (ajeno(q[0], sd)) continue;
    let a = 1e9, c = -1e9, u = 1e9, v = 0; const o = W.bOff[b] * 2, nn = W.bN[b]; for (let k = 0; k < nn; k++) { const p = st(V[o + k * 2], V[o + k * 2 + 1], 64); if (!p) continue; a = Math.min(a, p[0]); c = Math.max(c, p[0]); u = Math.min(u, p[1] * sd); v = Math.max(v, p[1] * sd); }
    if (u > (sd > 0 ? 16 : 18.7)) continue; W.bHide[b] = 1; nb++;
    for (const l of LOTES) if (l.sd === sd && Math.min(l.b, c) - Math.max(l.a, a) > .4 * Math.min(l.b - l.a, c - a)) fondo[l.k] = Math.max(fondo[l.k], v - l.o); }
  for (const l of LOTES) l.D = l.F || clamp(fondo[l.k] || 11, 7, 24);
  STAM.ocultos = nb; STAM.vias = nv;
  /* los árboles del mapa que caen en lo pavimentado o en los predios */
  { const m = new Mascara(BBX[0] - 20, BBX[1] - 20, BBX[2] + 20, BBX[3] + 20, 2), ln = []; for (let s = S0; s <= S1; s += 5) ln.push(pt(s, 0)); m.linea(ln, 9.5); for (const l of LOTES) m.linea([pt(l.a, l.sd * 14), pt(l.b, l.sd * 14)], 5.5); m.aplica(); }
  if (META.labels && !META.labels.some(l => l[0] === 'Avenida Santa Mónica')) META.labels.push(['Avenida Santa Mónica', 4610, 4670, 2]);
  siembra(); STAM.listo = true;
}

/* ───────── lo sembrado: [abscisa, desvío, altura, especie], de la vista de calle; las alturas, a ojo ───────── */
const FAROLAS = [32, 60, 104, 132, 152, 190, 216, 238, 272, 296, 332, 360, 382, 418, 446, 474, 502, 530, 572, 600, 628, 648, 684, 706];
function siembra() {
  const T = [[24, 0, 9, 'ficus'], [40, 0, 9.5, 'saman'], [49, 0, 8, 'mango'], [55, 0, 7.5, 'plumosa'], [68, 0, 7, 'plumosa'], [74.5, 0, 6.5, 'plumosa'],
    [98, 0, 9, 'saman'], [112, 0, 10, 'saman'], [122, 0, 9, 'mango'], [142, 0, 9.5, 'saman'], [157.5, 0, 7, 'yarumo'], [180, 0, 9, 'mango'], [200, 0, 10.5, 'saman'], [209, 0, 8, 'guayacan'], [226, 0, 9, 'ficus'], [243, 0, 9, 'guayacan'],
    [262.5, 0, 9, 'guayacan'], [282, 0, 11.5, 'saman'], [301, 0, 7, 'almendro'], [324, 0, 9, 'saman'], [344, 0, 10, 'saman'], [353, 0, 9, 'mango'], [371, 0, 10.5, 'saman'], [386, 0, 6.5, 'plumosa'],
    [414, 0, 8.5, 'mango'], [428, 0, 9.5, 'saman'], [437, 0, 8, 'ficus'], [456, 0, 10, 'mango'], [466, 0, 8.5, 'saman'], [486, 0, 9.5, 'saman'], [494, 0, 8, 'mango'], [513, 0, 10, 'saman'], [522, 0, 7.5, 'guayacan'], [541, 0, 10.5, 'ficus'],
    [563, 0, 5, 'cera'], [584, 0, 8.5, 'mango'], [592, 0, 7, 'almendro'], [614, 0, 9, 'saman'], [638, 0, 9.5, 'ficus'], [674, 0, 8, 'yarumo'], [691, 0, 9, 'mango'], [698, 0, 7, 'cera'],
    /* andenes y antejardines */
    [26, 6.6, 7, 'mango'], [36, 10.6, 5.5, 'plumosa'], [73, 10.2, 6, 'plumosa'], [97, 12, 2.2, 'mata'], [105, 6.5 + 1.6, 7, 'almendro'], [114, 8.1, 6.5, 'guayacan'], [233, 11.4, 5.5, 'plumosa'], [240, 11.4, 6, 'plumosa'], [246, 11.6, 5, 'plumosa'],
    [337, 11.6, 2.2, 'mata'], [406, 10.2, 5.5, 'plumosa'], [425, 6.6, 7.5, 'plumosa'], [444, 10.8, 5, 'plumosa'], [452, 10.6, 6.5, 'plumosa'], [456.5, 10.8, 6, 'plumosa'], [470, 11.4, 6, 'plumosa'], [491, 11.2, 5.5, 'plumosa'], [531, 11.8, 6, 'cera'], [600, 11.4, 3.5, 'flor'], [625, 11.2, 5, 'plumosa'], [660, 9.6, 4.5, 'plumosa'], [707, 8.6, 5.5, 'plumosa'], [714, 6.9 + .7, 6, 'mango'],
    [115, -13, 2.2, 'mata'], [128, -9.1, 6.5, 'guayacan'], [160.6, -8.4, 5.5, 'almendro'], [189, -8.2, 6.5, 'mango'], [245.6, -11.4, 7.5, 'ficus'], [327, -13.2, 5, 'plumosa'], [337, -8.6, 7, 'cera'], [348, -13.6, 2.2, 'mata'], [379, -13.4, 6, 'plumosa'], [386, -13.6, 2.2, 'mata'],
    [419, -13.6, 2.2, 'mata'], [434, -13.6, 6, 'plumosa'], [449.5, -9.4, 11, 'ficus'], [462, -13.4, 5.5, 'plumosa'], [481, -13.2, 5.5, 'plumosa'], [494, -13.4, 6, 'plumosa'], [511, -13.4, 5.5, 'plumosa'], [521, -9.1, 7, 'plumosa'], [533, -9.1, 7, 'plumosa'], [594, -11.6, 2.2, 'mata'], [604, -8.3, 6, 'almendro'], [630, -11.6, 6, 'plumosa'], [637, -8.3, 6.5, 'plumosa'], [646, -14.5, 7, 'mango'], [693, -11.6, 2.2, 'mata'], [702, -8.8, 6, 'guayacan']];
  /* setos y matas bajas del separador, donde la vista de calle los muestra */
  { const R = rnd(505); for (const [a, b, d] of [[34, 48, 3], [106, 118, 4], [264, 300, 6], [322, 342, 5], [410.5, 432, 2.4], [477, 500, 4], [560, 652, 2.8], [670, 711, 3.4]]) for (let s = a; s < b; s += d * (.7 + R() * .6)) if (hSep(s) > .8 && !FAROLAS.some(f => Math.abs(f - s) < 1.2)) T.push([s, (R() < .5 ? -1 : 1) * (.15 + R() * .35), .8 + R() * .6, R() < .5 ? 'duranta' : R() < .6 ? 'arbusto' : 'flor']); }
  let n = 0;
  for (const [s, o, h, esp] of T) { const sep = Math.abs(o) < 1, c = sep ? cSep(s) : 0; if (sep && hSep(s) < .7) continue; let p = pt(s, o + c); p = [Math.round(p[0] * 2) / 2, Math.round(p[1] * 2) / 2]; const ci = Math.min(W.ly - 1, (p[1] / 60) | 0) * W.lx + Math.min(W.lx - 1, (p[0] / 60) | 0), key = Math.round(p[0] * 2) + '_' + Math.round(p[1] * 2);
    W.forceTree = W.forceTree || new Map(); if (!W.forceTree.has(key)) (W.cellPT[ci] || (W.cellPT[ci] = [])).push(p[0], p[1]); W.forceTree.set(key, { sp: 0, h, m3: 1 }); arbol(p[0], p[1], h, esp, { z: Pz(s) + ZA - .04 }); n++; }
  STAM.arboles = n;
}

/* ───────── materiales ───────── */
function materiales() {
  const R = rnd(1818), M = {}, DS = THREE.DoubleSide;
  const std = (o, f) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .93, metalness: 0, side: DS, vertexColors: true }, f ? { polygonOffset: true, polygonOffsetFactor: -f, polygonOffsetUnits: -2 * f } : {}, o));
  const ruido = (c, w, h, n, cols, a) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect(R() * w, R() * h, 1 + R() * (a || 4), 1 + R() * (a || 4)); } };
  /* concreto de la calzada: 8 m por vuelta, juntas cada 4 m, losas repuestas, grietas selladas */
  M.cal = std({ map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#a3a096'; c.fillRect(0, 0, w, h); for (let k = 0; k < 6; k++) { c.fillStyle = 'rgba(' + (R() < .5 ? '80,80,76' : '214,211,200') + ',.13)'; c.fillRect(((R() * 2) | 0) * w / 2, ((R() * 2) | 0) * h / 2, w / 2, h / 2); } ruido(c, w, h, 16000, ['rgba(60,60,55,.1)', 'rgba(240,240,228,.1)', 'rgba(90,80,60,.06)'], 3);
    c.fillStyle = 'rgba(40,40,38,.5)'; for (const v of [0, .5]) { c.fillRect(v * w, 0, 3, h); c.fillRect(0, v * h, w, 3); } c.strokeStyle = 'rgba(30,30,30,.4)'; c.lineWidth = 1.6; for (let k = 0; k < 7; k++) { c.beginPath(); let x = R() * w, y = R() * h; c.moveTo(x, y); for (let i = 0; i < 6; i++) { x += (R() - .5) * 70; y += (R() - .5) * 70; c.lineTo(x, y); } c.stroke(); } })) }, 1.4);
  M.and = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#a19e94'; c.fillRect(0, 0, w, h); ruido(c, w, h, 5500, ['rgba(60,60,55,.13)', 'rgba(250,250,240,.1)', 'rgba(70,80,50,.08)']); c.fillStyle = 'rgba(0,0,0,.24)'; c.fillRect(0, 0, w, 2); c.fillRect(0, h / 2, w, 2); c.fillRect(0, 0, 2, h); })) }, 1.4);
  M.ped = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#7a3a2e'; c.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { c.fillStyle = ['#a8503c', '#a04a37', '#b05843', '#984532'][(R() * 4) | 0]; c.fillRect(i * 32 + 1, j * 32 + 1, 30, 30); } ruido(c, w, h, 900, ['rgba(30,20,16,.14)', 'rgba(230,210,190,.08)']); })) }, 1.4);
  M.dam = std({ map: rep(tex(128, 128, (c, w, h) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { c.fillStyle = (i + j) & 1 ? '#a8362a' : '#26241f'; c.fillRect(i * 32, j * 32, 32, 32); } ruido(c, w, h, 400, ['rgba(255,255,255,.07)']); })) }, 1.4);
  M.pas = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#527a3c'; c.fillRect(0, 0, w, h); ruido(c, w, h, 7000, ['rgba(30,70,25,.22)', 'rgba(165,195,95,.16)', 'rgba(110,90,50,.14)']); })) }, 1.4);
  M.con = std({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#d9d7cf'; c.fillRect(0, 0, w, h); ruido(c, w, h, 1400, ['rgba(60,60,55,.1)', 'rgba(250,250,240,.1)']); })) }, 1.4);
  M.pint = std({ roughness: .78, map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#f4f4f0'; c.fillRect(0, 0, w, h); ruido(c, w, h, 900, ['rgba(60,60,60,.16)', 'rgba(255,255,255,.2)'], 5); })) }, 3.2);
  /* pañete casi blanco (lo tiñe cada predio): 4 m por vuelta, con lavados de lluvia */
  M.par = std({ roughness: .9, map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#f6f5f1'; c.fillRect(0, 0, w, h); ruido(c, w, h, 5000, ['rgba(80,78,70,.05)', 'rgba(255,255,255,.16)'], 9); for (let k = 0; k < 46; k++) { const x = R() * w, y = R() * h * .7, l = 30 + R() * 160, g = c.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, 'rgba(70,66,56,.1)'); g.addColorStop(1, 'rgba(70,66,56,0)'); c.fillStyle = g; c.fillRect(x, y, 2 + R() * 9, l); } })) });
  M.lad = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#8d6a55'; c.fillRect(0, 0, w, h); const K = ['#b4603f', '#a8573a', '#be6a48', '#a05034', '#b86444']; for (let j = 0; j < 24; j++) for (let i = -1; i < 8; i++) { c.fillStyle = K[(R() * K.length) | 0]; c.fillRect((i + (j & 1) * .5) * 32 + 1, j * (h / 24) + 1, 30, h / 24 - 2); } ruido(c, w, h, 500, ['rgba(40,25,20,.14)']); })) });
  M.teja = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#a2523a'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(0,0,0,.24)'; c.fillRect(x, 0, 4, h); c.fillStyle = 'rgba(255,200,170,.16)'; c.fillRect(x + 8, 0, 4, h); } for (let y = 0; y < h; y += 32) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, y, w, 2); } ruido(c, w, h, 700, ['rgba(60,40,30,.16)', 'rgba(210,150,120,.12)', 'rgba(60,70,40,.12)'], 12); })) });
  M.fib = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#8b8378'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x, 0, 4, h); c.fillStyle = 'rgba(255,255,255,.13)'; c.fillRect(x + 7, 0, 4, h); } ruido(c, w, h, 900, ['rgba(50,45,35,.14)', 'rgba(170,160,140,.1)', 'rgba(110,70,45,.1)'], 14); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, 0, w, 3); })) });
  M.reja = std({ roughness: .6, alphaTest: .5, map: rep(tex(64, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#fff'; for (let x = 2; x < w; x += 8) c.fillRect(x, 0, 2.4, h); c.fillRect(0, 6, w, 5); c.fillRect(0, h - 12, w, 5); })) }); M.reja.map.wrapT = THREE.ClampToEdgeWrapping;
  M.pie = std({ roughness: .8 }); M.men = std({ roughness: .75 });   /* piezas lisas: con sombra y sin ella */
  const liso = (k, o) => new THREE.MeshStandardMaterial(Object.assign({ color: k, roughness: .8, metalness: 0 }, o || {}));
  M.galv = liso(0x8e9396, { roughness: .5, metalness: .55 }); M.post = liso(0x9b9a94);
  return M;
}

/* ───────── calcas: piezas de fachada (puertas, ventanas, vitrinas) y avisos ───────── */
function piezas() {
  const L = new Lienzo(2048, 1024), R = rnd(4181), Q = 105, LZ = ['#ffd9a0', '#ffe2b4', '#dfe9ff', '#ffcc88'], N = '#17181a', T = {};
  const CORT = ['rgba(238,233,220,.85)', 'rgba(224,210,180,.85)', 'rgba(150,170,190,.7)', 'rgba(170,120,100,.75)'];
  const vid = (d, x, y, a, b, o) => { d.grad(x, y, a, b, '#26323a', '#5f7078'); if (o.ct) { const w = a * (.3 + R() * .5), cx = R() < .5 ? x : x + a - w; d.r(cx, y, w, b, CORT[(R() * 4) | 0]); for (let q = cx + .06; q < cx + w; q += .1) d.r(q, y, .02, b, 'rgba(60,55,45,.14)'); } if (o.luz) d.luz(x, y, a, b, LZ[(R() * 4) | 0]); d.r(x, y + b - .05, a, .05, 'rgba(0,0,0,.32)'); };
  const bar = (d, x, y, a, b, k, paso) => { for (let q = x + .05; q < x + a; q += paso || .13) d.rr(q, y, .024, b, k); for (const f of [.04, .5, .93]) d.rr(x, y + b * f, a, .03, k); };
  const add = (k, w, h, n, f) => { T[k] = { w, h, n }; for (let i = 0; i < n; i++) L.add(k + i, w, h, Q, d => f(d, { luz: n > 1 && i === n - 1, ct: i > 0 }, i)); };
  const vent = (k, w, h, hojas, marco, rj) => add(k, w, h, 3, (d, o) => { d.r(0, 0, w, h, marco); d.r(0, 0, w, .07, 'rgba(0,0,0,.22)'); const p = (w - .06 * (hojas + 1)) / hojas; for (let i = 0; i < hojas; i++) vid(d, .06 + i * (p + .06), .1, p, h - .17, o); if (rj) bar(d, 0, .04, w, h - .06, rj); });
  vent('v', 1.5, 1.35, 2, '#dcdedd'); vent('V', 2.4, 1.45, 3, '#dcdedd'); vent('r', 1.6, 1.4, 2, '#d8d6cd', N); vent('R', 1.6, 1.4, 2, '#d0d3d2', '#f6f5ee'); vent('x', .7, .6, 1, '#dcdedd'); vent('y', 1.9, 2.4, 2, '#5f8a7c');
  add('q', 1.8, 1.75, 2, (d, o) => { d.r(0, 0, 1.8, 1.75, '#f4f4f0'); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) vid(d, .07 + i * .58, .07 + j * .565, .5, .48, { luz: o.luz }); });
  add('a', 1.2, 1.9, 2, (d, o) => { const c = d.c, arco = (m, k) => { c.fillStyle = k; c.beginPath(); c.moveTo(d.X(m), d.Y(m)); c.lineTo(d.X(m), d.Y(1.3)); c.arc(d.X(.6), d.Y(1.3), (.6 - m) * d.sx, Math.PI, 0); c.lineTo(d.X(1.2 - m), d.Y(m)); c.closePath(); c.fill(); }; arco(0, '#f7f4ec'); arco(.09, '#33444c'); d.r(.57, .09, .06, 1.7, '#f7f4ec'); d.r(.09, 1.25, 1.02, .05, '#f7f4ec'); if (o.luz) d.luz(.12, .12, .96, 1.2, LZ[0]); });
  add('o', 1.5, 1.5, 1, d => { const c = d.c; for (const [r, k] of [[.75, '#b0382e'], [.62, '#33444c']]) { c.fillStyle = k; c.beginPath(); c.arc(d.X(.75), d.Y(.75), r * d.sx, 0, 6.2832); c.fill(); } d.r(.72, .13, .06, 1.24, '#b0382e'); d.r(.13, .72, 1.24, .06, '#b0382e'); });
  add('B', 1.9, 2.15, 3, (d, o) => { d.r(0, 0, 1.9, 2.15, '#d6d8d7'); vid(d, .07, .04, .85, 2.04, o); vid(d, .98, .04, .85, 2.04, o); });
  const puerta = (k, k1, marco, rej) => add(k, 1, 2.1, 1, d => { d.r(0, 0, 1, 2.1, marco); d.r(.07, 0, .86, 2.03, k1); if (rej) { d.r(.13, .95, .74, 1, '#3a474e'); bar(d, .13, .95, .74, 1, rej, .12); d.r(.13, .12, .74, .7, 'rgba(0,0,0,.2)'); } else { d.r(.16, 1.1, .68, .78, 'rgba(0,0,0,.18)'); d.r(.16, .14, .68, .82, 'rgba(0,0,0,.18)'); } d.r(.8, .98, .06, .08, '#c9b27a'); });
  puerta('p', '#6b4426', '#d8d4c6'); puerta('P', '#e9e9e4', '#c9ccca', '#f6f5ee'); puerta('N', '#26282b', '#3a3d41', '#0f1011');
  const garaje = (k, a, b, hz) => add(k, 2.8, 2.35, 1, d => { d.r(0, 0, 2.8, 2.35, b); d.r(.08, 0, 2.64, 2.26, a); if (hz) for (let y = .25; y < 2.2; y += .28) d.r(.08, y, 2.64, .03, 'rgba(0,0,0,.24)'); else for (let x = .2; x < 2.7; x += .17) d.r(x, 0, .022, 2.26, 'rgba(0,0,0,.3)'); d.r(1.385, 0, .03, 2.26, 'rgba(0,0,0,.5)'); d.r(1.5, 1, .05, .16, '#b9b3a0'); });
  garaje('g', '#e6e6e1', '#c4c6c3', 1); garaje('G', '#2a2c2f', '#17181a', 0); garaje('m', '#7a4a2a', '#4c2d18', 0);
  add('c', 2.9, 2.5, 2, (d, o, i) => { d.r(0, 0, 2.9, 2.5, '#6e7274'); d.r(.06, 0, 2.78, 2.28, i ? '#8fa3ae' : '#b0b3b1'); for (let y = .08; y < 2.28; y += .1) d.r(.06, y, 2.78, .028, 'rgba(0,0,0,.2)'); d.r(.06, 0, 2.78, .12, '#7d8182'); d.r(0, 2.28, 2.9, .22, '#5d6163'); });
  /* vitrina, vidriera de consultorio y local abierto con su estantería: de noche, encendidos */
  add('t', 2.8, 2.45, 2, (d, o, i) => { const IT = []; d.r(0, 0, 2.8, 2.45, '#3a3f43'); d.grad(.08, .3, 2.64, 2.05, '#33424a', '#74868c'); for (let k = 0; k < 16; k++) IT.push([.15 + R() * 2.3, .32 + ((k % 3) * .62), .1 + R() * .22, .18 + R() * .3, ['#a3483c', '#c9ac58', '#4a6d98', '#d9d6cb', '#5f8a68', '#b8804a'][(R() * 6) | 0]]); for (const y of [.9, 1.52]) d.r(.08, y, 2.64, .03, 'rgba(230,230,225,.7)'); d.luz(.08, .3, 2.64, 2.05, i ? '#b8a884' : '#5f543c'); for (const q of IT) { d.r(...q); d.luz(q[0], q[1], q[2], q[3], mezcla('#000000', q[4], i ? .7 : .35)); } d.rr(1.37, .3, .06, 2.05, '#c9cccb'); d.rr(0, 0, 2.8, .3, '#5b5f61'); });
  add('l', 2.8, 2.45, 2, (d, o, i) => { d.r(0, 0, 2.8, 2.45, '#c9cccb'); vid(d, .07, .06, .95, 2.3, { luz: 1, ct: i }); vid(d, 1.09, .06, .75, 2.3, { luz: 1 }); vid(d, 1.91, .06, .82, 2.3, { luz: 1, ct: i }); d.r(.07, .9, .95, .5, 'rgba(240,245,245,.28)'); d.r(1.91, .9, .82, .5, 'rgba(240,245,245,.28)'); d.r(1.16, 1, .05, .35, '#e9e9e4'); });
  add('T', 3.2, 2.5, 4, (d, o, i) => { d.r(0, 0, 3.2, 2.5, '#2c2723'); d.grad(.08, 0, 3.04, 2.4, '#4a443b', '#25221e'); const G = [['#8d8a80', '#a3583f', '#c9bfa4', '#5f7a68'], ['#7b8894', '#b9b4a6', '#99703f', '#4c5f7d'], ['#a89a7c', '#7d4a3c', '#d0ccc0', '#6b6f5a'], ['#6e6a62', '#b08a48', '#8a9a9a', '#8f3f34']][i], IT = [];
    for (let j = 0; j < 3; j++) { d.r(.15, 1.02 + j * .36, 2.9, .03, '#6e6352'); for (let x = .2; x < 2.95; x += .1 + R() * .22) if (R() < .72) IT.push([x, 1.05 + j * .36, .06 + R() * .12, .07 + R() * .15, G[(R() * 4) | 0]]); } for (const q of IT) d.r(...q);
    const m = .3 + i * .25; d.r(m, 0, 1.6, .86, G[2]); d.r(m, 0, 1.6, .1, 'rgba(0,0,0,.3)'); d.r(m - .05, .86, 1.7, .05, '#d8d4c8'); d.r(m + 1.05, .91, .3, .28, '#33383b'); d.r(m > .6 ? .1 : 2.4, 0, .65, 1.9, '#1d1b18'); d.r(.08, 0, 3.04, .06, 'rgba(0,0,0,.35)'); for (let k = 0; k < 12; k++) d.luz(.08, k * .2, 3.04, .2, mezcla('#2c241a', ['#d8b878', '#ecd2a0', '#d4dce8', '#b89a68'][i], (k + 1) / 12));
    for (let j = 0; j < 3; j++) d.luz(.15, 1.02 + j * .36, 2.9, .03, '#2e2618'); for (const q of IT) d.luz(q[0], q[1], q[2], q[3], mezcla('#000000', q[4], .62)); d.luz(m, 0, 1.6, .86, '#4a4234'); d.luz(m - .05, .86, 1.7, .05, '#e0d4b8'); d.luz(m > .6 ? .1 : 2.4, 0, .65, 1.9, '#0c0a08'); d.rr(0, 2.38, 3.2, .12, '#6e7274'); });
  L.T = T; return L;
}
function avisos() {
  const L = new Lienzo(2048, 1024), Q = 105, BLA = '#f7f7f3';
  const av = (k, w, h, f, l1, c1, l2, o) => L.add(k, w, h, Q, d => { d.r(0, 0, w, h, f); d.luz(0, 0, w, h, (o && o.luz) || '#1a1a1a'); if (o && o.franja) d.r(0, 0, w, h * .16, o.franja); const a = (o && o.a) || (l2 ? .4 : .52); d.texto(l1, w / 2, l2 ? h * .5 : h * .27, h * a, c1, (o && o.f) || '700', PALO); if (l2) d.texto(l2, w / 2, h * .16, h * .24, (o && o.c2) || c1, '600', PALO); });
  av('cruz', 6, .62, '#1f7a45', '+  CRUZ VERDE  +', BLA, 0, { luz: '#2a7a4c' }); av('tienda', 2.6, .6, '#b5332d', 'TIENDA', '#fff3c4'); av('obregon', 6, .62, '#e8b822', 'OBREGÓN', '#1f5a35'); av('conduc', 8, .75, '#b5332d', 'REPUESTOS', BLA);
  av('muebles', 6.4, .62, '#2a2725', 'MUEBLES', '#e8c37a'); av('crear', 5.6, .85, '#eef0f1', 'CREAR', '#e2742b', 'NEUROREHABILITACIÓN INTEGRAL', { c2: '#2c63b8' }); av('comidas', 2.8, .6, '#e2742b', 'COMIDAS', BLA, 0, { luz: '#5a3010' });
  av('oxxo', 5.4, .8, '#c8202c', 'OXXO', BLA, 0, { luz: '#8a2a20', franja: '#f0b323', a: .62 }); av('cedin', 3.2, .66, '#eef0f1', 'CEDIN', '#1f4f94'); av('preescolar', 3, .6, '#2c63b8', 'PREESCOLAR', '#ffe14a'); av('idime', 2.6, .72, '#f4f5f6', 'idime', '#1b6fb0', 0, { luz: '#4a5a66', a: .7 });
  av('odonto', 5.2, .6, '#e9eef0', 'CLÍNICA ODONTOLÓGICA', '#1b6f8a', 0, { luz: '#3a464a', a: .5 }); av('servi', 5.6, .8, '#1f4f94', 'SERVIFARMA', BLA, 'SANTA MÓNICA', { luz: '#26406a' }); av('gym', 6.6, .95, '#1d1f21', 'BELLHA', '#e84a8a', 'ESTHETIC GYM', { c2: BLA, luz: '#3a1a2a' });
  av('claro', 3.6, .75, '#d52b1e', 'CLARO', BLA, 0, { luz: '#8a2018', a: .62 }); av('labor', 4.6, .8, '#f2f3f0', 'LABORATORIO CLÍNICO', '#1f5a94', 'METROPOLITANO', { a: .36 }); av('variedades', 3.2, .6, '#e8b822', 'VARIEDADES', '#a8321f'); av('inter', 3.8, .62, '#17181a', 'INTERRAPIDÍSIMO', '#f08a24', 0, { a: .46 });
  av('papel', 6, .62, '#f2c230', 'PAPELERÍA · FOTOCOPIAS', '#1f4f94', 0, { a: .48 }); av('bien', 5.4, .85, '#f2f3f0', 'BIENESTAR FAMILIAR', '#3f8a3a', 'DOSQUEBRADAS · 141', { a: .36 }); av('eps', 4.2, .7, '#eef3ee', 'EPS delagente', '#1f8a5a', 0, { a: .52, luz: '#3a4a40' });
  av('kano', 3.4, .62, '#1d1f21', 'KANO MOTOS', '#e9402c'); av('mobil', 3.4, .62, '#f4f5f6', 'MOBIL SUPER', '#1f3f94', 0, { franja: '#d52b1e' }); av('drog', 6.4, .8, '#1f3f94', 'DROGUERÍAS 91-92', BLA, 'TEL. 333 91 92', { luz: '#2a4a8a' }); av('hogar', 4.4, .8, '#f2f3f0', 'MIS AÑOS MEJORES', '#7a3a8a', 'EL HOGAR DEL ADULTO MAYOR', { a: .36 });
  av('ventas', 3.6, .7, '#c23b30', 'SALA DE VENTAS', BLA, 0, { a: .44 }); av('ofertas', 5.8, .7, '#c23b30', 'ALMACÉN', BLA); av('taller', 4.6, .62, '#1d1f21', 'TALLER', '#f0b323'); av('parq', 6.4, .8, '#f0c22a', 'PARQUEADERO 24 HORAS', '#1d1f21', 0, { luz: '#6a5410', a: .5 }); av('consul', 3.8, .62, '#eef3f4', 'ODONTOLOGÍA', '#1b6f8a', 0, { luz: '#3a464a' });
  av('moda', 3.8, .62, '#f1ece4', 'DISEÑO MODA', '#8a2a5a'); av('vivero', 6, .75, '#2f6b3a', 'VIVERO SANTA MÓNICA', '#f4f0c8', 0, { a: .46 }); av('gaxo', 3.4, .66, '#f4f5f6', 'gaxo salud', '#1f8a9a', 0, { a: .56 }); av('maxi', 7.6, .85, '#17181a', 'Maxi Pan', '#f0c860', 'PANADERÍA  REPOSTERÍA', { luz: '#4a3a18', a: .46, f: 'italic 700' });
  /* pintura en la calzada: PARE y flecha */
  L.add('pare', 4.6, 2.2, 60, d => { d.texto('PARE', 2.3, .2, 1.5, '#ecece6', '700', PALO); d.r(0, 2.05, 4.6, .15, '#ecece6'); });
  L.add('flecha', .9, 3, 60, d => { d.r(.36, 0, .18, 1.9, '#ecece6'); const c = d.c; c.fillStyle = '#ecece6'; c.beginPath(); c.moveTo(d.X(.45), d.Y(3)); c.lineTo(d.X(0), d.Y(1.8)); c.lineTo(d.X(.9), d.Y(1.8)); c.closePath(); c.fill(); });
  L.add('escolar', 6.2, 1.5, 60, d => { d.texto('ESCOLAR', 3.1, .2, 1.1, '#ecece6', '700', PALO); });
  L.add('bandera', 1.5, 1, 60, d => { d.r(0, .5, 1.5, .5, '#f2c500'); d.r(0, .25, 1.5, .25, '#1d3f9a'); d.r(0, 0, 1.5, .25, '#c8102e'); });
  L.add('graf', 6, 2, 60, d => { const K = ['#c23b80', '#2c8ac8', '#f0c22a', '#4f9a62', '#e2742b'], R = rnd(77); d.r(0, 0, 6, 2, '#b5b0a2'); for (let k = 0; k < 26; k++) { d.c.fillStyle = K[(R() * 5) | 0]; d.c.beginPath(); d.c.ellipse(d.X(R() * 6), d.Y(R() * 2), 14 + R() * 34, 8 + R() * 22, R() * 3, 0, 6.3); d.c.fill(); } d.texto('LA 18', 3, .5, 1, '#17181a', 'italic 700', PALO); });
  return L;
}

/* ───────── la obra ───────── */
export function buildStaMonica() {
  if (!STAM.listo || STAM.ready) return;
  const O = new Obra('stamonica'), R = rnd(1801), M = materiales(), KP = piezas(), KA = avisos(), mP = KP.mat(.9), mA = KA.mat(1.1), LUCES = []; TRK.nightMats = (TRK.nightMats || []).concat([mP, mA]);
  const Bc = O.buf(M.cal, false, 2), Bn = O.buf(M.and, false, 2), Bv = O.buf(M.pas, false, 2), Bk = O.buf(M.con, false, 2), Bd = O.buf(M.ped, false, 2), Bx = O.buf(M.dam, false, 2), Bp = O.buf(M.pint, false, 3);
  const Bw = O.buf(M.par, true, 0), Bl = O.buf(M.lad, true, 0), Bt = O.buf(M.teja, true, 0), Bf = O.buf(M.fib, true, 0), Br = O.buf(M.reja, true, 0), Bi = O.buf(M.pie, true, 0), Bm = O.buf(M.men, false, 0), Bz = O.buf(mP, false, 1), Ba = O.buf(mA, false, 3);
  const GRIS = C('#bab8b0'), AMA = C('#e3b21c'), BLA = C('#ecece6'), VIEJO = C('#b0aea7'), NUEVO = C('#dedbd0'), NEGRO = C('#17181a'), UNO = [1, 1, 1], SETO = C('#5f8a34'), SOMB = C('#8f8c84');

  /* ── 1. la avenida ── */
  const p3 = (s, o, dz) => { const p = pt(s, o); return [p[0], p[1], Pz(s) + dz]; };
  const banda = (B, s0, s1, a, b, dz, t, k, a1, b1) => { if (a1 === undefined) a1 = a; if (b1 === undefined) b1 = b; B.quad(p3(s0, a, dz), p3(s1, a1, dz), p3(s1, b1, dz), p3(s0, b, dz), [a / t, s0 / t, a1 / t, s1 / t, b1 / t, s1 / t, b / t, s0 / t], k); };
  const cara = (B, s0, s1, o, zA, zB, k, o1) => { if (o1 === undefined) o1 = o; B.quad(p3(s0, o, zA), p3(s1, o1, zA), p3(s1, o1, zB), p3(s0, o, zB), [s0 / 3, 0, s1 / 3, 0, s1 / 3, .1, s0 / 3, .1], k); };
  let SS = [S0, S1, S0 + 1.5, S1 - 1.5]; for (let s = S0; s < S1; s += 2.5) SS.push(s);
  for (const l of LOTES) SS.push(l.a, l.b); for (const b of BOCAS) SS.push(b.a, b.b); for (const sd of [1, -1]) { for (const t of PASTO[sd]) SS.push(t[0], t[1]); for (const t of AJENO[sd]) SS.push(t[0], t[1]); }
  for (const c of CORTES.concat([[SEP1, SEP0]])) for (const e of [0, .25, .7, 1.8]) SS.push(c[0] - e, c[1] + e);
  SS = SS.filter(s => s >= S0 && s <= S1).sort((a, b) => a - b); { const T = [SS[0]]; for (const s of SS) if (s - T[T.length - 1] > .05) T.push(s); T[T.length - 1] = S1; SS = T; }
  const PISO = { con: [Bn, 2.6], ped: [Bd, 2.4], pas: [Bv, 4], dam: [Bx, 1.6] };
  for (let j = 0; j < SS.length - 1; j++) { const s0 = SS[j], s1 = SS[j + 1], sc = (s0 + s1) / 2, h0 = hSep(s0), h1 = hSep(s1), c0 = cSep(s0), c1 = cSep(s1), zc = ZC + (sc < S0 + 1.5 || sc > S1 - 1.5 ? .03 : 0), vj = sc > 556 ? VIEJO : NUEVO;
    banda(Bc, s0, s1, col(s0, 2), c0 - h0, zc, 8, vj, col(s1, 2), c1 - h1); banda(Bc, s0, s1, c0 + h0, col(s0, 3), zc, 8, VIEJO, c1 + h1, col(s1, 3));
    if (h0 > 0 || h1 > 0) { const g0 = Math.max(0, h0 - .16), g1 = Math.max(0, h1 - .16); for (const g of [-1, 1]) { cara(Bk, s0, s1, c0 + g * h0, ZC - .02, ZM, GRIS, c1 + g * h1); banda(Bk, s0, s1, c0 + g * g0, c0 + g * h0, ZM, 3, GRIS, c1 + g * g1, c1 + g * h1); } banda(Bv, s0, s1, c0 - g0, c0 + g0, ZM - .02, 4, null, c1 - g1, c1 + g1); }
    for (const sd of [1, -1]) { if (boca(sc, sd)) continue; const e0 = eK(s0, sd), e1 = eK(s1, sd), v = verde(sc, sd), w = borde(sc, sd), l = lote(sc, sd), aj = ajeno(sc, sd);
      const esq = BOCAS.some(b => b.sd === sd && !b.g && (Math.abs(sc - b.a) < 4 || Math.abs(sc - b.b) < 4)) && ((sd < 0 && sc < 100) || sc > 540);
      cara(Bk, s0, s1, sd * e0, ZC - .02, ZA, esq ? AMA : GRIS, sd * e1); banda(Bk, s0, s1, sd * e0, sd * (e0 + .16), ZA, 3, esq ? AMA : GRIS, sd * e1, sd * (e1 + .16));
      if (v) banda(Bv, s0, s1, sd * (e0 + .16), sd * (e0 + v), ZA - .03, 4, null, sd * (e1 + .16), sd * (e1 + v)); const x = Math.max(v, .16);
      banda(Bn, s0, s1, sd * (e0 + x), sd * (e0 + v + ANDEN), ZA, 2, null, sd * (e1 + x), sd * (e1 + v + ANDEN));
      if (aj) { cara(Bk, s0, s1, sd * (e0 + v + ANDEN), -.5, ZA, GRIS, sd * (e1 + v + ANDEN)); continue; }
      const q0 = e0 + v + ANDEN, q1 = e1 + v + ANDEN, [Bq, tq] = PISO[(l && l.piso) || (l ? 'con' : 'pas')]; if (w > q0 + .1) { const pasto = Bq === Bv; banda(Bq, s0, s1, sd * q0, sd * (w + .4), ZA - (pasto ? .03 : 0), tq, Bq === Bn ? C('#d2cfc5') : null, sd * q1, sd * (w + .4)); }
      if (!l) cara(Bk, s0, s1, sd * (w + .4), -.6, ZA, GRIS); } }
  /* las bocas: tiras paralelas a la avenida, del sardinel a los 18,5 m, con el radio de la esquina y el centro corrido hacia la calle que llega */
  const FI = [0, .4, .9, 1.6, 2.6, 4, 6]; for (const b of BOCAS) { const e = eK((b.a + b.b) / 2, b.sd), H = 18.5 - e, fin = b.g ? 13.2 - e : H, ds = FI.filter(d => d < fin - .3).concat([fin]); if (fin > 9) ds.splice(ds.length - 1, 0, (6 + fin) / 2);
    const hw = b.g ? (b.b - b.a) / 2 - .5 : 3.6, r = b.g ? .5 : 3, cen = d => (b.g ? (b.a + b.b) / 2 : lerp(b.c0, b.c1, clamp(d / H, 0, 1))), mh = d => lerp(hw, b.g ? hw : b.hw + .05, clamp(d / H, 0, 1)) + (d < r ? r - Math.sqrt(Math.max(0, r * r - (r - d) * (r - d))) : 0), ex = s => eK(s, b.sd);
    const izq = d => Math.max(b.a + .05, cen(d) - mh(d)), der = d => Math.min(b.b - .05, cen(d) + mh(d));
    for (let i = 0; i < ds.length - 1; i++) { const d0 = ds[i], d1 = ds[i + 1], o0 = b.sd * (e + d0), o1 = b.sd * (e + d1), z = b.g ? ZC + (i ? .02 : 0) : ZC, k = b.g ? NUEVO : VIEJO;
      const tira = (B, a0, z0, a1, z1, dz, t, kk) => { if (z0 - a0 < .02 && z1 - a1 < .02) return; const N = Math.max(1, Math.ceil(Math.max(z0 - a0, z1 - a1) / 3.5)); for (let n = 0; n < N; n++) { const f = n / N, g = (n + 1) / N, q = [[lerp(a0, z0, f), o0], [lerp(a0, z0, g), o0], [lerp(a1, z1, g), o1], [lerp(a1, z1, f), o1]].map(u => (i === 0 && u[1] === o0 ? [u[0], b.sd * ex(u[0])] : u)); B.quad(p3(q[0][0], q[0][1], dz), p3(q[1][0], q[1][1], dz), p3(q[2][0], q[2][1], dz), p3(q[3][0], q[3][1], dz), q.flatMap(u => [u[1] / t, u[0] / t]), kk); } };
      tira(Bc, izq(d0), der(d0), izq(d1), der(d1), z, 8, k); tira(Bn, b.a, izq(d0), b.a, izq(d1), ZA, 2, null); tira(Bn, der(d0), b.b, der(d1), b.b, ZA, 2, null);
      for (const f of [izq, der]) Bk.quad(p3(f(d0), o0, ZC - .03), p3(f(d1), o1, ZC - .03), p3(f(d1), o1, ZA), p3(f(d0), o0, ZA), null, GRIS); }
    const of = b.sd * (e + fin); for (const [x, y] of [[b.a, izq(fin)], [der(fin), b.b]]) Bk.quad(p3(x, of, -.6), p3(y, of, -.6), p3(y, of, ZA), p3(x, of, ZA), null, GRIS);
    /* costado de la boca contra los predios vecinos: el borde del andén no queda al aire */
    for (const x of [b.a, b.b]) Bk.quad(p3(x, b.sd * e, -.5), p3(x, of, -.5), p3(x, of, ZA - .005), p3(x, b.sd * e, ZA - .005), null, GRIS); }
  /* pintura: solo la que se ve — cebras, flechas y PARE del cruce con la carrera 21 y el achurado donde acaba el separador */
  const pinta = (s0, s1, a, b, k) => { const n = Math.max(1, Math.ceil((s1 - s0) / 2.5)); for (let i = 0; i < n; i++) banda(Bp, lerp(s0, s1, i / n), lerp(s0, s1, (i + 1) / n), a, b, ZC + .014, 2, k); };
  for (const [z0, z1] of [[541.2, 544.2], [557.8, 560.8]]) for (const sd of [1, -1]) { const s = (z0 + z1) / 2; for (let o = hSep(s) + .35; o < eK(s, sd) - .7; o += .95) pinta(z0, z1, Math.min(sd * o, sd * (o + .48)), Math.max(sd * o, sd * (o + .48)), BLA); }
  const suelo = (k, s, o, w, l, inv) => { const g = inv ? -1 : 1, q = (a, b) => p3(s + g * b, o - g * a, ZC + .02); Ba.quad(q(-w / 2, -l / 2), q(w / 2, -l / 2), q(w / 2, l / 2), q(-w / 2, l / 2), KA.uv(k)); };
  suelo('pare', 537, -4.9, 2.6, 2.2); suelo('flecha', 531.5, -3.3, .9, 3); suelo('flecha', 531.5, -6.4, .9, 3); suelo('pare', 564.8, 3.8, 2.6, 2.2, 1); suelo('flecha', 570.5, 2.7, .9, 3, 1); suelo('flecha', 570.5, 4.9, .9, 3, 1); suelo('escolar', 720, -4.7, 5, 1.5);
  for (let s = SEP1 + 1.5; s < S1 - 2; s += 1.6) { const a = p3(s, -1, ZC + .014), b = p3(s + .35, -1, ZC + .014), c = p3(s + 1.35, 1, ZC + .014), e = p3(s + 1, 1, ZC + .014); Bp.quad(a, b, c, e, null, ((s * 10) | 0) & 1 ? AMA : BLA); } for (const o of [-1.12, 1]) pinta(SEP1 + 1, S1 - 1, o, o + .12, AMA);

  /* ── 2. las fachadas ── */
  /* marco de una pared vista desde la calle: u hacia la derecha, v hacia dentro del predio */
  const marco = (o, d, L, su) => { const n = [-d[1], d[0]]; return { o, d, n, L, su, q: (u, v, z) => [o[0] + d[0] * u + n[0] * v, o[1] + d[1] * u + n[1] * v, z] }; };
  const cubo = (B, F, u0, u1, v0, v1, z0, z1, k, t) => { t = t || 4; const q = F.q, H = (z1 - z0) / t, U = (u1 - u0) / t, V = (v1 - v0) / t; B.quad(q(u0, v0, z0), q(u1, v0, z0), q(u1, v0, z1), q(u0, v0, z1), [0, 0, U, 0, U, H, 0, H], k); B.quad(q(u1, v1, z0), q(u0, v1, z0), q(u0, v1, z1), q(u1, v1, z1), [0, 0, U, 0, U, H, 0, H], k); B.quad(q(u1, v0, z0), q(u1, v1, z0), q(u1, v1, z1), q(u1, v0, z1), [0, 0, V, 0, V, H, 0, H], k); B.quad(q(u0, v1, z0), q(u0, v0, z0), q(u0, v0, z1), q(u0, v1, z1), [0, 0, V, 0, V, H, 0, H], k); B.quad(q(u0, v0, z1), q(u1, v0, z1), q(u1, v1, z1), q(u0, v1, z1), [0, 0, U, 0, U, V, 0, V], k); B.quad(q(u0, v1, z0), q(u1, v1, z0), q(u1, v0, z0), q(u0, v0, z0), [0, 0, U, 0, U, V, 0, V], k); };
  const pano = (F, u0, u1, v, z0, z1, c) => { const lad = c === LAD, t = lad ? 1.9 : 4; (lad ? Bl : Bw).quad(F.q(u0, v, z0), F.q(u1, v, z0), F.q(u1, v, z1), F.q(u0, v, z1), [u0 / t, z0 / t, u1 / t, z0 / t, u1 / t, z1 / t, u0 / t, z1 / t], lad ? UNO : C(c)); };
  const reja = (a, b, h, k) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); Br.quad(a, b, [b[0], b[1], b[2] + h], [a[0], a[1], a[2] + h], [0, 0, l, 0, l, 1, 0, 1], k); };
  const calca = (F, k, u, v, z, w, h) => Bz.quad(F.q(u - w / 2, v, z), F.q(u + w / 2, v, z), F.q(u + w / 2, v, z + h), F.q(u - w / 2, v, z + h), KP.uv(k));
  let semilla = 0;
  /* las piezas de un piso repartidas a lo ancho; el primer piso sigue el andén, los demás van a nivel */
  const piso = (F, l, tk, n, z0, fh, v) => { const ks = tk.split(' ').filter(Boolean), ws = ks.map(k => (k === '.' ? 1.2 : (KP.T[k === 'b' ? 'B' : k] || { w: 1 }).w)), sum = ws.reduce((a, b) => a + b, 0), f = Math.min(1, F.L * .94 / sum), gap = (F.L - sum * f) / ks.length; let u = gap / 2;
    ks.forEach((k, i) => { const w = ws[i] * f, c = u + w / 2; u += w + gap; if (k === '.') return; const T = KP.T[k === 'b' ? 'B' : k]; if (!T) { STAM.faltan.push(k); return; } const id = (k === 'b' ? 'B' : k) + ((hash(++semilla * 1.7 + l.k) * T.n) | 0);
      const pie = n === 0 ? F.su(c) : z0, baja = 'pPNgGmctlTB'.includes(k) || k === 'b', h = Math.min(T.h, fh - (baja ? .12 : .3)), zz = baja ? pie + (n ? .06 : 0) : k === 'y' ? z0 + .2 : z0 + Math.max(.25, Math.min(k === 'x' ? 1.5 : .95, fh - h - .25));
      calca(F, id, c, v - .035, zz, w, h); if (!baja && k !== 'o' && k !== 'y') cubo(Bm, F, c - w / 2 - .06, c + w / 2 + .06, v - .12, v, zz - .09, zz, GRIS);
      if (k === 'b') { const a = c - Math.max(w / 2 + .35, 1.2), b = c + Math.max(w / 2 + .35, 1.2), vb = v - 1; cubo(Bi, F, a, b, vb, v, z0 - .14, z0 + .02, C(l.cor || '#d9d6cc')); if (l.bs) { const k2 = C(l.bs); cubo(Bi, F, a, b, vb, vb + .1, z0 + .02, z0 + .92, k2); for (const x of [a, b - .1]) cubo(Bi, F, x, x + .1, vb + .1, v, z0 + .02, z0 + .92, k2); } else { const k2 = C(l.br || NG); reja(F.q(a, vb, z0), F.q(b, vb, z0), .98, k2); reja(F.q(a, vb, z0), F.q(a, v, z0), .98, k2); reja(F.q(b, vb, z0), F.q(b, v, z0), .98, k2); } } }); };
  /* mata: copa baja de tres anillos irregulares */
  const mata = (c, z, r, h, k) => { const N = 7, an = [[0, .75], [.4, 1], [.8, .7]].map(([t, e]) => Array.from({ length: N }, (_, i) => { const w = (i + R() * .5) / N * 6.2832, q = r * e * (.8 + R() * .4); return [c[0] + Math.cos(w) * q, c[1] + Math.sin(w) * q, z + h * (t + (t ? (R() - .5) * .18 : 0))]; })), k2 = [k.map(v => v * .55), k], cima = [c[0], c[1], z + h];
    for (let i = 0; i < N; i++) { const j = (i + 1) % N; for (let a = 0; a < 2; a++) Bi.quad(an[a][i], an[a][j], an[a + 1][j], an[a + 1][i], null, k2[a]); Bi.tri(an[2][i], an[2][j], cima, null, k); } };
  /* carro: casco de perfil (capó, puertas, baúl), cabina de vidrio en tronco de pirámide, techo, ruedas y luces */
  const PF = [[-2.05, .3], [2.02, .3], [2.1, .6], [1.95, .8], [1, .92], [-1.75, .95], [-2.1, .88]], CP = ['#dcdcd9', '#8f9499', '#33373c', '#a8322c', '#2e4f86', '#c9c2ad', '#f0efe9', '#6c7378'].map(C), VID = C('#262f36');
  const carro = (c, d, z, k) => { const F = marco(c, d, 1), K = CP[Math.abs(k) % CP.length], q = F.q, V = .85, m = PF.length;
    for (let i = 0; i < m; i++) { const a = PF[i], b = PF[(i + 1) % m]; if (i) Bi.quad(q(a[0], -V, z + a[1]), q(b[0], -V, z + b[1]), q(b[0], V, z + b[1]), q(a[0], V, z + a[1]), null, K); if (i > 0 && i < m - 1) for (const g of [-V, V]) Bi.tri(q(PF[0][0], g, z + PF[0][1]), q(a[0], g, z + a[1]), q(b[0], g, z + b[1]), null, K); }
    const B0 = [[-1.72, -.8], [1.02, -.8], [1.02, .8], [-1.72, .8]], B1 = [[-1.05, -.64], [.38, -.64], [.38, .64], [-1.05, .64]]; for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; Bi.quad(q(B0[i][0], B0[i][1], z + .92), q(B0[n][0], B0[n][1], z + .92), q(B1[n][0], B1[n][1], z + 1.42), q(B1[i][0], B1[i][1], z + 1.42), null, VID); } Bi.quad(...B1.map(p => q(p[0], p[1], z + 1.425)), null, K);
    for (const x of [-1.3, 1.28]) for (const g of [-1, 1]) for (const [r, v, kk] of [[.32, .865, NEGRO], [.17, .875, GRIS]]) for (let i = 0; i < 8; i++) { const t0 = i * Math.PI / 4, t1 = t0 + Math.PI / 4; Bm.tri(q(x, g * v, z + .32), q(x + Math.cos(t0) * r, g * v, z + .32 + Math.sin(t0) * r), q(x + Math.cos(t1) * r, g * v, z + .32 + Math.sin(t1) * r), null, kk); }
    for (const g of [-.62, .62]) { cubo(Bm, F, 2.03, 2.09, g - .16, g + .16, z + .6, z + .74, BLA); cubo(Bm, F, -2.11, -2.05, g - .16, g + .16, z + .64, z + .8, C('#b0241e')); } };
  let nc = 0;
  for (const l of LOTES) {
    const a = pt(l.a, l.sd * l.o), b = pt(l.b, l.sd * l.o), [i, f] = l.sd > 0 ? [a, b] : [b, a], L = Math.hypot(f[0] - i[0], f[1] - i[1]), sU = u => (l.sd > 0 ? lerp(l.a, l.b, u / L) : lerp(l.b, l.a, u / L)), su = u => Pz(sU(u)) + ZA, F = marco(i, [(f[0] - i[0]) / L, (f[1] - i[1]) / L], L, su);
    const DD = l.D, zb = Pz((l.a + l.b) / 2) + ZA, zt = zb + l.h, plana = l.t === 'p' || l.t === 'e', par = plana ? .5 : 0, n = l.pi.length, fh = (l.h - par) / n, vol = n > 1 ? l.vol || 0 : 0, zp = zb - 1.3, lad = l.c === LAD, kc = lad ? UNO : C(l.c), z1 = zb + fh;
    /* muros: el frente (con vuelo, el primer piso queda metido), los lados y el fondo */
    pano(F, 0, L, 0, zp, vol ? z1 : zt, l.pb && !vol ? l.c : l.pb || l.c); if (l.pb && !vol) pano(F, 0, L, -.02, zp, z1 - .02, l.pb);
    if (vol) { pano(F, 0, L, -vol, z1, zt, l.c); Bw.quad(F.q(0, -vol, z1), F.q(L, -vol, z1), F.q(L, 0, z1), F.q(0, 0, z1), null, SOMB); }
    const Fd = marco(F.q(L, 0, 0).slice(0, 2), F.n, DD, () => su(L)), Fi = marco(F.q(0, DD, 0).slice(0, 2), [-F.n[0], -F.n[1]], DD, () => su(0)), lat = l.ladN ? '#26282b' : l.c;
    pano(Fd, vol ? -vol : 0, DD, 0, zp, zt, lat); pano(Fi, 0, DD + vol, 0, zp, zt, lat); pano(marco(F.q(L, DD, 0).slice(0, 2), [-F.d[0], -F.d[1]], L), 0, L, 0, zp, zt, l.c);
    if (l.R) l.R.forEach((t, k) => piso(Fd, l, t, k, zb + k * fh, fh, 0)); if (l.L) l.L.forEach((t, k) => piso(Fi, l, t, k, zb + k * fh, fh, 0));
    /* cubierta */
    if (plana) { const zr = zt - par + .08, B = l.t === 'p' ? Bw : Bf, t = l.t === 'p' ? 4 : 2.4; B.quad(F.q(0, -vol, zr), F.q(L, -vol, zr), F.q(L, DD, zr), F.q(0, DD, zr), [0, 0, L / t, 0, L / t, DD / t, 0, DD / t], l.t === 'p' ? C('#8f8d85') : UNO); const g = .14, k = C(l.cor2 || (lad ? '#cfcac0' : l.cor || '#dcdad2')); for (const [u0, u1, v0, v1] of [[-.04, L + .04, -vol - .06, -vol + g], [-.04, L + .04, DD - g, DD + .03], [-.03, g, -vol + g, DD - g], [L - g, L + .03, -vol + g, DD - g]]) cubo(Bi, F, u0, u1, v0, v1, zt - .02, zt + .09, k); }
    else if (l.t === 't' || l.t === 'f') { const B = l.t === 't' ? Bt : Bf, m = DD / 2, rise = Math.min(m * .32, 2.6), zr = zt + rise, ov = .75, zo = zt - ov * rise / m, t = 2.4, s = Math.hypot(m + ov, rise) / t, tc = l.t === 't' ? UNO : [.95, .95, .95];
      for (const [v0, v1, z0, z2] of [[-ov - vol, m, zo, zr], [DD + .3, m, zt - .3 * rise / m, zr]]) { B.quad(F.q(-.12, v0, z0), F.q(L + .12, v0, z0), F.q(L + .12, v1, z2), F.q(-.12, v1, z2), [0, 0, L / t, 0, L / t, s, 0, s], tc); } cubo(Bm, F, -.12, L + .12, -ov - vol - .05, -ov - vol + .02, zo - .16, zo + .03, C(l.t === 't' ? '#7a4a2a' : '#6e6a62')); Bw.quad(F.q(0, -ov - vol, zo - .1), F.q(L, -ov - vol, zo - .1), F.q(L, 0, zt - .06), F.q(0, 0, zt - .06), null, C('#d8d3c6'));
      for (const u of [0, L]) (lad ? Bl : Bw).tri(F.q(u, 0, zt), F.q(u, DD, zt), F.q(u, m, zr), [0, 0, DD / 4, 0, DD / 8, rise / 4], kc); if (l.t === 't') cubo(Bi, F, -.12, L + .12, m - .12, m + .12, zr - .06, zr + .1, C(TJ)); }
    else { const B = l.t === 'T' ? Bt : Bf, m = L / 2, rise = Math.min(m * (l.pendiente || .5), 5), zr = zt + rise, ov = .6, zo = zt - .35 * rise / m, t = 2.4, s = Math.hypot(m + .35, rise) / t; for (const [u0, z0] of [[-.35, zo], [L + .35, zo]]) B.quad(F.q(u0, -ov, z0), F.q(u0, DD, z0), F.q(m, DD, zr), F.q(m, -ov, zr), [0, 0, (DD + ov) / t, 0, (DD + ov) / t, s, 0, s], UNO);
      for (const v of [0, DD]) (lad ? Bl : Bw).tri(F.q(0, v, zt), F.q(L, v, zt), F.q(m, v, zr), [0, 0, L / 4, 0, L / 8, rise / 4], kc); if (rise > 1.6) calca(F, 'x1', m, -.04, zt + rise * .3, .7, .6);
      /* tapacanes del hastial */
      const kt = C(l.cor || '#f1efe8'); for (const [u0, u1] of [[-.35, m], [L + .35, m]]) { const q = (u, z) => F.q(u, -ov - .02, z); Bm.quad(q(u0, zo - .2), q(u1, zr - .2), q(u1, zr + .04), q(u0, zo + .04), null, kt); } }
    /* pisos, cornisas, pilastras, zócalo */
    l.pi.forEach((t, k) => piso(F, l, t, k, zb + k * fh, fh, k ? -vol : l.pb && !vol ? -.02 : 0));
    if (l.cor) for (let k = 1; k <= n - (plana ? 0 : 1); k++) { const z = zb + k * fh, h = l.corA || .2; if (l.torre) { cubo(Bi, F, -.02, L + .02, -.16, 0, z - .05, z + h, C(l.cor)); cubo(Bi, Fd, 0, DD, -.12, 0, z - .05, z + h, C(l.cor)); cubo(Bi, Fi, 0, DD, -.12, 0, z - .05, z + h, C(l.cor)); } else cubo(Bi, F, 0, L, -vol - .1, -vol, z - h / 2, z + h / 2, C(l.cor)); }
    if (l.pil) { const ld = l.pil === LAD, m = Math.max(1, Math.round(L / 5)); for (let k = 0; k <= m; k++) { const u = clamp(L * k / m, .22, L - .22); cubo(ld ? Bl : Bw, F, u - .2, u + .2, -vol - .13, -vol, vol ? z1 : zp, zt, ld ? UNO : C(l.pil), ld ? 1.9 : 4); } }
    if (l.zoc) pano(F, 0, L, -.022 - (l.pb && !vol ? .02 : 0), zp, zb + .7, l.zoc);
    if (l.torre) { cubo(Bi, F, L * .5 - .9, L * .5 + .9, -.3, 0, zb + fh, zt + 1.6, C('#b0382e')); cubo(Bw, F, L * .32, L * .68, 3, 9, zt - .4, zt + 3, C('#e9e8e4')); }
    if (l.arc) for (let k = 0; k < 4; k++) { const u = L * (k + .5) / 4; for (let q = 0; q < 6; q++) { const t0 = Math.PI * q / 6, t1 = Math.PI * (q + 1) / 6, r = L / 8 - .06, z = su(u) + 1.7, P2 = (t, e) => F.q(u + Math.cos(t) * (r + e), -4.12, z + Math.sin(t) * (r + e)); Bm.quad(P2(t0, 0), P2(t0, .16), P2(t1, .16), P2(t1, 0), null, C(l.arc)); } }
    /* aleros y marquesinas, toldos */
    if (l.mar) { const [z, out, k, f0, f1, np] = l.mar, u0 = L * (f0 || 0), u1 = L * (f1 === undefined ? 1 : f1); cubo(Bi, F, u0 + .02, u1 - .02, -out, 0, zb + z, zb + z + .16, C(k)); cubo(Bi, F, u0 + .02, u1 - .02, -out - .05, -out + .02, zb + z - .12, zb + z + .28, C(k)); if (np) for (let q = 0; q < np; q++) { const u = lerp(u0 + .15, u1 - .15, np === 1 ? .5 : q / (np - 1)), z0 = su(u); cubo(Bi, F, u - .06, u + .06, -out + .1, -out + .22, z0 - .1, zb + z, C('#5b6064')); } }
    for (const [f0, f1, z, out, k] of l.tol || []) { const u0 = L * f0, u1 = L * f1, zz = zb + z, kk = C(k), n2 = Math.max(2, Math.round((u1 - u0) / .5)); for (let q = 0; q < n2; q++) { const x0 = lerp(u0, u1, q / n2), x1 = lerp(u0, u1, (q + 1) / n2), c = q & 1 ? C('#efece2') : kk; Bi.quad(F.q(x0, -out, zz - .1), F.q(x1, -out, zz - .1), F.q(x1, -.05, zz + .5), F.q(x0, -.05, zz + .5), null, c); Bi.quad(F.q(x0, -out, zz - .36), F.q(x1, -out, zz - .36), F.q(x1, -out, zz - .1), F.q(x0, -out, zz - .1), null, c); } }
    /* avisos: caja delgada con la calca al frente */
    for (const [k, fx, z, v] of l.av || []) { const [w, h] = KA.m[k], ww = Math.min(w, L * .96), hh = h * ww / w, u = clamp(L * fx, ww / 2 + .05, L - ww / 2 - .05), v0 = v !== undefined ? v : l.mar && z < l.mar[0] + .5 && z > l.mar[0] - .6 ? -l.mar[1] - .08 : l.tol && z < 3.2 && z > 2.4 ? -.12 : (z > fh - .1 ? -vol : 0) - (l.pil ? .14 : .06), zz = zb + z + (l.tol && v === undefined ? .55 : 0) + (v0 < -1 ? .12 : 0); cubo(Bm, F, u - ww / 2 - .03, u + ww / 2 + .03, v0 - .06, v0, zz - .03, zz + hh + .03, C('#c9cccb')); Ba.quad(F.q(u - ww / 2, v0 - .075, zz), F.q(u + ww / 2, v0 - .075, zz), F.q(u + ww / 2, v0 - .075, zz + hh), F.q(u - ww / 2, v0 - .075, zz + hh), KA.uv(k)); }
    /* cerca del antejardín: muro bajo, reja y machones, siguiendo la pendiente */
    if (l.cer) { const [of, hm, k, hr, kr, g0, g1] = l.cer, v = of - l.o, ld = k === LAD, B = ld ? Bl : Bw, kk = ld ? UNO : C(k), tt = ld ? 1.9 : 4, x0 = L * (g0 || 0), x1 = L * (g1 === undefined ? 1 : g1), m = Math.max(1, Math.round((x1 - x0) / 3.2)), kj = C(kr || NG);
      for (let q = 0; q < m; q++) { const u0 = lerp(x0, x1, q / m), u1 = lerp(x0, x1, (q + 1) / m), z0 = su(u0), z2 = su(u1), zz = (z0 + z2) / 2; if (hm) cubo(B, F, u0 + (q ? 0 : .06), u1 - (q < m - 1 ? 0 : .06), v, v + .16, zz - .6, zz + hm, kk, tt); if (hr) reja(F.q(u0, v + .08, zz + hm), F.q(u1, v + .08, zz + hm), hr, kj); if (hm + hr > 1) cubo(B, F, Math.max(.06, u0 - .14), Math.max(.06, u0 - .14) + .28, v - .05, v + .22, zz - .6, zz + hm + (hr || .15) + .08, l.pilC ? C(l.pilC) : kk, tt); if (l.bolas) { const p = F.q((u0 + u1) / 2, v + .08, 0); cyl(O.parts, p, zz + hm, .16, .16, .3, M.post, 8, false); }
        if (l.seto) cubo(Bi, F, u0 + .1, u1 - .1, v + .25, v + 1, zz - .1, zz + hm + .45, SETO); }
      for (const [k2, fx] of l.pta || []) { const T = KP.T[k2]; calca(F, k2 + 0, L * fx, v - .1, su(L * fx), T.w, Math.min(T.h, hm - .1)); }
      if (v < -1.2) for (const u of [.09, L - .09]) { const z0 = su(u); if (hm) cubo(B, F, u - .07, u + .07, v + .16, 0, z0 - .6, z0 + hm, kk, tt); if (hr) reja(F.q(u, v + .16, z0 + hm), F.q(u, 0, z0 + hm), hr, kj); } }
    /* detalles sueltos */
    if (l.tq) { const u = L * (.25 + .5 * hash(l.k)); for (const x of [0, 1.5]) { const q = F.q(clamp(u + x, 1, L - 1), Math.min(DD - 2, 4), 0); cyl(O.parts, q, zt - par, .55, .62, 1.25, O.M.oscuro, 10); } }
    if (l.terr) { for (const u of [.2, L / 2, L - .2]) cubo(Bi, F, u - .07, u + .07, .1, .24, zt, zt + 2.3, C('#5b6064')); Bf.quad(F.q(-.2, -.5, zt + 2.25), F.q(L + .2, -.5, zt + 2.25), F.q(L + .2, 6, zt + 2.6), F.q(-.2, 6, zt + 2.6), [0, 0, 3, 0, 3, 2.6, 0, 2.6], UNO); reja(F.q(0, .05, zt), F.q(L, .05, zt), .9, NEGRO); }
    if (l.graf) Ba.quad(F.q(L * .3, -.06, zb + .2), F.q(L * .3 + 4.5, -.06, zb + .2), F.q(L * .3 + 4.5, -.06, zb + 2.1), F.q(L * .3, -.06, zb + 2.1), KA.uv('graf'));
    if (l.bandera) { const q = F.q(L * .55, -2.6, 0), z = su(L * .55); cyl(O.parts, q, z, .04, .03, 6, M.galv, 6, false); Ba.quad(F.q(L * .55, -2.6, z + 4.9), F.q(L * .55 + 1.5, -2.6, z + 4.9), F.q(L * .55 + 1.5, -2.6, z + 5.9), F.q(L * .55, -2.6, z + 5.9), KA.uv('bandera')); }
    if (l.vivero) for (let k = 0; k < 26; k++) { const u = .8 + (L - 1.6) * R(), v = -.7 - R() * 2.6, z = su(u), r = .16 + R() * .2, h = .35 + R() * .8; if (Math.abs(u - L / 2) < 1.1) continue; cubo(Bm, F, u - .14, u + .14, v - .14, v + .14, z - .03, z + .28, C(R() < .5 ? '#a2523a' : '#2a2725')); mata(F.q(u, v, 0), z + .28, r * 1.3, h, C(['#3f7030', '#567f38', '#35602a', '#a8455f', '#b8953a'][(R() * 5) | 0])); }
    if (l.mesas) for (let k = 0; k < 3; k++) { const u = L * (k + .5) / 3, v = -(l.mar ? Math.min(l.mar[1] - .5, 1.6) : 1.4), z = su(u); cubo(Bm, F, u - .4, u + .4, v - .4, v + .4, z + .68, z + .74, C('#e9e6dc')); cubo(Bm, F, u - .05, u + .05, v - .05, v + .05, z, z + .68, C('#5b6064')); for (const x of [-.75, .75]) { cubo(Bm, F, u + x - .2, u + x + .2, v - .2, v + .2, z, z + .44, C('#b0382e')); cubo(Bm, F, u + x * 1.25 - .03, u + x * 1.25 + .03, v - .2, v + .2, z + .44, z + .85, C('#b0382e')); } }
    for (const fx of l.car || []) { const s = sU(L * fx), g = eK(s, l.sd) + verde(s, l.sd) + ANDEN, lim = l.cer ? l.cer[0] : g, of = l.sub ? 0 : Math.max((l.o + Math.min(lim, l.o - 4.6)) / 2, l.o - 2.6), p = pt(s, l.sd * of), q = at(s); carro(p, [-q[3] * l.sd, q[2] * l.sd], Pz(s) + ZA, l.k + ((fx * 40) | 0)); nc++; }
  }

  /* ── 3. las entradas de los conjuntos y el lote cerrado con polisombra ── */
  const portal = (sd, s, o, w, k, techo, ka) => { const F = marco(pt(s - w / 2 * sd, sd * o), at(s).slice(2).map(v => v * sd), w, () => Pz(s) + ZA), z = Pz(s) + ZC; for (const u of [.3, w - .3]) cubo(k === LAD ? Bl : Bw, F, u - .3, u + .3, -.3, .3, z - .3, z + 2.9, k === LAD ? UNO : C(k), 1.9);
    if (techo) { const zt = z + 2.9; for (const g of [-1, 1]) Bt.quad(F.q(-.4, g * 1.5, zt), F.q(w + .4, g * 1.5, zt), F.q(w + .4, 0, zt + .8), F.q(-.4, 0, zt + .8), [0, 0, w / 2.4, 0, w / 2.4, .7, 0, .7], techo === 1 ? UNO : [.35, .33, .33]); cubo(Bi, F, -.3, w + .3, -1.3, 1.3, zt - .12, zt + .02, C('#e9e6dc')); }
    reja(F.q(.6, 0, z + .08), F.q(w - .6, 0, z + .08), 2.1, C(ka || NG)); };
  portal(1, 435, 12.6, 7.4, '#9a9a94', 2); portal(1, 461.8, 12.2, 5.2, '#c9c6bb', 0); portal(1, 479.5, 12.4, 5.8, '#e9dcbc', 1, OC); portal(1, 633.2, 12.6, 7, LAD, 1, '#b0382e'); portal(-1, 471.8, 12.2, 6.2, LAD, 0); portal(-1, 504, 12.2, 7.6, '#f4f4f1', 1, '#4f9a62');
  const garita = (sd, s, o, w, k) => { const F = marco(pt(s - w / 2 * sd, sd * o), at(s).slice(2).map(v => v * sd), w, () => Pz(s) + ZA), z = Pz(s) + ZA; cubo(k === LAD ? Bl : Bw, F, 0, w, 0, 2.4, z - .3, z + 2.4, k === LAD ? UNO : C(k), 1.9); calca(F, 'v1', w / 2, -.04, z + .95, 1.5, 1.3); for (const g of [0, 1]) Bt.quad(F.q(-.4, g ? 2.8 : -.4, z + 2.4), F.q(w + .4, g ? 2.8 : -.4, z + 2.4), F.q(w + .4, 1.2, z + 3.3), F.q(-.4, 1.2, z + 3.3), [0, 0, 1.3, 0, 1.3, .8, 0, .8], UNO); };
  garita(1, 485.6, 9.8, 2.6, '#e9dcbc'); garita(-1, 498.4, 12.4, 2.4, '#f4f4f1');
  for (let s = 640.2; s < 652; s += 2.95) { const a = p3(s, -11.4, 0), b = p3(s + 2.95, -11.4, 0); Bm.quad([a[0], a[1], a[2]], [b[0], b[1], b[2]], [b[0], b[1], b[2] + 2.3], [a[0], a[1], a[2] + 2.3], null, C(R() < .7 ? '#3f7a4a' : '#a9925a')); cubo(Bm, marco([a[0], a[1]], [1, 0], 1), -.06, .06, -.06, .06, a[2], a[2] + 2.5, C('#7a5a3a')); }
  { const F = marco(pt(650, -16), at(646).slice(2).map(v => -v), 8, () => 0), z = Pz(646); cubo(Bw, F, 0, 7, 0, 4, z - .5, z + 2.4, C('#8a6a48')); Bf.quad(F.q(-.4, -.5, z + 2.35), F.q(7.4, -.5, z + 2.35), F.q(7.4, 4.4, z + 3), F.q(-.4, 4.4, z + 3), [0, 0, 3, 0, 3, 2, 0, 2], UNO); }

  /* ── 4. separador: farolas de dos brazos con la base a rayas, setos y el quiosco de la carrera 20 ── */
  const cabezal = (p, z, dir) => { box(O.parts, p, z + .05, .3, .8, .12, dir, M.galv, false); box(O.parts, p, z, .22, .62, .05, dir, O.M.luz, false); };
  for (const s of FAROLAS) { if (hSep(s) < .7) { STAM.faltan.push('farola ' + s); continue; } const c = cSep(s), p = pt(s, c), z = Pz(s) + ZM - .04, q = at(s), dir = [q[2], q[3]]; cyl(O.parts, p, z, .13, .09, 9, M.galv, 8);
    for (let k = 0; k < 5; k++) { const F = marco(p, dir, 1); cubo(Bm, F, -.15, .15, -.15, .15, z + .35 + k * .22, z + .57 + k * .22, k & 1 ? NEGRO : AMA); }
    for (const g of [-1, 1]) { const e = pt(s, c + g * 2.2); beam(O.parts, [p[0], p[1], z + 8.6], [e[0], e[1], z + 9.15], .08, .08, M.galv, false); cabezal(pt(s, c + g * 2.5), z + 9.05, dir); const u = pt(s, c + g * 4.6); LUCES.push([u[0], u[1], Pz(s) + ZC]); } }
  { const s = 407.6, F = marco(pt(s - 1.6, -1.1), at(s).slice(2), 3.2, () => Pz(s) + ZM), z = Pz(s) + ZM - .03; cubo(Bw, F, 0, 3.2, 0, 2.2, z, z + 2.3, C('#3f7a5a')); calca(F, 'T1', 1.6, -.03, z + .1, 2.6, 2.1); cubo(Bi, F, -.35, 3.55, -.5, 2.6, z + 2.3, z + 2.46, C('#9a3f30')); }

  /* ── 5. postes de energía con sus cables en los dos andenes ── */
  let np = 0; for (const sd of [1, -1]) { let pv = null; for (let s = 24; s < S1 - 1; s += 33.5) { let u = s; while (boca(u, sd) || boca(u + 1, sd) || boca(u - 1, sd)) u += 1.5; const p = pt(u, sd * (eK(u, sd) + .55)), z = Pz(u) + ZA, d = at(u), dir = [d[2], d[3]]; cyl(O.parts, p, z - .1, .15, .1, 9.6, M.post, 8); box(O.parts, p, z + 9, .1, 1.7, .1, dir, M.post, false); np++; if (np % 4 === 0) { const e = pt(u, sd * (eK(u, sd) + .95)); cyl(O.parts, e, z + 7.1, .28, .28, .85, M.galv, 10, false); }
      const N = [-d[3], d[2]], at4 = [[-.75, 9.12], [0, 9.12], [.75, 9.12], [0, 7.2], [.05, 6.7]].map(([o, h]) => [p[0] + N[0] * o, p[1] + N[1] * o, z + h]);
      if (pv) at4.forEach((b, k) => { const a = pv[k], m = 6, sag = .35 + k * .09; for (let i = 0; i < m; i++) { const q = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t) - sag * 4 * t * (1 - t)], x = q(i / m), y = q((i + 1) / m), g = k > 2 ? .02 : .01; Bm.quad([x[0], x[1], x[2] - g], [y[0], y[1], y[2] - g], [y[0], y[1], y[2] + g], [x[0], x[1], x[2] + g], null, NEGRO); } });
      pv = at4; } }

  /* ── 6. carros junto al sardinel ── */
  for (const [s, sd] of [[47, 1], [62, 1], [109, 1], [146, 1], [199, 1], [235, 1], [266, 1], [330, 1], [376, 1], [421, 1], [508, 1], [532, 1], [590, 1], [612, 1], [657, 1], [106, -1], [127, -1], [183, -1], [204, -1], [222, -1], [270, -1], [291, -1], [330, -1], [349, -1], [372, -1], [412, -1], [440, -1], [517, -1], [561, -1], [586, -1], [610, -1], [676, -1], [699, -1]]) { const p = pt(s, sd * (eK(s, sd) - 1.1)), q = at(s); carro(p, [-q[2] * sd, -q[3] * sd], Pz(s) + ZC, (s * 3.7) | 0); nc++; }

  /* ── 7. de noche: el charco de luz de cada farola ── */
  { const tP = tex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, '#8a8a8a'); gr.addColorStop(1, '#000'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), mPool = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: 0xfff0d2, emissiveMap: tP, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); mPool.userData.night = .3;
    const pg = new THREE.Group(); for (const q of LUCES) { const m = new THREE.Mesh(new THREE.CircleGeometry(9, 18).rotateX(-Math.PI / 2), mPool); m.position.set(q[0], q[2] + .22, -q[1]); pg.add(m); } const pm = mergeStatic(pg); pm.traverse(o => { if (o.isMesh) { o.renderOrder = 9; o.castShadow = false; o.receiveShadow = false; } }); O.extra.push(pm); TRK.nightMats = TRK.nightMats.concat([mPool]); }

  const g = O.fin(); G.scene.add(g); let mallas = 0; g.traverse(o => { if (o.isMesh) mallas++; });
  Object.assign(STAM, { group: g, tri: O.tri, mallas, carros: nc, luces: LUCES.length, postes: np, predios: LOTES.length, bocas: BOCAS, ready: true });
}
