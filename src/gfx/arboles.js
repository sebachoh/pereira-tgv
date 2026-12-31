/* Árboles de verdad para todo lo que se mira de cerca —el parque Olaya Herrera, las glorietas, los demás parques, las calles
   y el monte que queda entre las casas—: tronco y ramas con volumen y el follaje en racimos —tarjetas con hojas pintadas,
   vueltas en todas direcciones alrededor de cada rama—, en lugar de los dos planos cruzados de veg.js, que de cerca enseñan
   el cartón. De lejos siguen siendo esa silueta: ver «siembra», al final.

   Las especies salen de lo que se ve en el parque (fotos esféricas de octubre de 2022 y Street View de marzo de 2024):
   · mango y ficus: copa densa, oscura y redonda sobre un tronco corto que se abre pronto en ramas gruesas;
   · samán: tronco grueso y torcido, ramas casi horizontales y copa en sombrilla, mucho más ancha que alta, de hoja menuda;
   · ceiba: fuste alto, recto y claro, con bambas en el pie y la copa arriba del todo;
   · guayacán amarillo y rosado en flor, almendros jóvenes de pisos ralos;
   · palma real (fuste gris liso, capitel verde, frondas en arco: las de la calle 19) y palma plumosa
     (reina o zancona: la de las materas del Obelisco, de fronda despeinada y sin capitel);
   · matas y arbustos para los jardines.
   Para el resto de la ciudad se añaden, sin foto de un ejemplar concreto, las que ya tenían silueta en veg.js: yarumo
   (copa rala y plateada), palma de cera (por encima de 1 750 m), platanera y guadua.

   Y las del inventario del espacio público de Pereira, que son las que de verdad llenan andenes, separadores y parques: acacia amarilla
   (copa en parasol, hoja de pluma y espigas amarillas), casco de vaca (hoja partida y flor rosada), urapán, tulipán africano (flor naranja),
   brazo de reina, gualanday, tambor, arrayán de Manizales, araucaria, pino vela, pino libro, yuca, y las palmas areca (en macolla), quency,
   manila, robelini y de abanico. Cuál va en cada sitio lo dicen el mapa (arbolesdata.js) o especies.js.

   Cada especie tiene unas pocas variantes, que se generan una vez y se repiten con instancias (giro, talla y tinte
   distintos en cada árbol). La sombra de las hojas va por normales «de copa» —como si el follaje fuera un volumen, no
   tarjetas sueltas— y un oscurecido por vértice hacia el interior. El viento es el mismo de veg.js. */
import * as THREE from 'three';
import { clamp, lerp, smooth, hash2, TAU } from '../util.js';
import { W, gz, CELL, CHUNK, inPoly } from '../world.js';
import { VEG } from './veg.js';
import { frondoso as cualFrondoso, porClima } from './especies.js';

/* lista: los que esperan el alta · B: todos, por celdas de 240 m (la −1, los puestos a mano) · grupos: especie + variante → sus mallas · n, tri: lo que se dibuja ahora en 3D · nl: siluetas · k, km: alcance que deja el tope de triángulos (1 = entero; km, el del monte) · max: alcance pedido (0 = todo siluetas) */
export const ARB = { ready: false, group: null, lista: [], B: new Map(), total: 0, grupos: new Map(), far: [], ml: null, capL: 0, ma: null, capA: 0, alc: [], n: 0, tri: 0, nl: 0, k: 1, km: 1, max: 1, tope: 420000, sucio: false, cx: 1e9, cy: 1e9, cz: 1e9, mH: null };
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ───────── especies ─────────
   H: talla del modelo (m) · tronco: altura de la cruz, en partes de H · rt: radio del pie · lobulos: masas de follaje
   ancho: copa / H · copa0: dónde empieza la copa · rl: radio de cada masa, en partes del semiancho · achata: alto / ancho de la masa
   abre: cuánto salen las ramas antes de subir · tarj: tarjetas por masa · tam: lado de la tarjeta (m, para H = 12) */
const ESP = {
  mango:    { tipo: 'f', H: 12, tronco: .2, rt: .036, conico: .8, inclina: .1, sinuoso: .03, raiz: .55, bamba: .15, nb: 5, lobulos: 7, ancho: .98, copa0: .2, rl: .52, achata: .84, plano: 0, escal: .3, abre: .9, tarj: 21, tam: 3.1, dentro: .2, bajo: -.5, fila: 0, celdas: [0, 1, 2, 3], tinte: [.86, .98, .8], var: 3 },
  ficus:    { tipo: 'f', H: 7.5, tronco: .27, rt: .032, conico: .85, inclina: .05, sinuoso: .02, raiz: .4, bamba: 0, nb: 5, lobulos: 5, ancho: .84, copa0: .28, rl: .66, achata: .96, plano: 0, escal: .2, abre: .8, tarj: 24, tam: 2.9, dentro: .15, bajo: -.75, fila: 0, celdas: [0, 1, 2, 3], tinte: [.7, .86, .68], var: 2 },
  saman:    { tipo: 'f', H: 14, tronco: .25, rt: .05, conico: .78, inclina: .34, sinuoso: .09, raiz: .7, bamba: .3, nb: 4, lobulos: 9, ancho: 1.5, copa0: .46, rl: .44, achata: .46, plano: 1, escal: .22, abre: 2.6, tarj: 18, tam: 3.3, dentro: .1, bajo: -.3, fila: 1, celdas: [0, 1, 2, 3], tinte: [1, 1, .82], var: 3 },
  ceiba:    { tipo: 'f', H: 20, tronco: .56, rt: .034, conico: .7, inclina: .05, sinuoso: .012, raiz: 1.5, bamba: .8, nb: 5, lobulos: 7, ancho: .82, copa0: .58, rl: .5, achata: .55, plano: 1, escal: .14, abre: 2.2, tarj: 17, tam: 3.3, dentro: .1, bajo: -.3, fila: 1, celdas: [0, 1, 2, 3], tinte: [.92, 1, .78], corteza: [1.32, 1.3, 1.24], var: 2 },
  guayacan: { tipo: 'f', H: 9, tronco: .32, rt: .023, conico: .8, inclina: .16, sinuoso: .06, raiz: .3, bamba: 0, nb: 5, lobulos: 6, ancho: .95, copa0: .36, rl: .5, achata: .78, plano: 0, escal: .35, abre: 1.1, tarj: 13, tam: 2.5, dentro: .08, bajo: -.4, fila: 2, celdas: [0], tinte: [1, 1, 1], var: 2 },
  rosado:   { tipo: 'f', H: 10, tronco: .34, rt: .024, conico: .8, inclina: .12, sinuoso: .05, raiz: .3, bamba: 0, nb: 5, lobulos: 6, ancho: .92, copa0: .38, rl: .5, achata: .8, plano: 0, escal: .35, abre: 1.1, tarj: 13, tam: 2.6, dentro: .08, bajo: -.4, fila: 2, celdas: [1], tinte: [1, 1, 1], var: 2 },
  sabino:   { tipo: 'f', H: 5, tronco: .27, rt: .034, conico: .8, inclina: .25, sinuoso: .07, raiz: .3, bamba: 0, nb: 5, lobulos: 6, ancho: .86, copa0: .33, rl: .5, achata: 1.15, plano: 0, escal: .4, abre: 1.1, tarj: 34, tam: 2.3, dentro: .25, bajo: -.55, fila: 1, celdas: [0, 1, 2, 3], tinte: [.66, .76, .56], var: 3 },
  calistemo: { tipo: 'f', H: 5, tronco: .34, rt: .02, conico: .75, inclina: .2, sinuoso: .06, raiz: .2, bamba: 0, nb: 5, lobulos: 6, ancho: .8, copa0: .34, rl: .46, achata: 1.25, plano: 0, escal: .35, abre: 1.4, tarj: 13, tam: 3, dentro: .05, bajo: -.7, fila: 1, celdas: [0, 1, 2, 3], tinte: [1.12, .92, .66], var: 2 },
  almendro: { tipo: 'f', H: 7, tronco: .36, rt: .019, conico: .75, inclina: .06, sinuoso: .03, raiz: .25, bamba: 0, nb: 5, lobulos: 6, ancho: .86, copa0: .4, rl: .5, achata: .42, plano: 0, escal: .5, abre: 2.2, tarj: 9, tam: 2.2, dentro: .05, bajo: -.3, fila: 2, celdas: [2, 3], tinte: [.95, 1, .9], var: 2 },
  yarumo:   { tipo: 'f', H: 11, tronco: .5, rt: .017, conico: .8, inclina: .1, sinuoso: .03, raiz: .2, bamba: 0, nb: 5, lobulos: 5, ancho: .8, copa0: .56, rl: .5, achata: .4, plano: 1, escal: .3, abre: 1.9, tarj: 8, tam: 2.7, dentro: 0, bajo: -.2, fila: 2, celdas: [2, 3], tinte: [1.02, 1.1, .98], corteza: [1.35, 1.33, 1.28], var: 2 },
  real:     { tipo: 'p', H: 16, tronco: .73, rt: .0135, inclina: .02, capitel: .085, nf: 16, largo: .26, anchoF: .1, cae: .55, v: .5, tira: 0, plumosa: 0, perfil: t => (t < .07 ? lerp(1.55, 1.05, t / .07) : 1.05 + .2 * Math.sin(clamp((t - .07) / .7, 0, 1) * Math.PI) - .22 * smooth(.7, 1, t)), tinte: [.9, 1, .86], var: 2 },
  plumosa:  { tipo: 'p', H: 12, tronco: .7, rt: .0145, inclina: .05, capitel: 0, nf: 19, largo: .33, anchoF: .1, cae: .85, v: .32, tira: 1, plumosa: 1, perfil: t => (t < .1 ? lerp(1.6, 1.08, t / .1) : lerp(1.08, .86, (t - .1) / .9)), tinte: [.95, 1, .82], var: 2 },
  cera:     { tipo: 'p', H: 30, tronco: .88, rt: .0062, inclina: .015, capitel: 0, nf: 15, largo: .105, anchoF: .034, cae: .7, v: .4, tira: 0, plumosa: 0, perfil: t => (t < .04 ? lerp(1.5, 1.05, t / .04) : lerp(1.05, .8, t)), tinte: [.86, .96, .84], var: 2 },
  platano:  { tipo: 'p', H: 4.2, tronco: .42, rt: .03, inclina: .08, capitel: 0, nf: 9, largo: .52, anchoF: .2, cae: .5, v: .3, tira: 0, plumosa: 0, perfil: t => lerp(1.25, .8, t), fuste: [.74, .92, .5], tinte: [.92, 1.08, .62], var: 2 },
  guadua:   { tipo: 'g', H: 14, canas: 9, rt: .0042, tarj: 7, tam: 2.4, fila: 1, celdas: [0, 1, 2, 3], tinte: [.95, 1.05, .7], var: 2 },
  acacia:   { tipo: 'f', H: 10.5, tronco: .27, rt: .03, conico: .75, inclina: .14, sinuoso: .05, raiz: .4, bamba: 0, nb: 5, lobulos: 8, ancho: .98, copa0: .4, rl: .46, achata: .56, plano: 1, escal: .3, abre: 1.5, tarj: 16, tam: 2.7, dentro: .08, bajo: -.35, abs: 1, celdas: [4, 5, 6, 16, 16], tinte: [.86, .98, .74], var: 3 },
  casco:    { tipo: 'f', H: 8, tronco: .28, rt: .026, conico: .8, inclina: .22, sinuoso: .07, raiz: .3, bamba: 0, nb: 5, lobulos: 7, ancho: .92, copa0: .3, rl: .47, achata: .72, plano: 0, escal: .4, abre: 1.2, tarj: 15, tam: 2.7, dentro: .1, bajo: -.5, abs: 1, celdas: [25, 25, 17], tinte: [.98, 1.02, .92], var: 3 },
  urapan:   { tipo: 'f', H: 14, tronco: .3, rt: .026, conico: .8, inclina: .05, sinuoso: .02, raiz: .4, bamba: 0, nb: 5, lobulos: 9, ancho: .68, copa0: .3, rl: .5, achata: .9, plano: 0, escal: .5, abre: .7, tarj: 15, tam: 2.7, dentro: .1, bajo: -.5, abs: 1, celdas: [20, 21], tinte: [.92, 1, .84], corteza: [1.1, 1.08, 1.04], var: 3 },
  tulipan:  { tipo: 'f', H: 11, tronco: .28, rt: .032, conico: .82, inclina: .06, sinuoso: .03, raiz: .5, bamba: .1, nb: 5, lobulos: 7, ancho: .76, copa0: .26, rl: .56, achata: .88, plano: 0, escal: .3, abre: .8, tarj: 19, tam: 2.9, dentro: .15, bajo: -.55, abs: 1, celdas: [31, 31, 18], tinte: [.9, .98, .86], var: 2 },
  reina:    { tipo: 'f', H: 5.5, tronco: .32, rt: .022, conico: .8, inclina: .08, sinuoso: .03, raiz: .2, bamba: 0, nb: 5, lobulos: 5, ancho: .8, copa0: .34, rl: .58, achata: .9, plano: 0, escal: .2, abre: .9, tarj: 15, tam: 3.1, dentro: .1, bajo: -.5, abs: 1, celdas: [2, 19], tinte: [1, 1, .95], var: 2 },
  gualanday:{ tipo: 'f', H: 8.5, tronco: .38, rt: .021, conico: .75, inclina: .1, sinuoso: .05, raiz: .25, bamba: 0, nb: 5, lobulos: 6, ancho: .7, copa0: .42, rl: .48, achata: .62, plano: 0, escal: .35, abre: 1.2, tarj: 11, tam: 2.6, dentro: .05, bajo: -.4, abs: 1, celdas: [22, 5], tinte: [.94, 1, .9], corteza: [1.2, 1.18, 1.12], var: 2 },
  tambor:   { tipo: 'f', H: 24, tronco: .62, rt: .015, conico: .7, inclina: .03, sinuoso: .01, raiz: .7, bamba: .5, nb: 5, lobulos: 7, ancho: .44, copa0: .68, rl: .46, achata: .42, plano: 1, escal: .1, abre: 1.5, tarj: 13, tam: 1.7, dentro: .05, bajo: -.3, abs: 1, celdas: [4, 5, 6, 7], tinte: [.9, 1, .72], corteza: [1.4, 1.38, 1.3], var: 2 },
  arrayan:  { tipo: 'f', H: 7, tronco: .26, rt: .026, conico: .85, inclina: .05, sinuoso: .02, raiz: .3, bamba: 0, nb: 5, lobulos: 6, ancho: .74, copa0: .26, rl: .6, achata: .95, plano: 0, escal: .2, abre: .8, tarj: 19, tam: 2.8, dentro: .12, bajo: -.6, abs: 1, celdas: [0, 1, 23], tinte: [.82, .96, .8], var: 2 },
  nogal:    { tipo: 'f', H: 17, tronco: .46, rt: .02, conico: .72, inclina: .05, sinuoso: .02, raiz: .5, bamba: .2, nb: 5, lobulos: 7, ancho: .56, copa0: .46, rl: .5, achata: .72, plano: 0, escal: .3, abre: 1, tarj: 14, tam: 2.4, dentro: .1, bajo: -.45, abs: 1, celdas: [0, 2, 21, 25], tinte: [.8, .94, .74], corteza: [1.25, 1.22, 1.16], var: 3 },
  yuca:     { tipo: 'f', H: 4.8, tronco: .3, rt: .04, conico: .8, inclina: .1, sinuoso: .02, raiz: .5, bamba: 0, nb: 5, lobulos: 5, ancho: .56, copa0: .42, rl: .5, achata: 1, plano: 0, escal: .3, abre: .8, tarj: 6, tam: 3.4, dentro: 0, bajo: -.2, abs: 1, celdas: [27], tinte: [.95, 1, .86], corteza: [1.1, 1.06, .98], var: 2 },
  araucaria:{ tipo: 'c', H: 15, rt: .013, ancho: .42, pisos: 13, ramas: 6, base: .12, afila: .8, tinte: [.8, .95, .82], var: 2 },
  vela:     { tipo: 'c', H: 8, rt: .012, ancho: .25, cono: 1, base: .03, afila: .62, panza: .3, tarj: 64, tam: 1.1, tinte: [.72, .86, .7], var: 2 },
  pino:     { tipo: 'c', H: 8, rt: .02, ancho: .56, cono: 1, base: .1, afila: .85, panza: .12, tarj: 78, tam: 1.75, tinte: [.86, 1, .78], var: 2 },
  quency:   { tipo: 'p', H: 9, tronco: .62, rt: .0125, inclina: .03, capitel: .1, nf: 11, largo: .3, anchoF: .13, cae: .5, v: .25, tira: 0, plumosa: 0, perfil: t => (t < .08 ? lerp(1.7, 1.05, t / .08) : lerp(1.05, .9, t)), tinte: [.92, 1.04, .8], var: 2 },
  manila:   { tipo: 'p', H: 4.4, tronco: .55, rt: .02, inclina: .06, capitel: .12, nf: 10, largo: .36, anchoF: .17, cae: .95, v: .7, tira: 0, plumosa: 0, perfil: t => (t < .15 ? lerp(1.7, 1.1, t / .15) : lerp(1.1, .85, t)), tinte: [.95, 1.08, .7], var: 2 },
  robelini: { tipo: 'p', H: 2.6, tronco: .5, rt: .025, inclina: .1, capitel: 0, nf: 20, largo: .42, anchoF: .16, cae: .8, v: .3, tira: 0, plumosa: 0, perfil: t => lerp(.95, 1.25, t), fuste: [.78, .7, .6], tinte: [.84, .98, .74], var: 2 },
  areca:    { tipo: 'p', H: 5, macolla: 7, tronco: .42, rt: .0085, inclina: .3, capitel: .1, nf: 6, largo: .42, anchoF: .15, cae: .5, v: .55, tira: 3, plumosa: 0, perfil: t => lerp(1.15, .9, t), fuste: [1, 1.04, .62], tinte: [1.06, 1.1, .7], var: 2 },
  abanico:  { tipo: 'p', H: 8, tronco: .74, rt: .0145, inclina: .02, capitel: 0, nf: 24, largo: .22, anchoF: .15, cae: .3, v: .2, tira: 0, plumosa: 0, abanico: 1, perfil: t => (t < .1 ? lerp(1.5, 1, t / .1) : lerp(1, .85, t)), fuste: [.86, .78, .68], tinte: [.92, 1, .82], var: 2 },
  matorral: { tipo: 'f', H: 2.6, tronco: .1, rt: .03, conico: .8, inclina: .2, sinuoso: .02, raiz: .1, bamba: 0, nb: 5, lobulos: 6, ancho: 1.2, copa0: 0, rl: .5, achata: .95, plano: 0, escal: .2, abre: 1.4, tarj: 9, tam: 5.4, dentro: .1, bajo: -.45, abs: 1, celdas: [0, 1, 25, 3], tinte: [.86, 1, .78], var: 3 },
  arbusto:  { tipo: 'm', H: 1.4, ancho: 1.25, achata: .8, tarj: 9, tam: .95, fila: 0, celdas: [0, 1, 2, 3], tinte: [.9, 1, .8], var: 2 },
  duranta:  { tipo: 'm', H: 1, ancho: 1.3, achata: .75, tarj: 9, tam: .8, fila: 1, celdas: [0, 1, 2, 3], tinte: [1.25, 1.25, .62], var: 2 },
  flor:     { tipo: 'm', H: .9, ancho: 1.2, achata: .7, tarj: 8, tam: .75, fila: 2, celdas: [0, 1], tinte: [1, 1, 1], var: 2 },
  mata:     { tipo: 'm', H: .75, ancho: 1.1, achata: 1.1, tarj: 7, tam: .9, fila: 3, celdas: [3], tinte: [.95, 1, .8], pasto: 1, var: 2 }
};
export const ESPECIES = Object.keys(ESP);

