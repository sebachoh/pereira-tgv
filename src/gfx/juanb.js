/* Avenida Juan B. Gutiérrez (Pereira), de la glorieta pequeña del sur hasta la Circunvalar, a 200 m del parque La Rebeca (rebeca.js).
   · Eje: OpenStreetMap. Perfil: sardineles del IGAC 1:1.000 desde la abscisa 180 (antes, el relieve del juego). Sección: medida sobre la
     foto aérea de Esri cada 20 a 60 m: de 11 a 14 m de calzada, con el eje del mapa corrido hacia el costado noroccidental.
   · Dos carriles por sentido, doble línea amarilla, andenes, franja arbolada al suroriente y bocacalles de verdad (Street View de enero de 2026).
   · Los 18 edificios que faltaban en la base: planta de OpenStreetMap; doce con su altura del IGAC.
   Estimado fachadas, árboles, cebras, pisos de los seis edificios sin altura y los carros. */
import { lerp, clamp, smooth } from '../util.js';
import { W, gz, gzDraw } from '../world.js';
import { G } from './scene.js';
import { Obra, Mascara, areaP, hash, rnd } from './bloques.js';
import { cyl, beam, box } from './victoria.js';
import { auto } from './coomnes.js';
import { arbol } from './arboles.js';
import { tinte as C } from './plazasol.js';
import { materiales } from './circunvalar.js';
import { JUANB as D } from './juanbdata.js';

export const JUAN = { ready: false, listo: false, group: null, tri: 0, bocas: [], vias: 0, arboles: 0, carros: 0, edificios: 0 };
/* o > 0: a la izquierda según se sube hacia la Circunvalar (el noroccidente) */
const S0 = 14, S1 = 626, PASO = 4, ZC = .15, ZA = .32, BORD = .15, RAD = 2.4, AND = 2.2, FAR = 1.1;
const tabla = T => s => { let k = 1; while (k < T.length - 1 && T[k][0] < s) k++; const a = T[k - 1], b = T[k]; return lerp(a[1], b[1], clamp((s - a[0]) / (b[0] - a[0]), 0, 1)); };
const KI = tabla([[0, 4], [80, 4.5], [140, 5], [200, 3.6], [240, 4], [320, 3.5], [400, 3.5], [460, 2.6], [520, 2.3], [640, 2.5]]), KD = tabla([[0, -7], [60, -8], [140, -7.5], [200, -10], [320, -9.7], [400, -10], [640, -10]]);
const kerb = (s, sd) => (sd > 0 ? KI(s) : -KD(s)), medio = s => (KI(s) + KD(s)) / 2, ZP = tabla(D.perfil);
const X0 = 3800, Y0 = 2110, X1 = 4300, Y1 = 2690, cerca = (x, y) => x > X0 && x < X1 && y > Y0 && y < Y1;

/* ───────── el eje, a un punto cada 2 m y suavizado ───────── */
const AX = (() => { let P = [D.eje[0]]; for (let k = 1; k < D.eje.length; k++) { const a = D.eje[k - 1], b = D.eje[k], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let i = 1; i <= n; i++) P.push([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]); }
  for (let v = 0; v < 8; v++) P = P.map((p, i) => (i === 0 || i === P.length - 1 ? p : [(P[i - 1][0] + 2 * p[0] + P[i + 1][0]) / 4, (P[i - 1][1] + 2 * p[1] + P[i + 1][1]) / 4])); return P; })();
