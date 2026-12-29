/* Parque de las Araucarias (Santa Rosa de Cabal, Risaralda): la plaza principal, entre las calles 12 y 13 y las carreras
   14 y 15, con la basílica menor de Nuestra Señora de las Victorias en su costado sur (araucariasiglesia.js) y las ocho
   manzanas que la rodean. El mapa traía aquí las calles, un prado rayado con árboles sueltos y, alrededor, monte: ni
   una casa en trescientos metros (el empaquetado no tiene edificios en el centro de Santa Rosa, y OpenStreetMap tampoco
   los tiene dibujados al sur de la calle 13).
   · Fuentes. La cartografía 1:1.000 del IGAC no cubre Santa Rosa (ni hay 1:2.000 publicada del municipio). De
     OpenStreetMap (araucariasdata.js, de tools/araucarias.py) salen el marco —el cruce de la calle 12 con la carrera 15
     y el rumbo de la calle 12, 16,9° al norte del oriente—, los ejes de las cuatro calles, el contorno del parque, la
     huella y los ocho pisos del Centro Administrativo Municipal, la huella del teatro, el punto del monumento y los
     locales con nombre de las cuadras vecinas (bancos, hotel, droguería, restaurantes), que llevan su aviso donde
     OpenStreetMap los sitúa. Todo lo demás está medido o contado sobre la foto aérea de Esri (zoom 19, unos 0,3 m por
     píxel), enderezada al marco de las calles.
   · El suelo. El relieve de 30 m trae aquí el bulto de las copas y de los edificios (hasta 12 m de error): la plaza y
     sus cuatro calles van sobre el plano que mejor ajusta al relieve en 300 × 300 m, que baja un 4,6 % de la iglesia
     hacia la calle 13 y casi nada de oriente a occidente; en las manzanas vecinas el plano se funde con el relieve.
   · El parque (medido en la foto aérea, ±1 m): isla de 88 × 86 m entre calzadas; ocho prados entre ocho senderos que
     salen del centro —cuatro por los ejes y cuatro hacia las esquinas—, cuatro prados pequeños en rombo sobre los ejes,
     que abren en Y cada sendero al llegar a la plazoleta central; dos quioscos de teja al norte; y el cinturón de
     árboles en los costados occidental, norte y oriental, abierto hacia la iglesia.
   · Visto en Street View. En Santa Rosa no hay recorrido del coche de Google: son fotoesferas de visitantes dentro de la
     plaza y en el atrio (may. 2019, feb. y jul. 2020, feb., sep. y nov. 2021, ene. 2025) y dos de dron (oct. 2022, ene. 2024). De ahí salen
     el piso de concreto estampado en paños grises y ocres; los setos recortados verde limón y el bordillo rojo de los
     prados; los faroles de columna blanca sobre pedestal rojo y crema; las bancas de hierro negro; el Bolívar ecuestre
     de bronce oscuro en el centro, de perfil a quien viene de la iglesia, con su baranda de balaustres blancos y
     pasamanos rojo; las dos fuentes redondas del colibrí en los prados del sur; y, en el marco, la casa cural, los
     edificios altos de las esquinas de la calle 12, los dos del costado norte y el color de las cubiertas (lámina gris
     y teja parda, casi ninguna losa blanca). La franja salmón que la foto aérea muestra en el costado sur eran toldos
     de fiesta: no se modela.
   · Las araucarias: se sembraron doce hacia 1930 («los doce apóstoles») y una se perdió en un incendio en 1988; quedan
     once. Modelo propio: fuste recto y alto, pisos de ramas en verticilo desde media altura, más cortas hacia la punta,
     con el follaje en cordones a lo largo de cada rama.
   · El marco: ocho manzanas levantadas lote a lote —casas de bahareque de dos pisos, blancas, con corredor de balcones
     de madera pintada y teja de barro, mezcladas con edificios de pañete de tres a ocho pisos y locales en el primer
     piso—, el Centro Administrativo Municipal (ocho pisos, huella de OpenStreetMap), el teatro y los edificios vistos
     en las fotos. Las cuatro calles del marco se rehacen (calzada de losas de concreto, andenes, cebras) y enlazan con
     las del mapa una cuadra más allá. Jeeps Willys en la carrera 15, donde OpenStreetMap marca el paradero.
   Estimado: la pendiente de la plaza; la altura de las araucarias (28 a 36 m, por su sombra comparada con la de las
   torres) y la posición de cada una (se cuentan once repartidas por las masas de copa oscura de tres costados); el
   trazado fino de los prados (los reales tienen bordes festoneados y jardineras redondas) y el sitio de bancas y
   faroles; las medidas del pedestal y las figuras del jinete y de los colibríes (sencillas, no copias); los quioscos;
   y el marco salvo lo dicho: el loteo, los pisos, los colores y las fachadas del resto de las manzanas son un surtido
   verosímil del centro de un pueblo de la colonización antioqueña, no un levantamiento (no hay vistas a pie de calle
   de las calles del marco). */
import * as THREE from 'three';
import { clamp, lerp, smooth } from '../util.js';
import { W, M as MAPA } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { beam, box, cyl } from './victoria.js';
import { Obra, Mascara, dentro, dlinea, areaP, bbox, caja, corrido, rnd, suelo } from './bloques.js';
import { kit } from './plazasol.js';
import { arbol } from './arboles.js';
import { basilica, IGLESIA } from './araucariasiglesia.js';
import { ARA_MARCO, ARA_PLANO, ARA_PARQUE, ARA_CAM, ARA_TEATRO, ARA_LOCALES } from './araucariasdata.js';

export const ARAU = { ready: false, listo: false, group: null, tri: 0, mallas: 0, araucarias: 0, arboles: 0, casas: 0, avisos: 0, ocultos: 0, vias: 0, luces: 0 };

/* ───────── el marco: u por la calle 12 hacia la carrera 14, v hacia la calle 13, desde el cruce de la calle 12 con la carrera 15 ───────── */
const MO = ARA_MARCO.o, EU = ARA_MARCO.u, EV = ARA_MARCO.v;
const Q = (u, v) => [MO[0] + EU[0] * u + EV[0] * v, MO[1] + EU[1] * u + EV[1] * v];
const UV = (x, y) => { const dx = x - MO[0], dy = y - MO[1]; return [dx * EU[0] + dy * EU[1], dx * EV[0] + dy * EV[1]]; };
const R4 = r => [Q(r[0], r[1]), Q(r[2], r[1]), Q(r[2], r[3]), Q(r[0], r[3])];
const PL = P => P.map(p => Q(p[0], p[1]));
const fuera = (u, v, r) => Math.hypot(Math.max(r[0] - u, 0, u - r[2]), Math.max(r[1] - v, 0, v - r[3]));
const enR = (u, v, r) => u > r[0] && u < r[2] && v > r[1] && v < r[3];
const plano = (x, y) => ARA_PLANO.z0 + ARA_PLANO.gx * (x - ARA_PLANO.x0) + ARA_PLANO.gy * (y - ARA_PLANO.y0);
const ccw = P => (areaP(P) > 0 ? P : P.slice().reverse());
/* PAV: lo que se pavimenta aquí (el parque, sus cuatro calles y los cuatro cruces) · GAN: hasta dónde se apartan los andenes del mapa
   · ZONA: las nueve manzanas · HV: media calzada · PAR: del eje de la calle al paramento */
const PAV = [-10, -10, 105.5, 103.5], GAN = [-22.5, -22.5, 118, 116], ZONA = [-96, -96, 189, 189.5], HV = 3.5, PAR = 6.6;
/* ejes de las cuatro calles (OpenStreetMap): carrera 15 (u según v), carrera 14, calle 12 (v según u) y calle 13 */
const uW = v => (v >= 0 ? -1.1 * v / 92.8 : 2.6 * v / 98.9), uE = v => (v >= 0 ? 95.3 - 1.3 * v / 93.4 : 95.3 - .5 * v / 22.7), vS = () => 0, vN = u => 92.8 + .6 * (u + 1.1) / 95.1;
/* alturas sobre el relieve: calzada, andén y plaza, prado */
const DV = .14, DA = .3, DP = .35;
/* la plaza: centro, semiejes de los prados, senderos y rombos */
const CU = 49.8, CV = 42.3, SA = 29, SB = 27.5, HS = 1.7, HSS = 4.3, HD = 1.9, RC = 10.5, RA = 4.5, RW = 4, GAP = 2.6;

function redondea(P, r, n) { const out = [], m = P.length; for (let k = 0; k < m; k++) { const a = P[(k + m - 1) % m], b = P[k], c = P[(k + 1) % m], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), p = [b[0] + (a[0] - b[0]) * r / la, b[1] + (a[1] - b[1]) * r / la], q = [b[0] + (c[0] - b[0]) * r / lc, b[1] + (c[1] - b[1]) * r / lc];
  for (let i = 0; i <= n; i++) { const t = i / n, s = 1 - t; out.push([s * s * p[0] + 2 * s * t * b[0] + t * t * q[0], s * s * p[1] + 2 * s * t * b[1] + t * t * q[1]]); } } return out; }
/* la parte de P con nx·x + ny·y ≥ c */
function corta(P, nx, ny, c) { const out = []; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], da = nx * a[0] + ny * a[1] - c, db = nx * b[0] + ny * b[1] - c; if (da >= 0) out.push(a); if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return out; }

/* la isla del parque (de bordillo a bordillo) y sus prados, en el marco */
const ISLA = redondea([[uW(HV) + HV, HV], [uE(HV) - HV, HV], [uE(89.8) - HV, vN(90.5) - HV], [uW(89.2) + HV, vN(2.5) - HV]], 3.2, 5);
function prados() {
  const L = [], hy = Math.hypot(SA, SB), nr = Math.hypot(RA, RW);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const hp = sy < 0 ? HSS : HS;
    /* el que toca el sendero del eje norte-sur y el que toca el del eje oriente-occidente */
    let A = [[hp, 0], [SA, 0], [SA, SB], [hp, SB]]; A = corta(A, -SB / hy, SA / hy, HD); A = corta(A, RA / nr, RW / nr, RA * (RC + RA) / nr + GAP);
    let B = [[0, HS], [SA, HS], [SA, SB], [0, SB]]; B = corta(B, SB / hy, -SA / hy, HD); B = corta(B, RW / nr, RA / nr, RW * (RC + RA) / nr + GAP);
    for (const P of [A, B]) if (P.length > 2) L.push(ccw(P.map(p => [CU + sx * p[0], CV + sy * p[1]])));
  }
  for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) L.push(ccw([[CU + dx * (RC + RA), CV + dy * (RC + RA)], [CU + dx * RC - dy * RW, CV + dy * RC + dx * RW], [CU + dx * (RC - RA), CV + dy * (RC - RA)], [CU + dx * RC + dy * RW, CV + dy * RC - dx * RW]]));
  return L;
}
const PRADOS = prados();
/* las once araucarias (u, v, altura, giro) y los árboles menores del cinturón */
const ARAUC = [[11.6, 19.5, 33, .3], [11.9, 38.2, 35.5, 1.7], [11.4, 57.2, 31, 2.9], [11.8, 75.6, 34, 4.4], [26.5, 81.6, 36, .9], [42.3, 81.2, 30.5, 2.2], [60.4, 81.5, 34.5, 3.6], [76.4, 81, 32, 5.1], [84.4, 62.5, 35, 1.2], [84.7, 42.6, 29, 4], [84.2, 22.4, 33.5, 5.6]];
const MENORES = [[12, 28.8, 7, 'guayacan'], [11.6, 47.6, 8.5, 'ficus'], [12.1, 66.4, 6.5, 'rosado'], [34.4, 82, 8, 'ficus'], [68.3, 81.8, 7.5, 'guayacan'], [84.5, 52.6, 8, 'ficus'], [84.3, 32.4, 6.5, 'rosado'], [84.6, 72.2, 7, 'almendro']];
const JARD = 1.9;   /* media jardinera de cada araucaria */

