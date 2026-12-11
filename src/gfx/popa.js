/* La avenida de La Popa y la vía antigua (Dosquebradas), sobre el túnel de la línea.

   Entre San Judas y el estribo del viaducto, la avenida (ruta 29) sube al 10–11 % cortada a media ladera: una sola calzada de tres
   carriles (dos de subida y uno de bajada, con doble línea amarilla), cuneta y talud de pasto del lado del monte, y una defensa de
   concreto sobre el barranco arbolado que cae a la calle 5. Arriba del talud, entre 2 y 20 m más alta, corre casi a nivel la vía
   antigua Pereira–Dosquebradas, la banca del ferrocarril viejo; bajo ella va el túnel de la línea del juego.
   (Satélite y Street View de abril de 2024; las cotas son las de sus panorámicas, con la cámara a 3 m del suelo.)

   El relieve de 30 m no ve nada de esto: promedia las dos bancas en una loma, y la avenida quedaba hasta 11 m alta, con lomos y
   tumbada de lado; el mapa, además, la trae partida en dos calzadas y el juego les ponía un separador de adoquín. Aquí:
   · una explanada de corredores (explanada.js, el motor del intercambiador de la calle 17) da el suelo de verdad: la avenida con su
     perfil, la vía antigua con el suyo, el arranque de la calle 5 y el de la calle que baja a San Judas, y los taludes entre ellos;
   · sobre el túnel el terreno no baja de 7,9 m sobre el carril (un lomo suave en el talud donde hace falta);
   · la calzada de bajada se arrima a la de subida y las dos se dibujan como una sola, sin andenes; este módulo pone la doble línea
     amarilla, la cuneta, la defensa, el pasto del talud, el manto del barranco y su siembra. */
import * as THREE from 'three';
import { clamp, lerp, smooth, hash2, vnoise } from '../util.js';
import { W, gz, gzRaw, gzDraw, groundColor, nearRoad, CELL } from '../world.js';
import { T, RAIL } from '../track.js';
import { G } from './scene.js';
import { Buf } from './victoria.js';
import { TERR } from './terrain.js';
import { CITY } from './city.js';
import { explanada, cerca, tabla } from './explanada.js';
import { texPrado, texManto, enCasa, enCalle, treeNear, forceTree } from './talud6a.js';

export const POPA = { listo: false, ready: false, group: null, tri: 0, celdas: 0, casas: 0, arboles: 0, plantas: 0, pasto: 0, manto: 0 };

const lin = v => Math.pow(clamp(v, 0, 1), 2.2);

/* ── ejes, tal como los trae el mapa del juego ───────────────────────────────────────────────────────────────────── */
const AVP = [4213, 3702, 4220, 3718, 4222, 3729, 4239, 3761, 4241, 3772, 4226, 3804, 4215, 3818, 4145, 3900, 4121, 3922, 4084, 3942, 4068, 3954, 4029, 3993];   /* la avenida: eje de la calzada de subida */
const VAP = [4349.9, 3730.6, 4219, 3854, 4151, 3924, 4132, 3938, 4118, 3944, 4029, 3993];   /* la vía antigua */
const C5P = [4212, 3809, 4201, 3821, 4157, 3853, 4097, 3886, 3990.3, 3938.4];             /* la calle 5, que sale de la avenida y baja por el barranco */
const C4P = [4241, 3772, 4203, 3792, 4127.1, 3829.8];                                    /* la calle que baja a San Judas */
/* una línea de puntos como camino */
function linea(p) {
  const n = p.length / 2, D = [0]; for (let k = 1; k < n; k++) D.push(D[k - 1] + Math.hypot(p[k * 2] - p[k * 2 - 2], p[k * 2 + 1] - p[k * 2 - 1]));
  const L = D[n - 1];
  const crudo = d => { d = clamp(d, 0, L); let k = 1; while (k < n - 1 && D[k] < d) k++; const l = D[k] - D[k - 1] || 1, t = (d - D[k - 1]) / l; return [lerp(p[k * 2 - 2], p[k * 2], t), lerp(p[k * 2 - 1], p[k * 2 + 1], t)]; };
  /* punto a la distancia d, con la tangente suavizada (cada quiebro del eje se reparte en 8 m) */
  const en = d => { const q = crudo(d), a = crudo(d - 4), b = crudo(d + 4), tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; return [q[0], q[1], tx / l, ty / l]; };
  /* el punto más cercano a (x, y): [distancia a lo largo, desvío (izquierda > 0), x e y del pie] */
  const hacia = (x, y) => { let bd = 1e18, d = 0, sg = 1, fx = 0, fy = 0;
    for (let k = 1; k < n; k++) { const ax = p[k * 2 - 2], ay = p[k * 2 - 1], sx = p[k * 2] - ax, sy = p[k * 2 + 1] - ay, t = clamp(((x - ax) * sx + (y - ay) * sy) / (sx * sx + sy * sy || 1), 0, 1), dx = x - ax - sx * t, dy = y - ay - sy * t, q = dx * dx + dy * dy;
      if (q < bd) { bd = q; d = D[k - 1] + (D[k] - D[k - 1]) * t; sg = sx * dy - sy * dx >= 0 ? 1 : -1; fx = ax + sx * t; fy = ay + sy * t; } }
    return [d, sg * Math.sqrt(bd), fx, fy]; };
  return { p, n, D, L, en, hacia };
}
const AV = linea(AVP), VA = linea(VAP);

/* ── la sección de la avenida (distancias a lo largo de su eje; desvíos: izquierda de la subida > 0, o sea, hacia el barranco) ── */
const WR = 4.9;      /* del eje de la calzada de subida al borde de la plataforma, lado del monte: 3,5 de calzada y 1,4 de cuneta */
const WVA = 3.6;     /* medio ancho de la plataforma de la vía antigua */
const SEP = 5.5;     /* del eje de la calzada de subida (7 m) al de la de bajada (4 m): las dos se tocan */
const COSTURA = 3.5; /* donde se tocan: ahí va la doble línea amarilla */
const COBERT = 7.9;  /* tierra sobre el carril, como poco, encima del túnel */
/* cota de la avenida (Street View): 4 % junto a San Judas y luego 10–13 % hasta el estribo del viaducto; los extremos, los del relieve */
const ZAV = [[36, 1377.4], [70, 1378.2], [86, 1379.0], [158, 1387.0], [219, 1393.0], [292, 1401.2], [319, 1404.8], [346, 1408.0]];
/* medio ancho hacia el barranco: una calzada de 7 m abajo; del 88 al 125 se abre el carril de bajada, que arriba vuelve a separarse */
const wl = tabla([[0, 4.9], [88, 4.9], [125, 11.1], [150, 8.9], [360, 8.9], [-1, 11.4]], AV.L);
let zav = null;
/* retoque del relieve de fondo: la cuña entre la avenida, la calle 5 y la bajada a San Judas, que el relieve deja como un lomo */
const BULTOS = [[4216, 3790, 30, 30, -4]];

