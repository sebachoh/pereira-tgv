/* Parque Gaitán y Hospital Universitario San Jorge (Pereira, carrera 4.ª entre calles 24 y 26). El mapa traía dos prados vacíos y,
   en la manzana del hospital, casas genéricas de ladrillo.
   Medido: manzanas y calles del juego, prados, muros, la plazoleta hundida y el contorno del hospital (IGAC/AMCO 1:1.000,
   tools/sanjorge.py); cuerpos del hospital y copas de los árboles, calcados de la foto aérea.
   De Street View (2024; calle 25 y Policía, 2013): entrada, urgencias, torre curva, casetas, cancha, comando y las dos esquinas de la 4 bis.
   Estimado: pisos y fachadas que esas fotos no muestran, bancas, faroles, juegos y sitio exacto del busto, el CAI y la pista. */
import * as THREE from 'three';
import { lerp, smooth } from '../util.js';
import { W, M as MAPA, gzRaw } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { drape, cyl, box, beam } from './victoria.js';
import { Obra, Mascara, dentro, dlinea, areaP, bbox, caja, rnd, corrido, hash, SH, BW } from './bloques.js';
import { arbol } from './arboles.js';
import { kit } from './plazasol.js';
import { Lienzo, PALO, auto } from './coomnes.js';
import { SJ_PRADOS, SJ_SENDA_N, SJ_MUROS, SJ_HOSPITAL } from './sanjorgedata.js';

export const SJOR = { ready: false, group: null, tri: 0, mallas: 0, arboles: 0, ocultos: 0, prados: 0, bancas: 0, taxis: 0 };
const xy = P => P.map(p => [p[0], p[1]]), ccw = P => (areaP(P) > 0 ? P : P.slice().reverse()), p3 = (p, z) => [p[0], p[1], z];
const un = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const rgb = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

/* ───────── las manzanas: los ejes de las calles del juego, metidos media calzada y su andén ─────────
   E: [nudo, distancia hacia dentro del lado que sale de él], antihorario */
const N26 = [2308.1, 3914.3], N25 = [2393.4, 3903.8], N24 = [2489.5, 3892.6], NM = [2341.4, 3910.2];   /* nudos de la carrera 4.ª */
const manzana = E => { const n = E.length, out = []; for (let k = 0; k < n; k++) { const [p0, d0] = E[(k + n - 1) % n], [p, d] = E[k], q = E[(k + 1) % n][0], a = un(p0, p), b = un(p, q), A = [p[0] - a[1] * d0, p[1] + a[0] * d0], B = [p[0] - b[1] * d, p[1] + b[0] * d], cr = a[0] * b[1] - a[1] * b[0];
  if (Math.abs(cr) < .12) { out.push(A); if (Math.hypot(A[0] - B[0], A[1] - B[1]) > .2) out.push(B); } else { const t = ((B[0] - A[0]) * b[1] - (B[1] - A[1]) * b[0]) / cr; out.push([A[0] + a[0] * t, A[1] + a[1] * t]); } } return out; };
const PG = manzana([[[2302.4, 3869.9], 4.9], [[2391.1, 3858.4], 4.9], [N25, 5.4], [NM, 6.9], [N26, 4.9]]);
const PP = manzana([[[2391.1, 3858.4], 4.9], [[2441.4, 3853.3], 4.9], [[2485.2, 3849], 4.9], [N24, 5.4], [N25, 4.9]]);
const MH = manzana([[N26, 6.9], [NM, 5.4], [N25, 5.4], [N24, 4.9], [[2502, 3987.2], 5.4], [[2319.6, 4010.1], 4.9], [[2315.2, 3962.3], 4.9]]);
/* recorte de un polígono por otro convexo */
const recorta = (P, Q) => { let R = P; for (let k = 0; k < Q.length; k++) { const a = Q[k], b = Q[(k + 1) % Q.length], s = p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), O = []; for (let i = 0; i < R.length; i++) { const p = R[i], q = R[(i + 1) % R.length], sp = s(p), sq = s(q); if (sp >= 0) O.push(p); if ((sp >= 0) !== (sq >= 0)) O.push(mix(p, q, sp / (sp - sq))); } R = O; } return R; };
const PGi = corrido(PG, -.45), PPi = corrido(PP, -.45);
const PRADOS = SJ_PRADOS.map(p => ({ id: p.id, t: p.t, P: recorta(ccw(xy(p.P)), p.t === 'g' ? PGi : PPi) }));
/* el prado del norte: lo cierran la carrera 4.ª y el borde de las diagonales */
PRADOS.push({ id: 0, t: 'g', P: recorta(ccw(xy(SJ_SENDA_N).concat([[2324, 3912], [2390, 3904]])), PGi) });
for (const p of PRADOS) p.bb = bbox(p.P, 0);
const prado = (x, y, m) => PRADOS.find(p => x > p.bb[0] && x < p.bb[2] && y > p.bb[1] && y < p.bb[3] && dentro(x, y, p.P) && dlinea(x, y, p.P, true) >= m);

/* ───────── la plazoleta hundida de la Policía ───────── */
const FOSO = ccw([[2425.8, 3871.3], [2457.3, 3868.2], [2459.6, 3886.7], [2427.9, 3890]]), ZF = 1394.3;   /* muro 14604; la cota, la de la placa 8973 */
const FE = un([2425.8, 3871.3], [2457.3, 3868.2]), FN = [-FE[1], FE[0]], fo = (u, v) => [2425.8 + FE[0] * u + FN[0] * v, 3871.3 + FE[1] * u + FN[1] * v];   /* u: hacia el oriente; v: hacia el hospital */
const BP = bbox(PP, 0);
export function padSanJorge() {
  if (!W.H) return;
  const en = (x, y, P) => dentro(x, y, P);
  const top = (x, y, z) => (en(x, y, FOSO) ? ZF : z);
  const cut = (x, y, z) => { if (!en(x, y, PP)) return z; const d = dlinea(x, y, PP, true), f = en(x, y, FOSO) ? 0 : dlinea(x, y, FOSO, true), h = .35 + Math.max(0, z - ZF + .3) * (1 - smooth(6.5, 9, f)); return z - h * smooth(.3, 2.4, d); };
  (W.pads = W.pads || []).push({ x0: BP[0], y0: BP[1], x1: BP[2], y1: BP[3], calles: true, top, cut }); SJOR.pad = true;
}

/* ───────── cuerpos del hospital ─────────
   P: planta; z: cota de la cubierta − 1400 (IGAC donde el vértice la trae); n: pisos; e: fachada; r: cubierta */
