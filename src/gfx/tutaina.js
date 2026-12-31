/* ───────── Discoteca Tutaina (Pereira) ─────────
   Tutaina Eje Cafetero, avenida Circunvalar con calle 1, donde antes quedaba la Cantina 1810. El lote estaba vacío y el relieve de radar dejaba
   ese final de la avenida entre 2 y 6 m por debajo de su cota.

   · Cotas de la avenida, de las calles y de las cubiertas: IGAC 1:1.000. Planta: foto aérea. Frente y esquina oriental: Street View de enero de
     2026; calle 1 y respaldo: Street View de febrero de 2024. Aviso de noche, tarima y salón: fotos públicas del lugar (2025 y 2026).
   · Afuera: la terraza de la esquina con su antepecho negro, vidrio y lenguas de suegra; las letras doradas sobre la cornisa con la cortina de
     bombillos; la caja gris en voladizo con su antena y la valla; el tejadillo café y la puerta dorada; la terraza de tablilla de Don Ángel; y,
     por la calle 2 Este y la carrera 12, la caja azul de la cantina con sus arcos crema, portones de madera y faroles sobre un zócalo de piedra.
   · Adentro (se entra por la terraza o por la puerta dorada): piso de baldosa geométrica, tarima con pantalla gigante, corona de neón, cabina,
     cerchas con aros de luz, mesas, reservados, la barra y el balcón de balaustres con sus arcos, al que se sube por la escalera.

   Las letras, la corona y el cartel de la valla son dibujo propio, parecido al del sitio, no el logotipo. Aproximado: el reparto del salón y su
   tamaño, el cruce de la carrera 12 con la calle 1 (cota estimada) y los costados que solo se ven en fotos de 2024. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, M as META, gz } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { box, cyl, beam } from './victoria.js';
import { Obra, Mascara, rnd, dentro, dlinea, suelo } from './bloques.js';
import { Lienzo, PALO } from './coomnes.js';
import { gente } from './arboledacomun.js';
import { kit, planta, rep, sm, ruido } from './plazasol.js';

export const TUTA = { ready: false, group: null, tri: 0 };

/* ───────── ejes: u a lo largo del frente (de la calle 1 a la 2 Este), v hacia el fondo; u = 0, v = 0 en la esquina de la terraza ───────── */
const C0 = [4641.2, 2848.6], DU = [.99863, -.05234], DV = [.05234, .99863], NU = [-DU[0], -DU[1]], NV = [-DV[0], -DV[1]];
const P = (u, v) => [C0[0] + DU[0] * u + DV[0] * v, C0[1] + DU[1] * u + DV[1] * v], PL = Q => Q.map(q => P(q[0], q[1]));
const ZP = 1459.7, TB = ZP + 8.1, VH = 7, VF = 31.5, E = v => 35.4 - Math.max(0, v - VH) * .1306;   /* piso, coronación, frente y fondo del salón, y su muro oriental */
const PLANTA = [[0, 0], [34, 0], [36, 2], [35.4, VH], [E(VF), VF], [0, VF]];

/* ───────── el suelo: lo que hay que subir el relieve en cada punto con cota conocida; entre ellos se interpola y hacia los bordes se apaga ───────── */
const COTAS = [[4606, 2838, 60.3], [4623, 2849, 60], [4640, 2838, 59.5], [4640, 2847, 59.4], [4653, 2838, 58.9], [4653, 2847, 58.9], [4667, 2838, 58.1], [4668, 2847, 57.7], [4680, 2836, 57.2], [4680, 2847, 56.8], [4695, 2832, 57.1], [4705, 2820, 55.8], [4717, 2810, 54.6],
  [4693, 2846, 56.7], [4692, 2856, 55.8], [4679, 2863, 54.4], [4691, 2866, 53.3], [4678, 2880, 51.8], [4690, 2880, 51.4], [4690, 2892, 50.1], [4688, 2908, 47.7], [4688, 2922, 45.3], [4685, 2948, 42], [4700, 2857, 51.1], [4705, 2879, 48.6], [4697, 2910, 48.3],
  [4636, 2856, 59.4], [4637, 2868, 58], [4638, 2880, 56.4], [4639, 2891, 55], [4655, 2891, 53.4], [4670, 2889, 51.9], [4620, 2858, 60.2], [4618, 2895, 56.6], [4638, 2829, 59.9], [4660, 2830, 58.6], [4678, 2826, 57.4], [4655, 2815, 61], [4685, 2809, 58.9]];
const PAD = { x0: 4584, y0: 2790, x1: 4745, y1: 2972 }; let DIF = null;
function sube(x, y, z) {
  const k = sm(Math.min(x - PAD.x0, PAD.x1 - x, y - PAD.y0, PAD.y1 - y) / 26); if (k <= 0) return 0;
  let s = .0000012, t = 0; for (const c of DIF) { const d = (x - c[0]) ** 2 + (y - c[1]) ** 2 + 6, w = 1 / (d * d); s += w; t += w * c[2]; } return t / s * k;
}
let midiendo = false;
const sub = (x, y, z) => { if (midiendo) return z; if (!DIF) { midiendo = true; DIF = COTAS.map(c => [c[0], c[1], 1400 + c[2] - gz(c[0], c[1])]); midiendo = false; } return z + sube(x, y, z); };
export function padTutaina() {
  const L = PL(PLANTA);
  const pad = Object.assign({ calles: true, top: sub, cut: (x, y, z) => { const t = sub(x, y, z); return dentro(x, y, L) ? Math.min(t, ZP) - .7 * sm(dlinea(x, y, L, true) / .8) : t; } }, PAD);
  (W.pads = W.pads || []).push(pad); TUTA.pad = pad;
}

/* ───────── antes de levantar la ciudad ───────── */
/* la manzana hasta el eje de las calles: sus andenes los pone este módulo */
const EJE = [[4601.3, 2840], [4620, 2839.1], [4634, 2838], [4650, 2836], [4680, 2833.6]], MANZ = [[4634.6, 2837.2], [4650, 2835], [4688, 2832], [4685.2, 2880], [4684.8, 2889], [4638.4, 2893], [4637.2, 2880]], ARB = { arboles: 0 };
function norte(d, x0, x1, paso) {   /* paralela al eje de la avenida, d metros al norte */
  const L = []; for (let x = x0; x < x1 + paso * .5; x += paso) { const q = Math.min(x, x1); let k = 0; while (k < EJE.length - 2 && EJE[k + 1][0] < q) k++; const a = EJE[k], b = EJE[k + 1]; L.push([q, a[1] + (b[1] - a[1]) * (q - a[0]) / (b[0] - a[0]) + d]); } return L; }
export function prepTutaina() {
  if (!TUTA.pad || !W.cellPT) return;
  const m = new Mascara(4598, 2830, 4690, 2896, 2); m.poli(PL(PLANTA), 2.5); m.poli(MANZ, 0); m.linea(norte(6, 4602, 4682, 8), 4.5); m.aplica();
  { const L = PL(PLANTA), prev = W.sinZona; W.sinZona = (x, y) => (prev && prev(x, y)) || dentro(x, y, L); }
  /* sin andén genérico contra el lote ni al norte de la avenida entre el final de lo ya hecho y la calle 2 Este */
  const mio = (x, y) => x > 4600 && x < 4688.5 && y > 2830 && y < 2889;
  for (const r of W.roads) { const Q = r.P; if (!Q || r.cls > 4) continue; let toca = false; for (let k = 0; k < Q.length - 1 && !toca; k += 2) toca = Q[k] > 4595 && Q[k] < 4692 && Q[k + 1] > 2828 && Q[k + 1] < 2895; if (!toca || Q.tuta) continue; Q.tuta = 1;
    const g = (k, f) => { const pv = Q[k]; Q[k] = (...a) => !!(pv && pv(...a)) || f(...a); };
    if (r.cls <= 2) { g('sinAndenSeg', (a, b, c, d) => mio((a + c) / 2, (b + d) / 2)); g('sinPoste', mio); g('sinFarola', mio); } }
  if (W.junc) for (const J of W.junc) if (mio(J.x, J.y)) J.sinAnden = true;
  if (META.labels) META.labels.push(['Discoteca Tutaina', 4655, 2866, 2]);
  /* el ciprés junto al aviso, el samán inclinado del frente, los arbolitos y el mango grande de la esquina oriental */
  for (const [u, v, h, e] of [[11.55, -1.7, 8.6, 'vela'], [19.9, -2, 9, 'saman'], [25.4, -2.1, 4.6, 'casco'], [29.6, -2.1, 6.2, 'reina'], [37.8, .2, 10.5, 'mango'], [36.6, 17, 6, 'arrayan']]) planta(P(u, v), h, e, ARB);
}

/* ───────── el nombre: letras rectas y gruesas, la A del centro sin travesaño. Caja de 0 a AN de ancho y 1 de alto ───────── */
const AN = 6.16;
function letras(c, X, Y, col, g) {
  c.save(); c.strokeStyle = col; c.lineWidth = g; c.lineCap = 'butt'; c.lineJoin = 'miter'; c.miterLimit = 3; const T = L => { c.beginPath(); L.forEach((q, k) => { if (q.length === 4) c.quadraticCurveTo(X(q[2]), Y(q[3]), X(q[0]), Y(q[1])); else k ? c.lineTo(X(q[0]), Y(q[1])) : c.moveTo(X(q[0]), Y(q[1])); }); c.stroke(); };
  for (const x of [0, 1.86]) T([[x, .89], [x + .82, .89]]), T([[x + .41, .95], [x + .41, 0]]);
  T([[1.03, 1], [1.03, .36], [1.34, .1, 1.03, .1], [1.65, .36, 1.65, .1], [1.65, 1]]);
  T([[2.8, 0], [3.2, .9], [3.6, 0]]); T([[3.94, 0], [3.94, 1]]); T([[4.3, 0], [4.3, .86], [4.92, .14], [4.92, 1]]); T([[5.2, 0], [5.62, .9], [6.04, 0]]); T([[5.34, .27], [5.9, .27]]); c.restore();
}
/* la corona: contorno de tres picos con el pie curvo, en una caja de w × h con el pie en (x, y) */
function corona(c, X, Y, x, y, w, h, col, g, lleno) {
  const q = (a, b) => [X(x + a * w), Y(y + b * h)]; c.save(); c.strokeStyle = c.fillStyle = col; c.lineWidth = g; c.lineJoin = 'round'; c.beginPath(); c.moveTo(...q(.13, .04)); for (const p of [[0, .86], [.27, .42], [.5, 1], [.73, .42], [1, .86], [.87, .04]]) c.lineTo(...q(...p)); c.quadraticCurveTo(...q(.5, .2), ...q(.13, .04)); c.closePath(); lleno ? c.fill() : c.stroke(); c.restore();
}

