/* ───────── Avenida de Cerritos: calzadas, separador, intercambiador de la Clínica, ramales, postes y tráfico ─────────
   Dos calzadas de 7,6 m (dos carriles cada una) con separador de prado: angosto en la 30 de Agosto, hasta 24 m en Cerritos; entre
   x -6 200 y -5 500 las calzadas se separan y dejan en medio a Belmonte Bajo.
   Medido: ejes, anchos y cotas (bordes de vía del IGAC donde los hay; el resto, OpenStreetMap corregido); el paso elevado sobre la
   glorieta y sus dos bocas, por el hueco entre las cotas del puente y las de la glorieta (unos 5,5 m).
   De las fotos: sardinel de concreto, línea amarilla junto al separador y blanca a la derecha, baranda amarilla del puente sobre un
   terraplén de prado, postes de doble brazo en la 30 de Agosto, postes de madera con cables y luminarias a un lado.
   Aproximado: el canto del puente, la forma de los taludes, la separación entre postes, y el tráfico, que es de adorno. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp, smooth } from '../util.js';
import { G } from './scene.js';
import { tex } from './landmarks.js';
import { Buf } from './victoria.js';
import { PROPS } from './props.js';
import { ficha, vivo, modelo, rueda as ruedaCarro } from './carros.js';
import { rnd } from './bloques.js';
import { dmP } from './matecana.js';
import { CERR as D } from './cerritosdata.js';
import { hilos as cables } from './hilos.js';

const HA = D.ancho / 2, PI = Math.PI, GC = [-5147, 3314], GR = [29.5, 42.5];      /* glorieta: centro y radios de las bocas bajo el puente */
export const AVN = { pistas: [], calzada: () => false, enPaso: () => false, enVia: () => false, tri: 0, carros: 0, sep: [] };
const lee = (A, o) => { const P = []; for (let k = o; k < A.length; k += 3) P.push([A[k] / 10, A[k + 1] / 10, 1000 + A[k + 2] / 100]); return P; };
const tang = P => P.map((_, k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });

/* rejilla de puntos para saber qué hay cerca */
class Malla {
  constructor(c) { this.c = c; this.m = new Map(); }
  pon(x, y, r, id) { const k = Math.floor(x / this.c) + '_' + Math.floor(y / this.c); (this.m.get(k) || this.m.set(k, []).get(k)).push([x, y, r, id]); }
  cerca(x, y, m, no) { const i = Math.floor(x / this.c), j = Math.floor(y / this.c), n = Math.max(1, Math.ceil((m + 6) / this.c)); for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) { const L = this.m.get((i + a) + '_' + (j + b)); if (L) for (const p of L) if (p[3] !== no && Math.hypot(p[0] - x, p[1] - y) < p[2] + m) return true; } return false; }
}
const densa = (P, f) => { for (let k = 0; k < P.length - 1; k++) { const a = P[k], b = P[k + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let q = 0; q <= n; q++) f(lerp(a[0], b[0], q / n), lerp(a[1], b[1], q / n)); } };

/* antes que nada: los ejes, y las preguntas «¿es calzada?» y «¿es calle?» que usan el arbolado, las casas y el monte */
export function trazaAvenida() {
  const add = (id, P, hw, o) => { const p = Object.assign({ id, P, T: tang(P), hw, S: [0] }, o || {}); for (let k = 1; k < P.length; k++) p.S.push(p.S[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); AVN.pistas.push(p); };
  add('occ', lee(D.occ, 0), HA); add('ori', lee(D.ori, 0), HA);
  for (const r of D.ram) add('r' + r[0], lee(r, 4), r[1] / 20 + (r[3] ? .9 : 0), { ram: true, dos: !!r[2], glo: !!r[3] });
  const C = new Malla(20), V = new Malla(20); for (const p of AVN.pistas) densa(p.P, (x, y) => C.pon(x, y, p.hw, p.id));
  for (const v of D.vias) densa(dmP(v, 5), (x, y) => V.pon(x, y, 2.6, v[4]));
  AVN.calzada = (x, y, m, no) => C.cerca(x, y, m || 0, no); AVN.enVia = (x, y, m) => V.cerca(x, y, m || 0);
  /* el separador: cada punto de la calzada occidental con el suyo, proyectado, en la oriental */
  const O = AVN.pistas[0], R = AVN.pistas[1]; let j0 = R.P.length - 2;
  AVN.sep = O.P.map((p, k) => { let m = null; for (let j = Math.min(R.P.length - 2, j0 + 12); j >= Math.max(0, j0 - 40); j--) { const a = R.P[j], b = R.P[j + 1], dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy), 0, 1), x = a[0] + dx * t, y = a[1] + dy * t, d = Math.hypot(x - p[0], y - p[1]); if (!m || d < m.d) m = { d, j, x, y, z: lerp(a[2], b[2], t), t }; }
    j0 = m.j; const T = R.T[m.j], n = O.T[k], cx = (p[0] + m.x) / 2, cy = (p[1] + m.y) / 2, r = Math.hypot(cx - GC[0], cy - GC[1]); return { a: [p[0] - n[1] * HA, p[1] + n[0] * HA, p[2]], b: [m.x - T[1] * HA, m.y + T[0] * HA, m.z], g: m.d - 2 * HA, c: [cx, cy], r, paso: false }; });
  for (const s of AVN.sep) s.paso = s.r > 70 && s.g > 1 && s.g < 26 && (V.cerca(s.c[0], s.c[1], 2.2) || C.cerca(s.c[0], s.c[1], -.2, 'occ') && C.cerca(s.c[0], s.c[1], -.2, 'ori') && AVN.pistas.slice(2).some(p => p.P.some(q => Math.hypot(q[0] - s.c[0], q[1] - s.c[1]) < 6)));
  const pasos = AVN.sep.filter(s => s.paso).map(s => s.c); AVN.enPaso = (x, y, m) => pasos.some(c => Math.hypot(c[0] - x, c[1] - y) < m + 4);
}
const boca = r => r > GR[0] && r < GR[1], rG = (x, y) => Math.hypot(x - GC[0], y - GC[1]);

