/* ───────── La avenida al estadio por La Villa (Pereira) ─────────
   La «Avenida Villa Olímpica»: sale por debajo de la avenida 30 de Agosto, baja entre el parque de La Villa y los galpones de Expofuturo,
   llega de frente al obelisco de la glorieta y, por el ramal del costado norte de la plaza, sigue a la calle 85, al lado del estadio.

   Medido: el relieve (malla propia de 2,5 m), los bordes de vía, la planta y la cota de las construcciones, de la cartografía 1:1.000 del IGAC
   (tools/avestadio.py → avestadiodata.js); los anchos de carril, separador, andenes, cebras y achurados, sobre la foto aérea de Esri, que casa con ella.
   Visto en Street View (abril de 2024 y marzo de 2026): la sección de la avenida con su ciclobanda y sus bolardos amarillos, los tulipanes
   africanos del separador, los pilares rojos, el murete de piedra con malla, la glorieta de losas de concreto, la forma y los colores del
   obelisco, la baranda amarilla del puente, el supermercado, la bodega crema y vino, el quiosco amarillo y las banderas de la plaza.
   Aproximado: el sitio exacto de cada árbol, poste y venta, el fondo de los galpones, la forma del monumento de concreto de la plaza y el alto del
   obelisco (35 m en el mapa: no se pudo comprobar).

   Coordenadas de la avenida: s, metros hacia la 30 de Agosto desde la llegada a la glorieta; o, metros al oriente. */
import * as THREE from 'three';
import { clamp, lerp, smooth, vnoise, hash2 } from '../util.js';
import { W, M as META } from '../world.js';
import { G } from './scene.js';
import { TERR } from './terrain.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { Buf, box, cyl, beam } from './victoria.js';
import { Obra, caja, dentro, dlinea, rnd } from './bloques.js';
import { kit } from './plazasol.js';
import { MAT, sueloMat } from './matecana.js';
import { MAT_DATA as MD } from './matecanadata.js';
import { EST, sueloEst } from './estadio.js';
import { ESTD } from './estadiodata.js';
import { C as CE } from './estadiogradas.js';
import { AVE_DATA as D } from './avestadiodata.js';
import { ARB, arbol } from './arboles.js';
import { poner } from './carros.js';

export const AVE = { ready: false, listo: false, group: null, tri: 0, arboles: 0, bolardos: 0 };
const PS = D.paso, X0 = D.x0, Y0 = D.y0, NX = D.nx, NY = D.ny, X1 = X0 + (NX - 1) * PS, Y1 = Y0 + (NY - 1) * PS, CX = (NX - 1) / 4, CY = (NY - 1) / 4;
const lin = v => Math.pow(clamp(v, 0, 1), 2.2), PI = Math.PI;

/* ───────── ejes ───────── */
const OX = -3498, OY = 2700, UX = .4775, UY = .8786;
export const soAv = (s, o) => [OX + UX * s + UY * o, OY + UY * s - UX * o];
const aSO = (x, y) => [(x - OX) * UX + (y - OY) * UY, (x - OX) * UY - (y - OY) * UX];
const med = s => -2.2 + .0105 * s;                                   /* centro del separador */
const eO = s => med(s) + lerp(10, 8, smooth(268, 300, s));           /* sardinel de fuera de la calzada oriental */
const vE = s => 4.5 * smooth(44, 68, s), aE = s => lerp(3.2, 9.6, smooth(44, 68, s));   /* ancho de la franja verde oriental y borde de fuera de su andén: nacen en la curva del ramal */
const eW = s => med(s) - lerp(10.6, 8.2, smooth(268, 300, s));       /* y de la occidental */
/* perfil de la avenida (IGAC, medias de los puntos sobre la calzada) */
const ZA = [[-45, 1283], [-30, 1283.5], [-10, 1284.3], [5, 1284.9], [20, 1285.9], [35, 1286.6], [50, 1287.6], [65, 1288.6], [80, 1289.4], [95, 1290.3], [110, 1291.1], [125, 1292], [140, 1292.8], [155, 1293.7], [170, 1294.5], [185, 1295.3], [200, 1296.1], [215, 1297], [230, 1297.8], [245, 1298.7], [260, 1299.6], [275, 1300.3], [290, 1300.8], [305, 1300.7], [320, 1299.8], [335, 1298.75], [350, 1298.3], [365, 1298.2], [380, 1298.1]];
const zAv = s => { if (s <= ZA[0][0]) return ZA[0][1]; for (let k = 1; k < ZA.length; k++) if (s <= ZA[k][0]) return lerp(ZA[k - 1][1], ZA[k][1], (s - ZA[k - 1][0]) / (ZA[k][0] - ZA[k - 1][0])); return ZA[ZA.length - 1][1]; };
/* glorieta: centro, radio de la isla y de la calzada, y el plano en que está tendida (sube hacia el nororiente) */
const GC = [-3537.5, 2632], RI = 30.5, RE = 39.7, zGlo = (x, y) => 1282 + .036 * (x - GC[0]) + .025 * (y - GC[1]);

/* línea con abscisa: punto a s metros y o metros a la derecha */
function eje(P0, paso) {
  const P = [P0[0].slice(0, 2)]; for (let k = 1; k < P0.length; k++) { const a = P0[k - 1], b = P0[k], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / (paso || 3))); for (let q = 1; q <= n; q++) P.push([lerp(a[0], b[0], q / n), lerp(a[1], b[1], q / n)]); }
  for (let it = 0; it < 6; it++) { const Q = P.map(p => p.slice()); for (let k = 1; k < P.length - 1; k++) for (const c of [0, 1]) P[k][c] = (Q[k - 1][c] + Q[k][c] * 2 + Q[k + 1][c]) / 4; }
  const S = [0]; for (let k = 1; k < P.length; k++) S.push(S[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
  const N = P.map((p, k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
  const L = S[S.length - 1], en = s => { let k = 0; s = clamp(s, 0, L); while (k < S.length - 2 && S[k + 1] < s) k++; return [k, (s - S[k]) / (S[k + 1] - S[k] || 1)]; };
  return { P, S, L, at: (s, o) => { const [k, t] = en(s), nx = lerp(N[k][0], N[k + 1][0], t), ny = lerp(N[k][1], N[k + 1][1], t), l = Math.hypot(nx, ny) || 1; return [lerp(P[k][0], P[k + 1][0], t) + nx / l * o, lerp(P[k][1], P[k + 1][1], t) + ny / l * o]; },
    dir: s => { const [k] = en(s); return [-N[k][1], N[k][0]]; } };
}
const AV = { at: soAv, L: 385 };
const RAM = eje([[-3498, 2684.5], [-3484, 2682], [-3470, 2680], [-3450, 2675], [-3430, 2668.5], [-3410, 2660.5], [-3397, 2653], [-3386, 2642.5], [-3378.5, 2630], [-3374, 2615], [-3373.3, 2600], [-3373.8, 2550], [-3374.6, 2494]]);
const S85 = RAM.L - 50;                                              /* desde aquí la calzada es ya la calle 85 */
const BUC = eje([[-3326.2, 3013], [-3319.8, 3025], [-3315.5, 3031.8], [-3309.2, 3039.1], [-3302.5, 3043], [-3293.8, 3044], [-3284, 3041.5], [-3275.5, 3033.5], [-3269, 3023], [-3262.5, 3010]]);     /* el bucle que sube a la 30 de Agosto: eje entre los dos sentidos */
const SALE = eje([[-3266.2, 3008.2], [-3263, 3000], [-3262.2, 2992], [-3265.6, 2985], [-3274, 2981.4], [-3284, 2982]]), ALIM = eje([[-3258.8, 3011.8], [-3253, 3000], [-3245, 2981], [-3236, 2954]]);
const ROC = eje([[-3402, 3040], [-3391, 3024], [-3383, 3009], [-3376, 2990], [-3373, 2974], [-3373, 2960], [-3376, 2945], [-3383, 2928]]), ROR = eje([[-3363, 2934], [-3354, 2943], [-3341, 2952.5], [-3325, 2958], [-3312.5, 2960.8], [-3300, 2961.2], [-3287, 2959.5], [-3275, 2956.3], [-3262, 2951.5], [-3241, 2941]]);
const EXPO = eje([[-3364.5, 2929], [-3346, 2917], [-3330, 2908], [-3300, 2891.5]]), PARQ = eje([[-3420, 2866], [-3436, 2873], [-3452, 2878.5], [-3473, 2883], [-3498, 2885.6], [-3522, 2887]]);
const SOS = eje([[-3568, 2618], [-3570.5, 2604], [-3571.5, 2595], [-3575.5, 2587], [-3583, 2580], [-3594, 2574], [-3608, 2569], [-3631, 2561.2]]), SOE = eje([[-3631, 2548], [-3608, 2551.5], [-3592, 2557.5], [-3575, 2567], [-3563, 2577.5], [-3550, 2588], [-3536, 2595]]);
const C14 = eje([[-3376, 2632], [-3368, 2636.8], [-3357, 2643], [-3338, 2656], [-3326.5, 2664]]);
/* [eje, media calzada, lo que sigue plano a cada lado] */
const VIAS = [[RAM, 5.4, 4.2], [BUC, 8.2], [SALE, 4.3], [ALIM, 4.4], [ROC, 4.4], [ROR, 4.6], [EXPO, 5.2], [PARQ, 4], [SOS, 4.1], [SOE, 4.3], [C14, 5.4, 4.5]];
/* vías del mapa que se rehacen enteras aquí */
const OMITE = new Set([79627860, 79627872, 79627895, 79628147, 150643932, 150643944, 150842583, 152427784, 459702550, 460108926, 460108928, 460108979, 460108982, 460108983, 460108984, 511174674, 512167312, 687861994, 687863238, 687863239, 689760939, 511174680, 742725986, 1011617044, 511174672, 689760937, 402793399, 981370289, 1081188587]);

/* ───────── el suelo ───────── */
let H = null, PW = null, ACT = null;
function sueloAve(x, y) {
  const fx = (x - X0) / PS, fy = (y - Y0) / PS, i = clamp(fx | 0, 0, NX - 2), j = clamp(fy | 0, 0, NY - 2), u = fx - i, v = fy - j, k = j * NX + i, a = H[k], d = H[k + NX + 1];
  return u >= v ? a + (H[k + 1] - a) * u + (d - H[k + 1]) * v : a + (d - H[k + NX]) * u + (H[k + NX] - a) * v;
}
const activo = (x, y) => { if (!ACT || x <= X0 || y <= Y0 || x >= X1 || y >= Y1) return false; return ACT[(((y - Y0) / 10) | 0) * CX + (((x - X0) / 10) | 0)] === 1; };
const zs = (x, y) => activo(x, y) ? sueloAve(x, y) : x > MD.x0 && y > MD.y0 ? sueloMat(x, y) : sueloEst(x, y);
/* distancia con signo al borde de lo construido: < 0 dentro. m: hasta dónde llega el costado de la avenida */
function dVia(x, y, costado) {
  let d = Math.hypot(x - GC[0], y - GC[1]) - RE; const [s, o] = aSO(x, y);
  if (s > -45 && s < 372) { const c = costado && s < 262 && s > 0 ? 9.6 : costado ? 1.5 : 0; d = Math.min(d, Math.max(o - eO(s) - c, eW(s) - c - o)); }
  if (d > 0) for (const [E, hw] of VIAS) { if (d <= 0) break; const p = E.P, q = p[p.length >> 1]; if (Math.hypot(x - q[0], y - q[1]) > E.L * .62 + 40) continue; d = Math.min(d, dlinea(x, y, p, false) - hw); }
  return d;
}

export function prepAvEstadio() {
  if (!EST.listo || !MAT.H) return;
  const bin = atob(D.H), Z = new Float32Array(NX * NY); for (let k = 0; k < Z.length; k++) Z[k] = 1200 + (bin.charCodeAt(k * 2) | (bin.charCodeAt(k * 2 + 1) << 8)) / 100;
  const cru = (x, y) => { const fx = clamp((x - X0) / PS, 0, NX - 1.001), fy = clamp((y - Y0) / PS, 0, NY - 1.001), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * NX + i; return lerp(lerp(Z[k], Z[k + 1], u), lerp(Z[k + NX], Z[k + NX + 1], u), v); };
  /* cota de cada eje: la del IGAC, suavizada a lo largo; donde llega a la avenida o a la glorieta, la de ellas */
  for (const [E, hw] of VIAS) { let q = E.P.map((p, k) => { const s = E.S[k]; let z = 0, n = 0; for (const o of [-hw * .6, 0, hw * .6]) { const a = E.at(s, o); z += cru(a[0], a[1]); n++; } return z / n; });
    for (let it = 0; it < 14; it++) q = q.map((z, k) => (q[Math.max(0, k - 1)] + z * 2 + q[Math.min(q.length - 1, k + 1)]) / 4); E.z = q; }
  H = new Float32Array(NX * NY); PW = new Float32Array(NX * NY); const act = new Uint8Array(CX * CY);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, x = X0 + i * PS, y = Y0 + j * PS, zm = sueloMat(x, y), [s, o] = aSO(x, y); let sw = 0, sz = 0, gm = 0, dm = 1e9;
    const suma = (d, z) => { dm = Math.min(dm, d); const g = 1 - smooth(.8, 5.5, d); if (g > 0) { sw += g * g; sz += g * g * z; gm = Math.max(gm, g); } };
    suma(Math.hypot(x - GC[0], y - GC[1]) - RE, zGlo(x, y));
    { const L = .3 + 9.2 * smooth(-22, 2, s) * (1 - smooth(255, 296, s)); suma(Math.max(o - eO(s) - L, eW(s) - L - o, s - 378, -45 - s), zAv(s)); }
    for (const [E, hw, pl] of VIAS) { let bd = 1e9, bz = 0; const P = E.P; for (let q = 0; q < P.length - 1; q++) { const a = P[q], b = P[q + 1], dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1), d = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); if (d < bd) { bd = d; bz = lerp(E.z[q], E.z[q + 1], t); } } if (bd < hw + (pl || .6) + 36) suma(bd - hw - (pl || .6), bz); }
    H[k] = zm; const w = (1 - smooth(20, 34, dm)) * smooth(0, 17, Math.min(x - X0, X1 - x, y - Y0, Y1 - y)) * smooth(125, 137, Math.hypot(x - CE[0], y - CE[1])); if (w <= 0) continue;
    H[k] = lerp(zm, gm > 0 ? lerp(Z[k], sz / sw, gm) : Z[k], w); PW[k] = w;
  }
  for (let j = 0; j < CY; j++) for (let i = 0; i < CX; i++) { let a = 0; for (let q = 0; q <= 4 && !a; q++) for (let p = 0; p <= 4; p++) if (PW[(j * 4 + q) * NX + i * 4 + p] > 0) { a = 1; break; } act[j * CX + i] = a; }
  ACT = act;
  const fino = MAT.fino; MAT.fino = (x, y) => activo(x, y) ? sueloAve(x, y) : fino ? fino(x, y) : undefined;
  const antes = (W.pads = W.pads || []).slice(), ant = (x, y, z, f) => { for (const p of antes) if (x > p.x0 && x < p.x1 && y > p.y0 && y < p.y1) z = p[f](x, y, z); return z; };
  W.pads.push({ x0: X0, y0: Y0, x1: X1, y1: Y1, top: (x, y, z) => activo(x, y) ? sueloAve(x, y) : ant(x, y, z, 'top'), cut: (x, y, z) => activo(x, y) ? sueloAve(x, y) : ant(x, y, z, 'cut') });

  /* lo del mapa que aquí se rehace: calles, casas, monte y árboles */
  const caja0 = (x, y) => x > X0 - 5 && x < X1 + 5 && y > Y0 - 5 && y < Y1 + 5, PLAN = Object.values(D.casas).map(c => c.P), enPlan = (x, y, m) => PLAN.some(P => dentro(x, y, P) || (m && dlinea(x, y, P, true) < m));
  /* las calles vecinas siguen dibujándose hasta 4 m dentro de la calzada, para que el empalme no deje rendija */
  const corta = (x, y) => { if (!caja0(x, y)) return false; const d = dVia(x, y, true); return d < -3.6 || (d < 7 && x > -3629 && x < -3545 && y > 2540 && y < 2607); };   /* entre las dos salidas del suroccidente no queda nada del mapa: allí iba corrido */
  MAT.omiteVias = new Set([...(MAT.omiteVias || []), ...OMITE]);
  ESTD.vias = ESTD.vias.filter(v => !OMITE.has(v[4])); EST.corta = corta; EST.sinMonte = (x, y) => caja0(x, y) && (dVia(x, y, true) < (x > -3440 && y > 2890 ? 45 : 15) || enPlan(x, y, 3)); EST.sinObelisco = true;
  const cen = c => { let x = c[1] / 10, y = c[2] / 10, sx = x, sy = y, n = 1; for (let k = 3; k < c.length; k += 2) { x += c[k] / 10; y += c[k + 1] / 10; sx += x; sy += y; n++; } return [sx / n, sy / n]; }, med2 = P => { let x = 0, y = 0; for (const p of P) { x += p[0]; y += p[1]; } return [x / P.length, y / P.length]; };
  const sobra = (x, y) => caja0(x, y) && (enPlan(x, y, 0) || dVia(x, y, true) < 1 || dentro(x, y, SUPER));
  ESTD.casas = ESTD.casas.filter(c => !sobra(...cen(c))); ESTD.manz = ESTD.manz.filter(m => !sobra(...med2(m.P)));
  { const m = ESTD.manz.find(q => q.P.some(p => p[0] === -3363.3 && p[1] === 2552.4)); if (m) { const i = m.P.findIndex(p => p[0] === -3318.9), j = m.P.findIndex(p => p[0] === -3287.8); if (i > 0 && j > i) m.P = m.P.slice(0, i + 1).concat(m.P.slice(j)); } }   /* de la manzana del supermercado aquí solo se rehace la mitad que da a la calle 85 */
  delete ESTD.constr['32952']; delete ESTD.muros['18010'];   /* el quiosco amarillo */
  const pre = MAT.ajeno; MAT.ajeno = (x, y, m) => (pre && pre(x, y, m)) || (m === undefined ? sobra(x, y) || EST.sinMonte(x, y) : corta(x, y));
  /* los árboles ya sembrados que caen en la calzada, los andenes o una construcción */
  for (let k = ARB.lista.length - 1; k >= 0; k--) { const a = ARB.lista[k]; if (caja0(a.x, a.y) && (dVia(a.x, a.y, true) < 1.2 || enPlan(a.x, a.y, 2) || Math.hypot(a.x - GC[0], a.y - GC[1]) < RE + 3)) ARB.lista.splice(k, 1); }
  siembra();
  AVE.listo = true;
}

