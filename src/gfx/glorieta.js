/* El intercambiador de la avenida 30 de Agosto con la calle 17 (Pereira), junto al parque Olaya Herrera: «la glorieta».

   No es una glorieta a nivel sino un cruce de dos pisos, y así se modela (foto de satélite, trazado de OpenStreetMap y una treintena de
   panorámicas de Street View de 2024 a 2026; las cotas de los dos tableros son las oficiales del IGAC que ya traía el juego):
   · arriba (1.398–1.400 m) quedan la avenida 30 de Agosto, tres cuartos de la glorieta y dos puentes de vigas: el A trae la calle 16A
     hasta la glorieta y el B lleva la avenida hacia la del Ferrocarril y la carrera 13;
   · abajo (1.391–1.395 m) va la calle 17: la calzada que sube del sur pasa bajo el puente B y se abre en abanico hacia el arco que trepa
     a la avenida, hacia la trinchera de la calle 17 que sigue al Centro entre muros pintados, y hacia la rampa de la calle 16A;
   · la glorieta es en realidad una rampa en hélice: recibe el tráfico del puente A en su punto más alto, da la vuelta en el sentido del
     reloj perdiendo cinco metros y medio y sale hacia el sur por la calle 17, pasando por debajo del mismo puente por el que entró.

   El relieve de 30 m no ve nada de esto (da una loma suave que mezcla los dos pisos). Aquí se define el suelo de verdad con una explanada
   (W.pads): cada calzada es un corredor con su eje, su perfil y lo que pasa a cada lado (talud o muro), y el suelo sale de mezclarlos.
   Las calles, casas y árboles de siempre se asientan sobre ese suelo; city.js tiende los tableros entre estribos. Este módulo dibuja
   el suelo fino (con el material del relieve, para que la foto aérea siga encima), los muros con sus murales, las vigas, pilas y
   barandas de los puentes, la defensa de la glorieta y su isla. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, gz, gzRaw, groundColor, CHUNK } from '../world.js';
import { G } from './scene.js';
import { mergeStatic } from './merge.js';
import { Buf, beam, box, cyl } from './victoria.js';
import { tex } from './landmarks.js';
import { TERR } from './terrain.js';

export const GLO = { ready: false, group: null, tri: 0, muros: 0, celdas: 0, casas: 0, arboles: 0 };

const azar = sd => () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
const lin = v => Math.pow(clamp(v, 0, 1), 2.2);
const TH = .35;      /* grueso de los muros */
const PASO = 1.6;    /* paso de las estaciones a lo largo de un muro */
const PS = 2;        /* malla del suelo fino */
const CANTO = 1.05;  /* canto de la losa que city.js pone bajo un tablero */

/* ── los corredores ───────────────────────────────────────────────────────────────────────────────────────────────────
   p: eje (x, y del mapa; el de la calle tal como la trae el juego, que la simplifica: con el trazado fino de OpenStreetMap el borde
   de la calzada se salía de la plataforma en las curvas) · z: perfil [distancia, cota] (null: la del relieve en ese punto) · f: peso [distancia, 0–1] (0: el corredor no
   manda: va en estructura o se funde con el relieve) · rl, rr: a izquierda y derecha del sentido del eje, ancho del talud con que vuelve
   al terreno de alrededor (0: muro) · w: medio ancho de la plataforma · ml, mr: cómo es el muro de ese lado (franja del lienzo de
   murales, alto del pretil, baranda amarilla encima) · plano: la plataforma acaba en seco en su último punto (estribo).
   Distancias negativas: el final del eje. */
const DEF = {
  /* calle 17 hacia el sur: sale del final de la glorieta, pasa bajo los dos puentes y baja a la quebrada */
  c17s: { p: [3029, 2927, 3029, 2903, 3020.6, 2822.1],
    z: [[0, 1394.2], [18.3, 1393.85], [30.6, 1393.3], [69.7, 1392.0], [-1, null]], f: [[0, 1], [85, 1], [-1, 0]], rl: [[0, 6]], rr: [[0, 0], [88, 0], [94, 6]], mr: { b: 1, pret: .9 } },
  /* calle 17 hacia el norte: llega al abanico bajo el puente B */
  c17n: { p: [3031, 2810, 3031, 2827, 3041, 2911],
    z: [[0, null], [17, 1391.6], [47.2, 1392.0], [70.4, 1392.6], [92.5, 1393.5], [-1, 1394.0]], f: [[0, 0], [8, 1]], rl: [[0, 5]], rr: [[0, 8], [66, 8], [72, 0]], mr: { b: 1, pret: .9 } },
  /* el ramal que sube del sur a la avenida del Ferrocarril, en desmonte junto al acceso del puente B */
  ramal: { p: [3031, 2810, 3036, 2821, 3054, 2879, 3066, 2911, 3081, 2934, 3090, 2942],
    z: [[0, null], [12.2, 1391.7], [53.5, 1392.7], [72.9, 1393.8], [94, 1395.2], [107, 1396.1], [121.5, 1396.9], [134.3, 1397.5], [-1, null]], f: [[0, 0], [8, 1], [134, 1], [-1, 0]],
    rl: [[0, 7], [70, 7], [78, 9], [100, 9], [106, 0], [138, 0], [144, 5]], rr: [[0, 0], [125, 0], [132, 6]], ml: { b: 3, pret: .55, bar: 1 }, mr: { b: 3, pret: .3, bar: 2 } },
  /* el arco que sube del abanico a la avenida 30 de Agosto rodeando la glorieta */
  arco: { p: [3041, 2911, 3040, 2937, 3035, 2949, 3025, 2961, 3010, 2970, 2969.2, 2980.6],
    z: [[0, 1394.0], [17.3, 1394.35], [38.5, 1395.4], [54.8, 1396.3], [63, 1396.9], [72.5, 1397.3], [86, 1397.6], [98.8, 1397.8], [-1, null]], f: [[0, 1], [95, 1], [-1, 0]], rl: [[0, 12]], rr: [[0, 6], [17, 6], [22, 10]] },
  /* la trinchera de la calle 17 hacia el Centro */
  trinchera: { p: [3042, 2929, 3063, 3072], w: [[0, 4.0]],
    z: [[0, 1394.35], [20, 1394.4], [45, 1394.55], [56, 1394.9], [85, 1395.7], [121, 1396.35], [137, 1396.5], [-1, null]], f: [[0, 1], [128, 1], [-1, 0]],
    rl: [[0, 10], [36, 10], [42, 0]], rr: [[0, 8], [21, 8], [24.6, 0]], ml: { b: 0, pret: .9 }, mr: { b: 0, pret: .9 } },
  /* la calle 16A hacia el nororiente: sube del abanico entre los rellenos de los dos puentes */
  c16: { p: [3041, 2911, 3050, 2928, 3100, 3001],
    z: [[0, 1394.0], [19.1, 1394.9], [45, 1396.2], [65, 1397.0], [84.7, 1397.5], [-1, null]], f: [[0, 1], [92, 1], [-1, 0]], rl: [[0, 8], [36, 8], [39.5, 0]], rr: [[0, 0]], ml: { b: 1, pret: .55, bar: 1 }, mr: { b: 0, pret: .55, bar: 1 } },
  /* la glorieta, en dos mitades (se pisa a sí misma en planta: empieza sobre el punto por donde acaba). Arranca en el estribo del puente A */
  glorietaA: { p: [3027, 2913, 3017, 2902, 3007, 2897, 2997, 2895, 2986, 2896, 2976, 2901, 2965, 2913, 2962, 2923, 2962, 2928.5],
    z: [[0, 1400.0], [9, 1399.95], [37, 1399.3], [-1, 1398.4]], f: [[0, 0], [3.2, 0], [3.4, 1]], rl: [[0, 0], [26, 0], [34, 9]], rr: [[0, 26]] },
  glorietaB: { p: [2962, 2928.5, 2962, 2934, 2968, 2949, 2976, 2956, 2985, 2961, 3002, 2962, 3016, 2955, 3024, 2947, 3028, 2937, 3029, 2927],
    z: [[0, 1398.4], [53, 1397.0], [75, 1395.9], [86, 1395.3], [97, 1394.65], [-1, 1394.2]], rl: [[0, 9], [50, 9], [60, 7]], rr: [[0, 26], [50, 26], [57, 0]], mr: { b: 2, pret: .3 } },
  /* el acceso del puente A: la calle 16A que viene del nororiente, sobre un relleno entre dos muros */
  accesoA: { p: [3098, 3025.2, 3071, 2978, 3052.2, 2950.2], plano: true, w: [[0, 5.5], [50, 5.5], [56, 4.1]],
    z: [[0, null], [20, 1398.2], [54.7, 1399.25], [-1, 1399.54]], f: [[0, 0], [14, 1]], rl: [[0, 8], [20, 8], [26, 3]], rr: [[0, 8], [50, 8], [56, 3]] },
  /* el acceso occidental del puente B: la calzada de la avenida 30 de Agosto que va al oriente */
  accesoBo: { p: [2943, 2866, 2969, 2862, 2984, 2862, 3005, 2867, 3010, 2871, 3018.6, 2876.2], w: [[0, 5.5], [66, 5.5], [70, 4.1]],
    z: [[0, null], [13.4, 1397.2], [35.6, 1397.5], [50, 1397.7], [63.5, 1397.82], [69.2, 1397.9], [-1, 1398.32]], f: [[0, 0], [10, 1]], rl: [[0, 10]], rr: [[0, 7], [60, 7], [66, 3]] },
  /* el ramal que baja de la avenida a la calle 17 por el suroccidente */
  bajada: { p: [2956, 2864, 2966, 2859, 2989, 2852, 3003, 2840], w: [[0, 4.6]],
    z: [[0, 1397.2], [11.5, 1396.6], [22.3, 1395.9], [30.4, 1395.3], [40.3, 1394.4], [47.7, 1393.4], [-1, null]], f: [[0, 1], [40, 1], [-1, 0]], rl: [[0, 5]], rr: [[0, 6]] },
  /* el acceso oriental del puente B y su continuación hasta juntarse con la calle 16A */
  accesoBe: { p: [3047, 2900, 3050, 2904, 3068, 2935, 3078, 2957, 3092, 2981, 3100, 3001],
    z: [[0, 1398.38], [4.4, 1398.25], [40.2, 1397.6], [64.4, 1397.4], [92.5, 1397.6], [-1, null]], f: [[0, 1], [98, 1], [-1, 0]], rl: [[0, 3]], rr: [[0, 3], [40, 3], [48, 8]] },
};
/* retoques del relieve de fondo [x, y, radio x, radio y, metros]: la isla (una loma de prado), la hondonada que el relieve de 30 m deja
   al norte por promediar la trinchera con las manzanas de sus dos lados, y la explanada baja del abanico */
