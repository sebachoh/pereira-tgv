/* Avenida Transversal 21 (Dosquebradas), de la calle 21 —donde termina la avenida La Pradera— a la glorieta de la carrera 21 y el puente
   sobre la quebrada La Víbora: doble calzada con separador arbolado, frentes de dos y tres pisos y la glorieta.

   De dónde sale cada cosa (transversal21data.js, de tools/transversal21.py):
   · fachadas, sardineles y separador, cada 5 m; árboles del separador; isla, calzada y puentes de la glorieta: medidos en la foto aérea;
   · las casas: plantas de OpenStreetMap, con los pisos que dan las cubiertas del IGAC 1:1.000. El mapa del juego traía aquí un potrero:
     las de atrás se suman a las casas genéricas de la ciudad (sumar) y las que dan a la avenida las levanta este módulo;
   · las cotas: las del IGAC, subidas de 1 a 2 m para empalmar con el relieve del juego, que tiene hoyos y lomos falsos (PERFIL).
   · de Street View (transversal21locales.js): 50 fachadas, la calzada de losas de concreto, las matas del separador, las farolas de
     brazo simple, la isla de solo césped, los tachones con delineadores y las barandas amarillas del puente.
   Estimado: las demás fachadas, linderos y anchos de las vistas, tamaños de las matas, sitio exacto de postes, carros y motos. */
import * as THREE from 'three';
import { clamp, lerp, hash2 } from '../util.js';
import { W, M as META, gz, CELL } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { mergeStatic } from './merge.js';
import { tex } from './landmarks.js';
import { box, cyl, beam, drape } from './victoria.js';
import { Obra, Mascara, rnd, hash, dentro, dlinea, bbox } from './bloques.js';
import { arbol } from './arboles.js';
import { Lienzo, PALO, auto } from './coomnes.js';
import { PRAD, kitCalle } from './pradera.js';
import { T21D as D } from './transversal21data.js';
import { VISTAS, CASA } from './transversal21locales.js';

