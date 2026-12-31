/* Bosques de Santa Helena 2 (avenida de las Américas n.º 53-20, Pereira): conjunto cerrado de casas blancas de dos pisos y altillo, en hileras de espalda
   con espalda sobre callecitas peatonales de losas, entre el edificio de la CARDER y el bloque de apartamentos de la entrada.

   De dónde sale cada cosa:
   · las calles y la entrada, de OpenStreetMap; las manzanas, el club, la piscina, la cancha y los parqueaderos, de la foto aérea (Esri);
   · la portería con su letrero, las casas (hastial con tres filas de ventanas, buhardilla triangular, tejadillo sobre la puerta), los cobertizos de los carros
     en las puntas de las hileras, los faroles, las rejas y la piscina, de Street View (2026) y de las fotos públicas de su ficha en Google Maps (2018-2024).
   Aproximado: las casas salen de cuatro fachadas que se turnan; la barrera, el muro del fondo y el salón por dentro no se ven en las fotos; el relieve se empareja
   en un plano que sube al oriente, como lo muestran la aérea y el barranco de la avenida.
   El borde del mapa (x = 0) parte el conjunto: el suelo lo ponen americas.js y americasoeste.js, que llaman a sueloSH(). */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, M as META, gz } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { Buf, drape } from './victoria.js';
import { Mascara, rnd, dentro, dlinea, centro, techos } from './bloques.js';
import { arbol, ARB } from './arboles.js';
import { caja, barra, tubo, rgb } from './calle.js';
import { poner } from './carros.js';

export const SHEL = { ready: false, listo: false, group: null, casas: 0, tri: 0 };
const sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, l]; };

/* ───────── el plano ───────── */
/* contorno emparejado del conjunto, el lote de los apartamentos de la entrada y el club */
export const PLAT = [[-64, 2771], [-30, 2761], [0, 2755], [60, 2743], [92, 2735], [122, 2727], [140, 2723], [150, 2745], [161, 2776], [193, 2858], [148, 2880], [118, 2893], [90, 2910], [58, 2923], [43, 2918], [17, 2858], [12, 2853], [-4, 2830], [-20, 2825], [-42, 2823], [-60, 2808]];
const LOTE = [[-150, 2757], [-79, 2757], [-79, 2803], [-150, 2803]], CLUB = [[1, 2828], [12, 2853], [28, 2850], [53, 2838], [49.5, 2818], [43, 2810.5], [15, 2818]], ZC = 1331.7;
/* calles: media anchura y puntos. La primera es la entrada, con su cota por punto (null: la del plano) */
const ENTRA = [[-146, 2758], [-146, 2771], [-144, 2796], [-81, 2796], [-74, 2803], [-64, 2810], [-43, 2819], [-23, 2818]];
const CALLES = [[3.3, ENTRA], [3.4, [[-23, 2818], [8, 2810], [39, 2803], [68, 2796], [100, 2789], [140, 2780]]], [2.5, [[-64, 2777], [-61, 2791], [-57, 2803]]],
  [2.6, [[-33, 2766], [-22, 2817]]], [2.6, [[-3.5, 2760], [8, 2810]]], [2.6, [[27, 2753], [39, 2803]]], [2.6, [[57, 2747], [69, 2796]]], [2.6, [[88, 2740], [100, 2789]]], [2.6, [[118, 2731], [140, 2780], [173, 2860]]],
  [2.6, [[33, 2851], [60, 2915]]], [2.6, [[45, 2802], [60, 2840], [89, 2902]]], [2.6, [[77, 2794], [117, 2887]]], [2.6, [[107, 2787], [146, 2875]]], [2.4, [[60, 2840], [33, 2851]]]];
/* manzanas: eje de abajo arriba, columnas (2: espalda con espalda; 1 y -1: una sola, con frente al oriente o al occidente), fondo de la casa y cobertizos abajo y arriba */
const MANZANAS = [[[-49.5, 2768], [-40.5, 2805], 2, 10.2, 0, 1], [[-18, 2764], [-7.5, 2806], 2, 10.2, 1, 1], [[11.5, 2756], [22.8, 2801], 2, 10.2, 1, 1], [[42, 2750], [53.5, 2796], 2, 10.2, 1, 1], [[72.5, 2743], [84, 2789], 2, 10.2, 1, 1], [[103, 2736], [115, 2781], 2, 10.2, 1, 1],
  [[128.5, 2733], [150, 2782], -1, 10, 1, 1], [[153, 2789], [182.5, 2859], -1, 10, 1, 0], [[27, 2857], [51.5, 2915], 1, 9.8, 0, 0], [[50, 2851], [76, 2911], 2, 9.6, 1, 0], [[66, 2809], [104, 2895], 2, 9.6, 1, 0], [[96, 2799], [133, 2883], 2, 9.6, 1, 0], [[126.5, 2792], [162, 2869], 2, 9.6, 1, 0]];
const COB = 4.8, PATIO = 1.8;

/* ───────── el suelo ───────── */
const plano = (x, y) => Math.min(1339.2, (x < 0 ? 1330.4 + .065 * x : 1330.4 + .056 * x) + .008 * (y - 2790));
const caj = P => [Math.min(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[0])), Math.max(...P.map(p => p[1]))], BP = caj(PLAT);
const peso = (x, y, P, b) => (dentro(x, y, P) ? 1 : 1 - sm(dlinea(x, y, P, true) / b));
function enLinea(x, y, L) { let r = null, d0 = 1e9, s0 = 0; for (let i = 0; i + 1 < L.length; i++) { const a = L[i], b = L[i + 1], [dx, dy, l] = dir(a, b), t = clamp((x - a[0]) * dx + (y - a[1]) * dy, 0, l), d = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); if (d < d0) { d0 = d; r = s0 + t; } s0 += l; } return [r, d0]; }
/* zav(x): cota de la calzada norte de la avenida. Devuelve la cota del suelo ya emparejado */
export function sueloSH(x, y, z, zav) {
  if (x < -166 || x > 212 || y < 2706 || y > 2942) return z;
  const wl = x < -60 ? peso(x, y, LOTE, 8) : 0; if (wl > 0) z = lerp(z, zav(clamp(x, -150, -79)) + .1 + Math.max(0, y - 2768) * .02, wl);
  if (x > BP[0] - 13) { const w = peso(x, y, PLAT, 12); if (w > 0) z = lerp(z, plano(x, y), w); }
  if (x > -9 && x < 63 && y > 2801 && y < 2863) z = lerp(z, ZC, peso(x, y, CLUB, 9));
  if (x < -14 && y > 2790) { const [s, d] = enLinea(x, y, ENTRA), s0 = 13 + 25.1 + 63; if (d < 11 && s > s0 - 6) { const za = zav(-81) + .1 + 28 * .02, zb = plano(-23, 2818), t = clamp((s - s0) / 62, 0, 1); z = lerp(z, lerp(za, zb, t * .7 + sm(t) * .3), 1 - sm((d - 4) / 7)); } }
  return z;
}
export const enCalleSH = (x, y, m) => { if (x < -152 || x > 182 || y < 2726 || y > 2920) return false; for (const [h, L] of CALLES) for (let i = 0; i + 1 < L.length; i++) { const a = L[i], b = L[i + 1]; if (x < Math.min(a[0], b[0]) - 6 || x > Math.max(a[0], b[0]) + 6) continue; if (dlinea(x, y, [a, b]) < h + (m || 0)) return true; } return false; };
/* calles del mapa que aquí se vuelven a tender (al occidente de x = 0) */
export const VIAS_SH = [76225143, 76226075, 76225896, 1011966918, 76224994, 1156510335, 1011711885];

