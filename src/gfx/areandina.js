/* ───────── Fundación Universitaria del Área Andina, seccional Pereira ─────────
   Las tres sedes del centro, cada una en su sitio:
   · Sede A, la principal (calle 24 n.º 8-55): al fondo de la plazoleta Pablo Oliveros, el cuerpo de la entrada (dos pisos de ladrillo y cuatro
     de balcones corridos de piedra, el último bajo un arco rebajado, con cubierta en bóveda azul); en la esquina de la carrera 9.ª, la caja de piedra
     en voladizo con la celosía verde y la carpa blanca encima; y por la carrera 9.ª, el cuerpo de lamas y el Centro de Simulación en Salud.
     La puerta está abierta: se entra a pie al vestíbulo.
   · Sede B, Bienestar (carrera 9.ª n.º 23-47): «Oasis, Hub de Felicidad», la casa blanca de listones de madera y puertas verde limón.
   · Sede C, Cultura e Innovación (carrera 10 n.º 24-11, esquina de la calle 24): ladrillo, tres pisos, el Cráter Living Lab.

   Plantas: contornos de la cartografía 1:1.000 del IGAC. Alturas: sus cotas de cubierta y el conteo de pisos. Fachadas: Street View de julio de 2019
   (calle 24) y de marzo y abril de 2024 (carreras 9.ª y 10). Cubiertas: foto satelital. Aproximado: patios y fachadas que no dan a la calle, y el vestíbulo. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { beam, box, cyl } from './victoria.js';
import { Obra, Mascara, dentro, bbox, rnd, suelo } from './bloques.js';
import { kit } from './plazasol.js';
import { Lienzo, PALO, lado } from './coomnes.js';
import { arbol } from './arboles.js';

export const AREA = { ready: false, group: null, tri: 0 };

/* ───────── ejes de la sede A: u hacia el oriente por la carrera 9.ª, v hacia el norte por la calle 24, desde la esquina ───────── */
const A0 = [2454.65, 3430.67], EU = [.9927, -.1208], EV = [.1208, .9927];
const P = (u, v) => [A0[0] + u * EU[0] + v * EV[0], A0[1] + u * EU[1] + v * EV[1]], PL = Q => Q.map(q => P(q[0], q[1]));
const uv = (x, y) => { const a = x - A0[0], b = y - A0[1]; return [a * EU[0] + b * EU[1], a * EV[0] + b * EV[1]]; };
const sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const ZP = 1411.6, Z1 = 1418.2, HP = 3.3, ZT = 1431.9;            /* plazoleta y vestíbulo; primer balcón; alto de piso; remate de los balcones */
const ZS = 1416.6, ZC = 1434.2, ZL = 1430.4, ZN = 1421.9, UC = 15.6, UL = 24.1, UN = 59.5, VF = 20.4, VN = 42.3;   /* caja: cielo y remate; lamas; nave. Fines en u; fondo de la caja y medianera norte */
const UB = 4.6, UM = 6.2;                                          /* paño de los balcones y muro de la entrada */
/* la rasante de la calle 24: el relieve traía ahí una joroba de cuatro metros que no existe */
const zCalle = v => { const T = [[0, 1409.4], [20, 1410.9], [30, 1411.3], [42, 1411.5], [60, 1411.4], [76, 1411.1]]; if (v <= 0) return T[0][1]; for (let k = 1; k < T.length; k++) if (v < T[k][0]) return lerp(T[k - 1][1], T[k][1], (v - T[k - 1][0]) / (T[k][0] - T[k - 1][0])); return T[5][1]; };
const LOTE = PL([[.2, 1.9], [UN, .3], [UN, 20.4], [40, 22], [24, 42.3], [UM, VN], [UM, VF], [.2, VF]]), PLAZA = PL([[-4.6, 20.5], [UM + .1, 20.5], [UM + .1, VN], [-4.6, VN]]);
/* sede B, frente de oriente a occidente; sede C, frente de la esquina hacia el occidente */
const B0 = [2487.1, 3416.3], B1 = [2477.2, 3417.45], BFO = [-.115, -.9934];
const C0 = [2427.01, 3331.83], C1 = [2404.6, 3333.6], CFO = [-.1291, -.9916], CL = 41;
const at = (p, d, l) => [p[0] + d[0] * l, p[1] + d[1] * l];
const PB = [B0, B1, at(B1, BFO, 26.4), at(B0, BFO, 26.4)], PC = [C0, C1, at(C1, CFO, CL), at(C0, CFO, CL)];

function nivel(x, y, z, corte) {
  const [u, v] = uv(x, y); if (u < -58 || u > 64 || v < 6 || v > 84) return z;
  /* se rebaja la joroba, con la ladera peinada hacia los lados */
  const w = sm((u + 58) / 26) * (1 - sm((u - 26) / 34)) * sm((v - 6) / 8) * (1 - sm((v - 68) / 14)); let q = lerp(z, Math.min(z, zCalle(v)), w);
  if (u > -34 && u < 26 && v > 14 && v < 72 && q > zCalle(v)) q = lerp(q, zCalle(v), w);
  if (v > 20.4 && v < VN + .2 && u > -6.4 && u < 26) q = lerp(q, ZP, u < -4.6 && v < 31 ? 0 : sm((u + 6.4) / 1.8));
  return corte ? q - (u > -4.6 && u < 26 && v > 20.4 && v < VN ? .25 : 0) : q;
}
export function padAreandina() { const b = bbox(PL([[-58, 6], [64, 6], [64, 84], [-58, 84]]), 1); (W.pads = W.pads || []).push({ x0: b[0], y0: b[1], x1: b[2], y1: b[3], calles: true, top: (x, y, z) => nivel(x, y, z, false), cut: (x, y, z) => nivel(x, y, z, true) }); AREA.pad = true; }

/* ───────── antes de levantar la ciudad ───────── */
export function prepAreandina() {
  if (!AREA.pad || !W.bHide || !W.cellPT) return;
  /* los edificios del mapa que ocupan el sitio, por su centro */
  const quita = [[2475, 3439], [2500, 3427], [2474, 3466], [2462, 3459], [2464, 3446], [2505, 3446], [2482, 3417], [2480, 3404], [2410, 3318], [2416, 3330], [2413, 3302]];
  for (const [x, y] of quita) { let m = -1, d = 3.2; for (let b = 0; b < W.nb; b++) { const e = Math.hypot(W.bCx[b] - x, W.bCy[b] - y); if (e < d) { d = e; m = b; } } if (m >= 0) W.bHide[m] = 1; }
  const T = [LOTE, PLAZA, PB, PC].map(Q => [Q, bbox(Q, 1)]), prev = W.sinZona;
  W.sinZona = (x, y) => (prev && prev(x, y)) || T.some(([Q, b]) => x > b[0] && x < b[2] && y > b[1] && y < b[3] && dentro(x, y, Q));
  const b = bbox(PL([[-22, -4], [62, -4], [62, 90], [-22, 90]]), 4), m = new Mascara(b[0], b[1], b[2], b[3], 1.5); m.poli(LOTE, 1.5); m.poli(PLAZA, 2); m.poli(PL([[-18.6, 1], [-.2, 1], [-.2, 20.5], [-5, 20.5], [-5, 88], [-18.6, 88]]), 0); m.aplica();
  const mc = new Mascara(2395, 3284, 2434, 3342, 1.5); mc.poli(PC, 1.5); mc.aplica();
  for (const [u, v, h] of [[-9.6, 9, 11], [-9.4, 33.5, 12.5], [-9.6, 52, 10.5], [-17.2, 16, 10.5], [-17.3, 40, 12]]) { const p = P(u, v); arbol(p[0], p[1], h, 'real'); }
  for (const [u, v] of [[-9.6, 43], [-9.5, 63], [-17.2, 29], [-17.4, 56]]) { const p = P(u, v); arbol(p[0], p[1], 5.2, 'ficus'); }
  AREA.listo = true;
}

/* ───────── letras de la marca: redondas, de trazo único ───────── */
function marca(T, x, y, h, col, luz) {
  const g = { A: [.74, c => { c.moveTo(0, 0); c.lineTo(0, .55); c.arc(.37, .6, .37, Math.PI, 0, true); c.lineTo(.74, 0); c.moveTo(0, .3); c.lineTo(.74, .3); }], R: [.68, c => { c.moveTo(0, 0); c.lineTo(0, .97); c.lineTo(.36, .97); c.arc(.36, .69, .28, Math.PI / 2, -Math.PI / 2, true); c.lineTo(.06, .41); c.moveTo(.34, .41); c.lineTo(.66, 0); }],
    E: [.58, c => { c.moveTo(.56, .9); c.quadraticCurveTo(.02, 1.12, .04, .74); c.quadraticCurveTo(.05, .52, .42, .52); c.quadraticCurveTo(0, .52, 0, .26); c.quadraticCurveTo(.02, -.12, .58, .07); }], N: [.72, c => { c.moveTo(0, 0); c.lineTo(0, .97); c.lineTo(.72, 0); c.lineTo(.72, .97); }],
    D: [.72, c => { c.moveTo(0, 0); c.lineTo(0, .97); c.lineTo(.3, .97); c.bezierCurveTo(.86, .97, .86, 0, .3, 0); c.lineTo(0, 0); }], I: [0, c => { c.moveTo(0, 0); c.lineTo(0, .97); }] };
  for (const [c, k] of luz === undefined ? [[T.c, col]] : [[T.c, col], [T.e, luz]]) { c.save(); c.translate(T.X(x), T.Y(y)); c.scale(h * T.sx, -h * T.sy); c.strokeStyle = k; c.lineWidth = .15; c.lineCap = c.lineJoin = 'round'; let q = .09; for (const l of 'AREANDINA') { c.save(); c.translate(q, .09); c.scale(.66, .86); c.beginPath(); g[l][1](c); c.restore(); c.stroke(); q += g[l][0] * .66 + .27; } c.restore(); }
}
const ANCHO = 'AREANDINA'.split('').reduce((s, l) => s + { A: .74, R: .68, E: .58, N: .72, D: .72, I: 0 }[l] * .66 + .27, 0) - .1;   /* ancho de la marca para alto 1 */

