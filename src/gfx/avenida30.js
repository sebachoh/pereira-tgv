/* Avenida 30 de Agosto, en Pereira, de la calle 19 a la calle 27 (unos 850 m): la calzada sur —carrera 14—, que pasa pegada a la estación Olaya
   del MegaCable, la curva de la calle 22, la unión con la calzada norte en la calle 23 y la avenida ya junta hasta la estación Centenario.
   El costado norte frente al Parque Olaya (calles 19 a 21) es de avenida.js, y lo que queda al norte del sardinel entre x 2668 y 2735, de la
   estación del MegaCable.

   De dónde sale cada cosa:
   · los ejes de las dos calzadas y de los dos carriles del Megabús, de OpenStreetMap (avenida30data.js);
   · la sección —dos carriles de asfalto por fuera, el del Megabús de concreto por dentro tras un bordillo amarillo, separador de prado con
     palmas reales y lirios—, los avisos y las fachadas, de Street View (febrero de 2026; algunas de 2024 y 2019); los anchos, de la foto aérea;
   · los edificios son los del mapa, con la altura y el color corregidos: traía torres de 27 a 60 m que no existen.
   Aproximado: el relieve de 30 m se suaviza a lo largo de la avenida, los anchos de andén salen de la distancia a cada fachada, y las casas que no
   se ven de frente en las fotos llevan una fachada de barrio con pisos y avisos genéricos. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, M as META, gz, gzRaw } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { PROPS } from './props.js';
import { Buf, drape } from './victoria.js';
import { Mascara, rnd, dentro, dlinea, centro } from './bloques.js';
import { arbol, ARB } from './arboles.js';
import { ringOf, atlas } from './pintadas.js';
import { caja, barra, tubo, moto, enF, rgb } from './calle.js';
import { parqueado } from './megabusmodelo.js';
import { poner } from './carros.js';
import { enEstacion } from './megabus.js';
import { FAC } from './avenida30fac.js';
import { fachada } from './avenida30oestefac.js';
import { caraSem } from './semaforos.js';
import { SUR, BUSS, NOR, BUSN, HS, HN, CEBRAS, SEMAF, ABIERTO, EDIF, FUERA, DOBLES, LOTE } from './avenida30data.js';
import { hilos } from './hilos.js';

export const A30 = { ready: false, listo: false, group: null, bocas: [], tri: 0 };
export const sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const tabla = (T, x) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) return lerp(T[i - 1][1], T[i][1], (x - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); return T[T.length - 1][1]; };
const ZC = .1, ZA = .25, ZM = .3, HB = 1.8, PASO = 3;   /* sobre el suelo: calzada, andén y separador · medio carril del Megabús */

