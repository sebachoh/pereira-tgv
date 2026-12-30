/* ───────── Universidad Católica de Pereira ─────────
   El campus de la vega del Consota, al sur de la avenida de las Américas: la portada blanca, el carril que baja al puente, el
   corredor cubierto, el parqueadero, la plazoleta con las letras, los bloques Aletheia, Humanitas, Kabai, Dabar y Buena Nueva,
   la biblioteca, los quioscos, las canchas y el guadual que lo rodea todo.
   El suelo, el río y los barrios de alrededor están en ucpsuelo.js; los bloques, en ucpbloques.js; los datos, en ucpdata.js
   (tools/ucp.py). Plantas, cotas de cubierta y relieve: IGAC, cartografía 1:1.000 de Pereira. Calles y canchas: © OpenStreetMap.
   Fachadas y colores: fotos de la universidad y Street View (portada, 2019-2026).
   Aproximado: el reparto de ventanas y las fachadas que no salen en las fotos, los muebles, y cada árbol y cada guadua. */
import * as THREE from 'three';
import { clamp, lerp, vnoise, hash2 } from '../util.js';
import { M as META } from '../world.js';
import { G } from './scene.js';
import { drape } from './victoria.js';
import { Obra, cancha, caja, dentro, dlinea, rnd } from './bloques.js';
import { arbol } from './arboles.js';
import { copas } from './matecana.js';
import { kit } from './plazasol.js';
import { TRK } from './trackgfx.js';
import { Lienzo } from './coomnes.js';
import { poner } from './carros.js';
import { SUU, LANE, enMascara, sueloUcp as zs, aplanaU, enRio, prepSuelo, buildSuelo } from './ucpsuelo.js';
import { Z0, K, corrido, materiales, obra, pano, caras, mesa, aletheia, velero, salonOval, medios, buenaNueva, humanitas, posgrado, biblioteca } from './ucpbloques.js';
import { UCP_DATA as D } from './ucpdata.js';

export const UCP = { listo: false, ready: false, group: null, tri: 0, arboles: 0, guaduas: 0, monte: 0, casas: 0, carros: 0 };

/* ───────── trazado ───────── */
const LOTE = [[-645, 2514], [-604, 2499], [-600, 2452], [-566, 2440], [-562, 2418], [-536, 2388], [-524, 2378], [-484, 2372], [-478.5, 2384], [-478.5, 2408], [-484, 2446], [-503, 2482], [-494, 2520], [-496, 2554], [-504, 2578], [-545, 2584], [-598, 2592], [-624, 2584], [-624, 2556], [-637, 2540]];
const FUT = D.canchas[0][1], SIN = D.canchas[1][1], ARE = D.canchas[2][1], MUL = D.canchas[3][1];
const ANILLO = [[-685, 2665], [-706, 2643], [-735, 2613], [-737, 2606], [-734, 2599], [-723, 2589], [-708, 2576], [-696, 2565], [-684, 2552], [-671, 2540], [-663, 2533], [-655, 2533], [-649, 2535], [-634, 2549], [-627, 2556], [-625, 2561], [-627, 2566], [-636, 2575], [-648, 2587], [-662, 2600], [-674, 2612], [-686, 2625], [-685, 2665]];
const CALLES = [[[-671, 2540], [-636, 2575]], [[-684, 2552], [-648, 2587]], [[-696, 2565], [-662, 2600]], [[-708, 2576], [-674, 2612]], [[-723, 2589], [-686, 2625]]];
const SERV = [[-659, 2532], [-640, 2508], [-610, 2470], [-586, 2438], [-564, 2410], [-545, 2393], [-522, 2375], [-511, 2371], [-478, 2366], [-470, 2359], [-470, 2356]];
const PTE = [[-630, 2727], [-680, 2672]], ZPN = 1286.9, ZPS = 1280.7;
const CORR = [[-624.3, 2721.5, 1290.2], [-642, 2705, 1288.4], [-651, 2695.1, 1287], [-661.1, 2684.4, 1284.9], [-671.2, 2673.5, 1283.5], [-676.3, 2667, 1283], [-676.2, 2647, 1282.9], [-670.1, 2640.9, 1282.9], [-660.3, 2631.7, 1282.9], [-663.8, 2614.8, 1283], [-650.8, 2602.2, 1283.2], [-634.3, 2586.3, 1283.6], [-618.5, 2571.5, 1284.1]];
const SEND = [[[-554, 2500], [-596, 2499], [-606, 2512]], [[-575, 2499], [-575, 2480]], [[-523, 2516], [-523, 2500], [-512, 2490], [-505, 2474], [-496, 2452], [-487, 2447]], [[-487, 2447], [-481.5, 2430], [-481.5, 2409]], [[-542, 2500], [-523, 2503]], [[-566, 2549.5], [-566, 2556], [-552, 2556], [-540, 2549]], [[-615, 2572], [-596, 2578], [-560, 2570], [-541, 2571]], [[-487, 2470], [-479.5, 2472], [-422, 2470], [-400, 2464]], [[-610, 2524], [-612, 2517]]];
const KIO = ['30085', '32921', '30055', '29047', '32953', '32946', '32947', '29044', '29043', '29041', '29038'];
/* donde no hay monte: jardines, patios y canchas */
const CLARO = [[-650, 2512], [-628, 2506], [-606, 2486], [-604, 2458], [-570, 2446], [-562, 2416], [-545, 2394], [-524, 2374], [-478, 2362], [-452, 2356], [-424, 2374], [-398, 2362], [-374, 2380], [-374, 2464], [-420, 2473], [-474, 2476], [-478, 2496], [-496, 2502], [-494, 2560], [-506, 2590], [-556, 2592], [-600, 2602], [-630, 2590], [-652, 2606], [-664, 2640], [-672, 2672], [-690, 2674], [-744, 2614], [-744, 2598], [-664, 2524]];
const PRADO = [[-744, 2614], [-690, 2674], [-712, 2704], [-750, 2690], [-776, 2658], [-764, 2628]];
const monte = (x, y) => { if (!enMascara(x, y) || enRio(x, y, 2) || dlinea(x, y, LANE, false) < 8 || dlinea(x, y, PTE, false) < 6 || dlinea(x, y, CORR, false) < 4 || dlinea(x, y, SERV, false) < 5) return false;
  if (dentro(x, y, D.borde)) return !dentro(x, y, CLARO) && !dentro(x, y, PRADO); if (enRio(x, y, 32)) return true; const s = Math.hypot(zs(x + 6, y) - zs(x - 6, y), zs(x, y + 6) - zs(x, y - 6)) / 12; return s > .42 && SUU.d[0] !== undefined; };
