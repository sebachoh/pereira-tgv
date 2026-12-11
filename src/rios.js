/* Los ríos, de cerca. El mapa trae cada río como una línea, y el relieve (una malla de 30 m) no tiene cauce: una cinta de agua tendida
   encima queda medio enterrada en la ladera y sube y baja con cada bulto del terreno. Aquí se prepara un cauce de verdad para los ríos
   que pasan cerca de la vía, entero a menos de 220 m de ella y desvanecido a los 300:
   · la línea del mapa se suaviza; fuera de la ciudad se asienta en la vaguada que tiene el relieve (el mapa y el relieve no casan: a veces
     la línea trepa 30 m por la ladera) y, donde pisa la explanación de la vía, se aparta a su lado;
   · la lámina de agua baja siempre: su cota es el mínimo del terreno a lo ancho del cauce, acumulado aguas abajo y suavizado
     (los pozos y los rápidos salen solos, donde el relieve se allana o se quiebra);
   · el relieve se excava con ese perfil (W.rio, que gz aplica como la explanación de la vía): lecho, playa de cantos y talud;
   · una calle que cruza sin puente lo hace sobre un cajón: ahí no se excava y el agua se interrumpe.
   La malla fina del relieve (6 m) se extiende a esas piezas (W.rioCor). Lo que se ve —agua, espuma, orillas, piedras, y la cinta de agua
   del resto de esos ríos— lo pone gfx/rios.js; la vegetación de ribera, gfx/veg.js con las plantas que aquí se proponen (W.rioVeg). */
import { W, gz, gzRaw, CELL, CHUNK } from './world.js';
import { T } from './track.js';
import { clamp, hash2, vnoise, smooth } from './util.js';

export const RIO = { tramos: [], n: 0, m: 0, corridos: 0, asentados: 0, asMax: 0, lazos: 0, puentes: 0, puentesSueltos: 0, cajones: 0, hondo: 0, hist: [0, 0, 0, 0, 0], sube: 0 };
const D1 = 220, D2 = 300;      /* a esta distancia de la vía el cauce está entero; a esta otra, ya no hay */
const PASO = 7, LECHO = .7, PLAYA = 3, TALUD = .85, ALC = 24, RS = 10, TOPE = 16, TOPEU = 3.6;   /* TOPE: lo más que se excava bajo el fondo del valle, en el campo y en la ciudad */

/* la vía más cercana a un punto: distancia, índice y lado (derecha de la marcha > 0) */
function buscador() {
  const Q = 150, g = new Map();
  for (let i = 0; i < T.n; i++) { const k = Math.floor(T.X[i] / Q) * 8192 + Math.floor(T.Y[i] / Q); (g.get(k) || g.set(k, []).get(k)).push(i); }
  return (x, y, R) => {
    let bd = R * R, bi = -1; const a1 = Math.floor((x + R) / Q), b1 = Math.floor((y + R) / Q);
    for (let a = Math.floor((x - R) / Q); a <= a1; a++) for (let b = Math.floor((y - R) / Q); b <= b1; b++) { const L = g.get(a * 8192 + b); if (L) for (const i of L) { const dx = T.X[i] - x, dy = T.Y[i] - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; bi = i; } } }
    if (bi < 0) return null;
    /* afinado sobre los dos tramos vecinos */
    let bx = T.X[bi], by = T.Y[bi], d = Math.sqrt(bd);
    for (const j of [bi - 1, bi]) { if (j < 0 || j >= T.n - 1) continue; const sx = T.X[j + 1] - T.X[j], sy = T.Y[j + 1] - T.Y[j], t = clamp(((x - T.X[j]) * sx + (y - T.Y[j]) * sy) / (sx * sx + sy * sy || 1), 0, 1), px = T.X[j] + sx * t, py = T.Y[j] + sy * t, dd = Math.hypot(px - x, py - y); if (dd < d) { d = dd; bx = px; by = py; } }
    const yw = T.YAW[bi], o = (x - bx) * Math.cos(yw) - (y - by) * Math.sin(yw);
    return { d, i: bi, px: bx, py: by, lado: o >= 0 ? 1 : -1 };
  };
}

