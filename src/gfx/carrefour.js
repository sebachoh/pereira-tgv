/* ───────── El viejo Carrefour, después Jumbo (avenida del Río n.º 7-02, Pereira) ─────────
   El hipermercado de la glorieta de la avenida del Río con la carrera 4.ª. Abrió como Carrefour en diciembre de 2003, pasó a Jumbo en 2013
   y está cerrado. Es un solo edificio con dos épocas, y las dos están aquí: HIPER.epoca('carrefour' | 'jumbo') cambia pintura, avisos y banderines.

   · Planta, cotas de cubierta, muros y andenes: cartografía 1:1.000 del IGAC (capas Construccion_R y Muro).
   · Fachadas: Street View de marzo de 2013 (Carrefour) y octubre de 2013 (Jumbo); cubiertas, de la foto satelital.
   · Avenida del Río: dos cajas de paneles sobre pilares, con el parqueadero cubierto debajo; entre ellas, muro de bloque, la entrada de
     clientes con su marquesina y el ventanal curvo; por encima de todo, la cornisa gris inclinada. Delante, el muro con matas, la rampa,
     la bahía de los taxis con su toldo de dos bóvedas y las jardineras.
   · Carrera 4.ª: galería de vidrio y persianas con postes de acero y el cilindro de la esquina; al lado, el portón del patio.
   · Suroriente: cuerpo de bloque con la aleta de color, el bloque alto de atrás y la tapia del patio de carga.
   Las calles no se tocan: solo se asienta el lote (padHiper). Aproximado: el interior del parqueadero, lo que no da a la calle, el patio
   occidental y la posición de carros y matas. Por dentro la tienda no se recorre. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { beam, box, cyl } from './victoria.js';
import { Obra, Mascara, dentro, dlinea, bbox, rnd, suelo } from './bloques.js';
import { kit } from './plazasol.js';
import { Lienzo, PALO } from './coomnes.js';
import { arbol } from './arboles.js';
import { poner } from './carros.js';

export const HIPER = { ready: false, group: null, tri: 0, carros: 0, actual: 'carrefour' };

/* ───────── ejes: u por el muro de atrás, de occidente a suroriente; v hacia la avenida ───────── */
const A0 = [3847.5, 3642.2], UX = .858, UY = -.5136, EU = [UX, UY], EV = [-UY, UX];
const P = (u, v) => [A0[0] + u * UX - v * UY, A0[1] + u * UY + v * UX], PL = Q => Q.map(q => P(q[0], q[1]));
const uv = (x, y) => { const a = x - A0[0], b = y - A0[1]; return [a * UX + b * UY, -a * UY + b * UX]; };
const tabla = T => u => { if (u <= T[0][0]) return T[0][1]; const n = T.length - 1; if (u >= T[n][0]) return T[n][1]; let k = 0; while (T[k + 1][0] < u) k++; return lerp(T[k][1], T[k + 1][1], (u - T[k][0]) / (T[k + 1][0] - T[k][0])); };
/* la fachada curva de la avenida y el borde del andén alto (el muro de las matas) */
const F = tabla([[-.8, 88.1], [7.1, 90.1], [16.4, 92.3], [26.1, 93.8], [40.8, 95.4], [53.4, 95.9], [61.5, 95.6], [68.6, 95.4], [76.9, 94.7], [91.6, 92.6], [102.9, 90.5], [113, 88.1], [121, 85.6], [128.6, 82.9]]);
const BORDE = [[-25.1, 83.6], [-17.2, 87], [-8.4, 91.1], [1.7, 95], [7.1, 96.6], [15.2, 97.8], [24.2, 97.9], [29.8, 97.3], [40.4, 97.2], [40.5, 97.4], [64, 97.4], [64.1, 99], [90, 99], [90.1, 96.8], [100.4, 97.2], [108.6, 96.1], [115.8, 94.1], [122, 91.8]];
const g = tabla(BORDE);
const ZF = 1376.3, ZC = 1374.6, ZE = 1375.4, H0 = 4.3, H1 = 8.9, H2 = 11.3;   /* andén alto y tienda, bahía, patio; pie y remate de las cajas y de la cornisa */
const CU = -28.3, CV = 62, CR = 13.3;                                          /* el cilindro */
const UE = 128.6, ZR = 1387.4;
const EDIF = PL([[-31.8, -8.2], [-23.3, -8.2], [-23.2, 0], [129, 0], [136.4, 1.2], [136.4, 8.4], [166.5, 8.4], [166.4, 41.7], [152.5, 41.7], [152.6, 75], [128.6, 75], [128.6, 82.9], [113, 88.1], [91.6, 92.6], [68.6, 95.4], [40.8, 95.4], [16.4, 92.3], [-.8, 88.1], [-.8, 84.4], [-22.2, 77.3], [-31.8, 72], [-39, 66], [-41, 58], [-38, 51.5], [-31.8, 48]]);
const PATIO = PL([[-31.8, 57], [-56.8, 57], [-55.2, 41.7], [-52, 30.5], [-48.1, 21.1], [-42.5, 8], [-41, -8.2], [-31.8, -8.2]]);
const LOTE = PL([[-60, -14], [170, -14], [186, 20], [186, 62], [158, 82], [126, 98], [94, 107], [60, 112], [10, 108], [-30, 90], [-60, 62]]);
const BB = bbox(LOTE, 14), sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const zPatio = v => 1376.8 + .05 * Math.max(0, 57 - v);
const zRampa = u => lerp(ZF, ZC + .1, clamp((u - 65) / 24, 0, 1));

/* ───────── el suelo del lote ─────────
   top: lo que se pisa. corte: la malla que se dibuja, a cuadros de 6 m; en el borde del andén alto se queda abajo, para no asomar por fuera
   del muro (lo de dentro lo tapan los pisos del módulo). */
function nivel(x, y, z, corte) {
  if (x < BB[0] || x > BB[2] || y < BB[1] || y > BB[3]) return z;
  const [u, v] = uv(x, y);
  if (dentro(x, y, EDIF)) { const d = corte ? dlinea(x, y, EDIF, true) : 9; if (d >= 6.5) return (u > UE + 2 ? ZE : ZF) - (corte ? .5 : 0); return v < 45 && !(u < -20) ? Math.min(z, 1384) : ZC - .5; }
  if (dentro(x, y, PATIO)) return zPatio(v) - (corte ? .15 : 0);
  /* el andén alto, la rampa, las gradas y la bajada de carros al patio */
  if (u > -25 && u < 122 && v < g(u) && v > 70) return corte ? ZC - .5 : ZF;
  if (u >= 122 && u < 136 && v < 91.8 && v > 75) { const h = lerp(ZF, ZE, sm((u - 122) / 13)); return corte ? Math.min(h, ZE) - .3 : h; }
  /* atrás la ladera se peina para que no tape la cubierta */
  const dE = dlinea(x, y, EDIF, true);
  if (u > 150 && u < 196 && v > 27 && v < 62) { const d = Math.max(0, u - 184, 31 - v); z = lerp(z, ZE, 1 - sm(d / 10)); if (!d) return z; if (v < 45) return z; }
  if (v < 45 && u > -32) { const t = Math.min(z, 1385.8 + .62 * dE); return u > 150 ? lerp(z, t, 1 - sm((dE - 6) / 14)) : t; }
  /* la bahía de los taxis */
  const f = sm((u + 9) / 14) * (1 - sm((u - 100) / 20));
  if (f > 0 && v > 80) { const w = v < 105.3 ? 1 : 1 - sm((v - 105.3) / 7); z = lerp(z, ZC, f * w); if (corte && v < 105.3) z = Math.min(z, lerp(z, ZC - .12, f)); }
  /* atrio de la esquina y patio del suroriente */
  if (u < 6 && v > 45) { const d = Math.max(0, Math.hypot(u - CU, v - CV) - CR); z = lerp(z, 1376.1, (1 - sm((d - 5) / 9)) * (1 - f)); }
  if (u >= 122 && u < 195 && v >= 55) { const dx = Math.max(0, u - 176), dy = Math.max(0, v - 78); z = lerp(z, ZE, 1 - sm(Math.hypot(dx, dy) / 9)); }
  return z;
}
export function padHiper() { const pad = { x0: BB[0], y0: BB[1], x1: BB[2], y1: BB[3], calles: true, top: (x, y, z) => nivel(x, y, z, false), cut: (x, y, z) => nivel(x, y, z, true) }; (W.pads = W.pads || []).push(pad); HIPER.pad = pad; }

