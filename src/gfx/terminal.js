/* Terminal de Transporte de Pereira (calle 17 con carrera 22) y su manzana. El mapa lo traía como una nave de tres pisos con ventanas
   de vivienda, sobre una ladera de pasto.
   · Terreno en dos niveles, con las cotas de la cartografía 1:1.000 del IGAC (terminaldata.js, de tools/terminal.py): la plataforma de
     los buses, que baja 12 m del patio del sur (1412-1414) al del nororiente (1400), y entre las dos alas la bahía de taxis (1405),
     cortada por un muro de contención. También se corrige la calle 17, que el relieve de 30 m dejaba hasta 5 m por encima.
   · El edificio en V: planta y cotas de alero del IGAC; paños de la cubierta, faja estriada de la charnela, paneles solares, patios,
     buses y arboleda, leídos de la foto aérea de Esri.
   · Fachadas vistas en Street View (abril de 2024 y marzo de 2026): alero ancho de lámina acanalada sobre columnas oscuras, el extremo
     oriental blanco con su ventanal apaisado, la carpa de cerchas blancas, las barandas amarillas y verdes, el pórtico gris azulado de
     la entrada, la estación PRIMAX, la pasarela verde al Megacable y el muro pintado de la calle 17.
   Estimado: la fachada de los andenes de la calle 17 y la del norte (no se ven desde la calle), el piso alto del norte, el despiece de
   columnas, la cota de la pasarela, la librea de los buses y la especie de cada árbol. El mural es un dibujo propio. */
import * as THREE from 'three';
import { lerp, smooth, clamp } from '../util.js';
import { W } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { beam, box, cyl, drape } from './victoria.js';
import { Obra, Mascara, dentro, dlinea, areaP, bbox, corrido, rnd } from './bloques.js';
import { kit } from './plazasol.js';
import { Lienzo, PALO, auto } from './coomnes.js';
import { arbol } from './arboles.js';
import { TER_MALLA, TER_BAJA, TER_BAHIA, TER_BUSES, TER_CALLE, TER_ISLA, TER_MURO, TER_CONS } from './terminaldata.js';

export const TERM = { ready: false, group: null, tri: 0, mallas: 0, arboles: 0, ocultos: 0, vias: 0, buses: 0 };

/* ───────── utilidades ───────── */
const ccw = P => (areaP(P) > 0 ? P : P.slice().reverse()), dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), uni = (a, b) => { const l = dist(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
const p3 = (p, z) => [p[0], p[1], z], mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)], xy = P => P.map(p => [p[0], p[1]]), DS = THREE.DoubleSide;
const bil = (M, x, y) => { const u = clamp((x - M.x0) / M.p, 0, M.nx - 1.001), v = clamp((y - M.y0) / M.p, 0, M.ny - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * M.nx + i, h = M.h; return 1390 + ((h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + M.nx] * (1 - a) + h[k + M.nx + 1] * a) * b) / 10; };

/* ───────── el relieve ───────── */
const BAHIA = ccw(TER_BAHIA), MUROB = TER_BAHIA.slice(0, 12);   /* el muro de contención: borde occidental y norte de la bahía */
const PLAT = ccw(xy(TER_BUSES).concat([[3099, 2236], [3108, 2233], [3117, 2225], [3123, 2214], [3127.5, 2199], [3126, 2185], [3121, 2178.6], [3102, 2173], [3092, 2170.4]]));
const ENTRADA = ccw([[3092, 2157], [3112, 2162.4], [3131, 2167.4], [3129, 2177.4], [3108, 2173.4], [3090, 2169]]);
const CRUCE = ccw([[3096, 2156], [3126, 2128], [3143, 2151], [3146, 2164], [3131, 2168.4], [3112, 2163]]);
const arriba = (x, y) => bil(TER_MALLA, x, y), abajo = (x, y) => bil(TER_BAJA, x, y), alto = (x, y) => (dentro(x, y, BAHIA) ? abajo(x, y) : arriba(x, y));
const REG = [[2921, 2036], [2922, 2130], [2912, 2160], [2906, 2174], [2912, 2182], [2928, 2204], [2940, 2236], [2956, 2262], [2980, 2256], [3112, 2252], [3126, 2243], [3140, 2218], [3146, 2185], [3158, 2172], [3141, 2146], [3126, 2122], [3124, 2060], [3090, 2020], [3066, 2000], [2990, 1994], [2958, 1996], [2942, 2030]];
const BR = bbox(REG, 26), peso = (x, y) => { if (dentro(x, y, REG)) return 1; const d = dlinea(x, y, REG, true); return 1 - smooth(0, x < 2944 ? 10 : y > 2240 ? 14 : 26, d); };
export function padTerminal() {
  const pad = { x0: BR[0], y0: BR[1], x1: BR[2], y1: BR[3], calles: true, top: (x, y, z) => { const t = peso(x, y); return t <= 0 ? z : lerp(z, alto(x, y), t); },
    /* el terreno que se dibuja va hundido bajo lo pavimentado; junto al muro de contención, hasta el nivel de la bahía */
    cut: (x, y, z) => { const t = peso(x, y); if (t <= 0) return z; let h = alto(x, y); const enB = dentro(x, y, BAHIA);
      if (enB) h -= .45; else { if (dentro(x, y, PLAT) || dentro(x, y, ENTRADA) || dentro(x, y, CRUCE)) h -= .5; const d = dlinea(x, y, MUROB, false); if (d < 8.6 && x > 3034 && y > 2066) h = Math.min(h, abajo(x, y) - .5); }
      return lerp(z, h, t); } };
  (W.pads = W.pads || []).push(pad); TERM.pad = pad;
}

/* ───────── antes de levantar la ciudad ───────── */
export function prepTerminal() {
  if (!TERM.pad || !W.cellPT || !W.bHide) return;
  const mia = (x, y, m) => dentro(x, y, PLAT) || dentro(x, y, BAHIA) || dentro(x, y, ENTRADA) || (m && Math.min(dlinea(x, y, PLAT, true), dlinea(x, y, BAHIA, true)) < m);
  for (let b = 0; b < W.nb; b++) if (!W.bHide[b] && (mia(W.bCx[b], W.bCy[b]) || (Math.hypot(W.bCx[b] - 2953, W.bCy[b] - 2143) < 9))) { W.bHide[b] = 1; TERM.ocultos++; }
  /* las calzadas interiores, la bahía y la pasarela las tiende este módulo */
  if (W.ways) for (const Q of W.ways) { const n = Q.length / 2; if (n < 2 || Q.rio) continue; let k1 = 0, x0 = 1e9, x1 = -1e9, y1 = -1e9; for (let k = 0; k < n; k++) { const x = Q[k * 2], y = Q[k * 2 + 1]; if (mia(x, y, 1.5)) k1++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const rampa = Q.cls === 5 && x0 > 2944 && x1 < 2966 && y1 < 2182, pasarela = Q.cls === 5 && x0 > 3054 && x1 < 3078 && y1 > 2250 && y1 < 2264;
    if (k1 / n >= .74 || rampa || pasarela) { Q.park = 1; TERM.vias++; for (const k of ['sinAnden', 'sinPoste', 'sinFarola']) Q[k] = () => true; }
    else if (k1 > 0) for (const k of ['sinAnden', 'sinPoste', 'sinFarola']) { const prev = Q[k]; Q[k] = (x, y) => (prev && prev(x, y)) || (x !== undefined && mia(x, y, 3)); } }
  if (W.junc) for (const J of W.junc) if (mia(J.x, J.y, 0) || dentro(J.x, J.y, CRUCE)) { J.sinAnden = true; J.plano = true; J.lift = -10; }
  { const prev = W.sinZona; W.sinZona = (x, y) => (prev && prev(x, y)) || mia(x, y, 0); }
  const m = new Mascara(2940, 1996, 3150, 2250, 2); m.poli(PLAT, 1); m.poli(BAHIA, 1); m.poli(ENTRADA, 1); m.poli(xy(TER_CALLE).slice(0, -6).concat(xy(TER_BUSES).reverse()), 0); m.aplica();
  siembra(); TERM.listo = true;
}
const planta = (p, h, esp, o) => { const x = Math.round(p[0] * 2) / 2, y = Math.round(p[1] * 2) / 2, ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0), key = Math.round(x * 2) + '_' + Math.round(y * 2);
  W.forceTree = W.forceTree || new Map(); if (!W.forceTree.has(key)) (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); W.forceTree.set(key, { sp: 0, h, m3: 1 });
  arbol(x, y, h, esp, Object.assign({ z: alto(x, y) }, o || {})); if (h > 3) TERM.arboles++; };
function siembra() {
  const R = rnd(1723), T = [];
  const libre = (x, y, d) => T.every(q => Math.hypot(q[0] - x, q[1] - y) > d);
  const pon = (x, y, h, e) => { T.push([x, y]); planta([x, y], h, e); };
  /* la arboleda del talud del norte, entre la calzada de buses y la calle 16 */
  const NORTE = ccw(xy(TER_BUSES).filter(p => p[1] > 2180).reverse().concat(xy(TER_CALLE).filter(p => p[1] > 2180)));
  for (let k = 0, t = 0; k < 46 && t < 1600; t++) { const x = 2948 + R() * 134, y = 2184 + R() * 54; if (!dentro(x, y, NORTE) || dlinea(x, y, NORTE, true) < 2.6 || !libre(x, y, 5.4) || (Math.abs(x - 3058) < 4)) continue; k++; pon(x, y, 8 + R() * 4.5, ['mango', 'ficus', 'saman', 'mango', 'guayacan', 'ficus'][(R() * 6) | 0]); }
  /* el talud de la calle 17 y el del sur */
  for (const [x, y, h, e] of [[2953, 2121, 9, 'saman'], [2954, 2108, 8, 'guayacan'], [2953, 2093, 10, 'saman'], [2955.6, 2084, 8, 'mango'], [2953.6, 2160, 8, 'ficus'], [2954.4, 2168, 7.5, 'mango'], [2961.6, 2030, 9, 'mango'], [2966, 2018, 7, 'ficus'], [2971, 2010.4, 5, 'guayacan'], [3021, 2012.4, 4.5, 'almendro'], [3046, 2016.4, 5, 'guayacan'], [3059, 2036, 5.5, 'ficus'], [3057, 2046, 4.5, 'guayacan'],
    /* las materas del patio del sur */ [2978.6, 2037, 8.5, 'mango'], [2977, 2022, 4.5, 'almendro'], [3033, 2022.6, 5, 'almendro'], [3044.4, 2041.6, 5.5, 'ficus'], [2984, 2066, 5, 'almendro'],
    /* bordes del patio nororiental */ [3125, 2207, 7.5, 'saman'], [3126, 2198, 8, 'ficus'], [3125.6, 2189, 7.5, 'mango'], [3106, 2176.4, 6.5, 'ficus'], [3114, 2179, 6, 'mango'], [3099, 2174.4, 5, 'guayacan'], [3076, 2227, 6, 'mango'], [3100, 2231, 5, 'guayacan'],
    /* la bahía */ [3067, 2109, 8.5, 'mango'], [3066.4, 2064, 8.5, 'mango'], [3063, 2070, 7, 'ficus']]) pon(x, y, h, e);
  for (const [x, y, h] of [[3051.4, 2145.2, 8], [3056.4, 2146.4, 7], [3040.6, 2077, 8.5], [3067.6, 2121, 7], [3086, 2142, 8]]) pon(x, y, h, 'real');
  for (const [x, y, h] of [[2991, 2072.6, 4], [2996, 2073, 4.4], [3001, 2073.6, 4], [3006, 2073.4, 4.6], [3022, 2070, 4]]) pon(x, y, h, 'plumosa');
  /* agaves de la matera del extremo oriental */
  for (let k = 0; k < 8; k++) planta(mix([3070.6, 2160.4], [3086.4, 2165.2], k / 7), 1.1, k % 2 ? 'mata' : 'duranta');
}