export const T21 = { ready: false, listo: false, group: null, tri: 0, casas: 0, lotes: 0, locales: 0, carros: 0, arboles: 0, ocultos: 0 };
const sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const tabla = (T, s) => { if (s <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (s <= T[i][0]) return lerp(T[i - 1][1], T[i][1], (s - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); return T[T.length - 1][1]; };
const mez = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], cc = P => { let a = 0; for (let k = 0; k < P.length; k++) { const q = P[(k + 1) % P.length]; a += P[k][0] * q[1] - q[0] * P[k][1]; } return a > 0 ? P : P.slice().reverse(); };

/* ───────── la doble calzada: la avenida va casi derecha al norte, así que la abscisa es la propia y del mapa y el desvío, metros al
   occidente de la mitad del separador (costado 1: occidente, sube por mano izquierda la calzada que baja al sur; −1: oriente) ───────── */
const E = D.eje, Y0 = E[0][0], NE = E.length;
const col = (y, k) => { const f = clamp((y - Y0) / 5, 0, NE - 1.001), i = f | 0; return lerp(E[i][k], E[i + 1][k], f - i); };
const eje = y => (col(y, 3) + col(y, 4)) / 2, pt = (y, o) => [eje(y) - o, y];
const kS = (y, g) => Math.abs(eje(y) - col(y, g > 0 ? 2 : 5)), fS = (y, g) => Math.abs(eje(y) - col(y, g > 0 ? 1 : 6)), mS = y => (col(y, 4) - col(y, 3)) / 2;   /* sardinel, fachada y medio separador */
const YA = 4486, YB = 4886, ZC = .1, ZA = .26, ZM = .34, ZG = .15;   /* ZG: la glorieta, un poco más alta para tapar las puntas de las calles del juego */
const PERFIL = [[4474, 1442.3], [4490, 1442.3], [4530, 1441.6], [4590, 1440.6], [4650, 1439.1], [4705, 1437.7], [4760, 1436.9], [4800, 1436.5], [4860, 1435.7], [4895, 1435.4], [4940, 1435.4], [4955, 1435], [4972, 1434.8]];
const Pz = y => (tabla(PERFIL, y - 10) + 2 * tabla(PERFIL, y) + tabla(PERFIL, y + 10)) / 4;
T21.pt = pt; T21.Pz = Pz;

/* ───────── la glorieta y sus brazos ───────── */
const GC = [5131.5, 4921], RI = 12.4, RE = 22.3, circ = (r, n) => Array.from({ length: n }, (_, i) => [GC[0] + Math.cos(i / n * 6.2832) * r, GC[1] + Math.sin(i / n * 6.2832) * r]);
const ANILLO = circ(RE, 72), ISLA = circ(RI, 48);
const BRAZOS = {
  sur: cc([[5095, 4884], [5109.7, 4884], [5115.2, 4890.5], [5120.5, 4902], [5112, 4918], [5104.5, 4918], [5101.5, 4903], [5096.5, 4891.5]]),   /* la avenida entra y sale */
  cra21: cc([[5089, 4910], [5102.5, 4913.5], [5112, 4912], [5111, 4930], [5101, 4925], [5088, 4920.5]]),
  puente: cc([[5101, 4924.5], [5112, 4917], [5118, 4933], [5114.2, 4941], [5117, 4951], [5120.2, 4960], [5122.8, 4970.5], [5115, 4970.5], [5110, 4950], [5105.5, 4936.5]]),
  salida: cc([[5129.5, 4941], [5140, 4940.5], [5138.6, 4948], [5134, 4957], [5126.8, 4970.5], [5120.6, 4970.5], [5128.5, 4957.5], [5132.8, 4949]]),
  calle21: cc([[5103, 4473.5], [5121.6, 4473.5], [5120.6, 4487], [5104.2, 4487]]) };
const BRL = Object.values(BRAZOS), BRB = BRL.map(P => bbox(P, 0)), dGl = (x, y) => Math.hypot(x - GC[0], y - GC[1]);
/* lo que pavimenta este módulo: calzadas de la glorieta y sus brazos */
const enPiso = (x, y, m) => { const r = dGl(x, y); if (r < RE + m) return true; for (let k = 0; k < BRL.length; k++) { const b = BRB[k]; if (x > b[0] - m && x < b[2] + m && y > b[1] - m && y < b[3] + m && (dentro(x, y, BRL[k]) || (m > 0 && dlinea(x, y, BRL[k], true) < m))) return true; } return false; };
const enAvenida = (x, y) => { if (y < YA || y > YB) return false; const o = eje(y) - x; return o > 0 ? o < fS(y, 1) + .6 : -o < fS(y, -1) + .6; };

/* ───────── el suelo ───────── */
const VIBORA = [[5058, 4949], [5125, 4947], [5131, 4955], [5137, 4959], [5146, 4961], [5154, 4966]];   /* por donde el mapa del juego lleva la quebrada: su agua la tiende city.js */
const LAT = (y, x) => (x < eje(y) ? tabla([[4500, 5], [4524, 34]], y) : 32), FUN = (y, x) => (x < eje(y) ? tabla([[4500, 5], [4524, 34]], y) : 34);   /* junto a la esquina de La Pradera el suelo es el de pradera.js */
const PAD = { x0: 5030, y0: 4462, x1: 5190, y1: 4976 };
function peso(x, y) {
  if (y < 4895) { const d = Math.abs(x - eje(y)) - LAT(y, x), w = 1 - sm(d / FUN(y, x)); if (y < 4890 || w >= 1) return w * sm((y - 4466) / 10); }
  const dy = y > 4895 ? 0 : 4895 - y, a = Math.max(0, dGl(x, y) - 27), b = Math.max(0, dlinea(x, y, [[5104, 4895], [5108, 4930], [5118, 4965]], false) - 9 + dy); return (1 - sm(Math.min(a / 24, b / 14))) * (1 - sm((y - 4951) / 18));
}
/* el lecho de la quebrada bajo los puentes: 2,8 m más abajo */
const lecho = (x, y) => (x < 5086 || x > 5143 || y < 4936 || y > 4972 ? 0 : 2.8 * (1 - sm((dlinea(x, y, VIBORA, false) - 3.6) / 4.4)) * sm((x - 5088) / 8) * sm((5142 - x) / 5));
let sinPad = false;
const piso = (x, y, z) => { const w = peso(x, y); return w > 0 ? lerp(z, Pz(clamp(y, 4474, 4972)), w) : z; };
/* cota de la calzada: la del suelo sin el lecho de la quebrada (los puentes vuelan sobre él) */
const Zp = (x, y) => { sinPad = true; const z = gz(x, y); sinPad = false; return piso(x, y, z); };
export function padT21() {
  const top = (x, y, z) => (sinPad ? z : piso(x, y, z) - lecho(x, y));
  const pad = { ...PAD, top, cut: (x, y, z) => { const h = top(x, y, z); return enPiso(x, y, .5) || (enAvenida(x, y) && y > YA && y < YB) ? h - .36 : h - Math.min(.5, lecho(x, y)); }, calles: true };
  (W.pads = W.pads || []).push(pad); T21.pad = pad;
  /* suelo urbano donde van las casas que faltaban: el mapa lo tenía por potrero */
  const n = new Map(); for (const L of D.lotes) { let x = 0, y = 0; const m = (L.length - 1) / 2; for (let k = 1; k < L.length; k += 2) { x += L[k] / m; y += L[k + 1] / m; } const c = ((y / CELL) | 0) * W.lx + ((x / CELL) | 0); n.set(c, (n.get(c) || 0) + 1); }
  for (const f of D.frentes) { const y = (f[1] + f[2]) / 2, p = pt(y, f[0] * 14), c = ((p[1] / CELL) | 0) * W.lx + ((p[0] / CELL) | 0); n.set(c, (n.get(c) || 0) + 1); }
  if (W.LC) for (const [c, k] of n) if (k > 2 && W.LC[c] !== 2 && W.LC[c] !== 3) W.LC[c] = 2;
}

/* ───────── casas que dan a la avenida ───────── */
const FRENTES = VISTAS.slice(); for (const f of D.frentes) {   /* las casas vistas en la calle mandan; las del mapa se quedan con lo que ellas dejan libre */
  let T = [[f[1], f[2]]]; for (const v of VISTAS) if (v[0] === f[0]) T = T.flatMap(([a, b]) => (v[2] <= a || v[1] >= b ? [[a, b]] : [[a, v[1]], [v[2], b]])); if (f[0] > 0 && f[1] < 4500) continue;
  for (const [a, b] of T) if (b - a > 2.9) FRENTES.push([f[0], a, b, f[3], f[4]]); }
const CASAS = FRENTES.map((f, i) => { const [g, a, b, F, n] = f, o = f[5] || CASA(i, f, hash), oL = fS((a + b) / 2, g), ret = o.ret || 0; return Object.assign({ v: 1, bal: 0 }, o, { i, g, a, b, n, oL, ret, oU: oL + ret, F: oL + clamp(F, ret + 6, 26), vol: n > 1 && !ret ? .7 : 0 }); });
const HUECO = [[4400, 4489.5], [4546, 4568.5], [4616, 4638], [4673.6, 4681], [4703, 4711.5], [4729.5, 4738], [4790, 4801.5], [4884, 5000]];
const medio = y => { let d = 99; for (const h of HUECO) { if (y >= h[0] && y <= h[1]) return 0; d = Math.min(d, Math.abs(y - h[0]), Math.abs(y - h[1])); } return Math.sqrt(clamp(d / 1.6, 0, 1)); };
let BOCAS = { 1: [], [-1]: [] };
const boca = (y, g) => BOCAS[g].find(b => y > b[0] && y < b[1]);

/* ───────── suma edificios al mapa: el detalle de cerca y el volumen de lejos los pone el juego, como a los demás ───────── */
export function sumar(L) {
  const n0 = W.nb, n = n0 + L.length, m0 = W.bOff[n0], tot = m0 + L.reduce((a, q) => a + q.P.length, 0);
  const crece = (A, k) => { const N = new A.constructor(k); N.set(A); return N; };
  for (const k of ['bN', 'bKind', 'bSeed', 'bH', 'bCx', 'bCy', 'bZ0', 'bZ1', 'bR', 'bAttr', 'bRect', 'bRoofT', 'bHide', 'bAna', 'bFront', 'bParty', 'bFcls'].concat(W.bReal && W.bReal.length === n0 ? ['bReal'] : [])) W[k] = crece(W[k], n);
  W.bRGB = crece(W.bRGB, n * 3); W.bOff = crece(W.bOff, n + 1); W.V = crece(W.V, tot * 2); let vo = m0; const NC = W.lx * W.ly, cel = new Uint32Array(n);
  for (let c = 0; c < NC; c++) for (let k = W.bStart[c]; k < W.bStart[c + 1]; k++) cel[W.bIdx[k]] = c;
  L.forEach((q, j) => { const b = n0 + j, P = q.P, m = P.length; let cx = 0, cy = 0, z0 = 1e9, r = 0; for (const p of P) { cx += p[0] / m; cy += p[1] / m; z0 = Math.min(z0, gz(p[0], p[1])); } P.forEach((p, k) => { W.V[(vo + k) * 2] = p[0]; W.V[(vo + k) * 2 + 1] = p[1]; r = Math.max(r, Math.hypot(p[0] - cx, p[1] - cy)); });
    W.bN[b] = m; W.bOff[b] = vo; vo += m; W.bSeed[b] = (hash2(cx, cy) * 31) | 0; W.bH[b] = q.h; W.bCx[b] = cx; W.bCy[b] = cy; W.bR[b] = r; W.bZ0[b] = z0 - .4; W.bZ1[b] = Math.max(gz(cx, cy), z0) + q.h;
    if (m === 4) { const d = k => { const a = P[k], c = P[(k + 1) & 3]; return [c[0] - a[0], c[1] - a[1]]; }, u = d(0), v = d(1), s = d(2), eu = Math.hypot(...u), ev = Math.hypot(...v), es = Math.hypot(...s), sh = Math.min(eu, ev); if (sh > 2.6 && Math.max(eu, ev) < 30 && Math.abs(u[0] * v[0] + u[1] * v[1]) < eu * ev * .22 && Math.abs(eu - es) < eu * .25 + .6) { const st = Math.round((q.h - 1) / 3), rr = hash2(b * .731, W.bSeed[b] + 2.2); W.bRect[b] = 1; W.bRoofT[b] = st >= 3 ? 0 : st === 2 ? (rr < .6 ? 0 : rr < .82 ? 1 : 2) : rr < .38 ? 2 : rr < .78 ? 1 : 0; if (W.bRoofT[b] >= 2 && sh > 13) W.bRoofT[b] = 0; } }
    cel[b] = clamp((cy / CELL) | 0, 0, W.ly - 1) * W.lx + clamp((cx / CELL) | 0, 0, W.lx - 1); });
  W.bOff[n] = tot; const S = new Uint32Array(NC + 1); for (let b = 0; b < n; b++) S[cel[b] + 1]++; for (let c = 0; c < NC; c++) S[c + 1] += S[c];
  const I = new Uint32Array(n), f = S.slice(0, NC); for (let b = 0; b < n; b++) I[f[cel[b]]++] = b; W.bStart = S; W.bIdx = I; W.nb = n;
}

/* ───────── antes de levantar la ciudad ───────── */
export function prepT21() {
  if (!T21.pad || !W.ways || !W.bHide || !W.cellPT) return;
  const mia = (x, y) => enAvenida(x, y) || enPiso(x, y, .4), enCalz = (x, y) => enPiso(x, y, .6) || (y > YA && y < YB && x > col(y, 2) - .6 && x < col(y, 5) + .6), corr = (x, y) => mia(x, y) || enPiso(x, y, 2.2);
  const gancho = (Q, k, f) => { const pv = Q[k]; Q[k] = (x, y) => (pv && pv(x, y)) || f(x, y); }, otras = []; let mias = 0;
  for (const Q of W.ways) { const n = Q.length / 2; if (n < 2 || Q.rio || Q.cls === 3 || Q.cls === 4) continue; let den = 0, toca = 0, cerca = false;
    for (let k = 0; k < n; k++) { const x = Q[k * 2], y = Q[k * 2 + 1]; if (x > PAD.x0 && x < PAD.x1 && y > PAD.y0 && y < PAD.y1 + 4) cerca = true; if (enCalz(x, y)) den++; }
    if (!cerca) continue; for (let k = 1; k < n && !toca; k++) { const l = Math.hypot(Q[k * 2] - Q[k * 2 - 2], Q[k * 2 + 1] - Q[k * 2 - 1]), m = Math.ceil(l / 1.5); if (l > 400) continue; for (let u = 0; u <= m; u++) if (corr(lerp(Q[k * 2 - 2], Q[k * 2], u / m), lerp(Q[k * 2 - 1], Q[k * 2 + 1], u / m))) { toca = 1; break; } }
    if (!toca) continue;
    if (den === n) { Q.park = 1; mias++; if (Q.lift) Q.lift.fill(0); for (const k of ['sinAnden', 'sinPoste', 'sinFarola']) gancho(Q, k, () => true); continue; }
    otras.push(Q); for (const k of ['sinAnden', 'sinPoste', 'sinFarola']) gancho(Q, k, corr); gancho(Q, 'sinCalzada', mia); { const pv = Q.sinAndenSeg; Q.sinAndenSeg = (a, b, c, d) => !!(pv && pv(a, b, c, d)) || corr(a, b) || corr(c, d); }
    if (Q.lift && Q.cls <= 2) for (let k = 0; k < n; k++) if (enPiso(Q[k * 2], Q[k * 2 + 1], 3)) Q.lift[k] = 0; }
  T21.vias = mias; T21.otras = otras; if (mias < 5) return;
  if (W.junc) for (const J of W.junc) if (enCalz(J.x, J.y)) { J.sinAnden = true; J.plano = true; J.lift = -10; }
  { const pv = W.sinSenal; W.sinSenal = (x, y) => (pv && pv(x, y)) || corr(x, y); } { const pv = W.sinPretil; W.sinPretil = (x, y) => (pv && pv(x, y)) || enPiso(x, y, 3); }
  /* las bocacalles: por donde cada calle corta la línea de fachadas */
  for (const g of [1, -1]) { const B = []; for (const Q of otras) { if (Q.cls > 2 && Q.cls !== 6) continue; for (let k = 1; k < Q.length / 2; k++) { const a = [Q[k * 2 - 2], Q[k * 2 - 1]], b = [Q[k * 2], Q[k * 2 + 1]], f = p => (eje(p[1]) - p[0]) * g - fS(p[1], g), u = f(a), v = f(b); if (u * v > 0 || Math.min(a[1], b[1]) < YA - 10 || Math.max(a[1], b[1]) > YB + 14 || Math.abs(a[0] - 5107) > 90 && Math.abs(b[0] - 5107) > 90) continue; const t = u / (u - v), y = lerp(a[1], b[1], t), l = Math.hypot(b[0] - a[0], b[1] - a[1]), cs = Math.max(.5, Math.abs(b[0] - a[0]) / l), h = (Q.hw + .7) / cs; if (y > YA && y < YB) B.push([y - h, y + h]); } }
    B.sort((a, b) => a[0] - b[0]); const R = []; for (const b of B) { const u = R[R.length - 1]; if (u && b[0] < u[1] + 1) u[1] = Math.max(u[1], b[1]); else R.push(b); }
    /* la calle cabe entre las dos casas de esquina */
    for (const r of R) { const m = (r[0] + r[1]) / 2; for (const c of CASAS) if (c.g === g) { if (c.a < m && c.b > m) continue; if (c.b <= m && c.b > r[0]) r[0] = c.b; if (c.a >= m && c.a < r[1]) r[1] = c.a; } } BOCAS[g] = R; }
  T21.bocas = BOCAS;
  /* edificios genéricos que estorban y casas que faltan */
  const enFrente = (x, y, m) => { for (const c of CASAS) if (y > c.a - m && y < c.b + m) { const o = (eje(y) - x) * c.g; if (o > c.oU - 1 && o < c.F + m) return true; } return false; };
  for (let b = 0; b < W.nb; b++) if (!W.bHide[b]) { const x = W.bCx[b], y = W.bCy[b]; if (x > 5030 && x < 5190 && y > 4470 && y < 4975 && (mia(x, y) || enFrente(x, y, .5))) { W.bHide[b] = 1; T21.ocultos++; } }
  const VEC = []; for (let b = 0; b < W.nb; b++) if (W.bCx[b] > 4860 && W.bCx[b] < 5390 && W.bCy[b] > 4360 && W.bCy[b] < 4940) VEC.push(b);
  const L = []; for (const q of D.lotes) { const P = []; let cx = 0, cy = 0; for (let k = 1; k < q.length; k += 2) { P.push([q[k], q[k + 1]]); cx += q[k]; cy += q[k + 1]; } cx /= P.length; cy /= P.length; const r = Math.max(...P.map(p => Math.hypot(p[0] - cx, p[1] - cy)));
    if (enFrente(cx, cy, 0) || mia(cx, cy) || VEC.some(b => Math.hypot(W.bCx[b] - cx, W.bCy[b] - cy) < (W.bR[b] + r) * .62)) continue; const s = PRAD.st && PRAD.st(cx, cy, 40); if (s && s[0] > 0 && s[0] < 900 && Math.abs(s[1]) < 30) continue;
    if (P.some(p => enAvenida(p[0], p[1]) || enPiso(p[0], p[1], 0))) continue; L.push({ P, h: q[0] }); }
  sumar(L); T21.lotes = L.length;
  /* Torre Milano: el IGAC le mide unos 26 m; el mapa la traía de 13 */
  for (let b = 0; b < W.nb; b++) if (!W.bHide[b] && Math.hypot(W.bCx[b] - 5093, W.bCy[b] - 5378) < 9 && W.bR[b] > 11) { W.bZ1[b] += 26 - W.bH[b]; W.bH[b] = 26; T21.torre = b; break; }
  { const m = new Mascara(5000, 4470, 5200, 4980, 2); m.linea([[5110, 4474], [5108, 4640], [5104, 4780], [5102, 4886]], 13); m.poli(ANILLO, 3); for (const P of BRL) m.poli(P, 2.5); for (const c of CASAS) m.poli([pt(c.a, c.g * c.oU), pt(c.b, c.g * c.oU), pt(c.b, c.g * c.F), pt(c.a, c.g * c.F)], 1); m.aplica(); }
  if (META.labels) { const L2 = META.labels; for (const [n, x, y] of [['Avenida Transversal 21', 5106, 4690]]) if (!L2.some(l => l[0] === n)) L2.push([n, x, y, 2]); }
  siembra(); T21.listo = true;
}
/* el separador: arecas en macolla, cayenos, adelfas y setos, como se ve en la calle; donde la foto aérea muestra copas hay macolla o
   arbusto grande. [y, especie, alto] */
const MED = [[4506, 'arbusto', 1.6], [4520, 'arbusto', 1.5], [4527, 'flor', 1.5], [4532, 'flor', 2], [4537, 'arbusto', 1.3], [4543, 'flor', 1.4], [4572, 'arbusto', 1.6], [4582, 'flor', 2], [4594, 'arbusto', 1.6], [4598.5, 'flor', 2.4], [4604, 'arbusto', 1.4], [4643, 'flor', 1.6], [4651, 'plumosa', 7.5], [4652, 'plumosa', 6.5], [4650, 'plumosa', 6], [4663.5, 'plumosa', 6], [4665, 'plumosa', 6.6], [4666, 'plumosa', 5.6], [4669, 'arbusto', 1.8], [4671, 'flor', 1.6], [4674, 'plumosa', 5], [4685, 'plumosa', 5], [4689, 'arbusto', 1.7], [4693, 'plumosa', 5.4], [4697, 'arbusto', 1.6], [4701, 'flor', 1.4], [4714, 'plumosa', 4.8], [4718, 'arbusto', 1.6], [4722, 'plumosa', 5.2], [4726, 'flor', 1.6], [4745, 'arbusto', 1.8], [4750, 'plumosa', 5.6], [4755, 'arbusto', 1.6], [4769, 'flor', 1.8], [4772, 'flor', 2], [4783, 'plumosa', 5.5], [4812, 'plumosa', 5.5], [4822, 'flor', 1.5], [4835, 'plumosa', 6], [4841, 'plumosa', 6.4], [4844, 'plumosa', 5.6], [4846, 'arbusto', 1.8], [4848.5, 'duranta', 1.7], [4851, 'arbusto', 1.6], [4853.5, 'flor', 1.7], [4857, 'duranta', 1.4], [4863, 'plumosa', 5.6], [4868, 'arbusto', 1.7]];
function siembra() {
  const R = rnd(2121); let n = 0; const planta = (x, y, h, esp, z) => { x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; const key = Math.round(x * 2) + '_' + Math.round(y * 2); W.forceTree = W.forceTree || new Map(); if (W.forceTree.has(key)) return; const ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); W.forceTree.set(key, { sp: 0, h, m3: 1 }); arbol(x, y, h, esp, z === undefined ? null : { z }); n++; };
  for (const [y, e, h] of MED) planta(eje(y), y, h, e, Pz(y) + ZM - .06);
  for (let y = 4492; y < 4882; y += 3.4) if (medio(y) === 1 && R() < .35) planta(eje(y) + (R() - .5) * .8, y + R(), .5 + R() * .5, ['duranta', 'arbusto', 'mata', 'flor'][(R() * 4) | 0], Pz(y) + ZM - .06);
  /* guaduas y árboles en las orillas de la quebrada (la isla de la glorieta es solo césped) */
  for (const [x, y, h, e] of [[5120.5, 4954, 4, 'platano'], [5124, 4960, 6, 'guadua'], [5143, 4952, 11, 'guadua'], [5146, 4957, 12, 'guadua'], [5141, 4964, 11, 'guadua'], [5099, 4941, 9, 'guadua'], [5095, 4945, 10, 'guadua'], [5101, 4957, 8, 'guadua'], [5097, 4903, 5, 'almendro'], [5099.5, 4908, 4.5, 'mango']]) planta(x, y, h, e);
  T21.arboles = n;
}