/* ───────── las casas ───────── */
function reparte() { const C = [], K = []; MANZANAS.forEach(([p, q, col, D, ca, cb], m) => { const [tx, ty, L] = dir(p, q), nx = ty, ny = -tx, u0 = ca ? COB : 0, u1 = L - (cb ? COB : 0), n = Math.round((u1 - u0) / 7.1), w = (u1 - u0) / n;
  for (const s of col === 2 ? [1, -1] : [col]) { const o = col === 2 ? s * (PATIO / 2 + D) : s * D / 2, e = [tx * s, ty * s], base = u => [p[0] + tx * u + nx * o, p[1] + ty * u + ny * o];
    for (let i = 0; i < n; i++) { const a = base(s > 0 ? u0 + i * w : u0 + (i + 1) * w); C.push({ a, e, w, D, m, i, n, s, ini: i === 0, fin: i === n - 1 }); }
    for (const [hay, u, f] of [[ca, u0, -1], [cb, u1, 1]]) if (hay) K.push({ p: [p[0] + tx * u, p[1] + ty * u], t: [tx * f, ty * f], n: [nx, ny], o0: Math.min(o, o - s * D), D }); } }); return { C, K }; }

export function prepSantaHelena() {
  const m = new Mascara(0, 2715, 205, 2935, 2); m.poli(PLAT, 2); m.aplica();
  ARB.lista = ARB.lista.filter(a => !(a.x > -70 && a.x < 200 && a.y > 2715 && a.y < 2930 && (dentro(a.x, a.y, PLAT) || dlinea(a.x, a.y, PLAT, true) < 1.5)));
  if (META.labels && !META.labels.some(l => l[0] === 'Bosques de Santa Helena 2')) META.labels.push(['Bosques de Santa Helena 2', 62, 2822, 2]);
  siembra(); SHEL.listo = true;
}
function siembra() {
  const R = rnd(531), pon = (x, y, h, e) => { if (!enCalleSH(x, y, .3)) arbol(x, y, h, e, { z: gz(x, y) + .02 }); };
  /* portería: arecas detrás del letrero, flores y seto de duranta en el borde de la isleta */
  for (const [x, y, h] of [[-155.2, 2766.6, 7.4], [-153.6, 2767.6, 8.2], [-160.8, 2767.4, 7]]) pon(x, y, h, 'plumosa'); for (const [x, y] of [[-155.6, 2759.6], [-160.8, 2759.8]]) pon(x, y, 4.6, 'areca');
  for (let k = 0; k <= 10; k++) { const a = -2 + k * .31; arbol(-152.6 + Math.cos(a) * 2.7, 2762.4 + Math.sin(a) * 4.6, .75, 'duranta', { z: gz(-152, 2762) + .1 }); } for (let k = 0; k < 7; k++) arbol(-151.7 + (k % 2) * .5, 2759.6 + k * .95, .5, k % 3 ? 'flor' : 'mata', { z: gz(-152, 2762) + .15 });
  /* prados de la calle principal y orilla de la subida */
  for (const [x, y, h, e] of [[52, 2807.5, 7, 'plumosa'], [56, 2806, 7.8, 'plumosa'], [72, 2801.5, 4.2, 'areca'], [88, 2797.5, 4.6, 'areca'], [118, 2791, 7, 'plumosa'], [-14, 2824, 8, 'real'], [-32, 2824.6, 9, 'real'], [-50, 2822, 8.4, 'real'], [-68, 2813.6, 8, 'real'], [-10, 2812.6, 4.2, 'areca'], [-15, 2813.4, 5, 'plumosa'], [12, 2816, 4.4, 'areca'], [44.5, 2842.6, 5, 'areca'], [48.6, 2840, 6.4, 'plumosa'], [52, 2841.6, 6.8, 'plumosa'], [38, 2847.4, 5, 'areca'], [42, 2846.2, 3.4, 'ficus'], [22, 2843.8, 4, 'areca'], [-2, 2824, 4.6, 'mango']]) pon(x, y, h, e);
  for (let x = 50; x < 76; x += 1.5) arbol(x + .4, 2801.9 - (x - 50) * .23, .7, 'duranta', { z: gz(x, 2801) });
  /* barranco de la avenida: palmas y arbolitos sueltos */
  for (let x = -52; x < 136; x += 13 + R() * 6) { const [px, py] = [x, (x < 0 ? 2757 - x * .2 : 2752 - x * .2) - 6]; arbol(px, py, R() < .5 ? 2 + R() : 4 + R() * 2, R() < .5 ? 'arbusto' : 'robelini', { z: gz(px, py) }); }
  /* fondo: el monte de la quebrada El Rosal pega contra la última hilera */
  const N = [[16, 2862], [40, 2921], [58, 2927], [92, 2914], [120, 2897], [150, 2884], [190, 2864]]; for (let i = 0; i + 1 < N.length; i++) { const [dx, dy, l] = dir(N[i], N[i + 1]); for (let u = 0; u < l; u += 4.4) for (const f of [2.4, 7.5]) arbol(N[i][0] + dx * u - dy * f + R() * 2, N[i][1] + dy * u + dx * f + R() * 2, f > 5 ? 10 + R() * 4 : 7 + R() * 4, ['guadua', 'guadua', 'yarumo', 'casco', 'matorral'][(R() * 5) | 0]); }
}