/* ───────── texturas ───────── */
/* atlas de follaje, 1024 × 2048: ocho filas de 256. 0 a 2, racimos (mango, hoja menuda, flor y hoja grande); 3, dos frondas de palma y una mata de pasto;
   4 a 6, los racimos de las especies del inventario; 7, la rama de araucaria, la fronda de areca y la hoja del tulipán */
function atlas() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 2048; const c = cv.getContext('2d', { willReadFrequently: true }), R = rng(4177), pick = P => P[(R() * P.length) | 0];
  const hoja = (x, y, a, l, w, col, nerv) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * .42, -w, l, 0); c.quadraticCurveTo(l * .42, w, 0, 0); c.fill(); if (nerv) { c.strokeStyle = nerv; c.lineWidth = 1; c.beginPath(); c.moveTo(2, 0); c.lineTo(l - 3, 0); c.stroke(); } c.restore(); };
  const celda = (i, j, f) => { c.save(); c.beginPath(); c.rect(i * 256 + 2, j * 256 + 2, 252, 252); c.clip(); f(i * 256 + 128, j * 256 + 128); c.restore(); };
  const ramitas = (cx, cy, n, r, col, lw) => { const T = []; for (let k = 0; k < n; k++) { const a = k / n * TAU + (R() - .5) * .8, l = r * (.7 + R() * .3), mx = cx + Math.cos(a + .3) * l * .5, my = cy + Math.sin(a + .3) * l * .5, ex = cx + Math.cos(a) * l, ey = cy + Math.sin(a) * l; c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx, cy); c.quadraticCurveTo(mx, my, ex, ey); c.stroke(); T.push([a, l, mx, my, ex, ey]); } return T; };
  const sobre = (cx, cy, t, u) => { const v = 1 - u; return [v * v * cx + 2 * v * u * t[2] + u * u * t[4], v * v * cy + 2 * v * u * t[3] + u * u * t[5]]; };
  /* fila 0 · mango y ficus: hojas lanceoladas en rosetas al cabo de cada ramita, de la sombra a la luz */
  const MG = [['#1f4319', '#24491c', '#2a5220'], ['#2e5d24', '#356728', '#3d7029'], ['#4a7f2d', '#588c33', '#6a9a3a']];
  for (let i = 0; i < 4; i++) celda(i, 0, (cx, cy) => { const T = ramitas(cx, cy, 7, 92, '#3e3122', 3);
    for (let p = 0; p < 3; p++) for (let k = 0; k < (p < 2 ? 84 : 52); k++) { const t = pick(T), u = .2 + R() * .8, q = sobre(cx, cy, t, u), x = q[0] + (R() - .5) * 34, y = q[1] + (R() - .5) * 34, l = 27 + R() * 16; if (Math.hypot(x - cx, y - cy) > 96) continue;
      hoja(x, y, t[0] + (R() - .5) * 2.6, l, 5.5 + R() * 3, R() < .03 ? '#8a5a30' : pick(MG[p]), p ? 'rgba(196,214,140,.3)' : null); } });
  /* fila 1 · samán y ceiba: hoja compuesta, menuda; el racimo queda como un encaje */
  const FN = [['#2f5a20', '#3a6724', '#44722a'], ['#52822e', '#618f33', '#70993a'], ['#84a83e', '#97b548', '#a6bd52']];
  for (let i = 0; i < 4; i++) celda(i, 1, (cx, cy) => { ramitas(cx, cy, 6, 86, '#4a3d2a', 2.2);
    for (let p = 0; p < 3; p++) for (let k = 0; k < (p < 2 ? 22 : 13); k++) { const a = R() * TAU, r0 = Math.sqrt(R()) * 80, x0 = cx + Math.cos(a) * r0, y0 = cy + Math.sin(a) * r0, d = a + (R() - .5) * 2.2, l = 34 + R() * 24, dx = Math.cos(d), dy = Math.sin(d);
      c.strokeStyle = 'rgba(92,104,52,.8)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + dx * l, y0 + dy * l); c.stroke();
      for (let s = 3; s < l; s += 4.6) for (const sd of [-1, 1]) { const x = x0 + dx * s, y = y0 + dy * s; if (Math.hypot(x - cx, y - cy) > 112) continue; hoja(x, y, d + sd * 1.15, 7.5 + R() * 2.5, 2 + R() * .8, pick(FN[p]), null); } } });
  /* fila 2 · guayacán amarillo y rosado en flor (ramas a la vista, racimos de flores y poca hoja) y dos de hoja grande (almendro) */
  const FL = [[['#c98f08', '#dba40c', '#e9b90f'], ['#f2c81e', '#f8d533', '#ffe14d']], [['#b85682', '#c8648c', '#d77fa1'], ['#e79cb8', '#f0b3c9', '#f6c9d8']]];
  for (let i = 0; i < 2; i++) celda(i, 2, (cx, cy) => { const T = ramitas(cx, cy, 8, 100, '#54463a', 2.6);
    for (let k = 0; k < 26; k++) { const t = pick(T), q = sobre(cx, cy, t, .3 + R() * .7); hoja(q[0] + (R() - .5) * 20, q[1] + (R() - .5) * 20, R() * TAU, 15 + R() * 8, 4, pick(['#4a7a2c', '#5d8b33', '#3d6a27']), null); }
    for (let p = 0; p < 2; p++) for (let k = 0; k < 30; k++) { const t = pick(T), q = sobre(cx, cy, t, .25 + R() * .75), gx = q[0] + (R() - .5) * 26, gy = q[1] + (R() - .5) * 26; if (Math.hypot(gx - cx, gy - cy) > 100) continue;
      for (let f = 0; f < 11; f++) { c.fillStyle = pick(FL[i][p]); c.beginPath(); c.arc(gx + (R() - .5) * 26, gy + (R() - .5) * 26, 3.2 + R() * 2.8, 0, TAU); c.fill(); } } });
  const AL = [['#2c5a22', '#356726', '#3f7229'], ['#4b7f2e', '#5a8d34', '#6c9b3b']];
  for (let i = 2; i < 4; i++) celda(i, 2, (cx, cy) => { const T = ramitas(cx, cy, 6, 84, '#4a3b2a', 2.8);
    for (let p = 0; p < 2; p++) for (let k = 0; k < 34; k++) { const t = pick(T), q = sobre(cx, cy, t, .3 + R() * .7), x = q[0] + (R() - .5) * 30, y = q[1] + (R() - .5) * 30; if (Math.hypot(x - cx, y - cy) > 88) continue; hoja(x, y, t[0] + (R() - .5) * 2.8, 34 + R() * 14, 11 + R() * 5, R() < .07 ? pick(['#b5522a', '#c9792e']) : pick(AL[p]), 'rgba(200,214,150,.35)'); } });
  /* fila 3 · frondas: el raquis a lo largo y los folíolos a los dos lados; la de arriba, peinada (palma real); la de abajo, despeinada (plumosa) */
  const PV = ['#2f5f24', '#3a6c29', '#47792d', '#568732', '#679338'];
  for (let j = 0; j < 2; j++) { const yc = 768 + j * 128 + 64; c.save(); c.beginPath(); c.rect(0, yc - 62, 764, 124); c.clip();
    for (let x = 12; x < 756; x += j ? 3.4 : 4.6) for (const sd of [-1, 1]) { const u = x / 768, L = 60 * Math.pow(Math.sin(Math.PI * Math.pow(u, .62)), .55) * (j ? .7 + R() * .42 : .92 + R() * .12), th = (j ? .8 + R() * .6 : 1.02 + R() * .12), ex = x + Math.cos(th) * L, ey = yc + sd * Math.sin(th) * L, w = j ? 1.7 : 2.5;
      c.fillStyle = pick(PV); c.beginPath(); c.moveTo(x - w, yc); c.lineTo(x + w, yc); c.lineTo(ex, ey); c.closePath(); c.fill(); }
    c.strokeStyle = '#8a9a44'; c.lineCap = 'round'; for (let s = 0; s < 20; s++) { c.lineWidth = lerp(7, 2, s / 19); c.beginPath(); c.moveTo(4 + s * 37.8, yc); c.lineTo(4 + (s + 1) * 37.8, yc); c.stroke(); } c.restore(); }
  /* y en la esquina, una mata de pasto de jardín: hojas largas que salen del pie y se abren en abanico */
  celda(3, 3, (cx, cy) => { const PG = ['#3f6f27', '#4f7f2c', '#638f33', '#7ba03a', '#93b046', '#a9bd52']; for (let k = 0; k < 86; k++) { const x0 = cx + (R() - .5) * 46, a = (R() - .5) * 1.5, l = 110 + R() * 120, ex = x0 + Math.sin(a) * l * 1.05, ey = cy + 124 - Math.cos(a) * l, w = 2.4 + R() * 2.4;
      c.fillStyle = PG[Math.min(5, (R() * 3 + k / 30) | 0)]; c.beginPath(); c.moveTo(x0 - w, cy + 126); c.quadraticCurveTo(x0 + Math.sin(a) * l * .3, cy + 124 - l * .6, ex, ey); c.quadraticCurveTo(x0 + Math.sin(a) * l * .3 + w, cy + 124 - l * .55, x0 + w, cy + 126); c.fill(); } });
  /* ── especies del inventario. Hoja de pluma: raquis con pares de foliolos */
  const pluma = (x, y, d, l, paso, lf, wf, P, tallo) => { const dx = Math.cos(d), dy = Math.sin(d); c.strokeStyle = tallo; c.lineWidth = 1.1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + dx * l, y + dy * l); c.stroke(); for (let s = 4; s <= l; s += paso) for (const sd of [-1, 1]) hoja(x + dx * s, y + dy * s, d + sd * 1.05, lf * (.8 + R() * .35), wf, pick(P), null); };
  const racimo = (i, j, n, r, col, f) => celda(i, j, (cx, cy) => { const T = ramitas(cx, cy, n, r, col, 2.4); f(cx, cy, T); });
  const dentro = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) < r;
  /* 16 · acacia amarilla: hoja de pluma menuda y espigas de flor que salen por encima */
  racimo(0, 4, 6, 88, '#4a3d2a', (cx, cy, T) => {
    for (let p = 0; p < 2; p++) for (let k = 0; k < 22; k++) { const t = pick(T), q = sobre(cx, cy, t, R()), d = R() * TAU; if (dentro(q[0], q[1], cx, cy, 80)) pluma(q[0], q[1], d, 26 + R() * 16, 4.4, 7.5, 2, FN[p], 'rgba(92,104,52,.8)'); }
    for (let k = 0; k < 13; k++) { const t = pick(T), q = sobre(cx, cy, t, .5 + R() * .5), d = -Math.PI / 2 + (R() - .5) * 1.7, l = 26 + R() * 20; for (let s = 0; s < l; s += 1.5) { c.fillStyle = pick(s > l * .75 ? ['#c9a21c', '#b98a18'] : ['#f0c419', '#f8d62e', '#e2ae10', '#ffe352']); c.beginPath(); c.arc(q[0] + Math.cos(d) * s + (R() - .5) * 9 * (1 - s / l * .7), q[1] + Math.sin(d) * s + (R() - .5) * 4, 1.8 + R() * 1.7, 0, TAU); c.fill(); } } });
  /* 17 y 25 · casco de vaca: hoja partida en dos lóbulos; la 17, con flores rosadas de pétalos sueltos */
  const CV = [['#33602c', '#3d6c32', '#476f38'], ['#588a41', '#6a9a4b', '#7ba556']];
  const pezuna = (x, y, a, l, col) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(l * .52, sd * l * .2, l * .52, l * .25, sd * .2, 0, TAU); c.fill(); } c.strokeStyle = 'rgba(205,220,160,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 0); c.lineTo(l * .62, 0); c.stroke(); c.restore(); };
  for (const [i, j, nf] of [[1, 4, 17], [1, 6, 0]]) racimo(i, j, 7, 92, '#55483a', (cx, cy, T) => { for (let p = 0; p < 2; p++) for (let k = 0; k < 46; k++) { const t = pick(T), q = sobre(cx, cy, t, .15 + R() * .85), x = q[0] + (R() - .5) * 34, y = q[1] + (R() - .5) * 34; if (dentro(x, y, cx, cy, 96)) pezuna(x, y, R() * TAU, 17 + R() * 8, pick(CV[p])); }
    for (let k = 0; k < nf; k++) { const t = pick(T), q = sobre(cx, cy, t, .45 + R() * .55), x = q[0] + (R() - .5) * 26, y = q[1] + (R() - .5) * 26, a0 = R() * TAU; for (let f = 0; f < 5; f++) hoja(x, y, a0 + f / 5 * TAU, 11 + R() * 4, 3.4, pick(['#d987b4', '#e7a5c8', '#c76aa0', '#f1c3dc']), null); c.fillStyle = '#a33a78'; c.beginPath(); c.arc(x, y, 1.8, 0, TAU); c.fill(); } });
  /* 18 y 31 · tulipán africano: hoja grande de pluma ancha, oscura; la 18, con ramilletes naranja encima */
  const TU = [['#1f4a20', '#275426', '#2e5e2a'], ['#3b7030', '#477d36', '#558a3c']];
  for (const [i, j, nf] of [[2, 4, 7], [3, 7, 0]]) racimo(i, j, 6, 84, '#4b4032', (cx, cy, T) => { for (let p = 0; p < 2; p++) for (let k = 0; k < 17; k++) { const t = pick(T), q = sobre(cx, cy, t, R() * .8), d = t[0] + (R() - .5) * 2.4; if (dentro(q[0], q[1], cx, cy, 72)) pluma(q[0], q[1], d, 38 + R() * 14, 8.5, 17, 4.6, TU[p], '#4c6a34'); }
    for (let k = 0; k < nf; k++) { const t = pick(T), q = sobre(cx, cy, t, .55 + R() * .45); for (let f = 0; f < 9; f++) { const a = R() * TAU, d = 4 + R() * 8; c.fillStyle = pick(['#e2470f', '#f0601a', '#ff7d2a', '#c93a0c']); c.beginPath(); c.ellipse(q[0] + Math.cos(a) * d, q[1] + Math.sin(a) * d, 5.4, 3.6, a, 0, TAU); c.fill(); c.fillStyle = '#ffc04a'; c.beginPath(); c.arc(q[0] + Math.cos(a) * (d + 3), q[1] + Math.sin(a) * (d + 3), 1.1, 0, TAU); c.fill(); } } });
  /* 19 · brazo de reina: hoja ancha y panojas violeta de punta */
  racimo(3, 4, 6, 88, '#5a4a3a', (cx, cy, T) => { for (let p = 0; p < 2; p++) for (let k = 0; k < 44; k++) { const t = pick(T), q = sobre(cx, cy, t, .2 + R() * .8), x = q[0] + (R() - .5) * 32, y = q[1] + (R() - .5) * 32; if (dentro(x, y, cx, cy, 92)) hoja(x, y, R() * TAU, 24 + R() * 10, 7, pick(AL[p]), p ? 'rgba(200,214,150,.3)' : null); }
    for (const t of T) for (let f = 0; f < 46; f++) { const u = R(), d = t[0]; c.fillStyle = pick(['#a45cb8', '#b873c6', '#c98ad2', '#8d479f']); c.beginPath(); c.arc(t[4] - Math.cos(d) * 24 * u + (R() - .5) * 20 * (.4 + u), t[5] - Math.sin(d) * 24 * u + (R() - .5) * 20 * (.4 + u), 2.4 + R() * 2.2, 0, TAU); c.fill(); } });
  /* 20 y 21 · urapán: pluma de siete a nueve foliolos en punta, verde vivo */
  const UR = [['#2f5f27', '#38692b', '#427431'], ['#54873a', '#649642', '#76a54c'], ['#8ab458', '#9abf62']];
  for (let i = 0; i < 2; i++) racimo(i, 5, 7, 90, '#5b5246', (cx, cy, T) => { for (let p = 0; p < 3; p++) for (let k = 0; k < (p < 2 ? 24 : 10); k++) { const t = pick(T), q = sobre(cx, cy, t, R()), d = t[0] + (R() - .5) * 2.6; if (dentro(q[0], q[1], cx, cy, 82)) pluma(q[0], q[1], d, 28 + R() * 12, 8, 14, 3.1, UR[p], '#65803f'); } });
  /* 22 · gualanday: encaje de hoja y ramilletes azul violeta */
  racimo(2, 5, 6, 88, '#5c5145', (cx, cy, T) => { for (let p = 0; p < 2; p++) for (let k = 0; k < 20; k++) { const t = pick(T), q = sobre(cx, cy, t, R()); if (dentro(q[0], q[1], cx, cy, 80)) pluma(q[0], q[1], R() * TAU, 28 + R() * 16, 4, 6.5, 1.7, [['#3f6b38', '#4a7840'], ['#67934c', '#7ca45a']][p], 'rgba(100,112,70,.8)'); }
    for (let k = 0; k < 9; k++) { const t = pick(T), q = sobre(cx, cy, t, .55 + R() * .45); for (let f = 0; f < 15; f++) { c.fillStyle = pick(['#6f63b8', '#8478c8', '#9a90d8', '#5c50a4']); c.beginPath(); c.ellipse(q[0] + (R() - .5) * 26, q[1] + (R() - .5) * 26, 3.8, 2.2, R() * 3, 0, TAU); c.fill(); } } });
  /* 23 · arrayán de Manizales: hoja menuda, lustrosa, y flor crema */
  racimo(3, 5, 7, 92, '#4a3b2a', (cx, cy, T) => { for (let p = 0; p < 3; p++) for (let k = 0; k < (p < 2 ? 95 : 50); k++) { const t = pick(T), q = sobre(cx, cy, t, .15 + R() * .85), x = q[0] + (R() - .5) * 34, y = q[1] + (R() - .5) * 34; if (dentro(x, y, cx, cy, 98)) hoja(x, y, R() * TAU, 15 + R() * 7, 4.4, R() < .05 ? '#a8502c' : pick(MG[p]), null); }
    for (let k = 0; k < 13; k++) { const t = pick(T), q = sobre(cx, cy, t, .5 + R() * .5); for (let f = 0; f < 8; f++) { c.fillStyle = pick(['#f2ecd2', '#e6dcb4', '#fbf8e8']); c.beginPath(); c.arc(q[0] + (R() - .5) * 15, q[1] + (R() - .5) * 15, 2 + R() * 1.6, 0, TAU); c.fill(); } } });
  /* 24 · ciprés y pino libro: ramilla de escamas, apretada */
  celda(0, 6, (cx, cy) => { const PP = [['#1f4023', '#264a28'], ['#34602f', '#3f6d36'], ['#54823f', '#658f49']]; for (let p = 0; p < 3; p++) for (let k = 0; k < (p < 2 ? 60 : 34); k++) { const a = R() * TAU, r0 = Math.sqrt(R()) * 74, x = cx + Math.cos(a) * r0, y = cy + Math.sin(a) * r0, d = -Math.PI / 2 + (R() - .5) * 1.9; c.strokeStyle = pick(PP[p]); c.lineCap = 'round'; for (let s = 0; s < 6; s++) for (const sd of [-1, 1]) { c.lineWidth = 3.2; c.beginPath(); const bx = x + Math.cos(d) * s * 5, by = y + Math.sin(d) * s * 5; c.moveTo(bx, by); c.lineTo(bx + Math.cos(d + sd * .62) * (12 - s), by + Math.sin(d + sd * .62) * (12 - s)); c.stroke(); } } });
  /* 26 · hoja de abanico: nace abajo, al centro, y se abre */
  celda(2, 6, (cx, cy) => { const x0 = cx, y0 = cy + 92; for (let k = 0; k <= 44; k++) { const u = k / 44, a = -Math.PI / 2 + (u - .5) * 3.5, l = 158 - Math.abs(u - .5) * 70 + R() * 12, w = 4.6; c.fillStyle = pick(['#3d6c2b', '#4a7b32', '#598a3a', '#335f27']); const ex = x0 + Math.cos(a) * l, ey = y0 + Math.sin(a) * l; if (ey > cy + 124) continue; const mx = x0 + Math.cos(a) * l * .62, my = y0 + Math.sin(a) * l * .62; c.beginPath(); c.moveTo(x0, y0); c.lineTo(mx - Math.sin(a) * w, my + Math.cos(a) * w); c.lineTo(ex, ey); c.lineTo(mx + Math.sin(a) * w, my - Math.cos(a) * w); c.closePath(); c.fill(); } c.strokeStyle = '#8a9a4c'; c.lineWidth = 5; c.beginPath(); c.moveTo(x0, cy + 126); c.lineTo(x0, y0); c.stroke(); });
  /* 27 · yuca y drácena: roseta de hojas de espada */
  celda(3, 6, (cx, cy) => { for (let k = 0; k < 80; k++) { const a = R() * TAU, l = 66 + R() * 50; hoja(cx, cy, a, l, 5 + R() * 2.5, pick(k < 30 ? ['#2f5a2a', '#386531'] : ['#4b7a3a', '#5c8b45', '#729c52']), k > 40 ? 'rgba(214,226,170,.35)' : null); } });
  /* fila 7 · rama de araucaria (arriba) y fronda de areca (abajo) */
  { let yc = 1792 + 64; c.save(); c.beginPath(); c.rect(0, 1794, 764, 124); c.clip(); for (let p = 0; p < 3; p++) for (let x = 8; x < 752; x += 6.5) for (const sd of [-1, 1]) { const u = x / 764, L = 58 * Math.pow(Math.sin(Math.PI * Math.min(1, .16 + u * .84)), .6) * (.8 + R() * .25), th = .95 + (R() - .5) * .3, ex = x + Math.cos(th) * L * .7, ey = yc + sd * Math.sin(th) * L; c.strokeStyle = pick([['#1e3f25', '#25492a'], ['#30592f', '#3a6637'], ['#4c7a42', '#5b8a4c']][p]); c.lineWidth = 5.4 - p * 1.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, yc); c.quadraticCurveTo(x + (ex - x) * .8, yc + (ey - yc) * .5, ex, ey); c.stroke(); } c.strokeStyle = '#4a3d2c'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, yc); c.lineTo(700, yc); c.stroke(); c.restore();
    yc = 1920 + 64; c.save(); c.beginPath(); c.rect(0, 1922, 764, 124); c.clip(); for (let x = 60; x < 756; x += 9) for (const sd of [-1, 1]) { const u = x / 768, L = 62 * Math.pow(Math.sin(Math.PI * Math.pow(u, .7)), .5), th = .86 + R() * .1, ex = x + Math.cos(th) * L, ey = yc + sd * Math.sin(th) * L; c.fillStyle = pick(['#4f8a30', '#5f9a38', '#74a942', '#8ab84c', '#a5bd4e']); c.beginPath(); c.moveTo(x - 3.6, yc); c.lineTo(x + 3.6, yc); c.lineTo(ex, ey); c.closePath(); c.fill(); } c.strokeStyle = '#c9b94e'; c.lineCap = 'round'; for (let s = 0; s < 20; s++) { c.lineWidth = lerp(9, 2, s / 19); c.beginPath(); c.moveTo(4 + s * 37.8, yc); c.lineTo(4 + (s + 1) * 37.8, yc); c.stroke(); } c.restore(); }
  /* los píxeles vacíos toman el color medio de su fila: sin eso, el filtrado mezcla la hoja con negro y le saca un borde oscuro */
  const im = c.getImageData(0, 0, 1024, 2048), D = im.data, BASE = [[52, 100, 38], [92, 138, 50], [120, 130, 60], [74, 122, 44]];
  for (let y = 0; y < 1024; y++) { const b = BASE[y >> 8]; for (let x = 0; x < 1024; x++) { const o = (y * 1024 + x) * 4; if (D[o + 3] < 10) { let q = b; if (y >> 8 === 2) q = x < 256 ? [236, 196, 30] : x < 512 ? [222, 140, 170] : [70, 118, 42]; D[o] = q[0]; D[o + 1] = q[1]; D[o + 2] = q[2]; D[o + 3] = 0; } } }
  for (let k = 16; k < 32; k++) { const x0 = (k & 3) * 256, y0 = (k >> 2) * 256; let r = 0, g = 0, b = 0, n = 0; for (let y = y0; y < y0 + 256; y += 2) for (let x = x0; x < x0 + 256; x += 2) { const o = (y * 1024 + x) * 4; if (D[o + 3] > 200) { r += D[o]; g += D[o + 1]; b += D[o + 2]; n++; } } n = n || 1;
    for (let y = y0; y < y0 + 256; y++) for (let x = x0; x < x0 + 256; x++) { const o = (y * 1024 + x) * 4; if (D[o + 3] < 10) { D[o] = r / n; D[o + 1] = g / n; D[o + 2] = b / n; D[o + 3] = 0; } } }
  const t = new THREE.DataTexture(new Uint8Array(D.buffer), 1024, 2048, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const lienzo = (w, h, f) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; f(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
/* corteza: gris parda, con grietas a lo largo y manchas de liquen; se repite en los dos sentidos */
const corteza = () => lienzo(256, 256, (c, w, h) => { const R = rng(91); c.fillStyle = '#a0957f'; c.fillRect(0, 0, w, h);
  for (let k = 0; k < 46; k++) { const x = R() * w, y = R() * h, rx = 8 + R() * 26, ry = 14 + R() * 44; c.fillStyle = R() < .5 ? 'rgba(168,166,146,.2)' : 'rgba(70,62,52,.2)'; for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { c.beginPath(); c.ellipse(x + ox, y + oy, rx, ry, 0, 0, TAU); c.fill(); } }
  for (let k = 0; k < 130; k++) { const x0 = R() * w, am = 2 + R() * 5, f = 1 + ((R() * 3) | 0), ph = R() * TAU, y0 = R() * h, l = 40 + R() * 150; c.strokeStyle = R() < .7 ? `rgba(58,48,38,${.22 + R() * .34})` : `rgba(206,198,178,${.14 + R() * .2})`; c.lineWidth = .8 + R() * 1.8;
    for (const ox of [-w, 0, w]) for (const oy of [-h, 0]) { c.beginPath(); for (let s = 0; s <= l; s += 6) { const y = y0 + s + oy, x = x0 + ox + Math.sin(y / h * TAU * f + ph) * am; if (s) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); } } });
/* estipe de palma: gris claro, con los anillos de las hojas caídas */
const estipe = () => lienzo(64, 128, (c, w, h) => { const R = rng(17); c.fillStyle = '#b4aea0'; c.fillRect(0, 0, w, h);
  for (let k = 0; k < 90; k++) { c.fillStyle = R() < .5 ? 'rgba(70,66,58,.12)' : 'rgba(210,206,190,.12)'; c.fillRect(R() * w, 0, 1 + R() * 2, h); }
  for (let y = 0; y < h; y += 32) { c.fillStyle = 'rgba(72,66,56,.4)'; c.fillRect(0, y, w, 2); c.fillStyle = 'rgba(226,220,204,.3)'; c.fillRect(0, y + 2, w, 3); c.fillStyle = 'rgba(80,74,64,.1)'; c.fillRect(0, y + 17, w, 1); } });

/* ───────── mallas ───────── */
class Mal { constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; } }
/* tubo a lo largo de una polilínea (y hacia arriba) con un radio en cada punto; o.perfil(ángulo, t) deforma la sección (bambas) */
function tubo(m, P, Rd, lados, tono, o) {
  const n = P.length, base = m.p.length / 3, ru = (o && o.ru) || 1, rv = (o && o.rv) || .45; let nx = 1, ny = 0, nz = .3, len = 0;
  for (let k = 0; k < n; k++) {
    const a = P[Math.max(0, k - 1)], b = P[Math.min(n - 1, k + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
    const d = nx * tx + ny * ty + nz * tz; nx -= d * tx; ny -= d * ty; nz -= d * tz; let nl = Math.hypot(nx, ny, nz); if (nl < 1e-4) { nx = ty; ny = -tx; nz = 0; nl = Math.hypot(nx, ny) || 1; } nx /= nl; ny /= nl; nz /= nl;
    const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx, t = k / (n - 1), col = typeof tono === 'function' ? tono(P[k], t) : tono;
    if (k) len += Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1], P[k][2] - P[k - 1][2]);
    for (let s = 0; s <= lados; s++) { const an = s / lados * TAU, ca = Math.cos(an), sa = Math.sin(an), rr = Rd[k] * (o && o.perfil ? o.perfil(an, t) : 1), ux = nx * ca + bx * sa, uy = ny * ca + by * sa, uz = nz * ca + bz * sa;
      m.p.push(P[k][0] + ux * rr, P[k][1] + uy * rr, P[k][2] + uz * rr); m.n.push(ux, uy, uz); m.u.push(s / lados * ru, len * rv); m.c.push(col[0], col[1], col[2]); }
  }
  for (let k = 0; k < n - 1; k++) for (let s = 0; s < lados; s++) { const a = base + k * (lados + 1) + s, b = a + lados + 1; m.i.push(a, a + 1, b, a + 1, b + 1, b); }
}
/* de a hasta b saliendo según d0: Bézier cuadrática con el punto de control a k · distancia a lo largo de d0 */
function arco(a, b, d0, k, n) { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), q = [a[0] + d0[0] * L * k, a[1] + d0[1] * L * k, a[2] + d0[2] * L * k], P = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; P.push([u * u * a[0] + 2 * u * t * q[0] + t * t * b[0], u * u * a[1] + 2 * u * t * q[1] + t * t * b[1], u * u * a[2] + 2 * u * t * q[2] + t * t * b[2]]); } return P; }
const unit = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
/* una tarjeta de follaje: cuadrado de lado s centrado en p, perpendicular a nr y girado g; la normal de cada vértice sale del centro de la copa C */
function tarjeta(m, p, nr, g, s, u0, v0, du, dv, C, col) {
  const hx = Math.abs(nr[1]) < .9 ? 0 : 1, hy = Math.abs(nr[1]) < .9 ? 1 : 0; let ax = hy * nr[2], ay = -hx * nr[2], az = hx * nr[1] - hy * nr[0]; const al = Math.hypot(ax, ay, az) || 1; ax /= al; ay /= al; az /= al;
  const bx = nr[1] * az - nr[2] * ay, by = nr[2] * ax - nr[0] * az, bz = nr[0] * ay - nr[1] * ax, cg = Math.cos(g) * s / 2, sg = Math.sin(g) * s / 2, e1 = [ax * cg + bx * sg, ay * cg + by * sg, az * cg + bz * sg], e2 = [-ax * sg + bx * cg, -ay * sg + by * cg, -az * sg + bz * cg], base = m.p.length / 3;
  for (const [a, b, uu, vv] of [[-1, -1, 0, 1], [1, -1, 1, 1], [1, 1, 1, 0], [-1, 1, 0, 0]]) { const x = p[0] + e1[0] * a + e2[0] * b, y = p[1] + e1[1] * a + e2[1] * b, z = p[2] + e1[2] * a + e2[2] * b, nn = unit([x - C[0], (y - C[1]) * 1.15 + s * .12, z - C[2]]);
    m.p.push(x, y, z); m.n.push(nn[0], nn[1], nn[2]); m.u.push(u0 + du * uu, v0 + dv * vv); m.c.push(col[0], col[1], col[2]); }
  m.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
}
const celdaUV = (S, R) => { const i = S.celdas[(R() * S.celdas.length) | 0]; const f = S.abs ? i >> 2 : S.fila; return [(i & 3) / 4 + .004, f / 8 + .002, .242, .121]; };

