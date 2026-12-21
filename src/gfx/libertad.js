/* Parque La Libertad (Pereira, manzana entre las calles 13 y 14 y las carreras 7.ª y 8.ª, frente a la iglesia de la Valvanera):
   la antigua Plaza de La Paz (1947) y Parque Cañarte (1956). El mapa solo traía un prado vacío y una estación de Megabús
   al otro lado de su carril.
   · La planta es la de la cartografía 1:1.000 del IGAC (libertaddata.js, de tools/libertad.py): la plazoleta redonda del centro,
     las cuatro jardineras arriñonadas que la rodean, las ocho cuñas de afuera y las franjas de borde; coincide con la foto
     aérea de Esri mejor que la de OpenStreetMap, que es esquemática. La cuña del nororiente no sale en el IGAC (la tapan las
     copas) y se deduce de sus vecinas.
   · El parque es una terraza: a ras de la carrera 8.ª y de la calle 13, y levantada sobre la carrera 7.ª y la calle 14, a las que
     baja por gradas con contrahuella de ladrillo (siete frente al eje norte, tres en el eje occidental, las curvas de la esquina
     noroccidental) entre jardineras en talud con su muro y su seto, como se ve en Street View desde las cuatro calles.
   · Piso de losas de hormigón con cenefas de ladrillo alrededor de cada jardinera y anillos en la plazoleta; setos de duranta
     amarilla y, en las jardineras del centro, otro vinotinto; palmas reales y árboles grandes (samanes, mangos, ficus).
   · En la jardinera oriental del centro, mirando a la plazoleta, el «Monumento al Estudiante» de Lucy Tejada (mosaico de
     2,5 × 5,94 m, 1957-1958, en memoria de los estudiantes caídos el 8 y 9 de junio de 1954): el muro es el del IGAC (5 m, con la
     coronación en bajada de norte a sur) y el dibujo es propio, con los motivos y los colores del real, no una copia. A su
     lado, la fila de astas; en la del sur, la caseta blanca de cubierta plana (planta del IGAC).
   · La estación «Libertad» del Megabús queda del lado del parque (megabus.js), con su tótem en la esquina suroriental.
   Estimado: las cotas (el relieve del juego, de 30 m, cae hacia el nororiente más que el real: la terraza lo sigue y sus gradas
   de ese lado salen más altas), el despiece del piso, la posición de árboles, faroles, bancas y sombrillas, los vanos de la
   caseta y el alto de astas y faroles. */
import * as THREE from 'three';
import { clamp, lerp, smooth } from '../util.js';
import { W, M as MAPA, gz, gzRaw } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { mergeStatic } from './merge.js';
import { tex } from './landmarks.js';
import { drape, cyl, box } from './victoria.js';
import { Obra, Mascara, dentro, dlinea, areaP, centro, bbox, caja, rnd, corrido } from './bloques.js';
import { arbol } from './arboles.js';
import { LIB_JARD, LIB_MURO, LIB_CASETA } from './libertaddata.js';

export const LIBE = { ready: false, tri: 0, arboles: 0, palmas: 0, jardineras: 0 };

/* el borde del parque: por dentro de las aceras de las cuatro calles y, al oriente, junto al carril del Megabús, con el
   entrante de la estación (antihorario desde la esquina suroccidental) */
const PL = [[3394.6, 3418.25], [3466.5, 3409.25], [3471.15, 3413], [3471.5, 3421.5], [3464.6, 3421.5], [3469.9, 3466.6], [3475.9, 3466.6], [3477.6, 3484.5], [3473.5, 3489], [3420.2, 3496.65], [3397.5, 3500.25], [3393.4, 3496.5], [3390.3, 3423]];
/* el borde de la terraza: el mismo al sur, al oriente y al norte; al occidente, la línea de las jardineras de la calle 14 y el
   arco de las gradas de la esquina. LV: lo que se levanta la terraza sobre la acera en cada vértice (m) */
const TL = PL.slice(0, 10).concat([[3413.6, 3496.9], [3406.85, 3497.2], [3404.7, 3496.8], [3402.75, 3495.8], [3401.2, 3494.25], [3400.15, 3492.35], [3399.7, 3490.55], [3396.3, 3461.5], [3395.6, 3457.5], [3392.1, 3428], [3391.6, 3423.2]]);
const LV = [0, 0, 0, 0, 0, 0, 0, .95, 1.04, .9, .89, .87, .86, .85, .84, .83, .82, .42, .42, 0, 0];
const ZB = .18, D0 = .5, TW = .36, HR = .14, NR = 8, DS = D0 + NR * TW;   /* resalto sobre el relieve; descanso, huella, contrahuella y fondo de las gradas */
const CX = 3435.9, CY = 3455.3;                                           /* el centro de la plazoleta */
const E1 = [.9923, -.1242], E2 = [.1242, .9923];                          /* los ejes del parque: a lo largo de la carrera 8.ª y hacia la 7.ª */
const eje = (x, y) => [(x - CX) * E1[0] + (y - CY) * E1[1], (x - CX) * E2[0] + (y - CY) * E2[1]];
const polar = (r, g) => { const a = g * Math.PI / 180, u = Math.cos(a) * r, v = Math.sin(a) * r; return [CX + E1[0] * u + E2[0] * v, CY + E1[1] * u + E2[1] * v]; };
const xCara = y => 3467.77 + (y - 3444.1) * .1172;                        /* la cara de la estación de Megabús que da al parque */
const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

/* lo que se levanta la terraza en (x, y): la media de los bordes, pesada con su largo y con el inverso del cuadrado de la distancia */
const NT = TL.length, TE = TL.map((a, k) => { const b = TL[(k + 1) % NT], dx = b[0] - a[0], dy = b[1] - a[1]; return { a, dx, dy, l2: dx * dx + dy * dy, len: Math.hypot(dx, dy), la: LV[k], lb: LV[(k + 1) % NT] }; });
const lev = (x, y) => { let sw = 0, sl = 0; for (let k = 0; k < NT; k++) { const e = TE[k], t = clamp(((x - e.a[0]) * e.dx + (y - e.a[1]) * e.dy) / e.l2, 0, 1), ex = x - e.a[0] - e.dx * t, ey = y - e.a[1] - e.dy * t, w = e.len / Math.max(.25, ex * ex + ey * ey); sw += w; sl += w * (e.la + (e.lb - e.la) * t); } return sl / sw; };
const dT = (x, y) => (dentro(x, y, TL) ? dlinea(x, y, TL, true) : 0);
/* el piso: la acera baja, las gradas (que mueren donde la terraza apenas se levanta) y la terraza */
const nivel = (x, y, z) => { if (!dentro(x, y, PL)) return z; const d = dT(x, y); if (d <= D0) return z + ZB; return z + ZB + Math.min(lev(x, y), HR * (Math.floor((d - D0) / TW) + 1)); };
/* la tierra de las jardineras: a la cota de la terraza y, en las de borde, en talud hasta un muro bajo sobre la acera */
const cama = (x, y) => { const a = lev(x, y) + .25; return gzRaw(x, y) + ZB + lerp(Math.min(.42, a), a, smooth(.5, 3.6, dT(x, y))); };

