/* El parque de la Paz (Pereira), con el Monumento al Oso de Anteojos.

   Sobre la foto de satélite (2026) y las fotos del lugar (2020–2021): un parque redondeado de unos 75 m, entre la calle 13 Bis, que lo
   rodea por el occidente, el norte y el oriente, y la avenida del Ferrocarril. Lo recorre un paseo de ladrillo en anillo, de tres metros
   y medio de ancho; dentro, prados abiertos con hileras de cipreses delgados y unos camellones de grama de medio metro. Al norte, en una
   plazoleta redonda de concreto, el oso: un oso de anteojos de pie, con los brazos en jarra, hecho de vainillas de fusil (de ahí el brillo
   de latón), sobre un pedestal de acero corten con una corona de hojas doradas y una placa, y este sobre dos gradas redondas. De la
   plazoleta baja una senda de concreto hasta el anillo. Al suroriente, una plazoleta de piso de colores en flor de seis pétalos con
   bancas alrededor y, más al oriente, un redondel de adoquín con grama y un árbol en el centro. Por el oriente, donde el terreno sube,
   graderías de grama en arco con el borde de concreto.

   En el juego la vía pasa por lo que es el costado sur del parque, y a su lado va ahora la calzada norte de la avenida (track.js, LADO):
   de la franja sur (el arco sur del anillo y su prado) no queda sitio, así que el anillo se cierra por dentro, pegado al andén.
   El contorno no se dibuja a mano: se tantea desde un punto interior hasta el bordillo de las calzadas que pinta city.js.

   El borde. Las calles que lo rodean suben en rampa hacia los puentes de las calles 13 y 14 y quedan hasta metro y medio sobre el prado;
   city.js las dejaba, como a toda rampa, sin andén y entre dos muros con pretil: el parque quedaba en un foso tapiado. Por el lado del
   parque se quita ese muro (W.sinPretil, que city.js consulta) y aquí se ponen el andén con su bordillo, a la cota de la calzada, y un
   talud de grama que baja al prado.
   Antes de este módulo el parque era la foto aérea estirada con los árboles del mapa. */
import * as THREE from 'three';
import { clamp, lerp, hash2, vnoise } from '../util.js';
import { W, gz, gzDraw, CELL, RSZ } from '../world.js';
import { nearest } from '../track.js';
import { G } from './scene.js';
import { tex } from './landmarks.js';
import { Buf } from './victoria.js';
import { texPrado, texAnden } from './talud6a.js';

export const PAZ = { ready: false, group: null, tri: 0, plantas: 0, per: 0, oso: [3386.5, 3076.5], borde: null, bordillo: null, suelo: null };

const C = [3388, 3066];          /* punto interior desde el que se tantea el contorno */
const N = 144, ANDEN = 1.9, TAU = Math.PI * 2, RAD = Math.PI / 180;
const OSO = PAZ.oso, MIRA = [-.2, -.98];          /* el oso mira al sur, hacia la senda */
const FLOR = [3396.6, 3052, 5.7], REDONDEL = [3409.6, 3053.4, 4.9], GRADAS = [3392, 3072, 22.3];
/* el paseo de ladrillo, por su eje (los puntos del sur se arriman solos al andén) */
const ANILLO = [[3378.9, 3088.5], [3368.5, 3084.5], [3361.6, 3075.7], [3363.3, 3066.6], [3367.5, 3057.5], [3373.6, 3049.9], [3381.1, 3043], [3390, 3040], [3400, 3040.5], [3410.5, 3043],
  [3417.5, 3049], [3416.5, 3057], [3411.8, 3065], [3410, 3074.1], [3404.6, 3081.7], [3392.5, 3086.6]];
const SENDAS = [   /* de concreto: [ancho, puntos] */
  [2.4, [[3387, 3073.2], [3387.2, 3071], [3386.4, 3062.8], [3383.4, 3054.4], [3380.4, 3048.4], [3378.4, 3046.2]]],
  [2.2, [[3386.5, 3079.9], [3386.2, 3087.8]]], [2.2, [[3385, 3088], [3385.4, 3093.4]]], [2.2, [[3401.3, 3083.4], [3405.4, 3089.8]]], [2.2, [[3362, 3072.2], [3352.6, 3072.6]]],
  [6, [[3356.9, 3063], [3357.6, 3056.5], [3360, 3049.5]]]];   /* la plazoleta baja del occidente */
const CIPRESES = [[3366.8, 3077, 3371.8, 3064.5, 5], [3371, 3078.5, 3376, 3066, 5], [3400.4, 3077.5, 3405.4, 3071.9, 4], [3397.3, 3074.8, 3402.3, 3069.2, 4]];
const CAMELLONES = [[3379.5, 3070.5, 1.19, 7, 3.2], [3374.3, 3056.8, 2.2, 6, 3], [3399.5, 3064.2, .1, 7, 3.2], [3394.5, 3079.5, -.25, 6, 3]];   /* [x, y, rumbo, largo, ancho] */
const ARBOLES = [[3380.4, 3059, 12.5, 0], [3403.4, 3058.6, 5.5, 7], [3390.5, 3058.6, 6, 7], [3404.4, 3087.2, 7, 6], [3393.4, 3082.4, 5, 7], [3355.5, 3083, 9, 0], [3355, 3066, 8, 7], [3372, 3091.2, 8, 6],
  [3396.5, 3090.6, 8, 0], [3422.3, 3052, 7, 7], [3364.5, 3044.5, 7, 6], [REDONDEL[0], REDONDEL[1], 6.5, 0]];