/* ───────── el relieve: el plano de la plaza, fundido con el terreno en las manzanas vecinas ───────── */
export function padAraucarias() {
  const B = 100, C = [Q(PAV[0] - B, PAV[1] - B), Q(PAV[2] + B, PAV[1] - B), Q(PAV[2] + B, PAV[3] + B), Q(PAV[0] - B, PAV[3] + B)], bb = bbox(C, 2);
  const top = (x, y, z) => { const q = UV(x, y), d = fuera(q[0], q[1], PAV); return d >= B ? z : lerp(z, plano(x, y), 1 - smooth(30, B, d)); };
  /* bajo las losas de este módulo el relieve dibujado queda 35 cm más abajo: su malla de 6 m no asoma entre ellas */
  const cut = (x, y, z) => { const q = UV(x, y), t = top(x, y, z), d = Math.min(q[0] - ZONA[0], ZONA[2] - q[0], q[1] - ZONA[1], ZONA[3] - q[1]); return d <= 0 ? t : t - .35 * smooth(0, 5, d); };
  const pad = { x0: bb[0], y0: bb[1], x1: bb[2], y1: bb[3], calles: true, top, cut };
  (W.pads = W.pads || []).push(pad); ARAU.pad = pad;
}

/* ───────── antes de levantar la ciudad ───────── */
const planta = (p, h, esp, dz) => { const x = Math.round(p[0] * 2) / 2, y = Math.round(p[1] * 2) / 2, ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0), key = Math.round(x * 2) + '_' + Math.round(y * 2);
  W.forceTree = W.forceTree || new Map(); if (!W.forceTree.has(key)) (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); W.forceTree.set(key, { sp: 0, h, m3: 1 });
  arbol(x, y, h, esp, { z: plano(x, y) + dz }); ARAU.arboles++; };
export function prepAraucarias() {
  if (!ARAU.pad || !W.cellPT || !W.bHide) return;
  const Z4 = R4(ZONA), bz = bbox(Z4, 4);
  /* los pocos bloques genéricos de la zona (uno caía sobre el Centro Administrativo): aquí van los de verdad */
  let nh = 0; for (let b = 0; b < W.nb; b++) if (!W.bHide[b] && dentro(W.bCx[b], W.bCy[b], Z4)) { W.bHide[b] = 1; nh++; } ARAU.ocultos = nh;
  /* ni monte ni árboles del mapa en las nueve manzanas */
  { const m = new Mascara(bz[0], bz[1], bz[2], bz[3], 2); m.poli(Z4, 1); m.aplica(); ARAU.mask = m; }
  /* el prado rayado del mapa y sus pedestales: el parque lo tiende este módulo */
  { const P4 = R4(PAV), prev = W.sinZona; W.sinZona = (x, y) => (prev && prev(x, y)) || dentro(x, y, P4); if (MAPA.mon) MAPA.mon = MAPA.mon.filter(e => !dentro(e[1], e[2], P4)); }
  /* las cuatro calles del marco: la calzada dentro de lo pavimentado y los andenes, postes y farolas hasta 12 m más allá
     (los tramos del mapa se parten cada 12 m: un andén que empezara fuera asomaría dentro) */
  const enPav = (x, y) => { const q = UV(x, y); return enR(q[0], q[1], PAV); }, enGan = (x, y) => { const q = UV(x, y); return enR(q[0], q[1], GAN); };
  if (W.ways) for (const P of W.ways) { const n = P.length / 2; if (n < 2 || P.rio) continue; let toca = false;
    for (let k = 0; k < n - 1 && !toca; k++) { const m = Math.max(1, Math.ceil(Math.hypot(P[k * 2 + 2] - P[k * 2], P[k * 2 + 3] - P[k * 2 + 1]) / 5)); for (let i = 0; i <= m && !toca; i++) toca = enGan(lerp(P[k * 2], P[k * 2 + 2], i / m), lerp(P[k * 2 + 1], P[k * 2 + 3], i / m)); }
    if (!toca) continue; ARAU.vias++;
    for (const [nom, f] of [['sinCalzada', enPav], ['sinAnden', enGan], ['sinPoste', enGan], ['sinFarola', enGan]]) { const prev = P[nom]; P[nom] = (x, y) => (prev && prev(x, y)) || f(x, y); } }
  if (W.junc) for (const J of W.junc) if (enGan(J.x, J.y)) J.sinAnden = true;
  if (MAPA.labels) { const c = Q(IGLESIA.uc, IGLESIA.vf - 20); if (!MAPA.labels.some(l => /Victorias/.test(l[0]))) MAPA.labels.push(['Basílica de las Victorias', Math.round(c[0]), Math.round(c[1]), 2]); }
  for (const [u, v, h, esp] of MENORES) planta(Q(u, v), h, esp, DP + .04);
  ARAU.listo = true;
}

/* ───────── texturas ───────── */
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const moteado = (c, R, w, h, n, cols, a) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect(R() * w, R() * h, 1 + R() * (a || 3), 1 + R() * (a || 3)); } };
const manchas = (c, R, w, h, n) => { for (let k = 0; k < n; k++) { c.fillStyle = R() < .5 ? 'rgba(60,56,48,.07)' : 'rgba(235,232,222,.07)'; c.beginPath(); c.ellipse(R() * w, R() * h, 8 + R() * 40, 6 + R() * 26, R() * 3, 0, 6.3); c.fill(); } };
const piso = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .95, metalness: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -12 }, o));
/* calzada de losas de concreto de 3,5 m, con juntas, parches y la huella oscura de las ruedas */
const tVia = () => rep(tex(256, 256, (c, w, h) => { const R = rnd(905); c.fillStyle = '#8d8c86'; c.fillRect(0, 0, w, h); manchas(c, R, w, h, 50); moteado(c, R, w, h, 5000, ['rgba(40,40,38,.1)', 'rgba(230,228,220,.09)'], 2);
  c.fillStyle = 'rgba(45,43,40,.1)'; c.fillRect(w * .18, 0, w * .16, h); c.fillRect(w * .66, 0, w * .16, h); c.fillStyle = 'rgba(30,30,28,.45)'; c.fillRect(0, 0, w, 2); c.fillRect(0, 0, 2, h); c.fillRect(w / 2, 0, 1.5, h); }));