/* las jardineras: las del IGAC y la cuña deducida del nororiente; las del oriente dejan el paso junto a la estación */
const densa = (P, m) => { const out = []; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / m)); for (let q = 0; q < n; q++) out.push([lerp(a[0], b[0], q / n), lerp(a[1], b[1], q / n)]); } return out; };
const JARD = LIB_JARD.map(j => ({ id: j.id, t: j.t, P: j.P.map(p => p.slice()) })).concat([{ id: 0, t: 'j', P: [[3459, 3459.3], [3467.5, 3458.7], [3468.4, 3465], [3469.3, 3472.3], [3460.3, 3464.9], [3458.8, 3462.5]] }]);
for (const j of JARD) { for (const p of j.P) if (p[1] > 3421 && p[1] < 3467) p[0] = Math.min(p[0], xCara(p[1]) - 3.1); j.P = densa(j.P, 2.2); j.bb = bbox(j.P, 1.2); j.A = Math.abs(areaP(j.P)); }
const enJard = (x, y, m) => { for (const j of JARD) { if (x < j.bb[0] || x > j.bb[2] || y < j.bb[1] || y > j.bb[3]) continue; if (dentro(x, y, j.P) || dlinea(x, y, j.P, true) < (m || 0)) return j; } return null; };
/* el muro del mosaico (de norte a sur) y la caseta */
const MN = [3449.74, 3454.91], MS = [3449.16, 3448.99], ML = Math.hypot(MS[0] - MN[0], MS[1] - MN[1]), MD = [(MS[0] - MN[0]) / ML, (MS[1] - MN[1]) / ML], MW = [MD[1], -MD[0]];   /* MW: hacia la plazoleta */
const CAS = LIB_CASETA.P, CC = centro(CAS), CASM = corrido(CAS, 1.1);   /* CASM: la caseta con su andén, donde no hay seto */
/* ¿está libre (x, y)? Fuera de jardineras, de las gradas y de la caseta */
const libreEn = (x, y, m) => dentro(x, y, PL) && !enJard(x, y, m) && (!dentro(x, y, TL) || dT(x, y) > DS + .6) && Math.hypot(x - CC[0], y - CC[1]) > 6;

/* ───────── el relieve: la terraza con sus gradas; el terreno dibujado se hunde debajo ───────── */
export function padLibertad() {
  const pad = { x0: 3388, y0: 3406, x1: 3480, y1: 3503, calles: true, top: nivel, cut: (x, y, z) => (dentro(x, y, PL) ? z - .4 * smooth(3, 10, dlinea(x, y, PL, true)) : z) };
  (W.pads = W.pads || []).push(pad); LIBE.pad = pad;
}

/* ───────── antes de levantar la ciudad: fuera la vegetación suelta; palmas, árboles y matas de las jardineras ───────── */
export function prepLibertad() {
  if (!W.cellPT) return;
  const m = new Mascara(3386, 3404, 3482, 3505, 2); m.poli(PL, 1); m.aplica();
  if (MAPA.labels) { const l = MAPA.labels.find(e => e[0] === 'Parque La Libertad'); if (l) { l[1] = CX; l[2] = CY; l[3] = 2; } else MAPA.labels.push(['Parque La Libertad', CX, CY, 2]); }
  const R = rnd(1957), T = [], lejos = (x, y, r) => T.every(t => Math.hypot(t[0] - x, t[1] - y) > r + t[2]);
  const planta = (x, y, h, esp, r, an) => { x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; const ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0), key = Math.round(x * 2) + '_' + Math.round(y * 2); W.forceTree = W.forceTree || new Map(); if (!W.forceTree.has(key)) (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); W.forceTree.set(key, { sp: 0, h, m3: 1 }); arbol(x, y, h, esp, an ? { z: cama(x, y) - .1, ancho: an } : { z: cama(x, y) - .1 }); T.push([x, y, r]); };
  const dentroJ = (j, x, y, m) => dentro(x, y, j.P) && dlinea(x, y, j.P, true) >= m;
  /* palmas reales: en fila por las franjas de borde y una en la punta de cada cuña que mira a la plazoleta */
  for (const j of JARD) {
    if (j.t === 'f') { const cj = caja(j.P), n = Math.max(1, Math.round(cj.L / 8.5)); for (let i = 0; i < n; i++) { const p = cj.pt(-cj.L / 2 + (i + .5) * cj.L / n, 0); if (dentroJ(j, p[0], p[1], .8)) { planta(p[0], p[1], 14 + R() * 5, 'real', 1.2); LIBE.palmas++; } } }
    else if (j.t === 'j') { let b = null, bd = 1e9; for (const p of j.P) { const d = Math.hypot(p[0] - CX, p[1] - CY); if (d < bd) { bd = d; b = p; } } const ux = (b[0] - CX) / bd, uy = (b[1] - CY) / bd; for (let s = 2.4; s < 8; s += .7) { const x = b[0] + ux * s, y = b[1] + uy * s; if (dentroJ(j, x, y, 1.5)) { planta(x, y, 15 + R() * 4, 'real', 1.2); LIBE.palmas++; break; } } }
  }
  /* árboles de copa en las cuñas (y uno menor en tres de las del centro; en la del oriente, nada tapa el mosaico) */
  for (const j of JARD) { if (j.t === 'f' || j.t === 'cE') continue; const c = j.t[0] === 'c', n = c ? 1 : clamp(Math.round(j.A / 85), 1, 3); let puestos = 0;
    for (let q = 0; q < 160 && puestos < n; q++) { const x = lerp(j.bb[0], j.bb[2], R()), y = lerp(j.bb[1], j.bb[3], R()); if (!dentroJ(j, x, y, c ? 2.4 : 2) || !lejos(x, y, c ? 2.5 : 3.4) || Math.hypot(x - CC[0], y - CC[1]) < 6.5) continue; const r = R();
      if (c) planta(x, y, 7.5 + R() * 2, 'guayacan', 2.5, 7); else if (r < .42) planta(x, y, 12.5 + R() * 3, 'saman', 3.4, 13); else if (r < .7) planta(x, y, 10 + R() * 3, 'mango', 3.4); else if (r < .88) planta(x, y, 9 + R() * 2.5, 'ficus', 3.4); else planta(x, y, 8.5 + R() * 2, 'guayacan', 3.4);
      puestos++; LIBE.arboles++; } }
  /* matas de flor y arbustos en las jardineras del centro */
  for (const j of JARD) { if (j.t[0] !== 'c') continue; let puestos = 0; for (let q = 0; q < 200 && puestos < 7; q++) { const x = lerp(j.bb[0], j.bb[2], R()), y = lerp(j.bb[1], j.bb[3], R()); if (!dentroJ(j, x, y, 2.3) || !lejos(x, y, .9) || Math.hypot(x - CC[0], y - CC[1]) < 5.2) continue; if (j.t === 'cE' && Math.abs((x - MN[0]) * MW[0] + (y - MN[1]) * MW[1]) < 1.6) continue; arbol(x, y, .8 + R() * .5, R() < .55 ? 'flor' : 'arbusto', { z: cama(x, y) - .05 }); T.push([x, y, .6]); puestos++; } }
  LIBE.ready = true;
}