let AVC = null, VAC = null, I0 = 0, I1 = 0, TB = null;
/* El lomo sobre el túnel: fuera de las plataformas, el terreno no baja de COBERT sobre el carril (cae 1:1,15 a partir de 3,6 m del
   eje de la vía) y, junto a la avenida, arranca al pie de su cuneta con un talud, no con un escalón. */
function lomo(x, y, z, plat) {
  if (plat || !TB || x < TB[0] || x > TB[2] || y < TB[1] || y > TB[3]) return z;
  const X = T.X, Y = T.Y, Z = T.Z; let bd = 1e18, bz = 0;
  for (let i = I0; i < I1; i++) { const ax = X[i], ay = Y[i], sx = X[i + 1] - ax, sy = Y[i + 1] - ay, t = clamp(((x - ax) * sx + (y - ay) * sy) / (sx * sx + sy * sy || 1), 0, 1), dx = x - ax - sx * t, dy = y - ay - sy * t, q = dx * dx + dy * dy; if (q < bd) { bd = q; bz = Z[i] + (Z[i + 1] - Z[i]) * t; } }
  if (bd > 144) return z; const e = bz + RAIL + COBERT - 1.15 * Math.max(0, Math.sqrt(bd) - 3.6); if (e <= z) return z;
  cerca(VAC, x, y); const fv = VAC.f(VAC.qd); if (fv <= 0 || VAC.qr > 34) return z;
  cerca(AVC, x, y); const pie = AVC.z(AVC.qd) + 1.1 * Math.max(0, AVC.qr - AVC.w(AVC.qd) - .5);
  return z + (Math.min(e, pie) - z) * (Math.min(e, pie) > z ? fv : 0);
}
const EXP = explanada({ bultos: BULTOS, post: lomo, local: true });

/* se llama con el relieve recién cargado y la vía ya trazada, antes de asentar calles y casas */
export function padPopa() {
  if (!T || !T.popa) return;
  const na = AVP.length; zav = tabla([[0, gzRaw(AVP[0], AVP[1])]].concat(ZAV, [[AV.L, gzRaw(AVP[na - 2], AVP[na - 1])]]), AV.L);
  /* el corredor de la avenida: su eje es el centro de la plataforma, que se corre hacia el barranco donde se abre el carril de bajada */
  const st = []; for (let d = 0; d < AV.L - 2; d += 5) st.push(d); for (const d of AV.D) if (!st.some(e => Math.abs(e - d) < 1.5)) st.push(d); st.sort((a, b) => a - b); if (AV.L - st[st.length - 1] > .01) st.push(AV.L);
  const p = [], tz = [], tw = [], tf = [], trl = [], trr = [], ff = tabla([[0, 0], [24, 1], [352, 1], [-1, 0]], AV.L), rl = tabla([[0, 9], [70, 12], [100, 14], [150, 12], [-1, 10]], AV.L); let D = 0;
  for (let k = 0; k < st.length; k++) { const d = st[k], q = AV.en(d), c = (wl(d) - WR) / 2, x = q[0] - q[3] * c, y = q[1] + q[2] * c; if (k) D += Math.hypot(x - p[p.length - 2], y - p[p.length - 1]); p.push(x, y);
    const gap = Math.abs(VA.hacia(q[0], q[1])[1]) - WR - WVA;   /* del borde de la avenida al de la vía antigua: su talud llega un poco más allá, para que el corte salga casi plano */
    tz.push([D, zav(d)]); tw.push([D, (wl(d) + WR) / 2]); tf.push([D, ff(d)]); trl.push([D, rl(d)]); trr.push([D, lerp(12, clamp(1.3 * gap, 2.5, 34), smooth(50, 75, d))]); }
  const tva = []; for (let d = 0; ; d += 10) { const dd = Math.min(d, VA.L), q = VA.en(dd), r = Math.abs(AV.hacia(q[0], q[1])[1]); tva.push([dd, lerp(14, clamp(1.3 * (r - WR - WVA), 2.5, 34), 1 - smooth(40, 60, r))]); if (d >= VA.L) break; }
  const DEF = {
    av: { p, z: tz, w: tw, f: tf, rl: trl, rr: trr },
    /* la vía antigua: sube del 1.402 al 1.409 y se junta con la avenida al final (izquierda: hacia la avenida) */
    va: { p: VAP, z: [[0, null], [25, 1400.6], [128.2, 1402.0], [209.7, 1404.0], [250, 1405.0], [364.7, 1409.0], [-1, null]], f: [[0, 0], [22, 1]], w: [[0, WVA]], rl: tva, rr: [[0, 12]] },
    /* la calle 5: sale de la avenida a su misma cota y, mientras la avenida sube, ella baja hacia el barrio; junto a la avenida manda esta */
    c5: { p: C5P, z: [[0, 1383.4], [26, 1384.6], [45, 1385.0], [70, 1384.8], [115, 1382.8], [175, 1380.0], [-1, null]], f: [[0, 0], [26, 0], [40, 1], [244, 1], [-1, 0]], w: [[0, 4.4]], rl: [[0, 8]], rr: [[0, 8]] },
    /* la calle que baja de la avenida hacia San Judas */
    c4: { p: C4P, z: [[0, zav(76.1)], [45, 1378.3], [62, 1377.6], [80, null]], f: [[0, 1], [62, 1], [80, 0]], w: [[0, 4.4]], rl: [[0, 9]], rr: [[0, 9]] },
  };
  EXP.init(DEF); AVC = EXP.COR[0]; VAC = EXP.COR[1];
  /* el tramo del túnel que cae bajo la explanada (la boca norte, con su falso túnel, queda fuera) */
  I0 = Math.max(T.popa[0], 230); I1 = Math.min(T.popa[1], 276); if (I1 > I0) { TB = [1e9, 1e9, -1e9, -1e9]; for (let i = I0; i <= I1; i++) { TB[0] = Math.min(TB[0], T.X[i] - 13); TB[1] = Math.min(TB[1], T.Y[i] - 13); TB[2] = Math.max(TB[2], T.X[i] + 13); TB[3] = Math.max(TB[3], T.Y[i] + 13); } }
  const P = EXP.PAD; (W.pads = W.pads || []).push({ x0: P.x0, y0: P.y0, x1: P.x1, y1: P.y1, top: EXP.suelo, cut: EXP.corte, calles: true });
  POPA.suelo = EXP.suelo; POPA.dominio = EXP.dominio; POPA.cor = EXP.COR; POPA.pad = P; POPA.av = AV; POPA.zav = zav; POPA.listo = true;
}

