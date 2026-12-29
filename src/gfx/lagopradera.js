/* Parque Recreacional Lago de La Pradera (Dosquebradas, barrio La Pradera): el lago entre la carrera 24, la diagonal 25, la calle 25 y
   la transversal 24A, a 250 m del final de la avenida de La Pradera (pradera.js). El mapa traía aquí un potrero en ladera con árboles
   sueltos. No es el Parque El Lago Uribe Uribe del centro de Pereira (ese es lago.js).

   De dónde sale cada cosa (lagopraderadata.js, de tools/lagopradera.py):
   · Cartografía 1:1.000 del IGAC, con cotas: el espejo del lago (dos vasos unidos bajo el puente y, al noroccidente, el estanque de
     los lotos: 13 850 m² a 1 434,35 m) con sus cuatro islas; el estanque del sur, 2,4 m más alto (1 436,71 m) y con dos islas; la
     piscina y su playa; la cancha de arena, las tres placas múltiples y las dos de tenis; los bordes de todos los senderos (de ellos
     se deducen sus ejes y anchos) y de las callecitas del parque didáctico de tránsito; muros, cercas y las 50 construcciones
     (puente cubierto, salón, quioscos, vestieres, graderías) con la cota de su cubierta. La pista atlética es el estadio que mejor
     ajusta el muro que la ciñe (radio 19 m, rectas de 50 m: 220 m de vuelta); su ancho, de OpenStreetMap.
   · Relieve: una malla de 4 m interpolada de las 2 900 cotas del IGAC que caen en el suelo (bordes de sendero, placas, cercas y
     orillas). El relieve del juego (30 m) no ve la cubeta del lago: pone una loma de 1 445 m donde está el estanque de los lotos y
     queda, de media, 3 m por encima de las cotas oficiales (la carrera 24, +3,5 m; la avenida de La Pradera ya iba de 1 a 4 m alta).
     Por eso TODO el parque va a la cota del IGAC + 3 m (OFF): el lago queda a 1 437,35 m, el estanque del sur a 1 439,71 m, plano
     cada uno, y la carrera 24 —que no se toca— pasa como en la realidad, entre 0 y 1,5 m por encima del sendero de la orilla. La
     explanada lleva además a esa cota la diagonal 25 (el relieve le hacía una joroba de 13 m en 75 m que no existe) y se funde con
     el terreno de alrededor en 26 m.
   · Arbolado: las copas que se ven en la foto aérea de Esri (verde, oscuro y rugoso), una por una, con su radio. La especie de cada
     una es supuesta por el tamaño de la copa; el guadual que tapa el estanque de los lotos y el del sur, también.
   · De la foto aérea y de reseñas del sitio: el puente cubierto de teja, las cubiertas de teja de barro del salón y los quioscos,
     la arena de la cancha, el tartán rojo de la pista con su prado y su tarima blanca, el tenis de piso oscuro, la piscina de carriles,
     los botes de pedal del embarcadero, los gansos y los lotos gigantes del estanque.
   Estimado: el fondo y la profundidad del agua (1,7 m), las alturas de alero (la cumbrera sí es del IGAC), fachadas, vanos y colores
   de las construcciones, la portada y su letrero, las mallas y rejas, arcos y tableros, juegos infantiles, gimnasio, bancas, faroles,
   señales del parque de tránsito, botes, aves y lotos, y el estanque del sur al sur de y = 4 598, que en la realidad sigue 75 m más,
   ya como quebrada entre guaduales. */
import * as THREE from 'three';
import { clamp, lerp, smooth } from '../util.js';
import { W, M as MAPA } from '../world.js';
import { G } from './scene.js';
import { aguaViva } from './post.js';
import { tex } from './landmarks.js';
import { drape, cyl, box, beam } from './victoria.js';
import { Obra, Mascara, dentro, dlinea, dseg, areaP, centro, bbox, caja, rnd, corrido, cancha, TILE } from './bloques.js';
import { arbol } from './arboles.js';
import { kit } from './plazasol.js';
import { Lienzo, PALO } from './coomnes.js';
import { LPD as D } from './lagopraderadata.js';

export const LPRA = { ready: false, listo: false, group: null, tri: 0, mallas: 0, arboles: 0, guaduas: 0, casas: 0, sendas: 0, ocultos: 0, faroles: 0, bancas: 0, lotos: 0, botes: 0, aves: 0 };

/* ───────── cotas ───────── */
const OFF = 3;                                                   /* lo que el relieve del juego queda por encima del IGAC en las calles del borde */
const MD = D.mdt, cc = P => (areaP(P) > 0 ? P : P.slice().reverse());
const mdt = (x, y) => { const fx = clamp((x - MD.x0) / MD.paso, 0, MD.nx - 1.001), fy = clamp((y - MD.y0) / MD.paso, 0, MD.ny - 1.001), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * MD.nx + i, H = MD.H;
  return MD.base + OFF + ((H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + MD.nx] * (1 - u) + H[k + MD.nx + 1] * u) * v) / 10; };

/* ───────── el borde: los andenes de las calles del juego ─────────
   Ejes de la carrera 24 (de sur a norte), la diagonal 25 con su salida de la glorieta (de occidente a oriente), la calle 25 y la
   transversal 24A tal como las tiende el juego; el parque llega al canto de sus andenes (media calzada + 1,9 m) */
const CRA24 = [[5319, 4570], [5253, 4681], [5226, 4732], [5209, 4745], [5186, 4795], [5144, 4884], [5141, 4897]];
const DIAG = [[5146, 4910], [5157, 4923], [5169, 4932], [5185, 4940], [5197, 4943], [5220, 4942], [5258, 4912], [5275, 4905], [5291, 4906], [5364, 4926]];
const C25 = [[5364, 4926], [5369, 4921], [5475, 4853]], T24 = [[5475, 4853], [5416, 4650], [5400, 4590]];
/* línea corrida d metros a su derecha */
const der = (P, d) => P.map((p, k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] + (b[1] - a[1]) / l * d, p[1] - (b[0] - a[0]) / l * d]; });
const YS = 4596;                                                 /* hasta aquí se modela, 2 m al sur del recorte del estanque */
const enY = (P, y) => { for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k]; if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) return [a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]), y]; } return [P[0][0], y]; };
const BO = der(CRA24, 5), BN = der(DIAG, 5.6), BNE = der(C25, 5.2), BE = der(T24, 5.2);
/* el parque (antihorario desde el suroccidente): sur, transversal 24A, calle 25, diagonal 25 y carrera 24 */
const PQ = cc([enY(BO, YS), enY(BE, YS), BE[1], [5466.5, 4848.5], BNE[1], [5362, 4918.4]].concat(BN.slice(1, -1).reverse(), [[5151.5, 4906], [5150, 4893]], BO.slice(2, 6).reverse(), [BO[1]]));
/* el núcleo de la explanada: el parque, con la diagonal 25 entera y, al oriente, 7 m menos (los caminos de tierra se retocan a medias) */
const BN2 = der(DIAG, -6.5), BE2 = der(T24, 12);
const NU = cc([enY(BO, YS), enY(BE2, YS), BE2[1], [5452, 4843], [5404, 4882], [5388, 4918], [5368, 4931]].concat(BN2.slice(2, -1).reverse(), [[5166, 4938], [5151.5, 4906], [5150, 4893]], BO.slice(2, 6).reverse(), [BO[1]]));
const BBQ = bbox(PQ, 0), BBN = bbox(NU, 0), DB = 26;             /* DB: metros en que la explanada se funde con el relieve */

/* ───────── el agua ───────── */
const AG = D.agua.map(a => ({ id: a.id, zw: a.z + OFF, P: cc(a.P), islas: a.islas.map(cc), bb: bbox(a.P, 0), bbi: a.islas.map(i => bbox(i, 0)) }));
const LAGO = AG[0], SUR = AG[1], ZL = LAGO.zw, ZSU = SUR.zw, HONDO = 1.7;
const enCaja = (x, y, b, m) => x > b[0] - m && x < b[2] + m && y > b[1] - m && y < b[3] + m;
const islaEn = (a, x, y) => { for (let k = 0; k < a.islas.length; k++) if (enCaja(x, y, a.bbi[k], 0) && dentro(x, y, a.islas[k])) return a.islas[k]; return null; };
const aguaEn = (x, y) => { for (const a of AG) if (enCaja(x, y, a.bb, 0) && dentro(x, y, a.P) && !islaEn(a, x, y)) return a; return null; };
const dOrilla = (a, x, y) => { let d = dlinea(x, y, a.P, true); for (let k = 0; k < a.islas.length; k++) if (enCaja(x, y, a.bbi[k], d)) d = Math.min(d, dlinea(x, y, a.islas[k], true)); return d; };
const fondo = (a, x, y) => a.zw - (.3 + Math.min(HONDO - .3, dOrilla(a, x, y) * .3));

/* ───────── lo que va plano: placas, piscina y pista ───────── */
const dura = (id, k) => D.duras.find(d => d.id === id && d.k === (k || 0));
const PIS = D.pista, PC1 = PIS.c[0], PC2 = PIS.c[1], PR = PIS.r, PW = PIS.ancho, ZPI = 1442.1 + OFF;   /* la pista: el muro que la ciñe corona a 1 442,0–1 442,5 */
const estadio = (r, n) => { const a0 = Math.atan2(PC1[1] - PC2[1], PC1[0] - PC2[0]), o = []; for (const [c, a1] of [[PC1, a0 - Math.PI / 2], [PC2, a0 + Math.PI / 2]]) for (let k = 0; k <= n; k++) { const a = a1 + Math.PI * k / n; o.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]); } return o; };
const PISTA_E = estadio(PR, 16), PISTA_I = estadio(PR - PW, 14);
const PLANOS = [15891, 15888, 15889, 15890, 15887, 15886].map(id => { const d = dura(id); return { P: cc(d.P), z: d.z + OFF }; })
  .concat([{ P: cc(dura(15955, 0).P), z: 1437.6 + OFF }, { P: PISTA_E, z: ZPI }]).map(p => Object.assign(p, { bb: bbox(p.P, 0) }));