/* ───────── texturas ───────── */
const mk = (map, o) => new THREE.MeshStandardMaterial(Object.assign({ map, roughness: .93, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }, o || {}));
const mota = (c, R, w, h, n, cols) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 3); } };
/* ladrillo a soga: una vuelta son 0,96 m (cuatro ladrillos de 24 × 12 cm) */
const tLadrillo = () => rep(tex(256, 256, (c, w, h) => { const R = rnd(77), K = ['#a5523a', '#9a4a35', '#b05c41', '#8e4331', '#a85840', '#b3644a']; c.fillStyle = '#6f5a4d'; c.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { c.fillStyle = K[(R() * K.length) | 0]; c.fillRect((i + (j & 1) * .5) * 64 + 1, j * 32 + 1, 62, 30); } mota(c, R, w, h, 2500, ['rgba(40,20,10,.12)', 'rgba(255,220,190,.08)']); }));
/* losas de hormigón gris: una vuelta son una losa de ancho y dos de alto */
const tLosa = () => rep(tex(128, 256, (c, w, h) => { const R = rnd(5); c.fillStyle = '#9b9992'; c.fillRect(0, 0, w, h); c.fillStyle = '#a19f98'; c.fillRect(0, h / 2, w, h / 2); mota(c, R, w, h, 3200, ['rgba(50,50,46,.12)', 'rgba(235,235,225,.1)']); c.fillStyle = 'rgba(0,0,0,.26)'; c.fillRect(0, 0, w, 3); c.fillRect(0, h / 2, w, 3); c.fillRect(0, 0, 3, h); }));
const tHoja = () => rep(tex(128, 128, (c, w, h) => { const R = rnd(31); c.fillStyle = '#c9c9c9'; c.fillRect(0, 0, w, h); for (let k = 0; k < 900; k++) { const v = 120 + ((R() * 135) | 0); c.fillStyle = `rgb(${v},${v},${v})`; c.beginPath(); c.ellipse(R() * w, R() * h, 2 + R() * 3, 1 + R() * 2, R() * 3.14, 0, 6.3); c.fill(); } }));
/* la plazoleta: losas en abanico y anillos de ladrillo */
const tPlazoleta = () => tex(512, 512, (c, w, h) => { const R = rnd(9), m = w / 2, an = (r0, r1, col) => { c.fillStyle = col; c.beginPath(); c.arc(m, m, r1 * m, 0, 6.2832); c.arc(m, m, r0 * m, 0, 6.2832, true); c.fill(); };
  c.fillStyle = '#9e9c95'; c.fillRect(0, 0, w, h); mota(c, R, w, h, 9000, ['rgba(60,60,55,.1)', 'rgba(240,240,230,.1)']);
  c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 1.5; for (const r of [.2, .34, .5, .64, .8]) { c.beginPath(); c.arc(m, m, r * m, 0, 6.2832); c.stroke(); } for (let k = 0; k < 32; k++) { const a = k / 32 * 6.2832; c.beginPath(); c.moveTo(m + Math.cos(a) * .1 * m, m + Math.sin(a) * .1 * m); c.lineTo(m + Math.cos(a) * m, m + Math.sin(a) * m); c.stroke(); }
  for (const [r0, r1] of [[0, .1], [.34, .4], [.64, .7], [.93, 1.02]]) { an(r0, r1, '#9c4c37'); c.strokeStyle = 'rgba(60,30,20,.45)'; c.lineWidth = 1; const n = Math.max(12, Math.round(r1 * 150)); for (let k = 0; k < n; k++) { const a = k / n * 6.2832; c.beginPath(); c.moveTo(m + Math.cos(a) * r0 * m, m + Math.sin(a) * r0 * m); c.lineTo(m + Math.cos(a) * r1 * m, m + Math.sin(a) * r1 * m); c.stroke(); } }
  mota(c, R, w, h, 5000, ['rgba(40,20,10,.08)', 'rgba(255,230,200,.06)']); });
/* el mosaico: dibujo propio con los motivos del «Monumento al Estudiante» (cinco figuras de cabeza perfilada, la paloma, la rama
   seca, el bastón con su abanico de rayos, sobre planos angulosos violetas, azules, rojos, naranjas y amarillos). El lienzo es el
   rectángulo de 5,94 × 2,45 m que envuelve el trapecio del muro: alto al norte (izquierda) y bajo al sur */
