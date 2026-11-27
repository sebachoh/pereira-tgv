/* La vía: el trazado del antiguo Ferrocarril de Caldas, muestreado cada 10 m. Solo geometría y consultas; el dibujo va aparte. */
import { clamp, lerp, angDiff, smooth } from './util.js';
import { W, M, gz, CELL } from './world.js';

export const VMAX = 170;   /* velocidad máxima de la línea, km/h */
export const RAIL = .55;   /* cabeza del carril sobre la plataforma */
export const T = { n: 0, len: 0, X: null, Y: null, Z: null, LIM: null, GAP: null, YAW: null, KAP: null, TUN: null, ST: [], TUNS: [], cross: [] };
const bins = new Map();

export function initTrack() {
  const t = M.track, n = t.length; T.n = n; T.len = (n - 1) * 10;
  const X = T.X = new Float32Array(n), Y = T.Y = new Float32Array(n), Z = T.Z = new Float32Array(n), LIM = T.LIM = new Float32Array(n), GAP = T.GAP = new Float32Array(n), YAW = T.YAW = new Float32Array(n), KAP = T.KAP = new Float32Array(n), TUN = T.TUN = new Uint8Array(n);
  for (const r of M.tun || []) { T.TUNS.push(r); for (let i = r[0]; i <= r[1]; i++) TUN[i] = 1; }
  for (let i = 0; i < n; i++) { X[i] = t[i][0]; Y[i] = t[i][1]; Z[i] = t[i][2]; LIM[i] = Math.min(VMAX, Math.floor(t[i][3] * 1.23 / 5) * 5); const k = Math.floor(X[i] / 100) * 4096 + Math.floor(Y[i] / 100); if (!bins.has(k)) bins.set(k, []); bins.get(k).push(i); }
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); YAW[i] = Math.atan2(X[b] - X[a], Y[b] - Y[a]); GAP[i] = Z[i] - gz(X[i], Y[i]); }
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - 3), b = Math.min(n - 1, i + 3); KAP[i] = -angDiff(YAW[b], YAW[a]) / ((b - a) * 10); }   /* > 0: curva a la izquierda */
  for (const s of M.stations) T.ST.push({ n: s.n, sub: s.sub, i: s.i, s: s.i * 10, z: Z[s.i] });
  let last = -1e9;
  for (const c of M.cross || []) {   /* pasos a nivel: donde una calle cruza la vía a ras de suelo */
    const i = c[0]; if (c[2] !== 0 || i - last < 26 || i < 4 || i > n - 5 || TUN[i] || Math.abs(GAP[i]) > 2.6 || M.stations.some(s => Math.abs(s.i - i) < 20)) continue; last = i; T.cross.push(i);
  }
}
/* posición, rumbo, pendiente y curvatura en la abscisa s (metros desde el origen) */
const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const crd = (a, b, c, d, t) => .5 * ((c - a) + 2 * (2 * a - 5 * b + 4 * c - d) * t + 3 * (3 * b - a - 3 * c + d) * t * t);
export function at(s, o) {   /* curva suave que pasa por todos los puntos del trazado */
  const n = T.n, f = clamp(s / 10, 0, n - 1.0001), i = f | 0, t = f - i, X = T.X, Y = T.Y, Z = T.Z, a = i > 0 ? i - 1 : 0, c = i + 1, d = i + 2 < n ? i + 2 : n - 1;
  o.x = cr(X[a], X[i], X[c], X[d], t); o.y = cr(Y[a], Y[i], Y[c], Y[d], t); o.z = cr(Z[a], Z[i], Z[c], Z[d], t) + RAIL; o.i = i;
  o.yaw = Math.atan2(crd(X[a], X[i], X[c], X[d], t), crd(Y[a], Y[i], Y[c], Y[d], t)); o.grade = crd(Z[a], Z[i], Z[c], Z[d], t) / 10; o.kap = lerp(T.KAP[i], T.KAP[i + 1], t); o.lim = T.LIM[i]; return o;
}
/* peralte: la vía se inclina hacia el interior de la curva (radianes; > 0 sube el carril derecho) */
export const cant = kap => clamp(kap * 13, -.105, .105);
/* distancia al punto de vía más cercano (aproximada: la vía está muestreada cada 10 m) */
export function near(x, y) {
  let best = 1e9; const cx = Math.floor(x / 100), cy = Math.floor(y / 100), X = T.X, Y = T.Y;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = bins.get((cx + a) * 4096 + cy + b); if (L) for (const i of L) { const d = Math.hypot(X[i] - x, Y[i] - y); if (d < best) best = d; } }
  return best;
}
export const lim = i => T.LIM[clamp(i | 0, 0, T.n - 1)];
export const gap = i => T.GAP[clamp(i | 0, 0, T.n - 1)];
export const tunAt = s => T.TUN[clamp(Math.round(s / 10), 0, T.n - 1)] === 1;
/* lado derecho de la marcha (o > 0) en el punto i */
export function side(i, o, out) { const yw = T.YAW[i]; out[0] = T.X[i] + Math.cos(yw) * o; out[1] = T.Y[i] - Math.sin(yw) * o; return out; }