/* árbol de hoja ancha: tronco con su pie, una rama gruesa hacia cada masa de follaje, ramillas y las tarjetas */
function frondoso(S, seed, lod) {
  const R = rng(seed), mad = new Mal(), hoj = new Mal(), H = S.H, ht = H * S.tronco * (.9 + R() * .2), rt = S.rt * H, la = R() * TAU, lean = S.inclina * (.35 + R() * .65) * ht, top = [Math.cos(la) * lean, ht, Math.sin(la) * lean];
  const ph = R() * TAU, PT = [], RT = [], cz = S.corteza || [1, 1, 1], tonoT = (p, t) => { const s = .8 + .25 * smooth(0, .25, t) - .3 * smooth(.6, 1, p[1] / H); return [cz[0] * s, cz[1] * s, cz[2] * s]; };
  for (const t of [-.12, 0, .05, .13, .28, .5, .75, 1]) { const u = Math.max(0, t), wob = Math.sin(u * Math.PI) * S.sinuoso * H; PT.push([top[0] * u * u + Math.cos(la + 1.9) * wob, ht * t, top[2] * u * u + Math.sin(la + 1.9) * wob]); RT.push(rt * lerp(1, S.conico, u)); }
  tubo(mad, PT, RT, lod ? 6 : 10, tonoT, { ru: 2, rv: .4, perfil: (an, t) => { const u = clamp((t - .11) / .89, 0, 1), f = Math.pow(1 - u, 6); return 1 + S.raiz * f * (1 + S.bamba * 2.2 * Math.max(0, Math.cos(an * S.nb + ph))); } });
  const trunk = u => { const k = clamp(u, 0, 1) * 3 + 4, i = Math.min(6, Math.floor(k)), f = k - i, a = PT[i], b = PT[i + 1]; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]; };   /* de la mitad del tronco (u = 0) a la cruz (u = 1) */
  /* masas de follaje: una arriba y las demás en corona */
  const Wc = S.ancho * H / 2, y0 = S.copa0 * H, lob = [], nl = S.lobulos;
  { const r = Wc * S.rl * (S.plano ? 1 : 1.12); lob.push({ c: [top[0] * 1.2, H - r * S.achata * .96, top[2] * 1.2], r }); }
  for (let i = 0; i < nl - 1; i++) { const a = i / (nl - 1) * TAU + (R() - .5) * .6, r = Wc * S.rl * (.82 + R() * .3), rho = Math.max(.1, Wc - r * .92) * (.86 + R() * .16), yc = S.plano ? H - r * S.achata * (1.25 + R() * .5) : lerp(y0 + r * S.achata, H - r * S.achata * 1.5, R());
    lob.push({ c: [top[0] + Math.cos(a) * rho, yc, top[2] + Math.sin(a) * rho], r, a }); }
  const C = [top[0], lerp(y0, H, S.plano ? .1 : .3), top[2]], Rc = Math.hypot(Wc, (H - C[1]));
  /* ramas */
  lob.forEach((L, i) => { const s = trunk(1 - R() * S.escal * 2), e = [L.c[0], L.c[1] - L.r * S.achata * .3, L.c[2]], ox = e[0] - s[0], oz = e[2] - s[2], ol = Math.hypot(ox, oz) || 1, d0 = unit([ox / ol * S.abre, 1, oz / ol * S.abre]);
    const NB = lod ? 3 : 5, P = arco(s, e, i ? d0 : [0, 1, 0], .55, NB), r0 = rt * S.conico * (i ? .5 + R() * .14 : .66), Rr = P.map((q, k) => r0 * lerp(1, .26, k / NB)), tn = p => { const sh = .92 - .42 * smooth(.3, 1, (p[1] - y0) / (H - y0)); return [cz[0] * sh, cz[1] * sh, cz[2] * sh]; };
    tubo(mad, P, Rr, lod ? 4 : 6, tn, { ru: 1, rv: .5 });
    if (!lod) for (let k = 0; k < 3; k++) { const f = .45 + k * .22, i0 = Math.min(4, Math.floor(f * 5)), g = f * 5 - i0, a = [lerp(P[i0][0], P[i0 + 1][0], g), lerp(P[i0][1], P[i0 + 1][1], g), lerp(P[i0][2], P[i0 + 1][2], g)], an = R() * TAU, up = .15 + R() * .75, dd = [Math.cos(an) * Math.sqrt(1 - up * up), up, Math.sin(an) * Math.sqrt(1 - up * up)], b = [L.c[0] + dd[0] * L.r * .8, L.c[1] + dd[1] * L.r * S.achata * .8, L.c[2] + dd[2] * L.r * .8];
      const Q = arco(a, b, unit([dd[0], dd[1] + .6, dd[2]]), .5, 3), rq = r0 * .3; tubo(mad, Q, Q.map((q, j) => rq * lerp(1, .2, j / 3)), 4, tn, { ru: 1, rv: .6 }); } });
  /* follaje */
  let ext = 0; const tam = S.tam * H / 12 * (lod ? 1.5 : 1), nt = lod ? Math.max(4, Math.round(S.tarj * .42)) : S.tarj;   /* de lejos: menos tarjetas y más grandes, la misma copa */
  for (const L of lob) for (let j = 0; j < nt; j++) {
    let dx, dy, dz, l; do { dx = R() * 2 - 1; dy = R() * 2 - 1; dz = R() * 2 - 1; l = Math.hypot(dx, dy, dz); } while (l > 1 || l < .2 || dy / l < S.bajo); dx /= l; dy /= l; dz /= l;
    const dentro = R() < S.dentro, rad = dentro ? .25 + R() * .4 : .74 + R() * .3, p = [L.c[0] + dx * L.r * rad, L.c[1] + dy * L.r * S.achata * rad, L.c[2] + dz * L.r * rad], nr = unit([dx + (R() - .5) * 1.5, dy + (R() - .5) * 1.5 + .25, dz + (R() - .5) * 1.5]);
    const f = clamp(Math.hypot(p[0] - C[0], p[1] - C[1], p[2] - C[2]) / Rc, 0, 1), sh = lerp(.5, 1.04, smooth(.3, .95, f)) * lerp(.72, 1.08, clamp((p[1] - y0) / (H - y0), 0, 1)) * (dentro ? .8 : 1) * (.93 + R() * .14), uv = celdaUV(S, R);
    tarjeta(hoj, p, nr, R() * TAU, tam * (.8 + R() * .45), uv[0], uv[1], uv[2], uv[3], C, [sh * (.95 + R() * .1), sh, sh * (.9 + R() * .14)]); ext = Math.max(ext, Math.hypot(p[0], p[2]) + tam * .3);
  }
  return { mad, hoj, ancho: ext * 2 };
}
/* palma: estipe anillado, capitel (la real) y las frondas en arco, las viejas caídas y las nuevas tiesas */
function palma(S, seed, lod) {
  if (S.macolla) {   /* areca: varias cañas del mismo pie, cada una con su penacho, abiertas hacia fuera */
    const R = rng(seed), mad = new Mal(), hoj = new Mal(), n = lod ? 4 : S.macolla; let ext = 0;
    for (let i = 0; i < n; i++) { const e = i ? .62 + R() * .34 : 1, a = i / n * TAU + R() * .8, d = i ? .12 + R() * .22 : 0, P = palma(Object.assign({}, S, { macolla: 0, H: S.H * e, rumbo: a, inclina: i ? S.inclina * (.5 + R()) : .03 }), seed + 31 * i + 1, lod);
      for (const [m, q] of [[mad, P.mad], [hoj, P.hoj]]) { const b = m.p.length / 3; for (let k = 0; k < q.p.length; k += 3) m.p.push(q.p[k] + Math.cos(a) * d, q.p[k + 1], q.p[k + 2] + Math.sin(a) * d); for (const v of q.n) m.n.push(v); for (const v of q.u) m.u.push(v); for (const v of q.c) m.c.push(v); for (const v of q.i) m.i.push(v + b); }
      ext = Math.max(ext, P.ancho * .5 + d + S.inclina * S.tronco * S.H * .5); }
    return { mad, hoj, ancho: ext * 2 }; }
  const R = rng(seed), mad = new Mal(), hoj = new Mal(), H = S.H, hT = H * S.tronco, r0 = S.rt * H, la0 = R() * TAU, la = S.rumbo != null ? S.rumbo : la0, lean = S.inclina * hT * (.4 + R() * .6), PT = [], RT = [];
  for (let k = -1; k <= 9; k++) { const t = Math.max(0, k / 9), y = k < 0 ? -.5 : hT * t; PT.push([Math.cos(la) * lean * t * t, y, Math.sin(la) * lean * t * t]); RT.push(r0 * S.perfil(t)); }
  const fu = S.fuste || [1, 1, 1]; tubo(mad, PT, RT, lod ? 5 : 9, (p, t) => { const s = .86 + .16 * t; return [s * fu[0], s * fu[1], s * .98 * fu[2]]; }, { ru: 2, rv: 1 });
  let O = PT[PT.length - 1];
  if (S.capitel) { const hc = S.capitel * H, P = [0, .3, .65, .9, 1].map(t => [O[0], O[1] + hc * t, O[2]]); tubo(mad, P, [1.12, 1.2, .98, .62, .3].map(k => r0 * k), lod ? 5 : 9, (p, t) => [.95 + .1 * t, 1.75 + .1 * t, .72], { ru: 1, rv: .02 }); O = [O[0], O[1] + hc * .9, O[2]]; }
  else { const P = [0, .5, 1].map(t => [O[0], O[1] + r0 * 3.4 * t, O[2]]); tubo(mad, P, [1.25, 1.5, .5].map(k => r0 * k), lod ? 5 : 8, [.62, .56, .44], { ru: 1, rv: .5 }); O = [O[0], O[1] + r0 * 2.4, O[2]]; }
  const L0 = S.largo * H, w0 = S.anchoF * H, v0 = (S.tira > 1 ? .875 + (S.tira - 2) * .0625 : .375 + S.tira * .0625) + .0015, dv = .0595, NS = lod ? 3 : 6, cae = S.cae * (lod ? 1.75 : 1); let ext = 0;
  for (let i = 0; i < S.nf; i++) {
    const az = i * 2.39996 + R() * .4, edad = Math.pow(i / (S.nf - 1), .85), e = lerp(1.38, S.abanico ? -.75 : S.plumosa ? -.35 : -.12, edad), L = L0 * (.84 + R() * .3) * (edad < .18 ? .72 : 1), ce = Math.cos(e), d = [ce * Math.cos(az), Math.sin(e), ce * Math.sin(az)], sh = lerp(1.06, .72, edad) * (.94 + R() * .12), col = [sh * (1 + .1 * (1 - edad)), sh, sh * .9];
    if (S.abanico) {   /* pecíolo y hoja en abanico: dos paños que se doblan por la mitad */
      const g = O.slice(), sx = -Math.sin(az), sz = Math.cos(az), w = w0 * (.85 + R() * .3), q1 = [g[0] + d[0] * L * .55, g[1] + d[1] * L * .55, g[2] + d[2] * L * .55], d2 = unit([d[0], d[1] - .35 - edad * .5, d[2]]), q2 = [q1[0] + d[0] * w * .5, q1[1] + d[1] * w * .5, q1[2] + d[2] * w * .5], q3 = [q2[0] + d2[0] * w * .5, q2[1] + d2[1] * w * .5, q2[2] + d2[2] * w * .5];
      if (!lod) tubo(mad, [g, q1], [r0 * .16, r0 * .1], 3, [.6, .78, .4], { ru: 1, rv: .5 });
      const base = hoj.p.length / 3, nn = unit([d[0] * .5, 1, d[2] * .5]); [[q1, 1], [q2, .5], [q3, 0]].forEach(([q, vv]) => { for (const sd of [-1, 1]) { hoj.p.push(q[0] + sx * w * .5 * sd, q[1], q[2] + sz * w * .5 * sd); hoj.n.push(nn[0], nn[1], nn[2]); hoj.u.push(.5 + .004 + .242 * (sd + 1) / 2, .752 + .108 * vv); hoj.c.push(col[0], col[1], col[2]); } });
      for (const k of [0, 2]) hoj.i.push(base + k, base + k + 1, base + k + 2, base + k + 1, base + k + 3, base + k + 2); ext = Math.max(ext, Math.hypot(q3[0], q3[2]) + w * .2); continue; }
    let p = O.slice(); const Pc = [p.slice()], Dd = [d.slice()];
    for (let k = 1; k <= NS; k++) { d[1] -= cae * (k / NS) * (.3 + .55 * edad + (S.plumosa ? .12 : 0)); const u = unit(d); d[0] = u[0]; d[1] = u[1]; d[2] = u[2]; p = [p[0] + d[0] * L / NS, p[1] + d[1] * L / NS, p[2] + d[2] * L / NS]; Pc.push(p.slice()); Dd.push(d.slice()); }
    const planos = S.plumosa && !lod ? [[1, 0, S.v], [.55, .8, .1]] : [[1, 0, S.v]];
    for (const [ks, kn, kv] of planos) { const base = hoj.p.length / 3;
      for (let k = 0; k <= NS; k++) { const q = Pc[k], dd = Dd[k], sl = Math.hypot(dd[2], dd[0]) || 1, sx = -dd[2] / sl, sz = dd[0] / sl, nx = -dd[1] * sz, ny = dd[0] * sz - dd[2] * sx, nz = dd[1] * sx, w = w0 * .5 * (.9 + .1 * Math.sin(k / NS * Math.PI));   /* s: de lado; n = s × d: hacia arriba */
        const nn = unit([nx + (q[0] - O[0]) * .12, ny + .35, nz + (q[2] - O[2]) * .12]), cl = k < 1 ? [col[0] * .8, col[1] * .8, col[2] * .8] : col;
        for (const sd of [-1, 0, 1]) { const a = Math.abs(sd); hoj.p.push(q[0] + (sx * ks + nx * kn) * w * sd - nx * w * kv * a, q[1] + ny * kn * w * sd - ny * w * kv * a, q[2] + (sz * ks + nz * kn) * w * sd - nz * w * kv * a); hoj.n.push(nn[0], nn[1], nn[2]); hoj.u.push(.004 + .742 * k / NS, v0 + dv * (sd + 1) / 2); hoj.c.push(cl[0], cl[1], cl[2]); } }
      for (let k = 0; k < NS; k++) for (let s = 0; s < 2; s++) { const a = base + k * 3 + s, b = a + 3; hoj.i.push(a, a + 1, b, a + 1, b + 1, b); } }
    ext = Math.max(ext, Math.hypot(p[0], p[2]));
  }
  return { mad, hoj, ancho: ext * 2 };
}
/* conífera: la araucaria, con sus pisos de ramas planas; el ciprés y el pino libro, un cono de ramillas apretadas */
function conifera(S, seed, lod) {
  const R = rng(seed), mad = new Mal(), hoj = new Mal(), H = S.H, r0 = S.rt * H, W2 = S.ancho * H / 2, la = R() * TAU, le = .012 * H, eje = t => [Math.cos(la) * le * t * t, H * t, Math.sin(la) * le * t * t]; let ext = 0;
  { const P = [], Q = []; for (const t of [-.03, 0, .04, .3, .65, .97]) { const u = Math.max(0, t), e = eje(u); P.push([e[0], H * t, e[2]]); Q.push(r0 * (t < .02 ? 1.45 : lerp(1.05, .12, u))); } tubo(mad, P, Q, lod ? 5 : 8, [.78, .72, .66], { ru: 1, rv: .5 }); }
  const radio = t => W2 * Math.pow(1 - t, S.afila) * (S.panza ? smooth(S.base - .02, S.base + S.panza, t) * .75 + .25 : 1);
  if (S.cono) { const n = lod ? Math.round(S.tarj * .42) : S.tarj, tam = S.tam * (lod ? 1.5 : 1);
    for (let i = 0; i < n; i++) { const u = (i + R()) / n, t = S.base + (1 - S.base) * (1 - Math.pow(1 - u, .7)) * .97, e = eje(t), a = i * 2.39996 + R() * .5, rr = Math.max(0, radio(t) - tam * .26) * (.82 + R() * .22), p = [e[0] + Math.cos(a) * rr, e[1], e[2] + Math.sin(a) * rr], s = tam * lerp(1, .62, t) * (.85 + R() * .3), sh = lerp(.7, 1.06, t) * (.9 + R() * .2);
      tarjeta(hoj, p, unit([Math.cos(a) + (R() - .5) * .9, .25 + (R() - .5) * .5, Math.sin(a) + (R() - .5) * .9]), (R() - .5) * .7, s, .004, .752, .242, .121, [e[0], e[1] - s * .4, e[2]], [sh * .97, sh, sh * .94]); ext = Math.max(ext, rr + s * .36); } }
  else { const np = lod ? Math.ceil(S.pisos * .7) : S.pisos, nr = lod ? 5 : S.ramas, v0 = .8765, dv = .0595;
    for (let k = 0; k <= np; k++) { const t = S.base + (.985 - S.base) * Math.pow(k / np, .92), e = eje(t), L = Math.max(.35, radio(t)) * (.92 + R() * .16), a0 = R() * TAU, up = lerp(-.06, .5, t), n = k === np ? 3 : nr;
      for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU + (R() - .5) * .16, ca = Math.cos(a), sa = Math.sin(a), l = L * (.9 + R() * .2), w = Math.min(l * .46, .085 * H) * (lod ? 1.2 : 1), sh = lerp(.72, 1.05, t) * (.92 + R() * .16);
        for (const kn of lod ? [0] : [0, 1]) { const base = hoj.p.length / 3; for (const f of [0, .5, 1]) { const y = e[1] + up * l * f - .1 * l * f * (1 - f) + (f === 1 ? .1 * l : 0), x = e[0] + ca * l * f, z = e[2] + sa * l * f, s2 = sh * lerp(.72, 1.06, f); for (const sd of [-1, 1]) { const h = w * .5 * sd; hoj.p.push(x - sa * h * (kn ? .35 : 1), y + (kn ? h * .8 : -.05 * w), z + ca * h * (kn ? .35 : 1)); const nn = unit([ca * f * .5, 1, sa * f * .5]); hoj.n.push(nn[0], nn[1], nn[2]); hoj.u.push(.004 + .72 * f, v0 + dv * (sd + 1) / 2); hoj.c.push(s2 * .95, s2, s2 * .95); } }
          for (const q of [0, 2]) hoj.i.push(base + q, base + q + 1, base + q + 2, base + q + 1, base + q + 3, base + q + 2); } ext = Math.max(ext, l); } } }
  return { mad, hoj, ancho: ext * 2 };
}
/* guadual: un manojo de cañas que nacen juntas y se arquean hacia fuera, con el plumero de hoja menuda de la mitad para arriba */
function guadua(S, seed, lod) {
  const R = rng(seed), mad = new Mal(), hoj = new Mal(), H = S.H, n = lod ? Math.ceil(S.canas * .6) : S.canas, NS = lod ? 3 : 6, nt = lod ? 3 : S.tarj, tam = S.tam * (lod ? 1.45 : 1), C = [0, H * .6, 0]; let ext = 0;
  for (let i = 0; i < n; i++) { const a = i / n * TAU + R() * .9, r0 = .1 + R() * .45, lean = (.16 + R() * .3) * H, h = H * (.7 + R() * .3), ca = Math.cos(a), sa = Math.sin(a), P = [], sh = .85 + R() * .25;
    for (let k = 0; k <= NS; k++) { const t = k / NS, d = r0 + lean * t * t * (1 + .5 * t); P.push([ca * d, k ? h * (t - .16 * t * t * t) : -.4, sa * d]); }
    tubo(mad, P, P.map((q, k) => S.rt * H * lerp(1, .3, k / NS)), lod ? 3 : 5, [.66 * sh, .95 * sh, .4 * sh], { ru: 1, rv: 1.2 });
    for (let j = 0; j < nt; j++) { const t = .4 + .6 * (j + R()) / nt, k = Math.min(NS - 1e-3, t * NS), i0 = Math.floor(k), g = k - i0, p = [lerp(P[i0][0], P[i0 + 1][0], g) + (R() - .5) * tam * .5, lerp(P[i0][1], P[i0 + 1][1], g) + (R() - .5) * tam * .3, lerp(P[i0][2], P[i0 + 1][2], g) + (R() - .5) * tam * .5];
      const nr = unit([ca + (R() - .5) * 1.4, .3 + R() * .6, sa + (R() - .5) * 1.4]), s2 = lerp(.7, 1.06, t) * (.92 + R() * .16), uv = celdaUV(S, R);
      tarjeta(hoj, p, nr, R() * TAU, tam * (.8 + R() * .4), uv[0], uv[1], uv[2], uv[3], C, [s2 * .97, s2, s2 * .9]); ext = Math.max(ext, Math.hypot(p[0], p[2]) + tam * .3); } }
  return { mad, hoj, ancho: ext * 2 };
}
/* mata de jardín: una sola masa a ras de suelo; las de pasto, con las hojas de pie */
function mata(S, seed) {
  const R = rng(seed), hoj = new Mal(), r = S.ancho * S.H / 2, C = [0, -r * .3, 0], tam = S.tam;
  for (let j = 0; j < S.tarj; j++) { const a = j / S.tarj * TAU + R() * .7, up = S.pasto ? .1 + R() * .15 : .25 + R() * .7, ch = Math.sqrt(1 - up * up), rad = S.pasto ? R() * .35 : .45 + R() * .4, p = [Math.cos(a) * r * rad * ch, S.pasto ? tam * .46 : S.H * S.achata * (.32 + up * .42 * rad + R() * .1), Math.sin(a) * r * rad * ch];
    const nr = S.pasto ? unit([Math.cos(a + 1.3), .12, Math.sin(a + 1.3)]) : unit([Math.cos(a) * ch + (R() - .5) * .9, up + (R() - .5) * .6, Math.sin(a) * ch + (R() - .5) * .9]), sh = (S.pasto ? .92 : lerp(.62, 1.05, up)) * (.9 + R() * .2);
    if (S.pasto) tarjeta(hoj, p, nr, (R() - .5) * .16, tam * (.85 + R() * .3), .754, .377, .242, .121, C, [sh, sh, sh * .9]);
    else { const uv = celdaUV(S, R); tarjeta(hoj, p, nr, R() * TAU, tam * (.85 + R() * .35), uv[0], uv[1], uv[2], uv[3], C, [sh * (.95 + R() * .1), sh, sh * (.9 + R() * .14)]); } }
  return { mad: new Mal(), hoj, ancho: r * 2 + tam * .5 };
}

