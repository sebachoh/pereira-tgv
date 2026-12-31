/* Parque La Rebeca (Pereira) y lo que lo rodea: la avenida Circunvalar, la calle 3 y la carrera 13. La calzada de la Circunvalar es de
   circunvalar.js y la avenida Juan B. Gutiérrez que llega a ella, de juanb.js.
   · Prados, sendas, sardineles y cotas: IGAC 1:1.000. Iglesia y colegio: planta de OpenStreetMap y cotas del IGAC. Árboles: inventario
     del Jardín Botánico de la UTP publicado en OpenStreetMap (especie, altura y copa).
   · Street View: la fuente y su figura de piedra, los juegos, bancas y faroles, la plazoleta de las palmas y el local de Claro (abril de
     2024); el samán podado con luces, la carrera 13, el parqueadero con su reja de ramas y el edificio de franjas crema (enero de 2026);
     la iglesia (septiembre de 2017).
   Estimado: medidas de la figura y del tazón, sitio exacto de juegos, faroles y matas, alto de la cumbrera de la iglesia (por la foto),
   fondo de los edificios que no se ven desde la calle y los carros. */
import * as THREE from 'three';
import { lerp, clamp } from '../util.js';
import { W } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { Obra, Mascara, dentro, bbox, caja, areaP, dlinea, rnd, suelo, hash } from './bloques.js';
import { beam, box, cyl, drape } from './victoria.js';
import { Lienzo, PALO, auto } from './coomnes.js';
import { arbol, ARB } from './arboles.js';
import { tinte as C } from './plazasol.js';
import { CIRC, materiales } from './circunvalar.js';
import { REBECA as D } from './juanbdata.js';
import { CLIN } from './comfamiliar.js';