const CONT = xy(SJ_HOSPITAL), arco = (a, b) => { const i = CONT.findIndex(p => p[0] === a[0] && p[1] === a[1]), j = CONT.findIndex(p => p[0] === b[0] && p[1] === b[1]), out = []; for (let k = i; ; k = (k + 1) % CONT.length) { out.push(CONT[k]); if (k === j || out.length > CONT.length) break; } return out; };   /* tramo del contorno del IGAC */
const CURVO = ccw(arco([2327.3, 3953.4], [2333.5, 3922.7]).concat([[2338.6, 3929.1], [2341.6, 3934.6], [2342.6, 3939], [2342.6, 3945.8], [2344.6, 3950.1], [2345.2, 3955.6], [2333, 3957]]));
const PRE = [2407.7, 3913.5], ROTONDA = ccw(arco([2465.9, 3911.6], [2490.3, 3940.2]).concat([[2447, 3945.4], [2446, 3934.8], [2470.4, 3931.8], [2468, 3911.2]]));
export const CUERPOS = [
  /* el frente de la carrera 4.ª, de occidente a oriente */
  { n: 'curvo', P: CURVO, z: 6.5, p: 4, e: 'sjc', r: 'terr' },
  { n: 'sangre', P: [[2341.6, 3924.1], [2348.6, 3922.2], [2348.6, 3920.4], [2363.6, 3918.7], [2364.3, 3923.8], [2366, 3940.6], [2362.5, 3941], [2363.4, 3955], [2345.2, 3956.6], [2344.6, 3950.1], [2342.6, 3945.8], [2342.6, 3939], [2341.6, 3934.6]], z: 3.2, p: 3, e: 'sjp', r: 'gris' },
  { n: 'pabA', P: [[2364.6, 3923.8], [2374.7, 3922.9], [2376.3, 3939.8], [2366.2, 3940.6]], z: 1.9, p: 2, e: 'sjo', r: 'dos', m: 'met' },
  { n: 'capilla', P: [[2366.4, 3942.4], [2372.3, 3942.3], [2373.4, 3944], [2373.8, 3946.6], [2373.8, 3949], [2372.7, 3951.1], [2367.3, 3951.7]], z: 2.2, p: 2, e: 'sjp', r: 'losa' },
  { n: 'pabB', P: [[2376.8, 3921.6], [2387.5, 3920.3], [2391.5, 3952.3], [2380.7, 3953.7]], z: 5.4, p: 3, e: 'sjo', r: 'dos', m: 'met' },
  { n: 'medio', P: [[2388.8, 3930.6], [2408.4, 3928.2], [2411, 3949.9], [2391.5, 3952.3]], z: 3.6, p: 3, e: 'sju', r: 'losa' },
  { n: 'rojo', P: [[2391.8, 3920.4], [2408.2, 3918.4], [2408.4, 3928.2], [2388.8, 3930.6], [2387.5, 3920.9]], z: 1.9, p: 2, e: 'sju', r: 'cua', m: 'roja' },
  { n: 'frente', P: [PRE, [2441.1, 3909.5], [2442.4, 3914.4], [2443.4, 3914.6], [2447.1, 3945.4], [2411, 3949.9], [2408.4, 3928.2]], z: 3.8, p: 3, e: 'sju', r: 'losa' },
  { n: 'terraza', P: [[2443.4, 3914.6], [2449.6, 3913.5], [2459.9, 3912.4], [2465.9, 3911.6], [2468, 3911.2], [2470.4, 3931.8], [2446, 3934.8]], z: 1.9, p: 3, e: 'sju', r: 'gris' },
  { n: 'rotonda', P: ROTONDA, z: 3.2, p: 3, e: 'sju', r: 'losa' },
  /* el bloque de cinco pisos de 1948, de lado a lado de la manzana */
  { n: 'ala1', P: [[2323.3, 3961.2], [2349, 3957.6], [2363, 3955.9], [2364.7, 3969], [2324.2, 3973.6]], z: 9.9, p: 5, e: 'sjm', r: 'dos', m: 'met' },
  { n: 'ala2', P: [[2363, 3955.9], [2405, 3950.8], [2407.2, 3968.3], [2365.2, 3973.3]], z: 10.4, p: 5, e: 'sjm', r: 'dos', m: 'met' },
  { n: 'nudo', P: [[2405, 3950.8], [2418.2, 3949.2], [2420.7, 3969.3], [2407.4, 3970.9]], z: 11.2, p: 5, e: 'sjm', r: 'losa' },
  { n: 'ala3', P: [[2418.2, 3949.2], [2450, 3945.4], [2452.4, 3965.5], [2420.7, 3969.3]], z: 9.3, p: 5, e: 'sjm', r: 'dos', m: 'met' },
  { n: 'ala4', P: [[2450, 3945.4], [2482, 3941.5], [2483.8, 3955.3], [2451.8, 3959.4]], z: 6.6, p: 5, e: 'sjm', r: 'dos', m: 'fib' },
  { n: 'ala4b', P: [[2482, 3941.5], [2490.2, 3940.5], [2491.8, 3954.2], [2483.8, 3955.3]], z: 2.9, p: 4, e: 'sjp', r: 'losa' },
  /* la carrera 3.ª */
  { n: 'nave', P: ccw([[2323.3, 3978.3], [2321.8, 3978.6], [2323.4, 3994.1], [2327.2, 3997.3], [2353, 3994.3], [2357.6, 3986], [2355.8, 3970.3], [2333, 3973]]), z: 9.6, p: 4, e: 'sjp', r: 'cua', m: 'fib' },
  { n: 'parda', P: [[2355.8, 3970.2], [2364.5, 3969.2], [2366.7, 3990.2], [2358.2, 3991.1]], z: 5.2, p: 4, e: 'sjp', r: 'losa', col: '#e2c9b4' },
  { n: 'norte', P: [[2381.6, 3980.4], [2400.6, 3978.2], [2402.4, 3994.6], [2383.8, 3996.6]], z: 4.4, p: 5, e: 'sjp', r: 'cua', m: 'fib' },
  { n: 'talle', P: [[2371.6, 3973.8], [2399.8, 3970.5], [2400.6, 3978.2], [2374.2, 3981.4]], z: 1.1, p: 3, e: 'sjp', r: 'losa' },
  { n: 'cruce', P: [[2404.4, 3971.4], [2416.6, 3969.9], [2419, 3992.7], [2402.4, 3994.6], [2400.6, 3978.2], [2404.9, 3977.7]], z: 5.2, p: 5, e: 'sjp', r: 'gris' },
  { n: 'norte2', P: [[2418, 3983.4], [2438.8, 3980.6], [2438.6, 3988.9], [2419, 3991.6]], z: .7, p: 4, e: 'sjp', r: 'cua', m: 'roja' },
  { n: 'este', P: [[2450.8, 3967.5], [2452.4, 3965.5], [2451.8, 3959.4], [2463.4, 3957.9], [2465.7, 3986.1], [2448.1, 3988]], z: -2.6, p: 3, e: 'sjp', r: 'fib' },
  { n: 'esquina', P: [[2463.4, 3957.9], [2471, 3957], [2472, 3966.4], [2494.3, 3966], [2495.4, 3977.3], [2494.5, 3980.3], [2491.6, 3983.2], [2465.7, 3986.1]], z: -7, p: 2, e: 'sjp', r: 'cua', m: 'roja' },
  { n: 'anexo', P: [[2471, 3957], [2491.9, 3954.3], [2492.9, 3964.6], [2472, 3966.4]], z: -5.6, p: 2, e: 'sjp', r: 'losa' }
];

/* los de la carrera 4 bis: plantas y alturas del mapa del juego, fachadas de Street View (2013 y 2024) */
const VECINOS = [
  { n: 'policia', P: [[2417.5, 3818], [2428, 3817], [2430, 3839], [2440, 3838], [2441, 3848.5], [2421, 3850], [2420, 3843.5]], h: 14.2, p: 4, e: 'sjk', r: 'losa', en: [2421.2, 3833.8] },
  { n: 'comando', P: [[2397, 3845.5], [2396, 3833.5], [2418.5, 3831.5], [2420, 3843.5]], h: 7.6, p: 2, e: 'sjk', r: 'verde', en: [2421.2, 3833.8] },
  { n: 'sofi', P: [[2371, 3848.5], [2388, 3846.5], [2389, 3854], [2386.5, 3856], [2369.5, 3858], [2368.5, 3848.5]], h: 13.2, p: 4, e: 'sjs', r: 'gris', en: [2378.8, 3851.9] },
  { n: 'blanco', P: [[2307.5, 3852.5], [2313, 3852], [2313.5, 3859.5], [2308.5, 3860]], h: 7, p: 2, e: 'sjb', r: 'fib', en: [2311.2, 3856.5] }
].map(e => (e.P = ccw(e.P), e));

/* ───────── antes de levantar la ciudad ─────────
   copas de la foto aérea [x, y, radio]; el tronco se corre al prado más cercano */
const COPAS = [[2350, 3903, 7], [2334, 3903, 5], [2317.6, 3897, 3], [2318.4, 3888.6, 3], [2331, 3892.4, 6], [2337, 3884.6, 5.5], [2345, 3897.6, 5], [2360, 3897.2, 4.5], [2366, 3900, 5], [2383, 3897.6, 6], [2387, 3889, 5.5], [2377, 3885.6, 5], [2371.6, 3882.4, 5], [2364, 3872.6, 6.5], [2373.4, 3875.4, 5], [2354.6, 3880.6, 5], [2344, 3886.4, 5], [2346, 3876, 4.5], [2330.4, 3880, 4.5], [2383, 3876.6, 4],
  [2410, 3893, 5], [2406.4, 3886, 3.4], [2414.6, 3889.4, 4], [2421.4, 3891.4, 3.4], [2407, 3875, 4], [2412.4, 3872, 5], [2418.6, 3875.4, 4], [2408.4, 3869, 3.6], [2466.4, 3885, 4.6], [2476.4, 3884, 5], [2469, 3877, 6], [2478, 3874, 4.6], [2464.6, 3870, 5.4], [2472.6, 3866.6, 5.6], [2466, 3862, 4], [2450.6, 3864.4, 3.4], [2438, 3867, 3], [2430.6, 3866.6, 3]];
const BAHIA = [2421, 2472];   /* la fila de taxis de la carrera 4.ª (x) */
const eje4 = x => lerp(N25[1], N24[1], (x - N25[0]) / (N24[0] - N25[0])), E4 = un(N25, N24), S4 = [E4[1], -E4[0]], c4 = (x, o) => [x + S4[0] * o, eje4(x) + S4[1] * o];   /* o: metros al sur del eje */
export function prepSanJorge() {
  if (!SJOR.pad || !W.cellPT || !W.bHide) return;
  for (const e of VECINOS) for (let b = 0; b < W.nb; b++) if (Math.hypot(W.bCx[b] - e.en[0], W.bCy[b] - e.en[1]) < 2) { W.bHide[b] = 1; e.ok = true; }
  for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (x < 2300 || x > 2500 || y < 3855 || y > 4006) continue; if (!W.bHide[b] && (dentro(x, y, MH) || dentro(x, y, PG) || dentro(x, y, PP))) { W.bHide[b] = 1; SJOR.ocultos++; } }
  { const prev = W.sinZona; W.sinZona = (x, y) => (prev && prev(x, y)) || (x > 2300 && x < 2500 && y > 3855 && y < 4006 && (dentro(x, y, PG) || dentro(x, y, PP) || dentro(x, y, MH))); }
  const m = new Mascara(2300, 3852, 2502, 4008, 2); m.poli(PG, 1); m.poli(PP, 1); m.poli(MH, 1); m.aplica();
  /* la bahía de taxis: ahí el andén y los postes los pone este módulo */
  for (const Q of W.ways || []) { if (Q.cls > 2 || Q.rio) continue; let toca = false; for (let k = 0; k < Q.length; k += 2) if (Math.hypot(Q[k] - N24[0], Q[k + 1] - N24[1]) < 1.5 || Math.hypot(Q[k] - N25[0], Q[k + 1] - N25[1]) < 1.5) toca = true; if (!toca) continue;
    const e = (x, y) => x > BAHIA[0] && x < BAHIA[1] && Math.abs(y - eje4(x)) < 9; { const p = Q.sinAndenSeg; Q.sinAndenSeg = (a, b, c, d) => (p && p(a, b, c, d)) || e((a + c) / 2, (b + d) / 2); } for (const h of ['sinPoste', 'sinFarola']) { const p = Q[h]; Q[h] = (x, y) => (p && p(x, y)) || e(x, y); } }
  if (MAPA.labels) for (const [n, x, y] of [['Parque Gaitán', 2347, 3886], ['Hospital San Jorge', 2410, 3945]]) if (!MAPA.labels.some(l => l[0] === n)) MAPA.labels.push([n, x, y, 2]);
  const R = rnd(1948), T = [], sitio = (x, y) => { for (let r = 0; r < 9; r += .5) for (let k = 0; k < 16; k++) { const a = k / 16 * 6.2832, u = x + Math.cos(a) * r, v = y + Math.sin(a) * r; if (prado(u, v, 1) && T.every(t => Math.hypot(t[0] - u, t[1] - v) > 2.4)) return [u, v]; } return null; };
  for (const [x, y, r] of COPAS) { const p = sitio(x, y); if (!p) continue; T.push(p); const u = R(), v = R(), z = gzRaw(p[0], p[1]) + .1;
    if (r >= 5.5) arbol(p[0], p[1], (x < 2392 ? 18 : 14) + v * 4, u < .5 ? 'saman' : u < .8 ? 'ficus' : 'mango', { z, ancho: r * 2.3 }); else if (r >= 4) arbol(p[0], p[1], (x < 2392 ? 13 : 10) + v * 3.5, u < .4 ? 'mango' : u < .7 ? 'ficus' : 'guayacan', { z, ancho: r * 2.3 }); else arbol(p[0], p[1], 6 + v * 2.5, u < .4 ? 'almendro' : u < .7 ? 'guayacan' : 'plumosa', { z, ancho: r * 2.3 }); SJOR.arboles++; p[2] = r; }
  /* matas al borde de los prados */
  for (const q of PRADOS) for (let k = 0; k < Math.abs(areaP(q.P)) / 26; k++) { const x = lerp(q.bb[0], q.bb[2], R()), y = lerp(q.bb[1], q.bb[3], R()); if (prado(x, y, .7) && T.every(t => Math.hypot(t[0] - x, t[1] - y) > 1.4)) arbol(x, y, .7 + R() * .6, ['arbusto', 'duranta', 'flor', 'mata'][(R() * 4) | 0], { z: gzRaw(x, y) + .18 }); }
  SJOR.troncos = T; SJOR.ready = true;
}

