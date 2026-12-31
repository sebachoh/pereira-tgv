/* El frente del Hotel Movich a la avenida Circunvalar, según Street View desde la propia vía de entrada (septiembre de 2017) y desde la
   avenida y la calle 16 (abril de 2024, agosto de 2025, febrero de 2026):
   · el zócalo gris volado sobre la entrada, con la terraza del toldo verde encima;
   · la marquesina: fascia de tablilla gris verdosa, cielo beige con ojos de buey, claraboya larga con sus cerchas y cuatro columnas de acero;
   · la escalinata de ocho peldaños, la puerta corrediza, el afiche y la celosía; al occidente, el bar tras el vidrio con su baranda;
   · la vía de ladrillo con «TAXI» pintado, la acera, los sardineles, las jardineras de duranta y liriope, el aviso negro MOVICH, el muro
     «TIPSY Bird» con sus enredaderas y el jardín de la esquina, con su muro de contención curvo.
   Las posiciones de columnas, escalones, muro y aviso salen de triangular tres de esas vistas (± 0,5 m). El vestíbulo por dentro es inventado. */
import * as THREE from 'three';
import { W } from '../world.js';
import { tex } from './landmarks.js';
import { cyl, beam, drape } from './victoria.js';
import { rnd, suelo, dentro } from './bloques.js';
import { CURSIVA, PALO, auto } from './coomnes.js';
import { TRK } from './trackgfx.js';
import { FU, FV, XY, xy, uvm, g2, ZL, ZV, ZS, ZF, ZA, ZW, VB, UE, UT, C, rep, P3, pano, plano, caj, pon, paralela } from './movichbase.js';

/* ───────── trazado (u, v) ───────── */
/* el eje de la vía de ladrillo: entra por el occidente, pasa bajo la marquesina y vuelve a la avenida por el oriente */
export const VIA = [[4.6, 21.6], [6.2, 18.8], [8, 16.2], [9.4, 14.2], [11, 12.3], [13, 10.7], [15.4, 9.4], [17.6, 8.6], [20, 8.1], [24, 7.8], [30, 7.8], [36, 7.9], [41, 8.2], [45, 9], [48.5, 10.6], [51, 12.9]], HV = 2.6;
const BORDE = paralela(VIA, -HV - 1.3);                                   /* el borde de los jardines, tras la acera del costado sur */
const M0 = [24.3, 29.3];                                                   /* la escalinata, de costado a costado */
const hasta = (P, u) => { const Q = []; for (let k = 0; k < P.length; k++) { if (P[k][0] < u) Q.push(P[k]); else { const a = P[k - 1], b = P[k], t = (u - a[0]) / (b[0] - a[0]); Q.push([u, a[1] + (b[1] - a[1]) * t]); break; } } return Q; };
const desde = (P, u) => hasta(P.map(p => [-p[0], p[1]]).reverse(), -u).map(p => [-p[0], p[1]]).reverse();
const LINO = hasta(BORDE, 23.95), LINE = hasta(desde(BORDE, 29.65), 47.6);
const NARIZ = [[-8.6, -11.5], [-8.6, 13.6], [-8.1, 16.4], [-6.9, 18.6], [-5, 19.7], [-2, 19.9]];
export const JARDIN = [[-2.6, -11.5], ...NARIZ, ...LINO, [23.95, 2.05], [8, 2.05], [2.5, .05], [0, 0], [0, -3.9], [-2.6, -3.9]].filter((p, k, A) => !k || Math.hypot(p[0] - A[k - 1][0], p[1] - A[k - 1][1]) > .05);
export const SETO = [...LINE, [47.6, 3.1], [40.6, 3.1], [40.6, .85], [29.65, .85]];
export const ISLA_O = [[10.8, 17.1], [12.6, 14.6], [14.4, 13.2], [16.5, 12], [20.4, 10.9], [22.8, 10.6], [22.8, 14], [18, 14.9]], ISLA_E = [[30.2, 10.6], [36, 10.7], [40, 10.9], [43.2, 11.4], [38, 12.3], [30.2, 13.4]];
const PASO = [[22.8, 10.3], [30.2, 10.3], [30.2, 13.7], [22.8, 14.6]];     /* del andén a la marquesina */
const PATIO = [[47.6, 0], [60.5, 0], [60.5, 11.2], [53.4, 11.4], [51.4, 9.3], [49.8, 8], [47.6, 6.7]];
/* los andenes entre los jardines y las aceras de la ciudad, para que no quede un filo de grama */
const ANDEN = [[10, 18.2], [10.8, 17.1], [18, 14.9], [22.8, 14], [30.2, 13.4], [38, 12.3], [43.2, 11.4], [46.4, 11.1], [45, 12.2], [36, 14.6], [28, 15.9], [20, 17.2], [12.4, 18.6]], ANDEN16 = [[-8.6, -11.5], [-8.6, 13.6], [-8.1, 16.4], [-6.9, 18.6], [-5, 19.7], [1.4, 19.8], [1.4, 21.2], [-5.4, 21.7], [-7.2, 22.1], [-9.9, 22.2], [-10.2, 16.4], [-10.2, -11.5]];
const antihorario = P => { let s = 0; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s > 0 ? P : P.slice().reverse(); };
const JAR = antihorario(JARDIN), SET = antihorario(SETO);

/* ───────── el relieve ─────────
   a nivel bajo la marquesina; al occidente baja con la misma pendiente que en la calle (15 %), no de golpe, y al oriente sube menos que la malla */
const s01 = (x, a, b) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, PERFIL = [[4, 1404.6], [7, 1404.95], [11, 1405.55], [15, 1406.25], [19, 1406.9], [22, ZL], [34, ZL], [38, 1407.45], [44, 1408.25], [50, 1408.95], [60, 1409.1]];
const perfil = u => { for (let k = 1; k < PERFIL.length; k++) if (u <= PERFIL[k][0]) { const a = PERFIL[k - 1], b = PERFIL[k]; return a[1] + (b[1] - a[1]) * Math.max(0, u - a[0]) / (b[0] - a[0]); } return PERFIL[PERFIL.length - 1][1]; };
export function padEntrada() {
  const Q = XY([[1, -4], [62, -4], [62, 17], [1, 17]]), X = Q.map(p => p[0]), Y = Q.map(p => p[1]);
  const f = (x, y, z) => { const [u, v] = uvm(x, y); if (u < 1 || u > 62 || v < -4 || v > 17) return z; const m = s01(u, 36, 46), n = s01(u, 45, 52), v0 = 11.3 - 5.1 * m - 1.8 * n, v1 = 15.8 - 3.2 * m - 2.3 * n, w = s01(u, 1, 7) * (1 - s01(u, 54, 62)) * s01(v, -4, -1) * (1 - s01(v, v0, v1)); return z + (perfil(u) - z) * w; };
  const pad = { x0: Math.min(...X), y0: Math.min(...Y), x1: Math.max(...X), y1: Math.max(...Y), top: f, cut: f, calles: true }; (W.pads = W.pads || []).push(pad); return pad;
}