const azar = sd => () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
/* el suelo que se ve, y el más alto en un metro a la redonda (lo tendido de vértice a vértice no debe quedar bajo una arista del relieve) */
const gt = (x, y) => Math.max(gz(x, y), gzDraw(x, y));
const relieve = (x, y) => Math.max(gt(x, y), gt(x + 1.2, y), gt(x - 1.2, y), gt(x, y + 1.2), gt(x, y - 1.2));
let alto = relieve;   /* el suelo del parque: el relieve y, junto al borde, el talud que sube al andén (lo fija buildPaz) */
/* distancia al borde de la calzada a nivel más cercana (los puentes no cuentan) */
function aCalzada(x, y, lim) {
  const lx = W.lx, ly = W.ly, ci = clamp((x / CELL) | 0, 0, lx - 1), cj = clamp((y / CELL) | 0, 0, ly - 1); let bd = lim;
  for (let j = Math.max(0, cj - 1); j <= Math.min(ly - 1, cj + 1); j++) for (let i = Math.max(0, ci - 1); i <= Math.min(lx - 1, ci + 1); i++) {
    const R = W.cellR[j * lx + i]; if (!R) continue;
    for (let o = 0; o < R.length; o += RSZ) { if (R[o + 6] > 2 || (R[o + 8] & 2)) continue; const sx = R[o + 3] - R[o], sy = R[o + 4] - R[o + 1], sl = sx * sx + sy * sy || 1, t = clamp(((x - R[o]) * sx + (y - R[o + 1]) * sy) / sl, 0, 1), d = Math.hypot(R[o] + sx * t - x, R[o + 1] + sy * t - y) - Math.max(R[o + 7], 1.1); if (d < bd) bd = d; } }
  return bd;
}
const libre = (x, y, m, mv) => aCalzada(x, y, 10) > m && !nearest(x, y, mv);
/* un árbol puesto a mano (veg.js lee de W.forceTree la especie, el alto y el resalto sobre el relieve) */
const forceTree = (x, y, h, sp, mas) => { x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; const ci = Math.min(W.ly - 1, (y / CELL) | 0) * W.lx + Math.min(W.lx - 1, (x / CELL) | 0); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); (W.forceTree = W.forceTree || new Map()).set(Math.round(x * 2) + '_' + Math.round(y * 2), Object.assign({ sp, h }, mas)); };

/* El contorno, por rumbos desde C: hasta dónde llega el prado (RC, a un andén del bordillo) y dónde está el bordillo (RK) */
let RC = null, RK = null;
const porRumbo = A => a => { const t = ((a / TAU) % 1 + 1) % 1 * N, i = Math.floor(t) % N; return lerp(A[i], A[(i + 1) % N], t - Math.floor(t)); };
function contorno() {
  if (RC) return true; if (!W.cellR || !libre(C[0], C[1], ANDEN + .15, 8)) return false;
  const tantea = (m, mv) => { const A = new Float32Array(N);
    for (let i = 0; i < N; i++) { const a = i / N * TAU, cx = Math.cos(a), cy = Math.sin(a); let r0 = 0, r1 = -1;
      for (let r = .5; r <= 46; r += .5) { if (!libre(C[0] + cx * r, C[1] + cy * r, m, mv)) { r1 = r; break; } r0 = r; }
      if (r1 > 0) for (let k = 0; k < 8; k++) { const q = (r0 + r1) / 2; if (libre(C[0] + cx * q, C[1] + cy * q, m, mv)) r0 = q; else r1 = q; }
      A[i] = r0; }
    for (let i = 0; i < N; i++) A[i] = Math.min(A[i], 1.08 * Math.max(A[(i + N - 3) % N], A[(i + 3) % N]));   /* sin picos por los huecos entre dos calzadas */
    return A; };
  const k = tantea(.12, 5.5), c = tantea(ANDEN + .15, 8); for (let i = 0; i < N; i++) c[i] = Math.min(c[i], k[i] - 1.4);
  const B = [], K = []; let per = 0; for (let i = 0; i < N; i++) { const a = i / N * TAU; B.push([C[0] + Math.cos(a) * c[i], C[1] + Math.sin(a) * c[i]]); K.push([C[0] + Math.cos(a) * k[i], C[1] + Math.sin(a) * k[i]]); if (i) per += Math.hypot(B[i][0] - B[i - 1][0], B[i][1] - B[i - 1][1]); }
  PAZ.per = per; if (per < 150 || per > 330) return false;   /* las calles no son las que eran: mejor nada que un parque torcido */
  RC = c; RK = k; PAZ.borde = B; PAZ.bordillo = K; return true;
}
/* antes de la ciudad: del lado del parque, las rampas van sin muro ni pretil; y la zona verde del mapa (un polígono tendido en triángulos
   de hasta 16 m, con la foto aérea encima: asomaba a retazos sobre el prado) no se dibuja */