const casaCerca = (() => { let g = null; return (x, y) => { if (!g) { g = new Set(); for (const c of D.casas) { const P = Array.isArray(c[0]) ? c : c[1]; if (!P || !P.length) continue; for (const p of P) if (Array.isArray(p)) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) g.add(Math.floor(p[0] / 8 + i) + ',' + Math.floor(p[1] / 8 + j)); } for (const v of D.vias) { const P = v[v.length - 1]; if (Array.isArray(P)) for (const p of P) if (Array.isArray(p)) g.add(Math.floor(p[0] / 8) + ',' + Math.floor(p[1] / 8)); } } return g.has(Math.floor(x / 8) + ',' + Math.floor(y / 8)); }; })();

/* parámetro 0-1 del punto del eje más cercano */
const sobre = (x, y, P) => { let bd = 1e9, bs = 0, s = 0; for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (L * L), 0, 1), d = Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y); if (d < bd) { bd = d; bs = s + t * L; } s += L; } return bs / s; };
const ancha = (P, hw) => { const I = [], E = [], n = P.length; for (let k = 0; k < n; k++) { const a = P[Math.max(0, k - 1)], b = P[Math.min(n - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * hw, ny = (b[0] - a[0]) / l * hw; I.push([P[k][0] + nx, P[k][1] + ny]); E.push([P[k][0] - nx, P[k][1] - ny]); } return E.concat(I.reverse()); };

export function prepUCP() {
  UCP.listo = prepSuelo(() => {
    aplanaU(corrido(LOTE, 0), Z0 - .12, 9);
    aplanaU(corrido(FUT, 4), 1282.2, 7); aplanaU([[-488.9, 2383], [-478, 2383], [-478, 2409], [-488.9, 2409]], 1282.2, 1); aplanaU(corrido(SIN, 4), 1282.6, 6); aplanaU(corrido(MUL, 4), 1282.2, 6); aplanaU(corrido(ARE, 3), 1282.2, 6);
    const zA = zs(LANE[0][0], LANE[0][1]); aplanaU(ancha(LANE, 5), (x, y) => lerp(zA, ZPN - .1, sobre(x, y, LANE)), 9); aplanaU(ancha([[-680, 2672], [-685, 2665], [-690, 2658]], 6), ZPS - .15, 8);
    aplanaU(ancha(SERV.slice(0, 5), 4), (x, y) => lerp(1280.9, 1281.2, sobre(x, y, SERV)), 7);
  });
}

/* cinta de ancho 2·hw tendida sobre el suelo, con nudos cada 2,5 m a lo largo y a lo ancho */
function cinta(B, P, hw, dz, t, zf) {
  const S = []; for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 2.5)); for (let i = k === 1 ? 0 : 1; i <= n; i++) S.push([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]); }
  const m = Math.max(1, Math.ceil(hw / 1.4)) * 2; let s = 0, prev = null; S.forEach((p, k) => { const a = S[Math.max(0, k - 2)], b = S[Math.min(S.length - 1, k + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; if (k) s += Math.hypot(p[0] - S[k - 1][0], p[1] - S[k - 1][1]); const fila = []; for (let j = 0; j <= m; j++) { const o = lerp(-hw, hw, j / m), x = p[0] + nx * o, y = p[1] + ny * o; fila.push([x, y, (zf || zs)(x, y) + dz, o / t, s / t]); }
    if (prev) for (let j = 0; j < m; j++) { const A = prev[j], C = prev[j + 1], E = fila[j + 1], F = fila[j]; B.quad(F, E, C, A, [F[3], F[4], E[3], E[4], C[3], C[4], A[3], A[4]]); } prev = fila; });
}

function calcas() {
  const A = new Lienzo(1024, 512), SERIF = 'Georgia, "Times New Roman", serif', PALO = 'Arial, Helvetica, sans-serif';
  A.add('aviso', 3.9, 1.5, 200, P => { P.rr(0, 0, 3.9, 1.5, '#f7f6f1'); const c = P.c, X = P.X(.68), Y = P.Y(.84), r = .5 * P.sx; c.fillStyle = '#7d1d1f'; c.beginPath(); c.arc(X, Y, r, 0, 7); c.fill(); c.fillStyle = '#f0b52c'; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; c.beginPath(); c.moveTo(X + Math.cos(a - .1) * r * .42, Y + Math.sin(a - .1) * r * .42); c.lineTo(X + Math.cos(a) * r * .86, Y + Math.sin(a) * r * .86); c.lineTo(X + Math.cos(a + .1) * r * .42, Y + Math.sin(a + .1) * r * .42); c.fill(); } c.beginPath(); c.arc(X, Y, r * .4, 0, 7); c.fill(); c.fillStyle = '#7d1d1f'; c.fillRect(X - r * .05, Y - r * .28, r * .1, r * .56); c.fillRect(X - r * .2, Y - r * .13, r * .4, r * .1);
    P.texto('Universidad', 2.5, 1.12, .27, '#2a2a2a', 'bold', SERIF); P.texto('CATÓLICA', 2.52, .72, .44, '#2a2a2a', 'bold', SERIF); P.texto('de Pereira', 2.95, .47, .22, '#2a2a2a', 'italic', SERIF); P.r(0, 0, 3.9, .34, '#1d6b41'); P.texto('Avenida de las Américas · Pereira', 1.95, .1, .17, '#ffffff', 'bold', PALO); P.luz(0, 0, 3.9, 1.5, 'rgba(255,240,215,.35)'); });
  /* banderas: Vaticano, Colombia y Pereira */
  const F = (k, f) => A.add(k, 1.8, 1.2, 100, P => { f(P); P.luz(0, 0, 1.8, 1.2, 'rgba(255,240,215,.12)'); });
  F('vat', P => { P.rr(0, 0, .9, 1.2, '#f6d21f'); P.rr(.9, 0, .9, 1.2, '#f7f7f2'); P.aro(1.35, .62, .16, '#b8962e', .05); }); F('col', P => { P.rr(0, .6, 1.8, .6, '#fcd116'); P.rr(0, .3, 1.8, .3, '#12408f'); P.rr(0, 0, 1.8, .3, '#ce1126'); }); F('per', P => { P.rr(0, 0, 1.8, 1.2, '#c8102e'); const c = P.c; c.fillStyle = '#f5d50f'; c.beginPath(); c.moveTo(P.X(.9), P.Y(1.05)); c.lineTo(P.X(1.35), P.Y(.2)); c.lineTo(P.X(.45), P.Y(.2)); c.fill(); });
  return A;
}