const AD = [0]; for (let k = 1; k < AX.length; k++) AD.push(AD[k - 1] + Math.hypot(AX[k][0] - AX[k - 1][0], AX[k][1] - AX[k - 1][1]));
function at(s) { let a = 1, b = AX.length - 1; while (a < b) { const m = (a + b) >> 1; if (AD[m] < s) a = m + 1; else b = m; } const p = AX[Math.max(0, a - 2)], q = AX[Math.min(AX.length - 1, a + 1)], u = AX[a - 1], v = AX[a], t = clamp((s - AD[a - 1]) / (AD[a] - AD[a - 1]), 0, 1), l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [lerp(u[0], v[0], t), lerp(u[1], v[1], t), (q[0] - p[0]) / l, (q[1] - p[1]) / l]; }
const pt = (s, o) => { const q = at(s); return [q[0] - q[3] * o, q[1] + q[2] * o]; };
/* abscisa y desvío; null a más de lim metros. Se busca primero cada 12 puntos y luego alrededor del mejor */
JUAN.pt = pt; JUAN.st = (x, y, lim) => st(x, y, lim);
function st(x, y, lim) {
  if (x < X0 - 60 || x > X1 + 60 || y < Y0 - 60 || y > Y1 + 60) return null; let bk = 0, bd = 1e9; for (let k = 0; k < AX.length; k += 12) { const d = (AX[k][0] - x) ** 2 + (AX[k][1] - y) ** 2; if (d < bd) { bd = d; bk = k; } }
  bd = lim * lim; let bs = -1, bo = 0; for (let k = Math.max(1, bk - 13); k <= Math.min(AX.length - 1, bk + 14); k++) { const a = AX[k - 1], b = AX[k], sx = b[0] - a[0], sy = b[1] - a[1], l2 = sx * sx + sy * sy, t = clamp(((x - a[0]) * sx + (y - a[1]) * sy) / l2, 0, 1), dx = x - a[0] - sx * t, dy = y - a[1] - sy * t, d = dx * dx + dy * dy; if (d < bd) { const l = Math.sqrt(l2); bd = d; bs = AD[k - 1] + l * t; bo = (sx * dy - sy * dx) / l; } }
  return bs < 0 ? null : [bs, bo];
}
const suelo = (x, y) => Math.max(gz(x, y), gzDraw(x, y)), p3 = (s, o, dz) => { const p = pt(s, o); return [p[0], p[1], suelo(p[0], p[1]) + dz]; };
const enVia = (x, y, m) => { if (!cerca(x, y)) return false; const q = st(x, y, 20); return !!q && q[0] > S0 && q[0] < S1 && q[1] < KI(q[0]) + m && q[1] > KD(q[0]) - m; };

/* ───────── el suelo: la avenida sube con su perfil del IGAC y el relieve se le arrima en 16 m ───────── */
export function padJuanB() {
  const top = (x, y, z) => { const q = st(x, y, 32); if (!q || q[0] < 170 || q[0] > 645) return z; const o = Math.abs(q[1] - medio(q[0])), k = (1 - smooth(13, 28, o)) * smooth(172, 215, q[0]) * (1 - smooth(606, 642, q[0])); return k > 0 ? lerp(z, ZP(q[0]), k) : z; };
  (W.pads = W.pads || []).push({ x0: X0, y0: Y0, x1: X1, y1: Y1, calles: true, top, cut: top }); JUAN.pad = true;
}

