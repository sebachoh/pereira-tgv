/* Aeropuerto Matecaña: lo edificado. La terminal nueva (2020) con su cubierta curva, sus cuatro muelles y pasarelas, el
   viaducto de salidas y la calle baja de llegadas, la torre de control, los hangares y bodegas, los bomberos, la
   planta de combustible, los parqueaderos y las torres de alumbrado de la plataforma.

   Comprobado con OpenStreetMap, la foto aérea de Esri, Street View y las cotas del IGAC:
   · la planta de la terminal: 187 m de largo por 44 a 62 de fondo, paralela a la pista; fachada de tierra en arco bajo una
     cubierta que vuela hasta 17 m, y cuatro muelles de 25 m hacia la plataforma, frente a los puestos 8 a 11;
   · los tres niveles: calle baja (llegadas y entrada al parqueadero) a 1 339,4 m, plataforma a 1 343,6 y salidas a 1 351,1;
     la cubierta, de 1 357 a 1 363 m, y los muelles, de 1 353,7 a 1 355,2;
   · el viaducto de salidas: su trazado (OpenStreetMap) y su perfil (IGAC), de 1 340 m en el pie de la rampa a 1 351 frente
     a la fachada y 1 349 donde vuelve a la calle; barandas de acero amarillas, muros de la rampa con paneles en rombo y
     muros con enredadera en la calle baja;
   · la torre de control: 28,5 m hasta lo más alto (1 371,8 m en el IGAC), fuste blanco y cabina octogonal sobre un edificio
     crema de dos plantas; la planta de cada hangar y bodega, el hangar de cubierta azul y los bomberos.
   Aproximado: el despiece de las fachadas y los colores exactos, el interior (no se ve), la forma de la cubierta entre
   las cotas medidas, el campo de paneles solares, el rótulo de la fachada, la altura de hangares y bodegas (el IGAC no
   la da bien), las letras PEREIRA de la glorieta, la planta de combustible, los carros de los parqueaderos, el número
   y sitio de las torres de alumbrado y de los faroles, y el andén a ras de suelo de los dos extremos de la terminal (el
   andén alto de salidas solo existe donde el viaducto se arrima al edificio, entre las abscisas 1 198 y 1 334). */
import * as THREE from 'three';
import { clamp, lerp, smooth } from '../util.js';
import { TRK } from './trackgfx.js';
import { PROPS } from './props.js';
import { box, cyl } from './victoria.js';
import { tex } from './landmarks.js';
import { Obra, caja as cajaP } from './bloques.js';
import { auto } from './coomnes.js';
import { arbol } from './arboles.js';
import { MAT_DATA as D } from './matecanadata.js';
import { so, aSO, dSO, C, pares, rnd, Luces, tabla, zPlat, tiende, dentro, ATRAQUE, AVION } from './matecanaeje.js';
import { ESTD } from './estadiodata.js';

export const VIAS_EDIF = [908566454, 908566455, 908566456, 908566457, 908566458, 970517429, 970522637, 970522638, 908566460, 970520301, 970522640, 970522639, 908566462];
/* la terminal, en ejes de pista */
export const SA = 1169, SB = 1356, OA = 207, ZP = 1343.6, ZS = 1351.1, MUELLES = [[11, 1197], [10, 1236.7], [9, 1276.5], [8, 1316.8]];
const tT = s => clamp((s - SA) / (SB - SA), 0, 1);
const oF = s => 251 + 8 * Math.sin(Math.PI * tT(s));                              /* fachada de vidrio del lado tierra */
const oR = s => 252 + 17 * Math.pow(Math.sin(Math.PI * tT(s)), 1.15);             /* borde de la cubierta */
const OE = 203.5, OK = 266.2, OM = 263.2;                                         /* alero del lado aire, bordillo de salidas, muro de la planta baja */
const zR = (s, o) => { const t = tT(s), v = clamp((o - OE) / (oR(s) - OE), 0, 1), k = 1 - .22 * (2 * t - 1) ** 2; return 1357.2 + k * 5.8 * Math.sin(Math.PI / 2 * Math.min(1, v / .62)) - (v > .62 ? 1.6 * ((v - .62) / .38) ** 2 : 0); };
const zL = tabla([[1128, 1340.7], [1170, 1339.8], [1205, 1339.4], [1233, 1339.7], [1277, 1342.6], [1323, 1345.8], [1364, 1348.5], [1392, 1348.9]]);   /* calle baja */
const zV = tabla([[1096, 1340], [1114, 1340.8], [1137, 1342.4], [1160, 1345.6], [1205, 1350.3], [1222, 1351], [1300, 1351.1], [1324, 1350.9], [1364, 1348.9], [1385, 1349.2]]);   /* viaducto */
const CV = [[1095.8, 253.6], [1106.5, 260.7], [1112.2, 265.2], [1125.1, 269.4], [1133, 271.5], [1160, 273.6], [1204, 274.5], [1310, 274.5], [1332, 273.6], [1347, 273.6], [1374, 273.3], [1385, 275.8]];
const hwV = tabla([[1150, 4.3], [1204, 8.25], [1310, 8.25], [1332, 4.3], [1350, 3.2]]);
const CL = [[1135, 257.8], [1150, 259], [1182, 259.6], [1200, 264], [1214, 270.6], [1226, 271.6], [1324, 271.2], [1336, 267.4], [1350, 265.6], [1364, 265.8], [1389.2, 267]], hwL = tabla([[1320, 4.4], [1336, 3], [1400, 3]]);
/* el andén de salidas solo existe donde el viaducto se arrima a la terminal: su borde, el muro de la planta baja y el borde sur de la calle baja */
const SW = 1198, SE = 1334, oAnd = tabla([[1198, 258.3], [1201.5, 259.2], [1216, 266.2], [1310, 266.2], [1332, 269.3], [1334, 269.5]]), oMur = s => Math.max(oF(s) + .3, Math.min(oAnd(s) - 3, 263.2));
const oCal = tabla([[1150, 254.5], [1183, 255.1], [1201.9, 259.9], [1215.9, 266.5], [1324, 266.7], [1336, 264.3], [1350, 262.5], [1364, 262.7], [1389, 263.9]]);
const TORRE = [1113.5, 198.5], GLORIETA = [-2125, 3624];
/* explanadas a cota medida (IGAC) de lo que queda fuera de las plataformas */
const PADS = [[512167301, 1338.8], [512344410, 1336.2], [800826834, 1335.2], [800826835, 1335.2]];
const via = id => { const v = D.vias.find(v => v[4] === id), P = []; if (v) for (let k = 5; k < v.length; k += 2) P.push([v[k] / 10, v[k + 1] / 10]); return P; };
const PARQ = [1016515033, 1011683174, 1011683175, 1011683173, 1011683172];   /* calles de los parqueaderos */

export function nivelaEdif(aplana) {
  const rect = (s0, s1, o0, o1) => [so(s0, o0), so(s1, o0), so(s1, o1), so(s0, o1)];
  for (const P of D.aero.plataforma) aplana(pares(P), zPlat, 14);
  aplana(rect(1030, 1128, 116, 240), (x, y) => zPlat(x, y) + 1.2 * smooth(140, 185, aSO(x, y)[1]), 10);   /* torre y bodegas */
  for (const [id, z] of PADS) { const e = D.edif.find(e => e.id === id); if (e) aplana(pares(e.P), z, 9); }
  aplana(rect(SA - 2, SB + 2, 182, 247), ZP, 26);
  const B = []; for (let s = 1128; s <= 1392; s += 12) B.push(so(s, s > SA && s < SB ? oF(s) - 5 : 251)); for (let s = 1392; s >= 1128; s -= 24) B.push(so(s, 291));
  aplana(B, (x, y) => zL(aSO(x, y)[0]), 9);
}