/* ── las calles del mapa ───────────────────────────────────────────────────────────────────────────────────────────── */
const V = {};
/* ¿cae (x, y) en la plataforma de alguno de estos corredores (con m metros de margen)? */
const enPlat = (x, y, m, cs) => { for (const c of cs) { const b = c.bb; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue; cerca(c, x, y); if (c.f(c.qd) > .5 && c.qr < c.w(c.qd) + m) return true; } return false; };

export function prepPopa() {
  if (!POPA.listo || !W.ways || !W.cellPT) return;
  const via = (ax, ay, bx, by) => W.ways.find(P => { const n = P.length / 2; return P.cls <= 2 && Math.hypot(P[0] - ax, P[1] - ay) < 3.5 && Math.hypot(P[n * 2 - 2] - bx, P[n * 2 - 1] - by) < 3.5; });
  V.av0 = via(4171, 3615, 4236, 3783); V.up = via(4236, 3783, 4029, 3993); V.dn = via(4021, 3991, 4212, 3809); V.dn2 = via(4212, 3809, 4236, 3783);
  V.va = via(4413, 3643, 4029, 3993); V.c5 = via(4212, 3809, 3890, 3989); V.c4 = via(4241, 3772, 3689, 4040);
  if (!V.up || !V.dn || !V.va) return;
  /* La calzada de bajada se arrima a la de subida hasta tocarla (el mapa las separa de 5 a 8 m y no hay nada entre ellas: es una
     sola calzada con doble línea amarilla); sus dos extremos se quedan donde están, que ahí empalman otras calles. */
  { const P = V.dn, n = P.length / 2, D = [0]; for (let k = 1; k < n; k++) D.push(D[k - 1] + Math.hypot(P[k * 2] - P[k * 2 - 2], P[k * 2 + 1] - P[k * 2 - 1]));
    const tot = D[n - 1], N = new Float32Array(n * 2);
    for (let k = 0; k < n; k++) { const x = P[k * 2], y = P[k * 2 + 1], h = AV.hacia(x, y), r = Math.abs(h[1]), t = smooth(0, 26, Math.min(D[k], tot - D[k])); N[k * 2] = x; N[k * 2 + 1] = y;
      if (h[1] > 1 && t > 0) { const o = lerp(r, SEP, t); N[k * 2] = h[2] + (x - h[2]) / r * o; N[k * 2 + 1] = h[3] + (y - h[3]) / r * o; } }
    /* el índice de calles por celdas (W.cellR, el de nearRoad) guarda cada tramo con sus coordenadas: se corren con la vía */
    { const key = (a, b, c, d) => a.toFixed(1) + ',' + b.toFixed(1) + ',' + c.toFixed(1) + ',' + d.toFixed(1), M = new Map(); for (let k = 0; k < n - 1; k++) M.set(key(P[k * 2], P[k * 2 + 1], P[k * 2 + 2], P[k * 2 + 3]), k);
      for (let j = Math.max(0, (3780 / CELL | 0) - 1); j <= Math.min(W.ly - 1, (4010 / CELL | 0) + 1); j++) for (let i = Math.max(0, (4000 / CELL | 0) - 1); i <= Math.min(W.lx - 1, (4230 / CELL | 0) + 1); i++) { const R = W.cellR[j * W.lx + i]; if (!R) continue;
        for (let o = 0; o < R.length; o += 10) { const k = M.get(key(R[o], R[o + 1], R[o + 3], R[o + 4])); if (k === undefined || R[o + 7] !== P.hw) continue; R[o] = N[k * 2]; R[o + 1] = N[k * 2 + 1]; R[o + 2] = gz(N[k * 2], N[k * 2 + 1]) + .3; R[o + 3] = N[k * 2 + 2]; R[o + 4] = N[k * 2 + 3]; R[o + 5] = gz(N[k * 2 + 2], N[k * 2 + 3]) + .3; POPA.indice = (POPA.indice || 0) + 1; } } }
    for (let k = 0; k < n * 2; k++) P[k] = N[k]; POPA.dn = linea(Array.from(P)); }
  /* una sola calzada: la de subida pierde la línea blanca de su izquierda (ahí va la amarilla) y la de bajada, que es un carril, la
     discontinua del centro. Sin andenes ni carros aparcados; las farolas, del lado del monte. */
  V.up.uOwn = [(896 + 320 * .09) / 2048, (896 + 315) / 2048]; V.dn.uOwn = [(896 + 320 * .56) / 2048, (896 + 315) / 2048];
  for (const k of ['up', 'dn', 'dn2']) if (V[k]) V[k].sinAnden = () => true;
  if (V.av0) V.av0.sinAnden = (x, y) => y > 3748; V.va.sinAnden = x => x < 4352; if (V.c5) V.c5.sinAnden = x => x > 4176; if (V.c4) V.c4.sinAnden = x => x > 4222;
  V.up.ladoFarola = 1; V.va.ladoFarola = 1; V.dn.sinFarola = () => true; if (V.dn2) V.dn2.sinFarola = () => true;
  /* los cruces sobre la avenida, sin su corro de andén */
  for (const J of W.junc) if (J.x > 4000 && J.x < 4260 && J.y > 3750 && J.y < 4000 && enPlat(J.x, J.y, 0, [AVC])) J.sinAnden = true;
  /* ni casas ni árboles del mapa sobre la avenida ni sobre la vía antigua */
  const PAD = EXP.PAD, CS = [AVC, VAC];
  { const VV = W.V; for (let b = 0; b < W.nb; b++) { const cx = W.bCx[b], cy = W.bCy[b]; if (cx < PAD.x0 - 40 || cx > PAD.x1 + 40 || cy < PAD.y0 - 40 || cy > PAD.y1 + 40 || W.bHide[b]) continue; const o = W.bOff[b] * 2, n = W.bN[b]; let hit = enPlat(cx, cy, .6, CS);
      for (let k = 0; k < n && !hit; k++) { const k2 = (k + 1) % n; hit = enPlat(VV[o + k * 2], VV[o + k * 2 + 1], .6, CS) || enPlat((VV[o + k * 2] + VV[o + k2 * 2]) / 2, (VV[o + k * 2 + 1] + VV[o + k2 * 2 + 1]) / 2, .6, CS); }
      if (hit) { W.bHide[b] = 1; POPA.casas++; } } }
  for (let j = Math.max(0, (PAD.y0 / 60) | 0); j <= Math.min(W.ly - 1, (PAD.y1 / 60) | 0); j++) for (let i = Math.max(0, (PAD.x0 / 60) | 0); i <= Math.min(W.lx - 1, (PAD.x1 / 60) | 0); i++) { const TT = W.cellPT[j * W.lx + i]; if (!TT) continue;
    const out = []; for (let k = 0; k < TT.length; k += 2) { if (enPlat(TT[k], TT[k + 1], 1.6, CS)) { POPA.arboles++; continue; } out.push(TT[k], TT[k + 1]); } W.cellPT[j * W.lx + i] = out; }
  /* y los de siembra tampoco: cada plataforma es un claro (veg.js) */
  for (const c of CS) { const izq = [], der = []; for (let d = 0; ; d += 5) { const dd = Math.min(d, c.L), q = c.en(dd), w = c.w(dd) + 1.2; if (c.f(dd) > .5) { izq.push([q[0] - q[3] * w, q[1] + q[2] * w]); der.push([q[0] + q[3] * w, q[1] - q[2] * w]); } if (d >= c.L) break; }
    const Q = izq.concat(der.reverse()); Q.bb = [c.bb[0], c.bb[1], c.bb[2], c.bb[3]]; W.open = (W.open || []).concat([Q]); }
  POPA.vias = V; POPA.ready = true;
}