/* ───────── la cubierta: dos alas y la faja de la charnela ───────── */
/* esquinas del alero con su cota (IGAC): ala sur A-B-C-D, ala oriental E-F-H-I */
const A = [2976.4, 2175.4, 1412.5], B = [2984.4, 2079.6, 1414.8], C = [3037.2, 2076.6, 1416.1], D = [3031.6, 2138, 1414.3];
const E = [2981.6, 2180.4, 1412.3], F = [3037.8, 2145.2, 1413.8], H = [3089.6, 2167.6, 1410.9], I = [3061, 2203.4, 1410.8];
const bi = (P, u, v) => [0, 1, 2].map(k => lerp(lerp(P[0][k], P[1][k], u), lerp(P[3][k], P[2][k], u), v));
const SUR = [A, B, C, D], ORI = [E, I, H, F];   /* u: de la charnela al extremo; v: a través del ala */
const lomo = v => 1.05 * (v < .42 ? v / .42 : (1 - v) / .58);   /* limatesa muy tendida */
const techo = (Q, u, v) => { const p = bi(Q, u, v); p[2] += lomo(v); return p; };
const GR = 1.05;   /* canto del alero */

/* ───────── texturas y calcas ───────── */
const VB = 4.6, HB = 3.7;   /* vano y alto de los locales */
function calcas() {
  const L = new Lienzo(2048, 2048), R = rnd(1717), Q = 80, LZ = ['#ffe9c4', '#ffdca6', '#e9efff', '#ffd08a'];
  const mancha = (P, n, c) => { for (let k = 0; k < n; k++) P.r(R() * P.Wm, R() * P.Hm, .05 + R() * .5, .1 + R() * .8, c); };
  const fondo = (P, y1) => { P.grad(0, 0, P.Wm, y1, '#1b1d1f', '#34332f'); P.luz(0, y1 * .72, P.Wm, y1 * .2, '#4a4335'); };
  /* locales en sombra: persiana, vitrina y mostrador, bajo un cenefón claro */
  const COL = ['#a8442f', '#2f5f86', '#d9b13a', '#3f7a4c', '#b9b6ad', '#6a4a86'];
  for (let k = 0; k < 6; k++) L.add('loc' + k, VB, HB, Q, P => { fondo(P, HB); const lz = LZ[k % 4], c = COL[k];
    if (k === 4) { P.r(.25, 0, 4.1, 2.6, '#8a8d8d'); for (let y = 0; y < 2.6; y += .1) P.r(.25, y, 4.1, .03, 'rgba(0,0,0,.25)'); }
    else { P.r(.2, 0, 4.2, .95, '#6d6c66'); P.grad(.2, .95, 4.2, 1.65, '#20272b', '#5a6466'); P.luz(.2, .95, 4.2, 1.65, lz); for (let i = 0; i < 9; i++) P.rr(.35 + R() * 3.8, .95 + R() * .9, .15 + R() * .4, .12 + R() * .35, COL[(R() * 6) | 0]); if (k % 2) { P.rr(2.9, 0, 1.2, 2.3, '#15181a'); P.luz(3, .1, 1, 2.1, lz); } }
    P.rr(.1, 2.7, 4.4, .55, c); P.luz(.1, 2.7, 4.4, .55, '#5c564a'); P.r(.1, 2.7, 4.4, .06, 'rgba(0,0,0,.35)'); for (let i = 0; i < 7; i++) P.r(1 + i * .36, 2.88, .22, .2, 'rgba(255,255,255,.55)'); P.rr(0, 0, .12, HB, '#4a4a48'); P.rr(VB - .12, 0, .12, HB, '#4a4a48'); });
  /* puertas de abordaje: vidrio entre machones, con número */
  for (let k = 0; k < 3; k++) L.add('pta' + k, VB, HB, Q, P => { P.r(0, 0, VB, HB, '#8d8c86'); P.grad(.5, 0, 3.6, 2.7, '#20282c', '#5c696c'); P.luz(.5, 0, 3.6, 2.7, LZ[k]); for (const x of [.5, 1.68, 2.86, 4.04]) P.rr(x, 0, .07, 2.7, '#3a3d3f'); P.rr(.5, 2.15, 3.6, .06, '#3a3d3f'); P.rr(.5, 2.85, 3.6, .5, '#20496b'); P.luz(.5, 2.85, 3.6, .5, '#3a5a72'); P.r(1.9, 2.92, .8, .36, '#f0f0ea'); });
  /* piso alto del norte y del extremo oriental: ventana corrida */
  L.add('alta', VB, 3.4, Q, P => { P.r(0, 0, VB, 3.4, '#b9b8b1'); mancha(P, 14, 'rgba(70,70,60,.05)'); P.grad(.2, 1.1, 4.2, 1.5, '#1d262b', '#55646a'); P.luz(.2, 1.1, 4.2, 1.5, LZ[2]); for (let i = 0; i <= 4; i++) P.rr(.2 + i * 1.035, 1.1, .05, 1.5, '#d5d5cf'); P.r(0, .02, VB, .12, 'rgba(0,0,0,.25)'); });
  /* galería de arcos bajos del patio nororiental */
  L.add('arco', 3.6, 3.3, Q, P => { P.r(0, 0, 3.6, 3.3, '#c3c4c0'); mancha(P, 12, 'rgba(60,60,60,.05)'); const c = P.c; c.fillStyle = '#1c1f21'; c.beginPath(); c.moveTo(P.X(.22), P.Y(0)); c.lineTo(P.X(.22), P.Y(1.9)); c.quadraticCurveTo(P.X(1.8), P.Y(3.15), P.X(3.38), P.Y(1.9)); c.lineTo(P.X(3.38), P.Y(0)); c.fill(); P.luz(.6, .2, 2.4, 1.5, '#6a5a3a'); });
  /* muro de contención de bloque y muro liso con su mancha de humedad */
  L.add('blo', 4, 4, 64, P => { P.r(0, 0, 4, 4, '#8f8f8a'); for (let y = 0; y < 4; y += .2) for (let x = -.2 * ((y / .2) & 1); x < 4; x += .4) P.r(x + .01, y + .01, .38, .18, ['#97978f', '#8c8c86', '#9c9b94', '#92918b'][(R() * 4) | 0]); for (let k = 0; k < 40; k++) P.r(R() * 4, 1 + R() * 3, .03 + R() * .08, .4 + R() * 1.4, 'rgba(40,42,38,.1)'); });
  L.add('hor', 4, 3, 64, P => { P.r(0, 0, 4, 3, '#b5b2a6'); for (let k = 0; k < 60; k++) { const h = .3 + R() * 1.6; P.r(R() * 4, 3 - h, .03 + R() * .16, h, 'rgba(50,50,44,.1)'); } for (const x of [0, 2]) P.r(x, 0, .03, 3, 'rgba(40,40,36,.5)'); P.r(0, 1.5, 4, .03, 'rgba(40,40,36,.4)'); });
  /* el testero blanco con su ventanal apaisado */
  L.add('vent', 14, 2.6, 60, P => { P.grad(0, 0, 14, 2.6, '#11171a', '#434f54'); P.luz(0, 0, 14, 2.6, '#7d6f52'); for (let x = 0; x < 14.1; x += 2) P.rr(Math.min(x, 13.94), 0, .06, 2.6, '#2a2e30'); P.rr(0, 0, 14, .07, '#2a2e30'); P.rr(0, 2.53, 14, .07, '#2a2e30'); for (let k = 0; k < 5; k++) P.r(1 + R() * 12, .3 + R() * 1.6, .5 + R(), .05, 'rgba(220,225,225,.25)'); });
  /* avisos leídos en Street View */
  L.add('led', 7.4, 2, 60, P => { P.rr(0, 0, 7.4, 2, '#15171a'); P.grad(.12, .12, 7.16, 1.76, '#1d4ea0', '#0b2a66'); for (let k = 0; k < 16; k++) { P.c.fillStyle = k % 3 ? 'rgba(120,180,255,.35)' : 'rgba(255,255,255,.5)'; P.c.beginPath(); P.c.moveTo(P.X(k * .5), P.Y(.12)); P.c.lineTo(P.X(k * .5 + .2), P.Y(.12)); P.c.lineTo(P.X(k * .5 + 1), P.Y(1.88)); P.c.lineTo(P.X(k * .5 + .7), P.Y(1.88)); P.c.fill(); } P.luz(.12, .12, 7.16, 1.76, '#5d8fe0'); });
  L.add('solo', 1.5, 1.5, 110, P => { P.r(0, 0, 1.5, 1.5, '#f1f0ea'); P.r(.05, .05, 1.4, 1.4, '#20242a'); ['ENTRADA SOLO', 'VEHÍCULOS', 'INTERMUNICIPALES'].forEach((t, i) => P.texto(t, .75, 1.02 - i * .3, i === 2 ? .135 : .17, '#fff', '700', PALO)); });
  L.add('primax', 6, 1, 90, P => { P.rr(0, 0, 6, 1, '#f3f1ec'); P.r(0, 0, 6, .3, '#ef6a1f'); P.texto('PRIMAX', 3, .4, .5, '#e2571b', '800', PALO); P.luz(0, .3, 6, .7, '#8a7f70'); });
  L.add('bus', 6, 2, 60, P => { P.c.clearRect(0, 0, P.c.canvas.width, P.c.canvas.height); P.texto('BUS', 3, .3, 1.7, '#e9e7df', '800', PALO); });
  L.add('panel', 2, 1, 90, P => { P.r(0, 0, 2, 1, '#16263f'); for (let i = 0; i <= 10; i++) P.r(i * .2 - .008, 0, .016, 1, '#33507a'); for (let i = 0; i <= 6; i++) P.r(0, i / 6 - .008, 2, .016, '#33507a'); P.r(0, 0, 2, .035, '#b9bdc0'); P.r(0, 0, .035, 1, '#b9bdc0'); });
  /* el muro pintado de la calle 17: montañas, río, hojas y lotos, de invención propia */
  L.add('mural', 24, 3, 82, P => { const c = P.c, X = P.X, Y = P.Y; P.grad(0, 0, 24, 3, '#e8792f', '#1f5fa8');
    const loma = (y0, am, f, col, s) => { c.fillStyle = col; c.beginPath(); c.moveTo(X(0), Y(0)); for (let x = 0; x <= 24; x += .25) c.lineTo(X(x), Y(y0 + Math.sin(x * f + s) * am + Math.sin(x * f * 2.7 + s) * am * .4)); c.lineTo(X(24), Y(0)); c.fill(); };
    c.fillStyle = '#f7d77c'; c.beginPath(); c.arc(X(17.5), Y(2.1), .75 * P.sx, 0, 7); c.fill(); loma(1.9, .35, .7, '#7a3b52', 1); loma(1.45, .3, .9, '#2c6b57', 3); loma(.9, .22, 1.2, '#1b86b8', 2); loma(.6, .16, 1.6, '#0f4f86', 5);
    for (let k = 0; k < 26; k++) { c.strokeStyle = 'rgba(225,245,250,.65)'; c.lineWidth = 2 + R() * 4; c.beginPath(); const x = R() * 23, y = .15 + R() * .8; c.moveTo(X(x), Y(y)); c.bezierCurveTo(X(x + .6), Y(y + .3), X(x + 1), Y(y - .25), X(x + 1.8), Y(y + .1)); c.stroke(); }
    const hoja = (x, y, l, a, col) => { c.save(); c.translate(X(x), Y(y)); c.rotate(-a); c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * .5 * P.sx, -l * .24 * P.sx, l * P.sx, 0); c.quadraticCurveTo(l * .5 * P.sx, l * .24 * P.sx, 0, 0); c.fill(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(l * P.sx, 0); c.stroke(); c.restore(); };
    for (const [x, col] of [[2.2, ['#1f7f4c', '#35a05f']], [7.4, ['#1565a8', '#3aa0d8']], [13.2, ['#247a3f', '#5fb04a']], [21, ['#8a3f7a', '#d0567f']]]) for (let k = 0; k < 9; k++) hoja(x, .35, 1.5 + R() * .9, .25 + k * .33, col[k & 1]);
    for (const [x, y, r] of [[4.9, 1.2, .95], [10.4, 1.5, 1.1], [16.2, 1, .8], [19.2, 1.5, .9]]) { for (let ring = 0; ring < 3; ring++) for (let k = 0; k < 9 - ring * 2; k++) hoja(x, y, r * (1 - ring * .26), k / (8 - ring * 2) * 3.14, ['#e77fa3', '#f4a9bf', '#fbd3da'][ring]); c.fillStyle = '#f2c53d'; c.beginPath(); c.arc(X(x), Y(y + .1), .14 * P.sx, 0, 7); c.fill(); }
    P.r(0, 0, 24, .12, 'rgba(30,24,20,.6)'); });
  return L;
}
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
/* lámina de la cubierta: una vuelta son 10,6 m (un paño entre juntas) por 13 m */
function lamina() { return rep(tex(512, 512, (c, w, h) => { const R = rnd(55); c.fillStyle = '#c3c0b6'; c.fillRect(0, 0, w, h); for (let k = 0; k < 90; k++) { c.fillStyle = ['rgba(238,237,230,.4)', 'rgba(120,108,92,.16)', 'rgba(150,132,110,.2)', 'rgba(245,244,240,.35)'][(R() * 4) | 0]; c.fillRect(0, R() * h, w, 2 + R() * 16); } for (let y = 0; y < h; y += 8) { c.fillStyle = 'rgba(60,58,52,.13)'; c.fillRect(0, y, w, 2); } for (let k = 0; k < 120; k++) { c.fillStyle = 'rgba(105,72,48,.12)'; c.fillRect(R() * w, R() * h, 10 + R() * 60, 2 + R() * 3); } c.fillStyle = 'rgba(78,76,70,.75)'; c.fillRect(0, 0, 5, h); })); }
function acanalada() { return rep(tex(64, 128, (c, w, h) => { c.fillStyle = '#8d8a7c'; c.fillRect(0, 0, w, h); for (let k = 0; k < 7; k++) { const y = k * h / 7; c.fillStyle = 'rgba(30,28,24,.45)'; c.fillRect(0, y, w, 5); c.fillStyle = 'rgba(255,255,245,.22)'; c.fillRect(0, y + 6, w, 4); } })); }
function estriada() { return rep(tex(128, 64, (c, w, h) => { c.fillStyle = '#cfcdc6'; c.fillRect(0, 0, w, h); c.fillStyle = '#4b4d4e'; c.fillRect(0, 0, w * .46, h); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(w * .5, 0, 8, h); })); }