const BULTOS = [[2995, 2929, 27, 27, 2.7], [3048, 3030, 36, 44, 2.4], [3046, 2931, 20, 20, -3.2]];
/* muros sueltos (el terreno alto queda a la izquierda de a → b): el estribo nororiental del puente A */
const SUELTOS = [{ a: [3048.4, 2952.8], b: [3056.0, 2947.6], b3: 1, pret: .55 }];

const COR = [], PAD = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
const bultos = (x, y) => { let s = 0; for (const b of BULTOS) { const u = ((x - b[0]) / b[2]) ** 2 + ((y - b[1]) / b[3]) ** 2; if (u < 1) s += b[4] * (1 - u) * (1 - u); } return s; };
const tabla = (t, L) => { const T = t.map(e => [e[0] < 0 ? L : e[0], e[1]]), n = T.length; return d => { if (d <= T[0][0]) return T[0][1]; if (d >= T[n - 1][0]) return T[n - 1][1]; let i = 1; while (T[i][0] < d) i++; const a = T[i - 1], b = T[i]; return lerp(a[1], b[1], (d - a[0]) / (b[0] - a[0] || 1)); }; };
function corredor(id, o) {
  const p = o.p, n = p.length / 2, D = new Float32Array(n); for (let k = 1; k < n; k++) D[k] = D[k - 1] + Math.hypot(p[k * 2] - p[k * 2 - 2], p[k * 2 + 1] - p[k * 2 - 1]);
  const L = D[n - 1], c = { id, p, n, D, L, plano: !!o.plano, ml: o.ml, mr: o.mr, qd: 0, qr: 0, qs: 1, qx: false };
  /* punto del eje a la distancia d, con su tangente */
  c.en = d => { d = clamp(d, 0, L); let k = 1; while (k < n - 1 && D[k] < d) k++; const l = D[k] - D[k - 1] || 1, t = (d - D[k - 1]) / l; return [lerp(p[k * 2 - 2], p[k * 2], t), lerp(p[k * 2 - 1], p[k * 2 + 1], t), (p[k * 2] - p[k * 2 - 2]) / l, (p[k * 2 + 1] - p[k * 2 - 1]) / l]; };
  c.z = tabla(o.z.map(e => { if (e[1] !== null) return e; const q = c.en(e[0] < 0 ? L : e[0]); return [e[0], gzRaw(q[0], q[1]) + bultos(q[0], q[1])]; }), L);
  c.f = tabla(o.f || [[0, 1]], L); c.rl = tabla(o.rl, L); c.rr = tabla(o.rr, L); c.w = tabla(o.w || [[0, 4.1]], L);
  const mx = t => Math.max(...t.map(e => e[1])); c.wm = mx(o.w || [[0, 4.1]]); c.rm = Math.max(mx(o.rl), mx(o.rr));
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let k = 0; k < n; k++) { x0 = Math.min(x0, p[k * 2]); x1 = Math.max(x1, p[k * 2]); y0 = Math.min(y0, p[k * 2 + 1]); y1 = Math.max(y1, p[k * 2 + 1]); }
  const m = c.wm + c.rm + .5, md = m + 10; c.bb = [x0 - m, y0 - m, x1 + m, y1 + m]; c.bd = [x0 - md, y0 - md, x1 + md, y1 + md];
  return c;
}
/* el punto del eje más cercano a (x, y): deja en el corredor la distancia a lo largo (qd), la distancia al eje (qr), el lado (qs: 1 a la
   izquierda) y si (x, y) queda más allá de uno de los dos extremos (qx) */