function quiosco(U, M, O, P, z) {
  const cj = caja(P), Q = corrido(P, .7), c = [cj.cx, cj.cy], zt = z + 2.55, b = O.buf(M.tcafe); for (const F of caras(Q)) { const L = F.L; b.tri(F.p(0, 0, zt), F.p(L, 0, zt), [c[0], c[1], zt + 1.35], [0, 0, L / 3, 0, L / 6, 1], null); O.buf(M.liso).quad(F.p(0, .01, zt - .16), F.p(L, .01, zt - .16), F.p(L, .01, zt + .03), F.p(0, .01, zt + .03), null, K.osc); b.tri(F.p(L, 0, zt - .02), F.p(0, 0, zt - .02), [c[0], c[1], zt + 1.3], [0, 0, L / 3, 0, L / 6, 1], null); }
  U.tapa('laja', P, null, z + .05, null, 3); U.cerco('lad', P, z - .6, z + .05, K.lad); for (const F of caras(corrido(P, -.25))) { U.poste(F.q(0, 0), z, .09, 2.6, 'sGuad', 8); for (const s of [.25, F.L * .5]) U.caja(F.q(s, 0), z, .4, .4, .75, F.d, 'sLad'); if (F.n[1] > -.7) U.barra(F.p(.3, 0, z + .82), F.p(F.L - .3, 0, z + .82), .09, .07, 'sGuad'); } mesa(U, c, z + .05, 'sCon');
}

/* cubierta liviana sobre una línea: columnas a los lados y lámina a dos aguas. P: [x, y, z de la cubierta] */
function corredor(U, M, O, P, hw, piso) {
  for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], F = pano(a, b), L = F.L, n = Math.max(1, Math.round(L / 3.4)), z = s => lerp(a[2], b[2], s / L), q = (s, e, dz) => F.p(s, e, z(s) + dz), x0 = k > 1 ? -.35 : 0, x1 = k < P.length - 1 ? L + .35 : L; const Bt = O.buf(M.tcafe);
    Bt.quad(q(x0, hw + .35, -.22), q(x1, hw + .35, -.22), q(x1, 0, .16), q(x0, 0, .16), [0, 0, L / 3, 0, L / 3, .6, 0, .6]); Bt.quad(q(x1, -hw - .35, -.22), q(x0, -hw - .35, -.22), q(x0, 0, .16), q(x1, 0, .16), [0, 0, L / 3, 0, L / 3, .6, 0, .6]);
    for (let i = 0; i <= n; i++) { const s = L * i / n; for (const e of [-hw, hw]) { const p = F.q(s, e), zp = piso(p[0], p[1], z(s)); U.poste(p, zp - .3, .075, z(s) - .2 - zp + .3, 'sVer', 8); } U.barra(q(s, -hw, -.24), q(s, hw, -.24), .08, .12, 'sVer'); }
    for (const e of [-hw, hw]) U.barra(q(0, e, -.24), q(L, e, -.24), .08, .12, 'sVer'); }
}