export function siembraEdif() {
  const R = rnd(77), esp = ['mango', 'guayacan', 'almendro', 'rosado', 'guayacan', 'ficus'];
  /* palmas reales: por fuera de la calle de salida, en la isla de la glorieta y al pie de la rampa */
  { const P = via(686996798); let falta = 0; for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let d = falta;
    for (; d < L; d += 15) { const t = d / L, x = lerp(a[0], b[0], t) + (b[1] - a[1]) / L * 7.5, y = lerp(a[1], b[1], t) - (b[0] - a[0]) / L * 7.5, q = aSO(x, y); if (q[0] > 1120 && q[0] < 1560) arbol(x, y, 12 + R() * 4, 'real'); } falta = d - L; } }
  for (let k = 0; k < 7; k++) { const a = 1.2 + k * .62; arbol(GLORIETA[0] + Math.cos(a) * 14, GLORIETA[1] + Math.sin(a) * 14, 11 + R() * 3, 'real'); }
  for (const q of [[1090, 238], [1099, 232], [1108, 226], [1150, 244], [1160, 246]]) { const p = so(q[0], q[1]); arbol(p[0], p[1], 6 + R() * 2, 'plumosa'); }
  /* los árboles sueltos del mapa y los del cementerio */
  /* (los del recuadro del estadio los siembra estadio.js, corridos con sus calles) */
  for (let k = 0; k < D.arboles.length; k += 2) { const x = D.arboles[k] / 10, y = D.arboles[k + 1] / 10, h = 6.5 + R() * 4, e = esp[(R() * esp.length) | 0]; if (x > ESTD.x0 && y > ESTD.y0 && x < ESTD.x0 + (ESTD.nx - 1) * ESTD.paso && y < ESTD.y0 + (ESTD.ny - 1) * ESTD.paso) continue; arbol(x, y, h, e); }
  for (const c of D.cemen) { const P = []; for (let k = 0; k < c.length; k += 2) P.push([c[k] / 10, c[k + 1] / 10]); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    for (let n = 0; n < 60; n++) { const x = lerp(x0, x1, R()), y = lerp(y0, y1, R()); if (dentro(P, x, y) && !D.edif.some(e => dentro(pares(e.P), x, y))) arbol(x, y, 6 + R() * 5, n % 5 ? 'guayacan' : 'mango'); } }
  /* sombra en los parqueaderos */
  for (const id of PARQ) { const P = via(id); for (let k = 1; k < P.length; k += 2) { const a = P[k - 1], b = P[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 18) continue; arbol((a[0] + b[0]) / 2 - (b[1] - a[1]) / L * 9.4, (a[1] + b[1]) / 2 + (b[0] - a[0]) / L * 9.4, 7 + R() * 2, 'almendro'); } }
}