const TENIS = [dura(15887), dura(15886)], ARENA = dura(15891), MULTI = [dura(15888), dura(15889), dura(15890)], PLAYA = dura(15955, 0);

/* ───────── el suelo ─────────
   tierra: la malla del IGAC, con las placas a nivel, las orillas un palmo sobre el agua y las islas en lomo; suelo: además, el fondo */
function tierra(x, y) {
  let z = mdt(x, y);
  for (const p of PLANOS) if (enCaja(x, y, p.bb, 3)) { if (dentro(x, y, p.P)) return p.z; const d = dlinea(x, y, p.P, true); if (d < 3) z = lerp(p.z, z, smooth(0, 3, d)); }
  for (const a of AG) if (enCaja(x, y, a.bb, 9)) { const d = dOrilla(a, x, y); if (islaEn(a, x, y)) return a.zw + .22 + Math.min(.75, d * .22); if (d < 9) z = Math.max(z, a.zw + .2 + .05 * Math.min(d, 6)); }
  return z;
}
const suelo = (x, y) => { const a = aguaEn(x, y); return a ? fondo(a, x, y) : tierra(x, y); };
const peso = (x, y) => { if (!enCaja(x, y, BBN, DB)) return 0; if (dentro(x, y, NU)) return 1; return 1 - smooth(0, DB, dlinea(x, y, NU, true)); };
export function padLagoPradera() {
  if (!W.H) return;
  const top = (x, y, z) => { const w = peso(x, y); return w <= 0 ? z : z + (suelo(x, y) - z) * w; };
  /* lo que se dibuja debajo: dentro del parque el suelo lo pone este módulo, y el relieve se hunde (más cerca del agua, para que no asome) */
  const cut = (x, y, z) => { const t = top(x, y, z); if (!enCaja(x, y, BBQ, 0) || !dentro(x, y, PQ)) return t; const b = dlinea(x, y, PQ, true); let h = .7; for (const a of AG) if (enCaja(x, y, a.bb, 14)) h = Math.max(h, aguaEn(x, y) ? 2.2 : lerp(2.2, .7, smooth(0, 14, dOrilla(a, x, y)))); return t - h * smooth(0, 3, b); };
  const pad = { x0: BBN[0] - DB - 6, y0: BBN[1] - DB - 6, x1: BBN[2] + DB + 6, y1: BBN[3] + DB + 6, calles: true, top, cut };
  (W.pads = W.pads || []).push(pad); LPRA.pad = pad; LPRA.listo = true;
}

/* ───────── construcciones: qué es cada una (foto aérea) ─────────
   r: cubierta (teja de barro, lámina gris o blanca, losa) · c: color del muro · q: quiosco abierto sobre postes · n: nombre */
const TEJA = { r: 'teja' }, QUI = { r: 'teja', q: 1 };
const CASAS = { 39436: { r: 'teja', c: [.93, .9, .8], n: 'salón' }, 39569: { r: 'teja', q: 1 }, 39422: { r: 'teja', c: [.9, .88, .8] }, 39554: { r: 'gris', q: 1 }, 39553: QUI, 39550: { r: 'teja', q: 1 }, 39551: { r: 'losa', c: [.62, .7, .6], n: 'cai' },
  39432: TEJA, 39429: QUI, 39427: QUI, 39423: QUI, 39418: QUI, 39416: QUI, 39414: QUI, 39419: QUI, 39415: QUI, 39417: QUI, 39560: QUI, 39555: QUI, 39435: { r: 'gris', c: [.85, .87, .85] }, 39431: { r: 'gris', c: [.88, .9, .92] },
  39425: { r: 'fib', c: [.9, .86, .74] }, 39426: { r: 'fib', q: 1 }, 39424: { r: 'roja', c: [.92, .9, .84] }, 39556: { r: 'roja', q: 1 }, 39558: { r: 'met', q: 1 }, 39559: { r: 'verde', q: 1 }, 39562: { r: 'roja', q: 1 }, 39561: { r: 'gris', q: 1 },
  39421: { r: 'met', c: [.92, .92, .9] }, 39420: { r: 'met', c: [.92, .92, .9] }, 39549: { r: 'roja', q: 1 }, 39413: { r: 'losa', c: [.8, .82, .8] }, 39412: { r: 'fib', c: [.86, .8, .7] }, 39433: { r: 'fib', c: [.88, .84, .74] }, 39434: { r: 'verde', q: 1 }, 39563: { r: 'fib', c: [.8, .76, .7] }, 39564: QUI, 39565: { r: 'fib', q: 1 } };
const PUENTE = 39557, GALERIA = 39566;                           /* el puente cubierto y el paso cubierto del estanque de los lotos */
const casa = id => D.casas.find(c => c.id === id);
const MIAS = D.casas.filter(c => { const q = centro(c.P); return dentro(q[0], q[1], PQ) && c.id !== PUENTE && c.id !== GALERIA; });
const SOLIDOS = MIAS.map(c => ({ P: corrido(cc(c.P), 1.2), bb: bbox(c.P, 1.2) }));

/* ───────── senderos ───────── */
const TRANSITO = [5303, 4634, 5400, 4712];                       /* el parque didáctico de tránsito: sus sendas son callecitas de asfalto */
const SENDAS = D.sendas.filter(s => { const m = s.P[s.P.length >> 1]; return dentro(m[0], m[1], PQ); }).map(s => { const m = s.P[s.P.length >> 1], tr = s.w > 2.2 && enCaja(m[0], m[1], TRANSITO, 0);
  const P = s.P.slice(), n = P.length, ext = (a, b) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return [a[0] + (a[0] - b[0]) / l * 1.1, a[1] + (a[1] - b[1]) / l * 1.1]; };
  P[0] = ext(P[0], P[1]); P[n - 1] = ext(P[n - 1], P[n - 2]); return { P, hw: Math.max(tr ? 2.6 : 1.7, s.w) / 2, k: tr ? 'calle' : s.t === 5 ? 'tierra' : 'senda' }; });
const dSenda = (x, y) => { let d = 1e9; for (const s of SENDAS) d = Math.min(d, dlinea(x, y, s.P, false) - s.hw); return d; };
/* ¿cabe algo en (x, y)? en tierra del parque, fuera de placas, construcciones y senderos */
const libre = (x, y, m) => { m = m || 0; if (!dentro(x, y, PQ) || dlinea(x, y, PQ, true) < m || aguaEn(x, y)) return false;
  for (const p of PLANOS) if (enCaja(x, y, p.bb, m + .5) && (dentro(x, y, p.P) || dlinea(x, y, p.P, true) < m + .5)) return false;
  for (const s of SOLIDOS) if (enCaja(x, y, s.bb, m) && (dentro(x, y, s.P) || dlinea(x, y, s.P, true) < m)) return false;
  return dSenda(x, y) > m; };