export const REBE = { ready: false, listo: false, group: null, tri: 0, arboles: 0, bancas: 0, faroles: 0, carros: 0, ocultos: 0, quitados: 0 };
const B = D.bordes, p3 = (p, z) => [p[0], p[1], z], mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)], dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), uni = (a, b) => { const l = dist(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
const zs = p => suelo(p[0], p[1]);
/* el parque: calle 3 al occidente, carrera 13 al norte y la avenida al suroriente */
const PICO = [4390.4, 2802.7], OESTE = [[4376.4, 2844.9], [4389, 2807], PICO], PARQUE = [...B.norte.slice(2).reverse(), [4434.5, 2847], [4435.4, 2843.6], ...B.franjaOut.slice(2, 10), PICO, [4389, 2807]];
const FU = [4399.8, 2833.7], JU = [4399.6, 2841.2];                            /* la fuente y el piso de los juegos */
const PLAZA = [[4374.2, 2853.3], [4397, 2852.3], [4399, 2855.4], [4399.3, 2866.5], [4391, 2867.4], [4388.6, 2861], [4374.5, 2874.5], [4366.5, 2882.4], [4361.4, 2877], [4360.2, 2872.6]];
const CLARO = [[4374.5, 2874.5], [4388.6, 2861], [4391.2, 2867], [4395, 2866.5], [4396, 2878], [4382, 2880]];
const CONV = [[4421.4, 2790.4], [4434.4, 2797.6], [4426.2, 2813.2], [4413.3, 2805.9]], COMF = [[4450.7, 2712.8], [4476.5, 2748.8], [4417.2, 2791.7], [4391.4, 2755.7]];
const FRENTE = [[4523.7, 2831.9], [4465.2, 2833.9], [4452.1, 2827.2], [4456.4, 2818.9], [4468.4, 2818.9], [4468.7, 2823.6], [4523.3, 2821]];
const PARQ = [[4378.2, 2751.5], [4388.6, 2756.2], [4414.4, 2792.4], [4412.8, 2805.3], [4408.6, 2799.6]];

export function prepRebeca() {
  if (!W.roads || !W.bHide || !W.cellPT) return;
  for (let b = 0; b < W.nb; b++) if (!W.bHide[b]) for (const P of [CLARO, CONV, COMF, FRENTE, D.iglesia]) if (dentro(W.bCx[b], W.bCy[b], P)) { W.bHide[b] = 1; REBE.ocultos++; }
  /* andenes de este módulo en las dos calles que bordean el parque; la calzada de la carrera 13 la dan los sardineles del IGAC */
  const n13 = (x, y) => x > 4376 && x < 4444 && y > 2842 && y < 2856, borde = (x, y) => n13(x, y) || (x > 4368 && x < 4396 && y > 2794 && y < 2850), pl = (x, y) => x > 4352 && x < 4412 && y > 2794 && y < 2880;
  const gancho = (Q, k, f) => { const pv = Q[k]; Q[k] = (x, y) => (pv && pv(x, y)) || f(x, y); };
  W.roads.forEach(r => { const Q = r.P; if (r.cls > 2 || Q.reb) return; let t = 0; for (let k = r.a; k <= r.b; k++) if (borde(Q[k * 2], Q[k * 2 + 1])) t = 1; if (!t) return; Q.reb = 1; gancho(Q, 'sinAnden', (x, y) => pl(x, y) || n13(x, y)); gancho(Q, 'sinPoste', borde); gancho(Q, 'sinFarola', borde); if (r.cls === 2) gancho(Q, 'sinCalzada', n13); });
  if (W.junc) for (const J of W.junc) if (borde(J.x, J.y) || Math.hypot(J.x - 4356, J.y - 2872) < 4) J.sinAnden = true;
  { const pv = W.sinSenal; W.sinSenal = (x, y) => (pv && pv(x, y)) || (x > 4366 && x < 4446 && y > 2798 && y < 2862); }
  const m = new Mascara(4340, 2705, 4580, 2890, 2); for (const P of [PARQUE, PLAZA, CLARO, CONV, COMF, FRENTE, PARQ, D.iglesia, ...D.colegio]) m.poli(P, 2.5); m.aplica(); REBE.listo = true;
}

/* ───────── calcas: fachadas por módulos, avisos y pisos de los juegos ───────── */
function calcas() {
  const A = new Lienzo(2048, 2048), R = rnd(717), AZ = '#1f49a8', OC = '#d9a03c', BL = '#e9e8e3', V0 = '#20272c', V1 = '#4d5c64', LZ = ['#ffd9a0', '#dfe9ff', '#ffe2b4'];
  const vid = (T, x, y, a, b, l) => { T.grad(x, y, a, b, V0, V1); if (l) T.luz(x, y, a, b, l); T.r(x, y + b - .05, a, .05, 'rgba(0,0,0,.35)'); };
  const ladr = (T, x, y, a, b, col) => { T.r(x, y, a, b, col || '#9c5038'); for (let q = y; q < y + b; q += .12) T.r(x, q, a, .02, 'rgba(60,25,18,.35)'); for (let k = 0; k < a * b * 9; k++) T.r(x + R() * (a - .25), y + R() * (b - .1), .24, .1, R() < .5 ? 'rgba(60,20,12,.18)' : 'rgba(225,150,120,.13)'); };
  const sucio = (T, a, b) => { for (let k = 0; k < a * 5; k++) { const h = b * R() * .6; T.r(R() * a, b - h, .05 + R() * .1, h, 'rgba(70,64,50,.035)'); } };
  const letra = (T, t, x, y, al, col, est) => { T.texto(t, x, y, al, col, est || '900', PALO); const e = T.e; e.fillStyle = '#fff'; e.textAlign = 'center'; e.textBaseline = 'alphabetic'; e.font = T.c.font; e.fillText(t, T.X(x), T.Y(y)); };
  /* casa blanca de pilastras azules y cornisa ocre, junto a la iglesia: el largo de la fachada entera (14,8 m) y su costado de ladrillo */
  A.add('conv', 14.8, 7.4, 46, T => { T.r(0, 0, 14.8, 7.4, BL); sucio(T, 14.8, 7.4); T.r(0, 0, 14.8, .8, '#c6c3ba'); T.r(0, 3.3, 14.8, .45, AZ); T.r(0, 6.75, 14.8, .65, OC); T.r(0, 6.7, 14.8, .05, 'rgba(0,0,0,.3)');
    for (const x of [0, 3.1, 6.2, 9.3, 14.35]) T.r(x, 0, .45, 6.75, AZ); for (const x of [1.05, 2.15, 4.2, 5.2, 7.3, 8.3]) { vid(T, x, 4.55, .65, 1.35, x === 4.2 ? LZ[0] : 0); T.r(x - .05, 4.48, .75, .07, '#c9c6bd'); } for (const x of [1.2, 4.4, 7.4]) vid(T, x, 1.6, 1.3, .9, x > 7 ? LZ[2] : 0);
    vid(T, 10.2, 3.95, 3.7, 2.5, LZ[0]); T.r(12, 3.95, .08, 2.5, '#d8d6ce'); T.r(9.9, 3.75, 4.3, 1, OC); T.r(11.4, 0, 1.3, 2.3, '#17191b'); T.r(11.25, 2.3, 1.6, .12, '#8c8a80'); vid(T, 13.2, 1.5, .8, .7, 0); });
  A.add('convl', 5, 7.4, 40, T => { ladr(T, 0, 0, 5, 7.4, '#a9684c'); T.r(0, 6.9, 5, .5, AZ); T.r(0, 0, .4, 7.4, AZ); });
  /* ala larga de ladrillo, antepechos azules y cornisa ocre */
  A.add('azl', 5.4, 7.6, 40, T => { ladr(T, 0, 0, 5.4, 7.6); T.r(0, 6.7, 5.4, .9, OC); T.r(0, 6.65, 5.4, .05, 'rgba(0,0,0,.35)'); vid(T, .3, 4.7, 4.8, 1.75, LZ[1]); for (const x of [1.5, 2.7, 3.9]) T.r(x, 4.7, .07, 1.75, '#c9cccb'); T.r(0, 3.7, 5.4, .95, AZ); T.r(0, 3.2, 5.4, .35, OC); vid(T, .5, 1.1, 1.9, 1.7, 0); vid(T, 2.9, 1.1, 1.9, 1.7, LZ[0]); T.r(0, 0, .3, 7.6, AZ); });
  /* edificio de tres pisos de franjas crema con ventanas en saliente (frente del parqueadero) */
  A.add('com', 7.2, 10.2, 38, T => { ladr(T, 0, 0, 7.2, 10.2); vid(T, 0, 8.1, 7.2, 1.35, 0); for (let x = 0; x < 7.2; x += 1.2) T.r(x, 8.1, .06, 1.35, '#33383c'); T.r(0, 9.45, 7.2, .75, '#5d7ea3'); T.r(0, 6.9, 7.2, 1.2, '#ded6c4'); T.r(0, 6.85, 7.2, .05, 'rgba(0,0,0,.3)'); T.r(0, 4.1, 7.2, 2.8, '#d9d1be');
    for (const x of [.6, 4]) { T.r(x - .12, 4.65, 2.84, 1.9, '#efe9da'); vid(T, x, 4.8, 2.6, 1.6, LZ[x > 2 ? 1 : 0]); for (const u of [.85, 1.7]) T.r(x + u, 4.8, .06, 1.6, '#24282b'); } T.r(0, 3.6, 7.2, .5, '#ded6c4'); vid(T, .8, .9, 2.2, 1.9, LZ[1]); vid(T, 4.2, .9, 2.2, 1.9, 0); T.r(3.3, 0, .5, 3.6, '#c9c1ae'); });
  /* costados sin ver desde la calle: pañete crema con ventana corrida */
  A.add('lis', 6, 7, 26, T => { T.r(0, 0, 6, 7, '#d4cdbd'); sucio(T, 6, 7); for (const y of [1.2, 4.5]) vid(T, .5, y, 5, 1.2, y > 4 ? LZ[1] : 0); T.r(0, 3.4, 6, .12, '#b7b0a0'); });
  /* colegio: ladrillo, pilastras grises y paños crema con la ventana arriba (carrera 13) y el cuerpo blanco de marcos azules junto a la iglesia */
  A.add('brk', 6.6, 8, 42, T => { ladr(T, 0, 0, 6.6, 8, '#93432f'); T.r(0, 7.45, 6.6, .55, '#8d969f'); for (const x of [1.5, 4.1]) { T.r(x - .3, 0, .3, 7.45, '#8a929b'); T.r(x + 1.9, 0, .3, 7.45, '#8a929b'); T.r(x, 1, 1.9, 2.8, '#d8cfbb'); T.r(x, 4.3, 1.9, 1.5, '#d8cfbb'); vid(T, x, 5.8, 1.9, 1.45, x > 2 ? LZ[1] : 0); T.r(x + .93, 5.8, .05, 1.45, '#111'); T.r(x, 6.5, 1.9, .05, '#111'); } T.r(0, 0, 6.6, .5, '#6f6a62'); });
  A.add('blu', 4.9, 6.8, 40, T => { T.r(0, 0, 4.9, 6.8, BL); sucio(T, 4.9, 6.8); T.r(.35, .1, 4.2, 2.6, AZ); for (let x = .35; x < 4.5; x += .3) T.r(x, .1, .03, 2.6, 'rgba(0,0,30,.35)'); T.r(.7, 4, 3.5, 1.9, AZ); vid(T, .85, 4.55, 3.2, 1.2, LZ[1]); for (const x of [1.9, 2.95]) T.r(x, 4.55, .06, 1.2, '#e6e6e2'); T.r(0, 6.55, 4.9, .25, '#b9b7b0'); });
  /* iglesia: frontón de vidrio gris en retícula y basamento de ladrillo con sus puertas */
  A.add('gab', 24, 8.4, 34, T => { T.r(0, 0, 24, 8.4, '#3d454a'); for (let i = 0; i < 24; i++) for (let j = 0; j < 9; j++) { const q = R(); T.r(i + .04, j * .94 + .04, .92, .86, q < .3 ? '#59636a' : q < .6 ? '#4a545b' : q < .85 ? '#667078' : '#38424a'); } T.luz(0, 0, 24, 8.4, '#2c2517'); });
  A.add('igb', 25.8, 3.4, 40, T => { ladr(T, 0, 0, 25.8, 3.4, '#96492f'); for (const [x, a] of [[2, 3.4], [11.2, 3.4], [21.4, 2.6]]) { T.r(x, 0, a, 2.9, '#2a211c'); for (let q = x; q < x + a; q += .28) T.r(q, 0, .04, 2.9, '#4b3a2e'); T.luz(x, 0, a, 2.9, '#4a3820'); } for (let x = 0; x < 25.8; x += .16) T.r(x, 0, .025, 1.15, '#141516'); T.r(0, 1.12, 25.8, .05, '#141516'); });
  A.add('igl', 6, 4.6, 30, T => { ladr(T, 0, 0, 6, 4.6, '#96492f'); T.r(0, 3.9, 6, .7, '#cbbfa6'); vid(T, .6, 2.6, 4.8, 1, LZ[0]); for (let x = 1.5; x < 5; x += .9) T.r(x, 2.6, .06, 1, '#cbbfa6'); });
  /* Claro */
  A.add('claro', 19.5, 7.8, 50, T => { T.r(0, 0, 19.5, 7.8, '#e9e9e7'); vid(T, .1, 1.35, 19.3, 2.35, '#8d9294'); vid(T, .1, 4.45, 19.3, 1.75, '#50575b'); for (let x = 0; x < 19.6; x += 2.44) { T.r(x, 1.35, .07, 4.9, '#b9bdbf'); } T.r(0, 3.7, 19.5, .75, '#dd3024'); for (let x = 2.44; x < 19; x += 2.44) T.r(x, 3.7, .05, .75, '#f3b9b3'); T.r(0, 6.2, 19.5, 1.35, '#dd3024'); T.luz(0, 6.2, 19.5, 1.35, '#7a1812'); T.r(0, 7.55, 19.5, .25, '#c9ccce'); letra(T, 'Claro', 4.2, 6.58, .95, '#fff'); letra(T, 'Claro', 15.4, 6.58, .95, '#fff'); for (const x of [4.2, 15.4]) for (const [a, b, c, d] of [[1.32, .72, 1.62, .98], [1.42, .5, 1.78, .5], [1.2, .85, 1.2, 1.1]]) T.linea(x + a, 6.58 + b, x + c, 6.58 + d, '#fff', .09); });
  A.add('claro2', 6.4, 7.8, 40, T => { T.r(0, 0, 6.4, 7.8, '#e4e4e1'); vid(T, .2, 1.35, 6, 2.35, '#8d9294'); T.r(0, 3.7, 6.4, .75, '#dd3024'); T.r(0, 6.2, 6.4, 1.35, '#dd3024'); });
  A.add('fossati', 4.6, .85, 90, T => { T.rr(0, 0, 4.6, .85, '#141516'); letra(T, 'FOSSATI', 2.3, .2, .6, '#d9ede6', '700'); });
  /* pisos y piezas de los juegos */
  A.add('caucho', 12, 5.6, 58, T => { const c = T.c, o = (x, y, a, b, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(T.X(x), T.Y(y), a * T.sx, b * T.sy, 0, 0, 6.2832); c.fill(); }; c.save(); c.beginPath(); c.roundRect(T.X(.05), T.Y(5.55), 11.9 * T.sx, 5.5 * T.sy, 2.3 * T.sx); c.clip(); T.r(0, 0, 12, 5.6, '#d8c48c'); o(9.6, 2.9, 2.6, 2.2, '#2f55a0'); o(5.4, 2.6, 2.9, 2.3, '#c96b47'); o(5.2, 2.7, 1.45, 1.05, '#2c4f97'); o(1.7, 2.7, 2.2, 1.9, '#6b7a63'); for (let k = 0; k < 2600; k++) T.r(R() * 12, R() * 5.6, .05, .05, R() < .5 ? 'rgba(20,20,20,.08)' : 'rgba(255,255,255,.08)'); c.restore(); });
  A.add('panel', 1.5, 1.05, 90, T => { T.rr(0, 0, 1.5, 1.05, '#c4262b'); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { T.c.fillStyle = (i + j) % 3 ? '#f1efe8' : '#e5b93a'; T.c.beginPath(); T.c.arc(T.X(.25 + i * .25), T.Y(.27 + j * .25), .075 * T.sx, 0, 6.3); T.c.fill(); } });
  A.add('barco', 2.5, 1.7, 90, T => { const c = T.c, f = (P, col) => { c.fillStyle = col; c.beginPath(); P.forEach((q, i) => (i ? c.lineTo(T.X(q[0]), T.Y(q[1])) : c.moveTo(T.X(q[0]), T.Y(q[1])))); c.closePath(); c.fill(); }; f([[.1, 0], [2.4, 0], [2.3, .3], [1.9, .22], [1.5, .32], [1.1, .22], [.7, .32], [.3, .24]], '#2d5ba6'); f([[.45, .3], [2.05, .3], [2.4, .95], [2.05, .82], [.5, .82], [.12, .95]], '#dd6a2a'); f([[.75, .82], [1.75, .82], [1.75, 1.35], [.75, 1.35]], '#dd6a2a'); for (const x of [.95, 1.35]) { c.fillStyle = '#5a2a14'; c.beginPath(); c.arc(T.X(x + .1), T.Y(1.08), .13 * T.sx, 0, 6.3); c.fill(); } f([[.9, 1.35], [1.1, 1.35], [1.1, 1.68], [.9, 1.68]], '#c4262b'); f([[1.35, 1.35], [1.55, 1.35], [1.55, 1.6], [1.35, 1.6]], '#2d5ba6'); });
  /* reja del parqueadero: ramas negras */
  A.add('ramas', 4, 1.7, 110, T => { const g = (x, y, a, l, w) => { if (l < .16 || y > 1.72) return; const x1 = x + Math.cos(a) * l, y1 = y + Math.sin(a) * l; T.linea(x, y, x1, y1, '#17181a', w); g(x1, y1, a + .32 + R() * .3, l * .74, w * .8); if (R() < .75) g(x1, y1, a - .35 - R() * .3, l * .68, w * .75); }; for (let x = .12; x < 4; x += .27) g(x, 0, 1.57 + (R() - .5) * .5, .52 + R() * .2, .055); T.rr(0, .02, 4, .05, '#17181a'); T.rr(0, 1.62, 4, .05, '#17181a'); });
  A.add('reja', 3, 1.25, 80, T => { for (let x = 0; x < 3; x += .14) T.rr(x, 0, .03, 1.25, '#17181a'); for (const y of [.1, 1.12]) T.rr(0, y, 3, .05, '#17181a'); });
  return A;
}

/* ───────── volúmenes torneados y suaves para la fuente y la figura ───────── */
/* tubo por secciones [x, y, z, ancho, fondo]: ejes de la sección fijos (f hacia delante, l al costado) */
function tubo(Bf, L, S, n, col) { let pv = null; S.forEach((s, i) => { const f = []; for (let k = 0; k <= n; k++) { const a = k / n * 6.2832; f.push(Bf.v(L(s[0] + Math.cos(a) * s[3], s[1] + Math.sin(a) * s[4], s[2]), k / n, i / 4, col)); } if (pv) for (let k = 0; k < n; k++) Bf.i.push(pv[k], pv[k + 1], f[k + 1], pv[k], f[k + 1], f[k]); pv = f; }); }
/* miembro redondo entre dos puntos, con casquetes */
function miembro(Bf, L, a, b, r0, r1, col) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), t = d.map(q => q / l), u0 = Math.abs(t[2]) < .9 ? [-t[1], t[0], 0] : [1, 0, 0], m = Math.hypot(...u0), u = u0.map(q => q / m), v = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], N = 10; let pv = null;
  const A = []; for (const q of [-1, -.8, -.4, 0]) A.push([q * r0, r0 * Math.sqrt(Math.max(0, 1 - q * q))]); A.push([l / 2, (r0 + r1) / 2 * 1.04]); for (const q of [0, .4, .8, 1]) A.push([l + q * r1, r1 * Math.sqrt(Math.max(0, 1 - q * q))]);
  for (const [h, r] of A) { const f = []; for (let k = 0; k <= N; k++) { const g = k / N * 6.2832, c = Math.cos(g) * r, s = Math.sin(g) * r; f.push(Bf.v(L(...[0, 1, 2].map(i => a[i] + t[i] * h + u[i] * c + v[i] * s)), k / N, h, col)); } if (pv) for (let k = 0; k < N; k++) Bf.i.push(pv[k], pv[k + 1], f[k + 1], pv[k], f[k + 1], f[k]); pv = f; } }
