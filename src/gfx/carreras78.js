/* Carreras 7.ª y 8.ª de Pereira, del viaducto a la calle 33 (sector del cementerio San Camilo), casa por casa como se ven en Street View (2024-2026).
   El motor (lotes, fachadas pintadas, calzada, andenes, postes) es el de calle.js. Las dos carreras cambian de ancho y de oficio cada pocas cuadras,
   así que van por tramos: cada archivo c78tN.js trae las tablas de su tramo y aquí está lo común:
   · tramo(cfg) arma una calle() con las abscisas en x del mapa (las casas se escriben por su x, que es como se midieron en las fotos);
   · libres: casas que se ven en la calle y el mapa no trae; se levantan enteras, con su volumen y su fachada;
   · lo pintado en el piso, el carril del Megabús, cebras, puestos con sombrilla, exhibidores de los almacenes, farolas y árboles de andén. */
import * as THREE from 'three';
import { clamp, lerp, hash2 } from '../util.js';
import { W, CELL } from '../world.js';
import { tex } from './landmarks.js';
import { Buf } from './victoria.js';
import { calle, N, S, CAL, rgb, enF, casa, caja, barra, tubo, disco, relieve, gt } from './calle.js';
import { arbol } from './arboles.js';
import { parqueado } from './megabusmodelo.js';
import { EJE6, EJE7, EJE8 } from './carreras78data.js';

export const C78 = { tramos: [], group: null };
export const A = (t, bg, fg, sub, o) => Object.assign({ t, bg, fg }, sub ? { sub } : {}, o || {});

/* ───────── pinceladas comunes de los pintores propios ───────── */
export const pie = (d, w) => d.g(0, -1.2, w, 1.8, 'rgba(45,38,30,0)', 'rgba(45,38,30,.32)');
export const sucia = (d, w, h, k) => { for (let q = 0, m = Math.round(w * (k || .8)); q < m; q++) { const x = d.R() * w, l = .5 + d.R() * 1.8; d.g(x, h - l, .1 + d.R() * .25, l, 'rgba(40,36,30,.24)', 'rgba(40,36,30,0)'); } };
/* un local abierto: estantes y mercancía de los colores dados, con su luz de noche */
export const local = (d, x, y, w, h, cols, o) => { o = o || {}; d.g(x, y, w, h, o.c0 || '#26231f', o.c1 || '#4a443a'); for (let r = 0; r < Math.floor((h - .5) / .5); r++) for (let q = x + .12; q < x + w - .25; q += .26) if (d.R() < .85) d.f(q, y + .35 + r * .5, .2, .24 + d.R() * .16, cols[(d.R() * cols.length) | 0]); d.lit(x, y, w, h, o.lit || 'rgba(255,232,190,.85)'); d.f(x - .04, y + h, w + .08, .07, 'rgba(0,0,0,.4)'); };
/* letrero con caja */
export const letrero = (d, x, y, w, h, t, bg, fg, sub, o) => { o = o || {}; d.f(x - .03, y - .03, w + .06, h + .06, 'rgba(0,0,0,.35)'); d.f(x, y, w, h, bg); d.lit(x, y, w, h, 'rgba(255,255,255,.18)'); d.t(t, x + w / 2, y + h * (sub ? .62 : .5), h * (sub ? .36 : .5), fg, { mw: w * .92, wt: '900', it: o.it, ff: o.ff, lit: fg }); if (sub) d.t(sub, x + w / 2, y + h * .22, h * .17, o.fg2 || fg, { mw: w * .92, lit: o.fg2 || fg }); };
export const ventanas = (d, x, y, w, h, n, o) => { const m = w / n; for (let k = 0; k < n; k++) { const a = x + m * (k + .5) - m * (o && o.k || .36), b = m * 2 * (o && o.k || .36); if (o && o.marco) d.f(a - .12, y - .12, b + .24, h + .24, o.marco); d.gl(a, y, b, h, Object.assign({ c0: '#73858f', c1: '#26323a', m: b / 2, fr: '#e6e3da', lit: d.R() < .4 ? 'rgba(255,220,160,.55)' : null }, o)); } };