export function prepPaz() {
  if (!contorno()) return; const rk = porRumbo(RK), prev = W.sinPretil, pz = W.sinZona;
  W.sinPretil = (x, y) => (prev && prev(x, y)) || Math.abs(Math.hypot(x - C[0], y - C[1]) - rk(Math.atan2(y - C[1], x - C[0]))) < 1.3;
  W.sinZona = (x, y) => (pz && pz(x, y)) || Math.hypot(x - C[0], y - C[1]) < 15;
}
/* la cota a la que city.js dibuja el borde de la calzada más cercana (su zAt: relieve, subida de rampa y retoque sobre los quiebros) */
let VIAS = null;
function nivel(x, y) {
  if (!VIAS) { VIAS = []; W.roads.forEach(r => { const P = r.P; if (r.cls > 2 || ((r.fl | P.fl) & 2)) return; const LF = P.lift; let d = 0;
    for (let k = r.a + 1; k <= r.b; k++) { const x0 = P[k * 2 - 2], y0 = P[k * 2 - 1], x1 = P[k * 2], y1 = P[k * 2 + 1], len = Math.hypot(x1 - x0, y1 - y0); if (Math.min(Math.hypot(x0 - C[0], y0 - C[1]), Math.hypot(x1 - C[0], y1 - C[1])) < 70 + len) VIAS.push([x0, y0, x1, y1, LF ? LF[k - 1] : 0, LF ? LF[k] : 0, Math.max(r.hw, 1.1), r, d, len]); d += len; } }); }
  let bd = 1e9, bz = gt(x, y);
  for (const s of VIAS) { const sx = s[2] - s[0], sy = s[3] - s[1], t = clamp(((x - s[0]) * sx + (y - s[1]) * sy) / (sx * sx + sy * sy || 1), 0, 1), px = s[0] + sx * t, py = s[1] + sy * t, da = Math.hypot(x - px, y - py) || 1, d = da - s[6]; if (d >= bd) continue; bd = d;
    const L = lerp(s[4], s[5], t), ex = px + (x - px) / da * s[6], ey = py + (y - py) / da * s[6], q = s[7].dq; let dq = 0;
    if (q) { const D = q.d, V = q.v, dd = s[8] + s[9] * t; let k = 1; while (k < D.length - 1 && D[k] < dd) k++; dq = lerp(V[k - 1], V[k], clamp((dd - D[k - 1]) / (D[k] - D[k - 1] || 1), 0, 1)); }
    bz = lerp(gz(ex, ey), gz(px, py), Math.min(1, Math.abs(L))) + L + .08 + dq; }
  return bz;
}

/* ── texturas ─────────────────────────────────────────────────────────────────────────────────────────────────────── */
function repetida(t, an) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an || 8; return t; }
/* adoquín de ladrillo a soga: 8 × 16 piezas de 20 × 10 cm por lienzo */
const texLadrillo = () => repetida(tex(256, 256, (c, w, h) => { const R = azar(811); c.fillStyle = '#6e4636'; c.fillRect(0, 0, w, h);
  for (let j = 0; j < 16; j++) for (let i = -1; i < 9; i++) { const v = R(), x = i * 32 + (j % 2 ? 16 : 0), y = j * 16; c.fillStyle = `rgb(${(170 + v * 44) | 0},${(88 + v * 30) | 0},${(60 + v * 22) | 0})`; c.fillRect(x + 1, y + 1, 30, 14); if (x < 0) c.fillRect(x + w + 1, y + 1, 30, 14); }
  for (let k = 0; k < 2400; k++) { c.fillStyle = k % 3 ? 'rgba(40,24,18,.12)' : 'rgba(255,226,200,.1)'; c.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); } }));
