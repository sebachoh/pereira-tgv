/* La avenida Circunvalar por sus dos costados: las casas, locales, clínicas, bancos y torres que le dan la cara entre la calle 13 y la glorieta de Comfamiliar.
   La calzada, los andenes y la ciclorruta son de circunvalar.js; las manzanas con módulo propio (Arboleda, Parque La Julia, Los Alpes, La Rebeca, Movich…) no se tocan.
   · circunfrentesdata.js: la planta y la ficha de cada predio, en el orden de la avenida;
   · circunfrentesfac.js: sus fachadas, pintadas en metros; lo que allí sobresale (avisos, cornisas, balcones, columnas) aquí toma cuerpo;
   · este: muros, cubiertas, antejardines, toldos, pérgolas, mesas, jardineras, motos y carros en batería, vallas, y los postes con su maraña de cables.
   Va por tramos, cada uno con su lienzo y sus mallas, para que solo se dibuje el que se ve. */
import * as THREE from 'three';
import { lerp, clamp } from '../util.js';
import { W } from '../world.js';
import { G } from './scene.js';
import { Obra, Mascara, areaP, dentro, dlinea, bbox, caja as marcoCaja, suelo, hash, TILE } from './bloques.js';
import { atlas } from './pintadas.js';
import { moto, caja, barra, tubo, rgb } from './calle.js';
import { poner } from './carros.js';
import { arbol } from './arboles.js';
import { tex } from './landmarks.js';
import { TRK } from './trackgfx.js';
import { CIRC } from './circunvalar.js';
import { FAC } from './circunfrentesfac.js';
import { FAC2 } from './circunfrentesfacb.js';
import { PLANTAS, PREDIOS, PREDIOSO, NEGOCIO } from './circunfrentesdata.js';
import { OESTE, acera } from './circunoeste.js';
import { Buf } from './victoria.js';
import { abre, corta, salones, amuebla, matLocales } from './circunlocales.js';

export const FRE = { listo: false, ready: false, predios: [], tri: 0, fachadas: 0, ocultos: 0, salones: 0, grupos: [] };
const OE = [10.8, 7.8], AJENOS = new Set([1895]);   /* hasta dónde llega el andén por el norte y por el sur; el Club del Comercio tiene módulo propio */
const TRAMOS = [[1, -200, 0], [-1, -200, 0], [1, 0, 300], [1, 300, 562], [1, 562, 960], [1, 960, 1230], [1, 1230, 1500], [-1, 0, 480], [-1, 480, 700], [-1, 700, 1500]];
Object.assign(FAC, FAC2);
const DUROS = ['#3f6b33', '#54803c', '#2f5529', '#6a8f45'];