/* ───────── ejes: puntos cada 3 m, abscisa hacia el oriente y desvío positivo hacia el norte ───────── */
export function hazEje(P0) {
  let P = P0; for (let q = 0; q < 2; q++) { const o = [P[0]]; for (let k = 0; k < P.length - 1; k++) { const a = P[k], b = P[k + 1]; o.push([lerp(a[0], b[0], .25), lerp(a[1], b[1], .25)], [lerp(a[0], b[0], .75), lerp(a[1], b[1], .75)]); } o.push(P[P.length - 1]); P = o; }
  const c = [0]; for (let k = 1; k < P.length; k++) c.push(c[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
  const L = c[c.length - 1], n = Math.round(L / PASO) + 1, paso = L / (n - 1), A = []; for (let i = 0, k = 1; i < n; i++) { const s = i * paso; while (k < c.length - 1 && c[k] < s) k++; const f = (s - c[k - 1]) / (c[k] - c[k - 1] || 1); A.push([lerp(P[k - 1][0], P[k][0], f), lerp(P[k - 1][1], P[k][1], f)]); }
  const tg = A.map((p, i) => { const a = A[Math.max(0, i - 1)], b = A[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  const at = s => { const f = clamp(s, 0, L) / paso, i = Math.min(n - 2, f | 0), t = f - i, tx = lerp(tg[i][0], tg[i + 1][0], t), ty = lerp(tg[i][1], tg[i + 1][1], t), l = Math.hypot(tx, ty) || 1; return [lerp(A[i][0], A[i + 1][0], t), lerp(A[i][1], A[i + 1][1], t), tx / l, ty / l]; };
  const pt = (s, o) => { const q = at(s); return [q[0] - q[3] * o, q[1] + q[2] * o]; };
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of A) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  let IX = null; { let ok = true; for (let i = 1; i < n; i++) if (A[i][0] <= A[i - 1][0]) { ok = false; break; } if (ok && n > 60) { IX = []; for (let i = 0, k = 0; k <= (x1 - x0) / 10 + 1; k++) { while (i < n - 1 && A[i + 1][0] < x0 + k * 10) i++; IX.push(i); } } }
  /* [abscisa, desvío] de (x, y), o null si queda a más de lim o más allá de las puntas */
  const st = (x, y, lim, cola) => { if (x < x0 - lim || x > x1 + lim || y < y0 - lim || y > y1 + lim) return null; let bi = 0, bd = 1e18, i0 = 0, i1 = n; if (IX) { const l = lim + 14; i0 = IX[clamp(((x - l - x0) / 10) | 0, 0, IX.length - 1)]; i1 = Math.min(n, IX[clamp(((x + l - x0) / 10 + 1) | 0, 0, IX.length - 1)] + 5); } for (let i = i0; i < i1; i += 4) { const dx = x - A[i][0], dy = y - A[i][1], d = dx * dx + dy * dy; if (d < bd) { bd = d; bi = i; } } if (bd > (lim + 8) * (lim + 8)) return null;
    let rd = lim * lim, rs = null, ro = 0; const e = (cola === undefined ? .5 : cola) / paso; for (let i = Math.max(0, bi - 5); i < Math.min(n - 1, bi + 5); i++) { const a = A[i], b = A[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], u0 = ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy); if ((i === 0 && u0 < -e) || (i === n - 2 && u0 > 1 + e)) continue; const u = clamp(u0, i === 0 ? -e : 0, i === n - 2 ? 1 + e : 1), ex = x - a[0] - dx * u, ey = y - a[1] - dy * u, d2 = ex * ex + ey * ey; if (d2 < rd) { rd = d2; rs = (i + u) * paso; ro = dx * ey - dy * ex > 0 ? Math.sqrt(d2) : -Math.sqrt(d2); } }
    return rs === null ? null : [rs, ro]; };
  const sx = x => { let b = 0, d = 1e9; for (let i = 0; i < n; i++) { const e = Math.abs(A[i][0] - x); if (e < d) { d = e; b = i; } } const u = b + (x > A[b][0] ? 1 : -1), v = u >= 0 && u < n ? A[u][0] - A[b][0] : 0; return (b + (v && Math.abs(x - A[b][0]) < Math.abs(v) ? (x - A[b][0]) / v * (u - b) : 0)) * paso; };
  return { A, n, L, paso, at, pt, st, sx };
}
const AS = hazEje(SUR), BS = hazEje(BUSS), AN = hazEje(NOR), BN = hazEje(BUSN);
/* columnas por punto del eje: sardinel de fuera y eje del carril del Megabús, los dos medidos desde el eje de la calzada */
const col = (E, B, sg, T) => { E.h = E.A.map(p => tabla(T, p[0])); E.b = E.A.map(p => { const q = B.st(p[0], p[1], 12, 40); return q ? -sg * q[1] : 4.5; }); for (let q = 0; q < 3; q++) E.b = E.b.map((v, i) => (E.b[Math.max(0, i - 1)] + v * 2 + E.b[Math.min(E.n - 1, i + 1)]) / 4);
  const en = (V, s) => { const f = clamp(s, 0, E.L) / E.paso, i = Math.min(E.n - 2, f | 0); return lerp(V[i], V[i + 1], f - i); }; E.H = s => en(E.h, s); E.DB = s => en(E.b, s); E.sg = sg; };
col(AS, BS, 1, HS); col(AN, BN, -1, HN);
/* bordes de cada calzada, ya con signo: k, sardinel de fuera · d, bordillo amarillo (centro) · m, sardinel del lado del separador */
const K = (E, s) => -E.sg * E.H(s), Dv = (E, s) => E.sg * (E.DB(s) - HB - .17), Mi = (E, s) => E.sg * (E.DB(s) + HB);
A30.AS = AS; A30.AN = AN;

/* separador entre los dos carriles del Megabús: de cada punto del borde sur, el del borde norte que le toca */
const HUECO = 9.5; const vano = s => { const p = AS.pt(s, Mi(AS, s)), q = AN.st(p[0], p[1], 30); if (!q) return null; const o = Mi(AN, q[0]), w = o - q[1]; return { p, q: AN.pt(q[0], o), w, s2: q[0] }; };
const abierto = x => ABIERTO.some(a => x > a[0] && x < a[1]);
/* 1, calzada sur · 2, calzada norte · 3, separador · 0, fuera; m: metros de más por fuera */
function en(x, y, m) {
  if (x < 2100 || x > 2950 || y < 2850 || y > 3125) return 0; const a = AS.st(x, y, 14 + m), b = AN.st(x, y, 14 + m);
  if (a && a[1] > K(AS, a[0]) - m && a[1] < Mi(AS, a[0]) + m) return 1; if (b && b[1] < K(AN, b[0]) + m && b[1] > Mi(AN, b[0]) - m) return 2;
  if (a && b && a[1] > 0 && b[1] < 0 && a[1] - Mi(AS, a[0]) + Mi(AN, b[0]) - b[1] < HUECO + .5) return 3; return 0;
}
A30.en = en;

/* ───────── el suelo: el relieve de 30 m, suavizado a lo largo de cada calzada; junto a la estación del MegaCable (x > 2 655) no se toca ───────── */
function perfil(E) { const Z = E.A.map((p, i) => { let z = 0, w = 0; for (let k = -11; k <= 11; k++) { const q = E.A[clamp(i + k, 0, E.n - 1)], v = 12 - Math.abs(k); z += gzRaw(q[0], q[1]) * v; w += v; } return z / w; }); return s => { const f = clamp(s, 0, E.L) / E.paso, i = Math.min(E.n - 2, f | 0); return lerp(Z[i], Z[i + 1], f - i); }; }
export function padAvenida30() {
  const zS = perfil(AS), zN = perfil(AN);
  const top = (x, y, z) => { let w = 0, sz = 0, k = 0;
    for (const E of [AS, AN]) { const q = E.st(x, y, 34); if (!q) continue; const s = q[0], a = K(E, s), b = Mi(E, s), lo = Math.min(a, b) - 4.5, hi = Math.max(a, b) + 4.5, e = Math.max(lo - q[1], q[1] - hi, 0), c = (1 - sm(e / 15)) * sm(s / 14) * (E === AS ? sm((2655 - x) / 22) : sm((E.L - s) / 20)); if (c <= 0) continue; const v = c / (1 + e * e); sz += (E === AS ? zS : zN)(s) * v; w += v; if (c > k) k = c; }
    return w > 0 ? lerp(z, sz / w, k) : z; };
  const pad = { x0: 2112, y0: 2850, x1: 2948, y1: 3130, top, cut: (x, y, z) => top(x, y, z) - (en(x, y, 1.4) ? .32 : 0), calles: true };
  (W.pads = W.pads || []).push(pad); A30.pad = pad;
}

/* ───────── antes de levantar la ciudad ───────── */
const bDe = (x, y) => { let r = -1, rd = 1e9; for (let b = 0; b < W.nb; b++) { if (Math.abs(W.bCx[b] - x) > 60 || Math.abs(W.bCy[b] - y) > 60) continue; const P = ringOf(b).P; if (!dentro(x, y, P)) continue; const d = W.bR[b]; if (d < rd) { rd = d; r = b; } } return r; };
export function prepAvenida30() {
  if (!A30.pad || !W.ways || !W.roads) return;
  /* las vías del mapa que caen enteras en la calzada las tiende este módulo; las demás se cortan en su borde */
  const mias = [], otras = [], gancho = (Q, k, f) => { const pv = Q[k]; Q[k] = (x, y) => (pv && pv(x, y)) || f(x, y); }, si = () => true, enPav = (x, y) => en(x, y, .3) > 0 && en(x + 2, y, .3) > 0 && en(x - 2, y, .3) > 0, enAnd = (x, y) => en(x, y, 3.6) > 0;
  for (const Q of W.ways) { const n = Q.length / 2; if (n < 2 || Q.rio || Q.covered || !(Q.cls <= 2 || Q.cls === 6)) continue; let toca = 0, den = 0;
    for (let k = 0; k < n; k++) { const x = Q[k * 2], y = Q[k * 2 + 1]; if (en(x, y, 1.6)) den++; if (k) { const px = Q[k * 2 - 2], py = Q[k * 2 - 1], m = Math.ceil(Math.hypot(x - px, y - py) / 4); for (let i = 0; i <= m && !toca; i++) if (en(lerp(px, x, i / m), lerp(py, y, i / m), 4)) toca = 1; } } if (!toca) continue;
    if (den === n) { Q.park = 1; mias.push(Q); if (Q.lift) Q.lift.fill(0); for (const k of ['sinAnden', 'sinPoste', 'sinFarola', 'sinCalzada']) gancho(Q, k, si); continue; }
    otras.push(Q); for (const k of ['sinAnden', 'sinPoste', 'sinFarola']) gancho(Q, k, enAnd); gancho(Q, 'sinCalzada', enPav); { const pv = Q.sinAndenSeg; Q.sinAndenSeg = (a, b, c, d) => !!(pv && pv(a, b, c, d)) || enAnd(a, b) || enAnd(c, d) || enAnd((a + c) / 2, (b + d) / 2); }
    if (Q.lift) for (let k = 0; k < n; k++) if (en(Q[k * 2], Q[k * 2 + 1], 4)) Q.lift[k] = 0; }
  if (W.junc) for (const J of W.junc) if (en(J.x, J.y, 2)) { J.sinAnden = true; J.plano = true; J.lift = -10; }
  { const pv = W.sinSenal; W.sinSenal = (x, y) => (pv && pv(x, y)) || en(x, y, 7) > 0; }
  A30.vias = mias.length;
  /* bocacalles: donde una calle cruza un sardinel, el andén se abre */
  const B = []; for (const Q of otras) { if (Q.cls > 2) continue; const n = Q.length / 2; let pv = null; for (let k = 0; k < n - 1; k++) { const ax = Q[k * 2], ay = Q[k * 2 + 1], bx = Q[k * 2 + 2], by = Q[k * 2 + 3], l = Math.hypot(bx - ax, by - ay), m = Math.max(1, Math.ceil(l * 2));
    for (let i = k ? 1 : 0; i <= m; i++) { const x = lerp(ax, bx, i / m), y = lerp(ay, by, i / m), cur = {}; for (const [id, E] of [['S', AS], ['N', AN]]) { const q = E.st(x, y, 14); if (!q) continue; const t = E.at(q[0]), sn = Math.abs((bx - ax) * t[3] - (by - ay) * t[2]) / (l || 1); for (const [c, f] of [['k', K], ['m', Mi]]) { const o = f(E, q[0]), v = q[1] > o; cur[id + c] = v; if (pv && pv[id + c] !== undefined && pv[id + c] !== v) B.push({ id: id + c, s: q[0], hb: Math.min(9, (Q.hw + .5) / Math.max(.36, sn)), cls: Q.cls }); } } pv = cur; } } }
  /* y las entradas que no trae el mapa: las dos de Terpel, las dos del parqueadero de los locales de la calle 23 y las de Primax */
  for (const [id, x, hb] of [['Sk', 2614, 4], ['Sk', 2583.5, 3.6], ['Sk', 2536, 3.4], ['Sk', 2514, 3], ['Nk', 2149, 4], ['Nk', 2178, 4]]) B.push({ id, s: (id[0] === 'S' ? AS : AN).sx(x), hb, cls: 3 });
  A30.bocas = B; A30.otras = otras;

  /* edificios: torres que no existen fuera, cubiertas sueltas y los de la tabla */
  const quien = EDIF.map(e => bDe(e[0], e[1])), dAv = (x, y) => Math.min(dlinea(x, y, AS.A), dlinea(x, y, AN.A)), piso = b => gz(W.bCx[b], W.bCy[b]);
  const talla = (b, z1, c) => { W.bH[b] = Math.max(2.4, z1 - W.bZ0[b]); W.bZ1[b] = W.bZ0[b] + W.bH[b]; W.bRect[b] = 0; if (c) { const q = parseInt(c.slice(1), 16); W.bAttr[b] |= 16; W.bRGB[b * 3] = q >> 16; W.bRGB[b * 3 + 1] = q >> 8 & 255; W.bRGB[b * 3 + 2] = q & 255; } };
  A30.torres = 0; for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (x < 2110 || x > 2945 || y < 2820 || y > 3150 || W.bHide[b]) continue; for (const L of LOTE) if (x > L[0] && x < L[2] && y > L[1] && y < L[3]) talla(b, piso(b) + 3, '#b9bcbd'); if (W.bH[b] > 20 && !(W.bReal && W.bReal[b]) && dAv(x, y) < 95) { talla(b, piso(b) + 6 + (b % 4) * 1.6); if (W.bKind[b] === 4) W.bKind[b] = 0; A30.torres++; } }
  for (const [x, y] of FUERA) { const b = bDe(x, y); if (b >= 0) W.bHide[b] = 1; }
  for (const [x, y] of DOBLES) for (let b = 0; b < W.nb; b++) if (Math.abs(W.bCx[b] - x) < .6 && Math.abs(W.bCy[b] - y) < .6) W.bHide[b] = 1;
  A30.fac = []; EDIF.forEach((e, i) => { const b = quien[i]; if (b < 0) return; const c = centro(ringOf(b).P), q = AS.st(c[0], c[1], 80) || AN.st(c[0], c[1], 80), e0 = AS.st(e[0], e[1], 60), n0 = AN.st(e[0], e[1], 60), E = e0 && (!n0 || Math.abs(e0[1]) < Math.abs(n0[1])) ? AS : AN, s = (E === AS ? e0 : n0 || q)[0], p = E.pt(s, K(E, s) - E.sg * 3), z = gz(p[0], p[1]) + ZA; if (e[2]) talla(b, z + e[2], e[3] || null); W.bKind[b] = 0; if (e[4]) A30.fac.push({ b, z, E, f: e[4], o: e[5], c: e[3], y: e[1] }); });
  muros();
  /* árboles del mapa y de otros módulos que caen en la calzada o los andenes: los de la avenida se siembran aquí */
  { const m = new Mascara(2105, 2855, 2945, 3125, 2), r = 7.5; m.linea(AS.A.map((p, i) => AS.pt(i * AS.paso, (K(AS, i * AS.paso) + Mi(AS, i * AS.paso)) / 2)), r + 2); m.linea(AN.A.map((p, i) => AN.pt(i * AN.paso, (K(AN, i * AN.paso) + Mi(AN, i * AN.paso)) / 2)), r + 1.5); m.poli([[2576, 2912], [2650, 2896], [2650, 2868], [2574, 2878]], 0); m.poli([[2503, 3006], [2536, 2954], [2505, 2961]], 1); m.aplica(); }
  { const n0 = ARB.lista.length; ARB.lista = ARB.lista.filter(a => !(a.x > 2110 && a.x < 2945 && a.y > 2855 && a.y < 3125 && en(a.x, a.y, 3.2))); A30.talados = n0 - ARB.lista.length; }
  if (META.labels && !META.labels.some(l => l[0] === 'Avenida 30 de Agosto' && Math.abs(l[1] - 2330) < 300)) META.labels.push(['Avenida 30 de Agosto', 2330, 3066, 2]);
  siembra(); A30.listo = true;
}
/* qué muros de cada edificio dan a la avenida: los que la miran sin otro edificio delante */
const cercanos = () => { if (A30.cer) return A30.cer; const L = []; for (let b = 0; b < W.nb; b++) if (!W.bHide[b] && W.bCx[b] > 2090 && W.bCx[b] < 2960 && W.bCy[b] > 2820 && W.bCy[b] < 3155) { const P = ringOf(b).P; let r = 0; for (const p of P) r = Math.max(r, Math.hypot(p[0] - W.bCx[b], p[1] - W.bCy[b])); L.push({ b, P, r }); } return (A30.cer = L); };
const enCasa = (x, y, salvo) => { for (const c of cercanos()) if (c.b !== salvo && Math.abs(x - W.bCx[c.b]) <= c.r && Math.abs(y - W.bCy[c.b]) <= c.r && dentro(x, y, c.P)) return true; return false; };
const FIJOS = { locales: [[2505, 2976], [2517, 2959]], culata: [[2284.5, 3047], [2290, 3053], [2296, 3051]], mural: [[2557.5, 2902.7], [2556.2, 2910.5], [2551, 2912.8], [2546, 2913]] };
function muros() {
  A30.cer = null; for (const f of A30.fac) { const R = ringOf(f.b), n = R.P.length, L = [], fj = FIJOS[f.f];
    for (let k = 0; k < n; k++) { let a = R.P[k], b = R.P[(k + 1) % n]; if (!R.ccw) [a, b] = [b, a]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1.1) continue; const tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l, nx = ty, ny = -tx, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      if (fj) { const i = fj.findIndex(q => Math.hypot(q[0] - mx, q[1] - my) < 2.6); if (i >= 0) L.push({ k, a, b, l, nx, ny, i }); continue; }
      let ok = false; for (const E of [AS, AN]) { const q = E.st(mx, my, 48, 25); if (!q) continue; const p = E.pt(q[0], 0), d = Math.hypot(p[0] - mx, p[1] - my); if (((p[0] - mx) * nx + (p[1] - my) * ny) / d > .33) ok = true; } if (!ok || (enCasa(mx + nx * 1.1, my + ny * 1.1, f.b) && enCasa(a[0] + tx * .8 + nx * 1.1, a[1] + ty * .8 + ny * 1.1, f.b))) continue; L.push({ k, a, b, l, nx, ny }); }
    let g = 0; for (const m of L) g = Math.max(g, m.l); L.forEach((m, i) => { if (m.i === undefined) m.i = i; m.main = m.l === g; W.bPlain.set(f.b, (W.bPlain.get(f.b) || 0) | (1 << m.k)); }); f.m = L; }
}

/* ───────── lo que se siembra ───────── */
function planta(x, y, h, esp, z) { if (x > 2300 && x < 2350 && y > 3050 && y < 3057) return;   /* por ahí pasa la calle lateral del mapa */ x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; const ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0), key = Math.round(x * 2) + '_' + Math.round(y * 2); W.forceTree = W.forceTree || new Map(); if (!W.forceTree.has(key)) (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); W.forceTree.set(key, { sp: 0, h, m3: 1 }); arbol(x, y, h, esp, { z: z === undefined ? gz(x, y) + .04 : z }); A30.arboles++; }
const dBoca = (id, s) => { let d = 1e9; for (const b of A30.bocas) if (b.id === id) d = Math.min(d, Math.abs(s - b.s) - b.hb); return d; };
function siembra() {
  const R = rnd(3008); A30.arboles = 0; A30.jardin = [];
  /* separador: palmas reales de alturas dispares, más juntas hacia la calle 26, y lirios entre ellas */
  for (let s = 0, u = 0; s < AS.L; s += .5) { const v = vano(s); if (!v || v.w < 1 || v.w > HUECO || abierto(v.p[0]) || abierto(v.p[0] - 4) || abierto(v.p[0] + 4)) continue; const x = v.p[0], paso = x < 2300 ? 8.5 : 13; u += .5; if (u < paso) continue; u = R() * 2; const f = .35 + R() * .3, p = [lerp(v.p[0], v.q[0], f), lerp(v.p[1], v.q[1], f)], z = gz(p[0], p[1]) + ZM - .04; planta(p[0], p[1], x < 2300 ? 8.5 + R() * 5 : R() < .35 ? 4 + R() * 2 : 8 + R() * 4, 'real', z); A30.jardin.push([p[0], p[1]]);
    for (let q = 0; q < 3; q++) { const w = vano(s + 1.6 + q * 2.1 + R()); if (!w || w.w < 1 || w.w > HUECO || abierto(w.p[0])) continue; const g = .25 + R() * .5, c = [lerp(w.p[0], w.q[0], g), lerp(w.p[1], w.q[1], g)]; arbol(c[0], c[1], .65 + R() * .4, 'mata', { z: gz(c[0], c[1]) + ZM - .03 }); } }
  /* andén sur: la fila de arbolitos de la carrera 14, las palmas de los locales de la 23 y las de la baranda */
  const fila = (E, id, xa, xb, paso, o, esp, h0, h1) => { const s0 = E.sx(xa), s1 = E.sx(xb); for (let s = s0; s <= s1; s += paso * (.85 + R() * .3)) { if (dBoca(id, s) < 1.8) continue; const p = E.pt(s, id[1] === 'k' ? K(E, s) - E.sg * o : Mi(E, s) + E.sg * o); if (enCasa(p[0], p[1]) || en(p[0], p[1], .4)) continue; planta(p[0], p[1], h0 + R() * (h1 - h0), esp, gz(p[0], p[1]) + ZA - .06); A30.jardin.push([p[0], p[1], 1]); } };
  fila(AS, 'Sk', 2676, 2742, 10.5, 1.1, 'ficus', 5.5, 7.5); fila(AS, 'Sk', 2766, 2834, 12, 1.2, 'saman', 7, 9.5); fila(AS, 'Sk', 2857, 2926, 10.5, 1.2, 'ficus', 6, 8); fila(AS, 'Sk', 2518, 2546, 11, 1, 'real', 8, 11);
  fila(AS, 'Sk', 2243, 2282, 8, 6.2, 'plumosa', 4.5, 9); fila(AS, 'Sk', 2142, 2232, 17, 1, 'ficus', 6, 8.5); fila(AS, 'Sk', 2312, 2386, 15, 1, 'ficus', 5, 7.5); fila(AS, 'Sk', 2420, 2470, 19, 1, 'almendro', 4.5, 6.5);
  fila(AN, 'Nk', 2318, 2388, 16, 1, 'ficus', 6, 9); fila(AN, 'Nk', 2418, 2480, 18, 1, 'mango', 5.5, 7.5); fila(AN, 'Nk', 2503, 2570, 12, 1.2, 'mango', 5, 7); fila(AN, 'Nk', 2272, 2312, 9, 6.5, 'saman', 8, 12);
  /* orilla del parque: las ceibas viejas de la calle 21 a la 22 y, por la curva, samanes y guayacanes */
  const libre = (x, y, r) => { for (const a of ARB.lista) if (Math.abs(a.x - x) < r && Math.abs(a.y - y) < r && a.h > 3) return false; return true; };
  for (const [xa, xb, paso, o, E] of [[2592, 2650, 14.5, 5.6, ['ceiba', 18, 23]], [2500, 2566, 13, 6.5, ['saman', 8, 12]]]) for (let s = AS.sx(xa); s < AS.sx(xb); s += paso) { const p = AS.pt(s, Mi(AS, s) + o + R() * 1.5); if (libre(p[0], p[1], 5) && !en(p[0], p[1], 2.5)) planta(p[0], p[1], E[1] + R() * (E[2] - E[1]), R() < .8 ? E[0] : 'guayacan'); }
  for (const [x, y, h, e] of [[2556, 2924.5, 10.5, 'saman'], [2547, 2928, 6, 'mango'], [2622, 2895.6, 8.5, 'mango'], [2521, 2975, 5, 'real'], [2476, 3042.5, 5.5, 'almendro']]) planta(x, y, h, e);
}