const EJES = { 6: EJE6, 7: EJE7, 8: EJE8 };
/* corrimiento del eje a cada x: [[x, desvío]…], con enlace entre puntos */
const deX = (T, x) => { if (typeof T === 'number') return T; if (x <= T[0][0]) return T[0][1]; for (let k = 1; k < T.length; k++) if (x <= T[k][0]) return lerp(T[k - 1][1], T[k][1], (x - T[k - 1][0]) / (T[k][0] - T[k - 1][0])); return T[T.length - 1][1]; };
function ejeDe(cra, x0, x1, corr) {
  const E = EJES[cra], Y = x => { let k = 1; while (k < E.length - 1 && E[k][0] < x) k++; const a = E[k - 1], b = E[k], t = (x - a[0]) / (b[0] - a[0]); return [lerp(a[1], b[1], t), (b[1] - a[1]) / (b[0] - a[0])]; };
  const X = new Set([x0, x1]); for (let x = Math.ceil(x0 / 12) * 12; x < x1 - 4; x += 12) if (x > x0 + 4) X.add(x);
  return [...X].sort((a, b) => a - b).map(x => { const [y, m] = Y(x), l = Math.hypot(1, m), d = deX(corr || 0, x); return [x - m / l * d, y + d / l]; });
}

/* cfg (en x del mapa, de occidente a oriente): cra 6|7|8 · x0, x1 · corr · HW · cruces [[x, nombre, {semáforo, cebra}]…] · casas [[lado, x0, x1, {spec}]…] ·
   libres [[lado, x0, x1, {spec}, retiro, fondo]…] · y lo demás, como en calle.js. */
export function tramo(cfg) {
  const x0 = cfg.x0, x1 = cfg.x1, M = 40, AX = ejeDe(cfg.cra, x0 - M, x1 + M, cfg.corr), AD = [0]; for (let k = 1; k < AX.length; k++) AD.push(AD[k - 1] + Math.hypot(AX[k][0] - AX[k - 1][0], AX[k][1] - AX[k - 1][1]));
  const s = x => { let k = 1; while (k < AX.length - 1 && AX[k][0] < x) k++; const a = AX[k - 1], b = AX[k]; return AD[k - 1] + (x - a[0]) / (b[0] - a[0]) * (AD[k] - AD[k - 1]); };
  const CR = cfg.cruces, HW = cfg.HW, SENT = cfg.cra === 8 ? 1 : -1;
  const eje = () => { const P = [], d = (x, y) => { let m = 1e9; for (let k = 1; k < AX.length; k++) { const a = AX[k - 1], b = AX[k], sx = b[0] - a[0], sy = b[1] - a[1], t = clamp(((x - a[0]) * sx + (y - a[1]) * sy) / (sx * sx + sy * sy), 0, 1); m = Math.min(m, Math.hypot(a[0] + sx * t - x, a[1] + sy * t - y)); } return m; };
    for (const r of W.roads) { if (r.cls > 6 || !r.P || P.includes(r.P)) continue; const Q = r.P; let n = 0, m = 0;
      for (let k = r.a; k < r.b; k++) { const ux = Q[k * 2 + 2] - Q[k * 2], uy = Q[k * 2 + 3] - Q[k * 2 + 1], l = Math.hypot(ux, uy); if (l < .5 || Math.abs(ux / l) < .93) continue; for (const t of [.1, .5, .9]) { const x = Q[k * 2] + ux * t, y = Q[k * 2 + 1] + uy * t; if (x < x0 || x > x1) continue; n++; if (d(x, y) < 6) m++; } }
      if (n && m / n > .7) P.push(Q); }
    return P.length || cfg.sinVia ? { AX, P } : null; };   /* sinVia: el mapa no trae esa calzada (la 6.ª entre las calles 22 y 24, solo de buses) */
  if (cfg.vario) for (const q of [...cfg.casas.map(r => r[3]), ...(cfg.libres || []).map(r => r[3])]) { q.va = 1; for (const m of q.multi || []) m[2].va = 1; }
  const tabla = cfg.casas.map(r => [r[0], s(r[1]), s(r[2]), r[3]]);
  const X = { s, cfg, HW, SENT, CR: CR.map(c => s(c[0])) };
  const T = calle(Object.assign({}, cfg.motor, {
    id: cfg.id, rotulo: 'Cra. ' + cfg.cra, piso: cfg.piso, hondo: 60, lot1: cfg.lot1 ? s(cfg.lot1) : s(x1) - 3.6, calles: CR.map(c => c[1]), eje, HW, BOCA: cfg.BOCA || 3.6, anden: cfg.anden || 3.3, S0: s(x0), S1: s(x1), cruces: CR.map(c => s(c[0])), tabla, esp: cfg.esp, sentido: SENT,
    semilla: cfg.semilla, lienzo: cfg.lienzo || [2048, 2048], paramento: (cfg.paramento || []).map(p => [p[0], s(p[1]), s(p[2]), p[3]]), hwFarola: HW, farola: cfg.farola === undefined ? -1 : cfg.farola, pasa: true,
    sinRemate: (i, sd, f) => (i === 0 && f < 0 && cfg.vecino) || (cfg.remate && !cfg.remate(i, sd, f)), salta: l => (cfg.salta || []).some(q => q[0] === l.sd && l.s0 > s(q[1]) - .3 && l.s1 < s(q[2]) + .3),
    comercio: cfg.comercio === undefined ? () => .8 : () => cfg.comercio, postes: cfg.postes === undefined ? S : cfg.postes, posteCol: cfg.posteCol || [.6, .59, .56], tono: cfg.tono || 1, libre: cfg.libre ? (q, sd) => cfg.libre(q, sd, s) : undefined,
    sinPoste: cfg.sinPoste ? q => cfg.sinPoste(q, s) : undefined, prep: c => { prep(Object.assign(X, { ctx: c })); if (cfg.prep) cfg.prep(X); }, calcos: c => calcos(X, c), carros: (c, L, TAXI) => carros(X, c, L, TAXI), piezas: c => piezas(X, c) }));
  const t = { cfg, C: T.C, prep: T.prep, build: T.build, s }; C78.tramos.push(t); return t;
}