/* las vainillas: trazos cortos claros y oscuros sobre latón; el tinte lo ponen los vértices (latón en el oso, óxido en el pedestal) */
const texVainillas = () => repetida(tex(128, 128, (c, w, h) => { const R = azar(53); c.fillStyle = '#b3a074'; c.fillRect(0, 0, w, h);
  for (let k = 0; k < 2600; k++) { const x = R() * w, y = R() * h, l = 2 + R() * 5, a = R() * Math.PI; c.strokeStyle = k % 3 ? 'rgba(34,24,10,.6)' : 'rgba(255,240,180,.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } }), 4);

/* ── piezas ───────────────────────────────────────────────────────────────────────────────────────────────────────── */
/* cinta tendida sobre el suelo a lo largo de P (puntos a metro y medio como mucho); cerr: P acaba donde empieza */
function cinta(B, P, w, k, col, dz, cerr) {
  const n = P.length, L = []; let s = 0;
  for (let i = 0; i < n; i++) { const a = P[i === 0 ? (cerr ? n - 2 : 0) : i - 1], b = P[i === n - 1 ? (cerr ? 1 : n - 1) : i + 1], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1, nx = -ty / l, ny = tx / l;
    if (i) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    const fila = []; for (const o of [-1, 0, 1]) { const x = P[i][0] + nx * o * w / 2, y = P[i][1] + ny * o * w / 2; fila.push(B.v([x, y, alto(x, y) + dz], s / k, (o + 1) * w / 2 / k, col(x, y))); } L.push(fila); }
  for (let i = 0; i < n - 1; i++) { const a = L[i], b = L[i + 1]; for (let j = 0; j < 2; j++) B.i.push(a[j], a[j + 1], b[j + 1], a[j], b[j + 1], b[j]); }
}
/* corona circular tendida sobre el suelo (r0 = 0: disco) */
function aro(B, cx, cy, r0, r1, k, col, dz, na) {
  const nr = Math.max(1, Math.ceil((r1 - r0) / 1.5)); let prev = null;
  for (let j = 0; j <= nr; j++) { const r = lerp(r0, r1, j / nr), fila = [];
    for (let i = 0; i < na; i++) { const a = i / na * TAU, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; fila.push(B.v([x, y, alto(x, y) + dz], x / k, y / k, col(x, y))); }
    if (prev) for (let i = 0; i < na; i++) { const i2 = (i + 1) % na; B.i.push(prev[i], prev[i2], fila[i2], prev[i], fila[i2], fila[i]); }
    prev = fila; }
}
/* tronco de cono derecho, con tapa plana */
function tronco(B, cx, cy, rb, rt, z0, z1, col, na, tapa, k) {
  const a0 = [], a1 = [], K = k || 1;
  for (let i = 0; i <= na; i++) { const a = i / na * TAU, c = Math.cos(a), s = Math.sin(a), u = i / na * TAU * rb / K; a0.push(B.v([cx + c * rb, cy + s * rb, z0], u, z0 / K, col)); a1.push(B.v([cx + c * rt, cy + s * rt, z1], u, z1 / K, col)); }
  for (let i = 0; i < na; i++) B.i.push(a0[i], a0[i + 1], a1[i + 1], a0[i], a1[i + 1], a1[i]);
  if (tapa) { const o = B.v([cx, cy, z1], cx / K, cy / K, col), t = []; for (let i = 0; i < na; i++) { const a = i / na * TAU, x = cx + Math.cos(a) * rt, y = cy + Math.sin(a) * rt; t.push(B.v([x, y, z1], x / K, y / K, col)); } for (let i = 0; i < na; i++) B.i.push(o, t[i], t[(i + 1) % na]); }
}
/* elipsoide: c [x, y, z], r [a lo ancho, hacia delante, alto], (fx, fy) hacia delante */
function elip(B, c, r, col, fx, fy, nlat, nlon) {
  const rx = fy, ry = -fx, NL = nlat || 6, NO = nlon || 10, id = [];
  for (let i = 0; i <= NL; i++) { const v = i / NL, ph = (v - .5) * Math.PI, cz = Math.sin(ph), cr = Math.cos(ph), fila = [];
    for (let j = 0; j <= NO; j++) { const u = j / NO, th = u * TAU, lx = Math.cos(th) * cr * r[0], ly = Math.sin(th) * cr * r[1]; fila.push(B.v([c[0] + rx * lx + fx * ly, c[1] + ry * lx + fy * ly, c[2] + cz * r[2]], u * 3 * Math.max(1, r[0] * 2), v * 2 * Math.max(1, r[2] * 2), col)); }
    id.push(fila); }
  for (let i = 0; i < NL; i++) for (let j = 0; j < NO; j++) B.i.push(id[i][j], id[i][j + 1], id[i + 1][j + 1], id[i][j], id[i + 1][j + 1], id[i + 1][j]);
}
/* caja apoyada en z0: largo l (según ang), ancho w, alto h */
function caja(B, cx, cy, z0, l, w, h, ang, col) {
  const c = Math.cos(ang), s = Math.sin(ang), q = (u, v) => [cx + c * u - s * v, cy + s * u + c * v], p = [q(-l / 2, -w / 2), q(l / 2, -w / 2), q(l / 2, w / 2), q(-l / 2, w / 2)], z1 = z0 + h;
  for (let k = 0; k < 4; k++) { const a = p[k], b = p[(k + 1) % 4]; B.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], null, col); }
  B.quad([p[0][0], p[0][1], z1], [p[1][0], p[1][1], z1], [p[2][0], p[2][1], z1], [p[3][0], p[3][1], z1], null, col);
}
/* barra de sección cuadrada entre dos puntos [x, y, z] */
function barra(B, a, b, t, col) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]) || 1, up = Math.abs(d[2]) / l > .9 ? [1, 0, 0] : [0, 0, 1];
  let u = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]]; const ul = Math.hypot(u[0], u[1], u[2]) || 1; u = u.map(v => v / ul * t / 2);
  let v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]]; const vl = Math.hypot(v[0], v[1], v[2]) || 1; v = v.map(q => q / vl * t / 2);
  const P = (o, su, sv) => [o[0] + u[0] * su + v[0] * sv, o[1] + u[1] * su + v[1] * sv, o[2] + u[2] * su + v[2] * sv], S = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let k = 0; k < 4; k++) { const s0 = S[k], s1 = S[(k + 1) % 4]; B.quad(P(a, s0[0], s0[1]), P(a, s1[0], s1[1]), P(b, s1[0], s1[1]), P(b, s0[0], s0[1]), null, col); }
}
/* ciprés: un huso de seis caras */
function cipres(B, x, y, z, h, r) {
  const g = .8 + hash2(x * .7, y * .9) * .4, PERF = [[0, .45], [.1, .85], [.38, 1], [.72, .7], [.93, .3]]; let prev = null;
  for (const [f, k] of PERF) { const fila = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + f * 2; fila.push(B.v([x + Math.cos(a) * r * k, y + Math.sin(a) * r * k, z + h * f], i / 3, f * 3, [.08 * g * (.8 + f * .5), .2 * g * (.8 + f * .5), .09 * g])); }
    if (prev) for (let i = 0; i < 6; i++) { const i2 = (i + 1) % 6; B.i.push(prev[i], prev[i2], fila[i2], prev[i], fila[i2], fila[i]); } prev = fila; }
  const o = B.v([x, y, z + h], .5, 3, [.1 * g, .25 * g, .1 * g]); for (let i = 0; i < 6; i++) B.i.push(prev[i], prev[(i + 1) % 6], o);
}

/* el oso: elipsoides sobre el eje del cuerpo, en metros desde la coronación del pedestal ([derecha, delante, alto], radios, ¿claro?) */
const E = .92, LATON = [.86, .72, .42], CLARO = [1.25, 1.12, .78], CORTEN = [.78, .36, .2], ORO = [1.5, 1.2, .5];
const CUERPO = [
  [-.36, 0, .7, .34, .38, .74], [.36, 0, .7, .34, .38, .74], [-.38, .2, .12, .27, .42, .14], [.38, .2, .12, .27, .42, .14],   /* piernas y pies */
  [0, .02, 1.35, .58, .5, .62], [0, .1, 1.75, .56, .5, .66], [0, .04, 2.2, .54, .46, .52], [-.48, 0, 2.38, .28, .28, .27], [.48, 0, 2.38, .28, .28, .27],   /* cadera, barriga, pecho, hombros */
  [0, .06, 2.62, .33, .32, .3], [0, .1, 2.95, .36, .38, .34], [0, .47, 2.87, .17, .3, .15, 1], [-.26, .02, 3.27, .11, .09, .11], [.26, .02, 3.27, .11, .09, .11],   /* cuello, cabeza, hocico, orejas */
  [-.15, .36, 3.02, .11, .09, .11, 1], [.15, .36, 3.02, .11, .09, .11, 1]];   /* los anteojos */