/* Explanación: junto a la vía a ras de suelo el terreno se allana a su cota y vuelve al relieve natural en talud.
   No se explana bajo los viaductos ni sobre los túneles. */
const GB = 40, gbins = new Map();
export const ELEV = 3.2;   /* por encima de esta altura sobre el suelo, la vía va en viaducto */
export function initGrade() {
  const n = T.n, X = T.X, Y = T.Y, w0 = new Float32Array(n), w = T.GW = new Float32Array(n);
  for (let i = 0; i < n; i++) w0[i] = T.TUN[i] || T.GAP[i] > ELEV ? 0 : 1;
  for (const r of T.TUNS) { w0[r[0]] = w0[r[0] + 1] = w0[r[1]] = w0[r[1] - 1] = 1; }   /* la trinchera llega hasta la boca del túnel */
  for (let i = 0; i < n; i++) { const a = w0[Math.max(0, i - 1)], b = w0[Math.min(n - 1, i + 1)]; w[i] = w0[i] ? (a + b + 2) / 4 : (a + b) / 8; }
  const mask = new Uint8Array(W.lx * W.ly), R = 47;
  for (let i = 0; i < n - 1; i++) {
    if (w[i] <= 0 && w[i + 1] <= 0) continue;
    const x0 = Math.min(X[i], X[i + 1]) - R, x1 = Math.max(X[i], X[i + 1]) + R, y0 = Math.min(Y[i], Y[i + 1]) - R, y1 = Math.max(Y[i], Y[i + 1]) + R;
    for (let a = Math.floor(x0 / GB); a <= Math.floor(x1 / GB); a++) for (let b = Math.floor(y0 / GB); b <= Math.floor(y1 / GB); b++) { const k = a * 8192 + b; (gbins.get(k) || gbins.set(k, []).get(k)).push(i); }
    for (let a = Math.max(0, Math.floor(x0 / CELL)); a <= Math.min(W.lx - 1, Math.floor(x1 / CELL)); a++) for (let b = Math.max(0, Math.floor(y0 / CELL)); b <= Math.min(W.ly - 1, Math.floor(y1 / CELL)); b++) mask[b * W.lx + a] = 1;
  }
  W.grade = grade; W.gm = mask; W.railFix = railFix; W.railClear = railClear;
}
function grade(x, y, z0) {
  const L = gbins.get(Math.floor(x / GB) * 8192 + Math.floor(y / GB)); if (!L) return z0;
  const X = T.X, Y = T.Y, Z = T.Z, w = T.GW; let bd = 1e9, bz = 0, bw = 0;
  for (let q = 0; q < L.length; q++) { const i = L[q], sx = X[i + 1] - X[i], sy = Y[i + 1] - Y[i], t = clamp(((x - X[i]) * sx + (y - Y[i]) * sy) / (sx * sx + sy * sy || 1), 0, 1), d = Math.hypot(X[i] + sx * t - x, Y[i] + sy * t - y); if (d < bd) { bd = d; bz = Z[i] + (Z[i + 1] - Z[i]) * t; bw = w[i] + (w[i + 1] - w[i]) * t; } }
  if (bd > 46 || bw <= 0) return z0;
  const zf = bz - .32, R = Math.min(46, 12.5 + Math.abs(zf - z0) * 1.7); if (bd >= R) return z0;
  return z0 + (zf - z0) * (1 - smooth(7.5, R, bd)) * bw;
}
/* distancia exacta a la vía y cota de carril en el punto más cercano; null si queda a más de lim metros */
const nr = { d: 0, z: 0, i: 0, tun: 0 };
export function nearest(x, y, lim) {
  let bd = lim, bi = -1, bt = 0; const cx = Math.floor(x / 100), cy = Math.floor(y / 100), X = T.X, Y = T.Y, n = T.n;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = bins.get((cx + a) * 4096 + cy + b); if (!L) continue;
    for (const i of L) { if (i >= n - 1) continue; const sx = X[i + 1] - X[i], sy = Y[i + 1] - Y[i], t = clamp(((x - X[i]) * sx + (y - Y[i]) * sy) / (sx * sx + sy * sy || 1), 0, 1), d = Math.hypot(X[i] + sx * t - x, Y[i] + sy * t - y); if (d < bd) { bd = d; bi = i; bt = t; } } }
  if (bi < 0) return null; nr.d = bd; nr.i = bi; nr.z = T.Z[bi] + (T.Z[bi + 1] - T.Z[bi]) * bt; nr.tun = T.TUN[bi]; return nr;
}