/* ───────── fachadas: lienzos de 4 vanos × 4 filas (dos pisos tipo, planta baja y zócalo), como los de bloques.js ───────── */
const F = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const vid = (c, x, y, w, h, a, b) => { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, a || '#33424c'); g.addColorStop(1, b || '#6b808a'); c.fillStyle = g; c.fillRect(x, y, w, h); };
const mancha = (c, R, n) => { for (let k = 0; k < n; k++) F(c, R() * BW, R() * SH, .06 + R() * .3, .1 + R() * .7, R() < .6 ? 'rgba(70,64,50,.045)' : 'rgba(255,255,255,.07)'); };
const on = (r, b) => (r * 5 + b * 11 + 2) % 5 < 3, luz = (c, r, b, x, y, w, h) => F(c, x, y, w, h, on(r, b) ? ((r + b) % 2 ? '#e8f0ff' : '#ffe2b0') : '#14181c');
const VENT = {
  /* bloque de 1948: pañete crema, dos ventanas por vano y cornisa corrida */
  sjm(c, r, b, n, R) { const v = r === 3 ? [] : [[.42, .95, 1.1, 1.65], [2.08, .95, 1.1, 1.65]]; if (n) return v.forEach((w, q) => luz(c, r, b + q, ...w));
    F(c, 0, 0, BW, SH, r === 3 ? '#a9a394' : '#e9e2cd'); mancha(c, R, 60); for (const w of v) { F(c, w[0] - .08, w[1] - .1, w[2] + .16, w[3] + .18, '#f6f2e6'); vid(c, ...w); F(c, w[0] + w[2] / 2 - .025, w[1], .05, w[3], '#eceade'); F(c, w[0], w[1] + 1.1, w[2], .05, '#eceade'); F(c, w[0] - .12, w[1] - .16, w[2] + .24, .08, '#c9c1aa'); }
    F(c, 0, 0, BW, .14, '#d6cdb4'); F(c, 0, .14, BW, .03, 'rgba(0,0,0,.18)'); },
  /* los frentes nuevos: blanco con ventana corrida entre franjas azules */
  sjf(c, r, b, n, R) { const v = r === 3 ? null : r === 2 && b === 1 ? [.5, 0, 2.6, 2.5] : [.32, 1.05, BW - .34, 1.35]; if (n) return v && luz(c, r, b, ...v);
    F(c, 0, 0, BW, SH, r === 3 ? '#a7a69f' : '#f0f0ec'); mancha(c, R, 40); if (!v) return; F(c, v[0] - .06, v[1] - .05, v[2] + .1, v[3] + .1, '#c3c8ca'); vid(c, ...v, '#2f4350', '#6f8b98'); for (let x = v[0] + .8; x < v[0] + v[2] - .2; x += .82) F(c, x, v[1], .05, v[3], '#dfe3e4'); F(c, 0, 2.75, BW, .16, '#3f78a8'); F(c, 0, 0, BW, .05, 'rgba(0,0,0,.2)'); },
  /* entrada y su ala baja: crema con ventanal de cuadrícula negra (Street View, 2024) */
  sjo(c, r, b, n, R) { const v = r === 3 ? null : r === 2 ? [.25, 0, BW - .5, 2.7] : [.25, .6, BW - .5, 2.2]; if (n) return v && luz(c, r, b, ...v);
    F(c, 0, 0, BW, SH, r === 3 ? '#8f8a7c' : '#e5dfcf'); mancha(c, R, 50); if (!v) return; F(c, v[0] - .07, v[1] - .05, v[2] + .14, v[3] + .1, '#1d1f20'); vid(c, ...v, '#2b3a41', '#7d9096'); for (let x = v[0] + .5; x < v[0] + v[2] - .1; x += .5) F(c, x, v[1], .045, v[3], '#1d1f20'); for (let y = v[1] + .44; y < v[1] + v[3] - .1; y += .44) F(c, v[0], y, v[2], .045, '#1d1f20'); },
  /* urgencias y el frente oriental: blanco grisáceo, ventanas sueltas de vidrio verdoso */
  sju(c, r, b, n, R) { const v = r === 3 || b === 3 ? null : r === 2 ? [1.1, 1.5, 1.4, .8] : [.7, 1.2, 2, 1.15]; if (n) return v && luz(c, r, b, ...v);
    F(c, 0, 0, BW, SH, r === 3 ? '#a09d94' : '#dcdcd4'); mancha(c, R, 70); if (r < 2) F(c, 0, 0, BW, .04, 'rgba(0,0,0,.16)'); if (!v) return; F(c, v[0] - .05, v[1] - .05, v[2] + .1, v[3] + .1, '#f0f0ea'); vid(c, ...v, '#3f6a66', '#86aaa4'); F(c, v[0] + v[2] / 2, v[1], .05, v[3], '#e6e8e4'); },
  /* torre de la esquina de la calle 26: blanca, de aristas curvas y ventanitas dispersas */
  sjc(c, r, b, n, R) { const v = r === 3 ? [] : [[[.5, 2, .5, .6], [1.15, 2, .32, .6], [2.6, 1, .4, .75]], [[1.3, .8, .4, .5]], [[.4, 1.3, .32, .8], [2, 2.1, .7, .45]], [[2.3, .7, .5, .75], [2.3, 1.7, .5, .3]]][(b + r) % 4]; if (n) return v.forEach(w => luz(c, r, b, ...w));
    F(c, 0, 0, BW, SH, r === 3 ? '#8b8b84' : '#ecebe5'); mancha(c, R, 40); F(c, 0, 0, BW, .035, 'rgba(0,0,0,.14)'); for (const w of v) { vid(c, ...w, '#1f2a2f', '#55666c'); F(c, w[0], w[1] - .05, w[2], .05, '#c9c7bd'); } },
  /* comando de la Policía: fajas blancas y verde grisáceo con ventana corrida */
  sjk(c, r, b, n, R) { const v = r === 3 ? null : r === 2 ? (b === 1 ? [1, 0, 1.4, 2.3] : [.6, 1.1, 2.3, 1.2]) : [0, 1.15, BW, 1.3]; if (n) return v && luz(c, r, b, ...v);
    F(c, 0, 0, BW, SH, r === 3 ? '#8a8a76' : '#eceae2'); mancha(c, R, 40); if (r === 2) F(c, 0, 0, BW, 1.05, '#8d8d78'); if (r < 2) { F(c, 0, .12, BW, .3, '#8d8d78'); F(c, 0, 0, BW, .06, 'rgba(0,0,0,.3)'); } if (!v) return; vid(c, ...v, '#2a2f31', '#737b7a'); if (r === 2 && b === 1) F(c, ...v, '#5a3d28'); for (let x = v[0]; x < v[0] + v[2]; x += .9) F(c, x, v[1], .05, v[3], '#4b4038'); },
  /* esquina de la calle 25: terracota con fajas crema; en la planta baja, ladrillo claro y persianas */
  sjs(c, r, b, n, R) { const v = r === 2 ? null : r === 3 ? null : [.5, .8, 2.5, 1.7]; if (n) return v && luz(c, r, b, ...v);
    F(c, 0, 0, BW, SH, r === 3 ? '#8f8577' : r === 2 ? '#c79a6c' : '#a24b36'); mancha(c, R, 50); if (r < 2) { F(c, 0, 0, BW, .3, '#cdb684'); F(c, 0, 1.6, BW, .14, '#cdb684'); }
    if (r === 2) { for (let y = .1; y < 2.6; y += .16) F(c, 0, y, BW, .02, 'rgba(90,50,20,.3)'); F(c, .5, 0, 2.6, 2.4, '#dadad4'); for (let y = .1; y < 2.4; y += .12) F(c, .5, y, 2.6, .025, 'rgba(0,0,0,.18)'); F(c, 0, 2.7, BW, .8, '#e0a02c'); } if (v) { F(c, v[0] - .06, v[1] - .06, v[2] + .12, v[3] + .12, '#c9ccc9'); vid(c, ...v); for (const x of [.8, 1.65]) F(c, v[0] + x, v[1], .05, v[3], '#c9ccc9'); F(c, v[0] - .1, v[1] - .14, v[2] + .2, .1, '#5d4a40'); } },
  /* esquina de la calle 26: crema sucio con faja y marcos rojos */
  sjb(c, r, b, n, R) { const v = r === 3 ? null : r === 2 ? (b % 2 ? [.9, 0, 1.7, 2.3] : null) : [1, 1, 1.5, 1.4]; if (n) return v && luz(c, r, b, ...v);
    F(c, 0, 0, BW, SH, r === 3 ? '#8c8069' : '#d6ccb4'); mancha(c, R, 140); if (r === 2) { F(c, 0, 0, BW, .9, '#9c8768'); F(c, 0, 3.2, BW, .3, '#a8332c'); } if (!v) return; F(c, v[0] - .1, v[1] - (r === 2 ? 0 : .1), v[2] + .2, v[3] + .2, r === 2 ? '#b8322c' : '#e6e2d8'); vid(c, ...v, '#23282a', '#5b6668'); if (r < 2) for (let x = .25; x < 1.5; x += .25) F(c, v[0] + x, v[1], .025, v[3], '#e6e2d8'); },
  /* pabellones: pañete blanco con zócalo y ventana sencilla */
  sjp(c, r, b, n, R) { const v = r === 3 ? null : r === 2 && b === 2 ? [1.15, 0, 1.2, 2.2] : [.95, 1, 1.7, 1.3]; if (n) return v && luz(c, r, b, ...v);
    F(c, 0, 0, BW, SH, r === 3 ? '#9d9a90' : '#ece8dc'); mancha(c, R, 60); if (r === 2) F(c, 0, 0, BW, .8, '#7d9db2'); if (!v) return; F(c, v[0] - .06, v[1] - .06, v[2] + .12, v[3] + .12, '#f7f5ee'); vid(c, ...v); F(c, v[0] + v[2] / 2 - .02, v[1], .05, v[3], '#e9e8e0'); }
};
function fachadas() {
  const out = {}; let s = 311;
  for (const k in VENT) { const L = noche => { const N = noche ? 256 : 1024, q = N / 4, R = rnd(s += 97), t = tex(N, N, c => { for (let r = 0; r < 4; r++) for (let b = 0; b < 4; b++) { c.save(); c.beginPath(); c.rect(b * q, r * q, q, q); c.clip(); c.translate(b * q, (r + 1) * q); c.scale(q / BW, -q / SH); if (noche) F(c, 0, 0, BW, SH, '#000'); VENT[k](c, r, b, noche, R); c.restore(); } }); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; return t; };
    const m = new THREE.MeshStandardMaterial({ map: L(false), emissiveMap: L(true), emissive: 0xffffff, emissiveIntensity: 0, roughness: .9, metalness: 0, side: THREE.DoubleSide, vertexColors: true }); m.userData.night = .9; out[k] = m; }
  TRK.nightMats = (TRK.nightMats || []).concat(Object.values(out)); return out;
}
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const mota = (c, R, w, h, n, cols) => { for (let k = 0; k < n; k++) F(c, R() * w, R() * h, 1 + R() * 3, 1 + R() * 3, cols[(R() * cols.length) | 0]); };
function calcas() {
  const A = new Lienzo(2048, 1024), cruz = (d, x, y, a, col) => { d.rr(x - a / 6, y - a / 2, a / 3, a, col); d.rr(x - a / 2, y - a / 6, a, a / 3, col); };
  const brilla = (d, t, x, y, a, col) => { d.texto(t, x, y, a, col, '700', PALO); d.e.fillStyle = col; d.e.font = d.c.font; d.e.textAlign = 'center'; d.e.fillText(t, d.X(x), d.Y(y)); };
  A.add('hosp', 9.6, 2, 110, d => { d.rr(0, 0, 9.6, 2, '#97603a'); const c = d.c; c.fillStyle = '#d8d4c6'; c.beginPath(); c.ellipse(d.X(1.35), d.Y(1), Math.abs(d.X(1) - d.X(0)), Math.abs(d.X(.72) - d.X(0)), 0, 0, 6.3); c.fill(); c.fillStyle = '#7f8a6a'; c.beginPath(); c.ellipse(d.X(1.35), d.Y(.95), Math.abs(d.X(.72) - d.X(0)), Math.abs(d.X(.46) - d.X(0)), 0, 0, 6.3); c.fill(); d.rr(1.15, .7, .4, .4, '#d8d4c6'); brilla(d, 'Hospital Universitario', 5.9, 1.12, .62, '#3b3424'); brilla(d, 'S a n   J o r g e', 5.9, .38, .52, '#3b3424'); });
  A.add('urg', 6.4, 1.1, 110, d => { d.rr(0, 0, 6.4, 1.1, '#e8e7e0'); d.texto('U R G E N C I A S', 3.2, .25, .66, '#a8873a', '700', PALO); });
  A.add('cen', 1.9, 1.1, 110, d => { d.rr(0, 0, 1.9, 1.1, '#f2f3ef'); d.texto('HOSPITAL', .95, .55, .26, '#3d7a5a', '700', PALO); d.texto('SAN JORGE', .95, .22, .2, '#4b4b48', '700', PALO); });
  A.add('sofi', 5, .8, 110, d => { d.rr(0, 0, 5, .8, '#e59a24'); d.texto('SOFI', 1.5, .17, .6, '#7a2a6a', '700', PALO); d.texto('PANADERÍA', 3.7, .28, .3, '#8a2f1c', '700', PALO); });
  A.add('blan', 2.6, .75, 110, d => { d.rr(0, 0, 2.6, .75, '#2b78b8'); d.texto('CAFETERÍA', 1.3, .47, .19, '#ffffff', '700', PALO); d.texto('BLANCO Y ROJO', 1.3, .14, .25, '#f4d533', '700', PALO); });
  A.add('pol', 7, .8, 100, d => { d.rr(0, 0, 7, .8, '#eceae2'); d.texto('POLICÍA NACIONAL', 3.5, .2, .5, '#2f4a35', '700', PALO); });
  /* piedra laja verdosa y ventanal de la entrada: 9,6 × 7,6 m */
  A.add('ent', 9.6, 7.6, 60, d => { const q = rnd(55), C = ['#6f7f6c', '#7d8c78', '#63735f', '#8a9683', '#74806a']; d.rr(0, 0, 9.6, 7.6, '#9aa392'); for (let y = 0; y < 7.6; y += .32) for (let x = -(q() * .4); x < 9.6; x += .3 + q() * .3) { const a = Math.max(0, x) + .02, w = Math.min(9.6, x + .26 + q() * .2) - a; if (w > .05) d.rr(a, y + .02, w, Math.max(.04, Math.min(.24 + q() * .06, 7.58 - y)), C[(q() * 5) | 0]); }
    d.rr(2.7, 0, 4.2, 7.6, '#1d1f20'); for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) { const y = 2.55 + j * .56, x = 2.75 + i * .69; d.grad(x, y, .64, .51, '#33434a', '#8ea0a4'); d.luz(x, y, .64, .51, '#ffe2b0'); } for (let i = 0; i < 3; i++) { d.grad(2.8 + i * 1.37, .05, 1.28, 2.3, '#2c3a42', '#5b6f78'); d.luz(2.8 + i * 1.37, .05, 1.28, 2.3, '#fff0d0'); } });
  A.add('cai', 2.6, .55, 110, d => { d.rr(0, 0, 2.6, .55, '#14532f'); brilla(d, 'CAI  POLICÍA', 1.3, .15, .3, '#ffffff'); });
  A.add('gai', .9, .5, 160, d => { d.rr(0, 0, .9, .5, '#8f7a48'); d.texto('JORGE ELIÉCER', .45, .3, .09, '#2c2414', '700', PALO); d.texto('GAITÁN', .45, .12, .13, '#2c2414', '700', PALO); });
  A.add('amb', 3, 1.5, 90, d => { d.rr(0, 0, 3, 1.5, '#f4f4f1'); d.rr(0, .5, 3, .26, '#3f9a52'); d.texto('AMBULANCIA', 1.5, .95, .3, '#c4262b', '700', PALO); });
  A.add('ven', 1.4, 1, 110, d => { d.rr(0, 0, 1.4, 1, '#e9ebe8'); d.grad(.07, .07, .6, .86, '#2c3a42', '#647a84'); d.grad(.73, .07, .6, .86, '#2c3a42', '#647a84'); d.luz(.07, .07, .6, .86, '#ffe2b0'); });
  A.add('pta', 1, 2.1, 100, d => { d.rr(0, 0, 1, 2.1, '#14532f'); d.grad(.14, 1, .72, .95, '#2c3a42', '#647a84'); d.luz(.14, 1, .72, .95, '#ffe2b0'); });
  return A;
}