/* ───────── antes de levantar la ciudad ───────── */
export function prepHiper() {
  if (!HIPER.pad || !W.ways || !W.bHide || !W.cellPT) return;
  for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (!W.bHide[b] && x > BB[0] && x < BB[2] && y > BB[1] && y < BB[3] && dentro(x, y, EDIF)) W.bHide[b] = 1; }
  /* la bahía viene en el mapa como vía de servicio recta: la tiende este módulo */
  for (const Q of W.ways) { if (Q.rio || Q.cls !== 6 || Q.length !== 4) continue; const a = uv(Q[0], Q[1]), b = uv(Q[2], Q[3]); if (Math.min(a[0], b[0]) > -5 && Math.max(a[0], b[0]) < 130 && Math.min(a[1], b[1]) > 95 && Math.max(a[1], b[1]) < 112) for (const k of ['sinCalzada', 'sinAnden', 'sinPoste', 'sinFarola']) Q[k] = () => true; }
  { const prev = W.sinZona; W.sinZona = (x, y) => (prev && prev(x, y)) || (x > BB[0] && x < BB[2] && y > BB[1] && y < BB[3] && dentro(x, y, EDIF)); }
  const m = new Mascara(BB[0], BB[1], BB[2], BB[3], 2); m.poli(EDIF, 2.5); m.poli(PATIO, 1); m.poli(PL([[-30, 70], [-30, 92], [10, 107], [95, 107], [125, 97], [160, 84], [184, 62], [150, 40]]), 0); m.aplica();
  const pon = (u, v, h, e) => { const p = P(u, v); arbol(p[0], p[1], h, e); };
  for (const [u, v, h] of [[-9.5, 95.5, 12.5], [-6.5, 97.6, 9.5], [22, 107.5, 10], [58, 108.5, 11.5], [88, 107, 9]]) pon(u, v, h, 'real');
  for (const [u, v, h] of [[52, 107.4, 4.6], [70.5, 97.6, 3.4], [58.5, 97, 3.2]]) pon(u, v, h, 'plumosa');
  for (let k = 0; k < 15; k++) pon(4 + k * 8.8, -5.5 - (k * 7 % 5), 6 + (k * 5 % 4), ['mango', 'ficus', 'almendro', 'mango', 'guayacan'][k % 5]);
  for (let k = 0; k < 6; k++) pon(-58 - (k % 2) * 4, 50 - k * 9, 8 + (k * 3 % 4), ['mango', 'ficus', 'saman'][k % 3]);
  HIPER.listo = true;
}

/* ───────── avisos de cada época ───────── */
function calcas(ep) {
  const A = new Lienzo(2048, 1024), T0 = (T, t, x, y, h, col, est, fam, luz) => { T.texto(t, x, y, h, col, est, fam || PALO); const e = T.e; e.fillStyle = luz || '#000'; e.textAlign = 'center'; e.textBaseline = 'alphabetic'; e.font = T.c.font; e.fillText(t, T.X(x), T.Y(y)); };
  const forma = (T, Q, col, luz) => { for (const [c, k] of [[T.c, col], [T.e, luz]]) { c.fillStyle = k; c.beginPath(); Q.forEach((q, i) => { const a = q.map((n, j) => (j & 1 ? T.Y(n) : T.X(n))); if (!i) c.moveTo(a[0], a[1]); else if (a.length === 2) c.lineTo(a[0], a[1]); else c.quadraticCurveTo(a[0], a[1], a[2], a[3]); }); c.closePath(); c.fill(); } };
  const disco = (T, x, y, r, col, luz) => { for (const [c, k] of [[T.c, col], [T.e, luz]]) { c.fillStyle = k; c.beginPath(); c.arc(T.X(x), T.Y(y), r * T.sx, 0, 6.2832); c.fill(); } };
  if (ep === 'carrefour') {
    /* letras sueltas azules con su sombra, «Chévere.» en rojo y las dos flechas */
    const marca = (T, s) => { const SER = 'Georgia, "Times New Roman", serif';
      for (const [d, a, b] of [[.07, '#101a3e', '#000'], [0, '#2546a4', '#4a78ff']]) T0(T, 'Carrefour', 4.7 * s + d, 1.75 * s - d, 2.05 * s, a, 'bold', SER, b);
      for (const [d, a, b] of [[.05, '#5a0c10', '#000'], [0, '#c9252b', '#ff5148']]) T0(T, 'Chévere.', 6.3 * s + d, .5 * s - d, 1.05 * s, a, 'italic bold', SER, b);
      const x = 9.75 * s, y = .95 * s, k = s;
      forma(T, [[x, y + 1.3 * k], [x + 1.25 * k, y + 2.6 * k], [x + .75 * k, y + 1.3 * k, x + 1.25 * k, y]], '#c9252b', '#ff5148');
      forma(T, [[x + 1.75 * k, y + 2.75 * k], [x + 2.6 * k, y + 2.75 * k], [x + 4.1 * k, y + 1.3 * k], [x + 2.6 * k, y - .15 * k], [x + 1.75 * k, y - .15 * k], [x + .9 * k, y + 1.3 * k, x + 1.75 * k, y + 2.75 * k]], '#2546a4', '#4a78ff');
      T.c.save(); T.c.globalCompositeOperation = 'destination-out'; T.c.beginPath(); T.c.ellipse(T.X(x + 2.6 * k), T.Y(y + 1.3 * k), .62 * k * T.sx, .5 * k * T.sx, 0, 0, 6.3); T.c.rect(T.X(x + 2.6 * k), T.Y(y + 1.5 * k), .75 * k * T.sx, .4 * k * T.sx); T.c.fill(); T.c.restore(); };
    A.add('marca', 14, 3.9, 92, T => marca(T, 1));
    A.add('cumple', 15, 3.9, 44, T => { T.grad(0, 0, 15, 3.9, '#e9553c', '#c72f3a'); T.luz(0, 0, 15, 3.9, '#5c4a48'); T.r(9.2, 0, 5.8, 3.9, '#dfe9ee'); T.c.fillStyle = '#cf3a3c'; T.c.beginPath(); T.c.arc(T.X(8.6), T.Y(1.9), 2.6 * T.sx, 0, 6.3); T.c.fill();
      const s = 'italic 900'; T0(T, '2013', 5.6, 2.75, .95, '#ffffff', s, PALO, '#fff'); T0(T, 'Cumple', 4.6, 1.2, 1.75, '#ffffff', s, PALO, '#fff'); T0(T, 'Chévere.', 5.6, .32, .85, '#f8e34a', s, PALO, '#f8e34a'); for (const [x, c] of [[1.2, '#f5c93c'], [1.9, '#5cb8d8'], [8.6, '#8cc152'], [.9, '#fff']]) T.aro(x, 2.6 - (x % 1), .28, c, .16); T.c.fillStyle = '#3f8fd2'; T.c.beginPath(); T.c.arc(T.X(13.6), T.Y(2), 1.05 * T.sx, 0, 6.3); T.c.fill(); T0(T, 'Ahorra', 13.6, 1.85, .5, '#fff', '700', PALO, '#fff'); for (let k = 0; k < 9; k++) { T.r(9.8 + k * .32, .2 + (k % 3) * .5, .26, 2 + (k % 4) * .35, ['#c9362f', '#f2ede4', '#e0a93a', '#4a6ea8'][k % 4]); } });
    A.add('vive', 11.5, 3.3, 44, T => { T.r(0, 0, 11.5, 3.3, '#1f4f9e'); T.luz(0, 0, 11.5, 3.3, '#2a3450'); T.r(4, .5, 2.6, 2.2, '#e2572f'); T0(T, 'vive', 5.3, 1.35, 1.1, '#fff', 'italic 900', PALO, '#fff'); T0(T, 'más', 5.3, .65, .6, '#ffe14a', 'italic 900', PALO, '#ffe14a'); T0(T, 'si vienes más,', 9, 2.3, .62, '#fff', '600', PALO, '#fff'); T0(T, 'recibes más.', 9, 1.6, .62, '#fff', '600', PALO, '#fff'); T0(T, 'Inscríbete gratis', 9, .8, .42, '#ffe14a', '600', PALO, '#ffe14a'); T0(T, 'exclusivo para ti', 2, 1.2, .42, '#cfe0ff', '600', PALO, '#cfe0ff'); });
    A.add('pasa', 20, 1.35, 60, T => { T.r(0, 0, 20, 1.35, '#e9f1f5'); T.r(0, 0, 20, .12, '#8fb7d3'); T.luz(0, 0, 20, 1.35, '#30383c'); T0(T, 'REINVENTAMOS LA FORMA DE HACER MERCADO', 10.4, .42, .72, '#3b6ea5', '600', PALO); T.r(.35, .15, .3, 1, '#e08a3c'); });
  } else {
    /* el disco verde con el punto arriba a la derecha */
    A.add('marca', 5.2, 5.2, 92, T => { disco(T, 2.5, 2.5, 2.5, '#e9efe6', '#9fb8a0'); disco(T, 4.35, 4.45, .55, '#e9efe6', '#9fb8a0'); disco(T, 2.5, 2.5, 2.26, '#35a04a', '#1f8f38'); disco(T, 4.35, 4.45, .4, '#7cc24a', '#6cc23a'); T0(T, 'JUMBO', 2.5, 2.35, 1.12, '#ffffff', '900', '"Arial Rounded MT Bold", ' + PALO, '#fff'); T0(T, 'cencosud', 2.5, 1.35, .62, '#ffffff', '600', PALO, '#fff'); });
    A.add('vive', 11.5, 3.3, 44, T => { T.r(0, 0, 11.5, 3.3, '#eef0ea'); T.luz(0, 0, 11.5, 3.3, '#3c4038'); T.r(7.2, .15, 4.15, 3, '#6fb43c'); T0(T, 'Conoce por qué', 9.27, 2.35, .5, '#fff', '600', PALO, '#fff'); T0(T, 'la calidad', 9.27, 1.6, .7, '#fff', 'italic 700', PALO, '#fff'); T0(T, 'no te cuesta más', 9.27, .8, .46, '#fff', '700', PALO, '#fff'); for (let k = 0; k < 12; k++) { T.c.fillStyle = ['#d9543c', '#f0b13a', '#7fae4a', '#b94a62'][k % 4]; T.c.beginPath(); T.c.arc(T.X(1 + (k % 6) * 1.05), T.Y(.75 + (k > 5) * 1.1), .5 * T.sx, 0, 6.3); T.c.fill(); } });
  }
  return A;
}
const PINT = {
  carrefour: { panel: 0x98a95a, muro: 0x1f4798, cil: 0x18235a, bloque: 0xa09e96, banda: 0x213c86, marq: 0x98a95a },
  jumbo: { panel: 0xdec9a8, muro: 0xc9a894, cil: 0xdac3a2, bloque: 0xe4d6bf, banda: 0xdec9a8, marq: 0xe0cdae } };
