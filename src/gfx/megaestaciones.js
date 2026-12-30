/* Las estaciones Terminal, Universidad (La Julita) y Las Brisas del Megacable, sobre Street View y la planta de OpenStreetMap. La de Olaya está en estacionolaya.js.

   · Terminal (carreras 20 y 21, abril de 2024): bloque alto forrado en paneles verdes con ramas y hojas en verde claro, otro cuerpo que baja en diagonal con la escalera,
     zócalo de concreto con su puerta y, al occidente, el cuerpo bajo al que llega la pasarela del terminal. Bahías grises acanaladas sobre un machón que se angosta.
   · Las Brisas (carrera 25 con calle 14 Este, enero de 2026): caja ciega de concreto con un mural en todas las caras, en alto sobre un primer piso abierto; la esquina
     del suroriente vuela en punta y debajo se entra, a nivel por la explanada o por los tres tramos de escalera de la calle 14 Este. Bahía larga al occidente.
   · Universidad: no hay ninguna foto pública de la estación construida. De la planta y el satélite salen la forma y la cubierta gris rectangular; de los ingenieros (Nabla4),
     que es a la vez garaje, con las cabinas colgadas de vigas metálicas. La fachada, la escalera y las columnas son supuestas.

   Alturas: zf, el andén; zc, el cable (zf + 4,8). Los contornos van en sentido antihorario. */
import * as THREE from 'three';
import { Geo, tex, offset } from './landmarks.js';
import { W, gz } from '../world.js';
import { lerp, clamp, smooth } from '../util.js';
import { mergeStatic } from './merge.js';
import { TRK } from './trackgfx.js';
import { cabinaLejos } from './megacabina.js';

/* ───────── plantas de los andenes ───────── */
const T = [[3083.1, 2256.5], [3083.1, 2254.2], [3089.2, 2254.2], [3089, 2251.8], [3104, 2251.3], [3105.2, 2253.6], [3113.5, 2250.2], [3117.5, 2259.2], [3111, 2262.2], [3111.6, 2263.6], [3110.3, 2264.7], [3113.5, 2270.5], [3102.7, 2275.4], [3101.6, 2273.9], [3095.4, 2276], [3090.5, 2282.8], [3086.5, 2280.7], [3082.1, 2278], [3086.8, 2270.5], [3084.3, 2269], [3083.5, 2263.6], [3075.2, 2264.6], [3074.6, 2261.4], [3074.4, 2259.3], [3074.5, 2257.2]];
const J = [[3780.7, 1912.6], [3815.3, 1895.2], [3824.5, 1913.2], [3805.9, 1922.6], [3806.9, 1924.7], [3813.8, 1921.2], [3817.8, 1929], [3810.9, 1932.5], [3815.8, 1942.1], [3799.8, 1950.1], [3794.6, 1939.9], [3783, 1945.7], [3778.3, 1936.4], [3789.9, 1930.6]];
/* Las Brisas: caja entera (B) y andén, sin la punta que vuela y con el vacío de la escalera */
const BSO = [5436.1, 1128.1], BSE = [5466.4, 1121.6], BNE = [5470.8, 1142.2], BNO = [5440.5, 1148.6], BO1 = [5439.2, 1143], BO2 = [5437.3, 1133.9], CS = [5456.6, 1123.7], CE = [5469.3, 1135.2], mixp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const CL = Math.hypot(CE[0] - CS[0], CE[1] - CS[1]), CU = [(CE[0] - CS[0]) / CL, (CE[1] - CS[1]) / CL], CV = [-CU[1], CU[0]], cv = (u, v) => [CS[0] + CU[0] * u + CV[0] * v, CS[1] + CU[1] * u + CV[1] * v];   /* u, por el borde del vacío; v, hacia dentro */
const EU = [5.6, 8.1], EV = 5.4;   /* el vacío de la escalera, en (u, v) */
const B = [BSO, CS, cv(EU[0], 0), cv(EU[0], EV), cv(EU[1], EV), cv(EU[1], 0), CE, BNE, BNO, BO1, [5432.4, 1145.7], [5428.2, 1137.4], BO2];
/* cuánto se alza el andén sobre los 4,6 m de las demás: en el Terminal, hasta la pasarela; en Las Brisas, sobre la explanada */
export const PLANTAS = { Terminal: { P: T, zf: 1405.3 }, UTP: { P: J, zf: null }, 'Las Brisas': { P: B, zf: 1534.1 } };

/* ───────── el suelo de Las Brisas ─────────
   El relieve de 30 m mete la hondonada de la quebrada hasta debajo de la estación (caía 35 m en su planta). Se tiende la explanada a la cota de la carrera 25,
   la calle 14 Este bajando hacia el norte y, detrás, un talud hasta el fondo de la hondonada. */
export const ZB = 1529.5, PX = { x0: 5370, y0: 1060, x1: 5590, y1: 1232 };
/* las vías de alrededor: tramo, su cota en cada punta y medio ancho con andenes */
const VIAS = [[[5416, 1122], [5476, 1109], 1527.9, 1530.1, 5.4], [[5476, 1109], [5484, 1151], 1530.1, 1524.8, 7.4], [[5484, 1151], [5519, 1167], 1524.8, 1524.6, 6]];
function sueloBrisas(x, y, z) {
  /* cada pieza (la explanada y las tres vías) impone su cota; entre ellas se reparte según la distancia, y lejos vuelve el relieve */
  const L = [[Math.hypot(Math.max(5421 - x, 0, x - 5469.6), Math.max(1120.5 - (x - 5436) * .215 - y, 0, y - 1149.5)), ZB]]; for (const [a, b, za, zb, h] of VIAS) { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1); L.push([Math.max(0, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) - h), lerp(za, zb, t)]); }
  let d = 1e9, sw = 0, m = 0; for (const [e, c] of L) { d = Math.min(d, e); const w = 1 / (e * e + .02); sw += w; m += w * c; } return lerp(m / sw, z, smooth(0, lerp(15, 54, smooth(1104, 1134, y)), d));
}
export function padBrisas() { (W.pads = W.pads || []).push({ ...PX, calles: true, top: sueloBrisas, cut: (x, y, z) => { const q = sueloBrisas(x, y, z); return x > 5420 && x < 5474 && y > 1113 && y < 1151 ? q - .12 : q; } }); }

/* ───────── texturas ───────── */
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }, sem = s => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const tHojas = () => rep(tex(1024, 1024, (c, w, h) => { const R = sem(77); c.fillStyle = '#17764d'; c.fillRect(0, 0, w, h);
  c.lineCap = 'round'; const hoja = (x, y, a, l) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * .5, -l * .42, l, 0); c.quadraticCurveTo(l * .5, l * .42, 0, 0); c.fill(); c.restore(); };
  const rama = (x, y, a, l, g, n) => { if (n < 0) return; const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { c.lineWidth = g; c.beginPath(); c.moveTo(x + ox, y + oy); c.quadraticCurveTo((x + x2) / 2 + ox + 14, (y + y2) / 2 + oy - 14, x2 + ox, y2 + oy); c.stroke(); if (n < 2) for (let k = 0; k < 3; k++) hoja(x + (x2 - x) * (k + 1) / 3 + ox, y + (y2 - y) * (k + 1) / 3 + oy, a + (k % 2 ? .9 : -.9), 30 + k * 7); } rama(x2, y2, a - .25 - R() * .4, l * .8, g * .68, n - 1); rama(x2, y2, a + .25 + R() * .4, l * .76, g * .62, n - 1); };
  c.strokeStyle = c.fillStyle = 'rgba(84,178,128,.62)'; rama(40, 330, .1, 170, 26, 4); rama(560, 860, -.35, 150, 22, 4); rama(620, 420, 2.9, 130, 18, 3); rama(300, 700, .5, 130, 18, 3); c.fillStyle = 'rgba(96,190,140,.5)'; for (let k = 0; k < 34; k++) hoja(R() * w, R() * h, R() * 6, 34 + R() * 34);
  for (let y = 0; y < h; y += 73.14) { c.fillStyle = 'rgba(3,40,24,.5)'; c.fillRect(0, y, w, 2.4); c.fillStyle = 'rgba(190,240,210,.13)'; c.fillRect(0, y + 2.4, w, 2); } for (let x = 0; x < w; x += 256) { c.fillStyle = 'rgba(3,40,24,.34)'; c.fillRect(x, 0, 2, h); } }));