/* andén de baldosa gris de 40 cm */
const tAnden = () => rep(tex(256, 256, (c, w, h) => { const R = rnd(31); c.fillStyle = '#a9a69b'; c.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const g = (R() - .5) * 14; c.fillStyle = `rgb(${172 + g | 0},${168 + g | 0},${156 + g | 0})`; c.fillRect(i * 32 + 1, j * 32 + 1, 30, 30); } manchas(c, R, w, h, 24); moteado(c, R, w, h, 1500, ['rgba(50,48,42,.1)', 'rgba(240,238,228,.08)'], 2); }));
/* piso de la plaza: concreto estampado con dibujo de laja irregular, en paños de 1,6 m que alternan gris y ocre */
const tPlaza = () => rep(tex(512, 512, (c, w, h) => { const R = rnd(77);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { c.fillStyle = (i + j) & 1 ? '#b3a077' : '#9b9a93'; c.fillRect(i * 256, j * 256, 256, 256); }
  manchas(c, R, w, h, 60); moteado(c, R, w, h, 9000, ['rgba(60,54,44,.1)', 'rgba(245,240,226,.08)'], 2);
  /* las juntas de la laja: celdas de Voronoi dibujadas por vecindad */
  const S = []; for (let k = 0; k < 64; k++) S.push([R() * w, R() * h]); const cerca = (x, y) => { let a = 1e9, b = 1e9; for (const p of S) { const dx = Math.abs(x - p[0]), dy = Math.abs(y - p[1]), d = Math.hypot(Math.min(dx, w - dx), Math.min(dy, h - dy)); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; };
  c.fillStyle = 'rgba(52,48,42,.45)'; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (cerca(x, y) < 2.4) c.fillRect(x, y, 1, 1);
  c.fillStyle = 'rgba(60,54,46,.4)'; c.fillRect(0, 0, w, 3); c.fillRect(0, 0, 3, h); c.fillRect(255, 0, 3, h); c.fillRect(0, 255, w, 3); }));
/* seto recortado de duranta, verde limón */
const tSeto = () => rep(tex(128, 128, (c, w, h) => { const R = rnd(313); c.fillStyle = '#6f8c2c'; c.fillRect(0, 0, w, h); for (let k = 0; k < 2600; k++) { c.fillStyle = ['rgba(170,190,66,.5)', 'rgba(58,92,28,.5)', 'rgba(132,164,48,.5)', 'rgba(40,70,22,.45)', 'rgba(196,206,90,.4)'][(R() * 5) | 0]; c.beginPath(); c.arc(R() * w, R() * h, 1 + R() * 2.6, 0, 6.3); c.fill(); } }));
/* baranda de balaustres blancos (se recorta por alfa) */
const tBalaustre = () => { const t = tex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#f2f0e8'; for (let i = 0; i < 4; i++) { const x = i * 32 + 16; c.beginPath(); c.moveTo(x - 5, h); c.lineTo(x - 5, h - 10); c.quadraticCurveTo(x - 13, h - 44, x - 4, h - 78); c.lineTo(x - 4, 0); c.lineTo(x + 4, 0); c.lineTo(x + 4, h - 78); c.quadraticCurveTo(x + 13, h - 44, x + 5, h - 10); c.lineTo(x + 5, h); c.closePath(); c.fill(); c.fillStyle = 'rgba(120,116,104,.35)'; c.fillRect(x + 2, 4, 3, h - 8); c.fillStyle = '#f2f0e8'; } }); t.wrapS = THREE.RepeatWrapping; return t; };
const tPasto = () => rep(tex(256, 256, (c, w, h) => { const R = rnd(733); c.fillStyle = '#427a31'; c.fillRect(0, 0, w, h); for (let k = 0; k < 60; k++) { c.fillStyle = R() < .6 ? 'rgba(30,70,25,.12)' : 'rgba(150,160,80,.1)'; c.beginPath(); c.ellipse(R() * w, R() * h, 6 + R() * 30, 5 + R() * 20, R() * 3, 0, 6.3); c.fill(); }
  for (let k = 0; k < 7000; k++) { c.fillStyle = R() < .5 ? 'rgba(25,60,20,.22)' : 'rgba(150,190,90,.16)'; c.fillRect(R() * w, R() * h, 1, 1 + R() * 3); } }));
const tBase = () => rep(tex(128, 128, (c, w, h) => { const R = rnd(5); c.fillStyle = '#98958c'; c.fillRect(0, 0, w, h); manchas(c, R, w, h, 16); moteado(c, R, w, h, 1500, ['rgba(40,40,36,.12)', 'rgba(235,232,222,.1)'], 2); c.fillStyle = 'rgba(30,30,28,.3)'; c.fillRect(0, 0, w, 1.5); c.fillRect(0, 0, 1.5, h); }));
const tCebra = () => rep(tex(64, 64, (c, w, h) => { c.fillStyle = '#8d8c86'; c.fillRect(0, 0, w, h); c.fillStyle = '#ecebe4'; c.fillRect(6, 0, 30, h); c.fillStyle = 'rgba(90,88,82,.25)'; for (let k = 0; k < 40; k++) c.fillRect(6 + ((k * 37) % 30), (k * 53) % h, 3, 2); }));

/* fachadas del marco: ocho columnas (cuatro colores de carpintería × dos diseños de vano) por cuatro franjas: local, planta
   baja de casa, piso de corredor de balcones y piso de edificio. El muro se pinta blanco y lo tiñe el color de cada casa */
function fachadas() {
  const MAD = ['#8a2f26', '#2c6a41', '#27508a', '#6a4a2c'], AVI = ['#b5332d', '#2f6b4f', '#2a4f86', '#c98f1e'];
  const mk = emi => { const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 1024; const c = cv.getContext('2d'), R = rnd(emi ? 91 : 51), S = 256;
    const P = h => (emi ? '#000' : h), luz = p => (R() < p ? ['#ffcf7a', '#ffe2a8', '#f3c98a', '#e9f0ff'][(R() * 4) | 0] : '#000'), F = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    c.fillStyle = P('#f5f3ed'); c.fillRect(0, 0, 2048, 1024);
    if (!emi) for (let k = 0; k < 9000; k++) { c.fillStyle = R() < .5 ? 'rgba(90,86,74,.045)' : 'rgba(255,255,255,.06)'; c.fillRect(R() * 2048, R() * 1024, 2 + R() * 8, 2 + R() * 14); }
    for (let col = 0; col < 8; col++) { const x = col * S, k = col >> 1, d = col & 1, mad = MAD[k];
      /* franja 0: local. A: vitrina abierta · B: cortina enrollable a medio subir; arriba, la tabla del aviso */
      { const y = 0; F(x + 14, y + 16, S - 28, 46, P(AVI[(k + d) % 4])); if (!emi) { c.fillStyle = 'rgba(255,255,255,.82)'; for (let i = 0; i < 5; i++) c.fillRect(x + 30 + i * 40, y + 30, 26 + (i * 7) % 9, 16); }
        F(x + 14, y + 70, S - 28, S - 70, P('#3a3d40'));
        if (d === 0) { F(x + 20, y + 76, S - 40, S - 82, emi ? luz(.85) : '#27323a'); if (!emi) { c.fillStyle = 'rgba(160,190,205,.22)'; c.fillRect(x + 26, y + 82, 60, S - 96); for (let i = 0; i < 6; i++) { c.fillStyle = ['#b9a27a', '#8e4a3c', '#4f7a8a', '#c9b24a', '#7a8a56', '#a9a9a2'][i]; c.fillRect(x + 30 + i * 33, y + 196 - (i % 3) * 18, 26, 44 + (i % 3) * 18); } F(x + 126, y + 76, 4, S - 82, '#8e9498'); } }
        else { F(x + 20, y + 76, S - 40, 110, P('#a3a8aa')); if (!emi) { c.fillStyle = 'rgba(40,44,46,.3)'; for (let yy = 80; yy < 186; yy += 9) c.fillRect(x + 20, y + yy, S - 40, 2); } F(x + 20, y + 186, S - 40, S - 192, emi ? luz(.6) : '#1f262b'); if (!emi) for (let i = 0; i < 4; i++) { c.fillStyle = ['#9a8a6a', '#6a8a9a', '#a85a4a', '#c0b060'][i]; c.fillRect(x + 34 + i * 48, y + 214, 34, 36); } } }
      /* franja 1: planta baja de casa. A: portón de dos hojas con montante · B: ventana de postigos con reja de madera; zócalo del color de la carpintería */
      { const y = S; F(x, y + 196, S, 60, P(mad)); if (!emi) F(x, y + 196, S, 4, 'rgba(0,0,0,.25)');
        if (d === 0) { F(x + 70, y + 40, 116, S - 40, P('#e9e4d6')); F(x + 78, y + 48, 100, S - 48, P(mad)); if (!emi) { c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x + 127, y + 92, 2, S - 92); c.fillRect(x + 78, y + 88, 100, 3); for (const px of [86, 136]) for (const py of [100, 178]) c.strokeRect(x + px + .5, y + py + .5, 34, 62); } F(x + 84, y + 54, 88, 30, emi ? luz(.35) : '#2d3940'); if (!emi) for (let i = 1; i < 4; i++) F(x + 84 + i * 22, y + 54, 2, 30, mad); }
        else { F(x + 56, y + 62, 144, 124, P('#e9e4d6')); F(x + 64, y + 70, 128, 108, emi ? luz(.4) : '#2b363d'); if (!emi) { F(x + 64, y + 70, 30, 108, mad); F(x + 162, y + 70, 30, 108, mad); c.fillStyle = mad; for (let i = 0; i < 7; i++) c.fillRect(x + 98 + i * 9.4, y + 70, 3, 108); c.fillRect(x + 94, y + 122, 68, 3); F(x + 52, y + 186, 152, 7, '#d9d3c2'); } } }
      /* franja 2: piso alto de casa: puerta-ventana de postigos y corredor corrido de balaustres torneados; arriba, la sombra del alero */
      { const y = 2 * S; F(x, y, S, 12, P('#5a4630')); if (!emi) F(x, y + 12, S, 10, 'rgba(0,0,0,.2)');
        F(x + 78, y + 44, 100, 190, P('#e9e4d6')); F(x + 86, y + 52, 84, 182, P(mad)); F(x + 92, y + 60, 34, 84, emi ? luz(d ? .15 : .5) : d ? mad : '#2b363d'); F(x + 130, y + 60, 34, 84, emi ? luz(d ? .15 : .5) : d ? mad : '#2b363d');
        if (!emi) { c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x + 127, y + 52, 2, 182); if (d) for (let yy = 64; yy < 142; yy += 8) { c.fillRect(x + 92, y + yy, 34, 2); c.fillRect(x + 130, y + yy, 34, 2); } }
        F(x, y + 234, S, 22, P('#4e3d2b')); F(x, y + 152, S, 8, P(mad)); F(x, y + 226, S, 8, P(mad)); c.fillStyle = P(mad); for (let i = 0; i < 16; i++) c.fillRect(x + 4 + i * 16, y + 160, 6, 66); F(x, y + 152, 7, 82, P(mad)); }
      /* franja 3: piso de edificio. A: ventana corrida de aluminio · B: dos ventanas y balcón de antepecho */
      { const y = 3 * S; if (!emi) { F(x, y + 244, S, 12, 'rgba(60,56,48,.22)'); F(x, y, S, 4, 'rgba(0,0,0,.1)'); }
        if (d === 0) { F(x + 30, y + 66, 196, 118, P('#cfd2d2')); F(x + 36, y + 72, 184, 106, emi ? luz(.45) : '#2f3c46'); if (!emi) { F(x + 126, y + 72, 4, 106, '#cfd2d2'); F(x + 80, y + 72, 3, 106, '#cfd2d2'); F(x + 172, y + 72, 3, 106, '#cfd2d2'); c.fillStyle = 'rgba(170,200,215,.2)'; c.fillRect(x + 40, y + 76, 34, 98); F(x + 24, y + 184, 208, 8, '#dedbd0'); } }
        else { for (const wx of [30, 150]) { F(x + wx, y + 60, 76, 128, P('#cfd2d2')); F(x + wx + 5, y + 65, 66, 118, emi ? luz(.4) : '#2f3c46'); if (!emi) F(x + wx + 36, y + 65, 3, 118, '#cfd2d2'); } if (!emi) { F(x + 18, y + 150, 220, 52, '#e4e1d6'); F(x + 18, y + 150, 220, 5, 'rgba(0,0,0,.18)'); F(x + 18, y + 198, 220, 5, 'rgba(0,0,0,.22)'); } else F(x + 18, y + 150, 220, 52, '#000'); } } }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = emi ? 2 : 8; return t; };
  return { map: mk(false), emi: mk(true) };
}

/* avisos de los locales con nombre de OpenStreetMap: una tabla por local */
const MARCA = { BBVA: ['#0a3f8f', '#fff'], Davivienda: ['#d4141a', '#fff'], Bancolombia: ['#fdda24', '#1b1b1b'], 'Banco W': ['#6b2d8f', '#fff'], 'Cruz Verde': ['#1c8a3b', '#fff'], Apostar: ['#f2c500', '#1d3f9a'], WOM: ['#5b1a8b', '#fff'], EMPOCABAL: ['#1f6fb0', '#fff'], ChoriSant: ['#7a1f16', '#f6e7b8'] };
function avisos(L) {
  const n = L.length, cols = 4, rows = Math.ceil(n / cols), cw = 256, ch = 64, PAL = [['#f4f1e6', '#2a2a28'], ['#23334f', '#f2efe4'], ['#7a2b22', '#f6ead0'], ['#2f5a3c', '#f4f1e6'], ['#e9c44a', '#2a2418'], ['#1f1f1f', '#e8c56a']];
  const t = tex(cols * cw, rows * ch, c => { L.forEach((l, i) => { const x = (i % cols) * cw, y = ((i / cols) | 0) * ch, K = MARCA[l[0]] || PAL[i % PAL.length], txt = l[0].replace(/ de Santa Rosa de Cabal| Municipal/g, '').toUpperCase();
    c.fillStyle = K[0]; c.fillRect(x, y, cw, ch); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 3; c.strokeRect(x + 1.5, y + 1.5, cw - 3, ch - 3); c.fillStyle = K[1]; c.textAlign = 'center'; c.textBaseline = 'middle';
    let px = 34; c.font = `700 ${px}px Arial, Helvetica, sans-serif`; while (c.measureText(txt).width > cw - 20 && px > 12) { px -= 2; c.font = `700 ${px}px Arial, Helvetica, sans-serif`; } c.fillText(txt, x + cw / 2, y + ch / 2 + 2); }); });
  return { t, uv: i => { const x = (i % cols) / cols, y = 1 - (((i / cols) | 0) + 1) / rows; return [x + .002, y + .004, x + 1 / cols - .002, y + .004, x + 1 / cols - .002, y + 1 / rows - .004, x + .002, y + 1 / rows - .004]; } };
}

/* ───────── la araucaria ─────────
   Fuste recto de corteza gris pardo; verticilos de cinco o seis ramas desde el 40 % de la altura, que salen casi a nivel, caen un poco y
   vuelven a subir en la punta; cada rama lleva su follaje en dos tarjetas cruzadas (una tendida y otra colgante) con cordones pintados */