function cerca(c, x, y) {
  const p = c.p, n = c.n; let bd = 1e18, bk = 1, bt = 0, bu = 0;
  for (let k = 1; k < n; k++) { const ax = p[k * 2 - 2], ay = p[k * 2 - 1], sx = p[k * 2] - ax, sy = p[k * 2 + 1] - ay, u = ((x - ax) * sx + (y - ay) * sy) / (sx * sx + sy * sy || 1), t = u < 0 ? 0 : u > 1 ? 1 : u, dx = ax + sx * t - x, dy = ay + sy * t - y, d2 = dx * dx + dy * dy; if (d2 < bd) { bd = d2; bk = k; bt = t; bu = u; } }
  const ax = p[bk * 2 - 2], ay = p[bk * 2 - 1], sx = p[bk * 2] - ax, sy = p[bk * 2 + 1] - ay;
  c.qd = c.D[bk - 1] + (c.D[bk] - c.D[bk - 1]) * bt; c.qr = Math.sqrt(bd); c.qs = sx * (y - ay) - sy * (x - ax) >= 0 ? 1 : -1; c.qx = (bk === 1 && bu < 0) || (bk === n - 1 && bu > 1);
}
/* el suelo de diseño en (x, y), dado el relieve zn. Sobre una plataforma manda su perfil (si se pisan dos, la de abajo: la de arriba va en
   puente); fuera, cada corredor tira del terreno hacia su cota con un peso que cae a lo ancho de su talud, y donde hay muro no tira */
function suelo(x, y, zn) {
  let zp = 1e9, sw = 1, sz = zn + bultos(x, y);
  for (let i = 0; i < COR.length; i++) { const c = COR[i], b = c.bb; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue; cerca(c, x, y); if (c.plano && c.qx) continue;
    const d = c.qd, f = c.f(d); if (f <= 0) continue; const r = c.qr, w = c.w(d);
    if (r <= w) { const z = c.z(d); if (f >= 1) { if (z < zp) zp = z; } else { const q = 250 * f; sw += q; sz += q * z; } continue; }
    const R = c.qs > 0 ? c.rl(d) : c.rr(d); if (R < .75) continue; const k = 1 - (r - w) / R; if (k <= 0) continue; const q = f * k / (1.004 - k); sw += q; sz += q * c.z(d); }
  return zp < 1e9 ? zp : sz / sw;
}
/* cuánto manda aquí el diseño (1 dentro, 0 lejos): hasta dónde llega el suelo fino y dónde se rebaja el relieve de siempre */
function dominio(x, y) {
  let w = 0;
  for (let i = 0; i < COR.length; i++) { const c = COR[i], b = c.bd; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue; cerca(c, x, y); const v = (c.rm + 10 - (c.qr - c.w(c.qd))) / 8; if (v > w) w = v; }
  for (const b of BULTOS) { const u = ((x - b[0]) / b[2]) ** 2 + ((y - b[1]) / b[3]) ** 2; if (u < 1) { const v = (1 - u) * (1 - u) * 6; if (v > w) w = v; } }
  return w > 1 ? 1 : w;
}
/* el relieve de siempre, bajo el suelo fino: rebajado hasta quedar por debajo de todo lo que haya a 9 m a la redonda (su malla es de 6 m
   y no sabe de muros) */
const ANILLO = [[0, 0]]; for (const [r, m] of [[4.5, 8], [9, 12]]) for (let k = 0; k < m; k++) ANILLO.push([Math.cos(k / m * 6.2832) * r, Math.sin(k / m * 6.2832) * r]);
const CORTE = new Map();
function corte(x, y, z) {
  const fijo = x % 6 === 0 && y % 6 === 0, key = fijo ? x * 8192 + y : 0; if (fijo) { const v = CORTE.get(key); if (v !== undefined) return z + v; }
  const wd = dominio(x, y); let r = z;
  if (wd > 0) { const z0 = gzRaw(x, y); let m = z; for (const a of ANILLO) { const s = suelo(x + a[0], y + a[1], z + gzRaw(x + a[0], y + a[1]) - z0); if (s < m) m = s; } r = lerp(z, m - .5, Math.min(1, wd * 4)); }
  if (fijo) CORTE.set(key, r - z); return r;
}
/* se llama con el relieve recién cargado, antes de asentar calles y casas */
export function padGlorieta() {
  COR.length = 0; for (const id in DEF) COR.push(corredor(id, DEF[id]));
  for (const c of COR) { PAD.x0 = Math.min(PAD.x0, c.bd[0]); PAD.y0 = Math.min(PAD.y0, c.bd[1]); PAD.x1 = Math.max(PAD.x1, c.bd[2]); PAD.y1 = Math.max(PAD.y1, c.bd[3]); }
  for (const b of BULTOS) { PAD.x0 = Math.min(PAD.x0, b[0] - b[2]); PAD.y0 = Math.min(PAD.y0, b[1] - b[3]); PAD.x1 = Math.max(PAD.x1, b[0] + b[2]); PAD.y1 = Math.max(PAD.y1, b[1] + b[3]); }
  (W.pads = W.pads || []).push({ x0: PAD.x0, y0: PAD.y0, x1: PAD.x1, y1: PAD.y1, top: suelo, cut: corte, calles: true });
  GLO.suelo = suelo; GLO.dominio = dominio; GLO.cor = COR; GLO.pad = PAD;
}

/* ── las calles del mapa ───────────────────────────────────────────────────────────────────────────────────────────── */
const V = {};
const via = (ax, ay, bx, by) => W.ways.find(P => { const n = P.length / 2; return P.cls !== 3 && P.cls !== 4 && Math.hypot(P[0] - ax, P[1] - ay) < 3.5 && Math.hypot(P[n * 2 - 2] - bx, P[n * 2 - 1] - by) < 3.5; });
/* ¿cae (x, y) en una plataforma (con m metros de margen)? */
const enPlataforma = (x, y, m) => { for (const c of COR) { const b = c.bb; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue; cerca(c, x, y); if (c.f(c.qd) > .5 && c.qr < c.w(c.qd) + m && !(c.plano && c.qx)) return true; } return false; };
/* ¿cae (x, y) en la calzada de algún ramal? */
const enCalzada = (x, y) => { for (const c of COR) { const b = c.bb; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue; cerca(c, x, y); if (c.qr < 4.3 && !(c.plano && c.qx)) return true; } return false; };
const forceTree = (x, y, h, sp, mas) => { const ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); (W.forceTree = W.forceTree || new Map()).set(Math.round(x * 2) + '_' + Math.round(y * 2), Object.assign({ sp, h }, mas)); };
/* el tablero de una vía en puente, como lo tiende city.js: punto del eje a la distancia d, su cota y la tangente */
function eje(P) {
  const n = P.length / 2, D = [0]; for (let k = 1; k < n; k++) D.push(D[k - 1] + Math.hypot(P[k * 2] - P[k * 2 - 2], P[k * 2 + 1] - P[k * 2 - 1]));
  const tot = D[n - 1], zA = gz(P[0], P[1]), zB = gz(P[n * 2 - 2], P[n * 2 - 1]);
  const at = d => { d = clamp(d, 0, tot); let k = 1; while (k < n - 1 && D[k] < d) k++; const l = D[k] - D[k - 1] || 1, t = (d - D[k - 1]) / l, x = lerp(P[k * 2 - 2], P[k * 2], t), y = lerp(P[k * 2 - 1], P[k * 2 + 1], t);
    return [x, y, Math.max(gz(x, y) + .08, lerp(zA, zB, d / tot) + .35 + lerp(P.lift[k - 1], P.lift[k], t)), (P[k * 2] - P[k * 2 - 2]) / l, (P[k * 2 + 1] - P[k * 2 - 1]) / l]; };
  /* distancia a lo largo y al eje del punto más cercano a (x, y) */
  const hacia = (x, y) => { let bd = 1e18, d = 0; for (let k = 1; k < n; k++) { const ax = P[k * 2 - 2], ay = P[k * 2 - 1], sx = P[k * 2] - ax, sy = P[k * 2 + 1] - ay, t = clamp(((x - ax) * sx + (y - ay) * sy) / (sx * sx + sy * sy || 1), 0, 1), q = Math.hypot(ax + sx * t - x, ay + sy * t - y); if (q < bd) { bd = q; d = D[k - 1] + (D[k] - D[k - 1]) * t; } } return [d, bd]; };
  return { P, tot, at, hacia, half: Math.max(P.hw, 1.1) + .35 };
}
const lado = (E, d, off, sg) => { const a = E.at(d); return [a[0] - a[4] * off * sg, a[1] + a[3] * off * sg, a[2], a[3], a[4]]; };