const tChapa = () => rep(tex(512, 64, (c, w, h) => { for (let k = 0; k < 16; k++) { const x = k * 32, g = c.createLinearGradient(x, 0, x + 32, 0); g.addColorStop(0, '#7f868b'); g.addColorStop(.14, '#ccd1d4'); g.addColorStop(.62, '#c1c6c9'); g.addColorStop(.8, '#858c90'); g.addColorStop(1, '#9ba2a6'); c.fillStyle = g; c.fillRect(x, 0, 32, h); } }));
const tConc = () => rep(tex(512, 512, (c, w, h) => { const R = sem(5); c.fillStyle = '#b6b3aa'; c.fillRect(0, 0, w, h); for (let k = 0; k < 1500; k++) { c.fillStyle = R() < .5 ? 'rgba(84,82,74,.05)' : 'rgba(236,234,226,.06)'; c.fillRect(R() * w, R() * h, 4 + R() * 50, 2 + R() * 14); } for (let k = 0; k < 50; k++) { c.fillStyle = 'rgba(70,68,60,.05)'; c.fillRect(R() * w, 0, 3 + R() * 9, h); } c.fillStyle = 'rgba(70,68,62,.4)'; c.fillRect(0, 0, w, 3); c.fillRect(0, h / 2, w, 2); c.fillRect(0, 0, 2, h); }));
const tAdoquin = () => rep(tex(512, 512, (c, w, h) => { const R = sem(9); c.fillStyle = '#6d6a64'; c.fillRect(0, 0, w, h); const a = 32; for (let j = -1; j < 17; j++) for (let i = -1; i < 17; i++) { const m = ((i - j) % 4 + 4) % 4, q = 128 + R() * 26; c.fillStyle = `rgb(${q},${q - 3},${q - 9})`; if (m === 0) c.fillRect(i * a + 1.5, j * a + 1.5, a * 2 - 3, a - 3); else if (m === 2) c.fillRect(i * a + 1.5, j * a + 1.5, a - 3, a * 2 - 3); } }));
/* los murales de Las Brisas: composición propia con los motivos que se ven (aves del paraíso y bandas en diagonal; flores blancas, hojas y casas rojas) */
function mural(cual, W0, H0) {
  return tex(2048, Math.round(2048 * H0 / W0), (c, w, h) => {
    const R = sem(31 + cual * 17), e = h / H0, poli = (L, k) => { c.fillStyle = k; c.beginPath(); L.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill(); }, petalo = (x, y, a, l, g, k) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * .5, -g, l, 0); c.quadraticCurveTo(l * .45, g, 0, 0); c.fillStyle = k; c.fill(); c.restore(); };
    c.fillStyle = cual === 1 ? '#e3dcc0' : '#dfe6ee'; c.fillRect(0, 0, w, h);
    if (cual !== 1) { const K = ['#7fc24a', '#a9c6ea', '#c9b6e2', '#4fa83e', '#f1f4f6', '#8fb4e6', '#b7dc6c']; for (let k = 0; k < 15; k++) { const x = -h + (w + h * 2) * k / 15, g = (.5 + R() * 1.7) * e; poli([[x, h], [x + g, h], [x + g + h * 1.5, 0], [x + h * 1.5, 0]], K[k % 7]); } c.globalAlpha = .5; for (let k = 0; k < 26; k++) { const x = R() * w, y = R() * h, r = (.5 + R() * 1.3) * e; poli([[x, y], [x + r * (1 + R()), y - r * R()], [x + r * R(), y + r]], ['#ffffff', '#8fb4e6', '#f6a7a0', '#b6a2dc'][k % 4]); } c.globalAlpha = 1;
      /* aves del paraíso: tallo, espata morada y penacho naranja y amarillo */
      const ave = (x, y, s, d) => { c.strokeStyle = '#a03c8f'; c.lineCap = 'round'; c.lineWidth = s * .16; c.beginPath(); c.moveTo(x - d * s * .7, y + s * 1.7); c.quadraticCurveTo(x - d * s * .1, y + s, x, y); c.stroke(); petalo(x - d * s * .5, y + s * .12, d > 0 ? -.12 : Math.PI + .12, s * 1.9, s * .24, '#8a2f86'); petalo(x, y, d > 0 ? -.2 : Math.PI + .2, s * 1.6, s * .11, '#2f63c8'); [-1.1, -1.45, -1.8, -2.15, -2.5, -.8].forEach((a, i) => petalo(x, y, d > 0 ? a : Math.PI - a, s * (1.5 - (i % 3) * .2), s * .22, ['#f59a1c', '#f7c623', '#ee6a1e'][i % 3])); [-2.7, -.5].forEach(a => petalo(x, y, d > 0 ? a : Math.PI - a, s * 1.2, s * .18, '#e2362a')); };
      ave(w * .82, h * .5, 2.3 * e, 1); ave(w * .5, h * .62, 1.7 * e, -1); ave(w * .1, h * .52, 2 * e, 1);
      /* flor roja y morada del centro, y plantas de hojas largas */
      { const x = w * .3, y = h * .4, s = 2.2 * e; for (let k = 0; k < 9; k++) petalo(x, y, k * .7, s * (1 + (k % 2) * .25), s * .3, ['#e0352b', '#7b2f8e', '#e2574c', '#3b4fb8'][k % 4]); poli([[x - s * .14, y], [x + s * .14, y], [x + s * .24, h], [x - s * .24, h]], '#e0352b'); for (let k = 0; k < 4; k++) poli([[x + s * .2, y + s * (.7 + k * .5)], [x + s * .65, y + s * (.55 + k * .5)], [x + s * .22, y + s * (.92 + k * .5)]], '#1f2f7c'); }
      for (const [x, y, s] of [[.63, .97, 1.9], [.42, 1, 1.5], [.95, 1, 1.6], [.2, 1, 1.5]]) for (let k = 0; k < 7; k++) petalo(w * x, h * y, -Math.PI / 2 + (k - 3) * .3, s * e * (1.7 - Math.abs(k - 3) * .16), s * e * .15, ['#2f63c8', '#57b0c4', '#d9e06a', '#3f9e48', '#8fd0e0', '#efc72e', '#2f7f46'][k]);
      for (const [x, y] of [[.66, .5], [.72, .42], [.24, .22]]) { c.fillStyle = '#23904a'; c.beginPath(); c.arc(w * x, h * y, e * .75, 0, Math.PI); c.fill(); }
    } else {
      /* casas rojas de la aldea en el extremo sur y flores blancas y azules hacia el norte */
      const G = R; for (let k = 0; k < 9; k++) { const x = w * (.02 + (k % 5) * .037), y = h * (.62 - (k / 5 | 0) * .2 - (k % 2) * .06), a = w * .036, b = h * .2; poli([[x, y], [x + a, y], [x + a, y - b], [x + a / 2, y - b * 1.35], [x, y - b]], ['#d9483b', '#e46a58', '#c43a34'][k % 3]); c.fillStyle = '#8f2430'; for (const i of [.2, .6]) c.fillRect(x + a * i, y - b * .7, a * .2, b * .3); }
      c.strokeStyle = '#7cb968'; c.lineCap = 'round'; for (let k = 0; k < 6; k++) { c.lineWidth = e * (.12 + G() * .16); c.beginPath(); c.moveTo(w * (.18 + k * .1), h); c.bezierCurveTo(w * (.24 + k * .1), h * .8, w * (.3 + k * .09), h * .7, w * (.4 + k * .1), h * (.5 + (k % 2) * .2)); c.stroke(); }
      const flor = (x, y, s, k0) => { for (let k = 0; k < 4; k++) petalo(x, y, k * 1.57 + .5, s * 1.1, s * .24, ['#3f9e48', '#2f63c8', '#5fb35a', '#2f7f46'][k]); for (let k = 0; k < 5; k++) { petalo(x, y, k * 1.257 + k0, s, s * .46, '#f7f9fa'); petalo(x, y, k * 1.257 + k0 + .1, s * .8, s * .2, k % 2 ? '#a7d3e8' : '#cfe4f0'); } c.fillStyle = '#e9c93c'; c.beginPath(); c.arc(x, y, s * .13, 0, 7); c.fill(); };
      for (let k = 0; k < 16; k++) { const x = w * (.55 + G() * .45), y = h * (.62 + G() * .4), r = e * (.6 + G()); poli([[x, y], [x + r * 1.4, y - r * .3], [x + r * .5, y + r]], ['#4b7fd0', '#8fb4e6', '#2f4fa0', '#b6a2dc'][k % 4]); }
      flor(w * .33, h * .42, 2.2 * e, .2); flor(w * .55, h * .24, 1.6 * e, .7); flor(w * .76, h * .5, 2.5 * e, 0); flor(w * .94, h * .82, 1.9 * e, .5); poli([[w * .7, h * .36], [w * .99, h * .06], [w * .995, h * .1], [w * .71, h * .41]], '#3f62b4');
    }
    /* juntas de los paneles de concreto y suciedad del agua */
    c.fillStyle = 'rgba(60,64,70,.28)'; for (let y = 0; y < h; y += 1.55 * e) c.fillRect(0, y, w, 2); for (let x = 0; x < w; x += 3.1 * e) c.fillRect(x, 0, 2, h); for (let k = 0; k < 60; k++) { c.fillStyle = 'rgba(70,66,56,.05)'; c.fillRect(R() * w, 0, 3 + R() * 8, h * (.2 + R() * .6)); }
  });
}
/* el mural de la carrera 20: manos con café, mulas y nevado sobre naranja y amarillo */
const tMulas = () => tex(2048, 200, (c, w, h) => { const R = sem(3), K = ['#f08c1e', '#f7b523', '#e76f3c', '#f4a01c', '#d9657a']; for (let k = 0; k < 14; k++) { const x = w * k / 14; c.fillStyle = K[k % 5]; c.beginPath(); c.moveTo(x - 40, h); c.lineTo(x + 100, 0); c.lineTo(x + 260, 0); c.lineTo(x + 150, h); c.fill(); }
  c.fillStyle = '#e6d5e6'; c.beginPath(); c.moveTo(520, 120); c.lineTo(620, 40); c.lineTo(680, 70); c.lineTo(740, 26); c.lineTo(860, 120); c.fill();
  const mula = (x, s) => { c.fillStyle = '#4a4690'; c.beginPath(); c.ellipse(x, 118, 62 * s, 34 * s, 0, 0, 7); c.fill(); for (const d of [-46, -28, 26, 44]) c.fillRect(x + d * s, 124, 11 * s, 74 * s); c.beginPath(); c.moveTo(x + 40 * s, 106); c.lineTo(x + 76 * s, 48); c.lineTo(x + 112 * s, 66); c.lineTo(x + 116 * s, 84); c.lineTo(x + 84 * s, 88); c.lineTo(x + 62 * s, 130); c.fill(); for (const d of [74, 86]) { c.beginPath(); c.moveTo(x + d * s, 56); c.lineTo(x + (d + 3) * s, 26); c.lineTo(x + (d + 11) * s, 56); c.fill(); } c.fillStyle = '#c9a25a'; c.fillRect(x - 36 * s, 72, 52 * s, 34 * s); c.fillStyle = '#8f8bd0'; c.fillRect(x - 40 * s, 104, 60 * s, 4); };
  for (let k = 0; k < 5; k++) mula(960 + k * 190, .95 + (k % 2) * .12); for (let k = 0; k < 46; k++) { const x = 40 + R() * 440, y = 20 + R() * 160; c.save(); c.translate(x, y); c.rotate(R() * 6); c.fillStyle = k % 2 ? '#2f8a3c' : '#56b04a'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(26, -16, 54, 0); c.quadraticCurveTo(26, 16, 0, 0); c.fill(); c.restore(); if (k % 3 === 0) { c.fillStyle = '#d3281e'; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); } } });