const BANDERAS = { carrefour: [[.8, .06, .1], [.95, .7, .05], [.05, .45, .2], [.05, .2, .65], [.9, .25, .45], [.95, .4, .05]], jumbo: [[.15, .55, .12], [.9, .75, .1], [.45, .7, .15], [.85, .85, .6]] };
const cambia = {};
export function epoca(k) { if (!PINT[k]) return; HIPER.actual = k; for (const m in cambia) cambia[m].color.setHex(PINT[k][m]); if (HIPER.solo) for (const e in HIPER.solo) for (const o of HIPER.solo[e]) o.visible = e === k; HIPER.carteles && HIPER.carteles(k); }
HIPER.epoca = epoca;
/* en Mundo Libre: al pie del aviso se cambia de época */
export function accionHiper(x, y, accion) { if (!HIPER.ready || Math.hypot(x - HIPER.puesto.x, y - HIPER.puesto.y) > 3.5) return false; const j = HIPER.actual === 'carrefour'; accion(j ? 'Ver cuando era Jumbo' : 'Ver cuando era Carrefour', j ? 'Desde 2013 fue Jumbo' : 'Abrió como Carrefour en diciembre de 2003', () => epoca(j ? 'jumbo' : 'carrefour')); return true; }

/* ───────── la obra ───────── */
export function buildHiper() {
  if (!HIPER.listo) return;
  const O = new Obra('hiper-rio'), Om = new Obra('hiper-rio-menudo'), K = kit(O), { p3, mix, pano } = K, R = rnd(2003), DS = THREE.DoubleSide, SL = O.S, LUCES = [];
  const std = (col, o) => new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: .85, metalness: 0 }, o || {})), rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const sucio = (c, w, h, n, a) => { for (let k = 0; k < n; k++) { c.fillStyle = R() < .6 ? `rgba(50,48,42,${a * R()})` : `rgba(255,255,250,${a * R()})`; c.fillRect(R() * w, R() * h, 1 + R() * 5, 1 + R() * 5); } };
  /* paneles de fachada: juntas verticales y escurridos (una vuelta, 4,8 m) */
  const tPan = () => rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#f2f2ee'; c.fillRect(0, 0, w, h); for (let k = 0; k < 60; k++) { c.fillStyle = `rgba(60,58,50,${R() * .05})`; c.fillRect(R() * w, 0, 3 + R() * 16, h); } for (let x = 0; x < w; x += w / 4) { c.fillStyle = 'rgba(20,20,18,.3)'; c.fillRect(x, 0, 2, h); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x + 2, 0, 2, h); } sucio(c, w, h, 900, .05); }));
  /* bloque de concreto de cara rugosa (una vuelta, 3,2 m: 16 hiladas de 20 cm) */
  const tBlo = () => rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#cfcfcb'; c.fillRect(0, 0, w, h); for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { const q = 214 + R() * 26 | 0; c.fillStyle = `rgb(${q},${q},${q - 4})`; c.fillRect((i + (j & 1) * .5) * 64 + 1.5, j * 32 + 1.5, 61, 29); } sucio(c, w, h, 9000, .12); c.fillStyle = 'rgba(40,40,36,.34)'; for (let j = 0; j < 16; j++) { c.fillRect(0, j * 32, w, 2); for (let i = 0; i < 8; i++) c.fillRect((i + (j & 1) * .5) * 64, j * 32, 2, 32); } }));
  const mPan = std(0, { map: tPan(), roughness: .6, side: DS }), mCil = std(0, { map: tPan(), roughness: .38, metalness: .12, side: DS }), mBan = std(0, { map: tPan(), roughness: .6, side: DS }), mMur = std(0, { map: tPan(), roughness: .75, side: DS }), mMar = std(0, { roughness: .7, side: DS }), mBlo = std(0, { map: tBlo(), roughness: .95, side: DS });
  Object.assign(cambia, { panel: mPan, cil: mCil, banda: mBan, muro: mMur, marq: mMar, bloque: mBlo });
  const mBlG = std(0x94928b, { map: mBlo.map, roughness: .95, side: DS }), mCor = std(0x474c49, { map: tPan(), roughness: .8, side: DS }), mLam = std(0xb9bfc2, { map: mCor.map, roughness: .5, metalness: .3, side: DS });
  const mNeg = std(0x1c1e20, { roughness: .7, side: DS }), mCon = std(0xa19f97, { side: DS }), mCie = std(0x55564f, { side: DS }), mPen = std(0x4b4a45, { side: DS }), mPiso = std(0x3a3b3b), mAce = std(0x9aa0a4, { roughness: .4, metalness: .5 }), mAzO = std(0x1d2c5c, { roughness: .6, side: DS }), mTub = std(0xffffff, { emissive: 0xf4f8ff, emissiveIntensity: 1.3 }), mRoj = std(0xa8322c), mPost = std(0x2b3138, { roughness: .5, metalness: .3 });
  /* ventanal: retícula clara, vidrio verdoso y, detrás, las luces de la tienda (una vuelta, 5,4 × 8,9 m) */
  const vent = n => tex(512, 832, (c, w, h) => { if (n) { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#5a6a6a'); q.addColorStop(.45, '#d8e2d8'); q.addColorStop(1, '#fff2cf'); c.fillStyle = q; c.fillRect(0, 0, w, h); }
    else { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#5e8a92'); q.addColorStop(.35, '#35565e'); q.addColorStop(1, '#22343a'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(200,225,230,.13)'; for (let k = 0; k < 5; k++) { c.beginPath(); const x = R() * w; c.moveTo(x, 0); c.lineTo(x + 70, 0); c.lineTo(x - 60, h); c.lineTo(x - 130, h); c.fill(); }
      c.fillStyle = 'rgba(235,245,240,.75)'; for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) c.fillRect(20 + i * 104 + j * 12, 250 + j * 46, 40 - j * 5, 4); for (let i = 0; i < 9; i++) { c.fillStyle = ['rgba(190,70,55,.4)', 'rgba(220,200,160,.35)', 'rgba(60,100,150,.4)'][i % 3]; c.fillRect(i * 58, h - 120, 44, 90); } }
    c.fillStyle = n ? '#000' : '#c3cbcc'; for (let i = 0; i < 4; i++) c.fillRect(i * w / 4 - 3, 0, 7, h); c.fillRect(w - 3, 0, 3, h); for (let j = 0; j <= 7; j++) c.fillRect(0, j * h / 7 - 3, w, 6); });
  const mVen = std(0xffffff, { map: rep(vent(false)), emissiveMap: rep(vent(true)), emissive: 0xffffff, emissiveIntensity: 0, roughness: .18, metalness: .35, side: DS }); mVen.userData.night = .8;
  /* persiana de lámina de la galería y reja de barrotes */
  const mPer = std(0xffffff, { side: DS, map: rep(tex(64, 128, (c, w, h) => { c.fillStyle = '#23282b'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { c.fillStyle = '#7d8487'; c.fillRect(0, y, w, 7); c.fillStyle = '#a9b0b2'; c.fillRect(0, y, w, 2); } })) });
  const mRej = std(0xffffff, { side: DS, alphaTest: .4, map: rep(tex(64, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#6c7376'; for (let x = 2; x < w; x += 16) c.fillRect(x, 0, 5, h); c.fillRect(0, 2, w, 6); })) });
  /* cubierta: lámina con el verdín amarillento de la foto satelital; la franja del frente, limpia */
  const techoM = (b, v) => std(0xffffff, { roughness: .8, side: DS, map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = b; c.fillRect(0, 0, w, h); if (v) for (let k = 0; k < 90; k++) { c.fillStyle = ['rgba(120,112,60,.14)', 'rgba(190,180,110,.13)', 'rgba(80,80,66,.12)'][k % 3]; c.fillRect(R() * w, 0, 8 + R() * 60, h); } for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(0,0,0,.13)'; c.fillRect(x, 0, 3, h); } for (let x = 0; x < w; x += 128) { c.fillStyle = 'rgba(30,28,20,.38)'; c.fillRect(x, 0, 5, h); } sucio(c, w, h, 900, .08); })) });
  const mTeV = techoM('#a7a172', true), mTeG = techoM('#a9aaa9', false);
  /* matas de los muros: hojas recortadas */
  const mMat = std(0xffffff, { side: DS, alphaTest: .45, map: rep(tex(512, 128, (c, w, h) => { c.clearRect(0, 0, w, h); for (let k = 0; k < 900; k++) { const x = R() * w, l = h * (.35 + R() * .6), t = (R() - .5) * 60; c.strokeStyle = ['#4f7a2c', '#6d9638', '#8fae4c', '#3c6124'][(R() * 4) | 0]; c.lineWidth = 2 + R() * 3; c.beginPath(); c.moveTo(x, h); c.quadraticCurveTo(x + t * .2, h - l * .7, x + t, h - l); c.stroke(); } })) });
  const mAnd = std(0xffffff, { roughness: .95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#9b9a93'; c.fillRect(0, 0, w, h); sucio(c, w, h, 5000, .15); c.fillStyle = 'rgba(50,48,44,.35)'; for (let k = 0; k < 256; k += 64) { c.fillRect(k, 0, 2, h); c.fillRect(0, k, w, 2); } })) }), mPin = std(0xe9e6dc, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), mPiA = std(0xd9a52c, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });

  /* ── piezas ── */
  const FR = (u, w) => { const d = (F(u + .5) - F(u - .5)), l = Math.hypot(1, d); return P(u - d / l * w, F(u) + w / l); };   /* w metros por delante de la fachada curva */
  const tramos = (a, b, paso) => { const n = Math.max(1, Math.ceil(Math.abs(b - a) / paso)), L = []; for (let i = 0; i < n; i++) L.push([lerp(a, b, i / n), lerp(a, b, (i + 1) / n)]); return L; };
  /* paño por la curva: con la textura corrida, que no se corta entre tramos */
  const frente = (mat, u0, u1, w0, z0, w1, z1, tx, ty) => { const B = O.buf(mat); for (const [a, b] of tramos(u0, u1, 3)) { const h = Math.hypot(z1 - z0, w1 - w0); B.quad(p3(FR(b, w0), z0), p3(FR(a, w0), z0), p3(FR(a, w1), z1), p3(FR(b, w1), z1), [-b / tx, 0, -a / tx, 0, -a / tx, h / (ty || tx), -b / tx, h / (ty || tx)]); } };
  /* paño recto entre dos puntos (u, v), con lo de fuera a la derecha */
  const pared = (mat, a, b, z0, za, zb, t) => pano(O.buf(mat), P(...a), P(...b), z0, za, zb === undefined ? za : zb, t || 3.2);
  const plano = (mat, Q, zf, t, rot) => { const B = O.buf(mat), V = Q.map(q => new THREE.Vector2(q[0], q[1])); for (const f of THREE.ShapeUtils.triangulateShape(V, [])) { let q = f.map(i => Q[i]); if ((q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) < 0) q = [q[0], q[2], q[1]]; B.tri(...q.map(k => p3(P(k[0], k[1]), typeof zf === 'function' ? zf(k[0], k[1]) : zf)), q.flatMap(k => (rot ? [k[1] / t, k[0] / t] : [k[0] / t, k[1] / t]))); } };
  const zb = (...Q) => Math.min(...Q.map(q => suelo(...P(q[0], q[1])))) - .8;
  const caja = (mat, u, v, z, a, b, h, sombra) => box(O.parts, P(u, v), z, a, b, h, EU, mat, sombra);

  /* ── 1. pisos: andén alto, parqueadero, bahía, andén de la avenida, patio y sus muros ── */
  { const L = (Q, z, mat, t) => plano(mat, Q, z, t), bord = (a, b, d) => tramos(a, b, 3).map(q => q[0]).concat([b]).map(u => [u, g(u) + (d || 0)]);
    L([[-25, 74], ...bord(-25, 40.4), [40.4, 80], [-.8, 80]].filter(q => q[1] > 70), ZF + .02, mAnd, 2.4); L([[40.4, 80], [40.4, 97.4], [64, 97.4], [64, 99], [90, 99], [90, 80]], ZF + .02, mAnd, 2.4);
    { const B = O.buf(SL.asf); for (const [a, b] of tramos(90, 135, 2.5)) { const z = u => (u < 122 ? ZF : lerp(ZF, ZE, sm((u - 122) / 13))) + .03, e = u => (u < 122 ? g(u) - .1 : 91.8), k = u => Math.min(F(Math.min(u, UE)), 90) - 3; B.quad(p3(P(a, k(a)), z(a)), p3(P(b, k(b)), z(b)), p3(P(b, e(b)), z(b)), p3(P(a, e(a)), z(a)), [a / 4, 0, b / 4, 0, b / 4, 3, a / 4, 3]); } }
    /* la bahía, su bordillo y las cebras; el andén de la avenida tras las jardineras */
    O.cinta(PL([[2, 107], [10, 104], [18, 102.9], [40, 102.6], [66, 103], [92, 102.9], [106, 101.8], [122, 100.8]]), 2.1, .06, SL.asf, 4);
    O.losa(PL([[-8, 92], [1.7, 95.3], [8, 97], [15, 98], [24, 98.1], [40.4, 97.6], [40.4, 100.6], [18, 100.7], [8, 102], [-2, 105]]), null, .1, mAnd, 2.4, null, 4);
    O.losa(PL([[16, 105.2], [93, 105.2], [110, 103.2], [112, 106], [94, 107.2], [90, 107.6], [80, 111.4], [70, 115.8], [60, 118.2], [50, 117.8], [40, 114.8], [30, 111.8], [20, 108.9], [16, 107.8]]), null, .1, mAnd, 2.4, null, 4); O.losa(PL([[92, 97.2], [101, 97.6], [109, 96.5], [116, 94.5], [122, 92.2], [124, 96], [116, 98.6], [104, 99.6], [92, 100.7]]), null, .1, mAnd, 2.4, null, 4);
    for (const u of [13, 14.1, 15.2, 16.3]) O.cinta(PL([[u, 101.3], [u, 104.8]]), .28, .09, mPiA, 3);
    O.losa(PL([[128.8, 75.1], [152.8, 75.1], [153, 60.6], [183.8, 60.8], [170, 72], [152, 86], [135, 91.8]]), null, .07, SL.con, 5, null, 4); O.losa(PL([[153, 41.8], [166.6, 41.8], [183.6, 42], [183.6, 60.3], [153, 60.3]]), null, .07, SL.con, 5, null, 4);
    O.losa(PATIO, null, .06, SL.con, 5, null, 5); O.losa(PL([[-57, 57], [-55.4, 41.7], [-52.2, 30.5], [-48.3, 21.1], [-42.7, 8], [-41.2, -8.2], [-49, -8.2], [-51, 8], [-56.5, 21], [-60, 30], [-64, 42], [-66, 57]]), null, .05, SL.pas, 5, null, 4);
    /* atrio de la esquina, al pie del cilindro */
    { const Q = []; for (let k = 0; k <= 14; k++) { const a = 3.25 - k * .185; Q.push([CU + Math.cos(a) * (CR + 5), CV + Math.sin(a) * (CR + 5)]); } O.losa(PL([[-41.6, 57.4], ...Q, [-14, 84], [-22, 74]]), null, .1, mAnd, 2.4, null, 4); } }
  /* muros de color con sus matas */
  const muro = (Q, h, z1) => { const B = O.buf(mMur), M = Om.buf(mMat, false); let s = 0; for (let k = 0; k < Q.length - 1; k++) { const L = Math.hypot(Q[k + 1][0] - Q[k][0], Q[k + 1][1] - Q[k][1]); for (const [t0, t1] of tramos(0, 1, 3 / L)) { const a = P(...mix(Q[k], Q[k + 1], t0)), b = P(...mix(Q[k], Q[k + 1], t1)), z = z1 || (() => ZF + .45); B.wall(a, b, z(), z(), Math.min(suelo(...a), ZC) - .7, Math.min(suelo(...b), ZC) - .7, .3, 4.8);
        const l = L * (t1 - t0); for (const w of [-.55, -1.15]) { const p = P(...mix(Q[k], Q[k + 1], t0).map((n, i) => n + (i ? w : 0))), q = P(...mix(Q[k], Q[k + 1], t1).map((n, i) => n + (i ? w : 0))); M.quad(p3(p, z() - .1), p3(q, z() - .1), p3(q, z() + h), p3(p, z() + h), [s / 3.2, 0, (s + l) / 3.2, 0, (s + l) / 3.2, 1, s / 3.2, 1]); } s += l; } } };
  muro(BORDE.slice(2, 9), .85); muro([[90, 98.9], [92, 97.2], ...BORDE.slice(14)], .85);
  pared(mMur, [122, 91.8], [122, 88.5], ZE - .6, ZF + .1, ZF + .45);
  { /* las gradas de la entrada, del toldo al andén alto, y la rampa entre sus dos muros */
    for (let k = 0; k < 10; k++) caja(mCon, 52.2, 100.25 - k * .3, ZC - .5, 23.4, .3, .5 + (k + 1) * (ZF - ZC) / 10, false);
    for (const u of [46.4, 58]) for (const v of [97.6, 100.3]) cyl(O.parts, P(u, v), v > 99 ? ZC : ZF, .03, .03, 1, mAce, 6); for (const u of [46.4, 58]) beam(O.parts, p3(P(u, 97.6), ZF + 1), p3(P(u, 100.3), ZC + 1), .06, .06, mAce);
    const B = O.buf(mAnd), Bm = O.buf(mMur); for (const [a, b] of tramos(64, 90, 2.6)) { B.quad(p3(P(a, 99), zRampa(a) + .02), p3(P(b, 99), zRampa(b) + .02), p3(P(b, 100.7), zRampa(b) + .02), p3(P(a, 100.7), zRampa(a) + .02), [a / 2.4, 0, b / 2.4, 0, b / 2.4, .7, a / 2.4, .7]); Bm.wall(P(a, 100.8), P(b, 100.8), zRampa(a) + .95, zRampa(b) + .95, ZC - .6, ZC - .6, .22, 4.8); Bm.wall(P(a, 98.95), P(b, 98.95), ZF + .95, ZF + .95, ZC - .6, ZC - .6, .22, 4.8); } pared(mMur, [64, 97.4], [64, 100.8], ZC - .5, ZF + .95);
    /* jardineras de bloque de la avenida, con matas, y bolardos de la bahía */
    const Bj = O.buf(mBlo), M = Om.buf(mMat, false); for (const [a, b] of tramos(20, 92, 4)) { if (a > 47 && a < 55) continue; const z = ZC + .75; Bj.wall(P(a, 105.2), P(b, 105.2), z, z, zb([a, 106.5], [b, 106.5]), zb([a, 106.5], [b, 106.5]), .3, 3.2); Bj.wall(P(a, 106.6), P(b, 106.6), z, z, zb([a, 107.5], [b, 107.5]), zb([a, 107.5], [b, 107.5]), .3, 3.2); plano(SL.tie, [[a, 105.2], [b, 105.2], [b, 106.6], [a, 106.6]], z - .06, 3); for (const v of [105.6, 106.2]) M.quad(p3(P(b, v), z - .1), p3(P(a, v), z - .1), p3(P(a, v), z + .6), p3(P(b, v), z + .6), [0, 0, 1.25, 0, 1.25, 1, 0, 1]); }
    for (let u = 20; u < 64; u += 1.9) cyl(O.parts, P(u, 100.45), ZC - .1, .08, .08, .95, mAzO, 8); }

  /* ── 2. la fachada de la avenida ── */
  const REC = -1.8, CAJAS = [[-.8, 34], [96, UE]];
  for (const [a, b] of CAJAS) { frente(mPan, a, b, 0, ZF + H0, 0, ZF + H1, 4.8); frente(mCor, a, b, .06, ZF + H0 - .12, .06, ZF + H0 + .1, 4.8); }
  { const lado = (u, s) => { const a = FR(u, 0), b = FR(u, REC - .1); s > 0 ? pano(O.buf(mPan), b, a, ZF + H0, ZF + H1, ZF + H1, 4.8) : pano(O.buf(mPan), a, b, ZF + H0, ZF + H1, ZF + H1, 4.8); }; lado(34, 1); lado(96, -1); }
  /* la cornisa inclinada: canto, faldón, cielo del alero y remates */
  frente(mCor, -.8, UE, 0, ZF + H1, .02, ZF + H1 + .3, 4.8); frente(mCor, -.8, UE, .02, ZF + H1 + .3, -1.35, ZF + H2, 4.8); frente(mCor, 34, 96, REC, ZF + H1 + .01, 0, ZF + H1, 4.8); frente(mLam, -.8, UE, -1.35, ZF + H2, -1.7, ZF + H2, 4.8);
  { const B = O.buf(mCor); for (const u of [-.8, UE]) { const q = [FR(u, 0), FR(u, -1.35)]; B.tri(p3(q[0], ZF + H1), p3(q[1], ZF + H1), p3(q[1], ZF + H2), [0, 0, .3, 0, .3, .5]); } }
  /* bajo las cajas: pilares de bloque, paños ciegos y el parqueadero */
  const parqueo = (u0, u1, m0, m1, fondo, pil) => {
    const Q = tramos(u0, u1, 3).map(t => t[0]).concat([u1]), front = Q.map(u => uv(...FR(u, -.1))), piso = [[u0, fondo], [u1, fondo], ...front.slice().reverse()];
    plano(mPiso, piso, ZF + .04, 4); plano(mCie, piso, ZF + H0 + .02, 4);
    pared(mPen, [u1, fondo], [u0, fondo], ZF, ZF + H0); pared(mPen, [u0, fondo], [u0, F(u0) - .1], ZF, ZF + H0); pared(mPen, [u1, F(u1) - .1], [u1, fondo], ZF, ZF + H0);
    frente(mBlo, m0, m1, -.5, ZF, -.5, ZF + H0, 3.2); for (const u of pil) { const p = uv(...FR(u, -.6)); caja(mBlo, p[0], p[1], ZF - .1, 1, 1, H0 + .1); for (let v = p[1] - 8; v > fondo + 2; v -= 8) caja(mPen, p[0], v, ZF, .55, .55, H0, false); }
    for (let v = F((u0 + u1) / 2) - 3; v > fondo + 1; v -= 5) for (let u = u0 + 3; u < u1 - 2; u += 5.5) caja(mTub, u, v, ZF + H0 - .14, 1.5, .16, .08, false);
    for (let u = u0 + 2.5; u < u1 - 2; u += 2.6) { const B = O.bs(mPin); B.quad(p3(P(u, fondo + .3), ZF + .06), p3(P(u + .1, fondo + .3), ZF + .06), p3(P(u + .1, fondo + 5.2), ZF + .06), p3(P(u, fondo + 5.2), ZF + .06)); B.quad(p3(P(u, fondo + 11), ZF + .06), p3(P(u + .1, fondo + 11), ZF + .06), p3(P(u + .1, fondo + 15.8), ZF + .06), p3(P(u, fondo + 15.8), ZF + .06)); if (R() < .55) { poner(P(u + 1.35, fondo + 2.9), R() < .7 ? EV : [-EV[0], -EV[1]], ZF + .06); HIPER.carros++; } if (R() < .5) { poner(P(u + 1.35, fondo + 13.4), [-EV[0], -EV[1]], ZF + .06); HIPER.carros++; } } };
  parqueo(-.4, 33.8, 23.5, 33.8, 66, [2, 9.2, 16.4, 23.6]); parqueo(96.4, 128.2, 96.4, 99.5, 62, [99.6, 107, 114.4, 121.4, 127.6]);
  frente(mPan, 24.5, 26.7, -.44, ZF + 1, -.44, ZF + 3.6, 4.8);
  /* entre las cajas: bloque, ventanal, machones y la entrada */
  const VEN = (a, b, z0) => frente(mVen, a, b, REC, z0 || ZF + .45, REC, ZF + H1, 5.4, H1 - .45);
  frente(mBlo, 34, 41, REC, ZF, REC, ZF + H1, 3.2); VEN(41, 52); VEN(53.8, 75.5); frente(mBlo, 88, 96, REC, ZF, REC, ZF + H1, 3.2); frente(mBlo, 41, 75.5, REC + .05, ZF, REC + .05, ZF + .5, 3.2);
  for (const u of [52.9, 76.4, 87.6]) { const p = uv(...FR(u, REC + .35)); caja(mBlo, p[0], p[1], ZF - .1, 1.8, 1.6, H1 + .1); }
  for (const u of [43.7, 46.4, 49.1, 56.5, 59.2, 61.9, 64.6, 67.3, 70, 72.7]) { const p = FR(u, REC + .1); beam(O.parts, p3(p, ZF + .4), p3(p, ZF + H1), .1, .16, mAce, false); }
  { VEN(77.2, 87, ZF + 4.1); frente(mNeg, 77.2, 87, REC - .3, ZF, REC - .3, ZF + 3.3, 4); const B = O.buf(mVen); for (const [a, b] of [[77.6, 80.4], [80.7, 83.5], [83.8, 86.6]]) B.quad(p3(FR(b, REC - .15), ZF), p3(FR(a, REC - .15), ZF), p3(FR(a, REC - .15), ZF + 2.7), p3(FR(b, REC - .15), ZF + 2.7), [.0, .0, .5, 0, .5, .28, 0, .28]);
    frente(mMar, 76.2, 88, 1, ZF + 3.1, 1, ZF + 4.2, 4); frente(mMar, 76.2, 88, REC, ZF + 3.1, 1, ZF + 3.1, 4); frente(mMar, 76.2, 88, 1, ZF + 4.2, REC, ZF + 4.2, 4); for (const u of [76.2, 88]) pano(O.buf(mMar), FR(u, 1), FR(u, REC), ZF + 3.1, ZF + 4.2, ZF + 4.2, 4); LUCES.push([...FR(82, 1), ZF - .2, 7]); }
  /* el toldo azul: dos bóvedas sobre postes */
  for (const [a, b] of [[41, 51.4], [52.6, 63]]) { const B = O.buf(mAzO), n = 8, z = t => ZF + 2.5 + .95 * Math.sin(Math.PI * t), u = t => lerp(a, b, t); for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n; B.quad(p3(P(u(t0), 97), z(t0)), p3(P(u(t1), 97), z(t1)), p3(P(u(t1), 101.9), z(t1) - .25), p3(P(u(t0), 101.9), z(t0) - .25)); B.quad(p3(P(u(t1), 101.9), z(t1) - .6), p3(P(u(t0), 101.9), z(t0) - .6), p3(P(u(t0), 101.9), z(t0) - .25), p3(P(u(t1), 101.9), z(t1) - .25)); beam(O.parts, p3(P(u(t0), 101.7), z(t0) - .35), p3(P(u(t1), 101.7), z(t1) - .35), .07, .07, mAce, false); } for (const q of [a + .3, b - .3]) for (const v of [97.4, 101.6]) cyl(O.parts, P(q, v), v > 99 ? ZC - .1 : ZF - .1, .07, .07, (v > 99 ? ZF - ZC : 0) + 2.6, mAce, 8); LUCES.push([...P((a + b) / 2, 101), ZC - .1, 7]); }

  /* ── 3. la galería de la carrera 4.ª ── */
  { const a = [-21.6, 77.5], b = [-.8, 84.4], q = (t, w) => { const d = [.949, .315]; return [lerp(a[0], b[0], t) - d[1] * w, lerp(a[1], b[1], t) + d[0] * w]; }, zt = 1386.1, B = O.buf(mPer), Bv = O.buf(mVen), n = 7, fr = (M, z0, z1, w, U) => { for (let k = 0; k < n; k++) M.quad(p3(P(...q((k + 1) / n, w)), z0), p3(P(...q(k / n, w)), z0), p3(P(...q(k / n, w)), z1), p3(P(...q((k + 1) / n, w)), z1), U); };
    fr(B, ZF + .3, ZF + 3.3, -.4, [0, 0, 3, 0, 3, 3, 0, 3]); fr(O.buf(mRoj), ZF + 4.7, ZF + 6, -1.6); fr(Bv, ZF + 3.3, zt - .1, -1.4, [0, .35, .62, .35, .62, 1, 0, 1]); fr(B, zt - 1.1, zt, -.35, [0, 0, 3, 0, 3, 1.1, 0, 1.1]); fr(O.buf(mCon), ZF - 1, ZF + .3, -.35);
    for (let k = 0; k <= n; k++) { const p = P(...q(k / n, 0)); beam(O.parts, p3(p, ZF - .6), p3(p, zt), .2, .28, mAce); beam(O.parts, p3(p, zt - .1), p3(P(...q(k / n, -6)), zt + .3), .12, .2, mAce, false); if (k < n) for (const z of [ZF + 3.35, ZF + 4.7, zt - .05]) beam(O.parts, p3(p, z), p3(P(...q((k + 1) / n, 0)), z), .1, .14, mAce, false); }
    /* alero de lámina y, retranqueado, el vidrio alto que sube hacia el cilindro */
    const Bl = O.buf(mLam); Bl.quad(p3(P(...q(0, .3)), zt), p3(P(...q(1, .3)), zt), p3(P(...q(1, -6.4)), zt + .35), p3(P(...q(0, -6.4)), zt + .35)); const zu = t => lerp(1391, 1387.9, t); for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n; Bv.quad(p3(P(...q(t1, -6)), zt + .2), p3(P(...q(t0, -6)), zt + .2), p3(P(...q(t0, -6)), zu(t0)), p3(P(...q(t1, -6)), zu(t1)), [0, .5, .5, .5, .5, .5 + (zu(t0) - zt) / 9, 0, .5 + (zu(t1) - zt) / 9]); beam(O.parts, p3(P(...q(t0, -5.9)), zu(t0)), p3(P(...q(t1, -5.9)), zu(t1)), .2, .35, mAce); }
    HIPER.gal = q; }
  /* ── 4. el cilindro ── */
  { const n = 48, B = O.buf(mCil), Bb = O.buf(mBlo), Bg = O.buf(mRej), Bn = O.buf(mNeg), q = (k, r) => { const a = k / n * 6.28318; return P(CU + Math.cos(a) * r, CV + Math.sin(a) * r); }, z0 = ZF + 3.6, z1 = 1392, pie = 1374.8;
    for (let k = 0; k < n; k++) { const s = 6.28318 * CR / n; B.quad(p3(q(k, CR), z0), p3(q(k + 1, CR), z0), p3(q(k + 1, CR), z1), p3(q(k, CR), z1), [k * s / 4.8, 0, (k + 1) * s / 4.8, 0, (k + 1) * s / 4.8, 2.5, k * s / 4.8, 2.5]); const a = (k + .5) / n * 360, reja = a > 62 && a < 140;
      if (reja) { Bg.quad(p3(q(k, CR - .9), pie), p3(q(k + 1, CR - .9), pie), p3(q(k + 1, CR - .9), z0), p3(q(k, CR - .9), z0), [0, 0, 2, 0, 2, 4, 0, 4]); Bn.quad(p3(q(k, CR - 3), pie), p3(q(k + 1, CR - 3), pie), p3(q(k + 1, CR - 3), z0), p3(q(k, CR - 3), z0)); } else Bb.quad(p3(q(k, CR - .9), pie), p3(q(k + 1, CR - .9), pie), p3(q(k + 1, CR - .9), z0), p3(q(k, CR - .9), z0), [k * s / 3.2, 0, (k + 1) * s / 3.2, 0, (k + 1) * s / 3.2, 1.6, k * s / 3.2, 1.6]); }
    const D = r => Array.from({ length: n }, (_, k) => [CU + Math.cos(k / n * 6.28318) * r, CV + Math.sin(k / n * 6.28318) * r]); plano(mCie, D(CR), z0 + .02, 4); plano(mTeG, D(CR - .1), 1390.9, 6);
    { const a = 2.62, p = [CU + Math.cos(a) * (CR - .8), CV + Math.sin(a) * (CR - .8)]; box(O.parts, P(...p), 1375.9, 1.9, .3, 2.2, [EU[0] * -Math.sin(a) + EV[0] * Math.cos(a), EU[1] * -Math.sin(a) + EV[1] * Math.cos(a)], mAce); } LUCES.push([...P(-20, 79), 1376, 8]); }

  /* ── 5. los demás costados ── */
  { const zO = v => lerp(1392.4, 1391.6, clamp((v + 8) / 56, 0, 1));   /* occidente: bloque, cinta de vidrio y lámina */
    for (const [a, b] of tramos(48.5, -8.2, 6)) { pared(mBlo, [-31.8, a], [-31.8, b], zPatio(a) - 1, 1387.4); const p = [P(-31.8, a), P(-31.8, b)]; O.buf(mVen).quad(p3(p[0], 1387.4), p3(p[1], 1387.4), p3(p[1], 1389.7), p3(p[0], 1389.7), [0, .55, 1, .55, 1, .83, 0, .83]); pared(mLam, [-31.85, a], [-31.85, b], 1389.7, zO(a), zO(b)); beam(O.parts, p3(p[0], zPatio(a) - .5), p3(p[0], 1390), .35, .35, mAce); }
    const zW = u => lerp(1392.2, 1387.8, clamp((u + 31.8) / 31.8, 0, 1)); pared(mLam, [-31.8, -8.2], [-23.3, -8.2], 1383, zW(-31.8), zW(-23.3)); pared(mLam, [-23.3, -8.2], [-23.3, 0], 1383, zW(-23.3)); pared(mLam, [-23.3, 0], [0, 0], 1383, zW(-23.3), zW(0));
    plano(mTeG, [[-31.9, -8.4], [-23.2, -8.4], [-23.2, -.2], [0, -.2], [0, 78.3], [-19.8, 71.8], [-31.9, 60]], zW, 8, true); pared(mLam, [0, 0], [0, 80], 1387, 1387.8);
    pared(mBlG, [0, 0], [129, 0], 1382.5, ZR + .2);   /* atrás */
    /* suroriente */
    const CM = (a, b, z) => pared(mBlo, a, b, ZE - 1, z); CM([152.6, 75], [UE, 75], ZF + 9); pared(mPan, [UE, 75], [UE, 83], ZF + H0, ZF + H1, ZF + H1, 4.8); pared(mBlo, [UE + .05, 75], [UE + .05, 81.2], ZF - 1, ZF + H0); pared(mLam, [UE, 75], [UE, 81.6], ZF + H1, ZF + H2 - .3, ZF + H2);
    { const B = O.buf(mCor); B.quad(p3(P(152.6, 75.05), ZF + 8.2), p3(P(UE, 75.05), ZF + 8.2), p3(P(UE, 74.2), ZF + 10), p3(P(152.6, 74.2), ZF + 10), [0, 0, 5, 0, 5, .4, 0, .4]); }
    pared(mBlG, [152.6, 41.7], [152.6, 75], ZE - 1, 1385.9, 1385.9); plano(mTeG, [[UE, 41.6], [152.6, 41.6], [152.6, 74.3], [UE, 74.3]], (u, v) => 1385.7 + (v - 41.6) * .016, 8, true);
    caja(mPan, 152.2, 73.4, ZE - .6, 1.7, 3.8, 1387.2 - ZE + .6); caja(mPan, 142.2, 75.4, ZF + 2.7, 11.5, 1.5, 1.2);
    const rejilla = (u, v, z, a, b, ej) => box(O.parts, P(u, v), z, a, .16, b, ej, mNeg), lamas = (u, v, z, a, b, ej) => { rejilla(u, v, z, a, b, ej); for (let k = 0; k < 7; k++) box(O.parts, P(u, v), z + .08 + k * b / 7, a - .1, .26, .06, ej, mAce, false); };
    for (const u of [150, 147.6, 145.2, 131.6]) lamas(u, 75.05, ZF + 5.7, u < 140 ? 1.3 : 2, u < 140 ? 1.1 : 1.6, EU); for (const v of [69.2, 66.6, 64]) lamas(152.65, v, ZE + 6.2, 2, 1.6, EV); caja(mNeg, 137.2, 75.05, ZE, 1.1, .14, 2.3); caja(mAce, 137.2, 75.1, ZE + 2.3, 1.4, .3, .1);
    for (const [a, b] of [[[136.4, 8.4], [166.5, 8.4]], [[166.5, 8.4], [166.5, 41.8]], [[166.5, 41.8], [136.4, 41.8]], [[136.4, 41.8], [136.4, 8.4]]]) { pared(mBlG, a, b, a[1] === 8.4 && b[1] === 8.4 ? 1379 : ZE - 1, 1386.2); pared(mBan, a, b, 1386.2, 1389.4, 1389.4, 4.8); } plano(mTeG, [[136.4, 8.4], [166.5, 8.4], [166.5, 41.8], [136.4, 41.8]], 1389, 8); plano(mCie, [[129, 0], [136.4, 1.2], [136.4, 41.7], [129, 41.7]], 1385, 4); pared(mBlG, [129, 0], [136.4, 1.2], 1381, 1387.2);
    pared(mBlG, [129, 41.7], [129, 75], 1384, 1388.2); pared(mBlG, [129, 0], [129, 41.7], 1384, 1389);
    /* muelle y tapia del patio de carga */
    caja(mCon, 159.5, 42.9, ZE - .4, 13, 2.2, 1.6); for (const u of [155.5, 159.8, 164]) { caja(mAce, u, 41.95, ZE + 1.2, 3.2, .16, 3.4); } caja(mCor, 159.5, 43.8, ZE + 5, 13.4, 4, .2);
    const tapia = (L, h, mat) => { for (let k = 0; k < L.length - 1; k++) { const l = Math.hypot(L[k + 1][0] - L[k][0], L[k + 1][1] - L[k][1]); for (const [t0, t1] of tramos(0, 1, 4 / l)) { const a = P(...mix(L[k], L[k + 1], t0)), b = P(...mix(L[k], L[k + 1], t1)), za = Math.max(suelo(...a), ZE - .3), zc = Math.max(suelo(...b), ZE - .3); O.buf(mat).wall(a, b, za + h, zc + h, za - 1.5, zc - 1.5, .25, 3.2); } } };
    tapia([[152.7, 60.45], [184, 60.6], [184, 30], [166.6, 26]], 3.5, mBlG);
    /* patio occidental: muro de contención, portón de lámina y garita */
    const OC = [[-56.8, 57], [-55.2, 41.7], [-52, 30.5], [-48.1, 21.1], [-42.5, 8], [-41, -8.2], [-31.8, -8.2]], zc = tabla([[-8.2, 1391.6], [8, 1389.6], [21, 1387.8], [30.5, 1386.4], [41.7, 1383.8], [57, 1381.9]]);
    for (let k = 0; k < OC.length - 1; k++) { const l = Math.hypot(OC[k + 1][0] - OC[k][0], OC[k + 1][1] - OC[k][1]); for (const [t0, t1] of tramos(0, 1, 4 / l)) { const a = mix(OC[k], OC[k + 1], t0), b = mix(OC[k], OC[k + 1], t1), h = q => Math.max(zc(q[1]), suelo(...P(q[0] - 1.2, q[1])) + .3); O.buf(mBlG).wall(P(...a), P(...b), h(a), h(b), zPatio(a[1]) - 1, zPatio(b[1]) - 1, .35, 3.2); } }
    tapia([[-56.8, 57.1], [-50.4, 57.1]], 4.4, mBlG); caja(mAce, -45.9, 57.1, 1376.6, 8.8, .14, 4); for (let u = -50; u < -41.5; u += 1.1) caja(mLam, u, 57.2, 1376.6, .08, .16, 4, false); for (const u of [-50.4, -41.6]) caja(mBlG, u, 57.1, 1376, .5, .5, 5); }

  /* ── 6. cubierta de la nave: dos aguas tendidas con la canal en medio, extractores y equipos ── */
  { const VC = 38, zt = (u, v) => (v < VC ? lerp(ZR + .1, 1389.4, v / VC) : lerp(1389.4, ZF + H2 - .05, clamp((v - VC) / (F(u) - 1.6 - VC), 0, 1))), faja = (mat, f0, f1) => { const B = O.buf(mat); for (const [a, b] of tramos(0, UE, 6)) { const Q = [[a, f0(a)], [b, f0(b)], [b, f1(b)], [a, f1(a)]]; B.quad(...Q.map(q => p3(P(...q), zt(...q))), Q.flatMap(q => [q[0] / 16, q[1] / 16])); } };
    faja(mTeV, () => -.3, () => VC); faja(mTeV, () => VC, u => F(u) - 15); faja(mTeG, u => F(u) - 15, u => F(u) - 1.6); beam(O.parts, p3(P(0, VC), 1389.45), p3(P(UE, VC), 1389.45), .7, .12, mLam, false);
    for (let k = 0; k < 26; k++) { const u = 6 + (k % 9) * 14 + R() * 5, v = 9 + ((k / 9) | 0) * 27 + R() * 9, z = zt(u, v); cyl(O.parts, P(u, v), z - .2, .3, .3, .7, mAce, 8, false); cyl(O.parts, P(u, v), z + .5, .5, .42, .4, mLam, 8, false); }
    for (const [u, v] of [[142, 66], [146.5, 65]]) { cyl(O.parts, P(u, v), 1386, 1.1, 1.1, 1.4, mAce, 14); cyl(O.parts, P(u, v), 1387.4, 1.35, .9, .5, mLam, 14); } for (const [u, v] of [[136, 62], [134, 56], [44, 60], [76, 60], [104, 52]]) caja(mLam, u, v, u > 129 ? 1386 : zt(u, v), 3, 2.2, 1.6); caja(mLam, -26, 52, 1390.8, 3, 2.4, 1.5); }

  /* ── 7. avisos, banderines, reflectores, taxis ── */
  HIPER.solo = { carrefour: [], jumbo: [] };
  const avisos = {}; for (const ep of ['carrefour', 'jumbo']) { const A = calcas(ep), m = A.mat(1.1), Ob = new Obra('hiper-' + ep), B = Ob.buf(m, false), mF = std(0xffffff, { vertexColors: true, side: DS, roughness: .7 }), Bf = Ob.buf(mF, false); TRK.nightMats = (TRK.nightMats || []).concat([m]); avisos[ep] = Ob;
    const cal = (k, uc, z0, w, esc) => { const [a, h] = A.m[k], s = esc || 1, r = A.uv(k), n = Math.max(1, Math.round(a * s / 3)), u0 = uc - a * s / 2; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, x0 = lerp(r[0], r[2], t0), x1 = lerp(r[0], r[2], t1), ua = u0 + a * s * (1 - t0), ub = u0 + a * s * (1 - t1); B.quad(p3(FR(ua, w), z0), p3(FR(ub, w), z0), p3(FR(ub, w), z0 + h * s), p3(FR(ua, w), z0 + h * s), [x0, r[1], x1, r[1], x1, r[5], x0, r[5]]); } };
    const marco = (uc, a, z0, h) => { const b = Ob.buf(mNeg); for (const [q, r] of tramos(uc - a / 2, uc + a / 2, 3)) b.wall(FR(q, .13), FR(r, .13), z0 + h, z0 + h, z0, z0, .14, 4); };
    if (ep === 'carrefour') { cal('marca', 10.5, ZF + H0 + .4, .2); marco(118, 15, ZF + H0 + .35, 3.9); cal('cumple', 118, ZF + H0 + .35, .24); { const q = HIPER.gal, r = A.uv('pasa'); B.quad(p3(P(...q(.99, .2)), ZF + 3.3), p3(P(...q(.05, .2)), ZF + 3.3), p3(P(...q(.05, .2)), ZF + 4.65), p3(P(...q(.99, .2)), ZF + 4.65), r); } }
    else for (const u of [4.4, 124.4]) { cal('marca', u, ZF + H0 + .1, .3, .9); }
    marco(102.6, 11.5, ZF + H0 + .6, 3.3); cal('vive', 102.6, ZF + H0 + .6, .24);
    /* hileras de banderines, de la cornisa a los postes de la bahía */
    const C = BANDERAS[ep]; let k = 0; for (let u = 14; u < 122; u += 6.2) { const a = p3(FR(u, 0), ZF + H1 + .3), c = P(u + (u < 60 ? 3 : -3), Math.min(104.6, g(u) + 5)), b = [c[0], c[1], ZC + 5.2], N = 20, q = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t) - 4 * t * (1 - t) * .9]; for (let i = 0; i < N; i++) { const s = q((i + .15) / N), e = q((i + .85) / N), m2 = q((i + .5) / N); Bf.tri(s, e, [m2[0], m2[1], m2[2] - .42], null, C[k++ % C.length]); beam(Ob.parts, q(i / N), q((i + 1) / N), .02, .02, mNeg, false); } } }
  for (let u = 14; u < 122; u += 21.6) { const p = P(u + 1, Math.min(104.7, g(u) + 5.2)), z = suelo(...p); cyl(O.parts, p, z - .3, .1, .07, 6.8, mPost, 8); beam(O.parts, p3(P(u + .1, uv(...p)[1]), z + 6.4), p3(P(u + 1.9, uv(...p)[1]), z + 6.4), .08, .08, mPost, false); for (const d of [.2, 1.8]) box(O.parts, P(u + d, uv(...p)[1]), z + 6.45, .6, .4, .42, EU, mNeg, false); LUCES.push([p[0], p[1], z, 9]); }
  for (const u of [27, 33, 70, 77]) { poner(P(u, 102.7), [-EU[0], -EU[1]], undefined, { taxi: true }); HIPER.carros++; }
  for (const [u, v] of [[160, 50], [172, 48]]) poner(P(u, v), EV); for (const [u, v, d] of [[-44, 30, EV], [-40, 14, EV]]) poner(P(u, v), d);
  K.charcos(LUCES);

  const gg = O.fin(), gm = Om.fin(), root = new THREE.Group(); root.name = 'hiper-rio'; gg.traverse(o => { if (o.isMesh) o.userData.lejos = 3000; }); gm.traverse(o => { if (o.isMesh) { o.userData.lejos = 700; o.userData.sinChoque = true; } }); root.add(gg, gm);
  /* lo de cada época va en su grupo: la visibilidad se cambia en el grupo, que el recorte por distancia no toca */
  for (const ep in avisos) { const q = avisos[ep].fin(); q.traverse(o => { if (o.isMesh) { o.userData.lejos = 1500; o.userData.sinChoque = true; } }); root.add(q); HIPER.solo[ep].push(q); }
  root.traverse(o => { if (o.isMesh) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); HIPER.tri += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
  TRK.nightMats = (TRK.nightMats || []).concat([mVen]);
  { const p = P(10, 100); HIPER.puesto = { x: p[0], y: p[1], z: suelo(p[0], p[1]) }; }
  epoca(HIPER.actual); G.scene.add(root); HIPER.group = root; HIPER.ready = true;
}