/* ───────── materiales ───────── */
function materiales() {
  const R = rnd(1810), DS = THREE.DoubleSide, M = {}, liso = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .8, metalness: 0 }, o || {})), mapa = (w, h, f, o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .88, metalness: 0, side: DS, map: rep(tex(w, h, f)) }, o || {}));
  const estuco = (col, n) => mapa(256, 256, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 1100, ['rgba(0,0,0,.05)', 'rgba(255,255,255,.035)'], 9); for (let k = 0; k < (n || 12); k++) { c.fillStyle = 'rgba(12,14,18,' + (.02 + R() * .05) + ')'; c.fillRect(R() * w, 0, 2 + R() * 6, h * (.2 + R() * .6)); } });
  M.azul = estuco('#4c6787', 16); M.gris = estuco('#34373b'); M.gris2 = estuco('#4a4e53'); M.crema = liso(0xd9c49a, { side: DS }); M.negro = liso(0x111214, { side: DS, roughness: .75 }); M.osc = liso(0x17181b, { roughness: .6 }); M.metal = liso(0x2b2f33, { roughness: .5, metalness: .4 }); M.alum = liso(0xa9adb1, { roughness: .4, metalness: .6 });
  M.piedra = mapa(256, 256, (c, w, h) => { c.fillStyle = '#4c4a45'; c.fillRect(0, 0, w, h); const C = ['#8f8a7d', '#7d796f', '#a09a8a', '#6f6c64', '#8a7f6c']; for (let j = 0; j < 7; j++) for (let i = -1; i < 6; i++) { const a = w / 5, x = (i + (j & 1) * .5 + R() * .12) * a, y = j * h / 7; c.fillStyle = C[(R() * 5) | 0]; c.beginPath(); c.roundRect(x + 2, y + 2, a * (.86 + R() * .1), h / 7 - 4, 7); c.fill(); } ruido(R, c, w, h, 1800, ['rgba(20,20,16,.12)', 'rgba(255,255,240,.08)'], 4); });
  M.tabl = mapa(256, 256, (c, w, h) => { c.fillStyle = '#2a120c'; c.fillRect(0, 0, w, h); for (let k = 0; k < 10; k++) { const y = k * h / 10; c.fillStyle = ['#7a3a26', '#86422c', '#6e3322', '#8f4a31'][(R() * 4) | 0]; c.fillRect(0, y + 1.5, w, h / 10 - 3); for (let q = 0; q < 10; q++) { c.fillStyle = 'rgba(40,14,8,.18)'; c.fillRect(R() * w, y + 3 + R() * 18, 30 + R() * 90, 1); } } }, { roughness: .6 });
  M.teja = mapa(256, 128, (c, w, h) => { c.fillStyle = '#5a3a2a'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x, 0, 4, h); c.fillStyle = 'rgba(255,220,190,.16)'; c.fillRect(x + 5, 0, 4, h); } }, { roughness: .55, metalness: .2 });
  M.cafe = liso(0x5b3626, { roughness: .6, side: DS }); M.naran = liso(0xb4652f, { roughness: .6 });
  M.lamina = mapa(256, 128, (c, w, h) => { c.fillStyle = '#e8eaea'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(0,0,0,.13)'; c.fillRect(x, 0, 3, h); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(x + 3, 0, 3, h); } ruido(R, c, w, h, 300, ['rgba(90,80,60,.05)'], 14); }, { roughness: .5, metalness: .2 });
  M.vidrio = new THREE.MeshStandardMaterial({ color: 0x9fb4ba, roughness: .1, metalness: .2, transparent: true, opacity: .26, side: DS, depthWrite: false });
  /* baldosa geométrica en blanco y negro: una vuelta, 1,2 m */
  M.geo = mapa(256, 256, (c, w, h) => { c.fillStyle = '#d6d4cc'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1b1c1f'; const n = 4, a = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = i * a, y = j * a; c.save(); c.translate(x + a / 2, y + a / 2); if ((i + j) & 1) c.rotate(Math.PI / 2); c.lineWidth = a * .09; for (const k of [-.36, -.12, .12, .36]) { c.beginPath(); c.moveTo(-a / 2, k * a - a * .12); c.lineTo(0, k * a + a * .12); c.lineTo(a / 2, k * a - a * .12); c.stroke(); } c.restore(); c.strokeRect(x, y, a, a); } }, { roughness: .42, color: 0x8f9098 });
  M.terra = mapa(256, 256, (c, w, h) => { c.fillStyle = '#8a4b34'; c.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = ['#a35a3e', '#9a5339', '#ab6245'][(R() * 3) | 0]; c.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } }, { roughness: .6 });
  M.deck = mapa(256, 256, (c, w, h) => { c.fillStyle = '#3a3b3d'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 3500, ['rgba(0,0,0,.12)', 'rgba(255,255,255,.05)'], 3); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(0, 0, w, 3); c.fillRect(0, 0, 3, h); });
  const calz = (f, o) => mapa(256, 256, f, Object.assign({ roughness: .95, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -3 }, o || {}));
  M.asf = calz((c, w, h) => { c.fillStyle = '#3d3d40'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 9000, ['rgba(20,20,22,.16)', 'rgba(210,210,205,.1)'], 2.5); }); M.ciclo = calz((c, w, h) => { c.fillStyle = '#5c5c5e'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 7000, ['rgba(20,20,22,.12)', 'rgba(220,220,215,.1)'], 2.5); });
  M.anden = calz((c, w, h) => { c.fillStyle = '#a9a59b'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 5000, ['rgba(50,48,42,.1)', 'rgba(240,238,228,.1)'], 4); c.fillStyle = 'rgba(40,38,32,.35)'; for (const k of [0, 128]) { c.fillRect(k, 0, 2, h); c.fillRect(0, k, w, 2); } });
  M.pasto = calz((c, w, h) => { c.fillStyle = '#55813c'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 7000, ['rgba(30,70,25,.24)', 'rgba(160,190,90,.18)', 'rgba(110,90,50,.12)'], 4); });
  const pint = c => liso(c, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); M.bla = pint(0xe9e8df); M.ama = pint(0xe0b526); M.roj = pint(0xa8432f); M.sard = liso(0xe0b526);
  M.oro = liso(0xb98a3a, { roughness: .35, metalness: .65 }); M.madera = liso(0x5b3c26, { roughness: .6 }); M.sofa = liso(0x27306e, { roughness: .75 }); M.cuero = liso(0x26272b, { roughness: .5 }); M.sten = liso(0x8b7d66, { roughness: .9 }); M.barro = liso(0x3b2f22, { roughness: 1 }); M.hoja = liso(0x4d7a3c, { side: DS }); M.bot = liso(0xd9a54a, { roughness: .4 }); M.bot2 = liso(0xefe6cf, { roughness: .6 });
  M.pers = liso(0xffffff, { vertexColors: true, side: DS }); M.sombrero = liso(0xe9e0c8, { side: DS });
  M.aro = liso(0x222222, { emissive: 0xfff1d8, emissiveIntensity: .9 });
  /* el salón es cerrado: sus luces van encendidas siempre y solo suman; las de afuera, de noche */
  const suma = (map, col, n) => { const m = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: col, emissiveMap: map, emissiveIntensity: n, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: DS }); return m; };
  const foco = tex(128, 128, (c, w, h) => { const g = c.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, '#ffffff'); g.addColorStop(.45, '#7d7d7d'); g.addColorStop(1, '#000000'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const rayo = tex(64, 128, (c, w, h) => { const im = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = 255 * Math.pow(1 - Math.abs(x / (w - 1) * 2 - 1), 1.7) * Math.pow(1 - y / h, 1) * .9, k = (y * w + x) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = v; im.data[k + 3] = 255; } c.putImageData(im, 0, 0); }); rayo.flipY = true; rayo.needsUpdate = true;
  const COL = [0xff2438, 0x2f63ff, 0xffd02a]; M.focos = COL.map((k, i) => suma(foco, k, [.5, .6, .42][i])); M.rayos = COL.map(k => suma(rayo, k, .34)); M.laser = suma(null, 0xff1a2c, .7);
  M.calido = suma(foco, 0xffc070, 0); M.calido.userData.night = .55; M.halo = suma(foco, 0xffb52e, 0); M.halo.userData.night = .42;
  return M;
}