/* ───────── texturas de los suelos y calcas de la calzada ───────── */
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
export function materiales() {
  const R = rnd(3080), M = {}, DS = THREE.DoubleSide, suelo = (map, f, o) => new THREE.MeshStandardMaterial(Object.assign({ map: rep(map), vertexColors: true, roughness: .94, metalness: 0, side: DS, polygonOffset: true, polygonOffsetFactor: -f, polygonOffsetUnits: -2 * f }, o || {}));
  const mota = (c, w, h, n, C, a, b) => { for (let k = 0; k < n; k++) { c.fillStyle = C[(R() * C.length) | 0]; c.fillRect(R() * w, R() * h, a + R() * b, a + R() * b); } }, grieta = (c, w, h, n, col) => { c.strokeStyle = col; c.lineWidth = 1.3; for (let k = 0; k < n; k++) { let x = R() * w, y = R() * h; c.beginPath(); c.moveTo(x, y); for (let i = 0; i < 7; i++) { x += (R() - .5) * 46; y += R() * 40; c.lineTo(x, y); } c.stroke(); } };
  /* asfalto gastado (12 m por vuelta), con huellas de rueda y parches; concreto rayado del carril del Megabús (7,2 m, dos losas) */
  M.asf = suelo(tex(512, 512, (c, w, h) => { c.fillStyle = '#5b5b5b'; c.fillRect(0, 0, w, h); mota(c, w, h, 15000, ['rgba(25,25,27,.17)', 'rgba(200,198,190,.1)', 'rgba(120,115,105,.1)'], 1, 2.6); for (let k = 0; k < 5; k++) { c.fillStyle = R() < .6 ? 'rgba(34,34,36,.22)' : 'rgba(140,138,132,.16)'; c.fillRect(R() * w, R() * h, 24 + R() * 90, 40 + R() * 120); } grieta(c, w, h, 9, 'rgba(22,22,24,.4)'); }), 4.6, { polygonOffsetUnits: -14 });   /* por encima de las losas que las calles vecinas meten en la avenida */
  M.bus = suelo(tex(512, 512, (c, w, h) => { c.fillStyle = '#8c8a82'; c.fillRect(0, 0, w, h); mota(c, w, h, 14000, ['rgba(50,50,46,.12)', 'rgba(225,222,210,.12)'], 1, 3); for (let y = 0; y < h; y += 5) { c.fillStyle = 'rgba(40,40,38,' + (.03 + R() * .06).toFixed(3) + ')'; c.fillRect(0, y, w, 2); } for (const x of [.27, .73]) { const g = c.createLinearGradient((x - .13) * w, 0, (x + .13) * w, 0); g.addColorStop(0, 'rgba(38,38,38,0)'); g.addColorStop(.5, 'rgba(38,38,38,.3)'); g.addColorStop(1, 'rgba(38,38,38,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } c.fillStyle = 'rgba(35,35,33,.6)'; c.fillRect(0, 0, w, 4); c.fillRect(0, h / 2, w, 4); grieta(c, w, h, 3, 'rgba(30,30,30,.4)'); }), 4.6, { polygonOffsetUnits: -14 });
  /* adoquín gris pardo (2 m), losa de concreto de los frentes (6 m) y prado (5 m) */
  M.ado = suelo(tex(256, 256, (c, w, h) => { c.fillStyle = '#4c4844'; c.fillRect(0, 0, w, h); const C = ['#8d857c', '#847c74', '#968e85', '#7b746d', '#8a8078', '#a09890']; for (let j = 0; j < 20; j++) for (let i = -1; i < 10; i++) { c.fillStyle = C[(R() * C.length) | 0]; c.fillRect((i + (j & 1) * .5) * w / 10 + .7, j * h / 20 + .7, w / 10 - 1.4, h / 20 - 1.4); } mota(c, w, h, 1500, ['rgba(30,28,24,.14)', 'rgba(230,225,215,.1)'], 1, 4); }), 1.4);
  M.losa = suelo(tex(256, 256, (c, w, h) => { c.fillStyle = '#a5a299'; c.fillRect(0, 0, w, h); mota(c, w, h, 5200, ['rgba(60,58,52,.11)', 'rgba(240,238,228,.1)'], 1, 5); for (let k = 0; k < 6; k++) { const x = R() * w, y = R() * h, g = c.createRadialGradient(x, y, 1, x, y, 10 + R() * 22); g.addColorStop(0, 'rgba(35,33,30,.24)'); g.addColorStop(1, 'rgba(35,33,30,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } c.fillStyle = 'rgba(40,38,34,.4)'; for (const v of [0, .5]) { c.fillRect(v * w, 0, 2, h); c.fillRect(0, v * h, w, 2); } }), 1.4);
  M.pas = suelo(tex(256, 256, (c, w, h) => { c.fillStyle = '#5f8a42'; c.fillRect(0, 0, w, h); mota(c, w, h, 7600, ['rgba(28,62,22,.24)', 'rgba(170,190,92,.17)', 'rgba(124,98,60,.15)'], 1, 4); }), 1.4);
  M.con = suelo(tex(128, 128, (c, w, h) => { c.fillStyle = '#c4c1b7'; c.fillRect(0, 0, w, h); mota(c, w, h, 1700, ['rgba(50,48,42,.16)', 'rgba(250,250,240,.12)'], 1, 4); }), 1.4);
  M.pint = suelo(tex(128, 128, (c, w, h) => { c.fillStyle = '#f2f1ec'; c.fillRect(0, 0, w, h); mota(c, w, h, 900, ['rgba(70,70,68,.34)', 'rgba(110,108,102,.26)'], 1, 6); }), 6.4, { roughness: .8, polygonOffsetUnits: -20 });
  M.calco = new THREE.MeshStandardMaterial({ map: tex(512, 512, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(240,239,232,.95)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 118px Arial, Helvetica, sans-serif'; for (const [t, y] of [['BUS', 90], ['SOLO', 390]]) { c.save(); c.translate(128, y); c.scale(t === 'BUS' ? .92 : .68, 1.75); c.fillText(t, 0, 0); c.restore(); }
    c.beginPath(); for (const [k, p] of [[384, 20], [450, 190], [402, 190], [402, 490], [366, 490], [366, 190], [318, 190]].entries()) k ? c.lineTo(...p) : c.moveTo(...p); c.closePath(); c.fill(); c.globalCompositeOperation = 'destination-out'; mota(c, w, h, 5200, ['rgba(0,0,0,.4)', 'rgba(0,0,0,.65)'], 1, 4); c.globalCompositeOperation = 'source-over'; }), transparent: true, depthWrite: false, roughness: .85, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -22 });
  M.obj = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: .05, side: DS });
  M.luz = new THREE.MeshStandardMaterial({ color: 0xf4f0e2, emissive: 0xffe6b0, emissiveIntensity: 0, side: DS }); M.luz.userData.night = 4; M.cielo = new THREE.MeshStandardMaterial({ color: 0xe6e8e8, emissive: 0xfff2d8, emissiveIntensity: 0, side: DS }); M.cielo.userData.night = .8;
  for (const [n, c] of [['roja', '#ff2a18'], ['verde', '#25e06a']]) { M[n] = new THREE.MeshBasicMaterial({ color: c, side: DS }); }
  TRK.nightMats = (TRK.nightMats || []).concat([M.luz, M.cielo]); return M;
}

/* ───────── la obra ───────── */
const LEJOS = { obj: 1500, calco: 500, pint: 1500, luz: 1500 };
export function buildAvenida30() {
  if (!A30.listo || A30.ready) return;
  const M = A30.M || (A30.M = materiales()), Z = new Map(), R = rnd(1930), g = new THREE.Group(); g.name = 'avenida-30-agosto-sur';
  const bz = (m, x) => { const k = m + '|' + Math.floor((x - 2100) / 290); return Z.get(k) || Z.set(k, new Buf()).get(k); };   /* por material y por tramos de 290 m, para descartar lo que no se ve */
  const GRIS = rgb('#b3b0a6'), AMA = rgb('#e0ac22'), BLA = rgb('#eeeee8'), AZU = rgb('#3f78c4'), NEG = rgb('#26282a'), ACERO = rgb('#8f9396'), VERDE = rgb('#7fae96');
  const at3 = (p, dz) => [p[0], p[1], gz(p[0], p[1]) + dz], lista = [];
  const cinta = (E, m, s0, s1, a0, b0, a1, b1, dz, t, c) => { const lo = (a, b) => (a < b ? [a, b] : [b, a]), [p, q] = lo(a0, b0), [r, u] = lo(a1, b1), A = E.pt(s0, p), B = E.pt(s1, r), C = E.pt(s1, u), D = E.pt(s0, q); bz(m, A[0]).quad(at3(A, dz), at3(B, dz), at3(C, dz), at3(D, dz), [p / t, s0 / t, r / t, s1 / t, u / t, s1 / t, q / t, s0 / t], c); };
  const cara = (E, s0, s1, o0, o1, za, zb, c) => { const A = E.pt(s0, o0), B = E.pt(s1, o1); bz('con', A[0]).quad(at3(A, za), at3(B, za), at3(B, zb), at3(A, zb), [s0 / 3, 0, s1 / 3, 0, s1 / 3, .1, s0 / 3, .1], c); };
  const testa = (E, s, a, b, za, zb, c) => { const A = E.pt(s, a), B = E.pt(s, b); bz('con', A[0]).quad(at3(A, za), at3(B, za), at3(B, zb), at3(A, zb), [0, 0, .5, 0, .5, .1, 0, .1], c); };
  const pinta = (E, s0, s1, a, b, c, dz) => { const n = Math.max(1, Math.ceil((s1 - s0) / 3)); for (let i = 0; i < n; i++) { const u = lerp(s0, s1, i / n), v = lerp(s0, s1, (i + 1) / n), f = (h, s) => (typeof h === 'function' ? h(s) : h); cinta(E, 'pint', u, v, f(a, u), f(b, u), f(a, v), f(b, v), dz || ZC + .015, 2, c); } };
  const F = (p, d) => ({ a: p, tx: d[0], ty: d[1], nx: d[1], ny: -d[0] }), BL = p => bz('obj', p[0]);
  const cebra = (E, id, x, m) => CEBRAS.some(c => c[1].includes(id) && Math.abs(c[0] - x) < 2 + m);

  /* ── 1. las dos calzadas, sus sardineles y los andenes hasta cada fachada ── */
  const SEG = []; for (const Q of A30.otras) if (Q.cls <= 2) for (let k = 0; k < Q.length / 2 - 1; k++) SEG.push([[Q[k * 2], Q[k * 2 + 1]], [Q[k * 2 + 2], Q[k * 2 + 3]], Q.hw]);
  const enOtra = (x, y) => SEG.some(q => dlinea(x, y, [q[0], q[1]]) < q[2] + .4);
  /* hondo del andén desde el sardinel: hasta la fachada si está a menos de 15 m, o los 3 m de adoquín */
  const hondo = (E, s) => { const x = E.at(s)[0]; if (E === AS && x > 2238 && x < 2283) return [7.6, 0]; if ((E === AS && x > 2500 && x < 2652) || (E === AN && x > 2143 && x < 2182)) return [3, 0]; const o = K(E, s); for (let d = 1; d < 15; d += .5) { const p = E.pt(s, o - E.sg * d); if (enCasa(p[0], p[1])) return [d + .4, 1]; if (enOtra(p[0], p[1])) return [Math.min(3, Math.max(.6, d - .8)), 0]; } return [3, 0]; };
  for (const E of [AS, AN]) { const id = E === AS ? 'S' : 'N', sg = E.sg, SS = new Set(); for (let s = 0; s < E.L; s += 2) SS.add(+s.toFixed(2)); SS.add(+E.L.toFixed(2)); for (const b of A30.bocas) if (b.id[0] === id) for (const v of [b.s - b.hb, b.s + b.hb]) if (v > 0 && v < E.L) SS.add(+v.toFixed(2)); for (const a of ABIERTO) for (const x of a) if (x > E.A[0][0] && x < E.A[E.n - 1][0]) SS.add(+E.sx(x).toFixed(2));
    const S = [...SS].sort((a, b) => a - b).filter((s, i, L) => !i || s - L[i - 1] > .04), DP = S.map(s => hondo(E, s)); E.S = S; let ant = 1;
    for (let j = 0; j < S.length - 1; j++) { const s0 = S[j], s1 = S[j + 1], sc = (s0 + s1) / 2, x = E.at(sc)[0], k0 = K(E, s0), k1 = K(E, s1), d0 = Dv(E, s0), d1 = Dv(E, s1), m0 = Mi(E, s0), m1 = Mi(E, s1);
      cinta(E, 'asf', s0, s1, k0, d0 + sg * .17, k1, d1 + sg * .17, ZC, 12, null); { const p = E.pt(s0, d0 + sg * .17), q = E.pt(s1, d1 + sg * .17), r = E.pt(s1, m1), u = E.pt(s0, m0), V = [0, s0 / 7.2, 0, s1 / 7.2, 1, s1 / 7.2, 1, s0 / 7.2], B = bz('bus', p[0]); if (sg > 0) B.quad(at3(p, ZC), at3(q, ZC), at3(r, ZC), at3(u, ZC), V); else B.quad(at3(u, ZC), at3(r, ZC), at3(q, ZC), at3(p, ZC), V); }
      /* lado de las fachadas */
      const bo = dBoca(id + 'k', sc) < 0, [h0, f0] = DP[j], [h1, f1] = DP[j + 1], esq = dBoca(id + 'k', sc) < 2.4;
      if (bo) { cinta(E, 'asf', s0, s1, k0, k0 - sg * 3.4, k1, k1 - sg * 3.4, ZC + .045, 12, null); if (ant) testa(E, s0, k0, k0 - sg * h0, -.2, ZA, AMA); ant = 0; }
      else { if (!ant) testa(E, s0, k0, k0 - sg * h0, -.2, ZA, AMA); ant = 1; const cs = esq && ((s0 * .8) | 0) % 2 === 0 ? AMA : GRIS; cara(E, s0, s1, k0, k1, ZC - .03, ZA, cs); cinta(E, 'con', s0, s1, k0, k0 - sg * .18, k1, k1 - sg * .18, ZA, 3, cs);
        const a0 = Math.min(3, h0), a1 = Math.min(3, h1); cinta(E, 'ado', s0, s1, k0 - sg * .18, k0 - sg * a0, k1 - sg * .18, k1 - sg * a1, ZA, 2, null); if (h0 > 3 && h1 > 3) for (let u = 0, n = Math.ceil((Math.max(h0, h1) - 3) / 4); u < n; u++) cinta(E, f0 || f1 ? 'losa' : 'ado', s0, s1, k0 - sg * lerp(3, h0, u / n), k0 - sg * lerp(3, h0, (u + 1) / n), k1 - sg * lerp(3, h1, u / n), k1 - sg * lerp(3, h1, (u + 1) / n), ZA - .02, f0 || f1 ? 6 : 2, null); cara(E, s0, s1, k0 - sg * h0, k1 - sg * h1, -.4, ZA - (h0 > 3 ? .02 : 0), GRIS); }
      /* lado del Megabús, donde no hay separador angosto: al sur, el andén del parque; al norte, un cordón y el prado */
      const v = E === AS ? vano(sc) : null, p = E.pt(sc, (m0 + m1) / 2), junto = v ? v.w < HUECO : E === AN && en(p[0], p[1] - 3, 0) === 3; if (junto || abierto(x)) continue;
      const mega = E === AS && x > 2668 && x < 2735, bm = dBoca(id + 'm', sc) < 0; if (bm) { cinta(E, 'asf', s0, s1, m0, m0 + sg * 3.2, m1, m1 + sg * 3.2, ZC - .004, 12, null); continue; } const est = E === AS && x > 2735 && x < 2769, w = mega || est ? .2 : E === AS ? 2.9 : .2;
      cara(E, s0, s1, m0, m1, ZC - .03, ZA, GRIS); cinta(E, 'con', s0, s1, m0, m0 + sg * .2, m1, m1 + sg * .2, ZA, 3, GRIS); if (w > 1) { cinta(E, 'ado', s0, s1, m0 + sg * .2, m0 + sg * w, m1 + sg * .2, m1 + sg * w, ZA, 2, null); } cara(E, s0, s1, m0 + sg * w, m1 + sg * w, -.4, ZA, GRIS); }
    /* pintura: línea amarilla del carril del Megabús, trazos entre carriles y borde blanco junto al bordillo */
    const paro = s => { const x = E.at(s)[0]; return cebra(E, id === 'S' ? 's' : 'n', x, .8) || (id === 'S' && x > 2655 && x < 2667) || (x > 2391 && x < 2413.5) || (id === 'S' && x > 2843 && x < 2856); };
    for (let s = 1; s < E.L - 2; s += 2) { if (paro(s) || paro(s + 2)) continue; pinta(E, s, s + 2, u => Mi(E, u) - sg * .3, u => Mi(E, u) - sg * .42, AMA); pinta(E, s, s + 2, u => Dv(E, u) - sg * .34, u => Dv(E, u) - sg * .44, BLA); }
    for (let s = 6; s < E.L - 6; s += 8.5) { if (paro(s) || paro(s + 3)) continue; const c = u => (K(E, u) + Dv(E, u)) / 2; pinta(E, s, s + 3, u => c(u) - .06, u => c(u) + .06, BLA); }
    /* cebras */
    for (const [x, q, az] of CEBRAS) { if (!q.includes(id.toLowerCase())) continue; const s = E.sx(x), a = Math.min(K(E, s), Mi(E, s)), b = Math.max(K(E, s), Mi(E, s)); for (let o = a + .25, k = 0; o < b - .4; o += .55, k++) if (!(k & 1)) pinta(E, s - 1.7, s + 1.7, o, o + .55, BLA); else if (az) pinta(E, s - 1.7, s + 1.7, o, o + .55, AZU); }
    /* bordillo amarillo por bloques, cortado en los cruces */
    for (let s = 1.5; s < E.L - 3; s += 2.45) { if (paro(s) || paro(s + 2.1) || dBoca(id + 'm', s + 1) < 0) continue; const a = E.at(s), b = E.at(s + 2.15), pa = E.pt(s, Dv(E, s)), pb = E.pt(s + 2.15, Dv(E, s + 2.15)), dx = pb[0] - pa[0], dy = pb[1] - pa[1], l = Math.hypot(dx, dy), fr = F(pa, [dx / l, dy / l]), z = Math.min(gz(pa[0], pa[1]), gz(pb[0], pb[1])) + ZC - .02, v = .82 + R() * .2, c = R() < .12 ? rgb('#8b8778') : [AMA[0] * v, AMA[1] * v, AMA[2] * v]; const B = BL(pa); for (const o of [-1, 1]) B.quad(enF(fr, 0, o * .17, z), enF(fr, l, o * .17, z), enF(fr, l - .06, o * .11, z + .21), enF(fr, .06, o * .11, z + .21), null, c); B.quad(enF(fr, .06, -.11, z + .21), enF(fr, .06, .11, z + .21), enF(fr, l - .06, .11, z + .21), enF(fr, l - .06, -.11, z + .21), null, c); }
    /* SOLO BUS y flechas */
    const calco = (s, o, w, l, u0, u1, dir) => { const q = E.at(s), p = E.pt(s, o), tx = q[2] * dir, ty = q[3] * dir, e = (a, b) => at3([p[0] + tx * a + ty * b, p[1] + ty * a - tx * b], ZC + .02); bz('calco', p[0]).quad(e(-l / 2, -w / 2), e(-l / 2, w / 2), e(l / 2, w / 2), e(l / 2, -w / 2), [u0, 0, u1, 0, u1, 1, u0, 1]); }, dir = sg;
    for (const x of id === 'S' ? [2150, 2322, 2424, 2604, 2690, 2800, 2872] : [2546, 2440, 2380, 2300, 2170]) calco(E.sx(x), sg * E.DB(E.sx(x)), 2.3, 7, 0, .5, dir);
    for (const x of id === 'S' ? [2378, 2640, 2828] : [2424, 2146]) { const s = E.sx(x), a = K(E, s), b = Dv(E, s); for (const f of [.25, .75]) calco(s, lerp(a, b, f), 1.5, 4.4, .5, 1, dir); }
  }
  /* ── 2. separador de prado entre los dos carriles del Megabús, y el cruce de la calle 24, todo asfalto ── */
  { let pv = null, dd = null; const cierra = (v, c) => { const a = v.p, b = v.q; bz('con', a[0]).quad(at3(a, 0), at3(b, 0), at3(b, ZM), at3(a, ZM), null, c); };
    for (let s = 0; s <= AS.L; s += 2) { const v = vano(s); if (!v || v.w > HUECO) { if (pv && dd) cierra(pv, GRIS); pv = null; dd = null; continue; } const ab = abierto(v.p[0]);
      if (pv) { const q = [pv.p, v.p, v.q, pv.q], uv = (a, b, t) => [0, a / t, 0, b / t, v.w / t, b / t, pv.w / t, a / t]; if (ab || !dd) { bz('asf', v.p[0]).quad(...q.map(p => at3(p, ZC - .004)), uv(s - 2, s, 12)); if (dd) { cierra(pv, AMA); dd = false; } } else { const de = (a, b, w) => { const f = Math.min(.45, .2 / Math.max(.3, w)); return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; }, i0 = de(pv.p, pv.q, pv.w), i1 = de(v.p, v.q, v.w), j0 = de(pv.q, pv.p, pv.w), j1 = de(v.q, v.p, v.w), C = bz('con', v.p[0]);
        C.quad(at3(pv.p, ZC - .03), at3(v.p, ZC - .03), at3(v.p, ZM), at3(pv.p, ZM), null, GRIS); C.quad(at3(v.q, ZC - .03), at3(pv.q, ZC - .03), at3(pv.q, ZM), at3(v.q, ZM), null, GRIS); C.quad(at3(pv.p, ZM), at3(v.p, ZM), at3(i1, ZM), at3(i0, ZM), null, GRIS); C.quad(at3(j0, ZM), at3(j1, ZM), at3(v.q, ZM), at3(pv.q, ZM), null, GRIS); bz('pas', v.p[0]).quad(at3(i0, ZM - .03), at3(i1, ZM - .03), at3(j1, ZM - .03), at3(j0, ZM - .03), uv(s - 2, s, 5)); } }
      if (!ab && !dd) { cierra(v, AMA); dd = true; } pv = v; } }

  /* ── 3. fachadas ── */
  const Q = []; for (const f of A30.fac) for (const m of f.m) { const off = .14, h = W.bZ1[f.b] - f.z, zp = Math.min(gz(m.a[0], m.a[1]), gz(m.b[0], m.b[1])); if (h < 1.5) continue; const o = Object.assign({ col: f.c, i: m.i, main: m.main }, f.o), X = o.fx, P = X && (X.i === undefined || X.i === m.i) ? fachada(X, m.main || X.i === m.i) : (d, w, hh) => FAC[f.f](d, w, hh, o); Q.push({ p0: [m.a[0] + m.nx * off, m.a[1] + m.ny * off], p1: [m.b[0] + m.nx * off, m.b[1] + m.ny * off], z0: f.z, z1: W.bZ1[f.b], w: m.l, h, below: Math.max(.6, f.z - zp + .4), paint: P }); }
  const cartel = (p, d, w, z, h, paint, k) => { const a = [p[0] - d[0] * w / 2, p[1] - d[1] * w / 2], b = [p[0] + d[0] * w / 2, p[1] + d[1] * w / 2]; Q.push({ p0: a, p1: b, z0: z, z1: z + h, w, h, below: 0, paint, k: k || 1.6 }); };
  estaciones({ g, M, BL, F, bz, cartel, at3, R, GRIS, AMA, ACERO });
  mobiliario({ g, M, BL, F, bz, cartel, R, GRIS, AMA, NEG, ACERO, VERDE, at3 });

  /* ── 4. mural de la carrera 14, los locales de la 23 y su parqueadero ── */
  { const P = []; for (let s = AS.sx(2768); s < AS.sx(2836); s += 4) P.push(AS.pt(s, K(AS, s) - 4.4)); for (let k = 0; k < P.length - 1; k++) { const a = P[k], b = P[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], z = gz(a[0], a[1]), alto = k < 10 ? 2.7 : 1.1; caja(BL(a), F(a, d), 0, l, 0, .2, z - .8, z + alto + ZA, rgb('#7d7c72')); if (k % 5 === 0) { const n = Math.min(5, P.length - 1 - k), e = P[k + n], L = Math.hypot(e[0] - a[0], e[1] - a[1]), D = [(e[0] - a[0]) / L, (e[1] - a[1]) / L], nx = -D[1] * .06, ny = D[0] * .06; Q.push({ p0: [e[0] + nx, e[1] + ny], p1: [a[0] + nx, a[1] + ny], z0: z + ZA, z1: z + ZA + alto, w: L, h: alto, below: .3, paint: (q, w, h) => { q.f(0, -1, w, h + 1, k < 10 ? '#6f9a3c' : '#8d8a80'); for (let y = 0; y < h; y += .2) q.f(0, y, w, .02, 'rgba(0,0,0,.14)'); q.graf(w * .3, .1, w * .7, h - .3, 9); if (k < 5) { q.el(w * .16, h * .55, .75, .95, '#b98f7a'); q.el(w * .16 + .35, h * .6, .8, 1.1, '#2a2230'); q.el(w * .16 - .1, h * .5, .5, .75, '#c79c86'); q.f(w * .16 - .45, h * .5, .3, .08, '#1a1418'); } q.scr(0, 0, w, h * .8, 8); } }); } } }
  { const P = [[2505, 3005], [2511.5, 2994], [2519.3, 2981], [2529.5, 2964], [2535.5, 2954], [2531, 2953], [2530, 2958], [2505, 2961], [2504, 2962], [2507, 2991.5], [2500, 3003]]; drape(bz('losa', 2515), P, [], ZA - .12, (x, y) => [x / 6, y / 6], 4, gz);
    /* triángulo de jardín con su escultura */
    const T = [[2514.5, 2984], [2523, 2969.5], [2514, 2970.5]], c = centro(T); drape(bz('pas', 2515), T, [], ZA + .02, (x, y) => [x / 5, y / 5], 4, gz); for (let k = 0; k < 3; k++) { const a = T[k], b = T[(k + 1) % 3], l = Math.hypot(b[0] - a[0], b[1] - a[1]), z = gz(a[0], a[1]); caja(BL(a), F(a, [(b[0] - a[0]) / l, (b[1] - a[1]) / l]), .2, l - .2, -.45, .45, z, z + .85, rgb('#a9b22e')); caja(BL(a), F(a, [(b[0] - a[0]) / l, (b[1] - a[1]) / l]), 0, l, -.6, .6, z, z + .22, GRIS); }
    const z = gz(c[0], c[1]); caja(BL(c), F(c, [1, 0]), -.5, .5, -.5, .5, z, z + 1.2, rgb('#e4e2da')); for (const [u, h] of [[-.45, 4.4], [-.15, 5.4], [.15, 5], [.45, 3.8]]) { barra(BL(c), [c[0] + u, c[1], z + 1.2], [c[0] + u * 1.5 + .3, c[1], z + h], .06, rgb('#6f7478')); } for (let h = 1.7; h < 4; h += .5) barra(BL(c), [c[0] - .5, c[1], z + h], [c[0] + .8, c[1], z + h + .25], .04, rgb('#6f7478'));
    const E1 = [[2503.8, 2964], [2506.2, 2988.5]], E2 = [[2508, 2960.4], [2528.5, 2957.8]]; for (const [e, sd] of [[E1, 1], [E2, -1]]) { const l = Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]), d = [(e[1][0] - e[0][0]) / l, (e[1][1] - e[0][1]) / l], n = [d[1] * sd, -d[0] * sd], h = gz(e[0][0], e[0][1]);
      for (let u = 1.4, k = 0; u < l - 1; u += 2.65, k++) { const p = [e[0][0] + d[0] * u, e[0][1] + d[1] * u], a = [p[0] + n[0] * 2.4, p[1] + n[1] * 2.4], b = [p[0] + n[0] * 7, p[1] + n[1] * 7], w = [d[0] * .06, d[1] * .06]; if (en(b[0], b[1], 1)) continue; bz('pint', a[0]).quad(at3(a, ZA - .1), at3(b, ZA - .1), at3([b[0] + w[0], b[1] + w[1]], ZA - .1), at3([a[0] + w[0], a[1] + w[1]], ZA - .1), null, AMA); if (R() < .72) { const c2 = [p[0] + d[0] * 1.35 + n[0] * 4.8, p[1] + d[1] * 1.35 + n[1] * 4.8]; if (!en(c2[0], c2[1], 2.2)) poner(c2, [-n[0], -n[1]], gz(c2[0], c2[1]) + ZA - .1); } }
      /* alero corrido de lámina con sus postes */
      const z0 = h + ZA; for (let u = 0; u < l; u += 4.1) { const p = [e[0][0] + d[0] * u + n[0] * 2, e[0][1] + d[1] * u + n[1] * 2]; tubo(BL(p), p[0], p[1], gz(p[0], p[1]), z0 + 2.95, .09, .09, rgb('#d9d7cf'), 6); } const p = (u, o, zz) => [e[0][0] + d[0] * u + n[0] * o, e[0][1] + d[1] * u + n[1] * o, zz]; BL(p(0, 0, 0)).quad(p(0, 0, z0 + 3.05), p(l, 0, z0 + 3.05), p(l, 2.3, z0 + 2.9), p(0, 2.3, z0 + 2.9), null, rgb('#6a6d70')); }
    /* el volumen verde, más alto, que asoma detrás de los locales */
    for (const [p, d, l, w] of [[[2493.5, 2954], [.105, .994], 44, 5], [[2499, 2948.6], [.995, -.1], 26, 4.5]]) { const zz = gz(p[0], p[1]), f = F(p, d), q = A30.fac.find(x => x.f === 'locales'), t = q ? W.bZ1[q.b] : zz + 5; caja(BL(p), f, 0, l, -w / 2, w / 2, t - .4, t + 2.6, rgb('#8fb552')); BL(p).quad(enF(f, -.3, -w / 2 - .4, t + 2.5), enF(f, l + .3, -w / 2 - .4, t + 2.5), enF(f, l + .3, 0, t + 3.5), enF(f, -.3, 0, t + 3.5), null, rgb('#6d5f50')); BL(p).quad(enF(f, -.3, 0, t + 3.5), enF(f, l + .3, 0, t + 3.5), enF(f, l + .3, w / 2 + .4, t + 2.5), enF(f, -.3, w / 2 + .4, t + 2.5), null, rgb('#75675a')); } }

  /* ── 5. carros, motos y buses ── */
  let nc = 0; const pon = (p, d, z, o) => { if (enEstacion(p[0], p[1])) return; poner(p, d, z, o); nc++; };
  for (const E of [AS, AN]) for (const f of [.25, .74]) for (let s = 8 + R() * 14; s < E.L - 6; s += (R() < .4 ? 6.6 : 10 + R() * 30)) { const x = E.at(s)[0], id = E === AS ? 's' : 'n'; if (CEBRAS.some(c => c[1].includes(id) && Math.abs(c[0] - x) < 5) || (x > 2388 && x < 2416) || (id === 's' && x > 2652 && x < 2672)) continue; const q = E.at(s), o = lerp(K(E, s), Dv(E, s), f), p = E.pt(s, o); pon(p, [q[2] * E.sg, q[3] * E.sg], gz(p[0], p[1]) + ZC, { taxi: R() < .16 }); }
  /* de frente a los locales que tienen fondo para parquear */
  for (const E of [AS, AN]) for (let s = 6; s < E.L - 6; s += 2.75) { const [h, f] = hondo(E, s), id = E === AS ? 'Sk' : 'Nk'; if (!f || h < 8.4 || dBoca(id, s) < 2.6 || enOtra(...E.pt(s, K(E, s) - E.sg * (h - 3)))) continue; const o = K(E, s) - E.sg * (h - 3.2), q = E.at(s), p = E.pt(s, o), n = [q[3] * E.sg, -q[2] * E.sg]; const a = E.pt(s - 1.37, K(E, s) - E.sg * (h - .9)), b = E.pt(s - 1.37, K(E, s) - E.sg * (h - 5.4)), w = [q[2] * .1, q[3] * .1]; bz('pint', a[0]).quad(at3(a, ZA), at3(b, ZA), at3([b[0] + w[0], b[1] + w[1]], ZA), at3([a[0] + w[0], a[1] + w[1]], ZA), null, BLA); if (R() < .5 && !A30.jardin.some(j => Math.hypot(j[0] - p[0], j[1] - p[1]) < 2.8)) pon(p, n, gz(p[0], p[1]) + ZA); else if (R() < .35) for (const u of [-.7, .2, 1.1]) { const m = E.pt(s + u, o - E.sg * 1.4); moto(BL(m), F(m, n), gz(m[0], m[1]) + ZA, ['#b3261e', '#1b1c1e', '#2b4f9a', '#c9cbcc'][(R() * 4) | 0]); } }
  /* los buses quietos: en Mundo Libre se esconden y pasan los que andan (libre/megabus.js) */
  { const L = [[AS, 2694], [AS, 2585], [AS, 2362], [AN, 2452], [AN, 2212]].map(([E, x]) => { const s = E.sx(x), o = E.sg * E.DB(s); return parqueado(d => E.pt(s + d * E.sg, o), (x, y) => gz(x, y) + ZC + .02, { destino: E === AS ? 'CONDINA' : 'EL JARDÍN' }); }); A30.buses = { get visible() { return L[0].visible; }, set visible(v) { for (const b of L) b.visible = v; } }; }
  A30.carros = nc;

  /* ── 6. a la escena ── */
  const A = atlas(Q, 4096, 3072); A.mesh.name = 'avenida30-fachadas'; g.add(A.mesh); A30.escala = A.scale; A30.fachadas = Q.length; A30.canvas = A.canvas; TRK.nightMats = (TRK.nightMats || []).concat([A.mat]); A30.tri = Q.length * 2;
  for (const [k, b] of Z) { const mt = k.split('|')[0], m = b.mesh(M[mt], mt === 'obj', mt === 'obj' || mt === 'luz' || mt === 'cielo' || mt === 'roja' || mt === 'verde' ? 0 : mt === 'pint' ? 4 : mt === 'calco' ? 5 : 2); if (!m) continue; m.name = 'avenida30-' + mt; if (LEJOS[mt]) m.userData.lejos = LEJOS[mt]; m.geometry.computeBoundingSphere(); A30.tri += m.geometry.index.count / 3; G.scene.add(m); }
  G.scene.add(g); A30.group = g; A30.ready = true;
}

/* ───────── marquesinas: las dos de Terpel y la de Primax, con sus islas de surtidores, y el tótem ───────── */
function estaciones(X) {
  const { M, BL, F, bz, cartel, at3, R, GRIS, AMA } = X;
  const techo = (P, z, h, col, banda) => { const V = P.map(p => new THREE.Vector2(p[0], p[1])), T = THREE.ShapeUtils.triangulateShape(V, []), B = BL(P[0]), C = bz('cielo', P[0][0]), n = P.length; for (const f of T) { B.tri(...f.map(i => [P[i][0], P[i][1], z + h]), null, rgb('#9fa3a4')); C.tri(...f.map(i => [P[i][0], P[i][1], z])); } for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], q = (z0, z1, c) => B.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], null, rgb(c)); if (banda) { q(z, z + h * .42, banda); q(z + h * .42, z + h, col); } else q(z, z + h, col); } };
  const isla = (p, d, z, zt, c, cc) => { const f = F(p, d), B = BL(p); caja(B, f, -2.6, 2.6, -.65, .65, z - .2, z + .18, GRIS); caja(B, f, -2.62, 2.62, -.67, .67, z + .1, z + .16, AMA); caja(B, f, -.3, .3, -.3, .3, z, zt, rgb(cc)); for (const u of [-1.6, 1.6]) { caja(B, f, u - .4, u + .4, -.3, .3, z + .18, z + 2, rgb(c)); caja(B, f, u - .32, u + .32, -.32, .32, z + 1.15, z + 1.75, rgb('#1c1f22')); } };
  /* Terpel: explanada de concreto, dos cubiertas grises de cenefa roja, seto y tótem en cada esquina */
  { const P = [[2577.5, 2911], [2592, 2904], [2611, 2899.2], [2653, 2894.2], [2650.5, 2869], [2574.5, 2878.5], [2572.5, 2898]]; drape(bz('losa', 2610), P, [], ZA - .1, (x, y) => [x / 6, y / 6], 4, gz);
    for (const [Q, isl] of [[[[2618, 2882.5], [2648, 2879.5], [2649.5, 2890], [2619, 2893.5]], [[2626, 2887.5], [2641, 2885.8]]], [[[2577, 2889], [2608, 2885], [2613.5, 2890], [2608, 2896], [2583, 2898.5], [2576.5, 2897]], [[2585, 2893.5], [2600, 2891.3]]]]) { const z = gz(...centro(Q)) + .15; techo(Q, z + 4.9, 1.15, '#6f7376', '#c8302a'); for (const p of isl) { const zp = gz(p[0], p[1]) + ZA - .1; for (const o of [-3, 3]) isla([p[0] + .1 * o, p[1] + o * .8], [.993, -.117], zp, z + 4.9, '#c8302a', '#a9acac'); } }
    for (const p of [[2594.5, 2880.5], [2600.5, 2879.7]]) { const z = gz(p[0], p[1]) + .1; caja(BL(p), F(p, [.993, -.117]), -5, 5, -3, 3, z, z + 3.2, rgb('#c9c6bc')); }
    const totem = (p, d) => { const z = gz(p[0], p[1]) + ZA; caja(BL(p), F(p, d), -1, 1, -.22, .22, z - .3, z + 8.6, rgb('#e9e9e6')); for (const s of [1, -1]) cartel([p[0] + d[1] * .24 * s, p[1] - d[0] * .24 * s], [d[0] * s, d[1] * s], 2, z, 8.6, (q, w, h) => { q.f(0, 0, w, h, '#eceae6'); q.f(0, 0, .32, h, '#c8302a'); q.f(w - .32, 0, .32, 2.4, '#c8302a'); q.el(w / 2 + .1, 7.5, .62, .62, '#c8302a'); q.el(w / 2 + .2, 7.6, .4, .4, '#f0b62a'); q.t('terpel', w / 2 + .1, 6.35, .36, '#c8302a', { mw: 1.4, lit: '#ff6a5a' }); for (const [y, c] of [[5.3, '#c8302a'], [4.6, '#c8302a'], [3.9, '#26323a'], [3.2, '#26323a'], [2.5, '#26323a']]) { q.f(.4, y, w - .7, .55, c); } for (const [y, t] of [[5.57, 'gasol'], [4.87, 'Motos']]) q.t(t, w / 2 + .08, y, .24, '#fff'); for (const y of [4.17, 3.47, 2.77]) q.t('15.9' + ((y * 7) | 0) % 10, w / 2 + .1, y, .3, '#8dff9a', { lit: '#8dff9a' }); }); }; totem([2647.5, 2895.2], [.12, .993]); totem([2580.2, 2908.6], [.6, .8]);
    /* seto recortado, amarillo y rojizo, sobre su cordón */
    for (const [xa, xb] of [[2620, 2646], [2589, 2608]]) for (let s = AS.sx(xa); s < AS.sx(xb); s += 4.2) { const q = AS.at(s), p = AS.pt(s, K(AS, s) - 4.2), z = gz(p[0], p[1]) + ZA - .05; caja(BL(p), F(p, [q[2], q[3]]), 0, 4.2, -.85, .85, z - .3, z + .12, GRIS); caja(BL(p), F(p, [q[2], q[3]]), .3, 3.6, -.55, .55, z, z + .85, rgb(R() < .6 ? '#a8ac34' : '#6f5a34')); }
    { const s = AS.sx(2632.5), p = AS.pt(s, K(AS, s) - 3.9), z = gz(p[0], p[1]) + ZA; caja(BL(p), F(p, [1, 0]), -.28, .28, -.25, .25, z, z + 1.8, rgb('#c22a22')); caja(BL(p), F(p, [1, 0]), -.24, .24, -.27, .27, z + 1.25, z + 1.65, rgb('#e9e9e4')); }
    for (const [x, y, dx, dy] of [[2622, 2888.5, 1, -.1], [2637, 2882.5, 1, -.1], [2630.5, 2890.7, -1, .1], [2645, 2888, 1, -.1], [2592, 2897, 1, -.1], [2605, 2888, -1, .1], [2640, 2873.5, .1, 1], [2645, 2873, .1, 1]]) poner([x, y], [dx, dy], gz(x, y) + ZA - .1, { taxi: x === 2645 }); }
  /* Primax: una cubierta naranja, larga y plana, sobre columnas amarillas */
  { const Q = [[2143, 3103.4], [2180.5, 3097.6], [2182, 3106.5], [2144.4, 3112.6]], c = centro(Q), d = [.988, -.153], P = [[2140, 3101.2], [2184, 3094.6], [2186, 3108], [2146.5, 3118], [2143.2, 3110]]; drape(bz('losa', c[0]), P, [], ZA - .1, (x, y) => [x / 6, y / 6], 4, gz); const z = gz(c[0], c[1]) + .15; techo(Q, z + 4.7, 1.2, '#e2692f'); for (const u of [-13, -4.5, 4.5, 13]) { const p = [c[0] + d[0] * u, c[1] + d[1] * u]; isla(p, d, gz(p[0], p[1]) + ZA - .1, z + 4.7, '#e2692f', '#e6b32c'); }
    const n = [d[1], -d[0]], e = [2151 + n[0] * .1, 3102.1 + n[1] * .12]; cartel(e, d, 6.5, z + 4.75, 1.1, (q, w, h) => { q.f(0, 0, w, h, '#e2692f'); q.poly([[.1, .15], [1.5, .95], [.9, .95], [0, .4]], '#f4f1ea'); q.t('PRIMAX', w * .6, h / 2, .55, '#ffffff', { wt: '900', lit: '#ffe9d8' }); });
    const b = [c[0] + 1, c[1] + 9.5], zb = gz(b[0], b[1]); caja(BL(b), F(b, d), -12, 12, -2, 2.2, zb - .3, zb + 3.4, rgb('#c9c7bf')); cartel([b[0] + n[0] * 2.25, b[1] + n[1] * 2.25], d, 23.6, zb + .2, 3.1, (q, w, h) => { q.f(0, 0, w, h, '#8d8a82'); for (let x = .4; x < w - 3; x += 4) { q.g(x, 0, 3.4, 2.4, '#1b1a19', '#4a453c'); q.lit(x, 0, 3.4, 2.4, 'rgba(255,225,170,.6)'); q.f(x, 2.5, 3.4, .5, x % 3 < 1.5 ? '#c22a22' : '#e6b32c'); } }, 1); for (const u of [-9, 1, 9.5]) { const p = [c[0] + d[0] * u + n[0] * 2.6, c[1] + d[1] * u + n[1] * 2.6]; poner(p, [-d[0], -d[1]], gz(p[0], p[1]) + ZA - .1); } }
}

/* ───────── postes, cables, luminarias, semáforos, baranda y tótems del Megabús ───────── */
function mobiliario(X) {
  const { g, M, BL, F, bz, cartel, NEG, ACERO, VERDE, GRIS } = X, luces = [];
  const brazo = (p, z, d, h, r, c) => { const a = [p[0], p[1], z + h], b = [p[0] + d[0] * r, p[1] + d[1] * r, z + h + .55]; barra(BL(p), a, b, .045, c); const f = F([b[0], b[1]], d); caja(BL(p), f, -.15, .65, -.16, .16, b[2] - .03, b[2] + .09, c); const L = bz('luz', p[0]); L.quad(enF(f, -.05, -.12, b[2] - .04), enF(f, .55, -.12, b[2] - .04), enF(f, .55, .12, b[2] - .04), enF(f, -.05, .12, b[2] - .04)); luces.push([p[0] + d[0] * (r + 1.6), p[1] + d[1] * (r + 1.6), z]); };
  const lejosArbol = p => !A30.jardin.some(j => Math.hypot(j[0] - p[0], j[1] - p[1]) < 1.6);
  /* en el separador, postes verdes altos de dos brazos; donde las calzadas van apartadas, uno por la orilla */
  for (let s = 14; s < AS.L; s += 31) { let v = null, u = s; for (; u < s + 9; u += 1) { v = vano(u); if (v && v.w > 1 && v.w < HUECO && !abierto(v.p[0]) && lejosArbol([(v.p[0] + v.q[0]) / 2, (v.p[1] + v.q[1]) / 2])) break; v = null; }
    if (v) { const p = [(v.p[0] + v.q[0]) / 2, (v.p[1] + v.q[1]) / 2], z = gz(p[0], p[1]) + ZM - .05, q = AS.at(u), n = [-q[3], q[2]]; tubo(BL(p), p[0], p[1], z - .3, z + 9.2, .15, .08, VERDE, 8); brazo(p, z, n, 9, 2.1, VERDE); brazo(p, z, [-n[0], -n[1]], 9, 2.1, VERDE); continue; }
    const x = AS.at(s)[0]; if (abierto(x) || x < 2470) continue; const k = x > 2668 && x < 2735, id = k ? 'Sk' : 'Sm'; let t = s; while (t < s + 12 && dBoca(id, t) < 1.6) t += 1; const o = k ? K(AS, t) - .75 : Mi(AS, t) + (x > 2735 && x < 2770 ? 3.6 : 2.5), p = AS.pt(t, o), q = AS.at(t), n = k ? [-q[3], q[2]] : [q[3], -q[2]], z = gz(p[0], p[1]) + ZA; if (enEstacion(p[0], p[1])) continue; tubo(BL(p), p[0], p[1], z - .3, z + 8.4, .1, .07, ACERO, 7); brazo(p, z, n, 8.2, 1.9, ACERO); }
  for (let s = AN.sx(2490); s < AN.L; s += 30) { const p = AN.pt(s, K(AN, s) + .7), q = AN.at(s), z = gz(p[0], p[1]) + ZA; if (dBoca('Nk', s) < 1.5) continue; tubo(BL(p), p[0], p[1], z - .3, z + 8.4, .1, .07, ACERO, 7); brazo(p, z, [q[3], -q[2]], 8.2, 1.9, ACERO); }
  /* postes de la red con sus cables, por el costado sur de la calle 23 a la 27 y por el norte de la 23 a la 24 */
  const W3 = [], linea = (E, id, xa, xb, o) => { let a = null; for (let s = E.sx(xa); s <= E.sx(xb); s += 34) { let u = s; while (dBoca(id, u) < 1.2 && u < s + 14) u += 1; const p = E.pt(u, K(E, u) - E.sg * o), z = gz(p[0], p[1]) + ZA, q = E.at(u), n = [-q[3], q[2]], B = BL(p); tubo(B, p[0], p[1], z - .4, z + 10.4, .17, .11, [.55, .53, .49], 8); caja(B, F(p, n), -1, 1, -.05, .05, z + 9.7, z + 9.82, [.42, .4, .36]); caja(B, F(p, n), -.7, .7, -.05, .05, z + 8.6, z + 8.7, [.42, .4, .36]); if ((u | 0) % 3 === 0) tubo(B, p[0] + n[0] * .42, p[1] + n[1] * .42, z + 7.4, z + 8.2, .24, .24, [.5, .52, .54], 8);
    if (a) for (const [of, h] of [[-.95, 9.9], [0, 9.9], [.95, 9.9], [-.6, 8.75], [.6, 8.75], [.1, 7.1], [.2, 6.9], [.15, 6.6]]) for (let k = 0; k < 6; k++) for (const f of [k / 6, (k + 1) / 6]) W3.push(lerp(a.p[0] + a.n[0] * of, p[0] + n[0] * of, f), lerp(a.z, z, f) + h - 1.3 * 4 * f * (1 - f) * (h < 8 ? 1.15 : .8), -lerp(a.p[1] + a.n[1] * of, p[1] + n[1] * of, f)); a = { p, z, n }; } };
  linea(AS, 'Sk', 2140, 2478, .75); linea(AN, 'Nk', 2420, 2572, .75); { const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(W3, 3)); ge.computeBoundingSphere(); const l = hilos(ge, PROPS.mWire); l.matrixAutoUpdate = false; l.userData.lejos = 700; g.add(l); }
  /* semáforos: poste en el sardinel de fuera y ménsula sobre los dos carriles. sg: hacia dónde queda la luz a lo largo del eje */
  for (const [x, id, cara] of SEMAF) { const E = id === 's' ? AS : AN, s = E.sx(x), o0 = K(E, s) - E.sg * .7, o1 = lerp(K(E, s), Dv(E, s), .8), p = E.pt(s, o0), e = E.pt(s, o1), q = E.at(s), z = gz(p[0], p[1]) + ZA, d = [q[2] * cara, q[3] * cara], B = BL(p); tubo(B, p[0], p[1], z - .3, z + 6.1, .12, .09, ACERO, 8); barra(B, [p[0], p[1], z + 5.9], [e[0], e[1], z + 6.1], .06, ACERO); barra(B, [p[0], p[1], z + 5.3], [e[0], e[1], z + 5.95], .035, ACERO);
    for (const [c, h] of [[E.pt(s, lerp(o0, o1, .55)), 5], [e, 5.05], [E.pt(s, o0 + E.sg * .25), 2.5]]) { const f = F(c, d); caja(B, f, -.13, .13, -.18, .18, z + h, z + h + 1, NEG); const l = enF(f, .145, 0, 0); caraSem(l[0], l[1], [z + h + .8, z + h + .49, z + h + .18], d[0], d[1]); } }
  /* baranda negra del andén sobre el paso de la carrera 12 */
  { let a = null; for (let s = AS.sx(2239); s <= AS.sx(2283); s += 2) { const p = AS.pt(s, K(AS, s) - 7.4), z = gz(p[0], p[1]) + ZA; tubo(BL(p), p[0], p[1], z - .2, z + 1.15, .05, .05, NEG, 6); if (a) { for (const h of [.3, .55, .8, 1.1]) barra(BL(p), [a[0], a[1], a[2] + h], [p[0], p[1], z + h], h > 1 ? .035 : .02, NEG); } a = [p[0], p[1], z]; } }
  /* tótems del Megabús: Olaya, junto al parque, y Centenario, a la entrada de la calle 27 */
  const totem = (p, d, t) => { const z = gz(p[0], p[1]) + ZA; caja(BL(p), F(p, d), -.55, .55, -.16, .16, z - .3, z + 5.6, rgb('#dcdad0')); for (const s of [1, -1]) cartel([p[0] + d[1] * .18 * s, p[1] - d[0] * .18 * s], [d[0] * s, d[1] * s], 1.1, z, 5.6, (q, w, h) => { q.f(0, 0, w, h, '#dedcd2'); q.f(0, 0, w, 1, '#d2452f'); q.f(.06, 1.15, w - .12, .5, '#f0eee6'); q.poly([[w / 2, h - .15], [w / 2 + .3, h - .45], [w / 2, h - .75], [w / 2 - .3, h - .45]], '#c98a2e'); q.t('MEGABÚS', w / 2, h - .95, .13, '#5b5a54', { mw: .9 }); q.t(t, w / 2, h * .5, .3, '#4f8f6a', { rot: -Math.PI / 2, mw: 2.4 }); }, 2); };
  { const s = AS.sx(2666.8), p = AS.pt(s, Mi(AS, s) + 1.3), q = AS.at(s); totem(p, [q[3], -q[2]], 'OLAYA'); } { const v = vano(AS.sx(2137.5)); if (v) { const p = [(v.p[0] + v.q[0]) / 2, (v.p[1] + v.q[1]) / 2], q = AS.at(AS.sx(2137.5)); totem(p, [q[3], -q[2]], 'CENTENARIO CL 27'); } }
  /* tapas de alcantarilla y, de noche, el charco de luz de cada farola */
  for (const [E, x, f] of [[AS, 2712, .3], [AS, 2636, .7], [AS, 2560, .5], [AS, 2440, .3], [AS, 2340, .6], [AS, 2200, .4], [AN, 2520, .4], [AN, 2350, .6], [AN, 2240, .4]]) { const s = E.sx(x), p = E.pt(s, lerp(K(E, s), Dv(E, s), f)), z = gz(p[0], p[1]) + ZC + .012, B = bz('pint', p[0]); for (let k = 0; k < 14; k++) { const a = k / 14 * 6.2832, b = (k + 1) / 14 * 6.2832; B.tri([p[0], p[1], z], [p[0] + Math.cos(a) * .38, p[1] + Math.sin(a) * .38, z], [p[0] + Math.cos(b) * .38, p[1] + Math.sin(b) * .38, z], null, [.2, .2, .2]); } }
  { const tP = tex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, '#8a8a8a'); gr.addColorStop(1, '#000'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), mP = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: 0xfff0d2, emissiveMap: tP, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -25 }); mP.userData.night = .32; A30.charco = mP; TRK.nightMats = (TRK.nightMats || []).concat([mP]);
    const B = new Buf(); for (const [x, y] of luces) { const r = 9, p = (a, b) => [x + a * r, y + b * r, gz(x + a * r, y + b * r) + ZA + .05], n = 4; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = i / n * 2 - 1, b = j / n * 2 - 1, e = 2 / n; B.quad(p(a, b), p(a + e, b), p(a + e, b + e), p(a, b + e), [i / n, j / n, (i + 1) / n, j / n, (i + 1) / n, (j + 1) / n, i / n, (j + 1) / n]); } } const m = B.mesh(mP, false, 9); m.receiveShadow = false; m.name = 'avenida30-luz'; g.add(m); A30.luces = luces.length; }
}