/* ───────── los dibujos: fachadas, hastial, letreros ───────── */
const A = 2048, PX = 100, ZONA = { f0: [0, 0, 720, 560], f1: [720, 0, 720, 560], f2: [0, 560, 720, 560], f3: [720, 560, 720, 560], has: [0, 1124, 1000, 840], tra: [1004, 1124, 720, 560], let: [1448, 0, 592, 300], avi: [1448, 308, 440, 280], ban: [1448, 600, 592, 260], club: [1004, 1700, 1040, 300] };
function atlasSH() {
  const cv = document.createElement('canvas'), ce = document.createElement('canvas'); cv.width = cv.height = A; ce.width = ce.height = A / 2; const c = cv.getContext('2d'), e = ce.getContext('2d'), R = rnd(77); c.fillStyle = '#efece4'; c.fillRect(0, 0, A, A); e.fillStyle = '#000'; e.fillRect(0, 0, A / 2, A / 2); e.scale(.5, .5);
  /* pincel en metros con el origen al pie de la izquierda */
  const en = (z, f) => { const [X, Y, w, h] = ZONA[z], r = (x, y, a, b, col, lz) => { c.fillStyle = col; c.fillRect(X + x * PX, Y + h - (y + b) * PX, a * PX, b * PX); if (lz) { e.fillStyle = lz; e.fillRect(X + x * PX, Y + h - (y + b) * PX, a * PX, b * PX); } }; c.save(); c.beginPath(); c.rect(X, Y, w, h); c.clip(); r(0, 0, w / PX, h / PX, '#f1efe8'); for (let k = 0; k < 260; k++) r(R() * w / PX, R() * h / PX, .1 + R() * .5, .03 + R() * .1, R() < .5 ? 'rgba(120,115,100,.05)' : 'rgba(255,255,255,.12)'); f(r, w / PX, h / PX); c.restore(); };
  const vent = (r, x, y, a, b, o) => { const lz = o && o.luz; r(x - .07, y - .07, a + .14, b + .14, '#d9d5ca'); r(x, y, a, b, '#3a2a20'); const n = Math.max(1, Math.round(a / .75)), g = a / n; for (let k = 0; k < n; k++) { r(x + k * g + .04, y + .05, g - .08, b - .1, '#3d4a52', lz); r(x + k * g + .06, y + .07, g * .32, b - .14, 'rgba(226,220,205,.55)'); r(x + k * g + g * .62, y + b * .5, g * .25, b * .4, 'rgba(190,214,226,.28)'); } if (o && o.reja) { for (let q = x + .1; q < x + a; q += .13) r(q, y, .022, b, '#18191b'); for (const v of [.12, .5, .88]) r(x, y + b * v, a, .03, '#18191b'); } r(x - .1, y - .15, a + .2, .08, '#c9c4b8'); };
  const puerta = (r, x, a, col) => { r(x - .08, 0, a + .16, 2.22, '#d9d5ca'); r(x, 0, a, 2.14, col); for (const [v, k] of [[.18, .75], [1.05, .85]]) { r(x + .12, v, a - .24, k, 'rgba(0,0,0,.22)'); r(x + .16, v + .04, a - .32, k - .08, 'rgba(255,220,170,.1)'); } r(x + a - .16, 1, .06, .16, '#c8a64a'); };
  const LUZ = '#ffdc9a', zoc = (r, w, col) => { r(0, 0, w, .32, col); };
  en('f0', (r, w) => { zoc(r, w, '#cfcabd'); puerta(r, 4.7, 1, '#5a3320'); vent(r, 1, .85, 2.5, 1.35, { reja: 1, luz: LUZ }); vent(r, .9, 3.4, 1.7, 1.35, { luz: LUZ }); vent(r, 4.4, 3.4, 1.7, 1.35); r(0, 2.72, w, .07, '#dedacf'); });
  en('f1', (r, w) => { zoc(r, w, '#b9654a'); puerta(r, 1.3, 1, '#2c2622'); vent(r, 3.5, .8, 2.6, 1.45, { reja: 1 }); vent(r, .8, 2.85, 2.4, 2.1, { luz: LUZ }); vent(r, 4.6, 3.4, 1.3, 1.3); });
  en('f2', (r, w) => { zoc(r, w, '#cfcabd'); puerta(r, 5, 1, '#6b3b22'); vent(r, .7, .5, 3.4, 1.75, { reja: 1, luz: LUZ }); vent(r, 1.1, 3.35, 1.5, 1.4); vent(r, 3.2, 3.35, .55, .8, { luz: '#ffe9c0' }); vent(r, 4.6, 3.35, 1.7, 1.4, { luz: LUZ }); });
  en('f3', (r, w) => { zoc(r, w, '#8d8a82'); puerta(r, 1, 1, '#4a2d1d'); vent(r, 3, .9, 1.4, 1.3, { reja: 1, luz: LUZ }); vent(r, 5, .9, 1.4, 1.3, { reja: 1 }); vent(r, 3.4, 2.85, 2.8, 2.1); vent(r, .9, 3.4, 1.4, 1.3, { luz: LUZ }); });
  /* hastial, como en las fotos: una ventana en el altillo, dos y un ventanuco en el segundo piso */
  en('has', (r, w) => { zoc(r, w, '#cfcabd'); vent(r, 4, 5.75, 1, 1.15, { luz: LUZ }); vent(r, 1.3, 3.3, 1.05, 1.35); vent(r, 4.3, 3.3, 1.15, 1.35, { luz: LUZ }); vent(r, 7.6, 3.3, 1.3, 1.35); vent(r, 2.95, 5.3, .45, .55); vent(r, 2, .95, 1.2, 1.1, { reja: 1 }); vent(r, 6.4, .95, 1.2, 1.1, { reja: 1 }); for (let k = 0; k < 40; k++) r(R() * w, 2.6 + R() * 4, .03 + R() * .05, .3 + R() * 1.2, 'rgba(90,90,80,.06)'); });
  en('tra', (r, w) => { zoc(r, w, '#c4bfb2'); puerta(r, .8, .9, '#8a8f92'); vent(r, 2.6, 1, 1.6, 1.1, { reja: 1 }); vent(r, 1, 3.4, 1.4, 1.2, { luz: LUZ }); vent(r, 4.6, 3.4, 1.4, 1.2); });
  const letra = (z, L) => { const [X, Y, w, h] = ZONA[z]; for (const [g, col] of [[c, 0], [e, 1]]) for (const [t, y, f, k] of L) { g.font = f; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col ? 'rgba(0,0,0,.8)' : k; g.fillText(t, X + w / 2, Y + h * y, w * .92); } };
  en('let', (r, w, h) => { r(0, 0, w, h, '#f6f5f0', '#4a463c'); for (let k = 0; k < 30; k++) r(R() * w, 0, .05 + R() * .2, R() * .5, 'rgba(90,85,70,.08)'); }); letra('let', [['Bosques de', .24, 'italic 82px "Snell Roundhand","Brush Script MT","URW Chancery L",cursive', '#1d1d1f'], ['Santa Helena II', .54, 'italic 88px "Snell Roundhand","Brush Script MT","URW Chancery L",cursive', '#1d1d1f'], ['AV. SUR No 53-20', .85, '600 32px Georgia,serif', '#1d1d1f']]);
  en('avi', (r, w, h) => { r(0, 0, w, h, '#a32a26'); r(.08, .08, w - .16, h - .16, '#f1efe8'); }); letra('avi', [['PUERTA ELÉCTRICA', .2, '800 42px Arial,sans-serif', '#a32a26'], ['FAVOR ESPERAR QUE ESTÉ', .42, '700 28px Arial,sans-serif', '#2a2a2c'], ['COMPLETAMENTE ABIERTA', .58, '700 28px Arial,sans-serif', '#2a2a2c'], ['EVITE ACCIDENTES', .81, '800 42px Arial,sans-serif', '#a32a26']]);
  en('ban', (r, w) => { for (const x of [.9, 2.5, 3.6]) { r(x, 0, .85, 2.1, '#6a2a20'); r(x + .1, .1, .65, 1.9, '#4e1d17'); } r(1.95, 1.4, .3, .3, '#22406e'); r(4.7, 1.2, .3, .3, '#22406e'); r(5.2, 0, .72, 2.2, '#274a9c'); });
  en('club', (r, w) => { zoc(r, w, '#b9654a'); for (const x of [.7, 3.2, 7.2]) vent(r, x, .7, 1.9, 1.5, { luz: LUZ }); r(5.5, 0, 1.4, 2.3, '#2f3a40', '#caa56a'); r(6.18, 0, .05, 2.3, '#17181a'); });
  const t = new THREE.CanvasTexture(cv), u = new THREE.CanvasTexture(ce); for (const q of [t, u]) { q.colorSpace = THREE.SRGBColorSpace; q.anisotropy = 8; } return [t, u];
}
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
function materiales() {
  const DS = THREE.DoubleSide, R = rnd(12), M = {}, [t, u] = atlasSH(), std = o => new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: .88, side: DS }, o)), suelo = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 };
  M.dib = std({ map: t, emissive: 0xffffff, emissiveMap: u, emissiveIntensity: 0 }); M.dib.userData.night = .95; M.obj = std({ roughness: .75 }); M.luz = std({ color: 0xf4f0e2, emissive: 0xffe2ac, emissiveIntensity: 0 }); M.luz.userData.night = 4; TRK.nightMats = (TRK.nightMats || []).concat([M.dib, M.luz]);
  M.teja = techos().teja.clone(); M.teja.vertexColors = true; M.agua = new THREE.MeshStandardMaterial({ side: DS, color: 0x1f6fb4, roughness: .08, metalness: .25, emissive: 0x2a86c8, emissiveIntensity: 0 }); M.agua.userData.night = .22; TRK.nightMats.push(M.agua);
  const grano = (c, w, h, base, n, cols) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; const s = 1 + R() * 3; c.fillRect(R() * w, R() * h, s, s); } };
  /* losas de concreto rayado con la junta clara, de 3,2 m */
  M.losa = std(Object.assign({ map: rep(tex(256, 256, (c, w, h) => { grano(c, w, h, '#77766f', 5200, ['rgba(40,40,38,.22)', 'rgba(200,198,186,.18)', 'rgba(90,88,80,.25)']); for (let y = 0; y < h; y += 4) { c.fillStyle = 'rgba(50,50,46,.10)'; c.fillRect(0, y, w, 1); } c.fillStyle = '#a9a69b'; c.fillRect(0, 0, 9, h); c.fillRect(0, 0, w, 9); c.fillStyle = 'rgba(45,45,42,.6)'; c.fillRect(4, 0, 2, h); c.fillRect(0, 4, w, 2); })) }, suelo));
  M.baldosa = std(Object.assign({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#6f5f54'; c.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = ['#a8513c', '#9c4735', '#b25c45', '#a34c39'][(R() * 4) | 0]; c.fillRect(i * 64 + 5, j * 64 + 5, 54, 54); } })) }, suelo));
  M.pasto = std(Object.assign({ map: rep(tex(256, 256, (c, w, h) => grano(c, w, h, '#5d7f38', 9000, ['rgba(40,70,22,.35)', 'rgba(140,170,80,.28)', 'rgba(95,120,50,.35)', 'rgba(150,130,80,.12)']))) }, suelo));
  M.piso = std(Object.assign({ map: rep(tex(128, 128, (c, w, h) => grano(c, w, h, '#ffffff', 1600, ['rgba(90,90,90,.12)', 'rgba(255,255,255,.2)']))) }, suelo));
  M.reja = std({ map: rep(tex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#17181a'; for (let x = 4; x < w; x += 16) c.fillRect(x, 0, 5, h); c.fillRect(0, 4, w, 6); c.fillRect(0, h - 14, w, 7); })), alphaTest: .4, roughness: .6 });
  M.pint = std(Object.assign({}, suelo, { polygonOffsetFactor: -3, polygonOffsetUnits: -6 })); return M;
}

/* ───────── la obra ───────── */
const LEJOS = { reja: 500, pint: 600, luz: 1500, obj: 1500 };
export function buildSantaHelena() {
  if (!SHEL.listo || SHEL.ready) return;
  const M = materiales(), Z = new Map(), g = new THREE.Group(), R = rnd(4111); g.name = 'santa-helena-2';
  const bz = k => Z.get(k) || Z.set(k, new Buf()).get(k), O = bz('obj'), D = bz('dib'), T = bz('teja'), at = (p, dz) => [p[0], p[1], gz(p[0], p[1]) + dz], F = (a, e) => ({ a, tx: e[0], ty: e[1], nx: e[1], ny: -e[0] }), P3 = (f, u, o, z) => [f.a[0] + f.tx * u + f.nx * o, f.a[1] + f.ty * u + f.ny * o, z];
  const BLA = rgb('#f1efe8'), CRE = rgb('#cfcabd'), NEG = rgb('#1c1d1f'), GRI = rgb('#9b988e'), LAD = rgb('#a4563c'), VER = rgb('#4c7030'), AMA = rgb('#e0b022'), MAR = rgb('#6d5a49'), VID = rgb('#2e3a42'), ROJ = [.88, .92, .9], PAR = [.6, .66, .66], TINTE = [ROJ, PAR, [.74, .8, .78], PAR, [.82, .84, .8]];
  const zuv = (z, x0, y0, x1, y1) => { const [X, Y, w, h] = ZONA[z], u = x => (X + x * w) / A, v = y => 1 - (Y + (1 - y) * h) / A; return [u(x0), v(y0), u(x1), v(y0), u(x1), v(y1), u(x0), v(y1)]; };
  const dib = (f, z, u0, u1, o, z0, z1, k) => D.quad(P3(f, u0, o, z0), P3(f, u1, o, z0), P3(f, u1, o, z1), P3(f, u0, o, z1), zuv(z, 0, 0, 1, k || 1), null);
  const tj = (a, b, c, d, col) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.4, h = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) / 2.4; T.quad(a, b, c, d, [0, 0, l, 0, l, h, 0, h], col); };
  const hood = (f, u0, u1, o0, o1, z, al, col) => { const m = (u0 + u1) / 2; tj(P3(f, u0, o0, z), P3(f, u0, o1, z), P3(f, m, o1, z + al), P3(f, m, o0, z + al), col); tj(P3(f, u1, o1, z), P3(f, u1, o0, z), P3(f, m, o0, z + al), P3(f, m, o1, z + al), col); O.tri(P3(f, u0, o1 - .05, z), P3(f, u1, o1 - .05, z), P3(f, m, o1 - .05, z + al), null, BLA); };   /* tejadillo a dos aguas con el caballete hacia fuera */
  const reja = (L, h, dz) => { let s = 0; for (let i = 0; i + 1 < L.length; i++) { const [dx, dy, l] = dir(L[i], L[i + 1]), n = Math.max(1, Math.ceil(l / 2.5)); for (let k = 0; k < n; k++) { const a = [L[i][0] + dx * l * k / n, L[i][1] + dy * l * k / n], b = [L[i][0] + dx * l * (k + 1) / n, L[i][1] + dy * l * (k + 1) / n], w = l / n, za = gz(...a) + (dz || 0), zb = gz(...b) + (dz || 0); bz('reja').quad([...a, za], [...b, zb], [...b, zb + h], [...a, za + h], [s / 1.1, 0, (s + w) / 1.1, 0, (s + w) / 1.1, 1, s / 1.1, 1], null); tubo(O, a[0], a[1], za - .4, za + h + .05, .035, .035, NEG, 5); s += w; } } };
  const cinta = (mat, hw, L, dz, paso) => { const Q = []; let s = 0; for (let i = 0; i + 1 < L.length; i++) { const [, , l] = dir(L[i], L[i + 1]), n = Math.max(1, Math.ceil(l / 2.4)); for (let k = 0; k < n + (i + 2 === L.length ? 1 : 0); k++) Q.push([lerp(L[i][0], L[i + 1][0], k / n), lerp(L[i][1], L[i + 1][1], k / n)]); } const B = bz(mat); let pv = null; Q.forEach((p, i) => { const [dx, dy] = dir(Q[Math.max(0, i - 1)], Q[Math.min(Q.length - 1, i + 1)]); if (i) s += dir(Q[i - 1], p)[2]; const m = 4, F0 = []; for (let j = 0; j <= m; j++) { const o = lerp(-hw, hw, j / m), q = [p[0] + dy * o, p[1] - dx * o]; F0.push([...at(q, dz), o / paso, s / paso]); }
      if (pv) { for (let j = 0; j < m; j++) { const a = pv[j], b = pv[j + 1], c = F0[j + 1], d = F0[j]; B.quad(a, b, c, d, [a[3], a[4], b[3], b[4], c[3], c[4], d[3], d[4]], null); } for (const [a, b] of [[pv[0], F0[0]], [F0[m], pv[m]]]) O.quad([a[0], a[1], a[2] - .5], [b[0], b[1], b[2] - .5], b, a, null, GRI); } pv = F0; }); };

  const pisa = (col, f) => { const B = new Buf(), Q = bz('piso'), o = Q.p.length / 3; f(B); Q.p.push(...B.p); Q.u.push(...B.u); for (let i = 0; i < B.p.length / 3; i++) Q.c.push(...col); Q.i.push(...B.i.map(i => i + o)); };   /* piso de un solo color */

  /* ── calles ── */
  CALLES.forEach(([hw, L], i) => cinta('losa', hw, i ? L : L.slice(1), i < 2 ? .1 : .085 - i * .002, 3.2));
  for (const [p, t] of [[[-4, 2813.1], [.97, -.25]], [[95, 2790.1], [.977, -.21]], [[131, 2782], [.975, -.22]], [[-100, 2796], [1, 0]]]) for (let k = -3; k < 3; k++) { const a = [p[0] - t[1] * (k + .02) * 1.05, p[1] + t[0] * (k + .02) * 1.05], f = F(a, [-t[1], t[0]]); caja(O, f, 0, 1.03, -.28, .28, gz(...a) - .1, gz(...a) + .17, k % 2 ? AMA : NEG); }   /* reductores amarillo y negro */

  /* ── casas ── */
  const { C, K } = reparte(); let zp = 0;
  for (const c of C) {
    const f = F(c.a, c.e), w = c.w, d = c.D, p1 = [c.a[0] + c.e[0] * w, c.a[1] + c.e[1] * w], zs = Math.max(gz(...c.a), gz(...p1)) + .12; if (c.i % 2 === 0 || c.ini) zp = zs; const z = Math.max(zp, zs), he = 5.5, or = -d * .44, hr = 8.25, ht = 5.1, v = (R() * 4) | 0, tin = TINTE[(R() * TINTE.length) | 0], cl = R() < .16 ? [1, .95, .84] : null;
    D.quad(P3(f, 0, 0, z), P3(f, w, 0, z), P3(f, w, 0, z + he), P3(f, 0, 0, z + he), zuv('f' + v, 0, 0, 1, he / 5.6), cl); D.quad(P3(f, w, -d, z), P3(f, 0, -d, z), P3(f, 0, -d, z + ht), P3(f, w, -d, z + ht), zuv('tra', 0, 0, 1, ht / 5.6), cl);
    for (const s of [0, 1]) { const u = s ? w : 0, q = (o, h) => { const [X, Y, W1, H] = ZONA.has; return [(X + clamp(-o / d, 0, 1) * W1) / A, 1 - (Y + H - h * PX) / A]; }, pt = (o, h) => P3(f, u, o, z + h), U = [[0, 0], [-d, 0], [-d, ht], [or, hr], [0, he]]; for (const [i, j, k] of [[0, 1, 2], [0, 2, 3], [0, 3, 4]]) { const t = s ? [i, j, k] : [k, j, i]; D.tri(...t.map(n => pt(...U[n])), t.flatMap(n => q(...U[n])), cl); } }
    caja(O, f, .01, w - .01, -d + .01, -.01, z - 1.6, z, CRE);
    /* cubierta, con el alero volado y su tabla blanca */
    const m1 = (hr - he) / -or, m2 = (hr - ht) / (d + or), a = .5, b = .3; tj(P3(f, -.12, a, z + he - a * m1), P3(f, w + .12, a, z + he - a * m1), P3(f, w + .12, or, z + hr + .06), P3(f, -.12, or, z + hr + .06), tin); tj(P3(f, w + .12, -d - b, z + ht - b * m2), P3(f, -.12, -d - b, z + ht - b * m2), P3(f, -.12, or, z + hr + .06), P3(f, w + .12, or, z + hr + .06), tin);
    caja(O, f, -.12, w + .12, a - .06, a, z + he - a * m1 - .2, z + he - a * m1 + .02, BLA); for (const u of [-.12, w + .12]) { barra(O, P3(f, u, a, z + he - a * m1 - .05), P3(f, u, or, z + hr), .055, MAR); barra(O, P3(f, u, or, z + hr), P3(f, u, -d - b, z + ht - b * m2 - .05), .055, MAR); }
    /* buhardilla triangular */
    if (R() < .8) { const u = w * (.35 + R() * .3), o = -1.5, zb = z + he - o * m1, h = 1.2, ob = o - h / m1, l = P3(f, u - .85, o, zb), r = P3(f, u + .85, o, zb), t = P3(f, u, o, zb + h), k = P3(f, u, ob, zb + h + .02); O.tri(l, r, t, null, BLA); O.tri(P3(f, u - .42, o + .02, zb + .16), P3(f, u + .42, o + .02, zb + .16), P3(f, u, o + .02, zb + .8), null, VID); const L = P3(f, u - 1.02, o + .14, zb - .1), Q = P3(f, u + 1.02, o + .14, zb - .1), t2 = P3(f, u, o + .14, zb + h + .06); T.tri(L, t2, k, [0, 0, .6, 0, .3, .6], tin); T.tri(Q, k, t2, [0, 0, .3, .6, .6, 0], tin); }
    /* tejadillo de la puerta, jardinera y balcón */
    const pu = [5.2, 1.8, 5.5, 1.5][v] / 7.2 * w; hood(f, pu - .95, pu + .95, 0, 1.05, z + 2.4, .6, ROJ); for (const s of [-.8, .8]) barra(O, P3(f, pu + s, .02, z + 1.95), P3(f, pu + s, .7, z + 2.42), .025, MAR);
    { const [j0, j1] = v === 1 || v === 3 ? [.45, .92] : [.06, .56]; if (R() < .75) { caja(O, f, w * j0, w * j1, .02, .6, z - .5, z + .34, R() < .5 ? LAD : BLA); caja(O, f, w * j0 + .06, w * j1 - .06, .08, .54, z + .34, z + .55 + R() * .25, VER); } caja(O, f, pu - .8, pu + .8, 0, .7, z - .6, z + .02, LAD); }
    if (v === 1 || v === 3) { const [b0, b1] = v === 1 ? [.09, .47] : [.45, .89]; caja(O, f, w * b0, w * b1, 0, .75, z + 2.66, z + 2.8, BLA); const q = (u, o, h) => P3(f, w * u, o, z + 2.8 + h); bz('reja').quad(q(b0, .72, 0), q(b1, .72, 0), q(b1, .72, .95), q(b0, .72, .95), [0, 0, (b1 - b0) * w / .9, 0, (b1 - b0) * w / .9, 1, 0, 1], null); for (const u of [b0, b1]) bz('reja').quad(q(u, 0, 0), q(u, .72, 0), q(u, .72, .95), q(u, 0, .95), [0, 0, .8, 0, .8, 1, 0, 1], null); }
    SHEL.casas++;
  }
  /* ── cobertizos de los carros, en las puntas de las hileras ── */
  for (const k of K) { const n = 3, w = k.D / n; for (let i = 0; i < n; i++) { const o = k.o0 + i * w, a = [k.p[0] + k.n[0] * o, k.p[1] + k.n[1] * o], cr = k.n[0] * k.t[1] - k.n[1] * k.t[0] < 0, b = cr ? a : [a[0] + k.n[0] * w, a[1] + k.n[1] * w], f = F(b, cr ? k.n : [-k.n[0], -k.n[1]]), ce = P3(f, w / 2, 2.3, 0), z = gz(ce[0], ce[1]) + .1, tin = TINTE[(R() * 5) | 0];
      pisa(rgb('#a19d92'), B => drape(B, [P3(f, 0, -.2, 0), P3(f, w, -.2, 0), P3(f, w, COB, 0), P3(f, 0, COB, 0)].map(p => [p[0], p[1]]), [], .07, (x, y) => [x / 3, y / 3], 4)); hood(f, .05, w - .05, 0, COB - .4, z + 2.45, .75, tin); for (const u of [.12, w - .12]) { const p = P3(f, u, COB - .6, 0); tubo(O, p[0], p[1], gz(p[0], p[1]) - .3, z + 2.48, .06, .06, NEG, 5); } if (R() < .62) poner([ce[0], ce[1]], [f.nx, f.ny], gz(ce[0], ce[1]) + .09, { corto: 1 }); } }

  /* ── portería: letrero, caseta, puerta corrediza y aviso ── */
  { const z = gz(-152, 2762), f = F([-153.3, 2760.6], [.38, .925]); drape(bz('pasto'), [[-164, 2757.5], [-151.2, 2757.5], [-149.8, 2760], [-149.8, 2769.5], [-164, 2769.5]], [], .12, (x, y) => [x / 4, y / 4], 4); caja(O, f, 0, 4.4, -.3, 0, z - .4, z + 2.35, BLA); dib(f, 'let', 0, 4.4, .03, z + .12, z + 2.35);
    /* caseta blanca con cubierta de teja a cuatro aguas */ const c = [-157.4, 2764.4], zc = gz(...c) + .1, q = 1.8, E = [[-q, -q], [q, -q], [q, q], [-q, q]].map(([a, b]) => [c[0] + a, c[1] + b]); for (let i = 0; i < 4; i++) { const a = E[i], b = E[(i + 1) % 4], h = F(a, dir(a, b)); O.quad([...a, zc - .6], [...b, zc - .6], [...b, zc + 2.6], [...a, zc + 2.6], null, BLA); caja(O, h, .55, 1.5, 0, .04, zc + 1.95, zc + 2.3, NEG); caja(O, h, 2.1, 3.05, 0, .04, zc + 1.95, zc + 2.3, NEG); const v = p => [c[0] + (p[0] - c[0]) * 1.3, c[1] + (p[1] - c[1]) * 1.3, zc + 2.4], [A0, B0] = [v(a), v(b)], l = 1.95; T.tri(A0, B0, [c[0], c[1], zc + 3.9], [0, 0, l, 0, l / 2, 1.2], ROJ); } caja(O, F([c[0] + q, c[1] - .5], [0, 1]), 0, 1, 0, .05, zc, zc + 2, NEG);
    /* puerta corrediza negra, abierta a medias, con el tope de rayas y el aviso */ const zp = gz(-146, 2770) + .12, G0 = [-145.2, 2770.4], G1 = [-139.6, 2770.4]; bz('reja').quad([...G0, zp], [...G1, zp], [...G1, zp + 2.3], [...G0, zp + 2.3], [0, 0, 6, 0, 6, 1, 0, 1], null); for (const h of [.08, 1.15, 2.3]) barra(O, [...G0, zp + h], [...G1, zp + h], .05, NEG); for (const p of [G0, G1]) barra(O, [...p, zp], [...p, zp + 2.35], .05, NEG);
    for (const x of [-149.7, -142.3]) { caja(O, F([x, 2770.1], [1, 0]), -.12, .12, -.12, .12, zp - .4, zp + 2.7, NEG); for (let k = 0; k < 7; k++) caja(O, F([x, 2770.1], [1, 0]), -.14, .14, .11, .15, zp + .1 + k * .36, zp + .28 + k * .36, AMA); } const s = F([-141.9, 2769.6], [1, 0]); tubo(O, -142.3, 2769.8, zp, zp + 4.3, .05, .05, NEG, 6); tubo(O, -139.7, 2769.8, zp, zp + 4.3, .05, .05, NEG, 6); caja(O, s, -.2, 2, -.06, 0, zp + 2.85, zp + 4.25, BLA); dib(s, 'avi', -.2, 2, .02, zp + 2.85, zp + 4.25);
    /* garita del vigilante, setos y reja del frente */ const k = F([-141.4, 2773], [1, 0]), zk = gz(-140, 2774.5) + .1; caja(O, k, 0, 2.8, -3, 0, zk - .5, zk + 2.6, BLA); caja(O, k, .4, 2.4, 0, .04, zk + 1, zk + 2.1, VID); hood(k, -.4, 3.2, -3.4, .5, zk + 2.6, .9, ROJ); caja(O, F([-139.2, 2771.4], [1, 0]), 0, 3.4, -.5, .5, zp - .4, zp + 1.5, VER); caja(O, F([-164, 2770.6], [1, 0]), 0, 13.6, -.5, .5, gz(-157, 2770.6) - .8, gz(-157, 2770.6) + 1.9, VER); }

  /* ── club: piscina, deck, baños, salón, cancha y juegos ── */
  { const zc = ZC, borde = (P, n) => { const L = []; for (let i = 0; i < P.length; i++) { const [a, b, c, d] = [-1, 0, 1, 2].map(k => P[(i + k + P.length) % P.length]); for (let k = 0; k < n; k++) { const t = k / n, q = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); L.push([q(0), q(1)]); } } return L; }, circ = (x, y, r) => Array.from({ length: 18 }, (_, k) => [x + Math.cos(k / 18 * 6.2832) * r, y + Math.sin(k / 18 * 6.2832) * r]);
    const PIS = borde([[31, 2841.6], [37.5, 2841], [42.4, 2837.6], [43.2, 2833.4], [40.4, 2830.4], [35, 2829.9], [30.6, 2830.6], [28.4, 2834.4], [28.4, 2838.8]], 4), NIN = circ(27.6, 2828.6, 2.5), JAC = circ(46, 2829.4, 1.6), DEC = borde([[27, 2843], [33, 2844.6], [41, 2843], [46.4, 2838.6], [49.4, 2833], [48, 2826.4], [40, 2825.4], [32, 2825.2], [21.4, 2827], [23.4, 2834], [24, 2839.6]], 3), nivel = h => () => zc + h, uv = k => (x, y) => [x / k, y / k];
    pisa(rgb('#d3c9b0'), B => drape(B, DEC, [PIS, NIN, JAC], 0, uv(3), 6, nivel(.24))); for (const [L, c] of [[DEC, CRE]]) for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length]; O.quad([...a, zc - .6], [...b, zc - .6], [...b, zc + .24], [...a, zc + .24], null, c); }
    for (const L of [PIS, NIN, JAC]) { drape(bz('agua'), L, [], 0, uv(3), 8, nivel(.13)); for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length]; barra(O, [...a, zc + .25], [...b, zc + .25], .1, rgb('#e6dfcb')); } }
    /* salón social, con su corredor de teja, y los baños al borde de la piscina */ const e = dir([18, 2819.2], [40.6, 2812.6]), f = F([18, 2819.2], e), L = 23, An = 7.6, z = zc + .15; dib(f, 'club', 0, L / 2, 0, z, z + 3); dib(f, 'club', L / 2, L, 0, z, z + 3); const b = F(P3(f, L, -An, 0).slice(0, 2), [-e[0], -e[1]]); dib(b, 'club', 0, L / 2, 0, z, z + 3); dib(b, 'club', L / 2, L, 0, z, z + 3); for (const u of [0, L]) { O.quad(P3(f, u, 0, z), P3(f, u, -An, z), P3(f, u, -An, z + 3), P3(f, u, 0, z + 3), null, BLA); O.tri(P3(f, u, 0, z + 3), P3(f, u, -An, z + 3), P3(f, u, -An / 2, z + 5), null, BLA); } caja(O, f, 0, L, -An, 0, z - 1, z, CRE); const al = 1.1, zb = z + 3 - al * 2 / (An / 2); tj(P3(f, -.5, al, zb), P3(f, L + .5, al, zb), P3(f, L + .5, -An / 2, z + 5.06), P3(f, -.5, -An / 2, z + 5.06), ROJ); tj(P3(f, L + .5, -An - al, zb), P3(f, -.5, -An - al, zb), P3(f, -.5, -An / 2, z + 5.06), P3(f, L + .5, -An / 2, z + 5.06), ROJ);
    const h = F([46.2, 2839.6], dir([44.8, 2838.8], [48.9, 2832.4])), w = 5.92; dib(h, 'ban', 0, w, -.6, zc + .2, zc + 2.8); caja(O, h, 0, w, -3.6, -.63, zc - .5, zc + 2.8, BLA); caja(O, h, -.15, w + .15, -3.75, 0, zc + 2.8, zc + 3, BLA); for (const u of [.4, 5]) { const p = P3(h, u, -.55, zc + 1.7); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.2832, c = (k + 1) / 8 * 6.2832, q = t => [p[0] + h.tx * Math.cos(t) * .3, p[1] + h.ty * Math.cos(t) * .3, p[2] + Math.sin(t) * .3]; barra(O, q(a), q(c), .05, rgb('#e2572b')); } }
    /* parasoles y asoleadoras */ for (const [x, y] of [[25.6, 2837], [24.4, 2832.6], [45.4, 2838]]) { tubo(O, x, y, zc + .2, zc + 2.5, .04, .04, BLA, 5); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.2832, c = (k + 1) / 8 * 6.2832; O.tri([x + Math.cos(a) * 1.4, y + Math.sin(a) * 1.4, zc + 2.15], [x + Math.cos(c) * 1.4, y + Math.sin(c) * 1.4, zc + 2.15], [x, y, zc + 2.7], null, k % 2 ? BLA : rgb('#e8e0c8')); } } for (const x of [33, 35.4, 37.8]) { const q = F([x, 2827], [0, 1]); caja(O, q, -.9, .5, -.3, .3, zc + .48, zc + .55, BLA); O.quad(P3(q, .5, -.3, zc + .55), P3(q, .5, .3, zc + .55), P3(q, .95, .3, zc + 1.05), P3(q, .95, -.3, zc + 1.05), null, BLA); for (const u of [-.8, .4]) for (const o of [-.25, .25]) tubo(O, ...P3(q, u, o, 0).slice(0, 2), zc + .2, zc + .5, .02, .02, BLA, 4); }
    /* cancha múltiple */ const CAN = [[2.6, 2827.6], [14.2, 2821.6], [24.2, 2843.6], [12, 2850]], cl = rgb('#8fa396'); pisa(cl, B => drape(B, CAN, [], 0, uv(3), 6, nivel(.1)));
    { const p = (u, v) => { const a = [lerp(CAN[0][0], CAN[1][0], u), lerp(CAN[0][1], CAN[1][1], u)], b = [lerp(CAN[3][0], CAN[2][0], u), lerp(CAN[3][1], CAN[2][1], u)]; return [lerp(a[0], b[0], v), lerp(a[1], b[1], v)]; }, raya = (a, b) => { const [dx, dy] = dir(a, b), n = [-dy * .04, dx * .04], zz = zc + .125; bz('pint').quad([a[0] - n[0], a[1] - n[1], zz], [b[0] - n[0], b[1] - n[1], zz], [b[0] + n[0], b[1] + n[1], zz], [a[0] + n[0], a[1] + n[1], zz], null, [1, 1, 1]); }, lin = L => { for (let i = 0; i + 1 < L.length; i++) raya(p(...L[i]), p(...L[i + 1])); }; lin([[.05, .03], [.95, .03], [.95, .97], [.05, .97], [.05, .03]]); lin([[.05, .5], [.95, .5]]); for (const [v, s] of [[.03, 1], [.97, -1]]) { lin([[.34, v], [.34, v + s * .2], [.66, v + s * .2], [.66, v]]); lin(Array.from({ length: 13 }, (_, k) => [.5 + Math.cos(k / 12 * 3.1416) * .42, v + s * Math.sin(k / 12 * 3.1416) * .3])); } lin(Array.from({ length: 19 }, (_, k) => [.5 + Math.cos(k / 9 * 3.1416) * .14, .5 + Math.sin(k / 9 * 3.1416) * .075]));
      for (const [v, s] of [[.0, 1], [1, -1]]) { const a = p(.5, v), b = p(.5, .5), [dx, dy] = dir(a, b), q = F([a[0] + dx * 1.1, a[1] + dy * 1.1], [-dy * 1, dx * 1]); tubo(O, a[0], a[1], zc - .3, zc + 3, .08, .08, NEG, 6); barra(O, [...a, zc + 2.9], [a[0] + dx * 1.1, a[1] + dy * 1.1, zc + 3.2], .06, NEG); caja(O, q, -.9, .9, -.04, .04, zc + 2.8, zc + 3.9, BLA); const c = [a[0] + dx * 1.42, a[1] + dy * 1.42]; for (let k = 0; k < 10; k++) { const t = k / 10 * 6.2832, u = (k + 1) / 10 * 6.2832; barra(O, [c[0] + Math.cos(t) * .23, c[1] + Math.sin(t) * .23, zc + 3.05], [c[0] + Math.cos(u) * .23, c[1] + Math.sin(u) * .23, zc + 3.05], .02, rgb('#d9622a')); } } }
    /* cubierta azul de los juegos, y rejas de la piscina */ for (const [x, y] of [[17.5, 2852], [25, 2848.8], [27, 2853], [19.4, 2856.4]]) tubo(O, x, y, gz(x, y) - .4, zc + 2.7, .06, .06, NEG, 6); O.quad([17, 2851.6, zc + 2.7], [25.2, 2848.2, zc + 2.7], [27.6, 2853.2, zc + 3.1], [19.2, 2857, zc + 3.1], null, rgb('#2c4f93'));
    reja([[43.4, 2811.6], [50.6, 2826], [52.4, 2832.6]], 1.25); reja([[48, 2841.6], [41, 2845.4], [34.6, 2846.6]], 1.25); reja([[31.4, 2846.6], [26, 2845]], 1.25);
    cinta('baldosa', .95, [[33, 2850], [32.4, 2844.4]], .15, 1.2); cinta('baldosa', 1.1, [[10, 2820.4], [17, 2818.2], [40.6, 2811.3], [44, 2809]], .1, 1.2); reja([[9.4, 2819.2], [16.8, 2816.8], [26, 2814.1]], .95); reja([[29, 2813.2], [40, 2810]], .95); }
  /* caseta larga de la administración, a la entrada de la calle principal */
  { const a = [-13.4, 2822.6], e = dir(a, [-1.6, 2836.4]), f = F(a, e), L = 17, An = 5.4, z = Math.max(gz(...a), gz(-2, 2836)) + .1; dib(f, 'club', 0, 10.4, 0, z, z + 3); O.quad(P3(f, 10.4, 0, z), P3(f, L, 0, z), P3(f, L, 0, z + 3), P3(f, 10.4, 0, z + 3), null, BLA); O.quad(P3(f, L, -An, z), P3(f, 0, -An, z), P3(f, 0, -An, z + 3), P3(f, L, -An, z + 3), null, BLA); for (const u of [0, L]) { O.quad(P3(f, u, 0, z), P3(f, u, -An, z), P3(f, u, -An, z + 3), P3(f, u, 0, z + 3), null, BLA); O.tri(P3(f, u, 0, z + 3), P3(f, u, -An, z + 3), P3(f, u, -An / 2, z + 4.5), null, BLA); } caja(O, f, 0, L, -An, 0, z - 1.6, z, CRE); const zb = z + 2.55; tj(P3(f, -.5, .8, zb), P3(f, L + .5, .8, zb), P3(f, L + .5, -An / 2, z + 4.55), P3(f, -.5, -An / 2, z + 4.55), ROJ); tj(P3(f, L + .5, -An - .8, zb), P3(f, -.5, -An - .8, zb), P3(f, -.5, -An / 2, z + 4.55), P3(f, L + .5, -An / 2, z + 4.55), ROJ); }

  /* ── parqueaderos de visitantes ── */
  { const bahia = (a, b, d, pr) => { const [dx, dy, l] = dir(a, b), s = 2.6, n = Math.floor(l / s), h = 2.4; drape(bz('losa'), [[a[0] - d[0] * h, a[1] - d[1] * h], [b[0] - d[0] * h, b[1] - d[1] * h], [b[0] + d[0] * h, b[1] + d[1] * h], [a[0] + d[0] * h, a[1] + d[1] * h]], [], .06, (x, y) => [x / 3.2, y / 3.2], 3); for (let i = 0; i <= n; i++) { const p = [a[0] + dx * i * s, a[1] + dy * i * s], q = (u, o) => at([p[0] + d[0] * u + dx * o, p[1] + d[1] * u + dy * o], .1); bz('pint').quad(q(-h, -.05), q(-h, .05), q(h, .05), q(h, -.05), null, [1, 1, 1]); if (i < n && R() < pr) { const c = [p[0] + dx * s / 2, p[1] + dy * s / 2]; poner(c, R() < .5 ? d : [-d[0], -d[1]], gz(...c) + .08); } } };
    bahia([9, 2814.8], [41, 2807.4], [.22, .975], .5); bahia([48.7, 2812], [57.6, 2834.4], [.93, -.37], .6); bahia([55.6, 2812.4], [64, 2832.4], [.93, -.37], 0); bahia([-140.5, 2801.2], [-84, 2801.2], [0, 1], .4); bahia([-65.6, 2775], [-62.8, 2790], [.98, -.18], .4); }

  /* ── cerramiento del barranco y de la subida, faroles y transformador ── */
  reja([[-66, 2771], [-30.5, 2761], [0, 2755], [60, 2743], [92, 2735], [122, 2727], [139.4, 2723.6], [149.6, 2746], [160.6, 2776]], 1.9); reja([[-61, 2802], [-52, 2809.4], [-41, 2814.4], [-29, 2813.4]], 1.3); reja([[-80, 2802], [-68.6, 2811.8], [-45, 2823.2], [-24, 2822.6]], 1.6);
  caja(O, F([-151.5, 2773], [0, 1]), 0, 31, -.1, .1, gz(-151, 2773) - 1, gz(-151, 2803) + 2, BLA);
  const farol = (x, y) => { const z = gz(x, y); tubo(O, x, y, z - .3, z + 3.7, .06, .045, NEG, 6); tubo(O, x, y, z + 3.7, z + 3.8, .06, .22, NEG, 8); tubo(bz('luz'), x, y, z + 3.8, z + 4.12, .2, .24, [1, 1, 1], 8); tubo(O, x, y, z + 4.12, z + 4.28, .32, .05, NEG, 8); };
  for (const [hw, L] of CALLES) { let s = L === ENTRA ? 24 : 6; for (let i = 0; i + 1 < L.length; i++) { const [dx, dy, l] = dir(L[i], L[i + 1]); for (; s < l; s += 21) { const p = [L[i][0] + dx * s + dy * (hw + .25), L[i][1] + dy * s - dx * (hw + .25)]; if (!CALLES.some(([h, Q]) => Q !== L && dlinea(p[0], p[1], Q) < h + .2)) farol(...p); } s -= l; } }
  { const z = gz(60, 2805); caja(O, F([59, 2804.6], [.97, -.23]), 0, 1.5, -1.1, 0, z - .3, z + 1.3, rgb('#d9d8d2')); reja([[57.4, 2805], [61.6, 2804], [62.3, 2806.8], [58.1, 2807.8], [57.4, 2805]], 1.9); }
  /* prado de toda la terraza, por debajo de calles y casas: así no asoma el suelo pelado */
  const VC = [[-3.5, 2829.6], [12.3, 2852], [17.6, 2857], [31, 2855], [57, 2841], [52, 2815], [44, 2806.5], [13, 2814]], SUB = [[-150, 2772], [-64.2, 2772], [-60.2, 2808], [-42, 2823.2], [-21, 2825.2], [-24, 2829], [-46, 2830], [-72, 2819], [-84, 2808], [-150, 2808]], u4 = (x, y) => [x / 4, y / 4];
  drape(bz('pasto'), PLAT, [VC], .035, u4, 8); drape(bz('pasto'), VC, [], .07, u4, 2); drape(bz('pasto'), SUB, [], .05, u4, 4); drape(bz('pasto'), [[-66, 2770.4], [-30.5, 2760.6], [0, 2754.6], [0, 2746.5], [-30, 2750.5], [-66, 2752]], [], .05, u4, 2.6);

  for (const [k, b] of Z) { const m = b.mesh(M[k], k === 'obj' || k === 'dib' || k === 'teja', { pasto: 1, losa: 2, piso: 3, baldosa: 3, pint: 4 }[k] || 0); if (!m) continue; m.name = 'santahelena-' + k; if (LEJOS[k]) m.userData.lejos = LEJOS[k]; { const n = m.geometry.attributes.normal; for (let i = 0; i < n.count; i++) if (!(Math.abs(n.getX(i)) + Math.abs(n.getY(i)) + Math.abs(n.getZ(i)) > .01)) n.setXYZ(i, 0, 1, 0); }   /* una cara sin área deja la normal en cero, y eso mancha de negro la imagen */
    m.geometry.computeBoundingSphere(); SHEL.tri += m.geometry.index.count / 3; g.add(m); }
  G.scene.add(g); SHEL.group = g; SHEL.ready = true;
}