/* ───────── calcas: ventanas, puertas y avisos, con su luz de noche ───────── */
function calcas() {
  const A = new Lienzo(2048, 2048), R = rnd(1983), MA = '#dfe1df', CA = '#ffe6b4', FR = '#e2edff', LIM = '#7dbb2c';
  const txt = (T, t, x, y, h, col, est, luz) => { T.texto(t, x, y, h, col, est || '600', PALO); if (luz) { const e = T.e; e.fillStyle = luz; e.textAlign = 'center'; e.textBaseline = 'alphabetic'; e.font = T.c.font; e.fillText(t, T.X(x), T.Y(y)); } };
  /* ventana de aluminio claro de n hojas; per: persianas verticales; reja: persiana metálica en el dintel */
  const vent = (k, w, h, n, o) => A.add(k, w, h, 74, T => { o = o || {}; T.r(0, 0, w, h, o.marco || MA); const top = o.reja || 0, a = (w - .07 * (n + 1)) / n;
    for (let i = 0; i < n; i++) { const x = .07 + i * (a + .07); T.grad(x, .07, a, h - .14 - top, '#5d7580', '#27343b'); if (o.per) for (let q = x + .03; q < x + a - .04; q += .1) if (R() < o.per) T.r(q, .07, .075, h - .14 - top, 'rgba(214,214,204,.55)'); T.c.fillStyle = 'rgba(255,255,255,.13)'; T.c.beginPath(); T.c.moveTo(T.X(x + a * .15), T.Y(h - top - .07)); T.c.lineTo(T.X(x + a * .5), T.Y(h - top - .07)); T.c.lineTo(T.X(x + a * .3), T.Y(.07)); T.c.lineTo(T.X(x), T.Y(.07)); T.c.fill(); if (o.luz) T.luz(x, .07, a, h - .14 - top, o.luz); }
    if (top) { T.rr(0, h - top, w, top, '#7e807d'); for (let y = h - top + .03; y < h; y += .1) { T.r(0, y, w, .045, '#b9bab4'); T.r(0, y - .015, w, .015, '#3d3f3e'); } } if (o.tr) T.rr(.07, (h - top) * o.tr, w - .14, .05, MA); });
  vent('w6', 6.2, 1.75, 6, { per: .35, luz: CA }); vent('w3', 3, 1.5, 3, { luz: FR }); vent('wq', .72, .72, 1, {}); vent('wa', 2.2, 1.45, 2, { per: .5, luz: CA }); vent('wb', 2.2, 1.45, 2, { per: .2 });
  vent('wg', 3.2, 2.3, 2, { per: .3, reja: .5, luz: CA }); vent('wh', 3.4, 2.1, 1, { reja: .45, marco: '#c9cbc7' }); vent('wn', 1.55, 2, 2, { per: .8, reja: .5 }); vent('wc', 1, 1.25, 1, { reja: .3 });
  vent('aula', 3.2, 2.35, 3, { per: .3, luz: FR, tr: .72 }); vent('aulb', 3.2, 2.35, 3, { per: .7, tr: .72 }); vent('slot', .34, 1.3, 1, { luz: CA });
  A.add('pta', 1, 2.3, 74, T => { T.r(0, 0, 1, 2.3, '#8f5f3c'); T.r(.06, 0, .88, 2.24, '#a9744b'); T.r(.34, 1.35, .32, .6, '#33424a'); T.r(.82, 1, .06, .16, '#d8d8d4'); });
  /* puertas verdes de la clínica odontológica y del centro de simulación, y la vitrina */
  const verde = (T, w, h, L) => { T.r(0, 0, w, h, '#6b6e6a'); T.r(.05, 0, w - .1, h - .05, '#5fa52b'); T.luz(.05, 0, w - .1, h - .05, '#16260a'); T.r(w / 2 - .012, 0, .024, h, '#33591a'); T.r(w / 2 - .1, .95, .03, .4, '#e6e8e4'); T.r(w / 2 + .07, .95, .03, .4, '#e6e8e4'); L.forEach(([t, y, s, e]) => txt(T, t, w / 2, y, s, '#f4f8ec', e || '600', '#cfe6b8')); };
  A.add('podo', 1.8, 2.3, 110, T => verde(T, 1.8, 2.3, [['Clínica', 1.93, .21], ['Odontológica', 1.68, .21], ['Areandina', 1.43, .21, '400']]));
  A.add('psim', 2, 2.45, 110, T => { verde(T, 2, 2.45, [['Centro de', 1.72, .19], ['Simulación', 1.48, .21, '700'], ['Integral en Salud', 1.24, .18, '400']]); marca(T, 1 - ANCHO * .09, 2.05, .18, '#f4f8ec', '#cfe6b8'); });
  A.add('vsim', 4.8, 1.95, 90, T => { T.r(0, 0, 4.8, 1.95, '#2b2e2f'); T.grad(.08, .08, 4.64, 1.79, '#8d9698', '#5a6467'); T.luz(.08, .08, 4.64, 1.79, '#38424a'); T.rr(1.25, .08, 2.3, 1.79, '#3f8a2c'); T.luz(1.25, .08, 2.3, 1.79, '#1f4a14'); marca(T, 2.4 - ANCHO * .09, 1.55, .18, '#fff', '#dff0d0'); txt(T, 'Centro de', 2.4, 1.2, .24, '#fff', '600', '#dff0d0'); txt(T, 'Simulación', 2.4, .93, .27, '#fff', '700', '#dff0d0'); txt(T, 'Integral en Salud', 2.4, .66, .23, '#fff', '400', '#dff0d0'); T.rr(1.75, .32, 1.3, .19, '#e06a34'); txt(T, 'areandina.edu.co', 2.4, .36, .14, '#fff', '600'); });
  /* la valla de la celosía */
  A.add('valla', 5.2, 8.6, 60, T => { T.grad(0, 0, 5.2, 8.6, '#7cc243', '#3f9a35'); T.luz(0, 0, 5.2, 8.6, '#1c3a12'); T.c.save(); T.c.globalAlpha = .28; for (const [x, y, r, c] of [[4.6, 7.4, 1.7, '#c8e36a'], [.4, 5.6, 1.3, '#2b7d3a'], [4.9, 1.2, 1.5, '#1f7040']]) { T.c.fillStyle = c; T.c.beginPath(); T.c.arc(T.X(x), T.Y(y), r * T.sx, 0, 6.3); T.c.fill(); } T.c.restore();
    marca(T, 2.6 - ANCHO * .29, 6.75, .58, '#fff', '#e6f5da'); txt(T, 'Fundación Universitaria', 2.6, 6.28, .29, '#fff', '400', '#dfeed2'); txt(T, 'del Área Andina', 2.6, 5.92, .29, '#fff', '400', '#dfeed2'); txt(T, 'Vive tu', 2.6, 4.55, .66, '#fff', '400', '#e6f5da'); txt(T, 'universidad', 2.6, 3.8, .74, '#fff', '700', '#e6f5da'); T.rr(.5, 2.45, 4.2, .62, '#e06a34'); txt(T, 'Matrículas abiertas', 2.6, 2.62, .36, '#fff', '700', '#ffe2cc'); txt(T, 'www.areandina.edu.co', 2.6, 1.5, .36, '#fff', '600', '#e6f5da'); });
  A.add('letra', 4.9, .92, 150, T => { T.c.clearRect(0, 0, 9999, 9999); marca(T, .03, .08, .74, '#fff', '#ffffff'); });
  A.add('letrg', 4.9, .92, 60, T => marca(T, .03, .08, .74, '#8b8d8c'));
  A.add('sub', 4.7, .34, 150, T => txt(T, 'Fundación Universitaria del Área Andina', 2.35, .09, .235, '#f6f6f2', '600', '#fff'));
  A.add('pend', 4.6, 1.5, 80, T => { T.r(0, 0, 4.6, 1.5, '#f0f1ee'); txt(T, 'JUNTOS CUMPLIMOS SUEÑOS', 2.3, .95, .27, '#5c9a3a', '600'); txt(T, '¡Bienvenidos a la seccional Pereira!', 2.3, .52, .22, '#2e4a63', '600'); T.linea(.6, .3, 4, .3, '#7cc243', .03); });
  /* sede B */
  A.add('oasis', 2.3, 2.6, 110, T => { T.grad(0, 0, 2.3, 2.6, '#6c7376', '#454b4e'); T.luz(0, 0, 2.3, 2.6, '#3a4040'); txt(T, 'oasis', 1.15, 1.5, .62, '#23282a', '700'); txt(T, 'Hub de Felicidad', 1.15, 1.2, .25, '#23282a', '600'); T.r(1.14, 0, .02, 2.6, '#2c3032'); T.r(1.02, .9, .03, .7, '#dfe2e2'); T.r(1.25, .9, .03, .7, '#dfe2e2'); });
  A.add('pvid', 1.05, 2.45, 90, T => { T.r(0, 0, 1.05, 2.45, '#3b4144'); T.grad(.04, .02, .97, 2.38, '#5b666a', '#30383b'); T.luz(.04, .02, .97, 2.38, '#8a8468'); T.r(.85, .8, .03, .75, '#dfe2e2'); });
  A.add('vosc', 3, 1.5, 60, T => { T.r(0, 0, 3, 1.5, '#23272a'); for (let x = 0; x < 3; x += .16) T.r(x, 0, .1, 1.5, '#3a3a3a'); T.luz(0, 0, 3, 1.5, '#1c1a14'); });
  /* sede C */
  A.add('crater', 11, 1.2, 100, T => { T.grad(0, 0, 11, 1.2, '#9a9c9c', '#868889'); T.luz(0, 0, 11, 1.2, '#1a1b1b'); txt(T, 'CRÁTER', 2.7, .43, .72, '#fff', '700', '#fff'); txt(T, 'L I V I N G   L A B', 2.7, .12, .24, '#f2f2f2', '600', '#ddd'); T.rr(5.35, .15, .03, .9, '#fff'); marca(T, 5.9, .42, .62, '#fff', '#fff'); txt(T, 'Fundación Universitaria del Área Andina', 7.9, .13, .235, '#fff', '600', '#eee'); });
  A.add('juri', 3.5, 2.5, 90, T => { T.r(0, 0, 3.5, 2.5, '#eef0ee'); for (let i = 0; i < 4; i++) { T.grad(.08 + i * .855, .75, .78, 1.67, '#8b9ba2', '#46545b'); T.luz(.08 + i * .855, .75, .78, 1.67, CA); } T.grad(.08, .08, 1.65, .58, '#6d7c83', '#3f4c53'); T.grad(1.79, .08, 1.63, .58, '#6d7c83', '#3f4c53'); txt(T, 'CONSULTORIO JURÍDICO Y', 1.75, 1.62, .23, 'rgba(240,244,244,.85)', '400'); txt(T, 'CENTRO DE CONCILIACIÓN', 1.75, 1.28, .23, 'rgba(240,244,244,.85)', '400'); });
  A.add('vc3', 2.6, .62, 80, T => { T.r(0, 0, 2.6, .62, '#e8e9e5'); for (let y = .06; y < .56; y += .1) T.r(.06, y, 2.48, .06, '#5c6163'); T.luz(0, 0, 2.6, .62, '#1f1c12'); });
  A.add('vc2', 1.4, .9, 80, T => { T.r(0, 0, 1.4, .9, '#eceeec'); T.grad(.06, .06, .61, .78, '#738189', '#38454c'); T.grad(.73, .06, .61, .78, '#738189', '#38454c'); });
  A.add('ptoc', 4.5, 2.95, 80, T => { T.r(0, 0, 4.5, 2.95, '#d4d8d8'); for (let i = 0; i < 4; i++) { T.grad(.05 + i * 1.112, .05, 1.06, 2.85, '#59676c', '#8b979a'); T.luz(.05 + i * 1.112, .05, 1.06, 2.85, '#b39a6c'); } T.r(.4, .6, 1, 1, 'rgba(230,240,235,.35)'); T.r(3.5, .3, .6, 1.5, 'rgba(240,170,50,.8)'); T.r(1.2, 2.55, 2, .08, 'rgba(255,255,255,.8)'); });
  A.add('pcre', 1.15, 2.6, 80, T => { T.r(0, 0, 1.15, 2.6, '#dfe2e2'); T.grad(.06, .02, 1.03, 2.5, '#4c585d', '#7c8789'); T.luz(.06, .02, 1.03, 2.5, '#b39a6c'); T.r(.75, .5, .28, 1.5, '#e6a033'); });
  /* vestíbulo */
  A.add('muro', 5.4, 2, 90, T => { T.grad(0, 0, 5.4, 2, '#74b83c', '#4b9a34'); T.luz(0, 0, 5.4, 2, '#56782e'); marca(T, 2.7 - ANCHO * .29, .85, .58, '#fff', '#fff'); txt(T, 'Seccional Pereira', 2.7, .4, .3, '#fff', '400', '#fff'); });
  A.add('pant', 1.6, .95, 110, T => { T.rr(0, 0, 1.6, .95, '#15181a'); T.rr(.04, .05, 1.52, .86, LIM); T.luz(.04, .05, 1.52, .86, '#9ad04a'); T.r(.04, .05, 1.52, .3, '#f3f5ef'); marca(T, .8 - ANCHO * .13, .52, .26, '#fff', '#fff'); txt(T, 'Bienvenidos', .8, .13, .15, '#2e5b1c', '700'); });
  return A;
}

