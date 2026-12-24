/* Parque Valher (Dosquebradas, barrio Valher: la manzana entre las calles 14 y 15 y las carreras 16B y 17A, a unos 290 m al
   oriente del Makro). El mapa traía una cancha pintada al aire libre, un prado con árboles sueltos y un bloque genérico donde
   está el CAI.
   · Planta de la cartografía 1:1.000 del IGAC (valherdata.js, de tools/valher.py): los dos prados grandes (el del occidente,
     en triángulo, y el del sur), el borde de la plazoleta que rodea la cancha y el bordillo de esquinas redondas de su placa;
     la cubierta de la cancha y el CAI con sus cotas; la gradería del occidente. OpenStreetMap da el sendero del nororiente.
   · El suelo sigue un plano ajustado a 220 cotas de esos bordes (el parque baja unos 0,9 m hacia el norte); el relieve del
     juego, de 30 m, tenía aquí un hoyo de 4 a 5 m en la esquina noroccidental que no existe: la explanada lo rellena y se
     funde con el terreno de alrededor en 24 m, más allá de las calles.
   · Cancha múltiple cubierta (baloncesto y microfútbol) bajo una bóveda de cerchas metálicas blancas que salvan de oriente a
     occidente, con lámina gris, sobre columnas de celosía de cuatro cordones con tornapuntas hacia el alero. Alero a 7,4 m y
     cumbrera a 10 m sobre la placa (IGAC). Gradería de concreto con frentes pintados de amarillo y verde al oriente, bajo la
     cubierta, y otra pequeña al occidente.
   · El CAI Valher de la Policía: caseta gris de bloque con franja de ventanas y losa plana en voladizo, su aviso en letras de
     palo blancas sobre verde y tres astas en la placa del occidente.
   · Parque infantil (columpios, balancín y rodadero sobre un montículo), gimnasio al aire libre verde limón, llantas pintadas
     de amarillo y verde medio enterradas, bancas de concreto pintadas, trampolín, palmas reales y areca, mangos, samán,
     almendros, guayacanes y matas de cayeno junto a la carrera 16B, luminarias altas de brazo y lámparas bajo la cubierta.
   Estimado: la posición y especie de cada árbol (contadas sobre la foto aérea de Esri y Street View), el número y paso de
   columnas y cerchas, la gradería del oriente, los juegos, las luminarias y las bancas. */
import * as THREE from 'three';
import { lerp, smooth } from '../util.js';
import { W, M as MAPA } from '../world.js';
import { G } from './scene.js';
import { tex } from './landmarks.js';
import { beam, box, cyl } from './victoria.js';
import { Obra, Mascara, dentro, dlinea, areaP, centro, bbox, caja, rnd } from './bloques.js';
import { kit } from './plazasol.js';
import { Lienzo, PALO } from './coomnes.js';
import { arbol } from './arboles.js';
import { VAL_PLANO, VAL_PRADO_O, VAL_PRADO_S, VAL_PLAZA, VAL_BORDILLO, VAL_LINEA_N, VAL_LINEA_S, VAL_CUBIERTA, VAL_CAI, VAL_GRADA_O, VAL_SENDEROS } from './valherdata.js';

export const VALH = { ready: false, group: null, tri: 0, mallas: 0, arboles: 0, palmas: 0, ocultos: 0, vias: [], luces: 0, fuera: 0 };

