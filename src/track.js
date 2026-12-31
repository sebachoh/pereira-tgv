/* La vía: el trazado del antiguo Ferrocarril de Caldas, muestreado cada 10 m. Solo geometría y consultas; el dibujo va aparte. */
import { clamp, lerp, angDiff, smooth } from './util.js';
import { W, M, gz, CELL, cotaDelta } from './world.js';

export const VMAX = 170;   /* velocidad máxima de la línea, km/h */
export const RAIL = .55;   /* cabeza del carril sobre la plataforma */
export const T = { n: 0, len: 0, X: null, Y: null, Z: null, LIM: null, GAP: null, YAW: null, KAP: null, TUN: null, FOSO: null, RAMPA: null, foso: null, fosos: [], ST: [], TUNS: [], cross: [] };
const bins = new Map();

/* Rellenos (x, y, radio en metros): tramos que van a ras de suelo aunque el relieve del mapa quede más de ELEV por debajo de la vía.
   · carrera 6.ª entre las calles 9 y 8 de Pereira: Street View (marzo de 2024) da la calle bajando pareja de 1.410 a 1.407 m, en terraza
     siete metros por encima de la avenida del Ferrocarril; la malla la dejaba a 1.403 y la vía cruzaba la hondonada en un puentecito,
     con la propia calle por debajo y un metro de altura libre. */
const RELLENOS = [[3889, 3504, 48]];
/* Variantes de Pereira. El trazado heredado cruzaba dos veces la avenida a nivel y en diagonal, con la vía quebrándose para colarse entre
   las calzadas. Las dos se resuelven con obra, sin salirse del corredor del ferrocarril viejo:
   · PK 0,55–0,67 (avenida 30 de Agosto con la calle 16). La curva a derechas tenía un garrote: el punto 62 se salía cuatro metros
     del círculo que dibujan los demás. Se retraza como un arco único de 158,6 m de radio entre los puntos 55 y 67 (42° de giro), y el
     viaducto del intercambiador de la calle 17, que bajaba a la mediana antes del cruce, se prolonga 180 m: sube a 31 ‰ desde el PK 0,28
     (antes pasaba a dos metros escasos sobre tres calzadas; ahora deja 4,5 m en todas), salva la calzada del PK 0,61 con 4,7 m libres y
     toma tierra en el PK 0,70, justo antes de pasar bajo los puentes de la carrera 12, a la cota natural del paso a nivel del PK 0,73.
   · PK 1,05–1,48 (avenida del Ferrocarril con la carrera 9). La vía salía de la mediana cortando en diagonal la calzada oriental. Como el
     terreno hace ahí una loma (1.417,5 m) y luego cae hacia la carrera 6.ª, la rasante deja de subirla: baja a 24 ‰ desde el PK 1,03,
     pasa en cajón bajo el cruce y la calle 9 (hasta 9 m bajo la calzada) y sale a nivel donde la ladera vuelve a su cota, en el PK 1,48.
     T.FOSO marca el tramo entre muros (el foso y su cajón: los dibuja gfx/foso.js) y T.foso guarda sus extremos.
   · PK 4,3–5,25 (avenida del Ferrocarril en Dosquebradas, glorieta de Postobón). El trazado heredado va por el eje de la avenida, que ahí
     sube al puente Industriales entre dos rampas macizas: la vía las atravesaba. La vía baja a 35 ‰ por la mediana, pasa en cajón
     bajo las rampas, la glorieta y su puente (gfx/glopostobon.js) y vuelve a salir por la mediana, 350 m antes de la estación.
   · PK 3,58–4,05 (avenida del Ferrocarril en Dosquebradas, glorieta de Makro). El trazado heredado la cruza en diagonal, con dos pasos a
     nivel sobre el anillo. El suelo de ahí se rehace con las cotas del IGAC (gfx/glomakro.js), 4 a 9 m por encima de la cañada que traía
     la malla: la vía entra casi a nivel en la loma, pasa en cajón bajo la calle 9 y el anillo y sale por el separador norte de la
     avenida, por el que sube al 37 ‰ hasta su cota de antes. */