function oso(B, BM, x, y, z) {
  const fx = MIRA[0] / Math.hypot(MIRA[0], MIRA[1]), fy = MIRA[1] / Math.hypot(MIRA[0], MIRA[1]), rx = fy, ry = -fx, en = (lx, ly, lz) => [x + (rx * lx + fx * ly) * E, y + (ry * lx + fy * ly) * E, z + lz * E];
  for (const q of CUERPO) elip(B, en(q[0], q[1], q[2]), [q[3] * E, q[4] * E, q[5] * E], q[6] ? CLARO : LATON, fx, fy);
  /* brazos en jarra: del hombro al codo, hacia fuera, y de ahí a la cadera */
  for (const s of [-1, 1]) { const H = [s * .58, 0, 2.36], K = [s * .96, -.08, 1.86], M = [s * .54, .16, 1.5];
    for (const [a, b, r0, r1] of [[H, K, .26, .21], [K, M, .21, .18]]) for (let k = 0; k <= 3; k++) { const t = k / 3, r = lerp(r0, r1, t) * E; elip(B, en(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)), [r, r, r * 1.15], LATON, fx, fy, 5, 8); } }
  elip(BM, en(-.15, .44, 3.04), [.035, .03, .035], [.01, .01, .01], fx, fy, 3, 6); elip(BM, en(.15, .44, 3.04), [.035, .03, .035], [.01, .01, .01], fx, fy, 3, 6); elip(BM, en(0, .75, 2.89), [.06, .04, .05], [.012, .01, .01], fx, fy, 3, 6);   /* ojos y nariz */
}