/* ───────── piezas ───────── */
let MAT = null;
function materiales() {
  if (MAT) return MAT; const std = o => new THREE.MeshStandardMaterial(o), noche = (m, k, c, t) => { m.emissive = new THREE.Color(c); if (t) m.emissiveMap = t; m.emissiveIntensity = 0; m.userData.night = k; TRK.nightMats = (TRK.nightMats || []).concat(m); return m; }, th = tHojas(), ta = tChapa(), tc = tConc();
  return MAT = { verde: noche(std({ map: th, roughness: .5, metalness: .25, side: THREE.DoubleSide }), .16, 0xd8ffe8, th), chapa: noche(std({ map: ta, roughness: .42, metalness: .4, side: THREE.DoubleSide }), .1, 0xffeed6, ta), conc: noche(std({ map: tc, roughness: .92 }), .1, 0xffe6c4, tc), adoq: std({ map: tAdoquin(), roughness: .95 }), acero: noche(std({ color: 0x33383d, roughness: .5, metalness: .6 }), .08, 0x4a4f55), gris: std({ color: 0x99a2a7, roughness: .4, metalness: .6 }), claro: noche(std({ color: 0xd5dadb, roughness: .55, metalness: .15 }), .14, 0xffeed6), negro: std({ color: 0x1b1d1f, roughness: .9 }), rojo: noche(std({ color: 0xb3221c, roughness: .45, metalness: .3 }), .2, 0xb3221c), amar: std({ color: 0xe9b51d, roughness: .55 }), vid: noche(std({ color: 0x35444d, roughness: .08, metalness: .55, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false }), .5, 0xffdfa8), soff: noche(std({ color: 0x8b8e8d, roughness: .9, side: THREE.DoubleSide }), .16, 0xffeed6), hoja: std({ color: 0x3f7a34, roughness: 1 }), flor: std({ color: 0xc8323a, roughness: 1 }), tactil: std({ color: 0xd8a02a, roughness: .9 }), std, noche };
}
class Pieza {
  constructor(g) { this.g = g; this.T = new THREE.Group(); this.G = new Map(); this.M = materiales(); }
  geo(m) { return this.G.get(m) || this.G.set(m, new Geo()).get(m); }
  add(ge, m, x, y, z) { const o = new THREE.Mesh(ge, m); o.position.set(x, z, -y); o.castShadow = o.receiveShadow = true; this.T.add(o); return o; }
  caja(p, z0, z1, sx, sy, yaw, m) { const ge = new THREE.BoxGeometry(sx, z1 - z0, sy), A = ge.attributes.uv.array, f = m === this.M.conc || m === this.M.chapa ? Math.max(sx, sy, z1 - z0) / 5 : 1; for (let i = 0; i < A.length; i++) A[i] *= f; const o = this.add(ge, m, p[0], p[1], (z0 + z1) / 2); o.rotation.y = yaw; return o; }
  col(p, z0, z1, r, m = this.M.conc, n = 20, r2 = r) { const ge = new THREE.CylinderGeometry(r2, r, z1 - z0, n), A = ge.attributes.uv.array; for (let i = 0; i < A.length; i += 2) { A[i] *= r * 1.4; A[i + 1] *= (z1 - z0) / 5; } return this.add(ge, m, p[0], p[1], (z0 + z1) / 2); }
  viga(p, z0, q, z1, w, h, m) { const D = new THREE.Vector3(q[0] - p[0], z1 - z0, -(q[1] - p[1])), l = D.length(), o = this.add(new THREE.BoxGeometry(l, h, w), m, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (z0 + z1) / 2); D.normalize(); const Y = new THREE.Vector3(0, 1, 0).addScaledVector(D, -D.y).normalize(), Z = new THREE.Vector3().crossVectors(D, Y); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(D, Y, Z)); return o; }
  /* muro de p a q con su contorno y sus vacíos en (d, z), d desde p y z absoluta; el grueso queda hacia dentro (a la izquierda). `f` da las coordenadas de textura */
  muro(p, q, borde, huecos, m, gr = .25, f = (d, z) => [d / 5, z / 5]) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), s = new THREE.Shape(borde.map(e => new THREE.Vector2(e[0], e[1]))); for (const H of huecos || []) s.holes.push(new THREE.Path(H.map(e => new THREE.Vector2(e[0], e[1])))); const ge = new THREE.ExtrudeGeometry(s, { depth: gr, bevelEnabled: false }), P = ge.attributes.position.array, U = ge.attributes.uv.array; for (let i = 0; i < U.length / 2; i++) { const u = f(P[i * 3], P[i * 3 + 1]); U[i * 2] = u[0]; U[i * 2 + 1] = u[1]; } const o = this.add(ge, m, p[0], p[1], 0); o.rotation.y = Math.atan2(q[1] - p[1], q[0] - p[0]); o.translateZ(-gr); return l; }
  liso(p, q, z0, z1, m, gr, f, huecos) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return this.muro(p, q, [[0, z0], [l, z0], [l, z1], [0, z1]], huecos, m, gr, f); }
  plano(P, z, arriba, m) { this.geo(m).poly(P, z, arriba); }
  baranda(p, q, z, m = this.M.acero, h = 1.05, z2 = z) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / 1.5)); for (const k of [.5, 1]) this.viga(p, z + h * k, q, z2 + h * k, .05, .05, m); for (let k = 0; k <= n; k++) { const c = mixp(p, q, k / n), zz = lerp(z, z2, k / n); this.caja(c, zz, zz + h, .05, .05, 0, m); } }
  fin() { for (const [m, G] of this.G) if (G.idx.length) { const o = G.mesh(m, m !== this.M.vid); if (m === this.M.vid) o.renderOrder = 4; this.g.add(o); } this.g.add(mergeStatic(this.T)); }
}
/* bahía del cable: dos costados de lámina acanalada, techo, estructura negra por debajo, ruedas de lanzado y el machón de la punta, que se angosta y remata en tubo de acero.
   (x, y) es donde el eje cruza el borde de la planta y (nx, ny), hacia fuera; va de −den a +fue */