const MAL = 5.94, MAH = 2.45, MHS = 1.1, MPIE = .45;   /* largo, alto al norte, alto al sur y lo que entra el pie del lado norte */
const tMosaico = () => tex(1188, 490, (c, w, h) => { const k = 200, R = rnd(1954), X = x => x * k, Y = y => h - y * k;
  const pol = (P, col, borde) => { c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(X(p[0]), Y(p[1])) : c.moveTo(X(p[0]), Y(p[1])))); c.closePath(); if (col) { c.fillStyle = col; c.fill(); } if (borde) { c.strokeStyle = borde; c.lineWidth = 5; c.lineJoin = 'round'; c.stroke(); } };
  const cabeza = (x, y, r, col) => { c.beginPath(); c.ellipse(X(x), Y(y), r * k * .82, r * k, 0, 0, 6.2832); c.fillStyle = col; c.fill(); c.strokeStyle = '#1c2430'; c.lineWidth = 6; c.stroke(); };
  const linea = (P, col, g) => { c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(X(p[0]), Y(p[1])) : c.moveTo(X(p[0]), Y(p[1])))); c.strokeStyle = col; c.lineWidth = g * k; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); };
  c.fillStyle = '#3b3e41'; c.fillRect(0, 0, w, h);                                                             /* el marco gris oscuro */
  c.save(); pol([[.508, .07], [5.87, .07], [5.87, 1.044], [.088, 2.358]]); c.clip();
  const VIO = '#6d4f93', AZU = '#2f62a8', AZC = '#5b93c9', ROJ = '#c03a2d', NAR = '#e07d2b', AMA = '#ecc040', BLA = '#ebe6d8', TUR = '#2aa59d', OCR = '#b8782e', PIEL = '#dcae86', OSC = '#3a2c2a', N = '#1c2430';
  c.fillStyle = BLA; c.fillRect(0, 0, w, h);
  for (const [P, col] of [[[[0, 0], [1.25, 0], [.7, 2.5], [0, 2.5]], VIO], [[[.2, 0], [1.5, 0], [1.05, 1.1], [.3, .85]], AZU], [[[1.25, 0], [2.55, 0], [2.1, 2.5], [.9, 2.5]], AMA], [[[1.7, 0], [2.6, 0], [2.45, 1.2], [1.95, .9]], NAR], [[[2.5, 0], [3.75, 0], [3.5, 2.5], [2.2, 2.5]], ROJ], [[[2.75, .9], [3.45, .9], [3.3, 2.5], [2.85, 2.5]], NAR], [[[3.7, 0], [4.75, 0], [4.55, 2.5], [3.45, 2.5]], AZU], [[[3.95, .55], [4.75, .75], [4.62, 1.5], [3.8, 1.5]], AZC], [[[4.7, 0], [5.94, 0], [5.94, 2.5], [4.5, 2.5]], AMA], [[[5.1, 0], [5.94, 0], [5.94, .7], [5.3, .55]], NAR], [[[4.72, .5], [5.2, .65], [5.05, 1.5], [4.6, 1.5]], AZU], [[[0, 1.5], [.55, 1.75], [.45, 2.5], [0, 2.5]], ROJ]]) pol(P, col, 'rgba(28,36,48,.55)');
  /* 1. la figura turquesa que camina */
  pol([[.72, 1.72], [1.16, 1.72], [1.1, 1.02], [.76, 1.02]], TUR, N); pol([[.76, 1.02], [.95, 1.02], [.62, .1], [.42, .1]], TUR, N); pol([[.93, 1.02], [1.1, 1.02], [1.42, .1], [1.2, .1]], TUR, N); linea([[1.12, 1.62], [1.45, 1.3], [1.6, 1.38]], TUR, .09); linea([[.76, 1.62], [.52, 1.2]], TUR, .09); cabeza(.95, 1.93, .145, PIEL);
  /* 2. la figura ocre de brazos en alto, con el bastón y su abanico de rayos */
  pol([[1.74, 1.36], [2.06, 1.36], [2.12, .1], [1.68, .1]], OCR, N); linea([[1.76, 1.3], [1.56, 1.62], [1.6, 1.86]], OCR, .085); linea([[2.04, 1.3], [2.26, 1.5]], OCR, .085); cabeza(1.9, 1.54, .13, PIEL);
  linea([[2.3, .1], [2.3, 1.6]], OSC, .045); for (let q = 0; q < 7; q++) { const a = (25 + q * 22) * Math.PI / 180; linea([[2.3, 1.6], [2.3 + Math.cos(a) * .3, 1.6 + Math.sin(a) * .3]], '#f4f1e6', .03); }
  /* 3. la mujer de vestido claro y brazos abiertos */
  pol([[2.93, 1.2], [3.27, 1.2], [3.52, .1], [2.68, .1]], '#d9d7cf', N); linea([[3.0, .95], [2.92, .2]], '#a9a8a2', .025); linea([[3.2, .95], [3.3, .2]], '#a9a8a2', .025); linea([[2.95, 1.14], [2.52, 1.2], [2.4, 1.02]], PIEL, .075); linea([[3.25, 1.14], [3.68, 1.2], [3.8, 1.05]], PIEL, .075); cabeza(3.1, 1.37, .125, PIEL);
  /* 4. el niño que alcanza la paloma */
  pol([[3.96, .7], [4.16, .7], [4.2, .1], [3.92, .1]], OSC, N); linea([[4.14, .64], [4.36, .98]], OSC, .07); cabeza(4.06, .83, .1, '#8a5a3c');
  pol([[4.4, 1.1], [4.62, 1.2], [4.72, 1.12], [4.56, 1.02]], '#f6f3ea', N); pol([[4.5, 1.14], [4.44, 1.36], [4.62, 1.2]], '#f6f3ea', N); pol([[4.56, 1.06], [4.7, .92], [4.66, 1.1]], '#f6f3ea', N);
  /* la rama seca y 5. la figura turquesa arrodillada */
  linea([[4.86, .1], [4.9, .62], [4.84, 1.08]], OCR, .05); linea([[4.9, .62], [5.06, .88]], OCR, .035); linea([[4.87, .82], [4.72, 1.0]], OCR, .03); linea([[4.88, .4], [4.74, .56]], OCR, .03);
  pol([[5.16, .8], [5.46, .8], [5.5, .44], [5.14, .44]], TUR, N); pol([[5.06, .46], [5.6, .46], [5.82, .1], [5.02, .1]], TUR, N); linea([[5.2, .74], [5.0, .52]], TUR, .07); cabeza(5.31, .93, .11, PIEL);
  c.restore();
  /* las teselas (3 cm) */
  c.strokeStyle = 'rgba(238,232,216,.2)'; c.lineWidth = 1; c.beginPath(); for (let x = 0; x < w; x += 6) { c.moveTo(x + .5, 0); c.lineTo(x + .5, h); } for (let y = 0; y < h; y += 6) { c.moveTo(0, y + .5); c.lineTo(w, y + .5); } c.stroke();
  mota(c, R, w, h, 6000, ['rgba(20,20,20,.07)', 'rgba(255,255,255,.07)']); });