/* ───────── materiales ───────── */
function materiales() {
  const R = rnd(5531), rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }, ruido = (c, w, h, n, cols, a) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect(R() * w, R() * h, 1 + R() * (a || 4), 1 + R() * (a || 4) * 1.6); } };
  /* calzada: u de la izquierda (separador) a la derecha; una vuelta, 12 m */
  const via = f => rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#4d4d4f'; c.fillRect(0, 0, w, h); ruido(c, w, h, 9000, ['rgba(15,15,18,.16)', 'rgba(170,170,165,.09)', 'rgba(90,84,74,.1)']);
    for (const x of [.14, .36, .62, .85]) { const g = c.createLinearGradient((x - .07) * w, 0, (x + .07) * w, 0); g.addColorStop(0, 'rgba(20,20,22,0)'); g.addColorStop(.5, 'rgba(20,20,22,.2)'); g.addColorStop(1, 'rgba(20,20,22,0)'); c.fillStyle = g; c.fillRect((x - .07) * w, 0, .14 * w, h); }
    c.strokeStyle = 'rgba(20,20,20,.35)'; c.lineWidth = 1.5; for (let k = 0; k < 7; k++) { let x = R() * w, y = R() * h; c.beginPath(); c.moveTo(x, y); for (let q = 0; q < 7; q++) { x += (R() - .5) * 40; y += R() * 30; c.lineTo(x, y); } c.stroke(); }
    f(c, w, h); })), BL = 'rgba(232,232,226,.88)', AM = '#d9a92c', m = (map, f) => new THREE.MeshStandardMaterial({ map, roughness: .92, metalness: 0, vertexColors: true, polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: f * 3 });
  const linea = (c, x, w, h, col, y0, y1) => { c.fillStyle = col; c.fillRect(x * w - w * .009, (y0 || 0) * h, w * .018, ((y1 === undefined ? 1 : y1) - (y0 || 0)) * h); };
  const M = {};
  M.av = m(via((c, w, h) => { linea(c, .045, w, h, AM); linea(c, .955, w, h, BL); linea(c, .5, w, h, BL, 0, .33); }), -3);
  M.uno = m(via((c, w, h) => { linea(c, .06, w, h, AM); linea(c, .94, w, h, BL); }), -2);
  M.dos = m(via((c, w, h) => { linea(c, .48, w, h, AM); linea(c, .52, w, h, AM); linea(c, .05, w, h, BL); linea(c, .95, w, h, BL); }), -2);
  M.liso = m(via(() => {}), -2.5);
  M.pasto = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, vertexColors: true, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#64883f'; c.fillRect(0, 0, w, h); ruido(c, w, h, 9000, ['rgba(35,70,25,.26)', 'rgba(165,185,90,.18)', 'rgba(120,100,60,.12)', 'rgba(60,110,40,.2)'], 3); })) });
  M.conc = new THREE.MeshStandardMaterial({ roughness: .95, metalness: 0, vertexColors: true, side: THREE.DoubleSide, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#b4b0a6'; c.fillRect(0, 0, w, h); ruido(c, w, h, 6000, ['rgba(60,60,55,.12)', 'rgba(235,235,225,.1)']); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(0, 0, 3, h); })) });
  M.lisoC = new THREE.MeshStandardMaterial({ roughness: .7, metalness: .1, vertexColors: true, side: THREE.DoubleSide });
  M.cebra = new THREE.MeshStandardMaterial({ color: 0xd9a92c, roughness: .85, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -15 });
  return M;
}

export function buildAvenidaCerritos(root, suelo) {
  const M = materiales(), g = new THREE.Group(), R = rnd(733); g.name = 'avenida-cerritos';
  /* las piezas se agrupan por material y por tramos de 600 m */
  const PZ = new Map(), LJ = { av: 9000, uno: 6000, dos: 6000, liso: 5000, pasto: 3500, conc: 2600, lisoC: 2600, cebra: 1500 }, bz = (mat, x) => { const k = mat + '|' + Math.floor(x / 600); let b = PZ.get(k); if (!b) PZ.set(k, b = new Buf()); return b; };
  const [OC, OR] = AVN.pistas, off = (p, t, d, z) => [p[0] + t[1] * d, p[1] - t[0] * d, z === undefined ? p[2] : z];      /* d > 0: a la derecha de la marcha */
  const GV = [[.55, .64, .45], [.6, .65, .46], [.52, .62, .43], [.62, .64, .45]], gv = k => GV[Math.abs(Math.floor(k / 9)) % 4];

  /* 1. calzadas */
  for (const p of AVN.pistas) { const n = p.P.length, dz = p.ram ? (p.glo ? .02 : -.02) : 0, mat = !p.ram ? 'av' : p.dos ? 'dos' : 'uno'; let pa = null;
    for (let k = 0; k < n; k++) { const q = p.P[k], t = p.T[k], L = off(q, t, -p.hw, q[2] + dz), Q = off(q, t, p.hw, q[2] + dz), v = p.S[k] / 12;
      if (pa) { /* donde un ramal se mete en la avenida no lleva rayas */
        const mt = p.ram && (AVN.calzada(q[0], q[1], -.5, p.id) || AVN.calzada(p.P[k - 1][0], p.P[k - 1][1], -.5, p.id)) ? 'liso' : mat; bz(mt, q[0]).quad(pa.Q, Q, L, pa.L, [1, pa.v, 1, v, 0, v, 0, pa.v]); }
      pa = { L, Q, v }; } }

  /* 2. separador: sardineles, prado con lomo y pasos para retornar */
  const S = AVN.sep; const valido = s => s.g > .7 && s.g < 26, bajoPuente = s => boca(s.r);
  for (let k = 0; k < S.length - 1; k++) { const a = S[k], b = S[k + 1]; if (!valido(a) || !valido(b) || bajoPuente(a) || bajoPuente(b)) continue; const x = a.c[0], u = [k / 1.2, k / 1.2 + .8];
    if (a.paso || b.paso) { bz('liso', x).quad(a.a, a.b, b.b, b.a, [0, 0, 1, 0, 1, .5, 0, .5]); continue; }
    const pt = (s, f, dz) => [lerp(s.a[0], s.b[0], f), lerp(s.a[1], s.b[1], f), lerp(s.a[2], s.b[2], f) + dz], ks = Math.min(.3, a.g * .2), kf = s => ks / s.g, C = bz('conc', x), P = bz('pasto', x), h = .17, cr = Math.min(.45, a.g * .04), CC = x > -5000 ? [1, 1, 1] : [.86, .85, .8];
    /* sardinel de cada lado: cara y corona */
    for (const lado of [0, 1]) { const f = (s, t) => lado ? 1 - t * kf(s) : t * kf(s), q = lado ? [b, a] : [a, b]; C.quad(pt(q[0], f(q[0], 0), -.05), pt(q[1], f(q[1], 0), -.05), pt(q[1], f(q[1], 0), h), pt(q[0], f(q[0], 0), h), [0, 0, 3, 0, 3, .1, 0, .1], CC); C.quad(pt(q[0], f(q[0], 0), h), pt(q[1], f(q[1], 0), h), pt(q[1], f(q[1], 1), h), pt(q[0], f(q[0], 1), h), [0, .1, 3, .1, 3, .25, 0, .25], CC); }
    for (const [f0, f1, z0, z1] of [[0, .5, h - .03, h + cr], [.5, 1, h + cr, h - .03]]) { const F = (s, f) => lerp(kf(s), 1 - kf(s), f); P.quad(pt(a, F(a, f0), z0), pt(b, F(b, f0), z0), pt(b, F(b, f1), z1), pt(a, F(a, f1), z1), [f0 * a.g / 4, u[0], f0 * b.g / 4, u[1], f1 * b.g / 4, u[1], f1 * a.g / 4, u[0]].map(v => v), gv(k)); } }

  /* 3. orillas: cuneta de concreto y prado que baja al terreno; donde entra una calle, asfalto */
  const orilla = (p, lado, k0, k1) => { for (let k = k0; k < k1; k++) { const q = p.P[k], w = p.P[k + 1], t = p.T[k], t1 = p.T[k + 1], hw = p.hw * lado, x = q[0]; if (!p.ram && (rG(q[0], q[1]) < 54 || rG(w[0], w[1]) < 54)) continue;
    const m = off(q, t, hw + 2.2 * lado); if (AVN.calzada(m[0], m[1], 0, p.id) || AVN.calzada(...off(w, t1, hw + 2.2 * lado).slice(0, 2), 0, p.id)) continue;
    const e = off(q, t, hw + 5.6 * lado), e1 = off(w, t1, hw + 5.6 * lado), libre = !AVN.calzada(e[0], e[1], .3, p.id) && !AVN.calzada(e1[0], e1[1], .3, p.id), an = libre ? 5.6 : 2.2, dz = p.ram ? -.03 : -.015, entra = AVN.enVia(m[0], m[1], .6);
    const A = [off(q, t, hw, q[2] + dz), off(q, t, hw + .55 * lado, q[2] + dz), off(q, t, hw + an * lado)], B = [off(w, t1, hw, w[2] + dz), off(w, t1, hw + .55 * lado, w[2] + dz), off(w, t1, hw + an * lado)];
    A[2][2] = libre ? Math.min(suelo(A[2][0], A[2][1]) - .02, q[2] + 1.6) : q[2] - .1; B[2][2] = libre ? Math.min(suelo(B[2][0], B[2][1]) - .02, w[2] + 1.6) : w[2] - .1;
    const tira = (b, i, j, uv, c) => lado > 0 ? b.quad(A[j], B[j], B[i], A[i], uv, c) : b.quad(A[i], B[i], B[j], A[j], uv, c);
    if (entra) { tira(bz('liso', x), 0, 2, [.2, 0, .2, .5, .8, .5, .8, 0]); continue; }
    tira(bz('conc', x), 0, 1, [0, 0, 2, 0, 2, .18, 0, .18], [.8, .79, .75]); const s = p.S[k] / 4, s1 = p.S[k + 1] / 4; tira(bz('pasto', x), 1, 2, [0, s, 0, s1, 1.3, s1, 1.3, s], gv(k + 5)); } };
  for (const p of AVN.pistas) { orilla(p, 1, 0, p.P.length - 1); if (p.ram) orilla(p, -1, 0, p.P.length - 1); }
  /* la orilla del lado del separador donde las calzadas van apartadas */
  { let k0 = -1; for (let k = 0; k <= S.length; k++) { const l = k < S.length && !valido(S[k]) && S[k].g > 5; if (l && k0 < 0) k0 = k; if (!l && k0 >= 0) { orilla(OC, -1, k0, Math.min(k, S.length - 1)); k0 = -1; } } }
  { const lejos = OR.P.map(q => { let d = 1e9; for (const o of OC.P) d = Math.min(d, Math.hypot(o[0] - q[0], o[1] - q[1])); return d - 2 * HA > 25; }); let k0 = -1; for (let k = 0; k <= lejos.length; k++) { const l = k < lejos.length && lejos[k]; if (l && k0 < 0) k0 = k; if (!l && k0 >= 0) { orilla(OR, -1, k0, Math.min(k, lejos.length - 1)); k0 = -1; } } }

  puente(bz, S, suelo, off); glorieta(bz, off);
  const post = postes(g, S, off, suelo); trafico(g);
  avisos(bz, g, off);
  for (const [k, b] of PZ) { const mt = k.split('|')[0], m = b.mesh(M[mt], mt === 'conc' || mt === 'lisoC', mt === 'av' ? -5 : mt === 'uno' || mt === 'dos' || mt === 'liso' ? -6 : 0); if (!m) continue; m.name = 'avenida-' + mt; m.userData.lejos = LJ[mt]; m.geometry.computeBoundingSphere(); AVN.tri += m.geometry.index.count / 3; g.add(m); }
  root.add(g); return post;
}

/* ───────── el paso elevado: dos tableros sobre las dos bocas y un terraplén de prado entre ellas y a los lados ───────── */
function puente(bz, S, suelo) {
  const AM = [.86, .62, .08], CO = [.82, .81, .77], CB = [.62, .61, .58], X = GC[0]; const Z = [];
  /* perfiles cada 1,5 m: borde exterior e interior de cada calzada */
  const [OC, OR] = AVN.pistas; for (let k = 0; k < S.length - 1; k++) { if (S[k].r > 62) continue; const p = OC.P[k], p1 = OC.P[k + 1], t = OC.T[k], t1 = OC.T[k + 1], a = S[k], b = S[k + 1];
    for (let q = 0; q < 4; q++) { const f = q / 4, mx = (u, v) => u.map((c, i) => lerp(c, v[i], f)), T = mx(t, t1), P = mx(p, p1), A = mx(a.a, b.a), B = mx(a.b, b.b), dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, e = .5; const c = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
      Z.push({ r: rG(c[0], c[1]), s: (c[0] - GC[0]) * T[0] + (c[1] - GC[1]) * T[1], A, B, E1: [P[0] + T[1] * (HA + e), P[1] - T[0] * (HA + e), P[2]], E2: [B[0] + dx / l * (2 * HA + e), B[1] + dy / l * (2 * HA + e), B[2]], n: [dx / l, dy / l] }); } }
  Z.sort((a, b) => a.s - b.s);
  const pie = (z, lado) => { const E = lado ? z.E2 : z.E1, sg = lado ? 1 : -1, m = z.r < GR[0] ? Math.min(10, Math.max(.2, Math.sqrt(Math.max(0, 28.8 ** 2 - z.s ** 2)) - Math.hypot(E[0] - (z.A[0] + z.B[0]) / 2, E[1] - (z.A[1] + z.B[1]) / 2))) : 10 * smooth(GR[1], GR[1] + 9, z.r) + .3, q = [E[0] + z.n[0] * sg * m, E[1] + z.n[1] * sg * m]; return [q[0], q[1], suelo(q[0], q[1]) - .1]; };
  for (let k = 0; k < Z.length - 1; k++) { const a = Z[k], b = Z[k + 1], bo = boca((a.r + b.r) / 2), C = bz('conc', X), P = bz('pasto', X), L = bz('lisoC', X), dn = (p, d) => [p[0], p[1], p[2] - d];
    /* hombro del tablero (medio metro a cada lado) y murete con baranda amarilla */
    for (const lado of [0, 1]) { const e = lado ? 'E2' : 'E1', p = a[e], q = b[e], sg = lado ? 1 : -1, off = (r, d) => [r[0] - (lado ? b.n[0] : -b.n[0]) * d, r[1] - (lado ? b.n[1] : -b.n[1]) * d, r[2]];
      C.quad(...(lado ? [off(p, .7), p, q, off(q, .7)] : [p, off(p, .7), off(q, .7), q]).map(v => dn(v, -.01)), null, CO);
      if ((a.r + b.r) / 2 < 56) { C.wall(p, q, p[2] + .35, q[2] + .35, p[2] - .3, q[2] - .3, .3, 2, CO); for (const h of [.62, .95]) L.wall(p, q, p[2] + h + .07, q[2] + h + .07, p[2] + h - .06, q[2] + h - .06, .09, 2, AM); if (k % 2 === 0) L.wall(p, [lerp(p[0], q[0], .12), lerp(p[1], q[1], .12)], p[2] + 1, p[2] + 1, p[2] + .3, p[2] + .3, .14, 1, AM); }
      if (bo) { /* canto del tablero */ C.quad(...(lado ? [dn(p, 1.15), dn(q, 1.15), q, p] : [dn(q, 1.15), dn(p, 1.15), p, q]), [0, 0, .5, 0, .5, .4, 0, .4], [.72, .71, .67]); }
      else { const f = pie(a, lado), h = pie(b, lado), w = [0, 0, .4, 0, .4, 2, 0, 2]; P.quad(...(lado ? [h, f, dn(p, .05), dn(q, .05)] : [f, h, dn(q, .05), dn(p, .05)]), w, [.62, .72, .5]); } }
    if (bo) { /* cara de abajo de cada tablero, y los cantos y barandas de la rendija entre los dos */
      for (const [i, o] of [['A', 'E1'], ['B', 'E2']]) { const u = [dn(a[i], 1.15), dn(b[i], 1.15), dn(b[o], 1.15), dn(a[o], 1.15)]; C.quad(...(i === 'A' ? u : [u[3], u[2], u[1], u[0]]), null, [.42, .42, .4]); C.quad(dn(a[i], 1.15), dn(b[i], 1.15), b[i], a[i], null, [.66, .65, .62]); C.wall(a[i], b[i], a[i][2] + .4, b[i][2] + .4, a[i][2] - .2, b[i][2] - .2, .25, 2, CO); } }
    /* estribos: el muro de concreto en cada borde de boca, con sus aletas */
    if (boca(a.r) !== boca(b.r)) { const m = boca(a.r) ? b : a, zg = 1254.1, d = p => Math.max(p[2] - .06, zg); C.quad([m.E1[0], m.E1[1], zg], [m.E2[0], m.E2[1], zg], [m.E2[0], m.E2[1], d(m.E2)], [m.E1[0], m.E1[1], d(m.E1)], [0, 0, 8, 0, 8, 2, 0, 2], CB);
      for (const lado of [0, 1]) { const E = lado ? m.E2 : m.E1, f = pie(m, lado); C.tri([E[0], E[1], zg], [f[0], f[1], zg], [E[0], E[1], E[2]], [0, 0, 2, 0, 0, 2], CB); } } }
}

/* la glorieta: sardinel de la isla y del borde de fuera donde no entra un ramal, y la franja amarilla rayada de las orejas */
function glorieta(bz) {
  const R1 = GR[0] - .2, X = GC[0], C = bz('conc', X), P = bz('pasto', X), n = 72, zz = 1254.72;
  for (let k = 0; k < n; k++) { const a = k / n * 2 * PI, b = (k + 1) / n * 2 * PI, p = (r, t) => [GC[0] + Math.cos(t) * r, GC[1] + Math.sin(t) * r]; bz('liso', X).quad([...p(R1, a), zz - .03], [...p(GR[1], a), zz - .03], [...p(GR[1], b), zz - .03], [...p(R1, b), zz - .03], [0, k / 4, 1, k / 4, 1, (k + 1) / 4, 0, (k + 1) / 4]);
    C.wall(p(R1, a), p(R1, b), zz + .16, zz + .16, zz - .4, zz - .4, .3, 2, [.8, .79, .74]); P.quad([...p(8, a), zz + .5], [...p(R1 - .1, a), zz + .1], [...p(R1 - .1, b), zz + .1], [...p(8, b), zz + .5], [0, 0, 4, 0, 4, 1, 0, 1], [.62, .7, .5]); }
}

/* ───────── postes, cables y luminarias ───────── */
function postes(g, S, off, suelo) {
  const [OC, OR] = AVN.pistas, UT = [], LA = [], LB = [], hilos = new Map(), q4 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), un = new THREE.Vector3(1, 1, 1);
  const libre = (x, y, id) => !AVN.calzada(x, y, .8, id) && !AVN.enVia(x, y, .8);
  /* postes de la red, por la orilla norte, cada 45 m */
  let ant = null; for (let s = 20, k = 0; s < OC.S[OC.S.length - 1] - 10; s += 45) { while (OC.S[k + 1] < s) k++; const p = OC.P[k], t = OC.T[k]; let c = null; for (const d of [4.4, 5.6, 7.5, 9.5]) { const e = off(p, t, HA + d); if (libre(e[0], e[1], null)) { c = e; break; } } if (!c || rG(p[0], p[1]) < 62) { ant = null; continue; }
    const z = suelo(c[0], c[1]) - .15, yaw = Math.atan2(t[1], t[0]) + PI / 2; UT.push([c[0], c[1], z, yaw]);
    if (ant && Math.hypot(ant[0] - c[0], ant[1] - c[1]) < 70) { const key = Math.floor(c[0] / 800), W = hilos.get(key) || hilos.set(key, []).get(key); for (const [o, h] of [[-.8, 8.95], [0, 8.95], [.8, 8.95], [-.5, 7.95], [.5, 7.95], [0, 6.9]]) for (let q = 0; q < 6; q++) for (const f of [q / 6, (q + 1) / 6]) { const ox = Math.cos(yaw) * o, oy = Math.sin(yaw) * o; W.push(lerp(ant[0], c[0], f) + ox, lerp(ant[2], z, f) + h - 1.1 * 4 * f * (1 - f), -(lerp(ant[1], c[1], f) + oy)); } }
    ant = [c[0], c[1], z]; }
  for (const W of hilos.values()) { const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(W, 3)); ge.computeBoundingSphere(); const l = cables(ge, PROPS.mWire); l.matrixAutoUpdate = false; l.userData.lejos = 500; g.add(l); }
  /* luminarias: de doble brazo en el separador de la 30 de Agosto y donde el separador es angosto; de uno, a la derecha de cada calzada, en el resto */
  let u = 0; S.forEach((s, k) => { if (OC.S[k] < u) return; const p = OC.P[k], t = OC.T[k]; if (s.r < 46 || s.paso) return; u = OC.S[k] + 40;
    if (s.g > .7 && s.g < 7.5) { LB.push([s.c[0], s.c[1], (s.a[2] + s.b[2]) / 2 + .2, Math.atan2(t[1], t[0]) + PI / 2]); return; }
    const c = off(p, t, HA + 2.6); if (libre(c[0], c[1], 'occ')) LA.push([c[0], c[1], p[2] - .2, Math.atan2(t[0], -t[1])]); });
  u = 20; OR.P.forEach((p, k) => { if (OR.S[k] < u) return; u = OR.S[k] + 40; if (p[0] > -6250 && p[0] < -5550 || p[0] < -6250) { const t = OR.T[k], c = off(p, t, HA + 2.6); if (libre(c[0], c[1], 'ori')) LA.push([c[0], c[1], p[2] - .2, Math.atan2(t[0], -t[1])]); } });
  for (const p of AVN.pistas) if (p.ram && p.P.length > 24) for (let k = 4; k < p.P.length - 3; k += 8) { const t = p.T[k], c = off(p.P[k], t, p.hw + 1.9); if (libre(c[0], c[1], p.id)) LA.push([c[0], c[1], p.P[k][2] - .2, Math.atan2(t[0], -t[1])]); }
  const madera = PROPS.gUtil, gDob = mergeGeometries([PROPS.gLamp, PROPS.gLamp.clone().rotateY(PI)]);
  const inst = (geo, mat, L, f, lejos, cast) => { const T = new Map(); for (const p of L) { const k = Math.floor(p[0] / 900); (T.get(k) || T.set(k, []).get(k)).push(p); } for (const Q of T.values()) { const im = new THREE.InstancedMesh(geo, mat, Q.length); Q.forEach((p, k) => { f(p); im.setMatrixAt(k, m4); }); im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.matrixAutoUpdate = false; im.castShadow = !!cast; im.userData.lejos = lejos; g.add(im); AVN.tri += Q.length * (geo.index ? geo.index.count : geo.attributes.position.count) / 3; } };
  const gira = p => { q4.setFromAxisAngle(up, p[3]); m4.compose(v3.set(p[0], p[2], -p[1]), q4, un); };
  inst(madera, PROPS.mPost, UT, gira, 1300, true); inst(PROPS.gLamp, PROPS.mPost, LA, gira, 1500, true); inst(gDob, PROPS.mPost, LB, gira, 1500, true);
  /* de noche: charco de luz bajo cada lámpara y su halo */
  const LU = []; for (const p of LA) LU.push([p[0] + Math.cos(p[3]) * 1.8, p[1] + Math.sin(p[3]) * 1.8, p[2]]); for (const p of LB) for (const s of [1, -1]) LU.push([p[0] + s * Math.cos(p[3]) * 1.8, p[1] + s * Math.sin(p[3]) * 1.8, p[2] - .2]);
  const T = new Map(); for (const p of LU) { const k = Math.floor(p[0] / 900); (T.get(k) || T.set(k, []).get(k)).push(p); }
  for (const Q of T.values()) { const im = new THREE.InstancedMesh(PROPS.gPool, PROPS.mPool, Q.length), hp = []; Q.forEach((p, k) => { m4.makeScale(27, 1, 27); m4.setPosition(p[0], p[2] + .42, -p[1]); im.setMatrixAt(k, m4); hp.push(p[0], p[2] + 7.8, -p[1]); }); im.computeBoundingSphere(); im.matrixAutoUpdate = false; im.renderOrder = 9; im.userData.lejos = 2600;
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hg.computeBoundingSphere(); const ha = new THREE.Points(hg, PROPS.mHalo); ha.renderOrder = 10; ha.matrixAutoUpdate = false; ha.userData.lejos = 5000;
    const nocturno = new THREE.Group(); nocturno.add(im, ha); g.add(nocturno); NOCHE.push(nocturno); }
}
const NOCHE = [];