function prep(X) {
  if (X.cfg.estaciones) W.carrilPropio = (W.carrilPropio || []).concat(X.cfg.estaciones);   /* a esas estaciones no les pinta el carril megabus.js: lo trae este tramo */
  { /* la calzada del mapa no se tiende debajo de la nuestra: desde ciertos ángulos se asomaba por encima; las que cruzan pasan por debajo */
    const { st, S0, S1, HW, vias } = X.ctx, corta = (P, m) => { const pv = P.sinCalzada; P.sinCalzada = (x, y) => { if (pv && pv(x, y)) return true; const q = st(x, y); return q[0] > S0 + .4 && q[0] < S1 - .4 && Math.abs(q[1]) < HW + m; }; };
    for (const P of vias) corta(P, 1.5); for (const P of X.ctx.C.otros || []) corta(P, -.5);
    if (W.junc) for (const J of W.junc) { const q = st(J.x, J.y); if (q[0] > S0 + 1 && q[0] < S1 - 1 && Math.abs(q[1]) < HW + 1) { J.sinAnden = true; J.plano = true; J.lift = -10; } } }
  const { ctx, cfg, s } = X;
  /* árboles de andén: [x, lado, alto, especie, retiro] */
  for (const [x, sd, h, esp, o] of cfg.arboles || []) { const p = ctx.pt(s(x), sd * (o || ctx.HW + 1.1)); arbol(p[0], p[1], h, esp, { z: gt(p[0], p[1]) + .2 }); }
}

function calcos(X, c) {
  const { cfg, s, SENT } = X, { BK, CC, at, pt, calco } = c;
  BK.i.splice(0, (CC.length - 1) * 2 * 6);   /* el nombre que se lee en las fotos sobre la calzada lo pone el visor, no está pintado */
  for (const [x, o] of cfg.flechas || []) { const q = at(s(x)), p = pt(s(x), o); calco(p[0], p[1], -q[2] * SENT, -q[3] * SENT, 3.6, 1.2, CAL.flecha); }
}

