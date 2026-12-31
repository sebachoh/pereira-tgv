/* Parque Recreacional Lago de La Pradera (Dosquebradas, barrio La Pradera): el lago entre la carrera 24, la diagonal 25, la calle 25 y
   la transversal 24A, a 250 m del final de la avenida de La Pradera (pradera.js). El mapa traía aquí un potrero en ladera con árboles
   sueltos. No es el Parque El Lago Uribe Uribe del centro de Pereira (ese es lago.js).

   De dónde sale cada cosa (lagopraderadata.js, de tools/lagopradera.py):
   · Cartografía 1:1.000 del IGAC, con cotas: el espejo del lago (dos vasos unidos bajo el puente y, al noroccidente, el estanque de
     los lotos: 13 850 m² a 1 434,35 m) con sus cuatro islas; el estanque del sur, 2,4 m más alto (1 436,71 m) y con dos islas; la
     piscina y su playa; la cancha de arena, las tres placas múltiples y las dos de tenis; los bordes de todos los senderos (de ellos
     se deducen sus ejes y anchos) y de las callecitas del parque didáctico de tránsito; muros, cercas y las 50 construcciones
     (puente cubierto, salón, quioscos, vestieres, graderías) con la cota del borde de su cubierta. El patinódromo es el estadio que
     mejor ajusta el muro que lo ciñe (radio 19 m, rectas de 50 m: 220 m de vuelta); su ancho, de OpenStreetMap.
   · Relieve: una malla de 4 m interpolada de las 2 900 cotas del IGAC que caen en el suelo (bordes de sendero, placas, cercas y
     orillas). El relieve del juego (30 m) no ve la cubeta del lago: pone una loma de 1 445 m donde está el estanque de los lotos y
     queda, de media, 3 m por encima de las cotas oficiales (la carrera 24, +3,5 m; la avenida de La Pradera ya iba de 1 a 4 m alta).
     Por eso TODO el parque va a la cota del IGAC + 3 m (OFF): el lago queda a 1 437,35 m, el estanque del sur a 1 439,71 m, plano
     cada uno, y la carrera 24 —que no se toca— pasa como en la realidad, entre 0 y 1,5 m por encima del sendero de la orilla. La
     explanada lleva además a esa cota la diagonal 25 (el relieve le hacía una joroba de 13 m en 75 m que no existe) y se funde con
     el terreno de alrededor en 26 m.
   · Arbolado: las copas que se ven en la foto aérea de Esri (verde, oscuro y rugoso), una por una, con su radio. La especie de cada
     una es supuesta por el tamaño de la copa; el guadual que tapa el estanque de los lotos y el del sur, también.
   · Visto en Street View (coche de Google, abril de 2024, en la carrera 24 y la diagonal 25; octubre de 2013 en la calle 25 y la
     transversal 24A) y en fotoesferas de visitantes dentro del parque (enero de 2017, diciembre de 2019 y una aérea de octubre de 2021):
     – la entrada: no hay portada ni letrero en arco. Se entra por dos portones negros de una tapia blanca pintada con murales, bajo un
       alero de lámina roja, al fondo de un atrio de concreto donde parquean las motos; a su izquierda, la taquilla blanca con el aviso
       «BIENVENIDOS», y por dentro de la malla, un cartel blanco de bienvenida;
     – el cerramiento de la carrera 24 y la diagonal 25: malla eslabonada entre postes de concreto sobre un zócalo de ladrillo, no reja;
     – el salón: un cobertizo grande de fibrocemento sobre columnas de acero verdes, abierto, con mesas y sillas plásticas; en la punta
       del lago, el restaurante de ladrillo rojo con cenefa verde; junto a la carrera 24, el cuarto blanco del tanque;
     – los quioscos: lámina ondulada roja sobre postes de madera o guadua, casi todos abiertos;
     – el puente cubierto: de acero —pies derechos amarillos, vigas y pasamanos azules, barrotes blancos—, piso de concreto y cubierta
       de lámina a dos aguas; no es de madera ni de teja de barro;
     – lo que el mapa llama pista atlética es un patinódromo: concreto rosado, curvas peraltadas, baranda amarilla y prado en el centro;
     – el tenis, verde todo él; el gimnasio de máquinas amarillas y verdes, entre la carrera 24 y la orilla; el alumbrado, de postes
       altos de brazo; la barrera de guadua de toda la diagonal 25 y el monte de la calle 25 y la transversal 24A; los mangos junto a
       la malla de la carrera 24; los botes de colores del embarcadero y los gansos;
     – el paso de la diagonal 25 sobre la quebrada (esquina noroccidental) es una alcantarilla: calle a nivel, sin pretiles;
     – el barrio: casas pegadas de dos y tres pisos (alguna de cuatro o cinco), de pañete de color, ladrillo o enchape, con balcones.
   · El barrio de alrededor (377 casas): la planta de cada una, de OpenStreetMap (el mapa del juego es anterior y traía esas manzanas
     vacías); los pisos, de la cota de cubierta por manzana del IGAC menos la de la calle, más un piso en la mitad de ellas (la
     cartografía es anterior a lo que hoy se ve en la calle). No se levanta lo que el mapa ya trae, ni lo de la avenida de La Pradera
     (pradera.js), ni lo que pisaría una calle del mapa.
   Estimado: el fondo y la profundidad del agua (1,7 m); las alturas de alero y cumbrera (el IGAC da la cota del borde de la cubierta, no
   la de la cumbrera; la nave del salón, 3,3 y 5,9 m a ojo); el reparto exacto de vanos; el dibujo de los murales (uno propio, no una
   copia); el estilo, el color y la cubierta de cada casa del barrio (sorteados con las proporciones que se ven en la calle); los juegos
   infantiles, las bancas, la posición de cada poste de luz, las señales del parque de tránsito, aves y lotos, y el estanque del sur al
   sur de y = 4 598, que en la realidad sigue 75 m más, ya como quebrada entre guaduales.
   Sin hacer: el puentecito de arcos y la pasarela blanca entre el lago y el estanque del sur (se ven en la aérea de 2021 y desde la
   carrera 24, pero no pude situarlos con seguridad); las esculturas de animales de las islas; la pista de bicicrós de llantas de la
   esquina nororiental (solo sale en la vista de 2013). */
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
import { PRAD } from './pradera.js';
import { LPD as D } from './lagopraderadata.js';

export const LPRA = { ready: false, listo: false, group: null, tri: 0, mallas: 0, arboles: 0, guaduas: 0, casas: 0, sendas: 0, ocultos: 0, vecinas: 0, faroles: 0, bancas: 0, lotos: 0, botes: 0, aves: 0 };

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
export const AGUA_LAGO = { P: LAGO.P, islas: LAGO.islas, z: LAGO.zw };   /* lo usan las aves (libre/aves.js) */
const aguaEn = (x, y) => { for (const a of AG) if (enCaja(x, y, a.bb, 0) && dentro(x, y, a.P) && !islaEn(a, x, y)) return a; return null; };
const dOrilla = (a, x, y) => { let d = dlinea(x, y, a.P, true); for (let k = 0; k < a.islas.length; k++) if (enCaja(x, y, a.bbi[k], d)) d = Math.min(d, dlinea(x, y, a.islas[k], true)); return d; };
const fondo = (a, x, y) => a.zw - (.3 + Math.min(HONDO - .3, dOrilla(a, x, y) * .3));