/* cruces de un segmento (una calle) con la vía a ras de suelo: añade a out pares [índice del tramo, fracción] */
export function crossSeg(ax, ay, bx, by, out) {
  const X = T.X, Y = T.Y, n = T.n, rx = bx - ax, ry = by - ay;
  for (let a = Math.floor(Math.min(ax, bx) / 100) - 1; a <= Math.floor(Math.max(ax, bx) / 100) + 1; a++) for (let b = Math.floor(Math.min(ay, by) / 100) - 1; b <= Math.floor(Math.max(ay, by) / 100) + 1; b++) {
    const L = bins.get(a * 4096 + b); if (!L) continue;
    for (const i of L) { if (i >= n - 1) continue; const sx = X[i + 1] - X[i], sy = Y[i + 1] - Y[i], den = sx * ry - sy * rx; if (Math.abs(den) < 1e-9) continue;
      const t = ((ax - X[i]) * ry - (ay - Y[i]) * rx) / den, u = ((ax - X[i]) * sy - (ay - Y[i]) * sx) / den; if (t >= 0 && t < 1 && u >= 0 && u <= 1) out.push(i, t); }
  }
  return out;
}
/* ¿va la vía a ras de suelo en el tramo i? (ni túnel ni viaducto) */
export const atGrade = i => !T.TUN[i] && T.GAP[i] <= ELEV && T.GAP[i] > -4;

/* ── la vía y las calles ──────────────────────────────────────────────────────────────────────────────────────────── */
export const CLR = 3.6;   /* del eje de la vía al borde de una calzada paralela, como poco */
/* Una calle que pasa cerca de la vía a ras de suelo: se le añaden puntos (para poder cortarla con precisión)
   y, si corre en paralelo demasiado pegada, se aparta de lado hasta dejar libre el corredor. */