/* ───────── calcas ───────── */
function calcas() {
  const A = new Lienzo(2048, 1536), R = rnd(33), s = 9.4 / AN;
  const nombre = (k, cara) => A.add(k, 9.6, 2.5, 125, d => { const X = x => d.X(.1 + x * s), Y = y => d.Y(.02 + y * s); let col = '#5e4416'; if (cara) { col = d.c.createLinearGradient(0, Y(1), 0, Y(0)); col.addColorStop(0, '#f6d97e'); col.addColorStop(.5, '#d9a53a'); col.addColorStop(1, '#b67f22'); }
    letras(d.c, X, Y, col, .215 * s * d.sx); corona(d.c, X, Y, 2.93, 1.14, .62, .42, col, .07 * s * d.sx); if (cara) { letras(d.e, X, Y, '#ffdf7a', .2 * s * d.sx); letras(d.e, X, Y, '#fff6cf', .1 * s * d.sx); corona(d.e, X, Y, 2.93, 1.14, .62, .42, '#ffd23c', .06 * s * d.sx); } });
  nombre('tut', true); nombre('tutS', false);
  A.add('eje', 5.4, .5, 125, d => { for (const c of [d.c, d.e]) { c.fillStyle = '#f7f7f2'; c.font = '800 ' + Math.round(.56 * d.sy) + 'px ' + PALO; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText('EJE CAFETERO', d.X(2.7), d.Y(.05), d.X(5.2)); } });
  /* cortina de bombillos bajo la cornisa */
  A.add('luces', 9.6, .8, 80, d => { for (let i = 0; i < 75; i++) { const x = .08 + i * .127, q = (x % 2.4) / 2.4, n = 2 + Math.round(4 * (4 * q * (1 - q)) + R()); d.r(x - .006, .8 - n * .115, .012, n * .115, '#3a3326'); for (let j = 0; j < n; j++) { const y = .74 - j * .115; d.r(x - .02, y - .02, .042, .042, '#f3dca0'); d.luz(x - .02, y - .02, .042, .042, '#ffd27a'); } } });
  A.add('valla', 4.6, 3, 90, d => { const pinta = (c, m) => { const g = c.createLinearGradient(0, 0, d.X(4.6), d.Y(0)); g.addColorStop(0, m ? '#1a2240' : '#141a33'); g.addColorStop(1, m ? '#3d2a5c' : '#2a1c44'); c.fillStyle = g; c.fillRect(0, 0, d.X(4.6), d.Y(0)); c.fillStyle = 'rgba(255,205,70,.16)'; for (let k = 0; k < 9; k++) { c.beginPath(); c.moveTo(d.X(2.3), d.Y(1.4)); const a = k * .7; c.lineTo(d.X(2.3 + Math.cos(a) * 4), d.Y(1.4 + Math.sin(a) * 4)); c.lineTo(d.X(2.3 + Math.cos(a + .28) * 4), d.Y(1.4 + Math.sin(a + .28) * 4)); c.fill(); }
      corona(c, d.X, d.Y, 1.75, 1.95, 1.1, .75, '#ffd23c', .09 * d.sx); const t = (s, y, h, k) => { c.fillStyle = k; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = '800 ' + Math.round(h * d.sy) + 'px ' + PALO; c.fillText(s, d.X(2.3), d.Y(y), d.X(4.2)); }; t('NOCHES DE RUMBA', 1.25, .56, '#f7f3ea'); t('JUEVES A SÁBADO', .72, .42, '#ffd23c'); t('9:30 p. m. a 4:00 a. m.', .28, .3, '#dfe3f2'); }; pinta(d.c, 1); pinta(d.e, 0); });
  /* hoja de la puerta dorada: rombos y nudos calados */
  A.add('oro', 1.25, 2.7, 110, d => { d.grad(0, 0, 1.25, 2.7, '#c79a4a', '#7d5a22'); const c = d.c; for (let j = 0; j < 8; j++) for (let i = 0; i < 3; i++) { const x = .23 + i * .395, y = .24 + j * .32; c.strokeStyle = '#3d2a0e'; c.lineWidth = 4; c.strokeRect(d.X(x - .17), d.Y(y + .13), d.X(.34), .26 * d.sy); c.fillStyle = '#5e4216'; c.beginPath(); c.moveTo(d.X(x), d.Y(y + .12)); c.lineTo(d.X(x + .15), d.Y(y)); c.lineTo(d.X(x), d.Y(y - .12)); c.lineTo(d.X(x - .15), d.Y(y)); c.fill(); c.strokeStyle = '#f0cf85'; c.lineWidth = 2.5; c.beginPath(); c.arc(d.X(x), d.Y(y), .07 * d.sx, 0, 7); c.stroke(); } d.r(0, 0, .05, 2.7, '#e0b867'); d.r(1.2, 0, .05, 2.7, '#4a3412'); d.r(1.08, 1.1, .05, .55, '#f4dc9a'); d.luz(0, 0, 1.25, 2.7, '#2c1f0a'); });
  /* portón de dos hojas de madera con herrajes, en arco */
  A.add('porton', 2.2, 3.1, 100, d => { const c = d.c, forma = k => { k.beginPath(); k.moveTo(d.X(0), d.Y(0)); k.lineTo(d.X(0), d.Y(2)); k.quadraticCurveTo(d.X(.06), d.Y(3.06), d.X(1.1), d.Y(3.1)); k.quadraticCurveTo(d.X(2.14), d.Y(3.06), d.X(2.2), d.Y(2)); k.lineTo(d.X(2.2), d.Y(0)); k.closePath(); }; c.save(); forma(c); c.clip(); d.r(0, 0, 2.2, 3.1, '#3b2112'); for (let k = 0; k < 11; k++) { d.r(k * .2 + .008, 0, .184, 3.1, ['#7b4a28', '#86522d', '#704323', '#8f5a33'][(R() * 4) | 0]); for (let q = 0; q < 6; q++) d.r(k * .2 + .02 + R() * .15, R() * 2.4, .008, .3 + R() * .6, 'rgba(40,20,8,.35)'); }
      d.r(1.085, 0, .03, 3.1, '#1d1009'); for (const y of [.5, 1.35, 2.15]) for (const sd of [0, 1]) { d.r(sd ? 1.3 : .04, y, .86, .07, '#15140f'); for (let q = 0; q < 4; q++) d.aro((sd ? 1.4 : .14) + q * .22, y + .035, .012, '#4c4a42', .012); } for (const x of [.93, 1.27]) d.aro(x, 1.1, .085, '#15140f', .028); c.restore(); });
  A.add('persi', 1.1, 2.3, 80, d => { d.r(0, 0, 1.1, 2.3, '#1b1c1e'); for (let y = .08; y < 2.2; y += .09) d.r(.07, y, .96, .05, '#4a4d51'); });
  A.add('angel', .5, 3, 130, d => { d.r(0, 0, .5, 3, '#f1efe8'); d.luz(0, 0, .5, 3, '#a89f8c'); for (const [c, k] of [[d.c, '#5b2a1c'], [d.e, '#3a1a10']]) { c.save(); c.translate(d.X(.25), d.Y(1.5)); c.rotate(-Math.PI / 2); c.fillStyle = k; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 ' + Math.round(.4 * d.sy) + 'px ' + PALO; c.fillText('DON ÁNGEL', 0, 0, 2.7 * d.sy); c.restore(); } });
  A.add('banda', 6, .9, 60, d => { d.r(0, 0, 6, .9, '#1a1b1d'); for (let k = 0; k < 6; k++) { d.grad(k + .05, .07, .9, .76, '#26333a', '#61757c'); d.luz(k + .05, .07, .9, .76, k % 3 ? '#8a6a3e' : '#2a2216'); } });
  A.add('etiq', .72, .8, 110, d => { d.r(0, 0, .72, .8, '#f2ead6'); d.luz(0, 0, .72, .8, '#6d6350'); corona(d.c, d.X, d.Y, .18, .34, .36, .3, '#a8741c', 5); d.texto('TUTAINA', .36, .12, .15, '#2a2016', '800', PALO); });
  A.add('pare', 2, 1.1, 70, d => { d.c.clearRect(d.X(0), d.Y(1.1), d.X(2), d.Y(0)); d.texto('PARE', 1, .12, 1.15, '#ecebe2', '800', PALO); });
  return A;
}
/* lo encendido del salón: pantalla, corona de neón, frente de la cabina y estantería de la barra */
function luminosos() {
  const A = new Lienzo(2048, 768), R = rnd(616), dos = (d, f) => { f(d.c); f(d.e); };
  A.add('scr', 12, 4.2, 100, d => dos(d, c => { const q = rnd(29), w = d.X(12), h = d.Y(0), g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * .55); g.addColorStop(0, '#2b2f8c'); g.addColorStop(.55, '#141449'); g.addColorStop(1, '#070716'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const a = 46, C = ['#2f7bff', '#ff4fa0', '#ffd23c', '#39d0d8', '#8a5cff']; for (let j = -1; j < 7; j++) for (let i = -1; i < 16; i++) { const x = i * a * 1.75 + (j & 1) * a * .87, y = j * a * 1.5, dd = Math.abs(x - w / 2) / w; if (dd < .13 || q() < .25) continue; c.beginPath(); for (let k = 0; k < 6; k++) { const t = k * Math.PI / 3 + Math.PI / 6; c.lineTo(x + Math.cos(t) * a * .8, y + Math.sin(t) * a * .8); } c.closePath(); const k = C[(q() * 5) | 0]; c.strokeStyle = k; c.lineWidth = 4; c.stroke(); if (q() < .3) { c.globalAlpha = .55; c.fillStyle = k; c.fill(); c.globalAlpha = 1; } }
    for (const [k, l] of [['#4fa0ff', 26], ['#dfeaff', 13]]) corona(c, d.X, d.Y, 4.5, 1, 3, 2.3, k, l); for (let k = 0; k < 260; k++) { const x = 4.5 + q() * 3, y = 1 + q() * 2.2; c.fillStyle = 'rgba(255,255,255,' + q() * .5 + ')'; c.fillRect(d.X(x), d.Y(y), 3, 3); } }));
  A.add('dj', 5, 1.05, 110, d => dos(d, c => { const q = rnd(8); c.fillStyle = '#0a1030'; c.fillRect(0, 0, d.X(5), d.Y(0)); for (let k = 0; k < 60; k++) { c.fillStyle = 'rgba(' + (30 + q() * 40 | 0) + ',' + (60 + q() * 60 | 0) + ',220,.28)'; c.fillRect(q() * d.X(5), q() * d.Y(0), 20 + q() * 60, 8 + q() * 24); } const s = 2 / AN; letras(c, x => d.X(1.5 + x * s), y => d.Y(.42 + y * s), '#ffd23c', .21 * s * d.sx); corona(c, d.X, d.Y, 2.34, .8, .32, .2, '#ffd23c', 4); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '800 ' + Math.round(.19 * d.sy) + 'px ' + PALO; c.fillText('EJE CAFETERO', d.X(2.5), d.Y(.2)); }));
  A.add('neon', 1.9, 1.35, 120, d => { corona(d.c, d.X, d.Y, .14, .12, 1.6, 1.08, '#ffd21e', 24); corona(d.e, d.X, d.Y, .14, .12, 1.6, 1.08, '#ffc400', 24); corona(d.e, d.X, d.Y, .14, .12, 1.6, 1.08, '#fff2a0', 10); });
  A.add('bot', 4, 1.3, 90, d => { d.r(0, 0, 4, 1.3, '#1d1a22'); d.luz(0, 0, 4, 1.3, '#2a2030'); for (const y of [.05, .68]) { for (let x = .06; x < 3.9; x += .1 + R() * .04) { const h = .26 + R() * .2, k = ['#7a4a1c', '#2f6b3c', '#c9a14a', '#b9c7cc', '#8c2f2a', '#d9a54a'][(R() * 6) | 0]; d.r(x, y, .07, h, k); d.luz(x, y, .07, h, k); } d.r(0, y - .04, 4, .04, '#ffd98a'); d.luz(0, y - .04, 4, .04, '#ffd98a'); } });
  A.add('mesa', .5, .5, 60, d => { d.r(0, 0, .5, .5, '#5a4320'); d.luz(0, 0, .5, .5, '#c98a3a'); });
  return A;
}

/* ───────── la obra ───────── */
export function buildTutaina() {
  if (!TUTA.pad) return;
  const O = new Obra('discoteca-tutaina'), T = O.T, R = rnd(4646), M = materiales(), A = calcas(), L = luminosos(), cal = A.mat(.95), lum = L.mat(.9), K = kit(O), { p3, mix, rotulo, valla, charcos } = K;
  delete lum.userData.night; lum.emissiveIntensity = .9; TRK.nightMats = (TRK.nightMats || []).concat([cal, M.calido, M.halo]);
  const Bc = O.buf(cal, false), Bl = O.buf(lum, false), Bp = O.buf(M.pers), LUCES = [], zs = p => suelo(p[0], p[1]), Z = h => ZP + h, BAJO = 1449.5;
  const cara = (m, u0, v0, u1, v1, z0, z1, t, zb) => K.pano(O.buf(m), P(u0, v0), P(u1, v1), z0, z1, zb === undefined ? z1 : zb, t || 4);
  const cubo = (m, u0, v0, u1, v1, z0, h, s) => box(O.parts, P((u0 + u1) / 2, (v0 + v1) / 2), z0, Math.abs(u1 - u0), Math.abs(v1 - v0), h, DU, m, s);
  const viga = (m, a, b, w, h, s) => beam(O.parts, p3(P(a[0], a[1]), a[2]), p3(P(b[0], b[1]), b[2]), w, h, m, s || false), poste = (m, u, v, z0, h, r, n) => cyl(O.parts, P(u, v), z0, r, r, h, m, n || 8, false);
  const eje = { uv: (x, y) => { const a = x - C0[0], b = y - C0[1]; return [a * DU[0] + b * DU[1], a * DV[0] + b * DV[1]]; } }, tapa = (Q, z, m, t) => O.tapa(PL(Q), null, z, m, t || 4, eje);
  const rot = (k, u, v, nr, an, al, z0) => rotulo(Bc, A, k, P(u, v), nr, an, al, z0), lona = (k, u, v, nr, an, al, z0) => rotulo(Bl, L, k, P(u, v), nr, an, al, z0);
  const rumbo = (du, dv) => Math.atan2(DU[1] * du + DV[1] * dv, DU[0] * du + DV[0] * dv), alguien = (u, v, z, du, dv, k, sienta) => gente(Bp, P(u, v), z, rumbo(du, dv), k, sienta);

  /* ── 1. calle: calzada hasta el sardinel, ciclorruta con bolardos, cruce de la calle 1, andenes y franja verde ── */
  { const cinta = (d0, d1, x0, x1, dz, m, t) => { const a = norte(d0, x0, x1, 4), b = norte(d1, x0, x1, 4); O.losa(a.concat(b.reverse()), null, dz, m, t || 4, null, 4); }, XE = 4680;
    cinta(3.3, 5.1, 4601.3, XE, .05, M.asf, 5); cinta(5.1, 7.6, 4601.3, XE, .06, M.ciclo, 5); cinta(-5.5, -3.4, 4640, XE, .16, M.anden, 1.6); cinta(-3.5, -3.34, 4640, XE, .17, O.M.hormigon); cinta(5.15, 7.55, 4630.6, 4638.4, .085, M.roj);
    for (const [d0, d1] of [[4.7, 4.82], [5.08, 5.2], [7.38, 7.48]]) for (const [a, b] of [[4601.3, 4630], [4639, XE]]) cinta(d0, d1, a, b, .09, M.bla);
    for (let x = 4602; x < XE - 1; x += 2) if (x < 4629.5 || x > 4639.5) { cinta(6.29, 6.39, x, x + 1, .09, M.ama); const p = norte(4.95, x, x, 1)[0], z = zs(p); if (((x / 2) | 0) & 1) box(O.parts, p, z + .05, .9, .17, .08, DU, M.sard, false); else { cyl(O.parts, p, z, .062, .05, .86, M.sard, 6, false); cyl(O.parts, p, z + .5, .066, .066, .13, M.osc, 6, false); } }
    for (let x = 4630.9; x < 4638; x += 1.1) for (const d of [5.2, 7.35]) cinta(d, d + .16, x, x + .6, .11, M.bla);
    /* andén de la avenida, frente al vecino y frente al lote; sardineles amarillos en las esquinas */
    const f0 = norte(7.6, 4601.3, 4630.4, 4), f1 = norte(7.6, 4640.2, 4680.6, 4), ande = Q => { O.losa(Q, null, .16, M.anden, 1.6, null, 4); };
    ande(f0.concat([[4630.4, 2848.8], [4601.3, 2850.2]])); const Pf = PL([[0, 0], [34, 0], [36, 2], [35.4, VH], [E(VF), VF], [0, VF]]);
    ande(f1.concat([Pf[2], Pf[1], Pf[0]])); ande([f1[f1.length - 1], [4681.9, 2850], [4681, 2866], [4680.4, 2884.8], Pf[4], Pf[3], Pf[2]]); ande([[4679.6, 2837.3], [4683.1, 2837.2], [4682.7, 2846], [4681.9, 2850], f1[f1.length - 1], [4680.4, 2841.3]]); ande([Pf[4], [4680.4, 2884.8], [4660, 2886.6], [4641.4, 2888], Pf[5]]); ande([Pf[5], [4641.4, 2888], [4641.1, 2880], [4639.9, 2866], f1[0], Pf[0]]);
    const bord = (Q, m) => valla(O.buf(m, false), Q, .165, 1, p => zs(p), .16); bord(f0, O.M.hormigon); bord(f1.slice(0, 2), M.sard); bord(f1.slice(1, -2), O.M.hormigon); bord(f1.slice(-3), M.sard); bord([f1[f1.length - 1], [4681.9, 2850]], M.sard); bord([[4681.9, 2850], [4681, 2866], [4680.4, 2884.8], [4660, 2886.6], [4641.4, 2888], [4641.1, 2880], [4639.9, 2866], f1[0]], O.M.hormigon);
    const v0 = norte(7.95, 4651, 4678, 4), v1 = norte(9.3, 4651, 4678, 4); O.losa(v0.concat(v1.reverse()), null, .19, M.pasto, 3, null, 3);
    { const p = [4637.2, 2849.2], a = [p[0] - 1, p[1]], b = [p[0] + 1, p[1]], h = 1.5, z = q => zs(q) + .09, c = [b[0], b[1] + h], d = [a[0], a[1] + h]; Bc.quad(p3(a, z(a)), p3(b, z(b)), p3(c, z(c)), p3(d, z(d)), A.uv('pare')); } }

  /* ── 2. pisos y gradas de las dos entradas ── */
  tapa([[.1, .1], [11.2, .1], [11.2, VH], [.1, VH]], ZP, M.deck, 1.2); tapa([[11.2, 1.2], [16, 1.2], [16, VH], [11.2, VH]], ZP, M.geo, 1.2); tapa([[16, .1], [33.9, .1], [35.9, 2.1], [35.4, VH], [16, VH]], ZP, M.terra, 1.6); tapa([[.2, VH], [35.4, VH], [E(VF), VF], [.2, VF]], ZP, M.geo, 1.2);
  const gradas = (u0, u1, v) => { const p = P((u0 + u1) / 2, v - .6), h = ZP - zs(p) - .16, n = Math.max(1, Math.ceil(h / .17)); for (let k = 0; k < n; k++) cubo(O.M.hormigon, u0, v - .3 * (n - k), u1, v + .1, BAJO + 6, ZP - BAJO - 6 - h * (n - 1 - k) / n - .01 * (k < n - 1 ? 0 : 1), false); };
  gradas(8.2, 11, 0); gradas(12.2, 15.2, 1.2); gradas(17, 18.8, 0);

  /* ── 3. la terraza de la esquina: antepecho negro, vidrio, matas, cornisa y aviso ── */
  { const antep = (u0, v0, u1, v1) => { cubo(M.osc, Math.min(u0, u1) - .1, Math.min(v0, v1) - .1, Math.max(u0, u1) + .1, Math.max(v0, v1) + .1, BAJO + 6, Z(.72) - BAJO - 6); K.pano(O.buf(M.vidrio, false), P(u0, v0), P(u1, v1), Z(.72), Z(2.35), Z(2.35), 2); viga(M.osc, [u0, v0, Z(2.35)], [u1, v1, Z(2.35)], .07, .07); const l = Math.hypot(u1 - u0, v1 - v0), n = Math.round(l / 1.35); for (let k = 0; k <= n; k++) cubo(M.osc, lerp(u0, u1, k / n) - .035, lerp(v0, v1, k / n) - .035, lerp(u0, u1, k / n) + .035, lerp(v0, v1, k / n) + .035, Z(.7), 1.65, false); };
    antep(.1, .1, 8.1, .1); antep(.1, VH, .1, .1);
    /* jardineras con lenguas de suegra, por dentro del vidrio */
    const B = O.buf(M.hoja), mata = (u, v) => { for (let k = 0; k < 6; k++) { const a = R() * 6.28, h = .5 + R() * .45, r = .06 + R() * .12, du = Math.cos(a) * r, dv = Math.sin(a) * r, p = P(u + du, v + dv), q = P(u + du * 2.4, v + dv * 2.4), w = [-Math.sin(a) * .035, Math.cos(a) * .035]; B.tri(p3([p[0] - w[0], p[1] - w[1]], Z(.6)), p3([p[0] + w[0], p[1] + w[1]], Z(.6)), p3(q, Z(.6) + h), [0, 0, 1, 0, .5, 1]); } };
    cubo(M.barro, .25, .25, 8, .6, Z(0), .62, false); cubo(M.barro, .25, .6, .6, VH - .1, Z(0), .62, false); for (let u = .5; u < 8; u += .42) mata(u, .42); for (let v = 1; v < VH - .2; v += .42) mata(.42, v);
    for (const [u, v] of [[.1, .1], [8.15, .1], [11.1, .1], [.1, VH - .2], [5.6, .1]]) cubo(M.osc, u - .09, v - .09, u + .09, v + .09, Z(-.6), 3.7);
    tapa([[-.3, -.35], [11.2, -.35], [11.2, VH], [-.3, VH]], Z(3.72), T.losa, 5); tapa([[-.3, -.35], [11.2, -.35], [11.2, VH], [-.3, VH]], Z(3.02), M.negro, 4);
    cara(M.negro, -.3, -.35, 11.2, -.35, Z(3), Z(3.74)); cara(M.negro, 11.2, -.35, 11.2, 1, Z(3), Z(3.74)); cara(M.negro, -.3, VH, -.3, -.35, Z(3), Z(3.74));
    /* letras en relieve sobre la cornisa, con su bastidor */
    for (let i = 0; i < 5; i++) rot(i < 4 ? 'tutS' : 'tut', 5.4, -.32 - i * .035, NV, 9.6, 2.5, Z(3.76)); for (const h of [4, 4.9]) viga(M.metal, [.8, -.2, Z(h)], [10, -.2, Z(h)], .05, .05); for (let u = 1; u < 10; u += 1.8) { cubo(M.metal, u - .03, -.22, u + .03, -.16, Z(3.7), 1.3, false); viga(M.metal, [u, -.18, Z(4.9)], [u, 1.2, Z(3.75)], .04, .04); }
    rot('eje', 5.4, -.4, NV, 5.4, .5, Z(3.12)); rot('luces', 5.4, -.3, NV, 9.6, .8, Z(2.2)); rot('luces', 5.4, 1.4, NV, 9.6, .8, Z(2.2));
    { const H = O.buf(M.halo, false, 8), a = P(-2, -.29), b = P(12.8, -.29); H.quad(p3(a, Z(1.6)), p3(b, Z(1.6)), p3(b, Z(7.4)), p3(a, Z(7.4))); }
    /* mesas altas de la terraza */
    for (const [u, v] of [[2, 2.4], [7.6, 5], [4.4, 1.9], [6.8, 2.2]]) { poste(M.metal, u, v, ZP, 1.05, .04); poste(M.osc, u, v, Z(1.05), .05, .36, 14); for (const [a, b] of [[.65, 0], [-.65, 0], [0, .65]]) { cubo(M.cuero, u + a - .17, v + b - .17, u + a + .17, v + b + .17, Z(.72), .06, false); poste(M.metal, u + a, v + b, ZP, .72, .03, 6); } } }

  /* ── 4. lo alto del frente: muro de remate inclinado, caja gris en voladizo, antena y valla ── */
  { cara(M.gris2, 0, 3.2, 11.2, 3.2, Z(3.7), Z(4.7), 4, Z(6.5)); cara(M.gris2, 11.2, 3.2, 11.2, VH, Z(3.7), Z(6.5)); cara(M.gris2, 0, VH, 0, 3.2, Z(3.7), Z(4.7)); O.buf(M.gris2).quad(p3(P(0, 3.2), Z(4.7)), p3(P(11.2, 3.2), Z(6.5)), p3(P(11.2, VH), Z(6.5)), p3(P(0, VH), Z(4.7)), [0, 0, 3, 0, 3, 1, 0, 1]);
    cubo(M.gris, 2.2, 4.6, 14.4, 8.4, Z(6.55), 3.2); cubo(M.gris2, 2.05, 4.45, 14.55, 8.5, Z(9.7), .14); rot('banda', 9.8, 4.57, NV, 6, .9, Z(7.4)); poste(O.M.poste, 13.4, 6.6, Z(9.8), 5.2, .05); for (const [h, l] of [[12.4, 1.1], [13.4, .8], [14.4, .5]]) cubo(O.M.poste, 13.4 - l / 2, 6.58, 13.4 + l / 2, 6.62, Z(h), .04, false);
    const ub = 3; cubo(M.osc, ub - 2.35, 2.5, ub + 2.35, 2.62, Z(6.3), 3.05); rot('valla', ub, 2.48, NV, 4.6, 3, Z(6.33)); for (const s of [-1.6, 1.6]) { cubo(M.metal, ub + s - .08, 2.62, ub + s + .08, 2.78, Z(3.7), 5.4, false); viga(M.metal, [ub + s, 2.7, Z(8.6)], [ub + s, 5, Z(6)], .07, .07); } for (const s of [-1.5, 0, 1.5]) { viga(M.metal, [ub + s, 2.5, Z(9.36)], [ub + s, 1.7, Z(9.6)], .04, .04); cubo(O.M.luz, ub + s - .16, 1.55, ub + s + .16, 1.75, Z(9.55), .09, false); } }

  /* ── 5. tejadillo café y puerta dorada ── */
  { const u0 = 11.2, u1 = 16; O.buf(M.teja).quad(p3(P(u0, -.7), Z(2.98)), p3(P(u1, -.7), Z(2.98)), p3(P(u1, 3.2), Z(4.2)), p3(P(u0, 3.2), Z(4.2)), [0, 0, 1.6, 0, 1.6, 1.3, 0, 1.3]); cubo(M.cafe, u0, -.78, u1, -.68, Z(2.82), .2); tapa([[u0, 3.2], [u1, 3.2], [u1, VH], [u0, VH]], Z(4.2), T.losa, 5); tapa([[u0, 1.2], [u1, 1.2], [u1, VH], [u0, VH]], Z(3), M.negro, 4);
    cubo(M.gris, u0, 1.1, 12.3, 1.35, BAJO + 6, Z(3.6) - BAJO - 6); cubo(M.gris, 15.1, 1.1, u1, 1.35, BAJO + 6, Z(3.6) - BAJO - 6); cubo(M.gris, 12.3, 1.1, 15.1, 1.35, Z(2.85), .75); cubo(M.oro, 12.2, 1, 12.35, 1.4, ZP, 2.85); cubo(M.oro, 15.05, 1, 15.2, 1.4, ZP, 2.85); cubo(M.oro, 12.2, 1, 15.2, 1.4, Z(2.78), .16);
    /* una hoja cerrada y la otra abierta hacia adentro */
    cubo(M.oro, 13.74, 1.2, 15.05, 1.26, Z(.02), 2.72); rot('oro', 14.4, 1.17, NV, 1.25, 2.7, Z(.04)); rot('oro', 14.4, 1.29, DV, 1.25, 2.7, Z(.04)); cubo(M.oro, 12.36, 1.35, 12.42, 2.6, Z(.02), 2.72); rot('oro', 12.45, 1.98, DU, 1.25, 2.7, Z(.04)); rot('oro', 12.33, 1.98, NU, 1.25, 2.7, Z(.04));
    cara(M.negro, 11.25, VH, 11.25, 1.3, ZP, Z(3)); cara(M.negro, 15.95, 1.3, 15.95, VH, ZP, Z(3)); for (const u of [12, 15.4]) { cubo(M.osc, u - .09, .9, u + .09, 1.1, Z(1.9), .34, false); cubo(O.M.luz, u - .06, .87, u + .06, .92, Z(1.95), .24, false); }
    rot('angel', 15.65, 1.06, NV, .5, 2.5, Z(.35)); rot('angel', 16.15, -.72, NV, .42, 2.5, Z(3)); LUCES.push([...P(13.7, -.6), ZP - .4, 4], [...P(9.6, -1.4), ZP - .4, 5], [...P(3, -1.8), ZP - .3, 5]); }

  /* ── 6. la terraza de Don Ángel, vecino del frente ── */
  { const Q = [[16.1, .1], [16.9, .1]], Q2 = [[18.9, .1], [33.95, .1], [35.9, 2.05], [35.4, VH]], muro = Q => { valla(O.buf(M.tabl), PL(Q), .85, 1, () => ZP, .16); for (let k = 0; k < Q.length - 1; k++) { const a = Q[k], b = Q[k + 1]; K.pano(O.buf(M.tabl), P(...a), P(...b), BAJO, ZP, ZP, 1); K.pano(O.buf(M.vidrio, false), P(...a), P(...b), Z(1.05), Z(2.2), Z(2.2), 2); viga(M.osc, [...a, Z(2.2)], [...b, Z(2.2)], .06, .06); const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 2.1)); for (let j = 0; j <= n; j++) cubo(M.osc, lerp(a[0], b[0], j / n) - .05, lerp(a[1], b[1], j / n) - .05, lerp(a[0], b[0], j / n) + .05, lerp(a[1], b[1], j / n) + .05, ZP, 3.05, false); } }; muro(Q); muro(Q2);
    const B = O.buf(M.hoja); for (let u = 19.3; u < 33.6; u += .5) for (let k = 0; k < 4; k++) { const a = R() * 6.28, p = P(u + R() * .3, .35), q = [p[0] + Math.cos(a) * .22, p[1] + Math.sin(a) * .22], h = .25 + R() * .3; B.tri(p3([p[0] - .04, p[1]], Z(.85)), p3([p[0] + .04, p[1]], Z(.85)), p3(q, Z(.85) + h), [0, 0, 1, 0, .5, 1]); } cubo(M.barro, 19, .22, 33.8, .5, ZP, .87, false);
    const C = [[16, -.55], [34.2, -.55], [36.5, 1.8], [35.9, VH], [16, VH]]; tapa(C, Z(3.55), M.teja, 2); tapa(C, Z(3.05), M.cafe, 4); for (let k = 0; k < 3; k++) cara(M.cafe, ...C[k], ...C[k + 1], Z(3), Z(3.6));
    /* volumen de la esquina con su cinta de ventanas y el borde naranja */
    const H = [[27.5, 2.2], [33.6, 2.2], [35.2, 3.8], [35.4, VH]]; for (let k = 0; k < 3; k++) { cara(M.gris, ...H[k], ...H[k + 1], Z(3.5), Z(5.9)); K.pano(O.buf(M.naran, false), P(H[k][0], H[k][1] - .12), P(H[k + 1][0] + .1, H[k + 1][1]), Z(5.75), Z(6.05), Z(6.05), 2); } cara(M.gris, 27.5, VH, 27.5, 2.2, Z(3.5), Z(5.9)); tapa(H.concat([[27.5, VH]]), Z(5.92), T.losa, 4); rot('banda', 30.55, 2.16, NV, 5.8, .9, Z(4.35)); { const a = P(34.4, 3), n = [.7071 * DU[0] - .7071 * DV[0], .7071 * DU[1] - .7071 * DV[1]]; rotulo(Bc, A, 'banda', [a[0] + n[0] * .04, a[1] + n[1] * .04], n, 2.1, .9, Z(4.35)); }
    cara(M.cafe, 16.05, VH, 16.05, .2, ZP, Z(3)); for (const [u, v] of [[19.6, 2.2], [23, 2.2], [26.4, 2.2], [29.8, 2.2], [33, 2.8], [21.2, 4.8], [24.6, 4.8], [28, 4.8], [31.4, 4.8]]) { cubo(M.madera, u - .55, v - .4, u + .55, v + .4, Z(.72), .05); poste(M.metal, u, v, ZP, .72, .05); for (const s of [-1, 1]) for (const t of [-.28, .28]) { cubo(M.cuero, u + t - .19, v + s * .7 - .19, u + t + .19, v + s * .7 + .19, Z(.43), .05, false); cubo(M.cuero, u + t - .19, v + s * .88 - .02, u + t + .19, v + s * .88 + .02, Z(.48), .42, false); for (const w of [-.15, .15]) cubo(M.metal, u + t + w - .015, v + s * .7 - .15, u + t + w + .015, v + s * .7 + .15, ZP, .43, false); } }
    for (let u = 18; u < 34; u += 4) cubo(O.M.luz, u - .2, 3, u + .2, 3.4, Z(2.98), .05, false); LUCES.push([...P(24, -1.4), zs(P(24, -1.6)), 6], [...P(32, -1.4), zs(P(32, -1.6)), 6]); }

  /* ── 7. la caja: frente oscuro, y por los costados y el respaldo el azul de la cantina sobre zócalo de piedra ── */
  const ZQ = 1456.3, arcoU = (u, z0, z1) => cubo(M.gris, ...u, z0, z1 - z0);
  { arcoU([0, VH - .15, 2.2, VH + .15], BAJO + 6, TB); arcoU([2.2, VH - .15, 5.2, VH + .15], Z(2.7), TB); arcoU([5.2, VH - .15, 12.6, VH + .15], BAJO + 6, TB); arcoU([12.6, VH - .15, 15.4, VH + .15], Z(2.7), TB); arcoU([15.4, VH - .15, 35.4, VH + .15], BAJO + 6, TB);
    const VC = 13; cara(M.gris, 0, VC, 0, VH, BAJO, TB); cara(M.gris, 35.4, VH, E(VC), VC, BAJO, TB); cara(M.azul, E(VC), VC, E(VF), VF, ZQ, TB); cara(M.azul, E(VF), VF, 0, VF, ZQ, TB); cara(M.azul, 0, VF, 0, VC, ZQ, TB); cara(M.piedra, E(VC) + .1, VC, E(VF) + .1, VF + .1, BAJO, ZQ + .1, 2.4); cara(M.piedra, E(VF) + .1, VF + .1, -.1, VF + .1, BAJO, ZQ + .1, 2.4); cara(M.piedra, -.1, VF + .1, -.1, VC, BAJO, ZQ + .1, 2.4);
    const an = [[E(VC), VC], [E(VF), VF], [0, VF], [0, VC]]; for (let k = 0; k < 3; k++) { const a = an[k], b = an[k + 1]; for (const [z, w, h] of [[TB + .02, .5, .22], [TB - .3, .34, .16], [ZQ + .1, .36, .16]]) viga(M.crema, [...a, z], [...b, z], w, h, true); }
    /* cubiertas: dos paños blancos con el hueco oscuro de los equipos entre ellos */
    tapa([[.1, VH], [35.3, VH], [E(20), 20], [.1, 20]], TB - .3, M.lamina, 2.4); tapa([[.1, 23.2], [E(23.2), 23.2], [E(VF), VF], [.1, VF]], TB - .35, M.lamina, 2.4); tapa([[.1, 20], [E(20), 20], [E(23.2), 23.2], [.1, 23.2]], TB - .9, T.losa, 4); cara(M.gris2, E(20), 20, .1, 20, TB - .9, TB - .3); cara(M.gris2, .1, 23.2, E(23.2), 23.2, TB - .9, TB - .35); for (const u of [5, 9.5, 17, 24]) { cubo(M.alum, u, 20.6, u + 2, 22.4, TB - .9, 1.15); poste(M.osc, u + 1, 21.5, TB + .25, .06, .55, 14); }
    /* arcos crema con su portón, herrajes y faroles: c, punto del muro; d, a lo largo; n, hacia afuera */
    const S = 1.32, arco = (c, d, n, z0) => { const q = (a, e) => [c[0] + d[0] * a * S + n[0] * e, c[1] + d[1] * a * S + n[1] * e], z = h => z0 + h * S, bx = (a, e, h, l, w, al, m) => box(O.parts, q(a, e), z(h), l * S, w, al * S, d, m, false); for (const s of [-1, 1]) { bx(s * 1.32, .12, 0, .36, .3, 2, M.crema); bx(s * 1.32, .15, 1.96, .48, .38, .14, M.crema); bx(s * 1.32, .15, -.02, .46, .38, .3, M.crema); box(O.parts, q(s * 1.8, .22), z(1.75), .22, .22, .36, d, O.M.luz, false); box(O.parts, q(s * 1.8, .22), z(1.75) + .36, .3, .3, .07, d, M.osc, false); box(O.parts, q(s * 1.8, .1), z(1.75) + .1, .04, .22, .04, d, M.osc, false); }
      let u = null; for (let k = 0; k <= 10; k++) { const a = Math.PI * k / 10, g = q(Math.cos(a) * 1.3, .12), p = [g[0], g[1], z(2.05 + Math.sin(a) * 1.12)]; if (u) beam(O.parts, u, p, .3, .44, M.crema, false); u = p; } bx(0, .16, 3.02, .3, .42, .42, M.crema); rotulo(Bc, A, 'porton', q(0, .05), n, 2.3 * S, 3.1 * S, z0); { const F = O.buf(M.calido, false, 8), a = q(-2.4, .3), b = q(2.4, .3); F.quad(p3(a, z0 - .4), p3(b, z0 - .4), p3(b, z(4)), p3(a, z(4))); } };
    const de = P(E(VF), VF), db = P(E(VC), VC), dE = K.un(db, de), nE = [dE[1], -dE[0]]; for (const v of [16.4, 21.8, 27.2]) arco(P(E(v), v), dE, nE, ZQ + .2); for (const u of [10.5, 18.4, 26.3]) arco(P(u, VF), NU, DV, ZQ + .2); for (const v of [15.6, 20, 24.4, 28.8]) arco(P(0, v), NV, NU, Math.max(ZQ + .2, zs(P(-.6, v)) + .2));
    { const p = P(2.4, VF + .12), z = zs(P(2.4, VF + .8)) + .12; rotulo(Bc, A, 'persi', p, DV, 1.1, 2.3, z); rotulo(Bc, A, 'persi', P(-.05, 10.2), NU, 1.1, 2.3, zs(P(-.6, 10.2)) + .15); for (const s of [-.62, .62]) cubo(M.crema, 2.4 + s - .08, VF + .02, 2.4 + s + .08, VF + .22, z - .1, 2.5, false); } }

  /* ── 8. el salón ── */
  { const HC = 7.1, x1 = v => E(v) - .22, v0 = VH + .17, v1 = VF - .2;   /* forro negro y cielo */
    cara(M.negro, x1(v0), v0, 15.4, v0, ZP, Z(HC)); cara(M.negro, 15.4, v0, 12.6, v0, Z(2.7), Z(HC)); cara(M.negro, 12.6, v0, 5.2, v0, ZP, Z(HC)); cara(M.negro, 5.2, v0, 2.2, v0, Z(2.7), Z(HC)); cara(M.negro, 2.2, v0, .2, v0, ZP, Z(HC)); cara(M.negro, .2, v0, .2, v1, ZP, Z(HC)); cara(M.negro, .2, v1, x1(v1), v1, ZP, Z(HC)); cara(M.negro, x1(v1), v1, x1(v0), v0, ZP, Z(HC)); tapa([[.2, v0], [x1(v0), v0], [x1(v1), v1], [.2, v1]], Z(HC), M.negro, 4);
    /* tarima, pantalla, corona, cabina, monitores y columnas de sonido */
    const t0 = 25.4, ta = 10.4, tb = 25.6, h = 1; tapa([[t0, ta], [32, ta], [32, tb], [t0, tb]], Z(h), M.geo, 1.2); cara(M.osc, t0, tb, t0, ta, ZP, Z(h)); cara(M.osc, t0, ta, 32, ta, ZP, Z(h)); cara(M.osc, 32, tb, t0, tb, ZP, Z(h)); cubo(M.aro, t0 - .03, ta, t0, tb, Z(.9), .05, false); for (let k = 0; k < 4; k++) cubo(M.osc, 26 + k * .3, tb, 26 + (k + 1) * .3, tb + 1.1, ZP, .2 * (k + 1), false); cubo(M.osc, 27.2, tb, 28.6, tb + 1.1, ZP, h - .005, false);
    cubo(M.osc, 31.05, 11.9, 31.35, 24.1, Z(1.05), 4.45); lona('scr', 31, 18, NU, 12, 4.2, Z(1.18)); lona('neon', 30.9, 18, NU, 1.9, 1.35, Z(5.55)); cubo(M.osc, 28.1, 15.5, 29, 20.5, Z(h), 1.08); lona('dj', 28.05, 18, NU, 5, 1.05, Z(1.02)); for (const v of [16.7, 17.4, 18.6, 19.3]) cubo(M.metal, 28.3, v - .28, 28.8, v + .28, Z(2.08), .09, false); for (const v of [11.6, 14, 16.2, 19.8, 22, 24.4]) { const B = O.buf(M.osc), a = P(25.8, v - .35), b = P(25.8, v + .35), c = P(26.35, v + .35), d = P(26.35, v - .35); B.quad(p3(b, Z(1.08)), p3(a, Z(1.08)), p3(d, Z(1.5)), p3(c, Z(1.5))); B.quad(p3(d, Z(h)), p3(c, Z(h)), p3(c, Z(1.5)), p3(d, Z(1.5))); B.tri(p3(a, Z(h)), p3(d, Z(h)), p3(d, Z(1.5))); B.tri(p3(c, Z(h)), p3(b, Z(h)), p3(c, Z(1.5))); }
    for (const v of [10.9, 25.1]) { for (let k = 0; k < 7; k++) cubo(M.osc, 26.1 - .012 * k * k, v - .5, 26.7 - .012 * k * k, v + .5, Z(6.1 - k * .4), .36, false); viga(M.metal, [26.4, v, Z(6.4)], [26.4, v, Z(HC)], .05, .05); cubo(M.osc, 25.6, v - .55, 26.6, v + .55, Z(h), 1.1); } cubo(M.metal, 29.6, 12.6, 30.1, 14.4, Z(h), .9, false);
    for (const [u, v, r, k] of [[29.4, 22.6, .32, .5], [29, 23.3, .22, .35], [29, 22, .22, .35], [29.7, 23.6, .26, .45]]) { poste(M.alum, u, v, Z(h), k, r, 12); poste(M.bot2, u, v, Z(h + k), .02, r, 12); } for (const v of [21.7, 23.9]) { poste(M.metal, 29.3, v, Z(h), 1.2, .015, 5); poste(M.oro, 29.3, v, Z(2.2), .02, .25, 12); }
    /* cerchas de aluminio con cabezas móviles y aros de luz */
    const cercha = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / .6), nx = -(b[1] - a[1]) / l * .16, ny = (b[0] - a[0]) / l * .16, o = [[1, .16], [-1, .16], [-1, -.16], [1, -.16]], q = (k, t) => [lerp(a[0], b[0], t) + nx * o[k][0], lerp(a[1], b[1], t) + ny * o[k][0], a[2] + o[k][1]]; for (let k = 0; k < 4; k++) viga(M.alum, q(k, 0), q(k, 1), .045, .045); for (let j = 0; j < n; j++) for (const k of [0, 1, 2]) viga(M.alum, q(k, j / n), q((k + 1) % 4, (j + 1) / n), .022, .022); };
    cercha([24.8, 8.6, Z(6.3)], [24.8, 27, Z(6.3)]); cercha([16.5, 8.6, Z(6.3)], [16.5, 26, Z(6.3)]); cercha([8.6, 12, Z(6.3)], [24.7, 12, Z(6.3)]); cercha([8.6, 23.4, Z(6.3)], [24.7, 23.4, Z(6.3)]);
    const CAB = []; for (const u of [24.8, 16.5]) for (let v = 9.6; v < 26; v += 2.7) { cubo(M.osc, u - .14, v - .14, u + .14, v + .14, Z(5.7), .42, false); CAB.push([u, v]); }
    const aro = (u, v, z, r) => { let a = null; for (let k = 0; k <= 12; k++) { const t = k / 12 * 6.2832, b = [u + Math.cos(t) * r, v + Math.sin(t) * r, z + Math.sin(t) * .1]; if (a) viga(M.aro, a, b, .035, .035); a = b; } for (const s of [-1, 1]) viga(M.metal, [u + s * r, v, z], [u, v, Z(6.15)], .01, .01); }; for (const v of [11, 14, 17, 20, 23, 25.4]) aro(23.9, v, Z(5.75 - (v % 2) * .3), .42); for (const u of [11, 14, 19, 21.6]) for (const v of [12, 23.4]) aro(u, v, Z(5.7), .36);
    /* haces de luz, láser y manchas de color */
    const FR = M.rayos.map(m => O.buf(m, false, 9)), FF = M.focos.map(m => O.buf(m, false, 8)), FL = O.buf(M.laser, false, 9);
    CAB.forEach(([u, v], i) => { const k = [0, 1, 2, 1, 0, 2, 1][i % 7], e = [u - 3.4 - (i * 7 % 5), v + ((i * 5) % 7 - 3) * 1.1], a = P(u, v), b = P(e[0], e[1]), zt = Z(5.72); for (const [dx, dy] of [[1, 0], [0, 1]]) { const w0 = .1, w1 = .85; FR[k].quad([b[0] - dx * w1, b[1] - dy * w1, Z(.1)], [b[0] + dx * w1, b[1] + dy * w1, Z(.1)], [a[0] + dx * w0, a[1] + dy * w0, zt], [a[0] - dx * w0, a[1] - dy * w0, zt]); } });
    for (let i = 0; i < 11; i++) { const t = (i - 5) * .16, a = P(30.8, 18), b = P(30.8 - Math.cos(t) * 24, clamp(18 + Math.sin(t) * 24, 8, 30)), z1 = Z(3.6 + (i % 3) * 1); FL.quad(p3(a, Z(5.62)), p3(b, z1), p3(b, z1 + .03), p3(a, Z(5.65))); const n = K.un(a, b), o = [-n[1] * .015, n[0] * .015]; FL.quad([a[0] - o[0], a[1] - o[1], Z(5.63)], [b[0] - o[0], b[1] - o[1], z1 + .01], [b[0] + o[0], b[1] + o[1], z1 + .01], [a[0] + o[0], a[1] + o[1], Z(5.63)]); }
    const piso = (k, u, v, r, z) => FF[k].quad(p3(P(u - r, v - r), z), p3(P(u + r, v - r), z), p3(P(u + r, v + r), z), p3(P(u - r, v + r), z)); [[0, 22, 13, 5], [1, 22, 21, 5.5], [2, 18, 17.5, 4.5], [1, 14, 12, 5], [0, 13, 21, 5.5], [2, 10, 16.5, 4.5], [1, 4.4, 26, 3.6], [0, 5, 10.8, 3.4], [2, 19, 26, 4]].forEach(q => piso(...q, Z(.05))); piso(1, 28.6, 14, 3, Z(1.04)); piso(1, 28.6, 22, 3, Z(1.04));
    const muro = (k, a, b) => FF[k].quad(p3(P(...a), Z(.1)), p3(P(...b), Z(.1)), p3(P(...b), Z(6.6)), p3(P(...a), Z(6.6))); muro(1, [23.4, 7.24], [17, 7.24]); muro(0, [31, 7.24], [25, 7.24]); muro(1, [22, v1 - .06], [31, v1 - .06]); muro(2, [32.9, 9], [32.6, 12]);

    /* balcón de la cantina: losa, columnas y arcos de piedra, balaustres y la escalera del fondo */
    const zb = 3.4, ub = 6.4, vb = 26.4, uf = 20; const LB = [[.25, v0 + .1], [ub, v0 + .1], [ub, vb], [uf, vb], [uf, v1 - .05], [.25, v1 - .05]]; tapa(LB, Z(zb), M.deck, 1.2); tapa(LB, Z(zb - .32), M.negro, 4); cara(M.sten, ub, v0 + .1, ub, vb, Z(zb - .34), Z(zb + .02), 2); cara(M.sten, ub, vb, uf, vb, Z(zb - .34), Z(zb + .02), 2); cara(M.sten, uf, vb, uf, v1, Z(zb - .34), Z(zb + .02), 2);
    const bal = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / .34); for (let k = 0; k <= n; k++) { const p = P(lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)); cyl(O.parts, p, Z(zb + .1), .075, .035, .36, M.sten, 6, false); cyl(O.parts, p, Z(zb + .46), .035, .06, .34, M.sten, 6, false); } viga(M.sten, [...a, Z(zb + .05)], [...b, Z(zb + .05)], .24, .12); viga(M.sten, [...a, Z(zb + .86)], [...b, Z(zb + .86)], .24, .14); };
    bal([ub - .15, v0 + .2], [ub - .15, vb + .15]); bal([ub - .15, vb + .15], [uf - .15, vb + .15]); bal([uf - .15, vb + .15], [uf - .15, 29.6]);
    const PIL = [[ub - .2, 7.6], [ub - .2, 12.4], [ub - .2, 17.1], [ub - .2, 21.8], [ub - .2, vb + .2], [10.8, vb + .2], [15.3, vb + .2], [uf - .25, vb + .2]]; PIL.forEach(([u, v], i) => { cubo(M.sten, u - .2, v - .2, u + .2, v + .2, ZP, zb - .3); cubo(M.sten, u - .28, v - .28, u + .28, v + .28, ZP, .3, false); cubo(M.sten, u - .28, v - .28, u + .28, v + .28, Z(1.95), .14, false); const q = PIL[i + 1]; if (q) { let a = null; for (let k = 0; k <= 10; k++) { const t = Math.PI * k / 10, f = .5 - Math.cos(t) * .45, b = [lerp(u, q[0], f), lerp(v, q[1], f), Z(2.05 + Math.sin(t) * .95)]; if (a) viga(M.sten, a, b, .3, .2); a = b; } } });
    for (let k = 0; k < 20; k++) cubo(M.sten, uf + k * .27, 29.75, uf + (k + 1) * .27, v1 - .05, ZP, zb * (20 - k) / 20 - .001, false); for (let k = 0; k < 3; k++) viga(M.osc, [uf, 29.72, Z(zb + .35 + k * .3)], [uf + 5.4, 29.72, Z(.35 + k * .3)], .04, .04); for (const t of [0, .5, 1]) poste(M.osc, uf + 5.4 * t, 29.72, Z(zb * (1 - t)), .95, .03, 6);
    /* la barra, bajo el balcón */
    cubo(M.madera, 3.1, 11.4, 3.7, 22.6, ZP, 1.08); cubo(M.osc, 2.95, 11.2, 3.85, 22.8, Z(1.08), .07); cubo(M.aro, 3.7, 11.4, 3.72, 22.6, Z(.98), .04, false); for (const v of [13.4, 17, 20.6]) lona('bot', .27, v, DU, 3.6, 1.35, Z(1)); cubo(M.osc, .25, 11.6, .8, 22.4, ZP, .92); for (let v = 12; v < 22.5; v += 1.05) { cubo(M.cuero, 4.3, v - .17, 4.64, v + .17, Z(.75), .07, false); poste(M.metal, 4.47, v, ZP, .75, .035, 6); }
    /* mesas redondas con sillas de alambre, y reservados de terciopelo azul contra los muros */
    const mesa = (u, v, n, z, ang) => { poste(M.metal, u, v, z, .72, .05, 8); poste(M.osc, u, v, z, .03, .28, 12); poste(M.osc, u, v, z + .72, .045, .5, 18); poste(M.bot, u + .1, v, z + .765, .24, .045, 7); for (const [a, b] of [[-.18, .12], [.05, -.24], [.26, .16]]) poste(M.alum, u + a, v + b, z + .765, .1, .035, 6); for (let k = 0; k < n; k++) { const t = ang + k * 6.2832 / n, a = u + Math.cos(t) * .82, b = v + Math.sin(t) * .82, du = Math.cos(t), dv = Math.sin(t); poste(M.cuero, a, b, z + .43, .04, .2, 10); for (const s of [-1, 1]) for (const w of [-1, 1]) viga(M.metal, [a + du * .14 * s - dv * .14 * w, b + dv * .14 * s + du * .14 * w, z + .43], [a + du * .2 * s - dv * .18 * w, b + dv * .2 * s + du * .18 * w, z], .018, .018); let q = null; for (let j = 0; j <= 5; j++) { const c = -1.2 + j * .48, e = [a + (du * Math.cos(c) - dv * Math.sin(c)) * .21, b + (dv * Math.cos(c) + du * Math.sin(c)) * .21, z + .82]; if (q) viga(M.metal, q, e, .02, .02); if (j % 2 === 0 || j === 5) viga(M.metal, e, [e[0], e[1], z + .45], .012, .012); q = e; } } };
    const MS = [[9.6, 11], [9.6, 15.4], [9.6, 19.8], [13.2, 13.2], [13.2, 17.6], [13.2, 22], [17.4, 11.4], [17.4, 15.4], [17.4, 19.8]]; MS.forEach(([u, v], i) => { mesa(u, v, 4, ZP, i * .5); if (i % 3 !== 2) for (const k of [1, 2 + i % 2]) { const t = i * .5 + k * 6.2832 / 4; alguien(u + Math.cos(t) * .82, v + Math.sin(t) * .82, ZP, 24 - u, 18 - v, i * 3 + k, true); } });
    const sofa = (u, v, s) => { cubo(M.sofa, u, v, u + 3, v + s * .62, ZP, .44); cubo(M.sofa, u, v - s * .24, u + 3, v, ZP, .98); for (const a of [0, 2.82]) cubo(M.sofa, u + a, v, u + a + .18, v + s * .62, ZP, .66); poste(M.metal, u + 1.5, v + s * 1.15, ZP, .5, .05); poste(M.osc, u + 1.5, v + s * 1.15, Z(.5), .05, .42, 16); poste(M.bot, u + 1.6, v + s * 1.15, Z(.55), .26, .045, 7); }; for (const u of [16.6, 20.2]) sofa(u, 7.5, 1); for (const u of [8, 11.6, 15.2]) sofa(u, 30.9, -1); [[17.6, 7.85, 0, 1, 4], [21.6, 7.85, 0, 1, 7], [9, 30.5, 0, -1, 2], [12.6, 30.5, 0, -1, 9]].forEach(([u, v, a, b, k]) => alguien(u, v, ZP, a, b, k, true));
    /* gente frente a la tarima, el de la cabina y quien atiende la barra */
    [[22.4, 13.6], [23, 15.4], [21.8, 17], [23.4, 18.4], [22.2, 19.8], [23.2, 21.6], [21, 14.6], [20.6, 20.8]].forEach(([u, v], i) => alguien(u, v, ZP, 1, (18 - v) * .15, i * 7 + 3)); alguien(29.4, 18, Z(h), -1, 0, 11); alguien(27.2, 21.2, Z(h), -1, -.2, 25); alguien(2, 14.6, ZP, 1, 0, 13); alguien(2, 19, ZP, 1, 0, 23); alguien(5.4, 15.2, ZP, -1, 0, 8); alguien(5.4, 24.2, Z(zb), 1, -.4, 16); alguien(14, 27.3, Z(zb), .5, -1, 21); for (const [u, v] of [[3, 12], [3, 18], [3, 24.5], [11, 28]]) mesa(u, v, 3, Z(zb), u); }

  /* de noche, la luz cálida de las dos terrazas y del vestíbulo */
  { const F = O.buf(M.calido, false, 8), en = (u, v, a, b, z) => F.quad(p3(P(u - a, v - b), z), p3(P(u + a, v - b), z), p3(P(u + a, v + b), z), p3(P(u - a, v + b), z)), al = (u0, u1, v) => F.quad(p3(P(u0, v), Z(-.6)), p3(P(u1, v), Z(-.6)), p3(P(u1, v), Z(3)), p3(P(u0, v), Z(3)));
    en(3, 3.4, 2.8, 3.2, Z(.04)); en(8.4, 3.4, 2.7, 3.2, Z(.04)); en(13.6, 4, 2.3, 2.7, Z(.04)); for (const u of [19.5, 25, 30.5]) { en(u, 3.4, 3.2, 3.1, Z(.04)); al(u - 3, u + 3, VH - .18); } al(5.4, 11, VH - .18); }

  /* ── 9. la entrada: botellas gigantes, fila con vallas, la mesa de los sombreros, paradero y postes ── */
  { const zg = (u, v) => zs(P(u, v)) + .17, botella = (u, v) => { const p = P(u, v), z = zg(u, v), c = (z0, h, r0, r1, m) => cyl(O.parts, p, z + z0, r0, r1, h, m, 18); c(0, 1.5, .46, .46, M.bot); c(1.5, .45, .46, .15, M.bot); c(1.95, .5, .15, .14, M.bot); c(2.45, .22, .18, .18, M.osc); c(.4, .82, .475, .475, M.bot2); rotulo(Bc, A, 'etiq', [p[0] + NV[0] * .485, p[1] + NV[1] * .485], NV, .5, .62, z + .5); }; botella(7.4, -.85); botella(11.75, -.55);
    const reja = (u0, v0, u1, v1) => { for (const h of [.12, 1.05]) viga(M.alum, [u0, v0, zg(u0, v0) + h], [u1, v1, zg(u1, v1) + h], .035, .035); for (let k = 0; k <= 9; k++) { const u = lerp(u0, u1, k / 9), v = lerp(v0, v1, k / 9), z = zg(u, v); poste(M.alum, u, v, z + (k % 9 ? .12 : 0), k % 9 ? .93 : 1.08, .013, 5); } }; reja(3.4, -1.7, 5.4, -1.7); reja(5.5, -1.7, 7.5, -1.7); 
    [[4, -.9, 1, 0], [4.8, -.7, 1, .2], [5.5, -1, 1, 0], [6.4, -.8, 1, 0], [8.8, -1.6, 0, 1], [9.7, -1.9, -.4, 1]].forEach(([u, v, a, b], i) => alguien(u, v, zg(u, v), a, b, i * 11 + 5)); alguien(10.8, -.1 - .9, zg(10.8, -1), -.6, -1, 13);
    /* sombreros aguadeños sobre su mesa */
    { const u = 1.3, v = -1.5, z = zg(u, v); cubo(M.madera, u - .75, v - .32, u + .75, v + .32, z + .74, .04); for (const s of [-.68, .68]) for (const t of [-.26, .26]) poste(M.metal, u + s, v + t, z, .74, .02, 5); for (let k = 0; k < 6; k++) { const a = u - .55 + (k % 3) * .52, b = v - .15 + ((k / 3) | 0) * .32; poste(M.sombrero, a, b, z + .79, .012, .19, 14); cyl(O.parts, P(a, b), z + .8, .1, .075, .11, M.sombrero, 12, false); cyl(O.parts, P(a, b), z + .8, .103, .101, .025, M.osc, 12, false); } alguien(u, v + .75, z, 0, -1, 20); }
    /* señal reglamentaria, luminarias y postes de madera de la calle 2 Este con sus cables */
    { const p = norte(8.1, 4646, 4646, 1)[0], z = zs(p); cyl(O.parts, p, z, .03, .03, 2.6, O.M.poste, 6, false); box(O.parts, p, z + 2, .5, .03, .6, DU, M.bla, false); } for (const x of [4612, 4658.6, 4676]) { const p = norte(8.2, x, x, 1)[0], z = zs(p); K.luminaria(p, z, NV, 8.4, 2.2, O.M.poste); LUCES.push([p[0], p[1] - 2.4, z - .15, 11]); }
    const Q = [[4682.6, 2849], [4681.4, 2868], [4680.6, 2886]].map((p, i) => [p[0] - .9, p[1]]); let ant = null; Q.forEach((p, i) => { const z = zs(p), D = [.998, -.05]; for (const s of i === 1 ? [-.8, .8] : [0]) cyl(O.parts, [p[0] + s * .2, p[1] + s], z - .4, .15, .11, 9.4, M.madera, 8); box(O.parts, p, z + 8.2, 2, .1, .12, D, M.madera, false); if (ant) for (const s of [-.8, 0, .8]) { let a = null; for (let k = 0; k <= 6; k++) { const t = k / 6, b = [lerp(ant[0], p[0], t) + s, lerp(ant[1], p[1], t), lerp(zs(ant), z, t) + 8.35 - 1.8 * t * (1 - t)]; if (a) beam(O.parts, a, b, .025, .025, M.osc, false); a = b; } } ant = p; }); }
  charcos(LUCES);
  const g = O.fin(); G.scene.add(g); TUTA.group = g; TUTA.tri = O.tri; TUTA.P = P; TUTA.ready = true;
}