/* ───────── los avisos ───────── */
function rotulos() {
  const L = new Lienzo(1024, 2048), vistos = new Set(); for (const c of CASAS) for (const l of c.ro ? c.L.concat({ r: c.ro }) : c.L) { const r = l.r; if (!r || vistos.has(r[0])) continue; vistos.add(r[0]); const w = r[3] || 3.4, h = .72;
    L.add(r[0], w, h, 84, P => { for (const [k, noche] of [[P.c, 0], [P.e, 1]]) { k.fillStyle = r[1]; k.fillRect(0, 0, w * P.sx, h * P.sy); k.fillStyle = r[2]; k.textAlign = 'center'; k.textBaseline = 'middle'; let px = h * .62 * P.sy; k.font = '800 ' + px + 'px ' + PALO; const m = k.measureText(r[0]).width; if (m > w * .92 * P.sx) { px *= w * .92 * P.sx / m; k.font = '800 ' + px + 'px ' + PALO; } k.fillText(r[0], P.X(w / 2), P.Y(h * .48)); if (noche) { k.fillStyle = 'rgba(0,0,0,.35)'; k.fillRect(0, 0, w * P.sx, h * P.sy); } } }); }
  T21.rotulos = vistos.size; return L;
}

/* ───────── la obra ───────── */
export function buildT21() {
  if (!T21.listo || T21.ready) return;
  const O = new Obra('transversal21'), R = rnd(4021), { M, K, mK } = kitCalle(), Z = rotulos(), mZ = Z.mat(.8); mZ.vertexColors = true; TRK.nightMats = (TRK.nightMats || []).concat([mZ]);
  const suel = m => O.buf(m, false, 2), Ba = suel(M.asf), Bc = suel(M.cal), Bn = suel(M.and), Bv = suel(M.pas), Bk = suel(M.con), Bp = O.buf(M.pint, false, 3), Bm = O.buf(M.mur), Bl = O.buf(M.liso, false), Bj = O.buf(M.reja, false), Bt = O.buf(M.teja), Bf = O.buf(M.fib), Bx = O.buf(M.lona), Bw = O.buf(mK, false), Bs = O.buf(mZ, false), Bd = O.buf(M.lad), Bpi = O.buf(M.pie);
  const GRIS = C('#c9c7be'), AMA = C('#e3b21c'), BLA = C('#ecece6'), NEGRO = C('#17181a'), ASF = null, B3 = [1, 1, 1], GR2 = [.52, .5, .47], LUCES = [], U1 = [0, 0, 1, 0, 1, 1, 0, 1];
  const p3 = (y, o, dz) => { const p = pt(y, o); return [p[0], p[1], Pz(y) + dz]; }, uvS = (B, a, b, c, d, t, cl) => B.quad(a, b, c, d, [a[0] / t, a[1] / t, b[0] / t, b[1] / t, c[0] / t, c[1] / t, d[0] / t, d[1] / t], cl);
  const banda = (B, y0, y1, a, b, dz, t, c, a1, b1) => { if (a1 === undefined) { a1 = a; b1 = b; } if (a > b) { [a, b] = [b, a]; [a1, b1] = [b1, a1]; } uvS(B, p3(y0, a, dz), p3(y1, a1, dz), p3(y1, b1, dz), p3(y0, b, dz), t, c); };
  const cara = (y0, y1, o, zA, zB, c, o1) => { if (o1 === undefined) o1 = o; Bk.quad(p3(y0, o, zA), p3(y1, o1, zA), p3(y1, o1, zB), p3(y0, o, zB), [y0 / 3, 0, y1 / 3, 0, y1 / 3, .1, y0 / 3, .1], c); };
  const testa = (y, a, b, zA, zB, c) => Bk.quad(p3(y, a, zA), p3(y, b, zA), p3(y, b, zB), p3(y, a, zB), [0, 0, .6, 0, .6, .1, 0, .1], c);
  const pinta = (y0, y1, o0, o1, c) => { const n = Math.max(1, Math.ceil((y1 - y0) / 5)); for (let i = 0; i < n; i++) { const a = lerp(y0, y1, i / n), b = lerp(y0, y1, (i + 1) / n), f = v => (typeof v === 'function' ? v : () => v); banda(Bp, a, b, f(o0)(a), f(o1)(a), ZC + .016, 2, c, f(o0)(b), f(o1)(b)); } };

  /* ── 1. calzadas, separador y andenes ── */
  let SS = [YA, YB]; for (let y = YA; y < YB; y += 5) SS.push(y); for (const g of [1, -1]) for (const b of BOCAS[g]) SS.push(b[0], b[1]); for (const c of CASAS) SS.push(c.a, c.b); for (const h of HUECO) for (const d of [0, .4, 1.6]) SS.push(h[0] - d, h[1] + d);
  SS = SS.filter(s => s >= YA && s <= YB).sort((a, b) => a - b); { const T = [SS[0]]; for (const s of SS) if (s - T[T.length - 1] > .12) T.push(s); SS = T; }
  const casaEn = (y, g) => CASAS.find(c => c.g === g && y > c.a - .05 && y < c.b + .05), ab = { 1: false, [-1]: false };
  for (let j = 0; j < SS.length - 1; j++) { const s0 = SS[j], s1 = SS[j + 1], sc = (s0 + s1) / 2, h0 = medio(s0) * mS(s0), h1 = medio(s1) * mS(s1);
    if (h0 <= 0 && h1 <= 0) banda(Bc, s0, s1, -kS(s0, -1), kS(s0, 1), ZC, 8, ASF, -kS(s1, -1), kS(s1, 1));
    else { for (const g of [1, -1]) { banda(Bc, s0, s1, g * h0, g * kS(s0, g), ZC, 8, ASF, g * h1, g * kS(s1, g)); cara(s0, s1, g * h0, ZC - .02, ZM, GRIS, g * h1); banda(Bk, s0, s1, g * Math.max(0, h0 - .16), g * h0, ZM, 3, GRIS, g * Math.max(0, h1 - .16), g * h1); }
      banda(Bv, s0, s1, -Math.max(0, h0 - .16), Math.max(0, h0 - .16), ZM - .04, 3, null, -Math.max(0, h1 - .16), Math.max(0, h1 - .16)); }
    for (const g of [1, -1]) { const e0 = kS(s0, g), e1 = kS(s1, g), f0 = fS(s0, g), f1 = fS(s1, g), b = !!boca(sc, g), c = casaEn(sc, g), v = c ? c.ret + c.vol : 0;
      if (b !== ab[g]) { testa(s0, g * e0, g * (f0 + 1), ZC - .05, ZA, AMA); ab[g] = b; }
      if (b) { banda(Bc, s0, s1, g * e0, g * (f0 + 1.2), ZC, 8, ASF, g * e1, g * (f1 + 1.2)); continue; }
      cara(s0, s1, g * e0, ZC - .02, ZA, GRIS, g * e1); banda(Bk, s0, s1, g * e0, g * (e0 + .16), ZA, 3, GRIS, g * e1, g * (e1 + .16)); const x = c ? v + .02 : 1.6;
      banda(Bn, s0, s1, g * (e0 + .16), g * (f0 + x), ZA, 2.4, sc > 4768 && g > 0 ? C('#d79a7c') : null, g * (e1 + .16), g * (f1 + x)); if (!c) cara(s0, s1, g * (f0 + x), ZA - .7, ZA, GRIS, g * (f1 + x)); } }
  /* cebras y borde del separador (la calzada de concreto no lleva trazos de carril) */
  for (let y = 4490; y < 4884; y += 5) if (medio(y) === 1 && medio(y + 5) === 1) for (const g of [1, -1]) pinta(y, y + 5, t => g * (mS(t) + .18), t => g * (mS(t) + .28), AMA);
  const cebra = (y, g) => { for (let o = (medio(y) ? mS(y) : 0) + .5; o < kS(y, g) - .6; o += 1) pinta(y - 1.4, y + 1.4, g * o, g * (o + .5), BLA); };
  cebra(4859, 1); cebra(4859, -1); cebra(4492, 1); cebra(4492, -1);

  /* ── 2. la glorieta: calzada, isla, cuñas, andenes y puentes ── */
  const zP = (x, y) => Zp(x, y), uvT = t => (x, y) => [x / t, y / t], P3 = (x, y, dz) => [x, y, Zp(x, y) + dz];
  drape(Ba, cc(ANILLO), [ISLA], ZG, uvT(12), 5, zP); for (const P of BRL) drape(P === BRAZOS.calle21 ? Bc : Ba, P, [], P === BRAZOS.calle21 ? ZC : ZG, uvT(P === BRAZOS.calle21 ? 8 : 12), 5, zP);
  const ruedo = (P, h, dent, Bq, cl) => { const n = P.length, cx = P.reduce((a, p) => a + p[0], 0) / n, cy = P.reduce((a, p) => a + p[1], 0) / n, Q = P.map(p => { const l = Math.hypot(p[0] - cx, p[1] - cy); return [lerp(p[0], cx, .28 / l), lerp(p[1], cy, .28 / l)]; }); for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], c = Q[(k + 1) % n], d = Q[k], cq = GRIS; Bk.quad(P3(...a, ZC - .1), P3(...b, ZC - .1), P3(...b, h), P3(...a, h), [0, 0, 1, 0, 1, .1, 0, .1], cq); Bk.quad(P3(...a, h), P3(...b, h), P3(...c, h), P3(...d, h), U1, cq); } drape(Bq, cc(Q), [], h - .03, uvT(4), 5, (x, y) => zP(x, y) + (dent ? dent * sm(1 - dGl(x, y) / RI) : 0), cl); };
  ruedo(ISLA, .42, .35, Bv); ruedo(cc([[5104.4, 4885.5], [5106.6, 4886], [5111.6, 4895.4], [5107.6, 4903]]), .32, 0, Bv);
  /* andenes: por cada borde de calzada que no da a otra calzada ni a una calle del juego; sobre la quebrada, pretil */
  const enCalle = (x, y) => { for (const Q of T21.otras) { if (Q.cls > 2) continue; for (let k = 1; k < Q.length / 2; k++) { const ax = Q[k * 2 - 2], ay = Q[k * 2 - 1], dx = Q[k * 2] - ax, dy = Q[k * 2 + 1] - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); if (Math.hypot(ax + dx * t - x, ay + dy * t - y) < Q.hw + .3) return true; } } return false; };
  for (const [P, ancho] of [[cc(ANILLO), 1.9]].concat(Object.entries(BRAZOS).map(([k, P]) => [P, k === 'calle21' ? 1.3 : 1.7]))) { const n = P.length; for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(l / 1.6)), arco = P.length > 40, nm = q => arco ? [(q[0] - GC[0]) / RE, (q[1] - GC[1]) / RE] : [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
      for (let i = 0; i < m; i++) { const u = [lerp(a[0], b[0], i / m), lerp(a[1], b[1], i / m)], v = [lerp(a[0], b[0], (i + 1) / m), lerp(a[1], b[1], (i + 1) / m)], c = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2], N = nm(c), nu = nm(u), nv = nm(v), f = (q, w, d) => [q[0] + w[0] * d, q[1] + w[1] * d];
        const o = f(c, N, .5), o2 = f(c, N, ancho); if (enPiso(o[0], o[1], 0) || enAvenida(o[0], o[1]) || enCalle(o[0], o[1]) || o[1] > 4970.4 || (o[1] < 4886 && o[1] > 4490) || o[1] < 4473.6 || (o[1] < 4488 && o[0] < 5104.4)) continue;
        const vuela = Math.max(lecho(o[0], o[1]), lecho(o2[0], o2[1])) > .5;
        if (vuela && N[0] > -.6) { const q0 = f(u, nu, .15), q1 = f(v, nv, .15); Bk.quad(P3(...u, ZG - .05), P3(...v, ZG - .05), P3(...v, .35), P3(...u, .35), [0, 0, .5, 0, .5, .1, 0, .1], GRIS); Bk.quad(P3(...u, .35), P3(...v, .35), P3(...f(v, nv, .3), .35), P3(...f(u, nu, .3), .35), U1, GRIS); Bk.quad(P3(...f(u, nu, .3), .35), P3(...f(v, nv, .3), .35), P3(...f(v, nv, .3), -1), P3(...f(u, nu, .3), -1), [0, .5, .6, .5, .6, 0, 0, 0], GRIS); cyl(O.parts, q0, Zp(...q0) + .3, .055, .055, .95, M.amar, 6, false); for (const h of [.65, .95, 1.22]) beam(O.parts, P3(...q0, h), P3(...q1, h), .07, .07, M.amar, false); continue; }
        if (vuela) { const e = [f(u, nu, .28), f(v, nv, .28)]; for (const [p, q] of [[u, v], e]) Bk.quad(P3(...p, -1), P3(...q, -1), P3(...q, 1), P3(...p, 1), [0, 0, .6, 0, .6, .7, 0, .7], GRIS); Bk.quad(P3(...u, 1), P3(...v, 1), P3(...e[1], 1), P3(...e[0], 1), U1, BLA); continue; }
        const w = enCalle(o2[0], o2[1]) || enPiso(o2[0], o2[1], 0) ? .5 : ancho, u2 = f(u, nu, w), v2 = f(v, nv, w); Bk.quad(P3(...u, ZC - .05), P3(...v, ZC - .05), P3(...v, ZA), P3(...u, ZA), [0, 0, .5, 0, .5, .1, 0, .1], GRIS); uvS(Bn, P3(...u, ZA), P3(...v, ZA), P3(...v2, ZA), P3(...u2, ZA), 2.4, null); Bk.quad(P3(...u2, ZA), P3(...v2, ZA), P3(...v2, -.5), P3(...u2, -.5), [0, .2, .5, .2, .5, 0, 0, 0], GRIS); } } }
  /* las losas de los puentes por debajo: tapan la vista del cajón */
  for (const P of [BRAZOS.puente, BRAZOS.salida]) drape(Bk, P.filter(p => p[1] > 4930), [], -.9, uvT(3), 6, zP);
  /* separadores postizos de la entrada norte: hiladas de tachones blancos con delineadores de franjas amarillas y negras */
  for (const L of [[[5113.5, 4962], [5109.2, 4943], [5106.6, 4929]], [[5114.7, 4962], [5110.6, 4943], [5108.4, 4931]]]) for (let k = 1, d = .4; k < L.length; k++) { const a = L[k - 1], b = L[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (; d < l; d += 1.7) { const p = [a[0] + u[0] * d, a[1] + u[1] * d], z = Zp(...p) + ZG; box(O.parts, p, z, 1.2, .22, .14, u, O.M.blanco, false); if (((d / 1.7) | 0) % 2 === 0) for (let i = 0; i < 4; i++) cyl(O.parts, [p[0] + u[0] * .85, p[1] + u[1] * .85], z + i * .2, .06, .055, .2, i & 1 ? M.negro : M.amar, 6, false); } d -= l; }
  for (const [r, c] of [[17.3, BLA]]) for (let k = 0; k < 40; k++) { const a0 = k / 40 * 6.283, a1 = a0 + .075, q = (a, d) => P3(GC[0] + Math.cos(a) * (r + d), GC[1] + Math.sin(a) * (r + d), ZG + .018); Bp.quad(q(a0, -.07), q(a0, .07), q(a1, .07), q(a1, -.07), U1, c); }

  /* ── 3. las casas ── */
  const H1 = 3, HP = 2.7;
  /* lo propio de cada casa: antejardín con reja, techo de lámina, remate de ladrillo, aleritos, terraza cubierta, mesas y aviso de fachada */
  function detalle(c, k) { const { q3, pano, caja, reja, of, og, z0, zt, Lc, iz, dg, g } = k, oL = c.oL;
    if (c.ret) { const cm = C(c.mc || '#b9b2a4'), h = c.hm || .5, cr = c.cer ? C(c.cer) : NEGRO, hc = c.hc || 0; const pil = Math.max(2, Math.round(Lc / 3.4)); if (c.hm) caja(.05, Lc - .05, oL, oL + .16, z0 - .4, z0 + h, cm);
      else for (let i = 0; i < pil; i++) { const a = Lc * i / pil, b = Lc * (i + 1) / pil, por = i === 0 || hash(c.i + i) < .3; if (!por) caja(a, b, oL, oL + .14, z0 - .4, z0 + h, cm); if (hc) reja(a, b, oL + .07, oL + .07, z0 + (por ? .04 : h), por ? hc + .1 : Math.max(.4, hc - h), cr); if (hc) caja(a, a + .26, oL - .04, oL + .22, z0 - .4, z0 + hc + .1, cm); }
      if (hc) for (const x of [0, Lc]) reja(x, x, oL, og, z0 + .04, Math.min(hc, 1.6), cr);
      if (c.tl) { const cl = C(c.tl); Bf.quad(q3(-.05, oL - .25, z0 + 2.45), q3(Lc + .05, oL - .25, z0 + 2.45), q3(Lc + .05, og, z0 + 2.85), q3(-.05, og, z0 + 2.85), [0, 0, Lc / 1.6, 0, Lc / 1.6, 1.6, 0, 1.6], cl.map(v => v * 1.6)); } }
    if (c.rl) { pano(Bd, 0, Lc, of - .03, zt - .15, zt + .78, null, C('#b0664a')); }
    if (c.al && c.n > 1) { const m = Math.max(1, Math.round(Lc / 3.3)); for (let i = 0; i < m; i++) { const x = Lc * (i + .5) / m, z = z0 + H1 + 2.5; Bl.quad(q3(x - 1.25, of - .6, z - .28), q3(x + 1.25, of - .6, z - .28), q3(x + 1.25, of, z), q3(x - 1.25, of, z), U1, C('#3a3a38')); } }
    if (c.ter) { const z = zt + 2.2, x1 = Lc, F1 = Math.min(c.F, of + 9); for (const x of [.15, Lc - .15]) for (const o of [of + .15, F1 - .2]) { const p = q3(x, o, zt); cyl(O.parts, [p[0], p[1]], zt, .05, .05, 2.3, M.galv, 6, false); } Bf.quad(q3(-.4, of - .9, z), q3(x1 / 2, of - .9, z + .9), q3(x1 / 2, F1, z + .9), q3(-.4, F1, z), [0, 0, 2, 0, 2, 6, 0, 6], [1.3, 1.3, 1.3]); Bf.quad(q3(x1 / 2, of - .9, z + .9), q3(x1 + .4, of - .9, z), q3(x1 + .4, F1, z), q3(x1 / 2, F1, z + .9), [0, 0, 2, 0, 2, 6, 0, 6], [1.3, 1.3, 1.3]); }
    if (c.ter2) reja(.05, Lc - .05, of + .08, of + .08, zt + .7, .9, C('#5a4038'));
    if (c.ro) { const [aw, ah] = Z.m[c.ro[0]], za = z0 + 2.7, a = Math.min(aw, Lc - .4) / 2, x = Lc * .4 + .2; caja(x - a + .2, x + a, og - .16, og - .02, za, za + ah, C(c.ro[1])); pano(Bs, x - a + .2, x + a, og - .175, za, za + ah, Z.uv(c.ro[0]), B3); }
    if (c.L.some(l => l.me)) for (let i = 0; i < 3; i++) { const p = q3(1 + i * 2, og - .75, z0), z = z0; cyl(O.parts, [p[0], p[1]], z, .03, .03, .72, M.negro, 6, false); cyl(O.parts, [p[0], p[1]], z + .72, .36, .36, .04, M.negro, 12, false); for (const d of [-.62, .62]) box(O.parts, [p[0], p[1] + d], z, .4, .4, .45, [1, 0], M.negro, false); if (i < 2) { cyl(O.parts, [p[0], p[1]], z + .7, .03, .03, 1.6, M.galv, 6, false); cyl(O.parts, [p[0], p[1]], z + 2.1, 1.25, .05, .4, O.M.blanco, 8); } } }
  for (const c of CASAS) { const { g, a, b, n } = c, ym = (a + b) / 2, z0 = Pz(ym) + ZA + .02, iz = g > 0 ? a : b, dg = g, Lc = b - a, of = c.oU, og = of + c.vol, fa = eje(a) - g * fS(a, g), fb = eje(b) - g * fS(b, g), q3 = (x, o, z) => { const y = iz + dg * x; return [lerp(fa, fb, (y - a) / Lc) - g * (o - c.oL), y, z]; };
    const pano = (B, x0, x1, o, za, zb, uv, cl) => B.quad(q3(x0, o, za), q3(x1, o, za), q3(x1, o, zb), q3(x0, o, zb), uv || [x0 / 2, za / 2, x1 / 2, za / 2, x1 / 2, zb / 2, x0 / 2, zb / 2], cl), lat = (B, x, oa, ob, za, zb, cl) => B.quad(q3(x, oa, za), q3(x, ob, za), q3(x, ob, zb), q3(x, oa, zb), [oa / 2, za / 2, ob / 2, za / 2, ob / 2, zb / 2, oa / 2, zb / 2], cl);
    const caja = (x0, x1, oa, ob, za, zb, cl) => { pano(Bl, x0, x1, oa, za, zb, U1, cl); lat(Bl, x0, oa, ob, za, zb, cl); lat(Bl, x1, oa, ob, za, zb, cl); for (const z of [za, zb]) Bl.quad(q3(x0, oa, z), q3(x1, oa, z), q3(x1, ob, z), q3(x0, ob, z), U1, z === za ? cl.map(v => v * .7) : cl); };
    const reja = (x0, x1, oa, ob, za, h, cl) => { const l = Math.abs(x1 - x0) + Math.abs(ob - oa); Bj.quad(q3(x0, oa, za), q3(x1, ob, za), q3(x1, ob, za + h), q3(x0, oa, za + h), [0, 0, l, 0, l, 1, 0, 1], cl || NEGRO); };
    const cU = C(c.c), cG = C(c.z || c.c), Bu = c.m === 'lad' ? Bd : c.m === 'pie' ? Bpi : Bm, cT = c.lt ? C(c.lt) : hash(c.i * 5.1) < .45 ? C('#a8674f') : GR2, Bq = !c.lt && hash(c.i * 5.1) < .45 ? Bd : Bm, zt = z0 + H1 + (n - 1) * HP + (n === 1 ? .2 : 0), rem = c.a_;
    T21.casas++;
    pano(c.z ? Bm : Bu, 0, Lc, og, z0 - .7, n > 1 ? z0 + H1 : zt, null, cG); if (n > 1) { pano(Bu, 0, Lc, of, z0 + H1 - .35, zt, null, cU); Bm.quad(q3(0, of, z0 + H1 - .35), q3(Lc, of, z0 + H1 - .35), q3(Lc, og, z0 + H1 - .35), q3(0, og, z0 + H1 - .35), U1, cG.map(v => v * .8)); }
    if (c.zoc) pano(Bl, 0, Lc, og - .012, z0 - .3, z0 + .7, null, C(c.zoc));
    const esq = [boca(a - 2, g), boca(b + 2, g)]; [[0, g > 0 ? esq[0] : esq[1]], [Lc, g > 0 ? esq[1] : esq[0]]].forEach(([x, q]) => { lat(q ? Bu : Bq, x, og, c.F, z0 - 1.6, z0 + H1, q ? cU : cT); lat(q ? Bu : Bq, x, n > 1 ? of : og, c.F, z0 + H1 - (n > 1 ? .35 : 0), zt, q ? cU : cT);
      if (q) for (let k = 0; k < n; k++) for (let o = og + 1.6; o < c.F - 2; o += 3.6) { const e = x + (x ? .02 : -.02), za = z0 + (k ? H1 + (k - 1) * HP + .85 : .9), t = k || hash(o + c.i) < .5 ? 'wnrcw'[c.v] + (hash(o * 3 + k) < .4 ? 1 : 0) : 've'; Bw.quad(q3(e, o, za), q3(e, o + 2, za), q3(e, o + 2, za + 1.3), q3(e, o, za + 1.3), K.uv(t), B3); } });
    detalle(c, { q3, pano, lat, caja, reja, of, og, z0, zt, Lc, cU, iz, dg, g });
    Bm.quad(q3(Lc, c.F, z0 - 1.6), q3(0, c.F, z0 - 1.6), q3(0, c.F, zt), q3(Lc, c.F, zt), [0, 0, Lc / 2, 0, Lc / 2, 3, 0, 3], mez(cU, GR2, .5));
    /* cubierta: plancha con pretil, o teja que cae hacia la calle o hacia el patio */
    if (rem === 'p') { Bf.quad(q3(0, of, zt - .04), q3(Lc, of, zt - .04), q3(Lc, c.F, zt - .04), q3(0, c.F, zt - .04), [0, 0, .1, 0, .1, .1, 0, .1], C('#b8b4aa')); caja(0, Lc, of, of + .15, zt - .05, zt + .75, cU); for (const x of [0, Lc]) lat(Bq, x, of, c.F, zt - .05, zt + .75, cT); lat(Bq, 0, c.F, c.F, zt, zt, cT); if (!c.ter && !c.ter2 && hash(c.i * 2.7) < .5) { const x = Lc * .3 + hash(c.i) * 2, o = c.F - 3; cyl(O.parts, pt(iz + dg * x, g * o), zt + .9, .6, .55, 1.1, M.negro, 10); caja(x - .7, x + .7, o - .7, o + .7, zt - .05, zt + .9, C('#b9b2a4')); } }
    else { const Br = rem === 't' && !c.tc ? Bt : Bf, cC = c.tc ? C(c.tc).map(v => v * 1.5) : null, rise = Math.min(1.9, (c.F - of) * .13), oC = lerp(of, c.F, .5), W2 = (oC - of) / 1.6, L2 = Lc / 1.6; Br.quad(q3(-.05, of - .55, zt - .1), q3(Lc + .05, of - .55, zt - .1), q3(Lc + .05, oC, zt + rise), q3(-.05, oC, zt + rise), [0, 0, L2, 0, L2, W2, 0, W2], cC); Br.quad(q3(Lc + .05, c.F + .3, zt - .05), q3(-.05, c.F + .3, zt - .05), q3(-.05, oC, zt + rise), q3(Lc + .05, oC, zt + rise), [0, 0, L2, 0, L2, W2, 0, W2], cC); for (const x of [0, Lc]) Bq.tri(q3(x, of, zt - .05), q3(x, c.F, zt - .05), q3(x, oC, zt + rise), [0, 0, 5, 0, 2.5, 1], cT); }
    /* pisos altos: ventanas y balcones */
    const m = Math.max(1, Math.round(Lc / (c.v === 4 ? 3.9 : 3.3))); for (let k = 1; k < n; k++) { const zp = z0 + H1 + (k - 1) * HP; if (c.fr) pano(Bl, 0, Lc, of - .015, zp - .3, zp - .05, null, C(c.fr));
      for (let i = 0; i < m; i++) { const xc = Lc * (i + .5) / m, w = Math.min(Lc / m - .5, 2.2), bal = c.bal && (c.bal > 1 || i === 0 || i === m - 1) && w > 1.6, lz = hash(c.i * 7 + i * 3 + k * 11) < .45 ? 1 : 0;
        if (bal) { pano(Bw, xc - 1.25, xc + 1.25, of - .02, zp + .02, zp + 2.12, K.uv('b' + lz), B3); caja(xc - 1.4, xc + 1.4, of - .75, of, zp - .14, zp + .04, mez(cU, GR2, .3)); const cr = c.i & 1 ? NEGRO : BLA; reja(xc - 1.37, xc + 1.37, of - .72, of - .72, zp + .02, .95, cr); reja(xc - 1.37, xc - 1.37, of, of - .72, zp + .02, .95, cr); reja(xc + 1.37, xc + 1.37, of - .72, of, zp + .02, .95, cr); }
        else { pano(Bw, xc - w / 2, xc + w / 2, of - .02, zp + .85, zp + 2.2, K.uv((c.v === 4 ? 'g' : 'wnrcw'[c.v]) + lz), B3); caja(xc - w / 2 - .08, xc + w / 2 + .08, of - .12, of, zp + .76, zp + .85, mez(cU, [.4, .38, .35], .3)); } } }
    /* el primer piso: locales, garajes, puertas */
    let x = 0; const W0 = c.L.reduce((q, l) => q + l.w, 0), LL = c.L; for (const l of LL) { const w = l.w * Lc / W0, xa = x + .14, xb = x + w - .14, xm = x + w / 2; x += w; T21.locales++; const t = l.t, tin = l.c ? C(l.c) : B3;
      if (t === 've') { const v = Math.min(xb - xa, 2.2) / 2; pano(Bw, xm - v, xm + v, og - .02, z0 + .85, z0 + 2.2, K.uv('ve'), B3); } else if (t === 'pu') { const v = Math.min(xb - xa, 1.1) / 2; pano(Bw, xm - v, xm + v, og - .02, z0 + .02, z0 + 2.2, K.uv('pu'), tin); } else if (t !== 'mu') pano(Bw, xa, xb, og - .02, z0 + .02, z0 + 2.4, K.uv(t), tin);
      if (l.r) { const [aw, ah] = Z.m[l.r[0]], s = Math.min(1, ((l.ancho ? Lc : w) - .1) / aw), xm = l.ancho ? Lc / 2 : xa - .14 + w / 2, za = z0 + 2.52, oy = (n > 1 ? of : og) - (c.bal && n > 1 ? .78 : .02), hw = aw * s / 2; caja(xm - hw, xm + hw, oy - .12, oy, za, za + ah * s, C(l.r[1]).map(v => v * .8)); pano(Bs, xm - hw, xm + hw, oy - .135, za, za + ah * s, Z.uv(l.r[0]), B3); }
      if (l.to && kS(ym, g) < of - 1) { const cl = C(l.to), sal = Math.min(1.25, og - kS(ym, g) - .3); Bx.quad(q3(xa, og - sal, z0 + 2.15), q3(xb, og - sal, z0 + 2.15), q3(xb, og, z0 + 2.55), q3(xa, og, z0 + 2.55), [xa, 0, xb, 0, xb, 1, xa, 1], cl); pano(Bx, xa, xb, og - sal, z0 + 1.93, z0 + 2.15, [xa, 0, xb, 0, xb, .2, xa, .2], cl); }
      if ((t.startsWith('ab') || t.startsWith('vi')) && hash(c.i + xm) < .6) { const p = pt(iz + dg * xm, g * (og - 1)); LUCES.push([p[0], p[1], z0, 3]); } } }

  /* ── 4. farolas del separador de brazo simple y postes de energía con cables ── */
  const cabezal = (p, z, d) => { box(O.parts, p, z + .05, .3, .8, .12, d, M.galv, false); box(O.parts, p, z, .22, .62, .05, d, O.M.luz, false); }, NS = [0, 1];
  let np0 = 0; for (let y = 4499; y < 4884; y += 25) { let s = y; while (medio(s) < 1 && s < y + 22) s += 1.5; if (medio(s) < 1) continue; const p = pt(s, 0), z = Pz(s) + ZM; cyl(O.parts, p, z - .1, .12, .07, 9, M.galv, 8); for (const g of [np0++ & 1 ? 1 : -1]) { const e = pt(s, g * 2.1); beam(O.parts, [p[0], p[1], z + 8.5], [e[0], e[1], z + 9], .08, .08, M.galv, false); cabezal(pt(s, g * 2.4), z + 8.9, NS); const l = pt(s, g * 4); LUCES.push([l[0], l[1], Pz(s) + ZC, 9]); } }
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + .25, u = [Math.cos(a), Math.sin(a)], p = [GC[0] + u[0] * 11.6, GC[1] + u[1] * 11.6], z = Zp(p[0], p[1]) + .4, e = [p[0] + u[0] * 2.4, p[1] + u[1] * 2.4]; cyl(O.parts, p, z - .1, .12, .07, 9, M.galv, 8); beam(O.parts, [p[0], p[1], z + 8.6], [e[0], e[1], z + 9.1], .08, .08, M.galv, false); cabezal(e, z + 9, [-u[1], u[0]]); LUCES.push([GC[0] + u[0] * 16.5, GC[1] + u[1] * 16.5, z - .3, 9]); }
  const cinta = (a, b, caida, gr) => { let pv = a; for (let i = 1; i <= 5; i++) { const t = i / 5, q = [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t) - caida * 4 * t * (1 - t)]; Bl.quad([pv[0], pv[1], pv[2] - gr], [q[0], q[1], q[2] - gr], [q[0], q[1], q[2] + gr], [pv[0], pv[1], pv[2] + gr], U1, NEGRO); pv = q; } };
  let np = 0; for (const g of [1, -1]) { let ant = null; for (let s0 = g > 0 ? 4494 : 4505; s0 < 4884; s0 += 30) { let s = s0; while (boca(s - .8, g) || boca(s + .8, g)) s++; const p = pt(s, g * (kS(s, g) + .42)), z = Pz(s) + ZA; cyl(O.parts, p, z - .2, .17, .12, 10.2, M.poste, 8); box(O.parts, p, z + 9.4, 1.6, .09, .1, [1, 0], O.M.madera, false); if (np++ % 4 === 1) { cyl(O.parts, [p[0] + g * .4, p[1]], z + 7.6, .25, .25, .8, M.galv, 10); }
    const cab = [[-.7, 9.55, .012], [0, 9.6, .012], [.7, 9.55, .012], [.16, 7.4, .03], [.16, 6.95, .035], [.16, 6.5, .022]].map(([v, h, gr]) => [p[0] + g * v, p[1], z + h, gr]); if (ant) cab.forEach((q, i) => cinta(ant[i], q, .35 + i * .08, q[3])); ant = cab; } }

  /* ── 5. carros y motos ── */
  let nc = 0, nm = 0; const libre = (y, g) => !BOCAS[g].some(b => y > b[0] - 5 && y < b[1] + 5) && !HUECO.some(h => y > h[0] - 5 && y < h[1] + 5) && Math.abs(y - 4859) > 5;
  const moto = (y, o, cl) => { const p = pt(y, o), z = Pz(y) + ZC, P = (u, v, w) => [p[0] + u, p[1] + v, z + w], cj = (u0, u1, w, za, zb, c) => { const e = [[u0, -w], [u1, -w], [u1, w], [u0, w]]; for (let i = 0; i < 4; i++) { const a = e[i], b = e[(i + 1) & 3]; Bl.quad(P(...a, za), P(...b, za), P(...b, zb), P(...a, zb), U1, c); } Bl.quad(...e.map(a => P(...a, zb)), U1, c); };
    for (const u of [-.62, .62]) for (let i = 0; i < 8; i++) { const a0 = i / 8 * 6.283, a1 = (i + 1) / 8 * 6.283; Bl.tri(P(u, 0, .3), P(u + Math.cos(a0) * .3, 0, .3 + Math.sin(a0) * .3), P(u + Math.cos(a1) * .3, 0, .3 + Math.sin(a1) * .3), null, NEGRO); } cj(-.45, .4, .11, .35, .62, C('#33363a')); cj(-.05, .42, .14, .6, .86, cl); cj(-.7, 0, .12, .66, .78, NEGRO); cj(-.85, -.55, .1, .55, .68, cl); cj(.36, .46, .05, .5, .98, C('#6a6e72')); cj(.33, .4, .32, .94, .99, NEGRO); nm++; };
  const CM = ['#b02a24', '#1f2226', '#2a4a8a', '#c8c8c4', '#26282c', '#8a1f1c'].map(C);
  for (const g of [1, -1]) for (let y = 4500; y < 4880; y += 6.4) { if (!libre(y, g)) continue; const k = R(); if (k < .34) { auto(O, M, pt(y + R() * .5, g * (kS(y, g) - 1.05)), [0, -g], (R() * 7) | 0, Pz(y) + ZC); nc++; } else if (k < .52) for (let i = 0; i < 3; i++) moto(y - 1.2 + i * 1.1, g * (kS(y, g) - .95), CM[(R() * 6) | 0]); }
  for (const [y, g] of [[4536, 1], [4577, -1], [4660, 1], [4717, -1], [4765, 1], [4826, -1], [4874, 1]]) { auto(O, M, pt(y, g * (mS(y) + 1.5)), [0, -g], y === 4660 ? 7 : (R() * 7) | 0, Pz(y) + ZC); nc++; }
  for (const [a, r, k] of [[.9, 19.6, 1], [2.6, 15.2, 7], [5.2, 19.4, 3]]) { const p = [GC[0] + Math.cos(a) * r, GC[1] + Math.sin(a) * r]; auto(O, M, p, [-Math.sin(a), Math.cos(a)], k, Zp(p[0], p[1]) + ZG); nc++; }

  /* ── 6. de noche ── */
  { const tP = tex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, '#8a8a8a'); gr.addColorStop(1, '#000'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), mP = new THREE.MeshLambertMaterial({ color: 0, emissive: 0xffe6bc, emissiveMap: tP, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); mP.userData.night = .26;
    const pg = new THREE.Group(); for (const q of LUCES) { const m = new THREE.Mesh(new THREE.CircleGeometry(q[3], 14).rotateX(-Math.PI / 2), mP); m.position.set(q[0], q[2] + .2, -q[1]); pg.add(m); } const pm = mergeStatic(pg); pm.traverse(o => { if (o.isMesh) { o.renderOrder = 9; o.castShadow = false; o.receiveShadow = false; } }); O.extra.push(pm); TRK.nightMats.push(mP); }
  const gr = O.fin(); G.scene.add(gr); T21.group = gr; T21.tri = O.tri; T21.carros = nc; T21.motos = nm; let k = 0; gr.traverse(o => { if (o.isMesh) k++; }); T21.mallas = k; T21.ready = true;
}