export function prepGlorieta() {
  if (!COR.length || !W.ways || !W.cellPT) return;
  V.glo = via(3027, 2913, 3029, 2927); V.A = via(3071, 2978, 3027, 2913); V.B = via(3010, 2871, 3068, 2935);
  V.c17s = via(3029, 2927, 3017, 2787); V.c17n = via(3031, 2810, 3041, 2911); V.ramal = via(3031, 2810, 3144, 2962); V.arco = via(3041, 2911, 2956, 2989); V.trin = via(3042, 2929, 3063, 3072); V.c16 = via(3041, 2911, 3111, 3026);
  V.c16s = via(3126, 3065, 3071, 2978); V.sale = via(3078, 2957, 3115, 3023); V.baja = via(2956, 2864, 3017, 2792); V.av = via(2943, 2866, 3010, 2871);
  V.bus = via(3055, 2979, 3046, 2979); V.busO = via(3046, 2979, 2954, 2980); V.c13 = via(3068, 2935, 3086, 2954);
  if (!V.glo || !V.A || !V.B) return;
  /* las subidas que el reparto de rampas dejó en las calles de abajo y en la glorieta sobran: aquí cada una va a su cota */
  for (const k of ['glo', 'c17s', 'c17n', 'ramal', 'arco', 'trin', 'c16', 'c16s', 'sale', 'baja', 'av', 'busO']) if (V[k]) V[k].lift.fill(0);
  /* el enlace con la carrera 13 figura como puente en el mapa, pero va sobre el relleno: a ras */
  if (V.c13) { V.c13.lift.fill(-.27); V.c13.noPier = true; }
  /* La glorieta empieza en estructura: su primer tramo, hasta el estribo, se dibuja como puente (un trozo aparte que continúa el
     tablero del puente A a su misma cota) y el resto, como calle sobre el suelo */
  { const A = V.A, n = A.length / 2, zfin = gz(A[n * 2 - 2], A[n * 2 - 1]) + .35 + A.lift[n - 1], Gl = V.glo; Gl.lift[0] = zfin - (gz(Gl[0], Gl[1]) + .35);
    const id0 = W.roads.findIndex(r => r.P === Gl && r.a === 0); if (id0 >= 0) { const r = W.roads[id0]; r.a = 1; const id = W.roads.length, key = clamp((Gl[1] / CHUNK) | 0, 0, W.gy - 1) * W.gx + clamp((Gl[0] / CHUNK) | 0, 0, W.gx - 1);
      W.roads.push({ cls: r.cls, hw: r.hw, fl: r.fl | 2, ni: r.ni, P: Gl, a: 0, b: 1 }); (W.chunkRoads.get(key) || W.chunkRoads.set(key, []).get(key)).push(id); } }
  /* el puentecito del Megabús sobre la trinchera queda a ras de las dos orillas (su extremo occidental cae, en el mapa, sobre el borde de la calzada de abajo) */
  if (V.bus) { const P = V.bus, n = P.length / 2, zA = gz(P[0], P[1]), zB = gz(P[n * 2 - 2], P[n * 2 - 1]); let d = 0, tot = 0; for (let k = 1; k < n; k++) tot += Math.hypot(P[k * 2] - P[k * 2 - 2], P[k * 2 + 1] - P[k * 2 - 1]);
    for (let k = 0; k < n; k++) { if (k) d += Math.hypot(P[k * 2] - P[k * 2 - 2], P[k * 2 + 1] - P[k * 2 - 1]); P.lift[k] = zA + .1 - (lerp(zA, zB, d / tot) + .35); }
    if (V.busO) V.busO.lift[0] = zA + .1 - gz(V.busO[0], V.busO[1]); P.noPier = true; }
  /* pretiles bajos (la baranda la pone este módulo) y nada de pilas genéricas */
  for (const P of [V.A, V.B, V.glo]) { P.pret = .55; P.noPier = true; }
  /* ramales sin andenes ni carros aparcados; las calles de arriba los pierden solo junto a los muros */
  for (const k of ['glo', 'c17s', 'c17n', 'ramal', 'arco', 'trin', 'c16', 'baja']) if (V[k]) V[k].sinAnden = () => true;
  for (const k in V) if (V[k]) V[k].sinFarola = enCalzada;
  if (V.c16s) V.c16s.sinAnden = (x, y) => y < 3012; if (V.sale) V.sale.sinAnden = (x, y) => y < 2990;
  /* los cruces de la zona: su subida se calculó con las rampas de antes */
  { const JJ = W.junc.filter(J => J.x > PAD.x0 && J.x < PAD.x1 && J.y > PAD.y0 && J.y < PAD.y1); for (const J of JJ) J.lift = 0;
    for (const P of W.ways) { if (!P.lift || P[0] < PAD.x0 - 600 || P[0] > PAD.x1 + 600 || P[1] < PAD.y0 - 600 || P[1] > PAD.y1 + 600) continue; for (let k = 0; k < P.length / 2; k++) for (const J of JJ) if (Math.abs(P[k * 2] - J.x) < .6 && Math.abs(P[k * 2 + 1] - J.y) < .6 && P.lift[k] > J.lift) J.lift = P.lift[k]; } }
  /* los cruces entre ramales, sin su corro de andén */
  for (const J of W.junc) for (const q of [[3041, 2911], [3041.5, 2928.8], [3029.4, 2926.6], [3027.3, 2912.5], [3068, 2935], [3078, 2957], [3086, 2954], [3071, 2978]]) if (Math.hypot(J.x - q[0], J.y - q[1]) < 4.5) J.sinAnden = true;
  /* ni casas ni árboles del mapa sobre las calzadas ni pegados a los muros */
  { const VV = W.V; for (let b = 0; b < W.nb; b++) { const cx = W.bCx[b], cy = W.bCy[b]; if (cx < PAD.x0 - 40 || cx > PAD.x1 + 40 || cy < PAD.y0 - 40 || cy > PAD.y1 + 40 || W.bHide[b]) continue; const o = W.bOff[b] * 2, n = W.bN[b]; let hit = enPlataforma(cx, cy, .8);
      for (let k = 0; k < n && !hit; k++) { const k2 = (k + 1) % n; hit = enPlataforma(VV[o + k * 2], VV[o + k * 2 + 1], .8) || enPlataforma((VV[o + k * 2] + VV[o + k2 * 2]) / 2, (VV[o + k * 2 + 1] + VV[o + k2 * 2 + 1]) / 2, .8); }
      if (hit) { W.bHide[b] = 1; GLO.casas++; } } }
  for (let j = Math.max(0, (PAD.y0 / 60) | 0); j <= Math.min(W.ly - 1, (PAD.y1 / 60) | 0); j++) for (let i = Math.max(0, (PAD.x0 / 60) | 0); i <= Math.min(W.lx - 1, (PAD.x1 / 60) | 0); i++) { const T = W.cellPT[j * W.lx + i]; if (!T) continue;
    const out = []; for (let k = 0; k < T.length; k += 2) { if (enPlataforma(T[k], T[k + 1], 1.6) || Math.hypot(T[k] - 2995, T[k + 1] - 2929) < 30) { GLO.arboles++; continue; } out.push(T[k], T[k + 1]); } W.cellPT[j * W.lx + i] = out; }
  /* y los de siembra tampoco: cada plataforma es un claro (veg.js) */
  for (const c of COR) { const izq = [], der = []; for (let d = 0; ; d += 4) { const dd = Math.min(d, c.L), q = c.en(dd), w = c.w(dd) + 1.4; izq.push([q[0] - q[3] * w, q[1] + q[2] * w]); der.push([q[0] + q[3] * w, q[1] - q[2] * w]); if (d >= c.L) break; }
    const Q = izq.concat(der.reverse()); Q.bb = [c.bb[0], c.bb[1], c.bb[2], c.bb[3]]; W.open = (W.open || []).concat([Q]); }
  /* la isla: palmas altas en corro, un par de árboles bajos y la mata redonda del centro */
  { const R = azar(4127); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.2832 + .35, r = 15 + R() * 6; forceTree(Math.round((2995 + Math.cos(a) * r) * 2) / 2, Math.round((2929 + Math.sin(a) * r) * 2) / 2, 15 + R() * 6, 2, { w: 5.2 }); }
    forceTree(2995, 2929, 4.2, 4, { w: 6.5 }); forceTree(2988.5, 2921, 7.5, 0, { w: 7 }); forceTree(3002, 2937.5, 7, 0, { w: 6.5 }); }
  GLO.ready = true;
}