/* ───────── medidas ───────── */
const OFF = -.4;   /* el plano del IGAC, bajado para casar con el relieve del juego en las calles de alrededor */
/* el borde del parque: el canto de los andenes que tiende el juego en las cuatro calles (antihorario desde el suroccidente) */
const PL = [[4261.26, 4418.69], [4339.62, 4411.11], [4345.7, 4480.66], [4266.51, 4489.56]];
/* el bordillo de las cuatro calles: hasta aquí llega el andén del parque, que tiende este módulo */
const PLC = [[4259.34, 4417.07], [4341.25, 4409.14], [4347.65, 4482.26], [4264.85, 4491.56]];
const BB = bbox(PLC, 0), ZS = .22;   /* ZS: el piso del parque sobre la explanada (el andén queda 22 cm sobre la calzada) */
const plano = (x, y) => VAL_PLANO.z0 + VAL_PLANO.gx * (x - VAL_PLANO.x0) + VAL_PLANO.gy * (y - VAL_PLANO.y0) + OFF;
const ccw = P => (areaP(P) > 0 ? P : P.slice().reverse());
/* la cancha: ejes de la cubierta (EU hacia el norte, EV hacia el oriente), centro, largo y ancho */
const CP = VAL_CUBIERTA.P, esq = f => CP.reduce((b, p) => (f(p) < f(b) ? p : b));
const cSO = esq(p => p[0] + p[1]), cNE = esq(p => -p[0] - p[1]), cSE = esq(p => p[1] - p[0]), cNO = esq(p => p[0] - p[1]);
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), uni = (a, b) => { const l = dist(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
const CC = mid(mid(cSO, cNE), mid(cSE, cNO)), EU = uni(mid(cSO, cSE), mid(cNO, cNE)), EV = [EU[1], -EU[0]];
const LC = dist(mid(cSO, cSE), mid(cNO, cNE)), WC = dist(mid(cSO, cNO), mid(cSE, cNE)), L2 = LC / 2, W2 = WC / 2;
const Q = (u, v) => [CC[0] + EU[0] * u + EV[0] * v, CC[1] + EU[1] * u + EV[1] * v];
const UV = (x, y) => { const dx = x - CC[0], dy = y - CC[1]; return [dx * EU[0] + dy * EU[1], dx * EV[0] + dy * EV[1]]; };
const ZC = plano(CC[0], CC[1]);                                    /* la placa de la cancha, plana */
const Z0 = ZC - OFF;                                               /* la misma cota según el IGAC */
const ZE = ZC + VAL_CUBIERTA.alero - Z0, ZK = ZC + VAL_CUBIERTA.cumbre - Z0;
const zArco = v => ZE + (ZK - ZE) * (1 - Math.min(1, (v / W2) ** 2));
const VC = W2 - 2.5, VCAN = -1.3;                                  /* columnas (desde el eje) y eje de la cancha pintada */

/* la cota del piso: el plano; fuera del parque se funde con el relieve */
const nivel = plano;   /* la placa de la cancha sigue también el plano: 1,3 % de caída al norte, como un desagüe (una placa a nivel partía el
   piso en escalones que dejaban ver el terreno por las rendijas) */
const fuera = (x, y) => (dentro(x, y, PLC) ? 0 : dlinea(x, y, PLC, true));
const alto = (x, y, z) => { const t = 1 - smooth(6, 30, fuera(x, y)); return t <= 0 ? z : lerp(z, nivel(x, y), t); };

/* ───────── piezas del suelo ─────────
   Prados del IGAC; el resto, dentro del borde del parque, es concreto: andenes de borde, la diagonal del noroccidente, el
   paseo del sur, la plazoleta que rodea la cancha y la placa. Al norte y al oriente, entre el andén y la plazoleta, una
   franja de prado con árboles; al suroriente, otro prado al lado del sendero que baja a la esquina */
const PRADO_O = ccw(VAL_PRADO_O.P), PRADO_S = ccw(VAL_PRADO_S.P), PLAZA = ccw(VAL_PLAZA.P), BORD = ccw(VAL_BORDILLO.P);
const VERDE = ccw([[4340.2, 4432], [4340.75, 4443.4], [4342.45, 4473.8], [4342.55, 4478.95], [4331.45, 4480.25], [4323.95, 4481.25], [4294.25, 4485.15], [4279.5, 4487.15],
  [4279.5, 4487.75], [4294.2, 4486.1], [4345.3, 4480.35], [4341.1, 4432]]);
const PRADO_SE = ccw([[4332.2, 4419.4], [4337.4, 4412.4], [4339.3, 4412.2], [4340, 4421], [4336.3, 4421.3], [4336.2, 4424.6], [4335, 4425.4], [4335.1, 4426.4], [4336.1, 4427.3], [4336.2, 4429.7], [4331.5, 4430.4], [4331.6, 4428.2], [4331.8, 4423.5]]);
/* la cuña de prado entre la diagonal del noroccidente y el bordillo, y el jardín al noroccidente de la cancha */
const CUNA = ccw([[4289.7, 4472.6], [4290, 4479.4], [4291.4, 4481], [4293.6, 4482.6], [4293.9, 4484.2], [4278.6, 4486.3], [4277.6, 4485.4]]);
const JARDIN = ccw([[4307.9, 4456], [4298.9, 4465.8], [4292.6, 4472.6], [4293, 4475.9], [4293.3, 4477.3], [4294.2, 4478.6], [4295, 4479.3], [4296.6, 4479.6], [4304.4, 4478.4], [4303.3, 4466.2], [4305.6, 4459.2]]);
const PRADOS = [PRADO_O, PRADO_S, VERDE, PRADO_SE, CUNA, JARDIN].map(P => ({ P, bb: bbox(P, 0) }));
const enPrado = (x, y, m) => PRADOS.some(p => x > p.bb[0] && x < p.bb[2] && y > p.bb[1] && y < p.bb[3] && dentro(x, y, p.P) && dlinea(x, y, p.P, true) >= (m || 0));
/* el marco de la foto aérea: s a lo largo de la calle 14, o hacia la calle 15, desde la esquina suroccidental de la manzana */
const S0 = [4258.8, 4417.4], ES = [.99506, -.09926], EO = [.09926, .99506];
const S = (s, o) => [S0[0] + ES[0] * s + EO[0] * o, S0[1] + ES[1] * s + EO[1] * o];
/* el CAI: contorno del IGAC sin el remate de 0,7 m del sur (antihorario desde el suroccidente) y su placa */
const CAIR = [[4267.9, 4440.5], [4275.6, 4439.8], [4276.1, 4445.9], [4268.7, 4446.4]];
const PARQUE_INF = S(22, 40), GIMNASIO = [S(14, 8), S(26.5, 8.6)];

/* ───────── el relieve: el plano del parque, fundido con el terreno de alrededor ───────── */
export function padValher() {
  const pad = { x0: BB[0] - 32, y0: BB[1] - 32, x1: BB[2] + 32, y1: BB[3] + 32, calles: true, top: alto,
    cut: (x, y, z) => { const t = alto(x, y, z); return dentro(x, y, PLC) ? t - .3 * smooth(.1, .6, dlinea(x, y, PLC, true)) : t; } };
  (W.pads = W.pads || []).push(pad); VALH.pad = pad;
}

/* ───────── antes de levantar la ciudad: lo genérico que sobra, los senderos del mapa y la siembra ───────── */
export function prepValher() {
  if (!VALH.pad || !W.cellPT || !W.bHide) return;
  let nh = 0; for (let b = 0; b < W.nb; b++) if (!W.bHide[b] && dentro(W.bCx[b], W.bCy[b], PL)) { W.bHide[b] = 1; nh++; }
  VALH.ocultos = nh;
  /* los senderos peatonales del mapa (por la cancha, la diagonal del noroccidente, la del suroccidente): los tiende este módulo */
  if (W.ways) W.ways.forEach((Q, i) => { const n = Q.length / 2; if (n < 2 || Q.rio || !(Q.cls >= 5)) return;
    for (let k = 0; k < n; k++) if (!dentro(Q[k * 2], Q[k * 2 + 1], PL) && dlinea(Q[k * 2], Q[k * 2 + 1], PL, true) > 8) return;
    Q.park = 1; VALH.vias.push(i); for (const k of ['sinAnden', 'sinPoste', 'sinFarola']) Q[k] = () => true; });
  if (W.junc) for (const J of W.junc) if (dentro(J.x, J.y, PL) && dlinea(J.x, J.y, PL, true) > 2.5) { J.sinAnden = true; J.plano = true; J.lift = -10; }
  { const prev = W.sinZona; W.sinZona = (x, y) => (prev && prev(x, y)) || dentro(x, y, PLC); }
  const m = new Mascara(BB[0] - 4, BB[1] - 4, BB[2] + 4, BB[3] + 4, 2); m.poli(PLC, 1); m.aplica(); VALH.mask = m;
  if (MAPA.labels) { const c = centro(PL), l = MAPA.labels.find(e => e[0] === 'Parque Valher'); if (l) { l[1] = c[0]; l[2] = c[1]; } else MAPA.labels.push(['Parque Valher', Math.round(c[0]), Math.round(c[1]), 2]); }
  siembra();
  VALH.listo = true;
}

const planta = (p, h, esp, o) => { const x = Math.round(p[0] * 2) / 2, y = Math.round(p[1] * 2) / 2, ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0), key = Math.round(x * 2) + '_' + Math.round(y * 2);
  W.forceTree = W.forceTree || new Map(); if (!W.forceTree.has(key)) (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); W.forceTree.set(key, { sp: 0, h, m3: 1 });
  arbol(x, y, h, esp, Object.assign({ z: nivel(x, y) + ZS + .04 }, o || {})); };
function siembra() {
  const R = rnd(1426), libre = (p, r, m) => enPrado(p[0], p[1], m === undefined ? .7 : m) && Math.hypot(p[0] - PARQUE_INF[0], p[1] - PARQUE_INF[1]) > 6.5 && dlinea(p[0], p[1], GIMNASIO, false) > 2.6 && dlinea(p[0], p[1], CAIR, true) > (r || 2.5);
  const pon = (p, h, esp, o, m) => { if (!libre(p, esp === 'flor' ? 1 : 2.5, m)) { VALH.fuera++; (VALH.rechazos = VALH.rechazos || []).push([Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10, esp]); return; } planta(p, h, esp, o); if (esp === 'real' || esp === 'plumosa') VALH.palmas++; else if (esp !== 'flor') VALH.arboles++; };
  /* el prado del occidente: mangos y un ficus grandes al noroccidente, palmas detrás del CAI, almendros y guayacanes */
  pon(S(8, 64), 11.5, 'mango'); pon(S(13, 57), 9, 'mango'); pon(S(7, 46), 8.5, 'ficus'); pon(S(13, 18), 7.5, 'almendro'); pon(S(29, 29), 9, 'mango'); pon(S(21, 26), 8, 'guayacan');
  pon(S(20, 30), 10.5, 'real'); pon(S(19, 29), 9.5, 'real'); pon(S(17, 31), 8, 'plumosa'); pon(S(10, 39), 7, 'plumosa'); pon(S(16, 50), 8, 'mango'); pon(S(10, 62), 9.5, 'ficus'); pon(S(28, 44), 7.5, 'guayacan');
  /* matas de cayeno, altas, junto a la carrera 16B */
  for (const [s, o] of [[6.5, 52], [6.8, 57.5], [6, 41], [7.2, 62]]) pon(S(s, o), 2.4 + R() * .6, 'flor', { ancho: 2.6 });
  /* el prado del sur: el samán de tronco grueso, mangos, almendros, un rosado y dos palmas reales al oriente */
  pon(S(29.5, 5), 13, 'saman'); pon(S(37, 13), 8, 'rosado'); pon(S(55, 4.5), 10, 'mango'); pon(S(52, 13.5), 8, 'almendro'); pon(S(60, 9), 10.5, 'mango'); pon(S(64, 14.5), 13.5, 'real'); pon(S(67, 9.5), 12.5, 'real'); pon(S(33, 9), 7.5, 'ficus');
  /* el prado del suroriente y la franja del oriente y del norte */
  pon(S(74.5, 11), 8.5, 'mango'); pon(S(78.5, 7.5), 6.5, 'almendro');
  { const E = ['almendro', 'mango', 'almendro', 'guayacan', 'mango', 'almendro', 'ficus', 'mango', 'almendro']; let k = 0;
    for (const t of [.06, .17, .28, .39, .5, .61, .72, .84, .95]) pon(enCadena(BORDE_VERDE, t), 6.5 + R() * 2.5, E[k++ % E.length], null, .2); }
  /* la cuña y el jardín del noroccidente de la cancha */
  pon([4283.5, 4483.6], 7.5, 'plumosa'); pon(S(38, 55), 8.5, 'mango'); pon(S(36, 62), 10, 'real'); pon(S(39, 50), 6.5, 'guayacan');
}
/* la línea media de la franja del norte y el oriente, para sembrarla */
const BORDE_VERDE = [[4341.1, 4436], [4341.9, 4452], [4343.6, 4472], [4343.6, 4479.4], [4331.6, 4481], [4316, 4483.2], [4294.4, 4485.6], [4281, 4487.4]];
function enCadena(P, t) { let L = 0; for (let k = 1; k < P.length; k++) L += dist(P[k - 1], P[k]); let s = t * L; for (let k = 1; k < P.length; k++) { const l = dist(P[k - 1], P[k]); if (s <= l) return [lerp(P[k - 1][0], P[k][0], s / l), lerp(P[k - 1][1], P[k][1], s / l)]; s -= l; } return P[P.length - 1]; }

/* ───────── texturas y avisos ───────── */
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
/* lámina ondulada: ocho ondas por vuelta */
/* placas de concreto de 2,5 m, lavadas y con manchas */
const concreto = () => new THREE.MeshStandardMaterial({ map: rep(tex(256, 256, (c, w, h) => { const R = rnd(611); c.fillStyle = '#8e8b83'; c.fillRect(0, 0, w, h); for (let k = 0; k < 40; k++) { c.fillStyle = R() < .5 ? 'rgba(70,66,58,.07)' : 'rgba(230,228,218,.07)'; c.beginPath(); c.ellipse(R() * w, R() * h, 8 + R() * 40, 6 + R() * 26, R() * 3, 0, 6.3); c.fill(); }
  for (let k = 0; k < 4000; k++) { c.fillStyle = R() < .5 ? 'rgba(50,48,44,.1)' : 'rgba(240,238,230,.09)'; c.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); } c.fillStyle = 'rgba(40,38,34,.32)'; c.fillRect(0, 0, w, 2); c.fillRect(0, 0, 2, h); })), roughness: .95, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
/* prado de barrio: verde medio con calvas y matas */
const pasto = () => new THREE.MeshStandardMaterial({ map: rep(tex(256, 256, (c, w, h) => { const R = rnd(733); c.fillStyle = '#3d7430'; c.fillRect(0, 0, w, h); for (let k = 0; k < 60; k++) { c.fillStyle = R() < .6 ? 'rgba(30,70,25,.12)' : 'rgba(150,150,80,.1)'; c.beginPath(); c.ellipse(R() * w, R() * h, 6 + R() * 30, 5 + R() * 20, R() * 3, 0, 6.3); c.fill(); }
  for (let k = 0; k < 7000; k++) { c.fillStyle = R() < .5 ? 'rgba(25,60,20,.22)' : 'rgba(150,185,90,.16)'; c.fillRect(R() * w, R() * h, 1, 1 + R() * 3); } })), roughness: .97, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
const tChapa = () => rep(tex(128, 64, (c, w, h) => { for (let x = 0; x < w; x++) { const s = Math.sin(x / w * Math.PI * 16), v = 196 + s * 24; c.fillStyle = `rgb(${v | 0},${(v + 2) | 0},${(v + 3) | 0})`; c.fillRect(x, 0, 1, h); } const R = rnd(3); for (let k = 0; k < 300; k++) { c.fillStyle = 'rgba(90,80,70,.08)'; c.fillRect(R() * w, R() * h, 2, 1 + R() * 6); } }));
function calcas() {
  const A = new Lienzo(1024, 512), BL = '#f4f5f1', VD = '#14462c';
  A.add('vid', 1.5, 1.4, 120, d => { d.r(0, 0, 1.5, 1.4, '#c3c7c8'); d.grad(.05, .05, 1.4, 1.3, '#1f2c33', '#53666d'); d.luz(.05, .05, 1.4, 1.3, '#f3dfb4'); d.rr(.72, .05, .06, 1.3, '#c3c7c8'); d.rr(.05, .62, 1.4, .04, '#c3c7c8'); d.r(.05, 1.25, 1.4, .1, 'rgba(255,255,255,.12)'); });
  A.add('bloq', 1.5, .9, 100, d => { d.r(0, 0, 1.5, .9, '#7d8284'); const K = ['#8e9496', '#979c9e', '#878d8f', '#a0a4a5']; let j = 0; for (let y = 0; y < .9; y += .2, j++) for (let x = -(j & 1) * .2; x < 1.5; x += .4) d.r(Math.max(0, x) + .012, y + .012, Math.min(.376, 1.5 - Math.max(0, x) - .012), .176, K[(j * 7 + Math.round(x * 10)) % 4]); });
  A.add('cai', 3.2, .8, 110, d => { d.rr(0, 0, 3.2, .8, VD); d.r(.04, .04, 3.12, .72, '#1b5536'); d.texto('CAI', .72, .17, .56, BL, '800', PALO); d.texto('VALHER', 2.15, .26, .34, BL, '700', PALO); d.luz(0, 0, 3.2, .8, '#203d2c'); });
  A.add('caiN', 1.8, .45, 110, d => { d.rr(0, 0, 1.8, .45, '#eeefea'); d.texto('CAI VALHER', .9, .14, .24, '#1d5a35', '700', PALO); });
  A.add('parque', 1.4, .55, 110, d => { d.rr(0, 0, 1.4, .55, '#2f6b45'); d.r(.03, .03, 1.34, .49, '#357a4e'); d.texto('PARQUE', .7, .3, .17, BL, '700', PALO); d.texto('VALHER', .7, .08, .17, BL, '700', PALO); });
  /* la bandera de Colombia */
  A.add('band', 1.5, 1, 80, d => { d.r(0, .5, 1.5, .5, '#f2c500'); d.r(0, .25, 1.5, .25, '#1d3f9a'); d.r(0, 0, 1.5, .25, '#c8102e'); });
  return A;
}

/* ───────── la obra ───────── */
export function buildValher() {
  if (!VALH.listo) return;
  const O = new Obra('parque-valher'), Om = new Obra('muebles-valher'), K = kit(O), LUCES = [], A = calcas(), mA = A.mat(1.4), DS = THREE.DoubleSide;
  const std = (col, o) => new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: .8, metalness: 0 }, o || {}));
  const mAcero = std(0xeef0ee, { roughness: .5, metalness: .3 }), mChapa = new THREE.MeshStandardMaterial({ map: tChapa(), roughness: .5, metalness: .35, side: DS }), mPint = std(0xffffff, { vertexColors: true, roughness: .7 });
  const mGris = std(0xb3b7b8), mAmar = std(0xe6c02c, { roughness: .6 }), mVerde = std(0x3f9a4a, { roughness: .6 }), mLima = std(0x9fd13c, { roughness: .45, metalness: .2 }), mRojo = std(0xc6362b, { roughness: .55 }), mAzul = std(0x2c64b0, { roughness: .55 }), mNegro = std(0x202224, { roughness: .7 }), mBlanco = std(0xf3f3ef, { roughness: .5 }), mTierra = std(0x8f7a55, { roughness: 1 }), mNaranja = std(0xe0662a, { roughness: .5 });
  const z = (p, dz) => nivel(p[0], p[1]) + ZS + (dz || 0), p3 = (p, h) => [p[0], p[1], h], AM = [.9, .76, .17], VE = [.25, .6, .29];

  /* 1. el suelo: concreto por todo el parque y los prados encima, con su bordillo */
  const piso = (P, H, dz, mat, tile, maxL) => { O.losa(P, H, ZS + dz, mat, tile, null, maxL || 9); }, mCon = concreto(), mPasto = pasto();
  piso(PLC, [PRADO_O, PRADO_S, PLAZA, VERDE, PRADO_SE], 0, mCon, 2.5);
  piso(PLC, [PRADO_O, PRADO_S, VERDE, PRADO_SE], -.2, mCon, 2.5);   /* un fondo de concreto 20 cm más abajo: por las rendijas entre losas no asoma el terreno */
  piso(PLAZA, [BORD, CUNA], .01, mCon, 2.5);
  piso(BORD, [JARDIN], .02, mCon, 3);
  for (const P of [PRADO_O, PRADO_S, VERDE, PRADO_SE, CUNA, JARDIN]) piso(P, [], .06, mPasto, 5);
  /* el bordillo de la calle: del andén a la calzada */
  { const B = O.buf(O.M.hormigon); for (let k = 0; k < 4; k++) { const a = PLC[k], b = PLC[(k + 1) % 4], n = Math.ceil(dist(a, b) / 6); for (let i = 0; i < n; i++) { const p = [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)], q = [lerp(a[0], b[0], (i + 1) / n), lerp(a[1], b[1], (i + 1) / n)]; B.wall(p, q, z(p) + .01, z(q) + .01, z(p, -ZS - .1), z(q, -ZS - .1), .16, 1); } } }
  const bordillo = (P, cerr) => { const B = O.buf(O.M.hormigon), n = P.length; for (let k = 0; k < (cerr ? n : n - 1); k++) { const a = P[k], b = P[(k + 1) % n]; if (dist(a, b) < .05) continue; const za = z(a), zb = z(b); B.wall(a, b, za + .15, zb + .15, za - .05, zb - .05, .13, 1); } };
  for (const P of [PRADO_O, PRADO_S, VERDE, PRADO_SE, CUNA, JARDIN]) bordillo(P, true);
  bordillo(VAL_LINEA_N.slice(9), false); bordillo(VAL_LINEA_S, false);
  /* el sendero que cruza la franja del norte hacia la cancha (OSM) */
  { const s = VAL_SENDEROS[1]; if (s) O.cinta([[s[0][0], s[0][1] + .6], [s[1][0], s[1][1] + 3]], 1.1, ZS + .09, mCon, 2.4); }
  /* la cancha pintada */
  { const P = [Q(-15, VCAN - 8.5), Q(15, VCAN - 8.5), Q(15, VCAN + 8.5), Q(-15, VCAN + 8.5)]; O.losa(P, null, ZS + .05, cancha2(), 0, caja(P), 9); }

  /* 2. la cubierta: bóveda de lámina sobre cerchas en arco, correas, vigas de borde y columnas de celosía */
  { const NV = 18, B = O.buf(mChapa);
    for (let i = 0; i < NV; i++) { const v0 = -W2 + i * WC / NV, v1 = v0 + WC / NV, a = Q(-L2, v0), b = Q(L2, v0), c = Q(L2, v1), d = Q(-L2, v1), s0 = i * WC / NV / 4, s1 = (i + 1) * WC / NV / 4;
      B.quad(p3(a, zArco(v0)), p3(d, zArco(v1)), p3(c, zArco(v1)), p3(b, zArco(v0)), [s0, -L2 / 1.6, s1, -L2 / 1.6, s1, L2 / 1.6, s0, L2 / 1.6]); }
    const g = O.parts, NT = 12, D = .85, cerchas = [], cols = [];
    for (let k = 0; k < 6; k++) cols.push(lerp(-L2 + 1.4, L2 - 1.4, k / 5));
    cerchas.push(-L2 + .2, ...cols, L2 - .2);
    const top = (u, v) => p3(Q(u, v), zArco(v) - .1), bot = (u, v) => p3(Q(u, v), zArco(v) - .1 - D);
    for (const u of cerchas) for (let i = 0; i < NT; i++) { const v0 = -W2 + .15 + i * (WC - .3) / NT, v1 = v0 + (WC - .3) / NT;
      beam(g, top(u, v0), top(u, v1), .1, .1, mAcero); beam(g, bot(u, v0), bot(u, v1), .09, .09, mAcero); beam(g, bot(u, v0), top(u, v0), .05, .05, mAcero, false); beam(g, i & 1 ? top(u, v0) : bot(u, v0), i & 1 ? bot(u, v1) : top(u, v1), .05, .05, mAcero, false);
      if (i === NT - 1) beam(g, bot(u, v1), top(u, v1), .05, .05, mAcero, false); }
    for (let i = 0; i <= NT; i++) { const v = -W2 + .15 + i * (WC - .3) / NT; beam(g, top(-L2, v), top(L2, v), .07, .12, mAcero, false); }
    /* vigas de borde sobre las columnas y tornapuntas al alero */
    for (const sv of [-1, 1]) { const v = sv * VC; beam(g, top(-L2, v), top(L2, v), .12, .12, mAcero); beam(g, bot(-L2, v), bot(L2, v), .12, .12, mAcero);
      for (let k = 0; k < cerchas.length - 1; k++) { const u0 = cerchas[k], u1 = cerchas[k + 1], um = (u0 + u1) / 2; beam(g, bot(u0, v), top(um, v), .06, .06, mAcero, false); beam(g, top(um, v), bot(u1, v), .06, .06, mAcero, false); }
      for (const u of cols) { const zb = zArco(v) - .1 - D, c = Q(u, v), zf = nivel(c[0], c[1]) + ZS + .03, H = zb - zf;
        /* columna de cuatro cordones, 0,45 m de lado, con celosía en zigzag en las cuatro caras */
        const o4 = [[-.22, -.22], [.22, -.22], [.22, .22], [-.22, .22]].map(([a, b]) => Q(u + a, v + b));
        for (const q of o4) beam(g, p3(q, zf), p3(q, zb), .07, .07, mAcero);
        const nz = Math.max(4, Math.round(H / .9)); for (let f = 0; f < 4; f++) { const a = o4[f], b = o4[(f + 1) % 4]; for (let j = 0; j < nz; j++) { const z0 = zf + H * j / nz, z1 = zf + H * (j + 1) / nz; beam(g, p3(j & 1 ? a : b, z0), p3(j & 1 ? b : a, z1), .035, .035, mAcero, false); } }
        box(g, c, zf - .06, .7, .7, .12, EU, O.M.hormigon);
        /* tornapuntas dobles de la columna al alero */
        for (const du of [-.22, .22]) beam(g, p3(Q(u + du, v + sv * .22), zf + 4.6), p3(Q(u + du, sv * (W2 - .25)), zArco(W2 - .25) - .15), .07, .07, mAcero); } }
    /* lámparas bajo la cubierta */
    for (const u of [-10, 0, 10]) for (const v of [-5, 4]) { const p = Q(u, v + VCAN), zl = zArco(v) - .1 - D - .35; box(O.parts, p, zl, 1, .45, .16, EU, O.M.luz, false); beam(O.parts, p3(p, zl + .16), p3(p, zArco(v) - .1 - D), .03, .03, O.M.poste, false); }
    for (const u of [-9, 0, 9]) { const p = Q(u, VCAN); LUCES.push([p[0], p[1], nivel(p[0], p[1]) + ZS, 12.5]); } }

  /* 3. aros de baloncesto (poste amarillo) y arcos de microfútbol en las dos cabeceras */
  for (const su of [-1, 1]) { const bs = Q(su * 15.6, VCAN), bp = Q(su * 13.05, VCAN), aro = Q(su * 12.7, VCAN), ZF = nivel(bs[0], bs[1]) + ZS + .05;
    cyl(Om.parts, bs, ZF - .2, .1, .09, 3.95, mAmar, 10); beam(Om.parts, p3(bs, ZF + 3.55), p3(bp, ZF + 3.55), .09, .09, mAmar); beam(Om.parts, p3(bs, ZF + 2.6), p3(bp, ZF + 3.3), .07, .07, mAmar);
    box(Om.parts, bp, ZF + 2.9, 1.8, .05, 1.05, [EV[0], EV[1]], mBlanco); box(Om.parts, Q(su * 13.02, VCAN), ZF + 3.15, .6, .055, .45, [EV[0], EV[1]], mRojo);
    const ar = new THREE.Mesh(new THREE.TorusGeometry(.23, .018, 6, 16).rotateX(Math.PI / 2), mNaranja); ar.position.set(aro[0], ZF + 3.05, -aro[1]); ar.updateMatrix(); ar.matrixAutoUpdate = false; Om.parts.add(ar);
    const g0 = Q(su * 14.3, VCAN - 1.5), g1 = Q(su * 14.3, VCAN + 1.5), b0 = Q(su * 15.2, VCAN - 1.5), b1 = Q(su * 15.2, VCAN + 1.5);
    for (const q of [g0, g1]) beam(Om.parts, p3(q, ZF), p3(q, ZF + 2), .08, .08, mBlanco); beam(Om.parts, p3(g0, ZF + 2), p3(g1, ZF + 2), .08, .08, mBlanco);
    for (const [a, b] of [[g0, b0], [g1, b1]]) { beam(Om.parts, p3(a, ZF + 2), p3(b, ZF + 1.2), .04, .04, mBlanco, false); beam(Om.parts, p3(b, ZF), p3(b, ZF + 1.2), .04, .04, mBlanco, false); }
  }

  /* 4. graderías: la del oriente bajo la cubierta, de cuatro gradas con el frente pintado y baranda blanca arriba; la del occidente (IGAC) */
  const grada = (a, b, n, hu, hz) => {   /* gradas a lo largo de a→b, subiendo hacia la izquierda del recorrido */
    const L = dist(a, b), d = uni(a, b), nl = [-d[1], d[0]], c = mid(a, b), zb = Math.min(z(a), z(b)), Bp = O.buf(mPint);
    for (let k = 0; k < n; k++) { const off = (k + .5) * hu, cc = [c[0] + nl[0] * off, c[1] + nl[1] * off], h = (k + 1) * hz;
      box(O.parts, cc, zb - .1, L, hu, h + .1, d, O.M.hormigon);
      const fa = [a[0] + nl[0] * k * hu, a[1] + nl[1] * k * hu], fb = [b[0] + nl[0] * k * hu, b[1] + nl[1] * k * hu], col = k & 1 ? VE : AM;
      Bp.quad(p3([fa[0] - nl[0] * .012, fa[1] - nl[1] * .012], zb + k * hz + .02), p3([fb[0] - nl[0] * .012, fb[1] - nl[1] * .012], zb + k * hz + .02), p3([fb[0] - nl[0] * .012, fb[1] - nl[1] * .012], zb + h - .02), p3([fa[0] - nl[0] * .012, fa[1] - nl[1] * .012], zb + h - .02), null, col); }
    const ra = [a[0] + nl[0] * (n * hu - .15), a[1] + nl[1] * (n * hu - .15)], rb = [b[0] + nl[0] * (n * hu - .15), b[1] + nl[1] * (n * hu - .15)], zt = zb + n * hz, m = Math.max(2, Math.round(L / 2));
    beam(O.parts, p3(ra, zt + 1), p3(rb, zt + 1), .06, .06, mBlanco, false); beam(O.parts, p3(ra, zt + .5), p3(rb, zt + .5), .04, .04, mBlanco, false);
    for (let j = 0; j <= m; j++) { const q = [lerp(ra[0], rb[0], j / m), lerp(ra[1], rb[1], j / m)]; beam(O.parts, p3(q, zt), p3(q, zt + 1), .05, .05, mBlanco, false); } };
  grada(Q(12, VC - 3.3), Q(-12, VC - 3.3), 4, .75, .42);       /* del oriente: sube hacia el oriente, de espaldas a la calle */
  { const cj = caja(VAL_GRADA_O), q = UV(cj.cx, cj.cy), u0 = q[0] - cj.L / 2, u1 = q[0] + cj.L / 2, v = q[1] + cj.W / 2; grada(Q(u0, v), Q(u1, v), 3, cj.W / 3, .4); }

  /* 5. el CAI: placa, zócalo de bloque, franja de ventanas, losa en voladizo, aviso y astas */
  { const c = centro(CAIR), z0 = z(c) + .15, Bv = O.buf(mA), Bb = O.buf(O.M.blanco), Bg = O.buf(mGris), HV = 3.05;
    const placa = CAIR.map(p => [p[0] + (p[0] - c[0]) * .25, p[1] + (p[1] - c[1]) * .25]);
    O.losa(placa, null, ZS + .14, mCon, 2, null, 4); O.losa(ccw([[4265.3, 4439.1], [4267.6, 4438.8], [4267.9, 4441], [4265.5, 4441.3]]), null, ZS + .14, mCon, 2, null, 4);
    const tipo = ['solido', 'puerta', 'vidrio', 'mixto'];
    for (let k = 0; k < 4; k++) { const a = CAIR[k], b = CAIR[(k + 1) % 4], L = dist(a, b), n = Math.max(1, Math.round(L / 1.5)), t = tipo[k];
      for (let i = 0; i < n; i++) { const p = [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)], q = [lerp(a[0], b[0], (i + 1) / n), lerp(a[1], b[1], (i + 1) / n)], vid = t === 'vidrio' || (t === 'mixto' && i < Math.ceil(n * .5));
        if (vid || t !== 'mixto') Bv.quad(p3(p, z0 - .3), p3(q, z0 - .3), p3(q, z0 + .9), p3(p, z0 + .9), A.uv('bloq')); else Bb.quad(p3(p, z0 - .3), p3(q, z0 - .3), p3(q, z0 + .9), p3(p, z0 + .9));
        if (vid) { Bv.quad(p3(p, z0 + .9), p3(q, z0 + .9), p3(q, z0 + 2.3), p3(p, z0 + 2.3), A.uv('vid')); Bg.quad(p3(p, z0 + 2.3), p3(q, z0 + 2.3), p3(q, z0 + HV), p3(p, z0 + HV)); }
        else if (t === 'puerta' && i === n - 1) { Bb.quad(p3(p, z0 + .9), p3(q, z0 + .9), p3(q, z0 + HV), p3(p, z0 + HV)); }
        else Bb.quad(p3(p, z0 + .9), p3(q, z0 + .9), p3(q, z0 + HV), p3(p, z0 + HV)); }
      const d = uni(a, b), nr = [d[1], -d[0]];
      if (t === 'puerta') { const pc = [lerp(a[0], b[0], .8) + nr[0] * .03, lerp(a[1], b[1], .8) + nr[1] * .03]; box(O.parts, pc, z0, 1, .05, 2.1, d, O.M.oscuro); }
      if (t === 'vidrio' || t === 'mixto') { const f = t === 'vidrio' ? .5 : .25, pc = [lerp(a[0], b[0], f) + nr[0] * .06, lerp(a[1], b[1], f) + nr[1] * .06]; K.rotulo(Bv, A, 'cai', pc, nr, 3.2, .7, z0 + 2.32); }
      if (t === 'mixto') { const pc = [lerp(a[0], b[0], .76) + nr[0] * .03, lerp(a[1], b[1], .76) + nr[1] * .03]; K.rotulo(Bv, A, 'caiN', pc, nr, 1.8, .45, z0 + 1.9); } }
    { const d = uni(CAIR[0], CAIR[1]); box(O.parts, c, z0 + HV, dist(CAIR[0], CAIR[1]) + 1.5, dist(CAIR[1], CAIR[2]) + 1.5, .3, d, mGris); }
    /* tres astas en la placa del occidente; en la del medio, la bandera de Colombia */
    for (let k = 0; k < 3; k++) { const p = [lerp(4265.95, 4266.35, k / 2), lerp(4439.3, 4440.95, k / 2)]; cyl(Om.parts, p, z(p) + .2, .045, .03, 7, mBlanco, 6); if (k === 1) { const Bf = Om.buf(mA), fa = [p[0] - .04, p[1] - .02], fb = [p[0] - 1.54, p[1] - .22]; Bf.quad(p3(fa, z(p) + 6.1), p3(fb, z(p) + 6.1), p3(fb, z(p) + 7.1), p3(fa, z(p) + 7.1), A.uv('band')); } }
    LUCES.push([c[0], c[1], z0, 6]); }

  /* 6. parque infantil: columpios, balancín y rodadero sobre un montículo */
  { const P0 = PARQUE_INF, f = uni(S(0, 0), S(1, 0)), n = [-f[1], f[0]], at = (a, b) => [P0[0] + f[0] * a + n[0] * b, P0[1] + f[1] * a + n[1] * b];
    /* columpios: dos marcos en A rojos y el travesaño amarillo */
    { const c = at(-3.5, 3), L = 3.6; for (const s of [-1, 1]) { const e = [c[0] + f[0] * s * L / 2, c[1] + f[1] * s * L / 2], top = p3(e, z(e) + 2.4); for (const t of [-1, 1]) beam(Om.parts, p3([e[0] + n[0] * t * .9, e[1] + n[1] * t * .9], z(e)), top, .08, .08, mRojo); }
      const a = [c[0] - f[0] * L / 2, c[1] - f[1] * L / 2], b = [c[0] + f[0] * L / 2, c[1] + f[1] * L / 2]; beam(Om.parts, p3(a, z(c) + 2.4), p3(b, z(c) + 2.4), .1, .1, mAmar);
      for (const s of [-.8, .8]) { const q = [c[0] + f[0] * s, c[1] + f[1] * s]; for (const t of [-.2, .2]) beam(Om.parts, p3([q[0] + f[0] * t, q[1] + f[1] * t], z(c) + 2.38), p3([q[0] + f[0] * t, q[1] + f[1] * t], z(c) + .55), .015, .015, O.M.poste, false); box(Om.parts, q, z(c) + .5, .45, .2, .05, f, mNegro, false); } }
    /* balancín */
    { const c = at(2.5, -1.5); box(Om.parts, c, z(c), .3, .3, .45, f, mRojo); const a = [c[0] - f[0] * 1.6, c[1] - f[1] * 1.6], b = [c[0] + f[0] * 1.6, c[1] + f[1] * 1.6]; beam(Om.parts, p3(a, z(a) + .25), p3(b, z(b) + .7), .25, .06, mVerde); for (const [q, h] of [[a, .25], [b, .7]]) box(Om.parts, q, z(q) + h, .35, .3, .08, f, mRojo, false); }
    /* el montículo y su rodadero */
    { const c = S(27.5, 38), zc = z(c); const m = new THREE.Mesh(new THREE.CylinderGeometry(.9, 3.2, 1.15, 14, 1), mTierra); m.position.set(c[0], zc + .5, -c[1]); m.receiveShadow = true; m.castShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; Om.parts.add(m);
      const tp = p3(c, zc + 1.12), d = [-f[0], -f[1]], e = [c[0] + d[0] * 3.6, c[1] + d[1] * 3.6]; beam(Om.parts, tp, p3(e, z(e) + .3), .6, .06, mRojo); for (const s of [-.3, .3]) beam(Om.parts, p3([c[0] + n[0] * s, c[1] + n[1] * s], zc + 1.32), p3([e[0] + n[0] * s, e[1] + n[1] * s], z(e) + .5), .05, .12, mAmar, false); } }

  /* 7. gimnasio al aire libre: cinco aparatos de tubo verde limón */
  { const [a, b] = GIMNASIO, d = uni(a, b), n = [-d[1], d[0]];
    for (let k = 0; k < 5; k++) { const c = [lerp(a[0], b[0], k / 4), lerp(a[1], b[1], k / 4)], zc = z(c), h = 1.7 + (k % 2) * .4, p0 = [c[0] - d[0] * .45, c[1] - d[1] * .45], p1 = [c[0] + d[0] * .45, c[1] + d[1] * .45];
      cyl(Om.parts, c, zc, .14, .14, .12, O.M.hormigon, 8); for (const q of [p0, p1]) beam(Om.parts, p3(q, zc), p3(q, zc + h), .08, .08, mLima); beam(Om.parts, p3(p0, zc + h), p3(p1, zc + h), .08, .08, mLima);
      const sw = [c[0] + n[0] * .7, c[1] + n[1] * .7]; beam(Om.parts, p3(c, zc + h - .1), p3(sw, zc + .5), .06, .06, mLima, false); box(Om.parts, sw, zc + .45, .45, .3, .05, d, mNegro, false); } }
  /* 8. trampolín redondo con su malla, junto a la carrera 16B */
  { const c = [4268.9, 4432.2], zc = z(c), r = 1.7; const t = new THREE.Mesh(new THREE.TorusGeometry(r, .07, 6, 22).rotateX(Math.PI / 2), mAzul); t.position.set(c[0], zc + .75, -c[1]); t.updateMatrix(); t.matrixAutoUpdate = false; Om.parts.add(t);
    const lo = new THREE.Mesh(new THREE.CircleGeometry(r - .05, 20).rotateX(-Math.PI / 2), mNegro); lo.position.set(c[0], zc + .73, -c[1]); lo.updateMatrix(); lo.matrixAutoUpdate = false; Om.parts.add(lo);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, q = [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; cyl(Om.parts, q, zc, .03, .03, 2.5, mAzul, 5, false); } }
  /* 9. llantas pintadas, medio enterradas, en el prado del sur */
  { const a = S(42, 5.5), b = S(49.5, 9.5), n = 11; for (let k = 0; k < n; k++) { const t = k / (n - 1), p = [lerp(a[0], b[0], t), lerp(a[1], b[1], t)], d = uni(a, b), m = new THREE.Mesh(new THREE.TorusGeometry(.33, .13, 6, 12), k & 1 ? mVerde : mAmar);
    m.position.set(p[0], z(p) + .12, -p[1]); m.rotation.y = Math.atan2(d[1], d[0]); m.castShadow = true; m.receiveShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; Om.parts.add(m); } }
  /* 10. bancas de concreto pintadas de amarillo con la tabla verde */
  for (const [x, y, dx, dy] of [[4300.9, 4449.5, 0, 1], [4300.4, 4438.9, 0, 1], [4309, 4431.9, 1, 0], [4323, 4430.7, 1, 0], [4285.4, 4436.1, .75, .66], [4291.3, 4469.2, -.66, .75], [4340.5, 4452, 0, 1], [4325, 4480.6, 1, -.12], [4272.6, 4485.7, 1, -.1]]) {
    const p = [x, y], zp = z(p); box(Om.parts, p, zp, 1.8, .45, .4, [dx, dy], mAmar); box(Om.parts, p, zp + .4, 1.9, .5, .06, [dx, dy], mVerde); }
  /* 11. el aviso del parque en la esquina noroccidental */
  { const p = [4268.2, 4487.2], zp = z(p), nr = uni([4300, 4450], [4250, 4500]); cyl(Om.parts, p, zp - .1, .05, .05, 2.6, mVerde, 6); K.rotulo(Om.buf(mA), A, 'parque', [p[0] + nr[0] * .06, p[1] + nr[1] * .06], nr, 1.4, .55, zp + 1.8); }
  /* 12. luminarias altas de brazo en los paseos */
  for (const [x, y, dx, dy] of [[4301, 4444, 1, 0], [4316, 4431.6, 0, 1], [4290.2, 4466.8, .7, .7], [4283.2, 4434.4, .66, -.75], [4334.2, 4417.4, -.6, .8], [4340.5, 4462.5, -1, 0], [4318, 4480.8, 0, -1], [4271.2, 4486.2, .75, -.66]]) {
    const p = [x, y], zp = z(p); K.luminaria(p, zp, [dx, dy], 8, 1.4, O.M.poste); LUCES.push([x + dx * 1.4, y + dy * 1.4, zp, 9.5]); VALH.luces++; }
  K.charcos(LUCES); VALH.luces += 6;

  const g = O.fin(), gm = Om.fin(), root = new THREE.Group(); root.name = 'parque-valher';
  g.traverse(o => { if (o.isMesh) o.userData.lejos = 3200; }); gm.traverse(o => { if (o.isMesh) o.userData.lejos = 1300; });
  root.add(g); root.add(gm); root.traverse(o => { if (o.isMesh) { VALH.mallas++; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); } });
  G.scene.add(root); VALH.group = root; VALH.tri = O.tri + Om.tri; VALH.ready = true;
}