export function buildPaz() {
  if (!W.cellR || !W.cellPT || PAZ.ready || !contorno()) return;
  const rc = porRumbo(RC), borde = PAZ.borde, bordillo = PAZ.bordillo;
  const dentro = (x, y, m) => Math.hypot(x - C[0], y - C[1]) < rc(Math.atan2(y - C[1], x - C[0])) - (m || 0);
  /* 1. el borde: la cota del andén en cada rumbo (la de la calzada, más el bordillo) y el ancho del talud con que el prado baja de ahí
     al relieve (2 de base por 1 de alto) */
  const ZK = new Float32Array(N), TW = new Float32Array(N);
  { const z0 = new Float32Array(N); for (let i = 0; i < N; i++) z0[i] = nivel(bordillo[i][0], bordillo[i][1]) + .17;
    for (let i = 0; i < N; i++) { const a = i / N * TAU, b = borde[i], k = bordillo[i]; ZK[i] = Math.max((z0[(i + N - 1) % N] + 2 * z0[i] + z0[(i + 1) % N]) / 4, relieve(b[0], b[1]) + .06, relieve((b[0] + k[0]) / 2, (b[1] + k[1]) / 2) + .06, relieve(k[0], k[1]) + .04);
      TW[i] = clamp(2 * (ZK[i] - relieve(C[0] + Math.cos(a) * (RC[i] - 3), C[1] + Math.sin(a) * (RC[i] - 3))), 1, 4.2); } }
  const zk = porRumbo(ZK), tw = porRumbo(TW);
  alto = (x, y) => { const g = relieve(x, y), a = Math.atan2(y - C[1], x - C[0]), d = rc(a) - Math.hypot(x - C[0], y - C[1]), w = tw(a); if (d >= w) return g;
    const f = clamp(d / w, 0, 1), z = lerp(zk(a) - .13, g, f * f * (3 - 2 * f)); return d < .4 ? z : Math.max(g, z); };
  PAZ.suelo = (x, y) => alto(x, y);

  /* fuera los árboles que el mapa traía dentro, y nada silvestre: solo lo sembrado aquí */
  { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of borde) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    for (let j = Math.max(0, (y0 / CELL) | 0); j <= Math.min(W.ly - 1, (y1 / CELL) | 0); j++) for (let i = Math.max(0, (x0 / CELL) | 0); i <= Math.min(W.lx - 1, (x1 / CELL) | 0); i++) { const ci = j * W.lx + i, T0 = W.cellPT[ci]; if (!T0) continue; const keep = []; for (let k = 0; k < T0.length; k += 2) if (!dentro(T0[k], T0[k + 1], -2.4)) keep.push(T0[k], T0[k + 1]); W.cellPT[ci] = keep; }
    W.noWild = (W.noWild || []).concat([bordillo]); }

  const BP = new Buf(), BL = new Buf(), BC = new Buf(), BO = new Buf(), BM = new Buf();   /* prado · ladrillo · concreto · latón y corten · sin textura */
  const prado = (x, y) => { const g = .86 + .2 * vnoise(x / 11 + 1.7, y / 11 + 4.2) + .1 * vnoise(x / 3.1 + 5.3, y / 3.1); return [g * 1.02, g * 1.07, g * .84]; };
  const gris = (x, y) => { const g = .9 + .14 * vnoise(x / 4 + 2.2, y / 4); return [g, g, g * .98]; };
  const rojo = (x, y) => { const g = .88 + .18 * vnoise(x / 5 + 7.1, y / 5 + 1.3); return [g, g * .97, g * .95]; };

  /* 2. el andén del contorno con su bordillo, y el prado, del andén al centro, en aros (los primeros, apretados: son el talud) */
  { let s = 0; const A = [], Bk = [], Bz = [], CL = [1.04, 1.04, 1.02], CK = [.8, .8, .78];
    for (let i = 0; i <= N; i++) { const j = i % N, b = borde[j], k = bordillo[j]; if (i) s += Math.hypot(k[0] - bordillo[i - 1][0], k[1] - bordillo[i - 1][1]);
      A.push(BC.v([b[0], b[1], ZK[j]], s / 2.4, 0, CL)); Bk.push(BC.v([k[0], k[1], ZK[j]], s / 2.4, .8, CL)); Bz.push(BC.v([k[0], k[1], ZK[j] - .42], s / 2.4, .97, CK)); }
    for (let i = 0; i < N; i++) BC.i.push(A[i], Bk[i], Bk[i + 1], A[i], Bk[i + 1], A[i + 1], Bk[i], Bz[i], Bz[i + 1], Bk[i], Bz[i + 1], Bk[i + 1]); }
  { const AROS = [[0, 1], [.7, 1], [1.4, 1], [2.1, 1], [2.8, 1], [3.6, 1], [4.6, 1], [0, .8], [0, .7], [0, .6], [0, .5], [0, .4], [0, .3], [0, .2], [0, .1]]; let prev = null;
    for (const [d, f] of AROS) { const fila = borde.map((p, i) => { const r = (RC[i] - d) * f, a = i / N * TAU, x = C[0] + Math.cos(a) * r, y = C[1] + Math.sin(a) * r; return BP.v([x, y, d === 0 && f === 1 ? ZK[i] - .03 : alto(x, y) + .1], x / 6, y / 6, prado(x, y)); });
      if (prev) for (let i = 0; i < N; i++) { const i2 = (i + 1) % N; BP.i.push(prev[i], prev[i2], fila[i2], prev[i], fila[i2], fila[i]); } prev = fila; }
    const o = BP.v([C[0], C[1], alto(C[0], C[1]) + .1], C[0] / 6, C[1] / 6, prado(C[0], C[1])); for (let i = 0; i < N; i++) BP.i.push(prev[i], prev[(i + 1) % N], o); }

  /* 3. el anillo de ladrillo: curva cerrada por los puntos del eje, metida dentro del contorno */
  const eje = []; { const n = ANILLO.length;
    for (let k = 0; k < n; k++) { const p0 = ANILLO[(k + n - 1) % n], p1 = ANILLO[k], p2 = ANILLO[(k + 1) % n], p3 = ANILLO[(k + 2) % n], m = Math.max(2, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 1.1));
      for (let q = 0; q < m; q++) { const t = q / m, t2 = t * t, t3 = t2 * t, f = j => .5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t3); eje.push([f(0), f(1)]); } }
    const mete = () => { for (const p of eje) for (let k = 0; k < 80 && !dentro(p[0], p[1], tw(Math.atan2(p[1] - C[1], p[0] - C[0])) + 2.1); k++) { const l = Math.hypot(p[0] - C[0], p[1] - C[1]) || 1; p[0] -= (p[0] - C[0]) / l * .3; p[1] -= (p[1] - C[1]) / l * .3; } };
    mete(); for (let it = 0; it < 6; it++) { const Q = eje.map(p => [p[0], p[1]]), m = eje.length; for (let i = 0; i < m; i++) { const a = Q[(i + m - 1) % m], b = Q[(i + 1) % m]; eje[i][0] = (a[0] + 2 * Q[i][0] + b[0]) / 4; eje[i][1] = (a[1] + 2 * Q[i][1] + b[1]) / 4; } } mete();
    eje.push([eje[0][0], eje[0][1]]); cinta(BL, eje, 3.6, 1.6, rojo, .19, true); }
  const cercaAnillo = (x, y) => { let d = 1e9; for (const p of eje) d = Math.min(d, Math.hypot(p[0] - x, p[1] - y)); return d; };

  /* 4. sendas y plazoletas de concreto */
  for (const [w, P] of SENDAS) { const D = []; for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.3)); for (let q = k > 1 ? 1 : 0; q <= m; q++) D.push([lerp(a[0], b[0], q / m), lerp(a[1], b[1], q / m)]); }
    cinta(BC, D.filter(p => dentro(p[0], p[1], .1)), w, 2.4, gris, .13, false); }
  aro(BC, OSO[0], OSO[1], 0, 3.7, 2.4, gris, .17, 28);
  /* la flor: base clara, seis pétalos de dos tonos, el centro amarillo y bancas alrededor */
  { const [fx, fy, fr] = FLOR; aro(BC, fx, fy, 0, fr, 2.4, (x, y) => { const g = gris(x, y); return [g[0] * 1.06, g[1] * 1.0, g[2] * .86]; }, .15, 36);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + .3, c = Math.cos(a), s = Math.sin(a), col = k % 2 ? [1.02, .8, .7] : [.74, .5, .46], PF = [[1.3, 0], [2.3, 1.15], [3.4, 1.75], [4.4, 1.3], [5.25, 0]]; let prev = null;
      for (const [r, hw] of PF) { const fila = [-1, 0, 1].map(o => { const x = fx + c * r - s * hw * o, y = fy + s * r + c * hw * o; return BL.v([x, y, alto(x, y) + .21], x / 1.6, y / 1.6, col); }); if (prev) for (let j = 0; j < 2; j++) BL.i.push(prev[j], prev[j + 1], fila[j + 1], prev[j], fila[j + 1], fila[j]); prev = fila; }
      const bx = fx + c * (fr + .9), by = fy + s * (fr + .9); if (dentro(bx, by, 1.2) && cercaAnillo(bx, by) > 2.6) caja(BC, bx, by, alto(bx, by) + .1, 1.9, .5, .46, a + Math.PI / 2, [1.12, 1.12, 1.1]); }
    aro(BC, fx, fy, 0, 1.2, 2.4, () => [1.3, 1.08, .5], .24, 18);
    /* el domo de trepar: nudos rojos y barras verdes */
    const zf = alto(fx, fy) + .24, nd = [[fx, fy, zf + 1.75]], V = [.1, .5, .32]; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; nd.push([fx + Math.cos(a) * 1.05, fy + Math.sin(a) * 1.05, zf + 1.4]); }
    for (let i = 0; i < 5; i++) { const a = (i + .5) / 5 * TAU; nd.push([fx + Math.cos(a) * 1.75, fy + Math.sin(a) * 1.75, zf + .75]); } for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; nd.push([fx + Math.cos(a) * 2, fy + Math.sin(a) * 2, zf]); }
    for (let i = 0; i < 5; i++) { const i2 = (i + 1) % 5; barra(BM, nd[0], nd[1 + i], .06, V); barra(BM, nd[1 + i], nd[1 + i2], .06, V); barra(BM, nd[1 + i], nd[6 + i], .06, V); barra(BM, nd[1 + i2], nd[6 + i], .06, V); barra(BM, nd[6 + i], nd[6 + i2], .06, V); barra(BM, nd[6 + i], nd[11 + i2], .06, V); barra(BM, nd[6 + i], nd[11 + i], .06, V); }
    for (let i = 0; i < 11; i++) elip(BM, nd[i], [.1, .1, .1], [.85, .1, .08], 0, 1, 3, 6); }
  /* el redondel de adoquín con grama, con su borde */
  { const [x, y, r] = REDONDEL; aro(BC, x, y, 0, r - .4, .8, (px, py) => { const g = .9 + .2 * hash2(Math.floor(px / .96) + .5, Math.floor(py / .96) + .5); return [.62 * g, .86 * g, .5 * g]; }, .15, 30); aro(BC, x, y, r - .4, r, 2.4, () => [1.12, 1.12, 1.1], .2, 30); }

  /* 5. el oso, su pedestal de corten con la corona de hojas y la placa, y las dos gradas */
  { const zo = alto(OSO[0], OSO[1]) + .18, zp = zo + .4, HP = 2.3, zt = zp + HP; tronco(BC, OSO[0], OSO[1], 2.3, 2.3, zo - .3, zo + .2, [1.02, 1.02, 1], 28, true, 2.4); tronco(BC, OSO[0], OSO[1], 1.6, 1.6, zo + .2, zp, [1.06, 1.06, 1.04], 24, true, 2.4);
    tronco(BO, OSO[0], OSO[1], 1, .9, zp, zt, CORTEN, 22, true, .9);
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + (i % 2) * .1, c = Math.cos(a), s = Math.sin(a), r0 = .84, r1 = 1.34 + (i % 2) * .12, w = .17, z1 = zt + .1 + (i % 2) * .1;
      BO.quad([OSO[0] + c * r0 + s * w, OSO[1] + s * r0 - c * w, zt + .02], [OSO[0] + c * r1 * .82 + s * w * 1.3, OSO[1] + s * r1 * .82 - c * w * 1.3, z1], [OSO[0] + c * r1, OSO[1] + s * r1, z1 - .05], [OSO[0] + c * r1 * .82 - s * w * 1.3, OSO[1] + s * r1 * .82 + c * w * 1.3, z1], null, ORO); BO.tri([OSO[0] + c * r0 + s * w, OSO[1] + s * r0 - c * w, zt + .02], [OSO[0] + c * r1 * .82 - s * w * 1.3, OSO[1] + s * r1 * .82 + c * w * 1.3, z1], [OSO[0] + c * r0 - s * w, OSO[1] + s * r0 + c * w, zt + .02], null, ORO); }
    { const l = Math.hypot(MIRA[0], MIRA[1]), fx = MIRA[0] / l, fy = MIRA[1] / l, px = OSO[0] + fx * .935, py = OSO[1] + fy * .935; caja(BM, px, py, zp + .95, .08, .68, .5, Math.atan2(fy, fx), [.035, .028, .02]); }
    oso(BO, BM, OSO[0], OSO[1], zt); }

  /* 6. las graderías del oriente: cinco gradas de grama en arco, con contrahuella y borde de concreto */
  { const [gx, gy, r0] = GRADAS, a0 = -25 * RAD, a1 = 27 * RAD, NA = 14, NS = 5, H = .36, pt = (a, r) => [gx + Math.cos(a) * r, gy + Math.sin(a) * r], BLC = [1.08, 1.08, 1.06]; let zb = 0;
    for (let i = 0; i <= NA; i++) { const p = pt(lerp(a0, a1, i / NA), r0); zb += alto(p[0], p[1]); } zb = zb / (NA + 1) + .12;
    const pie = p => Math.min(alto(p[0], p[1]), zb) - .35, P3 = (p, z) => [p[0], p[1], z];
    for (let k = 0; k < NS; k++) { const ra = r0 + k, z = zb + H * (k + 1);
      for (let i = 0; i < NA; i++) { const A = lerp(a0, a1, i / NA), B2 = lerp(a0, a1, (i + 1) / NA), p = pt(A, ra), q = pt(B2, ra), p1 = pt(A, ra + .42), q1 = pt(B2, ra + .42), p2 = pt(A, ra + 1), q2 = pt(B2, ra + 1), u0 = i * 1.6 / 2.4, u1 = (i + 1) * 1.6 / 2.4;
        BC.quad(P3(q, k ? z - H : pie(q)), P3(p, k ? z - H : pie(p)), P3(p, z), P3(q, z), [u1, 0, u0, 0, u0, .2, u1, .2], BLC); BC.quad(P3(p, z), P3(p1, z), P3(q1, z), P3(q, z), [u0, .2, u0, .38, u1, .38, u1, .2], BLC);
        BP.quad(P3(p1, z), P3(p2, z), P3(q2, z), P3(q1, z), [p1[0] / 6, p1[1] / 6, p2[0] / 6, p2[1] / 6, q2[0] / 6, q2[1] / 6, q1[0] / 6, q1[1] / 6], prado(p1[0], p1[1]));
        if (k === NS - 1) BC.quad(P3(p2, pie(p2)), P3(q2, pie(q2)), P3(q2, z), P3(p2, z), null, BLC); }
      for (const A of [a0, a1]) { const p = pt(A, ra), p2 = pt(A, ra + 1); BC.quad(P3(p, pie(p)), P3(p2, pie(p2)), P3(p2, z), P3(p, z), null, BLC); } } }

  /* 7. camellones de grama, cipreses, bancas y farolas */
  for (const [x, y, ang, L, Wd] of CAMELLONES) { if (!dentro(x, y, 4) || cercaAnillo(x, y) < 4) continue; const c = Math.cos(ang), s = Math.sin(ang), q = (u, v, h) => { const px = x + c * u - s * v, py = y + s * u + c * v; return [px, py, alto(px, py) + .08 + h]; }, h = .55, a = [q(-L / 2, -Wd / 2, 0), q(L / 2, -Wd / 2, 0), q(L / 2, Wd / 2, 0), q(-L / 2, Wd / 2, 0)], b = [q(-L / 2 + 1.1, -Wd / 2 + 1, h), q(L / 2 - 1.1, -Wd / 2 + 1, h), q(L / 2 - 1.1, Wd / 2 - 1, h), q(-L / 2 + 1.1, Wd / 2 - 1, h)];
    for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4, g = k % 2 ? 1.16 : .98; BP.quad(a[k], a[k2], b[k2], b[k], [a[k][0] / 6, a[k][1] / 6, a[k2][0] / 6, a[k2][1] / 6, b[k2][0] / 6, b[k2][1] / 6, b[k][0] / 6, b[k][1] / 6], [g, g * 1.06, g * .82]); } BP.quad(b[0], b[1], b[2], b[3], [b[0][0] / 6, b[0][1] / 6, b[1][0] / 6, b[1][1] / 6, b[2][0] / 6, b[2][1] / 6, b[3][0] / 6, b[3][1] / 6], [1.12, 1.18, .9]); }
  for (const [x0, y0, x1, y1, n] of CIPRESES) for (let k = 0; k < n; k++) { const x = lerp(x0, x1, k / (n - 1)), y = lerp(y0, y1, k / (n - 1)); if (!dentro(x, y, 2) || cercaAnillo(x, y) < 2.6) continue; cipres(BM, x, y, alto(x, y) + .05, 4.4 + hash2(x * .3, y * .7) * 1.3, .5); PAZ.plantas++; }
  { const m = eje.length - 1, GR = [.17, .17, .19]; let s = 0, pb = 9, pf = 4;
    for (let i = 1; i < m; i++) { const a = eje[i - 1], b = eje[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l, ex = b[0] - C[0], ey = b[1] - C[1], sg = (-ty * ex + tx * ey) > 0 ? 1 : -1, nx = -ty * sg, ny = tx * sg; s += l;   /* (nx, ny): hacia fuera del anillo */
      if (s > pb) { pb = s + 27; const x = b[0] - nx * 2.5, y = b[1] - ny * 2.5; if (Math.hypot(x - OSO[0], y - OSO[1]) > 5 && Math.hypot(x - FLOR[0], y - FLOR[1]) > FLOR[2] + 1.5 && Math.hypot(x - REDONDEL[0], y - REDONDEL[1]) > REDONDEL[2] + 1) caja(BC, x, y, alto(x, y) + .1, 1.9, .5, .46, Math.atan2(ty, tx), [1.12, 1.12, 1.1]); }
      if (s > pf) { pf = s + 19; const x = b[0] + nx * 2.3, y = b[1] + ny * 2.3; if (!dentro(x, y, .4)) continue; const z = alto(x, y) + .05, an = Math.atan2(-ny, -nx);
        caja(BM, x, y, z, .14, .14, 5.2, an, GR); caja(BM, x - nx * .5, y - ny * .5, z + 5.1, 1.1, .09, .09, an, GR); caja(BM, x - nx * 1.05, y - ny * 1.05, z + 5, .55, .24, .1, an, [.82, .82, .76]); } } }
  for (const [x, y, h, sp] of ARBOLES) if (dentro(x, y, 1.5)) { forceTree(x, y, h, sp, { dz: alto(x, y) - gz(x, y) + .1 }); PAZ.plantas++; }

  const grp = new THREE.Group(); grp.name = 'parque-de-la-paz';
  const suelo = (map, f) => new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: .95, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -f, polygonOffsetUnits: -2 * f });
  for (const [B, mat, cast, ord, name] of [[BP, suelo(texPrado(), 1), 0, 1, 'prado'], [BL, suelo(texLadrillo(), 2), 0, 2, 'ladrillo'], [BC, suelo(texAnden(), 2), 1, 2, 'concreto'],
    [BO, new THREE.MeshStandardMaterial({ map: texVainillas(), vertexColors: true, roughness: .5, metalness: .55, envMapIntensity: .9, side: THREE.DoubleSide }), 1, 0, 'oso'],
    [BM, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0, side: THREE.DoubleSide }), 1, 0, 'mobiliario']]) { const m = B.mesh(mat, cast, ord); if (m) { m.name = name; grp.add(m); PAZ.tri += B.i.length / 3; } }
  G.scene.add(grp); PAZ.group = grp; PAZ.ready = true;
}