/* ───────── tráfico ─────────
   Un solo grupo de instancias por clase de vehículo; en cada fotograma solo se colocan los que están a menos de 1,6 km de la cámara */
const pinta = (geo, r, gg, b) => { const n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let k = 0; k < n; k++) { a[k * 3] = r; a[k * 3 + 1] = gg; a[k * 3 + 2] = b; } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); const q = geo.index ? geo.toNonIndexed() : geo; q.deleteAttribute('uv'); return q; };
const cj = (w, h, d, x, y, z, ...c) => pinta(new THREE.BoxGeometry(w, h, d).translate(x, y, z), ...c), rueda = (r, a, x, z) => pinta(new THREE.CylinderGeometry(r, r, a, 9).rotateX(PI / 2).translate(x, r, z), .03, .03, .035);
function geoBus() { const N = [.05, .07, .1]; return mergeGeometries([cj(10.4, 2.5, 2.4, 0, 1.75, 0, 1, 1, 1), cj(9.2, .85, 2.44, -.2, 2.2, 0, ...N), cj(.06, 1.2, 2.1, 5.2, 2.1, 0, ...N), cj(.06, .8, 1.9, -5.2, 2.3, 0, ...N), cj(6, .22, 1.6, -.6, 3.1, 0, .8, .8, .8), rueda(.48, 2.5, 3.3, 0), rueda(.48, 2.5, -3, 0)], false); }
function geoCamion() { return mergeGeometries([cj(5.6, 2.6, 2.4, -1.4, 2.2, 0, .93, .92, .88), cj(1.9, 2.1, 2.2, 2.7, 1.65, 0, 1, 1, 1), cj(.06, .8, 1.9, 3.66, 2.15, 0, .05, .07, .1), cj(8, .3, 1, -.4, .75, 0, .1, .1, .1), rueda(.46, 2.3, 2.6, 0), rueda(.46, 2.4, -2.2, 0), rueda(.46, 2.4, -3.2, 0)], false); }
export function geoMoto(solo) { return mergeGeometries([cj(1.1, .32, .26, 0, .72, 0, 1, 1, 1), rueda(.31, .12, .66, 0), rueda(.31, .12, -.62, 0), cj(.1, .16, .62, .5, 1.02, 0, .08, .08, .09), ...(solo ? [] : [cj(.34, .66, .44, -.12, 1.25, 0, .16, .2, .3), cj(.5, .16, .4, .08, .92, 0, .1, .1, .14), pinta(new THREE.SphereGeometry(.16, 7, 5).translate(-.04, 1.74, 0), .12, .12, .13)])], false); }
function trafico(g) {
  const R = rnd(8118), COL = [0xf2f2f2, 0xd9d9dc, 0x1c1c1e, 0x8a8d92, 0xb0191e, 0x1f3f7a, 0xe8e4d8, 0x3a3d42, 0xf5f5f5, 0xe8c420, 0x7a7d82], BUS = [0xb3261e, 0xe8e8e4, 0x2f6fb8, 0xd8a020], cl = { carro: [], moto: [], bus: [], camion: [] };
  AVN.pistas.slice(0, 2).forEach((p, a) => { const L = p.S[p.S.length - 1]; for (const car of [0, 1]) { const v = car ? 11.5 : 14.5; for (let s = R() * 20; s < L - 15; s += 20 + R() * 75) { const r = R(), c = r < .66 ? 'carro' : r < .87 ? 'moto' : car && r < .94 ? 'bus' : r < .97 ? 'camion' : 'carro'; if (c === 'bus' || c === 'camion') s += 9;
    cl[c].push({ p: a, s, v, o: (car ? 1.75 : -1.75) + (R() - .5) * (c === 'moto' ? 1.6 : .4), col: c === 'bus' ? BUS[(R() * 4) | 0] : COL[(R() * COL.length) | 0], e: .94 + R() * .12, k: 0 }); } } });
  const mk = (geo, L) => { const im = new THREE.InstancedMesh(geo, PROPS.mCar, Math.max(1, L.length)); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, L.length) * 3), 3); im.count = 0; im.frustumCulled = false; im.castShadow = true; im.receiveShadow = false; im.matrixAutoUpdate = false; im.name = 'trafico-cerritos'; g.add(im); return { im, L }; };
  const autos = cl.carro.map((c, i) => Object.assign(c, ficha(i * 7.13, c.s, i % 8 === 3), { taxi: i % 8 === 3, m: new THREE.Matrix4(), pla: i % 16, e: 1 })); cl.carro.length = 0;
  const F = [mk(geoMoto(), autos), mk(geoMoto(), cl.moto), mk(geoBus(), cl.bus), mk(geoCamion(), cl.camion)], N = F.reduce((s, f) => s + f.L.length, 0); AVN.carros = N;
  /* luces: dos puntos por vehículo, blanco delante y rojo detrás */
  const lp = new Float32Array(N * 6), lc = new Float32Array(N * 6), lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('color', new THREE.BufferAttribute(lc, 3)); const lm = new THREE.PointsMaterial({ map: PROPS.mHalo.map, vertexColors: true, size: 1.7, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }), luz = new THREE.Points(lg, lm); luz.frustumCulled = false; luz.renderOrder = 10; luz.visible = false; luz.matrixAutoUpdate = false; g.add(luz);
  for (let k = 0; k < N; k++) { lc.set([1, .95, .8, 1, .08, .04], k * 6); }
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v3 = new THREE.Vector3(), sc = new THREE.Vector3(), cc = new THREE.Color(); let vacio = false, tn = -1;
  const mueve = cam => { const t = performance.now() / 1000; if (t === tn) return; const dt = clamp(t - tn, 0, .1); tn = t; const x = cam.position.x, y = -cam.position.z, noche = G.night > .04; for (const o of NOCHE) o.visible = noche;
    const cerca = x > -11300 && x < -2100 && y > 1200 && y < 5500 && cam.position.y < 2900; if (!cerca) { if (!vacio) { for (const f of F) { f.im.count = 0; f.im.visible = false; } luz.visible = false; vacio = true; } return; } vacio = false; let nl = 0;
    for (const f of F) { let n = 0; for (const c of f.L) { const p = AVN.pistas[c.p], L = p.S[p.S.length - 1]; let s = (c.s + c.v * t) % L, k = Math.min(p.S.length - 2, Math.max(0, Math.floor(s / L * (p.S.length - 1)))); while (k > 0 && p.S[k] > s) k--; while (k < p.S.length - 2 && p.S[k + 1] < s) k++;
      const a = p.P[k], b = p.P[k + 1], w = (s - p.S[k]) / (p.S[k + 1] - p.S[k] || 1), T = p.T[k], T1 = p.T[k + 1], tx = lerp(T[0], T1[0], w), ty = lerp(T[1], T1[1], w), px = lerp(a[0], b[0], w) + ty * c.o, py = lerp(a[1], b[1], w) - tx * c.o; if (Math.abs(px - x) > 1600 || Math.hypot(px - x, py - y) > 1600) continue;
      const z = lerp(a[2], b[2], w) + .03; q4.setFromAxisAngle(up, Math.atan2(ty, tx)); sc.setScalar(c.e); m4.compose(v3.set(px, z, -py), q4, sc); if (f === F[0]) { c.m.copy(m4); ruedaCarro(c, Math.abs(c.v), modelo(c.k).r, dt); c.visto = tn; } else { f.im.setMatrixAt(n, m4); f.im.setColorAt(n, cc.setHex(c.col)); n++; }
      if (noche) { const h = f === F[2] || f === F[3] ? 4.9 : f === F[1] ? .8 : 2.2; lp[nl * 6] = px + tx * h; lp[nl * 6 + 1] = z + .75; lp[nl * 6 + 2] = -(py + ty * h); lp[nl * 6 + 3] = px - tx * h; lp[nl * 6 + 4] = z + .85; lp[nl * 6 + 5] = -(py - ty * h); nl++; } }
      f.im.count = n; f.im.visible = n > 0; f.im.instanceMatrix.needsUpdate = true; f.im.instanceColor.needsUpdate = true; }
    luz.visible = noche && nl > 0; if (noche) { lg.setDrawRange(0, nl * 2); lg.attributes.position.needsUpdate = true; lm.opacity = clamp(G.night * 1.1, 0, 1); } };
  /* un triángulo invisible que siempre se dibuja: desde él se mueve el tráfico una vez por fotograma */
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3)); const reloj = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); reloj.frustumCulled = false; reloj.renderOrder = -20; reloj.matrixAutoUpdate = false; reloj.onBeforeRender = (r, s, cam) => mueve(cam); g.add(reloj);
  AVN.mueve = mueve; vivo(pon => { if (!vacio) for (const c of autos) if (c.visto === tn) pon(c.m, c.k, c.col, c.taxi, c.pla, c); });   /* los carros los dibuja carros.js */
}