/* ───────── antes de levantar la ciudad: fuera lo genérico; los árboles ───────── */
const GUADUAL = [[5196, 4902, 30], [5232, 4912, 16], [5350, 4606, 22], [5300, 4632, 14]];   /* centro y radio de los guaduales (foto aérea) */
export function prepLagoPradera() {
  if (!LPRA.listo || !W.cellPT || !W.bHide) return;
  for (let b = 0; b < W.nb; b++) if (!W.bHide[b] && enCaja(W.bCx[b], W.bCy[b], BBQ, 0) && dentro(W.bCx[b], W.bCy[b], PQ)) { W.bHide[b] = 1; LPRA.ocultos++; }
  { const m = new Mascara(BBQ[0] - 4, BBQ[1] - 4, BBQ[2] + 4, BBQ[3] + 4, 2); m.poli(PQ, .5); m.aplica(); LPRA.mascara = m; }
  { const prev = W.sinZona; W.sinZona = (x, y) => (prev && prev(x, y)) || (enCaja(x, y, BBQ, 0) && dentro(x, y, PQ)); }
  if (MAPA.labels) { const L = MAPA.labels, l = L.find(e => /Lago.*Pradera/i.test(e[0])); if (l) { l[0] = 'Lago de La Pradera'; l[1] = 5235; l[2] = 4830; } else L.push(['Lago de La Pradera', 5235, 4830, 2]); }
  const R = rnd(2409), T = [], lejos = (x, y, r) => T.every(t => Math.hypot(t[0] - x, t[1] - y) > r + t[2]);
  const pon = (x, y, h, esp, r, o) => { arbol(x, y, h, esp, Object.assign({ z: tierra(x, y) - .1 }, o || {})); T.push([x, y, r]); if (esp === 'guadua') LPRA.guaduas++; else LPRA.arboles++; };
  const enGuadual = (x, y) => GUADUAL.some(g => Math.hypot(x - g[0], y - g[1]) < g[2]);
  /* 1. las copas de la foto aérea: la especie, por el tamaño de la copa y el sitio */
  for (const [x, y, r] of D.arboles) { if (!libre(x, y, .6)) continue; const u = R(), v = R(), isla = AG.some(a => islaEn(a, x, y));
    if (enGuadual(x, y) && u < .7) { pon(x, y, 11 + v * 6, 'guadua', 2.2); continue; }
    if (r >= 6) pon(x, y, 15 + v * 5, u < .45 ? 'saman' : u < .75 ? 'ceiba' : 'ficus', 4.5, { ancho: r * 2.3 });
    else if (r >= 4) pon(x, y, 10 + v * 4, u < .4 ? 'mango' : u < .62 ? 'ficus' : u < .8 ? 'saman' : u < .9 ? 'guayacan' : 'rosado', 3.2, { ancho: r * 2.4 });
    else if (r === 3) pon(x, y, 7.5 + v * 3.5, u < .3 ? 'mango' : u < .5 ? 'almendro' : u < .68 ? 'ficus' : u < .8 ? 'guayacan' : u < .9 ? 'yarumo' : 'plumosa', 2.4, { ancho: 7.5 });
    else pon(x, y, isla ? 5 + v * 2 : 5.5 + v * 3, u < .34 ? 'almendro' : u < .56 ? 'mango' : u < .7 ? 'guayacan' : u < .8 ? 'rosado' : u < .9 ? 'real' : 'plumosa', 1.8, { ancho: 5.5 }); }
  /* 2. los guaduales: el que tapa el estanque de los lotos y los del estanque del sur */
  for (const g of GUADUAL) { const n = Math.round(g[2] * g[2] * .11); for (let q = 0, k = 0; q < n * 8 && k < n; q++) { const a = R() * 6.2832, d = Math.sqrt(R()) * g[2], x = g[0] + Math.cos(a) * d, y = g[1] + Math.sin(a) * d; if (!libre(x, y, 1.2) || !lejos(x, y, 2.2)) continue; k++;
    if (R() < .72) pon(x, y, 10 + R() * 7, 'guadua', 2.2); else pon(x, y, 8 + R() * 6, R() < .5 ? 'yarumo' : 'mango', 3, { ancho: 8 }); } }
  /* 3. matas de orilla y platanillos al pie del agua */
  for (const a of AG) { const P = a.P, n = P.length; for (let k = 0; k < n; k++) { if (R() > .16) continue; const p = P[k], q = P[(k + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, x = p[0] + (q[1] - p[1]) / l * 1.3, y = p[1] - (q[0] - p[0]) / l * 1.3; if (!libre(x, y, .5) || !lejos(x, y, .8)) continue; arbol(x, y, R() < .3 ? 2.6 + R() : 1 + R() * .6, R() < .3 ? 'platano' : R() < .6 ? 'arbusto' : 'mata', { z: tierra(x, y) - .05 }); T.push([x, y, .8]); } }
  LPRA.ready = true;
}

/* ───────── texturas ───────── */
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const mota = (R, c, w, h, n, cols, a) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect(R() * w, R() * h, 1 + R() * (a || 3), 1 + R() * (a || 3)); } };
function texturas() {
  const R = rnd(5117);
  return {
    /* prado de parque: verde con calvas, tintado por vértice */
    pasto: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#6f9a52'; c.fillRect(0, 0, w, h); for (let k = 0; k < 70; k++) { c.fillStyle = R() < .6 ? 'rgba(40,85,30,.13)' : 'rgba(170,165,90,.1)'; c.beginPath(); c.ellipse(R() * w, R() * h, 6 + R() * 30, 5 + R() * 20, R() * 3, 0, 6.3); c.fill(); } mota(R, c, w, h, 8000, ['rgba(30,70,25,.22)', 'rgba(165,195,100,.16)'], 2); })),
    /* fondo y orilla: barro */
    barro: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#6a5c44'; c.fillRect(0, 0, w, h); mota(R, c, w, h, 2500, ['rgba(40,34,24,.2)', 'rgba(150,135,100,.14)', 'rgba(60,80,40,.14)'], 4); })),
    /* sendero de concreto lavado, con juntas cada 2 m */
    senda: rep(tex(128, 256, (c, w, h) => { c.fillStyle = '#a9a495'; c.fillRect(0, 0, w, h); mota(R, c, w, h, 3500, ['rgba(60,58,50,.12)', 'rgba(240,238,225,.1)', 'rgba(90,110,70,.06)'], 4); c.fillStyle = 'rgba(40,38,34,.3)'; c.fillRect(0, 0, w, 2); c.fillRect(0, h / 2, w, 2); c.fillStyle = 'rgba(60,80,45,.18)'; c.fillRect(0, 0, 6, h); c.fillRect(w - 6, 0, 6, h); })),
    tierra: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#a08c68'; c.fillRect(0, 0, w, h); mota(R, c, w, h, 3000, ['rgba(70,58,40,.18)', 'rgba(215,200,165,.14)'], 4); c.fillStyle = 'rgba(80,100,55,.22)'; c.fillRect(0, 0, 9, h); c.fillRect(w - 9, 0, 9, h); })),
    /* callecita del parque de tránsito: asfalto con sardinel pintado y línea de eje a trazos (una vuelta, 4 m) */
    calle: rep(tex(128, 256, (c, w, h) => { c.fillStyle = '#55565a'; c.fillRect(0, 0, w, h); mota(R, c, w, h, 3000, ['rgba(20,20,22,.2)', 'rgba(150,150,150,.1)'], 3); c.fillStyle = '#d9d6cb'; c.fillRect(0, 0, 5, h); c.fillRect(w - 5, 0, 5, h); c.fillStyle = '#e8c93a'; c.fillRect(w / 2 - 2, 0, 4, h * .55); })),
    /* arena de la cancha de fútbol, con el trillo de las áreas */
    arena: tex(512, 384, (c, w, h) => { c.fillStyle = '#b9a67c'; c.fillRect(0, 0, w, h); for (let k = 0; k < 60; k++) { c.fillStyle = R() < .5 ? 'rgba(150,130,95,.12)' : 'rgba(215,200,160,.12)'; c.beginPath(); c.ellipse(R() * w, R() * h, 20 + R() * 70, 14 + R() * 40, R() * 3, 0, 6.3); c.fill(); } mota(R, c, w, h, 9000, ['rgba(110,95,65,.14)', 'rgba(235,222,185,.14)'], 3);
      c.strokeStyle = 'rgba(240,236,220,.35)'; c.lineWidth = 3; c.strokeRect(16, 14, w - 32, h - 28); c.beginPath(); c.moveTo(w / 2, 14); c.lineTo(w / 2, h - 14); c.stroke(); c.beginPath(); c.arc(w / 2, h / 2, 44, 0, 6.3); c.stroke(); for (const s of [0, 1]) c.strokeRect(s ? w - 16 - 80 : 16, h / 2 - 100, 80, 200); }),
    /* tenis de piso duro: verde oscuro con el campo gris azulado y líneas blancas (cancha de 23,77 × 10,97 en una placa de 40 × 18) */
    tenis: tex(512, 256, (c, w, h) => { c.fillStyle = '#3c4a44'; c.fillRect(0, 0, w, h); mota(R, c, w, h, 4000, ['rgba(20,25,22,.14)', 'rgba(150,160,150,.08)'], 4); const k = w / 40, X = u => w / 2 + u * k, Y = v => h / 2 + v * k; c.fillStyle = '#48565a'; c.fillRect(X(-11.885), Y(-5.485), 23.77 * k, 10.97 * k);
      c.strokeStyle = 'rgba(245,245,240,.92)'; c.lineWidth = 2; c.strokeRect(X(-11.885), Y(-5.485), 23.77 * k, 10.97 * k); c.strokeRect(X(-11.885), Y(-4.115), 23.77 * k, 8.23 * k); c.strokeRect(X(-6.4), Y(-4.115), 12.8 * k, 8.23 * k); c.beginPath(); c.moveTo(X(-6.4), Y(0)); c.lineTo(X(6.4), Y(0)); c.stroke(); }),
    /* tartán rojo con cinco calles (u: a lo ancho) */
    tartan: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#a5473a'; c.fillRect(0, 0, w, h); mota(R, c, w, h, 3000, ['rgba(70,25,20,.16)', 'rgba(215,140,120,.12)'], 3); c.fillStyle = 'rgba(240,236,228,.85)'; for (let k = 0; k <= 5; k++) c.fillRect(4 + k * (w - 10) / 5, 0, 2, h); })),
    /* baldosín de piscina con carriles (una vuelta: un carril de 2,5 m) */
    piscina: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#6fc4dc'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1; for (let k = 0; k < w; k += 16) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k, h); c.moveTo(0, k); c.lineTo(w, k); c.stroke(); } c.fillStyle = '#1f4f8a'; c.fillRect(w / 2 - 5, 0, 10, h); })),
    playa: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#c9c4b4'; c.fillRect(0, 0, w, h); mota(R, c, w, h, 1500, ['rgba(60,58,50,.1)', 'rgba(250,248,240,.1)'], 4); c.fillStyle = 'rgba(60,58,50,.3)'; c.fillRect(0, 0, w, 2); c.fillRect(0, 0, 2, h); })),
    /* malla eslabonada con tubo arriba (una vuelta, 2,5 m) y reja de barrotes sobre zócalo */
    malla: rep(tex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(70,95,80,.75)'; c.lineWidth = 1; for (let k = -h; k < w + h; k += 9) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + h, h); c.moveTo(k + h, 0); c.lineTo(k, h); c.stroke(); } c.fillStyle = '#5d7a68'; c.fillRect(0, 0, w, 5); c.fillRect(0, h - 4, w, 4); c.fillRect(0, 0, 5, h); })),
    reja: rep(tex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#2f5a3c'; for (let k = 4; k < w; k += 13) c.fillRect(k, 0, 3, h * .8); c.fillRect(0, 4, w, 4); c.fillRect(0, h * .66, w, 4); c.fillStyle = '#b9b5a6'; c.fillRect(0, h * .8, w, h * .2); c.fillStyle = '#8f8b7e'; c.fillRect(0, h * .8, w, 3); c.fillStyle = '#3b6b48'; c.fillRect(0, 0, 7, h * .8); })),
    /* muro pañetado, pintado (tinte por vértice) con zócalo */
    muro: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); mota(R, c, w, h, 1600, ['rgba(0,0,0,.035)', 'rgba(90,70,40,.03)'], 5); c.fillStyle = 'rgba(70,60,50,.16)'; c.fillRect(0, h - 22, w, 22); })),
    tabla: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#8a6b47'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(40,26,12,.4)'; c.fillRect(x, 0, 2, h); c.fillStyle = R() < .5 ? 'rgba(255,225,180,.09)' : 'rgba(0,0,0,.08)'; c.fillRect(x + 2, 0, 14, h); } })),
    loto: tex(64, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#4f8a3c'; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 2, .25, 6.03); c.lineTo(w / 2, h / 2); c.fill(); c.strokeStyle = '#7fae55'; c.lineWidth = 3; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 3, .25, 6.03); c.stroke(); c.strokeStyle = 'rgba(30,70,25,.5)'; c.lineWidth = 1; for (let a = .6; a < 6; a += .7) { c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2 + Math.cos(a) * w * .44, h / 2 + Math.sin(a) * w * .44); c.stroke(); } })
  };
}
function calcas() {
  const A = new Lienzo(1024, 512), BL = '#f4f3ec';
  A.add('vent', 1.3, 1.2, 90, d => { d.r(0, 0, 1.3, 1.2, '#5a4632'); d.grad(.08, .08, 1.14, 1.04, '#25323a', '#5d7079'); d.luz(.08, .08, 1.14, 1.04, '#f0dcae'); d.rr(.62, .08, .06, 1.04, '#5a4632'); d.rr(.08, .58, 1.14, .05, '#5a4632'); });
  A.add('puerta', 1.1, 2.1, 90, d => { d.r(0, 0, 1.1, 2.1, '#4b3a2a'); d.r(.07, 0, .96, 2.03, '#7a5a3a'); d.r(.16, 1.1, .78, .8, '#6a4c30'); d.r(.16, .15, .78, .8, '#6a4c30'); d.r(.92, 1, .06, .12, '#d8c890'); });
  A.add('letrero', 7.2, 1.1, 110, d => { d.rr(0, 0, 7.2, 1.1, '#1f6b3c'); d.r(.05, .05, 7.1, 1, '#237a45'); d.texto('LAGO DE LA PRADERA', 3.6, .52, .5, BL, '800', PALO); d.texto('PARQUE RECREACIONAL · DOSQUEBRADAS', 3.6, .14, .21, '#f0d86a', '700', PALO); d.luz(0, 0, 7.2, 1.1, '#1b4a2c'); });
  A.add('cai', 2.6, .6, 110, d => { d.rr(0, 0, 2.6, .6, '#14462c'); d.texto('CAI LA PRADERA', 1.3, .19, .3, BL, '800', PALO); d.luz(0, 0, 2.6, .6, '#203d2c'); });
  A.add('taquilla', 1.6, .4, 110, d => { d.rr(0, 0, 1.6, .4, '#f0ead6'); d.texto('TAQUILLA', .8, .1, .24, '#8a2f24', '800', PALO); });
  A.add('pare', .7, .7, 100, d => { d.c.fillStyle = '#c0282a'; d.c.beginPath(); for (let k = 0; k < 8; k++) { const a = (k + .5) * Math.PI / 4; d.c.lineTo(d.X(.35 + Math.cos(a) * .34), d.Y(.35 + Math.sin(a) * .34)); } d.c.fill(); d.texto('PARE', .35, .26, .2, BL, '800', PALO); });
  A.add('ceda', .7, .7, 100, d => { d.c.fillStyle = '#c0282a'; d.c.beginPath(); d.c.moveTo(d.X(.03), d.Y(.66)); d.c.lineTo(d.X(.67), d.Y(.66)); d.c.lineTo(d.X(.35), d.Y(.05)); d.c.fill(); d.c.fillStyle = BL; d.c.beginPath(); d.c.moveTo(d.X(.17), d.Y(.58)); d.c.lineTo(d.X(.53), d.Y(.58)); d.c.lineTo(d.X(.35), d.Y(.24)); d.c.fill(); });
  A.add('vel', .7, .7, 100, d => { d.c.fillStyle = '#c0282a'; d.c.beginPath(); d.c.arc(d.X(.35), d.Y(.35), .34 * d.sx, 0, 6.3); d.c.fill(); d.c.fillStyle = BL; d.c.beginPath(); d.c.arc(d.X(.35), d.Y(.35), .26 * d.sx, 0, 6.3); d.c.fill(); d.texto('10', .35, .23, .3, '#151515', '800', PALO); });
  A.add('cebra', 3, 2.4, 60, d => { for (let k = 0; k < 6; k++) d.rr(.1 + k * .5, 0, .3, 2.4, '#e6e3d8'); });
  return A;
}