/* ───────── siembra ─────────
   Todos los árboles con modelo se apuntan en ARB.B y, según lo lejos que quede cada uno de la cámara, se reparten en cada
   pasada entre tres dibujos: el modelo entero (cerca), el modelo aligerado (a media distancia: tronco y ramas con menos
   caras y la tercera parte de las tarjetas, más grandes) y la silueta de dos planos de veg.js (lejos). Así caben en 3D los
   del parque, los de las glorietas, los de las calles y los de cualquier otro parque sin dibujar a la vez más que los que
   rodean al tren. Cada variante de cada especie es una malla de instancias que se rellena con las que tocan. */
/* la silueta de veg.js que hace de cada especie a lo lejos (las flores y el pasto de los jardines no se ven desde allí) */
const LEJOS = { mango: 0, ficus: 0, saman: 0, almendro: 0, ceiba: 1, guayacan: 6, rosado: 7, yarumo: 7, real: 2, plumosa: 2, cera: 2, platano: 5, guadua: 3, arbusto: 4, matorral: 4, duranta: 4,
  acacia: 11, casco: 0, urapan: 0, tulipan: 0, reina: 0, gualanday: 0, tambor: 1, arrayan: 0, nogal: 1, yuca: 10, araucaria: 8, vela: 9, pino: 8, quency: 2, manila: 10, robelini: 10, areca: 10, abanico: 2 };