/* supermercado y bodegas del oriente de la calle 85 (IGAC 33075, simplificado) */
const SUPER = [[-3363.3, 2552.4], [-3359.1, 2549.6], [-3280.7, 2579.9], [-3271.4, 2589.5], [-3287.8, 2605.3], [-3318.9, 2654.3], [-3361.3, 2628.6]];

/* ───────── árboles ───────── */
function siembra() {
  const R = rnd(3185), n0 = ARB.lista.length, P = (p, h, e) => arbol(p[0], p[1], h, e), A = (s, o, h, e) => P(soAv(s, o), h, e);
  /* separador: tulipanes africanos cada 8 a 10 m y cayenas entre ellos */
  for (let s = -8; s < 362; s += 8.2 + R() * 2) { if ((s > 159 && s < 190) || (s > 338 && s < 360) || (s > 140 && s < 150)) continue; if (s < 300 || R() < .6) A(s, med(s) + (R() - .5) * .5, 4.2 + R() * 1.6, 'tulipan'); if (R() < .75) A(s + 3.4 + R(), med(s) + (R() - .5) * .8, 1.1 + R() * .7, R() < .5 ? 'flor' : 'arbusto'); }
  /* franjas de los costados */
  for (let s = 66; s < 250; s += 11 + R() * 4) A(s, eO(s) + 2.3, 7 + R() * 5, ['saman', 'mango', 'casco', 'guayacan', 'acacia'][(R() * 5) | 0]);
  for (let s = 14; s < 250; s += 10 + R() * 4) if (s < 168 || s > 196) A(s, eW(s) - 1.2, 6 + R() * 4, ['tulipan', 'casco', 'mango', 'acacia'][(R() * 4) | 0]);
  /* antejardín de los galpones, detrás del murete: mangos, palmas y matas */
  for (let s = 40; s < 250; s += 9) { const o = eO(s) + 14 + R() * 5; if (s > 105 && R() < .4) continue; A(s + R() * 4, o, 6 + R() * 4, R() < .4 ? 'plumosa' : R() < .5 ? 'mango' : 'ficus'); }
  /* el bosque del parque de La Villa, al occidente, y los árboles de la pista de patinaje */
  for (let s = 26; s < 84; s += 8) for (let o = -28; o > -62; o -= 8.5) A(s + R() * 4, o + R() * 4, 9 + R() * 6, ['saman', 'mango', 'urapan', 'acacia'][(R() * 4) | 0]);
  for (let s = 88; s < 172; s += 10) A(s + R() * 3, eW(s) - 13 - R() * 3, 6 + R() * 4, R() < .5 ? 'casco' : 'saman');
  /* taludes del paso deprimido: samanes y mangos grandes arriba */
  for (const [s, o, h, e] of [[298, 23, 13, 'saman'], [312, 26, 12, 'mango'], [327, 25, 11, 'mango'], [318, 37, 12, 'saman'], [334, 38, 10, 'mango'], [306, 40, 9, 'mango'], [306, -21, 8, 'casco'], [319, -23, 9, 'acacia'], [329, -26, 9, 'casco'], [362, 30, 10, 'mango'], [368, 38, 11, 'saman'], [377, 44, 10, 'mango'], [358, 42, 10, 'mango'], [384, -13, 9, 'acacia'], [372, -20, 8, 'casco']]) A(s, o, h, e);
  /* glorieta: palmas reales alrededor y jardín al pie del obelisco */
  for (const a of [16, 40, 128, 146, 164, 182, 200, 300, 318, 336]) P([GC[0] + Math.cos(a * PI / 180) * (RE + 3.4), GC[1] + Math.sin(a * PI / 180) * (RE + 3.4)], 8 + R() * 4, 'real');
  for (const a of [60, 150, 250, 330]) P([GC[0] + Math.cos(a * PI / 180) * 23, GC[1] + Math.sin(a * PI / 180) * 23], 5 + R() * 2, 'real');
  for (let k = 0; k < 46; k++) { const a = k / 46 * 2 * PI, r = 6 + R() * 9; P([GC[0] + Math.cos(a) * r, GC[1] + Math.sin(a) * r], .7 + R() * .6, R() < .6 ? 'flor' : R() < .5 ? 'arbusto' : 'mata'); }
  for (const p of [[-3558, 2592], [-3564, 2584], [-3572, 2575], [-3583, 2569], [-3553, 2589.5]]) P(p, 6 + R() * 4, 'plumosa');
  /* ramal: ficus de raíces a la vista entre la calzada y la plaza, palmas junto a las astas; mangos del antejardín del norte */
  for (let s = 40; s < 98; s += 9.5) P(RAM.at(s + R() * 2, 11 + R()), 8 + R() * 3, 'ficus');
  for (let s = 34; s < 92; s += 11) P(RAM.at(s, 17.5), 7.5 + R() * 2.5, 'real');
  for (let s = 40; s < 118; s += 10) P(RAM.at(s + R() * 3, -13 - R() * 4), 7 + R() * 5, R() < .6 ? 'mango' : 'saman');
  for (let s = 140; s < S85 - 8; s += 10) P(RAM.at(s + R() * 2, 10.5 + R() * 2), 7 + R() * 3, R() < .5 ? 'mango' : 'saman');
  P([-3365.6, 2612], 10, 'araucaria'); P([-3366, 2604], 4, 'plumosa'); P([-3366, 2619], 4.4, 'plumosa'); P([-3367.6, 2556], 7, 'mango'); P([-3367, 2547.6], 5.5, 'mango');
  AVE.arboles = ARB.lista.length - n0;
}

function mallaSuelo(root) {
  /* los cuadros que se rehacen salen de la malla que los tuviera: la del anexo o la del estadio */
  const cx = (X0 + X1) / 2, cy = (Y0 + Y1) / 2, rr = Math.hypot(X1 - X0, Y1 - Y0) / 2;
  G.scene.traverse(o => { if (!o.isMesh || o.material !== TERR.mat || !o.geometry.index) return; const bs = o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere); if (Math.hypot(bs.center.x - cx, -bs.center.z - cy) > bs.radius + rr) return;
    const p = o.geometry.attributes.position, ix = o.geometry.index.array, out = []; let quita = 0;
    for (let k = 0; k < ix.length; k += 3) { const a = ix[k], b = ix[k + 1], c = ix[k + 2], x = (p.getX(a) + p.getX(b) + p.getX(c)) / 3, y = -(p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3, lado = Math.abs(p.getX(a) - p.getX(b)) + Math.abs(p.getX(a) - p.getX(c)); if (lado < 24 && activo(x, y)) quita++; else out.push(a, b, c); }
    if (quita) o.geometry.setIndex(out); });
  const id = new Int32Array(NX * NY).fill(-1), pos = [], nor = [], col = [], idx = [], h = (i, j) => H[clamp(j, 0, NY - 1) * NX + clamp(i, 0, NX - 1)];
  const muda = (i, j) => { const k = j * NX + i; if (id[k] >= 0) return id[k]; const x = X0 + i * PS, y = Y0 + j * PS, dx = (h(i + 1, j) - h(i - 1, j)) / (2 * PS), dy = (h(i, j + 1) - h(i, j - 1)) / (2 * PS), sl = Math.hypot(dx, dy), l = Math.hypot(sl, 1), w = PW[k];
    pos.push(x, H[k], -y); nor.push(-dx / l, 1 / l, dy / l);
    const nz = (vnoise(x / 8, y / 8) - .5) * 26 + (vnoise(x / 33 + 9, y / 33) - .5) * 30; let c = [lin((92 + nz * .9) / 255), lin((124 + nz) / 255), lin((58 + nz * .5) / 255)];
    if (MAT.col && w < 1 && x > MD.x0 && y > MD.y0) { const a = clamp((x - MD.x0) / 10, 0, MD.nx - 1.001), b = clamp((y - MD.y0) / 10, 0, MD.ny - 1.001), i0 = a | 0, j0 = b | 0, fu = a - i0, fv = b - j0, bi = m => lerp(lerp(MAT.col[(j0 * MD.nx + i0) * 3 + m], MAT.col[(j0 * MD.nx + i0 + 1) * 3 + m], fu), lerp(MAT.col[((j0 + 1) * MD.nx + i0) * 3 + m], MAT.col[((j0 + 1) * MD.nx + i0 + 1) * 3 + m], fu), fv), t = smooth(0, .8, w); c = c.map((v, m) => lerp(bi(m), v, t)); }
    col.push(c[0], c[1], c[2]); return (id[k] = pos.length / 3 - 1); };
  for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) if (ACT[(j >> 2) * CX + (i >> 2)]) { const a = muda(i, j), b = muda(i + 1, j), c = muda(i + 1, j + 1), d = muda(i, j + 1); idx.push(a, b, c, a, c, d); }
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); ge.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); ge.setIndex(idx); ge.computeBoundingSphere();
  const m = new THREE.Mesh(ge, TERR.mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'suelo-av-estadio'; m.userData.lejos = 0; m.userData.keep = 1; root.add(m); AVE.tri += idx.length / 3;
}