/* ───────── lo que va plano: placas, piscina y pista ───────── */
const dura = (id, k) => D.duras.find(d => d.id === id && d.k === (k || 0));
const PIS = D.pista, PC1 = PIS.c[0], PC2 = PIS.c[1], PR = PIS.r, PW = PIS.ancho, ZPI = 1442.1 + OFF;   /* el patinódromo: el muro que lo ciñe corona a 1 442,0–1 442,5 */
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

/* ───────── construcciones: qué es cada una (foto aérea y vistas de calle) ─────────
   r: cubierta (lámina ondulada roja, de fibrocemento, gris o blanca, teja de barro, losa) · c: color del muro · q: abierta, sobre postes ·
   n: nombre. El salón es un cobertizo abierto de columnas verdes; el cuerpo largo de la carrera 24 (MURAL), la tapia pintada de la entrada */
const QUI = { r: 'roja', q: 1 }, CAS = { r: 'roja', c: [.93, .91, .86] }, SALON = 39436, MURAL = 39569;
const CASAS = { 39436: { r: 'salon', q: 1, n: 'salón' }, 39569: { r: 'roja', c: [.95, .95, .93], n: 'mural' }, 39422: QUI, 39554: QUI, 39553: { r: 'losa', c: [.95, .95, .93], n: 'tanque' }, 39550: QUI, 39551: QUI,
  39432: { r: 'fib', c: [.92, .9, .84] }, 39429: QUI, 39427: QUI, 39423: QUI, 39418: QUI, 39416: QUI, 39414: QUI, 39419: QUI, 39415: QUI, 39417: QUI, 39560: QUI, 39555: QUI, 39435: { r: 'gris', c: [.85, .87, .85] }, 39431: { r: 'gris', c: [.88, .9, .92] },
  39425: { r: 'fib', c: [.74, .5, .38] }, 39426: QUI, 39424: CAS, 39556: QUI, 39558: { r: 'gris', q: 1 }, 39559: QUI, 39562: QUI, 39561: { r: 'gris', q: 1 },
  39421: { r: 'met', c: [.92, .92, .9] }, 39420: { r: 'met', c: [.92, .92, .9] }, 39549: QUI, 39413: { r: 'losa', c: [.8, .82, .8] }, 39412: { r: 'fib', c: [.86, .8, .7] }, 39433: { r: 'teja', c: [.72, .42, .3] }, 39434: QUI, 39563: { r: 'fib', c: [.8, .76, .7] }, 39564: { r: 'teja', q: 1 }, 39565: QUI };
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
/* la barrera de guadua y monte de los bordes (vista de calle de 2024 y 2013): toda la diagonal 25, la calle 25 y la transversal 24A */
const cada = (P, paso) => { const o = []; let s = paso / 2; for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; s < l; s += paso) o.push([a[0] + (b[0] - a[0]) * s / l, a[1] + (b[1] - a[1]) * s / l]); s -= l; } return o; };
const BARRERA = cada(der(C25, 9), 13).map(p => [p[0], p[1], 6.5, .7]).concat(cada(der(T24, 9), 14).map(p => [p[0], p[1], 6, .6]));
const FILA = cada(der(DIAG, 8.4).slice(2), 3.4).concat(cada(der(DIAG, 12.5).slice(2), 4.6), cada(der(CRA24, 8.5).slice(5), 4));   /* la fila de guadua pegada a la malla de la diagonal 25 y de la esquina */
/* ───────── el barrio de alrededor ─────────
   Las casas de OpenStreetMap que el mapa del juego no trae (es anterior): fuera del parque, sin otra construcción del mapa encima y
   lejos de la avenida de La Pradera, que tiene su módulo */
const BARRIO = D.barrio.map((b, i) => { const P = []; for (let k = 1; k < b.length; k += 2) P.push([b[k], b[k + 1]]); return { i, n: b[0], P: cc(P), c: centro(P), bb: bbox(P, 0) }; })
  .filter(b => !(enCaja(b.c[0], b.c[1], BBQ, 7) && (dentro(b.c[0], b.c[1], PQ) || dlinea(b.c[0], b.c[1], PQ, true) < 7)));