const CAJON = 7.25;   /* del plano de la vía a la calle, lo que pide el cajón: 6,15 m libres sobre el carril, losa y firme */
function perfil(Z, pv, pas) {   /* rasante por tramos rectos entre [índice, cota], con los quiebros redondeados en acuerdo vertical */
  for (let k = 0; k < pv.length - 1; k++) for (let i = pv[k][0]; i <= pv[k + 1][0]; i++) Z[i] = lerp(pv[k][1], pv[k + 1][1], (i - pv[k][0]) / (pv[k + 1][0] - pv[k][0]));
  const a = pv[0][0], b = pv[pv.length - 1][0];
  for (let it = 0; it < pas; it++) { let prev = Z[a - 3]; for (let i = a - 2; i <= b + 2; i++) { const cur = Z[i]; Z[i] = (prev + 2 * cur + Z[i + 1]) / 4; prev = cur; } }
}
function variantes(X, Y, Z, n) {
  if (n < 200 || Math.hypot(X[62] - 3241.3, Y[62] - 3065.4) > 4 || Math.hypot(X[128] - 3671, Y[128] - 3409.9) > 4) return;   /* solo sobre el trazado para el que se proyectaron */
  { const a = 55, b = 67, D = 42 * Math.PI / 180, ax = X[a], ay = Y[a], bx = X[b], by = Y[b], L = Math.hypot(bx - ax, by - ay), R = L / 2 / Math.sin(D / 2), ux = (bx - ax) / L, uy = (by - ay) / L, h = R * Math.cos(D / 2);
    const cx = (ax + bx) / 2 + uy * h, cy = (ay + by) / 2 - ux * h, t0 = Math.atan2(ax - cx, ay - cy), t1 = Math.atan2(bx - cx, by - cy);
    for (let i = a + 1; i < b; i++) { const t = lerp(t0, t1, (i - a) / (b - a)); X[i] = cx + R * Math.sin(t); Y[i] = cy + R * Math.cos(t); } }
  perfil(Z, [[28, Z[28]], [52, gz(X[61], Y[61]) + 7.05], [63, gz(X[61], Y[61]) + 7.05], [73, gz(X[73], Y[73])], [84, Z[84]]], 6);
  for (let i = 64; i <= 72; i++) T.RAMPA[i] = 1;   /* la rampa de bajada es tablero hasta el suelo, no terraplén */
  perfil(Z, [[96, Z[96]], [99, Z[99]], [116, gz(X[116], Y[116]) - CAJON - .15], [131, gz(X[136], Y[136]) - CAJON - .35], [154, Z[154]]], 8);
  zanja(X, Y, Z, 126, 100, 156);
  if (n > 540 && Math.hypot(X[477] - 4441.3, Y[477] - 5451) < 14) { const bajo = i => gz(X[i], Y[i]) - CAJON - .3; T.zGlo = { i: 420, z: Z.slice(420, 535) };
    perfil(Z, [[425, Z[425]], [427, Z[427]], [452, Math.min(bajo(452), bajo(454))], [477, Math.min(bajo(470), bajo(477), bajo(484))], [502, Math.min(bajo(500), bajo(502))], [526, Z[526]], [528, Z[528]]], 6);
    zanja(X, Y, Z, 477, 424, 532); }
  if (n > 420 && Math.hypot(X[380] - 3867.2, Y[380] - 4670) < 14) { const bajo = i => gz(X[i], Y[i]) - CAJON - .35;
    perfil(Z, [[356, Z[356]], [358, Z[358]], [384, Math.min(bajo(382), bajo(384), bajo(385))], [388, bajo(387) - .1], [405, Z[405]], [407, Z[407]]], 6);
    zanja(X, Y, Z, 378, 355, 408); }
}
/* marca como foso el tramo hundido alrededor del índice m, y como cajón la parte con tierra de sobra encima */
function zanja(X, Y, Z, m, min, max) {
  const hondo = i => gz(X[i], Y[i]) - Z[i]; let a = m, b = m; while (a > min && hondo(a - 1) > .35) a--; while (b < max && hondo(b + 1) > .35) b++;
  let t0 = a, t1 = b; while (t0 < m && hondo(t0) < CAJON) t0++; while (t1 > m && hondo(t1) < CAJON) t1--;
  for (let i = a; i <= b; i++) T.FOSO[i] = 1;
  if (t1 - t0 > 4) { const r = [t0, t1], f = { a, b, t0, t1 }; r.foso = true; T.TUNS.push(r); for (let i = t0; i <= t1; i++) T.TUN[i] = 1; T.fosos.push(f); T.foso = T.foso || f;
    f.x0 = f.y0 = 1e9; f.x1 = f.y1 = -1e9; for (let i = a; i <= b; i++) { f.x0 = Math.min(f.x0, X[i] - 60); f.x1 = Math.max(f.x1, X[i] + 60); f.y0 = Math.min(f.y0, Y[i] - 60); f.y1 = Math.max(f.y1, Y[i] + 60); } }
}
export function initTrack() {
  const t = M.track, n = t.length; T.n = n; T.len = (n - 1) * 10;
  const X = T.X = new Float32Array(n), Y = T.Y = new Float32Array(n), Z = T.Z = new Float32Array(n), LIM = T.LIM = new Float32Array(n), GAP = T.GAP = new Float32Array(n), YAW = T.YAW = new Float32Array(n), KAP = T.KAP = new Float32Array(n), TUN = T.TUN = new Uint8Array(n);
  for (const r of M.tun || []) { T.TUNS.push(r); for (let i = r[0]; i <= r[1]; i++) TUN[i] = 1; }
  for (let i = 0; i < n; i++) { X[i] = t[i][0]; Y[i] = t[i][1]; Z[i] = t[i][2]; LIM[i] = Math.min(VMAX, Math.floor(t[i][3] * 1.23 / 5) * 5); const k = Math.floor(X[i] / 100) * 4096 + Math.floor(Y[i] / 100); if (!bins.has(k)) bins.set(k, []); bins.get(k).push(i); }
  /* el relieve de Pereira se corrige con las cotas oficiales: la rasante de la vía sube o baja con él, suavizada a 200 m para no quebrar la pendiente */
  { const dz = new Float32Array(n); let any = false; for (let i = 0; i < n; i++) { dz[i] = cotaDelta(X[i], Y[i]); if (dz[i]) any = true; }
    if (any) for (let i = 0; i < n; i++) { let a = 0, w = 0; for (let k = -20; k <= 20; k++) { const q = i + k; if (q < 0 || q >= n) continue; const ww = 21 - Math.abs(k); a += dz[q] * ww; w += ww; } Z[i] += a / w; } }
  T.FOSO = new Uint8Array(n); T.RAMPA = new Uint8Array(n); variantes(X, Y, Z, n);
  /* Túnel de La Popa (Dosquebradas). Tras el puente sobre el Otún la línea corría medio kilómetro a ras de suelo, pegada a la avenida,
     hasta pasar bajo el viaducto. Ahora baja desde el arranque del puente (35 ‰), pasa en túnel bajo la avenida y sube (40 ‰) para salir
     a la ladera de la quebrada, donde retoma la rasante de antes. El túnel es el tramo con más de 7,2 m de tierra encima. */
  { const a = 192, low = 236, b = 294;
    if (n > b + 10 && !(M.tun || []).some(r => r[0] < b && r[1] > a)) { const za = Z[a], zb = Z[b], zl = za - (low - a) * 10 * .035;
      for (let i = a + 1; i < b; i++) Z[i] = i <= low ? lerp(za, zl, (i - a) / (low - a)) : lerp(zl, zb, (i - low) / (b - low));
      for (let it = 0; it < 10; it++) { let prev = Z[a - 9]; for (let i = a - 8; i <= b + 8; i++) { const cur = Z[i]; Z[i] = (prev + 2 * cur + Z[i + 1]) / 4; prev = cur; } }   /* acuerdos verticales */
      let i0 = -1, i1 = -1; for (let i = a; i <= b; i++) if (gz(X[i], Y[i]) - Z[i] >= 7.2) { if (i0 < 0) i0 = i; i1 = i; }
      /* La boca norte queda justo bajo la avenida de La Popa: se alarga en falso túnel (hasta 40 m, mientras queden 2,5 m de tierra sobre
         el carril) para que la avenida pase entera por encima y el tren salga ya en la ladera de la quebrada. */
      for (let e = 0; e < 4 && i1 >= 0 && i1 < b - 2 && gz(X[i1 + 1], Y[i1 + 1]) - Z[i1 + 1] >= 2.5; e++) i1++;
      if (i0 >= 0 && i1 - i0 > 10) { const r = [i0, i1]; T.TUNS.push(r); for (let i = i0; i <= i1; i++) TUN[i] = 1; T.popa = r; } } }
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); YAW[i] = Math.atan2(X[b] - X[a], Y[b] - Y[a]); GAP[i] = Z[i] - gz(X[i], Y[i]); }
  /* Rellenos: donde la malla de 30 m hunde una calle que en la realidad va en terraza, la vía, que la sigue a su cota, saldría en puente
     sobre un hoyo que no existe. Ahí va a ras de suelo y el terreno se explana a su cota, como en el resto de la calle. */
  for (const r of RELLENOS) for (let i = 0; i < n; i++) if (GAP[i] > ELEV - .1 && Math.hypot(X[i] - r[0], Y[i] - r[1]) < r[2]) GAP[i] = ELEV - .1;   /* (GAP es de 32 bits: 3,2 redondeado quedaría por encima de ELEV) */
  for (let i = 0; i < n; i++) if (T.RAMPA[i] && GAP[i] > .7 && GAP[i] <= ELEV) GAP[i] = ELEV + .01;   /* rampa de viaducto: el tablero llega hasta el suelo */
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
  for (let i = 0; i < n; i++) w0[i] = T.TUN[i] || T.GAP[i] > ELEV || T.FOSO[i] ? 0 : 1;   /* el foso va entre muros: no hay talud */
  for (const r of T.TUNS) { if (r.foso) continue; w0[r[0]] = w0[r[0] + 1] = w0[r[1]] = w0[r[1] - 1] = 1; }   /* la trinchera llega hasta la boca del túnel */
  for (let i = 0; i < n; i++) { const a = w0[Math.max(0, i - 1)], b = w0[Math.min(n - 1, i + 1)]; w[i] = w0[i] ? (a + b + 2) / 4 : (a + b) / 8; }
  const mask = new Uint8Array(W.lx * W.ly), R = 47;
  for (let i = 0; i < n - 1; i++) {
    if (w[i] <= 0 && w[i + 1] <= 0 && !T.FOSO[i]) continue;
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
/* El foso a cielo abierto (ver `variantes`): distancia de (x, y) a su eje, 99 si queda lejos o no hay foso. Deja en FQ la cota de la
   vía en ese punto y si lo más cercano es justo una boca del cajón (el punto queda ya sobre la losa, no sobre el foso). */
export const FQ = { z: 0, boca: false };
export function dFoso(x, y) {
  let bd = 99; const X = T.X, Y = T.Y, Z = T.Z;
  for (const F of T.fosos) if (x > F.x0 && x < F.x1 && y > F.y0 && y < F.y1) for (let i = F.a; i < F.b; i++) { if (i >= F.t0 && i < F.t1) continue;
    const sx = X[i + 1] - X[i], sy = Y[i + 1] - Y[i], tr = ((x - X[i]) * sx + (y - Y[i]) * sy) / (sx * sx + sy * sy || 1), t = clamp(tr, 0, 1), d = Math.hypot(X[i] + sx * t - x, Y[i] + sy * t - y);
    if (d < bd) { bd = d; FQ.z = Z[i] + (Z[i + 1] - Z[i]) * t; FQ.boca = (i === F.t0 - 1 && tr > .9999) || (i === F.t1 && tr < .0001); } }
  return bd;
}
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
export const atGrade = i => !T.TUN[i] && (T.FOSO[i] === 1 || (T.GAP[i] <= ELEV && T.GAP[i] > -4));   /* el foso abierto cuenta: las calles no lo cruzan ni se le arriman */

/* ── la vía y las calles ──────────────────────────────────────────────────────────────────────────────────────────── */
export const CLR = 3.6;   /* del eje de la vía al borde de una calzada paralela, como poco */
/* Una calle que pasa cerca de la vía a ras de suelo: se le añaden puntos (para poder cortarla con precisión)
   y, si corre en paralelo demasiado pegada, se aparta de lado hasta dejar libre el corredor. */
/* Calzadas que el mapa trae a un lado y a otro de la vía y han de ir enteras por uno: [primer índice, último, clase, lado (-1: a la
   izquierda del sentido de la vía), hasta cuántos metros al otro lado se recogen].
   Junto al parque de la Paz la avenida del Ferrocarril hace la curva con unos 90 m de radio; la vía, que no puede, la corta por dentro y
   la calzada norte quedaba 135 m al sur de ella, con un paso a nivel en cada punta (PK 0,73 y 0,86). Ahora va al norte de la vía en todo
   el tramo, arrimada a ella por el borde del parque: una calzada a cada lado de la vía, como en el resto de la avenida, y ningún cruce. */
const LADO = [[72, 87, 0, -1, 12]];   /* ni un punto antes: en el 71 la calzada sur pasa a 11 m y se vendría también */
function railFix(R, N, hw, fl, cls) {
  const n = R.length / 2; let close = false; for (let k = 0; k < n && !close; k++) close = near(R[k * 2], R[k * 2 + 1]) < 60;
  if (!close) return { R, N };   /* también los puentes: un viaducto de carretera paralelo a la vía ha de quedar a su lado, no encima */
  const D = [], DN = [];
  for (let k = 0; k < n; k++) {
    if (k) { const x0 = R[k * 2 - 2], y0 = R[k * 2 - 1], x1 = R[k * 2], y1 = R[k * 2 + 1], len = Math.hypot(x1 - x0, y1 - y0), m = Math.max(1, Math.ceil(len / (near((x0 + x1) / 2, (y0 + y1) / 2) < 30 + len / 2 ? 2.5 : 9))); for (let q = 1; q < m; q++) { D.push(x0 + (x1 - x0) * q / m, y0 + (y1 - y0) * q / m); DN.push(-1); } }
    D.push(R[k * 2], R[k * 2 + 1]); DN.push(N[k]);
  }
  const m = D.length / 2, sh = new Float32Array(m), ux = new Float32Array(m), uy = new Float32Array(m); let any = false;
  for (let q = 0; q < m; q++) {
    const x = D[q * 2], y = D[q * 2 + 1], pide = cls === 0 && !(fl & 2), r = nearest(x, y, hw + CLR + (pide ? 14 : 4)); if (!r || !atGrade(r.i)) continue;
    if (pide) { const f = LADO.find(f => r.i >= f[0] && r.i <= f[1]);
      if (f) { const yw = T.YAW[r.i], c = Math.cos(yw), sn = Math.sin(yw), l = ((x - T.X[r.i]) * c - (y - T.Y[r.i]) * sn) * f[3], w = hw + CLR;   /* l: metros hacia el lado pedido */
        if (l < w && l > -f[4]) { ux[q] = c; uy[q] = -sn; sh[q] = (w - l) * f[3]; any = true; } continue; }
      if (r.d > hw + CLR + 4) continue; }
    const a = Math.max(0, q - 1), b = Math.min(m - 1, q + 1), tx = D[b * 2] - D[a * 2], ty = D[b * 2 + 1] - D[a * 2 + 1], tl = Math.hypot(tx, ty) || 1, yw = T.YAW[r.i], c = Math.cos(yw), sn = Math.sin(yw);
    if (Math.abs(tx * sn + ty * c) / tl < .8) continue;   /* la cruza: no se toca */
    const lat = (x - T.X[r.i]) * c - (y - T.Y[r.i]) * sn; ux[q] = c; uy[q] = -sn; if (Math.abs(lat) < 1) continue;   /* montada sobre el eje: se quitará */
    const cl = CLR + (T.FOSO[r.i] ? .7 : 0); if (Math.abs(lat) < hw + cl) { sh[q] = (hw + cl - Math.abs(lat)) * Math.sign(lat); any = true; }   /* junto al foso, medio metro más: ahí va su muro */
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
  for (const c of list) { if (T.FOSO[c.i]) { last = Math.max(last, c.s); continue; }   /* el foso corta la calle y cuenta como cruce resuelto: no se abre otro paso a nivel a su lado */
    if (c.cls > 2 || T.ST.some(st => Math.abs(st.i - c.i) < 15)) continue; if (c.cls <= 1 || c.s - last > 350) { keep.add(c.id); kept.push(c); last = c.s; } }
  T.cross = []; let lc = -99; for (const c of kept) if (c.i - lc >= 5 && c.i > 4 && c.i < T.n - 5) { T.cross.push(c.i); lc = c.i; }
  T.ncut = list.length - kept.length;
}