/* ───────── piezas tendidas sobre el suelo ─────────
   Cada triángulo [x, y, u, v] se recorta contra los de la malla de 2,5 m: la pieza queda exactamente a dz del suelo, sin hundirse ni flotar */
const corteT = (P, ax, ay, bx, by) => { const out = [], n = P.length; for (let k = 0; k < n; k++) { const p = P[k], q = P[(k + 1) % n], dp = (bx - ax) * (p[1] - ay) - (by - ay) * (p[0] - ax), dq = (bx - ax) * (q[1] - ay) - (by - ay) * (q[0] - ax);
  if (dp >= 0) out.push(p); if ((dp > 0 && dq < 0) || (dp < 0 && dq > 0)) { const t = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return out; };
function tri(B, a, b, c, dz, col) {
  let ar = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(ar) < 1e-4) return; if (ar < 0) { const t = b; b = c; c = t; ar = -ar; }
  const i0 = Math.floor((Math.min(a[0], b[0], c[0]) - X0) / PS), i1 = Math.floor((Math.max(a[0], b[0], c[0]) - X0) / PS), j0 = Math.floor((Math.min(a[1], b[1], c[1]) - Y0) / PS), j1 = Math.floor((Math.max(a[1], b[1], c[1]) - Y0) / PS);
  const V = p => { const w1 = ((p[0] - a[0]) * (c[1] - a[1]) - (p[1] - a[1]) * (c[0] - a[0])) / ar, w2 = ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / ar; return B.v([p[0], p[1], zs(p[0], p[1]) + dz], a[2] + (b[2] - a[2]) * w1 + (c[2] - a[2]) * w2, a[3] + (b[3] - a[3]) * w1 + (c[3] - a[3]) * w2, col); };
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = X0 + i * PS, y = Y0 + j * PS;
    for (const T of [[[x, y], [x + PS, y], [x + PS, y + PS]], [[x, y], [x + PS, y + PS], [x, y + PS]]]) { let P = corteT(T, a[0], a[1], b[0], b[1]); if (P.length > 2) P = corteT(P, b[0], b[1], c[0], c[1]); if (P.length > 2) P = corteT(P, c[0], c[1], a[0], a[1]); if (P.length < 3) continue;
      let s = 0; for (let k = 0; k < P.length; k++) { const p = P[k], q = P[(k + 1) % P.length]; s += p[0] * q[1] - q[0] * p[1]; } if (s < .004) continue; const o = V(P[0]); for (let k = 1; k < P.length; k++) V(P[k]); for (let k = 1; k < P.length - 1; k++) B.i.push(o, o + k, o + k + 1); } }
}
function poli(B, P, huecos, dz, t, col) { const hs = huecos || [], all = P.concat(...hs), V = p => new THREE.Vector2(p[0], p[1]); for (const f of THREE.ShapeUtils.triangulateShape(P.map(V), hs.map(h => h.map(V)))) { const q = f.map(k => [all[k][0], all[k][1], all[k][0] / t, all[k][1] / t]); tri(B, q[0], q[1], q[2], dz, col); } }
/* franja de un eje entre los bordes fa y fb (números o funciones de s). U = [u de fa, u de fb, metros por vuelta a lo largo] */
const val = (f, s) => typeof f === 'function' ? f(s) : f;
function franja(B, E, s0, s1, fa, fb, dz, U, col, paso) { const n = Math.max(1, Math.ceil((s1 - s0) / (paso || 4))); let pa = null, pb = null; for (let k = 0; k <= n; k++) { const s = lerp(s0, s1, k / n), oa = val(fa, s), ob = val(fb, s), qa = E.at(s, oa), qb = E.at(s, ob), m = U[3] ? 1 / U[3] : 0, a = [...qa, m ? oa * m : U[0], s / U[2]], b = [...qb, m ? ob * m : U[1], s / U[2]]; if (pa) { tri(B, pa, pb, b, dz, col); tri(B, pa, b, a, dz, col); } pa = a; pb = b; } }
/* canto vertical visible desde los dos lados, de dz sobre el suelo hasta debajo de él */
function canto(B, P, dz, cerr, col) { const n = P.length; for (let k = 0; k < (cerr ? n : n - 1); k++) { const a = P[k], b = P[(k + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.ceil(L / 1.6)); for (let q = 0; q < m; q++) { const p = [lerp(a[0], b[0], q / m), lerp(a[1], b[1], q / m)], r = [lerp(a[0], b[0], (q + 1) / m), lerp(a[1], b[1], (q + 1) / m)], zp = zs(p[0], p[1]), zr = zs(r[0], r[1]); B.quad([p[0], p[1], zp - .15], [r[0], r[1], zr - .15], [r[0], r[1], zr + dz], [p[0], p[1], zp + dz], [0, 0, L / m, 0, L / m, .15, 0, .15], col); } } }
const lineaE = (E, s0, s1, f, paso) => { const n = Math.max(1, Math.ceil((s1 - s0) / (paso || 3))), P = []; for (let k = 0; k <= n; k++) { const s = lerp(s0, s1, k / n); P.push(E.at(s, val(f, s))); } return P; };
const arco = (r, a0, a1, n) => { const P = []; for (let k = 0; k <= n; k++) { const a = lerp(a0, a1, k / n) * PI / 180; P.push([GC[0] + Math.cos(a) * r, GC[1] + Math.sin(a) * r]); } return P; };

/* ───────── texturas ───────── */
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
function materiales() {
  const R = rnd(5501), M = {}, DS = THREE.DoubleSide, std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .92, metalness: 0 }, o)), piso = (map, f, o) => std(Object.assign({ map, polygonOffset: true, polygonOffsetFactor: -f, polygonOffsetUnits: -2 * f }, o || {}));
  const mota = (c, x, w, h, n, C, a) => { for (let k = 0; k < n; k++) { c.fillStyle = C[(R() * C.length) | 0]; c.fillRect(x + R() * w, R() * h, 1 + R() * (a || 3), 1 + R() * (a || 3)); } };
  const asfalto = (c, x, w, h, base) => { c.fillStyle = base || '#56565a'; c.fillRect(x, 0, w, h); mota(c, x, w, h, w * h / 55, ['rgba(20,20,24,.2)', 'rgba(190,190,186,.13)', 'rgba(90,86,80,.2)']);
    for (let k = 0; k < 5; k++) { const px = x + R() * w * .8, py = R() * h * .9, a = 30 + R() * 90, b = 40 + R() * 160; c.fillStyle = R() < .5 ? 'rgba(30,30,34,.16)' : 'rgba(130,130,130,.1)'; c.fillRect(px, py, a, b); }
    c.strokeStyle = 'rgba(24,24,28,.5)'; c.lineWidth = 1.4; for (let k = 0; k < 7; k++) { let px = x + R() * w, py = R() * h; c.beginPath(); c.moveTo(px, py); for (let q = 0; q < 9; q++) { px += (R() - .5) * 26; py += 8 + R() * 22; c.lineTo(clamp(px, x, x + w), py); } c.stroke(); } };
  const AM = 'rgba(222,178,48,.92)', BL = 'rgba(236,235,228,.9)';
  /* calzada de la avenida: 12 m a lo largo. De la izquierda (separador) a la derecha: línea amarilla, dos carriles y ciclobanda */
  const calz = bici => rep(tex(512, 1024, (c, w, h) => { const W0 = bici ? 8.9 : 6.8, X = m => m / W0 * w; asfalto(c, 0, w, h); c.fillStyle = 'rgba(28,28,32,.13)'; for (const m of [1, 2.7, 4.3, 6]) { const g = c.createLinearGradient(X(m - .5), 0, X(m + .5), 0); g.addColorStop(0, 'rgba(28,28,32,0)'); g.addColorStop(.5, 'rgba(28,28,32,.17)'); g.addColorStop(1, 'rgba(28,28,32,0)'); c.fillStyle = g; c.fillRect(X(m - .5), 0, X(1), h); }
    c.fillStyle = 'rgba(96,82,56,.35)'; c.fillRect(0, 0, X(.16), h); c.fillStyle = AM; c.fillRect(X(.26), 0, X(.13), h); c.fillStyle = BL; c.fillRect(X(3.55), 0, X(.12), h * .27); c.fillRect(X(3.55), h * .5, X(.12), h * .27);
    if (bici) { c.fillRect(X(6.95), 0, X(.12), h * .1); for (let k = 0; k < 8; k++) c.fillRect(X(6.95), k * h / 8, X(.12), h / 16); c.fillStyle = 'rgba(222,178,48,.75)'; for (let k = 0; k < 8; k++) c.fillRect(X(7.12), (k + .55) * h / 8, X(.16), h / 26); c.fillStyle = 'rgba(80,72,60,.3)'; c.fillRect(X(8.6), 0, X(.3), h); } else { c.fillRect(X(6.45), 0, X(.12), h); } }));
  M.cal = piso(calz(true), 2); M.calN = piso(calz(false), 2);
  M.asf = piso(rep(tex(512, 512, (c, w, h) => asfalto(c, 0, w, h))), 1);
  /* ramal y calle 85: dos sentidos, eje amarillo, bordes blancos; 12 m */
  M.ram = piso(rep(tex(512, 1024, (c, w, h) => { asfalto(c, 0, w, h, '#525256'); c.fillStyle = AM; c.fillRect(w / 2 - 4, 0, 7, h); c.fillStyle = BL; c.fillRect(20, 0, 6, h); c.fillRect(w - 26, 0, 6, h); })), 2);
  /* losas de concreto de la glorieta: 9,2 m de ancho por 9 a lo largo, tres carriles insinuados */
  M.losa = piso(rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#aea591'; c.fillRect(0, 0, w, h); for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { c.fillStyle = ['rgba(120,110,92,.14)', 'rgba(226,218,198,.16)', 'rgba(150,140,120,.12)'][(R() * 3) | 0]; c.fillRect(i * w / 3, j * h / 2, w / 3, h / 2); } mota(c, 0, w, h, 9000, ['rgba(70,64,54,.12)', 'rgba(236,230,214,.13)']);
    for (const m of [.12, .24, .45, .57, .78, .9]) { const g = c.createLinearGradient((m - .05) * w, 0, (m + .05) * w, 0); g.addColorStop(0, 'rgba(70,64,56,0)'); g.addColorStop(.5, 'rgba(70,64,56,.13)'); g.addColorStop(1, 'rgba(70,64,56,0)'); c.fillStyle = g; c.fillRect((m - .05) * w, 0, .1 * w, h); }
    c.fillStyle = 'rgba(58,54,48,.55)'; for (const y of [0, h / 2]) c.fillRect(0, y, w, 3); for (const x of [w / 3, w * 2 / 3]) c.fillRect(x - 1, 0, 3, h); c.fillStyle = 'rgba(240,238,230,.75)'; for (const x of [w / 3, w * 2 / 3]) c.fillRect(x + 4, h * .1, 6, h * .24); })), 2);
  M.con = piso(rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#a9a496'; c.fillRect(0, 0, w, h); mota(c, 0, w, h, 5000, ['rgba(60,58,52,.12)', 'rgba(232,228,216,.12)']); c.fillStyle = 'rgba(54,52,46,.45)'; c.fillRect(0, 0, w, 2); c.fillRect(0, 0, 2, h); })), 1.5);
  /* andén: losas de 1,5 m, curtidas; 3 m por vuelta */
  M.and = piso(rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#a19b8d'; c.fillRect(0, 0, w, h); for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { c.fillStyle = `rgba(${R() < .5 ? '70,66,58' : '220,214,200'},${.04 + R() * .09})`; c.fillRect(i * 256, j * 256, 256, 256); } mota(c, 0, w, h, 12000, ['rgba(66,62,54,.14)', 'rgba(224,218,204,.13)', 'rgba(84,92,64,.1)']); for (let k = 0; k < 12; k++) { const x = R() * w, y = R() * h, r = 14 + R() * 50, g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, 'rgba(56,54,46,.18)'); g.addColorStop(1, 'rgba(56,54,46,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); } c.fillStyle = 'rgba(48,50,38,.55)'; for (const q of [0, 256]) { c.fillRect(0, q, w, 3); c.fillRect(q, 0, 3, h); } })), 1);
  M.pas = piso(rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#5c7c36'; c.fillRect(0, 0, w, h); mota(c, 0, w, h, 26000, ['rgba(34,58,20,.3)', 'rgba(150,170,84,.24)', 'rgba(120,104,60,.14)', 'rgba(80,120,44,.3)'], 4); for (let k = 0; k < 9; k++) { const x = R() * w, y = R() * h, r = 20 + R() * 60, g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, 'rgba(134,116,74,.22)'); g.addColorStop(1, 'rgba(134,116,74,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); } })), 1);
  M.sar = std({ color: 0xa8a497, side: DS, map: rep(tex(128, 32, (c, w, h) => { c.fillStyle = '#f2f0ea'; c.fillRect(0, 0, w, h); mota(c, 0, w, h, 500, ['rgba(60,58,50,.2)', 'rgba(255,255,255,.2)']); c.fillStyle = 'rgba(40,38,32,.5)'; c.fillRect(0, 0, 2, h); })) });
  const pint = col => std({ color: col, roughness: .85, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); M.bla = pint(0xe6e4da); M.ama = pint(0xd9a92c); M.azu = std({ color: 0x2b5fb4, roughness: .85, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  M.lad = std({ side: DS, map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#b8683f'; c.fillRect(0, 0, w, h); for (let j = 0; j < 40; j++) for (let i = -1; i < 14; i++) { c.fillStyle = ['#b96a42', '#ad5e38', '#c2744a', '#b4643c', '#a65833'][(R() * 5) | 0]; c.fillRect(i * 39.4 + (j & 1 ? 19.7 : 0) + 1, j * 12.8 + 1, 37.4, 10.8); } mota(c, 0, w, h, 2600, ['rgba(60,30,18,.12)', 'rgba(250,200,160,.1)']); })) });
  M.roj = std({ map: rep(tex(128, 256, (c, w, h) => { c.fillStyle = '#7e2420'; c.fillRect(0, 0, w, h); for (let j = 0; j < 20; j++) for (let i = -1; i < 4; i++) { c.fillStyle = ['#9c302a', '#8f2b26', '#a83a32'][(R() * 3) | 0]; c.fillRect(i * 42.7 + (j & 1 ? 21 : 0) + 1, j * 12.8 + 1, 40, 10.6); } })) });
  M.pie = std({ side: DS, map: rep(tex(512, 256, (c, w, h) => { c.fillStyle = '#26262a'; c.fillRect(0, 0, w, h); for (let k = 0; k < 420; k++) { const g = 44 + R() * 52 | 0; c.fillStyle = `rgb(${g + 6},${g + 3},${g})`; c.beginPath(); c.ellipse(R() * w, R() * h, 9 + R() * 14, 6 + R() * 9, R() * 3, 0, 7); c.fill(); } c.fillStyle = 'rgba(84,96,60,.25)'; c.fillRect(0, 0, w, 30); })) });
  M.mal = std({ side: DS, alphaTest: .38, map: rep(tex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(150,154,150,1)'; c.lineWidth = 1.7; for (let k = -8; k < 17; k++) { c.beginPath(); c.moveTo(k * 16, 0); c.lineTo(k * 16 + h, h); c.moveTo(k * 16, h); c.lineTo(k * 16 + h, 0); c.stroke(); } })) });
  M.blo = std({ side: DS, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#6f6d66'; c.fillRect(0, 0, w, h); for (let j = 0; j < 12; j++) for (let i = -1; i < 7; i++) { const g = 118 + R() * 26 | 0; c.fillStyle = `rgb(${g},${g - 3},${g - 12})`; c.fillRect(i * 42.7 + (j & 1 ? 21 : 0) + 1, j * 21.3 + 1, 40.5, 19.4); } })) });
  M.hor = std({ side: DS, color: 0xb9b4a6, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); mota(c, 0, w, h, 4000, ['rgba(60,58,50,.12)', 'rgba(255,255,255,.2)']); for (let k = 0; k < 16; k++) { c.fillStyle = `rgba(50,50,42,${.04 + R() * .08})`; c.fillRect(R() * w, 0, 4 + R() * 16, h * (.3 + R() * .7)); } c.fillStyle = 'rgba(40,40,36,.18)'; for (let y = 0; y < h; y += 64) c.fillRect(0, y, w, 2); })) });
  M.bar = std({ color: 0xd8a72e, roughness: .6 }); M.bol = std({ roughness: .6, map: tex(16, 64, (c, w, h) => { c.fillStyle = '#e0a21c'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2f0e6'; for (const y of [8, 24, 40]) c.fillRect(0, y, w, 6); }) });
  M.neg = std({ map: tex(16, 64, (c, w, h) => { for (let k = 0; k < 4; k++) { c.fillStyle = k & 1 ? '#17181a' : '#e3b71e'; c.fillRect(0, k * h / 4, w, h / 4); } }) });
  M.liso = std({ vertexColors: true, side: DS, roughness: .8 }); M.met = std({ color: 0xb9bcbb, side: DS, roughness: .55, metalness: .35, map: rep(tex(128, 64, (c, w, h) => { for (let x = 0; x < w; x += 16) { const g = c.createLinearGradient(x, 0, x + 16, 0); g.addColorStop(0, '#a8a8a8'); g.addColorStop(.5, '#fff'); g.addColorStop(1, '#a8a8a8'); c.fillStyle = g; c.fillRect(x, 0, 16, h); } })) });
  /* fuste del obelisco: concreto pintado de gris azulado; la primera cara lleva la columna de ventanas */
  M.obe = std({ roughness: .75, map: tex(1024, 1024, (c, w, h) => { const n = 8; for (let k = 0; k < n; k++) { const a = w / n, g = c.createLinearGradient(k * a, 0, (k + 1) * a, 0); g.addColorStop(0, '#8d9dab'); g.addColorStop(.12, '#b6c4ce'); g.addColorStop(.5, '#a6b6c2'); g.addColorStop(.88, '#b2c0cb'); g.addColorStop(1, '#8494a3'); c.fillStyle = g; c.fillRect(k * a, 0, a, h); } mota(c, 0, w, h, 5000, ['rgba(60,70,80,.07)', 'rgba(240,246,250,.08)']); for (let k = 0; k < 50; k++) { c.fillStyle = 'rgba(70,80,86,.06)'; c.fillRect(R() * w, 0, 3 + R() * 9, h * (.2 + R() * .8)); }
    for (let k = 0; k < 8; k++) { const y = h * (.08 + k * .112); c.fillStyle = '#d7dde0'; c.fillRect(w / 16 - 20, y - 4, 40, 40); c.fillStyle = '#20262c'; c.fillRect(w / 16 - 15, y, 30, 32); } }) });
  M.ama2 = std({ color: 0xe0b21e, roughness: .6, side: DS });
  return M;
}

/* calcas: avisos, señales y fachadas pintadas */
function calcas() {
  const K = {}, F = '"Barlow Condensed","Arial Narrow",sans-serif', mk = (k, w, h, f, luz) => { const t = tex(w, h, f), m = new THREE.MeshStandardMaterial({ map: t, roughness: .7, metalness: 0, side: THREE.DoubleSide }); if (luz) { m.emissive = new THREE.Color(0xffffff); m.emissiveMap = t; m.emissiveIntensity = 0; m.userData.night = luz; TRK.nightMats = (TRK.nightMats || []).concat(m); } K[k] = m; };
  const txt = (c, t, x, y, a, col, al, max) => { c.fillStyle = col; c.font = '700 ' + a + 'px ' + F; c.textAlign = al || 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y, max); };
  mk('dest', 512, 256, (c, w, h) => { c.fillStyle = '#0f6b46'; c.fillRect(0, 0, w, h); c.strokeStyle = '#eef3ee'; c.lineWidth = 6; c.strokeRect(9, 9, w - 18, h - 18); txt(c, '↑  Estadio', 40, 76, 62, '#fff', 'left', 440); txt(c, '←  Expofuturo', 40, 136, 50, '#fff', 'left', 440); txt(c, '→  Av. 30 de Agosto', 40, 192, 50, '#fff', 'left', 440); });
  mk('expo', 512, 160, (c, w, h) => { c.fillStyle = '#0f6b46'; c.fillRect(0, 0, w, h); c.strokeStyle = '#eef3ee'; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16); txt(c, '↖  Expofuturo', w / 2, h / 2, 74, '#fff'); });
  const señal = (k, f) => mk(k, 128, 128, f); señal('s30', (c, w) => { c.fillStyle = '#d6332c'; c.fillRect(0, 0, w, w); c.fillStyle = '#f5f4ee'; c.beginPath(); c.arc(64, 64, 48, 0, 7); c.fill(); txt(c, '30', 64, 68, 66, '#17181a'); });
  señal('ceda', (c, w) => { c.fillStyle = '#d6332c'; c.fillRect(0, 0, w, w); c.fillStyle = '#f5f4ee'; c.beginPath(); c.moveTo(22, 26); c.lineTo(106, 26); c.lineTo(64, 100); c.fill(); });
  mk('valla', 768, 320, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#f6c619'); g.addColorStop(1, '#d6332c'); c.fillStyle = g; c.fillRect(0, 0, w, h); txt(c, 'PEREIRA', w / 2, 112, 150, '#fff'); txt(c, 'querendona, trasnochadora y morena', w / 2, 226, 54, '#2a1210', 'center', 700); }, .35);
  mk('mural', 1024, 256, (c, w, h) => { const R = rnd(71); c.fillStyle = '#3a3d2e'; c.fillRect(0, 0, w, h); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#c69a3a'); g.addColorStop(1, '#5a4a24'); c.fillStyle = g; c.fillRect(0, 0, w, h * .55); for (let k = 0; k < 900; k++) { c.fillStyle = ['#b03a2a', '#e4c04a', '#d8d2c0', '#4a3a2a'][(R() * 4) | 0]; c.fillRect(R() * w, R() * h * .5, 5, 6); } c.fillStyle = '#4c7a36'; c.fillRect(0, h * .72, w, h);
    for (let k = 0; k < 11; k++) { const x = 90 + k * 84, y = k & 1 ? 92 : 80; c.fillStyle = ['#8a5a3c', '#5a3826', '#a8744e'][k % 3]; c.beginPath(); c.arc(x, y, 15, 0, 7); c.fill(); c.fillStyle = '#f1efe8'; c.fillRect(x - 25, y + 15, 50, 62); c.fillStyle = '#e4e2da'; c.fillRect(x - 21, y + 77, 42, 26); c.fillStyle = '#8a5a3c'; c.fillRect(x - 17, y + 103, 12, 30); c.fillRect(x + 5, y + 103, 12, 30); } });
  /* supermercado: cubierta roja, banda verde y azul, vitrinas; 34 × 9 m */
  mk('super', 1360, 360, (c, w, h) => { const Y = m => h - m * 40; c.fillStyle = '#c43a26'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 10) { c.fillStyle = 'rgba(80,14,8,.2)'; c.fillRect(x, 0, 3, h); } c.fillStyle = '#2f9a4a'; c.fillRect(0, Y(4.9), w, 22); c.fillStyle = '#1f4fa8'; c.fillRect(0, Y(4.4), w, 60); c.fillStyle = '#3a2a26'; c.fillRect(0, Y(2.95), w, 118);
    for (let k = 0; k < 9; k++) { const x = 20 + k * 150; c.fillStyle = k % 3 === 1 ? '#c9c2b0' : '#4f5a5c'; c.fillRect(x, Y(2.7), 132, 108); c.fillStyle = 'rgba(255,236,190,.55)'; c.fillRect(x + 6, Y(2.6), 120, 14); for (let q = 0; q < 7; q++) { c.fillStyle = ['#d8452e', '#e8b82a', '#4a9a4a', '#e8e4d8'][(k + q) % 4]; c.fillRect(x + 8 + q * 17, Y(1.4), 14, 40); } }
    c.fillStyle = '#e02c28'; c.fillRect(480, 18, 400, 134); c.strokeStyle = '#fff'; c.lineWidth = 5; c.strokeRect(480, 18, 400, 134); c.save(); c.translate(680, 86); c.rotate(-.06); c.fillStyle = '#f4f2ec'; c.beginPath(); c.ellipse(0, 0, 180, 54, 0, 0, 7); c.fill(); txt(c, 'Super', -40, -22, 54, '#d8281f'); txt(c, 'INTER', 24, 20, 62, '#1f3f94'); c.restore(); }, .3);
  /* bodega crema y vino: un módulo de 8 × 8 m con portón y otro sin él */
  const bod = (k, puerta) => mk(k, 512, 512, (c, w, h) => { const R = rnd(puerta ? 8 : 9); c.fillStyle = '#e9dcbc'; c.fillRect(0, 0, w, h); for (let q = 0; q < 900; q++) { c.fillStyle = q & 1 ? 'rgba(90,76,50,.07)' : 'rgba(255,250,235,.12)'; c.fillRect(R() * w, R() * h, 3 + R() * 10, 3 + R() * 6); } c.fillStyle = '#8c2f2c'; c.fillRect(0, 0, 26, h); c.fillRect(0, 150, w, 22); c.fillRect(0, h - 40, w, 40); c.fillRect(0, 0, w, 16);
    if (puerta) { c.fillStyle = '#6e211f'; c.fillRect(96, 200, 340, 312); for (let y = 206; y < h; y += 15) { c.fillStyle = 'rgba(255,190,170,.16)'; c.fillRect(100, y, 332, 7); } c.strokeStyle = 'rgba(240,226,200,.65)'; c.lineWidth = 7; c.beginPath(); for (let q = 0; q < 6; q++) { c.moveTo(130 + q * 46, 440); c.quadraticCurveTo(150 + q * 46, 340, 166 + q * 46, 440); } c.stroke(); } else { c.fillStyle = '#4a4640'; for (let q = 0; q < 3; q++) c.fillRect(110 + q * 110, 60, 84, 60); } });
  bod('bodA', true); bod('bodB', false);
  mk('rtm', 256, 256, (c, w, h) => { c.fillStyle = '#e9dcbc'; c.fillRect(0, 0, w, h); c.fillStyle = '#f7f5ee'; c.beginPath(); for (let k = 0; k < 8; k++) c.lineTo(128 + Math.cos((k + .5) * PI / 4) * 126, 128 + Math.sin((k + .5) * PI / 4) * 126); c.fill(); c.strokeStyle = '#17181a'; c.lineWidth = 6; c.stroke(); txt(c, 'REVISIÓN', 128, 84, 46, '#17181a'); txt(c, 'TÉCNICO', 128, 130, 46, '#17181a'); txt(c, 'MECÁNICA', 128, 176, 46, '#17181a'); });
  mk('rostro', 512, 512, (c, w, h) => { c.fillStyle = '#a7a499'; c.fillRect(0, 0, w, h); c.fillStyle = '#e4e2da'; c.beginPath(); c.ellipse(256, 270, 120, 160, 0, 0, 7); c.fill(); c.fillStyle = '#1c1c1e'; c.beginPath(); c.ellipse(256, 150, 138, 84, 0, PI, 0); c.fill(); c.fillRect(118, 150, 26, 130); c.fillRect(368, 150, 26, 130); for (const x of [206, 306]) { c.beginPath(); c.ellipse(x, 250, 24, 11, 0, 0, 7); c.fill(); c.fillRect(x - 30, 218, 60, 8); } c.fillRect(252, 262, 6, 60); c.fillRect(232, 322, 46, 6); c.beginPath(); c.ellipse(256, 364, 44, 11, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(30,30,32,.35)'; c.beginPath(); c.ellipse(336, 300, 36, 110, 0, 0, 7); c.fill(); });
  return K;
}

/* ───────── calzadas, separador, andenes y glorieta ───────── */
const ZEB = [];
function calzadas(O, M) {
  const Ba = O.bs(M.asf), Bc = O.bs(M.cal), Bn = O.bs(M.calN), Br = O.bs(M.ram), Bl = O.bs(M.losa), Bk = O.bs(M.con), Bp = O.bs(M.pas), Bd = O.bs(M.and), S = O.buf(M.sar, false), Bb = O.buf(M.bla, false, 4), By = O.buf(M.ama, false, 4), Bz = O.buf(M.azu, false, 3), DZ = .07, ALT = .24;
  /* base de asfalto del encuentro de la avenida, la glorieta y el ramal, con los bordes de vía del IGAC */
  const zona = [[-3571, 2652], [-3565, 2662.5], [-3556, 2669.5], [-3546, 2673], [-3535, 2676], [-3526, 2680.5], [-3519, 2689], soAv(3, eW(3)), soAv(24, eW(24)), soAv(38, eO(38)), [-3475.5, 2719], [-3477.3, 2708], [-3475.8, 2698], [-3471.5, 2690], [-3465, 2685.3], [-3455, 2681.6], [-3440, 2676.6], [-3420, 2669.5], [-3405, 2662], [-3394, 2654], [-3385, 2645.6], [-3379, 2642.2], [-3370, 2641.8], [-3362, 2645.4], [-3334, 2666], [-3327.5, 2657], [-3350, 2641.5], [-3362, 2632.8], [-3367, 2630.5], [-3367.8, 2617], [-3378.6, 2615], [-3382, 2628], [-3388, 2639], [-3395, 2647], [-3404, 2654.5], [-3420, 2661], [-3440, 2666], [-3470, 2675], [-3480, 2677.6], [-3490, 2678], [-3497, 2675], [-3502, 2670], [-3504.3, 2663], [-3503.6, 2655], [-3500.5, 2645], [-3508, 2640], ...arco(34, 20, 145, 24)];
  poli(Ba, zona, null, DZ - .015, 6);
  /* avenida: cada calzada, desde su separador */
  const FE = [s => med(s) + 1.3, eO], FW = [s => med(s) - 1.3, eW];
  franja(Bc, AV, -34, 284, FE[0], s => Math.min(eO(s), med(s) + 10), DZ, [0, 1, 12]); franja(Bc, AV, -34, 284, FW[1], FW[0], DZ, [1, 0, -12]);
  franja(Bn, AV, 284, 366, FE[0], FE[1], DZ, [0, 1, 12]); franja(Bn, AV, 284, 366, FW[1], FW[0], DZ, [1, 0, -12]);
  /* donde empalman la avenida y el ramal la línea del costado se borra con asfalto liso (el achurado va encima) */
  poli(Ba, [soAv(-20, 7), soAv(30, 7), soAv(38, eO(38) + .2), [-3475.5, 2719], [-3477.3, 2708], [-3475.8, 2698], [-3471.5, 2690], [-3484, 2682]], null, DZ + .012, 6);
  /* ramal, calle 85 y boca de la carrera 14 */
  franja(Br, RAM, 34, 118, 5.2, -5.2, DZ + .012, [0, 1, 12], null, 3); franja(Br, RAM, 118, RAM.L, 5.4, -5.4, DZ + .012, [0, 1, 12], null, 3); franja(Bk, C14, 7, C14.L, -5.4, 5.4, DZ + .02, [0, 1, 4, 4]);
  poli(Ba, [[-3368.6, 2551.5], [-3360, 2545.5], [-3360, 2535.5], [-3368.6, 2533]], null, DZ + .012, 6);
  /* bucle, rampas de la 30 de Agosto y accesos */
  franja(Bn, BUC, 0, BUC.L, 0, 7.6, DZ + .012, [0, 1, 12], null, 3); franja(Bn, BUC, 0, BUC.L, -7.8, 0, DZ + .012, [1, 0, -12], null, 3); franja(Ba, SALE, 0, SALE.L, -4, 4, DZ, [0, 1, 6, 6], null, 3); franja(Bn, ALIM, 0, ALIM.L, 3.9, -3.7, DZ + .006, [0, 1, 12], null, 3);
  franja(Bn, ROC, 0, ROC.L, -4, 4, DZ + .004, [0, 1, 12], null, 3); franja(Bn, ROR, 0, ROR.L, -4.4, 4.4, DZ + .004, [0, 1, 12], null, 3);
  franja(Bk, EXPO, 0, EXPO.L, -5, 5, DZ + .008, [0, 1, 4, 4], null, 3); franja(Bk, PARQ, 0, PARQ.L, -4, 4, DZ + .008, [0, 1, 4, 4], null, 3);
  /* glorieta de losas y sus dos salidas del suroccidente */
  franja(Bk, SOS, 0, SOS.L, -3.9, 3.9, DZ + .008, [0, 1, 4.5, 4], null, 3); franja(Bk, SOE, 0, SOE.L, -4, 4, DZ + .008, [0, 1, 4.5, 4], null, 3);
  { const n = 72; for (let k = 0; k < n; k++) { const a = arco(RI, k * 5, k * 5 + 5, 1), b = arco(RE, k * 5, k * 5 + 5, 1), v0 = k * 3.4 / 9, v1 = (k + 1) * 3.4 / 9, q = [[...a[0], 0, v0], [...b[0], 1, v0], [...b[1], 1, v1], [...a[1], 0, v1]]; tri(Bl, q[0], q[1], q[2], DZ + .022); tri(Bl, q[0], q[2], q[3], DZ + .022); } }
  /* flechas y línea de ceda el paso de la glorieta */
  const flecha = (p, d, l) => { const n = [-d[1], d[0]], P = (a, b) => [p[0] + d[0] * a + n[0] * b, p[1] + d[1] * a + n[1] * b]; poli(Bb, [P(-l / 2, -.1), P(l * .1, -.1), P(l * .1, -.42), P(l / 2, 0), P(l * .1, .42), P(l * .1, .1), P(-l / 2, .1)], null, DZ + .035, 1); };
  for (const a of [20, 65, 110, 160, 215, 260, 305, 345]) for (const r of [32.4, 35.1, 38]) { const t = a * PI / 180; flecha([GC[0] + Math.cos(t) * r, GC[1] + Math.sin(t) * r], [-Math.sin(t), Math.cos(t)], 3); }
  for (const [s, f] of [[60, eW], [215, eW], [262, eW]]) for (const o of [1.9, 5.2]) { const p = soAv(s, med(s) - 1.3 - o); flecha(p, [-UX, -UY], 4.4); }
  for (const s of [40, 200, 300]) for (const o of [1.9, 5.2]) flecha(soAv(s, med(s) + 1.3 + o), [UX, UY], 4.4);
  { const d = 1.3; for (let o = eW(-32) + 1; o < med(-32) - 1.4; o += d) { const a = soAv(-37.6 + Math.abs(o + 2.2) * .22, o), P = (u, v) => [a[0] + UX * u + UY * v, a[1] + UY * u - UX * v]; poli(Bb, [P(-.25, 0), P(-.25, .75), P(.25, .75), P(.25, 0)], null, DZ + .035, 1); } }
  /* cebras: bandas de 0,5 m paralelas a la marcha entre los puntos a y b, de largo l */
  const cebra = (a, b, l, azul) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-d[1], d[0]], P = (u, v) => [a[0] + d[0] * u + n[0] * v, a[1] + d[1] * u + n[1] * v]; ZEB.push([a, b]); if (azul) poli(Bz, [P(0, -l / 2 - .3), P(L, -l / 2 - .3), P(L, l / 2 + .3), P(0, l / 2 + .3)], null, DZ + .028, 1); for (let u = .3; u + .5 <= L; u += 1.02) poli(Bb, [P(u, -l / 2), P(u + .5, -l / 2), P(u + .5, l / 2), P(u, l / 2)], null, DZ + .04, 1); };
  cebra([-3522, 2684], [-3510.6, 2679.6], 3.4); cebra([-3508.6, 2678.8], [-3499.4, 2674.8], 3.4); cebra(soAv(145, eW(145) + 1.6), soAv(145, med(145) - 1.5), 3.6); cebra(soAv(145, med(145) + 1.5), soAv(145, eO(145) - 1.6), 3.6);
  cebra(RAM.at(31, -5), RAM.at(31, 5), 3.4); cebra([-3388.6, 2638.4], [-3379.6, 2641], 3.6, true); cebra([-3373, 2641], [-3365.2, 2630.6], 3.4, true); cebra([-3362.5, 2546], [-3362.5, 2535], 3.4, true);
  /* achurado amarillo que separa el ramal */
  { const T = [[-3486, 2709], [-3489.5, 2702], [-3497.5, 2683.4], [-3490, 2685.4], [-3482, 2685], [-3475, 2681.8], [-3479, 2689], [-3482.5, 2698]], borde = (P, w) => { for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / L * w, (b[0] - a[0]) / L * w]; poli(By, [a, b, [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]], null, DZ + .04, 1); } }; borde(T, .16);
    for (let x = -3497; x < -3474; x += 2.5) { /* bandas casi norte-sur: se recortan contra el contorno por muestreo de sus extremos */ let y0 = null, y1 = null; for (let y = 2680; y < 2712; y += .25) { const xx = x + (y - 2685) * .22; if (dentro(xx, y, T)) { if (y0 === null) y0 = y; y1 = y; } } if (y0 !== null && y1 - y0 > 1) { const q = (y, w) => [x + (y - 2685) * .22 + w, y]; poli(By, [q(y0, 0), q(y0, .75), q(y1, .75), q(y1, 0)], null, DZ + .04, 1); } } }

  /* ── lo que va levantado: separador, franjas verdes, andenes ── */
  const alza = (B, E, s0, s1, fa, fb, dz, U, sar) => { const w = sar === undefined ? .16 : sar; franja(B, E, s0, s1, s => val(fa, s) + w, s => val(fb, s) - w, dz, U, null, 3); if (w) { franja(O.bs(M.sarT), E, s0, s1, fa, s => val(fa, s) + w, dz + .01, [0, .15, 1.2], null, 3); franja(O.bs(M.sarT), E, s0, s1, s => val(fb, s) - w, fb, dz + .01, [0, .15, 1.2], null, 3); } const a = lineaE(E, s0, s1, fa), b = lineaE(E, s0, s1, fb).reverse(); canto(S, a.concat(b), dz, true); };
  for (const [a, b] of [[-15, 143], [147, 164], [188, 366]]) alza(Bp, AV, a, b, s => med(s) - 1.3 * smooth(0, 4, Math.min(s - a, b - s) + .8), s => med(s) + 1.3 * smooth(0, 4, Math.min(s - a, b - s) + .8), ALT, [0, 1, 5, 5]);
  alza(Bp, AV, -35.5, -28.5, s => med(s) - 1.6 * Math.sqrt(Math.max(.02, 1 - ((s + 32) / 3.5) ** 2)), s => med(s) + 1.6 * Math.sqrt(Math.max(.02, 1 - ((s + 32) / 3.5) ** 2)), ALT, [0, 1, 5, 5]);
  /* costado oriental: césped, andén y al fondo el murete */
  alza(Bp, AV, 47, 249, eO, s => eO(s) + vE(s), ALT, [0, 1, 5, 5]); alza(Bd, AV, 42, 249, s => eO(s) + vE(s), s => eO(s) + aE(s), ALT, [0, 1, 3, 3], 0);
  /* occidental: césped, andén y el borde del parque; se abre en la boca de la vía del parque */
  const vW = s => 2.4 * smooth(5, 22, s), aW = s => lerp(3.4, 8.2, smooth(5, 22, s));   /* nacen en la curva de la glorieta */
  for (const [a, b] of [[5, 172], [193, 266]]) { alza(Bp, AV, a, b, s => eW(s) - vW(s), eW, ALT, [0, 1, 5, 5]); alza(Bd, AV, a, b, s => eW(s) - aW(s), s => eW(s) - vW(s), ALT, [0, 1, 3, 3], 0); }
  /* andenes de la curva del ramal: por el borde de vía, de la avenida a la carrera 14, y del lado de la plaza hasta la 85 */
  const borde = (P, w, M2, dz) => { const E = eje(P, 2.4); alza(M2, E, 0, E.L, w > 0 ? 0 : w, w > 0 ? w : 0, dz || ALT, [0, 1, 3, 3]); return E; };
  AVE.bN = borde([soAv(42, eO(42)), [-3475.5, 2719], [-3477.3, 2708], [-3475.8, 2698], [-3471.5, 2690], [-3465, 2685.3], [-3455, 2681.6], [-3440, 2676.6], [-3420, 2669.5], [-3405, 2662], [-3394, 2654], [-3385, 2645.6], [-3379, 2642.2], [-3370, 2641.8], [-3362, 2645.4], [-3334, 2666]], -3.2, Bd);
  AVE.bS = borde([[-3500.4, 2646], [-3503.8, 2655], [-3504.3, 2663], [-3502, 2670], [-3497, 2675], [-3490, 2678], [-3480, 2677.6], [-3470, 2675], [-3440, 2666], [-3420, 2661], [-3404, 2654.5], [-3395, 2647], [-3388, 2639], [-3382, 2628], [-3378.8, 2615], [-3378.8, 2600], [-3379.2, 2551]], 3, Bd);
  borde([[-3379.7, 2536], [-3380.2, 2497]], 3, Bd); borde([[-3363, 2632.4], [-3367.2, 2630.4], [-3367.9, 2615], [-3368, 2600], [-3368.5, 2553], [-3363, 2546.6]], -4.2, Bd); borde([[-3361, 2535], [-3367, 2534], [-3369, 2531], [-3369.2, 2497]], -1.9, Bd);
  borde([[-3571.5, 2653.2], [-3565, 2662.7], [-3556, 2669.8], [-3546, 2673.3], [-3535, 2676.3], [-3526, 2680.8], [-3519, 2689.5], soAv(5, eW(5))], -3.4, Bd);
  /* sardineles sin andén: el resto de la glorieta, la isla, las salidas y las rampas */
  const sard = P => { const E = eje(P, 2.4); franja(O.bs(M.sarT), E, 0, E.L, -.1, .1, .2, [0, .15, 1.2], null, 2.4); canto(S, lineaE(E, 0, E.L, -.1, 2.4), .2); canto(S, lineaE(E, 0, E.L, .1, 2.4), .2); };
  sard(arco(RE + .1, 291, 375, 24)); sard(arco(RE + .1, 153, 196, 14)); sard([[-3579, 2618], [-3574.6, 2607], ...lineaE(SOS, 16, SOS.L, 4)]); sard(lineaE(SOE, 0, SOE.L - 4, 4.1)); sard(lineaE(ROC, 0, 92, -4.1)); sard(lineaE(ROC, 22, 70, 4.1)); sard(lineaE(ROR, 14, 100, 4.5)); sard(lineaE(ROR, 22, 70, -4.5)); sard(lineaE(BUC, 0, BUC.L, 7.8)); sard(lineaE(BUC, 0, BUC.L * .62, -8)); sard(lineaE(AV, 284, 364, eO)); sard(lineaE(AV, 318, 364, eW));
  { const isl = arco(RI, 0, 355, 71); canto(S, isl, .24, true); for (let k = 0; k < 72; k++) { const a = arco(RI, k * 5, k * 5 + 5, 1), b = arco(RI - .3, k * 5, k * 5 + 5, 1); tri(O.bs(M.sarT), [...a[0], 0, 0], [...a[1], 0, 1], [...b[1], .2, 1], .25); tri(O.bs(M.sarT), [...a[0], 0, 0], [...b[1], .2, 1], [...b[0], .2, 0], .25); } poli(Bp, arco(RI - .28, 0, 355, 71), null, .235, 5); }
  /* isla entre las dos salidas del suroccidente */
  { const T = [[-3562, 2596], [-3565, 2590], [-3570, 2583.4], [-3578, 2577.4], [-3590, 2571], [-3602, 2566], [-3602, 2558.5], [-3591, 2563], [-3577, 2571.4], [-3566, 2581], [-3557, 2588.4]]; poli(Bp, T, null, .2, 5); canto(S, T, .2, true); }
}

/* ───────── el puente de la 30 de Agosto ───────── */
function puente(O, M) {
  const B = O.buf(M.hor), Ba = O.bs(M.calN), Y = O.parts;
  for (const [a, b] of [[[-3311, 2999], [-3345, 3021]], [[-3351, 3012], [-3317, 2990]]]) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [d[1], -d[0]], hw = 4.9, alto = (q, sg) => Math.max(...[-1, 1, 3, 4].flatMap(t => [-4.4, 0, 4.4].map(o => zs(q[0] - d[0] * t * sg + n[0] * o, q[1] - d[1] * t * sg + n[1] * o)))) + .2, za = alto(a, 1), zb = alto(b, -1), z = t => lerp(za, zb, t / L), P = (t, o, dz) => [a[0] + d[0] * t + n[0] * o, a[1] + d[1] * t + n[1] * o, z(clamp(t, 0, L)) + dz];
    const A0 = -4, B0 = L + 4, U = [0, 0, B0 / 4, 0, B0 / 4, .35, 0, .35];
    Ba.quad(P(A0, hw - .5, 0), P(B0, hw - .5, 0), P(B0, -hw + .5, 0), P(A0, -hw + .5, 0), [1, 0, 1, (B0 - A0) / 12, 0, (B0 - A0) / 12, 0, 0]);
    for (const sg of [1, -1]) { const o = hw * sg; B.quad(P(A0, o, -1.35), P(B0, o, -1.35), P(B0, o, .28), P(A0, o, .28), U); B.quad(P(A0, o, .28), P(B0, o, .28), P(B0, o - .5 * sg, .28), P(A0, o - .5 * sg, .28), U); B.quad(P(A0, o - .5 * sg, 0), P(B0, o - .5 * sg, 0), P(B0, o - .5 * sg, .28), P(A0, o - .5 * sg, .28), U);
      /* baranda amarilla: postes cada 2,4 m y dos largueros */
      for (let t = A0 + .4; t <= B0; t += 2.4) { const p = P(t, o - .22 * sg, .28); box(Y, p, p[2], .16, .16, .82, d, M.bar, false); } for (const h of [.72, 1.1]) beam(Y, P(A0, o - .22 * sg, h), P(B0, o - .22 * sg, h), .1, .16, M.bar, false); }
    B.quad(P(A0, hw, -1.35), P(A0, -hw, -1.35), P(B0, -hw, -1.35), P(B0, hw, -1.35), [0, 0, 2.4, 0, 2.4, 12, 0, 12]);
    /* vigas bajo el tablero y pilas rectangulares: en el separador y fuera de cada sardinel */
    for (const o of [-3.4, -1.15, 1.15, 3.4]) beam(Y, P(1, o, -1.7), P(L - 1, o, -1.7), .45, .75, O.M.hormigon, false);
    for (const sO of [-9.6, 1.1, 11.6]) { let bt = 0, bd = 1e9; for (let t = 0; t <= L; t += .25) { const p = P(t, 0, 0), q = Math.abs(aSO(p[0], p[1])[1] - sO); if (q < bd) { bd = q; bt = t; } } const g = Math.min(...[-3.6, 0, 3.6].map(o => { const p = P(bt, o, 0); return zs(p[0], p[1]); })), zt = z(bt) - 2.05; for (const o of [-3, 3]) { const p = P(bt, o, 0); box(Y, p, g - .6, .8, 1.5, zt - g + .6 - .7, d, O.M.hormigon); } const c = P(bt, 0, 0); box(Y, c, zt - .72, 1, hw * 2 - .8, .74, d, O.M.hormigon); }
    /* estribos */
    for (const t of [1.2, L - 1.2]) { const q0 = P(t, -hw, 0), q1 = P(t, hw, 0), g = Math.min(zs(q0[0], q0[1]), zs(q1[0], q1[1])) - 2.5; B.wall(q0, q1, z(t) - 1.3, z(t) - 1.3, g, g, .7, 4); }
  }
}

/* ───────── el obelisco ───────── */
function obelisco(O, M) {
  const HT = ESTD.obelisco[2] || 35, zb = zGlo(GC[0], GC[1]) + .3, g = new THREE.Group(); g.name = 'obelisco'; const pon = (geo, mat, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(GC[0], zb + z, -GC[1]); m.rotation.y = PI / 8 + .5; m.castShadow = m.receiveShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; m.userData.lejos = 9000; m.userData.keep = 1; g.add(m); return m; };
  const std = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .75, metalness: 0 }, o || {})), hB = HT * .6, r0 = HT * .068, r1 = HT * .038;
  /* fuste: estrella de ocho nervaduras que se adelgaza, con una vuelta de la textura */
  const N = 8, pos = [], uv = [], idx = [], ring = (r, y, v) => { const o = pos.length / 3; for (let k = 0; k < N; k++) for (const [f, u] of [[0, 0], [.1, .1], [.18, .18], [.82, .82], [.9, .9], [1, 1]]) { const a = (k + f) / N * 2 * PI, rr = f === 0 || f === 1 ? r * 1.02 : f < .15 || f > .85 ? r * 1.02 : r * .95 * Math.cos(PI / N) / Math.cos((f - .5) * 2 * PI / N) * 1.0; pos.push(Math.cos(a) * rr, y, Math.sin(a) * rr); uv.push((k + u) / N, v); } return o; };
  const n = N * 6, a0 = ring(r0, 0, 0), a1 = ring(lerp(r0, r1, .55), hB * .5, .5), a2 = ring(r1, hB, 1); for (const [p, q] of [[a0, a1], [a1, a2]]) for (let k = 0; k < n - 1; k++) if (k % 6 !== 5) idx.push(p + k, q + k, q + k + 1, p + k, q + k + 1, p + k + 1);
  let ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ge.setIndex(idx); ge = ge.toNonIndexed(); ge.computeVertexNormals(); pon(ge, M.obe, 0);
  const gr = std(0xb3c0ca), cre = std(0xd3c48f), roj = std(0x5d2f2a, { roughness: .6 }), met = std(0x9fa8ae, { roughness: .4, metalness: .5 });
  /* cornisa escalonada en anillo y balcón */
  let z = hB; for (const [r, h] of [[r1 * 1.12, .5], [r1 * 1.3, .45], [r1 * 1.52, .5], [r1 * 1.72, .3]]) { pon(new THREE.CylinderGeometry(r, r * .97, h, 24), gr, z + h / 2 - .4); z += h; } z -= .4;
  const rb = r1 * 1.64; for (const h of [.35, .7, 1.05]) pon(new THREE.TorusGeometry(rb, .035, 5, 28).rotateX(PI / 2), met, z + h); for (let k = 0; k < 20; k++) { const a = k / 20 * 2 * PI; pon(new THREE.CylinderGeometry(.03, .03, 1.05, 5).translate(Math.cos(a) * rb, 0, Math.sin(a) * rb), met, z + .52); }
  /* cuerpo crema con puerta y hombros */
  const hc = HT * .055; pon(new THREE.CylinderGeometry(r1 * .82, r1 * .86, hc, 8), cre, z + hc / 2); const pu = new THREE.BoxGeometry(.8, 1.7, .12).translate(0, 0, r1 * .82); pon(pu, std(0x2c2a26), z + .9); z += hc; pon(new THREE.CylinderGeometry(r1 * .5, r1 * .82, HT * .03, 8), cre, z + HT * .015); z += HT * .03;
  /* aguja rojiza con dos filas de huecos claros y antena */
  const ha = HT * .165; pon(new THREE.CylinderGeometry(r1 * .2, r1 * .46, ha, 4), roj, z + ha / 2); const luz = std(0xd9dde0, { emissive: 0xfff0d0, emissiveIntensity: 0 }); luz.userData.night = 1.4; TRK.nightMats = (TRK.nightMats || []).concat(luz);
  for (let f = 0; f < 4; f++) for (let k = 0; k < 6; k++) { const t = .28 + k * .11, r = lerp(r1 * .46, r1 * .2, t) * Math.SQRT1_2 + .02, q = new THREE.BoxGeometry(.09, ha * .06, .04); for (const sx of [-1, 1]) { const b = q.clone().translate(sx * r * .36, 0, r).rotateY(PI / 4 + f * PI / 2); pon(b, luz, z + t * ha); } }
  z += ha; const hn = HT - z; pon(new THREE.CylinderGeometry(.03, .13, Math.max(3, hn), 6), roj, z + Math.max(3, hn) / 2); const rojaL = std(0xff3a2a, { emissive: 0xff2a1a, emissiveIntensity: 0 }); rojaL.userData.night = 4; TRK.nightMats.push(rojaL); pon(new THREE.SphereGeometry(.16, 8, 6), rojaL, z + Math.max(3, hn));
  /* zócalo */
  pon(new THREE.CylinderGeometry(r0 * 1.25, r0 * 1.32, .5, 8), std(0x9d9a90), .1);
  /* las piezas menudas se funden por material */
  const porMat = new Map(); for (const m of g.children) { if (!porMat.has(m.material)) porMat.set(m.material, []); porMat.get(m.material).push(m); }
  const out = new THREE.Group(); out.name = 'obelisco'; for (const [mat, L] of porMat) { const P = [], Nn = [], Uv = []; for (const m of L) { const q = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry).clone().applyMatrix4(m.matrix); P.push(...q.attributes.position.array); Nn.push(...q.attributes.normal.array); Uv.push(...q.attributes.uv.array); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(Uv, 2)); const m = new THREE.Mesh(q, mat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.lejos = 9000; out.add(m); }
  O.extra.push(out);
}

/* ───────── construcciones de los costados ───────── */
function construcciones(O, M, C) {
  const p3 = (p, z) => [p[0], p[1], z], base = P => Math.min(...P.map(p => zs(p[0], p[1]))) - .6;
  /* muro por lados: vuelta de textura de t metros; f(k, a, b, L) puede hacerse cargo de un lado */
  const muros = (B, P, z0, z1, t, col, f) => P.forEach((a, k) => { const b = P[(k + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (f && f(k, a, b, L)) return; const zt = typeof z1 === 'function' ? z1 : () => z1; B.quad(p3(a, z0), p3(b, z0), p3(b, zt(b)), p3(a, zt(a)), [0, z0 / t, L / t, z0 / t, L / t, zt(b) / t, 0, zt(a) / t], col); });
  /* cubierta de dos aguas sobre el eje largo de una planta casi rectangular */
  const techo = (P, ze, sube, mat, vuelo) => { const cj = caja(P); O.dosAguas(cj, ze, mat, 3, 1, null, { vuelo: vuelo === undefined ? .5 : vuelo, pend: sube / (cj.W / 2) }); return cj; };
  const cols = (P, z1, paso, sep) => { for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < paso * .8) continue; const n = Math.round(L / paso), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; for (let q = 0; q <= n; q++) { const p = [lerp(a[0], b[0], q / n) + d[1] * (sep || .18), lerp(a[1], b[1], q / n) - d[0] * (sep || .18)], g = zs(p[0], p[1]); box(O.parts, p, g - .5, .55, .5, z1 - g + .5, d, O.M.hormigon, false); } } };
  const viga = (P, z, h, mat) => { for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 2) beam(O.parts, p3(a, z), p3(b, z), .6, h, mat, false); } };
  /* galpones de ladrillo de Expofuturo, con columnas de concreto y cubierta gris */
  const g2 = D.casas.galpon2; muros(O.buf(M.lad), g2.P, base(g2.P), g2.z, 2.8); cols(g2.P, g2.z, 6.6); viga(g2.P, g2.z, .5, O.M.hormigon); techo(g2.P, g2.z + .2, 2.4, M.met, .8); O.tapa(g2.P, null, g2.z, M.met, 3, caja(g2.P));
  { const g = D.casas.galpon, P = g.P, zt = g.z; muros(O.buf(M.lad), P, base(P), zt, 2.8); cols(P, zt, 7); viga(P, zt, .5, O.M.hormigon); O.tapa(P, null, zt - .05, M.met, 3, caja(P)); const cj = caja([[-3414.5, 2779.4], [-3369.6, 2860.3], [-3305, 2824.2], [-3350.4, 2743]]); O.dosAguas(cj, zt + .1, M.met, 3, 3, null, { vuelo: -.6, pend: .16 }); }
  for (const k of ['cuarto1', 'cuarto2']) { const c = D.casas[k]; try { muros(O.buf(M.lad), c.P, base(c.P), c.z, 2.8); viga(c.P, c.z, .3, O.M.hormigon); O.tapa(c.P, null, c.z, O.T.losa, 4, caja(c.P)); } catch (_) { /* planta degenerada */ } }
  { const c = D.casas.porteria; muros(O.buf(M.liso), c.P, base(c.P), c.z, 3, [.8, .78, .72]); O.tapa(c.P, null, c.z, O.T.losa, 4, caja(c.P)); viga(c.P, c.z, .3, O.M.rojo); }
  { const c = D.casas.caseta; muros(O.buf(M.blo), c.P, base(c.P), c.z, 3); O.tapa(c.P, null, c.z, M.met, 3, caja(c.P)); }
  { const c = D.casas.deporte; try { O.edificio(c.P, null, { n: 2, e: 'lad', r: 'losa', z0: c.z - 7.4 }, 7); } catch (_) { /* planta degenerada */ } }
  /* bodega de bloque gris con mural y cubierta blanca */
  { const P = [[-3587, 2691.4], [-3533.6, 2690.5], [-3533.6, 2712], [-3587, 2713.1]], z1 = 1288.4, z0 = base(P); muros(O.buf(M.blo), P, z0, z1, 3, null, (k, a, b, L) => { if (k !== 1) return false; O.buf(M.blo).quad(p3(a, z0), p3(b, z0), p3(b, z1), p3(a, z1), [0, z0 / 3, L / 3, z0 / 3, L / 3, z1 / 3, 0, z1 / 3]); return true; }); cols(P, z1, 7); viga(P, z1, .4, O.M.hormigon);
    const zg = zs(-3533, 2701) + .8; O.buf(C.mural).quad([-3533.4, 2692.5, zg], [-3533.4, 2710, zg], [-3533.4, 2710, zg + 3.6], [-3533.4, 2692.5, zg + 3.6]); const bl = new THREE.MeshStandardMaterial({ map: M.met.map, color: 0xf2f4f4, roughness: .5, metalness: .1, side: THREE.DoubleSide }); techo(P, z1 + .1, 1.6, bl, .7); O.tapa(P, null, z1, bl, 3, caja(P)); }
  /* supermercado y bodegas: el frente rojo mira a la esquina; hacia la calle 85, la bodega crema y vino */
  { const a = SUPER[6], b = SUPER[5], L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [d[1], -d[0]], z0 = zs(-3352, 2636) + .05, P = (t, o) => [a[0] + d[0] * t + n[0] * o, a[1] + d[1] * t + n[1] * o], hs = 7, hc = 11.5, Bs = O.buf(C.super), fr = [P(0, 0), P(L, 0)];
    /* frontón: sube al centro */ const m = P(L / 2, 0), u = q => q / 9; Bs.quad(p3(fr[1], z0), p3(fr[0], z0), p3(fr[0], z0 + hs), p3(fr[1], z0 + hs), [1, 0, 0, 0, 0, u(hs), 1, u(hs)].map((v, q) => q % 2 ? v : 1 - v)); Bs.tri(p3(fr[1], z0 + hs), p3(fr[0], z0 + hs), p3(m, z0 + hc - 1.6), [0, u(hs), 1, u(hs), .5, 1]);
    for (let q = 0; q < 2; q++) { const sg = q ? 1 : 0, e = P(sg * L, -.4), r = P(L / 2, -.4), e2 = P(sg * L, 26), r2 = P(L / 2, 26); const T = O.buf(O.T.roja || M.met); T.quad(p3(sg ? e : r, z0 + (sg ? hs : hc - 1.6) + .1), p3(sg ? e2 : r2, z0 + (sg ? hs : hc - 1.6) + .1), p3(sg ? r2 : e2, z0 + (sg ? hc - 1.6 : hs) + .1), p3(sg ? r : e, z0 + (sg ? hc - 1.6 : hs) + .1), [0, 0, 9, 0, 9, 7, 0, 7]); }
    box(O.parts, P(L / 2, -1.6), z0 + 3.1, L, 3.2, .18, d, O.M.rojo); for (let t = 3; t < L; t += 8) cyl(O.parts, P(t, -3), z0 - .3, .09, .09, 3.4, O.M.poste, 6, false);
    /* cuerpo: el resto de la manzana */
    const zb = base(SUPER), zt = 1296.6;
    const w0 = SUPER[6], w1 = SUPER[0], nm = 9; for (let k = 0; k < nm; k++) { const e = [lerp(w0[0], w1[0], k / nm), lerp(w0[1], w1[1], k / nm)], f = [lerp(w0[0], w1[0], (k + 1) / nm), lerp(w0[1], w1[1], (k + 1) / nm)], pu = k === 2 || k === 3 || k === 6 || k === 7, zc = Math.min(zs(e[0] - 1, e[1]), zs(f[0] - 1, f[1])) - .1; O.buf(pu ? C.bodA : C.bodB).quad(p3(e, zc), p3(f, zc), p3(f, zt + .4), p3(e, zt + .4)); }
    const s0 = zs(-3363, 2620); box(O.parts, [-3362.5, 2621.5], s0 + 4.4, 3, .16, 3, [0, -1], C.rtm, false);
    const J = SUPER; for (let k = 0; k < 5; k++) { const e = J[k], f = J[k + 1], LL = Math.hypot(e[0] - f[0], e[1] - f[1]); O.buf(M.liso).quad(p3(e, zb), p3(f, zb), p3(f, zt + .4), p3(e, zt + .4), [0, 0, LL, 0, LL, 1, 0, 1], [.78, .7, .54]); beam(O.parts, p3(e, zt + .3), p3(f, zt + .3), .4, .5, O.M.rojo, false); }
    O.tapa(J, null, zt, M.met, 3, caja(J)); O.dosAguas(caja([[-3362, 2554], [-3296, 2574], [-3288, 2600], [-3361, 2606]]), zt + .05, M.met, 3, 3, 'nav', { vuelo: -.3, pend: .2 }); }
  /* quiosco amarillo */
  { const c = [-3383, 2553.9], z = Math.max(zs(-3381, 2554), zs(-3385, 2554)) + .22, d = [0, 1]; box(O.parts, c, z - .8, 6.6, 4.6, .8, d, O.M.hormigon); box(O.parts, c, z, 5.6, 3.6, 1.05, d, M.ama2); box(O.parts, c, z + 1.05, 5.4, 3.4, 1.05, d, O.M.oscuro); box(O.parts, c, z + 2.1, 5.6, 3.6, .55, d, M.ama2); box(O.parts, [c[0] + .4, c[1]], z + 2.65, 7.6, 5.6, .14, d, O.M.rojo); for (const y of [-2.7, 0, 2.7]) box(O.parts, [c[0] + 1.78, c[1] + y], z + 1, .16, .16, 1.2, d, M.ama2); }
  /* monumento de concreto de la plaza: muros altos en abanico y placa volada, con el rostro pintado hacia la calle; ventas con toldo azul */
  { const B = O.buf(M.hor), W2 = (a, b, h, t) => { const g = Math.min(zs(a[0], a[1]), zs(b[0], b[1])); B.wall(a, b, g + h, g + h * .86, g - .6, g - .6, t, 4); }; W2([-3412, 2631.8], [-3417.7, 2636], 8.4, .7); W2([-3412.8, 2637.1], [-3417.8, 2641.1], 9, .7); W2([-3417.7, 2631.3], [-3423.9, 2636.1], 7, .6); const g = zs(-3417, 2636); box(O.parts, [-3417.4, 2636.2], g + 5.6, 8.4, 7, .5, [.78, .62], O.M.hormigon); box(O.parts, [-3417.4, 2636.2], g - .3, 9.4, 8.6, .8, [.78, .62], O.M.hormigon);
    const a = [-3411.9, 2637.4], b = [-3416.9, 2641.5]; const q = zs(a[0], a[1]) + .6; O.buf(C.rostro).quad([b[0] + .3, b[1] + .1, q], [a[0] + .3, a[1] + .1, q], [a[0] + .3, a[1] + .1, q + 5], [b[0] + .3, b[1] + .1, q + 5], [0, 0, 1, 0, 1, 1, 0, 1]);
    const v = D.casas.ventas, cj = caja(v.P), zv = zs(cj.cx, cj.cy); box(O.parts, [cj.cx, cj.cy], zv + 2.5, cj.L, cj.W, .1, [cj.ux, cj.uy], M.azu); for (const su of [-1, -.33, .33, 1]) for (const sv of [-1, 1]) { const p = cj.pt(su * (cj.L / 2 - .2), sv * (cj.W / 2 - .2)); cyl(O.parts, p, zs(p[0], p[1]) - .2, .04, .04, 2.8, O.M.poste, 5, false); } for (const su of [-.6, 0, .6]) box(O.parts, cj.pt(su * cj.L / 2, 0), zv + .2, 1.9, .9, .9, [cj.ux, cj.uy], O.M.blanco); }
}

/* ───────── mobiliario ───────── */
function mobiliario(O, M, C) {
  const K = kit(O), R = rnd(977), LZ = [], Y = O.parts, T = (s, o) => soAv(s, o), z = p => zs(p[0], p[1]), NS = [UX, UY], EO = [UY, -UX];
  /* bolardos flexibles y topes de la ciclobanda; se saltan las cebras y las bocas */
  const salta = s => Math.abs(s - 145) < 4 || (s > 172 && s < 194), Bb = O.buf(M.bol, false), Bt = O.buf(M.bar, false);
  for (const [f, s0, s1, sg] of [[eO, 44, 266, -1], [eW, -4, 268, 1]]) for (let s = s0, k = 0; s < s1; s += 1.55, k++) { if (salta(s)) continue; const o = f(s) + sg * 1.72, p = T(s, o), g = z(p) + .07; if (k & 1) { const q = T(s + .5, o); const a = T(s, o - .1), b = T(s, o + .1), a2 = T(s + .55, o - .1), b2 = T(s + .55, o + .1); Bt.quad([...a, g + .1], [...b, g + .1], [...b2, g + .1], [...a2, g + .1]); Bt.quad([...a, g], [...b, g], [...b, g + .1], [...a, g + .1]); Bt.quad([...b2, g], [...a2, g], [...a2, g + .1], [...b2, g + .1]); Bt.quad([...b, g], [...b2, g], [...b2, g + .1], [...b, g + .1]); Bt.quad([...a2, g], [...a, g], [...a, g + .1], [...a2, g + .1]); void q; continue; }
    AVE.bolardos++; const n = 6, r = .045; for (let q = 0; q < n; q++) { const a = q / n * 2 * PI, b = (q + 1) / n * 2 * PI; Bb.quad([p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, g], [p[0] + Math.cos(b) * r, p[1] + Math.sin(b) * r, g], [p[0] + Math.cos(b) * r, p[1] + Math.sin(b) * r, g + .78], [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, g + .78], [0, 0, 1, 0, 1, 1, 0, 1]); } Bb.quad([p[0] - .11, p[1] - .11, g + .025], [p[0] + .11, p[1] - .11, g + .025], [p[0] + .11, p[1] + .11, g + .025], [p[0] - .11, p[1] + .11, g + .025]); }
  /* postes de concreto con luminaria doble en el separador */
  const doble = (p, g, h, d, mat) => { cyl(Y, p, g - .3, .15, .09, h + .3, mat, 8); for (const sg of [-1, 1]) { const e = [p[0] + d[0] * sg * 2.1, p[1] + d[1] * sg * 2.1]; beam(Y, [p[0], p[1], g + h - .15], [e[0], e[1], g + h + .45], .07, .07, O.M.poste, false); box(Y, e, g + h + .38, .75, .28, .12, d, O.M.luz, false); LZ.push([e[0] + d[0] * sg * 1.4, e[1] + d[1] * sg * 1.4, z(e) - .05, 11]); } };
  for (let s = 12; s < 330; s += 29) { const p = T(s, med(s)); doble(p, z(p) + .2, 9, EO, O.M.hormigon); } { const p = T(376, 2); doble(p, z(p), 9, EO, O.M.hormigon); }
  /* postes metálicos de la glorieta, con la base de franjas amarillas y negras */
  for (const a of [28, 122, 172, 235, 300, 345]) { const t = a * PI / 180, d = [-Math.cos(t), -Math.sin(t)], p = [GC[0] - d[0] * (RE + 1.5), GC[1] - d[1] * (RE + 1.5)], g = z(p); K.luminaria(p, g, d, 9.5, 2.4, O.M.poste); cyl(Y, p, g, .125, .12, 2, M.neg, 8, false); LZ.push([p[0] + d[0] * 4, p[1] + d[1] * 4, z(p), 13]); }
  for (let s = 52; s < RAM.L - 6; s += 27) { const p = RAM.at(s, -6.1), d0 = RAM.dir(s), q = [-d0[1], d0[0]], g = z(p); if (dlinea(p[0], p[1], C14.P, false) < 6.5) continue; const dd = [-q[0], -q[1]], h = 8.5; const a = RAM.at(s, 0), d = K.un(p, a); void dd; K.luminaria(p, g, d, h, 2, O.M.hormigon); LZ.push([p[0] + d[0] * 3, p[1] + d[1] * 3, z(p), 12]); }
  /* pilares sueltos de ladrillo rojo en las franjas verdes */
  for (const [f, sg] of [[eO, 1], [eW, -1]]) for (let s = 30; s < 256; s += 27) { if (s < 70 && sg > 0) continue; if (s > 168 && s < 196 && sg < 0) continue; const p = T(s, f(s) + sg * (sg > 0 ? 3.7 : 1.9)), g = z(p) + .2; box(Y, p, g, .62, .62, 3.2, NS, M.roj); box(Y, p, g + 1.05, .7, .7, .12, NS, M.roj, false); box(Y, p, g + 3.2, .82, .82, .16, NS, O.M.rojo, false); box(Y, p, g + 3.36, .56, .56, .22, NS, O.M.rojo, false); }
  /* murete de piedra oscura con malla de postes inclinados: avenida, curva y norte del ramal */
  const murete = (P, h) => { const B = O.buf(M.pie); for (let k = 0; k < P.length - 1; k++) { const a = P[k], b = P[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .3) continue; const m = Math.ceil(L / 2.6); for (let q = 0; q < m; q++) { const e = K.mix(a, b, q / m), f = K.mix(a, b, (q + 1) / m); B.wall(e, f, z(e) + h, z(f) + h, z(e) - .6, z(f) - .6, .4, 2); } }
    K.valla(O.buf(M.mal, false), P, 1.9, .95, p => z(p) + h); let r = 1; for (let k = 0; k < P.length - 1; k++) { const a = P[k], b = P[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; for (; r < L; r += 3) { const p = K.mix(a, b, r / L), g = z(p) + h; cyl(Y, p, g - .1, .04, .04, 2, O.M.hormigon, 5, false); beam(Y, [p[0], p[1], g + 1.88], [p[0] + n[0] * -.45, p[1] + n[1] * -.45, g + 2.35], .05, .05, O.M.hormigon, false); } r -= L; } };
  murete(lineaE(AV, 42, 249, s => eO(s) + aE(s) + .3, 5), .75); { const E = AVE.bN, P = lineaE(E, 1, E.L - 1, -3.5, 4); murete(P.reverse(), .9); }
  /* losa blanca de la pista de patinaje, con sus rampas */
  { const P = [T(92, -31), T(94, -52), T(128, -56), T(160, -53), T(164, -34), T(130, -29)]; poli(O.bs(M.con), P, null, .1, 6, null); const mz = new THREE.MeshStandardMaterial({ color: 0x4a86b8, roughness: .6, side: THREE.DoubleSide }), Bz = O.buf(mz), Bh = O.buf(M.hor); for (const [s, o, w, B] of [[100, -44, 5, Bz], [152, -46, 6, Bh], [126, -38, 4, Bh]]) { const p = T(s, o), g = z(p), n = 8, q = (u, v, h) => { const e = T(s + u, o + v); return [e[0], e[1], g + h]; }; let a = [0, .1]; for (let k = 1; k <= n; k++) { const t = k / n * PI / 2, b = [Math.sin(t) * 2.4, .1 + (1 - Math.cos(t)) * 1.7]; B.quad(q(a[0], -w, a[1]), q(b[0], -w, b[1]), q(b[0], w, b[1]), q(a[0], w, a[1])); a = b; } B.quad(q(2.4, -w, 1.8), q(3.8, -w, 1.8), q(3.8, w, 1.8), q(2.4, w, 1.8)); B.quad(q(3.8, w, -.4), q(3.8, -w, -.4), q(3.8, -w, 1.8), q(3.8, w, 1.8)); for (const e of [-w, w]) { B.tri(q(0, e, -.4), q(3.8, e, -.4), q(3.8, e, 1.8)); B.tri(q(0, e, -.4), q(3.8, e, 1.8), q(2.4, e, 1.8)); } } }
  /* ventas del parque: carrito, mesa y sombrilla */
  const TOL = [0xb0302c, 0x2b5fb4, 0xe0b21e, 0x2f8f58].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .8, side: THREE.DoubleSide }));
  for (const [k, s, o] of [[0, 60, -7.2], [1, 67, -7], [2, 118, -7.4], [0, 126, -7.2], [3, 200, -7], [0, 208, -7.4], [2, 215, -7.2]]) { const p = T(s, eW(s) + o), g = z(p) + .22, e = T(s + 1.7, eW(s) + o + .5); box(Y, p, g + .3, 1.7, .8, .75, NS, [O.M.blanco, O.M.rojo, M.ama2][k % 3]); box(Y, p, g + 1.05, 1.8, .9, .06, NS, O.M.poste, false); cyl(Y, e, g, .025, .025, 2.3, O.M.poste, 5, false); const m = new THREE.Mesh(new THREE.ConeGeometry(1.35, .5, 8, 1, true), TOL[k]); m.position.set(e[0], g + 2.35, -e[1]); m.castShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; Y.add(m); for (const q of [-.7, .7]) box(Y, T(s + 2.4, eW(s) + o + q), g, .38, .38, .45, NS, O.M.blanco, false); }
  /* señales y vallas */
  const tablero = (p, d, mat, w, h, z0, dos) => { const g = z(p), u = [-d[1], d[0]]; for (const q of dos ? [-w * .34, w * .34] : [0]) cyl(Y, [p[0] + u[0] * q, p[1] + u[1] * q], g - .3, dos === 2 ? .22 : .05, dos === 2 ? .2 : .05, z0 + h * .5 + .3, dos === 2 ? O.M.oscuro : O.M.poste, 8, false); const c = [p[0] + d[0] * .07, p[1] + d[1] * .07], a = [c[0] - u[0] * w / 2, c[1] - u[1] * w / 2], b = [c[0] + u[0] * w / 2, c[1] + u[1] * w / 2]; O.buf(mat).quad([...a, g + z0], [...b, g + z0], [...b, g + z0 + h], [...a, g + z0 + h]); const e = [p[0] - d[0] * .02, p[1] - d[1] * .02], a2 = [e[0] - u[0] * w / 2, e[1] - u[1] * w / 2], b2 = [e[0] + u[0] * w / 2, e[1] + u[1] * w / 2]; O.buf(M.liso).quad([...b2, g + z0], [...a2, g + z0], [...a2, g + z0 + h], [...b2, g + z0 + h], null, [.35, .36, .37]); };
  tablero(T(26, eW(26) - 1.2), NS, C.dest, 3.2, 1.6, 3.1, 1); tablero(T(236, eO(236) + 1), [-UX, -UY], C.s30, .75, .75, 2.1); tablero(T(80, eO(80) + 1), [-UX, -UY], C.s30, .75, .75, 2.1); tablero(T(-6, eW(-6) - 1), NS, C.ceda, .8, .8, 2.1); tablero(T(110, eW(110) - 1), NS, C.s30, .75, .75, 2.1);
  { const p = RAM.at(112, -6.2), d = RAM.dir(112); tablero(p, d, C.expo, 2.4, .8, 2.4, 1); } { const p = [-3581, 2606], q = K.un(p, [-3570, 2600]); tablero(p, q, C.ceda, .8, .8, 2.1); }
  { const p = [-3529, 2706]; tablero(p, K.un(p, T(120, -4)), C.valla, 9, 3.8, 6, 2); }
  /* astas con banderas al borde de la plaza */
  const BAN = [[0xf6c619, 0x1f4fa8, 0xc8302a], [0xc8302a, 0xf6c619, 0xc8302a], [0x2f8f58, 0xf2f0e8, 0x2f8f58], [0x2b8fc0, 0xf6c619, 0x2b8fc0], [0xf2f0e8, 0xc8302a, 0xf2f0e8], [0x2f8f58, 0xf6c619, 0xc8302a]].map(b => b.map(h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; })), BL = O.buf(M.liso);
  for (let k = 0; k < 10; k++) { const p = RAM.at(39 + k * 6.2, 15.2), g = z(p), d = [.96, .28], h = 8; cyl(Y, p, g - .2, .07, .045, h + .2, O.M.oscuro, 6, false); const b = BAN[k % 6]; for (let q = 0; q < 5; q++) for (let f = 0; f < 3; f++) { const w0 = q * .42, w1 = w0 + .42, on = w => Math.sin(w * 2.6 + k) * .16 * w, pt = (w, v) => [p[0] + d[0] * w - d[1] * on(w), p[1] + d[1] * w + d[0] * on(w), g + h - .1 - v - w * .42]; BL.quad(pt(w0, (f + 1) * .5), pt(w1, (f + 1) * .5), pt(w1, f * .5), pt(w0, f * .5), null, b[f]); } }
  /* bolardos de piedra del parque y carros parqueados del ramal y la 85 */
  for (let s = 122; s < S85 - 6; s += 3.2) { const p = RAM.at(s, 8.7), g = z(p); cyl(Y, p, g, .17, .15, .62, O.M.piedra, 8, false); }
  for (let s = 44; s < 98; s += 6.4) if (R() < .8) { const p = RAM.at(s, 4.1), d = RAM.dir(s); poner(p, d, z(p) + .09, { taxi: R() < .15 }); }
  for (let s = 136; s < S85 - 10; s += 7) if (R() < .5) { const p = RAM.at(s, 4.3), d = RAM.dir(s); poner(p, d, z(p) + .09, {}); }
  for (let k = 0; k < 7; k++) { const p = [-3356 + k * 4.6 * .81, 2634 + k * 4.6 * .585]; if (R() < .8) poner(p, [-.585, .81], z(p) + .09, {}); }
  for (const [s, o] of [[74, 4.6], [128, 3], [226, 5]]) { const p = T(s, med(s) - 1.3 - o + 1.4); poner(p, [-UX, -UY], z(p) + .09, {}); } for (const [s, o] of [[58, 3.2], [204, 6.2]]) { const p = T(s, med(s) + 1.3 + o - 1.2); poner(p, NS, z(p) + .09, { taxi: s < 100 }); }
  /* postes de la red eléctrica por el costado oriental */
  { let ant = null; for (let s = 40; s < 262; s += 36) { const p = T(s, eO(s) + 10.8), g = z(p); cyl(Y, p, g - .3, .17, .1, 10.3, O.M.hormigon, 8); box(Y, p, g + 9.2, .1, 2, .1, NS, O.M.poste, false); if (ant) for (const o of [-.9, 0, .9]) for (let q = 0; q < 6; q++) { const f = t => [lerp(ant[0], p[0], t) + EO[0] * o, lerp(ant[1], p[1], t) + EO[1] * o, lerp(ant[2], g + 9.4, t) - Math.sin(t * PI) * .7]; beam(Y, f(q / 6), f((q + 1) / 6), .025, .025, O.M.oscuro, false); } ant = [p[0], p[1], g + 9.4]; } }
  /* de noche, el charco de luz de cada lámpara, tendido sobre la calzada (la avenida baja al 5 %: un disco plano se hundiría) */
  { const tP = tex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, '#8a8a8a'); gr.addColorStop(1, '#000'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), mL = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: 0xfff0d2, emissiveMap: tP, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }); mL.userData.night = .3; TRK.nightMats = (TRK.nightMats || []).concat(mL);
    const BLz = O.buf(mL, false, 9); for (const [x, y, , r] of LZ) { const q = [[x - r, y - r, 0, 0], [x + r, y - r, 1, 0], [x + r, y + r, 1, 1], [x - r, y + r, 0, 1]]; tri(BLz, q[0], q[1], q[2], .3); tri(BLz, q[0], q[2], q[3], .3); } }
}

export function buildAvEstadio() {
  if (!AVE.listo) return;
  const root = new THREE.Group(); root.name = 'av-estadio'; mallaSuelo(root);
  const M = materiales(), C = calcas(); M.sarT = new THREE.MeshStandardMaterial({ map: M.sar.map, color: 0xb4b0a2, roughness: .92, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const O = new Obra('av-estadio-obra'); for (const f of [calzadas, puente, obelisco, construcciones, mobiliario]) { try { f(O, M, C); } catch (e) { console.error('avenida al estadio, ' + f.name + ':', e); } }
  const g = O.fin(); g.traverse(o => { if (o.isMesh && o.userData.lejos === undefined) o.userData.lejos = o.material === M.mal || o.material === M.bol || o.material === M.bar ? 1500 : 5000; }); AVE.tri += O.tri; root.add(g);
  if (META.labels) { const L = META.labels, p = soAv(150, 0); for (const [n, x, y] of [['Avenida Villa Olímpica', p[0], p[1]], ['Obelisco de La Villa', GC[0], GC[1]]]) if (!L.some(l => l[0] === n)) L.push([n, x, y, 2]); }
  root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); });
  G.scene.add(root); AVE.group = root; AVE.ready = true; void hash2;
}