/* ── texturas ──────────────────────────────────────────────────────────────────────────────────────────────────────── */
/* los muros: cuatro franjas de 40 × 5 m que se repiten a lo largo. 0: murales de colores (la trinchera) · 1: rombos (estribos y pilas) ·
   2: el muro rosa de la isla · 3: hormigón en paneles */
function texMuros() {
  const t = tex(2048, 1024, (c, w, h) => { const R = azar(1717), bh = 256;
    const banda = (b, f) => { c.save(); c.translate(0, h - (b + 1) * bh); c.beginPath(); c.rect(0, 0, w, bh); c.clip(); f(); c.restore(); };
    const sucio = (a) => { for (let k = 0; k < 5200; k++) { c.fillStyle = k % 3 ? `rgba(40,38,34,${.05 * a})` : `rgba(255,255,255,${.05 * a})`; c.fillRect(R() * w, R() * bh, 1 + R() * 3, 1 + R() * 3); }
      for (let k = 0; k < 70; k++) { const x = R() * w, ww = 4 + R() * 16, l = 40 + R() * 170, g = c.createLinearGradient(0, 0, 0, l); g.addColorStop(0, `rgba(30,30,26,${(.1 + R() * .16) * a})`); g.addColorStop(1, 'rgba(30,30,26,0)'); c.fillStyle = g; c.fillRect(x, 0, ww, l); }
      const g = c.createLinearGradient(0, bh - 46, 0, bh); g.addColorStop(0, 'rgba(34,36,28,0)'); g.addColorStop(1, `rgba(34,36,28,${.5 * a})`); c.fillStyle = g; c.fillRect(0, bh - 46, w, 46); };
    const PAL = ['#f2c21b', '#e2478c', '#19a7a8', '#ef7d22', '#2e62b8', '#8a4fb0', '#f4efe2', '#d83a34', '#6fbf4b', '#20242b'];
    banda(0, () => { let x = 0, k = 0;
      while (x < w) { const ww = Math.min(w - x, 150 + R() * 230), bg = PAL[(k * 3 + ((R() * 3) | 0)) % 9], fg = PAL[(k * 5 + 2 + ((R() * 4) | 0)) % 10], f2 = PAL[(k * 7 + 5) % 10]; c.fillStyle = bg; c.fillRect(x, 0, ww + 1, bh); c.save(); c.beginPath(); c.rect(x, 0, ww, bh); c.clip();
        const tipo = k % 6;
        if (tipo === 0) { for (let q = 0; q < 3; q++) { c.fillStyle = q % 2 ? fg : f2; c.beginPath(); c.arc(x + ww * (.25 + q * .28), bh * (.42 + (q % 2) * .2), 34 + R() * 46, 0, 7); c.fill(); } }
        else if (tipo === 1) { c.strokeStyle = fg; c.lineWidth = 15; for (let q = -6; q < 14; q++) { c.beginPath(); c.moveTo(x + q * 44, bh); c.lineTo(x + q * 44 + bh * .8, 0); c.stroke(); } }
        else if (tipo === 2) { c.fillStyle = fg; for (let q = 0; q < 4; q++) { const cx = x + ww * (q + .5) / 4, s = 30 + R() * 34; c.beginPath(); c.moveTo(cx, bh * .5 - s * 1.5); c.lineTo(cx + s, bh * .5); c.lineTo(cx, bh * .5 + s * 1.5); c.lineTo(cx - s, bh * .5); c.fill(); } }
        else if (tipo === 3) { c.strokeStyle = fg; c.lineWidth = 12; for (let q = 0; q < 4; q++) { c.beginPath(); for (let u = 0; u <= ww; u += 8) { const yy = bh * (.2 + q * .2) + Math.sin(u / 34 + q) * 18; if (u) c.lineTo(x + u, yy); else c.moveTo(x + u, yy); } c.stroke(); } c.fillStyle = f2; c.beginPath(); c.arc(x + ww * .7, bh * .36, 30, 0, 7); c.fill(); }
        else if (tipo === 4) { c.fillStyle = fg; c.beginPath(); c.moveTo(x, bh); c.lineTo(x + ww * .5, bh * .12); c.lineTo(x + ww, bh); c.fill(); c.fillStyle = f2; c.beginPath(); c.moveTo(x + ww * .2, bh); c.lineTo(x + ww * .62, bh * .4); c.lineTo(x + ww, bh); c.fill(); c.fillStyle = '#f4efe2'; c.beginPath(); c.arc(x + ww * .2, bh * .26, 22, 0, 7); c.fill(); }
        else { /* letras de grafiti: bloques redondeados con su contorno */ c.lineJoin = 'round'; let lx = x + 14; while (lx < x + ww - 40) { const lw = 30 + R() * 30, ly = bh * (.3 + R() * .12), lh = bh * (.36 + R() * .12); c.fillStyle = fg; c.strokeStyle = '#17181c'; c.lineWidth = 7; c.beginPath(); c.moveTo(lx, ly + lh); c.lineTo(lx + lw * .12, ly); c.lineTo(lx + lw * .9, ly + lh * .08); c.lineTo(lx + lw, ly + lh * .92); c.closePath(); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(lx + lw * .25, ly + lh * .16, lw * .16, lh * .22); lx += lw + 7; } }
        c.restore(); x += ww; k++; }
      sucio(1); });
    banda(1, () => { const g = c.createLinearGradient(0, 0, 0, bh); g.addColorStop(0, '#54626b'); g.addColorStop(1, '#3b474f'); c.fillStyle = g; c.fillRect(0, 0, w, bh);
      const S = 64; for (let j = -1; j < 5; j++) for (let i = -1; i < w / S + 1; i++) { const cx = i * S + (j % 2 ? S / 2 : 0), cy = j * S * .5 + 24, kk = (i * 7 + j * 13 + 400) % 11; c.fillStyle = kk < 2 ? '#19a7a8' : kk < 4 ? '#f2c21b' : kk < 5 ? '#e2478c' : kk < 7 ? '#2b343b' : kk < 9 ? '#6d7c85' : '#e9e5d8'; c.beginPath(); c.moveTo(cx, cy - S * .46); c.lineTo(cx + S * .46, cy); c.lineTo(cx, cy + S * .46); c.lineTo(cx - S * .46, cy); c.fill(); }
      sucio(.8); });
    banda(2, () => { c.fillStyle = '#d58c9d'; c.fillRect(0, 0, w, bh); for (let x = 0; x < w; x += 128) { c.fillStyle = 'rgba(90,40,56,.28)'; c.fillRect(x, 0, 3, bh); } c.fillStyle = 'rgba(255,235,238,.16)'; c.fillRect(0, 0, w, 26); sucio(1.2); });
    banda(3, () => { c.fillStyle = '#a9a69c'; c.fillRect(0, 0, w, bh); for (let x = 0; x < w; x += 128) { c.fillStyle = (x / 128) % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.05)'; c.fillRect(x, 0, 128, bh); c.fillStyle = 'rgba(46,44,40,.5)'; c.fillRect(x, 0, 3, bh); } c.fillStyle = 'rgba(46,44,40,.4)'; c.fillRect(0, 126, w, 3); for (let x = 32; x < w; x += 64) for (const yy of [50, 190]) { c.fillStyle = 'rgba(40,38,34,.45)'; c.beginPath(); c.arc(x, yy, 3.5, 0, 7); c.fill(); } sucio(1.3); }); });
  t.wrapS = THREE.RepeatWrapping; return t;
}
export const uvB = (b, t) => (b + .012 + clamp(t, 0, 1) * .976) / 4;   /* fila v de la franja b a la altura t (0 pie, 1 a 5 m) */
let ATLAS = null; export const atlasMuros = () => ATLAS || (ATLAS = texMuros());   /* lo comparte el foso de la avenida del Ferrocarril (foso.js) */
function texRotulo() { return tex(256, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(238,236,226,.9)'; c.font = 'bold 92px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('CL 17', w / 2, h / 2 + 4); }); }

/* ── construcción ──────────────────────────────────────────────────────────────────────────────────────────────────── */
/* baranda de tubos sobre una línea de puntos [x, y, z, tx, ty]: postes cada `paso` metros y largueros a las alturas de `rails` */
function baranda(g, at, d0, d1, o) {
  const L = d1 - d0; if (L < 1) return; const NR = Math.max(1, Math.ceil(L / 5)), NP = Math.max(1, Math.round(L / o.paso));
  for (let k = 0; k <= NP; k++) { const p = at(d0 + L * k / NP); box(g, p, p[2] + o.base, o.wp, o.wp, o.h - o.base, [p[3], p[4]], o.mat, false); }
  for (let k = 0; k < NR; k++) { const a = at(d0 + L * k / NR), b = at(d0 + L * (k + 1) / NR); for (const [hr, wr, hh] of o.rails) beam(g, [a[0], a[1], a[2] + hr], [b[0], b[1], b[2] + hr], wr, hh || wr, o.mat, false); }
}
/* una línea de puntos [x, y, z] como camino: punto y tangente a la distancia d */
function camino(pts) {
  const n = pts.length, D = [0]; for (let k = 1; k < n; k++) D.push(D[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
  return { tot: D[n - 1], at: d => { d = clamp(d, 0, D[n - 1]); let k = 1; while (k < n - 1 && D[k] < d) k++; const l = D[k] - D[k - 1] || 1, t = (d - D[k - 1]) / l, a = pts[k - 1], b = pts[k]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), (b[0] - a[0]) / l, (b[1] - a[1]) / l]; } };
}

export function buildGlorieta() {
  if (!GLO.ready || !TERR.mat) return;
  const L = c => new THREE.MeshLambertMaterial({ color: c }), M = { ama: L(0xe0ae1a), horm: L(0xb3afa4), viga: L(0xa39f95), gris: L(0x8d9499), foco: new THREE.MeshBasicMaterial({ color: 0xfff3cf }) };
  const mMuro = new THREE.MeshStandardMaterial({ map: atlasMuros(), vertexColors: true, roughness: .93, metalness: 0, side: THREE.DoubleSide });
  const parts = new THREE.Group(), root = new THREE.Group(); root.name = 'glorieta';
  const EA = eje(V.A), EB = eje(V.B), EG = eje(V.glo), EBUS = V.bus ? eje(V.bus) : null;
  /* cota de la cara de abajo del tablero que pasa sobre (x, y), o infinito si no hay ninguno */
  const TAB = [[EA, 0, EA.tot], [EG, 0, EG.P ? Math.hypot(V.glo[2] - V.glo[0], V.glo[3] - V.glo[1]) + .5 : 0], [EB, 0, EB.tot]]; if (EBUS) TAB.push([EBUS, 0, EBUS.tot]);
  const bajoTablero = (x, y) => { let z = Infinity; for (const [E, d0, d1] of TAB) { const h = E.hacia(x, y); if (h[1] < E.half + .3 && h[0] >= d0 - .01 && h[0] <= d1 + .01) z = Math.min(z, E.at(h[0])[2] - CANTO); } return z; };

  /* 1. los muros: donde un corredor tiene muro a un lado y el terreno de ese lado queda más alto */
  const RUN = [];
  for (const c of COR) for (const sg of [1, -1]) { const spec = sg > 0 ? c.ml : c.mr; if (!spec) continue; let cur = null;
    for (let d = 0; ; d += PASO) { const dd = Math.min(d, c.L), R = sg > 0 ? c.rl(dd) : c.rr(dd), on = c.f(dd) >= 1 && R < .75;
      if (on) { const q = c.en(dd), w = c.w(dd), nx = -q[3] * sg, ny = q[2] * sg; (cur || (cur = { spec, st: [] })).st.push({ x: q[0] + nx * w, y: q[1] + ny * w, nx, ny, zi: c.z(dd) }); } else if (cur) { RUN.push(cur); cur = null; }
      if (d >= c.L) break; }
    if (cur) RUN.push(cur); }
  for (const s of SUELTOS) { const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], l = Math.hypot(dx, dy), n = Math.ceil(l / PASO), nx = -dy / l, ny = dx / l, st = [];
    for (let k = 0; k <= n; k++) { const x = s.a[0] + dx * k / n, y = s.a[1] + dy * k / n; st.push({ x, y, nx, ny, zi: gz(x - nx * .5, y - ny * .5) }); } RUN.push({ spec: { b: s.b3, pret: s.pret, bar: 1 }, st }); }
  const bm = new Buf(), SEG = [];
  for (const r of RUN) { const st = r.st, sp = r.spec; let s = 0;
    for (const e of st) { e.zo = gz(e.x + e.nx * (TH + .45), e.y + e.ny * (TH + .45)); e.h = e.zo - e.zi; const bt = bajoTablero(e.x + e.nx * TH / 2, e.y + e.ny * TH / 2); e.tab = bt < Infinity; e.zt = Math.min(e.zo + sp.pret, bt - .02); e.hv = Math.max(5, e.zt - e.zi); }
    for (let k = 0; k < st.length; k++) { const e = st[k]; if (k) s += Math.hypot(e.x - st[k - 1].x, e.y - st[k - 1].y); e.s = s; e.m = e.h > .3 && e.zt > e.zi + .25; }
    for (let k = 0; k < st.length - 1; k++) { const a = st[k], b = st[k + 1]; if (!a.m && !b.m) continue; SEG.push([a.x, a.y, b.x, b.y]); GLO.muros += Math.hypot(b.x - a.x, b.y - a.y);
      const A0 = [a.x, a.y], B0 = [b.x, b.y], A1 = [a.x + a.nx * TH, a.y + a.ny * TH], B1 = [b.x + b.nx * TH, b.y + b.ny * TH], ua = a.s / 40, ub = b.s / 40, za = Math.max(a.zt, a.zi), zb = Math.max(b.zt, b.zi), P3 = (p, z) => [p[0], p[1], z];
      /* cara vista (con su mural), coronación y trasdós del pretil */
      bm.quad(P3(A0, a.zi - .35), P3(B0, b.zi - .35), P3(B0, zb), P3(A0, za), [ua, uvB(sp.b, -.07), ub, uvB(sp.b, -.07), ub, uvB(sp.b, (zb - b.zi) / b.hv), ua, uvB(sp.b, (za - a.zi) / a.hv)]);
      bm.quad(P3(A0, za), P3(B0, zb), P3(B1, zb), P3(A1, za), [ua, uvB(3, .52), ub, uvB(3, .52), ub, uvB(3, .58), ua, uvB(3, .58)]);
      bm.quad(P3(B1, b.zo - .3), P3(A1, a.zo - .3), P3(A1, za), P3(B1, zb), [ub, uvB(3, .2), ua, uvB(3, .2), ua, uvB(3, .2 + (za - a.zo + .3) / 5), ub, uvB(3, .2 + (zb - b.zo + .3) / 5)]); }
    /* testeros */
    for (const k of [0, st.length - 1]) { const e = st[k]; if (!e.m || e.zt - e.zo < .15) continue; bm.quad([e.x, e.y, e.zo - .3], [e.x + e.nx * TH, e.y + e.ny * TH, e.zo - .3], [e.x + e.nx * TH, e.y + e.ny * TH, e.zt], [e.x, e.y, e.zt], [0, uvB(3, .2), .01, uvB(3, .2), .01, uvB(3, .3), 0, uvB(3, .3)]); }
    /* baranda amarilla sobre el pretil (1: de tubos · 2: defensa de doble onda), salvo bajo los tableros */
    if (sp.bar) { let a = -1; for (let k = 0; k <= st.length; k++) { const ok = k < st.length && st[k].m && !st[k].tab; if (ok && a < 0) a = k; if (!ok && a >= 0) { if (k - a >= 3) { const C = camino(st.slice(a, k).map(e => [e.x + e.nx * TH / 2, e.y + e.ny * TH / 2, e.zt]));
            baranda(parts, C.at, 0, C.tot, sp.bar === 2 ? { base: 0, h: .62, paso: 2, wp: .12, rails: [[.5, .07, .3]], mat: M.ama } : { base: 0, h: .62, paso: 2, wp: .09, rails: [[.6, .09], [.3, .06]], mat: M.ama }); } a = -1; } } } }
  { const m = bm.mesh(mMuro, true); if (m) root.add(m); }

  /* 2. el suelo fino: una malla de 2 m con el material del relieve; las celdas que corta un muro se quitan y en su lugar van dos
     franjas, una a cada lado del muro, que llegan justo hasta él */
  { const x0 = Math.floor(PAD.x0 / PS) * PS, y0 = Math.floor(PAD.y0 / PS) * PS, nx = Math.ceil((PAD.x1 - x0) / PS) + 1, ny = Math.ceil((PAD.y1 - y0) / PS) + 1, nv = nx * ny;
    const pos = [], col = [], idx = [], wd = new Float32Array(nv), c3 = [0, 0, 0], VERDE = [lin(.27), lin(.4), lin(.2)], GRIS = [lin(.36), lin(.36), lin(.35)];
    const color = (x, y, z, w, pl) => { groundColor(x, y, z, 0, c3); const k = pl ? 0 : clamp(w * 2 - .6, 0, 1), b = pl ? GRIS : VERDE, t = pl ? clamp(w * 2 - .6, 0, 1) : k; col.push(lerp(lin(c3[0]), b[0], t), lerp(lin(c3[1]), b[1], t), lerp(lin(c3[2]), b[2], t)); };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * PS, y = y0 + j * PS, w = wd[j * nx + i] = dominio(x, y), z = w > 0 ? gz(x, y) : 0; pos.push(x, z, -y); if (w > 0) color(x, y, z, w, enPlataforma(x, y, -.2)); else col.push(0, 0, 0); }
    const cortada = new Uint8Array((nx - 1) * (ny - 1));
    for (const s of SEG) { const i0 = Math.max(0, Math.floor((Math.min(s[0], s[2]) - 1.5 - x0) / PS)), i1 = Math.min(nx - 2, Math.floor((Math.max(s[0], s[2]) + 1.5 - x0) / PS)), j0 = Math.max(0, Math.floor((Math.min(s[1], s[3]) - 1.5 - y0) / PS)), j1 = Math.min(ny - 2, Math.floor((Math.max(s[1], s[3]) + 1.5 - y0) / PS)), sx = s[2] - s[0], sy = s[3] - s[1], l2 = sx * sx + sy * sy || 1;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const cx = x0 + (i + .5) * PS, cy = y0 + (j + .5) * PS, t = clamp(((cx - s[0]) * sx + (cy - s[1]) * sy) / l2, 0, 1); if (Math.hypot(s[0] + sx * t - cx, s[1] + sy * t - cy) < PS * .73) cortada[j * (nx - 1) + i] = 1; } }
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const k = j * nx + i; if (cortada[j * (nx - 1) + i] || !(wd[k] > 0 || wd[k + 1] > 0 || wd[k + nx] > 0 || wd[k + nx + 1] > 0)) continue;
      for (const q of [k, k + 1, k + nx, k + nx + 1]) if (!(wd[q] > 0)) { const x = pos[q * 3], y = -pos[q * 3 + 2]; pos[q * 3 + 1] = gz(x, y); groundColor(x, y, pos[q * 3 + 1], 0, c3); col[q * 3] = lin(c3[0]); col[q * 3 + 1] = lin(c3[1]); col[q * 3 + 2] = lin(c3[2]); wd[q] = 1e-6; }
      idx.push(k, k + 1, k + nx + 1, k, k + nx + 1, k + nx); GLO.celdas++; }
    /* franjas junto a los muros: tres metros a cada lado, con sus filas a la cota de su lado */
    const FILAS = [-3.2, -2.1, -1.05, -.02, TH, TH + 1, TH + 2.05, TH + 3.2];
    for (const r of RUN) { const st = r.st, base = pos.length / 3; let any = false; for (const e of st) if (e.m) any = true; if (!any) continue;
      for (const e of st) { let prev = e.zo; for (let q = 0; q < 8; q++) { const o = FILAS[q], x = e.x + e.nx * o, y = e.y + e.ny * o; let z = q === 3 ? e.zi : q === 4 ? e.zo : gz(x, y); if (q < 3 && z > e.zi + .6) z = e.zi; if (q > 4 && z < prev - 1) z = prev; if (q >= 4) prev = z; pos.push(x, z + .03, -y); color(x, y, z, 1, q < 4); } }
      for (let k = 0; k < st.length - 1; k++) { const a = st[k], b = st[k + 1]; if (!(a.m || b.m || (k > 0 && st[k - 1].m) || (k < st.length - 2 && st[k + 2].m))) continue;
        for (const q of [0, 1, 2, 4, 5, 6]) { const v0 = base + k * 8 + q, v1 = base + (k + 1) * 8 + q, v2 = v1 + 1, v3 = v0 + 1;
          /* que la cara mire hacia arriba */
          const ax = pos[v1 * 3] - pos[v0 * 3], az = pos[v1 * 3 + 2] - pos[v0 * 3 + 2], bx = pos[v3 * 3] - pos[v0 * 3], bz = pos[v3 * 3 + 2] - pos[v0 * 3 + 2]; if (az * bx - ax * bz > 0) idx.push(v0, v1, v2, v0, v2, v3); else idx.push(v0, v2, v1, v0, v3, v2); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, TERR.mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = -8; m.userData.keep = true; GLO.suelo3 = m; GLO.tri += idx.length / 3; root.add(m); }

  /* 3. puente A (calle 16A → glorieta): vigas, pila en la isleta, barandas de tubo amarillo sobre el pretil */
  const vigas = (E, d0, d1, offs) => { const n = Math.max(1, Math.round((d1 - d0) / 7)); for (const off of offs) for (let k = 0; k < n; k++) { const a = lado(E, d0 + (d1 - d0) * k / n, off, 1), b = lado(E, d0 + (d1 - d0) * (k + 1) / n, off, 1); beam(parts, [a[0], a[1], a[2] - CANTO - .22], [b[0], b[1], b[2] - CANTO - .22], .5, .55, M.viga); } };
  const TUBO = { base: .5, h: 1.18, paso: 2, wp: .09, rails: [[1.16, .1], [.86, .06]], mat: M.ama };
  const dA0 = EA.hacia(3052.6, 2950.2)[0], dA1 = EA.hacia(3034.9, 2923.3)[0], dG1 = Math.hypot(V.glo[2] - V.glo[0], V.glo[3] - V.glo[1]);
  vigas(EA, dA0 - .4, dA1, [-3, -1.5, 0, 1.5, 3]); vigas(EA, dA1, EA.tot, [-3, -1.5, 0, 1.5, 3]); vigas(EG, 0, Math.min(3.6, dG1), [-3, -1.5, 0, 1.5, 3]);
  { const a = EA.at(dA1), zg = gz(a[0], a[1]), zt = a[2] - CANTO - .5; box(parts, a, zg - .8, 1.1, 2.8, zt - .85 - zg + .8, [0, 1], M.horm); box(parts, a, zt - .85, 1.3, EA.half * 2 - .2, .85, [-a[4], a[3]], M.horm); }
  for (const sg of [1, -1]) { baranda(parts, d => lado(EA, d, EA.half - .14, sg), dA0 - 1, EA.tot, TUBO); baranda(parts, d => lado(EG, d, EG.half - .14, sg), 0, dG1 + 1.5, TUBO); }

  /* 4. puente B (avenida 30 de Agosto → avenida del Ferrocarril): vigas, el muro-pila del separador con sus rombos y barandas */
  { const d0 = EB.hacia(3021.6, 2877.4)[0], dp = EB.hacia(3032.1, 2884.6)[0], d1 = EB.hacia(3043.2, 2894.6)[0];
    vigas(EB, d0 - .5, dp, [-3, -1.5, 0, 1.5, 3]); vigas(EB, dp, d1 + .5, [-3, -1.5, 0, 1.5, 3]);
    const a = EB.at(dp), zt = a[2] - CANTO - .5, tx = .118, ty = .993, bp = new Buf(), A = [a[0] - tx * 5.2, a[1] - ty * 5.2], B = [a[0] + tx * 5.2, a[1] + ty * 5.2], z0 = Math.min(gz(A[0], A[1]), gz(B[0], B[1])) - .6;
    bp.wall(A, B, zt, zt, z0, z0, .8, 1); { const u = bp.u; for (let k = 0; k < u.length; k += 2) { u[k] = u[k] / 40; u[k + 1] = uvB(1, (u[k + 1] - z0 - .6) / 5); } } const m = bp.mesh(mMuro, true); if (m) root.add(m);
    for (const sg of [1, -1]) baranda(parts, d => lado(EB, d, EB.half - .14, sg), d0 - 2, d1 + 2, TUBO); }

  /* 5. la glorieta: defensa amarilla de doble onda por el borde de fuera, del estribo al punto norte, y el mástil de alumbrado de la isla */
  { const dfin = Math.min(EG.tot - 6, 146); baranda(parts, d => lado(EG, d, EG.half + .15, 1), dG1 + 2, dfin, { base: -.25, h: .72, paso: 2, wp: .12, rails: [[.56, .07, .3]], mat: M.ama });
    const p = [3013, 2927.5], z = gz(p[0], p[1]); cyl(parts, p, z - .3, .3, .17, 24, M.gris, 10); cyl(parts, p, z + 23.6, 1.15, 1.15, .22, M.gris, 12);
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.2832; box(parts, [p[0] + Math.cos(a) * 1.1, p[1] + Math.sin(a) * 1.1], z + 23.1, .5, .34, .32, [Math.cos(a), Math.sin(a)], M.foco, false); } }

  /* 6. «CL 17» pintado en el asfalto de la trinchera, de cara a quien sube hacia el Centro */
  if (V.trin) { const c = COR.find(q => q.id === 'trinchera'), q = c.en(78), z = c.z(78) + .13, tx = q[2], ty = q[3], w = 2.6, l = 3.6, b = new Buf(), P = (s, o) => [q[0] + tx * s - ty * o, q[1] + ty * s + tx * o, z + (c.z(78 + s) - c.z(78))];
    b.quad(P(0, w), P(0, -w), P(l, -w), P(l, w), [0, 0, 1, 0, 1, 1, 0, 1]); const m = b.mesh(new THREE.MeshBasicMaterial({ map: texRotulo(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 }), false); if (m) { m.userData.keep = true; root.add(m); } }

  parts.traverse(o => { if (o.isMesh) GLO.tri += 12; });
  const merged = mergeStatic(parts); root.add(merged);
  G.scene.add(root); GLO.group = root;
}