function portada(U, M, O, A, mA) {
  const o = [-594.4, 2780.6], z = Math.min(zs(-602, 2780), zs(-594, 2780), zs(-608, 2780)), F = pano([o[0], o[1]], [o[0] - 12, o[1] - .6]), zt = 8.8;   /* s: hacia el occidente; e: hacia la avenida */
  const F2 = { p: (s, e, h) => { const q = F.q(s, e); return [q[0], q[1], z + h]; } }, cima = s => zt + .15 - .085 * s + .35 * Math.sin(clamp(s / 10.4, 0, 1) * Math.PI);
  for (const [s, sg] of [[0, 0], [3.7, 1], [10.3, 1]]) { const h = cima(s) + .55; U.barra(F2.p(s, 0, -.6), F2.p(s, 0, h), .42, .42, 'sBla'); if (!sg) { U.barra(F2.p(s + .5, 0, -.6), F2.p(s + .5, 0, h - .3), .2, .34, 'sBla'); continue; }
    const c = t => s + .55 + 2.1 * Math.pow(1 - t, 2.1), n = 9; for (let k = 0; k < n; k++) U.barra(F2.p(c(k / n), 0, -.2 + (h - .1) * k / n), F2.p(c((k + 1) / n), 0, -.2 + (h - .1) * (k + 1.06) / n), .34, .42, 'sBla'); }
  const n = 14; for (const [dz, e, a, b] of [[0, .32, -.9, 12.4], [-.62, .32, -1.5, 13.1], [-1.24, -.32, -1.1, 12.8]]) for (let k = 0; k < n; k++) { const s0 = lerp(a, b, k / n), s1 = lerp(a, b, (k + 1.03) / n); U.barra(F2.p(s0, e, cima(s0) + dz), F2.p(s1, e, cima(s1) + dz), .2, .34, 'sBla'); }
  /* el aviso, colgado entre la segunda y la tercera columna, por las dos caras */
  { const s0 = 5.2, s1 = 9.1, h1 = cima(7) - 1.7, h0 = h1 - 1.5, B = O.buf(mA, false), r = A.uv('aviso'); B.quad(F2.p(s0, .38, h0), F2.p(s1, .38, h0), F2.p(s1, .38, h1), F2.p(s0, .38, h1), r); B.quad(F2.p(s1, .24, h0), F2.p(s0, .24, h0), F2.p(s0, .24, h1), F2.p(s1, .24, h1), r); U.barra(F2.p(s0, .31, (h0 + h1) / 2), F2.p(s1, .31, (h0 + h1) / 2), .1, 1.56, 'sNeg'); for (const s of [s0 + .3, s1 - .3]) U.barra(F2.p(s, .31, h1), F2.p(s, .31, h1 + .7), .05, .05, 'sNeg'); }
  /* el techo inclinado de la portería, la base en rampa y el bordillo */
  { const b = O.buf(M.tlam), p = [F2.p(-.4, 2.4, 4.1), F2.p(4.9, 2.4, 5.4), F2.p(4.9, -2.2, 5.4), F2.p(-.4, -2.2, 4.1)]; b.quad(p[1], p[0], p[3], p[2], [0, 0, 1.4, 0, 1.4, 1.2, 0, 1.2], K.gris); for (const e of [-2, -.7, .7, 2.2]) U.barra(F2.p(-.4, e, 4), F2.p(4.9, e, 5.3), .08, .16, 'sGris'); U.barra(F2.p(4.6, -2.2, 5.2), F2.p(4.6, 2.4, 5.2), .1, .14, 'sGris'); U.caja(F.q(1.9, -1), z - .4, 3, 2.2, 2.6 + .4, F.d, 'sBla'); U.vid('ven', pano(F.q(.5, .12), F.q(3.3, .12)), .2, 2.6, z + 1, z + 2.2, .03, 1); }
  for (const s of [4.5, 11.2]) U.barra(F2.p(s - .9, 0, .05), F2.p(s + 1.7, 0, -.1), 1.3, .7, 'sCon');
  /* valla alta de la entrada, sobre un poste blanco */
  { const p = [-619.5, 2781.5], zz = zs(p[0], p[1]), Q = pano([p[0] + 3.1, p[1] + .15], [p[0] - 3.1, p[1] - .15]), B = O.buf(mA, false); U.poste(p, zz - .5, .24, 8, 'sBla', 12); B.quad(Q.p(0, .2, zz + 7), Q.p(6.2, .2, zz + 7), Q.p(6.2, .2, zz + 9.4), Q.p(0, .2, zz + 9.4), A.uv('aviso')); B.quad(Q.p(6.2, -.2, zz + 7), Q.p(0, -.2, zz + 7), Q.p(0, -.2, zz + 9.4), Q.p(6.2, -.2, zz + 9.4), A.uv('aviso')); U.barra(Q.p(0, 0, zz + 8.2), Q.p(6.2, 0, zz + 8.2), .34, 2.5, 'sBla'); }
}

function puente(U, M, O) {
  const F = pano(PTE[0], PTE[1]), L = F.L, hw = 2.7, z = s => lerp(ZPN, ZPS, clamp(s / L, 0, 1)), n = 12, asf = O.bs(O.S.asf), B = O.buf(M.liso);
  for (let k = 0; k < n; k++) { const a = L * k / n, b = L * (k + 1) / n, za = z(a), zb = z(b); asf.quad(F.p(b, -hw, zb + .03), F.p(b, hw, zb + .03), F.p(a, hw, za + .03), F.p(a, -hw, za + .03), [-hw / 6, b / 6, hw / 6, b / 6, hw / 6, a / 6, -hw / 6, a / 6]); B.quad(F.p(a, -hw, za - .75), F.p(a, hw, za - .75), F.p(b, hw, zb - .75), F.p(b, -hw, zb - .75), null, K.con); for (const e of [-hw, hw]) { const G2 = e > 0 ? [[a, za], [b, zb]] : [[b, zb], [a, za]]; B.quad(F.p(G2[0][0], e, G2[0][1] - .75), F.p(G2[1][0], e, G2[1][1] - .75), F.p(G2[1][0], e, G2[1][1] + .2), F.p(G2[0][0], e, G2[0][1] + .2), null, K.con); U.barra(F.p(a, e, za + .12), F.p(b, e, zb + .12), .3, .24, 'sCon'); U.poste(F.q(a, e), za + .2, .045, .95, 'sVer', 6); for (const h of [.55, 1.1]) U.barra(F.p(a, e, za + h), F.p(b, e, zb + h), .06, .06, 'sVer'); } }
  for (const s of [2, L * .36, L * .68, L - 2]) for (const e of [-1.7, 1.7]) { const p = F.q(s, e), g = zs(p[0], p[1]); U.poste(p, g - 1.5, .42, z(s) - .7 - g + 1.5, 'sCon', 12); }
}

/* letras de bulto sobre el prado, mirando a la plazoleta (al sur) */
function letras(O) {
  const t = (txt, w, h, col) => { const cv = document.createElement('canvas'); cv.width = w * 100; cv.height = h * 100; const c = cv.getContext('2d'); c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = '900 ' + h * 118 + 'px Arial, Helvetica, sans-serif'; c.fillText(txt, w * 50, h * 93, w * 98); const m = new THREE.CanvasTexture(cv); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: m, alphaTest: .5, side: THREE.DoubleSide, roughness: .6 }); };
  const p = [-572, 2546.8], z = Z0 - .1, L = [['LA U', 2.5, 1.15, 0, 0], ['♥', 1.2, 1.15, 2.7, 0, '#d0202c'], ['CATÓLICA', 5.6, 1.15, 4.1, 0], ['de Pereira', 3.4, .62, 9.9, 0]]; const F = pano(p, [p[0] + 13.4, p[1]]);
  for (const [txt, w, h, s, , col] of L) for (let k = 0; k < 7; k++) { const m = k === 0 || k === 6 ? (L[txt] = L[txt] || t(txt, w, h, col || '#f7f7f3')) : (L['c' + txt] = L['c' + txt] || t(txt, w, h, col ? '#8e1520' : '#c9c8c0')); O.buf(m, k === 3).quad(F.p(s, -k * .045, z + .22), F.p(s + w, -k * .045, z + .22), F.p(s + w, -k * .045, z + .22 + h), F.p(s, -k * .045, z + .22 + h)); }
}