/* ── construcción ──────────────────────────────────────────────────────────────────────────────────────────────────── */
const PS = 2;   /* malla del suelo fino */
const COLP = [0, .05, .12, .22, .34, .48, .62, .76, .88, .96, 1], COLM = [0, .07, .17, .3, .45, .6, .75, .89, 1];   /* reparto a lo ancho del pasto y del manto */

export function buildPopa() {
  if (!POPA.ready || !TERR.mat) return;
  const root = new THREE.Group(); root.name = 'popa'; const PAD = EXP.PAD;

  /* 1. el suelo fino: una malla de 2 m con el material del relieve (la foto aérea sigue encima) allí donde manda la explanada */
  { const x0 = Math.floor(PAD.x0 / PS) * PS, y0 = Math.floor(PAD.y0 / PS) * PS, nx = Math.ceil((PAD.x1 - x0) / PS) + 1, ny = Math.ceil((PAD.y1 - y0) / PS) + 1, nv = nx * ny;
    const pos = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = [], wd = new Float32Array(nv), c3 = [0, 0, 0], VERDE = [lin(.27), lin(.4), lin(.2)], GRIS = [lin(.36), lin(.36), lin(.35)];
    const pinta = (q, x, y, z, w, pl) => { groundColor(x, y, z, 0, c3); const t = clamp(w * 2 - .6, 0, 1), b = pl ? GRIS : VERDE; col[q * 3] = lerp(lin(c3[0]), b[0], t); col[q * 3 + 1] = lerp(lin(c3[1]), b[1], t); col[q * 3 + 2] = lerp(lin(c3[2]), b[2], t); };
    /* Una malla regular no sabe de bordes: la celda que pisa el pie de un talud lo sube por encima de la calzada. Así que los nudos
       que caen a menos de 1 m del borde de una plataforma se corren hasta él, y cada celda se parte por la diagonal que mejor casa
       con el suelo de su centro. */
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = j * nx + i; let x = x0 + i * PS, y = y0 + j * PS; const w = wd[q] = EXP.dominio(x, y);
      if (w > 0) { let be = 1, sx = x, sy = y; for (const c of EXP.COR) { const b = c.bb; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue; cerca(c, x, y); if (c.qx || c.qr < .5 || c.f(c.qd) <= .5) continue; const wc = c.w(c.qd), e = Math.abs(c.qr - wc); if (e < be) { be = e; const k = wc / c.qr; sx = c.qfx + (x - c.qfx) * k; sy = c.qfy + (y - c.qfy) * k; } } x = sx; y = sy; }
      const z = w > 0 ? gz(x, y) : 0; pos[q * 3] = x; pos[q * 3 + 1] = z; pos[q * 3 + 2] = -y; if (w > 0) pinta(q, x, y, z, w, enPlat(x, y, -.2, EXP.COR)); }
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const k = j * nx + i, k1 = k + 1, kn = k + nx, kd = kn + 1; if (!(wd[k] > 0 || wd[k1] > 0 || wd[kn] > 0 || wd[kd] > 0)) continue;
      for (const q of [k, k1, kn, kd]) if (!(wd[q] > 0)) { const x = pos[q * 3], y = -pos[q * 3 + 2]; pos[q * 3 + 1] = gz(x, y); pinta(q, x, y, pos[q * 3 + 1], 0, false); wd[q] = 1e-6; }
      const zc = gz((pos[k * 3] + pos[k1 * 3] + pos[kn * 3] + pos[kd * 3]) / 4, -(pos[k * 3 + 2] + pos[k1 * 3 + 2] + pos[kn * 3 + 2] + pos[kd * 3 + 2]) / 4);
      if (Math.abs((pos[k * 3 + 1] + pos[kd * 3 + 1]) / 2 - zc) <= Math.abs((pos[k1 * 3 + 1] + pos[kn * 3 + 1]) / 2 - zc)) idx.push(k, k1, kd, k, kd, kn); else idx.push(k, k1, kn, k1, kd, kn);
      POPA.celdas++; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, TERR.mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = -8; m.userData.keep = true; m.name = 'suelo'; POPA.tri += idx.length / 3; root.add(m); }

  /* 2. secciones de la avenida cada 3 m: de ellas cuelgan las bandas de pasto y de monte y los detalles de la calzada */
  const sec = []; for (let d = 42; d <= 375; d += 3) { const q = AV.en(d); sec.push({ d, x: q[0], y: q[1], tx: q[2], ty: q[3], wl: wl(d) }); }
  const pt = (s, o) => [s.x - s.ty * o, s.y + s.tx * o];   /* a o metros del eje, hacia el barranco (o > 0) o hacia el monte (o < 0) */
  const gt = (x, y) => Math.max(gz(x, y), gzDraw(x, y)), zs = p => gz(p[0], p[1]);   /* gt: el suelo que de verdad se ve (fuera del suelo fino manda la malla de 6 m) */
  /* dónde corta la normal de la sección, hacia el monte, el eje de la vía antigua: [distancia, coseno con la normal de esta] */
  const hastaVA = s => { const nx = s.ty, ny = -s.tx; let best = 1e9, cs = 1; for (let k = 1; k < VA.n; k++) { const ax = VAP[k * 2 - 2], ay = VAP[k * 2 - 1], sx = VAP[k * 2] - ax, sy = VAP[k * 2 + 1] - ay, den = nx * sy - ny * sx; if (Math.abs(den) < 1e-6) continue;
      const t = ((ax - s.x) * sy - (ay - s.y) * sx) / den, u = ((ax - s.x) * ny - (ay - s.y) * nx) / den; if (t > 0 && u >= -.02 && u <= 1.02 && t < best) { best = t; cs = Math.abs(den) / Math.hypot(sx, sy); } }
    return best < 70 ? [best, Math.max(.5, cs)] : null; };
  /* hasta dónde llega una banda desde (x, y) hacia (ux, uy): la primera casa o la primera calle, y como mucho `tope` */
  const alcance = (x, y, ux, uy, o0, tope, veto) => { let o = o0; for (; o <= tope; o += 1) { const px = x + ux * o, py = y + uy * o; if (enCasa(px, py) || enCalle(px, py) || (veto && veto(px, py))) break; } return o - 1; };
  /* Las bandas. Cada una es una lista de filas { x, y, ux, uy, a, b, d }: del punto (x, y), hacia (ux, uy), de a metros a b.
     · talud: el pasto del corte, entre la cuneta de la avenida y la vía antigua (abajo, antes de que aparezca la vía antigua,
       hasta la primera casa);
     · orilla: el pasto del otro lado en la parte baja, entre la calzada y las casas;
     · barranco: el monte que cae de la defensa de la avenida hacia la calle 5;
     · ladera: el monte de encima de la vía antigua, hasta la primera casa (en la foto aérea es arbolado);
     · cuña: el monte entre el arranque de la vía antigua y la parte baja de la avenida. */
  const talud = [], orilla = [], ladera = [], barranco = [], cuna = [], D0 = 84;   /* D0: desde aquí el talud llega a la vía antigua */
  let dva0 = 0;
  for (const s of sec) { const h = hastaVA(s), nx = s.ty, ny = -s.tx, va = h ? h[0] - (WVA - .25) / h[1] : -1; s.va = -1;
    if (s.d >= D0 && h && va - WR > 2.5) { s.va = va; talud.push({ x: s.x, y: s.y, ux: nx, uy: ny, a: WR - .06, b: va, d: s.d, fijo: 1 }); if (!dva0) dva0 = VA.hacia(s.x + nx * h[0], s.y + ny * h[0])[0]; }
    else if (s.d < D0) talud.push({ x: s.x, y: s.y, ux: nx, uy: ny, a: WR - .06, b: alcance(s.x, s.y, nx, ny, WR + 1.5, 34), d: s.d });
    if (s.d >= 44 && s.d < 150) orilla.push({ x: s.x, y: s.y, ux: -nx, uy: -ny, a: s.wl - .3, b: alcance(s.x, s.y, -nx, -ny, s.wl + 1, s.wl + 13), d: s.d });
    if (s.d >= 150 && s.d <= 366) barranco.push({ x: s.x, y: s.y, ux: -nx, uy: -ny, a: s.wl - .5, b: alcance(s.x, s.y, -nx, -ny, s.wl + 1.8, 33), d: s.d }); }
  const ajusta = L => { for (let i = 1; i < L.length; i++) if (!L[i].fijo && L[i].b > 0 && L[i - 1].b > 0) L[i].b = Math.min(L[i].b, L[i - 1].b + 1.5); for (let i = L.length - 2; i >= 0; i--) if (!L[i].fijo && L[i].b > 0 && L[i + 1].b > 0) L[i].b = Math.min(L[i].b, L[i + 1].b + 1.5); };
  /* dentro del pasto del talud de la avenida (la cuña de monte no lo pisa) */
  const enTalud = (x, y) => { const h = AV.hacia(x, y); return h[1] < 0 && (h[0] >= D0 - 2 || (h[0] >= 40 && -h[1] < WR + 37)); };
  for (let d = 3; d <= VA.L - 45; d += 3) { const q = VA.en(d), a0 = WVA - .25;
    ladera.push({ x: q[0], y: q[1], ux: q[3], uy: -q[2], a: a0, b: alcance(q[0], q[1], q[3], -q[2], a0 + 2, a0 + lerp(20, 34, smooth(80, 140, d))), d: d + 1000 });
    if (d < dva0 + 30) cuna.push({ x: q[0], y: q[1], ux: -q[3], uy: q[2], a: a0, b: alcance(q[0], q[1], -q[3], q[2], a0 + 2, a0 + 39, enTalud), d: d + 500 }); }
  /* La boca sur del túnel. La vía llega en viaducto sobre el Otún, toca tierra, cruza a nivel y se mete en el monte; la vía antigua
     (la banca del ferrocarril viejo) arranca ahí mismo y sigue por encima del túnel, pero el juego no la dibuja hasta que el corte
     de la vía se cierra. A los dos lados, de la malla de la vía a la primera casa o calle:
     · trI, trD: las bermas del tramo llano, de hierba sin segar;
     · lomaI, lomaD: la loma de la boca y de los primeros 75 m de túnel, de monte (la foto aérea, estirada, la dejaba en borrón). */
  const S0 = 2196, SB = 2259, S1 = 2343, trI = [], trD = [], lomaI = [], lomaD = [], lomaD2 = [];
  const viaEn = s => { const i = clamp(Math.floor(s / 10), 1, T.X.length - 3), u = s / 10 - i, tx = lerp(T.X[i + 1] - T.X[i - 1], T.X[i + 2] - T.X[i], u), ty = lerp(T.Y[i + 1] - T.Y[i - 1], T.Y[i + 2] - T.Y[i], u), l = Math.hypot(tx, ty) || 1; return [lerp(T.X[i], T.X[i + 1], u), lerp(T.Y[i], T.Y[i + 1], u), tx / l, ty / l]; };
  /* el punto de la vía más cercano, entre el estribo y la vía antigua: [abscisa, distancia] */
  const viaHacia = (x, y) => { let bd = 1e18, s = 0; for (let i = 216; i < 237; i++) { const ax = T.X[i], ay = T.Y[i], sx = T.X[i + 1] - ax, sy = T.Y[i + 1] - ay, u = clamp(((x - ax) * sx + (y - ay) * sy) / (sx * sx + sy * sy || 1), 0, 1), dx = x - ax - sx * u, dy = y - ay - sy * u, q = dx * dx + dy * dy; if (q < bd) { bd = q; s = (i + u) * 10; } } return [s, Math.sqrt(bd)]; };
  /* una calle que no sea la vía antigua sobre el túnel (esa queda dentro de la franja que la loma deja libre) */
  const sobreTunel = c => { const h = viaHacia(c.px, c.py); return h[0] > 2236 && h[0] < 2352 && h[1] < 8; };
  const calleAjena = (x, y) => { const c = nearRoad(x, y, 4, 14); if (c && c.d < c.hw + 2.5 && !sobreTunel(c)) return true; const p = nearRoad(x, y, 6, 6); return !!p && p.d < p.hw + 1 && !sobreTunel(p); };
  const libre = (x, y, ux, uy, o0, tope) => { let o = o0; for (; o <= tope; o += 1) { const px = x + ux * o, py = y + uy * o; if (enCasa(px, py) || calleAjena(px, py)) break; } return o - 1; };
  for (let s = S0; s <= S1; s += 3) { const q = viaEn(s);
    if (s < SB) { trI.push({ x: q[0], y: q[1], ux: -q[3], uy: q[2], a: 4.3, b: alcance(q[0], q[1], -q[3], q[2], 5.8, 30), d: s });
      const b1 = alcance(q[0], q[1], q[3], -q[2], 5.8, 30); trD.push({ x: q[0], y: q[1], ux: q[3], uy: -q[2], a: 4.3, b: b1, d: s + 3000 });
      /* a la derecha corre la calle de la banca vieja, que viene a morir a la vía: al otro lado de ella sigue la loma */
      let o = b1 + 1; const px = () => q[0] + q[3] * o, py = () => q[1] - q[2] * o; if (o < 30 && !enCasa(px(), py())) { while (o < b1 + 15 && enCalle(px(), py())) o += 1; if (!enCalle(px(), py()) && !enCasa(px(), py())) lomaD2.push({ x: q[0], y: q[1], ux: q[3], uy: -q[2], a: o + .6, b: libre(q[0], q[1], q[3], -q[2], o + 2, 78), d: s + 6000, s }); } }
    else { const a0 = lerp(8.5, 5.7, smooth(2296, 2308, s)); lomaI.push({ x: q[0], y: q[1], ux: -q[3], uy: q[2], a: a0, b: libre(q[0], q[1], -q[3], q[2], a0 + 1.5, 34), d: s, s }); lomaD.push({ x: q[0], y: q[1], ux: q[3], uy: -q[2], a: a0, b: libre(q[0], q[1], q[3], -q[2], a0 + 1.5, 78), d: s + 3000, s }); } }
  for (const L of [talud, orilla, ladera, barranco, cuna, trI, trD, lomaI, lomaD, lomaD2]) { ajusta(L); for (const r of L) if (r.b - r.a < (L === talud || L === orilla || L === trI || L === trD ? 1.6 : 3)) r.b = -1; }

  const BP = new Buf(), BM = new Buf(), BC = new Buf(), BA = new Buf();
  const tri = (B, P, a, b, c) => { const ax = P[a * 2], ay = P[a * 2 + 1]; if ((P[b * 2] - ax) * (P[c * 2 + 1] - ay) - (P[b * 2 + 1] - ay) * (P[c * 2] - ax) > 0) B.i.push(a, b, c); else B.i.push(a, c, b); };
  /* una banda como malla: `clase` 0, pasto corto y claro (más crecido hacia arriba); 1, monte bajo, que se apaga hacia su borde de
     arriba para fundirse con la foto aérea; 2, monte con su relieve */
  const XYP = [], XYM = [];
  const banda = (L, clase, tono = 1) => { const B = clase ? BM : BP, XY = clase ? XYM : XYP, rep = clase ? 5 : 6, n = L.length, NC = Math.max(6, Math.min(34, Math.ceil(Math.max(...L.map(r => r.b - r.a)) / 2.1))), COLS = []; for (let c = 0; c <= NC; c++) COLS.push(c / NC); let prev = null, pd = 0;
    /* e: 0 en las dos puntas de cada tramo seguido y 1 desde la tercera fila (el relieve del monte no acaba en pared) */
    for (let i = 0, i0 = 0; i <= n; i++) if (i === n || i === 0 || L[i].b < 0 || L[i - 1].b < 0 || Math.abs(L[i].d - L[i - 1].d) > 3.5) { for (let k = i0; k < i; k++) L[k].e = clamp(Math.min(k - i0, i - 1 - k) / 2, 0, 1); i0 = i; }
    for (const r of L) { if (r.b < 0 || (prev && Math.abs(r.d - pd) > 3.5)) prev = null; if (r.b < 0) continue;
      const fila = COLS.map((f, c) => { const o = lerp(r.a, r.b, f), x = r.x + r.ux * o, y = r.y + r.uy * o, n1 = vnoise(x / 3.1 + 5.3, y / 3.1), n2 = vnoise(x / 9 + 1.7, y / 9 + 4.2), borde = c === 0 || c === NC; let z, col;
        /* entre vértices, el suelo de debajo (otra malla) puede abombarse: se toma lo más alto a 80 cm a cada lado */
        if (borde) z = gt(x, y) + .06; else z = Math.max(gt(x, y), gt(x + r.ux * .8, y + r.uy * .8), gt(x - r.ux * .8, y - r.uy * .8)) + .2;
        if (clase === 0) { const g = .8 + .26 * n2 + .14 * n1, alto = smooth(.5, 1, f); if (!borde) z += .2 * n1 * (.4 + alto); col = [g * lerp(1.06, .9, alto), g * lerp(1.2, 1.02, alto), g * lerp(.84, .8, alto)]; }
        else if (clase === 1) { const g = (.56 + .3 * n2 + .16 * n1) * lerp(1, .72, smooth(.6, 1, f)); if (!borde) z += .45 * n1 * smooth(0, .15, f) * r.e; col = [g * .97, g * 1.06, g * .8]; }
        else { const g = .5 + .34 * n2 + .2 * n1, seco = 1 - smooth(r.a, r.a + 3.8, o); if (!borde) z += smooth(r.a + .6, r.a + 5, o) * clamp((r.b - o) / 3.5, 0, 1) * (.35 + .85 * n1) * r.e; col = [g * lerp(.95, 1.25, seco), g * lerp(1, 1.12, seco), g * lerp(.88, .7, seco)]; }
        XY.push(x, y); return B.v([x, y, z], x / rep, y / rep, tono === 1 ? col : [col[0] * tono, col[1] * tono, col[2] * tono]); });
      if (prev) for (let c = 0; c < NC; c++) { tri(B, XY, prev[c], prev[c + 1], fila[c + 1]); tri(B, XY, prev[c], fila[c + 1], fila[c]); if (clase) POPA.manto += 2; else POPA.pasto += 2; }
      prev = fila; pd = r.d; } };
  banda(talud, 0); banda(orilla, 0); banda(trI, 0, .74); banda(trD, 0, .74); banda(ladera, 1); banda(lomaI, 1); banda(lomaD, 1); banda(lomaD2, 1); banda(barranco, 2); banda(cuna, 2);
  POPA.bandas = { talud, orilla, trI, trD, lomaI, lomaD, lomaD2, ladera, barranco, cuna };

  /* 3. siembra. En el monte (barranco y cuña), cerrado: matas al borde, platanera, guadua y árboles hacia abajo. En el pasto del
     talud, alguna mata suelta y la caña que crece junto a la vía antigua; en la ladera de arriba, monte más abierto. */
  const planta = (x, y, h, sp) => { if (enCasa(x, y) || enCalle(x, y) || treeNear(x, y, 1.1)) return; forceTree(x, y, h, sp); POPA.plantas++; };
  for (const L of [barranco, cuna]) for (const s of L) { if (s.b < 0) continue;
    for (let r = 0, o = s.a + 1.5; o < s.b - 1.1; r++, o += 1.8) {
      const oo = Math.min(s.b - 1.1, o + (hash2(s.d * .91 + 3, r * .53) - .5) * 1.1), al = (r % 2 ? 1.5 : 0) + (hash2(s.d * .37, r * 1.7) - .5) * 1.2, x = s.x + s.ux * oo - s.uy * al, y = s.y + s.uy * oo + s.ux * al;
      const f = (o - s.a) / Math.max(1, s.b - s.a), r1 = hash2(x * .51 + 7.7, y * .73), r2 = hash2(x * 1.31 + 4.1, y * .29 + 8.8), alto = s.b - o > 4.5 && o - s.a > 3.5;
      let sp = 4, h = 2.2 + r2 * 1.4;
      if (r1 < (s.b - o < 3 ? .34 : .06)) continue;
      else if (f < .28) { if (r1 < .4) { sp = 5; h = 3 + r2 * 1.5; } }
      else if (f < .65) { if (r1 < .2) { sp = 5; h = 3.4 + r2 * 1.4; } else if (alto && r1 < .3) { sp = 3; h = 8 + r2 * 3; } else if (alto && r1 < .4) { sp = 7; h = 8 + r2 * 3; } else if (alto && r1 < .5) { sp = 0; h = 7 + r2 * 3; } else h = 2.4 + r2 * 1.5; }
      else { if (alto && r1 < .32) { sp = 0; h = 8 + r2 * 4; } else if (alto && r1 < .44) { sp = 1; h = 12 + r2 * 4; } else if (alto && r1 < .54) { sp = 7; h = 9 + r2 * 3; } else if (r1 < .64) { sp = 5; h = 3.4 + r2 * 1.4; } else h = 2.5 + r2 * 1.6; }
      if (sp === 4 && s.b - o < 3) h = 1.3 + r2 * 1.9;
      planta(x, y, h, sp); } }
  for (const s of talud) for (let r = 0; r < 3 && s.b > 0; r++) { const f = [.5, .72, .93][r] + (hash2(s.d * .43, r * 2.3) - .5) * .12, o = lerp(s.a, s.b, f), x = s.x + s.ux * o + (hash2(s.d * .7, r) - .5) * 2, y = s.y + s.uy * o + (hash2(s.d * .3, r + 4) - .5) * 2, r1 = hash2(x * .47 + 2.1, y * .81), r2 = hash2(x * 1.13, y * .37 + 5.5);
    if (r1 > (r === 2 ? .46 : .13) || s.b - o < 1.2) continue; planta(x, y, r === 2 ? 3 + r2 * 1.6 : 1.5 + r2 * 1.1, r === 2 && r1 < .26 ? 5 : 4); }
  /* en las bermas de la vía, alguna mata a partir de los 9,5 m (más cerca veg.js no deja nada) */
  for (const L of [trI, trD]) for (const s of L) { if (s.b < 0) continue;
    for (let r = 0, o = 9.5; o < s.b - 1; r++, o += 3.2) { const oo = o + (hash2(s.d * .57, r * 1.9) - .5) * 1.6, al = (hash2(s.d * .23, r * 3.1) - .5) * 2.6, x = s.x + s.ux * oo - s.uy * al, y = s.y + s.uy * oo + s.ux * al, r1 = hash2(x * .43 + 6.1, y * .59), r2 = hash2(x * 1.17 + 2.9, y * .47);
      if (r1 > .4) continue; if (r1 < .14) planta(x, y, 2.8 + r2 * 1.5, 5); else planta(x, y, 1.5 + r2 * 1.6, 4); } }
  /* en la loma de la boca, monte: matas y plataneras abajo y árboles de 13 m del eje en adelante (nada alto junto a la catenaria) */
  for (const L of [lomaI, lomaD, lomaD2]) for (let k = 0; k < L.length; k++) { const s = L[k]; if (s.b < 0) continue;
    for (let r = 0, o = s.a + 1.8; o < s.b - 1.2; r++, o += o < 30 ? 3.3 : 4.6) { const oo = o + (hash2(s.d * .61, r * 1.3) - .5) * 1.8, al = (r % 2 ? 1.5 : 0) + (hash2(s.d * .27, r * 2.9) - .5) * 2.2, x = s.x + s.ux * oo - s.uy * al, y = s.y + s.uy * oo + s.ux * al, r1 = hash2(x * .39 + 1.7, y * .67), r2 = hash2(x * 1.21 + 3.3, y * .43), lejos = o > 13 && s.b - o > 3;
      if (r1 < .2) continue; if (lejos && r1 < .38) planta(x, y, 8 + r2 * 4, 0); else if (lejos && r1 < .48) planta(x, y, 8 + r2 * 4, 7); else if (lejos && r1 < .55) planta(x, y, 8 + r2 * 3, 3); else if (r1 < .74) planta(x, y, 3 + r2 * 1.6, 5); else planta(x, y, 2 + r2 * 1.5, 4); } }
  for (let k = 0; k < ladera.length; k += 2) { const s = ladera[k]; if (s.b < 0) continue;
    for (let r = 0, o = s.a + 2; o < s.b - 1.5; r++, o += 3.6) { const oo = o + (hash2(s.d * .61, r * 1.3) - .5) * 2, al = (r % 2 ? 3 : 0) + (hash2(s.d * .27, r * 2.9) - .5) * 2.4, x = s.x + s.ux * oo - s.uy * al, y = s.y + s.uy * oo + s.ux * al, r1 = hash2(x * .39 + 1.7, y * .67), r2 = hash2(x * 1.21 + 3.3, y * .43), lejos = o - s.a > 5 && s.b - o > 3;
      if (r1 < .22) continue; if (lejos && r1 < .4) planta(x, y, 8 + r2 * 4, 0); else if (lejos && r1 < .5) planta(x, y, 8 + r2 * 4, 7); else if (lejos && r1 < .57) planta(x, y, 8 + r2 * 3, 3); else if (r1 < .76) planta(x, y, 3 + r2 * 1.6, 5); else planta(x, y, 2 + r2 * 1.5, 4); } }

  /* 4. la calzada: doble línea amarilla en la costura de las dos calzadas del mapa, cuneta de concreto del lado del monte y defensa
     de concreto sobre el barranco */
  const DN = POPA.dn, UA = 512 * .47 / 2048, UB = 512 * .53 / 2048;
  { let prev = null;
    for (const s of sec) { const a = pt(s, COSTURA + .45), b = pt(s, COSTURA - .45), ok = s.d >= 128 && s.d <= 362 && DN && Math.abs(Math.abs(DN.hacia(s.x, s.y)[1]) - SEP) < .35;   /* solo donde las dos calzadas se tocan */
      if (!ok) { prev = null; continue; } const v = s.d / 12, i0 = BA.v([a[0], a[1], zs(a) + .17], UA, v), i1 = BA.v([b[0], b[1], zs(b) + .17], UB, v);
      if (prev) BA.i.push(prev[0], prev[1], i1, prev[0], i1, i0); prev = [i0, i1]; } }
  { const CU = [[-3.5, .13], [-4.15, .02], [-4.86, .16]], C0 = [.36, .35, .32], DEF = [[-.3, 0], [-.3, .22], [-.1, .84], [.1, .84], [.3, .22], [.3, 0]]; let pc = null, pd = null;
    for (const s of sec) { const g = .9 + .16 * vnoise(s.x / 4 + 1.3, s.y / 4), cc = [C0[0] * g, C0[1] * g, C0[2] * g];
      /* cuneta */
      const fc = s.d < D0 ? null : CU.map(([o, dz]) => { const p = pt(s, o); return BC.v([p[0], p[1], zs(p) + dz], s.d / 3, o / 3, o < -4.5 ? [cc[0] * .8, cc[1] * .8, cc[2] * .8] : cc); });
      if (pc && fc) for (let c = 0; c < 2; c++) BC.i.push(pc[c], fc[c], fc[c + 1], pc[c], fc[c + 1], pc[c + 1]); pc = fc;
      /* defensa: perfil de New Jersey de 85 cm, con sus manchas; en las dos puntas baja hasta el suelo */
      if (s.d < 140 || s.d > 365) { pd = null; continue; } const ob = s.wl - .95, pb = pt(s, ob), zb = zs(pb), hf = smooth(140, 147, s.d) * (1 - smooth(358, 365, s.d)), gm = .82 + .3 * vnoise(s.x / 1.7 + 8.1, s.y / 1.7 + 3.3);
      const fd = DEF.map(([do_, dz], c) => { const p = pt(s, ob + do_), k = (c === 2 || c === 3 ? 1.1 : c === 0 || c === 5 ? .62 * gm : .9 * gm); return BC.v([p[0], p[1], zb - .03 + (dz + .03) * hf], s.d / 3, dz, [cc[0] * k, cc[1] * k, cc[2] * k]); });
      if (pd) for (let c = 0; c < 5; c++) BC.i.push(pd[c], pd[c + 1], fd[c + 1], pd[c], fd[c + 1], fd[c]); pd = fd; } }

  const std = (map, r) => new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: r, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  for (const [B, mat, name, cast] of [[BP, std(texPrado(), .96), 'pasto', 0], [BM, std(texManto(), .97), 'manto', 0],
    [BC, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, metalness: 0, side: THREE.DoubleSide }), 'cuneta-y-defensa', 1],
    [BA, new THREE.MeshStandardMaterial({ map: CITY.roadTex, roughness: .9, metalness: 0, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -21 }), 'linea-amarilla', 0]]) {
    /* el pasto y el monte, antes que el suelo: lo que tapan ya no se sombrea */
    const m = B.mesh(mat, cast, name === 'cuneta-y-defensa' ? 0 : name === 'linea-amarilla' ? 1 : -9); if (m) { m.name = name; POPA.tri += B.i.length / 3; root.add(m); } }
  G.scene.add(root); POPA.group = root;
}