function bahia(K, [x, y, nx, ny], den, fue, zf, o = {}) {
  const M = K.M, zc = zf + 4.8, ab = (a, b) => [x + nx * a - ny * b, y + ny * a + nx * b], BB = o.ancho || 4.7, z1 = zc + (o.baja ?? .1), z2 = zc + (o.alta ?? 3.4), ya = Math.atan2(ny, nx), f = (d, z) => [d / 3.2, z / 3.2], v = (a, b, z, a2, b2, zz, w, h, m = M.acero) => K.viga(ab(a, b), z, ab(a2, b2), zz, w, h, m);
  K.liso(ab(-den, -BB), ab(fue, -BB), z1, z2, M.chapa, .14, f); K.liso(ab(fue, BB), ab(-den, BB), z1, z2, M.chapa, .14, f);
  K.plano([ab(-den, -BB), ab(fue, -BB), ab(fue, BB), ab(-den, BB)], z2 + .02, true, M.chapa); K.plano([ab(-den, -BB), ab(fue, -BB), ab(fue, BB), ab(-den, BB)], z2 - .1, false, M.acero);
  for (const b of [-BB + .25, -1.35, 1.35, BB - .25]) for (const z of Math.abs(b) > 3 ? [z1 + .15, z2 - .3] : [zc + .95, zc + 1.6]) v(-den, b, z, fue - .05, b, z, .18, .24);
  for (let a = fue - .2; a > -den; a -= 2.1) { v(a, -BB + .2, zc + 1.25, a, BB - .2, zc + 1.25, .14, .22); v(a, -BB + .2, z2 - .3, a, BB - .2, z2 - .3, .12, .2); if (a - 2.1 > -den) { v(a, -1.3, zc + 1.2, a - 2.1, 1.3, zc + 1.2, .08, .1); for (const s of [-1, 1]) v(a, s * (BB - .22), z1 + .2, a - 2.1, s * (BB - .22), z2 - .4, .08, .1); } }
  for (const b of [-2.55, 2.55]) for (let a = fue - .5; a > -den; a -= .56) { const w = K.col(ab(a, b), 0, .16, .23, M.negro, 10); w.position.y = zc + .55; w.rotation.set(Math.PI / 2, 0, ya, 'YXZ'); w.rotation.set(0, 0, 0); w.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ya).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2)); }
  v(-den, 0, zc + 1.85, fue - .8, 0, zc + 1.85, 1.6, .7);
  /* plataforma ochavada de mantenimiento, con su baranda, bajo la punta */
  { const a0 = fue - .3, L = [[a0, -3.9], [a0 + 1.6, -2.3], [a0 + 1.6, 2.3], [a0, 3.9]]; for (let k = 0; k < 3; k++) { K.baranda(ab(...L[k]), ab(...L[k + 1]), zc + 1.4, M.gris); v(...L[k], zc + 1.35, ...L[k + 1], zc + 1.35, .2, .2); } }
  const m = ab(fue - 1.5, 0), g0 = gz(m[0], m[1]) - 1.2, zt = zf - .4;
  { const ge = new THREE.CylinderGeometry(1, 1.32, zt - g0, 4, 1).rotateY(Math.PI / 4), A = ge.attributes.uv.array; for (let i = 0; i < A.length; i += 2) { A[i] *= 2; A[i + 1] *= (zt - g0) / 5; } const f2 = ge.toNonIndexed(); f2.computeVertexNormals(); const c = K.add(f2, M.conc, m[0], m[1], (g0 + zt) / 2); c.rotation.y = ya; c.scale.set(o.machon || 1.35, 1, 1.05); }
  K.col(m, zt, zc + 1.2, .4, M.gris, 20); K.col(m, zt, zt + .18, .72, M.gris, 20); v(fue - 1.5, -BB + .3, zc + .95, fue - 1.5, BB - .3, zc + .95, .36, .5);
}
/* borde de la lengua del andén, bajo la bahía: canto y baranda de vidrio, con el paso de las cabinas libre */
function borde(K, IN, dEje, p, q, zf, m) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / .8)), yw = Math.atan2(q[1] - p[1], q[0] - p[0]); K.liso(p, q, zf - 1.1, zf - .02, m, .25); for (let k = 0; k < n; k++) { const a = mixp(p, q, k / n), b = mixp(p, q, (k + 1) / n), c = mixp(p, q, (k + .5) / n); if (dEje(c[0], c[1]) < 4.3 && Math.abs(dEje(p[0], p[1]) - dEje(q[0], q[1])) < 3) continue; IN.Q.vidrio.wall(a, b, zf, zf + 1.15, 0, 0, 1, 1); IN.Q.acero.box(c[0], c[1], zf + 1.15, l / n + .04, .07, .06, yw); IN.Q.acero.box(a[0], a[1], zf + .58, .06, .06, 1.16, yw); } }
/* escalera recta maciza: sube n peldaños desde p en la dirección (dx, dy) */
function escalera(K, p, dx, dy, w, z0, z1, hu, m, pas = true) { const n = Math.max(2, Math.ceil((z1 - z0) / .172)), h = (z1 - z0) / n, yw = Math.atan2(dy, dx); for (let k = 1; k < n; k++) K.caja([p[0] + dx * hu * (k - .5), p[1] + dy * hu * (k - .5)], z0 + h * k - Math.min(.5, h * k + .3), z0 + h * k, hu + .03, w, yw, m); const L = hu * (n - 1); if (pas) for (const s of [-1, 1]) { const o = [-dy * s * (w / 2 + .06), dx * s * (w / 2 + .06)]; K.baranda([p[0] + o[0], p[1] + o[1]], [p[0] + o[0] + dx * L, p[1] + o[1] + dy * L], z0 + .05, K.M.acero, 1, z1 - .05); } return L; }
const F = '"Barlow Condensed","Arial Narrow",sans-serif';
/* rótulo de la estación, pequeño, junto a la entrada */
function rotulo(K, n, p, q, z, alto = .7) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = tex(1024, Math.round(1024 * alto / l), (c, w, h) => { c.fillStyle = '#0f6b3c'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${h * .62}px ` + F; c.fillText(n, w / 2, h * .54, w - 40); }), G = new Geo(); G.wall(p, q, z, z + alto, 0, 0, 1, 1); K.g.add(G.mesh(K.M.noche(K.M.std({ map: t, roughness: .5 }), .7, 0xffffff, t), false)); }
const jardin = (K, p, z, sx, sy, yw, rosas) => { K.caja(p, z, z + .55, sx, sy, yw, K.M.conc); K.caja(p, z + .5, z + .82, sx - .25, sy - .25, yw, K.M.hoja); if (rosas) for (let k = 0; k < sx * 3; k++) { const d = -sx / 2 + .3 + (k + .5) * (sx - .6) / (sx * 3 | 0 || 1); if (d < sx / 2 - .2) K.caja([p[0] + Math.cos(yw) * d, p[1] + Math.sin(yw) * d], z + .8, z + .93, .16, sy * .6, yw, K.M.flor); } };

/* ───────── Terminal ───────── */
function terminal(K, IN, zf, H) {
  const M = K.M, G = 1396.9, zt = zf + 11, f = (d, z) => [d / 13, z / 13], u = off => (d, z) => [(d + off) / 13, z / 13], ZA = G + 4.7;
  /* bloque alto: contorno del cuerpo, sin las dos lenguas del cable */
  const S = [[3083.1, 2256.5], [3083.1, 2254.2], [3089.2, 2254.2], [3089, 2251.8], [3104, 2251.3], [3105.2, 2253.6], [3111, 2262.2], [3111.6, 2263.6], [3110.3, 2264.7], [3113.5, 2270.5], [3102.7, 2275.4], [3101.6, 2273.9], [3095.4, 2276], [3086.8, 2270.5], [3084.3, 2269], [3083.5, 2263.6]]; let c = 0;
  for (let k = 0; k < S.length; k++) { const a = S[k], b = S[(k + 1) % S.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), norte = (a[1] + b[1]) / 2 > 2260, boca = k === 5 || k === 12, off = c; c += l;
    if (boca) { K.liso(a, b, zf + 7.4, zt, M.verde, .2, u(off)); K.liso(a, b, zf - 10, zf - .7, M.verde, .2, u(off)); continue; }   /* por aquí sale el cable, bajo la bahía */
    if (k === 15) { K.liso(a, b, zf + 4.4, zt, M.verde, .2, u(off)); continue; }   /* contra el cuerpo bajo */
    if (k === 3) { /* la fachada de la carrera 21: el forro termina sobre el zócalo y a la derecha baja en diagonal */ K.muro(a, b, [[0, ZA], [9.4, ZA], [12.2, ZA - 2.3], [l, ZA - 2.3], [l, zt], [0, zt]], null, M.verde, .2, u(off)); continue; }
    K.liso(a, b, norte ? zf - 9.5 : ZA - (k < 3 ? 0 : k === 4 ? 9 : 2.3), zt, M.verde, .2, u(off)); }
  K.plano(S, zt - .3, true, M.conc); K.plano(S, zf + 6.98, true, M.conc); K.plano(S, ZA + .05, false, M.soff);
  /* el cuerpo de la escalera, que resalta sobre la fachada y baja hacia el oriente */
  { const p = [3091.6, 2250.75], q = [3109.4, 2250.1], z = (y) => G + (560 - y) / 25.5, L = [[0, z(322)], [5.4, z(322)], [9.6, z(368)], [14.6, z(420)], [17.4, z(420)], [17, z(318)], [12, z(300)], [5.6, z(230)], [0, z(230)]]; K.muro(p, q, L, null, M.verde, 1.1, (d, z) => [d / 9, z / 9 + .3]);
    const a = Math.atan2(q[1] - p[1], q[0] - p[0]), at = d => [p[0] + Math.cos(a) * d - Math.sin(a) * .6, p[1] + Math.sin(a) * d + Math.cos(a) * .6]; K.viga(at(.2), z(322) - .05, at(5.4), z(322) - .05, 1, .1, M.negro); }
  /* zócalo de concreto con la puerta, su dintel de vidrio y el tramo de bloque */
  { const a = [3083.4, 2254.5], b = [3089.3, 2254.5], c0 = [3089.3, 2252.1], d0 = [3103.9, 2251.6], e0 = [3105, 2254], zb = G - 4.5; K.liso(a, b, zb, ZA + .1, M.conc, .3); K.liso(b, c0, zb, ZA + .1, M.conc, .3); const l = Math.hypot(d0[0] - c0[0], d0[1] - c0[1]), g = gz(3096.4, 2251.2) - .05; K.muro(c0, d0, [[0, zb], [5.5, zb], [5.5, g + 3.9], [8.9, g + 3.9], [8.9, zb], [l, zb], [l, ZA + .1], [0, ZA + .1]], null, M.conc, .3); K.liso(d0, e0, zb, ZA + .1, M.conc, .3); const y0 = mixp(c0, d0, 5.5 / l), y1 = mixp(c0, d0, 8.9 / l); K.geo(M.vid).wall(y0, y1, g + 2.75, g + 3.9, 0, 0, 1, 1); K.viga(y0, g + 2.7, y1, g + 2.7, .2, .12, M.gris);
    K.liso([3083.4, 2263.3], a, G - 12, ZA + .1, M.conc, .3); rotulo(K, 'MEGACABLE · ESTACIÓN TERMINAL', [3092.6, 2251.6], [3099.2, 2251.35], g + 4.05, .55);
    /* piso de la entrada: vuela sobre la ladera y se junta con el andén de la carrera 21 */
    K.plano([[3089.4, 2252], [3089.4, 2249.4], [3104, 2249.4], [3104, 2258], [3089.4, 2258]], g + .06, true, M.adoq); K.liso([3104, 2258], [3089.4, 2258], G - 8, g + 3.9, M.conc, .3); }
  /* cuerpo bajo, al que llega la pasarela del terminal por el occidente */
  { const L = [[3074.5, 2257.2], [3083.1, 2256.5], [3083.5, 2263.6], [3075.2, 2264.6]], a = L[3], b = L[0], l = Math.hypot(a[0] - b[0], a[1] - b[1]), z0 = p => gz(p[0], p[1]) - 1.5, zt2 = zf + 4.4; K.liso(L[0], L[1], z0(L[1]) - 1, zt2, M.verde, .2, f); K.liso(L[2], L[3], z0(L[2]) - 3, zt2, M.verde, .2, f); const zb = Math.min(z0(a), z0(b)); K.muro(a, b, [[0, zb], [l, zb], [l, zt2], [0, zt2]], [[[2.6, zf - .02], [l - .25, zf - .02], [l - .25, zf + 3.1], [2.6, zf + 3.1]]], M.verde, .2, f); K.plano(L, zt2 - .15, true, M.conc); }
  /* por la carrera 20: machones de concreto y la ladera con su muro pintado */
  for (const [x, y] of [[3087.4, 2270], [3096, 2274.6], [3103, 2273.6], [3112, 2269.6]]) { const g = gz(x, y) - 1.5; K.caja([x, y], g, zf - 9.3, 2.6, 1.7, -.42, M.conc); }
  { K.liso([3110.6, 2264.9], [3112.6, 2269], G - 22, zf - 9.4, M.conc, .3); K.liso([3101.4, 2273], [3095.6, 2275], G - 24, zf - 9.4, M.conc, .3); }
  { const Q = [[3091, 2275.4], [3100, 2272.6], [3110, 2269.4], [3120, 2266.2], [3130, 2263.2], [3140, 2260.2]], m = M.std({ map: tMulas(), roughness: .85 }), G2 = new Geo(), n = Q.length - 1; for (let k = 0; k < n; k++) { const a = Q[k + 1], b = Q[k], za = gz(a[0], a[1] + 1.5), zb = gz(b[0], b[1] + 1.5); G2.quad([a[0], a[1], za - .3], [b[0], b[1], zb - .3], [b[0], b[1], zb + 2.8], [a[0], a[1], za + 2.8], 1 - (k + 1) / n, 0, 1 - k / n, 1); K.viga(a, za + 2.85, b, zb + 2.85, .35, .16, M.conc); K.viga([a[0], a[1] - .2], za + 1.3, [b[0], b[1] - .2], zb + 1.3, .28, 3, M.conc); } K.g.add(G2.mesh(m, false)); }
  /* baranda amarilla de la carrera 21 */
  K.baranda([3104.4, 2249.2], [3112, 2246.6], gz(3108, 2248) + .1, M.amar, 1.1); K.baranda([3112, 2246.6], [3121, 2242.4], gz(3112, 2247) + .1, M.amar, 1.1, gz(3121, 2243) + .1);
  for (const q of H.cruces(T)) bahia(K, q, 7.5, 3.4, zf, { machon: 1.6 });
  const LEN = new Set([5, 6, 7, 14, 15, 16, 17]), P = T; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length]; if (LEN.has(k)) borde(K, IN, H.dEje, a, b, zf, M.verde); else if (k < 20) H.forro(IN, a, b, zf, zf + 7); }
  { const L = [[3074.5, 2257.2], [3083.1, 2256.5], [3083.5, 2263.6], [3075.2, 2264.6]]; H.forro(IN, L[0], L[1], zf, zf + 4.2); H.forro(IN, L[2], L[3], zf, zf + 4.2); }
  { IN.Q.techo.poly(S, zf + 6.65, false); IN.Q.techo.poly([[3074.5, 2257.2], [3083.1, 2256.5], [3083.5, 2263.6], [3075.2, 2264.6]], zf + 4, false); IN.Q.muro.wall([3083.5, 2263.6], [3083.1, 2256.5], zf + 4, zf + 6.65, 0, 0, 1, 1); H.luces(IN, S, zf + 6.6); H.luces(IN, [[3074.5, 2257.2], [3083.1, 2256.5], [3083.5, 2263.6], [3075.2, 2264.6]], zf + 3.95); }
  H.canto(K, T, zf, M.conc); H.plano(IN, 3091.6, 2254, zf + 3.6, .02, 1);
  return H.ascensor(IN, 3096.6, 2253.2, 1, 0, zf);
}

/* ───────── Universidad (La Julita) ───────── */
function universidad(K, IN, zf, H) {
  const M = K.M, zt = zf + 7, S = [J[0], J[1], J[2], J[3], [3810.9, 1932.5], J[8], J[9], J[10], J[13]], U = [.8934, -.4493], V = [.4493, .8934], uv = (u, v) => [J[0][0] + U[0] * u + V[0] * v, J[0][1] + U[1] * u + V[1] * v], yw = Math.atan2(U[1], U[0]);
  /* cubierta gris clara de una sola agua, casi plana, con alero y cenefa */
  { const A = offset(S, 1.3), n = A.length; K.plano(A, zt + .75, true, M.chapa); K.plano(A, zt + .02, false, M.soff); for (let k = 0; k < n; k++) K.liso(A[k], A[(k + 1) % n], zt, zt + .85, M.claro, .15); for (let v = 4; v < 38; v += 8) for (const u of [8, 26]) { const p = uv(u, v); if (H.dentro(S, p[0], p[1])) K.caja(p, zt + .75, zt + 1.25, 5, 1.3, yw, M.gris); } }
  /* fachadas: canto de concreto, antepecho claro, ventana corrida y persiana de lamas verticales; en el garaje, solo lamas */
  for (let k = 0; k < S.length; k++) { const a = S[k], b = S[(k + 1) % S.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ex = (b[0] - a[0]) / l, ey = (b[1] - a[1]) / l, yk = Math.atan2(ey, ex); if (k === 7 || k === 3) { K.liso(a, b, zf + 5.2, zt, M.claro, .2); continue; }
    const garaje = k < 2, puerta = k === 8;
    if (puerta) { K.muro(a, b, [[0, zf - .9], [l, zf - .9], [l, zf + 1.05], [2.9, zf + 1.05], [2.9, zf], [.3, zf], [.3, zf + 1.05], [0, zf + 1.05]], null, M.claro, .2); } else K.liso(a, b, zf - .9, zf + 1.05, M.claro, .2);
    K.liso(a, b, zf + 3.1, zt, M.claro, .2);
    const m = Math.round(l / (garaje ? .55 : 1.1)); for (let q = 0; q <= m; q++) { const d = l * q / m; if (puerta && d > .4 && d < 2.8) continue; const p = [a[0] + ex * d + ey * .16, a[1] + ey * d - ex * .16]; K.caja(p, garaje ? zf + 1.05 : zf + 3.2, zt - .1, .07, .26, yk, garaje && q % 5 === 0 ? M.verde : M.gris); } }
  /* columnas redondas y vigas postensadas; la ladera cae siete metros hacia el oriente */
  for (let v = 1.6; v < 42; v += 7.6) { let a = null, b = null; for (let u = 1.4; u < 40; u += 7.2) { const p = uv(u, v); if (!H.dentro(J, p[0], p[1])) continue; K.col(p, gz(p[0], p[1]) - 1.5, zf - .75, .5); a = a || p; b = p; } if (a && a !== b) K.viga(a, zf - 1.15, b, zf - 1.15, .6, .8, M.conc); }
  H.canto(K, J, zf, M.conc);
  /* las cabinas guardadas, colgadas de las vigas metálicas en dos filas */
  { const C = [], zc = zf + 4.8; for (const v of [2.6, 5.6]) { K.viga(uv(6.2, v), zc + .2, uv(37.6, v), zc + .2, .2, .3, M.acero); for (let u = 8; u < 37; u += 2.75) C.push(uv(u, v)); } for (let u = 7; u < 38; u += 6) K.viga(uv(u, .3), zc + .55, uv(u, 11), zc + .55, .22, .4, M.acero);
    const im = new THREE.InstancedMesh(cabinaLejos(), M.std({ vertexColors: true, roughness: .38, metalness: .25 }), C.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yw); C.forEach((p, i) => im.setMatrixAt(i, m4.compose(new THREE.Vector3(p[0], zc + .03, -p[1]), q, new THREE.Vector3(1, 1, 1)))); im.castShadow = true; im.computeBoundingSphere(); K.g.add(im);
    /* reja baja que separa el garaje del andén */
    IN.Q.acero.box(...uv(21.5, 8.2), zf + 1.1, 32, .06, .06, yw); IN.Q.acero.box(...uv(21.5, 8.2), zf + .6, 32, .05, .05, yw); for (let u = 5.5; u <= 37.5; u += 2) { const p = uv(u, 8.2); IN.Q.acero.box(p[0], p[1], zf + .55, .06, .06, 1.1, yw); } }
  /* escalera de la entrada, pegada al costado occidental: sube hacia el norte y llega a un rellano con su puerta */
  { const a = J[0], d = [(J[13][0] - a[0]) / 20.22, (J[13][1] - a[1]) / 20.22], o = [-d[1], d[0]], at = (s, w) => [a[0] + d[0] * s + o[0] * w, a[1] + d[1] * s + o[1] * w], n0 = 17.4, w = 1.75, zq = s => gz(...at(s, w)); let s0 = 8; for (let k = 0; k < 6; k++) s0 = n0 - .3 * (Math.ceil((zf - zq(s0)) / .172) - 1); escalera(K, at(s0, w), d[0], d[1], 2.6, zq(s0), zf, .3, M.conc); const ya = Math.atan2(d[1], d[0]);
    K.caja(at(n0 + 1.35, w - .05), zf - .4, zf, 2.7, 2.9, ya, M.conc); K.baranda(at(n0, w + 1.35), at(n0 + 2.7, w + 1.35), zf, M.acero); K.baranda(at(n0 + 2.7, w + 1.35), at(n0 + 2.7, .25), zf, M.acero); for (const s of [n0 + .4, n0 + 2.3]) K.col(at(s, w + 1), zq(s) - 1, zf - .35, .22); K.caja(at((s0 + n0) / 2 + 1, w), zt - 2.6, zt - 2.45, n0 - s0 + 4.6, 3.3, ya, M.chapa);
    rotulo(K, 'MEGACABLE · ESTACIÓN UNIVERSIDAD', at(15.8, .12), at(6.6, .12), zf + 4.4, .8); H._u = at(3.6, -1.35); H._e = [-d[0], -d[1]]; for (let i = -1; i < s0 + .4; i++) for (let j = 0; j < 4; j++) { const Q = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]].map(([a, b]) => { const p = at(a, b); return [p[0], p[1], gz(p[0], p[1]) + .07]; }); K.geo(M.adoq).quad(...Q, i / 4, j / 4, i / 4 + .25, j / 4 + .25); K.geo(M.adoq).quad(Q[3], Q[2], Q[1], Q[0], 0, 0, .25, .25); } }
  for (const q of H.cruces(J)) bahia(K, q, 9, 2.2, zf, { alta: 2.4 });
  const LEN = new Set([4, 5, 6, 10, 11, 12]); for (let k = 0; k < J.length; k++) { const a = J[k], b = J[(k + 1) % J.length]; if (LEN.has(k)) borde(K, IN, H.dEje, a, b, zf, M.conc); else if (k === 13) { const m = mixp(a, b, 2.95 / Math.hypot(b[0] - a[0], b[1] - a[1])); H.forro(IN, m, b, zf, zt); } else if (k > 1) H.forro(IN, a, b, zf, zt); }
  IN.Q.techo.poly(S, zt - .35, false); H.luces(IN, S, zt - .4); H.plano(IN, ...uv(24, 8.3), zf + 3.62, V[0], V[1]);
  return H.ascensor(IN, H._u[0], H._u[1], H._e[0], H._e[1], zf);
}

/* ───────── Las Brisas ───────── */
function brisas(K, IN, zf, H) {
  const M = K.M, G = ZB, z0 = G + 3.05, za = zf + 7, zb = zf + 10, top = p => lerp(za, zb, clamp((p[0] - 5436) / 34, 0, 1)), LS = Math.hypot(BSE[0] - BSO[0], BSE[1] - BSO[1]), LE = Math.hypot(BNE[0] - BSE[0], BNE[1] - BSE[1]), dS = Math.hypot(CS[0] - BSO[0], CS[1] - BSO[1]), dE = Math.hypot(CE[0] - BSE[0], CE[1] - BSE[1]), zp = zf + 3.6;
  const pinta = (i, l) => { const t = mural(i, l, zb - z0), m = M.noche(M.std({ map: t, roughness: .88 }), .22, 0xfff0d8, t); return [m, (d, z) => [d / l, (z - z0) / (zb - z0)]]; };
  { const [m, f] = pinta(0, LS); K.muro(BSO, BSE, [[0, z0], [dS, z0], [LS, zp], [LS, top(BSE)], [0, top(BSO)]], null, m, .3, f); }
  { const [m, f] = pinta(1, LE); K.muro(BSE, BNE, [[0, zp], [dE, z0], [LE, z0], [LE, top(BNE)], [0, top(BSE)]], null, m, .3, f); }
  { const l = Math.hypot(BNO[0] - BNE[0], BNO[1] - BNE[1]), [m, f] = pinta(2, l); K.muro(BNE, BNO, [[0, z0], [l, z0], [l, top(BNO)], [0, top(BNE)]], null, m, .3, f); K.liso(BNO, BO1, z0, top(BO1), m, .3, f); K.liso(BO2, BSO, z0, top(BO2), m, .3, f); K.liso(BO1, BO2, zf + 7, top(BO1), m, .3, f); }
  { const R = [BSO, BSE, BNE, BNO, BO1, BO2], g = K.geo(M.conc), n = g.pos.length / 3; g.poly(R, 0, true); for (let k = 0; k < R.length; k++) g.pos[(n + k) * 3 + 1] = top(R[k]) - .35; K.plano([BSO, CS, CE, BNE, BNO, BO1, BO2], z0 + .02, false, M.soff); }
  /* la punta que vuela: el plano inclinado de debajo */
  { const g = K.geo(M.soff), n = g.pos.length / 3; for (const [p, z] of [[CS, z0], [CE, z0], [BSE, zp]]) { g.pos.push(p[0], z + .03, -p[1]); g.uv.push(p[0] / 5, p[1] / 5); } g.idx.push(n, n + 1, n + 2, n, n + 2, n + 1); }
  /* primer piso: columnas de concreto, vidrieras retrasadas, control de acceso y taquilla */
  const su = [(BSE[0] - BSO[0]) / LS, (BSE[1] - BSO[1]) / LS], sv = [-su[1], su[0]], s = (u, v) => [BSO[0] + su[0] * u + sv[0] * v, BSO[1] + su[1] * u + sv[1] * v], ys = Math.atan2(su[1], su[0]), W0 = 1.05;
  for (const [u, v] of [[1, 1], [8, 1], [15, 1], [21, 1.2], [1, 10], [1, 19], [10, 19.4], [20, 19.6], [31.4, 19.6], [31.2, 14.4], [15, 10], [22, 15]]) K.caja(s(u, v), G - 1.5, zf - .7, .75, .55, ys, M.conc); K.caja(s(28.6, 4.4), G - .5, zf + 1.6, .8, .5, ys, M.conc);
  for (const [a, b] of [[s(2, 2.6), s(19.6, 2.6)], [s(19.6, 2.6), s(19.6, 9.4)], [s(2, 18.6), s(2, 2.6)]]) { K.geo(M.vid).wall(a, b, G, z0, 0, 0, 1, 1); const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 2.2); for (let k = 0; k <= n; k++) K.caja(mixp(a, b, k / n), G, z0, .09, .09, ys, M.acero); }
  K.liso(s(31.8, 18.6), s(2, 18.6), G, z0, M.conc, .25);
  K.caja(s(25.6, 16.9), G, G + 2.7, 5, 2.6, ys, M.claro); K.caja(s(25.6, 15.55), G + 1, G + 2.1, 3.8, .12, ys, M.vid); K.caja(s(25.6, 15.5), G + 2.2, G + 2.6, 4.4, .1, ys, M.rojo);
  for (let k = 0; k < 4; k++) K.caja(s(20.4 + k * 1.1, 8.8), G, G + 1.02, .22, 1.1, ys, M.gris);
  H.canto(K, B, zf, M.conc); K.plano([s(-9, -8.6), s(33.6, -8.6), s(33.6, 19.4), s(-3, 19.4), s(-3, 1), s(-9, 1)], G + .02, true, M.adoq);
  /* interior del andén: caja ciega con franja verde, y el muro de la punta */
  { const LEN = new Set([9, 10, 11]); for (let k = 0; k < B.length; k++) { const a = B[k], b = B[(k + 1) % B.length]; if (LEN.has(k)) { borde(K, IN, H.dEje, a, b, zf, M.conc); continue; } if (k >= 2 && k <= 4) { K.baranda(a, b, zf, M.acero); K.liso(a, b, zf - .75, zf, M.conc, .12); continue; } H.forro(IN, a, b, zf, zf + 7, true); if (k === 1 || k === 5) K.liso(a, b, zf - .75, zf + 6.7, M.claro, .1); } const a = B[2], b = B[5]; IN.Q.muro.wall(b, a, zf + 2.5, zf + 6.65, 0, 0, 1, 1); K.liso(a, b, zf + 2.5, zf + 6.7, M.claro, .1);
    const S = [BSO, CS, CE, BNE, BNO, BO1, BO2]; IN.Q.techo.poly(S, zf + 6.65, false); H.luces(IN, S, zf + 6.6); }
  /* escalera del vestíbulo al andén */
  { const u = (EU[0] + EU[1]) / 2, n = Math.ceil((zf - G) / .172), L = .3 * (n - 1); escalera(K, cv(u, EV - L), CV[0], CV[1], EU[1] - EU[0] - .2, G + .02, zf, .3, M.conc); }
  /* los tres tramos de escalera de la calle 14 Este, con sus jardineras */
  { const p = BSE, d = [(BNE[0] - p[0]) / LE, (BNE[1] - p[1]) / LE], o = [d[1], -d[0]], at = (a, w) => [p[0] + d[0] * a + o[0] * w, p[1] + d[1] * a + o[1] * w], n = 10, hu = .3; for (let i = 0; i < 3; i++) { const a = 2.2 + i * 4.2, w0 = 2.3, q = at(a, w0 + hu * n), zc = gz(...at(a, w0 + hu * n + .4)); escalera(K, q, -o[0], -o[1], 3.3, zc, G + .02, hu * n / Math.max(1, Math.ceil((G + .02 - zc) / .172) - 1), M.conc); if (i < 2) { const m = at(a + 2.1, w0 + hu * n / 2); K.caja(m, zc - .6, G - .5, hu * n, .6, Math.atan2(o[1], o[0]), M.conc); K.caja(m, G - .55, G - .15, hu * n - .4, .45, Math.atan2(o[1], o[0]), M.hoja); } }
    K.plano([at(-1, 0), at(-1, 2.35), at(15, 2.35), at(15, 0)], G + .03, true, M.adoq); K.liso(at(-1, 2.35), at(15, 2.35), G - 4, G + .01, M.conc, .25); K.liso(at(15, 2.35), at(15, 0), G - 4, G + .01, M.conc, .25); K.baranda(at(13.2, 2.25), at(15, 2.25), G); K.baranda(at(15, 2.25), at(15, 0), G); }
  /* explanada: franja táctil, bancas de cubo, jardineras con flores, alcorques con su arbolito y postes altos */
  { const t = K.geo(M.tactil), q = (a, b, c, d) => t.poly([s(a, b), s(c, b), s(c, d), s(a, d)], G + .035, true); q(-8, -4.2, 33, -3.85); q(24.4, -8.4, 24.75, -3.85); q(24.4, -3.85, 24.75, 8);
    for (const u of [5, 10.4, 16.4]) jardin(K, s(u, 1.5), G, 3.4, 1.1, ys, true); for (const u of [7.4, 8.1, 8.8, 13, 13.7]) K.caja(s(u, 1.4), G, G + .45, .5, .5, ys, M.conc); for (const u of [-5, 3, 11, 19]) { const p = s(u, -6.4); K.caja(p, G, G + .14, 1.7, 1.7, ys, M.conc); K.caja(p, G + .1, G + .17, 1.4, 1.4, ys, M.hoja); }
    for (const u of [-1, 14.4, 28.6]) { const p = s(u, -5.6); K.col(p, G, G + 8.2, .1, M.gris, 10, .06); K.viga(p, G + 8.2, s(u, -4.2), G + 8.5, .08, .08, M.gris); K.caja(s(u, -3.9), G + 8.42, G + 8.54, .3, .7, ys, M.claro); } }
  rotulo(K, 'MEGACABLE · LAS BRISAS', s(20, .42), s(24.6, .42), G + 2.5, .5);
  const [cr] = H.cruces(B); bahia(K, cr, 11, 6, zf, { baja: -1, alta: 2.1, machon: 1.2 }); { const p = [cr[0] - cr[2] * 5, cr[1] - cr[3] * 5]; K.col(p, G - 2, zf - .7, .7); }
  /* polea de retorno, al fondo, con su viga */
  { const c = H.fin, y = zf + 4.8, w = (ge, m, h = 0, r = 0) => { const o = K.add(ge, m, c[0], c[1], y + h); o.rotation.y = r; return o; }; w(new THREE.TorusGeometry(2.72, .11, 8, 48).rotateX(Math.PI / 2), M.rojo); for (let k = 0; k < 3; k++) w(new THREE.BoxGeometry(5.3, .14, .4), M.rojo, 0, k * Math.PI / 3); w(new THREE.CylinderGeometry(.5, .5, .4, 20), M.rojo); w(new THREE.CylinderGeometry(.28, .28, 1.9, 14), M.gris, .95); K.viga([c[0] - 4, c[1] + 1.9], y + 1.6, [c[0] + 4, c[1] - 1.9], y + 1.6, .6, .5, M.acero); }
  H.plano(IN, ...s(7, .5), zf + 3.6, sv[0], sv[1]);
  const A = cv(12.2, 3.2); return H.ascensor(IN, A[0], A[1], CU[0], CU[1], zf);
}
export function estacion(g, IN, n, zf, H) { const K = new Pieza(g), r = ({ Terminal: terminal, UTP: universidad, 'Las Brisas': brisas })[n](K, IN, zf, H); K.fin(); return r; }