function campus(root) {
  const O = new Obra('campus-ucp'), M = materiales(O), U = obra(O, M), KT = kit(O), A = calcas(), mA = A.mat(.9), LUC = [], S = O.S, R = rnd(7741);
  TRK.nightMats = (TRK.nightMats || []).concat(mA, Object.values(M).filter(m => m.userData.night));
  aletheia(U, M, O); velero(U, M, O, { x0: -593.2, x1: -520.4, y0: 2456.6, y1: 2478.6, yr: 2466.4, terr: [-507.4], tx: [[-524, 2456.4], [-519.5, 2455.2], [-515, 2454.9], [-511, 2456], [-508.4, 2458.6], [-507.4, 2462], [-507.8, 2465.6], [-509.8, 2468.4], [-509.8, 2471.4], [-514, 2471.4], [-514, 2478.4], [-520.6, 2478.4], [-524, 2478.4]] });
  velero(U, M, O, { x0: -556.4, x1: -502, y0: 2421, y1: 2444.4, yr: 2432.6, terr: [-488.4], tx: [[-506, 2421], [-500.4, 2421], [-497.6, 2419.8], [-494.5, 2419.6], [-491, 2421.4], [-489.2, 2424], [-488.4, 2426.4], [-488.7, 2429], [-489.8, 2431.6], [-489.8, 2438.6], [-495.6, 2438.6], [-495.6, 2443], [-502, 2443], [-506, 2443]] });
  salonOval(U, M, O); medios(U, M, O); buenaNueva(U, M, O, 1282.2); humanitas(U, M, O); posgrado(U, M, O); biblioteca(U, M, O);
  /* pérgola entre Aletheia y Kabai */
  { const x0 = -563.4, x1 = -557, z = 1285.6; U.tapa('laja', [[x0, 2478.8], [x1, 2478.8], [x1, 2502], [x0, 2502]], null, Z0 + .02, null, 3); for (let y = 2480; y < 2502; y += 4.2) for (const x of [x0 + .3, x1 - .3]) U.poste([x, y], Z0 - .3, .15, z - Z0 + .3, 'sBla', 10); U.tapa('tcafe', [[x0 - .3, 2478.8], [x1 + .3, 2478.8], [x1 + .3, 2501.6], [x0 - .3, 2501.6]], null, z + .12); U.tapa('liso', [[x0 - .3, 2478.8], [x1 + .3, 2478.8], [x1 + .3, 2501.6], [x0 - .3, 2501.6]], null, z - .1, K.bla); for (const F of caras([[x0 - .3, 2478.8], [x1 + .3, 2478.8], [x1 + .3, 2501.6], [x0 - .3, 2501.6]])) U.rec('liso', F, 0, F.L, z - .12, z + .14, 0, K.bla); }

  /* plazoleta: tableta de arcilla, bordillo, bancas y letras */
  { const P = [[-592, 2523], [-554.4, 2523], [-554.4, 2545.6], [-592, 2545.6]]; U.tapa('arci', P, null, Z0 + .01, null, 2.4); U.cerco('liso', P, Z0 - .4, Z0 + .01, K.con); letras(O); for (let k = 0; k < 6; k++) { const x = -588 + k * 6; U.caja([x, 2544.6], Z0, 1.9, .5, .45, [1, 0], 'sCon'); } for (let k = 0; k < 7; k++) mesa(U, [-588.5 + (k % 4) * 9.4 + (k > 3 ? 4 : 0), k > 3 ? 2528.6 : 2526.4], Z0 + .02, 'sBla'); }
  /* plazoleta de las banderas */
  { const c = [-575, 2487], z = Z0 - .1; for (let k = 0; k < 3; k++) { const r = 4.6 - k * 1.05, h = .17 * (k + 1), P = []; for (let a = 0; a < 24; a++) P.push([c[0] + r * Math.cos(a * Math.PI / 12), c[1] + r * Math.sin(a * Math.PI / 12)]); U.tapa('arci', P, null, z + h, null, 2.4); U.cerco('lad', P, z - .3, z + h, K.lad); }
    ['vat', 'col', 'per'].forEach((k, i) => { const p = [c[0] - 1.7 + i * 1.7, c[1] + .4], zz = z + .5, h = 7.6 + (i === 1 ? .7 : 0); U.poste(p, zz, .045, h, 'sBla', 8); const B = O.buf(mA, false), r = A.uv(k), n = 6; for (let j = 0; j < n; j++) { const f = t => [p[0] + .05 + t * 1.75, p[1] + Math.sin(t * 6) * .13 * t], a = f(j / n), b = f((j + 1) / n), u0 = lerp(r[0], r[2], j / n), u1 = lerp(r[0], r[2], (j + 1) / n), t0 = zz + h - 1.3 - .12 * j / n, t1 = zz + h - 1.3 - .12 * (j + 1) / n; B.quad([a[0], a[1], t0], [b[0], b[1], t1], [b[0], b[1], t1 + 1.2], [a[0], a[1], t0 + 1.2], [u0, r[1], u1, r[1], u1, r[5], u0, r[5]]); } }); }

  for (const k of KIO) { const P = (D.bloq[k] || []).map(p => [p[0], p[1]]); if (P.length > 3) { const c = caja(P); quiosco(U, M, O, P, zs(c.cx, c.cy) + .1); } }
  /* la casa de teja junto a la biblioteca y la del parqueadero */
  { const P = [[-609.6, 2574.7], [-597, 2561.4], [-584.4, 2573.4], [-596.3, 2586.9]], cj = caja(P), z = zs(cj.cx, cj.cy), zt = z + 3.1; for (const F of caras(corrido(P, -1.4))) U.piso(F, 0, F.L, z, zt - z, { si: .95, di: 2.3, k: 'lad', c: K.lad, paso: 3.6, mac: 1.6, v: 'ven' }); O.dosAguas(cj, zt, O.T.teja, 2.4, 1, null, { vuelo: .3 }); U.tapa('liso', P, null, zt - .02, K.hue); for (const s of [-1, 1]) { const a = cj.pt(s * (cj.L / 2 - 1.3), -cj.W / 2 + 1.3), b = cj.pt(s * (cj.L / 2 - 1.3), cj.W / 2 - 1.3), m = cj.pt(s * (cj.L / 2 - 1.3), 0), B = O.buf(M.lad); B.tri([a[0], a[1], zt], [b[0], b[1], zt], [m[0], m[1], zt + 2.8], [0, 0, 5, 0, 2.5, 1.6], K.lad); } for (const F of caras(corrido(P, -.2))) for (let s = 0; s < F.L; s += 3.4) U.poste(F.q(s, 0), z, .09, 3.1, 'sGuad', 7); }

  /* ── vías, parqueadero y senderos ── */
  const asf = O.bs(S.asf), ado = O.bs(S.ado), con = O.bs(S.con);
  cinta(asf, [[-603.3, 2781.9], ...LANE.slice(1)].map(p => p.slice(0, 2)), 2.9, .1, 6); cinta(asf, ANILLO, 3.1, .1, 6); cinta(asf, SERV, 2.3, .1, 6); cinta(asf, [[-681, 2671], [-685, 2665]], 3, .09, 6);
  CALLES.forEach((C, q) => { const F = pano(C[0], C[1]), L = F.L; cinta(asf, [F.q(2.5, 0), F.q(L - 2.5, 0)], 3, .11, 6); for (const e of [-1, 1]) { const a = F.q(6, e * 5.4), b = F.q(L - 6, e * 5.4); cinta(ado, [a, b], 2.4, .09, 4); for (let s = 7.3; s < L - 6.5; s += 2.65) { const l0 = F.q(s - 1.32, e * 3.1), l1 = F.q(s - 1.32, e * 7.7); O.buf(M.liso, false).quad([l0[0] - F.d[0] * .05, l0[1] - F.d[1] * .05, zs(...l0) + .13], [l0[0] + F.d[0] * .05, l0[1] + F.d[1] * .05, zs(...l0) + .13], [l1[0] + F.d[0] * .05, l1[1] + F.d[1] * .05, zs(...l1) + .13], [l1[0] - F.d[0] * .05, l1[1] - F.d[1] * .05, zs(...l1) + .13], null, K.bla); if (R() < .66) { const p = F.q(s, e * 5.5); poner(p, R() < .5 ? [F.n[0] * e, F.n[1] * e] : [-F.n[0] * e, -F.n[1] * e], zs(p[0], p[1]) + .11); UCP.carros++; } } } const m = F.q(L / 2, 8.6); if (q < 5) { KT.luminaria(m, zs(m[0], m[1]), F.n.map(v => -v), 7.5, 1.4, O.M.poste); LUC.push([m[0], m[1], zs(m[0], m[1]), 12]); } });
  for (const P of SEND) cinta(con, P, 1.1, .08, 3); cinta(con, CORR.slice(5).map(p => p.slice(0, 2)), 1.5, .1, 3);
  /* cebra frente al pórtico de la biblioteca */
  for (let k = 0; k < 7; k++) { const x = -629.4 + k * .72, y = 2560.6 + k * -.1; O.buf(M.liso, false).quad([x, y - 1.6, zs(x, y) + .15], [x + .4, y - 1.6, zs(x, y) + .15], [x + .4, y + 1.6, zs(x, y) + .15], [x, y + 1.6, zs(x, y) + .15], null, K.bla); }
  puente(U, M, O);
  /* corredor: sobre el río, tablero propio pegado al puente; en el parqueadero, por el suelo */
  { const T = CORR.slice(0, 5), pz = (x, y, zc) => Math.max(zs(x, y), zc - 2.62); corredor(U, M, O, CORR, 1.35, (x, y, zc) => (y > 2673 ? pz(x, y, zc) : zs(x, y))); for (let k = 1; k < T.length; k++) { const a = T[k - 1], b = T[k], F = pano(a, b), za = a[2] - 2.6, zb = b[2] - 2.6, B = O.bs(S.con), C = O.buf(M.liso); B.quad(F.p(F.L, -1.6, zb), F.p(F.L, 1.6, zb), F.p(0, 1.6, za), F.p(0, -1.6, za), [0, 0, 1, 0, 1, F.L / 3, 0, F.L / 3]); C.quad(F.p(0, -1.6, za - .35), F.p(0, 1.6, za - .35), F.p(F.L, 1.6, zb - .35), F.p(F.L, -1.6, zb - .35), null, K.con); C.quad(F.p(0, 1.6, za - .35), F.p(F.L, 1.6, zb - .35), F.p(F.L, 1.6, zb + .06), F.p(0, 1.6, za + .06), null, K.con); C.quad(F.p(F.L, -1.6, zb - .35), F.p(0, -1.6, za - .35), F.p(0, -1.6, za + .06), F.p(F.L, -1.6, zb + .06), null, K.con); for (const h of [.5, 1]) for (const e of [-1.5, 1.5]) U.barra(F.p(0, e, za + h), F.p(F.L, e, zb + h), .05, .05, 'sVer'); const p = F.q(F.L, 0); U.poste(p, zs(p[0], p[1]) - 1.5, .3, zb - .3 - zs(p[0], p[1]) + 1.5, 'sCon', 10); }
    cinta(con, [[-611, 2752], [-617, 2738], [-624.3, 2721.5]], 1.2, .12, 3, (x, y) => Math.max(zs(x, y), y < 2727 ? 1287.6 : 0)); }
  portada(U, M, O, A, mA);

  /* ── canchas ── */
  { const pon = (P, tipo, dz, m) => { const cj = caja(P); drape(O.bs(cancha(tipo)), P, [], dz, (x, y) => { const q = cj.uv(x, y); return [q[0] / cj.L + .5, q[1] / cj.W + .5]; }, 5, zs); return cj; };
    const arco = (cj, s, w, h) => { const p = v => cj.pt(s * (cj.L / 2 - .6), v), z = zs(cj.cx, cj.cy); for (const v of [-w / 2, w / 2]) { U.poste(p(v), z, .06, h, 'sBla', 8); const t = cj.pt(s * (cj.L / 2 + .9), v); U.barra([...p(v), z + h], [...t, z], .05, .05, 'sBla'); } U.barra([...p(-w / 2), z + h], [...p(w / 2), z + h], .11, .11, 'sBla'); };
    const f = pon(FUT, 'pasto', .07), s = pon(SIN, 'sint', .08), m = pon(MUL, 'azul', .09), a = pon(ARE, 'arena', .08); for (const k of [-1, 1]) { arco(f, k, 7.3, 2.44); arco(s, k, 4, 2); const b = m.pt(k * (m.L / 2 - 1), 0), z = zs(b[0], b[1]), d = [m.pt(0, 0)[0] - b[0], m.pt(0, 0)[1] - b[1]], l = Math.hypot(...d); U.poste(b, z, .1, 3.2, 'sGris', 8); U.barra([...b, z + 3.1], [b[0] + d[0] / l * 1.1, b[1] + d[1] / l * 1.1, z + 3.1], .1, .1, 'sGris'); U.caja([b[0] + d[0] / l * 1.15, b[1] + d[1] / l * 1.15], z + 2.8, 1.8, .06, 1.05, [-d[1], d[0]], 'sBla'); const v = a.pt(0, k * (a.W / 2 - .4)); U.poste(v, zs(v[0], v[1]), .06, 2.5, 'sBla', 8); }
    { const q = a.pt(0, -a.W / 2 + .4), r = a.pt(0, a.W / 2 - .4), z = zs(a.cx, a.cy); O.buf(M.baran, false).quad([...q, z + 1.45], [...r, z + 1.45], [...r, z + 2.43], [...q, z + 2.43], [0, 0, 6, 0, 6, 1, 0, 1]); }
    /* malla y muro bajo de las canchas pequeñas; luminarias */
    const mM = new THREE.MeshStandardMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.strokeStyle = '#5d7d68'; x.lineWidth = 5; for (let k = -64; k < 128; k += 16) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k + 64, 64); x.moveTo(k + 64, 0); x.lineTo(k, 64); x.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; })(), alphaTest: .35, side: THREE.DoubleSide, roughness: .7 });
    for (const [P, h] of [[SIN, 4], [MUL, 3]]) for (const F of caras(corrido(P, 1.4))) { const n = Math.ceil(F.L / 3); for (let k = 0; k < n; k++) { const a0 = F.q(F.L * k / n, 0), b0 = F.q(F.L * (k + 1) / n, 0), za = zs(...a0), zb = zs(...b0); U.poste(a0, za - .2, .05, h + .2, 'sVer', 6); if (k === (n >> 1)) continue; O.buf(mM, false).quad([...a0, za + .3], [...b0, zb + .3], [...b0, zb + h], [...a0, za + h], [0, 0, 6, 0, 6, h * 2, 0, h * 2]); U.barra([...a0, za + .1], [...b0, zb + .1], .2, .5, 'sCon'); } }
    for (const p of [[-481, 2468.4], [-481, 2424], [-421.8, 2468.4], [-421.8, 2424], [-421.8, 2379], [-399.6, 2426.6]]) { const z = zs(...p), d = KT.un(p, [f.cx, f.cy]); KT.luminaria(p, z, d, 11, 1.2, O.M.poste); LUC.push([p[0], p[1], z, 17]); }
    for (let k = 0; k < 4; k++) U.caja([-480.4, 2440 + k * 5], zs(-480.4, 2440 + k * 5), .5, 3.4, .45, [1, 0], 'sCon'); }
  /* farolas de sendero */
  { const pone = p => { const z = zs(p[0], p[1]); U.poste(p, z - .2, .055, 4.2, 'sNeg', 8); const m = new THREE.Mesh(new THREE.SphereGeometry(.21, 10, 7), O.M.luz); m.position.set(p[0], z + 4.15, -p[1]); m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); LUC.push([p[0], p[1], z, 8]); };
    for (const p of [[-592.6, 2546.8], [-556, 2547.2], [-578, 2523.6], [-597, 2512], [-597, 2494], [-566, 2482], [-552, 2486], [-528, 2500], [-512, 2487], [-500, 2456], [-484, 2446], [-483, 2410], [-546, 2553], [-527, 2546.5], [-552, 2574], [-606, 2560], [-625.5, 2572], [-634, 2531], [-614, 2760], [-622, 2742]]) pone(p); }
  KT.charcos(LUC);
  /* la cerca de estacas de la avenida */
  for (const [a, b] of [[[-606.5, 2779], [-626, 2776]], [[-590.5, 2780], [-582, 2780]]]) { const F = pano(a, b); let q = null; for (let s = 0; s <= F.L; s += 1.9) { const p = F.q(s, 0); if (!enMascara(p[0], p[1])) { q = null; continue; } const z = zs(p[0], p[1]); U.poste(p, z - .2, .05, 1.5, 'sGuad', 5); if (q) for (const h of [.5, .85, 1.2]) U.barra([...q, zs(...q) + h], [...p, z + h], .015, .015, 'sGris'); q = p; } }

  const g = O.fin(); g.traverse(o => { if (o.isMesh && o.userData.lejos === undefined) o.userData.lejos = 5200; }); UCP.tri += O.tri; root.add(g);
}