/* ───────── las matas: [u, v, alto, silueta, especie] ───────── */
export const MATAS = [[17.6, 13.2, 10.5, 0, 'acacia'], [20.2, 12.2, 2.7, 2, 'manila'], [21.7, 11.7, 2.4, 2, 'manila'], [21.4, 13.3, 2.9, 2, 'manila'],                                        /* la isla del aviso */
  [31.6, 11.7, 3.6, 2, 'areca'], [33.4, 11.8, 4.2, 2, 'areca'], [35.2, 11.6, 3.4, 5, 'platano'], [37, 11.5, 3.8, 2, 'areca'], [39.2, 11.5, 2.6, 5, 'platano'],                                      /* la isla del oriente */
  [16.6, 3.7, 8.4, 2, 'real'], [9.2, 5.4, 4.6, 0, 'gualanday'], [3.4, 8.8, 5.6, 2, 'abanico'], [.2, 11.6, 5, 2, 'abanico'], [6.2, 8.6, 2.1, 4, 'matorral'], [4.6, 11.8, 2.3, 4, 'matorral'], [2.6, 14, 1.9, 4, 'matorral'],
  [-3.4, 8.4, 2.4, 4, 'matorral'], [-4.6, 2.4, 2.2, 4, 'matorral'], [-3.8, -1.6, 2, 4, 'matorral'], [-5, -7.2, 2.3, 4, 'matorral'], [-6.6, -9.8, 1.5, 4, 'arbusto'], [-5.8, 14.8, 1.3, 4, 'arbusto'], [5.4, 3.4, 2, 4, 'matorral'], [11.8, 3.6, 1.4, 4, 'arbusto'],
  [-1.2, 4.6, 1.4, 4, 'arbusto'], [-1.8, 16.6, 1, 4, 'mata'], [13.6, 4.1, .8, 4, 'mata']];
/* los árboles de las aceras, cada uno en su anillo de ladrillo */
export const ACERA = [[-3.6, 20.75, 6.4, 'casco'], [19.4, 16.4, 6.2, 'casco'], [34.6, 14.1, 5.8, 'casco'], [41.6, 12.9, 6.4, 'casco'], [-10.2, 2.6, 8.6, 'acacia'], [-10.2, -14.4, 7, 'acacia']];

/* cota del jardín: el sardinel sube hacia la esquina, y al pie del bar la tierra trepa hasta la baranda */
const alza = u => .3 + .5 * s01(-u, -9, 5);
const cotaJ = (x, y) => { const [u, v] = uvm(x, y); return suelo(x, y) + alza(u) - .06 + (u > 6 ? .82 * s01(u, 8, 15) * (1 - s01(v, 2.4, 4.9)) : 0); };

/* ───────── materiales ───────── */
export function materialesE(M) {
  const R = rnd(7331), DS = THREE.DoubleSide, std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: 0, side: DS }, o)), pieza = o => std(Object.assign({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }, o));
  /* adoquín de arcilla a media traba (una vuelta son 2 m) */
  M.lad = pieza({ map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#4d372e'; c.fillRect(0, 0, w, h); const cs = ['#8f5a48', '#85513f', '#99644f', '#7a4a3b', '#8d5644', '#9f6d58', '#7f5243']; for (let j = 0; j < 20; j++) for (let i = -1; i < 10; i++) { c.fillStyle = cs[(R() * cs.length) | 0]; c.fillRect((i + (j & 1) * .5) * 51.2 + 1, j * 25.6 + 1, 49, 23.4); } for (let k = 0; k < 900; k++) { c.fillStyle = R() < .5 ? 'rgba(30,20,18,.10)' : 'rgba(255,225,205,.08)'; c.fillRect(R() * w, R() * h, 3 + R() * 26, 2 + R() * 12); } })), roughness: .92 });
  /* mármol crema de la escalinata y del vestíbulo: losas de 1 m con sus vetas (una vuelta son 2 m) */
  M.marm = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#dcd5c8'; c.fillRect(0, 0, w, h); c.lineWidth = 1; for (let k = 0; k < 60; k++) { c.strokeStyle = R() < .5 ? 'rgba(150,132,112,.22)' : 'rgba(255,255,255,.35)'; const x = R() * w, y = R() * h; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + 20 + R() * 40, y + R() * 12, x + 40 + R() * 40, y - R() * 14, x + 90, y + R() * 16); c.stroke(); } c.fillStyle = 'rgba(110,98,84,.4)'; c.fillRect(0, 0, w, 1.5); c.fillRect(0, 128, w, 1.5); c.fillRect(0, 0, 1.5, h); c.fillRect(128, 0, 1.5, h); })), roughness: .38, vertexColors: true });
  /* tablilla de la fascia: cinco juntas por vuelta de 90 cm */
  M.tabl = std({ map: rep(tex(64, 160, (c, w, h) => { for (let j = 0; j < 5; j++) { const g = c.createLinearGradient(0, j * 32, 0, j * 32 + 32); g.addColorStop(0, '#8e9084'); g.addColorStop(.85, '#767970'); g.addColorStop(1, '#434640'); c.fillStyle = g; c.fillRect(0, j * 32, w, 32); } })), roughness: .7 });
  M.acol = std({ color: 0x77766e, roughness: .5, metalness: .35 }); M.inox = std({ color: 0xc3c6c8, roughness: .3, metalness: .75 }); M.naranja = std({ color: 0xe2521d, roughness: .6 });
  /* duranta recortada, amarilla verdosa, y el cubresuelo de la esquina (una vuelta, 1,5 m y 3 m) */
  const hojas = (base, cs, n, a) => rep(tex(256, 256, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let k = 0; k < n; k++) { const f = k / n, x = R() * w, y = R() * h; c.fillStyle = cs[Math.min(cs.length - 1, (f * cs.length * .6 + R() * cs.length * .5) | 0)]; c.beginPath(); c.ellipse(x, y, a * (.6 + R()), a * (.3 + R() * .4), R() * 3.1, 0, 6.3); c.fill(); } }));
  M.duran = std({ map: hojas('#33491a', ['#46641f', '#587a26', '#6b8c2f', '#80a03c', '#98b24e'], 2600, 4), roughness: .95 });
  M.cubre = std({ map: hojas('#1b2f15', ['#24401b', '#2e4f20', '#3b6127', '#49712f', '#5b8040'], 3000, 5), roughness: .95 });
  /* liriope jaspeada: mechones de hojas largas (una mata por vuelta) */
  M.liri = std({ map: tex(256, 160, (c, w, h) => { c.clearRect(0, 0, w, h); for (let k = 0; k < 74; k++) { const x = w * (.3 + R() * .4), d = (R() - .5) * 190, y = h * (.12 + R() * .5); c.strokeStyle = ['#7d9a63', '#a9bb8c', '#5f8048', '#c3cda6', '#6c8d55'][(R() * 5) | 0]; c.lineWidth = 3 + R() * 2.5; c.beginPath(); c.moveTo(x, h); c.quadraticCurveTo(x + d * .35, y - 12, x + d, y + 26 + R() * 26); c.stroke(); } }), alphaTest: .4, roughness: .9 });
  /* dentro: madera y paños cálidos, que de noche se ven con las lámparas prendidas */
  M.mad = std({ map: rep(tex(256, 128, (c, w, h) => { for (let i = 0; i < 4; i++) { c.fillStyle = ['#8a5f3c', '#7f5534', '#936743', '#855a38'][i]; c.fillRect(i * 64, 0, 64, h); for (let k = 0; k < 16; k++) { c.fillStyle = 'rgba(50,26,10,' + (.05 + R() * .12) + ')'; c.fillRect(i * 64 + R() * 62, 0, 1 + R() * 2, h); } c.fillStyle = 'rgba(20,10,5,.6)'; c.fillRect(i * 64, 0, 2, h); } })), roughness: .55 });
  M.den = std({ vertexColors: true, roughness: .8 }); M.marmi = M.marm.clone();
  for (const [m, col, n] of [[M.mad, 0xffd2a0, .5], [M.marmi, 0xffd9ae, .34], [M.den, 0x7d6448, .55]]) { m.emissive.set(col); m.emissiveMap = m.map; m.emissiveIntensity = 0; m.userData.night = n; TRK.nightMats = (TRK.nightMats || []).concat([m]); }
  return M;
}