/* el tráfico: filas [desvío, densidad, taxis, x0, x1] en el sentido de la carrera; parqueados [x, desvío, giro, 0|1|2] */
const COL = [0xd6d6d1, 0xb4b7bc, 0x8d9096, 0x2a2c30, 0x1a1a1c, 0xa8322a, 0x2f4f8a, 0xd8d2c0];
function carros(X, c, L, TAXI) {
  const { cfg, s, SENT } = X, G = SENT < 0 ? Math.PI : 0;
  (cfg.trafico || []).forEach(([o, dens, tx, a, b], fi) => { for (let q = s(a === undefined ? cfg.x0 : a) + 5 + fi * 3, k = 0; q < s(b === undefined ? cfg.x1 : b) - 5; k++) { const r = hash2(k * 1.7 + fi * 11, cfg.semilla * .01 + 3.3); if (!X.CR.some(z => Math.abs(z - q) < 6.5) && r < dens) L.push(q, o + (hash2(k, fi + 8) - .5) * .16, G, hash2(k, fi + 5.1) < tx ? TAXI : COL[(hash2(k, fi + 2.2) * COL.length) | 0], 1); q += r < dens * .5 ? 6.2 : 8 + r * 14; } });
  for (const [x, o, a, t] of cfg.parqueados || []) L.push(s(x), o, a + G, t ? TAXI : COL[(x | 0) % COL.length], 1);
}