/* hasta dónde llega cada dibujo (m): modelo entero, modelo aligerado, silueta. Los del monte que queda entre las casas (MONTE) son muchos
   más y se miran como masa: su 3D llega menos lejos */
const ALCANCE = { c: [80, 240, 1500], f: [80, 240, 1500], p: [80, 260, 1500], g: [80, 240, 1500], m: [150, 150, 420] }, MONTE = { c: [46, 135, 1500], f: [46, 135, 1500], p: [46, 135, 1500], g: [46, 135, 1500], m: [60, 60, 420] };
const mt = new THREE.Matrix4(), qt = new THREE.Quaternion(), ax = new THREE.Vector3(0, 1, 0), ps = new THREE.Vector3(), sc = new THREE.Vector3();

/* un árbol: (x, y) del mapa, talla h (m), especie y, si hace falta, o = { ancho: tope de copa, dz: resalto sobre el suelo, z: cota fija, rot, tinte: [r, g, b], lejos: tinte de la silueta lejana } */
export function arbol(x, y, h, esp, o) { if (!ESP[esp]) return; if (ESP[esp].tipo !== 'm') { const k = kF(x, y); (FIJOS.get(k) || FIJOS.set(k, []).get(k)).push(x, y); } ARB.lista.push({ x, y, h, esp, o: o || null, ci: -1 }); }
/* ¿hay ya un árbol puesto a mano a menos de r metros (r ≤ 6)? lo pregunta veg.js, para no sembrar encima */
const FIJOS = new Map(), kF = (x, y) => Math.floor(x / 6) * 65536 + Math.floor(y / 6);
function hayFijo(x, y, r) { for (let a = -6; a <= 6; a += 6) for (let b = -6; b <= 6; b += 6) { const L = FIJOS.get(kF(x + a, y + b)); if (L) for (let k = 0; k < L.length; k += 2) if (Math.hypot(L[k] - x, L[k + 1] - y) < r) return true; } return false; }