export function prepLagoPradera() {
  if (!LPRA.listo || !W.cellPT || !W.bHide) return;
  for (let b = 0; b < W.nb; b++) if (!W.bHide[b] && enCaja(W.bCx[b], W.bCy[b], BBQ, 0) && dentro(W.bCx[b], W.bCy[b], PQ)) { W.bHide[b] = 1; LPRA.ocultos++; }
  { const m = new Mascara(BBQ[0] - 4, BBQ[1] - 4, BBQ[2] + 4, BBQ[3] + 4, 2); m.poli(PQ, .5); m.aplica(); LPRA.mascara = m; }
  { const prev = W.sinZona, m = new Mascara(5026, 4436, 5344, 4966, 2); let via = 0;
    /* ni encima de lo que ya hay, ni de otra zona hecha a mano, ni pisando una calle del mapa */
    const enVia = b => { for (const r of W.roads) { const Q = r.P, h = r.hw || 3; for (let k = r.a + 1; k <= r.b; k++) { const p = [Q[k * 2 - 2], Q[k * 2 - 1]], q = [Q[k * 2], Q[k * 2 + 1]]; if (Math.max(p[0], q[0]) < b.bb[0] - h || Math.min(p[0], q[0]) > b.bb[2] + h || Math.max(p[1], q[1]) < b.bb[1] - h || Math.min(p[1], q[1]) > b.bb[3] + h) continue;
      if (dseg(b.c[0], b.c[1], p, q) < h + 1 || b.P.some(v => dseg(v[0], v[1], p, q) < h - .4)) return true; } } return false; };
    LPRA.barrio = BARRIO.filter(b => { for (let k = 0; k < W.nb; k++) if (!W.bHide[k] && enCaja(W.bCx[k], W.bCy[k], b.bb, 3)) return false; if (prev && prev(b.c[0], b.c[1])) return false; const q = PRAD.st && PRAD.st(b.c[0], b.c[1], 40); if (q && q[0] > -15 && q[0] < 910) return false; if (enVia(b)) { via++; return false; } return true; });
    for (const b of LPRA.barrio) m.poli(b.P, 1.2); m.aplica(); LPRA.vecinas = LPRA.barrio.length; LPRA.enVia = via;
    W.sinZona = (x, y) => (prev && prev(x, y)) || (enCaja(x, y, BBQ, 0) && dentro(x, y, PQ)); }
  /* el paso de la diagonal 25 sobre la quebrada, en la esquina noroccidental, es una alcantarilla: la calle va a nivel, con su andén y la
     malla del parque, sin tablero ni pretiles (vista de calle de 2024). El mapa lo traía como puente: se le quitan la subida y el pretil */
  if (W.ways) for (const Q of W.ways) { if (!Q.lift || (Q.cls > 2 && Q.cls !== 6)) continue; const n = Q.length / 2; let m = 0; for (let k = 0; k < n; k++) { const x = Q[k * 2], y = Q[k * 2 + 1]; if (x > 5150 && x < 5300 && y > 4896 && y < 4956 && dlinea(x, y, DIAG, false) < 9) { m++; Q.lift[k] = 0; } } if (m > 1 && (Q.fl & 2)) { Q.pret = 0; Q.noPier = true; LPRA.alcantarilla = (LPRA.alcantarilla || 0) + 1; } }
  if (W.junc) for (const J of W.junc) if (J.x > 5150 && J.x < 5300 && J.y > 4896 && J.y < 4956 && dlinea(J.x, J.y, DIAG, false) < 9 && J.lift > 0) J.lift = 0;
  if (MAPA.labels) { const L = MAPA.labels, l = L.find(e => /Lago.*Pradera/i.test(e[0])); if (l) { l[0] = 'Lago de La Pradera'; l[1] = 5235; l[2] = 4830; } else L.push(['Lago de La Pradera', 5235, 4830, 2]); }
  const R = rnd(2409), T = [], lejos = (x, y, r) => T.every(t => Math.hypot(t[0] - x, t[1] - y) > r + t[2]);
  const pon = (x, y, h, esp, r, o) => { arbol(x, y, h, esp, Object.assign({ z: tierra(x, y) - .1 }, o || {})); T.push([x, y, r]); if (esp === 'guadua') LPRA.guaduas++; else LPRA.arboles++; };
  const enGuadual = (x, y) => GUADUAL.some(g => Math.hypot(x - g[0], y - g[1]) < g[2]);
  /* 1. las copas de la foto aérea: la especie, por el tamaño de la copa y el sitio */
  for (const [x, y, r] of D.arboles) { if (!libre(x, y, .6)) continue; const u = R(), v = R(), isla = AG.some(a => islaEn(a, x, y));
    if ((enGuadual(x, y) && u < .7) || (dlinea(x, y, BN, false) < 15 && u < .85)) { pon(x, y, 12 + v * 7, 'guadua', 2.2); continue; }
    /* junto a la malla de la carrera 24, mangos de copa cerrada y árboles jóvenes (vista de calle de 2024) */
    if (dlinea(x, y, BO, false) < 15 && y > 4750 && y < 4880) { if (r >= 3) pon(x, y, 7 + v * 3, u < .7 ? 'mango' : 'almendro', 2.6, { ancho: Math.min(9, r * 2.4) }); else pon(x, y, 4.5 + v * 2.5, u < .5 ? 'mango' : u < .8 ? 'guayacan' : 'plumosa', 1.8, { ancho: 4.5 }); continue; }
    if (r >= 6) pon(x, y, 15 + v * 5, u < .45 ? 'saman' : u < .75 ? 'ceiba' : 'ficus', 4.5, { ancho: r * 2.3 });
    else if (r >= 4) pon(x, y, 10 + v * 4, u < .4 ? 'mango' : u < .62 ? 'ficus' : u < .8 ? 'saman' : u < .9 ? 'guayacan' : 'rosado', 3.2, { ancho: r * 2.4 });
    else if (r === 3) pon(x, y, 7.5 + v * 3.5, u < .3 ? 'mango' : u < .5 ? 'almendro' : u < .68 ? 'ficus' : u < .8 ? 'guayacan' : u < .9 ? 'yarumo' : 'plumosa', 2.4, { ancho: 7.5 });
    else pon(x, y, isla ? 5 + v * 2 : 5.5 + v * 3, u < .34 ? 'almendro' : u < .56 ? 'mango' : u < .7 ? 'guayacan' : u < .8 ? 'rosado' : u < .9 ? 'real' : 'plumosa', 1.8, { ancho: 5.5 }); }
  /* 2. los guaduales: el que tapa el estanque de los lotos y los del estanque del sur */
  for (const g of GUADUAL) { const n = Math.round(g[2] * g[2] * .11); for (let q = 0, k = 0; q < n * 8 && k < n; q++) { const a = R() * 6.2832, d = Math.sqrt(R()) * g[2], x = g[0] + Math.cos(a) * d, y = g[1] + Math.sin(a) * d; if (!libre(x, y, 1.2) || !lejos(x, y, 2.2)) continue; k++;
    if (R() < .72) pon(x, y, 12 + R() * 8, 'guadua', 2.2); else pon(x, y, 8 + R() * 6, R() < .5 ? 'yarumo' : 'mango', 3, { ancho: 8 }); } }
  for (const f of FILA) { const x = f[0] + (R() - .5) * 2.2, y = f[1] + (R() - .5) * 2.2; if (!dentro(x, y, PQ) || dlinea(x, y, PQ, true) < .8 || aguaEn(x, y) || dSenda(x, y) < .6 || SOLIDOS.some(q => dentro(x, y, q.P))) continue; pon(x, y, 13 + R() * 7, 'guadua', 1.2); }
  for (const g of BARRERA) { const n = Math.round(g[2] * g[2] * .12 * g[3]); for (let q = 0, k = 0; q < n * 8 && k < n; q++) { const a = R() * 6.2832, d = Math.sqrt(R()) * g[2], x = g[0] + Math.cos(a) * d, y = g[1] + Math.sin(a) * d; if (!libre(x, y, 1.2) || !lejos(x, y, 2.2)) continue; k++;
    if (R() < .8) pon(x, y, 13 + R() * 7, 'guadua', 2.2); else pon(x, y, 7 + R() * 5, R() < .5 ? 'yarumo' : 'ficus', 3, { ancho: 7 }); } }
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
    /* tenis de piso duro, verde todo él (fotoesfera de 2017), con líneas blancas (cancha de 23,77 × 10,97 en una placa de 40 × 18) */
    tenis: tex(512, 256, (c, w, h) => { c.fillStyle = '#2d5a45'; c.fillRect(0, 0, w, h); mota(R, c, w, h, 4000, ['rgba(20,25,22,.14)', 'rgba(150,170,150,.08)'], 4); const k = w / 40, X = u => w / 2 + u * k, Y = v => h / 2 + v * k; c.fillStyle = '#35684f'; c.fillRect(X(-11.885), Y(-5.485), 23.77 * k, 10.97 * k);
      c.strokeStyle = 'rgba(245,245,240,.92)'; c.lineWidth = 2; c.strokeRect(X(-11.885), Y(-5.485), 23.77 * k, 10.97 * k); c.strokeRect(X(-11.885), Y(-4.115), 23.77 * k, 8.23 * k); c.strokeRect(X(-6.4), Y(-4.115), 12.8 * k, 8.23 * k); c.beginPath(); c.moveTo(X(-6.4), Y(0)); c.lineTo(X(6.4), Y(0)); c.stroke(); }),
    /* concreto rosado del patinódromo (u: a lo ancho, de fuera adentro), con la raya blanca del borde interior */
    patin: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#b8675c'; c.fillRect(0, 0, w, h); mota(R, c, w, h, 3000, ['rgba(80,35,30,.14)', 'rgba(225,165,150,.12)'], 3); c.fillStyle = 'rgba(60,30,26,.25)'; c.fillRect(0, 0, w, 1); c.fillStyle = 'rgba(240,236,228,.9)'; c.fillRect(w - 12, 0, 3, h); c.fillStyle = 'rgba(150,150,140,.9)'; c.fillRect(0, 0, 3, h); })),
    /* baldosín de piscina con carriles (una vuelta: un carril de 2,5 m) */
    piscina: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#6fc4dc'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1; for (let k = 0; k < w; k += 16) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k, h); c.moveTo(0, k); c.lineTo(w, k); c.stroke(); } c.fillStyle = '#1f4f8a'; c.fillRect(w / 2 - 5, 0, 10, h); })),
    playa: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#c9c4b4'; c.fillRect(0, 0, w, h); mota(R, c, w, h, 1500, ['rgba(60,58,50,.1)', 'rgba(250,248,240,.1)'], 4); c.fillStyle = 'rgba(60,58,50,.3)'; c.fillRect(0, 0, w, 2); c.fillRect(0, 0, 2, h); })),
    /* malla eslabonada con tubo arriba (una vuelta, 2,5 m) y reja de barrotes sobre zócalo */
    malla: rep(tex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(70,95,80,.75)'; c.lineWidth = 1; for (let k = -h; k < w + h; k += 9) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + h, h); c.moveTo(k + h, 0); c.lineTo(k, h); c.stroke(); } c.fillStyle = '#5d7a68'; c.fillRect(0, 0, w, 5); c.fillRect(0, h - 4, w, 4); c.fillRect(0, 0, 5, h); })),
    /* el cerramiento de la carrera 24 y la diagonal 25 (vista de calle de 2024): malla eslabonada con alambre de púas entre postes de
       concreto de punta doblada, sobre un zócalo de ladrillo a la vista (una vuelta, 2,6 m) */
    reja: rep(tex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); const zo = h * .78; c.strokeStyle = 'rgba(120,128,124,.8)'; c.lineWidth = 1; for (let k = -h; k < w + h; k += 8) { c.beginPath(); c.moveTo(k, 8); c.lineTo(k + zo - 8, zo); c.moveTo(k + zo - 8, 8); c.lineTo(k, zo); c.stroke(); } c.fillStyle = '#8f928c'; c.fillRect(0, 8, w, 2); c.fillRect(0, 2, w, 1);
      c.fillStyle = '#9a4f38'; c.fillRect(0, zo, w, h - zo); c.fillStyle = 'rgba(60,30,20,.35)'; for (let y = zo; y < h; y += 7) c.fillRect(0, y, w, 1); for (let y = zo, f = 0; y < h; y += 7, f++) for (let x = (f & 1) * 8; x < w; x += 16) c.fillRect(x, y, 1, 7); c.fillStyle = '#b4b0a4'; c.fillRect(0, zo - 2, w, 3); c.fillStyle = '#a3a199'; c.fillRect(0, 0, 7, h); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(6, 0, 1, h); })),
    /* baranda del puente: barrotes blancos entre dos largueros azules (una vuelta, 1,5 m) */
    baranda: rep(tex(128, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#f1f0ea'; for (let k = 4; k < w; k += 11) c.fillRect(k, 4, 3, h - 8); c.fillStyle = '#27408f'; c.fillRect(0, 0, w, 5); c.fillRect(0, h - 6, w, 4); })),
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
  /* lo de la entrada (vista de calle de 2024): el aviso de la taquilla, los portones negros, los murales de la tapia (un paisaje de lago y
     montañas pintado a mano: aquí, uno propio, no una copia) y el cartel blanco de bienvenida */
  A.add('bienvenidos', 3.4, .8, 90, d => { d.rr(0, 0, 3.4, .8, '#3a2a1c'); d.r(.05, .05, 3.3, .7, '#f4f1e4'); d.texto('BIENVENIDOS', 1.7, .2, .42, '#b3261e', '800', PALO); d.luz(0, 0, 3.4, .8, '#3a3426'); });
  A.add('cartel', 3.2, 2.2, 80, d => { d.rr(0, 0, 3.2, 2.2, '#f3f2ec'); d.r(0, 0, 3.2, .1, '#2c6a3e'); d.r(0, 2.1, 3.2, .1, '#2c6a3e'); d.texto('BIENVENIDOS AL', 1.6, 1.42, .32, '#1d3a28', '800', PALO); d.texto('LAGO LA PRADERA', 1.6, .9, .36, '#1d3a28', '800', PALO); d.texto('DOSQUEBRADAS', 1.6, .42, .2, '#5a6a5c', '700', PALO); d.luz(0, 0, 3.2, 2.2, '#2a2c28'); });
  A.add('porton', 2.8, 2.4, 50, d => { d.rr(0, 0, 2.8, 2.4, '#1c1d20'); d.r(.06, 0, 1.31, 2.34, '#2a2b2f'); d.r(1.43, 0, 1.31, 2.34, '#2a2b2f'); for (let x = .2; x < 2.7; x += .3) d.r(x, .05, .03, 2.25, 'rgba(0,0,0,.35)'); d.r(1.2, 1.1, .4, .3, '#e9e6da'); });
  for (const k of [0, 1]) A.add('mural' + (k + 1), 3.5, 1.9, 60, d => { d.grad(0, .8, 3.5, 1.1, '#7fb6e2', '#cfe6f2'); d.rr(0, 0, 3.5, .04, '#e9e6dc'); const c = d.c; c.fillStyle = k ? '#5f8fb5' : '#4f84ad'; c.beginPath(); c.moveTo(d.X(0), d.Y(.8)); for (let x = 0; x <= 3.5; x += .25) c.lineTo(d.X(x), d.Y(.95 + .32 * Math.abs(Math.sin(x * (k ? 1.9 : 1.4) + k)))); c.lineTo(d.X(3.5), d.Y(.8)); c.fill();
    d.r(0, .35, 3.5, .47, k ? '#3f86b8' : '#4a94c4'); d.r(0, 0, 3.5, .36, '#4f9a55'); for (let i = 0; i < 9; i++) { const x = .2 + i * .39, y = .1 + (i * 7 % 5) * .05; d.r(x, y, .03, .22, '#2f6f3a'); c.fillStyle = ['#f2d23c', '#e9553c', '#f4f1e4', '#f08a2a'][(i + k) % 4]; c.beginPath(); c.arc(d.X(x + .015), d.Y(y + .26), .07 * d.sx, 0, 6.3); c.fill(); }
    c.fillStyle = '#f4f1e4'; for (const [x, y] of k ? [[1.1, .62], [1.5, .55]] : [[2.2, .58], [2.6, .66], [.8, .52]]) { c.beginPath(); c.ellipse(d.X(x), d.Y(y), .13 * d.sx, .05 * d.sy, 0, 0, 6.3); c.fill(); c.fillRect(d.X(x + .09), d.Y(y + .12), .03 * d.sx, .1 * d.sy); } });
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
  const mMalla = std({ map: T.malla, transparent: true, alphaTest: .3, side: DS, roughness: .6, metalness: .3 }), mReja = std({ map: T.reja, transparent: true, alphaTest: .4, side: DS, roughness: .8 }), mBaranda = std({ map: T.baranda, transparent: true, alphaTest: .4, side: DS, roughness: .6 }), mDeck = std({ map: T.playa, roughness: .9, side: DS });
  const mMuro = std({ map: T.muro, vertexColors: true, side: DS }), mTabla = std({ map: T.tabla, side: DS, roughness: .85 }), mLoto = std({ map: T.loto, alphaTest: .5, side: DS, roughness: .7 });
  const liso = (c, o) => std(Object.assign({ color: c, roughness: .7 }, o || {})), mBlanco = liso(0xf1f0ea), mRojo = liso(0xb9342b), mAzul = liso(0x2f66ad), mAmar = liso(0xe3bd2c), mVerde = liso(0x3c8a4c), mLima = liso(0x9fd13c, { metalness: .2, roughness: .45 }), mNegro = liso(0x232527), mPico = liso(0xe08a2a), mPardo = liso(0x6a5a44), mCuello = liso(0x2f5a3a), mColV = liso(0x2f6b45, { roughness: .55 }), mTanque = liso(0x2f8f86, { roughness: .5 }), mRojoT = liso(0x93392f), mAzulP = liso(0x27408f, { roughness: .5 }), mMadera = O.M.madera, mPoste = O.M.poste, mHorm = O.M.hormigon;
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

  /* 5. el patinódromo (fotoesfera de 2017 y vista de calle de 2013): pista de concreto rosado de 220 m con las curvas peraltadas, raya
     blanca por dentro, baranda amarilla por fuera y prado en el centro. No es una pista atlética: no tiene calles ni tartán */
  { const Bt = O.bs(sue(T.patin, -2)), a0 = Math.atan2(PC1[1] - PC2[1], PC1[0] - PC2[0]), ring = [], PER = 1.1; let s = 0;
    for (const [c, a1] of [[PC1, a0 - Math.PI / 2], [PC2, a0 + Math.PI / 2]]) for (let k = 0; k <= 18; k++) { const a = a1 + Math.PI * k / 18; ring.push([c, a, Math.pow(Math.sin(Math.PI * k / 18), .7) * PER]); }
    for (let k = 0; k < ring.length; k++) { const [c, a, h] = ring[k], [c2, a2, h2] = ring[(k + 1) % ring.length], e = r => [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r], f = r => [c2[0] + Math.cos(a2) * r, c2[1] + Math.sin(a2) * r], l = dist(e(PR - PW / 2), f(PR - PW / 2));
      Bt.quad(p3(e(PR), ZPI + .05 + h), p3(f(PR), ZPI + .05 + h2), p3(f(PR - PW), ZPI + .05), p3(e(PR - PW), ZPI + .05), [0, s / 3, 0, (s + l) / 3, 1, (s + l) / 3, 1, s / 3]); s += l;
      /* el respaldo del peralte y la baranda */
      O.buf(mHorm).quad(p3(f(PR), ZPI - .3), p3(e(PR), ZPI - .3), p3(e(PR), ZPI + .05 + h), p3(f(PR), ZPI + .05 + h2));
      beam(Om.parts, p3(e(PR + .1), ZPI + h + .95), p3(f(PR + .1), ZPI + h2 + .95), .07, .07, mAmar, false); beam(Om.parts, p3(e(PR + .1), ZPI + h + .5), p3(f(PR + .1), ZPI + h2 + .5), .05, .05, mAmar, false); if (k % 2 === 0) cyl(Om.parts, e(PR + .1), ZPI + h, .04, .04, .95, mAmar, 5, false); }
    plana(std({ map: T.pasto, color: 0xb9d98f, roughness: .97, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -3 }), cc(PISTA_I), null, ZPI + .04, (x, y) => [x / 6, y / 6]); LPRA.peralte = PER; }

  /* 6. construcciones: cubierta a cuatro aguas hasta la cumbrera del IGAC. Casi todas son quioscos abiertos de lámina ondulada roja
     sobre postes de madera; las cerradas, de muro pañetado con vanos. El salón es un cobertizo de 28 × 16 m de fibrocemento sobre
     columnas de acero verdes, con el restaurante de ladrillo rojo y cenefa verde en la punta del lago y un cuarto blanco en la otra */
  const tin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, Bw = O.buf(mMuro), Bc = O.buf(mA, false), mSalon = O.T.fib.clone(); mSalon.color.set(0xe0a892);
  const vano = (a, b, z, k, w, h, dz) => { const c = mix(a, b, .5), l = dist(a, b), n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; K.rotulo(Bc, A, k, [c[0] + n[0] * .04, c[1] + n[1] * .04], n, w, h, z + dz); };
  /* cuerpo de muros dentro de una caja: [u0, v0, u1, v1] en sus ejes, de zg a z1, con el tinte col y, si se pide, una cenefa */
  const cuerpo = (cj, r, zg, z1, col, cen) => { const Q = [cj.pt(r[0], r[1]), cj.pt(r[2], r[1]), cj.pt(r[2], r[3]), cj.pt(r[0], r[3])]; for (let k = 0; k < 4; k++) { const a = Q[k], b = Q[(k + 1) % 4], l = dist(a, b); Bw.quad(p3(a, zg - .6), p3(b, zg - .6), p3(b, z1), p3(a, z1), [0, (zg - .6) / 3, l / 3, (zg - .6) / 3, l / 3, z1 / 3, 0, z1 / 3], col);
      if (cen) Bw.quad(p3(mix(a, b, -.01), zg + 2.05), p3(mix(a, b, 1.01), zg + 2.05), p3(mix(a, b, 1.01), zg + 2.4), p3(mix(a, b, -.01), zg + 2.4), [0, .9, .1, .9, .1, .95, 0, .95], cen); if (l > 3) vano(mix(a, b, .2), mix(a, b, .8), zg, k & 1 ? 'puerta' : 'vent', k & 1 ? 1.1 : 1.3, k & 1 ? 2.1 : 1.2, k & 1 ? .1 : 1); } };
  for (const c of MIAS) { const sp = CASAS[c.id] || (c.t === 1 ? QUI : { r: 'fib', c: [.88, .86, .8] }), P = cc(c.P), cj = caja(P), n = P.length; let zg = -1e9; for (const p of P) zg = Math.max(zg, zt(p)); zg = Math.min(zg, zt([cj.cx, cj.cy]) + .6);
    const sal = c.id === SALON, zr = sal ? zg + 5.9 : Math.max(c.z + OFF, zg + 2.7), plano = sp.r === 'losa' || zr - Math.max(c.z0 + OFF, zg + 2.3) < .45, ze = plano ? zr : sal ? zg + 3.3 : clamp(c.z0 + OFF, zg + 2.3, zr - .5), mat = sal ? mSalon : O.T[sp.r] || O.T.fib, tile = TILE[sp.r] || 3, vu = plano ? .25 : sal ? .9 : .55, Pt = corrido(P, vu), pend = (zr - ze) / Math.max(1.2, cj.W / 2);
    if (plano) O.tapa(Pt, null, zr, mat, tile, cj); else O.cuatroAguas(Pt, [], ze - vu * pend, mat, tile, cj, { pend, alto: zr - ze + vu * pend, malla: clamp(cj.W / 6, 1, 2.6) });
    if (plano) { const Bl = O.buf(sp.r === 'losa' ? mHorm : mRojoT); for (let k = 0; k < n; k++) Bl.quad(p3(Pt[k], zr - .22), p3(Pt[(k + 1) % n], zr - .22), p3(Pt[(k + 1) % n], zr), p3(Pt[k], zr)); }
    if (sal) { /* columnas en el rectángulo de la nave, cada 4,6 m, y los dos cuerpos cerrados */
      const L2 = cj.L / 2 - 1.2, W2 = cj.W / 2 - 1, nu = Math.round(L2 * 2 / 4.6), lago = [5236, 4747], patio = [5247, 4724], su = Math.hypot(cj.pt(-L2, 0)[0] - lago[0], cj.pt(-L2, 0)[1] - lago[1]) < Math.hypot(cj.pt(L2, 0)[0] - lago[0], cj.pt(L2, 0)[1] - lago[1]) ? -1 : 1, sv = Math.hypot(cj.pt(0, -W2)[0] - patio[0], cj.pt(0, -W2)[1] - patio[1]) < Math.hypot(cj.pt(0, W2)[0] - patio[0], cj.pt(0, W2)[1] - patio[1]) ? -1 : 1;
      for (let i = 0; i <= nu; i++) for (const v of [-W2, W2]) { const q = cj.pt(lerp(-L2, L2, i / nu), v); if (dentro(q[0], q[1], P)) cyl(O.parts, q, zt(q) - .2, .13, .13, ze - zt(q) + .2, mColV, 8); } for (const u of [-L2, L2]) { const q = cj.pt(u, 0); cyl(O.parts, q, zt(q) - .2, .13, .13, ze - zt(q) + .2, mColV, 8); }
      O.tapa(P, null, zg + .1, O.S.con, 2, cj);
      cuerpo(cj, su < 0 ? [-L2 - .4, -W2, -L2 + 8.5, W2] : [L2 - 8.5, -W2, L2 + .4, W2], zg, ze - .05, tin(0x9c3f2e), tin(0x2a6a41));   /* el restaurante */
      cuerpo(cj, su < 0 ? [L2 - 5, sv < 0 ? -W2 : W2 - 5, L2 + .4, sv < 0 ? -W2 + 5 : W2] : [-L2 - .4, sv < 0 ? -W2 : W2 - 5, -L2 + 5, sv < 0 ? -W2 + 5 : W2], zg, zg + 2.7, [.95, .95, .93]);   /* el cuarto blanco de la esquina del patio */
      /* mesas y sillas plásticas blancas bajo la nave */
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const q = cj.pt(-su * (i * 3.4 - 2.5), (j - .5) * 5.5); box(Om.parts, q, zg + .78, 1.7, .8, .05, [cj.ux, cj.uy], mBlanco, false); for (const e of [-.55, .55]) { cyl(Om.parts, cj.pt(-su * (i * 3.4 - 2.5) + e, (j - .5) * 5.5), zg + .1, .03, .03, .68, mBlanco, 4, false); for (const f of [-.75, .75]) box(Om.parts, cj.pt(-su * (i * 3.4 - 2.5) + e, (j - .5) * 5.5 + f), zg + .1, .42, .42, .45, [cj.ux, cj.uy], mBlanco, false); } }
      /* la taquilla, en el ala de la carrera 24: aviso de bienvenida y ventanilla hacia la calle */
      K.rotulo(Bc, A, 'bienvenidos', [5231 - .579 * .2, 4740.3 - .816 * .2], [-.579, -.816], 3.4, .8, zg + 2.1); K.rotulo(Bc, A, 'vent', [5231.4 - .579 * .2, 4740 - .816 * .2], [-.579, -.816], 1.3, 1, zg + .9);
      { const Q = [[5233.9, 4738.3], [5230.4, 4740.7], [5228.3, 4742.3], [5229.7, 4744.9], [5233.6, 4742.6], [5236.3, 4740.9]]; for (let k = 0; k < Q.length; k++) { const a2 = Q[k], b2 = Q[(k + 1) % Q.length], l = dist(a2, b2); Bw.quad(p3(a2, zg - .6), p3(b2, zg - .6), p3(b2, ze), p3(a2, ze), [0, 0, l / 3, 0, l / 3, 1, 0, 1], [.95, .95, .93]); } }
      LPRA.salon = { c: [cj.cx, cj.cy], L: cj.L, W: cj.W, alero: ze - zg, cumbrera: zr - zg }; }
    else if (sp.q) { for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], m = Math.max(1, Math.round(dist(a, b) / 4)); for (let i = 0; i < m; i++) { const p = mix(a, b, i / m), q = [lerp(p[0], cj.cx, .04), lerp(p[1], cj.cy, .04)]; cyl(O.parts, q, zt(q) - .2, .08, .08, ze - zt(q) + .2, sp.r === 'gris' ? mPoste : mMadera, 6); } }
      O.tapa(P, null, zg + .1, O.S.con, 2, cj); if (cj.L * cj.W > 55) box(Om.parts, [cj.cx, cj.cy], zg + .1, Math.min(3, cj.L - 3), Math.min(1.2, cj.W - 3), 1, [cj.ux, cj.uy], mHorm); }
    else { const col = sp.c || [.9, .88, .82], mur = c.id === MURAL; let lmax = 0, kmax = 0; for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], l = dist(a, b); if (l > lmax) { lmax = l; kmax = k; } Bw.quad(p3(a, zg - 1), p3(b, zg - 1), p3(b, ze), p3(a, ze), [0, (zg - 1) / 3, l / 3, (zg - 1) / 3, l / 3, ze / 3, 0, ze / 3], col); }
      if (mur) { /* la tapia de la entrada: murales hacia la carrera 24 y dos portones negros de lado a lado */
        for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], l = dist(a, b); if (l < 9) continue; const m = mix(a, b, .5), fuera = dlinea(m[0] + (b[1] - a[1]) / l, m[1] - (b[0] - a[0]) / l, BO, false) < dlinea(m[0], m[1], BO, false), np = Math.floor((l - 7.2) / 3.6);
          for (const t of [.12, .3]) vano(mix(a, b, fuera ? t : 1 - t - 3 / l), mix(a, b, (fuera ? t : 1 - t - 3 / l) + 3 / l), zg, 'porton', 2.8, 2.4, .05);
          if (fuera) for (let i = 0; i < np; i++) { const t0 = .46 + i * 3.6 / l; if (t0 + 3.6 / l > .995) break; vano(mix(a, b, t0), mix(a, b, t0 + 3.6 / l), zg, i & 1 ? 'mural2' : 'mural1', 3.5, 1.9, .35); } } }
      else for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], l = dist(a, b); if (l < 2.6) continue; const m = Math.max(1, Math.floor(l / 3.4)); for (let i = 0; i < m; i++) { const p = mix(a, b, (i + .12) / m), q = mix(a, b, (i + .88) / m); if (k === kmax && i === (m >> 1)) vano(p, q, zg, 'puerta', 1.1, 2.1, .1); else vano(p, q, zg, 'vent', 1.3, 1.2, 1); } }
      if (sp.n === 'tanque') cyl(O.parts, [cj.cx, cj.cy], zr, 1.1, 1.1, 2.2, mTanque, 12); }
    LPRA.casas++; }

  /* 7. el puente cubierto (visto en fotoesferas de 2017 y 2019): estructura de acero —pies derechos amarillos, vigas y pasamanos
     azules, barandas de barrotes blancos—, piso de concreto sobre pilotes y cubierta de lámina a dos aguas */
  { const c = casa(PUENTE), cj = caja(cc(c.P)), L2 = cj.L / 2 + 1.5, W2 = Math.max(1.5, cj.W / 2), zd = 1437.2 + OFF, zr = c.z + OFF, zeb = zr - .75, g = O.parts, q = (u, v, z) => p3(cj.pt(u, v), z), Bt = O.buf(mTabla), Bd = O.buf(mDeck), mTp = O.T.met.clone(), Bj = O.buf(mTp), Bb = O.buf(mBaranda, false); mTp.color.set(0x8d93b8); mTp.side = DS;
    Bd.quad(q(-L2, -W2, zd), q(L2, -W2, zd), q(L2, W2, zd), q(-L2, W2, zd), [0, 0, L2 * 2 / 1.2, 0, L2 * 2 / 1.2, W2 * 2 / 1.2, 0, W2 * 2 / 1.2]); Bd.quad(q(-L2, W2, zd - .18), q(L2, W2, zd - .18), q(L2, -W2, zd - .18), q(-L2, -W2, zd - .18));
    for (const s of [-1, 1]) { beam(g, q(-L2, s * W2, zd - .12), q(L2, s * W2, zd - .12), .14, .24, mAzulP); beam(g, q(-L2, s * W2, zd + 1.02), q(L2, s * W2, zd + 1.02), .09, .09, mAzulP, false); beam(g, q(-L2, s * W2, zeb), q(L2, s * W2, zeb), .1, .12, mAzulP);
      Bb.quad(q(-L2, s * W2, zd), q(L2, s * W2, zd), q(L2, s * W2, zd + 1), q(-L2, s * W2, zd + 1), [0, 0, L2 * 2 / 1.5, 0, L2 * 2 / 1.5, 1, 0, 1]);
      Bj.quad(q(-L2 - .4, 0, zr), q(L2 + .4, 0, zr), q(L2 + .4, s * (W2 + .5), zeb - .1), q(-L2 - .4, s * (W2 + .5), zeb - .1), s > 0 ? [0, 0, L2 / 1.2, 0, L2 / 1.2, 1, 0, 1] : [L2 / 1.2, 0, 0, 0, 0, 1, L2 / 1.2, 1]); }
    const np = Math.round(L2 * 2 / 3.2); for (let k = 0; k <= np; k++) { const u = lerp(-L2 + .2, L2 - .2, k / np); for (const s of [-1, 1]) { const p = cj.pt(u, s * W2), zb = Math.min(suelo(p[0], p[1]), zd) - .4; cyl(g, p, zb, .11, .11, zd - zb, mHorm, 6); box(g, p, zd, .1, .1, zeb - zd, [cj.ux, cj.uy], mAmar); } beam(g, q(u, -W2, zeb), q(u, W2, zeb), .06, .08, mAzulP, false); }
    beam(g, q(-L2, 0, zr - .06), q(L2, 0, zr - .06), .08, .1, mAzulP, false); LUCES.push([cj.cx, cj.cy, zd, 7]); for (const u of [-L2 * .6, 0, L2 * .6]) box(g, cj.pt(u, 0), zeb - .12, .5, .16, .1, [cj.ux, cj.uy], O.M.luz, false);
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

  /* 9. el cerramiento (vista de calle de 2024): malla sobre zócalo de ladrillo en la carrera 24 y la diagonal 25; malla sola hacia los
     caminos de tierra. No hay portada: se entra por los dos portones de la tapia de murales, al fondo de un atrio de concreto donde
     parquean las motos; la tapia y el ala de la taquilla cierran ese tramo */
  { const ATRIO = cc([[5241.3, 4713.8], [5247.2, 4710.7], [5243.3, 4719.3], [5241.3, 4720.8], [5233.9, 4737.2], [5230.4, 4740.7], [5228.3, 4742.3], [5219.5, 4743], [5230.2, 4734.4]]), ENT = [5237.6, 4729];
    const borde = PQ.concat([PQ[0]]), enReja = (a, b) => { const m = mix(a, b, .5); return m[1] > YS + 3 && (dlinea(m[0], m[1], BO, false) < 1 || dlinea(m[0], m[1], BN, false) < 1 || m[0] < 5160); }, c0 = centro(PQ);
    const pin = P => P.map(v => { const l = Math.hypot(c0[0] - v[0], c0[1] - v[1]); return [v[0] + (c0[0] - v[0]) / l * .35, v[1] + (c0[1] - v[1]) / l * .35]; });
    for (let k = 0; k < borde.length - 1; k++) { const a = borde[k], b = borde[k + 1]; if (a[1] < YS + 1 && b[1] < YS + 1) continue; const n = Math.max(1, Math.ceil(dist(a, b) / 6));
      for (let i = 0; i < n; i++) { const p = mix(a, b, i / n), q = mix(a, b, (i + 1) / n), m = mix(p, q, .5); if (m[1] > 4713.6 && m[1] < 4743.2 && dlinea(m[0], m[1], BO, false) < 1.5) continue; const S = pin([p, q]);
        if (enReja(p, q)) K.valla(O.buf(mReja, false), S, 2.6, 2.6, zt); else K.valla(O.buf(mMalla, false), S, 2.1, 2.5, zt); } }
    K.valla(O.buf(mReja, false), [ATRIO[0], ATRIO[1]].sort((a, b) => a[0] - b[0]), 2.6, 2.6, zt); K.valla(O.buf(mReja, false), [[5219.5, 4743], [5228.3, 4742.3]], 2.6, 2.6, zt);
    O.losa(ATRIO, null, .07, mPlaya, 1.2, null, 3); LUCES.push([ENT[0] - 3, ENT[1] - 1.5, zt(ENT), 9]); LPRA.entrada = ENT;
    /* motos en batería contra la tapia y el cartel blanco de bienvenida, por dentro de la malla */
    for (let k = 0; k < 7; k++) { const p = mix([5241.6, 4717.6], [5234.6, 4733.2], k / 6), z = zt(p), dir = [.884, .468]; box(Om.parts, p, z + .3, 1.5, .28, .5, dir, k % 3 ? mNegro : k & 1 ? mRojo : mAzul, false); for (const e of [-.62, .62]) box(Om.parts, [p[0] + dir[0] * e, p[1] + dir[1] * e], z, .5, .1, .5, dir, mNegro, false); }
    { const c = [5213.4, 4762.4], n = [-.908, -.418], z = zt(c), t = [-n[1], n[0]]; for (const e of [-1.45, 1.45]) cyl(O.parts, [c[0] + t[0] * e, c[1] + t[1] * e], z - .2, .05, .05, 3.6, mPoste, 6, false); K.rotulo(Bc, A, 'cartel', [c[0] + n[0] * .06, c[1] + n[1] * .06], n, 3.2, 2.2, z + 1.2); box(O.parts, c, z + 1.2, .04, 3.2, 2.2, n, mBlanco, false); } }
  /* el patio de concreto entre la tapia y el salón, donde parquean los carros, y la terraza del restaurante (placas del IGAC) */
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
    /* gimnasio al aire libre (vista de calle de 2024 y fotoesfera de 2019): máquinas amarillas y verdes en el prado entre la carrera 24 y
       la orilla, al norte de la entrada */
    LPRA.gimnasio = 0; for (let k = 0; k < 9; k++) { const p = mix([5226, 4759], [5214, 4786], k / 8); p[0] += (k & 1 ? 2.6 : -1.2); if (!libre(p[0], p[1], 1)) continue; const z = zt(p), h = 1.5 + (k % 3) * .35, d = [.908, .418], q = [p[0] + d[0] * 1.3, p[1] + d[1] * 1.3], ma = k & 1 ? mAmar : mVerde, mb = k & 1 ? mVerde : mAmar;
      cyl(g, p, z, .06, .06, h, ma, 6); cyl(g, q, z, .06, .06, h, ma, 6); beam(g, p3(p, z + h - .05), p3(q, z + h - .05), .06, .06, mb, false); if (k % 3 === 0) box(g, mix(p, q, .5), z + .45, 1, .4, .06, d, mb, false); else beam(g, p3(mix(p, q, .5), z + h - .05), p3([mix(p, q, .5)[0] - d[1] * .8, mix(p, q, .5)[1] + d[0] * .8], z + .4), .05, .05, mb, false); LPRA.gimnasio++; }
    /* bancas a lo largo de los senderos; el alumbrado es de postes altos de brazo, como los de la calle (fotoesferas de 2019) */
    let sb = 0; for (const s of SENDAS) { if (s.k !== 'senda') continue; for (let k = 1; k < s.P.length; k++) { const a = s.P[k - 1], b = s.P[k], l = dist(a, b); if (l < .5) continue; const t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      for (let u = 0; u < l; u += 2) { sb += 2; const c = [a[0] + t[0] * u, a[1] + t[1] * u]; if (sb % 24 === 0) { const sd = (sb / 24) & 1 ? 1 : -1, p = [c[0] - t[1] * sd * (s.hw + .7), c[1] + t[0] * sd * (s.hw + .7)]; if (libre(p[0], p[1], .4)) { const z = zt(p); box(g, p, z + .38, 1.6, .45, .08, t, mMadera); for (const e of [-.6, .6]) box(g, [p[0] + t[0] * e, p[1] + t[1] * e], z, .12, .4, .38, t, mHorm); LPRA.bancas++; } }
        if (sb % 34 === 0) { const p = [c[0] + t[1] * (s.hw + .5), c[1] - t[0] * (s.hw + .5)]; if (libre(p[0], p[1], .3) && LUCES.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > 24)) { K.luminaria(p, zt(p), [-t[1], t[0]], 7.5, 1.3, mPoste); LUCES.push([p[0] - t[1] * 1.3, p[1] + t[0] * 1.3, zt(p), 10]); LPRA.faroles++; } } } } }
    /* reflectores de la cancha de arena y de la pista */
    { const cj = caja(cc(ARENA.P)); for (const [u, v] of [[-.3, 1], [.3, 1], [-.3, -1], [.3, -1]]) { const p = cj.pt(u * cj.L, v * (cj.W / 2 + 2.2)), z = zt(p), d = [-v * -cj.uy, -v * cj.ux]; K.luminaria(p, z, [d[0], d[1]], 11, 1.2, mPoste); LUCES.push([p[0] + d[0] * 7, p[1] + d[1] * 7, zt(cj.pt(u * cj.L, 0)), 16]); LPRA.faroles++; } } }

  /* 11. el barrio de alrededor (vista de calle de 2024): casas pegadas de dos y tres pisos, alguna de cuatro o cinco, de pañete de color,
     ladrillo a la vista o enchape, con balcones y rejas; cubiertas de losa, fibrocemento y teja. La planta, de OpenStreetMap; los pisos,
     de la cota de cubierta del IGAC, con un piso más en la mitad de ellas (la cartografía es anterior a lo que hoy se ve) */
  { const PAL = [0xe9e4d6, 0xd9c9a0, 0xb9b9b4, 0xe3c27a, 0xc98a6e, 0xa9c7b6, 0xf1efe8, 0x9fb2cf, 0xd6a183, 0xcfcf9d, 0xe8d6a2, 0xb79b84, 0xe9e4d6, 0xdcdad2].map(tin);
    const T = O.T; if (!T.losaLP) { T.losaLP = T.losa.clone(); T.losaLP.color.set(0x8d8b84); T.tejaLP = T.teja.clone(); T.tejaLP.color.set(0xb89f92); T.fibLP = T.fib.clone(); T.fibLP.color.set(0xc9c4bc); }
    for (const b of LPRA.barrio || []) { const Rb = rnd(b.i * 7919 + 17), u = Rb(), v = Rb(), w = Rb(), cj = caja(b.P), A0 = areaP(b.P), rect = A0 > .82 * cj.L * cj.W;
      const n = clamp((b.n || 2) + (v < .5 ? 1 : 0), 1, 6), e = n >= 4 ? (u < .6 ? 'apt' : 'res') : u < .52 ? 'cas' : u < .72 ? 'lad' : u < .86 ? 'ter' : 'res', col = e === 'cas' || e === 'ter' ? PAL[(w * PAL.length) | 0] : undefined;
      const r = rect && n < 4 && w < .42 ? 'dos' : w < .75 || n >= 4 ? 'losaLP' : 'fibLP';
      O.edificio(b.P, null, { n, e, r, m: r === 'dos' ? (u + w < .9 ? 'tejaLP' : 'fibLP') : undefined, col, pp: .7 }, b.i); } }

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
  { n: 'el patinódromo', ojo: [5372, 4800, ZPI + 6], mira: [5405, 4812, ZPI] }
];