/* ───────── antes de levantar la ciudad ───────── */
export function prepCircunfrentes() {
  if (!CIRC.listo || !CIRC.st) return; const ORI = { st: CIRC.st, pt: CIRC.pt, e: OE };
  [...PREDIOS, ...PREDIOSO].forEach(([sd, pl, h, fac, op], i) => { const ax = i < PREDIOS.length ? ORI : OESTE, { st, pt } = ax;
    let P; if (typeof pl === 'string') { const q = PLANTAS[pl]; P = []; for (let k = 0; k < q.length; k += 2) P.push([q[k], q[k + 1]]); } else if (pl.length > 4) { P = []; for (let k = 0; k < pl.length; k += 2) P.push([pl[k], pl[k + 1]]); } else { const [a, b, c, e] = pl; P = [pt(a, sd * c), pt(b, sd * c), pt(b, sd * e), pt(a, sd * e)]; }
    if (areaP(P) < 0) P.reverse();
    /* las caras que miran a la avenida; la mayor lleva la fachada */
    const F = []; let s = 0; P.forEach((a, k) => { const b = P[(k + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], q = st(m[0], m[1], 60); if (!q) return; const p = pt(q[0], 0), d = Math.hypot(p[0] - m[0], p[1] - m[1]) || 1, n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], c = (n[0] * (p[0] - m[0]) + n[1] * (p[1] - m[1])) / d; if (c > .55 && l > 1.6) F.push({ k, l, s: q[0], o: Math.abs(q[1]), c, v: l * c - Math.abs(q[1]) * .5 }); });
    if (!F.length) { console.error('circunfrentes: sin frente', pl); return; } F.sort((a, b) => b.v - a.v); s = F[0].s;
    /* esquinas: la cara que da a la bocacalle (E u O) lleva también fachada */
    for (const c of op.esq || '') { let B = null; P.forEach((a, k) => { const b = P[(k + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 4 || F.some(f => f.k === k)) return; const q = pt(s - 1, 0), r = pt(s + 1, 0), v = ((b[1] - a[1]) * (r[0] - q[0]) - (b[0] - a[0]) * (r[1] - q[1])) / l / 2 * (c === 'E' ? 1 : -1); if (v > .7 && (!B || l * v > B.v)) B = { k, l, s, o: F[0].o, c: 0, v: l * v, esq: 1 }; }); if (B) F.push(B); }
    FRE.predios.push({ i, ax, sd, pl, P, b: bbox(P, 0), h, fac, op, F, s, o: F[0].o });
  });
  /* fuera las casas genéricas que ocupan esos predios */
  for (let b = 0; b < W.bN.length; b++) { if (W.bHide[b] || AJENOS.has(b)) continue; const cx = W.bCx[b], cy = W.bCy[b], r = W.bR[b]; if (cx < 3120 || cx > 4720 || cy < 2580 || cy > 3020) continue; const ax = cx < 3331 ? OESTE : ORI, { st } = ax;
    const near = FRE.predios.filter(p => cx + r > p.b[0] && cx - r < p.b[2] && cy + r > p.b[1] && cy - r < p.b[3]);
    const o = W.bOff[b] * 2, Q = []; for (let k = 0; k < W.bN[b]; k++) Q.push([W.V[o + k * 2], W.V[o + k * 2 + 1]]); const bb = bbox(Q, 0); let n = 0, m = 0;
    for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { const x = lerp(bb[0], bb[2], (i + .5) / 12), y = lerp(bb[1], bb[3], (j + .5) / 12); if (!dentro(x, y, Q)) continue; n++; if (near.some(p => dentro(x, y, p.P))) m++; }
    const qc = st(cx, cy, 34), delante = qc && near.concat(FRE.predios.filter(p => p.ax === ax && p.sd * qc[1] > 0 && Math.abs(p.s - qc[0]) < 40)).some(p => { if (p.ax !== ax) return false; const f = p.F[0], A = p.P[f.k], C = p.P[(f.k + 1) % p.P.length], a = st(A[0], A[1], 60), c = st(C[0], C[1], 60); return a && c && p.sd * qc[1] > 0 && qc[0] > Math.min(a[0], c[0]) - 3 && qc[0] < Math.max(a[0], c[0]) + 3 && Math.abs(qc[1]) < Math.max(Math.abs(a[1]), Math.abs(c[1])) + 5; });
    if (delante || m > n * .22 || near.some(p => m && Math.abs(areaP(p.P)) * .5 < m * (bb[2] - bb[0]) * (bb[3] - bb[1]) / 144)) { W.bHide[b] = 1; FRE.ocultos++; } }
  { const m = new Mascara(3120, 2580, 4720, 3020, 2); for (const p of FRE.predios) { m.poli(p.P, 1.5); const { st, pt } = p.ax, f = p.F[0], a = p.P[f.k], b = p.P[(f.k + 1) % p.P.length], qa = st(a[0], a[1], 60), qb = st(b[0], b[1], 60), e = p.sd * p.ax.e[p.sd > 0 ? 0 : 1]; if (qa && qb) m.poli([a, b, pt(qb[0], e), pt(qa[0], e)], 1); } m.aplica(); }
  /* el andén llega hasta estas fachadas */
  CIRC.frente = (x, y) => FRE.predios.some(p => x > p.b[0] && x < p.b[2] && y > p.b[1] && y < p.b[3] && dentro(x, y, p.P));
  FRE.listo = FRE.predios.length > 50;
}

/* ───────── muros de atrás y de los lados ───────── */
let MV = null;
function murales() {
  if (MV) return MV; const std = o => new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: .92, side: THREE.DoubleSide }, o));
  const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }, sucio = (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); for (let k = 0; k < 900; k++) { c.fillStyle = hash(k) < .5 ? 'rgba(90,84,74,.05)' : 'rgba(255,255,255,.1)'; c.fillRect(hash(k * 1.7) * w, hash(k * 2.3) * h, 4 + hash(k * 3.1) * 26, 3 + hash(k * 4.7) * 18); } };
  const vanos = (c, w, h, luz) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = (i + .3) * w / 4, y = (j + .28) * h / 4, a = w / 4 * .4, b = h / 4 * .42, on = hash(i * 7.3 + j * 3.1) < .34; if (luz) { if (on) { c.fillStyle = '#ffd9a0'; c.fillRect(x, y, a, b); } continue; } c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(x - 3, y - 3, a + 6, b + 8); const g = c.createLinearGradient(0, y, 0, y + b); g.addColorStop(0, '#6d7d86'); g.addColorStop(1, '#1d262c'); c.fillStyle = g; c.fillRect(x, y, a, b); c.fillStyle = '#e4e2dc'; c.fillRect(x + a / 2 - 1.5, y, 3, b); c.fillRect(x - 4, y + b, a + 8, 4); } };
  MV = { liso: std({ map: rep(tex(256, 256, sucio)) }), vent: std({ map: rep(tex(512, 512, (c, w, h) => { sucio(c, w, h); vanos(c, w, h); })), emissive: 0xffffff, emissiveMap: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); vanos(c, w, h, 1); })), emissiveIntensity: 0 }), cosa: std({ roughness: .75 }), hoja: std({ roughness: .95 }) };
  MV.vent.userData.night = 1.1; TRK.nightMats = (TRK.nightMats || []).concat([MV.vent]); return MV;
}