/* ───────── calcas ───────── */
const LZ = '#ffe0b0';
export function calcasE(A, letras, suelta) {
  const R = rnd(8118);
  /* el emblema: la eme plateada con la uve dorada que cuelga de ella */
  const emb = (d, x, y, a) => { const tr = (c, k, gr, P) => { c.strokeStyle = k; c.lineWidth = Math.max(1.5, gr * d.sx); c.lineJoin = 'miter'; c.beginPath(); P.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](d.X(x + p[0] * a), d.Y(y + p[1] * a))); c.stroke(); };
    for (const [c, o, p] of [[d.c, '#b08d4c', '#e9e9e6'], [d.e, '#8a6c36', '#d8d8d4']]) { tr(c, o, a * .1, [[-.3, .62], [0, .1], [.3, .62]]); tr(c, p, a * .1, [[-.5, .25], [-.32, .85], [0, .38], [.32, .85], [.5, .25]]); } };
  A.add('letr', 2.8, 1.25, 110, d => { d.rr(0, 0, 2.8, 1.25, '#15171a'); d.r(0, 1.23, 2.8, .02, '#34373b'); suelta(d, 'MOVICH', 1.4, .47, .36, .42, '#eeeeec', '400', '#f4f1e8'); letras(d, 'Pereira', 1.4, .2, .17, '#b08d4c', CURSIVA, 'italic 400', '#8a6c36'); });
  A.add('emb', .9, .8, 110, d => emb(d, .45, .02, .84));
  A.add('tipsy', 7, 3.2, 72, d => { d.rr(0, 0, 7, 3.2, '#b1a693'); const N = '#2b2a28', L = '#6b665c'; for (let k = 0; k < 26; k++) d.r(R() * 7, R() * 3, .3 + R(), .015, 'rgba(60,56,48,.05)');
    letras(d, 'TIPSY', 2.5, 1.35, .62, N, 'Georgia, "Times New Roman", serif', '700', L); letras(d, 'Bird', 2.5, .92, .4, N, CURSIVA, 'italic 700', L); letras(d, 'BY MOVICH', 2.5, .66, .13, N, PALO, '700', L);
    const c = d.c; c.fillStyle = N; c.beginPath(); c.ellipse(d.X(2.46), d.Y(2.06), .17 * d.sx, .1 * d.sy, -.5, 0, 6.3); c.fill(); c.beginPath(); c.arc(d.X(2.6), d.Y(2.2), .075 * d.sx, 0, 6.3); c.fill(); c.beginPath(); c.moveTo(d.X(2.66), d.Y(2.23)); c.lineTo(d.X(2.77), d.Y(2.19)); c.lineTo(d.X(2.66), d.Y(2.17)); c.fill(); c.beginPath(); c.moveTo(d.X(2.34), d.Y(2.02)); c.lineTo(d.X(2.12), d.Y(1.84)); c.lineTo(d.X(2.4), d.Y(1.96)); c.fill();
    for (let k = 0; k < 15; k++) { const a = Math.PI * (.08 + .84 * k / 14); d.linea(2.5 + Math.cos(a) * .55, 1.98 + Math.sin(a) * .42, 2.5 + Math.cos(a) * .72, 1.98 + Math.sin(a) * .56, N, .02); }
    for (const [x, l] of [[1.6, 1.1], [2.1, .5], [3.5, .8], [4.3, 1.5], [5.6, 1.9], [5.9, 1], [6.7, .7], [.5, .6]]) for (let y = 0; y < l; y += .06) { c.fillStyle = ['#5f8f3e', '#76a64c', '#4a7734', '#8bb85a'][(R() * 4) | 0]; c.beginPath(); c.ellipse(d.X(x + Math.sin(y * 5 + x) * .09 + (R() - .5) * .16), d.Y(3.18 - y), .07 * d.sx, .055 * d.sy, R() * 3, 0, 6.3); c.fill(); } });
  A.add('afi', 2.3, 1.7, 100, d => { d.rr(0, 0, 2.3, 1.7, '#17130f'); const c = d.c, g = c.createRadialGradient(d.X(1.55), d.Y(1.1), 4, d.X(1.55), d.Y(1.1), 1.2 * d.sx); g.addColorStop(0, '#6a4526'); g.addColorStop(1, '#17130f'); c.fillStyle = g; c.fillRect(0, 0, 2.3 * d.sx, 1.7 * d.sy); const el = (x, y, a, b, k) => { c.fillStyle = k; c.beginPath(); c.ellipse(d.X(x), d.Y(y), a * d.sx, b * d.sy, -.12, 0, 6.3); c.fill(); };
    el(1.55, 1, .56, .36, '#f0ece4'); el(1.55, 1.05, .47, .28, '#7a4a26'); el(1.55, 1.05, .3, .18, '#d9b58a'); el(1.55, 1.05, .17, .1, '#f2e2c8'); letras(d, 'TEMPORADA DEL CAFÉ', 1.1, .34, .13, '#d9b26a', PALO, '700', '#8d6f3c'); d.r(.2, .2, 1.5, .03, '#8f8a82'); d.r(.2, .12, 1.1, .03, '#8f8a82'); });
  A.add('celo', 1.9, 2.5, 72, d => { d.rr(0, 0, 1.9, 2.5, '#23231f'); for (let i = 0; i < 7; i++) for (let j = 0; j < 9; j++) { const k = ['#c7b56a', '#6f8a3e', '#d8d2c0', '#8a6b3a', '#4c4a40'][(R() * 5) | 0]; d.r(.08 + i * .26, .08 + j * .268, .18, .19, k); if (R() < .3) d.luz(.08 + i * .26, .08 + j * .268, .18, .19, '#caa05a'); } });
  /* cortina tras el vidrio del salón, la vidriera de la terraza y la del bar Tipsy, con sus botellas */
  A.add('cort', 4.6, 2.7, 48, d => { d.grad(0, 0, 4.6, 2.7, '#8b9088', '#5b6058'); for (let x = 0; x < 4.6; x += .11) d.r(x, 0, .035, 2.7, 'rgba(235,232,215,.26)'); d.luz(0, .1, 4.6, 2.5, '#d9b887'); for (const x of [0, 1.5, 3.04, 4.53]) d.rr(x, 0, .07, 2.7, '#2a2826'); d.rr(0, 0, 4.6, .07, '#2a2826'); d.rr(0, 2.3, 4.6, .06, '#2a2826'); });
  A.add('terr', 6, 3.3, 44, d => { d.rr(0, 0, 6, 3.3, '#3a3733'); for (let q = 0; q < 4; q++) { d.grad(.08 + q * 1.49, .1, 1.41, 2.4, '#55656a', '#20292d'); if (R() < .6) d.luz(.08 + q * 1.49, .1, 1.41, 2.4, LZ); } d.rr(0, 2.6, 6, .7, '#6f6b63'); });
  A.add('barra', 4, 2.1, 72, d => { d.rr(0, 0, 4, 2.1, '#1b1a18'); d.grad(.1, .08, 3.8, 1.94, '#3c4a4c', '#1a2022'); d.luz(.1, .08, 3.8, 1.94, '#6d4b22'); for (let f = 0; f < 3; f++) { d.r(.3, .5 + f * .45, 2.6, .03, '#7a5a38'); for (let x = .34; x < 2.85; x += .1) { const h = .18 + R() * .16; d.r(x, .53 + f * .45, .055, h, ['#c9a04c', '#6f9a5a', '#b8552e', '#d9d2bd', '#5a86a0'][(R() * 5) | 0]); d.luz(x, .53 + f * .45, .055, h, '#c58a3a'); } } for (const x of [0, 1.95, 3.94]) d.rr(x, 0, .06, 2.1, '#141311'); d.r(2.1, 1, .04, .4, '#c8c8c4'); });
  A.add('ojo', .34, .34, 64, d => { for (const [c, k] of [[d.c, '#f6f1e2'], [d.e, '#ffe6b8']]) { c.fillStyle = k; c.beginPath(); c.arc(d.X(.17), d.Y(.17), .155 * d.sx, 0, 6.3); c.fill(); } });
  for (const ch of 'TAXI') A.add('t' + ch, 1, 1.5, 48, d => { const c = d.c; c.fillStyle = '#d8b21e'; c.strokeStyle = '#d8b21e'; c.lineWidth = .17 * d.sx; const l = (...P) => { c.beginPath(); P.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](d.X(p[0]), d.Y(p[1]))); c.stroke(); };
    if (ch === 'T') { l([.1, 1.4], [.9, 1.4]); l([.5, 1.4], [.5, .05]); } if (ch === 'A') { l([.1, .05], [.5, 1.42], [.9, .05]); l([.24, .5], [.76, .5]); } if (ch === 'X') { l([.12, .05], [.88, 1.45]); l([.88, .05], [.12, 1.45]); } if (ch === 'I') l([.5, .05], [.5, 1.45]); });
  A.add('nombre', 3, .8, 72, d => { suelta(d, 'MOVICH', 1.5, .16, .46, .45, '#f0e6d0', '500', '#ffe9c4'); });
  A.add('cuadro', 1.6, 1.1, 60, d => { d.rr(0, 0, 1.6, 1.1, '#2c2119'); for (let k = 0; k < 7; k++) d.r(.08, .08 + k * .134, 1.44, .14, ['#2f5d50', '#4c7f5a', '#7fa05c', '#c2b263', '#d99a4a', '#b9d0cf', '#8fb7c4'][k]); d.luz(.08, .08, 1.44, .94, '#5a4a30'); });
}