/* lo que hay libre alrededor de un punto para una copa: el doble de la distancia a la fachada más cercana (y un metro que se le deja pisar) */
function copaLibre(x, y) {
  let d = 12; const li = clamp((x / CELL) | 0, 0, W.lx - 1), lj = clamp((y / CELL) | 0, 0, W.ly - 1), V = W.V;
  for (let j = Math.max(0, lj - 1); j <= Math.min(W.ly - 1, lj + 1); j++) for (let i = Math.max(0, li - 1); i <= Math.min(W.lx - 1, li + 1); i++) { const lc = j * W.lx + i;
    for (let k = W.bStart[lc]; k < W.bStart[lc + 1]; k++) { const b = W.bIdx[k], rr = W.bR[b] + d; if (Math.abs(x - W.bCx[b]) > rr || Math.abs(y - W.bCy[b]) > rr) continue; if (inPoly(b, x, y)) return 2.6;
      const n = W.bN[b], o = W.bOff[b] * 2; for (let p = 0, q = n - 1; p < n; q = p++) { const x0 = V[o + q * 2], y0 = V[o + q * 2 + 1], sx = V[o + p * 2] - x0, sy = V[o + p * 2 + 1] - y0, t = clamp(((x - x0) * sx + (y - y0) * sy) / (sx * sx + sy * sy || 1), 0, 1), e = Math.hypot(x0 + sx * t - x, y0 + sy * t - y); if (e < d) d = e; } } }
  return Math.max(2.6, (d + 1) * 2);
}
/* árboles del mapa y de la siembra de veg.js en la ciudad (ci: la celda de 240 m que los trae): la silueta que les tocaba (sp),
   la talla y el sitio deciden la especie. monte: los silvestres de los solares y cañadas, de alcance corto. */