function bola(Bf, L, c, r, rz, col) { tubo(Bf, L, [-1, -.85, -.5, 0, .5, .85, 1].map(q => { const s = Math.sqrt(Math.max(0, 1 - q * q)) * r; return [c[0], c[1], c[2] + q * rz, s, s]; }), 12, col); }

export function buildRebeca() {
  if (!REBE.listo || REBE.ready) return;
  const O = new Obra('rebeca'), M = materiales(), A = calcas(), mA = A.mat(.9), Q = O.buf(mA), Qs = O.buf(mA.clone(), false, 4), R = rnd(4343), DS = THREE.DoubleSide; TRK.nightMats = (TRK.nightMats || []).concat([mA]);
  const std = (col, o) => new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: .85, metalness: 0 }, o || {}));
  const mPie = std(0xffffff, { vertexColors: true, roughness: .8, side: DS }), mNeg = std(0x1c1d1f, { roughness: .6, metalness: .2 }), mMad = std(0x5b4a3b), mOcr = std(0xd29a38), mAzu = std(0x2350ab), mCre = std(0xd9cfba), mCon = std(0x9b978d), mTie = std(0x6f5a43), mVer = std(0xffffff, { vertexColors: true, side: DS });
  const Ba = O.bs(M.asf), Bn = O.bs(M.and), Bc = O.bs(M.con), Bv = O.bs(M.pas), Bp = O.buf(M.pint, false, 3), Bp2 = O.buf(mPie), CREMA = C('#e6dcbf'), GRIS = C('#a9a69c'), LOSA = C('#d3cfc4'), PIED = C('#cdb98f'), PGR = C('#a09c8e');
  const uvT = t => (x, y) => [x / t, y / t], piso = (Bf, P, dz, t, malla) => drape(Bf, P, [], dz, uvT(t), malla || 5, suelo);
  const faja = (Bf, L, w, dz, t, col, cer) => { for (let k = 0; k < L.length - (cer ? 0 : 1); k++) { const a = L[k], b = L[(k + 1) % L.length], l = dist(a, b); if (l < .05) continue; const u = uni(a, b), n = [-u[1] * w / 2, u[0] * w / 2], z = [zs(a) + dz, zs(b) + dz]; Bf.quad([a[0] - n[0], a[1] - n[1], z[0]], [b[0] - n[0], b[1] - n[1], z[1]], [b[0] + n[0], b[1] + n[1], z[1]], [a[0] + n[0], a[1] + n[1], z[0]], [0, 0, l / t, 0, l / t, w / t, 0, w / t], col); } };
  const borde = (L, h, th, col, cer, salta) => { for (let k = 0; k < L.length - (cer ? 0 : 1); k++) { const a = L[k], b = L[(k + 1) % L.length]; if (dist(a, b) < .05 || (salta && salta(mix(a, b, .5)))) continue; const za = zs(a), zb = zs(b); Bc.wall(a, b, za + h, zb + h, za - .25, zb - .25, th, 3, col); } };
  const curva = (P, n) => { const o = []; for (let k = 0; k < P.length - 1; k++) { const p = [P[Math.max(0, k - 1)], P[k], P[k + 1], P[Math.min(P.length - 1, k + 2)]]; for (let i = 0; i < n; i++) { const t = i / n; o.push([0, 1].map(j => .5 * (2 * p[1][j] + (p[2][j] - p[0][j]) * t + (2 * p[0][j] - 5 * p[1][j] + 4 * p[2][j] - p[3][j]) * t * t + (3 * p[1][j] - p[0][j] - 3 * p[2][j] + p[3][j]) * t * t * t))); } } o.push(P[P.length - 1]); return o; };

  /* 1. el parque: adoquín rojizo de base, prados con bordillo y la franja crema de las sendas */
  const Z0 = .33; piso(Bn, PARQUE, Z0, 2.4, 4);
  const avenida = (() => { const b = CIRC.ready && CIRC.st; if (!b) return B.franjaOut.slice(0, 10).reverse(); const a = CIRC.st(4391.2, 2803.4, 30), c = CIRC.st(4436, 2843.4, 30), L = []; if (!a || !c) return B.franjaOut.slice(0, 10).reverse(); for (let s = a[0]; s < c[0]; s += 2.5) L.push(CIRC.pt(s, 7.78)); return L; })();
  const inn = B.franjaIn.slice(1, 13), PO = [[4377.7, 2846.4], ...B.senda.slice(3, 22), [4388.7, 2808.4], [4377, 2844.6]], PF = [...inn, ...avenida.slice(3).reverse().filter(p => p[0] < 4428)];
  piso(Bv, PO, Z0 + .05, 4, 4); piso(Bv, B.pradoN.slice(0, -1), Z0 + .05, 4, 4); piso(Bv, PF, Z0 + .05, 4, 4);
  const enJuego = p => Math.abs(p[0] - JU[0]) < 6.4 && Math.abs(p[1] - JU[1]) < 3.1; borde(PO, Z0 + .1, .14, GRIS, true); borde(B.pradoN.slice(0, -1), Z0 + .1, .14, GRIS, true, enJuego); borde(PF, Z0 + .1, .16, GRIS, true); borde(OESTE, Z0 + .02, .18, GRIS); borde([[4434.5, 2847], ...B.norte.slice(2)], Z0 + .02, .18, GRIS);
  const SEN = [curva([[4390, 2807.5], [4390.5, 2812.5], [4392.8, 2818.8], [4395, 2823.5], [4396.4, 2828]], 5), curva([[4395.9, 2835.5], [4393.2, 2839.4], [4387.6, 2843.6], [4381, 2847.6]], 5), curva([[4404.3, 2835.8], [4410, 2838.2], [4417.5, 2840.4], [4427, 2842]], 5)];
  for (const L of SEN) faja(Bc, L, .42, Z0 + .035, 3, CREMA);
  /* piso de los juegos y losetas sueltas en el prado */
  { const [x, y] = JU, z = zs(JU) + Z0 + .1, u = A.uv('caucho'); Qs.quad([x + 6, y + 2.8, z], [x - 6, y + 2.8, z], [x - 6, y - 2.8, z], [x + 6, y - 2.8, z], [u[2], u[7], u[0], u[7], u[0], u[1], u[2], u[1]]); }
  for (let k = 0; k < 8; k++) { const p = [JU[0] - 5 + k * 1.35, JU[1] + 3.35 + Math.sin(k * 1.3) * .12], z = zs(p); box(O.parts, p, z + Z0 - .05, .75, .95, .13, [Math.cos(.05 * k - .15), Math.sin(.05 * k - .15)], mCon, false); }

  /* 2. la fuente: estanque bajo, pie, tazón y la figura de piedra */
  { const z = zs(FU) + Z0, L0 = (x, y, h) => [FU[0] + x, FU[1] + y, z + h], torno = (P, n, col, B2) => tubo(B2 || Bp2, L0, P.map(([r, h]) => [0, 0, h, r, r]), n, col);
    torno([[2.15, -.1], [2.15, .3], [2.08, .34], [1.92, .34], [1.86, .3], [1.86, .05]], 40, PGR); torno([[.62, .05], [.55, .2], [.5, .42], [.62, .56], [1.05, .68], [1.5, .84], [1.68, .98], [1.7, 1.06], [1.64, 1.09], [1.55, 1.07], [1.42, .98]], 40, PGR);
    const agua = O.S.agua; for (const [r, h] of [[1.88, .22], [1.56, 1.02]]) cyl(O.parts, FU, z + h - .02, r, r, .02, agua, 36, false);
    torno([[.5, .9], [.46, 1.2]], 20, PIED); /* bloque inclinado */ { const Bf = Bp2, n = 20, f = []; const c = Bf.v(L0(0, 0, 1.36), .5, .5, PIED); for (let k = 0; k <= n; k++) { const a = k / n * 6.2832; f.push([Bf.v(L0(Math.cos(a) * .46, Math.sin(a) * .46, 1.18), k / n, 0, PIED), Bf.v(L0(Math.cos(a) * .44, Math.sin(a) * .44, 1.36 - Math.cos(a) * .17), k / n, 1, PIED)]); } for (let k = 0; k < n; k++) { Bf.i.push(f[k][0], f[k + 1][0], f[k + 1][1], f[k][0], f[k + 1][1], f[k][1], c, f[k][1], f[k + 1][1]); } }
    /* la mujer, de rodillas y sentada sobre los talones, mira al oriente con las manos junto a la cara: x hacia delante */
    const F = (x, y, h) => L0(x * 1.08 - .02, y * 1.08, 1.27 + h * 1.08), G1 = PIED;
    tubo(Bp2, F, [[-.12, 0, .02, .3, .27], [-.13, 0, .14, .31, .29], [-.13, 0, .28, .27, .27], [-.11, 0, .42, .19, .215], [-.08, 0, .55, .155, .18], [-.05, 0, .68, .165, .195], [-.02, 0, .8, .17, .215], [0, 0, .9, .14, .22], [.02, 0, .97, .085, .13], [.05, 0, 1.03, .062, .065], [.07, 0, 1.12, .06, .06]], 16, G1);
    for (const s of [-1, 1]) { miembro(Bp2, F, [-.14, s * .13, .2], [.36, s * .11, .16], .145, .1, G1); miembro(Bp2, F, [.36, s * .11, .1], [-.3, s * .12, .02], .09, .06, G1); miembro(Bp2, F, [.0, s * .2, .87], [.24, s * .2, .72], .07, .058, G1); miembro(Bp2, F, [.24, s * .2, .72], [.2, s * .07, 1.05], .055, .042, G1); bola(Bp2, F, [.2, s * .06, 1.09], .055, .07, G1); bola(Bp2, F, [.13, s * .09, .76], .075, .08, G1); }
    bola(Bp2, F, [.09, 0, 1.19], .115, .145, G1); bola(Bp2, F, [.02, 0, 1.24], .13, .125, G1); bola(Bp2, F, [-.1, 0, 1.2], .085, .08, G1);
    /* jardineras en arco: bordillo, tierra, lenguas de suegra y arbustos de flor */
    for (const [g0, g1] of [[-2.35, .85], [2, 3.75]]) { const n = Math.round((g1 - g0) * 5), pa = (r, a) => [FU[0] + Math.cos(a) * r, FU[1] + Math.sin(a) * r], ar = r => Array.from({ length: n + 1 }, (_, k) => pa(r, lerp(g0, g1, k / n))), P = [...ar(3.55), ...ar(2.3).reverse()]; borde(P, Z0 + .16, .12, GRIS, true); piso(O.bs(mTie), P, Z0 + .1, 2, 3);
      for (let k = 0; k < (g1 - g0) * 95; k++) { const a = lerp(g0 + .05, g1 - .05, R()), r = R() < .75 ? 2.4 + R() * .4 : 3.1 + R() * .35, p = pa(r, a), h = .4 + R() * .45, w = .035 + R() * .02, t = R() * 3.1, ix = (R() - .5) * .3, iy = (R() - .5) * .3, zb = z + .1, V = O.buf(mVer), c = C(['#8d9a45', '#5e7a3a', '#a9ad58', '#4d6b35'][(R() * 4) | 0]), u = [Math.cos(t) * w, Math.sin(t) * w]; V.tri([p[0] - u[0], p[1] - u[1], zb], [p[0] + u[0], p[1] + u[1], zb], [p[0] + ix * h, p[1] + iy * h, zb + h], null, c); }
      for (let a = g0 + .25; a < g1 - .15; a += .42) { const p = pa(2.95, a); arbol(p[0], p[1], .95 + R() * .35, 'arbusto', { z: z + .12 }); }
      for (let k = 0; k < (g1 - g0) * 16; k++) { const p = pa(2.6 + R() * .7, lerp(g0, g1, R())); bola(O.buf(mVer), (x, y, h) => [p[0] + x, p[1] + y, z + .75 + hash(k * 3.3) * .3 + h], [0, 0, 0], .032, .03, C('#d8402f')); } } }

  /* 3. juegos: balancín de resortes, tableros rojos y barco */
  { const p = [JU[0] - .8, JU[1] - .1], z = zs(p) + Z0 + .1; cyl(O.parts, p, z + .74, .42, .42, .07, std(0xdd7a35), 16); cyl(O.parts, p, z + .81, .24, .1, .16, std(0xd9b79a, { roughness: .3 }), 12); for (const x of [-.24, .24]) { const c = [p[0] + x, p[1]]; for (let k = 0; k < 9; k++) cyl(O.parts, c, z + .05 + k * .075, .13, .13, .035, mNeg, 10, false); }
    for (let k = 0; k < 4; k++) { const a = k * 1.5708 + .35, u = [Math.cos(a), Math.sin(a)], e = [p[0] + u[0] * 1.15, p[1] + u[1] * 1.15]; beam(O.parts, [p[0] + u[0] * .35, p[1] + u[1] * .35, z + .77], p3(e, z + .72), .07, .07, mAzu); box(O.parts, e, z + .74, .42, .24, .05, u, mCon, false); const h = [p[0] + u[0] * .8, p[1] + u[1] * .8]; cyl(O.parts, h, z + .74, .035, .03, .42, mAzu, 6, false); } }
  for (const [x, y, a] of [[JU[0] + 5.2, JU[1] + .6, 1.2], [JU[0] + 3.6, JU[1] - 1.9, .1], [4388.4, 2838.8, .5]]) { const u = [Math.cos(a), Math.sin(a)], z = zs([x, y]) + Z0 + .1, e = s => [x + u[0] * s, y + u[1] * s]; for (const s of [-.82, .82]) { cyl(O.parts, e(s), z, .08, .08, 1.35, s < 0 ? mCon : std(0xc4262b), 8); } Q.quad(p3(e(-.75), z + .2), p3(e(.75), z + .2), p3(e(.75), z + 1.25), p3(e(-.75), z + 1.25), A.uv('panel')); }
  { const c = [4391.7, 2842], u = [.94, .34], n = [-u[1], u[0]], z = zs(c) + Z0 + .06, e = (s, o) => [c[0] + u[0] * s + n[0] * o, c[1] + u[1] * s + n[1] * o]; for (const o of [-.35, .35]) Q.quad(p3(e(-1.25, o), z), p3(e(1.25, o), z), p3(e(1.25, o), z + 1.7), p3(e(-1.25, o), z + 1.7), A.uv('barco')); box(O.parts, c, z + .3, 1.55, .66, .4, u, std(0xdd6a2a)); }

  /* 4. bancas de listón oscuro y faroles negros de disco */
  const banca = (p, d, dz) => { const z = zs(p) + (dz === undefined ? Z0 + .02 : dz), n = [-d[1], d[0]], e = (s, o) => [p[0] + d[0] * s + n[0] * o, p[1] + d[1] * s + n[1] * o]; for (const o of [-.19, -.06, .07, .2]) beam(O.parts, p3(e(-.9, o), z + .45), p3(e(.9, o), z + .45), .1, .04, mMad, false); for (const h of [.6, .73, .86]) beam(O.parts, p3(e(-.9, -.26 - (h - .6) * .25), z + h), p3(e(.9, -.26 - (h - .6) * .25), z + h), .04, .1, mMad, false); for (const s of [-.78, .78]) { beam(O.parts, p3(e(s, -.22), z + .42), p3(e(s, -.36), z + .92), .06, .05, mNeg, false); beam(O.parts, p3(e(s, -.24), z), p3(e(s, -.2), z + .43), .07, .07, mNeg, false); beam(O.parts, p3(e(s, .22), z), p3(e(s, .2), z + .43), .07, .07, mNeg, false); beam(O.parts, p3(e(s, -.28), z + .64), p3(e(s, .22), z + .62), .06, .04, mNeg, false); } REBE.bancas++; };
  const hacia = (p, q) => { const u = uni(p, q); return [u[1], -u[0]]; };                 /* el frente de la banca (+n) mira a q */
  for (const p of [...D.bancas, [4403.6, 2838.6], [4393.6, 2843.6], [4412.6, 2841.4], [4421.6, 2843.2], [4424.4, 2839.4], [4387.6, 2820.4], [4390, 2830.4]]) banca(p, hacia(p, FU));
  const farol = (p, dz) => { const z = zs(p) + (dz === undefined ? Z0 : dz), a = hash(p[0] + p[1]) * 6.28, u = [Math.cos(a), Math.sin(a)]; cyl(O.parts, p, z, .11, .1, 1, mNeg, 8, false); cyl(O.parts, p, z + 1, .06, .05, 3.2, mNeg, 8); for (const s of [-1, 1]) beam(O.parts, p3(p, z + 4.15), [p[0] + u[0] * s * .34, p[1] + u[1] * s * .34, z + 4.68], .04, .04, mNeg, false); cyl(O.parts, p, z + 4.68, .43, .4, .07, mNeg, 16); cyl(O.parts, p, z + 4.655, .33, .33, .025, O.M.luz, 14, false); REBE.faroles++; };
  for (const p of [[4384.4, 2838.6], [4392.4, 2826.4], [4389.4, 2814.6], [4405.6, 2830.6], [4413.6, 2835.2], [4423.4, 2841.2], [4406.6, 2842.6], [4396.4, 2844.8], [4431.4, 2845.2]]) farol(p);
  for (const p of D.canecas) { const z = zs(p) + Z0; cyl(O.parts, p, z, .24, .27, .85, M.verde, 10); cyl(O.parts, p, z + .85, .28, .2, .1, mNeg, 10, false); }

  /* 5. carrera 13: calzada entre sus dos sardineles, andén norte y pintura */
  { const S = B.norte.slice().reverse().filter(p => p[0] > 4377.5), N = [[4443.4, 2850.2], [4428.4, 2850.2], [4408.1, 2851.2], [4406.9, 2851.5], [4405.5, 2853], [4404.6, 2854.7], [4399.1, 2855.2], [4398.6, 2853.7], [4397.3, 2852.2], [4396.3, 2851.7], [4386.7, 2851.5], [4375, 2852]]; const P = [...S, [4443.8, 2846.5], ...N]; if (areaP(P)) piso(Ba, P, .13, 12, 3);
    const AN = [[4436, 2850.2], [4436, 2853.3], [4408.6, 2854], [4407.2, 2858], [4404.7, 2857.5], [4404.6, 2854.7], [4405.5, 2853], [4406.9, 2851.5], [4408.1, 2851.2], [4428.4, 2850.2]]; piso(Bn, AN, .3, 2.4, 4); borde(AN, .3, .16, GRIS, true); for (let k = 0; k < 5; k++) { const x = 4437 - k * 13, p = [x, x > 4403 ? 2849 : 2850.3], a = [p[0] + 1.5, p[1]]; faja(Bp, [a, p], .12, .15, 2, C('#ecece6')); }
    for (let x = 4379; x < 4382.6; x += .9) faja(Bp, [[x, 2848.8], [x, 2851.6]], .45, .15, 2, C('#ecece6')); }
  /* plazoleta de las palmas: adoquín, franja crema, jardineras alargadas y banca corrida */
  { piso(Bn, PLAZA, .22, 2.4, 4); borde([PLAZA[9], PLAZA[0], PLAZA[1], PLAZA[2]], .22, .18, GRIS); faja(Bc, [[4362.6, 2875], [4362.4, 2872.6], [4375.4, 2855], [4395.6, 2854]], .4, .26, 3, CREMA);
    for (const [c, w, h, d] of [[[4368.4, 2869.6], 6.6, 2, [-.68, .73]], [[4375, 2862.4], 6, 2, [-.62, .78]], [[4382.6, 2857.6], 4.6, 2.4, [-.72, .69]]]) { const n = [-d[1], d[0]], e = (s, o) => [c[0] + d[0] * s + n[0] * o, c[1] + d[1] * s + n[1] * o], P = [e(-w / 2, -h / 2), e(w / 2, -h / 2), e(w / 2, h / 2), e(-w / 2, h / 2)], alto = c[0] > 4380 ? .5 : .1; borde(P, .22 + alto, .16, C('#c9c3b2'), true); piso(alto > .3 ? Bv : O.bs(mTie), P, .2 + alto - .04, 3, 3); for (let k = 0; k < 9; k++) { const p = e((R() - .5) * (w - .6), (R() - .5) * (h - .5)); arbol(p[0], p[1], alto > .3 ? .9 : .5 + R() * .3, alto > .3 ? 'duranta' : 'mata', { z: zs(p) + .16 + alto }); } const b = e(0, -h / 2 - .75); banca(b, [-d[0], -d[1]], .24); if (w > 5) banca(e(-2.4, -h / 2 - .75), [-d[0], -d[1]], .24); }
    for (const p of [[4365.6, 2869], [4372.6, 2859.6], [4384.4, 2854.6], [4394.6, 2857.4]]) farol(p, .22); for (let k = 0; k < 7; k++) { const p = [4386 + k * 1.75, 2852.5]; cyl(O.parts, p, zs(p) + .2, .07, .07, .75, mNeg, 8, false); } }
  /* andén de la calle 3 al otro lado: losas claras, materas y carros aparcados */
  { const a = [4387.6, 2789], b = [4368.6, 2846], u = uni(a, b), n = [-u[1], u[0]], L = dist(a, b), e = (s, o) => [a[0] + u[0] * s + n[0] * o, a[1] + u[1] * s + n[1] * o]; const P = [e(8, .2), e(L - 1, .2), e(L - 1, 3.9), e(8, 3.9)]; piso(Bc, P, .24, 3, 4); borde([P[0], P[1]], .24, .2, GRIS); for (let s = 14; s < L - 6; s += 9) { const p = e(s, 3.1); box(O.parts, p, zs(p) + .2, 3, .8, .5, u, mCre); for (const q of [-.9, 0, .9]) arbol(p[0] + u[0] * q, p[1] + u[1] * q, .9, 'arbusto', { z: zs(p) + .62 }); }
    for (const s of [24, 30, 36.4, 47]) { const p = e(s, -1.05); auto(O, M, p, [-u[0], -u[1]], [7, 2, 0, 3][(s | 0) % 4], zs(p) + .1); REBE.carros++; }
    const f0 = [4369.9, 2821.4], f1 = [4367.9, 2826], z = zs(f0) + 3.1; Q.quad(p3([f0[0] + .25, f0[1] + .1], z), p3([f1[0] + .25, f1[1] + .1], z), p3([f1[0] + .25, f1[1] + .1], z + .85), p3([f0[0] + .25, f0[1] + .1], z + .85), A.uv('fossati')); }

  /* 6. fachadas por módulos */
  const cara = (a, b, z0, h, k, sal) => { const L = dist(a, b), w = A.m[k][0], n = Math.max(1, Math.round(L / w)), u = uni(a, b), o = sal || 0, N = [u[1] * o, -u[0] * o], U = A.uv(k); for (let i = 0; i < n; i++) { const p = mix(a, b, i / n), q = mix(a, b, (i + 1) / n), P = [p[0] + N[0], p[1] + N[1]], S = [q[0] + N[0], q[1] + N[1]]; Q.quad(p3(P, z0), p3(S, z0), p3(S, z0 + h), p3(P, z0 + h), U); } const za = Math.min(zs(a), zs(b)) - .6; if (za < z0) Bc.quad(p3(a, za), p3(b, za), p3(b, z0), p3(a, z0), [0, 0, L / 3, 0, L / 3, (z0 - za) / 3, 0, (z0 - za) / 3], GRIS); };
  const casa = (P, z0, h, ks, techo, tile) => { P.forEach((a, k) => cara(a, P[(k + 1) % P.length], z0, h, ks[k % ks.length])); const cj = caja(P); O.tapa(P, [], z0 + h - .35, O.T[techo || 'losa'], tile || 8, cj); return cj; };
  const remate = (a, b, z, m, w, h) => { const u = uni(a, b), o = (w || .4) / 2 - .08; beam(O.parts, [a[0] + u[1] * o, a[1] - u[0] * o, z], [b[0] + u[1] * o, b[1] - u[0] * o, z], w || .4, h || .3, m); };
  { const z = zs(CLARO[0]) + .1, k = ['claro', 'claro2', 'claro2', 'lis', 'lis', 'lis']; casa(CLARO, z, 7.8, k, 'met', 2.4); remate(CLARO[0], CLARO[1], z + 7.75, O.M.poste, .3, .2); }
  /* casa de pilastras azules */
  { const z = 1459.4; casa(CONV, z, 7.4, ['lis', 'lis', 'conv', 'convl'], 'fib', 3); remate(CONV[2], CONV[3], z + 7.2, mOcr, .7, .5); const u = uni(CONV[2], CONV[3]), n = [u[1], -u[0]], e = (s, o) => { const p = mix(CONV[2], CONV[3], s / 14.8); return [p[0] + n[0] * o, p[1] + n[1] * o]; }; box(O.parts, e(12, .5), z + 3.6, 4.3, 1, .16, u, mCre); box(O.parts, e(12, .95), z + 3.76, 4.3, .12, .95, u, mOcr); const c = e(12, .4); box(O.parts, c, z + 2.35, 1.8, .8, .1, u, mCre); }
  /* el edificio del parqueadero: ala azul y ocre al norte y franjas crema en el resto; la nave que lo sigue, bajo tres cubiertas */
  { const z = 1458.6, u = uni(COMF[2], COMF[3]), f = s => [COMF[2][0] + u[0] * s, COMF[2][1] + u[1] * s], n = [-u[1], u[0]], g = (s, o) => { const p = f(s); return [p[0] + n[0] * o, p[1] + n[1] * o]; }, L = dist(COMF[2], COMF[3]);
    casa([f(0), f(11), g(11, 14), g(0, 14)], z, 7.6, ['azl', 'lis', 'lis', 'lis'], 'fib', 3); casa([f(11), f(L), g(L, 14), g(11, 14)], z, 10.2, ['com', 'com', 'lis', 'lis'], 'fib', 3); remate(f(0), f(11), z + 7.3, mOcr, .8, .5); for (const h of [3.85, 7.5]) remate(f(11), f(L), z + h, mCre, .7, .9);
    for (let s = 13; s < L - 3; s += 3.6) { const p = g(s + 1.3, -.32); box(O.parts, p, z + 4.7, 2.7, .6, 1.75, u, O.M.oscuro); box(O.parts, p, z + 4.45, 2.9, .75, .25, u, mCre); box(O.parts, p, z + 6.45, 2.9, .75, .2, u, mCre); }
    const N = [g(0, 14), g(L, 14), COMF[0], COMF[1]], zt = 1466.6; N.forEach((a, k) => { if (k) cara(a, N[(k + 1) % 4], zt - 7, 7, 'lis'); }); O.dosAguas(caja(N), zt, O.T.fib, 3, 3, 'blq', { vuelo: .4 }); }
  /* 7. la iglesia: cubierta a dos aguas muy alta, frontón de vidrio y marquesina con la cruz */
  { const [E, N, SO, SE] = D.iglesia, z = 1459.5, ze = 1463.7, zc = 1471.7, m0 = mix(E, N, .5), m1 = mix(SE, SO, .5), u = uni(E, N), at = (p, d) => [p[0] + u[1] * d, p[1] - u[0] * d];   /* u: a lo largo del frente, del oriente al occidente; at(…, d): d metros hacia la calle */
    cara(E, N, z, 3.4, 'igb'); cara(N, SO, z, 4.6, 'igl'); cara(SO, SE, z, 4.6, 'igl'); cara(SE, E, z, 4.6, 'igl');
    { const g = A.R.gab, a = at(E, -.6), b = at(N, -.6), c = at(m0, -.6); Q.tri(p3(a, ze), p3(b, ze), p3(c, zc - .2), [g[0], g[1], g[2], g[1], (g[0] + g[2]) / 2, g[3]]); const T = O.buf(mCre); T.tri(p3(SO, ze), p3(SE, ze), p3(m1, zc - .2)); }
    const Bt = O.buf(O.T.teja), B2 = O.buf(mCon), vue = 1.1, f0 = 1.3, ladoT = (P0, P1, s) => { const w = dist(P0, m0), q = (p, k, d) => { const c = mix(p, [p[0] + u[0] * s * w, p[1] + u[1] * s * w], k); return at(c, d); }, pend = (zc - ze) / w, k1 = 1 + vue / w, zl = zc - (w + vue) * pend, l = Math.hypot(w + vue, zc - zl), D0 = f0, D1 = -.6, t = 2.4, La = dist(m0, m1);
      const a = q(m0, 0, D0), b = q(m0, k1, D0), c = q(m1, k1, D1), d = q(m1, 0, D1), V = [p3(a, zc), p3(b, zl), p3(c, zl), p3(d, zc)], uv = [0, 0, 0, l / t, La / t, l / t, La / t, 0]; if (s > 0) Bt.quad(V[0], V[1], V[2], V[3], uv); else Bt.quad(V[3], V[2], V[1], V[0], [La / t, 0, La / t, l / t, 0, l / t, 0, 0]); const W1 = V.map(p => [p[0], p[1], p[2] - .32]); if (s > 0) B2.quad(W1[3], W1[2], W1[1], W1[0]); else B2.quad(W1[0], W1[1], W1[2], W1[3]);
      beam(O.parts, p3(a, zc - .28), p3(b, zl - .28), .42, .75, mCon); beam(O.parts, p3(d, zc - .2), p3(c, zl - .2), .3, .45, mCon); beam(O.parts, p3(b, zl - .18), p3(c, zl - .18), .3, .34, mCon); };
    ladoT(N, SO, 1); ladoT(E, SE, -1);
    const L = dist(E, N), pm = at(m0, 1.05); box(O.parts, pm, z + 3.4, L + 1.4, 2.6, 1.1, u, mCre); const cx = at(mix(E, N, .5), 2.42); box(O.parts, cx, z + 3.62, .13, .1, .72, u, mNeg); box(O.parts, cx, z + 3.98, .48, .1, .13, u, mNeg); for (const t of [.02, .98]) box(O.parts, at(mix(E, N, t), 1.6), z - .3, .5, .5, 3.7, u, mCre); }
  /* 8. el colegio: el frente de la carrera 13, el cuerpo blanco y azul junto a la iglesia y los bloques del patio */
  { const z = 1459.7; casa(FRENTE, z, 8, ['brk', 'blu', 'blu', 'lis', 'lis', 'lis', 'brk'], 'fib', 3); remate(FRENTE[0], FRENTE[1], z + 7.9, O.M.poste, .5, .3);
    D.colegio.forEach((P, i) => { const Qq = areaP(P) < 0 ? P.slice().reverse() : P, zt = 1467.6; let zm = 1e9; for (const p of Qq) zm = Math.min(zm, zs(p)); const n = Math.max(1, Math.round((zt - zm) / 3.5)); O.edificio(Qq, [], { n, e: 'bla', r: i < 3 ? 'losa' : 'cua', m: 'teja', z0: zt - n * 3.5 }, i * 2.3); }); }
  /* frente de la iglesia y del colegio hasta el andén de la avenida */
  if (CIRC.ready) { const s0 = CIRC.st(4428, 2816, 40), s1 = CIRC.st(4522, 2834, 40); if (s0 && s1) { const L = []; for (let s = s0[0]; s <= s1[0]; s += 6) L.push(CIRC.pt(s, -7.6)); const P = [...L, [4523.7, 2832], [4465.2, 2834], [4452.1, 2827.3], [4447.5, 2830.4], [4424.6, 2818.5]]; piso(Bc, P, .27, 3, 5); } }
  /* parqueadero: asfalto, carros en espina y la reja de ramas sobre el muro de piedra */
  { piso(Ba, PARQ, .12, 12, 5); const a = [4384.6, 2757.6], b = [4410.6, 2794.6], u = uni(a, b), n = [u[1], -u[0]], L = dist(a, b); for (let s = 1.6; s < L - 1; s += 2.6) { const p = [a[0] + u[0] * s + n[0] * 1.2, a[1] + u[1] * s + n[1] * 1.2]; faja(Bp, [[p[0] - n[0] * 2.4 + u[0] * 1.3, p[1] - n[1] * 2.4 + u[1] * 1.3], [p[0] + n[0] * 2.4 + u[0] * 1.3, p[1] + n[1] * 2.4 + u[1] * 1.3]], .1, .14, 2, C('#ecece6')); if (R() < .8) { auto(O, M, p, n, (R() * 7) | 0, zs(p) + .12); REBE.carros++; } }
    const r0 = [4378.6, 2752.4], r1 = [4408.2, 2798.8], m = 14, U = A.uv('ramas'); for (let k = 0; k < m; k++) { if (k === 2) continue; const p = mix(r0, r1, k / m), q = mix(r0, r1, (k + 1) / m), zp = zs(p), zq = zs(q); Bc.wall(p, q, zp + .85, zq + .85, zp - .2, zq - .2, .35, 2, C('#6e6a62')); Q.quad([p[0], p[1], zp + .85], [q[0], q[1], zq + .85], [q[0], q[1], zq + 2.5], [p[0], p[1], zp + 2.5], U); } }
  /* reja negra al pie de la casa azul */
  { const a = [4425.4, 2816.4], b = [4410.6, 2807.6], U = A.uv('reja'), n = 6; for (let k = 0; k < n; k++) { const p = mix(a, b, k / n), q = mix(a, b, (k + 1) / n), z = Math.max(zs(p), zs(q)) + .3; Bc.wall(p, q, z + .3, z + .3, z - .6, z - .6, .2, 2, C('#8c5a45')); Q.quad(p3(p, z + .3), p3(q, z + .3), p3(q, z + 1.6), p3(p, z + 1.6), U); } }
  /* caseta de la avenida (IGAC): es la portería de la clínica, que levanta comfamiliar.js */
  if (!CLIN.ready) O.edificio([[4370.6, 2736.4], [4380.3, 2750.7], [4376.3, 2753.4], [4366.5, 2739]], [], { n: 1, e: 'bla', r: 'losa', pp: .5 }, 3);

  /* 9. árboles: los del inventario, cada uno con su altura; fuera los que otros módulos hayan puesto dentro del parque */
  { const n0 = ARB.lista.length, mio = new Set(), CLA = [[4391, 2823.8, 14.5], [4399.6, 2820.6, 12.5], [4392.6, 2809.6, 13.5]]; const zona = (x, y) => (dentro(x, y, PARQUE) || dlinea(x, y, PARQUE, true) < 1.6) && Math.hypot(x - FU[0], y - FU[1]) > 4;
    ARB.lista = ARB.lista.filter(a => a.esp === 'mata' || a.h < 1.4 || !(zona(a.x, a.y) || dentro(a.x, a.y, PLAZA) || dentro(a.x, a.y, PARQ) || (a.x > 4366 && a.x < 4408 && a.y > 2852 && a.y < 2888))); REBE.quitados = n0 - ARB.lista.length;
    const pon = (x, y, h, e, dz, o) => { arbol(x, y, h, e, Object.assign({ z: zs([x, y]) + (dz === undefined ? Z0 : dz) }, o || {})); REBE.arboles++; };
    for (const [x, y, h] of CLA) pon(x, y, h, 'saman'); pon(4401.4, 2846.4, 14.1, 'saman'); pon(4394.6, 2845.4, 5, 'almendro'); pon(4412.4, 2844.8, 5.5, 'almendro'); pon(4406.6, 2844.4, 4.6, 'rosado'); pon(4384, 2834.4, 7, 'mango');
    for (const [x, y, e, h] of D.arboles) if (e === 'real') pon(x < 4372 ? x + .8 : x, y, h, 'plumosa', .24);   /* palmas zanconas */
     for (const [x, y, h] of [[4402.4, 2823.8, 5.6], [4404, 2825.4, 6.4], [4409.4, 2830.4, 5]]) pon(x, y, h, 'plumosa');
    for (const [x, y, h] of [[4386.4, 2836.6, 2.4], [4388.8, 2834.2, 2], [4383, 2829.6, 2.6], [4386.6, 2826.6, 2.2], [4384.8, 2823.4, 1.9], [4387.4, 2815.6, 2], [4381.4, 2838, 1.8], [4391.4, 2836.4, 1.7], [4399, 2824.6, 1.8], [4406.8, 2832, 1.6]]) pon(x, y, h, hash(x) < .5 ? 'arbusto' : 'mango'); for (let k = 0; k < 11; k++) pon(4418.4 + k * 1.05, 2838.9 + k * .27, 1.5 + hash(k) * .4, k % 3 ? 'arbusto' : 'flor'); for (let k = 0; k < 8; k++) pon(4414 + k * 1.7, 2843.7 + (k % 2) * .5, 1.2 + hash(k * 7) * .5, k % 2 ? 'flor' : 'duranta');
    /* el samán podado: tronco grueso, dos brazos cortados y los rebrotes, con la malla de luces enrollada */
    const T = [4415.4, 2835.4], z = zs(T) + Z0, L = (x, y, h) => [T[0] + x, T[1] + y, z + h], co = C('#4e4233'), Bt = O.buf(mPie); tubo(Bt, L, [[0, 0, -.1, 1.15, 1.05], [0, 0, .35, .85, .8], [.02, 0, 1.2, .72, .68], [.05, 0, 2, .74, .7], [.1, 0, 2.6, .86, .7], [.1, 0, 2.95, .6, .45]], 14, co); for (const [a, b, r0, r1] of [[[.35, 0, 2.8], [1.9, .4, 4.2], .46, .34], [[1.9, .4, 4.2], [2.9, .6, 6], .34, .2], [[2.9, .6, 6], [3, .7, 7.4], .2, .12], [[-.3, 0, 2.7], [-1.6, -.3, 3.9], .46, .36], [[0, .1, 2.8], [-.4, .7, 5.2], .34, .17], [[-1.6, -.3, 3.9], [-2.3, -.6, 5], .2, .1]]) miembro(Bt, L, a, b, r0, r1, co);
    for (const [x, y, h, t] of [[3, .7, 6.7, 3.8], [-.4, .7, 4.8, 3.6], [-2.3, -.6, 4.5, 2.6], [1.7, .2, 4.6, 2.4]]) arbol(T[0] + x, T[1] + y, t, 'mango', { z: z + h - t * .22 }); const Lz = O.buf(O.M.luz, false); for (let k = 0; k < 90; k++) { const h = .25 + k * .029, a = k * .92, r = lerp(.88, .74, h / 2.8); const p = L(Math.cos(a) * r, Math.sin(a) * r, h), q = L(Math.cos(a + .06) * r, Math.sin(a + .06) * r, h); Lz.quad(p, q, [q[0], q[1], q[2] + .045], [p[0], p[1], p[2] + .045]); }
    /* tocón al norte */ { const p = [4397.4, 2846.6]; cyl(O.parts, p, zs(p) + Z0, .5, .42, .55, std(0x7a5a3e), 11); } }

  const g = O.fin(); G.scene.add(g); REBE.group = g; REBE.tri = O.tri; REBE.ready = true;
}