/* ───────── vegetación ───────── */
const LIBRE = [];   /* círculos y contornos donde no cabe un árbol */
function verde(root) {
  const VIAS = [[LANE, 5], [PTE, 5], [CORR, 3.4], [SERV, 4], [ANILLO, 4.6]].concat(CALLES.map(c => [c, 8.6]), SEND.map(s => [s, 2.2])), BLOQ = Object.values(D.bloq).map(P => P.map(p => [p[0], p[1]])).filter(P => P.length > 2).concat([[[-592, 2523], [-554, 2523], [-554, 2548], [-592, 2548]], [[-594, 2456], [-507, 2454], [-507, 2479], [-594, 2479]], [[-622, 2548], [-598, 2549], [-615, 2573], [-622, 2573]], [[-489, 2385], [-480, 2385], [-480, 2408], [-489, 2408]]]).concat(D.canchas.map(c => c[1]));
  const cabe = (x, y, m) => enMascara(x, y) && SUU.d[0] !== undefined && !enRio(x, y, 1.5) && !VIAS.some(v => dlinea(x, y, v[0], false) < v[1] + m * .4) && !BLOQ.some(P => dentro(x, y, P) || dlinea(x, y, P, true) < m) && !LIBRE.some(c => Math.hypot(x - c[0], y - c[1]) < c[2]);
  const pon = (x, y, h, e) => { arbol(x, y, h, e); UCP.arboles++; }, esp = ['mango', 'urapan', 'nogal', 'acacia', 'guayacan', 'rosado', 'tulipan', 'gualanday', 'casco', 'arrayan', 'yarumo'];
  /* los que se reconocen en las fotos: palmas, cicas y árboles grandes de los prados */
  for (const [x, y, h, e] of [[-569, 2490, 6, 'abanico'], [-581, 2491, 3.2, 'manila'], [-582, 2483, 3, 'robelini'], [-568, 2483, 2.8, 'robelini'], [-547, 2510, 3, 'robelini'], [-536, 2513, 2.6, 'robelini'], [-530, 2519, 2.4, 'robelini'], [-512, 2509, 14, 'mango'], [-501, 2520, 13, 'urapan'], [-540, 2493, 12, 'nogal'], [-550, 2494, 9, 'guayacan'], [-600, 2503, 11, 'mango'], [-590, 2490, 9, 'rosado'], [-588, 2496, 5, 'areca'], [-545, 2553, 7, 'plumosa'], [-529, 2553.5, 8, 'guayacan'], [-513, 2553.5, 6, 'areca'], [-585, 2553, 10, 'mango'], [-576, 2570, 12, 'urapan'], [-562, 2556, 7, 'casco'], [-540, 2446.6, 7, 'arrayan'], [-530, 2449.5, 8, 'guayacan'], [-518, 2449, 7, 'casco'], [-504, 2450, 9, 'mango'], [-487, 2458.5, 9, 'mango'], [-492, 2464, 8, 'rosado'], [-499, 2412, 6, 'arrayan'], [-507, 2413, 7, 'plumosa'], [-514, 2416.6, 4, 'areca'], [-627, 2512.5, 9, 'gualanday'], [-640, 2560, 13, 'saman'], [-648, 2566, 12, 'mango'], [-645, 2551, 12, 'mango']]) if (cabe(x, y, 1)) pon(x, y, h, e);
  /* arbustos y setos junto a los muros y en la plazoleta de las banderas */
  for (let k = 0; k < 26; k++) { const a = k / 26 * Math.PI * 2; if (Math.abs(Math.sin(a)) > .93) continue; pon(-575 + 6 * Math.cos(a), 2487 + 6 * Math.sin(a), .8, k % 4 ? 'duranta' : 'flor'); }
  for (let x = -590; x < -526; x += 2.1) { if (x > -566 && x < -555) continue; pon(x, 2480.8, .9, hash2(x, 1) < .3 ? 'flor' : 'mata'); } for (let x = -543; x < -505; x += 2.2) if (Math.abs(x + 523) > 4) pon(x, 2521.2, .8, hash2(x, 2) < .35 ? 'flor' : 'duranta'); for (let x = -574; x < -558; x += 1.3) pon(x, 2548.2, .55, 'flor');
  /* prados con árboles sueltos */
  for (let y = 2350; y < 2700; y += 11) for (let x = -780; x < -370; x += 11) { const a = hash2(x * .7, y * 1.3), b = hash2(x + 5, y - 3), px = x + (a - .5) * 9, py = y + (b - .5) * 9; if (!(dentro(px, py, CLARO) || dentro(px, py, PRADO)) || a > .5 || !cabe(px, py, 4.2)) continue; const e = esp[(b * 11) | 0]; pon(px, py, 7 + a * 14, e); }
  /* guadual: matas de guadua mezcladas con monte, tupidas en el borde que se ve y ralas adentro */
  const T = [], VIS = [CLARO, PRADO]; for (let y = D.y0 + 6; y < D.y0 + (D.ny - 1) * 5; y += 6.4) for (let x = D.x0 + 6; x < D.x0 + (D.nx - 1) * 5; x += 6.4) { const a = hash2(x * .31, y * .77), b = hash2(x * 1.7 + 3, y * .53), px = x + (a - .5) * 5.4, py = y + (b - .5) * 5.4; if (!monte(px, py) || !cabe(px, py, 2.6)) continue; const den = dentro(px, py, D.borde); if (!den && casaCerca(px, py)) continue; const v = vnoise(px / 38, py / 38);
    const borde = den ? Math.min(...VIS.map(P => dlinea(px, py, P, true)), dlinea(px, py, LANE, false), dlinea(px, py, PTE, false), dlinea(px, py, SERV, false) * 1.2) : Math.min(dlinea(px, py, LANE, false), dlinea(px, py, PTE, false), dlinea(px, py, CORR, false)) * .8;
    if (borde < 30 && UCP.guaduas < 1000) { if (v > -.25 || borde < 12) { arbol(px, py, 12 + b * 6, 'guadua', { tinte: [.64, .77, .46] }); UCP.guaduas++; } else pon(px, py, 8 + b * 7, esp[(a * 11) | 0]); } else if (a < .8) T.push([px, py, 2.6 + b * 2.4, b]); }
  copas(root, T, zs); UCP.monte = T.length; UCP.tri += T.length * 20;
}

export function buildUCP() {
  if (!UCP.listo) return;
  const root = new THREE.Group(); root.name = 'ucp';
  buildSuelo(root, monte); campus(root); verde(root); UCP.casas = SUU.casas; UCP.tri += SUU.tri;
  if (META.labels) { const L = META.labels; for (const [n, x, y] of [['Universidad Católica de Pereira', -560, 2490]]) if (!L.some(l => l[0] === n)) L.push([n, x, y, 2]); }
  root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); });
  G.scene.add(root); UCP.group = root; UCP.ready = true;
}