function deSilueta(ci, x, y, z, sp, h, w, tr, tg, tb, ft, monte) {
  const r = hash2(x * .231 + 3.3, y * .417 + 8.1), lib = sp === 4 ? 99 : copaLibre(x, y), cabe = Math.min(w * 1.12, lib), dado = ft && ft.esp && ESP[ft.esp]; let esp;
  if (dado) esp = ft.esp;
  else if (sp === 0) esp = monte ? (r < .34 ? 'nogal' : r < .52 ? 'mango' : r < .68 ? 'urapan' : r < .84 && cabe > h * 1.2 ? 'saman' : 'acacia') : cualFrondoso(x, y, h, cabe > h * 1.2, z);   /* el samán solo donde puede abrir la sombrilla */
  else if (sp === 1) esp = r < .8 ? 'nogal' : 'ceiba';
  else if (sp === 2) esp = z > 1700 ? 'cera' : h > 17 ? 'plumosa' : h < 11 ? (r < .55 ? 'plumosa' : r < .75 ? 'quency' : 'real') : h < 15 && r < .3 ? 'plumosa' : 'real';
  else if (sp === 3) esp = 'guadua';
  else if (sp === 4) esp = tb < .7 ? 'duranta' : h > 1.5 ? 'matorral' : 'arbusto';
  else if (sp === 5) esp = 'platano';
  else if (sp === 6) esp = 'guayacan'; else if (sp === 7) esp = 'yarumo'; else return false;
  if (!dado) esp = porClima(esp, z);
  if (sp !== 4 && ESP[esp].tipo === 'f' && lib < 5.5) h = Math.min(h, Math.max(3.2, lib * 1.75));   /* pegado a una fachada no cabe un árbol grande: se queda pequeño, no se estira */
  ARB.lista.push({ x, y, h, esp, o: { z, ancho: sp === 4 ? w * 1.3 : cabe, copa: ft && ft.copa, alc: ft && ft.alc, monte }, ci });
  return true;
}
/* la celda se ha quedado lejos y veg.js la suelta: sus árboles se borran (si vuelve, se apuntan otra vez) */
function suelta(ci) { const B = ARB.B.get(ci); if (B) { ARB.total -= B.T.length; ARB.B.delete(ci); ARB.sucio = true; } if (ARB.lista.length) ARB.lista = ARB.lista.filter(a => a.ci !== ci); }

let mH, dH, mM, mP, dM;
const hueco = () => ({ gh: null, gm: null, ih: null, im: null, cap: 0, tri: 0, L: [] });
/* la malla de instancias de un nivel de una variante, con sitio para cap árboles */
function crea(gr, k, cap) {
  const N = gr.N[k], g = ARB.group; for (const m of [N.ih, N.im]) if (m) { g.remove(m); m.dispose(); }
  const una = (geo, mat, dep, sombra, nombre) => { const m = new THREE.InstancedMesh(geo, mat, cap); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    m.customDepthMaterial = dep; m.castShadow = sombra; m.receiveShadow = true; m.matrixAutoUpdate = false; m.frustumCulled = false; m.count = 0; m.visible = false; m.name = gr.esp + '-' + nombre + '-' + gr.v + (k ? '-lejos' : ''); g.add(m); return m; };
  const sombra = gr.S.tipo !== 'm'; N.ih = una(N.gh, mH, dH, sombra, 'hojas'); N.im = N.gm ? una(N.gm, gr.S.tipo === 'p' || gr.S.tipo === 'g' ? mP : mM, dM, sombra && !k, 'madera') : null; N.cap = cap;
}
/* la malla de las siluetas lejanas: los dos planos cruzados de veg.js, con su mismo material */
function creaLejos(cap) {
  const g = ARB.group; if (ARB.ml) { g.remove(ARB.ml); ARB.ml.geometry.dispose(); ARB.ml.dispose(); }
  const geo = VEG.geo.clone(), asp = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1); asp.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aSp', asp);
  const m = ARB.ml = new THREE.InstancedMesh(geo, VEG.mat, cap); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
  m.customDepthMaterial = VEG.dep; m.castShadow = true; m.receiveShadow = false; m.matrixAutoUpdate = false; m.frustumCulled = false; m.count = 0; m.visible = false; m.name = 'arboles-siluetas'; g.add(m); ARB.capL = cap;
}
/* alcorque: el cuadro de tierra con bordillo que se deja en el andén alrededor del tronco; rumbo: el de la calle */
const nA = new THREE.Vector3(), mA = new THREE.Matrix4(), qA = new THREE.Quaternion();
function alcorque(x, y, rumbo) { const e = .6, dx = (gz(x + e, y) - gz(x - e, y)) / (2 * e), dy = (gz(x, y + e) - gz(x, y - e)) / (2 * e); nA.set(-dx, 1, dy).normalize(); qt.setFromUnitVectors(ax, nA); qA.setFromAxisAngle(ax, rumbo); qt.multiply(qA); ps.set(x, gz(x, y) + .17, -y); sc.set(1, 1, 1); mA.compose(ps, qt, sc); return new Float32Array(mA.elements); }
const texAlcorque = () => lienzo(64, 64, (c, w, h) => { const R = rng(5); c.fillStyle = '#a9a498'; c.fillRect(0, 0, w, h); c.fillStyle = '#7d786d'; c.fillRect(6, 6, w - 12, h - 12); c.fillStyle = '#4d3c2b'; c.fillRect(8, 8, w - 16, h - 16);
  for (let k = 0; k < 260; k++) { c.fillStyle = R() < .3 ? '#5f7a34' : R() < .5 ? '#3a2c1f' : '#6a543c'; c.fillRect(8 + R() * (w - 19), 8 + R() * (h - 19), 1 + R() * 2, 1 + R() * 2); } });