/* ───────── la obra ───────── */
export function buildAreandina() {
  if (!AREA.listo) return;
  const O = new Obra('areandina'), Od = new Obra('areandina-menudo'), K = kit(O), { p3, pano } = K, R = rnd(855), DS = THREE.DoubleSide, SL = O.S, LUCES = [];
  const std = (col, o) => new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: .85, metalness: 0 }, o || {})), rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const sucio = (c, w, h, n, a) => { for (let k = 0; k < n; k++) { c.fillStyle = R() < .6 ? `rgba(50,46,40,${a * R()})` : `rgba(255,252,244,${a * R()})`; c.fillRect(R() * w, R() * h, 1 + R() * 5, 1 + R() * 5); } };
  /* ladrillo a la vista: una vuelta, 1,92 m (8 ladrillos por 24 hiladas) */
  const ladr = (cols, junta) => rep(tex(1024, 1024, (c, w, h) => { c.fillStyle = junta; c.fillRect(0, 0, w, h); const a = w / 8, b = h / 24; for (let j = 0; j < 24; j++) for (let i = -1; i < 8; i++) { c.fillStyle = cols[(R() * cols.length) | 0]; const x = (i + (j & 1) * .5) * a + 2.5, y = j * b + 2.5; if (i < 0 && !(j & 1)) continue; c.fillRect(x, y, a - 5, b - 5); if (x + a > w) c.fillRect(x - w, y, a - 5, b - 5); c.fillStyle = 'rgba(255,240,225,.1)'; c.fillRect(x, y, a - 5, 4); c.fillStyle = 'rgba(40,20,12,.16)'; c.fillRect(x, y + b - 10, a - 5, 4); } sucio(c, w, h, 5000, .07); }));
  const mLad = std(0xfff0e0, { map: ladr(['#c39a84', '#bd937d', '#c9a18b', '#b88d78', '#c59f8c', '#bf9681'], '#a8988a'), side: DS }), mLaN = std(0xffffff, { map: ladr(['#c4663c', '#bd5e36', '#c96c42', '#b95a33'], '#8f4c30'), side: DS }), mLaP = std(0xffffff, { map: ladr(['#b06d4c', '#a86343', '#9d5b3f', '#bb7b58', '#94573f'], '#8c7a69'), side: DS });
  /* piedra en lajas irregulares, de hiladas desiguales (una vuelta, 4,8 m) */
  const lajas = (cols, junta, man) => rep(tex(1024, 1024, (c, w, h) => { c.fillStyle = junta; c.fillRect(0, 0, w, h); let y = 0; const H = [70, 52, 84, 60, 76, 58, 90, 64, 72, 56, 80, 62, 68, 74, 58]; for (const b0 of H) { const b = Math.min(b0, h - y); if (b < 6) break; let x = 0; while (x < w) { let a = 60 + R() * 150; if (w - x - a < 60) a = w - x; c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect(x + 1.5, y + 1.5, a - 3, b - 3);
      c.save(); c.beginPath(); c.rect(x + 1.5, y + 1.5, a - 3, b - 3); c.clip(); for (let k = 0; k < 9; k++) { c.fillStyle = man[(R() * man.length) | 0]; c.beginPath(); c.ellipse(x + R() * a, y + R() * b, 10 + R() * 60, 4 + R() * 16, R() * .8 - .4, 0, 6.3); c.fill(); } c.restore(); x += a; } y += b; } sucio(c, w, h, 7000, .08); }));
  const mPie = std(0xffffff, { map: lajas(['#d6bd94', '#ccae82', '#dcc8a4', '#c8a574', '#d2b78c', '#dccdb0'], '#a08d6e', ['rgba(190,130,60,.16)', 'rgba(240,226,196,.2)', 'rgba(150,140,120,.12)']), roughness: .8, side: DS });
  const mPiG = std(0xfff4e2, { map: lajas(['#cfc3ac', '#c7baa2', '#d6ccb8', '#c9bda8', '#d2c7b2', '#c4b59b'], '#aa9f8b', ['rgba(176,128,72,.13)', 'rgba(236,230,214,.2)', 'rgba(120,118,108,.1)']), roughness: .82, side: DS });
  const mBla = std(0xecebe6, { side: DS }), mGri = std(0xb9bbb8, { side: DS }), mOsc = std(0x34383a, { side: DS }), mAce = std(0xc6cacc, { roughness: .35, metalness: .6 }), mAlu = std(0xe4e6e5, { roughness: .45, metalness: .25 }), mNeg = std(0x1d2022, { roughness: .6, side: DS }), mBro = std(0x2b2927, { roughness: .6, metalness: .3, side: DS }), mLim = std(0x76bf2a, { roughness: .6, side: DS }), mCar = std(0x565d62, { side: DS }), mMad = std(0x6b4430, { roughness: .7 });
  const mTub = std(0xffffff, { emissive: 0xf4f8ff, emissiveIntensity: 1.2 });
  /* lamas horizontales (una vuelta: 10 lamas, 2 m) */
  const mLam = std(0xffffff, { roughness: .5, metalness: .25, side: DS, map: rep(tex(128, 1024, (c, w, h) => { for (let k = 0; k < 10; k++) { const b = h / 10, g = c.createLinearGradient(0, k * b, 0, k * b + b); g.addColorStop(0, '#dde1e4'); g.addColorStop(.3, '#a9afb4'); g.addColorStop(.62, '#6a7075'); g.addColorStop(.7, '#191c1f'); g.addColorStop(1, '#25292c'); c.fillStyle = g; c.fillRect(0, k * b, w, b + 1); } })) });
  const mBal = std(0xffffff, { roughness: .8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#7d8184'; c.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const q = 136 + R() * 16 | 0; c.fillStyle = `rgb(${q},${q + 3},${q + 5})`; c.fillRect(i * 64 + 1.5, j * 64 + 1.5, 61, 61); } sucio(c, w, h, 5000, .1); })) });
  const mTac = std(0xc0a377, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), mPor = std(0xffffff, { roughness: .28, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#d9d8d2'; c.fillRect(0, 0, w, h); sucio(c, w, h, 900, .05); c.fillStyle = 'rgba(90,90,84,.35)'; c.fillRect(0, 0, w, 2); c.fillRect(0, 0, 2, h); })) });
  /* adoquín gris de la calle 24, en espiga (una vuelta, 1,6 m) */
  const mAdo = std(0xffffff, { roughness: .95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#5d5c58'; c.fillRect(0, 0, w, h); const s = 32; for (let j = -2; j < 18; j++) for (let i = -2; i < 18; i++) { const m = ((i - j) % 4 + 4) % 4, q = 122 + R() * 26 | 0; c.fillStyle = `rgb(${q},${q - 2},${q - 7})`; if (m === 0) c.fillRect(i * s + 1.5, j * s + 1.5, s * 2 - 3, s - 3); else if (m === 3) c.fillRect(i * s + 1.5, j * s + 1.5, s - 3, s * 2 - 3); } sucio(c, w, h, 5000, .12); })) });
  /* cubiertas: lámina gris y bóveda azul a franjas */
  const mTec = std(0xffffff, { roughness: .75, side: DS, map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#9b9f9b'; c.fillRect(0, 0, w, h); for (let k = 0; k < 60; k++) { c.fillStyle = ['rgba(80,84,76,.12)', 'rgba(190,192,184,.13)', 'rgba(110,104,84,.12)'][k % 3]; c.fillRect(R() * w, 0, 8 + R() * 60, h); } for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x, 0, 3, h); } sucio(c, w, h, 900, .08); })) });
  const mAzu = std(0xffffff, { roughness: .5, metalness: .15, side: DS, map: tex(1024, 64, (c, w, h) => { const F = [[0, .15, '#7d9fcb'], [.15, .68, '#bcd3e8'], [.68, .8, '#7394c4'], [.8, .92, '#a6c1e0'], [.92, 1, '#7d9fcb']]; for (const [a, b, k] of F) { c.fillStyle = k; c.fillRect(a * w, 0, (b - a) * w + 1, h); } c.fillStyle = 'rgba(30,50,80,.16)'; for (let x = 0; x < w; x += 16) c.fillRect(x, 0, 2, h); }) });
  const mCarp = std(0xf4f3ee, { roughness: .7, side: DS }), mMat = std(0xffffff, { side: DS, alphaTest: .45, map: rep(tex(512, 160, (c, w, h) => { c.clearRect(0, 0, w, h); for (let k = 0; k < 760; k++) { const x = R() * w, l = h * (.35 + R() * .62), t = (R() - .5) * 74; c.strokeStyle = ['#4c7a30', '#6b9440', '#8aa850', '#3a5f26', '#9c8a4a'][(R() * 4.3) | 0]; c.lineWidth = 2 + R() * 3.4; c.beginPath(); c.moveTo(x, h); c.quadraticCurveTo(x + t * .2, h - l * .7, x + t, h - l); c.stroke(); } })) });
  const mVid = new THREE.MeshStandardMaterial({ color: 0xa9c4c8, roughness: .06, metalness: .2, transparent: true, opacity: .26, side: DS, depthWrite: false }), mCel = std(0xffffff, { roughness: .6, side: DS, vertexColors: true });
  const mFon = std(0x3c484d, { side: DS, emissive: 0xffe2ae, emissiveIntensity: 0 }); mFon.userData.night = .55; TRK.nightMats = (TRK.nightMats || []).concat([mFon]);
  const A = calcas(), mCal = A.mat(.62), Bc = O.buf(mCal, false, 2);

  /* ── herramientas ── */
  /* muro con vanos. H: [s0, s1, z0, z1, calca, fondo]; lo de fuera, a la derecha de a → b */
  const cara = (mat, a, b, z0, z1, H, t, dz) => { H = H || []; t = t || 1.92; const L = lado(a, b), B = O.buf(mat), cu = (v, i, j, m, M) => [...new Set([m, M, ...v.flatMap(h => [h[i], h[j]])].map(q => clamp(q, m, M)))].sort((x, y) => x - y), S = cu(H, 0, 1, 0, L.L), Z = cu(H, 2, 3, z0, z1), q = (s, z, e) => p3(L.pt(s, e || 0), z);
    const rec = (B1, s0, s1, za, zb, e, U) => B1.quad(q(s0, za, e), q(s1, za, e), q(s1, zb, e), q(s0, zb, e), U || [s0 / t, za / t, s1 / t, za / t, s1 / t, zb / t, s0 / t, zb / t]);
    for (let j = 0; j < Z.length - 1; j++) { let ini = null; for (let i = 0; i < S.length; i++) { const sm2 = i < S.length - 1 ? (S[i] + S[i + 1]) / 2 : -1, zm = (Z[j] + Z[j + 1]) / 2, lleno = sm2 >= 0 && !H.some(h => sm2 > h[0] && sm2 < h[1] && zm > h[2] && zm < h[3]); if (lleno && ini === null) ini = S[i]; if (!lleno && ini !== null) { rec(B, ini, S[i], Z[j], Z[j + 1], 0); ini = null; } } }
    for (const h of H) { const d = -(h[5] === undefined ? .16 : h[5]), r = (s0, za, e0, s1, zb, e1, Q) => B.quad(...Q, [0, za / t, -d / t, za / t, -d / t, zb / t, 0, zb / t]);
      if (d) { r(0, h[2], 0, 0, h[3], 0, [q(h[0], h[2], 0), q(h[0], h[2], d), q(h[0], h[3], d), q(h[0], h[3], 0)]); r(0, h[2], 0, 0, h[3], 0, [q(h[1], h[2], d), q(h[1], h[2], 0), q(h[1], h[3], 0), q(h[1], h[3], d)]); B.quad(q(h[0], h[2], 0), q(h[1], h[2], 0), q(h[1], h[2], d), q(h[0], h[2], d)); B.quad(q(h[0], h[3], d), q(h[1], h[3], d), q(h[1], h[3], 0), q(h[0], h[3], 0)); }
      if (h[4]) rec(Bc, h[0], h[1], h[2], h[3], d + .01, A.uv(h[4])); } return L; };
  const calca = (k, L, s, z, e, w, h, B) => { const m = A.m[k]; w = w || m[0]; h = h || m[1]; (B || Bc).quad(p3(L.pt(s - w / 2, e), z), p3(L.pt(s + w / 2, e), z), p3(L.pt(s + w / 2, e), z + h), p3(L.pt(s - w / 2, e), z + h), A.uv(k)); };
  const plano = (mat, Q, z, t) => { const B = O.buf(mat), f = typeof z === 'function' ? z : () => z; for (const tr of THREE.ShapeUtils.triangulateShape(Q.map(q => new THREE.Vector2(q[0], q[1])), [])) { let q = tr.map(i => Q[i]); if ((q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) < 0) q = [q[0], q[2], q[1]]; B.tri(...q.map(k => p3(k, f(k[0], k[1]))), q.flatMap(k => [k[0] / t, k[1] / t])); } };
  const pl = (mat, u0, v0, u1, v1, z, t) => O.buf(mat).quad(p3(P(u0, v0), z), p3(P(u1, v0), z), p3(P(u1, v1), z), p3(P(u0, v1), z), [u0 / t, v0 / t, u1 / t, v0 / t, u1 / t, v1 / t, u0 / t, v1 / t]);
  /* bloque entre (u0, v0) y (u1, v1) */
  const blo = (mat, u0, v0, u1, v1, z0, z1, som, Q) => box((Q || O).parts, P((u0 + u1) / 2, (v0 + v1) / 2), z0, Math.abs(u1 - u0), Math.abs(v1 - v0), z1 - z0, EU, mat, som);
  const tubo = (a, za, b, zb, g, mat, Q) => beam((Q || O).parts, p3(a, za), p3(b, zb), g || .05, g || .05, mat || mAce, false);
  /* marco de aluminio sobre una cara */
  const marco = (L, s0, s1, z0, z1, e, ns, zs) => { for (const s of ns) tubo(L.pt(s, e), z0, L.pt(s, e), z1, .08, mAlu); for (const z of zs) tubo(L.pt(s0, e), z, L.pt(s1, e), z, .08, mAlu); };

  /* ═════════ SEDE A ═════════ */
  /* ── 1. la plazoleta ── */
  pl(mBal, -4.6, 20.5, UM, VN, ZP + .02, 3.2);
  for (const v of [32.4, 35.4]) pl(mTac, -4.6, v, UM, v + .28, ZP + .03, 1);
  { const L = PL([[-10.9, -.9], [.1, -.75], [.1, 1.6], [.4, 1.95], [.4, 20.6], [-4.5, 20.6], [-4.5, 88], [-10.9, 88]]), Lo = PL([[-18.5, -1.1], [-15.9, -1], [-15.9, 88], [-18.7, 88]]); O.losa(L, null, .12, mAdo, 1.6, null, 1); O.losa(Lo, null, .1, mAdo, 1.6, null, 2.5);
    for (const u of [-10.95, -15.85]) for (let v = -.8; v < 87; v += 5) { const a = P(u, v), b = P(u, Math.min(87, v + 5)); O.buf(mGri).wall(a, b, suelo(...a) + .16, suelo(...b) + .16, suelo(...a) - .3, suelo(...b) - .3, .2, 2); }
    O.losa(PL([[-15.8, -1], [-11, -1], [-11, 88], [-15.8, 88]]), null, .06, SL.asf, 4, null, 2.5);
    /* carrera 9.ª: el retiro entre el andén y las fachadas, en concreto */
    O.losa(PL([[.1, -.75], [UL, -.75], [UL, 1.95], [.1, 1.95]]), null, .1, SL.con, 3, null, 2.5); O.losa(PL([[UL, -.75], [UN, -.45], [UN, .35], [UL, .05]]), null, .1, SL.con, 3, null, 2.5);
    for (let v = 5; v < 20; v += 2.6) { const p = P(-10.4, v); cyl(O.parts, p, suelo(...p), .09, .09, .75, mOsc, 8); } }
  /* la jardinera larga de ladrillo, entre el andén y la plazoleta */
  { const J = [[-4.6, 20.6], [-4.6, 31.2], [-2.2, 31.2], [-2.2, 20.6]], z = ZP + .55, B = O.buf(mLad), M = Od.buf(mMat, false); for (let k = 0; k < 4; k++) { const a = P(...J[k]), b = P(...J[(k + 1) % 4]); B.wall(a, b, z, z, suelo(...a) - .8, suelo(...b) - .8, .22, 1.92); } pl(SL.tie, -4.6, 20.6, -2.2, 31.2, z - .08, 3);
    for (const u of [-4.2, -3.4, -2.6]) for (let v = 20.7; v < 31; v += 2.1) { const a = P(u + R() * .3, v), b = P(u + R() * .3, Math.min(31.1, v + 2.1)), h = 1.05 + R() * .5; M.quad(p3(a, z - .1), p3(b, z - .1), p3(b, z + h), p3(a, z + h), [v / 4, 0, v / 4 + .5, 0, v / 4 + .5, 1, v / 4, 1]); } for (let v = 21.2; v < 31; v += 1.6) { const a = P(-4.5, v), b = P(-2.3, v + .5), h = 1 + R() * .5; M.quad(p3(a, z - .1), p3(b, z - .1), p3(b, z + h), p3(a, z + h), [v, 0, v + .55, 0, v + .55, 1, v, 1]); }
    /* baranda de acero sobre la plazoleta */
    for (let v = 21; v < 31.3; v += 2) tubo(P(-1.9, v), ZP, P(-1.9, v), ZP + 1, .05, mAce, Od); for (const h of [.35, .68, 1]) tubo(P(-1.9, 21), ZP + h, P(-1.9, 31), ZP + h, .045, mAce, Od); }
  /* tapia de ladrillo de la medianera norte y baranda de la rampa */
  { const a = P(-4.6, VN + .12), b = P(UB, VN + .12); O.buf(mLad).wall(a, b, ZP + 2.5, ZP + 4.3, ZP - .6, ZP - .6, .26, 1.92); beam(O.parts, p3(a, ZP + 2.56), p3(b, ZP + 4.36), .34, .1, mGri); for (const h of [.4, .7, 1]) tubo(P(-4.4, VN - 1.3), ZP + h, P(1.4, VN - 1.3), ZP + h, .05, mAce, Od); for (let u = -4.4; u < 1.5; u += 1.45) tubo(P(u, VN - 1.3), ZP, P(u, VN - 1.3), ZP + 1, .05, mAce, Od); }
  /* la escultura, sobre su pedestal: dos láminas de bronce que se tuercen */
  { const c = P(1.5, 24.2); box(O.parts, c, ZP, 1.15, 1.15, 1.3, EU, mNeg); box(O.parts, c, ZP + 1.3, 1.25, 1.25, .08, EU, mGri); const B = O.buf(mBro), z0 = ZP + 1.38, n = 18, q = (t, s, f) => { const a = t * 3.6 + f, r = (.2 + .26 * Math.sin(Math.PI * Math.min(1, t * 1.08))) * s, k = .22 * Math.sin(t * 5 + f); return [c[0] + Math.cos(a) * r + k, c[1] + Math.sin(a) * r + k * .5, z0 + t * 2.1]; }; for (const f of [0, 1.05, 2.1]) for (let k = 0; k < n; k++) B.quad(q(k / n, -1, f), q(k / n, 1, f), q((k + 1) / n, 1, f), q((k + 1) / n, -1, f)); }
  /* puntos de reciclaje junto a la puerta */
  { for (let k = 0; k < 3; k++) box(O.parts, P(5.5, 35.75 + k * .42), ZP + .2, .4, .38, .75, EU, [std(0x2d6fb5), std(0x4a4f52), std(0x3f8f3a)][k], false); }

  /* ── 2. el cuerpo de la entrada: dos pisos de ladrillo ── */
  const LE = lado(P(UM, VN), P(UM, VF)), G0 = 7.2, G1 = 13.4, ZG = ZP + 6.35;
  cara(mLad, LE.a, LE.b, ZP - .6, Z1, [[.4, 6.6, ZP + 4.55, ZP + 6.3, 'w6'], [.9, 3.9, ZP + 1.05, ZP + 2.55, 'w3'], [4.7, 5.42, ZP + 1.4, ZP + 2.12, 'wq'], [6, 6.72, ZP + 1.4, ZP + 2.12, 'wq'], [G0, G1, ZP, ZG, null, .3], [13.75, 14.09, ZP + 4.4, ZP + 5.7, 'slot'], [17.9, 20.1, ZP + 1, ZP + 2.45, 'wa'], [17.9, 20.1, ZP + 4.25, ZP + 5.7, 'wb']]);
  /* la franja de piedra con sus tres nichos */
  { const a = LE.pt(14.4, .16), b = LE.pt(17.3, .16); cara(mPie, a, b, ZP - .4, Z1, [1.75, 3.55, 5.3].map(z => [1.12, 1.74, ZP + z, ZP + z + .62, null, .5]), 4.8); for (const z of [1.75, 3.55, 5.3]) { O.buf(mOsc).quad(p3(LE.pt(15.5, -.33), ZP + z), p3(LE.pt(16.16, -.33), ZP + z), p3(LE.pt(16.16, -.33), ZP + z + .64), p3(LE.pt(15.5, -.33), ZP + z + .64)); } for (const [p, q] of [[LE.pt(14.4, -.1), a], [b, LE.pt(17.3, -.1)]]) pano(O.buf(mPie), p, q, ZP - .4, Z1, Z1, 4.8); }
  /* letrero: letras blancas en volumen */
  { const z = ZP + 3.18, s = 3.65; for (const e of [.05, .08, .11]) calca('letrg', LE, s, z, e); calca('letra', LE, s, z, .14); calca('sub', LE, s, z - .36, .06); }
  /* ventanal de doble altura: carpintería, vidrio, el canto del entrepiso y las hojas de la puerta, abiertas */
  { const e = -.22, ns = [G0 + .04, 8.85, 10.5, 12.1, G1 - .04], zP = ZP + 2.55, zE = ZP + 3.2; marco(LE, G0, G1, ZP, ZG, e, ns, [zP, zE, zE + .62, zE + 1.75, ZG - .04]); for (const s of [8.85, 12.1]) tubo(LE.pt(s, e), ZP, LE.pt(s, e), zP, .1, mAlu);
    const B = Od.buf(mVid, false, 5), v = (s0, s1, z0, z1, e0, e1) => B.quad(p3(LE.pt(s0, e0), z0), p3(LE.pt(s1, e1 === undefined ? e0 : e1), z0), p3(LE.pt(s1, e1 === undefined ? e0 : e1), z1), p3(LE.pt(s0, e0), z1)); v(G0, 8.85, ZP + .05, zP, e); v(12.1, G1, ZP + .05, zP, e); v(G0, G1, zP, zE, e); v(G0, G1, zE + .62, ZG, e); O.buf(mBla).quad(p3(LE.pt(G0, e), zE), p3(LE.pt(G1, e), zE), p3(LE.pt(G1, e), zE + .62), p3(LE.pt(G0, e), zE + .62));
    /* hojas plegadas hacia dentro */
    for (const [s, d] of [[8.9, 1], [12.05, -1]]) { const a = LE.pt(s, e - .05), b = LE.pt(s + .12 * d, e - 1.5); tubo(a, ZP + .06, b, ZP + .06, .07, mAlu); tubo(a, zP - .06, b, zP - .06, .07, mAlu); tubo(b, ZP, b, zP, .07, mAlu); B.quad(p3(a, ZP), p3(b, ZP), p3(b, zP), p3(a, zP)); }
    /* fondo del segundo piso, que de noche se enciende */
    O.buf(mFon).quad(p3(LE.pt(G0, -2.6), zE + .5), p3(LE.pt(G1, -2.6), zE + .5), p3(LE.pt(G1, -2.6), ZG), p3(LE.pt(G0, -2.6), ZG)); pl(mPor, UM + .1, VN - G1, UM + 2.7, VN - G0, zE + .5, 1.2); LUCES.push([...P(3.6, VN - 10.4), ZP - .2, 6]); }

  /* ── 3. el vestíbulo, abierto al público ── */
  { const u0 = UM + .02, u1 = 17.5, v0 = 27.6, v1 = VN - .3, z1 = ZP + 3.15, E = lado(P(u1, v1), P(u1, v0)); pl(mPor, u0, v0, u1, v1, ZP + .03, 1.2); pl(mBla, u0, v0, u1, v1, z1, 2); pano(O.buf(mBla), P(u1, v1), P(u1, v0), ZP, z1, z1); pano(O.buf(mBla), P(u0, v1), P(u1, v1), ZP, z1, z1); pano(O.buf(mBla), P(u1, v0), P(u0, v0), ZP, z1, z1); for (const [p, q] of [[v0, VN - G1], [VN - G0, v1]]) pano(O.buf(mBla), P(UM + .32, p), P(UM + .32, q), ZP, z1, z1);
    for (let u = 8; u < 17; u += 2.8) for (const v of [29.6, 32, 34.4, 36.8, 39.2]) blo(mTub, u, v, u + 1.2, v + .3, z1 - .05, z1 + .02, false, Od);
    calca('muro', E, 6.4, ZP + .95, .04); for (const s of [2, 10.8]) calca('pant', E, s, ZP + 1.4, .05); for (const s of [.8, 12.9]) calca('pta', E, s, ZP + .02, .03);
    /* recepción, torniquetes, sillas y materas */
    blo(mLim, 15, 33.2, 15.5, 38.6, ZP, ZP + 1.05); blo(mBla, 14.85, 33, 15.75, 38.8, ZP + 1.05, ZP + 1.12); for (const v of [34.6, 37]) blo(mNeg, 15.3, v, 15.36, v + .55, ZP + 1.2, ZP + 1.55, false, Od);
    for (const v of [29.8, 31.6, 33.4]) { blo(mAce, 10.4, v, 11.7, v + .28, ZP, ZP + 1); blo(mNeg, 10.38, v - .01, 11.72, v + .29, ZP + 1, ZP + 1.04, false, Od); if (v < 33) for (const h of [.4, .7, .95]) tubo(P(11, v + .28), ZP + h, P(11, v + .95), ZP + h, .04, mAce, Od); }
    for (let k = 0; k < 5; k++) { const v = 40.9, u = 8.2 + k * .75; blo(mLim, u, v, u + .6, v + .55, ZP + .4, ZP + .46, false, Od); blo(mLim, u, v + .5, u + .6, v + .56, ZP + .46, ZP + .95, false, Od); } blo(mAce, 8.2, 41.1, 11.8, 41.25, ZP + .3, ZP + .4, false, Od);
    for (const [u, v] of [[7.6, 28.6], [16.6, 28.5], [16.7, 41]]) { cyl(O.parts, P(u, v), ZP, .24, .32, .55, mCar, 10); const M = Od.buf(mMat, false); for (let k = 0; k < 3; k++) { const a = k * 1.05, d = [Math.cos(a) * .6, Math.sin(a) * .6], c = P(u, v); M.quad(p3([c[0] - d[0], c[1] - d[1]], ZP + .5), p3([c[0] + d[0], c[1] + d[1]], ZP + .5), p3([c[0] + d[0], c[1] + d[1]], ZP + 1.8), p3([c[0] - d[0], c[1] - d[1]], ZP + 1.8), [k * .3, 0, k * .3 + .3, 0, k * .3 + .3, 1, k * .3, 1]); } } }

  /* ── 4. los cuatro pisos de balcones ── */
  { const LB = lado(P(UB, VN), P(UB, 28)), n = 4, W0 = 14.3; O.buf(mBla).quad(p3(P(UB, 28), Z1 - .32), p3(P(UM + .1, 28), Z1 - .32), p3(P(UM + .1, VN), Z1 - .32), p3(P(UB, VN), Z1 - .32));
    const LW = lado(P(UM + .35, VN), P(UM + .35, 28));
    for (let k = 0; k < n; k++) { const f = Z1 + k * HP, h = f + 1.02, zc = k < 3 ? f + HP - .3 : ZT - .2;
      pl(mGri, UB, 28, UM + .4, VN, f, 2); if (k) O.buf(mBla).quad(p3(P(UB, 28), f - .3), p3(P(UM + .4, 28), f - .3), p3(P(UM + .4, VN), f - .3), p3(P(UB, VN), f - .3));
      /* antepecho de piedra en dos bandas, con su junta, y la baranda */
      cara(mPie, LB.a, LB.b, f - .32, h, null, 4.8); O.buf(mBla).quad(p3(LB.pt(0, .012), f + .36), p3(LB.pt(W0, .012), f + .36), p3(LB.pt(W0, .012), f + .4), p3(LB.pt(0, .012), f + .4)); pano(O.buf(mPie), P(UB, 28), P(UM + .3, 28), f - .32, h, h, 4.8); pano(O.buf(mPie), P(UB + .18, 28), P(UB + .18, VN), f, h, h, 4.8); blo(mGri, UB - .02, 28, UB + .2, VN, h, h + .05, false);
      for (const z of [.2, .36]) tubo(P(UB + .1, 28), h + z, P(UB + .1, VN), h + z, .05, mAce, Od); for (let v = 28.4; v < VN; v += 1.75) tubo(P(UB + .1, v), h, P(UB + .1, v), h + .36, .045, mAce, Od);
      /* aulas: ventana y puerta por módulo */
      const H = []; for (let i = 0; i < 4; i++) { const s = .15 + i * 3.55; H.push([s, s + 2.4, f + .75, f + 2.75, (i * 7 + k * 5) % 3 ? 'aula' : 'aulb', .1]); H.push([s + 2.46, s + 3.4, f, f + 2.25, 'pta', .06]); } cara(mBla, LW.a, LW.b, f, k < 3 ? f + HP : ZT, H, 2);
      for (let v = 30; v < VN; v += 3.5) blo(O.M.luz, UB + .8, v, UB + 1.1, v + .3, zc - .06, zc, false, Od); }
    calca('pend', LB, 9.4, Z1 - .5, .06);
    /* marco del último piso: machones y arco rebajado, con su intradós */
    const f = Z1 + 3 * HP, B = O.buf(mPie), ar = s => f + 2 + .82 * Math.sin(Math.PI * clamp((s - .85) / (W0 - 1.7), 0, 1)), nA = 24; for (const s of [0, W0 - .85]) { cara(mPie, LB.pt(s, 0), LB.pt(s + .85, 0), f + 1, ZT, null, 4.8); const c = LB.pt(s + (s ? 0 : .85), 0), d = LB.pt(s + (s ? 0 : .85), -.9); pano(B, s ? d : c, s ? c : d, f + 1, ar(s ? W0 - .85 : .85), ar(.85), 4.8); }
    for (let k = 0; k < nA; k++) { const s0 = .85 + (W0 - 1.7) * k / nA, s1 = .85 + (W0 - 1.7) * (k + 1) / nA, a = ar(s0), b = ar(s1); B.quad(p3(LB.pt(s0, 0), a), p3(LB.pt(s1, 0), b), p3(LB.pt(s1, 0), ZT), p3(LB.pt(s0, 0), ZT), [s0 / 4.8, a / 4.8, s1 / 4.8, b / 4.8, s1 / 4.8, ZT / 4.8, s0 / 4.8, ZT / 4.8]); O.buf(mBla).quad(p3(LB.pt(s0, -1.95), a), p3(LB.pt(s1, -1.95), b), p3(LB.pt(s1, 0), b), p3(LB.pt(s0, 0), a)); }
    pano(B, P(UB, 28), P(UM + .4, 28), f, ZT, ZT, 4.8); pano(B, P(UM + .4, VN), P(UB, VN), Z1 - .32, ZT, ZT, 4.8); pl(mGri, UB, 28, 7.4, VN, ZT, 3); blo(mGri, UB - .05, 27.95, UB + .25, VN, ZT, ZT + .1, false); }

  /* ── 5. lo demás del cuerpo alto: retranqueo de ladrillo, costados, bóveda azul ── */
  { const LR = lado(P(UM, 28), P(UM, VF)), H = []; for (let k = 0; k < 4; k++) H.push([3.6, 5.8, Z1 + k * HP + .9, Z1 + k * HP + 2.35, k & 1 ? 'wa' : 'wb']); cara(mLad, LR.a, LR.b, Z1, ZT + .5, H); { const a = LR.pt(.1, .16), b = LR.pt(3, .16); cara(mPie, a, b, Z1, ZT + 1, null, 4.8); for (const [p, q] of [[LR.pt(.1, -.1), a], [b, LR.pt(3, -.1)]]) pano(O.buf(mPie), p, q, Z1, ZT + 1, ZT + 1, 4.8); }
    const vs = (L, n, k0) => { const H = []; for (let f = k0; f < 6; f++) for (let i = 0; i < n; i++) { const s = 1.2 + i * 3.7; if (s + 2.2 < L) H.push([s, s + 2.2, ZP + f * HP + .95, ZP + f * HP + 2.4, (i * 3 + f) % 3 ? 'wb' : 'wa', .08]); } return H; };
    cara(mBla, P(24, VN), P(UM + .4, VN), ZP - 1, ZT, vs(17.4, 4, 4), 2); cara(mBla, P(24, 28), P(24, VN), ZP - 2, ZT, vs(14.3, 3, 1), 2); cara(mBla, P(17.4, VF), P(17.4, 28), ZP - 2, ZT + .5, vs(7.6, 1, 2), 2); cara(mBla, P(17.4, 28), P(24, 28), ZP - 2, ZT, vs(6.6, 1, 1), 2); pano(O.buf(mBla), P(17.4, 28), P(UM, 28), ZT - .1, ZT + .5, ZT + .5); pano(O.buf(mBla), P(UC, VF), P(17.4, VF), ZP - 2, ZT + .5, ZT + .5);
    pl(mTec, UM, VF, 17.4, 28, ZT + .1, 6); blo(mBla, 9, 23, 13, 27, ZT, ZT + 2.6); for (const [u, v] of [[14.6, 23], [14.6, 25.4]]) { blo(mGri, u, v, u + 1.6, v + 1.6, ZT, ZT + 1.2); cyl(O.parts, P(u + .8, v + .8), ZT + 1.2, .5, .5, .08, mNeg, 12, false); }
    /* bóveda rebajada: directriz en v, a franjas azules a lo largo de u */
    const u0 = 7, u1 = 24.2, n = 20, V = k => lerp(27.9, VN + .1, k / n), z = k => ZT + .15 + 2.35 * Math.sin(Math.PI * k / n), B = O.buf(mAzu), Bt = O.buf(mAlu); for (let k = 0; k < n; k++) { B.quad(p3(P(u0, V(k)), z(k)), p3(P(u1, V(k)), z(k)), p3(P(u1, V(k + 1)), z(k + 1)), p3(P(u0, V(k + 1)), z(k + 1)), [0, k / n, 1, k / n, 1, (k + 1) / n, 0, (k + 1) / n]); for (const u of [u0 + .15, u1 - .15]) Bt.quad(p3(P(u, V(k)), ZT), p3(P(u, V(k + 1)), ZT), p3(P(u, V(k + 1)), z(k + 1)), p3(P(u, V(k)), z(k))); } }

  /* ── 6. la caja de piedra de la esquina, con la celosía verde ── */
  const CEL = [0x4f8a2e, 0x87a531, 0xa9b23a, 0x3f7a33].map(h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; });
  /* celosía: tiras verticales por parejas; en cada una, piezas que se cruzan por delante y por detrás */
  const celosia = (L, s0, s1, z0, z1) => { const B = O.buf(mCel), a = .43, h = .31, n = Math.floor((s1 - s0) / (2 * a + .16)), pas = (s1 - s0) / n, an = (pas - .16) / 2, m = Math.round((z1 - z0) / h), hh = (z1 - z0) / m, q = (s, z, e) => p3(L.pt(s, e), z);
    O.buf(mNeg).quad(q(s0, z0, -.32), q(s1, z0, -.32), q(s1, z1, -.32), q(s0, z1, -.32));
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const x = s0 + i * pas + .08 + j * an, c = CEL[[0, 1, 0, 2, 3, 1][(i * 2 + j + ((i * 5) % 3)) % 6]]; for (let k = 0; k < m; k++) { const z = z0 + k * hh, f = (k + j) & 1, e0 = f ? .06 : -.1, e1 = f ? -.1 : .06, t = .82 + R() * .3, col = c.map(v => v * t); B.quad(q(x, z + .02, e0), q(x + an, z + .02, e1), q(x + an, z + hh - .01, e1), q(x, z + hh - .01, e0), null, col); } }
    for (let i = 0; i <= n; i++) tubo(L.pt(s0 + i * pas, -.02), z0, L.pt(s0 + i * pas, -.02), z1, .035, mAce); for (const [e, z] of [[.1, .02], [.16, -.1], [.22, -.22]]) tubo(L.pt(s0 - .1, e), z0 + z, L.pt(s1 + .1, e), z0 + z, .07, mAlu); };
  const zA = 1418.9, zB = 1433.1; { const Lw = cara(mPiG, P(0, VF), P(0, 0), ZS, ZC, [[1.3, 18.6, zA, zB, null, .34]], 4.8), Ls = cara(mPiG, P(0, 0), P(UC, 0), ZS, ZC, [[1.8, 14.2, zA, zB, null, .34]], 4.8); celosia(Lw, 1.3, 18.6, zA, zB); celosia(Ls, 1.8, 14.2, zA, zB); calca('valla', Lw, 13.2, zA + 4.2, .24); calca('valla', Ls, 6.6, zA + 1.2, .24, 6.2, 10.2);
    /* cielo del voladizo, con sus balas, y ladrillo del costado de la plazoleta */
    O.buf(mBla).quad(p3(P(0, 0), ZS), p3(P(UL, 0), ZS), p3(P(UL, 2.1), ZS), p3(P(0, 2.1), ZS)); O.buf(mBla).quad(p3(P(0, 0), ZS), p3(P(.5, 0), ZS), p3(P(.5, VF), ZS), p3(P(0, VF), ZS)); for (let u = 2.4; u < 23; u += 3.6) blo(O.M.luz, u, .9, u + .25, 1.15, ZS - .05, ZS, false, Od); for (const u of [4, 12, 20]) LUCES.push([...P(u, 1), suelo(...P(u, .5)) - .2, 4.5]);
    cara(mPiG, P(1, VF), P(0, VF), ZS, ZC, null, 4.8); cara(mLad, P(UM, VF), P(1, VF), ZP - .8, ZC, null); pano(O.buf(mLad), P(1, VF), P(.35, VF), ZP - 2.5, ZS, ZS, 1.92); pano(O.buf(mBla), P(UC, VF), P(UM, VF), ZT, ZC, ZC);
    pl(mGri, 0, 0, UC, VF, ZC - .6, 3); for (const [a, b] of [[[0, 0], [UC, 0]], [[UC, 0], [UC, VF]], [[UC, VF], [0, VF]], [[0, VF], [0, 0]]]) { const p = P(...a), q = P(...b); O.buf(mPiG).wall(p, q, ZC + .02, ZC + .02, ZC - .7, ZC - .7, .3, 4.8); }
    /* reflectores de brazo en el remate */
    for (const [u, v, du, dv] of [[0, 5, -1, 0], [0, 15.5, -1, 0], [3, 0, 0, -1], [12, 0, 0, -1]]) { const a = P(u, v), b = P(u + du * 1.1, v + dv * 1.1); tubo(a, ZC, b, ZC + .7, .05, mOsc, Od); box(Od.parts, b, ZC + .62, .4, .3, .1, EU, O.M.luz, false); } }
  /* la carpa: membrana blanca de dos puntas, con el borde a ondas */
  { const nu = 24, nv = 30, B = O.buf(mCarp), z = (a, b) => { const bo = Math.min(1, 3.6 * Math.min(a, 1 - a, b, 1 - b)), pk = Math.exp(-(((a - .42) / .2) ** 2 + ((b - .7) / .17) ** 2)) * 2.7 + Math.exp(-(((a - .6) / .2) ** 2 + ((b - .27) / .16) ** 2)) * 2.3; return ZC + .55 + bo * .9 + pk * bo - (1 - bo) * .5 * Math.abs(Math.sin((a + b) * Math.PI * 5)); }, q = (i, j) => { const a = i / nu, b = j / nv, on = .32 * Math.abs(Math.sin(a * Math.PI * 4)) * (j === 0 ? 1 : j === nv ? -1 : 0), om = .32 * Math.abs(Math.sin(b * Math.PI * 5)) * (i === 0 ? 1 : i === nu ? -1 : 0); return p3(P(.35 + a * (UC - .7) + om, .35 + b * (VF - .7) + on), z(a, b)); }; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) B.quad(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1));
    for (const [a, b, h] of [[.42, .7, 4.1], [.6, .27, 3.7]]) cyl(O.parts, P(.35 + a * (UC - .7), .35 + b * (VF - .7)), ZC - .6, .12, .09, h + .6, mAlu, 10); for (const u of [.7, UC / 2, UC - .7]) for (const v of [.7, VF / 2, VF - .7]) if (u !== UC / 2 || v !== VF / 2) cyl(O.parts, P(u, v), ZC - .6, .06, .06, 1.3, mAlu, 8); }
  /* el zócalo de ladrillo, dos pisos: calle 24 y carrera 9.ª */
  { const L = lado(P(.35, VF), P(.35, 1.9)), zb = 1407.2; cara(mLad, L.a, L.b, zb, ZS, [[6.6, 9.8, 1414, 1415.5, 'w3'], [12.2, 15.4, 1413.8, 1416.1, 'wg'], [9.9, 10.9, 1410.95, 1412.2, 'wc'], [13.3, 16.7, 1410.3, 1412.4, 'wh']]);
    const Lc = lado(P(.35, 1.9), P(UL, 1.9)), zu = s => suelo(...Lc.pt(s, .4)) + .05, H = [[1.6, 4.8, 1413.4, 1415.7, 'wg'], [1.4, 4.8, 1409.9, 1412, 'wh'], [8.7, 10.25, 1413.5, 1415.5, 'wn'], [8.6, 10.4, zu(9.5), zu(9.5) + 2.3, 'podo'], [12.2, 13.75, 1413.5, 1415.5, 'wn'], [17.4, 18.95, 1413.4, 1415.4, 'wn'], [17.3, 19.1, zu(18.2), zu(18.2) + 2.3, 'podo']]; cara(mLad, Lc.a, Lc.b, 1406.6, ZS, H);
    cyl(O.parts, P(UC, 1.1), 1407.4, .24, .24, ZS - 1407.4, mBla, 14); }

  /* ── 7. carrera 9.ª: el cuerpo de lamas y el Centro de Simulación ── */
  { const L = cara(mPiG, P(UC, .02), P(UL, .02), ZS, ZL, [[1, 7.4, ZS + 1.4, ZL - .7, null, .3]], 4.8), q = (s, z) => p3(L.pt(s, -.12), z); O.buf(mLam).quad(q(1, ZS + 1.4), q(7.4, ZS + 1.4), q(7.4, ZL - .7), q(1, ZL - .7), [0, 0, 3, 0, 3, (ZL - ZS - 2.1) / 2, 0, (ZL - ZS - 2.1) / 2]); tubo(P(UC + .1, -.08), ZS, P(UC + .1, -.08), ZC - 1, .16, mBla);
    pano(O.buf(mBla), P(UL, 0), P(UL, VF), ZN - 1, ZL, ZL); pano(O.buf(mBla), P(UL, VF), P(UC, VF), ZP - 3, ZL, ZL); pano(O.buf(mBla), P(UC, 0), P(UC, VF), ZL - 1, ZC, ZC); pl(mTec, UC, 0, UL, VF, ZL - .4, 6); for (const u of [17, 19.6]) { blo(mGri, u, 14, u + 1.8, 15.6, ZL - .4, ZL + .9); }
    pano(O.buf(mPiG), P(UL, 2.2), P(UL, 0), 1406, ZN, ZN, 4.8);
    const Ln = lado(P(UL, 0), P(UN, .3)), zp = s => suelo(...Ln.pt(s, .3)), zD = 1411.35, zM = 1413.2, H = [], VA = [[4.2, 8.2], [9.4, 16], [17.2, 24.6], [25.8, 31.4]]; for (const [a, b] of VA) H.push([a, b, 1406, zD, null, 2.3]); cara(mPiG, Ln.a, Ln.b, 1406, zM, H, 4.8);
    /* fachada de lamas, con su cinta de piedra arriba */
    { const s0 = .4, s1 = Ln.L - .5, z1 = ZN - .7; O.buf(mLam).quad(p3(Ln.pt(s0, .06), zM), p3(Ln.pt(s1, .06), zM), p3(Ln.pt(s1, .06), z1), p3(Ln.pt(s0, .06), z1), [0, 0, 16, 0, 16, (z1 - zM) / 2, 0, (z1 - zM) / 2]); cara(mPiG, Ln.a, Ln.b, zM, ZN, [[s0, s1, zM, z1, null, 0]], 4.8); for (let s = s0; s <= s1 + .1; s += (s1 - s0) / 5) tubo(Ln.pt(s, .1), zM, Ln.pt(s, .1), z1, .05, mGri); }
    /* pórticos: piso, cielo y fondo con la vitrina y las puertas verdes */
    for (const [i, [a, b]] of VA.entries()) { const z = zp((a + b) / 2) + .06, F0 = Ln.pt(a, -2.28), F1 = Ln.pt(b, -2.28); pano(O.buf(mGri), F0, F1, 1406, zD, zD); O.losa([Ln.pt(a, .05), Ln.pt(b, .05), Ln.pt(b, -2.4), Ln.pt(a, -2.4)], null, .1, SL.con, 3, null, 1.5); O.buf(mBla).quad(p3(Ln.pt(a, 0), zD - .02), p3(Ln.pt(b, 0), zD - .02), p3(F1, zD - .02), p3(F0, zD - .02)); blo(O.M.luz, UL + (a + b) / 2 - .4, 1, UL + (a + b) / 2 + .4, 1.25, zD - .08, zD - .02, false, Od); LUCES.push([...Ln.pt((a + b) / 2, .3), z - .3, 3.6]);
      if (i === 1) calca('vsim', Ln, (a + b) / 2, z + .75, -2.24); if (i === 2) { calca('psim', Ln, a + 2, z, -2.24); calca('wb', Ln, a + 5.3, z + 1, -2.24); } if (i === 0) calca('wb', Ln, (a + b) / 2, z + 1, -2.24); if (i === 3) calca('psim', Ln, (a + b) / 2, z, -2.24); }
    pano(O.buf(mBla), P(UN, .3), P(UN, VF), 1406, ZN, ZN); pano(O.buf(mBla), P(UN, VF), P(UL, VF), 1406, ZN, ZN); pl(mTec, UL, .1, UN, VF, ZN - .5, 6);
    /* la nave de atrás, de cubierta gris */
    const Q = [[2493.6, 3449.2], [2514.6, 3446], [2532, 3444], [2534, 3464.5], [2505.5, 3468], [2496, 3469]]; for (let k = 0; k < 6; k++) pano(O.buf(mGri), Q[k], Q[(k + 1) % 6], 1406, 1417, 1417); plano(mTec, Q, 1417, 6); }

  /* ═════════ SEDE B: Oasis ═════════ */
  { O.losa([at(B0, BFO, -2.2), at(B0, BFO, .1), at(B1, BFO, .1), at(B1, BFO, -2.2)], null, .1, SL.con, 3, null, 1.5);
    const L = lado(B0, B1), z = suelo(...L.pt(5, .4)) + .06, zl = z + 3.05, ze = z + 6.35, w = L.L;
    cara(mBla, B0, B1, z - 1, zl, [[.8, 3.15, z, z + 2.45, null, 1.6], [3.55, 7, z, zl - .12, null, .5], [7.25, 9.55, z, z + 2.6, 'oasis', .12]], 3);
    /* entrada: hoja abierta y zaguán; el portal verde limón con tres puertas de vidrio */
    { const e = -1.58; pano(O.buf(mCar), L.pt(.8, e), L.pt(3.15, e), z, z + 2.45, z + 2.45); calca('pvid', L, 1.4, z, e + .03); calca('pvid', L, 2.5, z, e + .03); O.buf(mPor).quad(p3(L.pt(.8, 0), z), p3(L.pt(3.15, 0), z), p3(L.pt(3.15, e), z), p3(L.pt(.8, e), z)); const f = -.48; pano(O.buf(mLim), L.pt(3.55, f), L.pt(7, f), z, zl - .12, zl - .12); for (const s of [3.62, 6.93, 4.72, 5.83]) box(O.parts, L.pt(s, -.3), z, .16, .5, zl - .12 - z, L.d, mLim, false); for (const s of [4.17, 5.28, 6.38]) calca('pvid', L, s, z, f + .04, .96, 2.45); }
    /* segundo piso: listones de madera sobre fondo oscuro, y el paño gris con ventana y canto verde */
    const z2 = zl + .22; box(O.parts, L.pt(w / 2, .15), zl, w, .5, .24, L.d, mBla); cara(mBla, B0, B1, zl, ze, [[.45, 6.1, z2 + .1, ze - .2, null, .4], [6.45, w - .25, z2 + .1, ze - .2, null, .3]], 3); pano(O.buf(mNeg), L.pt(.45, -.38), L.pt(6.1, -.38), z2, ze - .2, ze - .2); pano(O.buf(mFon), L.pt(2.6, -.34), L.pt(4.4, -.34), z2 + .9, ze - .9, ze - .9); for (let s = .55; s < 6.08; s += .185) box(O.parts, L.pt(s, -.1), z2 + .1, .075, .14, ze - .3 - z2, L.d, mMad, false);
    pano(O.buf(mCar), L.pt(6.45, -.28), L.pt(w - .25, -.28), z2, ze - .2, ze - .2); calca('vosc', L, 7.9, z2 + 1.35, -.24, 2.4, 1.3); box(O.parts, L.pt(w - .34, -.1), z2 + .1, .16, .36, ze - .3 - z2, L.d, mLim, false); box(O.parts, L.pt((6.45 + w - .25) / 2, -.1), ze - .36, w - 6.7, .36, .15, L.d, mLim, false);
    /* remate a dos aguas y el resto de la casa */
    const pk = 4.6, zk = ze + 1.35, B = O.buf(mBla); B.quad(p3(B0, ze), p3(L.pt(pk, 0), ze), p3(L.pt(pk, 0), zk), p3(B0, ze + .45)); B.quad(p3(L.pt(pk, 0), ze), p3(B1, ze), p3(B1, ze + .45), p3(L.pt(pk, 0), zk)); const b0 = PB[3], b1 = PB[2], m0 = L.pt(pk, 0), m1 = at(m0, BFO, 26.4); pano(B, B1, b1, z - 4, ze + .45, ze + .45); pano(B, b1, b0, z - 5, ze + .45, ze + .45); pano(B, b0, B0, z - 4, ze + .45, ze + .45); B.tri(p3(b1, ze + .45), p3(b0, ze + .45), p3(m1, zk)); const T = O.buf(mTec); T.quad(p3(B0, ze + .4), p3(m0, zk - .05), p3(m1, zk - .05), p3(b0, ze + .4), [0, 0, 0, .8, 4.4, .8, 4.4, 0]); T.quad(p3(m0, zk - .05), p3(B1, ze + .4), p3(b1, ze + .4), p3(m1, zk - .05), [0, 0, 0, .9, 4.4, .9, 4.4, 0]); LUCES.push([...L.pt(5.2, 1.6), z - .25, 5]); }

  /* ═════════ SEDE C: Cráter Living Lab ═════════ */
  { const L = lado(C0, C1), w = L.L, z = suelo(...L.pt(11, .5)) + .06, h1 = z + 3.15, h2 = h1 + 3.4, h3 = h2 + 1.95, e = -.95, bj = 1392, pt = (s, d) => L.pt(s, d);
    /* abajo, retranqueado bajo el voladizo: ladrillo anaranjado, la gran puerta de vidrio y la del consultorio */
    const F0 = L.pt(.9, e), F1 = L.pt(w, e), Lf = cara(mLaN, F0, F1, bj, h1, [[6.1, 10.6, z, z + 2.95, 'ptoc', .12], [11, 12.15, z, z + 2.6, 'pcre', .12], [12.5, 13.9, z + 1.9, z + 2.8, 'vc2', .1], [16, 17.4, z + 1.9, z + 2.8, 'vc2', .1], [2, 3.4, z + 1.9, z + 2.8, 'vc2', .1]]);
    calca('crater', L, 8.3, h1 - .02, .1); box(O.parts, L.pt(8.3, .03), h1 - .04, 11.1, .12, 1.26, L.d, mGri);
    for (const s of [.25, w - .2]) box(O.parts, L.pt(s, -.22), bj, .42, .42, h1 - bj, L.d, mBla); O.buf(mBla).quad(p3(C0, h1 - .3), p3(C1, h1 - .3), p3(L.pt(w, e - .1), h1 - .3), p3(L.pt(0, e - .1), h1 - .3)); O.buf(SL.con).quad(p3(L.pt(0, .1), z - .02), p3(L.pt(w, .1), z - .02), p3(F1, z - .02), p3(F0, z - .02));
    /* arriba, ladrillo pardo con los ventanales blancos y, en el piso bajo la cubierta, persianas */
    const H = [[5, 8.5, h1 + 1.35, h2 - .1, 'juri'], [9.4, 12.9, h1 + 1.35, h2 - .1, 'juri'], [14.6, 18.1, h1 + 1.35, h2 - .1, 'juri'], [1.2, 2.6, h1 + 1.7, h1 + 2.6, 'vc2'], [2.2, 4.8, h2 + .95, h2 + 1.57, 'vc3'], [6.2, 8.8, h2 + .95, h2 + 1.57, 'vc3'], [10.2, 12.8, h2 + .95, h2 + 1.57, 'vc3'], [14.4, 17, h2 + .95, h2 + 1.57, 'vc3'], [18.4, 21, h2 + .95, h2 + 1.57, 'vc3']]; cara(mLaP, C0, C1, h1, h3, H);
    /* calle 24: casi ciego, con dos ventanucos */
    const Ls = lado(PC[3], C0), n = Ls.L; cara(mLaP, PC[3], C0, h1, h3, [[n - 12, n - 9.4, h2 + .95, h2 + 1.57, 'vc3'], [n - 20, n - 17.4, h2 + .95, h2 + 1.57, 'vc3']]); cara(mLaN, at(PC[3], L.d, .9), at(C0, L.d, .9), bj, h1, [[n - 7.4, n - 6.6, h1 - .95, h1 - .45, 'wq'], [n - 10.6, n - 9.8, h1 - .95, h1 - .45, 'wq']]); O.buf(mBla).quad(p3(PC[3], h1 - .3), p3(C0, h1 - .3), p3(at(C0, L.d, 1), h1 - .3), p3(at(PC[3], L.d, 1), h1 - .3)); for (const s of [n - .25, n - 14, n - 28, .3]) box(O.parts, Ls.pt(s, -.25), bj, .42, .42, h1 - bj, Ls.d, mBla);
    cara(mLaP, C1, PC[2], bj, h3, null); cara(mLaP, PC[2], PC[3], bj, h3, null);
    /* losas y cornisa blancas */
    for (const [zz, g, v] of [[h1 - .3, .34, .1], [h2 + .05, .22, .06], [h3, .42, .75]]) { box(O.parts, L.pt(w / 2, v / 2 - .1), zz, w + v * 2, v + .2, g, L.d, mBla); box(O.parts, Ls.pt(n / 2, v / 2 - .1), zz, n + v, v + .2, g, Ls.d, mBla); }
    /* cubierta gris con los diez lucernarios blancos de la foto aérea */
    plano(mTec, PC, h3 + .3, 6); for (let i = 0; i < 5; i++) { const c = at(L.pt(w * .58, 0), CFO, 8.6 + i * 6.6); box(O.parts, c, h3 + .3, 14, 6.2, .55, L.d, mBla); for (const k of [-2.6, 2.6]) box(O.parts, at(c, L.d, k), h3 + .85, 3.1, 2.7, .3, L.d, mOsc, false); } LUCES.push([...L.pt(9, 1.4), z - .25, 6]); }

  K.charcos(LUCES);
  const gg = O.fin(), gd = Od.fin(), root = new THREE.Group(); root.name = 'areandina'; gg.traverse(o => { if (o.isMesh) o.userData.lejos = 3000; }); gd.traverse(o => { if (o.isMesh) { o.userData.lejos = 500; } }); root.add(gg, gd);
  root.traverse(o => { if (o.isMesh) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); AREA.tri += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
  TRK.nightMats = (TRK.nightMats || []).concat([mCal]); G.scene.add(root); AREA.group = root; AREA.ready = true;
}