/* el tótem de la estación */
const tTotem = () => tex(256, 1024, (c, w, h) => { c.fillStyle = '#f1f1ee'; c.fillRect(0, 0, w, h); c.fillStyle = '#1f8f4d'; c.font = 'italic bold 46px Arial, Helvetica, sans-serif'; c.textAlign = 'center'; c.fillText('MEGABÚS', w / 2, 120); c.strokeStyle = '#f0b429'; c.lineWidth = 7; c.beginPath(); c.arc(w / 2, 250, 150, -2.2, -.95); c.stroke();
  c.fillStyle = '#1f8f4d'; c.fillRect(0, 190, w, 150); c.fillStyle = '#fff'; c.font = 'bold 50px Arial, Helvetica, sans-serif'; c.fillText('Libertad', w / 2, 262); c.font = 'bold 30px Arial, Helvetica, sans-serif'; c.fillText('CL 13 - K 8', w / 2, 312);
  c.strokeStyle = '#1f8f4d'; c.lineWidth = 6; c.beginPath(); c.moveTo(70, 400); c.lineTo(70, 800); c.stroke(); c.fillStyle = '#1f8f4d'; for (let y = 400; y <= 800; y += 50) { c.beginPath(); c.arc(70, y, 10, 0, 6.3); c.fill(); } c.fillStyle = '#8b8f92'; for (let y = 392; y <= 800; y += 50) c.fillRect(96, y, 90 + ((y * 7) % 50), 12);
  c.fillStyle = '#c0322b'; c.fillRect(0, 900, w, 124); });