/* ───────── geometría ───────── */
export function buildEntrada(O, M, A, B) {
  const { D, Be, Bh, Bt, Bg, Bz, Bk } = B, Bl = O.bs(M.lad), Bm = O.buf(M.marm), Bf = O.buf(M.tabl), Bc = O.buf(M.acol), Bs = O.buf(M.duran), Bq = O.buf(M.cubre), Bi = O.buf(M.liri, false), Bw = O.buf(M.mad, false), Bd = O.buf(M.den, false), Bn = O.buf(M.marmi, false), R = rnd(4477);
  const GR = C('#b9ae9b'), GO = C('#9d9280'), BG = C('#dfc8aa'), CR = C('#e7dfd0'), MA = [1, 1, 1];

  /* 1. el muro de la fachada bajo la torre, con los vanos del bar, de la puerta y de la terraza */
  pano(Be, FU, UT, UE, 0, 1401.5, ZV, GO); for (const [a, b] of [[UT, 4], [22.6, M0[0] + .3], [29.6, UE]]) pano(Be, FU, a, b, 0, ZV, ZS, GO); pano(Be, FU, UT, UE, 0, ZS, ZF, GO); for (const [a, b] of [[UT, 10], [46, UE]]) pano(Be, FU, a, b, 0, ZF, ZW, GR);
  pon(D, A, FU, 'cort', 6.45, ZV + .06, .02, 4.9, true); for (let k = 0; k < 6; k++) pon(D, A, FU, 'terr', 13 + k * 6, ZF + .1, .03, 6, true); pon(D, A, FU, 'cinta', 50, ZF + 1.2, .03, 4.6, true); pon(D, A, FU, 'cinta', 56.4, ZF + 1.2, .03, 2.8, true);
  /* el zócalo volado: frente, cielo, terraza y antepecho con su pasamanos negro */
  const U1 = 59.6; caj(Be, FU, UT, U1, VB - .16, VB, ZS, ZA, GR, 1); plano(Be, UT, U1, -.95, VB, ZS, BG, 3, true); plano(Bm, UT, U1, 0, VB - .16, ZF, MA, 2); for (const u of [UT, U1 - .16]) caj(Be, FU, u, u + .16, 0, VB, ZS, ZA, GR, 1);
  pano(Bh, FU, UT, U1, VB + .005, ZS + .02, ZS + .07, GO, 3); beam(O.parts, P3(FU, UT, VB - .08, ZA + .32), P3(FU, U1, VB - .08, ZA + .32), .06, .06, M.negro, false); for (let u = UT + .1; u < U1; u += 2.4) beam(O.parts, P3(FU, u, VB - .08, ZA), P3(FU, u, VB - .08, ZA + .32), .04, .04, M.negro, false);
  pano(Bz, FU, 12, 46, VB - .4, ZA - .35, ZA + .3, null, 1.6, .65, ZA - .35);
  /* el toldo verde de la terraza, con su faldón y sus brazos */
  { const a = 10, b = 46, e = 2.25, z1 = 1415.35, z0 = ZW + .15; Bt.quad(P3(FU, a, e, z1), P3(FU, b, e, z1), P3(FU, b, .02, z0), P3(FU, a, .02, z0), [a, 0, b, 0, b, 1.7, a, 1.7]); Bt.quad(P3(FU, a, e, z1 - .34), P3(FU, b, e, z1 - .34), P3(FU, b, e, z1), P3(FU, a, e, z1), [a, 0, b, 0, b, .34, a, .34]); for (const u of [a, b]) Bt.quad(P3(FU, u, .02, z1 - .34), P3(FU, u, e, z1 - .34), P3(FU, u, e, z1), P3(FU, u, .02, z0));
    for (let u = a; u <= b; u += 4) { beam(O.parts, P3(FU, u, VB - .3, ZF), P3(FU, u, VB - .3, z1), .07, .07, M.negro, false); beam(O.parts, P3(FU, u, .05, ZW - .25), P3(FU, u, e - .05, z1 - .05), .05, .05, M.negro, false); } }
  /* los focos negros entre las ventanas del primer piso */
  for (let j = 0; j < 8; j++) { const u = j ? 10.43 + j * 6.233 - (j === 7 ? .1 : 0) : 10.3; beam(O.parts, P3(FU, u, 0, 1416.7), P3(FU, u, .55, 1416.85), .06, .06, M.negro, false); beam(O.parts, P3(FU, u, .5, 1416.75), P3(FU, u, .78, 1417.02), .2, .16, M.negro, false); }

  /* 2. la marquesina: cuatro costados de tablilla alrededor de la claraboya, el cielo beige, las cerchas y las columnas */
  { const a = 23.5, b = 29.6, v0 = VB, v1 = 13.2, c0 = 25.85, c1 = 27.25, w0 = 4.4, w1 = 11.9, z0 = ZS - .02, z1 = z0 + .92, F = (s0, s1, e, G) => pano(Bf, G || FU, s0, s1, e, z0, z1, null, 2, .92, z0);
    F(a, b, v1); F(v0, v1, a, FV); F(v0, v1, b, FV); F(c0, c1, w0); F(c0, c1, w1); F(w0, w1, c0, FV); F(w0, w1, c1, FV);
    for (const [p, q, r, s] of [[a, c0, v0, v1], [c1, b, v0, v1], [c0, c1, v0, w0], [c0, c1, w1, v1]]) { plano(Be, p, q, r, s, z0, BG, 3, true); plano(Be, p, q, r, s, z1, GO, 3); }
    plano(Bg, c0, c1, w0, w1, z1 + .02, null, 2); for (let v = w0; v < w1 + .01; v += 1.25) { beam(O.parts, P3(FU, c0, v, z1 - .02), P3(FU, c1, v, z1 - .02), .05, .06, M.blan, false); if (v < w1 - .5) { beam(O.parts, P3(FU, c0, v, z1 - .06), P3(FU, c1, v + 1.25, z0 + .42), .035, .035, M.blan, false); beam(O.parts, P3(FU, c1, v, z1 - .06), P3(FU, c0, v + 1.25, z0 + .42), .035, .035, M.blan, false); } }
    beam(O.parts, P3(FU, (c0 + c1) / 2, w0, z1), P3(FU, (c0 + c1) / 2, w1, z1), .05, .06, M.blan, false);
    for (let k = 0; k < 6; k++) for (const u of [24.65, 28.45]) ojo(u, 3.2 + k * 1.75, z0 - .012); for (const u of [26.55]) for (const v of [3.3, 12.6]) ojo(u, v, z0 - .012);
    for (let u = 6; u < 58; u += 3.1) if (u < 23 || u > 30) ojo(u, 1.1, ZS - .012);
    for (const [u, v] of [[a - .06, 11.5], [b + .06, 11.5], [a - .06, 4.35], [b + .06, 4.35]]) { const g = g2(u, v); for (const s of [-.13, .13]) caj(Bc, FU, u - .15, u + .15, v + s - .018, v + s + .018, g - .4, z1 + .14, null, 1); caj(Bc, FU, u - .02, u + .02, v - .13, v + .13, g - .4, z1 + .14, null, 1); caj(Be, FU, u - .3, u + .3, v - .3, v + .3, g - .4, g + .24, GR, 1); } }
  function ojo(u, v, z) { D.quad(P3(FU, u - .15, v + .15, z), P3(FU, u + .15, v + .15, z), P3(FU, u + .15, v - .15, z), P3(FU, u - .15, v - .15, z), A.uv('ojo')); }

  /* 3. la escalinata entre sus zancas, el descanso con su tapete y la puerta corrediza, abierta en el centro */
  { const [a, b] = M0, n = 8, z0 = ZL + .1, h = (ZV - z0) / n, vp = -.9; for (let k = 0; k < n; k++) { const v = 3.7 - k * .34, t = z0 + (k + 1) * h; pano(Bm, FU, a, b, v, t - h - (k ? 0 : .5), t, MA, 2); plano(Bm, a, b, k < n - 1 ? v - .34 : vp, v, t, MA, 2); pano(Bk, FU, a, b, v + .004, t - .035, t - .02, null, 3); }
    for (const [s0, s1] of [[a - .36, a], [b, b + .36]]) { const p = (s, v, z) => P3(FU, s, v, z), va = 4, vb = 1.1, za = z0 + .3, zb = ZV + .32, lo = ZL - .5; for (const s of [s0, s1]) { Be.quad(p(s, vb, lo), p(s, va, lo), p(s, va, za), p(s, vb, zb), null, GR); Be.quad(p(s, 0, lo), p(s, vb, lo), p(s, vb, zb), p(s, 0, zb), null, GR); } Be.quad(p(s0, va, lo), p(s1, va, lo), p(s1, va, za), p(s0, va, za), null, GR); Be.quad(p(s0, va, za), p(s1, va, za), p(s1, vb, zb), p(s0, vb, zb), null, GR); Be.quad(p(s0, vb, zb), p(s1, vb, zb), p(s1, 0, zb), p(s0, 0, zb), null, GR); }
    plano(Bk, 25.4, 28.4, -.7, .75, ZV + .012, null, 2);
    /* costados del nicho, dintel y cristales: dos hojas fijas y dos corridas */
    pano(Be, FV, vp, 0, 24.6, ZV, ZS, GO); const vt = ZV + 2.12, u0 = 24.6, u1 = 29.6; caj(Bc, FU, u0, u1, vp - .07, vp + .07, vt, vt + .16, null, 2); for (const u of [u0 + .04, 25.95, 28.25, u1 - .04]) caj(Bc, FU, u - .035, u + .035, vp - .05, vp + .05, ZV, ZS, null, 0);
    for (const [p, q, e] of [[u0 + .06, 25.92, vp], [28.28, u1 - .06, vp], [24.85, 26.1, vp - .09], [28.1, 29.35, vp - .09]]) { pano(Bg, FU, p, q, e, ZV + .05, vt); pano(Bk, FU, p, q, e, ZV, ZV + .07, null); } pano(Bg, FU, u0, u1, vp, vt + .16, ZS); }
  /* la pared del afiche, que entra curvándose hasta la puerta, con la celosía de latas y vidrio */
  { const P = [[29.6, -.95], [29.6, -.3]]; for (let k = 1; k <= 6; k++) { const a = k / 6 * Math.PI / 2; P.push([30.7 - Math.cos(a) * 1.1, -.3 + Math.sin(a) * 1.1]); } P.push([40.6, .8]); let s = 0; for (let k = 1; k < P.length; k++) { const a = xy(...P[k - 1]), b = xy(...P[k]), l = Math.hypot(b[0] - a[0], b[1] - a[1]); Be.quad([...a, ZL - .4], [...b, ZL - .4], [...b, ZS], [...a, ZS], [s / 3, 0, (s + l) / 3, 0, (s + l) / 3, 1.5, s / 3, 1.5], GR); s += l; }
    pon(D, A, FU, 'afi', 32.05, ZV + .35, .83, 2.3, true); pon(D, A, FU, 'celo', 35.4, ZV - .2, .83, 1.9, true); }

  /* 4. el bar tras el vidrio, con su terraza y su baranda de cristal */
  { caj(Be, FU, UT, 23.94, 0, 2, 1402.5, ZV - .02, GO, 0); plano(Bm, UT, 23.94, 0, 2, ZV, MA, 2); pano(Bg, FU, 8.4, 23.9, 1.94, ZV + .06, ZV + 1.02); beam(O.parts, P3(FU, 8.4, 1.94, ZV + 1.05), P3(FU, 23.9, 1.94, ZV + 1.05), .05, .05, M.inox, false); beam(O.parts, P3(FU, 8.4, .1, ZV + 1.05), P3(FU, 8.4, 1.94, ZV + 1.05), .05, .05, M.inox, false); pano(Bg, FV, .1, 1.94, 8.4, ZV + .06, ZV + 1.02);
    for (let k = 0; k < 7; k++) { const u = 9 + (k + 1) * 1.943; if (k < 6) caj(Bk, FU, u - .035, u + .035, -.05, .05, ZV, ZS, null, 0); } caj(Bk, FU, 9, 22.6, -.06, .06, ZV + 2.28, ZV + 2.38, null, 2); caj(Bk, FU, 9, 22.6, -.06, .06, ZV, ZV + .08, null, 2); pano(Bg, FU, 9, 22.6, 0, ZV + .08, ZS);
    for (const u of [10.4, 13.2, 16, 18.8, 21.6]) { caj(Bk, FU, u - .55, u + .55, .55, 1.15, ZV + .7, ZV + .75, null, 2); caj(Bk, FU, u - .05, u + .05, .8, .9, ZV, ZV + .7, null, 0); for (const s of [-.85, .85]) { caj(Bk, FU, u + s - .2, u + s + .2, .65, 1.05, ZV + .4, ZV + .46, null, 2); caj(Bk, FU, u + s * 1.24 - .025, u + s * 1.24 + .025, .65, 1.05, ZV, ZV + .85, null, 1); } } }

  /* 5. por dentro: piso de mármol, fondo de madera con el nombre, recepción, salas, lámparas y la barra (inventado) */
  { const a = 8.6, b = 34, v0 = -10, v1 = -.02, zt = ZS - .1, luz = (u, v, r, h) => { cyl(O.parts, xy(u, v), h, .02, .02, zt - h, M.negro, 4, false); cyl(O.parts, xy(u, v), h - .3, r, r * .6, .32, O.M.luz, 12, false); };
    plano(Bn, a, b, v0, v1, ZV, MA, 2); plano(Bd, a, b, v0, v1, zt, CR, 3, true); pano(Bw, FU, a, b, v0, ZV, zt, null, 2, 3, ZV); pano(Bd, FV, v0, v1, a, ZV, zt, CR); pano(Bd, FV, v0, v1, b, ZV, zt, CR); pano(Bd, FU, 29.6, b, -.96, ZV, zt, CR);
    caj(Bw, FU, 24.6, 30.2, -8.3, -7.6, ZV, ZV + 1.02, null, 0, 2); caj(Bm, FU, 24.45, 30.35, -8.4, -7.5, ZV + 1.02, ZV + 1.1, MA, 2, 2); pon(D, A, FU, 'nombre', 27.4, ZV + 1.65, v0 + .04, 3, true);
    for (const u of [25.4, 27.4, 29.4]) luz(u, -7.9, .22, ZV + 2.15); for (const [u, v] of [[27.1, -3.6], [20.6, -4.4], [13.4, -4.4]]) luz(u, v, .42, ZV + 2.2);
    /* cielo: listones de madera sobre la recepción y ojos de buey; tapete bajo cada sala y materas en las esquinas */
    for (let u = 24; u < 31; u += .42) caj(Bw, FU, u, u + .1, -9.9, -6.7, zt - .2, zt - .02, null, 1); for (let u = 10; u < 33; u += 2.7) for (const v of [-1.5, -4.2, -6.4]) ojo(u, v, zt - .012);
    for (const [p, q] of [[18.9, 22.3], [30.9, 33.7]]) caj(Bd, FU, p, q, -6.7, -2.3, ZV, ZV + .02, C('#8d7a62'), 2);
    for (const [u, v] of [[24.1, -1.6], [33.3, -1.7], [17.3, -9.3], [23.2, -9.3]]) { cyl(O.parts, xy(u, v), ZV, .2, .27, .5, M.negro, 12, false); for (let k = 0; k < 7; k++) { const a = k * .9, l = .28 + R() * .16, p = xy(u, v), h = ZV + 1.1 + R() * .5; Bi.quad([p[0] - Math.cos(a) * l, p[1] - Math.sin(a) * l, ZV + .45], [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l, ZV + .45], [p[0] + Math.cos(a) * l * 1.6, p[1] + Math.sin(a) * l * 1.6, h], [p[0] - Math.cos(a) * l * 1.6, p[1] - Math.sin(a) * l * 1.6, h], [0, 0, 1, 0, 1, 1, 0, 1]); } }
    for (const u of [23.4, 31.6]) caj(Bw, FU, u - .3, u + .3, -5.4, -4.8, ZV, zt, null, 0, 2);
    const SO = C('#5b4a3f'), VE = C('#4f6b58'), sofa = (u, v, s, col) => { caj(Bd, FU, u - 1.05, u + 1.05, v - .42, v + .42, ZV + .12, ZV + .44, col, 1); caj(Bd, FU, u - 1.05, u + 1.05, v + s * .42 - .09, v + s * .42 + .09, ZV + .12, ZV + .84, col, 1); for (const e of [-1.05, .9]) caj(Bd, FU, u + e, u + e + .15, v - .42, v + .42, ZV + .12, ZV + .62, col, 1); };
    for (const u of [20.6, 32.4]) { sofa(u, -6.1, -1, SO); if (u < 30) sofa(u, -2.9, 1, VE); caj(Bw, FU, u - .5, u + .5, -4.8, -4.2, ZV + .32, ZV + .38, null, 2, 2); }
    caj(Bw, FU, 9.8, 16.6, -7.6, -7, ZV, ZV + 1.08, null, 0, 2); caj(Bk, FU, 9.7, 16.7, -7.7, -6.85, ZV + 1.08, ZV + 1.14, null, 2); pon(D, A, FU, 'barra', 11.4, ZV + .35, v0 + .04, 4, true); pon(D, A, FU, 'barra', 15.2, ZV + .35, v0 + .04, 4, true); for (let k = 0; k < 6; k++) { const p = xy(10.4 + k * 1.1, -6.3); cyl(O.parts, p, ZV, .03, .03, .72, M.inox, 6, false); cyl(O.parts, p, ZV + .72, .18, .18, .07, M.negro, 12, false); }
    for (const u of [18.6, 21.8]) pon(D, A, FU, 'cuadro', u, ZV + 1.05, v0 + .04, 1.6, true); }

  /* 6. al oriente: el muro TIPSY, la entrada del bar bajo su dintel negro y el patio de adoquín gris */
  { const g = g2(45, 3.4); caj(Be, FU, 40.6, 49, 0, 3, g - 1.2, 1412.75, GR, 1); pon(D, A, FU, 'tipsy', 45, g + .55, 3.02, 7, true); const gb = Math.max(g2(49.6, .4), g2(53.6, .4)); caj(Bk, FU, 49, 55, VB - .1, VB + .12, ZS - .32, ZS + .06, null, 2); pon(D, A, FU, 'barra', 51.3, gb + .06, .04, 4.2, true); caj(Bm, FU, 49.1, 53.5, 0, 1.5, gb - .8, gb + .05, MA, 1, 2); for (const u of [54.6, 59.2]) caj(Be, FU, u - .25, u + .25, VB - .5, VB - .05, gb - 1, ZS, GR, 0); O.losa(XY(antihorario(PATIO)), null, .07, O.S.ado, 1.6, null, 2); }

  /* 7. el suelo: la vía y las aceras de ladrillo con sus sardineles, el «TAXI» y los conos */
  { const N = VIA.length, der = paralela(VIA, -HV), izq = paralela(VIA, HV), acera = paralela(VIA, -HV - 1.32), sar = (P, dz, w) => { for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5)); for (let q = 0; q < m; q++) { const p0 = xy(a[0] + (b[0] - a[0]) * q / m, a[1] + (b[1] - a[1]) * q / m), p1 = xy(a[0] + (b[0] - a[0]) * (q + 1) / m, a[1] + (b[1] - a[1]) * (q + 1) / m), z0 = suelo(...p0), z1 = suelo(...p1); Be.wall(p0, p1, z0 + dz, z1 + dz, z0 - .3, z1 - .3, w, 3, C('#8f8b83')); } } };
    const faja = (L, Rr, dz) => { for (let k = 1; k < N; k++) losa([L[k - 1], Rr[k - 1], Rr[k], L[k]], dz); }, losa = (Q, dz) => drape(Bl, XY(antihorario(Q)), [], dz, (x, y) => { const q = uvm(x, y); return [q[0] / 2, q[1] / 2]; }, 1.1, suelo);
    faja(izq, der, .1); faja(der, acera, .2); losa(PASO, .13); losa(ANDEN, .08); losa(ANDEN16, .08); sar(der, .22, .13);
    /* cada letra mira a quien entra */
    [[['T'], 9.75, 13.2], [['A'], 8.55, 14.9], [['X'], 7.4, 16.6], [['I'], 6.3, 18.3]].forEach(([k, u, v]) => { const t = [.56, -.83], n = [.83, .56], p = (a, b) => { const q = xy(u - .9 * n[0] + n[0] * a + t[0] * b, v - .9 * n[1] + n[1] * a + t[1] * b); return [q[0], q[1], suelo(q[0], q[1]) + .125]; }; D.quad(p(.45, -.68), p(-.45, -.68), p(-.45, .68), p(.45, .68), A.uv('t' + k[0])); });
    for (const [u, v] of [[29.9, 5.1], [32.6, 5], [35.2, 5.1]]) { const p = xy(u, v), z = suelo(...p) + .1; cyl(O.parts, p, z, .2, .2, .04, M.negro, 8, false); cyl(O.parts, p, z + .04, .13, .03, .62, M.naranja, 10, false); cyl(O.parts, p, z + .3, .087, .062, .12, M.blan, 10, false); }
    for (const [u, v, k, a] of [[20.6, 7.1, 1, -.16], [38.6, 7.2, 0, .06]]) { const p = xy(u, v), q = xy(u + Math.cos(a), v + Math.sin(a)); auto(O, M, p, [q[0] - p[0], q[1] - p[1]], k, suelo(...p) + .1); } }

  /* 8. los jardines: sardineles y muro de contención, tierra, duranta recortada y liriope */
  { const muro = (P, cerr, dz, w) => { for (let k = cerr ? 0 : 1; k < P.length; k++) { const a = P[(k + P.length - 1) % P.length], b = P[k], m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let q = 0; q < m; q++) { const u0 = a[0] + (b[0] - a[0]) * q / m, v0 = a[1] + (b[1] - a[1]) * q / m, u1 = a[0] + (b[0] - a[0]) * (q + 1) / m, v1 = a[1] + (b[1] - a[1]) * (q + 1) / m, p0 = xy(u0, v0), p1 = xy(u1, v1), z0 = suelo(...p0), z1 = suelo(...p1); Be.wall(p0, p1, z0 + dz(u0), z1 + dz(u1), z0 - .6, z1 - .6, w, 3, GR); } } };
    const uvt = t => (x, y) => { const q = uvm(x, y); return [q[0] / t, q[1] / t]; }, onda = (x, y) => .05 * Math.sin(x * 2.3 + y * 1.1) + .04 * Math.sin(y * 3.1 - x * 1.7);
    muro([...NARIZ, ...LINO], false, alza, .2); muro([[-2.6, -11.5], [-8.6, -11.5]], false, alza, .2); drape(Bq, XY(JAR), [], .04, uvt(3), 1.3, (x, y) => cotaJ(x, y) + onda(x, y));
    muro(LINE, false, () => .34, .18); muro([LINE[LINE.length - 1], [47.6, 3.1]], false, () => .34, .18); drape(Bq, XY(SET), [], .26, uvt(3), 1.6, suelo);
    for (const I of [ISLA_O, ISLA_E]) { muro(I, true, () => .36, .18); drape(Bq, XY(antihorario(I)), [], .28, uvt(3), 1.4, suelo); }
    /* setos: una sección redondeada a lo largo de una línea */
    const seto = (P, w, h) => { const L = []; for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .55)); for (let q = 0; q < m; q++) L.push([a[0] + (b[0] - a[0]) * q / m, a[1] + (b[1] - a[1]) * q / m]); } L.push(P[P.length - 1]); const S = [[-.5, 0], [-.52, .62], [-.36, .93], [0, 1], [.36, .93], [.52, .62], [.5, 0]], n = L.length, I = paralela(L, 1), T = L.map((p, k) => { const r = .93 + R() * .14, q0 = xy(...p), g = suelo(...q0) + .2, f = k === 0 || k === n - 1 ? .8 : 1; return S.map(s => { const d = s[0] * w * r * f, q = xy(p[0] + (I[k][0] - p[0]) * d, p[1] + (I[k][1] - p[1]) * d); return [q[0], q[1], g + s[1] * h * r * f]; }); });
      for (let k = 1; k < n; k++) for (let j = 1; j < S.length; j++) { const u0 = (k - 1) * .37, u1 = k * .37, v0 = (j - 1) * .3, v1 = j * .3; Bs.quad(T[k - 1][j - 1], T[k][j - 1], T[k][j], T[k - 1][j], [u0, v0, u1, v0, u1, v1, u0, v1]); } for (const t of [T[0], T[n - 1]]) for (let j = 2; j < S.length; j++) Bs.tri(t[0], t[j - 1], t[j], [0, 0, .5, .3, .5, .6]); };
    const LS = paralela(LINE, -.62); seto([[30.5, LS[0][1] - .25], ...LS.slice(1, -1), [46.9, LS[LS.length - 1][1]]], .95, .62); seto([[30.6, 1.75], [35, 1.75], [39.9, 1.9]], 1.1, .8); seto([[41, 3.65], [44, 3.7], [47, 4]], .8, .6);
    seto([[17.4, 12.3], [20.5, 11.45], [22.4, 11.2]], .7, .5); seto([[17.2, 14.5], [19.5, 14.05], [22.3, 13.5]], .7, .5); seto([[30.8, 11.2], [36, 11.2], [41.4, 11.55]], .7, .5); seto([[30.8, 12.8], [37, 12], [41.2, 11.7]], .6, .5);
    /* liriope al pie del bar y de la esquina: dos planos cruzados por mata */
    const mata = (u, v, h) => { const q = xy(u, v), z = cotaJ(q[0], q[1]) - .02, a = R() * 3.14; for (const s of [0, 1.57]) { const c = Math.cos(a + s) * h * .85, d = Math.sin(a + s) * h * .85; Bi.quad([q[0] - c, q[1] - d, z], [q[0] + c, q[1] + d, z], [q[0] + c, q[1] + d, z + h], [q[0] - c, q[1] - d, z + h], [0, 0, 1, 0, 1, 1, 0, 1]); } };
    for (let k = 0; k < 260; k++) { const u = 9.5 + R() * 14.2, v = 2.35 + R() * 3.4, q = xy(u, v), o = xy(u - .25, v + .3); if (dentro(q[0], q[1], XY(JAR)) && dentro(o[0], o[1], XY(JAR))) mata(u, v, .45 + R() * .3); }
    for (let k = 0; k < LINO.length - 1; k++) for (let q = 0; q < 4; q++) { const t = (q + R() * .6) / 4, u = LINO[k][0] + (LINO[k + 1][0] - LINO[k][0]) * t, v = LINO[k][1] + (LINO[k + 1][1] - LINO[k][1]) * t; if (u < 10) mata(u - .5, v - .35, .4 + R() * .2); }
    /* los anillos de ladrillo de los árboles de la acera */
    for (const [u, v] of ACERA) { const p = xy(u, v), g = suelo(...p); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.2832, b = (k + 1) / 12 * 6.2832; Be.wall([p[0] + Math.cos(a) * .72, p[1] + Math.sin(a) * .72], [p[0] + Math.cos(b) * .72, p[1] + Math.sin(b) * .72], g + .36, g + .36, g - .3, g - .3, .2, 1, C(k & 1 ? '#8d4c3b' : '#a05a47')); } cyl(O.parts, p, g, .64, .64, .28, O.M.oscuro, 12, false); } }

  /* 9. el aviso negro de la entrada, los postes, las balizas y las astas */
  { const c = [14.9, 14.5], t = [.6, .8], n = [-.8, .6], w = 1.4, g = g2(...c) + .24, p = (a, e, z) => { const q = xy(c[0] + t[0] * a + n[0] * e, c[1] + t[1] * a + n[1] * e); return [q[0], q[1], z]; }, F = { pt: (s, e) => { const q = p(s, e, 0); return [q[0], q[1]]; } };
    caj(Bk, F, -w, w, -.11, .11, g - .5, g + 1.26, null, 1); pon(D, A, F, 'letr', 0, g + .005, .125, 2.8, true); pon(D, A, F, 'letr', 0, g + .005, -.125, 2.8, false); pon(D, A, F, 'emb', 0, g + 1.2, 0, .9, true);
    const poste = (u, v, a, h) => { const q = xy(u, v), z = suelo(...q); caj(Bc, FU, u - .04, u + .04, v - .04, v + .04, z - .3, z + h, null, 0); const e = xy(u + Math.cos(a) * .8, v + Math.sin(a) * .8); beam(O.parts, [q[0], q[1], z + h], [e[0], e[1], z + h + .1], .2, .09, M.acol, false); const s = xy(u + Math.cos(a) * .5, v + Math.sin(a) * .5); O.parts.add(foco(s[0], s[1], z + h - .01)); };
    const foco = (x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.26, .03, .16), O.M.luz); m.position.set(x, z, -y); m.updateMatrix(); m.matrixAutoUpdate = false; return m; };
    for (const [u, v, a, h] of [[33.6, 4.2, 1.57, 4.6], [40.4, 4.4, 1.57, 4.6], [47.9, 6.2, .9, 5], [7.4, 9.6, .8, 4.8]]) poste(u, v, a, h);
    for (const [u, v] of [[22.2, 12.4], [31, 12.6], [23.2, 4.4], [12.2, 6.9]]) { const q = xy(u, v), z = suelo(...q) + .2; cyl(O.parts, q, z, .035, .035, .95, M.inox, 8, false); cyl(O.parts, q, z + .95, .11, .11, .2, M.inox, 12, false); cyl(O.parts, q, z + 1.15, .1, .1, .2, O.M.luz, 12, false); cyl(O.parts, q, z + 1.35, .115, .115, .2, M.inox, 12, false); }
    ['col', 'ris', 'ban'].forEach((k, i) => { const u = 32.4 + i * 2, v = 12.35, z = g2(u, v); cyl(O.parts, xy(u, v), z - .2, .06, .04, 8.2, M.negro, 8, false); D.quad(P3(FU, u, v, z + 6.7), P3(FU, u + 1.65, v + .35, z + 6.5), P3(FU, u + 1.65, v + .35, z + 7.6), P3(FU, u, v, z + 7.85), A.uv(k)); }); }
}