function tFollaje() {
  const t = tex(256, 256, (c, w, h) => { const R = rnd(4711); c.clearRect(0, 0, w, h);
    const cordon = (x0, y0, x1, y1, g) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3); for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, r = g * (1 - .45 * t); c.fillStyle = ['#1f4a26', '#2a5b2c', '#17401f', '#356a33', '#234f29'][(R() * 5) | 0]; c.beginPath(); c.arc(x + (R() - .5) * 2, y + (R() - .5) * 2, r * (.7 + R() * .5), 0, 6.3); c.fill(); } };
    /* eje a lo largo de x; ramillas en espina hacia los dos lados, más largas en el medio */
    cordon(0, h / 2, w, h / 2, 9);
    for (let x = 14; x < w - 6; x += 13) { const l = (34 + R() * 52) * (.55 + .45 * Math.sin(Math.min(1, x / w * 1.15) * Math.PI)), a = .5 + R() * .45; for (const s of [-1, 1]) cordon(x, h / 2, x + l * Math.cos(a), h / 2 + s * l * Math.sin(a) * (1 + R() * .2), 6.5); }
    for (let k = 0; k < 500; k++) { c.fillStyle = R() < .5 ? 'rgba(120,160,90,.35)' : 'rgba(10,30,14,.4)'; c.globalCompositeOperation = 'source-atop'; c.fillRect(R() * w, R() * h, 2, 2); } c.globalCompositeOperation = 'source-over'; });
  t.anisotropy = 4; return t;
}
function araucarias(root) {
  const R = rnd(1930), mCor = new THREE.MeshStandardMaterial({ map: rep(tex(64, 128, (c, w, h) => { const Rr = rnd(8); c.fillStyle = '#6a5d50'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 7) { c.fillStyle = 'rgba(35,28,22,.4)'; c.fillRect(0, y + Rr() * 2, w, 1.5 + Rr() * 1.5); } moteado(c, Rr, w, h, 600, ['rgba(30,25,20,.25)', 'rgba(170,160,140,.2)', 'rgba(90,110,80,.18)'], 4); })), roughness: 1, metalness: 0, side: THREE.DoubleSide });
  const mFol = new THREE.MeshStandardMaterial({ map: tFollaje(), alphaTest: .42, side: THREE.DoubleSide, roughness: .95, metalness: 0, vertexColors: true });
  const tp = [], tu = [], ti = [], fp = [], fu = [], fn = [], fc = [], fi = [];
  const tubo = (a, b, ra, rb, seg, v0, v1) => { const o = tp.length / 3, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]) || 1, ax = Math.abs(d[2] / l) > .9 ? [1, 0, 0] : [0, 0, 1];
    let e1 = [d[1] * ax[2] - d[2] * ax[1], d[2] * ax[0] - d[0] * ax[2], d[0] * ax[1] - d[1] * ax[0]]; const l1 = Math.hypot(e1[0], e1[1], e1[2]); e1 = e1.map(x => x / l1); const e2 = [(d[1] * e1[2] - d[2] * e1[1]) / l, (d[2] * e1[0] - d[0] * e1[2]) / l, (d[0] * e1[1] - d[1] * e1[0]) / l];
    for (let k = 0; k <= seg; k++) { const an = k / seg * Math.PI * 2, cs = Math.cos(an), sn = Math.sin(an); for (const [p, r, v] of [[a, ra, v0], [b, rb, v1]]) { tp.push(p[0] + (e1[0] * cs + e2[0] * sn) * r, p[2] + (e1[2] * cs + e2[2] * sn) * r, -(p[1] + (e1[1] * cs + e2[1] * sn) * r)); tu.push(k / seg * 2, v); } }
    for (let k = 0; k < seg; k++) { const i = o + k * 2; ti.push(i, i + 2, i + 1, i + 1, i + 2, i + 3); } };
  const tarjeta = (a, b, lat, w0, w1, tinte, nrm) => { const o = fp.length / 3; for (const [p, w, u] of [[a, w0, 0], [b, w1, 1]]) for (const s of [-1, 1]) { fp.push(p[0] + lat[0] * w * s, p[2] + lat[2] * w * s, -(p[1] + lat[1] * w * s)); fu.push(u, .5 + s * .5); fn.push(nrm[0], nrm[2], -nrm[1]); fc.push(tinte[0], tinte[1], tinte[2]); } fi.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); };
  for (const [u, v, H, giro] of ARAUC) {
    const p = Q(u, v), z0 = plano(p[0], p[1]) + DP, ix = (R() - .5) * .012, iy = (R() - .5) * .012, eje = t => [p[0] + ix * H * t, p[1] + iy * H * t, z0 + H * t], rad = t => lerp(.52, .09, Math.pow(t, .85)) * H / 33;
    for (let k = 0; k < 9; k++) tubo(eje(k / 9), eje((k + 1) / 9), rad(k / 9), rad((k + 1) / 9), 9, k * H / 9 / 2.2, (k + 1) * H / 9 / 2.2);
    tubo([p[0], p[1], z0 - .5], eje(0), rad(0) * 1.25, rad(0), 9, 0, .2);
    const h0 = H * (.36 + R() * .06), paso = 1.55 + R() * .2; let w = 0;
    for (let h = h0; h < H - .6; h += paso * (h > H * .8 ? .7 : 1), w++) { const t = (h - h0) / (H - h0), c = eje(h / H), n = t > .85 ? 4 : 5 + ((R() * 2) | 0), L0 = lerp(5.4, 1.5, Math.pow(t, .75)) * (H / 33), a0 = giro + w * 1.9 + R();
      for (let j = 0; j < n; j++) { const an = a0 + j / n * Math.PI * 2 + (R() - .5) * .35, L = L0 * (.82 + R() * .3), dx = Math.cos(an), dy = Math.sin(an), cae = (1 - t) * .16 + .03, tinte = [.78 + R() * .22, .8 + R() * .2, .78 + R() * .2].map(x => x * lerp(.82, 1.05, t));
        const m = [c[0] + dx * L * .55, c[1] + dy * L * .55, c[2] - L * cae], e = [c[0] + dx * L, c[1] + dy * L, c[2] - L * cae * .6 + L * .1];
        tubo(c, m, .1 * rad(h / H) / .3 + .035, .05, 4, 0, 1); tubo(m, e, .05, .02, 4, 1, 2);
        const i0 = [lerp(c[0], m[0], .45), lerp(c[1], m[1], .45), lerp(c[2], m[2], .45)], lat = [-dy, dx, 0], an2 = [e[0] + dx * .7, e[1] + dy * .7, e[2] + .12], wd = Math.min(2.1, .42 * L + .5);
        tarjeta(i0, an2, lat, wd * .8, wd, tinte, [dx * .35, dy * .35, .9]);
        tarjeta([i0[0], i0[1], i0[2] - .35], [an2[0], an2[1], an2[2] - .25], [0, 0, 1], .75, .6, tinte.map(x => x * .86), [dx * .8, dy * .8, .5]); } }
    /* la punta: un penacho corto hacia arriba */
    { const c = eje(1); for (let j = 0; j < 4; j++) { const an = giro + j * 1.57, dx = Math.cos(an), dy = Math.sin(an); tarjeta([c[0], c[1], c[2] - .9], [c[0] + dx * 1.3, c[1] + dy * 1.3, c[2] + .7], [-dy, dx, 0], .55, .4, [.95, 1, .95], [dx * .3, dy * .3, .9]); } }
    ARAU.araucarias++;
  }
  const gT = new THREE.BufferGeometry(); gT.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); gT.setAttribute('uv', new THREE.Float32BufferAttribute(tu, 2)); gT.setIndex(ti); gT.computeVertexNormals(); gT.computeBoundingSphere();
  const gF = new THREE.BufferGeometry(); gF.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); gF.setAttribute('uv', new THREE.Float32BufferAttribute(fu, 2)); gF.setAttribute('normal', new THREE.Float32BufferAttribute(fn, 3)); gF.setAttribute('color', new THREE.Float32BufferAttribute(fc, 3)); gF.setIndex(fi); gF.computeBoundingSphere();
  const g = new THREE.Group(); g.name = 'araucarias';
  for (const [geo, mat] of [[gT, mCor], [gF, mFol]]) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.lejos = 4500; g.add(m); }
  root.add(g); return (ti.length + fi.length) / 3;
}

/* ───────── las manzanas del marco ─────────
   Cada una: [u0, v0, u1, v1] entre paramentos, su semilla y lo fijo: huecos (lo ocupa otra cosa) y lotes puestos a mano
   { r: [u0, v0, u1, v1], f: frentes ('S', 'E', 'N', 'W'), n: pisos, t: 'casa' | 'edif', c: color, loc: 1 con locales } */