/* ───────── un predio ───────── */
function levanta(K, p) {
  const { O, Q, M, Bm, Bw, Bc, Bh } = K, { st, pt } = p.ax, { P, h, op, sd } = p, n = P.length, R = i => hash(p.i * 13.7 + i * 3.31), lado = rgb(op.lado || '#e6e4dd');
  let zM = -1e9, zm = 1e9; for (const f of p.F.slice(0, 1)) for (const t of [0, .5, 1]) { const a = P[f.k], b = P[(f.k + 1) % n], z = suelo(lerp(a[0], b[0], t), lerp(a[1], b[1], t)); zM = Math.max(zM, z); } for (const a of P) zm = Math.min(zm, suelo(a[0], a[1]));
  const z0 = zM + .34, z1 = z0 + h, frentes = new Map(p.F.map((f, i) => [f.k, i])); p.z0 = z0;
  P.forEach((a, k) => { const b = P[(k + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .05) return; const zb = Math.min(suelo(a[0], a[1]), suelo(b[0], b[1])) - .5;
    if (frentes.has(k)) { const pri = !frentes.get(k), nom = pri ? p.fac : p.F[frentes.get(k)].esq ? op.fe || p.fac : p.F[1] && frentes.get(k) === 1 && l > p.F[0].l * .6 ? p.fac : null, q = { p0: a, p1: b, z0, z1, below: clamp(z0 - zb, .4, 6), w: l, h, rel: [] };
      const pinta = nom ? FAC[nom] : FAC.plano, par = nom ? op : Object.assign({}, op, { c: op.lado || '#e6e4dd' }); q.P = P; q.fondo = pri ? op.fon || 4.4 : 1.6; q.op = op; q.pri = pri; q.s = p.s; q.sem = p.i + k * .1; q.neg = nom && (op.int || NEGOCIO[nom]); q.paint = (d, w, hh) => { abre(q, d, !q.neg); d.rel = (x, y, rw, rh, v) => { if (rw > .2 && rh > .12) q.rel.push([Math.max(0, x), y, Math.min(rw, w - Math.max(0, x)), Math.min(rh, hh - y), v]); }; pinta(d, w, hh, par); if (q.below > 1) { const c = nom === 'terrazanegra' || nom === 'cheers' ? '#5d554d' : p.i % 3 ? '#a89f90' : '#8f8a80'; d.f(0, -q.below, w, q.below - .9, c); d.n(0, -q.below, w, q.below - .9, 6, ['rgba(60,54,46,.18)', 'rgba(235,228,214,.16)'], .15, .5); d.f(0, -.95, w, .1, 'rgba(0,0,0,.25)'); } }; q.lado = lado; Q.push(q); if (pri) p.q = q; return; }
    const v = l > 4.5 && h > 5, B = v ? Bw : Bm, m = v ? Math.max(1, Math.round(l / 3.4)) / 4 : l / 6, hv = v ? 3 * 4 : 6, V = z => (z - z0) / hv;
    B.quad([a[0], a[1], zb], [b[0], b[1], zb], [b[0], b[1], z1], [a[0], a[1], z1], [0, V(zb), m, V(zb), m, V(z1), 0, V(z1)], lado); });
  /* cubierta */
  const cj = marcoCaja(P), r = op.r || 'losa'; if (r === 'teja' || r === 'roja') O.cuatroAguas(P, null, z1 - .08, O.T[r], TILE[r], cj, { pend: .34, alto: 2.4 }); else O.tapa(P, null, z1 - (r === 'losa' ? .55 : .25), O.T[r] || O.T.losa, TILE[r] || 4, cj);
  if (r === 'losa') { for (let k = 0; k < 2 + (h > 14 ? 3 : 0); k++) { const u = (R(k) - .5) * cj.L * .6, v = (R(k + 9) - .5) * cj.W * .5, c = cj.pt(u, v), F = { a: c, tx: cj.ux, ty: cj.uy, nx: -cj.uy, ny: cj.ux }; if (!dentro(c[0], c[1], P) || dlinea(c[0], c[1], P, true) < 1.2) continue; if (k === 0 && h > 6) { tubo(Bc, c[0], c[1], z1 - .5, z1 + .75, .62, .55, [.05, .06, .07], 10); } else caja(Bc, F, -.6, .6, -.4, .4, z1 - .5, z1 + .35, [.72, .73, .73]); }
    if (h > 14) { const c = cj.pt(0, 0), F = { a: c, tx: cj.ux, ty: cj.uy, nx: -cj.uy, ny: cj.ux }; caja(Bc, F, -cj.L * .18, cj.L * .18, -cj.W * .2, cj.W * .2, z1 - .5, z1 + 2.4, lado); } }
  /* el frente: marco (u a lo ancho, o hacia la avenida) */
  const f = p.F[0], a = P[f.k], b = P[(f.k + 1) % n], L = f.l, ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, F = { a, tx: ux, ty: uy, nx: uy, ny: -ux }, at = (x, d) => [a[0] + ux * x + uy * d, a[1] + uy * x - ux * d], zg = (x, d) => { const q = at(x, d); return suelo(q[0], q[1]) + .3; };
  p.F0 = F; p.at = at;
  /* antejardín: del borde del andén a la fachada */
  const qa = st(a[0], a[1], 60), qb = st(b[0], b[1], 60), e = p.ax.e[sd > 0 ? 0 : 1];
  if (qa && qb && Math.max(Math.abs(qa[1]), Math.abs(qb[1])) > (p.ax === OESTE ? 10 : 12.4) && Math.min(Math.abs(qa[1]), Math.abs(qb[1])) > e + 1) { const c = op.pis ? rgb(op.pis) : [[.86, .84, .8], [.95, .91, .84], [.68, .67, .66], [.82, .6, .5]][(R(4) * 4) | 0], n0 = K.Bp.c.length, se = Math.sign(qb[0] - qa[0]) * .35, Z = [at(-.35, 0), at(L + .35, 0), pt(qb[0] + se, sd * (e - .1)), pt((qa[0] + qb[0]) / 2, sd * (e - .1)), pt(qa[0] - se, sd * (e - .1))]; O.losa.call({ bs: () => K.Bp }, Z, null, .29, null, 2.6, null, 3); for (let i = n0; i < K.Bp.c.length; i += 3) { K.Bp.c[i] = c[0]; K.Bp.c[i + 1] = c[1]; K.Bp.c[i + 2] = c[2]; } }
  const tras = (x, d) => { const q = at(x, d), s = st(q[0], q[1], 60); return !s || Math.abs(s[1]) > e - 2.4; };   /* no se sale a la franja verde ni a la ciclorruta */
  const mata = (x, d, z, r0) => { const g = rgb(DUROS[(hash(x * 5.1 + d * 9.7 + p.i) * 4) | 0]), q = at(x, d), k = 6; const top = [q[0], q[1], z + r0 * 1.5], P0 = []; for (let i = 0; i < k; i++) { const w = i / k * 6.283; P0.push([q[0] + Math.cos(w) * r0, q[1] + Math.sin(w) * r0]); } P0.forEach((u, i) => { const v = P0[(i + 1) % k]; Bh.quad([lerp(q[0], u[0], .6), lerp(q[1], u[1], .6), z], [lerp(q[0], v[0], .6), lerp(q[1], v[1], .6), z], [v[0], v[1], z + r0 * .8], [u[0], u[1], z + r0 * .8], null, g.map(t => t * .75)); Bh.tri([u[0], u[1], z + r0 * .8], [v[0], v[1], z + r0 * .8], top, null, g); }); };
  if (op.ver) { const [x0, x1, d0, d1] = op.ver, Z = [at(x0 * L, d0), at(x0 * L, d1), at(x1 * L, d1), at(x1 * L, d0)]; if (areaP(Z) < 0) Z.reverse(); O.losa(Z, null, .345, O.S.pas, 4, null, 2.4); for (let x = x0 * L + .5; x < x1 * L - .3; x += .85) mata(x, d0 + .4, zg(x, d0 + .4), .3 + hash(x) * .16); }
  if (op.mur) { const [x0, x1, d, hh, c] = op.mur, k = Math.max(1, Math.round((x1 - x0) * L / 3)); for (let i = 0; i < k; i++) { const u0 = lerp(x0, x1, i / k) * L, u1 = lerp(x0, x1, (i + 1) / k) * L; if (!tras(u0, d + .2)) continue; const z = Math.max(zg(u0, d), zg(u1, d)); caja(Bc, F, u0, u1, d, d + .2, z - .8, z + hh, rgb(c)); caja(Bc, F, u0, u1, d - .04, d + .24, z + hh, z + hh + .06, [.8, .79, .75]); } for (const u of [x0, x1]) if (tras(u * L, d)) caja(Bc, F, u * L - .1, u * L + .1, .02, d, zg(u * L, d / 2) - .8, zg(u * L, d / 2) + hh, rgb(c)); }
  if (op.rej) { const [x0, x1, d, hh] = op.rej; if (tras((x0 + x1) / 2 * L, d)) { for (let u = x0 * L; u <= x1 * L + .01; u += .16) { const z = zg(u, d), m = Math.round((u - x0 * L) / .16) % 12 === 0; caja(Bc, F, u - (m ? .035 : .012), u + (m ? .035 : .012), d - .012, d + .012, z, z + hh, [.1, .1, .11]); } for (const t of [.12, hh - .06]) barra(Bc, [...at(x0 * L, d), zg(x0 * L, d) + t], [...at(x1 * L, d), zg(x1 * L, d) + t], .035, [.1, .1, .11]); } }
  if (op.jar) { const [x0, x1, d] = op.jar, m = Math.max(1, Math.round((x1 - x0) * L / 2.6)); if (tras((x0 + x1) / 2 * L, d + .4)) for (let i = 0; i < m; i++) { const u0 = lerp(x0, x1, i / m) * L + .12, u1 = lerp(x0, x1, (i + 1) / m) * L - .12, z = Math.max(zg(u0, d), zg(u1, d)); caja(Bc, F, u0, u1, d - .2, d + .24, z - .4, z + .5, R(6) < .5 ? [.2, .17, .15] : [.62, .6, .56]); for (let u = u0 + .22; u < u1; u += .4) mata(u, d + .02, z + .46, .24 + hash(u * 3) * .12); } }
  if (op.esc && tras((op.esc[0] + op.esc[1]) / 2 * L, 1)) { const [x0, x1] = op.esc, m = clamp(Math.ceil((z0 + .02 - zg((x0 + x1) / 2 * L, 1.2)) / .16), 1, 8); for (let i = 0; i < m; i++) caja(Bc, F, x0 * L, x1 * L, .02, .5 + (m - 1 - i) * .3, z0 - 1.6, z0 - (m - 1 - i) * .16 + .02, [.7, .68, .63]); for (const u of [x0, x1]) { const u0 = u * L, d = .5 + (m - 1) * .3; barra(Bc, [...at(u0, .1), z0 + .95], [...at(u0, d), z0 - (m - 1) * .16 + .95], .045, [.55, .56, .57]); for (const t of [.12, d]) barra(Bc, [...at(u0, t), z0 - 1], [...at(u0, t), z0 + .95 - (t - .1) / (d || 1) * (m - 1) * .16], .04, [.55, .56, .57]); } }
  if (op.tol) { const [x0, x1, z, d, c] = op.tol, u0 = x0 * L, u1 = x1 * L, A = at(u0, .06), B = at(u1, .06), C = at(u1, d), D = at(u0, d), c0 = rgb(c), zt = z0 + z, zd = zt - d * .32, k = Math.max(1, Math.round((u1 - u0) / 1.1)); Bc.quad([...D, zd], [...C, zd], [...B, zt], [...A, zt], null, c0); for (let i = 0; i < k; i++) { const p0 = at(lerp(u0, u1, i / k), d), p1 = at(lerp(u0, u1, (i + 1) / k), d); Bc.quad([...p0, zd - .24], [...p1, zd - .24], [...p1, zd], [...p0, zd], null, c0.map(t => t * (i & 1 ? .8 : 1))); } Bc.tri([...A, zt], [...A, zd], [...D, zd], null, c0.map(t => t * .7)); Bc.tri([...B, zt], [...C, zd], [...B, zd], null, c0.map(t => t * .7)); }
  if (op.per) { const [x0, x1, d, hh, c] = op.per, u0 = x0 * L, u1 = x1 * L, k = Math.max(1, Math.round((u1 - u0) / 3.2)), c0 = rgb(c), zt = z0 + hh; for (let i = 0; i <= k; i++) { const u = lerp(u0 + .08, u1 - .08, i / k); if (tras(u, d)) caja(Bc, F, u - .06, u + .06, d - .06, d + .06, zg(u, d) - .5, zt, c0); caja(Bc, F, u - .05, u + .05, .02, d + .1, zt, zt + .16, c0); } for (const t of [.1, d]) caja(Bc, F, u0, u1, t - .05, t + .05, zt - .02, zt + .14, c0); for (let u = u0 + .3; u < u1; u += .45) caja(Bc, F, u - .025, u + .025, .05, d + .2, zt + .16, zt + .24, c0); }
  if (op.mes) { const [x0, x1, d0, d1, c] = op.mes, m = Math.max(1, Math.floor((x1 - x0) * L / 2.5)), c0 = rgb(c); for (let i = 0; i < m; i++) { const u = lerp(x0, x1, (i + .5) / m) * L, d = lerp(d0, d1, R(20 + i)) + .1; if (!tras(u, d + .7)) continue; const z = Math.max(zg(u, d), op.esc ? 0 : 0), M0 = [.35, .25, .18], G = { a: at(u, d), tx: ux, ty: uy, nx: uy, ny: -ux };
      disco2(Bc, G, 0, 0, z + .74, .42, M0); caja(Bc, G, -.03, .03, -.03, .03, z, z + .72, [.12, .12, .13]); for (const s of [-1, 1]) { caja(Bc, G, s * .72 - .2, s * .72 + .2, -.2, .2, z + .42, z + .47, M0); caja(Bc, G, s * .9 - .02, s * .9 + .02, -.2, .2, z + .47, z + .9, M0); for (const t of [-.17, .17]) caja(Bc, G, s * .72 - .16, s * .72 - .13, t - .015, t + .015, z, z + .42, [.12, .12, .13]), caja(Bc, G, s * .72 + .13, s * .72 + .16, t - .015, t + .015, z, z + .42, [.12, .12, .13]); }
      if (!op.tol && !op.per && (i & 1) === 0) { caja(Bc, G, -.025, .025, -.025, .025, z + .7, z + 2.5, [.75, .75, .74]); for (let j = 0; j < 8; j++) { const w0 = j / 8 * 6.283, w1 = (j + 1) / 8 * 6.283, g = w => [G.a[0] + Math.cos(w) * 1.25, G.a[1] + Math.sin(w) * 1.25, z + 2.12]; Bc.tri(g(w0), g(w1), [G.a[0], G.a[1], z + 2.62], null, c0.map(t => t * (j & 1 ? .86 : 1))); } } } }
  if (op.mot) { const [x0, x1, d] = op.mot, m = Math.min(7, Math.floor((x1 - x0) * L / .82)), C = ['#b3261e', '#1f2937', '#1d4ed8', '#e5e5e0', '#1b1b1d', '#c98a1a']; for (let i = 0; i < m; i++) { if (R(40 + i) < .18) continue; const u = x0 * L + (i + .5) * .82, g = (R(50 + i) - .5) * .2 - .25, c = Math.cos(g), s = Math.sin(g), nx = uy, ny = -ux, tx = nx * c + ux * s, ty = ny * c + uy * s; if (!tras(u, d + 1)) continue; moto(Bc, { a: at(u, d), tx, ty, nx: -ty, ny: tx }, zg(u, d), C[(R(60 + i) * 6) | 0]); } }
  if (op.car) { const [x0, x1, d] = op.car, m = Math.floor((x1 - x0) * L / 2.7); for (let i = 0; i < m; i++) { if (R(70 + i) < .2) continue; const u = x0 * L + (i + .5) * 2.7, q = at(u, d), s = st(q[0], q[1], 60), o = s ? Math.abs(s[1]) : 0; if (o - 2.2 < e - 2.2 || (o < 17 && d < 2.4)) continue; poner(q, R(80 + i) < .7 ? [-uy, ux] : [uy, -ux], zg(u, d)); } }
  if (op.val) { const [x0, x1, hh] = op.val, u0 = x0 * L, u1 = x1 * L, k = Math.max(2, Math.round((u1 - u0) / 2)), g = [.42, .43, .44]; for (let i = 0; i <= k; i++) { const u = lerp(u0, u1, i / k); barra(Bc, [...at(u, -.8), z1 - .3], [...at(u, -.8), z1 + hh], .08, g); barra(Bc, [...at(u, -2.4), z1 - .3], [...at(u, -.8), z1 + hh * .8], .06, g); } for (const t of [.5, hh * .55, hh]) barra(Bc, [...at(u0, -.8), z1 + t], [...at(u1, -.8), z1 + t], .07, g); for (let i = 0; i < k; i++) barra(Bc, [...at(lerp(u0, u1, i / k), -.8), z1 + .5], [...at(lerp(u0, u1, (i + 1) / k), -.8), z1 + hh], .04, g); }
  if (op.arb) { const [x, d, es, hh] = op.arb, q = at(x * L, d); if (tras(x * L, d)) arbol(q[0], q[1], hh, es, { z: zg(x * L, d) }); }
  if (op.sub) { const [nom, x0, x1, z, hh, v, par] = op.sub; Q.push({ p0: at(x0 * L, v), p1: at(x1 * L, v), z0: z0 + z, z1: z0 + z + hh, below: z ? .02 : clamp(z0 - zm + .4, .4, 5), w: (x1 - x0) * L, h: hh, rel: [], P, fondo: 4.4, op, s: p.s, sem: p.i + .7, neg: !z && NEGOCIO[nom], paint(d, w, h2) { abre(this, d, !this.neg); d.rel = (x, y, rw, rh, v2) => { if (rw > .2 && rh > .12) this.rel.push([Math.max(0, x), y, Math.min(rw, w - Math.max(0, x)), Math.min(rh, h2 - y), v2]); }; FAC[nom](d, w, h2, par || {}); } }); caja(Bc, F, x0 * L, x1 * L, .02, v - .03, z0 + z - .5, z0 + z + hh, lado); }
}
const disco2 = (B, F, u, o, z, r, c) => { const k = 8, q = i => { const w = i / k * 6.283; return [F.a[0] + Math.cos(w) * r, F.a[1] + Math.sin(w) * r, z]; }; for (let i = 0; i < k; i++) { B.tri(q(i), q(i + 1), [F.a[0], F.a[1], z + .01], null, c); const a = q(i), b = q(i + 1); B.quad([a[0], a[1], z - .04], [b[0], b[1], z - .04], b, a, null, c); } };

/* lo que sobresale de las fachadas: una caja sin fondo con el mismo dibujo en la cara */
function relieves(A, Q, SW, SH) {
  const pos = [], nor = [], uv = [], idx = [];
  const cara = (a, b, z0, z1, n, U) => { const o = pos.length / 3; pos.push(a[0], z0, -a[1], b[0], z0, -b[1], b[0], z1, -b[1], a[0], z1, -a[1]); for (let k = 0; k < 4; k++) nor.push(n[0], n[2], -n[1]); uv.push(...U); idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  for (const q of Q) { if (!q.rel.length) continue; const L = q.w, ux = (q.p1[0] - q.p0[0]) / L, uy = (q.p1[1] - q.p0[1]) / L, nx = uy, ny = -ux, P = (x, d) => [q.p0[0] + ux * x + nx * d, q.p0[1] + uy * x + ny * d], U = x => (q.ax + clamp(x, .02, L - .02) * q.ppm) / SW, V = y => 1 - (q.ay + q.hp - (clamp(y, -q.below, q.h - .02) + q.below) * q.ppm) / SH;
    q.rel.forEach(([x, y, w, h, v], i) => { const d = v + (i % 5) * .004, x1 = x + w, y1 = y + h, z0 = q.z0 + y, z1 = q.z0 + y1, u0 = U(x), u1 = U(x1), v0 = V(y), v1 = V(y1), m = .03;
      cara(P(x, d), P(x1, d), z0, z1, [nx, ny, 0], [u0, v0, u1, v0, u1, v1, u0, v1]); cara(P(x1, d), P(x1, 0), z0, z1, [ux, uy, 0], [U(x1 - m), v0, u1, v0, u1, v1, U(x1 - m), v1]); cara(P(x, 0), P(x, d), z0, z1, [-ux, -uy, 0], [u0, v0, U(x + m), v0, U(x + m), v1, u0, v1]);
      for (const [z, s, vv] of [[z1, 1, y1 - m], [z0, -1, y + m]]) { const o = pos.length / 3, a = P(x, d), b = P(x1, d), c = P(x1, 0), e = P(x, 0); pos.push(a[0], z, -a[1], b[0], z, -b[1], c[0], z, -c[1], e[0], z, -e[1]); for (let k = 0; k < 4; k++) nor.push(0, s, 0); uv.push(u0, V(vv), u1, V(vv), u1, V(vv), u0, V(vv)); if (s > 0) idx.push(o, o + 1, o + 2, o, o + 2, o + 3); else idx.push(o, o + 2, o + 1, o, o + 3, o + 2); } }); }
  if (!idx.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, A.mat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'relieves'; return m;
}

/* ───────── postes de concreto y cables, por el costado norte ───────── */
function redes(K, s0, s1, sd) {
  const { Bc, st, pt } = K, o = sd * (OE[sd > 0 ? 0 : 1] - .35), PO = [], tc = [.07, .07, .075], cable = (a, b, f, k) => { const m = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); let u = a; for (let i = 1; i <= m; i++) { const t = i / m, v = [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t) - f * 4 * t * (1 - t)]; Bc.quad([u[0], u[1], u[2] - k], [v[0], v[1], v[2] - k], [v[0], v[1], v[2] + k], [u[0], u[1], u[2] + k], null, tc); u = v; } };
  for (let s = Math.ceil(s0 / 32) * 32 + 9; s < s1; s += 32) { if (s < 92 || s > 1425 || (s > 738 && s < 862)) continue; let q = s; const b = CIRC.bocas.find(v => v.sd === sd && Math.abs(q - v.s) < v.hb + 3); if (b) q = b.s + (q < b.s ? -1 : 1) * (b.hb + 3.4); let p = pt(q, o); if (CIRC.ajeno && CIRC.ajeno(p[0], p[1])) continue; if (CIRC.mueve) p = CIRC.mueve(p); PO.push([q, p, suelo(p[0], p[1])]); }
  PO.forEach(([s, p, z], i) => { const a = pt(s - 1, o), b = pt(s + 1, o), l = Math.hypot(b[0] - a[0], b[1] - a[1]), F = { a: p, tx: (b[0] - a[0]) / l, ty: (b[1] - a[1]) / l }; F.nx = -F.ty; F.ny = F.tx; tubo(Bc, p[0], p[1], z - .3, z + 9.6, .17, .1, [.62, .61, .58], 8); caja(Bc, F, -.05, .05, -.9, .9, z + 9, z + 9.12, [.4, .4, .4]); for (const t of [-.8, 0, .8]) caja(Bc, F, -.04, .04, t - .05, t + .05, z + 9.12, z + 9.32, [.45, .3, .24]); if (i % 3 === 1) tubo(Bc, p[0] + F.nx * .45, p[1] + F.ny * .45, z + 7.1, z + 8.1, .28, .28, [.55, .57, .58], 10); caja(Bc, F, -.16, .16, .14, .34, z + 6, z + 6.5, [.2, .2, .21]);
    const w = PO[i + 1]; if (w && w[0] - s < 60) { const n = [F.nx, F.ny]; for (const t of [-.8, 0, .8]) cable([p[0] + n[0] * t, p[1] + n[1] * t, z + 9.32], [w[1][0] + n[0] * t, w[1][1] + n[1] * t, w[2] + 9.32], .55, .014); [6.9, 6.7, 6.45, 6.3, 6.1].forEach((h, j) => cable([p[0] + n[0] * .16, p[1] + n[1] * .16, z + h], [w[1][0] + n[0] * .16, w[1][1] + n[1] * .16, w[2] + h - (hash(s + j) - .5) * .2], .5 + hash(s * 3 + j) * .7, .02 + (j % 2) * .014)); }
    /* acometidas a las casas vecinas */
    for (const q of K.L) if (q.q && Math.abs(q.s - s) < 17 && q.o < 24) { const m = q.at(q.F[0].l * (.3 + hash(q.i) * .4), .1); cable([p[0], p[1], z + 6.7], [m[0], m[1], q.z0 + Math.min(q.h - .3, 6.2)], .5, .014); } });
}

/* ───────── construcción ───────── */
export function buildCircunfrentes() {
  if (!FRE.listo || FRE.ready) return; const M = murales(), { st, pt } = CIRC, SW = 4096, SH = 2048, puestos = new Set(); let tri = 0;
  TRAMOS.forEach(([sd, s0, s1], t) => { const L = FRE.predios.filter(p => !puestos.has(p) && p.sd === sd && p.s >= s0 && p.s < s1); L.forEach(p => puestos.add(p)); if (!L.length) return;
    const O = new Obra('circunfrentes'), K = { O, M, Q: [], L, st, pt, Bm: O.buf(M.liso), Bw: O.buf(M.vent), Bc: O.buf(M.cosa), Bh: O.buf(M.hoja, false), Bp: O.bs(O.S.con) };
    for (const p of L) levanta(K, p); if (sd > 0 && s0 >= 0) redes(K, s0, s1, sd); acera(K, sd, s0, s1, s0 < 0 ? OESTE : { st, pt });
    const A = atlas(K.Q, SW, SH); A.mesh.castShadow = true; TRK.nightMats = (TRK.nightMats || []).concat([A.mat]); O.extra.push(A.mesh); A.mesh.geometry.dispose(); A.mesh.geometry = corta(K.Q, SW, SH);
    /* los salones: el cascarón siempre; los muebles, por tandas de 45 m que de lejos no se dibujan */
    const ML = matLocales(), TA = new Map(); K.Bs = O.buf(ML.salon, false); K.salon = q => { const k = Math.floor(q.s / 45); if (!TA.has(k)) TA.set(k, new Buf()); return TA.get(k); };
    for (const q of K.Q) { if (!q.neg || !q.van) continue; const N = q.neg; for (const s of salones(q, q.P, q.fondo, Array.isArray(N) ? N : null)) { K.marca = q.op.mar; amuebla(K, q, q.F, s, Array.isArray(N) ? N[Math.max(0, s.k)][1] : N, q.sem + s.k * 3.1 + s.x0); FRE.salones++; } }
    for (const b of TA.values()) { const m = b.mesh(ML.salon, false, 0); if (m) { m.name = 'salones'; m.castShadow = m.receiveShadow = false; m.userData.lejos = 95; O.extra.push(m); } }
    const r = relieves(A, K.Q, SW, SH); if (r) O.extra.push(r);
    const g = O.fin(); g.name = 'circunfrentes'; g.userData.escala = A.scale; G.scene.add(g); FRE.grupos.push(g); tri += O.tri; FRE.fachadas += K.Q.length; });
  FRE.tri = Math.round(tri); FRE.ready = true;
}