const TELAS = ['#e8e4da', '#c83a4a', '#2f5fb0', '#1c1c20', '#e0b030', '#3f9a5a', '#d87a3a', '#8a4a9a', '#e08aa8'];
function piezas(X, c) {
  const { cfg, s, HW, SENT } = X, { C, CC, L, at, pt, p3, QN, QS, BL, Fd, grp, marcoEje, BOCA, ZA, ZC, S0, S1 } = c, zC = ZC + .03;
  const BT = new Buf(), BV = new Buf(), bla = [.9, .9, .88], ama = [.93, .72, .1], roj = rgb('#ad4a3c'), azu = rgb('#2a62b8'), ne = [.07, .07, .08];
  const tira = (a, b, o0, o1, col, z) => { const n = Math.max(1, Math.ceil((b - a) / 2.2)); for (let k = 0; k < n; k++) { const q = lerp(a, b, k / n), r = lerp(a, b, (k + 1) / n); BT.quad(p3(q, o0, z || zC), p3(r, o0, z || zC), p3(r, o1, z || zC), p3(q, o1, z || zC), null, col); } };
  const cuelga = (sd, q) => (sd > 0 ? QN : QS).push(Object.assign({ below: 1.1, k: 1 }, q));
  /* el muro que mira a la calle en el costado sd, de x a a x b, con retiro of */
  const frente = (sd, a, b, of) => { const p = pt(sd > 0 ? s(a) : s(b), sd * of), q = pt(sd > 0 ? s(b) : s(a), sd * of), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, tx = (q[0] - p[0]) / l, ty = (q[1] - p[1]) / l; return { a: p, c: q, l, tx, ty, nx: ty, ny: -tx }; };
  Object.assign(X, { c, BT, tira, cuelga, frente, bla, ama, roj, azu, ne, zC, lote: (sd, x) => L.find(l => l.sd === sd && l.s0 < s(x) && l.s1 > s(x)) });

  /* 1. casas que el mapa no trae */
  for (const [sd, a, b, sp, of, fondo] of cfg.libres || []) {
    const F = frente(sd, a, b, of), w = F.l, h = sp.h || [0, 4.1, 6.6, 9.4, 12.3, 15.2][sp.n || 1], g = (gt(F.a[0], F.a[1]) + gt(F.c[0], F.c[1])) / 2, zb = g + ZA - .02, fo = fondo || 8;
    caja(BV, F, .01, w - .01, -fo, -.02, zb - 1.6, zb + h, rgb(sp.lat || sp.w));
    for (const [f0, f1, q] of sp.multi || [[0, 1, sp]]) { const u0 = w * f0, a = w * (f1 - f0); cuelga(sd, { p0: enF(F, u0, .05, 0), p1: enF(F, u0 + a, .05, 0), z0: zb, z1: zb + h, w: a, h, paint: q.esp ? cfg.esp[q.esp] : casa(q, false, null) }); if (!q.esp) relieve(BL, F, u0, a, zb, h, q, q.g || ''); }
    /* la casa de esquina lleva fachada también en el costado: lado 1, el oriente; -1, el occidente */
    if (sp.lado) { const fin = (sp.lado > 0) === (sd > 0), P = o => enF(F, fin ? w + .05 : -.05, o, 0); cuelga(sd, { p0: fin ? P(0) : P(-fo), p1: fin ? P(-fo) : P(0), z0: zb, z1: zb + h, w: fo, h, k: .7, paint: sp.esp ? cfg.esp[sp.esp] : casa(sp, false, null) }); }
  }
  /* el piso delante de los edificios retirados, donde no llega el andén */
  if (cfg.vario) for (const l of L) { const o0 = HW + (cfg.anden || 3.3) - .05; if (l.off < o0 + .15) continue; for (let q = l.s0 - .2; q < l.s1 + .2; q += 1.5) for (let o = o0; o < l.off + .3; o += 1.5) { const r = Math.min(l.s1 + .2, q + 1.5), e = Math.min(l.off + .3, o + 1.5), k = .9 + hash2(q, o) * .16; BT.quad(p3(q, l.sd * o, ZA + .01), p3(r, l.sd * o, ZA + .01), p3(r, l.sd * e, ZA + .01), p3(q, l.sd * e, ZA + .01), null, [.52 * k, .51 * k, .48 * k]); } }
  /* 2. rayas: [tipo, x0, x1, desvío, ancho, color]; tipo c corrida, t a trazos; en las esquinas se cortan */
  const K = { b: bla, a: ama, r: roj, z: azu };
  for (const [t, a, b, o, w, col] of cfg.rayas || []) { let q = s(a); const f = s(b), paso = t === 't' ? 7 : 1e9; while (q < f - .1) { const z = X.CR.find(z => z + BOCA + 1 > q && z - BOCA - 1 < f); let e = Math.min(f, z !== undefined ? z - BOCA - 1 : f); if (e > q) { if (t === 't') for (let u = q; u < e - 1; u += paso) tira(u, Math.min(e, u + 2.8), o - w / 2, o + w / 2, K[col || 'b']); else tira(q, e, o - w / 2, o + w / 2, K[col || 'b']); } q = z !== undefined ? z + BOCA + 1 : f; } }
  /* 3. cebras de cada bocacalle: 'b' blanca, 'z' blanca y azul; a los dos lados o solo donde diga la lista */
  CC.forEach((z, i) => { const o = (cfg.cruces[i] || [])[2] || {}; if (!o.cebra) return; for (const [k, a] of [[-1, z - BOCA - 3.4], [1, z + BOCA + .5]]) { if ((o.solo && o.solo !== k) || a < S0 + .3 || a + 2.8 > S1) continue; for (let q = -HW + .3; q < HW - .35; q += .92) { tira(a, a + 2.8, q, q + .48, bla); if (o.cebra === 'z') tira(a, a + 2.8, q + .48, Math.min(q + .92, HW - .1), azu); } } });
  /* 4. el andén a rayas amarillas y negras de los parqueaderos: [lado, x0, x1] */
  for (const [sd, a, b] of cfg.andenRayas || []) { const f = s(b); for (let q = s(a), k = 0; q < f; q += .9, k++) { const o0 = HW + .25, o1 = Fd(sd, q) - .05, z = ZA + .012; BT.quad(p3(q, sd * o0, z), p3(Math.min(f, q + .5), sd * o0, z), p3(Math.min(f, q + 1.1), sd * o1, z), p3(Math.min(f, q + .6), sd * o1, z), null, [.9, .74, .16]); } }
  /* 5. puestos de andén: [lado, x, color de sombrilla, retiro] con su carreta y su mercancía */
  (cfg.puestos || []).forEach(([sd, x, col, o], k) => { const F = marcoEje(s(x), sd * (o || HW + 1)), z = gt(F.a[0], F.a[1]) + ZA, cs = [rgb(col), k % 2 ? [.92, .9, .84] : rgb(col).map(v => v * .72)]; tubo(BL, F.a[0], F.a[1], z, z + 2.2, .025, .025, [.7, .7, .7], 5);
    for (let j = 0; j < 8; j++) { const a0 = j / 8 * 6.2832, a1 = (j + 1) / 8 * 6.2832, P = a => enF(F, Math.cos(a) * 1.15, Math.sin(a) * 1.15, z + 1.95); BL.tri(enF(F, 0, 0, z + 2.38), P(a0), P(a1), null, cs[j % 2]); BL.quad(P(a0), P(a1), [P(a1)[0], P(a1)[1], z + 1.8], [P(a0)[0], P(a0)[1], z + 1.8], null, cs[j % 2]); }
    caja(BL, F, -.8, .8, -.45, .45, z + .35, z + .85, [[.55, .38, .22], [.3, .5, .34], [.78, .78, .74]][k % 3]); for (let j = 0; j < 10; j++) { const u = -.68 + (j % 5) * .32, v = j < 5 ? -.2 : .2, p = enF(F, u, v, 0); tubo(BL, p[0], p[1], z + .85, z + 1.02, .13, .09, rgb(['#e07a2a', '#c8322a', '#d8c030', '#5a9a3a', '#e8a83a'][(j + k) % 5]), 6); } for (const u of [-.6, .6]) disco(BL, F, u, -.52, -.46, z + .2, .2, ne, 8); });
  /* 6. exhibidores de los almacenes: [lado, x, largo, tipo]: 'ropa' percheros, 'cascos', 'sillas' muebles, 'tablero' aviso de caballete, 'frutas' */
  (cfg.exhibe || []).forEach(([sd, x, w, t, col], k) => { const o = Fd(sd, s(x)) - .42, F = marcoEje(s(x), sd * o), z = gt(F.a[0], F.a[1]) + ZA;
    if (t === 'ropa') { for (const u of [0, w]) caja(BL, F, u - .02, u + .02, -.02, .02, z, z + 1.65, [.75, .75, .77]); caja(BL, F, 0, w, -.02, .02, z + 1.62, z + 1.66, [.75, .75, .77]); for (let u = .1, j = 0; u < w - .1; u += .17, j++) caja(BL, F, u, u + .1, -.22, .22, z + 1.6 - .75 - hash2(j, k) * .35, z + 1.58, rgb(TELAS[(hash2(j, k + 3) * TELAS.length) | 0])); }
    else if (t === 'cascos') { for (const h of [.5, 1, 1.5]) { caja(BL, F, 0, w, -.18, .18, z + h - .04, z + h, [.2, .2, .22]); for (let u = .18, j = 0; u < w - .1; u += .34, j++) { const p = enF(F, u, 0, 0); tubo(BL, p[0], p[1], z + h, z + h + .24, .13, .08, rgb(['#1c1c20', '#c8322a', '#e8e8e4', '#2f5fb0', '#e0b030'][(hash2(j, h * 7 + k) * 5) | 0]), 7); } } }
    else if (t === 'sillas') { for (let u = 0, j = 0; u < w - .6; u += 1.05, j++) { const c1 = rgb(['#7a4a2e', '#8a2a2a', '#3a3c44', '#b89a70', '#5a6a4a'][(hash2(j, k) * 5) | 0]); caja(BL, F, u, u + .8, -.35, .35, z + .1, z + .45, c1); caja(BL, F, u, u + .8, sd * .2 - .1, sd * .2 + .1, z + .45, z + .95, c1); } }
    else if (t === 'tablero') { const c1 = rgb(col || '#e8c83a'); BL.quad(enF(F, 0, -.3, z), enF(F, .75, -.3, z), enF(F, .75, 0, z + 1.35), enF(F, 0, 0, z + 1.35), null, c1); BL.quad(enF(F, 0, .3, z), enF(F, .75, .3, z), enF(F, .75, 0, z + 1.35), enF(F, 0, 0, z + 1.35), null, c1.map(v => v * .9)); }
    else if (t === 'colchones') { for (let j = 0; j < 4; j++) caja(BL, F, j * .3, j * .3 + .22, -.4, .4, z, z + 1.8, j % 2 ? [.86, .88, .93] : [.62, .7, .86]); }
    else for (let j = 0; j < w / .5; j++) { caja(BL, F, j * .5, j * .5 + .45, -.3, .3, z, z + .55 + (j % 2) * .1, [.5, .36, .2]); for (let q = 0; q < 6; q++) { const p = enF(F, j * .5 + .08 + (q % 3) * .14, q < 3 ? -.14 : .14, 0); tubo(BL, p[0], p[1], z + .55, z + .74, .08, .05, rgb(['#e07a2a', '#c8322a', '#d8c030', '#5a9a3a', '#e8d8a0'][(j + k) % 5]), 5); } } });
  /* 7. camiones y busetas de caja */
  if (cfg.piezas) cfg.piezas(X);
  /* las esquinas: entre la calzada de la calle que cruza y nuestro andén va concreto, no pasto */
  { const b = (cfg.BOCA || 3.6) + .3, gris = [.4, .4, .39]; for (const c0 of X.CR) { if (c0 - b < S0 || c0 + b > S1) continue; for (const sd of [1, -1]) for (let o = HW - .3; o < HW + 11; o += 1.6) for (let q = -b; q < b - .1; q += b / 2) { const V = [p3(c0 + q, sd * o, .05), p3(c0 + q + b / 2, sd * o, .05), p3(c0 + q + b / 2, sd * (o + 1.6), .05), p3(c0 + q, sd * (o + 1.6), .05)]; if (sd > 0) BV.quad(V[0], V[1], V[2], V[3], null, gris); else BV.quad(V[3], V[2], V[1], V[0], null, gris); } } }
  /* el carril del Megabús: [x0, x1, desvío, 'tache'|'cordon'], cordón gris con taches amarillos o sardinel amarillo corrido; se corta en las esquinas */
  for (const [a, b, o, t] of cfg.separa || []) { const paso = t === 'cordon' ? 1.5 : 1.15; for (let q = s(a); q < s(b) - .2; q += paso) { if (X.CR.some(z => Math.abs(z - q) < BOCA + 3.8)) continue; const F = marcoEje(q, o), g = gt(F.a[0], F.a[1]) + ZC;
    if (t === 'cordon') { caja(BL, F, 0, 1.51, -.16, .16, g - .1, g + .2, [.86, .66, .16]); if (hash2(q, 4) < .3) caja(BL, F, .2, .9, -.165, .165, g - .1, g + .12, [.45, .43, .38]); }
    else { caja(BL, F, 0, 1.16, -.17, .17, g - .1, g + .035, [.62, .62, .6]); caja(BL, F, .2, .72, -.09, .09, g, g + .13, [.94, .68, .1]); } } }
  /* palabras pintadas en el carril: [x, desvío, 'SOLO'], legibles en el sentido de la marcha */
  const LET = { S: '01111,10000,01110,00001,11110', O: '01110,10001,10001,10001,01110', L: '10000,10000,10000,10000,11111', B: '11110,10001,11110,10001,11110', U: '10001,10001,10001,10001,01110' };
  for (const [x, o, t] of cfg.letras || []) [...t].forEach((l, i) => { const m = .56, c0 = SENT * (t.length * m / 2 - i * m); LET[l].split(',').forEach((f, r) => { const q = s(x) - SENT * r * .5; [...f].forEach((v, k) => { if (v === '1') { const w = c0 - SENT * k * .092; tira(Math.min(q, q - SENT * .5), Math.max(q, q - SENT * .5), Math.min(w, w - SENT * .095) + o, Math.max(w, w - SENT * .095) + o, bla); } }); }); });
  /* 8. los articulados del Megabús quietos en su carril */
  for (const [x, o, ab] of cfg.buses || []) parqueado(d => pt(s(x) + d * X.SENT, o), (px, py) => gt(px, py) + ZC + .02, { destino: ab && ab.d || 'CUBA', ruta: ab && ab.r || 'T1', abierto: !!(ab && ab.ab) });
  const mv = BV.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide }), true, 0); if (mv) { mv.name = 'volumen'; grp.add(mv); C.tri += BV.i.length / 3; }
  const m = BT.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }), false, 3); if (m) { m.name = 'pintura'; m.castShadow = false; grp.add(m); C.tri += BT.i.length / 3; }
}
export const prepC78 = () => { for (const t of C78.tramos) t.prep(); }, buildC78 = () => { C78.group = new THREE.Group(); for (const t of C78.tramos) { t.build();
  /* lo menudo se deja de dibujar de lejos: desde el aire solo quedan calzada, andenes, fachadas y volúmenes */
  const M = { relieve: 700, pintura: 700, calcos: 400 }; if (t.C.group) t.C.group.traverse(o => { if (o.isLineSegments) o.userData.lejos = 450; else if (M[o.name]) o.userData.lejos = M[o.name]; }); } };
export { N, S, rgb, enF, casa, caja, barra, tubo, disco, gt };
export { K } from './calle.js';