/* ───────── la obra ───────── */
export function buildLibertad() {
  if (!LIBE.ready) return; const O = new Obra('libertad'), S = O.S, M = O.M;
  const std = (col, o) => new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: .85, metalness: 0 }, o || {}));
  const tLad = tLadrillo(), mLad = mk(tLad, { polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), mLadV = new THREE.MeshStandardMaterial({ map: tLad, roughness: .93, metalness: 0 }), mPla = mk(tPlazoleta(), { polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), mSeto = new THREE.MeshStandardMaterial({ map: tHoja(), vertexColors: true, roughness: .95, metalness: 0 });
  const mBor = std(0xb7b4ab), tMos = tMosaico(), mMos = new THREE.MeshStandardMaterial({ map: tMos, roughness: .5, metalness: 0, emissive: 0xffffff, emissiveMap: tMos, emissiveIntensity: 0 }), mTot = new THREE.MeshStandardMaterial({ map: tTotem(), roughness: .6, metalness: 0 }), mTecho = std(0xc9c8c1, { side: THREE.DoubleSide });
  const mAzul = std(0x2f6fb5, { roughness: .6 }), mLona = [0xc8372d, 0x2f6fb5, 0xe6b422, 0x2e8f57, 0xefefea].map(c => std(c, { roughness: .8, side: THREE.DoubleSide }));
  const Bc = O.bs(mk(tLosa())), Bl = O.bs(mLad), Bv = O.buf(mLadV, false), Bg = O.bs(S.pas), Bk = O.buf(mBor), Bh = O.buf(mSeto), Bp = O.bs(mPla);
  const uvC = (x, y) => { const q = eje(x, y); return [q[0] / 1.5, q[1] / 3]; }, B0 = (x, y) => gzRaw(x, y) + ZB;
  const p3 = (p, z) => [p[0], p[1], z];

  /* 1. el piso. La franja baja de la calle 14 y de la esquina noroccidental, a la cota de la acera */
  drape(Bc, [PL[9], PL[10], PL[11], PL[12], PL[0]].concat(TL.slice(10).reverse()), [], 0, uvC, 7, gz);
  /* remates por fuera del borde, un poco más bajos: las esquinas hasta el encuentro de las aceras y, al oriente, el entrante de la
     estación y la franja junto al carril del Megabús (que no tiene acera) */
  { const zR = (x, y) => gzRaw(x, y) + .1; for (const Q of [[PL[12], [3390.12, 3418.81], PL[0]], [PL[1], [3470.97, 3408.69], [3471.45, 3409.5], [3471.57, 3413], PL[2]],
      [PL[2], [3471.57, 3413], [3471.88, 3421.5], [3472.2, 3430.14], [3475.21, 3456.19], [3476.25, 3466.6], [3478.04, 3484.5], PL[7], PL[6], PL[5], PL[4], PL[3]],
      [PL[7], [3478.04, 3484.5], [3478.42, 3488.3], [3477.97, 3488.36], PL[8]], [PL[10], [3393.58, 3500.87], PL[11]]]) drape(Bc, Q, [], 0, uvC, 7, zR); }
  /* el canto del borde del parque, que cierra el resalto sobre esos remates y sobre las aceras */
  for (let k = 0; k < PL.length; k++) { const a = PL[k], b = PL[(k + 1) % PL.length], m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.5)); for (let q = 0; q < m; q++) { const u = [lerp(a[0], b[0], q / m), lerp(a[1], b[1], q / m)], v = [lerp(a[0], b[0], (q + 1) / m), lerp(a[1], b[1], (q + 1) / m)], zu = gzRaw(u[0], u[1]), zv = gzRaw(v[0], v[1]); Bk.quad(p3(u, zu - .3), p3(v, zv - .3), p3(v, zv + ZB), p3(u, zu + ZB)); } }
  /* las gradas: filas paralelas al borde de la terraza, una por huella; donde la terraza no se levanta, una sola fila */
  { const OF = [0]; for (let i = 0; i < NR; i++) OF.push(D0 + i * TW); OF.push(DS + .2); const RG = OF.map(o => corrido(TL, -o)), nf = OF.length - 1; let s0 = 0;
    for (let k = 0; k < NT; k++) { const k1 = (k + 1) % NT, plano = LV[k] === 0 && LV[k1] === 0, m = Math.max(1, Math.ceil(TE[k].len / 2.4)), pt = (i, t) => [lerp(RG[i][k][0], RG[i][k1][0], t), lerp(RG[i][k][1], RG[i][k1][1], t)];
      for (let q = 0; q < m; q++) { const t0 = q / m, t1 = (q + 1) / m, sa = s0 + TE[k].len * t0, sb = s0 + TE[k].len * t1;
        const fila = (i0, i1, n0) => { const a = pt(i0, t0), b = pt(i0, t1), c = pt(i1, t1), d = pt(i1, t0), z = (p, n) => B0(p[0], p[1]) + Math.min(lev(p[0], p[1]), HR * n), ua = uvC(a[0], a[1]), ub = uvC(b[0], b[1]), uc = uvC(c[0], c[1]), ud = uvC(d[0], d[1]);
          Bc.quad(p3(a, z(a, n0)), p3(b, z(b, n0)), p3(c, z(c, n0)), p3(d, z(d, n0)), [ua[0], ua[1], ub[0], ub[1], uc[0], uc[1], ud[0], ud[1]]);
          if (n0 > 0 && n0 < 99) { const za0 = z(a, n0 - 1), za1 = z(a, n0), zb0 = z(b, n0 - 1), zb1 = z(b, n0); if (za1 - za0 > .004 || zb1 - zb0 > .004) Bv.quad(p3(a, za0), p3(b, zb0), p3(b, zb1), p3(a, za1), [sa / .96, 0, sb / .96, 0, sb / .96, (zb1 - zb0) / .96, sa / .96, (za1 - za0) / .96]); } };
        if (plano) fila(0, nf, 99); else for (let i = 0; i < nf; i++) fila(i, i + 1, i); }
      s0 += TE[k].len; }
    /* la terraza, por dentro de las gradas */
    drape(Bc, corrido(TL, -DS), [], 0, uvC, 9, gz); }
  /* la plazoleta redonda, hasta donde llegan las cuatro jardineras del centro */
  let RP = 12; for (const j of JARD) if (j.t[0] === 'c') RP = Math.min(RP, dlinea(CX, CY, j.P, true) - .85); LIBE.radio = RP;
  { const NS = 48, RR = [0, .34, .67, 1]; for (let i = 0; i < RR.length - 1; i++) for (let k = 0; k < NS; k++) { const a0 = k / NS * 6.2832, a1 = (k + 1) / NS * 6.2832, v = (r, a) => { const x = CX + Math.cos(a) * r * RP, y = CY + Math.sin(a) * r * RP; return [[x, y, gz(x, y) + .02], .5 + Math.cos(a) * r * .49, .5 + Math.sin(a) * r * .49]; }, A = v(RR[i], a0), B = v(RR[i], a1), Cc = v(RR[i + 1], a1), D = v(RR[i + 1], a0); Bp.quad(D[0], Cc[0], B[0], A[0], [D[1], D[2], Cc[1], Cc[2], B[1], B[2], A[1], A[2]]); } }

  /* 2. las jardineras: bordillo, prado, cenefa de ladrillo y setos */
  const DUR = C('#b9c545'), VIN = C('#7a2f45');
  const seto = (P, d1, d2, alto, col) => { const n = P.length, Q1 = [], Q2 = [], ok = [], Sx = [0];
    for (let k = 0; k < n; k++) { const a = P[(k + n - 1) % n], b = P[k], c = P[(k + 1) % n], l1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, l2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1; let nx = -(b[1] - a[1]) / l1 - (c[1] - b[1]) / l2, ny = (b[0] - a[0]) / l1 + (c[0] - b[0]) / l2; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      Q1.push([b[0] + nx * d1, b[1] + ny * d1]); Q2.push([b[0] + nx * d2, b[1] + ny * d2]); ok.push(dentro(Q2[k][0], Q2[k][1], P) && dlinea(Q2[k][0], Q2[k][1], P, true) > d2 * .78 && !dentro(Q2[k][0], Q2[k][1], CASM) && !dentro(Q1[k][0], Q1[k][1], CASM)); Sx.push(Sx[k] + l2); }
    for (let k = 0; k < n; k++) { const k1 = (k + 1) % n; if (!ok[k] || !ok[k1]) continue; const a1 = Q1[k], b1 = Q1[k1], a2 = Q2[k], b2 = Q2[k1], za = cama(a1[0], a1[1]) - .06, zb = cama(b1[0], b1[1]) - .06, ha = alto, u0 = Sx[k] / 1.3, u1 = Sx[k + 1] / 1.3, vt = (d2 - d1) / 1.3, vh = alto / 1.3;
      Bh.quad(p3(a1, za + ha), p3(b1, zb + ha), p3(b2, zb + ha), p3(a2, za + ha), [u0, 0, u1, 0, u1, vt, u0, vt], col); Bh.quad(p3(a1, za), p3(b1, zb), p3(b1, zb + ha), p3(a1, za + ha), [u0, 0, u1, 0, u1, vh, u0, vh], col); Bh.quad(p3(b2, zb), p3(a2, za), p3(a2, za + ha), p3(b2, zb + ha), [u1, 0, u0, 0, u0, vh, u1, vh], col);
      if (!ok[(k + n - 1) % n]) Bh.quad(p3(a2, za), p3(a1, za), p3(a1, za + ha), p3(a2, za + ha), [0, 0, vt, 0, vt, vh, 0, vh], col); if (!ok[(k1 + 1) % n]) Bh.quad(p3(b1, zb), p3(b2, zb), p3(b2, zb + ha), p3(b1, zb + ha), [0, 0, vt, 0, vt, vh, 0, vh], col); } };
  for (const j of JARD) { const P = j.P, n = P.length, Pi = corrido(P, -.25), Po = corrido(P, .25), zt = P.map(p => cama(p[0], p[1]) + .08), zl = P.map((p, k) => Math.min(gz(p[0], p[1]), gz(Po[k][0], Po[k][1])) - .15);
    for (let k = 0; k < n; k++) { const k1 = (k + 1) % n, a = P[k], b = P[k1], zb = Math.min(zl[k], zl[k1]);
      Bk.quad(p3(a, zb), p3(b, zb), p3(b, zt[k1]), p3(a, zt[k])); Bk.quad(p3(a, zt[k]), p3(b, zt[k1]), p3(Pi[k1], zt[k1]), p3(Pi[k], zt[k])); Bk.quad(p3(Pi[k1], zt[k1] - .12), p3(Pi[k], zt[k] - .12), p3(Pi[k], zt[k]), p3(Pi[k1], zt[k1])); }
    drape(Bg, Pi, [], 0, (x, y) => [x / 4, y / 4], 5, cama);
    if (j.t !== 'f') { const Pc = corrido(P, .7); let s = 0; for (let k = 0; k < n; k++) { const k1 = (k + 1) % n, l = Math.hypot(P[k1][0] - P[k][0], P[k1][1] - P[k][1]), z = p => gz(p[0], p[1]) + .014; Bl.quad(p3(Pc[k], z(Pc[k])), p3(Pc[k1], z(Pc[k1])), p3(P[k1], z(P[k1])), p3(P[k], z(P[k])), [s / .96, 0, (s + l) / .96, 0, (s + l) / .96, .73, s / .96, .73]); s += l; } }
    seto(P, .32, .95, .62, DUR); if (j.t[0] === 'c') seto(P, 1.3, 1.85, .45, VIN);
    LIBE.jardineras++; }

  /* 3. el mosaico: el muro en trapecio sobre dos pies de hormigón, con el dibujo hacia la plazoleta */
  { const zg = cama((MN[0] + MS[0]) / 2, (MN[1] + MS[1]) / 2), z0 = zg + .3, th = .11, at = (s, e, z) => [MN[0] + MD[0] * s + MW[0] * e, MN[1] + MD[1] * s + MW[1] * e, z], Bm = O.buf(mMos), Bf = O.buf(M.piedra);
    const F = [[MPIE, z0], [MAL, z0], [MAL, z0 + MHS], [0, z0 + MAH]];   /* el trapecio visto desde la plazoleta: el norte a la izquierda */
    Bm.quad(at(F[0][0], th, F[0][1]), at(F[1][0], th, F[1][1]), at(F[2][0], th, F[2][1]), at(F[3][0], th, F[3][1]), [MPIE / MAL, 0, 1, 0, 1, MHS / MAH, 0, 1]);
    Bf.quad(at(F[1][0], -th, F[1][1]), at(F[0][0], -th, F[0][1]), at(F[3][0], -th, F[3][1]), at(F[2][0], -th, F[2][1]));
    for (let k = 0; k < 4; k++) { const a = F[k], b = F[(k + 1) % 4]; Bf.quad(at(a[0], -th, a[1]), at(b[0], -th, b[1]), at(b[0], th, b[1]), at(a[0], th, a[1])); }
    for (const s of [1.35, 4.75]) { const p = at(s, 0, 0); box(O.parts, p, zg - .3, .6, .34, z0 - zg + .32, MD, M.hormigon); }
    /* la fila de astas, al norte del muro, y el farol de base cuadrada al sur */
    for (let i = 0; i < 6; i++) { const p = at(-1 - i * 1.06, -.25, 0), z = cama(p[0], p[1]); box(O.parts, p, z - .1, .3, .3, .3, MD, M.hormigon); cyl(O.parts, p, z + .2, .05, .035, 7.6, M.blanco, 8); cyl(O.parts, p, z + 7.8, .07, .07, .1, M.bronce, 8); }
    LIBE.mosaico = at(MAL / 2, 0, zg); }

  /* 4. la caseta blanca de cubierta plana, con el mostrador hacia la plazoleta y la puerta al sur */
  { const zg = cama(CC[0], CC[1]) + .04, H = 2.75, Bw = O.buf(M.blanco), Bo = O.buf(M.oscuro), n = CAS.length, Pr = corrido(CAS, .55), cj = caja(Pr);
    drape(Bc, corrido(CAS, 1), [], .05, uvC, 3, cama);
    for (let k = 0; k < n; k++) { const a = CAS[k], b = CAS[(k + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], nx = d[1], ny = -d[0];
      Bw.quad(p3(a, zg - .5), p3(b, zg - .5), p3(b, zg + H), p3(a, zg + H));
      const hueco = (s0, s1, z0, z1) => { const p = s => [a[0] + d[0] * s + nx * .03, a[1] + d[1] * s + ny * .03]; Bo.quad(p3(p(s0), zg + z0), p3(p(s1), zg + z0), p3(p(s1), zg + z1), p3(p(s0), zg + z1)); };
      if (ny > .8 && l > 1.5) hueco(.2, l - .2, .95, 2.2); else if (ny < -.8 && l > 3) hueco(l / 2 - .5, l / 2 + .5, 0, 2.1); else if (Math.abs(nx) > .8 && l > 3) hueco(l / 2 - .6, l / 2 + .6, 1.3, 2.1); }
    O.tapa(Pr, null, zg + H, mTecho, 3, cj); O.tapa(Pr, null, zg + H + .22, mTecho, 3, cj); const Bt = O.buf(mTecho); for (let k = 0; k < n; k++) { const a = Pr[k], b = Pr[(k + 1) % n]; Bt.quad(p3(a, zg + H), p3(b, zg + H), p3(b, zg + H + .22), p3(a, zg + H + .22)); }
    LIBE.caseta = [CC[0], CC[1], zg]; }

  /* 5. faroles de brazo con cabeza de led, bancas de hormigón (algunas pintadas de azul), sombrillas de venta y el tótem */
  const LUCES = [], farol = (p, dir, doble) => { const z = gz(p[0], p[1]); LUCES.push([p[0] + dir[0] * (doble ? 0 : 1.5), p[1] + dir[1] * (doble ? 0 : 1.5), z]); box(O.parts, p, z - .1, .36, .36, .8, dir, M.poste); cyl(O.parts, p, z + .7, .085, .06, 6.6, M.poste, 8);
    for (const s of doble ? [1, -1] : [1]) { const e = [dir[0] * s, dir[1] * s], q = [p[0] + e[0] * .7, p[1] + e[1] * .7], c = [p[0] + e[0] * 1.5, p[1] + e[1] * 1.5]; box(O.parts, q, z + 7.2, 1.4, .07, .07, e, M.poste, false); box(O.parts, c, z + 7.14, .66, .28, .09, e, M.poste, false); box(O.parts, c, z + 7.115, .54, .2, .03, e, M.luz, false); } };
  const haciaC = p => { const l = Math.hypot(CX - p[0], CY - p[1]) || 1; return [(CX - p[0]) / l, (CY - p[1]) / l]; };
  /* faroles: dos a cada entrada de la plazoleta, junto a las puntas de las jardineras del centro, y uno en la esquina de afuera de cada cuña */
  const cerca = (j, p) => { let b = null, bd = 1e9; for (const q of j.P) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; b = q; } } return [b, bd]; }, hacia = (q, p, d) => { const l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1; return [q[0] + (p[0] - q[0]) / l * d, q[1] + (p[1] - q[1]) / l * d]; }, lejosC = j => { let b = null, bd = -1; for (const q of j.P) { const d = Math.hypot(q[0] - CX, q[1] - CY); if (d > bd) { bd = d; b = q; } } return b; };
  let nf = 0; const JC = JARD.filter(j => j.t[0] === 'c');
  for (const g of [45, 135, 225, 315]) { const p = polar(RP + 4.5, g); for (const j of JC.map(j => [cerca(j, p), j]).sort((a, b) => a[0][1] - b[0][1]).slice(0, 2)) { const q = hacia(j[0][0], p, .5), e = hacia([0, 0], [p[0] - q[0], p[1] - q[1]], 1); if (!enJard(q[0], q[1])) { farol(q, e, 0); nf++; } } }
  for (const j of JARD) if (j.t === 'j') { const b = lejosC(j), q = hacia(b, [CX, CY], -.6); if (libreEn(q[0], q[1], .3)) { farol(q, hacia([0, 0], [q[0] - CX, q[1] - CY], 1), 0); nf++; } }
  { const p = [MS[0] + MD[0] * 1.3, MS[1] + MD[1] * 1.3]; if (enJard(p[0], p[1])) { const z = cama(p[0], p[1]); box(O.parts, p, z - .1, .5, .5, .7, MD, M.hormigon); cyl(O.parts, p, z + .6, .1, .07, 5.2, M.poste, 8); box(O.parts, [p[0] + MW[0] * .5, p[1] + MW[1] * .5], z + 5.75, 1.1, .3, .09, MW, M.poste, false); box(O.parts, [p[0] + MW[0] * .7, p[1] + MW[1] * .7], z + 5.72, .56, .22, .03, MW, M.luz, false); LUCES.push([p[0] + MW[0] * 1.6, p[1] + MW[1] * 1.6, gz(p[0] + MW[0] * 3, p[1] + MW[1] * 3)]); nf++; } }
  LIBE.faroles = nf;
  const banca = (p, dir, mat) => { const z = gz(p[0], p[1]), t = [-dir[1], dir[0]]; box(O.parts, p, z + .36, 1.9, .5, .1, t, mat); for (const s of [-.7, .7]) box(O.parts, [p[0] + t[0] * s, p[1] + t[1] * s], z, .14, .44, .36, t, mat); };
  /* bancas: de cara a la plazoleta, sobre la cenefa de las jardineras del norte, el occidente y el sur (el oriente queda libre ante el
     mosaico), y cuatro azules por fuera, de cara al paseo del anillo */
  let nb = 0; for (const g of [72, 108, 162, 198, 252, 288]) { const p = polar(RP + .3, g); if (!enJard(p[0], p[1], .25)) { banca(p, haciaC(p), M.hormigon); nb++; } }
  for (const j of JC) { const b = lejosC(j), q = hacia(b, [CX, CY], -.55), d = haciaC(q); if (!enJard(q[0], q[1], .2)) { banca(q, [-d[0], -d[1]], mAzul); nb++; } }
  LIBE.bancas = nb;
  const sombrilla = (p, k) => { const z = gz(p[0], p[1]), dir = [E1[0], E1[1]]; cyl(O.parts, p, z, .03, .03, 2.35, M.poste, 6); cyl(O.parts, p, z + 2.0, 1.3, .06, .5, mLona[k % mLona.length], 8); box(O.parts, [p[0] + dir[0] * .2, p[1] + dir[1] * .2], z, 1.25, .7, .92, dir, k % 2 ? M.blanco : M.poste); box(O.parts, [p[0] - dir[0] * .85, p[1] - dir[1] * .85], z, .4, .4, .45, dir, mLona[(k + 2) % mLona.length]); };
  { let k = 0; for (const x of [3407, 3418.5, 3430, 3443.5, 3455]) sombrilla([x, 3418.25 - (x - 3394.6) * .12517 + 1.05], k++); for (const [x, y] of [[3392.4, 3441], [3394.7, 3470], [3395.6, 3482.5], [3401, 3497.6]]) sombrilla([x, y], k++); LIBE.sombrillas = k; }
  { const p = [3468.3, 3417.6], z = gz(p[0], p[1]), dir = [E1[0], E1[1]], Bt = O.buf(mTot), w = .5, h = 4.3, e = .17, f = (sg) => { const a = [p[0] - dir[0] * w * sg + E2[0] * e * sg, p[1] - dir[1] * w * sg + E2[1] * e * sg], b = [p[0] + dir[0] * w * sg + E2[0] * e * sg, p[1] + dir[1] * w * sg + E2[1] * e * sg]; Bt.quad(p3(b, z), p3(a, z), p3(a, z + h), p3(b, z + h), [0, 0, 1, 0, 1, 1, 0, 1]); };
    box(O.parts, p, z, w * 2 - .02, e * 2 - .02, h, dir, M.blanco); f(1); f(-1); LIBE.totem = p; }

  /* de noche: el charco de luz de cada farol y el mosaico, alumbrado */
  { mMos.userData.night = .3; const tP = tex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, '#8a8a8a'); gr.addColorStop(1, '#000'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), mPool = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: 0xfff0d2, emissiveMap: tP, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); mPool.userData.night = .27;
    const pg = new THREE.Group(); for (const q of LUCES) { const m = new THREE.Mesh(new THREE.CircleGeometry(8, 20).rotateX(-Math.PI / 2), mPool); m.position.set(q[0], q[2] + .2, -q[1]); pg.add(m); } const pm = mergeStatic(pg); pm.traverse(o => { if (o.isMesh) { o.renderOrder = 9; o.castShadow = false; o.receiveShadow = false; } }); O.extra.push(pm); TRK.nightMats = (TRK.nightMats || []).concat([mPool, mMos]); }
  const g = O.fin(); G.scene.add(g); LIBE.group = g; LIBE.tri = O.tri; LIBE.PL = PL; LIBE.TL = TL; LIBE.nivel = (x, y) => gz(x, y); LIBE.cama = cama; LIBE.lev = lev;
  return g;
}