/* ───────── la obra ───────── */
export function buildSanJorge() {
  if (!SJOR.ready) return;
  const O = new Obra('sanjorge'), Om = new Obra('sanjorge-menudo'), S = O.S, M = O.M, R = rnd(4024), K = kit(Om), LUCES = []; O.E = Object.assign({}, O.E, fachadas());
  const std = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .85, metalness: 0 }, o || {})), piso = (t, f) => new THREE.MeshStandardMaterial({ map: t, roughness: .93, metalness: 0, polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: f * 2 });
  const A = calcas(), cal = A.mat(1), Bc = Om.buf(cal, false); TRK.nightMats = (TRK.nightMats || []).concat([cal]);
  const mLadM = std(0x9a5340), mBor = std(0xb9b6ac), mMuro = std(0xc2bdae), mAcero = std(0x2f6f4a, { roughness: .6 }), mTerr = std(0xa8492f), mBei = std(0xd9cfb8), mAma = std(0xe2b32c), mAzul = std(0x2f6fb5), mRojo = std(0xc23b2e), mBla = std(0xf0efea), mBro = std(0x4f4232, { roughness: .45, metalness: .5 }), mSet = std(0x4d7a34), MA = { pintura: std(0xffffff, { vertexColors: true, roughness: .42, metalness: .15, side: THREE.DoubleSide }) };
  const tLad = rep(tex(256, 256, (c, w, h) => { const q = rnd(77), C = ['#a9573d', '#9d4d37', '#b46246', '#924632']; F(c, 0, 0, w, h, '#75604f'); for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) F(c, (i + (j & 1) * .5) * 64 + 1, j * 32 + 1, 62, 30, C[(q() * 4) | 0]); mota(c, q, w, h, 2200, ['rgba(40,20,10,.12)', 'rgba(255,220,190,.08)']); }));
  const mLad = piso(tLad, -2.5), Bk = O.buf(mBor), Bs = O.bs(S.con), Bg = O.bs(S.pas), Bl = O.bs(mLad), uv = t => (x, y) => [x / t, y / t], z0 = (x, y) => gzRaw(x, y);
  /* canto vertical de un piso, de h0 a h1 sobre el relieve */
  const canto = (P, h0, h1, B) => { for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)); for (let q = 0; q < n; q++) { const u = mix(a, b, q / n), v = mix(a, b, (q + 1) / n), zu = z0(...u), zv = z0(...v); (B || Bk).quad(p3(u, zu + h0), p3(v, zv + h0), p3(v, zv + h1), p3(u, zu + h1)); } } };

  /* 1. pisos de los dos medios parques, esquinas de ladrillo y prados con su bordillo */
  const DP = .13; drape(Bs, PG, [], DP, uv(3), 6, z0); drape(Bs, PP, [FOSO], DP, uv(3), 6, z0); canto(PG, -.3, DP); canto(PP, -.3, DP);
  for (const Q of [[[2305, 3868], [2320, 3868], [2320.4, 3874.4], [2318.6, 3879], [2305, 3880]], [[2310, 3903.6], [2317.4, 3903.4], [2322.6, 3900.9], [2325, 3904.8], [2324.6, 3911], [2310, 3911]], [[2376, 3860], [2390, 3860], [2390, 3870.4], [2387, 3870], [2378.8, 3868.4]]]) { const P = recorta(Q, PG); if (P.length > 2) drape(Bl, ccw(P), [], DP + .015, uv(1.2), 6, z0); }
  for (const q of PRADOS) { const P = q.P, I = corrido(P, -.16); if (P.length < 3) continue; canto(P, 0, .3); for (let k = 0; k < P.length; k++) { const k1 = (k + 1) % P.length, h = p => p3(p, z0(p[0], p[1]) + .3); Bk.quad(h(P[k]), h(P[k1]), h(I[k1]), h(I[k])); } drape(Bg, I, [], .27, uv(4), 6, z0); SJOR.prados++; }

  /* 2. la plazoleta hundida: piso, muros, gradería al occidente, bajada al norte y baranda */
  { const zf = () => ZF, U = 31.65, V = 18.6; drape(Bs, FOSO, [], .06, uv(3), 6, zf);
    for (let k = 0; k < 4; k++) { const a = FOSO[k], b = FOSO[(k + 1) % 4], n = 8, d = un(a, b); for (let q = 0; q < n; q++) { const u = mix(a, b, q / n), v = mix(a, b, (q + 1) / n), zu = Math.max(ZF + .1, z0(...u) + .5), zv = Math.max(ZF + .1, z0(...v) + .5), B = O.buf(mLadM); const paso = k === 2 && (q === 3 || q === 4); if (paso) { continue; }
        const o = .22, f = p => [p[0] + d[1] * o, p[1] - d[0] * o], u2 = f(u), v2 = f(v); B.quad(p3(v, ZF - .2), p3(u, ZF - .2), p3(u, zu), p3(v, zv)); B.quad(p3(u2, zu - 1), p3(v2, zv - 1), p3(v2, zv), p3(u2, zu)); B.quad(p3(u, zu), p3(u2, zu), p3(v2, zv), p3(v, zv));
        if (k !== 3) { const m = mix(u, u2, .5), m2 = mix(v, v2, .5); for (const h of [.1, 1.5]) beam(Om.parts, p3(m, zu + h), p3(m2, zv + h), .05, .05, M.poste, false); for (let i = 0; i < 9; i++) { const g = mix(m, m2, i / 9); box(Om.parts, g, lerp(zu, zv, i / 9), .035, .035, 1.6, d, M.poste, false); } cyl(Om.parts, m, zu, .05, .05, 1.75, M.poste, 6, false); } } }
    const zO = z0(...fo(0, 9)) + .1, hg = Math.max(.25, (zO - ZF) / 4); for (let i = 0; i < 4; i++) box(O.parts, fo(.25 + .35 * (4 - i), 9.2), ZF, V - 3, .7 * (4 - i), hg * (i + 1), FN, M.hormigon);
    { const a = mix(FOSO[2], FOSO[3], .375), b = mix(FOSO[2], FOSO[3], .625), m = mix(a, b, .5), zt = z0(...m) + DP, n = Math.max(1, Math.ceil((zt - ZF) / .17)), L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let i = 0; i < n; i++) box(O.parts, [m[0] - FN[0] * (.17 + .34 * i), m[1] - FN[1] * (.17 + .34 * i)], ZF, L, .36, (zt - ZF) * (1 - i / n), FE, M.hormigon); }
    /* piso pintado: la media luna del teatrín y el anillo de la matera redonda */
    const media = piso(tex(512, 512, (c, w, h) => { const q = rnd(12), an = (r, a0, a1, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, h / 2); c.arc(0, h / 2, r * w, a0, a1); c.fill(); }; c.clearRect(0, 0, w, h); an(.5, -1.571, 1.571, '#d3b468'); an(.47, -1.571, -.9, '#c98a4a'); an(.4, -1.571, 1.571, '#b9604c'); an(.4, -1.571, -1.05, '#5b6f9c'); an(.4, 1.05, 1.571, '#6a5f94'); an(.16, -1.571, 1.571, '#d9c58c'); mota(c, q, w / 2, h, 5000, ['rgba(40,30,20,.09)', 'rgba(255,240,220,.07)']); }), -3), Bm = O.bs(media), N = 24;
    for (let k = 0; k < N; k++) { const a0 = -Math.PI / 2 + Math.PI * k / N, a1 = -Math.PI / 2 + Math.PI * (k + 1) / N, q = a => p3(fo(3.2 + Math.cos(a) * 7.2, 9.3 + Math.sin(a) * 7.2), ZF + .08), t = a => [Math.cos(a) * .5, .5 + Math.sin(a) * .5]; Bm.tri(p3(fo(3.2, 9.3), ZF + .08), q(a0), q(a1), [0, .5, ...t(a0), ...t(a1)]); }
    const c = fo(16.4, 7.4), an = piso(tex(256, 256, (g, w, h) => { g.fillStyle = '#cdb27a'; g.beginPath(); g.arc(w / 2, h / 2, w / 2, 0, 6.3); g.fill(); g.fillStyle = '#e4dcc2'; g.beginPath(); g.arc(w / 2, h / 2, w * .36, 0, 6.3); g.fill(); }), -3), Ba = O.bs(an); for (let k = 0; k < N; k++) { const q = a => p3([c[0] + Math.cos(a) * 3, c[1] + Math.sin(a) * 3], ZF + .08), t = a => [.5 + Math.cos(a) * .5, .5 + Math.sin(a) * .5], a0 = k / N * 6.2832, a1 = (k + 1) / N * 6.2832; Ba.tri(p3(c, ZF + .08), q(a0), q(a1), [.5, .5, ...t(a0), ...t(a1)]); }
    cyl(O.parts, c, ZF, 1.35, 1.35, .5, mMuro, 24); cyl(O.parts, c, ZF + .42, 1.15, 1.15, .12, mSet, 20, false);
    /* juegos: columpio y rodadero */
    { const p = fo(24, 10), q = (u, v) => [p[0] + FE[0] * u + FN[0] * v, p[1] + FE[1] * u + FN[1] * v]; for (const u of [-2, 2]) for (const s of [-1, 1]) beam(Om.parts, p3(q(u, s * .9), ZF), p3(q(u, 0), ZF + 2.3), .07, .07, mAzul); beam(Om.parts, p3(q(-2, 0), ZF + 2.3), p3(q(2, 0), ZF + 2.3), .08, .08, mRojo); for (const u of [-1, 1]) { for (const s of [-.22, .22]) beam(Om.parts, p3(q(u + s, 0), ZF + .55), p3(q(u + s, 0), ZF + 2.28), .02, .02, M.poste, false); box(Om.parts, q(u, 0), ZF + .5, .5, .22, .05, FE, mAma, false); }
      const r = fo(25, 4.4), s = (u, v) => [r[0] + FE[0] * u + FN[0] * v, r[1] + FE[1] * u + FN[1] * v]; box(Om.parts, r, ZF + 1.3, 1, 1, .08, FE, mAma); for (const [u, v] of [[-.45, -.45], [.45, -.45], [-.45, .45], [.45, .45]]) cyl(Om.parts, s(u, v), ZF, .05, .05, 2.6, mRojo, 6); beam(Om.parts, p3(s(-.5, 0), ZF + 1.34), p3(s(-2.8, 0), ZF + .25), .55, .06, mAzul); for (let i = 1; i < 5; i++) box(Om.parts, s(.55 + .12 * (5 - i), 0), ZF + i * .26, .06, .7, .05, FE, M.poste, false); }
    /* cancha: dos tableros con su arco blanco */
    for (const [u, s] of [[5.2, 1], [30, -1]]) { const q = (a, v) => fo(u + a * s, 9.3 + v), v0 = 0; for (const v of [-1.5, 1.5]) cyl(Om.parts, q(0, v), ZF, .05, .05, 2.05, mBla, 8); beam(Om.parts, p3(q(0, -1.5), ZF + 2.05), p3(q(0, 1.5), ZF + 2.05), .08, .08, mBla); beam(Om.parts, p3(q(0, v0), ZF + 2.05), p3(q(.6, v0), ZF + 3.3), .08, .08, mBla); box(Om.parts, q(.62, v0), ZF + 2.9, .06, 1.8, 1.05, FE, mBla); const N = 14; for (let i = 0; i < N; i++) { const e = t => p3(q(.9 + Math.cos(t) * .23, Math.sin(t) * .23), ZF + 3.05); beam(Om.parts, e(i / N * 6.2832), e((i + 1) / N * 6.2832), .025, .025, mRojo, false); } }
    LUCES.push([...fo(12, 14), ZF], [...fo(26, 14), ZF]); }

  /* 3. mobiliario: bancas y faroles de las sendas, busto y CAI */
  const banca = (p, d) => { const z = z0(...p) + DP; box(Om.parts, p, z + .42, 1.9, .46, .07, d, mAzul); const n = [-d[1], d[0]]; box(Om.parts, [p[0] + n[0] * .24, p[1] + n[1] * .24], z + .55, 1.9, .06, .38, d, mAzul); for (const s of [-.75, .75]) box(Om.parts, [p[0] + d[0] * s, p[1] + d[1] * s], z, .07, .42, .42, d, M.poste); SJOR.bancas++; };
  const farol = (p, dd) => { const z = z0(...p), L = 5.2, d = dd || [1, 0]; cyl(Om.parts, p, z, .07, .05, L, mAcero, 8); let a = p3(p, z + L); for (let i = 1; i <= 6; i++) { const t = i / 6 * 2.4, b = [p[0] + d[0] * (1 - Math.cos(t)) * .7, p[1] + d[1] * (1 - Math.cos(t)) * .7, z + L + Math.sin(t) * .75]; beam(Om.parts, a, b, .06, .06, mAcero, false); a = b; } box(Om.parts, [a[0], a[1]], a[2] - .1, .55, .28, .14, d, mAcero, false); box(Om.parts, [a[0], a[1]], a[2] - .13, .44, .2, .04, d, TRK.lampMat || mBla, false); LUCES.push([p[0], p[1], z0(...p) + .1]); };
  for (const [a, b, s] of [[[2332.1, 3896.5], [2377.1, 3870.5], 1], [[2327.6, 3904.5], [2352.6, 3890.2], -1], [[2358.4, 3886.2], [2386, 3892.4], 1], [[2356, 3889.8], [2387.4, 3897], -1], [[2322, 3874.9], [2372, 3868.8], -1], [[2404.8, 3879.9], [2420.6, 3878.2], 1]]) { const d = un(a, b), n = [-d[1] * s, d[0] * s], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 4, k = 0; t < L - 2; t += 6.5, k++) { const p = [a[0] + d[0] * t + n[0] * .55, a[1] + d[1] * t + n[1] * .55]; if (k % 3 === 2) farol([p[0] - n[0] * .2, p[1] - n[1] * .2], [-n[0], -n[1]]); else banca(p, d); } }
  /* troncos encalados abajo, como en las fotos */
  for (const t of SJOR.troncos) if (t[0] < 2392 && t[2] >= 4) cyl(Om.parts, t, z0(t[0], t[1]) + .2, t[2] >= 5.5 ? .62 : .42, t[2] >= 5.5 ? .56 : .36, .95, mBla, 14, false);
  /* sendero de ladrillo de la calle 25 a la reja de la cancha */
  { const P = recorta([[2394, 3876.6], [2403.4, 3878.2], [2425.6, 3875.4], [2426, 3879.6], [2404, 3882.4], [2394, 3886]], PP); if (P.length > 2) drape(Bl, ccw(P), [], DP + .015, uv(1.2), 6, z0); }
  /* casetas de venta del andén de la carrera 4.ª, de oriente a occidente */
  { const mVer = std(0x7ed13a), mMad = std(0xcdae7e), mGri = std(0x9aa0a0), mTej = std(0xa04a34), B = [[2385.4, mGri, 2.6, mGri], [2379.6, mMad, 2.3, mBla], [2376.6, mMad, 2, mBla], [2371.4, mVer, 2.6, mGri], [2364, mRojo, 3.2, mTej]], P = [0xe0522c, 0xf0c22e, 0x3c9a48, 0xf4f0e4, 0x2f6fb5, 0xe88a2a].map(c => std(c));
    for (const [x, m, w, t] of B) { let y = 3912; while (y > 3895 && !dentro(x, y, PG)) y -= .1; y += .35; const d = un(N25, NM).map(v => -v), n = [-d[1], d[0]], c = [x, y], z = z0(x, y) + DP, q = (u, o) => [x + d[0] * u + n[0] * o, y + d[1] * u + n[1] * o]; box(Om.parts, c, z - .03, w, 1.3, .98, d, m); box(Om.parts, q(0, -.55), z + .95, w, .12, 1.25, d, m); for (const s of [-1, 1]) box(Om.parts, q(s * (w / 2 - .05), 0), z + .95, .1, 1.3, 1.25, d, m); box(Om.parts, q(0, .2), z + 2.2, w + .5, 2, .1, d, t);
      for (let i = 0; i < w * 5; i++) for (let j = 0; j < 3; j++) box(Om.parts, q(-w / 2 + .2 + i * .2, j ? -.42 : .35), z + (j ? .98 + (j - 1) * .5 : .96), .15, .16, j ? .28 : .14, d, P[(hash(i * 7 + j * 13 + x) * 6) | 0], false); LUCES.push([...q(0, 1.4), z]); } }
  { const p = SJOR.busto = [2353.2, 3894.6], z = z0(...p) + .27, d = [.9923, -.1242], at = (o, q) => [p[0] - d[1] * o + d[0] * (q || 0), p[1] + d[0] * o + d[1] * (q || 0)];   /* mira al hospital */
    cyl(Om.parts, p, z - .2, 2, 2, .3, M.hormigon, 24); box(Om.parts, p, z + .1, 1.2, 1.2, .25, d, mMuro); box(Om.parts, p, z + .35, .8, .8, 1.6, d, mBla); box(Om.parts, p, z + 1.95, .66, .36, .34, d, mBro); cyl(Om.parts, p, z + 2.27, .1, .1, .16, mBro, 8); const h = new THREE.Mesh(new THREE.SphereGeometry(.19, 14, 10), mBro); h.scale.set(.85, 1.2, 1); h.position.set(p[0], z + 2.58, -p[1]); h.castShadow = true; Om.parts.add(h); K.rotulo(Bc, A, 'gai', at(.41), [-d[1], d[0]], .7, .4, z + 1.2); }
  { const p = SJOR.cai = [2344.4, 3871.3], d = un([2327.9, 3872.4], [2368.1, 3867.9]), n = [d[1], -d[0]], z = z0(...p) + DP; box(Om.parts, p, z - .3, 3.6, 2.6, 3, d, mBla); box(Om.parts, p, z - .28, 3.64, 2.64, 1.1, d, mAcero); box(Om.parts, p, z + 2.7, 4.3, 3.3, .22, d, M.hormigon); const f = u => [p[0] + d[0] * u + n[0] * 1.34, p[1] + d[1] * u + n[1] * 1.34]; K.rotulo(Bc, A, 'cai', f(0), n, 2.6, .55, z + 2.12); K.rotulo(Bc, A, 'ven', f(-.75), n, 1.4, 1, z + 1); K.rotulo(Bc, A, 'pta', f(1), n, .95, 2, z); LUCES.push([...f(0), z]); }

  /* pista de agilidad para perros del Parque de la Policía: malla y obstáculos rojos (foto de 2022; el sitio exacto, a ojo) */
  { const D = [[2463.4, 3872.6], [2478.4, 3870.8], [2477.4, 3861], [2462.6, 3862.6]], zp = p => z0(...p) + .27, mRoj = std(0xb23a34), d = un(D[0], D[1]), n = [-d[1], d[0]], q = (u, v) => [2470.4 + d[0] * u + n[0] * v, 3866.8 + d[1] * u + n[1] * v], bx = (u, v, w, l, h, z, m) => box(Om.parts, q(u, v), zp(q(u, v)) + z, w, l, h, d, m || mRoj, false);
    for (let k = 0; k < 4; k++) { const a = D[k], b = D[(k + 1) % 4], N = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.4); for (let i = 0; i < N; i++) { const u = mix(a, b, i / N), v = mix(a, b, (i + 1) / N), zu = zp(u) - .1, zv = zp(v) - .1; cyl(Om.parts, u, zu, .035, .035, 1.25, M.poste, 6); if (k === 1 && i === 1) continue; for (const h of [.08, .62, 1.22]) beam(Om.parts, p3(u, zu + h), p3(v, zv + h), .035, .035, M.poste, false); } }
    for (const s of [-1, 1]) { const a = q(-3.6 + s * 1.5, 1.6), b = q(-3.6, 1.6); beam(Om.parts, p3(a, zp(a)), p3(b, zp(b) + 1.6), 1.1, .07, mRoj); } bx(3, 2, 2, .9, .1, .55); for (const u of [2.2, 3.8]) bx(u, 2, .12, .8, .55, 0); { const a = q(.4, -2), b = q(5.2, -2); beam(Om.parts, p3(a, zp(a) + .1), p3(q(2, -2), zp(a) + 1), .4, .07, mRoj); beam(Om.parts, p3(q(2, -2), zp(a) + 1), p3(q(4, -2), zp(a) + 1), .4, .07, mRoj); beam(Om.parts, p3(q(4, -2), zp(a) + 1), p3(b, zp(b) + .1), .4, .07, mRoj); for (const u of [2, 4]) bx(u, -2, .1, .36, 1, 0); }
    for (let i = 0; i < 5; i++) { const p = q(-5.6 + i * .9, -2.4); cyl(Om.parts, p, zp(p), .035, .035, 1.3, i & 1 ? mAzul : mRoj, 6); } }

  /* 4. la bahía de taxis y los andenes de ese tramo de la carrera 4.ª */
  { const Q = (o0, o1) => ccw([c4(BAHIA[0], o0), c4(BAHIA[1], o0), c4(BAHIA[1], o1), c4(BAHIA[0], o1)]); drape(O.bs(S.asf), Q(3.4, 7.6), [], DP + .03, uv(4), 6, z0); drape(Bs, Q(-3.5, -5.6), [], DP, uv(3), 6, z0); canto(Q(-3.5, -5.6), -.1, DP); for (let x = BAHIA[0]; x < BAHIA[1]; x += 2) { const p = c4(x + 1, 7.7); box(O.parts, p, z0(...p), 2.02, .18, .32, E4, mBor); }
    const a = .82, d = [E4[0] * Math.cos(a) + S4[0] * Math.sin(a), E4[1] * Math.cos(a) + S4[1] * Math.sin(a)]; for (let x = 2424.5, k = 0; x < 2470; x += 3.7, k++) { if (hash(k + 5) < .16) continue; const p = c4(x, 5.4); auto(Om, MA, p, d, 7, z0(...p) + DP + .04); SJOR.taxis++; } }

  /* 5. el hospital: patio de concreto y los cuerpos */
  drape(Bs, MH, [], .1, uv(4), 7, z0); canto(MH, -.3, .1);
  const tTer = rep(tex(256, 256, (c, w, h) => { const q = rnd(3); F(c, 0, 0, w, h, '#cf8a62'); mota(c, q, w, h, 2500, ['rgba(90,40,20,.1)', 'rgba(255,220,190,.12)']); F(c, 0, 0, w, 10, '#8f4a33'); F(c, 0, 0, 10, h, '#8f4a33'); })), mTer = new THREE.MeshStandardMaterial({ map: tTer, roughness: .9 });
  for (const e of CUERPOS) { const P = e.P, zT = 1400 + e.z, cj = caja(P), inc = e.r === 'dos' || e.r === 'cua', pp = inc ? .3 : .9, col = e.col && rgb(e.col); if (areaP(P) < 0) console.warn('sanjorge: contorno horario', e.n);
    const mk = e.m || e.r, mat = e.r === 'terr' ? mTer : O.T[mk], tl = e.r === 'terr' ? 3 : { losa: 8, gris: 3, met: 2.4, roja: 2.4, fib: 3 }[mk];
    O.muros(P, e.e, zT, e.p, zT - e.p * SH, { pp, sem: P.length * 7 + (P[0][0] | 0), col }); if (e.r === 'dos') O.dosAguas(cj, zT + .3, mat, tl, 1, e.e, { vuelo: .35, pend: .2, col }); else if (e.r === 'cua') O.cuatroAguas(P, null, zT + .25, mat, tl, cj, { pend: .22, alto: 2, malla: 4 }); else O.tapa(P, null, zT + .3, mat, tl, cj);
    if (!inc) for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) > .3) beam(O.parts, p3(a, zT + pp), p3(b, zT + pp), .3, .12, mBla, false); } }
  for (const e of VECINOS) { if (!e.ok) continue; const g = Math.min(...e.P.map(p => z0(...p))), zT = Math.max(...e.P.map(p => z0(...p))) + e.h; O.muros(e.P, e.e, zT, e.p, g, { pp: .9, sem: e.n.length }); O.tapa(e.P, null, zT + .3, O.T[e.r], 4, caja(e.P)); for (let k = 0; k < e.P.length; k++) beam(O.parts, p3(e.P[k], zT + .9), p3(e.P[(k + 1) % e.P.length], zT + .9), .28, .12, mBla, false); e.zT = zT;
    const av = (a, b, t, id, w, h, z) => { const d = un(a, b), n = [d[1], -d[0]], m = mix(a, b, t); K.rotulo(Bc, A, id, [m[0] + n[0] * .12, m[1] + n[1] * .12], n, w, h, z); }, zp = q => z0(...q);
    if (e.n === 'policia') { av([2441, 3848.5], [2421, 3850], .5, 'pol', 7, .8, zT - 3.4 * 3 - .1); const d = un([2421, 3850], [2441, 3848.5]); for (let i = 1; i < 4; i++) box(O.parts, [2431.1, 3849.6], zT - e.h + 3.5 * i - .1, 20, .9, .18, d, mBla); for (let i = 0; i < 4; i++) box(O.parts, [2434, 3850.2 + i * .35], zp([2434, 3851]) - .2, 3, .36, .85 - i * .2, d, M.hormigon); }
    if (e.n === 'sofi') { av([2386.5, 3856], [2369.5, 3858], .2, 'sofi', 5, .8, zT - e.h + 2.7); av([2388, 3846.5], [2389, 3854], .6, 'sofi', 5, .8, zT - e.h + 2.7); }
    if (e.n === 'blanco') av([2313.5, 3859.5], [2308.5, 3860], .5, 'blan', 2.6, .75, zT - e.h + 2.5); }
  const cu = n => CUERPOS.find(e => e.n === n);
  /* tambor de la rotonda, lucernario y máquinas de las cubiertas, tanques del nudo, matas de la terraza */
  cyl(O.parts, [2482.6, 3930.4], 1403.4, 4.9, 4.9, 3.4, mBla, 36); cyl(O.parts, [2482.6, 3930.4], 1406.8, 5.05, 5.05, .15, M.hormigon, 36);
  { const d = un([2411, 3949.9], [2447.1, 3945.4]); box(O.parts, [2428.4, 3928.6], 1404.1, 6, 6, 1.1, d, mBla); box(O.parts, [2428.4, 3928.6], 1405.2, 4, 4, .3, d, O.T.vid, false); for (let i = 0; i < 4; i++) box(O.parts, [2441.4 - i * .28, 3917.4 + i * 3.4], 1404.1, 3.8, 2.5, 1.2, d, mBla); for (const [x, y, w, l, h] of [[2420.6, 3943, 1.3, 5, 1.2], [2423, 3942.6, 1.3, 5, 1.2], [2429.6, 3942.4, 4.6, 3.6, 2.2], [2403.4, 3944, 3, 8, 1.8], [2398, 3936, 2, 3, 1.4]]) box(O.parts, [x, y], 1403.9, w, l, h, d, M.poste); }
  for (const [x, y] of [[2410, 3964.6], [2413.6, 3964.2], [2411.6, 3960]]) cyl(O.parts, [x, y], 1411.5, 1.25, 1.2, 1.9, M.oscuro, 14); box(O.parts, [2413, 3957], 1411.5, 5, 4, 2.6, [.992, -.122], mBla);
  for (const [x, y] of [[2329, 3951], [2333, 3947], [2329.6, 3941], [2334.6, 3936.4], [2330, 3933], [2333.4, 3941.6]]) { box(O.parts, [x, y], 1406.8, 1.1, 1.1, .5, [1, 0], mLad2(std)); arbol(x, y, 1.5 + R() * .7, 'arbusto', { z: 1407.2 }); }
  /* costado terracota de la torre curva, sobre la calle 26, y su verja negra */
  { const P = cu('curvo').P, B = O.buf(mTerr); for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], d = un(a, b), n = [d[1], -d[0]]; if (n[0] > -.1 || (a[1] + b[1]) / 2 < 3936) continue; const f = (p, z) => [p[0] + n[0] * .08, p[1] + n[1] * .08, z]; B.quad(f(a, z0(...a) - .3), f(b, z0(...b) - .3), f(b, 1407.2), f(a, 1407.2)); }
    const Q = corrido(P, 2.4), G = []; for (let k = 0; k < Q.length; k++) { const a = Q[k], b = Q[(k + 1) % Q.length], d = un(a, b), m = mix(a, b, .5); if (Math.min(d[1], -d[0]) < -.3 && m[0] < 2340 && m[1] < 3955 && Math.hypot(b[0] - a[0], b[1] - a[1]) > .4) G.push([a, b]); }
    for (const [a, b] of G) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .3), d = un(a, b); for (let i = 0; i < n; i++) { const p = mix(a, b, i / n); box(Om.parts, p, z0(...p) + .5, .03, .03, 2.2, d, M.oscuro, false); } for (const h of [.6, 2.6]) beam(Om.parts, p3(a, z0(...a) + h), p3(b, z0(...b) + h), .05, .05, M.oscuro, false); beam(O.parts, p3(a, z0(...a) + .15), p3(b, z0(...b) + .15), .25, .8, mBla); } }
  /* la entrada (carrera 4.ª n.º 24-88): torre de remate ocre volado, laja verdosa, ventanal, marquesina negra y reja blanca */
  { const mOcr = std(0x97603a), mNeg = std(0x232524, { roughness: .6 }), P = cu('pabB').P, a = P[0], b = P[1], d = un(a, b), n = [d[1], -d[0]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), q = (u, o) => [a[0] + d[0] * u + n[0] * o, a[1] + d[1] * u + n[1] * o], z = z0(...q(L / 2, 1)) + .1, zt = 1406.4;
    K.rotulo(Bc, A, 'ent', q(L / 2, .1), n, 9.6, zt - 2.6 - z, z); for (const u of [.3, L - .3]) box(O.parts, q(u, .25), z - .2, .5, .7, zt - 2.4 - z, d, M.hormigon);
    box(O.parts, q(L / 2, .55), zt - 2.7, L + .5, 1.7, 2.8, d, mOcr); K.rotulo(Bc, A, 'hosp', q(L / 2, 1.43), n, 9.4, 1.96, zt - 2.3);
    { const c = q(-.02, -9), w = [-n[0], -n[1]]; box(O.parts, c, zt - 2.7, 18, .3, 2.8, w, mOcr); }   /* el costado del remate, sobre el cuerpo bajo */
    box(O.parts, q(L / 2, 3.1), z + 3.25, L + 5, 4.6, .16, d, mNeg); for (let u = -2; u < L + 2.3; u += 1.2) beam(O.parts, p3(q(u, .9), z + 3.2), p3(q(u, 5.3), z + 3.2), .08, .2, mNeg, false); for (const u of [-2, L / 3, L * 2 / 3, L + 2]) cyl(O.parts, q(u, 5.1), z - .2, .08, .08, 3.5, mNeg, 8);
    /* reja de tubos blancos sobre murete, al occidente */
    const f = u => q(-u, 4.6); for (let u = 3; u < 24; u += .28) { const p = f(u); box(Om.parts, p, z0(...p) + .7, .1, .1, 1.9, d, mBei, false); } for (let u = 4.5; u < 24; u += 3) { const p = f(u); box(O.parts, p, z0(...p) - .2, 3.02, .3, .95, d, M.hormigon); }
    /* cajero: caseta blanca */
    const c = q(L + 1.4, 4.4), zc = z0(...c) + .1; box(O.parts, c, zc - .2, 3.4, 2.4, 3, d, mBla); box(O.parts, c, zc + 2.3, 3.6, 2.6, .5, d, M.poste); K.rotulo(Bc, A, 'ven', [c[0] + n[0] * 1.24, c[1] + n[1] * 1.24], n, 1.9, 1.5, zc + .6);
    /* sombrilla de colores de un puesto */
    { const s0 = q(-1.2, 6.2), zs = z0(...s0) + .1; cyl(Om.parts, s0, zs, .03, .03, 2.2, M.poste, 6); const C = [mRojo, mAma, mAzul, mSet], B = C.map(m => Om.buf(m)); for (let k = 0; k < 8; k++) { const e = t => p3([s0[0] + Math.cos(t) * 1.25, s0[1] + Math.sin(t) * 1.25], zs + 1.95), t0 = k * .7854, t1 = t0 + .7854; B[k % 4].tri(p3(s0, zs + 2.45), e(t0), e(t1)); B[k % 4].tri(p3(s0, zs + 2.44), e(t1), e(t0)); } box(Om.parts, s0, zs, 1.2, .7, .85, d, mBla); }
    LUCES.push([...q(L / 2, 3), z], [...q(-6, 3), z]); }
  { const mOcr = std(0xdfa95a), mOxi = std(0x97603a), mIsla = std(0xe0a81e), W1 = cu('pabA').P, d1 = un(W1[0], W1[1]), n1 = [d1[1], -d1[0]], m1 = mix(W1[0], W1[1], .5); box(O.parts, [m1[0] + n1[0] * .35, m1[1] + n1[1] * .35], 1400.4, 10.6, .9, 2.4, d1, mOxi);   /* franja del ala occidental */
    drape(Bl, [[2369, 3914.6], [2387, 3912.4], [2389, 3917.4], [2387.6, 3920.2], [2364.8, 3923.6]], [], .17, uv(1.2), 6, z0); { const c = [2380, 3916.4], z = z0(...c) + .1; cyl(O.parts, c, z - .2, 1.1, 1.1, .7, mMuro, 20); cyl(O.parts, c, z + .42, .95, .95, .12, mSet, 16, false); arbol(c[0], c[1], 1.6, 'mata', { z: z + .5 }); }
    /* urgencias: pórtico blanco de letras doradas entre dos volúmenes ocres */
    const R0 = cu('rojo').P, a = R0[0], b = R0[1], d = un(a, b), n = [d[1], -d[0]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), q = (u, o) => [a[0] + d[0] * u + n[0] * o, a[1] + d[1] * u + n[1] * o], z = z0(...q(8, 2)) + .1;
    box(O.parts, q(L / 2, .75), z + 3.6, L, 1.7, 1.75, d, mBla); for (const u of [.3, L * .36, L * .66, L - .3]) box(O.parts, q(u, 1.2), z - .2, .4, .5, 3.9, d, mBla); K.rotulo(Bc, A, 'urg', q(L * .5, 1.63), n, 6.4, 1.1, z + 3.95);
    box(O.parts, q(-2.2, -1.2), z - .3, 4.4, 5, 7.2, d, mOcr); K.rotulo(Bc, A, 'cen', q(-2.2, 1.34), n, 1.9, 1.1, z + 5.2);
    { const F0 = cu('frente').P, B = O.buf(mOcr), pan = (p, r) => { const e = un(p, r), m = [e[1] * .07, -e[0] * .07], f = (t, h) => [t[0] + m[0], t[1] + m[1], h]; B.quad(f(p, z0(...p) - .3), f(r, z0(...r) - .3), f(r, 1404.75), f(p, 1404.75)); }; pan(F0[5], F0[0]); pan(F0[0], mix(F0[0], F0[1], .16)); }
    /* isleta con bordillo amarillo y ambulancias */
    { const c = q(6, 5.4), zi = z0(...c) + .1, N = 20, e = (t, k) => [c[0] + d[0] * Math.cos(t) * 2.6 * k + n[0] * Math.sin(t) * 1.2 * k, c[1] + d[1] * Math.cos(t) * 2.6 * k + n[1] * Math.sin(t) * 1.2 * k]; for (let i = 0; i < N; i++) { const u = e(i / N * 6.2832, 1), v = e((i + 1) / N * 6.2832, 1); beam(O.parts, p3(u, zi + .12), p3(v, zi + .12), .22, .3, mIsla); } drape(Bg, ccw(Array.from({ length: N }, (_, i) => e(i / N * 6.2832, .95))), [], .3, uv(3), 6, z0); arbol(c[0], c[1], 2.4, 'plumosa', { z: zi + .15 }); }
    for (const [u, o] of [[2.2, 3.4], [11.6, 3]]) { const g = k => q(u + n[0] * 0, o + k), dd = n, nn = [-d[0], -d[1]], c = q(u, o), f = k => [c[0] + d[0] * k, c[1] + d[1] * k], zc = z0(...c) + .1; box(Om.parts, c, zc + .45, 3.6, 1.95, 1.9, dd, mBla); box(Om.parts, g(2.4), zc + .45, 1.5, 1.85, 1.15, dd, mBla); box(Om.parts, g(2), zc + 1.5, .9, 1.75, .6, dd, M.oscuro); box(Om.parts, g(1.3), zc + 2.35, .35, 1.3, .16, dd, mRojo); for (const k of [-1.1, 2.3]) for (const s of [-.9, .9]) box(Om.parts, q(u + s, o + k), zc + .05, .66, .2, .66, dd, M.oscuro, false); K.rotulo(Bc, A, 'amb', f(.99), d, 3, 1.5, zc + .6); K.rotulo(Bc, A, 'amb', f(-.99), nn, 3, 1.5, zc + .6); }
    LUCES.push([...q(4, 4), z], [...q(11, 4), z]); }
  /* matera del frente y sus árboles: el muro bajo del andén (IGAC) */
  for (const m of SJ_MUROS) { if (m.t !== 'anden') continue; for (let k = 1; k < m.P.length; k++) { const a = m.P[k - 1], b = m.P[k], z = Math.min(z0(a[0], a[1]), z0(b[0], b[1])); if (Math.hypot(b[0] - a[0], b[1] - a[1]) < .5) continue; const zt = Math.max(a[2] + 0, z + .5); beam(O.parts, [a[0], a[1], (z - .2 + Math.min(zt, z + 1.1)) / 2], [b[0], b[1], (z - .2 + Math.min(zt, z + 1.1)) / 2], .22, Math.min(zt, z + 1.1) - z + .2, mMuro); } }

  K.charcos(LUCES);
  const root = new THREE.Group(); root.name = 'sanjorge'; const g = O.fin(), gm = Om.fin(); g.traverse(o => { if (o.isMesh) o.userData.lejos = 4000; }); gm.traverse(o => { if (o.isMesh) o.userData.lejos = 1100; }); root.add(g); root.add(gm);
  root.traverse(o => { if (o.isMesh) { SJOR.mallas++; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); } }); root.updateMatrixWorld(true);
  G.scene.add(root); SJOR.group = root; SJOR.tri = O.tri + Om.tri;
}
let LAD2 = null; const mLad2 = std => LAD2 || (LAD2 = std(0xa05a40));