/* bus o buseta: cuerpo con franja de vidrio, parabrisas, ruedas y luces */
const LIB = [[[.84, .84, .82], [.62, .12, .1]], [[.8, .8, .78], [.16, .3, .5]], [[.74, .16, .06], [.8, .78, .72]], [[.82, .56, .05], [.12, .36, .18]], [[.6, .62, .63], [.75, .75, .73]], [[.14, .36, .2], [.82, .8, .74]], [[.85, .85, .84], [.8, .45, .06]]];
export function bus(Bf, p, dir, lib, z, L) {
  const [c1, c2] = LIB[lib % LIB.length], n = [-dir[1], dir[0]], W2 = L > 9 ? 1.25 : 1.02, HT = L > 9 ? 3.35 : 2.65, VI = [.025, .035, .045], NG = [.02, .02, .022], l = L / 2, P = (a, b, h) => [p[0] + dir[0] * a + n[0] * b, p[1] + dir[1] * a + n[1] * b, z + h];
  const lado = (a0, a1, h0, h1, o, col) => { for (const s of [1, -1]) { const q = [P(a0, s * (W2 + o), h0), P(a1, s * (W2 + o), h0), P(a1, s * (W2 + o), h1), P(a0, s * (W2 + o), h1)]; if (s > 0) q.reverse(); Bf.quad(...q, null, col); } };
  const frente = (a, h0, h1, w, col, s) => { const q = [P(a, -w, h0), P(a, w, h0), P(a, w, h1), P(a, -w, h1)]; if (s < 0) q.reverse(); Bf.quad(...q, null, col); };
  lado(-l, l, .35, HT, 0, c1); lado(-l, l, .55, 1.05, .012, c2); lado(-l + .35, l - .3, HT * .47, HT * .8, .014, VI);
  frente(l, .35, HT, W2, c1, 1); frente(l + .012, HT * .36, HT * .84, W2 * .92, VI, 1); frente(l + .012, .5, .8, W2 * .9, c2, 1); frente(-l, .35, HT, W2, c1, -1); frente(-l - .012, HT * .5, HT * .8, W2 * .8, VI, -1); frente(-l - .012, .6, .95, W2 * .9, c2, -1);
  for (const s of [-1, 1]) { const y = s * W2 * .74; Bf.quad(P(l + .02, y - .16, .85), P(l + .02, y + .16, .85), P(l + .02, y + .16, 1.05), P(l + .02, y - .16, 1.05), null, [.9, .9, .8]); Bf.quad(P(-l - .02, y + .12, 1), P(-l - .02, y - .12, 1), P(-l - .02, y - .12, 1.3), P(-l - .02, y + .12, 1.3), null, [.5, .03, .02]); }
  Bf.quad(P(-l, -W2, HT), P(l, -W2, HT), P(l, W2, HT), P(-l, W2, HT), null, [c1[0] * .95, c1[1] * .95, c1[2] * .95]); if (L > 9) { const h = HT + .2, a = -1.4, b = 1.2, w = .75; Bf.quad(P(a, -w, h), P(b, -w, h), P(b, w, h), P(a, w, h), null, [.7, .7, .7]); lado(a, b, HT, h, -.5, [.55, .55, .55]); frente(b, HT, h, w, [.55, .55, .55], 1); frente(a, HT, h, w, [.55, .55, .55], -1); }
  for (const a of [l - 2.4 * (L > 9 ? 1 : .55), -l + 2.6 * (L > 9 ? 1 : .55)]) for (const s of [-1, 1]) { const r = L > 9 ? .5 : .37, y = s * (W2 + .02); for (let k = 0; k < 10; k++) { const t0 = k / 10 * 6.2832, t1 = (k + 1) / 10 * 6.2832, q = [P(a, y, r), P(a + Math.cos(t0) * r, y, r + Math.sin(t0) * r), P(a + Math.cos(t1) * r, y, r + Math.sin(t1) * r)]; if (s > 0) q.reverse(); Bf.tri(...q, null, NG); } }
  TERM.buses++;
}