export function buildEdif(g, ctx) {
  const suelo = ctx.suelo, muestreo = ctx.muestreo, R = rnd(4107), O = new Obra('aeropuerto-edificios'), noche = (m, k) => { m.userData.night = k; TRK.nightMats = (TRK.nightMats || []).concat(m); return m; };
  const std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: 0 }, o)), rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }, DS = THREE.DoubleSide;
  /* ── materiales ── */
  const vidrio = luz => tex(256, 256, (c, w, h) => { const Q = rnd(31); c.fillStyle = luz ? '#000' : '#3f6f6d'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) { const v = Q(); if (luz) { c.fillStyle = v < .55 ? `rgba(255,${214 + (Q() * 30 | 0)},150,${.35 + Q() * .5})` : 'rgba(255,220,160,.08)'; c.fillRect(i * 64 + 3, 0, 58, 188); }
      else { const gr = c.createLinearGradient(0, 0, 0, 190); gr.addColorStop(0, `rgb(${96 + v * 30 | 0},${150 + v * 26 | 0},${150 + v * 24 | 0})`); gr.addColorStop(1, `rgb(${44 + v * 20 | 0},${88 + v * 20 | 0},${90 + v * 20 | 0})`); c.fillStyle = gr; c.fillRect(i * 64, 0, 64, 190); } }
    if (!luz) { c.fillStyle = '#8d9498'; c.fillRect(0, 190, w, 66); c.fillStyle = 'rgba(40,44,48,.5)'; c.fillRect(0, 190, w, 2); c.fillRect(0, 252, w, 4); c.fillStyle = '#737a80'; for (let i = 0; i < 4; i++) c.fillRect(i * 64 - 2, 0, 5, h); c.fillRect(0, 92, w, 3); } });
  const M = {
    col: std({ vertexColors: true, side: DS }), metal: std({ vertexColors: true, roughness: .42, metalness: .55, side: DS }),
    vid: noche(std({ map: rep(vidrio(false)), emissiveMap: rep(vidrio(true)), emissive: 0xffffff, emissiveIntensity: 0, roughness: .16, metalness: .45, side: DS }), .85),
    cris: noche(std({ color: 0x1b3436, roughness: .1, metalness: .75, emissive: 0x9fd8c8, emissiveIntensity: 0, side: DS }), .12),
    lam: std({ vertexColors: true, roughness: .6, metalness: .25, side: DS, map: rep(tex(64, 64, (c, w, h) => { for (let x = 0; x < w; x += 8) { const gr = c.createLinearGradient(x, 0, x + 8, 0); gr.addColorStop(0, '#c9c9c9'); gr.addColorStop(.5, '#ffffff'); gr.addColorStop(1, '#bdbdbd'); c.fillStyle = gr; c.fillRect(x, 0, 8, h); } c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(0, 0, w, 1); })) }),
    viaT: std({ roughness: .92, map: rep(tex(512, 256, (c, w, h) => { const Q = rnd(5); c.fillStyle = '#48484a'; c.fillRect(0, 0, w, h); for (let k = 0; k < 5000; k++) { c.fillStyle = Q() < .5 ? 'rgba(15,15,18,.16)' : 'rgba(170,170,165,.08)'; c.fillRect(Q() * w, Q() * h, 1 + Q() * 4, 1 + Q() * 7); }
      c.fillStyle = 'rgba(235,235,228,.9)'; c.fillRect(14, 0, 4, h); c.fillRect(238, 0, 4, h); c.fillRect(126, 0, 4, h * .4);
      c.fillStyle = '#8f8d86'; c.fillRect(256, 0, 44, h); c.fillStyle = '#d6b22a'; c.fillRect(300, 0, 4, h); c.fillStyle = 'rgba(235,235,228,.9)'; c.fillRect(498, 0, 4, h); c.fillRect(372, 0, 3, h * .4); c.fillRect(436, 0, 3, h * .4); })) }),
    bar: std({ side: DS, alphaTest: .5, roughness: .5, metalness: .3, map: rep(tex(64, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#e3b215'; c.fillRect(0, 0, w, 7); c.fillRect(0, 24, w, 4); c.fillRect(0, 42, w, 4); c.fillRect(0, 58, w, 6); c.fillRect(0, 0, 6, h); c.fillRect(30, 7, 3, h); })) }),
    panel: std({ roughness: .95, map: rep(tex(128, 128, (c, w, h) => { const Q = rnd(8); c.fillStyle = '#a19f96'; c.fillRect(0, 0, w, h); for (let k = 0; k < 900; k++) { c.fillStyle = Q() < .5 ? 'rgba(60,60,55,.08)' : 'rgba(235,235,225,.07)'; c.fillRect(Q() * w, Q() * h, 2 + Q() * 8, 2 + Q() * 5); }
      for (const [x, y] of [[32, 32], [96, 32], [32, 96], [96, 96]]) { c.beginPath(); c.moveTo(x, y - 26); c.lineTo(x + 26, y); c.lineTo(x, y + 26); c.lineTo(x - 26, y); c.closePath(); c.fillStyle = 'rgba(255,255,250,.13)'; c.fill(); c.strokeStyle = 'rgba(50,50,46,.4)'; c.lineWidth = 2; c.stroke(); }
      c.fillStyle = 'rgba(40,40,36,.45)'; c.fillRect(0, 0, w, 2); c.fillRect(0, 0, 2, h); c.fillRect(64, 0, 1, h); c.fillRect(0, 64, w, 1); })) }),
    hiedra: std({ roughness: 1, map: rep(tex(128, 128, (c, w, h) => { const Q = rnd(12); c.fillStyle = '#8b8a80'; c.fillRect(0, 0, w, h); for (let k = 0; k < 2600; k++) { const v = Q(); c.fillStyle = `rgba(${30 + v * 50 | 0},${78 + v * 70 | 0},${28 + v * 36 | 0},${.5 + Q() * .45})`; const y = Q() * h * (Q() < .25 ? 1 : .86); c.beginPath(); c.arc(Q() * w, y, 2 + Q() * 5, 0, 7); c.fill(); } })) }),
    letra: noche(std({ side: DS, alphaTest: .45, roughness: .6, emissive: 0xffffff, emissiveIntensity: 0, map: tex(1024, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#f4f4f0'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 150px Arial, Helvetica, sans-serif'; c.fillText('PEREIRA', w / 2, 70, w - 20);
      c.font = '600 58px Arial, Helvetica, sans-serif'; c.fillText('AEROPUERTO INTERNACIONAL MATECAÑA', w / 2, 204, w - 16); }) }), .5),
    senal: std({ side: DS, map: tex(128, 64, (c, w, h) => { c.fillStyle = '#1d4fa3'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = 'bold 54px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('P', 30, 34); c.font = 'bold 15px Arial, sans-serif'; c.fillText('LLEGADAS', 88, 34); }) }),
    pintura: std({ vertexColors: true, roughness: .45, metalness: .3 })
  };
  M.letra.emissiveMap = M.letra.map;
  const Bc = O.buf(M.col), Bm = O.buf(M.metal), Bv = O.buf(M.vid), Bk = O.buf(M.cris), Bl = O.buf(M.lam), Bb = O.buf(M.bar, false), Bt = O.buf(M.letra, false);
  const CONC = C(0xb9b7ae), PAN = C(0xdcdad2), ALU = C(0x9aa0a6), BLA = C(0xf2f2ee), OSC = C(0x2a2d31), GRIS = C(0x70757a), PISO = C(0xb4b1a8), TECHO = C(0xe9eae8), AZUL = C(0x2c62a8), ROJO = C(0xb5302a);
  const P3 = (s, o, z) => { const p = so(s, o); return [p[0], p[1], z]; };
  /* prisma sobre un contorno antihorario de puntos [s, o, zbase?, ztecho?] */
  const prisma = (B, Q, z0, z1, col, op) => { const n = Q.length, zb = q => q[2] === undefined ? z0 : q[2], zt = q => q[3] === undefined ? z1 : q[3], k = op && op.uv; let L = 0;
    for (let i = 0; i < n; i++) { const a = Q[i], b = Q[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); B.quad(P3(a[0], a[1], zb(a)), P3(b[0], b[1], zb(b)), P3(b[0], b[1], zt(b)), P3(a[0], a[1], zt(a)), k ? [L / k, zb(a) / k, (L + l) / k, zb(b) / k, (L + l) / k, zt(b) / k, L / k, zt(a) / k] : null, col); L += l; }
    if (!op || op.tapa !== false) for (let i = 1; i < n - 1; i++) B.tri(P3(Q[0][0], Q[0][1], zt(Q[0])), P3(Q[i][0], Q[i][1], zt(Q[i])), P3(Q[i + 1][0], Q[i + 1][1], zt(Q[i + 1])), null, (op && op.ct) || col);
    if (op && op.fondo) for (let i = 1; i < n - 1; i++) B.tri(P3(Q[0][0], Q[0][1], zb(Q[0])), P3(Q[i + 1][0], Q[i + 1][1], zb(Q[i + 1])), P3(Q[i][0], Q[i][1], zb(Q[i])), null, op.fondo === true ? col : op.fondo); };
  const cajon = (B, s0, s1, o0, o1, z0, z1, col, op) => prisma(B, [[s0, o0], [s1, o0], [s1, o1], [s0, o1]], z0, z1, col, op);
  /* caja orientada: centro c, rumbo u (en ejes de pista), medio largo y medio ancho; el piso puede ir en pendiente */
  const cajaU = (B, c, u, hl, hw, za, zb, h, col, op) => { const n = [-u[1], u[0]], q = (a, b, z) => [c[0] + u[0] * a + n[0] * b, c[1] + u[1] * a + n[1] * b, z, z + h]; prisma(B, [q(-hl, -hw, za), q(hl, -hw, zb), q(hl, hw, zb), q(-hl, hw, za)], 0, 0, col, op); };
  /* paño vertical entre dos puntos (s, o), mirando a la derecha de a→b; uv del vidrio: módulo de 1,5 m y franjas de 3,6 m */
  const pano = (B, a, b, z0a, z0b, z1a, z1b, col, u0, zr) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = 6, v = z => (z - (zr || 0)) / 3.6; B.quad(P3(a[0], a[1], z0a), P3(b[0], b[1], z0b), P3(b[0], b[1], z1b), P3(a[0], a[1], z1a), u0 === undefined ? null : [u0 / k, v(z0a), (u0 + l) / k, v(z0b), (u0 + l) / k, v(z1b), u0 / k, v(z1a)], col); };
  const poli = (c, r, n, rot) => { const Q = []; for (let k = 0; k < n; k++) { const a = (rot || 0) + k / n * 6.2832; Q.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]); } return Q; };
  const baranda = (a, b, za, zb, d0) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); Bb.quad([a[0], a[1], za], [b[0], b[1], zb], [b[0], b[1], zb + 1.1], [a[0], a[1], za + 1.1], [d0 / 2, 0, (d0 + l) / 2, 0, (d0 + l) / 2, 1, d0 / 2, 1]); };
  const mapa = q => so(q[0], q[1]);

  /* ═════ la terminal ═════ */
  const NS = 40, NO = 14, RS = i => lerp(SA - 2.5, SB + 2.5, i / NS), RO = (i, j) => lerp(OE, oR(RS(i)), j / NO), ESP = .75, Bs = O.buf(O.T.sol);
  for (let i = 0; i < NS; i++) for (let j = 0; j < NO; j++) {
    const q = (a, b) => { const s = RS(a), o = RO(a, b); return [s, o, zR(s, o)]; }, A = q(i, j), B = q(i + 1, j), Cc = q(i + 1, j + 1), Dd = q(i, j + 1), sol = i >= 9 && i < 31 && j >= 2 && j < 8;
    if (sol) Bs.quad(P3(A[0], A[1], A[2] + .12), P3(B[0], B[1], B[2] + .12), P3(Cc[0], Cc[1], Cc[2] + .12), P3(Dd[0], Dd[1], Dd[2] + .12), [A[0] / 8, A[1] / 8, B[0] / 8, B[1] / 8, Cc[0] / 8, Cc[1] / 8, Dd[0] / 8, Dd[1] / 8]);
    Bl.quad(P3(...A), P3(...B), P3(...Cc), P3(...Dd), [A[0] / 2.4, A[1] / 9, B[0] / 2.4, B[1] / 9, Cc[0] / 2.4, Cc[1] / 9, Dd[0] / 2.4, Dd[1] / 9], TECHO);
    Bc.quad(P3(A[0], A[1], A[2] - ESP), P3(Dd[0], Dd[1], Dd[2] - ESP), P3(Cc[0], Cc[1], Cc[2] - ESP), P3(B[0], B[1], B[2] - ESP), null, C(0xd4d6d8));
    /* canto de aluminio en todo el borde */
    if (j === 0) Bm.quad(P3(B[0], B[1], B[2] - ESP), P3(A[0], A[1], A[2] - ESP), P3(A[0], A[1], A[2] + .1), P3(B[0], B[1], B[2] + .1), null, ALU);
    if (j === NO - 1) Bm.quad(P3(Dd[0], Dd[1], Dd[2] - ESP - .2), P3(Cc[0], Cc[1], Cc[2] - ESP - .2), P3(Cc[0], Cc[1], Cc[2] + .12), P3(Dd[0], Dd[1], Dd[2] + .12), null, ALU);
    if (i === 0) Bm.quad(P3(A[0], A[1], A[2] - ESP), P3(Dd[0], Dd[1], Dd[2] - ESP), P3(Dd[0], Dd[1], Dd[2] + .1), P3(A[0], A[1], A[2] + .1), null, ALU);
    if (i === NS - 1) Bm.quad(P3(Cc[0], Cc[1], Cc[2] - ESP), P3(B[0], B[1], B[2] - ESP), P3(B[0], B[1], B[2] + .1), P3(Cc[0], Cc[1], Cc[2] + .1), null, ALU);
  }
  const zBajo = s => zL(s) - 1.3, NT = 34, SS = [SW, 1201.5, 1216, 1310, 1332, SE]; for (let k = 0; k <= NT; k++) { const v = lerp(SA, SB, k / NT); if (!SS.some(q => Math.abs(q - v) < 1.2)) SS.push(v); } SS.sort((a, b) => a - b);
  for (let k = 0; k < SS.length - 1; k++) { const s0 = SS[k], s1 = SS[k + 1], and = (s0 + s1) / 2 > SW && (s0 + s1) / 2 < SE;
    /* lado aire: zócalo de panel y, del nivel de salas hacia arriba, vidrio */
    pano(Bc, [s1, OA], [s0, OA], ZP - 1.4, ZP - 1.4, ZS, ZS, PAN); pano(Bv, [s1, OA], [s0, OA], ZS, ZS, zR(s1, OA) - ESP, zR(s0, OA) - ESP, null, SB - s1, ZS);
    pano(Bm, [s1, OA - .04], [s0, OA - .04], ZS - .35, ZS - .35, ZS + .1, ZS + .1, ALU);
    /* lado tierra: vidrio del nivel de salidas a la cubierta */
    const a = [s0, oF(s0)], b = [s1, oF(s1)]; pano(Bv, a, b, ZS, ZS, zR(a[0], a[1]) - ESP, zR(b[0], b[1]) - ESP, null, s0 - SA, ZS);
    if (and) { const ea = [s0, oAnd(s0)], eb = [s1, oAnd(s1)], ma = [s0, oMur(s0)], mb = [s1, oMur(s1)];
      /* andén de salidas: la losa de la fachada al bordillo; debajo, el muro de la planta de llegadas */
      Bc.quad(P3(a[0], a[1], ZS), P3(ea[0], ea[1], ZS), P3(eb[0], eb[1], ZS), P3(b[0], b[1], ZS), null, PISO); Bc.quad(P3(ma[0], ma[1], ZS - .5), P3(mb[0], mb[1], ZS - .5), P3(eb[0], eb[1], ZS - .5), P3(ea[0], ea[1], ZS - .5), null, C(0x8e8c85));
      pano(Bc, ea, eb, ZS - .5, ZS - .5, ZS, ZS, CONC); pano(Bc, ma, mb, zBajo(s0), zBajo(s1), ZS - .5, ZS - .5, CONC); }
    else { /* en los extremos la fachada baja hasta la calle: panel con una o dos franjas de ventanas, y un andén a ras de suelo */
      pano(Bc, a, b, zBajo(s0), zBajo(s1), ZS, ZS, PAN); pano(Bm, [s0, oF(s0) + .04], [s1, oF(s1) + .04], ZS - .35, ZS - .35, ZS + .1, ZS + .1, ALU);
      const g0 = zL(s0), g1 = zL(s1), alto = ZS - Math.max(g0, g1), va = [s0 + .5, oF(s0 + .5) + .07], vb = [s1 - .5, oF(s1 - .5) + .07];
      if (alto > 8.5) { pano(Bk, va, vb, g0 + .7, g1 + .7, g0 + 3.3, g1 + 3.3); pano(Bk, va, vb, ZS - 5, ZS - 5, ZS - 1.7, ZS - 1.7); } else if (alto > 4.6) pano(Bk, va, vb, ZS - 3.9, ZS - 3.9, ZS - 1.5, ZS - 1.5);
      const c0 = Math.max(oF(s0) + .5, oCal(s0) - .15), c1 = Math.max(oF(s1) + .5, oCal(s1) - .15), z0 = suelo(...so(s0, c0)) + .2, z1 = suelo(...so(s1, c1)) + .2;
      Bc.quad(P3(a[0], a[1], z0), P3(s0, c0, z0), P3(s1, c1, z1), P3(b[0], b[1], z1), null, PISO); pano(Bc, [s0, c0], [s1, c1], z0 - .5, z1 - .5, z0, z1, CONC); }
  }
  /* testeros: panel hasta el nivel de salidas y vidrio encima; y los dos cantos del andén */
  for (const [s, sg] of [[SA, -1], [SB, 1]]) { const N = 6, zb = Math.min(zBajo(s), ZP - 1.4);
    for (let k = 0; k < N; k++) { const o0 = lerp(OA, oF(s), k / N), o1 = lerp(OA, oF(s), (k + 1) / N), a = sg > 0 ? [s, o0] : [s, o1], b = sg > 0 ? [s, o1] : [s, o0]; pano(Bv, a, b, ZS, ZS, zR(s, a[1]) - ESP, zR(s, b[1]) - ESP, null, k * 7.3, ZS); }
    const a = sg > 0 ? [s, OA] : [s, oF(s)], b = sg > 0 ? [s, oF(s)] : [s, OA]; pano(Bc, a, b, zb, zb, ZS, ZS, PAN); }
  pano(Bc, [SW, oAnd(SW)], [SW, oF(SW)], zBajo(SW), zBajo(SW), ZS, ZS, CONC); pano(Bc, [SE, oF(SE)], [SE, oAnd(SE)], zBajo(SE), zBajo(SE), ZS, ZS, CONC);
  /* lado aire, a ras de plataforma: franja de ventanas, portones de equipajes y puertas de servicio */
  for (let k = 0; k < 9; k++) { const s0 = SA + 8 + k * 19.6; pano(Bk, [s0 + 13, OA - .07], [s0, OA - .07], ZP + 3.7, ZP + 3.7, ZP + 5.2, ZP + 5.2); pano(Bc, [s0 + 16.6, OA - .08], [s0 + 14.2, OA - .08], ZP + .05, ZP + .05, ZP + 2.5, ZP + 2.5, GRIS); }
  for (const s0 of [SA + 4, SA + 12, SA + 20, SB - 26, SB - 18]) pano(Bc, [s0 + 6, OA - .08], [s0, OA - .08], ZP + .05, ZP + .05, ZP + 3.2, ZP + 3.2, OSC);
  /* planta de llegadas bajo el viaducto: vidriera, entrada del parqueadero y su letrero */
  for (let s = 1220; s < 1326; s += 8) pano(Bk, [s, OM + .07], [s + 7.2, OM + .07], zL(s) + .3, zL(s + 7.2) + .3, zL(s) + 3.5, zL(s + 7.2) + 3.5);
  pano(Bc, [1204.5, oMur(1204.5) + .1], [1213, oMur(1213) + .1], zL(1204.5) + .1, zL(1213) + .1, zL(1204.5) + 3.4, zL(1213) + 3.4, OSC);
  O.buf(M.senal).quad(P3(1211.8, oMur(1211.8) + .14, zL(1209) + 3.9), P3(1205.8, oMur(1205.8) + .14, zL(1209) + 3.9), P3(1205.8, oMur(1205.8) + .14, zL(1209) + 6.9), P3(1211.8, oMur(1211.8) + .14, zL(1209) + 6.9), [0, 0, 1, 0, 1, 1, 0, 1]);
  /* columnas de la cubierta junto al bordillo, vestíbulos de entrada y rótulo */
  for (let s = 1182; s <= 1344; s += 13.5) { const and = s > SW + 1 && s < SE - 1, o = and ? Math.min(oAnd(s) - 1, oR(s) - 1.4) : Math.min(oCal(s) - .9, oR(s) - 1.2), p = so(s, o), z0 = and ? ZS : suelo(p[0], p[1]); cyl(O.parts, p, z0, .3, .26, zR(s, o) - ESP - z0, O.M.blanco, 10); }
  for (const s of [1205.5, 1243.5, 1281.5, 1319.5]) { const o = oF(s) + .2; cajon(Bm, s - 3.8, s + 3.8, o, o + 2.8, ZS, ZS + 3.4, ALU); pano(Bk, [s - 3.3, o + 2.86], [s + 3.3, o + 2.86], ZS + .05, ZS + .05, ZS + 2.9, ZS + 2.9); cajon(Bm, s - 4.6, s + 4.6, o + 2.8, o + 5.2, ZS + 3.2, ZS + 3.4, ALU, { fondo: true }); }
  { const s0 = 1262.5 - 13, s1 = 1262.5 + 13, o = oR(1262.5) - .25, z = zR(1262.5, oR(1262.5)) + .1; cajon(Bc, s0 - .8, s1 + .8, o - .22, o - .06, z - .15, z + 2.05, C(0x20303f), { fondo: true }); Bt.quad(P3(s1, o, z), P3(s0, o, z), P3(s0, o, z + 1.9), P3(s1, o, z + 1.9), [0, .06, 1, .06, 1, .36, 0, .36]); }

  /* ═════ muelles y pasarelas ═════ */
  const OT = 183, zMu = o => lerp(1349.2, ZS, clamp((o - OT) / (OA - OT), 0, 1)), puertas = [];
  for (const [ref, sg] of MUELLES) {
    const h0 = 4.3, zt = o => zMu(o) + h0 - .1 + (OA - o) * .012, W2 = 3.45;
    for (const sd of [-1, 1]) { const a = [sg + sd * W2, sd > 0 ? OT : OA], b = [sg + sd * W2, sd > 0 ? OA : OT];
      pano(Bm, a, b, zMu(a[1]) - .35, zMu(b[1]) - .35, zMu(a[1]) + .95, zMu(b[1]) + .95, PAN); pano(Bv, a, b, zMu(a[1]) + .95, zMu(b[1]) + .95, zt(a[1]) - .3, zt(b[1]) - .3, null, 0, 0); pano(Bm, a, b, zt(a[1]) - .3, zt(b[1]) - .3, zt(a[1]) + .1, zt(b[1]) + .1, ALU); }
    Bl.quad(P3(sg - W2 - .3, OT, zt(OT) + .1), P3(sg + W2 + .3, OT, zt(OT) + .1), P3(sg + W2 + .3, OA, zt(OA) + .1), P3(sg - W2 - .3, OA, zt(OA) + .1), [0, 0, 3, 0, 3, 3, 0, 3], TECHO);
    Bc.quad(P3(sg - W2, OT, zMu(OT) - .35), P3(sg - W2, OA, zMu(OA) - .35), P3(sg + W2, OA, zMu(OA) - .35), P3(sg + W2, OT, zMu(OT) - .35), null, C(0x8e8c85));
    pano(Bm, [sg - W2, OT], [sg + W2, OT], zMu(OT) - .35, zMu(OT) - .35, zt(OT) + .1, zt(OT) + .1, PAN);
    for (const o of [188.5, 200]) for (const sd of [-1, 1]) cyl(O.parts, so(sg + sd * 2.6, o), ZP - .6, .32, .32, zMu(o) - ZP + .3, O.M.hormigon, 10);
    /* rotonda en la punta y túnel hasta la puerta del avión (o recogido, si el puesto está libre) */
    const rc = [sg, OT - 2.6], zr = zMu(OT), av = ATRAQUE[ref] !== undefined, pu = ctx.puestos.find(p => p[0] === String(ref)), nq = pu ? aSO(pu[1], pu[2]) : [sg + 18, 181.5];
    prisma(Bm, poli(rc, 3.4, 12, .26), zr - .35, zr + 3.3, PAN, { ct: TECHO, fondo: C(0x8e8c85) }); prisma(Bk, poli(rc, 3.44, 12, .26), zr + 1, zr + 2.5, null, { tapa: false });
    cyl(O.parts, so(rc[0], rc[1]), ZP - .6, .6, .6, zr - ZP + .3, O.M.hormigon, 12);
    const zg = suelo(...so(nq[0], nq[1])), d = av ? [nq[0] - AVION.puerta[1] - .55, nq[1] - AVION.puerta[0]] : [sg + 11.5, OT - 9.5], zd = av ? zg + AVION.puerta[2] - .25 : ZP + 3.7;
    const L = Math.hypot(d[0] - rc[0], d[1] - rc[1]), u = [(d[0] - rc[0]) / L, (d[1] - rc[1]) / L], at = a => [rc[0] + u[0] * a, rc[1] + u[1] * a], zf = a => lerp(zr, zd, a / L);
    for (const [a0, a1, hw, hh] of [[2.6, L * .56, 1.55, 2.75], [L * .56 - 1.2, L - 2.3, 1.75, 2.95]]) { cajaU(Bm, at((a0 + a1) / 2), u, (a1 - a0) / 2, hw, zf(a0) - .2, zf(a1) - .2, hh + .2, BLA, { fondo: C(0x8e8c85), ct: TECHO }); cajaU(Bk, at((a0 + a1) / 2), u, (a1 - a0) / 2 - .5, hw + .04, zf(a0) + .95, zf(a1) + .95, 1.15, null, { tapa: false }); }
    /* cabina: gira para ponerse de cara al fuselaje (que queda al oriente del puesto) */
    cajaU(Bm, at(L - 1.2), av ? [0, -1] : u, 1.7, 1.6, zd - .2, zd - .2, 3.2, BLA, { fondo: C(0x8e8c85), ct: TECHO }); cajaU(Bc, [at(L - 1.2)[0] + (av ? 1.66 : u[0] * 1.8), at(L - 1.2)[1] + (av ? 0 : u[1] * 1.8)], av ? [1, 0] : u, .12, 1.45, zd - .1, zd - .1, 2.9, OSC);
    /* carro de arrastre: dos patas y su bogie */
    { const c = at(L * .68), n = [-u[1], u[0]], zs = suelo(...so(c[0], c[1])); for (const sd of [-1, 1]) cajaU(Bm, [c[0] + n[0] * sd * 1.5, c[1] + n[1] * sd * 1.5], u, .16, .16, zs + .5, zs + .5, zf(L * .68) - zs - .6, GRIS); cajaU(Bc, c, n, 2.3, .45, zs + .12, zs + .12, .75, C(0xd0a51a)); for (const sd of [-1, 1]) cajaU(Bc, [c[0] + n[0] * sd * 1.7, c[1] + n[1] * sd * 1.7], u, .5, .22, zs, zs, .95, OSC); }
    puertas.push({ ref, s: sg, av });
  }

  /* ═════ viaducto de salidas y calle baja ═════ */
  { const Bq = O.buf(M.viaT, false), Bp = O.buf(M.panel), Bh = O.buf(M.hiedra), S = muestreo(CV.map(mapa), 4), tot = S[S.length - 1][2]; let pa = null, sig = 6;
    for (const p of S) { const q = aSO(p[0], p[1]), hw = hwV(q[0]), n = [-p[4], p[3]], zs = suelo(p[0], p[1]), z = lerp(zs + .14, zV(q[0]), smooth(0, 16, p[2]) * smooth(0, 24, tot - p[2])), ancho = hw > 6;
      const e = { p, q, z, zs, lf: [p[0] + n[0] * hw, p[1] + n[1] * hw], rt: [p[0] - n[0] * hw, p[1] - n[1] * hw], muro: q[0] < 1192 || q[0] > 1340, v: p[2] / 12, u0: ancho ? .5 : 0, u1: ancho ? 1 : .5 };
      if (pa) { const A = pa, B = e, uA = B.u0, uB = B.u1;
        Bq.quad([A.rt[0], A.rt[1], A.z], [B.rt[0], B.rt[1], B.z], [B.lf[0], B.lf[1], B.z], [A.lf[0], A.lf[1], A.z], [uA, A.v, uA, B.v, uB, B.v, uB, A.v]);
        const andenS = B.q[0] > 1216 && B.q[0] < 1334;   /* aquí el tablero toca el andén de la terminal */
        for (const [a, b, sur] of [[A.rt, B.rt, true], [B.lf, A.lf, false]]) { const za = sur ? A.z : B.z, zb = sur ? B.z : A.z, ga = suelo(a[0], a[1]) - .8, gb = suelo(b[0], b[1]) - .8, d0 = sur ? A.p[2] : B.p[2];
          if (B.muro) { (sur && B.q[0] < 1200 ? Bh : Bp).quad([a[0], a[1], Math.min(ga, za - .3)], [b[0], b[1], Math.min(gb, zb - .3)], [b[0], b[1], zb + .35], [a[0], a[1], za + .35], [d0 / 3, ga / 3, (d0 + 4) / 3, gb / 3, (d0 + 4) / 3, (zb + .35) / 3, d0 / 3, (za + .35) / 3]); }
          else Bc.quad([a[0], a[1], za - 1.25], [b[0], b[1], zb - 1.25], [b[0], b[1], zb + .35], [a[0], a[1], za + .35], null, CONC);
          if (!(sur && andenS)) { Bc.quad([a[0], a[1], za + .35], [b[0], b[1], zb + .35], [b[0], b[1], zb], [a[0], a[1], za], null, CONC); baranda(a, b, za + .35, zb + .35, d0); } }
        if (!B.muro) Bc.quad([A.lf[0], A.lf[1], A.z - 1.25], [B.lf[0], B.lf[1], B.z - 1.25], [B.rt[0], B.rt[1], B.z - 1.25], [A.rt[0], A.rt[1], A.z - 1.25], null, C(0x77756f));
        /* pórticos cada 16 m donde el tablero vuela */
        if (!B.muro && B.p[2] >= sig) { sig = B.p[2] + 16; for (const c of [B.lf, B.rt]) { const x = lerp(c[0], B.p[0], .04), y = lerp(c[1], B.p[1], .04), z0 = suelo(x, y) - .5; cyl(O.parts, [x, y], z0, .55, .55, B.z - 1.25 - z0, O.M.hormigon, 12); } box(O.parts, [B.p[0], B.p[1]], B.z - 2.25, 1.1, hw * 2 - .6, 1, [B.p[3], B.p[4]], O.M.hormigon); }
        else if (B.muro && B.p[2] >= sig) sig = B.p[2] + 6; }
      pa = e; }
    /* la calle baja, de la rampa a su salida al oriente, y su andén junto a la planta de llegadas */
    const SL = muestreo(CL.map(mapa), 5); let pb = null;
    for (const p of SL) { const hw = hwL(aSO(p[0], p[1])[0]), n = [-p[4], p[3]], lf = [p[0] + n[0] * hw, p[1] + n[1] * hw], rt = [p[0] - n[0] * hw, p[1] - n[1] * hw], z = Math.max(suelo(p[0], p[1]), suelo(lf[0], lf[1]), suelo(rt[0], rt[1])) + .15, e = { lf, rt, z, v: p[2] / 12 };
      if (pb) Bq.quad([pb.rt[0], pb.rt[1], pb.z], [rt[0], rt[1], z], [lf[0], lf[1], z], [pb.lf[0], pb.lf[1], pb.z], [0, pb.v, 0, e.v, .5, e.v, .5, pb.v]); pb = e; }
    for (let k = 0; k < 34; k++) { const s0 = lerp(SW, SE, k / 34), s1 = lerp(SW, SE, (k + 1) / 34), c0 = oCal(s0) - .15, c1 = oCal(s1) - .15, z0 = suelo(...so(s0, c0)) + .24, z1 = suelo(...so(s1, c1)) + .24; Bc.quad(P3(s0, oMur(s0), z0), P3(s0, c0, z0), P3(s1, c1, z1), P3(s1, oMur(s1), z1), null, PISO); pano(Bc, [s0, c0], [s1, c1], z0 - .5, z1 - .5, z0, z1, CONC); }
    /* baranda del andén de salidas donde no lo toca el tablero */
    for (const s of [SW, SE]) baranda(so(s, oF(s)), so(s, oAnd(s)), ZS, ZS, 0); for (const [s0, s1] of [[SW, 1201.5], [1201.5, 1208.75], [1208.75, 1216]]) baranda(so(s0, oAnd(s0)), so(s1, oAnd(s1)), ZS, ZS, s0);
    /* taxis y carros en el bordillo de salidas y en la calle baja */
    const taxi = (s, o, z, k, sg) => auto(O, M, so(s, o), dSO(sg || 1, 0), k, z);
    [1228, 1234.6, 1241, 1259, 1266, 1287, 1294.5].forEach((s, k) => taxi(s, 268.2, zV(s) + .03, k < 3 || k === 5 ? 7 : k));
    taxi(1250, 277.5, zV(1250) + .03, 2); taxi(1305, 274.2, zV(1305) + .03, 0);
    [1222, 1229, 1236.5, 1262, 1290].forEach((s, k) => taxi(s, 268.9, suelo(...so(s, 268.9)) + .17, k < 3 ? 7 : k + 1));
  }

  /* ═════ torre de control ═════ */
  { const c = TORRE, zg = suelo(...so(c[0], c[1])), zc = 1364.2, B2 = O.buf(M.pintura);
    cajon(Bc, c[0] - 2.7, c[0] + 2.7, c[1] - 2.7, c[1] + 2.7, zg - .5, zc, BLA); for (const sd of [-1, 1]) pano(Bk, [c[0] + sd * .6, c[1] - 2.76], [c[0] - sd * .6, c[1] - 2.76], zg + 3, zg + 3, zc - 1.5, zc - 1.5);
    for (let z = zg + 5.5; z < zc - 2; z += 5.2) cajon(Bc, c[0] - 2.78, c[0] + 2.78, c[1] - 2.78, c[1] + 2.78, z, z + .22, C(0xcfcfca), { fondo: true });
    /* ménsula octogonal, balcón con baranda, cabina de vidrio inclinado y cubierta con antenas */
    const o8 = (r, z) => poli(c, r, 8, Math.PI / 8).map(p => [p[0], p[1], z]), anillo = (B, A, Bq, col) => { for (let k = 0; k < 8; k++) { const a = A[k], b = A[(k + 1) % 8], d = Bq[(k + 1) % 8], e = Bq[k]; B.quad(P3(...a), P3(...b), P3(...d), P3(...e), null, col); } };
    anillo(Bc, o8(3.3, zc), o8(5.4, zc + 1.6), BLA); prisma(Bc, poli(c, 5.4, 8, Math.PI / 8), zc + 1.6, zc + 1.9, C(0xc9c9c4)); prisma(Bc, poli(c, 5.3, 8, Math.PI / 8), zc + 1.9, zc + 2.95, BLA, { tapa: false });
    prisma(Bc, poli(c, 4.1, 8, Math.PI / 8), zc + 1.9, zc + 2.8, BLA); anillo(Bk, o8(4.1, zc + 2.8), o8(4.75, zc + 5.6), null); prisma(Bc, poli(c, 5.5, 8, Math.PI / 8), zc + 5.6, zc + 6.1, BLA, { fondo: C(0xbfc0c0) });
    prisma(Bc, poli(c, 2.2, 8, 0), zc + 6.1, zc + 6.7, C(0xbfbfba)); const pm = so(c[0], c[1]);
    cyl(O.parts, pm, zc + 6.7, .09, .05, 5.2, O.M.poste, 6, false); cyl(O.parts, [pm[0] + 1.3, pm[1] + .6], zc + 6.7, .05, .04, 3.1, O.M.poste, 5, false); cyl(O.parts, [pm[0] - 1.1, pm[1] - .9], zc + 6.7, .3, .3, .5, O.M.blanco, 10, false);
    ctx.LZ.pon(pm[0], pm[1], zc + 12, [1, .1, .08]); ctx.LZ.pon(pm[0] + .6, pm[1], zc + 7.4, [.3, 1, .4]); B2.quad(P3(c[0] - .5, c[1] - 2.8, zc - 1.2), P3(c[0] + .5, c[1] - 2.8, zc - 1.2), P3(c[0] + .5, c[1] - 2.8, zc - .4), P3(c[0] - .5, c[1] - 2.8, zc - .4), null, AZUL);
  }

  /* ═════ hangares, bodegas y demás edificios del mapa ═════ */
  const nave = (P, zg, h, cm, ct, op) => { const cj = cajaP(P), L2 = cj.L / 2, W2 = cj.W / 2, rise = W2 * .2, q = (u, v, z) => { const p = cj.pt(u, v); return [p[0], p[1], z]; }, zt = zg + h, k = 2.2;
    for (const sv of [-1, 1]) { const a = sv > 0 ? L2 : -L2; Bl.quad(q(-a, sv * W2, zg - .4), q(a, sv * W2, zg - .4), q(a, sv * W2, zt), q(-a, sv * W2, zt), [0, 0, cj.L / k, 0, cj.L / k, h / k, 0, h / k], cm);
      Bl.quad(q(-a, sv * (W2 + .4), zt - .1), q(a, sv * (W2 + .4), zt - .1), q(a, 0, zt + rise), q(-a, 0, zt + rise), [0, 0, cj.L / k, 0, cj.L / k, W2 / k, 0, W2 / k], ct); }
    for (const su of [-1, 1]) { const b = su > 0 ? -W2 : W2; Bl.quad(q(su * L2, b, zg - .4), q(su * L2, -b, zg - .4), q(su * L2, -b, zt), q(su * L2, b, zt), [0, 0, cj.W / k, 0, cj.W / k, h / k, 0, h / k], cm); Bl.tri(q(su * L2, b, zt), q(su * L2, -b, zt), q(su * L2, 0, zt + rise), [0, 0, cj.W / k, 0, cj.W / k / 2, rise / k], cm); }
    /* portón corredizo en la cara que mira a la plataforma (hacia la pista, salvo que se diga otra) */
    const mira = (op && op.mira) || dSO(0, -1), caras = [[cj.ux, cj.uy, L2, W2], [-cj.ux, -cj.uy, L2, W2], [-cj.uy, cj.ux, W2, L2], [cj.uy, -cj.ux, W2, L2]]; let best = caras[0], bd = -9; for (const f of caras) { const d = f[0] * mira[0] + f[1] * mira[1]; if (d > bd) { bd = d; best = f; } }
    const c = [cj.cx + best[0] * (best[2] + .07), cj.cy + best[1] * (best[2] + .07)], t = [-best[1], best[0]], w = best[3] * ((op && op.puerta) || .78), hp = Math.min(h - .6, (op && op.hp) || h * .82), np = Math.max(2, Math.round(w / 3));
    for (let i = 0; i < np; i++) { const a = -w + i * 2 * w / np + .06, b = -w + (i + 1) * 2 * w / np - .06, col = i % 2 ? C(0x8d949a) : C(0x7b8288); Bc.quad([c[0] + t[0] * a, c[1] + t[1] * a, zg + .05], [c[0] + t[0] * b, c[1] + t[1] * b, zg + .05], [c[0] + t[0] * b, c[1] + t[1] * b, zg + hp], [c[0] + t[0] * a, c[1] + t[1] * a, zg + hp], null, col); }
    return { cj, zt, rise }; };
  const EDIF = { 512167301: ['nave', 11.5, C(0xdfe1e2), AZUL], 800826820: ['plana', 2, 'nav'], 800826821: ['nave', 8.5, C(0xcfd2d2), C(0xb8bcc0)], 800826826: ['nave', 7.5, C(0xd8d5c8), C(0x8f979d)], 800826833: ['nave', 6.5, C(0xc9ced2), C(0xaab0b5)],
    800826832: ['nave', 7, C(0xe2e2dc), C(0x9aa3aa)], 800826834: ['nave', 8, C(0xd9dcde), C(0x6d8fb3)], 800826835: ['nave', 8, C(0xe4e0d2), C(0xb3b8bc)], 512344410: ['bomberos'], 800826822: ['casa', 1, 'roja'], 800826823: ['casa', 1, 'roja'], 800826825: ['casa', 1, 'teja'],
    512622522: ['torre', 2], 512622523: ['torre', 2], 512622524: ['torre', 3] };
  for (const e of D.edif) { const P = pares(e.P), t = EDIF[e.id] || ['casa', 1, 'losa'], c = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]), zg = suelo(c[0], c[1]);
    try {
      if (t[0] === 'nave') nave(P, zg, t[1], t[2], t[3]);
      else if (t[0] === 'plana') O.edificio(P, null, { n: t[1], e: t[2], r: 'sol', z0: zg }, e.id % 97);
      else if (t[0] === 'torre') O.edificio(P, null, { n: t[1], e: 'cre', r: 'losa', z0: zg, col: C(0xe9dcb8) }, e.id % 97);
      else if (t[0] === 'bomberos') { const r = O.edificio(P, null, { n: 2, e: 'blq', r: 'losa', z0: zg, col: C(0xe8e4da) }, 5), cj = r.cj, mira = dSO(0, -1), lado = Math.abs(cj.ux * mira[0] + cj.uy * mira[1]) > .7 ? [[cj.ux, cj.uy], cj.L / 2, cj.W / 2] : [[-cj.uy, cj.ux], cj.W / 2, cj.L / 2], sg = lado[0][0] * mira[0] + lado[0][1] * mira[1] > 0 ? 1 : -1, nrm = [lado[0][0] * sg, lado[0][1] * sg], tg = [-nrm[1], nrm[0]], cc = [cj.cx + nrm[0] * (lado[1] + .08), cj.cy + nrm[1] * (lado[1] + .08)];
        for (let i = -2; i <= 2; i++) { const a = i * 5 - 2, b = i * 5 + 2; if (Math.abs(b) > lado[2] - .5) continue; Bc.quad([cc[0] + tg[0] * a, cc[1] + tg[1] * a, zg + .05], [cc[0] + tg[0] * b, cc[1] + tg[1] * b, zg + .05], [cc[0] + tg[0] * b, cc[1] + tg[1] * b, zg + 4.4], [cc[0] + tg[0] * a, cc[1] + tg[1] * a, zg + 4.4], null, ROJO); } }
      else O.edificio(P, null, { n: t[1], e: 'cas', r: t[2] === 'losa' ? 'losa' : 'dos', m: t[2] === 'losa' ? undefined : t[2], z0: zg }, e.id % 97);
    } catch (_) { /* una planta rara no detiene el resto */ } }
  /* planta de combustible: tres tanques, su dique y la caseta */
  { const zg = suelo(...so(645, 112)); for (const s of [632, 645, 658]) { const p = so(s, 113); cyl(O.parts, p, zg - .3, 4.2, 4.2, 7.6, O.M.blanco, 20); cyl(O.parts, p, zg + 7.3, 4.2, .4, .9, O.M.blanco, 20); }
    for (const [a, b] of [[[622, 105], [668, 105]], [[668, 105], [668, 121]], [[668, 121], [622, 121]], [[622, 121], [622, 105]]]) Bc.quad(P3(a[0], a[1], zg - .5), P3(b[0], b[1], zg - .5), P3(b[0], b[1], zg + .9), P3(a[0], a[1], zg + .9), null, CONC);
    cajon(Bc, 676, 690, 104, 112, zg - .3, zg + 3.2, PAN, { ct: C(0x9aa3aa) }); for (const s of [680, 686]) cyl(O.parts, so(s, 117), zg, 1.2, 1.2, 2.4, O.M.blanco, 12); }

  /* ═════ letras de la glorieta ═════ */
  { const c = GLORIETA, zg = suelo(c[0], c[1]), n = [-.86, .5], t = [-n[1], n[0]], q = (a, b, z) => [c[0] + t[0] * a + n[0] * b, c[1] + t[1] * a + n[1] * b, z];
    Bc.quad(q(-9.5, -.5, zg - .3), q(9.5, -.5, zg - .3), q(9.5, -.5, zg + .5), q(-9.5, -.5, zg + .5), null, CONC); Bc.quad(q(9.5, .5, zg - .3), q(-9.5, .5, zg - .3), q(-9.5, .5, zg + .5), q(9.5, .5, zg + .5), null, CONC); Bc.quad(q(-9.5, -.5, zg + .5), q(9.5, -.5, zg + .5), q(9.5, .5, zg + .5), q(-9.5, .5, zg + .5), null, CONC);
    for (const b of [0, .22]) Bt.quad(q(-9, b, zg + .5), q(9, b, zg + .5), q(9, b, zg + 3.1), q(-9, b, zg + 3.1), [0, .44, 1, .44, 1, 1, 0, 1]); }

  /* ═════ parqueaderos: asfalto ancho bajo cada calle y carros a los dos lados ═════ */
  { const Ba = O.bs(O.S.asf), Br = O.buf(M.col, false); let nc = 0;
    for (const id of PARQ) { const S = muestreo(via(id), 2.6); let pa = null;
      for (let k = 0; k < S.length; k++) { const p = S[k], n = [-p[4], p[3]], hw = 8.2, lf = [p[0] + n[0] * hw, p[1] + n[1] * hw], rt = [p[0] - n[0] * hw, p[1] - n[1] * hw], z = Math.max(suelo(p[0], p[1]), suelo(lf[0], lf[1]), suelo(rt[0], rt[1])) + .07, e = { lf, rt, z, v: p[2] / 6 };
        if (pa) Ba.quad([pa.rt[0], pa.rt[1], pa.z], [rt[0], rt[1], z], [lf[0], lf[1], z], [pa.lf[0], pa.lf[1], pa.z], [0, pa.v, 0, e.v, 2.7, e.v, 2.7, pa.v]); pa = e;
        const recta = k > 1 && k < S.length - 2 && S[k - 2][3] * S[k + 2][3] + S[k - 2][4] * S[k + 2][4] > .985; if (!recta) continue;
        for (const sd of [-1, 1]) { const c = [p[0] + n[0] * sd * 5.6, p[1] + n[1] * sd * 5.6]; Br.quad([c[0] - n[0] * 2.4 - p[3] * 1.33, c[1] - n[1] * 2.4 - p[4] * 1.33, z + .03], [c[0] + n[0] * 2.4 - p[3] * 1.33, c[1] + n[1] * 2.4 - p[4] * 1.33, z + .03], [c[0] + n[0] * 2.4 - p[3] * 1.23, c[1] + n[1] * 2.4 - p[4] * 1.23, z + .03], [c[0] - n[0] * 2.4 - p[3] * 1.23, c[1] - n[1] * 2.4 - p[4] * 1.23, z + .03], null, BLA);
          if (R() < .56) { auto(O, M, c, [n[0] * sd, n[1] * sd], (R() * 7) | 0, z + .02); nc++; } } } }
    ctx.carros = nc; }

  /* ═════ torres de alumbrado de la plataforma, con su charco de luz ═════ */
  { const LF = new Luces(11), pp = [], pu = [], pi = [], MAST = [[1177, 201.5], [1217, 201.5], [1256.6, 201.5], [1296.6, 201.5], [1337, 201.5], [1395, 203], [1455, 203], [1515, 203], [1128, 190], [1062, 150], [975, 150]];
    for (const m of MAST) { const p = so(m[0], m[1]), zg = suelo(p[0], p[1]), h = 22, d = dSO(0, -1);
      cyl(O.parts, p, zg - .3, .28, .16, h + .3, O.M.poste, 8); box(O.parts, [p[0] + d[0] * .5, p[1] + d[1] * .5], zg + h - .5, 3.4, .5, 1, dSO(1, 0), O.M.poste, false); for (const a of [-1.2, -.4, .4, 1.2]) { const q = so(m[0] + a, m[1] - .85); box(O.parts, q, zg + h - .45, .6, .12, .7, dSO(1, 0), O.M.luz, false); }
      LF.pon(p[0] + d[0], p[1] + d[1], zg + h, [1, .95, .82]);
      /* charco: una malla de 6 × 6 pegada a la losa, delante de la torre */
      const c0 = so(m[0], m[1] - 30), o0 = pp.length / 3, N = 6, T = 80; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = c0[0] + dSO(1, 0)[0] * (i / N - .5) * T + d[0] * (j / N - .5) * T, y = c0[1] + dSO(1, 0)[1] * (i / N - .5) * T + d[1] * (j / N - .5) * T; pp.push(x, suelo(x, y) + .3, -y); pu.push(i / N, j / N); }
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = o0 + j * (N + 1) + i; pi.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); } }
    /* faroles del viaducto, de la calle de acceso y de los parqueaderos: poste, brazo, lámpara, halo y charco */
    const LV = new Luces(4.4, 3), oV = tabla(CV), u1 = dSO(1, 0), d1 = dSO(0, -1);
    const charco = (c, T, zf) => { const o0 = pp.length / 3; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const x = c[0] + u1[0] * (i - .5) * T + d1[0] * (j - .5) * T, y = c[1] + u1[1] * (i - .5) * T + d1[1] * (j - .5) * T; pp.push(x, zf(x, y), -y); pu.push(i, j); } pi.push(o0, o0 + 2, o0 + 1, o0 + 1, o0 + 2, o0 + 3); };
    const farol = (p, z, h, br) => { const l = Math.hypot(br[0], br[1]), q = [p[0] + br[0], p[1] + br[1]]; cyl(O.parts, p, z, .1, .07, h, O.M.poste, 6, false); box(O.parts, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], z + h - .12, l + .4, .14, .12, [br[0] / l, br[1] / l], O.M.poste, false); box(O.parts, q, z + h - .27, .75, .32, .15, [br[0] / l, br[1] / l], O.M.luz, false); LV.pon(q[0], q[1], z + h - .32, [1, .86, .58]); };
    for (let s = 1150; s <= 1358; s += 26) { const o = oV(s) + hwV(s) - .3, z = zV(s); farol(so(s, o), z, 9, [d1[0] * 2.2, d1[1] * 2.2]); charco(so(s, oV(s)), 26, () => z + .16); }
    for (const s of [1140, 1166, 1192, 1348, 1374]) { const o = oCal(s) - .6, p = so(s, o), z = suelo(p[0], p[1]); farol(p, z, 8, [-d1[0] * 2, -d1[1] * 2]); charco(so(s, o + 3.5), 24, (x, y) => suelo(x, y) + .34); }
    for (const id of PARQ) { const S = muestreo(via(id), 30); S.forEach((q, k) => { if (k % 2 === 0 && k > 0) return; const p = [q[0] - q[4] * 9.6, q[1] + q[3] * 9.6], z = suelo(p[0], p[1]); farol(p, z, 9, [q[4] * 1.8, -q[3] * 1.8]); charco([q[0], q[1]], 30, (x, y) => suelo(x, y) + .36); }); }
    { const lv = LV.mesh('faroles-acceso', 4200); if (lv) O.extra.push(lv); }
    if (PROPS.mPool) { const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(pu, 2)); ge.setIndex(pi); ge.computeBoundingSphere(); const m = new THREE.Mesh(ge, PROPS.mPool); m.renderOrder = 9; m.matrixAutoUpdate = false; m.name = 'charcos-plataforma'; m.userData.lejos = 5000; O.extra.push(m); }
    const lm = LF.mesh('focos-plataforma', 9000); if (lm) O.extra.push(lm); }

  const grp = O.fin(); grp.traverse(o => { if ((o.isMesh || o.isPoints) && o.userData.lejos === undefined) o.userData.lejos = 5200; }); g.add(grp);
  return { tri: O.tri, puertas, O, M };
}