function railFix(R, N, hw, fl) {
  const n = R.length / 2; let close = false; for (let k = 0; k < n && !close; k++) close = near(R[k * 2], R[k * 2 + 1]) < 60;
  if (!close) return { R, N };   /* también los puentes: un viaducto de carretera paralelo a la vía ha de quedar a su lado, no encima */
  const D = [], DN = [];
  for (let k = 0; k < n; k++) {
    if (k) { const x0 = R[k * 2 - 2], y0 = R[k * 2 - 1], x1 = R[k * 2], y1 = R[k * 2 + 1], len = Math.hypot(x1 - x0, y1 - y0), m = Math.max(1, Math.ceil(len / (near((x0 + x1) / 2, (y0 + y1) / 2) < 30 + len / 2 ? 2.5 : 9))); for (let q = 1; q < m; q++) { D.push(x0 + (x1 - x0) * q / m, y0 + (y1 - y0) * q / m); DN.push(-1); } }
    D.push(R[k * 2], R[k * 2 + 1]); DN.push(N[k]);
  }
  const m = D.length / 2, sh = new Float32Array(m), ux = new Float32Array(m), uy = new Float32Array(m); let any = false;
  for (let q = 0; q < m; q++) {
    const x = D[q * 2], y = D[q * 2 + 1], r = nearest(x, y, hw + CLR + 4); if (!r || !atGrade(r.i)) continue;
    const a = Math.max(0, q - 1), b = Math.min(m - 1, q + 1), tx = D[b * 2] - D[a * 2], ty = D[b * 2 + 1] - D[a * 2 + 1], tl = Math.hypot(tx, ty) || 1, yw = T.YAW[r.i], c = Math.cos(yw), sn = Math.sin(yw);
    if (Math.abs(tx * sn + ty * c) / tl < .8) continue;   /* la cruza: no se toca */
    const lat = (x - T.X[r.i]) * c - (y - T.Y[r.i]) * sn; ux[q] = c; uy[q] = -sn; if (Math.abs(lat) < 1) continue;   /* montada sobre el eje: se quitará */
    if (Math.abs(lat) < hw + CLR) { sh[q] = (hw + CLR - Math.abs(lat)) * Math.sign(lat); any = true; }
  }
  if (any) { for (let pass = 0; pass < 3; pass++) { let prev = sh[0]; for (let q = 1; q < m - 1; q++) { const cur = sh[q], v = (prev + cur * 2 + sh[q + 1]) / 4; prev = cur; sh[q] = Math.abs(v) > Math.abs(cur) ? v : cur; } }
    for (let q = 0; q < m; q++) if (sh[q] && (ux[q] || uy[q])) { D[q * 2] += ux[q] * sh[q]; D[q * 2 + 1] += uy[q] * sh[q]; } }
  return { R: D, N: DN };
}
/* cuánto hay que subir un puente de carretera para librar la vía (0 si no la cruza o si la vía va en viaducto por encima) */
function railClear(P, zA, zB, tot) {
  const n = P.length / 2, hits = []; let need = 0, d = 0;
  for (let k = 1; k < n; k++) { const l = Math.hypot(P[k * 2] - P[k * 2 - 2], P[k * 2 + 1] - P[k * 2 - 1]); hits.length = 0; crossSeg(P[k * 2 - 2], P[k * 2 - 1], P[k * 2], P[k * 2 + 1], hits);
    for (let h = 0; h < hits.length; h += 2) { const i = hits[h]; if (T.TUN[i] || T.GAP[i] > 5) continue; need = Math.max(need, T.Z[i] + RAIL + 6.9 - lerp(zA, zB, (d + l / 2) / (tot || 1))); } d += l; }
  return need;
}
/* Pasos a nivel: solo quedan abiertos los de avenidas y calles principales, y de las calles de barrio una cada 350 m.
   Las demás se cortan contra el cerramiento de la vía. */
export function planCrossings() {
  const hits = [], list = [];
  W.roads.forEach((r, id) => { if (r.cls === 3 || r.cls === 4 || r.cls === 5 || (r.fl & 2)) return; const P = r.P;
    for (let k = r.a; k < r.b; k++) { if (P.lift[k] > 2.5) continue; hits.length = 0; crossSeg(P[k * 2], P[k * 2 + 1], P[k * 2 + 2], P[k * 2 + 3], hits); for (let h = 0; h < hits.length; h += 2) if (atGrade(hits[h])) list.push({ i: hits[h], s: (hits[h] + hits[h + 1]) * 10, id, cls: r.cls, hw: r.hw }); } });
  list.sort((a, b) => a.s - b.s); const keep = T.keepRoad = new Set(), kept = T.kept = []; let last = -1e9;
  for (const c of list) { if (c.cls > 2 || T.ST.some(st => Math.abs(st.i - c.i) < 15)) continue; if (c.cls <= 1 || c.s - last > 350) { keep.add(c.id); kept.push(c); last = c.s; } }
  T.cross = []; let lc = -99; for (const c of kept) if (c.i - lc >= 5 && c.i > 4 && c.i < T.n - 5) { T.cross.push(c.i); lc = c.i; }
  T.ncut = list.length - kept.length;
}