/* los ríos del mapa, cosidos: un río largo viene en varios trozos, uno detrás de otro. atA / atB: el extremo toca otro río (una junta) */
function cadenas() {
  const RV = W.ways.filter(P => P.cls === 3 && P.length >= 4), cl = (x, y) => Math.round(x) + ':' + Math.round(y), ini = new Map(), fin = new Map(), pon = (M, k, P) => (M.get(k) || M.set(k, []).get(k)).push(P);
  for (const P of RV) { pon(ini, cl(P[0], P[1]), P); pon(fin, cl(P[P.length - 2], P[P.length - 1]), P); }
  const sigue = P => { const k = cl(P[P.length - 2], P[P.length - 1]), a = ini.get(k), b = fin.get(k); return a && a.length === 1 && b.length === 1 && a[0] !== P ? a[0] : null; }, cont = new Set(), hecho = new Set(), out = [], cuantos = k => (ini.get(k) || []).length + (fin.get(k) || []).length;
  for (const P of RV) { const s = sigue(P); if (s) cont.add(s); }
  const arma = P => { const Q = [], ways = []; let p = P; while (p && !hecho.has(p)) { hecho.add(p); ways.push(p); for (let k = Q.length ? 1 : 0; k < p.length / 2; k++) Q.push([p[k * 2], p[k * 2 + 1]]); p = sigue(p); }
    out.push({ Q, ways, hw: P.hw || 8, atA: cuantos(cl(Q[0][0], Q[0][1])) > 1, atB: cuantos(cl(Q[Q.length - 1][0], Q[Q.length - 1][1])) > 1 }); };
  for (const P of RV) if (!cont.has(P) && !hecho.has(P)) arma(P);
  for (const P of RV) if (!hecho.has(P)) arma(P);
  return out;
}
/* las esquinas, redondeadas; y la línea, con un punto cada PASO metros */
function redondea(Q) { for (let it = 0; it < 2; it++) { const R = [Q[0]]; for (let k = 0; k < Q.length - 1; k++) { const a = Q[k], b = Q[k + 1]; R.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } R.push(Q[Q.length - 1]); Q = R; } return Q; }
function aPaso(Q) {
  const X = [Q[0][0]], Y = [Q[0][1]]; let resto = PASO;
  for (let k = 1; k < Q.length; k++) { const a = Q[k - 1], b = Q[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let t = resto; while (t <= l) { X.push(a[0] + (b[0] - a[0]) * t / l); Y.push(a[1] + (b[1] - a[1]) * t / l); t += PASO; } resto = t - l; }
  const e = Q[Q.length - 1]; if (Math.hypot(e[0] - X[X.length - 1], e[1] - Y[Y.length - 1]) > PASO * .4) { X.push(e[0]); Y.push(e[1]); } else { X[X.length - 1] = e[0]; Y[Y.length - 1] = e[1]; }
  return [X, Y];
}

/* Asentar el río en la vaguada. El relieve es una malla de 30 m y la línea del mapa está calcada de la foto: en un valle encajado no
   casan, y la línea aparece colgada de la ladera, hasta 30 m por encima del fondo que tiene 60 m más allá. Excavar ahí abriría un tajo
   absurdo (y junto a la vía, la explanación lo volvería a tapar). Se busca, pues, a lo ancho de cada punto (±96 m) el camino más bajo
   que siga siendo una línea suave (programación dinámica: cota + lo que se aparta de la línea + lo que salta de un punto al siguiente),
   sin meterse en la explanación de la vía: cuanto más alta va la vía sobre el río, más sitio necesita su talud.
   Los puntos «fijos» no se mueven: la ciudad (el relieve es el medido y las casas del mapa siguen la orilla), los puentes y las juntas. */
function asienta(X, Y, Wd, fijo, cerca, llano) {
  const n = X.length, NC = 33, MID = 16, DO = 6, MU = .03, cost = new Float32Array(n * NC), back = new Uint8Array(n * NC), NX = new Float32Array(n), NY = new Float32Array(n); let libre = false;
  for (let k = 0; k < n; k++) { const a = Math.max(0, k - 2), b = Math.min(n - 1, k + 2), l = Math.hypot(X[b] - X[a], Y[b] - Y[a]) || 1; NX[k] = -(Y[b] - Y[a]) / l; NY[k] = (X[b] - X[a]) / l;
    if (fijo[k]) { for (let j = 0; j < NC; j++) cost[k * NC + j] = j === MID ? 0 : 1e6; continue; }
    libre = true; const z0 = gzRaw(X[k], Y[k]);
    for (let j = 0; j < NC; j++) { const o = (j - MID) * DO, x = X[k] + NX[k] * o, y = Y[k] + NY[k] * o, z = gzRaw(x, y), v = cerca(x, y, 64);
      cost[k * NC + j] = z - z0 + Math.abs(o) * .05 + (v && llano(v.i) && v.d < Wd[k] + clamp(12.5 + 1.7 * Math.max(0, T.Z[v.i] - z), 13, 46) + 2 ? 1e5 : 0); } }
  if (!libre) return null;
  let prev = new Float64Array(NC), cur = new Float64Array(NC); for (let j = 0; j < NC; j++) prev[j] = cost[j];
  for (let k = 1; k < n; k++) { for (let j = 0; j < NC; j++) { let m = 1e300, mi = 0; for (let i = 0; i < NC; i++) { const d = (j - i) * DO, v = prev[i] + MU * d * d; if (v < m) { m = v; mi = i; } } cur[j] = m + cost[k * NC + j]; back[k * NC + j] = mi; } const t = prev; prev = cur; cur = t; }
  let j = 0; for (let i = 1; i < NC; i++) if (prev[i] < prev[j]) j = i;
  const O = new Float32Array(n); for (let k = n - 1; k >= 0; k--) { O[k] = (j - MID) * DO; j = back[k * NC + j]; }
  for (let p = 0; p < 3; p++) { const O2 = O.slice(); for (let k = 1; k < n - 1; k++) O[k] = (O2[k - 1] + 2 * O2[k] + O2[k + 1]) / 4; }
  /* sin lazos: donde el desplazamiento dobla la línea sobre sí misma (una curva más cerrada que lo que se aparta), se rebaja */
  for (let it = 0; it < 8; it++) { let mal = false; for (let k = 0; k < n - 1; k++) { const ax = X[k + 1] - X[k], ay = Y[k + 1] - Y[k], bx = ax + NX[k + 1] * O[k + 1] - NX[k] * O[k], by = ay + NY[k + 1] * O[k + 1] - NY[k] * O[k]; if (ax * bx + ay * by < .3 * (ax * ax + ay * ay)) { mal = true; RIO.lazos++; for (let q = Math.max(0, k - 3); q <= Math.min(n - 1, k + 4); q++) O[q] *= .78; } } if (!mal) break; }
  return { O, NX, NY };
}

/* el perfil del cauce a d metros del eje, respecto de la lámina de agua: lecho, orilla sumergida, playa y talud */
const perfil = (d, w) => d <= w - 2.5 ? -LECHO : d <= w ? -LECHO * (w - d) / 2.5 : d <= w + PLAYA ? (d - w) * .15 : PLAYA * .15 + (d - w - PLAYA) * TALUD;

export function prepRios() {
  if (!T.n || !W.ways) return;
  const cerca = buscador(), llano = i => !T.TUN[i] && T.GAP[i] < 4.5 && T.GAP[i] > -7, fin = new Map(), clave = (x, y) => Math.round(x / 3) * 65536 + Math.round(y / 3), L = [];
  const ciudad = (x, y) => { const lc = W.LC[clamp((y / CELL) | 0, 0, W.ly - 1) * W.lx + clamp((x / CELL) | 0, 0, W.lx - 1)]; return lc === 2 || lc === 3; };
  /* ¿cruza una calle el tramo a–b? bit 1: por puente; bit 2: a nivel */
  const cruza = (ax, ay, bx, by) => { let r = 0; const ia = (ax / CELL) | 0, ja = (ay / CELL) | 0, ib = (bx / CELL) | 0, jb = (by / CELL) | 0;
    for (let q = 0; q < 2; q++) { const i = q ? ib : ia, j = q ? jb : ja; if ((q && i === ia && j === ja) || i < 0 || j < 0 || i >= W.lx || j >= W.ly) continue; const S = W.cellR[j * W.lx + i]; if (!S) continue;
      for (let o = 0; o < S.length; o += 10) { if (S[o + 6] === 3 || S[o + 6] === 4) continue; const cx = S[o], cy = S[o + 1], dx = S[o + 3], dy = S[o + 4], d1 = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax), d2 = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax), d3 = (dx - cx) * (ay - cy) - (dy - cy) * (ax - cx), d4 = (dx - cx) * (by - cy) - (dy - cy) * (bx - cx); if (d1 * d2 < 0 && d3 * d4 < 0) r |= S[o + 8] & 2 ? 1 : 2; } }
    return r; };
  for (const ch of cadenas()) {
    /* ¿pasa cerca de la vía? (los puntos del mapa van hasta a 80 m unos de otros) */
    let toca = false; for (const q of ch.Q) if (cerca(q[0], q[1], D2 + 90)) { toca = true; break; } if (!toca) continue;
    let [X, Y] = aPaso(redondea(ch.Q)), n = X.length; if (n < 6) continue;
    /* media anchura de la lámina: la del mapa, con sus ensanches y angosturas */
    const hw = ch.hw, ancho = () => { const w = new Float32Array(X.length); for (let k = 0; k < w.length; k++) w[k] = hw * (1 + vnoise(X[k] / 55 + 3.3, Y[k] / 55 + 8.1) * .34); return w; }; let Wd = ancho();
    /* a la vaguada (asienta) */
    { const fijo = new Uint8Array(n); for (let k = 0; k < n; k++) if (ciudad(X[k], Y[k])) fijo[k] = 1;
      /* un puente sujeta el río… si el relieve le da la razón: si la línea del mapa pasa ahí 5 m o más por encima de la vaguada, el puente
         se queda donde está y el río se va al fondo (cruzará la carretera por un cajón) */
      for (let k = 1; k < n - 1; k++) if (!fijo[k] && cruza(X[k], Y[k], X[k + 1], Y[k + 1]) & 1) { const l = Math.hypot(X[k + 1] - X[k - 1], Y[k + 1] - Y[k - 1]) || 1, nx = -(Y[k + 1] - Y[k - 1]) / l, ny = (X[k + 1] - X[k - 1]) / l, z0 = gzRaw(X[k], Y[k]); let zm = z0; for (let o = -96; o <= 96; o += 12) zm = Math.min(zm, gzRaw(X[k] + nx * o, Y[k] + ny * o));
        if (z0 - zm < 5) { RIO.puentes++; for (let j = Math.max(0, k - 4); j <= Math.min(n - 1, k + 5); j++) fijo[j] = 1; } else RIO.puentesSueltos++; }
      if (ch.atA) for (let k = 0; k < Math.min(4, n); k++) fijo[k] = 1; if (ch.atB) for (let k = Math.max(0, n - 4); k < n; k++) fijo[k] = 1;
      const A = asienta(X, Y, Wd, fijo, cerca, llano);
      if (A) { const Q = []; for (let k = 0; k < n; k++) { Q.push([X[k] + A.NX[k] * A.O[k], Y[k] + A.NY[k] * A.O[k]]); const o = Math.abs(A.O[k]); if (o > 3) RIO.asentados++; if (o > RIO.asMax) RIO.asMax = o; } [X, Y] = aPaso(Q); n = X.length; Wd = ancho(); } }
    if (n < 6) continue;
    /* donde el río y la explanación de la vía aún se pisan (en la ciudad), el río se aparta a su lado (un cruce de verdad se deja como está) */
    for (let it = 0; it < 3; it++) {
      const C = new Array(n); let mov = false;
      for (let k = 0; k < n; k++) { const c = cerca(X[k], Y[k], Wd[k] + 13); C[k] = c && llano(c.i) ? c : null; }
      for (let a = 0; a < n; a++) { if (!C[a]) continue; let b = a; while (b + 1 < n && C[b + 1]) b++;
        let giros = 0; for (let k = a + 1; k <= b; k++) if (C[k].lado !== C[k - 1].lado) giros++;
        const antes = a > 0 ? (cerca(X[a - 1], Y[a - 1], 80) || C[a]).lado : C[a].lado, tras = b < n - 1 ? (cerca(X[b + 1], Y[b + 1], 80) || C[b]).lado : C[b].lado;
        if (!(antes !== tras && (b - a) * PASO < 75)) {
          let s = 0; for (let k = a; k <= b; k++) s += C[k].lado; const may = s >= 0 ? 1 : -1;
          for (let k = a; k <= b; k++) { let lado = giros === 1 ? C[k].lado : may;
            if (giros === 1) { let junto = false; for (let j = Math.max(a, k - 3); j <= Math.min(b, k + 3); j++) if (C[j].lado !== C[k].lado) junto = true; if (junto) continue; }
            const c = C[k], yw = T.YAW[c.i], dm = Wd[k] + 13; X[k] = c.px + Math.cos(yw) * lado * dm; Y[k] = c.py - Math.sin(yw) * lado * dm; mov = true; RIO.corridos++; }
          const k0 = Math.max(1, a - 7), k1 = Math.min(n - 2, b + 7);
          for (let p = 0; p < 3; p++) { const X2 = X.slice(), Y2 = Y.slice(); for (let k = k0; k <= k1; k++) { X[k] = (X2[k - 1] + 2 * X2[k] + X2[k + 1]) / 4; Y[k] = (Y2[k - 1] + 2 * Y2[k] + Y2[k + 1]) / 4; } }
        }
        a = b; }
      if (!mov) break;
    }
    /* peso del detalle según la distancia a la vía (un túnel no cuenta: desde dentro no se ve el río) */
    let F = new Float32Array(n), DV = new Float32Array(n), alguno = false;
    for (let k = 0; k < n; k++) { const c = cerca(X[k], Y[k], D2 + 20); let d = c ? c.d : 999; if (c && T.TUN[c.i]) d += 160; DV[k] = d; F[k] = 1 - smooth(D1, D2, d); if (F[k] > 0) alguno = true; }
    if (!alguno) continue;
    /* una calle que cruza a nivel, sin puente, lo hace sobre un cajón: ahí no se excava (FC, el peso de la excavación, cae a cero) */
    let FC = F.slice();
    for (let k = 0; k < n - 1; k++) { if (F[k] <= 0 && F[k + 1] <= 0) continue; if (cruza(X[k], Y[k], X[k + 1], Y[k + 1]) & 2) { RIO.cajones++; for (let j = Math.max(0, k - 4); j <= Math.min(n - 1, k + 5); j++) FC[j] = Math.min(FC[j], F[j] * smooth(1.2, 4.6, Math.abs(j - k - .5))); } }
    /* fondo del valle a lo ancho */
    let C = new Float32Array(n);
    for (let k = 0; k < n; k++) { const a = Math.max(0, k - 1), b = Math.min(n - 1, k + 1), l = Math.hypot(X[b] - X[a], Y[b] - Y[a]) || 1, nx = -(Y[b] - Y[a]) / l, ny = (X[b] - X[a]) / l;
      let m = 1e9; for (const o of [-1, -.5, 0, .5, 1]) m = Math.min(m, gzRaw(X[k] + nx * o * Wd[k], Y[k] + ny * o * Wd[k])); C[k] = m; }
    /* aguas abajo: el mapa dibuja los ríos en el sentido de la corriente; si el relieve dice claramente lo contrario, se le hace caso */
    const q = Math.max(2, (n * .15) | 0); let za = 0, zb = 0; for (let k = 0; k < q; k++) { za += C[k]; zb += C[n - 1 - k]; }
    if ((zb - za) / q > 1.5) { X.reverse(); Y.reverse(); Wd.reverse(); F.reverse(); FC.reverse(); DV.reverse(); C.reverse(); }
    for (const P of ch.ways) P.rio = 1;   /* este río ya no lo tiende city.js */
    L.push({ X, Y, Wd, F, FC, DV, C, n, alto: C[0] });
  }
  /* cota de la lámina, de arriba abajo; cada río arranca a la cota con que le llega el anterior */
  L.sort((a, b) => b.alto - a.alto);
  for (const R of L) {
    const { X, Y, C, n } = R, Z = R.Z = new Float32Array(n); let m = Math.min(C[0] - .35, fin.has(clave(X[0], Y[0])) ? fin.get(clave(X[0], Y[0])) : 1e9);
    for (let k = 0; k < n; k++) { m = Math.min(m, C[k] - .35); Z[k] = m; }
    /* En un cañón más angosto que la malla del relieve, el fondo sale como una ristra de hoyas y collados: el río los corta (un tajo corto
       y hondo, que es lo que hay). En la ciudad, donde hay calles y casas en la orilla, no se excava más de TOPEU: si la línea trepa
       por un bulto, la lámina sube con él, repartido en un trecho largo */
    let sube = false; for (let k = 0; k < n; k++) { const tp = ciudad(X[k], Y[k]) ? TOPEU : TOPE; let cm = 1e9; for (let j = Math.max(0, k - 5); j <= Math.min(n - 1, k + 5); j++) cm = Math.min(cm, C[j]);   /* un bulto de menos de 70 m (un puente, una casa que se coló en el relieve) se corta sin más */
      if (cm - tp > Z[k]) { Z[k] = cm - tp; sube = true; if (R.F[k] > 0) RIO.sube++; } }
    if (sube) for (let p = 0; p < 6; p++) { const Z2 = Z.slice(); for (let k = 1; k < n - 1; k++) Z[k] = Math.min(C[k] - .35, (Z2[k - 1] + 2 * Z2[k] + Z2[k + 1]) / 4); }
    const Z2 = Z.slice(); for (let k = 0; k < n; k++) { let s = 0, c = 0; for (let j = k; j < Math.min(n, k + 5); j++) { s += Z2[j]; c++; } Z[k] = Math.min(C[k] - .35, s / c); }
    fin.set(clave(X[n - 1], Y[n - 1]), Z[n - 1]);
    for (let k = 0; k < n; k++) if (R.FC[k] >= 1) { const d = C[k] - Z[k]; RIO.hondo = Math.max(RIO.hondo, d); RIO.hist[d < .8 ? 0 : d < 1.6 ? 1 : d < 3 ? 2 : d < 6 ? 3 : 4]++; }
  }
  /* cada río, entero y aguas abajo: eje, cota, anchura, pesos (F: detalle; FC: excavación), distancia a la vía, abscisa, normal y rápidos */
  for (const R of L) {
    const m = R.n, t = { n: m, X: Float32Array.from(R.X), Y: Float32Array.from(R.Y), Z: R.Z, W: R.Wd, F: R.F, FC: R.FC, D: R.DV, S: new Float32Array(m), NX: new Float32Array(m), NY: new Float32Array(m), R: new Float32Array(m) };
    for (let j = 0; j < m; j++) { const p = Math.max(0, j - 1), s = Math.min(m - 1, j + 1), l = Math.hypot(t.X[s] - t.X[p], t.Y[s] - t.Y[p]) || 1; t.NX[j] = -(t.Y[s] - t.Y[p]) / l; t.NY[j] = (t.X[s] - t.X[p]) / l; if (j) t.S[j] = t.S[j - 1] + Math.hypot(t.X[j] - t.X[j - 1], t.Y[j] - t.Y[j - 1]);
      t.R[j] = clamp(((t.Z[p] - t.Z[s]) / l - .004) / .036, 0, 1);   /* rápido: nada por debajo del 0,4 % de pendiente, entero con el 4 % (el Otún en Pereira baja al 2,5 %) */
      if (t.FC[j] > 0) { RIO.n++; RIO.m += PASO; } }
    RIO.tramos.push(t);
  }
  if (!RIO.tramos.length) return;
  /* índice por celdas de 60 m para excavar, y piezas de 240 m que necesitan la malla fina */
  const lx = W.lx, ly = W.ly, cel = new Array(lx * ly).fill(null), cor = new Set();
  for (const t of RIO.tramos) for (let k = 0; k < t.n - 1; k++) {
    if (t.FC[k] <= 0 && t.FC[k + 1] <= 0) continue;
    const r = Math.max(t.W[k], t.W[k + 1]) + ALC, x0 = Math.min(t.X[k], t.X[k + 1]) - r, x1 = Math.max(t.X[k], t.X[k + 1]) + r, y0 = Math.min(t.Y[k], t.Y[k + 1]) - r, y1 = Math.max(t.Y[k], t.Y[k + 1]) + r;
    for (let j = Math.max(0, Math.floor(y0 / CELL)); j <= Math.min(ly - 1, Math.floor(y1 / CELL)); j++) for (let i = Math.max(0, Math.floor(x0 / CELL)); i <= Math.min(lx - 1, Math.floor(x1 / CELL)); i++) (cel[j * lx + i] || (cel[j * lx + i] = [])).push(t.X[k], t.Y[k], t.X[k + 1], t.Y[k + 1], t.Z[k], t.Z[k + 1], t.W[k], t.W[k + 1], t.FC[k], t.FC[k + 1]);
    for (let j = Math.max(0, Math.floor(y0 / CHUNK)); j <= Math.min(W.gy - 1, Math.floor(y1 / CHUNK)); j++) for (let i = Math.max(0, Math.floor(x0 / CHUNK)); i <= Math.min(W.gx - 1, Math.floor(x1 / CHUNK)); i++) cor.add(j * W.gx + i);
  }
  const CL = cel.map(a => (a ? new Float32Array(a) : null)), o = { d: 0, z: 0, w: 0, f: 0 };
  /* el punto del cauce más cercano: distancia al eje, cota del agua, media anchura y peso */
  const junto = (x, y) => {
    const i = (x / CELL) | 0, j = (y / CELL) | 0; if (i < 0 || j < 0 || i >= lx || j >= ly) return null; const S = CL[j * lx + i]; if (!S) return null;
    let bd = 1e9; for (let q = 0; q < S.length; q += RS) { const sx = S[q + 2] - S[q], sy = S[q + 3] - S[q + 1], t = clamp(((x - S[q]) * sx + (y - S[q + 1]) * sy) / (sx * sx + sy * sy || 1), 0, 1), dx = S[q] + sx * t - x, dy = S[q + 1] + sy * t - y, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; o.z = S[q + 4] + (S[q + 5] - S[q + 4]) * t; o.w = S[q + 6] + (S[q + 7] - S[q + 6]) * t; o.f = S[q + 8] + (S[q + 9] - S[q + 8]) * t; } }
    o.d = Math.sqrt(bd); return o;
  };
  W.rm = CL; W.rioCor = cor; W.rioAt = junto;
  W.rio = (x, y, z) => { const p = junto(x, y); if (!p || p.d > p.w + ALC || p.f <= 0) return z; const c = p.z + perfil(p.d, p.w); return c < z ? z + (c - z) * p.f : z; };
  W.rioIn = (x, y, m) => { const p = junto(x, y); return !!p && p.f > .3 && p.d < p.w + m; };          /* dentro del cauce (más m metros de orilla) */
  /* ribera: guadua, monte y platanera a 5–18 m del agua; gfx/veg.js las siembra donde no hay calle, casa ni vía */
  const veg = new Map();
  for (const t of RIO.tramos) for (let k = 1; k < t.n - 1; k++) { if (t.FC[k] < .25) continue;
    for (const sg of [-1, 1]) for (let e = 0; e < 2; e++) { const r = hash2(t.X[k] * .317 + sg * 3.1 + e * 7.7, t.Y[k] * .571 + 1.3), r2 = hash2(t.X[k] * .713 + e, t.Y[k] * .129 + sg), r3 = hash2(t.X[k] * .091 + sg, t.Y[k] * .877 + e * 2.9); if (r > (e ? .5 : .88)) continue;
      const d = t.W[k] + (e ? 10 + r2 * 9 : 5.2 + r2 * 6), x = t.X[k] + t.NX[k] * sg * d + (r3 - .5) * 5, y = t.Y[k] + t.NY[k] * sg * d + (r - .5) * 5, i = (x / CELL) | 0, j = (y / CELL) | 0; if (i < 0 || j < 0 || i >= lx || j >= ly) continue;
      const sp = r3 < .5 ? 3 : r3 < .72 ? 0 : r3 < .84 ? 1 : r3 < .93 ? 5 : 4, h = sp === 3 ? 11 + r2 * 7 : sp === 0 ? 8 + r2 * 8 : sp === 1 ? 14 + r2 * 10 : sp === 5 ? 3.4 + r2 * 1.8 : 2.2 + r2 * 2, w = sp === 3 ? h * 1.05 : sp === 1 ? h * .66 : sp === 5 ? h * 1.1 : h * (.95 + r * .2);
      (veg.get(j * lx + i) || veg.set(j * lx + i, []).get(j * lx + i)).push(x, y, sp, h, w, t.D[k] < 110 ? 2 : 0); } }
  W.rioVeg = veg;
}
/* ¿queda el agua a la vista en este punto del eje? (no bajo el terraplén de la vía o el cajón de una calle, ni donde el cauce aún no está excavado del todo) */
export const aLaVista = (t, k) => gz(t.X[k], t.Y[k]) < t.Z[k] - .12;