/* la cancha múltiple: concreto gris con líneas blancas de microfútbol y amarillas de baloncesto (30 × 17 m, eje largo en u) */
let CAN2 = null;
function cancha2() {
  if (CAN2) return CAN2;
  const t = tex(1024, 580, (c, w, h) => { const k = w / 30, X = u => (u + 15) * k, Y = v => h / 2 - v * k, R = rnd(17);
    c.fillStyle = '#8d9493'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { c.fillStyle = i & 1 ? 'rgba(40,45,45,.07)' : 'rgba(235,240,238,.07)'; c.fillRect(R() * w, R() * h, 2 + R() * 4, 1 + R() * 3); }
    c.fillStyle = 'rgba(0,0,0,.08)'; for (let u = -15; u <= 15; u += 3) c.fillRect(X(u), 0, 2, h);
    const ln = (col, lw) => { c.strokeStyle = col; c.lineWidth = lw * k; c.beginPath(); }, st = () => c.stroke();
    /* microfútbol: 28 × 15, áreas en semicírculo y círculo central */
    ln('rgba(248,248,242,.92)', .08); c.rect(X(-14), Y(7.5), 28 * k, 15 * k); st(); ln('rgba(248,248,242,.92)', .08); c.moveTo(X(0), Y(7.5)); c.lineTo(X(0), Y(-7.5)); st(); ln('rgba(248,248,242,.92)', .08); c.arc(X(0), Y(0), 3 * k, 0, 6.2832); st();
    for (const s of [-1, 1]) { ln('rgba(248,248,242,.92)', .08); c.arc(X(s * 14), Y(0), 6 * k, s < 0 ? -Math.PI / 2 : Math.PI / 2, s < 0 ? Math.PI / 2 : Math.PI * 1.5); st(); }
    /* baloncesto: zona pintada, tiros libres y línea de tres en amarillo */
    for (const s of [-1, 1]) { ln('rgba(236,196,40,.95)', .07); c.rect(s < 0 ? X(-14) : X(14 - 5.8), Y(2.45), 5.8 * k, 4.9 * k); st(); ln('rgba(236,196,40,.95)', .07); c.arc(X(s * (14 - 5.8)), Y(0), 1.8 * k, 0, 6.2832); st();
      ln('rgba(236,196,40,.95)', .07); c.arc(X(s * 12.425), Y(0), 6.75 * k, s < 0 ? -Math.PI / 2 * .98 : Math.PI / 2 * 1.02, s < 0 ? Math.PI / 2 * .98 : Math.PI * 1.49); st(); } });
  t.anisotropy = 8;
  CAN2 = new THREE.MeshStandardMaterial({ map: t, roughness: .85, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  return CAN2;
}

/* para las pruebas: miradores (ojo → mira, cotas absolutas) */
VALH.miradores = () => [
  { n: 'aérea desde el suroriente', ojo: [4395, 4360, ZC + 70], mira: [4305, 4452, ZC] },
  { n: 'a pie desde la calle 14 (suroccidente)', ojo: [4272, 4409, ZC + 1.7], mira: [4310, 4455, ZC + 4] },
  { n: 'la cancha desde la esquina nororiental', ojo: [4331, 4489, ZC + 1.7], mira: [4318, 4450, ZC + 3] },
  { n: 'el CAI desde la carrera 16B', ojo: [4256, 4441, ZC + 1.7], mira: [4272, 4443, ZC + 2] }
];
VALH.datos = () => ({ ZC, ZE, ZK, LC, WC, CC, EU, PL, PLC });