const MANZ = [
  { id: 'S', r: [5.9, -92, 88.9, -PAR], sem: 12, huecos: [[IGLESIA.u0 - .2, IGLESIA.v1 - 1, IGLESIA.u1 + .2, 0]], fijos: [
    /* la casa cural: dos pisos blancos de balcones crema; el cuerpo pegado al templo va retirado, sobre el podio del atrio */
    { r: [5.9, -31, 17.5, -PAR], f: 'NW', n: 2, t: 'edif', c: '#f1eee4', bal: 0xe6d9ae, zinc: 1 }, { r: [17.5, -31, IGLESIA.u0 - .3, IGLESIA.vw - .2], f: 'N', n: 2, t: 'edif', c: '#f1eee4', bal: 0xe6d9ae, dz: IGLESIA.hp - .25, tanque: 1 },
    { r: [IGLESIA.u1 + .3, -44, 65.5, -PAR], f: 'N', n: 3, t: 'edif', c: '#b9b2a8', loc: 1, zinc: 1 },   /* los locales oscuros de tres pisos pegados al templo */
    { r: [65.5, -30, 77.5, -PAR], f: 'N', n: 2, t: 'casa', c: '#f4f1e6', k: 1, loc: 1 }, { r: [77.5, -31, 88.9, -PAR], f: 'NE', n: 3, t: 'edif', c: '#e9dcc0', loc: 1 }] },
  { id: 'N', r: [5.2, 99.6, 87.4, 185], sem: 23, huecos: [], fijos: [
    { r: [5.2, 99.6, 23.6, 123], f: 'SW', n: 4, t: 'edif', c: '#f3f1ec', bal: 0xa9382f, loc: 1 },   /* el edificio blanco de antepechos rojos */
    { r: [23.6, 99.6, 40.2, 124], f: 'S', n: 5, t: 'edif', c: '#ece0b2', bal: 0xe2d6a8, loc: 1 }, { r: [40.2, 99.6, 49.6, 120], f: 'S', n: 2, t: 'casa', c: '#f4f1e6', k: 0, loc: 1 },
    { r: [49.6, 99.6, 62, 122], f: 'S', n: 3, t: 'edif', c: '#ead9d2', loc: 1 }, { r: [62, 99.6, 71.6, 119], f: 'S', n: 2, t: 'casa', c: '#f5f2e8', k: 2, loc: 1 },
    { r: [71.6, 99.6, 79, 121], f: 'S', n: 2, t: 'casa', c: '#f1ecd9', k: 3, loc: 1 }, { r: [79, 99.6, 87.4, 123], f: 'SE', n: 3, t: 'edif', c: '#e3e6ea', loc: 1 }] },
  { id: 'W', r: [-92, 6.3, -7.2, 85.6], sem: 34, huecos: [[-92, 44, -33, 85.6]], fijos: [
    { r: [-72, 63.4, -33.2, 85.6], f: 'N', n: 2, t: 'edif', c: '#ead9a4' },   /* el edificio largo de la calle 13, junto al teatro */
    { r: [-33.2, 62, -7.2, 85.6], f: 'NE', n: 2, t: 'casa', c: '#f4f1e6', k: 1, loc: 1 }, { r: [-31, 49.5, -7.2, 62], f: 'E', n: 2, t: 'casa', c: '#f5f2ea', k: 0, loc: 1 },
    { r: [-30, 39, -7.2, 49.5], f: 'E', n: 2, t: 'casa', c: '#f2eee0', k: 2, loc: 1 }, { r: [-32, 28, -7.2, 39], f: 'E', n: 2, t: 'casa', c: '#f5f3ec', k: 3, loc: 1 },
    { r: [-30, 17.5, -7.2, 28], f: 'E', n: 2, t: 'casa', c: '#f3efe2', k: 0, loc: 1 }, { r: [-31, 6.3, -7.2, 17.5], f: 'SE', n: 2, t: 'casa', c: '#f4f1e6', k: 1, loc: 1 }] },
  { id: 'E', r: [101.6, 6.2, 184.5, 87.2], sem: 45, huecos: [[108.6, 6.2, 148.5, 37]], fijos: [
    { r: [101.6, 6.2, 108.6, 20], f: 'SW', n: 2, t: 'edif', c: '#e6e2d6', loc: 1 }, { r: [101.6, 20, 108.6, 37], f: 'W', n: 2, t: 'edif', c: '#efe9d6', loc: 1 },
    { r: [101.6, 37, 127, 52], f: 'W', n: 2, t: 'casa', c: '#f4f1e6', k: 2, loc: 1 }, { r: [101.6, 52, 126, 87.2], f: 'WN', n: 5, t: 'edif', c: '#f1ead8', bal: 0xa9382f, loc: 1 }] },
  { id: 'SW', r: [-92, -92, -8, -7.8], sem: 56, huecos: [], fijos: [{ r: [-36, -24, -8, -7.8], f: 'NE', n: 7, t: 'edif', c: '#efeee8', bal: 0x2f7f9a, loc: 1 }]   /* el edificio blanco de balcones azul verdoso de la esquina de la carrera 15 */ },
  { id: 'SE', r: [103, -92, 184.5, -7.6], sem: 67, huecos: [], fijos: [{ r: [103, -24, 128, -7.6], f: 'NW', n: 8, t: 'edif', c: '#ebe2c8', bal: 0x4a4a48, loc: 1 }]   /* el edificio crema de balcones curvos de la esquina de la carrera 14 */ },
  { id: 'NW', r: [-92, 99, -9.2, 185], sem: 78, huecos: [], fijos: [{ r: [-34, 99, -9.2, 115], f: 'SE', n: 3, t: 'edif', c: '#e9e2cf', loc: 1 }] },
  { id: 'NE', r: [100.6, 100.6, 184.5, 185], sem: 89, huecos: [], fijos: [{ r: [100.6, 100.6, 124, 118], f: 'SW', n: 3, t: 'edif', c: '#e6e9ec', loc: 1, zinc: 1 }] }
];
const CAL = ['#f5f3ec', '#f4f1e6', '#f2eee0', '#f6f4ee', '#efe9d6', '#f3efe2'], PAN = ['#eeeae0', '#e9dcc0', '#e3e6ea', '#ead9d2', '#efe3c4', '#dfe7dc', '#f0efea', '#e6d2b8', '#d9e2ea', '#f1e2a8'];
const solapa = (a, b) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > .4 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > .4;
/* el loteo de una manzana: cuatro hileras de lotes hacia sus cuatro calles y el corazón de manzana */
function lotea(mz) {
  const R = rnd(mz.sem), [u0, v0, u1, v1] = mz.r, D = Math.min(25, (u1 - u0) / 2 - 4, (v1 - v0) / 2 - 4), L = mz.fijos.map(f => Object.assign({ fijo: 1 }, f)), ocup = mz.huecos.concat(mz.fijos.map(f => f.r));
  const libre = r => !ocup.some(o => solapa(o, r));
  const hilera = (lado, a0, a1, rect, esq0, esq1) => { let a = a0; while (a < a1 - 2.5) { let w = 6.5 + R() * 6.5; if (a1 - (a + w) < 6) w = a1 - a; const b = a + w, fondo = D * (a === a0 || b === a1 ? 1 : .7 + R() * .3), r = rect(a, b, fondo);
    let ok = libre(r); if (!ok) { /* se intenta con medio fondo y, si no, se deja el hueco a lo que lo ocupa */ const r2 = rect(a, b, 7); ok = false; if (libre(r2)) { r.splice(0, 4, ...r2); ok = true; } }
    if (ok) { const alto = R(), casa = R() < .68, n = casa ? (alto < .14 ? 1 : 2) : alto < .5 ? 3 : alto < .78 ? 4 : alto < .94 ? 2 : 5; L.push({ r, f: lado + (a === a0 ? esq0 : '') + (b === a1 ? esq1 : ''), n, t: casa ? 'casa' : 'edif', c: casa ? CAL[(R() * CAL.length) | 0] : PAN[(R() * PAN.length) | 0], k: (R() * 4) | 0, loc: R() < (casa ? .55 : .9) ? 1 : 0, tj: !casa && n < 4 && R() < .3, zinc: R() < (casa ? .42 : n < 5 ? .62 : 0) }); }
    a = b; } };
  hilera('S', u0, u1, (a, b, d) => [a, v0, b, v0 + d], 'W', 'E'); hilera('N', u0, u1, (a, b, d) => [a, v1 - d, b, v1], 'W', 'E');
  hilera('W', v0 + D, v1 - D, (a, b, d) => [u0, a, u0 + d, b], '', ''); hilera('E', v0 + D, v1 - D, (a, b, d) => [u1 - d, a, u1, b], '', '');
  /* el corazón: cuerpos bajos de teja y zinc, con sus patios */
  for (const [a, b, c, d] of [[u0 + D * .82, v0 + D * .8, (u0 + u1) / 2 - 1.5, (v0 + v1) / 2 - 2], [(u0 + u1) / 2 + 1.5, v0 + D * .84, u1 - D * .8, (v0 + v1) / 2 - 1], [u0 + D * .8, (v0 + v1) / 2 + 2, (u0 + u1) / 2 - 2, v1 - D * .82], [(u0 + u1) / 2 + 2, (v0 + v1) / 2 + 1.5, u1 - D * .84, v1 - D * .8]]) { const r = [a, b, c, d]; if (c - a > 5 && d - b > 5 && libre(r)) L.push({ r, f: '', n: R() < .6 ? 1 : 2, t: R() < .7 ? 'casa' : 'edif', c: PAN[(R() * PAN.length) | 0], k: 0, loc: 0, zinc: R() < .6 }); }
  return L;
}