/* señales: el 30 frente al centro comercial y la 29 (la ruta nacional), que se leen en las fotos; y la caseta de mazamorra */
function avisos(bz, g, off) {
  const [OC] = AVN.pistas, disco = (txt, orla) => new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .6, alphaTest: .5, map: tex(128, 128, (c, w) => { c.clearRect(0, 0, w, w); c.fillStyle = orla; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.fillStyle = '#f4f3ee'; c.beginPath(); c.arc(64, 64, 48, 0, 7); c.fill(); c.fillStyle = '#17181a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 58px "Barlow Condensed", "Arial Narrow", sans-serif'; c.fillText(txt, 64, 68); }) });
  const M30 = disco('30', '#b3261e'), k = OC.P.findIndex(p => p[0] < -8905), poste = (p, z, h) => bz('lisoC', p[0]).wall(p, [p[0] + .07, p[1]], z + h, z + h, z - .4, z - .4, .07, 1, [.5, .51, .52]);
  for (const kk of [k, k - 22]) { const s = AVN.sep[kk]; if (!s) continue; const p = [lerp(s.a[0], s.b[0], .85), lerp(s.a[1], s.b[1], .85)], z = s.b[2] + .2, t = OC.T[kk], m = new THREE.Mesh(new THREE.CircleGeometry(.42, 20), M30); poste(p, z, 2.5); m.position.set(p[0] - t[0] * .08, z + 2.4, -(p[1] - t[1] * .08)); m.rotation.y = Math.atan2(-t[1], -t[0]) + PI / 2; m.updateMatrix(); m.matrixAutoUpdate = false; m.userData.lejos = 400; g.add(m); }
  /* caseta amarilla de mazamorra en la berma norte (el sitio exacto es aproximado) */
  { const j = OC.P.findIndex(p => p[0] < -7560), p = OC.P[j], t = OC.T[j], n = [t[1], -t[0]], c = off(p, t, HA + 5.2), z = p[2] - .2, B = bz('lisoC', c[0]), Y = [.85, .66, .06], q = (a, b) => [c[0] + t[0] * a + n[0] * b, c[1] + t[1] * a + n[1] * b]; for (const [a, b, h] of [[[-1.6, 1], [1.6, 1], 2.3], [[-1.6, -1], [-1.6, 1], 2.3], [[1.6, -1], [1.6, 1], 2.3], [[-1.6, -1], [1.6, -1], 1.05]]) B.wall(q(...a), q(...b), z + h, z + h, z - .3, z - .3, .08, 1, Y); for (const a of [-1.6, 1.6]) B.wall(q(a, -1), q(a + .08, -1), z + 2.4, z + 2.4, z, z, .08, 1, Y); B.wall(q(-2, -.2), q(2, -.2), z + 2.5, z + 2.5, z + 2.4, z + 2.4, 2.9, 1, [.8, .78, .7]);
    const mt = new THREE.MeshStandardMaterial({ roughness: .8, map: tex(256, 72, (c2, w, h) => { c2.fillStyle = '#e8c81e'; c2.fillRect(0, 0, w, h); c2.fillStyle = '#1d5a2c'; c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.font = '800 46px "Barlow Condensed", "Arial Narrow", sans-serif'; c2.fillText('MAZAMORRA', w / 2, h / 2 + 3); }) }), m = new THREE.Mesh(new THREE.PlaneGeometry(3.1, .85), mt), e = q(0, -1.06); m.position.set(e[0], z + .62, -e[1]); m.rotation.y = Math.atan2(-n[1], -n[0]) + PI / 2; m.updateMatrix(); m.matrixAutoUpdate = false; m.userData.lejos = 500; g.add(m); }
}