/* ───────── el prado ─────────
   Una rejilla de 4 m en todo lo que queda a más de 2,5 m de las orillas y del borde, y entre ella y la orilla exacta, una franja
   triangulada (tender el polígono entero, con sus orillas de 330 puntos, daba cientos de miles de triángulos en aguja) */
function prado(B) {
  const c = 4, h = c / 2, x0 = Math.floor(BBQ[0] / c) * c, y0 = Math.floor(BBQ[1] / c) * c, nx = Math.ceil((BBQ[2] - x0) / c), ny = Math.ceil((BBQ[3] - y0) / c), mx = nx * 2 + 1, my = ny * 2 + 1, ok = new Uint8Array(mx * my), Gc = new Uint8Array(nx * ny);
  const firme = (x, y) => { if (!dentro(x, y, PQ) || dlinea(x, y, PQ, true) < 2.5) return 0; for (const a of AG) if (enCaja(x, y, a.bb, 2.5) && (dentro(x, y, a.P) || dlinea(x, y, a.P, true) < 2.5)) return 0; return 1; };
  for (let j = 0; j < my; j++) for (let i = 0; i < mx; i++) ok[j * mx + i] = firme(x0 + i * h, y0 + j * h);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let s = 1; for (let b = 0; b <= 2 && s; b++) for (let a = 0; a <= 2; a++) if (!ok[(j * 2 + b) * mx + i * 2 + a]) { s = 0; break; } Gc[j * nx + i] = s; }
  /* fuera los contactos solo en diagonal: cada vértice del contorno, con una única salida */
  for (let cambio = true; cambio;) { cambio = false; for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) { const a = Gc[(j - 1) * nx + i - 1], b = Gc[(j - 1) * nx + i], d = Gc[j * nx + i - 1], e = Gc[j * nx + i]; if (a && e && !b && !d) { Gc[j * nx + i] = 0; cambio = true; } else if (b && d && !a && !e) { Gc[j * nx + i - 1] = 0; cambio = true; } } }
  const en = (i, j) => i >= 0 && j >= 0 && i < nx && j < ny && Gc[j * nx + i] === 1, Z = new Map(), V = (i, j) => { const k = j * (nx + 1) + i; let z = Z.get(k); if (z === undefined) { z = tierra(x0 + i * c, y0 + j * c) + .02; Z.set(k, z); } return [x0 + i * c, y0 + j * c, z]; }, uv = (x, y) => [x / 7, y / 7];
  const sal = new Map(), arista = (i0, j0, i1, j1) => sal.set(j0 * (nx + 1) + i0, j1 * (nx + 1) + i1);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { if (!en(i, j)) continue; const a = V(i, j), b = V(i + 1, j), d = V(i + 1, j + 1), e = V(i, j + 1);
    B.quad(a, b, d, e, [a[0] / 7, a[1] / 7, b[0] / 7, b[1] / 7, d[0] / 7, d[1] / 7, e[0] / 7, e[1] / 7]);
    if (!en(i, j - 1)) arista(i, j, i + 1, j); if (!en(i + 1, j)) arista(i + 1, j, i + 1, j + 1); if (!en(i, j + 1)) arista(i + 1, j + 1, i, j + 1); if (!en(i - 1, j)) arista(i, j + 1, i, j); }
  const lazos = []; while (sal.size) { const k0 = sal.keys().next().value, L = []; let k = k0; do { L.push([x0 + (k % (nx + 1)) * c, y0 + ((k / (nx + 1)) | 0) * c]); const n = sal.get(k); sal.delete(k); k = n; } while (k !== k0 && k !== undefined); lazos.push(L); }
  const ext = lazos.filter(L => areaP(L) > 0), hue = lazos.filter(L => areaP(L) < 0), lagos = AG.map(a => a.P), densa = P => { const o = []; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / c)); for (let i = 0; i < n; i++) o.push([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]); } return o; };
  drape(B, densa(PQ), ext.concat(lagos.filter(P => !hue.some(H => dentro(P[0][0], P[0][1], H)))), .02, uv, 7, tierra);
  for (const H of hue) drape(B, H.slice().reverse(), lagos.filter(P => dentro(P[0][0], P[0][1], H)), .02, uv, 7, tierra);
  LPRA.prado = { celdas: Gc.reduce((s, v) => s + v, 0), lazos: lazos.length };
}