function creaAlc(cap) { const g = ARB.group; let geo, mat; if (ARB.ma) { geo = ARB.ma.geometry; mat = ARB.ma.material; g.remove(ARB.ma); ARB.ma.dispose(); } else { geo = new THREE.PlaneGeometry(1.15, 1.15); geo.rotateX(-Math.PI / 2); mat = new THREE.MeshLambertMaterial({ map: texAlcorque(), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); }
  const m = ARB.ma = new THREE.InstancedMesh(geo, mat, cap); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.receiveShadow = true; m.matrixAutoUpdate = false; m.frustumCulled = false; m.count = 0; m.name = 'alcorques'; g.add(m); ARB.capA = cap; }
/* pasa un árbol de la lista de espera a su celda de ARB.B: su matriz, su tinte y la silueta que lo sustituye a lo lejos */
function alta(a) {
  const S = ESP[a.esp], o = a.o || {}, v = Math.floor(hash2(a.x * .37 + 1.7, a.y * .53 + 4.1) * S.var) % S.var, gr = ARB.grupos.get(a.esp + v), A = (o.monte ? MONTE : ALCANCE)[S.tipo];
  const s = a.h / S.H, r1 = hash2(a.x * .7, a.y * .3), r2 = hash2(a.x * .19 + 2.2, a.y * .83 + 7.1), r3 = hash2(a.x * .41 + 9.1, a.y * .27 + 1.3); let sx = s * (.92 + r2 * .16); if (o.ancho && gr.ancho * sx > o.ancho) sx = Math.max(s * .45, o.ancho / gr.ancho);
  if (o.copa) sx = clamp(o.copa / gr.ancho, s * .62, s * 1.55); if (o.ancho && gr.ancho * sx > o.ancho) sx = Math.max(s * .45, o.ancho / gr.ancho);
  const z = (o.z != null ? o.z : gz(a.x, a.y) - .12) + (o.dz || 0), t = o.tinte || S.tinte, b = .88 + r3 * .2;
  ps.set(a.x, z, -a.y); qt.setFromAxisAngle(ax, o.rot != null ? o.rot : r1 * TAU); sc.set(sx, s, sx); mt.compose(ps, qt, sc);
  const T = { x: a.x, y: a.y, z: z + a.h * .6, gr, m: new Float32Array(mt.elements), c: [Math.min(1.6, t[0] * b * (.95 + r2 * .1)), Math.min(1.6, t[1] * b), Math.min(1.6, t[2] * b * (.92 + r1 * .16))], cw: .9 + r3 * .2,
    d0: A[0] * A[0], d1: A[1] * A[1], ds: A[2] * A[2], mon: o.monte ? 1 : 0, alc: o.alc ? alcorque(a.x, a.y, o.alc) : null, sp: -1, ms: null, cs: null };
  const sp = LEJOS[a.esp];
  if (sp != null && a.h >= .8) { const w = gr.ancho * sx * (S.tipo === 'p' ? .8 : 1.04), k = o.lejos ? o.lejos : a.esp === 'rosado' ? [1, .62, .78] : a.esp === 'guayacan' ? [1, 1, 1] : t;
    qt.setFromAxisAngle(ax, r1 * 3.14); sc.set(w, a.h, w); mt.compose(ps, qt, sc); T.sp = sp; T.ms = new Float32Array(mt.elements); T.cs = [Math.min(1, k[0] * b), Math.min(1, k[1] * b), Math.min(1, k[2] * b)]; }
  let B = ARB.B.get(a.ci); if (!B) { const ca = a.ci % W.gx, cb = (a.ci / W.gx) | 0; ARB.B.set(a.ci, B = { x: (ca + .5) * CHUNK, y: (cb + .5) * CHUNK, fijo: a.ci < 0, T: [] }); }
  B.T.push(T); ARB.total++;
}

export function buildArboles() {
  if (ARB.ready) return;
  const map = atlas(), viento = hojas => sh => { sh.uniforms.uTime = VEG.uni.uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n { float ph = instanceMatrix[3].x * .37 + instanceMatrix[3].z * .23, kk = position.y * position.y * .0009; transformed.x += sin(uTime * 1.1 + ph) * kk; transformed.z += cos(uTime * .9 + ph * 1.3) * kk * .8;'
        + (hojas ? ' float ff = uTime * 2.1 + position.x * .45 + position.z * .37 + ph; transformed.x += sin(ff) * .03; transformed.y += cos(ff * 1.3) * .025;' : '') + ' }\n#endif');
    /* las tarjetas se ven por las dos caras con la misma luz: se deshace la vuelta que three le da a la normal en la cara de atrás */
    if (hojas) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\n normal *= faceDirection;\n#endif');
    /* a la sombra de su propia copa el árbol solo recibe la luz del cielo, y este material no lleva la del entorno como los edificios:
       se le sube esa parte para que troncos y hojas en sombra no queden negros (de noche baja sola, con el cielo) */
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse *= ' + (hojas ? '1.55' : '2.1') + ';'); };
  mH = ARB.mH = new THREE.MeshLambertMaterial({ map, alphaTest: .4, side: THREE.DoubleSide, vertexColors: true, alphaToCoverage: true }); mH.onBeforeCompile = viento(true);
  dH = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .4, side: THREE.DoubleSide }); dH.onBeforeCompile = viento(true);
  mM = new THREE.MeshLambertMaterial({ map: corteza(), vertexColors: true }); mM.onBeforeCompile = viento(false);
  mP = new THREE.MeshLambertMaterial({ map: estipe(), vertexColors: true }); mP.onBeforeCompile = viento(false);
  dM = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dM.onBeforeCompile = viento(false);
  const g = ARB.group = new THREE.Group(); g.name = 'arboles-3d';
  /* los modelos: cada variante de cada especie, entera y aligerada (las matas, que son cuatro tarjetas, solo enteras) */
  for (const esp of ESPECIES) { const S = ESP[esp]; let sd0 = 7; for (const ch of esp) sd0 = (sd0 * 31 + ch.charCodeAt(0)) | 0;
    for (let v = 0; v < S.var; v++) { const sd = sd0 + v * 977, gr = { S, esp, v, ancho: 1, N: [hueco(), S.tipo === 'm' ? null : hueco()] };
      gr.N.forEach((N, k) => { if (!N) return; const mod = S.tipo === 'p' ? palma(S, sd, k) : S.tipo === 'm' ? mata(S, sd) : S.tipo === 'g' ? guadua(S, sd, k) : S.tipo === 'c' ? conifera(S, sd, k) : frondoso(S, sd, k); N.gh = mod.hoj.geo(); N.gm = mod.mad.i.length ? mod.mad.geo() : null; N.tri = (N.gh.index.count + (N.gm ? N.gm.index.count : 0)) / 3; if (!k) gr.ancho = mod.ancho; });
      ARB.grupos.set(esp + v, gr); } }
  VEG.group.parent.add(g); VEG.a3 = deSilueta; VEG.b3 = suelta; VEG.fijo = hayFijo; ARB.ready = true;
}

/* reparto: se rehace cuando la cámara se ha movido unos metros o hay árboles nuevos */
export function updateArboles(cam) {
  if (!ARB.ready) return;
  if (ARB.lista.length) { for (const a of ARB.lista) alta(a); ARB.lista.length = 0; ARB.sucio = true; }
  const cx = cam.position.x, cy = -cam.position.z, cz = cam.position.y;
  if (!ARB.sucio && Math.abs(cx - ARB.cx) + Math.abs(cy - ARB.cy) + Math.abs(cz - ARB.cz) < 9) return;
  ARB.cx = cx; ARB.cy = cy; ARB.cz = cz; ARB.sucio = false;
  for (const gr of ARB.grupos.values()) for (const N of gr.N) if (N) N.L.length = 0;
  const far = ARB.far, K1 = ARB.k * ARB.k * ARB.max * ARB.max, K2 = K1 * ARB.km * ARB.km, alc = ARB.alc; far.length = alc.length = 0;
  for (const B of ARB.B.values()) { if (!B.fijo && (Math.abs(B.x - cx) > 1680 || Math.abs(B.y - cy) > 1680)) continue;
    for (const t of B.T) { const dx = t.x - cx, dy = t.y - cy, dz = t.z - cz, d2 = dx * dx + dy * dy + dz * dz, K = t.mon ? K2 : K1; if (t.alc && d2 < 8100) alc.push(t.alc);
      if (d2 < t.d0 * K) t.gr.N[0].L.push(t); else if (d2 < t.d1 * K) t.gr.N[1].L.push(t); else if (t.ms && d2 < t.ds) far.push(t); } }
  let n3 = 0, tri = 0;
  for (const gr of ARB.grupos.values()) for (let k = 0; k < 2; k++) { const N = gr.N[k]; if (!N) continue; const n = N.L.length;
    if (!n) { if (N.ih) { N.ih.visible = false; if (N.im) N.im.visible = false; } continue; }
    if (n > N.cap) crea(gr, k, Math.max(16, 2 ** Math.ceil(Math.log2(n * 1.25))));
    const A = N.ih.instanceMatrix.array, C = N.ih.instanceColor.array, B = N.im && N.im.instanceMatrix.array, D = N.im && N.im.instanceColor.array;
    for (let i = 0; i < n; i++) { const t = N.L[i]; A.set(t.m, i * 16); C[i * 3] = t.c[0]; C[i * 3 + 1] = t.c[1]; C[i * 3 + 2] = t.c[2]; if (B) { B.set(t.m, i * 16); D[i * 3] = D[i * 3 + 1] = D[i * 3 + 2] = t.cw; } }
    for (const m of [N.ih, N.im]) if (m) { m.count = n; m.visible = true; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
    n3 += n; tri += n * N.tri; }
  { const n = far.length; if (n > ARB.capL) creaLejos(Math.max(64, 2 ** Math.ceil(Math.log2(n * 1.25))));
    const m = ARB.ml; if (m) { if (n) { const A = m.instanceMatrix.array, C = m.instanceColor.array, P = m.geometry.attributes.aSp;
        for (let i = 0; i < n; i++) { const t = far[i]; A.set(t.ms, i * 16); C[i * 3] = t.cs[0]; C[i * 3 + 1] = t.cs[1]; C[i * 3 + 2] = t.cs[2]; P.array[i] = t.sp; }
        m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; P.needsUpdate = true; } m.count = n; m.visible = n > 0; } }
  { const n = alc.length; if (n > ARB.capA) creaAlc(Math.max(64, 2 ** Math.ceil(Math.log2(n * 1.25)))); const m = ARB.ma; if (m) { for (let i = 0; i < n; i++) m.instanceMatrix.array.set(alc[i], i * 16); m.instanceMatrix.needsUpdate = true; m.count = n; m.visible = n > 0; } }
  ARB.n = n3; ARB.tri = tri; ARB.nl = far.length;
  /* tope de triángulos: en una arboleda muy espesa se acerca el alcance del 3D —primero el del monte, luego el de todos— y se devuelve cuando afloja */
  if (tri > ARB.tope) { if (ARB.km > .45) { ARB.km = Math.max(.45, ARB.km * .9); ARB.sucio = true; } else if (ARB.k > .5) { ARB.k = Math.max(.5, ARB.k * .92); ARB.sucio = true; } }
  else if (tri < ARB.tope * .6) { if (ARB.k < 1) { ARB.k = Math.min(1, ARB.k * 1.04); ARB.sucio = true; } else if (ARB.km < 1) { ARB.km = Math.min(1, ARB.km * 1.05); ARB.sucio = true; } }
}