/* ───────── antes de levantar la ciudad ───────── */
export function prepJuanB() {
  if (!JUAN.pad || !W.roads || !W.cellPT) return; const vias = new Set(), otras = new Set(), M = [];
  W.roads.forEach(r => { if (r.cls > 1) return; let s0 = 1e9, s1 = -1e9; for (let k = r.a; k <= r.b; k++) { const q = st(r.P[k * 2], r.P[k * 2 + 1], 6); if (!q) return; s0 = Math.min(s0, q[0]); s1 = Math.max(s1, q[0]); } if (s1 - s0 > 1.5) vias.add(r.P); });
  if (vias.size < 5) return;
  W.roads.forEach(r => { const Q = r.P; if (vias.has(Q) || Q.rio || r.cls === 3 || r.cls === 4) return; let toca = false; for (let k = r.a; k <= r.b && !toca; k++) toca = enVia(Q[k * 2], Q[k * 2 + 1], 3); if (!toca) return; otras.add(Q); if (r.cls > 2) return;
    for (const [k, dk] of [[r.a, 1], [r.b, -1]]) { const q = st(Q[k * 2], Q[k * 2 + 1], 4); if (!q || q[0] < S0 + 6 || q[0] > S1 - 3) continue; let len = 0, j = k; while (j + dk >= r.a && j + dk <= r.b && len < 24) { len += Math.hypot(Q[(j + dk) * 2] - Q[j * 2], Q[(j + dk) * 2 + 1] - Q[j * 2 + 1]); j += dk; }
      const f = st(Q[j * 2], Q[j * 2 + 1], 400); if (!f || Math.abs(f[1]) < 5) continue; const sd = f[1] > 0 ? 1 : -1, pend = clamp((f[0] - q[0]) / Math.abs(f[1]), -1.2, 1.2); M.push({ s: q[0] + pend * (kerb(q[0], sd) + 1), sd, hb: r.hw + .5 + Math.abs(pend) * 1.4, hw: r.hw }); } });
  M.sort((a, b) => a.sd - b.sd || a.s - b.s); const B = JUAN.bocas; for (const m of M) { const u = B[B.length - 1]; if (u && u.sd === m.sd && m.s - m.hb < u.s + u.hb + 2 * RAD + .5) { const a = Math.min(u.s - u.hb, m.s - m.hb), b = Math.max(u.s + u.hb, m.s + m.hb); u.s = (a + b) / 2; u.hb = (b - a) / 2; } else B.push(m); }
  const gancho = (Q, k, f) => { const pv = Q[k]; Q[k] = (x, y) => (pv && pv(x, y)) || f(x, y); };
  W.roads.forEach(r => { if (vias.has(r.P)) r.fl |= 4; });   /* con alumbrado */
  for (const Q of vias) { gancho(Q, 'sinCalzada', (x, y) => enVia(x, y, 2)); gancho(Q, 'sinAnden', (x, y) => enVia(x, y, 7)); gancho(Q, 'sinPoste', (x, y) => enVia(x, y, 8));
    const n = Q.length, a = st(Q[0], Q[1], 9), b = st(Q[n - 2], Q[n - 1], 9); Q.ladoFarola = a && b && b[0] < a[0] ? -1 : 1; Q.ponFarola = (x, y) => { const q = st(x, y, 14); if (!q || q[0] < S0 + 1 || q[0] > S1 - 1) return null; let s = q[0]; const m = boca(s, -1, RAD + .6); if (m) s = m.s + (s < m.s ? -1 : 1) * (m.hb + RAD + .8); return pt(s, KD(s) - .7); }; }
  for (const Q of otras) { gancho(Q, 'sinAnden', (x, y) => enVia(x, y, 4.5)); gancho(Q, 'sinPoste', (x, y) => enVia(x, y, 3.4)); gancho(Q, 'sinFarola', (x, y) => enVia(x, y, 3.4)); }
  if (W.junc) for (const J of W.junc) if (enVia(J.x, J.y, 2)) { J.sinAnden = true; J.r = Math.min(J.r, .5); }   /* la losa redonda del cruce sobra: la calzada de este módulo pasa por encima */
  { const pv = W.sinSenal; W.sinSenal = (x, y) => (pv && pv(x, y)) || enVia(x, y, 2); }
  const m = new Mascara(X0, Y0, X1, Y1, 2), ln = []; for (let s = S0; s <= S1; s += 5) ln.push(pt(s, medio(s))); m.linea(ln, 10.4); for (const e of D.edif) if (e[0][0][0] < X1 && e[0][0][1] < Y1) m.poli(e[0], 1); m.aplica(); JUAN.vias = vias.size; JUAN.listo = true;
}
const boca = (s, sd, m) => JUAN.bocas.find(b => b.sd === sd && Math.abs(s - b.s) < b.hb + (m || 0));
const dBoca = (s, sd) => { let d = 1e9; for (const b of JUAN.bocas) if (b.sd === sd) d = Math.min(d, Math.abs(s - b.s) - b.hb); return d; };
const retiro = (s, sd) => { const d = dBoca(s, sd); if (d >= RAD) return 0; const q = Math.max(0, d) - RAD; return RAD - Math.sqrt(Math.max(0, RAD * RAD - q * q)); };