/* ───────── la obra ───────── */
export function buildLagoPradera() {
  if (!LPRA.ready) return;
  const O = new Obra('lago-pradera'), Om = new Obra('muebles-lago-pradera'), K = kit(O), T = texturas(), A = calcas(), mA = A.mat(1.2), DS = THREE.DoubleSide, R = rnd(771), LUCES = [];
  const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .9, metalness: 0 }, o || {})), sue = (map, f, o) => std(Object.assign({ map, roughness: .95, polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: f * 2 }, o || {}));
  const mPasto = std({ map: T.pasto, vertexColors: true, roughness: .97 }), mBarro = std({ map: T.barro, side: DS }), mSenda = sue(T.senda, -1), mTierra = sue(T.tierra, -1), mCalle = sue(T.calle, -1), mPlaya = sue(T.playa, -1.5);
  const mLago = std({ color: 0x33503c, roughness: .07, metalness: .25, transparent: true, opacity: .9, envMapIntensity: 1.3 }), mSur = std({ color: 0x6a6a45, roughness: .09, metalness: .15, transparent: true, opacity: .93, envMapIntensity: 1.1 });
  aguaViva(mLago, 1, .05); aguaViva(mSur, 1, .03);   /* ondas y destellos del Sol (gfx/post.js) */
  const mPisc = aguaViva(std({ color: 0x8fd8ea, roughness: .05, metalness: .1, transparent: true, opacity: .55 }), .35, .04), mBald = std({ map: T.piscina, roughness: .4, side: DS });
  const mMalla = std({ map: T.malla, transparent: true, alphaTest: .3, side: DS, roughness: .6, metalness: .3 }), mReja = std({ map: T.reja, transparent: true, alphaTest: .4, side: DS, roughness: .7 });
  const mMuro = std({ map: T.muro, vertexColors: true, side: DS }), mTabla = std({ map: T.tabla, side: DS, roughness: .85 }), mLoto = std({ map: T.loto, alphaTest: .5, side: DS, roughness: .7 });
  const liso = (c, o) => std(Object.assign({ color: c, roughness: .7 }, o || {})), mBlanco = liso(0xf1f0ea), mRojo = liso(0xb9342b), mAzul = liso(0x2f66ad), mAmar = liso(0xe3bd2c), mVerde = liso(0x3c8a4c), mLima = liso(0x9fd13c, { metalness: .2, roughness: .45 }), mNegro = liso(0x232527), mPico = liso(0xe08a2a), mPardo = liso(0x6a5a44), mCuello = liso(0x2f5a3a), mRejaP = liso(0x2f5a3c), mMadera = O.M.madera, mPoste = O.M.poste, mHorm = O.M.hormigon;
  const p3 = (p, z) => [p[0], p[1], z], zt = p => tierra(p[0], p[1]), mix = K.mix, dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const plana = (mat, P, H, z, uvf, ord) => drape(O.buf(mat, false, ord === undefined ? 2 : ord), P, H || [], 0, uvf || ((x, y) => [x / 4, y / 4]), 1e5, () => z);

  /* 1. el suelo: prado tendido sobre la malla, con el agua en hueco; el tinte, más oscuro y terroso bajo las arboledas */
  { const B = O.buf(mPasto, false, 1), i0 = B.p.length / 3; prado(B);
    for (const a of AG) for (const I of a.islas) drape(B, I, [], .02, (x, y) => [x / 7, y / 7], 3, tierra);
    const C = D.arboles, celda = new Map(); for (const t of C) { const k = ((t[0] / 12) | 0) * 4096 + ((t[1] / 12) | 0); celda.set(k, (celda.get(k) || 0) + t[2]); }
    for (let i = i0; i < B.p.length / 3; i++) { const x = B.p[i * 3], y = -B.p[i * 3 + 2]; let s = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) s += celda.get((((x / 12) | 0) + a) * 4096 + ((y / 12) | 0) + b) || 0;
      const som = clamp(s / 45, 0, 1), n = .9 + .16 * Math.sin(x * .13 + y * .07) * Math.cos(x * .05 - y * .11), d = dSenda(x, y) < .5 ? .9 : 1; B.c[i * 3] = lerp(1, .62, som) * n * d; B.c[i * 3 + 1] = lerp(1, .74, som) * n * d; B.c[i * 3 + 2] = lerp(1, .6, som) * n * d; } }
  /* 2. fondo, barranca de la orilla y lámina de agua */
  for (const a of AG) { const zf = a.zw - 1.25; plana(mBarro, a.P, a.islas, zf, (x, y) => [x / 5, y / 5], 1);
    const Bb = O.buf(mBarro, false, 1); for (const Q of [a.P].concat(a.islas)) for (let k = 0; k < Q.length; k++) { const p = Q[k], q = Q[(k + 1) % Q.length], s = dist(p, q); Bb.quad(p3(p, zf), p3(q, zf), p3(q, zt(q) + .02), p3(p, zt(p) + .02), [0, 0, s / 3, 0, s / 3, .5, 0, .5]); }
    plana(a === LAGO ? mLago : mSur, a.P, a.islas, a.zw, (x, y) => [x / 9, y / 9], 3); }

  /* 3. senderos (ejes deducidos de los bordes del IGAC): concreto, tierra y las callecitas del parque de tránsito */
  for (const s of SENDAS) { O.cinta(s.P, s.hw, s.k === 'calle' ? .07 : .06, s.k === 'calle' ? mCalle : s.k === 'tierra' ? mTierra : mSenda, 4, tierra); LPRA.sendas++; }

  /* 4. las placas: arena, múltiples, tenis y playa de la piscina */
  const tapete = (d, mat, dz) => { const P = cc(d.P), cj = caja(P); plana(mat, P, null, d.z + OFF + (dz || .05), (x, y) => { const q = cj.uv(x, y); return [q[0] / cj.L + .5, q[1] / cj.W + .5]; }); return cj; };
  const mTex = t => { t.anisotropy = 8; return sue(t, -2); }, mArena = mTex(T.arena), mTenis = mTex(T.tenis), mMulti = cancha('multi');
  /* arco de fútbol o de microfútbol: tubo blanco */
  const arco = (c, dir, w, h, f) => { const n = [-dir[1], dir[0]], a = [c[0] + n[0] * w / 2, c[1] + n[1] * w / 2], b = [c[0] - n[0] * w / 2, c[1] - n[1] * w / 2], z = zt(c), g = Om.parts, fa = [a[0] - dir[0] * f, a[1] - dir[1] * f], fb = [b[0] - dir[0] * f, b[1] - dir[1] * f];
    beam(g, p3(a, z), p3(a, z + h), .1, .1, mBlanco); beam(g, p3(b, z), p3(b, z + h), .1, .1, mBlanco); beam(g, p3(a, z + h), p3(b, z + h), .1, .1, mBlanco); beam(g, p3(a, z + h), p3(fa, z), .05, .05, mBlanco, false); beam(g, p3(b, z + h), p3(fb, z), .05, .05, mBlanco, false); beam(g, p3(fa, z + .05), p3(fb, z + .05), .05, .05, mBlanco, false); };
  const tablero = (c, dir) => { const z = zt(c), g = Om.parts, e = [c[0] + dir[0] * 1.2, c[1] + dir[1] * 1.2]; cyl(g, c, z, .09, .07, 3.1, mPoste, 8); beam(g, p3(c, z + 3.05), p3(e, z + 3.05), .08, .08, mPoste, false); box(g, e, z + 2.75, .05, 1.8, 1.05, dir, mBlanco); cyl(g, [e[0] + dir[0] * .28, e[1] + dir[1] * .28], z + 3.03, .23, .23, .03, mRojo, 10, false); };
  const cerca = (P, h, mat, t, cerr) => { const Q = cerr ? P.concat([P[0]]) : P; K.valla(O.buf(mat, false), Q, h, t || 2.5, zt); for (let k = 0; k < Q.length - 1; k++) { const n = Math.max(1, Math.round(dist(Q[k], Q[k + 1]) / 5)); for (let i = 0; i < n; i++) { const p = mix(Q[k], Q[k + 1], i / n); cyl(O.parts, p, zt(p), .04, .04, h, mPoste, 5, false); } } };
  { const cj = tapete(ARENA, mArena); for (const s of [-1, 1]) arco(cj.pt(s * (cj.L / 2 - 3), 0), [s * cj.ux, s * cj.uy], 7.32, 2.44, 1.8);
    /* el muro alto del occidente es la malla contra balones; al resto, malla de 3 m */
    cerca(corrido(cc(ARENA.P), 1.2), 3.2, mMalla, 2.5, true); }
  MULTI.forEach((d, k) => { const cj = tapete(d, mMulti); if (k === 0) for (const s of [-1, 1]) { const c = cj.pt(s * (cj.L / 2 - .6), 0), dir = [s * cj.ux, s * cj.uy]; arco(c, dir, 3, 2, 1); tablero(cj.pt(s * (cj.L / 2 + .2), 0), [-dir[0], -dir[1]]); } else for (const s of [-1, 1]) tablero(cj.pt(s * (cj.L / 2 + .2), 0), [-s * cj.ux, -s * cj.uy]); });
  for (const d of TENIS) { const cj = tapete(d, mTenis), a = cj.pt(0, -6.4), b = cj.pt(0, 6.4), z = d.z + OFF; cerca(cc(d.P), 3.6, mMalla, 2.5, true);
    cyl(Om.parts, a, z, .05, .05, 1.07, mPoste, 6); cyl(Om.parts, b, z, .05, .05, 1.07, mPoste, 6); O.buf(mMalla, false).quad(p3(a, z + .1), p3(b, z + .1), p3(b, z + 1), p3(a, z + 1), [0, 0, 5, 0, 5, .4, 0, .4]); beam(Om.parts, p3(a, z + 1), p3(b, z + 1), .05, .05, mBlanco, false); }
  /* la piscina: playa, vaso de baldosín con carriles y agua */
  { const zp = 1437.6 + OFF, vasos = D.piscinas.map(p => cc(p.P)), P = cc(PLAYA.P); plana(mPlaya, P, vasos, zp + .05, (x, y) => [x / 1.2, y / 1.2]);
    vasos.forEach((V, k) => { const cj = caja(V), h = k ? .5 : 1.5, Bv = O.buf(mBald, false); plana(mBald, V, null, zp - h, (x, y) => { const q = cj.uv(x, y); return [q[1] / 2.5 + .5, q[0] / 2.5]; }, 1);
      for (let i = 0; i < V.length; i++) { const a = V[i], b = V[(i + 1) % V.length], s = dist(a, b); Bv.quad(p3(a, zp - h), p3(b, zp - h), p3(b, zp + .05), p3(a, zp + .05), [.02, 0, .02, s / 2.5, .2, s / 2.5, .2, 0]); }
      plana(mPisc, V, null, zp - .1, null, 3); });
    cerca(corrido(P, -.3), 1.8, mMalla, 2.5, true); }

  /* 5. la pista atlética: tartán de cinco calles, prado, tarima y graderías */
  { const Bt = O.bs(sue(T.tartan, -2)), a0 = Math.atan2(PC1[1] - PC2[1], PC1[0] - PC2[0]), ring = []; let s = 0;
    for (const [c, a1] of [[PC1, a0 - Math.PI / 2], [PC2, a0 + Math.PI / 2]]) for (let k = 0; k <= 18; k++) { const a = a1 + Math.PI * k / 18; ring.push([c, a]); }
    for (let k = 0; k < ring.length; k++) { const [c, a] = ring[k], [c2, a2] = ring[(k + 1) % ring.length], e = r => [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r], f = r => [c2[0] + Math.cos(a2) * r, c2[1] + Math.sin(a2) * r], l = dist(e(PR - PW / 2), f(PR - PW / 2));
      Bt.quad(p3(e(PR), ZPI + .05), p3(f(PR), ZPI + .05), p3(f(PR - PW), ZPI + .05), p3(e(PR - PW), ZPI + .05), [0, s / 3, 0, (s + l) / 3, 1, (s + l) / 3, 1, s / 3]); s += l; }
    plana(std({ map: T.pasto, color: 0xb9d98f, roughness: .97, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -3 }), cc(PISTA_I), null, ZPI + .04, (x, y) => [x / 6, y / 6]);
    const u = [Math.cos(a0), Math.sin(a0)], tar = [lerp(PC2[0], PC1[0], .12), lerp(PC2[1], PC1[1], .12)]; box(O.parts, tar, ZPI, 12, 12, .35, u, mBlanco); arco([PC1[0] - u[0] * 2, PC1[1] - u[1] * 2], u, 5, 2.2, 1.4); arco([lerp(PC2[0], PC1[0], .34), lerp(PC2[1], PC1[1], .34)], [-u[0], -u[1]], 5, 2.2, 1.4); }

  /* 6. construcciones: muros pañetados con vanos y cubierta a cuatro aguas hasta la cumbrera del IGAC; los quioscos, sobre postes */
  const Bw = O.buf(mMuro), Bc = O.buf(mA, false);
  const vano = (a, b, z, k, w, h, dz) => { const c = mix(a, b, .5), l = dist(a, b), n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; K.rotulo(Bc, A, k, [c[0] + n[0] * .04, c[1] + n[1] * .04], n, w, h, z + dz); };
  for (const c of MIAS) { const sp = CASAS[c.id] || (c.t === 1 ? { r: 'fib', q: 1 } : { r: 'fib', c: [.88, .86, .8] }), P = cc(c.P), cj = caja(P), n = P.length; let zg = -1e9; for (const p of P) zg = Math.max(zg, zt(p)); zg = Math.min(zg, zt([cj.cx, cj.cy]) + .6);
    const zr = Math.max(c.z + OFF, zg + 2.7), plano = sp.r === 'losa' || zr - Math.max(c.z0 + OFF, zg + 2.3) < .45, ze = plano ? zr : clamp(c.z0 + OFF, zg + 2.3, zr - .5), mat = O.T[sp.r] || O.T.fib, tile = TILE[sp.r] || 3, vu = plano ? .25 : .55, Pt = corrido(P, vu), pend = (zr - ze) / Math.max(1.2, cj.W / 2);
    if (plano) O.tapa(Pt, null, zr, mat, tile, cj); else O.cuatroAguas(Pt, [], ze - vu * pend, mat, tile, cj, { pend, alto: zr - ze + vu * pend, malla: clamp(cj.W / 6, 1, 2.6) });
    if (plano) { const Bl = O.buf(mHorm); for (let k = 0; k < n; k++) Bl.quad(p3(Pt[k], zr - .22), p3(Pt[(k + 1) % n], zr - .22), p3(Pt[(k + 1) % n], zr), p3(Pt[k], zr)); }
    if (sp.q) { for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], m = Math.max(1, Math.round(dist(a, b) / 4)); for (let i = 0; i < m; i++) { const p = mix(a, b, i / m), q = [lerp(p[0], cj.cx, .04), lerp(p[1], cj.cy, .04)]; cyl(O.parts, q, zt(q) - .2, .09, .09, ze - zt(q) + .2, sp.r === 'teja' ? mMadera : mPoste, 6); } }
      O.tapa(P, null, zg + .1, O.S.con, 2, cj); if (cj.L * cj.W > 30 && sp.r === 'teja') box(Om.parts, [cj.cx, cj.cy], zg + .1, Math.min(3.2, cj.L - 2.4), Math.min(2.4, cj.W - 2.2), 1.05, [cj.ux, cj.uy], mBlanco); }
    else { const col = sp.c || [.9, .88, .82]; let lmax = 0, kmax = 0; for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], l = dist(a, b); if (l > lmax) { lmax = l; kmax = k; } Bw.quad(p3(a, zg - 1), p3(b, zg - 1), p3(b, ze), p3(a, ze), [0, (zg - 1) / 3, l / 3, (zg - 1) / 3, l / 3, ze / 3, 0, ze / 3], col); }
      for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], l = dist(a, b); if (l < 2.6) continue; const m = Math.max(1, Math.floor(l / 3.4)); for (let i = 0; i < m; i++) { const p = mix(a, b, (i + .12) / m), q = mix(a, b, (i + .88) / m); if (k === kmax && i === (m >> 1)) vano(p, q, zg, 'puerta', 1.1, 2.1, .1); else vano(p, q, zg, 'vent', 1.3, 1.2, 1); } }
      if (sp.n === 'cai') { const a = P[kmax], b = P[(kmax + 1) % n]; vano(a, b, zg, 'cai', 2.6, .6, ze - zg - .7); } }
    LPRA.casas++; }

  /* 7. el puente cubierto: tablero de madera sobre pilotes, barandas y cubierta de teja a dos aguas sobre pies derechos */
  { const c = casa(PUENTE), cj = caja(cc(c.P)), L2 = cj.L / 2 + 1.5, W2 = Math.max(1.5, cj.W / 2), zd = 1437.2 + OFF, zr = c.z + OFF, zeb = zr - .75, g = O.parts, q = (u, v, z) => p3(cj.pt(u, v), z), Bt = O.buf(mTabla), Bj = O.buf(O.T.teja);
    Bt.quad(q(-L2, -W2, zd), q(L2, -W2, zd), q(L2, W2, zd), q(-L2, W2, zd), [0, 0, L2 * 2 / 2, 0, L2 * 2 / 2, 1.5, 0, 1.5]); Bt.quad(q(-L2, W2, zd - .18), q(L2, W2, zd - .18), q(L2, -W2, zd - .18), q(-L2, -W2, zd - .18));
    for (const s of [-1, 1]) { beam(g, q(-L2, s * W2, zd - .12), q(L2, s * W2, zd - .12), .14, .24, mMadera); beam(g, q(-L2, s * W2, zd + 1), q(L2, s * W2, zd + 1), .09, .07, mMadera, false); beam(g, q(-L2, s * W2, zd + .5), q(L2, s * W2, zd + .5), .05, .05, mMadera, false); beam(g, q(-L2, s * W2, zeb), q(L2, s * W2, zeb), .12, .14, mMadera);
      Bj.quad(q(-L2 - .4, 0, zr), q(L2 + .4, 0, zr), q(L2 + .4, s * (W2 + .5), zeb - .1), q(-L2 - .4, s * (W2 + .5), zeb - .1), s > 0 ? [0, 0, L2 / 1.2, 0, L2 / 1.2, 1, 0, 1] : [L2 / 1.2, 0, 0, 0, 0, 1, L2 / 1.2, 1]); }
    const np = Math.round(L2 * 2 / 3.2); for (let k = 0; k <= np; k++) { const u = lerp(-L2 + .2, L2 - .2, k / np); for (const s of [-1, 1]) { const p = cj.pt(u, s * W2), zb = Math.min(suelo(p[0], p[1]), zd) - .4; cyl(g, p, zb, .11, .11, zd - zb, mHorm, 6); cyl(g, p, zd, .07, .07, zeb - zd, mMadera, 6); } beam(g, q(u, -W2, zeb), q(u, W2, zeb), .08, .1, mMadera, false); beam(g, q(u, 0, zeb), q(u, 0, zr - .05), .07, .07, mMadera, false); }
    beam(g, q(-L2, 0, zr - .06), q(L2, 0, zr - .06), .1, .12, mMadera, false); LUCES.push([cj.cx, cj.cy, zd, 7]); for (const u of [-L2 * .6, 0, L2 * .6]) box(g, cj.pt(u, 0), zeb - .12, .5, .16, .1, [cj.ux, cj.uy], O.M.luz, false);
    LPRA.puente = { c: [cj.cx, cj.cy], L: L2 * 2, z: zd };
    /* el paso cubierto del estanque de los lotos: pasarela corta, igual de madera */
    const c2 = casa(GALERIA), j2 = caja(cc(c2.P)), l2 = j2.L / 2, w2 = Math.max(1.1, j2.W / 2), z2 = Math.max(ZL + .9, zt(j2.pt(-l2, 0)), zt(j2.pt(l2, 0))), q2 = (u, v, z) => p3(j2.pt(u, v), z), zr2 = z2 + 2.9;
    Bt.quad(q2(-l2, -w2, z2), q2(l2, -w2, z2), q2(l2, w2, z2), q2(-l2, w2, z2), [0, 0, l2, 0, l2, 1, 0, 1]);
    for (const s of [-1, 1]) { beam(g, q2(-l2, s * w2, z2 + .95), q2(l2, s * w2, z2 + .95), .08, .07, mMadera, false); Bj.quad(q2(-l2 - .3, 0, zr2), q2(l2 + .3, 0, zr2), q2(l2 + .3, s * (w2 + .4), zr2 - .7), q2(-l2 - .3, s * (w2 + .4), zr2 - .7), [0, 0, l2 / 1.2, 0, l2 / 1.2, 1, 0, 1]); for (let k = 0; k <= 4; k++) { const p = j2.pt(lerp(-l2 + .2, l2 - .2, k / 4), s * w2), zb = Math.min(suelo(p[0], p[1]), z2) - .3; cyl(g, p, zb, .08, .08, zr2 - .7 - zb, mMadera, 6); } } }

  /* 8. el embarcadero del salón, los botes de pedal, las aves y los lotos gigantes del estanque del noroccidente */
  { const E = [[5268.5, 4749.5], [5270.5, 4744], [5272.5, 4738.5]], g = Om.parts;
    for (const e of E) { const dir = [.94, .34], c = [e[0] + dir[0] * 2.2, e[1] + dir[1] * 2.2]; if (!aguaEn(c[0] + dir[0] * 2, c[1] + dir[1] * 2)) continue; box(g, c, ZL + .32, 6.5, 1.5, .12, dir, mMadera); for (const t of [-2.6, 0, 2.6]) for (const s of [-.65, .65]) { const p = [c[0] + dir[0] * t - dir[1] * s, c[1] + dir[1] * t + dir[0] * s]; cyl(g, p, ZL - 1, .07, .07, 1.35, mMadera, 5, false); }
      /* botes de pedal amarrados a cada lado */
      for (const [t, s, k] of [[.6, 1.7, 0], [.8, -1.7, 1], [-1.8, 1.7, 2]]) { const p = [c[0] + dir[0] * t - dir[1] * s, c[1] + dir[1] * t + dir[0] * s]; if (!aguaEn(p[0], p[1]) || dOrilla(LAGO, p[0], p[1]) < 1.2) continue; const col = [mAmar, mRojo, mAzul, mVerde][(k + (e[1] | 0)) % 4];
        box(g, p, ZL - .08, 2.5, 1.5, .42, dir, mBlanco); box(g, [p[0] + dir[0] * .2, p[1] + dir[1] * .2], ZL + .34, 1.2, 1.3, .32, dir, col); box(g, p, ZL + 1.45, 2.1, 1.5, .06, dir, col); for (const a of [-.9, .9]) for (const b of [-.68, .68]) cyl(g, [p[0] + dir[0] * a - dir[1] * b, p[1] + dir[1] * a + dir[0] * b], ZL + .3, .025, .025, 1.15, mPoste, 4, false); LPRA.botes++; } }
    /* gansos y patos: en el agua, cerca de la orilla del puente y del salón */
    for (let k = 0, q = 0; k < 16 && q < 400; q++) { const x = lerp(5222, 5320, R()), y = lerp(4728, 4812, R()), a = aguaEn(x, y); if (a !== LAGO) continue; const d = dOrilla(a, x, y); if (d < 1.5 || d > 9) continue; k++; const an = R() * 6.28, dir = [Math.cos(an), Math.sin(an)], bl = R() < .7;
      const cu = new THREE.Mesh(new THREE.SphereGeometry(.2, 8, 6), bl ? mBlanco : mPardo); cu.scale.set(1.7, .85, 1); cu.position.set(x, ZL + .1, -y); cu.rotation.y = an; cu.updateMatrix(); cu.matrixAutoUpdate = false; g.add(cu);
      const pc = [x + dir[0] * .27, y + dir[1] * .27]; cyl(g, pc, ZL + .12, .045, .04, .3, bl ? mBlanco : mCuello, 5, false); box(g, [pc[0] + dir[0] * .1, pc[1] + dir[1] * .1], ZL + .36, .14, .05, .04, dir, mPico, false); LPRA.aves++; }
    /* lotos: hojas redondas de 1,2 a 2 m */
    const Bl = O.buf(mLoto, false, 4); for (let q = 0; q < 900 && LPRA.lotos < 70; q++) { const x = lerp(5163, 5250, R()), y = lerp(4889, 4934, R()); if (aguaEn(x, y) !== LAGO || dOrilla(LAGO, x, y) < 1.3) continue; const r = .6 + R() * .4, a = R() * 6.28, c = Math.cos(a) * r, s = Math.sin(a) * r, z = ZL + .03 + R() * .02;
      Bl.quad([x - c + s, y - s - c, z], [x + c + s, y + s - c, z], [x + c - s, y + s + c, z], [x - c - s, y - s + c, z], [0, 0, 1, 0, 1, 1, 0, 1]); LPRA.lotos++; } }

  /* 9. el cerramiento: reja sobre zócalo en la carrera 24 y la diagonal 25, con la portada junto al salón; malla hacia los caminos de tierra */
  { const ENT = [5219.5, 4742.9], re = [], borde = PQ.concat([PQ[0]]), enReja = (a, b) => { const m = mix(a, b, .5); return m[1] > YS + 3 && (dlinea(m[0], m[1], BO, false) < 1 || dlinea(m[0], m[1], BN, false) < 1 || m[0] < 5160); };
    for (let k = 0; k < borde.length - 1; k++) { const a = borde[k], b = borde[k + 1]; if (a[1] < YS + 1 && b[1] < YS + 1) continue; const n = Math.max(1, Math.ceil(dist(a, b) / 6));
      for (let i = 0; i < n; i++) { const p = mix(a, b, i / n), q = mix(a, b, (i + 1) / n), m = mix(p, q, .5); if (Math.hypot(m[0] - ENT[0], m[1] - ENT[1]) < 4.6) continue; const pin = P => { const c = centro(PQ); return P.map(v => { const l = Math.hypot(c[0] - v[0], c[1] - v[1]); return [v[0] + (c[0] - v[0]) / l * .35, v[1] + (c[1] - v[1]) / l * .35]; }); }, S = pin([p, q]);
        if (enReja(p, q)) { K.valla(O.buf(mReja, false), S, 2.2, 2.2, zt); re.push(S[0]); } else K.valla(O.buf(mMalla, false), S, 2.1, 2.5, zt); } }
    for (let k = 0; k < re.length; k += 2) cyl(O.parts, re[k], zt(re[k]) - .2, .07, .07, 2.5, mRejaP, 5, false);
    /* la portada: dos machones y un dintel con el letrero, mirando a la carrera 24 */
    const k24 = [-.795, .607], n24 = [-.607, -.795], z0 = zt(ENT), a = [ENT[0] - k24[0] * 3.6, ENT[1] - k24[1] * 3.6], b = [ENT[0] + k24[0] * 3.6, ENT[1] + k24[1] * 3.6], mPort = liso(0xe9e2cc), g = O.parts;
    for (const p of [a, b]) { box(g, p, z0 - .3, .8, .8, 4.3, k24, mPort); box(g, p, z0 + 4, 1, 1, .18, k24, O.T.teja); } box(g, ENT, z0 + 3.2, 8, .5, 1.3, k24, mPort); box(g, ENT, z0 + 4.5, 8.6, .9, .14, k24, O.T.teja);
    K.rotulo(Bc, A, 'letrero', [ENT[0] + n24[0] * .27, ENT[1] + n24[1] * .27], n24, 7.2, 1.1, z0 + 3.3); K.rotulo(Bc, A, 'letrero', [ENT[0] - n24[0] * .27, ENT[1] - n24[1] * .27], [-n24[0], -n24[1]], 7.2, 1.1, z0 + 3.3);
    /* la taquilla, por dentro, y el piso de la entrada hasta el salón */
    const tq = [ENT[0] - n24[0] * 3.2 + k24[0] * 5, ENT[1] - n24[1] * 3.2 + k24[1] * 5]; box(g, tq, zt(tq) - .2, 2.4, 2.2, 2.7, k24, mPort); box(g, tq, zt(tq) + 2.5, 3.2, 3, .14, k24, O.T.teja); K.rotulo(Bc, A, 'taquilla', [tq[0] - k24[0] * 1.24, tq[1] - k24[1] * 1.24], [-k24[0], -k24[1]], 1.6, .4, zt(tq) + 1.9); K.rotulo(Bc, A, 'vent', [tq[0] - k24[0] * 1.23, tq[1] - k24[1] * 1.23], [-k24[0], -k24[1]], 1.3, 1, zt(tq) + .75);
    O.cinta([[ENT[0] + n24[0] * 5, ENT[1] + n24[1] * 5], ENT, [ENT[0] - n24[0] * 9, ENT[1] - n24[1] * 9]], 3.2, .07, mSenda, 4, tierra); LUCES.push([ENT[0], ENT[1], z0, 9]); LPRA.entrada = ENT; }
  /* el patio del salón y el del CAI (placas del IGAC) y el embarcadero */
  for (const id of [15956, 15957]) { const d = dura(id); if (d) O.losa(cc(d.P), null, .06, mPlaya, 1.2, null, 3); }
  /* muros bajos del IGAC dentro del parque: jardineras y contenciones */
  { const Bm = O.buf(mHorm); for (const m of D.muros) { if ([20598, 20608, 20671, 20685, 20651, 20694].includes(m.id)) continue; const c = m.P[m.P.length >> 1]; if (!dentro(c[0], c[1], PQ)) continue;
    for (let k = 0; k < m.P.length - 1; k++) { const a = m.P[k], b = m.P[k + 1]; if (dist(a, b) < .2 || aguaEn(a[0], a[1]) || aguaEn(b[0], b[1])) continue; const za = zt(a), zb = zt(b), h = clamp(m.z + OFF - (za + zb) / 2, .45, 1.4); Bm.wall(a, b, za + h, zb + h, za - .3, zb - .3, .2, 2); } } }

  /* 10. el parque didáctico de tránsito: cebras y señales a escala; juegos, gimnasio y bancas */
  { const g = Om.parts, senal = (p, k, an) => { const z = zt(p), n = [Math.cos(an), Math.sin(an)]; cyl(g, p, z, .03, .03, 1.9, mPoste, 5, false); K.rotulo(Bc, A, k, [p[0] + n[0] * .04, p[1] + n[1] * .04], n, .6, .6, z + 1.35); K.rotulo(Bc, A, k, [p[0] - n[0] * .04, p[1] - n[1] * .04], [-n[0], -n[1]], .6, .6, z + 1.35); };
    const calles = SENDAS.filter(s => s.k === 'calle'), K3 = ['pare', 'ceda', 'vel']; let ns = 0;
    for (const s of calles) for (const e of [0, s.P.length - 1]) { const p = s.P[e], q = s.P[e ? e - 1 : 1], l = dist(p, q) || 1, t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], c = [p[0] + t[0] * 2.6, p[1] + t[1] * 2.6]; if (dist(p, q) < 6 || ns > 14) continue;
      const cj = [c[0] - t[0] * .9, c[1] - t[1] * .9], h = s.hw - .15, zc = zt(c) + .1; O.buf(mA, false, 3).quad([cj[0] - t[1] * h, cj[1] + t[0] * h, zc], [cj[0] + t[1] * h, cj[1] - t[0] * h, zc], [cj[0] + t[1] * h + t[0] * 1.8, cj[1] - t[0] * h + t[1] * 1.8, zc], [cj[0] - t[1] * h + t[0] * 1.8, cj[1] + t[0] * h + t[1] * 1.8, zc], A.uv('cebra'));
      senal([c[0] + t[1] * (s.hw + .5), c[1] - t[0] * (s.hw + .5)], K3[ns % 3], Math.atan2(-t[1], -t[0])); ns++; }
    LPRA.senales = ns;
    /* juegos infantiles junto a las canchas múltiples: columpios, rodadero y pasamanos */
    const J = [5302, 4792], zj = zt(J), col = (dx, dy, m) => { const a = [J[0] + dx - 1.8, J[1] + dy], b = [J[0] + dx + 1.8, J[1] + dy]; for (const p of [a, b]) for (const s of [-.7, .7]) beam(g, p3([p[0], p[1] + s], zt(p)), p3(p, zj + 2.3), .07, .07, m, false); beam(g, p3(a, zj + 2.3), p3(b, zj + 2.3), .08, .08, m, false); for (const t of [-.9, .2, 1.1]) { const c = [J[0] + dx + t, J[1] + dy]; beam(g, p3(c, zj + 2.3), p3(c, zj + .5), .02, .02, mNegro, false); box(g, c, zj + .46, .45, .2, .05, [1, 0], mNegro, false); } };
    if (libre(J[0], J[1], 2)) { col(0, 0, mRojo); col(0, -3.5, mAzul); const r = [J[0] + 5.5, J[1] - 1.5]; box(g, r, zj, 1.4, 1.4, 1.5, [1, 0], mAmar); beam(g, p3([r[0] + .7, r[1]], zj + 1.5), p3([r[0] + 3.4, r[1]], zj + .12), .6, .06, mLima); for (const s of [-.7, .7]) cyl(g, [r[0] - .7, r[1] + s], zj, .04, .04, 2.4, mRojo, 5, false); }
    /* gimnasio al aire libre (barras y máquinas verde limón) al sur de las canchas */
    const Gy = [5345, 4796.5]; if (libre(Gy[0], Gy[1], 2)) for (let k = 0; k < 5; k++) { const p = [Gy[0] + k * 2.4 - 4.8, Gy[1] + (k & 1) * .9], z = zt(p); cyl(g, p, z, .06, .06, 2.2 - (k % 3) * .5, mLima, 6); cyl(g, [p[0] + 1.2, p[1]], z, .06, .06, 2.2 - (k % 3) * .5, mLima, 6); beam(g, p3(p, z + 2.15 - (k % 3) * .5), p3([p[0] + 1.2, p[1]], z + 2.15 - (k % 3) * .5), .05, .05, mAmar, false); }
    /* bancas de concreto y faroles a lo largo de los senderos */
    let sb = 0; for (const s of SENDAS) { if (s.k !== 'senda') continue; for (let k = 1; k < s.P.length; k++) { const a = s.P[k - 1], b = s.P[k], l = dist(a, b); if (l < .5) continue; const t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      for (let u = 0; u < l; u += 2) { sb += 2; const c = [a[0] + t[0] * u, a[1] + t[1] * u]; if (sb % 24 === 0) { const sd = (sb / 24) & 1 ? 1 : -1, p = [c[0] - t[1] * sd * (s.hw + .7), c[1] + t[0] * sd * (s.hw + .7)]; if (libre(p[0], p[1], .4)) { const z = zt(p); box(g, p, z + .38, 1.6, .45, .08, t, mMadera); for (const e of [-.6, .6]) box(g, [p[0] + t[0] * e, p[1] + t[1] * e], z, .12, .4, .38, t, mHorm); LPRA.bancas++; } }
        if (sb % 34 === 0) { const p = [c[0] + t[1] * (s.hw + .5), c[1] - t[0] * (s.hw + .5)]; if (libre(p[0], p[1], .3) && LUCES.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > 18)) { Om.farola(p, 4.2); LUCES.push([p[0], p[1], zt(p), 8]); LPRA.faroles++; } } } } }
    /* reflectores de la cancha de arena y de la pista */
    { const cj = caja(cc(ARENA.P)); for (const [u, v] of [[-.3, 1], [.3, 1], [-.3, -1], [.3, -1]]) { const p = cj.pt(u * cj.L, v * (cj.W / 2 + 2.2)), z = zt(p), d = [-v * -cj.uy, -v * cj.ux]; K.luminaria(p, z, [d[0], d[1]], 11, 1.2, mPoste); LUCES.push([p[0] + d[0] * 7, p[1] + d[1] * 7, zt(cj.pt(u * cj.L, 0)), 16]); LPRA.faroles++; } } }
  K.charcos(LUCES);

  const g = O.fin(), gm = Om.fin(), root = new THREE.Group(); root.name = 'lago-pradera';
  g.traverse(o => { if (o.isMesh) { o.userData.lejos = 3600; if (o.material === mLago || o.material === mSur || o.material === mPisc) o.castShadow = false; } }); gm.traverse(o => { if (o.isMesh) o.userData.lejos = 1200; });
  root.add(g); root.add(gm); root.traverse(o => { if (o.isMesh) { LPRA.mallas++; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); } });
  G.scene.add(root); LPRA.group = root; LPRA.tri = O.tri + Om.tri;
}

/* para las pruebas */
LPRA.datos = () => ({ OFF, ZL, ZSU, ZPI, PQ, NU, PC1, PC2, PR, PW });
LPRA.suelo = suelo; LPRA.tierra = tierra;
LPRA.miradores = () => [
  { n: 'aérea desde el suroccidente', ojo: [5120, 4640, ZL + 150], mira: [5290, 4790, ZL] },
  { n: 'el puente desde el embarcadero', ojo: [5262, 4742, ZL + 2.2], mira: [5272, 4785, ZL + 3] },
  { n: 'la orilla de la carrera 24', ojo: [5190, 4808, ZL + 2.6], mira: [5250, 4820, ZL] },
  { n: 'la pista atlética', ojo: [5372, 4800, ZPI + 6], mira: [5405, 4812, ZPI] }
];