/* ───────── la obra ───────── */
export function buildTerminal() {
  if (!TERM.listo) return;
  const O = new Obra('terminal'), Om = new Obra('terminal-muebles'), K = kit(O), L = calcas(), mL = L.mat(.9), S = O.S, LUCES = []; TRK.nightMats = (TRK.nightMats || []).concat([mL]);
  const std = (col, o) => new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: .85, metalness: 0 }, o || {}));
  const mLam = std(0xffffff, { map: lamina(), roughness: .55, metalness: .25, side: DS }), mCan = std(0xffffff, { map: acanalada(), roughness: .6, metalness: .2, side: DS }), mEst = std(0xffffff, { map: estriada(), roughness: .5, metalness: .2, side: DS }), mSof = std(0x4a4944, { side: DS }), mCol = std(0x2e3032, { roughness: .6 }), mGris = std(0xa3a39d, { side: DS }), mBlan = std(0xd9d8d1, { side: DS }), mAzul = std(0x2c5f9e, { roughness: .6, metalness: .15, side: DS }), mAma = std(0xe0a51c, { roughness: .55 }), mVer = std(0x1d5c3a, { roughness: .55 }), mPas = std(0x12805f, { roughness: .45, metalness: .25, side: DS }), mCer = std(0xe9e9e4, { roughness: .5 }), mPort = std(0x46525d, { roughness: .4, metalness: .2 }), mNar = std(0xe8651e, { roughness: .5 }), mTej = std(0x6e4030, { side: DS }), mTol = std(0x3b3f41, { side: DS, transparent: true, opacity: .82 }), mRojo = std(0xb3231f, { roughness: .5 }), mNeg = std(0x1a1b1c), mLin = std(0xe9e7df, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), mLinA = std(0xe0ab22, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), mCarro = std(0xffffff, { vertexColors: true, roughness: .4, metalness: .25, side: DS }), M = { pintura: mCarro };
  const PASTO = S.pas.clone(); PASTO.color.set(0xb4c2a6);   /* que case con el verde del terreno */
  const Bl = O.buf(mL, false), Bh = O.buf(O.M.hormigon), z = p => alto(p[0], p[1]);
  const tiende = (P, H, dz, mat, tile, zf, maxL) => drape(O.bs(mat), ccw(P), (H || []).map(h => ccw(h).slice().reverse()), dz, (x, y) => [x / tile, y / tile], maxL || 6, zf || alto);
  const calca = (a, b, za, zb, zc, zd, k, uv) => Bl.quad(p3(a, za), p3(b, zb), p3(b, zc), p3(a, zd), uv || L.uv(k));

  /* 1. suelos: la plataforma, la entrada, la bahía y el cruce; prados y andenes encima */
  tiende(PLAT, null, .02, S.asf, 6, arriba, 5); tiende(ENTRADA, null, .05, S.asf, 6, arriba, 5); tiende(BAHIA, null, .02, S.asf, 6, abajo, 6); tiende(CRUCE, null, .03, S.asf, 6, alto, 5);
  const sard = (P, zf, h, pie) => { for (let k = 0; k < P.length - 1; k++) { const a = P[k], b = P[k + 1], m = Math.max(1, Math.ceil(dist(a, b) / 6)); for (let i = 0; i < m; i++) { const p = mix(a, b, i / m), q = mix(a, b, (i + 1) / m), zp = zf(p[0], p[1]), zq = zf(q[0], q[1]); Bh.wall(p, q, zp + h, zq + h, zp - pie, zq - pie, .22, 1); } } };
  sard(xy(TER_BUSES).filter(p => !(p[0] > 3041 && p[1] > 2068 && p[1] < 2200)), arriba, .18, 1.1);
  const prado = (P, zf, dz) => { tiende(P, null, dz || .12, PASTO, 5, zf); const Q = ccw(P); sard(Q.concat([Q[0]]), zf, (dz || .12) + .05, .2); };
  /* patio del sur: franja verde del borde, materas de las esquinas y la isla de los quioscos */
  prado([[2974, 2030], [2975, 2020], [2981, 2017], [3003, 2018.4], [3003, 2024.6], [2990, 2023.4], [2984, 2028.4], [2985, 2033.6], [2984.6, 2044], [2974, 2046]], arriba); prado([[3016, 2019.8], [3036, 2021.6], [3044, 2025.6], [3047.6, 2032], [3046.6, 2046], [3042.8, 2046], [3043.4, 2036], [3038, 2027.4], [3028, 2027.6], [3016, 2026]], arriba);
  prado([[3116.6, 2215], [3121.6, 2202], [3124.6, 2189], [3123, 2182], [3119, 2179.4], [3125.6, 2184.6], [3127, 2199], [3122.4, 2214], [3117, 2223], [3108.6, 2229], [3098, 2229.4], [3098, 2223.6], [3108, 2222.6]], arriba, .1);
  /* la bahía: andén de abordaje, media luna de los paraderos e isla de la estación de servicio */
  const ACERA = [[3049.6, 2100], [3050, 2108], [3051.8, 2118], [3056, 2130], [3063, 2139.6], [3069.3, 2146], [3078, 2150.8], [3049.4, 2141.2], [3044.8, 2136], [3043.6, 2130], [3045, 2112], [3046.8, 2100]], LUNA = [[3054, 2099], [3054.4, 2108], [3056.6, 2116], [3062, 2127], [3069, 2137], [3077, 2144], [3082, 2147], [3077, 2147], [3069, 2142], [3063, 2134.6], [3057.4, 2126], [3053.6, 2114], [3052.8, 2100]];
  for (const P of [ACERA, LUNA]) { tiende(P, null, .17, S.con, 1.6, abajo); const Q = ccw(P); sard(Q.concat([Q[0]]), abajo, .19, .2); }
  { const F = [[3054.6, 2100], [3055, 2108], [3057.2, 2115.8], [3062.6, 2126.6], [3069.5, 2136.4], [3077.2, 2143.2]]; O.cinta(F, .22, .24, mLinA, 1, abajo); O.cinta(F.map(p => [p[0] - .7, p[1] + .3]), .35, .26, mTej, 1, abajo); }
  { const Q = xy(TER_ISLA.bomba); tiende(Q.slice(0, -3).concat([[3086, 2096], [3100, 2129.6], [3096, 2138], [3086, 2138]]), null, .1, S.con, 2.4, abajo); prado([[3071.6, 2107], [3073.4, 2100.6], [3075.6, 2104], [3079, 2114], [3083, 2124], [3080, 2125.4], [3075, 2118]], abajo, .2); }
  tiende(xy(TER_ISLA.tienda).concat([[3116.6, 2143], [3108, 2126], [3104, 2110]]), null, .14, S.con, 2.4, abajo); tiende(xy(TER_ISLA.parterre).concat([[3060.6, 2066]]), null, .16, PASTO, 5, abajo);

  /* la calzada que cruza la bahía sigue en asfalto hasta la glorieta de la entrada */
  O.cinta([[3083, 2086.6], [3096, 2089], [3101, 2092], [3106, 2097], [3123, 2131], [3141, 2153]], 2.9, .2, S.asf, 6, alto); O.cinta([[3121, 2160.4], [3134, 2168]], 3.4, .2, S.asf, 6, alto);

  /* 2. pintura del piso */
  const raya = (a, b, w, mat, zf, dz) => O.cinta([a, b], w / 2, dz || .06, mat || mLin, 1, zf || arriba);
  for (let k = 0; k < 15; k++) { const q = mix([2975.2, 2146], [2981.4, 2083], k / 14); raya([q[0] - 1, q[1]], [q[0] - 9.4, q[1] - 9], .14, mLinA); }
  for (let k = 0; k < 14; k++) { const q = mix([2988, 2182.6], [3058, 2205], k / 13); raya([q[0] - 1.4, q[1] + 2.4], [q[0] - 8.6, q[1] + 11.4], .14, mLin); }
  for (let k = 0; k < 11; k++) raya([3079 + k * 3.1 + 1, 2204.6 + k * .5], [3075.6 + k * 3.1 + 1, 2216 + k * .3], .12); for (let k = 0; k < 10; k++) raya([3088 + k * 3.1, 2190 + k * 1.1], [3085 + k * 3.1, 2201.6 + k * 1.1], .12);
  for (let k = 0; k < 8; k++) raya([3005.6 + k * 2.9, 2044 + k * .3], [3004.8 + k * 2.9, 2052 + k * .3], .12); for (let k = 0; k < 13; k++) raya([2988.6 + k * 3.2, 2032 + k * -.1], [2987.8 + k * 3.2, 2041 - k * .1], .12);
  for (let k = 0; k < 7; k++) { const t = k / 6, q = mix([3092.6, 2158.4], [3089.6, 2168], t); box(O.parts, q, arriba(q[0], q[1]) + .03, 1.1, 1.3, .07, [.95, .3], k & 1 ? mAma : mAma, false); }
  for (const [a, b] of [[[3070, 2151.6], [3086, 2157.4]], [[3052, 2146.4], [3067, 2150.8]]]) raya([a[0], a[1] + 3], [b[0], b[1] + 3], .14);
  { const c = [3062.6, 2121.4], d = uni([3057.6, 2112], [3066, 2127]), n = [d[1], -d[0]], w = 2.6, h = 1.1, g = abajo(c[0], c[1]) + .07, q = (a, b) => [c[0] + d[0] * a + n[0] * b, c[1] + d[1] * a + n[1] * b, g]; Bl.quad(q(-w, -h), q(w, -h), q(w, h), q(-w, h), L.uv('bus', true)); }

  /* 3. muro de contención con su baranda amarilla */
  const rejaA = (Q, zf, mat, h, n, paso) => { for (let k = 0; k < Q.length - 1; k++) { const a = Q[k], b = Q[k + 1], m = Math.max(1, Math.round(dist(a, b) / (paso || 2.2))); for (let i = 0; i < m; i++) { const p = mix(a, b, i / m), q = mix(a, b, (i + 1) / m), zp = zf(p, a, b, i / m, k), zq = zf(q, a, b, (i + 1) / m, k); box(Om.parts, p, zp - .1, .07, .07, h + .1, [1, 0], mat); for (let j = 1; j <= n; j++) beam(Om.parts, p3(p, zp + h * j / n), p3(q, zq + h * j / n), .055, .055, mat, false); } } };
  const MB = MUROB.slice(1, 11);
  for (let k = 0; k < MB.length - 1; k++) { const a = MB[k], b = MB[k + 1], d = dist(a, b), m = Math.max(1, Math.round(d / 4)); for (let i = 0; i < m; i++) { const p = mix(a, b, i / m), q = mix(a, b, (i + 1) / m), n = uni(a, b), o = [n[1] * .2, -n[0] * .2], s = [p[0] + o[0], p[1] + o[1]], t = [q[0] + o[0], q[1] + o[1]], zt = zbuses(p) + .22, zu = zbuses(q) + .22, zb = abajo(p[0], p[1]) - .2, zc = abajo(q[0], q[1]) - .2, r = L.uv('blo'), f = (zt - zb) / 4, g = (zu - zc) / 4, V = v => lerp(r[1], r[5], clamp(v, 0, 1)); Bl.quad(p3(s, zb), p3(t, zc), p3(t, zu), p3(s, zt), [r[0], r[1], r[2], r[1], r[2], V(g), r[0], V(f)]); Bh.wall(p, q, zt, zu, zt - 1.3, zu - 1.3, .4, 1); } }
  rejaA(MB.concat([[3096.5, 2157.4]]), p => zbuses(p) + .22, mAma, 1.05, 4);
  function zbuses(p) { let b = 1e9, q = 0; for (let k = 1; k < TER_BUSES.length; k++) { const a = TER_BUSES[k - 1], c = TER_BUSES[k], l = dist(a, c) || 1, t = clamp(((p[0] - a[0]) * (c[0] - a[0]) + (p[1] - a[1]) * (c[1] - a[1])) / (l * l), 0, 1), d = Math.hypot(p[0] - lerp(a[0], c[0], t), p[1] - lerp(a[1], c[1], t)); if (d < b) { b = d; q = lerp(a[2], c[2], t); } } return q; }
  /* franja entre la calzada alta y el borde del muro */
  { const Bf = O.bs(S.con); for (let k = 0; k < MB.length - 1; k++) { const a = MB[k], b = MB[k + 1], n = uni(a, b), w = 3.4, q = (p, s) => [p[0] - n[1] * s, p[1] + n[0] * s]; Bf.quad(p3(a, zbuses(a) + .2), p3(b, zbuses(b) + .2), p3(q(b, w * .5), zbuses(b) + .16), p3(q(a, w * .5), zbuses(a) + .16), [0, 0, dist(a, b) / 2, 0, dist(a, b) / 2, 1, 0, 1]); } }

  /* 4. las dos alas */
  const NP = [10, 9], alaS = { Q: SUR, n: NP[0] }, alaO = { Q: ORI, n: NP[1] }, NV = 6;
  for (const { Q, n } of [alaS, alaO]) { const Bt = O.buf(mLam), Bs = O.buf(mSof, false), Bc = O.buf(mCan), vuelta = Q === ORI;
    const cuad = (b, p, q, r, s, uv) => (vuelta ? b.quad(p, s, r, q, [uv[0], uv[1], uv[6], uv[7], uv[4], uv[5], uv[2], uv[3]]) : b.quad(p, q, r, s, uv));
    for (let i = 0; i < n; i++) for (let j = 0; j < NV; j++) { const u0 = i / n, u1 = (i + 1) / n, v0 = j / NV, v1 = (j + 1) / NV, p = techo(Q, u0, v0), q = techo(Q, u1, v0), r = techo(Q, u1, v1), s = techo(Q, u0, v1), uv = [i, j / 4, i + 1, j / 4, i + 1, (j + 1) / 4, i, (j + 1) / 4]; cuad(Bt, p, q, r, s, uv); const b = k => [k[0], k[1], k[2] - GR * .75]; Bs.quad(b(p), b(s), b(r), b(q)); }
    const canto = (f, m) => { for (let i = 0; i < m; i++) { const p = f(i / m), q = f((i + 1) / m), l = dist(p, q) / 2; Bc.quad([p[0], p[1], p[2] - GR], [q[0], q[1], q[2] - GR], [q[0], q[1], q[2] + .08], [p[0], p[1], p[2] + .08], [0, 0, l, 0, l, 1, 0, 1]); } };
    canto(t => techo(Q, t, 0), n); canto(t => techo(Q, t, 1), n); canto(t => techo(Q, 1, t), NV); canto(t => techo(Q, 0, t), NV); }
  /* la faja estriada de la charnela, sobrealzada */
  { const Be = O.buf(mEst), Bg = O.buf(mCan), m = 12, up = .55, f = (t, v) => { const a = techo(SUR, 0, t), b = techo(ORI, 0, t), q = [0, 1, 2].map(k => lerp(a[k], b[k], v)); q[2] = Math.max(a[2], b[2]) + up; return q; }, lar = dist(A, D);
    for (let i = 0; i < m; i++) { const a = f(i / m, -.12), b = f((i + 1) / m, -.12), c = f((i + 1) / m, 1.12), d = f(i / m, 1.12), u0 = i / m * lar / 1.5, u1 = (i + 1) / m * lar / 1.5; Be.quad(a, b, c, d, [u0, 0, u1, 0, u1, 1, u0, 1]); for (const [p, q] of [[a, b], [d, c]]) Bg.quad([p[0], p[1], p[2] - up - .1], [q[0], q[1], q[2] - up - .1], q, p, [0, 0, 2, 0, 2, 1, 0, 1]); }
    for (const t of [0, 1]) { const a = f(t, -.12), d = f(t, 1.12); Bg.quad([a[0], a[1], a[2] - 1.7], [d[0], d[1], d[2] - 1.7], d, a, [0, 0, 3, 0, 3, 1, 0, 1]); } }
  /* paneles solares del ala sur (sitio leído en la foto aérea) */
  { const r = L.uv('panel'), inv = (x, y) => { let u = .3, v = .3; for (let k = 0; k < 8; k++) { const p = bi(SUR, u, v), pu = bi(SUR, u + .01, v), pv = bi(SUR, u, v + .01), a = (pu[0] - p[0]) * 100, b = (pv[0] - p[0]) * 100, c = (pu[1] - p[1]) * 100, d = (pv[1] - p[1]) * 100, D0 = a * d - b * c, ex = x - p[0], ey = y - p[1]; u += (ex * d - ey * b) / D0; v += (ey * a - ex * c) / D0; } return techo(SUR, u, v); };
    for (const [x0, y0, x1, y1] of [[2981, 2150.6, 2992, 2156], [2981, 2141, 2991.6, 2149.6], [2993, 2147.4, 3002, 2151.6], [2993, 2142.6, 3002, 2146], [2982, 2131, 2995.6, 2140], [2983, 2120.6, 2996.6, 2129.6]]) { const nx = Math.round((x1 - x0) / 2.1), ny = Math.round((y1 - y0) / 1.1); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => { const p = inv(lerp(x0, x1, a / nx), lerp(y0, y1, b / ny)); p[2] += .2; return p; }); Bl.quad(...q, r); } } }

  /* muros de fondo, columnas y pares bajo el alero. lado: borde del ala (v = 0 o 1) entre u0 y u1; ret: retiro del muro */
  const costado = (Q, v, u0, u1, ret, tipo, sem) => { const a = bi(Q, u0, v), b = bi(Q, u1, v), W0 = dist(bi(Q, (u0 + u1) / 2, 0), bi(Q, (u0 + u1) / 2, 1)), dv = (v ? -1 : 1) * ret / W0, n = Math.max(1, Math.round(dist(a, b) / VB));
    for (let i = 0; i < n; i++) { const ua = lerp(u0, u1, i / n), ub = lerp(u0, u1, (i + 1) / n); let p = techo(Q, ua, v + dv), q = techo(Q, ub, v + dv); const zg = arriba((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), lib = Math.min(p[2], q[2]) - GR * .75 - zg, k = tipo(i, n, lib);
      const pano = (z0, z1p, z1q, key) => { if (Q === ORI ? v === 0 : v === 1) calca(q, p, z0, z0, z1p, z1q, key); else calca(p, q, z0, z0, z1q, z1p, key); }, gris = (z0, zp, zq) => O.buf(mGris).quad(p3(p, z0), p3(q, z0), p3(q, zq), p3(p, zp));
      gris(zg - 1, zg + .16, zg + .16);
      if (lib > 7.2) { pano(zg + .15, zg + 3.7, zg + 3.7, k[0]); O.buf(mBlan).quad(p3(p, zg + 3.7), p3(q, zg + 3.7), p3(q, zg + 4.4), p3(p, zg + 4.4)); pano(zg + 4.4, zg + 7.6, zg + 7.6, 'alta'); gris(zg + 7.6, p[2] - .6, q[2] - .6); }
      else { const h = Math.min(lib - .1, HB); pano(zg + .15, zg + h, zg + h, k[0]); if (lib > h) gris(zg + h, p[2] - .6, q[2] - .6); }
      if (i % 2 === 0 || i === n - 1) { const t = techo(Q, i === n - 1 ? ub : ua, v + dv * .22), g = arriba(t[0], t[1]), w = i === n - 1 ? q : p; box(O.parts, t, g - .3, .42, .42, t[2] - GR * .7 - g + .3, uni(a, b), mCol); const e = techo(Q, i === n - 1 ? ub : ua, v); beam(O.parts, [w[0], w[1], w[2] - GR * .75 - .3], [e[0], e[1], e[2] - GR * .75 - .12], .22, .42, mCol, false); }
      if (i % 3 === 1) { const t = techo(Q, ua, v + dv * .5); box(O.parts, t, t[2] - GR * .75 - .22, 1.5, .3, .1, uni(a, b), O.M.luz, false); LUCES.push([t[0], t[1], arriba(t[0], t[1]), 7]); } } };
  const loc = i => ['loc' + ((i * 5 + 2) % 6)], pta = i => [i % 4 === 3 ? 'loc' + (i % 6) : 'pta' + (i % 3)];
  costado(SUR, 0, .15, 1, 6, pta, 1); costado(SUR, 1, .03, 1, 7, loc, 2);
  costado(ORI, 0, .02, 1, 6, pta, 3); costado(ORI, 1, .04, .62, 7, loc, 4);
  /* extremo oriental, blanco, con su ventanal y la matera de los agaves */
  { const f = (u, r) => techo(ORI, u, 1 - r / 37), a = f(.62, 2.6), b = f(.985, 2.6), a7 = f(.62, 7.2), ga = arriba(a[0], a[1]) - .6, gb = arriba(b[0], b[1]) - 1, Bw = O.buf(mBlan); Bw.quad(p3(a, ga), p3(b, gb), p3(b, b[2] - .7), p3(a, a[2] - .7)); Bw.quad(p3(a7, ga), p3(a, ga), p3(a, a[2] - .7), p3(a7, a7[2] - .7));
    const d = uni(a, b), n = [d[1], -d[0]], q = (p, s, o) => [p[0] + d[0] * s + n[0] * o, p[1] + d[1] * s + n[1] * o], zw = arriba(b[0], b[1]) + 1.25, l = dist(a, b), s0 = (l - 14) / 2; calca(q(a, s0, .06), q(a, s0 + 14, .06), zw + .5, zw + .1, zw + 2.6, zw + 3, 'vent');
    for (let i = 0; i < 4; i++) { const p = q(a, l * (i + .5) / 4, 1.1), g = arriba(p[0], p[1]); box(O.parts, p, g - .3, l / 4, 1.3, .85, d, mGris); } }
  /* testeros: el del sur, con puertas, y el oriental, gris, de dos pisos sobre el cuerpo bajo */
  { const n = 11; for (let i = 0; i < n; i++) { const p = techo(SUR, .955, lerp(.1, .87, i / n)), q = techo(SUR, .955, lerp(.1, .87, (i + 1) / n)), g = arriba((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); calca(p, q, g, g, g + 3.1, g + 3.1, i % 3 === 1 ? 'pta1' : 'loc4'); O.buf(mGris).quad(p3(p, g + 3.1), p3(q, g + 3.1), p3(q, q[2] - .6), p3(p, p[2] - .6)); }
    const m = 8; for (let i = 0; i < m; i++) { const p = techo(ORI, .975, lerp(.14, .93, i / m)), q = techo(ORI, .975, lerp(.14, .93, (i + 1) / m)), z0 = 1406; O.buf(mGris).quad(p3(q, 1398), p3(p, 1398), p3(p, z0), p3(q, z0)); calca(q, p, z0, z0, z0 + 3.4, z0 + 3.4, 'alta'); O.buf(mGris).quad(p3(q, z0 + 3.4), p3(p, z0 + 3.4), p3(p, p[2] - .6), p3(q, q[2] - .6)); } }
  /* el cuerpo bajo del oriente, con la galería de arcos hacia el patio */
  const caja3 = (P, zt, mT, mM, pie, tile) => { const Q = ccw(P), n = Q.length, B1 = O.buf(mM); for (let k = 0; k < n; k++) { const a = Q[k], b = Q[(k + 1) % n]; B1.quad(p3(a, pie !== undefined ? pie : z(a) - .5), p3(b, pie !== undefined ? pie : z(b) - .5), p3(b, zt), p3(a, zt)); } const cj = { uv: (x, y) => [x, y] }; O.tapa(Q, null, zt, mT, tile || 3, cj); };
  const BAJO = [[3061.6, 2203], [3058.4, 2214.6], [3064.3, 2217], [3071, 2216.4], [3078.4, 2199], [3083, 2187.4], [3090.4, 2175], [3088.6, 2168.6]]; caja3(BAJO, 1406.1, O.T.gris, mGris);
  { const Q = [[3071.1, 2216.4], [3078.5, 2199], [3083.1, 2187.4], [3090.5, 2175]]; for (let k = 0; k < 3; k++) { const a = Q[k], b = Q[k + 1], n = Math.round(dist(a, b) / 3.6), d = uni(b, a), o = [d[1] * .08, -d[0] * .08]; for (let i = 0; i < n; i++) { const p = mix(b, a, i / n), q = mix(b, a, (i + 1) / n), g = arriba(p[0] + 2, p[1]); calca([p[0] + o[0], p[1] + o[1]], [q[0] + o[0], q[1] + o[1]], g, g, g + 3.3, g + 3.3, 'arco'); } LUCES.push([...mix(a, b, .5).map((c, i) => c + (i ? 0 : 3)), arriba(a[0] + 2, a[1]), 8]); } }
  caja3([[3070.6, 2184], [3079.6, 2181.6], [3082.4, 2190.6], [3073.6, 2194]], 1406.5, mAzul, mAzul, 1406);
  /* los cobertizos azules de la punta noroccidental */
  for (const [P, zt, inc] of [[[[2964.2, 2166.8], [2970.6, 2176.6], [2977, 2174], [2976.6, 2170], [2967, 2163]], 1408.9], [[[2963.4, 2160.4], [2966.4, 2163], [2976.8, 2170.6], [2977.6, 2160.4], [2966, 2153.6]], 1409.8], [[[2966, 2153.6], [2977.4, 2160.4], [2978, 2155], [2970, 2147.8]], 1410.3]]) { O.tapa(ccw(P), null, zt, mAzul, 3, { uv: (x, y) => [x, y] }); const Q = ccw(P); for (let k = 0; k < Q.length; k++) { const a = Q[k], b = Q[(k + 1) % Q.length]; O.buf(mAzul).quad(p3(a, zt - .3), p3(b, zt - .3), p3(b, zt), p3(a, zt)); cyl(O.parts, mix(a, [2971, 2163], .06), z(a) - .3, .08, .08, zt - z(a) + .2, O.M.poste, 6); } }
  caja3([[2968, 2158], [2976, 2163], [2977, 2156.6], [2970.6, 2151.6]], 1409, mGris, mGris);

  /* 5. el patio del sur: pérgola de la llegada, oficina, hexágono de guadua, plazoleta y quioscos */
  { const P = [[2991.6, 2067.4], [3022.2, 2070.2], [3022.2, 2062], [2992.6, 2059.6]], zt = 1415.9; O.tapa(ccw(P), null, zt, mTol, 3, { uv: (x, y) => [x, y] }); for (let k = 0; k <= 8; k++) { const a = mix(P[0], P[1], k / 8), b = mix(P[3], P[2], k / 8); beam(O.parts, p3(a, zt - .12), p3(b, zt - .12), .14, .2, mCol); for (const p of [a, b]) box(O.parts, p, z(p) - .2, .16, .16, zt - z(p), [1, 0], mCol); } }
  { const a = [3013.6, 2068], b = [3014.6, 2081], zt = 1415.6, q = (p, s) => [p[0] + s, p[1]]; O.tapa(ccw([q(a, -2), q(a, 2), q(b, 2), q(b, -2)]), null, zt, mTol, 3, { uv: (x, y) => [x, y] }); for (const s of [-2, 2]) for (const t of [0, .5, 1]) { const p = q(mix(a, b, t), s); box(O.parts, p, z(p) - .2, .14, .14, zt - z(p) + .2, [1, 0], mCol); } }
  caja3([[2974, 2067.6], [2982, 2070.6], [2987.6, 2069.2], [2987.8, 2059.4], [2973.4, 2058.2]], 1413.6, O.T.gris, mGris); O.tapa(ccw([[2975, 2068], [2980, 2069], [2980, 2059.4], [2975, 2058.8]]), null, 1413.75, mBlan, 3, { uv: (x, y) => [x, y] });
  caja3(xy(TER_CONS.oficina).slice(3, 8).concat([[2990.4, 2053.6]]), 1415.5, O.T.gris, mTej);
  { const P = ccw(xy(TER_CONS.hexagono).slice(0, 6)), c = [2994.6, 2028.6], zt = 1417.4; for (let k = 0; k < 6; k++) { const a = P[k], b = P[(k + 1) % 6]; O.buf(mCan).tri(p3(a, zt), p3(b, zt), p3(c, zt + .9), [0, 0, 3, 0, 1.5, 3]); O.buf(mCan).quad(p3(a, zt - .3), p3(b, zt - .3), p3(b, zt), p3(a, zt)); const q = mix(a, c, .1); cyl(O.parts, q, z(q) - .3, .13, .13, zt - z(q) + .3, mCol, 8); } }
  { const c = [3033.4, 2036.6], P = [[3032, 2039.6], [3035.4, 2039.8], [3036, 2031.6], [3032.6, 2030]]; caja3(P, 1415.7, mTej, mTej); const m = 10; for (let k = 0; k < m; k++) { const f = t => { const a = -1.35 + t * 2.6; return [c[0] + 1.5 + Math.cos(a) * 7, c[1] + Math.sin(a) * 7.4]; }, a = f(k / m), b = f((k + 1) / m); O.buf(mGris).wall(a, b, 1416, 1416, z(a) - .3, z(b) - .3, .3, 2); beam(O.parts, p3(a, 1415.95), [c[0] + 1.6, c[1], 1415.95], .1, .16, mCol); } }
  for (const g of ['garita1', 'garita2']) { const Q = xy(TER_CONS[g]), b = bbox(Q, 0), zt = g === 'garita1' ? 1415.6 : 1415.1; caja3([[b[0] + .5, b[1] + .4], [b[2] - .5, b[1] + .4], [b[2] - .5, b[3] - .4], [b[0] + .5, b[3] - .4]], zt - .1, mGris, mGris); O.tapa([[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]], null, zt, mLam, 4, { uv: (x, y) => [x, y] }); for (const x of [.3, .65]) box(O.parts, [lerp(b[0], b[2], x), b[1] + .38], z([b[0], b[1]]), .9, .08, 2, [1, 0], mNeg, false); }
  caja3(xy(TER_CONS.azul), 1403.6, mAzul, mGris);

  /* 6. la bahía: carpa de cerchas blancas, paraderos, estación de servicio y bodega */
  { const J = [[3044.4, 2110, 3053.6, 2109], [3044, 2118, 3056.4, 2117], [3043.8, 2127, 3060.2, 2124.6], [3045, 2137.4, 3057.6, 2131.6]], ze = 1409.3, zr = 1410.2, g = abajo(3050, 2120), Bt = O.buf(mLam), Bs = O.buf(mSof, false);
    for (let k = 0; k < J.length; k++) { const a = [J[k][0], J[k][1]], b = [J[k][2], J[k][3]], c = mix(a, b, .55), m = 8; const zs = t => (t < .55 ? lerp(ze, zr, t / .55) : lerp(zr, ze, (t - .55) / .45));
      for (const h of [0, -.75]) for (const [p, q, zp, zq] of [[a, c, ze, zr], [c, b, zr, ze]]) beam(O.parts, p3(p, zp + h - .1), p3(q, zq + h - .1), .11, .11, mCer); for (let i = 0; i <= m; i++) { const t = i / m, p = mix(a, b, t); beam(O.parts, p3(p, zs(t) - .85), p3(p, zs(t) - .1), .07, .07, mCer, false); if (i < m) { const t1 = (i + 1) / m, q = mix(a, b, t1); beam(O.parts, p3(p, zs(t) - (i & 1 ? .1 : .85)), p3(q, zs(t1) - (i & 1 ? .85 : .1)), .06, .06, mCer, false); } }
      for (const t of [.1, .9]) { const p = mix(a, b, t); cyl(O.parts, p, g, .11, .11, zs(t) - .8 - g, mCer, 8); LUCES.push([p[0], p[1], g, 6]); }
      if (k) { const a0 = [J[k - 1][0], J[k - 1][1]], b0 = [J[k - 1][2], J[k - 1][3]], c0 = mix(a0, b0, .55), l = dist(a0, a) / 10; for (const [p, q, r, s, zp, zq] of [[a0, c0, c, a, ze, zr], [c0, b0, b, c, zr, ze]]) { Bt.quad(p3(p, zp), p3(q, zq), p3(r, zq), p3(s, zp), [0, 0, 0, .7, l, .7, l, 0]); Bs.quad(p3(p, zp - .06), p3(s, zp - .06), p3(r, zq - .06), p3(q, zq - .06)); } for (const t of [.2, .4, .6, .8]) beam(O.parts, p3(mix(a0, b0, t), zs(t) - .12), p3(mix(a, b, t), zs(t) - .12), .08, .1, mCer, false); } } }
  /* paraderos de la media luna, avisos y canecas */
  for (const r of ['refugio1', 'refugio2']) { const Q = ccw(xy(TER_CONS[r]).slice(0, 4)), c = [0, 1].map(i => Q.reduce((a, p) => a + p[i] / 4, 0)), g = abajo(c[0], c[1]) + .17, P = corrido(Q, .5); O.tapa(P, null, g + 2.75, mLam, 4, { uv: (x, y) => [x, y] }); for (let k = 0; k < 4; k++) O.buf(mCan).quad(p3(P[k], g + 2.55), p3(P[(k + 1) % 4], g + 2.55), p3(P[(k + 1) % 4], g + 2.76), p3(P[k], g + 2.76)); const d = uni([3061, 2129], [3069, 2139]); for (const s of [-1.8, 1.8]) box(O.parts, [c[0] + d[0] * s, c[1] + d[1] * s], g, .18, .18, 2.6, d, mCol); box(O.parts, c, g + .45, 2.6, .4, .06, d, mCol); }
  for (const [x, y] of [[3057.2, 2119.4], [3065.8, 2132.6], [3073.4, 2141.6]]) { const g = abajo(x, y) + .17; cyl(Om.parts, [x, y], g + .5, .22, .22, .7, mVer, 10); cyl(Om.parts, [x, y], g, .04, .04, .5, mCol, 6); }
  for (const [x, y] of [[3054.6, 2112], [3059.4, 2123.4], [3070.8, 2139.4]]) { const g = abajo(x, y) + .17; cyl(Om.parts, [x, y], g, .035, .035, 2.5, O.M.poste, 6); box(Om.parts, [x, y], g + 1.95, .55, .04, .6, [.6, .8], mBlan, false); }
  /* PRIMAX: marquesina con techo pardo, faja blanca y naranja, surtidores y tienda */
  { const Q = ccw(xy(TER_CONS.bomba).slice(0, 4)), zt = 1411.3, g = abajo(3084, 2115), c = [3084.5, 2114.8]; O.tapa(Q, null, zt, mTej, 3, { uv: (x, y) => [x, y] }); O.tapa(Q, null, zt - .95, mBlan, 3, { uv: (x, y) => [x, y] });
    for (let k = 0; k < 4; k++) { const a = Q[k], b = Q[(k + 1) % 4], d = uni(a, b), n = [d[1] * .06, -d[0] * .06], l = dist(a, b), s = (p, t) => [p[0] + d[0] * t + n[0], p[1] + d[1] * t + n[1]]; O.buf(mBlan).quad(p3(a, zt - .95), p3(b, zt - .95), p3(b, zt + .12), p3(a, zt + .12)); O.buf(mNar).quad(p3(s(a, 0), zt - .95), p3(s(a, l), zt - .95), p3(s(a, l), zt - .62), p3(s(a, 0), zt - .62)); const w = 6; calca(s(s(a, l / 2 - w / 2), 0), s(s(a, l / 2 + w / 2), 0), zt - .92, zt - .92, zt + .08, zt + .08, 'primax'); }
    const e = uni([3081.4, 2096.4], [3094.7, 2130.4]), f = [-e[1], e[0]]; for (const s of [-11, 0, 11]) { const p = [c[0] + e[0] * s, c[1] + e[1] * s]; box(O.parts, p, g, .6, .6, zt - .95 - g, e, mBlan); for (const t of [-2.4, 2.4]) { const q = [p[0] + e[0] * t, p[1] + e[1] * t]; box(O.parts, q, g, 1.7, .9, .18, e, O.M.hormigon); box(O.parts, q, g + .18, .95, .5, 1.75, e, mBlan); box(O.parts, q, g + .95, .8, .54, .6, e, mNar, false); } LUCES.push([p[0], p[1], g, 9]); box(O.parts, [p[0] + f[0] * 1.6, p[1] + f[1] * 1.6], zt - 1.02, 1.6, .5, .06, e, O.M.luz, false); } }
  caja3([[3115.2, 2142], [3104.6, 2121.8], [3099.4, 2123.2], [3108.4, 2141.6]], 1411, mAzul, mBlan, undefined, 3); caja3([[3104, 2120.4], [3096.8, 2105.8], [3092.2, 2107], [3098, 2121.8]], 1408.7, O.T.gris, mBlan);
  { const a = [3099.2, 2123.2], b = [3108.2, 2141.6], n = 4, g = abajo(3103, 2132); for (let i = 0; i < n; i++) { const p = mix(b, a, i / n), q = mix(b, a, (i + 1) / n), d = uni(a, b), o = [-d[1] * .07, d[0] * .07]; calca([p[0] + o[0], p[1] + o[1]], [q[0] + o[0], q[1] + o[1]], g + .1, g + .1, g + 3.6, g + 3.6, ['loc0', 'loc4', 'loc2', 'loc3'][i]); } }
  /* la bodega de techo blanco del lote del sur y el cuarto del fondo */
  { const P = [[3069.4, 2067.8], [3103.4, 2074.6], [3105, 2067.4], [3070.8, 2060.8]], zt = 1411; O.tapa(ccw(P), null, zt, mLam, 8, { uv: (x, y) => [x, y] }); for (let k = 0; k < 4; k++) O.buf(mCan).quad(p3(P[k], zt - .45), p3(P[(k + 1) % 4], zt - .45), p3(P[(k + 1) % 4], zt), p3(P[k], zt), [0, 0, 5, 0, 5, 1, 0, 1]); for (let k = 0; k <= 6; k++) for (const [a, b] of [[P[0], P[1]], [P[3], P[2]]]) { const p = mix(a, b, .01 + k / 6 * .98); box(O.parts, p, z(p) - .3, .22, .22, zt - z(p), [1, 0], mGris); } O.buf(mGris).quad(p3(P[0], z(P[0])), p3(P[1], z(P[1])), p3(P[1], zt - .4), p3(P[0], zt - .4)); }
  caja3([[3106, 2072.4], [3106, 2083.6], [3111.4, 2083.6], [3111.4, 2072.4]], 1408.4, O.T.gris, mBlan);

  /* 7. rampas y puentes peatonales. tablero: losa con barandas sobre [x, y, cota] */
  const tablero = (P, w, mat, o) => { o = o || {}; const n = P.length, N = P.map((p, k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(n - 1, k + 1)], d = uni(a, b); return [-d[1], d[0]]; }), at = (k, s) => [P[k][0] + N[k][0] * s, P[k][1] + N[k][1] * s], Bp = O.buf(o.losa || O.M.hormigon);
    for (let k = 0; k < n - 1; k++) { const za = P[k][2], zb = P[k + 1][2], a = at(k, -w / 2), b = at(k + 1, -w / 2), c = at(k + 1, w / 2), d = at(k, w / 2), e = o.pie ? 0 : .35, ya = o.pie ? z(P[k]) - .4 : za - e, yb = o.pie ? z(P[k + 1]) - .4 : zb - e; Bp.quad(p3(a, za), p3(b, zb), p3(c, zb), p3(d, za)); Bp.quad(p3(a, ya), p3(b, yb), p3(b, zb), p3(a, za)); Bp.quad(p3(c, yb), p3(d, ya), p3(d, za), p3(c, zb)); if (!o.pie) Bp.quad(p3(d, ya), p3(c, yb), p3(b, yb), p3(a, ya));
      for (const s of o.lados || [-1, 1]) { const u = at(k, s * (w / 2 - .06)), v = at(k + 1, s * (w / 2 - .06)); rejaA([u, v], (p, _a, _b, t) => lerp(za, zb, t), mat, 1.05, o.n || 4, 1.9); } } };
  { const r = TER_MURO.puente; const P = [[3047.6, 2091.4, 1410.4], [3061.5, 2092.7, 1410.9], [3070, 2087.6, 1410.4], [3080, 2084.5, 1410.5], [3091, 2084, 1410.8], [3102, 2085.8, 1409.7], [3111.5, 2088.2, 1408.8], [3122.6, 2088.4, 1407.7]]; if (r) tablero(P, 2.2, mVer); for (const [x, y] of [[3062, 2092.4], [3080, 2084.5], [3095, 2084.6], [3108, 2087.4]]) { const g = abajo(x, y); cyl(O.parts, [x, y], g - .3, .42, .42, 1409.6 - g + .3 + (x < 3096 ? .5 : -.7), O.M.hormigon, 12); } }
  tablero([[3048.2, 2109, 1405.6], [3050.2, 2092.6, 1407.2], [3052.9, 2073.4, 1409.1]], 1.6, mVer, { pie: true }); tablero([[3051.3, 2072.6, 1409.1], [3049.6, 2090.4, 1410.6]], 1.5, mVer, { pie: true, lados: [-1] }); tablero([[3050.6, 2072, 1409.1], [3053.7, 2072.6, 1409.1]], 1.8, mVer, { pie: true, lados: [-1] });
  /* la rampa de la calle 17, del andén al rellano del puente amarillo, y su enlace con la plataforma */
  tablero([[2949.6, 2142, 1400.6], [2951, 2159, 1402.6], [2951.9, 2173.6, 1404.38]], 2.1, O.M.poste, { pie: true, losa: mGris, n: 5 }); tablero([[2951.9, 2174.8, 1404.4], [2954.6, 2172, 1405.1], [2958.4, 2168.2, 1406.1]], 2, O.M.poste, { pie: true, losa: mGris, n: 5 });
  /* la escalera cubierta que sube de la calle 17 */
  { const a = [2948.6, 2136.4], b = [2958.6, 2148.4], d = uni(a, b), n = [-d[1], d[0]], q = (t, s) => { const p = mix(a, b, t); return [p[0] + n[0] * s, p[1] + n[1] * s]; }, za = z([2946.4, 2136]) + .15, zb = arriba(2962, 2150) + .1, m = 22; for (let i = 0; i < m; i++) { const p = q((i + .5) / m, 0), h = lerp(za, zb, (i + 1) / m); box(O.parts, p, h - 1.2, dist(a, b) / m + .02, 3, 1.2, d, O.M.hormigon, false); }
    const Bt = O.buf(mLam), T = (t, s, h) => p3(q(t, s), lerp(za, zb, t) + h); Bt.quad(T(0, -2, 2.9), T(1.04, -2, 2.6), T(1.04, 2, 2.6), T(0, 2, 2.9), [0, 0, 1.6, 0, 1.6, .4, 0, .4]); for (const s of [-2, 2]) { O.buf(mCan).quad(T(0, s, 2.65), T(1.04, s, 2.35), T(1.04, s, 2.65), T(0, s, 2.95)); O.buf(mGris).quad(T(0, s * .82, -1.5), T(1, s * .82, -1.5), T(1, s * .82, s < 0 ? 2.5 : 1), T(0, s * .82, s < 0 ? 2.8 : 1)); for (const t of [.05, .5, .96]) { const p = q(t, s * .82); box(O.parts, p, lerp(za, zb, t), .14, .14, 2.8, d, mCol); } }
    const P = [[2945.8, 2141], [2950.8, 2141], [2951, 2130.6], [2946, 2130.6]]; O.tapa(ccw(P), null, 1403.7, mLam, 6, { uv: (x, y) => [x, y] }); for (let k = 0; k < 4; k++) { O.buf(mCan).quad(p3(P[k], 1403.4), p3(P[(k + 1) % 4], 1403.4), p3(P[(k + 1) % 4], 1403.72), p3(P[k], 1403.72)); const p = mix(P[k], [2948.4, 2136], .12); box(O.parts, p, z(p) - .3, .16, .16, 1403.4 - z(p) + .3, [1, 0], mCer); } }
  /* la pasarela verde al Megacable: caja cerrada sobre columnas redondas */
  { const P = [[3061, 2206, 1405], [3058.4, 2216.5, 1405], [3058.2, 2256.4, 1405.2], [3075, 2259.6, 1405.3]], w = 1.75; for (let k = 0; k < 3; k++) { const a = P[k], b = P[k + 1], d = uni(a, b), n = [-d[1], d[0]], q = (p, s, h) => [p[0] + n[0] * s, p[1] + n[1] * s, p[2] + h], l = dist(a, b), m = Math.max(1, Math.round(l / 3)), Bp = O.buf(mPas), Bg = O.buf(mBlan);
      a[3] = 0; for (const s of [-1, 1]) { Bp.quad(q(a, s * w, -.5), q(b, s * w, -.5), q(b, s * w, 1.25), q(a, s * w, 1.25)); Bp.quad(q(a, s * w, 2.35), q(b, s * w, 2.35), q(b, s * w, 3.15), q(a, s * w, 3.15)); for (let i = 0; i <= m; i++) { const p = mix(a, b, i / m), h = lerp(a[2], b[2], i / m); beam(O.parts, [p[0] + n[0] * s * w, p[1] + n[1] * s * w, h + 1.2], [p[0] + n[0] * s * w, p[1] + n[1] * s * w, h + 2.4], .12, .12, mPas, false); } }
      Bg.quad(q(a, -w - .15, 3.2), q(b, -w - .15, 3.2), q(b, w + .15, 3.2), q(a, w + .15, 3.2)); Bp.quad(q(a, w, -.5), q(b, w, -.5), q(b, -w, -.5), q(a, -w, -.5)); O.buf(O.M.hormigon).quad(q(a, -w, 0), q(b, -w, 0), q(b, w, 0), q(a, w, 0)); }
    for (const [x, y] of [[3058.4, 2219], [3058.3, 2235], [3058.3, 2254.6]]) { const g = z([x, y]); cyl(O.parts, [x, y], g - 1, .7, .7, 1404.6 - g + 1, O.M.hormigon, 14); box(O.parts, [x, y], 1403.8, 3, 1.4, .75, [1, 0], O.M.hormigon); } }

  /* 8. el pórtico de la entrada: pilares de placa gris azulada, viga y pantalla */
  { const a = [3096.6, 2158.4], b = [3093, 2169.6], d = uni(a, b), za = z([3096, 2160]), zt = za + 6.6, n = [d[1], -d[0]]; for (const p of [a, b]) { box(O.parts, p, za - .5, .55, 1.3, zt - za + (p === a ? 1.5 : 0), d, mPort); for (let h = 1; h < 8; h += .95) if (p === a || h < 6.6) box(O.parts, p, za + h, .58, 1.33, .035, d, mCer, false); } beam(O.parts, p3(a, zt - .5), p3(b, zt - .5), .5, .95, mPort);
    const c = mix(a, b, .36), q = (s, o) => [c[0] + d[0] * s + n[0] * o, c[1] + d[1] * s + n[1] * o]; box(O.parts, c, zt - 1.3, 7.5, .5, 2.1, d, mNeg); for (const o of [.27, -.27]) { const s = o > 0 ? 1 : -1; calca(q(-3.7 * s, o), q(3.7 * s, o), zt - 1.25, zt - 1.25, zt + .75, zt + .75, 'led'); } const e = [a[0] + n[0] * .68, a[1] + n[1] * .68], u = (s) => [e[0] + d[0] * s, e[1] + d[1] * s]; calca(u(-.2), u(1.3), za + 2.5, za + 2.5, za + 4, za + 4, 'solo');
    /* separador amarillo y negro, con su caseta */
    const s0 = [3086, 2162.4], s1 = [3078, 2159.6], g = arriba(3082, 2161); box(O.parts, mix(s0, s1, .5), g, 8.4, 1.1, .35, uni(s0, s1), mAma); for (let k = 0; k < 6; k++) box(O.parts, mix(s0, s1, (k + .5) / 6), g + .02, .55, 1.14, .34, uni(s0, s1), mNeg, false); }

  /* 9. la calle 17: muro pintado con tejadillo, malla de concertina sobre el talud y el quiosco rojo */
  { const Q = [[2948.2, 2184], [2950.3, 2189.5], [2952.3, 2195], [2954.4, 2200.5], [2956.4, 2206], [2958.4, 2211], [2960.6, 2215.8]], P = Q.map((p, k) => { const a = Q[Math.max(0, k - 1)], b = Q[Math.min(Q.length - 1, k + 1)], d = uni(a, b); return [p[0] + d[1] * 2.6, p[1] - d[0] * 2.6]; }), tot = P.slice(1).reduce((s, p, k) => s + dist(P[k], p), 0), r = L.uv('mural'); let s = 0;
    for (let k = 0; k < P.length - 1; k++) { const a = P[k], b = P[k + 1], l = dist(a, b), za = z(Q[k]), zb = z(Q[k + 1]), d = uni(a, b), o = [-d[1] * .16, d[0] * .16], U = t => lerp(r[2], r[0], t / tot), a1 = [a[0] + o[0], a[1] + o[1]], b1 = [b[0] + o[0], b[1] + o[1]]; O.buf(mGris).wall(a, b, za + 3.1, zb + 3.1, za - .6, zb - .6, .3, 2); Bl.quad(p3(b1, zb + .05), p3(a1, za + .05), p3(a1, za + 3.05), p3(b1, zb + 3.05), [U(s + l), r[1], U(s), r[1], U(s), r[5], U(s + l), r[5]]); O.buf(mCan).quad([a[0] + o[0] * 5, a[1] + o[1] * 5, za + 3.15], [b[0] + o[0] * 5, b[1] + o[1] * 5, zb + 3.15], [b[0] - o[0], b[1] - o[1], zb + 3.45], [a[0] - o[0], a[1] - o[1], za + 3.45]); s += l; } }
  const tMalla = rep(tex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(170,175,175,.95)'; c.lineWidth = 3; for (let k = -w; k < w * 2; k += 21.33) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + h, h); c.stroke(); c.beginPath(); c.moveTo(k + h, 0); c.lineTo(k, h); c.stroke(); } })), mMalla = std(0xffffff, { map: tMalla, alphaTest: .35, side: DS });
  const cerca = (P, zf) => { K.valla(O.buf(mMalla, false), P, 2.1, .8, p => zf(p) + .1); for (let k = 0; k < P.length - 1; k++) { const a = P[k], b = P[k + 1], m = Math.max(1, Math.round(dist(a, b) / 3)); for (let i = 0; i < m; i++) { const p = mix(a, b, i / m), g = zf(p); box(Om.parts, p, g - .2, .12, .12, 2.6, [1, 0], O.M.hormigon); } beam(Om.parts, p3(a, zf(a) + 2.42), p3(b, zf(b) + 2.42), .16, .16, O.M.poste, false); } };
  { const Q = xy(TER_BUSES), P = corrido(ccw(PLAT), 1.1).filter(p => p[0] < 3052 && p[1] < 2235 && !(p[0] > 3044 && p[1] > 2052) && !(p[0] < 2964 && p[1] > 2140 && p[1] < 2172)), W1 = P.filter(p => p[1] >= 2172).sort((a, b) => a[0] - b[0]), S1 = P.filter(p => p[1] < 2172); let k0 = 0, dm = 0; for (let k = 1; k < S1.length; k++) { const d = dist(S1[k - 1], S1[k]); if (d > dm && d > 60 && Math.abs(S1[k][0] - S1[k - 1][0]) > 40) { dm = d; k0 = k; } } const S2 = S1.slice(k0).concat(S1.slice(0, k0)), dens = L0 => { const o = []; for (let k = 0; k < L0.length - 1; k++) { const m = Math.ceil(dist(L0[k], L0[k + 1]) / 12); for (let i = 0; i < m; i++) o.push(mix(L0[k], L0[k + 1], i / m)); } o.push(L0[L0.length - 1]); return o; }; if (Q.length) { if (W1.length > 1) cerca(dens(W1), z); if (S2.length > 1) cerca(dens(S2), z); } }
  cerca([[3099, 2237], [3108.4, 2234.4], [3118, 2226], [3124.4, 2214.6], [3129, 2199.4], [3127.4, 2184.4]], z);
  { const p = [2950.2, 2101.6], g = z(p) + .1; box(O.parts, p, g, 3.4, 2, 1.15, [0, 1], mRojo); box(O.parts, p, g + 1.15, 3.3, 1.9, .95, [0, 1], mNeg, false); box(O.parts, p, g + 2.1, 3.9, 2.7, .18, [0, 1], mRojo); }
  /* el muro de contención de la calle 16, con su guardavía amarilla (coronación del IGAC) */
  { const P = [[3000, 2244.4, 1393.9], [3016, 2244.4, 1394.6], [3035, 2244.4, 1396.1], [3054, 2244.4, 1398.1], [3074, 2244.3, 1400.4], [3085, 2243.4, 1400.7]]; for (let k = 0; k < P.length - 1; k++) { const a = P[k], b = P[k + 1], m = Math.round(dist(a, b) / 4); for (let i = 0; i < m; i++) { const p = mix(a, b, i / m), q = mix(a, b, (i + 1) / m), zp = lerp(a[2], b[2], i / m), zq = lerp(a[2], b[2], (i + 1) / m), g0 = Math.min(arriba(p[0], 2247.5), zp - .6) - .5, g1 = Math.min(arriba(q[0], 2247.5), zq - .6) - .5; O.buf(mGris).wall(p, q, zp, zq, g0, g1, .3, 2); calca([q[0], q[1] + .17], [p[0], p[1] + .17], g1, g0, zp - .02, zq - .02, 'hor'); beam(Om.parts, p3(p, zp + .55), p3(q, zq + .55), .08, .3, mAma, false); box(Om.parts, p, zp - .1, .14, .14, .75, [1, 0], mAma); } } }
  /* muro entre la vía de entrada y el patio nororiental */
  { const P = [[3091.4, 2170.6], [3102, 2173.6], [3118, 2179.6]]; for (let k = 0; k < 2; k++) { const zt = p => arriba(p[0], p[1] - 4) + .5; O.buf(mGris).wall(P[k], P[k + 1], zt(P[k]), zt(P[k + 1]), 1400.6, 1400.6, .3, 2); } }

  /* 10. buses, taxis y carros */
  { const Bf = O.buf(mCarro), R = rnd(77); const pon = (x, y, dx, dy, lb, L0) => { const d = uni([0, 0], [dx, dy]); bus(Bf, [x, y], d, lb, alto(x, y) + .04, L0); };
    for (let k = 0; k < 13; k++) { if (k === 4 || k === 9) continue; const q = mix([2973.4, 2141.4], [2979, 2084.6], k / 12); pon(q[0] - 2.6, q[1] - 1.6, .68, .73, [0, 4, 1, 0, 2, 4, 6][k % 7], k % 5 === 3 ? 7.4 : 11.6); }
    for (const [x, y, lb, l] of [[2990, 2190, 3, 7], [3003.6, 2193.4, 0, 7], [3009, 2195.2, 5, 7], [3014.4, 2197, 0, 7], [3020, 2198.6, 6, 7], [3041.4, 2205, 1, 7.4], [3047, 2207, 0, 7]]) pon(x, y, .62, -.78, lb, l);
    [[3006.6, 3], [3009.6, 5], [3012.4, 5], [3015.4, 0], [3018.4, 0], [3021.4, 2], [3024.4, 2]].forEach(([x, lb]) => pon(x, 2047.6 + (x - 3006) * .1, -.1, 1, lb, 7.2));
    [[2988.6, 0, 7], [2991.8, 0, 7], [2997.6, 0, 7], [3000.6, 2, 7]].forEach(([x, lb, l]) => pon(x, 2037.6, -.1, 1, lb, l)); [[3006, 4], [3009, 0], [3012, 4], [3015, 1], [3018, 0], [3021, 2], [3024, 4], [3027.4, 2]].forEach(([x, lb]) => pon(x, 2033 + (x - 3006) * .1, -.1, 1, lb, 7.2));
    [[2060.4, 2], [2057.4, 2], [2053.4, 4], [2048.4, 3]].forEach(([y, lb]) => pon(3036.6, y, 1, .04, lb, 7.4));
    [[3081.6, 0, 7], [3085, 0, 7], [3088, 5, 7], [3091.2, 0, 7], [3094.4, 6, 7], [3097.4, 0, 7], [3100.6, 3, 7]].forEach(([x, lb, l]) => pon(x - .6, 2211 + (x - 3081) * .1, -.28, .96, lb, l)); [[3088.6, 0], [3091.8, 2], [3095, 1], [3098, 5], [3101.2, 0], [3107.4, 2], [3110.6, 0], [3113.8, 2]].forEach(([x, lb]) => pon(x - 1.6, 2196.4 + (x - 3088) * .34, -.26, .97, lb, 7.2)); [[3105.4, 0], [3108.6, 6], [3111.8, 0], [3115, 4]].forEach(([x, lb]) => pon(x, 2182.6 + (x - 3105) * .34, -.3, .95, lb, 6.6));
    pon(3052, 2150, .95, .31, 3, 10.6); pon(3039.6, 2119, .1, -1, 5, 10); pon(3079, 2134.4, .75, .66, 2, 10.6); pon(3097, 2150, -.93, -.37, 2, 10.6); pon(2968, 2074, -.09, 1, 3, 7.2);
    for (let k = 0; k < 8; k++) { const t = 3057.4 + k * 2.75, q = [[3055, 2119.6], [3057.2, 2124.6], [3060, 2129.4], [3063.4, 2133.8], [3067, 2138], [3071.4, 2141.6]][k]; if (!q) break; const q2 = [[3057.2, 2124.6], [3060, 2129.4], [3063.4, 2133.8], [3067, 2138], [3071.4, 2141.6], [3076, 2145]][k], c = mix(q, q2, .5), d = uni(q2, q), n = [d[1], -d[0]]; auto(O, M, [c[0] + n[0] * 1.3, c[1] + n[1] * 1.3], d, 7, abajo(c[0], c[1]) + .04); }
    for (const [x, y, dx, dy, k] of [[3073, 2090.6, .95, -.2, 7], [3078, 2110, .36, .93, 0], [3090.6, 2116, .36, .93, 7], [3086, 2124.6, .36, .93, 2], [3064, 2079, 1, 0, 7], [3069, 2076.6, 1, .1, 7], [3076, 2077.6, 1, .15, 1], [3082, 2079, 1, .15, 4], [3079, 2162.6, .95, .3, 7], [3072.6, 2160, .95, .3, 7], [3112, 2150, -.7, -.7, 7], [3103, 2101, .5, .86, 3]]) auto(O, M, [x, y], uni([0, 0], [dx, dy]), k, alto(x, y) + .05); R(); }

  /* 11. luminarias, torre de reflectores y charcos de luz */
  for (const [x, y, dx, dy, h] of [[2964.6, 2120, 1, 0, 9], [2967, 2084, 1, 0, 9], [2970, 2048, 1, 0, 9], [3005, 2015.4, 0, 1, 9], [3042, 2020, -.4, .9, 9], [3050.6, 2048, -1, 0, 9], [3046, 2094, -1, 0, 8], [3056, 2146.6, -.3, .95, 8], [2993, 2205, .4, -.9, 9], [3028, 2216, .3, -.95, 9], [3083, 2222, 0, -1, 9], [3122.6, 2196, -1, 0, 9], [3083.6, 2146, -.6, -.8, 9], [3069.6, 2098, .5, .8, 9], [3101, 2158, 0, -1, 9]]) { const d = uni([0, 0], [dx, dy]), g = alto(x, y); K.luminaria([x, y], g, d, h, 1.8, O.M.poste); LUCES.push([x + d[0] * 2, y + d[1] * 2, g, 9]); }
  for (const [x, y] of [[2981, 2020], [3100, 2222.6]]) { const g = alto(x, y); cyl(O.parts, [x, y], g - .3, .22, .12, 16, O.M.poste, 8); for (const s of [-1, 0, 1]) box(O.parts, [x + s * .7, y], g + 15.2, .5, .3, .5, [1, 0], O.M.luz, false); LUCES.push([x, y, g, 16]); }
  K.charcos(LUCES);
  const g = O.fin(), gm = Om.fin(); gm.name = 'terminal-muebles'; const top = new THREE.Group(); top.name = 'terminal'; top.add(g, gm);
  top.traverse(o => { if (o.isMesh) { TERM.mallas++; o.userData.lejos = 2400; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); } }); gm.traverse(o => { if (o.isMesh) { o.userData.lejos = 420; o.castShadow = false; } });
  G.scene.add(top); TERM.group = top; TERM.tri = O.tri + Om.tri; TERM.ready = true;
}