/* ───────── la obra ───────── */
export function buildAraucarias() {
  if (!ARAU.listo) return;
  const O = new Obra('araucarias'), Om = new Obra('muebles-araucarias'), K = kit(O), LUCES = [], DS = THREE.DoubleSide;
  const std = (col, o) => new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: .8, metalness: 0 }, o || {}));
  const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  const zq = (u, v) => { const p = Q(u, v); return suelo(p[0], p[1]); }, P3 = (u, v, z) => { const p = Q(u, v); return [p[0], p[1], z]; }, PZ = (u, v, dz) => { const p = Q(u, v); return [p[0], p[1], suelo(p[0], p[1]) + (dz || 0)]; };
  const ejU = { uv: (x, y) => UV(x, y) }, ejV = { uv: (x, y) => { const q = UV(x, y); return [q[1], q[0]]; } };
  const mVia = piso({ map: tVia() }), mAnden = piso({ map: tAnden() }), mPlaza = piso({ map: tPlaza() }), mPasto = piso({ map: tPasto(), polygonOffsetFactor: -5, polygonOffsetUnits: -15 }), mCebra = piso({ map: tCebra(), polygonOffsetFactor: -5, polygonOffsetUnits: -15 });
  const mBase = new THREE.MeshStandardMaterial({ map: tBase(), roughness: .95, metalness: 0 });

  /* 1. el suelo: la losa de las nueve manzanas (bajo las calles del mapa), la calzada del marco, los andenes y la isla del parque */
  const losa = (P, H, dz, mat, tile, maxL, ej) => O.losa(P, H, dz, mat, ej && !Array.isArray(tile) ? [tile, tile] : tile, null, maxL || 8, ej);
  losa(R4(ZONA), [R4(PAV)], .02, mBase, 3, 7);
  losa(R4(PAV), [PL(ISLA)], DV, mVia, [7, 3.5], 9, ejU);
  const kN = u => vN(u) - HV, kNo = u => vN(u) + HV, x0 = PAV[0], y0 = PAV[1], x1 = PAV[2], y1 = PAV[3];
  const AND = [
    [[x0, y0], [uW(y0) - HV, y0], [uW(-HV) - HV, -HV], [x0, -HV]], [[uW(y0) + HV, y0], [uE(y0) - HV, y0], [uE(-HV) - HV, -HV], [uW(-HV) + HV, -HV]], [[uE(y0) + HV, y0], [x1, y0], [x1, -HV], [uE(-HV) + HV, -HV]],
    [[uE(HV) + HV, HV], [x1, HV], [x1, kN(x1)], [uE(89.9) + HV, kN(97.6)]], [[uE(97) + HV, kNo(97.5)], [x1, kNo(x1)], [x1, y1], [uE(y1) + HV, y1]],
    [[uW(96.3) + HV, kNo(2.5)], [uE(97) - HV, kNo(90.5)], [uE(y1) - HV, y1], [uW(y1) + HV, y1]], [[x0, kNo(x0)], [uW(96.3) - HV, kNo(-4.6)], [uW(y1) - HV, y1], [x0, y1]],
    [[x0, HV], [uW(HV) - HV, HV], [uW(89.2) - HV, kN(-4.6)], [x0, kN(x0)]]];
  const mBord = O.M.hormigon, mBordR = std(0x8e3a33, { roughness: .9 }), bordillo = (P, cerr, z0, z1, th, mat) => { const B = O.buf(mat || mBord), n = P.length; for (let k = 0; k < (cerr ? n : n - 1); k++) { const a = Q(P[k][0], P[k][1]), b = Q(P[(k + 1) % n][0], P[(k + 1) % n][1]); if (Math.hypot(b[0] - a[0], b[1] - a[1]) < .05) continue; const za = suelo(a[0], a[1]), zb = suelo(b[0], b[1]); B.wall(a, b, za + z1, zb + z1, za + z0, zb + z0, th || .16, 1); } };
  for (const P of AND) { losa(PL(P), null, DA, mAnden, 3.2, 8, ejU); bordillo(P, true, DV - .1, DA + .005, .18); }
  /* la isla: andén de borde de baldosa gris y, por dentro, el piso de tableta de la plaza */
  { const dentroI = ccw(ISLA.map(p => [CU + (p[0] - CU) * .93, CV + 1 + (p[1] - CV - 1) * .93])); losa(PL(dentroI), null, DA, mPlaza, [3.2, 3.2], 8, ejU); losa(PL(ISLA), [PL(dentroI)], DA, mAnden, 3.2, 8, ejU); bordillo(ISLA, true, DV - .1, DA + .005, .2); }
  /* cebras en los cuatro cruces */
  for (const v of [HV + 1.2, kN(45) - 4.2]) for (const s of [0, 1]) { const ua = s ? uE(v) - HV : uW(v) - HV, ub = s ? uE(v) + HV : uW(v) + HV; losa(PL([[ua, v], [ub, v], [ub, v + 3], [ua, v + 3]]), null, DV + .02, mCebra, [1, 1], 6, ejU); }
  for (const u of [HV + 1.4, uE(45) - HV - 4.4]) for (const s of [0, 1]) { const va = s ? kN(u) : -HV, vb = s ? kNo(u) : HV; losa(PL([[u, va], [u + 3, va], [u + 3, vb], [u, vb]]), null, DV + .02, mCebra, [1, 1], 6, ejV); }

  /* 2. los prados, con su bordillo rojo y su seto recortado de duranta a todo el contorno, y las jardineras de las araucarias */
  { const mSeto = new THREE.MeshStandardMaterial({ map: tSeto(), roughness: 1, metalness: 0 }), BS = O.buf(mSeto), HSE = .62;
    for (const P of PRADOS) { losa(PL(P), null, DP, mPasto, 5, 8); bordillo(P, true, DA - .05, DP + .09, .16, mBordR);
      const S = corrido(P, -.5), n = S.length; for (let k = 0; k < n; k++) { const a = Q(S[k][0], S[k][1]), b = Q(S[(k + 1) % n][0], S[(k + 1) % n][1]), za = suelo(a[0], a[1]) + DP, zb = suelo(b[0], b[1]) + DP; BS.wall(a, b, za + HSE, zb + HSE, za, zb, .62, 1.6); } } }
  for (const [u, v] of ARAUC) { const P = [[u - JARD, v - JARD], [u + JARD, v - JARD], [u + JARD, v + JARD], [u - JARD, v + JARD]]; losa(PL(P), null, DP, mPasto, 5, 8); bordillo(P, true, DA - .05, DP + .13, .18); }
  for (const [u, v] of MENORES) { const P = [[u - 1, v - 1], [u + 1, v - 1], [u + 1, v + 1], [u - 1, v + 1]]; losa(PL(P), null, DP, mPasto, 5, 8); bordillo(P, true, DA - .05, DP + .1, .14); }

  /* 3. el monumento ecuestre a Bolívar (visto en una fotoesfera de nov. 2021): pedestal de piedra gris con placas oscuras y, encima,
     el caballo al paso con la cabeza recogida y el jinete con el sable en alto, en bronce oscuro; alrededor, la baranda ochavada de
     balaustres blancos con pasamanos rojo y pilares crema */
  { const g = Om.parts, c = Q(CU, CV), z = suelo(c[0], c[1]) + DA, mPie = new THREE.MeshStandardMaterial({ map: tBase(), color: 0xa8a8a2, roughness: .9 }), mBr = std(0x34362e, { roughness: .42, metalness: .6 }), mPl = std(0x2c2a26, { roughness: .4, metalness: .5 }), d = [-EU[0], -EU[1]], n = [-EV[0], -EV[1]];   /* el caballo mira a la carrera 15 */
    box(g, c, z, 4.4, 3.2, .22, d, mPie); box(g, c, z + .22, 3.3, 2.2, .5, d, mPie); box(g, c, z + .72, 2.9, 1.8, 2.25, d, mPie); box(g, c, z + 2.97, 3.3, 2.2, .26, d, mPie);
    for (const sg of [-1, 1]) { box(g, [c[0] + n[0] * .92 * sg, c[1] + n[1] * .92 * sg], z + 1.35, 1.3, .05, 1.05, d, mPl, false); box(g, [c[0] + d[0] * 1.47 * sg, c[1] + d[1] * 1.47 * sg], z + 1.45, .05, .8, .85, d, mPl, false); }
    const zc = z + 3.23, at = (a, l, h) => [c[0] + d[0] * a + n[0] * l, c[1] + d[1] * a + n[1] * l, zc + h], UP = new THREE.Vector3(0, 1, 0);
    /* hueso: tronco de cono de a a b · bola: elipsoide alargado según la marcha */
    const hueso = (a, b, ra, rb, seg) => { const A = new THREE.Vector3(a[0], a[2], -a[1]), Bv = new THREE.Vector3(b[0], b[2], -b[1]), m = new THREE.Mesh(new THREE.CylinderGeometry(rb, ra, A.distanceTo(Bv), seg || 7), mBr); m.position.copy(A).add(Bv).multiplyScalar(.5); m.quaternion.setFromUnitVectors(UP, Bv.clone().sub(A).normalize()); m.castShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; g.add(m); };
    const bola = (p, r, sa, sl, sh) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 7), mBr); m.position.set(p[0], p[2], -p[1]); m.scale.set(sa || 1, sh || 1, sl || 1); m.rotation.y = Math.atan2(d[1], d[0]); m.castShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; g.add(m); };
    box(g, c, zc - .02, 2.9, 1.1, .1, d, mBr);
    /* el caballo: tronco, pecho y grupa; cuello arqueado y cabeza recogida; cola; tres patas en tierra y la mano derecha levantada */
    bola(at(0, 0, 1.72), .5, 2.1, .92, 1); bola(at(.72, 0, 1.8), .5, 1, .95, 1.08); bola(at(-.78, 0, 1.78), .52, 1, 1, 1.05);
    hueso(at(.85, 0, 1.95), at(1.28, 0, 2.62), .34, .21, 8); hueso(at(1.24, 0, 2.66), at(1.58, 0, 2.2), .2, .15, 8); hueso(at(1.56, 0, 2.24), at(1.72, 0, 1.92), .15, .1); for (const sg of [-1, 1]) hueso(at(1.2, .1 * sg, 2.72), at(1.16, .13 * sg, 2.92), .05, .02, 4);
    hueso(at(1.02, 0, 2.5), at(.6, 0, 2.2), .1, .16, 5); hueso(at(-1.2, 0, 1.95), at(-1.62, 0, 1.55), .11, .13); hueso(at(-1.62, 0, 1.55), at(-1.66, 0, .75), .13, .05);
    for (const [a, l, P] of [[.78, .24, [[.82, 1.0], [.78, .12]]], [.78, -.24, [[1.25, 1.3], [1.12, .62]]], [-.82, .26, [[-1.0, .95], [-.82, .12]]], [-.82, -.26, [[-.6, .98], [-.7, .12]]]]) { hueso(at(a, l, 1.62), at(P[0][0], l, P[0][1]), .17, .1); hueso(at(P[0][0], l, P[0][1]), at(P[1][0], l, P[1][1]), .09, .065); hueso(at(P[1][0], l, P[1][1]), at(P[1][0] + .1, l, P[1][1] - .1), .09, .11, 6); }
    /* el jinete: muslos y botas, torso, cabeza, el brazo derecho con el sable en alto, el izquierdo a la rienda y la capa a la espalda */
    for (const sg of [-1, 1]) { hueso(at(-.05, .2 * sg, 2.2), at(.3, .47 * sg, 1.82), .15, .12); hueso(at(.3, .47 * sg, 1.82), at(.22, .5 * sg, 1.18), .11, .08); hueso(at(.22, .5 * sg, 1.18), at(.42, .5 * sg, 1.1), .07, .05, 5); }
    hueso(at(-.08, 0, 2.15), at(.02, 0, 2.95), .25, .27, 8); hueso(at(.02, 0, 2.95), at(.04, 0, 3.12), .1, .09, 6); bola(at(.06, 0, 3.26), .15, 1.05, .92, 1.1);
    hueso(at(.02, -.3, 2.88), at(-.1, -.46, 3.22), .09, .075, 6); hueso(at(-.1, -.46, 3.22), at(.12, -.5, 3.6), .07, .055, 6); hueso(at(.12, -.5, 3.6), at(-.5, -.42, 4.5), .022, .012, 4);
    hueso(at(.02, .3, 2.88), at(.3, .32, 2.5), .09, .07, 6); hueso(at(.3, .32, 2.5), at(.62, .12, 2.42), .065, .05, 6); hueso(at(-.14, 0, 2.92), at(-.62, 0, 2.05), .22, .34, 6);
    /* la baranda: ocho paños; los dos del eje norte-sur quedan abiertos */
    { const mBal = new THREE.MeshStandardMaterial({ map: tBalaustre(), alphaTest: .5, side: DS, roughness: .8 }), BB = O.buf(mBal, false), mPil = std(0xe6d59a, { roughness: .85 }), RB = 5.4, V8 = []; for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4; V8.push([c[0] + d[0] * Math.cos(a) * RB + n[0] * Math.sin(a) * RB, c[1] + d[1] * Math.cos(a) * RB + n[1] * Math.sin(a) * RB]); }
      for (let k = 0; k < 8; k++) { const a = V8[k], b = V8[(k + 1) % 8], L = Math.hypot(b[0] - a[0], b[1] - a[1]); box(g, a, z, .34, .34, 1.02, d, mPil); box(g, a, z + 1.02, .42, .42, .1, d, mBordR, false); if (k === 1 || k === 5) continue;
        box(g, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], z, L, .3, .16, [b[0] - a[0], b[1] - a[1]], mBordR, false); box(g, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], z + .8, L, .26, .12, [b[0] - a[0], b[1] - a[1]], mBordR, false);
        BB.quad([a[0], a[1], z + .16], [b[0], b[1], z + .16], [b[0], b[1], z + .8], [a[0], a[1], z + .8], [0, 0, L / 1.7, 0, L / 1.7, 1, 0, 1]); } } }

  /* 4. bancas de hierro negro, faroles de columna blanca estriada sobre pedestal rojo y crema, con su linterna, y canecas */
  const mVerde = std(0x1c1e20, { roughness: .5, metalness: .5 }), mHierro = std(0x1f2326, { roughness: .5, metalness: .5 }), mPedC = std(0xe9dcab, { roughness: .85 }), mCol = std(0xf1efe8, { roughness: .8 });
  const banca = (u, v, du, dv) => { const p = Q(u, v), z = suelo(p[0], p[1]) + DA, l = Math.hypot(du, dv) || 1, f = [(EU[0] * du + EV[0] * dv) / l, (EU[1] * du + EV[1] * dv) / l], d = [-f[1], f[0]];   /* f: hacia donde mira */
    box(Om.parts, [p[0] + f[0] * .05, p[1] + f[1] * .05], z + .42, 1.8, .46, .06, d, mVerde); box(Om.parts, [p[0] - f[0] * .22, p[1] - f[1] * .22], z + .56, 1.8, .06, .4, d, mVerde); for (const s of [-1, 1]) box(Om.parts, [p[0] + d[0] * .75 * s, p[1] + d[1] * .75 * s], z, .06, .5, .44, d, mHierro, false); };
  const farol = (u, v, h, zb, alto) => { const p = Q(u, v), z = zb === undefined ? suelo(p[0], p[1]) + DA : zb, H = h || 3.7, d = [EU[0], EU[1]], k = alto ? 1.35 : 1, g = Om.parts;
    box(g, p, z, .6 * k, .6 * k, .14, d, mBordR); box(g, p, z + .14, .48 * k, .48 * k, .62 * k, d, mPedC); box(g, p, z + .14 + .62 * k, .6 * k, .6 * k, .12, d, mBordR); const zc = z + .26 + .62 * k;
    cyl(g, p, zc, .15 * k, .15 * k, .12, mPedC, 8, false); cyl(g, p, zc + .12, .12 * k, .09 * k, H - (zc - z) - .5, mCol, 8); cyl(g, p, z + H - .38, .09 * k, .17 * k, .1, mPedC, 8, false);
    cyl(g, p, z + H - .28, .1 * k, .17 * k, .34, O.M.luz, 6, false); cyl(g, p, z + H + .06, .24 * k, .04, .16, mHierro, 6, false); LUCES.push([p[0], p[1], z - (zb === undefined ? DA - .07 : .2), 7.5]); ARAU.luces++; };
  /* las dos fuentes de los prados del sur, a los lados del sendero que va a la iglesia: pila redonda de borde blanco y, en el centro,
     un colibrí de colores con las alas abiertas sobre su flor (visto en las fotoesferas de sep. 2021 y ene. 2025) */
  const fuente = (u, v, sx) => { const g = Om.parts, p = Q(u, v), z = suelo(p[0], p[1]) + DP, mAgua = std(0x4f8f9a, { roughness: .15, metalness: .3 }), mAz = std(0x1f7fb5, { roughness: .5, metalness: .2, side: DS }), mTur = std(0x2aa59a, { roughness: .5, metalness: .2 }), mNar = std(0xd9622b, { roughness: .6 }), mTallo = std(0x3d7a35, { roughness: .7 });
    cyl(g, p, z - .1, 3.1, 3.1, .58, mCol, 20); cyl(g, p, z + .44, 2.85, 2.85, .06, mAgua, 20, false); cyl(g, p, z, .45, .3, .9, mCol, 8); cyl(g, p, z + .9, .06, .05, 1.5, mTallo, 6);
    const at = (a, l, h) => [p[0] + EV[0] * a + EU[0] * l * sx, p[1] + EV[1] * a + EU[1] * l * sx, z + h], P = (q) => new THREE.Vector3(q[0], q[2], -q[1]), UP = new THREE.Vector3(0, 1, 0);
    const hueso = (a, b, ra, rb, mat, seg) => { const A = P(a), Bv = P(b), m = new THREE.Mesh(new THREE.CylinderGeometry(rb, ra, A.distanceTo(Bv), seg || 7), mat); m.position.copy(A).add(Bv).multiplyScalar(.5); m.quaternion.setFromUnitVectors(UP, Bv.clone().sub(A).normalize()); m.castShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; g.add(m); };
    /* la flor; el cuerpo erguido, con la cabeza y el pico largo hacia ella; la cola en abanico y las alas abiertas hacia atrás */
    cyl(g, p, z + 2.3, .12, .46, .42, mNar, 8); hueso(at(0, .2, 3.0), at(0, .75, 3.95), .16, .36, mTur, 8); hueso(at(0, .75, 3.95), at(0, .8, 4.45), .36, .24, mTur, 8); hueso(at(0, .8, 4.45), at(0, .62, 4.78), .24, .17, mAz, 8); hueso(at(0, .6, 4.8), at(0, .12, 3.25), .05, .012, mHierro, 4);
    const B = O.buf(mAz), ala = (sg) => { B.tri(at(.25 * sg, .85, 4.3), at(2.5 * sg, 1.9, 5.3), at(1.7 * sg, 1.5, 4.2)); B.tri(at(.25 * sg, .85, 4.3), at(1.7 * sg, 1.5, 4.2), at(.3 * sg, .95, 3.8)); B.tri(at(2.5 * sg, 1.9, 5.3), at(2.7 * sg, 2.2, 4.4), at(1.7 * sg, 1.5, 4.2)); }; ala(1); ala(-1);
    B.tri(at(-.6, 1.25, 2.6), at(.6, 1.25, 2.6), at(0, .55, 3.3)); B.tri(at(-.3, .4, 3.0), at(.3, .4, 3.0), at(0, 1.3, 2.5)); };
  { const hy = Math.hypot(RA, RW);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      /* frente a los rombos, al borde de los prados grandes, mirando al centro */
      banca(CU + sx * (RW / 2 + RA / hy * (GAP - .45)), CV + sy * (RC + RA / 2 + RW / hy * (GAP - .45)), -sx * RA, -sy * RW);
      banca(CU + sx * (RC + RA / 2 + RW / hy * (GAP - .45)), CV + sy * (RW / 2 + RA / hy * (GAP - .45)), -sx * RW, -sy * RA);
      /* al borde exterior de los prados, mirando hacia dentro */
      banca(CU + sx * (SA + .7), CV + sy * 13, -sx, 0); banca(CU + sx * 14, CV + sy * (SB + .7), 0, -sy);
      farol(CU + sx * (SA + 1), CV + sy * (SB + 1)); farol(CU + sx * (SA + 1), CV + sy * 5.5); farol(CU + sx * 7, CV + sy * (SB + 1)); farol(CU + sx * 8.2, CV + sy * 8.2, 3.9); }
    for (const sx of [-1, 1]) fuente(CU + sx * 11.5, CV - 20.5, sx);
    for (const [u, v] of [[CU, CV + RC + RA + 1.1], [CU, CV - RC - RA - 1.1], [CU + RC + RA + 1.1, CV], [CU - RC - RA - 1.1, CV]]) farol(u, v);
    /* faroles del andén de borde */
    for (const v of [8, 30, 52, 74]) { farol(6.3 + uW(v), v, 4.2); farol(uE(v) - 6.4, v, 4.2); } for (const u of [18, 36, 63, 80]) farol(u, 86.4, 4.2);
    const mCan = std(0x3a6b46, { roughness: .6 }); for (const [u, v] of [[CU + 6.5, CV + 2.6], [CU - 6.5, CV - 2.6], [CU + SA + 1.4, CV - 9], [CU - SA - 1.4, CV + 9], [CU - 9, CV + SB + 1.4], [CU + 9, CV + SB + 1.4]]) { const p = Q(u, v); cyl(Om.parts, p, suelo(p[0], p[1]) + DA, .22, .26, .8, mCan, 8); } }

  /* 5. los dos quioscos de teja del norte. (La franja salmón que la foto aérea muestra en el costado sur eran toldos de fiesta: en las
     fotoesferas de sep. 2021 y ene. 2025 ese borde está despejado, con los prados y sus setos hasta el andén) */
  for (const u of [35, 64]) O.kiosco(R4([u - 2.7, 71, u + 2.7, 73.7]), { m: 'teja', h: 2.75, barra: true });

  /* 6. jeeps Willys en el paradero de la carrera 15 y carros arrimados en las otras calles */
  { const g = Om.parts, mNeg = std(0x17191b, { roughness: .8 }), mLona = std(0x2a2d2a, { roughness: .9 }), mCro = std(0xc9ccce, { roughness: .3, metalness: .7 }), COL = [0xb3261e, 0x1f4f9a, 0x2f7a3f, 0xe0b21c, 0xe9e6dc].map(c => std(c, { roughness: .45, metalness: .2 }));
    const willys = (u, v, sent, k) => { const p = Q(u, v), z = suelo(p[0], p[1]) + DV, d = [EV[0] * sent, EV[1] * sent], n = [d[1], -d[0]], at = (a, l) => [p[0] + d[0] * a + n[0] * l, p[1] + d[1] * a + n[1] * l], m = COL[k % COL.length];
      box(g, at(-.25, 0), z + .42, 2.4, 1.5, .5, d, m); box(g, at(1.3, 0), z + .42, .95, 1.15, .5, d, m); for (const s of [-1, 1]) box(g, at(1.25, s * .68), z + .5, .9, .22, .1, d, mNeg, false);
      box(g, at(1.8, 0), z + .5, .06, 1.0, .36, d, mCro, false); box(g, at(.82, 0), z + .92, .05, 1.4, .55, d, mNeg, false); box(g, at(-.5, 0), z + 1.5, 1.95, 1.5, .08, d, mLona); for (const [a, l] of [[.8, .7], [.8, -.7], [-1.42, .7], [-1.42, -.7]]) cyl(g, at(a, l), z + .92, .025, .025, .6, mNeg, 4, false);
      box(g, at(-1.4, 0), z + .9, .06, 1.5, .62, d, mLona, false); box(g, at(1.95, 0), z + .34, .1, 1.5, .12, d, mNeg, false);
      for (const [a, l] of [[1.2, .7], [1.2, -.7], [-.95, .7], [-.95, -.7]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.37, .37, .24, 12), mNeg), q = at(a, l); w.rotation.z = Math.PI / 2; w.rotation.y = Math.atan2(d[1], d[0]) + Math.PI / 2; w.position.set(q[0], z + .37, -q[1]); w.castShadow = true; w.updateMatrix(); w.matrixAutoUpdate = false; g.add(w); }
      { const w = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, .2, 12), mNeg), q = at(-1.58, .2); w.rotation.z = Math.PI / 2; w.rotation.y = Math.atan2(d[1], d[0]); w.position.set(q[0], z + .9, -q[1]); w.updateMatrix(); w.matrixAutoUpdate = false; g.add(w); } };
    let k = 0; for (const v of [40.5, 45.6, 50.7, 55.8, 60.9]) willys(uW(v) - HV + 1.05, v, 1, k++);
    const dU = [EU[0], EU[1]], dV = [EV[0], EV[1]], carro = (u, v, d, i) => { const p = Q(u, v); O.carro([p[0], p[1]], d, i); };   /* van sobre la calzada: O.carro los asienta en el relieve; se suben con la losa */
    ARAU.carros = [[uE(20) + HV - 1.1, 20, dV], [uE(27) + HV - 1.1, 26.2, dV], [uE(58) + HV - 1.1, 58, dV], [uE(70) + HV - 1.1, 70.5, dV], [60, -HV + 1.1, dU], [66.5, -HV + 1.1, dU], [22, kNo(22) - 1.1, dU], [72, kNo(72) - 1.1, dU]]; ARAU.carros.forEach((c, i) => carro(c[0], c[1], c[2], i * 2 + 1)); }

  /* 7. las manzanas del marco */
  const F = fachadas(), mF = new THREE.MeshStandardMaterial({ map: F.map, vertexColors: true, emissive: 0xffffff, emissiveMap: F.emi, emissiveIntensity: 0, roughness: .9, metalness: 0 }); mF.userData.night = 1; TRK.nightMats = (TRK.nightMats || []).concat([mF]);
  const mLiso = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .93, metalness: 0, side: DS }), mTeja = O.T.teja.clone(), mZinc = O.T.fib, mLosa = O.T.losa.clone(), mBalc = new Map();
  mTeja.color.set(0xbcf2ee); mLosa.color.set(0xb9b6ae);   /* la teja de barro vieja del pueblo, parda, y las losas grises de humedad (dron de oct. 2022) */
  const BF = O.buf(mF), BL = O.buf(mLiso), BT = O.buf(mTeja), BZ = O.buf(mZinc), LOTES = [];
  const HG = 3.6, HP = 3.1, VANO = 3.2, ZOC = C('#8f8b82'), MED = C('#cfcac0'), ALE = C('#5a4630');
  const cel = (col, fr) => { const e = .0012, u0 = col / 8 + e, u1 = (col + 1) / 8 - e, v0 = 1 - (fr + 1) / 4 + .002, v1 = 1 - fr / 4 - .002; return [u0, v0, u1, v0, u1, v1, u0, v1]; };
  function casa(lt, sem) {
    const [ua, va, ub, vb] = lt.r, E = [[ua, va], [ub, va], [ub, vb], [ua, vb]], LADO = 'SENW', Rr = rnd(sem * 7919 + 13), col = C(lt.c), n = lt.n, casaT = lt.t === 'casa', fam = lt.k === undefined ? (Rr() * 4) | 0 : lt.k;
    let zmin = 1e9, zf = 0, nf = 0; const Z = E.map(e => zq(e[0], e[1])); for (const z of Z) zmin = Math.min(zmin, z);
    for (let k = 0; k < 4; k++) if (lt.f.includes(LADO[k])) { zf += Z[k] + Z[(k + 1) % 4]; nf += 2; }
    const z0 = (nf ? zf / nf : (Z[0] + Z[1] + Z[2] + Z[3]) / 4) + DA + .12 + (lt.dz || 0), zt = z0 + HG + (n - 1) * HP, pp = casaT ? 0 : .9, puerta = (Rr() * 3) | 0;
    for (let k = 0; k < 4; k++) { const a = E[k], b = E[(k + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), fr = lt.f.includes(LADO[k]), A = (t, z) => P3(lerp(a[0], b[0], t), lerp(a[1], b[1], t), z);
      BL.quad(A(0, zmin - .7), A(1, zmin - .7), A(1, z0), A(0, z0), null, ZOC);
      if (!fr) { BL.quad(A(0, z0), A(1, z0), A(1, zt + pp), A(0, zt + pp), null, lt.f ? MED : col.map(x => x * .9)); continue; }
      const nb = Math.max(1, Math.round(L / VANO));
      for (let i = 0; i < nb; i++) for (let j = 0; j < n; j++) { const h0 = j ? z0 + HG + (j - 1) * HP : z0, h1 = j ? h0 + HP : z0 + HG, d = (i + j + k + sem) & 1;
        const fila = j === 0 ? (lt.loc || !casaT ? (casaT && (i + puerta) % 3 === 0 ? 1 : 0) : 1) : casaT ? 2 : 3, dis = j === 0 && fila === 1 ? ((i + puerta) % 3 === 0 ? 0 : 1) : d;
        BF.quad(A(i / nb, h0), A((i + 1) / nb, h0), A((i + 1) / nb, h1), A(i / nb, h1), cel(fam * 2 + dis, fila), col); }
      if (pp) BL.quad(A(0, zt), A(1, zt), A(1, zt + pp), A(0, zt + pp), null, col.map(x => x * .96)); }
    /* la cubierta: teja a dos aguas con la cumbrera paralela a la calle y alero sobre el andén; losa con antepecho; o zinc */
    if (casaT || lt.zinc || lt.tj) { const alU = lt.f.includes('S') || lt.f.includes('N') || !lt.f, ov = casaT && lt.f ? .85 : .2, B = lt.zinc ? BZ : BT, tile = 2.4, zr = zt + .06;
      const a0 = alU ? va : ua, a1 = alU ? vb : ub, am = (a0 + a1) / 2, l0 = alU ? ua : va, l1 = alU ? ub : vb, rise = Math.min(3.1, (a1 - a0) / 2 * (lt.zinc ? .2 : .42)), o0 = lt.f.includes(alU ? 'S' : 'W') ? ov : .15, o1 = lt.f.includes(alU ? 'N' : 'E') ? ov : .15, k0 = rise / ((a1 - a0) / 2);
      const T = (l, a, z) => (alU ? P3(l, a, z) : P3(a, l, z)), s0 = Math.hypot(am - a0 + o0, rise + o0 * k0) / tile, s1 = Math.hypot(a1 - am + o1, rise + o1 * k0) / tile, la = l0 - .25, lb = l1 + .25;
      const q0 = [T(la, a0 - o0, zr - o0 * k0), T(lb, a0 - o0, zr - o0 * k0), T(lb, am, zr + rise), T(la, am, zr + rise)], q1 = [T(lb, a1 + o1, zr - o1 * k0), T(la, a1 + o1, zr - o1 * k0), T(la, am, zr + rise), T(lb, am, zr + rise)];
      if (alU) { B.quad(q0[0], q0[1], q0[2], q0[3], [la / tile, s0, lb / tile, s0, lb / tile, 0, la / tile, 0]); B.quad(q1[0], q1[1], q1[2], q1[3], [lb / tile, s1, la / tile, s1, la / tile, 0, lb / tile, 0]); }
      else { B.quad(q0[1], q0[0], q0[3], q0[2], [lb / tile, s0, la / tile, s0, la / tile, 0, lb / tile, 0]); B.quad(q1[1], q1[0], q1[3], q1[2], [la / tile, s1, lb / tile, s1, lb / tile, 0, la / tile, 0]); }
      for (const l of [l0, l1]) BL.tri(T(l, a0, zt), T(l, a1, zt), T(l, am, zt + rise), null, col.map(x => x * .93));
      /* el alero de madera, por debajo */
      if (casaT && lt.f) for (const [a, o, sg] of [[a0, o0, -1], [a1, o1, 1]]) if (o > .5) BL.quad(T(la, a + sg * o, zr - o * k0 - .05), T(lb, a + sg * o, zr - o * k0 - .05), T(lb, a, zt - .02), T(la, a, zt - .02), null, ALE); }
    else { const P = R4(lt.r); O.tapa(P, null, zt + .3, mLosa, 8, caja(P)); if (lt.tanque || Rr() < .45) { const q = Q(lerp(ua, ub, .3 + Rr() * .4), lerp(va, vb, .3 + Rr() * .4)); cyl(O.parts, q, zt + .3, .55, .55, 1.3, O.M.oscuro, 10); } }
    /* antepechos de balcón corridos, del color del edificio, en los frentes de los pisos altos */
    if (lt.bal) { let mb = mBalc.get(lt.bal); if (!mb) mBalc.set(lt.bal, mb = std(lt.bal, { roughness: .7 })); for (let k = 0; k < 4; k++) if (lt.f.includes(LADO[k])) { const a = E[k], b = E[(k + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L, pa = Q(a[0], a[1]), pb = Q(b[0], b[1]);
      for (let j = 1; j < n; j++) box(O.parts, Q((a[0] + b[0]) / 2 + nx * .45, (a[1] + b[1]) / 2 + ny * .45), z0 + HG + (j - 1) * HP - .12, L * .62, .9, 1.05, [pb[0] - pa[0], pb[1] - pa[1]], mb); } }
    lt.z0 = z0; LOTES.push(lt); ARAU.casas++;
  }
  MANZ.forEach((mz, i) => lotea(mz).forEach((lt, j) => casa(lt, i * 97 + j)));
  /* el Centro Administrativo Municipal (huella y pisos de OpenStreetMap) y el teatro */
  { const cam = O.edificio(ccw(ARA_CAM.P), [], { n: ARA_CAM.pisos, e: 'bla', r: 'losa' }, 3); O.edificio(ccw(ARA_TEATRO), [], { n: 3, e: 'coz', r: 'cua', m: 'verde', col: [.98, .96, .9] }, 5); ARAU.cam = cam.zT; ARAU.casas += 2; }
  /* avisos: cada local de OpenStreetMap, en el frente del lote que le cae más cerca */
  { const L = ARA_LOCALES.filter(l => l[1] !== 'place_of_worship'), A = avisos(L), mA = new THREE.MeshStandardMaterial({ map: A.t, roughness: .7, metalness: 0 }), BA = O.buf(mA, false);
    L.forEach((l, i) => { const q = UV(l[2], l[3]); let best = null, bd = 14;
      for (const lt of LOTES) { if (!lt.f) continue; const [ua, va, ub, vb] = lt.r; for (const s of lt.f) { const d = s === 'S' ? Math.abs(q[1] - va) : s === 'N' ? Math.abs(q[1] - vb) : s === 'W' ? Math.abs(q[0] - ua) : Math.abs(q[0] - ub), al = s === 'S' || s === 'N', t = al ? q[0] : q[1], t0 = al ? ua : va, t1 = al ? ub : vb, dd = d + Math.max(t0 - t, 0, t - t1) * 2; if (dd < bd) { bd = dd; best = { lt, s, t: clamp(t, t0 + 1.5, t1 - 1.5) }; } } }
      if (!best) return; const { lt, s, t } = best, [ua, va, ub, vb] = lt.r, w = Math.min(2.9, (s === 'S' || s === 'N' ? ub - ua : vb - va) - .4), e = .09, z = lt.z0 + 2.72;
      const a = s === 'S' ? [t - w / 2, va - e] : s === 'N' ? [t + w / 2, vb + e] : s === 'W' ? [ua - e, t + w / 2] : [ub + e, t - w / 2], b = s === 'S' ? [t + w / 2, va - e] : s === 'N' ? [t - w / 2, vb + e] : s === 'W' ? [ua - e, t - w / 2] : [ub + e, t + w / 2];
      BA.quad(P3(a[0], a[1], z), P3(b[0], b[1], z), P3(b[0], b[1], z + .72), P3(a[0], a[1], z + .72), A.uv(i)); ARAU.avisos++; }); }

  /* 8. la basílica */
  basilica(O, Om, { Q, UV, P3, zq, suelo, DA, C, std, LUCES, farol });

  /* 9. de noche: el charco de luz de cada farol */
  K.charcos(LUCES);

  const root = new THREE.Group(); root.name = 'parque-araucarias'; const g = O.fin(), gm = Om.fin();
  g.traverse(o => { if (o.isMesh) o.userData.lejos = 4500; }); gm.traverse(o => { if (o.isMesh) o.userData.lejos = 1400; });
  root.add(g); root.add(gm); const ta = araucarias(root);
  root.traverse(o => { if (o.isMesh) { ARAU.mallas++; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); } });
  G.scene.add(root); ARAU.group = root; ARAU.tri = O.tri + Om.tri + Math.round(ta); ARAU.ready = true;
}
ARAU.datos = () => ({ Q, UV, PAV, ZONA, ISLA, PRADOS, ARAUC, CU, CV, plano });