export function buildJuanB() {
  if (!JUAN.listo || JUAN.ready) return;
  const O = new Obra('juan-b'), M = materiales(), R = rnd(2626), Ba = O.buf(M.asf, false, 2), Bn = O.buf(M.con, false, 2), Bv = O.buf(M.pas, false, 2), Bp = O.buf(M.pint, false, 3), BLA = C('#ecece6'), AMA = C('#e3b21c'), GRIS = C('#cfcdc5'), LOSA = C('#c9c5ba');
  /* cebras: antes de cada cruce de calles con las dos bocas y al llegar a la Circunvalar (estimadas) */
  const Z = [176, 300, 452, 606].map(s => { for (const sd of [1, -1]) { const b = boca(s, sd, 3); if (b) s = b.s - b.hb - 4; } return s; });
  const esp = []; for (const b of JUAN.bocas) for (const g of [-1, 1]) for (const f of [0, .1, .3, .6, 1]) esp.push(b.s + g * (b.hb + RAD * f)); let SS = esp.filter(s => s > S0 + .3 && s < S1 - .3); for (let s = S0; s <= S1; s += PASO) if (!esp.some(e => Math.abs(e - s) < .8)) SS.push(s); SS.push(S1); SS.sort((a, b) => a - b); SS = SS.filter((s, i) => !i || s - SS[i - 1] > .06);
  const banda = (B, sd, s0, s1, a0, a1, b0, b1, dz, t, col) => { const A0 = p3(s0, sd * a0, dz), A1 = p3(s1, sd * a1, dz), B1 = p3(s1, sd * b1, dz), B0 = p3(s0, sd * b0, dz); if (sd > 0) B.quad(A0, A1, B1, B0, [a0 / t, s0 / t, a1 / t, s1 / t, b1 / t, s1 / t, b0 / t, s0 / t], col); else B.quad(B0, B1, A1, A0, [b0 / t, s0 / t, b1 / t, s1 / t, a1 / t, s1 / t, a0 / t, s0 / t], col); };
  const canto = (sd, s0, s1, e0, e1, za, zb, fuera) => { const a = p3(s0, sd * e0, 0), b = p3(s1, sd * e1, 0), q = (p, z) => [p[0], p[1], p[2] + z]; if ((sd > 0) !== !!fuera) Bn.quad(q(a, za), q(b, za), q(b, zb), q(a, zb), null, GRIS); else Bn.quad(q(b, za), q(a, za), q(a, zb), q(b, zb), null, GRIS); };
  for (let j = 0; j < SS.length - 1; j++) { const s0 = SS[j], s1 = SS[j + 1], sm = (s0 + s1) / 2, c0 = medio(s0), c1 = medio(s1), h0 = KI(s0) - c0, h1 = KI(s1) - c1;
    for (const f of [-1, -.5, 0, .5]) banda(Ba, 1, s0, s1, c0 + h0 * f, c1 + h1 * f, c0 + h0 * (f + .5), c1 + h1 * (f + .5), ZC, 12);
    for (const sd of [1, -1]) { const k0 = kerb(s0, sd), k1 = kerb(s1, sd), verde = sd < 0 && sm > 190 ? 1.3 : 0, an = AND + verde;
      if (boca(sm, sd)) { banda(Ba, sd, s0, s1, k0, k1, k0 + an + .6, k1 + an + .6, ZC, 12); continue; }
      const w0 = retiro(s0, sd), w1 = retiro(s1, sd); if (w0 + w1 > .01) banda(Ba, sd, s0, s1, k0, k1, k0 + w0, k1 + w1, ZC, 12); const a0 = k0 + w0, a1 = k1 + w1; canto(sd, s0, s1, a0, a1, ZC - .03, ZA); banda(Bn, sd, s0, s1, a0, a1, a0 + BORD, a1 + BORD, ZA, 3, GRIS);
      const v = verde && dBoca(sm, sd) > 5 && !Z.some(z => Math.abs(z - sm) < 4) ? 1.55 : 0; if (v) banda(Bv, sd, s0, s1, a0 + BORD, a1 + BORD, k0 + v, k1 + v, ZA - .03, 4); banda(Bn, sd, s0, s1, v ? k0 + v : a0 + BORD, v ? k1 + v : a1 + BORD, k0 + an, k1 + an, ZA, 3, LOSA); canto(sd, s0, s1, k0 + an, k1 + an, -.4, ZA, true); } }
  /* pintura: doble línea amarilla, trazos entre carriles, bordes, cebras y líneas de pare */
  const pinta = (s0, s1, f, a, b, col) => { const n = Math.max(1, Math.ceil((s1 - s0) / 4)); for (let i = 0; i < n; i++) { const u = lerp(s0, s1, i / n), v = lerp(s0, s1, (i + 1) / n), o = s => medio(s) + (KI(s) - medio(s)) * f; Bp.quad(p3(u, o(u) + a, ZC + .016), p3(v, o(v) + a, ZC + .016), p3(v, o(v) + b, ZC + .016), p3(u, o(u) + b, ZC + .016), [u / 2, a / 2, v / 2, a / 2, v / 2, b / 2, u / 2, b / 2], col); } }, enZ = (s, m) => Z.some(z => Math.abs(z - s) < m), cruce = s => boca(s, 1) && boca(s, -1);
  for (let s = S0; s < S1 - PASO; s += PASO) { if (enZ(s + 2, 4)) continue; if (!cruce(s + 2) && s < S1 - 42) { pinta(s, s + PASO, 0, .06, .18, AMA); pinta(s, s + PASO, 0, -.18, -.06, AMA); } if (!boca(s + 2, 1, 2)) pinta(s, s + PASO, 1, -.32, -.2, BLA); if (!boca(s + 2, -1, 2)) pinta(s, s + PASO, -1, .2, .32, BLA); }
  for (let s = S0 + 3; s < S1 - 4; s += 9) if (!enZ(s + 1.5, 6) && !cruce(s + 1.5)) for (const f of [-.5, .5]) pinta(s, s + 3, f, -.06, .06, BLA);
  for (const z of Z) { const a = KD(z) + .4, b = KI(z) - .4; for (let o = a; o < b - .5; o += 1) { const m = medio(z); pinta(z - 1.8, z + 1.8, 0, o - m, o - m + .5, BLA); } pinta(z - 3.6, z - 3.2, 0, KD(z) - medio(z) + .3, -.3, BLA); pinta(z + 3.2, z + 3.6, 0, .3, KI(z) - medio(z) - .3, BLA); }
  /* al llegar a la Circunvalar, el separador pintado: círculos blancos y ocres entre topes amarillos (Street View, enero de 2026) */
  { const OCRE = C('#b98a3e'), GR = C('#b9b9b2'), an = s => 1.7 * smooth(S1 - 46, S1 - 18, s), z0 = Z[3]; for (let s = S1 - 40; s < S1 - 1; s += 1.5) { if (Math.abs(s - z0) < 4) continue; for (const g of [-1, 1]) { const p = pt(s, medio(s) + g * an(s)), q = at(s); box(O.parts, p, suelo(p[0], p[1]) + ZC, .8, .16, .08, [q[2], q[3]], M.tach, false); }
      for (let k = 0; k < 2; k++) { const w = an(s) - .3, o = medio(s) + (R() * 2 - 1) * Math.max(0, w - .3), rr = Math.min(.55, .2 + R() * .4), c = p3(s + R(), o, ZC + .02), col = R() < .5 ? OCRE : GR; if (w < rr) continue; for (let i = 0; i < 12; i++) { const f = i / 12 * 6.2832, h = (i + 1) / 12 * 6.2832; Bp.tri(c, [c[0] + Math.cos(f) * rr, c[1] + Math.sin(f) * rr, c[2]], [c[0] + Math.cos(h) * rr, c[1] + Math.sin(h) * rr, c[2]], [0, 0, .3, 0, .3, .3], col); } } } }
  /* los edificios que faltaban en la base */
  const PIS = { 1588088093: 8, 1588088095: 7, 1588088090: 2, 1588088091: 2, 1597816762: 3, 1583426518: 3, 1125209970: 6 }, TIN = [[1, 1, 1], [1, .96, .88], [.93, .97, 1], [1, .93, .86]];
  D.edif.forEach(([P, z, e, id], i) => { if (!P || P.length < 3) return; const Q = areaP(P) < 0 ? P.slice().reverse() : P; let zs = 0; for (const p of Q) zs += suelo(p[0], p[1]); zs = zs / Q.length + .15; let n = z ? Math.max(1, Math.round((z - zs) / 3.5)) : PIS[id] || 2; const zG = z && n < 4 ? z - n * 3.5 - .4 : zs; O.edificio(Q, [], { n, e, r: e === 'cas' ? 'cua' : 'losa', m: 'teja', z0: Math.max(zG, zs - .4), col: TIN[i % 4] }, i * 1.7); JUAN.edificios++; });
  /* árboles de la foto aérea: hilera del suroriente desde la subida y algunos al otro lado */
  const pon = (s, o, h, e) => { const p = pt(s, o); arbol(p[0], p[1], h, e, { z: suelo(p[0], p[1]) + ZA - .1 }); JUAN.arboles++; }, ES = ['saman', 'ficus', 'mango', 'guayacan', 'rosado', 'saman', 'almendro'];
  for (let s = 196; s < S1 - 4; s += 9 + R() * 5) if (!boca(s, -1, 3.5) && !enZ(s, 4)) { const e = ES[(R() * 7) | 0]; pon(s, KD(s) - .85, e === 'saman' ? 10 + R() * 3 : 6 + R() * 3, e); }
  for (let s = 306; s < S1 - 4; s += 17 + R() * 12) if (!boca(s, 1, 3.5) && !enZ(s, 4)) pon(s, KI(s) + AND + .8, 6 + R() * 3.5, ES[1 + ((R() * 6) | 0)]);
  /* postes de la red en el costado noroccidental, con sus cables */
  { const F = []; for (let s = 30; s < S1; s += 34) { let u = s; const b = boca(u, 1, 3); if (b) u = b.s + b.hb + 3.2; const p = pt(u, KI(u) + .55), z = suelo(p[0], p[1]) + ZA; cyl(O.parts, p, z - .3, .15, .1, 9.3, O.M.hormigon, 8); const q = at(u), n = [-q[3], q[2]]; beam(O.parts, [p[0] - n[0] * .8, p[1] - n[1] * .8, z + 8.6], [p[0] + n[0] * .8, p[1] + n[1] * .8, z + 8.6], .09, .09, O.M.oscuro); F.push([p, z + 8.7, n]); }
    const Bc = O.buf(M.negro, false); for (let i = 1; i < F.length; i++) for (const o of [-.7, 0, .7]) { const a = F[i - 1], b = F[i], v = (t, dz) => [lerp(a[0][0] + a[2][0] * o, b[0][0] + b[2][0] * o, t), lerp(a[0][1] + a[2][1] * o, b[0][1] + b[2][1] * o, t), lerp(a[1], b[1], t) - Math.sin(Math.PI * t) * .55 + dz]; for (let k = 0; k < 5; k++) Bc.quad(v(k / 5, 0), v((k + 1) / 5, 0), v((k + 1) / 5, .03), v(k / 5, .03)); } }
  /* carros: suben por la derecha (o < medio) y bajan por la izquierda */
  for (const f of [-.75, -.25, .25, .75]) for (let s = S0 + 10 + R() * 40; s < S1 - 6; s += 26 + R() * 70) { if (enZ(s, 6)) continue; const q = at(s), p = pt(s, medio(s) + (KI(s) - medio(s)) * f), g = f < 0 ? 1 : -1, h = 2, za = suelo(...pt(s - h, 0)), zb = suelo(...pt(s + h, 0)); auto(O, M, p, [q[2] * g, q[3] * g], R() < .2 ? 7 : (R() * 7) | 0, (za + zb) / 2 + ZC); JUAN.carros++; }
  const g = O.fin(); G.scene.add(g); JUAN.group = g; JUAN.tri = O.tri; JUAN.ready = true;
}
